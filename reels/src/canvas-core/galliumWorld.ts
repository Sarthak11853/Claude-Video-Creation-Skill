// THE GALLIUM FILM'S WORLD. Characters and props of "The Metal That Melts in Your Hand!", built once (memo) and
// posed from the frame alone by the shots in gallium.ts.
//
//   Lab        a bright turquoise laboratory seen at bench height (Mike is small and stands ON the bench): a glossy
//              white bench, a tiled back wall, shelves of coloured flasks, soft bokeh lights.
//   Sample     gallium as one morphing blob: a faceted crystal nugget (flat facets from seeded planes) whose edges
//              soften, then a mirror-bright puddle; the look goes from a satin blue-grey solid to a liquid mirror.
//   Kit        a white ceramic tray; a sealed, transparent flexible pouch (a soft pillow with a crimped seal); a
//              water bath with a glowing control dial; a stylised thermometer with no markings; a cartoon gloved
//              hand (blue nitrile glove, white lab-coat cuff) that cups the pouch; a magnifier.
//   Atoms      a lattice of silver spheres that jiggles in place (solid) and loosens into a jumbled flow (liquid).
//   Displays   two sealed glass display chambers on coloured bases (gallium solid; mercury liquid), never opened.
//   Expansion  outward light-trail arrows and a dashed ring for the split view of freezing.
//   Cooler     a glass cooling chamber lit blue inside, frost on its outer faces, cold mist at its foot.
//   Circuit    a miniature circuit city: a green board with glowing gold traces, chip "buildings", LEDs and
//              upright semiconductor wafers.
// ALL OF IT IS ILLUSTRATIVE: the melting speed, the atom picture and the sizes are not to scale. Everything is
// seeded; nothing reads a clock.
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
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.2) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.08 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
const add = (color: THREE.ColorRepresentation, opacity = 0.3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
export const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#e6fbff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r0: number, r1: number, h: number, s = 32) => new THREE.CylinderGeometry(r0, r1, h, s);
const rbox = (w: number, h: number, d: number, r = 0.05, s = 4) => new RoundedBoxGeometry(w, h, d, s, r);
const shadowAll = (o: THREE.Object3D, cast = true, receive = true) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = cast; m.receiveShadow = receive; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- THE SAMPLE: one blob, crystal -> rounded -> puddle
export type Blob = { mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; set: (melt: number, f: number, o?: { wobble?: number; grow?: number }) => void; bottom: () => number };
const PLANES = (() => { const r = rand(2501), out: { n: THREE.Vector3; h: number }[] = [];
  const base = new THREE.IcosahedronGeometry(1, 0), p = base.getAttribute("position"), seen = new Set<string>();
  for (let i = 0; i < p.count; i += 3) { const a = v3().fromBufferAttribute(p, i), b = v3().fromBufferAttribute(p, i + 1), c = v3().fromBufferAttribute(p, i + 2), n = a.add(b).add(c).normalize(); const k = n.toArray().map((x) => x.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k);
    n.add(v3((r() - 0.5) * 0.5, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5)).normalize(); out.push({ n, h: 0.78 + r() * 0.22 }); }
  out.push({ n: v3(0, -1, 0), h: 0.62 }, { n: v3(0, 1, 0), h: 0.82 });
  return out; })();
export const buildBlob = (seed = 0): Blob => {
  const g = new THREE.SphereGeometry(1, 96, 64), pos = g.getAttribute("position"), N = pos.count, dir = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const d = v3().fromBufferAttribute(pos, i).normalize(); dir.set([d.x, d.y, d.z], i * 3); }
  const cryst = new Float32Array(N * 3), puddle = new Float32Array(N * 3), r = rand(2600 + seed), ph = [r() * TAU, r() * TAU, r() * TAU];
  for (let i = 0; i < N; i++) { const d = v3(dir[i * 3], dir[i * 3 + 1], dir[i * 3 + 2]), s = v3(d.x / 1.25, d.y / 0.9, d.z); s.normalize();
    let rad = 9; for (const P of PLANES) { const k = P.n.dot(s); if (k > 1e-3) rad = Math.min(rad, P.h / k); }
    const c = s.clone().multiplyScalar(rad); cryst.set([c.x * 1.25, c.y * 0.9, c.z], i * 3);
    const a = Math.atan2(d.z, d.x), edge = 1 + 0.07 * Math.sin(3 * a + ph[0]) + 0.05 * Math.sin(5 * a + ph[1]), y = d.y > 0 ? d.y * 0.3 : Math.max(d.y, -0.35) * 0.1;
    puddle.set([d.x * 1.75 * edge * (1 - 0.15 * Math.max(0, d.y)), y, d.z * 1.5 * edge * (1 - 0.15 * Math.max(0, d.y))], i * 3); }
  const mat = new THREE.MeshPhysicalMaterial({ color: "#c9d2dc", metalness: 1, roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 1.2 });
  const m = mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
  let last = "", minY = -0.6;
  const set = (melt: number, f: number, o: { wobble?: number; grow?: number } = {}) => {
    const wob = o.wobble ?? 0, grow = o.grow ?? 0, key = `${melt.toFixed(4)}|${wob > 0 ? f : 0}|${wob.toFixed(3)}|${grow.toFixed(4)}`;
    const soft = sstep(0, 0.35, melt), flat = sstep(0.25, 1, melt);
    mat.roughness = 0.3 - 0.24 * sstep(0.2, 0.8, melt); mat.color.set("#c9d2dc").lerp(new THREE.Color("#eef3f8"), sstep(0.2, 0.8, melt)); mat.clearcoat = 0.4 + 0.6 * sstep(0.3, 0.9, melt);
    if (key === last) return; last = key;
    minY = 9;
    for (let i = 0; i < N; i++) { const dx = dir[i * 3], dy = dir[i * 3 + 1], dz = dir[i * 3 + 2];
      let x = cryst[i * 3], y = cryst[i * 3 + 1], z = cryst[i * 3 + 2];
      const rr = Math.hypot(x, y, z); x += (dx * rr * 0.92 - x) * soft * 0.7; y += (dy * rr * 0.86 - y) * soft * 0.7; z += (dz * rr * 0.92 - z) * soft * 0.7;
      x += (puddle[i * 3] - x) * flat; y += (puddle[i * 3 + 1] - y) * flat; z += (puddle[i * 3 + 2] - z) * flat;
      if (wob > 0) { const a = Math.atan2(dz, dx); const w = wob * 0.04 * Math.sin(f / 5 + a * 3 + ph[2]); x *= 1 + w; z *= 1 + w; y *= 1 - w * 1.5; }
      x *= 1 + grow; y *= 1 + grow; z *= 1 + grow;
      pos.setXYZ(i, x, y, z); if (y < minY) minY = y; }
    pos.needsUpdate = true; g.computeVertexNormals();
  };
  set(0, 0);
  return { mesh: m, mat, set, bottom: () => minY };
};

