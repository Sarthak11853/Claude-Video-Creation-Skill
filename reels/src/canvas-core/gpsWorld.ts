// THE GPS FILM'S WORLD. Characters and props of "Your GPS Works Because Time Moves Differently in Space!", built
// once (memo) and posed from the frame alone by the shots in gps.ts.
//
//   City       a miniature city of rounded pastel towers with lit windows, streets, street lamps and a round
//              park; twilight or dawn is set per frame (window and lamp glow).
//   Earth      a cartoon planet: oceans, green and sandy continents and ice caps painted from seeded noise, a
//              cloud shell and a blue atmosphere rim.
//   Satellite  a stylised navigation satellite (no real design or logo): a gold-foil body, two blue solar
//              wings, a dish, rods, and a glowing clock module on its front. Four copies.
//   Clocks     analog clocks without numerals (tick marks only): a glowing rim, a cream face, hour, minute and
//              second hands set from a time value. A glowing arc shows a lag or a lead between two clocks.
//   Signals    glowing pulses, beams and translucent distance spheres; a gravity well (a funnel of glowing
//              rings and spokes) with a glass elevator; a futuristic balance scale; rolling hills with map
//              pins and a dashed route; a calibration console with a big dial.
//   Kit        Mike (from the tortoise film) with his phone and his glass capsule, sparkles.
// THE CLOCK DIFFERENCES ARE EXAGGERATED: the real effects are microseconds a day. Everything is seeded; nothing
// reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Ctx, Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { haloCard } from "./glowWorld";
import { buildCapsule } from "./eiffelWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.7) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const shadowAll = (o: THREE.Object3D, on = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = on; (c as THREE.Mesh).receiveShadow = on; } });
const lumpy = (r: number, seed: number, amt = 0.15, detail = 3) => {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, rr = rand(seed), ph = [rr() * 6, rr() * 6, rr() * 6];
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + amt * (Math.sin(v.x * 5 / r + ph[0]) * Math.sin(v.y * 4 / r + ph[1]) * Math.sin(v.z * 6 / r + ph[2])); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
/** seeded value noise and fbm, for the planet */
const noise3 = (seed: number) => {
  const r = rand(seed), P = Array.from({ length: 512 }, () => r());
  const h = (x: number, y: number, z: number) => P[(((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 512];
  const sm = (t: number) => t * t * (3 - 2 * t);
  const n = (x: number, y: number, z: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    const l = (a: number, b: number, t: number) => a + (b - a) * t;
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), xf), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf), zf);
  };
  return (x: number, y: number, z: number, oct = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };
};

// ---------------------------------------------------------------- EARTH
export type Earth = { root: THREE.Group; ball: THREE.Mesh; clouds: THREE.Mesh; atmo: THREE.Mesh };
export const buildEarth = (): Earth => {
  const fbm = noise3(2024), W = 1024, H = 512;
  const ground = dataTex(W, H, (d) => {
    const deep = new THREE.Color("#1546a8"), sea = new THREE.Color("#2a8ff0"), green = new THREE.Color("#4cc24a"), forest = new THREE.Color("#2e9a46"), sand = new THREE.Color("#e2c27a"), ice = new THREE.Color("#f4f8ff"), c = new THREE.Color();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const lon = (x / W) * TAU, lat = (0.5 - y / H) * Math.PI, cx = Math.cos(lat) * Math.cos(lon), cy = Math.sin(lat), cz = Math.cos(lat) * Math.sin(lon);
      const e = fbm(cx * 1.6 + 5, cy * 1.6 + 5, cz * 1.6 + 5), m = fbm(cx * 3 + 11, cy * 3, cz * 3 + 2, 3);
      if (Math.abs(lat) > 1.22 + 0.08 * (m - 0.5)) c.copy(ice);
      else if (e < 0.5) c.copy(deep).lerp(sea, Math.min(1, Math.max(0, (e - 0.3) / 0.2)));
      else { c.copy(green).lerp(forest, Math.min(1, (e - 0.5) * 5)); if (Math.abs(lat) < 0.55 && m > 0.52) c.lerp(sand, Math.min(1, (m - 0.52) * 6)); }
      d.set([c.r * 255, c.g * 255, c.b * 255, 255].map((v) => Math.round(Math.min(255, v))), (y * W + x) * 4);
    }
  });
  // sRGB conversion: the colours above are linear (THREE.Color), write them as sRGB bytes
  { const img = ground.image as { data: Uint8Array }; for (let i = 0; i < img.data.length; i += 4) for (let k = 0; k < 3; k++) { const v = img.data[i + k] / 255; img.data[i + k] = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); } ground.needsUpdate = true; }
  const cloudT = dataTex(512, 256, (d) => {
    for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) { const lon = (x / 512) * TAU, lat = (0.5 - y / 256) * Math.PI, cx = Math.cos(lat) * Math.cos(lon), cy = Math.sin(lat), cz = Math.cos(lat) * Math.sin(lon);
      const v = fbm(cx * 3 + 40, cy * 3 + 40, cz * 3 + 40, 4), a = Math.max(0, Math.min(1, (v - 0.55) * 5)); d.set([255, 255, 255, Math.round(255 * a * 0.85)], (y * 512 + x) * 4); }
  });
  const root = new THREE.Group();
  const ball = mesh(sphere(1, 96, 64), new THREE.MeshPhysicalMaterial({ map: ground, roughness: 0.6, clearcoat: 0.4, clearcoatRoughness: 0.3 })); root.add(ball);
  const clouds = mesh(sphere(1.025, 96, 64), new THREE.MeshStandardMaterial({ map: cloudT, transparent: true, depthWrite: false, roughness: 1 })); root.add(clouds);
  const atmo = mesh(sphere(1.08, 64, 48), new THREE.MeshBasicMaterial({ color: "#6fc8ff", transparent: true, opacity: 0.22, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); root.add(atmo);
  ball.receiveShadow = true;
  return { root, ball, clouds, atmo };
};

// ---------------------------------------------------------------- CLOCKS
export type Clock = { root: THREE.Group; rim: THREE.Mesh; rimMat: THREE.MeshBasicMaterial; hour: THREE.Group; minute: THREE.Group; second: THREE.Group; ghost: THREE.Group; arc: THREE.Mesh; halo: THREE.Mesh };
const FACE = (() => { const s = 256; return dataTex(s, s, (d) => {
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = x + 0.5 - s / 2, dy = y + 0.5 - s / 2, r = Math.hypot(dx, dy) / (s / 2), a = Math.atan2(dy, dx);
    let c = [255, 249, 236]; if (r > 0.97) c = [210, 220, 240];
    const k = ((a / TAU) * 60 + 60) % 1, major = ((a / TAU) * 12 + 12) % 1;
    const nearMinor = Math.min(k, 1 - k) < 0.08, nearMajor = Math.min(major, 1 - major) < 0.02;
    if (r > 0.8 && r < 0.92 && nearMinor) c = [120, 130, 170];
    if (r > 0.7 && r < 0.92 && nearMajor) c = [34, 40, 90];
    const g = 0.92 + 0.08 * (1 - r); d.set([c[0] * g, c[1] * g, c[2] * g, 255].map(Math.round), (y * s + x) * 4);
  } }); })();
