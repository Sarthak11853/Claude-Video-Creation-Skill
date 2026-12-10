// THE GLOW'S WORLD. Characters and props of "Your Body Glows in the Dark!", built once (memo) and
// posed from the frame alone by the shots in glow.ts.
//
//   Lab        a dark navy laboratory: a glossy floor, a back wall with a window (its sky and sun set per
//              frame for the time-lapse), shelves of softly glowing flasks, a bench with a desk lamp whose
//              bulb and spotlight switch off.
//   Sam        the volunteer: a friendly cartoon adult, fully clothed (coral sweater, blue trousers, shoes),
//              round head with simple cartoon eyes, brows, nose and smile, short dark hair. Arms hang from
//              shoulder pivots with an elbow, posed per frame.
//   Photons    golden points (camera-facing, additive) that leave Sam's face and hands and fade: the
//              EXAGGERATED educational visualisation of ultraweak photon emission (real glow is ~1000x
//              below what eyes can see).
//   Cell       a skin cross-section (epidermis of rounded cells over pink dermis and yellow fat) and the
//              inside of one cell: nucleus, mitochondria, ER ribbons, vesicles; abstract molecules
//              (blue, turning gold when excited) and a reactive oxygen pair; a single golden photon.
//   Kit        Mike (from the tortoise film), his glass science capsule, a magnifier, a sensitive camera on a
//              tripod, three screens with canvas pictures, a comparison stand (bright lamp vs one photon),
//              a cartoon firefly with a glowing lantern.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Ctx, Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, map: DOT, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const capsule = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 12, 32);
const shadowAll = (o: THREE.Object3D, on = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = on; (c as THREE.Mesh).receiveShadow = on; } });
const DOT = (() => { const s = 64, d = new Uint8Array(s * s * 4); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const r = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2), a = Math.max(0, 1 - r) ** 1.8; d.set([255, 255, 255, Math.round(255 * a)], (y * s + x) * 4); } const t = new THREE.DataTexture(d, s, s, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
/** a soft round glow card (turned to the camera by the film) */
export const haloCard = (color: THREE.ColorRepresentation, size: number, opacity = 0.35) => { const m = mesh(new THREE.PlaneGeometry(size, size), halo(color, opacity)); m.userData.bill = true; m.renderOrder = 5; return m; };
const lumpy = (r: number, seed: number, amt = 0.15, detail = 4) => {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, rr = rand(seed), ph = [rr() * 6, rr() * 6, rr() * 6];
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + amt * (Math.sin(v.x * 5 / r + ph[0]) * Math.sin(v.y * 4 / r + ph[1]) * Math.sin(v.z * 6 / r + ph[2])); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};

// ---------------------------------------------------------------- Sam, the volunteer
export type Arm = { shoulder: THREE.Group; elbow: THREE.Group; hand: THREE.Mesh };
export type Person = { root: THREE.Group; body: THREE.Group; head: THREE.Group; arms: { left: Arm; right: Arm }; lidL: THREE.Mesh; lidR: THREE.Mesh; skin: THREE.MeshPhysicalMaterial; smile: THREE.Mesh };
const CP = { skin: "#f2bf97", hair: "#3b2418", sweater: "#ff8a5c", sweaterDeep: "#e86a40", pants: "#3b56a8", shoe: "#2a2f45", white: "#fffaf2", ink: "#1d1630", cheek: "#ff9b9b" };
export const buildPerson = (o: Partial<typeof CP> = {}): Person => {
  const C = { ...CP, ...o };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = satin(C.skin, 0.55), sw = satin(C.sweater, 0.7), pants = satin(C.pants, 0.7);
  for (const sx of [-1, 1]) {
    const leg = mesh(capsule(0.085, 0.52), pants); leg.position.set(sx * 0.1, 0.38, 0); body.add(leg);
    const shoe = mesh(new RoundedBoxGeometry(0.15, 0.09, 0.26, 4, 0.04), glossy(C.shoe, 0.35)); shoe.position.set(sx * 0.1, 0.05, 0.04); body.add(shoe);
  }
  const hips = mesh(new RoundedBoxGeometry(0.36, 0.18, 0.22, 4, 0.08), pants); hips.position.y = 0.7; body.add(hips);
  const torso = mesh(capsule(0.2, 0.32), sw); torso.scale.set(1.05, 1, 0.72); torso.position.y = 0.98; body.add(torso);
  const hem = mesh(new THREE.TorusGeometry(0.205, 0.025, 10, 48), satin(C.sweaterDeep, 0.7)); hem.rotation.x = Math.PI / 2; hem.scale.set(1.05, 0.72, 1); hem.position.y = 0.77; body.add(hem);
  const collar = mesh(new THREE.TorusGeometry(0.075, 0.025, 10, 32), satin(C.sweaterDeep, 0.7)); collar.rotation.x = Math.PI / 2; collar.position.y = 1.25; body.add(collar);
  const neck = mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.12, 20), skin); neck.position.y = 1.29; body.add(neck);
  // head: a round friendly cartoon face
  const head = new THREE.Group(); head.position.y = 1.5; body.add(head);
  const skull = mesh(sphere(0.2, 64, 48), skin); skull.scale.set(1, 1.05, 0.98); head.add(skull);
  const hair = mesh(new THREE.SphereGeometry(0.212, 64, 32, 0, TAU, 0, Math.PI * 0.5), satin(C.hair, 0.5)); hair.rotation.x = -0.35; hair.scale.set(1.02, 1.08, 1.02); hair.position.y = 0.01; head.add(hair);
  const fringe = mesh(capsule(0.05, 0.16), satin(C.hair, 0.5)); fringe.rotation.z = 1.25; fringe.position.set(-0.05, 0.14, 0.15); head.add(fringe);
  for (const sx of [-1, 1]) {
    const ear = mesh(sphere(0.045, 20, 16), skin); ear.scale.set(0.6, 1, 0.8); ear.position.set(sx * 0.198, 0.0, 0); head.add(ear);
    const eye = mesh(sphere(0.04, 24, 16), glossy(C.white, 0.15)); eye.scale.set(0.9, 1.1, 0.6); eye.position.set(sx * 0.07, 0.03, 0.175); head.add(eye);
    const pupil = mesh(sphere(0.024, 20, 14), glossy(C.ink, 0.1)); pupil.position.set(sx * 0.07, 0.025, 0.2); head.add(pupil);
    const hl = mesh(sphere(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" })); hl.position.set(sx * 0.07 - 0.008, 0.035, 0.218); head.add(hl);
    const brow = mesh(capsule(0.009, 0.05), satin(C.hair, 0.5)); brow.rotation.z = Math.PI / 2 + sx * 0.12; brow.position.set(sx * 0.072, 0.095, 0.178); head.add(brow);
    const cheek = mesh(sphere(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: C.cheek, transparent: true, opacity: 0.45, depthWrite: false })); cheek.scale.set(1, 0.6, 0.3); cheek.position.set(sx * 0.115, -0.04, 0.16); head.add(cheek);
  }
  const lid = (sx: number) => { const l = mesh(sphere(0.043, 24, 12, ), skin); l.scale.set(0.95, 0.3, 0.7); l.position.set(sx * 0.07, 0.075, 0.18); head.add(l); return l; };
  const lidL = lid(-1), lidR = lid(1);
  const nose = mesh(sphere(0.026, 20, 14), skin); nose.scale.set(1, 0.9, 0.9); nose.position.set(0, -0.02, 0.2); head.add(nose);
  const smile = mesh(new THREE.TorusGeometry(0.05, 0.011, 10, 32, Math.PI), glossy("#8a2f3a", 0.3)); smile.rotation.z = Math.PI; smile.position.set(0, -0.07, 0.185); smile.rotation.x = -0.25; head.add(smile);
  // arms: shoulder pivot > upper arm > elbow pivot > forearm > hand
  const mkArm = (sx: number): Arm => {
    const shoulder = new THREE.Group(); shoulder.position.set(sx * 0.255, 1.18, 0); body.add(shoulder);
    const ball = mesh(sphere(0.075, 24, 16), sw); shoulder.add(ball);
    const up = mesh(capsule(0.068, 0.2), sw); up.position.y = -0.15; shoulder.add(up);
    const elbow = new THREE.Group(); elbow.position.y = -0.3; shoulder.add(elbow);
    const fore = mesh(capsule(0.062, 0.18), sw); fore.position.y = -0.13; elbow.add(fore);
    const cuff = mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 24), satin(C.sweaterDeep, 0.7)); cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.25; elbow.add(cuff);
    const hand = mesh(sphere(0.062, 24, 16), skin); hand.scale.set(0.9, 1.1, 0.75); hand.position.y = -0.31; elbow.add(hand);
    const thumb = mesh(capsule(0.02, 0.04), skin); thumb.position.set(-sx * 0.05, -0.29, 0.03); thumb.rotation.z = sx * 0.6; elbow.add(thumb);
    return { shoulder, elbow, hand };
  };
  const arms = { left: mkArm(-1), right: mkArm(1) };
  shadowAll(root);
  return { root, body, head, arms, lidL, lidR, skin, smile };
};
export type PersonPose = { at: [number, number, number]; yaw?: number; armL?: [number, number, number]; armR?: [number, number, number]; headYaw?: number; headTilt?: number; blink?: number; scale?: number; bob?: number };
/** arms: [out (raise sideways), forward (swing), elbow bend] in radians */
export const posePerson = (p: Person, o: PersonPose) => {
  p.root.visible = true; p.root.position.set(o.at[0], o.at[1] + (o.bob ?? 0), o.at[2]); p.root.rotation.set(0, o.yaw ?? 0, 0); p.root.scale.setScalar(o.scale ?? 1);
  const set = (a: Arm, v: [number, number, number] | undefined, sx: number) => { const [out, fwd, bend] = v ?? [0.12, 0, 0.15]; a.shoulder.rotation.set(-fwd, 0, sx * out, "ZXY"); a.elbow.rotation.set(-bend, 0, 0); };
  set(p.arms.left, o.armL, -1); set(p.arms.right, o.armR, 1);
  p.head.rotation.set(0, o.headYaw ?? 0, o.headTilt ?? 0);
  const b = o.blink ?? 0; for (const l of [p.lidL, p.lidR]) { l.scale.y = 0.3 + 0.75 * b; l.position.y = 0.075 - 0.04 * b; }
  p.root.updateMatrixWorld(true);
};

