// THE CLOUD'S WORLD. Characters, props and sets of "A Cloud Can Weigh 500,000 Kilograms!", built once
// (memo) and posed from the frame alone by the shots in cloud.ts.
//
//   Mike       the same little teal robot (buildMike), about a metre tall: the cubic-metre box is his size.
//   Meadow     a sunny, gently rolling meadow: instanced grass and flowers, instanced trees, far hills.
//   Cumulus    fair-weather clouds as the textbooks draw them: a flat, shadowed base where the rising air
//              condenses, and cauliflower towers above. Built from lumpy puffs merged into one mesh and
//              shaded by height (grey-blue underneath, sunlit white on top). One is shaped like an elephant.
//   Elephants  cartoon African elephants (big ears, a trunk that curls, four pillar legs with toenails),
//              grey-lavender. Five full size for the parade, twelve minis piled on the scale pan.
//   Balance    a giant brass beam balance: plinth, column, beam on a pivot with a needle and dial, two pans
//              that hang level on three rods.
//   Droplets   cloud droplets are spheres (surface tension keeps them round); the large falling raindrop is
//              drawn as the familiar cartoon teardrop.
//   Box, grid  a transparent cubic metre with faint mist; a translucent cubic-kilometre grid of lines.
//   Lab        a fantasy lab floor with glowing pillars, a glass collection tank that fills with glowing water.
//   Air        translucent ribbons of rising warm air spiralling up into the cloud base.
//   Rain       falling streaks, puddle ripples, a red and yellow umbrella, and a rainbow afterwards.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { noise3 } from "./cleoWorld";

const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const glass = (opacity = 0.16) => new THREE.MeshPhysicalMaterial({ color: "#e6f8ff", roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });
export const waterMat = () => new THREE.MeshPhysicalMaterial({ color: "#cdeeff", roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.82, emissive: new THREE.Color("#4aa8ff"), emissiveIntensity: 0.18, envMapIntensity: 1.8 });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const shadowAll = (o: THREE.Object3D, receive = true) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = receive; } });
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, s = 10) => {
  const g = mesh(cyl(r, r, a.distanceTo(b), s), m); g.position.copy(a).add(b).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize()); return g;
};
const sm = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** a tube that tapers from r0 to r1 along its curve */
const taperTube = (curve: THREE.Curve<THREE.Vector3>, segs: number, r0: number, r1: number, radial = 16) => {
  const g = new THREE.TubeGeometry(curve, segs, 1, radial, false), p = g.getAttribute("position"), c = v3(), q = v3();
  for (let i = 0; i <= segs; i++) { curve.getPointAt(i / segs, c); const r = r0 + (r1 - r0) * (i / segs); for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; q.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, q.x, q.y, q.z); } }
  g.computeVertexNormals(); return g;
};
const dotTexture = () => {
  const s = 64, data = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const rr = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2), a = Math.max(0, 1 - rr) ** 1.6; data.set([255, 255, 255, Math.round(255 * a)], (y * s + x) * 4); }
  const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};
const fresnel = (color: THREE.ColorRepresentation, power = 2.4, strength = 1.2) => new THREE.ShaderMaterial({
  uniforms: { uColor: { value: new THREE.Color(color) }, uPow: { value: power }, uK: { value: strength } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 uColor; uniform float uPow; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow); gl_FragColor = vec4(uColor * f * uK, f); }",
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
});

