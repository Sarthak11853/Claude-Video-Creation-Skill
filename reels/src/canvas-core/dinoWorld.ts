// THE WORLD of "Dinosaurs Found Holding Hands After 200 Million Years?!": characters and props built once (memo) and
// posed from the frame alone by dino.ts.
//
//   Plateosaurus  a Late Triassic sauropodomorph as a friendly 3D cartoon: a small head, a long neck and a long tail,
//                 big digitigrade hind legs (it walks on two), short forelimbs with a large thumb claw. Two of them
//                 (slightly different colours). Jointed: legs, neck, tail, jaw and arms are posed from the frame.
//   Slab          a clay slab with two fossil skeletons lying on their sides, overlapping: the forelimb of one crosses
//                 the other's body and the two hands lie close together, NOT clasped. Sediment layers can cover it.
//   Quarry        a modern terraced clay pit (strata bands), a trench where the slab lies, flags, string lines, tools.
//   Map           a stylised relief map of Switzerland on a board (no labels) with a locator pin in the north.
//   Land          a Late Triassic floodplain: bare soil and low moss, araucarian conifers, ferns, cycads, horsetails,
//                 pools, a sticky mud basin; no grass lawns, no flowers.
//   Lab           a palaeontology workbench: trays with sediment blocks and small fossil fragments (jaws with teeth,
//                 a wing bone, leg bones, vertebrae), a lamp.
//   Jaws          two big stylised jaw fragments with visibly different teeth, on two projectors.
//   Pterosaur     a small, long-tailed Triassic flying reptile: membrane wings on a very long fourth finger, no feathers.
//                 Coloured ones for the floodplain, hologram ones over the jaws. Illustrative: no exact species anatomy.
//   Museum        a gallery: a plinth for the slab and a big diorama window that holds the floodplain in miniature.
// ALL OF IT IS AN ARTIST'S IMPRESSION. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3 } from "./cleoWorld";
import { fresnel } from "./shrimpWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
export const haloM = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#d6f6ff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const cone = (r: number, h: number, s = 16) => new THREE.ConeGeometry(r, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const put = <O extends THREE.Object3D>(parent: THREE.Object3D, o: O) => { parent.add(o); return o; };
const at = <O extends THREE.Object3D>(o: O, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
export const placeRod = (o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => {
  const d = b.clone().sub(a), L = Math.max(1e-4, d.length()); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.scale.set(1, L, 1);
};
/** a hologram projector: a low disc, a glowing ring and a faint beam */
const projector = (color: THREE.ColorRepresentation) => {
  const g = new THREE.Group();
  g.add(at(mesh(cyl(0.5, 0.56, 0.1, 48), glossy("#1a2c4a", 0.3)), 0, 0.05, 0));
  const ring = mesh(new THREE.TorusGeometry(0.51, 0.02, 8, 64), emissiveGlow(color, 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.1; g.add(ring);
  g.add(at(mesh(new THREE.CylinderGeometry(0.7, 0.5, 1.4, 48, 1, true), haloM(color, 0.05)), 0, 0.8, 0));
  shadowAll(g); return g;
};
/** a rock with noise-displaced vertices and vertex colours */
const rockGeo = (seed: number, detail: number, amp: number, cols: [string, string]) => {
  const n = noise3(seed);
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g);
  const pos = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(pos.count * 3), p = V(0, 0, 0), c = new THREE.Color(), A = new THREE.Color(cols[0]), B = new THREE.Color(cols[1]);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).normalize();
    const k = n(p.x * 2.2 + 5, p.y * 2.2 + 5, p.z * 2.2 + 5, 4), k2 = n(p.x * 9, p.y * 9, p.z * 9, 2), R = 1 + amp * (k - 0.5) * 2 + amp * 0.35 * (k2 - 0.5);
    pos.setXYZ(i, p.x * R, p.y * R, p.z * R); c.copy(A).lerp(B, Math.min(1, Math.max(0, (k2 - 0.35) * 2.2))); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
};
const vcol = (rough = 0.85) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough });

