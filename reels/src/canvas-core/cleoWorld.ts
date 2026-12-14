// CLEOPATRA'S WORLD. Characters, props and sets of "Cleopatra Was Closer to the Moon Landing!", built once
// (memo) and posed from the frame alone by the shots in cleo.ts.
//
//   Mike       the same little teal robot (buildMike).
//   Cleopatra  a stylised adult Cleopatra VII as the Ptolemaic coins and portrait busts show her: the
//              "melon" hairstyle drawn back into a bun, a Hellenistic diadem (a band tied at the back, its
//              ribbon ends falling to the shoulders), a Greek chiton with a high girdle, a purple himation
//              over one shoulder, gold earrings and necklace. A cartoon, not a portrait.
//   Workers    Old Kingdom labourers in white linen kilts and head-cloths, hauling a limestone block on a
//              wooden sledge up a mud-brick ramp; one pours water in front of the runners (the tomb of
//              Djehutihotep shows the trick).
//   Pyramid    the Great Pyramid (base : height = 230 : 147), built course by course from stepped
//              limestone blocks, then cased in smooth white Tura limestone; Khafre's and Menkaure's
//              pyramids come later, so they only stand in the later shots.
//   Alexandria Ptolemaic palace: polished floor, columns with flared floral capitals (Ptolemaic temples
//              mixed Greek and Egyptian orders), linen curtains, a gilded cradle, and the Pharos across
//              the harbour.
//   Lander     an Apollo lunar module, historically inspired: the gold-foil octagonal descent stage, four
//              splayed legs with round footpads, the faceted silver ascent stage with its triangular windows,
//              square hatch, docking tunnel, radar and antenna dishes, RCS thruster quads, engine bell.
//   Corridor   a time tunnel of rings, with silhouettes of a sailing ship, a steam locomotive and an early
//              biplane, opening onto a Saturn V on its launch pad beside the umbilical tower.
//   Moon       grey cratered ground, the Earth in a black sky, the inside of a cabin with a round window.
//   Timeline   glowing ribbons: gold (pyramid to Cleopatra, 2,530 years) and blue (Cleopatra to the Moon,
//              1,998 years), at true proportion, with pedestals for the pyramid, the diadem and the lander.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { head, limb, makeRig, part, type Rig } from "../three-core/rig";
import { buildMike, type Mike } from "./jonathanWorld";

const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const matte = (color: THREE.ColorRepresentation, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough });
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const TAU = Math.PI * 2;
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = true; (c as THREE.Mesh).receiveShadow = true; } });
const GOLD = "#e7b347";
/** a rod from a to b */
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, s = 10) => {
  const g = mesh(cyl(r, r, a.distanceTo(b), s), m); g.position.copy(a).add(b).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return g;
};

// ---------------------------------------------------------------- textures (painted once, seeded)
type Paint = (img: Uint8ClampedArray, w: number, h: number) => void;
const dataTexture = (w: number, h: number, paint: Paint) => {
  const data = new Uint8ClampedArray(w * h * 4); paint(data, w, h);
  const t = new THREE.DataTexture(new Uint8Array(data.buffer), w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
export const noise3 = (seed: number) => {
  const r = rand(seed), P = 256, perm = Array.from({ length: P }, (_, i) => i).sort(() => r() - 0.5), val = Array.from({ length: P }, () => r());
  const h = (x: number, y: number, z: number) => val[perm[(perm[(perm[x & 255] + y) & 255] + z) & 255]];
  const s = (t: number) => t * t * (3 - 2 * t), L = (a: number, b: number, t: number) => a + (b - a) * t;
  const n = (x: number, y: number, z: number) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = s(x - X), v = s(y - Y), w = s(z - Z);
    return L(L(L(h(X, Y, Z), h(X + 1, Y, Z), u), L(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), L(L(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), L(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w);
  };
  return (x: number, y: number, z: number, oct = 5) => { let a = 0, f = 1, amp = 0.5; for (let i = 0; i < oct; i++) { a += amp * n(x * f + 31.7 * i, y * f, z * f); f *= 2.03; amp *= 0.5; } return a; };
};
const onSphere = (w: number, h: number, x: number, y: number): [number, number, number] => { const lon = (x / w) * TAU, lat = (0.5 - y / h) * Math.PI; return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)]; };
export const earthTexture = () => dataTexture(1024, 512, (img, w, h) => {
  const n = noise3(2024), m = noise3(77), cl = noise3(5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [px, py, pz] = onSphere(w, h, x, y), e = n(px * 1.8 + 3, py * 1.8, pz * 1.8, 5), land = e - 0.53, lat = Math.abs(py), det = m(px * 9, py * 9, pz * 9, 3);
    let col: number[];
    if (land > 0) { const k = Math.min(1, land * 6); col = [104 + 70 * det - 40 * k, 160 - 30 * k + 20 * det, 84 - 10 * k]; if (lat > 0.86) col = [244, 250, 255]; }
    else { const sh = Math.max(0, 1 + land * 9); col = [24 + 50 * sh, 104 + 80 * sh, 178 + 50 * sh]; }
    const c = Math.max(0, cl(px * 4, py * 6, pz * 4, 4) - 0.52) * 3.2; col = col.map((v) => v + (250 - v) * Math.min(0.85, c));
    img.set([col[0], col[1], col[2], 255], (y * w + x) * 4);
  }
});
/** the Moon: bright highlands, dark basalt maria, rayed craters */
export const moonTexture = () => dataTexture(1024, 512, (img, w, h) => {
  const n = noise3(1969), m = noise3(11), r = rand(20), craters = Array.from({ length: 70 }, () => { const a = r() * TAU, b = Math.acos(2 * r() - 1); return { p: [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], s: 0.02 + 0.09 * r() ** 2 }; });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [px, py, pz] = onSphere(w, h, x, y), mare = n(px * 1.3 + 4, py * 1.3, pz * 1.3, 4), det = m(px * 14, py * 14, pz * 14, 3);
    let v = 190 + 40 * det - (mare > 0.52 ? Math.min(1, (mare - 0.52) * 9) * 85 : 0);
    for (const c of craters) { const d = Math.acos(Math.max(-1, Math.min(1, px * c.p[0] + py * c.p[1] + pz * c.p[2]))); if (d < c.s * 1.25) v += d < c.s ? -28 * (1 - d / c.s) : 30 * (1 - Math.abs(d - c.s * 1.1) / (c.s * 0.15)) * (d > c.s * 0.95 ? 1 : 0); }
    v = Math.max(40, Math.min(250, v)); img.set([v, v * 0.985, v * 0.96, 255], (y * w + x) * 4);
  }
});
export const dotTexture = () => {
  const s = 64, data = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const rr = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2), a = Math.max(0, 1 - rr) ** 1.6; data.set([255, 255, 255, Math.round(255 * a)], (y * s + x) * 4); }
  const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};
export const atmosphere = (color: THREE.ColorRepresentation, power = 2.6, strength = 1.4) => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(color) }, uPow: { value: power }, uK: { value: strength } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 uColor; uniform float uPow; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow); gl_FragColor = vec4(uColor * f * uK, f); }",
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
});
/** a heightfield coloured per vertex */
export const field = (sx: number, sz: number, seg: number, height: (x: number, z: number) => number, colour: (x: number, z: number, y: number, c: THREE.Color) => void, mat: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
  const g = new THREE.PlaneGeometry(sx, sz, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.getAttribute("position"), col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y); colour(x, z, y, c); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, ...mat })); m.receiveShadow = true; return m;
};