// ---------------------------------------------------------------- the meadow
/** flat where the characters stand (radius 9 around the origin), rolling beyond */
export const groundY = (x: number, z: number) => { const d = Math.hypot(x, z), k = sm((d - 9) / 22); return k * (0.9 * Math.sin(x * 0.07 + 1.3) * Math.cos(z * 0.06) + 0.6 * Math.sin(z * 0.11 + x * 0.05) + 0.4); };
export type Meadow = { root: THREE.Group; ground: THREE.Mesh; groundMat: THREE.MeshStandardMaterial; grass: THREE.InstancedMesh; flowers: THREE.InstancedMesh; trees: THREE.Group; hills: THREE.Group; puddles: THREE.Mesh[] };
const buildMeadow = (r: () => number): Meadow => {
  const root = new THREE.Group();
  const gg = new THREE.PlaneGeometry(700, 700, 220, 220); gg.rotateX(-Math.PI / 2);
  { const p = gg.getAttribute("position"), col = new Float32Array(p.count * 3), a = new THREE.Color("#5cc63e"), b = new THREE.Color("#a5d86a"), d = new THREE.Color("#2f9a35"), t = new THREE.Color(), n = noise3(8);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundY(x, z)); const far = Math.min(1, Math.hypot(x, z) / 140); t.copy(a).lerp(b, far * 0.75).lerp(d, 0.35 * n(x * 0.05, 0, z * 0.05, 3)); col.set([t.r, t.g, t.b], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals(); }
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const ground = mesh(gg, groundMat); ground.receiveShadow = true; root.add(ground);
  const blade = new THREE.ConeGeometry(0.022, 0.13, 4, 1); blade.translate(0, 0.065, 0);
  const NG = 6500, grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ roughness: 0.8 }), NG), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < NG; i++) {
    const rad = 0.5 + Math.pow(r(), 1.2) * 30, a = r() * TAU, x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    e.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); q.setFromEuler(e); const s = 0.6 + r() * 0.9;
    m.compose(v3(x, groundY(x, z) - 0.02, z), q, v3(s, s * (0.8 + r() * 0.7), s)); grass.setMatrixAt(i, m); grass.setColorAt(i, c.set("#2f9a35").lerp(new THREE.Color("#a6e05a"), r() * 0.8));
  }
  grass.receiveShadow = true; root.add(grass);
  const petal = new THREE.IcosahedronGeometry(0.06, 1), NF = 1000, flowers = new THREE.InstancedMesh(petal, new THREE.MeshPhysicalMaterial({ roughness: 0.5, sheen: 0.5 }), NF), fc = ["#ff7eb6", "#ffd84d", "#ffffff", "#b58cff", "#ff9a5a", "#6fd3ff"];
  for (let i = 0; i < NF; i++) { const rad = 1.2 + Math.pow(r(), 1.3) * 24, a = r() * TAU, x = Math.cos(a) * rad, z = Math.sin(a) * rad, s = 0.7 + r() * 0.8; m.compose(v3(x, groundY(x, z) + 0.22 * s, z), q.identity(), v3(s, s * 0.7, s)); flowers.setMatrixAt(i, m); flowers.setColorAt(i, c.set(fc[Math.floor(r() * fc.length)])); }
  root.add(flowers);
  // trees, instanced: trunks and leafy blobs
  const trees = new THREE.Group(); root.add(trees);
  const NT = 150, trunkG = cyl(0.12, 0.2, 1.6, 10); trunkG.translate(0, 0.8, 0);
  const trunks = new THREE.InstancedMesh(trunkG, satin("#7a5233", 0.8), NT), blobs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), satin("#ffffff", 0.75), NT * 5);
  for (let i = 0; i < NT; i++) {
    let x = 0, z = 0; do { const a = r() * TAU, d = i < 40 ? 16 + r() * 26 : 42 + r() * 150; x = Math.cos(a) * d; z = Math.sin(a) * d; } while (Math.abs(x) < 7 && z > -4);
    const s = 0.9 + r() * 1.1, y = groundY(x, z); m.compose(v3(x, y, z), q.setFromEuler(e.set(0, r() * 6, 0)), v3(s, s, s)); trunks.setMatrixAt(i, m);
    const leaf = new THREE.Color("#3fae45").lerp(new THREE.Color(r() < 0.5 ? "#8bd34a" : "#1f8a4a"), r());
    for (let k = 0; k < 5; k++) { const bs = (0.65 + r() * 0.35) * s; m.compose(v3(x + (r() - 0.5) * 1.1 * s, y + (1.9 + r() * 0.9) * s, z + (r() - 0.5) * 1.1 * s), q.identity(), v3(bs, bs, bs)); blobs.setMatrixAt(i * 5 + k, m); blobs.setColorAt(i * 5 + k, leaf.clone().offsetHSL(0, 0, (r() - 0.5) * 0.08)); }
  }
  trunks.castShadow = true; blobs.castShadow = true; trees.add(trunks, blobs);
  const hills = new THREE.Group(); root.add(hills);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + r() * 0.2, d = 190 + r() * 60, hill = mesh(sphere(40 + r() * 30, 48, 24), satin(new THREE.Color("#5fb84a").lerp(new THREE.Color("#9fd36b"), r()), 0.9)); hill.scale.y = 0.38; hill.position.set(Math.cos(a) * d, -6, Math.sin(a) * d); hills.add(hill); }
  const puddles: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const pd = mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshPhysicalMaterial({ color: "#9cc6e8", roughness: 0.05, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.8 })); pd.rotation.x = -Math.PI / 2; root.add(pd); puddles.push(pd); }
  return { root, ground, groundMat, grass, flowers, trees, hills, puddles };
};

// ---------------------------------------------------------------- cumulus clouds
type Puff = { c: THREE.Vector3; s: number };
/** puffs in a dome: a wide flat base and cauliflower towers */
const domePuffs = (r: () => number, n: number, rx: number, rz: number, h: number): Puff[] => {
  const out: Puff[] = [];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()), x = Math.cos(a) * d * rx, z = Math.sin(a) * d * rz, dome = 1 - d * d;
    const y = h * (0.12 + 0.88 * dome * (0.55 + 0.45 * r())), s = (0.26 + 0.2 * r()) * Math.min(rx, rz) * (0.6 + 0.55 * dome);
    out.push({ c: v3(x, y, z), s });
  }
  return out;
};
/** merge lumpy puffs into one mesh; flatten the base; shade by height */
const cloudGeometry = (puffs: Puff[], h: number, seed: number) => {
  const n = noise3(seed), gs: THREE.BufferGeometry[] = [];
  for (const p of puffs) {
    const g = sphere(p.s, 22, 16), pos = g.getAttribute("position"), nr = g.getAttribute("normal"), q = v3(), nn = v3();
    for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i).add(p.c); nn.fromBufferAttribute(nr, i); const k = (n(q.x * 0.9 / h * 4, q.y * 0.9 / h * 4, q.z * 0.9 / h * 4, 3) - 0.5) * p.s * 0.32; q.addScaledVector(nn, k); if (q.y < 0) q.y *= 0.1; pos.setXYZ(i, q.x, q.y, q.z); }
    g.deleteAttribute("uv"); gs.push(g);
  }
  const g = mergeGeometries(gs)!; g.computeVertexNormals();
  const pos = g.getAttribute("position"), col = new Float32Array(pos.count * 3), lo = new THREE.Color("#93a6c4"), mid = new THREE.Color("#e9eff9"), hi = new THREE.Color("#ffffff"), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const t = pos.getY(i) / h; c.copy(lo).lerp(mid, sm(t / 0.35)).lerp(hi, sm((t - 0.35) / 0.4)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
};
export const cloudMaterial = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, emissive: new THREE.Color("#dfe9ff"), emissiveIntensity: 0.16 });
/** an elephant drawn in puffs (facing +x): body, head, trunk, ears, legs, tail */
const elephantPuffs = (r: () => number): Puff[] => {
  const out: Puff[] = [], add = (x: number, y: number, z: number, s: number, j = 0.1) => out.push({ c: v3(x + (r() - 0.5) * j, y + (r() - 0.5) * j, z + (r() - 0.5) * j), s });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; add(Math.cos(a) * 1.5, 2.1 + Math.sin(a) * 0.75, (r() - 0.5) * 0.6, 0.7 + r() * 0.2); }
  add(0, 2.2, 0, 1.1); add(-0.6, 2.4, 0.2, 0.9); add(0.6, 2.3, -0.2, 0.9);
  add(2.0, 2.6, 0, 0.75); add(2.3, 2.9, 0.1, 0.55);                                              // head
  for (let i = 0; i < 6; i++) { const t = i / 5; add(2.65 + 0.25 * Math.sin(t * 2.4), 2.3 - t * 1.4, 0, 0.32 - 0.14 * t, 0.02); }   // trunk
  add(2.85, 0.9, 0, 0.16, 0.02);
  add(1.55, 2.8, 0.55, 0.55); add(1.5, 2.4, 0.7, 0.5);                                           // ear
  for (const [x, z] of [[-1, -0.3], [-0.85, 0.35], [0.9, -0.3], [1.05, 0.35]]) { add(x, 0.95, z, 0.34, 0.04); add(x, 0.45, z, 0.32, 0.04); }   // legs
  add(-1.75, 2.0, 0, 0.18, 0.02); add(-1.95, 1.7, 0, 0.14, 0.02);                                // tail
  return out;
};

