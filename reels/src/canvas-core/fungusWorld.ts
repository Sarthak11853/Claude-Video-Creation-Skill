// THE HUMONGOUS FUNGUS'S WORLD. Characters and props of "The Humongous Fungus", built once (memo) and posed from the
// frame alone by fungus.ts.
//
//   Forest     a misty Oregon conifer forest floor: moss and needle litter, cartoon conifers (one with sparse, paler
//              needles), logs, rocks, moss mounds, ferns; a clipping plane opens it into a cutaway.
//   Honey      clusters of honey mushrooms (Armillaria): honey-brown caps darker at the centre with small dark scales,
//              cream gills, slender pale stems with a whitish ring, growing in a tuft from one base at a tree's foot.
//   Soil       a cutaway chamber under the clearing: a translucent soil face, layered back wall, roots of three trees,
//              black shoestring-like rhizomorphs (cords) between them, fine cream hyphae, fans on the sick tree's
//              roots, soil grains. The network reveals from a point and can glow (illustrative); cords from tree to
//              tree grow along their length; golden pulses run along the cords.
//   Aerial     a wide forested landscape of instanced conifers with an irregular, patchy amber footprint drawn above the
//              canopy (an illustration, not a map of continuous tissue).
//   Fields     1,350 football pitches (45 x 30) and a miniature forest on the same grid; Mike's observation tower.
//   Macro      giant soil grains and branching, septate hyphae for the pod journey.
//   Lab        a field table, three sample dishes with coloured flags, a map board with three pins, three DNA helices.
//   Time       an hourglass; falling snow or leaves for the seasons.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, field, noise3 } from "./cleoWorld";
import { fresnel } from "./shrimpWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const matte = (color: THREE.ColorRepresentation, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough });
export const haloM = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#d6f6ff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const crinkle = <G extends THREE.BufferGeometry>(g: G, seed: number, amt: number): G => {
  // offsets hashed from the vertex's own place, so split (non-indexed) faces stay joined
  const p = g.getAttribute("position"), hs = (x: number, y: number, z: number, k: number) => { const v = Math.sin(Math.round(x * 1e4) * 0.0127 + Math.round(y * 1e4) * 0.0311 + Math.round(z * 1e4) * 0.0743 + seed * 1.7 + k * 13.1) * 43758.5453; return v - Math.floor(v) - 0.5; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + hs(x, y, z, 0) * amt, y + hs(x, y, z, 1) * amt, z + hs(x, y, z, 2) * amt); }
  g.computeVertexNormals(); return g;
};
/** a tapering tube through points (radius r0 at the start to r1 at the end) */
const tube = (pts: THREE.Vector3[], r0: number, r1: number, segs = 24, radial = 6) => {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, segs, 1, radial, false), p = g.attributes.position, n = g.attributes.normal;
  const ctr = new THREE.Vector3(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) { c.getPointAt(Math.min(1, i / segs), ctr); const r = r0 + (r1 - r0) * (i / segs);
    for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; nn.fromBufferAttribute(n, k); v.copy(ctr).addScaledVector(nn, r); p.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
};
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
const clampByte = (v: number) => Math.max(0, Math.min(255, v));

