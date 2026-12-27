// THE WORLD of "The Plant That Can Count!": a sunny wet pine savanna bog (the Venus flytrap's native habitat in the
// Carolinas), built entirely in code.
//
//   Flytrap      Dionaea muscipula, procedural: a rosette of flat winged petioles, each ending in a trap of two hinged
//                lobes. Each lobe is a parametric shell (u along the midrib, v from the hinge to the rim) with a kidney
//                outline, regenerated every frame from its opening angle and curvature: open, the inner face is convex;
//                closed, it flips concave and the rims meet (the snap-through buckling Forterre et al. 2005 describe).
//                Inner faces reddish with tiny glands, outer faces green; marginal cilia (instanced) along both rims,
//                offset so they interlace loosely on closing; normally three slender trigger hairs on each inner face.
//                An illustrative electrical pulse (an emissive ring over a cell pattern) can spread from any hair base.
//   Fly          a small cartoon fly: thorax, striped abdomen, red compound eyes, veined glassy wings, six jointed legs.
//   Bog          a noise-displaced terrain of sphagnum hummocks and wet peat (vertex colours, a procedural normal map);
//                a tea-coloured bog pool with its own water shader (animated normals, Fresnel sky reflection, sun
//                glints); instanced foliage: sedges and wiregrass that sway, sphagnum capitula, small sundews, distant
//                pine trunks; a sky dome with an HDR sun; drifting motes (a particle system).
//   Overlays     five signal dots (glass beads with HDR emissive cores and their own small lights); a cutaway of the
//                inner leaf surface with digestive glands, enzyme icons and nutrient particles; a threshold meter and
//                an abacus icon for the "not arithmetic" beat.
// Every value that changes is set from the frame by set(); nothing reads a clock.
import * as THREE from "three";
import type { Env } from "./core";
import { softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { noise3, dotTexture } from "./cleoWorld";
import { dataTex, lin, put, sstep } from "./sandboxWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const linTex = (w: number, h: number, paint: (d: Uint8Array) => void, repeat = 1) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
/** a tangent-space normal map from a height function h(x, y) in [0,1]^2, tileable when h is */
const normalMap = (S: number, h: (x: number, y: number) => number, k: number, repeat = 1) => {
  const H = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = h(x / S, y / S);
  return linTex(S, S, (d) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const hx = H[y * S + ((x + 1) % S)] - H[y * S + ((x + S - 1) % S)], hy = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x];
    const n = V(-hx * k, -hy * k, 1).normalize(), i = (y * S + x) * 4; d[i] = Math.round((n.x * 0.5 + 0.5) * 255); d[i + 1] = Math.round((n.y * 0.5 + 0.5) * 255); d[i + 2] = Math.round((n.z * 0.5 + 0.5) * 255); d[i + 3] = 255; } }, repeat);
};
const tileNoise = (seed: number, f: number) => { const n = noise3(seed); return (x: number, y: number) => {
  // a seamless tile: blend four offset copies
  const a = n(x * f, y * f, 0.5, 4), b = n((x - 1) * f, y * f, 0.5, 4), c = n(x * f, (y - 1) * f, 0.5, 4), d = n((x - 1) * f, (y - 1) * f, 0.5, 4);
  return (a * (1 - x) + b * x) * (1 - y) + (c * (1 - x) + d * x) * y; }; };

// ---------------------------------------------------------------- the flytrap
export const LOBE_L = 1.0;                                                         // the trap's midrib length (~2.5 cm)
const NU = 36, NV = 14;
/** the lobe's half-width at u in [-1, 1]: a kidney outline, a little broader toward the tip */
const halfW = (u: number) => 0.44 * Math.pow(Math.max(0, 1 - u * u), 0.62) * (1 + 0.08 * u);
export type LobeState = { a: number; curv: number };                              // a: angle from vertical (rad)
/** a point on lobe `side` (+1 or -1) in trap-local space: x along the midrib, y up, z across. off: along the inner normal */
export const lobePoint = (side: number, u: number, v: number, s: LobeState, off = 0) => {
  const x = u * LOBE_L * 0.5, w = halfW(u) * v, ca = Math.cos(s.a), sa = Math.sin(s.a);
  const dir = V(0, ca, side * sa), nIn = V(0, sa, -side * ca);                  // in the lobe plane / toward the other lobe
  const bulge = s.curv * halfW(u) * Math.sin(Math.PI * Math.min(1, v * 1.05)) * Math.sqrt(Math.max(0, 1 - u * u));
  return V(x, 0, 0).add(dir.multiplyScalar(w)).add(nIn.multiplyScalar(bulge + off));
};
export const lobeNormal = (side: number, u: number, v: number, s: LobeState) => {
  const e = 0.01, p = lobePoint(side, u, v, s), pu = lobePoint(side, Math.min(0.999, u + e), v, s), pv = lobePoint(side, u, Math.min(1, v + e), s);
  const n = pu.sub(p).cross(pv.sub(p)).normalize(); return side > 0 ? n.negate() : n;  // pointing to the inner side
};
export const HAIRS: [number, number][] = [[-0.36, 0.5], [0.34, 0.5], [0.0, 0.3]];   // (u, v) of the 3 trigger hairs on a lobe
const CILIA = 17;

const INNER_TEX = dataTex(256, 128, (d) => { const n = noise3(5011), c = new THREE.Color(), red = lin("#b3202c"), deep = lin("#7e1020"), rim = lin("#8fcf3a"), yel = lin("#d6e85a");
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const v = y / 127, u = x / 255, k = n(u * 9, v * 6, 0.5, 4), gl = n(u * 70, v * 34, 2, 1);
    c.copy(deep).lerp(red, sstep(0.0, 0.55, v) * 0.8 + k * 0.3).lerp(rim, sstep(0.78, 0.9, v)).lerp(yel, sstep(0.93, 1.0, v) * 0.6);
    if (gl > 0.66 && v < 0.84) c.lerp(lin("#ff5a5a"), 0.35); put(d, (y * 256 + x) * 4, c, 1); } });
const OUTER_TEX = dataTex(256, 128, (d) => { const n = noise3(5012), c = new THREE.Color(), g1 = lin("#4e9a2a"), g2 = lin("#7cc142"), vein = lin("#3c7a1e"), red = lin("#9a5a2a");
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const v = y / 127, u = x / 255, k = n(u * 7, v * 5, 0.5, 4), vn = Math.abs(Math.sin((u - 0.5) * 30 + v * 4));
    c.copy(g1).lerp(g2, k * 0.8 + v * 0.2).lerp(vein, (1 - sstep(0.0, 0.12, vn)) * 0.35).lerp(red, sstep(0.9, 1, v) * 0.25); put(d, (y * 256 + x) * 4, c, 1); } });