// ---------------------------------------------------------------- elephants
export type Elephant = { root: THREE.Group; body: THREE.Group; legs: THREE.Group[]; trunk: THREE.Group; ears: THREE.Group[]; tail: THREE.Group };
const elephantKit = () => {
  const skin = satin("#a4a9c0", 0.68), dark = glossy("#1b1e33", 0.18), white = glossy("#fff8ea", 0.3), pink = satin("#f4a3bd", 0.6), shine = halo("#ffffff", 0.9);
  const bodyG = sphere(1, 48, 32), headG = sphere(0.66, 48, 32), earG = sphere(1, 32, 20), legG = cyl(0.3, 0.33, 1.08, 20), footG = cyl(0.35, 0.35, 0.12, 20), nailG = sphere(0.075, 12, 8), eyeG = sphere(0.085, 20, 14), hiG = sphere(0.026, 8, 6), blushG = new THREE.CircleGeometry(0.11, 24);
  legG.translate(0, -0.54, 0); footG.translate(0, -1.02, 0);
  const trunkCurve = new THREE.CatmullRomCurve3([v3(0, 0, 0), v3(0, -0.18, 0.22), v3(0, -0.6, 0.32), v3(0, -0.98, 0.26), v3(0, -1.14, 0.38), v3(0, -1.05, 0.52)]);
  const trunkG = taperTube(trunkCurve, 48, 0.22, 0.09), tipG = sphere(0.1, 16, 12);
  const tuskG = new THREE.ConeGeometry(0.06, 0.34, 12); tuskG.rotateX(Math.PI / 2 + 0.6); tuskG.translate(0, -0.08, 0.14);
  const tailCurve = new THREE.CatmullRomCurve3([v3(0, 0, 0), v3(0, -0.25, -0.12), v3(0, -0.6, -0.14)]), tailG = taperTube(tailCurve, 16, 0.05, 0.03, 8), tuftG = sphere(0.08, 12, 8);
  return (): Elephant => {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const torso = mesh(bodyG, skin); torso.scale.set(0.95, 0.86, 1.28); torso.position.y = 1.62; body.add(torso);
    const head = new THREE.Group(); head.position.set(0, 2.05, 1.3); body.add(head);
    head.add(mesh(headG, skin));
    const trunk = new THREE.Group(); trunk.position.set(0, -0.12, 0.5); head.add(trunk); trunk.add(mesh(trunkG, skin)); const tip = mesh(tipG, skin); tip.position.set(0, -1.05, 0.52); trunk.add(tip);
    const ears: THREE.Group[] = [];
    for (const s of [-1, 1]) {
      const ear = new THREE.Group(); ear.position.set(0.5 * s, 0.05, -0.1); ear.rotation.y = 0.35 * s; head.add(ear);
      const e1 = mesh(earG, skin); e1.scale.set(0.52, 0.62, 0.08); e1.position.set(0.3 * s, -0.06, -0.08); ear.add(e1);
      const e2 = mesh(earG, pink); e2.scale.set(0.38, 0.47, 0.03); e2.position.set(0.32 * s, -0.08, -0.02); ear.add(e2);
      ears.push(ear);
      const eye = mesh(eyeG, dark); eye.position.set(0.26 * s, 0.16, 0.58); head.add(eye);
      const hi = mesh(hiG, shine); hi.position.set(0.28 * s, 0.2, 0.66); head.add(hi);
      const tusk = mesh(tuskG, white); tusk.position.set(0.22 * s, -0.3, 0.46); head.add(tusk);
      const bl = mesh(blushG, pink); bl.position.set(0.42 * s, -0.08, 0.44); bl.rotation.set(-0.1, 0.75 * s, 0); head.add(bl);
    }
    const legs: THREE.Group[] = [];
    for (const [x, z] of [[-0.5, 0.72], [0.5, 0.72], [-0.5, -0.72], [0.5, -0.72]]) {
      const leg = new THREE.Group(); leg.position.set(x, 1.1, z); body.add(leg); leg.add(mesh(legG, skin)); leg.add(mesh(footG, skin));
      for (const k of [-1, 0, 1]) { const n = mesh(nailG, white); n.scale.set(1, 0.8, 0.6); n.position.set(k * 0.15, -1.0, 0.3); leg.add(n); }
      legs.push(leg);
    }
    const tail = new THREE.Group(); tail.position.set(0, 1.75, -1.22); body.add(tail); tail.add(mesh(tailG, skin)); const tuft = mesh(tuftG, dark); tuft.position.set(0, -0.64, -0.14); tail.add(tuft);
    shadowAll(root);
    return { root, body, legs, trunk, ears, tail };
  };
};
/** an amble: diagonal legs swing together; the body bobs, the trunk swings, the ears fan */
export const amble = (e: Elephant, ph: number, stride = 0.32) => {
  e.legs.forEach((l, i) => { l.rotation.x = stride * Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)); });
  e.body.position.y = 0.04 * Math.abs(Math.sin(ph)); e.body.rotation.z = 0.025 * Math.sin(ph);
  e.trunk.rotation.x = 0.14 * Math.sin(ph * 0.5); e.trunk.rotation.z = 0.12 * Math.sin(ph * 0.5 + 1);
  e.ears.forEach((ear, i) => { ear.rotation.y = (i ? 1 : -1) * (0.35 + 0.18 * Math.sin(ph * 0.7 + i)); });
  e.tail.rotation.z = 0.3 * Math.sin(ph * 1.3);
};
export const still = (e: Elephant, f: number, seed = 0) => { amble(e, 0, 0); e.trunk.rotation.x = 0.1 * Math.sin(f / 23 + seed); e.ears.forEach((ear, i) => { ear.rotation.y = (i ? 1 : -1) * (0.35 + 0.12 * Math.sin(f / 17 + seed + i)); }); e.tail.rotation.z = 0.3 * Math.sin(f / 11 + seed); };

