// THE WORLD of "A Moon Where It Rains Methane!": characters and props built once (memo) and posed from the frame alone
// by titan.ts. Every surface view is an ARTIST'S IMPRESSION, not footage.
//
//   Titan      a globe: a muted tan-brown surface with darker equatorial dune belts and dark polar seas, under a thick
//              orange haze shell (opacity set by the shot: thinned only in the explicit "cutaway" view) with a faint
//              cyan-blue rim of upper haze. Methane itself is clear: the orange comes from the haze and the light.
//   Saturn     a banded globe with its rings, shown only in space views (never clearly from Titan's surface).
//   Surface    a hazy amber landscape: rolling muted-brown ground, rounded pale water-ice boulders ("hard as rock"),
//              a dark, still, mirror-like hydrocarbon lake with low shores, small puddles; no plants, no waves, no life.
//   Shelter    a FICTIONAL transparent canopy on a small base (with wheels when it is a rover) that keeps Mike protected.
//   Rain       clear drops falling slowly through the haze, ripple rings where they land; no flames, no lightning.
//   Cycle      a conceptual cutaway diorama: faint vapour rising from a lake, clouds forming at altitude, isolated
//              rain shafts over a distant plain, and subtle flow dots tracing the loop.
//   Rivers     an aerial, SIMPLIFIED example (not real geography): branching dark channels feeding a dark lake, flow dots.
//   Polar map  a stylized top-down north-polar map with broad irregular sea outlines (not a cartographic product); the
//              largest sea (Kraken Mare) can glow along its edge, with a scale line.
//   Craft      an ORIGINAL illustrative spacecraft with a large dish antenna (not a replica), a schematic radar beam, and
//              an abstract monochrome radar-style map with dark lake areas.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3 } from "./cleoWorld";
import { haloCard } from "./glowWorld";
import { buildEarth, type Earth } from "./gpsWorld";
import { buildPod, type Pod } from "./webbWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const matte = (color: THREE.ColorRepresentation, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
export const glowLine = (color: THREE.ColorRepresentation, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
export const fresnelMat = (color: THREE.ColorRepresentation, strength = 1, power = 2.5) => new THREE.ShaderMaterial({
  uniforms: { c: { value: new THREE.Color(color) }, s: { value: strength }, p: { value: power } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 c; uniform float s; uniform float p; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), p); gl_FragColor = vec4(c * s * f, 1.0); }",
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
const lin = (hex: string) => new THREE.Color(hex);
const put = (d: Uint8Array, i: number, c: THREE.Color) => { const s = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055))); d[i] = s(c.r); d[i + 1] = s(c.g); d[i + 2] = s(c.b); d[i + 3] = 255; };

// ---------------------------------------------------------------- the polar SEAS (stylized outlines in map units: radius 1 = 30° from the pole)
const blob = (cx: number, cy: number, rx: number, ry: number, rot: number, seed: number, n = 64) => { const r = rand(seed), k = [r(), r(), r(), r()];
  return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = 1 + 0.18 * Math.sin(3 * a + k[0] * 6) + 0.12 * Math.sin(5 * a + k[1] * 6) + 0.07 * Math.sin(9 * a + k[2] * 6);
    const x = Math.cos(a) * rx * q, y = Math.sin(a) * ry * q; return new THREE.Vector2(cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)); }); };
// Kraken Mare: the largest, long and lobed, off the pole; Ligeia Mare: rounder, nearer the pole; Punga Mare: small, at the pole
export const KRAKEN = (() => { const a = blob(0.28, -0.32, 0.46, 0.2, 0.75, 4601), b = blob(-0.05, -0.62, 0.22, 0.16, -0.3, 4602, 48); return { main: a, lobe: b }; })();
export const SEAS = [KRAKEN.main, KRAKEN.lobe, blob(-0.12, 0.3, 0.2, 0.17, 0.4, 4603), blob(0.06, 0.04, 0.09, 0.07, 0, 4604), blob(-0.52, 0.1, 0.07, 0.05, 0.3, 4605), blob(0.55, 0.38, 0.06, 0.05, 0.1, 4606)];
const inPoly = (x: number, y: number, p: THREE.Vector2[]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].y > y) !== (p[j].y > y) && x < ((p[j].x - p[i].x) * (y - p[i].y)) / (p[j].y - p[i].y) + p[i].x) c = !c; return c; };
const inSea = (x: number, y: number) => SEAS.some((s) => inPoly(x, y, s));

