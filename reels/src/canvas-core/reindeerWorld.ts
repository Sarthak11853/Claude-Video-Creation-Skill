// THE WORLD of "Reindeer Eyes Change Colour in Winter!": characters and props built once (memo) and posed from the frame
// alone by reindeer.ts.
//
//   Reindeer   a friendly 3D-cartoon Arctic reindeer: brown coat, pale neck and ruff, pale "socks" and broad dark
//              hooves, branching antlers, a dark (never red, never glowing) nose and brown irises. Its eyes never change
//              colour: the change lives on the reflective layer at the back of the eye, shown only in the eye model.
//   Eye model  a simplified, non-graphic cutaway of an eye (a schematic, not a specimen): cornea, iris and pupil, lens,
//              the retina lining the back, and behind it a thin reflective layer (the tapetum lucidum) whose colour is
//              set by the shot: golden (summer) or deep blue (winter). Small dots on the retina stand for light-sensitive
//              cells. Illustrative light rays can enter, cross the retina and bounce back.
//   Fibres     schematic magnified views of parallel collagen fibres: wider spacing (summer) and closer spacing (winter)
//              at the same scale; not measured data.
//   Views      two illustrative twilight views of one snowfield: one dimmer (less sensitive), one brighter but softer
//              (more sensitive, less sharp); a distant reindeer silhouette walks across both. Not measured vision.
//   Tundra     a rolling tundra with far hills, its colour set by the season (green-brown moss to snow), dwarf shrubs
//              in summer, falling snowflakes.
//   Wolf       a distant, calm wolf silhouette (no chase, no attack).
// ALL OF IT IS AN ARTIST'S IMPRESSION. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3 } from "./cleoWorld";
import { haloCard } from "./glowWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); return o; };
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
export const glowLine = (color: THREE.ColorRepresentation, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
export const span = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), L > 1e-6 ? d.clone().normalize() : V(0, 1, 0)); m.scale.set(1, Math.max(1e-4, L), 1); };
export const GOLD = new THREE.Color("#ffc23a"), BLUE = new THREE.Color("#2f6dff");

// ---------------------------------------------------------------- FUR (a noisy, two-tone ellipsoid)
const furGeo = (sx: number, sy: number, sz: number, top: string, belly: string, seed: number, w = 40, h = 28) => {
  const g = new THREE.SphereGeometry(1, w, h), n = noise3(seed), p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), T = new THREE.Color(top), Bc = new THREE.Color(belly), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = n(x * 5 + 3, y * 5 + 3, z * 5 + 3, 3), r = 1 + 0.04 * (k - 0.5);
    p.setXYZ(i, x * r * sx, y * r * sy, z * r * sz); c.copy(T).lerp(Bc, sstep(0.1, -0.6, y)).multiplyScalar(0.9 + 0.2 * k); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
};
const furMat = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.8, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color("#f0e2cc") });

