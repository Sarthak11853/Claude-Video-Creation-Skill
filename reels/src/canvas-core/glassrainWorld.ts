// THE GLASS RAIN FILM'S WORLD. Characters and props of "The Planet Where It May Rain Glass Sideways!", built once
// (memo) and posed from the frame alone by the shots in glassrain.ts.
//
//   Planets    HD 189733 b as a cobalt-and-azure gas giant (soft wind bands and white wisps, no surface), its
//              orange host star, today's Earth (Natural Earth coastlines, from the waterfall film).
//   Ship       a porthole in a spacecraft wall with a little deck inside, a holographic display, Mike's glass pod.
//   Lab        an unmarked thermometer, a glowing atmosphere cross-section with heat shimmer, a microscope, a
//              hologram dome, silicate grains, rounded glass-like droplets.
//   Sky        luminous wind streamlines round the planet, sheets of blue cloud for the storm, a space telescope,
//              a star with a transiting planet, unlabelled spectral bands.
// ALL OF IT IS A STYLISED ILLUSTRATION: the glass rain is a proposed possibility, not something observed; sizes and
// distances are not to scale. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { haloCard } from "./glowWorld";
import { buildCapsule } from "./eiffelWorld";
import { buildPlatform } from "./gpsWorld";
import { buildGlobe, type Globe } from "./waterfallWorld";

const TAU = Math.PI * 2;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.7) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.2) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.08 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false });
const add = (color: THREE.ColorRepresentation, opacity = 0.3, map?: THREE.Texture) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color), map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const shadowAll = (o: THREE.Object3D, on = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = on; (c as THREE.Mesh).receiveShadow = on; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
const noise3 = (seed: number) => {
  const r = rand(seed), P = Array.from({ length: 512 }, () => r());
  const h = (x: number, y: number, z: number) => P[(((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 512];
  const sm = (t: number) => t * t * (3 - 2 * t), l = (a: number, b: number, t: number) => a + (b - a) * t;
  const n = (x: number, y: number, z: number) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), xf), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf), zf); };
  return (x: number, y: number, z: number, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };
};
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const toSrgb = (k: number) => Math.round(255 * Math.min(1, Math.max(0, k <= 0.0031308 ? 12.92 * k : 1.055 * Math.pow(k, 1 / 2.4) - 0.055)));
/** paint an equirectangular texture from the direction of each texel (SphereGeometry's own layout) */
const sphereTex = (W: number, H: number, col: (p: THREE.Vector3, c: THREE.Color) => number | void) => { const c = new THREE.Color(), p = v3();
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) { const th = Math.PI * (1 - (y + 0.5) / H); for (let x = 0; x < W; x++) { const ph = TAU * (x + 0.5) / W; p.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th));
    const a = col(p, c); d.set([toSrgb(c.r), toSrgb(c.g), toSrgb(c.b), a === undefined ? 255 : Math.round(255 * a)], (y * W + x) * 4); } } }); };

// ---------------------------------------------------------------- THE PLANET AND ITS STAR
export type Giant = { root: THREE.Group; spin: THREE.Group; ball: THREE.Mesh; wisps: THREE.Mesh; atmo: THREE.Mesh };
const GIANT_TEX = (() => { const fbm = noise3(1900), fbm2 = noise3(1901), DEEP = new THREE.Color("#173a9e"), AZ = new THREE.Color("#2f7fe6"), PALE = new THREE.Color("#8cc8ff"), TEAL = new THREE.Color("#2aa6d8");
  return sphereTex(1024, 512, (p, c) => { const lat = Math.asin(p.y), warp = fbm(p.x * 2.2 + 3, p.y * 7 + 3, p.z * 2.2 + 3), b = Math.sin(lat * 11 + warp * 5.5) * 0.5 + 0.5, b2 = Math.sin(lat * 23 + warp * 9 + 1.3) * 0.5 + 0.5;
    c.copy(DEEP).lerp(AZ, sstep(0.25, 0.75, b)).lerp(PALE, sstep(0.72, 0.98, b2) * 0.45).lerp(TEAL, sstep(0.6, 0.8, fbm2(p.x * 3, p.y * 3, p.z * 3)) * 0.25);
    c.offsetHSL(0, 0, (fbm2(p.x * 9, p.y * 30, p.z * 9) - 0.5) * 0.06); }); })();