// ---------------------------------------------------------------- TITAN (a globe, radius 1; north pole +y)
export type Titan = { root: THREE.Group; spin: THREE.Group; ball: THREE.Mesh; haze: THREE.Mesh; hazeMat: THREE.MeshStandardMaterial; rim: THREE.Mesh; setHaze: (k: number) => void };
const TITAN_TEX = dataTex(1024, 512, (d) => { const n = noise3(4610), W = 1024, H = 512, c = new THREE.Color(), a = lin("#6b4a2c"), b = lin("#a07a4c"), dune = lin("#3e2c1e"), sea = lin("#0f0b0a");
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const lon = (x / W) * TAU, lat = (y / H - 0.5) * Math.PI, cx = Math.cos(lat) * Math.cos(lon), cy = Math.sin(lat), cz = Math.cos(lat) * Math.sin(lon);
    const e = n(cx * 2.4 + 5, cy * 2.4 + 5, cz * 2.4 + 5, 4), m = n(cx * 7, cy * 7, cz * 7, 3); c.copy(a).lerp(b, sstep(0.35, 0.7, e));
    if (Math.abs(lat) < 0.5 && m > 0.5) c.lerp(dune, 0.6 * sstep(0.5, 0.62, m));
    const co = (Math.PI / 2 - lat) / (Math.PI / 6); if (co < 1) { const px = co * Math.cos(lon), py = co * Math.sin(lon); if (inSea(px, py)) c.copy(sea); }
    put(d, (y * W + x) * 4, c); } }, false);
TITAN_TEX.colorSpace = THREE.SRGBColorSpace;
export const buildTitan = (): Titan => {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  const ball = mesh(sphere(1, 96, 64), new THREE.MeshStandardMaterial({ map: TITAN_TEX, roughness: 0.85 })); spin.add(ball);
  const hazeMat = new THREE.MeshStandardMaterial({ color: "#d9892c", roughness: 1, transparent: true, opacity: 0.93, depthWrite: false, emissive: new THREE.Color("#5a2a08"), emissiveIntensity: 0.35 });
  const haze = mesh(sphere(1.045, 96, 64), hazeMat); root.add(haze);
  const rim = mesh(sphere(1.09, 64, 48), fresnelMat("#ffb45a", 1.1, 2.2)); root.add(rim);
  const blue = mesh(sphere(1.12, 64, 48), fresnelMat("#7fd0ff", 0.45, 4)); root.add(blue);
  const setHaze = (k: number) => { hazeMat.opacity = 0.93 * k; haze.visible = k > 0.01; };
  return { root, spin, ball, haze, hazeMat, rim, setHaze };
};

// ---------------------------------------------------------------- SATURN (radius 1, rings out to ~2.3)
export type Saturn = { root: THREE.Group; tilt: THREE.Group };
export const buildSaturn = (): Saturn => {
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); tilt.rotation.z = 0.47;
  const tex = dataTex(16, 256, (d) => { const n = noise3(4620), c = new THREE.Color(); for (let y = 0; y < 256; y++) { const v = y / 256;
    c.set("#e8cf9a").lerp(lin("#b8935e"), 0.5 + 0.5 * Math.sin(v * 40 + 3 * n(v * 9, 0.2, 0.4, 2))).lerp(lin("#f2e2bc"), sstep(0.45, 0.5, v) * (1 - sstep(0.5, 0.55, v)) * 0.5);
    for (let x = 0; x < 16; x++) put(d, (y * 16 + x) * 4, c); } }, false); tex.colorSpace = THREE.SRGBColorSpace;
  tilt.add(mesh(sphere(1, 96, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })));
  for (const [a, b, col, op] of [[1.24, 1.52, "#9b8466", 0.35], [1.53, 1.95, "#e6d3ac", 0.85], [2.0, 2.27, "#cdb98f", 0.7]] as [number, number, string, number][]) {
    const r = mesh(new THREE.RingGeometry(a, b, 160, 1), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; tilt.add(r); }
  return { root, tilt };
};