// ---------------------------------------------------------------- THE REINDEER
// +x forward, feet on y = 0; shoulder ~1.25, head top ~1.9, antler tips ~2.75.
export type DeerPose = { walk?: number; phase?: number; head?: number; turn?: number; ear?: number; tail?: number };
export type Reindeer = { root: THREE.Group; body: THREE.Group; neck: THREE.Group; head: THREE.Group; legs: THREE.Group[]; eyes: THREE.Object3D[]; nose: THREE.Object3D; set: (f: number, o?: DeerPose) => void };
export const buildReindeer = (seed = 1): Reindeer => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = furMat(), BROWN = "#6c4a32", BELLY = "#c9b294", PALE = "#efe6d6", PALE2 = "#d9ccb6";
  body.add(at(mesh(furGeo(0.72, 0.34, 0.32, BROWN, BELLY, seed), fur), 0, 1.12, 0));
  body.add(at(mesh(furGeo(0.36, 0.33, 0.31, BROWN, BELLY, seed + 1), fur), 0.38, 1.16, 0));
  const rump = at(mesh(furGeo(0.16, 0.16, 0.2, PALE, PALE2, seed + 2), fur), -0.66, 1.12, 0); body.add(rump);
  const tail = at(mesh(furGeo(0.07, 0.1, 0.06, PALE, PALE, seed + 3), fur), -0.74, 1.24, 0); body.add(tail);
  // neck and ruff (pale), on a pivot at the shoulders
  const neck = new THREE.Group(); neck.position.set(0.56, 1.3, 0); body.add(neck);
  { const ng = furGeo(0.15, 0.34, 0.15, PALE2, PALE, seed + 4); const m = mesh(ng, fur); m.position.set(0.12, 0.22, 0); m.rotation.z = -0.5; neck.add(m);
    const ruff = mesh(furGeo(0.2, 0.27, 0.22, PALE, PALE, seed + 5), fur); ruff.position.set(0.08, -0.04, 0); ruff.rotation.z = -0.3; neck.add(ruff); }
  const head = new THREE.Group(); head.position.set(0.3, 0.5, 0); neck.add(head);
  head.add(mesh(furGeo(0.17, 0.14, 0.13, "#5e4130", "#8a6c54", seed + 6), fur));
  { const mz = mesh(furGeo(0.17, 0.09, 0.095, "#5a4232", "#9a8470", seed + 7), fur); mz.position.set(0.17, -0.07, 0); mz.rotation.z = -0.28; head.add(mz); }
  const nose = at(mesh(sphere(0.05, 24, 16), satin("#3b2f2b", 0.45)), 0.32, -0.12, 0); nose.scale.set(0.9, 0.8, 1.3); head.add(nose);
  const eyes: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(0.07, 0.035, s * 0.112); head.add(e); eyes.push(e);
    const iris = mesh(sphere(0.032, 24, 16), glossy("#5a3418", 0.15)); e.add(iris);
    const pupil = mesh(sphere(0.02, 16, 12), glossy("#0b0807", 0.1)); pupil.scale.set(1.25, 0.55, 0.5); pupil.position.set(0.004, 0, s * 0.027); e.add(pupil);
    const hl = mesh(sphere(0.007, 8, 6), emissiveGlow("#ffffff", 1)); hl.position.set(0.012, 0.012, s * 0.031); e.add(hl);
    const lid = mesh(new THREE.TorusGeometry(0.033, 0.008, 8, 24), new THREE.MeshStandardMaterial({ color: "#3a2a1f", roughness: 0.8 })); lid.position.z = s * 0.004; lid.scale.set(1, 1, 0.6); e.add(lid);
    const ear = mesh(furGeo(0.075, 0.032, 0.035, "#5e4130", "#c9b294", seed + 8), fur); ear.position.set(-0.07, 0.1, s * 0.11); ear.rotation.set(s * 0.5, s * 0.5, 0.35); head.add(ear); }
  // antlers: a branching main beam with tines, and one forward "shovel" brow tine
  const antM = satin("#dcc6a0", 0.55);
  const tubeOf = (pts: THREE.Vector3[], r: number) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 8, false), antM);
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(-0.05, 0.12, s * 0.06); head.add(g);
    const P = [V(0, 0, 0), V(-0.06, 0.22, 0.08 * s), V(-0.14, 0.45, 0.2 * s), V(-0.08, 0.7, 0.3 * s), V(0.08, 0.86, 0.3 * s), V(0.2, 0.9, 0.26 * s)];
    g.add(tubeOf(P, 0.024));
    g.add(tubeOf([P[2], V(0.0, 0.54, 0.24 * s), V(0.07, 0.6, 0.25 * s)], 0.018));
    g.add(tubeOf([P[3], V(0.0, 0.84, 0.4 * s), V(0.03, 0.92, 0.45 * s)], 0.016));
    g.add(tubeOf([P[3], V(-0.18, 0.82, 0.34 * s), V(-0.24, 0.9, 0.36 * s)], 0.016));
    g.add(tubeOf([P[4], V(0.14, 1.0, 0.33 * s)], 0.014));
    if (s > 0) g.add(tubeOf([V(-0.03, 0.14, 0.05), V(0.12, 0.2, 0.04), V(0.22, 0.12, 0.02)], 0.017));
    for (const p of [P[5], V(0.07, 0.6, 0.25 * s), V(0.03, 0.92, 0.45 * s), V(-0.24, 0.9, 0.36 * s), V(0.14, 1.0, 0.33 * s)]) g.add(at(mesh(sphere(0.02, 10, 8), antM), p.x, p.y, p.z)); }
  const legs: THREE.Group[] = [];
  const hoofM = glossy("#2a211d", 0.4), legM = new THREE.MeshStandardMaterial({ color: "#4e3626", roughness: 0.8 }), sockM = new THREE.MeshStandardMaterial({ color: PALE, roughness: 0.85 });
  for (const [x, z] of [[0.5, 0.15], [0.5, -0.15], [-0.48, 0.16], [-0.48, -0.16]] as [number, number][]) {
    const L = new THREE.Group(); L.position.set(x, 1.0, z); body.add(L); legs.push(L);
    L.add(at(mesh(furGeo(0.1, 0.24, 0.1, BROWN, "#5a3d2a", seed + 9), fur), 0, -0.12, 0));
    const lo = cyl(0.04, 0.034, 0.62, 12); lo.translate(0, -0.31, 0); const lm = mesh(lo, legM); lm.position.y = -0.3; L.add(lm);
    L.add(at(mesh(cyl(0.045, 0.05, 0.1, 14), sockM), 0, -0.86, 0));
    const hoof = mesh(cyl(0.065, 0.08, 0.07, 16), hoofM); hoof.position.set(0.015, -0.965, 0); hoof.scale.set(1.15, 1, 1); L.add(hoof); }
  shadowAll(root);
  const set = (f: number, o: DeerPose = {}) => {
    const wk = o.walk ?? 0, ph = f * 0.22 + (o.phase ?? 0);
    body.position.y = 0.02 * wk * Math.abs(Math.sin(ph)) + 0.006 * Math.sin(f / 23);
    legs.forEach((L, i) => { const off = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5][i]; L.rotation.z = wk * 0.38 * Math.sin(ph + off); });
    neck.rotation.z = (o.head ?? 0) * 0.9 + 0.03 * Math.sin(f / 31);
    neck.rotation.y = (o.turn ?? 0) * 0.6; head.rotation.y = (o.turn ?? 0) * 0.4 + 0.04 * Math.sin(f / 37);
    head.rotation.z = -(o.head ?? 0) * 0.25;
    tail.rotation.z = 0.2 * Math.sin(f * 0.3) * (o.tail ?? 0.3);
  };
  set(0);
  return { root, body, neck, head, legs, eyes, nose, set };
};

