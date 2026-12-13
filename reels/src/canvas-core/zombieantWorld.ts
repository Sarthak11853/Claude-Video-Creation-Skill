// THE ZOMBIE-ANT FILM'S WORLD. Characters and props of "The Fungus That Turns Ants Into Zombies!", built once (memo)
// and posed from the frame alone by the shots in zombieant.ts.
//
//   Ant       a cartoon carpenter ant (Camponotus): heart-ish head with big glossy eyes, curved mandibles, elbowed
//             antennae, a two-part mesosoma, a petiole node, a big rounded gaster, six legs on a tripod gait. Built
//             in body space (+z forward, y up, feet on y = 0) so the same rig walks on a branch, climbs a stem or
//             hangs under a leaf. One hero carries the Ophiocordyceps stalk (it grows from the back of the head).
//   Cutaway   a translucent ant (a fresnel shell) with simplified insides: pink muscles in the head and thorax, a blue
//             brain, golden fungal cells that spread through the body around the muscles but never into the brain,
//             and golden strands wound round the muscles.
//   Forest    a rainforest floor with leaf litter, waxy leaves with veins, stems and plants, tall trunks, sun rays,
//             floating motes and dew; a branch for an ant trail, a tall stem with a leaf, a mossy log.
//   Props     Mike's lantern, magnifying lens and binoculars, a stylised fungal spore, a cartoon zombie silhouette.
// ALL OF IT IS A STYLISED, FAMILY-FRIENDLY ILLUSTRATION: the insides, the cells and the spores are educational
// symbols, simplified and not to scale; nothing is graphic. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { haloCard } from "./glowWorld";
import { buildPlatform } from "./gpsWorld";

const TAU = Math.PI * 2;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.7) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.2) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.08 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
const add = (color: THREE.ColorRepresentation, opacity = 0.3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const shadowAll = (o: THREE.Object3D, on = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = on; (c as THREE.Mesh).receiveShadow = on; } });
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const noise3 = (seed: number) => {
  const r = rand(seed), P = Array.from({ length: 512 }, () => r());
  const h = (x: number, y: number, z: number) => P[(((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 512];
  const sm = (t: number) => t * t * (3 - 2 * t), l = (a: number, b: number, t: number) => a + (b - a) * t;
  const n = (x: number, y: number, z: number) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), xf), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf), zf); };
  return (x: number, y: number, z: number, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };
};
const UP = v3(0, 1, 0), _d = v3();
/** stretch a unit cylinder (height 1 along y, centred) from a to b */
export const between = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => { _d.subVectors(b, a); const L = Math.max(1e-5, _d.length()); m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, _d.multiplyScalar(1 / L)); m.scale.set(1, L, 1); };

export const holoMat = (color: THREE.ColorRepresentation, k = 1) => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: k } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 uC; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = (0.1 + 0.9 * pow(f, 2.2)) * uK; gl_FragColor = vec4(uC * a * 1.5, a); }",
});