/** a closed glowing circle (unit radius, XY plane) revealed along its length with drawRange */
const ringTube = (color: string, tube = 0.035) => {
  const pts = Array.from({ length: 128 }, (_, i) => { const a = (i / 128) * TAU; return new THREE.Vector3(Math.cos(a), Math.sin(a), 0); });
  const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 256, tube, 8, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), toneMapped: false, fog: false }));
  m.frustumCulled = false; return m;
};
const hand = (len: number, w: number, color: string, z: number) => { const g = new THREE.Group(); const b = mesh(new RoundedBoxGeometry(w, len, 0.02, 2, w * 0.45), glossy(color, 0.25)); b.position.set(0, len / 2 - len * 0.12, z); g.add(b); return g; };
export const buildClock = (rimColor: string): Clock => {
  const root = new THREE.Group();
  const back = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 64), glossy("#1b2250", 0.3)); back.rotation.x = Math.PI / 2; back.position.z = -0.05; root.add(back);
  const face = mesh(new THREE.CircleGeometry(0.47, 64), new THREE.MeshPhysicalMaterial({ map: FACE, roughness: 0.4, clearcoat: 0.6 })); face.position.z = -0.005; root.add(face);
  const rimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(rimColor).multiplyScalar(1.6), toneMapped: false });
  const rim = mesh(new THREE.TorusGeometry(0.5, 0.045, 16, 96), rimMat); root.add(rim);
  const hour = hand(0.26, 0.05, "#1d2350", 0.01), minute = hand(0.38, 0.035, "#1d2350", 0.02), second = hand(0.42, 0.016, "#ff4f6a", 0.03);
  const ghost = new THREE.Group(); { const b = mesh(new RoundedBoxGeometry(0.035, 0.38, 0.01, 2, 0.015), new THREE.MeshBasicMaterial({ color: "#62e8ff", transparent: true, opacity: 0.55, depthWrite: false })); b.position.set(0, 0.19 - 0.045, 0.015); ghost.add(b); }
  root.add(hour, minute, ghost, second);
  const cap = mesh(sphere(0.035, 20, 14), metal("#ffd23f", 0.2)); cap.position.z = 0.04; root.add(cap);
  const arc = ringTube("#ffd34a", 0.022); arc.scale.setScalar(0.43); arc.position.z = 0.05; root.add(arc);
  const h = haloCard(rimColor, 1.9, 0.35); h.position.z = -0.1; root.add(h);
  return { root, rim, rimMat, hour, minute, second, ghost, arc, halo: h };
};
/** set a clock from a time in seconds (second hand = 1 turn a minute); arc: [from, to] angles in radians (clockwise from 12) or null */
export const setClock = (c: Clock, t: number, o: { arc?: [number, number] | null; ghost?: number | null; rim?: string } = {}) => {
  const sec = (t % 60) / 60, min = ((t / 60) % 60) / 60, hr = ((t / 3600) % 12) / 12;
  c.second.rotation.z = -sec * TAU; c.minute.rotation.z = -min * TAU; c.hour.rotation.z = -hr * TAU;
  c.ghost.visible = o.ghost != null; if (o.ghost != null) c.ghost.rotation.z = -o.ghost;
  const idx = c.arc.geometry.index!.count;
  if (o.arc) { const [a, b] = o.arc, lo = Math.min(a, b), span = Math.abs(b - a); c.arc.visible = span > 0.002; c.arc.rotation.z = Math.PI / 2 - lo - span; c.arc.geometry.setDrawRange(0, Math.max(6, Math.floor((idx * span) / TAU / 6) * 6)); }
  else c.arc.visible = false;
  if (o.rim) c.rimMat.color.set(o.rim).multiplyScalar(1.6);
};