// ---------------------------------------------------------------- the Great Pyramid
export type Pyramid = { root: THREE.Group; courses: THREE.Mesh[]; casing: THREE.Mesh; cap: THREE.Mesh; casingMat: THREE.MeshStandardMaterial; plane: THREE.Plane; set: (built: number, cased: number) => void };
/** half base 1, height 1.27 (the Great Pyramid's 230 m base and 147 m height). built: 0..1 of the stepped core; cased: 0..1 of the white casing, bottom up */
const makePyramid = (r: () => number, courses = 20): Pyramid => {
  const root = new THREE.Group(), H = 1.27, list: THREE.Mesh[] = [];
  const stones = ["#d9c08f", "#cfb27c", "#dcc596", "#c9aa72"].map((c) => matte(c, 0.92));
  for (let k = 0; k < courses; k++) {
    const y0 = (k / courses) * H, hw = 1 - (k + 1) / courses + 0.004, hh = H / courses;
    const c = mesh(rbox(hw * 2, hh * 0.98, hw * 2, 0.012), stones[Math.floor(r() * stones.length)]); c.position.y = y0 + hh / 2; root.add(c); list.push(c);
  }
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const casingMat = new THREE.MeshStandardMaterial({ color: "#f2e6cc", roughness: 0.55, clippingPlanes: [plane], flatShading: true });
  const cg = new THREE.ConeGeometry(Math.SQRT2 * 1.005, H * 1.004, 4, 1); cg.rotateY(Math.PI / 4); cg.translate(0, H / 2, 0);
  const casing = mesh(cg, casingMat); root.add(casing);
  const capG = new THREE.ConeGeometry(Math.SQRT2 * 0.075, H * 0.075, 4, 1); capG.rotateY(Math.PI / 4);
  const cap = mesh(capG, metal(GOLD, 0.2)); cap.position.y = H - H * 0.0375 + 0.004; root.add(cap);
  shadowAll(root);
  const set = (built: number, cased: number) => {
    list.forEach((c, k) => { const t = Math.min(1, Math.max(0, built * courses - k)); c.visible = t > 0.01; c.scale.set(1, Math.max(0.01, t), 1); c.position.y = (k / courses) * H + (H / courses) * t / 2; });
    casing.visible = cased > 0.001; cap.visible = cased > 0.97;
    root.updateMatrixWorld(true); const s = root.getWorldScale(new THREE.Vector3()).y, y0 = root.getWorldPosition(new THREE.Vector3()).y;
    plane.constant = y0 + cased * H * s * 1.01;
  };
  return { root, courses: list, casing, cap, casingMat, plane, set };
};
/** the token: a small golden pyramid that glows */
const goldPyramid = () => {
  const g = new THREE.Group(), H = 1.27, cg = new THREE.ConeGeometry(Math.SQRT2, H, 4, 1); cg.rotateY(Math.PI / 4); cg.translate(0, H / 2, 0);
  const body = mesh(cg, new THREE.MeshPhysicalMaterial({ color: "#f0b93e", roughness: 0.22, metalness: 0.85, clearcoat: 1, clearcoatRoughness: 0.1, flatShading: true, emissive: new THREE.Color("#7a4a08"), emissiveIntensity: 0.35 })); g.add(body);
  const lines = new THREE.LineSegments(new THREE.EdgesGeometry(cg), new THREE.LineBasicMaterial({ color: "#fff1b0", transparent: true, opacity: 0.8, toneMapped: false })); g.add(lines);
  for (let k = 1; k < 8; k++) { const y = (k / 8) * H, hw = 1 - k / 8; const sq = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(a * hw * 1.002, y, b * hw * 1.002))), new THREE.LineBasicMaterial({ color: "#ffe39a", transparent: true, opacity: 0.45, toneMapped: false })); g.add(sq); }
  const glow = mesh(sphere(1.2, 24, 16), halo("#ffcf5a", 0.12)); glow.position.y = 0.55; glow.scale.set(1.25, 0.9, 1.25); g.add(glow);
  body.castShadow = true; return g;
};

// ---------------------------------------------------------------- people
export type Worker = { root: THREE.Group; legL: THREE.Group; legR: THREE.Group; armL: THREE.Group; armR: THREE.Group; torso: THREE.Group };
const SKINS = ["#9c6a45", "#8a5a3a", "#a8754c", "#7d5034"];
const makeWorker = (r: () => number): Worker => {
  const root = new THREE.Group(), skin = satin(SKINS[Math.floor(r() * SKINS.length)], 0.7), linen = satin("#f4efe2", 0.8), cloth = satin(r() > 0.5 ? "#f1e6c8" : "#e9dcc0", 0.8);
  const hip = new THREE.Group(); hip.position.y = 0.82; root.add(hip);
  const legAt = (s: number) => { const g = new THREE.Group(); g.position.set(0.09 * s, 0, 0); hip.add(g); const l = mesh(new THREE.CapsuleGeometry(0.055, 0.66, 4, 10), skin); l.position.y = -0.4; g.add(l); const foot = mesh(sphere(0.06, 12, 8), skin); foot.scale.set(1, 0.6, 1.6); foot.position.set(0, -0.79, 0.04); g.add(foot); return g; };
  const legL = legAt(-1), legR = legAt(1);
  const kilt = mesh(cyl(0.16, 0.23, 0.34, 18), linen); kilt.position.y = -0.1; hip.add(kilt);
  const belt = mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 24), satin("#d8c7a0")); belt.rotation.x = Math.PI / 2; belt.position.y = 0.06; hip.add(belt);
  const torso = new THREE.Group(); torso.position.y = 0.06; hip.add(torso);
  const chest = mesh(new THREE.CapsuleGeometry(0.15, 0.3, 6, 16), skin); chest.position.y = 0.26; chest.scale.set(1.05, 1, 0.78); torso.add(chest);
  const neck = mesh(cyl(0.05, 0.055, 0.1, 12), skin); neck.position.y = 0.55; torso.add(neck);
  const hd = mesh(sphere(0.12, 24, 16), skin); hd.position.y = 0.68; hd.scale.set(0.95, 1.08, 1); torso.add(hd);
  const nose = mesh(sphere(0.022, 8, 6), skin); nose.position.set(0, 0.67, 0.115); torso.add(nose);
  const capG = new THREE.SphereGeometry(0.128, 24, 12, 0, TAU, 0, Math.PI * 0.55); const cap = mesh(capG, cloth); cap.position.y = 0.69; cap.rotation.x = -0.25; torso.add(cap);
  const flap = mesh(rbox(0.2, 0.16, 0.03, 0.01), cloth); flap.position.set(0, 0.6, -0.11); flap.rotation.x = 0.15; torso.add(flap);
  const armAt = (s: number) => { const g = new THREE.Group(); g.position.set(0.19 * s, 0.42, 0); torso.add(g); const a = mesh(new THREE.CapsuleGeometry(0.045, 0.5, 4, 10), skin); a.position.y = -0.28; g.add(a); const hnd = mesh(sphere(0.05, 12, 8), skin); hnd.position.y = -0.58; g.add(hnd); return g; };
  const armL = armAt(-1), armR = armAt(1);
  shadowAll(root);
  return { root, legL, legR, armL, armR, torso };
};
/** a hauler mid-stride, leaning into the rope; phase in cycles */
export const haul = (w: Worker, phase: number, lean = 0.32) => {
  const s = Math.sin(phase * TAU); w.legL.rotation.x = 0.45 * s; w.legR.rotation.x = -0.45 * s;
  w.torso.rotation.x = lean; w.armL.rotation.x = -1.25 + 0.12 * s; w.armR.rotation.x = -1.2 - 0.12 * s; w.armL.rotation.z = 0.15; w.armR.rotation.z = -0.15;
  w.root.position.y = 0.025 * Math.abs(Math.cos(phase * TAU));
};

