// THE WORLD of "Egypt's 3,200-Year-Old Royal Discovery!": every set and prop built once (memo) and posed from the frame
// alone by saqqara.ts.
//
//   Desert       a stylised South Saqqara plateau at dawn with a step pyramid on the horizon (inspired by Djoser's Step
//                Pyramid, six stepped tiers of limestone; simplified, not a survey) and a few low tomb ruins.
//   Chamber      a conceptual rock-cut burial chamber lit by archaeologists' work lamps, a light shaft above. NOT the real
//                chamber: no plan, size or layout is claimed.
//   Section      an illustrative cross-section of the desert ground with a vertical shaft down to a chamber, drawn with
//                about 11 m of depth (the reported depth) but otherwise simplified and not to scale; not a site plan.
//   Sarcophagi   three stone boxes with lids: two of pink granite (as reported for the queen's and one of the prince's)
//                and one of pale stone (the material of the third is not stated in the coverage, so it is left neutral).
//                Their carvings are decorative bands and an EMPTY cartouche frame: no readable signs are invented.
//   People       an artist's impression of Prince Khaemwaset as a priest (linen kilt, broad collar, leopard-skin sash and
//                the side-lock worn by sem-priests, after his ancient statues, simplified), two artisans and two modern
//                archaeologists. Cartoon figures, not portraits.
//   Pylon        a generic New Kingdom temple gateway (two sloping towers, flagpoles); not a specific temple.
//   Ruin         an older, weathered pyramid of stone blocks whose gaps are re-filled: a conceptual picture of the
//                prince's restoration work, not a record of a specific event.
//   Trays        illustrative funerary objects on archive trays: pale alabaster vessels and small amulets of turquoise,
//                carnelian and blue faience (as reported); shapes are generic, not replicas of the finds.
//   Lab/Gallery  Mike's observatory room (from the Webb film) as a conservation lab, and a museum gallery with a window
//                on the desert.
// ALL OF IT IS AN ARTIST'S IMPRESSION. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3, field } from "./cleoWorld";
import { haloCard } from "./glowWorld";
import { buildObservatory, galaxyTexture, haloM, type Observatory } from "./webbWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 22) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 20) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
export const holo = (color: THREE.ColorRepresentation, opacity = 0.5) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
/** a square frustum (4-sided, 1 tall, half-width 1 at the base, `top` at the top), scaled per mesh */
const frustum = (top: number) => { const g = new THREE.CylinderGeometry(Math.SQRT2 * top, Math.SQRT2, 1, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 0.5, 0); g.computeVertexNormals(); return g; };

// ---------------------------------------------------------------- textures (seeded)
/** speckled granite or mottled limestone */
const stoneTex = (base: number[], seed: number, o: { dark?: number; light?: number; mottle?: number; courses?: number; joints?: number } = {}) => {
  const W = 256, H = 256, r = rand(seed), n = noise3(seed), fine = noise3(seed + 7);
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, a = u * TAU, b = v * TAU;
    const m = n(Math.cos(a) * 1.5, Math.sin(a) * 1.5 + Math.cos(b) * 1.5, Math.sin(b) * 1.5, 4) - 0.5, f = fine(Math.cos(a) * 9, Math.sin(a) * 9 + Math.cos(b) * 9, Math.sin(b) * 9, 2) - 0.5;
    let k = 1 + m * (o.mottle ?? 0.25) + f * 0.12; const s = r();
    let c = base;
    if (s < (o.dark ?? 0)) c = [base[0] * 0.32, base[1] * 0.28, base[2] * 0.3]; else if (s < (o.dark ?? 0) + (o.light ?? 0)) c = [245, 236, 228];
    if (o.courses) { const cy = (v * o.courses) % 1, row = Math.floor(v * o.courses), cx = (u * (o.joints ?? 8) + (row % 2) * 0.5) % 1;
      if (cy < 0.05 || cx < 0.03) k *= 0.62; else k *= 1 + (fine(row * 3.1, Math.floor(u * (o.joints ?? 8) + (row % 2) * 0.5) * 1.7, 0, 1) - 0.5) * 0.22; }
    d.set([cl(c[0] * k), cl(c[1] * k), cl(c[2] * k), 255], (y * W + x) * 4); } });
};
const PINK = [200, 124, 112], LIME = [222, 204, 168], SAND = [226, 186, 128];
/** horizontal strata for the cross-section (v = 0 at the bottom of the block) */
const strataTex = (seed: number) => { const W = 128, H = 256, n = noise3(seed), fine = noise3(seed + 3);
  const bands: number[][] = [[132, 104, 78], [176, 142, 100], [204, 170, 120], [168, 128, 88], [214, 186, 140], [190, 150, 104], [220, 192, 146], [182, 140, 94], [228, 196, 140], [236, 204, 146]];
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, wob = (n(u * 3, v * 2, 0, 3) - 0.5) * 0.06, t = clamp01(v + wob), i = Math.min(bands.length - 1, Math.floor(t * bands.length));
    const g = 1 + (fine(u * 20, v * 40, 1, 2) - 0.5) * 0.18, c = bands[i];
    d.set([cl(c[0] * g), cl(c[1] * g), cl(c[2] * g), 255], (y * W + x) * 4); } });
};
const leopardTex = (seed: number) => { const W = 64, H = 128, r = rand(seed); const spots = Array.from({ length: 34 }, () => [r() * W, r() * H, 3 + r() * 3]);
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c = [214, 158, 74];
    for (const [sx, sy, sr] of spots) { const dd = Math.hypot(((x - sx + W * 1.5) % W) - W / 2, y - sy); if (dd < sr) c = dd > sr * 0.55 ? [58, 36, 18] : [168, 112, 46]; }
    d.set([c[0], c[1], c[2], 255], (y * W + x) * 4); } }); };
const alabasterTex = (seed: number) => { const W = 128, H = 128, n = noise3(seed);
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W, v = y / H;
    const band = 0.5 + 0.5 * Math.sin((v * 9 + (n(Math.cos(u * TAU), Math.sin(u * TAU), v * 2, 3) - 0.5) * 3) * TAU), k = 0.9 + band * 0.1;
    d.set([cl(246 * k), cl(236 * k), cl(214 * k), 255], (y * W + x) * 4); } }); };