// ---------------------------------------------------------------- PLATEOSAURUS
export type Seg = { j: THREE.Group; end: THREE.Group };
/** a limb piece hanging down (-y) from its joint; rotation.z swings it forward (+x) */
const limb = (parent: THREE.Object3D, len: number, r1: number, r2: number, m: THREE.Material): Seg => {
  const j = new THREE.Group(); parent.add(j);
  j.add(at(mesh(cyl(r2, r1, len, 18), m), 0, -len / 2, 0)); j.add(mesh(sphere(r1, 20, 14), m));
  const end = new THREE.Group(); end.position.y = -len; j.add(end); return { j, end };
};
/** a neck or tail piece along +x (dir 1) or -x (dir -1), tapering from r1 to r2, with a darker band on top */
const link = (parent: THREE.Object3D, len: number, r1: number, r2: number, m: THREE.Material, dir: 1 | -1, band?: THREE.Material): Seg => {
  const j = new THREE.Group(); parent.add(j);
  const g = cyl(r2, r1, len, 20); g.rotateZ(-dir * Math.PI / 2); g.translate(dir * len / 2, 0, 0); j.add(mesh(g, m)); j.add(mesh(sphere(r1, 20, 14), m));
  if (band) { const rr = (r1 + r2) / 2, b = mesh(sphere(1, 16, 10), band); b.scale.set(len * 0.3, rr * 0.32, rr * 0.7); b.position.set(dir * len * 0.5, rr * 0.8, 0); j.add(b); }
  const end = new THREE.Group(); end.position.x = dir * len; j.add(end); return { j, end };
};
export type Leg = { thigh: Seg; shin: Seg; meta: Seg; foot: THREE.Group; side: number };
export type Arm = { up: Seg; fore: Seg; hand: THREE.Group; tip: THREE.Group; side: number };
export type PlateoPose = { walk?: number; browse?: number; struggle?: number; look?: number; lift?: number; armReach?: number };
export type Plateo = { root: THREE.Group; hip: THREE.Group; body: THREE.Group; neck: Seg[]; head: THREE.Group; jaw: THREE.Group; tail: Seg[]; legs: Leg[]; arms: Arm[]; set: (f: number, o?: PlateoPose) => void };
export const makePlateo = (skinC: string, stripeC: string, bellyC: string, seed: number): Plateo => {
  const skin = satin(skinC, 0.55), stripe = satin(stripeC, 0.6), belly = satin(bellyC, 0.6), claw = glossy("#f3ead2", 0.35), dark = glossy("#1b1410", 0.15), white = glossy("#ffffff", 0.2);
  const root = new THREE.Group(), hip = new THREE.Group(), body = new THREE.Group(); root.add(hip); hip.add(body);
  const torso = mesh(sphere(1, 56, 36), skin); torso.scale.set(1.3, 0.64, 0.56); torso.position.set(0.75, 0.04, 0); body.add(torso);
  const bel = mesh(sphere(1, 40, 24), belly); bel.scale.set(1.12, 0.47, 0.47); bel.position.set(0.85, -0.17, 0); body.add(bel);
  for (let i = 0; i < 7; i++) { const x = -0.38 + i * 0.36, q = Math.sqrt(Math.max(0, 1 - ((x - 0.75) / 1.3) ** 2)), s = mesh(sphere(1, 18, 12), stripe);
    s.scale.set(0.11, 0.07, 0.5 * q + 0.02); s.position.set(x, 0.04 + 0.64 * q - 0.035, 0); body.add(s); }
  // the neck and the head
  const neckBase = at(new THREE.Group(), 1.86, 0.2, 0); body.add(neckBase);
  const neck: Seg[] = []; let p: THREE.Object3D = neckBase;
  for (let i = 0; i < 6; i++) { const r1 = 0.34 - i * 0.032, s = link(p, 0.3, r1, r1 - 0.032, skin, 1, stripe); neck.push(s); p = s.end; }
  const head = new THREE.Group(); p.add(head);
  put(head, at(mesh(sphere(1, 32, 22), skin), 0.15, 0.03, 0)).scale.set(0.27, 0.16, 0.15);
  put(head, at(mesh(sphere(1, 32, 22), skin), 0.36, 0.0, 0)).scale.set(0.21, 0.1, 0.115);
  const jaw = at(new THREE.Group(), 0.06, -0.06, 0); head.add(jaw);
  put(jaw, at(mesh(sphere(1, 28, 16), belly), 0.21, -0.0, 0)).scale.set(0.27, 0.055, 0.1);
  for (const s of [-1, 1]) {
    head.add(at(mesh(sphere(0.052, 20, 14), white), 0.2, 0.09, s * 0.112));
    head.add(at(mesh(sphere(0.031, 16, 12), dark), 0.222, 0.095, s * 0.152));
    head.add(at(mesh(sphere(0.011, 8, 6), emissiveGlow("#ffffff", 1.2)), 0.235, 0.112, s * 0.172));
    head.add(at(mesh(sphere(0.016, 10, 8), dark), 0.52, 0.035, s * 0.05));
    const brow = at(mesh(sphere(1, 14, 10), stripe), 0.2, 0.145, s * 0.095); brow.scale.set(0.07, 0.02, 0.04); head.add(brow);
  }
  // the tail
  const tailBase = at(new THREE.Group(), -0.48, 0.08, 0); body.add(tailBase);
  const tail: Seg[] = []; p = tailBase;
  for (let i = 0; i < 12; i++) { const r1 = Math.max(0.03, 0.42 - i * 0.034), s = link(p, 0.3, r1, Math.max(0.02, r1 - 0.034), skin, -1, i % 2 ? undefined : stripe); tail.push(s); p = s.end; }
  // the legs: digitigrade, three forward toes with claws
  const legs: Leg[] = [];
  for (const side of [-1, 1]) {
    const hj = at(new THREE.Group(), 0.0, -0.12, side * 0.4); hip.add(hj);
    const haunch = mesh(sphere(1, 28, 20), skin); haunch.scale.set(0.46, 0.44, 0.27); haunch.position.set(0.02, 0.05, 0); hj.add(haunch);
    const thigh = limb(hj, 0.85, 0.3, 0.2, skin), shin = limb(thigh.end, 0.78, 0.17, 0.11, skin), meta = limb(shin.end, 0.42, 0.1, 0.075, skin);
    const foot = new THREE.Group(); meta.end.add(foot);
    put(foot, at(mesh(sphere(1, 16, 12), skin), 0.04, -0.03, 0)).scale.set(0.12, 0.06, 0.1);
    for (const k of [-1, 0, 1]) { const toe = at(new THREE.Group(), 0.04, -0.045, k * 0.045); toe.rotation.y = -k * 0.38; foot.add(toe);
      const tl = k === 0 ? 0.3 : 0.24, g = cyl(0.032, 0.055, tl, 12); g.rotateZ(-Math.PI / 2); g.translate(tl / 2, 0, 0); toe.add(mesh(g, skin));
      const c = mesh(cone(0.032, 0.09, 12), claw); c.rotation.z = -Math.PI / 2 - 0.25; c.position.set(tl + 0.03, -0.01, 0); toe.add(c); }
    legs.push({ thigh, shin, meta, foot, side });
  }
  // the short arms: a palm, three fingers and a big thumb claw
  const arms: Arm[] = [];
  for (const side of [-1, 1]) {
    const sh = at(new THREE.Group(), 1.55, -0.3, side * 0.36); body.add(sh);
    const up = limb(sh, 0.46, 0.11, 0.085, skin), fore = limb(up.end, 0.4, 0.08, 0.06, skin);
    const hand = new THREE.Group(); fore.end.add(hand);
    put(hand, at(mesh(sphere(1, 16, 12), skin), 0, -0.03, 0)).scale.set(0.06, 0.075, 0.05);
    for (const k of [-1, 0, 1]) { const fg = at(new THREE.Group(), 0, -0.07, k * 0.028); fg.rotation.x = k * 0.2; hand.add(fg);
      fg.add(at(mesh(cyl(0.02, 0.026, 0.11, 10), skin), 0, -0.055, 0)); put(fg, at(mesh(cone(0.02, 0.06, 10), claw), 0, -0.13, 0)).rotation.x = Math.PI; }
    const th = mesh(cone(0.034, 0.12, 12), claw); th.position.set(0.035, -0.07, -side * 0.045); th.rotation.set(Math.PI + side * 0.5, 0, 0.4); hand.add(th);
    const tip = at(new THREE.Group(), 0, -0.17, 0); hand.add(tip);
    arms.push({ up, fore, hand, tip, side });
  }
  shadowAll(root);
  const ph0 = seed * 1.7;
  const set = (f: number, o: PlateoPose = {}) => {
    const wk = o.walk ?? 0, br = o.browse ?? 0, st = o.struggle ?? 0, ph = f * 0.12 + ph0;
    let drop = 0;
    for (const L of legs) { const q = ph + (L.side > 0 ? Math.PI : 0), sw = Math.sin(q), lift = Math.max(0, Math.cos(q));
      const a1 = 0.3 + wk * 0.4 * sw + st * 0.08 * Math.sin(f / 7 + L.side), a2 = -0.78 - wk * 0.5 * lift, a3 = 0.55 + wk * 0.3 * lift;
      L.thigh.j.rotation.set(0, 0, a1); L.shin.j.rotation.set(0, 0, a2); L.meta.j.rotation.set(0, 0, a3); L.foot.rotation.set(0, 0, -(a1 + a2 + a3));
      drop = Math.max(drop, 0.85 * Math.cos(a1) + 0.78 * Math.cos(a1 + a2) + 0.42 * Math.cos(a1 + a2 + a3)); }
    hip.position.set(0, drop + 0.12 + 0.09 + (o.lift ?? 0) + wk * 0.04 * Math.cos(ph * 2), 0);
    body.rotation.set(0.05 * st * Math.sin(f / 7), 0, -0.05 + 0.05 * st * Math.sin(f / 9) + wk * 0.015 * Math.sin(ph * 2));
    neck.forEach((s, k) => s.j.rotation.set(0, (o.look ?? 0) / 6 + 0.045 * Math.sin(f / 37 + k * 0.6) + st * 0.07 * Math.sin(f / 6 + k * 0.5),
      k === 0 ? 0.62 - br * 1.2 + st * 0.12 * Math.sin(f / 8) : 0.02 - br * 0.05));
    head.rotation.set(0, 0, -0.66 + br * 0.55);
    jaw.rotation.z = -0.14 * br * Math.max(0, Math.sin(f / 4)) - 0.1 * st * Math.max(0, Math.sin(f / 5));
    tail.forEach((s, k) => s.j.rotation.set(0, (0.05 + 0.04 * wk + 0.07 * st) * Math.sin(f / 26 - k * 0.45 + ph0) * (0.3 + k / 12), k === 0 ? 0.1 : -0.016));
    for (const A of arms) { const fl = st * 0.35 * Math.sin(f / 6 + A.side * 1.3), r = o.armReach ?? 0;
      A.up.j.rotation.set(0, 0, 0.15 + fl + r * 0.6); A.fore.j.rotation.set(0, 0, 0.62 - fl * 0.5 + r * 0.3); A.hand.rotation.set(0, 0, 0.2); }
    root.updateMatrixWorld(true);
  };
  set(0);
  return { root, hip, body, neck, head, jaw, tail, legs, arms, set };
};

// ---------------------------------------------------------------- the FOSSIL SLAB
type SkelSpec = { spine: [number, number][]; shoulder: number; hip: number; dorsal: 1 | -1; arms: [number, number][][]; legs: [number, number][][] };
// slab coordinates (u, v): u along the slab, v across it (v up in a top view). Both animals lie on their left side,
// backs toward +v. Romeo's left forelimb crosses Juliet's body; the two hands lie close together, not clasped.
const ROMEO: SkelSpec = { spine: [[-2.75, 1.0], [-2.35, 0.86], [-1.95, 0.7], [-1.55, 0.57], [-1.12, 0.47], [-0.5, 0.42], [0.1, 0.44], [0.62, 0.47], [1.2, 0.57], [1.8, 0.77], [2.3, 1.02], [2.78, 1.32]],
  shoulder: 0.33, hip: 0.6, dorsal: 1,
  arms: [[[-1.02, 0.36], [-0.78, -0.12], [-0.38, -0.58], [-0.2, -0.8]], [[-0.92, 0.3], [-0.6, 0.0], [-0.42, -0.3], [-0.3, -0.44]]],
  legs: [[[0.6, 0.36], [0.98, -0.06], [0.72, -0.38], [0.98, -0.5]], [[0.72, 0.34], [1.18, 0.06], [1.02, -0.22], [1.25, -0.3]]] };
const JULIET: SkelSpec = { spine: [[2.72, -0.6], [2.32, -0.5], [1.92, -0.42], [1.5, -0.36], [1.1, -0.33], [0.5, -0.32], [-0.1, -0.34], [-0.6, -0.38], [-1.2, -0.48], [-1.8, -0.68], [-2.3, -0.95], [-2.76, -1.3]],
  shoulder: 0.33, hip: 0.6, dorsal: -1,
  arms: [[[1.0, -0.46], [0.72, -0.88], [0.3, -1.02], [0.04, -0.96]], [[0.92, -0.5], [0.78, -0.76], [0.56, -0.9], [0.4, -0.94]]],
  legs: [[[-0.58, -0.5], [-0.3, -0.92], [-0.66, -1.2], [-0.42, -1.36]], [[-0.72, -0.52], [-0.6, -0.86], [-0.88, -1.06], [-0.7, -1.2]]] };
