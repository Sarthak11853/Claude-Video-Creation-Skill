// THE SINGING LAKE WORLD. Everything "Frozen Lakes Can Sing?!" shows, built once (memo) and posed from the frame alone by
// lake.ts. The diagrams are schematic: their waves, rings and arrows are exaggerated illustrations, not visible sound or
// measured deformation.
//
//   Lake       one frozen lake at sunrise: a noise-displaced snowy basin and far mountains, a rocky shoreline (instanced,
//              noise-displaced boulders), snowy pines (instanced, swaying), a wooden viewing platform on the bank with two
//              glowing lanterns, and a small open inlet by the shore (a water shader) with thin ice fragments bobbing.
//   Ice        a custom ice shader: depth tint, a natural fracture network (Voronoi), frozen bubbles, snow drifts, fresnel
//              sky reflection, a sun glint and twinkling frost sparkles; a hero crack that grows along a path; schematic
//              sound rings; a gentle flexing bulge and a travelling flexural ripple (vertex displacement).
//   Snow       falling snow and diamond dust that sparkles in the sun (a particle system).
//   Section    the cross-section diagram: an ice slab floating on water (a second water shader with caustics and rising
//              bubbles) between two snowy shores; the slab flexes (a travelling wave, a drum mode), glows under stress, and
//              radiates schematic sound arcs into the air.
//   Drum       a small educational drum in the studio: lacquered shell, brass hoops, chrome lugs, a membrane that vibrates.
//   Arrows     instanced emissive schematic arrows (expansion, contraction, pressure).
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Env } from "./core";
import { softShadows, emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { noise3, dotTexture } from "./cleoWorld";
import { sstep } from "./sandboxWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };
const pbr = (color: THREE.ColorRepresentation, roughness = 0.5, metalness = 0, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...o });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
const swayU = { uT: { value: 0 } };
const sway = (m: THREE.Material, amp: number, key: string) => {
  m.onBeforeCompile = (s) => { s.uniforms.uT = swayU.uT;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 ip = instanceMatrix[3].xyz; float h = max(position.y, 0.0); float ph = ip.x * 1.7 + ip.z * 1.3;
        transformed.x += ${amp.toFixed(3)} * h * h * sin(uT * 0.9 + ph); transformed.z += ${(amp * 0.6).toFixed(3)} * h * h * cos(uT * 0.7 + ph * 0.7); }
      #endif`); };
  m.customProgramCacheKey = () => key;
};
const GLSL_NOISE = `float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
  vec2 vor(vec2 p) { vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y));
    vec2 o = vec2(h2(i + g), h2(i + g + 17.3)); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return vec2(d1, d2); }`;

