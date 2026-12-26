// THE WORLD of "The Frog That Becomes Almost Invisible!": characters and props built once (memo) and posed from the
// frame alone by frog.ts. Every internal view is a SIMPLIFIED EDUCATIONAL ILLUSTRATION, not actual imaging.
//
//   Glass frog  one small Fleischmann's glass frog (Hyalinobatrachium fleischmanni) as a cartoon: a flat lime-green body
//               with faint yellow flecks, a pale translucent underside, large golden eyes set high and forward, slim
//               translucent limbs and toes ending in round pads. It sleeps by day upside down under a leaf, limbs tucked.
//               Inside, simplified and non-graphic: a small red heart, a white reflective liver, a pale gut, pale bones
//               and thin red vessels. set({ rest }) moves it from awake (vessels red, skin less clear) to resting (most red
//               cells hidden, the body clearer); it is never invisible: eyes, organs and bones always show.
//   Model frog  the same frog as a large see-through educational model on a stand: a ghost skin, the organs, a simple
//               vessel network and soft red discs (red blood cells) that circulate, or gather inside the liver at rest
//               (89 % of them; the rest keep circulating). Nothing ever leaves the body.
//   Leaves      a branch of broad, backlit rainforest leaves: the frog's home leaf and the leaf next to it.
//   Studio      a soft teal display space for the models.
//   Monitor     a fictional remote camera screen (a frog icon, no text) beside Mike.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3 } from "./cleoWorld";
import { buildJungle, dataTex, glossy, leafGeo, LEAF_TEX, lin, matte, put, sstep, tubeAlong, type Jungle } from "./sandboxWorld";

const TAU = Math.PI * 2;
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
export { sstep };

// ---------------------------------------------------------------- the FROG (frog units: snout +z at 0.5, belly -y, length 1)
const fN = noise3(4810);
const bodyGeo = (() => { const g = new THREE.SphereGeometry(1, 64, 72), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const px = p.getX(i), t = p.getY(i), pz = p.getZ(i), q = Math.max(0, 1 - t * t), rr = Math.hypot(px, pz) || 1e-6, cx = px / rr, cy = pz / rr;
    // t runs tail (-1) to snout (+1); a plump, blunt-ended cartoon frog: broad head, rounded rump
    const W = 0.215 * Math.pow(q, 0.34) * (1 + 0.06 * Math.cos((t + 0.1) * 3.2)), top = 0.135 * Math.pow(q, 0.42) * (1 - 0.18 * sstep(0.3, 1, t)), bel = 0.085 * Math.pow(q, 0.32);
    const Z = t * 0.5, X = cx * W, Y = (cy > 0 ? top : bel) * cy + 0.012 * Math.cos(t * 2.5);
    p.setXYZ(i, X, Y, Z);
    const vt = Math.acos(Math.max(-1, Math.min(1, cy))) / Math.PI; uv.setXY(i, (t + 1) / 2 * 0.98 + 0.01, vt); }
  g.computeVertexNormals(); return g; })();
// the skin, painted in the sphere's UV (v = 0 at the back's centre, 0.5 the side, 1 the belly's centre): a lime back with
// yellow flecks, a darker green margin along the sides, a pale see-through underside (alpha)
const SKIN_TEX = dataTex(512, 256, (d) => { const c = new THREE.Color(), lime = lin("#b4ea4c"), deep = lin("#7cc83a"), fleck = lin("#fff27a"), edge = lin("#3d7a22"), belly = lin("#eef8e2"), r = rand(4811);
  const dots: [number, number, number][] = []; for (let i = 0; i < 150; i++) dots.push([0.08 + r() * 0.84, 0.03 + r() * 0.4, 0.008 + r() * 0.01]);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) { const u = x / 511, v = 1 - y / 255, n = fN(u * 9, v * 9, 0.3, 3);
    c.copy(deep).lerp(lime, sstep(0.3, 0.7, n + 0.15 * (1 - v * 2)));
    for (const [du, dv, rr] of dots) { const ddu = (u - du) * 1.6, ddv = v - dv; if (ddu * ddu + ddv * ddv < rr * rr) { c.copy(fleck); break; } }
    const band = sstep(0.4, 0.5, v) * (1 - sstep(0.56, 0.64, v)); c.lerp(edge, 0.85 * band);
    const bel = sstep(0.56, 0.68, v); c.lerp(belly, bel); put(d, (y * 512 + x) * 4, c, 1 - 0.58 * bel); } });