// ---------------------------------------------------------------- KIT
export type Pouch = { root: THREE.Group; skin: THREE.Mesh; seal: THREE.Mesh; blob: Blob; set: (melt: number, f: number, o?: { wobble?: number; grow?: number; bulge?: number }) => void };
const buildPouch = (seed: number): Pouch => {
  const root = new THREE.Group(), blob = buildBlob(seed); root.add(blob.mesh);
  const skin = mesh(sphere(1, 64, 32), glassMat(0.22, "#eaf6ff")); root.add(skin);
  const seal = mesh(rbox(0.08, 0.025, 1.0, 0.01, 2), new THREE.MeshPhysicalMaterial({ color: "#dff2ff", roughness: 0.3, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false })); root.add(seal);
  const crimp = mesh(new THREE.BoxGeometry(0.06, 0.03, 0.96), new THREE.MeshBasicMaterial({ color: "#b9d8ee", transparent: true, opacity: 0.35, depthWrite: false })); seal.add(crimp);
  const set = (melt: number, f: number, o: { wobble?: number; grow?: number; bulge?: number } = {}) => {
    blob.set(melt, f, o); const s = 0.18, by = -blob.bottom() * s; blob.mesh.scale.setScalar(s); blob.mesh.position.set(0, by + 0.012, 0);
    const b = o.bulge ?? 0; skin.scale.set(0.42, 0.075 + 0.06 * (1 - sstep(0.3, 1, melt)) + 0.03 * b, 0.36); skin.position.y = skin.scale.y * 0.92;
    seal.position.set(0.44, 0.02, 0); seal.scale.set(1, 1, 0.68);
  };
  set(0, 0);
  return { root, skin, seal, blob, set };
};
const buildTray = () => { const g = new THREE.Group(), white = glossy("#f6f7fb", 0.25);
  const base = mesh(rbox(1.3, 0.05, 0.95, 0.025), white); base.position.y = 0.025; g.add(base);
  for (const [x, z, w, d] of [[0, 0.46, 1.3, 0.05], [0, -0.46, 1.3, 0.05], [0.63, 0, 0.05, 0.95], [-0.63, 0, 0.05, 0.95]]) { const rim = mesh(rbox(w, 0.08, d, 0.02), white); rim.position.set(x, 0.06, z); g.add(rim); }
  shadowAll(g); return g; };