// ---------------------------------------------------------------- SKY: a sunrise dome over snow (at the far plane)
export type SkyU = { uSun: { value: THREE.Vector3 }; uK: { value: number }; uWarm: { value: number } };
const buildSky = (): { root: THREE.Mesh; u: SkyU } => {
  const u: SkyU = { uSun: { value: V(0, 1, 0) }, uK: { value: 1 }, uWarm: { value: 1 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 uSun; uniform float uK; uniform float uWarm; varying vec3 vD;
      float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() { vec3 d = normalize(vD); float y = clamp(d.y, -0.2, 1.0);
        vec3 zen = mix(vec3(0.16, 0.36, 0.74), vec3(0.2, 0.3, 0.6), uWarm), hor = mix(vec3(0.8, 0.88, 0.96), vec3(1.0, 0.7, 0.45), uWarm);
        vec3 c = mix(hor, zen, pow(max(y, 0.0), 0.5));
        float s = max(dot(d, normalize(uSun)), 0.0);
        c += mix(vec3(1.0, 0.85, 0.6), vec3(1.0, 0.62, 0.3), uWarm) * (pow(s, 5.0) * 0.4 + pow(s, 40.0) * 0.6);
        float cl = n3(d * vec3(3.0, 10.0, 3.0) + 2.0) * 0.6 + n3(d * vec3(7.0, 22.0, 7.0)) * 0.4; cl = smoothstep(0.55, 0.8, cl) * smoothstep(0.03, 0.25, y) * (1.0 - smoothstep(0.55, 0.9, y));
        c = mix(c, mix(vec3(1.0), vec3(1.0, 0.8, 0.66), uWarm) * (1.0 + 0.6 * pow(s, 4.0)), cl * 0.7);
        c += uK * (pow(s, 2500.0) * 40.0 + pow(s, 400.0) * 2.5) * vec3(1.0, 0.88, 0.66);
        c = mix(c, vec3(0.86, 0.9, 0.98), smoothstep(0.0, -0.15, d.y));
        gl_FragColor = vec4(c, 1.0); }` }));
  dome.frustumCulled = false; dome.renderOrder = -10;
  return { root: dome, u };
};

// ---------------------------------------------------------------- the LAKE (lake-local: the bank near Mike is the origin; the lake lies toward -z)
export const LC = V(0, 0, -14), RX = 16, RZ = 12;
const TN = noise3(5757), TM = noise3(5758);
const ell = (x: number, z: number) => Math.hypot((x - LC.x) / RX, (z - LC.z) / RZ);
export const lakeH = (x: number, z: number) => { const e = ell(x, z), n = TN(x * 0.05 + 3, 0.4, z * 0.05 + 3, 4), m = TM(x * 0.4, 1.3, z * 0.4, 3);
  if (e < 0.96) return -0.6;
  const near = sstep(-3, 6, z) * (1 - sstep(4, 14, Math.abs(x)));   // the foreground bank: kept gentle for standing
  return -0.6 + 0.9 * sstep(0.96, 1.08, e) + sstep(1.08, 2.0, e) * (2.6 * (n - 0.3)) * (1 - 0.85 * near) + 0.08 * (m - 0.5) + sstep(2.6, 4.5, e) * 26 * (TN(x * 0.012 + 9, 2.2, z * 0.012 + 9, 4) - 0.25); };
export const HOLE = { x: -11.0, z: -7.0, r: 1.9 };                // the open inlet (lake-local)
export type IceU = { uT: { value: number }; uSunW: { value: THREE.Vector3 }; uCrack: { value: number }; uCrackGlow: { value: number }; uCrackA: { value: THREE.Vector2 }; uCrackLen: { value: number };
  uRing0: { value: THREE.Vector4 }; uRing1: { value: THREE.Vector4 }; uFlex: { value: THREE.Vector4 }; uWave: { value: THREE.Vector4 }; uSnow: { value: number }; uWarm: { value: number };
  uFogC: { value: THREE.Color }; uFog: { value: THREE.Vector2 } };
const buildIce = () => {
  const u: IceU = { uT: { value: 0 }, uSunW: { value: V(0, 1, 0) }, uCrack: { value: 0 }, uCrackGlow: { value: 0 }, uCrackA: { value: new THREE.Vector2(-4, 6) }, uCrackLen: { value: 9 },
    uRing0: { value: new THREE.Vector4(0, 0, 0, 0) }, uRing1: { value: new THREE.Vector4(0, 0, 0, 0) }, uFlex: { value: new THREE.Vector4(0, 0, 0, 0) }, uWave: { value: new THREE.Vector4(0, 0, 0, 0) },
    uSnow: { value: 1 }, uWarm: { value: 1 }, uFogC: { value: new THREE.Color("#e8d8d0") }, uFog: { value: new THREE.Vector2(30, 140) } };
  const g = new THREE.PlaneGeometry(RX * 2.2, RZ * 2.2, 260, 200); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u as unknown as Record<string, THREE.IUniform>, fog: false,
    vertexShader: `uniform vec4 uFlex; uniform vec4 uWave; varying vec3 vW; varying vec2 vL;
      void main() { vec3 p = position; vec2 q = p.xz;
        float df = length(q - uFlex.xy); p.y += uFlex.z * exp(-df * df / 2.5) * sin(df * 3.2 - uFlex.w);
        float dw = length(q - uWave.xy); p.y += uWave.w * exp(-pow((dw - uWave.z) / 1.1, 2.0)) * sin(dw * 4.0 - uWave.z * 4.0);
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vL = q; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; uniform vec3 uSunW; uniform float uCrack; uniform float uCrackGlow; uniform vec2 uCrackA; uniform float uCrackLen; uniform vec4 uRing0; uniform vec4 uRing1;
      uniform float uSnow; uniform float uWarm; uniform vec3 uFogC; uniform vec2 uFog; varying vec3 vW; varying vec2 vL;
      ${GLSL_NOISE}
      float cpath(float x) { return 0.9 * sin(x * 0.35 + 0.4) + 0.35 * sin(x * 1.1 + 2.0) + 0.12 * sin(x * 3.7) + 0.05 * sin(x * 11.0); }
      void main() { vec2 p = vL; float e = length(p / vec2(${RX.toFixed(1)}, ${RZ.toFixed(1)})) + 0.025 * (n2(p * 0.7) - 0.5); if (e > 1.07) discard;
        vec2 hp = p - vec2(${(HOLE.x - LC.x).toFixed(2)}, ${(HOLE.z - LC.z).toFixed(2)}); float hd = length(hp) / ${HOLE.r.toFixed(2)} + 0.22 * (n2(p * 2.6) - 0.5); if (hd < 1.0) discard;
        vec3 nd = normalize(cross(dFdx(vW), dFdy(vW))); if (nd.y < 0.0) nd = -nd;
        vec2 mr = vec2(n2(p * 3.0 + uT * 0.02) - 0.5, n2(p * 3.0 + 9.0) - 0.5);
        vec3 n = normalize(nd + vec3(mr.x, 0.0, mr.y) * 0.04);
        vec3 vv = normalize(cameraPosition - vW), sun = normalize(uSunW);
        float tn = fbm(p * 0.22);
        vec3 deep = vec3(0.02, 0.12, 0.24), clear = vec3(0.09, 0.4, 0.6); vec3 col = mix(deep, clear, clamp(tn * 0.9 + 0.05, 0.0, 1.0));
        col = mix(col, vec3(0.16, 0.55, 0.68), smoothstep(0.75, 1.0, e) * 0.5);
        vec2 v1 = vor(p * 0.5), v2 = vor(p * 1.6 + 3.0); float cr = 1.0 - smoothstep(0.0, 0.035, v1.y - v1.x), cr2 = 1.0 - smoothstep(0.0, 0.028, v2.y - v2.x);
        col = mix(col, vec3(0.72, 0.9, 1.0), cr * 0.38 + cr2 * 0.16 * fbm(p * 0.9));
        vec2 bc = floor(p * 7.0); float bb = step(0.975, h2(bc)) * smoothstep(0.32, 0.05, length(fract(p * 7.0) - 0.5)); col += bb * vec3(0.5, 0.65, 0.75);
        float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, vv), 0.0), 5.0); vec3 rd = reflect(-vv, n);
        vec3 sky = mix(mix(vec3(0.85, 0.9, 0.98), vec3(1.0, 0.7, 0.48), uWarm), vec3(0.25, 0.42, 0.78), pow(max(rd.y, 0.0), 0.5));
        col = mix(col, sky, fr * 0.55);
        float sd = max(dot(rd, sun), 0.0); col += vec3(1.0, 0.82, 0.6) * (pow(sd, 700.0) * 10.0 + pow(sd, 50.0) * 0.25);
        float sn = smoothstep(0.52, 0.72, fbm(p * 0.16 + 5.0) + (e - 0.72) * 0.9) * uSnow;
        vec3 snowC = vec3(0.8, 0.86, 0.95) * (0.62 + 0.35 * max(dot(nd, sun), 0.0)) + vec3(0.06, 0.03, 0.0) * uWarm; col = mix(col, snowC, sn);
        vec2 gc = floor(p * 26.0); float gl = step(0.992, h2(gc + 3.1)) * (0.4 + 0.6 * sin(uT * 2.3 + h2(gc) * 60.0)) * pow(sd, 6.0) * smoothstep(0.3, 0.0, length(fract(p * 26.0) - 0.5));
        col += vec3(1.0, 0.95, 0.85) * gl * 7.0;
        float xx = p.x - uCrackA.x, reach = uCrackLen * uCrack, rv = step(0.0, xx) * (1.0 - smoothstep(reach - 0.15, reach, xx));
        float cz = uCrackA.y + cpath(xx), dz = abs(p.y - cz), w = 0.022 + 0.018 * n2(p * 5.0);
        float bz = cz + 0.35 * cpath(xx * 1.9 + 4.0) * smoothstep(1.5, 3.0, xx) * (1.0 - smoothstep(4.5, 5.2, xx)); float bdz = abs(p.y - bz) + 1.0 - step(1.5, xx) * (1.0 - step(5.2, xx));
        float line = (1.0 - smoothstep(w * 0.4, w, dz)) + 0.7 * (1.0 - smoothstep(w * 0.3, w * 0.8, bdz));
        col = mix(col, vec3(0.92, 0.98, 1.0), clamp(line, 0.0, 1.0) * rv * 0.95);
        vec2 tip = vec2(uCrackA.x + reach, uCrackA.y + cpath(reach));
        col += vec3(0.4, 0.92, 1.0) * uCrackGlow * rv * (clamp(line, 0.0, 1.0) * 1.6 + exp(-dz * 9.0) * 0.25) + vec3(0.5, 0.95, 1.0) * uCrackGlow * exp(-length(p - tip) * 2.5) * step(0.01, uCrack) * (1.0 - step(0.999, uCrack)) * 1.2;
        for (int i = 0; i < 2; i++) { vec4 r = i == 0 ? uRing0 : uRing1; float d = length(p - r.xy); col += vec3(0.35, 0.95, 1.0) * r.w * exp(-pow((d - r.z) / 0.16, 2.0)) * 1.6; }
        float dist = length(vW - cameraPosition); col = mix(col, uFogC, smoothstep(uFog.x, uFog.y, dist));
        gl_FragColor = vec4(col, 1.0); }` }));
  m.position.set(LC.x, 0, LC.z); m.castShadow = false; m.receiveShadow = false; m.renderOrder = 1;
  return { root: m, u };
};
// a snowy pine: a trunk, four tiers of cones, each with a snow cap (vertex colours)
const pineGeo = () => { const parts: THREE.BufferGeometry[] = [];
  const col = (g: THREE.BufferGeometry, c: THREE.Color) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
  const t = new THREE.CylinderGeometry(0.07, 0.11, 0.9, 7); t.translate(0, 0.45, 0); parts.push(col(t, new THREE.Color("#5a3e2c")));
  for (let k = 0; k < 4; k++) { const r = 0.85 - k * 0.17, h = 1.0 - k * 0.12, y = 0.55 + k * 0.62;
    const c = new THREE.ConeGeometry(r, h, 9); c.translate(0, y + h / 2, 0); parts.push(col(c, new THREE.Color("#164a3c").offsetHSL(0, 0, k * 0.02)));
    const s = new THREE.ConeGeometry(r * 0.72, h * 0.5, 9); s.translate(0, y + h * 0.78, 0); parts.push(col(s, new THREE.Color("#f2f6ff"))); }
  return mergeGeometries(parts.map((g) => { g.deleteAttribute("uv"); const gg = g.index ? g.toNonIndexed() : g; gg.computeVertexNormals(); return gg; }))!; };
const rockGeo = (seed: number) => { const g = new THREE.IcosahedronGeometry(1, 3), n = noise3(seed), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); v.multiplyScalar(1 + 0.35 * (n(v.x * 1.6, v.y * 1.6, v.z * 1.6, 3) - 0.5)); p.setXYZ(i, v.x, v.y * 0.62, v.z); } g.computeVertexNormals(); return g; };
// the inlet water (fresnel sky, waves, a sun glint)
export type WaterU = { uT: { value: number }; uSunW: { value: THREE.Vector3 } };
const waterU: WaterU = { uT: { value: 0 }, uSunW: { value: V(0, 1, 0) } };
const inletMat = () => new THREE.ShaderMaterial({ uniforms: waterU as unknown as Record<string, THREE.IUniform>, fog: false,
  vertexShader: `uniform float uT; varying vec3 vW; varying vec2 vL; void main() { vec3 p = position; p.y += 0.01 * sin(p.x * 5.0 + uT * 1.3) * sin(p.z * 4.0 - uT); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vL = position.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uT; uniform vec3 uSunW; varying vec3 vW; varying vec2 vL;
    vec2 wav(vec2 p, vec2 d, float k, float s, float a) { float ph = dot(p, d) * k + uT * s; return d * cos(ph) * a * k; }
    void main() { vec2 p = vL; vec2 g = wav(p, normalize(vec2(1.0, 0.3)), 7.0, 1.2, 0.012) + wav(p, normalize(vec2(-0.4, 1.0)), 11.0, 1.7, 0.008) + wav(p, normalize(vec2(0.7, -0.8)), 19.0, 2.4, 0.004);
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); vec3 vv = normalize(cameraPosition - vW); float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, vv), 0.0), 5.0);
      vec3 rd = reflect(-vv, n); vec3 sky = mix(vec3(1.0, 0.72, 0.5), vec3(0.28, 0.45, 0.8), pow(max(rd.y, 0.0), 0.6));
      vec3 c = mix(vec3(0.01, 0.07, 0.12), sky, fr); float sp = max(dot(rd, normalize(uSunW)), 0.0); c += (pow(sp, 500.0) * 26.0 + pow(sp, 40.0) * 0.7) * vec3(1.0, 0.82, 0.6);
      gl_FragColor = vec4(c, 1.0); }` });
export type Lake = { root: THREE.Group; ice: THREE.Mesh; iceU: IceU; frags: THREE.InstancedMesh; platform: THREE.Group; platY: number; lanterns: THREE.Mesh[]; setFrags: (f: number) => void };
export const PLAT = { x: 3.4, z: 0.9, y: 0.0 };
const buildLake = (): Lake => {
  const root = new THREE.Group(), r = rand(5757);
  // the snowy basin and far mountains (noise displaced; vertex coloured snow, blue shadows, rock where steep)
  const S = 300, SEG = 300, g = new THREE.PlaneGeometry(S, S, SEG, SEG); g.rotateX(-Math.PI / 2); g.translate(0, 0, -40);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), SN = new THREE.Color("#d9e2f0"), SB = new THREE.Color("#9fb6da"), RK = new THREE.Color("#6a6460");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = lakeH(x, z); p.setY(i, y); const n = TM(x * 0.15, 4.5, z * 0.15, 3); c.copy(SN).lerp(SB, n * 0.6); col.set([c.r, c.g, c.b], i * 3); }
  g.computeVertexNormals(); const nr = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const sl = 1 - nr.getY(i); if (sl > 0.35) { c.setRGB(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]).lerp(RK, sstep(0.35, 0.6, sl)); col.set([c.r, c.g, c.b], i * 3); } }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  root.add(mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })));
  const ice = buildIce(); root.add(ice.root);
  // the inlet water and its thin ice fragments
  const wg = new THREE.CircleGeometry(HOLE.r * 1.35, 64); wg.rotateX(-Math.PI / 2); const water = new THREE.Mesh(wg, inletMat()); water.position.set(HOLE.x, -0.05, HOLE.z); water.castShadow = false; root.add(water);
  const NFr = 46, frags = new THREE.InstancedMesh(rockGeo(91), pbr("#a8d8f0", 0.06, 0, { transparent: true, opacity: 0.55, clearcoat: 1, emissive: new THREE.Color("#2a6a8a"), emissiveIntensity: 0.2 }), NFr);
  const fr = Array.from({ length: NFr }, () => { const a = r() * TAU, d = Math.sqrt(r()) * HOLE.r * 0.95; return { x: HOLE.x + Math.cos(a) * d, z: HOLE.z + Math.sin(a) * d, s: 0.05 + 0.14 * r(), ry: r() * TAU, ph: r() * TAU }; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1), e = new THREE.Euler();
  const setFrags = (f: number) => { fr.forEach((o, i) => { const t = f / 30; e.set(0.06 * Math.sin(t * 1.3 + o.ph), o.ry + 0.05 * Math.sin(t * 0.4 + o.ph), 0.06 * Math.cos(t * 1.1 + o.ph)); q.setFromEuler(e);
      m4.compose(V(o.x + 0.03 * Math.sin(t * 0.5 + o.ph), -0.04 + 0.012 * Math.sin(t * 1.6 + o.ph), o.z), q, s.set(o.s * 1.3, o.s * 0.12, o.s * 1.0)); frags.setMatrixAt(i, m4); }); frags.instanceMatrix.needsUpdate = true; };
  setFrags(0); frags.castShadow = false; root.add(frags);
  // shoreline boulders (instanced, noise displaced, snow-dusted by vertex tint)
  const rm = pbr("#ffffff", 0.75, 0); const NR = 160, rocks = new THREE.InstancedMesh(rockGeo(77), rm, NR), tc = new THREE.Color();
  for (let i = 0; i < NR; i++) { const a = r() * TAU, ee = 0.99 + 0.12 * r(), x = LC.x + Math.cos(a) * RX * ee, z = LC.z + Math.sin(a) * RZ * ee;
    if (Math.hypot(x - PLAT.x, z - PLAT.z) < 2.4 || Math.hypot(x - HOLE.x, z - HOLE.z) < HOLE.r + 0.3) { i--; continue; }
    const k = 0.18 + 0.45 * r() * r(); q.setFromEuler(e.set(r() * 0.4, r() * TAU, r() * 0.4)); m4.compose(V(x, Math.max(lakeH(x, z), -0.05) + k * 0.15, z), q, s.set(k, k, k)); rocks.setMatrixAt(i, m4); rocks.setColorAt(i, tc.set(r() < 0.5 ? "#7a7470" : "#8e8a86").offsetHSL(0, 0, (r() - 0.5) * 0.1)); }
  root.add(rocks);
  // snowy pines around the lake (instanced, a slow sway)
  const pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }); sway(pm, 0.004, "lakePine");
  const NP = 900, pines = new THREE.InstancedMesh(pineGeo(), pm, NP);
  let pi = 0; while (pi < NP) { const a = r() * TAU, ee = 1.14 + 1.6 * Math.pow(r(), 0.7), x = LC.x + Math.cos(a) * RX * ee, z = LC.z + Math.sin(a) * RZ * ee;
    if (z > -1.2 && Math.abs(x) < 9 && z < 12) continue; if (z > 14) continue;
    const k = 0.9 + 1.3 * r(); q.setFromEuler(e.set(0, r() * TAU, 0)); m4.compose(V(x, lakeH(x, z) - 0.1, z), q, s.set(k, k * (0.85 + 0.45 * r()), k)); pines.setMatrixAt(pi, m4); pines.setColorAt(pi, tc.setHSL(0, 0, 0.75 + 0.35 * r())); pi++; }
  root.add(pines);
  // a few pines framing the foreground bank
  const NF = 26, fpines = new THREE.InstancedMesh(pineGeo(), pm, NF);
  for (let i = 0; i < NF; i++) { const sd = i % 2 ? 1 : -1, x = sd * (7 + 6 * r()), z = -1 + 10 * r(), k = 1.1 + 0.9 * r(); q.setFromEuler(e.set(0, r() * TAU, 0)); m4.compose(V(x, lakeH(x, z) - 0.1, z), q, s.set(k, k, k)); fpines.setMatrixAt(i, m4); fpines.setColorAt(i, tc.setHSL(0, 0, 0.8 + 0.3 * r())); }
  root.add(fpines);
  // the viewing platform on the bank (planks, posts, a rail on the lake side, two lanterns)
  const platform = new THREE.Group(), platY = Math.max(lakeH(PLAT.x, PLAT.z), 0.2) + 0.32; platform.position.set(PLAT.x, 0, PLAT.z); root.add(platform);
  const wood = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.75 }), NPl = 10, planks = new THREE.InstancedMesh(new RoundedBoxGeometry(0.26, 0.05, 1.9, 2, 0.015), wood, NPl);
  for (let i = 0; i < NPl; i++) { m4.makeTranslation(-1.2 + i * 0.265, platY, 0); planks.setMatrixAt(i, m4); planks.setColorAt(i, tc.set("#a8724a").offsetHSL(0, 0, (r() - 0.5) * 0.12)); }
  planks.castShadow = planks.receiveShadow = true; platform.add(planks);
  const snowTop = mesh(new RoundedBoxGeometry(2.7, 0.02, 0.35, 2, 0.01), pbr("#f4f8ff", 0.7)); snowTop.position.set(0, platY + 0.03, 0.78); platform.add(snowTop);
  const postM = pbr("#7a4e30", 0.8), lanterns: THREE.Mesh[] = [];
  for (const [x, z] of [[-1.25, -0.9], [1.25, -0.9], [-1.25, 0.9], [1.25, 0.9]]) { const pst = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 10), postM); pst.position.set(x, platY + 0.65 - 0.6, z); platform.add(pst); }
  const rail = mesh(new THREE.BoxGeometry(2.6, 0.05, 0.06), pbr("#8a5a38", 0.7)); rail.position.set(0, platY + 0.62, -0.9); platform.add(rail);
  const railSnow = mesh(new THREE.BoxGeometry(2.6, 0.025, 0.07), pbr("#f4f8ff", 0.7)); railSnow.position.set(0, platY + 0.66, -0.9); platform.add(railSnow);
  for (const x of [-1.25, 1.25]) { const cage = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.16, 12, 1, true), pbr("#2a2e36", 0.4, 0.7, { side: THREE.DoubleSide })); cage.position.set(x, platY + 0.78, -0.9); platform.add(cage);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), emissiveGlow("#ffb040", 3)); bulb.position.set(x, platY + 0.78, -0.9); platform.add(bulb); lanterns.push(bulb);
    const cap = mesh(new THREE.ConeGeometry(0.1, 0.08, 12), pbr("#2a2e36", 0.4, 0.7)); cap.position.set(x, platY + 0.9, -0.9); platform.add(cap); }
  return { root, ice: ice.root, iceU: ice.u, frags, platform, platY, lanterns, setFrags };
};

// ---------------------------------------------------------------- SNOW: falling flakes and diamond dust (a particle system)
export type SnowU = { uT: { value: number }; uK: { value: number }; uSunW: { value: THREE.Vector3 } };
const buildSnow = (dot: THREE.Texture) => {
  const r = rand(5759), NS = 4200, pp = new Float32Array(NS * 3), ps = new Float32Array(NS);
  for (let i = 0; i < NS; i++) { pp.set([(r() - 0.5) * 30, r() * 9, -22 + r() * 30], i * 3); ps[i] = 0.4 + r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pp, 3)); g.setAttribute("aS", new THREE.BufferAttribute(ps, 1));
  const u = { uT: { value: 0 }, uK: { value: 1 }, uSunW: { value: V(0, 1, 0) }, uMap: { value: dot } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aS; uniform float uT; varying float vK;
      void main() { vec3 p = position; p.y = mod(p.y - uT * (0.25 + 0.3 * aS), 9.0); p.x += sin(uT * 0.5 + aS * 11.0) * 0.4 + uT * 0.08; p.z += cos(uT * 0.4 + aS * 7.0) * 0.3;
        vK = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(uT * 3.0 + aS * 50.0), 6.0) * 2.0; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = aS * 34.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uK; varying float vK; void main() { float a = texture2D(uMap, gl_PointCoord).a * vK * uK; gl_FragColor = vec4(vec3(1.0, 0.95, 0.9) * a, a); }` }));
  pts.frustumCulled = false;
  return { root: pts, u: u as unknown as SnowU };
};

