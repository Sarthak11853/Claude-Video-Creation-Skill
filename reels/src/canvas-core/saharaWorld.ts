// THE GREEN SAHARA FILM'S WORLD. Characters and props of "The Sahara Desert Was Once Green!", built once (memo)
// and posed from the frame alone by the shots in sahara.ts.
//
//   Land       one rolling landscape (dunes, a broad lake basin, carved river valleys, rocky plains, three oases)
//              whose look is set by two numbers: g (0 = today's desert, 1 = the green interval) and the lake level.
//              Ground colours blend sand to grass patch by patch (a seeded threshold per place, greenest near the
//              water); grass tufts, bushes, acacias and reeds grow and shrink with g; the lake fills or drains,
//              leaving a pale dry bed; the rivers fade.
//   Life       stylised gazelles and giraffes (grazing), egrets, tiny faceless people, round thatched huts, a
//              campfire and a dugout canoe (no modern objects; no faces).
//   Weather    puffy clouds, rain streaks and glowing motes of moist air.
//   Sky        a dome whose gradient, haze and sun glow are set per shot (always matching the fog at the horizon).
//   Orbit      a teaching model: a glowing Sun, a near-circular orbit ring and a little Earth whose tilted axis
//              slowly wobbles (precession), with the cone the axis traces.
//   Globes     the Earth painted from Natural Earth coastlines twice: the green interval (a green Sahara with
//              Lake Mega-Chad and smaller lakes) and today (the golden desert, a tiny Lake Chad); a summer-sun cap
//              and a monsoon band; and a split globe (then | now) with a glowing seam.
// ALL OF IT IS A STYLISED ILLUSTRATION: thousands of years are compressed, and the green interval varied from region
// to region (the north-east stayed drier). Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, palm, type Mike } from "./jonathanWorld";
import { haloCard } from "./glowWorld";
import { buildCapsule } from "./eiffelWorld";
import { buildPlatform } from "./gpsWorld";
import { buildPortal, landMask, blur, GW, GH, type Portal } from "./waterfallWorld";

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.7) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const matte = (color: THREE.ColorRepresentation, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false });
const add = (color: THREE.ColorRepresentation, opacity = 0.3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r0: number, r1: number, h: number, s = 12) => new THREE.CylinderGeometry(r0, r1, h, s);
const shadowAll = (o: THREE.Object3D, cast = true, receive = true) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = cast; m.receiveShadow = receive; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
export const noise3 = (seed: number) => {
  const r = rand(seed), P = Array.from({ length: 512 }, () => r());
  const h = (x: number, y: number, z: number) => P[(((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 512];
  const sm = (t: number) => t * t * (3 - 2 * t), l = (a: number, b: number, t: number) => a + (b - a) * t;
  const n = (x: number, y: number, z: number) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), xf), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf), zf); };
  return (x: number, y: number, z: number, oct = 4) => { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, z * f); t += a; a *= 0.5; f *= 2.03; } return s / t; };
};
export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const toSrgb = (k: number) => Math.round(255 * Math.min(1, Math.max(0, k <= 0.0031308 ? 12.92 * k : 1.055 * Math.pow(k, 1 / 2.4) - 0.055)));
/** a lumpy rock: an icosphere pushed in and out by noise */
const lumpy = (r: number, seed: number, amt = 0.22, detail = 3) => { const g = new THREE.IcosahedronGeometry(r, detail), n = noise3(seed), p = g.getAttribute("position"), q = v3();
  for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const k = 1 + amt * (n(q.x * 2.2 / r + 5, q.y * 2.2 / r + 5, q.z * 2.2 / r + 5, 3) - 0.5) * 2; q.multiplyScalar(k); p.setXYZ(i, q.x, q.y, q.z); }
  g.computeVertexNormals(); return g; };

// ---------------------------------------------------------------- THE LAND
export const LAKE = { x: 4, z: -32, rx: 22, rz: 15 };
/** the full lake's surface; the bed lies below it */
export const FULL = -0.3, DRY_LEVEL = -3;
export const OASES: [number, number][] = [[-6.5, -7], [9.5, -6], [-15, -24]];
export const OUTCROP = { x: -6.2, z: -12.6 };
const RIVERS = [
  [v3(-46, 0, 12), v3(-36, 0, 6), v3(-27, 0, -2), v3(-19, 0, -10), v3(-13.5, 0, -17), v3(-9.5, 0, -22.5)],
  [v3(48, 0, 4), v3(39, 0, -3), v3(31, 0, -9), v3(25, 0, -16), v3(20, 0, -22)],
  [v3(-8, 0, 30), v3(-12, 0, 20), v3(-17, 0, 10), v3(-23, 0, 2), v3(-27, 0, -2)],
].map((pts) => new THREE.CatmullRomCurve3(pts).getPoints(70));
const nBase = noise3(4101), nDune = noise3(4102), nIsl = noise3(4103), nVeg = noise3(4104), nRock = noise3(4105), nCol = noise3(4106);
/** distance (in the ground plane) to the nearest river */
export const riverDist = (x: number, z: number) => { let best = 1e9;
  for (const pts of RIVERS) for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)), ex = a.x + t * dx - x, ez = a.z + t * dz - z, d = ex * ex + ez * ez; if (d < best) best = d; }
  return Math.sqrt(best); };
/** 0 outside the lake basin, 1 at its heart */
export const lakeD = (x: number, z: number) => ((x - LAKE.x) / LAKE.rx) ** 2 + ((z - LAKE.z) / LAKE.rz) ** 2;
const basinK = (x: number, z: number) => sstep(1.5, 0.0, lakeD(x, z));
const oasisK = (x: number, z: number) => { let k = 0; for (const [ox, oz] of OASES) k = Math.max(k, sstep(2.4, 0.3, Math.hypot(x - ox, z - oz))); return k; };
const outcropK = (x: number, z: number) => sstep(2.6, 0.4, Math.hypot(x - OUTCROP.x, z - OUTCROP.z));
/** the height of the ground: rolling plains, crested dunes, the lake basin with islands, river valleys, oases */
export const landH = (x: number, z: number, rd = riverDist(x, z)) => {
  const b = basinK(x, z), rv = sstep(1.7, 0.25, rd), near = sstep(7, 1.5, rd);
  let h = (nBase(x * 0.035 + 3, 0.5, z * 0.035 + 7, 4) - 0.5) * 3.2;
  const dm = sstep(0.42, 0.62, nDune(x * 0.03 + 1, 2, z * 0.03 + 1, 3)) * (1 - near) * (1 - sstep(0.4, 1.6, b * 4));
  const warp = 2.2 * nDune(x * 0.05, 7, z * 0.05, 2), ridge = (1 - Math.abs(Math.sin(x * 0.3 + z * 0.11 + warp * 3))) ** 2.6;
  h += ridge * 0.95 * dm + 0.25 * dm;
  h = h * (1 - 0.9 * b) - 1.8 * b + 1.95 * b * sstep(0.6, 0.74, nIsl(x * 0.11, 3, z * 0.11, 3));
  h -= 0.62 * rv;
  for (const [ox, oz] of OASES) { const d = Math.hypot(x - ox, z - oz); h = h * (1 - sstep(3.5, 1.2, d)) + (-0.05) * sstep(3.5, 1.2, d) - 0.55 * sstep(1.6, 0.2, d); }
  h += 1.1 * outcropK(x, z);
  return h;
};
/** where the green comes first and stays longest: 0 (first) .. 1 (last); lowest by the lake and rivers */
const vegTh = (x: number, z: number, rd: number) => { const raw = Math.min(1, Math.max(0, (nVeg(x * 0.06 + 9, 4, z * 0.06 + 9, 3) - 0.32) / 0.36));
  const wet = Math.max(1 - sstep(0.9, 2.1, lakeD(x, z)), sstep(5, 0.8, rd)); return Math.max(0.03, raw * (1 - 0.55 * wet)); };
