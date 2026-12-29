// THE BUMBLEBEE PUZZLE WORLD. Everything "Bumblebees Can Learn From Each Other!" shows, built once (memo) and posed from
// the frame alone by bee.ts. Every scene is a simplified artistic reconstruction, not research footage.
//
//   Bee        a buff-tailed bumblebee (Bombus terrestris, the species in the study): head, thorax and abdomen covered
//              in shell-textured fur (ten noise-cut shells per part, combed back), the yellow collar, the yellow band on
//              the abdomen and the white tail; two compound eyes, elbowed antennae, a proboscis that extends, six legs
//              (femur, tibia, tarsus; a two-bone IK per leg, a tripod walking gait; the hind tibia widened into a pollen
//              basket) and four veined, iridescent wings that fold back at rest or beat (with a translucent stroke
//              blur) in flight. A ghost mode turns a bee into a flat hologram silhouette for the proportion graphic.
//   Box        the research-inspired two-step puzzle (simplified): a white base with a yellow target well holding a drop
//              of sugar solution (a water shader), a clear acrylic lid with one hole that turns about the centre, a red
//              tab fixed to the lid, and a blue lever that lies across the red tab's path until it is swung aside. A
//              temporary reward marker (training stage 1) and its empty outline (later stages).
//   Lab        a clean bench, an acrylic flight arena with aluminium edges and teal LED strips, a clear tube to a
//              wooden nest box, a back wall with a window (the sky dome, instanced trees and hedges outside), potted
//              plants (instanced leaves, swaying), a volumetric light shaft through the window and dust motes in it.
//   Studio     a navy cyclorama with a glowing floor, rings and two pedestals (the graphics and the comparison).
//   Garden     noise-displaced meadow, instanced grass, clover and daisies (swaying), two hero cosmos flowers, a pond
//              (a water shader: waves, ripples, fresnel sky reflection, sun glint), lily pads, a wooden deck, round
//              trees, and drifting pollen (a particle system).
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
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pbr = (color: THREE.ColorRepresentation, roughness = 0.5, metalness = 0, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...o });
const add = (color: THREE.ColorRepresentation, k = 1, opacity = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, o: { srgb?: boolean; nearest?: boolean } = {}) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.magFilter = o.nearest ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
/** put a mesh between two points: a unit-height cylinder stretched along a -> b */
const _d = V(0, 0, 0);
export const between = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => { _d.subVectors(b, a); const L = Math.max(1e-5, _d.length()); m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, _d.multiplyScalar(1 / L)); m.scale.set(1, L, 1); };
/** sway for instanced foliage: bend each instance by its height, phased by where it stands */
const swayU = { uT: { value: 0 } };
const sway = (m: THREE.Material, amp: number, key: string) => {
  m.onBeforeCompile = (s) => { s.uniforms.uT = swayU.uT;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 ip = instanceMatrix[3].xyz; float h = max(position.y, 0.0); float ph = ip.x * 1.7 + ip.z * 1.3;
        transformed.x += ${amp.toFixed(3)} * h * h * sin(uT * 1.6 + ph); transformed.z += ${(amp * 0.6).toFixed(3)} * h * h * cos(uT * 1.2 + ph * 0.7); }
      #endif`); };
  m.customProgramCacheKey = () => key;
};

