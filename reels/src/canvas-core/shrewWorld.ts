// THE WORLD of "Scientists Discovered a Mammal Lighter Than a Coin!": characters and props built once (memo) and posed
// from the frame alone by shrew.ts.
//
//   Shrew       a long-tailed Sorex shrew as a friendly 3D cartoon (pointed mobile snout, tiny eyes, ears hidden in fur);
//               NOT a mouse. Illustrative: the coat and markings of Sorex miipuvuchi are not shown exactly.
//   Balance     a miniature brass balance with a broad, safe platform; a stylised US nickel (no text) on the other pan.
//   Floor       the mixed-conifer forest floor at a 10 cm robot's scale: needles, aspen leaves, moss, cones, a stump.
//   Land        the southern San Juan Mountains: valley, patchy mixed conifer forest, aspens, rocky snow-capped peaks.
//   Lab / CT    a museum research tray with two illustrative shrew skulls; a conceptual micro-CT ring; an abstract
//               DNA tree (no names, no numbers).
//   Museum      1938 (a sepia pocket-mouse illustration) and 2026 (a shrew model under glass), a flipping blank calendar.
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

// ---------------------------------------------------------------- the SHREW
// A long-tailed Sorex shrew as a friendly 3D cartoon: a long, mobile, pointed snout with whiskers and a pink tip, tiny
// bead eyes, small ears almost hidden in short dense fur, brown-grey above and paler below, short legs with pale feet,
// and a long slender tail. NOT a mouse: no big round ears, no blunt muzzle. Illustrative, not the species' exact coat.
// Body length (snout tip to rump) ~1.0, tail ~0.8, +x forward; the feet rest on y = 0.
export type ShrewPose = { run?: number; sniff?: number; look?: number; curl?: number; phase?: number; crouch?: number; rear?: number };
export type Shrew = { root: THREE.Group; body: THREE.Group; head: THREE.Group; snout: THREE.Group; legs: THREE.Group[]; tail: THREE.Group[]; nose: THREE.Object3D; set: (f: number, o?: ShrewPose) => void };
const furGeo = (sx: number, sy: number, sz: number, top: string, belly: string, seed: number) => {
  const g = new THREE.SphereGeometry(1, 48, 32), n = noise3(seed), p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), T = new THREE.Color(top), Bc = new THREE.Color(belly), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = n(x * 6 + 3, y * 6 + 3, z * 6 + 3, 3), r = 1 + 0.035 * (k - 0.5);
    p.setXYZ(i, x * r * sx, y * r * sy, z * r * sz); c.copy(T).lerp(Bc, sstep(0.05, -0.55, y)).multiplyScalar(0.9 + 0.2 * k); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
};
export const makeShrew = (seed = 1, top = "#6e5d4f", belly = "#b9ab98"): Shrew => {
  const root = new THREE.Group(), body = new THREE.Group(); body.position.y = 0.16; root.add(body);
  const fur = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.78, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color("#e8d8c0") });
  const pink = satin("#e3a594", 0.5), dark = glossy("#120d0a", 0.15);
  body.add(at(mesh(furGeo(0.33, 0.165, 0.17, top, belly, seed), fur), -0.05, 0, 0));
  body.add(at(mesh(furGeo(0.2, 0.14, 0.145, top, belly, seed + 1), fur), 0.15, 0.005, 0));
  const head = new THREE.Group(); head.position.set(0.3, 0.025, 0); body.add(head);
  head.add(mesh(furGeo(0.13, 0.098, 0.1, top, belly, seed + 2), fur));
  const snout = new THREE.Group(); snout.position.set(0.09, -0.012, 0); head.add(snout);
  { const sg = furGeo(0.13, 0.042, 0.045, top, belly, seed + 3); sg.translate(0.1, 0, 0); snout.add(mesh(sg, fur)); }
  const nose = at(mesh(sphere(0.02, 20, 14), glossy("#d88a86", 0.25)), 0.225, 0.004, 0); nose.scale.set(1.1, 0.9, 1.15); snout.add(nose);
  { const pts: THREE.Vector3[] = []; for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const a = -0.5 + k * 0.22; pts.push(V(0.17, 0.005, s * 0.03), V(0.17 + 0.06 * Math.cos(a), 0.005 + 0.12 * Math.sin(a) * 0.5, s * (0.03 + 0.2 * Math.cos(a * 0.6)))); }
    snout.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#f4ece0", transparent: true, opacity: 0.7 }))); }
  for (const s of [-1, 1]) { const e = at(mesh(sphere(0.017, 16, 12), dark), 0.065, 0.04, s * 0.068); head.add(e);
    head.add(at(mesh(sphere(0.005, 8, 6), emissiveGlow("#ffffff", 1)), 0.075, 0.048, s * 0.078));
    const ear = at(mesh(sphere(0.028, 14, 10), fur), -0.035, 0.07, s * 0.074); ear.scale.set(0.55, 0.7, 0.4); head.add(ear); }
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[0.17, 0.075], [0.17, -0.075], [-0.2, 0.09], [-0.2, -0.09]] as [number, number][]) {
    const L = new THREE.Group(); L.position.set(x, -0.065, z); body.add(L); legs.push(L);
    const lg = cyl(0.022, 0.016, 0.075, 10); lg.translate(0, -0.0375, 0); L.add(mesh(lg, fur));
    const ft = at(mesh(sphere(0.024, 14, 10), pink), 0.012, -0.083, 0); ft.scale.set(1.7, 0.45, 1); L.add(ft); }
  const tail: THREE.Group[] = []; let parent: THREE.Object3D = body; const tailM = satin("#5b4a3e", 0.7);
  for (let i = 0; i < 12; i++) { const g = new THREE.Group(); g.position.set(i ? -0.068 : -0.37, i ? 0 : -0.02, 0); parent.add(g); tail.push(g);
    const r0 = 0.022 - i * 0.0011, r1 = 0.022 - (i + 1) * 0.0011, c = cyl(r1, r0, 0.07, 10); c.rotateZ(Math.PI / 2); c.translate(-0.034, 0, 0); g.add(mesh(c, tailM)); parent = g; }
  shadowAll(root);
  const set = (f: number, o: ShrewPose = {}) => {
    const run = o.run ?? 0, sn = o.sniff ?? 0.6, ph = f * 0.9 + (o.phase ?? 0), cr = o.crouch ?? 0, rr = o.rear ?? 0;
    body.position.y = 0.16 - 0.03 * cr + run * 0.012 * Math.abs(Math.sin(ph)); body.rotation.z = rr * 0.5 + run * 0.03 * Math.sin(ph * 2);
    legs.forEach((L, i) => { const s = i < 2 ? 1 : -1, w = Math.sin(ph + (i % 2) * Math.PI + (i < 2 ? 0 : Math.PI / 2)); L.rotation.z = run * 0.7 * w * s * 0.8 - rr * (i < 2 ? 0.6 : -0.3); L.position.y = -0.065 + (i < 2 ? 0 : 0) ; });
    head.rotation.set(0.08 * Math.sin(f * 0.21) * sn, (o.look ?? 0) + 0.12 * Math.sin(f * 0.13) * sn, -rr * 0.4 + 0.05 * Math.sin(f * 0.17));
    snout.rotation.set(0, 0.09 * Math.sin(f * 1.7) * sn, 0.06 * Math.sin(f * 2.3) * sn + 0.04);
    tail.forEach((g, i) => { g.rotation.set(0, (o.curl ?? 0) * 0.22 + (0.06 + 0.05 * run) * Math.sin(ph * 0.5 - i * 0.5), i === 0 ? 0.12 + 0.05 * rr : -0.02 * (1 - run)); });
  };
  set(0);
  return { root, body, head, snout, legs, tail, nose, set };
};

