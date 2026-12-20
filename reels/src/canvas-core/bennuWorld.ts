// THE WORLD of "NASA Found Life's Ingredients on an Asteroid!": characters and props built once (memo) and posed from
// the frame alone by bennu.ts.
//
//   Bennu        a dark, spinning-top-shaped rubble pile: an equatorial ridge, flattened poles, a surface crowded with
//                boulders of many sizes (a few brighter ones). Stylised, not a shape model.
//   Craft        a generic sample-return spacecraft (no logos): a gold-foil bus, two solar wings, a dish and a jointed
//                sampling arm with a round sampler head that touches the surface.
//   Capsule      a small return capsule (blunt heat shield, white back shell) under an orange-and-white parachute,
//                over a stylised desert of dunes and distant mesas.
//   Cleanroom    a pale sterile room: a sealed glass glovebox with two glove ports, three closed dishes of dark grains
//                inside, and a floating microscope display.
//   Grain        a big dark mineral grain the camera dives into; inside it, a conceptual display of phosphate groups
//                (an orange centre with four red beads) and small carbon groups (grey with white beads) that link up.
//                Abstract: no exact molecular structure is implied.
//   Link / Helix an abstract carbon-oxygen-phosphate link model on one projector, a separate DNA double-helix hologram
//                on another (orange phosphate beads along its backbones), and a glowing connector between them.
//   Chain / Cell three linked phosphate groups on one projector; a separate battery-like cell-energy model on another.
//   Parent body  a large ancient asteroid with a quarter cut away: glowing fractures that carry fluid, a brine pocket
//                that dries out and leaves pale mineral crystals behind.
//   Tray / Empty a tray of glowing ingredient models Mike holds; an empty cell outline beside it.
//   Planets      the early Earth (ocean, barren continents; from the Earth-day film) and today's Earth (from the waterfall
//                film); Mike's pod and the orbital observatory (from the Webb film).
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
import { buildPod, buildObservatory, galaxyTexture, type Pod, type Observatory } from "./webbWorld";
import { buildAncient, type Planet } from "./earthdayWorld";
import { buildGlobe, type Globe } from "./waterfallWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
export const haloM = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#d6f6ff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
const glowTex = (tex: THREE.Texture, color: THREE.ColorRepresentation, opacity = 0.6) => new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const at = <O extends THREE.Object3D>(o: O, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
const bill = (m: THREE.Mesh) => { m.userData.bill = true; return m; };
/** a strut between two points */
export const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
  const d = b.clone().sub(a), o = mesh(cyl(r, r, 1, 12), m); placeRod(o, a, b); void d; return o;
};
export const placeRod = (o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => {
  const d = b.clone().sub(a), L = Math.max(1e-4, d.length()); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.scale.set(1, L, 1);
};
/** a hologram projector: a low disc, a glowing ring and a faint beam */
const projector = (color: THREE.ColorRepresentation) => {
  const g = new THREE.Group();
  g.add(at(mesh(cyl(0.42, 0.48, 0.1, 48), glossy("#1a2c4a", 0.3)), 0, 0.05, 0));
  const ring = mesh(new THREE.TorusGeometry(0.43, 0.018, 8, 64), emissiveGlow(color, 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.1; g.add(ring);
  g.add(at(mesh(new THREE.CylinderGeometry(0.6, 0.42, 1.1, 48, 1, true), haloM(color, 0.05)), 0, 0.65, 0));
  shadowAll(g); return g;
};
/** a rock with noise-displaced vertices and vertex colours (smooth, merged) */
const rockGeo = (seed: number, detail: number, shape: (p: THREE.Vector3) => number, amp: number, cols: [string, string, string], speck = 0) => {
  const n = noise3(seed), r = rand(seed + 1);
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g);
  const pos = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(pos.count * 3), p = V(0, 0, 0), c = new THREE.Color(), A = new THREE.Color(cols[0]), B = new THREE.Color(cols[1]), C = new THREE.Color(cols[2]);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).normalize();
    const k = n(p.x * 2.2 + 5, p.y * 2.2 + 5, p.z * 2.2 + 5, 4), k2 = n(p.x * 9, p.y * 9, p.z * 9, 2);
    const R = shape(p) * (1 + amp * (k - 0.5) * 2 + amp * 0.35 * (k2 - 0.5));
    pos.setXYZ(i, p.x * R, p.y * R, p.z * R);
    c.copy(A).lerp(B, Math.min(1, Math.max(0, (k2 - 0.35) * 2.2))); if (speck && r() < speck) c.copy(C); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
};

// ---------------------------------------------------------------- Bennu
/** Bennu's stylised top shape: an equatorial ridge, flattened, slightly pointed poles */
export const bennuR = (p: THREE.Vector3) => { const lat = Math.asin(Math.max(-1, Math.min(1, p.y))); return 1 - 0.2 * Math.abs(p.y) + 0.07 * Math.exp(-((lat / 0.22) ** 2)); };
export type Bennu = { root: THREE.Group; spin: THREE.Group; body: THREE.Mesh };
const buildBennu = (): Bennu => {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  const body = mesh(rockGeo(3601, 6, bennuR, 0.035, ["#3a3734", "#5a544d", "#8a8378"], 0.03), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }));
  spin.add(body);
  const r = rand(3602), N = 420, bg = new THREE.IcosahedronGeometry(1, 1), bm = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
  const bould = new THREE.InstancedMesh(bg, bm, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), d = V(0, 0, 0), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    d.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); const s = 0.012 + 0.07 * r() ** 3.2;
    q.setFromEuler(new THREE.Euler(r() * TAU, r() * TAU, r() * TAU));
    m4.compose(d.clone().multiplyScalar(bennuR(d) * 0.985 + s * 0.3), q, V(s * (0.8 + 0.5 * r()), s * (0.6 + 0.4 * r()), s * (0.8 + 0.5 * r())));
    bould.setMatrixAt(i, m4); bould.setColorAt(i, c.set(r() < 0.08 ? "#b8ada0" : r() < 0.5 ? "#2c2a28" : "#4a4540"));
  }
  spin.add(bould); shadowAll(root);
  return { root, spin, body };
};

