// THE WORLD of "Scientists Made Transparent Wood!": characters and props built once (memo) and posed from the frame
// alone by wood.ts.
//
//   Lab        a bright, fictional university laboratory: a glossy white bench, cream-and-sage tiled walls, shelves of
//              flasks either side of a big window that looks out on a green forest (soft bokeh lights).
//   Veneer     a thin, opaque sheet of balsa wood (pale tan with fine grain streaks).
//   Film       a thin, hazy, translucent cellulose film (milky, never glass-clear); it can bend into an arc. A "view"
//              material shows a patterned card behind it blurred and washed out, as a hazy film would.
//   Card       a patterned coloured card on an easel (shapes only, no text), and its blurred, hazy copy.
//   Cells      a conceptual honeycomb of hollow wood cells (cross-section) with empty spaces; it can fill with water
//              and collapse flat into a dense sheet (the self-densification as it dries; no press is ever drawn).
//   Net        a conceptual molecular network: cellulose chains (white beads), lignin (orange clusters) and
//              hemicellulose (green branched chains) that drift away; small cyan groups mark the chemically modified
//              cellulose. No recipe, no conditions, no reagents.
//   Rays       a small lamp and symbolic light rays: most pass through the film and fan out (scatter), a few do not.
//   Stands     two conceptual tensile stands holding a film strip and an aluminium strip, with pull arrows.
//   Hands      two cartoon gloved hands (blue nitrile, white lab-coat cuffs), after the gallium film.
//   Scope      a generic white lab microscope.
//   Products   a speculative display on glowing plinths: a packaging box, a curved panel, a window panel, each drawn
//              with a hologram outline (hypothetical), and a ghost roll for "making lots of it".
// ALL OF IT IS AN ARTIST'S IMPRESSION: sizes and structures are schematic. Everything is seeded; nothing reads a clock.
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
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
export const holo = (color: THREE.ColorRepresentation, opacity = 0.32) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
export const glowLine = (color: THREE.ColorRepresentation, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
const wire = (g: THREE.BufferGeometry, color = "#1aa6c8", opacity = 0.85) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), wireframe: true, transparent: true, opacity, depthWrite: false, toneMapped: false, fog: false }); return mesh(g, m); };
/** a thin cylinder from a to b */
export const span = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), L > 1e-6 ? d.clone().normalize() : V(0, 1, 0)); m.scale.set(1, Math.max(1e-4, L), 1); };

// ---------------------------------------------------------------- MATERIALS: balsa and the film
export const BALSA = (() => { const W = 256, H = 256, n = noise3(4401), r = rand(4402);
  const streak = Array.from({ length: H }, () => r());
  const a = new THREE.Color("#f0dcb0"), b = new THREE.Color("#d9bb85"), c = new THREE.Color();
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const g = n(x / 60, y / 3.5, 0.3, 3), s = streak[y] > 0.86 ? 0.55 : 0;
    c.copy(a).lerp(b, Math.min(1, Math.max(0, 0.25 + 0.6 * g + s)));
    d.set([c.r * 255, c.g * 255, c.b * 255, 255].map((v) => Math.round(Math.min(255, v))), (y * W + x) * 4); } }); })();
export const balsaMat = () => new THREE.MeshPhysicalMaterial({ map: BALSA, roughness: 0.7, metalness: 0, sheen: 0.3, sheenColor: new THREE.Color("#fff2d8") });
const HAZE = dataTex(128, 128, (d) => { const n = noise3(4403); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = 225 + 30 * n(x / 14, y / 14, 0.7, 3); d.set([v, v * 0.985, v * 0.95, 255].map((q) => Math.round(Math.min(255, q))), (y * 128 + x) * 4); } });
export const filmMat = (opacity = 0.55, color: THREE.ColorRepresentation = "#fffaf0") => new THREE.MeshPhysicalMaterial({ color, map: HAZE, roughness: 0.35, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.25, sheen: 0.5, sheenColor: new THREE.Color("#ffffff") });