const P2 = (u: number, v: number, y: number) => V(u, y, -v);
const boneSeg = (g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
  const c = mesh(cyl(r * 0.75, r * 0.75, 1, 12), m); placeRod(c, a, b); g.add(c);
  for (const q of [a, b]) g.add(at(mesh(sphere(r * 1.2, 14, 10), m), q.x, q.y, q.z));
};
const skeleton = (S: SkelSpec, m: THREE.Material, dark: THREE.Material, y: number) => {
  const g = new THREE.Group(), curve = new THREE.CatmullRomCurve3(S.spine.map(([u, v]) => P2(u, v, y)));
  const size = (t: number) => t < S.shoulder ? 0.04 + 0.035 * (t / S.shoulder) : t < S.hip ? 0.085 : 0.085 * Math.max(0.18, 1 - (t - S.hip) / (1 - S.hip));
  const perp = (tg: THREE.Vector3) => V(tg.z, 0, -tg.x).multiplyScalar(S.dorsal);
  for (let i = 3; i < 60; i++) { const t = i / 60, q = curve.getPoint(t), tg = curve.getTangent(t), s = size(t), yaw = Math.atan2(-tg.z, tg.x), n = perp(tg);
    const vb = mesh(rbox(s * 1.25, s * 0.85, s * 1.05, s * 0.3), m); vb.position.copy(q); vb.rotation.y = yaw; g.add(vb);
    if (t < 0.85) { const ns = mesh(rbox(s * 0.45, s * 0.4, s * 1.4, s * 0.15), m); ns.position.copy(q).addScaledVector(n, s * 1.05); ns.rotation.y = yaw; g.add(ns); } }
  // the ribs, curving to the belly side and a little back
  for (let k = 0; k < 11; k++) { const t = S.shoulder + 0.01 + (k / 10) * (S.hip - S.shoulder - 0.03), q = curve.getPoint(t), tg = curve.getTangent(t), n = perp(tg);
    const L = 0.22 + 0.42 * Math.sin(Math.PI * (k + 0.5) / 11), e = q.clone().addScaledVector(n, -L).addScaledVector(tg, -0.14), c = q.clone().addScaledVector(n, -L * 0.55).addScaledVector(tg, 0.06);
    g.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(q, c, e), 12, 0.017, 6), m)); }
  // the skull, pointing away from the neck
  { const q = curve.getPoint(0.02), d = curve.getTangent(0.02).negate(), sk = new THREE.Group(); sk.position.copy(q); sk.rotation.y = Math.atan2(-d.z, d.x); g.add(sk);
    put(sk, at(mesh(sphere(1, 24, 16), m), 0.1, 0, 0)).scale.set(0.2, 0.06, 0.12);
    put(sk, at(mesh(sphere(1, 24, 16), m), 0.32, 0, 0.0)).scale.set(0.2, 0.05, 0.075);
    const jw = at(mesh(sphere(1, 20, 12), m), 0.26, -0.01, 0.1 * -S.dorsal); jw.scale.set(0.26, 0.035, 0.04); sk.add(jw);
    for (const [x, r] of [[0.1, 0.045], [0.26, 0.03]] as [number, number][]) { const h = mesh(new THREE.CircleGeometry(r, 20), dark); h.rotation.x = -Math.PI / 2; h.position.set(x, 0.062, -0.02 * S.dorsal); sk.add(h); } }
  // the shoulder blade and the hip bones
  { const q = curve.getPoint(S.shoulder), tg = curve.getTangent(S.shoulder), n = perp(tg), sc = mesh(sphere(1, 18, 12), m);
    sc.scale.set(0.28, 0.025, 0.09); sc.position.copy(q).addScaledVector(n, -0.12); sc.rotation.y = Math.atan2(-n.z, n.x) + 0.5; g.add(sc); }
  { const q = curve.getPoint(S.hip), tg = curve.getTangent(S.hip), n = perp(tg), il = mesh(sphere(1, 18, 12), m);
    il.scale.set(0.32, 0.03, 0.14); il.position.copy(q).addScaledVector(n, 0.02); il.rotation.y = Math.atan2(-tg.z, tg.x); g.add(il);
    boneSeg(g, q, q.clone().addScaledVector(n, -0.5).addScaledVector(tg, 0.18), 0.03, m);
    boneSeg(g, q, q.clone().addScaledVector(n, -0.42).addScaledVector(tg, -0.28), 0.028, m); }
  // limbs, then hands and feet
  const digits = (last: THREE.Vector3, prev: THREE.Vector3, n: number, len: number, r: number, claw: boolean) => {
    const d0 = last.clone().sub(prev).setY(0).normalize(), tips: THREE.Vector3[] = [];
    for (let k = 0; k < n; k++) { const d = d0.clone().applyAxisAngle(V(0, 1, 0), (k - (n - 1) / 2) * 0.38); let a = last.clone();
      for (let j = 0; j < 3; j++) { const b = a.clone().addScaledVector(d, len * (1 - j * 0.2)); boneSeg(g, a, b, r * (1 - j * 0.15), m); a = b; }
      if (claw) { const c = mesh(cone(r * 1.1, len * 0.9, 10), m); c.position.copy(a).addScaledVector(d, len * 0.35); c.quaternion.setFromUnitVectors(V(0, 1, 0), d); g.add(c); }
      tips.push(a); }
    return tips;
  };
  const armTips: THREE.Vector3[] = [];
  S.arms.forEach((pl, ai) => { const lift = ai === 0 ? 0.07 : 0.0, ps = pl.map(([u, v]) => P2(u, v, y + lift)), r = ai === 0 ? 0.045 : 0.038;
    for (let k = 0; k + 1 < ps.length; k++) boneSeg(g, ps[k], ps[k + 1], r * (1 - k * 0.15), m);
    const tips = digits(ps[ps.length - 1], ps[ps.length - 2], 4, 0.065, 0.016, true); if (ai === 0) armTips.push(...tips); });
  S.legs.forEach((pl, li) => { const ps = pl.map(([u, v]) => P2(u, v, y + (li === 0 ? 0.03 : 0))), r = li === 0 ? 0.065 : 0.055;
    for (let k = 0; k + 1 < ps.length; k++) boneSeg(g, ps[k], ps[k + 1], r * (1 - k * 0.2), m);
    digits(ps[ps.length - 1], ps[ps.length - 2], 3, 0.09, 0.022, true); });
  const tip = armTips.reduce((a, b) => a.clone().add(b), V(0, 0, 0)).multiplyScalar(1 / Math.max(1, armTips.length));
  return { g, tip, skull: curve.getPoint(0.02), chest: curve.getPoint((S.shoulder + S.hip) / 2) };
};
export type Slab = { root: THREE.Group; top: THREE.Mesh; romeo: THREE.Group; juliet: THREE.Group; layers: THREE.Mesh[]; tipR: THREE.Vector3; tipJ: THREE.Vector3; skullR: THREE.Vector3; skullJ: THREE.Vector3; chestR: THREE.Vector3; chestJ: THREE.Vector3; armR: THREE.Vector3 };
export const SLAB_Y = 0.3;
const buildSlab = (): Slab => {
  const root = new THREE.Group(), W = 7.0, D = 3.9, n = noise3(3720);
  root.add(at(mesh(rbox(W, SLAB_Y, D, 0.12), satin("#7a5c45", 0.9)), 0, SLAB_Y / 2, 0));
  const tg = new THREE.PlaneGeometry(W - 0.14, D - 0.14, 150, 84); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), A = new THREE.Color("#9b7a5f"), B = new THREE.Color("#b8977a"), C = new THREE.Color("#7a5d48");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = n(x * 0.9 + 3, 1, z * 0.9 + 3, 4), k2 = n(x * 5, 2, z * 5, 2);
      p.setY(i, 0.035 * (k - 0.5) + 0.01 * (k2 - 0.5)); c.copy(A).lerp(B, sstep(0.45, 0.7, k)).lerp(C, sstep(0.6, 0.8, k2) * 0.6); col.set([c.r, c.g, c.b], i * 3); }
    tg.setAttribute("color", new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals(); }
  const top = mesh(tg, vcol(0.9)); top.position.y = SLAB_Y + 0.002; top.receiveShadow = true; root.add(top);
  const dark = new THREE.MeshStandardMaterial({ color: "#3a2a20", roughness: 1 });
  const R = skeleton(ROMEO, satin("#f0ddb2", 0.5), dark, SLAB_Y + 0.045), J = skeleton(JULIET, satin("#e4cc9c", 0.5), dark, SLAB_Y + 0.035);
  root.add(R.g, J.g);
  const layers: THREE.Mesh[] = [], LC = ["#5e4231", "#7d5d45", "#a07d5b", "#6f5c4c", "#8f6f52", "#b08e6c"];
  LC.forEach((c, i) => { const g = new THREE.BoxGeometry(W + 0.04, 0.1, D + 0.04); g.translate(0, 0.05, 0); const L = mesh(g, satin(c, 0.95)); L.position.y = SLAB_Y + i * 0.1; L.visible = false; root.add(L); layers.push(L); });
  shadowAll(root); top.castShadow = false;
  return { root, top, romeo: R.g, juliet: J.g, layers, tipR: R.tip, tipJ: J.tip, skullR: R.skull, skullJ: J.skull, chestR: R.chest, chestJ: J.chest, armR: P2(-0.58, -0.35, SLAB_Y + 0.1) };
};