// ---------------------------------------------------------------- the SURFACE (world units: Mike ~1.1 tall)
export const LAKE_Y = -0.2;
const LAKE_C = new THREE.Vector2(0.5, -9);
const surfNoise = noise3(4630);
export const surfH = (x: number, z: number) => {
  const d = Math.hypot(x - LAKE_C.x, (z - LAKE_C.y) * 0.8), wob = 1.2 * Math.sin(Math.atan2(z - LAKE_C.y, x - LAKE_C.x) * 3 + 0.6);
  const basin = 1.1 * (1 - sstep(4.5 + wob, 7.5 + wob, d));
  return 0.55 * (surfNoise(x * 0.12 + 3, z * 0.12 + 3, 0.5, 4) - 0.5) + 0.18 * Math.sin(x * 0.4) * Math.cos(z * 0.33) - basin + sstep(18, 45, -z) * 3.5 * surfNoise(x * 0.04, z * 0.04, 1.5, 3);
};
export type Surface = { root: THREE.Group; ground: THREE.Mesh; lake: THREE.Mesh; boulders: THREE.InstancedMesh; hero: THREE.Mesh[]; puddles: THREE.Mesh[]; puddleAt: THREE.Vector3[] };
export const buildSurface = (): Surface => {
  const root = new THREE.Group(), r = rand(4631);
  const g = new THREE.PlaneGeometry(160, 160, 260, 260); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const A = lin("#6a4a2e"), B = lin("#8f6a42"), S = lin("#4a3626");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = surfH(x, z); p.setY(i, y); const k = surfNoise(x * 0.5, z * 0.5, 2.5, 3);
    c.copy(A).lerp(B, k).lerp(S, sstep(0.1, LAKE_Y - 0.1, y) * 0.0 + sstep(-0.05, -0.3, y) * 0.7); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const ground = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })); ground.receiveShadow = true; root.add(ground);
  const lake = mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: "#0a0705", roughness: 0.12, metalness: 0.0, clearcoat: 0.25, clearcoatRoughness: 0.05, envMapIntensity: 0.12, specularIntensity: 0.5 }));
  lake.position.set(LAKE_C.x, LAKE_Y, LAKE_C.y); root.add(lake);
  // water-ice boulders: rounded, pale, hard (they never melt)
  const NB = 90, boulders = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), glossy("#cfc2ac", 0.55), NB), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  { const bg = boulders.geometry as THREE.BufferGeometry, bp = bg.attributes.position as THREE.BufferAttribute, bn = noise3(4632); for (let i = 0; i < bp.count; i++) { const v = V(bp.getX(i), bp.getY(i), bp.getZ(i)), k = 1 + 0.22 * (bn(v.x * 1.5 + 2, v.y * 1.5 + 2, v.z * 1.5 + 2, 3) - 0.5); bp.setXYZ(i, v.x * k, v.y * k * 0.75, v.z * k); } bg.computeVertexNormals(); }
  let placed = 0;
  for (let t = 0; placed < NB && t < 2000; t++) { const x = (r() - 0.5) * 30, z = 4 - r() * 24, y = surfH(x, z); if (y < LAKE_Y + 0.12 || Math.hypot(x, z) < 1.8 || Math.hypot(x - 2.2, z + 0.6) < 1.2) continue;
    const s = 0.12 + Math.pow(r(), 2.2) * 0.7; e.set(r() * 0.5, r() * TAU, r() * 0.5); q.setFromEuler(e); m4.compose(V(x, y + s * 0.3, z), q, V(s, s, s)); boulders.setMatrixAt(placed++, m4);
    boulders.setColorAt(placed - 1, new THREE.Color(["#d6ccb8", "#c4b49a", "#e0d6c4", "#b7a68c"][placed % 4])); }
  boulders.count = placed; boulders.castShadow = true; boulders.receiveShadow = true; root.add(boulders);
  const hero = ([[2.15, -0.55, 0.5, "#dcd2be"], [2.85, -1.15, 0.32, "#c9b99f"], [1.65, -1.25, 0.22, "#e2d8c6"]] as [number, number, number, string][]).map(([x, z, s2, cc], i) => {
    const m = mesh(boulders.geometry, glossy(cc, 0.5)); m.position.set(x, surfH(x, z) + s2 * 0.35, z); m.scale.setScalar(s2); m.rotation.set(0.2 * i, 1.3 * i, 0.1); m.castShadow = true; m.receiveShadow = true; root.add(m); return m; });
  const puddleAt = [V(1.3, 0, 1.0), V(-1.5, 0, 0.6), V(0.4, 0, 2.0), V(-0.6, 0, 2.6), V(2.0, 0, 2.4)];
  const puddles = puddleAt.map((pp, i) => { pp.y = surfH(pp.x, pp.z) + 0.035; const m = mesh(new THREE.CircleGeometry(0.28 + 0.12 * (i % 3), 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: "#100b08", roughness: 0.05, clearcoat: 1, envMapIntensity: 1.6 }));
    m.position.copy(pp); m.scale.set(1.3, 1, 0.8); root.add(m); return m; });
  return { root, ground, lake, boulders, hero, puddles, puddleAt };
};

