// THE ANCIENT DAY FILM'S WORLD. Characters and props of "A Day on Earth Was Once Only 18.7 Hours Long!", built
// once (memo) and posed from the frame alone by the shots in earthday.ts.
//
//   Planets    today's Earth (Natural Earth coastlines, from the waterfall film), the ancient Earth (a wide ocean,
//              barren rust-and-basalt continents, thin clouds, no green), the Moon (grey highlands, dark maria,
//              craters), a glowing distant Sun.
//   Clocks     floating clocks with unnumbered ticks (from the GPS film); a glowing day ring that fills once per
//              turn of the Earth.
//   Places     an ancient rocky coastline with a sea, a time portal, Mike's glass pod, a futuristic observation
//              deck, platforms.
//   Models     orbit rings, a widening spiral orbit, a tidal model (a stretched see-through ocean shell, curved
//              rotation arrows), a ruler with unnumbered ticks and two glowing markers, a slab of striped
//              sedimentary rock and a magnifier, a laser telescope and a lunar reflector.
// ALL OF IT IS A STYLISED ILLUSTRATION: sizes, distances, the bulge and the orbit's widening are exaggerated and not
// to scale. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { haloCard } from "./glowWorld";
import { buildCapsule } from "./eiffelWorld";
import { buildPlatform, buildClock, type Clock } from "./gpsWorld";
import { buildGlobe, buildPortal, buildSea, type Globe, type Portal, type Sea } from "./waterfallWorld";

const TAU = Math.PI * 2;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.7) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.2) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.08 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false });
const add = (color: THREE.ColorRepresentation, opacity = 0.3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false });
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
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const toSrgb = (k: number) => Math.round(255 * Math.min(1, Math.max(0, k <= 0.0031308 ? 12.92 * k : 1.055 * Math.pow(k, 1 / 2.4) - 0.055)));
/** paint an equirectangular texture from the direction of each texel (SphereGeometry's own layout) */
const sphereTex = (W: number, H: number, col: (p: THREE.Vector3, c: THREE.Color) => number | void) => { const c = new THREE.Color(), p = v3();
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) { const th = Math.PI * (1 - (y + 0.5) / H); for (let x = 0; x < W; x++) { const ph = TAU * (x + 0.5) / W; p.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th));
    const a = col(p, c); d.set([toSrgb(c.r), toSrgb(c.g), toSrgb(c.b), a === undefined ? 255 : Math.round(255 * a)], (y * W + x) * 4); } } }); };

// ---------------------------------------------------------------- PLANETS
export type Planet = { root: THREE.Group; spin: THREE.Group; ball: THREE.Mesh; clouds?: THREE.Mesh };
/** the ancient Earth: one wide ocean, barren rocky continents (rust, ochre, dark basalt), no life on land */
export const buildAncient = (): Planet => {
  const fbm = noise3(1400), fbm2 = noise3(1401), OCEAN = new THREE.Color("#1d6fb0"), SHELF = new THREE.Color("#3fb0d8"), RUST = new THREE.Color("#b5683e"), OCHRE = new THREE.Color("#d79a55"), BASALT = new THREE.Color("#5a4a52"), ICEC = new THREE.Color("#eef4ff");
  const tex = sphereTex(1024, 512, (p, c) => { const e = fbm(p.x * 1.7 + 4, p.y * 1.7 + 4, p.z * 1.7 + 4), m = fbm2(p.x * 4, p.y * 4, p.z * 4);
    if (e > 0.53) { c.copy(OCHRE).lerp(RUST, sstep(0.4, 0.6, m)).lerp(BASALT, sstep(0.6, 0.72, e) * 0.8); c.offsetHSL(0, 0, (m - 0.5) * 0.1); }
    else c.copy(OCEAN).lerp(SHELF, sstep(0.46, 0.53, e)).offsetHSL(0, 0, (m - 0.5) * 0.04);
    if (Math.abs(p.y) > 0.93) c.lerp(ICEC, 0.6); });
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin); root.rotation.z = 0.41;
  const ball = mesh(sphere(1, 96, 64), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.3 })); spin.add(ball);
  const cf = noise3(1402), ctex = sphereTex(512, 256, (p, c) => { c.set("#ffffff"); const v = cf(p.x * 3 + 1, p.y * 6 + 1, p.z * 3 + 1); return sstep(0.52, 0.68, v) * 0.85; });
  const clouds = mesh(sphere(1.02, 64, 48), new THREE.MeshStandardMaterial({ map: ctex, transparent: true, depthWrite: false, roughness: 1 })); spin.add(clouds);
  root.add(mesh(sphere(1.07, 64, 32), new THREE.MeshBasicMaterial({ color: "#7fd4ff", transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, toneMapped: false, fog: false })));
  return { root, spin, ball, clouds };
};
const MOON_TEX = (() => { const fbm = noise3(1500), r = rand(1501), craters = Array.from({ length: 70 }, () => { const d = v3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); return { d, rad: 0.04 + 0.14 * r() ** 2 }; });
  const HI = new THREE.Color("#c9c6c2"), MARE = new THREE.Color("#7d7c86");
  return sphereTex(1024, 512, (p, c) => { const m = fbm(p.x * 1.6 + 2, p.y * 1.6 + 2, p.z * 1.6 + 2), n = fbm(p.x * 8, p.y * 8, p.z * 8);
    c.copy(HI).lerp(MARE, sstep(0.52, 0.6, m)).offsetHSL(0, 0, (n - 0.5) * 0.1);
    for (const k of craters) { const a = p.angleTo(k.d) / k.rad; if (a < 1.25) c.offsetHSL(0, 0, a < 0.85 ? -0.07 * (1 - a * a * 0.6) : a < 1.05 ? 0.06 : 0); } }); })();
