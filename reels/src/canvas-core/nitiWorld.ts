// THE SHAPE-MEMORY WORLD. Everything "A Metal That Can Remember Its Shape!" shows, built once (memo) and posed from the
// frame alone by niti.ts. Every scene is an illustration; the crystal diagrams are simplified schematics, not atoms.
//
//   Wire       one Nitinol specimen (silver PBR metal): its shape is a planar curve built from curvature along its
//              length, so the trained loop and the temporary zigzag (and every shape between) keep the same length.
//              A dashed hologram outline shows the trained loop for comparison. Two extra specimens (straight, coil).
//   Stand      a clamp stand (base, rod, sliding arm, jaw) that holds the wire; a teal gripper that bends it.
//   Beaker     a glass beaker of warm water on a white hot plate: an amber indicator ring and LED, a thermometer whose
//              amber column rises (warmth cues kept apart from the metal); the water surface is a shader displaced by
//              value noise and waves (fresnel sky, warming tint, sun glint).
//   Actuator   a conceptual lever: a Nitinol wire from a post to the lever's short arm, a return spring on the other
//              side, a scale arc and an amber LED.
//   Lattice    instanced metallic spheres and glowing cell edges for the schematic models (B2-like cubic order,
//              twinned bands), and a brushed-metal surface the camera zooms through.
//   Lab        a bench, a white and teal platform with an LED strip, a back wall with a window (the sky dome, noise-
//              displaced hills, instanced trees), potted plants (instanced leaves, swaying), a volumetric light
//              shaft and dust motes in it (a particle system).
//   Studio     a navy cyclorama, a glossy floor, a glowing ring and a dark teal display stand.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Env } from "./core";
import { softShadows, emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { noise3, dotTexture } from "./cleoWorld";
import { sstep } from "./sandboxWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pbr = (color: THREE.ColorRepresentation, roughness = 0.5, metalness = 0, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...o });
const add = (color: THREE.ColorRepresentation, k = 1, opacity = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, o: { srgb?: boolean; nearest?: boolean } = {}) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.magFilter = o.nearest ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
/** put a mesh between two points: a unit-height cylinder stretched along a -> b */
const _d = V(0, 0, 0);
export const between = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => { _d.subVectors(b, a); const L = Math.max(1e-5, _d.length()); m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, _d.multiplyScalar(1 / L)); m.scale.set(1, L, 1); };
/** sway for instanced foliage: bend each instance by its height, phased by where it stands */
const swayU = { uT: { value: 0 } };
const sway = (m: THREE.Material, amp: number, key: string) => {
  m.onBeforeCompile = (s) => { s.uniforms.uT = swayU.uT;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 ip = instanceMatrix[3].xyz; float h = max(position.y, 0.0); float ph = ip.x * 1.7 + ip.z * 1.3;
        transformed.x += ${amp.toFixed(3)} * h * h * sin(uT * 1.6 + ph); transformed.z += ${(amp * 0.6).toFixed(3)} * h * h * cos(uT * 1.2 + ph * 0.7); }
      #endif`); };
  m.customProgramCacheKey = () => key;
};

