// THE MERCURY FILM'S WORLD. Characters and props of "A Day on Mercury Lasts Two Mercury Years!", built once (memo) and
// posed from the frame alone by the shots in mercury.ts.
//
//   Mercury    a grey, airless, cratered planet: craters as real relief (bowls, raised rims, a few bright ray
//              craters) on a dense sphere, warm-grey vertex colours; a glowing cyan surface marker on its spin.
//   Sun        a white-gold glowing ball with layered halos; a big one for the horizon, a small one for the models.
//   Ground     a cratered grey landscape under a black, starry sky (no air, so no blue); Mike's little observation
//              station (a dome hut, an antenna, a lamp) on a marked crater rim; a protective viewing screen.
//   Models     an orrery with Mercury's eccentric orbit (e = 0.21) and a glowing trail that grows as it goes, a
//              hologram table with a spinning Mercury and a fixed distant star, a golden lamp and a miniature globe,
//              two blank clocks, a model crater, party hats.
//   Ship       Mike's glass-domed teal pod (from the Eiffel film).
// ALL OF IT IS A STYLISED ILLUSTRATION: orbits, sizes and distances are schematic, not to scale; motions are compressed
// in time. The orbit and spin follow the real 2:3 ratio (88-day year, 58.6-day spin, 176-day solar day). Everything is
// seeded; nothing reads a clock.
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
const noise3 = (seed: number) => {
  const r = rand(seed), P = Array.from({ length: 512 }, () => r());
  const h = (x: number, y: number, z: number) => P[(((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 512];
  const sm = (t: number) => t * t * (3 - 2 * t), l = (a: number, b: number, t: number) => a + (b - a) * t;
  const n = (x: number, y: number, z: number) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), xf), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf), zf); };
  return (x: number, y: number, z: number, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };
};
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** a crater's profile at distance d (in crater radii): a bowl, a raised rim, a soft ejecta skirt */
const craterH = (d: number) => d < 1 ? -0.9 * (1 - d * d) + 0.35 * sstep(0.6, 1, d) : 0.35 * Math.exp(-((d - 1) * (d - 1)) / 0.08) + 0.05 * Math.exp(-(d - 1) * 1.5);
const GREY = new THREE.Color("#7c7b7a"), DARK = new THREE.Color("#4f4e4e"), PALE = new THREE.Color("#bdbab4"), WARM = new THREE.Color("#8a8076");

// ---------------------------------------------------------------- MERCURY
export type Planet = { root: THREE.Group; spin: THREE.Group; marker: THREE.Group; ball: THREE.Mesh };
const planetGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => { if (g) return g;
    const r = rand(2101), fbm = noise3(2102), cr: { c: THREE.Vector3; s: number; ray: boolean }[] = [];
    for (let i = 0; i < 260; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1); cr.push({ c: v3().setFromSphericalCoords(1, b, a), s: 0.03 + 0.22 * Math.pow(r(), 3), ray: r() < 0.06 }); }
    g = new THREE.SphereGeometry(1, 220, 110); const p = g.attributes.position, col = new Float32Array(p.count * 3), q = v3(), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).normalize(); let h = 0, bright = 0;
      for (const k of cr) { const d = q.angleTo(k.c) / k.s; if (d < 3) { h += craterH(d) * k.s * 0.12; if (d < 1) bright -= 0.15 * (1 - d); if (k.ray && d < 3) bright += 0.35 * Math.max(0, 1 - d / 3) * (0.5 + 0.5 * Math.sin(Math.atan2(q.y - k.c.y, q.x - k.c.x) * 14)); } }
      const n = fbm(q.x * 3 + 5, q.y * 3 + 5, q.z * 3 + 5, 5); h += (n - 0.5) * 0.02;
      p.setXYZ(i, q.x * (1 + h), q.y * (1 + h), q.z * (1 + h));
      c.copy(GREY).lerp(DARK, sstep(0.45, 0.7, n)).lerp(WARM, sstep(0.5, 0.3, fbm(q.x * 1.5, q.y * 1.5, q.z * 1.5)) * 0.5).lerp(PALE, Math.max(0, Math.min(1, bright)));
      if (bright < 0) c.multiplyScalar(1 + bright); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
})();
export const buildPlanet = (holo?: THREE.Material): Planet => {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  const ball = mesh(planetGeo(), holo ?? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })); spin.add(ball);
  // the marker: a glowing pin at the equator facing +x, so its spin can be followed
  const marker = new THREE.Group(); marker.position.set(1.0, 0, 0); spin.add(marker);
  const stick = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 12), glow("#62f4ff", 1.6)); stick.rotation.z = -Math.PI / 2; stick.position.x = 0.14; marker.add(stick);
  const tip = mesh(sphere(0.075, 20, 14), glow("#bffcff", 2)); tip.position.x = 0.32; marker.add(tip);
  const th = haloCard("#62f4ff", 0.6, 0.5); th.position.x = 0.32; marker.add(th);
  if (!holo) shadowAll(spin, true);
  return { root, spin, marker, ball };
};

