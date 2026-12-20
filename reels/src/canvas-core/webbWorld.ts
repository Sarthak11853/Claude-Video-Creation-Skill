// THE WORLD of "Webb May Have Found the First Stars!": characters and props built once (memo) and posed from the
// frame alone by webb.ts.
//
//   Webb         a recognisable, stylised James Webb Space Telescope: 18 gold hexagonal mirror segments in columns
//                of 3-4-4-4-3 around an empty centre (flat-topped hexes, a gently concave dish), a dark backplane, a
//                small secondary mirror on three struts, a five-layer silver-violet sunshield (an elongated hexagon
//                about three times the mirror's width) and the spacecraft bus with its solar panel below. No logos.
//   Pod          Mike's fictional little spacecraft: a teal capsule, a glass dome he sits in, small solar wings and
//                soft blue thrusters (it never touches Webb).
//   Observatory  inside an orbital observatory: a round window onto the stars, a hologram projector and a floating
//                telescope display with a faint galaxy.
//   Deep field   a hologram panel of many tiny galaxies; Hebe is one compact pink-white-blue patch with a ring.
//   Timeline     a symbolic tunnel through time: an early hot universe that glows everywhere (no explosion into
//                empty space), cooling and expanding into gas clouds and then small young galaxies.
//   Birth        a miniature simulation: a hydrogen (pink) and helium (gold) gas cloud collapses into blue-white stars.
//   Scale        a balance: one blue-white massive star against a heap of one hundred small golden suns (mass,
//                not size: the star is drawn no bigger than the heap).
//   Spectrometer a beam from the galaxy enters a stylised box with a prism and leaves as a false-colour rainbow;
//                a screen draws an abstract spectrum with two emission peaks.
//   Supernova    a distant, non-graphic glowing shell and coloured debris that dissolve into a new star, a dusty
//                disk and a small rocky planet.
//   Models       three hologram models on pedestals: ordinary stars, a black hole, first-generation stars.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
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
const glowTex = (tex: THREE.Texture, color: THREE.ColorRepresentation, opacity = 0.6) => new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
const bill = (m: THREE.Mesh) => { m.userData.bill = true; return m; };
/** a strut between two points */
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
  const d = b.clone().sub(a), g = cyl(r, r, d.length(), 10), o = mesh(g, m);
  o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o;
};

/** a soft two-armed spiral galaxy (white core, tinted arms), alpha = brightness, for additive planes */
export const galaxyTexture = (seed: number, tint: [number, number, number] = [170, 200, 255]) => {
  const S = 128, n = noise3(seed);
  return dataTex(S, S, (d) => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x / (S - 1)) * 2 - 1, v = (y / (S - 1)) * 2 - 1, r = Math.hypot(u, v * 1.0), th = Math.atan2(v, u);
      const core = Math.exp(-(r * r) / 0.012);
      let arm = 0; for (const k of [0, Math.PI]) { const dd = Math.sin((th - 2.6 * Math.log(r + 0.04) + k) / 1); arm += Math.exp(-((1 - dd) * (1 - dd)) * 3.2); }
      const tex = 0.75 + 0.5 * n(u * 6, v * 6, seed, 3);
      const b = Math.min(1, core * 1.2 + arm * 0.32 * Math.exp(-r / 0.32) * tex) * Math.max(0, 1 - r * r);
      const w = core / (core + 0.25);
      d.set([255 * w + tint[0] * (1 - w), 255 * w + tint[1] * (1 - w), 255 * w + tint[2] * (1 - w), Math.round(255 * b)], (y * S + x) * 4);
    }
  });
};