// ---------------------------------------------------------------- the network material (reveal + glow)
/** an unlit-ish material for roots, cords and threads: shows only within uR of uC, glows with uGlow */
export const netMat = (color: string, glow: string, clip: THREE.Plane[] = []) => {
  const m = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(color) }, uGlowC: { value: new THREE.Color(glow) }, uGlow: { value: 0 }, uC: { value: V(0, 0, 0) }, uR: { value: 1000 }, uT: { value: 0 } },
    clipping: true, clippingPlanes: clip,
    vertexShader: `varying vec3 vW; varying vec3 vN;
      #include <clipping_planes_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `uniform vec3 uCol; uniform vec3 uGlowC; uniform float uGlow; uniform vec3 uC; uniform float uR; uniform float uT; varying vec3 vW; varying vec3 vN;
      #include <clipping_planes_pars_fragment>
      void main(){
        #include <clipping_planes_fragment>
        float d = distance(vW, uC); if (d > uR) discard;
        float lam = 0.45 + 0.55 * max(dot(normalize(vN), normalize(vec3(0.4, 0.9, 0.5))), 0.0);
        float front = uR < 50.0 ? smoothstep(uR - 0.35, uR, d) : 0.0;
        float pulse = 0.6 + 0.4 * sin(d * 5.0 - uT * 0.18);
        gl_FragColor = vec4(uCol * lam + uGlowC * (uGlow * pulse + front * 1.3), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return m;
};

// ---------------------------------------------------------------- the conifers
export type Mats = { bark: THREE.MeshStandardMaterial; fol: THREE.MeshStandardMaterial[]; sick: THREE.MeshStandardMaterial; ground: THREE.MeshStandardMaterial; moss: THREE.MeshStandardMaterial; misc: THREE.Material[] };
/** a cartoon conifer: a tapered trunk with a flared foot and a stack of soft, slightly lumpy cones; sparse = thin, paler */
const makeConifer = (r: () => number, h: number, M: Mats, sparse = false) => {
  const g = new THREE.Group(), k = h / 4;
  const trunk = mesh(cyl(0.07 * k, 0.17 * k, h * 0.92, 14), M.bark); trunk.position.y = h * 0.46; g.add(trunk);
  const flare = mesh(cyl(0.17 * k, 0.3 * k, 0.25 * k, 14), M.bark); flare.position.y = 0.12 * k; g.add(flare);
  const tiers = sparse ? 5 : 7;
  for (let i = 0; i < tiers; i++) {
    const u = i / (tiers - 1), y = h * (0.3 + 0.62 * u), rad = (1.15 - 0.85 * u) * k * (sparse ? 0.62 : 1), th = (0.95 - 0.3 * u) * k;
    if (sparse && i % 2 === 1) continue;
    const cg = crinkle(new THREE.ConeGeometry(rad, th, 14, 2), Math.floor(r() * 1e6), 0.06 * k);
    const c = mesh(cg, sparse ? M.sick : M.fol[Math.floor(r() * M.fol.length)]); c.position.y = y; c.rotation.y = r() * TAU; g.add(c);
  }
  if (sparse) for (let i = 0; i < 6; i++) { const a = r() * TAU, y = h * (0.35 + 0.5 * r()), len = (0.4 + 0.4 * r()) * k;
    const b = mesh(cyl(0.012 * k, 0.025 * k, len, 6), M.bark); b.position.set(Math.cos(a) * len * 0.45, y, Math.sin(a) * len * 0.45); b.rotation.set(0, -a, Math.PI / 2 - 0.35); b.rotation.order = "YZX"; g.add(b); }
  shadowAll(g); return g;
};

// ---------------------------------------------------------------- honey mushrooms
const capTexture = () => dataTex(128, 128, (d) => {
  const n = noise3(88), r = rand(89);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const v = y / 128, centre = Math.max(0, 1 - v * 2.2), sc = n(x * 0.25, y * 0.25, 1, 2) > 0.62 ? 1 : 0;
    const base = [217 - 90 * centre, 156 - 75 * centre, 72 - 40 * centre], k = 0.92 + 0.12 * n(x * 0.1, y * 0.1, 3, 3) + (r() - 0.5) * 0.05, s = 1 - 0.45 * sc * (0.3 + centre);
    d.set([clampByte(base[0] * k * s), clampByte(base[1] * k * s), clampByte(base[2] * k * s), 255], (y * 128 + x) * 4);
  }
});
const gillTexture = () => dataTex(128, 128, (d) => {
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const px = x / 64 - 1, py = y / 64 - 1, a = Math.atan2(py, px), rr = Math.hypot(px, py), line = Math.pow(Math.abs(Math.sin(a * 36)), 6) * (rr > 0.25 ? 1 : 0);
    const v = 236 - 70 * line - 30 * Math.max(0, 0.35 - rr) * 3; d.set([clampByte(v), clampByte(v * 0.93), clampByte(v * 0.78), 255], (y * 128 + x) * 4);
  }
});
export type Cluster = { root: THREE.Group; caps: THREE.Group[] };
const makeCluster = (seed: number, n: number, T: { cap: THREE.Texture; gill: THREE.Texture }): Cluster => {
  const root = new THREE.Group(), r = rand(seed), caps: THREE.Group[] = [];
  const stemM = satin("#efe2c4", 0.55), ringM = satin("#f7f1e2", 0.5), capM = new THREE.MeshPhysicalMaterial({ map: T.cap, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color("#ffd9a0") });
  const gillM = new THREE.MeshStandardMaterial({ map: T.gill, roughness: 0.8, side: THREE.DoubleSide }), scaleM = matte("#5a3a1c", 0.8);
  const base = mesh(crinkle(sphere(0.09, 16, 10), seed, 0.02), satin("#c9a77a", 0.7)); base.scale.set(1.3, 0.5, 1.3); root.add(base);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.5, lean = 0.15 + r() * 0.35, len = 0.28 + r() * 0.32, capR = 0.08 + r() * 0.08 + (len - 0.28) * 0.15;
    const dir = V(Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean));
    const p0 = V(Math.cos(a) * 0.03, 0.01, Math.sin(a) * 0.03), p1 = p0.clone().add(V(dir.x * 0.6, 0.35, dir.z * 0.6).multiplyScalar(len * 0.5)), p2 = p0.clone().add(dir.clone().multiplyScalar(len));
    root.add(mesh(tube([p0, p1, p2], 0.03 + capR * 0.12, 0.022 + capR * 0.08, 14, 10), stemM));
    const ring = mesh(new THREE.TorusGeometry(0.03 + capR * 0.1, 0.012, 8, 20), ringM); ring.position.copy(p0.clone().lerp(p2, 0.78)); ring.lookAt(ring.position.clone().add(dir)); ring.scale.set(1, 1, 0.6); root.add(ring);
    const cap = new THREE.Group(); cap.position.copy(p2); cap.quaternion.setFromUnitVectors(V(0, 1, 0), V(dir.x * 1.4, dir.y, dir.z * 1.4).normalize()); root.add(cap); caps.push(cap);
    const cg = new THREE.SphereGeometry(capR, 28, 12, 0, TAU, 0, Math.PI * 0.42); const top = mesh(cg, capM); top.scale.set(1, 0.6, 1); top.position.y = -capR * 0.42; cap.add(top);
    const gill = mesh(new THREE.CircleGeometry(capR * 0.95, 28), gillM); gill.rotation.x = Math.PI / 2; gill.position.y = -capR * 0.42 + capR * Math.cos(Math.PI * 0.42) * 0.6 - 0.002; cap.add(gill);
    for (let s = 0; s < 7; s++) { const sa = r() * TAU, sr = r() * capR * 0.55, sc = mesh(new THREE.ConeGeometry(0.008, 0.012, 5), scaleM); const yy = Math.sqrt(Math.max(0, capR * capR - sr * sr)) * 0.6 - capR * 0.42;
      sc.position.set(Math.cos(sa) * sr, yy + 0.002, Math.sin(sa) * sr); cap.add(sc); }
  }
  shadowAll(root); return { root, caps };
};