// ---------------------------------------------------------------- THE SUN
export type Sun = { root: THREE.Group; core: THREE.Mesh; halos: THREE.Mesh[] };
const SUN_TEX = (() => { const S = 256, fbm = noise3(2110), d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = (x / S) * TAU, b = (y / S) * Math.PI, n = fbm(Math.cos(a) * 3 + 3, Math.cos(b) * 3 + 3, Math.sin(a) * 3 + 3, 5), k = 0.82 + 0.18 * sstep(0.3, 0.7, n);
    d.set([255, Math.round(225 * k + 20), Math.round(140 * k), 255], (y * S + x) * 4); }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
export const buildSun = (): Sun => { const root = new THREE.Group();
  const core = mesh(sphere(1, 64, 40), new THREE.MeshBasicMaterial({ map: SUN_TEX, color: new THREE.Color("#ffffff").multiplyScalar(1.8), toneMapped: false, fog: false })); root.add(core);
  const halos = [haloCard("#fff0b0", 3.2, 0.8), haloCard("#ffc85a", 6, 0.45), haloCard("#ff9a3a", 12, 0.22)]; halos.forEach((h) => root.add(h));
  return { root, core, halos }; };

// ---------------------------------------------------------------- THE GROUND
export const groundH = (x: number, z: number, cr: { x: number; z: number; s: number }[], fbm: (a: number, b: number, c: number, o?: number) => number) => {
  let h = (fbm(x * 0.08 + 3, 1, z * 0.08 + 3, 5) - 0.5) * 2.4 + (fbm(x * 0.6, 2, z * 0.6, 3) - 0.5) * 0.18;
  for (const k of cr) { const d = Math.hypot(x - k.x, z - k.z) / k.s; if (d < 3) h += craterH(d) * k.s * 0.35; }
  return h;
};
export type Ground = { root: THREE.Group; h: (x: number, z: number) => number; station: THREE.Group; stationLamp: THREE.PointLight; screen: THREE.Group; flag: THREE.Group };
export const CRATER = { x: 0.0, z: -9, s: 5.5 };
const buildGround = (): Ground => {
  const root = new THREE.Group(), r = rand(2120), fbm = noise3(2121), fbmC = noise3(2122);
  const cr = [CRATER, { x: -14, z: -26, s: 7 }, { x: 15, z: -30, s: 9 }, { x: 7, z: -6, s: 1.6 }, { x: -6, z: 3, s: 1.2 }, { x: 4, z: 5, s: 0.8 }];
  for (let i = 0; i < 90; i++) cr.push({ x: (r() - 0.5) * 90, z: -60 + r() * 70, s: 0.3 + 2.2 * Math.pow(r(), 2.5) });
  const h = (x: number, z: number) => groundH(x, z, cr, fbm);
  const g = new THREE.PlaneGeometry(140, 110, 300, 240); g.rotateX(-Math.PI / 2); g.translate(0, 0, -30);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y); const n = fbmC(x * 0.3, 4, z * 0.3, 4);
    c.copy(GREY).lerp(DARK, sstep(0.45, 0.72, n)).lerp(WARM, sstep(0.55, 0.35, fbmC(x * 0.05, 7, z * 0.05)) * 0.45).lerp(PALE, sstep(0.25, 0.6, y) * 0.25); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const land = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); land.receiveShadow = true; land.castShadow = true; root.add(land);
  // boulders
  const NB = 160, rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), satin("#ffffff", 0.9), NB), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < NB; i++) { const x = (r() - 0.5) * 40, z = -30 + r() * 38, s = 0.05 + 0.35 * Math.pow(r(), 2.4); e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); m.compose(v3(x, h(x, z) + s * 0.3, z), q, v3(s, s * 0.7, s)); rocks.setMatrixAt(i, m); rocks.setColorAt(i, c.copy(GREY).lerp(DARK, r() * 0.7)); }
  rocks.castShadow = rocks.receiveShadow = true; root.add(rocks);
  // the observation station: a white dome hut with a teal band, a round window, an antenna dish and a lamp
  const station = new THREE.Group(); root.add(station);
  const hut = mesh(new THREE.SphereGeometry(0.7, 48, 24, 0, TAU, 0, Math.PI / 2), glossy("#eef1f6", 0.3)); station.add(hut);
  const band = mesh(new THREE.TorusGeometry(0.7, 0.05, 12, 64), glossy("#17b8ab", 0.25)); band.rotation.x = Math.PI / 2; band.position.y = 0.04; station.add(band);
  const win = mesh(new THREE.CircleGeometry(0.16, 32), glow("#ffd98a", 1.2)); win.position.set(0, 0.34, 0.6); win.rotation.x = -0.5; station.add(win);
  const mast = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), metal("#c9d1e3")); mast.position.set(0.35, 0.85, -0.1); station.add(mast);
  const dish = mesh(new THREE.SphereGeometry(0.16, 24, 12, 0, TAU, 0, Math.PI / 2.4), new THREE.MeshPhysicalMaterial({ color: "#eef1f6", roughness: 0.3, side: THREE.DoubleSide })); dish.position.set(0.35, 1.15, -0.1); dish.rotation.set(-2.2, 0, 0.4); station.add(dish);
  const lampM = mesh(sphere(0.05, 16, 12), glow("#ffe680", 2)); lampM.position.set(0.35, 1.18, -0.1); station.add(lampM); const lh = haloCard("#ffe680", 0.6, 0.5); lh.position.copy(lampM.position); station.add(lh);
  const stationLamp = new THREE.PointLight("#ffd9a0", 0, 6, 1.5); stationLamp.position.set(0, 0.6, 1.0); station.add(stationLamp);
  shadowAll(station, true);
  // a marker flag on the crater rim
  const flag = new THREE.Group(); root.add(flag);
  const pole = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8), metal("#d9dde8")); pole.position.y = 0.5; flag.add(pole);
  const cloth = mesh(new THREE.PlaneGeometry(0.4, 0.26), new THREE.MeshStandardMaterial({ color: "#62f4ff", emissive: "#2aa8c0", emissiveIntensity: 0.6, side: THREE.DoubleSide })); cloth.position.set(0.2, 0.86, 0); flag.add(cloth);
  shadowAll(flag, true);
  // the protective viewing screen: a tinted amber pane in a teal frame on a stand
  const screen = new THREE.Group(); root.add(screen);
  const pane = mesh(new RoundedBoxGeometry(1.5, 0.95, 0.03, 3, 0.05), new THREE.MeshPhysicalMaterial({ color: "#ffb84a", roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false })); pane.position.y = 1.25; screen.add(pane);
  const frame = mesh(new THREE.TorusGeometry(1, 0.03, 8, 4), glossy("#17b8ab", 0.25)); frame.rotation.z = Math.PI / 4; frame.scale.set(1.06, 0.69, 1); frame.position.y = 1.25; screen.add(frame);
  const leg = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.8, 10), glossy("#17b8ab", 0.25)); leg.position.y = 0.4; screen.add(leg);
  return { root, h, station, stationLamp, screen, flag };
};

