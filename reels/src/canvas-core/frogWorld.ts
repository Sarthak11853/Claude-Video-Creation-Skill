// THE FROZEN-FROG FILM'S WORLD. Characters and props of "The Frog That Survives Being Frozen!", built once (memo) and
// posed from the frame alone by the shots in frog.ts.
//
//   Frog      a cartoon wood frog (Lithobates sylvaticus): tan-brown back with a few darker flecks and two pale
//             ridge lines, a dark brown mask from each eye back past the ear drum, a pale cream underside, bronze
//             eyes with a horizontal pupil, four limbs (front: three bones and four rounded toes; hind: long thigh,
//             shin and foot). Built in body space (+z forward, y up, belly toes on y = 0); poseFrog folds the hind
//             legs to sit, unfolds them to hop, tucks everything tight and frosts the skin when frozen.
//   Forest    one woodland clearing for every season: a ground whose colour goes autumn -> snow -> spring, leaf
//             litter, trunks with canopies (amber in autumn, bare with snow caps in winter, green and blossom in
//             spring), mossy stones, falling snow, a spring pond with lily pads and fresh shoots.
//   Shelter   the frog's winter hiding place as a cutaway: a dome of leaf litter cut in half, the cut face showing
//             soil and a hollow where the frog rests; a snow blanket that thickens over it and melts away.
//   Insides   (all stylised, non-graphic illustrations, not to scale)
//             tissue: rounded cells with blue ice crystals that grow only in the spaces BETWEEN them;
//             holo frog: a glowing outline with the liver, vessels and golden glucose specks flowing to cells;
//             heart: a soft translucent cartoon heart with a pulse ring.
//   Props     Mike's little flashlight, a blank flip calendar, the sun and the moon, sparkles, petals.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { haloCard } from "./glowWorld";
import { buildPlatform } from "./gpsWorld";
import { holoMat } from "./zombieantWorld";

const TAU = Math.PI * 2;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.7) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
const glassMat = (opacity = 0.2, color: THREE.ColorRepresentation = "#ffffff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const rbox = (w: number, h: number, d: number, r = 0.05, s = 4) => new RoundedBoxGeometry(w, h, d, s, r);
const shadowAll = (o: THREE.Object3D, cast = true, receive = true) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = cast; m.receiveShadow = receive; } });
export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** a smooth value noise in 2D, seeded */
const noise2 = (seed: number) => { const r = rand(seed), P = Array.from({ length: 256 }, () => r());
  const h = (x: number, y: number) => P[((x * 73856093) ^ (y * 19349663)) & 255];
  return (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); }; };

/** a unit capsule along +y from 0 to 1, placed between two points */
const UP = v3(0, 1, 0);
const bone = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number) => { const d = b.clone().sub(a), L = Math.max(1e-4, d.length());
  m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(r, L, r); };
const capsuleGeo = (() => { const g = new THREE.CapsuleGeometry(1, 1, 8, 16); g.translate(0, 0.5, 0); return g; })();
// a capsule of radius 1 along 0..1 would bulge past both ends by its radius: a bone mesh scales x/z by r and y by L,
// so the caps squash; that reads as a soft rounded limb, which suits the cartoon style.

// ---------------------------------------------------------------- THE FROG
export type FrogLeg = { side: number; hind: boolean; segs: THREE.Mesh[]; toes: THREE.Mesh[] };
export type Frog = { root: THREE.Group; body: THREE.Group; skin: THREE.MeshPhysicalMaterial[]; belly: THREE.MeshPhysicalMaterial; eyes: THREE.Group[]; lids: THREE.Mesh[]; throat: THREE.Mesh; legs: FrogLeg[]; frost: THREE.Mesh; holo: boolean };
const FROG_TAN = new THREE.Color("#b98654"), FROG_BELLY = new THREE.Color("#f3e6cc"), FROST_TINT = new THREE.Color("#d6e6f2");
/** a body ellipsoid with vertex colours: tan above, cream below, a few darker flecks, two pale ridges */
const frogBodyGeo = (seed: number) => { const g = sphere(1, 48, 32), p = g.getAttribute("position"), col = new Float32Array(p.count * 3), r = rand(seed), n = noise2(seed + 1), c = new THREE.Color();
  const spots = Array.from({ length: 9 }, () => [r() * 1.6 - 0.8, 0.2 + r() * 0.7, r() * 1.4 - 0.7]);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    c.set("#ffffff");
    const belly = sstep(-0.05, -0.35, y), ridge = Math.exp(-Math.pow((Math.abs(x) - 0.55) / 0.08, 2)) * sstep(0.1, 0.5, y);
    let k = 1 - 0.12 * n(x * 3 + 4, z * 3 + 2); for (const s of spots) { const d = Math.hypot(x - s[0], y - s[1], z - s[2]); k -= 0.28 * sstep(0.22, 0.12, d); }
    c.setRGB(k, k, k).lerp(new THREE.Color(1.15, 1.1, 1.0), ridge * 0.6);
    col.set([lerp(c.r, 1, belly), lerp(c.g, 1, belly), lerp(c.b, 1, belly)], i * 3);
    // belly flag in the alpha-less colour: cream comes from the colour mix below
    if (belly > 0.5) { col[i * 3] = 1; col[i * 3 + 1] = 1; col[i * 3 + 2] = 1; } }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g; };
