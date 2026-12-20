// THE WORLD of "The Worm That Deletes 61% of Its Own DNA!": built once (memo) and posed from the frame alone by worm.ts.
//
//   Worm        Auanema rhodense, stylised: a slender, smooth, UNSEGMENTED translucent roundworm (no legs, no rings),
//               a rounded head with a pharynx bulb, a golden gut seen through the body and a tapering tail; it crawls
//               with a gentle side-to-side wave on a moist bacterial lawn.
//   Lab         a deep navy microscopy lab: a bench with glassware, a small microscope on a low table, shelves, a
//               sequencing screen and hologram projectors on the floor.
//   Helix       a conceptual DNA hologram whose segments can drift away (an idea, not an editing demonstration).
//   Book        a luminous instruction book that dissolves into a nucleus with coiled DNA.
//   Egg         a clear ellipsoidal egg whose cells divide 1 -> 2 -> 4 -> 8 -> 16 (an illustration of early cleavage).
//   Ribbon      a teaching diagram: one nucleus, a ribbon of 100 units; 61 can leave into small packages.
//   Embryo      an illustrative cell cluster: every cell holds a short ribbon; two hold the full one.
//   Strand      repeated beads and distinct gene blocks on one strand.
//   Chromosomes seven rods that can become fourteen smaller ones; glowing count icons (no text).
//   Sequencer   a screen of long, colourful read bars, and a question-shaped light.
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
const atP = <O extends THREE.Object3D>(o: O, p: THREE.Vector3) => { o.position.copy(p); return o; };
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
const bill = (m: THREE.Mesh) => { m.userData.bill = true; return m; };
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
  const d = b.clone().sub(a), o = mesh(cyl(r, r, d.length(), 10), m);
  o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o;
};
export const DNA_COL = ["#ff6b8a", "#5fe39a", "#ffd34a", "#5ab4ff"];

// ---------------------------------------------------------------- the nematode
export type Worm = { root: THREE.Group; L: number; set: (f: number, o?: { rate?: number; amp?: number; crawl?: number }) => void };
const buildWorm = (): Worm => {
  const L = 3.2, R = 0.085, root = new THREE.Group();
  // a smooth, tapered profile along x: a blunt rounded head (+x), a long body, a thin pointed tail (-x)
  const prof = (u: number) => { const head = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (u - 0.93) / 0.07), 2))); const tail = Math.pow(Math.min(1, u / 0.3), 0.8); return R * Math.max(0.03, Math.min(head, tail) * (0.92 + 0.08 * Math.sin(Math.PI * u))); };
  const tube = (rad: (u: number) => number, segs = 160) => { const pts: THREE.Vector2[] = []; for (let i = 0; i <= segs; i++) { const u = i / segs; pts.push(new THREE.Vector2(Math.max(0.0005, rad(u)), (u - 0.5) * L)); } const g = new THREE.LatheGeometry(pts, 24); g.rotateZ(-Math.PI / 2); return g; };
  const bodyG = tube(prof), gutG = tube((u) => (u > 0.12 && u < 0.8 ? prof(u) * 0.42 * (0.85 + 0.15 * Math.sin(u * 60)) : 0.0005)), phG = tube((u) => { const c1 = Math.exp(-Math.pow((u - 0.86) / 0.018, 2)), c2 = Math.exp(-Math.pow((u - 0.9) / 0.012, 2)); return u > 0.8 && u < 0.95 ? prof(u) * (0.22 + 0.45 * Math.max(c1, c2 * 0.8)) : 0.0005; });
  const body = mesh(bodyG, new THREE.MeshPhysicalMaterial({ color: "#eef3e4", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false, emissive: new THREE.Color("#3a4a3a"), emissiveIntensity: 0.3, side: THREE.DoubleSide }));
  const rim = mesh(bodyG, fresnel("#e8fff0", 0.55, 2.2));
  const gut = mesh(gutG, glossy("#c8964e", 0.45)); const ph = mesh(phG, glossy("#d8b070", 0.4));
  root.add(gut, ph, body, rim); gut.castShadow = true;
  const geos = [bodyG, gutG, phG].map((g) => ({ g, base: Float32Array.from(g.getAttribute("position").array as Float32Array) }));
  const set = (f: number, o: { rate?: number; amp?: number; crawl?: number } = {}) => {
    const ph0 = f * 0.08 * (o.rate ?? 1), A = 0.17 * (o.amp ?? 1), k = TAU / 1.45;
    for (const { g, base } of geos) { const p = g.getAttribute("position") as THREE.BufferAttribute, a = p.array as Float32Array;
      for (let i = 0; i < p.count; i++) { const x = base[i * 3]; const env = 0.55 + 0.45 * (1 - (x / L + 0.5)); a[i * 3 + 2] = base[i * 3 + 2] + A * env * Math.sin(k * x - ph0); }
      p.needsUpdate = true; g.computeVertexNormals(); }
  };
  set(0);
  return { root, L, set };
};