// ---------------------------------------------------------------- THE PATTERNED CARD (and its blurred, hazy twin)
const CW = 384, CH = 256;
const paintCard = (d: Uint8Array) => {
  const put = (x: number, y: number, c: [number, number, number]) => d.set([c[0], c[1], c[2], 255], (y * CW + x) * 4);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const u = x / CW, v = y / CH;
    let c: [number, number, number] = [255, 244, 222];
    if (((x >> 4) + (y >> 4)) % 2 === 0 && v < 0.12) c = [255, 214, 120];
    const dr = Math.hypot(u - 0.2, (v - 0.52) * 0.66); if (dr < 0.13) c = dr < 0.06 ? [255, 236, 120] : [235, 64, 80];
    if (u > 0.36 && u < 0.6 && v > 0.25 && v < 0.82) { const tu = (u - 0.36) / 0.24, tv = (v - 0.25) / 0.57; if (Math.abs(tu - 0.5) < 0.5 * tv) c = [255, 190, 40]; }
    const wv = Math.sin(u * 30) * 0.03; if (u > 0.04 && u < 0.96 && Math.abs(v - 0.9 - wv) < 0.035) c = [60, 130, 240];
    const lu = (u - 0.8) / 0.12, lv = (v - 0.5) / 0.28; if (lu * lu + lv * lv < 1) c = Math.abs(lu) < 0.08 ? [220, 255, 200] : [70, 190, 110];
    for (const [px, py] of [[0.66, 0.3], [0.7, 0.62], [0.95, 0.25]]) if (Math.hypot(u - px, (v - py) * 0.66) < 0.03) c = [160, 90, 230];
    put(x, y, c);
  }
};
export const CARD_SHARP = dataTex(CW, CH, paintCard);
export const CARD_HAZY = dataTex(CW, CH, (d) => {
  paintCard(d); const tmp = new Float32Array(CW * CH * 3), R = 9;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const s = [0, 0, 0]; let n = 0; for (let k = -R; k <= R; k++) { const xx = Math.min(CW - 1, Math.max(0, x + k)), i = (y * CW + xx) * 4; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; } tmp.set([s[0] / n, s[1] / n, s[2] / n], (y * CW + x) * 3); }
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const s = [0, 0, 0]; let n = 0; for (let k = -R; k <= R; k++) { const yy = Math.min(CH - 1, Math.max(0, y + k)), i = (yy * CW + x) * 3; s[0] += tmp[i]; s[1] += tmp[i + 1]; s[2] += tmp[i + 2]; n++; } d.set([s[0] / n, s[1] / n, s[2] / n, 255].map(Math.round), (y * CW + x) * 4); }
  }
  for (let i = 0; i < CW * CH; i++) for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.round(d[i * 4 + c] * 0.6 + 250 * 0.4);
});
CARD_SHARP.wrapS = CARD_SHARP.wrapT = CARD_HAZY.wrapS = CARD_HAZY.wrapT = THREE.ClampToEdgeWrapping;
export type Card = { root: THREE.Group; face: THREE.Mesh; w: number; h: number };
export const CARD_W = 1.35, CARD_H = 0.9;
export const buildCard = (): Card => {
  const root = new THREE.Group();
  const back = mesh(rbox(CARD_W + 0.08, CARD_H + 0.08, 0.04, 0.02), glossy("#3a6f8e", 0.4)); back.position.set(0, CARD_H / 2 + 0.06, -0.025); root.add(back);
  const face = mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), new THREE.MeshStandardMaterial({ map: CARD_SHARP, roughness: 0.6 })); face.position.set(0, CARD_H / 2 + 0.06, 0.0); root.add(face);
  for (const x of [-0.5, 0.5]) { const leg = mesh(rbox(0.06, 0.05, 0.4, 0.015), glossy("#2a4e66", 0.4)); leg.position.set(x, 0.025, -0.1); root.add(leg); }
  shadowAll(root); return { root, face, w: CARD_W, h: CARD_H };
};

// ---------------------------------------------------------------- THE FILM (bendable) and the VENEER
export type Film = { root: THREE.Group; sheet: THREE.Mesh; plain: THREE.MeshPhysicalMaterial; view: THREE.MeshStandardMaterial; rim: THREE.Group; bend: (k: number) => void; endAt: (k: number, side: -1 | 1) => { p: THREE.Vector3; a: number }; pointAt: (k: number, x: number) => THREE.Vector3; setView: (cardCenter: THREE.Vector2, filmCenter: THREE.Vector2, fw: number, fh: number) => void };
const BEND = 2.4;
export const buildFilm = (): Film => {
  const root = new THREE.Group(), g = new THREE.PlaneGeometry(1, 1, 48, 1), base = Float32Array.from(g.attributes.position.array as Float32Array);
  const plain = filmMat(0.55), viewTex = CARD_HAZY.clone(); viewTex.needsUpdate = true;
  const view = new THREE.MeshStandardMaterial({ map: viewTex, roughness: 0.35, transparent: true, opacity: 0.96, depthWrite: false, side: THREE.DoubleSide });
  const sheet = mesh(g, plain); sheet.renderOrder = 2; root.add(sheet);
  const rim = new THREE.Group(), rm = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false });
  for (const [w, h, x, y] of [[1, 0.012, 0, 0.5], [1, 0.012, 0, -0.5], [0.012, 1, 0.5, 0], [0.012, 1, -0.5, 0]]) { const b = mesh(new THREE.PlaneGeometry(w, h), rm); b.position.set(x, y, 0.001); b.renderOrder = 3; rim.add(b); }
  root.add(rim);
  const bend = (k: number) => { const th = k * BEND, p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1];
      if (th < 1e-3) p.setXYZ(i, x, y, 0); else { const R = 1 / th, ph = x / R; p.setXYZ(i, R * Math.sin(ph), y, R * (1 - Math.cos(ph))); } }
    p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); rim.visible = th < 1e-3; };
  const endAt = (k: number, side: -1 | 1) => { const th = k * BEND; if (th < 1e-3) return { p: V(0.5 * side, 0, 0), a: 0 }; const R = 1 / th, ph = (0.5 * side) / R; return { p: V(R * Math.sin(ph), 0, R * (1 - Math.cos(ph))), a: ph }; };
  const pointAt = (k: number, x: number) => { const th = k * BEND; if (th < 1e-3) return V(x, 0, 0); const R = 1 / th, ph = x / R; return V(R * Math.sin(ph), 0, R * (1 - Math.cos(ph))); };
  const setView = (cc: THREE.Vector2, fc: THREE.Vector2, fw: number, fh: number) => { viewTex.repeat.set(fw / CARD_W, fh / CARD_H); viewTex.offset.set((fc.x - fw / 2 - (cc.x - CARD_W / 2)) / CARD_W, (fc.y - fh / 2 - (cc.y - CARD_H / 2)) / CARD_H); };
  bend(0);
  return { root, sheet, plain, view, rim, bend, endAt, pointAt, setView };
};
export const buildVeneer = () => { const g = new THREE.Group(); const m = mesh(rbox(1, 1, 0.03, 0.01), balsaMat()); g.add(m); shadowAll(g); return g; };
export const buildHolder = () => { const g = new THREE.Group(); const b = mesh(rbox(0.26, 0.06, 0.1, 0.02), glossy("#2a4e66", 0.35)); b.position.y = 0.03; g.add(b);
  const s = mesh(rbox(0.2, 0.012, 0.02, 0.004), new THREE.MeshBasicMaterial({ color: "#0b1622" })); s.position.y = 0.061; g.add(s); shadowAll(g); return g; };