const EYE_TEX = dataTex(128, 64, (d) => { const c = new THREE.Color(), gold = lin("#e8b830"), rim = lin("#a8701c"), pupil = lin("#14100c"), fleck = lin("#fff0b0");
  for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const u = x / 127, v = y / 63, du = (u - 0.25) * 2, dv = v - 0.5, r = Math.hypot(du, dv);
    c.copy(gold).lerp(rim, sstep(0.25, 0.5, r)).lerp(fleck, 0.25 * sstep(0.6, 0.9, Math.sin(x * 1.7) * Math.cos(y * 2.3)));
    if (Math.hypot(du / 2.2, dv / 0.45) < 0.09) c.copy(pupil); if (Math.hypot(du / 0.9, dv / 0.9) < 0.42 && Math.sin(x * 0.9 + y * 1.3) * Math.cos(x * 1.1 - y * 0.7) > 0.82) c.lerp(pupil, 0.5); put(d, (y * 128 + x) * 4, c); } });
export type LegPose = { front: THREE.Vector3[]; hind: THREE.Vector3[] };
const REST: LegPose = { front: [V(0.13, -0.04, 0.2), V(0.23, -0.07, 0.14), V(0.19, -0.09, 0.29)], hind: [V(0.13, -0.02, -0.26), V(0.25, -0.05, -0.04), V(0.24, -0.07, -0.32), V(0.28, -0.09, -0.12)] };
const ACTIVE: LegPose = { front: [V(0.13, -0.04, 0.2), V(0.24, -0.09, 0.16), V(0.26, -0.12, 0.3)], hind: [V(0.13, -0.02, -0.26), V(0.27, -0.07, -0.12), V(0.25, -0.1, -0.36), V(0.33, -0.12, -0.26)] };
const lerpPose = (a: LegPose, b: LegPose, k: number): LegPose => ({ front: a.front.map((p, i) => p.clone().lerp(b.front[i], k)), hind: a.hind.map((p, i) => p.clone().lerp(b.hind[i], k)) });
const mir = (p: THREE.Vector3, s: number) => V(p.x * s, p.y, p.z);
// the vessel loops of the body (closed), frog units
const HEART = V(0, -0.035, 0.2), LIVER_AT = V(0, -0.035, 0.05), LIVER_R = V(0.12, 0.045, 0.09);
const BODY_LOOPS = [
  [HEART, V(0.07, -0.01, 0.3), V(0.09, 0.0, 0.4), V(0, 0.005, 0.46), V(-0.09, 0.0, 0.4), V(-0.07, -0.01, 0.3)],
  [HEART, V(0.1, -0.02, 0.12), V(0.13, -0.02, -0.1), V(0.08, -0.02, -0.33), V(0, -0.02, -0.4), V(-0.08, -0.02, -0.33), V(-0.13, -0.02, -0.1), V(-0.1, -0.02, 0.12)],
  [HEART, V(0.05, -0.04, 0.12), V(0.03, -0.045, 0.02), V(-0.03, -0.045, -0.05), V(0, -0.04, -0.18), V(-0.05, -0.04, 0.1)],
];
export type Frog = { root: THREE.Group; body: THREE.Group; skin: THREE.MeshPhysicalMaterial; set: (o: { rest?: number; eyes?: number; pose?: number; f?: number; model?: boolean }) => void;
  eyes: THREE.Group[]; lids: THREE.Mesh[]; discs?: THREE.InstancedMesh; liver: THREE.Mesh; heart: THREE.Mesh; vessels: THREE.MeshStandardMaterial; liverAt: THREE.Vector3; heartAt: THREE.Vector3; loops: THREE.CatmullRomCurve3[] };