// ---------------------------------------------------------------- the bacterial lawn (moist, finely grainy)
const buildLawn = () => {
  const n = noise3(9), S = 256;
  const t = dataTex(S, S, (d) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = 0.75 + 0.35 * n(x / 9, y / 9, 1, 3) + 0.15 * n(x / 2.5, y / 2.5, 4, 2); d.set([92 * v, 128 * v, 116 * v, 255], (y * S + x) * 4); } });
  t.repeat.set(3, 3);
  const g = new THREE.CircleGeometry(6, 96); g.rotateX(-Math.PI / 2);
  const lawn = mesh(g, new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.4, sheenColor: new THREE.Color("#bff0d8") }));
  lawn.receiveShadow = true; return lawn;
};

// ---------------------------------------------------------------- the lab
export type Lab = { root: THREE.Group; scope: THREE.Group; eyepiece: THREE.Vector3; screen: THREE.Group; bars: THREE.InstancedMesh; barSeeds: { row: number; x: number; w: number; col: THREE.Color; t: number }[]; question: THREE.Group };
const buildLab = (r: () => number, dot: THREE.Texture): Lab => {
  const root = new THREE.Group();
  const tiles = dataTex(64, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const l = x % 32 < 1 || y % 32 < 1, c = l ? [40, 70, 96] : [22, 40, 60]; d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4); } }); tiles.repeat.set(14, 10);
  const floor = mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshPhysicalMaterial({ map: tiles, roughness: 0.35, clearcoat: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const wall = mesh(new THREE.PlaneGeometry(30, 10), satin("#173252", 0.7)); wall.position.set(0, 5, -3.2); root.add(wall);
  for (const x of [-4.5, 4.5]) { const strip = mesh(rbox(0.06, 3.6, 0.04, 0.02), emissiveGlow("#62d8ff", 0.8)); strip.position.set(x, 2.1, -3.15); root.add(strip); }
  // back bench with glassware
  const bench = new THREE.Group(); bench.position.set(-1.2, 0, -2.6); root.add(bench);
  bench.add(atP(mesh(rbox(4.6, 0.08, 0.8, 0.03), satin("#e8eef2", 0.4)), V(0, 0.9, 0)));
  bench.add(atP(mesh(rbox(4.5, 0.86, 0.75, 0.05), satin("#2a5a78", 0.5)), V(0, 0.43, 0)));
  const liq = ["#5fe39a", "#ff8fb0", "#62d8ff", "#ffd34a", "#c9a0ff"];
  for (let i = 0; i < 7; i++) { const x = -2 + i * 0.62, h = 0.28 + r() * 0.25;
    const fl = mesh(new THREE.CylinderGeometry(0.07, 0.15, h, 24, 1, true), glassMat(0.25)); fl.position.set(x, 0.94 + h / 2, 0.05); bench.add(fl);
    const lq = mesh(cyl(0.08, 0.135, h * 0.45, 24), new THREE.MeshPhysicalMaterial({ color: liq[i % 5], roughness: 0.1, transparent: true, opacity: 0.85, emissive: new THREE.Color(liq[i % 5]), emissiveIntensity: 0.4 })); lq.position.set(x, 0.94 + h * 0.23, 0.05); bench.add(lq); }
  // shelves
  for (const [y, w] of [[2.4, 3.2], [3.1, 2.6]]) { const sh = mesh(rbox(w, 0.06, 0.4, 0.02), satin("#e8eef2", 0.4)); sh.position.set(-1.6, y, -3.0); root.add(sh);
    for (let i = 0; i < 6; i++) { const b = mesh(cyl(0.07, 0.07, 0.22 + r() * 0.2, 16), new THREE.MeshPhysicalMaterial({ color: liq[(i + 2) % 5], roughness: 0.15, transparent: true, opacity: 0.8 })); b.position.set(-1.6 - w / 2 + 0.3 + i * (w - 0.6) / 5, y + 0.15, -3.0); root.add(b); } }
  // a small microscope on a low table (eyepiece at Mike's eye height)
  const table = mesh(rbox(0.8, 0.06, 0.6, 0.03), satin("#e8eef2", 0.4)); table.position.set(0, 0.36, 0); const legs = new THREE.Group();
  for (const [x, z] of [[-0.34, -0.24], [0.34, -0.24], [-0.34, 0.24], [0.34, 0.24]]) { const lg = mesh(cyl(0.025, 0.025, 0.34, 10), metal("#c8d0d8", 0.3)); lg.position.set(x, 0.17, z); legs.add(lg); }
  const scope = new THREE.Group(); root.add(scope); scope.add(table, legs);
  const sc = new THREE.Group(); sc.position.set(0, 0.39, 0); scope.add(sc);
  const white = glossy("#f2f5f7", 0.25), dark = glossy("#22313f", 0.3);
  sc.add(atP(mesh(rbox(0.36, 0.05, 0.3, 0.02), white), V(0, 0.025, 0)));
  const arm = mesh(rbox(0.07, 0.38, 0.1, 0.03), white); arm.position.set(0, 0.22, -0.1); arm.rotation.x = 0.15; sc.add(arm);
  const stage = mesh(rbox(0.24, 0.025, 0.2, 0.01), dark); stage.position.set(0, 0.16, 0.03); sc.add(stage);
  const slide = mesh(rbox(0.16, 0.006, 0.05, 0.002), glassMat(0.5, "#e8f8ff")); slide.position.set(0, 0.176, 0.03); sc.add(slide);
  const lampG = mesh(sphere(0.025, 14, 10), emissiveGlow("#fff3c0", 1.6)); lampG.position.set(0, 0.1, 0.03); sc.add(lampG);
  const head = mesh(rbox(0.12, 0.1, 0.16, 0.03), white); head.position.set(0, 0.41, -0.02); sc.add(head);
  const obj = mesh(cyl(0.025, 0.03, 0.1, 16), metal("#c8d0d8", 0.25)); obj.position.set(0, 0.32, 0.03); sc.add(obj);
  const tube = mesh(cyl(0.03, 0.03, 0.2, 16), dark); tube.position.set(0, 0.5, 0.06); tube.rotation.x = 0.6; sc.add(tube);
  const eye = mesh(cyl(0.036, 0.036, 0.05, 16), dark); eye.position.set(0, 0.585, 0.12); eye.rotation.x = 0.6; sc.add(eye);
  for (const s of [-1, 1]) { const kn = mesh(cyl(0.04, 0.04, 0.03, 16), dark); kn.rotation.z = Math.PI / 2; kn.position.set(s * 0.06, 0.2, -0.1); sc.add(kn); }
  // the sequencing screen with long read bars
  const screen = new THREE.Group(); screen.position.set(0.55, 1.9, -1.6); root.add(screen);
  screen.add(mesh(rbox(2.4, 1.4, 0.08, 0.06), satin("#1d2a40", 0.4)));
  const panel = mesh(new THREE.PlaneGeometry(2.24, 1.24), new THREE.MeshBasicMaterial({ color: "#071426" })); panel.position.z = 0.045; screen.add(panel);
  const stand = mesh(cyl(0.05, 0.06, 1.3, 12), metal("#8aa0b0", 0.3)); stand.position.set(0, -1.3, -0.05); screen.add(stand);
  const NB = 54, bars = new THREE.InstancedMesh(rbox(1, 0.06, 0.02, 0.025), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), NB), barSeeds: Lab["barSeeds"] = [];
  const bc = ["#ff6b8a", "#5fe39a", "#ffd34a", "#5ab4ff", "#c9a0ff", "#ff9a4a"];
  for (let i = 0; i < NB; i++) { const row = i % 14, w = 0.35 + r() * 0.8; barSeeds.push({ row, x: -1.0 + r() * (2.0 - w) + w / 2, w, col: new THREE.Color(bc[Math.floor(r() * 6)]), t: (i / NB) * 0.9 + r() * 0.08 }); }
  screen.add(bars);
  const question = new THREE.Group(); root.add(question);
  const gm = emissiveGlow("#ffd36a", 1.4);
  const hook = mesh(new THREE.TorusGeometry(0.2, 0.045, 12, 48, Math.PI * 1.45), gm); hook.rotation.z = -Math.PI * 0.45; hook.position.y = 0.38; question.add(hook);
  const stem = mesh(cyl(0.045, 0.045, 0.14, 12), gm); stem.position.set(0.0, 0.09, 0); question.add(stem);
  const dotM = mesh(sphere(0.055, 16, 12), gm); dotM.position.y = -0.12; question.add(dotM);
  question.add(bill(mesh(new THREE.PlaneGeometry(1.2, 1.2), glowTex(dot, "#ffd36a", 0.35))));
  shadowAll(root); floor.castShadow = false;
  return { root, scope, eyepiece: V(0, 0.39 + 0.6, 0.15), screen, bars, barSeeds, question };
};