// ---------------------------------------------------------------- THE ANT
export type Leg = { side: number; pair: number; hip: THREE.Vector3; femur: THREE.Mesh; tibia: THREE.Mesh; knee: THREE.Mesh; foot: THREE.Mesh };
export type Antenna = { side: number; base: THREE.Vector3; scape: THREE.Mesh; funic: THREE.Mesh; elbow: THREE.Mesh; club: THREE.Mesh };
export type Stalk = { root: THREE.Group; tube: THREE.Mesh; curve: THREE.CatmullRomCurve3; count: number; cushion: THREE.Mesh; tip: THREE.Mesh };
export type Inner = { root: THREE.Group; brain: THREE.Group; muscles: THREE.Mesh[]; cells: THREE.InstancedMesh; cellPos: THREE.Vector3[]; cellOrder: number[]; cellHead: boolean[]; strands: THREE.Mesh[]; brainRing: THREE.Mesh };
export type Ant = { root: THREE.Group; body: THREE.Group; head: THREE.Group; jaws: THREE.Group[]; legs: Leg[]; antennae: Antenna[]; gaster: THREE.Mesh; eyes: THREE.Mesh[]; stalk?: Stalk; inner?: Inner; shell: THREE.Material[] };
export const NCELL = 340;
const NECK = v3(0, 0.36, 0.42);
const buildStalk = (): Stalk => {
  const root = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([v3(0, 0.1, -0.06), v3(0, 0.38, -0.16), v3(0.04, 0.7, -0.14), v3(0.02, 1.0, -0.04), v3(-0.02, 1.25, 0.04)]);
  const tube = mesh(new THREE.TubeGeometry(curve, 72, 0.038, 10, false), satin("#e8c88a", 0.55)); root.add(tube);
  { const g = tube.geometry as THREE.BufferGeometry, p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 11) / 72; c.set("#7a5a3a").lerp(new THREE.Color("#f0d6a0"), sstep(0, 0.7, t)); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); (tube.material as THREE.MeshPhysicalMaterial).vertexColors = true; (tube.material as THREE.MeshPhysicalMaterial).color.set("#ffffff"); }
  const cg = new THREE.IcosahedronGeometry(1, 4), fb = noise3(77), cp = cg.attributes.position, q = v3();
  for (let i = 0; i < cp.count; i++) { q.fromBufferAttribute(cp, i); const k = 1 + 0.12 * (fb(q.x * 4 + 3, q.y * 4 + 3, q.z * 4 + 3) - 0.5); cp.setXYZ(i, q.x * k, q.y * k, q.z * k); }
  cg.computeVertexNormals();
  const cushion = mesh(cg, satin("#c27a3a", 0.55)); cushion.position.copy(curve.getPoint(0.62)); root.add(cushion);
  const tip = mesh(sphere(0.03, 16, 12), satin("#f4e2b8", 0.5)); root.add(tip);
  shadowAll(root, true);
  return { root, tube, curve, count: (tube.geometry.index as THREE.BufferAttribute).count, cushion, tip };
};
/** grow the stalk to a fraction g (0..1) */
export const growStalk = (s: Stalk, g: number) => {
  s.root.visible = g > 0.005; const segs = Math.floor(Math.min(1, g) * 72);
  s.tube.geometry.setDrawRange(0, segs * 10 * 6);
  s.tip.position.copy(s.curve.getPoint(Math.max(0.01, Math.min(1, g))));
  const c = sstep(0.55, 0.85, g); s.cushion.scale.set(0.055 * c + 0.001, 0.11 * c + 0.001, 0.055 * c + 0.001);
};
const buildInner = (ant: { body: THREE.Group; head: THREE.Group }): Inner => {
  const root = new THREE.Group(); ant.body.add(root);
  const muscleMat = satin("#ff7f8f", 0.55), muscles: THREE.Mesh[] = [];
  const addMuscle = (parent: THREE.Object3D, at: THREE.Vector3, s: THREE.Vector3, rz = 0) => { const m = mesh(sphere(1, 28, 18), muscleMat); m.position.copy(at); m.scale.copy(s); m.rotation.z = rz; parent.add(m); muscles.push(m); return m; };
  // the head's big jaw muscles (on each side of the brain), the thorax's leg muscles
  addMuscle(ant.head, v3(-0.1, -0.03, 0.1), v3(0.07, 0.085, 0.11), 0.2); addMuscle(ant.head, v3(0.1, -0.03, 0.1), v3(0.07, 0.085, 0.11), -0.2);
  addMuscle(root, v3(-0.055, 0.34, 0.26), v3(0.06, 0.07, 0.11)); addMuscle(root, v3(0.055, 0.34, 0.26), v3(0.06, 0.07, 0.11));
  addMuscle(root, v3(0, 0.32, 0.1), v3(0.06, 0.06, 0.09));
  const brain = new THREE.Group(); brain.position.set(0, 0.07, 0.07); ant.head.add(brain);
  const bm = new THREE.MeshPhysicalMaterial({ color: "#4fa8ff", roughness: 0.3, clearcoat: 1, emissive: "#1d5fd0", emissiveIntensity: 0.6 });
  for (const s of [-1, 1]) { const l = mesh(sphere(0.055, 28, 20), bm); l.position.set(s * 0.04, 0, 0); l.scale.set(1, 0.85, 1.1); brain.add(l); }
  const brainRing = mesh(new THREE.TorusGeometry(0.11, 0.008, 8, 64), glow("#7fd0ff", 1.6)); brainRing.position.copy(brain.position); ant.head.add(brainRing);
  // fungal cells: inside the head (around the jaw muscles, never the brain), the thorax and the gaster
  const r = rand(4242), cellPos: THREE.Vector3[] = [], cellHead: boolean[] = [], cellOrder: number[] = [];
  const inEll = (c: THREE.Vector3, s: THREE.Vector3) => { for (;;) { const p = v3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); if (p.lengthSq() < 1) return p.multiply(s).add(c); } };
  const start = v3(0, 0.36, -0.32);
  for (let i = 0; i < NCELL; i++) {
    const u = r(); let p: THREE.Vector3, head = false;
    if (u < 0.45) { p = inEll(v3(0, 0.36, -0.32), v3(0.19, 0.16, 0.24)); }
    else if (u < 0.72) { p = inEll(v3(0, 0.34, 0.2), v3(0.1, 0.09, 0.17)); }
    else { head = true; const s = r() < 0.5 ? -1 : 1; p = inEll(v3(s * 0.1, -0.03, 0.1), v3(0.09, 0.1, 0.13)); }
    cellPos.push(p); cellHead.push(head);
    const world = head ? p.clone().add(NECK).add(v3(0, 0, 0.1)) : p; cellOrder.push(world.distanceTo(start) / 1.0 + r() * 0.12);
  }
  const mx = Math.max(...cellOrder); for (let i = 0; i < NCELL; i++) cellOrder[i] /= mx;
  const cells = new THREE.InstancedMesh(sphere(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: "#ffc93a", roughness: 0.3, emissive: "#ff9a1a", emissiveIntensity: 0.8, clearcoat: 1 }), NCELL); cells.frustumCulled = false;
  // body cells live in body space; head cells are shown by a second instanced mesh in head space
  root.add(cells);
  // fungal strands: golden threads wound round each muscle
  const strands: THREE.Mesh[] = [], sm = glow("#ffcf4a", 1.3);
  for (const m of muscles) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 80; i++) { const t = i / 80, a = t * TAU * 3.5, y = (t - 0.5) * 1.7; const rr = Math.sqrt(Math.max(0.05, 1 - y * y * 0.32)) * 1.12; pts.push(v3(Math.cos(a) * rr, Math.sin(a) * rr * 0.9, y)); }
    const s = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.06, 6, false), sm); s.position.copy(m.position); s.scale.copy(m.scale); s.rotation.copy(m.rotation); m.parent!.add(s); strands.push(s); }
  return { root, brain, muscles, cells, cellPos, cellOrder, cellHead, strands, brainRing };
};
export const buildAnt = (o: { holo?: boolean; stalk?: boolean; seed?: number } = {}): Ant => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hm = o.holo ? holoMat("#8fe8ff", 1.25) : null;
  const headM = hm ?? glossy("#6e2c18", 0.32), thoM = hm ?? glossy("#7c3a1e", 0.32), gasM = hm ?? glossy("#2e1710", 0.28), legM = hm ?? glossy("#4a2214", 0.35);
  // mesosoma (two lobes) and petiole
  const pro = mesh(sphere(1, 36, 24), thoM); pro.position.set(0, 0.35, 0.25); pro.scale.set(0.12, 0.11, 0.15); body.add(pro);
  const pro2 = mesh(sphere(1, 36, 24), thoM); pro2.position.set(0, 0.33, 0.1); pro2.scale.set(0.095, 0.095, 0.12); body.add(pro2);
  const pet = mesh(sphere(1, 24, 16), thoM); pet.position.set(0, 0.34, -0.03); pet.scale.set(0.05, 0.075, 0.05); body.add(pet);
  const gaster = mesh(sphere(1, 48, 32), gasM); gaster.position.set(0, 0.37, -0.32); gaster.scale.set(0.21, 0.185, 0.27); body.add(gaster);
  if (!o.holo) { // faint segment bands on the gaster
    for (let i = 0; i < 3; i++) { const b = mesh(new THREE.TorusGeometry(1, 0.035, 8, 48), glossy("#4a2618", 0.4)); b.position.set(0, 0.37, -0.22 - i * 0.12); b.scale.set(0.205 * Math.cos(0.4 * i), 0.18 * Math.cos(0.4 * i), 1); body.add(b); } }
  // head
  const head = new THREE.Group(); head.position.copy(NECK); body.add(head);
  const hd = mesh(sphere(1, 40, 28), headM); hd.position.set(0, 0.02, 0.12); hd.scale.set(0.17, 0.15, 0.15); head.add(hd);
  for (const s of [-1, 1]) { const lobe = mesh(sphere(1, 24, 16), headM); lobe.position.set(s * 0.08, 0.06, 0.06); lobe.scale.set(0.1, 0.1, 0.1); head.add(lobe); }
  const eyes: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const e = mesh(sphere(0.062, 28, 20), o.holo ? holoMat("#bff6ff", 1.5) : new THREE.MeshPhysicalMaterial({ color: "#0b0b14", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 })); e.position.set(s * 0.135, 0.05, 0.16); head.add(e); eyes.push(e);
    if (!o.holo) { const hl = mesh(sphere(0.016, 12, 8), glow("#ffffff", 1.4)); hl.position.set(s * 0.15, 0.085, 0.205); head.add(hl); }
  }
  const jaws: THREE.Group[] = [];
  for (const s of [-1, 1]) { const j = new THREE.Group(); j.position.set(s * 0.06, -0.06, 0.25); head.add(j);
    const arc = mesh(new THREE.TorusGeometry(0.09, 0.022, 10, 20, 1.5), o.holo ? hm! : glossy("#3a180c", 0.3)); arc.rotation.set(Math.PI / 2, 0, s < 0 ? -0.2 : Math.PI + 0.2 - 1.5); arc.position.set(s * 0.08, 0, 0.0); j.add(arc);
    jaws.push(j); }
  // antennae: a long scape up and out, an elbow, a funiculus forward
  const cyl = (r: number) => new THREE.CylinderGeometry(r, r, 1, 10);
  const antennae: Antenna[] = [];
  for (const s of [-1, 1]) { const base = v3(s * 0.06, 0.1, 0.22);
    const scape = mesh(cyl(0.014), legM), funic = mesh(cyl(0.012), legM), elbow = mesh(sphere(0.02, 12, 8), legM), club = mesh(sphere(0.026, 12, 8), legM); head.add(scape, funic, elbow, club);
    antennae.push({ side: s, base, scape, funic, elbow, club }); }
  // legs: three pairs on the mesosoma
  const legs: Leg[] = [];
  for (let pair = 0; pair < 3; pair++) for (const s of [-1, 1]) {
    const hip = v3(s * 0.07, 0.28, [0.28, 0.17, 0.07][pair]);
    const femur = mesh(cyl(0.022), legM), tibia = mesh(cyl(0.017), legM), knee = mesh(sphere(0.028, 12, 8), legM), foot = mesh(sphere(0.02, 10, 8), legM); body.add(femur, tibia, knee, foot);
    legs.push({ side: s, pair, hip, femur, tibia, knee, foot }); }
  const ant: Ant = { root, body, head, jaws, legs, antennae, gaster, eyes, shell: [headM, thoM, gasM, legM] };
  if (o.stalk) { ant.stalk = buildStalk(); ant.stalk.root.position.set(0, 0.05, -0.02); head.add(ant.stalk.root); growStalk(ant.stalk, 0); }
  if (o.holo) ant.inner = buildInner(ant); else shadowAll(root, true);
  antPose(ant, 0, {});
  return ant;
};
export type AntPose = { phase?: number; stride?: number; lift?: number; headPitch?: number; headYaw?: number; jaw?: number; wiggle?: number; crouch?: number; spread?: number; still?: number; grip?: number };
const _a = v3(), _b = v3(), _c = v3();
/** pose the ant's legs (tripod gait by phase), head, jaws and antennae; f drives the small idle motions */
export const antPose = (a: Ant, f: number, o: AntPose) => {
  const stride = o.stride ?? 0, lift = o.lift ?? 0.09, crouch = o.crouch ?? 0, spread = o.spread ?? 1, still = o.still ?? 0;
  a.body.position.y = -crouch;
  for (const l of a.legs) {
    const tri = (l.pair === 1 ? l.side > 0 : l.side < 0) ? 0 : 0.5, t = (((o.phase ?? 0) + tri) % 1 + 1) % 1;
    let dz = 0, up = 0;
    if (stride > 0) { if (t < 0.5) dz = stride * (0.5 - t / 0.5); else { const u = (t - 0.5) / 0.5; dz = stride * (-0.5 + u); up = Math.sin(Math.PI * u) * lift; } }
    const foot = _a.set(l.side * [0.46, 0.52, 0.46][l.pair] * spread, up + crouch, l.hip.z + [0.3, 0.0, -0.34][l.pair] + dz);
    const knee = _b.copy(l.hip).lerp(foot, 0.42).add(_c.set(l.side * 0.08, 0.26 - crouch * 0.4, 0));
    between(l.femur, l.hip, knee); between(l.tibia, knee, foot); l.knee.position.copy(knee); l.foot.position.copy(foot);
  }
  a.head.rotation.set(o.headPitch ?? 0, o.headYaw ?? 0, 0);
  const jw = o.jaw ?? 0.35; a.jaws.forEach((j, i) => { j.rotation.y = (i === 0 ? -1 : 1) * (jw - 0.2); });
  const wg = (o.wiggle ?? 1) * (1 - still);
  for (const an of a.antennae) {
    const sw = 0.15 * Math.sin(f / 7 + an.side * 1.3) * wg, sw2 = 0.12 * Math.sin(f / 5 + an.side) * wg;
    const elbow = _a.copy(an.base).add(_c.set(an.side * (0.17 + sw * 0.3), 0.24 + sw * 0.2, 0.04));
    const tip = _b.copy(elbow).add(_c.set(an.side * (0.1 + sw2 * 0.4), 0.02 + sw2 * 0.6, 0.27));
    between(an.scape, an.base, elbow); between(an.funic, elbow, tip); an.elbow.position.copy(elbow); an.club.position.copy(tip);
  }
};
/** show the fungal cells that have spread so far (0..1), and how far the strands have wound round the muscles */
export const spreadCells = (a: Ant, k: number, strands = 0, f = 0) => {
  const I = a.inner!; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = v3(), p = v3(), hw = v3();
  for (let i = 0; i < NCELL; i++) { const on = sstep(I.cellOrder[i] - 0.05, I.cellOrder[i] + 0.03, k), sz = 0.016 * on * (0.85 + 0.25 * Math.sin(f / 9 + i));
    if (I.cellHead[i]) { hw.copy(I.cellPos[i]).applyEuler(a.head.rotation).add(a.head.position); p.copy(hw); } else p.copy(I.cellPos[i]);
    s.setScalar(sz); m.compose(p, q, s); I.cells.setMatrixAt(i, m); }
  I.cells.instanceMatrix.needsUpdate = true;
  for (const st of I.strands) { const c = (st.geometry.index as THREE.BufferAttribute).count; st.visible = strands > 0.01; st.geometry.setDrawRange(0, Math.floor(strands * c / 36) * 36); }
};

