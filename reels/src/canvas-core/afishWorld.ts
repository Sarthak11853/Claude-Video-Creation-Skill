// THE ANTARCTIC FISH WORLD. Everything "These Fish Have Natural Antifreeze!" shows, built once (memo) and posed from the
// frame alone by afish.ts. The molecule lab is an intentionally SIMPLIFIED MODEL: sizes, shapes and positions of the
// crystals and the proteins are illustrative, not to scale and not microscopy.
//
//   Ocean      the Southern Ocean under sea ice: a noise-displaced ice ceiling seen from below (thin and bright near an
//              open crack, a "lead", with brownish patches of ice algae), the water surface seen from below through the
//              lead (a water shader: Snell's window, ripples, glints), soft light beams down through the lead, drifting
//              marine snow and ice platelets (particle systems), a rocky noise-displaced seabed with instanced brown and
//              red seaweed that sways, instanced volcano sponges and sea stars.
//   Fish       a cartoon Antarctic notothen (after the bald notothen, Pagothenia borchgrevinki): a large head with big
//              eyes, a blunt terminal mouth, two dorsal fins (a short spiny first, a long soft second), a long anal fin,
//              big fan-shaped pectoral fins, small pelvic fins under the throat, a square-ended tail; silvery grey with
//              brown mottling on the back. One instanced mesh swims the whole school with a vertex-shader body wave.
//   Pod        Mike's teal observation pod (from gsharkWorld): a glass dome he sits in.
//   Lab        a conceptual "magnified sample": deep teal fluid with drifting particles, pale-blue hexagonal ice
//              crystals that can grow (a disc that spreads and sprouts arms) and antifreeze glycoproteins drawn as gold
//              bead chains (the protein backbone) carrying small teal sugar rings, free or bound to the crystal faces.
//   Studio     a dark-blue presentation stage: a hologram silhouette of the fish, a framed inset of a protein-coated
//              crystal and a small display tank with a live notothen.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Env } from "./core";
import { softShadows, emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { noise3, dotTexture } from "./cleoWorld";
import { buildSub, haloM, type Sub } from "./gsharkWorld";
import { dataTex, lin, put, sstep } from "./sandboxWorld";
import { fresnel } from "./shrimpWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = shadow; return o; };
const pbr = (color: THREE.ColorRepresentation, roughness = 0.5, metalness = 0, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...o });
const GLSL = `float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm3(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }`;
/** give a geometry one flat colour and the attributes every merged part needs */
const paint = (g: THREE.BufferGeometry, color: THREE.ColorRepresentation) => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute("uv"); if (!h.getAttribute("normal")) h.computeVertexNormals();
  if (!h.getAttribute("color")) { const c = new THREE.Color(color), n = h.getAttribute("position").count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); h.setAttribute("color", new THREE.BufferAttribute(a, 3)); }
  return h; };

// ---------------------------------------------------------------- places
export const CEIL = 5.5;                                                          // the underside of the sea ice (the seabed is near 0)
export const OCEAN0 = V(0, 0, 0), LAB0 = V(300, 0, 0), STUDIO0 = V(0, 0, -300);
export const leadZ = (x: number) => -3.2 + 0.7 * Math.sin(x * 0.12 + 0.5) + 0.3 * Math.sin(x * 0.31);   // the open crack in the ice
export const leadW = (x: number) => 0.75 + 0.25 * Math.sin(x * 0.23 + 1);
const NI = noise3(6001), NF = noise3(6002);
export const iceH = (x: number, z: number) => { const d = Math.abs(z - leadZ(x)) - leadW(x);
  return CEIL - 0.4 * (NI(x * 0.22, z * 0.22, 1, 4) - 0.35) * sstep(0.2, 3, d) - 0.1 * (NI(x * 1.3 + 7, z * 1.3, 3, 2) - 0.5) - 0.55 * sstep(2.5, 9, d) * NI(x * 0.35 + 3, z * 0.35, 5, 3); };
export const floorH = (x: number, z: number) => 0.45 * (NF(x * 0.18, z * 0.18, 1, 4) - 0.5) * 2 + 0.12 * (NF(x * 0.9 + 4, z * 0.9, 2, 2) - 0.5) - 0.04 * Math.max(0, z + 2);