export type Thermo = { root: THREE.Group; level: THREE.Mesh; liquid: THREE.MeshBasicMaterial; bulb: THREE.Mesh };
const buildThermo = (): Thermo => { const root = new THREE.Group();
  const tube = mesh(new THREE.CapsuleGeometry(0.06, 0.9, 8, 24), glassMat(0.3)); tube.position.y = 0.55; root.add(tube);
  const liquid = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff4d4d").multiplyScalar(1.3), toneMapped: false });
  const bulb = mesh(sphere(0.1, 24, 16), liquid); bulb.position.y = 0.08; root.add(bulb);
  const lg = cyl(0.03, 0.03, 1, 12); lg.translate(0, 0.5, 0); const level = mesh(lg, liquid); level.position.y = 0.12; level.scale.y = 0.2; root.add(level);
  const cap = mesh(sphere(0.065, 16, 10), metal("#d9dde6", 0.3)); cap.position.y = 1.05; root.add(cap);
  return { root, level, liquid, bulb }; };
export type Bath = { root: THREE.Group; water: THREE.Mesh; dial: THREE.MeshBasicMaterial; bubbles: THREE.InstancedMesh };
const buildBath = (): Bath => { const root = new THREE.Group();
  const base = mesh(rbox(1.7, 0.18, 1.1, 0.06), glossy("#e9eef5", 0.3)); base.position.y = 0.09; root.add(base);
  const panel = mesh(rbox(0.5, 0.14, 0.05, 0.02), glossy("#1f2b4a", 0.2)); panel.position.set(-0.45, 0.09, 0.56); root.add(panel);
  const dial = new THREE.MeshBasicMaterial({ color: new THREE.Color("#5fffd0").multiplyScalar(1.4), toneMapped: false }); const d = mesh(new THREE.CircleGeometry(0.04, 20), dial); d.position.set(-0.3, 0.09, 0.586); root.add(d);
  const bar = mesh(new THREE.PlaneGeometry(0.2, 0.035), dial); bar.position.set(-0.5, 0.09, 0.586); root.add(bar);
  const glass = mesh(rbox(1.5, 0.75, 0.95, 0.06), glassMat(0.14)); glass.position.y = 0.18 + 0.375; root.add(glass);
  const water = mesh(new THREE.BoxGeometry(1.42, 0.55, 0.87), new THREE.MeshPhysicalMaterial({ color: "#4fd6ff", roughness: 0.05, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false })); water.position.y = 0.2 + 0.275; root.add(water);
  const bubbles = new THREE.InstancedMesh(sphere(0.02, 10, 8), glassMat(0.5, "#ffffff"), 40); bubbles.frustumCulled = false; root.add(bubbles);
  shadowAll(root); return { root, water, dial, bubbles }; };
export type Hand = { root: THREE.Group; warm: THREE.Mesh };
const buildHand = (): Hand => { const root = new THREE.Group(), glove = new THREE.MeshPhysicalMaterial({ color: "#4f8df5", roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.3 });
  const palm = mesh(rbox(0.62, 0.16, 0.66, 0.08, 5), glove); palm.position.set(0, 0, 0); root.add(palm);
  for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set(-0.23 + i * 0.155, 0.02, -0.3); f.rotation.x = 0.5; root.add(f);
    const L = [0.24, 0.29, 0.3, 0.26][i], a = mesh(new THREE.CapsuleGeometry(0.068, L, 6, 14), glove); a.rotation.x = Math.PI / 2; a.position.z = -L / 2; f.add(a);
    const tip = new THREE.Group(); tip.position.z = -L; tip.rotation.x = 0.7; f.add(tip); const b = mesh(new THREE.CapsuleGeometry(0.064, L * 0.7, 6, 14), glove); b.rotation.x = Math.PI / 2; b.position.z = -L * 0.35; tip.add(b); }
  const th = new THREE.Group(); th.position.set(0.33, 0.02, 0.05); th.rotation.set(0.2, -0.7, -0.5); root.add(th); const t1 = mesh(new THREE.CapsuleGeometry(0.075, 0.28, 6, 14), glove); t1.rotation.x = Math.PI / 2; t1.position.z = -0.16; th.add(t1);
  const cuff = mesh(cyl(0.3, 0.3, 0.2, 32), glove); cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.42; cuff.scale.set(1.05, 1, 0.55); root.add(cuff);
  const sleeve = mesh(cyl(0.34, 0.38, 2.4, 32), satin("#f4f6fb", 0.7)); sleeve.rotation.x = Math.PI / 2; sleeve.position.z = 1.7; sleeve.scale.set(1.05, 1, 0.62); root.add(sleeve);
  const warm = haloCard("#ff9a4a", 1.6, 0); warm.position.y = 0.2; root.add(warm);
  shadowAll(root); return { root, warm }; };