/** how much of the place shows green for a greenness g */
export const greenAt = (th: number, g: number) => sstep(th - 0.12, th + 0.12, g * 1.3 - 0.15);

export type Land = { root: THREE.Group; ground: THREE.Mesh; water: THREE.Mesh; ponds: THREE.Mesh[]; rivers: THREE.Mesh[]; riverMat: THREE.MeshPhysicalMaterial; waterMat: THREE.MeshPhysicalMaterial;
  veg: Veg; rocks: THREE.InstancedMesh; outcrop: THREE.Group; palms: THREE.Group; set: (g: number, level: number, wet?: number) => void };
type Inst = { mesh: THREE.InstancedMesh; pos: Float32Array; rot: Float32Array; scl: Float32Array; th: Float32Array; n: number };
export type Veg = { grass: Inst; bush: Inst; trunks: Inst; crowns: Inst; reeds: Inst; grassMat: THREE.MeshStandardMaterial; crownMat: THREE.MeshStandardMaterial };
const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number): Inst => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; return { mesh: m, pos: new Float32Array(n * 3), rot: new Float32Array(n * 2), scl: new Float32Array(n * 3), th: new Float32Array(n), n: 0 }; };
const placeInst = (it: Inst, k: (th: number) => number) => { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = v3(), s = v3();
  for (let i = 0; i < it.n; i++) { const a = k(it.th[i]); p.set(it.pos[i * 3], it.pos[i * 3 + 1], it.pos[i * 3 + 2]); e.set(it.rot[i * 2 + 1], it.rot[i * 2], 0, "YXZ"); q.setFromEuler(e);
    s.set(it.scl[i * 3] * a, it.scl[i * 3 + 1] * a, it.scl[i * 3 + 2] * a); if (a < 0.02) s.setScalar(0); m.compose(p, q, s); it.mesh.setMatrixAt(i, m); }
  it.mesh.instanceMatrix.needsUpdate = true; };
const pushInst = (it: Inst, p: THREE.Vector3, yaw: number, pitch: number, s: [number, number, number], th: number, col?: THREE.Color) => { if (it.n >= it.mesh.count) return; const i = it.n++;
  it.pos.set([p.x, p.y, p.z], i * 3); it.rot.set([yaw, pitch], i * 2); it.scl.set(s, i * 3); it.th[i] = th; if (col) it.mesh.setColorAt(i, col); };

