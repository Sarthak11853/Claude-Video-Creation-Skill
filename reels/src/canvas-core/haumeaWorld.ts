// THE WORLD of "The Egg-Shaped Dwarf Planet!": characters and props built once (memo) and posed from the frame alone by
// haumea.ts.
//
//   Haumea      a triaxial ellipsoid (longest equatorial axis : other equatorial axis : polar axis about 1 : 0.78 : 0.5,
//               so it is about twice as long as it is tall, after the published shape), grey-white icy, spinning about
//               its short polar axis (local y). Never a sphere, never an egg shell or yolk.
//   Cutaway     the same ellipsoid with a wedge removed: a dark rock-rich core inside an ice-rich mantle (a plausible
//               two-layer model, not a scan: the thicknesses are illustrative), plus a smaller "another possible model"
//               with three layers, since the exact layering is still uncertain. No ocean is drawn.
//   Compare     an illustrative pair: a slowly turning round world and a fast-spinning stretched one.
//   Map         a conceptual solar-system hologram (not to scale): the Sun, eight planet orbits (Neptune's highlighted),
//               the Kuiper Belt as a dotted ring and Haumea's tilted, slightly oval orbit.
//   Scope       a generic, unbranded space telescope (an artist's impression of Hubble) above Earth (from the GPS film).
//   Field       a "seen from afar" view: Haumea as a point of light with two fainter moons (not a resolved image).
//   Moons       a hologram of Haumea with two moons on two different tilted, oval paths (illustrative, not the real
//               trajectories) and faint pull lines toward Haumea.
//   Occult      a hologram display: a star slides behind Haumea's silhouette, and a light curve dips while it is hidden.
//   Clock       a blank clock dial (from the GPS film) with a glowing arc.
//   Observatory Mike's observatory and pod (from the Webb film).
// ALL OF IT IS AN ARTIST'S IMPRESSION: sizes, distances, colours and orbits are schematic. Everything is seeded; nothing
// reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3 } from "./cleoWorld";
import { haloCard } from "./glowWorld";
import { buildPod, buildObservatory, galaxyTexture, haloM, type Pod, type Observatory } from "./webbWorld";
import { buildEarth, buildClock, type Earth, type Clock } from "./gpsWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
export const holo = (color: THREE.ColorRepresentation, opacity = 0.32) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const glowLine = (color: THREE.ColorRepresentation, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false, transparent: true, opacity: 1, depthWrite: false });
const tube = (pts: THREE.Vector3[], r: number, m: THREE.Material, closed = false, seg = 256) => { const t = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, 8, closed), m); t.frustumCulled = false; return t; };
const ellipsePts = (a: number, b: number, n = 160) => Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU; return V(Math.cos(t) * a, 0, Math.sin(t) * b); });
const glowSprite = (dot: THREE.Texture, color: THREE.ColorRepresentation, size: number, opacity = 1) => {
  const m = mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: dot, color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  m.userData.bill = true; return m;
};

// ---------------------------------------------------------------- HAUMEA
export const HA = { a: 1, b: 0.78, c: 0.5 };                     // x (longest), z, y (polar): about twice as long as tall
const ICE_TEX = (() => { const W = 512, H = 256, fbm = noise3(4301), fine = noise3(4302);
  const hi = new THREE.Color("#f4f8ff"), mid = new THREE.Color("#cfd8e6"), lo = new THREE.Color("#9aa6b8"), blue = new THREE.Color("#bfe2ff"), c = new THREE.Color();
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lon = (x / W) * TAU, lat = (0.5 - y / H) * Math.PI, cx = Math.cos(lat) * Math.cos(lon), cy = Math.sin(lat), cz = Math.cos(lat) * Math.sin(lon);
    const n = fbm(cx * 2.2 + 4, cy * 2.2 + 4, cz * 2.2 + 4), f = fine(cx * 9, cy * 9, cz * 9, 3);
    c.copy(lo).lerp(mid, Math.min(1, Math.max(0, (n - 0.3) * 3))).lerp(hi, Math.min(1, Math.max(0, (n - 0.52) * 3.5)));
    c.lerp(blue, 0.18 * Math.max(0, f - 0.45) * 3).multiplyScalar(0.94 + 0.12 * f);
    d.set([c.r * 255, c.g * 255, c.b * 255, 255].map((v) => Math.round(Math.min(255, v))), (y * W + x) * 4);
  } }); })();