const WISP_TEX = (() => { const fbm = noise3(1902); return sphereTex(1024, 512, (p, c) => { c.set("#ffffff"); const v = fbm(p.x * 2.5 + 1, p.y * 14 + 1, p.z * 2.5 + 1, 5); return sstep(0.55, 0.72, v) * 0.75; }); })();
export const buildGiant = (): Giant => {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  const ball = mesh(sphere(1, 96, 64), new THREE.MeshPhysicalMaterial({ map: GIANT_TEX, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.25 })); spin.add(ball);
  const wisps = mesh(sphere(1.015, 96, 64), new THREE.MeshStandardMaterial({ map: WISP_TEX, transparent: true, depthWrite: false, roughness: 1 })); spin.add(wisps);
  const atmo = mesh(sphere(1.09, 64, 32), new THREE.MeshBasicMaterial({ color: "#5fb8ff", transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, toneMapped: false, fog: false })); root.add(atmo);
  return { root, spin, ball, wisps, atmo };
};
export type Star = { root: THREE.Group };
const buildStar = (): Star => { const root = new THREE.Group(); root.add(mesh(sphere(1, 48, 32), glow("#ffe0a0", 1.6))); root.add(haloCard("#ffb95a", 3.4, 0.6)); root.add(haloCard("#ff8a3a", 7, 0.25)); return { root }; };

// ---------------------------------------------------------------- THE SHIP
export type Ship = { root: THREE.Group; holo: THREE.Group; holoDrops: THREE.InstancedMesh; screen: THREE.Mesh };
const GRID = dataTex(128, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const line = x % 32 < 2 || y % 32 < 2, edge = x < 3 || y < 3 || x > 124 || y > 124; const a = edge ? 230 : line ? 110 : 26; d.set([150, 235, 255, a], (y * 128 + x) * 4); } });
const buildShip = (): Ship => {
  const root = new THREE.Group(), wallM = satin("#2b3a86", 0.6), trim = glossy("#e9eef7", 0.25), teal = glossy("#17b8ab", 0.25);
  const wall = mesh(new THREE.RingGeometry(1.3, 9, 128, 1), wallM); wall.position.set(0, 1.5, 0); root.add(wall); wall.receiveShadow = true;
  const frame = mesh(new THREE.TorusGeometry(1.32, 0.11, 24, 128), trim); frame.position.set(0, 1.5, 0.02); root.add(frame);
  const inner = mesh(new THREE.TorusGeometry(1.2, 0.04, 16, 128), teal); inner.position.set(0, 1.5, 0.08); root.add(inner);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, b = mesh(sphere(0.045, 16, 12), metal("#c9d1e3")); b.position.set(Math.cos(a) * 1.32, 1.5 + Math.sin(a) * 1.32, 0.12); root.add(b); }
  const glass = mesh(new THREE.CircleGeometry(1.3, 96), new THREE.MeshPhysicalMaterial({ color: "#bfefff", roughness: 0.02, transparent: true, opacity: 0.06, clearcoat: 1, depthWrite: false })); glass.position.set(0, 1.5, 0); root.add(glass);
  const floor = mesh(new THREE.PlaneGeometry(9, 6), glossy("#3a4aa0", 0.35)); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 3); floor.receiveShadow = true; root.add(floor);
  const strip = mesh(new THREE.BoxGeometry(9, 0.03, 0.06), glow("#62e8ff", 1.5)); strip.position.set(0, 0.015, 0.06); root.add(strip);
  // the holographic display beside the window: a glowing frame and the imagined storm, droplets streaking sideways
  const holo = new THREE.Group(); holo.position.set(-1.8, 1.55, 0.6); holo.rotation.y = 0.45; root.add(holo);
  const screen = mesh(new THREE.PlaneGeometry(1.5, 1.0), add("#62e8ff", 0.35, GRID)); holo.add(screen);
  const emit = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 32), glossy("#e9eef7", 0.3)); emit.position.set(0, -0.82, 0.05); holo.add(emit);
  const beam = mesh(new THREE.ConeGeometry(0.75, 0.28, 32, 1, true), add("#62e8ff", 0.12)); beam.position.set(0, -0.64, 0.05); beam.rotation.x = Math.PI; holo.add(beam);
  const holoDrops = new THREE.InstancedMesh(sphere(1, 12, 8), add("#bff6ff", 0.9), 30); holoDrops.frustumCulled = false; holo.add(holoDrops);
  shadowAll(frame); return { root, holo, holoDrops, screen };
};