export const buildFrog = (o: { model?: boolean; seed?: number } = {}): Frog => {
  const model = !!o.model, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = new THREE.MeshPhysicalMaterial({ map: SKIN_TEX, transparent: true, opacity: 0.8, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.FrontSide, emissive: "#c8ff6a", emissiveIntensity: 0 });
  if (model) { skin.color.set("#d8fff0"); skin.opacity = 0.2; skin.map = null; skin.depthWrite = false; }
  const limbM = new THREE.MeshPhysicalMaterial({ emissive: "#c8ff6a", emissiveIntensity: 0, color: model ? "#d8fff0" : "#a8e880", transparent: true, opacity: model ? 0.18 : 0.62, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, depthWrite: !model });
  const sk = mesh(bodyGeo, skin); sk.renderOrder = 2; body.add(sk);
  // inside: heart, liver, gut, bones
  const heart = mesh(sphere(0.042, 24, 16), new THREE.MeshPhysicalMaterial({ color: "#d42c3a", roughness: 0.35, clearcoat: 0.6 })); heart.position.copy(HEART); heart.scale.set(1, 0.8, 1.1); body.add(heart);
  const liver = mesh(sphere(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: "#f2f6f8", roughness: 0.18, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05, transparent: model, opacity: model ? 0.38 : 1, depthWrite: !model }));
  liver.position.copy(LIVER_AT); liver.scale.copy(LIVER_R); body.add(liver);
  const gut = mesh(new THREE.TorusKnotGeometry(0.045, 0.014, 64, 8, 2, 3), new THREE.MeshPhysicalMaterial({ color: "#f3efe2", roughness: 0.4, clearcoat: 0.5 })); gut.position.set(0, -0.04, -0.14); gut.scale.set(1, 0.45, 1.1); gut.rotation.x = Math.PI / 2; body.add(gut);
  const boneM = matte("#e7efd8", 0.6);
  const spine = mesh(tubeAlong([V(0, 0.01, 0.26), V(0, 0.02, 0.1), V(0, 0.018, -0.12), V(0, 0.005, -0.27)], 0.008, 0.006, 24, 8), boneM); body.add(spine);
  const skull = mesh(sphere(0.05, 20, 12), boneM); skull.position.set(0, 0.012, 0.29); skull.scale.set(1.3, 0.35, 0.9); body.add(skull);
  for (const s of [-1, 1]) { const rib = mesh(tubeAlong([V(0, 0.015, 0.18), V(0.06 * s, 0.01, 0.17), V(0.1 * s, 0.0, 0.15)], 0.005, 0.004, 8, 6), boneM); body.add(rib); const hip = mesh(tubeAlong([V(0, 0.01, -0.2), V(0.06 * s, 0.0, -0.24), V(0.11 * s, -0.01, -0.26)], 0.006, 0.005, 8, 6), boneM); body.add(hip); }
  // vessels (red, thin): their opacity says how much blood circulates
  const vessels = new THREE.MeshStandardMaterial({ color: "#e0283a", roughness: 0.4, transparent: true, opacity: 0.85, depthWrite: false });
  const loops = BODY_LOOPS.map((pts) => new THREE.CatmullRomCurve3(pts, true, "centripetal"));
  for (const c of loops) body.add(mesh(new THREE.TubeGeometry(c, 80, model ? 0.014 : 0.015, 8, true), vessels));
  // eyes and lids
  const eyeM = new THREE.MeshPhysicalMaterial({ map: EYE_TEX, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }), lidM = new THREE.MeshPhysicalMaterial({ color: "#b8d080", roughness: 0.4, clearcoat: 0.6 });
  const eyes: THREE.Group[] = [], lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(0.09 * s, 0.085, 0.3); g.rotation.set(-0.5, 0.55 * s, 0, "YXZ"); const e = mesh(sphere(0.054, 32, 20), eyeM); g.add(e);
    const lid = mesh(sphere(0.057, 32, 20), lidM); g.add(lid); body.add(g); eyes.push(g); lids.push(lid); }
  const mouth = mesh(tubeAlong([V(0.16, 0.0, 0.3), V(0.11, -0.012, 0.42), V(0, -0.016, 0.485), V(-0.11, -0.012, 0.42), V(-0.16, 0.0, 0.3)], 0.004, 0.004, 32, 6), matte(model ? "#7fb0a0" : "#3f7a2c", 0.6)); void mouth;
  // limbs: rebuilt from the pose (the tube geometry follows the leg points)
  const limbs = new THREE.Group(); body.add(limbs);
  const pads = new THREE.MeshPhysicalMaterial({ color: model ? "#d8fff0" : "#c6ef9a", transparent: true, opacity: model ? 0.3 : 0.8, roughness: 0.3, clearcoat: 1, depthWrite: !model });
  let lastPose = -1;
  const buildLimbs = (k: number) => {
    for (const c of [...limbs.children]) { limbs.remove(c); (c as THREE.Mesh).geometry?.dispose(); }
    const P = lerpPose(REST, ACTIVE, k);
    for (const s of [-1, 1]) for (const which of ["front", "hind"] as const) { const pts = [V(0, 0, 0)].slice(0, 0).concat(P[which].map((p) => mir(p, s))), r0 = which === "hind" ? 0.03 : 0.022, r1 = which === "hind" ? 0.014 : 0.011;
      limbs.add(mesh(tubeAlong(pts, r0, r1, 32, 10), limbM));
      if (!model) limbs.add(mesh(tubeAlong(pts, 0.009, 0.006, 32, 6), vessels));
      const end = pts[pts.length - 1], dir = end.clone().sub(pts[pts.length - 2]).normalize(), nT = which === "hind" ? 4 : 3, L = which === "hind" ? 0.06 : 0.045;
      for (let t = 0; t < nT; t++) { const a = (t - (nT - 1) / 2) * 0.5, d = dir.clone().applyAxisAngle(V(0, 1, 0), a).setY(dir.y * 0.3).normalize(), tip = end.clone().addScaledVector(d, L);
        limbs.add(mesh(tubeAlong([end, end.clone().lerp(tip, 0.5).add(V(0, -0.004, 0)), tip], 0.006, 0.005, 8, 6), limbM)); const pd = mesh(sphere(0.014, 14, 10), pads); pd.position.copy(tip); pd.scale.set(1, 0.6, 1); limbs.add(pd); } }
  };
  // red blood cells (model only): soft discs on the vessel loops, or gathered in the liver
  let discs: THREE.InstancedMesh | undefined; const ND = 150, NSTORE = Math.round(ND * 0.89), r = rand(o.seed ?? 4820), D: { loop: number; ph: number; v: number; store: THREE.Vector3; st: number; rot: THREE.Euler }[] = [];
  let legLoops: THREE.CatmullRomCurve3[] = [];
  if (model) {
    const dg = new THREE.SphereGeometry(1, 20, 12); { const p = dg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), rr = Math.hypot(x, z); p.setY(i, y * (0.28 + 0.22 * rr * rr)); } dg.computeVertexNormals(); }
    discs = new THREE.InstancedMesh(dg, new THREE.MeshPhysicalMaterial({ color: "#e83040", roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2 }), ND); discs.frustumCulled = false; body.add(discs);
    const A = lerpPose(REST, ACTIVE, 1);
    legLoops = ([-1, 1] as const).flatMap((s) => (["front", "hind"] as const).map((wh) => { const pts = A[wh].map((p) => mir(p, s));
      return new THREE.CatmullRomCurve3([HEART, wh === "hind" ? V(0.07 * s, -0.035, -0.2) : V(0.07 * s, -0.04, 0.2), ...pts], false, "centripetal"); }));
    for (const c of legLoops) body.add(mesh(new THREE.TubeGeometry(c, 90, 0.011, 8, false), vessels));
    const all = [...loops, ...legLoops];
    for (let i = 0; i < ND; i++) { const u = r() * TAU, v = Math.acos(2 * r() - 1), rr = Math.cbrt(r()) * 0.82;
      D.push({ loop: Math.floor(r() * all.length), ph: r(), v: 0.0035 + r() * 0.002, store: LIVER_AT.clone().add(V(Math.sin(v) * Math.cos(u) * LIVER_R.x * rr, Math.cos(v) * LIVER_R.y * rr, Math.sin(v) * Math.sin(u) * LIVER_R.z * rr)), st: r() * 0.55, rot: new THREE.Euler(r() * TAU, r() * TAU, r() * TAU) }); }
    // stored ones are the first NSTORE after a seeded shuffle of order
  }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), S = new THREE.Vector3(), Pp = new THREE.Vector3();
  const set: Frog["set"] = ({ rest = 0, eyes: eo = 1, pose = 0, f = 0 }) => {
    const pk = model ? 1 : Math.round(pose * 40) / 40; if (pk !== lastPose) { buildLimbs(pk); lastPose = pk; }
    if (!model) { skin.opacity = 0.9 - 0.16 * rest; limbM.opacity = 0.78 - 0.4 * rest; vessels.opacity = 0.95 - 0.85 * rest; skin.color.set("#ffb4a4").lerp(new THREE.Color("#ffffff"), rest); limbM.color.set("#e8b090").lerp(new THREE.Color("#a8e880"), rest); skin.emissiveIntensity = 0.04 + 0.32 * rest; limbM.emissiveIntensity = 0.04 + 0.3 * rest; (liver.material as THREE.MeshPhysicalMaterial).color.set("#f2f6f8"); }
    else vessels.opacity = 0.3;
    heart.scale.set(1, 0.8, 1.1).multiplyScalar(1 + 0.06 * Math.max(0, Math.sin(f * (rest > 0.5 ? 0.35 : 0.6))));
    lids.forEach((l) => { l.visible = eo < 0.98; l.scale.setScalar(1); (l.material as THREE.MeshPhysicalMaterial).transparent = eo > 0.02; (l.material as THREE.MeshPhysicalMaterial).opacity = 1 - eo; });
    if (discs) { const all = [...loops, ...legLoops];
      D.forEach((d, i) => { const k = i < NSTORE ? sstep(d.st, d.st + 0.45, rest) : 0, c = all[d.loop], u = ((d.ph + f * d.v) % 1 + 1) % 1; c.getPointAt(d.loop >= loops.length ? 1 - Math.abs(2 * u - 1) : u, Pp);
        Pp.lerp(d.store, k); q.setFromEuler(new THREE.Euler(d.rot.x + f * 0.03, d.rot.y + f * 0.02, d.rot.z)); S.setScalar(0.017 * (1 - 0.15 * k)); M.compose(Pp, q, S); discs!.setMatrixAt(i, M); });
      discs.instanceMatrix.needsUpdate = true; }
  };
  set({});
  shadowAll(body); sk.castShadow = !model;
  return { root, body, skin, set, eyes, lids, discs, liver, heart, vessels, liverAt: LIVER_AT, heartAt: HEART, loops };
};