// ---------------------------------------------------------------- photons (exaggerated for clarity)
export type Photons = { pts: THREE.Points; pos: Float32Array; col: Float32Array; seeds: number[][] };
const NPH = 420;
const buildPhotons = (): Photons => {
  const pos = new Float32Array(NPH * 3), col = new Float32Array(NPH * 3), g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const tex = (() => { const s = 64, d = new Uint8Array(s * s * 4); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const r = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2), a = Math.min(1, Math.max(0, 1 - r) ** 2.2 * 1.2 + (r < 0.18 ? 1 : 0)); d.set([255, 255, 255, Math.round(255 * a)], (y * s + x) * 4); } const t = new THREE.DataTexture(d, s, s, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.075, map: tex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  pts.frustumCulled = false; pts.renderOrder = 6;
  const r = rand(404), seeds = Array.from({ length: NPH }, () => [r(), r(), r(), r(), r(), r()]);
  return { pts, pos, col, seeds };
};

// ---------------------------------------------------------------- lab
export type Screen = { root: THREE.Group; layer: { canvas: unknown; ctx: Ctx }; tex: THREE.CanvasTexture; w: number; h: number; glow: THREE.Mesh };
const buildScreen = (env: Env, w = 1.1, h = 0.72, stand = 1.05): Screen => {
  const root = new THREE.Group();
  const post = mesh(new THREE.CylinderGeometry(0.035, 0.035, stand, 16), metal("#9aa6c4", 0.3)); post.position.y = stand / 2; root.add(post);
  const foot = mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.05, 32), metal("#9aa6c4", 0.3)); foot.position.y = 0.025; root.add(foot);
  const frame = mesh(new RoundedBoxGeometry(w + 0.1, h + 0.1, 0.07, 4, 0.03), glossy("#20263f", 0.25)); frame.position.y = stand + h / 2; root.add(frame);
  const layer = env.canvas(512, Math.round((512 * h) / w));
  const tex = new THREE.CanvasTexture(layer.canvas as unknown as HTMLCanvasElement); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, stand + h / 2, 0.037); root.add(scr);
  const gl = haloCard("#8fd8ff", w * 2.2, 0.12); gl.position.set(0, stand + h / 2, -0.06); root.add(gl);
  shadowAll(post); shadowAll(frame);
  return { root, layer: layer as Screen["layer"], tex, w: 512, h: Math.round((512 * h) / w), glow: gl };
};
export type Lamp = { root: THREE.Group; bulb: THREE.Mesh; spot: THREE.SpotLight; glow: THREE.Mesh; shade: THREE.Mesh };
const buildLamp = (): Lamp => {
  const root = new THREE.Group(), m = glossy("#f7c948", 0.3);
  const base = mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.05, 32), m); base.position.y = 0.025; root.add(base);
  const a1 = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 12), metal("#c9d1e3")); a1.position.set(0, 0.27, 0); a1.rotation.z = -0.25; root.add(a1);
  const a2 = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 12), metal("#c9d1e3")); a2.position.set(0.16, 0.58, 0); a2.rotation.z = 1.0; root.add(a2);
  const head = new THREE.Group(); head.position.set(0.34, 0.66, 0); head.rotation.z = -0.65; root.add(head);
  const shade = mesh(new THREE.ConeGeometry(0.16, 0.22, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: "#f7c948", roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })); head.add(shade);
  const bulb = mesh(sphere(0.06, 24, 16), glow("#fff1c4", 2.5)); bulb.position.y = -0.08; head.add(bulb);
  const g = haloCard("#ffe9a8", 1.6, 0.5); g.position.y = -0.1; head.add(g);
  const spot = new THREE.SpotLight("#ffe2a8", 30, 7, 0.7, 0.6, 1.6); spot.position.set(0.34, 0.6, 0); root.add(spot, spot.target); spot.target.position.set(0.6, -0.8, 0.4);
  shadowAll(base); shadowAll(a1); shadowAll(a2); shade.castShadow = true;
  return { root, bulb, spot, glow: g, shade };
};
const buildCamera = (): THREE.Group => {
  const root = new THREE.Group(), leg = metal("#5b6378", 0.35);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5, l = mesh(new THREE.CylinderGeometry(0.018, 0.012, 1.25, 10), leg); l.position.set(Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2); l.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); root.add(l); }
  const plate = mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 20), metal("#3b4256")); plate.position.y = 1.2; root.add(plate);
  const body = mesh(new RoundedBoxGeometry(0.34, 0.3, 0.46, 5, 0.05), glossy("#2b3044", 0.25)); body.position.set(0, 1.39, 0); root.add(body);
  for (let i = 0; i < 6; i++) { const fin = mesh(new THREE.BoxGeometry(0.36, 0.012, 0.05), metal("#8f99b3", 0.3)); fin.position.set(0, 1.3 + i * 0.03, -0.25); root.add(fin); }
  const lens = mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.32, 40), glossy("#14172a", 0.2)); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.39, 0.38); root.add(lens);
  const ring = mesh(new THREE.TorusGeometry(0.115, 0.016, 12, 48), metal("#c9a24a", 0.25)); ring.position.set(0, 1.39, 0.54); root.add(ring);
  const glass = mesh(new THREE.CircleGeometry(0.105, 40), new THREE.MeshPhysicalMaterial({ color: "#3d5cff", roughness: 0.05, metalness: 0.2, clearcoat: 1, emissive: new THREE.Color("#2233aa"), emissiveIntensity: 0.4 })); glass.position.set(0, 1.39, 0.545); root.add(glass);
  const led = mesh(sphere(0.022, 12, 8), glow("#ff3355", 2.5)); led.name = "led"; led.position.set(0.12, 1.5, 0.2); root.add(led);
  const ledH = haloCard("#ff5577", 0.25, 0.6); ledH.position.copy(led.position); root.add(ledH);
  shadowAll(root);
  return root;
};
export type Window = { root: THREE.Group; sky: THREE.MeshBasicMaterial; sun: THREE.Mesh; sunGlow: THREE.Mesh; light: THREE.Mesh };

