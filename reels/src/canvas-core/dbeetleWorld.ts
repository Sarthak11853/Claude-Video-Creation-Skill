// THE DUNG BEETLE WORLD. Everything "This Tiny Beetle Uses the Milky Way as a Compass!" shows, built once (memo) and
// posed from the frame alone by dbeetle.ts. The planetarium, the test domes and every route are ARTISTIC
// RECONSTRUCTIONS: the routes are schematic, never recorded trajectories, and the "beetle view" is an impression.
//
//   Sky        a moonless night: deep indigo, a warm airglow at the horizon, a dense star field (a particle system of
//              points, with a faint unresolved haze in the shader) and a diffuse Milky Way band with dust lanes and a
//              brighter core (noise in the sky shader). The same shader draws the planetarium's projected sky, the test
//              domes (full star field, Milky Way only, overcast) and a soft, blurred impression of the band.
//   Savanna    noise-displaced sandy ground, instanced dry grass tufts that sway, procedural acacia trees (branching
//              trunks and flat instanced leaf canopies), instanced pebbles, a noise-displaced rock for Mike, a dung pile
//              and a small waterhole with a night water shader that reflects the band and the stars.
//   Beetle     a cartoon ball-rolling dung beetle (after Scarabaeus): a toothed shovel head, faceted compound eyes,
//              short clubbed antennae, a wide pronotum, domed grooved elytra, six legs: broad toothed front legs with
//              no tarsi, long curved middle and hind legs. It rolls BACKWARDS with its head down, pushing the ball with
//              its hind legs and walking on its front legs; it can also climb on top of its ball and turn (the "dance").
//   Ball       a fibrous brown dung ball (noise displaced), rolled without slipping; dust puffs behind it.
//   Lab        two test domes on plinths (a glass dome with a sky inside over a sand disc), glowing schematic route
//              lines; a planetarium: a dome of projected stars, reclining seats, aisle lights, a star projector with
//              soft light beams, and a small circular test arena in the middle.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Env } from "./core";
import { softShadows, emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { noise3, dotTexture } from "./cleoWorld";
import { sstep } from "./sandboxWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = shadow; return o; };
const pbr = (color: THREE.ColorRepresentation, roughness = 0.5, metalness = 0, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...o });
const GLSL = `float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm3(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }`;

// ---------------------------------------------------------------- the MILKY WAY: its plane and its bright core (shared by every sky)
export const GAL_N = V(1, 0.12, 0.22).normalize();                              // the band's plane normal: the band runs from the north horizon up over the zenith
export const GAL_C = (() => { const c = V(0.05, 0.3, -1).normalize(); return c.sub(GAL_N.clone().multiplyScalar(c.dot(GAL_N))).normalize(); })();   // the core, low in the north
// ---------------------------------------------------------------- SKY: modes 0 the real night, 1 a projected full sky, 2 the Milky Way only, 3 overcast
export type SkyU = { uMode: { value: number }; uK: { value: number }; uCloud: { value: number }; uBlur: { value: number }; uT: { value: number }; uHor: { value: number }; uG: { value: THREE.Vector3 }; uC: { value: THREE.Vector3 } };
const skyU = (mode = 0): SkyU => ({ uMode: { value: mode }, uK: { value: 1 }, uCloud: { value: 0 }, uBlur: { value: 0 }, uT: { value: 0 }, uHor: { value: 1 }, uG: { value: GAL_N.clone() }, uC: { value: GAL_C.clone() } });
const SKY_FRAG = `uniform float uMode; uniform float uK; uniform float uCloud; uniform float uBlur; uniform float uT; uniform float uHor; uniform vec3 uG; uniform vec3 uC; varying vec3 vD;
  ${GLSL}
  void main() { vec3 d = normalize(vD); float y = d.y;
    vec3 c = mix(vec3(0.05, 0.045, 0.1), vec3(0.012, 0.016, 0.05), pow(clamp(y, 0.0, 1.0), 0.5));
    c += uHor * vec3(0.2, 0.11, 0.05) * exp(-max(y, 0.0) * 7.0);
    float gz = dot(d, normalize(uG)), core = pow(max(dot(d, normalize(uC)), 0.0), 5.0);
    float w = 0.15 + 0.08 * uBlur + 0.1 * core;
    float band = exp(-pow(gz / w, 2.0));
    float n1 = fbm3(d * 3.5 + 2.0), n2 = fbm3(d * 9.0 + 5.0);
    float lanes = smoothstep(0.42, 0.72, fbm3(d * 6.0 + 9.0)) * exp(-pow((gz + 0.02) / 0.05, 2.0)) * (0.4 + 0.8 * core);
    float mw = band * (0.25 + 0.75 * n1 * n1) * (0.55 + 0.45 * mix(n2, 0.5, uBlur)) + core * band * 0.9;
    mw *= 1.0 - 0.8 * lanes * (1.0 - uBlur);
    vec3 mwc = mix(vec3(0.5, 0.58, 0.9), vec3(1.0, 0.84, 0.6), clamp(core * 2.2, 0.0, 1.0));
    float on = uMode > 2.5 ? 0.0 : 1.0;
    c += mwc * mw * 0.2 * uK * on;
    float haze = pow(fbm3(d * 70.0), 4.0) * (0.35 + 1.4 * band) * (uMode > 1.5 && uMode < 2.5 ? 0.15 : 1.0) * (1.0 - uBlur);
    c += vec3(0.7, 0.75, 1.0) * haze * 0.28 * uK * on;
    float cl = fbm3(d * vec3(2.5, 4.0, 2.5) + vec3(uT * 0.02, 0.0, 0.0)), cov = clamp(uCloud * (0.75 + 0.5 * cl), 0.0, 1.0);
    c = mix(c, vec3(0.13, 0.13, 0.17) * (0.6 + 0.7 * cl) + vec3(0.06, 0.035, 0.02) * exp(-max(y, 0.0) * 4.0), cov);
    c *= 0.12 + 0.88 * smoothstep(-0.12, 0.03, y);
    gl_FragColor = vec4(c, 1.0); }`;
