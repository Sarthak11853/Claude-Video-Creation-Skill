// THE WORLD of "India's Golden Bat!": characters and props built once (memo) and posed from the frame alone by bat.ts.
//
//   Bat          an illustrative leaf-nosed bat (family Hipposideridae), built from the reported traits of the Nellai
//                golden leaf-nosed bat (Hipposideros bicolor prabajemilarum): golden-brown dorsal fur with pale tips,
//                a pale yellow-white belly, large cupped ears with transverse ridges (12 on each ear in the type
//                specimen), and a noseleaf: a horseshoe-shaped anterior leaf with small supplementary leaflets at its
//                sides (three pairs). Wings are skin membranes stretched between long finger bones; they fold for a
//                roost and open for flight. A second, greyer bat stands in for the other (nominate) subspecies.
//                Proportions follow the reported wingspan (~27 cm) against a small body, loosely; everything else is
//                an approximation, not a specimen reconstruction.
//   Temple       a fictional South Indian stone temple: a pillared hall and a stepped gateway tower (gopuram), plus a
//                carved stone ceiling for the roost shots. Not a reconstruction of any real temple.
//   Map          an abstract, simplified outline of India with Tamil Nadu raised in gold (no roost location).
//   Lab          Mike's observatory room (from the Webb film) as a small wildlife lab/museum: a DNA helix, two
//                illustrative DNA "barcodes" (abstract stripes, not real sequence data), a family-tree hologram and a
//                measuring bar for the wingspan.
//   Ghats        a stylised southern Western Ghats landscape at dusk: forested hills, a far temple, bats in flight.
// ALL OF IT IS AN ARTIST'S IMPRESSION. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3 } from "./cleoWorld";
import { haloCard } from "./glowWorld";
import { buildObservatory, galaxyTexture, haloM, type Observatory } from "./webbWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 40, h = 28) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 20) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
export const holo = (color: THREE.ColorRepresentation, opacity = 0.5) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** a thin cylinder (height 1, along y) stretched between two points */
const spanBetween = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const d = b.clone().sub(a), L = Math.max(1e-4, d.length());
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(L)); m.scale.set(r, L, r);
};

// ---------------------------------------------------------------- THE BAT
type FurPal = { back: number[]; tip: number[]; belly: number[] };
export const GOLD_FUR: FurPal = { back: [156, 96, 30], tip: [232, 186, 100], belly: [236, 210, 150] };
export const GREY_FUR: FurPal = { back: [112, 98, 88], tip: [176, 164, 150], belly: [214, 206, 192] };
const furTex = (p: FurPal, seed: number) => { const W = 256, H = 128, n = noise3(seed), fine = noise3(seed + 1);
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = y / (H - 1), u = x / W, a = u * TAU, cx = Math.cos(a) * 2, cz = Math.sin(a) * 2;
    const clump = n(cx * 1.6, t * 7, cz * 1.6, 4), hair = fine(cx * 9, t * 40, cz * 9, 2), belly = 1 - clamp01((t - 0.16) / 0.14);
    let c = mix(p.back, p.tip, clamp01((hair - 0.42) * 2.6) * 0.75); c = c.map((v) => v * (0.82 + 0.36 * clump));
    c = mix(c, p.belly.map((v) => v * (0.92 + 0.12 * hair)), belly);
    d.set([Math.min(255, c[0]), Math.min(255, c[1]), Math.min(255, c[2]), 255], (y * W + x) * 4);
  } }); };
const RIDGE_TEX = dataTex(32, 256, (d) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 32; x++) {
  const v = y / 255, k = (v - 0.14) / 0.72 * 12, inBand = v > 0.13 && v < 0.87, ph = k - Math.floor(k);
  const ridge = inBand ? Math.exp(-Math.pow((ph - 0.5) / 0.13, 2)) : 0, shade = inBand ? Math.exp(-Math.pow((ph - 0.72) / 0.1, 2)) : 0;
  const base = [214, 160, 124], hi = [248, 222, 186], lo = [132, 86, 62];
  const c = mix(mix(base, hi, ridge * 0.85), lo, shade * 0.7); d.set([c[0], c[1], c[2], 255], (y * 32 + x) * 4);
} });