// ---------------------------------------------------------------- the BALANCE and the NICKEL
export type Balance = { root: THREE.Group; beam: THREE.Group; pans: THREE.Group[]; set: (tilt: number) => void };
const PIV = 1.38, ARM = 1.1, DROP = 0.62;
const buildBalance = (): Balance => {
  const root = new THREE.Group(), brass = metal("#d9a94a", 0.25), wood = glossy("#8a5a34", 0.35), cream = glossy("#f3ead6", 0.3);
  root.add(at(mesh(cyl(0.55, 0.62, 0.12, 48), wood), 0, 0.06, 0), at(mesh(cyl(0.045, 0.055, PIV - 0.1, 20), brass), 0, 0.06 + (PIV - 0.1) / 2, 0), at(mesh(sphere(0.07, 20, 14), brass), 0, PIV, 0));
  const beam = new THREE.Group(); beam.position.y = PIV; root.add(beam);
  beam.add(mesh(rbox(2 * ARM + 0.14, 0.05, 0.06, 0.02), brass));
  for (const s of [-1, 1]) beam.add(at(mesh(sphere(0.04, 14, 10), brass), s * ARM, 0, 0));
  beam.add(at(mesh(cone(0.035, 0.16, 12), brass), 0, 0.1, 0));
  const pans: THREE.Group[] = [];
  for (const s of [-1, 1]) { const P = new THREE.Group(); root.add(P); pans.push(P);
    P.add(at(mesh(cyl(0.56, 0.5, 0.04, 48), cream), 0, 0, 0)); const rim = mesh(new THREE.TorusGeometry(0.56, 0.02, 10, 64), brass); rim.rotation.x = Math.PI / 2; rim.position.y = 0.02; P.add(rim);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.5, c = mesh(cyl(0.006, 0.006, 1, 6), metal("#c8c8c8", 0.3)); placeRod(c, V(Math.cos(a) * 0.54, 0.02, Math.sin(a) * 0.54), V(0, DROP, 0)); P.add(c); }
    P.add(at(mesh(sphere(0.03, 12, 8), brass), 0, DROP, 0)); }
  shadowAll(root);
  const set = (tilt: number) => { beam.rotation.z = tilt; pans.forEach((P, i) => { const s = i ? 1 : -1; P.position.set(s * ARM * Math.cos(tilt), PIV + s * ARM * Math.sin(tilt) - DROP, 0); }); };
  set(0);
  return { root, beam, pans, set };
};
/** a US five-cent coin, stylised: a silver disc with a raised rim and an abstract relief (no text). Diameter 0.2. */
const buildNickel = () => {
  const g = new THREE.Group(), m = metal("#cfd3d8", 0.28);
  g.add(at(mesh(cyl(0.1, 0.1, 0.019, 64), m), 0, 0.0095, 0));
  for (const y of [0.019, 0]) { const r = mesh(new THREE.TorusGeometry(0.094, 0.004, 8, 64), m); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); }
  const relief = mesh(cyl(0.055, 0.06, 0.004, 40), metal("#bfc4ca", 0.35)); relief.position.y = 0.021; g.add(relief);
  g.add(at(mesh(sphere(0.03, 20, 12), metal("#c6cbd0", 0.35)), 0.004, 0.02, 0.0)).children.at(-1)!.scale.set(0.8, 0.12, 1);
  shadowAll(g); return g;
};