const buildLand = (): Land => {
  const root = new THREE.Group(), r = rand(4200);
  // ground: 160 x 160 units around the lake, coloured per vertex every time the era changes
  const SEG = 300, gg = new THREE.PlaneGeometry(160, 160, SEG, SEG); gg.rotateX(-Math.PI / 2); gg.translate(4, 0, -25);
  const p = gg.getAttribute("position"), NV = p.count, H = new Float32Array(NV), TH = new Float32Array(NV), OK = new Float32Array(NV);
  const SAND = new Float32Array(NV * 3), GRASS = new Float32Array(NV * 3), col = new Float32Array(NV * 3), c = new THREE.Color(), c2 = new THREE.Color();
  const sandA = new THREE.Color("#f0c27a"), sandB = new THREE.Color("#e19f55"), sandC = new THREE.Color("#fbdca0"), rockA = new THREE.Color("#b3855e"), rockB = new THREE.Color("#8f6b55");
  const grassA = new THREE.Color("#7cc04e"), grassB = new THREE.Color("#4f9e3e"), grassC = new THREE.Color("#b7c95c");
  for (let i = 0; i < NV; i++) { const x = p.getX(i), z = p.getZ(i), rd = riverDist(x, z), h = landH(x, z, rd); p.setY(i, h); H[i] = h; TH[i] = vegTh(x, z, rd); OK[i] = oasisK(x, z) * 0.95;
    const n = nCol(x * 0.2, 1, z * 0.2, 3), rk = sstep(0.56, 0.66, nRock(x * 0.05 + 2, 3, z * 0.05 + 2, 3)) * (1 - basinK(x, z));
    c.copy(sandA).lerp(sandB, sstep(0.35, 0.7, n)).lerp(sandC, sstep(0.55, 1.3, h) * 0.6).lerp(rockA, rk * 0.85).lerp(rockB, rk * sstep(0.5, 0.7, n) * 0.6); SAND.set([c.r, c.g, c.b], i * 3);
    c2.copy(grassA).lerp(grassB, Math.max(sstep(0.45, 0.75, n), 1 - sstep(0.7, 1.7, lakeD(x, z)), sstep(3, 0.5, rd))).lerp(grassC, sstep(0.55, 0.9, TH[i]) * 0.6); GRASS.set([c2.r, c2.g, c2.b], i * 3); }
  gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals();
  const ground = mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })); ground.receiveShadow = true; root.add(ground);
  const waterMat = new THREE.MeshPhysicalMaterial({ color: "#2f9fd8", roughness: 0.25, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.3, specularIntensity: 0.35, transparent: true, opacity: 0.9, emissive: new THREE.Color("#0b4a7a"), emissiveIntensity: 0.25, envMapIntensity: 0.35 });
  const water = mesh(new THREE.CircleGeometry(1, 128), waterMat); water.rotation.x = -Math.PI / 2; water.scale.set(LAKE.rx * 1.32, LAKE.rz * 1.32, 1); water.position.set(LAKE.x, FULL, LAKE.z); water.receiveShadow = true; root.add(water);
  const ponds = OASES.map(([ox, oz]) => { const m = mesh(new THREE.CircleGeometry(1.75, 48), waterMat); m.rotation.x = -Math.PI / 2; m.position.set(ox, -0.32, oz); root.add(m); return m; });
  const riverMat = waterMat.clone(); riverMat.opacity = 0.9;
  const rivers = RIVERS.map((pts) => { const pos: number[] = [], idx: number[] = [];
    pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = v3(b.x - a.x, 0, b.z - a.z).normalize(), nn = v3(-t.z, 0, t.x), w = 0.42 + 0.25 * (i / pts.length), y = landH(q.x, q.z) + 0.1;
      pos.push(q.x + nn.x * w, y, q.z + nn.z * w, q.x - nn.x * w, y, q.z - nn.z * w); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = mesh(g, riverMat); root.add(m); return m; });
  // vegetation
  const blade = (() => { const gs: THREE.BufferGeometry[] = []; for (let k = 0; k < 6; k++) { const b = new THREE.ConeGeometry(0.03, 0.34 + 0.12 * (k % 3), 4, 1); b.translate(0, 0.17, 0); b.rotateZ((k - 2.5) * 0.14); b.rotateY(k * 1.1); b.translate(Math.cos(k * 2) * 0.05, 0, Math.sin(k * 2) * 0.05); gs.push(b); } return mergeGeometries(gs)!; })();
  const grassMat = new THREE.MeshStandardMaterial({ roughness: 0.85 }), grass = inst(blade, grassMat, 7000);
  const bush = inst(new THREE.IcosahedronGeometry(0.36, 1), new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: false }), 700);
  const trunkGeo = (() => { const a = cyl(0.06, 0.1, 1.5, 8); a.translate(0, 0.75, 0); const b1 = cyl(0.04, 0.06, 0.9, 6); b1.translate(0, 0.45, 0); b1.rotateZ(0.6); b1.translate(0.05, 1.3, 0); const b2 = cyl(0.04, 0.06, 0.9, 6); b2.translate(0, 0.45, 0); b2.rotateZ(-0.55); b2.translate(-0.05, 1.3, 0); return mergeGeometries([a, b1, b2])!; })();
  const crownGeo = (() => { const gs: THREE.BufferGeometry[] = []; for (const [x, y, z, s] of [[0, 2.05, 0, 1], [0.55, 1.95, 0.15, 0.7], [-0.6, 1.98, -0.1, 0.72], [0.1, 2.25, -0.2, 0.62]]) { const g = new THREE.IcosahedronGeometry(1, 2); g.scale(1.0 * s, 0.26 * s, 0.9 * s); g.translate(x, y, z); gs.push(g); } return mergeGeometries(gs)!; })();
  const trunks = inst(trunkGeo, satin("#6e4a2e", 0.85), 120), crownMat = new THREE.MeshStandardMaterial({ roughness: 0.8 }), crowns = inst(crownGeo, crownMat, 120);
  const reedGeo = (() => { const gs: THREE.BufferGeometry[] = []; for (let k = 0; k < 7; k++) { const b = new THREE.CylinderGeometry(0.008, 0.016, 0.9 + 0.3 * (k % 3), 4); b.translate(0, 0.5, 0); b.rotateZ((k - 3) * 0.06); b.translate(Math.cos(k * 2.4) * 0.1, 0, Math.sin(k * 2.4) * 0.1); gs.push(b); const tip = new THREE.CylinderGeometry(0.03, 0.03, 0.14, 6); tip.translate(Math.cos(k * 2.4) * 0.1 + (k - 3) * -0.06, 1.0 + 0.3 * (k % 3) - 0.05, Math.sin(k * 2.4) * 0.1); if (k % 2) gs.push(tip); } return mergeGeometries(gs.map((g) => g.index ? g.toNonIndexed() : g))!; })();
  const reeds = inst(reedGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), 2200);
  const gc = new THREE.Color();
  const rnd = (n: number, cx: number, cz: number, R: number, pow = 1) => { const a = r() * TAU, d = R * Math.pow(r(), pow); return [cx + Math.cos(a) * d, cz + Math.sin(a) * d]; };
  for (let tries = 0; tries < 60000 && grass.n < 7000; tries++) { const [x, z] = tries % 3 ? rnd(0, 0, -14, 34, 0.7) : rnd(0, 4, -26, 62, 0.9), rd = riverDist(x, z), h = landH(x, z, rd); if (h < FULL + 0.08 || rd < 0.75) continue;
    const s = 0.4 + r() * 0.45; pushInst(grass, v3(x, h - 0.03, z), r() * TAU, (r() - 0.5) * 0.2, [s, s * (0.8 + r() * 0.6), s], vegTh(x, z, rd) + (r() - 0.5) * 0.08, gc.set("#3f8f34").lerp(new THREE.Color("#b5d65a"), r() * 0.85)); }
  for (let tries = 0; tries < 20000 && bush.n < 700; tries++) { const [x, z] = rnd(0, 4, -22, 58, 0.85), rd = riverDist(x, z), h = landH(x, z, rd); if (h < FULL + 0.1 || rd < 0.9) continue;
    const s = 0.6 + r() * 0.9; pushInst(bush, v3(x, h + 0.08 * s, z), r() * TAU, 0, [s * 1.1, s * 0.75, s], vegTh(x, z, rd) + 0.05 + (r() - 0.5) * 0.1, gc.set("#2f7d33").lerp(new THREE.Color("#7fb948"), r())); }
  for (let tries = 0; tries < 20000 && trunks.n < 120; tries++) { const [x, z] = rnd(0, 4, -22, 58, 0.8), rd = riverDist(x, z), h = landH(x, z, rd); if (h < FULL + 0.2 || rd < 1.4 || Math.hypot(x, z) < 3.5 || Math.hypot(x - OUTCROP.x, z - OUTCROP.z) < 3) continue;
    const s = 0.8 + r() * 0.7, yaw = r() * TAU, th = vegTh(x, z, rd) + 0.08 + (r() - 0.5) * 0.08;
    pushInst(trunks, v3(x, h - 0.05, z), yaw, (r() - 0.5) * 0.1, [s, s, s], th); pushInst(crowns, v3(x, h - 0.05, z), yaw, 0, [s, s, s], th, gc.set("#3d8f3a").lerp(new THREE.Color("#8cc24e"), r() * 0.8)); }
  for (let tries = 0; tries < 60000 && reeds.n < 2200; tries++) { const [x, z] = tries % 4 ? rnd(0, LAKE.x, LAKE.z, LAKE.rx * 1.25, 0.5) : rnd(0, 4, -20, 55, 0.8), rd = riverDist(x, z), h = landH(x, z, rd);
    const shore = h > FULL - 0.55 && h < FULL + 0.18, bank = rd > 0.5 && rd < 1.2 && h > FULL; if (!shore && !bank) continue;
    const s = 0.7 + r() * 0.6; pushInst(reeds, v3(x, h - 0.02, z), r() * TAU, (r() - 0.5) * 0.15, [s, s * (0.8 + r() * 0.5), s], vegTh(x, z, rd) + (r() - 0.5) * 0.06, gc.set("#4c9a3c").lerp(new THREE.Color("#a9c25a"), r() * 0.7)); }
  for (const it of [grass, bush, trunks, crowns, reeds]) { it.mesh.castShadow = it !== grass && it !== reeds; it.mesh.receiveShadow = true; root.add(it.mesh); }
  // rocks: scattered on the rocky plains, a few everywhere; and the outcrop Mike stands on
  const rocks = new THREE.InstancedMesh(lumpy(0.4, 4301, 0.3, 2), satin("#ffffff", 0.9), 320); rocks.frustumCulled = false;
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let n = 0;
    for (let tries = 0; tries < 30000 && n < 320; tries++) { const [x, z] = rnd(0, 4, -22, 64, 0.85), rk = sstep(0.54, 0.64, nRock(x * 0.05 + 2, 3, z * 0.05 + 2, 3)), h = landH(x, z); if (h < FULL + 0.05 || r() > 0.08 + 0.9 * rk || Math.hypot(x, z) < 3) continue;
      const s = 0.25 + r() ** 2 * 1.3; m.compose(v3(x, h + 0.05 * s, z), q.setFromEuler(e.set(r() * 3, r() * 3, r() * 3)), v3(s * (1 + r() * 0.5), s * 0.6, s)); rocks.setMatrixAt(n, m); rocks.setColorAt(n, gc.set("#b0825c").lerp(new THREE.Color("#7a5c4c"), r())); n++; }
    rocks.count = n; }
  rocks.castShadow = true; rocks.receiveShadow = true; root.add(rocks);
  const outcrop = new THREE.Group(); outcrop.position.set(OUTCROP.x, landH(OUTCROP.x, OUTCROP.z), OUTCROP.z); root.add(outcrop);
  { const rm = satin("#a8775a", 0.9), rm2 = satin("#8e6550", 0.9);
    const top = mesh(lumpy(1.0, 4310, 0.12), rm); top.scale.set(1.25, 0.55, 1.1); top.position.set(0, 0.1, 0); outcrop.add(top);
    for (const [x, y, z, s, k] of [[1.2, -0.1, 0.4, 0.7, 1], [-1.1, -0.15, 0.6, 0.8, 0], [0.4, -0.2, -1.2, 0.9, 1], [-0.8, -0.1, -0.9, 0.6, 0], [1.4, -0.2, -0.7, 0.55, 0]]) { const b = mesh(lumpy(1, 4311 + x * 10, 0.2), k ? rm2 : rm); b.scale.set(s, s * 0.8, s); b.position.set(x, y, z); outcrop.add(b); } }
  shadowAll(outcrop);
  // palms of the oases (they live on, in every era)
  const palms = new THREE.Group(); root.add(palms);
  { const pr = rand(4400); OASES.forEach(([ox, oz], k) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + k + pr() * 0.6, d = 2.0 + pr() * 0.9, x = ox + Math.cos(a) * d, z = oz + Math.sin(a) * d, p0 = palm(pr, 0.42 + pr() * 0.15); p0.position.set(x, landH(x, z) - 0.05, z); p0.rotation.y = pr() * TAU; palms.add(p0); }
    for (let i = 0; i < 7; i++) { const a = pr() * TAU, d = 2.2 + pr() * 1.4, x = ox + Math.cos(a) * d, z = oz + Math.sin(a) * d, s = 0.5 + pr() * 0.5, b = mesh(new THREE.IcosahedronGeometry(0.36, 1), satin(new THREE.Color("#3d8a36").lerp(new THREE.Color("#7fb948"), pr()), 0.8)); b.scale.set(s * 1.1, s * 0.7, s); b.position.set(x, landH(x, z) + 0.06, z); palms.add(b); } }); }
  shadowAll(palms);
  const veg: Veg = { grass, bush, trunks, crowns, reeds, grassMat, crownMat };
  let last = "";
  const dryGrass = new THREE.Color("#e7d49a"), white = new THREE.Color("#ffffff"), UNDER = new THREE.Color("#5f8f86"), MUD = new THREE.Color("#7f7a4c"), CLAY = new THREE.Color("#ecdcb6"), WETB = new THREE.Color("#6e6346");
  /** set the era: g 0 (today) .. 1 (green), the lake's level, and how full the rivers run (0..1) */
  const set = (g: number, level: number, wet = g) => {
    const key = `${g.toFixed(4)}|${level.toFixed(4)}|${wet.toFixed(3)}`;
    water.position.y = level; water.visible = level > -1.85; riverMat.opacity = 0.9 * sstep(0.15, 0.7, wet); rivers.forEach((m) => { m.visible = wet > 0.16; });
    if (key === last) return; last = key;
    const G = g * 1.3 - 0.15, q = new THREE.Color();
    for (let i = 0; i < NV; i++) { const h = H[i], th = TH[i], w = Math.max(OK[i], sstep(th - 0.12, th + 0.12, G));
      q.setRGB(SAND[i * 3] + (GRASS[i * 3] - SAND[i * 3]) * w, SAND[i * 3 + 1] + (GRASS[i * 3 + 1] - SAND[i * 3 + 1]) * w, SAND[i * 3 + 2] + (GRASS[i * 3 + 2] - SAND[i * 3 + 2]) * w);
      if (h < level) q.copy(UNDER);
      else if (h < FULL) { const bed = MUD.clone().lerp(CLAY, sstep(0.75, 0.2, g)); q.lerp(bed, sstep(FULL + 0.02, FULL - 0.12, h)).lerp(WETB, 0.55 * sstep(level + 0.22, level, h) * (level > -1.85 ? 1 : 0)); }
      col[i * 3] = q.r; col[i * 3 + 1] = q.g; col[i * 3 + 2] = q.b; }
    (gg.getAttribute("color") as THREE.BufferAttribute).needsUpdate = true;
    const k = (th: number) => sstep(th - 0.1, th + 0.1, G);
    placeInst(grass, k); placeInst(bush, k); placeInst(trunks, (th) => Math.max(0.0, k(th))); placeInst(crowns, k); placeInst(reeds, (th) => k(th) * sstep(-2.2, -0.9, level));
    grassMat.color.copy(white).lerp(dryGrass, sstep(0.9, 0.3, g) * 0.8); crownMat.color.copy(white).lerp(dryGrass, sstep(0.8, 0.3, g) * 0.5);
  };
  set(0, DRY_LEVEL, 0);
  return { root, ground, water, ponds, rivers, riverMat, waterMat, veg, rocks, outcrop, palms, set };
};

