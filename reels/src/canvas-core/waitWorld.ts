// THE WORLD of "The Hidden Physics of Waiting!": a station platform, anonymous toy-like passengers, conceptual diagrams,
// built once (memo) and posed from the frame alone by wait.ts.
//
//   Platform    a 14 m section of an open railway platform (inspired by a Dutch station; not a copy of any real one):
//               the track on -x, a tactile safety line, two benches, a hanging departure board with abstract glowing
//               rows (no text), canopy columns to lean on, a glass canopy with small overhead sensor domes, a back wall.
//               1 unit = 1 m. The platform runs along z (so a top-down camera shows its length as the frame's height).
//   Passengers  simple, anonymous, friendly toy figures (no real people, no identities). They always stand well behind
//               the safety line.
//   Schematic   the same platform drawn as a clean map, with dots (one per waiting person), soft amber "useful spot"
//               glows and cyan spacing halos. ILLUSTRATIVE: never the study's measurements.
//   Chamber     a glass box of bouncing particles that keep a little distance: the statistical-physics metaphor.
//   Room        a table in a calm studio for the miniature map and the architectural model (a possible use, not a
//               tested design).
//   Train       a generic two-car train (no operator's livery) for the finale.
// Positions come from sampleCrowd(): a seeded sampler that mixes a pull toward useful spots with a push away from others,
// which is the idea the study models, drawn here only as an illustration. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture } from "./cleoWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const matte = (color: THREE.ColorRepresentation, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
export const haloM = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#d6f6ff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
const flat = (color: THREE.ColorRepresentation, opacity = 1) => new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const capsule = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 8, 20);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const at = <O extends THREE.Object3D>(o: O, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
/** a flat disc lying on the ground (normal +y) */
const disc = (r: number, m: THREE.Material, seg = 48) => { const g = new THREE.CircleGeometry(r, seg); g.rotateX(-Math.PI / 2); return mesh(g, m); };
const ring = (r0: number, r1: number, m: THREE.Material) => { const g = new THREE.RingGeometry(r0, r1, 64); g.rotateX(-Math.PI / 2); return mesh(g, m); };

// ---------------------------------------------------------------- the LAYOUT (shared by the platform and the schematic)
export const PLAT = { x0: -3.2, x1: 3.4, z0: -7, z1: 7, edgeLine: -2.6, safe: -2.0 } as const;   // the section the shots use
export const BENCHES: [number, number][] = [[1.8, -5], [1.8, 5.2]];                                    // bench centres (seat along z)
export const BOARD: [number, number] = [0.6, 1.5];                                                      // the departure board (x, z)
export const COLUMNS: [number, number][] = [[1.15, -2.6], [1.15, 3.2], [1.15, -8.4], [1.15, 9.0]];
export const SENSORS: [number, number][] = [[0.3, -4.5], [0.3, 0], [0.3, 4.5]];
export const SEAT_Y = 0.46;
export type Kind = "sit" | "board" | "lean" | "stand" | "phone";
export type Spot = { x: number; z: number; kind: Kind; yaw: number; id: number };
/** where a seated person's hips go, and where a person leans against a column */
const benchSlots = (): [number, number][] => BENCHES.flatMap(([x, z]) => [-0.62, 0, 0.62].map((d) => [x + 0.02, z + d] as [number, number]));
const leanSlots = (): [number, number][] => COLUMNS.map(([x, z]) => [x - 0.27, z] as [number, number]);
const near = (x: number, z: number, p: [number, number], r: number) => Math.exp(-((x - p[0]) ** 2 + (z - p[1]) ** 2) / (r * r));
/** Seeded, illustrative crowd: each new person is drawn from candidate spots weighted by a pull toward useful places
 *  (benches, the board, columns) and a push away from people already there. A cartoon of the idea, not the study's model. */
export const sampleCrowd = (seed: number, n: number, o: { zMin?: number; zMax?: number; attract?: number; repel?: number; seats?: boolean } = {}): Spot[] => {
  const r = rand(seed), zMin = o.zMin ?? PLAT.z0 + 0.5, zMax = o.zMax ?? PLAT.z1 - 0.5, A = o.attract ?? 2.2, R = o.repel ?? 1.1;
  const seats = (o.seats ?? true) ? benchSlots().filter(([, z]) => z > zMin && z < zMax) : [], leans = leanSlots().filter(([, z]) => z > zMin && z < zMax);
  const out: Spot[] = [];
  for (let i = 0; i < n; i++) {
    let best: Spot | null = null, total = 0;
    const cands: { s: Spot; w: number }[] = [];
    const push = (x: number, z: number, kind: Kind, yaw: number) => {
      let w = 1;
      for (const q of out) { const d = Math.hypot(x - q.x, z - q.z); w *= Math.pow(1 - Math.exp(-((d / R) ** 2)), 2.2); }
      let a = 0; a = Math.max(a, near(x, z, [BOARD[0] - 1.0, BOARD[1]], 1.0) * 0.8);
      for (const b of BENCHES) a = Math.max(a, near(x, z, [b[0] - 0.9, b[1]], 1.1) * 0.6);
      if (kind === "sit" || kind === "lean") a = 1;
      w *= Math.exp(A * a);
      cands.push({ s: { x, z, kind, yaw, id: i }, w }); total += w;
    };
    for (const [x, z] of seats) if (!out.some((q) => Math.hypot(q.x - x, q.z - z) < 0.3)) push(x, z, "sit", -Math.PI / 2);
    for (const [x, z] of leans) if (!out.some((q) => Math.hypot(q.x - x, q.z - z) < 0.3)) push(x, z, "lean", -Math.PI / 2 + (r() - 0.5) * 0.4);
    for (let k = 0; k < 90; k++) {
      const x = PLAT.safe + 0.15 + r() * (2.85 - PLAT.safe - 0.15), z = zMin + r() * (zMax - zMin);
      if (BENCHES.some(([bx, bz]) => Math.abs(x - bx) < 0.55 && Math.abs(z - bz) < 1.25)) continue;
      if (COLUMNS.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 0.45)) continue;
      const nb = near(x, z, [BOARD[0] - 0.9, BOARD[1]], 1.1) > 0.45;
      push(x, z, nb ? "board" : r() < 0.4 ? "phone" : "stand", nb ? Math.PI / 2 + (r() - 0.5) * 0.5 : -Math.PI / 2 + (r() - 0.5) * 1.4);
    }
    let u = r() * total;
    for (const c of cands) { u -= c.w; if (u <= 0) { best = c.s; break; } }
    out.push(best ?? cands[cands.length - 1].s);
  }
  return out;
};