// ---------------------------------------------------------------- the LEAVES (a branch of broad, backlit leaves)
// leaf shape coordinates: base at 0, tip at +y (length 1), the top face +z; the leaf's height at (x, y) is below.
export const leafH = (x: number, y: number) => -0.16 * y * y - 0.25 * x * x + 0.04 * Math.sin(y * 9);
export type Leaf = { root: THREE.Group; blade: THREE.Mesh; mat: THREE.MeshStandardMaterial; L: number };
const mkLeaf = (L: number, glow: number, hue: string): Leaf => { const root = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ map: LEAF_TEX, color: hue, roughness: 0.5, side: THREE.DoubleSide, emissive: "#cfff7a", emissiveMap: LEAF_TEX, emissiveIntensity: glow }); mat.userData.g0 = glow;
  const blade = mesh(leafGeo, mat); blade.scale.setScalar(L); root.add(blade); blade.receiveShadow = true; return { root, blade, mat, L }; };
// a point on a leaf's underside (shape coords), in the leaf root's space
export const underLeaf = (lf: Leaf, x: number, y: number, off = 0) => V(x * lf.L, y * lf.L, (leafH(x, y) - off) * lf.L);
export type Branch = { root: THREE.Group; home: Leaf; next: Leaf; leaves: Leaf[]; twig: THREE.Group };
const buildBranch = (): Branch => { const root = new THREE.Group(), barkM = matte("#6a5a40", 0.8), stalkM = matte("#7f8f3a", 0.7), r = rand(4830);
  const pts = [V(-2.4, 0.3, -0.5), V(-1.2, 0.12, -0.25), V(0, 0, 0), V(1.0, 0.05, 0.15), V(2.2, 0.3, 0.2)], curve = new THREE.CatmullRomCurve3(pts);
  root.add(mesh(tubeAlong(pts, 0.05, 0.03, 40, 10), barkM));
  const leaves: Leaf[] = [];
  // [t along branch, yaw, droop, L, glow]
  const LS: [number, number, number, number, number, string][] = [[0.5, 0.2, 0.18, 1.2, 0.32, "#7ea468"], [0.62, -0.5, 0.25, 1.05, 0.28, "#f4ffe8"], [0.36, 0.9, 0.3, 1.1, 0.22, "#ffffff"], [0.75, 0.6, 0.35, 0.95, 0.22, "#eaffd8"],
    [0.22, -0.7, 0.32, 1.0, 0.2, "#f4ffe8"], [0.88, -1.0, 0.4, 0.9, 0.18, "#ffffff"], [0.12, 1.6, 0.45, 0.9, 0.16, "#eaffd8"], [0.45, -1.9, 0.5, 0.85, 0.16, "#ffffff"]];
  LS.forEach(([t, yaw, droop, L, glow, hue], i) => { const P = curve.getPointAt(t), lf = mkLeaf(L, glow, hue), st = mesh(tubeAlong([V(0, 0, 0), V(0, 0.06, 0.12), V(0, 0.05, 0.24)], 0.012, 0.009, 10, 6), stalkM);
    const g = new THREE.Group(); g.position.copy(P); g.rotation.set(0, yaw + (r() - 0.5) * 0.1, 0); g.add(st);
    // lay the blade flat (its top face up), base at the stalk end, pointing away from the branch, drooping a little
    lf.root.position.set(0, 0.05, 0.24); lf.root.rotation.set(-Math.PI / 2 - droop, Math.PI, 0, "YXZ");
    g.add(lf.root); root.add(g); leaves.push(lf); void i; });
  // a small separate twig for Mike to stand on (nearby, not touching the frog's branch)
  const twig = new THREE.Group(); const tp = [V(-0.9, 0, -0.1), V(-0.3, 0.02, 0), V(0.3, 0.0, 0.05), V(0.9, 0.04, 0)]; twig.add(mesh(tubeAlong(tp, 0.07, 0.05, 24, 10), barkM));
  for (const [x, yaw] of [[-0.6, 2.2], [0.7, -0.6]] as [number, number][]) { const lf = mkLeaf(0.7, 0.12, "#ffffff"), g = new THREE.Group(); g.position.set(x, 0.03, 0); g.rotation.y = yaw; lf.root.rotation.set(-Math.PI / 2 - 0.3, Math.PI, 0, "YXZ"); g.add(lf.root); twig.add(g); }
  shadowAll(root); shadowAll(twig);
  return { root, home: leaves[0], next: leaves[1], leaves, twig };
};