// ---------------------------------------------------------------- the FOREST FLOOR (macro: 1 unit ~ 10 cm)
// Mixed conifer forest floor in the southern San Juan Mountains: short fir and spruce needles, some long pine needles,
// fallen aspen leaves, moss, cones, a log, pebbles, low shrubs and grass tufts; giant trunks behind; a cut stump.
const nF = noise3(3840);
export const floorH = (x: number, z: number) => (nF(x * 0.12 + 3, 0, z * 0.12 + 3, 3) - 0.5) * 0.5 + 2.5 * sstep(18, 40, Math.hypot(x, z));
export const HIDE = V(2.4, 0, -0.9);
export type Floor = { root: THREE.Group; stump: THREE.Group; STUMP_TOP: number; rays: THREE.Group; pile: THREE.Group };
const bark = () => dataTex(64, 256, (d) => { const n = noise3(3841); for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const k = n(x / 5, y / 40, 0, 3), ridge = Math.abs(Math.sin(x / 64 * TAU * 6 + k * 3)), c = [70 + 50 * ridge * k, 46 + 30 * ridge * k, 32 + 18 * ridge * k]; d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4); } });
const leafGeo = () => { const s = new THREE.Shape(); s.moveTo(0, -0.18); s.bezierCurveTo(0.16, -0.1, 0.17, 0.08, 0, 0.18); s.bezierCurveTo(-0.17, 0.08, -0.16, -0.1, 0, -0.18); const g = new THREE.ShapeGeometry(s, 8); g.rotateX(-Math.PI / 2); return g; };
const scatter = (root: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, n: number, place: (i: number, m: THREE.Matrix4, c: THREE.Color) => void) => {
  const im = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { place(i, m, c); im.setMatrixAt(i, m); im.setColorAt(i, c); }
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; root.add(im); return im;
};
const q = new THREE.Quaternion(), e = new THREE.Euler(), sv = V(1, 1, 1), pv = V(0, 0, 0);
const buildFloor = (): Floor => {
  const root = new THREE.Group(), r = rand(3842);
  const gg = new THREE.PlaneGeometry(90, 90, 200, 200); gg.rotateX(-Math.PI / 2);
  { const p = gg.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color(), n = noise3(3843);
    const soil = new THREE.Color("#4a3424"), lit = new THREE.Color("#8a6038"), moss = new THREE.Color("#5e7434"), dry = new THREE.Color("#a8824e");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, floorH(x, z)); const k = n(x * 0.3, 0, z * 0.3, 3), k2 = n(x * 0.08 + 9, 1, z * 0.08, 2);
      c.copy(soil).lerp(lit, sstep(0.3, 0.7, k)).lerp(moss, sstep(0.62, 0.78, k2) * 0.8).lerp(dry, sstep(0.75, 0.9, k) * 0.5); col.set([c.r, c.g, c.b], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals(); }
  const ground = mesh(gg, vcol(0.92)); ground.receiveShadow = true; root.add(ground);
  const yAt = (x: number, z: number) => floorH(x, z);
  const rnd = (rad: number, dense = 1.6) => { const a = r() * TAU, d = rad * Math.pow(r(), dense); return [Math.cos(a) * d, Math.sin(a) * d]; };
  // short fir/spruce needles and long pine needles
  const ng = cyl(0.011, 0.008, 1, 5); ng.rotateZ(Math.PI / 2);
  scatter(root, ng, new THREE.MeshStandardMaterial({ roughness: 0.7 }), 3200, (i, m, c) => { const [x, z] = rnd(16); const long = i % 9 === 0, L = long ? 1.2 + r() * 0.4 : 0.22 + r() * 0.1;
    e.set(0, r() * TAU, (r() - 0.5) * 0.12); q.setFromEuler(e); m.compose(pv.set(x, yAt(x, z) + 0.012, z), q, sv.set(L, 1, 1)); c.set(long ? "#a8723c" : ["#7a4e2a", "#94602e", "#5f3e24", "#6d6a38"][i % 4]); });
  // fallen aspen leaves (gold, orange, brown) and a leaf pile by HIDE
  scatter(root, leafGeo(), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), 520, (i, m, c) => {
    const pile = i < 140, [x0, z0] = pile ? rnd(0.75, 0.7) : rnd(15), x = x0 + (pile ? HIDE.x : 0), z = z0 + (pile ? HIDE.z : 0), h = pile ? 0.42 * Math.max(0, 1 - Math.hypot(x0, z0) / 0.8) * (0.6 + 0.4 * r()) : 0;
    e.set((r() - 0.5) * (pile ? 1.2 : 0.3), r() * TAU, (r() - 0.5) * (pile ? 1.2 : 0.3)); q.setFromEuler(e); const s = 0.8 + r() * 0.7;
    m.compose(pv.set(x, yAt(x, z) + 0.02 + h, z), q, sv.set(s, s, s)); c.set(["#e0a82e", "#d98a2a", "#b8662a", "#8a5a30", "#c9b040"][i % 5]); });
  const pile = new THREE.Group(); root.add(pile);
  { const mound = mesh(sphere(0.8, 24, 12), satin("#7a4e2c", 0.9)); mound.scale.set(1, 0.42, 1); mound.position.set(HIDE.x, yAt(HIDE.x, HIDE.z) - 0.04, HIDE.z); pile.add(mound); }
  // moss clumps, pebbles
  for (let i = 0; i < 34; i++) { const [x, z] = rnd(15, 1.2); if (Math.hypot(x, z) < 1.5) continue; const m = mesh(rockGeo(3850 + i, 2, 0.3, ["#5f8a34", "#8ab04a"]), vcol(0.95)), s = 0.2 + r() * 0.35; m.scale.set(s * 1.4, s * 0.55, s * 1.2); m.position.set(x, yAt(x, z), z); root.add(m); }
  for (let i = 0; i < 26; i++) { const [x, z] = rnd(14, 1.2); if (Math.hypot(x, z) < 1.2) continue; const m = mesh(rockGeo(3890 + i, 2, 0.25, ["#8a8a84", "#b0aca2"]), vcol(0.8)), s = 0.06 + r() * 0.18; m.scale.set(s * 1.3, s * 0.7, s); m.position.set(x, yAt(x, z) + s * 0.3, z); root.add(m); }
  // cones (Douglas-fir-like: an ellipsoid of spiral scales)
  const coneG = new THREE.Group(); { const core = mesh(sphere(0.12, 16, 12), satin("#5a3a22", 0.8)); core.scale.set(2.6, 1, 1); coneG.add(core);
    const sc = satin("#8a5a32", 0.7); for (let k = 0; k < 46; k++) { const t = k / 46, a = k * 2.4, x = -0.28 + t * 0.56, rr = 0.11 * Math.sin(Math.PI * (0.1 + 0.85 * t)) + 0.02, s = mesh(rbox(0.07, 0.02, 0.08, 0.008), sc);
      s.position.set(x, Math.cos(a) * rr, Math.sin(a) * rr); s.rotation.set(a, 0, -0.5); coneG.add(s); } }
  for (let i = 0; i < 12; i++) { const [x, z] = rnd(13, 1.1); if (Math.hypot(x, z) < 1.4) continue; const c = coneG.clone(); c.position.set(x, yAt(x, z) + 0.12, z); c.rotation.y = r() * TAU; c.scale.setScalar(0.9 + r() * 0.6); root.add(c); }
  // low shrubs (kinnikinnick-like mats with red berries) and grass tufts
  const leafM = satin("#3f6a2e", 0.6), berry = glossy("#c8302a", 0.2), blade = cone(0.02, 1, 4);
  for (let i = 0; i < 14; i++) { const [x, z] = rnd(15, 0.9); if (Math.hypot(x, z) < 3) continue; const g = new THREE.Group(); g.position.set(x, yAt(x, z), z); root.add(g);
    for (let k = 0; k < 9; k++) g.add(at(mesh(sphere(0.16 + r() * 0.1, 12, 8), leafM), (r() - 0.5) * 0.7, 0.08, (r() - 0.5) * 0.7));
    for (let k = 0; k < 5; k++) g.add(at(mesh(sphere(0.04, 10, 8), berry), (r() - 0.5) * 0.6, 0.2, (r() - 0.5) * 0.6)); }
  for (let i = 0; i < 40; i++) { const [x, z] = rnd(15, 1.0); if (Math.hypot(x, z) < 2.5) continue; const g = new THREE.Group(); g.position.set(x, yAt(x, z), z); root.add(g);
    for (let k = 0; k < 7; k++) { const b = mesh(blade, satin(k % 2 ? "#8aa04a" : "#a8a860", 0.6)), h = 0.4 + r() * 0.5; b.scale.set(1, h, 1); b.position.set((r() - 0.5) * 0.12, h / 2, (r() - 0.5) * 0.12); b.rotation.set((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6); g.add(b); } }
  // a mossy fallen log
  { const lg = mesh(cyl(0.75, 0.8, 12, 32), new THREE.MeshStandardMaterial({ map: bark(), roughness: 0.9 })); lg.rotation.set(0, 0.35, Math.PI / 2); lg.position.set(-5.5, yAt(-5.5, -4.5) + 0.6, -4.5); root.add(lg);
    for (let k = 0; k < 8; k++) { const m = mesh(rockGeo(3900 + k, 2, 0.3, ["#5f8a34", "#8ab04a"]), vcol(0.95)); m.scale.set(0.6, 0.2, 0.5); m.position.set(-5.5 + (k - 4) * 1.1 * Math.cos(0.35), yAt(-5.5, -4.5) + 1.3, -4.5 - (k - 4) * 1.1 * Math.sin(0.35)); root.add(m); } }
  // giant trunks behind (fir, spruce, pine): a 10 cm robot's view
  const bm = new THREE.MeshStandardMaterial({ map: bark(), roughness: 0.92 });
  for (const [x, z, rad] of [[-9, -16, 2.6], [5, -22, 3.4], [16, -12, 2.4], [-20, -8, 3.0], [-3, -34, 4.2], [24, -30, 4.0], [-28, -26, 3.6], [12, -40, 3.0], [-14, -44, 3.4], [30, -6, 2.8]] as [number, number, number][]) {
    const t = mesh(cyl(rad * 0.92, rad * 1.15, 90, 28), bm); t.position.set(x, 45 + yAt(x, z) - 1, z); root.add(t);
    const fl = mesh(cone(rad * 1.6, 2.4, 28), satin("#4a3224", 0.9)); fl.position.set(x, yAt(x, z) + 0.6, z); root.add(fl); }
  // the cut stump (top at STUMP_TOP), rings on top
  const STUMP_TOP = 1.0, stump = new THREE.Group(); stump.position.set(-0.4, 0, 0.6); root.add(stump);
  { const ringT = dataTex(256, 256, (d) => { const n = noise3(3844); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const dx = x / 128 - 1, dy = y / 128 - 1, rr = Math.hypot(dx, dy) + 0.03 * n(x / 20, y / 20, 0, 2), ring = 0.5 + 0.5 * Math.sin(rr * 70), edge = sstep(0.9, 0.97, rr);
      const c = [210 - 40 * ring - 110 * edge, 170 - 36 * ring - 90 * edge, 120 - 30 * ring - 70 * edge]; d.set([c[0], c[1], c[2], 255], (y * 256 + x) * 4); } });
    const sg = new THREE.CylinderGeometry(2.0, 2.3, STUMP_TOP + 0.4, 40), sm = mesh(sg, [new THREE.MeshStandardMaterial({ map: bark(), roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: ringT, roughness: 0.75 }), satin("#3a2a1c")]);
    sm.position.y = (STUMP_TOP - 0.4) / 2; stump.add(sm);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3, root2 = mesh(cyl(0.25, 0.5, 1.6, 12), new THREE.MeshStandardMaterial({ map: bark(), roughness: 0.9 })); root2.position.set(Math.cos(a) * 2.2, 0.15, Math.sin(a) * 2.2); root2.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); stump.add(root2); } }
  // sun rays through the canopy
  const rays = new THREE.Group(); root.add(rays);
  for (let k = 0; k < 5; k++) { const p = mesh(new THREE.PlaneGeometry(1.6 + k * 0.4, 60), haloM("#ffd98a", 0.06)); p.position.set(-8 + k * 4.5, 22, -10 - k * 2); p.rotation.set(0, 0, 0.42); rays.add(p); }
  shadowAll(root); ground.castShadow = false;
  return { root, stump, STUMP_TOP, rays, pile };
};