// ---------------------------------------------------------------- the FISH (head toward +x, length 1 before scaling)
const FISH_L = 1;
const hh = (u: number) => { const b = u < 0.6 ? sstep(0.06, 0.6, u) : 1 - Math.pow((u - 0.6) / 0.4, 2.6); return (u > 0.93 ? 0.022 + 0.3 * (1 - u) * 0.3 : 0.018) + 0.082 * Math.pow(Math.max(0, b), 1.1); };
const hw = (u: number) => hh(u) * (0.62 + 0.22 * sstep(0.62, 0.9, u));
const finShape = (pts: [number, number][], thick: number) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.5, bevelSize: thick * 0.4, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -thick / 2); return g; };
/** fin rays: darker stripes painted into a fin's vertex colours along its length */
const rayed = (g: THREE.BufferGeometry, a: string, b: string, axis: "x" | "y", freq: number) => { const h = paint(g, a), p = h.getAttribute("position"), c = h.getAttribute("color") as THREE.BufferAttribute, ca = new THREE.Color(a), cb = new THREE.Color(b), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const v = axis === "x" ? p.getX(i) : p.getY(i), k = 0.5 + 0.5 * Math.cos(v * freq); t.copy(ca).lerp(cb, k * 0.6); c.setXYZ(i, t.r, t.g, t.b); } return h; };
const fishGeo = () => {
  const NU = 72, NA = 36, pos: number[] = [], col: number[] = [], idx: number[] = [], n = noise3(6010), back = new THREE.Color("#4a3c30"), flank = new THREE.Color("#a8aaa6"), belly = new THREE.Color("#ece4dc"), c = new THREE.Color();
  for (let i = 0; i <= NU; i++) { const u = i / NU, x = (u - 0.5) * FISH_L, H = hh(u), W = hw(u), yc = -0.006 * Math.sin(Math.PI * u);
    for (let j = 0; j <= NA; j++) { const a = (j / NA) * TAU, s = Math.sin(a), y = yc + H * s * (s < 0 ? 1.04 : 0.96), z = W * Math.cos(a);
      pos.push(x, y, z);
      const k = s, mott = n(x * 14, y * 14, z * 14, 3), blot = n(x * 7 + 3, y * 2, z * 7, 2) > 0.58 && k > -0.1 ? 0.55 : 1;
      c.copy(flank).lerp(back, sstep(0.0, 0.75, k) * (0.75 + 0.4 * mott)).lerp(belly, sstep(-0.1, -0.8, k)).multiplyScalar(k > 0 ? blot * (0.9 + 0.2 * mott) : 1);
      if (u > 0.9) c.lerp(new THREE.Color("#8a7e74"), 0.35);
      col.push(c.r, c.g, c.b);
      if (i < NU && j < NA) { const q = i * (NA + 1) + j; idx.push(q, q + NA + 1, q + 1, q + 1, q + NA + 1, q + NA + 2); } } }
  const body = new THREE.BufferGeometry(); body.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); body.setIndex(idx); body.computeVertexNormals();
  const X = (u: number) => (u - 0.5) * FISH_L, parts: THREE.BufferGeometry[] = [body.toNonIndexed()], FIN = "#7a6e62", RAY = "#3a322c";
  // first dorsal (short, spiny) and second dorsal (long, soft)
  { const g = rayed(finShape([[0, 0], [0.015, 0.075], [0.05, 0.085], [0.09, 0.045], [0.1, 0]], 0.006), FIN, RAY, "x", 220); g.translate(X(0.6), hh(0.64) * 0.92, 0); parts.push(g); }
  { const pts: [number, number][] = [[0, 0]]; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([t * 0.36, 0.065 + 0.012 * Math.sin(t * Math.PI) - 0.02 * t * t]); } pts.push([0.37, 0]);
    const g = rayed(finShape(pts, 0.005), FIN, RAY, "x", 260); g.translate(X(0.2), 0, 0);
    const p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const u = (p.getX(i) - X(0)) / FISH_L; p.setY(i, p.getY(i) + hh(Math.min(0.99, Math.max(0.01, u))) * 0.9); } g.computeVertexNormals(); parts.push(g); }
  // the long anal fin under the belly
  { const pts: [number, number][] = [[0, 0]]; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([t * 0.33, -(0.055 + 0.01 * Math.sin(t * Math.PI) - 0.015 * t * t)]); } pts.push([0.34, 0]);
    const g = rayed(finShape(pts, 0.005), "#a8a6a4", RAY, "x", 260); g.translate(X(0.17), 0, 0);
    const p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const u = (p.getX(i) - X(0)) / FISH_L; p.setY(i, p.getY(i) - hh(Math.min(0.99, Math.max(0.01, u))) * 0.9); } g.computeVertexNormals(); parts.push(g); }
  // the tail: a fan with a nearly square edge
  { const g = rayed(finShape([[0.02, 0.022], [-0.05, 0.085], [-0.15, 0.1], [-0.16, 0.0], [-0.15, -0.1], [-0.05, -0.085], [0.02, -0.022]], 0.006), FIN, RAY, "y", 240); g.translate(X(0.03), 0, 0); parts.push(g); }
  // big fan-shaped pectoral fins and small pelvic fins under the throat
  for (const s of [-1, 1]) {
    const g = rayed(finShape([[0, 0.014], [-0.06, 0.07], [-0.17, 0.065], [-0.2, 0.0], [-0.16, -0.055], [-0.05, -0.04], [0, -0.014]], 0.005), "#8a7e72", RAY, "y", 300);
    g.rotateX(s * 1.35); g.rotateY(s * 0.55); g.translate(X(0.74), -hh(0.74) * 0.25, s * hw(0.74) * 0.95); parts.push(g);
    const pv = rayed(finShape([[0, 0], [-0.03, -0.035], [-0.075, -0.04], [-0.06, -0.005]], 0.004), "#c8c4c0", RAY, "y", 300); pv.rotateX(s * 0.35); pv.translate(X(0.8), -hh(0.8) * 0.92, s * 0.012); parts.push(pv);
  }
  // big eyes with a silver ring and a highlight, a blunt mouth, a gill cover line
  for (const s of [-1, 1]) { const ue = 0.875, ex = X(ue), ey = hh(ue) * 0.32, ez = s * hw(ue) * 0.86;
    const eye = paint(new THREE.SphereGeometry(0.034, 20, 14), "#0c0e14"); eye.translate(ex, ey, ez); parts.push(eye);
    const ring = paint(new THREE.TorusGeometry(0.034, 0.007, 8, 24), "#e0c890"); ring.translate(ex, ey, ez + s * 0.004); parts.push(ring);
    const hl = paint(new THREE.SphereGeometry(0.008, 8, 6), "#ffffff"); hl.translate(ex + 0.01, ey + 0.012, ez + s * 0.024); parts.push(hl);
    const gill = paint(new THREE.TorusGeometry(0.07, 0.003, 4, 20, Math.PI * 0.75), "#4a4440"); gill.rotateZ(-Math.PI * 0.35); gill.translate(X(0.79), -0.005, s * hw(0.79) * 0.98); parts.push(gill);
    const lip = paint(new THREE.TorusGeometry(0.022, 0.004, 4, 12, Math.PI * 0.6), "#3a3430"); lip.rotateZ(Math.PI * 1.1); lip.translate(X(0.985), -0.004, s * 0.012); parts.push(lip); }
  return mergeGeometries(parts.map((g) => { const h = g.index ? g.toNonIndexed() : g; if (h.getAttribute("uv")) h.deleteAttribute("uv"); return h; }))!;
};
/** the body wave: a travelling bend that grows toward the tail (head steady); aPh per fish, uAmp shared */
const SWIM = (ph: string) => `{ float xn = clamp((0.42 - transformed.x) / 0.94, 0.0, 1.0); transformed.z += uAmp * (0.03 + xn * xn) * sin(${ph} - 5.2 * xn); }`;
export type FishU = { uAmp: { value: number } };
const swimify = <M extends THREE.Material>(m: M, u: FishU, key: string): M => { m.onBeforeCompile = (s) => { s.uniforms.uAmp = u.uAmp;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uAmp; attribute float aPh;").replace("#include <begin_vertex>", `#include <begin_vertex>\n${SWIM("aPh")}`); };
  m.customProgramCacheKey = () => key; return m; };
export type School = { mesh: THREE.InstancedMesh; ph: THREE.InstancedBufferAttribute; u: FishU; n: number; set: (i: number, p: THREE.Vector3, yaw: number, pitch: number, s: number, ph: number, roll?: number) => void; hide: () => void };
const buildSchool = (n: number): School => {
  const g = fishGeo(), ph = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute("aPh", ph);
  const u: FishU = { uAmp: { value: 0.09 } };
  const mat = swimify(pbr("#ffffff", 0.42, 0.06, { vertexColors: true, clearcoat: 0.6, clearcoatRoughness: 0.3, iridescence: 0.15, iridescenceIOR: 1.5, sheen: 0.25, sheenColor: new THREE.Color("#c8e4ff") }), u, "afish-swim");
  const m = new THREE.InstancedMesh(g, mat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  m.customDepthMaterial = swimify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), u, "afish-swim-depth");
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  const s: School = { mesh: m, ph, u, n, set: (i, p, yaw, pitch, sc, phase, roll = 0) => { E.set(roll, yaw, pitch, "YZX"); Q.setFromEuler(E); M4.compose(p, Q, V(sc, sc, sc)); m.setMatrixAt(i, M4); ph.setX(i, phase); m.instanceMatrix.needsUpdate = true; ph.needsUpdate = true; },
    hide: () => { for (let i = 0; i < n; i++) m.setMatrixAt(i, Z); m.instanceMatrix.needsUpdate = true; } };
  s.hide(); return s;
};
/** a hologram of the same fish (additive fresnel, the same body wave) */
const buildHoloFish = (): { mesh: THREE.Mesh; u: { uPh: { value: number }; uK: { value: number }; uAmp: { value: number } } } => {
  const g = fishGeo(), u = { uPh: { value: 0 }, uK: { value: 1 }, uAmp: { value: 0.07 } };
  const m = new THREE.ShaderMaterial({ uniforms: { ...u, uC: { value: new THREE.Color("#5ff2ff") } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `uniform float uAmp; uniform float uPh; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec3 transformed = position; ${SWIM("uPh")} vP = position; vec4 mv = modelViewMatrix * vec4(transformed,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uK; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float scan = 0.75 + 0.25 * sin(vP.x * 160.0); float a = (0.05 + 0.95 * pow(f, 2.2)) * uK * scan; gl_FragColor = vec4(uC * a * 1.5, a); }` });
  (m.uniforms as Record<string, THREE.IUniform>).uPh = u.uPh; (m.uniforms as Record<string, THREE.IUniform>).uK = u.uK; (m.uniforms as Record<string, THREE.IUniform>).uAmp = u.uAmp;
  const o = new THREE.Mesh(g, m); o.renderOrder = 4; return { mesh: o, u };
};

// ---------------------------------------------------------------- the OCEAN under the sea ice
export type SwayU = { uT: { value: number } };
const swayMat = (base: THREE.MeshStandardMaterial, u: SwayU, key: string, amp: number) => { base.onBeforeCompile = (s) => { s.uniforms.uT = u.uT;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
    #ifdef USE_INSTANCING
    { vec3 ip = instanceMatrix[3].xyz; float h = max(position.y, 0.0); float ph = ip.x * 2.1 + ip.z * 1.7; transformed.x += ${amp.toFixed(3)} * h * h * (sin(uT * 0.9 + ph) + 0.35 * sin(uT * 2.1 + ph * 1.7)); transformed.z += ${(amp * 0.7).toFixed(3)} * h * h * sin(uT * 0.7 + ph * 0.8); }
    #endif`); }; base.customProgramCacheKey = () => key; return base; };
/** a clump of strap-like blades (after Antarctic brown algae such as Himantothallus), or short branching red fronds */
const weedGeo = (seed: number, red: boolean) => { const r = rand(seed), parts: THREE.BufferGeometry[] = [], nb = red ? 7 : 5;
  for (let b = 0; b < nb; b++) { const h = red ? 0.25 + 0.25 * r() : 0.8 + 0.9 * r(), w = red ? 0.03 + 0.02 * r() : 0.07 + 0.06 * r(), a = r() * TAU, lean = 0.2 + 0.4 * r(), seg = red ? 5 : 9, pos: number[] = [], col: number[] = [], idx: number[] = [];
    const c0 = new THREE.Color(red ? "#6a1424" : "#3a2a12"), c1 = new THREE.Color(red ? (r() < 0.5 ? "#c8364a" : "#a82a5a") : (r() < 0.5 ? "#9a7a2a" : "#7a6a22"));
    for (let i = 0; i <= seg; i++) { const t = i / seg, y = h * t, off = lean * t * t * h, ww = w * (red ? 1 - t * 0.6 : 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.08))), tw = t * 1.6 + b, cx = Math.cos(a) * off, cz = Math.sin(a) * off, px = -Math.sin(a + tw) * ww, pz = Math.cos(a + tw) * ww;
      pos.push(cx - px, y, cz - pz, cx + px, y, cz + pz); const cc = c0.clone().lerp(c1, Math.pow(t, 0.6)); col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b);
      if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    g.translate((r() - 0.5) * 0.1, 0, (r() - 0.5) * 0.1); parts.push(g.toNonIndexed()); }
  return mergeGeometries(parts)!; };
const rockGeo = (seed: number) => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, n = noise3(seed);
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const k = 0.72 + 0.55 * n(v.x * 1.5 + 3, v.y * 1.5, v.z * 1.5, 4); v.multiplyScalar(k); v.y = v.y > 0 ? v.y * 0.7 : v.y * 0.4; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g; };
export type SurfU = { uT: { value: number } };
export type BeamU = { uK: { value: number }; uT: { value: number } };
export type Ocean = { root: THREE.Group; ice: THREE.Mesh; surf: THREE.Mesh; beams: THREE.Group; snow: THREE.Points; plate: THREE.Points; floor: THREE.Mesh; weeds: THREE.InstancedMesh[]; sway: SwayU; surfU: SurfU; beamU: BeamU; period: number };
const buildOcean = (dot: THREE.Texture): Ocean => {
  const root = new THREE.Group(), r = rand(6020), sway: SwayU = { uT: { value: 0 } };
  const deep = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }" }));
  (deep.material as THREE.ShaderMaterial).fragmentShader = "varying vec3 vD; void main(){ vec3 fogc = vec3(0.039, 0.227, 0.369); vec3 c = mix(fogc * 0.35, fogc * 1.25, smoothstep(-0.5, 0.35, vD.y)); gl_FragColor = vec4(c, 1.0); }";
  deep.renderOrder = -10; deep.position.y = 3; root.add(deep);
  // the ice ceiling: colour and glow from a painted map (thin and bright at the lead, algae patches), the lead cut out by an alpha map
  const S = 70, TX = 512, n = noise3(6021);
  const iceTex = dataTex(TX, TX, (d) => { const c = new THREE.Color(), a = lin("#cfe8f4"), b = lin("#5a8eb4"), alg = lin("#9a8a5a");
    for (let y = 0; y < TX; y++) for (let x = 0; x < TX; x++) { const wx = (x / TX - 0.5) * S, wz = (y / TX - 0.5) * S, dd = Math.abs(wz - leadZ(wx)) - leadW(wx);
      const thin = Math.exp(-Math.max(0, dd) / 1.8), crack = Math.pow(Math.max(0, 1 - Math.abs(n(wx * 0.9, wz * 0.9, 2, 3) - 0.5) * 14), 3), al = sstep(0.55, 0.75, n(wx * 0.3 + 5, wz * 0.3, 7, 3)) * sstep(0.5, 3, dd);
      c.copy(b).lerp(a, 0.25 + 0.6 * thin + 0.15 * n(wx * 2, wz * 2, 4, 2)).lerp(alg, al * 0.55).multiplyScalar(0.8 + 0.25 * crack); put(d, (y * TX + x) * 4, c); } });
  const alpha = dataTex(TX, TX, (d) => { for (let y = 0; y < TX; y++) for (let x = 0; x < TX; x++) { const wx = (x / TX - 0.5) * S, wz = (y / TX - 0.5) * S, dd = Math.abs(wz - leadZ(wx)) - leadW(wx) + 0.12 * (n(wx * 3, wz * 3, 9, 2) - 0.5); const v = dd > 0 ? 1 : 0; put(d, (y * TX + x) * 4, new THREE.Color(v, v, v)); } });
  alpha.colorSpace = THREE.NoColorSpace;
  const ig = new THREE.PlaneGeometry(S, S, 280, 280); ig.rotateX(Math.PI / 2);
  { const p = ig.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, iceH(p.getX(i), p.getZ(i))); ig.computeVertexNormals(); }
  { const uv = ig.attributes.uv as THREE.BufferAttribute, p = ig.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / S + 0.5, p.getZ(i) / S + 0.5); }
  const iceM = new THREE.MeshStandardMaterial({ color: "#a8d0ea", map: iceTex, emissive: "#ffffff", emissiveMap: iceTex, emissiveIntensity: 0.55, roughness: 0.55, alphaMap: alpha, alphaTest: 0.5, side: THREE.DoubleSide });
  const ice = mesh(ig, iceM, false); ice.receiveShadow = false; root.add(ice);
  // ice keels and platelet clusters hanging below
  { const lumps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: "#9ccbe6", roughness: 0.5, emissive: "#a8dcf4", emissiveIntensity: 0.35, flatShading: true }), 110), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    let k = 0; for (let i = 0; i < 400 && k < 110; i++) { const x = (r() - 0.5) * 50, z = (r() - 0.5) * 40 - 2; if (Math.abs(z - leadZ(x)) - leadW(x) < 0.6) continue;
      q.setFromAxisAngle(V(0, 1, 0), r() * TAU); m4.compose(V(x, iceH(x, z) + 0.05, z), q, V(0.4 + r() * 1.4, 0.12 + r() * 0.35, 0.4 + r() * 1.4)); lumps.setMatrixAt(k++, m4); }
    lumps.count = k; root.add(lumps); }
  // the water surface seen from below through the lead: Snell's window, ripples and glints (HDR)
  const surfU: SurfU = { uT: { value: 0 } };
  const surfM = new THREE.ShaderMaterial({ uniforms: surfU as unknown as Record<string, THREE.IUniform>, side: THREE.DoubleSide, fog: false,
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uT; varying vec3 vW; ${GLSL}
      void main(){ vec3 v = normalize(vW - cameraPosition);
        float e = 0.04; vec3 q = vec3(vW.x * 1.6, uT * 0.35, vW.z * 1.6);
        float hx = fbm3(q + vec3(e, 0.0, 0.0)) - fbm3(q - vec3(e, 0.0, 0.0)), hz = fbm3(q + vec3(0.0, 0.0, e)) - fbm3(q - vec3(0.0, 0.0, e));
        vec3 nn = normalize(vec3(-hx * 5.0, -1.0, -hz * 5.0));
        float c = dot(v, -nn);
        float win = smoothstep(0.62, 0.72, c);
        vec3 sky = mix(vec3(0.55, 0.8, 1.0), vec3(1.0, 0.98, 0.92), smoothstep(0.75, 1.0, c)) * 2.4;
        vec3 refl = vec3(0.02, 0.16, 0.24) + vec3(0.1, 0.35, 0.45) * pow(fbm3(q * 2.0 + 3.0), 2.0);
        float glint = pow(max(0.0, fbm3(q * 4.0 + 9.0) - 0.55) * 2.6, 6.0) * win;
        vec3 col = mix(refl, sky, win) + vec3(1.0) * glint * 4.0;
        gl_FragColor = vec4(col, 1.0); }` });
  const surf = mesh(new THREE.PlaneGeometry(S, S, 1, 1), surfM, false); surf.rotation.x = Math.PI / 2; surf.position.y = CEIL + 0.45; root.add(surf);
  // soft beams of light down through the lead (volumetric: additive cones with a soft flicker)
  const beamU: BeamU = { uK: { value: 0.35 }, uT: { value: 0 } };
  const beamM = new THREE.ShaderMaterial({ uniforms: beamU as unknown as Record<string, THREE.IUniform>, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW; ${GLSL}
      void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float fl = 0.65 + 0.7 * fbm3(vec3(vW.x * 1.2 + uT * 0.4, vW.y * 0.2, vW.z * 1.2));
        float a = pow(vUv.y, 1.5) * e * uK * fl; gl_FragColor = vec4(vec3(0.75, 0.95, 1.0) * a, a); }` });
  const beams = new THREE.Group(); root.add(beams);
  for (let i = 0; i < 16; i++) { const x = -14 + i * 1.85 + r() * 0.8, h = 7 + r() * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.25 + r() * 0.35, 1.0 + r() * 0.8, h, 24, 1, true), beamM);
    b.position.set(x, CEIL + 0.3 - h / 2, leadZ(x) + (r() - 0.5) * 0.5); b.rotation.set(0.12 + (r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.16); b.renderOrder = 3; beams.add(b); }
  // the seabed: noise displaced, vertex coloured gravel and silt
  const fg = new THREE.PlaneGeometry(90, 90, 200, 200); fg.rotateX(-Math.PI / 2);
  { const p = fg.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color(), a = new THREE.Color("#7a8a90"), b = new THREE.Color("#4a545a"), sd = new THREE.Color("#9a9a88");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, floorH(x, z)); const k = NF(x * 1.2, z * 1.2, 7, 3), g2 = NF(x * 5, z * 5, 8, 2);
      c.copy(a).lerp(b, sstep(0.4, 0.7, k)).lerp(sd, sstep(0.6, 0.8, g2) * 0.4); col.set([c.r, c.g, c.b], i * 3); }
    fg.setAttribute("color", new THREE.BufferAttribute(col, 3)); fg.computeVertexNormals(); }
  const floor = mesh(fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); floor.castShadow = false; root.add(floor);
  // boulders (noise displaced), each of six shapes instanced
  const rockM = pbr("#5a6670", 0.85, 0, { flatShading: false }); const spots: { x: number; z: number; s: number }[] = [];
  for (let gI = 0; gI < 6; gI++) { const im = new THREE.InstancedMesh(rockGeo(6030 + gI), rockM, 14), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 14; i++) { const a = r() * TAU, d = 1.2 + Math.pow(r(), 0.8) * 16, x = Math.cos(a) * d + 1; let z = Math.sin(a) * d * 0.8 - 1.5; const s = 0.25 + r() * 0.7; if (x > -5.5 && x < 5 && z > -0.2 && z < 3.8) z = z < 1.8 ? -0.2 - s : 3.8 + s; spots.push({ x, z, s });
      q.setFromEuler(new THREE.Euler(r() * 0.3, r() * TAU, r() * 0.3)); m4.compose(V(x, floorH(x, z) - s * 0.15, z), q, V(s * (1 + r() * 0.5), s, s * (1 + r() * 0.4))); im.setMatrixAt(i, m4); }
    im.castShadow = true; im.receiveShadow = true; root.add(im); }
  // instanced seaweed: brown strap blades on and around the rocks, short red fronds between
  const weeds: THREE.InstancedMesh[] = [];
  for (const [red, count, seed] of [[false, 90, 6040], [false, 90, 6041], [true, 160, 6042], [true, 160, 6043]] as [boolean, number, number][]) {
    const im = new THREE.InstancedMesh(weedGeo(seed, red), swayMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), sway, "afish-weed-" + (red ? "r" : "b"), red ? 0.18 : 0.12), count), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < count; i++) { const sp = spots[Math.floor(r() * spots.length)], a = r() * TAU, d = sp.s * (0.4 + r() * 1.4), x = sp.x + Math.cos(a) * d; let z = sp.z + Math.sin(a) * d; if (x > -5.5 && x < 5 && z > 0.1 && z < 3.6) z = z < 1.8 ? 0.1 - r() * 0.6 : 3.6 + r() * 0.6; const s = 0.7 + r() * 0.7;
      q.setFromAxisAngle(V(0, 1, 0), r() * TAU); m4.compose(V(x, floorH(x, z) - 0.02, z), q, V(s, s * (0.8 + r() * 0.5), s)); im.setMatrixAt(i, m4); }
    im.castShadow = true; im.receiveShadow = true; root.add(im); weeds.push(im); }
  // volcano sponges and sea stars
  { const sg = new THREE.CylinderGeometry(0.07, 0.12, 0.3, 14, 3, true); sg.translate(0, 0.15, 0); const sm = new THREE.InstancedMesh(sg, pbr("#e8dcc0", 0.8, 0, { side: THREE.DoubleSide }), 50), m4 = new THREE.Matrix4();
    for (let i = 0; i < 50; i++) { const sp = spots[Math.floor(r() * spots.length)], a = r() * TAU, d = sp.s * (0.8 + r()), x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d, s = 0.6 + r() * 1.4; m4.compose(V(x, floorH(x, z) - 0.02, z), new THREE.Quaternion(), V(s, s * (0.8 + r() * 0.8), s)); sm.setMatrixAt(i, m4); }
    sm.castShadow = true; root.add(sm);
    const st = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, rr = 0.05 + 0.1 * Math.pow(Math.abs(Math.cos((a * 5) / 2)), 2.2); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) st.lineTo(x, y); else st.moveTo(x, y); }
    const stG = new THREE.ExtrudeGeometry(st, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2, curveSegments: 4 }); stG.rotateX(-Math.PI / 2);
    const stars = new THREE.InstancedMesh(stG, pbr("#ff6a3a", 0.55, 0, { clearcoat: 0.5 }), 30);
    for (let i = 0; i < 30; i++) { const x = (r() - 0.5) * 18 + 1, z = (r() - 0.5) * 12 - 1, s = 0.8 + r() * 0.8; m4.compose(V(x, floorH(x, z) + 0.01, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * TAU), V(s, s, s)); stars.setMatrixAt(i, m4);
      stars.setColorAt(i, new THREE.Color(["#ff6a3a", "#ff8a4a", "#e0506a", "#ffa040"][i % 4])); }
    root.add(stars); }
  // marine snow and drifting ice platelets (particle systems); they wrap vertically with period P
  const P = 6, mk = (NS: number, size: number, color: string, y0: number, y1: number, op: number) => { const sp = new Float32Array(NS * 3 * 2);
    for (let i = 0; i < NS; i++) { const x = (r() - 0.5) * 30 + 1, y = y0 + r() * (y1 - y0), z = (r() - 0.5) * 24 - 2; sp.set([x, y, z], i * 6); sp.set([x, y - P, z], i * 6 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const pt = new THREE.Points(g, new THREE.PointsMaterial({ size, map: dot, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); pt.frustumCulled = false; return pt; };
  const snow = mk(2600, 0.03, "#d8f4ff", 0, CEIL + P, 0.55), plate = mk(700, 0.06, "#eefcff", CEIL - 1.6, CEIL + P - 1.6, 0.5); root.add(snow, plate);
  return { root, ice, surf, beams, snow, plate, floor, weeds, sway, surfU, beamU, period: P };
};

// ---------------------------------------------------------------- the LAB: crystals and antifreeze glycoproteins (a simplified model)
export type Crystal = { root: THREE.Group; plate: THREE.Mesh; arms: THREE.Group; shell: THREE.Mesh; grow: (r: number, arms: number) => void; R: number; T: number };
const iceMat = () => pbr("#d8f4ff", 0.06, 0, { transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.04, emissive: new THREE.Color("#5ab8f0"), emissiveIntensity: 0.55, iridescence: 0.5, iridescenceIOR: 1.31, flatShading: true, depthWrite: true });
export const buildCrystal = (): Crystal => {
  const root = new THREE.Group(), m = iceMat();
  const pg = new THREE.CylinderGeometry(1, 1, 1, 6, 1); const plate = mesh(pg, m); root.add(plate);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.03, 1.03, 6, 1), fresnel("#aef0ff", 0.9, 2.0)); root.add(shell);
  // six dendrite arms from the corners, each with side branches (they appear as the crystal grows freely)
  const arms = new THREE.Group(); root.add(arms);
  for (let i = 0; i < 6; i++) { const a = new THREE.Group(); a.rotation.y = (i / 6) * TAU + Math.PI / 6; arms.add(a);
    const spine = mesh(new THREE.BoxGeometry(1, 0.5, 0.16).translate(0.5, 0, 0), m); a.add(spine);
    for (let k = 1; k <= 3; k++) for (const s of [-1, 1]) { const b = mesh(new THREE.BoxGeometry(0.42 - k * 0.08, 0.4, 0.1).translate((0.42 - k * 0.08) / 2, 0, 0), m); b.position.x = k * 0.24; b.rotation.y = s * 1.0; b.userData.k = k; spine.add(b); } }
  const c: Crystal = { root, plate, arms, shell, R: 0.2, T: 0.1, grow: (R, armL) => { c.R = R; c.T = Math.max(0.06, R * 0.36);
    plate.scale.set(R, c.T, R); shell.scale.set(R, c.T, R); arms.visible = armL > 0.01;
    arms.children.forEach((a) => { const sp = a.children[0] as THREE.Mesh; sp.position.x = R * 0.98; sp.scale.set(armL, c.T * 0.9, Math.max(0.05, R * 0.55)); sp.children.forEach((b) => { (b as THREE.Mesh).visible = armL > 0.15 * ((b.userData.k as number) + 0.5); }); }); } };
  c.grow(0.2, 0); return c;
};
/** one antifreeze glycoprotein, drawn as a short chain of gold beads (the backbone) carrying teal sugar rings */
const proteinGeos = () => { const beads: THREE.BufferGeometry[] = [], sugars: THREE.BufferGeometry[] = [], NB = 11;
  for (let i = 0; i < NB; i++) { const t = i / (NB - 1), x = (t - 0.5) * 0.34, y = 0.018 * Math.sin(t * Math.PI * 3), z = 0.01 * Math.cos(t * Math.PI * 2.5);
    const b = paint(new THREE.IcosahedronGeometry(0.02, 2), "#ffffff"); b.translate(x, y, z); beads.push(b);
    if (i % 3 === 1) { const st = paint(new THREE.CylinderGeometry(0.004, 0.004, 0.035, 5), "#ffffff"); st.translate(x, y + 0.03, z); sugars.push(st);
      for (const [dx, dy] of [[-0.012, 0.055], [0.014, 0.075]]) { const ring = paint(new THREE.TorusGeometry(0.014, 0.0045, 5, 6), "#ffffff"); ring.rotateX(Math.PI / 2 * 0.6); ring.translate(x + dx, y + dy, z); sugars.push(ring); } } }
  return { beads: mergeGeometries(beads)!, sugars: mergeGeometries(sugars)! }; };
export type Proteins = { beads: THREE.InstancedMesh; sugars: THREE.InstancedMesh; n: number; set: (i: number, p: THREE.Vector3, q: THREE.Quaternion, s: number) => void; hide: () => void };
const buildProteins = (n: number): Proteins => {
  const g = proteinGeos();
  const beads = new THREE.InstancedMesh(g.beads, pbr("#ffc43a", 0.3, 0.2, { clearcoat: 1, emissive: new THREE.Color("#ff9a1a"), emissiveIntensity: 0.9 }), n);
  const sugars = new THREE.InstancedMesh(g.sugars, pbr("#3af0c0", 0.3, 0, { clearcoat: 1, emissive: new THREE.Color("#20d8a8"), emissiveIntensity: 0.9 }), n);
  for (const m of [beads, sugars]) { m.castShadow = true; m.frustumCulled = false; }
  const M4 = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  const P: Proteins = { beads, sugars, n, set: (i, p, q, s) => { M4.compose(p, q, V(s, s, s)); beads.setMatrixAt(i, M4); sugars.setMatrixAt(i, M4); beads.instanceMatrix.needsUpdate = true; sugars.instanceMatrix.needsUpdate = true; },
    hide: () => { for (let i = 0; i < n; i++) { beads.setMatrixAt(i, Z); sugars.setMatrixAt(i, Z); } beads.instanceMatrix.needsUpdate = true; sugars.instanceMatrix.needsUpdate = true; } };
  P.hide(); return P;
};
/** where protein i sits when bound to a crystal of radius R and half-thickness T (on its six side faces), local to the crystal */
export const boundAt = (i: number, R: number, T: number, sc = 1) => { const face = i % 6, row = Math.floor(i / 6), a = (face / 6) * TAU + Math.PI / 6, apo = R * Math.cos(Math.PI / 6), along = ((row % 3) - 1) * R * 0.42, up = (Math.floor(row / 3) % 2 ? 0.42 : -0.42) * T;
  const nrm = V(Math.sin(a), 0, Math.cos(a)), tan = V(Math.cos(a), 0, -Math.sin(a)), p = nrm.clone().multiplyScalar(apo + 0.08 * sc).addScaledVector(tan, along).add(V(0, up, 0));
  const yv = nrm.clone().negate(), zv = tan.clone().cross(yv).normalize();                 // the chain runs along the face; its sugar rings face the ice
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(tan, yv, zv));
  return { p, q, nrm }; };
