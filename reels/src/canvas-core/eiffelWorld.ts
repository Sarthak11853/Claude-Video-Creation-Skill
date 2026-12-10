// THE EIFFEL TOWER'S WORLD. Characters and props of "The Eiffel Tower Grows Taller in Summer!", built once
// (memo) and posed from the frame alone by the shots in eiffel.ts.
//
//   Tower      the four-legged wrought-iron lattice tower, built from its real profile (1 unit = 100 m, 3.3 units
//              to the antenna tip): four square lattice legs that curve inwards from stone piers, the great
//              arches under the first platform, the legs merging into one tapering shaft above the second
//              platform, the top cabin and the antenna. Every girder is a box-section member in one instanced
//              mesh, so a tint (summer warmth, winter chill, the sunny side against the shady side) is one
//              colour per member. The bronze runs darker at the foot and lighter at the top, like the real
//              paint. Three copies: the big tower on the lawn and two models for the comparisons.
//   Lawn       the Champ de Mars, idealised: striped lawns either side of a gravel avenue, rows of round
//              trees, Paris street lamps, benches, low cream city blocks with blue-grey mansard roofs in the
//              haze, clouds. setSeason() turns it all to snow (and back).
//   Kit        Mike (from the tortoise film) with a thumb and a winter scarf, a tiny measuring tape, a
//              magnifier, a closed toolbox, a thermometer without markings, display plinths, his glass
//              capsule, an atom lattice (metal spheres on springy bonds), a sun, a snowflake, falling snow,
//              sparkles, guide lines, the glowing loop the tower's tip traces, strolling visitors.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { buildPerson, haloCard, type Person } from "./glowWorld";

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
const DOT = (() => { const s = 64, d = new Uint8Array(s * s * 4); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const r = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2), a = Math.min(1, Math.max(0, 1 - r) ** 2 * 1.3 + (r < 0.25 ? 0.6 : 0)); d.set([255, 255, 255, Math.round(255 * a)], (y * s + x) * 4); } const t = new THREE.DataTexture(d, s, s, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();

// ---------------------------------------------------------------- THE TOWER
// the profile, from the real tower (1 unit = 100 m): legs from the piers to the first platform (57 m), legs
// converging to the second platform (115 m), one shaft to the top platform (276 m), antenna to 330 m
export const P1 = 0.57, P2 = 1.15, P3 = 2.76, TIP = 3.3, PIER = 0.02;
const legC = (y: number) => (y <= P1 ? 0.3 + 0.22 * Math.pow(1 - y / P1, 1.6) : 0.3 - 0.14 * Math.pow((y - P1) / (P2 - P1), 0.9));
const legS = (y: number) => (y <= P1 ? 0.085 - 0.025 * (y / P1) : 0.06 - 0.015 * ((y - P1) / (P2 - P1)));
const shaftH = (y: number) => 0.045 + 0.155 * Math.pow(Math.max(0, P3 - y) / (P3 - P2), 1.7);
export type Tint = { warm?: number; cool?: number; side?: number; snow?: number };
const BRONZE_LO = new THREE.Color("#6a4230"), BRONZE_HI = new THREE.Color("#b07a52"), WARM = new THREE.Color("#ff8f3c"), COOL = new THREE.Color("#7aa4ff"), SNOW = new THREE.Color("#eef4ff");
export type Tower = { root: THREE.Group; body: THREE.Group; bars: THREE.InstancedMesh; mid: Float32Array; solids: { m: THREE.MeshPhysicalMaterial; x: number; y: number }[]; key: string; tip: THREE.Object3D; beacon: THREE.Mesh; beaconHalo: THREE.Mesh };
const towerColor = (out: THREE.Color, x: number, y: number, t: Tint) => {
  out.copy(BRONZE_LO).lerp(BRONZE_HI, Math.min(1, y / 2.4));
  let w = t.warm ?? 0, c = t.cool ?? 0;
  if (t.side) { const k = THREE.MathUtils.clamp(-x / 0.08, -1, 1); w += t.side * Math.max(0, k); c += t.side * Math.max(0, -k); }
  if (w > 0) out.lerp(WARM, Math.min(1, w) * 0.78);
  if (c > 0) out.lerp(COOL, Math.min(1, c) * 0.72);
  if (t.snow) out.lerp(SNOW, t.snow * 0.18);
  return out;
};
export const tintTower = (tw: Tower, t: Tint) => {
  const key = [t.warm ?? 0, t.cool ?? 0, t.side ?? 0, t.snow ?? 0].map((v) => v.toFixed(3)).join(",");
  if (key === tw.key) return; tw.key = key;
  const c = new THREE.Color();
  for (let i = 0; i < tw.bars.count; i++) tw.bars.setColorAt(i, towerColor(c, tw.mid[i * 3], tw.mid[i * 3 + 1], t));
  tw.bars.instanceColor!.needsUpdate = true;
  for (const s of tw.solids) towerColor(s.m.color, s.x, s.y, t);
};
const buildTower = (): Tower => {
  const bars: [THREE.Vector3, THREE.Vector3, number][] = [];
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const add = (a: THREE.Vector3, b: THREE.Vector3, r: number) => bars.push([a, b, r]);
  type Ring = { cx: number; cz: number; s: number; y: number };
  const corners = (r: Ring) => [V(r.cx - r.s, r.y, r.cz - r.s), V(r.cx + r.s, r.y, r.cz - r.s), V(r.cx + r.s, r.y, r.cz + r.s), V(r.cx - r.s, r.y, r.cz + r.s)];
  const column = (rings: Ring[], rc: (y: number) => number, rb: (y: number) => number, skipRing: (k: number) => boolean = () => false) => {
    for (let k = 0; k < rings.length; k++) {
      const A = corners(rings[k]);
      if (!skipRing(k)) for (let i = 0; i < 4; i++) add(A[i], A[(i + 1) % 4], rb(rings[k].y) * 1.15);
      if (k === rings.length - 1) break;
      const B = corners(rings[k + 1]), y = (rings[k].y + rings[k + 1].y) / 2;
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        add(A[i], B[i], rc(y));
        add(A[i], B[j], rb(y)); add(A[j], B[i], rb(y));
      }
    }
  };
  // the four legs, piers to the second platform
  for (const [dx, dz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const rings: Ring[] = [];
    const n1 = 6, n2 = 6;
    for (let k = 0; k <= n1; k++) { const y = PIER + (P1 - PIER) * (k / n1); rings.push({ cx: dx * legC(y), cz: dz * legC(y), s: legS(y), y }); }
    for (let k = 1; k <= n2; k++) { const y = P1 + (P2 - P1) * (k / n2); rings.push({ cx: dx * legC(y), cz: dz * legC(y), s: legS(y), y }); }
    column(rings, () => 0.0125, () => 0.0058);
  }
  // the shaft, second platform to the top
  { const rings: Ring[] = []; let y = P2;
    while (y < P3 - 0.04) { rings.push({ cx: 0, cz: 0, s: shaftH(y), y }); y += Math.max(0.07, 1.25 * shaftH(y)); }
    rings.push({ cx: 0, cz: 0, s: shaftH(P3), y: P3 });
    column(rings, (yy) => 0.0045 + 0.0055 * (shaftH(yy) / 0.2), (yy) => 0.0026 + 0.0026 * (shaftH(yy) / 0.2)); }
  // the great arches, one on each face, under the first platform (a double arch with ties)
  for (let f = 0; f < 4; f++) {
    const a = (f / 4) * TAU, ux = Math.cos(a), uz = Math.sin(a);          // face normal
    const yS = 0.17, yA = 0.49, half = legC(yS) - legS(yS) * 0.4, depth = legC(yS) + legS(yS) * 0.55;
    const pt = (th: number, lift: number) => { const x = half * Math.cos(th), y = yS + (yA - yS) * Math.sin(th) + lift; return V(ux * depth - uz * x, y, uz * depth + ux * x); };
    const N = 22;
    for (let k = 0; k < N; k++) { const t0 = (k / N) * Math.PI, t1 = ((k + 1) / N) * Math.PI; add(pt(t0, 0), pt(t1, 0), 0.0085); add(pt(t0, 0.04), pt(t1, 0.04), 0.005); if (k % 2 === 0) add(pt(t0, 0), pt(t1, 0.04), 0.0032); }
    for (let k = 1; k < 8; k++) { const th = (k / 8) * Math.PI, p = pt(th, 0.04); if (p.y < P1 - 0.02) add(p, V(p.x, P1 - 0.005, p.z), 0.0032); }
  }
  // cross girders tying the legs together just under the second platform
  for (let f = 0; f < 4; f++) {
    const a = (f / 4) * TAU, ux = Math.cos(a), uz = Math.sin(a), y = P2 - 0.03, d = legC(y) + legS(y) * 0.5, half = legC(y) - legS(y);
    add(V(ux * d - uz * half, y, uz * d + ux * half), V(ux * d + uz * half, y, uz * d - ux * half), 0.007);
    add(V(ux * d - uz * half, y - 0.1, uz * d + ux * half), V(ux * d + uz * half, y, uz * d - ux * half), 0.004);
    add(V(ux * d + uz * half, y - 0.1, uz * d - ux * half), V(ux * d - uz * half, y, uz * d + ux * half), 0.004);
  }
  // the antenna mast above the top platform (plain members, a few rings)
  { const y0 = P3 + 0.1; for (let k = 0; k < 6; k++) { const ya = y0 + (k / 6) * (TIP - y0 - 0.05), yb = y0 + ((k + 1) / 6) * (TIP - y0 - 0.05); add(V(0, ya, 0), V(0, yb, 0), 0.0075 - k * 0.0008); } }

  // one instanced mesh of box-section members, each with its own frame (flat to its face)
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const inst = new THREE.InstancedMesh(unit, new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.42, metalness: 0.35, clearcoat: 0.35, clearcoatRoughness: 0.35 }), bars.length);
  const mid = new Float32Array(bars.length * 3), m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  bars.forEach(([a, b, r], i) => {
    Y.subVectors(b, a); const len = Y.length(); Y.normalize();
    const c = a.clone().add(b).multiplyScalar(0.5);
    // X: horizontal and across the member; for a vertical-ish member, across the radial direction
    if (Math.abs(Y.y) > 0.98) { X.set(c.x, 0, c.z); if (X.lengthSq() < 1e-8) X.set(1, 0, 0); X.normalize(); X.set(-X.z, 0, X.x); } else { X.crossVectors(up, Y); if (X.lengthSq() < 1e-8) X.set(1, 0, 0); X.normalize(); }
    Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z).normalize();
    m.makeBasis(X.clone().multiplyScalar(r * 2), Y.clone().multiplyScalar(len + r * 1.2), Z.clone().multiplyScalar(r * 2)); m.setPosition(c);
    inst.setMatrixAt(i, m); mid.set([c.x, c.y, c.z], i * 3); inst.setColorAt(i, new THREE.Color("#ffffff"));
  });
  inst.castShadow = true; inst.receiveShadow = true; inst.frustumCulled = false;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.add(inst);
  const solids: Tower["solids"] = [];
  const solid = (g: THREE.BufferGeometry, x: number, y: number, z: number, rough = 0.5) => { const mat = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: rough, metalness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.3 }); const s = mesh(g, mat); s.position.set(x, y, z); body.add(s); solids.push({ m: mat, x, y }); s.castShadow = true; s.receiveShadow = true; return s; };
  // piers: pale stone blocks under each leg
  const stone = satin("#d9cdb5", 0.85);
  for (const [dx, dz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const p = mesh(new RoundedBoxGeometry(0.22, PIER * 2, 0.22, 3, 0.006), stone); p.position.set(dx * legC(0), 0, dz * legC(0)); p.receiveShadow = true; p.castShadow = true; body.add(p); }
  // first platform: a square frame with a balcony rail and a frieze band below
  { const o = 0.41, w = 0.13, th = 0.045, y = P1 + th / 2;
    for (let f = 0; f < 4; f++) { const a = (f / 4) * TAU, ux = Math.cos(a), uz = Math.sin(a), d = o - w / 2;
      const g = new RoundedBoxGeometry(Math.abs(ux) > 0.5 ? w : 2 * o, th, Math.abs(ux) > 0.5 ? 2 * o : w, 2, 0.008); solid(g, ux * d, y, uz * d);
      const band = new RoundedBoxGeometry(Math.abs(ux) > 0.5 ? 0.012 : 2 * o - 0.01, 0.035, Math.abs(ux) > 0.5 ? 2 * o - 0.01 : 0.012, 2, 0.004); solid(band, ux * (o - 0.004), P1 - 0.012, uz * (o - 0.004), 0.6);
      const rail = new RoundedBoxGeometry(Math.abs(ux) > 0.5 ? 0.008 : 2 * o, 0.03, Math.abs(ux) > 0.5 ? 2 * o : 0.008, 2, 0.003); solid(rail, ux * (o - 0.004), P1 + th + 0.015, uz * (o - 0.004), 0.4); } }
  // second platform: a solid square deck with a rail
  { const o = 0.25, th = 0.035; solid(new RoundedBoxGeometry(2 * o, th, 2 * o, 2, 0.008), 0, P2 + th / 2, 0);
    for (let f = 0; f < 4; f++) { const a = (f / 4) * TAU, ux = Math.cos(a), uz = Math.sin(a); solid(new RoundedBoxGeometry(Math.abs(ux) > 0.5 ? 0.007 : 2 * o, 0.026, Math.abs(ux) > 0.5 ? 2 * o : 0.007, 2, 0.003), ux * (o - 0.003), P2 + th + 0.013, uz * (o - 0.003), 0.4); } }
  // the top: platform, cabin, lantern, mast
  solid(new RoundedBoxGeometry(0.15, 0.02, 0.15, 2, 0.005), 0, P3 + 0.01, 0);
  solid(new RoundedBoxGeometry(0.11, 0.06, 0.11, 2, 0.01), 0, P3 + 0.05, 0);
  solid(new THREE.CylinderGeometry(0.03, 0.045, 0.05, 20), 0, P3 + 0.105, 0);
  solid(new THREE.SphereGeometry(0.03, 20, 12, 0, TAU, 0, Math.PI / 2), 0, P3 + 0.13, 0);
  for (let k = 0; k < 3; k++) solid(new THREE.CylinderGeometry(0.012 - k * 0.002, 0.012 - k * 0.002, 0.012, 16), 0, P3 + 0.25 + k * 0.1, 0);
  const tip = new THREE.Object3D(); tip.position.set(0, TIP, 0); body.add(tip);
  const beacon = mesh(sphere(0.012, 16, 12), glow("#ffe9a8", 2.2)); beacon.position.set(0, TIP, 0); body.add(beacon);
  const beaconHalo = haloCard("#ffe2a0", 0.12, 0.0); beaconHalo.position.set(0, TIP, 0); body.add(beaconHalo);
  const tw: Tower = { root, body, bars: inst, mid, solids, key: "", tip, beacon, beaconHalo };
  tintTower(tw, {});
  return tw;
};
export const towerTop = (tw: Tower) => tw.tip.getWorldPosition(new THREE.Vector3());