// ---------------------------------------------------------------- THE ORRERY
export const ORB = { a: 2.3, e: 0.206 };
/** Mercury's position on its ellipse (Sun at the focus, the origin) at a fraction of its year; counterclockwise seen from above */
export const orbitAt = (frac: number) => { const M = TAU * frac; let E = M; for (let i = 0; i < 8; i++) E = E - (E - ORB.e * Math.sin(E) - M) / (1 - ORB.e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + ORB.e) * Math.sin(E / 2), Math.sqrt(1 - ORB.e) * Math.cos(E / 2)), r = (ORB.a * (1 - ORB.e * ORB.e)) / (1 + ORB.e * Math.cos(nu));
  return { p: v3(Math.cos(nu) * r, 0, -Math.sin(nu) * r), nu }; };
export type Orrery = { root: THREE.Group; sun: Sun; planet: Planet; ring: THREE.Mesh; trail: THREE.Mesh; trail2: THREE.Mesh; trailCount: number; ticks: THREE.Group };
const buildOrrery = (): Orrery => {
  const root = new THREE.Group(), sun = buildSun(); sun.root.scale.setScalar(0.42); root.add(sun.root);
  const pts = Array.from({ length: 241 }, (_, i) => orbitAt(i / 240).p), curve = new THREE.CatmullRomCurve3(pts, true);
  const ring = mesh(new THREE.TubeGeometry(curve, 240, 0.012, 8, true), add("#d9dcff", 0.45)); root.add(ring);
  const trail = mesh(new THREE.TubeGeometry(curve, 240, 0.035, 10, true), glow("#62f4ff", 1.5)); root.add(trail);
  const trail2 = mesh(new THREE.TubeGeometry(curve, 240, 0.05, 10, true), glow("#ffd34a", 1.6)); root.add(trail2);
  const planet = buildPlanet(); planet.root.scale.setScalar(0.22); root.add(planet.root);
  // star-direction ticks round the outside: the fixed stars the spin is measured against
  const ticks = new THREE.Group(); root.add(ticks);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, t = mesh(new THREE.BoxGeometry(i % 6 === 0 ? 0.3 : 0.15, 0.015, 0.02), add("#ffffff", i % 6 === 0 ? 0.6 : 0.3)); t.position.set(Math.cos(a) * 3.4, 0, -Math.sin(a) * 3.4); t.rotation.y = a; ticks.add(t); }
  return { root, sun, planet, ring, trail, trail2, trailCount: trail.geometry.index!.count, ticks };
};