// ---------------------------------------------------------------- the LANDSCAPE (1 unit ~ 10 m)
// The southern San Juan Mountains: a valley of meadows and patchy mixed-conifer forest, aspen groves, rocky slopes and
// jagged snow-capped peaks. A small, softly glowing outline marks an ILLUSTRATIVE patch of habitat (not a real map).
const nL = noise3(3860), nR = noise3(3861);
export const landH = (x: number, z: number) => {
  const vz = z + 40 * Math.sin(x / 140), d = Math.abs(vz), base = (nL(x * 0.01 + 2, 0, z * 0.01 + 2, 4) - 0.5) * 18;
  const rg = 1 - Math.abs(nR(x * 0.006 + 5, 1, z * 0.006 + 5, 4) * 2 - 1), mtn = Math.max(sstep(90, 280, d), sstep(380, 620, x)) * (50 + 230 * rg * rg);
  return base * (0.4 + 0.6 * sstep(20, 90, d)) + mtn + 0.0012 * vz * vz;
};
export const PATCH = V(60, 0, -20), OUTLOOK = V(-150, 0, 75);
export type Land = { root: THREE.Group; patch: THREE.Group };
const buildLand = (): Land => {
  const root = new THREE.Group(), r = rand(3862), S = 1400, N = 260;
  const gg = new THREE.PlaneGeometry(S, S, N, N); gg.rotateX(-Math.PI / 2);
  const p = gg.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color(), n = noise3(3863);
  const meadow = new THREE.Color("#8fa356"), forest = new THREE.Color("#3a5e30"), rock = new THREE.Color("#8c8278"), snow = new THREE.Color("#f2f4f8"), dirt = new THREE.Color("#9a8a5a");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = landH(x, z); p.setY(i, h); const k = n(x * 0.02, 0, z * 0.02, 3), slope = Math.abs(landH(x + 3, z) - h) + Math.abs(landH(x, z + 3) - h);
    c.copy(meadow).lerp(forest, sstep(4, 16, h + 20 * (k - 0.5))).lerp(dirt, sstep(0.45, 0.6, k) * 0.3).lerp(rock, Math.max(sstep(70, 120, h + 30 * (k - 0.5)), sstep(3.5, 6, slope))).lerp(snow, sstep(150, 185, h + 40 * (k - 0.5)));
    col.set([c.r, c.g, c.b], i * 3); }
  gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals();
  const ground = mesh(gg, vcol(0.95)); ground.receiveShadow = true; root.add(ground);
  // conifers (spruce/fir spires) in patches, aspen groves lower down
  const cg = cone(1, 1, 8); cg.translate(0, 0.5, 0);
  const tm = new THREE.MeshStandardMaterial({ roughness: 0.85 }), forestK = noise3(3864);
  let placed = 0; const im = new THREE.InstancedMesh(cg, tm, 9000), m4 = new THREE.Matrix4(), cc = new THREE.Color(); im.frustumCulled = false;
  for (let k = 0; k < 60000 && placed < 3000; k++) { const x = (r() - 0.5) * 1100 + 100, z = (r() - 0.5) * 520, h = landH(x, z), slope = Math.abs(landH(x + 3, z) - h) + Math.abs(landH(x, z + 3) - h);
    if (h < -6 || h > 120 || slope > 5 || forestK(x * 0.012, 0, z * 0.012, 3) < 0.42) continue;
    if (Math.hypot(x - OUTLOOK.x, z - OUTLOOK.z) < 14) continue;
    const s = 2.8 + r() * 1.6, tint = 0.7 + r() * 0.3;
    for (let t = 0; t < 3; t++) { const w = s * (0.36 - t * 0.09), y0 = h + s * (0.35 + t * 0.32); m4.compose(pv.set(x, y0, z), q.identity(), sv.set(w, s * 0.62, w)); im.setMatrixAt(placed * 3 + t, m4); im.setColorAt(placed * 3 + t, cc.set("#24502c").multiplyScalar(tint)); }
    placed++; }
  im.count = placed * 3; im.castShadow = true; root.add(im);
  const trunkI = new THREE.InstancedMesh(cyl(0.12, 0.16, 1, 6), satin("#5a4030"), 3000); let tp = 0; trunkI.frustumCulled = false;
  for (let i = 0; i < placed; i++) { im.getMatrixAt(i * 3, m4); const P = V(0, 0, 0).setFromMatrixPosition(m4), sx = V(0, 0, 0).setFromMatrixScale(m4); m4.compose(pv.set(P.x, P.y - sx.y * 0.35, P.z), q.identity(), sv.set(sx.x * 1.6, sx.y * 1.0, sx.x * 1.6)); trunkI.setMatrixAt(tp++, m4); }
  trunkI.count = tp; root.add(trunkI);
  const asp = new THREE.InstancedMesh(sphere(1, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 900); asp.frustumCulled = false; let ap = 0;
  for (let k = 0; k < 20000 && ap < 450; k++) { const x = (r() - 0.5) * 900 + 50, z = (r() - 0.5) * 300, h = landH(x, z); if (h < -6 || h > 30 || forestK(x * 0.02 + 7, 2, z * 0.02, 2) < 0.6 || Math.hypot(x - OUTLOOK.x, z - OUTLOOK.z) < 30) continue;
    const s = 1.2 + r() * 0.9; m4.compose(pv.set(x, h + s * 2.2, z), q.identity(), sv.set(s, s * 1.4, s)); asp.setMatrixAt(ap, m4); asp.setColorAt(ap, cc.set(["#9cc24a", "#b8cc4a", "#d8c040"][ap % 3])); ap++; }
  asp.count = ap; asp.castShadow = true; root.add(asp);
  // the illustrative habitat patch
  const patch = new THREE.Group(); patch.position.set(PATCH.x, landH(PATCH.x, PATCH.z) + 1.5, PATCH.z); root.add(patch);
  { const sh = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, rr = 34 * (1 + 0.18 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5)); const x = Math.cos(a) * rr * 1.3, y = Math.sin(a) * rr; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
    const fill = mesh(new THREE.ShapeGeometry(sh, 2), haloM("#ffd34a", 0.05)); fill.rotation.x = -Math.PI / 2; patch.add(fill);
    const pts = sh.getPoints(80).map((v) => V(v.x, 0, -v.y)), line = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.8, 6, true), emissiveGlow("#ffd34a", 1.2)); patch.add(line); }
  // the outlook rock
  { const rk = mesh(rockGeo(3865, 3, 0.25, ["#8a8278", "#a89e90"]), vcol(0.85)); rk.scale.set(6, 3.2, 5); rk.position.set(OUTLOOK.x, landH(OUTLOOK.x, OUTLOOK.z) + 0.5, OUTLOOK.z); root.add(rk); }
  shadowAll(root); ground.castShadow = false;
  return { root, patch };
};
export const outlookTop = () => V(OUTLOOK.x, landH(OUTLOOK.x, OUTLOOK.z) + 0.5 + 3.2 * 0.92, OUTLOOK.z);