const buildMagnifier = () => { const g = new THREE.Group();
  const ring = mesh(new THREE.TorusGeometry(0.2, 0.025, 16, 64), metal("#e0b04a", 0.2)); ring.position.y = 0.42; g.add(ring);
  const lens = mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.02, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); lens.position.y = 0.42; g.add(lens);
  const handle = mesh(cyl(0.028, 0.034, 0.24, 16), glossy("#0f8f86", 0.3)); handle.position.y = 0.11; g.add(handle);
  return g; };

// ---------------------------------------------------------------- ATOMS
export type Atoms = { root: THREE.Group; balls: THREE.InstancedMesh; grid: THREE.Vector3[]; seeds: number[][] };
const buildAtoms = (): Atoms => { const root = new THREE.Group(), grid: THREE.Vector3[] = [], S = 0.3;
  for (let z = 0; z < 4; z++) for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) grid.push(v3((x - 2.5) * S, (y - 2) * S, (z - 1.5) * S));
  const balls = new THREE.InstancedMesh(sphere(0.12, 40, 28), new THREE.MeshPhysicalMaterial({ color: "#dfe6ee", roughness: 0.12, metalness: 0.9, clearcoat: 1, clearcoatRoughness: 0.06 }), grid.length);
  balls.frustumCulled = false; balls.castShadow = true; root.add(balls);
  const r = rand(2700), seeds = grid.map(() => Array.from({ length: 9 }, () => r()));
  return { root, balls, grid, seeds }; };
/** the atoms at a state: heat 0..1 widens the jiggle; melt 0..1 loosens the order into a jumbled, flowing crowd */
export const poseAtoms = (a: Atoms, f: number, heat: number, melt: number) => {
  const m = new THREE.Matrix4(), p = v3(), amp = 0.012 + 0.03 * heat;
  a.grid.forEach((g, i) => { const s = a.seeds[i], t = f * (0.35 + 0.4 * heat);
    p.set(g.x + amp * Math.sin(t * (1 + s[0]) + s[1] * TAU), g.y + amp * Math.sin(t * (1.1 + s[2]) + s[3] * TAU), g.z + amp * Math.sin(t * (0.9 + s[4]) + s[5] * TAU));
    const fl = f * 0.03;
    p.x += melt * (0.3 * Math.sin(fl * (1 + s[6]) + s[7] * TAU) + 0.18 * Math.sin(fl * 2.3 + s[8] * 9 + g.y * 3));
    p.y += melt * (0.22 * Math.sin(fl * (1.2 + s[7]) + s[6] * TAU) - 0.25 * (g.y + 0.6) * 0.5);
    p.z += melt * 0.22 * Math.sin(fl * (0.8 + s[8]) + s[0] * TAU);
    m.makeTranslation(p.x, p.y, p.z); a.balls.setMatrixAt(i, m); });
  a.balls.instanceMatrix.needsUpdate = true; };