const GLAND_N = normalMap(128, (() => { const t = tileNoise(5013, 40); return (x: number, y: number) => sstep(0.55, 0.7, t(x, y)); })(), 3, 1);

/** the pulse visual (illustrative): a soft ring of light, broken into cells, spreading from a point in trap space */
const pulseMat = (base: THREE.MeshPhysicalMaterial) => {
  const U = { uC: { value: [V(0, 0, 0), V(0, 0, 0)] }, uR: { value: [0, 0] }, uK: { value: [0, 0] }, uCol: { value: new THREE.Color("#78ffc8") }, uGlow: { value: 0 } };
  base.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vTrap;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTrap = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vTrap; uniform vec3 uC[2]; uniform float uR[2]; uniform float uK[2]; uniform vec3 uCol; uniform float uGlow;
      float cells(vec3 p) { vec2 q = p.xz * 34.0 + p.y * 11.0; vec2 g = fract(q) - 0.5; return smoothstep(0.5, 0.32, max(abs(g.x), abs(g.y))); }`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      { float e = 0.0; for (int i = 0; i < 2; i++) { float d = distance(vTrap, uC[i]); float ring = exp(-pow((d - uR[i]) / 0.06, 2.0)); float fill = smoothstep(uR[i], 0.0, d) * 0.18;
          e += uK[i] * (ring * (0.45 + 0.55 * cells(vTrap)) + fill * 0.3); }
        totalEmissiveRadiance += uCol * (e * 2.2 + uGlow); }`);
  };
  base.customProgramCacheKey = () => "flytrap-pulse";
  return { mat: base, U };
};

export type Trap = {
  root: THREE.Group; inner: THREE.Mesh[]; outer: THREE.Mesh[]; rim: THREE.Mesh[]; cilia: THREE.InstancedMesh; hairs: THREE.Group[];
  U: ReturnType<typeof pulseMat>["U"]; state: LobeState; scale: number;
  set: (o: { open: number; f: number; bend?: number[]; pulses?: { hair: number; r: number; k: number }[]; glow?: number }) => void;
  hairBase: (i: number) => THREE.Vector3; surf: (side: number, u: number, v: number, off?: number) => THREE.Vector3; norm: (side: number, u: number, v: number) => THREE.Vector3;
};
const lobeGeo = (flip: boolean) => { const g = new THREE.BufferGeometry(), pos = new Float32Array((NU + 1) * (NV + 1) * 3), uv = new Float32Array((NU + 1) * (NV + 1) * 2), idx: number[] = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { uv[(j * (NU + 1) + i) * 2] = i / NU; uv[(j * (NU + 1) + i) * 2 + 1] = j / NV; }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
const fillLobe = (g: THREE.BufferGeometry, side: number, s: LobeState, off: number) => {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = -0.985 + (1.97 * i) / NU, v = j / NV, q = lobePoint(side, u, v, s, off); p.setXYZ(j * (NU + 1) + i, q.x, q.y, q.z); }
  p.needsUpdate = true;
  g.computeVertexNormals(); g.computeBoundingSphere();
};
const hairGeo = (() => { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(t < 0.12 ? 0.011 - 0.05 * t : 0.0048 * (1 - t) + 0.0012, t * 0.1)); } return new THREE.LatheGeometry(pts, 10); })();
const ciliumGeo = (() => { const g = new THREE.CylinderGeometry(0.0022, 0.007, 1, 6, 6, false); g.translate(0, 0.5, 0); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) + 0.12 * y * y); } g.computeVertexNormals(); return g; })();