// ---------------------------------------------------------------- SKY: a daytime dome with a sun disc (at the far plane)
export type SkyU = { uSun: { value: THREE.Vector3 }; uK: { value: number }; uWarm: { value: number } };
const buildSky = (): { root: THREE.Mesh; u: SkyU } => {
  const u: SkyU = { uSun: { value: V(0, 1, 0) }, uK: { value: 1 }, uWarm: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 uSun; uniform float uK; uniform float uWarm; varying vec3 vD;
      float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() { vec3 d = normalize(vD); float y = clamp(d.y, -0.2, 1.0);
        vec3 zen = mix(vec3(0.12, 0.34, 0.78), vec3(0.22, 0.32, 0.62), uWarm), hor = mix(vec3(0.78, 0.86, 0.95), vec3(1.0, 0.72, 0.42), uWarm);
        vec3 c = mix(hor, zen, pow(max(y, 0.0), 0.55));
        float s = max(dot(d, normalize(uSun)), 0.0);
        c += mix(vec3(1.0, 0.85, 0.6), vec3(1.0, 0.65, 0.35), uWarm) * (pow(s, 6.0) * 0.35 + pow(s, 40.0) * 0.6);
        float cl = n3(d * vec3(3.0, 9.0, 3.0) + 2.0) * 0.6 + n3(d * vec3(7.0, 20.0, 7.0)) * 0.4; cl = smoothstep(0.55, 0.8, cl) * smoothstep(0.02, 0.25, y) * (1.0 - smoothstep(0.55, 0.9, y));
        c = mix(c, mix(vec3(1.0), vec3(1.0, 0.86, 0.7), uWarm) * (1.0 + 0.5 * pow(s, 4.0)), cl * 0.75);
        c += uK * (pow(s, 2500.0) * 40.0 + pow(s, 400.0) * 2.5) * vec3(1.0, 0.9, 0.7);
        c = mix(c, vec3(0.32, 0.42, 0.3), smoothstep(0.0, -0.15, d.y));
        gl_FragColor = vec4(c, 1.0); }` }));
  dome.frustumCulled = false; dome.renderOrder = -10;
  return { root: dome, u };
};

// ---------------------------------------------------------------- the LAB
export const WIN = { x0: -3.6, x1: -0.4, y0: 0.7, y1: 3.4, z: -4.6 };
export type Lab = { root: THREE.Group; beam: THREE.Mesh; beamU: { uK: { value: number } }; motes: THREE.Points; moteU: { uT: { value: number }; uK: { value: number }; uDir: { value: THREE.Vector3 } }; front: THREE.Mesh; leds: THREE.Mesh[];
  set: (f: number, sun: THREE.Vector3, beamK: number) => void };
const tree = () => { const parts: THREE.BufferGeometry[] = [];
  const col = (g: THREE.BufferGeometry, c: THREE.Color, k: number) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const cc = c.clone().offsetHSL(0, 0, k * (g.attributes.position.getY(i) - 1.2)); a.set([cc.r, cc.g, cc.b], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
  const t = new THREE.CylinderGeometry(0.08, 0.12, 1.2, 8); t.translate(0, 0.6, 0); parts.push(col(t, new THREE.Color("#5a4030"), 0));
  [[0, 1.7, 0, 0.75], [0.35, 1.45, 0.2, 0.55], [-0.35, 1.5, -0.15, 0.55], [0.05, 2.1, -0.1, 0.5]].forEach(([x, y, z, r]) => { const s = new THREE.IcosahedronGeometry(r, 2); s.translate(x, y, z); parts.push(col(s, new THREE.Color("#3f8a3c"), 0.12)); });
  return mergeGeometries(parts.map((g) => { g.deleteAttribute("uv"); g.deleteAttribute("normal"); const gg = g.index ? g.toNonIndexed() : g; gg.computeVertexNormals(); return gg; }))!; };
const leafGeo = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.06, 0.08, 0, 0.2); s.quadraticCurveTo(-0.06, 0.08, 0, 0); const g = new THREE.ShapeGeometry(s, 6); g.rotateX(-0.6); return g; };
const buildLab = (dot: THREE.Texture): Lab => {
  const root = new THREE.Group(), r = rand(5555);
  // the bench
  const top = mesh(new RoundedBoxGeometry(12, 0.12, 7.5, 3, 0.03), pbr("#c99a62", 0.45, 0, { clearcoat: 0.5, clearcoatRoughness: 0.25 })); top.position.set(0, -0.06, -0.8); root.add(top);
  const cab = mesh(new THREE.BoxGeometry(12, 1.6, 7), pbr("#3d4a5a", 0.6, 0.1)); cab.position.set(0, -0.92, -0.9); root.add(cab);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(12, 0.025, 0.02), emissiveGlow("#43f0d0", 2.2)); strip.position.set(0, -0.1, 2.96); root.add(strip);
  const room = mesh(new THREE.PlaneGeometry(40, 30), pbr("#2a3646", 0.9)); room.rotation.x = -Math.PI / 2; room.position.y = -1.72; root.add(room);
  // the back wall with a window; the glass; outside: ground, trees, hedges
  const wallS = new THREE.Shape(); wallS.moveTo(-14, -1.8); wallS.lineTo(14, -1.8); wallS.lineTo(14, 9); wallS.lineTo(-14, 9); wallS.lineTo(-14, -1.8);
  const hp = new THREE.Path(); hp.moveTo(WIN.x0, WIN.y0); hp.lineTo(WIN.x0, WIN.y1); hp.lineTo(WIN.x1, WIN.y1); hp.lineTo(WIN.x1, WIN.y0); hp.lineTo(WIN.x0, WIN.y0); wallS.holes.push(hp);
  const wallT = dataTex(256, 256, (d) => { const n = noise3(33); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = n(x * 0.04, y * 0.04, 0.1, 4); const c = [196 + 18 * v, 222 + 14 * v, 214 + 14 * v]; d.set([...c, 255], (y * 256 + x) * 4); } });
  wallT.repeat.set(0.15, 0.15);
  const wall = mesh(new THREE.ExtrudeGeometry(wallS, { depth: 0.25, bevelEnabled: false }), pbr("#ffffff", 0.85, 0, { map: wallT })); wall.position.z = WIN.z - 0.25; root.add(wall);
  const fr = pbr("#f4f6f8", 0.3, 0.2);
  const bar = (w: number, h: number, x: number, y: number) => { const b = mesh(new THREE.BoxGeometry(w, h, 0.14), fr); b.position.set(x, y, WIN.z + 0.02); root.add(b); };
  const cx = (WIN.x0 + WIN.x1) / 2, cy = (WIN.y0 + WIN.y1) / 2, ww = WIN.x1 - WIN.x0, wh = WIN.y1 - WIN.y0;
  bar(ww + 0.16, 0.08, cx, WIN.y0); bar(ww + 0.16, 0.08, cx, WIN.y1); bar(0.08, wh, WIN.x0, cy); bar(0.08, wh, WIN.x1, cy); bar(0.05, wh, cx, cy); bar(ww, 0.05, cx, cy + 0.3);
  const sill = mesh(new RoundedBoxGeometry(ww + 0.4, 0.06, 0.35, 2, 0.02), fr); sill.position.set(cx, WIN.y0 - 0.03, WIN.z + 0.12); root.add(sill);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), pbr("#dff6ff", 0.02, 0, { transparent: true, opacity: 0.06, depthWrite: false })); glass.position.set(cx, cy, WIN.z - 0.1); glass.castShadow = false; root.add(glass);
  const og = new THREE.PlaneGeometry(200, 120, 160, 90); og.rotateX(-Math.PI / 2); { const n = noise3(4242), pa = og.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), far = sstep(-10, 30, -z); pa.setY(i, far * (9 * (n(x * 0.02 + 5, 0.3, z * 0.02 + 5, 4) - 0.35)) + 0.4 * (n(x * 0.15, 1.7, z * 0.15, 3) - 0.5)); } og.computeVertexNormals(); }
  const outG = mesh(og, new THREE.MeshStandardMaterial({ color: "#5f9a48", roughness: 0.95 })); outG.position.set(0, -1.6, -65); outG.castShadow = false; root.add(outG);
  const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); sway(tm, 0.02, "nitiTree");
  const NT = 140, trees = new THREE.InstancedMesh(tree(), tm, NT), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1), tcol = new THREE.Color();
  for (let i = 0; i < NT; i++) { const x = (r() - 0.5) * 70, z = -9 - r() * 40, k = 1.4 + 1.6 * r(); q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); s.set(k, k * (0.85 + 0.4 * r()), k); m4.compose(V(x, -1.6, z), q, s); trees.setMatrixAt(i, m4); trees.setColorAt(i, tcol.setHSL(0, 0, 0.8 + 0.35 * r())); }
  trees.castShadow = false; root.add(trees);
  // potted plants on the bench (instanced leaves, swaying) and lavender spikes
  const lm = new THREE.MeshStandardMaterial({ color: "#4f9e4a", roughness: 0.7, side: THREE.DoubleSide }); sway(lm, 0.9, "nitiLeaf");
  const pots = [V(3.4, 0, -3.2), V(4.3, 0, -2.6), V(-4.6, 0, 0.6)], NL = 90 * pots.length, leaves = new THREE.InstancedMesh(leafGeo(), lm, NL);
  pots.forEach((p, pi) => { const pot = mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.5, 32), pbr(["#d9734a", "#e8e0d2", "#5aa6a0"][pi], 0.55)); pot.position.copy(p).setY(0.25); root.add(pot);
    const soil = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24), pbr("#3a2a20", 0.95)); soil.position.copy(p).setY(0.49); root.add(soil);
    for (let i = 0; i < 90; i++) { const a = r() * TAU, h = 0.5 + r() * 0.55, rr = 0.05 + 0.22 * r(); q.setFromEuler(new THREE.Euler(-0.2 + r() * 0.5, a, (r() - 0.5) * 0.6)); const k = 0.9 + 0.8 * r(); s.set(k, k, k);
      m4.compose(V(p.x + Math.cos(a) * rr * 0.6, h, p.z + Math.sin(a) * rr * 0.6), q, s); leaves.setMatrixAt(pi * 90 + i, m4); leaves.setColorAt(pi * 90 + i, tcol.setHSL(0.28 + 0.06 * r(), 0.5, 0.32 + 0.16 * r())); } });
  root.add(leaves);
  const lav = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.025, 0.16, 4, 8), new THREE.MeshStandardMaterial({ color: "#9b7ad8", roughness: 0.7 }), 24);
  for (let i = 0; i < 24; i++) { const p = pots[0], a = r() * TAU; m4.compose(V(p.x + Math.cos(a) * 0.15, 1.05 + r() * 0.25, p.z + Math.sin(a) * 0.15), q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4)), V(1, 1, 1)); lav.setMatrixAt(i, m4); }
  root.add(lav);
  // the light shaft through the window, and dust motes that shine only inside it
  const beamU = { uK: { value: 1 } };
  const bg = new THREE.BoxGeometry(1, 1, 1, 1, 1, 12); bg.translate(0.5, 0.5, 0.5);
  const beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uK; varying vec3 vL; void main() { float e = smoothstep(0.0, 0.18, vL.x) * smoothstep(1.0, 0.82, vL.x) * smoothstep(0.0, 0.18, vL.y) * smoothstep(1.0, 0.82, vL.y);
      float a = uK * e * (1.0 - smoothstep(0.2, 1.0, vL.z)) * 0.09; gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * a, a); }` }));
  beam.matrixAutoUpdate = false; beam.castShadow = false; beam.frustumCulled = false; root.add(beam);
  const NM = 1400, mp = new Float32Array(NM * 3), ms = new Float32Array(NM);
  for (let i = 0; i < NM; i++) { mp.set([WIN.x0 + r() * 7, r() * 3.4, WIN.z + r() * 7], i * 3); ms[i] = 0.5 + r(); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3)); mg.setAttribute("aS", new THREE.BufferAttribute(ms, 1));
  const moteU = { uT: { value: 0 }, uK: { value: 1 }, uDir: { value: V(0, -1, 0) }, uMap: { value: dot }, uWin: { value: new THREE.Vector4(WIN.x0, WIN.x1, WIN.y0, WIN.y1) } };
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({ uniforms: moteU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aS; uniform float uT; uniform vec3 uDir; uniform vec4 uWin; varying float vK;
      void main() { vec3 p = position + vec3(sin(uT * 0.3 + aS * 9.0) * 0.12, sin(uT * 0.21 + aS * 5.0) * 0.1 - mod(uT * 0.04 * aS, 1.0) * 0.2, cos(uT * 0.25 + aS * 7.0) * 0.12);
        float t = (${WIN.z.toFixed(2)} - p.z) / uDir.z; vec3 w = p + uDir * t; float inside = step(uWin.x, w.x) * step(w.x, uWin.y) * step(uWin.z, w.y) * step(w.y, uWin.w) * step(t, 0.0);
        vK = inside * (0.5 + 0.5 * sin(uT * 2.0 + aS * 30.0)); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = aS * 26.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uK; varying float vK; void main() { float a = texture2D(uMap, gl_PointCoord).a * vK * uK; gl_FragColor = vec4(vec3(1.0, 0.9, 0.7) * a * 1.6, a); }` }));
  motes.frustumCulled = false; root.add(motes);
  return { root, beam, beamU, motes, moteU, front: wall, leds: [] as THREE.Mesh[], set: (f, sun, beamK) => {
    const d = sun.clone().negate().normalize(), L = 9;
    const m = new THREE.Matrix4().makeBasis(V(WIN.x1 - WIN.x0, 0, 0), V(0, WIN.y1 - WIN.y0, 0), d.clone().multiplyScalar(L)); m.setPosition(WIN.x0, WIN.y0, WIN.z); beam.matrix.copy(m);
    beamU.uK.value = beamK; moteU.uT.value = f / 30; moteU.uDir.value.copy(d); moteU.uK.value = beamK; } };
};


// ---------------------------------------------------------------- the WIRE: one specimen, its shape from curvature
// The wire is a planar curve (the xy plane of the jaw that holds it, hanging down from the origin) described by its
// curvature along its length. The trained shape (a loop with a tail) and the temporary shape (an open zigzag) are two
// curvature profiles; every shape in between blends the curvature, so the wire keeps its length while it bends.
export const WIRE = { L: 1.2, R: 0.016, N: 180 };
const gauss = (x: number, c: number, w: number) => Math.exp(-((x - c) * (x - c)) / (2 * w * w));
const kLoop = (u: number) => (u > 0.28 && u < 0.9 ? (1.86 * Math.PI) / (0.62 * WIRE.L) : 0) * sstep(0.27, 0.31, u) * (1 - sstep(0.87, 0.9, u));
const ZIG = [[0.24, 1.1], [0.38, -2.2], [0.53, 2.2], [0.68, -2.2], [0.83, 1.35]];
const kZig = (u: number) => ZIG.reduce((s, [c, a]) => s + (a * gauss(u, c, 0.018)) / (0.018 * Math.sqrt(TAU) * WIRE.L), 0);
/** the wire's points (jaw-local) for a blend t: 0 = the trained loop, 1 = the zigzag */
export const wirePts = (t: number, n = WIRE.N) => {
  const pts: THREE.Vector3[] = [], ds = WIRE.L / n; let th = -Math.PI / 2, x = 0, y = 0;
  for (let i = 0; i <= n; i++) { pts.push(V(x, y, 0)); const u = (i + 0.5) / n, k = (1 - t) * kLoop(u) + t * kZig(u); th += k * ds; x += Math.cos(th) * ds; y += Math.sin(th) * ds; }
  return pts;
};
const stripes = () => dataTex(64, 4, (d) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 64; x++) d.set(x % 32 < 18 ? [255, 255, 255, 255] : [0, 0, 0, 255], (y * 64 + x) * 4); }, { nearest: true });
export type Wire = { mesh: THREE.Mesh; tip: THREE.Mesh; ghost: THREE.Mesh; ghostMat: THREE.MeshBasicMaterial; root: THREE.Group; set: (t: number, o?: { ghost?: number }) => void; tipAt: (t: number) => THREE.Vector3 };
const metal = () => pbr("#c9ccd0", 0.26, 1, { clearcoat: 0.3, clearcoatRoughness: 0.4 });
const buildWire = (): Wire => {
  const root = new THREE.Group(), mat = metal();
  const mesh0 = mesh(new THREE.BufferGeometry(), mat), tip = mesh(new THREE.SphereGeometry(WIRE.R, 16, 12), mat); root.add(mesh0, tip);
  const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color("#5ff2ff").multiplyScalar(1.6), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, alphaMap: stripes(), blending: THREE.AdditiveBlending });
  gm.alphaMap!.repeat.set(26, 1);
  const ghost = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts(0, 90)), 160, WIRE.R * 0.7, 8, false), gm); ghost.renderOrder = 5; ghost.castShadow = false; root.add(ghost);
  let last = -1;
  return { root, mesh: mesh0, tip, ghost, ghostMat: gm, tipAt: (t) => { const p = wirePts(t); return p[p.length - 1]; },
    set: (t, o = {}) => { if (t !== last) { const p = wirePts(t); mesh0.geometry.dispose(); mesh0.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 200, WIRE.R, 12, false); tip.position.copy(p[p.length - 1]); last = t; }
      gm.opacity = 0.55 * (o.ghost ?? 0); ghost.visible = (o.ghost ?? 0) > 0.01; } };
};
/** static extra specimens: a straight wire and a coil */
const staticWire = (kind: "straight" | "coil") => {
  const pts: THREE.Vector3[] = [];
  if (kind === "straight") for (let i = 0; i <= 20; i++) pts.push(V(0, -0.7 * (i / 20), 0));
  else { pts.push(V(0, 0, 0), V(0, -0.12, 0)); for (let i = 0; i <= 160; i++) { const a = (i / 160) * TAU * 6; pts.push(V(0.07 * Math.sin(a), -0.14 - 0.5 * (i / 160), 0.07 * (Math.cos(a) - 1))); } }
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), kind === "coil" ? 400 : 40, WIRE.R, 12, false), metal());
};

// ---------------------------------------------------------------- the CLAMP STAND (the lab holder) and the GRIPPER
export type Stand = { root: THREE.Group; arm: THREE.Group; jaw: THREE.Group; set: (armY: number) => void };
export const ROD_X = -0.62;
const buildStand = (rodH = 2.0, rodX = ROD_X, rodZ = 0, baseW = 0.62): Stand => {
  const root = new THREE.Group(), al = pbr("#d4dae0", 0.3, 0.85), dark = pbr("#24384a", 0.45, 0.3), teal = pbr("#2ab3a2", 0.35, 0.1, { clearcoat: 0.7 });
  const base = mesh(new RoundedBoxGeometry(baseW, 0.05, 0.42, 3, 0.02), dark); base.position.set(rodX - (rodZ === 0 ? 0.1 : 0), 0.025, rodZ - (rodZ === 0 ? 0 : 0.05)); root.add(base);
  const rod = mesh(new THREE.CylinderGeometry(0.022, 0.022, rodH, 20), al); rod.position.set(rodX, rodH / 2 + 0.05, rodZ); root.add(rod);
  const arm = new THREE.Group(); root.add(arm);
  const boss = mesh(new RoundedBoxGeometry(0.09, 0.09, 0.09, 2, 0.015), teal); boss.position.set(rodX, 0, rodZ); arm.add(boss);
  const knob = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 16), dark); knob.rotation.z = Math.PI / 2; knob.position.set(rodX - 0.07, 0, rodZ); arm.add(knob);
  const bar = mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 16), al); between(bar, V(rodX, 0, rodZ), V(0, 0, 0)); arm.add(bar);
  const jaw = new THREE.Group(); arm.add(jaw);
  const jb = mesh(new RoundedBoxGeometry(0.07, 0.07, 0.07, 2, 0.012), teal); jb.position.set(0, 0.012, 0); jaw.add(jb);
  return { root, arm, jaw, set: (y) => { arm.position.y = y; } };
};
export type Gripper = { root: THREE.Group; set: (open: number) => void };
const buildGripper = (): Gripper => {
  const root = new THREE.Group(), al = pbr("#d4dae0", 0.3, 0.85), teal = pbr("#2ab3a2", 0.35, 0.1, { clearcoat: 0.7 }), dark = pbr("#24384a", 0.45, 0.3);
  const body = mesh(new THREE.CapsuleGeometry(0.035, 0.12, 6, 16), teal); body.rotation.z = Math.PI / 2; body.position.set(0.16, 0, 0); root.add(body);
  const rod = mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.5, 12), al); rod.rotation.z = Math.PI / 2; rod.position.set(1.45, 0, 0); root.add(rod);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), emissiveGlow("#43f0d0", 3)); led.position.set(0.16, 0.035, 0.02); root.add(led);
  const prongs = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(0.1, 0, s * 0.012); root.add(g);
    const p = mesh(new RoundedBoxGeometry(0.1, 0.012, 0.01, 2, 0.004), dark); p.position.set(-0.05, 0, 0); g.add(p); return { g, s }; });
  return { root, set: (o) => prongs.forEach(({ g, s }) => (g.rotation.y = -s * 0.35 * o)) };
};

// ---------------------------------------------------------------- the BEAKER of warm water on a hot plate
export const BEAKER = { R: 0.36, H: 0.95, WATER: 0.82, PLATE: 0.12, X: 0.08 };
export type BeakerU = { uT: { value: number }; uSunW: { value: THREE.Vector3 }; uWarm: { value: number } };
export type Beaker = { root: THREE.Group; u: BeakerU; ring: THREE.Mesh; column: THREE.Mesh; set: (o: { warm?: number; thermo?: number }) => void; waterTop: number };
const beakerU: BeakerU = { uT: { value: 0 }, uSunW: { value: V(0, 1, 0) }, uWarm: { value: 0 } };
/** the water surface: displaced by summed value noise and travelling waves (vertex), lit with fresnel sky, a tint that
 *  warms, and a sharp sun glint */
const surfaceMat = () => new THREE.ShaderMaterial({ uniforms: beakerU, transparent: true, depthWrite: false, fog: false,
  vertexShader: `uniform float uT; varying vec3 vW; varying vec3 vN;
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float H(vec2 p) { return 0.006 * (vn(p * 9.0 + vec2(uT * 0.6, uT * 0.4)) - 0.5) + 0.004 * (vn(p * 23.0 - vec2(uT * 0.9, -uT * 0.7)) - 0.5) + 0.003 * sin(length(p) * 40.0 - uT * 3.0); }
    void main() { vec3 p = position; vec2 q = p.xy; float e = 0.004; float z = H(q); float hx = H(q + vec2(e, 0.0)) - z, hy = H(q + vec2(0.0, e)) - z;
      p.z += z; vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize((modelMatrix * vec4(-hx / e, -hy / e, 1.0, 0.0)).xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 uSunW; uniform float uWarm; varying vec3 vW; varying vec3 vN;
    void main() { vec3 n = normalize(vN); vec3 vv = normalize(cameraPosition - vW); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(n, vv), 0.0), 5.0);
      vec3 rd = reflect(-vv, n); vec3 sky = mix(vec3(0.95, 0.85, 0.7), vec3(0.6, 0.8, 0.95), clamp(rd.y, 0.0, 1.0));
      vec3 body = mix(vec3(0.55, 0.85, 0.88), vec3(0.95, 0.75, 0.5), uWarm * 0.55);
      float sp = pow(max(dot(rd, normalize(uSunW)), 0.0), 300.0) * 18.0 + pow(max(dot(rd, normalize(uSunW)), 0.0), 30.0) * 0.4;
      vec3 c = mix(body * 0.8, sky, fr) + sp * vec3(1.0, 0.9, 0.7); gl_FragColor = vec4(c, 0.55 + 0.4 * fr); }` });
const buildBeaker = (): Beaker => {
  const root = new THREE.Group(), { R, H, WATER, PLATE } = BEAKER;
  const white = pbr("#f2f4f5", 0.35, 0, { clearcoat: 0.6 }), dark = pbr("#1e2a36", 0.35, 0.2, { clearcoat: 0.8 });
  const plate = mesh(new RoundedBoxGeometry(0.95, PLATE, 0.95, 3, 0.03), white); plate.position.y = PLATE / 2; root.add(plate);
  const cer = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.008, 64), dark); cer.position.y = PLATE + 0.004; root.add(cer);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.01, 8, 96), new THREE.MeshBasicMaterial({ color: "#ffa040", toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = PLATE + 0.01; root.add(ring);
  const knob = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 24), dark); knob.rotation.x = Math.PI / 2; knob.position.set(0.3, PLATE / 2, 0.485); root.add(knob);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffa040", toneMapped: false })); led.position.set(-0.32, PLATE / 2, 0.48); root.add(led);
  const glassM = pbr("#eafcff", 0.03, 0, { transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });
  const g0 = PLATE + 0.01;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true), glassM); wall.position.y = g0 + H / 2; wall.renderOrder = 6; wall.castShadow = false; root.add(wall);
  const bottom = mesh(new THREE.CylinderGeometry(R, R, 0.02, 64), pbr("#eafcff", 0.05, 0, { transparent: true, opacity: 0.35, clearcoat: 1 })); bottom.position.y = g0 + 0.01; root.add(bottom);
  const lip = mesh(new THREE.TorusGeometry(R, 0.012, 10, 96), pbr("#f4ffff", 0.05, 0, { transparent: true, opacity: 0.5, clearcoat: 1 })); lip.rotation.x = Math.PI / 2; lip.position.y = g0 + H; root.add(lip);
  for (let i = 1; i <= 6; i++) { const t = mesh(new THREE.BoxGeometry(i % 2 ? 0.07 : 0.04, 0.006, 0.004), pbr("#ffffff", 0.3, 0, { transparent: true, opacity: 0.7 })); const a = -Math.PI / 2 - 0.5;
    t.position.set(Math.cos(a) * (R + 0.002) + (i % 2 ? 0.0 : -0.015), g0 + 0.1 + i * 0.12, -Math.sin(a) * (R + 0.002)); t.rotation.y = a + Math.PI / 2; t.castShadow = false; root.add(t); }
  const waterTop = g0 + 0.02 + WATER;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.006, R - 0.006, WATER, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: "#9fe6ea", roughness: 0.1, transmission: 0, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.FrontSide }));
  body.position.y = g0 + 0.02 + WATER / 2; body.renderOrder = 4; body.castShadow = false; root.add(body);
  const surf = new THREE.Mesh(new THREE.RingGeometry(0.001, R - 0.006, 96, 24), surfaceMat()); surf.rotation.x = -Math.PI / 2; surf.position.y = waterTop; surf.renderOrder = 5; root.add(surf);
  // the thermometer (an amber column rises as the water warms)
  const th = new THREE.Group(); th.position.set(R - 0.12, g0 + 0.08, -0.2); th.rotation.z = 0.12; root.add(th);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 20), pbr("#f4ffff", 0.05, 0, { transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false })); tube.position.y = 0.52; tube.renderOrder = 3; th.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff9a3a").multiplyScalar(1.3), toneMapped: false })); th.add(bulb);
  const cg = new THREE.CylinderGeometry(0.009, 0.009, 1, 12); cg.translate(0, 0.5, 0);
  const column = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff9a3a").multiplyScalar(1.3), toneMapped: false })); th.add(column);
  return { root, u: beakerU, ring, column, waterTop, set: (o) => { const w = o.warm ?? 0;
    (ring.material as THREE.MeshBasicMaterial).color.set("#ffa040").multiplyScalar(0.15 + 2.6 * w); (led.material as THREE.MeshBasicMaterial).color.set("#ffa040").multiplyScalar(0.2 + 2.5 * w);
    column.scale.y = 0.12 + 0.75 * (o.thermo ?? w); beakerU.uWarm.value = w; } };
};

// ---------------------------------------------------------------- the PLATFORM (white and teal) on the bench
export const PLAT = { W: 2.6, D: 1.5, H: 0.08 };
const buildPlatform = () => {
  const root = new THREE.Group();
  const slab = mesh(new RoundedBoxGeometry(PLAT.W, PLAT.H, PLAT.D, 4, 0.035), pbr("#f5f7f8", 0.32, 0, { clearcoat: 0.7, clearcoatRoughness: 0.2 })); slab.position.y = PLAT.H / 2; root.add(slab);
  const band = mesh(new RoundedBoxGeometry(PLAT.W + 0.02, 0.03, PLAT.D + 0.02, 3, 0.012), pbr("#1fa596", 0.4, 0.1, { clearcoat: 0.6 })); band.position.y = 0.02; root.add(band);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(PLAT.W - 0.1, 0.008, 0.01), emissiveGlow("#43f0d0", 2.6)); strip.position.set(0, PLAT.H * 0.55, PLAT.D / 2 + 0.012); root.add(strip);
  return root;
};

// ---------------------------------------------------------------- the ACTUATOR (a conceptual engineering model)
export const ACT = { POST: V(-0.62, 0.42, 0), PIV: V(0.42, 0.3, 0), SHORT: 0.12, LONG: 0.55, SPOST: V(0.98, 0.42, 0), DL: 0.042 };
export type Actuator = { root: THREE.Group; lever: THREE.Group; wire: THREE.Mesh; spring: THREE.Mesh; led: THREE.Mesh; set: (o: { k?: number; warm?: number }) => void; attach: (k: number) => THREE.Vector3; tip: (k: number) => THREE.Vector3 };
const buildActuator = (): Actuator => {
  const root = new THREE.Group(), white = pbr("#f2f4f5", 0.35, 0, { clearcoat: 0.6 }), teal = pbr("#2ab3a2", 0.35, 0.1, { clearcoat: 0.7 }), al = pbr("#d4dae0", 0.3, 0.85), dark = pbr("#24384a", 0.45, 0.3);
  const base = mesh(new RoundedBoxGeometry(2.0, 0.06, 0.5, 3, 0.02), white); base.position.set(0.18, 0.03, 0); root.add(base);
  const post = (x: number, h: number) => { const p = mesh(new RoundedBoxGeometry(0.08, h, 0.12, 2, 0.015), teal); p.position.set(x, h / 2 + 0.06, 0); root.add(p); };
  post(ACT.POST.x, ACT.POST.y - 0.06 + 0.04); post(ACT.SPOST.x, ACT.SPOST.y - 0.06 + 0.04); post(ACT.PIV.x, ACT.PIV.y - 0.06);
  const pin = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 16), al); pin.rotation.x = Math.PI / 2; pin.position.copy(ACT.PIV); root.add(pin);
  const lever = new THREE.Group(); lever.position.copy(ACT.PIV); root.add(lever);
  const lb = mesh(new RoundedBoxGeometry(0.045, ACT.LONG + 0.06, 0.03, 2, 0.012), al); lb.position.set(0, (ACT.LONG - 0.06) / 2, 0.06); lever.add(lb);
  const tipK = mesh(new THREE.SphereGeometry(0.04, 20, 14), teal); tipK.position.set(0, ACT.LONG, 0.06); lever.add(tipK);
  const eye = mesh(new THREE.TorusGeometry(0.018, 0.006, 8, 20), al); eye.position.set(0, ACT.SHORT, 0); lever.add(eye);
  // a scale arc behind the lever tip
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * 0.5 - 0.05, t = mesh(new THREE.BoxGeometry(0.008, i % 4 ? 0.03 : 0.05, 0.006), dark); t.position.set(ACT.PIV.x - Math.sin(a) * (ACT.LONG + 0.08), ACT.PIV.y + Math.cos(a) * (ACT.LONG + 0.08), -0.04); t.rotation.z = a; root.add(t); }
  const wire = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 12), metal()); root.add(wire);
  const sp: THREE.Vector3[] = []; for (let i = 0; i <= 400; i++) { const u = i / 400, a = u * TAU * 11; sp.push(V(u, 0.032 * Math.sin(a) * sstep(0, 0.05, u) * (1 - sstep(0.95, 1, u)), 0.032 * Math.cos(a) * sstep(0, 0.05, u) * (1 - sstep(0.95, 1, u)))); }
  const spring = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp), 800, 0.006, 8, false), pbr("#b8a070", 0.3, 0.9)); root.add(spring);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), new THREE.MeshBasicMaterial({ color: "#ffa040", toneMapped: false })); led.position.set(-0.5, 0.075, 0.2); root.add(led);
  const ang = (k: number) => Math.asin(Math.min(0.95, (ACT.DL * k) / ACT.SHORT));
  const attach = (k: number) => { const a = ang(k); return V(ACT.PIV.x - Math.sin(a) * ACT.SHORT, ACT.PIV.y + Math.cos(a) * ACT.SHORT, 0); };
  const tip = (k: number) => { const a = ang(k); return V(ACT.PIV.x - Math.sin(a) * ACT.LONG, ACT.PIV.y + Math.cos(a) * ACT.LONG, 0.06); };
  return { root, lever, wire, spring, led, attach, tip, set: (o) => { const k = o.k ?? 0, a = ang(k), at = attach(k);
    lever.rotation.z = a; between(wire, V(ACT.POST.x + 0.04, ACT.POST.y, 0), at);
    const d = ACT.SPOST.clone().add(V(-0.04, 0, 0)).sub(at); spring.position.copy(at); spring.rotation.set(0, 0, Math.atan2(d.y, d.x)); spring.scale.set(d.length(), 1, 1);
    (led.material as THREE.MeshBasicMaterial).color.set("#ffa040").multiplyScalar(0.15 + 2.6 * (o.warm ?? 0)); } };
};

// ---------------------------------------------------------------- the LATTICE (a simplified schematic model)
export type Atom = { p: THREE.Vector3; c: THREE.Color; r: number };
export type Bond = { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Color; r: number };
export type Lattice = { root: THREE.Group; atoms: THREE.InstancedMesh; bonds: THREE.InstancedMesh; surf: THREE.Mesh; surfMat: THREE.MeshPhysicalMaterial; set: (a: Atom[], b: Bond[]) => void };
const MAXA = 420, MAXB = 1400;
const buildLattice = (): Lattice => {
  const root = new THREE.Group();
  const atoms = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 18), pbr("#ffffff", 0.22, 0.65, { clearcoat: 0.8, clearcoatRoughness: 0.15 }), MAXA); atoms.castShadow = true; atoms.receiveShadow = true;
  const bonds = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true, opacity: 0.85 }), MAXB); bonds.castShadow = false;
  atoms.setColorAt(0, new THREE.Color()); bonds.setColorAt(0, new THREE.Color());
  root.add(atoms, bonds);
  // a brushed metal surface (the camera zooms through it into the model)
  const bt = dataTex(512, 64, (d) => { const n = noise3(515); for (let y = 0; y < 64; y++) for (let x = 0; x < 512; x++) { const v = 190 + 40 * (n(x * 0.004, y * 0.6, 0.2, 3) - 0.5); d.set([v, v + 3, v + 6, 255], (y * 512 + x) * 4); } });
  const surfMat = pbr("#ffffff", 0.3, 1, { map: bt, transparent: true, opacity: 1 });
  const surf = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 8, 96, 1, true), surfMat); surf.rotation.z = Math.PI / 2; root.add(surf);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1);
  return { root, atoms, bonds, surf, surfMat, set: (A, B) => {
    atoms.count = Math.min(MAXA, A.length); for (let i = 0; i < atoms.count; i++) { const a = A[i]; m4.compose(a.p, q.identity(), s.setScalar(a.r)); atoms.setMatrixAt(i, m4); atoms.setColorAt(i, a.c); }
    bonds.count = Math.min(MAXB, B.length); for (let i = 0; i < bonds.count; i++) { const b = B[i], d = b.b.clone().sub(b.a), L = Math.max(1e-5, d.length()); q.setFromUnitVectors(UP, d.multiplyScalar(1 / L));
      m4.compose(b.a.clone().add(b.b).multiplyScalar(0.5), q, s.set(b.r, L, b.r)); bonds.setMatrixAt(i, m4); bonds.setColorAt(i, b.c); }
    atoms.instanceMatrix.needsUpdate = true; if (atoms.instanceColor) atoms.instanceColor.needsUpdate = true; bonds.instanceMatrix.needsUpdate = true; if (bonds.instanceColor) bonds.instanceColor.needsUpdate = true;
    atoms.visible = atoms.count > 0; bonds.visible = bonds.count > 0; } };
};

// ---------------------------------------------------------------- the STUDIO (the schematic diagrams)
export type Studio = { root: THREE.Group; ped: THREE.Group };
const buildStudio = (): Studio => {
  const root = new THREE.Group();
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 8, 64, 1, true, Math.PI * 0.6, Math.PI * 0.8), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false,
    vertexShader: `varying float vY; void main() { vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying float vY; void main() { float t = clamp((vY + 4.0) / 8.0, 0.0, 1.0); gl_FragColor = vec4(mix(vec3(0.03, 0.11, 0.12), vec3(0.01, 0.03, 0.07), t), 1.0); }` }));
  cyc.position.y = 3.9; root.add(cyc);
  const fl = mesh(new THREE.CircleGeometry(9, 96), pbr("#0d2a30", 0.35, 0.2, { clearcoat: 0.8, clearcoatRoughness: 0.2 })); fl.rotation.x = -Math.PI / 2; root.add(fl);
  const grid = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.63, 96), emissiveGlow("#43f0d0", 1.4)); grid.rotation.x = -Math.PI / 2; grid.position.y = 0.004; root.add(grid);
  // the dark teal display stand
  const ped = new THREE.Group(); root.add(ped);
  const pc = mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.6, 64), pbr("#0f4a4c", 0.3, 0.2, { clearcoat: 0.8, clearcoatRoughness: 0.2 })); pc.position.y = 0.3; ped.add(pc);
  const pr = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.01, 8, 96), emissiveGlow("#43f0d0", 2.4)); pr.rotation.x = Math.PI / 2; pr.position.y = 0.6; ped.add(pr);
  return { root, ped };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; top: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; warm: THREE.PointLight;
  mike: Mike; sky: { root: THREE.Mesh; u: SkyU }; lab: Lab; platform: THREE.Group; stands: Stand[]; wire: Wire; extras: THREE.Mesh[]; gripper: Gripper; beaker: Beaker; actuator: Actuator; lattice: Lattice; studio: Studio; sway: typeof swayU };
export const LAB0 = V(0, 0, 0), STUDIO0 = V(0, 0, -300);
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#cfe2ee"), 40, 160); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10, x = g.attributes.position.getX(i) / 10; c.set(y > 0.5 ? "#cfe8ff" : y > 0 ? (x < -0.3 ? "#ffe2b0" : "#a8c8d8") : "#56704a"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    // a softbox strip so the metal has something bright to reflect
    const sb = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(3), side: THREE.DoubleSide })); sb.position.set(2, 6, 5); sb.lookAt(0, 0, 0); s.add(sb);
    const sb2 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#bff8ee").multiplyScalar(1.6), side: THREE.DoubleSide })); sb2.position.set(-7, 2, 2); sb2.lookAt(0, 0, 0); s.add(sb2);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight("#ffe7c0", 3.0); scene.add(key, key.target);
  softShadows(key, { size: 4, mapSize: 4096, far: 60 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.006;
  const rim = new THREE.DirectionalLight("#7ff2e0", 1.2); scene.add(rim, rim.target);
  const fill = new THREE.HemisphereLight("#cfe4ff", "#8a7a60", 0.9); scene.add(fill);
  const front = new THREE.DirectionalLight("#fff2e0", 0.5); scene.add(front, front.target);
  const top = new THREE.DirectionalLight("#ffffff", 0.8); scene.add(top, top.target);
  const warm = new THREE.PointLight("#ffb46a", 0, 3, 1.5); scene.add(warm);
  const dot = dotTexture();
  const sky = buildSky(); scene.add(sky.root);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const lab = buildLab(dot), platform = buildPlatform(), stands = [buildStand(), buildStand(1.3, 0, -0.32, 0.4), buildStand(1.3, 0, -0.32, 0.4)], wire = buildWire(), gripper = buildGripper(), beaker = buildBeaker(), actuator = buildActuator(), lattice = buildLattice(), studio = buildStudio();
  lab.root.position.copy(LAB0); studio.root.position.copy(STUDIO0);
  stands[0].jaw.add(wire.root);
  const extras = [staticWire("straight"), staticWire("coil")]; stands[1].jaw.add(extras[0]); stands[2].jaw.add(extras[1]);
  scene.add(lab.root, platform, studio.root, ...stands.map((s) => s.root), gripper.root, beaker.root, actuator.root, lattice.root);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rim, front, top, fill, fog, warm, mike, sky, lab, platform, stands, wire, extras, gripper, beaker, actuator, lattice, studio, sway: swayU };
};
export type Name = "mike" | "sky" | "lab" | "platform" | "stand0" | "stand1" | "stand2" | "gripper" | "beaker" | "actuator" | "lattice" | "studio";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, sky: w.sky.root, lab: w.lab.root, platform: w.platform, stand0: w.stands[0].root, stand1: w.stands[1].root, stand2: w.stands[2].root,
    gripper: w.gripper.root, beaker: w.beaker.root, actuator: w.actuator.root, lattice: w.lattice.root, studio: w.studio.root };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