// ---------------------------------------------------------------- the James Webb Space Telescope (stylised)
export type Webb = { root: THREE.Group; mirror: THREE.Group; segs: THREE.Mesh[]; shield: THREE.Group };
const buildWebb = (): Webb => {
  const root = new THREE.Group(), mirror = new THREE.Group(); root.add(mirror);
  const gold = new THREE.MeshPhysicalMaterial({ color: "#ffcb52", metalness: 0.9, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, emissive: new THREE.Color("#7a4c00"), emissiveIntensity: 0.45 });
  const dark = satin("#23262f", 0.6), frameM = metal("#2c3038", 0.4), silver = metal("#c8ccd6", 0.3);
  const s = 0.25, hexG = cyl(s * 0.955, s * 0.955, 0.04, 6); hexG.rotateX(Math.PI / 2); hexG.rotateZ(Math.PI / 6);   // flat-topped hexes
  const segs: THREE.Mesh[] = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
    const sd = -q - r; if (Math.max(Math.abs(q), Math.abs(r), Math.abs(sd)) > 2 || (q === 0 && r === 0)) continue;
    const x = s * 1.5 * q, y = s * Math.sqrt(3) * (r + q / 2), z = 0.09 * (x * x + y * y);
    const m = mesh(hexG, gold); m.position.set(x, y, z); m.lookAt(V(0, 0, 6)); mirror.add(m); segs.push(m);
  }
  // the dark backplane behind the segments (no gold visible through the centre hole)
  const back = mesh(cyl(1.0, 1.0, 0.08, 6).rotateX(Math.PI / 2), dark); back.position.z = -0.06; back.scale.set(1.0, 1.12, 1); mirror.add(back);
  const hole = mesh(cyl(s * 0.6, s * 0.6, 0.12, 6).rotateX(Math.PI / 2).rotateZ(Math.PI / 6), frameM); hole.position.z = 0.02; mirror.add(hole);
  // the secondary mirror on three struts
  const sec = new THREE.Group(); sec.position.set(0, 0, 1.55); mirror.add(sec);
  sec.add(mesh(cyl(0.13, 0.13, 0.05, 24).rotateX(Math.PI / 2), frameM));
  const secM = mesh(cyl(0.1, 0.1, 0.02, 6).rotateX(Math.PI / 2).rotateZ(Math.PI / 6), gold); secM.position.z = -0.03; sec.add(secM);
  for (const a of [V(-0.82, -0.62, 0.2), V(0.82, -0.62, 0.2), V(0, 1.0, 0.15)]) mirror.add(rod(a, sec.position.clone().add(V(0, 0, -0.03)), 0.018, silver));
  // the aft optics box
  const aft = mesh(rbox(0.22, 0.3, 0.3, 0.03), frameM); aft.position.set(0, -0.08, 0.12); mirror.add(aft);
  mirror.position.set(0, 1.45, 0); mirror.rotation.x = -0.18;
  // the tower down to the sunshield
  root.add(rod(V(0, 0.15, -0.25), V(0, 0.75, -0.25), 0.07, frameM));
  // the sunshield: five layers, silver-violet, an elongated hexagon, slightly fanned
  const shield = new THREE.Group(); root.add(shield);
  const L = 3.1, W = 2.0, sh = new THREE.Shape(); sh.moveTo(-L, 0); sh.lineTo(-L * 0.42, W); sh.lineTo(L * 0.42, W); sh.lineTo(L, 0); sh.lineTo(L * 0.42, -W); sh.lineTo(-L * 0.42, -W); sh.lineTo(-L, 0);
  const shG = new THREE.ShapeGeometry(sh, 4); shG.rotateX(-Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Color("#d9d2f2").lerp(new THREE.Color("#9d8fd0"), i / 4);
    const lm = new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.75, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15, side: THREE.DoubleSide, emissive: new THREE.Color("#2a2246"), emissiveIntensity: 0.6 });
    const ly = mesh(shG, lm); ly.position.y = 0.12 - i * 0.075; ly.scale.setScalar(1 - i * 0.012); shield.add(ly);
  }
  // the spacecraft bus and its solar panel (on the warm side, below)
  const bus = new THREE.Group(); bus.position.set(0, -0.35, 0); root.add(bus);
  bus.add(mesh(rbox(0.9, 0.36, 0.7, 0.04), satin("#3a3d46", 0.5)));
  const trim = mesh(rbox(0.92, 0.05, 0.72, 0.02), metal("#d8a64a", 0.3)); trim.position.y = 0.18; bus.add(trim);
  const cells = dataTex(64, 32, (d) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { const l = x % 8 < 1 || y % 8 < 1, c = l ? [140, 150, 180] : [22, 34, 92]; d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4); } });
  const panel = mesh(new THREE.PlaneGeometry(1.6, 0.55), new THREE.MeshPhysicalMaterial({ map: cells, roughness: 0.3, metalness: 0.3, clearcoat: 1, side: THREE.DoubleSide })); panel.position.set(0, -0.22, 0.75); panel.rotation.x = -1.15; bus.add(panel);
  const dish = mesh(new THREE.SphereGeometry(0.18, 24, 12, 0, TAU, 0, Math.PI * 0.35), silver); dish.position.set(0.3, -0.3, -0.45); dish.rotation.x = Math.PI * 0.8; bus.add(dish);
  shadowAll(root);
  return { root, mirror, segs, shield };
};

// ---------------------------------------------------------------- Mike's pod
export type Pod = { root: THREE.Group; seat: THREE.Vector3; flames: THREE.Mesh[] };
export const buildPod = (dot: THREE.Texture): Pod => {
  const root = new THREE.Group(), teal = glossy("#18a99c", 0.22), yel = glossy("#ffc93a", 0.25), white = glossy("#eef6f4", 0.3), brass = metal("#d8a64a", 0.25);
  const hullG = new THREE.CapsuleGeometry(0.42, 0.7, 16, 40); hullG.rotateZ(Math.PI / 2); hullG.scale(1, 0.92, 1);
  root.add(mesh(hullG, teal));
  const belly = mesh(new THREE.CapsuleGeometry(0.3, 0.55, 12, 28).rotateZ(Math.PI / 2), white); belly.position.y = -0.2; belly.scale.set(1, 0.6, 1.05); root.add(belly);
  for (const x of [-0.3, 0.45]) { const st = mesh(new THREE.TorusGeometry(0.395, 0.022, 10, 64), yel); st.rotation.y = Math.PI / 2; st.position.x = x; st.scale.set(1, 0.92, 1); root.add(st); }
  const dome = mesh(new THREE.SphereGeometry(0.4, 48, 32, 0, TAU, 0, Math.PI * 0.56), glassMat(0.14, "#e6fbff")); dome.position.set(0.12, 0.3, 0); root.add(dome);
  const domeRim = mesh(new THREE.SphereGeometry(0.402, 48, 32, 0, TAU, 0, Math.PI * 0.56), fresnel("#cdf6ff", 0.5, 3)); domeRim.position.copy(dome.position); root.add(domeRim);
  const collar = mesh(new THREE.TorusGeometry(0.385, 0.04, 12, 64), yel); collar.rotation.x = Math.PI / 2; collar.position.set(0.12, 0.3 + 0.4 * Math.cos(Math.PI * 0.56), 0); root.add(collar);
  const shine = mesh(new THREE.RingGeometry(0.3, 0.34, 48, 1, 0.5, 0.9), haloM("#ffffff", 0.2)); shine.position.copy(dome.position); shine.userData.bill = true; root.add(shine);
  // small solar wings
  const cells = dataTex(32, 16, (d) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) { const l = x % 6 < 1 || y % 6 < 1, c = l ? [150, 170, 190] : [24, 60, 120]; d.set([c[0], c[1], c[2], 255], (y * 32 + x) * 4); } });
  for (const s of [-1, 1]) { const arm = mesh(cyl(0.02, 0.02, 0.3, 8), brass); arm.rotation.x = Math.PI / 2; arm.position.set(-0.2, 0.0, s * 0.52); root.add(arm);
    const wing = mesh(rbox(0.5, 0.02, 0.36, 0.01), new THREE.MeshPhysicalMaterial({ map: cells, roughness: 0.3, metalness: 0.3, clearcoat: 1 })); wing.position.set(-0.2, 0.0, s * 0.85); root.add(wing); }
  // thrusters with soft blue glow
  const flames: THREE.Mesh[] = [];
  for (const [y, z] of [[0.1, 0.16], [0.1, -0.16], [-0.16, 0]] as [number, number][]) {
    const n = mesh(cyl(0.07, 0.1, 0.16, 20).rotateZ(Math.PI / 2), metal("#9aa4ae", 0.3)); n.position.set(-0.86, y, z); root.add(n);
    const fl = mesh(new THREE.ConeGeometry(0.075, 0.5, 20, 1, true).rotateZ(Math.PI / 2).translate(-0.25, 0, 0), haloM("#7fd8ff", 0.5)); fl.position.set(-0.95, y, z); root.add(fl); flames.push(fl);
    const g = bill(mesh(new THREE.PlaneGeometry(0.4, 0.4), glowTex(dot, "#8fe0ff", 0.6))); g.position.set(-0.98, y, z); root.add(g);
  }
  const ant = mesh(cyl(0.012, 0.012, 0.25, 8), metal("#c8d0d8", 0.3)); ant.position.set(-0.4, 0.47, 0); root.add(ant);
  const bulb = mesh(sphere(0.035, 14, 10), emissiveGlow("#ff6a5a", 1.4)); bulb.position.set(-0.4, 0.6, 0); root.add(bulb);
  for (const s of [-1, 1]) { const hl = mesh(sphere(0.05, 16, 12), emissiveGlow("#fff3b0", 1.5)); hl.position.set(0.8, -0.05, s * 0.16); root.add(hl); }
  shadowAll(root);
  return { root, seat: V(0.12, 0.16, 0), flames };
};