// ---------------------------------------------------------------- SKY: a daytime dome with a sun disc (at the far plane)
export type SkyU = { uSun: { value: THREE.Vector3 }; uK: { value: number }; uWarm: { value: number } };
const buildSky = (): { root: THREE.Mesh; u: SkyU } => {
  const u: SkyU = { uSun: { value: V(0, 1, 0) }, uK: { value: 1 }, uWarm: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 uSun; uniform float uK; uniform float uWarm; varying vec3 vD;
      float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() { vec3 d = normalize(vD); float y = clamp(d.y, -0.2, 1.0);
        vec3 zen = mix(vec3(0.12, 0.34, 0.78), vec3(0.22, 0.32, 0.62), uWarm), hor = mix(vec3(0.78, 0.86, 0.95), vec3(1.0, 0.72, 0.42), uWarm);
        vec3 c = mix(hor, zen, pow(max(y, 0.0), 0.55));
        float s = max(dot(d, normalize(uSun)), 0.0);
        c += mix(vec3(1.0, 0.85, 0.6), vec3(1.0, 0.65, 0.35), uWarm) * (pow(s, 6.0) * 0.35 + pow(s, 40.0) * 0.6);
        float cl = n3(d * vec3(3.0, 9.0, 3.0) + 2.0) * 0.6 + n3(d * vec3(7.0, 20.0, 7.0)) * 0.4; cl = smoothstep(0.55, 0.8, cl) * smoothstep(0.02, 0.25, y) * (1.0 - smoothstep(0.55, 0.9, y));
        c = mix(c, mix(vec3(1.0), vec3(1.0, 0.86, 0.7), uWarm) * (1.0 + 0.5 * pow(s, 4.0)), cl * 0.75);
        c += uK * (pow(s, 2500.0) * 40.0 + pow(s, 400.0) * 2.5) * vec3(1.0, 0.9, 0.7);
        c = mix(c, vec3(0.32, 0.42, 0.3), smoothstep(0.0, -0.15, d.y));
        gl_FragColor = vec4(c, 1.0); }` }));
  dome.frustumCulled = false; dome.renderOrder = -10;
  return { root: dome, u };
};

// ---------------------------------------------------------------- WATER: a droplet shader and a pond shader
export type WaterU = { uT: { value: number }; uSunV: { value: THREE.Vector3 }; uSunW: { value: THREE.Vector3 }; uK: { value: number } };
const waterU: WaterU = { uT: { value: 0 }, uSunV: { value: V(0, 1, 0) }, uSunW: { value: V(0, 1, 0) }, uK: { value: 1 } };
/** sugar solution: a wobbling drop (vertex noise), fresnel rim, a fake refraction tint and a sharp sun glint */
const dropMat = () => new THREE.ShaderMaterial({ uniforms: waterU, transparent: true, depthWrite: false, fog: false,
  vertexShader: `uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main() { vec3 p = position; float w = sin(p.x * 40.0 + uT * 3.0) * sin(p.z * 37.0 - uT * 2.3) * 0.06; p += normal * w * length(position);
      vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uSunV; uniform float uK; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main() { vec3 n = normalize(vN + 0.08 * vec3(sin(vP.x * 90.0 + uT * 4.0), 0.0, cos(vP.z * 80.0 - uT * 3.0))); float fr = pow(1.0 - max(dot(n, vV), 0.0), 3.0);
      vec3 base = vec3(1.0, 0.78, 0.25) * 0.55, sky = vec3(0.85, 0.95, 1.0);
      float sp = pow(max(dot(reflect(-normalize(uSunV), n), vV), 0.0), 220.0) * 14.0 + pow(max(dot(reflect(-normalize(uSunV), n), vV), 0.0), 20.0) * 0.6;
      vec3 c = mix(base, sky * 1.2, fr) + sp; gl_FragColor = vec4(c * uK, clamp(0.45 + fr * 0.5 + sp, 0.0, 1.0) * uK); }` });
/** the pond: summed travelling waves and two ripple rings for the normal, a fresnel blend of deep teal and the sky,
 *  a moving sun glint, a soft shore fade */
const pondMat = () => new THREE.ShaderMaterial({ uniforms: waterU, transparent: true, depthWrite: true, fog: false,
  vertexShader: `uniform float uT; varying vec3 vW; varying vec2 vL;
    void main() { vec3 p = position; float r = length(p.xz); p.y += 0.008 * sin(p.x * 6.0 + uT * 1.4) * sin(p.z * 5.0 - uT * 1.1) * smoothstep(1.0, 0.6, r / 2.2);
      vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vL = position.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uT; uniform vec3 uSunW; varying vec3 vW; varying vec2 vL;
    vec2 wav(vec2 p, vec2 d, float k, float s, float a) { float ph = dot(p, d) * k + uT * s; return d * cos(ph) * a * k; }
    void main() { vec2 p = vL; vec2 g = wav(p, normalize(vec2(1.0, 0.3)), 9.0, 1.6, 0.010) + wav(p, normalize(vec2(-0.4, 1.0)), 13.0, 2.1, 0.007) + wav(p, normalize(vec2(0.7, -0.8)), 23.0, 2.9, 0.004);
      for (int i = 0; i < 2; i++) { vec2 c = i == 0 ? vec2(0.6, 0.4) : vec2(-0.7, -0.5); float d = length(p - c); float ph = d * 26.0 - uT * (3.0 + float(i)); g += normalize(p - c + 1e-4) * cos(ph) * 0.02 * exp(-d * 2.2); }
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); vec3 vv = normalize(cameraPosition - vW);
      float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, vv), 0.0), 5.0);
      vec3 rd = reflect(-vv, n); float ry = max(rd.y, 0.0);
      vec3 sky = mix(vec3(1.0, 0.8, 0.55), vec3(0.3, 0.5, 0.85), pow(ry, 0.6));
      vec3 deep = vec3(0.03, 0.16, 0.16), shallow = vec3(0.12, 0.34, 0.26); float r = length(p) / 2.2;
      vec3 c = mix(deep, shallow, smoothstep(0.55, 1.0, r));
      vec3 sunW = normalize(uSunW); float sp = pow(max(dot(rd, sunW), 0.0), 400.0) * 30.0 + pow(max(dot(rd, sunW), 0.0), 40.0) * 0.8;
      c = mix(c, sky, fr) + sp * vec3(1.0, 0.85, 0.6);
      gl_FragColor = vec4(c, smoothstep(1.0, 0.94, r)); }` });

// ---------------------------------------------------------------- the BUMBLEBEE
export const BEE_L = 0.32;                                                       // body length (head to tail tip)
const HAIR = dataTex(128, 128, (d) => { const r = rand(4242); for (let i = 0; i < 128 * 128; i++) { const v = Math.floor(255 * r()); d.set([v, v, v, 255], i * 4); } }, { srgb: false, nearest: true });
HAIR.repeat.set(9, 9);
const BLACK = new THREE.Color("#1b1714"), YEL = new THREE.Color("#f0b318"), WHITE = new THREE.Color("#f3eee4"), DARK = new THREE.Color("#0d0b0a");
type Part = { name: string; c: THREE.Vector3; s: THREE.Vector3; tilt: number; band: (t: number) => THREE.Color };
/** body parts: centre, radii, the band colour by position along the part (t = 0 front .. 1 back) */
const PARTS: Part[] = [
  { name: "head", c: V(0, 0.085, 0.115), s: V(0.048, 0.052, 0.045), tilt: 0.25, band: () => BLACK },
  { name: "thorax", c: V(0, 0.09, 0.035), s: V(0.07, 0.066, 0.072), tilt: 0, band: (t) => (t < 0.42 ? YEL : BLACK) },
  { name: "abdomen", c: V(0, 0.08, -0.085), s: V(0.074, 0.066, 0.1), tilt: -0.12, band: (t) => (t < 0.17 ? BLACK : t < 0.38 ? YEL : t < 0.6 ? BLACK : WHITE) },
];
export type Bee = { root: THREE.Group; body: THREE.Group; head: THREE.Group; wings: THREE.Group[]; blur: THREE.Mesh[]; tongue: THREE.Mesh; legs: { hip: THREE.Vector3; side: number; k: number; segs: THREE.Mesh[]; joints: THREE.Mesh[] }[];
  antennae: THREE.Group[]; shells: THREE.Mesh[]; solids: THREE.Mesh[]; ghostMat: THREE.MeshBasicMaterial;
  set: (o: BeePose) => void };
export type BeePose = { f: number; walk?: number; fly?: number; tongue?: number; headYaw?: number; pitch?: number; ghost?: number; seed?: number; feelers?: number };
const buildBee = (seed: number): Bee => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const shells: THREE.Mesh[] = [], solids: THREE.Mesh[] = [];
  const head = new THREE.Group(); body.add(head);
  const LAYERS = 10, FUR = 0.018;
  for (const p of PARTS) {
    const g = new THREE.SphereGeometry(1, 30, 22); g.rotateX(Math.PI / 2);         // poles along z: v runs front to back
    const pos = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const z = pos.getZ(i); const t = (1 - z) / 2; const c = p.band(t).clone(); if (p.name === "abdomen" && pos.getY(i) < -0.3) c.lerp(BLACK, 0.4); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.scale(p.s.x, p.s.y, p.s.z); g.rotateX(p.tilt); g.translate(p.c.x, p.c.y, p.c.z); g.computeVertexNormals();
    const parent = p.name === "head" ? head : body;
    const base = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })); base.name = p.name; parent.add(base); solids.push(base);
    const n = g.attributes.normal as THREE.BufferAttribute, p0 = g.attributes.position as THREE.BufferAttribute;
    for (let L = 1; L <= LAYERS; L++) {
      const k = L / LAYERS, sg = g.clone(), sp = sg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sp.count; i++) { const off = FUR * k * (p.name === "head" ? 0.7 : 1); sp.setXYZ(i, p0.getX(i) + n.getX(i) * off, p0.getY(i) + n.getY(i) * off - 0.15 * off * k, p0.getZ(i) + n.getZ(i) * off - 0.45 * off * k); }
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color().setScalar(0.5 + 0.55 * k), roughness: 0.95, alphaMap: HAIR, alphaTest: 0.2 + 0.72 * k, side: THREE.DoubleSide });
      const s = new THREE.Mesh(sg, m); s.castShadow = false; s.receiveShadow = true; parent.add(s); shells.push(s);
    }
  }
  // eyes, antennae, proboscis
  const eyeM = pbr("#0b0a0c", 0.12, 0.1, { clearcoat: 1, clearcoatRoughness: 0.05 });
  [-1, 1].forEach((s) => { const e = mesh(new THREE.SphereGeometry(1, 20, 14), eyeM); e.scale.set(0.016, 0.034, 0.024); e.position.set(0.04 * s, 0.092, 0.13); e.rotation.set(0.2, 0.25 * s, 0); head.add(e); solids.push(e); });
  const legM = new THREE.MeshStandardMaterial({ color: "#16120f", roughness: 0.6 });
  const antennae = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(0.016 * s, 0.118, 0.148); head.add(a);
    const scape = mesh(new THREE.CylinderGeometry(0.0035, 0.004, 1, 6), legM); between(scape, V(0, 0, 0), V(0.008 * s, 0.03, 0.02)); a.add(scape);
    const fl = new THREE.Group(); fl.position.set(0.008 * s, 0.03, 0.02); a.add(fl); const fm = mesh(new THREE.CylinderGeometry(0.0032, 0.0028, 1, 6), legM); between(fm, V(0, 0, 0), V(0.02 * s, 0.006, 0.058)); fl.add(fm);
    a.userData.fl = fl; solids.push(scape, fm); return a; });
  const tg = new THREE.CylinderGeometry(0.002, 0.0035, 1, 6); tg.translate(0, 0.5, 0);
  const tongue = mesh(tg, pbr("#3a2a1c", 0.4)); tongue.position.set(0, 0.06, 0.15); head.add(tongue); solids.push(tongue);
  // legs: hips under the thorax, three segments each
  const legs = [0, 1, 2].flatMap((k) => [-1, 1].map((side) => { const hip = V(0.03 * side, 0.06, 0.07 - k * 0.035);
    const segs = [0, 1, 2].map((j) => { const m = mesh(new THREE.CylinderGeometry(j === 1 && k === 2 ? 0.009 : 0.0045, j === 1 && k === 2 ? 0.006 : 0.004, 1, 6), legM); if (j === 1 && k === 2) m.scale.set(1.6, 1, 0.7); body.add(m); solids.push(m); return m; });
    const joints = [0, 1].map(() => { const m = mesh(new THREE.SphereGeometry(0.0055, 8, 6), legM); body.add(m); solids.push(m); return m; });
    return { hip, side, k, segs, joints }; }));
  // wings: veined membrane, folded back at rest
  const veins = dataTex(128, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const u = x / 128, v = y / 64;
    const vein = Math.abs(((u * 4.0 + v * 0.8) % 1) - 0.5) < 0.025 || Math.abs(v - 0.5 - 0.15 * Math.sin(u * 3)) < 0.02 || Math.abs(((u * 2.2 - v * 1.2) % 1) - 0.5) < 0.02;
    const c = vein ? [70, 50, 30, 230] : [205, 195, 170, 70]; d.set(c, (y * 128 + x) * 4); } });
  const wingM = new THREE.MeshPhysicalMaterial({ map: veins, transparent: true, roughness: 0.2, iridescence: 1, iridescenceIOR: 1.5, side: THREE.DoubleSide, depthWrite: false, color: "#d8cfb8" });
  const wingGeo = (len: number, wid: number) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(wid * 0.9, len * 0.15, wid * 1.0, len * 0.75, wid * 0.25, len); sh.bezierCurveTo(-wid * 0.2, len * 0.95, -wid * 0.35, len * 0.4, 0, 0);
    const g = new THREE.ShapeGeometry(sh, 16); const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / len, p.getX(i) / wid * 0.5 + 0.5); g.rotateX(-Math.PI / 2); return g; };
  const fore = wingGeo(0.16, 0.05), hind = wingGeo(0.1, 0.034);
  const wings: THREE.Group[] = [], blur: THREE.Mesh[] = [];
  [-1, 1].forEach((s) => { [fore, hind].forEach((g, j) => { const flap = new THREE.Group(); flap.position.set(0.028 * s, 0.148, 0.045 - j * 0.02); body.add(flap);
    const yaw = new THREE.Group(); flap.add(yaw); const w = new THREE.Mesh(g, wingM); if (s < 0) w.scale.x = -1; yaw.add(w); flap.userData = { s, j, yaw }; wings.push(flap); });
    const bg = new THREE.CircleGeometry(0.17, 24, s > 0 ? -0.9 : Math.PI - 0.9, 1.8); const b = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: "#e8f0ff", transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    b.position.set(0.02 * s, 0.148, 0.035); b.castShadow = false; body.add(b); blur.push(b); });
  const ghostMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#5ff2ff").multiplyScalar(0.55), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, fog: false });
  const orig = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>(); solids.forEach((m) => orig.set(m, m.material));
  const r = rand(seed);
  const ph0 = r() * 10;
  const _h = V(0, 0, 0), _a = V(0, 0, 0), _k = V(0, 0, 0), _t = V(0, 0, 0);
  const set = (o: BeePose) => {
    const f = o.f, walk = o.walk ?? 0, fly = o.fly ?? 0, ghost = o.ghost ?? 0;
    const cyc = f * 0.62 + ph0, bob = Math.abs(Math.sin(cyc)) * 0.004 * walk + fly * (0.01 * Math.sin(f * 0.4 + ph0));
    body.position.y = bob + fly * 0.0; body.rotation.x = -(o.pitch ?? 0) - fly * 0.18;
    head.rotation.y = o.headYaw ?? 0; head.position.set(0, 0, 0);
    // antennae twitch (more when feeling something)
    const fe = o.feelers ?? 0.5;
    antennae.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(-0.2 + 0.25 * Math.sin(f * 0.21 + i * 1.7 + ph0) * fe, 0.15 * s * Math.sin(f * 0.13 + i + ph0), 0); (a.userData.fl as THREE.Group).rotation.x = 0.35 * Math.sin(f * 0.17 + i * 2.2 + ph0) * fe; });
    tongue.scale.set(1, Math.max(0.001, 0.075 * (o.tongue ?? 0)), 1); tongue.visible = (o.tongue ?? 0) > 0.02; tongue.quaternion.setFromUnitVectors(UP, V(0, -0.75, 0.66).normalize());
    // legs: tripod gait when walking, dangling when flying
    body.updateMatrix();
    for (const L of legs) {
      const lead = (L.k + (L.side > 0 ? 1 : 0)) % 2, phase = cyc + lead * Math.PI, stride = 0.028 * walk;
      const rest = [V(0.085, 0, 0.16), V(0.12, 0, 0.035), V(0.1, 0, -0.1)][L.k].clone(); rest.x *= L.side;
      const sw = Math.sin(phase), lift = Math.max(0, Math.cos(phase)) * 0.025 * walk;
      _t.set(rest.x, lift, rest.z + sw * stride);
      if (fly > 0) _t.lerp(V(rest.x * 0.7, 0.01 - 0.01 * L.k, rest.z * 0.6 - 0.03), fly);
      _t.y -= bob; _t.applyAxisAngle(V(1, 0, 0), (o.pitch ?? 0) + fly * 0.18);
      _h.copy(L.hip);
      const toe = _t.clone(), ank = toe.clone().add(V(-0.022 * L.side * 0.4, 0.012, L.k === 0 ? -0.02 : L.k === 2 ? 0.02 : 0));
      const a = L.k === 2 ? 0.075 : 0.065, b = L.k === 2 ? 0.085 : 0.07;
      _a.subVectors(ank, _h); let d = _a.length(); if (d > a + b - 1e-3) { _a.multiplyScalar((a + b - 1e-3) / d); d = a + b - 1e-3; ank.copy(_h).add(_a); }
      const x = (a * a - b * b + d * d) / (2 * d), y = Math.sqrt(Math.max(0, a * a - x * x));
      const dir = _a.clone().normalize(), bend = V(L.side * 0.8, 1, 0).normalize(); bend.addScaledVector(dir, -bend.dot(dir)).normalize();
      _k.copy(_h).addScaledVector(dir, x).addScaledVector(bend, y);
      between(L.segs[0], _h, _k); between(L.segs[1], _k, ank); between(L.segs[2], ank, toe);
      if (L.k === 2) L.segs[1].scale.set(1.6, L.segs[1].scale.y, 0.7);
      L.joints[0].position.copy(_k); L.joints[1].position.copy(ank);
    }
    // wings: folded back at rest; beating (aliased on purpose: a buzz) with a stroke blur in flight
    for (const w of wings) { const { s, j, yaw } = w.userData as { s: number; j: number; yaw: THREE.Group };
      const restYaw = -s * (0.2 + 0.05 * j) + Math.PI, flyYaw = -s * (Math.PI / 2 - 0.1) + Math.PI;
      yaw.rotation.y = restYaw + (flyYaw - restYaw) * fly; w.rotation.z = fly * s * (0.15 + 0.85 * Math.sin(f * 2.7 + j * 0.4 + ph0)); w.rotation.x = 0.06 * (1 - fly); }
    blur.forEach((b) => { b.visible = fly > 0.3; (b.material as THREE.MeshBasicMaterial).opacity = 0.16 * fly; });
    // ghost (hologram silhouette)
    for (const m of solids) m.material = ghost > 0.5 ? ghostMat : orig.get(m)!;
    for (const s of shells) s.visible = ghost <= 0.5;
    wings.forEach((w) => (w.visible = ghost <= 0.5 || true));
    root.traverse((c) => { if ((c as THREE.Mesh).isMesh && c !== root) (c as THREE.Mesh).castShadow = ghost <= 0.5 && !shells.includes(c as THREE.Mesh) && !blur.includes(c as THREE.Mesh) && (c as THREE.Mesh).material !== wingM; });
  };
  root.traverse((c) => { if ((c as THREE.Mesh).isMesh && (c as THREE.Mesh).material === wingM) (c as THREE.Mesh).castShadow = false; });
  set({ f: 0 });
  return { root, body, head, wings, blur, tongue, legs, antennae, shells, solids, ghostMat, set };
};

// ---------------------------------------------------------------- the PUZZLE BOX (simplified; research-inspired)
export const BOX = { R: 0.8, H: 0.1, LID: 0.025, RED: -0.15, OPEN: 1.1, HOLE_R: 0.12, HOLE_AT: 0.48, BLUE_PIN: [1.14, 0.42] as [number, number], BAR: 0.34, MARK: [1.08, 0.8] as [number, number] };
BOX.RED = -0.15;
export const TARGET_A = BOX.RED + BOX.OPEN + 0.0 - 0.3;                          // the target's angle (0.65): reached by the hole when the lid has turned
export const HOLE_A0 = TARGET_A - BOX.OPEN;                                       // the hole's angle on the closed lid
/** box-local point at polar (angle a, radius r): x = r cos a, z = -r sin a (angles counter-clockwise seen from above) */
export const polar = (a: number, r: number, y = 0) => V(r * Math.cos(a), y, -r * Math.sin(a));
export const tangent = (a: number) => V(-Math.sin(a), 0, -Math.cos(a));
export type Box = { root: THREE.Group; lid: THREE.Group; red: THREE.Mesh; blue: THREE.Group; target: THREE.Mesh; drop: THREE.Mesh; marker: THREE.Group; markerDrop: THREE.Mesh; markerRing: THREE.Mesh; glow: THREE.Mesh;
  set: (o: { lid?: number; blue?: number; marker?: number; ring?: number; drop?: number; redNudge?: number }) => void };
const buildBox = (): Box => {
  const root = new THREE.Group(), R = BOX.R, H = BOX.H;
  const prof = [V(0, 0, 0), V(R - 0.02, 0, 0), V(R, 0.01, 0), V(R + 0.008, 0.05, 0), V(R, H - 0.008, 0), V(R - 0.015, H, 0), V(0, H, 0)].map((p) => new THREE.Vector2(p.x, p.y));
  const base = mesh(new THREE.LatheGeometry(prof, 96), pbr("#f7ecd6", 0.42, 0, { clearcoat: 0.6, clearcoatRoughness: 0.3 })); root.add(base);
  const track = new THREE.Mesh(new THREE.RingGeometry(BOX.HOLE_AT - 0.13, BOX.HOLE_AT + 0.13, 96), pbr("#e6d6b8", 0.6)); track.rotation.x = -Math.PI / 2; track.position.y = H + 0.0008; track.receiveShadow = true; root.add(track);
  // the yellow target well with its drop of sugar solution
  const tp = polar(TARGET_A, BOX.HOLE_AT, H + 0.002);
  const target = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.006, 40), pbr("#ffc61a", 0.35, 0, { emissive: new THREE.Color("#ffb000"), emissiveIntensity: 0.25, clearcoat: 0.6 })); target.position.copy(tp); root.add(target);
  const rim = mesh(new THREE.TorusGeometry(0.1, 0.008, 8, 48), pbr("#e8a400", 0.3)); rim.rotation.x = Math.PI / 2; rim.position.copy(tp).add(V(0, 0.003, 0)); root.add(rim);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.045, 32, 16, 0, TAU, 0, Math.PI / 2), dropMat()); drop.scale.set(1, 0.55, 1); drop.position.copy(tp).add(V(0, 0.003, 0)); drop.renderOrder = 4; root.add(drop);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), add("#ffc040", 0.8, 0.0)); glow.rotation.x = -Math.PI / 2; glow.position.copy(tp).add(V(0, 0.004, 0)); root.add(glow);
  // the clear lid with one hole, a pivot cap and a faint cyan edge; the red tab rides on it
  const lid = new THREE.Group(); lid.position.y = H; root.add(lid);
  const sh = new THREE.Shape(); sh.absarc(0, 0, R, 0, TAU, false); const hole = new THREE.Path(); const hc = polar(HOLE_A0, BOX.HOLE_AT); hole.absarc(hc.x, -hc.z, BOX.HOLE_R, 0, TAU, true); sh.holes.push(hole);
  const lg = new THREE.ExtrudeGeometry(sh, { depth: BOX.LID, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 96 }); lg.rotateX(-Math.PI / 2);
  const lidMesh = new THREE.Mesh(lg, pbr("#e6fbff", 0.04, 0, { transparent: true, opacity: 0.32, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, envMapIntensity: 1.6 })); lidMesh.renderOrder = 3; lidMesh.receiveShadow = true; lid.add(lidMesh);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(R, 0.006, 6, 128), emissiveGlow("#9ffcff", 0.9)); edge.rotation.x = Math.PI / 2; edge.position.y = BOX.LID; lid.add(edge);
  const holeRing = new THREE.Mesh(new THREE.TorusGeometry(BOX.HOLE_R, 0.006, 6, 48), emissiveGlow("#9ffcff", 0.9)); holeRing.rotation.x = Math.PI / 2; holeRing.position.copy(hc).setY(BOX.LID); lid.add(holeRing);
  const cap = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 32), pbr("#c8d0d8", 0.25, 0.85)); cap.position.y = BOX.LID + 0.02; lid.add(cap);
  const red = mesh(new RoundedBoxGeometry(0.2, 0.1, 0.07, 3, 0.02), pbr("#e2323a", 0.35, 0, { clearcoat: 0.8, clearcoatRoughness: 0.2 }));
  const rp = polar(BOX.RED, 0.88); red.position.set(rp.x, -0.02, rp.z); red.rotation.y = BOX.RED; lid.add(red);
  // the blue lever: a bar on a pin outside the rim, lying across the red tab's path
  const pin = polar(BOX.BLUE_PIN[1], BOX.BLUE_PIN[0]);
  const post = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.13, 20), pbr("#b8c2cc", 0.3, 0.8)); post.position.copy(pin).setY(0.065); root.add(post);
  const blue = new THREE.Group(); blue.position.copy(pin).setY(0.075); root.add(blue);
  const bar = mesh(new RoundedBoxGeometry(BOX.BAR, 0.09, 0.06, 3, 0.02), pbr("#2f6ee8", 0.35, 0, { clearcoat: 0.8, clearcoatRoughness: 0.2 })); bar.position.x = -BOX.BAR / 2 + 0.02; blue.add(bar);
  // the temporary reward marker (training stage 1) and its empty outline (later)
  const marker = new THREE.Group(); marker.position.copy(polar(BOX.MARK[1], BOX.MARK[0])); root.add(marker);
  const md = mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.006, 32), pbr("#ffd84a", 0.35, 0, { emissive: new THREE.Color("#ffb000"), emissiveIntensity: 0.3 })); md.position.y = 0.003; marker.add(md);
  const markerDrop = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 12, 0, TAU, 0, Math.PI / 2), dropMat()); markerDrop.scale.set(1, 0.55, 1); markerDrop.position.y = 0.006; markerDrop.renderOrder = 4; marker.add(markerDrop);
  const markerRing = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.072, 40), new THREE.MeshBasicMaterial({ color: "#9aa6b2", transparent: true, opacity: 0.9, depthWrite: false })); markerRing.rotation.x = -Math.PI / 2; markerRing.position.copy(marker.position).setY(0.004); root.add(markerRing);
  return { root, lid, red, blue, target, drop, marker, markerDrop, markerRing, glow, set: (o) => {
    lid.rotation.y = (o.lid ?? 0) * BOX.OPEN + (o.redNudge ?? 0);
    blue.rotation.y = BOX.BLUE_PIN[1] - (o.blue ?? 0) * (Math.PI / 2);
    const mk = o.marker ?? 0; marker.visible = mk > 0.01; marker.scale.setScalar(0.001 + 0.999 * mk);
    markerRing.visible = (o.ring ?? 0) > 0.01; (markerRing.material as THREE.MeshBasicMaterial).opacity = 0.9 * (o.ring ?? 0);
    const dk = o.drop ?? 1; drop.visible = dk > 0.01; drop.scale.set(dk, 0.55 * dk, dk);
    (glow.material as THREE.MeshBasicMaterial).opacity = 0.5 * clamp(((o.lid ?? 0) - 0.85) / 0.15) * dk;
  } };
};
/** where the bee stands to push the blue bar (box-local), for a swing s (0..1): the contact point and the push direction */
export const blueContact = (s: number, along = 0.24) => { const th = BOX.BLUE_PIN[1] - s * (Math.PI / 2), pin = polar(BOX.BLUE_PIN[1], BOX.BLUE_PIN[0]);
  const p = pin.clone().add(V(-Math.cos(th), 0, Math.sin(th)).multiplyScalar(along)); const dir = V(-Math.sin(th), 0, -Math.cos(th)); return { p, dir }; };
/** the red tab's back face (box-local), for a lid turn k (0..1) */
export const redContact = (k: number, r = 0.9) => { const a = BOX.RED + k * BOX.OPEN - 0.045 / r; return { p: polar(a, r), dir: tangent(a), a }; };

// ---------------------------------------------------------------- the LAB
export const ARENA = 1.9, WIN = { x0: -3.6, x1: -0.4, y0: 0.7, y1: 3.4, z: -4.6 };
export type Lab = { root: THREE.Group; beam: THREE.Mesh; beamU: { uK: { value: number } }; motes: THREE.Points; moteU: { uT: { value: number }; uK: { value: number }; uDir: { value: THREE.Vector3 } }; front: THREE.Mesh; leds: THREE.Mesh[];
  set: (f: number, sun: THREE.Vector3, beamK: number) => void };
const tree = () => { const parts: THREE.BufferGeometry[] = [];
  const col = (g: THREE.BufferGeometry, c: THREE.Color, k: number) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const cc = c.clone().offsetHSL(0, 0, k * (g.attributes.position.getY(i) - 1.2)); a.set([cc.r, cc.g, cc.b], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
  const t = new THREE.CylinderGeometry(0.08, 0.12, 1.2, 8); t.translate(0, 0.6, 0); parts.push(col(t, new THREE.Color("#5a4030"), 0));
  [[0, 1.7, 0, 0.75], [0.35, 1.45, 0.2, 0.55], [-0.35, 1.5, -0.15, 0.55], [0.05, 2.1, -0.1, 0.5]].forEach(([x, y, z, r]) => { const s = new THREE.IcosahedronGeometry(r, 2); s.translate(x, y, z); parts.push(col(s, new THREE.Color("#3f8a3c"), 0.12)); });
  return mergeGeometries(parts.map((g) => { g.deleteAttribute("uv"); g.deleteAttribute("normal"); const gg = g.index ? g.toNonIndexed() : g; gg.computeVertexNormals(); return gg; }))!; };
const leafGeo = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.06, 0.08, 0, 0.2); s.quadraticCurveTo(-0.06, 0.08, 0, 0); const g = new THREE.ShapeGeometry(s, 6); g.rotateX(-0.6); return g; };
const buildLab = (dot: THREE.Texture): Lab => {
  const root = new THREE.Group(), r = rand(5454);
  // the bench
  const top = mesh(new RoundedBoxGeometry(12, 0.12, 7.5, 3, 0.03), pbr("#c99a62", 0.45, 0, { clearcoat: 0.5, clearcoatRoughness: 0.25 })); top.position.set(0, -0.06, -0.8); root.add(top);
  const cab = mesh(new THREE.BoxGeometry(12, 1.6, 7), pbr("#3d4a5a", 0.6, 0.1)); cab.position.set(0, -0.92, -0.9); root.add(cab);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(12, 0.025, 0.02), emissiveGlow("#43f0d0", 2.2)); strip.position.set(0, -0.1, 2.96); root.add(strip);
  const room = mesh(new THREE.PlaneGeometry(40, 30), pbr("#2a3646", 0.9)); room.rotation.x = -Math.PI / 2; room.position.y = -1.72; root.add(room);
  // the arena: floor, acrylic walls, aluminium edges, teal LED strips on the top rails
  const floorT = dataTex(256, 256, (d) => { const n = noise3(77); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = 150 + 26 * (n(x * 0.05, y * 0.05, 0.5, 3) - 0.5) + ((x % 64 === 0 || y % 64 === 0) ? -16 : 0); d.set([v - 40, v + 18, v + 2, 255], (y * 256 + x) * 4); } });
  floorT.repeat.set(2, 2);
  const floor = mesh(new THREE.BoxGeometry(ARENA * 2, 0.02, ARENA * 2), pbr("#ffffff", 0.75, 0, { map: floorT })); floor.position.y = -0.01; root.add(floor);
  const acryl = pbr("#eafcff", 0.03, 0, { transparent: true, opacity: 0.08, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
  const WH = 1.0, walls: THREE.Mesh[] = [];
  for (const [x, z, ry] of [[0, -ARENA, 0], [0, ARENA, 0], [-ARENA, 0, Math.PI / 2], [ARENA, 0, Math.PI / 2]] as [number, number, number][]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(ARENA * 2, WH), acryl); w.position.set(x, WH / 2, z); w.rotation.y = ry; w.castShadow = false; w.renderOrder = 2; root.add(w); walls.push(w); }
  const al = pbr("#c9d1d9", 0.28, 0.9), leds: THREE.Mesh[] = [];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = mesh(new THREE.BoxGeometry(0.045, WH, 0.045), al); p.position.set(x * ARENA, WH / 2, z * ARENA); root.add(p); }
  for (const [x, z, ry] of [[0, -ARENA, 0], [0, ARENA, 0], [-ARENA, 0, Math.PI / 2], [ARENA, 0, Math.PI / 2]] as [number, number, number][]) for (const y of [0.02, WH]) {
    const b = mesh(new THREE.BoxGeometry(ARENA * 2 + 0.05, 0.04, 0.045), al); b.position.set(x, y, z); b.rotation.y = ry; root.add(b);
    if (y > 0.5) { const l = new THREE.Mesh(new THREE.BoxGeometry(ARENA * 2, 0.012, 0.02), emissiveGlow("#43f0d0", 2.4)); l.position.set(x, y + 0.026, z); l.rotation.y = ry; root.add(l); leds.push(l); } }
  // the clear tube to the nest box (bees come from the colony)
  const tc = new THREE.CatmullRomCurve3([V(-ARENA + 0.02, 0.09, -1.1), V(-ARENA - 0.5, 0.12, -1.3), V(-ARENA - 1.0, 0.25, -2.0), V(-ARENA - 1.5, 0.3, -2.6)]);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(tc, 60, 0.08, 20, false), pbr("#eafcff", 0.05, 0, { transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); tube.renderOrder = 2; root.add(tube);
  const nestT = dataTex(128, 128, (d) => { const n = noise3(91); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const g = 0.5 + 0.5 * Math.sin(x * 0.35 + 6 * n(x * 0.02, y * 0.08, 0.3, 3)); const c = [150 + 50 * g, 105 + 35 * g, 62 + 22 * g]; d.set([...c, 255], (y * 128 + x) * 4); } });
  const nest = mesh(new RoundedBoxGeometry(1.2, 0.8, 0.9, 3, 0.04), pbr("#ffffff", 0.7, 0, { map: nestT })); nest.position.set(-ARENA - 2.0, 0.4, -3.0); root.add(nest);
  // the back wall with a window; the glass; outside: ground, trees, hedges
  const wallS = new THREE.Shape(); wallS.moveTo(-14, -1.8); wallS.lineTo(14, -1.8); wallS.lineTo(14, 9); wallS.lineTo(-14, 9); wallS.lineTo(-14, -1.8);
  const hp = new THREE.Path(); hp.moveTo(WIN.x0, WIN.y0); hp.lineTo(WIN.x0, WIN.y1); hp.lineTo(WIN.x1, WIN.y1); hp.lineTo(WIN.x1, WIN.y0); hp.lineTo(WIN.x0, WIN.y0); wallS.holes.push(hp);
  const wallT = dataTex(256, 256, (d) => { const n = noise3(33); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = n(x * 0.04, y * 0.04, 0.1, 4); const c = [196 + 18 * v, 222 + 14 * v, 214 + 14 * v]; d.set([...c, 255], (y * 256 + x) * 4); } });
  wallT.repeat.set(0.15, 0.15);
  const wall = mesh(new THREE.ExtrudeGeometry(wallS, { depth: 0.25, bevelEnabled: false }), pbr("#ffffff", 0.85, 0, { map: wallT })); wall.position.z = WIN.z - 0.25; root.add(wall);
  const fr = pbr("#f4f6f8", 0.3, 0.2);
  const bar = (w: number, h: number, x: number, y: number) => { const b = mesh(new THREE.BoxGeometry(w, h, 0.14), fr); b.position.set(x, y, WIN.z + 0.02); root.add(b); };
  const cx = (WIN.x0 + WIN.x1) / 2, cy = (WIN.y0 + WIN.y1) / 2, ww = WIN.x1 - WIN.x0, wh = WIN.y1 - WIN.y0;
  bar(ww + 0.16, 0.08, cx, WIN.y0); bar(ww + 0.16, 0.08, cx, WIN.y1); bar(0.08, wh, WIN.x0, cy); bar(0.08, wh, WIN.x1, cy); bar(0.05, wh, cx, cy); bar(ww, 0.05, cx, cy + 0.3);
  const sill = mesh(new RoundedBoxGeometry(ww + 0.4, 0.06, 0.35, 2, 0.02), fr); sill.position.set(cx, WIN.y0 - 0.03, WIN.z + 0.12); root.add(sill);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), pbr("#dff6ff", 0.02, 0, { transparent: true, opacity: 0.06, depthWrite: false })); glass.position.set(cx, cy, WIN.z - 0.1); glass.castShadow = false; root.add(glass);
  const outG = mesh(new THREE.PlaneGeometry(200, 120, 80, 50), new THREE.MeshStandardMaterial({ color: "#5f9a48", roughness: 0.95 })); outG.rotation.x = -Math.PI / 2; outG.position.set(0, -1.6, -65); root.add(outG);
  const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); sway(tm, 0.02, "beeTree");
  const NT = 140, trees = new THREE.InstancedMesh(tree(), tm, NT), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1), tcol = new THREE.Color();
  for (let i = 0; i < NT; i++) { const x = (r() - 0.5) * 70, z = -9 - r() * 40, k = 1.4 + 1.6 * r(); q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); s.set(k, k * (0.85 + 0.4 * r()), k); m4.compose(V(x, -1.6, z), q, s); trees.setMatrixAt(i, m4); trees.setColorAt(i, tcol.setHSL(0, 0, 0.8 + 0.35 * r())); }
  trees.castShadow = false; root.add(trees);
  // potted plants on the bench (instanced leaves, swaying) and lavender spikes
  const lm = new THREE.MeshStandardMaterial({ color: "#4f9e4a", roughness: 0.7, side: THREE.DoubleSide }); sway(lm, 0.9, "beeLeaf");
  const pots = [V(3.4, 0, -3.2), V(4.3, 0, -2.6), V(-4.6, 0, 0.6)], NL = 90 * pots.length, leaves = new THREE.InstancedMesh(leafGeo(), lm, NL);
  pots.forEach((p, pi) => { const pot = mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.5, 32), pbr(["#d9734a", "#e8e0d2", "#5aa6a0"][pi], 0.55)); pot.position.copy(p).setY(0.25); root.add(pot);
    const soil = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24), pbr("#3a2a20", 0.95)); soil.position.copy(p).setY(0.49); root.add(soil);
    for (let i = 0; i < 90; i++) { const a = r() * TAU, h = 0.5 + r() * 0.55, rr = 0.05 + 0.22 * r(); q.setFromEuler(new THREE.Euler(-0.2 + r() * 0.5, a, (r() - 0.5) * 0.6)); const k = 0.9 + 0.8 * r(); s.set(k, k, k);
      m4.compose(V(p.x + Math.cos(a) * rr * 0.6, h, p.z + Math.sin(a) * rr * 0.6), q, s); leaves.setMatrixAt(pi * 90 + i, m4); leaves.setColorAt(pi * 90 + i, tcol.setHSL(0.28 + 0.06 * r(), 0.5, 0.32 + 0.16 * r())); } });
  root.add(leaves);
  const lav = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.025, 0.16, 4, 8), new THREE.MeshStandardMaterial({ color: "#9b7ad8", roughness: 0.7 }), 24);
  for (let i = 0; i < 24; i++) { const p = pots[0], a = r() * TAU; m4.compose(V(p.x + Math.cos(a) * 0.15, 1.05 + r() * 0.25, p.z + Math.sin(a) * 0.15), q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4)), V(1, 1, 1)); lav.setMatrixAt(i, m4); }
  root.add(lav);
  // the light shaft through the window, and dust motes that shine only inside it
  const beamU = { uK: { value: 1 } };
  const bg = new THREE.BoxGeometry(1, 1, 1, 1, 1, 12); bg.translate(0.5, 0.5, 0.5);
  const beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uK; varying vec3 vL; void main() { float e = smoothstep(0.0, 0.18, vL.x) * smoothstep(1.0, 0.82, vL.x) * smoothstep(0.0, 0.18, vL.y) * smoothstep(1.0, 0.82, vL.y);
      float a = uK * e * (1.0 - smoothstep(0.2, 1.0, vL.z)) * 0.09; gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * a, a); }` }));
  beam.matrixAutoUpdate = false; beam.castShadow = false; beam.frustumCulled = false; root.add(beam);
  const NM = 1400, mp = new Float32Array(NM * 3), ms = new Float32Array(NM);
  for (let i = 0; i < NM; i++) { mp.set([WIN.x0 + r() * 7, r() * 3.4, WIN.z + r() * 7], i * 3); ms[i] = 0.5 + r(); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3)); mg.setAttribute("aS", new THREE.BufferAttribute(ms, 1));
  const moteU = { uT: { value: 0 }, uK: { value: 1 }, uDir: { value: V(0, -1, 0) }, uMap: { value: dot }, uWin: { value: new THREE.Vector4(WIN.x0, WIN.x1, WIN.y0, WIN.y1) } };
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({ uniforms: moteU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aS; uniform float uT; uniform vec3 uDir; uniform vec4 uWin; varying float vK;
      void main() { vec3 p = position + vec3(sin(uT * 0.3 + aS * 9.0) * 0.12, sin(uT * 0.21 + aS * 5.0) * 0.1 - mod(uT * 0.04 * aS, 1.0) * 0.2, cos(uT * 0.25 + aS * 7.0) * 0.12);
        float t = (${WIN.z.toFixed(2)} - p.z) / uDir.z; vec3 w = p + uDir * t; float inside = step(uWin.x, w.x) * step(w.x, uWin.y) * step(uWin.z, w.y) * step(w.y, uWin.w) * step(t, 0.0);
        vK = inside * (0.5 + 0.5 * sin(uT * 2.0 + aS * 30.0)); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = aS * 26.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uK; varying float vK; void main() { float a = texture2D(uMap, gl_PointCoord).a * vK * uK; gl_FragColor = vec4(vec3(1.0, 0.9, 0.7) * a * 1.6, a); }` }));
  motes.frustumCulled = false; root.add(motes);
  return { root, beam, beamU, motes, moteU, front: walls[1], leds, set: (f, sun, beamK) => {
    const d = sun.clone().negate().normalize(), L = 9;
    const m = new THREE.Matrix4().makeBasis(V(WIN.x1 - WIN.x0, 0, 0), V(0, WIN.y1 - WIN.y0, 0), d.clone().multiplyScalar(L)); m.setPosition(WIN.x0, WIN.y0, WIN.z); beam.matrix.copy(m);
    beamU.uK.value = beamK; moteU.uT.value = f / 30; moteU.uDir.value.copy(d); moteU.uK.value = beamK; } };
};

// ---------------------------------------------------------------- the STUDIO (graphics and the comparison)
export type Studio = { root: THREE.Group; rings: THREE.Mesh[]; peds: THREE.Group[]; set: (o: { gold?: number; grey?: number; peds?: number }) => void };
const buildStudio = (): Studio => {
  const root = new THREE.Group();
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 8, 64, 1, true, Math.PI * 0.6, Math.PI * 0.8), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false,
    vertexShader: `varying float vY; void main() { vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying float vY; void main() { float t = clamp((vY + 4.0) / 8.0, 0.0, 1.0); gl_FragColor = vec4(mix(vec3(0.02, 0.09, 0.1), vec3(0.01, 0.03, 0.07), t), 1.0); }` }));
  cyc.position.y = 3.9; root.add(cyc);
  const fl = mesh(new THREE.CircleGeometry(9, 96), pbr("#0d2a30", 0.35, 0.2, { clearcoat: 0.8, clearcoatRoughness: 0.2 })); fl.rotation.x = -Math.PI / 2; root.add(fl);
  const grid = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.63, 96), emissiveGlow("#43f0d0", 1.4)); grid.rotation.x = -Math.PI / 2; grid.position.y = 0.004; root.add(grid);
  const rings = [-1, 0, 1].map((i) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.28, 64), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(i * 0.62, 0.006, 0); root.add(m); return m; });
  const peds = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.88, 0, 0); root.add(g);
    g.add(mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.5, 64), pbr("#e9eef2", 0.35, 0, { clearcoat: 0.6 }))); g.children[0].position.y = 0.25;
    const rr = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.012, 8, 96), emissiveGlow(s < 0 ? "#9aa6b2" : "#ffc040", 2.2)); rr.rotation.x = Math.PI / 2; rr.position.y = 0.5; g.add(rr); return g; });
  return { root, rings, peds, set: (o) => {
    rings.forEach((m, i) => { const gold = i === 1; (m.material as THREE.MeshBasicMaterial).color.set(gold ? "#ffc040" : "#7f8c99").multiplyScalar(gold ? 2.4 : 1.2); (m.material as THREE.MeshBasicMaterial).opacity = gold ? (o.gold ?? 0) : (o.grey ?? 0); m.visible = (gold ? (o.gold ?? 0) : (o.grey ?? 0)) > 0.01; });
    peds.forEach((p) => (p.visible = (o.peds ?? 0) > 0.5)); grid.visible = (o.peds ?? 0) <= 0.5; } };
};

// ---------------------------------------------------------------- the GARDEN
const GN = noise3(808), GM = noise3(809);
export const POND = { c: V(-2.2, 0, 1.6), r: 2.2, y: -0.12 };
export const gardenH = (x: number, z: number) => { const n = GN(x * 0.12 + 3, 1.1, z * 0.12 + 3, 4), m = GM(x * 0.6, 2.4, z * 0.6, 3); let h = 1.2 * (n - 0.5) + 0.12 * (m - 0.5) + 0.02 * Math.max(0, -z - 4);
  const pd = Math.hypot(x - POND.c.x, z - POND.c.z) / POND.r; h = h * sstep(0.85, 1.4, pd) + (1 - sstep(0.85, 1.4, pd)) * (-0.32 + 0.2 * pd * pd);
  return h; };
export type Flower = { root: THREE.Group; head: THREE.Group; top: THREE.Vector3 };
const buildFlower = (petal: string, h: number, seed: number): Flower => {
  const root = new THREE.Group(), r = rand(seed);
  const stemC = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.03, h * 0.35, 0.01), V(-0.02, h * 0.7, 0.0), V(0, h, 0)]);
  root.add(mesh(new THREE.TubeGeometry(stemC, 24, 0.012, 8), pbr("#3f8a3a", 0.6)));
  for (const [y, a] of [[0.3, 0.6], [0.55, 2.7]]) { const lf = mesh(leafGeo(), pbr("#4c9a44", 0.6, 0, { side: THREE.DoubleSide })); lf.scale.setScalar(1.5); lf.position.set(0, h * y, 0); lf.rotation.y = a; root.add(lf); }
  const head = new THREE.Group(); head.position.set(0, h, 0); head.rotation.set(-0.35, 0, 0); root.add(head);
  const pm = pbr(petal, 0.5, 0, { side: THREE.DoubleSide, sheen: 0.8, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.5 });
  for (let i = 0; i < 8; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.07, 0.05, 0.08, 0.2, 0.025, 0.24); s.lineTo(0, 0.225); s.lineTo(-0.025, 0.24); s.bezierCurveTo(-0.08, 0.2, -0.07, 0.05, 0, 0);
    const g = new THREE.ShapeGeometry(s, 8); const p = g.attributes.position as THREE.BufferAttribute; for (let k = 0; k < p.count; k++) { const yy = p.getY(k); p.setZ(k, 0.25 * yy * yy - 0.02 * Math.cos(p.getX(k) * 30)); } g.computeVertexNormals(); g.rotateX(-Math.PI / 2 + 0.25);
    const m = mesh(g, pm); m.rotation.y = (i / 8) * TAU + r() * 0.1; m.position.y = 0.004; head.add(m); }
  const discG = new THREE.SphereGeometry(0.06, 24, 12, 0, TAU, 0, Math.PI / 2); const dp = discG.attributes.position as THREE.BufferAttribute; const dn = noise3(seed);
  for (let i = 0; i < dp.count; i++) { const v = V(dp.getX(i), dp.getY(i), dp.getZ(i)); v.multiplyScalar(1 + 0.12 * (dn(v.x * 90, v.y * 90, v.z * 90, 2) - 0.5)); dp.setXYZ(i, v.x, v.y * 0.45, v.z); } discG.computeVertexNormals();
  head.add(mesh(discG, pbr("#f2b20c", 0.7, 0, { emissive: new THREE.Color("#ff9a00"), emissiveIntensity: 0.12 })));
  return { root, head, top: V(0, h + 0.03, 0) };
};
export type Garden = { root: THREE.Group; flowers: Flower[]; deck: THREE.Group; deckY: number; pollen: THREE.Points; pollenU: { uT: { value: number } }; pads: THREE.InstancedMesh };
const buildGarden = (dot: THREE.Texture): Garden => {
  const root = new THREE.Group(), r = rand(909), S = 60, SEG = 220;
  const g = new THREE.PlaneGeometry(S, S, SEG, SEG); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), G1 = new THREE.Color("#4f8f3a"), G2 = new THREE.Color("#7aae46"), MUD = new THREE.Color("#5a4a34");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = gardenH(x, z); p.setY(i, y); const n = GM(x * 0.3, 5.5, z * 0.3, 3);
    c.copy(G1).lerp(G2, n); const pd = Math.hypot(x - POND.c.x, z - POND.c.z) / POND.r; if (pd < 1.25) c.lerp(MUD, sstep(1.25, 1.0, pd) * 0.8); col.set([c.r, c.g, c.b], i * 3); }
  g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  root.add(mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
  const water = new THREE.Mesh(new THREE.CircleGeometry(POND.r * 1.02, 96), pondMat()); water.rotation.x = -Math.PI / 2; water.position.set(POND.c.x, POND.y, POND.c.z); water.renderOrder = 2;
  water.geometry.rotateX(0); root.add(water);
  // the pond shader reads local xz: rebuild the circle in xz so position.xz is the pond's local plane
  const wg = new THREE.CircleGeometry(POND.r * 1.02, 96); wg.rotateX(-Math.PI / 2); water.geometry = wg; water.rotation.set(0, 0, 0);
  const padS = new THREE.Shape(); padS.moveTo(0, 0); padS.absarc(0, 0, 0.16, 0.25, TAU - 0.05, false); padS.lineTo(0, 0); const padG = new THREE.ShapeGeometry(padS, 20); padG.rotateX(-Math.PI / 2);
  const pads = new THREE.InstancedMesh(padG, pbr("#3f8f3e", 0.45, 0, { side: THREE.DoubleSide, clearcoat: 0.5 }), 9); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1);
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 0.5 + 1.3 * r(), k = 0.8 + 0.8 * r(); m4.compose(V(POND.c.x + Math.cos(a) * d, POND.y + 0.006, POND.c.z + Math.sin(a) * d), q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)), s.set(k, 1, k)); pads.setMatrixAt(i, m4); }
  pads.castShadow = false; root.add(pads);
  // grass, clover and daisies (instanced; the heads share the stems' sway)
  const blade = new THREE.PlaneGeometry(0.025, 0.28, 1, 3); blade.translate(0, 0.14, 0); const tuft = mergeGeometries([0, 1, 2, 3, 4].map((i) => { const b = blade.clone(); b.rotateZ((i - 2) * 0.22); b.rotateY(i * 1.3); return b; }))!;
  const gm = new THREE.MeshStandardMaterial({ color: "#6fae4a", roughness: 0.8, side: THREE.DoubleSide }); sway(gm, 1.4, "beeGrass");
  const NG = 9000, grass = new THREE.InstancedMesh(tuft, gm, NG), tc = new THREE.Color();
  const okAt = (x: number, z: number) => Math.hypot(x - POND.c.x, z - POND.c.z) > POND.r * 1.08 && !(x > 0.9 && x < 4.6 && z > -1.6 && z < 1.4);
  let gi = 0; while (gi < NG) { const x = (r() - 0.5) * 30, z = (r() - 0.6) * 26; if (!okAt(x, z)) continue; const k = 0.7 + 0.9 * r(); q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); s.set(k, k * (0.8 + 0.6 * r()), k); m4.compose(V(x, gardenH(x, z) - 0.02, z), q, s); grass.setMatrixAt(gi, m4); grass.setColorAt(gi, tc.setHSL(0.25 + 0.06 * r(), 0.45, 0.3 + 0.18 * r())); gi++; }
  grass.castShadow = false; root.add(grass);
  const stemG = new THREE.CylinderGeometry(0.005, 0.007, 0.34, 4); stemG.translate(0, 0.17, 0);
  const headG = new THREE.SphereGeometry(0.035, 10, 8); headG.scale(1, 0.75, 1); headG.translate(0, 0.35, 0);
  const sm = new THREE.MeshStandardMaterial({ color: "#4c8f3c", roughness: 0.7 }); sway(sm, 1.4, "beeStem");
  const hm = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }); sway(hm, 1.4, "beeHead");
  const NF = 1600, stems = new THREE.InstancedMesh(stemG, sm, NF), heads = new THREE.InstancedMesh(headG, hm, NF);
  const pal = ["#d86ab8", "#f5f1ea", "#b48ae8", "#ffd04a", "#ff8fa8"];
  let fi = 0; while (fi < NF) { const x = (r() - 0.5) * 26, z = (r() - 0.6) * 22; if (!okAt(x, z)) continue; const k = 0.7 + 0.8 * r(); q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.2, r() * TAU, (r() - 0.5) * 0.2)); s.set(k, k, k);
    m4.compose(V(x, gardenH(x, z) - 0.02, z), q, s); stems.setMatrixAt(fi, m4); heads.setMatrixAt(fi, m4); heads.setColorAt(fi, tc.set(pal[Math.floor(r() * pal.length)]).offsetHSL(0, 0, (r() - 0.5) * 0.1)); fi++; }
  stems.castShadow = false; heads.castShadow = false; root.add(stems, heads);
  // round trees behind
  const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); sway(tm, 0.02, "beeTree2");
  const NT = 60, trees = new THREE.InstancedMesh(tree(), tm, NT);
  for (let i = 0; i < NT; i++) { const a = -Math.PI * 0.95 + r() * Math.PI * 0.9, d = 13 + 14 * r(), x = Math.cos(a) * d, z = Math.sin(a) * d - 2, k = 1.4 + 1.4 * r(); q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); s.set(k, k * (0.85 + 0.4 * r()), k); m4.compose(V(x, gardenH(x, z) - 0.1, z), q, s); trees.setMatrixAt(i, m4); trees.setColorAt(i, tc.setHSL(0, 0, 0.8 + 0.3 * r())); }
  root.add(trees);
  // two hero flowers by the deck
  const flowers = [buildFlower("#ff7fb0", 0.95, 11), buildFlower("#c79bff", 0.78, 12)];
  flowers[0].root.position.set(0.15, gardenH(0.15, 0.4), 0.4); flowers[1].root.position.set(-0.75, gardenH(-0.75, -0.2), -0.2); flowers[1].root.rotation.y = 0.8; flowers.forEach((fl) => root.add(fl.root));
  // the observation deck (planks with varied tone), posts and a rail
  const deck = new THREE.Group(), deckY = 0.55; deck.position.set(2.7, 0, -0.1); root.add(deck);
  const wood = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.75 }), NP = 14, planks = new THREE.InstancedMesh(new RoundedBoxGeometry(0.26, 0.05, 2.6, 2, 0.015), wood, NP);
  for (let i = 0; i < NP; i++) { m4.makeTranslation(-1.7 + i * 0.262, deckY, 0); planks.setMatrixAt(i, m4); planks.setColorAt(i, tc.set("#b9814e").offsetHSL(0, 0, (r() - 0.5) * 0.12)); }
  planks.castShadow = true; planks.receiveShadow = true; deck.add(planks);
  for (const [x, z] of [[-1.7, -1.2], [1.7, -1.2], [-1.7, 1.2], [1.7, 1.2]]) { const pst = mesh(new THREE.CylinderGeometry(0.05, 0.05, deckY + 0.6, 10), pbr("#8a5a34", 0.8)); pst.position.set(x, (deckY + 0.6) / 2 - 0.2, z); deck.add(pst); }
  const rail = mesh(new THREE.BoxGeometry(3.5, 0.05, 0.06), pbr("#9a6a40", 0.7)); rail.position.set(0, deckY + 0.38, -1.2); deck.add(rail);
  // pollen in the warm light
  const NPo = 900, pp = new Float32Array(NPo * 3), ps = new Float32Array(NPo);
  for (let i = 0; i < NPo; i++) { pp.set([(r() - 0.5) * 9, 0.2 + r() * 2.6, (r() - 0.5) * 7], i * 3); ps[i] = 0.5 + r(); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3)); pg.setAttribute("aS", new THREE.BufferAttribute(ps, 1));
  const pollenU = { uT: { value: 0 }, uMap: { value: dot } };
  const pollen = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: pollenU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aS; uniform float uT; varying float vK; void main() { vec3 p = position + vec3(sin(uT * 0.4 + aS * 9.0) * 0.25 + uT * 0.03 * aS, sin(uT * 0.3 + aS * 5.0) * 0.15, cos(uT * 0.35 + aS * 7.0) * 0.25);
      vK = 0.6 + 0.4 * sin(uT * 1.7 + aS * 40.0); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = aS * 30.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vK; void main() { float a = texture2D(uMap, gl_PointCoord).a * vK; gl_FragColor = vec4(vec3(1.0, 0.82, 0.45) * a * 1.4, a); }` }));
  pollen.frustumCulled = false; root.add(pollen);
  return { root, flowers, deck, deckY, pollen, pollenU, pads };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; top: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; warm: THREE.PointLight;
  mike: Mike; sky: { root: THREE.Mesh; u: SkyU }; water: WaterU; bees: Bee[]; boxes: Box[]; lab: Lab; studio: Studio; garden: Garden; sway: typeof swayU };
