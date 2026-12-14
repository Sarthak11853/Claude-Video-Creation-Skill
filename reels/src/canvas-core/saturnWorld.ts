// THE SATURN FILM'S WORLD. Characters and props of "Saturn Could Float in Water!", built once (memo) and posed from
// the frame alone by the shots in saturn.ts.
//
//   Lab        a magical space laboratory: a glossy navy floor with a glowing grid, a deep-violet back wall with a
//              huge round window onto the stars, shelves of glowing flasks, a white lab table, soft bokeh.
//   Saturn     a banded, slightly squashed (oblate) gas giant with broad rings: the C ring faint, the bright B ring,
//              the dark Cassini Division, the A ring with the thin Encke Gap. Three looks share one build: REAL
//              (soft and matte, for space), TOY (glossy, a model on the lab table and in the bathtub) and HOLO (a
//              glowing hologram). Rings are drawn in their true proportions to the planet (1.24-2.27 radii).
//   Cutaway    Saturn with a wedge removed: golden hydrogen-and-helium atmosphere, liquid hydrogen, metallic
//              hydrogen, and a dense central core. A SIMPLIFIED illustration: the layer depths are only indicative.
//   Earth      a small blue-green Earth model, drawn to Saturn's scale (Saturn is about 9.4 times wider).
//   Kit        a balance scale (shared with the GPS film), equal-sized glass cubes (many beads, few beads, a golden
//              "Saturn stuff" cube and a water cube), a glass water tank with a wooden ball and a metal ball.
//   Bathtub    an enormous blue claw-foot bathtub with gold feet and a gold tap, turquoise water and foam; a holo
//              twin of it dissolves in for the "imaginary" beat.
//   Pod        a transparent observation bubble Mike floats in out in space.
// ALL OF IT IS ILLUSTRATIVE: the bathtub is a thought experiment (no tub could hold a planet, and real Saturn has no
// solid surface to float); the models are toys. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { haloCard } from "./glowWorld";
import { buildScale, type Scale } from "./gpsWorld";
import { holoMat } from "./zombieantWorld";

const TAU = Math.PI * 2;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const metal = (color: THREE.ColorRepresentation, rough = 0.2) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.08 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
export const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#e6fbff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r0: number, r1: number, h: number, s = 32) => new THREE.CylinderGeometry(r0, r1, h, s);
const rbox = (w: number, h: number, d: number, r = 0.05, s = 4) => new RoundedBoxGeometry(w, h, d, s, r);
const shadowAll = (o: THREE.Object3D, cast = true, receive = true) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = cast; m.receiveShadow = receive; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// seeded value noise (a hash of the lattice point: the same numbers on every machine)
const hash = (x: number, y: number, s: number) => { const r = rand(((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) >>> 0); return r(); };
const vnoise = (x: number, y: number, s: number) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x: number, y: number, s: number, o = 4) => { let t = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { t += a * vnoise(x * f, y * f, s + i * 13); a *= 0.5; f *= 2; } return t; };
const put = (d: Uint8Array, i: number, c: THREE.Color, a = 1) => d.set([Math.round(Math.min(1, c.r) * 255), Math.round(Math.min(1, c.g) * 255), Math.round(Math.min(1, c.b) * 255), Math.round(a * 255)], i * 4);

// ---------------------------------------------------------------- SATURN
export const RING_IN = 1.24, RING_OUT = 2.27, OBLATE = 0.9;
const BAND_TEX = dataTex(512, 256, (d) => {
  const cream = new THREE.Color("#f9e6b8"), tan = new THREE.Color("#dba862"), butter = new THREE.Color("#f3c77c"), pole = new THREE.Color("#b5a37c"), c = new THREE.Color();
  for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) {
    const u = x / 512, v = y / 255, wob = 0.012 * Math.sin(u * TAU * 3 + v * 20) + 0.018 * (fbm(u * 12, v * 30, 7) - 0.5), lat = v + wob;
    const t = 0.5 + 0.5 * Math.sin(lat * 44 + 0.9 * Math.sin(lat * 13)), t2 = 0.5 + 0.5 * Math.sin(lat * 97 + 2);
    c.copy(cream).lerp(tan, 0.62 * t).lerp(butter, 0.25 * t2);
    if (Math.abs(lat - 0.5) < 0.06) c.lerp(cream, 0.5);
    c.lerp(pole, sstep(0.36, 0.5, Math.abs(lat - 0.5)));
    put(d, y * 512 + x, c);
  } });
