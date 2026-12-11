// THE NEUTRON STAR FILM'S WORLD. Characters and props of "A Billion-Ton Teaspoon!", built once (memo) and posed
// from the frame alone by the shots in neutron.ts.
//
//   Spoon      a silver teaspoon with a tiny glowing bead in its bowl; a hologram copy of it for the comparison.
//   Mountain   a rounded cartoon peak with a snow cap, as a cyan hologram and as a huge violet silhouette.
//   Stars      the neutron star (a small blue-white ball with a soft flare), the red supergiant (granulated
//              surface, a stylised cutaway of glowing layers inside), a hologram of collapsing layers round a
//              bright core, the supernova (an expanding shell of glowing gas and filaments), a golden Sun model.
//   Matter     a dense lattice of glossy particles (mostly neutrons) with a tunnel through it.
//   Places     an observatory with a round window, a spaceship's window wall and its outside (a white rounded
//              ship with a glass cockpit), a miniature hologram city, measuring guides.
//   Kit        Mike (from the tortoise film) in his glass capsule, the balance scale and platforms (from the GPS
//              film), sparkles, a star field.
// ALL OF IT IS A STYLISED ILLUSTRATION: the layers, particles, sizes and the teaspoon are not to scale or
// literal. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { haloCard } from "./glowWorld";
import { buildCapsule } from "./eiffelWorld";
import { buildScale, buildPlatform, type Scale } from "./gpsWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.7) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.2) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.08 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false });
const holo = (color: THREE.ColorRepresentation, opacity = 0.22) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.4), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false });
const holoWire = (color: THREE.ColorRepresentation, opacity = 0.4) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), wireframe: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const shadowAll = (o: THREE.Object3D, on = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = on; (c as THREE.Mesh).receiveShadow = on; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
const noise3 = (seed: number) => {
  const r = rand(seed), P = Array.from({ length: 512 }, () => r());
  const h = (x: number, y: number, z: number) => P[(((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 512];
  const sm = (t: number) => t * t * (3 - 2 * t), l = (a: number, b: number, t: number) => a + (b - a) * t;
  const n = (x: number, y: number, z: number) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), xf), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf), zf); };
  return (x: number, y: number, z: number, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };
};
/** an equirectangular glowing surface: granulation painted between two colours (sRGB bytes) */
const surfaceTex = (seed: number, a: string, b: string, scale = 6) => {
  const fbm = noise3(seed), W = 512, H = 256, ca = new THREE.Color(a), cb = new THREE.Color(b), c = new THREE.Color();
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lon = (x / W) * TAU, lat = (0.5 - y / H) * Math.PI, px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
    const v = Math.min(1, Math.max(0, (fbm(px * scale + 9, py * scale + 9, pz * scale + 9) - 0.3) * 2.2)); c.copy(ca).lerp(cb, v);
    d.set([c.r, c.g, c.b].map((k) => Math.round(255 * (k <= 0.0031308 ? 12.92 * k : 1.055 * Math.pow(k, 1 / 2.4) - 0.055))).concat(255), (y * W + x) * 4); } });
};
/** a soft round glow with four thin spikes, for star flares */
const FLARE = dataTex(256, 256, (d) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const dx = (x + 0.5 - 128) / 128, dy = (y + 0.5 - 128) / 128, r = Math.hypot(dx, dy);
  const core = Math.exp(-r * r * 18), spike = Math.exp(-Math.abs(dx) * 60) * Math.max(0, 1 - Math.abs(dy)) ** 2 + Math.exp(-Math.abs(dy) * 60) * Math.max(0, 1 - Math.abs(dx)) ** 2, a = Math.min(1, core + 0.8 * spike);
  d.set([255, 255, 255, Math.round(255 * a)], (y * 256 + x) * 4); } }, false);
const flareCard = (color: string, size: number, opacity = 1) => { const m = mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.4), map: FLARE, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); m.userData.bill = true; m.renderOrder = 6; return m; };