// ---------------------------------------------------------------- HOLOGRAM TABLE, LAMP AND GLOBE, CRATER MODEL
export const holoMat = (color: THREE.ColorRepresentation, k = 1) => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: k } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 uC; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = (0.16 + 0.84 * pow(f, 2.0)) * uK; gl_FragColor = vec4(uC * a * 1.6, a); }",
});
export type Table = { root: THREE.Group; planet: Planet; star: THREE.Group; beam: THREE.Mesh; beamMat: THREE.MeshBasicMaterial };
const buildTable = (): Table => { const root = new THREE.Group();
  const top = mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 48), glossy("#e9eef7", 0.3)); top.position.y = 0.75; root.add(top);
  const rimT = mesh(new THREE.TorusGeometry(0.75, 0.025, 10, 64), glow("#62e8ff", 1.6)); rimT.rotation.x = Math.PI / 2; rimT.position.y = 0.8; root.add(rimT);
  const stem = mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.7, 20), glossy("#17b8ab", 0.25)); stem.position.y = 0.35; root.add(stem);
  const cone = mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.6, 48, 1, true), add("#62e8ff", 0.08)); cone.position.y = 1.1; root.add(cone);
  const planet = buildPlanet(holoMat("#9fe8ff", 1.6)); planet.root.position.y = 1.55; planet.root.scale.setScalar(0.5); root.add(planet.root);
  const star = new THREE.Group(); const sc = mesh(sphere(0.07, 16, 12), glow("#ffffff", 2.4)); star.add(sc); star.add(haloCard("#cfe4ff", 0.9, 0.7)); star.add(haloCard("#ffffff", 0.35, 0.9)); root.add(star);
  const beamMat = add("#bffcff", 0.0); const beam = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 8), beamMat); root.add(beam);
  shadowAll(top, true); shadowAll(stem, true);
  return { root, planet, star, beam, beamMat }; };
export type Lamp = { root: THREE.Group; bulb: THREE.Mesh; light: THREE.PointLight; globe: Planet };
const buildLamp = (): Lamp => { const root = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.08, 32), metal("#d9a43a", 0.25)); base.position.y = 0.04; root.add(base);
  const pole = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 12), metal("#d9a43a", 0.25)); pole.position.y = 0.5; root.add(pole);
  const bulb = mesh(sphere(0.2, 32, 20), glow("#ffd36a", 2.2)); bulb.position.y = 1.05; root.add(bulb); const hb = haloCard("#ffc85a", 1.6, 0.6); hb.position.y = 1.05; root.add(hb);
  const light = new THREE.PointLight("#ffd9a0", 0, 8, 1.4); light.position.y = 1.05; root.add(light);
  const globe = buildPlanet(); globe.root.scale.setScalar(0.32); globe.root.position.set(1.4, 1.05, 0); root.add(globe.root);
  const gs = mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.73, 10), metal("#c9d1e3")); gs.position.set(1.4, 0.36, 0); root.add(gs);
  const gb = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 24), glossy("#17b8ab", 0.25)); gb.position.set(1.4, 0.03, 0); root.add(gb);
  shadowAll(root, true); bulb.castShadow = false;
  return { root, bulb, light, globe }; };