const FUZZ_TEX = (() => { const W = 256, H = 128, n = noise3(4105); return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (x / W) * TAU, v = n(Math.cos(a) * 30, y / 2.2, Math.sin(a) * 30, 2); const c = v > 0.55 ? 255 : 0; d.set([c, c, c, 255], (y * W + x) * 4); } }, false); })();
// wing joints for the RIGHT wing in the bat's frame (+x right, +y dorsal, +z toward the head)
//                 S shoulder        El elbow          Wr wrist         D2               D3 (the tip)     D4                D5                A ankle           H hip
const OPEN = [[0.09, 0.05, 0.10], [0.32, 0.06, -0.04], [0.60, 0.07, 0.10], [0.73, 0.07, 0.24], [0.96, 0.05, 0.05], [0.82, 0.04, -0.28], [0.58, 0.03, -0.42], [0.11, -0.02, -0.48], [0.07, -0.02, -0.22]];
const FOLD = [[0.09, 0.04, 0.10], [0.13, -0.01, -0.15], [0.135, -0.03, 0.17], [0.14, -0.05, 0.11], [0.13, -0.09, -0.19], [0.115, -0.1, -0.22], [0.095, -0.09, -0.25], [0.06, -0.01, -0.46], [0.07, -0.02, -0.22]];
const TRIS = [[0, 1, 2], [2, 3, 4], [2, 4, 9], [2, 9, 5], [2, 5, 10], [2, 10, 6], [1, 2, 6], [1, 6, 11], [1, 11, 7], [1, 7, 8], [1, 8, 0]];
const BONES: [number, number][] = [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5], [2, 6], [8, 7]];
type Wing = { side: 1 | -1; geo: THREE.BufferGeometry; mem: THREE.Mesh; bones: THREE.Mesh[]; pts: THREE.Vector3[] };
export type BatPose = { open: number; flap?: number; tuck?: number; headPitch?: number; headYaw?: number; ear?: number; blink?: number };
export type Bat = { root: THREE.Group; body: THREE.Group; head: THREE.Group; ears: THREE.Group[]; wings: Wing[]; eyes: THREE.Mesh[]; set: (p: BatPose) => void;
  pt: (name: "nose" | "earL" | "earR" | "back" | "belly" | "tipL" | "tipR" | "feet" | "head") => THREE.Vector3 };