// ---------------------------------------------------------------- the STUDIO (a soft teal display space) and STANDS
export type Studio = { root: THREE.Group; ring: THREE.Mesh };
const buildStudio = (dot: THREE.Texture): Studio => { const root = new THREE.Group();
  const floor = mesh(new THREE.CircleGeometry(9, 64).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: "#16343a", roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 })); floor.receiveShadow = true; root.add(floor);
  const ring = mesh(new THREE.RingGeometry(2.4, 2.48, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color("#5fffe0").multiplyScalar(1.4), toneMapped: false, transparent: true, opacity: 0.6 })); ring.position.y = 0.005; root.add(ring);
  const pool = mesh(new THREE.CircleGeometry(3.2, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dot, color: "#5fe8c8", transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); pool.position.y = 0.01; root.add(pool);
  const wall = mesh(new THREE.CylinderGeometry(8.5, 8.5, 9, 64, 1, true, -Math.PI * 0.8, Math.PI * 1.6), new THREE.MeshStandardMaterial({ color: "#1c3e3c", roughness: 0.9, side: THREE.BackSide })); wall.position.y = 4.5; wall.rotation.y = Math.PI; root.add(wall);
  return { root, ring }; };
export type Stand = { root: THREE.Group; top: THREE.Vector3 };
const buildStand = (): Stand => { const root = new THREE.Group(), glass = new THREE.MeshPhysicalMaterial({ color: "#bff7ff", roughness: 0.1, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false });
  const col = mesh(cyl(0.06, 0.08, 0.9, 24), glass); col.position.y = 0.45; root.add(col); const base = mesh(cyl(0.45, 0.5, 0.06, 40), glossy("#20494a", 0.3)); base.position.y = 0.03; root.add(base);
  const plate = mesh(cyl(0.38, 0.38, 0.03, 40), glass); plate.position.y = 0.91; root.add(plate); shadowAll(root); return { root, top: V(0, 0.93, 0) }; };