// ---------------------------------------------------------------- THE WOLF (a distant, calm silhouette)
export type Wolf = { root: THREE.Group; set: (f: number, walk: number) => void };
export const buildWolf = (): Wolf => {
  const root = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#2b3144", roughness: 0.9 });
  root.add(at(mesh(sphere(1, 24, 16), m), 0, 0.62, 0)); (root.children[0] as THREE.Mesh).scale.set(0.5, 0.2, 0.18);
  const head = new THREE.Group(); head.position.set(0.5, 0.78, 0); root.add(head);
  head.add(at(mesh(sphere(0.14, 16, 12), m), 0, 0, 0)); const sn = mesh(new THREE.ConeGeometry(0.07, 0.22, 12), m); sn.rotation.z = -Math.PI / 2; sn.position.set(0.17, -0.03, 0); head.add(sn);
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.045, 0.12, 8), m); e.position.set(-0.03, 0.14, s * 0.07); head.add(e); }
  const tail = mesh(cyl(0.04, 0.07, 0.45, 10), m); tail.position.set(-0.6, 0.6, 0); tail.rotation.z = -1.0; root.add(tail);
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[0.32, 0.08], [0.32, -0.08], [-0.32, 0.08], [-0.32, -0.08]] as [number, number][]) { const L = new THREE.Group(); L.position.set(x, 0.55, z); root.add(L); legs.push(L);
    const g = cyl(0.035, 0.03, 0.55, 8); g.translate(0, -0.275, 0); L.add(mesh(g, m)); }
  const set = (f: number, walk: number) => { const ph = f * 0.3; legs.forEach((L, i) => { L.rotation.z = walk * 0.4 * Math.sin(ph + [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5][i]); }); head.rotation.z = 0.05 * Math.sin(f / 9); };
  return { root, set };
};