export const buildBat = (pal: FurPal = GOLD_FUR, seed = 41): Bat => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = new THREE.MeshPhysicalMaterial({ map: furTex(pal, seed), roughness: 0.92, metalness: 0, sheen: 0.45, sheenRoughness: 0.5, sheenColor: new THREE.Color(`rgb(${pal.back.map((v) => Math.round(v * 0.9)).join(",")})`) });
  const fuzz = new THREE.MeshPhysicalMaterial({ map: fur.map, alphaMap: FUZZ_TEX, alphaTest: 0.5, roughness: 0.95, side: THREE.DoubleSide });
  const skin = satin("#5a3a26", 0.55), flesh = satin("#c48a6c", 0.45), memM = new THREE.MeshPhysicalMaterial({ color: "#4a2e1f", roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color("#c99a6a"), side: THREE.DoubleSide, transmission: 0, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  // the torso: an egg, dorsal-ventral poles on y so the texture splits golden back / pale belly
  const torso = mesh(sphere(1, 48, 32), fur); torso.scale.set(0.13, 0.12, 0.25); torso.position.set(0, 0, 0.0); body.add(torso);
  for (const k of [1.05, 1.1]) { const fz = mesh(sphere(1, 48, 32), fuzz); fz.scale.set(0.13 * k, 0.12 * k, 0.25 * (1 + (k - 1) * 0.6)); body.add(fz); }
  const ruff = mesh(sphere(1, 40, 28), fur); ruff.scale.set(0.125, 0.12, 0.1); ruff.position.set(0, 0.01, 0.19); body.add(ruff);
  // the head: a round furry skull, a short muzzle, the noseleaf, small dark eyes, big cupped ears
  const head = new THREE.Group(); head.position.set(0, 0.03, 0.28); body.add(head);
  const skull = mesh(sphere(1, 40, 28), fur); skull.scale.set(0.105, 0.1, 0.11); head.add(skull);
  { const fz = mesh(sphere(1, 40, 28), fuzz); fz.scale.set(0.112, 0.107, 0.112); fz.position.z = -0.006; head.add(fz); }
  const muzzle = mesh(sphere(0.05, 32, 20), fur); muzzle.scale.set(1.05, 0.8, 0.85); muzzle.position.set(0, -0.025, 0.08); head.add(muzzle);
  const leaf = new THREE.Group(); leaf.position.set(0, -0.022, 0.118); leaf.rotation.x = -0.15; head.add(leaf);
  // the anterior leaf: a flat horseshoe plate, open toward the forehead, around two slit nostrils
  { const hs = new THREE.Shape(); hs.absarc(0, 0, 0.04, 0.62 * Math.PI, 2.38 * Math.PI, false); hs.absarc(0, 0, 0.03, 2.38 * Math.PI, 0.62 * Math.PI, true);
    const shoe = mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.006, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 24 }), flesh); leaf.add(shoe);
    const mid = mesh(new THREE.CircleGeometry(0.03, 24), satin("#4a2a1c", 0.6)); mid.position.z = -0.001; leaf.add(mid);
    for (const s of [-1, 1]) { const nos = mesh(sphere(0.006, 10, 8), new THREE.MeshStandardMaterial({ color: "#2a1610", roughness: 0.6 })); nos.scale.set(0.6, 1.4, 0.4); nos.position.set(s * 0.009, -0.004, 0.004); nos.rotation.z = s * 0.4; leaf.add(nos); }
    const post = mesh(rbox(0.07, 0.022, 0.012, 0.006), flesh); post.position.set(0, 0.037, 0.004); post.rotation.x = -0.4; leaf.add(post); }
  // three pairs of supplementary lateral leaflets: thin crescents outside the horseshoe on each side
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const lf = mesh(new THREE.TorusGeometry(0.048 + i * 0.009, 0.0045, 8, 18, Math.PI * 0.5), satin(["#b77a5c", "#a96f52", "#9c6448"][i], 0.5));
    lf.rotation.z = s > 0 ? -Math.PI * 0.32 : Math.PI * 0.82; lf.scale.set(1, 1, 0.4); lf.position.z = -0.002 - i * 0.002; leaf.add(lf); }
  const eyes: THREE.Mesh[] = [];
  for (const s of [-1, 1]) { const e = mesh(sphere(0.019, 20, 14), glossy("#120a08", 0.15)); e.position.set(s * 0.05, 0.03, 0.08); head.add(e); eyes.push(e);
    const hl = mesh(sphere(0.005, 8, 6), emissiveGlow("#ffffff", 1.2)); hl.position.set(0.006, 0.007, 0.014); e.add(hl); }
  const ears: THREE.Group[] = [];
  // an ear: a broad pointed leaf shape, cupped (bent around its midline), ridged inside, brown behind and at the rim
  const EW = 0.1, EH = 0.17, earG = (() => { const sh = new THREE.Shape(); sh.moveTo(-EW / 2, 0); sh.bezierCurveTo(-EW * 0.62, EH * 0.45, -EW * 0.2, EH * 0.85, 0.004, EH);
    sh.bezierCurveTo(EW * 0.18, EH * 0.8, EW * 0.62, EH * 0.45, EW / 2, 0); sh.quadraticCurveTo(0, -EH * 0.08, -EW / 2, 0);
    const g = new THREE.ShapeGeometry(sh, 16), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -9 * x * x - 0.5 * y * y); uv.setXY(i, x / EW + 0.5, 0.06 + 0.9 * (y / EH)); }
    g.computeVertexNormals(); return g; })();
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.06, 0.07, 0.0); head.add(g);
    const inner = mesh(earG, new THREE.MeshStandardMaterial({ map: RIDGE_TEX, roughness: 0.6, side: THREE.FrontSide })); g.add(inner);
    const om = satin("#8a5a34", 0.7); om.side = THREE.DoubleSide; const outer = mesh(earG, om); outer.scale.set(1.1, 1.06, 1.0); outer.position.set(0, -0.004, -0.004); g.add(outer);
    g.rotation.set(-0.25, s * 0.35, -s * 0.42); ears.push(g); }
  // legs: short thighs and shins ending in clawed feet
  const legs: THREE.Group[] = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); body.add(g); const th = mesh(cyl(1, 0.8, 1, 10), skin), sh = mesh(cyl(0.8, 0.6, 1, 10), skin);
    g.add(th, sh); const ft = new THREE.Group(); g.add(ft); for (let i = 0; i < 4; i++) { const c = mesh(new THREE.ConeGeometry(0.006, 0.03, 6), satin("#3a2418", 0.4)); c.position.set((i - 1.5) * 0.008, 0, -0.012); c.rotation.x = -1.9; ft.add(c); }
    g.userData = { th, sh, ft, s }; legs.push(g); }
  const tailM = mesh(new THREE.BufferGeometry(), memM); body.add(tailM);
  // wings: a membrane rebuilt from the joints each frame, and the finger bones
  const wings: Wing[] = ([1, -1] as const).map((side) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRIS.length * 9), 3));
    const mem = mesh(geo, memM); body.add(mem); const bones = BONES.map(() => { const b = mesh(cyl(1, 1, 1, 8), skin); body.add(b); return b; });
    return { side, geo, mem, bones, pts: Array.from({ length: 12 }, () => V(0, 0, 0)) };
  });
  const set = (p: BatPose) => {
    const o = clamp01(p.open), fl = p.flap ?? 0, tk = p.tuck ?? 0;
    for (const w of wings) {
      for (let j = 0; j < 9; j++) { const oo = j === 0 || j === 8 ? 1 : clamp01(o * 1.25 - (j >= 3 && j <= 6 ? 0.25 : 0)), q = mix(FOLD[j], OPEN[j], oo * oo * (3 - 2 * oo));
        const pt = w.pts[j].set(q[0] * w.side, q[1], q[2]);
        if (j > 0 && j < 7 && o > 0.02) { const S = w.pts[0], ang = fl * (j >= 3 ? 1.25 : 1) * o, bend = j >= 3 ? tk * 0.5 : tk * 0.25; const dx = pt.x - S.x, dy = pt.y - S.y;
          const a = ang * w.side, c = Math.cos(a), sn = Math.sin(a); pt.x = S.x + dx * c - dy * sn; pt.y = S.y + dx * sn + dy * c; pt.x -= (pt.x - S.x) * bend; } }
      const P = w.pts; P[9].copy(P[4]).lerp(P[5], 0.5).lerp(P[2], 0.17); P[10].copy(P[5]).lerp(P[6], 0.5).lerp(P[2], 0.17); P[11].copy(P[6]).lerp(P[7], 0.5).lerp(P[1], 0.2);
      const arr = w.geo.attributes.position.array as Float32Array; let k = 0;
      for (const t of TRIS) for (const vi of (w.side > 0 ? t : [t[0], t[2], t[1]])) { arr[k++] = P[vi].x; arr[k++] = P[vi].y; arr[k++] = P[vi].z; }
      w.geo.attributes.position.needsUpdate = true; w.geo.computeVertexNormals(); w.geo.computeBoundingSphere();
      BONES.forEach(([a, b], i) => spanBetween(w.bones[i], P[a], P[b], (i < 2 ? 0.009 : i === 6 ? 0.008 : 0.005) * (0.7 + 0.3 * o)));
    }
    legs.forEach((g, i) => { const w = wings[i], H = w.pts[8], A = w.pts[7], K = H.clone().lerp(A, 0.5).add(V(0.025 * w.side, -0.02, 0)); const u = g.userData as { th: THREE.Mesh; sh: THREE.Mesh; ft: THREE.Group };
      spanBetween(u.th, H, K, 0.011); spanBetween(u.sh, K, A, 0.008); u.ft.position.copy(A); });
    { const L = wings[1].pts[7], R = wings[0].pts[7], T1 = V(0, -0.02, -0.26), Tm = L.clone().lerp(R, 0.5).lerp(T1, 0.25);
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([L.x, L.y, L.z, T1.x, T1.y, T1.z, Tm.x, Tm.y, Tm.z, Tm.x, Tm.y, Tm.z, T1.x, T1.y, T1.z, R.x, R.y, R.z]), 3)); g.computeVertexNormals();
      tailM.geometry.dispose(); tailM.geometry = g; }
    head.rotation.set(p.headPitch ?? 0, p.headYaw ?? 0, 0);
    ears.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.set(-0.25 + (p.ear ?? 0) * 0.15, s * 0.35, -s * (0.42 + (p.ear ?? 0) * 0.1)); });
    for (const e of eyes) e.scale.set(1, 1 - 0.9 * (p.blink ?? 0), 1);
  };
  set({ open: 0 });
  shadowAll(root);
  const pt = (name: Parameters<Bat["pt"]>[0]) => { root.updateMatrixWorld(true);
    const loc = ({ nose: [leaf, V(0, 0, 0.01)], earL: [ears[0], V(0, 0.085, 0.0)], earR: [ears[1], V(0, 0.085, 0.0)], back: [body, V(0, 0.13, -0.02)], belly: [body, V(0, -0.12, 0.0)],
      tipL: [body, wings[1].pts[4].clone()], tipR: [body, wings[0].pts[4].clone()], feet: [body, V(0, -0.01, -0.48)], head: [head, V(0, 0, 0)] } as Record<string, [THREE.Object3D, THREE.Vector3]>)[name];
    return loc[0].localToWorld(loc[1].clone()); };
  return { root, body, head, ears, wings, eyes, set, pt };
};

