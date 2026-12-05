// THE ICE GIANTS' WORLD. The characters, planets and props of "Could It Rain Diamonds on Other Planets?",
// built once (memo) and posed from the frame alone by the shots in diamond.ts.
//
//   Mike      the same little teal robot (buildMike), floating in space; in shot 3 a cyan hologram.
//   Planets   Neptune (deep blue bands, a dark spot, white streaks), Uranus (pale cyan, tipped on its
//             side, faint rings), and a Neptune with a quarter cut away showing its layers: a blue gas
//             envelope, a glowing dense icy mantle, a warm rocky core. Not to scale; illustrative.
//   Props     an observation pod, a hologram projector, a methane model (one carbon, four hydrogens),
//             a pressure chamber with pistons and a heat glow behind a glass shield, the diamond-cubic
//             carbon lattice, a faceted diamond, a hologram diamond, many small diamonds, a lab press
//             with a beam and a blank display showing diffraction rings, a telescope, a thought bubble,
//             a glowing umbrella, a burst of coloured stars, sparkles.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";

const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 64, h = 40) => new THREE.SphereGeometry(r, w, h);

// ---------------------------------------------------------------- textures (painted once, seeded)
type Paint = (img: ImageData, w: number, h: number) => void;
const dataTexture = (w: number, h: number, paint: Paint) => {
  const img = { data: new Uint8ClampedArray(w * h * 4), width: w, height: h } as unknown as ImageData; paint(img, w, h);
  const t = new THREE.DataTexture(new Uint8Array(img.data.buffer), w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
/** seeded value noise on the sphere (3D, so the texture's seam is invisible) */
const noise3 = (seed: number) => {
  const r = rand(seed), P = 256, perm = Array.from({ length: P }, (_, i) => i).sort(() => r() - 0.5), val = Array.from({ length: P }, () => r());
  const h = (x: number, y: number, z: number) => val[perm[(perm[(perm[x & 255] + y) & 255] + z) & 255]];
  const s = (t: number) => t * t * (3 - 2 * t), L = (a: number, b: number, t: number) => a + (b - a) * t;
  const n = (x: number, y: number, z: number) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = s(x - X), v = s(y - Y), w = s(z - Z);
    return L(L(L(h(X, Y, Z), h(X + 1, Y, Z), u), L(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), L(L(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), L(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w);
  };
  return (x: number, y: number, z: number, oct = 5) => { let a = 0, f = 1, amp = 0.5; for (let i = 0; i < oct; i++) { a += amp * n(x * f + 31.7 * i, y * f, z * f); f *= 2.03; amp *= 0.5; } return a; };
};
const onSphere = (w: number, h: number, x: number, y: number): [number, number, number] => {
  const lon = (x / w) * Math.PI * 2, lat = (0.5 - y / h) * Math.PI; return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
};
const mix3 = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** a soft round dot for the stars and the halos */
const dotTexture = () => {
  const s = 64, data = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const r = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2), a = Math.max(0, 1 - r) ** 1.6; data.set([255, 255, 255, Math.round(255 * a)], (y * s + x) * 4); }
  const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};

/** a rim glow: brighter where the surface turns away from the eye (an atmosphere) */
const atmosphere = (color: THREE.ColorRepresentation, power = 2.6, strength = 1.4) => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(color) }, uPow: { value: power }, uK: { value: strength } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 uColor; uniform float uPow; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow); gl_FragColor = vec4(uColor * f * uK, f); }",
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide,
});