// ---------------------------------------------------------------- LEAVES AND PLANTS
/** a waxy rainforest leaf from its base (the origin) along +z: pointed tip, a cupped blade, a drooping tip, pale veins */
export const leafGeo = (len = 1, wid = 0.45, cup = 0.3, droop = 0.35, tip = 0.8, flat = false) => {
  const g = new THREE.PlaneGeometry(1, 1, 14, 30), p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5;
    const w = Math.pow(Math.sin(Math.PI * Math.pow(v, tip)), 0.85) * (1 - 0.08 * v);
    const x = u * wid * 0.5 * w, z = v * len, y = flat ? 0 : -cup * u * u * w * wid * 0.5 + len * (0.18 * v - droop * v * v);
    p.setXYZ(i, x, y, z);
    const au = Math.abs(u), mid = Math.pow(1 - au, 10), vein = sstep(0.82, 1, Math.cos((v * 9 - au * 2.6) * TAU)) * (1 - au * 0.6) * sstep(0.02, 0.1, v);
    const lum = 0.72 + 0.26 * mid + 0.12 * vein - 0.16 * au * au; col.set([lum, lum, lum * 0.95], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
};
const LEAF = leafGeo(), LEAF_B = leafGeo(1, 0.55, 0.2, 0.25, 0.7), LEAF_LITTER = leafGeo(1, 0.5, 0.05, 0, 0.8, true);
export const leafMat = (color: THREE.ColorRepresentation) => new THREE.MeshPhysicalMaterial({ color, vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25, sheen: 0.3, sheenColor: new THREE.Color("#d9ffb0") });
const barkMat = (c = "#6b4a2e") => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
const plant = (r: () => number, s: number, hue: string) => {
  const g = new THREE.Group(), h = (1.2 + r() * 1.3) * s, lean = (r() - 0.5) * 0.3;
  const curve = new THREE.CatmullRomCurve3([v3(0, 0, 0), v3(lean * 0.4 * h, h * 0.5, 0), v3(lean * h, h, 0.05 * h)]);
  g.add(mesh(new THREE.TubeGeometry(curve, 16, 0.03 * s, 8, false), satin("#3f8f3a", 0.6)));
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const t = 0.35 + 0.65 * (i / n), p = curve.getPoint(t), L = (0.6 + r() * 0.5) * s;
    const lf = mesh(r() < 0.5 ? LEAF : LEAF_B, leafMat(new THREE.Color(hue).offsetHSL((r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.12))); lf.position.copy(p); lf.scale.setScalar(L); lf.rotation.set(-0.5 - r() * 0.5, r() * TAU, 0, "YXZ"); g.add(lf); }
  shadowAll(g, true); return g;
};

// ---------------------------------------------------------------- THE FOREST
export type Forest = { root: THREE.Group; floor: THREE.Mesh; litter: THREE.InstancedMesh; plants: THREE.Group; back: THREE.InstancedMesh; trunks: THREE.Group; rays: THREE.Group; motes: THREE.InstancedMesh; moteSeeds: number[][] };
const RAYTEX = (() => { const W = 64, H = 256, d = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = Math.abs(x / (W - 1) - 0.5) * 2, v = y / (H - 1), a = Math.pow(1 - u, 2) * sstep(0, 0.25, v) * sstep(1, 0.6, v); d.set([255, 255, 255, Math.round(255 * a)], (y * W + x) * 4); }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
export const NMOTE = 90;
const buildForest = (): Forest => {
  const root = new THREE.Group(), r = rand(2201), fb = noise3(2202);
  const g = new THREE.PlaneGeometry(40, 40, 160, 160); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = fb(x * 0.4 + 5, 1, z * 0.4 + 5), m = fb(x * 1.5, 2, z * 1.5, 3);
    p.setY(i, (n - 0.5) * 0.35 + (m - 0.5) * 0.05);
    c.set("#5a3a22").lerp(new THREE.Color("#2f5a26"), sstep(0.45, 0.65, n)).lerp(new THREE.Color("#7a5530"), sstep(0.55, 0.75, m) * 0.5); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const floor = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); floor.receiveShadow = true; root.add(floor);
  const NL = 420, litter = new THREE.InstancedMesh(LEAF_LITTER, new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), NL);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cols = ["#b8692e", "#d9903a", "#8a4a22", "#c9a24a", "#6f8a2e", "#a0562a"];
    for (let i = 0; i < NL; i++) { const x = (r() - 0.5) * 16, z = (r() - 0.5) * 16, s = 0.15 + r() * 0.25; e.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3); q.setFromEuler(e);
      m.compose(v3(x, (fb(x * 0.4 + 5, 1, z * 0.4 + 5) - 0.5) * 0.35 + 0.015, z), q, v3(s, s, s)); litter.setMatrixAt(i, m); litter.setColorAt(i, c.set(cols[i % cols.length]).offsetHSL(0, 0, (r() - 0.5) * 0.1)); } }
  litter.receiveShadow = true; root.add(litter);
  const plants = new THREE.Group(); root.add(plants);
  const hues = ["#2f9a3a", "#3fb04a", "#1f8a5a", "#5cc04a", "#2a7f6a"];
  for (let i = 0; i < 16; i++) { const a = Math.PI * (1.08 + 0.84 * r()), d = 3 + r() * 4.5, pl = plant(r, 0.9 + r() * 0.8, hues[i % hues.length]); pl.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 1.5); pl.rotation.y = r() * TAU; plants.add(pl); }
  // distant foliage: big leaves standing round the clearing
  const NBK = 220, back = new THREE.InstancedMesh(LEAF_B, leafMat("#ffffff"), NBK);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), bc = ["#1f7a3a", "#2a9a4a", "#126a4a", "#3a8f2a", "#0f5a3f", "#4aa03a"];
    for (let i = 0; i < NBK; i++) { const a = -Math.PI * 0.95 + r() * Math.PI * 0.9 - Math.PI * 0.05, d = 7 + r() * 9, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 1.8 + r() * 3.2;
      e.set(-1.0 - r() * 0.6, Math.atan2(-x, -z) + Math.PI + (r() - 0.5) * 1.6, (r() - 0.5) * 0.6, "YXZ"); q.setFromEuler(e);
      m.compose(v3(x, r() * 5.5, z), q, v3(s, s, s)); back.setMatrixAt(i, m); back.setColorAt(i, c.set(bc[i % bc.length]).offsetHSL(0, 0, (r() - 0.5) * 0.1)); } }
  root.add(back);
  const trunks = new THREE.Group(); root.add(trunks);
  for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 22, z = -8 - r() * 8, rr = 0.35 + r() * 0.5; const t = mesh(new THREE.CylinderGeometry(rr * 0.8, rr, 16, 20), barkMat(["#5a3f2a", "#4a3628", "#6a4a30"][i % 3])); t.position.set(x, 8, z); trunks.add(t);
    const moss = mesh(new THREE.CylinderGeometry(rr * 0.83, rr * 1.02, 4, 20, 1, true), satin("#4f8f3a", 0.9)); moss.position.set(x, 2, z); trunks.add(moss); }
  const rays = new THREE.Group(); root.add(rays);
  for (let i = 0; i < 6; i++) { const m = mesh(new THREE.PlaneGeometry(1.4 + r(), 14), new THREE.MeshBasicMaterial({ color: "#fff2c0", map: RAYTEX, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    m.position.set(-5 + i * 2 + r(), 6, -3 - r() * 4); m.rotation.set(0, 0, -0.35); m.userData.base = m.position.x; rays.add(m); }
  const motes = new THREE.InstancedMesh(sphere(1, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#e8ffb0").multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0.85 }), NMOTE); motes.frustumCulled = false; root.add(motes);
  const moteSeeds = Array.from({ length: NMOTE }, () => [r(), r(), r(), r()]);
  return { root, floor, litter, plants, back, trunks, rays, motes, moteSeeds };
};

// ---------------------------------------------------------------- SET PIECES
export type Branch = { root: THREE.Group; curve: THREE.CatmullRomCurve3; twig: THREE.CatmullRomCurve3; R: number };
const buildBranch = (): Branch => { const root = new THREE.Group(), R = 0.13;
  const curve = new THREE.CatmullRomCurve3([v3(-6, 1.05, 0.3), v3(-3, 1.2, 0), v3(0, 1.25, 0), v3(3, 1.15, 0.1), v3(6, 1.0, 0.3)]);
  root.add(mesh(new THREE.TubeGeometry(curve, 120, R, 16, false), barkMat("#7a5236")));
  const twig = new THREE.CatmullRomCurve3([v3(0.6, 1.25, 0), v3(1.0, 1.6, 0.25), v3(1.3, 2.1, 0.45), v3(1.45, 2.6, 0.5)]);
  root.add(mesh(new THREE.TubeGeometry(twig, 60, 0.06, 10, false), barkMat("#7a5236")));
  const r = rand(55); for (let i = 0; i < 5; i++) { const lf = mesh(LEAF, leafMat(["#3fb04a", "#2f9a3a", "#5cc04a"][i % 3])); const p = curve.getPoint(0.12 + i * 0.19); lf.position.set(p.x, p.y + 0.05, p.z - 0.05); lf.scale.setScalar(0.9 + r() * 0.5); lf.rotation.set(-0.7, Math.PI + (r() - 0.5) * 1.2, 0, "YXZ"); root.add(lf); }
  shadowAll(root, true); return { root, curve, twig, R }; };
export type Stem = { root: THREE.Group; curve: THREE.CatmullRomCurve3; leaf: THREE.Mesh; H: number };
const buildStem = (): Stem => { const root = new THREE.Group(), H = 3.2;
  const curve = new THREE.CatmullRomCurve3([v3(0, 0, 0), v3(0.05, H * 0.35, 0), v3(-0.04, H * 0.7, 0.02), v3(0.02, H, 0)]);
  root.add(mesh(new THREE.TubeGeometry(curve, 80, 0.07, 12, false), satin("#4aa03a", 0.55)));
  const leaf = mesh(leafGeo(1, 0.5, 0.25, 0.12, 0.8), leafMat("#3cb04a")); leaf.position.set(0.02, H, 0); leaf.scale.setScalar(2.0); leaf.rotation.set(-0.08, Math.PI / 2, 0, "YXZ"); root.add(leaf);
  shadowAll(root, true); return { root, curve, leaf, H }; };
export type Log = { root: THREE.Group };
const buildLog = (): Log => { const root = new THREE.Group(), r = rand(66), fb = noise3(67);
  const g = new THREE.CylinderGeometry(0.62, 0.7, 5, 40, 20), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = fb(Math.atan2(z, x) * 3, y * 2, 1); const k = 1 + 0.05 * (n - 0.5); p.setX(i, x * k); p.setZ(i, z * k); c.set("#6a4a30").lerp(new THREE.Color("#3e2a1c"), sstep(0.4, 0.7, n)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.rotateZ(Math.PI / 2);
  const log = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); log.position.y = 0.55; root.add(log);
  const NM = 260, moss = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), satin("#ffffff", 0.95), NM), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < NM; i++) { const x = (r() - 0.5) * 4.6, a = Math.PI / 2 + (r() - 0.5) * 1.9, s = 0.04 + r() * 0.07; m.compose(v3(x, 0.55 + Math.sin(a) * 0.64, Math.cos(a) * 0.64), q, v3(s, s * 0.55, s)); moss.setMatrixAt(i, m); moss.setColorAt(i, c.set(["#3f8a2e", "#4f9a36", "#2f7a26"][i % 3]).offsetHSL(0, 0, (r() - 0.5) * 0.1)); }
  root.add(moss);
  for (let i = 0; i < 6; i++) { const lf = mesh(LEAF_B, leafMat(["#ff7aa8", "#ffb84a", "#3fb04a", "#b48cff"][i % 4])); lf.position.set(-2 + i * 0.8, 1.05, -0.2 + (r() - 0.5) * 0.3); lf.scale.setScalar(0.35 + r() * 0.2); lf.rotation.set(-1.0, r() * TAU, 0, "YXZ"); root.add(lf); }
  shadowAll(root, true); return { root };
};

// ---------------------------------------------------------------- PROPS
const buildLantern = () => { const g = new THREE.Group();
  const cage = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 16, 1, true), new THREE.MeshPhysicalMaterial({ color: "#fff0c0", roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false })); g.add(cage);
  const flame = mesh(sphere(0.045, 16, 12), glow("#ffd36a", 2.4)); g.add(flame);
  const top = mesh(new THREE.ConeGeometry(0.09, 0.07, 16), glossy("#17b8ab", 0.25)); top.position.y = 0.115; g.add(top);
  const bot = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 16), glossy("#17b8ab", 0.25)); bot.position.y = -0.095; g.add(bot);
  const ring = mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 24), metal("#ffd23f")); ring.position.y = 0.17; g.add(ring);
  const h = haloCard("#ffc85a", 1.2, 0.55); g.add(h);
  return g; };