// ---------------------------------------------------------------- the orbital observatory and its telescope display
export type Observatory = { root: THREE.Group; display: THREE.Group; galaxy: THREE.Mesh; frame: THREE.Mesh[]; projector: THREE.Mesh; beam: THREE.Mesh; window: THREE.Vector3 };
export const buildObservatory = (gtex: THREE.Texture): Observatory => {
  const root = new THREE.Group(), WR = 1.5, wallM = satin("#1d2a44", 0.55), brass = metal("#d8a64a", 0.25);
  const s = new THREE.Shape(); s.moveTo(-7, -3); s.lineTo(7, -3); s.lineTo(7, 7); s.lineTo(-7, 7); s.lineTo(-7, -3);
  const hole = new THREE.Path(); hole.absarc(0, 1.85, WR, 0, TAU, true); s.holes.push(hole);
  const wall = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 64 }), wallM); wall.position.z = -1.6; root.add(wall);
  const frame = mesh(new THREE.TorusGeometry(WR + 0.04, 0.12, 20, 96), brass); frame.position.set(0, 1.85, -1.38); root.add(frame);
  const inner = mesh(new THREE.CylinderGeometry(WR, WR, 0.22, 96, 1, true), satin("#121c30", 0.6)); inner.rotation.x = Math.PI / 2; inner.position.set(0, 1.85, -1.5); root.add(inner);
  const rv = new THREE.InstancedMesh(sphere(0.035, 12, 8), brass, 24), m4 = new THREE.Matrix4();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; m4.makeTranslation(Math.cos(a) * (WR + 0.24), 1.85 + Math.sin(a) * (WR + 0.24), -1.37); rv.setMatrixAt(i, m4); } root.add(rv);
  const glass = mesh(new THREE.CircleGeometry(WR, 96), new THREE.MeshPhysicalMaterial({ color: "#9fd8ff", roughness: 0.02, transparent: true, opacity: 0.06, clearcoat: 1, depthWrite: false })); glass.position.set(0, 1.85, -1.42); root.add(glass);
  for (const [a, l] of [[0.6, 0.9], [0.75, 0.5]]) { const st = mesh(new THREE.PlaneGeometry(0.06, l), haloM("#ffffff", 0.1)); st.position.set(-0.6 + a * 0.2, 2.4 + a * 0.3, -1.4); st.rotation.z = -0.6; root.add(st); }
  const floorT = dataTex(64, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const l = x % 32 < 1 || y % 32 < 1, c = l ? [70, 90, 120] : [30, 38, 56]; d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4); } });
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(12, 6);
  const floor = mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshPhysicalMaterial({ map: floorT, roughness: 0.4, clearcoat: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.001, 1.6); root.add(floor);
  for (const sx of [-1, 1]) { const pipe = mesh(cyl(0.07, 0.07, 6, 16), brass); pipe.position.set(sx * 2.7, 2.6, -1.4); root.add(pipe); const strip = mesh(rbox(0.06, 4.5, 0.04, 0.02), emissiveGlow("#62d8ff", 0.8)); strip.position.set(sx * 2.45, 2.2, -1.38); root.add(strip); }
  // the hologram projector (a low disc) and the floating telescope display
  const projector = mesh(cyl(0.42, 0.48, 0.12, 48), glossy("#1a2c4a", 0.3)); projector.position.set(0.62, 0.06, 0.0); root.add(projector);
  const pring = mesh(new THREE.TorusGeometry(0.43, 0.02, 8, 64), emissiveGlow("#ffd36a", 1.2)); pring.rotation.x = Math.PI / 2; pring.position.set(0, 0.065, 0); projector.add(pring);
  const beam = mesh(new THREE.CylinderGeometry(0.55, 0.38, 1.0, 48, 1, true), haloM("#ffd36a", 0.06)); beam.position.set(0.62, 0.65, 0.0); root.add(beam);
  const display = new THREE.Group(); display.position.set(0.62, 1.7, 0.0); display.scale.setScalar(0.85); root.add(display);
  const back = mesh(new THREE.PlaneGeometry(1.5, 1.05), haloM("#ffb84a", 0.07)); display.add(back);
  const fm = emissiveGlow("#ffd36a", 1.3), fr: THREE.Mesh[] = [];
  for (const [w, h, x, y] of [[1.5, 0.025, 0, 0.525], [1.5, 0.025, 0, -0.525], [0.025, 1.05, 0.75, 0], [0.025, 1.05, -0.75, 0]]) { const b = mesh(rbox(w, h, 0.02, 0.008), fm); b.position.set(x, y, 0); display.add(b); fr.push(b); }
  for (const [x, y] of [[-0.75, 0.525], [0.75, 0.525], [-0.75, -0.525], [0.75, -0.525]]) { const c = mesh(sphere(0.035, 12, 8), fm); c.position.set(x, y, 0); display.add(c); }
  const galaxy = mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: gtex, color: "#ffffff", transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); galaxy.position.z = 0.01; display.add(galaxy);
  shadowAll(root); floor.castShadow = false;
  return { root, display, galaxy, frame: fr, projector, beam, window: V(0, 1.85, -1.6) };
};