// ---------------------------------------------------------------- THE TEMPLE (fictional)
const STONE_TEX = (() => { const W = 256, H = 256, n = noise3(4110), f = noise3(4111);
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = n(x / 40, y / 40, 0.3, 4), b = f(x / 6, y / 6, 1.7, 2), sp = b > 0.62 ? 0.82 : b < 0.3 ? 1.08 : 1;
    const v = (0.82 + 0.3 * a) * sp; d.set([Math.min(255, 196 * v), Math.min(255, 172 * v), Math.min(255, 138 * v), 255], (y * W + x) * 4); } }); })();
STONE_TEX.wrapT = THREE.RepeatWrapping;
export type Temple = { root: THREE.Group; ceiling: THREE.Group; beam: THREE.Vector3; lamps: THREE.Mesh[] };
export const buildTemple = (): Temple => {
  const root = new THREE.Group(), stone = new THREE.MeshPhysicalMaterial({ map: STONE_TEX, roughness: 0.88, metalness: 0, sheen: 0.2, sheenColor: new THREE.Color("#ffe0b0") });
  const dark = new THREE.MeshStandardMaterial({ color: "#3a2c22", roughness: 0.9 }), gold = metal("#e2b048", 0.3);
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = stone, r = 0.03) => { const b = mesh(rbox(w, h, d, r), m); b.position.set(x, y, z); root.add(b); return b; };
  // the plinth and steps
  box(6.4, 0.42, 4.2, 0, 0.21, 0); for (let i = 0; i < 3; i++) box(1.6, 0.14, 0.32, 0, 0.07 + i * 0.14, 2.25 + (2 - i) * 0.3 - 0.3);
  // the pillared hall (mandapam): square pillars with base blocks, bands and bracket capitals
  for (const x of [-2.4, -0.8, 0.8, 2.4]) for (const z of [1.5, 0.0]) {
    box(0.42, 0.3, 0.42, x, 0.57, z); box(0.3, 1.9, 0.3, x, 1.67, z); for (const y of [1.15, 1.75, 2.3]) box(0.36, 0.1, 0.36, x, y, z);
    box(0.62, 0.14, 0.4, x, 2.69, z); box(0.4, 0.12, 0.62, x, 2.8, z); }
  box(5.6, 0.3, 2.3, 0, 3.0, 0.75); const lip = mesh(new THREE.CylinderGeometry(0.16, 0.16, 5.9, 16, 1, false, 0, Math.PI), stone); lip.rotation.z = Math.PI / 2; lip.position.set(0, 3.15, 1.9); root.add(lip);
  for (let i = 0; i < 7; i++) { const x = -2.4 + i * 0.8; box(0.34, 0.26, 0.34, x, 3.33, 1.65); const dm = mesh(sphere(0.17, 16, 10), stone); dm.scale.set(1, 0.9, 1); dm.position.set(x, 3.5, 1.65); root.add(dm); }
  // the inner sanctum wall with a dark doorway
  box(5.2, 2.6, 0.4, 0, 1.72, -1.2); box(1.1, 1.8, 0.1, 0, 1.32, -0.98, dark, 0.02);
  // the gopuram: stepped tiers with niches and small domes, a barrel-vaulted crown and golden finials
  let y = 3.0, w0 = 4.4, d0 = 2.4;
  for (let t = 0; t < 6; t++) { const w = w0 * (1 - t * 0.12), d = d0 * (1 - t * 0.1), h = 0.62 - t * 0.03;
    box(w, h, d, 0, y + h / 2, -1.6); box(w + 0.14, 0.09, d + 0.14, 0, y + h + 0.03, -1.6);
    const nN = Math.max(3, 7 - t); for (let i = 0; i < nN; i++) { const x = -w / 2 + (i + 0.5) * (w / nN); box(w / nN * 0.42, h * 0.55, 0.06, x, y + h * 0.5, -1.6 + d / 2 + 0.02, dark, 0.01);
      const k = mesh(sphere(0.09, 12, 8), stone); k.scale.set(1, 1.2, 1); k.position.set(x, y + h + 0.13, -1.6 + d / 2 - 0.05); root.add(k); }
    y += h + 0.09; }
  const vault = mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.2, 24, 1, false, 0, Math.PI), stone); vault.rotation.z = Math.PI / 2; vault.rotation.y = Math.PI / 2; vault.rotation.x = 0;
  vault.rotation.set(0, 0, Math.PI / 2); vault.position.set(0, y, -1.6); vault.scale.set(1, 1, 0.9); root.add(vault);
  for (let i = 0; i < 5; i++) { const x = -0.8 + i * 0.4; const p = mesh(sphere(0.09, 14, 10), gold); p.position.set(x, y + 0.66, -1.6); root.add(p); const c = mesh(new THREE.ConeGeometry(0.05, 0.2, 10), gold); c.position.set(x, y + 0.82, -1.6); root.add(c); }
  // two little oil lamps glowing by the door (no flame physics: a warm bead and a halo)
  const lamps: THREE.Mesh[] = [];
  for (const s of [-1, 1]) { const b = mesh(cyl(0.06, 0.09, 0.08, 12), gold); b.position.set(s * 0.75, 0.46, -0.7); root.add(b); const fl = mesh(sphere(0.035, 10, 8), emissiveGlow("#ffcf6a", 2.4)); fl.scale.set(0.7, 1.4, 0.7); fl.position.set(s * 0.75, 0.55, -0.7); root.add(fl); lamps.push(fl);
    const h = haloCard("#ffb04a", 0.7, 0.55); h.position.copy(fl.position); root.add(h); }
  // the roost ceiling (its own group, used for the close shots): a carved slab, two beams and a lotus medallion
  const ceiling = new THREE.Group();
  { const slab = mesh(rbox(5, 0.35, 5, 0.05), stone); slab.position.y = 0.18; ceiling.add(slab);
    for (const x of [-1.1, 1.1]) { const bm = mesh(rbox(0.45, 0.4, 5, 0.04), stone); bm.position.set(x, -0.2, 0); ceiling.add(bm); }
    const ring = (r: number, t: number) => { const m = mesh(new THREE.TorusGeometry(r, t, 10, 48), stone); m.rotation.x = Math.PI / 2; m.position.y = -0.01; ceiling.add(m); };
    ring(0.6, 0.05); ring(0.42, 0.04);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, p = mesh(sphere(0.12, 12, 8), stone); p.scale.set(0.5, 0.25, 1.1); p.position.set(Math.cos(a) * 0.5, -0.02, Math.sin(a) * 0.5); p.rotation.y = -a + Math.PI / 2; ceiling.add(p); }
    for (const x of [-2.1, 2.1]) for (const z of [-1.6, 1.6]) { const pl = mesh(rbox(0.36, 4, 0.36, 0.03), stone); pl.position.set(x, -2.2, z); ceiling.add(pl); } }
  shadowAll(root); shadowAll(ceiling);
  return { root, ceiling, beam: V(1.1, -0.4, 0), lamps };
};