// ---------------------------------------------------------------- the SHELTER (a fictional transparent canopy; wheels when a rover)
export type Shelter = { root: THREE.Group; wheels: THREE.Group; dome: THREE.Mesh; scanner: THREE.Mesh; beam: THREE.Mesh };
export const buildShelter = (): Shelter => {
  const root = new THREE.Group(), teal = glossy("#18a99c", 0.25), yel = glossy("#ffc93a", 0.25), white = glossy("#eef4f2", 0.3), dark = glossy("#1c2433", 0.4);
  const base = mesh(cyl(1.0, 1.05, 0.16, 64), white); base.position.y = 0.08; root.add(base);
  const band = mesh(new THREE.TorusGeometry(1.02, 0.04, 12, 96), teal); band.rotation.x = Math.PI / 2; band.position.y = 0.16; root.add(band);
  const dome = mesh(new THREE.SphereGeometry(0.96, 64, 40, 0, TAU, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: "#eafcff", roughness: 0.05, transparent: true, opacity: 0.12, depthWrite: false, clearcoat: 1, side: THREE.DoubleSide }));
  dome.position.y = 0.16; root.add(dome);
  const rim = mesh(new THREE.SphereGeometry(0.965, 64, 40, 0, TAU, 0, Math.PI / 2), fresnelMat("#9ff0ff", 0.8, 3)); rim.position.y = 0.16; root.add(rim);
  const collar = mesh(new THREE.TorusGeometry(0.96, 0.035, 12, 96), yel); collar.rotation.x = Math.PI / 2; collar.position.y = 0.17; root.add(collar);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, l = mesh(sphere(0.03, 12, 8), emissiveGlow(i % 2 ? "#7fe7ff" : "#ffd36a", 1.4)); l.position.set(Math.cos(a) * 1.035, 0.1, Math.sin(a) * 1.035); root.add(l); }
  const wheels = new THREE.Group(); root.add(wheels);
  for (const [x, z] of [[0.7, 0.75], [-0.7, 0.75], [0.7, -0.75], [-0.7, -0.75]] as [number, number][]) { const w = mesh(cyl(0.2, 0.2, 0.16, 28), dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.0, z); wheels.add(w);
    const hub = mesh(cyl(0.08, 0.08, 0.17, 16), yel); hub.rotation.x = Math.PI / 2; hub.position.copy(w.position); wheels.add(hub); }
  const scanner = mesh(sphere(0.07, 16, 12), emissiveGlow("#7fe7ff", 1.5)); scanner.position.set(0.98, 0.3, 0); root.add(scanner);
  const bg = new THREE.ConeGeometry(0.9, 3.0, 40, 1, true); bg.translate(0, -1.5, 0); bg.rotateZ(Math.PI / 2);
  const beam = mesh(bg, new THREE.MeshBasicMaterial({ color: "#7fe7ff", transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  beam.position.copy(scanner.position); root.add(beam);
  shadowAll(root);
  return { root, wheels, dome, scanner, beam };
};

// ---------------------------------------------------------------- the CYCLE diorama (conceptual)
export type Cycle = { root: THREE.Group; clouds: THREE.Group; set: (f: number, vap: number, cloud: number, rain: number, flow: number) => void };
export const buildCycle = (dot: THREE.Texture): Cycle => {
  const root = new THREE.Group(), r = rand(4640);
  // a slab of ground: a crust of water ice under brown ground, cut open at the front
  const slab = mesh(rbox(4.4, 0.6, 1.6, 0.06), matte("#6a4a2e")); slab.position.y = -0.3; root.add(slab);
  const crust = mesh(rbox(4.42, 0.22, 1.62, 0.05), matte("#cfc2ac", 0.6)); crust.position.y = -0.52; root.add(crust);
  const lake = mesh(rbox(1.7, 0.04, 1.3, 0.02), new THREE.MeshPhysicalMaterial({ color: "#0d0907", roughness: 0.05, clearcoat: 1, envMapIntensity: 1.5 })); lake.position.set(-1.15, 0.01, 0); root.add(lake);
  for (let i = 0; i < 10; i++) { const b = mesh(new THREE.IcosahedronGeometry(0.06 + r() * 0.1, 1), glossy("#d6ccb8", 0.55)); b.position.set(0.3 + r() * 1.9, 0.04, (r() - 0.5) * 1.2); b.scale.y = 0.7; root.add(b); }
  const clouds = new THREE.Group(); clouds.position.set(0.6, 2.35, 0); root.add(clouds);
  const cm = new THREE.MeshStandardMaterial({ color: "#e9c79a", roughness: 1, transparent: true, opacity: 0.9, depthWrite: false, emissive: new THREE.Color("#5a3010"), emissiveIntensity: 0.3 });
  for (let i = 0; i < 14; i++) { const p = mesh(sphere(0.22 + r() * 0.2, 24, 16), cm); p.position.set((r() - 0.3) * 2.0, (r() - 0.5) * 0.25, (r() - 0.5) * 0.6); p.scale.y = 0.65; clouds.add(p); }
  const NV = 160, vp = new Float32Array(NV * 3), vs = Array.from({ length: NV }, () => [r(), r(), r()]);
  const vg = new THREE.BufferGeometry(); vg.setAttribute("position", new THREE.BufferAttribute(vp, 3));
  const vap = new THREE.Points(vg, new THREE.PointsMaterial({ size: 0.09, map: dot, color: "#fff1d8", transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); root.add(vap); vap.frustumCulled = false;
  const NR = 140, rain = new THREE.InstancedMesh(cyl(0.008, 0.008, 0.16, 6), new THREE.MeshBasicMaterial({ color: "#e8f6ff", transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false, fog: false }), NR); root.add(rain); rain.frustumCulled = false;
  const rs = Array.from({ length: NR }, () => [r(), r(), r()]);
  // a subtle flow loop: lake -> up -> across to the cloud -> down as rain over the plain
  const loop = new THREE.CatmullRomCurve3([V(-1.15, 0.1, 0.75), V(-1.2, 1.2, 0.75), V(-0.5, 2.1, 0.75), V(0.9, 2.1, 0.75), V(1.5, 1.1, 0.75), V(1.4, 0.15, 0.75), V(0.2, 0.08, 0.75), V(-1.15, 0.1, 0.75)], true);
  const ND = 26, dots = Array.from({ length: ND }, () => { const m = mesh(sphere(0.035, 10, 8), glowLine("#7fe7ff", 1.6)); root.add(m); return m; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const set = (f: number, kv: number, kc: number, kr: number, kf: number) => {
    vs.forEach(([a, b, c], i) => { const t = ((b + f * 0.006) % 1); vp.set([-1.9 + a * 1.5, 0.05 + t * 1.9, (c - 0.5) * 1.1], i * 3); });
    (vg.attributes.position as THREE.BufferAttribute).needsUpdate = true; (vap.material as THREE.PointsMaterial).opacity = 0.55 * kv; vap.visible = kv > 0.01;
    cm.opacity = 0.92 * kc; clouds.visible = kc > 0.01; clouds.scale.setScalar(0.6 + 0.4 * kc); clouds.children.forEach((p, i) => (p.position.y = 0.04 * Math.sin(f / 30 + i)));
    rs.forEach(([a, b, c], i) => { const t = ((b + f * 0.012) % 1); m4.compose(V(0.6 + a * 1.6, 2.05 - t * 2.0, (c - 0.5) * 1.0), q, V(1, kr > 0.01 ? 1 : 1e-3, 1)); rain.setMatrixAt(i, m4); });
    rain.instanceMatrix.needsUpdate = true; (rain.material as THREE.MeshBasicMaterial).opacity = 0.75 * kr; rain.visible = kr > 0.01;
    dots.forEach((d, i) => { const u = (i / ND + f * 0.004) % 1; d.position.copy(loop.getPointAt(u)); (d.material as THREE.MeshBasicMaterial).opacity = kf * (0.5 + 0.5 * Math.sin(u * TAU * 6)); d.visible = kf > 0.01; });
  };
  set(0, 0, 0, 0, 0); shadowAll(root);
  return { root, clouds, set };
};

// ---------------------------------------------------------------- the RIVERS (aerial; a simplified example)
type Seg = { a: THREE.Vector2; b: THREE.Vector2; w: number };
const riverSegs = (() => { const r = rand(4650), out: Seg[] = [];
  const grow = (p: THREE.Vector2, ang: number, w: number, depth: number) => { let q = p.clone(), a = ang; const n = 6 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.7; const nq = q.clone().add(new THREE.Vector2(Math.cos(a), Math.sin(a)).multiplyScalar(0.022 + r() * 0.012)); out.push({ a: q, b: nq, w }); q = nq;
      if (depth < 3 && r() < 0.28) grow(q.clone(), a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), w * 0.62, depth + 1); }
    if (depth < 2) { grow(q.clone(), a - 0.5, w * 0.7, depth + 1); grow(q.clone(), a + 0.5, w * 0.7, depth + 1); } };
  for (const [x, y, a] of [[0.4, 0.62, -1.9], [0.55, 0.6, -1.4], [0.68, 0.66, -0.8], [0.3, 0.72, -2.5]] as [number, number, number][]) grow(new THREE.Vector2(x, y), a, 0.008, 0);
  return out; })();
const LAKE_UV = new THREE.Vector2(0.5, 0.78);
const lakeAt = (u: number, v: number) => { const d = Math.hypot(u - LAKE_UV.x, (v - LAKE_UV.y) * 1.3), a = Math.atan2(v - LAKE_UV.y, u - LAKE_UV.x); return d < 0.19 + 0.03 * Math.sin(a * 4 + 1) + 0.015 * Math.sin(a * 9); };
const RIVER_TEX = dataTex(1024, 1024, (d) => { const n = noise3(4651), W = 1024, c = new THREE.Color(), A = lin("#b48452"), B = lin("#d8aa72"), D = lin("#8a6040"), L = lin("#22160e"), Rv = lin("#3a2414");
  const mask = new Float32Array(W * W);
  for (const s of riverSegs) { const ax = s.a.x * W, ay = s.a.y * W, bx = s.b.x * W, by = s.b.y * W, rw = s.w * W, x0 = Math.floor(Math.min(ax, bx) - rw - 2), x1 = Math.ceil(Math.max(ax, bx) + rw + 2), y0 = Math.floor(Math.min(ay, by) - rw - 2), y1 = Math.ceil(Math.max(ay, by) + rw + 2);
    for (let y = Math.max(0, y0); y <= Math.min(W - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), dd = Math.hypot(x - ax - t * dx, y - ay - t * dy);
      mask[y * W + x] = Math.max(mask[y * W + x], 1 - sstep(rw * 0.6, rw, dd)); } }
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const u = x / W, v = y / W, k = n(u * 9, v * 9, 0.4, 4), k2 = n(u * 40, v * 40, 1.1, 2);
    c.copy(A).lerp(B, sstep(0.3, 0.75, k)).lerp(D, 0.35 * sstep(0.55, 0.8, k2)); if (lakeAt(u, v)) c.copy(L); else c.lerp(Rv, mask[y * W + x]); put(d, (y * W + x) * 4, c); } }, false);
RIVER_TEX.colorSpace = THREE.SRGBColorSpace; RIVER_TEX.wrapS = RIVER_TEX.wrapT = THREE.ClampToEdgeWrapping;
export type Rivers = { root: THREE.Group; set: (f: number, k: number) => void; SIZE: number };
export const buildRivers = (): Rivers => {
  const root = new THREE.Group(), SIZE = 30;
  const g = new THREE.PlaneGeometry(SIZE, SIZE, 200, 200); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute, n = noise3(4652);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = x / SIZE + 0.5, v = z / SIZE + 0.5; p.setY(i, 0.5 * (n(u * 6, v * 6, 0.2, 3) - 0.5) * (lakeAt(u, v) ? 0.2 : 1)); }
  g.computeVertexNormals();
  root.add(mesh(g, new THREE.MeshStandardMaterial({ map: RIVER_TEX, roughness: 0.9 })));
  const lake = mesh(new THREE.CircleGeometry(SIZE * 0.165, 64).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: "#0d0907", roughness: 0.05, clearcoat: 1, envMapIntensity: 1.5 }));
  lake.position.set((LAKE_UV.x - 0.5) * SIZE, 0.08, (LAKE_UV.y - 0.5) * SIZE); lake.scale.set(1, 1, 0.78); root.add(lake);
  // flow dots drift down the channels toward the lake (each segment runs from the lake outward: flow is b -> a)
  const big = riverSegs.filter((s) => s.w > 0.006), r = rand(4653), NF = 120, ix = Array.from({ length: NF }, () => [Math.floor(r() * big.length), r()]);
  const fg = new THREE.InstancedMesh(sphere(0.06, 8, 6), glowLine("#ffd9a0", 1.4), NF); root.add(fg); fg.frustumCulled = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const set = (f: number, k: number) => { ix.forEach(([si, ph], i) => { const s = big[si], t = 1 - ((ph + f * 0.03) % 1), x = (s.a.x + (s.b.x - s.a.x) * t - 0.5) * SIZE, z = (s.a.y + (s.b.y - s.a.y) * t - 0.5) * SIZE;
    m4.compose(V(x, 0.12, z), q, V(k, k, k).addScalar(1e-3)); fg.setMatrixAt(i, m4); }); fg.instanceMatrix.needsUpdate = true; fg.visible = k > 0.01; };
  set(0, 0);
  return { root, set, SIZE };
};