// ---------------------------------------------------------------- SKULLS (illustrative shrew skulls; length ~1 along +x)
// A long narrow skull with a tapering rostrum, a rounded braincase, no zygomatic arch, red-tipped teeth (as in Sorex),
// a big hooked first upper incisor, and a slender lower jaw with a tall coronoid process. Plausible, not the specimen.
export const makeSkull = (bone: THREE.Material, red: THREE.Material) => {
  const g = new THREE.Group();
  const cr = mesh(sphere(1, 36, 24), bone); cr.scale.set(0.34, 0.2, 0.25); cr.position.set(-0.18, 0.04, 0); g.add(cr);
  const mid = mesh(sphere(1, 28, 18), bone); mid.scale.set(0.26, 0.13, 0.16); mid.position.set(0.12, 0.0, 0); g.add(mid);
  const ro = cone(0.11, 0.62, 24); ro.rotateZ(-Math.PI / 2); ro.translate(0.31, 0, 0); const rm = mesh(ro, bone); rm.scale.set(1, 0.7, 0.85); rm.position.set(0.18, -0.01, 0); g.add(rm);
  for (const s of [-1, 1]) { const orb = mesh(sphere(0.055, 14, 10), satin("#6a5a48", 0.9)); orb.position.set(0.1, 0.05, s * 0.125); orb.scale.set(1.3, 0.8, 0.5); g.add(orb); }
  const inc = new THREE.QuadraticBezierCurve3(V(0.7, -0.02, 0), V(0.86, -0.02, 0), V(0.86, -0.14, 0));
  g.add(mesh(new THREE.TubeGeometry(inc, 12, 0.026, 8), bone)); g.add(at(mesh(cone(0.026, 0.06, 10), red), 0.86, -0.165, 0).rotateZ(Math.PI) as THREE.Object3D);
  for (let k = 0; k < 7; k++) { const x = 0.6 - k * 0.085; for (const s of [-1, 1]) { const t = mesh(rbox(0.07, 0.06, 0.05, 0.012), bone); t.position.set(x, -0.1 + k * 0.004, s * (0.035 + k * 0.012)); g.add(t);
    const tip = mesh(cone(0.022, 0.03, 8), red); tip.rotation.z = Math.PI; tip.position.set(x, -0.14 + k * 0.004, s * (0.035 + k * 0.012)); g.add(tip); } }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.2, 0); g.add(jaw);
  for (const s of [-1, 1]) { const cv = new THREE.CatmullRomCurve3([V(0.74, 0.02, s * 0.02), V(0.4, -0.02, s * 0.06), V(0.0, -0.02, s * 0.1), V(-0.26, 0.02, s * 0.12)]);
    jaw.add(mesh(new THREE.TubeGeometry(cv, 24, 0.028, 8), bone)); const cor = mesh(rbox(0.08, 0.24, 0.03, 0.012), bone); cor.position.set(-0.2, 0.12, s * 0.12); cor.rotation.z = 0.25; jaw.add(cor); }
  { const li = new THREE.QuadraticBezierCurve3(V(0.7, 0.03, 0), V(0.86, 0.04, 0), V(0.95, 0.09, 0)); jaw.add(mesh(new THREE.TubeGeometry(li, 10, 0.02, 8), bone)); jaw.add(at(mesh(sphere(0.022, 10, 8), red), 0.95, 0.09, 0)); }
  shadowAll(g); return g;
};

// ---------------------------------------------------------------- the LAB tray
export type Lab = { root: THREE.Group; small: THREE.Group; large: THREE.Group; desk: number };
const buildLab = (bone: THREE.Material, red: THREE.Material): Lab => {
  const root = new THREE.Group(), wood = glossy("#9a6a40", 0.4), desk = 0.62;
  root.add(at(mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), satin("#5a4a3e", 0.8)), 0, -0.6, 0));
  root.add(at(mesh(rbox(7, 0.12, 3.4, 0.04), wood), 0, desk - 0.06, 0));
  root.add(at(mesh(new THREE.PlaneGeometry(30, 12), satin("#2c4a4e", 0.85)), 0, 4, -2.4));
  for (let i = 0; i < 3; i++) root.add(at(mesh(rbox(6.5, 0.08, 0.5, 0.02), satin("#7a5a3e", 0.6)), 0, 1.6 + i * 1.0, -2.1));
  const r = rand(3870);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) { const h = 0.35 + r() * 0.35, j = mesh(cyl(0.16, 0.16, h, 16), glassMat(0.35, ["#ffe0b0", "#d8f0ff", "#e8ffe0"][k % 3])); j.position.set(-3 + k * 0.75, 1.64 + i * 1.0 + h / 2, -2.1); root.add(j); }
  const tray = new THREE.Group(); tray.position.set(0, desk, 0); root.add(tray);
  tray.add(at(mesh(rbox(3.4, 0.14, 1.7, 0.04), glossy("#e9e2d2", 0.4)), 0, 0.07, 0));
  for (const x of [-0.85, 0.85]) tray.add(at(mesh(rbox(1.5, 0.04, 1.3, 0.03), satin("#24363c", 0.95)), x, 0.13, 0));
  for (const x of [-0.85, 0.85]) tray.add(at(mesh(rbox(0.5, 0.01, 0.28, 0.01), satin("#f4ecd8", 0.9)), x + 0.4, 0.155, 0.45));
  const small = makeSkull(bone, red); small.scale.setScalar(0.42); small.position.set(-0.5, desk + 0.15 + 0.42 * 0.24, -0.05); small.rotation.y = 0.35; root.add(small);
  const large = makeSkull(bone, red); large.scale.setScalar(0.62); large.position.set(0.52, desk + 0.15 + 0.62 * 0.24, -0.05); large.rotation.y = 0.35; root.add(large);
  const lamp = new THREE.Group(); lamp.position.set(2.8, desk, -1.0); root.add(lamp);
  lamp.add(at(mesh(cyl(0.2, 0.22, 0.06, 24), glossy("#2a3a4a", 0.3)), 0, 0.03, 0));
  const a1 = mesh(cyl(0.025, 0.025, 1, 8), metal("#c8d0d8", 0.3)); placeRod(a1, V(0, 0.05, 0), V(-0.3, 1.0, 0.2)); lamp.add(a1);
  const a2 = mesh(cyl(0.025, 0.025, 1, 8), metal("#c8d0d8", 0.3)); placeRod(a2, V(-0.3, 1.0, 0.2), V(-0.9, 1.05, 0.5)); lamp.add(a2);
  const hdM = glossy("#3ab0a0", 0.3); hdM.side = THREE.DoubleSide; const hd = mesh(new THREE.ConeGeometry(0.2, 0.28, 24, 1, true), hdM); hd.position.set(-0.95, 0.95, 0.52); hd.rotation.z = 0.3; lamp.add(hd);
  lamp.add(at(mesh(new THREE.CircleGeometry(0.17, 24).rotateX(Math.PI / 2), emissiveGlow("#fff0c8", 1.3)), -0.92, 0.83, 0.52));
  shadowAll(root);
  return { root, small, large, desk };
};