// ---------------------------------------------------------------- the sample-return spacecraft (generic)
export type Craft = { root: THREE.Group; arm: THREE.Group; head: THREE.Object3D; flash: THREE.Mesh };
const buildCraft = (dot: THREE.Texture): Craft => {
  const root = new THREE.Group(), foil = metal("#d9a441", 0.38), white = glossy("#eef2f5", 0.3), dark = glossy("#22313f", 0.3);
  root.add(mesh(rbox(0.62, 0.56, 0.62, 0.04), foil));
  root.add(at(mesh(rbox(0.64, 0.08, 0.64, 0.02), white), 0, 0.3, 0));
  const dish = mesh(new THREE.SphereGeometry(0.34, 32, 16, 0, TAU, 0, Math.PI * 0.32), white); dish.rotation.x = Math.PI; dish.position.y = 0.66; root.add(dish);
  root.add(at(mesh(cyl(0.03, 0.03, 0.3, 10), metal("#c8d0d8", 0.3)), 0, 0.46, 0));
  const cells = dataTex(48, 16, (d) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 48; x++) { const l = x % 8 < 1 || y % 8 < 1, c = l ? [150, 170, 190] : [24, 60, 130]; d.set([c[0], c[1], c[2], 255], (y * 48 + x) * 4); } });
  for (const s of [-1, 1]) {
    root.add(at(mesh(cyl(0.02, 0.02, 0.3, 8).rotateZ(Math.PI / 2), metal("#c8d0d8", 0.3)), s * 0.45, 0.05, 0));
    root.add(at(mesh(rbox(1.0, 0.025, 0.5, 0.01), new THREE.MeshPhysicalMaterial({ map: cells, roughness: 0.3, metalness: 0.3, clearcoat: 1 })), s * 1.08, 0.05, 0));
  }
  // the jointed sampling arm: pivots at the bus's lower front edge; rotation.x = 0 hangs it straight down
  const arm = new THREE.Group(); arm.position.set(0, -0.26, 0.22); root.add(arm);
  arm.add(at(mesh(cyl(0.025, 0.025, 1.3, 10), white), 0, -0.65, 0));
  for (const y of [-0.02, -0.66]) arm.add(at(mesh(sphere(0.045, 14, 10), dark), 0, y, 0));
  const head = new THREE.Group(); head.position.set(0, -1.34, 0); arm.add(head);
  head.add(mesh(cyl(0.13, 0.11, 0.09, 32), white)); head.add(at(mesh(new THREE.TorusGeometry(0.12, 0.015, 8, 32).rotateX(Math.PI / 2), foil), 0, -0.04, 0));
  const flash = bill(mesh(new THREE.PlaneGeometry(1.6, 1.6), glowTex(dot, "#ffe0b0", 0))); flash.position.y = -0.1; head.add(flash);
  shadowAll(root);
  return { root, arm, head, flash };
};