export const buildTrap = (scale = 1, seed = 1): Trap => {
  const root = new THREE.Group(); root.scale.setScalar(scale);
  const innerM = pulseMat(new THREE.MeshPhysicalMaterial({ map: INNER_TEX, normalMap: GLAND_N, normalScale: new THREE.Vector2(0.15, 0.15), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, sheen: 0.4, sheenColor: new THREE.Color("#ff9a9a"), side: THREE.FrontSide, emissive: "#000000" }));
  innerM.mat.normalMap!.repeat.set(1, 1);
  const outerM = new THREE.MeshPhysicalMaterial({ map: OUTER_TEX, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4, sheen: 0.3, sheenColor: new THREE.Color("#c8ff9a"), side: THREE.FrontSide });
  const rimM = new THREE.MeshStandardMaterial({ color: "#a9d84a", roughness: 0.5 });
  const inner = [0, 1].map((n) => mesh(lobeGeo(n === 1), innerM.mat)), outer = [0, 1].map((n) => mesh(lobeGeo(n === 0), outerM));
  const rim = [0, 1].map(() => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.5, 0, 0), V(0.5, 0, 0)]), 40, 0.012, 6, false), rimM));
  root.add(...inner, ...outer, ...rim);
  const midrib = mesh(new THREE.CylinderGeometry(0.03, 0.038, LOBE_L * 0.98, 10), outerM); midrib.rotation.z = Math.PI / 2; root.add(midrib);
  const ciliaM = new THREE.MeshStandardMaterial({ color: "#b6dc58", roughness: 0.45, emissive: "#203a08", emissiveIntensity: 0.3 });
  const cilia = new THREE.InstancedMesh(ciliumGeo, ciliaM, CILIA * 2); cilia.castShadow = true; cilia.receiveShadow = true; root.add(cilia);
  const hairM = new THREE.MeshPhysicalMaterial({ color: "#e0a898", roughness: 0.35, sheen: 0.5, sheenColor: new THREE.Color("#ffe0d0"), transmission: 0.3, thickness: 0.01 });
  const hairs = [0, 1].flatMap(() => HAIRS.map(() => { const g = new THREE.Group(), h = mesh(hairGeo, hairM); g.add(h); root.add(g); return g; }));
  const r = rand(seed), cPhase = Array.from({ length: CILIA * 2 }, () => r()), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const T: Trap = { root, inner, outer, rim, cilia, hairs, U: innerM.U, state: { a: 0.9, curv: 0.12 }, scale,
    surf: (side, u, v, off = 0) => lobePoint(side, u, v, T.state, off), norm: (side, u, v) => lobeNormal(side, u, v, T.state),
    hairBase: (i) => { const side = i < 3 ? 1 : -1, [u, v] = HAIRS[i % 3]; return lobePoint(side, u, v, T.state, 0.004); },
    set: ({ open, f, bend = [], pulses = [], glow = 0 }) => {
      // open 1: lobes ~50 deg from vertical, inner face convex; open 0: lobes nearly vertical, faces concave, rims touching
      const k = clamp(open), s = T.state; s.a = 0.06 + 0.82 * k; s.curv = -0.12 + 0.24 * sstep(0.0, 0.7, k);
      [1, -1].forEach((side, n) => {
        fillLobe(inner[n].geometry, side, s, 0.006); fillLobe(outer[n].geometry, side, s, -0.006);
        const pts = Array.from({ length: 41 }, (_, i) => lobePoint(side, -0.985 + (1.97 * i) / 40, 1, s));
        rim[n].geometry.dispose(); rim[n].geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.011, 6, false);
        for (let c = 0; c < CILIA; c++) {
          const u = -0.86 + (1.72 * (c + (n ? 0.5 : 0))) / CILIA, base = lobePoint(side, u, 0.985, s), out = lobePoint(side, u, 1.0, s).sub(lobePoint(side, u, 0.9, s)).normalize();
          const nIn = V(0, Math.sin(s.a), -side * Math.cos(s.a)), up = out.clone().addScaledVector(nIn, 0.15 + 0.85 * (1 - k)).normalize();
          const len = (0.2 + 0.08 * Math.sin(Math.PI * (u + 1) / 2)) * (0.9 + 0.2 * cPhase[n * CILIA + c]);
          q.setFromUnitVectors(V(0, 1, 0), up); m4.compose(base, q, V(1, len, 1)); cilia.setMatrixAt(n * CILIA + c, m4);
        }
        HAIRS.forEach(([u, v], h) => { const g = hairs[n * 3 + h], b = lobePoint(side, u, v, s, 0.004), nn = lobeNormal(side, u, v, s);
          g.position.copy(b); g.quaternion.setFromUnitVectors(V(0, 1, 0), nn); g.rotateX((bend[n * 3 + h] ?? 0) * 0.5); });
      });
      cilia.instanceMatrix.needsUpdate = true; cilia.computeBoundingSphere();
      const U = T.U; for (let i = 0; i < 2; i++) { const p = pulses[i]; (U.uC.value as THREE.Vector3[])[i] = p ? T.hairBase(p.hair) : V(0, 0, 0); (U.uR.value as number[])[i] = p ? p.r : 0; (U.uK.value as number[])[i] = p ? p.k : 0; }
      U.uGlow.value = glow; void f;
    } };
  T.set({ open: 1, f: 0 });
  return T;
};

/** a flat winged petiole from the rosette centre to a trap: spatulate, arching a little off the ground */
const petioleGeo = (len: number, wid: number) => { const g = new THREE.PlaneGeometry(1, 1, 24, 6), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = p.getX(i) + 0.5, s = p.getY(i) * 2, w = wid * (0.18 + 0.82 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.7)) * (t > 0.93 ? (1 - t) / 0.07 * 0.6 + 0.12 : 1);
    p.setXYZ(i, t * len, 0.05 * Math.sin(Math.PI * t) * len * 0.5 + 0.03 * s * s * wid, s * w * 0.5); }
  g.rotateX(0); g.computeVertexNormals(); return g; };
export type Plant = { root: THREE.Group; traps: Trap[]; tips: THREE.Group[]; hero: Trap; closed: Trap };
export const buildPlant = (): Plant => {
  const root = new THREE.Group(), traps: Trap[] = [], tips: THREE.Group[] = [];
  const petM = new THREE.MeshPhysicalMaterial({ color: "#69b636", roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color("#d8ff9a"), clearcoat: 0.2, side: THREE.DoubleSide });
  const L: [number, number, number, number, number][] = [[0.2, 1.6, 0.5, 1.0, 1.0], [1.25, 1.25, 0.42, 0.78, 0.9], [2.3, 1.45, 0.46, 0.9, 1.0], [3.3, 1.1, 0.38, 0.7, 0.8], [4.3, 1.35, 0.44, 0.84, 0.0], [5.35, 1.0, 0.36, 0.62, 0.95]];
  L.forEach(([yaw, len, wid, sc, open], i) => {
    const arm = new THREE.Group(); arm.rotation.y = yaw; root.add(arm);
    const pet = mesh(petioleGeo(len, wid), petM); arm.add(pet);
    const tip = new THREE.Group(); tip.position.set(len + 0.48 * sc, 0.12 * sc, 0); tip.rotation.z = 0.18; arm.add(tip); tips.push(tip);
    const t = buildTrap(sc, 70 + i); tip.add(t.root); t.set({ open, f: 0 }); traps.push(t);
  });
  // the young centre: a few tiny folded leaves
  for (let i = 0; i < 4; i++) { const b = mesh(new THREE.SphereGeometry(0.06, 12, 8), petM); b.scale.set(1.6, 0.6, 0.8); b.position.set(Math.cos(i * 1.7) * 0.08, 0.04, Math.sin(i * 1.7) * 0.08); b.rotation.y = i * 1.7; root.add(b); }
  return { root, traps, tips, hero: traps[0], closed: traps[4] };
};