// ---------------------------------------------------------------- the CT SCANNER and the DNA TREE (conceptual)
export type CT = { root: THREE.Group; spin: THREE.Group; plane: THREE.Mesh; skull: THREE.Group; holo: THREE.Group; Y: number };
const buildCT = (bone: THREE.Material, red: THREE.Material): CT => {
  const root = new THREE.Group(), Y = 1.25, white = glossy("#eef2f6", 0.25);
  root.add(at(mesh(rbox(1.0, 0.5, 1.4, 0.08), white), 0, 0.25, 0));
  const ring = new THREE.Group(); ring.position.y = Y; ring.rotation.y = Math.PI / 2; root.add(ring);
  ring.add(mesh(new THREE.TorusGeometry(0.85, 0.17, 24, 96), white));
  const spin = new THREE.Group(); ring.add(spin);
  spin.add(mesh(new THREE.TorusGeometry(0.67, 0.014, 8, 96), emissiveGlow("#62e6ff", 1.4)));
  for (const a of [0, Math.PI]) { const em = mesh(rbox(0.16, 0.1, 0.1, 0.03), glossy("#24364a", 0.3)); em.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0); spin.add(em); }
  root.add(at(mesh(rbox(0.36, 0.5, 0.5, 0.05), white), 0, 0.25, -1.1), at(mesh(rbox(0.36, 0.5, 0.5, 0.05), white), 0, 0.25, 1.1));
  for (const z of [-1.1, 1.1]) root.add(at(mesh(rbox(0.24, Y - 0.5, 0.3, 0.04), white), 0, 0.5 + (Y - 0.5) / 2 - 0.2, z * 0.62));
  const post = mesh(cyl(0.03, 0.03, Y - 0.62, 12), glassMat(0.4, "#d8f4ff")); post.position.set(-0.9, 0.5 + (Y - 0.62) / 2, 0); root.add(post);
  const plat = mesh(cyl(0.16, 0.16, 0.02, 24), glassMat(0.4, "#d8f4ff")); plat.position.set(-0.9, Y - 0.12, 0); root.add(plat);
  const skull = makeSkull(bone, red); skull.scale.setScalar(0.45); skull.position.set(0, Y, 0); root.add(skull);
  const plane = mesh(new THREE.CircleGeometry(0.66, 48), haloM("#7fe7ff", 0.16)); plane.rotation.y = Math.PI / 2; plane.position.set(0, Y, 0); root.add(plane);
  const holo = makeSkull(haloM("#7fe7ff", 0.32), haloM("#ff9a7a", 0.5)); holo.scale.setScalar(0.7); holo.position.set(0, Y + 1.3, 0); root.add(holo);
  holo.traverse((o) => { (o as THREE.Mesh).castShadow = false; });
  shadowAll(root); holo.traverse((o) => { (o as THREE.Mesh).castShadow = false; (o as THREE.Mesh).receiveShadow = false; });
  return { root, spin, plane, skull, holo, Y };
};
export type Tree = { root: THREE.Group; set: (k: number, f: number) => void; tip: THREE.Vector3; helix: THREE.Group };
const buildTree = (): Tree => {
  const root = new THREE.Group(), cyan = emissiveGlow("#62d8ff", 1.0), gold = emissiveGlow("#ffd34a", 1.25);
  // an abstract cladogram: no names, no numbers. The gold branch is the new species.
  const P = { r: V(0, 0, 0), a: V(0, 0.6, 0), b: V(-0.75, 1.15, 0), c: V(0.6, 1.05, 0), d: V(0.95, 1.6, 0), t1: V(-1.15, 2.3, 0), t2: V(-0.4, 2.3, 0), t3: V(0.25, 2.3, 0), t4: V(0.75, 2.3, 0), t5: V(1.3, 2.3, 0) };
  const E: [keyof typeof P, keyof typeof P, number, boolean][] = [["r", "a", 0, false], ["a", "b", 1, false], ["a", "c", 1, true], ["b", "t1", 2, false], ["b", "t2", 2, false], ["c", "t3", 2, false], ["c", "d", 2, true], ["d", "t4", 3, false], ["d", "t5", 3, true]];
  const tubes: { m: THREE.Mesh; depth: number; n: number }[] = [], nodes: { m: THREE.Mesh; depth: number }[] = [];
  for (const [a, b, depth, hi] of E) { const A = P[a], B = P[b], cv = new THREE.CatmullRomCurve3([A, V(B.x, A.y + 0.04, 0).lerp(A, 0.0), V(B.x, A.y + 0.12, 0), B]); cv.curveType = "catmullrom"; cv.tension = 0.2;
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A, V(B.x, A.y, 0), B], false, "catmullrom", 0.05), 32, hi ? 0.032 : 0.022, 8, false), m = mesh(g, hi ? gold : cyan); root.add(m); tubes.push({ m, depth, n: g.index!.count }); void cv;
    const nd = mesh(sphere(hi && b === "t5" ? 0.09 : 0.05, 16, 12), hi ? gold : cyan); nd.position.copy(B); root.add(nd); nodes.push({ m: nd, depth: depth + 1 }); }
  const halo = mesh(new THREE.RingGeometry(0.14, 0.18, 40), haloM("#ffd34a", 0.8)); halo.position.copy(P.t5); root.add(halo); nodes.push({ m: halo, depth: 4 });
  const helix = new THREE.Group(); helix.position.set(-2.0, 1.2, -0.4); root.add(helix);
  for (const ph of [0, Math.PI]) { const pts = Array.from({ length: 60 }, (_, i) => { const t = i / 59, a = t * TAU * 2 + ph; return V(Math.cos(a) * 0.28, t * 2.2 - 1.1, Math.sin(a) * 0.28); });
    helix.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.03, 8), ph ? emissiveGlow("#ff8fb0", 1) : cyan)); }
  for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14, a = t * TAU * 2, A = V(Math.cos(a) * 0.28, t * 2.2 - 1.1, Math.sin(a) * 0.28), B = V(-A.x, A.y, -A.z), c = mesh(cyl(0.014, 0.014, 1, 6), haloM("#ffffff", 0.6)); placeRod(c, A, B); helix.add(c); }
  const set = (k: number, f: number) => {
    for (const t of tubes) { const u = Math.min(1, Math.max(0, k * 4.2 - t.depth)), per = 8 * 6; t.m.visible = u > 0.001; t.m.geometry.setDrawRange(0, Math.ceil((u * t.n) / per) * per); }
    for (const nd of nodes) { const u = Math.min(1, Math.max(0, k * 4.2 - nd.depth + 0.15)); nd.m.visible = u > 0.01; nd.m.scale.setScalar(Math.max(0.001, u) * (nd.depth === 4 ? 1 + 0.15 * Math.sin(f / 5) : 1)); }
    helix.rotation.y = f * 0.03;
  };
  set(1, 0);
  return { root, set, tip: P.t5.clone(), helix };
};