// ---------------------------------------------------------------- THE STEP PYRAMID and the desert
export type Desert = { root: THREE.Group; step: THREE.Group; ruins: THREE.Group; pit: THREE.Group };
const buildStep = (): THREE.Group => {
  const g = new THREE.Group(), tex = stoneTex([222, 188, 132], 4201, { mottle: 0.35, courses: 5, joints: 40 }), m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
  tex.repeat.set(1, 1);
  let y = 0; for (let i = 0; i < 6; i++) { const hx = 6 - i * 0.95, hz = 5 - i * 0.95, h = 1.5; const t = mesh(frustum(0.9), m); t.scale.set(hx, h, hz); t.position.y = y; g.add(t); y += h; }
  const r = rand(4202), rub = new THREE.MeshStandardMaterial({ color: "#cfa874", roughness: 1 });
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 6.4 + r() * 1.4, s = 0.2 + r() * 0.35; const b = mesh(new THREE.IcosahedronGeometry(s, 0), rub); b.position.set(Math.cos(a) * d * 1.05, s * 0.4, Math.sin(a) * d * 0.9); b.rotation.set(r() * 3, r() * 3, r() * 3); g.add(b); }
  shadowAll(g); return g;
};
const buildDesert = (): Desert => {
  const root = new THREE.Group(), n = noise3(4210);
  const ground = field(420, 420, 150, (x, z) => { const d = Math.hypot(x, z); return d < 16 ? (n(x * 0.2, 0, z * 0.2, 2) - 0.5) * 0.12 : (n(x * 0.03, 0, z * 0.03, 4) - 0.45) * 5 * Math.min(1, (d - 16) / 30); },
    (x, z, y, c) => c.setRGB(0.86 + y * 0.02 + (n(x * 0.4, 2, z * 0.4, 3) - 0.5) * 0.07, 0.68 + y * 0.02, 0.46 + y * 0.015));
  root.add(ground);
  const step = buildStep(); step.position.set(-4, 0, -60); step.scale.setScalar(1.6); root.add(step);
  const ruins = new THREE.Group(); root.add(ruins); const r = rand(4211), lm = new THREE.MeshStandardMaterial({ map: stoneTex(LIME, 4212, { mottle: 0.3, courses: 3, joints: 5 }), roughness: 0.95 });
  for (let i = 0; i < 7; i++) { const w = 2 + r() * 3, h = 0.4 + r() * 0.8, d = 1.4 + r() * 2; const b = mesh(rbox(w, h, d, 0.08), lm); b.position.set(-30 + i * 9 + r() * 4, h / 2 - 0.05, -22 - r() * 16); b.rotation.y = (r() - 0.5) * 0.3; ruins.add(b); }
  shadowAll(ruins);
  // an excavation: a timber collar round a square shaft mouth, a ladder top, sandbags and a rope barrier (generic)
  const pit = new THREE.Group(); root.add(pit); const wood = satin("#8a5f38", 0.85);
  const hole = mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ color: "#1a0e06" })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.03; pit.add(hole);
  for (const [w, d, x, z] of [[1.3, 0.16, 0, 0.58], [1.3, 0.16, 0, -0.58], [0.16, 1.0, 0.58, 0], [0.16, 1.0, -0.58, 0]] as [number, number, number, number][]) { const b = mesh(rbox(w, 0.12, d, 0.02), wood); b.position.set(x, 0.06, z); pit.add(b); }
  for (const x of [-0.16, 0.16]) { const rail = mesh(cyl(0.02, 0.02, 0.9, 6), wood); rail.position.set(x, 0.3, -0.3); rail.rotation.x = 0.25; pit.add(rail); }
  for (let i = 0; i < 3; i++) { const rung = mesh(cyl(0.014, 0.014, 0.32, 6), wood); rung.rotation.z = Math.PI / 2; rung.position.set(0, 0.1 + i * 0.25, -0.36 + i * 0.06); pit.add(rung); }
  const bagM = satin("#cdb488", 0.9); for (let i = 0; i < 5; i++) { const bag = mesh(sphere(0.14, 14, 10), bagM); bag.scale.set(1.5, 0.6, 1); bag.position.set(-0.9 + (i % 3) * 0.05, 0.08 + Math.floor(i / 3) * 0.13, 0.4 - (i % 3) * 0.3); pit.add(bag); }
  const postM = satin("#c9a26a", 0.8); const posts = [V(-1.4, 0, 1.3), V(1.4, 0, 1.3), V(1.4, 0, -1.3), V(-1.4, 0, -1.3)];
  posts.forEach((q, i) => { const po = mesh(cyl(0.03, 0.035, 0.7, 8), postM); po.position.copy(q).add(V(0, 0.35, 0)); pit.add(po); const n2 = posts[(i + 1) % 4];
    const rope = mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(q.clone().add(V(0, 0.62, 0)), q.clone().add(n2).multiplyScalar(0.5).add(V(0, 0.48, 0)), n2.clone().add(V(0, 0.62, 0))), 16, 0.01, 5), satin("#e8d6a8", 0.9)); pit.add(rope); });
  shadowAll(pit);
  return { root, step, ruins, pit };
};

// ---------------------------------------------------------------- THE SARCOPHAGI
export type Sarc = { root: THREE.Group; body: THREE.Mesh; lid: THREE.Group; cartouche: THREE.Group; front: THREE.Vector3 };
/** a box sarcophagus (long axis along x, decorated face toward +z) with a lid raised at both ends */
const buildSarc = (base: number[], seed: number, granite: boolean): Sarc => {
  const root = new THREE.Group(), tex = stoneTex(base, seed, granite ? { dark: 0.08, light: 0.05, mottle: 0.22 } : { mottle: 0.3 });
  tex.repeat.set(2, 1);
  const m = new THREE.MeshPhysicalMaterial({ map: tex, roughness: granite ? 0.32 : 0.7, clearcoat: granite ? 0.6 : 0.1, clearcoatRoughness: 0.25 });
  const cm = new THREE.MeshPhysicalMaterial({ map: tex, color: "#c9b4ac", roughness: granite ? 0.4 : 0.75, clearcoat: granite ? 0.4 : 0 });
  const L = 2.2, D = 0.95, Hb = 0.72;
  const body = mesh(rbox(L, Hb, D, 0.05), m); body.position.y = Hb / 2; root.add(body);
  const plinth = mesh(rbox(L + 0.12, 0.08, D + 0.12, 0.03), m); plinth.position.y = 0.04; root.add(plinth);
  const lid = new THREE.Group(); lid.position.y = Hb; root.add(lid);
  const top = mesh(rbox(L + 0.06, 0.16, D + 0.06, 0.05), m); top.position.y = 0.08; lid.add(top);
  const crown = mesh(new THREE.CylinderGeometry(0.5, 0.5, L - 0.25, 32, 1, false, 0, Math.PI), m); crown.rotation.z = Math.PI / 2; crown.scale.set(0.16, 1, (D - 0.1)); crown.position.y = 0.16; lid.add(crown);
  for (const s of [-1, 1]) { const end = mesh(rbox(0.14, 0.2, D + 0.06, 0.03), m); end.position.set(s * (L / 2 - 0.04), 0.24, 0); lid.add(end); }
  // decoration on the front: a raised frame, two side panels, a lotus-petal frieze and an EMPTY cartouche (no signs)
  const fz = D / 2 + 0.006, deco = new THREE.Group(); deco.position.z = fz; root.add(deco);
  const strip = (w: number, h: number, x: number, y: number) => { const s = mesh(rbox(w, h, 0.025, 0.008), cm); s.position.set(x, y, 0); deco.add(s); };
  strip(L - 0.16, 0.035, 0, Hb - 0.08); strip(L - 0.16, 0.035, 0, 0.16); strip(0.035, Hb - 0.24, -(L / 2 - 0.08), Hb / 2 + 0.04); strip(0.035, Hb - 0.24, L / 2 - 0.08, Hb / 2 + 0.04);
  for (const x of [-0.62, 0.62]) { strip(0.03, 0.34, x - 0.22, 0.42); strip(0.03, 0.34, x + 0.22, 0.42); strip(0.47, 0.03, x, 0.25); strip(0.47, 0.03, x, 0.59); }
  for (let i = 0; i < 17; i++) { const p = mesh(new THREE.CircleGeometry(0.045, 12, 0, Math.PI), cm); p.position.set(-0.96 + i * 0.12, Hb - 0.135, 0.004); deco.add(p); }
  const cartouche = new THREE.Group(); cartouche.position.set(0, 0.42, 0.01); deco.add(cartouche);
  const ov = mesh(new THREE.TorusGeometry(0.1, 0.014, 10, 40), cm); ov.scale.set(0.85, 1.6, 0.6); cartouche.add(ov);
  const bar = mesh(rbox(0.2, 0.025, 0.02, 0.006), cm); bar.position.y = -0.175; cartouche.add(bar);
  for (const s of [-1, 1]) { const pil = mesh(rbox(0.025, 0.3, 0.02, 0.006), cm); pil.position.set(s * 0.17, 0, 0); cartouche.add(pil); }
  shadowAll(root);
  return { root, body, lid, cartouche, front: V(0, 0.42, fz) };
};

