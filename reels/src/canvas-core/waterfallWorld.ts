// THE UNDERWATER WATERFALL FILM'S WORLD. Characters and props of "The World's Largest Waterfall Is Underwater!",
// built once (memo) and posed from the frame alone by the shots in waterfall.ts.
//
//   Sub        Mike's round yellow exploration submarine: a glossy yellow body opened at the front into a glass
//              dome (Mike sits inside), teal bands, orange fins, a shrouded three-blade propeller, two headlamps
//              with soft light beams, portholes and a little conning tower.
//   Cliff      the opening diorama: a grassy island, a rocky cliff, a river and a small roaring waterfall into a
//              foaming pool; a magical ocean portal.
//   Globe      the Earth coloured from Natural Earth coastlines (geoData.ts) with raised land (Greenland's ice
//              dome highest); a pulsing ring on the Denmark Strait, the overflow's path south along Greenland,
//              and the looping global circulation as flowing ribbons (deep leg cyan, surface leg warm).
//   Seabed     a broad ridge with a saddle (the strait's sill) between two raised banks, then a long slope down
//              into a deep basin; the dense current as a broad river of glowing tracer dots hugging the floor.
//   Section    a transparent cross-section tank: the sill, the slope and the basin; warm water (amber tracers)
//              above, the cold dense layer (cyan tracers) sliding beneath it; a measuring bracket.
//   Compare    a green tepui with a thin waterfall (Angel Falls), a gold bar, three gold copies stacked and a tall
//              glass column of the underwater descent, all to one scale.
//   Gate       an imaginary glowing measuring frame across the current.
//   Sea        an ocean surface with rolling waves for the sunset.
// ALL OF IT IS A STYLISED ILLUSTRATION: tracer colours, the cross-section and every height are illustrative and
// not to scale (the comparison bars are to one scale with each other). Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { haloCard } from "./glowWorld";
import { buildPlatform } from "./gpsWorld";
import { LAND } from "./geoData";

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.7) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.2) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.08 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false });
const add = (color: THREE.ColorRepresentation, opacity = 0.3, map?: THREE.Texture) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color), map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false });
const tint = (color: THREE.ColorRepresentation, opacity = 0.2) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const shadowAll = (o: THREE.Object3D, on = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = on; (c as THREE.Mesh).receiveShadow = on; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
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

// ---------------------------------------------------------------- shared textures
/** soft vertical streaks for flowing water: scroll its offset.y to make it run */
const STREAKS = dataTex(64, 256, (d) => { const r = rand(31), cols = Array.from({ length: 64 }, () => [r() * 6.28, 0.4 + r() * 0.6, 2 + Math.floor(r() * 4)]);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const [ph, a, k] = cols[x], v = Math.max(0, Math.sin((y / 256) * TAU * k + ph)) ** 3 * a, w = Math.round(255 * Math.min(1, 0.35 + 0.65 * v)); d.set([w, w, w, 255], (y * 64 + x) * 4); } }, false);
/** soft dashes along u, for ribbons and flow lines */
const DASH = dataTex(128, 8, (d) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 128; x++) { const u = x / 128, v = Math.max(0, Math.sin(u * TAU)) ** 1.5, w = Math.round(255 * (0.25 + 0.75 * v)); d.set([w, w, w, 255], (y * 128 + x) * 4); } }, false);
/** a beam's falloff along v (bright at v = 1, the lamp) */
const BEAM = dataTex(8, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 8; x++) { const v = y / 127, w = Math.round(255 * Math.pow(v, 2.2)); d.set([w, w, w, 255], (y * 8 + x) * 4); } }, false);
/** a round soft dot */
const DOT = dataTex(64, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const r = Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32, a = Math.round(255 * Math.max(0, 1 - r) ** 1.6); d.set([255, 255, 255, a], (y * 64 + x) * 4); } }, false);
/** a faint measuring grid */
const GRID = dataTex(128, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const l = x % 32 < 2 || y % 32 < 2 ? 1 : 0, w = Math.round(255 * (0.12 + 0.88 * l)); d.set([w, w, w, 255], (y * 128 + x) * 4); } }, false);
export const TEX = { STREAKS, DASH, BEAM, DOT, GRID };