// ---------------------------------------------------------------- the fly
export type Fly = { root: THREE.Group; wings: THREE.Mesh[]; legs: THREE.Group[]; set: (o: { f: number; walk: number; lift?: number }) => void };
export const buildFly = (): Fly => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const shell = new THREE.MeshPhysicalMaterial({ color: "#3a3d44", roughness: 0.35, metalness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.25, iridescence: 0.5, iridescenceIOR: 1.4 });
  const stripe = dataTex(64, 64, (d) => { const c = new THREE.Color(); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { c.set(Math.floor(y / 8) % 2 ? "#5a5e66" : "#2a2c31"); put(d, (y * 64 + x) * 4, c, 1); } });
  const abdM = shell.clone(); abdM.map = stripe;
  const th = mesh(new THREE.SphereGeometry(1, 20, 14), shell); th.scale.set(0.05, 0.045, 0.055); th.position.set(0, 0.06, 0.0); body.add(th);
  const ab = mesh(new THREE.SphereGeometry(1, 20, 14), abdM); ab.scale.set(0.045, 0.04, 0.065); ab.position.set(0, 0.055, -0.085); ab.rotation.x = 0.15; body.add(ab);
  const hd = mesh(new THREE.SphereGeometry(1, 18, 12), shell); hd.scale.set(0.04, 0.036, 0.03); hd.position.set(0, 0.07, 0.07); body.add(hd);
  const eyeM = new THREE.MeshPhysicalMaterial({ color: "#a3242a", roughness: 0.25, clearcoat: 1, sheen: 0.6, sheenColor: new THREE.Color("#ff7070") });
  [-1, 1].forEach((s) => { const e = mesh(new THREE.SphereGeometry(1, 18, 12), eyeM); e.scale.set(0.024, 0.03, 0.022); e.position.set(0.025 * s, 0.075, 0.082); body.add(e); });
  const veins = dataTex(128, 64, (d) => { const c = new THREE.Color(); for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const v = Math.abs(((x / 128) * 5 + (y / 64) * 1.3) % 1 - 0.5) < 0.03 || Math.abs((y / 64) * 4 % 1 - 0.5) < 0.025;
    c.set(v ? "#3a3020" : "#e8f0ff"); put(d, (y * 128 + x) * 4, c, v ? 0.9 : 0.28); } });
  const wingM = new THREE.MeshPhysicalMaterial({ map: veins, transparent: true, roughness: 0.15, iridescence: 1, iridescenceIOR: 1.6, side: THREE.DoubleSide, depthWrite: false });
  const wings = [-1, 1].map((s) => { const sh = new THREE.Shape(); sh.absellipse(0, 0, 0.11, 0.035, 0, TAU, false, 0); const g = new THREE.ShapeGeometry(sh, 24); g.translate(0.1, 0, 0);
    const uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.21, p.getY(i) / 0.07 + 0.5);
    const w = new THREE.Mesh(g, wingM); w.position.set(0.02 * s, 0.1, -0.01); w.rotation.set(-Math.PI / 2, 0, s > 0 ? -2.6 : -0.54); w.castShadow = true; body.add(w); return w; });
  const legM = new THREE.MeshStandardMaterial({ color: "#2a2b2f", roughness: 0.5 });
  const legs = [0, 1, 2].flatMap((k) => [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(0.03 * s, 0.045, 0.03 - k * 0.03); body.add(g);
    const a = mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.07, 5), legM); a.position.set(0.03 * s, 0.01, 0); a.rotation.z = s * 1.0; g.add(a);
    const b = mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.08, 5), legM); b.position.set(0.075 * s, -0.025, 0); b.rotation.z = s * -0.35; g.add(b); g.userData = { s, k }; return g; }));
  return { root, wings, legs, set: ({ f, walk, lift = 0 }) => {
    legs.forEach((g, i) => { const ph = (i % 2) ^ (Math.floor(i / 2) % 2), w = Math.sin(f * 0.9 + ph * Math.PI) * walk; g.rotation.y = 0.35 * w; g.rotation.z = Math.max(0, w) * 0.2 * g.userData.s; });
    body.position.y = lift + Math.abs(Math.sin(f * 0.9)) * 0.004 * walk;
    wings.forEach((w, i) => { w.rotation.x = -Math.PI / 2 + (i ? 1 : -1) * 0.04 * Math.sin(f * 0.3); });
  } };
};

// ---------------------------------------------------------------- the bog
export const POOL = V(-2.6, 0, -2.4), POOL_R = 1.7, WATER_Y = -0.14;
const hN = noise3(5101), hM = noise3(5102);
/** the ground height: sphagnum hummocks (fbm), the plant's own low mound at the origin, the pool's hollow */
export const groundH = (x: number, z: number) => {
  const hum = 0.32 * (hN(x * 0.45 + 7, z * 0.45 + 7, 0.3, 5) - 0.5) + 0.06 * (hM(x * 2.2, z * 2.2, 1, 3) - 0.5);
  const mound = 0.08 * Math.exp(-(x * x + z * z) / 1.2), dp = Math.hypot(x - POOL.x, z - POOL.z), pool = -0.32 * (1 - sstep(POOL_R * 0.6, POOL_R * 1.25, dp));
  return hum * sstep(0.6, 2.2, Math.hypot(x, z)) + mound + pool;
};
const GROUND_N = normalMap(256, tileNoise(5103, 14), 10, 18);
const waterMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true,
  uniforms: { ...THREE.UniformsLib.fog, uT: { value: 0 }, uSun: { value: V(0.4, 0.7, -0.6).normalize() }, uSunC: { value: new THREE.Color("#fff0cc") }, uDeep: { value: new THREE.Color("#2a1a08") }, uShal: { value: new THREE.Color("#6a4a1c") },
    uSkyT: { value: new THREE.Color("#5fa8e8") }, uSkyH: { value: new THREE.Color("#ffe1a8") }, uC: { value: POOL.clone() }, uR: { value: POOL_R } },
  vertexShader: `uniform float uT; varying vec3 vW;
    #include <fog_pars_vertex>
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); w.y += 0.004 * sin(w.x * 6.0 + uT * 1.3) * sin(w.z * 5.0 - uT); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `uniform float uT; uniform vec3 uSun, uSunC, uDeep, uShal, uSkyT, uSkyH, uC; uniform float uR; varying vec3 vW;
    #include <fog_pars_fragment>
    float h(vec2 p) { return sin(p.x * 9.0 + uT * 1.7) * 0.5 + sin(p.y * 11.0 - uT * 1.3 + p.x * 3.0) * 0.4 + sin((p.x + p.y) * 23.0 + uT * 2.9) * 0.15 + sin((p.x - p.y) * 41.0 - uT * 3.7) * 0.06; }
    void main() { vec2 p = vW.xz; float e = 0.01; vec3 n = normalize(vec3(-(h(p + vec2(e, 0)) - h(p - vec2(e, 0))) * 0.004 / e, 1.0, -(h(p + vec2(0, e)) - h(p - vec2(0, e))) * 0.004 / e));
      vec3 vd = normalize(cameraPosition - vW); float fr = 0.02 + 0.98 * pow(1.0 - max(dot(n, vd), 0.0), 5.0); vec3 rf = reflect(-vd, n);
      vec3 sky = mix(uSkyH, uSkyT, smoothstep(0.0, 0.6, rf.y)); float sp = pow(max(dot(rf, uSun), 0.0), 380.0) * 14.0 + pow(max(dot(rf, uSun), 0.0), 40.0) * 0.4;
      float dc = distance(vW.xz, uC.xz) / uR; vec3 body = mix(uDeep, uShal, smoothstep(0.55, 1.05, dc));
      vec3 col = mix(body, sky, fr) + uSunC * sp; float a = mix(0.92, 0.55, smoothstep(0.8, 1.15, dc)) * (1.0 - smoothstep(1.12, 1.25, dc));
      gl_FragColor = vec4(col, a);
      #include <fog_fragment>
    }` });
export type Bog = { root: THREE.Group; ground: THREE.Mesh; water: THREE.Mesh; sedges: THREE.InstancedMesh; moss: THREE.InstancedMesh; sundews: THREE.Group; pines: THREE.InstancedMesh; sky: THREE.Mesh; motes: THREE.Points;
  windU: { uT: { value: number } }; set: (f: number, focus: THREE.Vector3) => void };
const skyMat = () => new THREE.ShaderMaterial({ depthWrite: false, side: THREE.BackSide, uniforms: { uSun: { value: V(0.4, 0.7, -0.6).normalize() } },
  vertexShader: `varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: `uniform vec3 uSun; varying vec3 vD; void main() { float y = vD.y; vec3 top = vec3(0.1, 0.32, 0.8), mid = vec3(0.42, 0.62, 0.92), hor = vec3(1.1, 0.84, 0.56);
    vec3 c = mix(hor, mid, smoothstep(-0.02, 0.22, y)); c = mix(c, top, smoothstep(0.22, 0.8, y)); float mu = max(dot(normalize(vD), uSun), 0.0);
    c += vec3(1.0, 0.85, 0.55) * (pow(mu, 8.0) * 0.6 + pow(mu, 64.0) * 2.0) + vec3(1.0, 0.95, 0.85) * smoothstep(0.9993, 0.9997, mu) * 40.0;
    gl_FragColor = vec4(c, 1.0); }` });
