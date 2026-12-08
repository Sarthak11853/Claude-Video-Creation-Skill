// THE WORLD of "Antarctica Is the World's Largest Desert!", built LOW-POLY: every surface is a triangle mesh
// flat-shaded facet by facet (MeshLambert, flatShading, one colour per triangle, a little jitter in each
// facet's tone), lit by one low sun and a sky ambient, hazed toward the horizon. No textures, no gloss, no
// soft gradients on any object: the triangulation is the texture.
//
//   dunes      the Sahara: a jittered heightfield of crescent ridges (gentle stoss, steep lee), Mike's dune
//              crest under the origin
//   ice        the polar plateau: a nearly flat heightfield with low swells, far nunataks with dark rock
//   globe      an icosphere coloured from Natural Earth coastlines (geoData.ts): ocean, ice, desert, green;
//              Antarctica is its own raised mesh with walls, so it can rise out of the globe
//   maps       Antarctica and Africa (the Sahara region lit gold) as slabs on ONE Lambert azimuthal
//              equal-area scale, 1 unit = 1000 km: areas on the floor are true to each other
//   diorama, pod, cylinder, chambers, layers, platform, iceWall, waterGlobe: the explainer props
//   Mike       buildMike() re-made in facets: spheres become icospheres, tori and cylinders lose segments,
//              glossy paint becomes flat matte colour, glows stay flat, the soft shadow is a 9-sided disc
import * as THREE from "three";
import type { Env } from "./core";
import { rand } from "../three-core/stage";
import { softShadows } from "../three-core/look";
import { buildMike, type Mike } from "./jonathanWorld";
import { AFRICA, ANTARCTICA_FULL, LAND, type Ring } from "./geoData";

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const flat = (color: THREE.ColorRepresentation, o: { emissive?: THREE.ColorRepresentation; ei?: number; opacity?: number; side?: THREE.Side } = {}) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: o.emissive ?? "#000000", emissiveIntensity: o.ei ?? 1, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, depthWrite: o.opacity === undefined, side: o.side ?? THREE.FrontSide });
export const glowFlat = (color: THREE.ColorRepresentation, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); x.castShadow = true; x.receiveShadow = true; return x; };
const ico = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d);

// ---------------------------------------------------------------- faceted geometry
/** Per-face colours: every triangle gets one colour, from its centroid and its normal. Non-indexed. */
const colourFaces = (g: THREE.BufferGeometry, col: (c: THREE.Vector3, n: THREE.Vector3, i: number) => THREE.Color) => {
  const geo = g.index ? g.toNonIndexed() : g, p = geo.attributes.position, cols = new Float32Array(p.count * 3);
  const a = v3(), b = v3(), c = v3(), n = v3(), m = v3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(c, b).cross(m.subVectors(a, b)).normalize(); m.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    const k = col(m, n, i / 3); for (let j = 0; j < 3; j++) cols.set([k.r, k.g, k.b], (i + j) * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals(); return geo;
};
type GridOpts = { x0: number; x1: number; z0: number; z1: number; cols: number; rows: number; grow?: number; jit?: number; seed: number;
  h: (x: number, z: number) => number; col: (c: THREE.Vector3, n: THREE.Vector3, r: () => number) => THREE.Color };
/** A jittered heightfield; rows widen with distance (grow per row) so far facets stay about the size of near ones on screen. */
export const facetGrid = (o: GridOpts) => {
  const r = rand(o.seed), grow = o.grow ?? 1, jit = o.jit ?? 0.32, steps: number[] = [];
  for (let j = 0; j < o.rows; j++) steps.push(grow ** j);
  const tot = steps.reduce((s, x) => s + x, 0), zs = [o.z1]; let acc = 0; for (const s of steps) { acc += s; zs.push(o.z1 - ((o.z1 - o.z0) * acc) / tot); }
  const P: THREE.Vector3[][] = [];
  for (let j = 0; j <= o.rows; j++) { const row: THREE.Vector3[] = []; for (let i = 0; i <= o.cols; i++) {
    const dx = (o.x1 - o.x0) / o.cols, dz = j < o.rows ? zs[j] - zs[j + 1] : zs[j - 1] - zs[j], edge = i === 0 || i === o.cols || j === 0 || j === o.rows;
    const x = o.x0 + dx * i + (edge ? 0 : (r() - 0.5) * jit * dx * 2), z = zs[j] + (edge ? 0 : (r() - 0.5) * jit * dz * 2);
    row.push(v3(x, o.h(x, z), z)); } P.push(row); }
  const pos: number[] = [];
  for (let j = 0; j < o.rows; j++) for (let i = 0; i < o.cols; i++) {
    const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i], d = P[j + 1][i + 1], flip = r() < 0.5;
    const tris = flip ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]];   // counter-clockwise from above: faces point up
    for (const t of tris) for (const q of t) pos.push(q.x, q.y, q.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const rc = rand(o.seed + 1);
  return colourFaces(g, (c, n) => o.col(c, n, rc));
};
const vtx = (m: THREE.MeshLambertMaterial) => { m.vertexColors = true; return m; };
const C = (h: string) => new THREE.Color(h);
const jitter = (c: THREE.Color, r: () => number, k = 0.06) => c.clone().multiplyScalar(1 - k / 2 + k * r());