// ---------------------------------------------------------------- the balance
export type Balance = { root: THREE.Group; beam: THREE.Group; hangers: THREE.Group[]; loads: THREE.Group[]; set: (tilt: number) => void };
const PIV = 3.3, ARM = 2.6, DROP = 1.85;
const buildBalance = (): Balance => {
  const root = new THREE.Group(), brass = metal("#e2b25a", 0.22), teal = glossy("#17b8ab", 0.25), navy = glossy("#1b2550", 0.3);
  const plinth = mesh(cyl(1.0, 1.25, 0.32, 48), teal); plinth.position.y = 0.16; root.add(plinth);
  const ring = mesh(new THREE.TorusGeometry(1.06, 0.04, 10, 64), brass); ring.rotation.x = Math.PI / 2; ring.position.y = 0.32; root.add(ring);
  const col = mesh(cyl(0.12, 0.16, PIV - 0.3, 24), brass); col.position.y = 0.3 + (PIV - 0.3) / 2; root.add(col);
  const dial = mesh(new THREE.TorusGeometry(0.75, 0.035, 10, 64, Math.PI * 0.5), brass); dial.position.set(0, PIV, -0.12); dial.rotation.z = Math.PI * 0.25; root.add(dial);
  const face = mesh(new THREE.CircleGeometry(0.74, 48, Math.PI * 0.25, Math.PI * 0.5), navy); face.position.set(0, PIV, -0.14); root.add(face);
  for (let i = -3; i <= 3; i++) { const a = Math.PI / 2 + i * 0.1, t = mesh(rbox(0.025, i ? 0.1 : 0.18, 0.02, 0.008), emissiveGlow(i ? "#9fe6ff" : "#ffd23f", 1.4)); t.position.set(Math.cos(a) * 0.62, PIV + Math.sin(a) * 0.62, -0.1); t.rotation.z = a - Math.PI / 2; root.add(t); }
  const beam = new THREE.Group(); beam.position.y = PIV; root.add(beam);
  beam.add(mesh(rbox(ARM * 2 + 0.3, 0.16, 0.2, 0.06), brass));
  const needle = mesh(new THREE.ConeGeometry(0.05, 0.7, 12), emissiveGlow("#ffd23f", 1.3)); needle.position.y = 0.35; beam.add(needle);
  const hub = mesh(sphere(0.2, 32, 20), teal); root.add(hub); hub.position.y = PIV;
  for (const s of [-1, 1]) { const k = mesh(sphere(0.12, 20, 14), brass); k.position.x = s * (ARM + 0.15); beam.add(k); }
  const hangers: THREE.Group[] = [], loads: THREE.Group[] = [];
  const bowl = new THREE.LatheGeometry([v3(0.001, -0.12), v3(0.7, -0.12), v3(1.05, -0.04), v3(1.18, 0.1), v3(1.16, 0.13)].map((p) => new THREE.Vector2(p.x, p.y)), 64);
  for (const s of [-1, 1]) {
    const h = new THREE.Group(); root.add(h);
    const hook = mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 24), brass); h.add(hook);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; h.add(rod(v3(0, -0.06, 0), v3(Math.cos(a) * 1.08, -DROP + 0.1, Math.sin(a) * 1.08), 0.014, brass, 6)); }
    const pan = mesh(bowl, brass); pan.material = metal("#e2b25a", 0.2); (pan.material as THREE.Material).side = THREE.DoubleSide; pan.position.y = -DROP; h.add(pan);
    const load = new THREE.Group(); load.position.y = -DROP - 0.06; h.add(load);
    hangers.push(h); loads.push(load); void s;
  }
  shadowAll(root);
  const set = (tilt: number) => {
    beam.rotation.z = tilt;
    hangers.forEach((h, i) => { const s = i ? 1 : -1; h.position.set(s * ARM * Math.cos(tilt) + s * 0.15 * Math.cos(tilt), PIV + s * (ARM + 0.15) * Math.sin(tilt), 0); });
  };
  set(0);
  return { root, beam, hangers, loads, set };
};