// ---------------------------------------------------------------- the deep field and Hebe
export type DeepField = { root: THREE.Group; gals: THREE.InstancedMesh; hebe: THREE.Group; ring: THREE.Mesh; hebeGlow: THREE.Mesh };
const buildDeepField = (r: () => number, dot: THREE.Texture, spirals: THREE.Texture[]): DeepField => {
  const root = new THREE.Group();
  const W = 3.0, H = 2.1;
  root.add(mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: "#040818", transparent: true, opacity: 0.85, depthWrite: false })));
  const fm = emissiveGlow("#62d8ff", 1.1);
  for (const [w, h, x, y] of [[W, 0.025, 0, H / 2], [W, 0.025, 0, -H / 2], [0.025, H, W / 2, 0], [0.025, H, -W / 2, 0]]) { const b = mesh(rbox(w, h, 0.02, 0.008), fm); b.position.set(x, y, 0.01); root.add(b); }
  const NG = 120, gals = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), NG);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const pal = ["#ffd9a0", "#ffb070", "#ff8a60", "#fff2dc", "#cfe0ff", "#ffc8a8"];
  for (let i = 0; i < NG; i++) {
    let x = (r() - 0.5) * (W - 0.15), y = (r() - 0.5) * (H - 0.15); if (Math.hypot(x - 0.35, y + 0.15) < 0.25) { x = -x; }
    const s = 0.03 + Math.pow(r(), 3) * 0.16, e = 0.4 + r() * 0.6;
    q.setFromAxisAngle(V(0, 0, 1), r() * Math.PI); m4.compose(V(x, y, 0.02 + r() * 0.01), q, V(s, s * e, 1)); gals.setMatrixAt(i, m4);
    gals.setColorAt(i, c.set(pal[Math.floor(r() * pal.length)]).multiplyScalar(0.55 + 0.45 * r()));
  }
  root.add(gals);
  for (let k = 0; k < 4; k++) { const sp = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: spirals[k % spirals.length], transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    sp.position.set([-1.05, 0.95, -0.5, 1.15][k], [0.6, 0.55, -0.6, -0.55][k], 0.03); sp.scale.setScalar([0.42, 0.3, 0.26, 0.22][k]); sp.rotation.z = k * 1.3; root.add(sp); }
  // Hebe: one compact pink-white-blue patch (a few tight knots), a soft glow and a highlight ring
  const hebe = new THREE.Group(); hebe.position.set(0.35, -0.15, 0.04); root.add(hebe);
  const hebeGlow = mesh(new THREE.PlaneGeometry(0.22, 0.22), glowTex(dot, "#ff9ad8", 0.7)); hebe.add(hebeGlow);
  for (const [x, y, s, col] of [[0, 0, 0.07, "#ffffff"], [0.025, 0.012, 0.05, "#ff8fd0"], [-0.02, -0.014, 0.05, "#7fc8ff"], [0.01, -0.025, 0.035, "#ffc0ec"], [-0.028, 0.02, 0.03, "#a8d8ff"]] as [number, number, number, string][]) {
    const k = mesh(new THREE.PlaneGeometry(s, s), glowTex(dot, col, 0.95)); k.position.set(x, y, 0.002); hebe.add(k); }
  const ring = mesh(new THREE.TorusGeometry(0.11, 0.006, 8, 64), emissiveGlow("#ffd36a", 1.6)); ring.position.z = 0.01; hebe.add(ring);
  return { root, gals, hebe, ring, hebeGlow };
};

// ---------------------------------------------------------------- the time tunnel
export type Tunnel = { root: THREE.Group; puffs: THREE.InstancedMesh; base: { p: THREE.Vector3; s: number; kind: number; col: THREE.Color; e: number; rot: number }[]; LEN: number };
export const TUNNEL_LEN = 46;
const buildTunnel = (r: () => number, dot: THREE.Texture): Tunnel => {
  const root = new THREE.Group(), NP = 420;
  const puffs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), NP);
  const base: Tunnel["base"] = [];
  const hot = new THREE.Color("#ffd9a0"), warm = new THREE.Color("#ff8a4a"), red = new THREE.Color("#8a2a3a"), gas = new THREE.Color("#7a8cff"), gas2 = new THREE.Color("#c08aff");
  for (let i = 0; i < NP; i++) {
    const z = -r() * TUNNEL_LEN, u = -z / TUNNEL_LEN, a = r() * TAU, rr = 1.3 + Math.pow(r(), 0.7) * 4.5;
    const p = V(Math.cos(a) * rr, Math.sin(a) * rr * 0.9 + 0.4, z);
    let col: THREE.Color, s: number, kind: number, e = 1;
    if (u < 0.3) { col = hot.clone().lerp(warm, u / 0.3); s = 1.6 + r() * 2.2; kind = 0; }
    else if (u < 0.45) { col = warm.clone().lerp(red, (u - 0.3) / 0.15).multiplyScalar(0.7); s = 1.4 + r() * 1.8; kind = 0; }
    else if (u < 0.75 || r() < 0.4) { col = gas.clone().lerp(gas2, r()).multiplyScalar(0.35 + 0.25 * r()); s = 1.0 + r() * 1.8; kind = 1; }
    else { col = new THREE.Color(r() < 0.5 ? "#cfe4ff" : "#ffe2c0").multiplyScalar(0.9); s = 0.12 + r() * 0.22; kind = 2; e = 0.35 + r() * 0.5; }
    base.push({ p, s, kind, col, e, rot: r() * Math.PI });
  }
  root.add(puffs);
  return { root, puffs, base, LEN: TUNNEL_LEN };
};