// ---------------------------------------------------------------- the Sahara
const frac = (x: number) => x - Math.floor(x);
const hash2 = (x: number, y: number) => frac(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453);
export const duneH = (x: number, z: number) => {
  const warp = 0.9 * Math.sin(x * 0.045 + 1.2) + 0.7 * Math.sin(z * 0.038 + 0.4), u = (x * 0.82 + z * 0.57) * 0.085 + warp;
  const p = frac(u), prof = p < 0.74 ? (p / 0.74) ** 1.5 : ((1 - p) / 0.26) ** 1.2;
  const amp = (3.0 + 1.4 * Math.sin(x * 0.03 + z * 0.021)) * (1 + Math.max(0, -z - 30) * 0.02);
  const own = 3.1 * Math.exp(-((x / 9) ** 2)) * Math.max(0, 1 - Math.abs(z * 0.85 + x * 0.12) / 5.5) ** 1.3;   // Mike's crest at the origin
  return Math.max(amp * prof * Math.min(1, 0.4 + Math.hypot(x, z) / 18), own);
};
const SAND_LIT = C("#f6c27a"), SAND = C("#e7a45d"), SAND_DEEP = C("#c97a48");
const duneCol = (c: THREE.Vector3, n: THREE.Vector3, r: () => number) => jitter(SAND.clone().lerp(n.y > 0.93 ? SAND_LIT : SAND_DEEP, n.y > 0.93 ? 0.4 : 0.25).lerp(SAND_LIT, Math.min(0.3, c.y * 0.05)), r, 0.07);

// ---------------------------------------------------------------- the ice
export const iceH = (x: number, z: number) => 0.35 * Math.sin(x * 0.06 + 0.7) * Math.cos(z * 0.05) + 0.22 * Math.sin(x * 0.17 + z * 0.11) + 0.12 * Math.sin(x * 0.5 - z * 0.37);
const ICE = C("#eef6ff"), ICE_SHADE = C("#bcd6f3"), ICE_BLUE = C("#8db7e8");
const iceCol = (c: THREE.Vector3, n: THREE.Vector3, r: () => number) => jitter(ICE.clone().lerp(ICE_SHADE, Math.min(1, (1 - n.y) * 6)).lerp(ICE_BLUE, Math.max(0, -c.y) * 0.3), r, 0.05);
const ROCK = C("#4a4f6e"), SNOW = C("#f4f8ff");
const mountain = (seed: number, cx: number, cz: number, w: number, d: number, hgt: number) => {
  const r = rand(seed), peaks = Array.from({ length: 4 }, () => [cx + (r() - 0.5) * w * 0.7, cz + (r() - 0.5) * d * 0.4, hgt * (0.55 + 0.45 * r())]);
  return facetGrid({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, cols: 14, rows: 6, seed, jit: 0.4,
    h: (x, z) => Math.max(-1, ...peaks.map(([px, pz, ph]) => ph * (1 - Math.hypot((x - px) / (w * 0.28), (z - pz) / (d * 0.5))))),
    col: (c, n, rr) => jitter(n.y > 0.72 ? SNOW : n.y > 0.5 ? SNOW.clone().lerp(ROCK, 0.45) : ROCK, rr, 0.08) });
};

/** the finale's ground: dunes to the left of a seam at x = 0, the ice sheet to the right */
export const splitH = (x: number, z: number) => { const k = Math.min(1, Math.max(0, (-x - 0.8) / 6)); return x < 0 ? k * 0.32 * duneH(x * 1.1 - 26, z * 1.1 + 6) + (1 - k) * 0.1 : iceH(x, z) * Math.min(1, x / 3) + 0.1 * (1 - Math.min(1, x / 3)); };