// ---------------------------------------------------------------- PASSENGERS (anonymous toy figures)
export type PaxPose = { x: number; z: number; yaw?: number; kind?: Kind | "walk"; f: number; phase?: number; walk?: number; grow?: number; head?: number };
export type Pax = { root: THREE.Group; body: THREE.Group; thighs: THREE.Group[]; shins: THREE.Group[]; arms: THREE.Group[]; head: THREE.Group; phone: THREE.Mesh; set: (o: PaxPose) => void };
const COATS = ["#ff8a5c", "#5fa8ff", "#ffd34a", "#9a7bff", "#4fc98f", "#ff6f91", "#f0ede6", "#3d5a8a", "#e0603a", "#7fd0d8", "#c45ab3", "#9ccf4a"];
const PANTS = ["#2e3a5c", "#3a3a42", "#5a4a3a", "#24486e", "#4a4f58"];
const HAIR = ["#2a1a12", "#5a3a22", "#c89a5a", "#1c1c22", "#8a4a2a", "#d8d0c8"];
const SKIN = ["#f2c7a5", "#d9a27e", "#a8704e", "#7a4a32", "#f6d2b8"];
const makePax = (i: number, G: Record<string, THREE.BufferGeometry>): Pax => {
  const r = rand(5100 + i * 7), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];
  const coat = satin(pick(COATS), 0.65), pants = satin(pick(PANTS), 0.7), skin = satin(pick(SKIN), 0.55), hair = satin(pick(HAIR), 0.5), shoe = glossy("#23263a", 0.35);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const sc = 0.92 + r() * 0.14; root.userData.sc = sc;
  const thighs: THREE.Group[] = [], shins: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const th = new THREE.Group(); th.position.set(s * 0.1, 0.8, 0); body.add(th); thighs.push(th);
    th.add(mesh(G.thigh, pants));
    const sh = new THREE.Group(); sh.position.y = -0.39; th.add(sh); shins.push(sh);
    sh.add(mesh(G.shin, pants)); sh.add(at(mesh(G.shoe, shoe), 0, -0.36, 0.05));
  }
  body.add(at(mesh(G.hips, pants), 0, 0.82, 0));
  const torso = at(mesh(G.torso, coat), 0, 1.1, 0); torso.scale.set(1.05, 1, 0.74); body.add(torso);
  if (r() < 0.45) body.add(at(mesh(G.bag, satin(pick(["#2a3a4a", "#6a4a2a", "#3a5a3a", "#5a2a3a"]), 0.6)), 0, 1.12, -0.19));
  const head = new THREE.Group(); head.position.y = 1.6; body.add(head);
  head.add(mesh(G.head, skin));
  const hc = mesh(G.hair, hair); hc.rotation.x = -0.4; head.add(hc);
  if (r() < 0.35) { const bun = at(mesh(G.bun, hair), 0, 0.08, -0.13); head.add(bun); }
  if (r() < 0.25) { const cap = at(mesh(G.cap, satin(pick(COATS), 0.6)), 0, 0.1, 0.02); head.add(cap); }
  for (const s of [-1, 1]) head.add(at(mesh(G.eye, glossy("#1d1630", 0.15)), s * 0.055, 0.02, 0.138));
  const arms: THREE.Group[] = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.25, 1.38, 0); body.add(a); arms.push(a);
    a.add(mesh(G.arm, coat)); a.add(at(mesh(G.hand, skin), 0, -0.6, 0)); }
  const phone = at(mesh(G.phone, glossy("#1a1d2a", 0.2)), 0, -0.64, 0.06); phone.add(at(mesh(G.screen, emissiveGlow("#8fd8ff", 0.9)), 0, 0, 0.007)); arms[1].add(phone);
  shadowAll(root);
  const set = (o: PaxPose) => {
    const k = o.kind ?? "stand", ph = (o.phase ?? i * 1.7), g = o.grow ?? 1;
    root.visible = g > 0.001; root.position.set(o.x, 0, o.z); root.rotation.set(0, o.yaw ?? 0, 0); root.scale.setScalar(Math.max(0.001, sc * g));
    body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); phone.visible = false;
    for (const t of thighs) t.rotation.set(0, 0, 0); for (const s of shins) s.rotation.set(0, 0, 0);
    arms[0].rotation.set(0, 0, -0.12); arms[1].rotation.set(0, 0, 0.12);
    const sway = Math.sin(o.f / 31 + ph) * 0.025, breathe = Math.sin(o.f / 23 + ph) * 0.006;
    if (k === "walk") {
      const w = (o.walk ?? 0) * 3.0 + ph, sw = Math.sin(w);
      thighs[0].rotation.x = 0.45 * sw; thighs[1].rotation.x = -0.45 * sw;
      shins[0].rotation.x = 0.5 * Math.max(0, -Math.cos(w)); shins[1].rotation.x = 0.5 * Math.max(0, Math.cos(w));
      arms[0].rotation.x = -0.4 * sw; arms[1].rotation.x = 0.4 * sw; body.position.y = 0.03 * Math.abs(Math.cos(w)); body.rotation.z = 0.03 * sw;
    } else if (k === "sit") {
      body.position.y = SEAT_Y - 0.8; for (const t of thighs) t.rotation.x = -Math.PI / 2; for (const s of shins) s.rotation.x = Math.PI / 2;
      arms[0].rotation.set(-0.35, 0, -0.08); arms[1].rotation.set(-0.35, 0, 0.08); head.rotation.set(0.05 + sway, sway * 3, 0);
    } else if (k === "lean") {
      body.rotation.x = -0.09; body.position.z = 0.06; arms[0].rotation.set(-0.7, 0, 0.35); arms[1].rotation.set(-0.7, 0, -0.35); head.rotation.set(-0.05, sway * 4, 0);
    } else if (k === "phone") {
      arms[1].rotation.set(-1.05, 0, -0.15); phone.visible = true; head.rotation.set(0.38, 0, 0); body.rotation.z = sway;
    } else if (k === "board") {
      head.rotation.set(-0.42 + sway, 0, 0); body.rotation.z = sway;
    } else { body.rotation.z = sway; head.rotation.set(0, Math.sin(o.f / 47 + ph) * 0.4, 0); }
    if (o.head !== undefined) head.rotation.y = o.head;
    body.position.y += breathe;
    root.updateMatrixWorld(true);
  };
  set({ x: 0, z: 0, f: 0 });
  return { root, body, thighs, shins, arms, head, phone, set };
};