// ---------------------------------------------------------------- small props
const buildPod = () => {
  const pod = new THREE.Group();
  const collar = mesh(new THREE.TorusGeometry(0.62, 0.09, 20, 96), glossy("#17b8ab", 0.25)); collar.rotation.x = Math.PI / 2; pod.add(collar);
  const base = mesh(sphere(0.6, 48, 24), glossy("#e9eef7", 0.3)); base.scale.set(1, 0.32, 1); base.position.y = -0.06; pod.add(base);
  const jet = mesh(sphere(0.3, 24, 16), halo("#62f4ff", 0.5)); jet.scale.set(1.4, 0.4, 1.4); jet.position.y = -0.22; pod.add(jet);
  const dome = mesh(sphere(0.66, 48, 32, ), glass(0.12)); dome.scale.set(1, 1.25, 1); dome.position.y = 0.0; pod.add(dome);
  const rim = mesh(sphere(0.67, 48, 32), fresnel("#9fe6ff", 2.6, 1.1)); rim.scale.set(1, 1.25, 1); pod.add(rim);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, l = mesh(sphere(0.035, 10, 8), emissiveGlow(i % 2 ? "#ffd23f" : "#62f4ff", 1.6)); l.position.set(Math.cos(a) * 0.62, 0.0, Math.sin(a) * 0.62); pod.add(l); }
  return pod;
};
/** a 1 m cube: glass faces, glowing edges, faint mist; the inset is a round lens with one enlarged droplet */
export type CubeBox = { root: THREE.Group; mist: THREE.Points; inset: THREE.Group; drop: THREE.Mesh; leader: THREE.Mesh; mote: THREE.Mesh };
const buildBox = (r: () => number, dot: THREE.Texture, water: THREE.Material): CubeBox => {
  const root = new THREE.Group(), edge = emissiveGlow("#8ff3ff", 1.4);
  const faces = mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial({ color: "#bff4ff", roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1 })); faces.position.y = 0.5; root.add(faces);
  const C = [-0.5, 0.5];
  for (const a of C) for (const b of C) { root.add(rod(v3(a, 0, b), v3(a, 1, b), 0.02, edge, 8), rod(v3(-0.5, a + 0.5, b), v3(0.5, a + 0.5, b), 0.02, edge, 8), rod(v3(a, b + 0.5, -0.5), v3(a, b + 0.5, 0.5), 0.02, edge, 8)); }
  for (const a of C) for (const b of C) for (const c of C) { const k = mesh(sphere(0.03, 12, 8), edge); k.position.set(a, b + 0.5, c); root.add(k); }
  const NP = 380, pp = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) pp.set([(r() - 0.5) * 0.94, 0.03 + r() * 0.94, (r() - 0.5) * 0.94], i * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  const mist = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.035, map: dot, color: "#ffffff", transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); root.add(mist);
  const mote = mesh(sphere(0.02, 12, 8), emissiveGlow("#ffffff", 2)); mote.position.set(0.18, 0.62, 0.2); root.add(mote);
  const inset = new THREE.Group(); root.add(inset);
  inset.add(mesh(new THREE.TorusGeometry(0.4, 0.035, 16, 96), metal("#ffd23f", 0.2)));
  const back = mesh(new THREE.CircleGeometry(0.39, 64), new THREE.MeshBasicMaterial({ color: "#20306e", transparent: true, opacity: 0.85, depthWrite: false })); back.position.z = -0.02; inset.add(back);
  const drop = mesh(sphere(0.2, 48, 32), water); drop.position.z = 0.06; inset.add(drop);
  const shine = mesh(sphere(0.045, 12, 8), halo("#ffffff", 0.9)); shine.position.set(-0.07, 0.08, 0.24); inset.add(shine);
  inset.userData.billboard = true;
  const leader = mesh(cyl(0.006, 0.006, 1, 6), halo("#ffe9a8", 0.7)); root.add(leader);
  return { root, mist, inset, drop, leader, mote };
};
/** the cubic-kilometre grid: a unit cube of lines (scaled by the shot), drawn in by `set(k)` */
export type Grid = { root: THREE.Group; set: (k: number) => void; faces: THREE.Mesh };
const buildGrid = (): Grid => {
  const root = new THREE.Group(), n = 10, lines: { a: THREE.Vector3; b: THREE.Vector3; w: number }[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n - 0.5, w = i === 0 || i === n ? 0.006 : 0.0022;
    for (const s of [-0.5, 0.5]) {
      lines.push({ a: v3(t, -0.5, s), b: v3(t, 0.5, s), w }, { a: v3(-0.5, t, s), b: v3(0.5, t, s), w });
      lines.push({ a: v3(s, -0.5, t), b: v3(s, 0.5, t), w }, { a: v3(s, t, -0.5), b: v3(s, t, 0.5), w });
      lines.push({ a: v3(t, s, -0.5), b: v3(t, s, 0.5), w }, { a: v3(-0.5, s, t), b: v3(0.5, s, t), w });
    } }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#8ff3ff", transparent: true, opacity: 0.85, toneMapped: false, fog: false }), lines.length); root.add(im);
  const faces = mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#7fe8ff", transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, fog: false })); root.add(faces);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), X = v3(1, 0, 0);
  const set = (k: number) => {
    lines.forEach((l, i) => { const d = l.b.clone().sub(l.a), len = d.length() * Math.max(0.0001, k); q.setFromUnitVectors(X, d.clone().normalize()); m.compose(l.a.clone().addScaledVector(d, Math.max(0.0001, k) / 2), q, v3(len, l.w, l.w)); im.setMatrixAt(i, m); });
    im.instanceMatrix.needsUpdate = true; (faces.material as THREE.MeshBasicMaterial).opacity = 0.07 * k;
  };
  set(1);
  return { root, set, faces };
};
export type Tank = { root: THREE.Group; set: (level: number) => void };
const buildTank = (): Tank => {
  const root = new THREE.Group(), steel = metal("#c9d3e6", 0.25);
  const wall = mesh(cyl(0.62, 0.62, 1.3, 64).translate(0, 0.65, 0), glass(0.2)); root.add(wall);
  const rimF = mesh(cyl(0.63, 0.63, 1.3, 64).translate(0, 0.65, 0), fresnel("#9fe6ff", 3, 0.9)); root.add(rimF);
  const base = mesh(cyl(0.68, 0.7, 0.1, 64), steel); base.position.y = 0.0; root.add(base);
  const top = mesh(new THREE.TorusGeometry(0.63, 0.04, 12, 64), steel); top.rotation.x = Math.PI / 2; top.position.y = 1.3; root.add(top);
  const waterG = cyl(0.58, 0.58, 1, 64); waterG.translate(0, 0.5, 0);
  const water = mesh(waterG, new THREE.MeshPhysicalMaterial({ color: "#5fd0ff", roughness: 0.1, transparent: true, opacity: 0.78, emissive: new THREE.Color("#1d8cff"), emissiveIntensity: 0.55, clearcoat: 1 })); water.position.y = 0.05; root.add(water);
  const surf = mesh(new THREE.CircleGeometry(0.58, 64), emissiveGlow("#bff4ff", 1.2)); surf.rotation.x = -Math.PI / 2; root.add(surf);
  for (let i = 1; i <= 4; i++) { const t = mesh(rbox(0.14, 0.018, 0.02, 0.006), emissiveGlow("#ffd23f", 1.2)); t.position.set(0, 0.05 + i * 0.25, 0.63); root.add(t); }
  shadowAll(root);
  const set = (level: number) => { const l = Math.max(0.001, level) * 1.15; water.scale.y = l; water.visible = level > 0.002; surf.position.y = 0.05 + l + 0.002; surf.visible = water.visible; };
  set(0);
  return { root, set };
};
export type Lab = { root: THREE.Group; pillars: THREE.Mesh[]; rings: THREE.Mesh[] };
const buildLab = (r: () => number): Lab => {
  const root = new THREE.Group();
  const floor = mesh(new THREE.CircleGeometry(60, 96), new THREE.MeshPhysicalMaterial({ color: "#1a2350", roughness: 0.35, clearcoat: 0.6 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const plat = mesh(cyl(4.2, 4.4, 0.16, 96), glossy("#2b3d86", 0.3)); plat.position.y = 0.08; plat.receiveShadow = true; root.add(plat);
  const rings: THREE.Mesh[] = [];
  for (const rr of [4.3, 6.2]) { const ring = mesh(new THREE.TorusGeometry(rr, 0.035, 10, 160), emissiveGlow("#62f4ff", 1.4)); ring.rotation.x = Math.PI / 2; ring.position.y = rr < 5 ? 0.17 : 0.02; root.add(ring); rings.push(ring); }
  const pillars: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, d = 11 + r() * 3, h = 7 + r() * 5, p = mesh(cyl(0.45, 0.55, h, 24), glossy("#223070", 0.35)); p.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); root.add(p);
    const strip = mesh(cyl(0.47, 0.47, 0.12, 24), emissiveGlow(i % 3 ? "#62f4ff" : "#ffd23f", 1.6)); strip.position.copy(p.position); strip.position.y = h * (0.35 + 0.4 * r()); root.add(strip); pillars.push(strip);
  }
  shadowAll(root);
  return { root, pillars, rings };
};
export type Magnifier = { root: THREE.Group; lens: THREE.Group; inside: THREE.Mesh[] };
const buildMagnifier = (water: THREE.Material): Magnifier => {
  const root = new THREE.Group(), gold = metal("#ffcf5a", 0.2), lens = new THREE.Group(); root.add(lens);
  lens.add(mesh(new THREE.TorusGeometry(0.5, 0.055, 16, 96), gold));
  const disk = mesh(new THREE.CircleGeometry(0.49, 64), new THREE.MeshPhysicalMaterial({ color: "#dff6ff", roughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1 })); lens.add(disk);
  const glint = mesh(new THREE.TorusGeometry(0.4, 0.018, 8, 48, 1.0), halo("#ffffff", 0.7)); glint.rotation.z = 2.0; glint.position.z = 0.02; lens.add(glint);
  const handle = mesh(cyl(0.05, 0.06, 0.6, 16), glossy("#17b8ab", 0.25)); handle.position.set(0.5, -0.62, 0); handle.rotation.z = 0.7; root.add(handle);
  const neck = mesh(cyl(0.07, 0.07, 0.12, 16), gold); neck.position.set(0.33, -0.42, 0); neck.rotation.z = 0.7; root.add(neck);
  const inside: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) { const d = mesh(sphere(1, 24, 16), water); d.position.z = -0.08; lens.add(d); inside.push(d); }
  return { root, lens, inside };
};
/** the cartoon raindrop (a rounded base and a pointed top) */
const teardrop = () => new THREE.LatheGeometry(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI; return new THREE.Vector2(Math.max(0.0001, Math.sin(a) * Math.sin(a / 2) ** 1.2), Math.cos(a) * 1.1); }), 48);
export type Umbrella = { root: THREE.Group };
const buildUmbrella = (): Umbrella => {
  const root = new THREE.Group(), canopy = new THREE.Group(); canopy.position.y = 1.05; root.add(canopy);
  const cols = ["#ff4f6d", "#ffd23f"];
  for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(0.85, 12, 12, (i / 8) * TAU, TAU / 8, 0, Math.PI * 0.42); const p = mesh(g, glossy(cols[i % 2], 0.35)); (p.material as THREE.Material).side = THREE.DoubleSide; p.scale.y = 0.62; canopy.add(p); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, tip = mesh(sphere(0.03, 10, 8), glossy("#ffffff", 0.3)); tip.position.set(Math.cos(a) * 0.85 * Math.sin(Math.PI * 0.42), 0.62 * 0.85 * Math.cos(Math.PI * 0.42), Math.sin(a) * 0.85 * Math.sin(Math.PI * 0.42)); canopy.add(tip); }
  const top = mesh(sphere(0.05, 12, 8), glossy("#ffffff", 0.3)); top.position.y = 0.55; canopy.add(top);
  const shaft = mesh(cyl(0.018, 0.018, 1.15, 10), metal("#d9dee6", 0.25)); shaft.position.y = 0.5; root.add(shaft);
  const hook = mesh(new THREE.TorusGeometry(0.07, 0.024, 10, 24, Math.PI), glossy("#17b8ab", 0.3)); hook.position.set(0.07, -0.07, 0); hook.rotation.z = Math.PI; root.add(hook);
  const grip = mesh(cyl(0.03, 0.03, 0.16, 12), glossy("#17b8ab", 0.3)); grip.position.y = 0.0; root.add(grip);
  shadowAll(root);
  return { root };
};
const rainbowMat = () => new THREE.ShaderMaterial({
  uniforms: { uA: { value: 1 }, uIn: { value: 26 }, uOut: { value: 30 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
  vertexShader: "varying float vR; void main(){ vR = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: `uniform float uA; uniform float uIn; uniform float uOut; varying float vR;
    vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0, 0.0, 1.0); }
    void main(){ float t = (vR-uIn)/(uOut-uIn); float e = smoothstep(0.0,0.12,t)*smoothstep(1.0,0.88,t); gl_FragColor = vec4(hue((1.0-t)*0.78), e*uA*0.55); }`,
});

// ---------------------------------------------------------------- rising air
export type Helix = { cx: number; cz: number; rr: number; a0: number; turns: number; y0: number; y1: number };
export const helixAt = (h: Helix, s: number) => { const a = h.a0 + s * h.turns * TAU, rr = h.rr * (1 - 0.35 * s); return v3(h.cx + Math.cos(a) * rr, h.y0 + (h.y1 - h.y0) * s, h.cz + Math.sin(a) * rr); };
const ribbonMat = () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uK: { value: 1 }, uA: { value: new THREE.Color("#ffd7a0") }, uB: { value: new THREE.Color("#ffffff") } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: `uniform float uT; uniform float uK; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;
    void main(){ float st = 0.5 + 0.5 * sin(vUv.x * 46.0 - uT * 0.32); float edge = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
      float fade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.88, vUv.x); gl_FragColor = vec4(mix(uA, uB, vUv.x), edge * fade * (0.22 + 0.4 * st) * uK); }`,
});
const ribbon = (h: Helix, width: number, mat: THREE.Material) => {
  const n = 240, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, c = helixAt(h, s), a = h.a0 + s * h.turns * TAU, out = v3(Math.cos(a), 0, Math.sin(a)), wd = out.multiplyScalar(Math.cos(0.6)).add(v3(0, Math.sin(0.6), 0)).normalize().multiplyScalar(width * (1 - 0.3 * s) / 2);
    pos.push(c.x - wd.x, c.y - wd.y, c.z - wd.z, c.x + wd.x, c.y + wd.y, c.z + wd.z); uv.push(s, 0, s, 1);
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return mesh(g, mat);
};
export const HELICES: Helix[] = [
  { cx: -1.6, cz: -1.2, rr: 0.9, a0: 0.3, turns: 2.2, y0: 0.1, y1: 15 }, { cx: 1.9, cz: -2.2, rr: 1.1, a0: 2.1, turns: 1.8, y0: 0.1, y1: 15.5 },
  { cx: 0.1, cz: -4.2, rr: 1.3, a0: 4.0, turns: 2.0, y0: 0.1, y1: 15 }, { cx: -3.6, cz: -4.5, rr: 1.0, a0: 1.2, turns: 1.6, y0: 0.1, y1: 14.5 },
  { cx: 3.8, cz: -5.0, rr: 0.9, a0: 5.0, turns: 1.7, y0: 0.1, y1: 14.8 },
];

// ---------------------------------------------------------------- the world
export type Props = { all: THREE.Group; balance: Balance; herd: Elephant[]; herdRoot: THREE.Group; parade: Elephant[]; pod: THREE.Group; box: CubeBox; grid: Grid; tank: Tank; lab: Lab; magnifier: Magnifier;
  bigDrop: THREE.Mesh; streak: THREE.Mesh; drops: THREE.InstancedMesh; glowDrops: THREE.InstancedMesh; umbrella: Umbrella; rain: THREE.InstancedMesh; ripples: THREE.Mesh[]; rainbow: THREE.Mesh;
  air: THREE.Group; ribbonMat: THREE.ShaderMaterial; mist: THREE.Points; sparkles: THREE.Group; funnel: THREE.Group };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; meadow: Meadow; sun: THREE.Mesh; bigCloud: THREE.Mesh; eleCloud: THREE.Mesh; miniCloud: THREE.Mesh; skyClouds: THREE.Group; props: Props; water: THREE.MeshPhysicalMaterial };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#cfe9ff"), 30, 260); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff3d6", 2.6); key.position.set(4, 9, 6); scene.add(key, key.target);
  softShadows(key, { size: 7, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#c79bff", 2.0); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.3); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe8ff", "#6e9a3c", 1.0); scene.add(fill);
  const r = rand(500), dot = dotTexture(), water = waterMat();
  const meadow = buildMeadow(r); scene.add(meadow.root);
  const sun = mesh(sphere(6, 32, 20), emissiveGlow("#fff2c0", 1.6)); sun.add(mesh(sphere(16, 24, 16), halo("#ffd27a", 0.22)), mesh(sphere(30, 24, 16), halo("#ffe9b0", 0.08))); scene.add(sun);
  const cm = cloudMaterial();
  const bigCloud = mesh(cloudGeometry(domePuffs(r, 110, 1.0, 0.8, 0.85), 0.85, 31), cm); scene.add(bigCloud);
  const eleCloud = mesh(cloudGeometry(elephantPuffs(r), 3.2, 32), cm); scene.add(eleCloud);
  const miniCloud = mesh(cloudGeometry(domePuffs(r, 46, 1.0, 0.75, 0.8), 0.8, 33), cm); scene.add(miniCloud);
  const skyClouds = new THREE.Group(); scene.add(skyClouds);
  const skyG = cloudGeometry(domePuffs(r, 40, 1, 0.7, 0.6), 0.6, 34);
  for (let i = 0; i < 7; i++) { const c = mesh(skyG, cm), a = (i / 7) * TAU + 0.4, d = 150 + r() * 60, s = 28 + r() * 20; c.position.set(Math.cos(a) * d, 42 + r() * 20, Math.sin(a) * d); c.scale.set(s, s * (0.8 + r() * 0.4), s); c.rotation.y = r() * 6; skyClouds.add(c); }
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const all = new THREE.Group(); scene.add(all);
  const mk = elephantKit();
  const parade = Array.from({ length: 5 }, () => { const e = mk(); all.add(e.root); return e; });
  const herdRoot = new THREE.Group(), herd = Array.from({ length: 12 }, () => { const e = mk(); herdRoot.add(e.root); return e; });
  const balance = buildBalance(); all.add(balance.root);
  balance.loads[1].add(herdRoot);
  { const spots: [number, number, number][] = [[-0.52, 0, -0.34], [0, 0, -0.38], [0.52, 0, -0.34], [-0.52, 0, 0.36], [0, 0, 0.4], [0.52, 0, 0.36], [-0.27, 0.46, -0.18], [0.27, 0.46, -0.18], [-0.27, 0.46, 0.3], [0.27, 0.46, 0.3], [0, 0.92, -0.05], [0, 0.92, 0.36]];
    herd.forEach((e, i) => { const [x, y, z] = spots[i]; e.root.position.set(x, y, z); e.root.scale.setScalar(0.21); e.root.rotation.y = (r() - 0.5) * 0.7; }); }
  const pod = buildPod(); all.add(pod);
  const box = buildBox(r, dot, water); all.add(box.root);
  const grid = buildGrid(); all.add(grid.root);
  const tank = buildTank(); all.add(tank.root);
  const lab = buildLab(r); all.add(lab.root);
  const magnifier = buildMagnifier(water); all.add(magnifier.root);
  const bigDrop = mesh(teardrop(), water); all.add(bigDrop);
  const streak = mesh(cyl(0.0, 1, 1, 24, ).translate(0, 0.5, 0), halo("#cfeeff", 0.35)); all.add(streak);
  const drops = new THREE.InstancedMesh(sphere(1, 24, 16), water, 500); drops.count = 0; all.add(drops);
  const glowDrops = new THREE.InstancedMesh(sphere(1, 16, 12), emissiveGlow("#8fe8ff", 1.5), 400); glowDrops.count = 0; all.add(glowDrops);
  const umbrella = buildUmbrella(); all.add(umbrella.root);
  const rain = new THREE.InstancedMesh(cyl(0.007, 0.007, 0.42, 4), new THREE.MeshBasicMaterial({ color: "#d6ecff", transparent: true, opacity: 0.55, depthWrite: false }), 900); rain.count = 0; all.add(rain);
  const ripples = Array.from({ length: 16 }, () => { const m = mesh(new THREE.TorusGeometry(1, 0.06, 6, 40), halo("#e8f6ff", 0.5)); m.rotation.x = Math.PI / 2; all.add(m); return m; });
  const rainbow = mesh(new THREE.RingGeometry(26, 30, 160, 1, 0, Math.PI), rainbowMat()); all.add(rainbow);
  const rmat = ribbonMat(), air = new THREE.Group(); all.add(air); for (const h of HELICES) air.add(ribbon(h, 0.9, rmat));
  const NM = 420, mp = new Float32Array(NM * 3); for (let i = 0; i < NM; i++) mp.set([(r() - 0.5) * 30, (r() - 0.5) * 18, -r() * 30 + 4], i * 3);
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const mist = new THREE.Points(mg, new THREE.PointsMaterial({ size: 2.6, map: dot, color: "#ffffff", transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false, fog: false })); all.add(mist);
  const funnel = new THREE.Group(); all.add(funnel);
  const fn = mesh(cyl(0.45, 0.12, 0.6, 32, ).translate(0, -0.3, 0), metal("#c9d3e6", 0.25)); (fn.material as THREE.Material).side = THREE.DoubleSide; funnel.add(fn);
  const fl = mesh(new THREE.TorusGeometry(0.45, 0.03, 8, 48), emissiveGlow("#62f4ff", 1.4)); fl.rotation.x = Math.PI / 2; funnel.add(fl);
  const sparkles = new THREE.Group(); all.add(sparkles);
  const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
  const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); }
  const props: Props = { all, balance, herd, herdRoot, parade, pod, box, grid, tank, lab, magnifier, bigDrop, streak, drops, glowDrops, umbrella, rain, ripples, rainbow, air, ribbonMat: rmat, mist, sparkles, funnel };
  return { scene, key, rimA, rimB, fill, fog, mike, meadow, sun, bigCloud, eleCloud, miniCloud, skyClouds, props, water };
};

export type Name = "mike" | "meadow" | "grass" | "trees" | "hills" | "puddles" | "sun" | "bigCloud" | "eleCloud" | "miniCloud" | "skyClouds" | "balance" | "herd" | "parade" | "pod" | "box" | "grid" | "tank" | "lab"
  | "magnifier" | "bigDrop" | "streak" | "drops" | "glowDrops" | "umbrella" | "rain" | "ripples" | "rainbow" | "air" | "mist" | "sparkles" | "funnel";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props, M = w.meadow;
  const objs: Record<Name, THREE.Object3D | THREE.Object3D[]> = { mike: w.mike.rig.root, meadow: M.root, grass: [M.grass, M.flowers], trees: M.trees, hills: M.hills, puddles: M.puddles, sun: w.sun, bigCloud: w.bigCloud, eleCloud: w.eleCloud, miniCloud: w.miniCloud, skyClouds: w.skyClouds,
    balance: P.balance.root, herd: P.herdRoot, parade: P.parade.map((e) => e.root), pod: P.pod, box: P.box.root, grid: P.grid.root, tank: P.tank.root, lab: P.lab.root, magnifier: P.magnifier.root, bigDrop: P.bigDrop, streak: P.streak,
    drops: P.drops, glowDrops: P.glowDrops, umbrella: P.umbrella.root, rain: P.rain, ripples: P.ripples, rainbow: P.rainbow, air: P.air, mist: P.mist, sparkles: P.sparkles, funnel: P.funnel };
  for (const [k, o] of Object.entries(objs)) for (const x of Array.isArray(o) ? o : [o]) x.visible = on.has(k);
  // the meadow's parts follow the meadow unless named
  if (on.has("meadow")) { for (const k of ["grass", "trees", "hills"] as const) if (!on.has(k)) for (const x of ([] as THREE.Object3D[]).concat(objs[k] as THREE.Object3D)) x.visible = true; }
};