// ---------------------------------------------------------------- the POLAR MAP (stylized; radius 1.6, top-down: map x -> world x, map y -> world -z)
export type PolarMap = { root: THREE.Group; krakenEdge: THREE.Mesh; scale: THREE.Group; seas: THREE.Mesh[]; R: number; toWorld: (p: THREE.Vector2) => THREE.Vector3 };
export const buildPolarMap = (): PolarMap => {
  const root = new THREE.Group(), R = 1.6, n = noise3(4660);
  const tex = dataTex(512, 512, (d) => { const c = new THREE.Color(); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const u = x / 512, v = y / 512, k = n(u * 8, v * 8, 0.3, 4);
    c.set("#b48b5a").lerp(lin("#d6b383"), k).lerp(lin("#8a6844"), 0.3 * sstep(0.6, 0.8, n(u * 30, v * 30, 0.9, 2))); put(d, (y * 512 + x) * 4, c); } }, false); tex.colorSpace = THREE.SRGBColorSpace;
  const disc = mesh(cyl(R, R, 0.08, 128), [new THREE.MeshStandardMaterial({ color: "#5a3e24", roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), new THREE.MeshStandardMaterial({ color: "#5a3e24" })]);
  disc.position.y = -0.04; root.add(disc);
  const rimM = mesh(new THREE.TorusGeometry(R, 0.03, 12, 160), glossy("#ffc93a", 0.3)); rimM.rotation.x = Math.PI / 2; root.add(rimM);
  for (const rr of [R / 3, (2 * R) / 3]) { const g = mesh(new THREE.RingGeometry(rr - 0.006, rr + 0.006, 128), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.25, depthWrite: false })); g.rotation.x = -Math.PI / 2; g.position.y = 0.004; root.add(g); }
  const toWorld = (p: THREE.Vector2) => V(p.x * R, 0.03, -p.y * R);
  const seaM = new THREE.MeshPhysicalMaterial({ color: "#16100c", roughness: 0.1, clearcoat: 1 });
  const seas = SEAS.map((s) => { const sh = new THREE.Shape(s.map((p) => new THREE.Vector2(p.x * R, p.y * R))); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = mesh(g, seaM); m.position.y = 0.0; root.add(m); return m; });
  // the Kraken edge: a glowing tube along its outline (the main body and its southern lobe)
  const edgePts = KRAKEN.main.map((p) => toWorld(p).setY(0.04));
  const krakenEdge = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edgePts, true), 200, 0.016, 8, true), glowLine("#7fe7ff", 1.8)); root.add(krakenEdge);
  // a scale line across Kraken's long axis (~1,200 km)
  const scale = new THREE.Group(); root.add(scale);
  { const ax = 0.75, c = new THREE.Vector2(0.28, -0.32), d = new THREE.Vector2(Math.cos(ax), Math.sin(ax)).multiplyScalar(0.53), A = toWorld(c.clone().sub(d)).setY(0.08), B = toWorld(c.clone().add(d)).setY(0.08);
    const L = A.distanceTo(B), bar = mesh(cyl(0.012, 0.012, L, 8), glowLine("#ffffff", 1.4)); bar.position.copy(A).add(B).multiplyScalar(0.5); bar.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); scale.add(bar);
    for (const P of [A, B]) { const t = mesh(sphere(0.03, 12, 8), glowLine("#ffffff", 1.6)); t.position.copy(P); scale.add(t); } }
  shadowAll(root);
  return { root, krakenEdge, scale, seas, R, toWorld };
};