// ---------------------------------------------------------------- THE CELLS (a conceptual honeycomb cross-section)
export type Cells = { root: THREE.Group; set: (collapse: number, water: number, empty: number) => void; back: THREE.Mesh; R: number };
export const buildCells = (): Cells => {
  const root = new THREE.Group(), r = rand(4410), R = 0.13, WALL = 0.022, COLS = 13, ROWS = 9, DEPTH = 0.5;
  const hex = (rad: number) => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; const x = Math.cos(a) * rad, y = Math.sin(a) * rad; if (i) s.lineTo(x, y); else s.moveTo(x, y); } s.closePath(); return s; };
  const ring = hex(R); const hole = new THREE.Path(); { const s = hex(R - WALL); hole.setFromPoints(s.getPoints().reverse()); } ring.holes.push(hole);
  const wallG = new THREE.ExtrudeGeometry(ring, { depth: DEPTH, bevelEnabled: false }); wallG.translate(0, 0, -DEPTH / 2);
  const cells: { x: number; y: number; s: number }[] = [];
  for (let c = 0; c < COLS; c++) for (let rr = 0; rr < ROWS; rr++) { const x = (c - (COLS - 1) / 2) * 1.5 * R, y = (rr - (ROWS - 1) / 2) * Math.sqrt(3) * R + (c % 2 ? (Math.sqrt(3) / 2) * R : 0); cells.push({ x, y, s: 0.93 + 0.14 * r() }); }
  const walls = new THREE.InstancedMesh(wallG, satin("#dcb983", 0.55), cells.length); walls.castShadow = true; walls.receiveShadow = true; root.add(walls);
  const waterG = cyl(R - WALL - 0.004, R - WALL - 0.004, DEPTH * 0.96, 6); waterG.rotateX(Math.PI / 2);
  const water = new THREE.InstancedMesh(waterG, new THREE.MeshPhysicalMaterial({ color: "#5fb8ff", roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false, clearcoat: 1 }), cells.length); root.add(water);
  const glowG = new THREE.CircleGeometry(R - WALL - 0.01, 6); const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#7fe7ff").multiplyScalar(1.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glow = new THREE.InstancedMesh(glowG, glowM, cells.length); root.add(glow);
  const back = mesh(new THREE.PlaneGeometry(COLS * 1.5 * R + 0.4, ROWS * Math.sqrt(3) * R + 0.4), new THREE.MeshStandardMaterial({ color: "#3a2614", roughness: 0.9 })); back.position.z = -DEPTH / 2 - 0.01; root.add(back);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), wc = new THREE.Color();
  const set = (collapse: number, wat: number, empty: number) => {
    const sy = 1 - 0.84 * collapse;
    cells.forEach((c, i) => {
      m4.compose(V(c.x, c.y * sy, 0), q, V(c.s, c.s * sy, 1)); walls.setMatrixAt(i, m4);
      walls.setColorAt(i, wc.set("#dcb983").lerp(new THREE.Color("#f4ead6"), 0.6 * collapse));
      const ws = Math.max(1e-3, wat); m4.compose(V(c.x, c.y * sy - (1 - ws) * (R - WALL) * c.s * sy * 0.7, 0), q, V(c.s, c.s * sy * ws, 1)); water.setMatrixAt(i, m4);
      m4.compose(V(c.x, c.y * sy, DEPTH / 2 + 0.003), q, V(c.s, c.s * sy, 1)); glow.setMatrixAt(i, m4);
    });
    walls.instanceMatrix.needsUpdate = water.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true; if (walls.instanceColor) walls.instanceColor.needsUpdate = true;
    water.visible = wat > 0.01; glowM.opacity = 0.55 * empty; glow.visible = empty > 0.01;
    back.scale.set(1, Math.max(0.12, sy), 1);
  };
  set(0, 0, 0);
  return { root, set, back, R };
};