// ---------------------------------------------------------------- SATELLITE
export type Sat = { root: THREE.Group; clock: Clock; wings: THREE.Group[]; dish: THREE.Object3D; led: THREE.MeshBasicMaterial };
const PANEL = dataTex(64, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const line = x % 16 === 0 || y % 16 === 0; const c = line ? [200, 220, 255] : [36 + (y % 16) * 3, 84 + (x % 16) * 2, 210]; d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4); } });
const buildSat = (): Sat => {
  const root = new THREE.Group();
  const foil = new THREE.MeshPhysicalMaterial({ color: "#f0b53a", roughness: 0.38, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const body = mesh(new RoundedBoxGeometry(0.62, 0.62, 0.62, 4, 0.06), foil); root.add(body);
  const band = mesh(new RoundedBoxGeometry(0.66, 0.1, 0.66, 3, 0.03), glossy("#e9eef7", 0.3)); band.position.y = 0.2; root.add(band);
  const wings: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.x = sx * 0.33; root.add(arm);
    const strut = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 12), metal("#c9d1e3")); strut.rotation.z = Math.PI / 2; strut.position.x = sx * 0.17; arm.add(strut);
    const wing = new THREE.Group(); wing.position.x = sx * 0.34; arm.add(wing);
    for (let k = 0; k < 2; k++) { const p = mesh(new RoundedBoxGeometry(0.58, 0.9, 0.03, 2, 0.012), new THREE.MeshPhysicalMaterial({ map: PANEL, roughness: 0.25, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 })); p.position.x = sx * (0.31 + k * 0.62); wing.add(p);
      const frame = mesh(new THREE.BoxGeometry(0.6, 0.92, 0.02), metal("#c9d1e3", 0.3)); frame.position.copy(p.position).setZ(-0.012); wing.add(frame); }
    wings.push(arm);
  }
  const dish = new THREE.Group(); dish.position.set(0, -0.32, 0); dish.rotation.x = Math.PI; root.add(dish);
  { const bowl = mesh(new THREE.SphereGeometry(0.26, 32, 16, 0, TAU, 0, Math.PI * 0.32), new THREE.MeshPhysicalMaterial({ color: "#f4f6fb", roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })); bowl.position.y = -0.2; dish.add(bowl);
    const feed = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8), metal("#c9d1e3")); feed.position.y = 0.0; dish.add(feed); }
  for (const [x, z] of [[0.2, 0.2], [-0.2, -0.2]]) { const rod = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 8), metal("#c9d1e3")); rod.position.set(x, 0.48, z); root.add(rod); const tip = mesh(sphere(0.025, 12, 8), glossy("#e8473f")); tip.position.set(x, 0.68, z); root.add(tip); }
  // the clock module: a round housing on the front face with its own glowing clock
  const housing = mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.1, 48), glossy("#1b2250", 0.3)); housing.rotation.x = Math.PI / 2; housing.position.z = 0.34; root.add(housing);
  const clock = buildClock("#ffd34a"); clock.root.position.z = 0.42; clock.root.scale.setScalar(0.5); root.add(clock.root);
  const ledM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#7dff9a").multiplyScalar(2), toneMapped: false }); const led = mesh(sphere(0.025, 12, 8), ledM); led.position.set(0.24, 0.24, 0.32); root.add(led);
  shadowAll(body);
  return { root, clock, wings, dish, led: ledM };
};