// ---------------------------------------------------------------- the cell
export type Mol = { root: THREE.Group; mat: THREE.MeshPhysicalMaterial; glow: THREE.Mesh };
const buildMol = (): Mol => {
  const root = new THREE.Group(), mat = new THREE.MeshPhysicalMaterial({ color: "#4f8dff", roughness: 0.2, clearcoat: 1, emissive: new THREE.Color("#2a5bff"), emissiveIntensity: 0.25 });
  root.add(mesh(sphere(0.16, 32, 24), mat));
  const stick = glossy("#e8ecff", 0.3);
  for (const [x, y, z] of [[0.3, 0.12, 0], [-0.22, 0.2, 0.12], [0.02, -0.28, -0.1]] as const) {
    const v = new THREE.Vector3(x, y, z), s = mesh(new THREE.CylinderGeometry(0.03, 0.03, v.length(), 12), stick); s.position.copy(v).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); root.add(s);
    const b = mesh(sphere(0.09, 24, 16), mat); b.position.copy(v); root.add(b);
  }
  const g = haloCard("#ffd36a", 1.3, 0); root.add(g);
  return { root, mat, glow: g };
};
const buildRos = (): THREE.Group => {
  const root = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: "#ff3b4e", roughness: 0.2, clearcoat: 1, emissive: new THREE.Color("#ff2040"), emissiveIntensity: 0.35 });
  for (const x of [-0.1, 0.1]) { const b = mesh(sphere(0.12, 32, 24), m); b.position.x = x; root.add(b); }
  const sp = haloCard("#ff6a7a", 0.9, 0.35); root.add(sp);
  return root;
};
export type Cell = { root: THREE.Group; nucleus: THREE.Group; mitos: THREE.Group[]; er: THREE.Mesh[]; vesicles: THREE.InstancedMesh; mols: Mol[]; ros: THREE.Group; photon: THREE.Group; trail: THREE.Mesh[] };
const buildCell = (): Cell => {
  const root = new THREE.Group(), r = rand(77);
  const nucleus = new THREE.Group(); nucleus.position.set(-1.7, 1.9, -3.2); root.add(nucleus);
  nucleus.add(mesh(lumpy(1.15, 3, 0.05), glossy("#8a5cf0", 0.35)));
  const nl = mesh(sphere(0.38, 32, 24), glossy("#5a2fc0", 0.3)); nl.position.set(0.45, 0.35, 0.75); nucleus.add(nl);
  for (let i = 0; i < 18; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), p = mesh(sphere(0.06, 12, 8), glossy("#c6a8ff", 0.3)); p.position.setFromSphericalCoords(1.16, b, a); nucleus.add(p); }
  const mitos: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(), outer = mesh(capsule(0.24, 0.62), new THREE.MeshPhysicalMaterial({ color: "#ff9a3c", roughness: 0.25, clearcoat: 1, transparent: true, opacity: 0.88 })); outer.rotation.z = Math.PI / 2; g.add(outer);
    for (let k = 0; k < 5; k++) { const ridge = mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 24), glossy("#ffd08a", 0.3)); ridge.rotation.y = Math.PI / 2; ridge.position.x = -0.36 + k * 0.18; ridge.scale.set(1, 0.8 - 0.25 * Math.abs(k - 2) / 2, 1); g.add(ridge); }
    root.add(g); mitos.push(g);
  }
  const mpos = [[1.9, 2.6, -2.6], [2.4, 0.6, -1.8], [-2.6, 0.4, -1.6], [0.6, 3.3, -3.6], [-0.3, -0.4, -2.8]];
  mitos.forEach((m, i) => { m.position.set(...(mpos[i] as [number, number, number])); m.rotation.set(r() * 2, r() * 3, r() * 2); });
  const er: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const pts = Array.from({ length: 9 }, (_, k) => new THREE.Vector3(-2.5 + k * 0.6, Math.sin(k * 1.1 + i) * 0.25 + i * 0.32 - 0.6, -4.4 + Math.cos(k * 0.7 + i) * 0.3));
    const t = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.09, 12), glossy("#ff7fb8", 0.35)); t.position.set(0.8, 0.4, 0); root.add(t); er.push(t);
  }
  const vesicles = new THREE.InstancedMesh(sphere(0.12, 20, 14), new THREE.MeshPhysicalMaterial({ color: "#7fe9ff", roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.7 }), 40);
  { const m = new THREE.Matrix4(); for (let i = 0; i < 40; i++) { const s = 0.4 + r() * 0.9; m.compose(new THREE.Vector3((r() - 0.5) * 9, r() * 5 - 0.8, -1 - r() * 5), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); vesicles.setMatrixAt(i, m); } }
  root.add(vesicles);
  const mols = [buildMol(), buildMol(), buildMol()]; mols.forEach((m) => root.add(m.root));
  const ros = buildRos(); root.add(ros);
  const photon = new THREE.Group(); photon.add(mesh(sphere(0.07, 24, 16), glow("#ffe27a", 3))); photon.add(haloCard("#ffd34a", 1.1, 0.75)); root.add(photon);
  const trail = Array.from({ length: 8 }, (_, i) => { const t = mesh(sphere(0.05 * (1 - i / 10), 12, 8), new THREE.MeshBasicMaterial({ color: "#ffd34a", transparent: true, opacity: 0.6 * (1 - i / 8), toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending })); root.add(t); return t; });
  return { root, nucleus, mitos, er, vesicles, mols, ros, photon, trail };
};
export type Skin = { root: THREE.Group; cells: THREE.InstancedMesh; target: THREE.Mesh };
/** a block of skin cut open: rounded epidermis cells on top, pink dermis, yellow fat lobes */
const buildSkin = (): Skin => {
  const root = new THREE.Group(), r = rand(91);
  const derm = mesh(new RoundedBoxGeometry(4.2, 1.0, 2.2, 6, 0.12), satin("#ef8f9c", 0.6)); derm.position.y = -0.1; root.add(derm);
  const fat = new THREE.Group(); root.add(fat);
  for (let i = 0; i < 14; i++) { const b = mesh(lumpy(0.34, 30 + i, 0.08, 3), glossy("#ffd27a", 0.4)); b.position.set(-1.8 + (i % 7) * 0.6, -0.85, (i < 7 ? 0.5 : -0.3)); b.scale.set(1, 0.75, 1); fat.add(b); }
  const epi = mesh(new RoundedBoxGeometry(4.2, 0.18, 2.2, 6, 0.08), satin("#f6c6a6", 0.55)); epi.position.y = 0.5; root.add(epi);
  const cells = new THREE.InstancedMesh(lumpy(0.13, 5, 0.06, 3), satin("#ffd9bf", 0.5), 2 * 15 * 8);
  { const m = new THREE.Matrix4(); let i = 0; for (let row = 0; row < 2; row++) for (let a = 0; a < 15; a++) for (let b = 0; b < 8; b++) { const s = 1 + (r() - 0.5) * 0.2; m.compose(new THREE.Vector3(-1.95 + a * 0.28 + (b % 2) * 0.14, 0.3 + row * 0.2, -0.98 + b * 0.28), new THREE.Quaternion(), new THREE.Vector3(s, 0.8 * s, s)); cells.setMatrixAt(i++, m); } }
  root.add(cells);
  const target = mesh(lumpy(0.16, 6, 0.06, 3), new THREE.MeshPhysicalMaterial({ color: "#ffd9bf", roughness: 0.4, clearcoat: 1, emissive: new THREE.Color("#ff9a6a"), emissiveIntensity: 0.4 })); target.position.set(0.06, 0.55, 1.0); root.add(target);
  const vessel = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-2, -0.2, 1.11), new THREE.Vector3(-0.6, 0.05, 1.11), new THREE.Vector3(0.8, -0.25, 1.11), new THREE.Vector3(2, -0.05, 1.11)]), 60, 0.07, 10), glossy("#d6304e", 0.3)); root.add(vessel);
  shadowAll(root);
  return { root, cells, target };
};