export type Cleo = { rig: Rig; headG: THREE.Group; smile: THREE.Mesh; lidL: THREE.Mesh; lidR: THREE.Mesh; ribbons: THREE.Mesh[]; himation: THREE.Mesh; skirt: THREE.Mesh };
const buildCleo = (): Cleo => {
  const rig = makeRig("cleo", { hipHeight: 0.95 });
  const skin = satin("#b98259", 0.55), chitonM = satin("#f4ecdc", 0.75), purple = satin("#6d2b84", 0.5), gold = metal(GOLD, 0.22), hair = satin("#2b1a12", 0.45), dark = glossy("#1b120d", 0.2);
  const B = rig.body;
  // the chiton: a long gown flaring to the floor, gathered under the bust by a gold girdle
  const prof: THREE.Vector2[] = []; const P = (y: number, r0: number) => prof.push(new THREE.Vector2(r0, y));
  P(-0.95, 0.001); P(-0.95, 0.36); P(-0.9, 0.355); P(-0.6, 0.3); P(-0.3, 0.24); P(-0.05, 0.19); P(0.12, 0.155); P(0.24, 0.15); P(0.3, 0.165); P(0.38, 0.17); P(0.45, 0.155); P(0.5, 0.11); P(0.52, 0.001);
  const gownG = new THREE.LatheGeometry(prof, 48);
  { const p = gownG.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), k = Math.max(0, (-y + 0.05) / 1.0); const f = 1 + 0.05 * k * Math.sin(a * 9) ; p.setX(i, x * f); p.setZ(i, z * f * (y > 0.1 ? 0.82 : 0.92)); } gownG.computeVertexNormals(); }
  const skirt = part(rig, B, "gown", mesh(gownG, chitonM));
  const girdle = part(rig, B, "girdle", mesh(new THREE.TorusGeometry(0.155, 0.016, 10, 48), gold)); girdle.rotation.x = Math.PI / 2; girdle.position.y = 0.24; girdle.scale.set(1, 0.84, 1);
  const hem = part(rig, B, "hem", mesh(new THREE.TorusGeometry(0.355, 0.014, 8, 64), gold)); hem.rotation.x = Math.PI / 2; hem.position.y = -0.93; hem.scale.set(1, 0.92, 1);
  // the himation: a purple mantle over the left shoulder, across the back and around the right hip
  const sash = new THREE.CatmullRomCurve3([[-0.17, 0.47, 0.02], [-0.06, 0.36, 0.15], [0.12, 0.12, 0.16], [0.21, -0.12, 0.08], [0.18, -0.3, -0.12], [0.0, -0.18, -0.2], [-0.16, 0.18, -0.14], [-0.17, 0.47, -0.04]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), true);
  const himG = new THREE.TubeGeometry(sash, 120, 0.05, 10, true); himG.scale(1, 1, 1);
  const himation = part(rig, B, "himation", mesh(himG, purple));
  const drape = part(rig, B, "drape", mesh(rbox(0.16, 0.62, 0.035, 0.015), purple)); drape.position.set(-0.2, 0.15, -0.1); drape.rotation.set(0.05, 0.3, 0.06);
  const trim = part(rig, B, "trim", mesh(new THREE.TubeGeometry(sash, 120, 0.054, 6, true), new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.3, transparent: true, opacity: 0.0 }))); trim.visible = false;
  // shoulders, neck, necklace
  for (const s of [-1, 1]) { const sh = part(rig, B, `sleeve.${s}`, mesh(sphere(0.07, 20, 14), chitonM)); sh.position.set(0.17 * s, 0.45, 0); sh.scale.set(1, 0.8, 0.9); const pin = part(rig, B, `pin.${s}`, mesh(sphere(0.018, 10, 8), gold)); pin.position.set(0.15 * s, 0.5, 0.05); }
  const neck = part(rig, B, "neck", mesh(cyl(0.045, 0.055, 0.16, 16), skin)); neck.position.y = 0.56;
  const chest = part(rig, B, "chest", mesh(sphere(0.12, 24, 16), skin)); chest.position.set(0, 0.47, 0.03); chest.scale.set(1.1, 0.42, 0.6);
  const neckl = part(rig, B, "necklace", mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 40), gold)); neckl.position.set(0, 0.52, 0.02); neckl.rotation.x = Math.PI / 2 - 0.35;
  for (let i = 0; i < 5; i++) { const b = part(rig, B, `bead.${i}`, mesh(sphere(0.012, 8, 6), glossy(i % 2 ? "#2e7dd1" : "#c43c3c", 0.1))); const a = -0.6 + i * 0.3; b.position.set(Math.sin(a) * 0.08, 0.5 - Math.cos(a) * 0.012, 0.03 + Math.cos(a) * 0.07); }
  // arms: bare, with gold armlets and bracelets
  for (const s of [-1, 1]) {
    const L = limb(rig, `arms.${s < 0 ? "left" : "right"}`, { parent: B, at: [0.19 * s, 0.43, 0], lengths: [0.27, 0.25], radius: [0.038, 0.032], rest: [0.06 * s, -0.5, 0.04], pole: [0.2 * s, 0, -1], material: skin, jointMaterial: skin, segments: 14,
      end: () => { const g = new THREE.Group(); const palm = mesh(sphere(0.04, 16, 12), skin); palm.scale.set(0.8, 1.25, 0.55); palm.position.y = 0.045; g.add(palm); const th = mesh(new THREE.CapsuleGeometry(0.012, 0.03, 4, 8), skin); th.position.set(0.028 * s, 0.035, 0.01); th.rotation.z = -0.6 * s; g.add(th); const br = mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 24), gold); br.rotation.x = Math.PI / 2; br.position.y = -0.02; g.add(br); return g; } });
    const band = mesh(new THREE.TorusGeometry(0.042, 0.009, 8, 24), gold); band.rotation.x = Math.PI / 2; band.position.y = 0.06; L.upper.add(band);
  }
  // the head: a gentle oval face, kohl-lined eyes, the melon coiffure with a bun, the diadem
  const h = head(rig, "head", { parent: B, at: [0, 0.6, 0], max: [0.9, 0.45] });
  const headG = new THREE.Group(); headG.position.y = 0.1; h.pivot.add(headG);
  const R = 0.15;
  const face = part(rig, headG, "face", mesh(sphere(R, 48, 36), skin)); face.scale.set(0.9, 1.08, 0.95);
  const jaw = part(rig, headG, "jaw", mesh(sphere(R * 0.72, 32, 24), skin)); jaw.position.set(0, -0.055, 0.025); jaw.scale.set(0.9, 0.85, 0.9);
  const nose = part(rig, headG, "nose", mesh(new THREE.CapsuleGeometry(0.013, 0.014, 4, 8), skin)); nose.position.set(0, -0.022, R * 0.93); nose.rotation.x = 0.7;
  const eyeW = glossy("#fbf7f0", 0.2), iris = glossy("#3d2414", 0.1), shine = emissiveGlow("#ffffff", 1.2);
  const lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(0.05 * s, 0.016, R * 0.9); eg.rotation.y = 0.3 * s; headG.add(eg);
    const ew = part(rig, eg, `eye.${s}`, mesh(sphere(0.03, 24, 16), eyeW)); ew.scale.set(1, 0.8, 0.5);
    const ir = part(rig, eg, `iris.${s}`, mesh(sphere(0.019, 16, 12), iris)); ir.position.z = 0.01; ir.scale.set(1, 1, 0.5);
    const hl = mesh(sphere(0.005, 8, 6), shine); hl.position.set(0.007, 0.008, 0.02); eg.add(hl);
    const kohl = part(rig, eg, `kohl.${s}`, mesh(new THREE.TorusGeometry(0.031, 0.005, 6, 24, Math.PI), dark)); kohl.position.set(0, 0.002, 0.007); kohl.scale.set(1, 0.8, 1);
    const wing = part(rig, eg, `wing.${s}`, mesh(new THREE.CapsuleGeometry(0.0035, 0.02, 3, 6), dark)); wing.position.set(0.034 * s, 0.006, 0.0); wing.rotation.z = (Math.PI / 2 - 0.35) * s;
    const lid = part(rig, eg, `lid.${s}`, mesh(new THREE.SphereGeometry(0.0315, 20, 10, 0, TAU, 0, Math.PI / 2), skin)); lid.scale.set(1, 0.05, 0.55); lid.position.z = 0.002; lids.push(lid);
    const brow = part(rig, headG, `brow.${s}`, mesh(new THREE.CapsuleGeometry(0.0055, 0.04, 3, 6), dark)); brow.position.set(0.052 * s, 0.066, R * 0.9); brow.rotation.set(0, 0.3 * s, (Math.PI / 2 - 0.14) * s);
    const ear = part(rig, headG, `earring.${s}`, mesh(sphere(0.014, 10, 8), gold)); ear.position.set(R * 0.86 * s, -0.045, 0.0);
    const drop = part(rig, headG, `drop.${s}`, mesh(sphere(0.009, 8, 6), glossy("#f6f2e8", 0.1))); drop.position.set(R * 0.86 * s, -0.068, 0.0);
    const blush = mesh(sphere(0.024, 12, 8), halo("#e88a7a", 0.18)); blush.position.set(0.072 * s, -0.028, R * 0.8); blush.scale.set(1, 0.7, 0.3); headG.add(blush);
  }
  const lips = part(rig, headG, "lips", mesh(new THREE.CapsuleGeometry(0.009, 0.026, 4, 10), glossy("#b25a62", 0.35))); lips.position.set(0, -0.062, R * 0.88); lips.rotation.z = Math.PI / 2; lips.scale.set(1, 1, 0.7);
  const smile = part(rig, headG, "smile", mesh(new THREE.TorusGeometry(0.022, 0.0035, 6, 20, Math.PI), dark)); smile.position.set(0, -0.052, R * 0.9); smile.rotation.z = Math.PI;
  // the melon coiffure: ridged sections swept back from the brow into a bun, with the diadem's band
  const hairG = new THREE.SphereGeometry(R * 1.07, 48, 32, 0, TAU, 0, Math.PI * 0.62);
  { const p = hairG.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + 0.045 * Math.abs(Math.sin(a * 5)) * Math.min(1, Math.max(0, (R * 1.07 - y) / (R * 0.5))); p.setXYZ(i, x * k, y, z * k); } hairG.computeVertexNormals(); }
  const hairM = part(rig, headG, "hair", mesh(hairG, hair)); hairM.rotation.x = -1.0; hairM.position.set(0, 0.01, -0.006); hairM.scale.set(0.93, 1.06, 1);
  const bun = part(rig, headG, "bun", mesh(sphere(0.07, 28, 20), hair)); bun.position.set(0, 0.03, -R * 1.02); bun.scale.set(1, 0.85, 0.8);
  for (let i = 0; i < 5; i++) { const ring = part(rig, headG, `bunring.${i}`, mesh(new THREE.TorusGeometry(0.06 - i * 0.008, 0.008, 6, 24), hair)); ring.position.set(0, 0.03, -R * 1.02 - 0.03 - i * 0.008); ring.scale.set(1, 0.85, 1); }
  const band = part(rig, headG, "diadem", mesh(new THREE.TorusGeometry(R * 1.04, 0.008, 8, 64), satin("#fbf6ea", 0.4))); band.rotation.x = Math.PI / 2 - 0.42; band.position.set(0, 0.045, -0.01); band.scale.set(0.93, 1.02, 1);
  const bandG = part(rig, headG, "diademGold", mesh(new THREE.TorusGeometry(R * 1.045, 0.006, 6, 64), gold)); bandG.rotation.copy(band.rotation); bandG.position.copy(band.position); bandG.position.y += 0.01; bandG.scale.copy(band.scale);
  const ribbons: THREE.Mesh[] = [];
  for (const s of [-1, 1]) { const rb = part(rig, headG, `ribbon.${s}`, mesh(rbox(0.024, 0.2, 0.006, 0.003), satin("#fbf6ea", 0.4))); rb.geometry.translate(0, -0.1, 0); rb.position.set(0.02 * s, 0.0, -R * 1.0); rb.rotation.set(0.25, 0, 0.12 * s); ribbons.push(rb); }
  return { rig, headG, smile, lidL: lids[0], lidR: lids[1], ribbons, himation, skirt };
};