// ---------------------------------------------------------------- the QUARRY (Frick's clay pit, stylised)
const nQ = noise3(3730);
/** a terraced pit: a flat floor around the trench, four benches up to the rim */
export const quarryH = (x: number, z: number) => {
  const r = Math.hypot(x / 1.3, z), w = nQ(x * 0.2 + 7, 0, z * 0.2 + 7, 3) - 0.5;
  let h = 0; for (const e of [7, 9.2, 11.4, 13.6]) h += 1.1 * sstep(e + w * 0.8, e + 0.55 + w * 0.8, r);
  const trench = (1 - sstep(3.6, 3.85, Math.abs(x))) * (1 - sstep(2.05, 2.3, Math.abs(z)));
  return h - 0.45 * trench + 0.05 * w * (1 - trench);
};
export const RIM = V(0, 0, 14.6);
export type Quarry = { root: THREE.Group; flags: THREE.Group };
const roundTree = (r: () => number, h: number) => {
  const g = new THREE.Group(), bark = satin("#6a4a34", 0.8), leaf = [satin("#4f8f3c", 0.7), satin("#62a648", 0.7)];
  g.add(at(mesh(cyl(0.08, 0.13, h * 0.5, 10), bark), 0, h * 0.25, 0));
  for (let i = 0; i < 5; i++) { const b = mesh(sphere(1, 18, 12), leaf[i % 2]); const s = h * (0.24 + r() * 0.1); b.scale.setScalar(s); b.position.set((r() - 0.5) * h * 0.3, h * (0.55 + r() * 0.3), (r() - 0.5) * h * 0.3); g.add(b); }
  return g;
};
const buildQuarry = (): Quarry => {
  const root = new THREE.Group(), r = rand(3731);
  const g = new THREE.PlaneGeometry(64, 64, 230, 230); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const BANDS = ["#9c9984", "#c8a266", "#b27c58", "#8f917c", "#d2b07a", "#a9876a"].map((s) => new THREE.Color(s)), FLOOR = new THREE.Color("#b3a48c"), TOPC = new THREE.Color("#7f9250");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = quarryH(x, z), w = nQ(x * 0.6, 3, z * 0.6, 3);
    p.setY(i, h);
    const b = (h + 0.25 * (w - 0.5)) * 2.6, k = Math.floor(b), t = b - k; c.copy(BANDS[((k % 6) + 6) % 6]).lerp(BANDS[(((k + 1) % 6) + 6) % 6], sstep(0.7, 1, t));
    if (h < 0.08) c.copy(FLOOR).lerp(BANDS[0], 0.3 * w); if (h < -0.1) c.set("#8a6c55");
    if (Math.hypot(x / 1.3, z) > 14.2) c.copy(TOPC).lerp(new THREE.Color("#9aa45a"), w);
    c.offsetHSL(0, 0, (w - 0.5) * 0.06); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const ground = mesh(g, vcol(0.92)); ground.receiveShadow = true; root.add(ground);
  // flags and string lines round the trench, a bucket and a spade
  const flags = new THREE.Group(); root.add(flags);
  const stakeM = satin("#d9c7a2", 0.7), flagM = new THREE.MeshPhysicalMaterial({ color: "#ff7a2e", roughness: 0.5, side: THREE.DoubleSide, sheen: 0.4 }), strM = satin("#ff8a3a", 0.5);
  const corners = [[-4.1, -2.55], [0, -2.6], [4.1, -2.55], [4.1, 2.55], [0, 2.6], [-4.1, 2.55]] as [number, number][];
  corners.forEach(([x, z]) => { const y = quarryH(x, z); flags.add(at(mesh(cyl(0.025, 0.03, 0.9, 8), stakeM), x, y + 0.45, z));
    const fl = new THREE.Shape(); fl.moveTo(0, 0); fl.lineTo(0.32, -0.08); fl.lineTo(0, -0.18); fl.closePath(); const fm = mesh(new THREE.ShapeGeometry(fl), flagM); fm.position.set(x, y + 0.88, z); fm.rotation.y = 0.4; flags.add(fm); });
  for (let k = 0; k < corners.length; k++) { const [x1, z1] = corners[k], [x2, z2] = corners[(k + 1) % corners.length], s = mesh(cyl(0.008, 0.008, 1, 6), strM);
    placeRod(s, V(x1, quarryH(x1, z1) + 0.55, z1), V(x2, quarryH(x2, z2) + 0.55, z2)); flags.add(s); }
  flags.add(at(mesh(cyl(0.22, 0.17, 0.36, 24), glossy("#2f7fd8", 0.35)), 4.9, quarryH(4.9, -1.2) + 0.18, -1.2));
  { const sp = new THREE.Group(); sp.add(at(mesh(cyl(0.025, 0.025, 1.0, 8), satin("#8a5a32", 0.6)), 0, 0.5, 0)); sp.add(at(mesh(rbox(0.22, 0.3, 0.03, 0.01), metal("#b8c0c8", 0.35)), 0, -0.1, 0));
    sp.position.set(5.2, quarryH(5.2, 0.6) + 0.1, 0.6); sp.rotation.z = 0.35; flags.add(sp); }
  // trees and bushes round the rim (today's landscape)
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + r() * 0.2, rr = 16.2 + r() * 6, x = Math.cos(a) * rr * 1.3, z = Math.sin(a) * rr; if (z > 13 && Math.abs(x) < 6) continue;
    const t = roundTree(r, 2.2 + r() * 1.8); t.position.set(x, quarryH(x, z), z); root.add(t); }
  shadowAll(root); ground.castShadow = false;
  return { root, flags };
};

// ---------------------------------------------------------------- the MAP of Switzerland (stylised, no labels)
const SWISS: [number, number][] = [[5.96, 46.14], [6.12, 46.47], [6.07, 46.62], [6.45, 46.95], [6.85, 47.17], [6.99, 47.42], [7.45, 47.47], [7.6, 47.58], [8.2, 47.62], [8.45, 47.58],
  [8.6, 47.8], [8.9, 47.66], [9.55, 47.53], [9.62, 47.18], [9.48, 47.06], [9.6, 46.93], [10.15, 46.98], [10.49, 46.86], [10.45, 46.55], [10.05, 46.58], [10.15, 46.24], [9.95, 46.38],
  [9.3, 46.5], [9.05, 45.95], [8.95, 45.83], [8.55, 46.0], [8.45, 46.25], [8.15, 46.25], [7.85, 45.93], [7.05, 45.9], [6.8, 46.15], [6.8, 46.42], [6.25, 46.32]];
export const FRICK: [number, number] = [8.02, 47.51];
const MS = 1.25;
export const mapAt = (lon: number, lat: number, y = 0.1) => V((lon - 8.23) * 0.76 * MS, y, -(lat - 46.8) * 1.11 * MS);
export type MapBoard = { root: THREE.Group; pin: THREE.Group; ring: THREE.Mesh; pinAt: THREE.Vector3 };
const buildMap = (): MapBoard => {
  const root = new THREE.Group();
  root.add(at(mesh(rbox(6.4, 0.14, 4.6, 0.06), satin("#efe3c4", 0.8)), 0, -0.07, 0.1));
  const sh = new THREE.Shape(); SWISS.forEach(([lon, lat], i) => { const q = mapAt(lon, lat); if (i) sh.lineTo(q.x, -q.z); else sh.moveTo(q.x, -q.z); }); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 3, curveSegments: 6 }); g.rotateX(-Math.PI / 2);
  const land = mesh(g, [glossy("#8fd47a", 0.45), satin("#4f9a4a", 0.6)]); root.add(land);
  const lake = (lon: number, lat: number, sx: number, sz: number, rot: number) => { const m = mesh(new THREE.CircleGeometry(1, 40), glossy("#4fb4f0", 0.2)); m.rotation.set(-Math.PI / 2, 0, rot); m.scale.set(sx, sz, 1); m.position.copy(mapAt(lon, lat, 0.134)); root.add(m); };
  lake(6.55, 46.43, 0.33, 0.09, -0.15); lake(9.38, 47.6, 0.24, 0.08, 0.4); lake(8.8, 47.22, 0.06, 0.15, 0.5); lake(8.35, 47.02, 0.15, 0.05, 0.2);
  const rock = satin("#9aa78c", 0.7), snow = glossy("#ffffff", 0.4);
  for (const [lon, lat, s] of [[7.0, 46.12, 1], [7.55, 46.03, 1.2], [8.0, 46.5, 1.1], [8.5, 46.62, 1], [9.0, 46.5, 1.15], [9.65, 46.72, 1], [10.05, 46.62, 0.9], [7.3, 46.38, 0.9], [8.75, 46.3, 1], [9.3, 46.85, 0.85], [7.95, 46.15, 0.9], [8.35, 46.38, 0.8]] as [number, number, number][]) {
    const q = mapAt(lon, lat, 0.12); root.add(at(mesh(cone(0.17 * s, 0.24 * s, 7), rock), q.x, q.y + 0.12 * s, q.z)); root.add(at(mesh(cone(0.075 * s, 0.1 * s, 7), snow), q.x, q.y + 0.19 * s, q.z)); }
  const pinAt = mapAt(FRICK[0], FRICK[1], 0.13), pin = new THREE.Group(); pin.position.copy(pinAt); root.add(pin);
  pin.add(at(mesh(cyl(0.012, 0.004, 0.36, 8), metal("#dfe6ee", 0.2)), 0, 0.18, 0)); pin.add(at(mesh(sphere(0.075, 24, 16), glossy("#ff4a4a", 0.2)), 0, 0.38, 0));
  pin.add(at(mesh(sphere(0.022, 10, 8), emissiveGlow("#ffffff", 1)), 0.03, 0.41, 0.05));
  const ring = mesh(new THREE.RingGeometry(0.08, 0.11, 40), haloM("#ffd34a", 0.8)); ring.rotation.x = -Math.PI / 2; ring.position.copy(pinAt).add(V(0, 0.01, 0)); root.add(ring);
  shadowAll(root);
  return { root, pin, ring, pinAt };
};

