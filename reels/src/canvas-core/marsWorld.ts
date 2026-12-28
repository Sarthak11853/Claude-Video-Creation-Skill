// THE WORLD of "Why Sunsets on Mars Are Blue!", built entirely in code.
//
//   Sky          one HDR sky shader for both planets: Earth (Rayleigh blue by day; orange and rose at sunset) and Mars
//                (butterscotch by day, darker at dusk, with a SUBTLE cool-blue glow only close to the solar disc, from
//                forward scattering by fine dust). The solar disc is small, and Mars's is about two thirds of Earth's.
//   Mars         a noise-displaced ridge (ridged fbm) in the foreground, a dusty plain and the distant rim of a crater;
//                vertex colours (ochre, rust, dark basalt) and a procedural normal map; instanced rocks and pebbles
//                (each a noise-displaced icosahedron); suspended dust as a particle system that brightens toward the sun.
//   Earth        rolling green hills (noise-displaced), instanced grass blades that sway and instanced trees, and a lake
//                with its own water shader (animated normals, Fresnel sky reflection, a sun glitter path).
//   Globe        Mars in space: a procedural albedo (ochre, dark regions, polar cap), a thin atmosphere rim, a starfield.
//   Rover        a six-wheeled rover INSPIRED by Curiosity (rocker-bogie legs, mast with a camera head, a power unit at the
//                back): an original model in PBR metals and plastics, not a replica.
//   Diagrams     simplified ray diagrams (HDR emissive rays that grow, molecules, dust grains): Earth by day, Earth at
//                sunset (a long grazing path), and Mars dust (blue in a narrow forward cone, red and orange spread wide).
//   Studio       the two apparent solar discs at the same angular scale, Mars's about two thirds of Earth's.
// Every value that changes is set from the frame by set(); nothing reads a clock.
import * as THREE from "three";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { noise3, dotTexture } from "./cleoWorld";
import { lin, sstep } from "./sandboxWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const linTex = (w: number, h: number, paint: (d: Uint8Array) => void, repeat = 1, srgb = false) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
const normalMap = (S: number, h: (x: number, y: number) => number, k: number, repeat = 1) => {
  const H = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = h(x / S, y / S);
  return linTex(S, S, (d) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const hx = H[y * S + ((x + 1) % S)] - H[y * S + ((x + S - 1) % S)], hy = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x];
    const n = V(-hx * k, -hy * k, 1).normalize(), i = (y * S + x) * 4; d[i] = Math.round((n.x * 0.5 + 0.5) * 255); d[i + 1] = Math.round((n.y * 0.5 + 0.5) * 255); d[i + 2] = Math.round((n.z * 0.5 + 0.5) * 255); d[i + 3] = 255; } }, repeat);
};
const tileNoise = (seed: number, f: number) => { const n = noise3(seed); return (x: number, y: number) => {
  const a = n(x * f, y * f, 0.5, 4), b = n((x - 1) * f, y * f, 0.5, 4), c = n(x * f, (y - 1) * f, 0.5, 4), d = n((x - 1) * f, (y - 1) * f, 0.5, 4);
  return (a * (1 - x) + b * x) * (1 - y) + (c * (1 - x) + d * x) * y; }; };
/** the sun's direction: azimuth toward -z (slightly right), elevation in radians */
export const sunDir = (el: number, az = 0.0) => V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
/** apparent solar radius in the sky shader (exaggerated equally on both planets so it reads; Mars = 2/3 of Earth's) */
export const SUN_R_EARTH = 0.016, SUN_R_MARS = SUN_R_EARTH * 0.66;

// ---------------------------------------------------------------- the sky (both planets)
export type SkyU = { uSun: { value: THREE.Vector3 }; uMode: { value: number }; uDusk: { value: number }; uGlow: { value: number }; uSunR: { value: number }; uSunI: { value: number }; uExp: { value: number } };
const skyMat = (U: SkyU) => new THREE.ShaderMaterial({ depthWrite: false, side: THREE.BackSide, uniforms: U as unknown as Record<string, THREE.IUniform>,
  vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: `uniform vec3 uSun; uniform float uMode, uDusk, uGlow, uSunR, uSunI, uExp; varying vec3 vD;
    void main() { vec3 d = normalize(vD); float y = d.y, h = max(y, 0.0); float mu = clamp(dot(d, uSun), -1.0, 1.0), ang = acos(mu);
      // Earth: Rayleigh blue by day; at sunset warm near the horizon and the sun, deep blue above
      vec3 eDay = mix(vec3(0.62, 0.78, 1.0), vec3(0.1, 0.3, 0.85), pow(smoothstep(0.0, 0.65, h), 0.7));
      vec3 eSet = mix(mix(vec3(1.35, 0.58, 0.26), vec3(0.85, 0.36, 0.42), smoothstep(0.03, 0.2, h)), vec3(0.09, 0.12, 0.36), smoothstep(0.15, 0.62, h));
      vec3 earth = mix(eDay, eSet, uDusk) + mix(vec3(1.0, 0.95, 0.85), vec3(1.7, 0.72, 0.25), uDusk) * (exp(-ang / 0.28) * 0.5 + exp(-ang / 0.06) * 1.0);
      // Mars: butterscotch by day, a darker dusk; fine dust sends blue light forward, so a cool-blue glow sits close to the sun
      vec3 mDay = mix(vec3(0.9, 0.68, 0.47), vec3(0.6, 0.41, 0.28), smoothstep(0.0, 0.7, h));
      vec3 mSet = mix(vec3(0.52, 0.32, 0.19), vec3(0.17, 0.11, 0.09), smoothstep(0.0, 0.55, h));
      vec3 mars = mix(mDay, mSet, uDusk) + vec3(1.0, 0.86, 0.66) * exp(-ang / 0.4) * 0.25 * (1.0 - uDusk);
      float halo = exp(-ang / 0.15) * 0.8 + exp(-ang / 0.045) * 0.5;
      vec3 blue = vec3(0.36, 0.56, 0.95) * (0.42 + 0.75 * exp(-ang / 0.07));
      mars = mix(mars, blue, clamp(halo * uGlow, 0.0, 0.88));
      vec3 c = mix(earth, mars, uMode);
      c *= mix(1.0, 0.45, smoothstep(0.0, -0.12, y));
      float disc = 1.0 - smoothstep(uSunR * 0.82, uSunR, ang);
      vec3 sunC = mix(vec3(1.0, 0.97, 0.9), mix(vec3(1.0, 0.6, 0.3), vec3(0.92, 0.96, 1.0), uMode), uDusk);
      c += sunC * disc * uSunI;
      gl_FragColor = vec4(c * uExp, 1.0); }` });