export const iceMat = () => new THREE.MeshPhysicalMaterial({ map: ICE_TEX, roughness: 0.55, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color("#cfefff") });
export type Haumea = { root: THREE.Group; tilt: THREE.Group; spin: THREE.Group; body: THREE.Mesh; xRod: THREE.Mesh; yRod: THREE.Mesh };
export const buildHaumea = (): Haumea => {
  const root = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(); root.add(tilt); tilt.add(spin);
  const body = mesh(sphere(1, 128, 80), iceMat()); body.scale.set(HA.a, HA.c, HA.b); spin.add(body);
  body.castShadow = true; body.receiveShadow = true;
  const xRod = mesh(cyl(0.014, 0.014, 2.6 * HA.a, 8), glowLine("#ffd34a", 1.6)); xRod.rotation.z = Math.PI / 2; xRod.visible = false; spin.add(xRod);
  const yRod = mesh(cyl(0.014, 0.014, 2.0 * HA.c + 0.9, 8), glowLine("#7fe7ff", 1.6)); yRod.visible = false; tilt.add(yRod);
  return { root, tilt, spin, body, xRod, yRod };
};

// ---------------------------------------------------------------- THE CUTAWAY
export type Layer = [number, number, string, number];              // [inner, outer, colour, glow]
export const TWO: Layer[] = [[0, 0.68, "#4b3c36", 0.08], [0.68, 1.0, "#bfe6ff", 0.28]];
export const THREE_L: Layer[] = [[0, 0.5, "#4b3c36", 0.08], [0.5, 0.78, "#7fa9c9", 0.18], [0.78, 1.0, "#d6f0ff", 0.3]];
export type Cut = { root: THREE.Group; tilt: THREE.Group; spin: THREE.Group; open: (k: number) => void; glow: (i: number, k: number) => void; faceMats: THREE.MeshStandardMaterial[][]; core: THREE.Mesh };
const WEDGE = 1.75;
export const buildCut = (layers: Layer[]): Cut => {
  const root = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(); root.add(tilt); tilt.add(spin);
  const body = new THREE.Group(); body.scale.set(HA.a, HA.c, HA.b); spin.add(body);
  const shellMat = iceMat(); shellMat.side = THREE.DoubleSide;
  const full = mesh(sphere(1, 128, 80), iceMat()); body.add(full);
  const shell = mesh(new THREE.SphereGeometry(1, 128, 80, Math.PI / 2 + WEDGE / 2, TAU - WEDGE), shellMat); body.add(shell);
  // the inside of the outer wall (seen through the gap) is the mantle's colour
  const innerWall = mesh(new THREE.SphereGeometry(0.995, 96, 64, Math.PI / 2 + WEDGE / 2, TAU - WEDGE), new THREE.MeshStandardMaterial({ color: layers[layers.length - 1][2], roughness: 0.6, side: THREE.BackSide })); body.add(innerWall);
  const faces = new THREE.Group(); body.add(faces);
  const faceMats: THREE.MeshStandardMaterial[][] = layers.map(() => []);
  for (const phi of [Math.PI / 2 + WEDGE / 2, Math.PI / 2 - WEDGE / 2]) {
    const g = new THREE.Group(); g.rotation.y = Math.PI + phi; faces.add(g);
    layers.forEach(([a, b, col, em], i) => { const mat = new THREE.MeshStandardMaterial({ color: col, emissive: new THREE.Color(col), emissiveIntensity: em, roughness: i === 0 ? 0.85 : 0.45, side: THREE.DoubleSide });
      faceMats[i].push(mat); g.add(mesh(new THREE.RingGeometry(Math.max(0.001, a), b, 128, 1, -Math.PI / 2, Math.PI), mat)); });
    for (const [, b] of layers.slice(0, -1)) { const e = mesh(new THREE.RingGeometry(b - 0.008, b + 0.008, 128, 1, -Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ color: "#eaf8ff", side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); e.position.z = 0.002; g.add(e); }
  }
  // rocky speckles on the core faces
  const coreT = dataTex(128, 128, (d) => { const n = noise3(4310); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = n(x / 10, y / 10, 3, 4), k = 0.75 + 0.5 * v; d.set([Math.round(110 * k), Math.round(88 * k), Math.round(76 * k), 255], (y * 128 + x) * 4); } });
  faceMats[0].forEach((m) => { m.map = coreT; m.color.set("#ffffff"); m.needsUpdate = true; });
  const core = mesh(sphere(layers[0][1], 64, 40), new THREE.MeshStandardMaterial({ map: coreT, roughness: 0.85 })); body.add(core);
  shadowAll(root);
  const open = (k: number) => { full.visible = k < 0.01; shell.visible = innerWall.visible = faces.visible = core.visible = k >= 0.01; faces.scale.setScalar(Math.max(0.001, k)); };
  const glow = (i: number, k: number) => faceMats[i].forEach((m) => (m.emissiveIntensity = layers[i][3] * (1 + 2.2 * k)));
  return { root, tilt, spin, open, glow, faceMats, core };
};