// ---------------------------------------------------------------- the LATE TRIASSIC FLOODPLAIN
export const MUD = V(9, 0, -2);
const nL = noise3(3740);
export const landH = (x: number, z: number) => {
  const dA = Math.hypot(x, z), dM = Math.hypot(x - MUD.x, z - MUD.z), near = sstep(5, 14, Math.min(dA, dM)), r = Math.hypot(x, z);
  return (nL(x * 0.05 + 3, 0, z * 0.05 + 3, 4) - 0.5) * 2.4 * near + 10 * sstep(34, 60, r) * (0.5 + nL(x * 0.03, 1, z * 0.03, 3)) - 0.16 * (1 - sstep(2.8, 3.8, dM));
};
/** a fern frond: a serrated, lance-shaped leaf that rises and arches over (length 1, along +x) */
const frondGeo = (w = 0.15, teeth = 22) => {
  const s = new THREE.Shape(); s.moveTo(0, 0);
  for (let i = 1; i <= teeth; i++) { const x = i / teeth, y = w * Math.pow(Math.sin(Math.PI * Math.min(0.999, x * 0.98)), 0.8) * (i % 2 ? 1 : 0.62); s.lineTo(x, y); }
  for (let i = teeth - 1; i >= 1; i--) { const x = i / teeth, y = -w * Math.pow(Math.sin(Math.PI * x * 0.98), 0.8) * (i % 2 ? 1 : 0.62); s.lineTo(x, y); }
  s.closePath();
  const g = new THREE.ShapeGeometry(s, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, 0.62 * x - 0.82 * x * x - Math.abs(y) * 0.25, y); }
  g.computeVertexNormals(); return g;
};
/** an araucarian conifer: a tall trunk and whorled, flattened tiers of dark foliage */
const conifer = (r: () => number, h: number) => {
  const g = new THREE.Group(), bark = satin("#6d4a32", 0.85), F = [satin("#2f5c38", 0.75), satin("#3f7040", 0.75), satin("#36653b", 0.75)];
  g.add(at(mesh(cyl(0.1, 0.24, h, 10), bark), 0, h / 2, 0));
  const tiers = 8; for (let k = 0; k < tiers; k++) { const t = k / (tiers - 1), y = h * (0.42 + 0.58 * t), rad = (1.0 - 0.8 * t) * h * 0.2 + 0.2;
    const c = mesh(cone(rad, 0.55 + 0.25 * (1 - t), 9), F[k % 3]); c.position.y = y; c.scale.y = 0.75; c.rotation.y = r() * TAU; g.add(c); }
  g.add(at(mesh(cone(0.25, 0.8, 9), F[0]), 0, h + 0.3, 0));
  return g;
};
export type Lizard = { root: THREE.Group };
const lizard = (color: string) => {
  const g = new THREE.Group(), m = satin(color, 0.5), band = satin("#3d3220", 0.6), eye = glossy("#111111", 0.1);
  put(g, at(mesh(sphere(1, 18, 12), m), 0, 0.06, 0)).scale.set(0.17, 0.055, 0.07);
  put(g, at(mesh(sphere(1, 16, 10), m), 0.19, 0.07, 0)).scale.set(0.07, 0.04, 0.045);
  for (const s of [-1, 1]) g.add(at(mesh(sphere(0.011, 8, 6), eye), 0.22, 0.09, s * 0.03));
  const t = cyl(0.004, 0.035, 0.36, 8); t.rotateZ(Math.PI / 2); t.translate(-0.32, 0.055, 0); g.add(mesh(t, m));
  for (let i = 0; i < 3; i++) put(g, at(mesh(sphere(1, 10, 6), band), -0.08 + i * 0.08, 0.105, 0)).scale.set(0.02, 0.01, 0.05);
  for (const [x, s] of [[0.1, 1], [0.1, -1], [-0.1, 1], [-0.1, -1]] as [number, number][]) { const l = mesh(cyl(0.012, 0.012, 0.1, 6), m); l.position.set(x, 0.03, s * 0.08); l.rotation.x = s * 0.9; g.add(l); }
  shadowAll(g); return g;
};
export type Land = { root: THREE.Group; ground: THREE.Mesh; mud: THREE.Mesh; mudMat: THREE.MeshPhysicalMaterial; ferns: THREE.InstancedMesh; lizards: THREE.Group[] };
const buildLand = (): Land => {
  const root = new THREE.Group(), r = rand(3741);
  const g = new THREE.PlaneGeometry(150, 150, 260, 260); g.rotateX(-Math.PI / 2);
  { const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), SOIL = new THREE.Color("#b27d4e"), MOSS = new THREE.Color("#6f7c3a"), RED = new THREE.Color("#a4603f"), WET = new THREE.Color("#6b4a33"), HILL = new THREE.Color("#8d7a5e");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = landH(x, z), k = nL(x * 0.18, 5, z * 0.18, 3), k2 = nL(x * 0.6, 6, z * 0.6, 2), dM = Math.hypot(x - MUD.x, z - MUD.z);
      p.setY(i, h); c.copy(SOIL).lerp(MOSS, sstep(0.5, 0.66, k) * 0.85).lerp(RED, sstep(0.62, 0.8, k2) * 0.5).lerp(WET, 1 - sstep(3.2, 5.0, dM)).lerp(HILL, sstep(30, 55, Math.hypot(x, z)));
      c.offsetHSL(0, 0, (k2 - 0.5) * 0.07); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); }
  const ground = mesh(g, vcol(0.95)); ground.receiveShadow = true; root.add(ground);
  // the sticky mud basin: glossy, dark, with a soft rim
  const mg = new THREE.CircleGeometry(3.4, 80, 0, TAU); mg.rotateX(-Math.PI / 2);
  { const p = mg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.03 * (nL(x * 1.5, 9, z * 1.5, 2) - 0.5)); } mg.computeVertexNormals(); }
  const mudMat = new THREE.MeshPhysicalMaterial({ color: "#5a3a25", roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.25 });
  const mud = mesh(mg, mudMat); mud.position.set(MUD.x, -0.1, MUD.z); mud.receiveShadow = true; root.add(mud);
  // pools
  for (const [x, z, s] of [[-15, -11, 4.2], [17, 11, 3.4], [-6, -24, 5], [24, -14, 4]] as [number, number, number][]) {
    const w = mesh(new THREE.CircleGeometry(s, 48), new THREE.MeshPhysicalMaterial({ color: "#3d8fa0", roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.88 }));
    w.rotation.x = -Math.PI / 2; w.position.set(x, landH(x, z) + 0.12, z); w.scale.set(1.3, 1, 1); root.add(w); }
  // conifers, kept out of the action spots and the near foreground
  const clear = (x: number, z: number, d = 6) => Math.hypot(x, z) < d + 1 || Math.hypot(x - MUD.x, z - MUD.z) < d || (z > 1 && Math.abs(x - 4) < 18 && z < 16);
  const temps = [conifer(r, 7.5), conifer(r, 9.5), conifer(r, 11.5)];
  for (let i = 0; i < 70; i++) { const a = r() * TAU, rr = 8 + r() * 40, x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (clear(x, z)) continue;
    const t = temps[i % 3].clone(); t.position.set(x, landH(x, z) - 0.1, z); t.scale.setScalar(0.85 + r() * 0.4); t.rotation.y = r() * TAU; root.add(t); }
  for (const [x, z, s] of [[-7, -6, 1.1], [-3, -9, 1.25], [3, -8, 1.0], [14, -9, 1.2], [6, -12, 1.3], [-12, -3, 1.0]] as [number, number, number][]) { const t = temps[(x + 20) % 3 | 0].clone(); t.position.set(x, landH(x, z) - 0.1, z); t.scale.setScalar(s); root.add(t); }
  // ferns, cycads and horsetails (instanced)
  const fg = frondGeo(), NF = 1400, ferns = new THREE.InstancedMesh(fg, new THREE.MeshPhysicalMaterial({ roughness: 0.6, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color("#d8ffb0") }), NF);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); let fi = 0;
  const fern = (x: number, z: number, s: number) => { const y = landH(x, z), n = 6 + Math.floor(r() * 3), a0 = r() * TAU;
    for (let k = 0; k < n && fi < NF; k++) { e.set(0, a0 + (k / n) * TAU + r() * 0.3, 0.12 + r() * 0.25, "YXZ"); q.setFromEuler(e); const sc = s * (0.8 + r() * 0.45);
      m4.compose(V(x, y - 0.02, z), q, V(sc, sc * (0.9 + r() * 0.3), sc)); ferns.setMatrixAt(fi, m4); ferns.setColorAt(fi, c.set(["#5e9a3a", "#6fae44", "#4f8a34", "#7cb84e"][Math.floor(r() * 4)])); fi++; } };
  for (let i = 0; i < 190; i++) { const a = r() * TAU, rr = 2.5 + Math.pow(r(), 0.7) * 30, x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (Math.hypot(x - MUD.x, z - MUD.z) < 4 || Math.hypot(x, z) < 2.6) continue; fern(x, z, 0.8 + r() * 0.9); }
  for (const [x, z, s] of [[2.6, -0.8, 1.4], [-2.4, -1.4, 1.5], [0.4, -2.6, 1.3], [5.4, -4.6, 1.2], [12.4, -0.6, 1.2], [6.6, 1.6, 1.0], [11.2, -5.4, 1.3], [-1.2, 2.4, 1.1]] as [number, number, number][]) fern(x, z, s);
  // cycads: a stubby trunk and a crown of stiff fronds
  const cy = satin("#7a5a3a", 0.8);
  for (const [x, z] of [[3.6, -3.0], [-4.2, -3.6], [6.2, -6.4], [14, -4.0], [-8, 2.0], [-2.0, -7.0], [10.6, 2.6]] as [number, number][]) {
    const y = landH(x, z), h = 0.6 + r() * 0.5; root.add(at(mesh(cyl(0.2, 0.28, h, 12), cy), x, y + h / 2, z));
    for (let k = 0; k < 11 && fi < NF; k++) { e.set(0, (k / 11) * TAU, -0.1 + r() * 0.15, "YXZ"); q.setFromEuler(e); m4.compose(V(x, y + h, z), q, V(1.3, 0.8, 1.6)); ferns.setMatrixAt(fi, m4); ferns.setColorAt(fi, c.set("#3f7a35")); fi++; } }
  ferns.count = fi; ferns.castShadow = true; ferns.receiveShadow = true; root.add(ferns);
  const NH = 700, hs = new THREE.InstancedMesh(cyl(0.022, 0.03, 1, 6).translate(0, 0.5, 0), satin("#8fae55", 0.6), NH); let hi = 0;
  for (let cl = 0; cl < 70 && hi < NH; cl++) { const a = r() * TAU, rr = 3.6 + r() * 30, cx = Math.cos(a) * rr + (cl < 14 ? MUD.x : 0), cz = Math.sin(a) * rr * (cl < 14 ? 0.15 : 1) + (cl < 14 ? MUD.z : 0);
    if (Math.hypot(cx - MUD.x, cz - MUD.z) < 3.7) continue;
    for (let k = 0; k < 10 && hi < NH; k++) { const x = cx + (r() - 0.5) * 1.4, z = cz + (r() - 0.5) * 1.4, h = 0.5 + r() * 1.1; e.set((r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2); q.setFromEuler(e);
      m4.compose(V(x, landH(x, z) - 0.02, z), q, V(1, h, 1)); hs.setMatrixAt(hi, m4); hs.setColorAt(hi, c.set(["#8fae55", "#7f9f4a", "#a0b862"][hi % 3])); hi++; } }
  hs.count = hi; hs.castShadow = true; root.add(hs);
  // a few boulders and a log
  for (let i = 0; i < 16; i++) { const a = r() * TAU, rr = 5 + r() * 26, x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (clear(x, z, 4.5)) continue;
    const b = mesh(rockGeo(3742 + i, 3, 0.25, ["#8a7a68", "#a89784"]), vcol(0.9)); const s = 0.4 + r() * 0.9; b.scale.set(s * 1.3, s * 0.8, s); b.position.set(x, landH(x, z) + s * 0.2, z); root.add(b); }
  const log = mesh(cyl(0.22, 0.26, 3.2, 14), satin("#6b4a32", 0.9)); log.rotation.set(0, 0.5, Math.PI / 2); log.position.set(-3.4, landH(-3.4, 1.4) + 0.2, 1.4); root.add(log);
  const lizards: THREE.Group[] = [];
  for (const [x, z, a, col] of [[-3.2, 1.55, 0.6, "#9b7a3e"], [-4.1, 1.1, 2.4, "#7f8a46"], [3.8, 1.8, -0.4, "#a8803c"]] as [number, number, number, string][]) {
    const lz = lizard(col); lz.position.set(x, landH(x, z) + (Math.abs(x + 3.6) < 1 ? 0.42 : 0), z); lz.rotation.y = a; lz.scale.setScalar(1.6); root.add(lz); lizards.push(lz); }
  shadowAll(root); ground.castShadow = false;
  return { root, ground, mud, mudMat, ferns, lizards };
};