// ---------------------------------------------------------------- the globe
const inRing = (lon: number, lat: number, ring: Ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) c = !c; } return c; };
const LAND_BOX = LAND.map((r) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of r) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [a, b, c, d]; });
export const isLand = (lon: number, lat: number) => lat < -80 || LAND.some((r, i) => { const [a, b, c, d] = LAND_BOX[i]; return lon >= a && lon <= b && lat >= c && lat <= d && inRing(lon, lat, r); });
/** lon/lat of a point on the unit sphere: north is +y, lon 0 is +x, lon 90E is -z */
const lonLat = (p: THREE.Vector3): [number, number] => { const q = p.clone().normalize(); return [Math.atan2(-q.z, q.x) / RAD, Math.asin(q.y) / RAD]; };
export const fromLonLat = (lon: number, lat: number, r = 1) => v3(r * Math.cos(lat * RAD) * Math.cos(lon * RAD), r * Math.sin(lat * RAD), -r * Math.cos(lat * RAD) * Math.sin(lon * RAD));
export const isSahara = (lon: number, lat: number) => lat >= 16 && lat <= 30.5 && lon >= -17.5 && lon <= 34;
const OCEAN = C("#2d78cf"), OCEAN_DEEP = C("#215fae"), GREEN = C("#6dae54"), GREEN_DRY = C("#b5b35c"), DESERT = C("#f0b866"), TUNDRA = C("#9fb38c"), POLAR = C("#f3f8ff");
const landColour = (lon: number, lat: number) => {
  if (lat < -58 || (lat > 59 && lon > -75 && lon < -10)) return POLAR;
  if (isSahara(lon, lat) || (lon > 34 && lon < 60 && lat > 13 && lat < 31) || (lon > 118 && lon < 146 && lat > -32 && lat < -19) || (lon > 52 && lon < 75 && lat > 24 && lat < 40)) return DESERT;
  if (Math.abs(lat) > 60) return TUNDRA;
  if (Math.abs(lat) < 12) return GREEN.clone().multiplyScalar(0.85);
  return Math.abs(lat) < 35 ? GREEN_DRY : GREEN;
};
export type Globe = { root: THREE.Group; ball: THREE.Mesh; ant: THREE.Mesh; setRise: (k: number) => void; saharaGlow: THREE.Mesh };
const buildGlobe = (): Globe => {
  const root = new THREE.Group(), r = rand(901);
  const base = new THREE.IcosahedronGeometry(1, 22);
  const antPos: number[] = [];
  const g = colourFaces(base, (c) => { const [lon, lat] = lonLat(c); const land = isLand(lon, lat);
    return jitter(land ? landColour(lon, lat) : OCEAN.clone().lerp(OCEAN_DEEP, 0.5 + 0.5 * Math.sin(lon * 0.07 + lat * 0.05)), r, 0.08); });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 3) { const c = v3(); for (let j = 0; j < 3; j++) c.add(v3().fromBufferAttribute(p, i + j)); const [lon, lat] = lonLat(c);
    if (lat < -60 && isLand(lon, lat)) for (let j = 0; j < 3; j++) antPos.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); }
  const ball = mesh(g, vtx(flat("#ffffff"))); root.add(ball);
  // Antarctica: its top faces, plus walls along every edge it does not share with itself
  const top = antPos.slice(), key = (x: number, y: number, z: number) => `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`, edges = new Map<string, number>();
  for (let i = 0; i < top.length; i += 9) for (let e = 0; e < 3; e++) { const a = i + e * 3, b = i + ((e + 1) % 3) * 3, ka = key(top[a], top[a + 1], top[a + 2]), kb = key(top[b], top[b + 1], top[b + 2]); const k = ka < kb ? ka + "|" + kb : kb + "|" + ka; edges.set(k, (edges.get(k) ?? 0) + 1); }
  const wall: number[] = [];
  for (let i = 0; i < top.length; i += 9) for (let e = 0; e < 3; e++) { const a = i + e * 3, b = i + ((e + 1) % 3) * 3, ka = key(top[a], top[a + 1], top[a + 2]), kb = key(top[b], top[b + 1], top[b + 2]); if (edges.get(ka < kb ? ka + "|" + kb : kb + "|" + ka) !== 1) continue;
    const A = v3(top[a], top[a + 1], top[a + 2]), Bv = v3(top[b], top[b + 1], top[b + 2]), A0 = A.clone().multiplyScalar(0.94), B0 = Bv.clone().multiplyScalar(0.94);
    wall.push(...A.toArray(), ...A0.toArray(), ...Bv.toArray(), ...Bv.toArray(), ...A0.toArray(), ...B0.toArray()); }
  const ag = new THREE.BufferGeometry(); ag.setAttribute("position", new THREE.Float32BufferAttribute([...top, ...wall], 3));
  const ra = rand(902), antG = colourFaces(ag, (c, n) => jitter(n.dot(c.clone().normalize()) > 0.6 ? POLAR : C("#a8c8ee"), ra, 0.07));
  const ant = mesh(antG, vtx(flat("#ffffff", { side: THREE.DoubleSide }))); root.add(ant);
  const setRise = (k: number) => { ant.scale.setScalar(1 + 0.004 + 0.09 * k); };
  setRise(0);
  // a faint gold glow cap over the Sahara for the transition
  const saharaGlow = new THREE.Mesh(new THREE.CircleGeometry(0.24, 9), new THREE.MeshBasicMaterial({ color: "#ffcf6a", transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false, fog: false }));
  saharaGlow.position.copy(fromLonLat(10, 23, 1.02)); saharaGlow.lookAt(fromLonLat(10, 23, 3)); root.add(saharaGlow);
  return { root, ball, ant, setRise, saharaGlow };
};