// ---------------------------------------------------------------- SUBMARINE
export type Sub = { root: THREE.Group; seat: THREE.Object3D; prop: THREE.Group; beams: THREE.Mesh[]; lamps: THREE.Mesh[]; beamMat: THREE.MeshBasicMaterial; tail: THREE.Object3D };
const buildSub = (): Sub => {
  const root = new THREE.Group(), yellow = glossy("#ffc81e", 0.28), teal = glossy("#17b8ab", 0.25), orange = glossy("#ff8a5c", 0.3), navy = satin("#1b2350", 0.6);
  // the body: a ball opened at the front (+z) into the dome
  const OPEN = 0.95;
  const body = mesh(new THREE.SphereGeometry(1, 72, 48, 0, TAU, OPEN, Math.PI - OPEN), yellow); body.rotation.x = Math.PI / 2; body.scale.set(1, 1.08, 1); root.add(body);
  const inner = mesh(new THREE.SphereGeometry(0.97, 48, 32, 0, TAU, OPEN, Math.PI - OPEN), new THREE.MeshStandardMaterial({ color: "#243066", roughness: 0.8, side: THREE.BackSide })); inner.rotation.x = Math.PI / 2; inner.scale.copy(body.scale); root.add(inner);
  const rz = Math.cos(OPEN) * 1.08, rr = Math.sin(OPEN);
  const collar = mesh(new THREE.TorusGeometry(rr, 0.07, 20, 96), teal); collar.position.z = rz; root.add(collar);
  const dome = mesh(new THREE.SphereGeometry(rr, 64, 32, 0, TAU, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: "#d6faff", roughness: 0.04, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide }));
  dome.rotation.x = Math.PI / 2; dome.position.z = rz; dome.scale.set(1, 0.7, 1); root.add(dome);
  // bands, portholes, tower
  for (const z of [-0.35, 0.1]) { const band = mesh(new THREE.TorusGeometry(1, 0.045, 12, 96), teal); band.position.z = z; const k = Math.sqrt(1 - (z / 1.08) ** 2) * 1.005; band.scale.set(k, k, 1); root.add(band); }
  for (const sx of [-1, 1]) for (const z of [-0.45, 0.0]) { const a = Math.asin(z / 1.08), x = sx * Math.cos(a) * 0.99, p = new THREE.Group(); p.position.set(x, 0.12, z); p.lookAt(v3(x * 3, 0.12, z * 1.5));
    const rim = mesh(new THREE.TorusGeometry(0.13, 0.03, 12, 40), teal); p.add(rim); const gl = mesh(new THREE.CircleGeometry(0.12, 32), glossy("#2a5aa8", 0.1)); gl.position.z = -0.005; p.add(gl); root.add(p); }
  const tower = mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.36, 40), yellow); tower.position.set(0, 1.0, -0.18); root.add(tower);
  const cap = mesh(new THREE.SphereGeometry(0.26, 32, 16, 0, TAU, 0, Math.PI / 2), teal); cap.position.set(0, 1.18, -0.18); root.add(cap);
  const peri = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 12), metal("#b9c3d8")); peri.position.set(0.1, 1.37, -0.2); root.add(peri);
  const periTop = mesh(new RoundedBoxGeometry(0.08, 0.08, 0.18, 2, 0.02), metal("#b9c3d8")); periTop.position.set(0.1, 1.57, -0.14); root.add(periTop);
  // fins and propeller at the back (-z)
  for (const [x, y, rx, rzz] of [[0, 1.0, 0, 0], [0, -1.0, 0, 0], [1.0, 0, 0, Math.PI / 2], [-1.0, 0, 0, Math.PI / 2]]) { const fin = mesh(new RoundedBoxGeometry(0.08, 0.5, 0.5, 3, 0.03), orange); fin.position.set(x, y, -0.72); fin.rotation.set(rx, 0, rzz); root.add(fin); }
  const shroud = mesh(new THREE.TorusGeometry(0.38, 0.05, 12, 64), teal); shroud.position.z = -1.22; const shaft = mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.3, 16), metal("#c9d1e3")); shaft.rotation.x = Math.PI / 2; shaft.position.z = -1.1; root.add(shaft); root.add(shroud);
  const prop = new THREE.Group(); prop.position.z = -1.22; root.add(prop);
  const hub = mesh(sphere(0.09, 24, 16), metal("#c9d1e3")); prop.add(hub);
  for (let i = 0; i < 3; i++) { const b = mesh(new RoundedBoxGeometry(0.1, 0.32, 0.03, 2, 0.012), orange); b.position.set(0, 0.17, 0); const piv = new THREE.Group(); piv.rotation.z = (i * TAU) / 3; b.rotation.y = 0.5; piv.add(b); prop.add(piv); }
  const tail = new THREE.Object3D(); tail.position.z = -1.4; root.add(tail);
  // headlamps and their beams (pointing +z)
  const beamMat = add("#fff2c8", 0.22, BEAM); beamMat.fog = false;
  const lamps: THREE.Mesh[] = [], beams: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) { const at = v3(sx * 0.62, -0.6, 0.56); const housing = mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 24), teal); housing.rotation.x = Math.PI / 2; housing.position.copy(at); root.add(housing);
    const lamp = mesh(new THREE.CircleGeometry(0.095, 24), glow("#fff2c8", 2.2)); lamp.position.copy(at).add(v3(0, 0, 0.062)); root.add(lamp); lamps.push(lamp);
    const lh = haloCard("#fff2c8", 0.6, 0.5); lh.position.copy(lamp.position); root.add(lh);
    const g = new THREE.ConeGeometry(1.2, 5, 40, 1, true); g.translate(0, -2.5, 0); g.rotateX(-Math.PI / 2); const beam = mesh(g, beamMat); beam.position.copy(at).add(v3(0, 0, 0.05)); beam.rotation.y = sx * 0.08; beam.renderOrder = 4; root.add(beam); beams.push(beam); }
  const seat = new THREE.Object3D(); seat.position.set(0, -0.74, 0.22); root.add(seat);
  shadowAll(root); dome.castShadow = false; beams.forEach((b) => { b.castShadow = false; b.receiveShadow = false; });
  return { root, seat, prop, beams, lamps, beamMat, tail };
};