// ---------------------------------------------------------------- THE COMPARISON
export type Compare = { root: THREE.Group; slow: THREE.Group; fast: THREE.Group; arrows: THREE.Group[]; bases: THREE.Mesh[] };
const spinArrow = (r: number, color: string) => {
  const g = new THREE.Group(), m = glowLine(color, 1.5);
  g.add(mesh(new THREE.TorusGeometry(r, 0.022, 8, 96, TAU * 0.78), m));
  const head = mesh(new THREE.ConeGeometry(0.07, 0.16, 16), m); head.position.set(r, 0, 0); head.rotation.x = Math.PI / 2; g.add(head);
  g.rotation.x = Math.PI / 2; return g;
};
export const buildCompare = (): Compare => {
  const root = new THREE.Group(), arrows: THREE.Group[] = [], bases: THREE.Mesh[] = [];
  const slow = new THREE.Group(), fast = new THREE.Group(); root.add(slow, fast);
  const ball = mesh(sphere(0.5, 64, 40), iceMat()); slow.add(ball);
  const egg = mesh(sphere(0.5, 64, 40), iceMat()); egg.scale.set(1.45, 0.62, 1.05); fast.add(egg);
  for (const [g, x, col] of [[slow, -1.15, "#7fe7ff"], [fast, 1.15, "#ffd34a"]] as [THREE.Group, number, string][]) {
    g.position.set(x, 1.0, 0);
    const base = mesh(cyl(0.5, 0.58, 0.12, 48), glossy("#1a2c4a", 0.3)); base.position.set(x, 0.06, 0); root.add(base); bases.push(base);
    const ring = mesh(new THREE.TorusGeometry(0.52, 0.02, 8, 64), emissiveGlow(col, 1.2)); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.125, 0); root.add(ring);
    const beam = mesh(new THREE.CylinderGeometry(0.6, 0.45, 0.8, 48, 1, true), haloM(col, 0.05)); beam.position.set(x, 0.52, 0); root.add(beam);
    const ar = spinArrow(x < 0 ? 0.68 : 0.95, col); ar.position.set(x, 1.0, 0); root.add(ar); arrows.push(ar);
  }
  shadowAll(root);
  return { root, slow, fast, arrows, bases };
};