export const buildFrog = (o: { holo?: boolean; seed?: number } = {}): Frog => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hm = o.holo ? holoMat("#8fffc8", 1.2) : null;
  const skinMat = (vc = true) => new THREE.MeshPhysicalMaterial({ color: FROG_TAN.clone(), vertexColors: vc, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.3, sheenColor: new THREE.Color("#ffe2b8") });
  const skin: THREE.MeshPhysicalMaterial[] = [], belly = new THREE.MeshPhysicalMaterial({ color: FROG_BELLY.clone(), roughness: 0.45, clearcoat: 0.4, sheen: 0.3, sheenColor: new THREE.Color("#ffffff") });
  const M = (): THREE.Material => { if (hm) return hm; const m = skinMat(); skin.push(m); return m; };
  const plainSkin = hm ? null : skinMat(false); if (plainSkin) skin.push(plainSkin);
  const Mp = (): THREE.Material => hm ?? plainSkin!;
  // torso: tan back, cream underside (a second, slightly smaller cream ellipsoid fills the belly)
  const torso = mesh(frogBodyGeo(o.seed ?? 3), M()); torso.position.set(0, 0.17, -0.02); torso.scale.set(0.2, 0.135, 0.27); torso.rotation.x = -0.32; body.add(torso);
  const under = mesh(sphere(1, 32, 20), hm ?? belly); under.position.set(0, 0.145, 0.0); under.scale.set(0.185, 0.115, 0.25); under.rotation.x = -0.32; body.add(under);
  const head = mesh(frogBodyGeo((o.seed ?? 3) + 7), M()); head.position.set(0, 0.235, 0.2); head.scale.set(0.165, 0.105, 0.16); head.rotation.x = -0.12; body.add(head);
  const throat = mesh(sphere(1, 28, 16), hm ?? belly); throat.position.set(0, 0.19, 0.23); throat.scale.set(0.14, 0.07, 0.12); body.add(throat);
  const snout = mesh(sphere(1, 28, 16), Mp()); snout.position.set(0, 0.225, 0.31); snout.scale.set(0.1, 0.07, 0.08); body.add(snout);
  // a gentle smile
  if (!hm) { const smile = mesh(new THREE.TorusGeometry(0.11, 0.006, 8, 32, 1.9), new THREE.MeshStandardMaterial({ color: "#4a2c18", roughness: 0.6 })); smile.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI + (Math.PI - 1.9) / 2); smile.position.set(0, 0.205, 0.235); body.add(smile); }
  // the dark mask behind each eye, and the eyes
  const eyes: THREE.Group[] = [], lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    if (!hm) { const mask = mesh(sphere(1, 24, 16), new THREE.MeshPhysicalMaterial({ color: "#3e2516", roughness: 0.45, clearcoat: 0.5 })); mask.position.set(s * 0.128, 0.238, 0.17); mask.scale.set(0.05, 0.045, 0.1); mask.rotation.y = s * 0.3; body.add(mask);
      const drum = mesh(sphere(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: "#5a3620", roughness: 0.4, clearcoat: 0.6 })); drum.position.set(s * 0.15, 0.235, 0.12); drum.scale.set(0.02, 0.032, 0.032); body.add(drum); }
    const eye = new THREE.Group(); eye.position.set(s * 0.095, 0.3, 0.255); body.add(eye); eyes.push(eye);
    const ball = mesh(sphere(0.052, 28, 20), hm ?? new THREE.MeshPhysicalMaterial({ color: "#c99a3c", roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02 })); eye.add(ball);
    if (!hm) { const pupil = mesh(sphere(1, 20, 12), new THREE.MeshPhysicalMaterial({ color: "#120a06", roughness: 0.05, clearcoat: 1 })); pupil.position.set(s * 0.012, 0.0, 0.04); pupil.scale.set(0.03, 0.017, 0.016); eye.add(pupil);
      const hl = mesh(sphere(0.011, 10, 8), glow("#ffffff", 1.3)); hl.position.set(s * 0.004 - 0.012, 0.022, 0.045); eye.add(hl); }
    const lid = mesh(sphere(0.056, 28, 20, ), Mp()); lid.scale.set(1, 0.05, 1); eye.add(lid); lids.push(lid);
  }
  // limbs
  const legs: FrogLeg[] = [];
  for (const hind of [false, true]) for (const s of [-1, 1]) {
    const segs = [0, 1, 2].map(() => mesh(capsuleGeo, Mp())), toes: THREE.Mesh[] = [];
    segs.forEach((m) => body.add(m));
    for (let k = 0; k < (hind ? 5 : 4); k++) { const t = mesh(sphere(1, 12, 8), Mp()); body.add(t); toes.push(t); }
    legs.push({ side: s, hind, segs, toes });
  }
  const frost = mesh(sphere(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: "#eef7ff", roughness: 0.2, transparent: true, opacity: 0, depthWrite: false, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color("#bfe6ff") }));
  frost.position.set(0, 0.17, 0.05); frost.scale.set(0.23, 0.17, 0.36); body.add(frost);
  if (!hm) shadowAll(root, true, false);
  return { root, body, skin, belly, eyes, lids, throat, legs, frost, holo: !!o.holo };
};
export type FrogPose = { hop?: number; crouch?: number; frozen?: number; eyes?: number; breathe?: number; f?: number; look?: number };
/** pose the frog: hop 0..1 is one jump (0 = sitting, 0.2 crouched, 0.35 legs out, 0.85 landing), frozen 0..1 tucks
 *  and frosts it, eyes 1 = open */