// ---------------------------------------------------------------- the equal-area maps
const R_KM = 6371;
const laea = (lon0: number, lat0: number) => ([lo, la]: [number, number]): [number, number] => {
  const l = lo * RAD, p = la * RAD, l0 = lon0 * RAD, p0 = lat0 * RAD, k = Math.sqrt(2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l - l0)));
  return [R_KM * k * Math.cos(p) * Math.sin(l - l0) / 1000, R_KM * k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l - l0)) / 1000];
};
/** Sutherland-Hodgman against a lon/lat rectangle: the Sahara region is Africa inside its latitude band */
const clipRect = (ring: Ring, x0: number, x1: number, y0: number, y1: number): Ring => {
  let out = ring.slice();
  const edges: [(p: [number, number]) => boolean, (a: [number, number], b: [number, number]) => [number, number]][] = [
    [(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]], [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]], [(p) => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]]];
  for (const [inside, cut] of edges) { const inp = out; out = []; for (let i = 0; i < inp.length; i++) { const cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
    if (inside(cur)) { if (!inside(prev)) out.push(cut(prev, cur)); out.push(cur); } else if (inside(prev)) out.push(cut(prev, cur)); } }
  return out;
};
const slab = (pts: [number, number][], depth: number, col: (c: THREE.Vector3, n: THREE.Vector3, r: () => number) => THREE.Color, seed: number) => {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2);
  const r = rand(seed); return mesh(colourFaces(g, (c, n) => col(c, n, r)), vtx(flat("#ffffff")));
};
export const shapeArea = (pts: [number, number][]) => { let a = 0; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a) / 2; };
export type Maps = { root: THREE.Group; antarctica: THREE.Mesh; africa: THREE.Mesh; sahara: THREE.Mesh; floor: THREE.Mesh; areas: { antarctica: number; sahara: number } };
const buildMaps = (): Maps => {
  const root = new THREE.Group();
  const antP = ANTARCTICA_FULL.map(laea(0, -90)), afP = AFRICA.map(laea(17, 2)), saP = clipRect(AFRICA, -17.5, 34, 16, 30.5).map(laea(17, 2));
  const antarctica = slab(antP, 0.12, (c, n, r) => jitter(n.y > 0.5 ? POLAR : C("#9cc0ea"), r, 0.06), 911); antarctica.position.set(0, 0, -4.3);
  const africa = slab(afP, 0.08, (c, n, r) => jitter(n.y > 0.5 ? C("#8fbf6a") : C("#5f8a4a"), r, 0.08), 912); africa.position.set(0.3, 0, 4.25);
  const sahara = slab(saP, 0.13, (c, n, r) => jitter(n.y > 0.5 ? DESERT : C("#c9853f"), r, 0.07), 913); sahara.position.set(0.3, 0, 4.25);
  const floor = mesh(facetGrid({ x0: -20, x1: 20, z0: -26, z1: 20, cols: 22, rows: 24, seed: 914, jit: 0.3, h: () => 0, col: (c, n, r) => jitter(C("#2c5f9e"), r, 0.08) }), vtx(flat("#ffffff")));
  floor.position.y = -0.02; root.add(floor, antarctica, africa, sahara);
  return { root, antarctica, africa, sahara, floor, areas: { antarctica: shapeArea(antP), sahara: shapeArea(saP) } };
};