// ---------------------------------------------------------------- the return capsule, its parachute and the desert
export type Capsule = { root: THREE.Group; chute: THREE.Group };
const buildCapsule = (): Capsule => {
  const root = new THREE.Group();
  root.add(at(mesh(new THREE.ConeGeometry(0.3, 0.16, 40).rotateX(Math.PI), satin("#8a4a2a", 0.7)), 0, -0.08, 0));
  root.add(at(mesh(cyl(0.12, 0.29, 0.2, 40), glossy("#e8ecef", 0.35)), 0, 0.1, 0));
  root.add(at(mesh(cyl(0.06, 0.06, 0.04, 16), glossy("#c8d0d8", 0.3)), 0, 0.22, 0));
  const chute = new THREE.Group(); chute.position.y = 1.55; root.add(chute);
  const gores = dataTex(64, 8, (d) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 64; x++) { const c = Math.floor(x / 8) % 2 ? [255, 255, 255] : [255, 110, 40]; d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4); } });
  const can = mesh(new THREE.SphereGeometry(0.85, 48, 16, 0, TAU, 0, Math.PI * 0.42), new THREE.MeshPhysicalMaterial({ map: gores, roughness: 0.6, side: THREE.DoubleSide, sheen: 0.5, sheenColor: new THREE.Color("#ffffff") }));
  can.scale.set(1, 0.7, 1); chute.add(can);
  const rimY = 0.85 * Math.cos(Math.PI * 0.42) * 0.7, rimR = 0.85 * Math.sin(Math.PI * 0.42), lm = new THREE.MeshBasicMaterial({ color: "#e8e2d4" });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; chute.add(rod(V(Math.cos(a) * rimR, rimY, Math.sin(a) * rimR), V(0, -1.3, 0), 0.004, lm)); }
  shadowAll(root);
  return { root, chute };
};
const buildDesert = () => {
  const root = new THREE.Group(), n = noise3(3610), S = 120;
  const g = new THREE.PlaneGeometry(80, 80, S, S); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(pos.count * 3), c = new THREE.Color(), A = new THREE.Color("#e0a868"), B = new THREE.Color("#b87a48");
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = 0.6 * Math.sin(x * 0.25 + 2 * n(x * 0.05, z * 0.05, 1, 3)) * n(x * 0.04, z * 0.04, 2, 2) + 0.8 * n(x * 0.08, z * 0.08, 3, 3);
    pos.setY(i, h); c.copy(A).lerp(B, Math.min(1, Math.max(0, n(x * 0.3, z * 0.3, 4, 2) * 1.4 - 0.4))); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const ground = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); ground.receiveShadow = true; root.add(ground);
  const r = rand(3611);
  for (let i = 0; i < 7; i++) { const w = 3 + r() * 5, h = 1.5 + r() * 2.5, m = mesh(rbox(w, h, 2 + r() * 2, 0.4), satin("#a8603c", 0.9)); m.position.set(-25 + i * 8 + r() * 3, h / 2, -32 - r() * 8); root.add(m); }
  return root;
};