const motesMat = (dot: THREE.Texture) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uT: { value: 0 }, uMap: { value: dot }, uC: { value: V(0, 0, 0) }, uSize: { value: 70 } },
  vertexShader: `attribute float aPh; uniform float uT; uniform vec3 uC; uniform float uSize; varying float vA;
    void main() { vec3 p = position; p += vec3(sin(uT * 0.011 + aPh * 6.3) * 0.25, mod(uT * 0.0025 + aPh * 3.0, 3.0) - 1.5, cos(uT * 0.009 + aPh * 4.1) * 0.25); p = uC + mod(p + 3.0, 6.0) - 3.0;
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uSize * (0.4 + 0.6 * fract(aPh * 7.7)) / -mv.z; vA = 0.5 + 0.5 * sin(uT * 0.13 + aPh * 40.0); }`,
  fragmentShader: `uniform sampler2D uMap; varying float vA; void main() { float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(1.6, 1.35, 0.95) * a * (0.35 + 0.65 * vA), a); }` });
/** sway foliage in the vertex shader: bend grows with height; phase from the instance's world position */
const windy = (m: THREE.MeshStandardMaterial, U: { uT: { value: number } }, k = 1) => { m.onBeforeCompile = (sh) => { sh.uniforms.uT = U.uT;
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
    { vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]); float hy = max(position.y, 0.0); float sw = sin(uT * 0.06 + ip.x * 0.7 + ip.z * 0.4) + 0.4 * sin(uT * 0.17 + ip.z * 2.1);
      transformed.x += ${k.toFixed(3)} * 0.05 * hy * hy * sw; transformed.z += ${k.toFixed(3)} * 0.03 * hy * hy * cos(uT * 0.05 + ip.x); }`); };
  m.customProgramCacheKey = () => `windy${k}`; return m; };
export const buildBog = (dot: THREE.Texture): Bog => {
  const root = new THREE.Group(), r = rand(5150), windU = { uT: { value: 0 } };
  // terrain: noise-displaced, vertex-coloured sphagnum and peat
  const S = 220, gg = new THREE.PlaneGeometry(44, 44, S, S); gg.rotateX(-Math.PI / 2);
  { const p = gg.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color(), cn = noise3(5104);
    const moss = lin("#6f8a34"), mossY = lin("#a8a24a"), red = lin("#8a3a30"), peat = lin("#3a2a1a"), wet = lin("#5a4424");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = groundH(x, z); p.setY(i, y); const k = cn(x * 0.6, z * 0.6, 0.2, 4), k2 = cn(x * 2.5, z * 2.5, 3.3, 2), dp = Math.hypot(x - POOL.x, z - POOL.z);
      c.copy(moss).lerp(mossY, sstep(0.45, 0.7, k)).lerp(red, sstep(0.58, 0.72, k2) * 0.7).lerp(wet, 1 - sstep(POOL_R * 0.9, POOL_R * 1.4, dp)).lerp(peat, 1 - sstep(POOL_R * 0.7, POOL_R * 1.0, dp)); col.set([c.r, c.g, c.b], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals(); }
  const ground = mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, normalMap: GROUND_N, normalScale: new THREE.Vector2(0.8, 0.8) })); ground.castShadow = false; root.add(ground);
  const water = new THREE.Mesh(new THREE.CircleGeometry(POOL_R * 1.3, 64).rotateX(-Math.PI / 2), waterMat()); water.position.set(POOL.x, WATER_Y, POOL.z); water.renderOrder = 2; root.add(water);
  // sedges and wiregrass: curved tapered blades, instanced, swaying
  const blade = (() => { const g = new THREE.PlaneGeometry(0.03, 1, 1, 6); g.translate(0, 0.5, 0); const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.92)); p.setZ(i, 0.18 * y * y); } g.computeVertexNormals(); return g; })();
  const sedM = windy(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, side: THREE.DoubleSide }), windU, 1);
  const NS = 5200, sedges = new THREE.InstancedMesh(blade, sedM, NS), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < NS; i++) { let x = 0, z = 0; for (let t = 0; t < 30; t++) { const a = r() * TAU, d = 4.2 + Math.pow(r(), 0.8) * 17; x = Math.cos(a) * d; z = Math.sin(a) * d; if (Math.hypot(x - POOL.x, z - POOL.z) > POOL_R * 1.05) break; }
    const far = sstep(3, 12, Math.hypot(x, z)), hgt = (0.35 + r() * 0.6) * (1 + far * 1.4); e.set((r() - 0.5) * 0.4, r() * TAU, (r() - 0.5) * 0.4); q.setFromEuler(e);
    m4.compose(V(x, groundH(x, z) - 0.02, z), q, V(1 + r(), hgt, 1)); sedges.setMatrixAt(i, m4); c.set(r() < 0.3 ? "#b0a060" : r() < 0.6 ? "#6a8a34" : "#8a9a4a").multiplyScalar(0.65 + 0.3 * r()); sedges.setColorAt(i, c); }
  sedges.castShadow = true; sedges.receiveShadow = true; root.add(sedges);
  // sphagnum capitula: little noise-displaced star heads, a dense carpet
  const cap = (() => { const g = new THREE.IcosahedronGeometry(0.04, 2), p = g.attributes.position as THREE.BufferAttribute, n = noise3(5105);
    for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = 0.8 + 0.45 * n(v.x * 60, v.y * 60, v.z * 60, 3); v.multiplyScalar(k); v.y *= 0.6; p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; })();
  const mossM = windy(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.75 }), windU, 0);
  const NM = 12000, moss = new THREE.InstancedMesh(cap, mossM, NM);
  for (let i = 0; i < NM; i++) { const a = r() * TAU, d = 0.25 + Math.pow(r(), 1.3) * 7, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - POOL.x, z - POOL.z) < POOL_R * 1.0) { m4.makeScale(0, 0, 0); moss.setMatrixAt(i, m4); moss.setColorAt(i, c.set("#000")); continue; }
    e.set(0, r() * TAU, 0); q.setFromEuler(e); const s = 0.55 + r() * 0.6; m4.compose(V(x, groundH(x, z) + 0.005, z), q, V(s, s * 0.8, s)); moss.setMatrixAt(i, m4);
    c.set(r() < 0.12 ? "#8a4a36" : r() < 0.55 ? "#7d8f3a" : "#a09a48").multiplyScalar(0.7 + 0.3 * r()); moss.setColorAt(i, c); }
  moss.receiveShadow = true; moss.castShadow = false; root.add(moss);
  // small sundews (Drosera): red tentacled leaves with glistening dew (HDR highlights feed the bloom)
  const sundews = new THREE.Group(); root.add(sundews);
  { const leafM = new THREE.MeshStandardMaterial({ color: "#c0402e", roughness: 0.6 }), dewM = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.02, transmission: 0.9, thickness: 0.02, ior: 1.33, clearcoat: 1, emissive: "#ffd0c0", emissiveIntensity: 0.25 });
    const tent = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.002, 0.003, 0.03, 4).translate(0, 0.015, 0), leafM, 12 * 6 * 14), dew = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 8, 6), dewM, 12 * 6 * 14);
    let k = 0; const spots = [[2.1, 1.3], [-1.6, 2.2], [2.6, -1.2], [-0.4, 3.0], [3.4, 1.9], [-2.9, 0.6], [1.0, -2.6], [0.5, 2.4], [-1.2, -1.9], [3.0, -0.2], [-3.4, 2.4], [1.9, 2.8]];
    for (const [sx, sz] of spots) for (let l = 0; l < 6; l++) { const a = (l / 6) * TAU + sx, L = 0.12, cx = sx + Math.cos(a) * L, cz = sz + Math.sin(a) * L, y = groundH(cx, cz) + 0.02;
      const pad = mesh(new THREE.SphereGeometry(0.035, 12, 8), leafM); pad.scale.set(1, 0.3, 1); pad.position.set(cx, y, cz); sundews.add(pad);
      const stalk = mesh(new THREE.CylinderGeometry(0.006, 0.008, L, 5), leafM); stalk.position.set(sx + Math.cos(a) * L / 2, y - 0.005, sz + Math.sin(a) * L / 2); stalk.rotation.set(0, -a, Math.PI / 2 - 0.15); sundews.add(stalk);
      for (let t = 0; t < 14; t++) { const b = (t / 14) * TAU, px = cx + Math.cos(b) * 0.03, pz = cz + Math.sin(b) * 0.03; const dir = V(Math.cos(b), 1.4, Math.sin(b)).normalize(); q.setFromUnitVectors(V(0, 1, 0), dir);
        m4.compose(V(px, y, pz), q, V(1, 1, 1)); tent.setMatrixAt(k, m4); const tip = V(px, y, pz).addScaledVector(dir, 0.03); m4.compose(tip, q, V(1, 1, 1)); dew.setMatrixAt(k, m4); k++; } }
    sundews.add(tent, dew); }
  // distant longleaf pines (out of focus, they set the savanna)
  const pineM = new THREE.MeshStandardMaterial({ color: "#4a3a2c", roughness: 0.9 }), NP = 46, pines = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 14, 8).translate(0, 7, 0), pineM, NP);
  const crownM = new THREE.MeshStandardMaterial({ color: "#3d6a2a", roughness: 0.9 }), crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6, 1), crownM, NP * 3);
  for (let i = 0; i < NP; i++) { const a = r() * TAU, d = 14 + r() * 16, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.8 + r() * 0.6; m4.compose(V(x, -0.3, z), q.identity(), V(s, s, s)); pines.setMatrixAt(i, m4);
    for (let j = 0; j < 3; j++) { m4.compose(V(x + (r() - 0.5) * 2, 12 * s + j * 1.1, z + (r() - 0.5) * 2), q.identity(), V(1.2 + r(), 0.7, 1.2 + r())); crowns.setMatrixAt(i * 3 + j, m4); } }
  pines.castShadow = true; root.add(pines, crowns);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), skyMat()); sky.frustumCulled = false; sky.castShadow = false; sky.receiveShadow = false; sky.renderOrder = -10; root.add(sky);
  // motes: a particle system of drifting pollen and dust, wrapped around the focus
  const NMo = 1400, mp = new Float32Array(NMo * 3), ph = new Float32Array(NMo); for (let i = 0; i < NMo; i++) { mp.set([(r() - 0.5) * 6, (r() - 0.5) * 6, (r() - 0.5) * 6], i * 3); ph[i] = r(); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3)); mg.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
  const motes = new THREE.Points(mg, motesMat(dot)); motes.frustumCulled = false; root.add(motes);
  return { root, ground, water, sedges, moss, sundews, pines, sky, motes, windU, set: (f, focus) => {
    windU.uT.value = f; (water.material as THREE.ShaderMaterial).uniforms.uT.value = f / 30;
    const mm = motes.material as THREE.ShaderMaterial; mm.uniforms.uT.value = f; (mm.uniforms.uC.value as THREE.Vector3).copy(focus);
  } };
};

// ---------------------------------------------------------------- overlays
export type Dots = { root: THREE.Group; beads: THREE.Mesh[]; cores: THREE.Mesh[]; lights: THREE.PointLight[]; set: (lit: number[], f: number) => void };
export const buildDots = (dot: THREE.Texture): Dots => {
  const root = new THREE.Group(), beads: THREE.Mesh[] = [], cores: THREE.Mesh[] = [], lights: THREE.PointLight[] = [];
  const glassM = new THREE.MeshPhysicalMaterial({ color: "#e8fff4", roughness: 0.05, transmission: 0.85, thickness: 0.08, ior: 1.45, clearcoat: 1 });
  for (let i = 0; i < 5; i++) {
    const b = mesh(new THREE.SphereGeometry(0.075, 28, 18), glassM); b.castShadow = false; b.position.set((i - 2) * 0.22, 0, 0); root.add(b); beads.push(b);
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), new THREE.MeshBasicMaterial({ color: "#3a5a4a" })); b.add(c); cores.push(c);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: dot, color: "#6cffc0", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.name = "halo"; b.add(halo);
    const L = new THREE.PointLight("#6cffc0", 0, 1.4, 2); b.add(L); lights.push(L);
  }
  const bar = mesh(new THREE.BoxGeometry(1.14, 0.02, 0.02), new THREE.MeshStandardMaterial({ color: "#20343a", roughness: 0.4, metalness: 0.6 })); bar.position.y = -0.11; root.add(bar);
  return { root, beads, cores, lights, set: (lit, f) => {
    beads.forEach((b, i) => { const k = clamp(lit[i] ?? 0), m = cores[i].material as THREE.MeshBasicMaterial;
      m.color.set("#2c4a3c").lerp(new THREE.Color("#6cffc0").multiplyScalar(5.5), k); b.scale.setScalar(1 + 0.12 * k); void f;
      const h = b.getObjectByName("halo") as THREE.Mesh; (h.material as THREE.MeshBasicMaterial).opacity = 0.5 * k; lights[i].intensity = 0.2 * k; });
  } };
};
export type Glands = { root: THREE.Group; set: (o: { f: number; enzymes: number; nutrients: number; cut?: number }) => void; glandAt: THREE.Vector3[] };
/** a simplified cutaway of the trap's inner surface: a slab of cells, digestive glands (red domes), enzyme icons that
 *  leave the glands, nutrient dots drawn into them, transporter channels in each gland's cap */
export const buildGlands = (dot: THREE.Texture): Glands => {
  const root = new THREE.Group(), r = rand(5201), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const cellG = new THREE.BoxGeometry(0.18, 0.14, 0.18, 2, 2, 2); { const p = cellG.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const n = v.clone().normalize(); v.lerp(n.multiplyScalar(0.11), 0.35); p.setXYZ(i, v.x, v.y, v.z); } cellG.computeVertexNormals(); }
  const cellM = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.4, transmission: 0.25, thickness: 0.1, clearcoat: 0.4 });
  const NX = 14, NZ = 6, cells = new THREE.InstancedMesh(cellG, cellM, NX * NZ * 2), c = new THREE.Color(); let k = 0;
  for (let l = 0; l < 2; l++) for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { m4.compose(V((i - NX / 2 + 0.5) * 0.19 + (l ? 0.09 : 0), -0.08 - l * 0.15, (j - NZ / 2 + 0.5) * 0.19), q.identity(), V(1, l ? 1.1 : 0.8, 1)); cells.setMatrixAt(k, m4);
    cells.setColorAt(k, c.set(l ? "#8cc860" : "#f0a0a0").multiplyScalar(0.85 + 0.2 * r())); k++; }
  cells.castShadow = true; cells.receiveShadow = true; root.add(cells);
  const glandM = new THREE.MeshPhysicalMaterial({ color: "#c2263a", roughness: 0.3, clearcoat: 0.8, sheen: 0.5, sheenColor: new THREE.Color("#ff8a9a"), emissive: "#ff3a50", emissiveIntensity: 0 });
  const glandAt = [-0.95, -0.4, 0.15, 0.7, 1.2].map((x, i) => V(x, 0.02, (i % 2 ? 0.18 : -0.12)));
  const glands = glandAt.map((p) => { const g = new THREE.Group(); g.position.copy(p); root.add(g);
    for (let s = 0; s < 9; s++) { const a = (s / 8) * TAU, rr = s ? 0.07 : 0, b = mesh(new THREE.SphereGeometry(0.06, 16, 12), glandM); b.position.set(Math.cos(a) * rr, s ? 0.03 : 0.07, Math.sin(a) * rr); g.add(b); }
    const ch = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 12, 1, true), new THREE.MeshStandardMaterial({ color: "#3ad8ff", emissive: "#3ad8ff", emissiveIntensity: 0, side: THREE.DoubleSide })); ch.position.y = 0.12; ch.name = "chan"; g.add(ch);
    return g; });
  // enzyme icons (small orange "pac" shapes) and nutrient dots: point sprites driven per frame
  const NE = 60, NN = 90, ep = new Float32Array(NE * 3), np = new Float32Array(NN * 3);
  const eg = new THREE.BufferGeometry(); eg.setAttribute("position", new THREE.BufferAttribute(ep, 3));
  const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(np, 3));
  const ptMat = (col: string, size: number) => new THREE.PointsMaterial({ map: dot, color: new THREE.Color(col).multiplyScalar(3), size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const enz = new THREE.Points(eg, ptMat("#ffa040", 0.09)), nut = new THREE.Points(ng, ptMat("#b8ff5a", 0.07)); enz.frustumCulled = nut.frustumCulled = false; root.add(enz, nut);
  const seeds = Array.from({ length: NE + NN }, () => [r(), r(), r(), r()]);
  return { root, glandAt, set: ({ f, enzymes, nutrients }) => {
    glandM.emissiveIntensity = 0.6 * Math.max(enzymes, nutrients);
    glands.forEach((g) => { const ch = g.getObjectByName("chan") as THREE.Mesh; (ch.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.5 * nutrients; ch.scale.setScalar(0.4 + 0.6 * nutrients); });
    for (let i = 0; i < NE; i++) { const [a, b, cc, d] = seeds[i], G = glandAt[i % 5], t = ((f * 0.012 + a) % 1), up = t * 0.5 * enzymes;
      ep.set(enzymes > 0.01 ? [G.x + (b - 0.5) * 0.25 * t, G.y + 0.12 + up, G.z + (cc - 0.5) * 0.25 * t] : [0, -9, 0], i * 3); void d; }
    for (let i = 0; i < NN; i++) { const [a, b, cc] = seeds[NE + i], G = glandAt[i % 5], t = ((f * 0.01 + a) % 1), s = 1 - t;
      np.set(nutrients > 0.01 ? [G.x + (b - 0.5) * 0.7 * s, G.y + 0.14 + 0.55 * s * s, G.z + (cc - 0.5) * 0.5 * s] : [0, -9, 0], i * 3); }
    eg.attributes.position.needsUpdate = true; ng.attributes.position.needsUpdate = true;
  } };
};
export type Meter = { root: THREE.Group; segs: THREE.Mesh[]; abacus: THREE.Group; set: (o: { fill: number; abacus: number }) => void; markAt: (n: number) => THREE.Vector3 };
/** a threshold meter (five glowing segments, marks at 2 and 5) and a small abacus icon for "not arithmetic" */
export const buildMeter = (): Meter => {
  const root = new THREE.Group(), segs: THREE.Mesh[] = [];
  const frame = mesh(new THREE.BoxGeometry(0.34, 1.32, 0.12), new THREE.MeshPhysicalMaterial({ color: "#1c2e34", roughness: 0.3, metalness: 0.5, clearcoat: 0.6 })); frame.position.y = 0.66; root.add(frame);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.05), new THREE.MeshBasicMaterial({ color: "#264a3c" })); s.position.set(0, 0.16 + i * 0.25, 0.05); root.add(s); segs.push(s); }
  [2, 5].forEach((n) => { const t = mesh(new THREE.BoxGeometry(0.1, 0.025, 0.03), new THREE.MeshStandardMaterial({ color: n === 2 ? "#ffd34a" : "#ff8a5a", emissive: n === 2 ? "#ffd34a" : "#ff8a5a", emissiveIntensity: 1.5 })); t.position.set(0.22, 0.16 + (n - 1) * 0.25 + 0.11, 0.04); root.add(t); });
  const abacus = new THREE.Group(); abacus.position.set(-0.95, 0.75, 0); root.add(abacus);
  const wood = new THREE.MeshStandardMaterial({ color: "#a06a3a", roughness: 0.6, transparent: true }), beadM = new THREE.MeshStandardMaterial({ color: "#ff7a5a", roughness: 0.4, transparent: true });
  [-0.32, 0.32].forEach((x) => { const p = mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), wood); p.position.x = x; abacus.add(p); });
  [-0.22, 0, 0.22].forEach((y, j) => { const rod = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.64, 6), wood); rod.rotation.z = Math.PI / 2; rod.position.y = y; abacus.add(rod);
    for (let b = 0; b < 4; b++) { const bd = mesh(new THREE.SphereGeometry(0.045, 14, 10), beadM); bd.scale.set(0.7, 1, 1); bd.position.set(-0.22 + b * 0.09 + (b > 1 ? 0.12 + j * 0.03 : 0), y, 0); abacus.add(bd); } });
  return { root, segs, abacus, markAt: (n) => root.localToWorld(V(0.26, 0.16 + (n - 1) * 0.25 + 0.11, 0.04)), set: ({ fill, abacus: ab }) => {
    segs.forEach((s, i) => { const k = clamp(fill - i); (s.material as THREE.MeshBasicMaterial).color.set("#264a3c").lerp(new THREE.Color(i >= 4 ? "#ff9a5a" : i >= 1 ? "#ffd34a" : "#6cffc0").multiplyScalar(1.7), k); });
    abacus.visible = ab > 0.01; abacus.scale.setScalar(0.6 + 0.4 * ab); wood.opacity = ab; beadM.opacity = ab;
  } };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; bounce: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; mike: Mike;
  plant: Plant; fly: Fly; bog: Bog; dots: Dots; glands: Glands; meter: Meter; lens: THREE.Group; SUN: THREE.Vector3 };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#d8dcb8"), 18, 90); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; c.set(y > 0.35 ? "#8fc2f0" : y > -0.05 ? "#ffe0a8" : "#4a6a2a").multiplyScalar(1.15); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.55;
  const SUN = V(0.75, 0.42, -0.5).normalize();
  const key = new THREE.DirectionalLight("#ffd49a", 3.2); key.position.copy(SUN).multiplyScalar(20); scene.add(key, key.target);
  softShadows(key, { size: 3, mapSize: 4096, far: 60 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
  const rim = new THREE.DirectionalLight("#6dffb8", 1.1); rim.position.set(-4, 3, -6); scene.add(rim, rim.target);
  const fill = new THREE.HemisphereLight("#a8d4ff", "#4a5a22", 0.6); scene.add(fill);
  const bounce = new THREE.DirectionalLight("#ffd9a8", 0.5); bounce.position.set(0, 3, 6); scene.add(bounce, bounce.target);
  const dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const plant = buildPlant(), fly = buildFly(), bog = buildBog(dot), dots = buildDots(dot), glands = buildGlands(dot), meter = buildMeter();
  (bog.sky.material as THREE.ShaderMaterial).uniforms.uSun.value = SUN.clone(); ((bog.water.material as THREE.ShaderMaterial).uniforms.uSun.value as THREE.Vector3).copy(SUN);
  const lens = new THREE.Group();
  { const ring = mesh(new THREE.TorusGeometry(0.2, 0.025, 12, 48), new THREE.MeshStandardMaterial({ color: "#2fd0c0", emissive: "#2fd0c0", emissiveIntensity: 1.4, roughness: 0.3 })); lens.add(ring);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.19, 40), new THREE.MeshPhysicalMaterial({ color: "#dffcff", roughness: 0.02, transmission: 0.95, thickness: 0.05, ior: 1.5, transparent: true, opacity: 0.5 })); lens.add(glass);
    const handle = mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.26, 10), new THREE.MeshStandardMaterial({ color: "#16343c", roughness: 0.4 })); handle.position.y = -0.33; lens.add(handle); }
  scene.add(plant.root, fly.root, bog.root, dots.root, glands.root, meter.root, lens);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rim, bounce, fill, fog, mike, plant, fly, bog, dots, glands, meter, lens, SUN };
};
export type Name = "mike" | "plant" | "fly" | "bog" | "dots" | "glands" | "meter" | "lens";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, plant: w.plant.root, fly: w.fly.root, bog: w.bog.root, dots: w.dots.root, glands: w.glands.root, meter: w.meter.root, lens: w.lens };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