// ---------------------------------------------------------------- the lunar module
export type Lander = { root: THREE.Group; flame: THREE.Mesh; legs: THREE.Group };
export const makeLander = (r: () => number): Lander => {
  const root = new THREE.Group(), foil = new THREE.MeshPhysicalMaterial({ color: "#e0a73a", metalness: 1, roughness: 0.28, clearcoat: 0.6, flatShading: true }), foilDark = new THREE.MeshPhysicalMaterial({ color: "#8a5a20", metalness: 1, roughness: 0.35, flatShading: true });
  const silver = new THREE.MeshPhysicalMaterial({ color: "#c9ccd2", metalness: 0.65, roughness: 0.35, clearcoat: 0.6, flatShading: true }), grey = satin("#5f646e", 0.6), black = glossy("#15181f", 0.2), strut = metal("#d8c27a", 0.3);
  // descent stage: an octagonal box wrapped in crinkled gold foil
  const dg = new THREE.CylinderGeometry(0.62, 0.62, 0.5, 8, 6); { const p = dg.getAttribute("position"); for (let i = 0; i < p.count; i++) { const k = 1 + (r() - 0.5) * 0.03; p.setXYZ(i, p.getX(i) * k, p.getY(i) + (r() - 0.5) * 0.012, p.getZ(i) * k); } dg.rotateY(Math.PI / 8); dg.computeVertexNormals(); }
  const descent = mesh(dg, foil); descent.position.y = 0.95; root.add(descent);
  for (let i = 0; i < 4; i++) { const pnl = mesh(rbox(0.36, 0.3, 0.02, 0.01), i % 2 ? foilDark : black); const a = i * Math.PI / 2; pnl.position.set(Math.sin(a) * 0.585, 0.95, Math.cos(a) * 0.585); pnl.rotation.y = a; root.add(pnl); }
  const bell = mesh(new THREE.CylinderGeometry(0.12, 0.24, 0.3, 24, 1, true), metal("#7d7f86", 0.4)); bell.material.side = THREE.DoubleSide; bell.position.y = 0.58; root.add(bell);
  const flame = mesh(new THREE.ConeGeometry(0.22, 0.9, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#bfe8ff", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); flame.rotation.x = Math.PI; flame.position.y = 0.0; root.add(flame);
  // four legs: primary struts, two secondaries each, round footpads, the ladder on the front leg
  const legs = new THREE.Group(); root.add(legs);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const top = d.clone().multiplyScalar(0.58).setY(1.05), foot = d.clone().multiplyScalar(1.22).setY(0.07), knee = d.clone().multiplyScalar(0.95).setY(0.5);
    legs.add(rod(top, foot, 0.035, strut, 12));
    const side = new THREE.Vector3(-d.z, 0, d.x);
    for (const s of [-1, 1]) legs.add(rod(d.clone().multiplyScalar(0.55).add(side.clone().multiplyScalar(0.28 * s)).setY(0.75), knee, 0.018, strut, 8));
    legs.add(rod(d.clone().multiplyScalar(0.6).setY(0.72), knee, 0.02, strut, 8));
    const pad = mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.06, 24), strut); pad.position.copy(foot).setY(0.035); legs.add(pad);
    if (i === 0) for (let k = 0; k < 7; k++) { const t = 0.15 + k * 0.1, p = top.clone().lerp(foot, t); const rung = rod(p.clone().add(side.clone().multiplyScalar(-0.09)), p.clone().add(side.clone().multiplyScalar(0.09)), 0.008, strut, 6); rung.position.add(d.clone().multiplyScalar(0.03)); legs.add(rung); }
  }
  // ascent stage: a faceted cabin (top view a stretched hexagon), its front face carries two triangular windows and the square hatch
  const hex = new THREE.Shape([[-0.5, -0.3], [-0.2, -0.45], [0.2, -0.45], [0.5, -0.3], [0.48, 0.25], [0.3, 0.42], [-0.3, 0.42], [-0.48, 0.25]].map(([x, y]) => new THREE.Vector2(x, y)));
  const ag = new THREE.ExtrudeGeometry(hex, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); ag.rotateX(-Math.PI / 2); ag.translate(0, 1.22, 0); ag.computeVertexNormals();
  const asc = mesh(ag, silver); asc.position.z = 0.03; asc.scale.z = -1; root.add(asc);
  const upper = mesh(rbox(0.7, 0.3, 0.55, 0.06), silver); upper.position.set(0, 1.86, -0.05); root.add(upper);
  for (const s of [-1, 1]) { const win = mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.2 * s, 0), new THREE.Vector2(0.03 * s, 0.17)])), black); win.position.set(0.05 * s, 1.58, 0.49); win.rotation.y = 0.32 * s; root.add(win); }
  const hatch = mesh(rbox(0.26, 0.26, 0.04, 0.02), grey); hatch.position.set(0, 1.37, 0.48); root.add(hatch);
  const porch = mesh(rbox(0.4, 0.03, 0.2, 0.01), strut); porch.position.set(0, 1.21, 0.6); root.add(porch);
  const tunnel = mesh(cyl(0.16, 0.18, 0.16, 24), grey); tunnel.position.set(0, 2.08, -0.05); root.add(tunnel);
  const radar = new THREE.Group(); radar.position.set(0.0, 1.9, 0.42); root.add(radar);
  radar.add(mesh(new THREE.SphereGeometry(0.11, 20, 10, 0, TAU, 0, Math.PI / 2.4), metal("#eaeaea", 0.3))); radar.rotation.x = Math.PI / 2 - 0.3;
  const sband = new THREE.Group(); sband.position.set(-0.45, 2.1, -0.1); root.add(sband);
  sband.add(rod(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(0, 0.05, 0), 0.012, strut));
  const dish = mesh(new THREE.SphereGeometry(0.12, 20, 8, 0, TAU, 0, Math.PI / 3), new THREE.MeshPhysicalMaterial({ color: "#f2f2f2", roughness: 0.4, side: THREE.DoubleSide })); dish.rotation.x = -0.8; dish.position.y = 0.1; sband.add(dish);
  for (const [x, z] of [[0.55, 0.4], [-0.55, 0.4], [0.55, -0.45], [-0.55, -0.45]]) {
    const q = new THREE.Group(); q.position.set(x, 1.65, z); root.add(q); q.add(mesh(rbox(0.1, 0.1, 0.1, 0.02), grey));
    for (const [dx, dy, dz] of [[1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, Math.sign(z)]]) { const n = mesh(new THREE.ConeGeometry(0.025, 0.07, 10, 1, true), metal("#9a9da4", 0.3)); n.position.set(dx * 0.08 * Math.sign(x), dy * 0.08, dz * 0.08); n.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-dx * Math.sign(x), -dy, -dz).normalize()); q.add(n); }
  }
  for (const s of [-1, 1]) root.add(rod(new THREE.Vector3(0.25 * s, 2.0, -0.25), new THREE.Vector3(0.38 * s, 2.35, -0.3), 0.006, strut, 6));
  shadowAll(root); flame.castShadow = false;
  return { root, flame, legs };
};

