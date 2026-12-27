// A frame-pure post-processing chain for 3D shots: the scene is rendered into a linear HDR target (with its depth), then
//   1. depth of field   a circle of confusion from the depth (thin-lens, focus distance and aperture in world units),
//                       a golden-angle disc gather on a half-resolution copy, mixed back by the CoC;
//   2. bloom            a soft-knee bright pass at half resolution, a 6-level mip chain (13-tap downsample, tent
//                       upsample, accumulated), so HDR emissives (> 1.0) glow and the rest does not;
//   3. volumetric light crepuscular rays: only the sky behind the scene (depth = far) is radially blurred toward the
//                       sun's screen position (GPU Gems 3, ch. 13), so leaves and stems cut real shafts out of it; plus
//                       depth-based aerial haze with a Henyey-Greenstein sun phase (brighter looking toward the sun);
//   4. tone mapping     ACES (Hill fit) after exposure;
//   5. colour grading   white balance (temperature / tint), lift / gamma / gain, contrast about a pivot, saturation and
//                       vibrance, split toning (shadow and highlight tints), a vignette and an ordered dither, then sRGB.
// Every pass is a full-screen triangle with a fixed shader; nothing reads a clock or a random source, so a frame is a pure
// function of the scene and these options. The result is drawn onto the 2D canvas exactly as stage.draw3d does.
import * as THREE from "three";
import type { Ctx, Env } from "../canvas-core/core";
import { stage } from "./stage";

export type Grade = {
  exposure?: number; temp?: number; tint?: number; contrast?: number; pivot?: number; saturation?: number; vibrance?: number;
  lift?: [number, number, number]; gamma?: [number, number, number]; gain?: [number, number, number];
  shadows?: THREE.ColorRepresentation; highlights?: THREE.ColorRepresentation; split?: number; vignette?: number;
};
export type PostOpts = {
  clear?: THREE.ColorRepresentation;
  bloom?: number; threshold?: number; knee?: number;
  rays?: number; sun?: THREE.Vector3; sunColor?: THREE.ColorRepresentation; rayDecay?: number; rayLength?: number;
  haze?: number; hazeColor?: THREE.ColorRepresentation; hazePhase?: number;
  dof?: { focus: number; aperture: number; max?: number };
  grade?: Grade;
};