const buildMoon = (): Planet => { const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  const ball = mesh(sphere(1, 72, 48), new THREE.MeshStandardMaterial({ map: MOON_TEX, roughness: 0.95 })); spin.add(ball); return { root, spin, ball }; };
export type SunBall = { root: THREE.Group };
const buildSun = (): SunBall => { const root = new THREE.Group(); root.add(mesh(sphere(1, 48, 32), glow("#fff1b0", 1.6))); root.add(haloCard("#ffd46a", 3.4, 0.6)); root.add(haloCard("#ff9a3a", 7, 0.25)); return { root }; };

// ---------------------------------------------------------------- RINGS, ARROWS, MODELS
/** a closed glowing circle of radius 1 in the XZ plane, revealed with drawRange */
const ring = (color: string, tube = 0.012, k = 1.6) => { const pts = Array.from({ length: 160 }, (_, i) => { const a = (i / 160) * TAU; return v3(Math.cos(a), 0, Math.sin(a)); });
  const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 320, tube, 8, true), glow(color, k)); m.frustumCulled = false; return m; };
export const drawPart = (m: THREE.Mesh, k: number) => { const n = m.geometry.index!.count; m.geometry.setDrawRange(0, Math.floor((n * Math.min(1, Math.max(0, k))) / 6) * 6); };
/** a curved glowing arrow round the y axis at radius 1: an arc of `span` radians with a cone at its head */
const arrow = (color: string, span = 1.6, tube = 0.035) => { const g = new THREE.Group(), pts = Array.from({ length: 40 }, (_, i) => { const a = (i / 39) * span; return v3(Math.cos(a), 0, -Math.sin(a)); });
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, tube, 10), glow(color, 1.6)));
  const head = mesh(new THREE.ConeGeometry(tube * 2.6, tube * 6, 20), glow(color, 1.6)); head.position.set(Math.cos(span), 0, -Math.sin(span)); head.rotation.set(0, span, 0); head.rotateX(-Math.PI / 2); head.rotation.order = "YXZ"; head.rotation.set(-Math.PI / 2, span, 0); g.add(head);
  return g; };
export type Spiral = { root: THREE.Group; path: THREE.Mesh; pointAt: (t: number) => THREE.Vector3 };
/** the Moon's widening orbit, exaggerated: five turns from radius r0 to r1 in the XZ plane */
const buildSpiral = (r0 = 1.6, r1 = 3.4, turns = 4): Spiral => { const pointAt = (t: number) => { const a = t * turns * TAU, r = r0 + (r1 - r0) * t; return v3(Math.cos(a) * r, 0, -Math.sin(a) * r); };
  const pts = Array.from({ length: 400 }, (_, i) => pointAt(i / 399)), root = new THREE.Group();
  const path = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 1200, 0.014, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#9fd8ff").multiplyScalar(1.5), transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, fog: false }));
  path.frustumCulled = false; root.add(path); return { root, path, pointAt }; };