// ---------------------------------------------------------------- the forest floor
const NZ = noise3(305), NC = noise3(306);
/** the forest floor height: flat over the soil chamber, gently rolling elsewhere */
export const groundY = (x: number, z: number) => {
  const flat = Math.max(Math.min(1, Math.max(0, (Math.abs(x) - 8) / 4)), Math.min(1, Math.max(0, (-z - 3) / 4)));
  return (NZ(x * 0.09, 0, z * 0.09, 4) - 0.5) * 1.4 * flat;
};
export type Forest = { root: THREE.Group; plain: THREE.Mesh; trees: THREE.Group; tA: THREE.Group; tB: THREE.Group; tC: THREE.Group; far: THREE.InstancedMesh; clusters: Cluster[] };
export const TREE_A = V(0, 0, -1.0), TREE_B = V(3.0, 0, -1.2), TREE_C = V(-3.2, 0, -1.5), CLUSTER = V(-0.42, 0, -0.62);
const buildForest = (r: () => number, M: Mats, T: { cap: THREE.Texture; gill: THREE.Texture }): Forest => {
  const root = new THREE.Group();
  const plain = field(90, 90, 180, (x, z) => groundY(x, z - 15), (x, z, y, c) => { const zz = z - 15, m = NC(x * 0.3, 1, zz * 0.3, 3), lit = NC(x * 1.5, 2, zz * 1.5, 2);
    c.set(m > 0.5 ? "#4f7a34" : "#7a5634").lerp(new THREE.Color("#8a6a3c"), lit * 0.35).multiplyScalar(0.9 + 0.2 * lit); }, {});
  plain.material = M.ground; plain.position.z = -15; root.add(plain);
  const trees = new THREE.Group(); root.add(trees);
  const tA = makeConifer(r, 5.2, M), tB = makeConifer(r, 4.4, M, true), tC = makeConifer(r, 4.8, M);
  tA.position.copy(TREE_A); tB.position.copy(TREE_B); tC.position.copy(TREE_C); trees.add(tA, tB, tC);
  for (let i = 0; i < 60; i++) {
    let x = 0, z = 0; do { x = (r() - 0.5) * 50; z = -r() * 40 + 6; } while ((Math.abs(x) < 4.5 && z > -4) || (z > -0.2 && Math.abs(x) < 10) || Math.hypot(x - TREE_B.x, z - TREE_B.z) < 2 || Math.hypot(x - TREE_C.x, z - TREE_C.z) < 2);
    const t = makeConifer(r, 4 + r() * 3.5, M); t.position.set(x, groundY(x, z), z); t.rotation.y = r() * TAU; trees.add(t);
  }
  // distant trees: one instanced cone layer for depth in the mist
  const fg = new THREE.ConeGeometry(1, 3, 10); fg.translate(0, 2.2, 0);
  const far = new THREE.InstancedMesh(fg, M.fol[0], 260); const mm = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 26 + r() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8 - 14; const s = 0.9 + r() * 1.4; mm.compose(V(x, groundY(x, z) - 0.3, z), q, V(s, s * (1 + r() * 0.6), s)); far.setMatrixAt(i, mm); }
  root.add(far);
  // logs, rocks, moss mounds, ferns
  for (let i = 0; i < 5; i++) { let x = 0, z = 0; do { x = (r() - 0.5) * 22; z = -r() * 16 - 1; } while (Math.abs(x) < 2.5 && z > -4);
    const lg = mesh(cyl(0.22, 0.25, 2.4 + r() * 1.5, 16), M.bark); lg.rotation.set(0, r() * 3, Math.PI / 2); lg.position.set(x, groundY(x, z) + 0.18, z); root.add(lg);
    const ms = mesh(crinkle(sphere(0.25, 12, 8), i, 0.08), M.moss); ms.scale.set(2.5, 0.5, 1); ms.position.copy(lg.position).add(V(0, 0.16, 0)); ms.rotation.y = lg.rotation.y; root.add(ms); }
  for (let i = 0; i < 40; i++) { let x = 0, z = 0; do { x = (r() - 0.5) * 24; z = -r() * 18 + 3; } while ((Math.abs(x) < 1.4 && z > -1.6 && z < 3) || (z > 0.4 && Math.abs(x) < 9));
    const kind = i % 3, s = 0.15 + r() * 0.35;
    if (kind === 0) { const rk = mesh(crinkle(new THREE.IcosahedronGeometry(s, 1), i, s * 0.3), matte("#8a8678", 1)); rk.position.set(x, groundY(x, z) + s * 0.3, z); rk.scale.y = 0.6; root.add(rk); M.misc.push(rk.material as THREE.Material); }
    else if (kind === 1) { const ms = mesh(crinkle(sphere(s, 12, 8), i, s * 0.2), M.moss); ms.scale.y = 0.45; ms.position.set(x, groundY(x, z), z); root.add(ms); }
    else { const fern = new THREE.Group(); fern.position.set(x, groundY(x, z), z); fern.rotation.y = r() * TAU; root.add(fern);
      for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU, lf = mesh(tube([V(0, 0, 0), V(Math.cos(a) * 0.25, 0.3, Math.sin(a) * 0.25), V(Math.cos(a) * 0.55, 0.22, Math.sin(a) * 0.55)], 0.05, 0.01, 10, 5), M.fol[2]);
        lf.scale.set(s * 2.2, s * 2.2, s * 2.2); lf.scale.y *= 1.2; fern.add(lf); } } }
  // the honey mushrooms: one big tuft at tree A's foot, two smaller ones elsewhere
  const clusters = [makeCluster(7, 9, T), makeCluster(8, 5, T), makeCluster(9, 6, T)];
  clusters[0].root.position.copy(CLUSTER); clusters[1].root.position.set(TREE_C.x + 0.55, 0, TREE_C.z + 0.45); clusters[1].root.scale.setScalar(0.8);
  clusters[2].root.position.set(TREE_B.x - 0.5, 0, TREE_B.z + 0.5); clusters[2].root.scale.setScalar(0.85);
  for (const c of clusters) root.add(c.root);
  shadowAll(root); plain.castShadow = false;
  return { root, plain, trees, tA, tB, tC, far, clusters };
};

// ---------------------------------------------------------------- the soil chamber (cutaway)
export const CH = { x0: -8, x1: 8, y0: -3, z0: -2.5, z1: 0.6 };
const soilTexture = (dark = 1) => dataTex(512, 128, (d) => {
  const n = noise3(500), r = rand(501), stones = Array.from({ length: 70 }, () => [r() * 512, 20 + r() * 108, 2 + r() ** 2 * 7]);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 512; x++) {
    const v = y / 128, wob = (n(x * 0.02, y * 0.02, 1, 3) - 0.5) * 0.08;
    let c: number[];
    if (v + wob < 0.07) c = [120, 78, 40]; else if (v + wob < 0.35) c = [58, 38, 24]; else if (v + wob < 0.7) c = [92, 64, 40]; else c = [112, 84, 56];
    const k = 0.85 + 0.3 * n(x * 0.15, y * 0.15, 2, 2) + (r() - 0.5) * 0.12; c = c.map((q) => q * k * dark);
    for (const [sx, sy, sr] of stones) { const dd = Math.hypot((x - sx) * 0.6, y - sy); if (dd < sr) { const s = 1 - dd / sr; c = [150 + 30 * s, 140 + 30 * s, 125 + 30 * s].map((q) => q * dark); } }
    if (v < 0.07 && Math.abs(Math.sin(x * 0.7 + y * 2.1)) > 0.92) c = [170 * dark, 110 * dark, 50 * dark];
    d.set([clampByte(c[0]), clampByte(c[1]), clampByte(c[2]), 255], ((127 - y) * 512 + x) * 4);
  }
});
export type Soil = { root: THREE.Group; face: THREE.Mesh; roots: THREE.Mesh; cords: THREE.Mesh; threads: THREE.Mesh; bridge: THREE.Mesh[]; bridgeCurves: THREE.CatmullRomCurve3[];
  curves: THREE.CatmullRomCurve3[]; pulses: THREE.InstancedMesh; mats: { roots: THREE.ShaderMaterial; cords: THREE.ShaderMaterial; threads: THREE.ShaderMaterial; bridge: THREE.ShaderMaterial } };