// ---------------------------------------------------------------- the cleanroom and its sealed glovebox
export type Cleanroom = { root: THREE.Group; box: THREE.Group; dishes: THREE.Group[]; display: THREE.Group; grainDisc: THREE.Mesh; sample: THREE.Vector3 };
const buildCleanroom = (dot: THREE.Texture): Cleanroom => {
  const root = new THREE.Group(), r = rand(3620);
  const tiles = dataTex(64, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const l = x % 32 < 1 || y % 32 < 1, c = l ? [150, 170, 186] : [206, 218, 228]; d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4); } });
  tiles.repeat.set(10, 6);
  const floor = mesh(new THREE.PlaneGeometry(20, 12), new THREE.MeshPhysicalMaterial({ map: tiles, roughness: 0.35, clearcoat: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  root.add(at(mesh(new THREE.PlaneGeometry(20, 8), satin("#b9cfe0", 0.6)), 0, 4, -2.6));
  for (const x of [-3.2, 3.2]) root.add(at(mesh(rbox(0.08, 3.4, 0.04, 0.02), emissiveGlow("#9ff0ff", 0.8)), x, 2.0, -2.55));
  root.add(at(mesh(rbox(5.0, 0.06, 0.06, 0.02), emissiveGlow("#e8fbff", 0.9)), 0, 3.4, -2.55));
  // the table and the glovebox (front glass faces +z)
  const box = new THREE.Group(); box.position.set(0.25, 0, -0.6); root.add(box);
  box.add(at(mesh(rbox(1.9, 0.07, 1.0, 0.03), satin("#e8eef2", 0.4)), 0, 0.5, 0));
  for (const [x, z] of [[-0.85, -0.42], [0.85, -0.42], [-0.85, 0.42], [0.85, 0.42]]) box.add(at(mesh(cyl(0.03, 0.03, 0.5, 10), metal("#c8d0d8", 0.3)), x, 0.25, z));
  const steel = metal("#d8e0e6", 0.3), W = 1.7, H = 0.75, D = 0.8, y0 = 0.54;
  for (const [w, h, d, x, y, z] of [[W, 0.04, D, 0, y0 + H, 0], [0.04, H, D, -W / 2, y0 + H / 2, 0], [0.04, H, D, W / 2, y0 + H / 2, 0], [W, H, 0.04, 0, y0 + H / 2, -D / 2]] as number[][]) box.add(at(mesh(rbox(w, h, d, 0.01), steel), x, y, z));
  box.add(at(mesh(new THREE.PlaneGeometry(W - 0.04, H), glassMat(0.12, "#e0f8ff")), 0, y0 + H / 2, D / 2));
  for (const [x, w] of [[0, W], [-W / 2, 0.04], [W / 2, 0.04]] as number[][]) box.add(at(mesh(rbox(w, 0.04, 0.04, 0.01), steel), x, y0 + H, D / 2));
  box.add(at(mesh(rbox(W, 0.05, 0.05, 0.01), steel), 0, y0, D / 2));
  for (const x of [-0.45, 0.45]) {
    const port = mesh(new THREE.TorusGeometry(0.12, 0.025, 10, 40), dark()); port.position.set(x, y0 + 0.3, D / 2 + 0.01); box.add(port);
    const glove = mesh(new THREE.CapsuleGeometry(0.08, 0.3, 8, 16).rotateX(Math.PI / 2), satin("#2a2f3a", 0.8)); glove.position.set(x, y0 + 0.28, D / 2 - 0.2); box.add(glove);
  }
  box.add(at(mesh(rbox(W * 0.8, 0.02, 0.04, 0.01), emissiveGlow("#ffffff", 1.2)), 0, y0 + H - 0.05, -0.2));
  // three sealed dishes of dark grains on a tray
  box.add(at(mesh(rbox(1.1, 0.03, 0.4, 0.01), glossy("#cfd8e0", 0.3)), 0, y0 + 0.03, -0.05));
  const dishes: THREE.Group[] = [], gg = new THREE.IcosahedronGeometry(1, 0), gm = new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true, color: "#2c2826" });
  for (let k = 0; k < 3; k++) {
    const dsh = new THREE.Group(); dsh.position.set(-0.36 + k * 0.36, y0 + 0.05, -0.05); box.add(dsh); dishes.push(dsh);
    dsh.add(at(mesh(cyl(0.14, 0.14, 0.05, 40, ), glassMat(0.25, "#e8fbff")), 0, 0.025, 0));
    dsh.add(at(mesh(cyl(0.145, 0.145, 0.012, 40), glassMat(0.3, "#e8fbff")), 0, 0.058, 0));
    const gr = new THREE.InstancedMesh(gg, gm, 22), m4 = new THREE.Matrix4();
    for (let i = 0; i < 22; i++) { const a = r() * TAU, rr = Math.sqrt(r()) * 0.11, s = 0.012 + 0.02 * r(); m4.compose(V(Math.cos(a) * rr, 0.012 + s * 0.5, Math.sin(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), V(s, s * 0.7, s)); gr.setMatrixAt(i, m4); }
    dsh.add(gr);
  }
  // the floating microscope display: a round zoom of one grain
  const display = new THREE.Group(); display.position.set(-1.25, 1.65, -0.9); root.add(display);
  display.add(mesh(new THREE.CircleGeometry(0.42, 64), new THREE.MeshBasicMaterial({ color: "#0a1a2c", transparent: true, opacity: 0.85 })));
  const grainTex = dataTex(128, 128, (d) => { const n = noise3(3621); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = x / 64 - 1, v = y / 64 - 1, rr = Math.hypot(u * 1.1, v) + 0.25 * (n(u * 2, v * 2, 1, 3) - 0.5), k = n(u * 6, v * 6, 2, 3), inside = rr < 0.62;
    const c = inside ? (k > 0.7 ? [210, 190, 160] : [60 + 50 * k, 54 + 44 * k, 50 + 40 * k]) : [10, 26, 44]; d.set([c[0], c[1], c[2], 255], (y * 128 + x) * 4); } });
  const grainDisc = mesh(new THREE.CircleGeometry(0.38, 64), new THREE.MeshBasicMaterial({ map: grainTex, toneMapped: false })); grainDisc.position.z = 0.005; display.add(grainDisc);
  display.add(at(mesh(new THREE.TorusGeometry(0.42, 0.015, 8, 96), emissiveGlow("#7fe7ff", 1.2)), 0, 0, 0.01));
  display.add(at(bill(mesh(new THREE.PlaneGeometry(1.4, 1.4), glowTex(dot, "#7fe7ff", 0.18))), 0, 0, -0.02));
  shadowAll(root); floor.castShadow = false;
  return { root, box, dishes, display, grainDisc, sample: V(0.25, y0 + 0.12, -0.65) };
};
const dark = () => glossy("#22313f", 0.3);

// ---------------------------------------------------------------- molecule icons (abstract)
const P_COL = "#ff9a3a", O_COL = "#ff5a6a", C_COL = "#5d6470", H_COL = "#f4f6f8";
const TETRA = [V(1, 1, 1), V(1, -1, -1), V(-1, 1, -1), V(-1, -1, 1)].map((v) => v.normalize());
/** a phosphate group: an orange centre and four red beads; returns the group and its bead positions */
export const phosphate = (s = 1, glow = 0.35) => {
  const g = new THREE.Group(), core = mesh(sphere(0.13 * s), glossy(P_COL, 0.25)); (core.material as THREE.MeshPhysicalMaterial).emissive = new THREE.Color(P_COL); (core.material as THREE.MeshPhysicalMaterial).emissiveIntensity = glow; g.add(core);
  const beads = TETRA.map((d) => { const b = mesh(sphere(0.075 * s, 20, 14), glossy(O_COL, 0.25)); b.position.copy(d).multiplyScalar(0.2 * s); g.add(b); g.add(rod(V(0, 0, 0), d.clone().multiplyScalar(0.2 * s), 0.025 * s, glossy("#f0e0d0", 0.3))); return b; });
  g.userData.core = core; return { g, core, beads };
};
/** a small carbon group: a grey centre with three white beads */
export const carbon = (s = 1) => {
  const g = new THREE.Group(); g.add(mesh(sphere(0.11 * s), glossy(C_COL, 0.3)));
  for (const d of TETRA.slice(1)) { const b = mesh(sphere(0.055 * s, 16, 12), glossy(H_COL, 0.25)); b.position.copy(d).multiplyScalar(0.17 * s); g.add(b); g.add(rod(V(0, 0, 0), d.clone().multiplyScalar(0.17 * s), 0.02 * s, glossy("#f0e0d0", 0.3))); }
  return g;
};