const RING_TEX = dataTex(512, 4, (d) => {
  const c = new THREE.Color(), C = new THREE.Color("#a08d74"), Bc = new THREE.Color("#f4e2bc"), A = new THREE.Color("#d9c39a");
  for (let x = 0; x < 512; x++) { const R = RING_IN + (x / 511) * (RING_OUT - RING_IN), st = 0.85 + 0.15 * Math.sin(R * 190) * Math.sin(R * 47);
    let a = 0;
    if (R < 1.52) { c.copy(C); a = 0.3 * st; }
    else if (R < 1.95) { c.copy(Bc).lerp(C, 0.25 * (1 - (R - 1.52) / 0.43)); a = 0.93 * st; }
    else if (R < 2.03) { c.copy(C); a = 0.07; }
    else { c.copy(A); a = (Math.abs(R - 2.215) < 0.008 ? 0.08 : 0.75) * st; }
    if (R < RING_IN + 0.01 || R > RING_OUT - 0.01) a *= 0.4;
    for (let y = 0; y < 4; y++) put(d, y * 512 + x, c, a); } });
RING_TEX.wrapS = THREE.ClampToEdgeWrapping;
const ringGeo = () => { const g = new THREE.RingGeometry(RING_IN, RING_OUT, 160, 3), p = g.getAttribute("position"), uv = g.getAttribute("uv");
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (r - RING_IN) / (RING_OUT - RING_IN), 0.5); }
  g.rotateX(-Math.PI / 2); return g; };