const clampIn = (p: THREE.Vector3) => p.set(Math.max(CH.x0 + 0.1, Math.min(CH.x1 - 0.1, p.x)), Math.max(CH.y0 + 0.15, Math.min(-0.04, p.y)), Math.max(CH.z0 + 0.05, Math.min(CH.z1 - 0.12, p.z)));
const buildSoil = (r: () => number): Soil => {
  const root = new THREE.Group(), W = CH.x1 - CH.x0, Hh = -CH.y0, D = CH.z1 - CH.z0;
  const tex = soilTexture(1), back = soilTexture(0.55);
  const face = mesh(new THREE.PlaneGeometry(W, Hh), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, transparent: true, opacity: 0.3, depthWrite: false })); face.position.set(0, CH.y0 / 2, CH.z1); root.add(face);
  const edge = mesh(new THREE.BoxGeometry(W, 0.1, 0.03), matte("#6e4a28", 1)); edge.position.set(0, -0.05, CH.z1 + 0.01); root.add(edge);
  const backM = new THREE.MeshStandardMaterial({ map: back, roughness: 1, side: THREE.DoubleSide });
  const bk = mesh(new THREE.PlaneGeometry(W, Hh), backM); bk.position.set(0, CH.y0 / 2, CH.z0); root.add(bk);
  const bottom = mesh(new THREE.PlaneGeometry(W, D), matte("#3a2818", 1)); bottom.rotation.x = -Math.PI / 2; bottom.position.set(0, CH.y0, (CH.z0 + CH.z1) / 2); root.add(bottom);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(D, Hh), backM); sd.rotation.y = Math.PI / 2; sd.position.set(s * W / 2, CH.y0 / 2, (CH.z0 + CH.z1) / 2); root.add(sd); }
  const frameM = emissiveGlow("#7fe7ff", 0.6);
  for (const [w2, h2, x, y] of [[W, 0.025, 0, CH.y0], [0.025, Hh, CH.x0, CH.y0 / 2], [0.025, Hh, CH.x1, CH.y0 / 2]] as const) { const b = mesh(new THREE.BoxGeometry(w2, h2, 0.025), frameM); b.position.set(x, y, CH.z1 + 0.01); root.add(b); }
  // grains of soil inside the chamber
  const gg = crinkle(new THREE.IcosahedronGeometry(1, 1), 4, 0.3), grains = new THREE.InstancedMesh(gg, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, flatShading: true }), 420);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  for (let i = 0; i < 420; i++) { const s = 0.02 + r() ** 2 * 0.09; m4.compose(V(CH.x0 + r() * W, CH.y0 + 0.1 + r() * (Hh - 0.2), CH.z0 + 0.1 + r() * (D - 0.25)), q.setFromEuler(e.set(r() * 3, r() * 3, 0)), V(s, s * 0.8, s));
    grains.setMatrixAt(i, m4); grains.setColorAt(i, col.set(["#7a5a3a", "#9a8a70", "#5a4028", "#b0a490"][i % 4])); }
  root.add(grains);
  // roots of the three trees
  const rootGeos: THREE.BufferGeometry[] = [], cordGeos: THREE.BufferGeometry[] = [], threadGeos: THREE.BufferGeometry[] = [], curves: THREE.CatmullRomCurve3[] = [];
  const rootTips: THREE.Vector3[][] = [];
  for (const [ti, T] of [TREE_A, TREE_B, TREE_C].entries()) {
    const tips: THREE.Vector3[] = []; rootTips.push(tips);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + r() * 0.5, out = 1.1 + r() * 0.9, dn = 0.6 + r() * 1.2, pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 5; s++) { const u = s / 5; pts.push(clampIn(V(T.x + Math.cos(a) * out * u + Math.sin(u * 7 + k) * 0.08, -0.05 - dn * Math.pow(u, 0.8) - 0.04 * Math.sin(u * 9 + k), T.z + Math.sin(a) * out * u * 0.8))); }
      rootGeos.push(tube(pts, 0.11 - 0.02 * ti, 0.015, 30, 8)); tips.push(pts[5]);
      for (let b = 0; b < 2; b++) { const st = pts[2 + b].clone(), bp = [st]; for (let s = 1; s <= 3; s++) bp.push(clampIn(st.clone().add(V((r() - 0.5) * 0.5 * s, -0.15 * s - r() * 0.1, (r() - 0.5) * 0.3 * s)))); rootGeos.push(tube(bp, 0.035, 0.008, 14, 6)); tips.push(bp[3]); }
    }
    const tap = [V(T.x, -0.05, T.z), V(T.x + 0.1, -0.8, T.z + 0.05), V(T.x - 0.05, -1.7, T.z)].map(clampIn); rootGeos.push(tube(tap, 0.14, 0.03, 20, 10));
  }
  // rhizomorphs: dark shoestring cords meandering between and away from the root systems
  const walk = (start: THREE.Vector3, steps: number, step: number, dir: THREE.Vector3) => { const pts = [start.clone()], d = dir.clone().normalize(); let p = start.clone();
    for (let s = 0; s < steps; s++) { d.add(V((r() - 0.5) * 0.7, (r() - 0.5) * 0.25, (r() - 0.5) * 0.5)).normalize(); p = clampIn(p.clone().addScaledVector(d, step)); pts.push(p); } return pts; };
  for (let i = 0; i < 22; i++) { const src = rootTips[i % 3][Math.floor(r() * rootTips[i % 3].length)], dir = V(r() - 0.5, -0.05, (r() - 0.5) * 0.5);
    const pts = walk(src, 8 + Math.floor(r() * 6), 0.35, dir); const c = new THREE.CatmullRomCurve3(pts); curves.push(c); cordGeos.push(tube(pts, 0.022, 0.012, pts.length * 5, 6));
    for (let b = 0; b < 3; b++) { const bp = walk(pts[1 + Math.floor(r() * (pts.length - 2))], 4, 0.22, V(r() - 0.5, -0.2, r() - 0.5)); cordGeos.push(tube(bp, 0.014, 0.006, 16, 5)); } }
  // the bridge: cords that grow from tree A's roots to tree B's (and C's), along their length
  const bridgeCurves: THREE.CatmullRomCurve3[] = [], bridge: THREE.Mesh[] = [], bridgeM = netMat("#2b1a10", "#ffb84a");
  for (const [from, to] of [[TREE_A, TREE_B], [TREE_A, TREE_B], [TREE_A, TREE_C]] as const) {
    const a = rootTips[from === TREE_A ? 0 : 0][Math.floor(r() * 8)], b = rootTips[to === TREE_B ? 1 : 2][Math.floor(r() * 8)], pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 8; s++) { const u = s / 8; pts.push(clampIn(a.clone().lerp(b, u).add(V(0, Math.sin(u * Math.PI) * -0.25 + Math.sin(u * 11 + s) * 0.05, Math.sin(u * 7) * 0.12)))); }
    const c = new THREE.CatmullRomCurve3(pts); bridgeCurves.push(c); curves.push(c);
    const bm = mesh(tube(pts, 0.026, 0.02, 80, 6), bridgeM); root.add(bm); bridge.push(bm);
  }
  // hyphae: fine cream threads fanning through the soil near the surface, round the roots and under the mushrooms
  const seeds: THREE.Vector3[] = [CLUSTER.clone().setY(-0.08), ...rootTips.flat()];
  for (let i = 0; i < 260; i++) { const s = seeds[i % seeds.length].clone().add(V((r() - 0.5) * 0.3, (r() - 0.5) * 0.15, (r() - 0.5) * 0.3)); const pts = walk(clampIn(s), 4, 0.12, V(r() - 0.5, (r() - 0.6) * 0.6, r() - 0.5));
    threadGeos.push(tube(pts, 0.0075, 0.004, 10, 4)); }
  // mycelial fans: cream sheets on tree B's roots (where it is infected)
  for (let i = 0; i < 6; i++) { const p = rootTips[1][i]; const fan = new THREE.CircleGeometry(0.12 + r() * 0.1, 10, r() * TAU, 2.2); fan.rotateY(r() * TAU); fan.translate(p.x, p.y + 0.02, p.z); threadGeos.push(fan); }
  const rootsM = netMat("#8a5634", "#ffcf7a"), cordsM = netMat("#2b1a10", "#ffb84a"), threadsM = netMat("#f4e8cc", "#ffe08a");
  threadsM.side = THREE.DoubleSide;
  const roots = mesh(mergeGeometries(rootGeos.map((g) => g.toNonIndexed()))!, rootsM), cords = mesh(mergeGeometries(cordGeos.map((g) => g.toNonIndexed()))!, cordsM), threads = mesh(mergeGeometries(threadGeos.map((g) => g.toNonIndexed()))!, threadsM);
  root.add(roots, cords, threads);
  const pulses = new THREE.InstancedMesh(sphere(0.045, 12, 8), haloM("#ffd36a", 0.9), 40); pulses.frustumCulled = false; root.add(pulses);
  const halo2 = new THREE.InstancedMesh(sphere(0.11, 12, 8), haloM("#ffb347", 0.25), 40); halo2.frustumCulled = false; pulses.add(halo2); pulses.userData.halo = halo2;
  return { root, face, roots, cords, threads, bridge, bridgeCurves, curves, pulses, mats: { roots: rootsM, cords: cordsM, threads: threadsM, bridge: bridgeM } };
};