// ---------------------------------------------------------------- Mars: the ridge, the plain, the crater rim
const mN = noise3(5201), mR = noise3(5202), mD = noise3(5203);
const ridged = (x: number, z: number) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < 4; o++) { s += a * (1 - Math.abs(2 * mR(x * f, z * f, o * 1.7, 1) - 1)); a *= 0.5; f *= 2.1; } return s; };
/** Mars height: Mike's ridge crest (along x, near z = 0), dropping to a dusty plain toward the sun (-z), the far crater rim */
export const marsH = (x: number, z: number) => {
  const dM = Math.hypot(x + 0.15, z - 0.3);
  const edge = -1.3 * sstep(1, 9, -z), back = 0.45 * sstep(3, 14, z);
  const amp = (0.05 + 0.6 * sstep(2.5, 14, dM)) * (1 - 0.85 * Math.exp(-((x - 0.9) ** 2 + (z + 12) ** 2) / 30));
  const rough = amp * 1.6 * (ridged(x * 0.18, z * 0.18) - 0.45) + (0.03 + 0.1 * sstep(2, 10, dM)) * (mN(x * 0.9, z * 0.9, 1.3, 3) - 0.5);
  const dunes = 0.08 * Math.sin(x * 0.7 + mD(x * 0.1, z * 0.1, 0, 2) * 6) * sstep(6, 14, -z);
  const rim = sstep(50, 85, -z) * (1.2 + 2.6 * mN(x * 0.035, 9.1, 0.4, 4)) + sstep(35, 70, Math.abs(x)) * 3 * sstep(10, 40, -z);
  return 0.6 + edge + back + rough + dunes + rim;
};
const MARS_N = normalMap(256, tileNoise(5204, 12), 7, 22);
const dustMat = (dot: THREE.Texture) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uT: { value: 0 }, uMap: { value: dot }, uC: { value: V(0, 0, 0) }, uSize: { value: 60 }, uSun: { value: V(0, 0.1, -1) }, uCol: { value: new THREE.Color(1.0, 0.72, 0.45) }, uI: { value: 1 } },
  vertexShader: `attribute float aPh; uniform float uT; uniform vec3 uC; uniform float uSize; uniform vec3 uSun; varying float vA;
    void main() { vec3 p = position; p += vec3(uT * 0.004 + sin(uT * 0.013 + aPh * 6.3) * 0.3, sin(uT * 0.007 + aPh * 9.0) * 0.25, cos(uT * 0.01 + aPh * 4.1) * 0.3); p = uC + mod(p + 4.0, 8.0) - 4.0;
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uSize * (0.35 + 0.65 * fract(aPh * 7.7)) / -mv.z;
      vec3 vdir = normalize(p - cameraPosition); vA = (0.25 + 2.2 * pow(max(dot(vdir, uSun), 0.0), 10.0)) * (0.6 + 0.4 * sin(uT * 0.1 + aPh * 40.0)); }`,
  fragmentShader: `uniform sampler2D uMap; uniform vec3 uCol; uniform float uI; varying float vA; void main() { float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(uCol * a * vA * uI, a); }` });