// ---------------------------------------------------------------- hologram projector disc
const projector = (color = "#62d8ff") => { const g = new THREE.Group();
  const d = mesh(cyl(0.5, 0.56, 0.1, 48), glossy("#1a2c4a", 0.3)); d.position.y = 0.05; g.add(d);
  const ring = mesh(new THREE.TorusGeometry(0.5, 0.018, 8, 64), emissiveGlow(color, 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.105; g.add(ring);
  const beam = mesh(new THREE.CylinderGeometry(0.75, 0.48, 1.2, 48, 1, true), haloM(color, 0.05)); beam.position.y = 0.7; g.add(beam);
  shadowAll(g); return g; };

// ---------------------------------------------------------------- the conceptual DNA hologram
export type Helix = { root: THREE.Group; rungs: THREE.Group[]; lost: number[] };
const buildHelix = (): Helix => {
  const root = new THREE.Group(), N = 26, H = 2.5, Rr = 0.42, turns = 2.1;
  root.add(projector());
  const back = emissiveGlow("#bfefff", 1.0), rungs: THREE.Group[] = [];
  const pt = (i: number, s: number) => { const u = i / (N - 1), a = u * TAU * turns + s; return V(Math.cos(a) * Rr, 0.45 + u * H, Math.sin(a) * Rr); };
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(); root.add(g); rungs.push(g);
    const a = pt(i, 0), b = pt(i, Math.PI), mid = a.clone().add(b).multiplyScalar(0.5);
    g.add(atP(mesh(sphere(0.055, 16, 12), back), a), atP(mesh(sphere(0.055, 16, 12), back), b));
    g.add(rod(a, mid, 0.024, emissiveGlow(DNA_COL[i % 4], 1.1)), rod(mid, b, 0.024, emissiveGlow(DNA_COL[(i + 2) % 4], 1.1)));
    if (i < N - 1) { g.add(rod(a, pt(i + 1, 0), 0.02, back), rod(b, pt(i + 1, Math.PI), 0.02, back)); }
  }
  return { root, rungs, lost: [4, 5, 6, 11, 12, 13, 14, 19, 20, 21] };
};

// ---------------------------------------------------------------- the instruction book and the nucleus
export type Book = { root: THREE.Group; cover: THREE.Group; pages: THREE.Mesh; glow: THREE.Mesh; nucleus: THREE.Group; coil: THREE.Mesh; coilCount: number };
const buildBook = (r: () => number, dot: THREE.Texture): Book => {
  const root = new THREE.Group(); root.add(projector("#ffd36a"));
  const book = new THREE.Group(); book.position.set(0, 1.25, 0); book.rotation.x = 0.55; root.add(book);
  const coverM = glossy("#2a7fd0", 0.3), back = mesh(rbox(0.62, 0.05, 0.82, 0.02), coverM); back.position.y = -0.04; book.add(back);
  const pages = mesh(rbox(0.58, 0.07, 0.78, 0.02), new THREE.MeshPhysicalMaterial({ color: "#fff8e0", roughness: 0.6, emissive: new THREE.Color("#ffe8a0"), emissiveIntensity: 0.6 })); pages.position.set(0.0, 0.02, 0); book.add(pages);
  for (let i = 0; i < 5; i++) { const ln = mesh(new THREE.PlaneGeometry(0.4, 0.02), new THREE.MeshBasicMaterial({ color: "#7fb8ff" })); ln.rotation.x = -Math.PI / 2; ln.position.set(0.02, 0.06, -0.25 + i * 0.12); book.add(ln); }
  const cover = new THREE.Group(); cover.position.set(-0.31, 0.06, 0); book.add(cover);
  const cv = mesh(rbox(0.62, 0.05, 0.82, 0.02), coverM); cv.position.x = 0.31; cover.add(cv);
  const emb = mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 32), emissiveGlow("#ffd36a", 1.2)); emb.rotation.x = Math.PI / 2; emb.position.set(0.31, 0.03, 0); cover.add(emb);
  const glow = bill(mesh(new THREE.PlaneGeometry(1.8, 1.8), glowTex(dot, "#ffe08a", 0.4))); glow.position.copy(book.position); root.add(glow);
  // the nucleus with coiled DNA (a random walk, smoothed)
  const nucleus = new THREE.Group(); nucleus.position.set(0, 1.4, 0); root.add(nucleus);
  nucleus.add(mesh(sphere(0.72, 48, 32), fresnel("#7fe7ff", 0.6, 2.4)), mesh(sphere(0.7, 48, 32), haloM("#2ad0ff", 0.05)));
  const pts: THREE.Vector3[] = []; let p = V(0, 0, 0), d = V(1, 0, 0);
  for (let i = 0; i < 90; i++) { d.add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.9)).normalize(); p = p.clone().add(d.clone().multiplyScalar(0.11)); if (p.length() > 0.5) { p.multiplyScalar(0.5 / p.length()); d.negate(); } pts.push(p); }
  const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.022, 8, false);
  const coil = mesh(tg, emissiveGlow("#ff8fb0", 1.1)); nucleus.add(coil);
  const nuc = mesh(sphere(0.12, 24, 16), emissiveGlow("#c9a0ff", 0.9)); nuc.position.set(0.15, -0.1, 0.1); nucleus.add(nuc);
  shadowAll(root);
  return { root, cover, pages, glow, nucleus, coil, coilCount: tg.index!.count };
};