export const poseFrog = (fr: Frog, o: FrogPose) => {
  const h = o.hop ?? 0, frz = o.frozen ?? 0, f = o.f ?? 0;
  const ext = h <= 0 ? 0 : h < 0.15 ? 0 : h < 0.35 ? sstep(0.15, 0.35, h) : 1 - sstep(0.5, 0.85, h);   // hind legs out
  const crouch = (o.crouch ?? 0) + (h > 0 && h < 0.2 ? Math.sin(Math.PI * h / 0.2) * 0.6 : 0), tuck = frz;
  fr.body.position.set(0, -0.02 * crouch - 0.015 * tuck, 0); fr.body.rotation.set(-0.25 * ext + 0.08 * crouch + 0.06 * tuck, (o.look ?? 0), 0);
  const br = (o.breathe ?? 1) * (1 - frz), th = 1 + 0.08 * br * Math.max(0, Math.sin(f / 3.5));
  fr.throat.scale.set(0.14 * th, 0.07 * th, 0.12);
  const open = (o.eyes ?? 1) * (1 - frz);
  fr.lids.forEach((l) => { l.scale.set(1, lerp(1.0, 0.05, open), 1); l.position.y = 0.012 * open; });
  for (const L of fr.legs) { const s = L.side;
    if (L.hind) {
      const hip = v3(s * 0.13, 0.12, -0.17);
      const knee = v3(s * lerp(0.25, 0.15, ext) * (1 - 0.15 * tuck), lerp(0.09, 0.1, ext), lerp(0.02, -0.38, ext));
      const ankle = v3(s * lerp(0.2, 0.13, ext) * (1 - 0.15 * tuck), lerp(0.04, 0.05, ext), lerp(-0.19, -0.62, ext));
      const toe = v3(s * lerp(0.26, 0.15, ext) * (1 - 0.15 * tuck), lerp(0.015, 0.02, ext), lerp(0.08, -0.86, ext));
      bone(L.segs[0], hip, knee, 0.052); bone(L.segs[1], knee, ankle, 0.038); bone(L.segs[2], ankle, toe, 0.026);
      L.toes.forEach((t, k) => { const a = (k - 2) * 0.22 + s * 0.15, d = toe.clone().sub(ankle).setY(0).normalize(), side = v3(d.z, 0, -d.x);
        t.position.copy(toe).addScaledVector(d, 0.035 + 0.01 * Math.cos(a * 3)).addScaledVector(side, a * 0.15); t.scale.setScalar(0.016); });
    } else {
      const reach = ext * 0.5 + (h > 0.6 && h < 0.9 ? 0.5 * Math.sin(Math.PI * (h - 0.6) / 0.3) : 0);
      const sh = v3(s * 0.11, 0.17, 0.18), el = v3(s * (0.16 - 0.03 * tuck), lerp(0.1, 0.12, reach), lerp(0.22, 0.28, reach) - 0.03 * tuck), wr = v3(s * (0.14 - 0.03 * tuck), 0.025, lerp(0.29, 0.4, reach) - 0.05 * tuck);
      const hand = wr.clone().add(v3(s * 0.01, -0.01, 0.03));
      bone(L.segs[0], sh, el, 0.035); bone(L.segs[1], el, wr, 0.028); bone(L.segs[2], wr, hand, 0.022);
      L.toes.forEach((t, k) => { const a = (k - 1.5) * 0.5 + s * 0.2; t.position.copy(hand).add(v3(Math.sin(a) * 0.035, -0.008, Math.cos(a) * 0.035)); t.scale.setScalar(0.014); });
    } }
  // frost: the skin pales and a glittering film covers it
  if (!fr.holo) { for (const m of fr.skin) { m.color.copy(FROG_TAN).lerp(FROST_TINT, 0.42 * frz); m.roughness = 0.38 + 0.25 * frz; }
    fr.belly.color.copy(FROG_BELLY).lerp(FROST_TINT, 0.4 * frz); (fr.frost.material as THREE.MeshPhysicalMaterial).opacity = 0.32 * frz; fr.frost.visible = frz > 0.01; }
  else fr.frost.visible = false;
};
/** where a hop carries the frog: 0..1 -> forward distance 0..1 and height */
export const hopArc = (h: number) => { const t = sstep(0.2, 0.85, h); return { fwd: t, up: Math.sin(Math.PI * t) }; };

// ---------------------------------------------------------------- THE FOREST
export const gh = (x: number, z: number) => { const d = Math.hypot(x, z); const n = noise2(4101); return 0.25 * sstep(4, 12, d) * (n(x * 0.25 + 9, z * 0.25 + 3) - 0.3); };
const LEAF_LITTER = (() => { const g = new THREE.PlaneGeometry(1, 1, 6, 8), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), v = y + 0.5, w = Math.sin(Math.PI * v) * (1 - 0.1 * v); p.setXYZ(i, x * w * 0.6, 0.06 * x * x * 4 + 0.04 * Math.sin(v * 3), y); }
  g.computeVertexNormals(); return g; })();
export type Season = { autumn: number; snow: number; spring: number };
export type Forest = { root: THREE.Group; floor: THREE.Mesh; litter: THREE.InstancedMesh; canopies: THREE.Mesh[]; blossoms: THREE.Mesh[]; snowCaps: THREE.Mesh[]; stones: THREE.Group; set: (s: Season) => void;
  pond: THREE.Group; water: THREE.Mesh; pads: THREE.Group; shoots: THREE.InstancedMesh; flowers: THREE.Group; snowfall: THREE.InstancedMesh; petals: THREE.InstancedMesh; ripples: THREE.Mesh[] };