// ---------------------------------------------------------------- THE SOLAR-SYSTEM MAP (not to scale)
export const ORB = [0.55, 0.75, 0.95, 1.18, 1.65, 2.1, 2.55, 3.0];  // Mercury .. Neptune (compressed)
export const HORB = { a: 4.1, e: 0.19, inc: 0.49, node: 0.6 };      // Haumea's orbit: tilted (~28°), slightly oval
export type SysMap = { root: THREE.Group; sun: THREE.Mesh; planets: THREE.Mesh[]; rings: THREE.Mesh[]; belt: THREE.InstancedMesh; horbit: THREE.Group; hdot: THREE.Mesh; at: (u: number) => THREE.Vector3 };
export const buildMap = (dot: THREE.Texture): SysMap => {
  const root = new THREE.Group(), r = rand(4320);
  const sun = mesh(sphere(0.22, 40, 28), emissiveGlow("#ffc94a", 2.2)); root.add(sun);
  const sh = haloCard("#ffb84a", 1.6, 0.55); sun.add(sh);
  const PC = ["#c9b8a6", "#ffd9a0", "#5fb6ff", "#ff8a5a", "#e8c08a", "#f2d9a0", "#9fe8f0", "#5f8cff"], PS = [0.035, 0.05, 0.055, 0.045, 0.12, 0.1, 0.075, 0.075];
  const rings: THREE.Mesh[] = [], planets: THREE.Mesh[] = [];
  ORB.forEach((R, i) => { const ring = tube(ellipsePts(R, R), i === 7 ? 0.012 : 0.006, glowLine(i === 7 ? "#7fe7ff" : "#8fa6d8", i === 7 ? 1.6 : 0.9), true); root.add(ring); rings.push(ring);
    const a = r() * TAU, p = mesh(sphere(PS[i], 24, 16), glossy(PC[i], 0.35)); p.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); root.add(p); planets.push(p); });
  const NB = 900, belt = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot, color: new THREE.Color("#cfe6ff").multiplyScalar(1.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), NB);
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), s = V(1, 1, 1);
    for (let i = 0; i < NB; i++) { const a = r() * TAU, R = 3.45 + 1.25 * Math.pow(r(), 0.8), y = (r() - 0.5) * 0.35; const z = 0.025 + 0.03 * r(); s.set(z, z, z); m4.compose(V(Math.cos(a) * R, y, Math.sin(a) * R), q, s); belt.setMatrixAt(i, m4); } }
  belt.frustumCulled = false; root.add(belt);
  const horbit = new THREE.Group(); horbit.rotation.set(HORB.inc, HORB.node, 0); root.add(horbit);
  const bA = HORB.a * Math.sqrt(1 - HORB.e * HORB.e), off = HORB.a * HORB.e;
  const hp = ellipsePts(HORB.a, bA).map((p) => p.add(V(-off, 0, 0)));
  horbit.add(tube(hp, 0.01, glowLine("#ffd34a", 1.4), true));
  const hdot = mesh(sphere(0.13, 32, 20), iceMat()); hdot.scale.set(1.0, 0.5, 0.78); horbit.add(hdot);
  hdot.add(haloCard("#eaf6ff", 0.5, 0.45));
  const at = (u: number) => { const t = u * TAU; return V(Math.cos(t) * HORB.a - off, 0, Math.sin(t) * bA); };
  return { root, sun, planets, rings, belt, horbit, hdot, at };
};