// ---------------------------------------------------------------- the MONITOR (a fictional remote camera screen; a frog icon, no text)
const MON_TEX = dataTex(320, 200, (d) => { const c = new THREE.Color(), bg = lin("#0d2a2a"), leaf = lin("#5fbf4a"), frog = lin("#b8f08a"), eye = lin("#f0c040"), ln = lin("#7fffe0");
  for (let y = 0; y < 200; y++) for (let x = 0; x < 320; x++) { c.copy(bg).lerp(lin("#143e38"), y / 200);
    const lx = (x - 160) / 130, ly = (y - 70) / 40; if (lx * lx + ly * ly < 1) c.copy(leaf).multiplyScalar(0.85 + 0.25 * (1 - Math.abs(ly)));
    const fx = (x - 168) / 36, fy = (y - 104) / 16; if (fx * fx + fy * fy < 1) c.copy(frog);
    for (const ex of [140, 150]) if (Math.hypot(x - ex, y - 112) < 5.5) c.copy(eye);
    if ((x - 160) ** 2 + (y - 100) ** 2 < 70 ** 2 && (x - 160) ** 2 + (y - 100) ** 2 > 66 ** 2 && Math.abs(Math.atan2(y - 100, x - 160)) % (Math.PI / 2) < 0.35) c.copy(ln);
    if (Math.hypot(x - 22, y - 20) < 6) c.set("#ff5a5a");
    if (x < 4 || x > 315 || y < 4 || y > 195) c.copy(ln).multiplyScalar(0.6); put(d, (y * 320 + x) * 4, c); } });