// ---------------------------------------------------------------- CITY
export type City = { root: THREE.Group; winMat: THREE.MeshStandardMaterial; lampMat: THREE.MeshBasicMaterial; lampHalos: THREE.Mesh[]; ground: THREE.Mesh; route: THREE.Mesh; routeCurve: THREE.CatmullRomCurve3 };
const WINDOWS = dataTex(32, 64, (d) => { const r = rand(31); for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { const wx = x % 8, wy = y % 8, win = wx > 1 && wx < 6 && wy > 1 && wy < 6, lit = win && r() < 0.9; const c = win ? (lit ? [255, 255, 255] : [40, 40, 60]) : [0, 0, 0]; d.set([c[0], c[1], c[2], 255], (y * 32 + x) * 4); } }, false);
const STREETS = dataTex(256, 256, (d) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const sx = x % 64, sy = y % 64, road = sx < 14 || sy < 14, kerb = !road && (sx < 17 || sy < 17), dash = road && ((sx === 6 || sx === 7) && y % 12 < 6 && sy >= 14 || (sy === 6 || sy === 7) && x % 12 < 6 && sx >= 14); const c = dash ? [240, 230, 190] : road ? [72, 78, 110] : kerb ? [200, 205, 220] : [150, 160, 190]; d.set([c[0], c[1], c[2], 255], (y * 256 + x) * 4); } });
export const CELL = 6;                                                        // one city block, street to street, in metres
const buildCity = (): City => {
  const root = new THREE.Group(), r = rand(9);
  STREETS.wrapT = THREE.RepeatWrapping; STREETS.repeat.set(10, 10);
  const ground = mesh(new THREE.PlaneGeometry(CELL * 40, CELL * 40), new THREE.MeshStandardMaterial({ map: STREETS, roughness: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.position.set(2.35, 0, 3.65); ground.receiveShadow = true; root.add(ground);
  const winMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.55, emissive: new THREE.Color("#ffcf7a"), emissiveMap: WINDOWS, emissiveIntensity: 1 });
  const blocks: [number, number, number, number, number][] = [];
  for (let i = -6; i <= 6; i++) for (let j = -9; j <= 0; j++) {
    if (i === 1 && j === -1) continue;                                          // the park
    if (i === 0 && j === 0) continue;                                           // the plaza where Mike stands
    const cx = i * CELL, cz = j * CELL, n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) { const w = 1.4 + r() * 1.6, dd = 1.4 + r() * 1.6, h = 2 + r() * (Math.abs(i) + Math.abs(j) < 4 ? 5 : 11); blocks.push([cx + (r() - 0.5) * (4.2 - w), cz + (r() - 0.5) * (4.2 - dd), w, h, dd]); }
  }
  const pal = ["#ffb3c7", "#9fd8ff", "#ffe08a", "#b9a6ff", "#8fe3c0", "#ffc59a", "#f2f4ff"];
  const bld = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.06), winMat, blocks.length), roof = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.15), satin("#ffffff", 0.6), blocks.length);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    blocks.forEach(([x, z, w, h, dd], i) => { m.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(w, h, dd)); bld.setMatrixAt(i, m); const col = c.set(pal[Math.floor(r() * pal.length)]); bld.setColorAt(i, col); m.compose(new THREE.Vector3(x, h + 0.08, z), q, new THREE.Vector3(w * 1.06, 0.18, dd * 1.06)); roof.setMatrixAt(i, m); roof.setColorAt(i, col.clone().offsetHSL(0, 0, -0.12)); }); }
  bld.castShadow = bld.receiveShadow = true; roof.castShadow = true; root.add(bld, roof);
  // the park: a round lawn with trees and a path
  const park = new THREE.Group(); park.position.set(CELL, 0, -CELL); root.add(park);
  { const lawn = mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.08, 48), satin("#4cc24a", 0.9)); lawn.position.y = 0.04; lawn.receiveShadow = true; park.add(lawn);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.75, t = new THREE.Group(); t.position.set(Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7); park.add(t);
      const tr = mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.6, 10), satin("#7a5233", 0.8)); tr.position.y = 0.3; t.add(tr);
      const cr = mesh(lumpy(0.42, 50 + i, 0.12, 3), satin(i % 2 ? "#3fae45" : "#5cc84a", 0.75)); cr.position.y = 0.85; t.add(cr); shadowAll(t); }
    const fount = mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.25, 32), glossy("#e9eef7", 0.3)); fount.position.y = 0.2; park.add(fount);
    const water = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 32), glossy("#6fd3ff", 0.1)); water.position.y = 0.33; park.add(water); }
  // street lamps along the plaza
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2a0").multiplyScalar(2), toneMapped: false }), lampHalos: THREE.Mesh[] = [];
  for (const [lx, lz] of [[-1.85, -1.85], [1.85, -1.85], [-1.85, 1.85], [1.85, 1.85], [-0.75, -3.9], [2.2, -2.2], [2.1, -4.6], [-1.85, -0.2]]) { const g = new THREE.Group(); g.position.set(lx, 0, lz); root.add(g);
    const post = mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.5, 10), glossy("#2a2f55", 0.35)); post.position.y = 0.75; g.add(post);
    const bulb = mesh(sphere(0.08, 16, 12), lampMat); bulb.position.y = 1.55; g.add(bulb); const h = haloCard("#ffd88a", 0.9, 0.5); h.position.y = 1.55; g.add(h); lampHalos.push(h); }
  // the glowing route on the street (scene 10): from the plaza to the park
  const routeCurve = new THREE.CatmullRomCurve3([[0, 0.4], [0, -2.2], [0.5, -3], [2.4, -3], [3, -3.6], [3, -5.0], [3.75, -5.9]].map(([x, z]) => new THREE.Vector3(x, 0.03, z)));
  const route = mesh(new THREE.TubeGeometry(routeCurve, 160, 0.08, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#3fd0ff").multiplyScalar(1.8), toneMapped: false })); route.scale.y = 0.3; root.add(route);
  return { root, winMat, lampMat, lampHalos, ground, route, routeCurve };
};

// ---------------------------------------------------------------- PROPS
export type Phone = { root: THREE.Group; screen: { canvas: unknown; ctx: Ctx }; tex: THREE.CanvasTexture; halo: THREE.Mesh };
const buildPhone = (env: Env): Phone => {
  const root = new THREE.Group();
  const body = mesh(new RoundedBoxGeometry(0.11, 0.2, 0.016, 4, 0.007), glossy("#1b2250", 0.25)); root.add(body);
  const layer = env.canvas(128, 232) as Phone["screen"];
  const tex = new THREE.CanvasTexture(layer.canvas as unknown as HTMLCanvasElement); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = mesh(new THREE.PlaneGeometry(0.096, 0.174), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = 0.0085; root.add(scr);
  const h = haloCard("#7fe0ff", 0.5, 0.35); h.position.z = 0.02; root.add(h);
  return { root, screen: layer, tex, halo: h };
};
/** the phone's map: streets, a park, a glowing blue route drawn up to `route` (0..1) and a pin */
export const paintPhone = (p: Phone, f: number, route: number, dawn = false) => {
  const g = p.screen.ctx, w = 128, h = 232; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = dawn ? "#eef3ff" : "#dfe7ff"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#ffffff"; for (let i = 0; i < 5; i++) { g.fillRect(i * 32 + 6, 0, 9, h); g.fillRect(0, i * 52 + 10, w, 9); }
  g.fillStyle = "#9be39a"; g.beginPath(); g.arc(98, 46, 20, 0, TAU); g.fill();
  const pts: [number, number][] = [[42, 210], [42, 120], [42, 66], [74, 66], [98, 52]];
  g.strokeStyle = "#2a8fff"; g.lineWidth = 7; g.lineCap = g.lineJoin = "round"; g.beginPath();
  const total = pts.length - 1, upto = route * total;
  pts.forEach(([x, y], i) => { if (i === 0) g.moveTo(x, y); else if (i <= upto) g.lineTo(x, y); else if (i - 1 < upto) { const [px, py] = pts[i - 1], u = upto - (i - 1); g.lineTo(px + (x - px) * u, py + (y - py) * u); } });
  g.stroke();
  g.fillStyle = "#ff4f6a"; g.beginPath(); g.arc(98, 46, 7 + Math.sin(f / 5), 0, TAU); g.fill();
  g.fillStyle = "#2a8fff"; g.beginPath(); g.arc(42, 210 - 140 * route, 6, 0, TAU); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 2; g.stroke();
  g.restore(); p.tex.needsUpdate = true;
};
export type Pool = THREE.Group[];
const buildPulses = (n: number, color: string) => Array.from({ length: n }, () => { const g = new THREE.Group(); g.add(mesh(sphere(0.06, 20, 14), glow(color, 2.4))); g.add(haloCard(color, 0.55, 0.75)); return g; });
const buildBeams = (n: number, color: string) => Array.from({ length: n }, () => { const g = new THREE.Group(); const c = mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.add(c); return g; });
/** stretch a beam (unit cylinder) from a to b at a radius */
export const beamAt = (b: THREE.Group, a: THREE.Vector3, z: THREE.Vector3, r: number) => {
  const d = z.clone().sub(a), len = d.length(); b.visible = len > 1e-4; if (!b.visible) return;
  b.position.copy(a).add(z).multiplyScalar(0.5); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); b.scale.set(r, len, r);
};
const buildSpheres = () => ["#62e8ff", "#ff7eb6", "#ffd34a", "#7dff9a"].map((c) => {
  const g = new THREE.Group();
  g.add(mesh(sphere(1, 64, 48), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.1, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1 })));
  const rim = mesh(sphere(1.002, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.2), wireframe: true, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false })); g.add(rim);
  return g;
});
export type Well = { root: THREE.Group; depth: (r: number) => number };
const WELL_D = (r: number) => -2.4 / (1 + (r / 1.15) ** 2);
const buildWell = (): Well => {
  const root = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#62e8ff").multiplyScalar(1.1), toneMapped: false, transparent: true, opacity: 0.85 }), mat2 = new THREE.MeshBasicMaterial({ color: new THREE.Color("#b58cff").multiplyScalar(1.1), toneMapped: false, transparent: true, opacity: 0.7 });
  for (let k = 0; k < 13; k++) { const rr = 0.9 + k * 0.45, pts = Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * TAU; return new THREE.Vector3(Math.cos(a) * rr, WELL_D(rr), Math.sin(a) * rr); }); root.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.012 + 0.002 * k, 6, true), k % 3 === 0 ? mat : mat2)); }
  for (let s = 0; s < 28; s++) { const a = (s / 28) * TAU, pts = Array.from({ length: 30 }, (_, i) => { const rr = 0.9 + (i / 29) * 5.4; return new THREE.Vector3(Math.cos(a) * rr, WELL_D(rr), Math.sin(a) * rr); }); root.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 6), mat2)); }
  return { root, depth: WELL_D };
};
export type Elevator = { root: THREE.Group; cab: THREE.Group };
const buildElevator = (h = 4): Elevator => {
  const root = new THREE.Group();
  for (const sx of [-1, 1]) { const rail = mesh(new THREE.CylinderGeometry(0.03, 0.03, h, 12), metal("#c9d1e3", 0.25)); rail.position.set(sx * 0.62, h / 2, -0.3); root.add(rail); }
  const cab = new THREE.Group(); root.add(cab);
  const floorC = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 48), glossy("#17b8ab", 0.3)); floorC.position.y = 0.04; cab.add(floorC);
  const glass = mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.4, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: "#c6f6ff", roughness: 0.05, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = 0.78; cab.add(glass);
  const lid = mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.1, 48), glossy("#e9eef7", 0.3)); lid.position.y = 1.52; cab.add(lid);
  const ring = mesh(new THREE.TorusGeometry(0.63, 0.025, 10, 64), glow("#62e8ff", 1.6)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.1; cab.add(ring);
  const l2 = ring.clone(); l2.position.y = 1.46; cab.add(l2);
  return { root, cab };
};
export type Scale = { root: THREE.Group; beam: THREE.Group; pans: THREE.Group[] };
export const buildScale = (): Scale => {
  const root = new THREE.Group(), white = glossy("#e9eef7", 0.3), teal = glossy("#17b8ab", 0.3);
  const base = mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.16, 48), white); base.position.y = 0.08; root.add(base);
  const post = mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 20), teal); post.position.y = 0.9; root.add(post);
  const glowRing = mesh(new THREE.TorusGeometry(0.55, 0.02, 10, 64), glow("#62e8ff", 1.6)); glowRing.rotation.x = Math.PI / 2; glowRing.position.y = 0.16; root.add(glowRing);
  const beam = new THREE.Group(); beam.position.y = 1.72; root.add(beam);
  const bar = mesh(new RoundedBoxGeometry(2.4, 0.08, 0.1, 3, 0.035), white); beam.add(bar);
  const hub = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 32), metal("#ffd23f", 0.2)); hub.rotation.x = Math.PI / 2; beam.add(hub);
  const pans: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const hang = new THREE.Group(); hang.position.x = sx * 1.1; beam.add(hang);
    for (const a of [0, TAU / 3, (2 * TAU) / 3]) { const s = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.62, 6), metal("#c9d1e3")); s.position.set(Math.cos(a) * 0.15, -0.3, Math.sin(a) * 0.15); s.rotation.set(Math.sin(a) * -0.24, 0, Math.cos(a) * 0.24); hang.add(s); }
    const pan = mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.06, 40), glossy(sx < 0 ? "#62a8ff" : "#ffc23a", 0.3)); pan.position.y = -0.62; hang.add(pan);
    const pr = mesh(new THREE.TorusGeometry(0.36, 0.02, 8, 48), glow(sx < 0 ? "#62e8ff" : "#ffd34a", 1.5)); pr.rotation.x = Math.PI / 2; pr.position.y = -0.59; hang.add(pr);
    pans.push(hang);
  }
  shadowAll(root);
  return { root, beam, pans };
};
export type Hills = { root: THREE.Group; height: (x: number, z: number) => number; dashes: THREE.InstancedMesh; route: THREE.CatmullRomCurve3; pins: THREE.Group[] };
const HILL = (x: number, z: number) => 0.9 * Math.sin(x * 0.28 + 1.1) * Math.cos(z * 0.22) + 0.5 * Math.sin(z * 0.41 + x * 0.13) + 0.3 * Math.cos(x * 0.6 - z * 0.3);
const buildPin = (color: string) => { const g = new THREE.Group(); const head = mesh(sphere(0.3, 32, 24), glossy(color, 0.2)); head.position.y = 0.9; g.add(head); const dot = mesh(sphere(0.12, 20, 14), glossy("#ffffff", 0.2)); dot.position.set(0, 0.92, 0.22); g.add(dot); const cone = mesh(new THREE.ConeGeometry(0.22, 0.6, 32), glossy(color, 0.2)); cone.rotation.x = Math.PI; cone.position.y = 0.48; g.add(cone); const h = haloCard(color, 1.6, 0.4); h.position.y = 0.9; g.add(h); shadowAll(g); return g; };
const buildHills = (): Hills => {
  const root = new THREE.Group(), r = rand(12);
  const gg = new THREE.PlaneGeometry(80, 80, 160, 160); gg.rotateX(-Math.PI / 2);
  { const p = gg.getAttribute("position"), col = new Float32Array(p.count * 3), a = new THREE.Color("#5cc84a"), b = new THREE.Color("#2f9a46"), hi = new THREE.Color("#b6e07a"), t = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = HILL(x, z); p.setY(i, y); t.copy(b).lerp(a, Math.min(1, Math.max(0, (y + 1.4) / 2.2))).lerp(hi, Math.max(0, y - 0.9) * 0.6); col.set([t.r, t.g, t.b], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals(); }
  const ground = mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); ground.receiveShadow = true; root.add(ground);
  // scattered round trees
  const N = 140, crowns = new THREE.InstancedMesh(lumpy(0.45, 7, 0.12, 2), satin("#ffffff", 0.75), N), trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.09, 0.5, 8), satin("#7a5233", 0.8), N);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); for (let i = 0; i < N; i++) { const x = (r() - 0.5) * 60, z = (r() - 0.5) * 60 - 6, s = 0.7 + r() * 0.8, y = HILL(x, z); m.compose(new THREE.Vector3(x, y + 0.25 * s, z), q, new THREE.Vector3(s, s, s)); trunks.setMatrixAt(i, m); m.compose(new THREE.Vector3(x, y + 0.75 * s, z), q, new THREE.Vector3(s, s, s)); crowns.setMatrixAt(i, m); crowns.setColorAt(i, c.set("#3fae45").lerp(new THREE.Color(r() < 0.5 ? "#8bd34a" : "#1f8a4a"), r())); } }
  crowns.castShadow = trunks.castShadow = true; root.add(crowns, trunks);
  const A = new THREE.Vector3(-2.2, 0, 3.2), B = new THREE.Vector3(5.5, 0, -9.5);
  const pts = Array.from({ length: 9 }, (_, i) => { const u = i / 8, x = A.x + (B.x - A.x) * u + Math.sin(u * 7) * 1.3, z = A.z + (B.z - A.z) * u; return new THREE.Vector3(x, HILL(x, z) + 0.12, z); });
  const route = new THREE.CatmullRomCurve3(pts);
  const dashes = new THREE.InstancedMesh(new RoundedBoxGeometry(0.12, 0.06, 0.34, 2, 0.025), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd34a").multiplyScalar(1.7), toneMapped: false }), 60);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 60; i++) { const u = (i + 0.5) / 60, p = route.getPointAt(u), t = route.getTangentAt(u); q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), t); m.compose(p, q, new THREE.Vector3(1, 1, 1)); dashes.setMatrixAt(i, m); } }
  dashes.frustumCulled = false; root.add(dashes);
  const pins = [buildPin("#3fd06a"), buildPin("#ff4f6a")]; pins[0].position.set(A.x, HILL(A.x, A.z), A.z); pins[1].position.set(B.x, HILL(B.x, B.z), B.z); pins.forEach((p) => root.add(p));
  return { root, height: HILL, dashes, route, pins };
};
export type Console = { root: THREE.Group; dial: THREE.Group; lights: THREE.MeshBasicMaterial[] };
const buildConsole = (): Console => {
  const root = new THREE.Group();
  const base = mesh(new RoundedBoxGeometry(1.0, 0.8, 0.6, 4, 0.08), glossy("#e9eef7", 0.3)); base.position.y = 0.4; root.add(base);
  const top = mesh(new RoundedBoxGeometry(1.1, 0.12, 0.7, 4, 0.05), glossy("#17b8ab", 0.3)); top.position.y = 0.85; top.rotation.x = 0.35; root.add(top);
  const dial = new THREE.Group(); dial.position.set(0, 0.95, 0.05); dial.rotation.x = 0.35; root.add(dial);
  const knob = mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 48), glossy("#1b2250", 0.25)); knob.position.y = 0.06; dial.add(knob);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, rib = mesh(new RoundedBoxGeometry(0.03, 0.12, 0.05, 2, 0.012), glossy("#2a3270", 0.3)); rib.position.set(Math.cos(a) * 0.21, 0.06, Math.sin(a) * 0.21); rib.rotation.y = -a; dial.add(rib); }
  const ptr = mesh(new RoundedBoxGeometry(0.04, 0.03, 0.16, 2, 0.012), glow("#ffd34a", 1.8)); ptr.position.set(0, 0.13, 0.09); dial.add(ptr);
  const ringG = mesh(new THREE.TorusGeometry(0.27, 0.012, 8, 64), glow("#62e8ff", 1.5)); ringG.rotation.x = Math.PI / 2; ringG.position.set(0, 0.95, 0.05); ringG.rotation.set(Math.PI / 2 + 0.35, 0, 0); root.add(ringG);
  const lights: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.MeshBasicMaterial({ color: "#ff5a5a", toneMapped: false }); const l = mesh(sphere(0.035, 12, 8), m); l.position.set(-0.36 + i * 0.24, 0.62, 0.31); root.add(l); lights.push(m); }
  shadowAll(base);
  return { root, dial, lights };
};
export const buildPlatform = () => { const g = new THREE.Group(); const d = mesh(new THREE.CylinderGeometry(1.4, 1.2, 0.2, 64), glossy("#e9eef7", 0.3)); d.position.y = -0.1; d.receiveShadow = true; g.add(d); const rr = mesh(new THREE.TorusGeometry(1.4, 0.03, 10, 96), glow("#62e8ff", 1.6)); rr.rotation.x = Math.PI / 2; g.add(rr); const under = haloCard("#62e8ff", 4, 0.25); under.position.y = -0.4; g.add(under); return g; };