export type CraterModel = { root: THREE.Group; sunIcon: THREE.Group; arc: THREE.Mesh };
const buildCraterModel = (): CraterModel => { const root = new THREE.Group(), fbm = noise3(2130);
  const g = new THREE.CircleGeometry(1, 96, 0, TAU); const pp = new THREE.CylinderGeometry(1, 1.05, 0.12, 96, 1); pp.translate(0, -0.06, 0); root.add(mesh(pp, glossy("#e9eef7", 0.35)));
  const geo = new THREE.PlaneGeometry(1.9, 1.9, 120, 120); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z); const y = rr > 0.95 ? -0.5 : craterH(rr / 0.5) * 0.18 + (fbm(x * 4, 1, z * 4) - 0.5) * 0.04 + 0.03; p.setY(i, y); c.copy(GREY).lerp(DARK, fbm(x * 5, 2, z * 5)); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); void g;
  const land = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })); land.receiveShadow = true; root.add(land);
  const sunIcon = new THREE.Group(); sunIcon.add(mesh(sphere(0.13, 24, 16), glow("#ffd36a", 2.2))); sunIcon.add(haloCard("#ffc85a", 0.9, 0.6)); root.add(sunIcon);
  const pts = Array.from({ length: 65 }, (_, i) => { const a = (i / 64) * TAU; return v3(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0); });
  const arc = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 128, 0.015, 8, true), add("#ffd34a", 0.5)); root.add(arc);
  shadowAll(land, true);
  return { root, sunIcon, arc }; };

// ---------------------------------------------------------------- WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; cool: THREE.PointLight;
  mike: Mike; ship: THREE.Group; planet: Planet; sun: Sun; ground: Ground; orrery: Orrery; table: Table; lamp: Lamp; clocks: Clock[]; crater: CraterModel; hats: THREE.Group[]; platforms: THREE.Group[]; floor: THREE.Mesh; sparkles: THREE.Group; stars: THREE.InstancedMesh };
export const buildWorld = (_env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.7); key.position.set(6, 9, 7); scene.add(key, key.target); softShadows(key, { size: 8, mapSize: 2048, far: 80 });
  const rimA = new THREE.DirectionalLight("#c79bff", 2.0); rimA.position.set(-6, 4, -7); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.3); rimB.position.set(7, 3, -6); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe8ff", "#3a3450", 1.0); scene.add(fill);
  const warm = new THREE.PointLight("#ffb35a", 0, 12, 1.6), cool = new THREE.PointLight("#7fc8ff", 0, 12, 1.6); scene.add(warm, cool);
  scene.fog = new THREE.Fog("#05061c", 1000, 3000);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const ship = buildCapsule(); scene.add(ship);
  const planet = buildPlanet(); scene.add(planet.root);
  const sun = buildSun(); scene.add(sun.root);
  const ground = buildGround(); scene.add(ground.root);
  const orrery = buildOrrery(); scene.add(orrery.root);
  const table = buildTable(); scene.add(table.root);
  const lamp = buildLamp(); scene.add(lamp.root);
  const clocks = [buildClock("#62e8ff"), buildClock("#ffd34a")]; clocks.forEach((c) => scene.add(c.root));
  const crater = buildCraterModel(); scene.add(crater.root);
  const hats = [mike.hat.clone(), mike.hat.clone()]; hats.forEach((h) => { h.visible = true; h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); scene.add(h); });
  const platforms = [buildPlatform(), buildPlatform()]; platforms.forEach((p) => scene.add(p));
  const floor = mesh(new THREE.CircleGeometry(14, 96), new THREE.MeshPhysicalMaterial({ color: "#1d2260", roughness: 0.7, clearcoat: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const stars = new THREE.InstancedMesh(sphere(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#dff2ff").multiplyScalar(1.6), toneMapped: false, fog: false }), 900);
  { const r = rand(77), m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 900; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 150 + r() * 30, s = 0.8 + r() * 2.6; m.compose(new THREE.Vector3().setFromSphericalCoords(d, b, a), q, new THREE.Vector3(s, s, s)); stars.setMatrixAt(i, m); } }
  stars.frustumCulled = false; scene.add(stars);
  return { scene, key, rimA, rimB, fill, warm, cool, mike, ship, planet, sun, ground, orrery, table, lamp, clocks, crater, hats, platforms, floor, sparkles, stars };
};
export type Name = "mike" | "ship" | "planet" | "sun" | "ground" | "orrery" | "table" | "lamp" | "clock0" | "clock1" | "crater" | "hat0" | "hat1" | "plat0" | "plat1" | "floor" | "sparkles" | "stars";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, ship: w.ship, planet: w.planet.root, sun: w.sun.root, ground: w.ground.root, orrery: w.orrery.root, table: w.table.root, lamp: w.lamp.root, clock0: w.clocks[0].root, clock1: w.clocks[1].root,
    crater: w.crater.root, hat0: w.hats[0], hat1: w.hats[1], plat0: w.platforms[0], plat1: w.platforms[1], floor: w.floor, sparkles: w.sparkles, stars: w.stars };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k as Name);
};