const buildLens = () => { const g = new THREE.Group();
  const rim = mesh(new THREE.TorusGeometry(0.2, 0.028, 14, 64), glossy("#ffb02e", 0.25)); g.add(rim);
  const glass = mesh(new THREE.CircleGeometry(0.19, 48), new THREE.MeshPhysicalMaterial({ color: "#d8f8ff", roughness: 0.02, transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); g.add(glass);
  const handle = mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.26, 14), glossy("#17b8ab", 0.25)); handle.position.y = -0.34; g.add(handle);
  return g; };
const buildBinoculars = () => { const g = new THREE.Group();
  for (const s of [-1, 1]) { const t = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.2, 20), glossy("#1d2350", 0.3)); t.rotation.x = Math.PI / 2; t.position.set(s * 0.075, 0, 0); g.add(t);
    const lens = mesh(new THREE.CircleGeometry(0.055, 24), glow("#62f4ff", 1.3)); lens.position.set(s * 0.075, 0, 0.101); g.add(lens);
    const band = mesh(new THREE.TorusGeometry(0.066, 0.012, 8, 24), glossy("#17b8ab", 0.25)); band.position.set(s * 0.075, 0, 0.06); g.add(band); }
  const br = mesh(new RoundedBoxGeometry(0.1, 0.04, 0.08, 2, 0.015), glossy("#ffd23f", 0.3)); g.add(br);
  return g; };