// ---------------------------------------------------------------- DISPLAYS, EXPANSION, COOLER
export type Display = { root: THREE.Group; blob: Blob };
const buildDisplay = (base: string, melt: number, seed: number): Display => { const root = new THREE.Group();
  const b = mesh(cyl(0.42, 0.46, 0.2, 48), glossy(base, 0.25)); b.position.y = 0.1; root.add(b);
  const ring = mesh(new THREE.TorusGeometry(0.42, 0.02, 10, 64), metal("#f2f4f8", 0.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; root.add(ring);
  const jar = mesh(cyl(0.38, 0.38, 0.75, 48, ), glassMat(0.15)); jar.position.y = 0.2 + 0.375; root.add(jar);
  const dome = mesh(new THREE.SphereGeometry(0.38, 48, 16, 0, TAU, 0, Math.PI / 2), glassMat(0.15)); dome.position.y = 0.95; root.add(dome);
  const knob = mesh(sphere(0.05, 16, 12), metal("#f2f4f8", 0.2)); knob.position.y = 1.35; root.add(knob);
  const blob = buildBlob(seed); blob.set(melt, 0); const s = melt > 0.5 ? 0.17 : 0.15; blob.mesh.scale.setScalar(s); blob.mesh.position.y = 0.2 - blob.bottom() * s + 0.005; root.add(blob.mesh);
  shadowAll(root); return { root, blob }; };
export type Expand = { root: THREE.Group; arrows: THREE.Group[]; ring: THREE.Mesh; divider: THREE.Mesh };
const buildExpand = (): Expand => { const root = new THREE.Group(), arrows: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const tr = mesh(new THREE.PlaneGeometry(0.22, 0.035), add("#ffe680", 0.6)); tr.position.x = -0.11; g.add(tr);
    const head = mesh(new THREE.ConeGeometry(0.04, 0.09, 16), glow("#ffe680", 1.8)); head.rotation.z = -Math.PI / 2; head.position.x = 0.03; g.add(head); root.add(g); arrows.push(g); }
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * TAU; pts.push(v3(Math.cos(a), 0, Math.sin(a))); }
  const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: "#9feaff", dashSize: 0.08, gapSize: 0.06, transparent: true, opacity: 0.9 })) as unknown as THREE.Mesh; (ring as unknown as THREE.Line).computeLineDistances(); root.add(ring);
  const divider = mesh(new THREE.PlaneGeometry(0.02, 1.4), glow("#ffffff", 1.4)); root.add(divider);
  return { root, arrows, ring, divider }; };
export type Cooler = { root: THREE.Group; frost: THREE.Mesh[]; mist: THREE.InstancedMesh; light: THREE.PointLight; thermo: Thermo };
const FROST = dataTex(256, 256, (d) => { const r = rand(2800); for (let i = 0; i < 256 * 256; i++) d.set([255, 255, 255, 0], i * 4);
  for (let k = 0; k < 900; k++) { const x0 = r() * 256, y0 = r() * 256, rad = 1 + r() * 4, a = 120 + r() * 120; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const dd = Math.hypot(x, y); if (dd > rad) continue; const X = Math.floor(x0 + x + 256) % 256, Y = Math.floor(y0 + y + 256) % 256, i = (Y * 256 + X) * 4; d[i + 3] = Math.min(255, d[i + 3] + a * (1 - dd / rad)); } }
  for (let y = 0; y < 256; y++) { const k = Math.max(0, (y - 140) / 116); for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4; d[i + 3] = Math.min(255, d[i + 3] * (0.35 + 0.65 * k) + 40 * k); } } });
const buildCooler = (): Cooler => { const root = new THREE.Group();
  const base = mesh(rbox(1.5, 0.2, 1.1, 0.06), glossy("#dfe8f5", 0.3)); base.position.y = 0.1; root.add(base);
  const strip = mesh(new THREE.PlaneGeometry(1.2, 0.04), glow("#7fd4ff", 1.6)); strip.position.set(0, 0.1, 0.556); root.add(strip);
  const glass = mesh(rbox(1.4, 1.0, 1.0, 0.06), glassMat(0.12, "#d8f2ff")); glass.position.y = 0.2 + 0.5; root.add(glass);
  const lid = mesh(rbox(1.5, 0.1, 1.1, 0.04), glossy("#dfe8f5", 0.3)); lid.position.y = 1.25; root.add(lid);
  const frost: THREE.Mesh[] = [];
  for (const [x, z, ry, w] of [[0, 0.505, 0, 1.4], [0.705, 0, Math.PI / 2, 1.0], [-0.705, 0, -Math.PI / 2, 1.0]]) { const fm = new THREE.MeshBasicMaterial({ map: FROST, transparent: true, opacity: 0, depthWrite: false, color: "#f4fbff" }); const fr = mesh(new THREE.PlaneGeometry(w, 1.0), fm); fr.position.set(x, 0.7, z); fr.rotation.y = ry; root.add(fr); frost.push(fr); }
  const mist = new THREE.InstancedMesh(sphere(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.18, depthWrite: false }), 24); mist.frustumCulled = false; root.add(mist);
  const light = new THREE.PointLight("#5fb8ff", 0, 3, 1.4); light.position.set(0, 1.0, 0); root.add(light);
  const thermo = buildThermo(); thermo.root.position.set(0.95, 0.2, 0.3); thermo.root.scale.setScalar(0.8); thermo.liquid.color.set("#5fd0ff").multiplyScalar(1.3); root.add(thermo.root);
  shadowAll(root); return { root, frost, mist, light, thermo }; };