// ---------------------------------------------------------------- LAWN, CITY, SKY
const tex = (w: number, h: number, paint: (d: Uint8Array) => void, repeat = false) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
/** windows and a cornice on a cream wall, for the city blocks */
const facade = () => tex(64, 64, (d) => {
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const wx = x % 16, wy = y % 16, win = wx > 4 && wx < 12 && wy > 3 && wy < 13, corn = y % 16 === 0 || y % 16 === 1;
    const c = win ? [70, 92, 130] : corn ? [214, 200, 172] : [242, 230, 206];
    d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4);
  }
}, true);
export type Season = { winter: boolean };
export type Lawn = { root: THREE.Group; ground: THREE.Mesh; summerMat: THREE.MeshStandardMaterial; winterMat: THREE.MeshStandardMaterial; paths: THREE.MeshStandardMaterial; leaves: THREE.MeshStandardMaterial; hedges: THREE.MeshStandardMaterial;
  grass: THREE.InstancedMesh; flowers: THREE.InstancedMesh; roofs: THREE.MeshStandardMaterial; clouds: THREE.Group; snowCaps: THREE.Group; season: string };
const buildLawn = (): Lawn => {
  const root = new THREE.Group(), r = rand(5);
  // ground: mowing stripes along the avenue; a flat plane (the camera never sees its edge through the haze)
  const gg = new THREE.PlaneGeometry(1600, 1600, 200, 200); gg.rotateX(-Math.PI / 2);
  { const p = gg.getAttribute("position"), col = new Float32Array(p.count * 3), a = new THREE.Color("#5cc23e"), b = new THREE.Color("#46ad37"), far = new THREE.Color("#a3d77a"), t = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); t.copy(Math.floor(x / 7) % 2 === 0 ? a : b).lerp(far, Math.min(1, Math.hypot(x, z - 60) / 700) * 0.7); col.set([t.r, t.g, t.b], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); }
  const summerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), winterMat = new THREE.MeshStandardMaterial({ color: "#f2f6ff", roughness: 0.75 });
  const ground = mesh(gg, summerMat); ground.receiveShadow = true; root.add(ground);
  // gravel: the long central avenue and a square around the tower's feet
  const paths = new THREE.MeshStandardMaterial({ color: "#e6d3ad", roughness: 0.95 });
  const av = mesh(new THREE.PlaneGeometry(18, 520), paths); av.rotation.x = -Math.PI / 2; av.position.set(0, 0.02, 270); av.receiveShadow = true; root.add(av);
  const sq = mesh(new THREE.PlaneGeometry(64, 64), paths); sq.rotation.x = -Math.PI / 2; sq.position.set(0, 0.02, 0); sq.receiveShadow = true; root.add(sq);
  for (const z of [118, 250]) { const cr = mesh(new THREE.PlaneGeometry(150, 8), paths); cr.rotation.x = -Math.PI / 2; cr.position.set(0, 0.021, z); cr.receiveShadow = true; root.add(cr); }
  // low clipped hedges along the lawns
  const hedges = new THREE.MeshStandardMaterial({ color: "#2f8f3e", roughness: 0.85 });
  for (const sx of [-1, 1]) for (let k = 0; k < 9; k++) { const h = mesh(new RoundedBoxGeometry(1.2, 0.8, 24, 3, 0.35), hedges); h.position.set(sx * 9.8, 0.4, 50 + k * 30); h.castShadow = h.receiveShadow = true; root.add(h); }
  // tree rows: instanced trunks and round crowns
  const leaves = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8 });
  const spots: [number, number, number][] = [];
  for (const sx of [-1, 1]) for (const lane of [30, 40]) for (let z = 40; z < 400; z += 13) spots.push([sx * (lane + (r() - 0.5) * 2), z + (r() - 0.5) * 3, 0.85 + r() * 0.35]);
  for (let i = 0; i < 26; i++) { const a = -0.9 + (i / 25) * 1.8, d = 70 + r() * 20; spots.push([Math.sin(a) * d, -Math.cos(a) * d - 10, 0.9 + r() * 0.4]); }
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.35, 3.2, 10), satin("#7a5233", 0.85), spots.length);
  const crowns = new THREE.InstancedMesh(lumpy(2.2, 9, 0.12, 3), leaves, spots.length * 3);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    spots.forEach(([x, z, s], i) => {
      m.compose(new THREE.Vector3(x, 1.6 * s, z), q, new THREE.Vector3(s, s, s)); trunks.setMatrixAt(i, m);
      for (let k = 0; k < 3; k++) { const ss = s * (0.8 + r() * 0.35); m.compose(new THREE.Vector3(x + (r() - 0.5) * 2 * s, (4.2 + k * 1.3 + r() * 0.6) * s, z + (r() - 0.5) * 2 * s), q, new THREE.Vector3(ss, ss * 0.9, ss)); crowns.setMatrixAt(i * 3 + k, m); crowns.setColorAt(i * 3 + k, c.set("#3fae45").lerp(new THREE.Color(r() < 0.5 ? "#7fd04a" : "#23884a"), r() * 0.8)); }
    }); }
  trunks.castShadow = crowns.castShadow = true; trunks.receiveShadow = crowns.receiveShadow = true; root.add(trunks, crowns);
  // snow caps on the crowns (winter only): flattened white domes
  const snowCaps = new THREE.Group(); snowCaps.visible = false; root.add(snowCaps);
  { const caps = new THREE.InstancedMesh(new THREE.SphereGeometry(2.0, 24, 12, 0, TAU, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({ color: "#f8fbff", roughness: 0.7 }), spots.length * 3), m = new THREE.Matrix4();
    for (let i = 0; i < spots.length * 3; i++) { crowns.getMatrixAt(i, m); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); p.y += 0.35 * s.y; m.compose(p, q, s.multiplyScalar(1.02)); caps.setMatrixAt(i, m); }
    snowCaps.add(caps); }
  // grass tufts and little flowers around the avenue near the camera
  const blade = new THREE.ConeGeometry(0.03, 0.26, 4, 1); blade.translate(0, 0.13, 0);
  const NG = 9000, grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ roughness: 0.8 }), NG);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    for (let i = 0; i < NG; i++) { const sx = r() < 0.5 ? -1 : 1, x = sx * (10.6 + Math.pow(r(), 1.5) * 22), z = 135 + r() * 75; e.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); q.setFromEuler(e); const s = 0.7 + r() * 0.8;
      m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s * (0.8 + r() * 0.7), s)); grass.setMatrixAt(i, m); grass.setColorAt(i, c.set("#2f9a35").lerp(new THREE.Color("#a6e05a"), r() * 0.8)); } }
  grass.receiveShadow = true; root.add(grass);
  const NF = 900, flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 1), new THREE.MeshPhysicalMaterial({ roughness: 0.5, sheen: 0.5 }), NF);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), fc = ["#ff7eb6", "#ffd84d", "#ffffff", "#b58cff", "#ff6a5a"];
    for (let i = 0; i < NF; i++) { const sx = r() < 0.5 ? -1 : 1, x = sx * (11 + Math.pow(r(), 1.3) * 20), z = 145 + r() * 60, s = 0.7 + r() * 0.8; m.compose(new THREE.Vector3(x, 0.24 * s, z), q, new THREE.Vector3(s, s * 0.7, s)); flowers.setMatrixAt(i, m); flowers.setColorAt(i, c.set(fc[Math.floor(r() * fc.length)])); } }
  root.add(flowers);
  // Paris street lamps and benches along the avenue
  const ironG = glossy("#1f3b2c", 0.35);
  for (const sx of [-1, 1]) for (let k = 0; k < 8; k++) {
    const g = new THREE.Group(); g.position.set(sx * 8.6, 0, 122 + k * 16); root.add(g);
    const post = mesh(new THREE.CylinderGeometry(0.07, 0.12, 3.6, 12), ironG); post.position.y = 1.8; g.add(post);
    const foot = mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.4, 12), ironG); foot.position.y = 0.2; g.add(foot);
    const cage = mesh(new THREE.CylinderGeometry(0.26, 0.16, 0.5, 6), new THREE.MeshPhysicalMaterial({ color: "#fff3c8", roughness: 0.2, transmission: 0, emissive: new THREE.Color("#ffe2a0"), emissiveIntensity: 0.35 })); cage.position.y = 3.85; g.add(cage);
    const cap = mesh(new THREE.ConeGeometry(0.33, 0.3, 6), ironG); cap.position.y = 4.25; g.add(cap);
    const knob = mesh(sphere(0.06, 12, 8), ironG); knob.position.y = 4.45; g.add(knob);
    shadowAll(g);
    if (k % 2 === 1) { const b = new THREE.Group(); b.position.set(sx * 8.2, 0, 130 + k * 16); b.rotation.y = -sx * Math.PI / 2; root.add(b);
      for (let s = 0; s < 3; s++) { const slat = mesh(new RoundedBoxGeometry(1.6, 0.06, 0.12, 2, 0.02), glossy("#2f6b4a", 0.4)); slat.position.set(0, 0.45, -0.15 + s * 0.15); b.add(slat); }
      for (let s = 0; s < 2; s++) { const back = mesh(new RoundedBoxGeometry(1.6, 0.1, 0.05, 2, 0.02), glossy("#2f6b4a", 0.4)); back.position.set(0, 0.65 + s * 0.16, -0.26); b.add(back); }
      for (const lx of [-0.7, 0.7]) { const leg = mesh(new RoundedBoxGeometry(0.06, 0.45, 0.4, 2, 0.02), ironG); leg.position.set(lx, 0.22, -0.05); b.add(leg); }
      shadowAll(b); }
  }
  // the city: cream blocks with blue-grey mansard roofs in a ring beyond the park
  const roofs = new THREE.MeshStandardMaterial({ color: "#7d8ca8", roughness: 0.6 });
  { const blocks: [number, number, number, number, number, number][] = [];
    for (let i = 0; i < 120; i++) { const a = (i / 120) * TAU + r() * 0.03, d = 260 + r() * 140; const x = Math.sin(a) * d, z = -Math.cos(a) * d + 60; if (z > 120 && Math.abs(x) < 220) continue; blocks.push([x, z, 24 + r() * 26, 18 + r() * 8, 18 + r() * 16, Math.atan2(x, -(z - 60))]); }
    const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: facade(), roughness: 0.85 }), blocks.length);
    const roofG = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.78, Math.SQRT1_2, 1, 4, 1); roofG.rotateY(Math.PI / 4);
    const rf = new THREE.InstancedMesh(roofG, roofs, blocks.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    blocks.forEach(([x, z, w, h, dd, yaw], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw); m.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(w, h, dd)); walls.setMatrixAt(i, m); m.compose(new THREE.Vector3(x, h + 3, z), q, new THREE.Vector3(w, 6, dd)); rf.setMatrixAt(i, m); });
    root.add(walls, rf); }
  // clouds: soft white puffs, far away
  const clouds = new THREE.Group(); root.add(clouds);
  { const cm = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: new THREE.Color("#fff6ea"), emissiveIntensity: 0.45, fog: false });
    for (let i = 0; i < 9; i++) { const cl = new THREE.Group(), a = -1.2 + (i / 8) * 2.4 + (r() - 0.5) * 0.2, d = 520 + r() * 120; for (let k = 0; k < 6; k++) { const b = mesh(sphere(14 + r() * 14, 24, 16), cm); b.position.set((k - 2.5) * 16, r() * 10, r() * 8); b.scale.y = 0.68; cl.add(b); } cl.position.set(Math.sin(a) * d, 110 + r() * 120, -Math.cos(a) * d + 60); cl.lookAt(0, cl.position.y, 60); clouds.add(cl); } }
  return { root, ground, summerMat, winterMat, paths, leaves, hedges, grass, flowers, roofs, clouds, snowCaps, season: "" };
};
/** summer or winter, set every frame (the materials are shared) */
export const setSeason = (l: Lawn, winter: boolean) => {
  const key = winter ? "w" : "s"; if (l.season === key) return; l.season = key;
  l.ground.material = winter ? l.winterMat : l.summerMat;
  l.paths.color.set(winter ? "#e9eef8" : "#e6d3ad");
  l.leaves.color.set(winter ? "#7d9aa0" : "#ffffff");
  l.hedges.color.set(winter ? "#dfe9f2" : "#2f8f3e");
  l.roofs.color.set(winter ? "#e8eef8" : "#7d8ca8");
  l.grass.visible = !winter; l.flowers.visible = !winter; l.snowCaps.visible = winter;
};