// ---------------------------------------------------------------- THE CHAMBER and the SECTION
export type Chamber = { root: THREE.Group; lamps: THREE.Group[]; lights: THREE.PointLight[]; beam: THREE.Mesh };
const buildChamber = (): Chamber => {
  const root = new THREE.Group(), n = noise3(4230);
  const rock = (x: number, z: number, y: number, c: THREE.Color) => { const k = 0.82 + y * 0.6 + (n(x * 0.8, z * 0.8, 3, 3) - 0.5) * 0.12; c.setRGB(0.78 * k, 0.64 * k, 0.46 * k); };
  const bumpy = (a: number) => (x: number, z: number) => (n(x * 1.3 + a, z * 1.3, a, 3) - 0.5) * 0.18;
  const floor = field(7, 6, 40, bumpy(0), rock); root.add(floor);
  const ceil = field(7, 6, 40, bumpy(5), rock); ceil.rotation.x = Math.PI; ceil.position.y = 3.2; root.add(ceil);
  const back = field(7, 3.4, 40, bumpy(9), rock); back.rotation.x = Math.PI / 2; back.position.set(0, 1.6, -3); root.add(back);
  for (const s of [-1, 1]) { const w = field(6, 3.4, 40, bumpy(13 + s), rock); w.rotation.set(Math.PI / 2, 0, -s * Math.PI / 2); w.position.set(s * 3.5, 1.6, 0); root.add(w); }
  for (const m of [floor, ceil, back]) (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  // a square opening in the ceiling with a soft shaft of daylight
  const hole = mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: "#fff2d0", toneMapped: false })); hole.rotation.x = Math.PI / 2; hole.position.set(-1.6, 3.15, -1.6); root.add(hole);
  const beam = mesh(new THREE.CylinderGeometry(0.62, 1.1, 3.2, 4, 1, true), haloM("#ffe2a8", 0.08)); beam.rotation.y = Math.PI / 4; beam.position.set(-1.6, 1.6, -1.6); root.add(beam);
  // work lamps on tripods, with cables along the floor
  const lamps: THREE.Group[] = [], lights: THREE.PointLight[] = [];
  const legM = metal("#3a3e46", 0.4), headM = glossy("#e0a63a", 0.35);
  for (const [x, z, yaw] of [[-2.4, 0.6, 0.6], [2.5, -0.4, -0.7]] as [number, number, number][]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; root.add(g);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, leg = mesh(cyl(0.015, 0.015, 1.6, 6), legM); leg.position.set(Math.cos(a) * 0.22, 0.78, Math.sin(a) * 0.22); leg.rotation.set(Math.sin(a) * 0.26, 0, -Math.cos(a) * 0.26); g.add(leg); }
    const pole = mesh(cyl(0.02, 0.02, 0.5, 6), legM); pole.position.y = 1.75; g.add(pole);
    const head = mesh(cyl(0.16, 0.12, 0.22, 20), headM); head.rotation.x = Math.PI / 2 - 0.35; head.position.set(0, 2.0, 0.05); g.add(head);
    const lens = mesh(new THREE.CircleGeometry(0.14, 24), emissiveGlow("#fff0c8", 3)); lens.position.set(0, 2.04, 0.17); lens.rotation.x = -0.35; g.add(lens);
    const h = haloCard("#ffd08a", 1.6, 0.4); h.position.set(0, 2.05, 0.22); g.add(h);
    const pl = new THREE.PointLight("#ffd9a0", 6, 9, 1.6); pl.position.set(0, 2.0, 0.35); g.add(pl); lights.push(pl); lamps.push(g);
  }
  const cable = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-2.4, 0.02, 0.6), V(-1.6, 0.02, 1.4), V(0, 0.02, 1.8), V(1.6, 0.02, 0.9), V(2.5, 0.02, -0.4)]), 40, 0.018, 6), glossy("#1b1b22", 0.5)); root.add(cable);
  shadowAll(root);
  return { root, lamps, lights, beam };
};
export type Section = { root: THREE.Group; gauge: THREE.Group; ticks: THREE.Mesh[]; fill: THREE.Mesh; mini: THREE.Group; shaftTop: THREE.Vector3; floor: THREE.Vector3; set: (k: number) => void };
export const SEC = { top: 0, depth: 4.4, w: 0.5, cx: 0, chamberR: 1.35, chamberH: 1.0, bottom: -5.2 };
const buildSection = (): Section => {
  const root = new THREE.Group(), tex = strataTex(4240), side = new THREE.MeshStandardMaterial({ color: "#b98f5e", roughness: 1 });
  const front = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), sand = new THREE.MeshStandardMaterial({ color: "#e8c38a", roughness: 1 });
  const X0 = -1.9, X1 = 1.9, Y0 = SEC.bottom, Y1 = 0, Z0 = -1.4;
  const piece = (x0: number, x1: number, y0: number, y1: number, z0 = Z0, z1 = 0) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const p = g.getAttribute("position"), uv = g.getAttribute("uv"); for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - X0) / (X1 - X0), (p.getY(i) - Y0) / (Y1 - Y0));
    const m = mesh(g, [side, side, sand, side, front, side]); root.add(m); return m; };
  const sw = SEC.w / 2, dB = -SEC.depth, cTop = dB + SEC.chamberH;
  piece(X0, -sw, Y0, Y1); piece(sw, X1, cTop, Y1); piece(SEC.chamberR, X1, dB, cTop); piece(-sw, X1, Y0, dB);
  piece(-sw, SEC.chamberR, dB, Y1, Z0, -0.75);                                                    // the back of the shaft and chamber
  const shade = mesh(new THREE.PlaneGeometry(SEC.chamberR + sw, Y1 - dB), new THREE.MeshBasicMaterial({ color: "#1a0f08", transparent: true, opacity: 0.35, depthWrite: false })); shade.position.set((SEC.chamberR - sw) / 2, (Y1 + dB) / 2, -0.74); root.add(shade);
  // a ladder down the shaft
  const lm = satin("#7a5232", 0.8);
  for (const x of [-0.16, 0.16]) { const rail = mesh(cyl(0.018, 0.018, SEC.depth, 6), lm); rail.position.set(x, -SEC.depth / 2, -0.4); root.add(rail); }
  for (let i = 0; i < 16; i++) { const rung = mesh(cyl(0.012, 0.012, 0.32, 6), lm); rung.rotation.z = Math.PI / 2; rung.position.set(0, -0.2 - i * 0.27, -0.4); root.add(rung); }
  // three tiny boxes glowing in the chamber
  const mini = new THREE.Group(); mini.position.set(0.55, dB + 0.02, -0.4); root.add(mini);
  for (const [x, c] of [[-0.42, "#c98a80"], [0.0, "#c98a80"], [0.42, "#dccbaa"]] as [number, string][]) { const b = mesh(rbox(0.32, 0.16, 0.16, 0.02), satin(c, 0.5)); b.position.set(x, 0.08, 0); mini.add(b); }
  const glow = haloCard("#ffc870", 1.6, 0.35); glow.position.set(0, 0.25, 0.2); mini.add(glow);
  // the depth gauge (one tick a metre) on the face beside the shaft
  const gauge = new THREE.Group(); gauge.position.set(-sw - 0.16, 0, 0.03); root.add(gauge);
  const rail = mesh(rbox(0.035, SEC.depth, 0.02, 0.01), haloM("#ffffff", 0.25)); rail.position.y = -SEC.depth / 2; gauge.add(rail);
  const fill = mesh(rbox(0.05, 1, 0.03, 0.012), emissiveGlow("#ffd34a", 1.4)); gauge.add(fill);
  const ticks: THREE.Mesh[] = []; for (let i = 0; i <= 11; i++) { const t = mesh(rbox(i % 5 === 0 ? 0.2 : 0.12, 0.02, 0.025, 0.006), emissiveGlow("#ffe8a8", 1.2)); t.position.set(-0.04, -i * SEC.depth / 11, 0.01); gauge.add(t); ticks.push(t); }
  const set = (k: number) => { const L = Math.max(0.001, k * SEC.depth); fill.scale.y = L; fill.position.y = -L / 2; ticks.forEach((t, i) => { t.visible = i * SEC.depth / 11 <= L + 1e-3; }); };
  shadowAll(root);
  return { root, gauge, ticks, fill, mini, shaftTop: V(0, 0, -0.4), floor: V(0.55, dB, -0.4), set };
};