/** the sky: far (an infinite dome drawn behind everything) or local (painted on the inside of a dome of its own) */
const skyMat = (u: SkyU, far: boolean) => new THREE.ShaderMaterial({ uniforms: u as unknown as Record<string, THREE.IUniform>, side: THREE.BackSide, depthWrite: !far, fog: false,
  vertexShader: far ? `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`
    : `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: SKY_FRAG });
// ---------------------------------------------------------------- STARS: a particle system (points); more of them near the band
export type StarU = { uK: { value: number }; uBlur: { value: number }; uCloud: { value: number }; uT: { value: number }; uPx: { value: number } };
const buildStars = (n: number, R: number, far: boolean, seed: number, dot: THREE.Texture, hemi = false, cull = false): { root: THREE.Points; u: StarU } => {
  const r = rand(seed), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), siz = new Float32Array(n), ph = new Float32Array(n), d = V(0, 0, 0), c = new THREE.Color();
  const e1 = GAL_C.clone(), e2 = GAL_N.clone().cross(GAL_C).normalize();
  for (let i = 0; i < n; i++) {
    if (r() < 0.45) { const a = r() * TAU, off = (r() + r() + r() - 1.5) * 0.18; d.copy(e1).multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)).addScaledVector(GAL_N, off).normalize(); }
    else { const z = 2 * r() - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); d.set(s * Math.cos(a), z, s * Math.sin(a)); }
    if (hemi && d.y < 0.02) d.y = Math.abs(d.y) + 0.02, d.normalize();
    pos.set([d.x * R, d.y * R, d.z * R], i * 3);
    const m = Math.pow(r(), 5); siz[i] = 1.2 + 5.5 * m; ph[i] = r() * TAU;
    c.setHSL(r() < 0.25 ? 0.08 + 0.04 * r() : 0.6 + 0.05 * r(), 0.35 + 0.3 * r(), 0.72 + 0.2 * r()); c.multiplyScalar(0.35 + 1.6 * m); col.set([c.r, c.g, c.b], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("size", new THREE.BufferAttribute(siz, 1)); g.setAttribute("phase", new THREE.BufferAttribute(ph, 1));
  const u: StarU = { uK: { value: 1 }, uBlur: { value: 0 }, uCloud: { value: 0 }, uT: { value: 0 }, uPx: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: { ...u, uDot: { value: dot } } as unknown as Record<string, THREE.IUniform>, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
    vertexShader: `attribute float size; attribute float phase; uniform float uBlur; uniform float uT; uniform float uPx; varying vec3 vC; varying float vA;
      void main() { vC = color; vA = 0.85 + 0.15 * sin(uT * 2.3 + phase * 7.0);
        ${far ? "vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww;" : "gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);"}
        gl_PointSize = size * uPx * (1.0 + 2.5 * uBlur);${cull ? " vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz, cen = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; if (dot(wp - cen, cameraPosition - cen) > 0.0) gl_PointSize = 0.0;" : ""} }`,
    fragmentShader: `uniform sampler2D uDot; uniform float uK; uniform float uBlur; uniform float uCloud; varying vec3 vC; varying float vA;
      void main() { float a = texture2D(uDot, gl_PointCoord).a; gl_FragColor = vec4(vC * a * vA * uK * (1.0 - 0.8 * uBlur) * (1.0 - 0.97 * uCloud) * 1.5, 1.0); }`, vertexColors: true });
  const root = new THREE.Points(g, m); root.frustumCulled = false; root.renderOrder = -4;
  // the uniforms object is shared with the material (same value holders)
  const mu = m.uniforms as unknown as StarU; return { root, u: mu };
};

// ---------------------------------------------------------------- the SAVANNA ground
const nG = noise3(5901), nG2 = noise3(5902);
export const POND = { x: 2.6, z: -2.9, rx: 1.15, rz: 0.62 };
export const ROCK = { x: -1.75, z: -1.0, r: 0.42 };
export const PILE = V(0.55, 0, 0.35);
/** the ground height at (x, z) on the savanna */
export const gH = (x: number, z: number) => {
  const d = Math.hypot(x, z), near = 0.035 * (nG(x * 0.9, 0.3, z * 0.9, 3) - 0.5) + 0.012 * (nG2(x * 6, 1.1, z * 6, 2) - 0.5);
  const far = sstep(10, 40, d) * (3.5 * Math.pow(nG(x * 0.035, 2.1, z * 0.035, 4), 2.2) + 0.8 * (nG2(x * 0.12, 0.7, z * 0.12, 3) - 0.5));
  const pe = Math.hypot((x - POND.x) / (POND.rx + 0.35), (z - POND.z) / (POND.rz + 0.3)), bowl = -0.09 * sstep(1, 0.55, pe);
  return near * (0.4 + 0.6 * sstep(0, 3, d)) + far + bowl;
};
const inPond = (x: number, z: number, m = 0.2) => Math.hypot((x - POND.x) / (POND.rx + m), (z - POND.z) / (POND.rz + m)) < 1;
const buildGround = () => {
  const g = new THREE.PlaneGeometry(220, 220, 340, 340); g.rotateX(-Math.PI / 2);
  // a denser inner patch is made by warping the grid toward the centre (more vertices where the beetle rolls)
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), sand = new THREE.Color("#a08a6c"), dark = new THREE.Color("#5e4e3e"), red = new THREE.Color("#8a6a4c");
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const r0 = Math.hypot(x, z) / 110; const k = r0 < 1e-6 ? 1 : Math.pow(r0, 1.9) / r0; x *= k; z *= k;
    const y = gH(x, z); p.setXYZ(i, x, y, z);
    const t = nG2(x * 0.5, 3.3, z * 0.5, 3), s = nG(x * 3, 4.4, z * 3, 2);
    c.copy(sand).lerp(dark, 0.55 * sstep(0.45, 0.75, t)).lerp(red, 0.25 * sstep(0.4, 0.7, s)); if (inPond(x, z, 0.35)) c.lerp(new THREE.Color("#3e2e22"), 0.7);
    col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 })); m.castShadow = false; return m;
};
// swaying foliage: instanced dry grass tufts
export type SwayU = { uT: { value: number } };
const swayMat = (base: THREE.MeshStandardMaterial, u: SwayU, key: string, amp: number) => { base.onBeforeCompile = (s) => { s.uniforms.uT = u.uT;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
    #ifdef USE_INSTANCING
    { vec3 ip = instanceMatrix[3].xyz; float h = max(position.y, 0.0); float ph = ip.x * 3.1 + ip.z * 2.3; transformed.x += ${amp.toFixed(3)} * h * h * (sin(uT * 1.3 + ph) + 0.4 * sin(uT * 2.9 + ph * 1.7)); transformed.z += ${(amp * 0.6).toFixed(3)} * h * h * sin(uT * 1.1 + ph * 0.7); }
    #endif`); }; base.customProgramCacheKey = () => key; return base; };