export type Tidal = { root: THREE.Group; bulge: THREE.Mesh; arrows: THREE.Group; brake: THREE.Group };
const buildTidal = (): Tidal => { const root = new THREE.Group();
  const bulge = mesh(sphere(1.06, 64, 48), new THREE.MeshPhysicalMaterial({ color: "#4fc8ff", roughness: 0.1, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); bulge.renderOrder = 3; root.add(bulge);
  const arrows = new THREE.Group(); root.add(arrows);
  for (let i = 0; i < 3; i++) { const a = arrow("#7fe8ff", 1.4, 0.03); a.rotation.y = (i * TAU) / 3; a.scale.setScalar(1.32); arrows.add(a); }
  const brake = arrow("#ff8a5c", 0.9, 0.04); brake.scale.setScalar(1.55); brake.rotation.y = Math.PI; root.add(brake);
  return { root, bulge, arrows, brake }; };
export type DayRing = { root: THREE.Group; fill: THREE.Mesh; ticks: THREE.InstancedMesh };
const buildDayRing = (): DayRing => { const root = new THREE.Group();
  root.add(ring("#3a4a8a", 0.02, 1)); const fill = ring("#ffd34a", 0.028, 1.8); fill.position.y = 0.001; root.add(fill);
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.02, 0.08), glow("#ffffff", 1.4), 24), mx = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; q.setFromAxisAngle(v3(0, 1, 0), -a); mx.compose(v3(Math.cos(a) * 1.07, 0, -Math.sin(a) * 1.07), q, v3(1, 1, i % 6 ? 0.6 : 1.4)); ticks.setMatrixAt(i, mx); }
  root.add(ticks); return { root, fill, ticks }; };
export type Ruler = { root: THREE.Group; markA: THREE.Group; markB: THREE.Group; gap: THREE.Mesh };
const buildRuler = (): Ruler => { const root = new THREE.Group();
  root.add(mesh(new RoundedBoxGeometry(1.4, 0.16, 0.04, 3, 0.02), glossy("#ffcf3a", 0.25)));
  const tm = new THREE.MeshBasicMaterial({ color: "#2a2f6e" });
  for (let i = 0; i <= 28; i++) { const t = mesh(new THREE.BoxGeometry(0.008, i % 5 ? 0.04 : 0.075, 0.005), tm); t.position.set(-0.66 + (i * 1.32) / 28, 0.08 - (i % 5 ? 0.02 : 0.0375), 0.023); root.add(t); }
  const mark = (c: string) => { const g = new THREE.Group(); g.add(mesh(sphere(0.022, 20, 14), glow(c, 2.2))); g.add(haloCard(c, 0.16, 0.8)); const stem = mesh(new THREE.BoxGeometry(0.006, 0.12, 0.006), glow(c, 1.8)); stem.position.y = -0.06; g.add(stem); g.position.set(0, 0.14, 0.03); root.add(g); return g; };
  const markA = mark("#62e8ff"), markB = mark("#ffd34a");
  const gap = mesh(new THREE.PlaneGeometry(1, 0.02), add("#ffffff", 0.6)); gap.position.set(0, 0.14, 0.03); root.add(gap);
  shadowAll(root); return { root, markA, markB, gap }; };