// ---------------------------------------------------------------- THE LAB
export type Thermo = { root: THREE.Group; fill: THREE.Mesh; fillMat: THREE.MeshBasicMaterial; bulbMat: THREE.MeshBasicMaterial };
const buildThermo = (): Thermo => { const root = new THREE.Group();
  const tube = mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.4, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.03, transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); tube.position.y = 1.4; root.add(tube);
  const cap = mesh(sphere(0.15, 24, 12), tube.material as THREE.Material); cap.position.y = 2.6; root.add(cap);
  const bulbMat = glow("#ff6a2a", 1.4) as THREE.MeshBasicMaterial, bulb = mesh(sphere(0.28, 32, 24), bulbMat); bulb.position.y = 0.05; root.add(bulb);
  const fillMat = glow("#ff6a2a", 1.5) as THREE.MeshBasicMaterial, fg = new THREE.CylinderGeometry(0.085, 0.085, 1, 24); fg.translate(0, 0.5, 0); const fill = mesh(fg, fillMat); fill.position.y = 0.2; root.add(fill);
  const h = haloCard("#ff8a3a", 1.4, 0.45); h.position.y = 0.05; root.add(h);
  const ring = mesh(new THREE.TorusGeometry(0.36, 0.03, 12, 64), glow("#62e8ff", 1.4)); ring.rotation.x = Math.PI / 2; ring.position.y = -0.24; root.add(ring);
  return { root, fill, fillMat, bulbMat }; };
export type Slab = { root: THREE.Group; shimmer: THREE.Texture; bands: THREE.Texture };
const buildSlab = (): Slab => { const root = new THREE.Group(), fbm = noise3(1910);
  // the atmosphere in cross-section: blue cloud decks above, the glowing hot layers below
  const tex = dataTex(128, 512, (d) => { const c = new THREE.Color(), HOT = new THREE.Color("#ff5a1f"), WARM = new THREE.Color("#ffb347"), HAZE = new THREE.Color("#8a4ab8"), BLUE = new THREE.Color("#2f6fe0"), SKY = new THREE.Color("#5fb0ff");
    for (let y = 0; y < 512; y++) for (let x = 0; x < 128; x++) { const v = y / 512 + 0.02 * (fbm(x / 20, y / 30, 1) - 0.5);
      c.copy(HOT).lerp(WARM, sstep(0.0, 0.3, v)).lerp(HAZE, sstep(0.32, 0.5, v)).lerp(BLUE, sstep(0.48, 0.62, v)).lerp(SKY, sstep(0.8, 1, v));
      const deck = v > 0.55 ? sstep(0.6, 0.75, fbm(x / 14, v * 40, 2)) * 0.5 : 0; c.lerp(new THREE.Color("#e8f4ff"), deck);
      d.set([toSrgb(c.r), toSrgb(c.g), toSrgb(c.b), 255], (y * 128 + x) * 4); } });
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
  const box = mesh(new RoundedBoxGeometry(2.2, 3.0, 0.4, 4, 0.08), new THREE.MeshStandardMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.5 })); box.position.y = 1.5; root.add(box);
  const shimmer = dataTex(64, 256, (d) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const w = Math.sin(y / 256 * TAU * 6 + Math.sin(x / 64 * TAU) * 1.5) * 0.5 + 0.5; d.set([255, 200, 140, Math.round(70 * w * w)], (y * 64 + x) * 4); } });
  const sh = mesh(new THREE.PlaneGeometry(2.1, 1.3), add("#ffb070", 0.55, shimmer)); sh.position.set(0, 0.7, 0.22); root.add(sh);
  const bands = dataTex(256, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) { const a = sstep(0.55, 0.8, fbm(x / 22, y / 6, 4)) * 200; d.set([235, 245, 255, Math.round(a)], (y * 256 + x) * 4); } });
  const cl = mesh(new THREE.PlaneGeometry(2.1, 1.2), new THREE.MeshBasicMaterial({ map: bands, transparent: true, depthWrite: false, toneMapped: false, fog: false })); cl.position.set(0, 2.3, 0.215); root.add(cl);
  const base = mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.16, 64), glossy("#e9eef7", 0.3)); base.position.y = -0.08; root.add(base);
  shadowAll(base); return { root, shimmer, bands }; };