// ---------------------------------------------------------------- SPOON and MOUNTAIN
export type Spoon = { root: THREE.Group; bead: THREE.Group; holo: boolean };
const buildSpoon = (hologram: boolean): Spoon => {
  const root = new THREE.Group(), mat: THREE.Material = hologram ? holo("#62e8ff", 0.3) : metal("#e6ecf5", 0.14);
  const bowl = mesh(new THREE.SphereGeometry(0.5, 48, 20, 0, TAU, Math.PI / 2, Math.PI / 2), mat); bowl.scale.set(0.62, 0.32, 0.86); bowl.position.y = 0.16; root.add(bowl);
  const lip = mesh(new THREE.TorusGeometry(0.5, 0.025, 10, 64), mat); lip.rotation.x = Math.PI / 2; lip.scale.set(0.62, 0.86, 1); lip.position.y = 0.16; root.add(lip);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.16, -0.42), new THREE.Vector3(0, 0.2, -0.7), new THREE.Vector3(0, 0.3, -1.1), new THREE.Vector3(0, 0.42, -1.5)]);
  const handle = mesh(new THREE.TubeGeometry(curve, 40, 0.045, 12), mat); handle.scale.x = 1.6; root.add(handle);
  const end = mesh(sphere(0.09, 24, 16), mat); end.scale.set(1.3, 0.5, 1.6); end.position.set(0, 0.43, -1.55); root.add(end);
  if (hologram) { const w = mesh(new THREE.SphereGeometry(0.5, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2), holoWire("#9ff4ff", 0.5)); w.scale.copy(bowl.scale); w.position.copy(bowl.position); root.add(w); }
  else shadowAll(root);
  const bead = new THREE.Group(); bead.position.set(0, 0.1, 0.02); root.add(bead);
  bead.add(mesh(sphere(0.075, 32, 20), glow("#dff4ff", 2.6))); bead.add(haloCard("#8fd8ff", 0.55, 0.7)); bead.add(flareCard("#bfe8ff", 0.9, 0.8));
  return { root, bead, holo: hologram };
};
const mountainGeo = (seed: number) => {
  const g = new THREE.ConeGeometry(2, 2.6, 96, 30, true), p = g.attributes.position, fbm = noise3(seed), col = new Float32Array(p.count * 3), c = new THREE.Color();
  const rock = new THREE.Color("#7b6fb0"), rock2 = new THREE.Color("#5c5a9a"), snow = new THREE.Color("#f4f8ff"), grass = new THREE.Color("#5a9a6a");
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i), h = (v.y + 1.3) / 2.6, a = Math.atan2(v.z, v.x);
    const bump = 1 + 0.22 * (fbm(Math.cos(a) * 2 + 3, v.y * 1.3, Math.sin(a) * 2 + 3) - 0.5) * 2, r = Math.hypot(v.x, v.z) * bump * (1 - 0.25 * Math.sin(Math.PI * h) * 0.6);
    v.x = Math.cos(a) * r; v.z = Math.sin(a) * r; v.y = v.y * (1 + 0.06 * Math.sin(a * 3)); p.setXYZ(i, v.x, v.y, v.z);
    const sn = h + 0.08 * Math.sin(a * 7) > 0.7; c.copy(rock2).lerp(rock, fbm(v.x * 2, v.y * 2, v.z * 2)); if (h < 0.15) c.lerp(grass, 0.6); if (sn) c.copy(snow); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.translate(0, 1.3, 0); return g;
};
export type Mountain = { root: THREE.Group };
const buildMountain = (hologram: boolean): Mountain => {
  const root = new THREE.Group(), g = mountainGeo(hologram ? 5 : 8);
  if (hologram) { root.add(mesh(g, holo("#62e8ff", 0.16))); root.add(mesh(g, holoWire("#9ff4ff", 0.22))); const base = mesh(new THREE.RingGeometry(1.9, 2.05, 96), holo("#62e8ff", 0.6)); base.rotation.x = -Math.PI / 2; base.position.y = 0.01; root.add(base); }
  else { const m = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; root.add(m);
    for (const [x, z, s] of [[-2.6, 0.6, 0.62], [2.4, 0.9, 0.55], [-1.2, 1.6, 0.4]]) { const k = mesh(mountainGeo(20 + x), m.material); k.position.set(x, 0, z); k.scale.set(s, s * 0.9, s); root.add(k); } }
  return { root };
};