// ---------------------------------------------------------------- the SECTION (the cross-section diagram, built at the origin)
export const SEC = { L: 4.8, T: 0.3, D: 1.2 };
export type SectionU = { uA: { value: number }; uX0: { value: number }; uR: { value: number }; uM: { value: number }; uPh: { value: number } };
export type Section = { root: THREE.Group; slab: THREE.Mesh; slabM: THREE.MeshPhysicalMaterial; shores: THREE.Mesh[]; crack: THREE.Mesh; rings: THREE.Mesh[]; u: SectionU; wU: { uT: { value: number } };
  set: (o: { L?: number; stress?: number; tint?: THREE.ColorRepresentation; crack?: number; f: number }) => void; surfY: (x: number) => number };
const buildSection = (): Section => {
  const root = new THREE.Group(), u: SectionU = { uA: { value: 0 }, uX0: { value: 0 }, uR: { value: 0 }, uM: { value: 0 }, uPh: { value: 0 } }, n = noise3(808);
  const tex = dataTex(512, 64, (d) => { const nn = noise3(64); for (let y = 0; y < 64; y++) for (let x = 0; x < 512; x++) { const v = nn(x * 0.03, y * 0.08, 0.2, 3), cr = Math.abs(nn(x * 0.012, y * 0.02, 4.4, 2) - 0.5) < 0.012 ? 1 : 0, bub = nn(x * 0.4, y * 0.4, 1.1, 1) > 0.82 ? 1 : 0;
    const c = 205 + 30 * v + 20 * cr + 30 * bub; d.set([Math.min(255, c - 40), Math.min(255, c - 8), 255, 255], (y * 512 + x) * 4); } });
  const sg = new THREE.BoxGeometry(SEC.L, SEC.T, SEC.D, 200, 2, 2);
  const slabM = pbr("#ffffff", 0.1, 0, { map: tex, transparent: true, opacity: 0.86, clearcoat: 1, clearcoatRoughness: 0.05, emissive: new THREE.Color("#2a6a90"), emissiveIntensity: 0.25, envMapIntensity: 1.3 });
  slabM.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uA; uniform float uX0; uniform float uR; uniform float uM; uniform float uPh;").replace("#include <begin_vertex>", `#include <begin_vertex>
      { float x = position.x; float d = abs(x - uX0); float en = exp(-pow((d - uR) / 0.9, 2.0)); transformed.y += uA * en * sin(d * 5.0 - uR * 5.0) + uM * cos(3.14159 * x / ${SEC.L.toFixed(2)}) * sin(uPh); }`); };
  slabM.customProgramCacheKey = () => "lakeSlab";
  const slab = mesh(sg, slabM); slab.position.y = SEC.T / 2 - 0.12; slab.renderOrder = 3; root.add(slab);
  // the water beneath (a second water shader: depth gradient, caustics under the ice, rising bubbles)
  const wU = { uT: { value: 0 } };
  const water = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.35, SEC.D * 0.98), new THREE.ShaderMaterial({ uniforms: wU, fog: false,
    vertexShader: `varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uT; varying vec3 vL; ${GLSL_NOISE}
      void main() { float y = (vL.y + 0.675) / 1.35; vec3 c = mix(vec3(0.01, 0.05, 0.14), vec3(0.04, 0.32, 0.42), pow(y, 1.4));
        float ca = fbm(vec2(vL.x * 2.2 + uT * 0.15, vL.z * 2.2 + uT * 0.1)); float cs = pow(1.0 - abs(ca - 0.5) * 2.0, 8.0); c += vec3(0.25, 0.7, 0.75) * cs * smoothstep(0.55, 1.0, y) * 0.6;
        vec2 bp = vec2(vL.x * 6.0, vL.y * 6.0 - uT * 1.2); vec2 bi = floor(bp); float b = step(0.93, h2(bi)) * smoothstep(0.3, 0.1, length(fract(bp) - 0.5)); c += b * vec3(0.4, 0.7, 0.8) * 0.6;
        gl_FragColor = vec4(c, 1.0); }` }));
  water.position.y = -0.12 - 0.675; water.renderOrder = 1; root.add(water);
  // two snowy shores (noise-displaced tops, rock sides)
  const shores: THREE.Mesh[] = [];
  for (const sd of [-1, 1]) { const g = new THREE.BoxGeometry(1.9, 1.9, SEC.D * 1.05, 30, 16, 4), p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), outer = sd * x > -0.9;
      let yy = y; if (y > 0.94) yy = y + 0.18 * (n(x * 2 + sd * 7, z * 2, 0.3, 3) - 0.5) + 0.25 * sstep(-0.95, 0.9, sd * x);
      const xx = x + (outer && Math.abs(sd * x + 0.95) > 0.01 ? 0.06 * (n(y * 3, z * 3, sd * 2, 2) - 0.5) : 0); p.setXYZ(i, xx, yy, z);
      c.set(yy > 0.86 ? "#f4f8ff" : "#6e6560").offsetHSL(0, 0, 0.08 * (n(x * 6, y * 6, z * 6, 2) - 0.5)); col.set([c.r, c.g, c.b], i * 3); }
    g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const m = mesh(g, pbr("#ffffff", 0.8, 0, { vertexColors: true })); m.position.set(sd * (SEC.L / 2 + 0.95), 0.25 - 0.95, 0); root.add(m); shores.push(m); }
  // the crack (a bright sliver through the slab) and schematic sound arcs
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.03, SEC.T * 1.02), emissiveGlow("#bff6ff", 2.4)); crack.position.set(0, SEC.T / 2 - 0.12, SEC.D / 2 + 0.002); root.add(crack);
  const rings = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 72, Math.PI), new THREE.MeshBasicMaterial({ color: "#5ff2ff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    m.renderOrder = 9; root.add(m); return m; });
  const set = (o: { L?: number; stress?: number; tint?: THREE.ColorRepresentation; crack?: number; f: number }) => {
    slab.scale.x = o.L ?? 1; wU.uT.value = o.f / 30;
    slabM.emissive.set(o.tint ?? "#2a6a90").lerp(new THREE.Color("#ff8a3a"), o.stress ?? 0); slabM.emissiveIntensity = 0.25 + 0.7 * (o.stress ?? 0);
    crack.visible = (o.crack ?? 0) > 0.01; crack.scale.y = Math.max(0.01, o.crack ?? 0); };
  const surfY = (x: number) => { const d = Math.abs(x - u.uX0.value), en = Math.exp(-Math.pow((d - u.uR.value) / 0.9, 2)); return SEC.T - 0.12 + u.uA.value * en * Math.sin(d * 5 - u.uR.value * 5) + u.uM.value * Math.cos((Math.PI * x) / SEC.L) * Math.sin(u.uPh.value); };
  return { root, slab, slabM, shores, crack, rings, u, wU, set, surfY };
};

// ---------------------------------------------------------------- the DRUM (a small educational drum)
export type Drum = { root: THREE.Group; u: { uDA: { value: number }; uDP: { value: number } }; top: number };
const buildDrum = (): Drum => {
  const root = new THREE.Group(), u = { uDA: { value: 0 }, uDP: { value: 0 } }, R = 0.42, H = 0.36, Y = 0.55;
  const shell = mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true), pbr("#d2452c", 0.25, 0.05, { clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide })); shell.position.y = Y; root.add(shell);
  const brass = pbr("#e0b050", 0.22, 1);
  for (const y of [Y + H / 2, Y - H / 2]) { const h = mesh(new THREE.TorusGeometry(R + 0.012, 0.018, 12, 64), brass); h.rotation.x = Math.PI / 2; h.position.y = y; root.add(h); }
  const lug = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.014, 0.1, 4, 8), pbr("#e8eef4", 0.12, 1), 8), m4 = new THREE.Matrix4();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m4.makeTranslation(Math.cos(a) * (R + 0.02), Y, Math.sin(a) * (R + 0.02)); lug.setMatrixAt(i, m4); } lug.castShadow = true; root.add(lug);
  const mg = new THREE.RingGeometry(0.0, R, 128, 40); mg.rotateX(-Math.PI / 2);
  const mm = pbr("#f4ead6", 0.55, 0, { sheen: 0.4, sheenColor: new THREE.Color("#ffffff") });
  mm.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uDA; uniform float uDP;").replace("#include <begin_vertex>", `#include <begin_vertex>
    { float r = length(position.xz) / ${R.toFixed(2)}; transformed.y += uDA * (cos(r * 1.5708) * sin(uDP) + 0.35 * r * (1.0 - r * r) * cos(atan(position.z, position.x)) * sin(uDP * 1.59)); }`); };
  mm.customProgramCacheKey = () => "lakeDrum";
  const mem = mesh(mg, mm); mem.position.y = Y + H / 2 + 0.002; root.add(mem);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5, leg = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 8), pbr("#2a2e36", 0.3, 0.8)); leg.position.set(Math.cos(a) * 0.3, 0.27, Math.sin(a) * 0.3); leg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); root.add(leg); }
  return { root, u, top: Y + H / 2 };
};

// ---------------------------------------------------------------- SCHEMATIC ARROWS (instanced, emissive)
export type Arrow = { from: THREE.Vector3; to: THREE.Vector3; color: THREE.ColorRepresentation; w?: number; k?: number };
export type Arrows = { root: THREE.InstancedMesh; set: (a: Arrow[]) => void };
const buildArrows = (): Arrows => {
  const shaft = new THREE.CylinderGeometry(1, 1, 1, 10); shaft.translate(0, 0.5, 0);
  const MAX = 120, mat = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true, opacity: 0.94, depthWrite: false, fog: false });
  const shafts = new THREE.InstancedMesh(shaft, mat, MAX), heads = new THREE.InstancedMesh((() => { const c = new THREE.ConeGeometry(1, 1, 16); c.translate(0, 0.5, 0); return c; })(), mat, MAX);
  shafts.add(heads); shafts.renderOrder = 9; heads.renderOrder = 9; shafts.castShadow = heads.castShadow = false; shafts.frustumCulled = heads.frustumCulled = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const set = (list: Arrow[]) => { for (let i = 0; i < MAX; i++) { const a = list[i];
      if (!a || (a.k ?? 1) < 0.01) { m4.makeScale(0, 0, 0); shafts.setMatrixAt(i, m4); heads.setMatrixAt(i, m4); continue; }
      const d = a.to.clone().sub(a.from), L = d.length() * (a.k ?? 1), w = a.w ?? 0.012, hl = Math.min(L * 0.45, w * 5); q.setFromUnitVectors(UP, d.normalize());
      m4.compose(a.from, q, V(w, Math.max(1e-4, L - hl), w)); shafts.setMatrixAt(i, m4);
      m4.compose(a.from.clone().addScaledVector(d, L - hl), q, V(w * 2.6, hl, w * 2.6)); heads.setMatrixAt(i, m4);
      c.set(a.color).multiplyScalar(2.2); shafts.setColorAt(i, c); heads.setColorAt(i, c); }
    shafts.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; if (shafts.instanceColor) shafts.instanceColor.needsUpdate = true; if (heads.instanceColor) heads.instanceColor.needsUpdate = true; };
  set([{ from: V(0, 0, 0), to: V(0, 1, 0), color: "#ffffff", k: 0 }]);
  return { root: shafts, set };
};

// ---------------------------------------------------------------- the STUDIO (diagrams and the drum): a soft gradient cyc and a floor
export type Studio = { root: THREE.Group; u: { uTop: { value: THREE.Color }; uBot: { value: THREE.Color } }; floor: THREE.Mesh };
const buildStudio = (): Studio => {
  const root = new THREE.Group(), u = { uTop: { value: new THREE.Color("#123a5c") }, uBot: { value: new THREE.Color("#2a7480") } };
  const cyc = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, fog: false, depthWrite: false,
    vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uTop; uniform vec3 uBot; varying vec3 vP; void main() { vec3 d = normalize(vP); float t = clamp(d.y * 0.6 + 0.5, 0.0, 1.0); vec3 c = mix(uBot, uTop, t);
      c += vec3(0.4, 0.26, 0.1) * pow(max(dot(d, normalize(vec3(-0.6, 0.25, -0.7))), 0.0), 6.0) * 0.35; gl_FragColor = vec4(c, 1.0); }` }));
  cyc.renderOrder = -5; root.add(cyc);
  const floor = mesh(new THREE.CircleGeometry(6, 64), pbr("#123a48", 0.35, 0, { clearcoat: 0.6 })); floor.rotation.x = -Math.PI / 2; root.add(floor);
  return { root, u, floor };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; top: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; warm: THREE.PointLight;
  mike: Mike; sky: { root: THREE.Mesh; u: SkyU }; water: WaterU; lake: Lake; snow: { root: THREE.Points; u: SnowU }; studio: Studio; section: Section; drum: Drum; arrows: Arrows; sway: typeof swayU };