// ---------------------------------------------------------------- the LAB bench
export type Lab = { root: THREE.Group; focus: THREE.Vector3; trays: THREE.Group[] };
const miniJaw = (bone: THREE.Material, tooth: THREE.Material, fangs: boolean) => {
  const g = new THREE.Group(), cv = new THREE.CatmullRomCurve3([V(-0.11, 0, 0), V(0, 0.005, 0), V(0.11, 0.015, 0)]);
  g.add(mesh(new THREE.TubeGeometry(cv, 16, 0.014, 8), bone));
  for (let i = 0; i < 9; i++) { const x = -0.09 + i * 0.022, big = fangs && i > 6, t = mesh(cone(big ? 0.007 : 0.004, big ? 0.03 : 0.014, 8), tooth); t.position.set(x, 0.014 + (big ? 0.015 : 0.006), 0); g.add(t); }
  return g;
};
const buildLab = (): Lab => {
  const root = new THREE.Group(), r = rand(3750), bone = satin("#ead6a8", 0.5), tooth = glossy("#fff6e2", 0.3);
  root.add(at(mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), satin("#b9c6cf", 0.7)), 0, 0, 0));
  root.add(at(mesh(new THREE.PlaneGeometry(20, 8), satin("#d8e3ea", 0.8)), 0, 4, -1.6));
  const pegT = dataTex(64, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const h = Math.hypot((x % 16) - 8, (y % 16) - 8) < 2.2, c = h ? [120, 132, 140] : [196, 206, 212]; d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4); } }); pegT.repeat.set(6, 3);
  root.add(at(mesh(new THREE.PlaneGeometry(5.5, 2.4), new THREE.MeshStandardMaterial({ map: pegT, roughness: 0.8 })), 0, 1.75, -1.58));
  root.add(at(mesh(rbox(4.8, 0.08, 1.9, 0.03), satin("#f4f6f8", 0.5)), 0, 0.62, -0.45));
  for (const [x, z] of [[-2.25, 0.35], [2.25, 0.35], [-2.25, -1.25], [2.25, -1.25]] as [number, number][]) root.add(at(mesh(cyl(0.04, 0.04, 0.6, 10), metal("#9aa6b0", 0.3)), x, 0.3, z));
  // jars on a shelf
  root.add(at(mesh(rbox(3.2, 0.05, 0.3, 0.02), satin("#c9a27a", 0.6)), 0.4, 1.35, -1.42));
  for (let i = 0; i < 6; i++) root.add(at(mesh(cyl(0.09, 0.09, 0.24, 16), glassMat(0.3, i % 2 ? "#ffe0b0" : "#cfeeff")), -0.9 + i * 0.5, 1.5, -1.42));
  const trays: THREE.Group[] = [];
  const TR = [-1.65, -0.55, 0.55, 1.65];
  TR.forEach((x, ti) => { const t = new THREE.Group(); t.position.set(x, 0.66, -0.3 + (ti % 2) * -0.35); root.add(t); trays.push(t);
    t.add(at(mesh(rbox(0.95, 0.07, 0.62, 0.02), glossy(["#cfe8f0", "#f0e2c8", "#d8f0d8", "#e8dcf0"][ti], 0.4)), 0, 0.035, 0));
    for (let k = 0; k < 2; k++) { const b = mesh(rockGeo(3751 + ti * 3 + k, 2, 0.2, ["#9a7a5e", "#b8977a"]), vcol(0.9)); b.scale.set(0.2, 0.05, 0.15); b.position.set(-0.2 + k * 0.4, 0.1, (r() - 0.5) * 0.1); t.add(b);
      const y = 0.155;
      if (ti === 0) { const j = miniJaw(bone, tooth, k === 1); j.position.set(b.position.x, y, b.position.z); j.rotation.y = r() * 0.6; t.add(j); }
      if (ti === 1) { const wb = new THREE.Group(); boneSeg(wb, V(-0.13, 0, 0), V(0.13, 0.004, 0.02), 0.012, bone); wb.position.set(b.position.x, y, b.position.z); wb.rotation.y = r(); t.add(wb); }
      if (ti === 2) { const lb = new THREE.Group(); boneSeg(lb, V(-0.08, 0, -0.03), V(0.08, 0, 0.03), 0.015, bone); boneSeg(lb, V(-0.06, 0.01, 0.05), V(0.07, 0.01, -0.04), 0.012, bone); lb.position.set(b.position.x, y, b.position.z); t.add(lb); }
      if (ti === 3) { for (let v = 0; v < 4; v++) t.add(at(mesh(rbox(0.03, 0.025, 0.035, 0.008), bone), b.position.x - 0.05 + v * 0.035, y, b.position.z)); }
    } });
  // a desk lamp with a warm glow
  const lamp = new THREE.Group(); lamp.position.set(2.0, 0.66, -0.95); root.add(lamp);
  lamp.add(at(mesh(cyl(0.16, 0.18, 0.05, 24), glossy("#2a3a4a", 0.3)), 0, 0.025, 0));
  const a1 = mesh(cyl(0.02, 0.02, 1, 8), metal("#c8d0d8", 0.3)); placeRod(a1, V(0, 0.05, 0), V(-0.2, 0.75, 0.1)); lamp.add(a1);
  const a2 = mesh(cyl(0.02, 0.02, 1, 8), metal("#c8d0d8", 0.3)); placeRod(a2, V(-0.2, 0.75, 0.1), V(-0.6, 0.8, 0.35)); lamp.add(a2);
  const hdM = glossy("#ff9a3a", 0.3); hdM.side = THREE.DoubleSide; const hd = mesh(new THREE.ConeGeometry(0.14, 0.2, 24, 1, true), hdM); hd.position.set(-0.65, 0.72, 0.38); hd.rotation.z = 0.3; lamp.add(hd);
  lamp.add(at(mesh(new THREE.CircleGeometry(0.12, 24).rotateX(Math.PI / 2), emissiveGlow("#fff0c8", 1.3)), -0.63, 0.63, 0.38));
  shadowAll(root);
  const focus = trays[0].position.clone().add(V(0.2, 0.17, 0));
  return { root, focus, trays };
};