// ---------------------------------------------------------------- the aerial landscape
export const aerialY = (() => { const n = noise3(900); return (x: number, z: number) => (n(x * 0.012, 0, z * 0.012, 5) - 0.5) * 34 * Math.min(1, Math.hypot(x, z) / 30 + 0.15); })();
export type Aerial = { root: THREE.Group; foot: THREE.Mesh; footMat: THREE.ShaderMaterial };
const buildAerial = (r: () => number, M: Mats): Aerial => {
  const root = new THREE.Group(), n = noise3(901);
  const terrain = field(520, 520, 220, aerialY, (x, z, y, c) => { const m = n(x * 0.03, 2, z * 0.03, 3); c.set("#3f6b34").lerp(new THREE.Color("#6f8a3a"), m * 0.8).multiplyScalar(0.8 + y * 0.01); }, { roughness: 1 });
  root.add(terrain); M.misc.push(terrain.material as THREE.Material);
  const tg = new THREE.ConeGeometry(1, 4, 7); tg.translate(0, 2.4, 0);
  const tm = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), trees = new THREE.InstancedMesh(tg, tm, 9000);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(); let k = 0;
  for (let i = 0; i < 30000 && k < 9000; i++) { const x = (r() - 0.5) * 460, z = (r() - 0.5) * 460; if (Math.hypot(x, z) < 5 || n(x * 0.02, 7, z * 0.02, 3) < 0.4) continue;
    const s = 0.9 + r() * 0.9; m4.compose(V(x, aerialY(x, z) - 0.2, z), q, V(s, s * (0.9 + r() * 0.5), s)); trees.setMatrixAt(k, m4); trees.setColorAt(k, col.set(["#1f5a3a", "#2a6e46", "#245238", "#33784a"][k % 4])); k++; }
  trees.count = k; trees.castShadow = false; root.add(trees);
  // the footprint: drawn above the canopy, irregular outline, patchy inside, a glowing edge
  const fg = new THREE.PlaneGeometry(300, 300, 150, 150); fg.rotateX(-Math.PI / 2);
  { const p = fg.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setY(i, aerialY(p.getX(i), p.getZ(i)) + 6.5); }
  const footMat = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0 }, uT: { value: 0 }, uA: { value: 1 } }, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: "varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uK; uniform float uT; uniform float uA; varying vec2 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.0, s = 0.5; for (int i = 0; i < 5; i++){ a += s * vn(p); p *= 2.03; s *= 0.5; } return a; }
      void main(){ vec2 q = vP / vec2(78.0, 52.0); float th = atan(q.y, q.x);
        float R = 1.0 + 0.18 * sin(3.0 * th + 1.0) + 0.12 * sin(5.0 * th + 2.3) + 0.08 * sin(9.0 * th) + 0.25 * (fbm(vP * 0.03) - 0.5);
        float d = length(q) / R; if (d > uK * 1.02 || d > 1.0) discard;
        float pt = smoothstep(0.38, 0.55, fbm(vP * 0.045 + 3.0)), vein = 1.0 - smoothstep(0.0, 0.06, abs(fbm(vP * 0.02) - 0.5));
        float edge = smoothstep(0.9, 1.0, d) + smoothstep(uK - 0.08, uK, d) * step(uK, 0.99);
        float a = (0.2 + 0.32 * pt + 0.3 * vein) * (0.85 + 0.15 * sin(uT * 0.1 + d * 9.0)) + edge * 0.6;
        gl_FragColor = vec4(vec3(1.0, 0.68, 0.18) * (0.9 + 0.5 * edge), a * uA); }`,
  });
  const foot = mesh(fg, footMat); root.add(foot);
  return { root, foot, footMat };
};

// ---------------------------------------------------------------- 1,350 football pitches
export const PITCH = { cols: 30, rows: 45, w: 0.68, d: 1.05, gap: 0.05 };
const pitchTexture = () => dataTex(136, 210, (d) => {
  const W = 136, H = 210, white = (x: number, y: number) => {
    const m = 6, L = m, R = W - 1 - m, T = m, B = H - 1 - m, on = (a: number, b: number) => Math.abs(a - b) < 1.6;
    if ((on(x, L) || on(x, R)) && y >= T && y <= B) return true; if ((on(y, T) || on(y, B)) && x >= L && x <= R) return true;
    if (on(y, H / 2) && x >= L && x <= R) return true; if (Math.abs(Math.hypot(x - W / 2, y - H / 2) - 18) < 1.5) return true;
    const bw = 30, bd = 32; for (const [y0, s] of [[T, 1], [B, -1]] as const) { const y1 = y0 + s * bd; if ((on(x, W / 2 - bw) || on(x, W / 2 + bw)) && (y - y0) * s >= 0 && (y - y1) * s <= 0) return true; if (on(y, y1) && Math.abs(x - W / 2) <= bw) return true; }
    return false; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const stripe = Math.floor(y / 21) % 2, g = white(x, y) ? [240, 245, 235] : stripe ? [72, 150, 62] : [86, 168, 74]; d.set([g[0], g[1], g[2], 255], (y * W + x) * 4); }
});
export type Pitches = { root: THREE.Group; pitches: THREE.InstancedMesh; minis: THREE.InstancedMesh; tower: THREE.Group; base: THREE.Mesh };
export const pitchAt = (i: number) => { const c = i % PITCH.cols, rw = Math.floor(i / PITCH.cols); return V((c - (PITCH.cols - 1) / 2) * (PITCH.w + PITCH.gap), 0, (rw - (PITCH.rows - 1) / 2) * (PITCH.d + PITCH.gap)); };
const buildPitches = (r: () => number, M: Mats): Pitches => {
  const root = new THREE.Group();
  const base = mesh(new THREE.PlaneGeometry(80, 90), matte("#3a5a2c", 1)); base.rotation.x = -Math.PI / 2; base.position.y = -0.01; base.receiveShadow = true; root.add(base);
  const pg = new THREE.PlaneGeometry(PITCH.w, PITCH.d); pg.rotateX(-Math.PI / 2);
  const pitches = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.85 }), PITCH.cols * PITCH.rows); pitches.receiveShadow = true; pitches.frustumCulled = false; root.add(pitches);
  const mg = new THREE.ConeGeometry(0.12, 0.42, 8); mg.translate(0, 0.21, 0);
  const minis = new THREE.InstancedMesh(mg, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), PITCH.cols * PITCH.rows * 3); minis.frustumCulled = false; minis.castShadow = true;
  const col = new THREE.Color(); for (let i = 0; i < minis.count; i++) minis.setColorAt(i, col.set(["#1f5a3a", "#2a6e46", "#33784a"][Math.floor(r() * 3)]));
  minis.userData.jit = Array.from({ length: minis.count }, () => [(r() - 0.5) * 0.5, (r() - 0.5) * 0.8, 0.7 + r() * 0.6]); root.add(minis);
  const tower = new THREE.Group(); root.add(tower);
  const post = mesh(cyl(0.06, 0.09, 1.4, 16), metal("#c9ced6", 0.3)); post.position.y = 0.7; tower.add(post);
  const deck = mesh(cyl(0.42, 0.38, 0.08, 40), glossy("#e9eef7", 0.3)); deck.position.y = 1.44; tower.add(deck);
  const rail = mesh(new THREE.TorusGeometry(0.42, 0.02, 8, 48), emissiveGlow("#62f4ff", 1.2)); rail.rotation.x = Math.PI / 2; rail.position.y = 1.62; tower.add(rail);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, p = mesh(cyl(0.012, 0.012, 0.18, 6), metal("#c9ced6", 0.3)); p.position.set(Math.cos(a) * 0.42, 1.53, Math.sin(a) * 0.42); tower.add(p); }
  shadowAll(tower); void M;
  return { root, pitches, minis, tower, base };
};

// ---------------------------------------------------------------- the macro world of hyphae
export type Macro = { root: THREE.Group; tips: THREE.Mesh[]; mat: THREE.ShaderMaterial };
const buildMacro = (r: () => number): Macro => {
  const root = new THREE.Group(), geos: THREE.BufferGeometry[] = [], septa: THREE.BufferGeometry[] = [], tips: THREE.Mesh[] = [];
  const branch = (start: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
    const pts = [start.clone()], d = dir.clone().normalize(); let p = start.clone();
    const n = Math.max(3, Math.floor(len / 0.35));
    for (let i = 0; i < n; i++) { d.add(V((r() - 0.5) * 0.35, (r() - 0.5) * 0.3, (r() - 0.5) * 0.35)).normalize(); p = p.clone().addScaledVector(d, len / n); pts.push(p); }
    geos.push(tube(pts, rad, rad * 0.85, n * 6, 10));
    const c = new THREE.CatmullRomCurve3(pts);
    for (let s = 1; s < n * 2; s++) { const u = s / (n * 2), sp = c.getPointAt(u), tg = c.getTangentAt(u), ring = new THREE.TorusGeometry(rad * 1.02, rad * 0.18, 6, 16);
      ring.lookAt(tg); ring.translate(sp.x, sp.y, sp.z); septa.push(ring); }
    if (depth > 0) for (let b = 0; b < 3; b++) { const u = 0.25 + 0.6 * r(), sp = c.getPointAt(u), tg = c.getTangentAt(u), side = V(r() - 0.5, r() - 0.5, r() - 0.5).cross(tg).normalize();
      branch(sp, tg.clone().multiplyScalar(0.6).add(side), len * (0.45 + 0.25 * r()), rad * 0.7, depth - 1); }
    else { const tip = mesh(sphere(rad * 1.6, 12, 8), haloM("#fff1c0", 0.5)); tip.position.copy(pts[pts.length - 1]); root.add(tip); tips.push(tip); }
  };
  for (let i = 0; i < 4; i++) branch(V(-9, 0.2 + i * 0.45 - 0.5, -0.6 - i * 0.3), V(1, (r() - 0.5) * 0.2, (r() - 0.5) * 0.2), 18, 0.06, 2);
  for (let i = 0; i < 6; i++) branch(V(-7 + i * 2.8, -1.4, -1.2 + r() * 0.6), V(r() - 0.5, 1, r() - 0.5), 3.4, 0.035, 1);
  const mat = netMat("#f3e7cb", "#ffe6a0"); mat.uniforms.uGlow.value = 0.18;
  root.add(mesh(mergeGeometries(geos.map((g) => g.toNonIndexed()))!, mat), mesh(mergeGeometries(septa.map((g) => g.toNonIndexed()))!, netMat("#d8c49a", "#ffe6a0")));
  // soil grains: big, lumpy, earthy; kept out of the pod's path (y ~ 0.7, z ~ 0.9)
  const gg = crinkle(new THREE.IcosahedronGeometry(1, 2), 77, 0.28), grains = new THREE.InstancedMesh(gg, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95 }), 160);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(); let k = 0;
  for (let i = 0; i < 2000 && k < 160; i++) { const p = V((r() - 0.5) * 22, (r() - 0.5) * 5, -r() * 5 + 0.2), s = 0.15 + r() ** 2 * 0.7; if (Math.hypot(p.y - 0.7, p.z - 0.9) < 0.6 + s) continue;
    m4.compose(p, q.setFromEuler(e.set(r() * 3, r() * 3, r() * 3)), V(s, s * (0.7 + r() * 0.4), s)); grains.setMatrixAt(k, m4); grains.setColorAt(k, col.set(["#7a5a3a", "#9a7a50", "#5c4632", "#a89478", "#6a5040"][k % 5])); k++; }
  grains.count = k; grains.castShadow = true; grains.receiveShadow = true; root.add(grains);
  return { root, tips, mat };
};

// ---------------------------------------------------------------- the field lab and the DNA helices
export const DNA_COL = ["#ff6b6b", "#5fe39a", "#ffd34a", "#5ab4ff"];
export type Helix = { root: THREE.Group; rungs: THREE.Mesh[]; strands: THREE.InstancedMesh };
const makeHelix = (): Helix => {
  const root = new THREE.Group(), rungs: THREE.Mesh[] = [], N = 12, H = 0.9, R = 0.11;
  const strands = new THREE.InstancedMesh(sphere(0.026, 12, 8), emissiveGlow("#e9f6ff", 1.0), N * 2 * 3); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
  for (let i = 0; i < N * 3; i++) { const u = i / (N * 3 - 1), a = u * TAU * 1.6, y = u * H; for (const s of [0, Math.PI]) { m4.compose(V(Math.cos(a + s) * R, y, Math.sin(a + s) * R), q, V(1, 1, 1)); strands.setMatrixAt(k++, m4); } }
  root.add(strands);
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, a = u * TAU * 1.6, y = u * H, rg = mesh(cyl(0.014, 0.014, R * 2, 8), emissiveGlow("#ffffff", 1.1));
    rg.position.set(0, y, 0); rg.rotation.set(0, -a, Math.PI / 2); rg.rotation.order = "YZX"; root.add(rg); rungs.push(rg); }
  return { root, rungs, strands };
};
export type Lab = { root: THREE.Group; dishes: THREE.Group[]; helices: Helix[]; pins: THREE.Mesh[]; board: THREE.Group };
const buildLab = (r: () => number): Lab => {
  const root = new THREE.Group(), wood = satin("#a06a3a", 0.6), dark = satin("#6a4426", 0.7);
  const top = mesh(rbox(2.2, 0.07, 0.8, 0.03), wood); top.position.y = 0.56; root.add(top);
  for (const [x, z] of [[-1, -0.32], [1, -0.32], [-1, 0.32], [1, 0.32]]) { const l = mesh(cyl(0.03, 0.03, 0.54, 10), dark); l.position.set(x, 0.27, z); root.add(l); }
  const FLAG = ["#ff6b6b", "#5ab4ff", "#c58bff"], dishes: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.position.set(-0.7 + i * 0.7, 0.6, 0.05); root.add(g); dishes.push(g);
    const dish = mesh(cyl(0.2, 0.2, 0.035, 40), glassMat(0.3, "#e9f6ff")); dish.position.y = 0.018; g.add(dish);
    const agar = mesh(cyl(0.185, 0.185, 0.015, 40), satin("#e8d9a8", 0.6)); agar.position.y = 0.01; g.add(agar);
    const myc = mesh(new THREE.CircleGeometry(0.11 + 0.02 * i, 24), satin("#fbf6ea", 0.8)); myc.rotation.x = -Math.PI / 2; myc.position.y = 0.019; g.add(myc);
    const chip = mesh(rbox(0.07, 0.03, 0.045, 0.01), satin("#7a4a2a", 0.7)); chip.position.set(0.02, 0.03, 0.01); chip.rotation.y = r() * 3; g.add(chip);
    const pole = mesh(cyl(0.006, 0.006, 0.28, 6), metal("#d0d4da", 0.3)); pole.position.set(0.2, 0.14, -0.12); g.add(pole);
    const fl = mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.11, -0.035), new THREE.Vector2(0, -0.07)])), new THREE.MeshStandardMaterial({ color: FLAG[i], side: THREE.DoubleSide, roughness: 0.6 })); fl.position.set(0.2, 0.28, -0.12); g.add(fl);
  }
  const helices = [0, 1, 2].map((i) => { const h = makeHelix(); h.root.position.set(-0.7 + i * 0.7, 1.0, 0.05); root.add(h.root); return h; });
  // a map board on an easel: a stylised forest map (no lettering) with three coloured pins
  const board = new THREE.Group(); board.position.set(0.05, 0, -0.9); root.add(board);
  const panel = mesh(rbox(1.5, 1.0, 0.04, 0.02), satin("#e9e1cc", 0.7)); panel.position.y = 1.55; board.add(panel);
  const mapM = new THREE.MeshStandardMaterial({ map: dataTex(150, 100, (d) => { const n = noise3(42); for (let y = 0; y < 100; y++) for (let x = 0; x < 150; x++) { const v = n(x * 0.05, y * 0.05, 1, 4), c = v > 0.55 ? [70, 120, 70] : v > 0.45 ? [110, 150, 90] : [170, 190, 140]; d.set([c[0], c[1], c[2], 255], (y * 150 + x) * 4); } }), roughness: 0.8 });
  const mapP = mesh(new THREE.PlaneGeometry(1.36, 0.86), mapM); mapP.position.set(0, 1.55, 0.022); board.add(mapP);
  for (const s of [-1, 1]) { const leg = mesh(cyl(0.025, 0.025, 2.0, 8), dark); leg.position.set(s * 0.55, 1.0, -0.15); leg.rotation.x = 0.12; board.add(leg); }
  const pins = [[-0.42, 1.72], [0.36, 1.42], [0.12, 1.8]].map(([x, y], i) => { const p = mesh(sphere(0.045, 16, 12), glossy(FLAG[i], 0.3)); p.position.set(x, y, 0.06); board.add(p); return p; });
  shadowAll(root);
  return { root, dishes, helices, pins, board };
};

// ---------------------------------------------------------------- the hourglass
export type Hourglass = { root: THREE.Group; top: THREE.Mesh; bottom: THREE.Mesh; stream: THREE.Mesh };
const buildHourglass = (): Hourglass => {
  const root = new THREE.Group(), wood = satin("#8a5a32", 0.55), sand = new THREE.MeshStandardMaterial({ color: "#e8b860", roughness: 0.9, emissive: new THREE.Color("#3a2408") });
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 40; i++) { const u = i / 40, y = -0.45 + 0.9 * u, w = 0.05 + 0.27 * Math.pow(Math.abs(Math.sin(u * Math.PI)), 0.75) * (1 - 0.2 * Math.abs(u - 0.5)); prof.push(new THREE.Vector2(Math.abs(u - 0.5) < 0.04 ? 0.04 : w, y)); }
  const glass = mesh(new THREE.LatheGeometry(prof, 48), glassMat(0.18, "#eaf8ff")); glass.position.y = 0.6; root.add(glass);
  { const rim = mesh(new THREE.LatheGeometry(prof, 48), fresnel("#cdeeff", 0.35, 3)); rim.position.y = 0.6; root.add(rim); }
  for (const y of [0.1, 1.1]) { const c = mesh(cyl(0.36, 0.36, 0.08, 40), wood); c.position.y = y; root.add(c); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, p = mesh(cyl(0.025, 0.025, 1.0, 10), wood); p.position.set(Math.cos(a) * 0.32, 0.6, Math.sin(a) * 0.32); root.add(p); }
  const tg = new THREE.ConeGeometry(0.22, 0.3, 32); tg.rotateX(Math.PI); tg.translate(0, 0.15, 0); const top = mesh(tg, sand); top.position.y = 0.62; root.add(top);
  const bg = new THREE.ConeGeometry(0.26, 0.22, 32); bg.translate(0, 0.11, 0); const bottom = mesh(bg, sand); bottom.position.y = 0.16; root.add(bottom);
  const stream = mesh(cyl(0.008, 0.008, 1, 8), sand); root.add(stream);
  shadowAll(root);
  return { root, top, bottom, stream };
};

// ---------------------------------------------------------------- the world
export type Props = { magnifier: THREE.Group; pod: THREE.Group; helmet: THREE.Group; sparkles: THREE.Group; rings: THREE.Mesh[]; trail: THREE.InstancedMesh; flakes: THREE.InstancedMesh };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; clip: THREE.Plane;
  mats: Mats; mike: Mike; forest: Forest; soil: Soil; aerial: Aerial; fields: Pitches; macro: Macro; lab: Lab; glass: Hourglass; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#a9c6bf"), 8, 45); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35; pm.dispose(); }
  const key = new THREE.DirectionalLight("#ffe2b0", 2.6); key.position.set(4, 8, 5); scene.add(key, key.target);
  softShadows(key, { size: 8, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#7fe0ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ff9ad6", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe8dc", "#3a2a1a", 0.8); scene.add(fill);
  const r = rand(3030), dot = dotTexture(), clip = new THREE.Plane(V(0, 0, -1), 1e4);
  const M: Mats = { bark: new THREE.MeshStandardMaterial({ color: "#7a4a2c", roughness: 0.85 }), fol: ["#1f5a3a", "#2a6e46", "#3a7d4a"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, flatShading: true })),
    sick: new THREE.MeshStandardMaterial({ color: "#7d8a4e", roughness: 0.85, flatShading: true }), ground: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
    moss: new THREE.MeshStandardMaterial({ color: "#5f8a3a", roughness: 1 }), misc: [] };
  const T = { cap: capTexture(), gill: gillTexture() };
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const forest = buildForest(r, M, T); scene.add(forest.root);
  for (const m of [M.bark, ...M.fol, M.sick, M.ground, M.moss, ...M.misc]) m.clippingPlanes = [clip];
  forest.clusters.forEach((c) => c.root.traverse((o) => { const mm = (o as THREE.Mesh).material as THREE.Material | undefined; if (mm) mm.clippingPlanes = [clip]; }));
  const soil = buildSoil(r); scene.add(soil.root);
  const aerial = buildAerial(r, M); scene.add(aerial.root);
  const fields = buildPitches(r, M); scene.add(fields.root);
  const macro = buildMacro(r); scene.add(macro.root);
  const lab = buildLab(r); scene.add(lab.root);
  const glass = buildHourglass(); scene.add(glass.root);
  // props
  const magnifier = new THREE.Group(); scene.add(magnifier);
  { const mring = mesh(new THREE.TorusGeometry(0.2, 0.025, 16, 64), metal("#e0b04a", 0.2)); mring.position.y = 0.42; magnifier.add(mring);
    const lens = mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.02, transparent: true, opacity: 0.2, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); lens.position.y = 0.42; magnifier.add(lens);
    const shine = mesh(new THREE.RingGeometry(0.12, 0.15, 32, 1, 0.6, 0.9), haloM("#ffffff", 0.5)); shine.position.set(0, 0.42, 0.01); magnifier.add(shine);
    const handle = mesh(cyl(0.028, 0.034, 0.24, 16), glossy("#0f8f86", 0.3)); handle.position.y = 0.11; magnifier.add(handle); }
  const pod = new THREE.Group(); scene.add(pod);
  { const collar = mesh(new THREE.TorusGeometry(0.62, 0.09, 20, 96), glossy("#17b8ab", 0.25)); collar.rotation.x = Math.PI / 2; pod.add(collar);
    const pbase = mesh(sphere(0.6, 48, 24), glossy("#e9eef7", 0.3)); pbase.scale.set(1, 0.32, 1); pbase.position.y = -0.06; pod.add(pbase);
    const jet = mesh(sphere(0.3, 24, 16), haloM("#62f4ff", 0.5)); jet.scale.set(1.4, 0.4, 1.4); jet.position.y = -0.22; pod.add(jet);
    const lamp = mesh(sphere(0.05, 12, 8), emissiveGlow("#fff3c0", 1.6)); lamp.position.set(0, 0, 0.62); pod.add(lamp); }
  const helmet = new THREE.Group(); mike.ballHead.add(helmet);
  { const C0 = 0.08, R = 0.64, yc = -0.5, th = Math.acos((yc - C0) / R), rr = Math.sqrt(R * R - (yc - C0) ** 2);
    const g = mesh(new THREE.SphereGeometry(R, 64, 40, 0, TAU, 0, th), glassMat(0.1, "#e6f8ff")); g.position.y = C0; helmet.add(g);
    const rim = mesh(new THREE.SphereGeometry(R + 0.003, 64, 40, 0, TAU, 0, th), fresnel("#cdeeff", 0.45, 3.0)); rim.position.y = C0; helmet.add(rim);
    const collar = mesh(new THREE.TorusGeometry(rr, 0.035, 14, 64), glossy("#0f8f86", 0.25)); collar.rotation.x = Math.PI / 2; collar.position.y = yc; helmet.add(collar);
    const shine = mesh(new THREE.RingGeometry(0.44, 0.5, 48, 1, 0.5, 0.9), haloM("#ffffff", 0.18)); shine.position.set(0, C0, 0); helmet.add(shine); shine.userData.bill = true; }
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  const tg = new THREE.CircleGeometry(0.07, 16); tg.rotateX(-Math.PI / 2);
  const trail = new THREE.InstancedMesh(tg, haloM("#ffc24a", 0.85), 70); trail.frustumCulled = false; scene.add(trail);
  const fl = new THREE.PlaneGeometry(0.06, 0.06), flakes = new THREE.InstancedMesh(fl, new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }), 220);
  flakes.frustumCulled = false; flakes.userData.seeds = Array.from({ length: 220 }, () => [r(), r(), r(), r()]); scene.add(flakes);
  shadowAll(magnifier);
  return { scene, key, rimA, rimB, fill, fog, clip, mats: M, mike, forest, soil, aerial, fields, macro, lab, glass, props: { magnifier, pod, helmet, sparkles, rings, trail, flakes } };
};

export type Name = "mike" | "helmet" | "forest" | "trees" | "far" | "soil" | "aerial" | "fields" | "macro" | "lab" | "glass" | "magnifier" | "pod" | "sparkles" | "rings" | "trail" | "flakes";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, helmet: P.helmet, forest: w.forest.root, trees: w.forest.trees, far: w.forest.far, soil: w.soil.root, aerial: w.aerial.root, fields: w.fields.root, macro: w.macro.root,
    lab: w.lab.root, glass: w.glass.root, magnifier: P.magnifier, pod: P.pod, sparkles: P.sparkles, rings: P.rings[0], trail: P.trail, flakes: P.flakes };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  if (on.has("forest") && !on.has("trees")) w.forest.trees.visible = true;
  for (const m of P.rings) m.visible = on.has("rings");
};