// ---------------------------------------------------------------- the PLATFORM
export type Platform = { root: THREE.Group; canopy: THREE.Group; sensors: THREE.Group; beams: THREE.Mesh[]; board: THREE.Group; glows: THREE.Mesh[]; boardRows: THREE.Mesh[]; halos: DotSet };
const buildPlatform = (): Platform => {
  const root = new THREE.Group();
  const conc = matte("#d9d4cc", 0.9), conc2 = matte("#c4beb4", 0.9), steel = metal("#9aa4b0", 0.35), wood = glossy("#c98a4a", 0.4), dark = matte("#4a4440", 0.95);
  // ground beyond, the second platform, the track
  root.add(at(mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), matte("#9aa88a", 0.95)), 0, -1.32, 0));
  root.add(at(mesh(new THREE.BoxGeometry(6.6, 1.1, 80), conc), 0.1, -0.55, 0));
  root.add(at(mesh(new THREE.BoxGeometry(6.6, 0.02, 80), conc2), 0.1, 0.0, 0));
  root.add(at(mesh(new THREE.BoxGeometry(0.28, 0.025, 80), matte("#f2c230", 0.7)), PLAT.edgeLine, 0.012, 0));               // tactile safety line
  root.add(at(mesh(new THREE.BoxGeometry(0.1, 0.022, 80), matte("#ffffff", 0.7)), PLAT.x0 + 0.1, 0.012, 0));
  root.add(at(mesh(new THREE.BoxGeometry(4.4, 0.2, 80), matte("#6a625a", 1)), -5.4, -1.22, 0));                             // ballast
  for (const x of [-4.68, -6.12]) root.add(at(mesh(new THREE.BoxGeometry(0.08, 0.14, 80), metal("#8a8f96", 0.3)), x, -1.05, 0));
  { const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.08, 0.24), matte("#5a4a3e", 1), 140), m4 = new THREE.Matrix4();
    for (let k = 0; k < 140; k++) { m4.makeTranslation(-5.4, -1.12, -42 + k * 0.6); sl.setMatrixAt(k, m4); } root.add(sl); }
  root.add(at(mesh(new THREE.BoxGeometry(4.0, 1.1, 80), conc), -9.7, -0.55, 0));
  root.add(at(mesh(new THREE.BoxGeometry(0.28, 0.025, 80), matte("#f2c230", 0.7)), -8.1, 0.012, 0));
  // the back wall with windows, and a far wall beyond the other platform
  root.add(at(mesh(new THREE.BoxGeometry(0.3, 3.4, 80), matte("#e8e0d2", 0.85)), PLAT.x1 + 0.15, 1.7, 0));
  for (let k = -12; k <= 12; k++) { const w = at(mesh(rbox(0.06, 1.5, 2.2, 0.03), glossy("#5d9fc0", 0.12)), PLAT.x1 - 0.02, 1.75, k * 3.2); root.add(w); }
  root.add(at(mesh(new THREE.BoxGeometry(0.34, 0.25, 80), matte("#2f8f86", 0.6)), PLAT.x1 + 0.1, 3.3, 0));
  root.add(at(mesh(new THREE.BoxGeometry(0.4, 2.6, 80), matte("#ddd2c0", 0.9)), -11.9, 1.3, 0));
  // columns, benches, bins, plants
  for (const [x, z] of COLUMNS) { root.add(at(mesh(cyl(0.15, 0.17, 3.7, 24), glossy("#2f8f86", 0.3)), x, 1.85, z)); root.add(at(mesh(cyl(0.26, 0.28, 0.12, 24), steel), x, 0.06, z)); }
  for (const [x, z] of BENCHES) { const b = new THREE.Group(); b.position.set(x, 0, z); root.add(b);
    b.add(at(mesh(rbox(0.46, 0.07, 2.0, 0.03), wood), 0, SEAT_Y - 0.035, 0), at(mesh(rbox(0.07, 0.42, 2.0, 0.03), wood), 0.22, 0.75, 0));
    for (const dz of [-0.85, 0.85]) b.add(at(mesh(rbox(0.42, SEAT_Y - 0.07, 0.07, 0.02), steel), 0, (SEAT_Y - 0.07) / 2, dz), at(mesh(rbox(0.06, 0.5, 0.07, 0.02), steel), 0.22, 0.6, dz)); }
  for (const z of [-0.6, 6.6]) root.add(at(mesh(cyl(0.2, 0.18, 0.8, 24), glossy("#2f8f86", 0.35)), 2.8, 0.4, z));
  for (const z of [-6.6, 2.2]) { root.add(at(mesh(cyl(0.35, 0.3, 0.55, 24), glossy("#c9785a", 0.4)), 2.85, 0.275, z)); const bush = at(mesh(sphere(0.48, 24, 16), satin("#4f9a52", 0.8)), 2.85, 0.85, z); bush.scale.set(1, 0.85, 1); root.add(bush); }
  // the departure board: a dark panel with abstract glowing rows (no text), hanging from the canopy
  const board = new THREE.Group(); board.position.set(BOARD[0], 2.55, BOARD[1]); root.add(board);
  board.add(mesh(rbox(0.12, 0.62, 1.9, 0.05), glossy("#1a2433", 0.25)));
  for (const s of [-0.55, 0.55]) board.add(at(mesh(cyl(0.02, 0.02, 1.1, 8), steel), 0, 0.86, s));
  const boardRows: THREE.Mesh[] = [];
  for (let k = 0; k < 4; k++) for (const side of [-1, 1]) { const w = [1.3, 0.9, 1.1, 0.7][k], m = at(mesh(new THREE.PlaneGeometry(w, 0.06), emissiveGlow(k ? "#ffd34a" : "#7fe7ff", 1.1)), side * 0.065, 0.19 - k * 0.12, -0.7 + w / 2 + 0.05);
    m.rotation.y = side * Math.PI / 2; board.add(m); boardRows.push(m); }
  for (const side of [-1, 1]) { const c = at(mesh(new THREE.CircleGeometry(0.09, 32), emissiveGlow("#ffffff", 0.9)), side * 0.065, 0.12, 0.72); c.rotation.y = side * Math.PI / 2; board.add(c); }
  // the canopy: steel beams and pale glass, small sensor domes underneath
  const canopy = new THREE.Group(); root.add(canopy);
  canopy.add(at(mesh(new THREE.BoxGeometry(6.0, 0.05, 80), glassMat(0.22, "#e6f4ff")), 0.4, 3.75, 0));
  for (const x of [-2.4, 0.3, 1.15, 3.2]) canopy.add(at(mesh(new THREE.BoxGeometry(0.14, 0.18, 80), steel), x, 3.66, 0));
  for (let k = -13; k <= 13; k++) canopy.add(at(mesh(new THREE.BoxGeometry(5.8, 0.12, 0.12), steel), 0.4, 3.62, k * 3));
  const sensors = new THREE.Group(); root.add(sensors);
  const beams: THREE.Mesh[] = [];
  for (const [x, z] of SENSORS) { const s = new THREE.Group(); s.position.set(x, 3.52, z); sensors.add(s);
    s.add(mesh(new THREE.SphereGeometry(0.13, 24, 12, 0, TAU, Math.PI / 2, Math.PI / 2), glossy("#f4f6f8", 0.25)));
    s.add(at(mesh(sphere(0.045, 16, 10), emissiveGlow("#7fe7ff", 1.4)), 0, -0.1, 0));
    const cg = new THREE.ConeGeometry(2.3, 3.5, 48, 1, true); cg.translate(0, -1.75, 0);
    const bm = mesh(cg, haloM("#7fe7ff", 0.0)); s.add(bm); beams.push(bm); }
  // amber "useful spot" glows on the floor (benches, the board, a column)
  const glows: THREE.Mesh[] = [];
  for (const p of [[BENCHES[0][0] - 0.5, BENCHES[0][1]], [BOARD[0] - 1.0, BOARD[1]], [COLUMNS[1][0] - 0.4, COLUMNS[1][1]], [BENCHES[1][0] - 0.5, BENCHES[1][1]]]) {
    const g = at(disc(1.0, haloM("#ffb347", 0)), p[0], 0.03, p[1]); g.renderOrder = 3; root.add(g); glows.push(g); }
  shadowAll(root);
  const hg = new THREE.RingGeometry(0.6, 0.7, 64); hg.rotateX(-Math.PI / 2); hg.translate(0, 0.035, 0);
  const halos = dotSet(hg, new THREE.MeshBasicMaterial({ color: "#1fa8d8", transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide }), 24); halos.mesh.renderOrder = 4; root.add(halos.mesh);
  return { root, canopy, sensors, beams, board, glows, boardRows, halos };
};