// ---------------------------------------------------------------- the egg and its dividing cells
export type Egg = { root: THREE.Group; shell: THREE.Mesh; cells: THREE.Mesh[]; nuclei: THREE.Mesh[]; levels: THREE.Vector3[][]; frame: THREE.Group };
const RADII = [0.46, 0.37, 0.3, 0.245, 0.2];
const buildEgg = (): Egg => {
  const root = new THREE.Group();
  const frame = new THREE.Group(); root.add(frame);           // the round microscope display it floats in
  frame.add(mesh(new THREE.CircleGeometry(1.35, 96), new THREE.MeshBasicMaterial({ color: "#0b1d30", transparent: true, opacity: 0.85, depthWrite: false })));
  const fr = mesh(new THREE.TorusGeometry(1.36, 0.05, 12, 96), metal("#d8a64a", 0.25)); frame.add(fr);
  frame.position.z = -0.75;
  const shell = mesh(sphere(1, 64, 48), new THREE.MeshPhysicalMaterial({ color: "#e8f6ff", roughness: 0.05, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false })); shell.scale.set(1.12, 0.7, 0.7); root.add(shell);
  const shellRim = mesh(sphere(1.005, 64, 48), fresnel("#dff6ff", 0.7, 2.2)); shellRim.scale.copy(shell.scale); root.add(shellRim);
  // hierarchical cleavage positions: level k has 2^k cells
  const axes = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)], offs = [0.36, 0.22, 0.2, 0.17];
  const levels: THREE.Vector3[][] = [[V(0, 0, 0)]];
  for (let k = 0; k < 4; k++) { const nx: THREE.Vector3[] = []; for (const p of levels[k]) for (const s of [-1, 1]) nx.push(p.clone().add(axes[k].clone().applyAxisAngle(V(0, 0, 1), k * 0.35).multiplyScalar(s * offs[k]))); levels.push(nx); }
  const cm = new THREE.MeshPhysicalMaterial({ color: "#ffe2d0", roughness: 0.25, clearcoat: 1, transparent: true, opacity: 0.78, emissive: new THREE.Color("#5a3020"), emissiveIntensity: 0.25 });
  const cells: THREE.Mesh[] = [], nuclei: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) { const c = mesh(sphere(1, 32, 24), cm); root.add(c); cells.push(c); const n = mesh(sphere(0.32, 16, 12), glossy("#b06a8a", 0.4)); c.add(n); nuclei.push(n); }
  return { root, shell, cells, nuclei, levels, frame };
};
export const eggRadius = (k: number) => RADII[Math.max(0, Math.min(4, k))];

