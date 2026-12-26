// THE WORLD of "The Tree With Exploding Fruits!": characters and props built once (memo) and posed from the frame alone
// by sandbox.ts. All scientific sequences are CONCEPTUAL ILLUSTRATIONS, not footage or a reconstruction of measured motion.
//
//   Sandbox tree  Hura crepitans as a cartoon: a tall grey-brown trunk with a buttressed base, densely covered in dark
//                 conical prickles; a broad canopy of large ovate, pointed leaves on long stalks; flattened, ribbed,
//                 pumpkin-like woody capsules hanging under the canopy. A young tree is the same build, smaller.
//   Capsule       the fruit: a flattened ball of 16 ribbed segments (carpels) around a stalk, green when young, woody
//                 brown when mature; when ripe it splits: the segments separate and the flat, pale seeds fly outward.
//                 A natural opening: no flame, no smoke, no hand ever touches it.
//   Twig          a close-up set: a leafy branch tip holding a green capsule and a brown one.
//   Jungle        a tropical forest floor: leaf litter, understory leaves, background trees, a trail, light shafts, motes.
//   Monitor       a remote viewing screen (an icon on it, no text) beside Mike, far from the tree.
//   Gauge         a FICTIONAL educational display: a speedometer arc with a needle and one flat seed icon; no digits.
//   Bars          two plain bars (the average about 61 % of the exceptional one) on a base; labels are added in editing.
//   Patch         a forest-floor patch: seeds lying apart, a few seedlings growing where light reaches the soil.
//   Sign          a trail sign with a "look, don't touch" pictogram and no text, well away from the tree.
//   Deck          a wooden viewing deck at the forest edge.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3 } from "./cleoWorld";

const TAU = Math.PI * 2;
export const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15 });
export const matte = (color: THREE.ColorRepresentation, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
export const lin = (hex: string) => new THREE.Color(hex);
export const put = (d: Uint8Array, i: number, c: THREE.Color, a = 1) => { const s = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055))); d[i] = s(c.r); d[i + 1] = s(c.g); d[i + 2] = s(c.b); d[i + 3] = Math.round(255 * Math.min(1, Math.max(0, a))); };
export const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
export const glowMat = (color: THREE.ColorRepresentation, k = 1.6, opacity = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
export const tubeAlong = (pts: THREE.Vector3[], r0: number, r1: number, segs = 32, radial = 10) => {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, segs, 1, radial, false), p = g.attributes.position as THREE.BufferAttribute, P = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) { const t = i / segs, ctr = c.getPointAt(t), r = r0 + (r1 - r0) * t; for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; P.fromBufferAttribute(p, k).sub(ctr).multiplyScalar(r).add(ctr); p.setXYZ(k, P.x, P.y, P.z); } }
  g.computeVertexNormals(); return g;
};

// ---------------------------------------------------------------- the LEAF (broad, ovate, pointed; length 1 along +y, base at 0)
export const LEAF_TEX = dataTex(256, 256, (d) => { const c = new THREE.Color(), base = lin("#4f9a2e"), dark = lin("#2f6e1e"), vein = lin("#a8d67a");
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 255, v = y / 255, du = Math.abs(u - 0.5);
    c.copy(dark).lerp(base, 0.55 + 0.45 * (1 - du * 2) * (0.6 + 0.4 * v));
    let vn = Math.max(0, 1 - Math.abs(du) / 0.012) * (1 - v * 0.6);
    for (let k = 0; k < 9; k++) { const v0 = 0.08 + k * 0.1, vv = v0 + du * 0.75; vn = Math.max(vn, Math.max(0, 1 - Math.abs(v - vv) / 0.008) * (1 - du * 1.6) * 0.8); }
    c.lerp(vein, Math.min(1, vn) * 0.7); put(d, (y * 256 + x) * 4, c); } });
export const leafGeo = (() => { const s = new THREE.Shape(), N = 28, hw = (t: number) => 0.4 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.9) * (1 - 0.2 * t) + 0.06 * Math.exp(-t * 25);
  s.moveTo(0, 0); for (let i = 1; i <= N; i++) { const t = i / N; s.lineTo(hw(t), t); } for (let i = N - 1; i >= 1; i--) { const t = i / N; s.lineTo(-hw(t), t); } s.lineTo(0, 0);
  const g = new THREE.ShapeGeometry(s, 6), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, x + 0.5, y); p.setZ(i, -0.16 * y * y - 0.25 * x * x + 0.04 * Math.sin(y * 9)); }
  g.computeVertexNormals(); return g; })();
export const leafMat = () => new THREE.MeshStandardMaterial({ map: LEAF_TEX, roughness: 0.5, side: THREE.DoubleSide });
// a leaf on a stalk, for close-ups
const leafOnStalk = (len: number, stalk: number, mat: THREE.Material, stalkMat: THREE.Material) => { const g = new THREE.Group();
  const st = mesh(cyl(0.012 * len, 0.018 * len, stalk, 8), stalkMat); st.position.y = stalk / 2; g.add(st);
  const lf = mesh(leafGeo, mat); lf.scale.setScalar(len); lf.position.y = stalk * 0.98; lf.rotation.x = -0.25; g.add(lf); return g; };

// ---------------------------------------------------------------- the CAPSULE (unit radius, flattened; 16 ribbed segments)
const NSEG = 16, SEG_PHI = TAU / NSEG;
const shapeCapsule = (P: THREE.Vector3, u: number) => { // u: -0.5..0.5 across a segment; returns the lobed, flattened point
  const lobe = 0.85 + 0.15 * Math.cos(u * Math.PI); P.x *= lobe; P.z *= lobe; const rxz = Math.hypot(P.x, P.z); P.y *= 0.6 * (1 - 0.35 * Math.exp(-(rxz * rxz) / 0.06)); return P; };