// ---------------------------------------------------------------- THE MAP (an abstract, simplified outline)
const INDIA: [number, number][] = [[74.5, 37], [77.8, 35.5], [79.5, 32.5], [78.8, 31], [81, 30.2], [84, 28.5], [88, 27.9], [88.2, 26.5], [89.8, 26.7], [92, 27.7], [95.5, 29], [97, 28], [95.2, 26.5], [94.5, 24.5], [93.3, 22],
  [92.5, 23.5], [91.5, 23.8], [91.2, 22.5], [89, 22], [88.5, 21.6], [87, 21.4], [86.8, 20.5], [85, 19.3], [84, 18.2], [82.3, 16.6], [81.3, 16], [80.3, 15.5], [80.1, 13.4], [79.9, 12], [79.8, 10.5], [79.3, 10.3], [78.6, 9], [77.6, 8.1],
  [77, 8.3], [76.4, 9.5], [76, 10.5], [75.5, 11.8], [74.8, 12.9], [74.4, 14.5], [73.6, 15.8], [73, 17.5], [72.8, 19.5], [72.7, 21], [72.5, 21.5], [70.3, 20.8], [69, 22.3], [68.4, 23.6], [70, 24.3], [71, 24.5], [70.5, 25.8], [70, 27.5],
  [72, 28.2], [73.4, 29.9], [74.5, 31], [74, 32.5], [73.7, 34.4]];