// ---------------------------------------------------------------- firefly
export type Firefly = { root: THREE.Group; wings: THREE.Mesh[]; lantern: THREE.Mesh; light: THREE.PointLight; glow: THREE.Mesh };
const buildFirefly = (): Firefly => {
  const root = new THREE.Group();
  const head = mesh(sphere(0.1, 32, 24), glossy("#2a2440", 0.25)); head.position.set(0, 0.04, 0.2); root.add(head);
  for (const sx of [-1, 1]) {
    const e = mesh(sphere(0.045, 20, 14), glossy("#ffffff", 0.1)); e.position.set(sx * 0.05, 0.07, 0.28); root.add(e);
    const p = mesh(sphere(0.024, 14, 10), glossy("#1a1430", 0.1)); p.position.set(sx * 0.05, 0.07, 0.318); root.add(p);
    const an = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(sx * 0.03, 0.12, 0.24), new THREE.Vector3(sx * 0.07, 0.24, 0.3), new THREE.Vector3(sx * 0.13, 0.3, 0.28)]), 12, 0.008, 6), glossy("#2a2440")); root.add(an);
    const tip = mesh(sphere(0.02, 10, 8), glossy("#2a2440")); tip.position.set(sx * 0.13, 0.3, 0.28); root.add(tip);
  }
  const thorax = mesh(sphere(0.11, 32, 24), glossy("#ff6a3d", 0.3)); thorax.scale.set(1, 0.85, 1); thorax.position.set(0, 0.04, 0.06); root.add(thorax);
  const abd = mesh(sphere(0.14, 32, 24), glossy("#3a3350", 0.3)); abd.scale.set(0.9, 0.8, 1.3); abd.position.set(0, 0.02, -0.15); root.add(abd);
  const lantern = mesh(sphere(0.12, 32, 24), glow("#d8ff6a", 2.2)); lantern.scale.set(0.85, 0.75, 0.9); lantern.position.set(0, -0.01, -0.3); root.add(lantern);
  const g = haloCard("#c8ff5a", 1.4, 0.55); g.position.copy(lantern.position); root.add(g);
  const light = new THREE.PointLight("#d8ff6a", 3, 3, 1.5); light.position.copy(lantern.position); root.add(light);
  const wings = [-1, 1].map((sx) => { const w = mesh(new THREE.CircleGeometry(0.2, 32), new THREE.MeshPhysicalMaterial({ color: "#d9f2ff", roughness: 0.1, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); w.scale.set(0.55, 1, 1); w.geometry.translate(0, 0.2, 0); const piv = new THREE.Group(); piv.position.set(sx * 0.06, 0.12, 0.02); piv.add(w); root.add(piv); w.userData.sx = sx; return w; });
  return { root, wings, lantern, light, glow: g };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; glowLight: THREE.PointLight;
  lab: THREE.Group; floor: THREE.Mesh; wall: THREE.Group; bench: THREE.Group; win: Window; flasks: THREE.Group; lamp: Lamp; mike: Mike; sam: Person; photons: Photons;
  capsule: THREE.Group; magnifier: THREE.Group; cam: THREE.Group; screens: Screen[]; stand: { root: THREE.Group; ref: THREE.Group; refLight: THREE.PointLight; dim: THREE.Group };
  skin: Skin; cell: Cell; fly: Firefly; sparkles: THREE.Group; stars: THREE.InstancedMesh };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff1dc", 2.4); key.position.set(2, 6, 5); scene.add(key, key.target); softShadows(key, { size: 5, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#62e8ff", 2.2); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffb35a", 1.4); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#9fb8ff", "#1a1840", 0.8); scene.add(fill);
  const glowLight = new THREE.PointLight("#ffcf6a", 0, 3, 1.5); scene.add(glowLight);
  // lab
  const lab = new THREE.Group(); scene.add(lab);
  const floor = mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshPhysicalMaterial({ color: "#1d2552", roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; lab.add(floor);
  const wall = new THREE.Group(); lab.add(wall);
  const wp = mesh(new THREE.PlaneGeometry(30, 12), satin("#232c63", 0.85)); wp.position.set(0, 6, -2.6); wp.receiveShadow = true; wall.add(wp);
  const skirting = mesh(new THREE.BoxGeometry(30, 0.12, 0.06), glossy("#2f3a7a", 0.4)); skirting.position.set(0, 0.06, -2.57); wall.add(skirting);
  for (let i = -3; i <= 3; i++) { const strip = mesh(new THREE.BoxGeometry(0.04, 12, 0.02), glossy("#2b3573", 0.5)); strip.position.set(i * 1.9, 6, -2.585); wall.add(strip); }
  // window: frame, sky, sun
  const winRoot = new THREE.Group(); winRoot.position.set(-1.55, 2.15, -2.56); wall.add(winRoot);
  const skyM = new THREE.MeshBasicMaterial({ color: "#7fc8ff", toneMapped: false, fog: false }); const sky = mesh(new THREE.PlaneGeometry(1.3, 1.5), skyM); winRoot.add(sky);
  const sun = mesh(new THREE.CircleGeometry(0.13, 40), new THREE.MeshBasicMaterial({ color: "#fff2b0", toneMapped: false })); sun.position.z = 0.005; winRoot.add(sun);
  const sunGlow = mesh(new THREE.PlaneGeometry(0.9, 0.9), halo("#ffe08a", 0.6)); sunGlow.position.z = 0.004; winRoot.add(sunGlow);
  const hill = mesh(new THREE.CircleGeometry(0.9, 48, 0, Math.PI), new THREE.MeshBasicMaterial({ color: "#2f6b5a", toneMapped: false })); hill.scale.set(1, 0.32, 1); hill.position.set(0.2, -0.75, 0.008); winRoot.add(hill);
  const wf = glossy("#e9eef7", 0.3);
  for (const [x, y, w, h] of [[0, 0.79, 1.44, 0.08], [0, -0.79, 1.44, 0.08], [-0.69, 0, 0.08, 1.66], [0.69, 0, 0.08, 1.66], [0, 0, 0.05, 1.5], [0, 0.05, 1.3, 0.05]] as const) { const b = mesh(new THREE.BoxGeometry(w, h, 0.08), wf); b.position.set(x, y, 0.04); winRoot.add(b); }
  const sill = mesh(new THREE.BoxGeometry(1.6, 0.06, 0.25), wf); sill.position.set(0, -0.86, 0.12); winRoot.add(sill);
  const winLight = mesh(new THREE.PlaneGeometry(2.6, 2.8), halo("#bfe4ff", 0.15)); winLight.position.z = 0.1; winRoot.add(winLight);
  const win: Window = { root: winRoot, sky: skyM, sun, sunGlow, light: winLight };
  // shelves with glowing flasks
  const flasks = new THREE.Group(); flasks.position.set(1.4, 0, -2.5); wall.add(flasks);
  { const r = rand(12), cols = ["#62f4ff", "#ff7eb6", "#7dff9a", "#ffd23f", "#b58cff"];
    for (let s = 0; s < 2; s++) { const sh = mesh(new RoundedBoxGeometry(1.9, 0.05, 0.3, 3, 0.02), glossy("#e9eef7", 0.35)); sh.position.set(0, 1.8 + s * 0.7, 0.12); flasks.add(sh);
      for (let k = 0; k < 5; k++) { const c = cols[(k + s * 2) % 5], h = 0.18 + r() * 0.16, fl = new THREE.Group(); fl.position.set(-0.75 + k * 0.37, 1.83 + s * 0.7, 0.12); flasks.add(fl);
        const g = mesh(new THREE.CylinderGeometry(0.05, 0.09, h, 20), new THREE.MeshPhysicalMaterial({ color: "#e8fbff", roughness: 0.05, transparent: true, opacity: 0.3, clearcoat: 1, depthWrite: false })); g.position.y = h / 2; fl.add(g);
        const liq = mesh(new THREE.CylinderGeometry(0.045, 0.082, h * 0.55, 20), glow(c, 1.1)); liq.position.y = h * 0.28; fl.add(liq);
        const hg = haloCard(c, 0.6, 0.22); hg.position.y = h * 0.4; fl.add(hg); } } }
  // bench
  const bench = new THREE.Group(); bench.position.set(0.5, 0, -1.9); lab.add(bench);
  { const top = mesh(new RoundedBoxGeometry(2.4, 0.08, 0.8, 4, 0.03), glossy("#1fb3a6", 0.3)); top.position.y = 0.9; bench.add(top);
    const box = mesh(new RoundedBoxGeometry(2.3, 0.84, 0.74, 4, 0.06), glossy("#e9eef7", 0.35)); box.position.y = 0.44; bench.add(box);
    for (let i = 0; i < 3; i++) { const h = mesh(new THREE.BoxGeometry(0.3, 0.03, 0.02), metal("#9aa6c4")); h.position.set(-0.75 + i * 0.75, 0.7, 0.38); bench.add(h); }
    shadowAll(bench); }
  const lamp = buildLamp(); lamp.root.position.set(-0.45, 0.94, -1.75); lamp.root.rotation.y = -0.2; lab.add(lamp.root);
  // characters and kit
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const sam = buildPerson(); scene.add(sam.root);
  const photons = buildPhotons(); scene.add(photons.pts);
  const capsuleG = new THREE.Group(); scene.add(capsuleG);
  { const gl = mesh(sphere(0.78, 64, 40), new THREE.MeshPhysicalMaterial({ color: "#c6f6ff", roughness: 0.05, transparent: true, opacity: 0.17, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide })); gl.position.y = 0.5; capsuleG.add(gl);
    const collar = mesh(new THREE.TorusGeometry(0.62, 0.09, 20, 96), glossy("#17b8ab", 0.25)); collar.rotation.x = Math.PI / 2; capsuleG.add(collar);
    const base = mesh(sphere(0.6, 48, 24), glossy("#e9eef7", 0.3)); base.scale.set(1, 0.32, 1); base.position.y = -0.06; capsuleG.add(base);
    const lampB = mesh(sphere(0.08, 16, 12), glow("#ffe680", 2)); lampB.position.set(0, 0.05, 0.62); capsuleG.add(lampB); const lh = haloCard("#ffe680", 0.5, 0.4); lh.position.copy(lampB.position); capsuleG.add(lh);
    for (const sx of [-1, 1]) { const fin = mesh(new RoundedBoxGeometry(0.08, 0.22, 0.3, 3, 0.03), glossy("#ff8a5c", 0.3)); fin.position.set(sx * 0.62, -0.08, -0.2); capsuleG.add(fin); } }
  const magnifier = new THREE.Group(); scene.add(magnifier);
  { const ring = mesh(new THREE.TorusGeometry(0.2, 0.025, 16, 64), metal("#e0b04a", 0.2)); ring.position.y = 0.42; magnifier.add(ring);
    const lens = mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.02, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); lens.position.y = 0.42; magnifier.add(lens);
    const handle = mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.24, 16), glossy("#0f8f86", 0.3)); handle.position.y = 0.11; magnifier.add(handle); }
  const cam = buildCamera(); scene.add(cam);
  const screens = [buildScreen(env, 1.5, 1.0, 0.95), buildScreen(env, 0.9, 1.15, 0.75), buildScreen(env, 0.9, 1.15, 0.75)]; screens.forEach((s) => scene.add(s.root));
  // comparison stand: a bright reference lamp and one tiny photon
  const standRoot = new THREE.Group(); scene.add(standRoot);
  const disc = mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.16, 64), glossy("#e9eef7", 0.3)); disc.position.y = 0.08; disc.receiveShadow = true; standRoot.add(disc);
  const rim = mesh(new THREE.TorusGeometry(1.3, 0.025, 10, 96), glow("#62e8ff", 1.2)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.16; standRoot.add(rim);
  const ref = new THREE.Group(); ref.position.set(-0.55, 0.16, -0.1); standRoot.add(ref);
  { const post = mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.6, 16), metal("#c9d1e3")); post.position.y = 0.3; ref.add(post);
    const bulb = mesh(sphere(0.2, 40, 30), glow("#fff3c8", 2.2)); bulb.position.y = 0.8; ref.add(bulb);
    const sock = mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 20), metal("#9aa6c4")); sock.position.y = 0.6; ref.add(sock);
    const hg = haloCard("#ffe9a8", 2.6, 0.55); hg.position.y = 0.8; ref.add(hg); }
  const refLight = new THREE.PointLight("#ffe2a8", 6, 5, 1.6); refLight.position.set(-0.55, 1.0, -0.1); standRoot.add(refLight);
  const dim = new THREE.Group(); dim.position.set(0.55, 0.16, -0.1); standRoot.add(dim);
  { const post = mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.6, 16), metal("#c9d1e3")); post.position.y = 0.3; dim.add(post);
    const dome = mesh(sphere(0.22, 40, 24, ), new THREE.MeshPhysicalMaterial({ color: "#e8fbff", roughness: 0.03, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false })); dome.position.y = 0.8; dim.add(dome);
    const ph = mesh(sphere(0.022, 16, 12), glow("#ffd34a", 2.2)); ph.position.y = 0.8; dim.add(ph);
    const hg = haloCard("#ffd34a", 0.22, 0.6); hg.position.y = 0.8; dim.add(hg); }
  shadowAll(ref, true); dim.traverse((o) => { (o as THREE.Mesh).castShadow = false; });
  const skin = buildSkin(); scene.add(skin.root);
  const cell = buildCell(); scene.add(cell.root);
  const fly = buildFirefly(); scene.add(fly.root);
  // sparkles
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 20; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), halo("#ffe9a8", 0.45))); sparkles.add(s); } }
  // tiny star lights for the exhibit and the dark lab
  const stars = new THREE.InstancedMesh(sphere(0.02, 8, 6), glow("#bfe8ff", 1.6), 160);
  { const r = rand(33), m = new THREE.Matrix4(); for (let i = 0; i < 160; i++) { const s = 0.5 + r() * 1.2; m.compose(new THREE.Vector3((r() - 0.5) * 12, 0.4 + r() * 6, -2.5 + r() * 0.05), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); stars.setMatrixAt(i, m); } }
  scene.add(stars);
  return { scene, key, rimA, rimB, fill, glowLight, lab, floor, wall, bench, win, flasks, lamp, mike, sam, photons, capsule: capsuleG, magnifier, cam, screens, stand: { root: standRoot, ref, refLight, dim },
    skin, cell, fly, sparkles, stars };
};
export type Name = "lab" | "wall" | "bench" | "lamp" | "flasks" | "mike" | "sam" | "photons" | "capsule" | "magnifier" | "cam" | "screen0" | "screen1" | "screen2" | "stand" | "skin" | "cell" | "fly" | "sparkles" | "stars";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { lab: w.lab, wall: w.wall, bench: w.bench, lamp: w.lamp.root, flasks: w.flasks, mike: w.mike.rig.root, sam: w.sam.root, photons: w.photons.pts, capsule: w.capsule, magnifier: w.magnifier,
    cam: w.cam, screen0: w.screens[0].root, screen1: w.screens[1].root, screen2: w.screens[2].root, stand: w.stand.root, skin: w.skin.root, cell: w.cell.root, fly: w.fly.root, sparkles: w.sparkles, stars: w.stars };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k as Name);
  if (on.has("lab") && !on.has("wall")) w.wall.visible = false;
  if (!on.has("lab")) { w.wall.visible = false; w.bench.visible = false; w.lamp.root.visible = false; }
};