// ---------------------------------------------------------------- LIFE
export type Beast = { root: THREE.Group; body: THREE.Group; neck: THREE.Group; head: THREE.Group; legs: THREE.Group[]; tail: THREE.Group; giraffe: boolean };
const SPOTS = dataTex(256, 256, (d) => { const r = rand(4500), cells = Array.from({ length: 70 }, () => [r() * 256, r() * 256]);
  const A = new THREE.Color("#f3d9a4"), B = new THREE.Color("#b8652e"), c = new THREE.Color();
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let d1 = 1e9, d2 = 1e9; for (const [cx, cy] of cells) { for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { const dd = Math.hypot(x - cx - ox, y - cy - oy); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; } }
    c.copy(d2 - d1 < 5 ? A : B); d.set([toSrgb(c.r), toSrgb(c.g), toSrgb(c.b), 255], (y * 256 + x) * 4); } });
const buildBeast = (giraffe: boolean): Beast => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const coat = giraffe ? new THREE.MeshPhysicalMaterial({ map: SPOTS, roughness: 0.7, sheen: 0.3 }) : satin("#c98a4c", 0.65), belly = satin("#fbf2e2", 0.7), dark = glossy("#2a1c14", 0.3), stripe = satin("#5e3b22", 0.7), shine = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const legL = giraffe ? 1.45 : 0.66, hip = legL + 0.04, bodyS: [number, number, number] = giraffe ? [0.34, 0.36, 0.62] : [0.26, 0.24, 0.5];
  const torso = mesh(sphere(1, 40, 28), coat); torso.scale.set(...bodyS); torso.position.y = hip + bodyS[1] * 0.55; body.add(torso);
  if (!giraffe) { const bl = mesh(sphere(1, 32, 20), belly); bl.scale.set(0.23, 0.15, 0.44); bl.position.y = hip + 0.05; body.add(bl);
    const st = mesh(sphere(1, 32, 20), stripe); st.scale.set(0.262, 0.045, 0.42); st.position.y = hip + 0.11; body.add(st);
    const rump = mesh(sphere(1, 20, 14), belly); rump.scale.set(0.17, 0.16, 0.08); rump.position.set(0, hip + 0.16, -0.46); body.add(rump); }
  const neck = new THREE.Group(); neck.position.set(0, hip + bodyS[1] * 0.9, bodyS[2] * 0.78); body.add(neck);
  const nL = giraffe ? 1.35 : 0.46, nm = mesh(cyl(giraffe ? 0.08 : 0.065, giraffe ? 0.15 : 0.1, nL, 16), coat); nm.position.y = nL / 2; neck.add(nm);
  const head = new THREE.Group(); head.position.y = nL; neck.add(head);
  const hs = giraffe ? 1.05 : 0.9, sk = mesh(sphere(1, 28, 20), coat); sk.scale.set(0.1 * hs, 0.11 * hs, 0.2 * hs); sk.position.set(0, 0.03, 0.08 * hs); head.add(sk);
  const muz = mesh(sphere(1, 20, 14), giraffe ? satin("#e9c58e", 0.7) : satin("#efe2cc", 0.7)); muz.scale.set(0.075 * hs, 0.075 * hs, 0.09 * hs); muz.position.set(0, -0.01, 0.24 * hs); head.add(muz);
  for (const s of [-1, 1]) {
    const eye = mesh(sphere(0.026 * hs, 12, 10), dark); eye.position.set(0.085 * hs * s, 0.07 * hs, 0.1 * hs); head.add(eye);
    const hi = mesh(sphere(0.008 * hs, 6, 5), shine); hi.position.set(0.095 * hs * s, 0.08 * hs, 0.115 * hs); head.add(hi);
    const ear = mesh(sphere(1, 14, 10), coat); ear.scale.set(0.03, 0.075, 0.02); ear.position.set(0.09 * s, 0.13, -0.02); ear.rotation.z = -0.7 * s; head.add(ear);
    if (giraffe) { const os = mesh(cyl(0.018, 0.022, 0.14, 8), satin("#8a5a32", 0.7)); os.position.set(0.04 * s, 0.17, -0.04); os.rotation.z = -0.15 * s; head.add(os); const knob = mesh(sphere(0.03, 10, 8), dark); knob.position.set(0.05 * s, 0.24, -0.04); head.add(knob); }
    else { const pts = [v3(0.035 * s, 0.12, -0.02), v3(0.05 * s, 0.24, -0.07), v3(0.03 * s, 0.34, -0.12), v3(0.05 * s, 0.42, -0.1)]; const horn = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.014, 6), dark); head.add(horn); }
  }
  if (giraffe) { const mane = mesh(new THREE.BoxGeometry(0.03, nL * 0.9, 0.05), satin("#7a4a28", 0.8)); mane.position.set(0, nL * 0.5, -0.1); neck.add(mane); }
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const lg = new THREE.Group(); lg.position.set(x * bodyS[0] * 0.55, hip, z * bodyS[2] * 0.68); body.add(lg);
    const up = mesh(cyl(giraffe ? 0.045 : 0.03, giraffe ? 0.07 : 0.045, legL, 10), coat); up.position.y = -legL / 2; lg.add(up);
    const hoof = mesh(cyl(giraffe ? 0.04 : 0.026, giraffe ? 0.045 : 0.03, 0.06, 10), dark); hoof.position.y = -legL + 0.03; lg.add(hoof); legs.push(lg);
  }
  const tail = new THREE.Group(); tail.position.set(0, hip + bodyS[1] * 0.9, -bodyS[2] * 0.95); body.add(tail);
  const tl = mesh(cyl(0.012, 0.02, giraffe ? 0.7 : 0.2, 6), coat); tl.position.y = giraffe ? -0.35 : -0.1; tail.add(tl);
  const tuft = mesh(sphere(giraffe ? 0.05 : 0.03, 8, 6), dark); tuft.position.y = giraffe ? -0.72 : -0.2; tail.add(tuft); tail.rotation.x = 0.25;
  shadowAll(root);
  return { root, body, neck, head, legs, tail, giraffe };
};
/** a beast standing, grazing (0 up .. 1 muzzle in the grass) and/or walking (phase in cycles) */
export const poseBeast = (b: Beast, f: number, o: { graze?: number; walk?: number; seed?: number; look?: number }) => {
  const g = Math.max(0, Math.min(1, o.graze ?? 0)), s = o.seed ?? 0;
  const up = b.giraffe ? 0.3 : 0.5, down = b.giraffe ? 0.9 : 2.25, nr = up + (down - up) * g;
  b.neck.rotation.set(nr, (o.look ?? 0) * (1 - g), 0);
  b.head.rotation.set(-nr + 0.12 + (b.giraffe ? 0.5 : 1.0) * g + 0.05 * Math.sin(f / 13 + s), 0, 0);
  const ph = (o.walk ?? 0) * TAU, wk = o.walk === undefined ? 0 : 1;
  b.legs.forEach((l, i) => { l.rotation.x = wk * 0.42 * Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)); });
  b.body.position.y = wk * 0.02 * Math.abs(Math.sin(ph));
  b.tail.rotation.z = 0.35 * Math.sin(f / 7 + s * 3);
};