// ---------------------------------------------------------------- THE CIRCUIT CITY
const TRACES = (() => { const W = 512, r = rand(2900), d = new Uint8Array(W * W * 4), e = new Uint8Array(W * W * 4);
  for (let i = 0; i < W * W; i++) { d.set([16, 92, 62, 255], i * 4); e.set([0, 0, 0, 255], i * 4); }
  const dot = (x: number, y: number, rad: number, c: number[]) => { for (let yy = -rad; yy <= rad; yy++) for (let xx = -rad; xx <= rad; xx++) { if (xx * xx + yy * yy > rad * rad) continue; const X = (x + xx + W) % W, Y = (y + yy + W) % W, i = (Y * W + X) * 4; d.set(c, i); e.set([255, 200, 90, 255], i); } };
  for (let k = 0; k < 70; k++) { let x = Math.floor(r() * W), y = Math.floor(r() * W); const len = 40 + Math.floor(r() * 160); let dx = r() < 0.5 ? 1 : 0, dy = 1 - dx; if (r() < 0.5) { dx = -dx; dy = -dy; }
    for (let s = 0; s < len; s++) { dot(x, y, 2, [214, 170, 80, 255]); x += dx; y += dy; if (s % 40 === 39 && r() < 0.5) { const t = dx; dx = dx ? 0 : (r() < 0.5 ? 1 : -1); dy = t ? (r() < 0.5 ? 1 : -1) : 0; } }
    dot(x, y, 5, [230, 190, 100, 255]); }
  const mk = (a: Uint8Array<ArrayBuffer>, srgb: boolean) => { const t = new THREE.DataTexture(a, W, W, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.repeat.set(3, 3); t.needsUpdate = true; return t; };
  return { map: mk(d, true), emit: mk(e, true) }; })();
const WAFER = dataTex(256, 256, (d) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const grid = (x % 22 < 2 || y % 22 < 2) ? 0.55 : 1, c = [190 * grid, 200 * grid, 225 * grid]; d.set([c[0], c[1], c[2], 255], (y * 256 + x) * 4); } });
export type Circuit = { root: THREE.Group; boardMat: THREE.MeshStandardMaterial; leds: THREE.Mesh[]; ledHalos: THREE.Mesh[]; wafers: THREE.Group[] };
export const CHIPS: [number, number, number, number, number][] = [[-1.6, -1.2, 0.9, 0.55, 0.7], [1.5, -1.6, 0.8, 0.8, 0.9], [-1.2, -3.4, 1.1, 1.0, 0.8], [1.3, -4.0, 0.9, 1.3, 0.9], [-2.6, -2.4, 0.7, 0.45, 0.7], [2.6, -2.9, 0.8, 0.65, 0.8], [0.1, -5.8, 1.4, 1.6, 1.0], [-2.3, -5.2, 0.9, 0.9, 0.9], [2.4, -5.4, 0.9, 1.1, 0.8]];
const buildCircuit = (): Circuit => { const root = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({ map: TRACES.map, emissiveMap: TRACES.emit, emissive: new THREE.Color("#ffc65a"), emissiveIntensity: 0.6, roughness: 0.5, metalness: 0.1 });
  const board = mesh(new THREE.PlaneGeometry(16, 16), boardMat); board.rotation.x = -Math.PI / 2; board.position.z = -3; board.receiveShadow = true; root.add(board);
  const chipMat = glossy("#1b1d26", 0.25), pinMat = metal("#d9dde6", 0.25), logo = glossy("#2c2f3d", 0.35);
  for (const [x, z, w, h, d] of CHIPS) { const c = mesh(rbox(w, h, d, 0.04), chipMat); c.position.set(x, h / 2, z); root.add(c);
    const top = mesh(new THREE.CircleGeometry(0.06, 16), logo); top.rotation.x = -Math.PI / 2; top.position.set(x - w * 0.3, h + 0.002, z - d * 0.3); root.add(top);
    const n = Math.max(3, Math.floor(d / 0.14)); for (const sx of [-1, 1]) for (let k = 0; k < n; k++) { const p = mesh(new THREE.BoxGeometry(0.1, 0.05, 0.05), pinMat); p.position.set(x + sx * (w / 2 + 0.04), 0.03, z - d / 2 + (k + 0.5) * (d / n)); root.add(p); } }
  const cols = ["#ff4d6d", "#4dff88", "#4da6ff", "#ffd84d", "#c77dff", "#4dfff0"], leds: THREE.Mesh[] = [], ledHalos: THREE.Mesh[] = [];
  const r = rand(2950);
  for (let i = 0; i < 26; i++) { let x = 0, z = 0; do { x = (r() - 0.5) * 7; z = -0.4 - r() * 7; } while (Math.abs(x) < 0.55 || CHIPS.some(([cx, cz, w, , d]) => Math.abs(x - cx) < w / 2 + 0.25 && Math.abs(z - cz) < d / 2 + 0.25));
    const col = cols[i % cols.length], body = mesh(new THREE.CapsuleGeometry(0.07, 0.12, 6, 16), new THREE.MeshPhysicalMaterial({ color: col, emissive: new THREE.Color(col), emissiveIntensity: 1.2, roughness: 0.1, transmission: 0, clearcoat: 1, toneMapped: false })); body.position.set(x, 0.14, z); root.add(body); leds.push(body);
    const legs = mesh(new THREE.BoxGeometry(0.1, 0.06, 0.02), pinMat); legs.position.set(x, 0.03, z); root.add(legs);
    const h = haloCard(col, 0.7, 0.45); h.position.set(x, 0.18, z); root.add(h); ledHalos.push(h); }
  const wafers: THREE.Group[] = [];
  for (const [x, z, ry] of [[-3.2, -4.0, 0.5], [3.3, -3.6, -0.5], [0.0, -8.0, 0]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g);
    const disk = mesh(cyl(0.9, 0.9, 0.03, 64), new THREE.MeshPhysicalMaterial({ map: WAFER, metalness: 0.9, roughness: 0.18, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 800], clearcoat: 1 })); disk.rotation.x = Math.PI / 2; disk.position.y = 1.0; g.add(disk);
    const stand = mesh(rbox(0.5, 0.12, 0.3, 0.03), glossy("#e9eef5", 0.3)); stand.position.y = 0.06; g.add(stand); const post = mesh(cyl(0.03, 0.03, 0.2, 12), metal("#d9dde6", 0.3)); post.position.y = 0.16; g.add(post); wafers.push(g); }
  shadowAll(root); return { root, boardMat, leds, ledHalos, wafers }; };