export type SaturnKind = "real" | "toy" | "holo";
export type Saturn = { root: THREE.Group; tilt: THREE.Group; body: THREE.Mesh; rings: THREE.Mesh; mats: THREE.Material[]; kind: SaturnKind; halo?: THREE.Mesh };
export const buildSaturn = (kind: SaturnKind): Saturn => {
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt);
  const bodyMat: THREE.Material = kind === "holo" ? holoMat("#ffcf6a", 1.15) : kind === "toy" ? new THREE.MeshPhysicalMaterial({ map: BAND_TEX, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1 }) : new THREE.MeshStandardMaterial({ map: BAND_TEX, roughness: 0.85 });
  const body = mesh(sphere(1, 96, 64), bodyMat); body.scale.set(1, OBLATE, 1); tilt.add(body);
  const ringMat: THREE.Material = kind === "holo" ? new THREE.MeshBasicMaterial({ map: RING_TEX, color: new THREE.Color("#ffd98a").multiplyScalar(1.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, opacity: 0.8 })
    : new THREE.MeshPhysicalMaterial({ map: RING_TEX, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: kind === "toy" ? 0.3 : 0.75, clearcoat: kind === "toy" ? 1 : 0 });
  const rings = mesh(ringGeo(), ringMat); rings.renderOrder = 2; tilt.add(rings);
  const mats = [bodyMat, ringMat];
  let halo: THREE.Mesh | undefined;
  if (kind === "holo") {
    const lm = holoMat("#ffe9a8", 0.9); mats.push(lm);
    for (const lat of [-0.6, -0.3, 0, 0.3, 0.6]) { const r = Math.cos(lat), t = mesh(new THREE.TorusGeometry(r * 1.005, 0.006, 6, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe9a8").multiplyScalar(1.4), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); t.rotation.x = Math.PI / 2; t.position.y = Math.sin(lat) * OBLATE; tilt.add(t); mats.push(t.material as THREE.Material); }
    halo = haloCard("#ffc45a", 6, 0.3); root.add(halo); mats.push(halo.material as THREE.Material);
  } else { body.castShadow = true; body.receiveShadow = true; }
  return { root, tilt, body, rings, mats, kind, halo };
};

// ---------------------------------------------------------------- THE CUTAWAY
export const LAYERS: [number, number, string, number][] = [[0, 0.2, "#9a4f3c", 0.25], [0.2, 0.47, "#6f7dff", 0.5], [0.47, 0.8, "#ffae4a", 0.3], [0.8, 1.0, "#ffe2a2", 0.15]];
export type Cutaway = { root: THREE.Group; tilt: THREE.Group; spin: THREE.Group; rings: THREE.Mesh; open: (k: number) => void };
const WEDGE = 1.7;
const buildCutaway = (): Cutaway => {
  const root = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(); root.add(tilt); tilt.add(spin);
  const body = new THREE.Group(); body.scale.set(1, OBLATE, 1); spin.add(body);
  const shellMat = new THREE.MeshStandardMaterial({ map: BAND_TEX, roughness: 0.85, side: THREE.DoubleSide });
  const full = mesh(sphere(1, 96, 64), shellMat); body.add(full);
  const shell = mesh(new THREE.SphereGeometry(1, 96, 64, Math.PI / 2 + WEDGE / 2, TAU - WEDGE), shellMat); body.add(shell);
  const faces = new THREE.Group(); body.add(faces);
  for (const phi of [Math.PI / 2 + WEDGE / 2, Math.PI / 2 - WEDGE / 2]) {
    const g = new THREE.Group(); g.rotation.y = Math.PI + phi; faces.add(g);
    for (const [a, b, col, em] of LAYERS) { const m = mesh(new THREE.RingGeometry(Math.max(0.001, a), b, 96, 1, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: col, emissive: new THREE.Color(col), emissiveIntensity: em, roughness: 0.6, side: THREE.DoubleSide })); g.add(m); }
    for (const [, b] of LAYERS.slice(0, 3)) { const e = mesh(new THREE.RingGeometry(b - 0.006, b + 0.006, 96, 1, -Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ color: "#fff6dc", side: THREE.DoubleSide, transparent: true, opacity: 0.7 })); e.position.z = 0.002; g.add(e); }
  }
  const core = mesh(sphere(0.2, 48, 32), new THREE.MeshStandardMaterial({ color: "#9a4f3c", emissive: new THREE.Color("#ff6a3a"), emissiveIntensity: 0.25, roughness: 0.7 })); body.add(core);
  const rings = mesh(ringGeo(), new THREE.MeshPhysicalMaterial({ map: RING_TEX, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.75, opacity: 0.85 })); rings.renderOrder = 2; tilt.add(rings);
  const open = (k: number) => { full.visible = k < 0.01; shell.visible = faces.visible = core.visible = k >= 0.01; faces.scale.setScalar(Math.max(0.001, k)); };
  return { root, tilt, spin, rings, open };
};

// ---------------------------------------------------------------- EARTH
const EARTH_TEX = dataTex(512, 256, (d) => {
  const deep = new THREE.Color("#1f63c9"), sea = new THREE.Color("#3aa0ff"), land = new THREE.Color("#45b04f"), dry = new THREE.Color("#b9c25a"), ice = new THREE.Color("#f4fbff"), c = new THREE.Color();
  for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) { const u = x / 512, v = y / 255, h = fbm(u * 7, v * 4, 31, 5), cl = fbm(u * 10 + 3, v * 6, 57, 4);
    if (h > 0.53) c.copy(land).lerp(dry, sstep(0.6, 0.72, h)); else c.copy(deep).lerp(sea, sstep(0.3, 0.53, h));
    c.lerp(ice, sstep(0.84, 0.9, Math.abs(v - 0.5) * 2)); c.lerp(ice, 0.6 * sstep(0.62, 0.75, cl));
    put(d, y * 512 + x, c); } });
const buildEarth = () => { const g = new THREE.Group(); const e = mesh(sphere(1, 64, 48), new THREE.MeshPhysicalMaterial({ map: EARTH_TEX, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 })); e.rotation.z = 0.41; g.add(e); const a = haloCard("#7fd0ff", 3.4, 0.35); g.add(a); return g; };