export const LAKE0 = V(0, 0, 300), STUDIO0 = V(0, 0, -300), DRUM0 = V(40, 0, -300);
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#e8d8d0"), 40, 200); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10, x = g.attributes.position.getX(i) / 10, z = g.attributes.position.getZ(i) / 10;
      c.set(y > 0.5 ? "#c8dcf4" : y > 0 ? (x < -0.3 && z < 0 ? "#ffc890" : "#c0d0e0") : "#e8eef8"); if (y > 0.2 && y < 0.35 && Math.abs(x) < 0.25) c.set("#ffffff"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight("#ffe7c0", 3.0); scene.add(key, key.target);
  softShadows(key, { size: 4, mapSize: 4096, far: 60 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.006;
  const rim = new THREE.DirectionalLight("#ffd090", 1.2); scene.add(rim, rim.target);
  const fill = new THREE.HemisphereLight("#cfe4ff", "#a8b8d0", 0.9); scene.add(fill);
  const front = new THREE.DirectionalLight("#fff2e0", 0.5); scene.add(front, front.target);
  const top = new THREE.DirectionalLight("#ffffff", 0.8); scene.add(top, top.target);
  const warm = new THREE.PointLight("#ffb46a", 0, 8, 1.5); scene.add(warm);
  const dot = dotTexture();
  const sky = buildSky(); scene.add(sky.root);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const lake = buildLake(), snow = buildSnow(dot), studio = buildStudio(), section = buildSection(), drum = buildDrum(), arrows = buildArrows();
  lake.root.position.copy(LAKE0); snow.root.position.copy(LAKE0); studio.root.position.copy(STUDIO0); section.root.position.copy(STUDIO0).add(V(0, 1.2, 0)); drum.root.position.copy(DRUM0);
  const studio2 = buildStudio(); studio2.root.position.copy(DRUM0); studio2.u.uTop.value.set("#173e5e"); studio2.u.uBot.value.set("#3a8088");   scene.add(lake.root, snow.root, studio.root, studio2.root, section.root, drum.root, arrows.root, ...section.rings);
  (drum.root as THREE.Group & { stage?: THREE.Group }).stage = studio2.root;
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rim, front, top, fill, fog, warm, mike, sky, water: waterU, lake, snow, studio, section, drum, arrows, sway: swayU };
};
export type Name = "mike" | "sky" | "lake" | "snow" | "studio" | "section" | "shores" | "drum" | "arrows" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D[]> = { mike: [w.mike.rig.root], sky: [w.sky.root], lake: [w.lake.root], snow: [w.snow.root], studio: [w.studio.root], section: [w.section.root], shores: w.section.shores,
    drum: [w.drum.root, (w.drum.root as THREE.Group & { stage: THREE.Group }).stage], arrows: [w.arrows.root], rings: w.section.rings };
  for (const [k, os] of Object.entries(objs)) for (const o of os) o.visible = on.has(k);
  if (on.has("section") && !on.has("shores")) w.section.shores.forEach((s) => (s.visible = false));
};