// ---------------------------------------------------------------- the diadem icon, the cradle, a column
const makeDiadem = () => {
  const g = new THREE.Group(), gold = metal(GOLD, 0.2);
  const band = mesh(new THREE.TorusGeometry(0.42, 0.06, 16, 80), gold); band.scale.set(1, 1, 0.55); band.rotation.x = Math.PI / 2 - 0.2; g.add(band);
  const fillet = mesh(new THREE.TorusGeometry(0.42, 0.035, 10, 80), satin("#fbf6ea", 0.4)); fillet.rotation.copy(band.rotation); fillet.position.y = 0.05; g.add(fillet);
  const gem = mesh(new THREE.OctahedronGeometry(0.1, 0), new THREE.MeshPhysicalMaterial({ color: "#2f6fe0", roughness: 0.05, transmission: 0.3, clearcoat: 1, emissive: new THREE.Color("#1a3a90"), emissiveIntensity: 0.5 })); gem.position.set(0, 0.08, 0.42); gem.scale.set(0.8, 1.1, 0.5); g.add(gem);
  for (const s of [-1, 1]) { const rb = mesh(rbox(0.09, 0.55, 0.02, 0.01), satin("#fbf6ea", 0.4)); rb.geometry.translate(0, -0.27, 0); rb.position.set(0.06 * s, 0.0, -0.4); rb.rotation.set(0.35, 0, 0.25 * s); g.add(rb); }
  g.add(mesh(sphere(0.75, 24, 16), halo("#ffd36b", 0.08)));
  shadowAll(g); return g;
};
const makeCradle = () => {
  const g = new THREE.Group(), gold = metal(GOLD, 0.22);
  const shellG = new THREE.SphereGeometry(0.5, 48, 24, 0, TAU, Math.PI / 2, Math.PI / 2); shellG.scale(1.3, 0.55, 0.7);
  const shell = mesh(shellG, new THREE.MeshPhysicalMaterial({ color: "#f0b94a", metalness: 0.9, roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide })); shell.position.y = 0.55; g.add(shell);
  const rim = mesh(new THREE.TorusGeometry(0.5, 0.03, 10, 64), gold); rim.rotation.x = Math.PI / 2; rim.scale.set(1.3, 0.7, 1); rim.position.y = 0.55; g.add(rim);
  const blanket = mesh(sphere(0.44, 40, 20), satin("#2a5bb8", 0.6)); blanket.scale.set(1.2, 0.22, 0.62); blanket.position.y = 0.55; g.add(blanket);
  const pillow = mesh(sphere(0.16, 20, 12), satin("#fbf6ea", 0.6)); pillow.scale.set(1, 0.5, 1.2); pillow.position.set(-0.42, 0.6, 0); g.add(pillow);
  for (const s of [-1, 1]) { const rock = mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 40, Math.PI), gold); rock.position.set(0.45 * s, 0.32, 0); rock.rotation.set(0, Math.PI / 2, Math.PI); rock.scale.set(1, 0.65, 1); g.add(rock); }
  const sun = mesh(new THREE.CircleGeometry(0.12, 32), emissiveGlow("#ffd36b", 1.3)); sun.position.set(0.66, 0.75, 0); sun.rotation.y = Math.PI / 2; g.add(sun);
  for (const s of [-1, 1]) { const wing = mesh(rbox(0.04, 0.08, 0.32, 0.01), gold); wing.position.set(0.66, 0.75, 0.2 * s); wing.rotation.x = 0.4 * s; g.add(wing); }
  { const gl = mesh(sphere(0.9, 24, 16), halo("#ffe0a0", 0.08)); gl.position.set(0, 0.6, 0); g.add(gl); }
  shadowAll(g); return g;
};
const makeColumn = (h = 4) => {
  const g = new THREE.Group(), stone = glossy("#f2ead8", 0.45), gold = metal(GOLD, 0.25), teal = glossy("#1f8f8a", 0.35);
  const shaftG = new THREE.CylinderGeometry(0.26, 0.3, h * 0.78, 32, 8); { const p = shaftG.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - 0.04 * Math.max(0, Math.cos(a * 16)); p.setX(i, x * k); p.setZ(i, z * k); } shaftG.computeVertexNormals(); }
  const shaft = mesh(shaftG, stone); shaft.position.y = 0.2 + h * 0.39; g.add(shaft);
  const base = mesh(cyl(0.42, 0.45, 0.2, 32), stone); base.position.y = 0.1; g.add(base);
  const torus = mesh(new THREE.TorusGeometry(0.33, 0.06, 10, 40), stone); torus.rotation.x = Math.PI / 2; torus.position.y = 0.22; g.add(torus);
  // a flared floral (papyrus-bell) capital painted in gold and teal bands, an abacus on top
  const cp: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12; cp.push(new THREE.Vector2(0.27 + 0.32 * Math.pow(t, 1.6), t * h * 0.16)); }
  const cap = mesh(new THREE.LatheGeometry(cp, 32), gold); cap.position.y = 0.2 + h * 0.78; g.add(cap);
  for (let k = 0; k < 3; k++) { const b = mesh(new THREE.TorusGeometry(0.29 + k * 0.03, 0.02, 6, 32), k % 2 ? gold : teal); b.rotation.x = Math.PI / 2; b.position.y = 0.2 + h * 0.78 - 0.05 - k * 0.07; g.add(b); }
  const abacus = mesh(rbox(0.75, 0.12, 0.75, 0.02), stone); abacus.position.y = 0.2 + h * 0.94 + 0.06; g.add(abacus);
  shadowAll(g); return g;
};

// ---------------------------------------------------------------- the time corridor's silhouettes, the Saturn V
const silhouetteMat = () => new THREE.MeshStandardMaterial({ color: "#1c2150", roughness: 0.6, emissive: new THREE.Color("#0b0f2e") });
const makeShip = () => {
  const g = new THREE.Group(), m = silhouetteMat();
  const hull = new THREE.Shape([[-1.4, 0.3], [1.5, 0.3], [1.1, -0.3], [-1.1, -0.3]].map(([x, y]) => new THREE.Vector2(x, y)));
  const hg = new THREE.ExtrudeGeometry(hull, { depth: 0.4, bevelEnabled: false }); hg.translate(0, 0, -0.2); g.add(mesh(hg, m));
  for (const [x, hh] of [[-0.7, 1.8], [0.1, 2.3], [0.85, 1.6]]) { const mast = mesh(cyl(0.035, 0.04, hh, 8), m); mast.position.set(x, 0.3 + hh / 2, 0); g.add(mast);
    for (let k = 0; k < 3; k++) { const sw = (0.9 - k * 0.2) * (hh / 2), sail = mesh(new THREE.PlaneGeometry(sw, hh * 0.24, 6, 2), new THREE.MeshStandardMaterial({ color: "#2a3070", roughness: 0.7, side: THREE.DoubleSide, emissive: new THREE.Color("#141a48") })); const p = sail.geometry.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setZ(i, 0.08 * (1 - (p.getX(i) / (sw / 2)) ** 2)); sail.geometry.computeVertexNormals(); sail.position.set(x, 0.55 + hh * (0.22 + k * 0.27), 0.05); g.add(sail); } }
  return g;
};
const makeLocomotive = () => {
  const g = new THREE.Group(), m = silhouetteMat();
  const boiler = mesh(cyl(0.32, 0.32, 1.6, 24), m); boiler.rotation.z = Math.PI / 2; boiler.position.set(0.1, 0.75, 0); g.add(boiler);
  const cab = mesh(rbox(0.6, 0.8, 0.7, 0.04), m); cab.position.set(-0.95, 0.9, 0); g.add(cab);
  const roof = mesh(rbox(0.75, 0.06, 0.8, 0.02), m); roof.position.set(-0.95, 1.33, 0); g.add(roof);
  const stack = mesh(cyl(0.12, 0.08, 0.45, 16), m); stack.position.set(0.7, 1.25, 0); g.add(stack);
  const dome = mesh(sphere(0.14, 16, 10), m); dome.position.set(0.15, 1.08, 0); g.add(dome);
  const cow = mesh(new THREE.ConeGeometry(0.35, 0.35, 4), m); cow.rotation.set(0, Math.PI / 4, -Math.PI / 2); cow.position.set(1.05, 0.3, 0); cow.scale.set(1, 1, 0.6); g.add(cow);
  for (const [x, r0] of [[-0.95, 0.32], [-0.25, 0.3], [0.35, 0.3], [0.8, 0.18]]) for (const s of [-1, 1]) { const w = mesh(cyl(r0, r0, 0.06, 24), m); w.rotation.x = Math.PI / 2; w.position.set(x, r0, 0.3 * s); g.add(w); }
  return g;
};
const makeBiplane = () => {
  const g = new THREE.Group(), m = silhouetteMat();
  const body = mesh(new THREE.CapsuleGeometry(0.16, 1.4, 6, 12), m); body.rotation.z = Math.PI / 2; g.add(body);
  for (const y of [-0.12, 0.38]) { const wg = mesh(rbox(0.42, 0.04, 2.6, 0.02), m); wg.position.set(0.25, y, 0); g.add(wg); }
  for (const z of [-0.9, 0.9]) for (const x of [0.12, 0.38]) g.add(rod(new THREE.Vector3(x, -0.12, z), new THREE.Vector3(x, 0.38, z), 0.015, m, 6));
  const tail = mesh(rbox(0.3, 0.03, 0.8, 0.01), m); tail.position.set(-0.75, 0.05, 0); g.add(tail);
  const fin = mesh(rbox(0.25, 0.3, 0.03, 0.01), m); fin.position.set(-0.78, 0.2, 0); g.add(fin);
  const prop = mesh(rbox(0.03, 0.8, 0.08, 0.01), m); prop.position.set(0.88, 0, 0); g.add(prop);
  return g;
};
const makeSaturn = () => {
  const g = new THREE.Group(), white = glossy("#f3f3ef", 0.35), black = glossy("#1a1a1e", 0.3), red = satin("#b8352a", 0.6);
  const seg = (y: number, h: number, r0: number, r1 = r0, m: THREE.Material = white) => { const s = mesh(cyl(r1, r0, h, 40), m); s.position.y = y + h / 2; g.add(s); return s; };
  seg(0, 2.6, 0.5); seg(2.6, 0.25, 0.5, 0.5, black);
  for (let i = 0; i < 4; i++) { const p = mesh(new THREE.CylinderGeometry(0.502, 0.502, 0.9, 40, 1, true, (i * Math.PI) / 2, Math.PI / 4), black); p.position.y = 0.4 + 0.45; g.add(p); }
  seg(2.85, 1.9, 0.5); seg(4.75, 0.15, 0.5, 0.5, black); seg(4.9, 0.4, 0.5, 0.33); seg(5.3, 1.2, 0.33); seg(6.5, 0.12, 0.33, 0.33, black); seg(6.62, 0.45, 0.33);
  const cm = mesh(new THREE.ConeGeometry(0.33, 0.5, 32), white); cm.position.y = 7.32; g.add(cm);
  g.add(rod(new THREE.Vector3(0, 7.5, 0), new THREE.Vector3(0, 8.3, 0), 0.03, red, 6));
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, fin = mesh(rbox(0.04, 0.5, 0.3, 0.01), black); fin.position.set(Math.sin(a) * 0.55, 0.25, Math.cos(a) * 0.55); fin.rotation.y = a; g.add(fin); }
  // the launch umbilical tower: a red lattice with swing arms
  const tower = new THREE.Group(); tower.position.set(-1.25, 0, 0); g.add(tower);
  for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) tower.add(rod(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, 8.8, z), 0.03, red, 6));
  for (let k = 0; k < 14; k++) { const y = k * 0.62; tower.add(rod(new THREE.Vector3(-0.3, y, 0.3), new THREE.Vector3(0.3, y + 0.62, 0.3), 0.015, red, 4)); tower.add(rod(new THREE.Vector3(-0.3, y, -0.3), new THREE.Vector3(-0.3, y + 0.62, 0.3), 0.015, red, 4)); tower.add(rod(new THREE.Vector3(-0.3, y, 0.3), new THREE.Vector3(0.3, y, 0.3), 0.015, red, 4)); }
  for (const y of [2.5, 4.8, 6.6, 7.2]) tower.add(rod(new THREE.Vector3(0.3, y, 0), new THREE.Vector3(0.78, y, 0), 0.04, red, 6));
  const crane = rod(new THREE.Vector3(0, 8.8, 0), new THREE.Vector3(0.6, 9.2, 0), 0.03, red, 6); tower.add(crane);
  const pad = mesh(rbox(3.4, 0.3, 2.4, 0.04), satin("#8f8f94", 0.8)); pad.position.set(-0.4, -0.15, 0); g.add(pad);
  shadowAll(g); return g;
};