// ---------------------------------------------------------------- the TRAIN (generic, two cars)
const buildTrain = () => {
  const root = new THREE.Group(), body = glossy("#f4f6f8", 0.25), stripe = glossy("#2fb8a8", 0.3), win = glossy("#1d2a3a", 0.08), door = glossy("#ffd34a", 0.3), skirt = matte("#3a4048", 0.7);
  for (let c = 0; c < 2; c++) { const car = new THREE.Group(); car.position.z = c * 20.4; root.add(car);
    car.add(at(mesh(rbox(2.9, 3.3, 20, 0.45), body), 0, 0.75, 0));
    car.add(at(mesh(rbox(2.94, 0.75, 18.6, 0.2), win), 0, 1.45, 0));
    car.add(at(mesh(rbox(2.96, 0.22, 20, 0.1), stripe), 0, 0.55, 0));
    car.add(at(mesh(rbox(2.7, 0.5, 19.6, 0.1), skirt), 0, -0.85, 0));
    for (const dz of [-6, 6]) car.add(at(mesh(rbox(0.06, 2.1, 1.4, 0.06), door), 1.46, 0.45, dz));
    car.add(at(mesh(rbox(2.6, 0.12, 19.4, 0.06), matte("#cfd6dc", 0.6)), 0, 2.45, 0)); }
  const nose = at(mesh(sphere(1.45, 32, 20), body), 0, 0.75, -10); nose.scale.set(1, 1.15, 0.9); root.add(nose);
  const wsc = at(mesh(sphere(1.0, 32, 16), win), 0, 1.35, -10.7); wsc.scale.set(1.2, 0.5, 0.5); root.add(wsc);
  for (const s of [-1, 1]) root.add(at(mesh(sphere(0.12, 16, 10), emissiveGlow("#fff4d0", 1.6)), s * 0.85, 0.15, -11.25));
  shadowAll(root);
  return root;
};