// ---------------------------------------------------------------- the SPACECRAFT (original, illustrative) and the RADAR map
export type Craft = { root: THREE.Group; dish: THREE.Group; beam: THREE.Mesh };
export const buildCraft = (): Craft => {
  const root = new THREE.Group(), foil = new THREE.MeshPhysicalMaterial({ color: "#d9a640", roughness: 0.35, metalness: 0.8, clearcoat: 0.6 }), white = glossy("#eef0f2", 0.3), grey = new THREE.MeshStandardMaterial({ color: "#7d848e", roughness: 0.4, metalness: 0.6 });
  const body = mesh(cyl(0.22, 0.22, 0.9, 10), foil); root.add(body);
  const top = mesh(cyl(0.3, 0.3, 0.14, 10), grey); top.position.y = 0.5; root.add(top);
  const dish = new THREE.Group(); dish.position.y = 0.6; root.add(dish);
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 24; i++) { const x = (i / 24) * 0.75; prof.push(new THREE.Vector2(x, 0.32 * (x / 0.75) ** 2)); }
  const dg = new THREE.LatheGeometry(prof, 64); dish.add(mesh(dg, new THREE.MeshPhysicalMaterial({ color: "#f3f4f2", roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })));
  const feed = mesh(cyl(0.02, 0.02, 0.45, 8), grey); feed.position.y = 0.24; dish.add(feed); const fh = mesh(sphere(0.05, 12, 8), white); fh.position.y = 0.46; dish.add(fh);
  const boom = mesh(cyl(0.012, 0.012, 1.6, 6), grey); boom.rotation.z = Math.PI / 2; boom.position.set(-0.9, 0.0, 0); root.add(boom);
  for (const s of [-1, 1]) { const rtg = mesh(cyl(0.06, 0.06, 0.5, 12), new THREE.MeshStandardMaterial({ color: "#3a3f48", roughness: 0.5, metalness: 0.5 })); rtg.rotation.x = Math.PI / 2 + s * 0.6; rtg.position.set(0, -0.32, s * 0.3); root.add(rtg); }
  const nozzle = mesh(cyl(0.06, 0.13, 0.2, 16), grey); nozzle.position.y = -0.55; root.add(nozzle);
  const bg = new THREE.ConeGeometry(0.9, 4, 48, 1, true); bg.translate(0, -2, 0);
  const beam = mesh(bg, new THREE.MeshBasicMaterial({ color: "#9fe8ff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  root.add(beam);
  shadowAll(root);
  return { root, dish, beam };
};
const RADAR_TEX = dataTex(512, 512, (d) => { const n = noise3(4670), c = new THREE.Color();
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const u = x / 512 * 2 - 1, v = 1 - y / 512 * 2, k = n(u * 6 + 3, v * 6 + 3, 0.2, 4), sp = n(u * 90, v * 90, 0.7, 1);
    let g = 0.45 + 0.35 * k + 0.18 * (sp - 0.5); if (inSea(u * 1.05, v * 1.05)) g = 0.06 + 0.04 * sp; c.setRGB(g * 0.9, g * 0.95, g); put(d, (y * 512 + x) * 4, c); } }, false);
RADAR_TEX.colorSpace = THREE.SRGBColorSpace; RADAR_TEX.wrapS = RADAR_TEX.wrapT = THREE.ClampToEdgeWrapping;
export type Radar = { root: THREE.Group; mat: THREE.MeshBasicMaterial; reveal: (k: number) => void };
export const buildRadar = (): Radar => {
  const root = new THREE.Group();
  const frame = mesh(rbox(2.1, 2.1, 0.06, 0.05), glossy("#1a2230", 0.35)); frame.position.z = -0.05; root.add(frame);
  const edge = mesh(rbox(2.14, 2.14, 0.02, 0.05), emissiveGlow("#7fe7ff", 0.8)); edge.position.z = -0.08; root.add(edge);
  const mat = new THREE.MeshBasicMaterial({ map: RADAR_TEX, toneMapped: false, transparent: true, opacity: 1 });
  const plane = mesh(new THREE.PlaneGeometry(2, 2), mat); root.add(plane);
  const wipe = mesh(new THREE.PlaneGeometry(2, 0.03), new THREE.MeshBasicMaterial({ color: "#bff4ff", toneMapped: false, transparent: true, opacity: 0.9 })); wipe.position.z = 0.005; root.add(wipe);
  const reveal = (k: number) => { const kk = Math.max(1e-3, k); plane.scale.y = kk; plane.position.y = 1 - kk; wipe.position.y = 1 - 2 * kk; wipe.visible = k > 0.01 && k < 0.99; };
  reveal(1);
  return { root, mat, reveal };
};

// ---------------------------------------------------------------- the WORLD
export type Props = { sparkles: THREE.Group; stars: THREE.Points; rain: THREE.InstancedMesh; ripples: THREE.Mesh[]; haze: THREE.Points; drop: THREE.Mesh;
  setRain: (f: number, c: THREE.Vector3, k: number, spread?: number) => void };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; titan: Titan; titan2: Titan; saturn: Saturn; earth: Earth; surface: Surface; shelter: Shelter; pod: Pod; cycle: Cycle; rivers: Rivers; map: PolarMap; craft: Craft; radar: Radar;
  envSurface: THREE.Texture; envSpace: THREE.Texture; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#b8742e"), 8, 70); scene.fog = fog;
  // two environment maps: an amber hazy sky for the surface (the lake reflects it) and a dim space one
  const envFrom = (top: string, mid: string, low: string, k: number) => { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; c.set(y > 0.2 ? top : y > -0.05 ? mid : low).lerp(new THREE.Color(mid), y > 0.2 ? 1 - sstep(0.2, 0.8, y) : 0).multiplyScalar(k); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t; };
  const envSurface = envFrom("#8a4c16", "#f0a548", "#3a2410", 1.2), envSpace = envFrom("#1a2440", "#3a4a70", "#101420", 1.0);
  scene.environment = envSurface; scene.environmentIntensity = 0.7;
  const key = new THREE.DirectionalLight("#ffc98a", 2.0); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 8, mapSize: 2048, far: 70 });
  const rimA = new THREE.DirectionalLight("#7fe7ff", 1.6); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffb06a", 1.0); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#ffd0a0", "#4a2a14", 0.8); scene.add(fill);
  const r = rand(4680), dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const titan = buildTitan(), titan2 = buildTitan(), saturn = buildSaturn(), earth = buildEarth();
  scene.add(titan.root, titan2.root, saturn.root, earth.root);
  const surface = buildSurface(), shelter = buildShelter(), pod = buildPod(dot), cycle = buildCycle(dot), rivers = buildRivers(), map = buildPolarMap(), craft = buildCraft(), radar = buildRadar();
  pod.flames.forEach((fl) => (fl.visible = false));
  scene.add(surface.root, shelter.root, pod.root, cycle.root, rivers.root, map.root, craft.root, radar.root);
  const NT = 1600, tp = new Float32Array(NT * 3), tc = new Float32Array(NT * 3), sc = new THREE.Color();
  for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 300 + r() * 40; tp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d], i * 3);
    sc.set(["#ffffff", "#cfe0ff", "#ffe8c8", "#d8d0ff"][i % 4]).multiplyScalar(0.5 + 0.5 * r()); tc.set([sc.r, sc.g, sc.b], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(tp, 3)); sg.setAttribute("color", new THREE.BufferAttribute(tc, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, map: dot, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  // falling drops: clear, slow, elongated
  const NR = 520, rain = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.008, 0.07, 4, 8), new THREE.MeshPhysicalMaterial({ color: "#eaf8ff", roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1, depthWrite: false, envMapIntensity: 1.5, fog: false }), NR);
  scene.add(rain); rain.frustumCulled = false;
  const rs = Array.from({ length: NR }, () => [r(), r(), r(), r()]), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const setRain = (f: number, c: THREE.Vector3, k: number, spread = 1) => { rain.visible = k > 0.01; (rain.material as THREE.MeshPhysicalMaterial).opacity = 0.5 * k;
    rs.forEach(([a, b, d, e], i) => { const H = 5, y = ((b * H - f * (0.03 + 0.012 * e)) % H + H) % H; m4.compose(V(c.x + (a - 0.5) * 10 * spread, c.y + y - 0.6, c.z + (d - 0.5) * 8 * spread), q, V(1, 1, 1).multiplyScalar(i < NR * k ? 1 : 1e-3)); rain.setMatrixAt(i, m4); });
    rain.instanceMatrix.needsUpdate = true; };
  const ripples = Array.from({ length: 14 }, () => { const m = mesh(new THREE.TorusGeometry(1, 0.012, 6, 48), new THREE.MeshBasicMaterial({ color: "#ffe2b0", transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.rotation.x = Math.PI / 2; scene.add(m); return m; });
  const NH = 700, hp = new Float32Array(NH * 3); for (let i = 0; i < NH; i++) hp.set([(r() - 0.5) * 30, r() * 6, -r() * 30 + 6], i * 3);
  const hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.BufferAttribute(hp, 3));
  const haze = new THREE.Points(hg, new THREE.PointsMaterial({ size: 0.05, map: dot, color: "#ffd9a0", transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(haze);
  const drop = mesh(sphere(0.06, 32, 24), new THREE.MeshPhysicalMaterial({ color: "#f8fdff", roughness: 0.02, transmission: 0.6, thickness: 0.05, transparent: true, opacity: 0.85, clearcoat: 1, envMapIntensity: 2 }));
  drop.scale.set(1, 1.35, 1); scene.add(drop);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  void haloCard; void rbox;
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, titan, titan2, saturn, earth, surface, shelter, pod, cycle, rivers, map, craft, radar, envSurface, envSpace, props: { sparkles, stars, rain, ripples, haze, drop, setRain } };
};

export type Name = "mike" | "titan" | "titan2" | "saturn" | "earth" | "surface" | "shelter" | "pod" | "cycle" | "rivers" | "map" | "craft" | "radar" | "stars" | "rain" | "haze" | "sparkles" | "drop";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, titan: w.titan.root, titan2: w.titan2.root, saturn: w.saturn.root, earth: w.earth.root, surface: w.surface.root, shelter: w.shelter.root, pod: w.pod.root,
    cycle: w.cycle.root, rivers: w.rivers.root, map: w.map.root, craft: w.craft.root, radar: w.radar.root, stars: P.stars, rain: P.rain, haze: P.haze, sparkles: P.sparkles, drop: P.drop };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const m of P.ripples) m.visible = on.has("rain");
};