export const LAB0 = V(0, 0, 0), STUDIO0 = V(0, 0, -300), GARDEN0 = V(0, 0, 300);
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#cfe2ee"), 40, 160); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10, x = g.attributes.position.getX(i) / 10; c.set(y > 0.5 ? "#cfe8ff" : y > 0 ? (x < -0.3 ? "#ffe2b0" : "#a8c8d8") : "#56704a"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight("#ffe7c0", 3.0); scene.add(key, key.target);
  softShadows(key, { size: 4, mapSize: 4096, far: 60 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.006;
  const rim = new THREE.DirectionalLight("#7ff2e0", 1.2); scene.add(rim, rim.target);
  const fill = new THREE.HemisphereLight("#cfe4ff", "#8a7a60", 0.9); scene.add(fill);
  const front = new THREE.DirectionalLight("#fff2e0", 0.5); scene.add(front, front.target);
  const top = new THREE.DirectionalLight("#ffffff", 0.8); scene.add(top, top.target);
  const warm = new THREE.PointLight("#ffb46a", 0, 8, 1.5); scene.add(warm);
  const dot = dotTexture();
  const sky = buildSky(); scene.add(sky.root);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const bees = [buildBee(1), buildBee(2), buildBee(3)], boxes = [buildBox(), buildBox()], lab = buildLab(dot), studio = buildStudio(), garden = buildGarden(dot);
  lab.root.position.copy(LAB0); studio.root.position.copy(STUDIO0); garden.root.position.copy(GARDEN0);
  scene.add(lab.root, studio.root, garden.root, ...bees.map((b) => b.root), ...boxes.map((b) => b.root));
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rim, front, top, fill, fog, warm, mike, sky, water: waterU, bees, boxes, lab, studio, garden, sway: swayU };
};
export type Name = "mike" | "sky" | "bee0" | "bee1" | "bee2" | "box0" | "box1" | "lab" | "studio" | "garden";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, sky: w.sky.root, bee0: w.bees[0].root, bee1: w.bees[1].root, bee2: w.bees[2].root, box0: w.boxes[0].root, box1: w.boxes[1].root, lab: w.lab.root, studio: w.studio.root, garden: w.garden.root };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