const segGeo = (() => { const g = new THREE.SphereGeometry(1, 10, 24, 0, SEG_PHI, 0, Math.PI), p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), P = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i); const phi = Math.atan2(P.z, -P.x), u = Math.min(0.5, Math.max(-0.5, phi / SEG_PHI - 0.5)); shapeCapsule(P, u); p.setXYZ(i, P.x, P.y, P.z);
    const k = 1 - 0.5 * sstep(0.32, 0.5, Math.abs(u)); col.set([k, k, k], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
// the two flat inner walls of a segment (pale wood), from the axis to its edges
const wallGeo = (() => { const N = 20, pos: number[] = [], idx: number[] = [];
  for (const side of [0, 1]) { const phi = side * SEG_PHI, u = side ? 0.5 : -0.5, b = pos.length / 3;
    for (let k = 0; k <= N; k++) { const th = (Math.PI * k) / N, P = shapeCapsule(V(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th)).multiplyScalar(0.985), u); pos.push(P.x, P.y, P.z, 0, P.y * 0.9, 0); }
    for (let k = 0; k < N; k++) { const a = b + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
// a whole capsule in one mesh (for the fruit hanging in the canopy)
const capsuleWholeGeo = (() => { const g = new THREE.SphereGeometry(1, 64, 24), p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), P = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i); const phi = Math.atan2(P.z, -P.x), w = ((phi / SEG_PHI) % 1 + 1) % 1 - 0.5; shapeCapsule(P, w); p.setXYZ(i, P.x, P.y, P.z);
    const k = 1 - 0.5 * sstep(0.32, 0.5, Math.abs(w)); col.set([k, k, k], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
// a flat seed: a rounded, flattened disc, slightly pointed at one end
export const seedGeo = (() => { const g = new THREE.SphereGeometry(1, 24, 16), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (1 + 0.15 * y), y * 1.1, z * 0.22); } g.computeVertexNormals(); return g; })();
export const GREEN = "#7cb342", BROWN = "#7a5230";
export type Capsule = { root: THREE.Group; body: THREE.Group; segs: THREE.Group[]; seeds: THREE.Mesh[]; mat: THREE.MeshPhysicalMaterial; stalk: THREE.Mesh;
  set: (o: { ripe?: number; open?: number; seedT?: number; seedOn?: boolean; f?: number }) => void; seedDir: THREE.Vector3[] };
export const buildCapsule = (seed = 4701): Capsule => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mat = new THREE.MeshPhysicalMaterial({ color: GREEN, vertexColors: true, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const wallMat = matte("#e9dcb8", 0.8), seedMat = new THREE.MeshPhysicalMaterial({ color: "#d9c49a", roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const r = rand(seed), segs: THREE.Group[] = [], seeds: THREE.Mesh[] = [], seedDir: THREE.Vector3[] = [], spin: number[][] = [];
  for (let i = 0; i < NSEG; i++) { const g = new THREE.Group(); g.rotation.y = i * SEG_PHI; const s = mesh(segGeo, mat); s.castShadow = true; s.receiveShadow = true; g.add(s); g.add(mesh(wallGeo, wallMat)); body.add(g); segs.push(g);
    const c = (i + 0.5) * SEG_PHI, dir = V(-Math.cos(c), 0, Math.sin(c)).applyAxisAngle(V(0, 1, 0), 0); seedDir.push(dir);
    const sd = mesh(seedGeo, seedMat); sd.scale.setScalar(0.26); sd.castShadow = true; root.add(sd); seeds.push(sd); spin.push([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, 0.6 + r() * 0.8, (r() - 0.5) * 0.5, 0.8 + r() * 0.5]); }
  const stalkMat = matte("#5b4630", 0.7), stalk = mesh(cyl(0.05, 0.08, 0.7, 12), stalkMat); stalk.position.y = 0.85; root.add(stalk);
  const nub = mesh(sphere(0.09, 16, 12), stalkMat); nub.position.y = -0.42; root.add(nub);
  const G = lin(GREEN), Bn = lin(BROWN), M = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3();
  const set: Capsule["set"] = ({ ripe = 0, open = 0, seedT = 0, seedOn = false, f = 0 }) => {
    mat.color.copy(G).lerp(Bn, ripe); mat.roughness = 0.42 + 0.35 * ripe; mat.clearcoat = 0.6 * (1 - ripe) + 0.15; body.scale.setScalar(1 - 0.04 * ripe);
    segs.forEach((g, i) => { const d = seedDir[i].clone().applyAxisAngle(V(0, 1, 0), i * SEG_PHI * 0 ), o = open * (0.5 + 0.08 * Math.sin(i * 2.3)); void d;
      const c = (i + 0.5) * SEG_PHI, dir = V(-Math.cos(c), 0, Math.sin(c));
      g.position.copy(dir).multiplyScalar(o * 1.2).add(V(0, -0.25 * o * o + 0.1 * o * Math.sin(i * 1.7), 0));
      g.rotation.set(0, i * SEG_PHI, 0); ax.set(dir.z, 0, -dir.x); q.setFromAxisAngle(ax, -0.9 * o * (0.8 + 0.3 * Math.sin(i))); g.quaternion.premultiply(q); });
    seeds.forEach((sd, i) => { const c = (i + 0.5) * SEG_PHI, dir = V(-Math.cos(c), 0, Math.sin(c)), [a, b, e, sp, up, vel] = spin[i];
      sd.visible = seedOn || open > 0.02; const t = seedT, dist = 0.45 + t * vel * 1.6, y = (up + 0.15) * t * 1.6 - 0.35 * t * t;
      sd.position.copy(dir).multiplyScalar(dist).add(V(0, y, 0));
      M.makeRotationFromEuler(new THREE.Euler(a * t * sp * 3, b * t * sp * 3 + c, e * t * sp * 3)); sd.quaternion.setFromRotationMatrix(M);
      if (t <= 0) { sd.rotation.set(0, Math.PI / 2 - c, Math.PI / 2); sd.position.copy(dir).multiplyScalar(0.45); } });
    void f; };
  set({});
  return { root, body, segs, seeds, mat, stalk, set, seedDir };
};

// ---------------------------------------------------------------- the TWIG (a leafy branch tip for the close-ups)
export type Twig = { root: THREE.Group; capA: Capsule; capB: Capsule; leaves: THREE.Group };
export const buildTwig = (): Twig => {
  const root = new THREE.Group(), barkM = matte("#6e5a46", 0.8), stalkM = matte("#8a7a3a", 0.7), lm = leafMat();
  const pts = [V(-3.2, 1.9, -0.6), V(-1.6, 1.55, -0.2), V(0, 1.45, 0), V(1.6, 1.6, -0.4), V(3.0, 2.0, -1.0)];
  const br = mesh(tubeAlong(pts, 0.11, 0.05, 40, 12), barkM); root.add(br);
  // a few small prickles on the branch
  const pg = new THREE.ConeGeometry(0.03, 0.09, 8); pg.translate(0, 0.045, 0); const pm = glossy("#2d2520", 0.45);
  const curve = new THREE.CatmullRomCurve3(pts), r = rand(4711);
  for (let i = 0; i < 26; i++) { const t = r(), P = curve.getPointAt(t), T = curve.getTangentAt(t), n = V(0, 1, 0).applyAxisAngle(T, r() * TAU); const c = mesh(pg, pm); c.position.copy(P).addScaledVector(n, 0.09 * (1 - t * 0.5)); c.quaternion.setFromUnitVectors(V(0, 1, 0), n); root.add(c); }
  const leaves = new THREE.Group(); root.add(leaves);
  const LS: [number, number, number, number, number, number][] = [[-2.6, 0.3, 1.3, 1.6, 0.4, 2.2], [-1.2, -0.2, 1.1, 1.8, 0.1, 1.0], [0.4, 0.1, 1.2, 1.7, -0.4, 0.6], [1.5, 0.4, 1.0, 1.5, 0.6, -0.4], [2.5, 0.0, 1.2, 1.7, -0.2, -1.6],
    [-0.6, 0.7, 0.9, 1.4, 2.6, 0.2], [1.0, 0.9, 0.8, 1.3, 3.4, -0.6], [-2.0, 0.8, 1.0, 1.5, 3.0, 1.5]];
  for (const [t, tilt, stalk, len, yaw, roll] of LS) { const P = curve.getPointAt((t + 3.2) / 6.2), g = leafOnStalk(len, stalk, lm, stalkM); g.position.copy(P); g.rotation.set(tilt - 0.9, yaw, roll * 0.3); leaves.add(g); }
  const capA = buildCapsule(4702), capB = buildCapsule(4703);
  capA.root.position.set(-0.15, 0.5, 0.25); capB.root.position.set(1.7, 0.6, -0.9); capB.root.scale.setScalar(0.85); capB.set({ ripe: 1 });
  root.add(capA.root, capB.root); shadowAll(root);
  return { root, capA, capB, leaves };
};

// ---------------------------------------------------------------- the GROUND and the JUNGLE
export const TREE_AT = V(0, 0, 0);
const gN = noise3(4720);
const PATH = [V(13, 0, 13), V(9, 0, 9.5), V(7.2, 0, 6.6), V(7.8, 0, 3), V(11, 0, -1), V(15, 0, -3)].map((p) => new THREE.Vector2(p.x, p.z));
const pathDist = (x: number, z: number) => { let d = 1e9; for (let i = 0; i < PATH.length - 1; i++) { const a = PATH[i], b = PATH[i + 1], ab = b.clone().sub(a), t = Math.max(0, Math.min(1, (x - a.x) * ab.x / ab.lengthSq() + (z - a.y) * ab.y / ab.lengthSq())); d = Math.min(d, Math.hypot(x - a.x - ab.x * t, z - a.y - ab.y * t)); } return d; };
export const groundH = (x: number, z: number) => 0.6 * (gN(x * 0.09 + 3, z * 0.09 + 3, 0.5, 3) - 0.5) * sstep(1.5, 6, Math.hypot(x, z)) + 0.04 * Math.sin(x * 1.3) * Math.cos(z * 1.1);
export const VIEW = V(7.4, 0, 6.9);                                 // Mike's distant spot on the trail
export const PATCH_AT = V(-7, 0, 7);                                // the forest-floor patch where seedlings grow
const CLEAR: [number, number, number][] = [[PATCH_AT.x, PATCH_AT.z, 2.6], [VIEW.x, VIEW.z, 3.2], [10.5, 11.2, 7.5], [8.3, 4.4, 5], [13.2, -1.6, 6.5], [11.4, -5.0, 2.2]];
export type Jungle = { root: THREE.Group; floor: THREE.Mesh; shafts: THREE.Mesh[]; motes: THREE.Points; under: THREE.InstancedMesh; trees: THREE.Group };
export const buildJungle = (dot: THREE.Texture): Jungle => {
  const root = new THREE.Group(), r = rand(4721);
  const g = new THREE.PlaneGeometry(140, 140, 280, 280); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const moss = lin("#4d6b26"), soil = lin("#6b4a2a"), lit = lin("#8a6a3a"), trail = lin("#b58d5a");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundH(x, z)); const k = gN(x * 0.4, z * 0.4, 2.5, 3), k2 = gN(x * 1.7, z * 1.7, 0.7, 2);
    c.copy(soil).lerp(moss, sstep(0.35, 0.7, k)).lerp(lit, 0.3 * sstep(0.5, 0.8, k2)).lerp(trail, 0.85 * (1 - sstep(0.55, 1.0, pathDist(x, z)))); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const floor = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); floor.receiveShadow = true; root.add(floor);
  // leaf litter
  const NL = 2600, litter = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2).scale(0.5, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), NL);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < NL; i++) { const a = r() * TAU, d = 1.2 + Math.pow(r(), 0.7) * 26, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.06 + r() * 0.09; e.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3); q.setFromEuler(e);
    M.compose(V(x, groundH(x, z) + 0.012, z), q, V(s, s, s)); litter.setMatrixAt(i, M); litter.setColorAt(i, lin(["#8a5a2a", "#a8742e", "#6e4a24", "#c08a3a", "#5e6a2a"][i % 5])); }
  litter.receiveShadow = true; root.add(litter);
  // understory: clumps of broad leaves
  const lm = leafMat(), NU = 150 * 6, under = new THREE.InstancedMesh(leafGeo, lm, NU); let u = 0;
  for (let k = 0; k < 150; k++) { const a = r() * TAU, d = 4 + Math.pow(r(), 0.6) * 22, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pathDist(x, z) < 1.2 || CLEAR.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr)) continue;
    const s0 = 0.45 + r() * 0.6;
    for (let j = 0; j < 6; j++) { const yaw = (j / 6) * TAU + r() * 0.5; e.set(-0.55 - r() * 0.45, yaw, 0, "YXZ"); q.setFromEuler(e); M.compose(V(x, groundH(x, z), z), q, V(s0, s0, s0).multiplyScalar(0.8 + r() * 0.4)); under.setMatrixAt(u, M);
      under.setColorAt(u, lin(["#9fd36a", "#7fc04e", "#b6dc7a", "#8cc85a"][(k + j) % 4])); u++; } }
  under.count = u; under.castShadow = true; under.receiveShadow = true; root.add(under);
  // background trees
  const trees = new THREE.Group(); root.add(trees);
  const blobGeo = (() => { const g2 = new THREE.IcosahedronGeometry(1, 4), pp = g2.attributes.position as THREE.BufferAttribute, n = noise3(4722);
    for (let i = 0; i < pp.count; i++) { const v = V(pp.getX(i), pp.getY(i), pp.getZ(i)), k = 1 + 0.22 * (n(v.x * 1.6 + 4, v.y * 1.6 + 4, v.z * 1.6 + 4, 3) - 0.5); pp.setXYZ(i, v.x * k, v.y * k * 0.8, v.z * k); } g2.computeVertexNormals(); return g2; })();
  const cm = ["#3f7d2a", "#4f8f30", "#2f6a24", "#5c9a3a", "#3a7430"].map((cc) => new THREE.MeshStandardMaterial({ color: cc, roughness: 0.75 })), tm = matte("#6f6658", 0.9);
  for (let k = 0; k < 34; k++) { const a = r() * TAU, d = 12 + r() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pathDist(x, z) < 2.5) continue; if (CLEAR.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + 3)) continue; const h = 7 + r() * 8, t = new THREE.Group();
    const tr = mesh(cyl(0.18 + r() * 0.12, 0.35 + r() * 0.2, h, 14), tm); tr.position.y = h / 2; t.add(tr);
    const nb = 3 + Math.floor(r() * 3); for (let j = 0; j < nb; j++) { const b2 = mesh(blobGeo, cm[(k + j) % cm.length]), s = 1.6 + r() * 1.6; b2.scale.set(s, s * 0.8, s); b2.position.set((r() - 0.5) * 2.6, h + (r() - 0.3) * 1.4, (r() - 0.5) * 2.6); t.add(b2); }
    t.position.set(x, groundH(x, z), z); t.rotation.y = r() * TAU; trees.add(t); }
  shadowAll(trees);
  // light shafts
  const shaftTex = dataTex(4, 64, (d) => { const c2 = lin("#fff1c4"); for (let y = 0; y < 64; y++) for (let x = 0; x < 4; x++) put(d, (y * 4 + x) * 4, c2, Math.pow(Math.sin((y / 63) * Math.PI), 1.5)); });
  const shafts = [[-3, 4.5, -2, 1.4], [3.5, 5, 3, 1.1], [-6.5, 5, 6.5, 1.5], [6, 5, 7.5, 1.0], [1, 5, -6, 1.3], [-9, 5, 1, 1.2]].map(([x, y, z, rr]) => {
    const m = mesh(new THREE.CylinderGeometry(rr * 0.55, rr, 11, 24, 1, true), new THREE.MeshBasicMaterial({ map: shaftTex, color: "#ffe6a8", transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    m.position.set(x, y, z); m.rotation.set(0.25, 0, -0.3); root.add(m); return m; });
  const NM = 700, mp = new Float32Array(NM * 3); for (let i = 0; i < NM; i++) mp.set([(r() - 0.5) * 30, 0.2 + r() * 6, (r() - 0.5) * 30], i * 3);
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ size: 0.05, map: dot, color: "#ffe9a8", transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); root.add(motes);
  return { root, floor, shafts, motes, under, trees };
};

// ---------------------------------------------------------------- the SANDBOX TREE
export type Tree = { root: THREE.Group; trunk: THREE.Mesh; prickles: THREE.InstancedMesh; canopy: THREE.Group; fruits: THREE.Mesh[]; H: number };
export const buildTree = (o: { seed?: number; scale?: number; young?: boolean } = {}): Tree => {
  const r = rand(o.seed ?? 4730), root = new THREE.Group(), H = o.young ? 4.2 : 8.5, R0 = o.young ? 0.22 : 0.5, bn = noise3((o.seed ?? 4730) + 1);
  const g = new THREE.CylinderGeometry(1, 1, H, 40, 48, true); g.translate(0, H / 2, 0); const p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const rAt = (y: number, a: number) => R0 * (1 - 0.45 * (y / H)) * (1 + (o.young ? 0.25 : 0.8) * Math.exp(-y / 0.6) * (0.6 + 0.4 * Math.abs(Math.cos(2.5 * a)))) * (1 + 0.05 * (bn(Math.cos(a) * 2, y * 0.8, Math.sin(a) * 2, 3) - 0.5));
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), rr = rAt(y, a); p.setXYZ(i, Math.cos(a) * rr, y, Math.sin(a) * rr);
    const k = bn(a * 3, y * 2.5, 0.3, 3); c.set("#857868").lerp(lin("#5e5446"), sstep(0.4, 0.7, k)).lerp(lin("#9a8e7c"), 0.3 * sstep(0.6, 0.85, bn(a * 9, y * 9, 1.1, 2))); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const trunk = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); trunk.castShadow = true; trunk.receiveShadow = true; root.add(trunk);
  // prickles: dark cones all over the trunk
  const NP = o.young ? 260 : 900, pg = new THREE.ConeGeometry(0.06, 0.2, 10); pg.translate(0, 0.08, 0);
  const prickles = new THREE.InstancedMesh(pg, glossy("#2a2420", 0.4), NP), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < NP; i++) { const y = 0.25 + Math.pow(r(), 0.9) * (H - 0.6), a = r() * TAU, rr = rAt(y, a), n = V(Math.cos(a), 0.15, Math.sin(a)).normalize(), s = (0.6 + r() * 0.7) * (o.young ? 0.6 : 1) * (1 - 0.35 * y / H);
    q.setFromUnitVectors(V(0, 1, 0), n); M.compose(V(Math.cos(a) * rr * 0.97, y, Math.sin(a) * rr * 0.97), q, V(s, s, s)); prickles.setMatrixAt(i, M); }
  prickles.castShadow = true; root.add(prickles);
  // branches and the canopy
  const canopy = new THREE.Group(); root.add(canopy); const barkM = matte("#7a6c5c", 0.85), lm = leafMat(), fruits: THREE.Mesh[] = [];
  const nB = o.young ? 4 : 7, tips: THREE.Vector3[] = [];
  for (let b = 0; b < nB; b++) { const a = (b / nB) * TAU + r() * 0.4, y0 = H * (0.72 + 0.2 * r()), L = (o.young ? 1.6 : 3.4) * (0.8 + 0.4 * r());
    const pts = [V(0, y0, 0), V(Math.cos(a) * L * 0.4, y0 + L * 0.35, Math.sin(a) * L * 0.4), V(Math.cos(a) * L, y0 + L * 0.55 + r() * 0.4, Math.sin(a) * L)];
    canopy.add(mesh(tubeAlong(pts, R0 * 0.45, R0 * 0.12, 24, 10), barkM)); tips.push(pts[2]); }
  tips.push(V(0, H + (o.young ? 0.9 : 1.6), 0));
  const NLv = (o.young ? 110 : 260) * tips.length, leaves = new THREE.InstancedMesh(leafGeo, lm, NLv), e = new THREE.Euler(); let k = 0;
  const blob = new THREE.MeshStandardMaterial({ color: "#2f6420", roughness: 0.8 });
  for (const tp of tips) { const CR = (o.young ? 1.0 : 2.1) * (0.85 + 0.3 * r()), fill = mesh(sphere(CR * 0.78, 24, 16), blob); fill.position.copy(tp); fill.scale.set(1, 0.62, 1); canopy.add(fill);
    for (let j = 0; j < NLv / tips.length; j++) { const u = r() * TAU, v = Math.acos(1 - 1.6 * r()), rr = CR * (0.75 + 0.3 * r()), d = V(Math.sin(v) * Math.cos(u), Math.cos(v) * 0.62, Math.sin(v) * Math.sin(u));
      const P = tp.clone().addScaledVector(d, rr); e.set(-0.6 - r() * 0.9, Math.atan2(d.x, d.z) + (r() - 0.5) * 1.2, (r() - 0.5) * 0.6, "YXZ"); q.setFromEuler(e); const s = (o.young ? 0.45 : 0.75) * (0.75 + 0.5 * r());
      M.compose(P, q, V(s, s, s)); leaves.setMatrixAt(k, M); leaves.setColorAt(k, lin(["#9ed36a", "#86c457", "#b4dd7c", "#74b44c", "#a6d870"][k % 5])); k++; }
    if (!o.young) for (let j = 0; j < 2; j++) { const u = r() * TAU, fp = tp.clone().add(V(Math.cos(u) * CR * 0.75, -CR * 0.5 - 0.15, Math.sin(u) * CR * 0.75)), ripe = r();
      const fr = mesh(capsuleWholeGeo, new THREE.MeshPhysicalMaterial({ color: lin(GREEN).lerp(lin(BROWN), ripe > 0.5 ? 0.85 : 0.1), vertexColors: true, roughness: 0.55, clearcoat: 0.4 })); fr.scale.setScalar(0.22); fr.position.copy(fp); canopy.add(fr); fruits.push(fr);
      const st = mesh(cyl(0.015, 0.02, 0.3, 6), barkM); st.position.copy(fp).add(V(0, 0.26, 0)); canopy.add(st); } }
  leaves.count = k; leaves.castShadow = true; leaves.receiveShadow = true; canopy.add(leaves);
  shadowAll(canopy);
  root.scale.setScalar(o.scale ?? 1);
  return { root, trunk, prickles, canopy, fruits, H };
};