// ---------------------------------------------------------------- A GENERIC SPACE TELESCOPE (an artist's impression of Hubble)
export type Scope = { root: THREE.Group; door: THREE.Group; wings: THREE.Group[] };
export const buildScope = (): Scope => {
  const root = new THREE.Group(), foil = metal("#d9dde4", 0.32), dark = glossy("#2a3240", 0.4), gold = metal("#e0b24a", 0.3);
  const tubeM = mesh(cyl(0.3, 0.3, 1.1, 48), foil); tubeM.rotation.z = Math.PI / 2; root.add(tubeM);
  const aft = mesh(cyl(0.33, 0.33, 0.55, 48), metal("#b8bec8", 0.35)); aft.rotation.z = Math.PI / 2; aft.position.x = -0.8; root.add(aft);
  for (const x of [-0.53, 0.0, 0.5]) { const band = mesh(new THREE.TorusGeometry(0.305, 0.015, 8, 48), dark); band.rotation.y = Math.PI / 2; band.position.x = x; root.add(band); }
  const mouth = mesh(new THREE.CircleGeometry(0.28, 40), new THREE.MeshBasicMaterial({ color: "#05070c" })); mouth.rotation.y = Math.PI / 2; mouth.position.x = 0.551; root.add(mouth);
  const door = new THREE.Group(); door.position.set(0.56, 0.3, 0); root.add(door);
  const lid = mesh(cyl(0.31, 0.31, 0.03, 40), foil); lid.rotation.z = Math.PI / 2; lid.position.set(0.0, -0.3, 0); door.add(lid);
  door.rotation.z = 1.5;
  const wings: THREE.Group[] = [];
  const cells = dataTex(32, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { const l = x % 8 < 1 || y % 8 < 1, c = l ? [190, 170, 120] : [36, 58, 120]; d.set([c[0], c[1], c[2], 255], (y * 32 + x) * 4); } });
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(-0.45, 0, s * 0.36); root.add(g);
    const arm = mesh(cyl(0.02, 0.02, 0.3, 8), gold); arm.rotation.x = Math.PI / 2; arm.position.z = s * 0.15; g.add(arm);
    const panel = mesh(rbox(0.42, 0.02, 1.15, 0.01), new THREE.MeshPhysicalMaterial({ map: cells, roughness: 0.3, metalness: 0.3, clearcoat: 1 })); panel.position.z = s * 0.82; g.add(panel); wings.push(g); }
  const dish = mesh(new THREE.SphereGeometry(0.12, 24, 12, 0, TAU, 0, Math.PI / 2.4), metal("#e8ecf0", 0.3)); dish.position.set(-0.6, 0.42, 0); root.add(dish);
  shadowAll(root);
  return { root, door, wings };
};

// ---------------------------------------------------------------- THE FAR VIEW: a point of light and two fainter moons
export type Field = { root: THREE.Group; hau: THREE.Mesh; moons: THREE.Mesh[]; ring: THREE.Mesh };
export const buildField = (dot: THREE.Texture): Field => {
  const root = new THREE.Group();
  const hau = glowSprite(dot, "#f4f8ff", 0.5); root.add(hau);
  const moons = [glowSprite(dot, "#dfe8ff", 0.2, 0.7), glowSprite(dot, "#dfe8ff", 0.16, 0.55)]; root.add(...moons);
  const ring = mesh(new THREE.RingGeometry(0.97, 1.0, 96), holo("#7fe7ff", 0.5)); root.add(ring);
  return { root, hau, moons, ring };
};