// ---------------------------------------------------------------- STARS
export type NStar = { root: THREE.Group; ball: THREE.Mesh; flares: THREE.Mesh[] };
const buildNeutronStar = (): NStar => {
  const root = new THREE.Group();
  const ball = mesh(sphere(1, 64, 48), new THREE.MeshBasicMaterial({ map: surfaceTex(41, "#4a8fe0", "#e8f6ff", 7), toneMapped: false, fog: false })); (ball.material as THREE.MeshBasicMaterial).color.setScalar(1.15); root.add(ball);
  const flares = [haloCard("#7fc8ff", 3.2, 0.75), haloCard("#b58cff", 7, 0.28), flareCard("#cfeaff", 9, 0.9)]; flares.forEach((f) => root.add(f));
  return { root, ball, flares };
};
export type Giant = { root: THREE.Group; shell: THREE.Mesh; cut: THREE.Group; glowCard: THREE.Mesh };
const buildGiant = (): Giant => {
  const root = new THREE.Group(), tex = surfaceTex(17, "#c0281e", "#ff9a3a", 5);
  const shell = mesh(sphere(1, 96, 64), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, opacity: 1, fog: false })); (shell.material as THREE.MeshBasicMaterial).color.setScalar(1.2); root.add(shell);
  // the cutaway: nested glowing layers with a quarter wedge removed, facing the viewer
  const cut = new THREE.Group(); root.add(cut);
  const layers: [number, string, THREE.Texture | null][] = [[1, "#ff6a3a", tex], [0.72, "#ffa43a", null], [0.48, "#ffe07a", null], [0.26, "#ffffff", null]];
  layers.forEach(([r, c, t], i) => {
    const m = mesh(new THREE.SphereGeometry(r * 0.995, 96, 64, Math.PI * 0.25, Math.PI * 1.5), new THREE.MeshBasicMaterial({ map: t ?? undefined, color: new THREE.Color(c).multiplyScalar(i ? 1.25 : 1.2), side: THREE.DoubleSide, toneMapped: false, fog: false }));
    cut.add(m);
    // the flat cut faces: two half-discs closing each layer's wedge
    for (const a of [Math.PI * 0.25, Math.PI * 1.75]) { const d = mesh(new THREE.CircleGeometry(r * 0.99, 64, -Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.95 + 0.12 * i), side: THREE.DoubleSide, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -i, polygonOffsetUnits: -i })); d.rotation.y = a + Math.PI; cut.add(d); }
  });
  cut.rotation.y = Math.PI / 2;                                              // the open wedge (round phi = 0, -x) turned to look down +z
  const glowCard = haloCard("#ff7a3a", 3.6, 0.5); root.add(glowCard);
  return { root, shell, cut, glowCard };
};
export type Collapse = { root: THREE.Group; shells: THREE.Group[]; core: THREE.Group };
const buildCollapse = (): Collapse => {
  const root = new THREE.Group(), cols = ["#ff7a5a", "#ffb35a", "#ffe07a", "#9fe8ff"];
  const shells = cols.map((c, i) => { const g = new THREE.Group(); g.add(mesh(new THREE.IcosahedronGeometry(1, 3), holoWire(c, 0.35))); g.add(mesh(sphere(0.995, 48, 32), holo(c, 0.07 + 0.02 * i))); root.add(g); return g; });
  const core = new THREE.Group(); core.add(mesh(sphere(0.12, 32, 20), glow("#e8f6ff", 2.6))); core.add(haloCard("#8fd8ff", 0.7, 0.7)); core.add(flareCard("#cfeaff", 1.3, 0.75)); root.add(core);
  return { root, shells, core };
};
export type Nova = { root: THREE.Group; puffs: THREE.InstancedMesh; dirs: { d: THREE.Vector3; s: number; size: number }[]; fil: THREE.Mesh[]; flash: THREE.Mesh; remnant: THREE.Group };
const buildNova = (): Nova => {
  const root = new THREE.Group(), r = rand(61), N = 900, cols = ["#ff6ab0", "#ffb35a", "#ffe07a", "#7fe0ff", "#b58cff"];
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), N);
  const dirs: Nova["dirs"] = [], c = new THREE.Color();
  for (let i = 0; i < N; i++) { const d = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); if (d.lengthSq() < 0.01) d.set(1, 0, 0); d.normalize(); dirs.push({ d, s: 0.82 + 0.3 * r() + 0.1 * Math.sin(d.x * 9) * Math.cos(d.y * 7), size: 0.05 + 0.1 * r() });
    puffs.setColorAt(i, c.set(cols[Math.floor(r() * cols.length)]).multiplyScalar(0.6)); }
  puffs.frustumCulled = false; root.add(puffs);
  const fil: THREE.Mesh[] = [];
  for (let k = 0; k < 18; k++) { const d = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(), side = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(d).normalize();
    const pts = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return d.clone().multiplyScalar(0.1 + u).add(side.clone().multiplyScalar(0.12 * Math.sin(u * 7 + k))); });
    const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[k % cols.length]).multiplyScalar(1.5), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); m.frustumCulled = false; root.add(m); fil.push(m); }
  const flash = flareCard("#fff4e0", 6, 1); root.add(flash);
  const remnant = new THREE.Group(); remnant.add(mesh(sphere(0.05, 24, 16), glow("#e8f6ff", 2.6))); remnant.add(flareCard("#cfeaff", 0.9, 1)); root.add(remnant);
  return { root, puffs, dirs, fil, flash, remnant };
};
export type SunModel = { root: THREE.Group };
const buildSun = (): SunModel => { const root = new THREE.Group(); const b = mesh(sphere(1, 64, 48), new THREE.MeshBasicMaterial({ map: surfaceTex(23, "#ff9a1a", "#fff07a", 7), toneMapped: false, fog: false })); (b.material as THREE.MeshBasicMaterial).color.setScalar(1.15); root.add(b); root.add(haloCard("#ffc23a", 3.2, 0.5)); return { root }; };