export type Spore = { root: THREE.Group; ball: THREE.Mesh };
const buildSpore = (): Spore => { const root = new THREE.Group(), fb = noise3(88);
  const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, q = v3();
  for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const k = 1 + 0.08 * Math.max(0, Math.sin(q.x * 9) * Math.sin(q.y * 9) * Math.sin(q.z * 9)) + 0.04 * (fb(q.x * 3 + 2, q.y * 3 + 2, q.z * 3 + 2) - 0.5); p.setXYZ(i, q.x * k, q.y * k * 1.5, q.z * k); }
  g.computeVertexNormals();
  const ball = mesh(g, new THREE.MeshPhysicalMaterial({ color: "#ffcf5a", roughness: 0.35, clearcoat: 1, emissive: "#ff9a2a", emissiveIntensity: 0.45 })); root.add(ball);
  root.add(haloCard("#ffd36a", 1.6, 0.5));
  return { root, ball }; };
/** a goofy cartoon zombie, as a flat silhouette in profile: arms out front, one tuft of hair, round eyes */
export type Zombie = { root: THREE.Group; mat: THREE.MeshPhysicalMaterial; eyes: THREE.MeshBasicMaterial };
const buildZombie = (): Zombie => { const root = new THREE.Group();
  const shapes: THREE.Shape[] = [];
  const circ = (x: number, y: number, r: number) => { const s = new THREE.Shape(); s.absarc(x, y, r, 0, TAU, false); return s; };
  const rr = (x: number, y: number, w: number, h: number, r: number) => { const s = new THREE.Shape(); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  shapes.push(circ(0.05, 1.2, 0.24), rr(-0.2, 0.42, 0.4, 0.62, 0.16), rr(-0.02, 0.84, 0.58, 0.12, 0.06), rr(0.0, 0.7, 0.52, 0.11, 0.055), rr(-0.17, 0, 0.13, 0.5, 0.06), rr(0.04, 0, 0.13, 0.5, 0.06));
  const tuft = new THREE.Shape(); tuft.moveTo(-0.02, 1.4); tuft.quadraticCurveTo(0.02, 1.58, 0.14, 1.56); tuft.quadraticCurveTo(0.06, 1.5, 0.06, 1.42); shapes.push(tuft);
  const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 24 }); g.translate(0, 0, -0.04);
  const mat = new THREE.MeshPhysicalMaterial({ color: "#7a5ab8", roughness: 0.35, clearcoat: 0.8, transparent: true, opacity: 1 });
  const body = mesh(g, mat); root.add(body);
  const eyes = new THREE.MeshBasicMaterial({ color: new THREE.Color("#b8ff7a").multiplyScalar(1.5), toneMapped: false, transparent: true });
  for (const z of [-0.07, 0.07]) { const e = mesh(sphere(0.045, 16, 12), eyes); e.position.set(0.18, 1.24, z); root.add(e); }
  return { root, mat, eyes }; };