// ---------------------------------------------------------------- THE EYE MODEL (a simplified cutaway; front = +x)
export type Eye = { root: THREE.Group; tap: THREE.MeshStandardMaterial; flash: THREE.Mesh; setTap: (c: THREE.Color, glow: number) => void; dots: (k: (i: number) => number) => void; rays: (inK: number, outK: number, f: number) => void; F: THREE.Vector3; LENS: THREE.Vector3; retinaAt: (a: number) => THREE.Vector3 };
const TAP0 = 1.95, TAP1 = 3.25, TAPM = (TAP0 + TAP1) / 2;
export const buildEye = (): Eye => {
  const root = new THREE.Group();
  const scl = glossy("#f6f2ea", 0.35); scl.side = THREE.FrontSide;
  const shell = mesh(new THREE.SphereGeometry(1, 64, 48, Math.PI, Math.PI), scl); root.add(shell);
  const inner = mesh(new THREE.SphereGeometry(0.995, 64, 48, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: "#5a2f3a", roughness: 0.7, side: THREE.BackSide })); root.add(inner);
  const cornea = mesh(new THREE.SphereGeometry(0.5, 48, 32, Math.PI, Math.PI), new THREE.MeshPhysicalMaterial({ color: "#d8f4ff", roughness: 0.05, transparent: true, opacity: 0.28, depthWrite: false, clearcoat: 1, side: THREE.DoubleSide }));
  cornea.position.x = 0.62; root.add(cornea);
  // the outside iris (brown, always brown) around the pupil, on the front of the shell
  { const ir = mesh(new THREE.RingGeometry(0.15, 0.42, 48, 1, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: "#6e4224", roughness: 0.5, side: THREE.DoubleSide })); ir.rotation.y = Math.PI / 2; ir.position.x = 0.9; root.add(ir); }
  // the cross-section, at z = 0, seen from +z
  const X = new THREE.Group(); root.add(X);
  const ring = (r0: number, r1: number, a0: number, a1: number, m: THREE.Material, z: number) => { const g = mesh(new THREE.RingGeometry(r0, r1, 128, 1, a0, a1 - a0), m); g.position.z = z; X.add(g); return g; };
  const flatM = (c: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide, ...o });
  { const v = mesh(new THREE.CircleGeometry(0.86, 96), new THREE.MeshBasicMaterial({ color: "#1c2c56", side: THREE.DoubleSide })); v.position.z = 0.0005; X.add(v); }
  ring(0.93, 1.0, 0.45, TAU - 0.45, flatM("#f6f2ea"), 0.001);
  ring(0.89, 0.93, 0.5, TAU - 0.5, flatM("#5a2f3a"), 0.0012);
  const tap = new THREE.MeshStandardMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.3, side: THREE.DoubleSide });
  ring(0.885, 0.935, TAP0, TAP1, tap, 0.002);
  ring(0.85, 0.89, 0.62, TAU - 0.62, flatM("#f0a0a0", { emissive: new THREE.Color("#f0a0a0"), emissiveIntensity: 0.1 }), 0.0025);
  const lens = mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: "#e8f8ff", roughness: 0.1, transparent: true, opacity: 0.85, side: THREE.DoubleSide })); lens.scale.set(0.15, 0.3, 1); lens.position.set(0.56, 0, 0.003); X.add(lens);
  for (const s of [-1, 1]) { const b = mesh(rbox(0.05, 0.24, 0.01, 0.01), flatM("#6e4224")); b.position.set(0.8, s * 0.29, 0.004); X.add(b); }
  ring(0.485, 0.5, -0.95, 0.95, flatM("#bfeeff", { transparent: true, opacity: 0.9 }), 0.004).position.x = 0.62;
  const LENS = V(0.56, 0, 0.01), retinaAt = (a: number) => V(Math.cos(a) * 0.87, Math.sin(a) * 0.87, 0.01);
  const F = retinaAt(TAPM);
  // light-sensitive cells: small dots along the retina
  const dotM: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 15; i++) { const a = TAP0 - 0.25 + (i / 14) * (TAP1 - TAP0 + 0.5), m = new THREE.MeshBasicMaterial({ color: "#ffe6a0", transparent: true, opacity: 0.35, toneMapped: false, depthWrite: false });
    const d = mesh(new THREE.CircleGeometry(0.018, 12), m); d.position.copy(retinaAt(a)); d.position.z = 0.004; X.add(d); dotM.push(m); }
  const flash = haloCard("#ffffff", 0.9, 0); flash.position.copy(F).add(V(0.05, 0, 0.03)); X.add(flash);
  // illustrative rays: in through the pupil and lens to the back; then bounced back from the reflective layer
  const ys = [0.12, 0, -0.12];
  const rin = ys.map(() => [mesh(cyl(0.008, 0.008, 1, 6), glowLine("#fff4cc", 1.5)), mesh(cyl(0.008, 0.008, 1, 6), glowLine("#fff4cc", 1.5))]);
  const rout = ys.map(() => mesh(cyl(0.009, 0.009, 1, 6), glowLine("#ffffff", 1.4)));
  rin.forEach((r) => X.add(r[0], r[1])); rout.forEach((r) => X.add(r));
  const setTap = (c: THREE.Color, glow: number) => { tap.color.copy(c); tap.emissive.copy(c); tap.emissiveIntensity = 0.35 + 1.6 * glow; rout.forEach((r) => (r.material as THREE.MeshBasicMaterial).color.copy(c).lerp(new THREE.Color("#ffffff"), 0.35).multiplyScalar(1.5)); };
  const dots = (k: (i: number) => number) => dotM.forEach((m, i) => { const v = k(i); m.opacity = 0.35 + 0.65 * v; m.color.set("#ffe6a0").multiplyScalar(1 + 1.2 * v); });
  const rays = (inK: number, outK: number, f: number) => {
    ys.forEach((y, i) => { const A = V(2.4, y, 0.01), B = V(LENS.x, y * 0.9, 0.01), C = F.clone().add(V(0, (i - 1) * 0.03, 0));
      const k1 = Math.min(1, inK * 2), k2 = Math.max(0, Math.min(1, inK * 2 - 1)), fl = 0.85 + 0.15 * Math.sin(f / 3 + i);
      rin[i][0].visible = k1 > 0.01; span(rin[i][0], A, A.clone().lerp(B, k1)); (rin[i][0].material as THREE.MeshBasicMaterial).opacity = 0.8 * fl;
      rin[i][1].visible = k2 > 0.01; span(rin[i][1], B, B.clone().lerp(C, k2)); (rin[i][1].material as THREE.MeshBasicMaterial).opacity = 0.8 * fl;
      const D = C.clone().add(V(0.9, -0.55 + i * 0.22, 0)); rout[i].visible = outK > 0.01; span(rout[i], C, C.clone().lerp(D, outK)); (rout[i].material as THREE.MeshBasicMaterial).opacity = 0.75 * fl; });
  };
  rays(0, 0, 0); shadowAll(root);
  return { root, tap, flash, setTap, dots, rays, F, LENS, retinaAt };
};