export type Rock = { root: THREE.Group; slab: THREE.Mesh; lens: THREE.Group };
const buildRock = (): Rock => { const root = new THREE.Group(), fbm = noise3(1600);
  const g = new RoundedBoxGeometry(1.3, 0.9, 0.55, 10, 0.08), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), BANDS = ["#c97a4a", "#e8b077", "#9a5a3e", "#f0cf98", "#b06a44", "#d99a66"];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = y + 0.03 * Math.sin(x * 5) + 0.02 * (fbm(x * 3, y * 3, z * 3) - 0.5); p.setXYZ(i, x * (1 + 0.05 * (fbm(y * 4, z * 4, 1) - 0.5)), y, z);
    const band = Math.floor((w + 0.5) * 14), thin = ((w + 0.5) * 14) % 1 < 0.18; c.set(BANDS[((band % 6) + 6) % 6]); if (thin) c.multiplyScalar(0.7); c.offsetHSL(0, 0, (fbm(x * 9, y * 9, z * 9) - 0.5) * 0.06); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  // the layers as a texture (the box's flat faces are too coarse for vertex colours): bands of varied thickness, gently wavy
  const br = rand(1602), bands: [number, string][] = []; { let y = 0; while (y < 1) { const h = 0.025 + 0.06 * br() ** 1.5; bands.push([y + h, BANDS[Math.floor(br() * 6)]]); y += h; } }
  const strata = dataTex(256, 256, (d) => { const cc = new THREE.Color(); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = y / 256 + 0.012 * Math.sin(x / 256 * TAU * 2) + 0.006 * (fbm(x / 40, y / 40, 7) - 0.5);
    const b = bands.find((q) => v < q[0]) ?? bands[bands.length - 1], edge = bands.some((q) => Math.abs(v - q[0]) < 0.0035); cc.set(b[1]); if (edge) cc.multiplyScalar(0.62); cc.offsetHSL(0, 0, (fbm(x / 12, y / 12, 9) - 0.5) * 0.08);
    d.set([toSrgb(cc.r), toSrgb(cc.g), toSrgb(cc.b), 255], (y * 256 + x) * 4); } });
  const slab = mesh(g, new THREE.MeshStandardMaterial({ map: strata, roughness: 0.8 })); slab.position.y = 0.45; root.add(slab);
  const bench = mesh(new RoundedBoxGeometry(2.4, 0.12, 1.2, 3, 0.04), glossy("#e9eef7", 0.3)); bench.position.y = -0.06; root.add(bench);
  for (const [x, z] of [[-1.05, -0.45], [1.05, -0.45], [-1.05, 0.45], [1.05, 0.45]]) { const leg = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 12), metal("#9aa6c0")); leg.position.set(x, -0.57, z); root.add(leg); }
  const lens = new THREE.Group(); root.add(lens);
  const lr = mesh(new THREE.TorusGeometry(0.2, 0.025, 16, 64), metal("#e0b04a", 0.2)); lens.add(lr);
  const lg = mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.02, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); lens.add(lg);
  const lh = mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.26, 16), glossy("#0f8f86", 0.3)); lh.position.y = -0.33; lens.add(lh);
  shadowAll(root); lg.castShadow = false; return { root, slab, lens }; };
export type Scope = { root: THREE.Group; tube: THREE.Group; mouth: THREE.Object3D; beam: THREE.Mesh; pulse: THREE.Group; reflector: THREE.Group };
const buildScope = (): Scope => { const root = new THREE.Group(), white = glossy("#f2f5fb", 0.25), teal = glossy("#17b8ab", 0.25);
  const dome = mesh(new THREE.SphereGeometry(1.3, 48, 24, 0, TAU, 0, Math.PI / 2), white); dome.scale.y = 0.55; root.add(dome);
  const base = mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.3, 64), satin("#3a4a7a", 0.6)); base.position.y = -0.15; root.add(base);
  const tube = new THREE.Group(); tube.position.y = 0.6; root.add(tube);
  const body = mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.8, 40), white); body.position.y = 0.8; tube.add(body);
  for (const y of [0.2, 1.55]) { const b = mesh(new THREE.TorusGeometry(0.31, 0.04, 12, 48), teal); b.rotation.x = Math.PI / 2; b.position.y = y; tube.add(b); }
  const lensM = mesh(new THREE.CircleGeometry(0.27, 40), glow("#7fe0ff", 1.2)); lensM.rotation.x = -Math.PI / 2; lensM.position.y = 1.705; tube.add(lensM);
  const mouth = new THREE.Object3D(); mouth.position.y = 1.72; tube.add(mouth);
  const beam = mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color("#3aff7a").multiplyScalar(1.8), transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false, fog: false })); beam.frustumCulled = false; root.add(beam);
  const pulse = new THREE.Group(); pulse.add(mesh(sphere(0.06, 16, 12), glow("#b8ffcf", 2.4))); pulse.add(haloCard("#3aff7a", 0.6, 0.8)); root.add(pulse);
  const reflector = new THREE.Group(); reflector.add(mesh(new RoundedBoxGeometry(0.5, 0.04, 0.5, 2, 0.01), metal("#d9dde8", 0.15))); const rg = mesh(new THREE.PlaneGeometry(0.42, 0.42), glow("#b8ffcf", 1.2)); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.025; reflector.add(rg); reflector.add(haloCard("#3aff7a", 1.2, 0.6)); root.add(reflector);
  shadowAll(dome); shadowAll(tube); return { root, tube, mouth, beam, pulse, reflector }; };