// ---------------------------------------------------------------- THE LAB
const TILES = dataTex(256, 256, (d) => { const a = new THREE.Color("#2fb7ad"), b = new THREE.Color("#55d0c4"), c = new THREE.Color(), r = rand(3000);
  const shade = Array.from({ length: 64 }, () => r());
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const tx = Math.floor(x / 32), ty = Math.floor(y / 32), grout = x % 32 < 2 || y % 32 < 2;
    c.copy(a).lerp(b, 0.25 + 0.35 * shade[(ty * 8 + tx) % 64]); if (grout) c.set("#c9f2ec"); d.set([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255], (y * 256 + x) * 4); } }, false);
const buildLab = () => { const root = new THREE.Group();
  const bench = mesh(rbox(14, 0.3, 7, 0.06), glossy("#f3f5f9", 0.22)); bench.position.set(0, -0.15, -0.5); bench.receiveShadow = true; root.add(bench);
  const edge = mesh(new THREE.BoxGeometry(14, 0.06, 0.02), glossy("#18b3a6", 0.3)); edge.position.set(0, -0.06, 3.01); root.add(edge);
  TILES.repeat.set(6, 3); const wallMat = new THREE.MeshStandardMaterial({ map: TILES, roughness: 0.55 }); TILES.colorSpace = THREE.SRGBColorSpace;
  const wall = mesh(new THREE.PlaneGeometry(16, 8), wallMat); wall.position.set(0, 3.6, -4); wall.receiveShadow = true; root.add(wall);
  const flaskCols = ["#ff5d8f", "#ffd23f", "#5fd0ff", "#9d7bff", "#7dff9a", "#ff9a4a"], r = rand(3100);
  for (const [y, x0, x1] of [[1.3, -5.5, 5.5], [2.5, -5.5, 5.5]]) { const sh = mesh(rbox(x1 - x0, 0.08, 0.5, 0.02), glossy("#f6f7fb", 0.3)); sh.position.set((x0 + x1) / 2, y, -3.72); root.add(sh);
    for (let x = x0 + 0.4; x < x1 - 0.3; x += 0.45 + r() * 0.35) { const col = flaskCols[Math.floor(r() * flaskCols.length)], kind = r(), g = new THREE.Group(); g.position.set(x, y + 0.04, -3.7 + (r() - 0.5) * 0.15); root.add(g);
      if (kind < 0.5) { const b = mesh(sphere(0.16, 24, 16), glassMat(0.3)); b.position.y = 0.16; g.add(b); const liq = mesh(new THREE.SphereGeometry(0.15, 24, 16, 0, TAU, Math.PI * 0.45, Math.PI * 0.55), new THREE.MeshPhysicalMaterial({ color: col, emissive: new THREE.Color(col), emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.85 })); liq.position.y = 0.16; g.add(liq); const neck = mesh(cyl(0.04, 0.04, 0.18, 16), glassMat(0.3)); neck.position.y = 0.38; g.add(neck); }
      else { const t = mesh(cyl(0.08, 0.08, 0.36, 20), glassMat(0.3)); t.position.y = 0.18; g.add(t); const liq = mesh(cyl(0.072, 0.072, 0.2, 20), new THREE.MeshPhysicalMaterial({ color: col, emissive: new THREE.Color(col), emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.85 })); liq.position.y = 0.1; g.add(liq); } } }
  const bokeh = new THREE.Group(); root.add(bokeh);
  for (let i = 0; i < 16; i++) { const h = haloCard(flaskCols[i % flaskCols.length], 0.6 + r() * 0.8, 0.18 + r() * 0.12); h.position.set((r() - 0.5) * 11, 0.9 + r() * 2.6, -3.5); bokeh.add(h); }
  return root; };