// ---------------------------------------------------------------- the first stars: a collapsing gas cloud (simulation)
export type Birth = { root: THREE.Group; gas: THREE.InstancedMesh; seeds: { a: THREE.Vector3; knot: number; j: THREE.Vector3; he: boolean }[]; knots: THREE.Vector3[]; stars: THREE.Group[]; shell: THREE.Mesh };
const buildBirth = (r: () => number, dot: THREE.Texture): Birth => {
  const root = new THREE.Group();
  const ped = mesh(cyl(0.5, 0.6, 0.5, 48), glossy("#1a2c4a", 0.3)); ped.position.y = 0.25; root.add(ped);
  const ring = mesh(new THREE.TorusGeometry(0.5, 0.02, 8, 64), emissiveGlow("#62d8ff", 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.5; root.add(ring);
  const shell = mesh(sphere(0.85, 48, 32), fresnel("#7fe7ff", 0.45, 2.6)); shell.position.y = 1.4; root.add(shell);
  const knots = [V(-0.28, 1.5, 0.05), V(0.25, 1.28, -0.05), V(0.05, 1.62, 0.12)];
  const NG = 220, gas = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), NG);
  const seeds: Birth["seeds"] = [];
  for (let i = 0; i < NG; i++) { const d = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.25 + 0.5 * Math.cbrt(r()));
    seeds.push({ a: d.add(V(0, 1.4, 0)), knot: Math.floor(r() * 3), j: V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.12), he: r() < 0.25 }); }
  root.add(gas);
  const stars: THREE.Group[] = knots.map((k, i) => { const g = new THREE.Group(); g.position.copy(k); root.add(g);
    g.add(mesh(sphere(0.06 + i * 0.012, 24, 16), emissiveGlow("#dff0ff", 1.8)));
    g.add(bill(mesh(new THREE.PlaneGeometry(0.6, 0.6), glowTex(dot, "#8fc8ff", 0.7))));
    const sp = mesh(new THREE.PlaneGeometry(0.9, 0.03), glowTex(dot, "#cfe6ff", 0.6)); sp.userData.bill = true; g.add(sp); return g; });
  shadowAll(root);
  return { root, gas, seeds, knots, stars, shell };
};

// ---------------------------------------------------------------- the balance scale: mass, not size
export type Scale = { root: THREE.Group; beam: THREE.Group; panL: THREE.Group; panR: THREE.Group; star: THREE.Group; suns: THREE.InstancedMesh; sunPos: THREE.Vector3[]; ARM: number };
const buildScale = (dot: THREE.Texture): Scale => {
  const root = new THREE.Group(), gold = metal("#e2b04a", 0.22), darkM = glossy("#1a2c4a", 0.3), ARM = 1.0;
  const base = mesh(cyl(0.32, 0.42, 0.1, 40), darkM); base.position.y = 0.05; root.add(base);
  const col = mesh(cyl(0.05, 0.07, 1.35, 20), gold); col.position.y = 0.72; root.add(col);
  const beam = new THREE.Group(); beam.position.y = 1.42; root.add(beam);
  beam.add(mesh(rbox(2 * ARM + 0.1, 0.06, 0.08, 0.025), gold));
  const pivot = mesh(sphere(0.07, 20, 14), gold); beam.add(pivot);
  const pointer = mesh(new THREE.ConeGeometry(0.035, 0.25, 12), gold); pointer.position.y = 0.16; beam.add(pointer);
  const pan = () => { const g = new THREE.Group(); const p = mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.06, 40), gold); p.position.y = -0.62; g.add(p);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; g.add(rod(V(0, 0, 0), V(Math.cos(a) * 0.3, -0.6, Math.sin(a) * 0.3), 0.006, metal("#e8e0c8", 0.3))); } return g; };
  const panL = pan(), panR = pan(); panL.position.x = -ARM; panR.position.x = ARM; beam.add(panL, panR);
  // the massive blue-white star (left), drawn no bigger than the heap of suns
  const star = new THREE.Group(); star.position.set(0, -0.36, 0); panL.add(star);
  star.add(mesh(sphere(0.2, 40, 28), emissiveGlow("#e4f2ff", 1.6)));
  star.add(mesh(sphere(0.215, 40, 28), fresnel("#7fb8ff", 1.0, 1.6)));
  star.add(bill(mesh(new THREE.PlaneGeometry(1.1, 1.1), glowTex(dot, "#7fb4ff", 0.55))));
  // one hundred small golden suns (right), piled in the pan
  const sunPos: THREE.Vector3[] = [];
  for (let i = 0; i < 100; i++) { const layer = Math.floor(Math.cbrt(i * 0.9)), ang = i * 2.399, rr = Math.min(0.26, 0.03 + 0.026 * Math.sqrt(i)) * (1 - layer * 0.18);
    sunPos.push(V(Math.cos(ang) * rr, -0.56 + 0.04 + (i < 45 ? 0 : i < 75 ? 0.065 : i < 92 ? 0.13 : 0.19) + 0.01 * Math.sin(i), Math.sin(ang) * rr)); }
  const suns = new THREE.InstancedMesh(sphere(0.04, 16, 12), emissiveGlow("#ffc94a", 1.25), 100);
  const m4 = new THREE.Matrix4(); sunPos.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); suns.setMatrixAt(i, m4); }); panR.add(suns);
  shadowAll(root);
  return { root, beam, panL, panR, star, suns, sunPos, ARM };
};