// ---------------------------------------------------------------- the two JAWS
export type Jaws = { root: THREE.Group; a: THREE.Group; b: THREE.Group; projA: THREE.Group; projB: THREE.Group };
const bigJaw = (kind: "A" | "B", bone: THREE.Material, tooth: THREE.Material) => {
  const g = new THREE.Group(), cv = new THREE.CatmullRomCurve3([V(-0.72, -0.02, 0), V(-0.2, 0.03, 0), V(0.3, 0.06, 0), V(0.72, 0.14, 0)]);
  g.add(mesh(new THREE.TubeGeometry(cv, 40, 0.075, 14), bone));
  const low = new THREE.CatmullRomCurve3([V(-0.72, -0.08, 0), V(-0.2, -0.05, 0), V(0.25, -0.03, 0), V(0.62, 0.04, 0)]); g.add(mesh(new THREE.TubeGeometry(low, 40, 0.06, 12), bone));
  for (const e of [cv.getPoint(0), cv.getPoint(1)]) g.add(at(mesh(sphere(0.077, 16, 12), bone), e.x, e.y, e.z));
  const add = (t: number, r: number, h: number, tilt = 0, cusps = false) => { const q = cv.getPoint(t), tg = cv.getTangent(t), m = mesh(cone(r, h, 12), tooth);
    m.position.copy(q).add(V(0, 0.06 + h / 2, 0)); m.rotation.z = -Math.atan2(tg.y, tg.x) * 0 + tilt; g.add(m);
    if (cusps) for (const s of [-1, 1]) { const c = mesh(cone(r * 0.55, h * 0.55, 10), tooth); c.position.copy(q).add(V(s * r * 1.1, 0.06 + h * 0.28, 0)); c.rotation.z = -s * 0.25; g.add(c); } };
  if (kind === "A") for (let i = 0; i < 13; i++) add(0.06 + i * 0.07, 0.034, 0.1, 0, true);
  else { for (let i = 0; i < 6; i++) add(0.08 + i * 0.1, 0.026, 0.06); for (const [t, h] of [[0.78, 0.26], [0.86, 0.3], [0.94, 0.24]] as [number, number][]) add(t, 0.045, h, -0.25); }
  shadowAll(g); return g;
};
const buildJaws = (): Jaws => {
  const root = new THREE.Group(), bone = satin("#ead3a2", 0.5), tooth = glossy("#fff8e6", 0.25);
  const projA = projector("#7fe7ff"), projB = projector("#ffb347"); projA.position.set(-0.95, 0, 0); projB.position.set(0.95, 0, 0); root.add(projA, projB);
  const a = bigJaw("A", bone, tooth), b = bigJaw("B", bone, tooth); a.position.set(-0.95, 1.0, 0); b.position.set(0.95, 1.0, 0); a.scale.setScalar(0.62); b.scale.setScalar(0.62); root.add(a, b);
  return { root, a, b, projA, projB };
};

// ---------------------------------------------------------------- PTEROSAURS (illustrative, long-tailed Triassic type)
export type Ptero = { root: THREE.Group; set: (f: number, o?: { flap?: number; rate?: number; phase?: number }) => void };
export const makePtero = (holo: boolean, body = "#9a5a36", wing = "#e09858", accent = "#ffcf5a"): Ptero => {
  const B = holo ? emissiveGlow("#7fe7ff", 0.9) : satin(body, 0.5), Wm = holo ? haloM("#7fe7ff", 0.22) : new THREE.MeshPhysicalMaterial({ color: wing, roughness: 0.55, side: THREE.DoubleSide, transparent: true, opacity: 0.92, sheen: 0.5, sheenColor: new THREE.Color("#ffd9a0") });
  const A = holo ? emissiveGlow("#c8fbff", 1.2) : glossy(accent, 0.3), eye = holo ? emissiveGlow("#ffffff", 1.5) : glossy("#111111", 0.1), bone = holo ? emissiveGlow("#c8fbff", 1.0) : satin("#6a3a22", 0.5);
  const root = new THREE.Group(), body3 = new THREE.Group(); root.add(body3);
  put(body3, at(mesh(sphere(1, 24, 16), B), 0, 0, 0)).scale.set(0.2, 0.085, 0.085);
  put(body3, at(mesh(sphere(1, 18, 12), B), 0.2, 0.035, 0)).scale.set(0.07, 0.05, 0.05);
  const head = at(new THREE.Group(), 0.26, 0.055, 0); body3.add(head);
  put(head, at(mesh(sphere(1, 20, 12), B), 0.08, 0.0, 0)).scale.set(0.12, 0.045, 0.042);
  put(head, at(mesh(sphere(1, 16, 10), B), 0.18, -0.012, 0)).scale.set(0.09, 0.018, 0.028);
  put(head, at(mesh(sphere(1, 12, 8), A), 0.05, 0.04, 0)).scale.set(0.05, 0.02, 0.008);
  for (const s of [-1, 1]) head.add(at(mesh(sphere(0.012, 8, 6), eye), 0.07, 0.018, s * 0.035));
  const tl = cyl(0.004, 0.018, 0.62, 8); tl.rotateZ(Math.PI / 2); tl.translate(-0.48, 0, 0); body3.add(mesh(tl, B));
  { const vs = new THREE.Shape(); vs.moveTo(0, 0); vs.lineTo(-0.06, 0.045); vs.lineTo(-0.13, 0); vs.lineTo(-0.06, -0.045); vs.closePath(); const vm = mesh(new THREE.ShapeGeometry(vs), holo ? haloM("#c8fbff", 0.6) : new THREE.MeshPhysicalMaterial({ color: accent, side: THREE.DoubleSide, roughness: 0.4 })); vm.position.set(-0.78, 0, 0); body3.add(vm); }
  for (const s of [-1, 1]) { const lg = mesh(cyl(0.008, 0.012, 0.16, 6), B); lg.position.set(-0.14, -0.05, s * 0.05); lg.rotation.set(0, 0, 1.2); body3.add(lg); }
  const sideW: { inner: THREE.Group; outer: THREE.Group; s: number }[] = [];
  const flat = (pts: [number, number][], m: THREE.Material) => { const sh = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath(); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return mesh(g, m); };
  for (const s of [-1, 1]) {
    const inner = at(new THREE.Group(), 0.08, 0.035, s * 0.07); body3.add(inner);
    const el = V(-0.03, 0, s * 0.17), wr = V(0.03, 0, s * 0.4);
    const b1 = mesh(cyl(0.012, 0.012, 1, 6), bone); placeRod(b1, V(0, 0, 0), el); inner.add(b1);
    const b2 = mesh(cyl(0.01, 0.01, 1, 6), bone); placeRod(b2, el, wr); inner.add(b2);
    inner.add(flat([[0.02, 0], [el.x, el.z], [wr.x, wr.z], [-0.12, s * 0.38], [-0.2, s * 0.16], [-0.2, s * 0.02]], Wm));
    const outer = new THREE.Group(); outer.position.copy(wr); inner.add(outer);
    const tip = V(-0.2, 0, s * 0.72), mid = V(-0.02, 0, s * 0.36);
    for (const [a, b] of [[V(0, 0, 0), V(0.0, 0, s * 0.08)], [V(0.0, 0, s * 0.08), mid], [mid, tip]] as [THREE.Vector3, THREE.Vector3][]) { const r = mesh(cyl(0.009, 0.009, 1, 6), bone); placeRod(r, a, b); outer.add(r); }
    for (let k = 0; k < 3; k++) { const c = mesh(cone(0.006, 0.03, 6), A); c.position.set(0.02, 0, s * 0.02 * k); c.rotation.z = -Math.PI / 2; outer.add(c); }
    outer.add(flat([[0, 0], [0.0, s * 0.08], [mid.x, mid.z], [tip.x, tip.z], [-0.17, s * 0.46], [-0.15, s * 0.2], [-0.15, -s * 0.02]], Wm));
    sideW.push({ inner, outer, s });
  }
  if (!holo) shadowAll(root);
  const set = (f: number, o: { flap?: number; rate?: number; phase?: number } = {}) => {
    const fl = o.flap ?? 0.5, q = f * (o.rate ?? 0.3) + (o.phase ?? 0), sn = Math.sin(q);
    for (const w of sideW) { w.inner.rotation.set(w.s * (0.12 + fl * 0.55 * sn), 0, 0); w.outer.rotation.set(w.s * (0.06 + fl * 0.4 * Math.sin(q - 0.7)), 0, 0); }
    body3.position.y = -fl * 0.03 * sn; head.rotation.z = 0.05 * Math.sin(q * 0.5);
  };
  set(0);
  return { root, set };
};