// ---------------------------------------------------------------- THE BATHTUB
export type Tub = { root: THREE.Group; water: THREE.Mesh; ripples: THREE.Mesh[]; mats: THREE.Material[]; LEN: number; WATER_Y: number };
export const TUB_SX = 1.75;
const buildTub = (holo = false): Tub => {
  const root = new THREE.Group(), mats: THREE.Material[] = [];
  const M = (m: THREE.Material) => { mats.push(m); return m; };
  const H = (c: string, k = 1) => M(holoMat(c, k));
  const outer: [number, number][] = [[0.001, 0.0], [0.45, 0.0], [0.58, 0.06], [0.63, 0.22], [0.65, 0.44], [0.69, 0.5], [0.68, 0.55], [0.62, 0.56]];
  const inner: [number, number][] = [[0.62, 0.56], [0.585, 0.5], [0.57, 0.3], [0.53, 0.14], [0.42, 0.09], [0.001, 0.09]];
  const lathe = (pts: [number, number][], m: THREE.Material) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 96); g.scale(TUB_SX, 1, 1); return mesh(g, m); };
  const body = new THREE.Group(); body.position.y = 0.16; root.add(body);
  body.add(lathe(outer, holo ? H("#7fe0ff", 1.1) : M(glossy("#3f86ff", 0.22))), lathe(inner, holo ? H("#bff4ff", 0.6) : M(glossy("#f8fbff", 0.2))));
  const rim = mesh(new THREE.TorusGeometry(0.655, 0.03, 12, 96), holo ? H("#ffe08a", 1.2) : M(metal("#ffcf4a", 0.25))); rim.rotation.x = Math.PI / 2; rim.scale.set(TUB_SX, 1, 1); rim.position.y = 0.555; body.add(rim);
  const WATER_Y = 0.16 + 0.44;
  const water = mesh(new THREE.CircleGeometry(0.575, 96), holo ? H("#5ff7ff", 0.7) : M(new THREE.MeshPhysicalMaterial({ color: "#2fe3d2", emissive: new THREE.Color("#0fa6b0"), emissiveIntensity: 0.25, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.88 })));
  water.rotation.x = -Math.PI / 2; water.scale.set(TUB_SX * 0.98, 1, 1); water.position.y = WATER_Y; root.add(water);
  const ripples: THREE.Mesh[] = [];
  for (let k = 0; k < 3; k++) { const r = mesh(new THREE.TorusGeometry(1, 0.012, 6, 96), M(new THREE.MeshBasicMaterial({ color: "#e9ffff", transparent: true, opacity: 0, depthWrite: false }))); r.rotation.x = Math.PI / 2; r.position.y = WATER_Y + 0.004; root.add(r); ripples.push(r); }
  if (!holo) {
    const foam = new THREE.InstancedMesh(sphere(1, 12, 8), M(glossy("#ffffff", 0.3)), 70), r = rand(4401), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 70; i++) { const a = r() * TAU, rr = 0.53 + r() * 0.04, s = 0.018 + r() * 0.03; m.compose(v3(Math.cos(a) * rr * TUB_SX * 0.98, WATER_Y + s * 0.3, Math.sin(a) * rr), q, v3(s, s, s)); foam.setMatrixAt(i, m); }
    root.add(foam);
    const gold = M(metal("#ffcf4a", 0.22));
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const f = new THREE.Group(); f.position.set(sx * 0.72, 0, sz * 0.36); root.add(f);
      const leg = mesh(cyl(0.05, 0.035, 0.2, 16), gold); leg.position.y = 0.12; leg.rotation.z = -sx * 0.25; f.add(leg);
      const paw = mesh(sphere(0.07, 20, 14), gold); paw.scale.set(1.2, 0.6, 1.1); paw.position.set(sx * 0.03, 0.03, 0); f.add(paw); }
    const tap = new THREE.Group(); tap.position.set(-0.98, 0.56, 0); root.add(tap);
    const p1 = mesh(cyl(0.035, 0.035, 0.3, 16), gold); p1.position.y = 0.15; tap.add(p1);
    const bend = mesh(new THREE.TorusGeometry(0.1, 0.035, 12, 24, Math.PI / 2), gold); bend.position.set(0.1, 0.3, 0); bend.rotation.z = Math.PI / 2; tap.add(bend);
    const spout = mesh(cyl(0.035, 0.045, 0.12, 16), gold); spout.position.set(0.2, 0.34, 0); spout.rotation.z = Math.PI / 2; tap.add(spout);
    for (const sz of [-1, 1]) { const k = mesh(sphere(0.05, 16, 12), glossy(sz < 0 ? "#ff6a8a" : "#5fb8ff", 0.2)); k.position.set(0, 0.24, sz * 0.12); tap.add(k); }
    shadowAll(root);
  }
  return { root, water, ripples, mats, LEN: 0.575 * TUB_SX, WATER_Y };
};