// ---------------------------------------------------------------- props
export type Diorama = { root: THREE.Group; sand: THREE.Group; ice: THREE.Group; clouds: THREE.Mesh[] };
const plinth = (col: string) => { const g = new THREE.CylinderGeometry(1.05, 1.15, 0.5, 6); return mesh(g, flat(col)); };
const cloudPuff = (seed: number) => { const r = rand(seed), parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) { const s = 0.28 + 0.16 * r(); const g = ico(s, 1); g.translate((i - 2) * 0.26, 0.06 * Math.sin(i * 2.1) + (i === 2 ? 0.1 : 0), (r() - 0.5) * 0.15); parts.push(g.index ? g.toNonIndexed() : g); }
  const pos: number[] = []; for (const g of parts) pos.push(...Array.from(g.attributes.position.array as Float32Array));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return mesh(g, flat("#f4f8ff")); };
const buildDiorama = (): Diorama => {
  const root = new THREE.Group(), sand = new THREE.Group(), ice = new THREE.Group();
  const ps = plinth("#3a4c7a"); ps.position.y = 0.25; sand.add(ps);
  const pi = plinth("#3a4c7a"); pi.position.y = 0.25; ice.add(pi);
  const hex = (x: number, z: number) => { const a = Math.atan2(z, x), k = Math.cos(Math.PI / 6) / Math.cos(((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); return Math.hypot(x, z) <= 0.98 * k; };
  const mini = (h: (x: number, z: number) => number, col: GridOpts["col"], seed: number) => {
    const m = mesh(facetGrid({ x0: -1, x1: 1, z0: -1, z1: 1, cols: 12, rows: 12, seed, jit: 0.3, h: (x, z) => (hex(x, z) ? h(x, z) : -0.02), col }), vtx(flat("#ffffff")));
    m.position.y = 0.5; return m; };
  sand.add(mini((x, z) => Math.max(0, duneH(x * 9 + 20, z * 9 - 14) * 0.09), duneCol, 921));
  ice.add(mini((x, z) => 0.04 + 0.03 * iceH(x * 10, z * 10) + 0.18 * Math.max(0, 1 - Math.hypot(x + 0.3, z + 0.4) / 0.5), (c, n, r) => iceCol(c, n, r), 922));
  sand.position.set(-1.35, 0, 0); ice.position.set(1.35, 0, 0); root.add(sand, ice);
  const clouds = [cloudPuff(923), cloudPuff(924)]; clouds[0].position.set(-1.35, 2.5, 0); clouds[1].position.set(1.35, 2.5, 0); root.add(...clouds);
  return { root, sand, ice, clouds };
};
const buildPod = () => {
  const root = new THREE.Group();
  const shell = mesh(new THREE.SphereGeometry(0.62, 10, 6, 0, TAU, Math.PI * 0.55, Math.PI * 0.45), flat("#f1f4fb", { side: THREE.DoubleSide })); root.add(shell);
  const ring = mesh(new THREE.TorusGeometry(0.6, 0.06, 4, 12), flat("#ff8a3d")); ring.rotation.x = Math.PI / 2; ring.position.y = -0.1; root.add(ring);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 5, 0, TAU, 0, Math.PI * 0.55), new THREE.MeshLambertMaterial({ color: "#bfe8ff", flatShading: true, transparent: true, opacity: 0.22, depthWrite: false })); root.add(dome);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 6), glowFlat("#ffd23f", 1.2)); jet.rotation.x = Math.PI; jet.position.y = -0.62; root.add(jet);
  return root;
};
export type Cyl = { root: THREE.Group; snow: THREE.Mesh; water: THREE.Mesh };
const buildCylinder = (): Cyl => {
  const root = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.95, 10, 1, true), new THREE.MeshLambertMaterial({ color: "#d9f1ff", flatShading: true, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
  tube.position.y = 0.5; root.add(tube);
  const foot = mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.05, 10), flat("#3b5a96")); foot.position.y = 0.025; root.add(foot);
  const lip = mesh(new THREE.TorusGeometry(0.22, 0.015, 3, 10), flat("#ffffff")); lip.rotation.x = Math.PI / 2; lip.position.y = 0.97; root.add(lip);
  for (let i = 1; i <= 8; i++) { const t = mesh(new THREE.BoxGeometry(i % 2 ? 0.06 : 0.11, 0.008, 0.01), flat("#203a78")); t.position.set(-0.13 + (i % 2 ? 0.025 : 0), 0.05 + i * 0.1, 0.205); root.add(t); }
  const snow = mesh(new THREE.CylinderGeometry(0.2, 0.2, 1, 10), flat("#f7fbff")); snow.position.y = 0.05; root.add(snow);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 1, 10), new THREE.MeshLambertMaterial({ color: "#5fb3ff", flatShading: true, transparent: true, opacity: 0.85, emissive: "#1f6fd1", emissiveIntensity: 0.25 })); water.position.y = 0.05; root.add(water);
  return { root, snow, water };
};
export type Chambers = { root: THREE.Group; warm: THREE.Group; cold: THREE.Group; molO: THREE.InstancedMesh; molH: THREE.InstancedMesh; dial: THREE.Group; warmGlow: THREE.Mesh; coldGlow: THREE.Mesh };
const buildChambers = (): Chambers => {
  const root = new THREE.Group();
  const box = (x: number, tint: string, floorCol: string) => { const g = new THREE.Group(); g.position.x = x;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.0, 1.4), new THREE.MeshLambertMaterial({ color: tint, flatShading: true, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = 1.15; g.add(glass);
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.6, 2.0, 1.4)), new THREE.LineBasicMaterial({ color: "#20335f" })); frame.position.y = 1.15; g.add(frame);
    const base = mesh(new THREE.BoxGeometry(1.75, 0.16, 1.55), flat("#2b3f70")); base.position.y = 0.08; g.add(base);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 1.3), glowFlat(floorCol, 1)); glow.position.y = 0.17; g.add(glow);
    root.add(g); return { g, glow }; };
  const w = box(-1.05, "#ffb36b", "#ff9a3c"), c = box(1.05, "#9fd2ff", "#5fb3ff");
  const molO = new THREE.InstancedMesh(ico(0.085, 1), flat("#4fc3ff", { emissive: "#1a8fe0", ei: 0.6 }), 80); molO.count = 0;
  const molH = new THREE.InstancedMesh(ico(0.05, 0), flat("#ffffff", { emissive: "#bfe8ff", ei: 0.3 }), 160); molH.count = 0;
  root.add(molO, molH);
  const dial = new THREE.Group(); dial.position.set(0, 0.55, 0.95);
  const post = mesh(new THREE.BoxGeometry(0.34, 0.5, 0.24), flat("#2b3f70")); post.position.y = -0.2; dial.add(post);
  const knob = new THREE.Group(); knob.name = "knob"; knob.position.set(0, 0.1, 0.13); dial.add(knob);
  const kb = mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.08, 8), flat("#ffd23f")); kb.rotation.x = Math.PI / 2; knob.add(kb);
  const nub = mesh(new THREE.BoxGeometry(0.03, 0.09, 0.03), flat("#20335f")); nub.position.set(0, 0.07, 0.04); knob.add(nub);
  const warmDot = mesh(ico(0.035, 0), glowFlat("#ff8a3d", 1.2)); warmDot.position.set(-0.13, 0.24, 0.13); dial.add(warmDot);
  const coldDot = mesh(ico(0.035, 0), glowFlat("#5fd4ff", 1.2)); coldDot.position.set(0.13, 0.24, 0.13); dial.add(coldDot);
  root.add(dial);
  return { root, warm: w.g, cold: c.g, molO, molH, dial, warmGlow: w.glow, coldGlow: c.glow };
};
export type Layers = { root: THREE.Group; slabs: THREE.Mesh[]; bed: THREE.Mesh; mats: THREE.MeshLambertMaterial[] };
const buildLayers = (): Layers => {
  const root = new THREE.Group(), r = rand(931), slabs: THREE.Mesh[] = [], mats: THREE.MeshLambertMaterial[] = [];
  const bed = mesh(new THREE.BoxGeometry(3.4, 0.5, 1.7, 6, 1, 2), flat("#4b4f6b")); bed.position.y = -0.25; root.add(bed);
  for (let i = 0; i < 20; i++) {
    const g = new THREE.BoxGeometry(3.2, 1, 1.6, 8, 1, 2), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setY(k, 0.5 + (hash2(p.getX(k) * 3.1 + i, p.getZ(k) * 2.7) - 0.5) * 0.35);   // a function of the corner, so faces stay joined
    g.translate(0, 0.5, 0); g.computeVertexNormals();
    const m = flat("#ffffff"); mats.push(m); const s = mesh(g, m); slabs.push(s); root.add(s);
  }
  return { root, slabs, bed, mats };
};
const buildPlatform = () => {
  const root = new THREE.Group(), steel = flat("#ff8a3d"), deck = flat("#2b3f70");
  const top = mesh(new THREE.BoxGeometry(1.3, 0.08, 1.0), deck); root.add(top);
  for (const [x, z] of [[-0.58, -0.42], [0.58, -0.42], [-0.58, 0.42], [0.58, 0.42]]) { const leg = mesh(new THREE.BoxGeometry(0.06, 4, 0.06), steel); leg.position.set(x, -2, z); root.add(leg); }
  for (const z of [-0.45, 0.45]) { const rail = mesh(new THREE.BoxGeometry(1.3, 0.04, 0.04), steel); rail.position.set(0, 0.5, z); root.add(rail); }
  for (const [x, z] of [[-0.62, -0.45], [0.62, -0.45], [-0.62, 0.45], [0.62, 0.45]]) { const post = mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), steel); post.position.set(x, 0.25, z); root.add(post); }
  return root;
};
const buildIceWall = () => {
  const root = new THREE.Group(), r = rand(941);
  const g = new THREE.BoxGeometry(3.6, 3.0, 0.7, 7, 6, 1), p = g.attributes.position;
  for (let k = 0; k < p.count; k++) { if (p.getZ(k) > 0.3 && Math.abs(p.getX(k)) < 1.79 && Math.abs(p.getY(k)) < 1.49) p.setZ(k, p.getZ(k) + (hash2(p.getX(k), p.getY(k)) - 0.5) * 0.16); }
  const wall = mesh(colourFaces(g, (c, n) => jitter(C("#7fc4ff").lerp(C("#2f6fd0"), Math.max(0, -c.y / 3 + 0.3)), r, 0.14)), vtx(flat("#ffffff", { emissive: "#2a7ee0", ei: 0.35 })));
  root.add(wall);
  for (let i = 0; i < 6; i++) { const b = mesh(new THREE.BoxGeometry(3.62, 0.025, 0.72), flat("#e8f6ff", { emissive: "#bfe8ff", ei: 0.4 })); b.position.y = -1.3 + i * 0.5 + (r() - 0.5) * 0.12; root.add(b); }
  return root;
};
export type WaterGlobe = { root: THREE.Group; wedges: THREE.Group[]; mats: THREE.MeshLambertMaterial[] };
const buildWaterGlobe = (): WaterGlobe => {
  const root = new THREE.Group(), wedges: THREE.Group[] = [], mats: THREE.MeshLambertMaterial[] = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(), a0 = (i / 5) * TAU, da = TAU / 5, m = flat("#cfd6e2", { side: THREE.DoubleSide }); mats.push(m);
    g.add(mesh(new THREE.SphereGeometry(1, 4, 8, a0, da), m));
    for (const a of [a0, a0 + da]) { const pts: number[] = []; for (let k = 0; k < 8; k++) { const t0 = (k / 8) * Math.PI, t1 = ((k + 1) / 8) * Math.PI;
      const P = (t: number) => [Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a)]; pts.push(0, 0, 0, ...P(t0), ...P(t1)); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); sg.computeVertexNormals(); g.add(mesh(sg, m)); }
    g.userData.mid = a0 + da / 2; wedges.push(g); root.add(g);
  }
  return { root, wedges, mats };
};