// ---------------------------------------------------------------- PEOPLE (cartoon figures, not portraits)
export type Person = { root: THREE.Group; hip: THREE.Group; torso: THREE.Group; head: THREE.Group; armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group; handL: THREE.Group; handR: THREE.Group };
type Kind = "prince" | "artisan" | "scientist";
const buildPerson = (kind: Kind, seed: number): Person => {
  const r = rand(seed), skinC = kind === "scientist" ? ["#b07a52", "#e0b08a", "#7d5034"][Math.floor(r() * 3)] : ["#9c6a45", "#8a5a3a", "#a8754c"][Math.floor(r() * 3)];
  const skin = satin(skinC, 0.65), linen = satin("#f6f1e4", 0.8), shirt = satin(kind === "scientist" ? (r() > 0.5 ? "#c8b48a" : "#8fb2c9") : "#f6f1e4", 0.8), trou = satin("#5d5040", 0.85);
  const root = new THREE.Group(), hip = new THREE.Group(); hip.position.y = 0.82; root.add(hip);
  const legAt = (s: number) => { const g = new THREE.Group(); g.position.set(0.09 * s, 0, 0); hip.add(g); const l = mesh(new THREE.CapsuleGeometry(kind === "scientist" ? 0.065 : 0.055, 0.66, 4, 10), kind === "scientist" ? trou : skin); l.position.y = -0.4; g.add(l);
    const foot = mesh(sphere(0.065, 12, 8), kind === "scientist" ? satin("#3a2c22", 0.6) : satin("#b38a55", 0.8)); foot.scale.set(1, 0.55, 1.7); foot.position.set(0, -0.79, 0.05); g.add(foot); return g; };
  const legL = legAt(-1), legR = legAt(1);
  if (kind === "prince") { const kilt = mesh(cyl(0.17, 0.3, 0.66, 28), linen); kilt.position.y = -0.27; hip.add(kilt);
    for (let i = 0; i < 14; i++) { const a = -0.9 + i * 0.13, p = mesh(cyl(0.006, 0.006, 0.6, 4), satin("#e2dccb", 0.8)); p.position.set(Math.sin(a) * 0.24, -0.27, Math.cos(a) * 0.24); p.rotation.x = -0.12; p.rotation.z = Math.sin(a) * -0.12; hip.add(p); }
    const apron = mesh(rbox(0.16, 0.5, 0.02, 0.01), satin("#efe6cc", 0.75)); apron.position.set(0, -0.22, 0.27); apron.rotation.x = -0.12; hip.add(apron); }
  else if (kind === "artisan") { const kilt = mesh(cyl(0.16, 0.23, 0.34, 18), linen); kilt.position.y = -0.1; hip.add(kilt); }
  else { const belt = mesh(cyl(0.15, 0.15, 0.06, 18), satin("#3a2c22", 0.6)); belt.position.y = 0.02; hip.add(belt); const seat = mesh(cyl(0.15, 0.17, 0.18, 18), trou); seat.position.y = -0.08; hip.add(seat); }
  const belt = mesh(new THREE.TorusGeometry(0.16, 0.02, 8, 24), satin(kind === "prince" ? "#c43c2c" : "#d8c7a0")); belt.rotation.x = Math.PI / 2; belt.position.y = 0.06; if (kind !== "scientist") hip.add(belt);
  const torso = new THREE.Group(); torso.position.y = 0.06; hip.add(torso);
  const chest = mesh(new THREE.CapsuleGeometry(0.15, 0.3, 6, 16), kind === "scientist" ? shirt : skin); chest.position.y = 0.26; chest.scale.set(1.05, 1, 0.78); torso.add(chest);
  if (kind === "prince") {
    for (const [rr, c] of [[0.135, "#e8b23a"], [0.165, "#2fb3a3"], [0.195, "#c8452a"], [0.222, "#e8b23a"]] as [number, string][]) { const t = mesh(new THREE.TorusGeometry(rr, 0.017, 8, 36, Math.PI * 1.15), glossy(c, 0.3)); t.rotation.set(Math.PI / 2 - 0.25, 0, Math.PI - (Math.PI * 1.15 - Math.PI) / 2); t.scale.set(1, 0.78, 1); t.position.set(0, 0.46, 0.01); torso.add(t); }
    const sash = mesh(rbox(0.16, 0.66, 0.03, 0.02), new THREE.MeshStandardMaterial({ map: leopardTex(seed), roughness: 0.85 })); sash.position.set(0.0, 0.22, 0.125); sash.rotation.z = 0.62; torso.add(sash);
    const sashB = sash.clone(); sashB.position.z = -0.125; torso.add(sashB);
  }
  const neck = mesh(cyl(0.05, 0.055, 0.1, 12), skin); neck.position.y = 0.55; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.68; torso.add(head);
  const hd = mesh(sphere(0.125, 28, 20), skin); hd.scale.set(0.95, 1.08, 1); head.add(hd);
  const nose = mesh(sphere(0.024, 10, 8), skin); nose.position.set(0, -0.01, 0.12); head.add(nose);
  for (const s of [-1, 1]) { const ear = mesh(sphere(0.03, 10, 8), skin); ear.scale.set(0.5, 1, 0.8); ear.position.set(s * 0.12, 0, 0); head.add(ear);
    const w = mesh(sphere(0.024, 12, 10), glossy("#ffffff", 0.2)); w.position.set(s * 0.045, 0.025, 0.105); head.add(w);
    const p = mesh(sphere(0.014, 10, 8), glossy("#1a1010", 0.15)); p.position.set(s * 0.045, 0.025, 0.124); head.add(p);
    const brow = mesh(rbox(0.045, 0.012, 0.012, 0.005), satin("#2a1a12", 0.8)); brow.position.set(s * 0.047, 0.062, 0.112); brow.rotation.z = -s * 0.12; head.add(brow); }
  const smile = mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 16, Math.PI), satin("#5a2a1c", 0.6)); smile.rotation.z = Math.PI; smile.position.set(0, -0.05, 0.112); head.add(smile);
  if (kind === "prince") { const lock = mesh(new THREE.CapsuleGeometry(0.022, 0.2, 4, 8), satin("#1d1410", 0.7)); lock.position.set(0.11, -0.1, -0.02); lock.rotation.z = 0.15; head.add(lock);
    const curl = mesh(new THREE.TorusGeometry(0.03, 0.014, 6, 14), satin("#1d1410", 0.7)); curl.position.set(0.125, -0.23, -0.02); curl.rotation.y = Math.PI / 2; head.add(curl); }
  else if (kind === "artisan") { const cap = mesh(new THREE.SphereGeometry(0.132, 24, 12, 0, TAU, 0, Math.PI * 0.55), satin("#efe4c8", 0.8)); cap.position.y = 0.01; cap.rotation.x = -0.25; head.add(cap); }
  else { const hair = mesh(new THREE.SphereGeometry(0.13, 24, 12, 0, TAU, 0, Math.PI * 0.5), satin("#2a1c14", 0.8)); hair.position.y = 0.01; head.add(hair);
    const crown = mesh(cyl(0.11, 0.13, 0.1, 24), satin("#d8c59a", 0.85)); crown.position.y = 0.12; head.add(crown); const brim = mesh(cyl(0.24, 0.24, 0.015, 32), satin("#d8c59a", 0.85)); brim.position.y = 0.075; head.add(brim); }
  const armAt = (s: number) => { const g = new THREE.Group(); g.position.set(0.19 * s, 0.42, 0); torso.add(g); const a = mesh(new THREE.CapsuleGeometry(0.045, 0.5, 4, 10), kind === "scientist" ? shirt : skin); a.position.y = -0.28; g.add(a);
    const hand = new THREE.Group(); hand.position.y = -0.58; g.add(hand); hand.add(mesh(sphere(0.05, 12, 8), skin));
    if (kind === "prince") { const band = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 18), glossy("#e8b23a", 0.3)); band.rotation.x = Math.PI / 2; band.position.y = -0.4; g.add(band); }
    return { g, hand }; };
  const L = armAt(-1), R = armAt(1);
  shadowAll(root);
  return { root, hip, torso, head, armL: L.g, armR: R.g, legL, legR, handL: L.hand, handR: R.hand };
};
export type PersonPose = { armL?: [number, number]; armR?: [number, number]; walk?: number; lean?: number; headYaw?: number; headPitch?: number; f?: number; seed?: number };
export const posePerson = (p: Person, o: PersonPose) => {
  const s = o.walk === undefined ? 0 : Math.sin(o.walk * TAU), wk = o.walk === undefined ? 0 : 1, f = o.f ?? 0, sd = o.seed ?? 0;
  p.legL.rotation.set(0.4 * s * wk, 0, 0); p.legR.rotation.set(-0.4 * s * wk, 0, 0);
  p.torso.rotation.set((o.lean ?? 0) + Math.sin(f / 23 + sd) * 0.015, 0, 0);
  p.armL.rotation.set(o.armL?.[0] ?? -0.3 * s * wk + 0.04 * Math.sin(f / 19 + sd), 0, o.armL?.[1] ?? 0.12);
  p.armR.rotation.set(o.armR?.[0] ?? 0.3 * s * wk - 0.04 * Math.sin(f / 21 + sd), 0, o.armR?.[1] ?? -0.12);
  p.head.rotation.set(o.headPitch ?? 0, (o.headYaw ?? 0) + Math.sin(f / 37 + sd) * 0.06, 0);
  p.hip.position.y = 0.82 + wk * 0.02 * Math.abs(Math.cos((o.walk ?? 0) * TAU)) + Math.sin(f / 25 + sd) * 0.004;
};