/** stretch a unit cylinder between two points */
export const beamBetween = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number) => { const d = b.clone().sub(a), len = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(r, len, r); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); };
export type Coast = { root: THREE.Group; land: THREE.Mesh; height: (x: number, z: number) => number };
/** the ancient coastline: bare rock rising from the sea to a ridge where Mike stands (origin), stacks offshore */
const buildCoast = (): Coast => { const fbm = noise3(1700);
  const height = (x: number, z: number) => { const ridge = 1.6 * Math.exp(-((x * 0.35) ** 2) - (((z - 0.5) * 0.45) ** 2)), shore = (-z - 1.5) * 0.25, n = (fbm(x * 0.3 + 5, 1, z * 0.3 + 5) - 0.5) * 2.4 + (fbm(x * 1.2, 2, z * 1.2) - 0.5) * 0.5;
    return Math.max(-1.2, ridge + Math.min(0.6, shore * -1) * 0 + 0.9 - 0.08 * Math.max(0, -z) ** 1.35 + n * sstep(0, 6, Math.hypot(x, z))); };
  const g = new THREE.PlaneGeometry(60, 50, 200, 170); g.rotateX(-Math.PI / 2); g.translate(0, 0, -12);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), RUST = new THREE.Color("#a95e3a"), OCHRE = new THREE.Color("#cf9056"), BASALT = new THREE.Color("#4e4250"), WET = new THREE.Color("#3a2e36");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y); const m = fbm(x * 0.8, 3, z * 0.8);
    c.copy(OCHRE).lerp(RUST, sstep(0.35, 0.6, m)).lerp(BASALT, sstep(0.55, 0.75, fbm(x * 0.25, 4, z * 0.25))).lerp(WET, sstep(0.25, -0.1, y)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const root = new THREE.Group(), land = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); land.receiveShadow = true; land.castShadow = true; root.add(land);
  const r = rand(1701); for (let i = 0; i < 7; i++) { const s = mesh(new THREE.CylinderGeometry(0.35 + r() * 0.4, 0.6 + r() * 0.5, 1.5 + r() * 2.5, 9, 3), new THREE.MeshStandardMaterial({ color: i % 2 ? "#5a4652" : "#8a5240", roughness: 0.9, flatShading: true })); s.position.set((r() - 0.5) * 30, -0.2, -14 - r() * 16); s.castShadow = true; root.add(s); }
  return { root, land, height }; };