// ---------------------------------------------------------------- Mike in facets
const lowPolyize = (root: THREE.Object3D) => {
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const mat = m.material as THREE.Material & { color?: THREE.Color; blending?: THREE.Blending; map?: THREE.Texture | null };
    if (m.name === "contactShadow") { m.geometry = new THREE.CircleGeometry(0.42, 9); m.material = new THREE.MeshBasicMaterial({ color: "#1d2340", transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); return; }
    if (mat.blending === THREE.AdditiveBlending) { m.visible = false; m.userData.lpHidden = true; return; }
    const g = m.geometry as THREE.BufferGeometry & { parameters?: Record<string, number> }, P = g.parameters ?? {};
    if (g.type === "SphereGeometry") m.geometry = ico(P.radius, P.radius >= 0.3 ? 2 : 1);
    else if (g.type === "TorusGeometry") m.geometry = new THREE.TorusGeometry(P.radius, P.tube, 4, Math.max(6, Math.round(P.radialSegments ? 12 * (P.arc ?? TAU) / TAU : 12)), P.arc);
    else if (g.type === "CylinderGeometry") m.geometry = new THREE.CylinderGeometry(P.radiusTop, P.radiusBottom, P.height, 8, 1, !!P.openEnded);
    else if (g.type === "CapsuleGeometry") m.geometry = new THREE.CapsuleGeometry(P.radius, P.length, 2, 7);
    else if (g.type === "ConeGeometry") m.geometry = new THREE.ConeGeometry(P.radius, P.height, 8, 1, !!P.openEnded);
    if ((mat as THREE.MeshBasicMaterial).isMeshBasicMaterial) return;            // glows stay flat light
    if (mat.color) m.material = new THREE.MeshLambertMaterial({ color: mat.color.clone(), flatShading: true, side: mat.side });
  });
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; hemi: THREE.HemisphereLight; fog: THREE.Fog; mike: Mike;
  dunes: THREE.Mesh; ice: THREE.Mesh; peaks: THREE.Group; globe: Globe; maps: Maps; diorama: Diorama; pod: THREE.Group; cyl: Cyl; chambers: Chambers;
  layers: Layers; platform: THREE.Group; iceWall: THREE.Group; waterGlobe: WaterGlobe; flakes: THREE.InstancedMesh; drops: THREE.InstancedMesh; sparks: THREE.InstancedMesh; miniDunes: THREE.Mesh };