// ---------------------------------------------------------------- the 100-unit ribbon in one nucleus
export type Ribbon = { root: THREE.Group; units: THREE.InstancedMesh; home: THREE.Vector3[]; lost: boolean[]; pkgs: THREE.Group[]; pkgOf: number[]; nucleus: THREE.Mesh };
const buildRibbon = (r: () => number): Ribbon => {
  const root = new THREE.Group();
  const nucleus = mesh(new THREE.CircleGeometry(1.45, 96), new THREE.MeshBasicMaterial({ color: "#0e2a4a", transparent: true, opacity: 0.75, depthWrite: false })); nucleus.scale.set(1, 0.72, 1); root.add(nucleus);
  const edge = mesh(new THREE.TorusGeometry(1.45, 0.025, 10, 128), emissiveGlow("#62d8ff", 1.1)); edge.scale.set(1, 0.72, 1); root.add(edge);
  const COLS = 20, ROWS = 5, home: THREE.Vector3[] = [];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) home.push(V(-1.0 + i * 0.105, 0.34 - j * 0.17, 0.02));
  // 61 of 100 leave: in runs, scattered through the ribbon (repeats sit in blocks)
  const lost = new Array(100).fill(false); let n = 0, guard = 0;
  while (n < 61 && guard++ < 999) { const s = Math.floor(r() * 100), len = 2 + Math.floor(r() * 5); for (let k = s; k < Math.min(100, s + len) && n < 61; k++) if (!lost[k]) { lost[k] = true; n++; } }
  const units = new THREE.InstancedMesh(rbox(0.088, 0.13, 0.05, 0.02), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25 }), 100);
  root.add(units);
  const pkgs: THREE.Group[] = [], pkgOf: number[] = []; let q = 0;
  for (let k = 0; k < 6; k++) { const g = new THREE.Group(); g.position.set(-1.05 + k * 0.42, -0.72, 0.15); root.add(g);
    g.add(mesh(sphere(0.17, 32, 24), glassMat(0.18, "#e8d8ff")), mesh(sphere(0.172, 32, 24), fresnel("#c9a0ff", 0.7, 2.4))); pkgs.push(g); }
  for (let i = 0; i < 100; i++) pkgOf.push(lost[i] ? q++ % 6 : -1);
  return { root, units, home, lost, pkgs, pkgOf, nucleus };
};