const tuftGeo = (seed: number) => { const r = rand(seed), parts: THREE.BufferGeometry[] = [];
  for (let b = 0; b < 9; b++) { const h = 0.6 + 0.6 * r(), w = 0.035 + 0.02 * r(), a = r() * TAU, lean = 0.15 + 0.35 * r(), seg = 4, pos: number[] = [], col: number[] = [], idx: number[] = [];
    const c0 = new THREE.Color("#6a5a2e"), c1 = new THREE.Color(r() < 0.5 ? "#c8a860" : "#a89a58");
    for (let i = 0; i <= seg; i++) { const t = i / seg, y = h * t, off = lean * t * t * h, ww = w * (1 - t * 0.9), cx = Math.cos(a) * off, cz = Math.sin(a) * off, px = -Math.sin(a) * ww, pz = Math.cos(a) * ww;
      pos.push(cx - px, y, cz - pz, cx + px, y, cz + pz); const cc = c0.clone().lerp(c1, t); col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b);
      if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    g.translate((r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12); parts.push(g.toNonIndexed()); }
  return mergeGeometries(parts)!; };
const rockGeo = (seed: number, det = 2) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, n = noise3(seed);
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const k = 0.75 + 0.5 * n(v.x * 1.6 + 3, v.y * 1.6, v.z * 1.6, 3); v.multiplyScalar(k); v.y = v.y > 0 ? v.y * 0.75 : v.y * 0.5; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g; };
// acacias: a branching trunk and flat canopies of instanced leaf clumps
const buildAcacia = (seed: number, s: number, leafMat: THREE.Material, barkMat: THREE.Material) => {
  const r = rand(seed), g = new THREE.Group(), tops: THREE.Vector3[] = [];
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number) => { const d = b.clone().sub(a), L = d.length(); const m = mesh(new THREE.CylinderGeometry(r1, r0, L, 7), barkMat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); g.add(m); };
  const top = V(0, 2.2, 0); limb(V(0, 0, 0), top, 0.16, 0.11);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r() * 0.8, e = V(Math.cos(a) * (1.1 + 0.6 * r()), 3.2 + 0.6 * r(), Math.sin(a) * (1.1 + 0.6 * r())); limb(top, e, 0.1, 0.05); tops.push(e); }
  const NL = 70, leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), leafMat, NL), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < NL; i++) { const t = tops[i % tops.length], a = r() * TAU, d = Math.sqrt(r()) * 1.3, sc = 0.32 + 0.3 * r();
    m4.compose(V(t.x + Math.cos(a) * d, t.y + 0.1 + (r() - 0.5) * 0.2, t.z + Math.sin(a) * d), q.setFromAxisAngle(UP, r() * TAU), V(sc * 1.5, sc * 0.45, sc * 1.5)); leaves.setMatrixAt(i, m4); }
  leaves.castShadow = leaves.receiveShadow = true; g.add(leaves); g.scale.setScalar(s); return g;
};
// the night water: reflects the band and star glints, with small wind ripples
export type WaterU = { uT: { value: number }; uG: { value: THREE.Vector3 }; uC: { value: THREE.Vector3 } };
const buildPond = (u: WaterU) => { const geo = new THREE.CircleGeometry(1, 64); geo.scale(POND.rx, POND.rz, 1); geo.rotateX(-Math.PI / 2);
  const m = mesh(geo, new THREE.ShaderMaterial({ uniforms: u as unknown as Record<string, THREE.IUniform>, fog: false,
    vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; uniform vec3 uG; uniform vec3 uC; varying vec3 vW; ${GLSL}
      vec2 wav(vec2 p, vec2 d, float k, float s, float a) { float ph = dot(p, d) * k + uT * s; return d * cos(ph) * a * k; }
      void main() { vec2 p = vW.xz; vec2 g = wav(p, normalize(vec2(1.0, 0.3)), 9.0, 1.2, 0.004) + wav(p, normalize(vec2(-0.4, 1.0)), 15.0, 1.8, 0.003) + wav(p, normalize(vec2(0.7, -0.8)), 27.0, 2.4, 0.0015);
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); vec3 vv = normalize(cameraPosition - vW); float fr = 0.05 + 0.95 * pow(1.0 - max(dot(n, vv), 0.0), 5.0);
        vec3 rd = reflect(-vv, n); float gz = dot(rd, normalize(uG)), core = pow(max(dot(rd, normalize(uC)), 0.0), 5.0);
        float band = exp(-pow(gz / (0.16 + 0.1 * core), 2.0)) * (0.35 + 0.65 * fbm3(rd * 3.5 + 2.0)) + core * 1.2;
        vec3 sky = mix(vec3(0.05, 0.045, 0.1), vec3(0.012, 0.016, 0.05), pow(clamp(rd.y, 0.0, 1.0), 0.5)) + mix(vec3(0.5, 0.58, 0.9), vec3(1.0, 0.84, 0.6), clamp(core * 2.0, 0.0, 1.0)) * band * 0.2;
        float st = step(0.9975, h3(floor(rd * 260.0))) * 1.6; sky += vec3(0.9, 0.92, 1.0) * st;
        vec3 c = mix(vec3(0.006, 0.01, 0.02), sky, fr * 0.9 + 0.1);
        float edge = 1.0 - smoothstep(0.75, 1.0, length(vec2((vW.x - ${POND.x.toFixed(2)}) / ${POND.rx.toFixed(2)}, (vW.z - (${POND.z.toFixed(2)})) / ${POND.rz.toFixed(2)})));
        gl_FragColor = vec4(c * (0.6 + 0.4 * edge), 1.0); }` }), false);
  m.position.set(POND.x, -0.045, POND.z); return m; };
export type Savanna = { root: THREE.Group; ground: THREE.Mesh; grass: THREE.InstancedMesh; trees: THREE.Group; rock: THREE.Mesh; pile: THREE.Group; pond: THREE.Mesh; sway: SwayU; rockTop: number; arrow: THREE.Mesh };
const buildSavanna = (water: WaterU): Savanna => {
  const root = new THREE.Group(), r = rand(5910), sway: SwayU = { uT: { value: 0 } }, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), tc = new THREE.Color();
  const ground = buildGround(); root.add(ground);
  // grass: dense tufts everywhere but the pond, the rock, the pile and a soft corridor where the beetle rolls
  const NGRASS = 3200, grass = new THREE.InstancedMesh(tuftGeo(5911), swayMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), sway, "dbGrass", 0.06), NGRASS);
  let k = 0; while (k < NGRASS) { const a = r() * TAU, d = 0.6 + 38 * Math.pow(r(), 1.6), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (inPond(x, z, 0.1) || Math.hypot(x - ROCK.x, z - ROCK.z) < ROCK.r + 0.2 || Math.hypot(x - PILE.x, z - PILE.z) < 0.55) continue;
    const corridor = Math.abs(z - 0.35 + (x - 0.55) * 0.55) < 0.8 && x > -0.3 && x < 7; if (corridor && r() < 0.97) continue;
    if (Math.abs(z - 0.55) < 0.7 && x > -2.2 && x < 1.2 && r() < 0.97) continue;
    if (d < 4 && r() < 0.75) continue;
    const s = (d < 5 ? 0.08 + 0.12 * r() : 0.12 + 0.2 * r()) * (d > 12 ? 1.6 : 1); m4.compose(V(x, gH(x, z) - 0.01, z), q.setFromAxisAngle(UP, r() * TAU), V(s, s * (0.8 + 0.5 * r()), s)); grass.setMatrixAt(k, m4); grass.setColorAt(k, tc.setHSL(0, 0, 0.75 + 0.45 * r())); k++; }
  grass.castShadow = true; grass.receiveShadow = true; root.add(grass);
  // acacias silhouetted against the band, and a few near ones
  const trees = new THREE.Group(), leafM = swayMat(new THREE.MeshStandardMaterial({ color: "#3a4a26", roughness: 0.9 }), sway, "dbLeaf", 0.004), barkM = new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 0.9 });
  const spots: [number, number, number][] = [[-14, -22, 1.3], [9, -30, 1.6], [24, -44, 1.9], [-30, -48, 2.0], [-6, -60, 2.2], [36, -20, 1.5], [-26, -12, 1.2], [4, 18, 1.4], [-18, 20, 1.5], [22, 14, 1.3]];
  spots.forEach(([x, z, s], i) => { const t = buildAcacia(5920 + i, s, leafM, barkM); t.position.set(x, gH(x, z) - 0.05, z); t.rotation.y = i * 1.7; trees.add(t); }); root.add(trees);
  // pebbles
  const NP = 500, peb = new THREE.InstancedMesh(rockGeo(5930, 1), pbr("#7a5a40", 0.9), NP);
  for (let i = 0; i < NP; i++) { const a = r() * TAU, d = 0.3 + 14 * Math.pow(r(), 1.5), x = Math.cos(a) * d, z = Math.sin(a) * d; const s = 0.008 + 0.03 * Math.pow(r(), 2);
    m4.compose(V(x, gH(x, z), z), q.setFromAxisAngle(UP, r() * TAU), V(s, s, s)); peb.setMatrixAt(i, m4); }
  peb.castShadow = peb.receiveShadow = true; root.add(peb);
  // Mike's rock: a flat-topped boulder of its own, away from the beetles
  const rock = mesh(rockGeo(5931, 4), pbr("#6a5446", 0.88)); rock.scale.set(ROCK.r * 1.2, ROCK.r * 0.9, ROCK.r); rock.position.set(ROCK.x, gH(ROCK.x, ROCK.z) + ROCK.r * 0.25, ROCK.z); root.add(rock);
  const rockTop = rock.position.y + ROCK.r * 0.9 * 0.75 * 0.9;
  // the dung pile: a low lumpy brown mound with a few loose balls
  const pile = new THREE.Group(); pile.position.set(PILE.x, gH(PILE.x, PILE.z), PILE.z);
  const pm = mesh(rockGeo(5932, 3), pbr("#4a3222", 0.82, 0, { sheen: 0.3, sheenColor: new THREE.Color("#8a6a4a") })); pm.scale.set(0.42, 0.14, 0.36); pm.position.y = 0.02; pile.add(pm);
  for (let i = 0; i < 4; i++) { const b = mesh(ballGeo(5940 + i), ballMat()); const a = i * 1.7; b.scale.setScalar(0.07 + 0.02 * (i % 2)); b.position.set(Math.cos(a) * 0.32, 0.07, Math.sin(a) * 0.28); pile.add(b); }
  root.add(pile);
  const pond = buildPond(water); root.add(pond);
  // a conceptual direction arrow (flat, glowing) laid on the ground along the beetle's heading
  const sh = new THREE.Shape(); sh.moveTo(-0.025, 0); sh.lineTo(0.025, 0); sh.lineTo(0.025, 0.5); sh.lineTo(0.07, 0.5); sh.lineTo(0, 0.64); sh.lineTo(-0.07, 0.5); sh.lineTo(-0.025, 0.5); sh.closePath();
  const ag = new THREE.ShapeGeometry(sh); ag.rotateX(-Math.PI / 2); ag.rotateY(Math.PI);
  const arrow = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd23f").multiplyScalar(2.0), toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false, fog: false })); arrow.renderOrder = 5; arrow.visible = false; root.add(arrow);
  return { root, ground, grass, trees, rock, pile, pond, sway, rockTop, arrow };
};

// ---------------------------------------------------------------- the DUNG BALL
const ballGeo = (seed: number) => { const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, n = noise3(seed), col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const fib = n(v.x * 9, v.y * 9, v.z * 9, 3), k = 0.96 + 0.05 * n(v.x * 2.2, v.y * 2.2, v.z * 2.2, 2) + 0.03 * fib; v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z);
    c.set("#5e564a").lerp(new THREE.Color("#867c6a"), sstep(0.5, 0.75, fib)).lerp(new THREE.Color("#38322a"), sstep(0.45, 0.2, fib)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
const ballMat = () => pbr("#ffffff", 0.88, 0, { vertexColors: true, sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color("#a0805a") });

// ---------------------------------------------------------------- the BEETLE (built in beetle units: body about 1 long, +z is the head, y up, the body origin between the front hips)
export const BALL_R = 0.55;
export type BLeg = { side: number; pair: number; hip: THREE.Vector3; fem: THREE.Mesh; tib: THREE.Mesh; tar: THREE.Mesh | null; knee: THREE.Mesh; a: number; b: number };
export type Beetle = { root: THREE.Group; body: THREE.Group; head: THREE.Group; legs: BLeg[]; eyes: THREE.Mesh[]; ball: THREE.Mesh; S: number; ants: { base: THREE.Vector3; side: number; stem: THREE.Mesh; club: THREE.Mesh }[] };
const _u = V(0, 0, 0);
const between = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => { _u.subVectors(b, a); const L = Math.max(1e-5, _u.length()); m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, _u.multiplyScalar(1 / L)); m.scale.set(1, L, 1); };
const elytraGeo = () => { const g = new THREE.SphereGeometry(1, 64, 40), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > -0.2) { const groove = Math.pow(Math.abs(Math.sin(x * 11.5)), 18) * 0.025 + (Math.abs(x) < 0.02 ? 0.02 : 0); p.setXYZ(i, x * (1 - groove), y * (1 - groove), z); } }
  g.computeVertexNormals(); return g; };
export const buildBeetle = (S: number, seed: number): Beetle => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.scale.setScalar(S);
  const shell = pbr("#2a2630", 0.34, 0.1, { clearcoat: 0.7, clearcoatRoughness: 0.32, sheen: 0.35, sheenColor: new THREE.Color("#6a7ab0") });
  const dull = pbr("#2a2420", 0.5, 0, { clearcoat: 0.3 }), limbM = pbr("#2e2624", 0.4, 0.05, { clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const el = mesh(elytraGeo(), shell); el.position.set(0, 0.14, -0.43); el.scale.set(0.37, 0.24, 0.42); body.add(el);
  const pro = mesh(new THREE.SphereGeometry(1, 48, 32), shell); pro.position.set(0, 0.11, -0.03); pro.scale.set(0.35, 0.17, 0.2); body.add(pro);
  const belly = mesh(new THREE.SphereGeometry(1, 32, 20), dull); belly.position.set(0, 0.04, -0.3); belly.scale.set(0.3, 0.1, 0.45); body.add(belly);
  const head = new THREE.Group(); head.position.set(0, 0.05, 0.16); body.add(head);
  const hd = mesh(new THREE.SphereGeometry(1, 48, 24), shell); hd.scale.set(0.3, 0.075, 0.17); hd.position.set(0, 0, 0.04); head.add(hd);
  for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.3, t = mesh(new THREE.ConeGeometry(0.03, 0.09, 8), shell); t.position.set(Math.sin(a) * 0.27, 0, 0.04 + Math.cos(a) * 0.15); t.rotation.set(Math.PI / 2, 0, -a); head.add(t); }
  const eyes: THREE.Mesh[] = [];
  const eyeM = pbr("#3a2a1e", 0.3, 0.1, { clearcoat: 0.6, clearcoatRoughness: 0.2, flatShading: true });
  for (const s of [-1, 1]) { const e = mesh(new THREE.IcosahedronGeometry(0.06, 2), eyeM); e.position.set(s * 0.24, 0.0, -0.03); e.scale.set(0.8, 1, 1.2); head.add(e); eyes.push(e);
    const lo = mesh(new THREE.IcosahedronGeometry(0.045, 2), eyeM); lo.position.set(s * 0.22, -0.05, 0.0); head.add(lo); }
  const ants: Beetle["ants"] = [];
  for (const s of [-1, 1]) { const stem = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), pbr("#5a3a22", 0.5)), club = mesh(new THREE.SphereGeometry(0.035, 12, 8), pbr("#a8743e", 0.45, 0, { clearcoat: 0.5 }));
    club.scale.set(1.3, 0.6, 1); head.add(stem, club); ants.push({ base: V(s * 0.15, -0.02, 0.1), side: s, stem, club }); }
  // six legs: front (pair 0) short, broad, toothed and without tarsi; middle and hind long and curved with tarsi
  const legs: BLeg[] = [];
  const HIPS = [[0.12, 0], [0.15, -0.18], [0.14, -0.32]], LEN = [[0.24, 0.27], [0.36, 0.42], [0.4, 0.44]];
  for (let pair = 0; pair < 3; pair++) for (const s of [-1, 1]) {
    const [hx, hz] = HIPS[pair], [a, b] = LEN[pair];
    const fem = mesh(new THREE.CylinderGeometry(0.03, 0.036, 1, 8), limbM), tib = mesh(pair === 0 ? new THREE.BoxGeometry(0.075, 1, 0.03) : new THREE.CylinderGeometry(0.018, 0.028, 1, 8), limbM);
    const knee = mesh(new THREE.SphereGeometry(0.036, 10, 8), limbM), tar = pair === 0 ? null : mesh(new THREE.CylinderGeometry(0.01, 0.014, 1, 6), limbM);
    root.add(fem, tib, knee); if (tar) root.add(tar);
    legs.push({ side: s, pair, hip: V(s * hx, 0, hz), fem, tib, tar, knee, a, b }); }
  const ball = mesh(ballGeo(seed), ballMat());
  return { root, body, head, legs, eyes, ball, S, ants };
};
const _h = V(0, 0, 0), _k = V(0, 0, 0), _t = V(0, 0, 0), _p = V(0, 0, 0), _dv = V(0, 0, 0), _m3 = new THREE.Matrix4();
/** a two-bone leg from its hip to a target (both in root space), the knee bent toward the pole */
const solveLeg = (l: BLeg, hip: THREE.Vector3, target: THREE.Vector3, pole: THREE.Vector3, tarsus: THREE.Vector3 | null) => {
  _dv.subVectors(target, hip); let d = _dv.length(); const maxD = (l.a + l.b) * 0.985; if (d > maxD) { _dv.multiplyScalar(maxD / d); d = maxD; } _dv.normalize();
  const foot = _t.copy(hip).addScaledVector(_dv, d), along = (l.a * l.a - l.b * l.b + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l.a * l.a - along * along));
  _p.copy(pole).addScaledVector(_dv, -pole.dot(_dv)).normalize();
  _k.copy(hip).addScaledVector(_dv, along).addScaledVector(_p, hh);
  between(l.fem, hip, _k); between(l.tib, _k, foot); l.knee.position.copy(_k);
  if (l.tar) { const e = foot.clone().add(tarsus ?? _dv.clone().multiplyScalar(0.12)); between(l.tar, foot, e); }
};
const hipRoot = (bt: Beetle, l: BLeg) => _h.copy(l.hip).applyMatrix4(_m3.compose(bt.body.position, bt.body.quaternion, bt.body.scale));
const antennae = (bt: Beetle, f: number) => { bt.ants.forEach((an, i) => { const sw = 0.08 * Math.sin(f / 6 + i * 1.7); const tip = an.base.clone().add(V(an.side * (0.1 + sw * 0.3), 0.03 + sw * 0.2, 0.12)); between(an.stem, an.base, tip); an.club.position.copy(tip); }); };
/** a rolling route: heading h(s) integrated from a start; returns the ground point, the direction and the ball's accumulated turn */
export type Route = (s: number) => { p: THREE.Vector3; d: THREE.Vector3; q: THREE.Quaternion };
export const route = (start: THREE.Vector3, heading: (s: number) => number, R: number, ground: (x: number, z: number) => number = () => start.y): Route => (s: number) => {
  const n = 80, ds = s / n, p = start.clone(), q = new THREE.Quaternion(), dq = new THREE.Quaternion(), ax = V(0, 0, 0); let h = heading(0);
  for (let i = 0; i < n; i++) { h = heading((i + 0.5) * ds); const dx = Math.sin(h), dz = Math.cos(h); p.x += dx * ds; p.z += dz * ds; ax.set(dz, 0, -dx); dq.setFromAxisAngle(ax, ds / R); q.premultiply(dq); }
  h = heading(s); p.y = ground(p.x, p.z); return { p, d: V(Math.sin(h), 0, Math.cos(h)), q };
};
/** the beetle rolling its ball backwards along a route: head down, front legs walking, middle and hind legs on the ball */
export const rollPose = (bt: Beetle, rt: Route, s: number, f: number, o: { push?: number } = {}) => {
  const { p, d, q } = rt(s), S = bt.S, R = BALL_R * S;
  bt.ball.position.set(p.x, p.y + R, p.z); bt.ball.quaternion.copy(q); bt.ball.scale.setScalar(R);
  const pitch = 0.95 + 0.04 * Math.sin(s / (S * 0.25));
  bt.root.position.copy(p).addScaledVector(d, -0.67 * S); bt.root.rotation.set(0, Math.atan2(-d.x, -d.z), 0);
  bt.body.position.set(0, 0.2, 0.18); bt.body.rotation.set(pitch, 0, 0); bt.head.rotation.set(0.1, 0, 0);
  const C = V(0, BALL_R, -0.67), gait = s / (S * 0.55) + (o.push ?? 0);
  for (const l of bt.legs) { const hip = hipRoot(bt, l).clone();
    if (l.pair === 0) { const ph = ((gait + (l.side > 0 ? 0.5 : 0)) % 1 + 1) % 1, stride = 0.24; let dz = 0, up = 0;
      if (ph < 0.6) dz = -stride / 2 + stride * (ph / 0.6); else { const u = (ph - 0.6) / 0.4; dz = stride / 2 - stride * u; up = Math.sin(Math.PI * u) * 0.09; }
      solveLeg(l, hip, V(l.side * 0.36, up, 0.42 + dz), V(l.side, 1, 0.2), null); }
    else { const w = 0.04 * Math.sin(gait * TAU + l.side + l.pair); const dir = l.pair === 1 ? V(l.side * 0.95, 0.15 + w, 0.3) : V(l.side * 0.6, 0.9, 0.55 + w); dir.normalize();
      solveLeg(l, hip, C.clone().addScaledVector(dir, BALL_R * 1.02), V(l.side, 0.5, -0.3), dir.clone().cross(V(l.side, 0, 0)).normalize().multiplyScalar(0.12)); } }
  antennae(bt, f); bt.root.updateMatrixWorld(true); bt.ball.updateMatrixWorld(true);
  return { ball: bt.ball.position.clone(), p, d };
};
/** the beetle standing on top of its ball and turning on the spot (the orientation "dance") */
export const dancePose = (bt: Beetle, ballC: THREE.Vector3, yaw: number, f: number, ballQ?: THREE.Quaternion) => {
  const S = bt.S, R = BALL_R * S; bt.ball.position.copy(ballC); bt.ball.scale.setScalar(R); if (ballQ) bt.ball.quaternion.copy(ballQ);
  bt.root.position.copy(ballC).add(V(0, R * 0.92, 0)); bt.root.rotation.set(0, yaw, 0);
  bt.body.position.set(0, 0.2, 0.2); bt.body.rotation.set(-0.05, 0, 0); bt.head.rotation.set(-0.12 + 0.05 * Math.sin(f / 9), 0, 0);
  const C = V(0, -BALL_R * 0.92, 0);
  for (const l of bt.legs) { const hip = hipRoot(bt, l).clone(), fx = l.side * [0.42, 0.5, 0.45][l.pair], fz = [0.36, -0.12, -0.55][l.pair], step = 0.03 * Math.sin(f / 4 + l.pair * 2 + l.side);
    const dir = V(fx, BALL_R * 0.95, fz + step).normalize(); solveLeg(l, hip, C.clone().addScaledVector(dir, BALL_R * 1.02), V(l.side, 1, 0), null); }
  antennae(bt, f); bt.root.updateMatrixWorld(true); bt.ball.updateMatrixWorld(true);
};
/** a beetle walking on level ground (yaw: the way its head points); phase drives the tripod gait */
export const walkPose = (bt: Beetle, at: THREE.Vector3, yaw: number, phase: number, f: number) => {
  bt.root.position.copy(at); bt.root.rotation.set(0, yaw, 0); bt.body.position.set(0, 0.24, 0.18); bt.body.rotation.set(0.12, 0, 0); bt.head.rotation.set(0.15, 0, 0); bt.ball.visible = false;
  for (const l of bt.legs) { const tri = (l.pair === 1 ? l.side > 0 : l.side < 0) ? 0 : 0.5, t = ((phase + tri) % 1 + 1) % 1, stride = 0.2; let dz = 0, up = 0;
    if (t < 0.5) dz = stride * (0.5 - t / 0.5); else { const u = (t - 0.5) / 0.5; dz = stride * (-0.5 + u); up = Math.sin(Math.PI * u) * 0.08; }
    const hip = hipRoot(bt, l).clone(); solveLeg(l, hip, V(l.side * [0.4, 0.52, 0.48][l.pair], up, hip.z + [0.25, 0.0, -0.3][l.pair] + dz), V(l.side, 1, 0), null); }
  antennae(bt, f); bt.root.updateMatrixWorld(true);
};

// ---------------------------------------------------------------- DUST PUFFS behind a rolling ball (a particle system placed per frame)
export type Puff = { root: THREE.Points; set: (trail: { p: THREE.Vector3; age: number }[], k: number) => void };
const NPUFF = 90;
const buildPuff = (dot: THREE.Texture): Puff => { const g = new THREE.BufferGeometry(), pos = new Float32Array(NPUFF * 3), al = new Float32Array(NPUFF), r = rand(5950), jit = Array.from({ length: NPUFF }, () => [r() - 0.5, r(), r() - 0.5, r()]);
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("alpha", new THREE.BufferAttribute(al, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uDot: { value: dot } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute float alpha; varying float vA; void main() { vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 26.0 / max(0.05, -mv.z); }`,
    fragmentShader: `uniform sampler2D uDot; varying float vA; void main() { float a = texture2D(uDot, gl_PointCoord).a * vA; gl_FragColor = vec4(vec3(0.62, 0.48, 0.34) * 0.5, a * 0.5); }` });
  const root = new THREE.Points(g, m); root.frustumCulled = false;
  const set = (trail: { p: THREE.Vector3; age: number }[], k: number) => { for (let i = 0; i < NPUFF; i++) { const tr = trail[i % Math.max(1, trail.length)], j = jit[i];
    if (!tr) { al[i] = 0; continue; } const a = tr.age * (0.6 + 0.8 * j[3]); pos.set([tr.p.x + j[0] * 0.05 * (0.3 + a), tr.p.y + 0.005 + j[1] * 0.035 * a, tr.p.z + j[2] * 0.05 * (0.3 + a)], i * 3); al[i] = k * Math.max(0, 1 - tr.age) * 0.8; }
    g.attributes.position.needsUpdate = true; g.attributes.alpha.needsUpdate = true; };
  set([], 0); return { root, set }; };