const TN: [number, number][] = [[76.25, 11.45], [76.9, 11.85], [77.5, 12.2], [78.2, 12.75], [78.6, 12.9], [79.3, 13.15], [80.25, 13.45], [79.9, 12], [79.8, 10.5], [79.3, 10.3], [78.6, 9], [77.6, 8.1], [77.25, 8.35], [77.2, 9.0], [77.25, 9.6], [77.0, 10.25], [76.8, 10.7], [76.25, 11.0]];
export const MAPK = 0.06, mapXY = (lon: number, lat: number) => V((lon - 82.5) * MAPK, (lat - 22.5) * MAPK, 0);
export type IndiaMap = { root: THREE.Group; india: THREE.Mesh; tn: THREE.Mesh; tnMat: THREE.MeshPhysicalMaterial; edge: THREE.Line; glow: THREE.Mesh };
const shapeOf = (pts: [number, number][]) => { const s = new THREE.Shape(); pts.forEach(([lo, la], i) => { const p = mapXY(lo, la); if (i) s.lineTo(p.x, p.y); else s.moveTo(p.x, p.y); }); s.closePath(); return s; };
export const buildMap = (): IndiaMap => {
  const root = new THREE.Group();
  const india = mesh(new THREE.ExtrudeGeometry(shapeOf(INDIA), { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), new THREE.MeshPhysicalMaterial({ color: "#2fb7a6", roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1, emissive: "#0b4a44", emissiveIntensity: 0.6 }));
  root.add(india);
  const tnMat = new THREE.MeshPhysicalMaterial({ color: "#ffc94a", roughness: 0.3, clearcoat: 1, emissive: "#a8641a", emissiveIntensity: 0.7 });
  const tn = mesh(new THREE.ExtrudeGeometry(shapeOf(TN), { depth: 0.1, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 2 }), tnMat); tn.position.z = 0.02; root.add(tn);
  const ep = INDIA.concat([INDIA[0]]).map(([lo, la]) => mapXY(lo, la).add(V(0, 0, 0.075)));
  const edge = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ep), new THREE.LineBasicMaterial({ color: "#9ffcf0", transparent: true, opacity: 0.9, toneMapped: false })); root.add(edge);
  const glow = mesh(new THREE.CircleGeometry(0.22, 40), holo("#ffd36a", 0.0)); const c = mapXY(78.4, 10.6); glow.position.set(c.x, c.y, 0.14); root.add(glow);
  shadowAll(root);
  return { root, india, tn, tnMat, edge, glow };
};