const rockGeo = (seed: number, detail = 1) => { const g = new THREE.SphereGeometry(1, 10 + detail * 8, 7 + detail * 5), p = g.attributes.position as THREE.BufferAttribute, n = noise3(seed);
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = 0.72 + 0.55 * n(v.x * 1.6 + 3, v.y * 1.6, v.z * 1.6, 3); v.multiplyScalar(k); if (v.y < -0.25) v.y = -0.25 - (v.y + 0.25) * 0.2; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g; };
export type MarsLand = { root: THREE.Group; ground: THREE.Mesh; rocks: THREE.InstancedMesh; pebbles: THREE.InstancedMesh; dust: THREE.Points; set: (f: number, focus: THREE.Vector3, sun: THREE.Vector3, dust: number) => void };
export const buildMars = (dot: THREE.Texture): MarsLand => {
  const root = new THREE.Group(), r = rand(5250);
  const S = 420, gg = new THREE.PlaneGeometry(170, 170, S, S); gg.rotateX(-Math.PI / 2); gg.translate(0, 0, -45);
  { const p = gg.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color(), cn = noise3(5205);
    const ochre = lin("#c27c4a"), rust = lin("#a04c2c"), dust = lin("#d8a06c"), basalt = lin("#5e3c30");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = marsH(x, z); p.setY(i, y);
      const k = cn(x * 0.25, z * 0.25, 0.2, 4), k2 = cn(x * 1.4, z * 1.4, 3.3, 2);
      c.copy(ochre).lerp(dust, sstep(0.45, 0.7, k)).lerp(rust, sstep(0.55, 0.75, k2) * 0.6).lerp(basalt, sstep(0.62, 0.8, cn(x * 0.6, z * 0.6, 7.7, 3)) * 0.55); col.set([c.r, c.g, c.b], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals(); }
  const ground = mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, normalMap: MARS_N, normalScale: new THREE.Vector2(0.9, 0.9) })); ground.castShadow = false; root.add(ground);
  const rockM = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, normalMap: MARS_N, normalScale: new THREE.Vector2(0.6, 0.6) });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const place = (im: THREE.InstancedMesh, n: number, rMin: number, rMax: number, s0: number, s1: number, pw: number) => {
    for (let i = 0; i < n; i++) { const a = r() * TAU, d = rMin + Math.pow(r(), pw) * (rMax - rMin), x = Math.cos(a) * d, z = Math.sin(a) * d - (d > 6 ? 4 : 0);
      if (Math.hypot(x, z - 0.3) < 0.7 || (s1 > 0.1 && z > -2.2 && Math.abs(x) < 4)) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); im.setColorAt(i, c.set("#000")); continue; }
      const s = s0 + Math.pow(r(), 2.2) * (s1 - s0); e.set(r() * TAU, r() * TAU, r() * TAU); q.setFromEuler(e);
      m4.compose(V(x, marsH(x, z) + s * 0.1, z), q, V(s * (0.8 + r() * 0.6), s * (0.5 + r() * 0.4), s * (0.8 + r() * 0.6))); im.setMatrixAt(i, m4);
      c.set(r() < 0.3 ? "#6a4636" : r() < 0.65 ? "#a8683e" : "#c48a5a").multiplyScalar(0.75 + 0.35 * r()); im.setColorAt(i, c); } };
  const rocks = new THREE.InstancedMesh(rockGeo(5206, 2), rockM, 2600); place(rocks, 2600, 2.5, 30, 0.05, 0.38, 1.4); root.add(rocks);
  const pebbles = new THREE.InstancedMesh(rockGeo(5207, 1), rockM, 14000); place(pebbles, 14000, 0.4, 9, 0.008, 0.05, 1.2); pebbles.castShadow = false; root.add(pebbles);
  const ND = 2200, dp = new Float32Array(ND * 3), ph = new Float32Array(ND); for (let i = 0; i < ND; i++) { dp.set([(r() - 0.5) * 8, (r() - 0.5) * 8, (r() - 0.5) * 8], i * 3); ph[i] = r(); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dp, 3)); dg.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
  const dust = new THREE.Points(dg, dustMat(dot)); dust.frustumCulled = false; root.add(dust);
  return { root, ground, rocks, pebbles, dust, set: (f, focus, sun, k) => { const u = (dust.material as THREE.ShaderMaterial).uniforms; u.uT.value = f; (u.uC.value as THREE.Vector3).copy(focus); (u.uSun.value as THREE.Vector3).copy(sun); u.uI.value = k; } };
};

// ---------------------------------------------------------------- Earth: hills, grass, trees and a lake
export const LAKE = V(-5, 0, -13), LAKE_R = 6.5, LAKE_Y = -0.55;
const eN = noise3(5301);
export const earthH = (x: number, z: number) => { const hills = 1.6 * (eN(x * 0.05 + 3, z * 0.05 + 3, 0.3, 4) - 0.5) + 0.25 * (eN(x * 0.3, z * 0.3, 2.1, 3) - 0.5);
  const dl = Math.hypot(x - LAKE.x, (z - LAKE.z) * 0.8), lake = -1.1 * (1 - sstep(LAKE_R * 0.6, LAKE_R * 1.3, dl)); return hills * sstep(0.5, 3, Math.hypot(x, z)) + lake + 0.06 * sstep(18, 40, -z) * 6 * eN(x * 0.03, 5, 1, 3); };
const waterMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true,
  uniforms: { ...THREE.UniformsLib.fog, uT: { value: 0 }, uSun: { value: V(0, 0.4, -1).normalize() }, uSunC: { value: new THREE.Color("#fff2d0") }, uDeep: { value: new THREE.Color("#0c2a3a") }, uShal: { value: new THREE.Color("#2a6a6a") },
    uSkyT: { value: new THREE.Color("#3f7fe0") }, uSkyH: { value: new THREE.Color("#bfdcff") }, uC: { value: LAKE.clone() }, uR: { value: LAKE_R } },
  vertexShader: `uniform float uT; varying vec3 vW;
    #include <fog_pars_vertex>
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); w.y += 0.01 * sin(w.x * 2.0 + uT * 1.3) * sin(w.z * 1.7 - uT); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `uniform float uT; uniform vec3 uSun, uSunC, uDeep, uShal, uSkyT, uSkyH, uC; uniform float uR; varying vec3 vW;
    #include <fog_pars_fragment>
    float h(vec2 p) { return sin(p.x * 3.0 + uT * 1.1) * 0.5 + sin(p.y * 3.7 - uT * 0.9 + p.x * 1.1) * 0.4 + sin((p.x + p.y) * 9.0 + uT * 2.3) * 0.15 + sin((p.x - p.y) * 17.0 - uT * 3.1) * 0.07; }
    void main() { vec2 p = vW.xz; float e = 0.02; vec3 n = normalize(vec3(-(h(p + vec2(e, 0)) - h(p - vec2(e, 0))) * 0.012 / e, 1.0, -(h(p + vec2(0, e)) - h(p - vec2(0, e))) * 0.012 / e));
      vec3 vd = normalize(cameraPosition - vW); float fr = 0.02 + 0.98 * pow(1.0 - max(dot(n, vd), 0.0), 5.0); vec3 rf = reflect(-vd, n);
      vec3 sky = mix(uSkyH, uSkyT, smoothstep(0.0, 0.5, rf.y)); float sp = pow(max(dot(rf, uSun), 0.0), 300.0) * 18.0 + pow(max(dot(rf, uSun), 0.0), 30.0) * 0.5;
      float dc = distance(vW.xz, uC.xz) / uR; vec3 body = mix(uDeep, uShal, smoothstep(0.7, 1.1, dc));
      vec3 col = mix(body, sky, fr) + uSunC * sp; float a = 0.94 * (1.0 - smoothstep(1.15, 1.3, dc));
      gl_FragColor = vec4(col, a);
      #include <fog_fragment>
    }` });
const windy = (m: THREE.MeshStandardMaterial, U: { uT: { value: number } }, k = 1) => { m.onBeforeCompile = (sh) => { sh.uniforms.uT = U.uT;
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
    { vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]); float hy = max(position.y, 0.0); float sw = sin(uT * 0.06 + ip.x * 0.7 + ip.z * 0.4) + 0.4 * sin(uT * 0.17 + ip.z * 2.1);
      transformed.x += ${k.toFixed(3)} * 0.06 * hy * hy * sw; transformed.z += ${k.toFixed(3)} * 0.03 * hy * hy * cos(uT * 0.05 + ip.x); }`); };
  m.customProgramCacheKey = () => `mwindy${k}`; return m; };