// ---------------------------------------------------------------- textures of the ice giants
const neptuneTexture = () => dataTexture(1024, 512, (img, w, h) => {
  const n = noise3(13), d = img.data, deep = [18, 52, 178], mid = [44, 104, 232], light = [110, 170, 255], cloud = [236, 246, 255], spot = [10, 24, 96];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [px, py, pz] = onSphere(w, h, x, y), warp = n(px * 2, py * 2, pz * 2) * 1.6;
    const band = 0.5 + 0.5 * Math.sin(py * 11 + warp * 2.2);
    let c = mix3(deep, mid, band); c = mix3(c, light, Math.max(0, n(px * 5, py * 9, pz * 5, 4) - 0.5) * 1.6);
    // the great dark spot, with a bright companion cloud
    const ds = Math.hypot(px - 0.62, (py + 0.32) * 1.7, pz - 0.6); c = mix3(c, spot, Math.max(0, 1 - ds / 0.2) * 0.85);
    const streak = Math.max(0, n(px * 4, py * 30, pz * 4, 3) - 0.62) * 3.2 * (Math.abs(py + 0.12) < 0.35 ? 1 : 0.3);
    c = mix3(c, cloud, Math.min(0.9, streak));
    d.set([c[0], c[1], c[2], 255], (y * w + x) * 4);
  }
});
const uranusTexture = () => dataTexture(1024, 512, (img, w, h) => {
  const n = noise3(17), d = img.data, a = [150, 226, 236], b = [186, 242, 246], pole = [214, 250, 252];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [px, py, pz] = onSphere(w, h, x, y), band = 0.5 + 0.5 * Math.sin(py * 14 + n(px * 2, py * 2, pz * 2) * 1.2);
    let c = mix3(a, b, band * 0.7); c = mix3(c, pole, Math.max(0, py - 0.55) * 2.0);
    d.set([c[0], c[1], c[2], 255], (y * w + x) * 4);
  }
});
/** the cut face of the cutaway: gas envelope, a glowing dense icy mantle, a rocky core (UV radius from the centre) */
const layerTexture = () => dataTexture(512, 512, (img, w, h) => {
  const n = noise3(29), d = img.data, gasOut = [40, 96, 228], gasIn = [70, 150, 255], ice = [96, 236, 255], iceDeep = [70, 160, 255], core = [255, 168, 92], coreIn = [255, 226, 150];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w - 0.5, v = (y + 0.5) / h - 0.5, r = Math.hypot(u, v) * 2, a = Math.atan2(v, u), sw = n(Math.cos(a) * r * 4 + 3, Math.sin(a) * r * 4, r * 3, 4);
    let c: number[];
    if (r > 0.74) c = mix3(gasIn, gasOut, Math.min(1, (r - 0.74) / 0.26)), c = mix3(c, [190, 220, 255], Math.max(0, Math.sin(r * 60 + sw * 6)) * 0.18);
    else if (r > 0.3) c = mix3(iceDeep, ice, Math.min(1, (r - 0.3) / 0.44)), c = mix3(c, [220, 255, 255], Math.max(0, sw - 0.55) * 1.4);
    else c = mix3(coreIn, core, r / 0.3);
    const edge = Math.min(1, Math.abs(r - 0.74) / 0.02) * Math.min(1, Math.abs(r - 0.3) / 0.02);   // thin bright seams between layers
    c = mix3([255, 255, 255], c, 0.55 + 0.45 * edge);
    d.set([c[0], c[1], c[2], 255], (y * w + x) * 4);
  }
});