// ---------------------------------------------------------------- the spectrometer
export type Spectro = { root: THREE.Group; source: THREE.Group; ray: THREE.Mesh; fan: THREE.Mesh[]; curve: THREE.Mesh; curveCount: number; peaks: THREE.Vector3[]; screen: THREE.Group; box: THREE.Group; strip: THREE.Mesh; detector: THREE.Mesh };
const RAINBOW = ["#ff4a4a", "#ff9a3a", "#ffe04a", "#5fe36a", "#3ad0ff", "#4a6aff", "#a04aff"];
const buildSpectro = (dot: THREE.Texture): Spectro => {
  const root = new THREE.Group();
  // the source: a compact galaxy patch
  const source = new THREE.Group(); source.position.set(-2.3, 1.45, -0.2); root.add(source);
  source.add(bill(mesh(new THREE.PlaneGeometry(0.7, 0.7), glowTex(dot, "#ff9ad8", 0.7))));
  for (const [x, y, s, c] of [[0, 0, 0.2, "#ffffff"], [0.06, 0.03, 0.14, "#ff8fd0"], [-0.05, -0.04, 0.14, "#7fc8ff"]] as [number, number, number, string][]) { const k = bill(mesh(new THREE.PlaneGeometry(s, s), glowTex(dot, c, 0.95))); k.position.set(x, y, 0.01); source.add(k); }
  // the beam (unit length along +x, scaled)
  const rg = cyl(0.025, 0.025, 1, 12); rg.rotateZ(-Math.PI / 2); rg.translate(0.5, 0, 0);
  const ray = mesh(rg, emissiveGlow("#fff6e8", 1.6)); ray.position.copy(source.position); root.add(ray);
  // the box with a glass top and a prism inside
  const box = new THREE.Group(); box.position.set(-0.4, 1.45, -0.2); root.add(box);
  const shell = mesh(rbox(0.9, 0.55, 0.6, 0.08), glossy("#26344e", 0.3)); box.add(shell);
  const top = mesh(new THREE.PlaneGeometry(0.7, 0.42), glassMat(0.3, "#bfe8ff")); top.rotation.x = -Math.PI / 2; top.position.y = 0.281; box.add(top);
  const slit = mesh(rbox(0.04, 0.2, 0.04, 0.01), emissiveGlow("#ffffff", 1.4)); slit.position.x = -0.455; box.add(slit);
  const prism = mesh(cyl(0.16, 0.16, 0.3, 3), new THREE.MeshPhysicalMaterial({ color: "#e8fbff", roughness: 0.02, transmission: 0.6, transparent: true, opacity: 0.6, clearcoat: 1, emissive: new THREE.Color("#4a7aa0"), emissiveIntensity: 0.5 })); prism.rotation.x = Math.PI / 2; prism.position.y = 0.32; prism.scale.y = 0.6; box.add(prism);
  for (const s of [-1, 1]) { const led = mesh(sphere(0.025, 12, 8), emissiveGlow(s > 0 ? "#5fe39a" : "#ffd34a", 1.3)); led.position.set(s * 0.25, -0.12, 0.305); box.add(led); }
  const stand = mesh(cyl(0.06, 0.09, 1.15, 16), metal("#8aa0b0", 0.3)); stand.position.set(0, -0.85, 0); box.add(stand);
  const foot = mesh(cyl(0.3, 0.34, 0.06, 32), glossy("#1a2c4a", 0.3)); foot.position.set(0, -1.42, 0); box.add(foot);
  // the rainbow fan (seven thin wedges from the exit toward the detector)
  const fan: THREE.Mesh[] = RAINBOW.map((c, i) => { const g = new THREE.BufferGeometry(); const a = (i - 3) * 0.075;
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0.006, 0, 0, -0.006, 0, 1, a + 0.035, 0, 1, a - 0.035, 0]), 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
    const m = mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set(0.05, 1.45, -0.2); root.add(m); return m; });
  // the detector strip where the rainbow lands
  const rainbowT = dataTex(256, 4, (d) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 256; x++) { const c = new THREE.Color().setHSL(0.78 * (1 - x / 255), 1, 0.55); d.set([c.r * 255, c.g * 255, c.b * 255, 255], (y * 256 + x) * 4); } });
  const detector = mesh(new THREE.PlaneGeometry(0.62, 0.12), new THREE.MeshBasicMaterial({ map: rainbowT, toneMapped: false, side: THREE.DoubleSide })); detector.position.set(1.06, 1.45, -0.2); detector.rotation.set(0, -Math.PI / 2, Math.PI / 2); root.add(detector);
  const dframe = mesh(rbox(0.06, 0.7, 0.2, 0.02), glossy("#26344e", 0.3)); dframe.position.set(1.1, 1.45, -0.2); root.add(dframe);
  // the screen with an abstract spectrum: a flat line with two strong emission peaks, over a false-colour strip
  const screen = new THREE.Group(); screen.position.set(1.45, 2.55, -0.7); screen.rotation.y = -0.25; root.add(screen);
  screen.add(mesh(rbox(1.9, 1.1, 0.08, 0.05), satin("#1d2a40", 0.4)));
  const panel = mesh(new THREE.PlaneGeometry(1.76, 0.96), new THREE.MeshBasicMaterial({ color: "#08142a" })); panel.position.z = 0.045; screen.add(panel);
  const strip = mesh(new THREE.PlaneGeometry(1.6, 0.1), new THREE.MeshBasicMaterial({ map: rainbowT, toneMapped: false, transparent: true, opacity: 0.9 })); strip.position.set(0, -0.36, 0.05); screen.add(strip);
  const PK = [[-0.32, 0.5, 0.03], [0.28, 0.38, 0.028]];
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 200; i++) { const x = -0.78 + (1.56 * i) / 200; let y = -0.24 + 0.02 * Math.sin(x * 23) * 0.5; for (const [px, h, w] of PK) y += h * Math.exp(-((x - px) ** 2) / (2 * w * w)); pts.push(V(x, y, 0.06)); }
  const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.009, 6, false);
  const curve = mesh(tube, emissiveGlow("#fff3c0", 1.4)); screen.add(curve);
  const peaks = PK.map(([px, h]) => V(px, -0.24 + h, 0.06));
  for (let i = 0; i < 5; i++) { const gl = mesh(new THREE.PlaneGeometry(1.6, 0.004), new THREE.MeshBasicMaterial({ color: "#1e3a5c" })); gl.position.set(0, -0.28 + i * 0.16, 0.05); screen.add(gl); }
  shadowAll(root);
  return { root, source, ray, fan, curve, curveCount: tube.index!.count, peaks, screen, box, strip, detector };
};