// ---------------------------------------------------------------- the grain and the conceptual molecule display
export type Grain = { root: THREE.Group; rock: THREE.Mesh; inside: THREE.Group; phos: THREE.Group[]; carbs: THREE.Group[]; links: THREE.Mesh[]; glints: THREE.InstancedMesh };
const buildGrain = (dot: THREE.Texture): Grain => {
  const root = new THREE.Group();
  const rock = mesh(rockGeo(3630, 4, () => 1, 0.18, ["#2e2a27", "#5a5048", "#e8dcc0"], 0.04), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, transparent: true, opacity: 1 }));
  rock.scale.set(1.25, 1.0, 1.1); root.add(rock);
  const r = rand(3631), glints = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: "#fff2d0", toneMapped: false, transparent: true, opacity: 1 }), 40), m4 = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) { const d = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(), s = 0.01 + 0.02 * r(); m4.compose(d.multiply(V(1.25, 1, 1.1)).multiplyScalar(1.02), new THREE.Quaternion(), V(s, s, s)); glints.setMatrixAt(i, m4); }
  root.add(glints);
  const inside = new THREE.Group(); root.add(inside);
  inside.add(bill(mesh(new THREE.PlaneGeometry(3.4, 3.4), glowTex(dot, "#6a4a9a", 0.35))));
  const phos: THREE.Group[] = [], carbs: THREE.Group[] = [], links: THREE.Mesh[] = [], lm = emissiveGlow("#ffe08a", 1.4);
  for (let i = 0; i < 3; i++) { const p = phosphate(1, 0.5).g; inside.add(p); phos.push(p); const c = carbon(1); inside.add(c); carbs.push(c); const l = mesh(cyl(0.03, 0.03, 1, 12), lm); inside.add(l); links.push(l); }
  return { root, rock, inside, phos, carbs, links, glints };
};

// ---------------------------------------------------------------- the link model and the DNA helix hologram
export type LinkModel = { root: THREE.Group; proj: THREE.Group; model: THREE.Group; carb: THREE.Group; phos: THREE.Group; bond: THREE.Mesh; bondAt: THREE.Vector3 };
const buildLink = (): LinkModel => {
  const root = new THREE.Group(), proj = projector("#ffd36a"); root.add(proj);
  const model = new THREE.Group(); model.position.y = 1.15; root.add(model);
  const carb = carbon(1.5); carb.position.set(-0.42, 0, 0); model.add(carb);
  const ph = phosphate(1.5, 0.4); ph.g.position.set(0.38, 0, 0); model.add(ph.g);
  const ox = mesh(sphere(0.1), glossy(O_COL, 0.25)); ox.position.set(-0.05, 0.02, 0); model.add(ox);
  model.add(rod(V(-0.42, 0, 0), V(-0.05, 0.02, 0), 0.03, glossy("#f0e0d0", 0.3)));
  const bond = rod(V(-0.05, 0.02, 0), V(0.38, 0, 0), 0.045, emissiveGlow("#ffe08a", 1.4)); model.add(bond);
  return { root, proj, model, carb, phos: ph.g, bond, bondAt: V(0.16, 1.16, 0) };
};
export type Helix = { root: THREE.Group; proj: THREE.Group; body: THREE.Group; backbone: THREE.Mesh[] };
const buildHelix = (): Helix => {
  const root = new THREE.Group(), proj = projector("#7fe7ff"); root.add(proj);
  const body = new THREE.Group(); body.position.y = 0.35; root.add(body);
  const backbone: THREE.Mesh[] = [], pm = emissiveGlow(P_COL, 1.1), sm = emissiveGlow("#7fe7ff", 0.9), cols = ["#ff8fb0", "#5fe39a", "#ffd34a", "#5ab4ff"];
  const N = 20, R = 0.32, Hh = 1.7;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), a = t * TAU * 1.6, y = t * Hh;
    for (const s of [0, Math.PI]) {
      const p = V(Math.cos(a + s) * R, y, Math.sin(a + s) * R), bead = mesh(sphere(i % 2 ? 0.045 : 0.055, 14, 10), i % 2 ? sm : pm); bead.position.copy(p); body.add(bead); if (i % 2 === 0) backbone.push(bead);
      if (i < N - 1) { const t2 = (i + 1) / (N - 1), a2 = t2 * TAU * 1.6; body.add(rod(p, V(Math.cos(a2 + s) * R, t2 * Hh, Math.sin(a2 + s) * R), 0.012, sm)); }
    }
    if (i % 2) { const A = V(Math.cos(a) * R, y, Math.sin(a) * R), B = V(Math.cos(a + Math.PI) * R, y, Math.sin(a + Math.PI) * R), M = A.clone().lerp(B, 0.5);
      body.add(rod(A, M, 0.02, emissiveGlow(cols[i % 4], 1)), rod(M, B, 0.02, emissiveGlow(cols[(i + 2) % 4], 1))); }
  }
  return { root, proj, body, backbone };
};