export const POND = { x: 1.6, z: -2.4, r: 1.5 };
const buildForest = (): Forest => {
  const root = new THREE.Group(), r = rand(4201), n = noise2(4202), n2 = noise2(4203);
  const g = new THREE.PlaneGeometry(44, 44, 160, 160); g.rotateX(-Math.PI / 2);
  const p = g.getAttribute("position"), N = p.count, A = new Float32Array(N * 3), S = new Float32Array(N * 3), P = new Float32Array(N * 3), col = new Float32Array(N * 3), c = new THREE.Color();
  for (let i = 0; i < N; i++) { const x = p.getX(i), z = p.getZ(i), a = n(x * 0.5, z * 0.5), b = n2(x * 2, z * 2);
    const pd = Math.hypot(x - POND.x, z - POND.z), bank = sstep(POND.r + 0.25, POND.r - 0.1, pd);
    p.setY(i, gh(x, z) - 0.12 * bank);
    c.set("#8a5a2e").lerp(new THREE.Color("#c27a32"), a).lerp(new THREE.Color("#5f6a2a"), sstep(0.6, 0.85, b) * 0.6); A.set([c.r, c.g, c.b], i * 3);
    c.set("#f4f8ff").lerp(new THREE.Color("#d8e6f6"), a * 0.6); S.set([c.r, c.g, c.b], i * 3);
    c.set("#5fae3a").lerp(new THREE.Color("#8fd04a"), a).lerp(new THREE.Color("#3f8a3a"), sstep(0.55, 0.85, b) * 0.6).lerp(new THREE.Color("#6a5236"), bank); P.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const floor = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })); floor.receiveShadow = true; root.add(floor);
  // leaf litter
  const NL = 360, litter = new THREE.InstancedMesh(LEAF_LITTER, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.75, side: THREE.DoubleSide }), NL);
  const LP = Array.from({ length: NL }, () => { let x = 0, z = 0; do { x = (r() - 0.5) * 14; z = (r() - 0.5) * 12 - 1; } while (Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.1); return [x, z, 0.18 + r() * 0.2, r() * TAU, (r() - 0.5) * 0.4, r()]; });
  const LC = ["#c0602a", "#d9902e", "#8a3f1e", "#e0b040", "#a85428", "#7a5a2a"].map((h) => new THREE.Color(h));
  litter.receiveShadow = true; root.add(litter);
  // trees
  const canopies: THREE.Mesh[] = [], blossoms: THREE.Mesh[] = [], snowCaps: THREE.Mesh[] = [];
  const bark = new THREE.MeshStandardMaterial({ color: "#5a3f2c", roughness: 0.9 });
  const TREES: [number, number, number][] = [[-3.2, -3.4, 0.28], [3.9, -4.2, 0.32], [-1.0, -6.2, 0.3], [5.6, -7.2, 0.36], [-5.2, -6.4, 0.34], [1.8, -8.8, 0.3], [-3.0, -10, 0.4], [7.4, -3.0, 0.3], [-7.0, -2.6, 0.32], [8.8, -9.5, 0.4], [-8.6, -9.0, 0.36], [0.2, -12, 0.42]];
  for (const [x, z, rr] of TREES) { const t = mesh(new THREE.CylinderGeometry(rr * 0.7, rr, 7, 18), bark); t.position.set(x, 3.5, z); t.castShadow = true; root.add(t);
    for (let k = 0; k < 3; k++) { const br = mesh(new THREE.CylinderGeometry(rr * 0.18, rr * 0.3, 1.8, 10), bark); const a = r() * TAU; br.position.set(x + Math.cos(a) * 0.5, 4.6 + k * 0.7, z + Math.sin(a) * 0.5); br.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); root.add(br); }
    const cg = new THREE.IcosahedronGeometry(1, 3), cp = cg.getAttribute("position"); for (let i = 0; i < cp.count; i++) { const v = v3().fromBufferAttribute(cp, i); v.multiplyScalar(1 + 0.18 * (n(v.x * 2 + x, v.y * 2 + v.z * 2 + z) - 0.5)); cp.setXYZ(i, v.x, v.y, v.z); } cg.computeVertexNormals();
    const can = mesh(cg, satin("#d98a2e", 0.7)); can.position.set(x, 6.6, z); can.scale.set(1.9, 1.5, 1.9); can.castShadow = true; root.add(can); canopies.push(can);
    const bl = mesh(cg, satin("#ffb6d0", 0.6)); bl.position.set(x + 0.2, 6.9, z + 0.4); bl.scale.set(1.2, 0.9, 1.2); root.add(bl); blossoms.push(bl);
    const cap = mesh(new THREE.SphereGeometry(rr * 1.1, 18, 10, 0, TAU, 0, Math.PI / 2), satin("#f6fbff", 0.5)); cap.position.set(x, 7.0, z); cap.scale.set(1, 0.5, 1); root.add(cap); snowCaps.push(cap); }
  // stones
  const stones = new THREE.Group(); root.add(stones);
  for (const [x, z, s] of [[-1.9, -1.2, 0.32], [2.4, 0.6, 0.24], [-2.6, 0.9, 0.2], [0.2, -3.4, 0.26]] as [number, number, number][]) { const st = mesh(new THREE.DodecahedronGeometry(s, 1), satin("#8a8f96", 0.8)); st.position.set(x, gh(x, z) + s * 0.4, z); st.scale.y = 0.6; st.castShadow = true; st.receiveShadow = true; stones.add(st); }
  // the spring pond
  const pond = new THREE.Group(); pond.position.set(POND.x, 0, POND.z); root.add(pond);
  const water = mesh(new THREE.CircleGeometry(POND.r, 64), new THREE.MeshPhysicalMaterial({ color: "#3fb7d8", roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.9, envMapIntensity: 1.2 }));
  water.rotation.x = -Math.PI / 2; water.position.y = -0.05; water.receiveShadow = true; pond.add(water);
  const ripples: THREE.Mesh[] = []; for (let k = 0; k < 3; k++) { const rp = mesh(new THREE.RingGeometry(0.95, 1, 48), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false })); rp.rotation.x = -Math.PI / 2; rp.position.y = -0.04; pond.add(rp); ripples.push(rp); }
  const pads = new THREE.Group(); pond.add(pads);
  for (const [x, z, s] of [[-0.6, 0.3, 0.26], [0.5, -0.5, 0.3], [0.1, 0.7, 0.2], [-0.2, -0.8, 0.22]] as [number, number, number][]) { const pd = mesh(new THREE.CircleGeometry(s, 32, 0.3, TAU - 0.6), satin("#4fa83a", 0.5)); pd.rotation.x = -Math.PI / 2; pd.position.set(x, -0.035, z); pads.add(pd); }
  { const fl = mesh(sphere(0.07, 16, 10), satin("#ff9ac8", 0.5)); fl.position.set(0.55, -0.01, -0.5); fl.scale.y = 0.6; pads.add(fl); }
  const NS = 140, shoots = new THREE.InstancedMesh(new THREE.ConeGeometry(0.025, 1, 6), satin("#6fcf3a", 0.6), NS);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < NS; i++) { const a = r() * TAU, d = POND.r + 0.05 + r() * 0.5, x = POND.x + Math.cos(a) * d, z = POND.z + Math.sin(a) * d, h = 0.25 + r() * 0.45;
    e.set((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4); q.setFromEuler(e); m.compose(v3(x, gh(x, z) + h / 2 - 0.02, z), q, v3(1, h, 1)); shoots.setMatrixAt(i, m); } }
  root.add(shoots);
  const flowers = new THREE.Group(); root.add(flowers);
  { const cols = ["#ff8ac0", "#ffd84a", "#ffffff", "#c88aff", "#ff9a6a"]; for (let i = 0; i < 40; i++) { let x = 0, z = 0; do { x = (r() - 0.5) * 10; z = -r() * 7 + 1.2; } while (Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.3 || Math.abs(x) < 0.9 && z > -1.2);
    const fg = new THREE.Group(); fg.position.set(x, gh(x, z), z); flowers.add(fg); const stem = mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.22, 6), satin("#4f9a2a")); stem.position.y = 0.11; fg.add(stem);
    const pm = satin(cols[i % cols.length], 0.5); for (let k = 0; k < 5; k++) { const pt = mesh(sphere(0.03, 10, 8), pm); const a = (k / 5) * TAU; pt.position.set(Math.cos(a) * 0.035, 0.23, Math.sin(a) * 0.035); pt.scale.set(1, 0.4, 1); fg.add(pt); }
    const ctr = mesh(sphere(0.022, 10, 8), satin("#ffcf3a", 0.4)); ctr.position.y = 0.235; fg.add(ctr); } }
  const snowfall = new THREE.InstancedMesh(sphere(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95 }), 260); snowfall.frustumCulled = false; root.add(snowfall);
  const petals = new THREE.InstancedMesh(new THREE.CircleGeometry(0.04, 8), new THREE.MeshStandardMaterial({ color: "#ffb8d6", side: THREE.DoubleSide, roughness: 0.5 }), 120); petals.frustumCulled = false; root.add(petals);
  let last = "";
  const set = (s: Season) => { const key = `${s.autumn.toFixed(3)}|${s.snow.toFixed(3)}|${s.spring.toFixed(3)}`; if (key === last) return; last = key;
    const ca = floor.geometry.getAttribute("color") as THREE.BufferAttribute, arr = ca.array as Float32Array;
    for (let i = 0; i < N * 3; i++) { const base = lerp(A[i], P[i], s.spring); arr[i] = lerp(base, S[i], s.snow); }
    ca.needsUpdate = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cc = new THREE.Color();
    LP.forEach(([x, z, sz, ry, tilt, k], i) => { const show = (1 - 0.85 * s.snow) * (1 - s.spring); e.set(tilt, ry, tilt * 0.5); q.setFromEuler(e);
      m.compose(v3(x, gh(x, z) + 0.012, z), q, v3(sz * show, sz * show, sz * show)); litter.setMatrixAt(i, m);
      cc.copy(LC[i % LC.length]).lerp(new THREE.Color("#8a6a3a"), 0.5 * s.spring); litter.setColorAt(i, cc); });
    litter.instanceMatrix.needsUpdate = true; if (litter.instanceColor) litter.instanceColor.needsUpdate = true;
    canopies.forEach((cn, i) => { const sc = (1 - s.snow) * (0.6 + 0.4 * Math.max(s.autumn, s.spring)); cn.visible = sc > 0.02; cn.scale.set(1.9 * sc, 1.5 * sc, 1.9 * sc);
      (cn.material as THREE.MeshPhysicalMaterial).color.set(["#d98a2e", "#e0a23a", "#c9682a"][i % 3]).lerp(new THREE.Color(["#5fbf3a", "#7ad04a", "#4fae3a"][i % 3]), s.spring); });
    blossoms.forEach((b) => { b.visible = s.spring > 0.05; b.scale.set(1.2 * s.spring, 0.9 * s.spring, 1.2 * s.spring); });
    snowCaps.forEach((cp) => { cp.visible = s.snow > 0.05; cp.scale.set(s.snow, 0.5 * s.snow, s.snow); });
    pond.visible = s.spring > 0.01; shoots.visible = s.spring > 0.01; flowers.visible = s.spring > 0.01; flowers.scale.setScalar(1);
    shoots.scale.set(1, Math.max(0.001, s.spring), 1);
  };
  set({ autumn: 1, snow: 0, spring: 0 });
  return { root, floor, litter, canopies, blossoms, snowCaps, stones, set, pond, water, pads, shoots, flowers, snowfall, petals, ripples };
};