// ---------------------------------------------------------------- THE PYLON and THE RUIN
const buildPylon = (): THREE.Group => {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: stoneTex([230, 202, 150], 4250, { mottle: 0.25, courses: 6, joints: 10 }), roughness: 0.9 });
  for (const s of [-1, 1]) { const t = mesh(frustum(0.78), m); t.scale.set(1.7, 4.4, 0.7); t.position.set(s * 2.05, 0, 0); g.add(t);
    const cor = mesh(rbox(2.8, 0.22, 1.2, 0.05), m); cor.position.set(s * 2.05, 4.48, 0); g.add(cor);
    for (const [c, y] of [["#2f7fb8", 2.9], ["#c43c2c", 2.62], ["#e8b23a", 2.34]] as [string, number][]) { const b = mesh(rbox(2.3, 0.08, 0.02, 0.01), satin(c, 0.7)); b.position.set(s * 2.0, y, 0.61); g.add(b); }
    for (const dx of [-0.55, 0.55]) { const pole = mesh(cyl(0.05, 0.06, 6.6, 8), satin("#7a5232", 0.8)); pole.position.set(s * 2.05 + dx, 3.3, 0.78); g.add(pole);
      const flag = mesh(new THREE.PlaneGeometry(0.5, 0.25, 8, 2), satin(dx < 0 ? "#c43c2c" : "#2f7fb8", 0.7)); (flag.material as THREE.Material).side = THREE.DoubleSide; flag.position.set(s * 2.05 + dx + 0.26, 6.3, 0.78); flag.name = "flag"; g.add(flag); } }
  const gate = mesh(rbox(1.2, 3.0, 0.9, 0.04), m); gate.position.set(0, 1.5, 0); g.add(gate);
  const door = mesh(rbox(0.62, 2.1, 0.1, 0.02), satin("#3a2414", 0.8)); door.position.set(0, 1.05, 0.42); g.add(door);
  const lintel = mesh(rbox(1.5, 0.26, 1.0, 0.04), m); lintel.position.set(0, 3.1, 0); g.add(lintel);
  shadowAll(g); return g;
};
export type Ruin = { root: THREE.Group; gaps: THREE.Mesh[]; gapAt: THREE.Vector3[]; set: (k: number) => void };
const buildRuin = (): Ruin => {
  const root = new THREE.Group(), r = rand(4260), b = 0.42, LAY = 7, tex = stoneTex([206, 182, 140], 4261, { mottle: 0.45, dark: 0.02 });
  const cells: THREE.Vector3[] = [];
  for (let i = 0; i < LAY; i++) { const n = LAY - i, off = -(n - 1) * b / 2; for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) if (a === 0 || c === 0 || a === n - 1 || c === n - 1 || i === LAY - 1) cells.push(V(off + a * b, i * b + b / 2, off + c * b)); }
  // the gaps: blocks missing from the front face (lower and middle courses)
  const front = cells.filter((p) => p.z > 0 && Math.abs(p.z - Math.max(...cells.filter((q) => Math.abs(q.y - p.y) < 1e-3).map((q) => q.z))) < 1e-3 && p.y < 4 * b && p.y > b);
  const pick: THREE.Vector3[] = []; const rr = rand(4262); while (pick.length < 5) { const p = front[Math.floor(rr() * front.length)]; if (!pick.includes(p)) pick.push(p); }
  const keep = cells.filter((p) => !pick.includes(p) && !(p.y > 5.5 * b && r() < 0.5));
  const im = new THREE.InstancedMesh(rbox(b * 0.97, b * 0.95, b * 0.97, 0.05), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), keep.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  keep.forEach((p, i) => { q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.06, (r() - 0.5) * 0.08, (r() - 0.5) * 0.06)); const s = 0.92 + r() * 0.08; m4.compose(p.clone().add(V((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.03)), q, V(s, s, s)); im.setMatrixAt(i, m4); c.setRGB(0.78 + r() * 0.14, 0.74 + r() * 0.12, 0.66 + r() * 0.1); im.setColorAt(i, c); });
  root.add(im);
  const rub = new THREE.MeshStandardMaterial({ map: tex, roughness: 1 });
  for (let i = 0; i < 14; i++) { const s = 0.08 + r() * 0.16, m = mesh(new THREE.IcosahedronGeometry(s, 0), rub); const a = r() * TAU; m.position.set(Math.cos(a) * (1.7 + r() * 0.6), s * 0.5, Math.sin(a) * (1.7 + r() * 0.6)); m.rotation.set(r() * 3, r() * 3, r() * 3); root.add(m); }
  const fresh = new THREE.MeshStandardMaterial({ map: tex, color: "#fff4dc", roughness: 0.85 });
  const gaps = pick.map(() => { const m = mesh(rbox(b * 0.95, b * 0.93, b * 0.95, 0.04), fresh); root.add(m); return m; });
  const set = (k: number) => gaps.forEach((m, i) => { const t = clamp01(k * 5 - i), e = 1 - (1 - t) ** 3; m.position.copy(pick[i]).add(V(0, 0, (1 - e) * 1.1)); m.position.y += Math.sin(e * Math.PI) * 0.06; m.visible = t > 0.001; });
  shadowAll(root); im.castShadow = true; im.receiveShadow = true;
  return { root, gaps, gapAt: pick, set };
};