// ---------------------------------------------------------------- the phosphate chain and the cell-energy model
export type Chain = { root: THREE.Group; proj: THREE.Group; cores: THREE.Mesh[]; links: THREE.Mesh[]; model: THREE.Group };
const buildChain = (): Chain => {
  const root = new THREE.Group(), proj = projector("#ff9a3a"); root.add(proj);
  const model = new THREE.Group(); model.position.y = 1.15; root.add(model);
  const cores: THREE.Mesh[] = [], links: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const p = phosphate(1.25, 0.2); p.g.position.set(-0.56 + i * 0.56, 0, 0); p.g.rotation.set(0.3 * i, 0.7 * i, 0); model.add(p.g); cores.push(p.core); }
  for (let i = 0; i < 2; i++) { const l = rod(V(-0.56 + i * 0.56 + 0.16, 0, 0), V(-0.56 + (i + 1) * 0.56 - 0.16, 0, 0), 0.04, emissiveGlow("#ffe08a", 1.3)); model.add(l); links.push(l); }
  return { root, proj, cores, links, model };
};
export type Battery = { root: THREE.Group; proj: THREE.Group; bars: THREE.Mesh[]; bolt: THREE.Mesh };
const buildBattery = (): Battery => {
  const root = new THREE.Group(), proj = projector("#5fe39a"); root.add(proj);
  const body = new THREE.Group(); body.position.y = 1.1; root.add(body);
  body.add(mesh(new THREE.CapsuleGeometry(0.26, 0.55, 12, 32), glassMat(0.22, "#d8fff0")));
  body.add(at(mesh(cyl(0.1, 0.1, 0.1, 24), metal("#c8d0d8", 0.25)), 0, 0.6, 0));
  const bars: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const b = mesh(rbox(0.32, 0.12, 0.32, 0.03), emissiveGlow("#5fe39a", 1.2)); b.position.y = -0.3 + i * 0.17; body.add(b); bars.push(b); }
  const bs = new THREE.Shape(); bs.moveTo(0.02, 0.2); bs.lineTo(-0.09, -0.01); bs.lineTo(0.0, -0.01); bs.lineTo(-0.03, -0.2); bs.lineTo(0.1, 0.03); bs.lineTo(0.01, 0.03); bs.lineTo(0.06, 0.2); bs.lineTo(0.02, 0.2);
  const bolt = mesh(new THREE.ShapeGeometry(bs), new THREE.MeshBasicMaterial({ color: "#ffe066", toneMapped: false, side: THREE.DoubleSide })); bolt.position.set(0, 0.05, 0.3); body.add(bolt);
  return { root, proj, bars, bolt };
};

// ---------------------------------------------------------------- the ancient parent body, cut away
export type Parent = { root: THREE.Group; flows: THREE.InstancedMesh; curves: THREE.CatmullRomCurve3[]; pocket: THREE.Mesh; crystals: THREE.Mesh[]; pocketAt: THREE.Vector3 };
const buildParent = (): Parent => {
  const root = new THREE.Group(), n = noise3(3640);
  const stex = dataTex(256, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const k = n(x / 18, y / 18, 1, 4), c = [70 + 60 * k, 58 + 46 * k, 52 + 36 * k]; d.set([c[0], c[1], c[2], 255], (y * 256 + x) * 4); } });
  const shell = mesh(new THREE.SphereGeometry(1, 96, 64, Math.PI, Math.PI * 1.5), new THREE.MeshStandardMaterial({ map: stex, roughness: 0.9, side: THREE.DoubleSide })); root.add(shell);
  const ftex = dataTex(256, 256, (d) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 128 - 1, v = y / 128 - 1, rr = Math.hypot(u, v), k = n(u * 5, v * 5, 2, 4), band = 0.5 + 0.5 * Math.sin(rr * 18 + k * 4);
    const c = [92 + 50 * k + 18 * band, 72 + 40 * k + 10 * band, 62 + 30 * k]; d.set([c[0], c[1], c[2], 255], (y * 256 + x) * 4); } });
  const faceM = new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.85, side: THREE.DoubleSide });
  const fA = mesh(new THREE.CircleGeometry(1, 96, -Math.PI / 2, Math.PI), faceM); fA.rotation.y = -Math.PI / 2; root.add(fA);   // plane x = 0, z > 0
  const fB = mesh(new THREE.CircleGeometry(1, 96, -Math.PI / 2, Math.PI), faceM); root.add(fB);                                 // plane z = 0, x > 0
  const curves = [
    [V(0.08, 0.75, 0.004), V(0.3, 0.45, 0.004), V(0.25, 0.1, 0.004), V(0.45, -0.2, 0.004)],
    [V(0.85, 0.2, 0.004), V(0.6, 0.05, 0.004), V(0.45, -0.2, 0.004)],
    [V(0.1, -0.7, 0.004), V(0.3, -0.45, 0.004), V(0.45, -0.2, 0.004)],
    [V(0.004, 0.5, 0.15), V(0.004, 0.2, 0.4), V(0.004, -0.1, 0.55), V(0.004, -0.45, 0.7)],
  ].map((pts) => new THREE.CatmullRomCurve3(pts));
  const fm = emissiveGlow("#62d8ff", 1.0);
  for (const c of curves) root.add(mesh(new THREE.TubeGeometry(c, 64, 0.018, 8, false), fm));
  const flows = new THREE.InstancedMesh(sphere(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: "#bff4ff", toneMapped: false }), 60); root.add(flows);
  const pocketAt = V(0.45, -0.2, 0.02);
  const pocket = mesh(sphere(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: "#3aa8ff", roughness: 0.1, transparent: true, opacity: 0.75, emissive: new THREE.Color("#1a6aff"), emissiveIntensity: 0.6, clearcoat: 1 }));
  pocket.position.copy(pocketAt); root.add(pocket);
  const r = rand(3641), crystals: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) { const cm = new THREE.MeshPhysicalMaterial({ color: i % 3 ? "#f4f0e8" : "#ffd9a0", roughness: 0.15, clearcoat: 1, emissive: new THREE.Color("#fff0d0"), emissiveIntensity: 0.3 });
    const c = mesh(new THREE.OctahedronGeometry(1, 0), cm), a = r() * TAU, rr = Math.sqrt(r()); c.position.set(pocketAt.x + Math.cos(a) * 0.2 * rr, pocketAt.y + Math.sin(a) * 0.12 * rr, 0.02 + 0.02 * r()); c.rotation.set(r() * 6, r() * 6, r() * 6); c.userData.s = 0.02 + 0.03 * r(); root.add(c); crystals.push(c); }
  shadowAll(root);
  return { root, flows, curves, pocket, crystals, pocketAt };
};