// ---------------------------------------------------------------- the supernova and what it seeds
export type Nova = { root: THREE.Group; flash: THREE.Mesh; shell: THREE.Mesh; shellMat: THREE.ShaderMaterial; glow: THREE.Mesh; debris: THREE.InstancedMesh; seeds: { d: THREE.Vector3; col: THREE.Color; sp: number; ang: number; rad: number }[]; star: THREE.Group; disk: THREE.Mesh; planet: THREE.Mesh };
const buildNova = (r: () => number, dot: THREE.Texture): Nova => {
  const root = new THREE.Group();
  const flash = mesh(sphere(0.5, 32, 24), emissiveGlow("#fff2d8", 1.6)); root.add(flash);
  const glow = bill(mesh(new THREE.PlaneGeometry(4, 4), glowTex(dot, "#ffb070", 0.7))); root.add(glow);
  const shellMat = fresnel("#ff9a5a", 0.9, 2.2), shell = mesh(sphere(1, 64, 48), shellMat); root.add(shell);
  const ND = 160, debris = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), ND);
  const cols = ["#ff8a4a", "#3ad0c0", "#ff5ab4", "#ffd34a", "#8a9aff"];
  const seeds: Nova["seeds"] = [];
  for (let i = 0; i < ND; i++) seeds.push({ d: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), col: new THREE.Color(cols[i % cols.length]), sp: 0.6 + 0.6 * r(), ang: r() * TAU, rad: 0.7 + 1.5 * Math.sqrt(r()) });
  root.add(debris);
  const star = new THREE.Group(); root.add(star);
  star.add(mesh(sphere(0.28, 32, 24), emissiveGlow("#ffe6a0", 1.7)), bill(mesh(new THREE.PlaneGeometry(1.8, 1.8), glowTex(dot, "#ffd070", 0.7))));
  const disk = mesh(new THREE.RingGeometry(0.6, 2.3, 96, 2), haloM("#d8a070", 0.22)); disk.rotation.x = -Math.PI / 2 + 0.35; root.add(disk);
  const n = noise3(5), pg = sphere(0.16, 48, 32); { const p = pg.getAttribute("position"), col = new Float32Array(p.count * 3), a = new THREE.Color("#7a5a44"), b = new THREE.Color("#c89a6a"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const k = n(p.getX(i) * 14, p.getY(i) * 14, p.getZ(i) * 14, 3); c.copy(a).lerp(b, k); col.set([c.r, c.g, c.b], i * 3); } pg.setAttribute("color", new THREE.BufferAttribute(col, 3)); }
  const planet = mesh(pg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: new THREE.Color("#2a1a10"), emissiveIntensity: 0.4 })); root.add(planet);
  return { root, flash, shell, shellMat, glow, debris, seeds, star, disk, planet };
};