// ---------------------------------------------------------------- THE MOLECULAR NETWORK (conceptual)
export type Net = { root: THREE.Group; set: (removed: number, modified: number, f: number) => void; ligAt: THREE.Vector3; hemAt: THREE.Vector3; celAt: THREE.Vector3 };
export const buildNet = (): Net => {
  const root = new THREE.Group(), r = rand(4420);
  const rows = [-0.6, -0.3, 0, 0.3, 0.6], xs = Array.from({ length: 21 }, (_, i) => -1.3 + i * 0.13);
  const beads = new THREE.InstancedMesh(sphere(0.062, 20, 14), glossy("#f2f5fb", 0.25), rows.length * xs.length); root.add(beads);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
  rows.forEach((y, j) => { const z = j % 2 ? 0.08 : -0.08; xs.forEach((x, i) => { m4.compose(V(x, y + 0.02 * Math.sin(i * 1.7 + j), z), q, V(1, 1, 1)); beads.setMatrixAt(n++, m4); });
    const link = mesh(cyl(0.02, 0.02, 2.6, 10), glossy("#cfd8e8", 0.3)); link.rotation.z = Math.PI / 2; link.position.set(0, y, z); root.add(link); });
  const ligM = glossy("#ff9a3c", 0.35); ligM.transparent = true; const hemM = glossy("#5fd06a", 0.35); hemM.transparent = true;
  type Piece = { g: THREE.Group; base: THREE.Vector3; dir: THREE.Vector3; spin: number };
  const pieces: Piece[] = [];
  for (let i = 0; i < 8; i++) { const g = new THREE.Group(), lig = i % 2 === 0, row = Math.floor(i / 2) % 4;
    const base = V(-1.05 + (i / 7) * 2.1 + (r() - 0.5) * 0.12, rows[row] + 0.15, (r() - 0.5) * 0.25);
    if (lig) { for (let k = 0; k < 5; k++) { const b = mesh(sphere(0.055 + r() * 0.035, 18, 12), ligM); b.position.set((r() - 0.5) * 0.18, (r() - 0.5) * 0.1, (r() - 0.5) * 0.14); g.add(b); } }
    else { let p = V(-0.12, 0, 0); for (let k = 0; k < 4; k++) { const b = mesh(sphere(0.045, 16, 12), hemM); b.position.copy(p); g.add(b); p = p.clone().add(V(0.08, k % 2 ? 0.04 : -0.04, 0)); }
      const br = mesh(sphere(0.04, 16, 12), hemM); br.position.set(0.0, 0.08, 0.02); g.add(br); }
    g.position.copy(base); root.add(g);
    pieces.push({ g, base, dir: V((r() - 0.5) * 1.2, 1.0 + r() * 0.6, 0.6 + r() * 0.8).normalize(), spin: (r() - 0.5) * 2 }); }
  const mods = new THREE.InstancedMesh(sphere(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7fe7ff").multiplyScalar(1.5), toneMapped: false }), rows.length * 7); root.add(mods);
  const modPos: THREE.Vector3[] = []; rows.forEach((y, j) => { for (let i = 0; i < 7; i++) modPos.push(V(-1.17 + i * 0.39 + (j % 2) * 0.13, y + 0.09, j % 2 ? 0.08 : -0.08)); });
  const set = (removed: number, modified: number, f: number) => {
    pieces.forEach((p, i) => { const k = removed; p.g.position.copy(p.base).addScaledVector(p.dir, 1.6 * k * k + 0.1 * k); p.g.rotation.set(p.spin * k * 2, p.spin * k * 3 + 0.2 * Math.sin(f / 20 + i), 0); p.g.scale.setScalar(Math.max(1e-3, 1 - 0.5 * k)); p.g.visible = k < 0.98; });
    ligM.opacity = hemM.opacity = 1 - Math.min(1, removed * 1.1);
    modPos.forEach((p, i) => { const s = Math.max(1e-3, Math.min(1, modified * 7 - i * 0.18 + 0.2)); m4.compose(p.clone().add(V(0, 0.01 * Math.sin(f / 4 + i), 0)), q, V(s, s, s)); mods.setMatrixAt(i, m4); });
    mods.instanceMatrix.needsUpdate = true; mods.visible = modified > 0.01;
  };
  set(0, 0, 0);
  return { root, set, ligAt: pieces[2].base.clone(), hemAt: pieces[5].base.clone(), celAt: V(-0.85, -0.3, 0.1) };
};

// ---------------------------------------------------------------- THE LAMP AND THE RAYS (symbolic)
export type Rays = { root: THREE.Group; film: THREE.Group; set: (inK: number, outK: number, f: number) => void };
export const buildRays = (filmMesh: THREE.Group): Rays => {
  const root = new THREE.Group(), r = rand(4430);
  const lamp = new THREE.Group(); lamp.position.set(-1.0, 0, 0); root.add(lamp);
  const base = mesh(cyl(0.16, 0.18, 0.05, 32), glossy("#ffb84a", 0.3)); base.position.y = 0.025; lamp.add(base);
  const stem = mesh(cyl(0.022, 0.022, 0.42, 12), metal("#c8ccd2")); stem.position.y = 0.26; lamp.add(stem);
  const head = mesh(new THREE.ConeGeometry(0.15, 0.24, 32, 1, true), glossy("#ffb84a", 0.3)); (head.material as THREE.Material).side = THREE.DoubleSide; head.rotation.z = Math.PI / 2; head.position.set(0.06, 0.5, 0); lamp.add(head);
  const bulb = mesh(new THREE.CircleGeometry(0.13, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3c8").multiplyScalar(2), toneMapped: false })); bulb.rotation.y = Math.PI / 2; bulb.position.set(0.17, 0.5, 0); lamp.add(bulb);
  const film = new THREE.Group(); film.add(filmMesh); root.add(film);
  type Ray = { a: THREE.Mesh; b: THREE.Mesh; y: number; z: number; dy: number; dz: number; pass: boolean };
  const rays: Ray[] = [];
  for (let i = 0; i < 10; i++) { const y = 0.38 + (i % 5) * 0.06, z = i < 5 ? -0.05 : 0.05, pass = i !== 3 && i !== 7;
    const m = glowLine(pass ? "#fff0b0" : "#ffb36a", 1.4); const a = mesh(cyl(0.007, 0.007, 1, 6), m), b = mesh(cyl(0.006, 0.006, 1, 6), m.clone()); root.add(a, b);
    rays.push({ a, b, y, z, dy: (r() - 0.5) * 0.7, dz: (r() - 0.5) * 0.8, pass }); }
  const set = (inK: number, outK: number, f: number) => {
    const X0 = -0.8, X1 = 0;
    rays.forEach((ry, i) => { const fl = 0.85 + 0.15 * Math.sin(f / 3 + i);
      ry.a.visible = inK > 0.01; span(ry.a, V(X0, ry.y, ry.z), V(X0 + (X1 - X0) * inK, ry.y, ry.z)); (ry.a.material as THREE.MeshBasicMaterial).opacity = 0.8 * fl;
      if (ry.pass) { const L = 1.2 * outK; ry.b.visible = outK > 0.01; span(ry.b, V(0.01, ry.y, ry.z), V(0.01 + L, ry.y + ry.dy * L, ry.z + ry.dz * L)); (ry.b.material as THREE.MeshBasicMaterial).opacity = 0.65 * fl; }
      else { const L = 0.25 * outK; ry.b.visible = outK > 0.01; span(ry.b, V(-0.01, ry.y, ry.z), V(-0.01 - L, ry.y + 0.25 * L, ry.z + 0.6 * L)); (ry.b.material as THREE.MeshBasicMaterial).opacity = 0.45 * fl; } });
  };
  set(0, 0, 0); shadowAll(lamp);
  return { root, film, set };
};

// ---------------------------------------------------------------- THE TENSILE STANDS (conceptual)
export type Stand = { root: THREE.Group; set: (k: number, f: number) => void };
export const buildStand = (sample: "film" | "metal"): Stand => {
  const root = new THREE.Group(), dark = glossy("#2f3a4a", 0.35), white = glossy("#f4f6fa", 0.3);
  const base = mesh(rbox(0.62, 0.1, 0.42, 0.03), dark); base.position.y = 0.05; root.add(base);
  for (const x of [-0.24, 0.24]) { const p = mesh(cyl(0.028, 0.028, 1.45, 16), metal("#c8ccd2", 0.2)); p.position.set(x, 0.8, 0); root.add(p); }
  const cap = mesh(rbox(0.6, 0.06, 0.1, 0.02), dark); cap.position.y = 1.52; root.add(cap);
  const bar = mesh(rbox(0.56, 0.08, 0.14, 0.025), white); root.add(bar);
  const clampB = mesh(rbox(0.14, 0.1, 0.08, 0.02), dark); clampB.position.y = 0.17; root.add(clampB);
  const clampT = mesh(rbox(0.14, 0.1, 0.08, 0.02), dark); root.add(clampT);
  const sm = sample === "film" ? filmMat(0.7) : metal("#cfd4dc", 0.22);
  const strip = mesh(new THREE.BoxGeometry(0.09, 1, 0.006), sm); root.add(strip);
  const arrows: THREE.Group[] = [];
  for (const s of [1, -1]) { const g = new THREE.Group(), m = glowLine("#ffd34a", 1.5); const sh = mesh(cyl(0.016, 0.016, 0.2, 8), m); sh.position.y = 0.1 * s; g.add(sh);
    const hd = mesh(new THREE.ConeGeometry(0.045, 0.09, 16), m); hd.position.y = 0.24 * s; if (s < 0) hd.rotation.z = Math.PI; g.add(hd); root.add(g); arrows.push(g); }
  const set = (k: number, f: number) => { const yT = 1.18 + 0.035 * k; bar.position.y = yT + 0.07; clampT.position.y = yT; strip.position.y = (0.22 + yT - 0.05) / 2; strip.scale.y = yT - 0.05 - 0.22;
    arrows[0].position.set(0, yT + 0.13, 0.12); arrows[1].position.set(0, 0.36, 0.12);
    arrows.forEach((a) => { a.visible = k > 0.01; a.scale.setScalar(Math.max(1e-3, k * (0.9 + 0.1 * Math.sin(f / 3)))); }); };
  set(0, 0); shadowAll(root);
  return { root, set };
};

// ---------------------------------------------------------------- GLOVED HANDS (after the gallium film)
export type Hand = { root: THREE.Group };
export const buildHand = (): Hand => { const root = new THREE.Group(), glove = new THREE.MeshPhysicalMaterial({ color: "#4f8df5", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.3 });
  const palm = mesh(rbox(0.62, 0.16, 0.66, 0.08), glove); root.add(palm);
  for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set(-0.23 + i * 0.155, 0.02, -0.3); f.rotation.x = 0.5; root.add(f);
    const L = [0.24, 0.29, 0.3, 0.26][i], a = mesh(new THREE.CapsuleGeometry(0.068, L, 6, 14), glove); a.rotation.x = Math.PI / 2; a.position.z = -L / 2; f.add(a);
    const tip = new THREE.Group(); tip.position.z = -L; tip.rotation.x = 0.7; f.add(tip); const b = mesh(new THREE.CapsuleGeometry(0.064, L * 0.7, 6, 14), glove); b.rotation.x = Math.PI / 2; b.position.z = -L * 0.35; tip.add(b); }
  const th = new THREE.Group(); th.position.set(0.33, -0.06, 0.05); th.rotation.set(-0.4, -0.7, -0.5); root.add(th); const t1 = mesh(new THREE.CapsuleGeometry(0.075, 0.28, 6, 14), glove); t1.rotation.x = Math.PI / 2; t1.position.z = -0.16; th.add(t1);
  const cuff = mesh(cyl(0.3, 0.3, 0.2, 32), glove); cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.42; cuff.scale.set(1.05, 1, 0.55); root.add(cuff);
  const sleeve = mesh(cyl(0.34, 0.38, 2.4, 32), satin("#f4f6fb", 0.7)); sleeve.rotation.x = Math.PI / 2; sleeve.position.z = 1.7; sleeve.scale.set(1.05, 1, 0.62); root.add(sleeve);
  shadowAll(root); return { root }; };

// ---------------------------------------------------------------- THE MICROSCOPE
export type Scope = { root: THREE.Group; stage: THREE.Vector3; eye: THREE.Vector3 };
export const buildScope = (): Scope => {
  const root = new THREE.Group(), white = glossy("#f4f6fa", 0.28), dark = glossy("#2f3a4a", 0.35), teal = glossy("#18b3a6", 0.3);
  const base = mesh(rbox(0.46, 0.07, 0.56, 0.03), white); base.position.set(0, 0.035, 0); root.add(base);
  const col = mesh(rbox(0.12, 0.72, 0.14, 0.04), white); col.position.set(0, 0.42, -0.2); root.add(col);
  const arm = mesh(rbox(0.12, 0.12, 0.34, 0.04), white); arm.position.set(0, 0.74, -0.06); arm.rotation.x = 0.25; root.add(arm);
  const tube = mesh(cyl(0.05, 0.05, 0.36, 24), white); tube.position.set(0, 0.74, 0.08); tube.rotation.x = -0.5; root.add(tube);
  const eyeP = mesh(cyl(0.035, 0.04, 0.12, 20), dark); eyeP.position.set(0, 0.9, 0.17); eyeP.rotation.x = -0.5; root.add(eyeP);
  const obj = mesh(cyl(0.03, 0.04, 0.12, 20), metal("#c8ccd2")); obj.position.set(0, 0.5, 0.06); root.add(obj);
  const stg = mesh(rbox(0.32, 0.03, 0.26, 0.01), dark); stg.position.set(0, 0.36, 0.06); root.add(stg);
  const knob = mesh(cyl(0.06, 0.06, 0.05, 24), teal); knob.rotation.z = Math.PI / 2; knob.position.set(0.09, 0.4, -0.2); root.add(knob);
  const lightD = mesh(new THREE.CircleGeometry(0.035, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff3c8").multiplyScalar(1.6), toneMapped: false })); lightD.rotation.x = -Math.PI / 2; lightD.position.set(0, 0.0725, 0.06); root.add(lightD);
  shadowAll(root);
  return { root, stage: V(0, 0.38, 0.06), eye: V(0, 0.97, 0.21) };
};

// ---------------------------------------------------------------- TRAYS
export const buildTray = (color = "#f6f7fb") => { const g = new THREE.Group(), white = glossy(color, 0.25);
  const base = mesh(rbox(0.9, 0.04, 0.62, 0.02), white); base.position.y = 0.02; g.add(base);
  for (const [x, z, w, d] of [[0, 0.3, 0.9, 0.04], [0, -0.3, 0.9, 0.04], [0.43, 0, 0.04, 0.62], [-0.43, 0, 0.04, 0.62]]) { const rim = mesh(rbox(w, 0.06, d, 0.015), white); rim.position.set(x, 0.045, z); g.add(rim); }
  shadowAll(g); return g; };

// ---------------------------------------------------------------- THE SPECULATIVE DISPLAY
export type Products = { root: THREE.Group; items: THREE.Group[]; plinths: THREE.Group[]; roll: THREE.Group; sheet: THREE.Mesh };
export const buildProducts = (): Products => {
  const root = new THREE.Group(), items: THREE.Group[] = [], plinths: THREE.Group[] = [];
  const mk = (x: number) => { const p = new THREE.Group(); p.position.x = x; root.add(p); const b = mesh(rbox(0.66, 0.32, 0.6, 0.04), glossy("#26384e", 0.35)); b.position.y = 0.16; p.add(b);
    const e = mesh(rbox(0.68, 0.025, 0.62, 0.01), emissiveGlow("#7fe7ff", 0.9)); e.position.y = 0.32; p.add(e);
    plinths.push(p);
    const it = new THREE.Group(); it.position.y = 0.36; p.add(it); items.push(it); return it; };
  { const it = mk(-0.8); const bx = mesh(rbox(0.38, 0.24, 0.3, 0.04), filmMat(0.75, "#f2dfb8")); bx.position.y = 0.14; it.add(bx); const wb = wire(new THREE.BoxGeometry(0.39, 0.25, 0.31, 2, 2, 2)); wb.position.y = 0.14; it.add(wb);
    const lid = mesh(rbox(0.4, 0.03, 0.32, 0.012), filmMat(0.8, "#f2dfb8")); lid.position.y = 0.27; it.add(lid); }
  { const it = mk(0); const cp = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 40, 1, true, -0.7, 1.4), filmMat(0.75, "#f2dfb8")); cp.position.set(0, 0.28, -0.2); it.add(cp); const wc = wire(new THREE.CylinderGeometry(0.325, 0.325, 0.5, 14, 3, true, -0.7, 1.4)); wc.position.copy(cp.position); it.add(wc); }
  { const it = mk(0.8); const fm = glossy("#f4f6fa", 0.3);
    for (const [w, h, x, y] of [[0.44, 0.03, 0, 0.54], [0.44, 0.03, 0, 0.03], [0.03, 0.54, -0.205, 0.285], [0.03, 0.54, 0.205, 0.285], [0.02, 0.5, 0, 0.285]] as [number, number, number, number][]) { const b = mesh(rbox(w, h, 0.04, 0.01), fm); b.position.set(x, y, 0); it.add(b); }
    const pane = mesh(new THREE.PlaneGeometry(0.39, 0.49), filmMat(0.7, "#f2dfb8")); pane.position.set(0, 0.285, 0); it.add(pane); const wp = wire(new THREE.PlaneGeometry(0.4, 0.5, 3, 3)); wp.position.set(0, 0.285, 0.01); it.add(wp); }
  const roll = new THREE.Group(); root.add(roll);
  { const c = wire(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 24, 4, false), "#d98a00", 0.9); c.rotation.z = Math.PI / 2; c.position.y = 0.3; roll.add(c);
    const core = mesh(cyl(0.06, 0.06, 1.7, 16), new THREE.MeshBasicMaterial({ color: "#d98a00", transparent: true, opacity: 0.6, depthWrite: false })); core.rotation.z = Math.PI / 2; core.position.y = 0.3; roll.add(core); }
  const sheet = mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ color: "#f0b030", transparent: true, opacity: 0.22, depthWrite: false })); sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, 0.005, 0.9); roll.add(sheet);
  shadowAll(root);
  return { root, items, plinths, roll, sheet };
};