// ---------------------------------------------------------------- THE WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; cool: THREE.PointLight;
  mike: Mike; lab: THREE.Group; tray: THREE.Group; nugget: Blob; pouches: Pouch[]; bath: Bath; thermo: Thermo; hand: Hand; magnifier: THREE.Group; atoms: Atoms; platform: THREE.Group;
  displays: Display[]; expand: Expand; cooler: Cooler; circuit: Circuit; sparkles: THREE.Group; confetti: THREE.InstancedMesh };
export const buildWorld = (_env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.6); key.position.set(4, 7, 5); scene.add(key, key.target); softShadows(key, { size: 4, mapSize: 2048, far: 40 });
  const rimA = new THREE.DirectionalLight("#ff9ad5", 1.6); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.4); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#e6f6ff", "#3a6a7a", 0.9); scene.add(fill);
  const warm = new THREE.PointLight("#ffb35a", 0, 3, 1.6), cool = new THREE.PointLight("#7fc8ff", 0, 3, 1.6); scene.add(warm, cool);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const lab = buildLab(); scene.add(lab);
  const tray = buildTray(); scene.add(tray);
  const nugget = buildBlob(0); scene.add(nugget.mesh);
  const pouches = [buildPouch(1), buildPouch(2)]; pouches.forEach((p) => scene.add(p.root));
  const bath = buildBath(); scene.add(bath.root);
  const thermo = buildThermo(); scene.add(thermo.root);
  const hand = buildHand(); scene.add(hand.root);
  const magnifier = buildMagnifier(); scene.add(magnifier);
  const atoms = buildAtoms(); scene.add(atoms.root);
  const platform = buildPlatform(); scene.add(platform);
  const displays = [buildDisplay("#ff8a3d", 0, 5), buildDisplay("#c04bff", 1, 6)]; displays.forEach((d) => scene.add(d.root));
  const expand = buildExpand(); scene.add(expand.root);
  const cooler = buildCooler(); scene.add(cooler.root);
  const circuit = buildCircuit(); scene.add(circuit.root);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.08), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), 120); confetti.frustumCulled = false;
  { const r = rand(3200), c = new THREE.Color(), cols = ["#ffd23f", "#ff5d8f", "#5fd0ff", "#7dff9a", "#c77dff"]; for (let i = 0; i < 120; i++) confetti.setColorAt(i, c.set(cols[Math.floor(r() * cols.length)])); }
  scene.add(confetti);
  return { scene, key, rimA, rimB, fill, warm, cool, mike, lab, tray, nugget, pouches, bath, thermo, hand, magnifier, atoms, platform, displays, expand, cooler, circuit, sparkles, confetti };
};
export type Name = "mike" | "lab" | "tray" | "nugget" | "pouch0" | "pouch1" | "bath" | "thermo" | "hand" | "magnifier" | "atoms" | "platform" | "display0" | "display1" | "expand" | "cooler" | "circuit" | "sparkles" | "confetti";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, lab: w.lab, tray: w.tray, nugget: w.nugget.mesh, pouch0: w.pouches[0].root, pouch1: w.pouches[1].root, bath: w.bath.root, thermo: w.thermo.root, hand: w.hand.root, magnifier: w.magnifier,
    atoms: w.atoms.root, platform: w.platform, display0: w.displays[0].root, display1: w.displays[1].root, expand: w.expand.root, cooler: w.cooler.root, circuit: w.circuit.root, sparkles: w.sparkles, confetti: w.confetti };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k as Name);
};