// ---------------------------------------------------------------- planets
export type Planet = { root: THREE.Group; spin: THREE.Group; body: THREE.Mesh; atmo: THREE.Mesh; rings?: THREE.Mesh };
const planet = (map: THREE.Texture, atmoCol: string, o: { tilt?: number; rough?: number; rings?: boolean } = {}): Planet => {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin); spin.rotation.z = o.tilt ?? 0;
  const body = mesh(sphere(1, 96, 64), new THREE.MeshPhysicalMaterial({ map, roughness: o.rough ?? 0.7, clearcoat: 0.3, clearcoatRoughness: 0.4 })); spin.add(body);
  const atmo = mesh(sphere(1.06, 64, 40), atmosphere(atmoCol, 2.4, 1.6)); root.add(atmo);
  let rings: THREE.Mesh | undefined;
  if (o.rings) {
    rings = mesh(new THREE.RingGeometry(1.45, 1.95, 128, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color("#d8f6ff"), transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    rings.rotation.x = Math.PI / 2; spin.add(rings);
    const inner = mesh(new THREE.RingGeometry(1.3, 1.34, 128, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff"), transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); inner.rotation.x = Math.PI / 2; spin.add(inner);
  }
  return { root, spin, body, atmo, rings };
};
/** Neptune with a quarter cut away: the shell with a wedge missing and the two cut faces painted with its layers */
export type Cutaway = { root: THREE.Group; spin: THREE.Group; faces: THREE.Mesh[]; glow: THREE.Mesh };
const cutaway = (map: THREE.Texture, layers: THREE.Texture): Cutaway => {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  // SphereGeometry: x = -cos(phi) sin(theta), z = sin(phi) sin(theta). Keep phi in [PI/2, 2 PI]: the wedge 0..PI/2 (toward -x..+z) is open.
  const shell = mesh(new THREE.SphereGeometry(1, 96, 64, Math.PI / 2, Math.PI * 1.5), new THREE.MeshPhysicalMaterial({ map, roughness: 0.7, clearcoat: 0.3, side: THREE.DoubleSide })); spin.add(shell);
  const faceMat = new THREE.MeshStandardMaterial({ map: layers, emissiveMap: layers, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.55, roughness: 0.6, side: THREE.DoubleSide });
  const faces = [0, Math.PI / 2].map((phi) => { const fm = mesh(new THREE.CircleGeometry(1, 96, -Math.PI / 2, Math.PI), faceMat); fm.rotation.y = phi + Math.PI; spin.add(fm); return fm; });
  const glow = mesh(sphere(0.45, 32, 20), halo("#7fe7ff", 0.35)); spin.add(glow);
  const atmo = mesh(sphere(1.06, 64, 40), atmosphere("#5fa8ff", 2.4, 1.4)); root.add(atmo);
  return { root, spin, faces, glow };
};

// ---------------------------------------------------------------- props
/** a brilliant-cut diamond: crown, girdle and pavilion, faceted (flat shading), about 1 unit across */
const diamondGeo = () => {
  const pts = [new THREE.Vector2(0.0, -0.55), new THREE.Vector2(0.5, -0.02), new THREE.Vector2(0.5, 0.04), new THREE.Vector2(0.3, 0.26), new THREE.Vector2(0.0, 0.26)];
  const g = new THREE.LatheGeometry(pts, 8); g.computeVertexNormals(); return g.toNonIndexed();
};
const diamondMat = (emissive = 0.18) => new THREE.MeshPhysicalMaterial({ color: "#eafcff", roughness: 0.02, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0, iridescence: 0.8, iridescenceIOR: 1.6, flatShading: true,
  transparent: true, opacity: 0.9, envMapIntensity: 2.4, emissive: new THREE.Color("#8fefff"), emissiveIntensity: emissive, specularIntensity: 1, ior: 2.4 });
const carbonMat = () => glossy("#2e3248", 0.28), hydroMat = () => glossy("#f2f6ff", 0.25), bondMat = () => glossy("#b9c3e6", 0.35);
const bond = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
  const d = b.clone().sub(a), c = mesh(new THREE.CylinderGeometry(r, r, 1, 16), m); c.position.copy(a).addScaledVector(d, 0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); c.scale.y = d.length(); return c;
};
export const TETRA = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
export type Methane = { root: THREE.Group; carbon: THREE.Mesh; hs: THREE.Mesh[]; bonds: THREE.Mesh[] };
const methane = (): Methane => {
  const root = new THREE.Group(), carbon = mesh(sphere(0.3, 48, 32), carbonMat()); root.add(carbon);
  const hm = hydroMat(), bm = bondMat(), hs: THREE.Mesh[] = [], bonds: THREE.Mesh[] = [];
  for (const d of TETRA) { const p = d.clone().multiplyScalar(0.68), h = mesh(sphere(0.17, 32, 20), hm); h.position.copy(p); root.add(h); hs.push(h); const b = bond(new THREE.Vector3(), p, 0.045, bm); root.add(b); bonds.push(b); }
  return { root, carbon, hs, bonds };
};
/** the diamond-cubic unit cell: 18 carbon atoms (corners, faces, four inside) and their 16 bonds, centred, side 1 */
export type Lattice = { root: THREE.Group; atoms: THREE.Mesh[]; home: THREE.Vector3[]; bonds: THREE.Mesh[] };
const lattice = (): Lattice => {
  const root = new THREE.Group(), cm = carbonMat(), bm = bondMat(), home: THREE.Vector3[] = [];
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) home.push(new THREE.Vector3(x, y, z));
  for (const p of [[0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]]) home.push(new THREE.Vector3(...(p as [number, number, number])));
  for (const p of [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]]) home.push(new THREE.Vector3(...(p as [number, number, number])));
  for (const h of home) h.subScalar(0.5);
  const atoms = home.map(() => { const a = mesh(sphere(0.1, 32, 20), cm); root.add(a); return a; });
  const bonds: THREE.Mesh[] = [];
  for (let i = 14; i < 18; i++) for (let j = 0; j < 14; j++) if (Math.abs(home[i].distanceTo(home[j]) - Math.sqrt(3) / 4) < 0.01) { const b = bond(home[i], home[j], 0.03, bm); root.add(b); bonds.push(b); }
  return { root, atoms, home, bonds };
};
export type Chamber = { root: THREE.Group; top: THREE.Group; bottom: THREE.Group; heat: THREE.Mesh[]; heatMats: THREE.MeshBasicMaterial[]; carbons: THREE.InstancedMesh; hydros: THREE.InstancedMesh; seeds: number[][]; shield: THREE.Group };
const chamber = (r: () => number): Chamber => {
  const root = new THREE.Group();
  const glass = mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.5, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: "#cfefff", roughness: 0.05, transparent: true, opacity: 0.18, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); root.add(glass);
  for (const y of [-0.75, 0.75]) { const band = mesh(new THREE.TorusGeometry(0.64, 0.05, 16, 96), metal("#c9d2ea", 0.25)); band.rotation.x = Math.PI / 2; band.position.y = y; root.add(band); }
  const piston = (dir: number) => { const g = new THREE.Group(), plate = mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.1, 64), metal("#aab4d4", 0.22)); g.add(plate);
    const rod = mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.0, 32), metal("#8a94b8", 0.3)); rod.position.y = dir * 0.55; g.add(rod);
    const cap = mesh(new RoundedBoxGeometry(0.9, 0.18, 0.9, 4, 0.06), glossy("#2a3170", 0.3)); cap.position.y = dir * 1.05; g.add(cap); root.add(g); return g; };
  const top = piston(1), bottom = piston(-1);
  const heatMats: THREE.MeshBasicMaterial[] = [], heat: THREE.Mesh[] = [];
  for (const [rad, op] of [[0.9, 0.35], [1.3, 0.2], [1.8, 0.12]] as const) { const m = halo("#ff8a3a", op); heatMats.push(m); const hm = mesh(sphere(rad, 32, 20), m); root.add(hm); heat.push(hm); }
  const NC = 22, carbons = new THREE.InstancedMesh(sphere(0.07, 20, 14), carbonMat(), NC), hydros = new THREE.InstancedMesh(sphere(0.042, 16, 10), hydroMat(), NC * 4);
  root.add(carbons, hydros);
  const seeds = Array.from({ length: NC }, () => [r(), r(), r(), r(), r(), r()]);
  // the transparent shield Mike watches through: a curved glass panel with a glowing rim
  const shield = new THREE.Group();
  const pane = mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.3, 48, 1, true, -0.55, 1.1), new THREE.MeshPhysicalMaterial({ color: "#a8ecff", roughness: 0.05, transparent: true, opacity: 0.16, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); shield.add(pane);
  return { root, top, bottom, heat, heatMats, carbons, hydros, seeds, shield };
};
export type Lab = { root: THREE.Group; beam: THREE.Mesh; sample: THREE.Mesh; sampleGlow: THREE.Mesh; screen: THREE.Group; rings: THREE.Mesh[]; spots: THREE.InstancedMesh; spotSeeds: number[][] };
const lab = (r: () => number): Lab => {
  const root = new THREE.Group();
  const base = mesh(new RoundedBoxGeometry(1.6, 0.3, 0.9, 4, 0.08), glossy("#252b66", 0.35)); base.position.y = 0.15; root.add(base);
  const lip = mesh(new THREE.BoxGeometry(1.5, 0.03, 0.02), emissiveGlow("#5ff2ff", 1.1)); lip.position.set(0, 0.22, 0.455); root.add(lip);
  // the press: a squat metal drum with a round window onto the sample chamber
  const body = mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.7, 64), metal("#c3cbe2", 0.22)); body.position.set(-0.25, 0.65, 0); root.add(body);
  for (const y of [0.34, 0.96]) { const band = mesh(new THREE.TorusGeometry(0.45, 0.035, 12, 64), glossy("#ffc53a", 0.25)); band.rotation.x = Math.PI / 2; band.position.set(-0.25, y, 0); root.add(band); }
  const win = mesh(new THREE.TorusGeometry(0.17, 0.03, 12, 48), glossy("#2a3170", 0.3)); win.position.set(-0.25, 0.65, 0.43); root.add(win);
  const winGlass = mesh(new THREE.CircleGeometry(0.16, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#0b1640"), toneMapped: false })); winGlass.position.set(-0.25, 0.65, 0.425); root.add(winGlass);
  // two little opposed anvils (clear cones) squeezing a glowing sample
  const am = diamondMat(0.3);
  for (const d of [1, -1]) { const an = mesh(new THREE.ConeGeometry(0.06, 0.1, 8), am); an.rotation.z = d > 0 ? Math.PI : 0; an.position.set(-0.25, 0.65 + d * 0.065, 0.44); root.add(an); }
  const sample = mesh(sphere(0.022, 16, 12), emissiveGlow("#fff2b0", 1.6)); sample.position.set(-0.25, 0.65, 0.44); root.add(sample);
  const sampleGlow = mesh(sphere(0.09, 16, 12), halo("#ffd36a", 0.6)); sampleGlow.position.copy(sample.position); root.add(sampleGlow);
  // the beam: an emitter on the right firing a thin glowing ray into the window
  const emitter = mesh(new RoundedBoxGeometry(0.34, 0.24, 0.3, 4, 0.05), glossy("#e9eef7", 0.3)); emitter.position.set(0.55, 0.5, 0.25); root.add(emitter);
  const nozzle = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 24), metal("#8a94b8")); nozzle.rotation.z = Math.PI / 2; nozzle.position.set(0.36, 0.5, 0.25); root.add(nozzle);
  const from = new THREE.Vector3(0.3, 0.5, 0.25), to = sample.position.clone(), beam = bond(from, to, 0.012, emissiveGlow("#ff7eb6", 1.6)); root.add(beam);
  beam.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 16), halo("#ff7eb6", 0.3)));
  // the display: a blank screen on a stand, diffraction rings drawn on it as glowing circles
  const screen = new THREE.Group(); screen.position.set(0.3, 1.35, -0.25); root.add(screen);
  const frame = mesh(new RoundedBoxGeometry(1.1, 0.8, 0.06, 4, 0.04), glossy("#e9eef7", 0.3)); screen.add(frame);
  const glassS = mesh(new THREE.PlaneGeometry(0.98, 0.68), new THREE.MeshBasicMaterial({ color: new THREE.Color("#0a1238"), toneMapped: false })); glassS.position.z = 0.032; screen.add(glassS);
  const stand = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 12), metal("#c3cbe2")); stand.position.set(0, -0.55, -0.02); screen.add(stand);
  const rings: THREE.Mesh[] = [];
  [0.07, 0.12, 0.17, 0.22, 0.27].forEach((rad, i) => { const m = mesh(new THREE.TorusGeometry(rad, 0.005, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(["#5ff2ff", "#ff7eb6", "#ffd23f", "#9b8cff", "#5ff2ff"][i]).multiplyScalar(1.3), toneMapped: false, transparent: true, opacity: 0.9 })); m.position.z = 0.036; screen.add(m); rings.push(m); });
  const spots = new THREE.InstancedMesh(sphere(0.012, 10, 8), emissiveGlow("#ffffff", 1.5), 40); spots.position.z = 0.04; screen.add(spots);
  const spotSeeds = Array.from({ length: 40 }, () => [Math.floor(r() * 5), r()]);
  return { root, beam, sample, sampleGlow, screen, rings, spots, spotSeeds };
};
export type Scope = { root: THREE.Group; tube: THREE.Group };
const telescope = (): Scope => {
  const root = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, leg = bond(new THREE.Vector3(0, 0.75, 0), new THREE.Vector3(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35), 0.022, metal("#c3cbe2")); root.add(leg); }
  const tube = new THREE.Group(); tube.position.set(0, 0.8, 0); root.add(tube);
  const body = mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.9, 40), glossy("#f2f4fa", 0.25)); body.rotation.x = Math.PI / 2; tube.add(body);
  const band = mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.12, 40), glossy("#17b8ab", 0.25)); band.rotation.x = Math.PI / 2; band.position.z = -0.05; tube.add(band);
  const lens = mesh(new THREE.CircleGeometry(0.1, 32), new THREE.MeshPhysicalMaterial({ color: "#7fdcff", roughness: 0.05, clearcoat: 1, emissive: new THREE.Color("#3fa8ff"), emissiveIntensity: 0.4 })); lens.position.z = -0.451; lens.rotation.y = Math.PI; tube.add(lens);
  const eye = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 20), metal("#2a3170")); eye.rotation.x = Math.PI / 2; eye.position.z = 0.5; tube.add(eye);
  const knob = mesh(sphere(0.05, 16, 12), glossy("#ffc53a", 0.25)); knob.position.set(0, -0.02, 0); root.add(knob); knob.position.y = 0.78;
  return { root, tube };
};
export type Umbrella = { root: THREE.Group; canopy: THREE.Group; tips: THREE.Mesh[] };
const umbrella = (): Umbrella => {
  const root = new THREE.Group(), canopy = new THREE.Group(); canopy.position.y = 0.7; root.add(canopy);
  const cols = ["#ff7eb6", "#ffd23f", "#9b8cff", "#5ff2ff"];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.MeshPhysicalMaterial({ color: cols[i % 4], roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide, emissive: new THREE.Color(cols[i % 4]), emissiveIntensity: 0.35 });
    canopy.add(mesh(new THREE.SphereGeometry(0.62, 12, 16, (i / 8) * Math.PI * 2, Math.PI / 4, 0, 1.15), m));
  }
  const tips: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, t = mesh(sphere(0.035, 12, 8), emissiveGlow("#fff2b0", 1.5)); t.position.set(-Math.cos(a) * 0.62 * Math.sin(1.15), 0.62 * Math.cos(1.15), Math.sin(a) * 0.62 * Math.sin(1.15)); canopy.add(t); tips.push(t); }
  const finial = mesh(sphere(0.04, 12, 8), glossy("#ffc53a", 0.2)); finial.position.y = 0.63; canopy.add(finial);
  canopy.add(mesh(sphere(0.9, 24, 16), halo("#ffb6e0", 0.12)));
  const shaft = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.95, 12), metal("#d9dee6")); shaft.position.y = 0.6; root.add(shaft);
  const hook = mesh(new THREE.TorusGeometry(0.06, 0.018, 10, 24, Math.PI), glossy("#2a3170", 0.3)); hook.position.set(0.06, 0.13, 0); hook.rotation.z = Math.PI; root.add(hook);
  return { root, canopy, tips };
};
export type Props = {
  all: THREE.Group; pod: THREE.Group; projector: THREE.Group; molecule: Methane; chamber: Chamber; lattice: Lattice; gem: THREE.Mesh; holoGem: THREE.Group;
  gems: THREE.InstancedMesh; gemSeeds: number[][]; flow: THREE.Points; lab: Lab; scope: Scope; bubble: THREE.Group; umbrella: Umbrella; burst: THREE.InstancedMesh; sparkles: THREE.Group;
};
const star5 = (outer = 0.1, inner = 0.045, depth = 0.03) => {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? inner : outer; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.3, bevelSize: depth * 0.3, bevelSegments: 2 }); g.center(); return g;
};
const buildProps = (r: () => number, dot: THREE.Texture): Props => {
  const all = new THREE.Group();
  // observation pod: a clear glass bubble on a teal collar with a little thruster glow behind
  const pod = new THREE.Group(); all.add(pod);
  const glass = mesh(sphere(0.78, 64, 40), new THREE.MeshPhysicalMaterial({ color: "#bdf4ff", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = 0.5; pod.add(glass);
  const collar = mesh(new THREE.TorusGeometry(0.62, 0.09, 20, 96), glossy("#17b8ab", 0.25)); collar.rotation.x = Math.PI / 2; pod.add(collar);
  const base = mesh(sphere(0.6, 48, 24), glossy("#e9eef7", 0.3)); base.scale.set(1, 0.32, 1); base.position.y = -0.06; pod.add(base);
  const jet = mesh(sphere(0.18, 16, 12), emissiveGlow("#7fe7ff", 1.5)); jet.position.set(0, 0.05, -0.68); pod.add(jet);
  const jetGlow = mesh(sphere(0.45, 16, 12), halo("#5fdcff", 0.4)); jetGlow.position.copy(jet.position); pod.add(jetGlow);
  // hologram projector: a glowing disc with a soft cone of light
  const projector = new THREE.Group(); all.add(projector);
  const disc = mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.08, 64), glossy("#1d2458", 0.3)); projector.add(disc);
  const ring = mesh(new THREE.TorusGeometry(0.4, 0.02, 10, 96), emissiveGlow("#5ff2ff", 1.3)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.045; projector.add(ring);
  const cone = mesh(new THREE.CylinderGeometry(0.55, 0.38, 1.3, 48, 1, true), new THREE.MeshBasicMaterial({ color: "#5ff2ff", transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); cone.position.y = 0.7; projector.add(cone);
  const molecule = methane(); all.add(molecule.root);
  const ch = chamber(r); all.add(ch.root, ch.shield);
  const lat = lattice(); all.add(lat.root);
  const gem = mesh(diamondGeo(), diamondMat(0.2)); all.add(gem);
  gem.add(mesh(sphere(1.1, 24, 16), halo("#9fefff", 0.18)));
  // the hologram diamond of the finale: a glowing faceted gem inside a ring of light
  const holoGem = new THREE.Group(); all.add(holoGem);
  holoGem.add(mesh(diamondGeo(), new THREE.MeshPhysicalMaterial({ color: "#bff6ff", roughness: 0.05, clearcoat: 1, iridescence: 1, flatShading: true, transparent: true, opacity: 0.75, emissive: new THREE.Color("#5ff2ff"), emissiveIntensity: 0.55, envMapIntensity: 2.4 })));
  holoGem.add(new THREE.LineSegments(new THREE.EdgesGeometry(diamondGeo(), 1), new THREE.LineBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(1.4), toneMapped: false })));
  const hr = mesh(new THREE.TorusGeometry(0.75, 0.015, 8, 96), emissiveGlow("#5ff2ff", 1.4)); hr.rotation.x = Math.PI / 2 - 0.25; hr.position.y = -0.45; holoGem.add(hr);
  holoGem.add(mesh(sphere(1.0, 24, 16), halo("#5ff2ff", 0.22)));
  // many small diamonds (falling, sinking, swirling: placed per shot)
  const NG = 70, gems = new THREE.InstancedMesh(diamondGeo(), diamondMat(0.35), NG); all.add(gems);
  const gemSeeds = Array.from({ length: NG }, () => [r(), r(), r(), r(), r()]);
  // the dense flowing interior: drifting luminous specks
  const NF = 900, fp = new Float32Array(NF * 3); for (let i = 0; i < NF; i++) fp.set([(r() - 0.5) * 8, (r() - 0.5) * 12, (r() - 0.5) * 6 - 1], i * 3);
  const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(fp, 3));
  const flow = new THREE.Points(fg, new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, map: dot, color: "#8fdcff", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); all.add(flow);
  const lb = lab(r); all.add(lb.root);
  const scope = telescope(); all.add(scope.root);
  // the thought bubble: a big glass bubble with a fresnel rim and three small ones trailing down
  const bubble = new THREE.Group(); all.add(bubble);
  const bMat = atmosphere("#cfe8ff", 2.0, 1.6), bFill = new THREE.MeshBasicMaterial({ color: "#2a3a8a", transparent: true, opacity: 0.35, depthWrite: false });
  bubble.add(mesh(sphere(1, 48, 32), bFill), mesh(sphere(1, 48, 32), bMat));
  for (const [x, y, s] of [[-0.75, -1.05, 0.2], [-1.0, -1.38, 0.13], [-1.18, -1.62, 0.08]] as const) { const sb = mesh(sphere(s, 24, 16), bMat); sb.position.set(x, y, 0.2); bubble.add(sb); }
  const umb = umbrella(); all.add(umb.root);
  // the burst: coloured stars that fly out from a point
  const bc = ["#ffd23f", "#ff7eb6", "#62f4ff", "#9b8cff", "#7dff9a", "#ff9a5a"], NB = 140;
  const burst = new THREE.InstancedMesh(star5(0.07, 0.03, 0.025), new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 1, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25 }), NB);
  const seeds: number[][] = []; const c = new THREE.Color();
  for (let i = 0; i < NB; i++) { seeds.push([r(), r(), r(), r(), r()]); burst.setColorAt(i, c.set(bc[i % bc.length])); }
  burst.userData.seeds = seeds; all.add(burst);
  const sparkles = new THREE.Group(); all.add(sparkles);
  const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
  const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#f2fbff", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); const h2 = mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#bdefff", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.add(h2); sparkles.add(s); }
  return { all, pod, projector, molecule, chamber: ch, lattice: lat, gem, holoGem, gems, gemSeeds, flow, lab: lb, scope, bubble, umbrella: umb, burst, sparkles };
};