// ---------------------------------------------------------------- the SCHEMATIC (a clean map of the same platform)
export type DotSet = { mesh: THREE.InstancedMesh; set: (pts: { x: number; z: number; s: number }[]) => void };
export type Schematic = { root: THREE.Group; obs: DotSet; model: DotSet; halos: DotSet; glows: THREE.Mesh[]; check: THREE.Mesh; bg: THREE.Mesh; fade: (k: number) => void };
const dotSet = (g: THREE.BufferGeometry, m: THREE.Material, n = 48): DotSet => {
  const im = new THREE.InstancedMesh(g, m, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1), p = V(0, 0, 0); im.frustumCulled = false;
  const set = (pts: { x: number; z: number; s: number }[]) => { for (let i = 0; i < n; i++) { const d = pts[i]; if (!d || d.s <= 0.001) { m4.makeScale(0, 0, 0); } else { s.setScalar(d.s); m4.compose(p.set(d.x, 0, d.z), q, s); } im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; };
  set([]); return { mesh: im, set };
};
const buildSchematic = (): Schematic => {
  const root = new THREE.Group(), L = PLAT.z1 - PLAT.z0, W = PLAT.x1 - PLAT.x0, cx = (PLAT.x0 - 2.3 + PLAT.x1 + 0.3) / 2;
  const mats: THREE.Material[] = [];
  const F = (c: string, o = 1) => { const m = flat(c, o); m.transparent = true; m.userData.o = o; mats.push(m); return m; };
  const base = at(mesh(new THREE.PlaneGeometry(W + 2.6, L + 0.6).rotateX(-Math.PI / 2), F("#13263c")), cx, -0.02, 0); root.add(base);
  const bg = at(mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), F("#13263c")), 0, -0.03, 0); bg.visible = false; root.add(bg);
  root.add(at(mesh(new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2), F("#1f4466")), (PLAT.x0 + PLAT.x1) / 2, -0.01, 0));
  root.add(at(mesh(new THREE.PlaneGeometry(2.0, L).rotateX(-Math.PI / 2), F("#0d1a2a")), PLAT.x0 - 1.1, -0.012, 0));
  for (const x of [PLAT.x0 - 0.5, PLAT.x0 - 1.7]) root.add(at(mesh(new THREE.PlaneGeometry(0.05, L).rotateX(-Math.PI / 2), F("#4a6a8a")), x, -0.008, 0));
  root.add(at(mesh(new THREE.PlaneGeometry(0.16, L).rotateX(-Math.PI / 2), F("#f2c230", 0.9)), PLAT.edgeLine, -0.005, 0));
  { const pts: THREE.Vector3[] = []; for (let x = Math.ceil(PLAT.x0); x <= PLAT.x1; x++) pts.push(V(x, 0, PLAT.z0), V(x, 0, PLAT.z1)); for (let z = PLAT.z0; z <= PLAT.z1; z++) pts.push(V(PLAT.x0, 0, z), V(PLAT.x1, 0, z));
    const lm = new THREE.LineBasicMaterial({ color: "#3d6a92", transparent: true, opacity: 0.45, toneMapped: false, fog: false }); lm.userData.o = 0.45; mats.push(lm);
    const ls = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lm); ls.position.y = -0.004; root.add(ls); }
  const outline = (w: number, d: number, x: number, z: number, c: string) => { const g = new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)); const lm = new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 1, toneMapped: false, fog: false }); lm.userData.o = 1; mats.push(lm); const l = new THREE.LineSegments(g, lm); l.position.set(x, 0.002, z); root.add(l); };
  outline(W, L, (PLAT.x0 + PLAT.x1) / 2, 0, "#7fb6e0");
  for (const [x, z] of BENCHES) { root.add(at(mesh(new THREE.PlaneGeometry(0.46, 2.0).rotateX(-Math.PI / 2), F("#ffb347", 0.85)), x, 0.001, z)); }
  root.add(at(mesh(new THREE.PlaneGeometry(0.18, 1.9).rotateX(-Math.PI / 2), F("#ffd34a", 0.9)), BOARD[0], 0.001, BOARD[1]));
  for (const [x, z] of COLUMNS) if (z > PLAT.z0 && z < PLAT.z1) root.add(at(disc(0.18, F("#7fb6e0", 0.9), 24), x, 0.001, z));
  root.add(at(mesh(new THREE.PlaneGeometry(0.3, L).rotateX(-Math.PI / 2), F("#2b4f70")), PLAT.x1 - 0.15, 0.0, 0));
  const glows: THREE.Mesh[] = [];
  for (const p of [[BENCHES[0][0] - 0.6, BENCHES[0][1]], [BOARD[0] - 1.0, BOARD[1]], [COLUMNS[1][0] - 0.4, COLUMNS[1][1]], [BENCHES[1][0] - 0.6, BENCHES[1][1]], [COLUMNS[0][0] - 0.4, COLUMNS[0][1]]]) {
    const gm = haloM("#ffb347", 0); const g = at(disc(1.15, gm), p[0], 0.004, p[1]); g.renderOrder = 2; root.add(g); glows.push(g);
    const tex = dotTexture(); gm.map = tex; }
  const dotG = cyl(0.16, 0.16, 0.04, 28); dotG.translate(0, 0.03, 0);
  const obs = dotSet(dotG, flat("#5fe3d0")), model = dotSet(new THREE.TorusGeometry(0.17, 0.045, 10, 32).rotateX(Math.PI / 2).translate(0, 0.05, 0), flat("#ffd34a"));
  const hg = new THREE.RingGeometry(0.62, 0.7, 64); hg.rotateX(-Math.PI / 2); hg.translate(0, 0.01, 0);
  const halos = dotSet(hg, haloM("#7fe7ff", 0.55));
  obs.mesh.renderOrder = 4; model.mesh.renderOrder = 5; halos.mesh.renderOrder = 3;
  root.add(obs.mesh, model.mesh, halos.mesh);
  const check = at(ring(0.0, 0.0, haloM("#ffd34a", 0)), 0, 0.02, 0); root.add(check);
  const fade = (k: number) => { for (const m of mats) { (m as THREE.MeshBasicMaterial).opacity = (m.userData.o ?? 1) * k; m.depthWrite = false; } };
  return { root, obs, model, halos, glows, check, bg, fade };
};