// ---------------------------------------------------------------- WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; beam: THREE.SpotLight;
  mike: Mike; hero: Ant; holo: Ant; line: Ant[]; forest: Forest; branch: Branch; stem: Stem; log: Log; lantern: THREE.Group; lens: THREE.Group; binos: THREE.Group; spore: Spore; zombie: Zombie;
  spores: THREE.InstancedMesh; dew: THREE.InstancedMesh; platforms: THREE.Group[]; floor: THREE.Mesh; leaf: THREE.Mesh; sparkles: THREE.Group; seeds: number[][] };
export const NSPORE = 160, NDEW = 40;
export const buildWorld = (_env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.7); key.position.set(6, 9, 7); scene.add(key, key.target); softShadows(key, { size: 7, mapSize: 2048, far: 60 });
  const rimA = new THREE.DirectionalLight("#ff7ab8", 2.0); rimA.position.set(-6, 4, -7); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.3); rimB.position.set(7, 3, -6); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#d9ffd0", "#3a2a1a", 1.0); scene.add(fill);
  const warm = new THREE.PointLight("#ffb35a", 0, 6, 1.6); scene.add(warm);
  const beam = new THREE.SpotLight("#ffd9a0", 0, 9, 0.5, 0.6, 1.2); scene.add(beam, beam.target);
  scene.fog = new THREE.Fog("#1f6a4a", 8, 30);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const hero = buildAnt({ stalk: true }); scene.add(hero.root);
  const holo = buildAnt({ holo: true }); scene.add(holo.root);
  const line = Array.from({ length: 8 }, (_, i) => buildAnt({ seed: i })); line.forEach((a) => scene.add(a.root));
  const forest = buildForest(); scene.add(forest.root);
  const branch = buildBranch(); scene.add(branch.root);
  const stem = buildStem(); scene.add(stem.root);
  const log = buildLog(); scene.add(log.root);
  const lantern = buildLantern(), lens = buildLens(), binos = buildBinoculars(); scene.add(lantern, lens, binos);
  const spore = buildSpore(); scene.add(spore.root);
  const zombie = buildZombie(); scene.add(zombie.root);
  const spores = new THREE.InstancedMesh(sphere(1, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe08a").multiplyScalar(1.7), toneMapped: false, transparent: true, opacity: 0.9, fog: false }), NSPORE); spores.frustumCulled = false; scene.add(spores);
  const dew = new THREE.InstancedMesh(sphere(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: "#eaffff", roughness: 0.02, transparent: true, opacity: 0.55, clearcoat: 1, emissive: "#9fffe8", emissiveIntensity: 0.35, depthWrite: false }), NDEW); dew.frustumCulled = false; scene.add(dew);
  const platforms = [buildPlatform(), buildPlatform()]; platforms.forEach((p) => scene.add(p));
  const floor = mesh(new THREE.CircleGeometry(14, 96), new THREE.MeshStandardMaterial({ color: "#0f3a2e", roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const leaf = mesh(leafGeo(1, 0.5, 0.25, 0.15, 0.8), leafMat("#3cb04a")); leaf.castShadow = leaf.receiveShadow = true; scene.add(leaf);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const r = rand(909), seeds = Array.from({ length: 400 }, () => [r(), r(), r(), r()]);
  return { scene, key, rimA, rimB, fill, warm, beam, mike, hero, holo, line, forest, branch, stem, log, lantern, lens, binos, spore, zombie, spores, dew, platforms, floor, leaf, sparkles, seeds };
};
export type Name = "mike" | "hero" | "holo" | "line" | "forest" | "branch" | "stem" | "log" | "lantern" | "lens" | "binos" | "spore" | "zombie" | "spores" | "dew" | "plat0" | "plat1" | "floor" | "leaf" | "sparkles";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: [Name, THREE.Object3D][] = [["mike", w.mike.rig.root], ["hero", w.hero.root], ["holo", w.holo.root], ["forest", w.forest.root], ["branch", w.branch.root], ["stem", w.stem.root], ["log", w.log.root],
    ["lantern", w.lantern], ["lens", w.lens], ["binos", w.binos], ["spore", w.spore.root], ["zombie", w.zombie.root], ["spores", w.spores], ["dew", w.dew], ["plat0", w.platforms[0]], ["plat1", w.platforms[1]], ["floor", w.floor], ["leaf", w.leaf], ["sparkles", w.sparkles]];
  for (const [k, o] of objs) o.visible = on.has(k);
  for (const a of w.line) a.root.visible = on.has("line");
};