export const buildWorld = (env: Env): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#f3d3a6"), 30, 160); scene.fog = fog;
  const key = new THREE.DirectionalLight("#ffe2b0", 2.4); key.position.set(-6, 5, 4); scene.add(key, key.target);
  softShadows(key, { size: 6, mapSize: 2048 });
  const hemi = new THREE.HemisphereLight("#8fa6e8", "#d79a6a", 1.2); scene.add(hemi);
  const dunes = mesh(facetGrid({ x0: -50, x1: 50, z0: -150, z1: 12, cols: 76, rows: 58, grow: 1.065, seed: 951, h: duneH, col: duneCol }), vtx(flat("#ffffff"))); scene.add(dunes);
  const ice = mesh(facetGrid({ x0: -70, x1: 70, z0: -150, z1: 14, cols: 60, rows: 44, grow: 1.065, seed: 952, h: iceH, col: iceCol }), vtx(flat("#ffffff"))); scene.add(ice);
  const peaks = new THREE.Group(); scene.add(peaks);
  [[961, -40, -120, 50, 18, 13], [962, 15, -135, 60, 18, 17], [963, 55, -115, 40, 16, 10]].forEach(([s, x, z, w, d, h]) => { const m = mesh(mountain(s, x, z, w, d, h), vtx(flat("#ffffff"))); m.receiveShadow = false; peaks.add(m); });
  const miniDunes = mesh(facetGrid({ x0: -50, x1: 50, z0: -130, z1: 12, cols: 56, rows: 40, grow: 1.065, seed: 953, jit: 0.3, h: splitH,
    col: (c, n, r) => (c.x < -0.15 ? duneCol(c, n, r) : iceCol(c, n, r)) }), vtx(flat("#ffffff"))); scene.add(miniDunes);
  const mike = buildMike(); scene.add(mike.rig.root); lowPolyize(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).castShadow = true; (o as THREE.Mesh).receiveShadow = false; } });
  const globe = buildGlobe(); scene.add(globe.root);
  const maps = buildMaps(); scene.add(maps.root);
  const diorama = buildDiorama(); scene.add(diorama.root);
  const pod = buildPod(); scene.add(pod);
  const cyl = buildCylinder(); scene.add(cyl.root);
  const chambers = buildChambers(); scene.add(chambers.root);
  const layers = buildLayers(); scene.add(layers.root);
  const platform = buildPlatform(); scene.add(platform);
  const iceWall = buildIceWall(); scene.add(iceWall);
  const waterGlobe = buildWaterGlobe(); scene.add(waterGlobe.root);
  const flakes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.035, 0), flat("#ffffff", { emissive: "#dff2ff", ei: 0.5 }), 300); flakes.count = 0; scene.add(flakes);
  const drops = new THREE.InstancedMesh(new THREE.ConeGeometry(0.03, 0.08, 5), flat("#5fb3ff", { emissive: "#2a7ee0", ei: 0.4 }), 40); drops.count = 0; scene.add(drops);
  const sparkG = new THREE.OctahedronGeometry(1, 0); sparkG.scale(0.35, 1, 0.35);
  const sparks = new THREE.InstancedMesh(sparkG, glowFlat("#ffe17a", 1.1), 40); sparks.count = 0; scene.add(sparks);
  return { scene, key, hemi, fog, mike, dunes, ice, peaks, globe, maps, diorama, pod, cyl, chambers, layers, platform, iceWall, waterGlobe, flakes, drops, sparks, miniDunes };
};

export type Name = "mike" | "dunes" | "ice" | "peaks" | "globe" | "maps" | "diorama" | "pod" | "cyl" | "chambers" | "layers" | "platform" | "iceWall" | "waterGlobe" | "flakes" | "drops" | "sparks" | "miniDunes";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, dunes: w.dunes, ice: w.ice, peaks: w.peaks, globe: w.globe.root, maps: w.maps.root, diorama: w.diorama.root, pod: w.pod, cyl: w.cyl.root,
    chambers: w.chambers.root, layers: w.layers.root, platform: w.platform, iceWall: w.iceWall, waterGlobe: w.waterGlobe.root, flakes: w.flakes, drops: w.drops, sparks: w.sparks, miniDunes: w.miniDunes };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