// ---------------------------------------------------------------- the PARTICLE CHAMBER (the statistical-physics metaphor)
export type Chamber = { root: THREE.Group; parts: THREE.Mesh[]; halos: THREE.Mesh[]; seeds: number[][]; S: number; Y: number };
const buildChamber = (): Chamber => {
  const root = new THREE.Group(), S = 1.5, Y = 1.25;
  root.add(at(mesh(rbox(1.9, 0.4, 1.9, 0.08), glossy("#2a3a52", 0.3)), 0, 0.2, 0));
  root.add(at(mesh(new THREE.BoxGeometry(S, S, S), glassMat(0.12, "#cfefff")), 0, Y, 0));
  { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(S, S, S)), new THREE.LineBasicMaterial({ color: "#7fe7ff", toneMapped: false, fog: false })); e.position.y = Y; root.add(e); }
  const cols = ["#ff8a5c", "#5fa8ff", "#ffd34a", "#9a7bff", "#4fc98f", "#ff6f91"], r = rand(7070), parts: THREE.Mesh[] = [], halos: THREE.Mesh[] = [], seeds: number[][] = [];
  // spaced starting points (a little Poisson-disc), then each particle wanders around its own spot
  const P: THREE.Vector3[] = [];
  for (let k = 0; k < 400 && P.length < 22; k++) { const p = V((r() - 0.5) * (S - 0.3), (r() - 0.5) * (S - 0.3), (r() - 0.5) * (S - 0.3)); if (P.every((q) => q.distanceTo(p) > 0.36)) P.push(p); }
  P.forEach((p, i) => { const m = at(mesh(sphere(0.06, 20, 14), glossy(cols[i % cols.length], 0.2)), p.x, Y + p.y, p.z); root.add(m); parts.push(m);
    const h = mesh(new THREE.RingGeometry(0.15, 0.17, 40), haloM("#7fe7ff", 0.5)); h.userData.bill = true; h.position.copy(m.position); root.add(h); halos.push(h);
    seeds.push([p.x, p.y, p.z, r() * TAU, r() * TAU, r() * TAU, 0.6 + r() * 0.6]); });
  shadowAll(root);
  return { root, parts, halos, seeds, S, Y };
};