export type Person = { root: THREE.Group; armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group; prop: THREE.Group };
const buildPerson = (cloth: string, skin: string, prop: "staff" | "pot" | "none"): Person => {
  const root = new THREE.Group(), sk = satin(skin, 0.6), cl = satin(cloth, 0.75);
  const torso = mesh(new THREE.CapsuleGeometry(0.13, 0.32, 6, 14), cl); torso.position.y = 0.72; root.add(torso);
  const skirt = mesh(cyl(0.12, 0.2, 0.3, 14), cl); skirt.position.y = 0.5; root.add(skirt);
  const head = mesh(sphere(0.11, 20, 16), sk); head.position.y = 1.08; root.add(head);
  const hair = mesh(new THREE.SphereGeometry(0.115, 20, 12, 0, TAU, 0, Math.PI * 0.5), satin("#1f1612", 0.8)); hair.position.y = 1.09; root.add(hair);
  const limb = (x: number, y: number, len: number, r: number, m: THREE.Material) => { const g = new THREE.Group(); g.position.set(x, y, 0); const s = mesh(new THREE.CapsuleGeometry(r, len, 4, 10), m); s.position.y = -len / 2 - r * 0.5; g.add(s); root.add(g); return g; };
  const armL = limb(-0.17, 0.9, 0.3, 0.04, sk), armR = limb(0.17, 0.9, 0.3, 0.04, sk), legL = limb(-0.07, 0.42, 0.3, 0.05, sk), legR = limb(0.07, 0.42, 0.3, 0.05, sk);
  const pr = new THREE.Group(); armR.add(pr); pr.position.y = -0.38;
  if (prop === "staff") { const st = mesh(cyl(0.014, 0.014, 1.5, 6), satin("#6e4a2e", 0.8)); st.position.y = 0.3; pr.add(st); }
  if (prop === "pot") { const pot = mesh(sphere(0.12, 16, 12), satin("#b5653a", 0.7)); pot.scale.set(1, 0.85, 1); pot.position.set(-0.17, 1.52, 0); root.add(pot); armR.rotation.z = 2.7; pr.visible = false; }
  shadowAll(root);
  return { root, armL, armR, legL, legR, prop: pr };
};
export const posePerson = (p: Person, f: number, o: { walk?: number; wave?: number; seed?: number }) => {
  const ph = (o.walk ?? 0) * TAU, wk = o.walk === undefined ? 0 : 1, s = o.seed ?? 0;
  p.legL.rotation.x = wk * 0.45 * Math.sin(ph); p.legR.rotation.x = -wk * 0.45 * Math.sin(ph);
  p.armL.rotation.x = -wk * 0.35 * Math.sin(ph) + 0.04 * Math.sin(f / 20 + s);
  if (p.prop.visible) p.armR.rotation.set(wk * 0.35 * Math.sin(ph) - 0.3, 0, 0);
  if (o.wave) { p.armL.rotation.set(0, 0, -2.6 - 0.3 * Math.sin(f / 4) * o.wave); }
  p.root.position.y += wk * 0.02 * Math.abs(Math.sin(ph));
};
const buildHut = (r: () => number) => { const g = new THREE.Group(), s = 0.85 + r() * 0.3;
  const wall = mesh(cyl(0.55 * s, 0.6 * s, 0.62 * s, 24), satin("#b9784a", 0.9)); wall.position.y = 0.31 * s; g.add(wall);
  const roof = mesh(new THREE.ConeGeometry(0.82 * s, 0.85 * s, 24, 3), satin("#d8b266", 0.95)); roof.position.y = 0.62 * s + 0.4 * s; g.add(roof);
  const band = mesh(new THREE.TorusGeometry(0.62 * s, 0.03, 6, 32), satin("#9c7a3e", 0.9)); band.rotation.x = Math.PI / 2; band.position.y = 0.72 * s; g.add(band);
  const door = mesh(new THREE.CircleGeometry(0.17 * s, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: "#2b1a10" })); door.position.set(0, 0.0, 0.605 * s); g.add(door);
  shadowAll(g); return g; };