// ---------------------------------------------------------------- the MUSEUM gallery and its diorama
export type Museum = { root: THREE.Group; plinthTop: THREE.Vector3; dioFloor: THREE.Vector3; glass: THREE.Mesh };
export const DIO_S = 0.042;
const buildMuseum = (): Museum => {
  const root = new THREE.Group(), wall = satin("#17363c", 0.85), brass = metal("#d8a64a", 0.3);
  const woodT = dataTex(128, 128, (d) => { const n = noise3(3760); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const k = n(x / 40, y / 4, 0, 3), plank = (Math.floor(y / 32) % 2) * 6, c = [92 + k * 40 + plank, 62 + k * 26 + plank, 44 + k * 16]; d.set([c[0], c[1], c[2], 255], (y * 128 + x) * 4); } }); woodT.repeat.set(6, 6);
  const floor = mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: woodT, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 })); floor.receiveShadow = true; root.add(floor);
  // the back wall with the diorama opening (x -2.7..2.7, y 0.6..3.2)
  const Z = -3.2;
  root.add(at(mesh(new THREE.BoxGeometry(8, 7, 0.3), wall), -6.7, 3.5, Z - 0.15), at(mesh(new THREE.BoxGeometry(8, 7, 0.3), wall), 6.7, 3.5, Z - 0.15));
  root.add(at(mesh(new THREE.BoxGeometry(5.4, 0.6, 0.3), wall), 0, 0.3, Z - 0.15), at(mesh(new THREE.BoxGeometry(5.4, 3.8, 0.3), wall), 0, 5.1, Z - 0.15));
  for (const [a, b] of [[V(-2.7, 0.6, Z), V(2.7, 0.6, Z)], [V(-2.7, 3.2, Z), V(2.7, 3.2, Z)], [V(-2.7, 0.6, Z), V(-2.7, 3.2, Z)], [V(2.7, 0.6, Z), V(2.7, 3.2, Z)]] as [THREE.Vector3, THREE.Vector3][]) {
    const r = mesh(cyl(0.05, 0.05, 1, 10), brass); placeRod(r, a, b); root.add(r); }
  // the diorama box: a dark interior, a painted warm sky at the back
  const skyT = dataTex(4, 64, (d) => { for (let y = 0; y < 64; y++) { const t = y / 63, c = [255 * (0.98 - 0.35 * t), 255 * (0.78 - 0.2 * t), 255 * (0.55 + 0.25 * t)]; for (let x = 0; x < 4; x++) d.set([c[0], c[1], c[2], 255], (y * 4 + x) * 4); } });
  skyT.wrapS = THREE.ClampToEdgeWrapping; skyT.wrapT = THREE.ClampToEdgeWrapping;
  root.add(at(mesh(new THREE.PlaneGeometry(6.2, 3.4), new THREE.MeshBasicMaterial({ map: skyT, fog: false })), 0, 2.2, Z - 4.4));
  for (const s of [-1, 1]) root.add(at(mesh(new THREE.BoxGeometry(0.2, 3.2, 4.4), satin("#24343a", 0.9)), s * 2.85, 2.0, Z - 2.2));
  root.add(at(mesh(new THREE.BoxGeometry(5.8, 0.2, 4.4), satin("#24343a", 0.9)), 0, 3.4, Z - 2.2), at(mesh(new THREE.BoxGeometry(5.8, 0.6, 4.4), satin("#3a2c22", 0.9)), 0, 0.3, Z - 2.2));
  const glass = mesh(new THREE.PlaneGeometry(5.4, 2.6), glassMat(0.08, "#e6f8ff")); glass.position.set(0, 1.9, Z + 0.02); root.add(glass);
  // the plinth for the slab, with a brass trim, and soft spotlight cones
  root.add(at(mesh(rbox(3.4, 0.86, 2.1, 0.05), satin("#20262c", 0.6)), 1.5, 0.43, 0.2));
  const trim = mesh(new THREE.TorusGeometry(1, 0.02, 6, 4), brass); trim.rotation.set(Math.PI / 2, 0, Math.PI / 4); trim.scale.set(1.25, 0.77, 1); trim.position.set(1.5, 0.86, 0.2); root.add(trim);
  for (const x of [-1.8, 1.5]) { const c = mesh(new THREE.ConeGeometry(1.5, 6, 32, 1, true), haloM("#ffe6b0", 0.05)); c.position.set(x, 3.6, x > 0 ? 0.2 : 0.8); root.add(c); }
  shadowAll(root); floor.castShadow = false;
  return { root, plinthTop: V(1.5, 0.86, 0.2), dioFloor: V(0, 0.6 + 0.02, Z - 2.0), glass };
};

// ---------------------------------------------------------------- the world
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; dots: THREE.InstancedMesh; magnifier: THREE.Group; hat: THREE.Group };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; plateoA: Plateo; plateoB: Plateo; slab: Slab; quarry: Quarry; map: MapBoard; land: Land; lab: Lab; jaws: Jaws; ptA: Ptero; ptB: Ptero; ptC: Ptero; holoA: Ptero; holoB: Ptero; museum: Museum; studio: THREE.Group; props: Props };
const buildStudio = () => {
  const root = new THREE.Group();
  const gridT = dataTex(128, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const l = x % 32 < 2 || y % 32 < 2, c = l ? [70, 60, 40] : [26, 20, 16]; d.set([c[0], c[1], c[2], 255], (y * 128 + x) * 4); } }); gridT.repeat.set(16, 16);
  const floor = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({ map: gridT, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; floor.receiveShadow = true; root.add(floor);
  return root;
};
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#e8c9a0"), 200, 400); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#ffe2b0", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 9, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#9fe8ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffc8a0", 1.0); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#dfeaff", "#5a4030", 0.85); scene.add(fill);
  const dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  // a small field hat (a yellow hard hat) that sits on Mike's head
  const hat = new THREE.Group(); hat.position.set(0, 0.27, 0.0); hat.rotation.x = -0.12; mike.ballHead.add(hat);
  { const y = glossy("#ffc93a", 0.25); const dome = mesh(new THREE.SphereGeometry(0.3, 40, 20, 0, TAU, 0, Math.PI / 2), y); dome.scale.set(1, 0.72, 1.04); hat.add(dome);
    const brim = mesh(cyl(0.38, 0.38, 0.025, 40), y); brim.scale.set(1, 1, 1.12); brim.position.set(0, 0.0, 0.04); hat.add(brim);
    const ridge = mesh(cyl(0.035, 0.035, 0.52, 12), y); ridge.rotation.x = Math.PI / 2; ridge.position.y = 0.2; ridge.scale.set(1, 1, 0.6); hat.add(ridge); hat.visible = false; }
  const plateoA = makePlateo("#7fa24c", "#4f6e30", "#e6d29a", 1), plateoB = makePlateo("#a2a64e", "#6a6a2e", "#ecd8a2", 2); scene.add(plateoA.root, plateoB.root);
  const slab = buildSlab(); scene.add(slab.root);
  const quarry = buildQuarry(); scene.add(quarry.root);
  const map = buildMap(); scene.add(map.root);
  const land = buildLand(); scene.add(land.root);
  const lab = buildLab(); scene.add(lab.root);
  const jaws = buildJaws(); scene.add(jaws.root);
  const ptA = makePtero(false), ptB = makePtero(false, "#7a4a3a", "#d07a4a", "#ffd34a"), ptC = makePtero(false, "#8a6a3a", "#e0b060", "#ff8a4a"), holoA = makePtero(true), holoB = makePtero(true);
  scene.add(ptA.root, ptB.root, ptC.root, holoA.root, holoB.root);
  const museum = buildMuseum(); scene.add(museum.root);
  const studio = buildStudio(); scene.add(studio);
  const magnifier = new THREE.Group(); scene.add(magnifier);
  { const mring = mesh(new THREE.TorusGeometry(0.2, 0.025, 16, 64), metal("#e0b04a", 0.2)); mring.position.y = 0.42; magnifier.add(mring);
    const lens = mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.02, transparent: true, opacity: 0.2, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); lens.position.y = 0.42; magnifier.add(lens);
    const shine = mesh(new THREE.RingGeometry(0.12, 0.15, 32, 1, 0.6, 0.9), haloM("#ffffff", 0.5)); shine.position.set(0, 0.42, 0.01); magnifier.add(shine);
    const handle = mesh(cyl(0.028, 0.034, 0.24, 16), glossy("#0f8f86", 0.3)); handle.position.y = 0.11; magnifier.add(handle); }
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  const dots = new THREE.InstancedMesh(sphere(0.028, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffe08a", toneMapped: false }), 48); scene.add(dots);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, plateoA, plateoB, slab, quarry, map, land, lab, jaws, ptA, ptB, ptC, holoA, holoB, museum, studio, props: { sparkles, rings, dots, magnifier, hat } };
};

export type Name = "mike" | "hat" | "magnifier" | "plateoA" | "plateoB" | "slab" | "quarry" | "map" | "land" | "lab" | "jaws" | "ptA" | "ptB" | "ptC" | "holoA" | "holoB" | "museum" | "studio" | "sparkles" | "rings" | "dots";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, hat: P.hat, magnifier: P.magnifier, plateoA: w.plateoA.root, plateoB: w.plateoB.root, slab: w.slab.root, quarry: w.quarry.root, map: w.map.root,
    land: w.land.root, lab: w.lab.root, jaws: w.jaws.root, ptA: w.ptA.root, ptB: w.ptB.root, ptC: w.ptC.root, holoA: w.holoA.root, holoB: w.holoB.root, museum: w.museum.root, studio: w.studio,
    sparkles: P.sparkles, rings: P.rings[0], dots: P.dots };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const m of P.rings) m.visible = on.has("rings");
};
export { fresnel };