// ---------------------------------------------------------------- KIT: CUBES, TANK, BALLS, POD, TABLE
export type CubeKind = "many" | "few" | "saturn" | "water";
export type Cube = { root: THREE.Group; kind: CubeKind };
export const CUBE = 0.4;
const buildCube = (kind: CubeKind, seed: number): Cube => {
  const root = new THREE.Group(), r = rand(4500 + seed), s = CUBE;
  const glass = mesh(rbox(s, s, s, 0.03), glassMat(0.2, "#eaffff")); glass.position.y = s / 2; root.add(glass);
  const edge = mesh(new THREE.BoxGeometry(s * 1.002, 0.012, s * 1.002), glow(kind === "saturn" ? "#ffd34a" : kind === "water" ? "#62e8ff" : "#c69bff", 1.4)); edge.position.y = 0.006; root.add(edge);
  const top = edge.clone(); top.position.y = s - 0.006; root.add(top);
  if (kind === "many" || kind === "few") {
    const pts: THREE.Vector3[] = [];
    if (kind === "many") { const n = 5; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) pts.push(v3((i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5, (k + 0.5) / n - 0.5).multiplyScalar(s * 0.86).add(v3((r() - 0.5) * 0.01, s / 2 + (r() - 0.5) * 0.01, (r() - 0.5) * 0.01))); }
    else for (let i = 0; i < 9; i++) pts.push(v3((r() - 0.5) * s * 0.7, s / 2 + (r() - 0.5) * s * 0.7, (r() - 0.5) * s * 0.7));
    const beads = new THREE.InstancedMesh(sphere(1, 16, 12), new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, emissiveIntensity: 0.35 }), pts.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), cols = ["#ff5d8f", "#ffd23f", "#5fd0ff", "#9d7bff", "#7dff9a"];
    pts.forEach((p, i) => { m.compose(p, q, v3(1, 1, 1).multiplyScalar(0.032)); beads.setMatrixAt(i, m); beads.setColorAt(i, c.set(cols[i % cols.length])); });
    (beads.material as THREE.MeshPhysicalMaterial).emissive = new THREE.Color("#ffffff"); (beads.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.12; root.add(beads);
  } else {
    const fill = mesh(rbox(s * 0.92, s * 0.92, s * 0.92, 0.025), new THREE.MeshPhysicalMaterial({ color: kind === "saturn" ? "#ffc85a" : "#2f9dff", emissive: new THREE.Color(kind === "saturn" ? "#ff9a2a" : "#1a6aff"), emissiveIntensity: kind === "saturn" ? 0.35 : 0.2, roughness: 0.15, transparent: true, opacity: kind === "saturn" ? 0.55 : 0.75, clearcoat: 1, depthWrite: false }));
    fill.position.y = s / 2; root.add(fill);
    const specks = new THREE.InstancedMesh(sphere(1, 10, 8), new THREE.MeshBasicMaterial({ color: kind === "saturn" ? "#fff0b0" : "#e6fbff", transparent: true, opacity: 0.8 }), 18), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 18; i++) { m.compose(v3((r() - 0.5) * s * 0.75, s / 2 + (r() - 0.5) * s * 0.75, (r() - 0.5) * s * 0.75), q, v3(1, 1, 1).multiplyScalar(0.008 + r() * 0.012)); specks.setMatrixAt(i, m); }
    root.add(specks);
    if (kind === "saturn") { const mini = buildSaturn("toy"); mini.root.scale.setScalar(0.07); mini.tilt.rotation.set(0.35, 0, 0.4); mini.root.position.y = s / 2; root.add(mini.root); }
  }
  return { root, kind };
};
export type Tank = { root: THREE.Group; water: THREE.Mesh; ripples: THREE.Mesh[]; drops: THREE.InstancedMesh; WATER_TOP: number; FLOOR: number };
const buildTank = (): Tank => {
  const root = new THREE.Group(), W = 1.1, H = 0.75, D = 0.6;
  const base = mesh(rbox(W + 0.1, 0.08, D + 0.1, 0.03), glossy("#f2f5fa", 0.25)); base.position.y = 0.04; root.add(base);
  const glass = mesh(rbox(W, H, D, 0.04), glassMat(0.13)); glass.position.y = 0.08 + H / 2; root.add(glass);
  const WATER_TOP = 0.08 + 0.55;
  const water = mesh(new THREE.BoxGeometry(W - 0.06, 0.55 - 0.02, D - 0.06), new THREE.MeshPhysicalMaterial({ color: "#3fc8ff", emissive: new THREE.Color("#0a6aa8"), emissiveIntensity: 0.15, roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false }));
  water.position.y = 0.09 + 0.275; root.add(water);
  const surf = mesh(new THREE.PlaneGeometry(W - 0.06, D - 0.06), new THREE.MeshPhysicalMaterial({ color: "#8fe6ff", roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); surf.rotation.x = -Math.PI / 2; surf.position.y = WATER_TOP; root.add(surf);
  const rim = mesh(new THREE.BoxGeometry(W + 0.01, 0.02, D + 0.01), glow("#62e8ff", 1.3)); rim.position.y = 0.08 + H; root.add(rim);
  const ripples: THREE.Mesh[] = [];
  for (let k = 0; k < 2; k++) { const r = mesh(new THREE.TorusGeometry(1, 0.008, 6, 64), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false })); r.rotation.x = Math.PI / 2; r.position.y = WATER_TOP + 0.003; root.add(r); ripples.push(r); }
  const drops = new THREE.InstancedMesh(sphere(1, 10, 8), glassMat(0.6, "#dff8ff"), 24); drops.frustumCulled = false; root.add(drops);
  shadowAll(base);
  return { root, water, ripples, drops, WATER_TOP, FLOOR: 0.09 };
};
const WOOD_TEX = dataTex(256, 128, (d) => { const a = new THREE.Color("#c98a4a"), b = new THREE.Color("#8a5428"), c = new THREE.Color();
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const u = x / 256, v = y / 127, g = 0.5 + 0.5 * Math.sin((v * 22 + 1.5 * fbm(u * 6, v * 3, 91)) * Math.PI); c.copy(a).lerp(b, 0.55 * Math.pow(g, 3)); put(d, y * 256 + x, c); } });
const buildBall = (wood: boolean) => mesh(sphere(wood ? 0.13 : 0.11, 48, 32), wood ? new THREE.MeshPhysicalMaterial({ map: WOOD_TEX, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 }) : metal("#c7cfdb", 0.12));
const buildPod = () => { const g = new THREE.Group();
  const bubble = mesh(sphere(0.82, 64, 48), glassMat(0.12, "#dff8ff")); bubble.position.y = 0.5; g.add(bubble);
  const hi = mesh(new THREE.SphereGeometry(0.8, 32, 16, 0.4, 0.9, 0.35, 0.5), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.22, depthWrite: false })); hi.position.y = 0.5; g.add(hi);
  const deck = mesh(cyl(0.42, 0.36, 0.06, 48), glossy("#e9eef7", 0.3)); deck.position.y = -0.03; g.add(deck);
  const ring = mesh(new THREE.TorusGeometry(0.82, 0.03, 10, 96), glow("#62e8ff", 1.6)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.5; g.add(ring);
  const jet = haloCard("#62e8ff", 1.0, 0.5); jet.position.y = -0.25; g.add(jet);
  return g; };