// ---------------------------------------------------------------- the ROOM, the TABLE and the ARCHITECTURAL MODEL
export type Room = { root: THREE.Group; table: THREE.Group; TOP: number; model: THREE.Group };
const buildRoom = (): Room => {
  const root = new THREE.Group(), TOP = 0.78;
  root.add(at(mesh(new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2), satin("#1c2c44", 0.9)), 0, 0, 0));
  const table = new THREE.Group(); root.add(table);
  table.add(at(mesh(rbox(3.2, 0.08, 1.5, 0.04), glossy("#c98a4a", 0.35)), 0, TOP - 0.04, 0));
  for (const [x, z] of [[-1.45, -0.6], [1.45, -0.6], [-1.45, 0.6], [1.45, 0.6]]) table.add(at(mesh(cyl(0.04, 0.035, TOP - 0.08, 12), metal("#c8d0d8", 0.3)), x, (TOP - 0.08) / 2, z));
  // the architectural model: a miniature station with a platform, benches in small clusters, a clear walkway, trees
  const model = new THREE.Group(); model.position.y = TOP; root.add(model);
  model.add(at(mesh(rbox(2.4, 0.05, 1.2, 0.02), satin("#f0ebe2", 0.8)), 0, 0.025, 0));
  model.add(at(mesh(rbox(2.2, 0.05, 0.42, 0.01), satin("#d8d2c8", 0.8)), 0, 0.07, -0.18));
  model.add(at(mesh(new THREE.BoxGeometry(2.2, 0.005, 0.02), matte("#f2c230")), 0, 0.098, -0.36));
  model.add(at(mesh(new THREE.BoxGeometry(2.3, 0.02, 0.16), matte("#8a8278")), 0, 0.06, -0.5));
  model.add(at(mesh(new THREE.BoxGeometry(2.0, 0.004, 0.1), matte("#7fe7ff", 0.6)), 0, 0.097, -0.12));          // a clear walkway
  for (const x of [-0.8, -0.1, 0.6]) { for (const dz of [-0.06, 0.06]) model.add(at(mesh(rbox(0.12, 0.03, 0.04, 0.01), glossy("#c98a4a", 0.4)), x + dz * 2, 0.11, -0.03));
    model.add(at(mesh(cyl(0.006, 0.006, 0.25, 8), metal("#c8d0d8", 0.3)), x + 0.25, 0.22, -0.02)); }
  model.add(at(mesh(new THREE.BoxGeometry(2.2, 0.01, 0.5), glassMat(0.3, "#e6f4ff")), 0, 0.34, -0.15));
  model.add(at(mesh(rbox(2.3, 0.3, 0.38, 0.03), satin("#e8e0d2", 0.8)), 0, 0.2, 0.35));
  for (let k = 0; k < 6; k++) model.add(at(mesh(rbox(0.22, 0.12, 0.01, 0.005), glossy("#5d9fc0", 0.12)), -0.95 + k * 0.38, 0.22, 0.155));
  const pegCols = ["#ff8a5c", "#5fa8ff", "#ffd34a", "#9a7bff", "#4fc98f", "#ff6f91"], r = rand(909);
  for (let k = 0; k < 14; k++) { const x = -1.0 + r() * 2.0, z = -0.3 + r() * 0.22, p = new THREE.Group(); p.position.set(x, 0.095, z); model.add(p);
    p.add(at(mesh(cyl(0.012, 0.014, 0.05, 10), satin(pegCols[k % 6], 0.6)), 0, 0.025, 0), at(mesh(sphere(0.012, 10, 8), satin("#f2c7a5", 0.6)), 0, 0.062, 0)); }
  for (const [x, z] of [[-1.05, 0.5], [1.05, 0.5], [-0.3, 0.55]]) { model.add(at(mesh(cyl(0.006, 0.008, 0.08, 8), matte("#6a4a2a")), x, 0.09, z)); model.add(at(mesh(sphere(0.06, 16, 12), satin("#5fb85a", 0.8)), x, 0.16, z)); }
  shadowAll(root);
  return { root, table, TOP, model };
};