export type EarthLand = { root: THREE.Group; ground: THREE.Mesh; water: THREE.Mesh; grass: THREE.InstancedMesh; trees: THREE.InstancedMesh; windU: { uT: { value: number } }; set: (f: number, sun: THREE.Vector3, skyT: THREE.Color, skyH: THREE.Color, sunC: THREE.Color) => void };
export const buildEarth = (): EarthLand => {
  const root = new THREE.Group(), r = rand(5350), windU = { uT: { value: 0 } };
  const S = 260, gg = new THREE.PlaneGeometry(140, 140, S, S); gg.rotateX(-Math.PI / 2); gg.translate(0, 0, -40);
  { const p = gg.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color(), cn = noise3(5302);
    const g1 = lin("#4f8a2e"), g2 = lin("#7fb040"), g3 = lin("#3a6a2a"), sand = lin("#a89a6a");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = earthH(x, z); p.setY(i, y); const k = cn(x * 0.15, z * 0.15, 0.2, 4), dl = Math.hypot(x - LAKE.x, (z - LAKE.z) * 0.8);
      c.copy(g1).lerp(g2, sstep(0.45, 0.7, k)).lerp(g3, sstep(0.6, 0.8, cn(x * 0.5, z * 0.5, 4.4, 3)) * 0.6).lerp(sand, 1 - sstep(LAKE_R * 0.95, LAKE_R * 1.2, dl)); col.set([c.r, c.g, c.b], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals(); }
  const ground = mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, normalMap: MARS_N, normalScale: new THREE.Vector2(0.3, 0.3) })); ground.castShadow = false; root.add(ground);
  const water = new THREE.Mesh(new THREE.CircleGeometry(LAKE_R * 1.35, 72).rotateX(-Math.PI / 2), waterMat()); water.scale.set(1, 1, 1.25); water.position.set(LAKE.x, LAKE_Y, LAKE.z); water.renderOrder = 2; root.add(water);
  const blade = (() => { const g = new THREE.PlaneGeometry(0.035, 1, 1, 5); g.translate(0, 0.5, 0); const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.9)); p.setZ(i, 0.12 * y * y); } g.computeVertexNormals(); return g; })();
  const NG = 16000, grass = new THREE.InstancedMesh(blade, windy(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.65, side: THREE.DoubleSide }), windU, 1), NG);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < NG; i++) { let x = 0, z = 0; for (let t = 0; t < 30; t++) { const a = r() * TAU, d = 0.3 + Math.pow(r(), 1.4) * 22; x = Math.cos(a) * d; z = Math.sin(a) * d - 3; if (Math.hypot(x - LAKE.x, (z - LAKE.z) * 0.8) > LAKE_R * 1.2) break; }
    const hgt = (0.12 + r() * 0.2) * (1 + sstep(4, 15, Math.hypot(x, z)) * 2); e.set((r() - 0.5) * 0.4, r() * TAU, (r() - 0.5) * 0.4); q.setFromEuler(e);
    m4.compose(V(x, earthH(x, z) - 0.02, z), q, V(1 + r(), hgt, 1)); grass.setMatrixAt(i, m4); c.set(r() < 0.25 ? "#b0c85a" : r() < 0.6 ? "#6aa23a" : "#86b848").multiplyScalar(0.85 + 0.3 * r()); grass.setColorAt(i, c); }
  grass.castShadow = true; grass.receiveShadow = true; root.add(grass);
  const NT = 70, trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 2.2, 7).translate(0, 1.1, 0), new THREE.MeshStandardMaterial({ color: "#5a4030", roughness: 0.9 }), NT);
  const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.3, 2), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 }), NT * 3);
  for (let i = 0; i < NT; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.6, d = 12 + r() * 38, x = Math.cos(a) * d * 1.3, z = Math.sin(a) * d, s = 0.7 + r() * 0.7;
    if (Math.hypot(x - LAKE.x, (z - LAKE.z) * 0.8) < LAKE_R * 1.4) { m4.makeScale(0, 0, 0); trunks.setMatrixAt(i, m4); for (let j = 0; j < 3; j++) { trees.setMatrixAt(i * 3 + j, m4); trees.setColorAt(i * 3 + j, c.set("#000")); } continue; }
    const y = earthH(x, z); m4.compose(V(x, y - 0.1, z), q.identity(), V(s, s, s)); trunks.setMatrixAt(i, m4);
    for (let j = 0; j < 3; j++) { m4.compose(V(x + (r() - 0.5) * 1.2 * s, y + (2.4 + j * 0.6) * s, z + (r() - 0.5) * 1.2 * s), q.identity(), V(s * (0.9 + r() * 0.4), s * (0.8 + r() * 0.3), s * (0.9 + r() * 0.4))); trees.setMatrixAt(i * 3 + j, m4);
      trees.setColorAt(i * 3 + j, c.set(r() < 0.5 ? "#3f7a2a" : "#2f6a2a").multiplyScalar(0.8 + 0.3 * r())); } }
  trunks.castShadow = trees.castShadow = true; trees.receiveShadow = true; root.add(trunks, trees);
  return { root, ground, water, grass, trees, windU, set: (f, sun, skyT, skyH, sunC) => { windU.uT.value = f; const u = (water.material as THREE.ShaderMaterial).uniforms; u.uT.value = f / 30;
    (u.uSun.value as THREE.Vector3).copy(sun); (u.uSkyT.value as THREE.Color).copy(skyT); (u.uSkyH.value as THREE.Color).copy(skyH); (u.uSunC.value as THREE.Color).copy(sunC); } };
};