// ---------------------------------------------------------------- THE SHELTER (a cutaway of a leaf-litter dome)
export type Shelter = { root: THREE.Group; mound: THREE.Mesh; cap: THREE.Mesh; pocket: THREE.Mesh; snow: THREE.Mesh; snowCap: THREE.Mesh; leaves: THREE.InstancedMesh; drops: THREE.InstancedMesh; set: (snow: number, frost: number) => void; R: number; H: number; hole: { y: number; rx: number; ry: number } };
const SOIL = (() => { const W = 128, d = new Uint8Array(W * W * 4), r = rand(4301), c = new THREE.Color();
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = y / W; c.set("#6b4426").lerp(new THREE.Color("#3e2614"), v); if (r() < 0.05) c.lerp(new THREE.Color("#c0702a"), 0.6); if (r() < 0.03) c.lerp(new THREE.Color("#8a8070"), 0.5);
    d.set([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255], (y * W + x) * 4); }
  const t = new THREE.DataTexture(d, W, W, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const buildShelter = (): Shelter => {
  const root = new THREE.Group(), R = 0.95, H = 0.6, hole = { y: 0.2, rx: 0.42, ry: 0.22 };
  const litterMat = new THREE.MeshStandardMaterial({ color: "#a8642c", roughness: 0.85, side: THREE.DoubleSide });
  const mound = mesh(new THREE.SphereGeometry(1, 48, 24, Math.PI, Math.PI, 0, Math.PI / 2), litterMat); mound.scale.set(R, H, R); mound.castShadow = true; mound.receiveShadow = true; root.add(mound);
  const sh = new THREE.Shape(); sh.moveTo(-1, 0); for (let i = 0; i <= 48; i++) { const a = Math.PI - (i / 48) * Math.PI; sh.lineTo(Math.cos(a), Math.sin(a)); } sh.lineTo(-1, 0);
  const hp = new THREE.Path(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU; const x = (Math.cos(a) * hole.rx) / R, y = (hole.y + Math.sin(a) * hole.ry) / H; if (i) hp.lineTo(x, Math.max(0.02 / H, y)); else hp.moveTo(x, Math.max(0.02 / H, y)); } sh.holes.push(hp);
  const capGeo = new THREE.ShapeGeometry(sh, 32); const uv = capGeo.getAttribute("uv"), cpos = capGeo.getAttribute("position"); for (let i = 0; i < uv.count; i++) uv.setXY(i, cpos.getX(i) * 0.5 + 0.5, cpos.getY(i));
  const cap = mesh(capGeo, new THREE.MeshStandardMaterial({ map: SOIL, roughness: 0.95, side: THREE.DoubleSide })); cap.scale.set(R, H, 1); cap.receiveShadow = true; root.add(cap);
  const pocket = mesh(new THREE.SphereGeometry(1, 32, 16, Math.PI, Math.PI, 0, Math.PI), new THREE.MeshStandardMaterial({ color: "#3a2414", roughness: 1, side: THREE.BackSide }));
  pocket.position.set(0, hole.y, 0); pocket.scale.set(hole.rx, hole.ry * 1.05, 0.38); root.add(pocket);
  const floorIn = mesh(new THREE.CircleGeometry(1, 32, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: "#5a3a1e", roughness: 1 })); floorIn.rotation.x = -Math.PI / 2; floorIn.position.y = 0.012; floorIn.scale.set(hole.rx, 0.36, 1); root.add(floorIn);
  const snowMat = new THREE.MeshPhysicalMaterial({ color: "#f8fbff", roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color("#cfe8ff"), side: THREE.DoubleSide });
  const snow = mesh(new THREE.SphereGeometry(1, 48, 24, Math.PI, Math.PI, 0, Math.PI / 2), snowMat); snow.castShadow = true; snow.receiveShadow = true; root.add(snow);
  const ring = new THREE.Shape(); ring.moveTo(-1, 0); for (let i = 0; i <= 48; i++) { const a = Math.PI - (i / 48) * Math.PI; ring.lineTo(Math.cos(a), Math.sin(a)); } ring.lineTo(1, 0); ring.lineTo(1, 0);
  const snowCap = mesh(new THREE.ShapeGeometry(ring, 32), snowMat); root.add(snowCap);
  // leaves lying on the dome
  const NL = 70, leaves = new THREE.InstancedMesh(LEAF_LITTER, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7, side: THREE.DoubleSide }), NL);
  { const r = rand(4401), m = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), LC = ["#c0602a", "#d9902e", "#8a3f1e", "#e0b040", "#a85428"];
    for (let i = 0; i < NL; i++) { const ph = Math.PI + r() * Math.PI, th = r() * Math.PI * 0.48, nn = v3(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th));
      const pos = v3(nn.x * R, nn.y * H, nn.z * R).multiplyScalar(1.01), nrm = v3(nn.x / R, nn.y / H, nn.z / R).normalize();
      qa.setFromUnitVectors(v3(0, 1, 0), nrm); e.set(0, r() * TAU, 0); q.setFromEuler(e); q.premultiply(qa); const s = 0.22 + r() * 0.12;
      m.compose(pos, q, v3(s, s, s)); leaves.setMatrixAt(i, m); leaves.setColorAt(i, c.set(LC[i % LC.length])); } }
  root.add(leaves);
  const drops = new THREE.InstancedMesh(sphere(0.022, 10, 8), glassMat(0.75, "#dff4ff"), 24); drops.frustumCulled = false; root.add(drops);
  let last = "";
  const set = (sn: number, frost: number) => { const key = `${sn.toFixed(3)}|${frost.toFixed(3)}`; if (key === last) return; last = key;
    const t = 0.03 + 0.2 * sn; snow.visible = sn > 0.01; snowCap.visible = sn > 0.01;
    snow.scale.set(R + t, H + t * 1.2, R + t);
    // the snow cap is the ring between the dome's outline and the snow's outline, drawn as the snow's half-disc behind the cap
    { const sh = new THREE.Shape(), ro = R + t, ho = H + t * 1.2; sh.moveTo(-ro, 0); for (let i = 0; i <= 48; i++) { const a = Math.PI - (i / 48) * Math.PI; sh.lineTo(Math.cos(a) * ro, Math.sin(a) * ho); }
      sh.lineTo(R, 0); for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI; sh.lineTo(Math.cos(a) * R, Math.sin(a) * H); } sh.lineTo(-ro, 0);
      snowCap.geometry.dispose(); snowCap.geometry = new THREE.ShapeGeometry(sh, 32); snowCap.scale.set(1, 1, 1); snowCap.position.z = 0.001; }
    litterMat.color.set("#a8642c").lerp(new THREE.Color("#cfd8e0"), 0.35 * frost);
    leaves.visible = sn < 0.6;
  };
  set(0, 0);
  return { root, mound, cap, pocket, snow, snowCap, leaves, drops, set, R, H, hole };
};