// ---------------------------------------------------------------- hologram Mike: a cyan fresnel glow with scanlines
const holoMaterial = () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 } },
  vertexShader: "varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vY = wp.y; vec4 mv = viewMatrix * wp; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform float uT; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0); float scan = 0.75 + 0.25 * sin(vY * 140.0 - uT * 6.0); vec3 c = vec3(0.35, 0.95, 1.0) * (0.35 + 1.4 * f) * scan; gl_FragColor = vec4(c, 0.35 + 0.6 * f); }",
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
});
export const setHolo = (w: World, on: boolean, t = 0) => {
  (w.holoMat.uniforms.uT as { value: number }).value = t;
  w.mike.rig.root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || m === w.mike.shadow) return;
    if (m.userData.orig === undefined) m.userData.orig = m.material;
    m.material = on ? w.holoMat : m.userData.orig; m.castShadow = !on;
  });
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight;
  stars: THREE.Group; mike: Mike; neptune: Planet; uranus: Planet; cut: Cutaway; miniCut: Cutaway; props: Props; dot: THREE.Texture; holoMat: THREE.ShaderMaterial };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.8); key.position.set(5, 6, 6); scene.add(key, key.target);
  softShadows(key, { size: 4, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#c79bff", 2.4); rimA.position.set(-6, 3, -6); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.8); rimB.position.set(6, 2, -6); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#9fb6ff", "#24305a", 0.75); scene.add(fill);
  const dot = dotTexture(), r = rand(47);
  const stars = new THREE.Group(); scene.add(stars);
  for (const [n, size, op] of [[2200, 2.2, 0.75], [600, 3.6, 0.9], [120, 6.0, 1]] as const) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), cc = new THREE.Color();
    for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), R = 160; pos.set([Math.cos(a) * s * R, u * R, Math.sin(a) * s * R], i * 3); cc.set(["#ffffff", "#fff1c9", "#cfe0ff", "#d6f6ff"][Math.floor(r() * 4)]); col.set([cc.r, cc.g, cc.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    stars.add(new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, map: dot, vertexColors: true, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  }
  const nt = neptuneTexture(), lt = layerTexture();
  const neptune = planet(nt, "#5fa8ff", { rough: 0.65 });
  const uranus = planet(uranusTexture(), "#a8f4ff", { rough: 0.6, tilt: 1.71, rings: true });
  const cut = cutaway(nt, lt), miniCut = cutaway(nt, lt);
  scene.add(neptune.root, uranus.root, cut.root, miniCut.root);
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const props = buildProps(r, dot); scene.add(props.all);
  props.bubble.add(miniCut.root);
  return { scene, key, rimA, rimB, fill, stars, mike, neptune, uranus, cut, miniCut, props, dot, holoMat: holoMaterial() };
};

/** hide everything that belongs to a shot; each shot turns on what it uses */
export const showOnly = (w: World, names: string[]) => {
  const on = new Set(names), p = w.props;
  const objs: Record<string, THREE.Object3D> = { neptune: w.neptune.root, uranus: w.uranus.root, cut: w.cut.root, miniCut: w.miniCut.root, mike: w.mike.rig.root,
    pod: p.pod, projector: p.projector, molecule: p.molecule.root, chamber: p.chamber.root, shield: p.chamber.shield, lattice: p.lattice.root, gem: p.gem, holoGem: p.holoGem,
    gems: p.gems, flow: p.flow, lab: p.lab.root, scope: p.scope.root, bubble: p.bubble, umbrella: p.umbrella.root, burst: p.burst, sparkles: p.sparkles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