export type Scope = { root: THREE.Group };
const buildMicroscope = (): Scope => { const root = new THREE.Group(), white = glossy("#f2f5fb", 0.25), teal = glossy("#17b8ab", 0.25), dark = glossy("#2a2f6e", 0.3);
  const base = mesh(new RoundedBoxGeometry(0.8, 0.12, 0.6, 3, 0.04), white); base.position.y = 0.06; root.add(base);
  const post = mesh(new RoundedBoxGeometry(0.14, 0.9, 0.16, 3, 0.04), teal); post.position.set(0, 0.55, -0.2); root.add(post);
  const arm = mesh(new RoundedBoxGeometry(0.14, 0.14, 0.42, 3, 0.04), teal); arm.position.set(0, 0.95, -0.05); root.add(arm);
  const tube = mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.5, 24), white); tube.position.set(0, 0.85, 0.12); tube.rotation.x = -0.25; root.add(tube);
  const eye = mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.22, 20), dark); eye.position.set(0, 1.17, 0.04); eye.rotation.x = -0.6; root.add(eye);
  const stage = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32), dark); stage.position.set(0, 0.42, 0.12); root.add(stage);
  const lamp = mesh(sphere(0.05, 16, 12), glow("#ffe680", 2)); lamp.position.set(0, 0.47, 0.12); root.add(lamp);
  shadowAll(root); return { root }; };
export type Dome = { root: THREE.Group };
const buildDome = (): Dome => { const root = new THREE.Group();
  const g = mesh(new THREE.SphereGeometry(1, 64, 32, 0, TAU, 0, Math.PI * 0.62), new THREE.MeshPhysicalMaterial({ color: "#c6f6ff", roughness: 0.04, transparent: true, opacity: 0.1, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); g.position.y = 0.38; g.scale.set(1, 1.1, 1); root.add(g);
  const rim = mesh(new THREE.TorusGeometry(0.98, 0.04, 12, 96), glow("#62e8ff", 1.6)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.02; root.add(rim);
  return { root }; };
/** grains (silicate particles), rounded droplets and sideways streaks: three instanced swarms the shots place */
export type Swarm = { grains: THREE.InstancedMesh; drops: THREE.InstancedMesh; streaks: THREE.InstancedMesh; rays: THREE.InstancedMesh; seeds: Float32Array };
export const NG = 260, ND = 70, NS = 180, NR = 24;
const buildSwarm = (): Swarm => {
  const grains = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshPhysicalMaterial({ color: "#d9f2ff", roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.85, emissive: "#3f9fff", emissiveIntensity: 0.35, flatShading: true }), NG);
  const drops = new THREE.InstancedMesh(sphere(1, 32, 24), new THREE.MeshPhysicalMaterial({ color: "#c8f4ff", roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.82, emissive: "#3fc8ff", emissiveIntensity: 0.45, depthWrite: false }), ND);
  const streaks = new THREE.InstancedMesh(sphere(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: "#bff0ff", roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.9, emissive: "#4fc8ff", emissiveIntensity: 1.6, depthWrite: false, fog: false }), NS);
  const rays = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), add("#ffffff", 0.6), NR);
  [grains, drops, streaks, rays].forEach((m) => (m.frustumCulled = false));
  const r = rand(1920), seeds = Float32Array.from({ length: 4 * 400 }, () => r());
  return { grains, drops, streaks, rays, seeds }; };

// ---------------------------------------------------------------- THE SKY
export type Flow = { root: THREE.Group; tex: THREE.Texture; lines: THREE.Mesh[] };
const DASH = dataTex(256, 8, (d) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 256; x++) { const t = (x % 64) / 64, a = Math.pow(t, 2.2) * (t < 0.92 ? 1 : (1 - t) / 0.08); d.set([255, 255, 255, Math.round(255 * Math.min(1, a))], (y * 256 + x) * 4); } }, false);
/** luminous wind streamlines wrapping the planet from its day side (lon 0, facing +x) eastward round to the night side */
const buildFlow = (): Flow => { const root = new THREE.Group(), lines: THREE.Mesh[] = [];
  const tex = DASH.clone(); tex.repeat.set(5, 1); tex.needsUpdate = true;
  const lats = [-48, -34, -21, -9, 0, 9, 21, 34, 48];
  lats.forEach((lat, i) => { const pts = Array.from({ length: 90 }, (_, k) => { const lon = -100 + (k / 89) * 300, la = (lat + 4 * Math.sin((k / 89) * TAU * 1.5 + i)) * Math.PI / 180, lo = lon * Math.PI / 180, r = 1.07 + 0.02 * (i % 3);
      return v3(r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)); });
    const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.012 + 0.006 * (1 - Math.abs(lat) / 50), 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? "#bff2ff" : "#ffe6b0").multiplyScalar(1.4), alphaMap: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    m.frustumCulled = false; root.add(m); lines.push(m); });
  return { root, tex, lines }; };