const buildTable = () => { const g = new THREE.Group(), white = glossy("#f3f5f9", 0.22);
  const top = mesh(rbox(2.4, 0.08, 1.1, 0.03), white); top.position.y = 0.56; g.add(top);
  const edge = mesh(new THREE.BoxGeometry(2.4, 0.02, 0.01), glow("#62e8ff", 1.3)); edge.position.set(0, 0.56, 0.556); g.add(edge);
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const l = mesh(cyl(0.04, 0.04, 0.52, 12), glossy("#17b8ab", 0.3)); l.position.set(sx * 1.08, 0.26, sz * 0.45); g.add(l); }
  shadowAll(g); return g; };

// ---------------------------------------------------------------- THE LAB
const TILES = dataTex(256, 256, (d) => { const a = new THREE.Color("#1d2460"), b = new THREE.Color("#28307a"), line = new THREE.Color("#4fd8ff"), c = new THREE.Color(), r = rand(4700);
  const shade = Array.from({ length: 64 }, () => r());
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const tx = Math.floor(x / 64), ty = Math.floor(y / 64), grout = x % 64 < 2 || y % 64 < 2;
    c.copy(a).lerp(b, shade[(ty * 4 + tx) % 64]); if (grout) c.lerp(line, 0.35); put(d, y * 256 + x, c); } });