// ---------------------------------------------------------------- MATTER, CITY, PLACES
export type Lattice = { root: THREE.InstancedMesh };
/** close-packed glossy particles round a tunnel along -z at height y=0 (radius 0.8) */
const buildLattice = (): Lattice => {
  const s = 0.5, pts: [number, number, number, boolean][] = [], r = rand(5);
  for (let k = 0; k < 64; k++) for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
    const x = (i + (j % 2 ? 0.5 : 0) + (k % 2 ? 0.25 : 0)) * s, y = j * s * 0.87, z = 3 - k * s * 0.82;
    const ax = 0.6 * Math.sin(z * 0.18), ay = 0.4 * Math.sin(z * 0.11 + 1);
    if (Math.hypot(x - ax, y - ay) < 0.95) continue;
    pts.push([x, y, z, r() < 0.12]);
  }
  const m = new THREE.InstancedMesh(sphere(0.235, 32, 20), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, emissive: new THREE.Color("#1a3a8a"), emissiveIntensity: 0.6 }), pts.length);
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  pts.forEach(([x, y, z, p], i) => { mx.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); m.setMatrixAt(i, mx); m.setColorAt(i, c.set(p ? "#ff8fb4" : i % 3 ? "#7fa8ff" : "#9fd0ff")); });
  m.frustumCulled = false;
  return { root: m };
};
/** the tunnel's centre line at depth z, as the lattice was carved */
export const tunnelAt = (z: number) => new THREE.Vector3(0.6 * Math.sin(z * 0.18), 0.4 * Math.sin(z * 0.11 + 1), z);
export type MiniCity = { root: THREE.Group };
const buildMiniCity = (): MiniCity => {
  const root = new THREE.Group(), r = rand(14), items: [number, number, number, number][] = [];
  for (let i = 0; i < 400 && items.length < 120; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.92, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 0.05 || Math.abs(z) < 0.05) continue; const w = 0.06 + r() * 0.08; if (items.some(([ox, oz, ow]) => Math.abs(ox - x) < (w + ow) / 2 + 0.02 && Math.abs(oz - z) < (w + ow) / 2 + 0.02)) continue; items.push([x, z, w, 0.06 + r() * (0.45 - d * 0.3)]); }
  const g = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), holo("#62e8ff", 0.35), items.length), e = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), holoWire("#9ff4ff", 0.5), items.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(); items.forEach(([x, z, w, h], i) => { m.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(w, h, w)); g.setMatrixAt(i, m); e.setMatrixAt(i, m); });
  root.add(g, e);
  const disc = mesh(new THREE.CircleGeometry(1, 64), holo("#62e8ff", 0.18)); disc.rotation.x = -Math.PI / 2; root.add(disc);
  const ring = mesh(new THREE.RingGeometry(0.98, 1.02, 96), holo("#9ff4ff", 0.8)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.002; root.add(ring);
  for (const a of [0, Math.PI / 2]) { const road = mesh(new THREE.PlaneGeometry(2, 0.06), holo("#ffffff", 0.35)); road.rotation.set(-Math.PI / 2, 0, a); road.position.y = 0.003; root.add(road); }
  return { root };
};
export type Guide = { root: THREE.Group; bar: THREE.Mesh; ends: THREE.Mesh[] };
const buildGuide = (color: string): Guide => { const root = new THREE.Group(), m = glow(color, 1.6); const bar = mesh(new THREE.BoxGeometry(1, 0.025, 0.025), m); root.add(bar); const ends = [-1, 1].map((s) => { const e = mesh(new THREE.BoxGeometry(0.025, 0.16, 0.025), m); e.position.x = s * 0.5; root.add(e); return e; }); return { root, bar, ends }; };
/** set a guide's length (its width stays fixed) */
export const guideLen = (g: Guide, len: number) => { g.bar.scale.x = len; g.ends[0].position.x = -len / 2; g.ends[1].position.x = len / 2; };
export type Wall = { root: THREE.Group; frameMat: THREE.MeshBasicMaterial; wallMat: THREE.MeshPhysicalMaterial };
/** a wall with a round window (radius 1) in it: the observatory's and the spaceship's */
const buildWall = (): Wall => {
  const root = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(-9, -6); sh.lineTo(9, -6); sh.lineTo(9, 8); sh.lineTo(-9, 8); sh.lineTo(-9, -6);
  const hole = new THREE.Path(); hole.absarc(0, 0, 1, 0, TAU, true); sh.holes.push(hole);
  const wallMat = satin("#2a2f6e", 0.6), wall = mesh(new THREE.ShapeGeometry(sh, 96), wallMat); wall.receiveShadow = true; root.add(wall);
  const frame = mesh(new THREE.TorusGeometry(1.0, 0.09, 20, 128), glossy("#e9eef7", 0.25)); frame.position.z = 0.04; root.add(frame);
  const frameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#62e8ff").multiplyScalar(1.6), toneMapped: false }); const lit = mesh(new THREE.TorusGeometry(1.1, 0.022, 10, 128), frameMat); lit.position.z = 0.05; root.add(lit);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = mesh(sphere(0.035, 12, 8), metal("#c9d1e3")); b.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0.12); root.add(b); }
  const glass = mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshPhysicalMaterial({ color: "#c6f6ff", roughness: 0.04, transparent: true, opacity: 0.08, clearcoat: 1, depthWrite: false })); root.add(glass);
  return { root, frameMat, wallMat };
};
export type Ship = { root: THREE.Group; seat: THREE.Object3D; engine: THREE.Mesh };
const buildShip = (): Ship => {
  const root = new THREE.Group(), white = glossy("#f2f5fb", 0.25), teal = glossy("#17b8ab", 0.25);
  const hull = mesh(new THREE.CapsuleGeometry(0.9, 2.4, 16, 48), white); hull.rotation.z = Math.PI / 2; hull.scale.set(1, 1, 0.9); root.add(hull);
  for (const x of [-0.7, 0.4]) { const band = mesh(new THREE.TorusGeometry(0.9, 0.05, 12, 64), teal); band.rotation.y = Math.PI / 2; band.position.x = x; band.scale.set(1, 1, 0.9); root.add(band); }
  for (const a of [0, (2 * TAU) / 3, TAU / 3]) { const fin = mesh(new RoundedBoxGeometry(0.7, 0.08, 0.6, 3, 0.03), glossy("#ff8a5c", 0.3)); fin.position.set(-1.7, Math.cos(a) * 0.75, Math.sin(a) * 0.68); fin.rotation.x = -a; root.add(fin); }
  const noz = mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.4, 48, 1, true), metal("#9aa6c0", 0.3)); noz.rotation.z = Math.PI / 2; noz.position.x = -2.2; root.add(noz);
  const engine = mesh(new THREE.CircleGeometry(0.44, 48), glow("#7fe0ff", 2)); engine.rotation.y = -Math.PI / 2; engine.position.x = -2.38; root.add(engine);
  const eh = haloCard("#7fe0ff", 2.2, 0.55); eh.position.x = -2.5; root.add(eh);
  for (let i = 0; i < 3; i++) { const w = mesh(new THREE.CircleGeometry(0.13, 32), glow("#ffe680", 1.4)); w.position.set(-0.9 + i * 0.45, 0.1, 0.83); root.add(w); }
  const seat = new THREE.Object3D(); seat.position.set(0.9, 0.72, 0); root.add(seat);
  shadowAll(root);
  return { root, seat, engine };
};