// ---------------------------------------------------------------- THE TRAYS of objects
export type Trays = { root: THREE.Group; vessels: THREE.Group; amulets: THREE.Group; tur: THREE.Object3D; car: THREE.Object3D; fai: THREE.Object3D; alab: THREE.Object3D };
const buildTrays = (): Trays => {
  const root = new THREE.Group(), trayM = satin("#d9dde2", 0.5), foam = satin("#f1f3f5", 0.9);
  const tray = (x: number, z: number) => { const t = mesh(rbox(1.5, 0.06, 0.95, 0.02), trayM); t.position.set(x, 0.03, z); root.add(t); const f = mesh(rbox(1.4, 0.03, 0.85, 0.01), foam); f.position.set(x, 0.07, z); root.add(f); };
  tray(-0.8, 0); tray(0.8, 0);
  const ala = new THREE.MeshPhysicalMaterial({ map: alabasterTex(4270), roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.15, sheen: 0.6, sheenColor: new THREE.Color("#fff6e8"), emissive: "#3a2e1e", emissiveIntensity: 0.25 });
  const lathe = (pts: [number, number][], x: number, z: number, s = 1) => { const m = mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a * s, b * s)), 40), ala); m.position.set(x, 0.085, z); vessels.add(m); return m; };
  const vessels = new THREE.Group(); root.add(vessels);
  lathe([[0, 0], [0.09, 0], [0.13, 0.05], [0.16, 0.16], [0.15, 0.27], [0.1, 0.33], [0.075, 0.36], [0.095, 0.38], [0.095, 0.41], [0, 0.41]], -1.18, -0.12);
  lathe([[0, 0], [0.06, 0], [0.16, 0.04], [0.22, 0.1], [0.23, 0.13], [0.2, 0.13], [0.14, 0.08], [0, 0.07]], -0.75, 0.2);
  lathe([[0, 0], [0.07, 0], [0.1, 0.1], [0.115, 0.3], [0.085, 0.46], [0.055, 0.51], [0.075, 0.54], [0.075, 0.56], [0, 0.56]], -0.38, -0.18);
  const amulets = new THREE.Group(); root.add(amulets);
  const tq = new THREE.MeshPhysicalMaterial({ color: "#3cc7b4", roughness: 0.35, clearcoat: 0.6 }), cn = new THREE.MeshPhysicalMaterial({ color: "#d2461f", roughness: 0.12, clearcoat: 1, sheen: 0.4, sheenColor: new THREE.Color("#ff9a6a") }), fy = new THREE.MeshPhysicalMaterial({ color: "#2a86d8", roughness: 0.15, clearcoat: 1 });
  const tur = new THREE.Group(), car = new THREE.Group(), fai = new THREE.Group(); amulets.add(tur, car, fai);
  for (const [x, z, s] of [[0.42, -0.2, 1], [0.66, -0.26, 0.8]] as [number, number, number][]) { const sc = new THREE.Group(); sc.position.set(x, 0.1, z); sc.scale.setScalar(s); tur.add(sc);
    const body = mesh(sphere(0.08, 24, 16), tq); body.scale.set(1, 0.42, 1.35); sc.add(body); const hd = mesh(sphere(0.045, 16, 12), tq); hd.scale.set(1.2, 0.5, 0.8); hd.position.set(0, 0, 0.12); sc.add(hd);
    const line = mesh(rbox(0.006, 0.01, 0.2, 0.002), satin("#22806f", 0.6)); line.position.set(0, 0.034, -0.01); sc.add(line); }
  for (const [x, z, s] of [[1.0, 0.18, 1], [1.24, 0.12, 0.85]] as [number, number, number][]) { const h = new THREE.Group(); h.position.set(x, 0.12, z); h.scale.setScalar(s); car.add(h);
    const b = mesh(sphere(0.07, 24, 16), cn); b.scale.set(1, 1.15, 0.6); h.add(b); const t = mesh(new THREE.ConeGeometry(0.06, 0.07, 20), cn); t.rotation.x = Math.PI; t.scale.z = 0.6; t.position.y = -0.085; h.add(t); h.rotation.x = -Math.PI / 2 + 0.25; }
  { const N = 16; for (let i = 0; i < N; i++) { const a = (i / N) * TAU, bd = mesh(sphere(0.03, 14, 10), fy); bd.position.set(0.55 + Math.cos(a) * 0.17, 0.1, 0.22 + Math.sin(a) * 0.11); fai.add(bd); }
    const disc = mesh(cyl(0.06, 0.06, 0.03, 24), tq); disc.position.set(1.3, 0.1, -0.22); tur.add(disc); }
  shadowAll(root);
  return { root, vessels, amulets, tur, car, fai, alab: vessels.children[0] };
};