// ---------------------------------------------------------------- THE LAB PROPS
export type Helix = { root: THREE.Group; set: (spin: number, k: number) => void };
export const buildHelix = (): Helix => {
  const root = new THREE.Group(), n = 26, H = 1.5, R = 0.2, a = new THREE.InstancedMesh(sphere(0.035, 12, 8), holo("#7fe7ff", 0.9), n), b = new THREE.InstancedMesh(sphere(0.035, 12, 8), holo("#ffd36a", 0.9), n);
  const rungs = Array.from({ length: n }, (_, i) => { const m = mesh(cyl(1, 1, 1, 6), holo(["#ff8fb8", "#8fffb0", "#9ab0ff", "#ffcf7a"][i % 4], 0.55)); root.add(m); return m; });
  root.add(a, b); const m4 = new THREE.Matrix4();
  const set = (spin: number, k: number) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), y = (t - 0.5) * H, ang = t * TAU * 1.6 + spin, pa = V(Math.cos(ang) * R, y, Math.sin(ang) * R), pb = V(-Math.cos(ang) * R, y, -Math.sin(ang) * R);
      const vis = clamp01(k * n - i); m4.makeScale(vis, vis, vis).setPosition(pa); a.setMatrixAt(i, m4); m4.makeScale(vis, vis, vis).setPosition(pb); b.setMatrixAt(i, m4);
      spanBetween(rungs[i], pa, pb, 0.012 * vis + 1e-4); rungs[i].visible = vis > 0.05; }
    a.instanceMatrix.needsUpdate = true; b.instanceMatrix.needsUpdate = true; };
  set(0, 1); return { root, set };
};
// two abstract DNA "barcodes": stripes that match except a few (one in 25: ~4 %), drawn as glowing bars
export type Barcodes = { root: THREE.Group; set: (k: number, diff: number, f: number) => void };
export const buildBarcodes = (): Barcodes => {
  const root = new THREE.Group(), r = rand(4120), N = 50, Wd = 1.6, cols = ["#ff8fb8", "#8fffb0", "#9ab0ff", "#ffcf7a"];
  const back = mesh(new THREE.PlaneGeometry(1.86, 0.98), new THREE.MeshBasicMaterial({ color: "#0a1428", transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false, fog: false })); back.position.z = -0.02; root.add(back);
  for (const [w, h, x, y] of [[1.86, 0.016, 0, 0.49], [1.86, 0.016, 0, -0.49], [0.016, 0.98, 0.93, 0], [0.016, 0.98, -0.93, 0]]) { const e = mesh(rbox(w, h, 0.01, 0.006), emissiveGlow("#ffd36a", 1.2)); e.position.set(x, y, 0); root.add(e); }
  const base = Array.from({ length: N }, () => Math.floor(r() * 4)), diffAt = [11, 37];
  const rows: THREE.Mesh[][] = [0, 1].map((row) => base.map((c0, i) => { const c = row === 1 && diffAt.includes(i) ? (c0 + 2) % 4 : c0;
    const m = mesh(new THREE.PlaneGeometry(Wd / N * 0.7, 0.26), holo(cols[c], 0.85)); m.position.set(-Wd / 2 + (i + 0.5) * (Wd / N), row ? -0.2 : 0.2, 0); m.userData = { diff: row === 1 && diffAt.includes(i), c }; root.add(m); return m; }));
  const marks = diffAt.map((i) => { const m = mesh(new THREE.RingGeometry(0.045, 0.06, 24), holo("#ffffff", 0)); m.scale.set(0.7, 4.6, 1); m.position.set(-Wd / 2 + (i + 0.5) * (Wd / N), 0, 0.01); root.add(m); return m; });
  const set = (k: number, diff: number, f: number) => { rows.forEach((row) => row.forEach((m, i) => { const on = clamp01(k * N * 1.2 - i); m.scale.set(1, on, 1); (m.material as THREE.MeshBasicMaterial).opacity = (m.userData.diff ? 0.6 + 0.4 * diff * (0.6 + 0.4 * Math.sin(f / 3)) : 0.75 - 0.35 * diff) * on; }));
    marks.forEach((m) => ((m.material as THREE.MeshBasicMaterial).opacity = diff * 0.9)); };
  set(1, 0, 0); return { root, set };
};
// the family tree hologram: a trunk splitting into two neighbouring branches (two subspecies of one species)
export type Tree = { root: THREE.Group; tips: THREE.Vector3[]; node: THREE.Vector3; set: (k: number) => void };
export const buildTree = (): Tree => {
  const root = new THREE.Group(), node = V(0, 0.7, 0), tips = [V(-0.75, 1.45, 0), V(0.75, 1.45, 0)];
  const tube = (a: THREE.Vector3, b: THREE.Vector3, c: string) => { const path = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.5).add(V(0, 0.12, 0)), b]); const m = mesh(new THREE.TubeGeometry(path, 32, 0.03, 10, false), holo(c, 0.9)); root.add(m); return m; };
  const parts = [tube(V(0, 0, 0), node, "#ffffff"), tube(node, tips[0], "#ffd36a"), tube(node, tips[1], "#c9d2e6")];
  for (const p of [node, ...tips]) { const d = mesh(sphere(0.06, 16, 12), emissiveGlow("#ffffff", 1.4)); d.position.copy(p); root.add(d); parts.push(d); }
  for (const p of tips) { const bar = mesh(rbox(0.5, 0.04, 0.04, 0.015), metal("#d8a64a", 0.3)); bar.position.copy(p).add(V(0, -0.02, 0)); root.add(bar); parts.push(bar); }
  const set = (k: number) => parts.forEach((m, i) => { const on = clamp01(k * 3 - (i === 0 ? 0 : i < 3 ? 1 : 1.6)); m.scale.setScalar(Math.max(1e-3, on)); });
  set(1); return { root, tips, node, set };
};
// a measuring bar with end stops and ticks (the number is drawn as a label by the film)
export type Ruler = { root: THREE.Group; set: (k: number, w: number) => void };
export const buildRuler = (): Ruler => {
  const root = new THREE.Group(), bar = mesh(rbox(1, 0.02, 0.02, 0.008), emissiveGlow("#ffd36a", 1.4)); root.add(bar);
  const ends = [-1, 1].map(() => { const e = mesh(rbox(0.02, 0.14, 0.02, 0.008), emissiveGlow("#ffd36a", 1.4)); root.add(e); return e; });
  const ticks = Array.from({ length: 27 }, () => { const t = mesh(rbox(0.008, 0.05, 0.01, 0.003), emissiveGlow("#fff2c0", 1.0)); root.add(t); return t; });
  const set = (k: number, w: number) => { const L = Math.max(1e-3, w * k); bar.scale.set(L, 1, 1); ends[0].position.x = -L / 2; ends[1].position.x = L / 2; ends.forEach((e) => (e.visible = k > 0.02));
    ticks.forEach((t, i) => { const x = -w / 2 + ((i + 0.5) / 27) * w; t.visible = Math.abs(x) < L / 2; t.position.set(x, i % 5 === 2 ? -0.035 : -0.025, 0); t.scale.y = i % 5 === 2 ? 1.4 : 0.8; }); };
  set(1, 1); return { root, set };
};