const buildLab = () => { const root = new THREE.Group(), r = rand(4800);
  TILES.repeat.set(7, 5); TILES.wrapT = THREE.RepeatWrapping;
  const floor = mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshPhysicalMaterial({ map: TILES, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15 })); floor.rotation.x = -Math.PI / 2; floor.position.z = 1; floor.receiveShadow = true; root.add(floor);
  const wallShape = new THREE.Shape(); wallShape.moveTo(-8, 0); wallShape.lineTo(8, 0); wallShape.lineTo(8, 7); wallShape.lineTo(-8, 7); wallShape.lineTo(-8, 0);
  const hole = new THREE.Path(); hole.absarc(0, 2.4, 1.9, 0, TAU, true); wallShape.holes.push(hole);
  const wall = mesh(new THREE.ShapeGeometry(wallShape, 64), new THREE.MeshStandardMaterial({ color: "#3a2a7a", roughness: 0.6 })); wall.position.z = -3.5; wall.receiveShadow = true; root.add(wall);
  const frame = mesh(new THREE.TorusGeometry(1.9, 0.1, 16, 128), metal("#c9a3ff", 0.25)); frame.position.set(0, 2.4, -3.45); root.add(frame);
  const frameGlow = mesh(new THREE.TorusGeometry(1.78, 0.02, 8, 128), glow("#62e8ff", 1.6)); frameGlow.position.set(0, 2.4, -3.42); root.add(frameGlow);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, b = mesh(sphere(0.06, 16, 12), glow("#ffd34a", 1.5)); b.position.set(Math.cos(a) * 1.9, 2.4 + Math.sin(a) * 1.9, -3.35); root.add(b); }
  const cols = ["#ff5d8f", "#ffd23f", "#5fd0ff", "#9d7bff", "#7dff9a", "#ff9a4a"];
  for (const sx of [-1, 1]) for (const y of [1.0, 1.9, 2.8]) { const sh = mesh(rbox(2.6, 0.07, 0.45, 0.02), glossy("#f6f7fb", 0.3)); sh.position.set(sx * 4.1, y, -3.25); root.add(sh);
    for (let x = sx * 4.1 - 1.1; x < sx * 4.1 + 1.1; x += 0.35 + r() * 0.3) { const col = cols[Math.floor(r() * cols.length)], g = new THREE.Group(); g.position.set(x, y + 0.035, -3.2); root.add(g);
      const liqMat = new THREE.MeshPhysicalMaterial({ color: col, emissive: new THREE.Color(col), emissiveIntensity: 0.6, roughness: 0.2, transparent: true, opacity: 0.9 });
      if (r() < 0.5) { const b = mesh(sphere(0.14, 24, 16), glassMat(0.3)); b.position.y = 0.14; g.add(b); const l = mesh(new THREE.SphereGeometry(0.13, 24, 16, 0, TAU, Math.PI * 0.45, Math.PI * 0.55), liqMat); l.position.y = 0.14; g.add(l); const n = mesh(cyl(0.035, 0.035, 0.16, 12), glassMat(0.3)); n.position.y = 0.34; g.add(n); }
      else { const t = mesh(cyl(0.07, 0.07, 0.32, 20), glassMat(0.3)); t.position.y = 0.16; g.add(t); const l = mesh(cyl(0.062, 0.062, 0.18, 20), liqMat); l.position.y = 0.09; g.add(l); } } }
  const bokeh = new THREE.Group(); root.add(bokeh);
  for (let i = 0; i < 18; i++) { const h = haloCard(cols[i % cols.length], 0.6 + r() * 0.9, 0.16 + r() * 0.12); h.position.set((r() < 0.5 ? -1 : 1) * (2.6 + r() * 3.6), 0.6 + r() * 3.2, -3.1); bokeh.add(h); }
  return root; };