// ---------------------------------------------------------------- Mars in space
export type Globe = { root: THREE.Group; planet: THREE.Mesh; stars: THREE.Points; set: (f: number) => void };
export const buildGlobe = (dot: THREE.Texture): Globe => {
  const root = new THREE.Group(), n = noise3(5401), n2 = noise3(5402), W = 512, H = 256;
  const alb = linTex(W, H, (d) => { const c = new THREE.Color(), o = lin("#c06a3c"), lo = lin("#d99a68"), dk = lin("#5a2e22"), ice = lin("#f4ece4");
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const lon = (x / W) * TAU, lat = (y / H - 0.5) * Math.PI, px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
      const k = n(px * 2.2 + 5, py * 2.2, pz * 2.2, 5), k2 = n2(px * 5, py * 5, pz * 5, 3);
      c.copy(o).lerp(lo, sstep(0.48, 0.62, k)).lerp(dk, sstep(0.56, 0.7, 1 - k) * 0.85 * sstep(-0.9, -0.2, py) * (1 - sstep(0.4, 0.9, py))).multiplyScalar(0.85 + 0.3 * k2);
      const valles = Math.exp(-((py + 0.05 - 0.08 * Math.sin(lon * 3)) ** 2) / 0.0008) * sstep(1.2, 1.6, lon) * (1 - sstep(2.4, 2.8, lon)); c.lerp(dk, valles * 0.7);
      c.lerp(ice, sstep(0.86, 0.9, py + 0.03 * k2) * 0.95); const i = (y * W + x) * 4; d[i] = Math.round(Math.pow(c.r, 1 / 2.2) * 255); d[i + 1] = Math.round(Math.pow(c.g, 1 / 2.2) * 255); d[i + 2] = Math.round(Math.pow(c.b, 1 / 2.2) * 255); d[i + 3] = 255; } }, 1, true);
  alb.wrapT = THREE.ClampToEdgeWrapping; alb.repeat.set(1, 1);
  const planet = mesh(new THREE.SphereGeometry(1, 128, 64), new THREE.MeshStandardMaterial({ map: alb, roughness: 0.95, normalMap: MARS_N, normalScale: new THREE.Vector2(0.15, 0.15) })); planet.castShadow = false; root.add(planet);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(1.035, 96, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    uniforms: { uL: { value: V(1, 0.2, 0.6).normalize() } },
    vertexShader: `varying vec3 vN, vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uL; varying vec3 vN, vW; void main() { vec3 v = normalize(cameraPosition - vW); float rim = pow(1.0 - abs(dot(v, vN)), 3.0); float lit = smoothstep(-0.3, 0.4, dot(-vN, uL));
      gl_FragColor = vec4(vec3(1.0, 0.62, 0.42) * rim * lit * 1.6, rim * lit); }` })); root.add(atm);
  const r = rand(5403), NS = 3000, sp = new Float32Array(NS * 3), ph = new Float32Array(NS); for (let i = 0; i < NS; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); sp.set([s * Math.cos(a) * 150, u * 150, s * Math.sin(a) * 150], i * 3); ph[i] = r(); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uMap: { value: dot }, uT: { value: 0 } },
    vertexShader: `attribute float aPh; uniform float uT; varying float vA; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 2.0 + 5.0 * pow(fract(aPh * 13.7), 6.0); vA = (0.4 + 0.6 * fract(aPh * 3.3)) * (0.8 + 0.2 * sin(uT * 0.2 + aPh * 50.0)); }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; void main() { float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(1.2, 1.15, 1.05) * a * vA * 1.4, a); }` }));
  stars.frustumCulled = false; root.add(stars);
  return { root, planet, stars, set: (f) => { planet.rotation.y = 0.6 + f * 0.0016; ((stars.material as THREE.ShaderMaterial).uniforms.uT.value = f); } };
};