// ---------------------------------------------------------------- the illustrative embryo cluster
export type Embryo = { root: THREE.Group; cells: THREE.Mesh[]; bars: THREE.Mesh[]; gold: number[] };
const buildEmbryo = (levels: THREE.Vector3[][]): Embryo => {
  const root = new THREE.Group(), cells: THREE.Mesh[] = [], bars: THREE.Mesh[] = [], gold = [5, 10];
  levels[4].forEach((p, i) => {
    const g = gold.includes(i), m = new THREE.MeshPhysicalMaterial({ color: g ? "#ffe39a" : "#ffe2d0", roughness: 0.25, clearcoat: 1, transparent: true, opacity: g ? 0.6 : 0.5, depthWrite: false, emissive: new THREE.Color(g ? "#ffb02a" : "#3a2018"), emissiveIntensity: g ? 0.8 : 0.2 });
    const c = mesh(sphere(0.26, 32, 24), m); c.position.copy(p).multiplyScalar(1.35); root.add(c); cells.push(c);
    const b = mesh(rbox(g ? 0.36 : 0.14, 0.045, 0.045, 0.02), emissiveGlow(g ? "#ffd36a" : "#62d8ff", 1.3)); b.position.copy(c.position); b.userData.bill = false; root.add(b); bars.push(b);
  });
  return { root, cells, bars, gold };
};