// ---------------------------------------------------------------- THE LAB (with a window onto a forest)
const TILES = dataTex(256, 256, (d) => { const a = new THREE.Color("#f3efe2"), b = new THREE.Color("#dfe8d8"), c = new THREE.Color(), r = rand(4440);
  const shade = Array.from({ length: 64 }, () => r());
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const tx = Math.floor(x / 32), ty = Math.floor(y / 32), grout = x % 32 < 2 || y % 32 < 2;
    c.copy(a).lerp(b, 0.2 + 0.6 * shade[(ty * 8 + tx) % 64]); if (grout) c.set("#c8d6c4"); d.set([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255], (y * 256 + x) * 4); } });
export const WIN = { x0: -3, x1: 3, y0: 0.7, y1: 3.6, z: -4 };
export type Lab = { root: THREE.Group; forest: THREE.Group };
export const buildLab = (): Lab => {
  const root = new THREE.Group(), r = rand(4441);
  const bench = mesh(rbox(14, 0.3, 7, 0.06), glossy("#f5f6f9", 0.22)); bench.position.set(0, -0.15, -0.5); bench.receiveShadow = true; root.add(bench);
  const edge = mesh(new THREE.BoxGeometry(14, 0.06, 0.02), glossy("#3fa86a", 0.3)); edge.position.set(0, -0.06, 3.01); root.add(edge);
  const wallMat = (rx: number, ry: number) => { const t = TILES.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }); };
  const Y0 = -0.4, Y1 = 7.6, X0 = -8, X1 = 8;
  for (const [x0, x1, y0, y1] of [[X0, WIN.x0, Y0, Y1], [WIN.x1, X1, Y0, Y1], [WIN.x0, WIN.x1, Y0, WIN.y0], [WIN.x0, WIN.x1, WIN.y1, Y1]]) {
    const w = x1 - x0, h = y1 - y0, p = mesh(new THREE.PlaneGeometry(w, h), wallMat(w / 2.6, h / 2.6)); p.position.set((x0 + x1) / 2, (y0 + y1) / 2, WIN.z); p.receiveShadow = true; root.add(p); }
  const fm = glossy("#ffffff", 0.3);
  for (const [w, h, x, y] of [[6.3, 0.16, 0, WIN.y1], [6.3, 0.16, 0, WIN.y0], [0.16, 3.06, WIN.x0, (WIN.y0 + WIN.y1) / 2], [0.16, 3.06, WIN.x1, (WIN.y0 + WIN.y1) / 2], [0.08, 2.9, -1, (WIN.y0 + WIN.y1) / 2], [0.08, 2.9, 1, (WIN.y0 + WIN.y1) / 2], [6.0, 0.06, 0, 2.6]] as [number, number, number, number][]) {
    const b = mesh(rbox(w, h, 0.14, 0.03), fm); b.position.set(x, y, WIN.z + 0.02); root.add(b); }
  const sill = mesh(rbox(6.4, 0.08, 0.36, 0.03), fm); sill.position.set(0, WIN.y0 - 0.02, WIN.z + 0.18); root.add(sill);
  for (const [x, c] of [[-2.3, "#3fa86a"], [2.4, "#5fb86a"]] as [number, string][]) { const pot = mesh(cyl(0.13, 0.1, 0.22, 20), glossy("#ff8a5a", 0.4)); pot.position.set(x, WIN.y0 + 0.13, WIN.z + 0.2); root.add(pot);
    for (let i = 0; i < 6; i++) { const lf = mesh(sphere(0.09, 14, 10), glossy(c, 0.5)); lf.scale.set(0.6, 1.4, 0.4); lf.position.set(x + Math.cos(i) * 0.08, WIN.y0 + 0.33 + 0.05 * (i % 3), WIN.z + 0.2 + Math.sin(i) * 0.08); lf.rotation.z = Math.cos(i) * 0.5; root.add(lf); } }
  const flaskCols = ["#ff5d8f", "#ffd23f", "#5fd0ff", "#9d7bff", "#7dff9a", "#ff9a4a"];
  const glass = new THREE.MeshPhysicalMaterial({ color: "#e6fbff", roughness: 0.04, transparent: true, opacity: 0.3, clearcoat: 1, depthWrite: false });
  for (const [y, x0, x1] of [[1.3, -7.5, -3.4], [2.5, -7.5, -3.4], [1.3, 3.4, 7.5], [2.5, 3.4, 7.5]]) { const sh = mesh(rbox(x1 - x0, 0.08, 0.5, 0.02), glossy("#f6f7fb", 0.3)); sh.position.set((x0 + x1) / 2, y, -3.72); root.add(sh);
    for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.45 + r() * 0.35) { const col = flaskCols[Math.floor(r() * flaskCols.length)], g = new THREE.Group(); g.position.set(x, y + 0.04, -3.7 + (r() - 0.5) * 0.15); root.add(g);
      const liqM = new THREE.MeshPhysicalMaterial({ color: col, emissive: new THREE.Color(col), emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.85 });
      if (r() < 0.5) { const b = mesh(sphere(0.16, 24, 16), glass); b.position.y = 0.16; g.add(b); const liq = mesh(new THREE.SphereGeometry(0.15, 24, 16, 0, TAU, Math.PI * 0.45, Math.PI * 0.55), liqM); liq.position.y = 0.16; g.add(liq); const neck = mesh(cyl(0.04, 0.04, 0.18, 16), glass); neck.position.y = 0.38; g.add(neck); }
      else { const t = mesh(cyl(0.08, 0.08, 0.36, 20), glass); t.position.y = 0.18; g.add(t); const liq = mesh(cyl(0.072, 0.072, 0.2, 20), liqM); liq.position.y = 0.1; g.add(liq); } } }
  const bokeh = new THREE.Group(); root.add(bokeh);
  for (let i = 0; i < 12; i++) { const s = r() < 0.5 ? -1 : 1, h = haloCard(flaskCols[i % flaskCols.length], 0.6 + r() * 0.8, 0.14 + r() * 0.1); h.position.set(s * (3.6 + r() * 3.6), 0.9 + r() * 2.6, -3.5); bokeh.add(h); }
  // outside: a green forest under a bright sky
  const forest = new THREE.Group(); root.add(forest);
  const ground = mesh(new THREE.PlaneGeometry(200, 120), new THREE.MeshStandardMaterial({ color: "#5c9a4a", roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -2.2, -60); forest.add(ground);
  const NT = 260, crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), NT);
  const trunks = new THREE.InstancedMesh(cyl(0.12, 0.18, 1, 8), new THREE.MeshStandardMaterial({ color: "#6b4a30", roughness: 0.9 }), NT);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), sky = new THREE.Color("#cfe8f4");
  for (let i = 0; i < NT; i++) { const z = -9 - r() * 55, x = (r() - 0.5) * (14 + (-z) * 1.4), s = 1.2 + r() * 1.6, th = 1.6 + r() * 1.6, y = -2.2 + th + s * 0.7;
    m4.compose(V(x, y, z), q, V(s, s * (1.1 + r() * 0.5), s)); crowns.setMatrixAt(i, m4);
    crowns.setColorAt(i, c.set(["#2f8a4a", "#3d9a50", "#25703e", "#4aa858", "#2a7a5a"][i % 5]).multiplyScalar(0.85 + 0.3 * r()).lerp(sky, Math.min(0.55, (-z - 9) / 90)));
    m4.compose(V(x, -2.2 + th / 2, z), q, V(1, th, 1)); trunks.setMatrixAt(i, m4); }
  forest.add(crowns, trunks); crowns.frustumCulled = trunks.frustumCulled = false;
  return { root, forest };
};