export type Storm = { root: THREE.Group; sheets: THREE.Mesh[]; tex: THREE.Texture[] };
const buildStorm = (): Storm => { const root = new THREE.Group(), fbm = noise3(1930), sheets: THREE.Mesh[] = [], texs: THREE.Texture[] = [];
  const base = dataTex(512, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 512; x++) { const v = fbm(x / 110, y / 22, 3, 6), edge = Math.sin((y / 128) * Math.PI); const a = sstep(0.32, 0.66, v) * edge; d.set([255, 255, 255, Math.round(255 * a)], (y * 512 + x) * 4); } });
  const spec: [number, number, number, string, number][] = [[-14, 3.2, 1.0, "#9fd0ff", 0.9], [-10, -2.4, 0.9, "#6fa8f0", 0.85], [-7, 1.6, 0.8, "#d8ecff", 0.8], [-4.5, -1.2, 0.7, "#b0d8ff", 0.7], [-2.5, 2.4, 0.5, "#e8f4ff", 0.55], [2.2, -1.6, 0.35, "#ffffff", 0.35]];
  spec.forEach(([z, y, s, col, op], i) => { const t = base.clone(); t.repeat.set(1.5, 1); t.offset.set(i * 0.37, 0); t.needsUpdate = true; texs.push(t);
    const m = mesh(new THREE.PlaneGeometry(60 * s + 10, 9 * s + 2), new THREE.MeshBasicMaterial({ color: col, map: t, transparent: true, opacity: op, depthWrite: false, fog: false })); m.position.set(0, y, z); root.add(m); sheets.push(m); });
  return { root, sheets, tex: texs }; };
export type Tele = { root: THREE.Group };
/** a generic space telescope (a tube, a hinged aperture door, two blue solar wings), drawn as a hologram model */
const buildTelescope = (): Tele => { const root = new THREE.Group(), silver = metal("#d9dde8", 0.25), foil = metal("#e8c46a", 0.3);
  const body = mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.6, 40), silver); body.rotation.z = Math.PI / 2; root.add(body);
  const aft = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.5, 40), foil); aft.rotation.z = Math.PI / 2; aft.position.x = -0.95; root.add(aft);
  const door = mesh(new THREE.CircleGeometry(0.32, 32), silver); door.position.set(0.95, 0.18, 0); door.rotation.set(0, Math.PI / 2, -0.9); root.add(door);
  const panelTex = dataTex(64, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const line = x % 16 === 0 || y % 16 === 0; const c = line ? [200, 220, 255] : [36 + (y % 16) * 3, 84 + (x % 16) * 2, 210]; d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4); } });
  for (const s of [-1, 1]) { const p = mesh(new THREE.BoxGeometry(0.9, 0.02, 0.5), new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.4, metalness: 0.3 })); p.position.set(-0.2, 0, s * 0.72); p.rotation.y = 0; root.add(p);
    const arm = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), silver); arm.rotation.x = Math.PI / 2; arm.position.set(-0.2, 0, s * 0.36); root.add(arm); }
  shadowAll(root); return { root }; };
export type Transit = { root: THREE.Group; star: THREE.Group; dot: THREE.Mesh; bands: THREE.Mesh[] };
const buildTransit = (): Transit => { const root = new THREE.Group();
  const star = new THREE.Group(); star.add(mesh(sphere(1, 48, 32), glow("#ffc46a", 1.5))); star.add(haloCard("#ffb04a", 3, 0.5)); root.add(star);
  const dot = mesh(sphere(0.2, 32, 24), new THREE.MeshBasicMaterial({ color: "#0d1440" })); root.add(dot);
  const COLS = ["#ff4a4a", "#ff9a3a", "#ffe04a", "#5fe06a", "#3fb8ff", "#3f6aff", "#9a5aff"], bands: THREE.Mesh[] = [];
  COLS.forEach((c, i) => { const g = new RoundedBoxGeometry(0.22, 1, 0.06, 2, 0.03); g.translate(0, 0.5, 0); const b = mesh(g, glow(c, 1.2)); b.position.set(-0.8 + i * 0.27, 0, 0); root.add(b); bands.push(b); });
  return { root, star, dot, bands }; };