// ---------------------------------------------------------------- THE FIBRE PANELS (schematic; same scale)
export type Fibres = { root: THREE.Group; set: (k: number, f: number, squeeze?: number) => void; hit: THREE.Vector3 };
export const buildFibres = (n: number, color: THREE.Color): Fibres => {
  const root = new THREE.Group();
  const frame = mesh(rbox(1.5, 1.1, 0.06, 0.04), glossy("#1c2a48", 0.35)); frame.position.z = -0.12; root.add(frame);
  const rim = mesh(rbox(1.42, 1.02, 0.02, 0.01), emissiveGlow(color.getStyle(), 0.8)); rim.position.z = -0.1; root.add(rim);
  const back = mesh(new THREE.PlaneGeometry(1.36, 0.96), new THREE.MeshBasicMaterial({ color: "#0b1530" })); back.position.z = -0.085; root.add(back);
  const span0 = 0.78, fm = new THREE.MeshPhysicalMaterial({ color: "#f1e6d8", roughness: 0.35, clearcoat: 1, sheen: 0.5, sheenColor: color.clone() });
  const rods: THREE.Mesh[] = [];
  for (let i = 0; i < n; i++) { const y = -span0 / 2 + (i / (n - 1)) * span0, r = mesh(cyl(0.028, 0.028, 1.2, 16), fm); r.rotation.z = Math.PI / 2; r.position.set(0, y, 0); root.add(r); rods.push(r); }
  const hit = V(0.0, 0.0, 0.05);
  const rin = mesh(cyl(0.012, 0.012, 1, 6), glowLine("#ffffff", 1.5)), rout = mesh(cyl(0.014, 0.014, 1, 6), glowLine(color.getStyle(), 1.7)); root.add(rin, rout);
  const glowC = haloCard(color.getStyle(), 0.9, 0); glowC.position.copy(hit); root.add(glowC);
  const set = (k: number, f: number, squeeze = 1) => { const A = V(-0.62, 0.42, 0.45), B = V(0.62, 0.42, 0.45), k1 = Math.min(1, k * 2), k2 = Math.max(0, Math.min(1, k * 2 - 1));
    rin.visible = k1 > 0.01; span(rin, A, A.clone().lerp(hit, k1)); rout.visible = k2 > 0.01; span(rout, hit, hit.clone().lerp(B, k2));
    (glowC.material as THREE.MeshBasicMaterial).opacity = 0.7 * k2 * (0.8 + 0.2 * Math.sin(f / 4));
    rods.forEach((r, i) => { const y = (-span0 / 2 + (i / (n - 1)) * span0) * squeeze; r.position.set(0, y, 0.006 * Math.sin(f / 9 + i)); r.visible = Math.abs(y) < 0.44; }); };
  set(0, 0); shadowAll(root);
  return { root, set, hit };
};