// ---------------------------------------------------------------- the TEST DOMES (a glass dome with a sky inside, over a sand disc, on a plinth)
export const DOME = { R: 1.0, h: 0.62 };
export type Dome = { root: THREE.Group; sky: SkyU; stars: StarU; trails: Map<string, THREE.Mesh>; trailMat: THREE.MeshBasicMaterial; setTrail: (key: string, pts: () => THREE.Vector3[], k: number, color: string) => void; hideTrails: () => void; top: number };
const buildDome = (mode: number, dot: THREE.Texture, seed: number): Dome => {
  const root = new THREE.Group(), sky = skyU(mode);
  const base = mesh(new THREE.CylinderGeometry(DOME.R + 0.06, DOME.R + 0.12, DOME.h, 72), pbr("#1e1c2e", 0.3, 0.3, { clearcoat: 1 })); base.position.y = DOME.h / 2; root.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(DOME.R + 0.07, 0.012, 8, 120), emissiveGlow("#7fd8ff", 2.4)); ring.rotation.x = Math.PI / 2; ring.position.y = DOME.h + 0.005; root.add(ring);
  const sg = new THREE.CircleGeometry(DOME.R, 96), sp = sg.attributes.position, n = noise3(seed); sg.rotateX(-Math.PI / 2);
  for (let i = 0; i < sp.count; i++) sp.setY(i, 0.006 * (n(sp.getX(i) * 8, 0.5, sp.getZ(i) * 8, 3) - 0.5)); sg.computeVertexNormals();
  const sand = mesh(sg, pbr("#a89070", 0.95)); sand.position.y = DOME.h + 0.002; root.add(sand);
  const inner = new THREE.Mesh(new THREE.SphereGeometry(DOME.R, 64, 32, 0, TAU, 0, Math.PI / 2), skyMat(sky, false)); inner.position.y = DOME.h; root.add(inner);
  const st = buildStars(900, DOME.R * 0.985, false, seed + 1, dot, true, true); st.root.position.y = DOME.h; root.add(st.root);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(DOME.R * 1.005, 64, 32, 0, TAU, 0, Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0); gl_FragColor = vec4(vec3(0.55, 0.75, 1.0) * f * 0.5, f); }` }));
  glass.position.y = DOME.h; glass.renderOrder = 6; root.add(glass);
  // the open front: the dome is cut away on the camera side so the beetle can be seen (a cut-away model)
  inner.material.side = THREE.BackSide;
  const trailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd23f").multiplyScalar(2.2), toneMapped: false, fog: false });
  const trails = new Map<string, THREE.Mesh>();
  const d: Dome = { root, sky, stars: st.u, trails, trailMat, top: DOME.h, setTrail: () => {}, hideTrails: () => { for (const m of trails.values()) m.visible = false; } };
  d.setTrail = (key, pts, k, color) => { let t = trails.get(key);
    if (!t) { const curve = new THREE.CatmullRomCurve3(pts()); t = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.009, 6, false), trailMat); t.position.y = 0.004; root.add(t); trails.set(key, t); }
    t.visible = k > 0.001; trailMat.color.set(color).multiplyScalar(2.2); t.geometry.setDrawRange(0, Math.floor(160 * Math.min(1, k)) * 6 * 6); };
  return d;
};

// ---------------------------------------------------------------- the PLANETARIUM (an artistic reconstruction)
export const PLAN = { R: 11, arenaR: 1.0, arenaH: 0.45 };
export type Planetarium = { root: THREE.Group; sky: SkyU; stars: StarU; beams: THREE.Mesh; beamU: { uK: { value: number }; uT: { value: number } }; arenaTop: number };
const buildPlanetarium = (dot: THREE.Texture): Planetarium => {
  const root = new THREE.Group(), sky = skyU(1); sky.uHor.value = 0.4;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(PLAN.R, 96, 48, 0, TAU, 0, Math.PI / 2 + 0.05), skyMat(sky, false)); root.add(dome);
  const st = buildStars(2600, PLAN.R * 0.99, false, 5960, dot, true); root.add(st.root);
  const floor = mesh(new THREE.CircleGeometry(PLAN.R, 96), pbr("#14121c", 0.6, 0, { clearcoat: 0.3 })); floor.rotation.x = -Math.PI / 2; root.add(floor);
  // reclining seats in rings, with small amber aisle lights
  const seatG = mergeGeometries([new THREE.BoxGeometry(0.5, 0.12, 0.55).translate(0, 0.32, 0), new THREE.BoxGeometry(0.5, 0.6, 0.1).rotateX(-0.5).translate(0, 0.6, -0.28)])!;
  const NS = 120, seats = new THREE.InstancedMesh(seatG, pbr("#2a2440", 0.7, 0, { sheen: 0.5, sheenColor: new THREE.Color("#5a4a8a") }), NS), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  let k = 0; for (const [rr, cnt] of [[5.0, 30], [6.4, 40], [7.8, 50]] as [number, number][]) for (let i = 0; i < cnt && k < NS; i++) { const a = (i / cnt) * TAU; if (Math.abs(((a + Math.PI) % TAU) - Math.PI) < 0.35) continue;
    m4.compose(V(Math.sin(a) * rr, 0, Math.cos(a) * rr), q.setFromAxisAngle(UP, a + Math.PI), V(1, 1, 1)); seats.setMatrixAt(k++, m4); }
  seats.count = k; seats.castShadow = seats.receiveShadow = true; root.add(seats);
  const NL = 48, lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), emissiveGlow("#ffb040", 3), NL);
  for (let i = 0; i < NL; i++) { const a = (i / NL) * TAU; m4.compose(V(Math.sin(a) * 4.4, 0.03, Math.cos(a) * 4.4), q.identity(), V(1, 1, 1)); lamps.setMatrixAt(i, m4); } root.add(lamps);
  // the arena: a round table with a low wall and sand, in the middle of the room
  const table = mesh(new THREE.CylinderGeometry(PLAN.arenaR + 0.05, PLAN.arenaR * 0.7, PLAN.arenaH, 64), pbr("#3a3046", 0.4, 0.2, { clearcoat: 0.8 })); table.position.y = PLAN.arenaH / 2; root.add(table);
  const ag = new THREE.CircleGeometry(PLAN.arenaR, 80); ag.rotateX(-Math.PI / 2); const sand = mesh(ag, pbr("#a89070", 0.95)); sand.position.y = PLAN.arenaH + 0.003; root.add(sand);
  const wall = mesh(new THREE.CylinderGeometry(PLAN.arenaR + 0.03, PLAN.arenaR + 0.03, 0.07, 80, 1, true), pbr("#cfc8e0", 0.35, 0, { side: THREE.DoubleSide, transparent: true, opacity: 0.55 })); wall.position.y = PLAN.arenaH + 0.035; root.add(wall);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(PLAN.arenaR + 0.06, 0.008, 8, 120), emissiveGlow("#7fd8ff", 1.8)); ring.rotation.x = Math.PI / 2; ring.position.y = PLAN.arenaH + 0.004; root.add(ring);
  // the star projector: a dark studded ball on a stand, off to one side, with soft light beams (volumetric)
  const proj = new THREE.Group(); proj.position.set(-3.2, 0, -2.2); root.add(proj);
  const stand = mesh(new THREE.CylinderGeometry(0.08, 0.16, 1.2, 16), pbr("#2a2a36", 0.3, 0.6)); stand.position.y = 0.6; proj.add(stand);
  const globe = mesh(new THREE.IcosahedronGeometry(0.34, 2), pbr("#1a1a24", 0.25, 0.7, { clearcoat: 1, flatShading: true })); globe.position.y = 1.35; proj.add(globe);
  const studs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.025, 8, 6), emissiveGlow("#dfe8ff", 3), 60), r = rand(5961);
  for (let i = 0; i < 60; i++) { const z = 2 * r() - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); m4.compose(V(s * Math.cos(a) * 0.34, 1.35 + Math.abs(z) * 0.34, s * Math.sin(a) * 0.34), q.identity(), V(1, 1, 1)); studs.setMatrixAt(i, m4); } proj.add(studs);
  const beamU = { uK: { value: 1 }, uT: { value: 0 } };
  const bg: THREE.BufferGeometry[] = []; const rb = rand(5962);
  for (let i = 0; i < 14; i++) { const z = 0.25 + 0.7 * rb(), a = rb() * TAU, dir = V(Math.cos(a) * Math.sqrt(1 - z * z), z, Math.sin(a) * Math.sqrt(1 - z * z)), L = 8.5;
    const c = new THREE.ConeGeometry(0.22 + 0.2 * rb(), L, 16, 1, true); c.translate(0, -L / 2, 0); c.rotateX(Math.PI); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir)); c.translate(0, 1.35, 0); bg.push(c); }
  const beams = new THREE.Mesh(mergeGeometries(bg)!, new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec3 vL; varying vec3 vN; varying vec3 vW; void main() { vL = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uK; uniform float uT; varying vec3 vL; varying vec3 vN; varying vec3 vW;
      void main() { float d = length(vL - vec3(0.0, 1.35, 0.0)); vec3 vv = normalize(cameraPosition - vW); float face = abs(dot(normalize(vN), vv));
        float a = uK * 0.05 * exp(-d * 0.32) * (0.3 + 0.7 * face) * (0.85 + 0.15 * sin(d * 3.0 - uT)); gl_FragColor = vec4(vec3(0.6, 0.7, 1.0) * a, a); }` }));
  beams.renderOrder = 7; beams.castShadow = false; proj.add(beams);
  return { root, sky, stars: st.u, beams, beamU, arenaTop: PLAN.arenaH + 0.003 };
};