// ---------------------------------------------------------------- THE WORLD
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; vapor: THREE.Group };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; lab: Lab; card: Card; films: Film[]; veneers: THREE.Group[]; holders: THREE.Group[]; cells: Cells; net: Net; rays: Rays; stands: Stand[]; hands: Hand[]; scope: Scope; trays: THREE.Group[]; products: Products; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#cfe8f4"), 300, 600); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 5, mapSize: 2048, far: 40 });
  const rimA = new THREE.DirectionalLight("#bff0ff", 1.4); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffd9a8", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#eef8ff", "#5a6a4a", 0.9); scene.add(fill);
  const r = rand(4450), dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const lab = buildLab(); scene.add(lab.root);
  const card = buildCard(); scene.add(card.root);
  const films = [buildFilm(), buildFilm(), buildFilm(), buildFilm(), buildFilm()]; films.forEach((f) => scene.add(f.root));
  const veneers = [buildVeneer(), buildVeneer(), buildVeneer(), buildVeneer()]; veneers.forEach((v) => scene.add(v));
  const holders = [buildHolder(), buildHolder()]; holders.forEach((h) => scene.add(h));
  const cells = buildCells(); scene.add(cells.root);
  const net = buildNet(); scene.add(net.root);
  const rayFilm = buildFilm(); const rays = buildRays(rayFilm.root); scene.add(rays.root); films.push(rayFilm);
  const stands = [buildStand("film"), buildStand("metal")]; stands.forEach((s) => scene.add(s.root));
  const hands = [buildHand(), buildHand()]; hands.forEach((h) => scene.add(h.root));
  const scope = buildScope(); scene.add(scope.root);
  const trays = [buildTray(), buildTray("#2a4e66")]; trays.forEach((t) => scene.add(t));
  const products = buildProducts(); scene.add(products.root);
  const vapor = new THREE.Group(); scene.add(vapor);
  for (let i = 0; i < 26; i++) { const m = mesh(new THREE.PlaneGeometry(0.35, 0.35), new THREE.MeshBasicMaterial({ map: dot, color: "#eaf6ff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); m.userData.bill = true; m.userData.seed = [r(), r(), r()]; vapor.add(m); }
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), holo("#ffd36a", 0)); scene.add(m); rings.push(m); }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, lab, card, films, veneers, holders, cells, net, rays, stands, hands, scope, trays, products, props: { sparkles, rings, vapor } };
};

export type Name = "mike" | "lab" | "card" | "film0" | "film1" | "film2" | "film3" | "film4" | "ven0" | "ven1" | "ven2" | "ven3" | "hold0" | "hold1" | "cells" | "net" | "rays" | "stand0" | "stand1" | "hand0" | "hand1" | "scope" | "tray0" | "tray1" | "products" | "vapor" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Exclude<Name, "rings">, THREE.Object3D> = { mike: w.mike.rig.root, lab: w.lab.root, card: w.card.root, film0: w.films[0].root, film1: w.films[1].root, film2: w.films[2].root, film3: w.films[3].root, film4: w.films[4].root,
    ven0: w.veneers[0], ven1: w.veneers[1], ven2: w.veneers[2], ven3: w.veneers[3], hold0: w.holders[0], hold1: w.holders[1], cells: w.cells.root, net: w.net.root, rays: w.rays.root,
    stand0: w.stands[0].root, stand1: w.stands[1].root, hand0: w.hands[0].root, hand1: w.hands[1].root, scope: w.scope.root, tray0: w.trays[0], tray1: w.trays[1], products: w.products.root, vapor: P.vapor, sparkles: P.sparkles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const m of P.rings) m.visible = on.has("rings");
};