// ---------------------------------------------------------------- KIT
const buildTape = () => {
  const g = new THREE.Group();
  const caseM = mesh(new RoundedBoxGeometry(0.16, 0.16, 0.07, 4, 0.03), glossy("#ffd23f", 0.3)); g.add(caseM);
  const hub = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.065, 24), glossy("#2a2f45", 0.3)); hub.rotation.x = Math.PI / 2; g.add(hub);
  const blade = new THREE.Group(); blade.position.set(0.0, 0.065, 0); g.add(blade);
  const strip = mesh(new THREE.BoxGeometry(0.045, 1, 0.006), metal("#ffe27a", 0.3)); strip.position.y = 0.5; blade.add(strip);
  const hook = mesh(new THREE.BoxGeometry(0.036, 0.012, 0.03), metal("#c9d1e3", 0.2)); hook.name = "hook"; blade.add(hook);
  shadowAll(g);
  return { root: g, blade, strip, hook };
};
const buildToolbox = () => {
  const g = new THREE.Group(), red = glossy("#e8473f", 0.3);
  const box = mesh(new RoundedBoxGeometry(0.62, 0.3, 0.32, 4, 0.04), red); box.position.y = 0.15; g.add(box);
  const lid = mesh(new RoundedBoxGeometry(0.64, 0.08, 0.34, 4, 0.03), glossy("#c9302b", 0.3)); lid.position.y = 0.33; g.add(lid);
  const handle = mesh(new THREE.TorusGeometry(0.11, 0.018, 12, 32, Math.PI), glossy("#2a2f45", 0.3)); handle.position.y = 0.37; g.add(handle);
  for (const sx of [-1, 1]) { const latch = mesh(new RoundedBoxGeometry(0.06, 0.07, 0.02, 2, 0.008), metal("#d9dee6", 0.2)); latch.position.set(sx * 0.18, 0.28, 0.17); g.add(latch); }
  shadowAll(g); return g;
};
const buildMagnifier = () => {
  const g = new THREE.Group();
  const ring = mesh(new THREE.TorusGeometry(0.16, 0.022, 16, 64), metal("#e0b04a", 0.2)); ring.position.y = 0.36; g.add(ring);
  const lens = mesh(new THREE.CircleGeometry(0.16, 48), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.02, transparent: true, opacity: 0.25, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); lens.position.y = 0.36; g.add(lens);
  const handle = mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.22, 16), glossy("#0f8f86", 0.3)); handle.position.y = 0.1; g.add(handle);
  return g;
};
export type Thermo = { root: THREE.Group; liquid: THREE.Mesh; glow: THREE.Mesh };
const buildThermometer = (): Thermo => {
  const g = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 32), glossy("#2a3a8a", 0.3)); base.position.y = 0.04; g.add(base);
  const bulb = mesh(sphere(0.13, 32, 24), glossy("#ff3b3b", 0.2)); bulb.position.y = 0.2; g.add(bulb);
  const glass = mesh(new THREE.CapsuleGeometry(0.065, 1.0, 8, 24), new THREE.MeshPhysicalMaterial({ color: "#e8fbff", roughness: 0.04, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false })); glass.position.y = 0.82; g.add(glass);
  const liquid = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 20), glossy("#ff3b3b", 0.2)); liquid.position.y = 0.3; g.add(liquid);
  const h = haloCard("#ff7a5a", 0.6, 0.0); h.position.y = 0.2; g.add(h);
  for (const sx of [-1, 1]) { const clip = mesh(new RoundedBoxGeometry(0.05, 0.09, 0.05, 2, 0.015), metal("#d9dee6", 0.2)); clip.position.set(sx * 0.08, 0.36, 0); g.add(clip); }
  shadowAll(base); bulb.castShadow = true;
  return { root: g, liquid, glow: h };
};
export type Plinth = { root: THREE.Group; top: number };
const buildPlinth = (r = 0.42, h = 0.75): Plinth => {
  const g = new THREE.Group(), marble = glossy("#f4efe6", 0.35);
  const col = mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.9, h, 48), marble); col.position.y = h / 2; g.add(col);
  const cap = mesh(new THREE.CylinderGeometry(r, r, 0.06, 48), marble); cap.position.y = h + 0.03; g.add(cap);
  const foot = mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.06, 0.08, 48), marble); foot.position.y = 0.04; g.add(foot);
  const band = mesh(new THREE.TorusGeometry(r * 0.99, 0.012, 10, 64), metal("#e0b04a", 0.2)); band.rotation.x = Math.PI / 2; band.position.y = h + 0.06; g.add(band);
  shadowAll(g); return { root: g, top: h + 0.06 };
};
export const buildCapsule = () => {
  const g = new THREE.Group();
  const gl = mesh(sphere(0.78, 64, 40), new THREE.MeshPhysicalMaterial({ color: "#c6f6ff", roughness: 0.05, transparent: true, opacity: 0.17, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide })); gl.position.y = 0.5; g.add(gl);
  const collar = mesh(new THREE.TorusGeometry(0.62, 0.09, 20, 96), glossy("#17b8ab", 0.25)); collar.rotation.x = Math.PI / 2; g.add(collar);
  const base = mesh(sphere(0.6, 48, 24), glossy("#e9eef7", 0.3)); base.scale.set(1, 0.32, 1); base.position.y = -0.06; g.add(base);
  const lampB = mesh(sphere(0.08, 16, 12), glow("#ffe680", 2)); lampB.position.set(0, 0.05, 0.62); g.add(lampB); const lh = haloCard("#ffe680", 0.5, 0.4); lh.position.copy(lampB.position); g.add(lh);
  for (const sx of [-1, 1]) { const fin = mesh(new RoundedBoxGeometry(0.08, 0.22, 0.3, 3, 0.03), glossy("#ff8a5c", 0.3)); fin.position.set(sx * 0.62, -0.08, -0.2); g.add(fin); }
  return g;
};
export type Atoms = { root: THREE.Group; balls: THREE.InstancedMesh; bonds: THREE.InstancedMesh; grid: [number, number, number][]; links: [number, number][]; seeds: number[][] };
const AX = 4, AY = 4, AZ = 3;
const buildAtoms = (): Atoms => {
  const root = new THREE.Group(), grid: [number, number, number][] = [], links: [number, number][] = [];
  for (let z = 0; z < AZ; z++) for (let y = 0; y < AY; y++) for (let x = 0; x < AX; x++) grid.push([x - (AX - 1) / 2, y - (AY - 1) / 2, z - (AZ - 1) / 2]);
  const id = (x: number, y: number, z: number) => z * AX * AY + y * AX + x;
  for (let z = 0; z < AZ; z++) for (let y = 0; y < AY; y++) for (let x = 0; x < AX; x++) { if (x < AX - 1) links.push([id(x, y, z), id(x + 1, y, z)]); if (y < AY - 1) links.push([id(x, y, z), id(x, y + 1, z)]); if (z < AZ - 1) links.push([id(x, y, z), id(x, y, z + 1)]); }
  const balls = new THREE.InstancedMesh(sphere(0.17, 40, 28), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.18, metalness: 0.75, clearcoat: 1, clearcoatRoughness: 0.08 }), grid.length);
  const bonds = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 14), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.3, clearcoat: 1, transparent: true, opacity: 0.9 }), links.length);
  balls.frustumCulled = bonds.frustumCulled = false; balls.castShadow = true;
  const c = new THREE.Color(); for (let i = 0; i < grid.length; i++) balls.setColorAt(i, c.set("#c8d4e8")); for (let i = 0; i < links.length; i++) bonds.setColorAt(i, c.set("#9fe8ff"));
  root.add(balls, bonds);
  const r = rand(808), seeds = grid.map(() => [r(), r(), r(), r(), r(), r()]);
  return { root, balls, bonds, grid, links, seeds };
};
/** the lattice at a temperature: heat 0..1 widens the jiggle and (slightly, exaggerated) the spacing */
export const poseAtoms = (a: Atoms, f: number, heat: number) => {
  const sp = 0.62 * (1 + 0.16 * heat), amp = 0.025 + 0.085 * heat, sPd = 1 + 1.6 * heat, P: THREE.Vector3[] = [], m = new THREE.Matrix4(), c = new THREE.Color();
  const cold = new THREE.Color("#c8d4e8"), hot = new THREE.Color("#ffb064");
  a.grid.forEach(([x, y, z], i) => {
    const s = a.seeds[i], t = f * 0.35 * sPd;
    const p = new THREE.Vector3(x * sp + amp * Math.sin(t * (1 + s[0]) + s[1] * TAU), y * sp + amp * Math.sin(t * (1.1 + s[2]) + s[3] * TAU), z * sp + amp * Math.sin(t * (0.9 + s[4]) + s[5] * TAU));
    P.push(p); m.makeTranslation(p.x, p.y, p.z); a.balls.setMatrixAt(i, m); a.balls.setColorAt(i, c.copy(cold).lerp(hot, heat));
  });
  const Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  a.links.forEach(([i, j], k) => { const d = P[j].clone().sub(P[i]), len = d.length(); q.setFromUnitVectors(Y, d.normalize()); m.compose(P[i].clone().add(P[j]).multiplyScalar(0.5), q, new THREE.Vector3(0.028, len, 0.028)); a.bonds.setMatrixAt(k, m); a.bonds.setColorAt(k, c.set("#9fe8ff").lerp(new THREE.Color("#ffd27a"), heat)); });
  a.balls.instanceMatrix.needsUpdate = true; a.bonds.instanceMatrix.needsUpdate = true; a.balls.instanceColor!.needsUpdate = true; a.bonds.instanceColor!.needsUpdate = true;
};
export type Sun = { root: THREE.Group; core: THREE.Mesh; halo: THREE.Mesh; rays: THREE.Group };
const buildSun = (): Sun => {
  const root = new THREE.Group();
  const core = mesh(sphere(1, 40, 28), glow("#ffd23a", 1.15)); root.add(core);
  const h = haloCard("#ffc85a", 6, 0.4); root.add(h);
  const rays = new THREE.Group(); rays.userData.bill = true; root.add(rays);
  for (let i = 0; i < 12; i++) { const ray = mesh(new THREE.PlaneGeometry(0.24, 1.0), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb52e").multiplyScalar(1.3), transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false, fog: false })); const a = (i / 12) * TAU; ray.position.set(Math.cos(a) * 1.65, Math.sin(a) * 1.65, 0); ray.rotation.z = a - Math.PI / 2; rays.add(ray); }
  (core.material as THREE.MeshBasicMaterial).fog = false; return { root, core, halo: h, rays };
};
const buildSnowflake = () => {
  const root = new THREE.Group(), ice = new THREE.MeshPhysicalMaterial({ color: "#d8f1ff", roughness: 0.1, clearcoat: 1, emissive: new THREE.Color("#7fd4ff"), emissiveIntensity: 0.45 });
  for (let i = 0; i < 6; i++) { const arm = new THREE.Group(); arm.rotation.z = (i / 6) * TAU; root.add(arm);
    const bar = mesh(new RoundedBoxGeometry(0.09, 1.0, 0.07, 2, 0.03), ice); bar.position.y = 0.5; arm.add(bar);
    for (const yy of [0.45, 0.72]) for (const sx of [-1, 1]) { const tw = mesh(new RoundedBoxGeometry(0.07, 0.28 - yy * 0.15, 0.06, 2, 0.025), ice); tw.position.set(sx * 0.09, yy + 0.06, 0); tw.rotation.z = -sx * 0.8; arm.add(tw); } }
  root.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 6), ice).rotateX(Math.PI / 2));
  const h = haloCard("#bfe8ff", 3.2, 0.35); root.add(h);
  return root;
};
export type Snow = { pts: THREE.Points; pos: Float32Array; seeds: number[][] };
const buildSnow = (): Snow => {
  const n = 900, pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.09, map: DOT, color: "#ffffff", transparent: true, depthWrite: false, opacity: 0.95, fog: false }));
  pts.frustumCulled = false; pts.renderOrder = 6;
  const r = rand(66), seeds = Array.from({ length: n }, () => [r(), r(), r(), r()]);
  return { pts, pos, seeds };
};
/** snow falling through a box around a point (w x h x d), from the frame */
export const snowAt = (s: Snow, f: number, c: THREE.Vector3, w: number, h: number, d: number, size = 0.09) => {
  for (let i = 0; i < s.seeds.length; i++) {
    const [a, b, e, sp] = s.seeds[i], fall = ((b + f * (0.004 + 0.003 * sp)) % 1);
    s.pos[i * 3] = c.x + (a - 0.5) * w + Math.sin(f / 23 + i) * 0.15; s.pos[i * 3 + 1] = c.y + h * (1 - fall); s.pos[i * 3 + 2] = c.z + (e - 0.5) * d;
  }
  (s.pts.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true; (s.pts.material as THREE.PointsMaterial).size = size;
};
/** a glowing ring (unit radius in XZ) revealed along its length with drawRange */
const buildLoop = () => {
  const pts = Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * TAU; return new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); });
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 192, 0.04, 10, true);
  const m = mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd35a").multiplyScalar(1.8), toneMapped: false, fog: false }));
  m.frustumCulled = false; m.renderOrder = 4; return m;
};
const buildGuide = (color: string) => { const g = new THREE.Group(); const bar = mesh(new THREE.BoxGeometry(1, 0.012, 0.012), glow(color, 1.8)); g.add(bar); for (const sx of [-1, 1]) { const end = mesh(sphere(0.018, 12, 8), glow(color, 2)); end.position.x = sx * 0.5; g.add(end); } return g; };