// ---------------------------------------------------------------- THE TWO VIEWS (illustrative)
const VW = 240, VH = 300;
const paintView = (d: Uint8Array, bright: number, contrast: number) => {
  const n = noise3(4520);
  for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
    const u = x / VW, v = y / VH, hill = 0.42 + 0.05 * Math.sin(u * 7 + 1) + 0.03 * Math.sin(u * 17), hill2 = 0.6 + 0.04 * Math.sin(u * 5 + 3);
    let c: number[];
    if (v > hill2) c = [205, 218, 242]; else if (v > hill) c = [150, 165, 205]; else { const t = v / hill; c = [40 + 70 * t, 50 + 70 * t, 110 + 80 * t]; }
    const g = 0.92 + 0.12 * n(u * 12, v * 12, 0.5, 2); const m = (q: number) => Math.round(Math.min(255, Math.max(0, (128 + (q * g - 128) * contrast) * bright)));
    d.set([m(c[0]), m(c[1]), m(c[2]), 255], (y * VW + x) * 4);
  }
};
const blur = (d: Uint8Array, W: number, H: number, R: number) => { const t = new Float32Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) { let s = 0, n = 0; for (let k = -R; k <= R; k++) { const xx = Math.min(W - 1, Math.max(0, x + k)); s += d[(y * W + xx) * 4 + c]; n++; } t[(y * W + x) * 4 + c] = s / n; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) { let s = 0, n = 0; for (let k = -R; k <= R; k++) { const yy = Math.min(H - 1, Math.max(0, y + k)); s += t[(yy * W + x) * 4 + c]; n++; } d[(y * W + x) * 4 + c] = Math.round(s / n); } };
export const VIEW_DIM = dataTex(VW, VH, (d) => paintView(d, 0.38, 0.6));
export const VIEW_SOFT = dataTex(VW, VH, (d) => { paintView(d, 0.85, 0.9); blur(d, VW, VH, 3); });
const SW = 128, SH = 96;
const paintSil = (d: Uint8Array) => { for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const u = x / SW, v = 1 - y / SH;
  let a = 0; const e = ((u - 0.48) / 0.26) ** 2 + ((v - 0.52) / 0.13) ** 2; if (e < 1) a = 1;
  for (const lx of [0.3, 0.38, 0.58, 0.66]) if (Math.abs(u - lx) < 0.022 && v < 0.5 && v > 0.08) a = 1;
  if (((u - 0.8) / 0.08) ** 2 + ((v - 0.7) / 0.07) ** 2 < 1) a = 1; if (u > 0.7 && u < 0.8 && Math.abs(v - (0.55 + (u - 0.7) * 1.4)) < 0.05) a = 1;
  if (Math.abs(u - 0.76 - (v - 0.75) * 0.3) < 0.012 && v > 0.75 && v < 0.98) a = 1; if (Math.abs(u - 0.82 - (v - 0.78) * 0.6) < 0.012 && v > 0.78 && v < 0.96) a = 1;
  d.set([20, 22, 34, Math.round(255 * a)], (y * SW + x) * 4); } };