// ---------------------------------------------------------------- WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight;
  city: City; earth: Earth; sats: Sat[]; clocks: Clock[]; mike: Mike; thumb: THREE.Mesh; phone: Phone; capsule: THREE.Group; pulses: Pool; beams: Pool; spheres: THREE.Group[];
  well: Well; elevator: Elevator; scale: Scale; hills: Hills; console: Console; platforms: THREE.Group[]; orbits: THREE.Mesh[]; sparkles: THREE.Group; stars: THREE.InstancedMesh };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.7); key.position.set(6, 9, 7); scene.add(key, key.target); softShadows(key, { size: 6, mapSize: 2048, far: 60 });
  const rimA = new THREE.DirectionalLight("#c79bff", 2.0); rimA.position.set(-6, 4, -7); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.3); rimB.position.set(7, 3, -6); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe8ff", "#3a3a7a", 1.0); scene.add(fill);
  scene.fog = new THREE.Fog("#ffffff", 1000, 3000);
  const city = buildCity(); scene.add(city.root);
  const earth = buildEarth(); scene.add(earth.root);
  const sats = [buildSat(), buildSat(), buildSat(), buildSat()]; sats.forEach((s) => scene.add(s.root));
  const clocks = [buildClock("#62e8ff"), buildClock("#ffd34a")]; clocks.forEach((c) => scene.add(c.root));
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const thumb = mesh(new THREE.CapsuleGeometry(0.022, 0.05, 6, 12), glossy("#0f8f86", 0.3)); thumb.visible = false; thumb.position.set(-0.02, 0.1, 0.02); mike.rig.limbs["arms.right"].end.add(thumb);
  const phone = buildPhone(env); scene.add(phone.root);
  const capsule = buildCapsule(); scene.add(capsule);
  const pulses = buildPulses(14, "#7fe0ff"); pulses.forEach((p) => scene.add(p));
  const beams = buildBeams(6, "#7fe0ff"); beams.forEach((b) => scene.add(b));
  const spheres = buildSpheres(); spheres.forEach((s) => scene.add(s));
  const well = buildWell(); scene.add(well.root);
  const elevator = buildElevator(); scene.add(elevator.root);
  const scale = buildScale(); scene.add(scale.root);
  const hills = buildHills(); scene.add(hills.root);
  const consoleP = buildConsole(); scene.add(consoleP.root);
  const platforms = [buildPlatform(), buildPlatform()]; platforms.forEach((p) => scene.add(p));
  const orbits = Array.from({ length: 3 }, () => { const o = ringTube("#9fe8ff", 0.012); (o.material as THREE.MeshBasicMaterial).transparent = true; (o.material as THREE.MeshBasicMaterial).opacity = 0.38; scene.add(o); return o; });
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const stars = new THREE.InstancedMesh(sphere(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#dff2ff").multiplyScalar(1.6), toneMapped: false, fog: false }), 600);
  { const r = rand(77), m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 600; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 90 + r() * 20, s = 0.6 + r() * 1.8; m.compose(new THREE.Vector3().setFromSphericalCoords(d, b, a), q, new THREE.Vector3(s, s, s)); stars.setMatrixAt(i, m); } }
  stars.frustumCulled = false; scene.add(stars);
  return { scene, key, rimA, rimB, fill, city, earth, sats, clocks, mike, thumb, phone, capsule, pulses, beams, spheres, well, elevator, scale, hills, console: consoleP, platforms, orbits, sparkles, stars };
};
export type Name = "city" | "earth" | "sat0" | "sat1" | "sat2" | "sat3" | "clock0" | "clock1" | "mike" | "phone" | "capsule" | "spheres" | "well" | "elevator" | "scale" | "hills" | "console" | "plat0" | "plat1" | "orbits" | "sparkles" | "stars";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Partial<Record<Name, THREE.Object3D>> = { city: w.city.root, earth: w.earth.root, sat0: w.sats[0].root, sat1: w.sats[1].root, sat2: w.sats[2].root, sat3: w.sats[3].root, clock0: w.clocks[0].root, clock1: w.clocks[1].root,
    mike: w.mike.rig.root, phone: w.phone.root, capsule: w.capsule, well: w.well.root, elevator: w.elevator.root, scale: w.scale.root, hills: w.hills.root, console: w.console.root, plat0: w.platforms[0], plat1: w.platforms[1], sparkles: w.sparkles, stars: w.stars };
  for (const [k, o] of Object.entries(objs)) o!.visible = on.has(k as Name);
  for (const s of w.spheres) s.visible = on.has("spheres");
  for (const o of w.orbits) o.visible = on.has("orbits");
  for (const p of w.pulses) p.visible = false;
  for (const b of w.beams) b.visible = false;
};