// ---------------------------------------------------------------- the glowing question mark
const makeQuestion = () => {
  const g = new THREE.Group(), m = emissiveGlow("#ffe680", 1.6), hm = halo("#ffd84a", 0.28);
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = Math.PI * 1.05 - t * Math.PI * 1.55; pts.push(t < 0.78 ? new THREE.Vector3(Math.cos(a) * 0.32, 0.55 + Math.sin(a) * 0.32, 0) : new THREE.Vector3(0.0, 0.28 - (t - 0.78) * 0.9, 0)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  g.add(mesh(new THREE.TubeGeometry(curve, 80, 0.07, 14, false), m), mesh(new THREE.TubeGeometry(curve, 80, 0.16, 10, false), hm));
  const dot = mesh(sphere(0.085, 20, 14), m); dot.position.y = -0.12; g.add(dot); const dh = mesh(sphere(0.18, 16, 12), hm); dh.position.y = -0.12; g.add(dh);
  return g;
};

// ---------------------------------------------------------------- sets
export type Desert = { root: THREE.Group; others: THREE.Group; nileGroup: THREE.Group; nile: THREE.Mesh; nileMat: THREE.MeshStandardMaterial; palms: THREE.Group; ledge: THREE.Group };
const makePalm = (r: () => number, h = 2.4) => {
  const g = new THREE.Group(), trunkM = satin("#8a6a44", 0.8), leaf = satin("#3f8f45", 0.7);
  const bend = (r() - 0.5) * 0.4, pts = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(Math.sin(i / 7 * 1.2) * bend, (i / 7) * h, 0));
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.07, 10, false), trunkM));
  const top = pts[7];
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + r(); const fr = new THREE.CatmullRomCurve3([top, top.clone().add(new THREE.Vector3(Math.cos(a) * 0.5, 0.25, Math.sin(a) * 0.5)), top.clone().add(new THREE.Vector3(Math.cos(a) * 1.0, -0.15, Math.sin(a) * 1.0))]);
    const fg = new THREE.TubeGeometry(fr, 12, 0.07, 4, false); fg.scale(1, 0.35, 1); fg.translate(0, top.y * 0.65, 0); g.add(mesh(fg, leaf)); }
  shadowAll(g); return g;
};
const buildDesert = (r: () => number): Desert => {
  const root = new THREE.Group(), n = noise3(31);
  const ground = field(220, 220, 180, (x, z) => { const d = Math.hypot(x, z + 10); return d < 34 ? 0 : (n(x * 0.05, 0, z * 0.05, 4) - 0.45) * 3 * Math.min(1, (d - 34) / 14); },
    (x, z, y, c) => c.setRGB(0.88 + y * 0.03 + (n(x * 0.3, 1, z * 0.3, 3) - 0.5) * 0.06, 0.74 + y * 0.03, 0.52 + y * 0.02));
  root.add(ground);
  // the other two pyramids of Giza (built after Khufu's): only seen in the later shots
  const others = new THREE.Group(); root.add(others);
  for (const [x, z, s] of [[-17, -30, 9.3], [-31, -45, 4.5]]) { const p = makePyramid(r, 14); p.root.position.set(x, 0, z); p.root.scale.setScalar(s); others.add(p.root); p.set(1, 1); p.casingMat.clippingPlanes = []; }
  // the Nile valley: a strip that floods (blue), grows (green) and ripens (gold) with the seasons
  const nileMat = new THREE.MeshStandardMaterial({ color: "#5aa0c8", roughness: 0.6 });
  const nile = mesh(new THREE.PlaneGeometry(220, 6), nileMat); nile.rotation.x = -Math.PI / 2; nile.position.set(0, 0.03, 4); root.add(nile);
  const palms = new THREE.Group(); root.add(palms);
  for (let i = 0; i < 40; i++) { const p = makePalm(r, 2 + r() * 1.2); p.position.set(-60 + i * 3.1 + r() * 2, 0, (i % 2 ? 0 : 8.2) + r() * 0.8); palms.add(p); }
  const ledge = new THREE.Group(); root.add(ledge);
  const rockM = matte("#c49a68", 0.95);
  for (let i = 0; i < 6; i++) { const g = new THREE.IcosahedronGeometry(0.6 + r() * 0.5, 2); const p = g.getAttribute("position"); for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) * 0.55); g.computeVertexNormals(); const m = mesh(g, rockM); m.position.set((i - 2.5) * 0.7 + r() * 0.2, 0.15, r() * 0.6); ledge.add(m); }
  const top = mesh(rbox(2.6, 0.5, 1.6, 0.2), rockM); top.position.y = 0.25; ledge.add(top);
  shadowAll(ledge);
  const nileGroup = new THREE.Group(); root.add(nileGroup); nileGroup.add(nile, palms);
  return { root, others, nileGroup, nile, nileMat, palms, ledge };
};
export type Site = { root: THREE.Group; ramp: THREE.Mesh; haulers: Worker[]; pourer: Worker; sledge: THREE.Group; blocks: THREE.Group };
const buildSite = (r: () => number): Site => {
  const root = new THREE.Group(), stone = matte("#d6bd8a", 0.92), wood = satin("#8a5a32", 0.8), mud = matte("#a9825a", 0.95);
  const ramp = mesh(rbox(1.2, 0.2, 8, 0.04), mud); root.add(ramp);
  const blocks = new THREE.Group(); root.add(blocks);
  for (let i = 0; i < 16; i++) { const b = mesh(rbox(0.5 + r() * 0.2, 0.35, 0.4 + r() * 0.2, 0.03), stone); b.position.set((r() - 0.5) * 7, 0.18 + (i % 3 === 0 ? 0.35 : 0), (r() - 0.5) * 3); b.rotation.y = r() * 0.4; blocks.add(b); }
  const sledge = new THREE.Group(); root.add(sledge);
  for (const s of [-1, 1]) { const run = mesh(rbox(0.12, 0.1, 1.2, 0.03), wood); run.position.set(0.25 * s, 0.05, 0); sledge.add(run); }
  const deck = mesh(rbox(0.7, 0.05, 1.0, 0.01), wood); deck.position.y = 0.12; sledge.add(deck);
  const block = mesh(rbox(0.6, 0.5, 0.8, 0.03), stone); block.position.y = 0.4; sledge.add(block);
  const haulers = Array.from({ length: 6 }, () => { const w = makeWorker(r); root.add(w.root); return w; });
  const pourer = makeWorker(r); root.add(pourer.root);
  const jar = mesh(sphere(0.12, 16, 12), satin("#b5653a", 0.8)); jar.scale.set(1, 1.2, 1); jar.position.set(0, 0.62, 0.2); pourer.armR.add(jar); jar.position.set(0, -0.62, 0.05);
  shadowAll(root);
  return { root, ramp, haulers, pourer, sledge, blocks };
};
export type Alex = { root: THREE.Group; curtains: THREE.Mesh[]; sea: THREE.Mesh; light: THREE.Mesh };
const buildAlex = (r: () => number): Alex => {
  const root = new THREE.Group();
  const floor = field(40, 40, 40, () => 0, (x, z, _y, c) => { const k = (Math.floor(x / 1.2) + Math.floor(z / 1.2)) & 1; c.set(k ? "#efe4cf" : "#d9c9ab"); }, { roughness: 0.25, metalness: 0.05 });
  root.add(floor);
  const steps = mesh(rbox(14, 0.2, 1.2, 0.04), glossy("#efe4cf", 0.4)); steps.position.set(0, -0.1, -6.2); root.add(steps);
  for (const [x, z] of [[-2.6, -2.2], [2.6, -2.2], [-2.6, -5.2], [2.6, -5.2], [-5.6, -3.7], [5.6, -3.7]]) { const c = makeColumn(4.2); c.position.set(x, 0, z); root.add(c); }
  const beam = mesh(rbox(12.5, 0.45, 0.8, 0.04), glossy("#f2ead8", 0.45)); beam.position.set(0, 4.35, -2.2); root.add(beam);
  const frieze = mesh(rbox(12.5, 0.12, 0.82, 0.02), metal(GOLD, 0.25)); frieze.position.set(0, 4.1, -2.2); root.add(frieze);
  const curtains: THREE.Mesh[] = [];
  for (const x of [-2.2, 2.2]) { const g = new THREE.PlaneGeometry(1.2, 3.8, 10, 20); const m = mesh(g, new THREE.MeshPhysicalMaterial({ color: "#f8f1e2", roughness: 0.8, transparent: true, opacity: 0.88, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color("#ffffff") })); m.position.set(x, 2.1, -2.05); m.userData.base = Float32Array.from(g.getAttribute("position").array as Float32Array); root.add(m); curtains.push(m); }
  // the harbour and the Pharos beyond the colonnade
  const sea = mesh(new THREE.PlaneGeometry(200, 80), new THREE.MeshStandardMaterial({ color: "#3b9fc9", roughness: 0.25, metalness: 0.1 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.6, -45); root.add(sea);
  const pharos = new THREE.Group(); pharos.position.set(7, -0.6, -34); root.add(pharos);
  const pw = glossy("#f1e8d6", 0.5);
  [[3.2, 4.5, 3.2], [2.2, 3.6, 2.2], [1.4, 2.4, 1.4]].reduce((y, [w0, h0], i) => { const t = mesh(i === 1 ? new THREE.CylinderGeometry(w0 / 2, w0 / 2, h0, 8) : i === 2 ? cyl(w0 / 2, w0 / 2, h0, 24) : rbox(w0, h0, w0, 0.05), pw); t.position.y = y + h0 / 2; pharos.add(t); return y + h0; }, 0.6);
  const light = mesh(sphere(0.45, 20, 14), emissiveGlow("#ffd36b", 1.6)); light.position.y = 0.6 + 4.5 + 3.6 + 2.4 + 0.5; pharos.add(light); light.add(mesh(sphere(1.4, 16, 12), halo("#ffcf5a", 0.25)));
  const land = mesh(rbox(10, 0.6, 4, 0.2), matte("#d9c49a")); land.position.set(7, -0.6, -34); root.add(land);
  for (const [x, z] of [[-4.4, -0.6], [4.4, -0.8]]) { const pot = mesh(cyl(0.35, 0.25, 0.6, 24), glossy("#b5653a", 0.5)); pot.position.set(x, 0.3, z); root.add(pot); const p = makePalm(r, 1.8); p.position.set(x, 0.55, z); p.scale.setScalar(0.8); root.add(p); }
  shadowAll(root); floor.receiveShadow = true;
  return { root, curtains, sea, light };
};
export type Corridor = { root: THREE.Group; rings: THREE.Mesh[]; streaks: THREE.InstancedMesh; ship: THREE.Group; loco: THREE.Group; plane: THREE.Group; saturn: THREE.Group; ground: THREE.Mesh };
const buildCorridor = (r: () => number): Corridor => {
  const root = new THREE.Group(), rings: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) { const t = i / 25, c = new THREE.Color("#ffc94a").lerp(new THREE.Color("#5fe0ff"), t); const ring = mesh(new THREE.TorusGeometry(2.6, 0.045, 10, 96), emissiveGlow(c, 1.6)); ring.position.z = -i * 2.2; root.add(ring); ring.add(mesh(new THREE.TorusGeometry(2.6, 0.18, 8, 64), halo(c, 0.2))); rings.push(ring); }
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.025, 1.6), new THREE.MeshBasicMaterial({ color: "#fff2c0", transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 80);
  streaks.userData.seeds = Array.from({ length: 80 }, () => [r() * TAU, 2.2 + r() * 0.3, r()]); root.add(streaks);
  const ship = makeShip(), loco = makeLocomotive(), plane = makeBiplane(); root.add(ship, loco, plane);
  ship.position.set(-3.8, -1.2, -9); ship.rotation.y = 0.5; loco.position.set(3.7, -1.3, -19); loco.rotation.y = -0.6; plane.position.set(-3.2, 1.6, -29); plane.rotation.set(0, 0.6, 0.1);
  const saturn = makeSaturn(); saturn.position.set(0.6, -2.2, -66); saturn.scale.setScalar(1.6); root.add(saturn);
  const ground = mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: "#3a3f58", roughness: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -2.2, -66); ground.receiveShadow = true; root.add(ground);
  return { root, rings, streaks, ship, loco, plane, saturn, ground };
};
export type Moon = { root: THREE.Group; ground: THREE.Mesh; cabin: THREE.Group; dust: THREE.InstancedMesh };
const buildMoon = (r: () => number): Moon => {
  const root = new THREE.Group(), n = noise3(69), craters = Array.from({ length: 46 }, () => ({ x: (r() - 0.5) * 50, z: -r() * 50 + 5, R: 0.5 + r() ** 2 * 4, d: 0.15 + r() * 0.3 }));
  craters.push({ x: -3.5, z: -4, R: 1.6, d: 0.3 }, { x: 4, z: -9, R: 2.6, d: 0.4 });
  const height = (x: number, z: number) => { let y = (n(x * 0.12, 0, z * 0.12, 4) - 0.5) * 0.8; for (const c of craters) { const d = Math.hypot(x - c.x, z - c.z) / c.R; if (d < 1) y -= c.d * c.R * 0.35 * (1 - d * d); else if (d < 1.5) y += c.d * c.R * 0.12 * Math.exp(-(((d - 1.05) / 0.18) ** 2)); } return y; };
  const ground = field(70, 70, 220, height, (x, z, y, c) => { const v = 0.52 + y * 0.12 + (n(x * 0.8, 3, z * 0.8, 3) - 0.5) * 0.12; c.setRGB(v, v * 0.985, v * 0.96); }, { roughness: 1 });
  ground.position.z = -18; root.add(ground);
  // the cabin: a dark wall with a round observation window, a padded rim, a little console
  const cabin = new THREE.Group(); root.add(cabin);
  const wallShape = new THREE.Shape([[-6, -4], [6, -4], [6, 6], [-6, 6]].map(([x, y]) => new THREE.Vector2(x, y))); const hole = new THREE.Path(); hole.absarc(0, 1.35, 1.05, 0, TAU, true); wallShape.holes.push(hole);
  const wall = mesh(new THREE.ExtrudeGeometry(wallShape, { depth: 0.25, bevelEnabled: false, curveSegments: 64 }), satin("#27325e", 0.7)); wall.position.z = -0.25; cabin.add(wall);
  const frame = mesh(new THREE.TorusGeometry(1.08, 0.1, 20, 96), metal("#b9c3d8", 0.25)); frame.position.set(0, 1.35, 0.02); cabin.add(frame);
  const glow = mesh(new THREE.TorusGeometry(1.0, 0.025, 10, 96), emissiveGlow("#62f4ff", 1.2)); glow.position.set(0, 1.35, 0.06); cabin.add(glow);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = mesh(sphere(0.03, 10, 8), metal("#dfe6f2", 0.2)); b.position.set(Math.cos(a) * 1.08, 1.35 + Math.sin(a) * 1.08, 0.13); cabin.add(b); }
  const glass = mesh(new THREE.CircleGeometry(1.03, 64), new THREE.MeshPhysicalMaterial({ color: "#bfe8ff", roughness: 0.02, transparent: true, opacity: 0.08, depthWrite: false })); glass.position.set(0, 1.35, -0.1); cabin.add(glass);
  const sill = mesh(rbox(2.6, 0.12, 0.6, 0.04), satin("#3a4680", 0.6)); sill.position.set(0, 0.0, 0.28); cabin.add(sill);
  const floor = mesh(new THREE.PlaneGeometry(12, 6), satin("#1c2448", 0.8)); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.06, 2.6); cabin.add(floor);
  for (let i = 0; i < 5; i++) { const l = mesh(sphere(0.035, 10, 8), emissiveGlow(["#62f4ff", "#ffd23f", "#ff7ab6", "#62f4ff", "#9dff7a"][i], 1.4)); l.position.set(1.6 + i * 0.12, 0.3, 0.05); cabin.add(l); }
  shadowAll(cabin); glass.castShadow = false;
  const dust = new THREE.InstancedMesh(sphere(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: "#b9b6ae", roughness: 1, transparent: true, opacity: 0.55, depthWrite: false }), 90);
  dust.userData.seeds = Array.from({ length: 90 }, () => [r() * TAU, r(), r()]); root.add(dust);
  return { root, ground, cabin, dust };
};
export type Timeline = { root: THREE.Group; gold: THREE.Mesh; blue: THREE.Mesh; roll: THREE.Mesh; pads: THREE.Mesh[] };
const ribbon = (color: string) => { const g = new THREE.PlaneGeometry(1, 0.32); g.rotateX(-Math.PI / 2); g.translate(0.5, 0, 0); const m = mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.3), toneMapped: false, fog: false }));
  const hg = new THREE.PlaneGeometry(1, 0.9); hg.rotateX(-Math.PI / 2); hg.translate(0.5, -0.005, 0); m.add(mesh(hg, halo(color, 0.3))); return m; };