// ---------------------------------------------------------------- THE MAP (an abstract, simplified outline of Egypt)
const EGYPT: [number, number][] = [[25, 31.6], [27.2, 31.35], [29, 30.85], [29.9, 31.2], [30.4, 31.5], [31, 31.6], [31.9, 31.5], [32.3, 31.3], [33.2, 31.1], [34.22, 31.3], [34.9, 29.5], [34.25, 27.73], [33.6, 28.3], [32.55, 29.95],
  [32.7, 28.8], [33.5, 27.4], [34, 26.5], [35, 24.8], [35.6, 23.9], [36.9, 22], [25, 22]];
const NILE: [number, number][] = [[31.4, 22], [32.3, 22.9], [32.9, 24.1], [32.9, 25.0], [32.64, 25.7], [32.72, 26.15], [32.3, 26.55], [31.7, 26.95], [31.18, 27.18], [30.8, 28.1], [30.9, 29.1], [31.22, 30.05]];
export const MAPK = 0.15, mapXY = (lon: number, lat: number) => V((lon - 30.9) * MAPK, (lat - 26.8) * MAPK, 0);
export const SAQQARA: [number, number] = [31.22, 29.87];
export type EgyptMap = { root: THREE.Group; land: THREE.Mesh; nile: THREE.Mesh; pin: THREE.Group; glow: THREE.Mesh };
const buildMap = (): EgyptMap => {
  const root = new THREE.Group(), s = new THREE.Shape(); EGYPT.forEach(([lo, la], i) => { const p = mapXY(lo, la); if (i) s.lineTo(p.x, p.y); else s.moveTo(p.x, p.y); }); s.closePath();
  const land = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), new THREE.MeshPhysicalMaterial({ color: "#e8b866", roughness: 0.45, clearcoat: 0.8, emissive: "#6a4214", emissiveIntensity: 0.35 }));
  root.add(land);
  const nm = new THREE.MeshPhysicalMaterial({ color: "#3fb6ff", roughness: 0.2, clearcoat: 1, emissive: "#1a6ad0", emissiveIntensity: 0.9 });
  const nile = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(NILE.map(([a, b]) => mapXY(a, b).add(V(0, 0, 0.075)))), 80, 0.016, 8), nm); root.add(nile);
  for (const end of [[30.35, 31.45], [31.8, 31.45]]) { const c = new THREE.CatmullRomCurve3([mapXY(31.22, 30.05), mapXY((31.22 + end[0]) / 2, 30.75), mapXY(end[0], end[1])].map((p) => p.add(V(0, 0, 0.075)))); root.add(mesh(new THREE.TubeGeometry(c, 20, 0.011, 8), nm)); }
  const lake = mesh(new THREE.CircleGeometry(0.06, 24), nm); lake.scale.set(0.6, 1.6, 1); const lp = mapXY(32.0, 22.9); lake.position.set(lp.x, lp.y, 0.072); lake.rotation.z = 0.7; root.add(lake);
  const pin = new THREE.Group(); const pp = mapXY(...SAQQARA); pin.position.set(pp.x, pp.y, 0.07); root.add(pin);
  const head = mesh(sphere(0.045, 20, 14), glossy("#ffd34a", 0.25)); head.position.z = 0.16; pin.add(head);
  const stem = mesh(new THREE.ConeGeometry(0.03, 0.14, 16), glossy("#ffd34a", 0.25)); stem.rotation.x = -Math.PI / 2; stem.position.z = 0.07; pin.add(stem);
  const glow = mesh(new THREE.CircleGeometry(0.16, 40), holo("#ffd36a", 0.0)); glow.position.set(pp.x, pp.y, 0.08); root.add(glow);
  shadowAll(root);
  return { root, land, nile, pin, glow };
};

// ---------------------------------------------------------------- THE GALLERY and lab props
export type Gallery = { root: THREE.Group; plinths: THREE.Group[]; cones: THREE.Mesh[]; window: THREE.Group };
const buildGallery = (): Gallery => {
  const root = new THREE.Group();
  const fl = mesh(new THREE.PlaneGeometry(30, 16), new THREE.MeshPhysicalMaterial({ map: stoneTex([92, 70, 56], 4280, { mottle: 0.2, courses: 8, joints: 8 }), roughness: 0.22, clearcoat: 0.8 }));
  (fl.material as THREE.MeshPhysicalMaterial).map!.repeat.set(4, 2); fl.rotation.x = -Math.PI / 2; fl.position.z = 2; root.add(fl);
  const wm = satin("#7a5238", 0.8), s = new THREE.Shape(); s.moveTo(-15, -1); s.lineTo(15, -1); s.lineTo(15, 10); s.lineTo(-15, 10); s.closePath();
  const h = new THREE.Path(); h.moveTo(-4.2, 0.6); h.lineTo(4.2, 0.6); h.lineTo(4.2, 5.6); h.lineTo(-4.2, 5.6); h.closePath(); s.holes.push(h);
  const wall = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }), wm); wall.position.z = -5.3; root.add(wall);
  const window = new THREE.Group(); root.add(window);
  const gold = metal("#d8a64a", 0.3);
  for (const [w, hh, x, y] of [[8.6, 0.16, 0, 5.62], [8.6, 0.16, 0, 0.58], [0.16, 5.2, -4.22, 3.1], [0.16, 5.2, 4.22, 3.1], [0.08, 5.0, -1.4, 3.1], [0.08, 5.0, 1.4, 3.1]] as [number, number, number, number][]) { const b = mesh(rbox(w, hh, 0.12, 0.03), gold); b.position.set(x, y, -4.95); window.add(b); }
  for (const x of [-6.5, 6.5]) { const p = mesh(rbox(0.7, 6, 0.4, 0.05), satin("#8e6444", 0.75)); p.position.set(x, 3, -4.9); root.add(p); }
  const plinths: THREE.Group[] = [], cones: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(); root.add(g); const p = mesh(rbox(2.6, 0.45, 1.4, 0.06), satin("#2b2230", 0.5)); p.position.y = 0.225; g.add(p);
    const edge = mesh(rbox(2.64, 0.03, 1.44, 0.01), emissiveGlow("#ffd36a", 0.8)); edge.position.y = 0.44; g.add(edge); plinths.push(g);
    const cone = mesh(new THREE.ConeGeometry(1.5, 5, 40, 1, true), haloM("#ffe0a8", 0.06)); cone.position.y = 3.1; g.add(cone); cones.push(cone); }
  shadowAll(root); fl.castShadow = false;
  return { root, plinths, cones, window };
};
export type LabKit = { root: THREE.Group; table: THREE.Group; camera: THREE.Group; flash: THREE.Mesh; book: THREE.Group; glass: THREE.Group };
const buildLab = (): LabKit => {
  const root = new THREE.Group(), table = new THREE.Group(); root.add(table);
  const top = mesh(rbox(2.4, 0.08, 1.1, 0.03), satin("#e8e4dc", 0.5)); top.position.y = 0.82; table.add(top);
  for (const [x, z] of [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]]) { const l = mesh(cyl(0.03, 0.03, 0.8, 8), metal("#9aa3ae", 0.3)); l.position.set(x, 0.4, z); table.add(l); }
  const camera = new THREE.Group(); root.add(camera); const lm = metal("#2a2e36", 0.4);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, leg = mesh(cyl(0.012, 0.012, 1.4, 6), lm); leg.position.set(Math.cos(a) * 0.18, 0.68, Math.sin(a) * 0.18); leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); camera.add(leg); }
  const body = mesh(rbox(0.22, 0.15, 0.12, 0.03), glossy("#1c1d22", 0.35)); body.position.y = 1.45; camera.add(body);
  const lens = mesh(cyl(0.05, 0.055, 0.12, 20), glossy("#111114", 0.3)); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.44, 0.11); camera.add(lens);
  const glassL = mesh(new THREE.CircleGeometry(0.04, 20), glossy("#3a6aa8", 0.05)); glassL.position.set(0, 1.44, 0.171); camera.add(glassL);
  const flash = mesh(rbox(0.1, 0.06, 0.06, 0.01), emissiveGlow("#ffffff", 0.0)); flash.position.set(0, 1.56, 0.02); camera.add(flash);
  const book = new THREE.Group(); root.add(book);
  for (const s of [-1, 1]) { const pg = mesh(rbox(0.26, 0.012, 0.34, 0.004), satin("#fbf7ee", 0.7)); pg.position.set(s * 0.135, 0, 0); pg.rotation.z = -s * 0.06; book.add(pg);
    for (let i = 0; i < 6; i++) { const ln = mesh(new THREE.PlaneGeometry(0.18, 0.006), new THREE.MeshBasicMaterial({ color: "#9aa8c0" })); ln.rotation.x = -Math.PI / 2; ln.position.set(s * 0.135, 0.008 + 0.0, -0.11 + i * 0.045); book.add(ln); } }
  const pencil = mesh(cyl(0.008, 0.008, 0.22, 6), satin("#ffcf3a", 0.5)); pencil.rotation.z = Math.PI / 2; pencil.rotation.y = 0.5; pencil.position.set(0.1, 0.02, 0.1); book.add(pencil);
  const glass = new THREE.Group(); root.add(glass);
  const ring = mesh(new THREE.TorusGeometry(0.11, 0.016, 10, 36), metal("#d8a64a", 0.25)); glass.add(ring);
  const lensG = mesh(new THREE.CircleGeometry(0.11, 36), new THREE.MeshPhysicalMaterial({ color: "#cfefff", roughness: 0.02, transparent: true, opacity: 0.25, clearcoat: 1, depthWrite: false })); glass.add(lensG);
  const handle = mesh(cyl(0.018, 0.022, 0.16, 10), satin("#5a3a22", 0.6)); handle.position.y = -0.19; glass.add(handle);
  shadowAll(root);
  return { root, table, camera, flash, book, glass };
};