// ---------------------------------------------------------------- ingredients tray and an empty cell outline
export type Tray = { root: THREE.Group };
const buildTray = (): Tray => {
  const root = new THREE.Group();
  root.add(mesh(rbox(0.62, 0.03, 0.4, 0.015), glossy("#20324e", 0.3)));
  root.add(at(mesh(rbox(0.64, 0.04, 0.42, 0.02), emissiveGlow("#ffd36a", 0.6)), 0, -0.01, 0));
  const a = phosphate(0.6, 0.6).g; a.position.set(-0.17, 0.11, 0.02); root.add(a);
  const b = carbon(0.7); b.position.set(0.02, 0.09, -0.06); root.add(b);
  for (let i = 0; i < 3; i++) { const p = phosphate(0.38, 0.6).g; p.position.set(0.12 + i * 0.09, 0.07, 0.1); root.add(p); }
  return { root };
};
export type EmptyCell = { root: THREE.Group; proj: THREE.Group; skin: THREE.Mesh; ring: THREE.Mesh };
const buildEmptyCell = (): EmptyCell => {
  const root = new THREE.Group(), proj = projector("#c9a0ff"); root.add(proj);
  const skin = mesh(sphere(0.5, 48, 32), fresnel("#c9a0ff", 0.9, 2.2)); skin.position.y = 1.15; skin.scale.set(1.15, 0.9, 1); root.add(skin);
  const dash = new THREE.Group(); dash.position.y = 1.15; root.add(dash);
  for (let i = 0; i < 24; i++) { const a0 = (i / 24) * TAU, d = mesh(new THREE.TorusGeometry(0.62, 0.01, 6, 8, TAU / 48), emissiveGlow("#e8d0ff", 1.2)); d.rotation.z = a0; dash.add(d); }
  dash.scale.set(1.15, 0.9, 1);
  const ring = dash.children[0] as THREE.Mesh;
  return { root, proj, skin, ring };
};

// ---------------------------------------------------------------- the world
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; stars: THREE.Points; near: THREE.Points; icons: THREE.Group; dots: THREE.InstancedMesh };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; bennu: Bennu; craft: Craft; capsule: Capsule; desert: THREE.Group; clean: Cleanroom; grain: Grain; link: LinkModel; helix: Helix; chain: Chain; battery: Battery; parent: Parent;
  tray: Tray; cell: EmptyCell; pod: Pod; obs: Observatory; early: Planet; earth: Globe; studio: THREE.Group; props: Props };