// ---------------------------------------------------------------- a six-wheeled rover (inspired by Curiosity, original)
export type Rover = { root: THREE.Group; head: THREE.Group; wheels: THREE.Mesh[]; set: (o: { f: number; roll: number; pan: number; tilt: number }) => void };
export const buildRover = (): Rover => {
  const root = new THREE.Group(), white = new THREE.MeshPhysicalMaterial({ color: "#e8e2d8", roughness: 0.45, clearcoat: 0.3 }), metal = new THREE.MeshStandardMaterial({ color: "#9a9a9e", metalness: 0.85, roughness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: "#c9a24a", metalness: 0.9, roughness: 0.3 }), dark = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.55, metalness: 0.4 }), tyre = new THREE.MeshStandardMaterial({ color: "#8c8c90", metalness: 0.7, roughness: 0.45 });
  const body = mesh(new THREE.BoxGeometry(1.5, 0.42, 1.0), white); body.position.y = 0.95; root.add(body);
  const deck = mesh(new THREE.BoxGeometry(1.4, 0.04, 0.92), gold); deck.position.y = 1.18; root.add(deck);
  const rtg = mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.55, 12), dark); rtg.rotation.z = 1.1; rtg.position.set(-0.95, 1.12, 0); root.add(rtg);
  for (let i = 0; i < 8; i++) { const fin = mesh(new THREE.BoxGeometry(0.46, 0.01, 0.2), metal); fin.rotation.set(i * Math.PI / 8, 0, 1.1); fin.position.copy(rtg.position); root.add(fin); }
  const mast = mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.05, 10), white); mast.position.set(0.55, 1.7, 0.32); root.add(mast);
  const head = new THREE.Group(); head.position.set(0.55, 2.25, 0.32); root.add(head);
  { const box = mesh(new THREE.BoxGeometry(0.16, 0.16, 0.42), white); head.add(box);
    for (const z of [-0.12, 0.12]) { const eye = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 16), dark); eye.rotation.z = Math.PI / 2; eye.position.set(0.1, 0, z); head.add(eye);
      const lensM = new THREE.MeshPhysicalMaterial({ color: "#0a1420", roughness: 0.05, metalness: 0.2, clearcoat: 1, emissive: "#3aa0ff", emissiveIntensity: 0.6 }); const ln = mesh(new THREE.CircleGeometry(0.032, 16), lensM); ln.rotation.y = Math.PI / 2; ln.position.set(0.141, 0, z); head.add(ln); }
    const chem = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 16), dark); chem.rotation.z = Math.PI / 2; chem.position.set(0.08, 0.13, 0); head.add(chem); }
  const arm = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), metal); arm.rotation.z = Math.PI / 2; arm.position.set(0.95, 0.85, -0.35); root.add(arm);
  const turret = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 10), metal); turret.position.set(1.38, 0.82, -0.35); root.add(turret);
  const antenna = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 20), white); antenna.position.set(-0.3, 1.3, -0.3); antenna.rotation.x = 0.4; root.add(antenna);
  const wheels: THREE.Mesh[] = [], wg = new THREE.CylinderGeometry(0.3, 0.3, 0.26, 24, 1); wg.rotateX(Math.PI / 2);
  { const p = wg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), rr = Math.hypot(x, y); if (rr > 0.2) { const k = 1 + 0.035 * Math.max(0, Math.sin(a * 12)); p.setX(i, x * k); p.setY(i, y * k); } } wg.computeVertexNormals(); }
  for (const side of [-1, 1]) { const legA = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8), metal); legA.rotation.z = Math.PI / 2 - 0.35; legA.position.set(0.25, 0.62, side * 0.62); root.add(legA);
    const legB = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), metal); legB.rotation.z = Math.PI / 2 + 0.4; legB.position.set(-0.45, 0.55, side * 0.62); root.add(legB);
    for (const x of [-0.8, 0.05, 0.8]) { const w = mesh(wg, tyre); w.position.set(x, 0.3, side * 0.7); root.add(w); wheels.push(w); } }
  for (const side of [-1, 1]) { const panel = mesh(new THREE.BoxGeometry(1.3, 0.22, 0.02), dark); panel.position.set(0, 0.95, side * 0.51); root.add(panel); }
  for (const [x, z, w, h] of [[0.2, 0.15, 0.3, 0.16], [-0.25, -0.2, 0.36, 0.12], [0.45, -0.25, 0.22, 0.1]]) { const b = mesh(new THREE.BoxGeometry(w, h, w * 0.8), x > 0 ? white : metal); b.position.set(x, 1.2 + h / 2, z); root.add(b); }
  return { root, head, wheels, set: ({ roll, pan, tilt }) => { for (const w of wheels) w.rotation.z = -roll; head.rotation.set(0, pan, tilt); } };
};