// ---------------------------------------------------------------- WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; cool: THREE.PointLight;
  mike: Mike; capsule: THREE.Group; spoon: Spoon; holoSpoon: Spoon; holoMountain: Mountain; mountain: Mountain; nstar: NStar; giant: Giant; collapse: Collapse; nova: Nova; sun: SunModel;
  lattice: Lattice; city: MiniCity; guides: Guide[]; wall: Wall; ship: Ship; scale: Scale; platforms: THREE.Group[]; floor: THREE.Mesh; sparkles: THREE.Group; stars: THREE.InstancedMesh };
export const buildWorld = (_env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.7); key.position.set(6, 9, 7); scene.add(key, key.target); softShadows(key, { size: 6, mapSize: 2048, far: 60 });
  const rimA = new THREE.DirectionalLight("#c79bff", 2.0); rimA.position.set(-6, 4, -7); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.3); rimB.position.set(7, 3, -6); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe8ff", "#3a3a7a", 1.0); scene.add(fill);
  const warm = new THREE.PointLight("#ffb35a", 0, 12, 1.6), cool = new THREE.PointLight("#7fc8ff", 0, 12, 1.6); scene.add(warm, cool);
  scene.fog = new THREE.Fog("#0b0a33", 1000, 3000);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const capsule = buildCapsule(); scene.add(capsule);
  const spoon = buildSpoon(false), holoSpoon = buildSpoon(true); scene.add(spoon.root, holoSpoon.root);
  const holoMountain = buildMountain(true), mountain = buildMountain(false); scene.add(holoMountain.root, mountain.root);
  const nstar = buildNeutronStar(); scene.add(nstar.root);
  const giant = buildGiant(); scene.add(giant.root);
  const collapse = buildCollapse(); scene.add(collapse.root);
  const nova = buildNova(); scene.add(nova.root);
  const sun = buildSun(); scene.add(sun.root);
  const lattice = buildLattice(); scene.add(lattice.root);
  const city = buildMiniCity(); scene.add(city.root);
  const guides = [buildGuide("#ffd34a"), buildGuide("#ffd34a")]; guides.forEach((g) => scene.add(g.root));
  const wall = buildWall(); scene.add(wall.root);
  const ship = buildShip(); scene.add(ship.root);
  const scale = buildScale(); scene.add(scale.root);
  const platforms = [buildPlatform(), buildPlatform(), buildPlatform()]; platforms.forEach((p) => scene.add(p));
  const floor = mesh(new THREE.CircleGeometry(14, 96), glossy("#1d2260", 0.35)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const stars = new THREE.InstancedMesh(sphere(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#dff2ff").multiplyScalar(1.6), toneMapped: false, fog: false }), 800);
  { const r = rand(77), m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 800; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 90 + r() * 20, s = 0.6 + r() * 2.0; m.compose(new THREE.Vector3().setFromSphericalCoords(d, b, a), q, new THREE.Vector3(s, s, s)); stars.setMatrixAt(i, m); } }
  stars.frustumCulled = false; scene.add(stars);
  return { scene, key, rimA, rimB, fill, warm, cool, mike, capsule, spoon, holoSpoon, holoMountain, mountain, nstar, giant, collapse, nova, sun, lattice, city, guides, wall, ship, scale, platforms, floor, sparkles, stars };
};
export type Name = "mike" | "capsule" | "spoon" | "holoSpoon" | "holoMountain" | "mountain" | "nstar" | "giant" | "collapse" | "nova" | "sun" | "lattice" | "city" | "guide0" | "guide1" | "wall" | "ship" | "scale" | "plat0" | "plat1" | "plat2" | "floor" | "sparkles" | "stars";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, capsule: w.capsule, spoon: w.spoon.root, holoSpoon: w.holoSpoon.root, holoMountain: w.holoMountain.root, mountain: w.mountain.root, nstar: w.nstar.root, giant: w.giant.root,
    collapse: w.collapse.root, nova: w.nova.root, sun: w.sun.root, lattice: w.lattice.root, city: w.city.root, guide0: w.guides[0].root, guide1: w.guides[1].root, wall: w.wall.root, ship: w.ship.root, scale: w.scale.root,
    plat0: w.platforms[0], plat1: w.platforms[1], plat2: w.platforms[2], floor: w.floor, sparkles: w.sparkles, stars: w.stars };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k as Name);
};