const buildCanoe = () => { const g = new THREE.Group(); const hull = mesh(new THREE.SphereGeometry(1, 32, 16, 0, TAU, Math.PI / 2, Math.PI / 2), satin("#7a4e2c", 0.75)); hull.scale.set(0.24, 0.16, 1.25); hull.position.y = 0.12; g.add(hull);
  const rim = mesh(new THREE.TorusGeometry(1, 0.03, 8, 48), satin("#5e3a20", 0.75)); rim.rotation.x = Math.PI / 2; rim.scale.set(0.24, 1.25, 1); rim.position.y = 0.12; g.add(rim); shadowAll(g); return g; };
export type Bird = { root: THREE.Group; wl: THREE.Group; wr: THREE.Group };
const buildBird = (): Bird => { const root = new THREE.Group(), wht = satin("#fbfbf6", 0.6);
  const b = mesh(sphere(1, 16, 12), wht); b.scale.set(0.07, 0.07, 0.22); root.add(b);
  const hd = mesh(sphere(0.055, 12, 10), wht); hd.position.set(0, 0.03, 0.22); root.add(hd);
  const bk = mesh(new THREE.ConeGeometry(0.015, 0.12, 6), satin("#f2b13a", 0.5)); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.03, 0.32); root.add(bk);
  const wing = (s: number) => { const g = new THREE.Group(); const w = mesh(new THREE.BoxGeometry(0.42, 0.012, 0.15), wht); w.position.x = 0.21 * s; g.add(w); const tip = mesh(new THREE.BoxGeometry(0.1, 0.013, 0.12), satin("#1c1c1c", 0.6)); tip.position.x = 0.4 * s; g.add(tip); root.add(g); return g; };
  return { root, wl: wing(-1), wr: wing(1) }; };
export const flap = (b: Bird, f: number, seed: number) => { const a = 0.55 * Math.sin(f / 3.2 + seed * 2.1); b.wl.rotation.z = a; b.wr.rotation.z = -a; b.root.position.y += 0.04 * Math.sin(f / 3.2 + seed * 2.1 + 1.2); };

// ---------------------------------------------------------------- WEATHER
const cloudGeo = (seed: number) => { const r = rand(seed), gs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 14; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = Math.cos(a) * d * 2.4, z = Math.sin(a) * d * 1.2, dome = 1 - d * d, s = (0.55 + 0.45 * r()) * (0.6 + 0.6 * dome), y = 0.15 + 0.9 * dome * r();
    const g = sphere(s, 20, 14), p = g.getAttribute("position"); for (let k = 0; k < p.count; k++) { const yy = p.getY(k) + y; p.setY(k, yy < 0 ? yy * 0.15 : yy); p.setX(k, p.getX(k) + x); p.setZ(k, p.getZ(k) + z); } g.deleteAttribute("uv"); gs.push(g); }
  const g = mergeGeometries(gs)!; g.computeVertexNormals(); return g; };
export type Weather = { clouds: THREE.Mesh[]; cloudMat: THREE.MeshStandardMaterial; rain: THREE.InstancedMesh; rainMat: THREE.MeshBasicMaterial; motes: THREE.InstancedMesh; moteMat: THREE.MeshBasicMaterial };
const buildWeather = (): Weather => {
  const cloudMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: new THREE.Color("#dfe9ff"), emissiveIntensity: 0.35, transparent: true, opacity: 1, fog: false });
  const clouds = Array.from({ length: 9 }, (_, i) => mesh(cloudGeo(4600 + i), cloudMat));
  const rainMat = new THREE.MeshBasicMaterial({ color: "#d8f0ff", transparent: true, opacity: 0.55, depthWrite: false, fog: false });
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.5, 0.014), rainMat, 1400); rain.frustumCulled = false;
  const moteMat = add("#7fe8ff", 0.85), motes = new THREE.InstancedMesh(sphere(0.05, 10, 8), moteMat, 600); motes.frustumCulled = false;
  return { clouds, cloudMat, rain, rainMat, motes, moteMat };
};