const buildTimeline = (): Timeline => {
  const root = new THREE.Group(), gold = ribbon("#ffc23a"), blue = ribbon("#4fc8ff"); gold.position.y = 0.075; blue.position.y = 0.076; root.add(gold, blue);
  const roll = mesh(cyl(0.12, 0.12, 0.36, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color("#9fe6ff").multiplyScalar(1.2), toneMapped: false })); roll.rotation.x = Math.PI / 2; root.add(roll);
  const pads = [0, 1, 2].map(() => { const p = mesh(cyl(0.42, 0.48, 0.12, 40), glossy("#2a3a7a", 0.3)); const rim = mesh(new THREE.TorusGeometry(0.45, 0.02, 8, 64), emissiveGlow("#ffd23f", 1.2)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.06; p.add(rim); p.receiveShadow = true; root.add(p); return p; });
  return { root, gold, blue, roll, pads };
};

// ---------------------------------------------------------------- the world
export type Props = { all: THREE.Group; goldPyr: THREE.Group; lander: Lander; diadem: THREE.Group; question: THREE.Group; portal: Portal; pod: THREE.Group; cradle: THREE.Group; moonGlobe: THREE.Mesh; earth: THREE.Group; sparkles: THREE.Group };
export type Portal = { root: THREE.Group; mat: THREE.ShaderMaterial; set: (open: number, t: number) => void };
const makePortal = (): Portal => {
  const root = new THREE.Group();
  root.add(mesh(new THREE.TorusGeometry(1, 0.07, 20, 120), metal(GOLD, 0.2)), mesh(new THREE.TorusGeometry(1.03, 0.025, 12, 120), emissiveGlow("#ffe08a", 2)), mesh(new THREE.TorusGeometry(1, 0.24, 12, 96), halo("#ffcf5a", 0.3)));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float uT; uniform float uA; varying vec2 vUv;
      void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
        float sw = sin(a * 5.0 + r * 9.0 - uT * 2.4) * 0.5 + 0.5, sw2 = sin(a * 3.0 - r * 6.0 + uT * 1.7) * 0.5 + 0.5;
        vec3 c = mix(vec3(1.0, 0.62, 0.18), vec3(1.0, 0.86, 0.45), sw); c = mix(c, vec3(1.0, 1.0, 0.85), sw2 * 0.45); c += vec3(1.0) * pow(max(0.0, 1.0 - r), 3.0) * 0.7;
        float edge = smoothstep(1.0, 0.92, r); gl_FragColor = vec4(c, edge * uA * (0.6 + 0.25 * sw)); }`,
  });
  root.add(mesh(new THREE.CircleGeometry(0.98, 64), mat));
  const set = (open: number, t: number) => { root.scale.setScalar(Math.max(0.001, open)); mat.uniforms.uT.value = t; root.visible = open > 0.002; };
  return { root, mat, set };
};
const buildProps = (r: () => number, dot: THREE.Texture): Props => {
  const all = new THREE.Group();
  const goldPyr = goldPyramid(), lander = makeLander(r), diadem = makeDiadem(), question = makeQuestion(), portal = makePortal(), cradle = makeCradle();
  all.add(goldPyr, lander.root, diadem, question, portal.root, cradle);
  const pod = new THREE.Group(); all.add(pod);
  const collar = mesh(new THREE.TorusGeometry(0.62, 0.09, 20, 96), glossy("#17b8ab", 0.25)); collar.rotation.x = Math.PI / 2; pod.add(collar);
  const pbase = mesh(sphere(0.6, 48, 24), glossy("#e9eef7", 0.3)); pbase.scale.set(1, 0.32, 1); pbase.position.y = -0.06; pod.add(pbase);
  const jet = mesh(sphere(0.3, 24, 16), halo("#62f4ff", 0.5)); jet.scale.set(1.4, 0.4, 1.4); jet.position.y = -0.22; pod.add(jet);
  const moonGlobe = mesh(sphere(1, 96, 64), new THREE.MeshPhysicalMaterial({ map: moonTexture(), roughness: 0.9 })); all.add(moonGlobe); moonGlobe.add(mesh(sphere(1.08, 48, 32), atmosphere("#d8e4ff", 3, 0.8)));
  const earth = new THREE.Group(); all.add(earth); earth.add(mesh(sphere(1, 96, 64), new THREE.MeshPhysicalMaterial({ map: earthTexture(), roughness: 0.6, clearcoat: 0.4 })), mesh(sphere(1.07, 64, 40), atmosphere("#8fe6ff", 2.4, 1.6)));
  const sparkles = new THREE.Group(); all.add(sparkles);
  const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
  const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); }
  shadowAll(goldPyr); goldPyr.traverse((o) => { if ((o as THREE.Mesh).material && ((o as THREE.Mesh).material as THREE.Material).transparent) (o as THREE.Mesh).castShadow = false; });
  return { all, goldPyr, lander, diadem, question, portal, pod, cradle, moonGlobe, earth, sparkles };
};

export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  stars: THREE.Points; studio: THREE.Group; mike: Mike; cleo: Cleo; pyramid: Pyramid; desert: Desert; site: Site; alex: Alex; corridor: Corridor; moon: Moon; timeline: Timeline; sun: THREE.Mesh; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#1d2a5e"), 5, 26); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff3d6", 2.4); key.position.set(2, 9, 4); scene.add(key, key.target);
  softShadows(key, { size: 7, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#5ff2ff", 2.4); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ff9ad6", 1.3); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#9fe6ff", "#24406e", 1.0); scene.add(fill);
  const r = rand(69), dot = dotTexture();
  const studio = new THREE.Group(); scene.add(studio);
  const sfloor = mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: "#2a2f6e", roughness: 0.9 })); sfloor.rotation.x = -Math.PI / 2; sfloor.receiveShadow = true; studio.add(sfloor);
  const sstage = mesh(cyl(2.4, 2.5, 0.12, 64), glossy("#3a4aa0", 0.35)); sstage.receiveShadow = true; studio.add(sstage);
  const srim = mesh(new THREE.TorusGeometry(2.45, 0.03, 10, 128), emissiveGlow("#ffd23f", 1.2)); srim.rotation.x = Math.PI / 2; srim.position.y = 0.06; studio.add(srim);
  const NT = 1200, tp = new Float32Array(NT * 3); for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 60 + r() * 30; tp.set([Math.sin(b) * Math.cos(a) * d, Math.abs(Math.cos(b)) * d, Math.sin(b) * Math.sin(a) * d], i * 3); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.BufferAttribute(tp, 3));
  const stars = new THREE.Points(tg, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, map: dot, color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  const sun = mesh(sphere(3, 32, 20), emissiveGlow("#fff2c0", 1.6)); sun.add(mesh(sphere(8, 24, 16), halo("#ffd27a", 0.25))); scene.add(sun);
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const cleo = buildCleo(); scene.add(cleo.rig.root);
  const pyramid = makePyramid(r, 22); scene.add(pyramid.root);
  const desert = buildDesert(r); scene.add(desert.root);
  const site = buildSite(r); scene.add(site.root);
  const alex = buildAlex(r); scene.add(alex.root);
  const corridor = buildCorridor(r); scene.add(corridor.root);
  const moon = buildMoon(r); scene.add(moon.root);
  const timeline = buildTimeline(); scene.add(timeline.root);
  const props = buildProps(r, dot); scene.add(props.all);
  return { scene, key, rimA, rimB, fill, fog, stars, studio, mike, cleo, pyramid, desert, site, alex, corridor, moon, timeline, sun, props };
};

export type Name = "mike" | "cleo" | "studio" | "stars" | "sun" | "pyramid" | "desert" | "others" | "ledge" | "nile" | "site" | "alex" | "corridor" | "moon" | "cabin" | "dust" | "timeline"
  | "goldPyr" | "lander" | "diadem" | "question" | "portal" | "pod" | "cradle" | "moonGlobe" | "earth" | "sparkles";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, cleo: w.cleo.rig.root, studio: w.studio, stars: w.stars, sun: w.sun, pyramid: w.pyramid.root, desert: w.desert.root, others: w.desert.others, ledge: w.desert.ledge, nile: w.desert.nileGroup,
    site: w.site.root, alex: w.alex.root, corridor: w.corridor.root, moon: w.moon.root, cabin: w.moon.cabin, dust: w.moon.dust, timeline: w.timeline.root,
    goldPyr: P.goldPyr, lander: P.lander.root, diadem: P.diadem, question: P.question, portal: P.portal.root, pod: P.pod, cradle: P.cradle, moonGlobe: P.moonGlobe, earth: P.earth, sparkles: P.sparkles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