// ---------------------------------------------------------------- repeats and genes on one strand
export type Strand = { root: THREE.Group; items: { m: THREE.Mesh; x: number; rep: boolean; fades: boolean }[] };
const buildStrand = (r: () => number): Strand => {
  const root = new THREE.Group(), items: Strand["items"] = [];
  root.add(atP(mesh(cyl(0.012, 0.012, 9.5, 8).rotateZ(Math.PI / 2), emissiveGlow("#bfefff", 0.8)), V(0.5, 0, 0)));
  const geneCols = ["#5fe39a", "#ffd34a", "#5ab4ff", "#ff9a4a", "#c9a0ff", "#62d8ff"];
  let x = -4.2, run = 0;
  const beadG = sphere(0.055, 16, 12);
  while (x < 5.2) {
    if (run % 2 === 0) { // a repeat run: many identical beads in a two-colour pattern
      const len = 8 + Math.floor(r() * 9), fades = run !== 4; const ca = run % 4 === 0 ? "#ff6b8a" : "#ff8fd0";
      for (let k = 0; k < len; k++) { const m = mesh(beadG, glossy(k % 2 ? ca : "#ffb0c8", 0.25)); m.position.set(x, 0, 0); root.add(m); items.push({ m, x, rep: true, fades }); x += 0.12; }
      x += 0.06;
    } else { // distinct gene blocks
      const nb = 2 + Math.floor(r() * 2);
      for (let k = 0; k < nb; k++) { const w = 0.22 + r() * 0.2, m = mesh(rbox(w, 0.17, 0.17, 0.05), glossy(geneCols[Math.floor(r() * 6)], 0.25)); m.position.set(x + w / 2, 0, 0); root.add(m); items.push({ m, x: x + w / 2, rep: false, fades: run === 5 && k === 0 }); x += w + 0.06; }
      x += 0.04;
    }
    run++;
  }
  shadowAll(root);
  return { root, items };
};

// ---------------------------------------------------------------- seven chromosomes, then fourteen
export type Chromo = { root: THREE.Group; long: THREE.Mesh[]; short: THREE.Mesh[]; icons: THREE.Mesh[]; tray: THREE.Mesh; homesL: THREE.Vector3[]; homesS: THREE.Vector3[] };
const CH_COL = ["#ff6b8a", "#5fe39a", "#ffd34a", "#5ab4ff", "#ff9a4a", "#c9a0ff", "#62d8ff"];
const buildChromo = (): Chromo => {
  const root = new THREE.Group();
  const tray = mesh(rbox(3.0, 0.06, 2.0, 0.05), glossy("#102a44", 0.35)); tray.position.y = 0.03; root.add(tray);
  const em = emissiveGlow("#62d8ff", 0.9); for (const [x, z, sx, sz] of [[0, -1.01, 3.04, 0.03], [0, 1.01, 3.04, 0.03], [-1.51, 0, 0.03, 2.04], [1.51, 0, 0.03, 2.04]]) { const e = mesh(rbox(sx, 0.03, sz, 0.01), em); e.position.set(x, 0.07, z); root.add(e); }
  const long: THREE.Mesh[] = [], short: THREE.Mesh[] = [], homesL: THREE.Vector3[] = [], homesS: THREE.Vector3[] = [];
  const lens = [0.95, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6];
  lens.forEach((len, i) => { const m = mesh(new THREE.CapsuleGeometry(0.07, len, 8, 20), glossy(CH_COL[i], 0.25)); m.rotation.x = Math.PI / 2; const p = V(-1.2 + i * 0.4, 0.15, 0); m.position.copy(p); root.add(m); long.push(m); homesL.push(p);
    for (const s of [0, 1]) { const sm = mesh(new THREE.CapsuleGeometry(0.06, len * 0.26, 8, 20), glossy(CH_COL[i], 0.25)); sm.rotation.x = Math.PI / 2; const ps = V(-1.3 + (i * 2 + s) * 0.2, 0.14, s ? 0.45 : -0.45); root.add(sm); short.push(sm); homesS.push(ps); } });
  const icons: THREE.Mesh[] = []; for (let i = 0; i < 14; i++) { const ic = mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 24), emissiveGlow("#ffd36a", 1.6)); ic.rotation.x = -Math.PI / 2; root.add(ic); icons.push(ic); }
  shadowAll(root);
  return { root, long, short, icons, tray, homesL, homesS };
};