export type LabU = { uT: { value: number } };
export type Lab = { root: THREE.Group; cA: Crystal; cB: Crystal; prot: Proteins; dots: THREE.Points; u: LabU; ring: THREE.Mesh; divider: THREE.Mesh; holo: ReturnType<typeof buildHoloFish> };
const buildLab = (dot: THREE.Texture): Lab => {
  const root = new THREE.Group(), r = rand(6050), u: LabU = { uT: { value: 0 } };
  const bg = new THREE.Mesh(new THREE.SphereGeometry(14, 48, 24), new THREE.ShaderMaterial({ uniforms: u as unknown as Record<string, THREE.IUniform>, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float uT; varying vec3 vD; ${GLSL} void main(){ float cells = fbm3(vD * 4.0 + vec3(0.0, uT * 0.03, 0.0)); vec3 c = mix(vec3(0.004, 0.03, 0.06), vec3(0.02, 0.16, 0.22), smoothstep(-0.6, 0.6, vD.y) * 0.6 + 0.5 * cells);
      c += vec3(0.0, 0.08, 0.09) * pow(cells, 3.0); gl_FragColor = vec4(c, 1.0); }` }));
  bg.renderOrder = -5; bg.position.copy(LAB0); root.add(bg);
  const cA = buildCrystal(), cB = buildCrystal(); root.add(cA.root, cB.root);
  const prot = buildProteins(72); root.add(prot.beads, prot.sugars);
  // drifting particles in the fluid
  const NS = 900, sp = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 0.6 + r() * 6; sp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d * 0.7, Math.sin(b) * Math.sin(a) * d], i * 3); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const dots = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.028, map: dot, color: "#8ff0ff", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); dots.frustumCulled = false; dots.position.copy(LAB0); root.add(dots);
  // a glowing stage ring under the sample, and a thin divider for the side-by-side comparison
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.012, 8, 120), emissiveGlow("#4ae8ff", 2.2)); ring.rotation.x = Math.PI / 2; ring.position.copy(LAB0).add(V(0, -0.7, 0)); root.add(ring);
  const divider = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7ff4ff").multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0.7 })); root.add(divider);
  const holo = buildHoloFish(); holo.mesh.scale.setScalar(3.4); root.add(holo.mesh);
  return { root, cA, cB, prot, dots, u, ring, divider, holo };
};

// ---------------------------------------------------------------- the STUDIO: hologram fish, an inset crystal, a display tank
export type Studio = { root: THREE.Group; holo: ReturnType<typeof buildHoloFish>; inset: THREE.Group; insetC: Crystal; insetP: Proteins; tank: THREE.Group; tankC: THREE.Vector3; frame: THREE.Mesh; weedU: SwayU };
const buildStudio = (): Studio => {
  const root = new THREE.Group(), weedU: SwayU = { uT: { value: 0 } };
  const floor = mesh(new THREE.CircleGeometry(9, 80).rotateX(-Math.PI / 2), pbr("#0c1a30", 0.3, 0.2, { clearcoat: 0.8, clearcoatRoughness: 0.2 })); floor.castShadow = false; root.add(floor);
  const rr = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.018, 8, 160), emissiveGlow("#35d8ff", 2.0)); rr.rotation.x = Math.PI / 2; rr.position.y = 0.01; root.add(rr);
  const cyc = new THREE.Mesh(new THREE.SphereGeometry(16, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying vec3 vD; void main(){ vec3 c = mix(vec3(0.01, 0.04, 0.09), vec3(0.02, 0.12, 0.2), smoothstep(-0.1, 0.6, vD.y)); gl_FragColor = vec4(c, 1.0); }" }));
  cyc.renderOrder = -5; root.add(cyc);
  const holo = buildHoloFish(); holo.mesh.scale.setScalar(1.6); holo.mesh.position.set(0.6, 1.25, -0.3); root.add(holo.mesh);
  // the inset: a framed, protein-coated crystal
  const inset = new THREE.Group(); inset.position.set(-0.55, 1.75, 0.2); root.add(inset);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.014, 8, 80), emissiveGlow("#ffd24a", 2.0)); inset.add(frame);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.41, 64), new THREE.MeshBasicMaterial({ color: "#031826", transparent: true, opacity: 0.85 })); disc.position.z = -0.08; inset.add(disc);
  const insetC = buildCrystal(); insetC.grow(0.16, 0); insetC.root.rotation.set(0.5, 0.3, 0); inset.add(insetC.root);
  const insetP = buildProteins(18); insetC.root.add(insetP.beads, insetP.sugars);
  for (let i = 0; i < 18; i++) { const b = boundAt(i, 0.16, insetC.T, 0.55); insetP.set(i, b.p, b.q, 0.55); }
  // a small display tank with a seabed, for a live fish
  const tank = new THREE.Group(); tank.position.set(1.5, 0, -0.9); root.add(tank);
  const W = 1.9, H = 1.15, D = 0.9, tankC = V(1.5, 0.75, -0.9);
  tank.add(mesh(new THREE.BoxGeometry(W + 0.08, 0.16, D + 0.08).translate(0, 0.08, 0), pbr("#1a2a3a", 0.4, 0.5)));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(W, H, D).translate(0, 0.16 + H / 2, 0), pbr("#cdf4ff", 0.03, 0, { transparent: true, opacity: 0.14, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); glass.renderOrder = 6; tank.add(glass);
  const waterV = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, H * 0.92, D - 0.03).translate(0, 0.16 + H * 0.46, 0), new THREE.MeshBasicMaterial({ color: "#1a7aa0", transparent: true, opacity: 0.16, depthWrite: false })); waterV.renderOrder = 5; tank.add(waterV);
  const sand = mesh(new THREE.BoxGeometry(W - 0.04, 0.08, D - 0.04).translate(0, 0.2, 0), pbr("#8a9a9a", 0.9)); tank.add(sand);
  for (let i = 0; i < 4; i++) { const rk = mesh(rockGeo(6060 + i), pbr("#5a6670", 0.85)); rk.scale.setScalar(0.12 + i * 0.03); rk.position.set(-0.7 + i * 0.45, 0.25, -0.2 + (i % 2) * 0.25); tank.add(rk); }
  const wm = new THREE.InstancedMesh(weedGeo(6065, false), swayMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), weedU, "afish-weed-t", 0.12), 6), m4 = new THREE.Matrix4();
  for (let i = 0; i < 6; i++) { m4.compose(V(-0.8 + i * 0.32, 0.22, -0.3 + (i % 3) * 0.12), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), i * 1.3), V(0.45, 0.5, 0.45)); wm.setMatrixAt(i, m4); } tank.add(wm);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(W, 0.03, D), emissiveGlow("#bff4ff", 0.5)); lid.position.y = 0.16 + H + 0.015; tank.add(lid);
  return { root, holo, inset, insetC, insetP, tank, tankC, frame, weedU };
};

// ---------------------------------------------------------------- the WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; cool: THREE.PointLight; fog: THREE.Fog;
  mike: Mike; sub: Sub; ocean: Ocean; school: School; lab: Lab; studio: Studio; setBulb: (k: number) => void };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#0a3a5e"), 3, 26); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; c.set(y > 0.5 ? "#e0f8ff" : y > -0.1 ? "#3a98c8" : "#06203a"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.7;
  const key = new THREE.DirectionalLight("#e8fbff", 2.2); scene.add(key, key.target);
  softShadows(key, { size: 4, mapSize: 4096, far: 80 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.004;
  const rim = new THREE.DirectionalLight("#7fe8ff", 1.2); scene.add(rim, rim.target);
  const front = new THREE.DirectionalLight("#d8f0ff", 0.8); scene.add(front, front.target);
  const fill = new THREE.HemisphereLight("#8fe0ff", "#0a2440", 1.0); scene.add(fill);
  const warm = new THREE.PointLight("#ffc060", 0, 6, 1.6); scene.add(warm);
  const cool = new THREE.PointLight("#6ff0ff", 0, 6, 1.6); scene.add(cool);
  const dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const sub = buildSub(); scene.add(sub.root);
  const ocean = buildOcean(dot); ocean.root.position.copy(OCEAN0); scene.add(ocean.root);
  const school = buildSchool(40); scene.add(school.mesh);
  const lab = buildLab(dot); scene.add(lab.root);                             // its parts are placed in world coordinates
  const studio = buildStudio(); studio.root.position.copy(STUDIO0); scene.add(studio.root);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  const bulbMesh = mike.bulb.children[0] as THREE.Mesh, bulbOn = bulbMesh.material, bulbOff = pbr("#8a7a3a", 0.35, 0, { clearcoat: 1 }), bulbHalo = mike.bulb.children[1];
  const setBulb = (k: number) => { const on = k > 0.5; bulbMesh.material = on ? bulbOn : bulbOff; if (bulbHalo) bulbHalo.visible = on; };
  void haloM;
  return { scene, key, rim, front, fill, warm, cool, fog, mike, sub, ocean, school, lab, studio, setBulb };
};
export type Name = "mike" | "sub" | "ocean" | "school" | "lab" | "studio";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, sub: w.sub.root, ocean: w.ocean.root, school: w.school.mesh, lab: w.lab.root, studio: w.studio.root };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