// ---------------------------------------------------------------- THE SKY DOME
export type Sky = { mesh: THREE.Mesh; u: { uTop: { value: THREE.Color }; uMid: { value: THREE.Color }; uHor: { value: THREE.Color }; uSun: { value: THREE.Vector3 }; uSunCol: { value: THREE.Color }; uSunK: { value: number } } };
const buildSky = (): Sky => {
  const u = { uTop: { value: new THREE.Color("#3f8fe0") }, uMid: { value: new THREE.Color("#9fd0f2") }, uHor: { value: new THREE.Color("#f4dcae") }, uSun: { value: v3(0.3, 0.6, -0.7).normalize() }, uSunCol: { value: new THREE.Color("#fff2c8") }, uSunK: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uSunK; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float e = d.y; vec3 c = mix(uHor, uMid, smoothstep(-0.02, 0.16, e)); c = mix(c, uTop, smoothstep(0.16, 0.75, e));
        float s = max(0.0, dot(d, normalize(uSun))); c += uSunCol * (pow(s, 10.0) * 0.35 + pow(s, 120.0) * 0.8 + smoothstep(0.9993, 0.9996, s) * 2.5) * uSunK;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  mat.toneMapped = true;
  const m = mesh(new THREE.SphereGeometry(150, 48, 32), mat); m.frustumCulled = false; m.renderOrder = -10;
  return { mesh: m, u };
};

// ---------------------------------------------------------------- GLOBES
/** the two Earths as equirectangular textures (row 0 = south): the green interval, and today */
const paintEarths = () => {
  const mask = landMask(), mf = Float32Array.from(mask), near = blur(mf, 10), fbm = noise3(4700);
  const OCEAN = new THREE.Color("#1d5cc0"), SHELF = new THREE.Color("#3ab4ee"), GREEN = new THREE.Color("#5cbf4e"), DRY = new THREE.Color("#b9b35c"), DESERT = new THREE.Color("#efbb68"), DUNES = new THREE.Color("#f7cf82"), ROCKY = new THREE.Color("#cf9a5f");
  const TUNDRA = new THREE.Color("#9cc08a"), ICE = new THREE.Color("#f4f8ff"), LUSH = new THREE.Color("#5fb447"), SAV = new THREE.Color("#a3c35c"), SAVDRY = new THREE.Color("#cdbd72"), LAKEC = new THREE.Color("#2f8fd6"), LAKES = new THREE.Color("#5fc3ee");
  const isGreenland = (lon: number, lat: number) => lat > 59 && lon > -75 && lon < -11 && !(lon > -25 && lat < 67.5);
  const lakeIn = (lon: number, lat: number, cx: number, cy: number, rx: number, ry: number, n: number) => ((lon - cx) / rx) ** 2 + ((lat - cy) / ry) ** 2 + (n - 0.5) * 0.5;
  const past = new Uint8Array(GW * GH * 4), now = new Uint8Array(GW * GH * 4), a = new THREE.Color(), b = new THREE.Color();
  for (let y = 0; y < GH; y++) { const lat = -90 + (180 * (y + 0.5)) / GH;
    for (let x = 0; x < GW; x++) { const lon = -180 + (360 * (x + 0.5)) / GW, i = y * GW + x, n = fbm(x / 50, y / 50, 3, 3), n2 = fbm(x / 14 + 7, y / 14 + 7, 1, 2);
      if (mask[i]) {
        const sahara = lat > 14 && lat < 33 && lon > -17 && lon < 36, arabia = lat > 13 && lat < 31 && lon > 35 && lon < 60, otherDesert = (lon > 118 && lon < 146 && lat > -32 && lat < -19) || (lon > 52 && lon < 75 && lat > 24 && lat < 40);
        if (lat < -60 || isGreenland(lon, lat)) a.copy(ICE); else if (Math.abs(lat) > 60) a.copy(TUNDRA); else a.copy(Math.abs(lat) < 35 && Math.abs(lat) > 12 ? DRY : GREEN);
        b.copy(a);
        if (sahara || arabia || otherDesert) { a.copy(DESERT).lerp(DUNES, sstep(0.45, 0.65, n2)).lerp(ROCKY, sstep(0.55, 0.7, n) * 0.7); }
        if (sahara) { const dry = Math.max(sstep(26, 32, lat), sstep(22, 32, lon) * sstep(19, 26, lat)) * 0.85 + (n - 0.5) * 0.5;
          b.copy(LUSH).lerp(SAV, sstep(15, 23, lat)).lerp(SAVDRY, sstep(0.35, 0.75, dry)); }
        else if (arabia) b.copy(SAV).lerp(SAVDRY, 0.55 + (n - 0.5));
        else if (otherDesert) b.copy(a);
        a.offsetHSL(0, 0, (n - 0.5) * 0.1); b.offsetHSL(0, 0, (n - 0.5) * 0.1);
        // lakes of the green interval: Mega-Chad (the largest), Megafezzan, and smaller basins
        const L = Math.min(lakeIn(lon, lat, 16.8, 15.2, 6.0, 4.4, n2), lakeIn(lon, lat, 13, 26.5, 2.1, 1.4, n2), lakeIn(lon, lat, 27, 18.8, 1.2, 0.9, n2), lakeIn(lon, lat, 3.5, 21, 1.0, 0.8, n2), lakeIn(lon, lat, -6, 16.5, 1.4, 0.9, n2));
        if (L < 1) b.copy(LAKEC).lerp(LAKES, sstep(0.55, 1, L));
        if (lakeIn(lon, lat, 14.3, 13.2, 0.7, 0.55, 0.5) < 1) a.copy(LAKEC);
      } else { a.copy(OCEAN).lerp(SHELF, Math.min(1, near[i] * 2.4)).offsetHSL(0, 0, (n - 0.5) * 0.05); if (Math.abs(lat) > 72) a.lerp(ICE, 0.25 * sstep(72, 85, Math.abs(lat))); b.copy(a); }
      past.set([toSrgb(b.r), toSrgb(b.g), toSrgb(b.b), 255], i * 4); now.set([toSrgb(a.r), toSrgb(a.g), toSrgb(a.b), 255], i * 4); } }
  const tex = (d: Uint8Array) => { const t = dataTex(GW, GH, (o) => o.set(d)); t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t; };
  return { past: tex(past), now: tex(now) };
};
/** a sphere (or a part of one) whose u follows longitude across the whole texture */
const globeGeo = (r: number, phiStart = 0, phiLength = TAU, thetaStart = 0, thetaLength = Math.PI, w = 160, h = 96) => {
  const g = new THREE.SphereGeometry(r, w, h, phiStart, phiLength, thetaStart, thetaLength), uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setX(i, (phiStart + uv.getX(i) * phiLength) / TAU);
  return g; };
/** lon/lat (degrees) on a sphere: north +y, lon 0 at +x, lon 90E at -z (as the sphere's texture lies) */
export const fromLL = (lon: number, lat: number, r = 1) => v3(r * Math.cos(lat * RAD) * Math.cos(lon * RAD), r * Math.sin(lat * RAD), -r * Math.cos(lat * RAD) * Math.sin(lon * RAD));
/** turn a globe so the place lon/lat faces +z (the camera), turned a further `spin` radians westward */
export const faceLL = (o: THREE.Object3D, lon: number, lat: number, spin = 0) => { o.rotation.set(lat * RAD, -Math.PI / 2 - lon * RAD + spin, 0, "XYZ"); };
export type Earth = { root: THREE.Group; ball: THREE.Mesh; atmo: THREE.Mesh; sunCap: THREE.Mesh; band: THREE.Mesh };
export type Split = { root: THREE.Group; seam: THREE.Mesh; halo: THREE.Mesh };
const atmosphere = (r = 1.07) => mesh(sphere(r, 64, 32), new THREE.MeshBasicMaterial({ color: "#7fd4ff", transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, toneMapped: false, fog: false }));
const buildEarth = (map: THREE.Texture): Earth => { const root = new THREE.Group();
  const ball = mesh(globeGeo(1), new THREE.MeshPhysicalMaterial({ map, roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.3 })); root.add(ball);
  const atmo = atmosphere(); root.add(atmo);
  const sunCap = mesh(globeGeo(1.012, 0, TAU, (90 - 42) * RAD, 36 * RAD, 96, 24), add("#ffcf5a", 0)); root.add(sunCap);
  const band = mesh(globeGeo(1.018, (-22 + 180) * RAD, 64 * RAD, (90 - 25) * RAD, 20 * RAD, 48, 16), add("#5fe6ff", 0)); root.add(band);
  return { root, ball, atmo, sunCap, band }; };
const buildSplit = (past: THREE.Texture, now: THREE.Texture): Split => { const root = new THREE.Group(), L = 15;
  root.add(mesh(globeGeo(1, (L + 180) * RAD, Math.PI), new THREE.MeshPhysicalMaterial({ map: now, roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.3 })));
  root.add(mesh(globeGeo(1, L * RAD, Math.PI), new THREE.MeshPhysicalMaterial({ map: past, roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.3 })));
  root.add(atmosphere());
  const seam = mesh(new THREE.TorusGeometry(1.006, 0.014, 8, 160), glow("#fff3b0", 2.2)); seam.rotation.y = L * RAD; root.add(seam);
  const halo = mesh(new THREE.TorusGeometry(1.01, 0.05, 8, 160), add("#ffe680", 0.35)); halo.rotation.y = L * RAD; root.add(halo);
  return { root, seam, halo }; };

// ---------------------------------------------------------------- THE ORBIT MODEL
export type Orbit = { root: THREE.Group; sun: THREE.Group; ring: THREE.Mesh; earth: THREE.Group; prec: THREE.Group; tilt: THREE.Group; spin: THREE.Group; cone: THREE.Mesh; axis: THREE.Mesh; R: number };
const buildOrbit = (map: THREE.Texture): Orbit => { const root = new THREE.Group(), R = 1.9;
  const sun = new THREE.Group(); root.add(sun); sun.add(mesh(sphere(0.42, 48, 32), glow("#fff1b0", 1.6))); sun.add(haloCard("#ffd46a", 1.6, 0.6)); sun.add(haloCard("#ff9a3a", 3.4, 0.25));
  const pts = Array.from({ length: 200 }, (_, i) => { const a = (i / 200) * TAU; return v3(Math.cos(a) * R * 1.03, 0, Math.sin(a) * R); });
  const ring = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 400, 0.012, 8, true), glow("#9fd8ff", 1.4)); root.add(ring);
  const earth = new THREE.Group(); root.add(earth);
  const prec = new THREE.Group(); earth.add(prec); const tilt = new THREE.Group(); tilt.rotation.z = 23.4 * RAD; prec.add(tilt); const spin = new THREE.Group(); tilt.add(spin);
  spin.add(mesh(globeGeo(0.26, 0, TAU, 0, Math.PI, 64, 40), new THREE.MeshPhysicalMaterial({ map, roughness: 0.6, clearcoat: 0.3 }))); spin.add(atmosphere(0.28));
  const axis = mesh(cyl(0.009, 0.009, 0.9, 8), glow("#ffffff", 1.6)); tilt.add(axis);
  const nip = mesh(sphere(0.022, 10, 8), glow("#ff6b6b", 1.8)); nip.position.y = 0.45; tilt.add(nip);
  const cr = 0.45 * Math.sin(23.4 * RAD), cone = mesh(new THREE.TorusGeometry(cr, 0.006, 6, 80), glow("#ffd34a", 1.6)); cone.rotation.x = Math.PI / 2; cone.position.y = 0.45 * Math.cos(23.4 * RAD); earth.add(cone);
  return { root, sun, ring, earth, prec, tilt, spin, cone, axis, R }; };