export type Monitor = { root: THREE.Group };
const buildMonitor = (): Monitor => { const root = new THREE.Group(), navy = glossy("#1d2a44", 0.35), teal = glossy("#1fb3a6", 0.3);
  const leg = mesh(cyl(0.035, 0.05, 0.9, 12), navy); leg.position.y = 0.45; root.add(leg); const base = mesh(cyl(0.22, 0.26, 0.05, 24), navy); base.position.y = 0.025; root.add(base);
  const frame = mesh(rbox(0.96, 0.64, 0.07, 0.05), navy); frame.position.y = 1.18; frame.rotation.x = -0.15; root.add(frame);
  const screen = mesh(new THREE.PlaneGeometry(0.86, 0.54), new THREE.MeshBasicMaterial({ map: MON_TEX, toneMapped: false })); screen.position.set(0, 0, 0.037); frame.add(screen);
  const ant = mesh(cyl(0.008, 0.008, 0.22, 6), navy); ant.position.set(0.38, 0.4, 0); frame.add(ant); const bulb = mesh(sphere(0.025, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd34a").multiplyScalar(2), toneMapped: false })); bulb.position.set(0.38, 0.52, 0); frame.add(bulb);
  const trim = mesh(rbox(0.98, 0.05, 0.08, 0.02), teal); trim.position.y = -0.33; frame.add(trim);
  shadowAll(root); return { root }; };

// ---------------------------------------------------------------- the WORLD
export type Props = { sparkles: THREE.Group; glint: THREE.Mesh };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; frog: Frog; frogB: Frog; modelA: Frog; modelB: Frog; branch: Branch; jungle: Jungle; studio: Studio; standA: Stand; standB: Stand; monitor: Monitor; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#b9cf8a"), 14, 60); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; c.set(y > 0.3 ? "#cfe6a0" : y > -0.05 ? "#ffe2a0" : "#4a5a24").multiplyScalar(1.1); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight("#ffd9a0", 2.4); key.position.set(-6, 10, 6); scene.add(key, key.target);
  softShadows(key, { size: 6, mapSize: 2048, far: 60 });
  const rimA = new THREE.DirectionalLight("#9dff8a", 1.4); rimA.position.set(5, 4, -6); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffe0a0", 0.9); rimB.position.set(-5, 3, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#e6f4c0", "#6a8a3c", 0.9); scene.add(fill);
  const dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const jungle = buildJungle(dot), branch = buildBranch(), frog = buildFrog({ seed: 4840 }), frogB = buildFrog({ seed: 4841 }), modelA = buildFrog({ model: true, seed: 4842 }), modelB = buildFrog({ model: true, seed: 4843 });
  const studio = buildStudio(dot), standA = buildStand(), standB = buildStand(), monitor = buildMonitor();
  scene.add(jungle.root, branch.root, branch.twig, frog.root, frogB.root, modelA.root, modelB.root, studio.root, standA.root, standB.root, monitor.root);
  const glint = mesh(new THREE.RingGeometry(0.6, 1.0, 64), new THREE.MeshBasicMaterial({ map: dot, color: "#e8fff0", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false })); scene.add(glint);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#f2fff0", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#c8ff9a", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, frog, frogB, modelA, modelB, branch, jungle, studio, standA, standB, monitor, props: { sparkles, glint } };
};

export type Name = "mike" | "frog" | "frogB" | "modelA" | "modelB" | "branch" | "twig" | "jungle" | "studio" | "standA" | "standB" | "monitor" | "sparkles" | "glint";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, frog: w.frog.root, frogB: w.frogB.root, modelA: w.modelA.root, modelB: w.modelB.root, branch: w.branch.root, twig: w.branch.twig,
    jungle: w.jungle.root, studio: w.studio.root, standA: w.standA.root, standB: w.standB.root, monitor: w.monitor.root, sparkles: P.sparkles, glint: P.glint };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