export const SIL_SHARP = dataTex(SW, SH, paintSil);
export const SIL_SOFT = dataTex(SW, SH, (d) => { paintSil(d); blur(d, SW, SH, 4); });
for (const t of [VIEW_DIM, VIEW_SOFT, SIL_SHARP, SIL_SOFT]) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }
export type Views = { root: THREE.Group; sils: THREE.Mesh[]; set: (u: number) => void; panelAt: (i: number) => THREE.Vector3 };
export const buildViews = (): Views => {
  const root = new THREE.Group(), sils: THREE.Mesh[] = [], PW = 0.95, PH = 1.2;
  const panelAt = (i: number) => V(i ? 0.62 : -0.62, 1.05, 0);
  [VIEW_DIM, VIEW_SOFT].forEach((tex, i) => { const p = panelAt(i), g = new THREE.Group(); g.position.copy(p); root.add(g);
    const fr = mesh(rbox(PW + 0.1, PH + 0.1, 0.06, 0.04), glossy(i ? "#2f6dff" : "#c9962a", 0.35)); fr.position.z = -0.04; g.add(fr);
    g.add(mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })));
    const s = mesh(new THREE.PlaneGeometry(0.3, 0.225), new THREE.MeshBasicMaterial({ map: i ? SIL_SOFT : SIL_SHARP, transparent: true, opacity: i ? 0.85 : 0.22, depthWrite: false, toneMapped: false }));
    s.position.z = 0.004; g.add(s); sils.push(s);
    const post = mesh(cyl(0.03, 0.03, 0.5, 10), glossy("#d8dde8", 0.3)); post.position.set(0, -PH / 2 - 0.25, -0.04); g.add(post); });
  const set = (u: number) => sils.forEach((s) => s.position.set(-0.32 + 0.64 * u, -0.02 + 0.006 * Math.sin(u * 40), 0.004));
  set(0.3); shadowAll(root);
  return { root, sils, set, panelAt };
};

// ---------------------------------------------------------------- THE TUNDRA (season-coloured)
const GROUND_TEX = dataTex(256, 256, (d) => { const n = noise3(4530); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = 200 + 55 * n(x / 18, y / 18, 0.3, 4); d.set([v, v, v, 255].map((q) => Math.round(Math.min(255, q))), (y * 256 + x) * 4); } });
export const groundH = (x: number, z: number) => { const r = Math.hypot(x, z * 0.8), k = sstep(5, 14, r);
  return k * (0.6 * Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.09) + 0.35 * Math.sin(x * 0.23 + z * 0.17)) + sstep(20, 60, -z) * (4 + 3 * Math.sin(x * 0.05 + 0.4)); };
export type Tundra = { root: THREE.Group; setSeason: (k: number) => void; shrubs: THREE.InstancedMesh };
export const buildTundra = (): Tundra => {
  const root = new THREE.Group(), r = rand(4531);
  GROUND_TEX.repeat.set(36, 36);
  const g = new THREE.PlaneGeometry(260, 260, 220, 220); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const gm = new THREE.MeshStandardMaterial({ map: GROUND_TEX, color: "#d4dcf4", roughness: 0.9 }); const ground = mesh(g, gm); ground.receiveShadow = true; root.add(ground);
  const hm = new THREE.MeshStandardMaterial({ color: "#e4ecfa", roughness: 0.95 }); const caps: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const a = -Math.PI * 0.9 + (i / 13) * Math.PI * 0.8, d = 90 + r() * 40, h = 14 + r() * 16;
    const m = mesh(new THREE.ConeGeometry(18 + r() * 14, h, 24, 1), hm); m.position.set(Math.cos(a) * d, h / 2 - 3, Math.sin(a) * d - 20); root.add(m);
    const cap = mesh(new THREE.ConeGeometry(6, h * 0.34, 24, 1), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 })); cap.position.set(m.position.x, h - 3 - h * 0.17 + 0.1, m.position.z); root.add(cap); caps.push(cap); }
  const NS = 220, shrubs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 1), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), NS);
  const sp: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < NS; i++) { const a = r() * TAU, d = 2.5 + r() * 26; sp.push({ x: Math.cos(a) * d, z: Math.sin(a) * d - 6, s: 0.6 + r() * 1.0 }); shrubs.setColorAt(i, new THREE.Color(["#5f8a3a", "#7a9a40", "#8a6a3a", "#4f7a36", "#b07a3a"][i % 5])); }
  root.add(shrubs); shrubs.frustumCulled = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sum = new THREE.Color("#8a9a5a"), win = new THREE.Color("#d4dcf4"), hs = new THREE.Color("#6f8a6a"), hw = new THREE.Color("#dfe8f8");
  const setSeason = (k: number) => { gm.color.copy(sum).lerp(win, k); hm.color.copy(hs).lerp(hw, k); caps.forEach((c) => (c.visible = true));
    sp.forEach((s, i) => { const sc = Math.max(1e-3, s.s * (1 - k)); m4.compose(V(s.x, groundH(s.x, s.z) + 0.05, s.z), q, V(sc, sc * 0.6, sc)); shrubs.setMatrixAt(i, m4); }); shrubs.instanceMatrix.needsUpdate = true; shrubs.visible = k < 0.98; };
  setSeason(1);
  return { root, setSeason, shrubs };
};