// ---------------------------------------------------------------- THE GHATS (stylised hills at dusk)
export type Ghats = { root: THREE.Group };
export const buildGhats = (): Ghats => {
  const root = new THREE.Group(), r = rand(4130), n = noise3(4131);
  const hAt = (x: number, z: number, z0: number, h: number, seed: number) => { const u = (-(z - z0) / 0.6 + 30) / 60; return u <= 0 || u >= 1 ? 0 : Math.max(0, h * (0.35 + n(x / 22 + seed, seed, 0.5, 4)) * Math.sin(Math.PI * u)); };
  const ridge = (z: number, h: number, col: string, seed: number) => { const g = new THREE.PlaneGeometry(260, 60, 160, 30), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, hAt(x, z - y * 0.6, z, h, seed), -y * 0.6); }
    g.computeVertexNormals(); const m = mesh(g, new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, flatShading: false })); m.position.z = z; m.receiveShadow = true; root.add(m); return m; };
  ridge(-150, 46, "#3d5a6e", 1); ridge(-95, 34, "#2f6b55", 5); ridge(-45, 22, "#2c7a4c", 9);
  const ground = mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({ color: "#2e6a3c", roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.z = -20; root.add(ground);
  // forest canopy: instanced rounded crowns over the near slopes
  const NT = 900, crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), NT), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < NT; i++) { const x = (r() - 0.5) * 160, z = -10 - r() * 50, s = 1.4 + r() * 2.2, y = Math.max(hAt(x, z, -45, 22, 9), hAt(x, z, -95, 34, 5));
    m4.compose(V(x, y + s * 0.6, z), q, V(s, s * 0.85, s)); crowns.setMatrixAt(i, m4); crowns.setColorAt(i, c.set(["#2f8a4a", "#3d9a50", "#25703e", "#4aa858", "#2a7a5a"][i % 5]).multiplyScalar(0.8 + 0.3 * r())); }
  root.add(crowns); crowns.castShadow = true;
  return { root };
};

// ---------------------------------------------------------------- THE WORLD
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; stars: THREE.Points; dust: THREE.Points };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; bat: Bat; bat2: Bat; flock: Bat[]; temple: Temple; map: IndiaMap; obs: Observatory; helix: Helix; codes: Barcodes; tree: Tree; ruler: Ruler; ghats: Ghats; sunDisc: THREE.Group; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#3a2a50"), 300, 600); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#ffe2b0", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 9, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#7fe7ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffc98a", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe0ff", "#2a1a3a", 0.8); scene.add(fill);
  const r = rand(4140), dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const bat = buildBat(GOLD_FUR, 41); scene.add(bat.root);
  const bat2 = buildBat(GREY_FUR, 47); scene.add(bat2.root);
  const flock = Array.from({ length: 7 }, (_, i) => { const b = buildBat(GOLD_FUR, 50 + i); scene.add(b.root); b.root.traverse((o) => { (o as THREE.Mesh).castShadow = false; }); return b; });
  const temple = buildTemple(); scene.add(temple.root); scene.add(temple.ceiling);
  const map = buildMap(); scene.add(map.root);
  const obs = buildObservatory(galaxyTexture(41, [255, 200, 150])); scene.add(obs.root); obs.display.visible = false; obs.beam.visible = false; obs.projector.visible = false;
  const helix = buildHelix(); scene.add(helix.root);
  const codes = buildBarcodes(); scene.add(codes.root);
  const tree = buildTree(); scene.add(tree.root);
  const ruler = buildRuler(); scene.add(ruler.root);
  const ghats = buildGhats(); scene.add(ghats.root);
  const sunDisc = new THREE.Group(); { const d = mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd28a").multiplyScalar(1.6), toneMapped: false, fog: false })); sunDisc.add(d);
    const h1 = mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: dot, color: "#ff9a5a", transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); h1.position.z = -0.1; sunDisc.add(h1); } scene.add(sunDisc);
  const NT = 900, tp = new Float32Array(NT * 3); for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(r()), d = 280; tp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d * 0.9 + 20, Math.sin(b) * Math.sin(a) * d], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(tp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.6, sizeAttenuation: false, map: dot, color: "#fff4e0", transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  const ND = 500, dp = new Float32Array(ND * 3); for (let i = 0; i < ND; i++) dp.set([(r() - 0.5) * 6, (r() - 0.5) * 5, (r() - 0.5) * 6], i * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.03, sizeAttenuation: true, map: dot, color: "#ffe2b0", transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(dust);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; if ((o as THREE.Mesh).isMesh && o.parent && (o.parent === bat.body || flock.some((b) => b.body === o.parent) || o.parent === bat2.body)) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, bat, bat2, flock, temple, map, obs, helix, codes, tree, ruler, ghats, sunDisc, props: { sparkles, rings, stars, dust } };
};

export type Name = "mike" | "bat" | "bat2" | "flock" | "temple" | "ceiling" | "map" | "obs" | "helix" | "codes" | "tree" | "ruler" | "ghats" | "sunDisc" | "stars" | "dust" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Exclude<Name, "rings" | "flock">, THREE.Object3D> = { mike: w.mike.rig.root, bat: w.bat.root, bat2: w.bat2.root, temple: w.temple.root, ceiling: w.temple.ceiling, map: w.map.root, obs: w.obs.root,
    helix: w.helix.root, codes: w.codes.root, tree: w.tree.root, ruler: w.ruler.root, ghats: w.ghats.root, sunDisc: w.sunDisc, stars: P.stars, dust: P.dust, sparkles: P.sparkles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const b of w.flock) b.root.visible = on.has("flock");
  for (const m of P.rings) m.visible = on.has("rings");
};