// ---------------------------------------------------------------- CLIFF DIORAMA and PORTAL
export type Cliff = { root: THREE.Group; fall: THREE.Mesh; river: THREE.Mesh; pool: THREE.Mesh; foam: THREE.Mesh[]; spray: THREE.Mesh; streak: THREE.Texture[] };
const buildCliff = (): Cliff => {
  const root = new THREE.Group(), r = rand(12), fbm = noise3(12);
  const rock = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  // island
  const isl = new THREE.CylinderGeometry(3.2, 2.6, 0.6, 72, 3), ip = isl.attributes.position, ic = new Float32Array(ip.count * 3), c = new THREE.Color();
  for (let i = 0; i < ip.count; i++) { const x = ip.getX(i), y = ip.getY(i), z = ip.getZ(i), a = Math.atan2(z, x), k = 1 + 0.06 * Math.sin(a * 5) + 0.04 * Math.sin(a * 11); ip.setXYZ(i, x * k, y, z * k); c.set(y > 0.29 ? "#5cc24e" : "#8a6a9a").offsetHSL(0, 0, (fbm(x, y * 3, z) - 0.5) * 0.12); ic.set([c.r, c.g, c.b], i * 3); }
  isl.setAttribute("color", new THREE.BufferAttribute(ic, 3)); isl.computeVertexNormals(); const island = mesh(isl, rock); island.position.y = -0.3; root.add(island);
  // the cliff: a lumpy block, grass on top
  const cg = new RoundedBoxGeometry(2.6, 1.9, 1.8, 6, 0.25), cp = cg.attributes.position, cc = new Float32Array(cp.count * 3);
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), n = fbm(x * 1.4 + 3, y * 1.4, z * 1.4 + 5); const k = 1 + 0.12 * (n - 0.5) * (y < 0.9 ? 1 : 0.3); cp.setXYZ(i, x * k, y, z * k); c.set(y > 0.88 ? "#5cc24e" : n > 0.5 ? "#9a7fb0" : "#7a6a9e"); cc.set([c.r, c.g, c.b], i * 3); }
  cg.setAttribute("color", new THREE.BufferAttribute(cc, 3)); cg.computeVertexNormals(); const cliff = mesh(cg, rock); cliff.position.set(-1.0, 0.95, -0.9); root.add(cliff);
  // river on top and the falling sheet over the front edge (+z)
  const s1 = STREAKS.clone(), s2 = STREAKS.clone(); s1.repeat.set(2, 1); s2.repeat.set(3, 1.2);
  const river = mesh(new THREE.PlaneGeometry(0.62, 1.5), new THREE.MeshPhysicalMaterial({ color: "#7fe0ff", map: s1, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.92 }));
  river.rotation.x = -Math.PI / 2; river.position.set(-0.9, 1.915, -0.95); root.add(river);
  const fg = new THREE.PlaneGeometry(0.62, 1.8, 6, 24), fp = fg.attributes.position;
  for (let i = 0; i < fp.count; i++) { const y = fp.getY(i), t = (0.9 - y) / 1.8; fp.setZ(i, 0.35 * Math.sqrt(Math.max(0, t)) + 0.08 * t); fp.setX(i, fp.getX(i) * (1 + 0.35 * t)); }
  fg.computeVertexNormals();
  const fall = mesh(fg, new THREE.MeshPhysicalMaterial({ color: "#bff2ff", map: s2, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.9, side: THREE.DoubleSide, emissive: "#3aa0d8", emissiveIntensity: 0.25 }));
  fall.position.set(-0.9, 1.0, 0.0); root.add(fall);
  const pool = mesh(new THREE.CircleGeometry(0.9, 48), new THREE.MeshPhysicalMaterial({ color: "#3ab8e8", roughness: 0.08, clearcoat: 1, emissive: "#1a5a9a", emissiveIntensity: 0.3 })); pool.rotation.x = -Math.PI / 2; pool.position.set(-0.75, 0.02, 0.75); pool.scale.set(1.2, 0.8, 1); root.add(pool);
  const foam: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) { const f = mesh(new THREE.IcosahedronGeometry(0.12 + r() * 0.1, 2), glossy("#ffffff", 0.4)); f.position.set(-0.9 + (r() - 0.5) * 0.9, 0.05, 0.45 + r() * 0.3); f.userData.ph = r() * 10; root.add(f); foam.push(f); }
  const spray = haloCard("#e8fbff", 1.6, 0.45); spray.position.set(-0.85, 0.35, 0.55); root.add(spray);
  // a few round trees and flowers on the island
  for (const [x, z, s] of [[1.9, -0.9, 1], [2.3, 0.3, 0.8], [-2.4, 0.4, 0.75], [1.3, -1.7, 0.9]]) { const t = new THREE.Group(); const tr = mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.6, 12), satin("#7a5233", 0.8)); tr.position.y = 0.3; t.add(tr);
    for (let k = 0; k < 4; k++) { const b = mesh(new THREE.IcosahedronGeometry(0.28 + r() * 0.1, 3), satin(new THREE.Color("#3fae45").offsetHSL(0, 0, (r() - 0.5) * 0.12), 0.75)); b.position.set((r() - 0.5) * 0.35, 0.75 + r() * 0.3, (r() - 0.5) * 0.35); t.add(b); }
    t.position.set(x, 0, z); t.scale.setScalar(s); root.add(t); }
  shadowAll(root); fall.castShadow = false; spray.castShadow = false;
  return { root, fall, river, pool, foam, spray, streak: [s1, s2] };
};
export type Portal = { root: THREE.Group; mat: THREE.ShaderMaterial; set: (open: number, t: number) => void };
export const buildPortal = (): Portal => {
  const root = new THREE.Group();
  root.add(mesh(new THREE.TorusGeometry(1, 0.07, 20, 120), glow("#62f4ff", 2.2)));
  const r2 = mesh(new THREE.TorusGeometry(1.03, 0.025, 12, 120), glow("#ffe680", 1.8)); r2.position.z = 0.03; root.add(r2);
  root.add(mesh(new THREE.TorusGeometry(1, 0.25, 12, 96), add("#7fe7ff", 0.3)));
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float uT; uniform float uA; varying vec2 vUv;
      void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
        float sw = sin(a * 4.0 + r * 10.0 - uT * 2.2) * 0.5 + 0.5, sw2 = sin(a * 7.0 - r * 7.0 + uT * 1.5) * 0.5 + 0.5;
        vec3 deep = vec3(0.02, 0.16, 0.45), mid = vec3(0.08, 0.5, 0.85), hi = vec3(0.55, 1.0, 1.0);
        vec3 c = mix(deep, mid, sw * (1.0 - r * 0.5)); c = mix(c, hi, pow(sw2, 3.0) * 0.5 * r); c += vec3(0.6, 0.95, 1.0) * pow(max(0.0, 1.0 - r), 4.0) * 0.5;
        float edge = smoothstep(1.0, 0.93, r); gl_FragColor = vec4(c, edge * uA); }` });
  root.add(mesh(new THREE.CircleGeometry(0.98, 64), mat));
  const set = (open: number, t: number) => { root.scale.setScalar(Math.max(0.001, open)); mat.uniforms.uT.value = t; root.visible = open > 0.002; };
  return { root, mat, set };
};

// ---------------------------------------------------------------- GLOBE
/** lon/lat (degrees) on a sphere: north +y, lon 0 at +x, lon 90E at -z (as SphereGeometry's texture lies) */
export const fromLL = (lon: number, lat: number, r = 1) => v3(r * Math.cos(lat * RAD) * Math.cos(lon * RAD), r * Math.sin(lat * RAD), -r * Math.cos(lat * RAD) * Math.sin(lon * RAD));
/** a great-circle path through lon/lat waypoints */
export const pathLL = (pts: [number, number][], r: number, steps = 12) => { const out: THREE.Vector3[] = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = fromLL(pts[i][0], pts[i][1]), b = fromLL(pts[i + 1][0], pts[i + 1][1]), w = a.angleTo(b);
    for (let s = 0; s < steps; s++) { const t = s / steps, k = w < 1e-6 ? 0 : 1 / Math.sin(w); out.push(a.clone().multiplyScalar(Math.sin((1 - t) * w) * k).add(b.clone().multiplyScalar(Math.sin(t * w) * k)).normalize().multiplyScalar(r)); } }
  out.push(fromLL(pts[pts.length - 1][0], pts[pts.length - 1][1], r)); return out; };
export const GW = 2048, GH = 1024;
/** land mask on the equirectangular grid (row 0 = south), filled scanline by scanline from the coastline rings */
export const landMask = (wrapFix = false) => {
  // wrapFix: rings that cross the antimeridian (Fiji, far-east Russia) have their far-west points shifted east by 360 degrees and filled modulo the
  // world, instead of being filled as one span across the whole globe (a stray strip of land). Off by default: older films keep their pixels.
  const RINGS = wrapFix ? LAND.map((ring) => { let a = 1e9, b = -1e9, s = 1e9; for (const [x, y] of ring) { a = Math.min(a, x); b = Math.max(b, x); s = Math.min(s, y); } return a < -150 && b > 150 && s > -60 ? ring.map(([x, y]) => [x < -150 ? x + 360 : x, y] as [number, number]) : ring; }) : LAND;
  const m = new Uint8Array(GW * GH), boxes = RINGS.map((ring) => { let c = 1e9, d = -1e9; for (const [, y] of ring) { c = Math.min(c, y); d = Math.max(d, y); } return [c, d]; });
  for (let y = 0; y < GH; y++) { const lat = -90 + (180 * (y + 0.5)) / GH;
    if (lat < -80) { m.fill(1, y * GW, (y + 1) * GW); continue; }
    RINGS.forEach((ring, k) => { if (lat < boxes[k][0] || lat > boxes[k][1]) return; const xs: number[] = [];
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > lat) !== (yj > lat)) xs.push(xi + ((lat - yi) * (xj - xi)) / (yj - yi)); }
      xs.sort((a, b) => a - b);
      for (let p = 0; p + 1 < xs.length; p += 2) { const x0 = Math.max(0, Math.ceil(((xs[p] + 180) / 360) * GW - 0.5)), x1 = Math.min(wrapFix ? 2 * GW - 1 : GW - 1, Math.floor(((xs[p + 1] + 180) / 360) * GW - 0.5)); for (let x = x0; x <= x1; x++) m[y * GW + (x % GW)] = 1; } }); }
  return m;
};
export const blur = (src: Float32Array, rad: number, passes = 2) => { let a = src.slice(), b = new Float32Array(a.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < GH; y++) { let s = 0; const o = y * GW; for (let x = -rad; x <= rad; x++) s += a[o + ((x + GW) % GW)]; for (let x = 0; x < GW; x++) { b[o + x] = s / (2 * rad + 1); s += a[o + ((x + rad + 1) % GW)] - a[o + ((x - rad + GW) % GW)]; } }
    for (let x = 0; x < GW; x++) { let s = 0; for (let y = -rad; y <= rad; y++) s += b[Math.min(GH - 1, Math.max(0, y)) * GW + x]; for (let y = 0; y < GH; y++) { a[y * GW + x] = s / (2 * rad + 1); s += b[Math.min(GH - 1, y + rad + 1) * GW + x] - b[Math.max(0, y - rad) * GW + x]; } } }
  return a; };
export type Globe = { root: THREE.Group; ball: THREE.Mesh; strait: THREE.Group; overflow: THREE.Mesh; deep: THREE.Mesh; surface: THREE.Mesh; tex: THREE.Texture[]; atmo: THREE.Mesh };
export const buildGlobe = (o: { wrapFix?: boolean } = {}): Globe => {
  const root = new THREE.Group(), fbm = noise3(66), mask = landMask(!!o.wrapFix), mf = Float32Array.from(mask), near = blur(mf, 10), soft = blur(mf, 2, 1), dome = blur(mf, 28);
  const OCEAN = new THREE.Color("#1d5cc0"), SHELF = new THREE.Color("#3ab4ee"), GREEN = new THREE.Color("#5cbf4e"), DRY = new THREE.Color("#b9b35c"), DESERT = new THREE.Color("#efbb68"), TUNDRA = new THREE.Color("#9cc08a"), ICE = new THREE.Color("#f4f8ff"), c = new THREE.Color();
  const isGreenland = (lon: number, lat: number) => lat > 59 && lon > -75 && lon < -11 && !(lon > -25 && lat < 67.5);
  const tex = dataTex(GW, GH, (d) => { for (let y = 0; y < GH; y++) { const lat = -90 + (180 * (y + 0.5)) / GH; for (let x = 0; x < GW; x++) { const lon = -180 + (360 * (x + 0.5)) / GW, i = y * GW + x, n = fbm(x / 60, y / 60, 3);
    if (mask[i]) { if (lat < -60 || isGreenland(lon, lat)) c.copy(ICE).lerp(new THREE.Color("#cfe3f7"), 0.6 * (1 - Math.min(1, dome[i] * 1.6)));
      else if (lon > -25 && lon < -13 && lat > 62 && lat < 67.5) c.copy(TUNDRA).lerp(ICE, n > 0.58 ? 0.85 : 0);
      else if ((lat > 15 && lat < 31 && lon > -17 && lon < 60) || (lon > 118 && lon < 146 && lat > -32 && lat < -19) || (lon > 52 && lon < 75 && lat > 24 && lat < 40)) c.copy(DESERT);
      else if (Math.abs(lat) > 60) c.copy(TUNDRA); else c.copy(Math.abs(lat) < 35 && Math.abs(lat) > 12 ? DRY : GREEN);
      c.offsetHSL(0, 0, (n - 0.5) * 0.12); }
    else { c.copy(OCEAN).lerp(SHELF, Math.min(1, near[i] * 2.4)).offsetHSL(0, 0, (n - 0.5) * 0.05); if (Math.abs(lat) > 72) c.lerp(ICE, 0.25 * sstep(72, 85, Math.abs(lat))); }
    d.set([toSrgb(c.r), toSrgb(c.g), toSrgb(c.b), 255], i * 4); } } }, true);
  tex.wrapT = THREE.ClampToEdgeWrapping; tex.anisotropy = 8;
  const g = new THREE.SphereGeometry(1, 384, 192), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const u = uv.getX(i), vv = uv.getY(i), px = Math.min(GW - 1, Math.floor(u * GW)), py = Math.min(GH - 1, Math.floor(vv * GH)), k = py * GW + px, lon = -180 + 360 * u, lat = -90 + 180 * vv;
    const land = soft[k], h = land * (0.008 + (isGreenland(lon, lat) || lat < -62 ? 0.03 * Math.min(1, dome[k] * 1.5) : 0.012 * fbm(u * 60, vv * 30, 1)));
    const s = 1 + h; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); }
  g.computeVertexNormals();
  const ball = mesh(g, new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.25 })); root.add(ball);
  const atmo = mesh(sphere(1.06, 64, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7fd4ff"), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, toneMapped: false, fog: false })); root.add(atmo);
  // the Denmark Strait marker: a ring lying on the surface
  const strait = new THREE.Group(); strait.position.copy(fromLL(-27.5, 66.2, 1.012)); strait.lookAt(fromLL(-27.5, 66.2, 3)); root.add(strait);
  strait.add(mesh(new THREE.RingGeometry(0.05, 0.062, 64), add("#62f4ff", 0.95))); strait.add(mesh(new THREE.CircleGeometry(0.05, 48), add("#62f4ff", 0.25)));
  const ribbon = (pts: [number, number][], r: number, color: string, rad: number, rep: number) => { const t = DASH.clone(); t.repeat.set(rep, 1);
    const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pathLL(pts, r, 10)), 600, rad, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.15), alphaMap: t, transparent: true, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = 7; root.add(m); return { m, t }; };
  // the overflow: south-west from the strait along Greenland's east coast, round Cape Farewell into the deep west
  const ov = ribbon([[-26, 67.2], [-30.5, 64.6], [-36, 62.2], [-41, 59.2], [-46, 57.5], [-51, 55], [-52, 50]], 1.016, "#62f4ff", 0.006, 14);
  // the global circulation, much simplified: deep leg (cold) and surface leg (warm)
  const deep = ribbon([[-26, 66.5], [-38, 58], [-48, 48], [-52, 38], [-42, 15], [-32, -8], [-28, -32], [-12, -48], [20, -54], [60, -52], [100, -49], [140, -54], [178, -50], [-165, -38], [-158, -12], [-168, 12], [-175, 32]], 1.03, "#4fd0ff", 0.017, 60);
  const surf = ribbon([[-175, 32], [165, 22], [140, 8], [120, -4], [100, -12], [75, -22], [45, -33], [20, -37], [5, -28], [-15, -10], [-38, 4], [-62, 14], [-82, 22], [-76, 34], [-58, 42], [-35, 50], [-18, 58], [-8, 66], [-18, 70.5], [-26, 66.5]], 1.03, "#ffc46a", 0.016, 60);
  return { root, ball, strait, overflow: ov.m, deep: deep.m, surface: surf.m, tex: [ov.t, deep.t, surf.t], atmo };
};

// ---------------------------------------------------------------- SEABED and CURRENT
const fbmBed = noise3(404);
/** the seabed: a flat shelf north of the sill (z < 0) between two banks, then a long slope down to the south (+z) */
export const bankHalf = (z: number) => 6 + 0.28 * Math.max(0, z);
export const seabedH = (x: number, z: number) => {
  const ax = Math.abs(x), slope = z > 0 ? -9 * Math.tanh(z / 11) : 0.12 * Math.sin(z * 0.5);
  const banks = 4.5 * sstep(0, 1, (ax - bankHalf(z)) / 6), n = fbmBed(x * 0.22 + 5, 1.5, z * 0.22 + 5) - 0.5;
  let gul = 0; if (z > 1) for (let k = 0; k < 4; k++) { const cx = -4.5 + k * 3 + 0.6 * Math.sin(z * 0.17 + k * 2); gul -= 0.35 * Math.exp(-((x - cx) ** 2) / 0.7) * sstep(1, 5, z); }
  return slope + banks * (1 + 0.4 * n) + gul + 0.7 * n;
};
/** the current's half-width at depth z (it spreads as it descends) and its thickness */
export const currentHalf = (z: number) => 3 + 0.25 * Math.max(0, z);
export type Bed = { root: THREE.Group; floor: THREE.Mesh; rocks: THREE.InstancedMesh; dots: THREE.InstancedMesh; seeds: Float32Array; sheet: THREE.Mesh; sheetTex: THREE.Texture };
export const DOTS = 2600, Z0 = -12, ZL = 52;
const buildBed = (): Bed => {
  const root = new THREE.Group(), g = new THREE.PlaneGeometry(64, 64, 220, 220); g.rotateX(-Math.PI / 2); g.translate(0, 0, 8);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), SAND = new THREE.Color("#3f7fb0"), DEEP = new THREE.Color("#2a3f8a"), ROCKC = new THREE.Color("#6a5aa8"), SILT = new THREE.Color("#58a6c8");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = seabedH(x, z); p.setY(i, y); const n = fbmBed(x * 0.6, 3, z * 0.6);
    c.copy(SILT).lerp(SAND, sstep(-1, -4, y)).lerp(DEEP, sstep(-4, -9, y)).lerp(ROCKC, 0.6 * sstep(0.6, 3, y)).offsetHSL(0, 0, (n - 0.5) * 0.1); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const floor = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); floor.receiveShadow = true; root.add(floor);
  // rounded rocks, off the current's middle
  const r = rand(405), N = 160, rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), satin("#ffffff", 0.75), N), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) { let x = 0, z = 0; do { x = (r() - 0.5) * 50; z = -18 + r() * 54; } while (Math.abs(x) < currentHalf(z) * 0.7);
    const s = 0.15 + r() * 0.55; e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e); mx.compose(v3(x, seabedH(x, z) - s * 0.25, z), q, v3(s, s * 0.7, s)); rocks.setMatrixAt(i, mx);
    rocks.setColorAt(i, c.set(["#7a62c0", "#5a6ac8", "#4a9ab8", "#8a5aa8"][Math.floor(r() * 4)])); }
  rocks.castShadow = rocks.receiveShadow = true; root.add(rocks);
  // the tracer dots of the current: seeds (lane, height, phase, speed)
  const seeds = new Float32Array(DOTS * 4), rs = rand(406);
  for (let i = 0; i < DOTS; i++) seeds.set([(rs() + rs() + rs()) / 1.5 - 1, rs() ** 1.6, rs(), 0.8 + 0.4 * rs()], i * 4);
  const dots = new THREE.InstancedMesh(sphere(1, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7ff4ff").multiplyScalar(1.6), toneMapped: false, fog: false }), DOTS); dots.frustumCulled = false; root.add(dots);
  // a broad faint sheet of flowing streaks just above the floor, following the current
  const L = 28, S = 140, sg = new THREE.BufferGeometry(), pos = new Float32Array((L + 1) * (S + 1) * 3), uv = new Float32Array((L + 1) * (S + 1) * 2), sc = new Float32Array((L + 1) * (S + 1) * 3), idx: number[] = [];
  for (let j = 0; j <= S; j++) { const z = Z0 + (ZL * j) / S; for (let i = 0; i <= L; i++) { const lane = (i / L) * 2 - 1, x = lane * currentHalf(z) * 1.05, k = j * (L + 1) + i;
    pos.set([x, seabedH(x, z) + 0.22, z], k * 3); uv.set([i / L, z / 6], k * 2); const a = (1 - lane * lane) * sstep(Z0, Z0 + 6, z) * (1 - sstep(ZL + Z0 - 8, ZL + Z0, z)); sc.set([a, a, a], k * 3); } }
  for (let j = 0; j < S; j++) for (let i = 0; i < L; i++) { const a = j * (L + 1) + i, b = a + 1, c2 = a + L + 1, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
  sg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); sg.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); sg.setAttribute("color", new THREE.BufferAttribute(sc, 3)); sg.setIndex(idx);
  const sheetTex = STREAKS.clone(); sheetTex.repeat.set(3, 1);
  const sm = add("#4fe8ff", 0.35, sheetTex); sm.vertexColors = true; const sheet = mesh(sg, sm); sheet.renderOrder = 3; root.add(sheet);
  return { root, floor, rocks, dots, seeds, sheet, sheetTex };
};

// ---------------------------------------------------------------- CROSS-SECTION TANK
/** the section's seabed profile: a reservoir behind the sill (x < -1.6), the sill, the slope, the deep basin */
export const secY = (x: number) => x < -1.6 ? -1.2 - 0.4 * sstep(-1.6, -3.2, x) + 0.03 * Math.sin(x * 6) : -1.2 - 2.8 * sstep(-1.6, 2.6, x) + 0.04 * Math.sin(x * 5);
export const secCold = (x: number) => x < -1.6 ? Math.max(secY(x) + 0.5, -0.7) : secY(x) + 0.5 - 0.15 * sstep(-1.6, 2.6, x);
export type Section = { root: THREE.Group; amber: THREE.InstancedMesh; cyan: THREE.InstancedMesh; aSeeds: Float32Array; cSeeds: Float32Array; bracket: THREE.Group; bar: THREE.Mesh; dash: THREE.Mesh; coldMat: THREE.MeshBasicMaterial; warmMat: THREE.MeshBasicMaterial };
export const SEC = { x0: -4, x1: 4, bottom: -4.3, depth: 1, NA: 170, NC: 240 };
const buildSection = (): Section => {
  const root = new THREE.Group(), { x0, x1, bottom, depth } = SEC, steps = 120;
  const prof = (f: (x: number) => number) => Array.from({ length: steps + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / steps; return new THREE.Vector2(x, f(x)); });
  const extrude = (pts: THREE.Vector2[], d: number) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: d, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -d / 2); return g; };
  // seabed: strata on the cut faces, blue silt on top
  const bedPts = [...prof(secY), new THREE.Vector2(x1, bottom), new THREE.Vector2(x0, bottom)].reverse(), bg = extrude(bedPts, depth * 0.98).toNonIndexed(), bp = bg.attributes.position, bc = new Float32Array(bp.count * 3), c = new THREE.Color();
  bg.computeVertexNormals(); const bn = bg.attributes.normal;
  for (let i = 0; i < bp.count; i++) { const y = bp.getY(i), x = bp.getX(i); if (Math.abs(bn.getZ(i)) > 0.5) c.set(Math.floor((y - 0.05 * Math.sin(x * 2)) * 4) % 2 ? "#6a4f9a" : "#7d5fae").lerp(new THREE.Color("#4a3a7a"), sstep(-1, -4.3, y) * 0.5); else c.set("#4f9ac8"); bc.set([c.r, c.g, c.b], i * 3); }
  bg.setAttribute("color", new THREE.BufferAttribute(bc, 3)); const bed = mesh(bg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); bed.receiveShadow = true; root.add(bed);
  // water layers: the warm upper water and the cold dense layer along the floor
  const warmMat = tint("#ffb85a", 0.1), coldMat = tint("#3ae0ff", 0.24);
  root.add(mesh(extrude([...prof(secCold), ...prof(() => 0).reverse()], depth * 0.96), warmMat));
  const cold = mesh(extrude([...prof(secY), ...prof(secCold).reverse()], depth * 0.96), coldMat); cold.renderOrder = 2; root.add(cold);
  // the glass tank and its glowing edges
  const tank = new THREE.BoxGeometry(x1 - x0, -bottom, depth); tank.translate(0, bottom / 2, 0);
  root.add(mesh(tank, new THREE.MeshPhysicalMaterial({ color: "#d6faff", roughness: 0.05, transparent: true, opacity: 0.08, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })));
  root.add(new THREE.LineSegments(new THREE.EdgesGeometry(tank), new THREE.LineBasicMaterial({ color: new THREE.Color("#bff6ff").multiplyScalar(1.4), toneMapped: false, transparent: true, opacity: 0.8 })));
  const surf = mesh(new THREE.PlaneGeometry(x1 - x0, depth), add("#7fe8ff", 0.25)); surf.rotation.x = -Math.PI / 2; surf.position.y = -0.01; root.add(surf);
  // tracers
  const ra = rand(77), aSeeds = new Float32Array(SEC.NA * 3), cSeeds = new Float32Array(SEC.NC * 3);
  for (let i = 0; i < SEC.NA; i++) aSeeds.set([ra(), ra(), ra()], i * 3); for (let i = 0; i < SEC.NC; i++) cSeeds.set([ra(), ra(), ra()], i * 3);
  const dotM = (col: string) => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.7), toneMapped: false, fog: false });
  const amber = new THREE.InstancedMesh(sphere(0.045, 12, 8), dotM("#ffb347"), SEC.NA), cyan = new THREE.InstancedMesh(sphere(0.045, 12, 8), dotM("#5ff4ff"), SEC.NC);
  amber.frustumCulled = cyan.frustumCulled = false; root.add(amber, cyan);
  // the measuring bracket (vertical) and a dashed line from the sill
  const bracket = new THREE.Group(), bm = glow("#ffd34a", 1.6); root.add(bracket);
  const bar = mesh(new THREE.BoxGeometry(0.04, 1, 0.04), bm); bracket.add(bar);
  for (const s of [-1, 1]) { const t = mesh(new THREE.BoxGeometry(0.3, 0.04, 0.04), bm); t.position.y = s * 0.5; t.userData.end = s; bracket.add(t); }
  const dash = mesh(new THREE.PlaneGeometry(1, 0.03), add("#ffd34a", 0.7)); root.add(dash);
  return { root, amber, cyan, aSeeds, cSeeds, bracket, bar, dash, coldMat, warmMat };
};
/** stretch the bracket between two heights at x */
export const bracketAt = (s: Section, x: number, yTop: number, yBot: number, z: number) => { const h = Math.max(0.001, yTop - yBot); s.bracket.position.set(x, (yTop + yBot) / 2, z); s.bar.scale.y = h; s.bracket.children.forEach((c) => { if (c.userData.end) c.position.y = (c.userData.end * h) / 2; }); };

// ---------------------------------------------------------------- COMPARISON
export type Compare = { root: THREE.Group; tepui: THREE.Group; fall: THREE.Mesh; fallTex: THREE.Texture; gold: THREE.Mesh; column: THREE.Group; colWater: THREE.Mesh; ghosts: THREE.Group[]; drops: THREE.InstancedMesh; H1: number; H2: number };
export const CMP = { H1: 0.98, H2: 0.98 * (3500 / 979), tepuiX: -1.55, goldX: -0.72, ghostX: 0.42, colX: 1.25 };
const buildCompare = (): Compare => {
  const root = new THREE.Group(), r = rand(91), fbm = noise3(91), { H1, H2 } = CMP;
  // the tepui: a flat-topped mesa, reddish cliffs, green cap
  const tepui = new THREE.Group(); tepui.position.x = CMP.tepuiX; root.add(tepui);
  const tg = new THREE.CylinderGeometry(0.5, 0.58, H1, 64, 8), tp = tg.attributes.position, tc = new Float32Array(tp.count * 3), c = new THREE.Color();
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), a = Math.atan2(z, x), k = 1 + 0.08 * (fbm(Math.cos(a) * 2 + 4, y * 2, Math.sin(a) * 2 + 4) - 0.5) * 2; tp.setXYZ(i, x * k, y, z * k);
    c.set(y > H1 / 2 - 0.01 ? "#4fbf4e" : Math.floor(a * 6) % 2 ? "#c06a44" : "#a85a3c").offsetHSL(0, 0, (fbm(a * 3, y * 6, 1) - 0.5) * 0.12); tc.set([c.r, c.g, c.b], i * 3); }
  tg.setAttribute("color", new THREE.BufferAttribute(tc, 3)); tg.computeVertexNormals(); tg.translate(0, H1 / 2, 0);
  tepui.add(mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })));
  for (let i = 0; i < 9; i++) { const b = mesh(new THREE.IcosahedronGeometry(0.09 + r() * 0.05, 2), satin(new THREE.Color("#2f9a45").offsetHSL(0, 0, (r() - 0.5) * 0.1), 0.75)); const a = r() * TAU, d = r() * 0.35; b.position.set(Math.cos(a) * d, H1 + 0.03, Math.sin(a) * d); b.scale.y = 0.7; tepui.add(b); }
  for (let i = 0; i < 14; i++) { const b = mesh(new THREE.IcosahedronGeometry(0.1 + r() * 0.06, 2), satin(new THREE.Color("#3fae45").offsetHSL(0, 0, (r() - 0.5) * 0.1), 0.75)); const a = -0.3 + r() * 3.6, d = 0.62 + r() * 0.15; b.position.set(Math.cos(a) * d, 0.06, Math.sin(a) * d); tepui.add(b); }
  const fallTex = STREAKS.clone(); fallTex.repeat.set(1, 1.5);
  const fall = mesh(new THREE.PlaneGeometry(0.07, H1 * 0.97), new THREE.MeshBasicMaterial({ color: new THREE.Color("#e8fbff").multiplyScalar(1.2), map: fallTex, transparent: true, opacity: 0.95, toneMapped: false, fog: false }));
  fall.position.set(0.12, H1 * 0.5, 0.58); fall.rotation.y = 0.2; tepui.add(fall);
  const mist = haloCard("#e8fbff", 0.35, 0.5); mist.position.set(0.12, 0.05, 0.6); tepui.add(mist);
  // the bars, to one scale: Angel Falls (979 m) and the underwater descent (about 3,500 m)
  const gold = mesh(new RoundedBoxGeometry(0.3, H1, 0.3, 3, 0.04), glossy("#ffcf3a", 0.25)); gold.geometry.translate(0, H1 / 2, 0); gold.position.x = CMP.goldX; root.add(gold);
  const ghosts: THREE.Group[] = [];
  for (let k = 0; k < 3; k++) { const gg = new THREE.Group(), box = new THREE.BoxGeometry(0.3, H1 * 0.985, 0.3); box.translate(0, H1 / 2, 0); gg.add(mesh(box, tint("#ffcf3a", 0.18)));
    gg.add(new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: new THREE.Color("#ffe27a").multiplyScalar(1.5), toneMapped: false }))); gg.position.set(CMP.ghostX, k * H1, 0); root.add(gg); ghosts.push(gg); }
  const column = new THREE.Group(); column.position.x = CMP.colX; root.add(column);
  const cg = new THREE.BoxGeometry(0.55, H2, 0.55); cg.translate(0, H2 / 2, 0);
  column.add(mesh(cg, new THREE.MeshPhysicalMaterial({ color: "#d6faff", roughness: 0.05, transparent: true, opacity: 0.12, clearcoat: 1, depthWrite: false })));
  column.add(new THREE.LineSegments(new THREE.EdgesGeometry(cg), new THREE.LineBasicMaterial({ color: new THREE.Color("#9ff4ff").multiplyScalar(1.5), toneMapped: false })));
  const wg = new THREE.BoxGeometry(0.5, H2 - 0.03, 0.5); wg.translate(0, (H2 - 0.03) / 2, 0);
  const colWater = mesh(wg, new THREE.MeshBasicMaterial({ color: "#1f6fd0", transparent: true, opacity: 0.45, depthWrite: false })); column.add(colWater);
  const drops = new THREE.InstancedMesh(sphere(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7ff4ff").multiplyScalar(1.7), toneMapped: false, fog: false }), 140); drops.frustumCulled = false; column.add(drops);
  shadowAll(tepui); gold.castShadow = true;
  return { root, tepui, fall, fallTex, gold, column, colWater, ghosts, drops, H1, H2 };
};

// ---------------------------------------------------------------- GATE, SEA, RAYS, SNOW, BUBBLES
export type Gate = { root: THREE.Group; pane: THREE.Mesh; paneMat: THREE.MeshBasicMaterial; frameMat: THREE.MeshBasicMaterial };
/** a 1 x 1 glowing frame standing on its bottom edge, facing +z; scale it to size */
const buildGate = (): Gate => {
  const root = new THREE.Group(), frameMat = glow("#ffd34a", 1.7);
  for (const [x, y, w, h] of [[0, 0, 1, 0.02], [0, 1, 1, 0.02], [-0.5, 0.5, 0.02, 1], [0.5, 0.5, 0.02, 1]]) { const b = mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.02), frameMat); b.position.set(x, y, 0); root.add(b); }
  const gt = GRID.clone(); gt.repeat.set(4, 2);
  const paneMat = add("#ffe27a", 0.12, gt); const pane = mesh(new THREE.PlaneGeometry(1, 1), paneMat); pane.position.y = 0.5; root.add(pane);
  for (const [x, y] of [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]]) { const k = haloCard("#ffd34a", 0.18, 0.6); k.position.set(x, y, 0.01); root.add(k); }
  return { root, pane, paneMat, frameMat };
};
export type Sea = { root: THREE.Mesh; base: Float32Array };
export const buildSea = (): Sea => {
  const g = new THREE.PlaneGeometry(160, 160, 200, 200); g.rotateX(-Math.PI / 2);
  const m = mesh(g, new THREE.MeshPhysicalMaterial({ color: "#145a8c", roughness: 0.14, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 })); m.receiveShadow = true;
  return { root: m, base: Float32Array.from(g.attributes.position.array) };
};
export const seaWave = (x: number, z: number, f: number) => 0.09 * Math.sin(x * 0.55 + f / 14) + 0.07 * Math.sin(z * 0.7 - f / 17 + x * 0.2) + 0.035 * Math.sin((x + z) * 1.6 + f / 9);
export const waveSea = (s: Sea, f: number) => { const p = s.root.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = s.base[i * 3], z = s.base[i * 3 + 2]; p.setY(i, seaWave(x, z, f)); } p.needsUpdate = true; s.root.geometry.computeVertexNormals(); };
const buildRays = () => { const root = new THREE.Group(), r = rand(51), bt = BEAM.clone();
  for (let i = 0; i < 9; i++) { const m = mesh(new THREE.PlaneGeometry(1.2 + r() * 1.6, 18), add("#bff4ff", 0.06 + r() * 0.06, bt)); m.position.set((r() - 0.5) * 22, -6, (r() - 0.5) * 10 - 4); m.rotation.set(0, (r() - 0.5) * 0.6, 0.25 + (r() - 0.5) * 0.15); root.add(m); }
  return root; };
const buildSnow = () => { const N = 3500, r = rand(52), pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos.set([(r() - 0.5) * 24, -16 + r() * 22, (r() - 0.5) * 24], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.07, map: DOT, color: "#dff8ff", transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); pts.frustumCulled = false; return pts; };
const buildBubbles = () => { const b = new THREE.InstancedMesh(sphere(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: "#e8fcff", roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1, depthWrite: false }), 40); b.frustumCulled = false; return b; };

// ---------------------------------------------------------------- WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; cool: THREE.PointLight;
  mike: Mike; sub: Sub; cliff: Cliff; portal: Portal; globe: Globe; bed: Bed; section: Section; compare: Compare; gate: Gate; sea: Sea; rays: THREE.Group; snow: THREE.Points; bubbles: THREE.InstancedMesh;
  platforms: THREE.Group[]; floor: THREE.Mesh; sparkles: THREE.Group; stars: THREE.InstancedMesh };
export const buildWorld = (_env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.7); key.position.set(6, 9, 7); scene.add(key, key.target); softShadows(key, { size: 6, mapSize: 2048, far: 60 });
  const rimA = new THREE.DirectionalLight("#c79bff", 2.0); rimA.position.set(-6, 4, -7); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.3); rimB.position.set(7, 3, -6); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe8ff", "#3a3a7a", 1.0); scene.add(fill);
  const warm = new THREE.PointLight("#ffb35a", 0, 12, 1.6), cool = new THREE.PointLight("#7fc8ff", 0, 12, 1.6); scene.add(warm, cool);
  scene.fog = new THREE.Fog("#0b2a5a", 1000, 3000);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const sub = buildSub(); scene.add(sub.root);
  const cliff = buildCliff(); scene.add(cliff.root);
  const portal = buildPortal(); scene.add(portal.root);
  const globe = buildGlobe(); scene.add(globe.root);
  const bed = buildBed(); scene.add(bed.root);
  const section = buildSection(); scene.add(section.root);
  const compare = buildCompare(); scene.add(compare.root);
  const gate = buildGate(); scene.add(gate.root);
  const sea = buildSea(); scene.add(sea.root);
  const rays = buildRays(); scene.add(rays);
  const snow = buildSnow(); scene.add(snow);
  const bubbles = buildBubbles(); scene.add(bubbles);
  const platforms = [buildPlatform(), buildPlatform()]; platforms.forEach((p) => scene.add(p));
  const floor = mesh(new THREE.CircleGeometry(14, 96), glossy("#1d3a7a", 0.35)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const stars = new THREE.InstancedMesh(sphere(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#dff2ff").multiplyScalar(1.6), toneMapped: false, fog: false }), 600);
  { const r = rand(77), m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 600; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 90 + r() * 20, s = 0.6 + r() * 2.0; m.compose(new THREE.Vector3().setFromSphericalCoords(d, b, a), q, new THREE.Vector3(s, s, s)); stars.setMatrixAt(i, m); } }
  stars.frustumCulled = false; scene.add(stars);
  return { scene, key, rimA, rimB, fill, warm, cool, mike, sub, cliff, portal, globe, bed, section, compare, gate, sea, rays, snow, bubbles, platforms, floor, sparkles, stars };
};
export type Name = "mike" | "sub" | "cliff" | "portal" | "globe" | "bed" | "section" | "compare" | "gate" | "sea" | "rays" | "snow" | "bubbles" | "plat0" | "plat1" | "floor" | "sparkles" | "stars";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, sub: w.sub.root, cliff: w.cliff.root, portal: w.portal.root, globe: w.globe.root, bed: w.bed.root, section: w.section.root, compare: w.compare.root, gate: w.gate.root,
    sea: w.sea.root, rays: w.rays, snow: w.snow, bubbles: w.bubbles, plat0: w.platforms[0], plat1: w.platforms[1], floor: w.floor, sparkles: w.sparkles, stars: w.stars };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k as Name);
};