// ---------------------------------------------------------------- THE WORLD
export type Props = { sparkles: THREE.Group; flakes: THREE.Points; setFlakes: (f: number, c: THREE.Vector3, k: number) => void };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; deer: Reindeer; herd: Reindeer[]; wolf: Wolf; eyes: Eye[]; fib: Fibres[]; views: Views; tundra: Tundra; base: THREE.Group; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#7a80b8"), 40, 200); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#ffd7a8", 2.2); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 7, mapSize: 2048, far: 60 });
  const rimA = new THREE.DirectionalLight("#8fb0ff", 1.6); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffb08a", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#bcd0ff", "#3a3a5a", 0.9); scene.add(fill);
  const r = rand(4540), dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const deer = buildReindeer(4501); scene.add(deer.root);
  const herd = [buildReindeer(4502), buildReindeer(4503), buildReindeer(4504), buildReindeer(4505)]; herd.forEach((h) => scene.add(h.root));
  const wolf = buildWolf(); scene.add(wolf.root);
  const eyes = [buildEye(), buildEye()]; eyes.forEach((e) => scene.add(e.root));
  const fib = [buildFibres(6, GOLD), buildFibres(11, BLUE)]; fib.forEach((x) => scene.add(x.root));
  const views = buildViews(); scene.add(views.root);
  const tundra = buildTundra(); scene.add(tundra.root);
  // a hologram base for the floating models
  const base = new THREE.Group(); scene.add(base);
  { const disc = mesh(cyl(0.7, 0.8, 0.1, 64), glossy("#1a2c4a", 0.3)); disc.position.y = 0.05; base.add(disc);
    const ring = mesh(new THREE.TorusGeometry(0.72, 0.022, 8, 96), emissiveGlow("#9fd0ff", 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.105; base.add(ring);
    const beam = mesh(new THREE.CylinderGeometry(1.0, 0.72, 1.4, 64, 1, true), new THREE.MeshBasicMaterial({ color: "#9fd0ff", transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.position.y = 0.8; base.add(beam);
    shadowAll(base); }
  const NF = 900, fp = new Float32Array(NF * 3), seeds = Array.from({ length: NF }, () => [r(), r(), r(), r()]);
  const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(fp, 3));
  const flakes = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.05, sizeAttenuation: true, map: dot, color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, fog: false })); scene.add(flakes); flakes.frustumCulled = false;
  const setFlakes = (f: number, c: THREE.Vector3, k: number) => { flakes.visible = k > 0.01; (flakes.material as THREE.PointsMaterial).opacity = 0.9 * k;
    seeds.forEach(([a, b, d, e], i) => { const H = 6, y = ((b * H - f * (0.012 + 0.01 * e)) % H + H) % H; fp.set([c.x + (a - 0.5) * 12 + 0.25 * Math.sin(f / 40 + i), c.y + y - 1, c.z + (d - 0.5) * 10], i * 3); });
    (fg.attributes.position as THREE.BufferAttribute).needsUpdate = true; };
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, deer, herd, wolf, eyes, fib, views, tundra, base, props: { sparkles, flakes, setFlakes } };
};

export type Name = "mike" | "deer" | "herd" | "wolf" | "eye0" | "eye1" | "fib0" | "fib1" | "views" | "tundra" | "base" | "flakes" | "sparkles";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Exclude<Name, "herd">, THREE.Object3D> = { mike: w.mike.rig.root, deer: w.deer.root, wolf: w.wolf.root, eye0: w.eyes[0].root, eye1: w.eyes[1].root, fib0: w.fib[0].root, fib1: w.fib[1].root,
    views: w.views.root, tundra: w.tundra.root, base: w.base, flakes: P.flakes, sparkles: P.sparkles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const h of w.herd) h.root.visible = on.has("herd");
};