// ---------------------------------------------------------------- THE WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; sky: Sky;
  mike: Mike; capsule: THREE.Group; portal: Portal; platform: THREE.Group; land: Land; weather: Weather; beasts: Beast[]; people: Person[]; huts: THREE.Group; fire: THREE.Group; canoe: THREE.Group; birds: Bird[];
  past: Earth; split: Split; orbit: Orbit; sparkles: THREE.Group; stars: THREE.InstancedMesh };
export const buildWorld = (_env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.7); key.position.set(6, 9, 7); scene.add(key, key.target); softShadows(key, { size: 7, mapSize: 2048, far: 80 });
  const rimA = new THREE.DirectionalLight("#ffd9a8", 1.6); rimA.position.set(-6, 4, -7); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#9fe2ff", 1.2); rimB.position.set(7, 3, -6); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#d6ecff", "#a07a4a", 1.0); scene.add(fill);
  const fog = new THREE.Fog("#f4dcae", 30, 95); scene.fog = fog;
  const sky = buildSky(); scene.add(sky.mesh);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const capsule = buildCapsule(); scene.add(capsule);
  const portal = buildPortal(); scene.add(portal.root);
  const platform = buildPlatform(); scene.add(platform);
  const land = buildLand(); scene.add(land.root);
  const weather = buildWeather(); weather.clouds.forEach((c) => scene.add(c)); scene.add(weather.rain, weather.motes);
  const beasts = [...Array.from({ length: 8 }, () => buildBeast(false)), buildBeast(true), buildBeast(true)]; beasts.forEach((b) => scene.add(b.root));
  const people = [buildPerson("#e0563a", "#7a4a30", "staff"), buildPerson("#f2c14e", "#6a3f28", "pot"), buildPerson("#3f8fc9", "#8a5636", "none"), buildPerson("#f4efe2", "#5e3826", "none"), buildPerson("#c44f86", "#74462c", "none"), buildPerson("#e9a04a", "#6a3f28", "none")];
  people.forEach((p) => scene.add(p.root));
  const huts = new THREE.Group(); scene.add(huts); { const r = rand(4800); for (let i = 0; i < 4; i++) huts.add(buildHut(r)); }
  const fire = new THREE.Group(); scene.add(fire);
  { for (let i = 0; i < 4; i++) { const lg = mesh(cyl(0.03, 0.03, 0.4, 6), satin("#5a3a22", 0.9)); lg.rotation.set(Math.PI / 2 - 0.3, (i / 4) * TAU, 0, "YXZ"); lg.position.y = 0.06; fire.add(lg); }
    const fl = mesh(new THREE.ConeGeometry(0.1, 0.3, 10), glow("#ffb03a", 1.8)); fl.position.y = 0.2; fl.name = "flame"; fire.add(fl); const fh = haloCard("#ffb03a", 0.8, 0.5); fh.position.y = 0.2; fire.add(fh); }
  const canoe = buildCanoe(); scene.add(canoe);
  const birds = Array.from({ length: 10 }, () => buildBird()); birds.forEach((b) => scene.add(b.root));
  const { past: pastTex, now: nowTex } = paintEarths();
  const past = buildEarth(pastTex); scene.add(past.root);
  const split = buildSplit(pastTex, nowTex); scene.add(split.root);
  const orbit = buildOrbit(nowTex); scene.add(orbit.root);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const stars = new THREE.InstancedMesh(sphere(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#dff2ff").multiplyScalar(1.6), toneMapped: false, fog: false }), 900);
  { const r = rand(4900), m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 900; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 90 + r() * 20, s = 0.6 + r() * 2.0; m.compose(new THREE.Vector3().setFromSphericalCoords(d, b, a), q, new THREE.Vector3(s, s, s)); stars.setMatrixAt(i, m); } }
  stars.frustumCulled = false; scene.add(stars);
  return { scene, key, rimA, rimB, fill, fog, sky, mike, capsule, portal, platform, land, weather, beasts, people, huts, fire, canoe, birds, past, split, orbit, sparkles, stars };
};
export type Name = "mike" | "capsule" | "portal" | "platform" | "land" | "sky" | "clouds" | "rain" | "motes" | "beasts" | "people" | "huts" | "fire" | "canoe" | "birds" | "past" | "split" | "orbit" | "sparkles" | "stars";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D[]> = { mike: [w.mike.rig.root], capsule: [w.capsule], portal: [w.portal.root], platform: [w.platform], land: [w.land.root], sky: [w.sky.mesh], clouds: w.weather.clouds, rain: [w.weather.rain], motes: [w.weather.motes],
    beasts: w.beasts.map((b) => b.root), people: w.people.map((p) => p.root), huts: [w.huts], fire: [w.fire], canoe: [w.canoe], birds: w.birds.map((b) => b.root), past: [w.past.root], split: [w.split.root], orbit: [w.orbit.root], sparkles: [w.sparkles], stars: [w.stars] };
  for (const [k, os] of Object.entries(objs)) for (const o of os) o.visible = on.has(k as Name);
};