// ---------------------------------------------------------------- competing models on pedestals
export type Model = { root: THREE.Group; mats: (THREE.MeshBasicMaterial | THREE.ShaderMaterial)[]; ring: THREE.Mesh; core: THREE.Group; halo: THREE.Mesh };
const buildModel = (kind: number, r: () => number, dot: THREE.Texture): Model => {
  const root = new THREE.Group(), mats: Model["mats"] = [];
  const ped = mesh(cyl(0.32, 0.38, 0.5, 40), glossy("#1a2c4a", 0.3)); ped.position.y = 0.25; root.add(ped);
  const ring = mesh(new THREE.TorusGeometry(0.33, 0.018, 8, 64), emissiveGlow("#62d8ff", 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.5; root.add(ring);
  const core = new THREE.Group(); core.position.y = 1.0; root.add(core);
  const sh = fresnel(kind === 2 ? "#9fd0ff" : kind === 1 ? "#ffb070" : "#ffd890", 0.6, 2.4); mats.push(sh);
  core.add(mesh(sphere(0.36, 40, 28), sh));
  if (kind === 1) {
    core.add(mesh(sphere(0.11, 32, 24), new THREE.MeshBasicMaterial({ color: "#000000" })));
    const dm = new THREE.MeshBasicMaterial({ color: "#ff9a4a", transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); mats.push(dm);
    const d = mesh(new THREE.RingGeometry(0.14, 0.3, 64), dm); d.rotation.x = -Math.PI / 2 + 0.4; core.add(d);
  } else {
    const cols = kind === 2 ? ["#dff0ff", "#9fc8ff", "#ffffff"] : ["#ffd890", "#ffb070", "#ff9a6a"];
    for (let i = 0; i < 12; i++) { const m = new THREE.MeshBasicMaterial({ map: dot, color: cols[i % 3], transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); mats.push(m);
      const s = 0.07 + r() * 0.08, k = bill(mesh(new THREE.PlaneGeometry(s, s), m)); k.position.copy(V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.2 * Math.cbrt(r()))); core.add(k); }
  }
  const hm = glowTex(dot, kind === 2 ? "#8fc8ff" : kind === 1 ? "#ff9a4a" : "#ffd070", 0.35); mats.push(hm);
  const halo = bill(mesh(new THREE.PlaneGeometry(1.2, 1.2), hm)); core.add(halo);
  shadowAll(root);
  return { root, mats, ring, core, halo };
};

// ---------------------------------------------------------------- the world
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; stars: THREE.Points; near: THREE.Points; mini: THREE.Group };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; webb: Webb; pod: Pod; obs: Observatory; deep: DeepField; tunnel: Tunnel; birth: Birth; scale: Scale; spectro: Spectro; nova: Nova; models: Model[]; studio: THREE.Group; props: Props };
const buildStudio = () => {
  const root = new THREE.Group();
  const gridT = dataTex(128, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const l = x % 32 < 2 || y % 32 < 2, c = l ? [50, 80, 140] : [12, 18, 40]; d.set([c[0], c[1], c[2], 255], (y * 128 + x) * 4); } }); gridT.wrapS = gridT.wrapT = THREE.RepeatWrapping; gridT.repeat.set(16, 16);
  const floor = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({ map: gridT, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; floor.receiveShadow = true; root.add(floor);
  return root;
};
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#0b1030"), 200, 400); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff1d8", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 9, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#9fb8ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#c9a8ff", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe0ff", "#1a1a3a", 0.8); scene.add(fill);
  const r = rand(3434), dot = dotTexture();
  const spirals = [galaxyTexture(11, [190, 200, 255]), galaxyTexture(12, [255, 200, 150]), galaxyTexture(13, [255, 170, 220])];
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const webb = buildWebb(); scene.add(webb.root);
  const pod = buildPod(dot); scene.add(pod.root);
  const obs = buildObservatory(spirals[2]); scene.add(obs.root);
  const deep = buildDeepField(r, dot, spirals); scene.add(deep.root);
  const tunnel = buildTunnel(r, dot); scene.add(tunnel.root);
  const birth = buildBirth(r, dot); scene.add(birth.root);
  const scale = buildScale(dot); scene.add(scale.root);
  const spectro = buildSpectro(dot); scene.add(spectro.root);
  const nova = buildNova(r, dot); scene.add(nova.root);
  const models = [0, 1, 2].map((k) => { const m = buildModel(k, r, dot); scene.add(m.root); return m; });
  const studio = buildStudio(); scene.add(studio);
  const NT = 1800, tp = new Float32Array(NT * 3), tc = new Float32Array(NT * 3), sc = new THREE.Color();
  for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 150 + r() * 40; tp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d], i * 3);
    sc.set(["#ffffff", "#cfe0ff", "#ffe8c8", "#ffd0f0"][i % 4]).multiplyScalar(0.5 + 0.5 * r()); tc.set([sc.r, sc.g, sc.b], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(tp, 3)); sg.setAttribute("color", new THREE.BufferAttribute(tc, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, map: dot, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  const NN = 1400, np = new Float32Array(NN * 3);
  for (let i = 0; i < NN; i++) { np.set([(r() - 0.5) * 60, (r() - 0.5) * 40, -r() * 60 + 14], i * 3); }
  const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(np, 3));
  const near = new THREE.Points(ng, new THREE.PointsMaterial({ size: 0.07, sizeAttenuation: true, map: dot, color: "#e8f0ff", transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(near);
  // the mini Hebe hologram for the finale
  const mini = new THREE.Group(); scene.add(mini);
  mini.add(bill(mesh(new THREE.PlaneGeometry(0.9, 0.9), glowTex(dot, "#ff9ad8", 0.55))));
  for (const [x, y, s, c] of [[0, 0, 0.26, "#ffffff"], [0.07, 0.04, 0.18, "#ff8fd0"], [-0.06, -0.05, 0.18, "#7fc8ff"], [0.03, -0.07, 0.12, "#ffc0ec"]] as [number, number, number, string][]) { const k = bill(mesh(new THREE.PlaneGeometry(s, s), glowTex(dot, c, 0.95))); k.position.set(x, y, 0.01); mini.add(k); }
  { const ring = mesh(new THREE.TorusGeometry(0.36, 0.01, 8, 64), emissiveGlow("#ffd36a", 1.4)); ring.userData.bill = true; mini.add(ring);
    const base = mesh(cyl(0.16, 0.2, 0.06, 32), glossy("#1a2c4a", 0.3)); base.position.y = -0.55; mini.add(base);
    const bm = mesh(new THREE.CylinderGeometry(0.4, 0.16, 0.5, 32, 1, true), haloM("#ffb0e0", 0.06)); bm.position.y = -0.28; mini.add(bm); }
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, webb, pod, obs, deep, tunnel, birth, scale, spectro, nova, models, studio, props: { sparkles, rings, stars, near, mini } };
};

export type Name = "mike" | "webb" | "pod" | "obs" | "deep" | "tunnel" | "birth" | "scale" | "spectro" | "nova" | "models" | "studio" | "stars" | "near" | "mini" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Exclude<Name, "models">, THREE.Object3D> = { mike: w.mike.rig.root, webb: w.webb.root, pod: w.pod.root, obs: w.obs.root, deep: w.deep.root, tunnel: w.tunnel.root, birth: w.birth.root, scale: w.scale.root,
    spectro: w.spectro.root, nova: w.nova.root, studio: w.studio, stars: P.stars, near: P.near, mini: P.mini, sparkles: P.sparkles, rings: P.rings[0] };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const m of w.models) m.root.visible = on.has("models");
  for (const m of P.rings) m.visible = on.has("rings");
};