// ---------------------------------------------------------------- THE WORLD
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; stars: THREE.Points; dust: THREE.Points };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; desert: Desert; chamber: Chamber; section: Section; sarcs: Sarc[]; prince: Person; workers: Person[]; sci: Person[]; pylon: THREE.Group; ruin: Ruin; trays: Trays; map: EgyptMap;
  gallery: Gallery; lab: LabKit; obs: Observatory; sunDisc: THREE.Group; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#e8c29a"), 300, 600); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#ffe2b0", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 9, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#7fe7ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffc98a", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#ffe8cc", "#3a2418", 0.8); scene.add(fill);
  const r = rand(4200), dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const desert = buildDesert(); scene.add(desert.root);
  const chamber = buildChamber(); scene.add(chamber.root);
  const section = buildSection(); scene.add(section.root);
  const sarcs = [buildSarc(PINK, 4221, true), buildSarc(PINK.map((v, i) => v * [0.96, 0.98, 1.02][i]), 4222, true), buildSarc(LIME, 4223, false)]; for (const s of sarcs) scene.add(s.root);
  const prince = buildPerson("prince", 4290); scene.add(prince.root);
  const staff = mesh(cyl(0.016, 0.016, 1.7, 8), satin("#6e4a2e", 0.8)); staff.position.y = 0.32; prince.handL.add(staff); const knob = mesh(sphere(0.035, 12, 8), glossy("#e8b23a", 0.3)); knob.position.y = 1.17; prince.handL.add(knob);
  const workers = [buildPerson("artisan", 4291), buildPerson("artisan", 4292)]; for (const p of workers) scene.add(p.root);
  const sci = [buildPerson("scientist", 4293), buildPerson("scientist", 4295)]; for (const p of sci) scene.add(p.root);
  const pylon = buildPylon(); scene.add(pylon);
  const ruin = buildRuin(); scene.add(ruin.root);
  const trays = buildTrays(); scene.add(trays.root);
  const map = buildMap(); scene.add(map.root);
  const gallery = buildGallery(); scene.add(gallery.root);
  const lab = buildLab(); scene.add(lab.root);
  const obs = buildObservatory(galaxyTexture(42, [255, 210, 160])); scene.add(obs.root); obs.display.visible = false; obs.beam.visible = false; obs.projector.visible = false;
  const sunDisc = new THREE.Group(); { const d = mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe0a0").multiplyScalar(1.6), toneMapped: false, fog: false })); sunDisc.add(d);
    const h1 = mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: dot, color: "#ffb070", transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); h1.position.z = -0.1; sunDisc.add(h1); } scene.add(sunDisc);
  const NT = 700, tp = new Float32Array(NT * 3); for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(r()), d = 280; tp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d * 0.9 + 20, Math.sin(b) * Math.sin(a) * d], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(tp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, map: dot, color: "#fff4e0", transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  const ND = 500, dp = new Float32Array(ND * 3); for (let i = 0; i < ND; i++) dp.set([(r() - 0.5) * 6, (r() - 0.5) * 3.2, (r() - 0.5) * 6], i * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.025, sizeAttenuation: true, map: dot, color: "#ffe2b0", transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(dust);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, desert, chamber, section, sarcs, prince, workers, sci, pylon, ruin, trays, map, gallery, lab, obs, sunDisc, props: { sparkles, rings, stars, dust } };
};

export type Name = "pit" | "mike" | "desert" | "chamber" | "section" | "sarc0" | "sarc1" | "sarc2" | "prince" | "workers" | "sci" | "pylon" | "ruin" | "trays" | "map" | "gallery" | "lab" | "camera" | "book" | "glass" | "obs" | "sunDisc" | "stars" | "dust" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Partial<Record<Name, THREE.Object3D>> = { pit: w.desert.pit, mike: w.mike.rig.root, desert: w.desert.root, chamber: w.chamber.root, section: w.section.root, sarc0: w.sarcs[0].root, sarc1: w.sarcs[1].root, sarc2: w.sarcs[2].root,
    prince: w.prince.root, pylon: w.pylon, ruin: w.ruin.root, trays: w.trays.root, map: w.map.root, gallery: w.gallery.root, lab: w.lab.table, camera: w.lab.camera, book: w.lab.book, glass: w.lab.glass, obs: w.obs.root,
    sunDisc: w.sunDisc, stars: P.stars, dust: P.dust, sparkles: P.sparkles };
  for (const [k, o] of Object.entries(objs)) o!.visible = on.has(k);
  w.lab.root.visible = true;
  for (const p of w.workers) p.root.visible = on.has("workers");
  for (const p of w.sci) p.root.visible = on.has("sci");
  for (const m of P.rings) m.visible = on.has("rings");
  for (const l of w.chamber.lights) l.visible = on.has("chamber");
};