// ---------------------------------------------------------------- WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; warmLight: THREE.PointLight; coolLight: THREE.PointLight;
  tower: Tower; models: Tower[]; lawn: Lawn; mike: Mike; scarf: THREE.Group; thumb: THREE.Mesh; badge: THREE.Object3D;
  tape: ReturnType<typeof buildTape>; toolbox: THREE.Group; magnifier: THREE.Group; thermo: Thermo; plinths: Plinth[]; capsule: THREE.Group; atoms: Atoms;
  sun: Sun; flake: THREE.Group; snow: Snow; loop: THREE.Mesh; tipDot: THREE.Group; guides: THREE.Group[]; visitors: Person[]; sparkles: THREE.Group };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color("#cfe6ff"), 160, 900);
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.7); key.position.set(6, 9, 7); scene.add(key, key.target); softShadows(key, { size: 6, mapSize: 2048, far: 60 });
  const rimA = new THREE.DirectionalLight("#c79bff", 2.0); rimA.position.set(-6, 4, -7); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.3); rimB.position.set(7, 3, -6); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe8ff", "#6e9a3c", 1.0); scene.add(fill);
  const warmLight = new THREE.PointLight("#ffb060", 0, 6, 1.4), coolLight = new THREE.PointLight("#7fb0ff", 0, 6, 1.4); scene.add(warmLight, coolLight);
  const lawn = buildLawn(); scene.add(lawn.root);
  const tower = buildTower(); scene.add(tower.root);
  const models = [buildTower(), buildTower()]; models.forEach((m) => scene.add(m.root));
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  // a winter scarf: a knitted red ring tilted under the face screen, above the badge, and a hanging tail
  const scarf = new THREE.Group(); scarf.visible = false; mike.ballHead.add(scarf);
  { const knit = glossy("#e8473f", 0.6), stripe = glossy("#fff3e0", 0.6);
    const ring = mesh(new THREE.TorusGeometry(0.38, 0.044, 16, 72), knit); ring.position.set(0, -0.1025, -0.02); ring.rotation.x = Math.PI / 2 + 0.225; ring.scale.set(1, 0.93, 1); scarf.add(ring);
    for (const t of [0.18, 0.3]) { const tail = mesh(new RoundedBoxGeometry(0.1, t + 0.06, 0.035, 3, 0.015), knit); tail.position.set(0.18 + (t - 0.18) * 0.4, -0.2 - t / 2, 0.31 - (t - 0.18) * 0.2); tail.rotation.set(0.5, 0, 0.15 + (t - 0.18)); scarf.add(tail);
      const band = mesh(new RoundedBoxGeometry(0.104, 0.025, 0.04, 2, 0.01), stripe); band.position.copy(tail.position).add(new THREE.Vector3(0, -t / 2 + 0.02, 0)); band.rotation.copy(tail.rotation); scarf.add(band); } }
  const badge = mike.ballHead.children.find((c) => Math.abs(c.position.y + 0.22) < 1e-3 && Math.abs(c.position.z - 0.335) < 1e-3)!;
  const thumb = mesh(new THREE.CapsuleGeometry(0.022, 0.05, 6, 12), glossy("#0f8f86", 0.3)); thumb.visible = false; thumb.position.set(-0.02, 0.1, 0.02); mike.rig.limbs["arms.right"].end.add(thumb);
  const tape = buildTape(); scene.add(tape.root);
  const toolbox = buildToolbox(); scene.add(toolbox);
  const magnifier = buildMagnifier(); scene.add(magnifier);
  const thermo = buildThermometer(); scene.add(thermo.root);
  const plinths = [buildPlinth(), buildPlinth(), buildPlinth()]; plinths.forEach((p) => scene.add(p.root));
  const capsule = buildCapsule(); scene.add(capsule);
  const atoms = buildAtoms(); scene.add(atoms.root);
  const sun = buildSun(); scene.add(sun.root);
  const flake = buildSnowflake(); scene.add(flake);
  const snow = buildSnow(); scene.add(snow.pts);
  const loop = buildLoop(); scene.add(loop);
  const tipDot = new THREE.Group(); tipDot.add(mesh(sphere(0.05, 20, 14), glow("#fff1b0", 2.4))); tipDot.add(haloCard("#ffd35a", 0.5, 0.7)); scene.add(tipDot);
  const guides = [buildGuide("#7fb0ff"), buildGuide("#ffb35a"), buildGuide("#ffffff")]; guides.forEach((g) => scene.add(g));
  const VC = [{ sweater: "#ff8a5c", sweaterDeep: "#e86a40", pants: "#3b56a8" }, { sweater: "#6fc3ff", sweaterDeep: "#3f8fd8", pants: "#2a2f45", hair: "#d9a94a" }, { sweater: "#ffd23f", sweaterDeep: "#e0a82a", pants: "#4a3b8a", skin: "#c98d64" },
    { sweater: "#b58cff", sweaterDeep: "#8a5cf0", pants: "#2f6b4a", hair: "#1d1630", skin: "#8a5a3c" }, { sweater: "#7dd87a", sweaterDeep: "#4aa84a", pants: "#3b56a8", hair: "#7a3b1d" }, { sweater: "#ff7eb6", sweaterDeep: "#e0508a", pants: "#2a2f45", skin: "#e8b48a" }];
  const visitors = VC.map((c) => { const p = buildPerson(c); scene.add(p.root); return p; });
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 20; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  return { scene, key, rimA, rimB, fill, warmLight, coolLight, tower, models, lawn, mike, scarf, thumb, badge, tape, toolbox, magnifier, thermo, plinths, capsule, atoms, sun, flake, snow, loop, tipDot, guides, visitors, sparkles };
};
export type Name = "lawn" | "tower" | "model0" | "model1" | "mike" | "tape" | "toolbox" | "magnifier" | "thermo" | "plinth0" | "plinth1" | "plinth2" | "capsule" | "atoms" | "sun" | "flake" | "snow" | "loop" | "tipDot" | "guide0" | "guide1" | "guide2" | "visitors" | "sparkles";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Exclude<Name, "visitors">, THREE.Object3D> = { lawn: w.lawn.root, tower: w.tower.root, model0: w.models[0].root, model1: w.models[1].root, mike: w.mike.rig.root, tape: w.tape.root, toolbox: w.toolbox, magnifier: w.magnifier,
    thermo: w.thermo.root, plinth0: w.plinths[0].root, plinth1: w.plinths[1].root, plinth2: w.plinths[2].root, capsule: w.capsule, atoms: w.atoms.root, sun: w.sun.root, flake: w.flake, snow: w.snow.pts, loop: w.loop, tipDot: w.tipDot,
    guide0: w.guides[0], guide1: w.guides[1], guide2: w.guides[2], sparkles: w.sparkles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k as Name);
  for (const v of w.visitors) v.root.visible = on.has("visitors");
};