// ---------------------------------------------------------------- the MUSEUM: 1938 and 2026
// Left: an archival-style sepia illustration of a pocket mouse in a gilt frame (the last new US land mammal described
// from newly collected specimens, 1938). Right: a model of the new shrew under a glass dome. Between them a desk
// calendar whose blank pages flip. Brass plaques are blank (the edit adds the labels).
export type Museum = { root: THREE.Group; pages: THREE.Group[]; figure: Shrew; frameAt: THREE.Vector3; domeAt: THREE.Vector3; calAt: THREE.Vector3 };
const mouseIllustration = () => dataTex(320, 240, (d) => {
  const n = noise3(3880), ell = (x: number, y: number, cx: number, cy: number, rx: number, ry: number, a = 0) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry; return Math.hypot(u, v) - 1; };
  for (let y = 0; y < 240; y++) for (let x = 0; x < 320; x++) {
    const k = n(x / 12, y / 12, 0, 3), paper = [222 - 18 * k, 200 - 18 * k, 158 - 16 * k];
    const body = ell(x, y, 160, 140, 58, 36, -0.12), head = ell(x, y, 220, 120, 34, 22, -0.32), ear = ell(x, y, 206, 94, 13, 15), eye = ell(x, y, 230, 112, 4.5, 4.5), foot = ell(x, y, 124, 178, 30, 6, 0.05), ff = ell(x, y, 196, 172, 9, 5);
    const tx = (x - 30) / 80, tail = x > 20 && x < 105 ? Math.abs(y - (165 - 30 * Math.sin(tx * 2.2) + 10 * tx)) - 2.2 : 9;
    const wh = [[252, 128, 290, 112], [252, 130, 292, 138], [250, 126, 284, 98]].some(([ax, ay, bx, by]) => { const t2 = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.hypot(x - ax - t2 * (bx - ax), y - ay - t2 * (by - ay)) < 0.6; });
    const inside = Math.min(body, head, ear, foot, ff) < 0 || tail < 0, edge = Math.min(Math.abs(body), Math.abs(head), Math.abs(ear), Math.abs(foot), Math.abs(ff)) < 0.045 || Math.abs(tail) < 0.7 || wh;
    const belly = ell(x, y, 165, 160, 52, 18) < 0, stip = n(x / 2.2, y / 2.2, 5, 1) > 0.62 ? 0.1 : 0, shade = inside ? (belly ? 0.9 : 0.72 + 0.1 * (y - 100) / 100) - stip : 1;
    let c = paper.map((v) => v * shade); if (edge || eye < 0) c = [74, 50, 30]; if (ear < 0 && ell(x, y, 212, 97, 8, 10) < 0) c = paper.map((v) => v * 0.82);
    const border = x < 10 || x > 309 || y < 10 || y > 229 ? 0.82 : 1;
    d.set([c[0] * border, c[1] * border, c[2] * border, 255], (y * 320 + x) * 4); } });
const buildMuseum = (): Museum => {
  const root = new THREE.Group(), brass = metal("#d8a64a", 0.3), r = rand(3881);
  const woodT = dataTex(128, 128, (d) => { const n = noise3(3882); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const k = n(x / 40, y / 4, 0, 3), plank = (Math.floor(y / 32) % 2) * 6, c = [100 + k * 40 + plank, 66 + k * 26 + plank, 44 + k * 16]; d.set([c[0], c[1], c[2], 255], (y * 128 + x) * 4); } }); woodT.repeat.set(6, 6);
  const floor = mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: woodT, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 })); floor.receiveShadow = true; root.add(floor);
  root.add(at(mesh(new THREE.PlaneGeometry(30, 12), satin("#173a3e", 0.85)), 0, 6, -2.2), at(mesh(rbox(30, 0.9, 0.08, 0.02), satin("#0f2a2e", 0.7)), 0, 0.45, -2.16));
  // left: the framed illustration on a stand
  const frameAt = V(-2.1, 1.65, -1.2), fr = new THREE.Group(); fr.position.copy(frameAt); fr.rotation.y = 0.35; root.add(fr);
  fr.add(mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshStandardMaterial({ map: mouseIllustration(), roughness: 0.9 })));
  for (const [x, y, w, h] of [[0, 0.66, 1.84, 0.12], [0, -0.66, 1.84, 0.12], [-0.86, 0, 0.12, 1.44], [0.86, 0, 0.12, 1.44]] as [number, number, number, number][]) fr.add(at(mesh(rbox(w, h, 0.08, 0.03), brass), x, y, 0.02));
  const ped = (x: number, z: number, h: number) => { root.add(at(mesh(rbox(1.3, h, 1.0, 0.05), satin("#20282e", 0.6)), x, h / 2, z)); };
  ped(-2.1, -1.2, 0.9); root.add(at(mesh(rbox(0.05, 1.1, 0.05, 0.01), brass), -2.1, 1.0, -1.25));
  // right: the shrew model under a glass dome
  const domeAt = V(2.1, 0.9, -1.0); ped(2.1, -1.0, 0.9);
  root.add(at(mesh(cyl(0.6, 0.62, 0.1, 40), glossy("#6a4428", 0.35)), 2.1, 0.95, -1.0));
  const figure = makeShrew(7); figure.root.position.set(2.1, 1.0, -1.0); figure.root.rotation.y = -0.5; figure.root.scale.setScalar(0.85); root.add(figure.root);
  const dome = mesh(new THREE.SphereGeometry(0.62, 40, 20, 0, TAU, 0, Math.PI / 2), glassMat(0.12)); dome.scale.set(1, 1.15, 1); dome.position.set(2.1, 1.0, -1.0); root.add(dome);
  for (const x of [-2.1, 2.1]) root.add(at(mesh(rbox(0.6, 0.14, 0.03, 0.02), brass), x, 0.55, x < 0 ? -0.69 : -0.49));
  // middle: a desk calendar with blank flipping pages
  const calAt = V(0, 1.02, -0.6); ped(0, -0.7, 1.0);
  const cal = new THREE.Group(); cal.position.copy(calAt); root.add(cal);
  const pageT = dataTex(64, 80, (d) => { for (let y = 0; y < 80; y++) for (let x = 0; x < 64; x++) { const top = y < 16, hole = top && (Math.hypot(x - 18, y - 6) < 3 || Math.hypot(x - 46, y - 6) < 3), line = !top && y % 12 === 0 && x > 8 && x < 56, c = hole ? [40, 30, 24] : top ? [200, 60, 50] : line ? [214, 206, 190] : [246, 240, 226]; d.set([c[0], c[1], c[2], 255], ((79 - y) * 64 + x) * 4); } });
  pageT.wrapS = pageT.wrapT = THREE.ClampToEdgeWrapping;
  cal.add(at(mesh(rbox(0.9, 0.06, 0.5, 0.02), satin("#3a2a20", 0.6)), 0, -0.03, 0.05));
  const back = mesh(rbox(0.78, 0.95, 0.03, 0.01), satin("#2a1e18", 0.6)); back.position.set(0, 0.45, -0.12); back.rotation.x = -0.25; cal.add(back);
  const pages: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) { const pg = new THREE.Group(); pg.position.set(0, 0.9, -0.22 + i * 0.004); pg.rotation.x = -0.25; cal.add(pg); pages.push(pg);
    const pm = mesh(new THREE.PlaneGeometry(0.72, 0.88), new THREE.MeshStandardMaterial({ map: pageT, roughness: 0.9, side: THREE.DoubleSide })); pm.position.y = -0.44; pm.position.z = 0.02; pg.add(pm); }
  for (const x of [-0.2, 0.2]) cal.add(at(mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 20), brass), x, 0.9, -0.2));
  void r;
  shadowAll(root); floor.castShadow = false;
  return { root, pages, figure, frameAt, domeAt, calAt };
};