// ---------------------------------------------------------------- WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; cool: THREE.PointLight;
  mike: Mike; capsule: THREE.Group; shield: THREE.Mesh; giants: Giant[]; star: Star; globe: Globe; ship: Ship; thermo: Thermo; slab: Slab; microscope: Scope; dome: Dome; swarm: Swarm; flow: Flow; storm: Storm;
  tele: Tele; transit: Transit; platforms: THREE.Group[]; floor: THREE.Mesh; sparkles: THREE.Group; stars: THREE.InstancedMesh };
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
  const shield = mesh(sphere(1, 48, 32), add("#7fd8ff", 0.12)); scene.add(shield);
  const giants = [buildGiant(), buildGiant()]; giants.forEach((g) => scene.add(g.root));
  const star = buildStar(); scene.add(star.root);
  const globe = buildGlobe(); scene.add(globe.root);
  globe.root.traverse((o) => { if (o !== globe.root && (o as THREE.Mesh).isMesh && ((o as THREE.Mesh).geometry as THREE.BufferGeometry).type === "TubeGeometry") o.visible = false; });
  globe.root.children.forEach((c) => { if ((c as THREE.Group).isGroup) c.visible = false; });
  const ship = buildShip(); scene.add(ship.root);
  const thermo = buildThermo(); scene.add(thermo.root);
  const slab = buildSlab(); scene.add(slab.root);
  const microscope = buildMicroscope(); scene.add(microscope.root);
  const dome = buildDome(); scene.add(dome.root);
  const swarm = buildSwarm(); scene.add(swarm.grains, swarm.drops, swarm.streaks, swarm.rays);
  const flow = buildFlow(); scene.add(flow.root);
  const storm = buildStorm(); scene.add(storm.root);
  const tele = buildTelescope(); scene.add(tele.root);
  const transit = buildTransit(); scene.add(transit.root);
  const platforms = [buildPlatform(), buildPlatform()]; platforms.forEach((p) => scene.add(p));
  const floor = mesh(new THREE.CircleGeometry(14, 96), glossy("#1d2260", 0.35)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const stars = new THREE.InstancedMesh(sphere(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#dff2ff").multiplyScalar(1.6), toneMapped: false, fog: false }), 800);
  { const r = rand(77), m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 800; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 90 + r() * 20, s = 0.6 + r() * 2.0; m.compose(new THREE.Vector3().setFromSphericalCoords(d, b, a), q, new THREE.Vector3(s, s, s)); stars.setMatrixAt(i, m); } }
  stars.frustumCulled = false; scene.add(stars);
  return { scene, key, rimA, rimB, fill, warm, cool, mike, capsule, shield, giants, star, globe, ship, thermo, slab, microscope, dome, swarm, flow, storm, tele, transit, platforms, floor, sparkles, stars };
};
export type Name = "mike" | "capsule" | "shield" | "giant0" | "giant1" | "star" | "globe" | "ship" | "thermo" | "slab" | "microscope" | "dome" | "grains" | "drops" | "streaks" | "rays" | "flow" | "storm" | "tele" | "transit" | "plat0" | "plat1" | "floor" | "sparkles" | "stars";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, capsule: w.capsule, shield: w.shield, giant0: w.giants[0].root, giant1: w.giants[1].root, star: w.star.root, globe: w.globe.root, ship: w.ship.root, thermo: w.thermo.root, slab: w.slab.root,
    microscope: w.microscope.root, dome: w.dome.root, grains: w.swarm.grains, drops: w.swarm.drops, streaks: w.swarm.streaks, rays: w.swarm.rays, flow: w.flow.root, storm: w.storm.root, tele: w.tele.root, transit: w.transit.root,
    plat0: w.platforms[0], plat1: w.platforms[1], floor: w.floor, sparkles: w.sparkles, stars: w.stars };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k as Name);
};