// ---------------------------------------------------------------- the WORLD
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[] };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; pax: Pax[]; platform: Platform; train: THREE.Group; schemA: Schematic; schemB: Schematic; chamber: Chamber; room: Room; props: Props };
export const NPAX = 18;
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#dfe8ee"), 40, 140); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#ffe2b0", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 10, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#9fe8ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffc8a0", 1.0); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#dfeaff", "#5a4a40", 0.85); scene.add(fill);
  const dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const thigh = capsule(0.085, 0.22); thigh.translate(0, -0.195, 0);
  const shin = capsule(0.078, 0.22); shin.translate(0, -0.19, 0);
  const arm = capsule(0.062, 0.46); arm.translate(0, -0.29, 0);
  const G: Record<string, THREE.BufferGeometry> = { thigh, shin, arm, shoe: rbox(0.14, 0.08, 0.25, 0.035), hips: rbox(0.36, 0.18, 0.22, 0.08), torso: capsule(0.2, 0.36), bag: rbox(0.3, 0.38, 0.14, 0.05),
    head: sphere(0.155, 32, 24), hair: new THREE.SphereGeometry(0.165, 32, 16, 0, TAU, 0, Math.PI * 0.52), bun: sphere(0.07, 16, 12), cap: new THREE.SphereGeometry(0.17, 32, 12, 0, TAU, 0, Math.PI * 0.32),
    eye: sphere(0.019, 12, 8), hand: sphere(0.062, 16, 12), phone: rbox(0.07, 0.12, 0.012, 0.008), screen: new THREE.PlaneGeometry(0.058, 0.1) };
  const pax = Array.from({ length: NPAX }, (_, i) => { const p = makePax(i, G); scene.add(p.root); return p; });
  const platform = buildPlatform(); scene.add(platform.root);
  const train = buildTrain(); scene.add(train);
  const schemA = buildSchematic(), schemB = buildSchematic(); scene.add(schemA.root, schemB.root);
  const chamber = buildChamber(); scene.add(chamber.root);
  const room = buildRoom(); scene.add(room.root);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, pax, platform, train, schemA, schemB, chamber, room, props: { sparkles, rings } };
};

export type Name = "mike" | "pax" | "platform" | "train" | "schemA" | "schemB" | "chamber" | "room" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Exclude<Name, "pax" | "rings">, THREE.Object3D> = { mike: w.mike.rig.root, platform: w.platform.root, train: w.train, schemA: w.schemA.root, schemB: w.schemB.root, chamber: w.chamber.root, room: w.room.root, sparkles: P.sparkles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const p of w.pax) p.root.visible = on.has("pax");
  for (const m of P.rings) m.visible = on.has("rings");
};