// ---------------------------------------------------------------- the STUDIO (neutral surfaces) and a HOLOGRAM balance
export type Studio = { root: THREE.Group; holo: THREE.Group; holoBeam: THREE.Group; holoPans: THREE.Group[]; setHolo: (tilt: number) => void };
const buildStudio = (): Studio => {
  const root = new THREE.Group();
  const fg = new THREE.CircleGeometry(30, 64); fg.rotateX(-Math.PI / 2);
  { const p = fg.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color(), A = new THREE.Color("#3c5a74"), Bc = new THREE.Color("#16243a");
    for (let i = 0; i < p.count; i++) { c.copy(A).lerp(Bc, sstep(2, 14, Math.hypot(p.getX(i), p.getZ(i)))); col.set([c.r, c.g, c.b], i * 3); } fg.setAttribute("color", new THREE.BufferAttribute(col, 3)); }
  const floor = mesh(fg, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.6 })); floor.receiveShadow = true; root.add(floor);
  for (const x of [-0.95, 0.95]) { const pd = mesh(cyl(0.55, 0.6, 0.5, 48), satin("#d8dde2", 0.5)); pd.position.set(x, 0.25, 0); pd.castShadow = pd.receiveShadow = true; root.add(pd); }
  const holo = new THREE.Group(); holo.position.set(0, 1.55, -0.6); root.add(holo);
  const hm = emissiveGlow("#7fe7ff", 1.1), gm = emissiveGlow("#ffd34a", 1.1);
  holo.add(at(mesh(cyl(0.02, 0.02, 0.7, 8), hm), 0, -0.35, 0), at(mesh(cyl(0.18, 0.18, 0.02, 32), hm), 0, -0.7, 0));
  const holoBeam = new THREE.Group(); holo.add(holoBeam); holoBeam.add(mesh(rbox(1.2, 0.03, 0.03, 0.01), hm));
  const holoPans: THREE.Group[] = [];
  for (const s of [-1, 1]) { const P = new THREE.Group(); holo.add(P); holoPans.push(P); const ring = mesh(new THREE.TorusGeometry(0.2, 0.014, 8, 40), s < 0 ? hm : gm); ring.rotation.x = Math.PI / 2; P.add(ring);
    for (const a of [0.6, 2.7, 4.8]) { const c = mesh(cyl(0.006, 0.006, 1, 4), hm); placeRod(c, V(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2), V(0, 0.32, 0)); P.add(c); } }
  const setHolo = (tilt: number) => { holoBeam.rotation.z = tilt; holoPans.forEach((P, i) => { const s = i ? 1 : -1; P.position.set(s * 0.58 * Math.cos(tilt), s * 0.58 * Math.sin(tilt) - 0.32, 0); }); };
  setHolo(0);
  return { root, holo, holoBeam, holoPans, setHolo };
};

// ---------------------------------------------------------------- the world
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; dots: THREE.InstancedMesh; magnifier: THREE.Group };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; shrew: Shrew; shrew2: Shrew; balance: Balance; nickel: THREE.Group; nickel2: THREE.Group; floor: Floor; land: Land; lab: Lab; ct: CT; tree: Tree; museum: Museum; studio: Studio; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#e8d6b0"), 200, 400); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#ffe2b0", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 9, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#9fe8ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffc8a0", 1.0); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#dfeaff", "#5a4030", 0.85); scene.add(fill);
  const dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const shrew = makeShrew(1), shrew2 = makeShrew(4, "#675648", "#b4a690"); scene.add(shrew.root, shrew2.root);
  const balance = buildBalance(); scene.add(balance.root);
  const nickel = buildNickel(), nickel2 = buildNickel(); scene.add(nickel, nickel2);
  const floor = buildFloor(); scene.add(floor.root);
  const land = buildLand(); scene.add(land.root);
  const bone = satin("#efe2c4", 0.45), red = glossy("#a8442c", 0.3);
  const lab = buildLab(bone, red); scene.add(lab.root);
  const ct = buildCT(bone, red); scene.add(ct.root);
  const tree = buildTree(); scene.add(tree.root);
  const museum = buildMuseum(); scene.add(museum.root);
  const studio = buildStudio(); scene.add(studio.root);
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
  return { scene, key, rimA, rimB, fill, fog, mike, shrew, shrew2, balance, nickel, nickel2, floor, land, lab, ct, tree, museum, studio, props: { sparkles, rings, dots, magnifier } };
};

export type Name = "mike" | "magnifier" | "shrew" | "shrew2" | "balance" | "nickel" | "nickel2" | "floor" | "land" | "lab" | "ct" | "tree" | "museum" | "studio" | "sparkles" | "rings" | "dots";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, magnifier: P.magnifier, shrew: w.shrew.root, shrew2: w.shrew2.root, balance: w.balance.root, nickel: w.nickel, nickel2: w.nickel2, floor: w.floor.root,
    land: w.land.root, lab: w.lab.root, ct: w.ct.root, tree: w.tree.root, museum: w.museum.root, studio: w.studio.root, sparkles: P.sparkles, rings: P.rings[0], dots: P.dots };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const m of P.rings) m.visible = on.has("rings");
};