// ---------------------------------------------------------------- THE MOONS HOLOGRAM (illustrative paths)
export const MO = [{ a: 2.25, e: 0.05, tilt: 0.0, node: 0.2, size: 0.12, col: "#ffd34a" }, { a: 1.3, e: 0.25, tilt: 0.23, node: 1.4, size: 0.085, col: "#ff9ad8" }];   // Hi'iaka (outer), Namaka (inner)
export type Moons = { root: THREE.Group; hau: Haumea; orbits: THREE.Group[]; moons: THREE.Mesh[]; pulls: THREE.Mesh[]; base: THREE.Group; moonAt: (i: number, u: number) => THREE.Vector3 };
export const buildMoons = (dot: THREE.Texture): Moons => {
  const root = new THREE.Group(), hau = buildHaumea(); hau.root.scale.setScalar(0.5); root.add(hau.root);
  const orbits: THREE.Group[] = [], moons: THREE.Mesh[] = [], pulls: THREE.Mesh[] = [];
  MO.forEach((o, i) => { const g = new THREE.Group(); g.rotation.set(o.tilt, o.node, 0); root.add(g); orbits.push(g);
    const bA = o.a * Math.sqrt(1 - o.e * o.e), off = o.a * o.e; g.add(tube(ellipsePts(o.a, bA).map((p) => p.add(V(-off, 0, 0))), 0.012, glowLine(o.col, 1.3), true));
    const m = mesh(sphere(o.size, 32, 20), iceMat()); root.add(m); moons.push(m); m.add(haloCard(o.col, o.size * 5, 0.3));
    const pull = mesh(cyl(0.008, 0.008, 1, 8), holo(o.col, 0.5)); root.add(pull); pulls.push(pull); });
  const moonAt = (i: number, u: number) => { const o = MO[i], bA = o.a * Math.sqrt(1 - o.e * o.e), off = o.a * o.e, t = u * TAU; return V(Math.cos(t) * o.a - off, 0, Math.sin(t) * bA).applyEuler(orbits[i].rotation); };
  const base = new THREE.Group(); root.add(base);
  { const disc = mesh(cyl(0.9, 1.0, 0.12, 64), glossy("#1a2c4a", 0.3)); disc.position.y = -1.6; base.add(disc);
    const ring = mesh(new THREE.TorusGeometry(0.92, 0.025, 8, 96), emissiveGlow("#7fe7ff", 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = -1.535; base.add(ring);
    const beam = mesh(new THREE.CylinderGeometry(2.6, 0.9, 1.6, 64, 1, true), haloM("#7fe7ff", 0.035)); beam.position.y = -0.8; base.add(beam); }
  void dot;
  return { root, hau, orbits, moons, pulls, base, moonAt };
};

// ---------------------------------------------------------------- THE OCCULTATION DISPLAY
export type Occult = { root: THREE.Group; star: THREE.Mesh; starGlow: THREE.Mesh; marker: THREE.Mesh; curveAt: (u: number) => THREE.Vector3; starAt: (u: number) => THREE.Vector3; hidden: (u: number) => boolean; panel: THREE.Mesh };
export const OC = { w: 1.5, sy: 0.32, half: 0.36, base: -0.5, dip: 0.24 };
export const buildOccult = (dot: THREE.Texture): Occult => {
  const root = new THREE.Group();
  const panel = mesh(new THREE.PlaneGeometry(3.4, 2.1), new THREE.MeshBasicMaterial({ color: "#061024", transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false, fog: false })); panel.position.z = -0.12; root.add(panel);
  const fm = emissiveGlow("#7fe7ff", 1.2);
  for (const [w, h, x, y] of [[3.4, 0.025, 0, 1.05], [3.4, 0.025, 0, -1.05], [0.025, 2.1, 1.7, 0], [0.025, 2.1, -1.7, 0]]) { const b = mesh(rbox(w, h, 0.02, 0.008), fm); b.position.set(x, y, -0.1); root.add(b); }
  // Haumea's silhouette (a dark oval with an icy rim) in front of the star's path
  const sil = mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshBasicMaterial({ color: "#0b1426", toneMapped: false, fog: false })); sil.scale.set(OC.half, OC.half * 0.55, 1); sil.position.set(0, OC.sy, 0.02); root.add(sil);
  const rim = mesh(new THREE.RingGeometry(0.96, 1.0, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color("#cfefff").multiplyScalar(1.3), toneMapped: false, fog: false })); rim.scale.copy(sil.scale); rim.position.set(0, OC.sy, 0.025); root.add(rim);
  const track = mesh(new THREE.PlaneGeometry(3.0, 0.008), holo("#ffffff", 0.25)); track.position.set(0, OC.sy, -0.01); root.add(track);
  const star = glowSprite(dot, "#fff2c0", 0.32); star.position.z = -0.02; star.userData.bill = false; root.add(star);
  const starGlow = glowSprite(dot, "#fff2c0", 0.12); starGlow.userData.bill = false; star.add(starGlow);
  const curveAt = (u: number) => { const x = (u - 0.5) * 3.0, h = 1 / (1 + Math.exp((Math.abs(x) - OC.half) * 40)); return V(x, OC.base - OC.dip * h, 0.03); };
  const pts = Array.from({ length: 220 }, (_, i) => curveAt(i / 219));
  root.add(tube(pts, 0.012, glowLine("#ffd34a", 1.5), false, 440));
  const axis = mesh(new THREE.PlaneGeometry(3.0, 0.006), holo("#7fe7ff", 0.35)); axis.position.set(0, OC.base - OC.dip - 0.12, 0); root.add(axis);
  const marker = mesh(sphere(0.045, 16, 12), emissiveGlow("#ffffff", 2)); root.add(marker);
  const starAt = (u: number) => V((u - 0.5) * 3.0, OC.sy, -0.02);
  const hidden = (u: number) => Math.abs((u - 0.5) * 3.0) < OC.half * 0.97;
  return { root, star, starGlow, marker, curveAt, starAt, hidden, panel };
};