const buildStudio = () => {
  const root = new THREE.Group();
  const gridT = dataTex(128, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const l = x % 32 < 2 || y % 32 < 2, c = l ? [50, 80, 140] : [12, 18, 40]; d.set([c[0], c[1], c[2], 255], (y * 128 + x) * 4); } }); gridT.repeat.set(16, 16);
  const floor = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({ map: gridT, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; floor.receiveShadow = true; root.add(floor);
  return root;
};
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#0b1030"), 200, 400); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff1d8", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 9, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#9fe8ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#c9a8ff", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe0ff", "#1a1a3a", 0.8); scene.add(fill);
  const r = rand(3600), dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const bennu = buildBennu(); scene.add(bennu.root);
  const craft = buildCraft(dot); scene.add(craft.root);
  const capsule = buildCapsule(); scene.add(capsule.root);
  const desert = buildDesert(); scene.add(desert);
  const clean = buildCleanroom(dot); scene.add(clean.root);
  const grain = buildGrain(dot); scene.add(grain.root);
  const link = buildLink(); scene.add(link.root);
  const helix = buildHelix(); scene.add(helix.root);
  const chain = buildChain(); scene.add(chain.root);
  const battery = buildBattery(); scene.add(battery.root);
  const parent = buildParent(); scene.add(parent.root);
  const tray = buildTray(); scene.add(tray.root);
  const cell = buildEmptyCell(); scene.add(cell.root);
  const pod = buildPod(dot); scene.add(pod.root);
  const obs = buildObservatory(galaxyTexture(11, [190, 200, 255])); scene.add(obs.root);
  obs.display.visible = false; obs.projector.visible = false; obs.beam.visible = false;
  const early = buildAncient(); scene.add(early.root);
  early.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) { m.transparent = true; m.userData.base = (m as THREE.MeshBasicMaterial).opacity ?? 1; } });
  const earth = buildGlobe({ wrapFix: true }); scene.add(earth.root);
  for (const o of [earth.strait, earth.overflow, earth.deep, earth.surface]) o.visible = false;
  { // weld the globe's wrap seam: the u=1 column copies the u=0 column, and both share one averaged normal (no crack, no shading line)
    const g = earth.ball.geometry as THREE.BufferGeometry, p = g.attributes.position, n = g.attributes.normal, WS = 384, HS = 192, a = new THREE.Vector3(), c = new THREE.Vector3();
    for (let iy = 0; iy <= HS; iy++) { const i0 = iy * (WS + 1), i1 = i0 + WS; p.setXYZ(i1, p.getX(i0), p.getY(i0), p.getZ(i0)); }
    g.computeVertexNormals();
    for (let iy = 0; iy <= HS; iy++) { const i0 = iy * (WS + 1), i1 = i0 + WS; a.fromBufferAttribute(n, i0).add(c.fromBufferAttribute(n, i1)).normalize(); n.setXYZ(i0, a.x, a.y, a.z); n.setXYZ(i1, a.x, a.y, a.z); }
    p.needsUpdate = true; n.needsUpdate = true; }
  const studio = buildStudio(); scene.add(studio);
  const NT = 1800, tp = new Float32Array(NT * 3), tc = new Float32Array(NT * 3), sc = new THREE.Color();
  for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 150 + r() * 40; tp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d], i * 3);
    sc.set(["#ffffff", "#cfe0ff", "#ffe8c8", "#ffd0f0"][i % 4]).multiplyScalar(0.5 + 0.5 * r()); tc.set([sc.r, sc.g, sc.b], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(tp, 3)); sg.setAttribute("color", new THREE.BufferAttribute(tc, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, map: dot, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  const NN = 1400, np = new Float32Array(NN * 3);
  for (let i = 0; i < NN; i++) np.set([(r() - 0.5) * 60, (r() - 0.5) * 40, -r() * 60 + 14], i * 3);
  const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(np, 3));
  const near = new THREE.Points(ng, new THREE.PointsMaterial({ size: 0.07, sizeAttenuation: true, map: dot, color: "#e8f0ff", transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(near);
  // the holographic molecule icons of the opening (an orange phosphate, a grey carbon group, a ring)
  const icons = new THREE.Group(); scene.add(icons);
  for (let i = 0; i < 5; i++) { const ic = i % 2 ? carbon(0.8) : phosphate(0.8, 0.8).g; const halo = bill(mesh(new THREE.PlaneGeometry(0.7, 0.7), glowTex(dot, i % 2 ? "#7fe7ff" : "#ffb060", 0.35))); ic.add(halo); icons.add(ic); }
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  const dots = new THREE.InstancedMesh(sphere(0.028, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffe08a", toneMapped: false }), 48); scene.add(dots);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, bennu, craft, capsule, desert, clean, grain, link, helix, chain, battery, parent, tray, cell, pod, obs, early, earth, studio, props: { sparkles, rings, stars, near, icons, dots } };
};

export type Name = "mike" | "bennu" | "craft" | "capsule" | "desert" | "clean" | "grain" | "link" | "helix" | "chain" | "battery" | "parent" | "tray" | "cell" | "pod" | "obs" | "early" | "earth" | "studio" | "stars" | "near" | "icons" | "dots" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, bennu: w.bennu.root, craft: w.craft.root, capsule: w.capsule.root, desert: w.desert, clean: w.clean.root, grain: w.grain.root, link: w.link.root, helix: w.helix.root,
    chain: w.chain.root, battery: w.battery.root, parent: w.parent.root, tray: w.tray.root, cell: w.cell.root, pod: w.pod.root, obs: w.obs.root, early: w.early.root, earth: w.earth.root, studio: w.studio,
    stars: P.stars, near: P.near, icons: P.icons, dots: P.dots, sparkles: P.sparkles, rings: P.rings[0] };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const m of P.rings) m.visible = on.has("rings");
};