// ---------------------------------------------------------------- the finale's cell diagram
const buildCellDiagram = (r: () => number) => {
  const g = new THREE.Group(); g.add(projector("#62d8ff"));
  const c = new THREE.Group(); c.position.y = 1.3; g.add(c);
  c.add(mesh(sphere(0.62, 48, 32), fresnel("#7fe7ff", 0.6, 2.2)), mesh(sphere(0.25, 32, 24), fresnel("#ff8fb0", 0.9, 2)));
  const pts: THREE.Vector3[] = []; let p = V(0, 0, 0), d = V(1, 0, 0);
  for (let i = 0; i < 40; i++) { d.add(V(r() - 0.5, r() - 0.5, r() - 0.5)).normalize(); p = p.clone().add(d.clone().multiplyScalar(0.05)); if (p.length() > 0.18) { p.multiplyScalar(0.18 / p.length()); d.negate(); } pts.push(p); }
  c.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.012, 6, false), emissiveGlow("#ffd36a", 1.2)));
  return g;
};

// ---------------------------------------------------------------- the world
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; motes: THREE.InstancedMesh };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; worm: Worm; lawn: THREE.Mesh; lab: Lab; helix: Helix; book: Book; egg: Egg; ribbon: Ribbon; embryo: Embryo; strand: Strand; chromo: Chromo; diagram: THREE.Group; wormProj: THREE.Group; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#0b1d30"), 200, 400); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#ffe6c0", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 9, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#62e0ff", 2.0); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#8fd8ff", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfeeff", "#1a2a3a", 0.8); scene.add(fill);
  const r = rand(3535), dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const worm = buildWorm(); scene.add(worm.root);
  const lawn = buildLawn(); scene.add(lawn);
  const lab = buildLab(r, dot); scene.add(lab.root);
  const helix = buildHelix(); scene.add(helix.root);
  const book = buildBook(r, dot); scene.add(book.root);
  const egg = buildEgg(); scene.add(egg.root);
  const ribbon = buildRibbon(r); scene.add(ribbon.root);
  const embryo = buildEmbryo(egg.levels); scene.add(embryo.root);
  const strand = buildStrand(r); scene.add(strand.root);
  const chromo = buildChromo(); scene.add(chromo.root);
  const diagram = buildCellDiagram(r); scene.add(diagram);
  const wormProj = projector("#5fe39a"); scene.add(wormProj);
  { const disc = mesh(new THREE.CircleGeometry(0.95, 64), haloM("#ffe6a0", 0.12)); disc.rotation.x = -Math.PI / 2; disc.position.y = 1.0; wormProj.add(disc); }
  const motes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), 160); scene.add(motes);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, worm, lawn, lab, helix, book, egg, ribbon, embryo, strand, chromo, diagram, wormProj, props: { sparkles, rings, motes } };
};

export type Name = "mike" | "worm" | "lawn" | "lab" | "scope" | "screen" | "question" | "helix" | "book" | "egg" | "ribbon" | "embryo" | "strand" | "chromo" | "diagram" | "wormProj" | "motes" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, worm: w.worm.root, lawn: w.lawn, lab: w.lab.root, scope: w.lab.scope, screen: w.lab.screen, question: w.lab.question, helix: w.helix.root, book: w.book.root, egg: w.egg.root,
    ribbon: w.ribbon.root, embryo: w.embryo.root, strand: w.strand.root, chromo: w.chromo.root, diagram: w.diagram, wormProj: w.wormProj, motes: P.motes, sparkles: P.sparkles, rings: P.rings[0] };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  if (on.has("lab")) { w.lab.scope.visible = on.has("scope"); w.lab.screen.visible = on.has("screen"); }
  for (const m of P.rings) m.visible = on.has("rings");
};