export type Deck = { root: THREE.Group };
const buildDeck = (): Deck => { const root = new THREE.Group();
  const floor = mesh(new THREE.CylinderGeometry(2.2, 2.0, 0.24, 72), glossy("#e9eef7", 0.3)); floor.position.y = -0.12; floor.receiveShadow = true; root.add(floor);
  const inlay = mesh(new THREE.RingGeometry(1.7, 1.78, 96), glow("#62e8ff", 1.4)); inlay.rotation.x = -Math.PI / 2; inlay.position.y = 0.005; root.add(inlay);
  const rail = mesh(new THREE.TorusGeometry(2.1, 0.035, 12, 128, Math.PI * 1.2), glow("#62e8ff", 1.6)); rail.rotation.set(Math.PI / 2, 0, Math.PI * 1.4); rail.position.y = 0.75; root.add(rail);
  for (let i = 0; i <= 8; i++) { const a = Math.PI * 1.4 + (i / 8) * Math.PI * 1.2, post = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 10), metal("#c9d1e3")); post.position.set(Math.cos(a) * 2.1, 0.375, Math.sin(a) * 2.1); root.add(post); }
  const glass = mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.7, 96, 1, true, Math.PI * 0.1 - Math.PI / 2, Math.PI * 1.2), new THREE.MeshPhysicalMaterial({ color: "#c6f6ff", roughness: 0.04, transparent: true, opacity: 0.1, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = 0.4; root.add(glass);
  shadowAll(root); glass.castShadow = false; return { root }; };

// ---------------------------------------------------------------- WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; cool: THREE.PointLight;
  mike: Mike; capsule: THREE.Group; globes: Globe[]; ancients: Planet[]; moons: Planet[]; sun: SunBall; clocks: Clock[]; dayRing: DayRing; portal: Portal; coast: Coast; sea: Sea; orbits: THREE.Mesh[];
  spiral: Spiral; tidal: Tidal; ruler: Ruler; rock: Rock; scope: Scope; deck: Deck; platforms: THREE.Group[]; floor: THREE.Mesh; sparkles: THREE.Group; stars: THREE.InstancedMesh };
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
  const g0 = buildGlobe(), globes = [g0]; { const g1: Globe = { ...g0, root: g0.root.clone(true) }; globes.push(g1); }
  globes.forEach((g) => { scene.add(g.root); g.root.traverse((o) => { if (o !== g.root && (o as THREE.Mesh).isMesh && ((o as THREE.Mesh).geometry as THREE.BufferGeometry).type === "TubeGeometry") o.visible = false; }); });
  globes.forEach((g) => g.root.children.forEach((c) => { if ((c as THREE.Group).isGroup) c.visible = false; }));   // the strait marker
  const ancients = [buildAncient(), buildAncient()]; ancients.forEach((a) => scene.add(a.root));
  const moons = [buildMoon(), buildMoon(), buildMoon()]; moons.forEach((m) => scene.add(m.root));
  const sun = buildSun(); scene.add(sun.root);
  const clocks = [buildClock("#ffd34a"), buildClock("#62e8ff")]; clocks.forEach((c) => scene.add(c.root));
  const dayRing = buildDayRing(); scene.add(dayRing.root);
  const portal = buildPortal(); scene.add(portal.root);
  const coast = buildCoast(); scene.add(coast.root);
  const sea = buildSea(); scene.add(sea.root);
  const orbits = [ring("#9fd8ff", 0.012, 1.3), ring("#9fd8ff", 0.012, 1.3)]; orbits.forEach((o) => scene.add(o));
  const spiral = buildSpiral(); scene.add(spiral.root);
  const tidal = buildTidal(); scene.add(tidal.root);
  const ruler = buildRuler(); scene.add(ruler.root);
  const rock = buildRock(); scene.add(rock.root);
  const scope = buildScope(); scene.add(scope.root);
  const deck = buildDeck(); scene.add(deck.root);
  const platforms = [buildPlatform(), buildPlatform()]; platforms.forEach((p) => scene.add(p));
  const floor = mesh(new THREE.CircleGeometry(14, 96), glossy("#1d2260", 0.35)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const stars = new THREE.InstancedMesh(sphere(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#dff2ff").multiplyScalar(1.6), toneMapped: false, fog: false }), 800);
  { const r = rand(77), m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 800; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 90 + r() * 20, s = 0.6 + r() * 2.0; m.compose(new THREE.Vector3().setFromSphericalCoords(d, b, a), q, new THREE.Vector3(s, s, s)); stars.setMatrixAt(i, m); } }
  stars.frustumCulled = false; scene.add(stars);
  return { scene, key, rimA, rimB, fill, warm, cool, mike, capsule, globes, ancients, moons, sun, clocks, dayRing, portal, coast, sea, orbits, spiral, tidal, ruler, rock, scope, deck, platforms, floor, sparkles, stars };
};
export type Name = "mike" | "capsule" | "globe0" | "globe1" | "ancient0" | "ancient1" | "moon0" | "moon1" | "moon2" | "sun" | "clock0" | "clock1" | "dayRing" | "portal" | "coast" | "sea" | "orbit0" | "orbit1" | "spiral" | "tidal" | "ruler" | "rock" | "scope" | "deck" | "plat0" | "plat1" | "floor" | "sparkles" | "stars";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, capsule: w.capsule, globe0: w.globes[0].root, globe1: w.globes[1].root, ancient0: w.ancients[0].root, ancient1: w.ancients[1].root, moon0: w.moons[0].root, moon1: w.moons[1].root, moon2: w.moons[2].root,
    sun: w.sun.root, clock0: w.clocks[0].root, clock1: w.clocks[1].root, dayRing: w.dayRing.root, portal: w.portal.root, coast: w.coast.root, sea: w.sea.root, orbit0: w.orbits[0], orbit1: w.orbits[1], spiral: w.spiral.root, tidal: w.tidal.root,
    ruler: w.ruler.root, rock: w.rock.root, scope: w.scope.root, deck: w.deck.root, plat0: w.platforms[0], plat1: w.platforms[1], floor: w.floor, sparkles: w.sparkles, stars: w.stars };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k as Name);
};