// ---------------------------------------------------------------- the STUDIO for the test domes: a deep indigo cyc and a floor
const buildStudio = () => { const root = new THREE.Group(), u = { uTop: { value: new THREE.Color("#0c0c24") }, uBot: { value: new THREE.Color("#1e1626") } };
  const cyc = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, fog: false, depthWrite: false,
    vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uTop; uniform vec3 uBot; varying vec3 vP; void main() { vec3 d = normalize(vP); float t = clamp(d.y * 0.7 + 0.45, 0.0, 1.0); vec3 c = mix(uBot, uTop, t);
      c += vec3(0.3, 0.18, 0.08) * pow(max(dot(d, normalize(vec3(0.4, 0.15, -0.9))), 0.0), 6.0) * 0.4; gl_FragColor = vec4(c, 1.0); }` }));
  cyc.renderOrder = -5; root.add(cyc);
  const floor = mesh(new THREE.CircleGeometry(20, 64), pbr("#141220", 0.5, 0, { clearcoat: 0.4 })); floor.rotation.x = -Math.PI / 2; root.add(floor);
  return root; };

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; cool: THREE.PointLight; fog: THREE.Fog;
  mike: Mike; sky: { root: THREE.Mesh; u: SkyU }; stars: { root: THREE.Points; u: StarU }; sav: Savanna; hero: Beetle; crowd: Beetle[]; puff: Puff;
  domeA: Dome; domeB: Dome; dA: Beetle; dB: Beetle; plan: Planetarium; pb: Beetle; studio: THREE.Group; water: WaterU; setBulb: (k: number) => void };
export const SAV0 = V(0, 0, 0), STUDIO0 = V(0, 0, -300), PLAN0 = V(300, 0, 0);
export const DOMEA = STUDIO0.clone().add(V(-1.2, 0, 0)), DOMEB = STUDIO0.clone().add(V(1.2, 0, 0));
export const HERO_S = 0.16, DOME_S = 0.075, PLAN_S = 0.11;
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#0e0e22"), 30, 160); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10, x = g.attributes.position.getX(i) / 10;
      c.set(y > 0.4 ? "#2a3260" : y > 0 ? (x > 0.3 ? "#5a5aa0" : "#30345a") : "#5a3a22"); if (y > 0.25 && y < 0.4 && Math.abs(x) < 0.25) c.set("#e8e8ff"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.5;
  const key = new THREE.DirectionalLight("#a8b8ff", 1.5); scene.add(key, key.target);
  softShadows(key, { size: 3, mapSize: 4096, far: 80 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.004;
  const rim = new THREE.DirectionalLight("#ffb46a", 1.0); scene.add(rim, rim.target);
  const front = new THREE.DirectionalLight("#c8d0ff", 0.8); scene.add(front, front.target);
  const fill = new THREE.HemisphereLight("#5a6ac8", "#8a5a30", 0.8); scene.add(fill);
  const warm = new THREE.PointLight("#ffb060", 0, 6, 1.6); scene.add(warm);
  const cool = new THREE.PointLight("#8fb0ff", 0, 6, 1.6); scene.add(cool);
  const dot = dotTexture();
  const sky = { root: new THREE.Mesh(new THREE.SphereGeometry(100, 64, 32), skyMat(skyU(0), true)), u: undefined as unknown as SkyU }; sky.u = (sky.root.material as THREE.ShaderMaterial).uniforms as unknown as SkyU; sky.root.renderOrder = -10; scene.add(sky.root);
  const stars = buildStars(4200, 90, true, 5970, dot); scene.add(stars.root);
  const water: WaterU = { uT: { value: 0 }, uG: { value: GAL_N.clone() }, uC: { value: GAL_C.clone() } };
  const sav = buildSavanna(water); sav.root.position.copy(SAV0); scene.add(sav.root);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const hero = buildBeetle(HERO_S, 5980); scene.add(hero.root, hero.ball);
  const crowd = Array.from({ length: 5 }, (_, i) => { const b = buildBeetle(HERO_S * (0.85 + 0.08 * (i % 3)), 5981 + i); scene.add(b.root, b.ball); return b; });
  const puff = buildPuff(dot); scene.add(puff.root);
  const studio = buildStudio(); studio.position.copy(STUDIO0); scene.add(studio);
  const domeA = buildDome(0, dot, 5990), domeB = buildDome(3, dot, 5992); domeA.root.position.copy(DOMEA); domeB.root.position.copy(DOMEB); scene.add(domeA.root, domeB.root);
  const dA = buildBeetle(DOME_S, 5994), dB = buildBeetle(DOME_S, 5995); scene.add(dA.root, dA.ball, dB.root, dB.ball);
  const plan = buildPlanetarium(dot); plan.root.position.copy(PLAN0); scene.add(plan.root);
  const pb = buildBeetle(PLAN_S, 5996); scene.add(pb.root, pb.ball);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  // Mike's antenna bulb can be dimmed (in the experiments, so no light of his could guide a beetle)
  const bulbMesh = mike.bulb.children[0] as THREE.Mesh, bulbOn = bulbMesh.material, bulbOff = pbr("#8a7a3a", 0.35, 0, { clearcoat: 1 }), bulbHalo = mike.bulb.children[1];
  const setBulb = (k: number) => { const on = k > 0.5; bulbMesh.material = on ? bulbOn : bulbOff; if (bulbHalo) bulbHalo.visible = on; };
  return { scene, key, rim, front, fill, warm, cool, fog, mike, sky, stars, sav, hero, crowd, puff, domeA, domeB, dA, dB, plan, pb, studio, water, setBulb };
};
export type Name = "mike" | "sky" | "stars" | "savanna" | "hero" | "crowd" | "puff" | "studio" | "domes" | "plan";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const bt = (b: Beetle) => [b.root, b.ball];
  const objs: Record<Name, THREE.Object3D[]> = { mike: [w.mike.rig.root], sky: [w.sky.root], stars: [w.stars.root], savanna: [w.sav.root], hero: bt(w.hero), crowd: w.crowd.flatMap(bt), puff: [w.puff.root],
    studio: [w.studio], domes: [w.domeA.root, w.domeB.root, ...bt(w.dA), ...bt(w.dB)], plan: [w.plan.root, ...bt(w.pb)] };
  for (const [k, os] of Object.entries(objs)) for (const o of os) o.visible = on.has(k);
};