// ---------------------------------------------------------------- the ray diagrams
export type RaySpec = { from: THREE.Vector3; to: THREE.Vector3; color: THREE.ColorRepresentation; t0: number; t1: number; w?: number; i?: number };
export type Rays = { root: THREE.Group; rays: THREE.InstancedMesh; grains: THREE.InstancedMesh; specs: RaySpec[]; set: (k: number, f: number) => void };
const arrowGeo = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 8, 1); g.translate(0, 0.5, 0); return g; })();
const makeRays = (specs: RaySpec[], grainAt: { p: THREE.Vector3; s: number; color: THREE.ColorRepresentation }[], grainGeo: THREE.BufferGeometry): Rays => {
  const root = new THREE.Group();
  const card = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.3), new THREE.MeshBasicMaterial({ color: "#0a0e22", transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false })); card.position.z = -0.25; card.renderOrder = 1; root.add(card);
  const rays = new THREE.InstancedMesh(arrowGeo, new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }), specs.length);
  const c = new THREE.Color(); specs.forEach((s, i) => rays.setColorAt(i, c.set(s.color).multiplyScalar(s.i ?? 2.6))); rays.frustumCulled = false; root.add(rays);
  const grains = new THREE.InstancedMesh(grainGeo, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0.15 }), Math.max(1, grainAt.length));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), r = rand(5501); grainAt.forEach((g, i) => { q.setFromEuler(new THREE.Euler(r() * TAU, r() * TAU, r() * TAU)); m4.compose(g.p, q, V(g.s, g.s, g.s)); grains.setMatrixAt(i, m4); grains.setColorAt(i, c.set(g.color)); });
  grains.count = grainAt.length; grains.castShadow = false; root.add(grains);
  return { root, rays, grains, specs, set: (k, f) => { void f; specs.forEach((s, i) => { const t = clamp((k - s.t0) / Math.max(1e-3, s.t1 - s.t0)), d = s.to.clone().sub(s.from), L = d.length() * t, w = (s.w ?? 0.012) * (t > 0 ? 1 : 0);
    q.setFromUnitVectors(V(0, 1, 0), d.normalize()); m4.compose(s.from, q, V(w, Math.max(1e-4, L), w)); rays.setMatrixAt(i, m4); }); rays.instanceMatrix.needsUpdate = true; } };
};
const mix3 = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
export const WHITE = "#fff6e8", BLUE = "#5aa0ff", RED = "#ff5a3a", ORANGE = "#ffa040", YELLOW = "#ffe060", GREEN = "#7aff7a";
/** Earth by day: white sunlight meets air molecules; blue is scattered all around, the rest goes on */
const earthDayRays = (): Rays => {
  const S = V(-1.1, 0.75, 0), M = V(0, 0, 0), specs: RaySpec[] = [];
  for (const [col, dz] of [[RED, -0.03], [YELLOW, -0.01], [GREEN, 0.01], [BLUE, 0.03]] as [string, number][]) specs.push({ from: S.clone().add(V(dz * 0.56, dz * 0.83, 0)), to: M.clone().add(V(dz * 0.56, dz * 0.83, 0)), color: col, t0: 0, t1: 0.3, w: 0.009 });
  for (const [col, dz] of [[RED, -0.024], [YELLOW, 0], [GREEN, 0.024]] as [string, number][]) specs.push({ from: M.clone().add(V(dz * 0.56, dz * 0.83, 0)), to: V(1.1 + dz * 0.56, -0.75 + dz * 0.83, 0), color: col, t0: 0.3, t1: 0.6, w: 0.009 });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.2; specs.push({ from: M, to: V(Math.cos(a) * 0.62, Math.sin(a) * 0.62, Math.sin(a * 2) * 0.1), color: BLUE, t0: 0.32 + (i % 4) * 0.03, t1: 0.62 + (i % 4) * 0.03, w: 0.008 }); }
  const r = rand(5502), gr = Array.from({ length: 9 }, () => ({ p: V((r() - 0.5) * 0.12, (r() - 0.5) * 0.12, (r() - 0.5) * 0.12), s: 0.018, color: "#a8d0ff" }));
  const R = makeRays(specs, gr, new THREE.SphereGeometry(1, 16, 12)); R.root.add(sunBall(S, 0.09)); return R;
};
/** Earth at sunset: a long, grazing path through the air shell; blue peels away, the light that arrives is warm */
const earthSetRays = (): Rays => {
  const specs: RaySpec[] = [], A = V(-1.25, 0.22, 0), B = V(1.0, -0.05, 0), steps = 6;
  const cols = [WHITE, "#fff0c8", YELLOW, "#ffc060", ORANGE, "#ff7a3a"];
  for (let i = 0; i < steps; i++) { const a = mix3(A, B, i / steps), b = mix3(A, B, (i + 1) / steps); specs.push({ from: a, to: b, color: cols[i], t0: i / steps * 0.6, t1: (i + 1) / steps * 0.6, w: 0.016 });
    if (i < 5) specs.push({ from: b, to: b.clone().add(V(0.08 * (i - 2), 0.32 + 0.04 * i, 0)), color: BLUE, t0: (i + 1) / steps * 0.6, t1: (i + 1) / steps * 0.6 + 0.15, w: 0.007 }); }
  const R = makeRays(specs, [], new THREE.SphereGeometry(1, 8, 6));
  const earth = mesh(new THREE.SphereGeometry(6, 96, 48), new THREE.MeshStandardMaterial({ color: "#3a7a4a", roughness: 0.7, emissive: "#0a2a14", emissiveIntensity: 0.3 })); earth.position.set(0, -6.25, 0); R.root.add(earth);
  const air = new THREE.Mesh(new THREE.SphereGeometry(6.55, 96, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#6aa8ff").multiplyScalar(0.5), transparent: true, opacity: 0.25, depthWrite: false })); air.position.copy(earth.position); R.root.add(air);
  R.root.add(sunBall(A, 0.08)); return R;
};
/** Mars dust: mixed sunlight meets fine dust grains; blue goes on in a narrow forward cone, red and orange spread wide */
const marsDustRays = (): Rays => {
  const specs: RaySpec[] = [], M = V(-0.15, 0, 0);
  for (let i = -1; i <= 1; i++) specs.push({ from: V(-1.3, i * 0.06, 0), to: V(-0.25, i * 0.03, 0), color: WHITE, t0: 0, t1: 0.25, w: 0.014 });
  for (let i = 0; i < 11; i++) { const a = -1.25 + (i / 10) * 2.5, col = i % 2 ? RED : ORANGE; specs.push({ from: M, to: M.clone().add(V(Math.cos(a) * 0.6, Math.sin(a) * 0.6, (i % 3 - 1) * 0.06)), color: col, t0: 0.4, t1: 0.75, w: 0.008, i: 1.8 }); }
  for (let i = 0; i < 7; i++) { const a = -0.17 + (i / 6) * 0.34; specs.push({ from: M, to: M.clone().add(V(Math.cos(a) * 1.2, Math.sin(a) * 1.2, (i % 3 - 1) * 0.03)), color: BLUE, t0: 0.3, t1: 0.65, w: 0.01, i: 3.2 }); }
  const r = rand(5503), gr = Array.from({ length: 14 }, () => ({ p: M.clone().add(V((r() - 0.5) * 0.22, (r() - 0.5) * 0.22, (r() - 0.5) * 0.15)), s: 0.02 + r() * 0.025, color: r() < 0.5 ? "#c07040" : "#a85a34" }));
  const R = makeRays(specs, gr, rockGeo(5504, 1)); R.root.add(sunBall(V(-1.35, 0, 0), 0.08)); return R;
};
const sunBall = (p: THREE.Vector3, s: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff2c8").multiplyScalar(6), toneMapped: false })); m.position.copy(p); return m; };

// ---------------------------------------------------------------- the solar-disc studio
export type Discs = { root: THREE.Group; earthSun: THREE.Mesh; marsSun: THREE.Mesh; earthIcon: THREE.Mesh; marsIcon: THREE.Mesh; set: (ke: number, km: number) => void };
const E3 = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const buildDiscs = (): Discs => {
  const root = new THREE.Group(), R = 0.36;
  const sunM = () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff0c8").multiplyScalar(1.5), toneMapped: false });
  const earthSun = new THREE.Mesh(new THREE.CircleGeometry(R, 64), sunM()); earthSun.position.set(-0.55, 0, 0); root.add(earthSun);
  const marsSun = new THREE.Mesh(new THREE.CircleGeometry(R * 0.66, 64), sunM()); marsSun.position.set(0.55, 0, 0); root.add(marsSun);
  const ringM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd34a").multiplyScalar(1.4), toneMapped: false, transparent: true, opacity: 0.8 });
  for (const [x, rr] of [[-0.55, R], [0.55, R * 0.66]] as [number, number][]) { const ring = new THREE.Mesh(new THREE.RingGeometry(rr * 1.06, rr * 1.1, 64), ringM); ring.position.set(x, 0, 0.001); root.add(ring); }
  const earthIcon = mesh(new THREE.SphereGeometry(0.13, 32, 16), new THREE.MeshStandardMaterial({ color: "#3a7ad8", roughness: 0.5, emissive: "#0a2050", emissiveIntensity: 0.4 })); earthIcon.position.set(-0.55, -0.62, 0.1); root.add(earthIcon);
  const marsIcon = mesh(new THREE.SphereGeometry(0.09, 32, 16), new THREE.MeshStandardMaterial({ color: "#c06a3c", roughness: 0.7, emissive: "#401808", emissiveIntensity: 0.4 })); marsIcon.position.set(0.55, -0.62, 0.1); root.add(marsIcon);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ color: "#1a2238", roughness: 0.9 })); back.position.z = -0.6; back.receiveShadow = true; root.add(back);
  return { root, earthSun, marsSun, earthIcon, marsIcon, set: (ke, km) => { earthSun.scale.setScalar(Math.max(1e-3, E3(ke))); marsSun.scale.setScalar(Math.max(1e-3, E3(km))); } };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; mike: Mike;
  sky: THREE.Mesh; skyU: SkyU; mars: MarsLand; earth: EarthLand; globe: Globe; rover: Rover; mini: Rover; dayRays: Rays; setRays: Rays; dustRays: Rays; discs: Discs; lens: THREE.Group };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#c89070"), 30, 160); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; c.set(y > 0.35 ? "#c8a080" : y > -0.05 ? "#e8c098" : "#6a3a24"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.5;
  const key = new THREE.DirectionalLight("#ffe0c0", 3.0); scene.add(key, key.target);
  softShadows(key, { size: 6, mapSize: 4096, far: 120 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  const rim = new THREE.DirectionalLight("#7ab8ff", 1.0); scene.add(rim, rim.target);
  const fill = new THREE.HemisphereLight("#d8a880", "#5a2a18", 0.6); scene.add(fill);
  const front = new THREE.DirectionalLight("#ffb890", 0.8); scene.add(front, front.target);
  const dot = dotTexture();
  const skyU: SkyU = { uSun: { value: sunDir(0.1) }, uMode: { value: 1 }, uDusk: { value: 1 }, uGlow: { value: 1 }, uSunR: { value: SUN_R_MARS }, uSunI: { value: 30 }, uExp: { value: 1 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 64, 32), skyMat(skyU)); sky.frustumCulled = false; sky.castShadow = false; sky.receiveShadow = false; sky.renderOrder = -10; scene.add(sky);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const mars = buildMars(dot), earth = buildEarth(), globe = buildGlobe(dot), rover = buildRover(), mini = buildRover(), discs = buildDiscs();
  const dayRays = earthDayRays(), setRays = earthSetRays(), dustRays = marsDustRays();
  const lens = new THREE.Group();
  { const ring = mesh(new THREE.TorusGeometry(1, 0.03, 16, 96), new THREE.MeshStandardMaterial({ color: "#2fd0c0", emissive: "#2fd0c0", emissiveIntensity: 2.2, roughness: 0.3 })); lens.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.98, 64), new THREE.MeshBasicMaterial({ color: "#1a0e0a", transparent: true, opacity: 0.55, depthWrite: false })); disc.position.z = -0.02; lens.add(disc);
    const r = rand(5601), g = rockGeo(5602, 1), gm = new THREE.MeshStandardMaterial({ color: "#c27a48", roughness: 0.7, emissive: "#3a1a0a", emissiveIntensity: 0.3 }), N = 26, im = new THREE.InstancedMesh(g, gm, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.75; q.setFromEuler(new THREE.Euler(r() * TAU, r() * TAU, r() * TAU)); const s = 0.03 + r() * 0.07; m4.compose(V(Math.cos(a) * d, Math.sin(a) * d, (r() - 0.5) * 0.2), q, V(s, s * 0.8, s)); im.setMatrixAt(i, m4); }
    im.name = "grains"; lens.add(im); }
  scene.add(mars.root, earth.root, globe.root, rover.root, mini.root, discs.root, dayRays.root, setRays.root, dustRays.root, lens);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rim, front, fill, fog, mike, sky, skyU, mars, earth, globe, rover, mini, dayRays, setRays, dustRays, discs, lens };
};
export type Name = "mike" | "sky" | "mars" | "earth" | "globe" | "rover" | "mini" | "dayRays" | "setRays" | "dustRays" | "discs" | "lens";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, sky: w.sky, mars: w.mars.root, earth: w.earth.root, globe: w.globe.root, rover: w.rover.root, mini: w.mini.root,
    dayRays: w.dayRays.root, setRays: w.setRays.root, dustRays: w.dustRays.root, discs: w.discs.root, lens: w.lens };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