// ---------------------------------------------------------------- the MONITOR (a remote viewing screen; an icon, no text)
const MON_TEX = dataTex(320, 200, (d) => { const c = new THREE.Color(), bg = lin("#0d2a3a"), ln = lin("#7fe7ff"), br = lin(BROWN), sd = lin("#f0dca8");
  for (let y = 0; y < 200; y++) for (let x = 0; x < 320; x++) { c.copy(bg).lerp(lin("#164056"), y / 200);
    const cx = 160, cy = 104, dx = x - cx, dy = (y - cy) / 0.62, rr = Math.hypot(dx, dy), a = Math.atan2(dy, dx), seg = ((a / (TAU / 12)) % 1 + 1) % 1;
    const R = 44 * (0.86 + 0.14 * Math.cos((seg - 0.5) * Math.PI));
    if (rr < R + 8 * Math.abs(Math.cos(a * 6)) * 0.0 && Math.abs(seg - 0.5) < 0.42) c.copy(br).multiplyScalar(0.9 + 0.3 * Math.cos((seg - 0.5) * Math.PI));
    for (let s = 0; s < 6; s++) { const sa = (s / 6) * TAU + 0.3, sx = cx + Math.cos(sa) * 78, sy = cy + Math.sin(sa) * 50; if (Math.hypot((x - sx) / 1.6, y - sy) < 6) c.copy(sd); const t = (Math.hypot(x - cx, y - cy) - 54) / 18, la = Math.atan2(y - cy, x - cx); if (t > 0 && t < 1 && Math.abs(((la - sa + Math.PI) % TAU + TAU) % TAU - Math.PI) < 0.03) c.lerp(ln, 0.8); }
    if (Math.hypot(x - 22, y - 20) < 6) c.set("#ff5a5a");
    if (x < 4 || x > 315 || y < 4 || y > 195) c.copy(ln).multiplyScalar(0.6); put(d, (y * 320 + x) * 4, c); } });