// ---------------------------------------------------------------- INSIDES
export type Tissue = { root: THREE.Group; cells: THREE.InstancedMesh; nuclei: THREE.InstancedMesh; ice: THREE.InstancedMesh; icePos: THREE.Vector3[]; iceOrder: number[]; iceRot: THREE.Quaternion[]; cellPos: THREE.Vector3[] };
const buildTissue = (): Tissue => { const root = new THREE.Group(), r = rand(4501), cellPos: THREE.Vector3[] = [], S = 0.62;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) for (let z = 0; z < 2; z++) cellPos.push(v3((x - 2 + (y % 2) * 0.5) * S + (r() - 0.5) * 0.06, (y - 1.5) * S * 0.88 + (r() - 0.5) * 0.06, (z - 0.5) * S + (r() - 0.5) * 0.06));
  const cells = new THREE.InstancedMesh(sphere(1, 40, 28), new THREE.MeshPhysicalMaterial({ color: "#ffb7a0", roughness: 0.25, transparent: true, opacity: 0.78, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.6, sheenColor: new THREE.Color("#ffe2d6"), depthWrite: true }), cellPos.length);
  const nuclei = new THREE.InstancedMesh(sphere(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: "#c0506a", roughness: 0.3, clearcoat: 1 }), cellPos.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  cellPos.forEach((p, i) => { const s = 0.27 + r() * 0.02; m.compose(p, q, v3(s, s * 0.95, s)); cells.setMatrixAt(i, m); m.compose(p.clone().add(v3(0.03, 0.02, 0.05)), q, v3(0.09, 0.08, 0.09)); nuclei.setMatrixAt(i, m); });
  root.add(nuclei, cells);
  const icePos: THREE.Vector3[] = [], iceRot: THREE.Quaternion[] = [];
  for (let k = 0; k < 4000 && icePos.length < 220; k++) { const p = v3((r() - 0.5) * 3.2, (r() - 0.5) * 2.4, (r() - 0.5) * 1.0); let dm = 9; for (const c of cellPos) dm = Math.min(dm, c.distanceTo(p)); if (dm > 0.31 && dm < 0.42) { icePos.push(p); iceRot.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * TAU, r() * TAU, r() * TAU))); } }
  const start = v3(-1.6, 1.2, 0), iceOrder = icePos.map((p, i) => [p.distanceTo(start) + 0.3 * rand(4600 + i)(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  const ice = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshPhysicalMaterial({ color: "#8fdcff", roughness: 0.05, transparent: true, opacity: 0.85, clearcoat: 1, emissive: new THREE.Color("#2f8fff"), emissiveIntensity: 0.6 }), icePos.length);
  ice.frustumCulled = false; root.add(ice);
  return { root, cells, nuclei, ice, icePos, iceOrder, iceRot, cellPos }; };
/** ice grows through the spaces between the cells: grow 0..1 */
export const poseTissue = (t: Tissue, f: number, grow: number) => { const m = new THREE.Matrix4(), n = t.icePos.length;
  t.iceOrder.forEach((idx, k) => { const at = (k / n) * 0.8, s = sstep(at, at + 0.2, grow), p = t.icePos[idx];
    m.compose(p, t.iceRot[idx], v3(0.05 * s, 0.11 * s, 0.05 * s).multiplyScalar(1 + 0.05 * Math.sin(f / 7 + k))); t.ice.setMatrixAt(idx, m); });
  t.ice.instanceMatrix.needsUpdate = true; };

export type Holo = { root: THREE.Group; frog: Frog; liver: THREE.Mesh; vessels: THREE.CatmullRomCurve3[]; tubes: THREE.Mesh[]; sugar: THREE.InstancedMesh; cells: THREE.Mesh[]; cellMat: THREE.MeshBasicMaterial; base: THREE.Group };
const buildHolo = (): Holo => { const root = new THREE.Group(), frog = buildFrog({ holo: true }); frog.root.scale.setScalar(3.2); root.add(frog.root);
  poseFrog(frog, { eyes: 1 });
  const liver = mesh(new THREE.SphereGeometry(1, 32, 20), holoMat("#ff8a4a", 1.6)); liver.position.set(0.05, 0.5, 0.2); liver.scale.set(0.22, 0.1, 0.16); root.add(liver);
  const vessels: THREE.CatmullRomCurve3[] = [], tubes: THREE.Mesh[] = [], cells: THREE.Mesh[] = [];
  const cellMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd86a").multiplyScalar(1.2), transparent: true, opacity: 0.85, toneMapped: false });
  const ends: [number, number, number][] = [[-0.5, 0.45, -0.5], [0.55, 0.42, -0.45], [-0.4, 0.75, 0.55], [0.45, 0.72, 0.6], [0.0, 0.9, -0.2], [-0.62, 0.25, 0.4], [0.6, 0.25, 0.35]];
  for (const e of ends) { const end = v3(...e), mid = liver.position.clone().lerp(end, 0.5).add(v3(0, 0.12, 0));
    const c = new THREE.CatmullRomCurve3([liver.position.clone(), mid, end]); vessels.push(c);
    const tb = mesh(new THREE.TubeGeometry(c, 24, 0.012, 6), holoMat("#ff6a8a", 1.4)); root.add(tb); tubes.push(tb);
    const cl = mesh(sphere(0.06, 16, 12), cellMat); cl.position.copy(end); root.add(cl); cells.push(cl); }
  const sugar = new THREE.InstancedMesh(sphere(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd23f").multiplyScalar(1.8), toneMapped: false }), 140); sugar.frustumCulled = false; root.add(sugar);
  const base = buildPlatform(); base.scale.setScalar(0.9); root.add(base);
  return { root, frog, liver, vessels, tubes, sugar, cells, cellMat, base }; };
export const poseHolo = (h: Holo, f: number, flow: number, speed: number) => { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), n = h.sugar.count, V = h.vessels.length;
  for (let i = 0; i < n; i++) { const c = h.vessels[i % V], ph = rand(4700 + i)(), u = (ph + f * speed) % 1, vis = flow * sstep(0, 0.08, u) * sstep(1, 0.9, u);
    m.compose(c.getPoint(u), q, v3(vis, vis, vis)); h.sugar.setMatrixAt(i, m); }
  h.sugar.instanceMatrix.needsUpdate = true; };

export type Heart = { root: THREE.Group; shell: THREE.Mesh; ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial; halo: THREE.Mesh };
const buildHeart = (): Heart => { const root = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(0.15, -0.3, 0.55, -0.1, 0.5, 0.18); s.bezierCurveTo(0.46, 0.45, 0.12, 0.5, 0, 0.28); s.bezierCurveTo(-0.12, 0.5, -0.46, 0.45, -0.5, 0.18); s.bezierCurveTo(-0.55, -0.1, -0.15, -0.3, 0, -0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 8, curveSegments: 32 }); g.center();
  const shell = mesh(g, new THREE.MeshPhysicalMaterial({ color: "#ff5a7a", roughness: 0.15, transparent: true, opacity: 0.72, clearcoat: 1, emissive: new THREE.Color("#ff2a5a"), emissiveIntensity: 0.35, depthWrite: false })); root.add(shell);
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff7a9a").multiplyScalar(1.5), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
  const ring = mesh(new THREE.RingGeometry(0.6, 0.66, 64), ringMat); root.add(ring);
  const halo = haloCard("#ff6a8a", 2.2, 0.3); root.add(halo);
  return { root, shell, ring, ringMat, halo }; };

// ---------------------------------------------------------------- PROPS
const buildFlashlight = () => { const g = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 16), glossy("#ffcf3a", 0.3)); body.rotation.x = Math.PI / 2; g.add(body);
  const head = mesh(new THREE.CylinderGeometry(0.055, 0.038, 0.06, 16), glossy("#2a2f4a", 0.3)); head.rotation.x = Math.PI / 2; head.position.z = 0.11; g.add(head);
  const lens = mesh(new THREE.CircleGeometry(0.05, 20), glow("#fff7c0", 2)); lens.position.z = 0.141; g.add(lens);
  const beamGeo = new THREE.ConeGeometry(0.32, 1.4, 32, 1, true); beamGeo.translate(0, -0.7, 0); beamGeo.rotateX(-Math.PI / 2);
  const beam = mesh(beamGeo, new THREE.MeshBasicMaterial({ color: "#fff2b0", transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.position.z = 0.14; beam.name = "beam"; g.add(beam);
  return g; };
export type Calendar = { root: THREE.Group; pages: THREE.Group[] };
const buildCalendar = (): Calendar => { const root = new THREE.Group();
  const stand = mesh(rbox(0.7, 0.08, 0.35, 0.03), glossy("#5f7fff", 0.3)); stand.position.y = 0.04; root.add(stand);
  const back = mesh(rbox(0.6, 0.62, 0.04, 0.03), glossy("#3a4fd0", 0.3)); back.position.set(0, 0.4, -0.08); back.rotation.x = -0.18; root.add(back);
  const pages: THREE.Group[] = [];
  const cols = ["#ffffff", "#fff6e6", "#ffffff", "#f2f8ff", "#ffffff", "#fff6e6"];
  for (let i = 0; i < 6; i++) { const hinge = new THREE.Group(); hinge.position.set(0, 0.69, -0.05); root.add(hinge); const pg = mesh(rbox(0.52, 0.52, 0.01, 0.02, 2), satin(cols[i], 0.6)); pg.position.y = -0.27; hinge.add(pg);
    const band = mesh(new THREE.BoxGeometry(0.52, 0.1, 0.012), glossy("#ff5a6a", 0.4)); band.position.y = -0.06; hinge.add(band); pages.push(hinge); }
  for (const x of [-0.15, 0.15]) { const rg = mesh(new THREE.TorusGeometry(0.04, 0.01, 8, 20), glossy("#d9dde6", 0.2)); rg.position.set(x, 0.7, -0.05); rg.rotation.y = Math.PI / 2; root.add(rg); }
  shadowAll(root); return { root, pages }; };
export type Sky = { sun: THREE.Group; moon: THREE.Group };
const buildSky = (): Sky => { const sun = new THREE.Group(); sun.add(mesh(sphere(0.6, 32, 20), glow("#ffe27a", 1.6))); sun.add(haloCard("#ffd86a", 4, 0.5));
  const moon = new THREE.Group(); moon.add(mesh(sphere(0.45, 32, 20), new THREE.MeshBasicMaterial({ color: "#eef2ff" }))); moon.add(haloCard("#cfe0ff", 2.8, 0.4));
  return { sun, moon }; };

// ---------------------------------------------------------------- THE WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; spot: THREE.PointLight; fog: THREE.Fog;
  mike: Mike; frog: Frog; forest: Forest; shelter: Shelter; tissue: Tissue; holo: Holo; heart: Heart; flashlight: THREE.Group; calendar: Calendar; sky: Sky; platform: THREE.Group; sparkles: THREE.Group };
export const buildWorld = (_env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const fog = new THREE.Fog("#cfe0f0", 12, 40); scene.fog = fog;
  const key = new THREE.DirectionalLight("#fff0d6", 2.6); key.position.set(4, 7, 5); scene.add(key, key.target); softShadows(key, { size: 4, mapSize: 2048, far: 50 });
  const rimA = new THREE.DirectionalLight("#ff9ad5", 1.4); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#e6f6ff", "#6a5a3a", 0.9); scene.add(fill);
  const spot = new THREE.PointLight("#fff2b0", 0, 3, 1.5); scene.add(spot);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const frog = buildFrog(); scene.add(frog.root);
  const forest = buildForest(); scene.add(forest.root);
  const shelter = buildShelter(); scene.add(shelter.root);
  const tissue = buildTissue(); scene.add(tissue.root);
  const holo = buildHolo(); scene.add(holo.root);
  const heart = buildHeart(); scene.add(heart.root);
  const flashlight = buildFlashlight(); scene.add(flashlight);
  const calendar = buildCalendar(); scene.add(calendar.root);
  const sky = buildSky(); scene.add(sky.sun, sky.moon);
  const platform = buildPlatform(); scene.add(platform);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw);
    for (let i = 0; i < 24; i++) { const s = mesh(twG, new THREE.MeshBasicMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); s.add(haloCard("#cfeaff", 0.4, 0.45)); sparkles.add(s); } }
  return { scene, key, rimA, rimB, fill, spot, fog, mike, frog, forest, shelter, tissue, holo, heart, flashlight, calendar, sky, platform, sparkles };
};
export type Name = "mike" | "frog" | "forest" | "shelter" | "tissue" | "holo" | "heart" | "flashlight" | "calendar" | "sun" | "moon" | "platform" | "sparkles" | "snowfall" | "petals";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, frog: w.frog.root, forest: w.forest.root, shelter: w.shelter.root, tissue: w.tissue.root, holo: w.holo.root, heart: w.heart.root, flashlight: w.flashlight, calendar: w.calendar.root,
    sun: w.sky.sun, moon: w.sky.moon, platform: w.platform, sparkles: w.sparkles, snowfall: w.forest.snowfall, petals: w.forest.petals };
  for (const [k, o] of Object.entries(objs)) if (k !== "snowfall" && k !== "petals") o.visible = on.has(k as Name);
  w.forest.snowfall.visible = on.has("snowfall"); w.forest.petals.visible = on.has("petals");
};