// ---------------------------------------------------------------- THE WORLD
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; stars: THREE.Points; near: THREE.Points };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; hau: Haumea; cut: Cut; alt: Cut; cmp: Compare; map: SysMap; scope: Scope; earth: Earth; field: Field; moons: Moons; occ: Occult; clock: Clock; obs: Observatory; pod: Pod; sunLamp: THREE.Mesh; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#0b1030"), 300, 600); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff1d8", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 9, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#7fe7ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffc98a", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe0ff", "#1a1a3a", 0.8); scene.add(fill);
  const r = rand(4340), dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const hau = buildHaumea(); scene.add(hau.root);
  const cut = buildCut(TWO); scene.add(cut.root);
  const alt = buildCut(THREE_L); scene.add(alt.root);
  const cmp = buildCompare(); scene.add(cmp.root);
  const map = buildMap(dot); scene.add(map.root);
  const scope = buildScope(); scene.add(scope.root);
  const earth = buildEarth(); scene.add(earth.root);
  const field = buildField(dot); scene.add(field.root);
  const moons = buildMoons(dot); scene.add(moons.root);
  const occ = buildOccult(dot); scene.add(occ.root);
  const clock = buildClock("#7fe7ff"); scene.add(clock.root);
  const obs = buildObservatory(galaxyTexture(43, [180, 210, 255])); scene.add(obs.root);
  obs.display.visible = false; obs.beam.visible = false; obs.projector.visible = false;
  const pod = buildPod(dot); scene.add(pod.root);
  // a distant Sun: a small bright disc with a halo (the far Kuiper-Belt Sun is a bright star-like point)
  const sunLamp = mesh(sphere(1, 32, 20), emissiveGlow("#fff0c8", 2.4)); sunLamp.add(haloCard("#ffd38a", 9, 0.5)); scene.add(sunLamp);
  const NT = 1800, tp = new Float32Array(NT * 3), tc = new Float32Array(NT * 3), sc = new THREE.Color();
  for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 250 + r() * 40; tp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d], i * 3);
    sc.set(["#ffffff", "#cfe0ff", "#ffe8c8", "#d8d0ff"][i % 4]).multiplyScalar(0.5 + 0.5 * r()); tc.set([sc.r, sc.g, sc.b], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(tp, 3)); sg.setAttribute("color", new THREE.BufferAttribute(tc, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, map: dot, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  const NN = 1400, np = new Float32Array(NN * 3); for (let i = 0; i < NN; i++) np.set([(r() - 0.5) * 60, (r() - 0.5) * 40, -r() * 60 + 14], i * 3);
  const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(np, 3));
  const near = new THREE.Points(ng, new THREE.PointsMaterial({ size: 0.06, sizeAttenuation: true, map: dot, color: "#e8f0ff", transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(near);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, hau, cut, alt, cmp, map, scope, earth, field, moons, occ, clock, obs, pod, sunLamp, props: { sparkles, rings, stars, near } };
};

export type Name = "mike" | "hau" | "cut" | "alt" | "cmp" | "map" | "scope" | "earth" | "field" | "moons" | "occ" | "clock" | "obs" | "pod" | "sunLamp" | "stars" | "near" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Exclude<Name, "rings">, THREE.Object3D> = { mike: w.mike.rig.root, hau: w.hau.root, cut: w.cut.root, alt: w.alt.root, cmp: w.cmp.root, map: w.map.root, scope: w.scope.root, earth: w.earth.root,
    field: w.field.root, moons: w.moons.root, occ: w.occ.root, clock: w.clock.root, obs: w.obs.root, pod: w.pod.root, sunLamp: w.sunLamp, stars: P.stars, near: P.near, sparkles: P.sparkles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const m of P.rings) m.visible = on.has("rings");
};