export type Monitor = { root: THREE.Group; screen: THREE.Mesh };
const buildMonitor = (): Monitor => { const root = new THREE.Group(), navy = glossy("#1d2a44", 0.35), teal = glossy("#1fb3a6", 0.3);
  const leg = mesh(cyl(0.035, 0.05, 0.9, 12), navy); leg.position.y = 0.45; root.add(leg); const base = mesh(cyl(0.22, 0.26, 0.05, 24), navy); base.position.y = 0.025; root.add(base);
  const frame = mesh(rbox(0.96, 0.64, 0.07, 0.05), navy); frame.position.y = 1.18; frame.rotation.x = -0.15; root.add(frame);
  const screen = mesh(new THREE.PlaneGeometry(0.86, 0.54), new THREE.MeshBasicMaterial({ map: MON_TEX, toneMapped: false })); screen.position.set(0, 0, 0.037); frame.add(screen);
  const ant = mesh(cyl(0.008, 0.008, 0.22, 6), navy); ant.position.set(0.38, 0.4, 0); frame.add(ant); const bulb = mesh(sphere(0.025, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd34a").multiplyScalar(2), toneMapped: false })); bulb.position.set(0.38, 0.52, 0); frame.add(bulb);
  const trim = mesh(rbox(0.98, 0.05, 0.08, 0.02), teal); trim.position.y = -0.33; frame.add(trim);
  shadowAll(root); return { root, screen }; };

// ---------------------------------------------------------------- the GAUGE (a fictional educational display; no digits)
export type Gauge = { root: THREE.Group; needle: THREE.Group; setNeedle: (k: number) => void; seedIcon: THREE.Mesh; glow: THREE.Mesh };
const ARC0 = Math.PI * 1.1, ARC = Math.PI * 1.2;   // the arc runs from lower-left over the top to lower-right
const buildGauge = (): Gauge => { const root = new THREE.Group(), navy = glossy("#17233c", 0.4), teal = glossy("#1fb3a6", 0.3), wood = matte("#9a7448", 0.7);
  const board = mesh(rbox(2.3, 1.75, 0.12, 0.12), navy); board.position.y = 1.55; root.add(board);
  const rim = mesh(rbox(2.4, 1.85, 0.08, 0.14), teal); rim.position.set(0, 1.55, -0.03); root.add(rim);
  for (const x of [-0.85, 0.85]) { const l = mesh(cyl(0.05, 0.06, 0.8, 12), wood); l.position.set(x, 0.4, 0); root.add(l); }
  const face = new THREE.Group(); face.position.set(0.2, 1.42, 0.07); root.add(face);
  const cols = ["#5fd068", "#b8e04a", "#ffd34a", "#ffa63a", "#ff7a4a"];
  cols.forEach((cc, i) => { const t = mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 32, ARC / cols.length - 0.02), glossy(cc, 0.3)); t.rotation.z = ARC0 - ARC * (i + 1) / cols.length + 0.01 - ARC0 + (Math.PI / 2 + ARC / 2) - ARC * 0; face.add(t); });
  // place the arc pieces so they run from angle (90° + ARC/2) down to (90° - ARC/2), clockwise
  face.children.forEach((t, i) => { (t as THREE.Mesh).rotation.z = Math.PI / 2 + ARC / 2 - (ARC * (i + 1)) / cols.length + 0.01; });
  for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + ARC / 2 - (ARC * i) / 10, tk = mesh(rbox(0.025, i % 5 === 0 ? 0.13 : 0.08, 0.02, 0.008), glossy("#e9f4ff", 0.3)); tk.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.02); tk.rotation.z = a - Math.PI / 2; face.add(tk); }
  const needle = new THREE.Group(); face.add(needle); const nd = mesh(rbox(0.04, 0.56, 0.03, 0.015), glossy("#ff5a4a", 0.25)); nd.position.y = 0.26; needle.add(nd);
  const hub = mesh(sphere(0.07, 20, 14), glossy("#e9f4ff", 0.2)); hub.position.z = 0.03; face.add(hub);
  const glow = mesh(new THREE.CircleGeometry(0.9, 48), new THREE.MeshBasicMaterial({ map: dotTexture(), color: "#ffb44a", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glow.position.z = 0.015; face.add(glow);
  const seedIcon = mesh(seedGeo, glossy("#e8d3a4", 0.35)); seedIcon.scale.set(0.16, 0.16, 0.16); seedIcon.position.set(-0.82, 1.05, 0.12); root.add(seedIcon);
  const setNeedle = (k: number) => { needle.rotation.z = ARC / 2 - ARC * k; };
  setNeedle(0); shadowAll(root); return { root, needle, setNeedle, seedIcon, glow }; };

// ---------------------------------------------------------------- the BARS (average ~61 % of the exceptional one)
export type Bars = { root: THREE.Group; a: THREE.Mesh; b: THREE.Mesh; set: (ka: number, kb: number) => void; HB: number };
const buildBars = (): Bars => { const root = new THREE.Group(), HB = 1.9;
  const base = mesh(rbox(2.4, 0.12, 1.0, 0.05), glossy("#17233c", 0.4)); base.position.y = 0.06; root.add(base);
  const geo = rbox(0.62, 1, 0.62, 0.08); geo.translate(0, 0.5, 0);
  const a = mesh(geo, glossy("#3fc6a8", 0.3)); a.position.set(-0.55, 0.12, 0); root.add(a);
  const b = mesh(geo, glossy("#ffa63a", 0.3)); b.position.set(0.55, 0.12, 0); root.add(b);
  const set = (ka: number, kb: number) => { a.scale.set(1, Math.max(1e-3, HB * 0.61 * ka), 1); b.scale.set(1, Math.max(1e-3, HB * kb), 1); a.visible = ka > 0.002; b.visible = kb > 0.002; };
  set(1, 1); shadowAll(root); return { root, a, b, set, HB }; };

// ---------------------------------------------------------------- the PATCH (seeds apart on the floor, a few seedlings)
export type Patch = { root: THREE.Group; seeds: THREE.Mesh[]; sprouts: THREE.Group[]; pools: THREE.Mesh[]; grow: (ks: number[]) => void; spots: THREE.Vector3[] };
const buildPatch = (dot: THREE.Texture): Patch => { const root = new THREE.Group(), r = rand(4740), sm = glossy("#d9c49a", 0.45), stemM = matte("#6fae3a", 0.6), lm = leafMat();
  const spots: THREE.Vector3[] = [], seeds: THREE.Mesh[] = [], sprouts: THREE.Group[] = [], pools: THREE.Mesh[] = [];
  for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + r() * 0.35, d = 0.9 + r() * 2.4, x = Math.cos(a) * d, z = Math.sin(a) * d; spots.push(V(x, 0, z));
    const s = mesh(seedGeo, sm); s.scale.setScalar(0.09); s.rotation.set(Math.PI / 2 + (r() - 0.5) * 0.3, 0, r() * TAU); s.position.set(x, 0.025, z); root.add(s); seeds.push(s); }
  for (const i of [1, 4, 7, 10]) { const g = new THREE.Group(), P = spots[i]; g.position.set(P.x + 0.05, 0.02, P.z);
    const stem = mesh(tubeAlong([V(0, 0, 0), V(0.02, 0.18, 0), V(-0.01, 0.36, 0.01), V(0, 0.5, 0)], 0.022, 0.014, 16, 8), stemM); g.add(stem);
    for (const sgn of [-1, 1]) { const c = mesh(leafGeo, lm); c.scale.set(0.22, 0.22, 0.22); c.position.set(0, 0.5, 0); c.rotation.set(-1.15, sgn > 0 ? Math.PI / 2 : -Math.PI / 2, 0, "YXZ"); g.add(c); }
    const tl = mesh(leafGeo, lm); tl.scale.setScalar(0.3); tl.position.set(0, 0.5, 0); tl.rotation.set(-0.35, 0.4, 0, "YXZ"); g.add(tl);
    root.add(g); sprouts.push(g);
    const pool = mesh(new THREE.CircleGeometry(0.7, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dot, color: "#ffe6a0", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); pool.position.set(P.x, 0.03, P.z); root.add(pool); pools.push(pool); }
  const grow = (ks: number[]) => sprouts.forEach((g, i) => { const k = ks[i] ?? 0; g.visible = k > 0.01; g.scale.set(0.6 + 0.4 * k, Math.max(0.01, k), 0.6 + 0.4 * k); (pools[i].material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.min(1, k * 2.5); });
  grow([]); shadowAll(root); return { root, seeds, sprouts, pools, grow, spots }; };

// ---------------------------------------------------------------- the SIGN (a "look, don't touch" pictogram; no text)
const SIGN_TEX = dataTex(256, 192, (d) => { const c = new THREE.Color(), bg = lin("#2f7a46"), wh = lin("#fbf6e8"), red = lin("#ff5a4a"), br = lin("#8a5a32");
  for (let y = 0; y < 192; y++) for (let x = 0; x < 256; x++) { c.copy(bg);
    if (x < 10 || x > 245 || y < 10 || y > 181) c.copy(wh);
    // left: an eye (look)
    const ex = (x - 70) / 42, ey = (y - 96) / 22; if (ex * ex + ey * ey < 1 && Math.abs(ey) < 1 - 0.0 ) { c.copy(wh); if (Math.hypot(x - 70, y - 96) < 13) c.set("#1d2a44"); if (Math.hypot(x - 66, y - 91) < 4) c.copy(wh); }
    // right: a capsule with a red circle-slash (don't touch)
    const cx = 178, cy = 96, dx = x - cx, dy = (y - cy) / 0.7, rr = Math.hypot(dx, dy), a = Math.atan2(dy, dx), seg = ((a / (TAU / 10)) % 1 + 1) % 1;
    if (rr < 30 * (0.86 + 0.14 * Math.cos((seg - 0.5) * Math.PI)) && Math.abs(seg - 0.5) < 0.43) c.copy(br);
    const ring = Math.hypot(x - cx, y - cy); if (ring > 44 && ring < 54) c.copy(red);
    const sl = Math.abs((x - cx) * 0.7071 + (y - cy) * 0.7071); if (ring < 48 && sl < 5) c.copy(red);
    put(d, (y * 256 + x) * 4, c); } });
export type Sign = { root: THREE.Group };
const buildSign = (): Sign => { const root = new THREE.Group(), wood = matte("#8a6438", 0.75);
  for (const x of [-0.5, 0.5]) { const p = mesh(rbox(0.09, 1.4, 0.09, 0.03), wood); p.position.set(x, 0.7, 0); root.add(p); }
  const bd = mesh(rbox(1.25, 0.9, 0.07, 0.04), wood); bd.position.y = 1.15; root.add(bd);
  const face = mesh(new THREE.PlaneGeometry(1.12, 0.8), new THREE.MeshStandardMaterial({ map: SIGN_TEX, roughness: 0.6 })); face.position.set(0, 1.15, 0.037); root.add(face);
  shadowAll(root); return { root }; };

// ---------------------------------------------------------------- the DECK (a wooden viewing deck)
export type Deck = { root: THREE.Group };
const buildDeck = (): Deck => { const root = new THREE.Group(), r = rand(4750), wm = ["#a8784a", "#9a6c40", "#b4845a"].map((c) => matte(c, 0.7)), post = matte("#7a5430", 0.75);
  for (let i = 0; i < 12; i++) { const b = mesh(rbox(0.26, 0.08, 2.4, 0.02), wm[i % 3]); b.position.set(-1.5 + i * 0.275, 0.5 + (r() - 0.5) * 0.004, 0); root.add(b); }
  for (const [x, z] of [[-1.55, -1.1], [1.55, -1.1], [-1.55, 1.1], [1.55, 1.1]]) { const p = mesh(rbox(0.12, 1.5, 0.12, 0.03), post); p.position.set(x, 0.75, z); root.add(p); }
  for (const z of [-1.1]) for (const y of [0.95, 1.4]) { const rl = mesh(rbox(3.2, 0.07, 0.07, 0.02), post); rl.position.set(0, y, z); root.add(rl); }
  for (const x of [-1.55, 1.55]) for (const y of [0.95, 1.4]) { const rl = mesh(rbox(0.07, 0.07, 2.3, 0.02), post); rl.position.set(x, y, 0); root.add(rl); }
  shadowAll(root); return { root }; };

// ---------------------------------------------------------------- the WORLD
export type Props = { sparkles: THREE.Group; crack: THREE.Mesh };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; tree: Tree; young: Tree; twig: Twig; cap: Capsule; jungle: Jungle; monitor: Monitor; gauge: Gauge; bars: Bars; patch: Patch; sign: Sign; deck: Deck; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#b9cf8a"), 14, 60); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; c.set(y > 0.3 ? "#cfe6a0" : y > -0.05 ? "#ffe2a0" : "#4a5a24").multiplyScalar(1.1); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight("#ffd9a0", 2.4); key.position.set(-6, 10, 6); scene.add(key, key.target);
  softShadows(key, { size: 14, mapSize: 2048, far: 80 });
  const rimA = new THREE.DirectionalLight("#9dff8a", 1.4); rimA.position.set(5, 4, -6); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffc27a", 0.9); rimB.position.set(-5, 3, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#e6f4c0", "#4a3a1c", 0.9); scene.add(fill);
  const dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const jungle = buildJungle(dot), tree = buildTree(), young = buildTree({ seed: 4760, young: true }), twig = buildTwig(), cap = buildCapsule(4704);
  const monitor = buildMonitor(), gauge = buildGauge(), bars = buildBars(), patch = buildPatch(dot), sign = buildSign(), deck = buildDeck();
  shadowAll(cap.root);
  scene.add(jungle.root, tree.root, young.root, twig.root, cap.root, monitor.root, gauge.root, bars.root, patch.root, sign.root, deck.root);
  // a brief bright crack flash ring where a capsule splits (a dry "pop" accent, not fire)
  const crack = mesh(new THREE.RingGeometry(0.6, 1.0, 64), new THREE.MeshBasicMaterial({ map: dot, color: "#fff3c4", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false })); scene.add(crack);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff2b0", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffe27a", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, tree, young, twig, cap, jungle, monitor, gauge, bars, patch, sign, deck, props: { sparkles, crack } };
};

export type Name = "mike" | "tree" | "young" | "twig" | "cap" | "jungle" | "monitor" | "gauge" | "bars" | "patch" | "sign" | "deck" | "sparkles" | "crack";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, tree: w.tree.root, young: w.young.root, twig: w.twig.root, cap: w.cap.root, jungle: w.jungle.root, monitor: w.monitor.root,
    gauge: w.gauge.root, bars: w.bars.root, patch: w.patch.root, sign: w.sign.root, deck: w.deck.root, sparkles: P.sparkles, crack: P.crack };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