const VERT = `varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
type Chain = { hdr: THREE.WebGLRenderTarget; dof: THREE.WebGLRenderTarget; half: THREE.WebGLRenderTarget; blur: THREE.WebGLRenderTarget;
  mips: THREE.WebGLRenderTarget[]; ups: THREE.WebGLRenderTarget[]; rayIn: THREE.WebGLRenderTarget; rayOut: THREE.WebGLRenderTarget;
  quad: THREE.Mesh; cam: THREE.OrthographicCamera; scene: THREE.Scene; mats: Record<string, THREE.ShaderMaterial> };

const rt = (w: number, h: number, depth = false) => {
  const t = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: depth, generateMipmaps: false });
  if (depth) { t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); t.depthTexture.minFilter = THREE.NearestFilter; t.depthTexture.magFilter = THREE.NearestFilter; }
  t.texture.wrapS = t.texture.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
const mat = (frag: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });

const LINZ = `float linZ(float d, float n, float f) { float z = d * 2.0 - 1.0; return (2.0 * n * f) / (f + n - z * (f - n)); }`;

const chain = (env: Env, w: number, h: number): Chain => {
  const key = `post:chain:${w}x${h}`;
  const hit = env.cache.get(key) as Chain | undefined; if (hit) return hit;
  const hw = Math.round(w / 2), hh = Math.round(h / 2);
  const mips: THREE.WebGLRenderTarget[] = [], ups: THREE.WebGLRenderTarget[] = [];
  for (let i = 0; i < 6; i++) { const s = 2 ** (i + 1); mips.push(rt(Math.round(w / s), Math.round(h / s))); ups.push(rt(Math.round(w / s), Math.round(h / s))); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(geo); quad.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mats: Record<string, THREE.ShaderMaterial> = {
    copy: mat(`uniform sampler2D tSrc; varying vec2 vUv; void main() { gl_FragColor = texture2D(tSrc, vUv); }`, { tSrc: { value: null } }),
    // a 16-tap golden-angle disc whose radius is the pixel's CoC (gathered from the half-res copy, CoC-weighted)
    blur: mat(`uniform sampler2D tSrc; uniform sampler2D tDepth; uniform vec2 px; uniform float focus, aperture, maxR, near, far; varying vec2 vUv; ${LINZ}
      float coc(vec2 uv) { float z = linZ(texture2D(tDepth, uv).x, near, far); return clamp(aperture * abs(z - focus) / max(z, 1e-3), 0.0, 1.0); }
      void main() { float c = coc(vUv); vec4 acc = vec4(0.0); float wsum = 0.0;
        for (int i = 0; i < 24; i++) { float fi = float(i); float r = sqrt((fi + 0.5) / 24.0); float a = fi * 2.39996323;
          vec2 o = vec2(cos(a), sin(a)) * r * c * maxR * px; float cs = coc(vUv + o); float wgt = max(cs, c * 0.35) + 1e-3;
          acc += texture2D(tSrc, vUv + o) * wgt; wsum += wgt; }
        gl_FragColor = vec4((acc / wsum).rgb, c); }`, { tSrc: { value: null }, tDepth: { value: null }, px: { value: new THREE.Vector2() }, focus: { value: 1 }, aperture: { value: 0 }, maxR: { value: 12 }, near: { value: 0.1 }, far: { value: 100 } }),
    dofMix: mat(`uniform sampler2D tSharp; uniform sampler2D tBlur; uniform sampler2D tDepth; uniform float focus, aperture, near, far; varying vec2 vUv; ${LINZ}
      void main() { float z = linZ(texture2D(tDepth, vUv).x, near, far); float c = clamp(aperture * abs(z - focus) / max(z, 1e-3), 0.0, 1.0);
        vec3 s = texture2D(tSharp, vUv).rgb; vec3 b = texture2D(tBlur, vUv).rgb; gl_FragColor = vec4(mix(s, b, smoothstep(0.04, 0.35, c)), 1.0); }`,
      { tSharp: { value: null }, tBlur: { value: null }, tDepth: { value: null }, focus: { value: 1 }, aperture: { value: 0 }, near: { value: 0.1 }, far: { value: 100 } }),
    // soft-knee bright pass, from the full-res frame into the half-res first mip (a 4-tap box on the way down)
    bright: mat(`uniform sampler2D tSrc; uniform vec2 px; uniform float threshold, knee; varying vec2 vUv;
      void main() { vec3 c = 0.25 * (texture2D(tSrc, vUv + px * vec2(-0.5, -0.5)).rgb + texture2D(tSrc, vUv + px * vec2(0.5, -0.5)).rgb + texture2D(tSrc, vUv + px * vec2(-0.5, 0.5)).rgb + texture2D(tSrc, vUv + px * vec2(0.5, 0.5)).rgb);
        float br = max(c.r, max(c.g, c.b)); float rq = clamp(br - threshold + knee, 0.0, 2.0 * knee); rq = rq * rq / (4.0 * knee + 1e-4);
        float k = max(rq, br - threshold) / max(br, 1e-4); gl_FragColor = vec4(min(c * k, vec3(40.0)), 1.0); }`, { tSrc: { value: null }, px: { value: new THREE.Vector2() }, threshold: { value: 1 }, knee: { value: 0.5 } }),
    // the 13-tap downsample (Jimenez 2014) and the 9-tap tent upsample
    down: mat(`uniform sampler2D tSrc; uniform vec2 px; varying vec2 vUv;
      vec3 s(vec2 o) { return texture2D(tSrc, vUv + o * px).rgb; }
      void main() { vec3 a = s(vec2(-2, 2)), b = s(vec2(0, 2)), c = s(vec2(2, 2)), d = s(vec2(-2, 0)), e = s(vec2(0, 0)), f = s(vec2(2, 0)), g = s(vec2(-2, -2)), h = s(vec2(0, -2)), i = s(vec2(2, -2));
        vec3 j = s(vec2(-1, 1)), k = s(vec2(1, 1)), l = s(vec2(-1, -1)), m = s(vec2(1, -1));
        gl_FragColor = vec4(e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125, 1.0); }`, { tSrc: { value: null }, px: { value: new THREE.Vector2() } }),
    up: mat(`uniform sampler2D tSrc; uniform sampler2D tBase; uniform vec2 px; uniform float radius; varying vec2 vUv;
      vec3 s(vec2 o) { return texture2D(tSrc, vUv + o * px * radius).rgb; }
      void main() { vec3 t = (s(vec2(-1, 1)) + s(vec2(1, 1)) + s(vec2(-1, -1)) + s(vec2(1, -1))) + 2.0 * (s(vec2(0, 1)) + s(vec2(0, -1)) + s(vec2(-1, 0)) + s(vec2(1, 0))) + 4.0 * s(vec2(0, 0));
        gl_FragColor = vec4(texture2D(tBase, vUv).rgb + t / 16.0, 1.0); }`, { tSrc: { value: null }, tBase: { value: null }, px: { value: new THREE.Vector2() }, radius: { value: 1 } }),
    // the occlusion mask for the rays: the sky only (depth at the far plane), its brightness above a floor
    rayMask: mat(`uniform sampler2D tSrc; uniform sampler2D tDepth; uniform vec2 sun; uniform float aspect; varying vec2 vUv;
      void main() { float d = texture2D(tDepth, vUv).x; vec3 c = texture2D(tSrc, vUv).rgb; float sky = step(0.99999, d);
        vec2 dv = (vUv - sun) * vec2(aspect, 1.0); float near = exp(-dot(dv, dv) * 6.0);
        gl_FragColor = vec4(sky * max(c - 0.35, 0.0) * (0.35 + near), 1.0); }`, { tSrc: { value: null }, tDepth: { value: null }, sun: { value: new THREE.Vector2(0.5, 1) }, aspect: { value: 0.5625 } }),
    rays: mat(`uniform sampler2D tSrc; uniform vec2 sun; uniform float decay, len; varying vec2 vUv;
      void main() { vec2 d = (vUv - sun) * len / 64.0; vec2 uv = vUv; vec3 acc = vec3(0.0); float w = 1.0;
        for (int i = 0; i < 64; i++) { uv -= d; acc += texture2D(tSrc, clamp(uv, 0.0, 1.0)).rgb * w; w *= decay; }
        gl_FragColor = vec4(acc / 64.0, 1.0); }`, { tSrc: { value: null }, sun: { value: new THREE.Vector2(0.5, 1) }, decay: { value: 0.97 }, len: { value: 0.9 } }),
    final: mat(`uniform sampler2D tSrc; uniform sampler2D tBloom; uniform sampler2D tRays; uniform sampler2D tDepth;
      uniform float bloom, rays, exposure, near, far, haze, hazePhase; uniform vec3 sunColor, hazeColor, sunDir;
      uniform mat4 invProj, camWorld; uniform float temp, tintG, contrast, pivot, sat, vib, split, vig; uniform vec3 lift, gamma, gain, shadowT, highT; varying vec2 vUv; ${LINZ}
      vec3 aces(vec3 x) { const mat3 i = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
        const mat3 o = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
        vec3 v = i * x; vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return clamp(o * (a / b), 0.0, 1.0); }
      float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
      vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      void main() {
        vec3 c = texture2D(tSrc, vUv).rgb;
        float d = texture2D(tDepth, vUv).x; float z = d >= 0.99999 ? far : linZ(d, near, far);
        vec4 vp = invProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 vd = normalize((camWorld * vec4(normalize(vp.xyz / vp.w), 0.0)).xyz);
        float mu = dot(vd, sunDir), g = hazePhase; float hg = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5) / 12.566;
        float tr = 1.0 - exp(-z * haze); c = mix(c, hazeColor + sunColor * hg * 2.0, tr * step(d, 0.99999));
        c += texture2D(tBloom, vUv).rgb * bloom + texture2D(tRays, vUv).rgb * sunColor * rays;
        c = aces(c * exposure);
        c *= vec3(1.0 + 0.1 * temp, 1.0 + 0.05 * tintG, 1.0 - 0.1 * temp);
        c = pow(max(gain * (c + lift * (1.0 - c)), 0.0), 1.0 / gamma);
        c = (c - pivot) * contrast + pivot;
        float l = luma(c); float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)); float s0 = mx - mn;
        c = mix(vec3(l), c, sat * (1.0 + vib * (1.0 - s0)));
        float sh = 1.0 - smoothstep(0.0, 0.55, l), hi = smoothstep(0.45, 1.0, l);
        c += split * (shadowT - 0.5) * sh * 0.5 + split * (highT - 0.5) * hi * 0.5;
        vec2 q = vUv - 0.5; c *= 1.0 - vig * smoothstep(0.25, 0.95, dot(q * vec2(1.25, 0.9), q * vec2(1.25, 0.9)) * 2.2);
        c = srgb(clamp(c, 0.0, 1.0));
        float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); c += (n - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0); }`, {
      tSrc: { value: null }, tBloom: { value: null }, tRays: { value: null }, tDepth: { value: null }, bloom: { value: 0.6 }, rays: { value: 0 }, exposure: { value: 1 }, near: { value: 0.1 }, far: { value: 100 },
      haze: { value: 0 }, hazePhase: { value: 0.6 }, sunColor: { value: new THREE.Color() }, hazeColor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
      invProj: { value: new THREE.Matrix4() }, camWorld: { value: new THREE.Matrix4() }, temp: { value: 0 }, tintG: { value: 0 }, contrast: { value: 1 }, pivot: { value: 0.45 }, sat: { value: 1 }, vib: { value: 0 },
      split: { value: 0 }, vig: { value: 0 }, lift: { value: new THREE.Vector3() }, gamma: { value: new THREE.Vector3(1, 1, 1) }, gain: { value: new THREE.Vector3(1, 1, 1) },
      shadowT: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, highT: { value: new THREE.Vector3(0.5, 0.5, 0.5) } }),
  };
  const c: Chain = { hdr: rt(w, h, true), dof: rt(w, h), half: rt(hw, hh), blur: rt(hw, hh), mips, ups, rayIn: rt(Math.round(w / 4), Math.round(h / 4)), rayOut: rt(Math.round(w / 4), Math.round(h / 4)), quad, cam, scene, mats };
  env.cache.set(key, c);
  return c;
};

const tc = (c: THREE.ColorRepresentation) => { const k = new THREE.Color(c); return new THREE.Vector3(k.r, k.g, k.b); };

/** Render `scene` through the chain and draw it onto ctx (the whole frame, opaque). */
export const drawPost = (ctx: Ctx, env: Env, scene: THREE.Scene, camera: THREE.PerspectiveCamera, o: PostOpts = {}) => {
  const st = stage(env, { ss: 2, shadows: true }), r = st.renderer, W = st.w, H = st.h, C = chain(env, W, H), M = C.mats;
  const pass = (m: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) => { C.quad.material = m; r.setRenderTarget(target); r.render(C.scene, C.cam); };
  const px = (t: THREE.WebGLRenderTarget) => new THREE.Vector2(1 / t.width, 1 / t.height);
  camera.aspect = env.W / env.H; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  scene.updateMatrixWorld(true);
  r.toneMapping = THREE.NoToneMapping; r.toneMappingExposure = 1;
  if (r.shadowMap.enabled) r.shadowMap.needsUpdate = true;
  r.setRenderTarget(C.hdr); r.setClearColor(new THREE.Color(o.clear ?? "#000000"), 1); r.clear(true, true, true);
  r.render(scene, camera);
  const near = camera.near, far = camera.far;
  // 1 · depth of field
  let src: THREE.WebGLRenderTarget = C.hdr;
  if (o.dof && o.dof.aperture > 0) {
    M.copy.uniforms.tSrc.value = C.hdr.texture; pass(M.copy, C.half);
    Object.assign(M.blur.uniforms, {}); const b = M.blur.uniforms;
    b.tSrc.value = C.half.texture; b.tDepth.value = C.hdr.depthTexture; b.px.value = px(C.half); b.focus.value = o.dof.focus; b.aperture.value = o.dof.aperture; b.maxR.value = o.dof.max ?? 14; b.near.value = near; b.far.value = far;
    pass(M.blur, C.blur);
    const m = M.dofMix.uniforms; m.tSharp.value = C.hdr.texture; m.tBlur.value = C.blur.texture; m.tDepth.value = C.hdr.depthTexture; m.focus.value = o.dof.focus; m.aperture.value = o.dof.aperture; m.near.value = near; m.far.value = far;
    pass(M.dofMix, C.dof); src = C.dof;
  }
  // 2 · bloom
  const bu = M.bright.uniforms; bu.tSrc.value = src.texture; bu.px.value = px(src); bu.threshold.value = o.threshold ?? 1.0; bu.knee.value = o.knee ?? 0.5;
  pass(M.bright, C.mips[0]);
  for (let i = 1; i < C.mips.length; i++) { M.down.uniforms.tSrc.value = C.mips[i - 1].texture; M.down.uniforms.px.value = px(C.mips[i - 1]); pass(M.down, C.mips[i]); }
  let acc = C.mips[C.mips.length - 1];
  for (let i = C.mips.length - 2; i >= 0; i--) { const u = M.up.uniforms; u.tSrc.value = acc.texture; u.tBase.value = C.mips[i].texture; u.px.value = px(acc); u.radius.value = 1; pass(M.up, C.ups[i]); acc = C.ups[i]; }
  // 3 · volumetric light: rays from the visible sky toward the sun's screen position
  const sunW = o.sun ?? new THREE.Vector3(0, 100, 0), sp = sunW.clone().project(camera), sun = new THREE.Vector2(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5);
  const behind = sp.z > 1; const rk = (o.rays ?? 0) * (behind ? 0 : 1);
  if (rk > 0) {
    const mm = M.rayMask.uniforms; mm.tSrc.value = C.hdr.texture; mm.tDepth.value = C.hdr.depthTexture; mm.sun.value = sun; mm.aspect.value = env.W / env.H; pass(M.rayMask, C.rayIn);
    const ru = M.rays.uniforms; ru.tSrc.value = C.rayIn.texture; ru.sun.value = sun; ru.decay.value = o.rayDecay ?? 0.97; ru.len.value = o.rayLength ?? 0.9; pass(M.rays, C.rayOut);
  } else { M.copy.uniforms.tSrc.value = C.mips[C.mips.length - 1].texture; r.setRenderTarget(C.rayOut); r.setClearColor(0x000000, 1); r.clear(true, false, false); }
  // 4 + 5 · composite, tone map, grade
  const g = o.grade ?? {}, f = M.final.uniforms;
  f.tSrc.value = src.texture; f.tBloom.value = acc.texture; f.tRays.value = C.rayOut.texture; f.tDepth.value = C.hdr.depthTexture;
  f.bloom.value = o.bloom ?? 0.6; f.rays.value = rk; f.exposure.value = g.exposure ?? 1; f.near.value = near; f.far.value = far;
  f.haze.value = o.haze ?? 0; f.hazePhase.value = o.hazePhase ?? 0.6; (f.sunColor.value as THREE.Color).set(o.sunColor ?? "#fff1d0"); (f.hazeColor.value as THREE.Color).set(o.hazeColor ?? "#c8dce8");
  (f.sunDir.value as THREE.Vector3).copy(sunW).sub(camera.position).normalize();
  (f.invProj.value as THREE.Matrix4).copy(camera.projectionMatrixInverse); (f.camWorld.value as THREE.Matrix4).copy(camera.matrixWorld);
  f.temp.value = g.temp ?? 0; f.tintG.value = g.tint ?? 0; f.contrast.value = g.contrast ?? 1; f.pivot.value = g.pivot ?? 0.45; f.sat.value = g.saturation ?? 1; f.vib.value = g.vibrance ?? 0;
  f.split.value = g.split ?? 0; f.vig.value = g.vignette ?? 0;
  (f.lift.value as THREE.Vector3).set(...(g.lift ?? [0, 0, 0])); (f.gamma.value as THREE.Vector3).set(...(g.gamma ?? [1, 1, 1])); (f.gain.value as THREE.Vector3).set(...(g.gain ?? [1, 1, 1]));
  (f.shadowT.value as THREE.Vector3).copy(tc(g.shadows ?? "#808080")); (f.highT.value as THREE.Vector3).copy(tc(g.highlights ?? "#808080"));
  pass(M.final, null);
  r.setRenderTarget(null);
  const gl = r.getContext();
  if (gl.isContextLost()) throw new Error("drawPost: WebGL context lost. The frame was NOT drawn; re-render it in a fresh page.");
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const w2 = Math.round(env.W * env.scale), h2 = Math.round(env.H * env.scale);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(r.domElement as CanvasImageSource, 0, 0, W, H, 0, 0, w2, h2);
  ctx.restore();
  return { sun, sunVisible: !behind };
};