// ---------------------------------------------------------------- THE WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight;
  mike: Mike; lab: THREE.Group; stars: THREE.InstancedMesh; real: Saturn; toy: Saturn; holo: Saturn; cut: Cutaway; earth: THREE.Group; tub: Tub; holoTub: Tub; pod: THREE.Group; table: THREE.Group;
  scale: Scale; cubes: Record<CubeKind, Cube>; tank: Tank; wood: THREE.Mesh; steel: THREE.Mesh; sparkles: THREE.Group; confetti: THREE.InstancedMesh };
export const buildWorld = (_env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.6); key.position.set(4, 7, 5); scene.add(key, key.target); softShadows(key, { size: 5, mapSize: 2048, far: 60 });
  const rimA = new THREE.DirectionalLight("#ff9ad5", 1.6); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.4); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#e6f0ff", "#3a3a7a", 0.9); scene.add(fill);
  const warm = new THREE.PointLight("#ffc46a", 0, 4, 1.6); scene.add(warm);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const lab = buildLab(); scene.add(lab);
  const stars = new THREE.InstancedMesh(sphere(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), 700); stars.frustumCulled = false;
  { const r = rand(4900), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), cols = ["#ffffff", "#cfe6ff", "#ffe9b8", "#d9c8ff"];
    for (let i = 0; i < 700; i++) { const u = r() * 2 - 1, a = r() * TAU, rr = 70 + r() * 30, s = (0.08 + Math.pow(r(), 3) * 0.32) * rr / 70; const p = v3(Math.sqrt(1 - u * u) * Math.cos(a), u, Math.sqrt(1 - u * u) * Math.sin(a)).multiplyScalar(rr);
      m.compose(p, q, v3(s, s, s)); stars.setMatrixAt(i, m); stars.setColorAt(i, c.set(cols[Math.floor(r() * cols.length)]).multiplyScalar(1.2 + r())); } }
  scene.add(stars);
  const real = buildSaturn("real"), toy = buildSaturn("toy"), holo = buildSaturn("holo"); scene.add(real.root, toy.root, holo.root);
  const cut = buildCutaway(); scene.add(cut.root);
  const earth = buildEarth(); scene.add(earth);
  const tub = buildTub(false), holoTub = buildTub(true); scene.add(tub.root, holoTub.root);
  const pod = buildPod(); scene.add(pod);
  const table = buildTable(); scene.add(table);
  const scale = buildScale(); scene.add(scale.root);
  const cubes = { many: buildCube("many", 1), few: buildCube("few", 2), saturn: buildCube("saturn", 3), water: buildCube("water", 4) } as Record<CubeKind, Cube>;
  Object.values(cubes).forEach((c) => scene.add(c.root));
  const tank = buildTank(); scene.add(tank.root);
  const wood = buildBall(true), steel = buildBall(false); wood.castShadow = steel.castShadow = true; scene.add(wood, steel);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw);
    for (let i = 0; i < 28; i++) { const s = mesh(twG, new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.08), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), 120); confetti.frustumCulled = false;
  { const r = rand(5000), c = new THREE.Color(), cols = ["#ffd23f", "#ff5d8f", "#5fd0ff", "#7dff9a", "#c77dff"]; for (let i = 0; i < 120; i++) confetti.setColorAt(i, c.set(cols[Math.floor(r() * cols.length)])); }
  scene.add(confetti);
  return { scene, key, rimA, rimB, fill, warm, mike, lab, stars, real, toy, holo, cut, earth, tub, holoTub, pod, table, scale, cubes, tank, wood, steel, sparkles, confetti };
};
export type Name = "mike" | "lab" | "stars" | "real" | "toy" | "holo" | "cut" | "earth" | "tub" | "holoTub" | "pod" | "table" | "scale" | "many" | "few" | "saturnCube" | "waterCube" | "tank" | "wood" | "steel" | "sparkles" | "confetti";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, lab: w.lab, stars: w.stars, real: w.real.root, toy: w.toy.root, holo: w.holo.root, cut: w.cut.root, earth: w.earth, tub: w.tub.root, holoTub: w.holoTub.root,
    pod: w.pod, table: w.table, scale: w.scale.root, many: w.cubes.many.root, few: w.cubes.few.root, saturnCube: w.cubes.saturn.root, waterCube: w.cubes.water.root, tank: w.tank.root, wood: w.wood, steel: w.steel, sparkles: w.sparkles, confetti: w.confetti };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k as Name);
};
