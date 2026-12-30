// THE SPIDER BALLOONING WORLD. Everything "Spiders Can Fly Using Electricity?!" shows, built once (memo) and posed from
// the frame alone by spid.ts. The lab scenes are simplified artistic reconstructions, not footage of the 2018 study.
//
//   Spider     a small ballooning spider (a linyphiid-like money spider): cephalothorax and abdomen, eight legs of two
//              bones (a two-bone IK each), pedipalps, chelicerae, eight eyes, spinnerets; glossy PBR shell, amber legs.
//              It stands, tiptoes (legs straightened, abdomen raised toward the sky) or hangs airborne under its silk.
//   Silk       fine strands as screen-space ribbons of fixed pixel width (never rope), fanned from the spinnerets,
//              stirred by noise, bent downwind outdoors; HDR-bright where the sunrise catches them (bloom).
//   Blade      a hero grass blade (procedural strip, vertex-coloured, sheen) with dew beads (transmission).
//   Leg        a macro leg segment: noise-displaced glossy cuticle, instanced setae, four trichobothria in sockets that
//              deflect (the hairs the study found respond to weak electric fields).
//   Chamber    a conceptual clear test chamber with a raised platform, two plain plates and a closed console outside.
//   Arrows     instanced emissive schematic arrows for the electric field (cyan), the force on the silk (gold) and the
//              breeze (white).
//   Garden     the sunrise meadow: noise-displaced ground and far rolling hills, instanced grass, clover and daisies
//              (swaying), trees, a pond (a water shader: waves, ripples, fresnel sky, sun glint), lily pads, the wooden
//              observation deck, and drifting pollen (a particle system).
//   Lab        a bench, a back wall with a window (sky, instanced trees outside), potted plants (instanced, swaying),
//              a volumetric light shaft through the window and dust motes (a particle system).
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
  const root = new THREE.Group(), r = rand(5656);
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
  const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); sway(tm, 0.02, "spidTree");
  const NT = 140, trees = new THREE.InstancedMesh(tree(), tm, NT), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1), tcol = new THREE.Color();
  for (let i = 0; i < NT; i++) { const x = (r() - 0.5) * 70, z = -9 - r() * 40, k = 1.4 + 1.6 * r(); q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); s.set(k, k * (0.85 + 0.4 * r()), k); m4.compose(V(x, -1.6, z), q, s); trees.setMatrixAt(i, m4); trees.setColorAt(i, tcol.setHSL(0, 0, 0.8 + 0.35 * r())); }
  trees.castShadow = false; root.add(trees);
  // potted plants on the bench (instanced leaves, swaying) and lavender spikes
  const lm = new THREE.MeshStandardMaterial({ color: "#4f9e4a", roughness: 0.7, side: THREE.DoubleSide }); sway(lm, 0.9, "spidLeaf");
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


// ---------------------------------------------------------------- WATER: a droplet shader and a pond shader
export type WaterU = { uT: { value: number }; uSunV: { value: THREE.Vector3 }; uSunW: { value: THREE.Vector3 }; uK: { value: number } };
const waterU: WaterU = { uT: { value: 0 }, uSunV: { value: V(0, 1, 0) }, uSunW: { value: V(0, 1, 0) }, uK: { value: 1 } };
/** sugar solution: a wobbling drop (vertex noise), fresnel rim, a fake refraction tint and a sharp sun glint */
const dropMat = () => new THREE.ShaderMaterial({ uniforms: waterU, transparent: true, depthWrite: false, fog: false,
  vertexShader: `uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main() { vec3 p = position; float w = sin(p.x * 40.0 + uT * 3.0) * sin(p.z * 37.0 - uT * 2.3) * 0.06; p += normal * w * length(position);
      vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uSunV; uniform float uK; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main() { vec3 n = normalize(vN + 0.08 * vec3(sin(vP.x * 90.0 + uT * 4.0), 0.0, cos(vP.z * 80.0 - uT * 3.0))); float fr = pow(1.0 - max(dot(n, vV), 0.0), 3.0);
      vec3 base = vec3(1.0, 0.78, 0.25) * 0.55, sky = vec3(0.85, 0.95, 1.0);
      float sp = pow(max(dot(reflect(-normalize(uSunV), n), vV), 0.0), 220.0) * 14.0 + pow(max(dot(reflect(-normalize(uSunV), n), vV), 0.0), 20.0) * 0.6;
      vec3 c = mix(base, sky * 1.2, fr) + sp; gl_FragColor = vec4(c * uK, clamp(0.45 + fr * 0.5 + sp, 0.0, 1.0) * uK); }` });
/** the pond: summed travelling waves and two ripple rings for the normal, a fresnel blend of deep teal and the sky,
 *  a moving sun glint, a soft shore fade */
const pondMat = () => new THREE.ShaderMaterial({ uniforms: waterU, transparent: true, depthWrite: true, fog: false,
  vertexShader: `uniform float uT; varying vec3 vW; varying vec2 vL;
    void main() { vec3 p = position; float r = length(p.xz); p.y += 0.008 * sin(p.x * 6.0 + uT * 1.4) * sin(p.z * 5.0 - uT * 1.1) * smoothstep(1.0, 0.6, r / 2.2);
      vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vL = position.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uT; uniform vec3 uSunW; varying vec3 vW; varying vec2 vL;
    vec2 wav(vec2 p, vec2 d, float k, float s, float a) { float ph = dot(p, d) * k + uT * s; return d * cos(ph) * a * k; }
    void main() { vec2 p = vL; vec2 g = wav(p, normalize(vec2(1.0, 0.3)), 9.0, 1.6, 0.010) + wav(p, normalize(vec2(-0.4, 1.0)), 13.0, 2.1, 0.007) + wav(p, normalize(vec2(0.7, -0.8)), 23.0, 2.9, 0.004);
      for (int i = 0; i < 2; i++) { vec2 c = i == 0 ? vec2(0.6, 0.4) : vec2(-0.7, -0.5); float d = length(p - c); float ph = d * 26.0 - uT * (3.0 + float(i)); g += normalize(p - c + 1e-4) * cos(ph) * 0.02 * exp(-d * 2.2); }
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); vec3 vv = normalize(cameraPosition - vW);
      float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, vv), 0.0), 5.0);
      vec3 rd = reflect(-vv, n); float ry = max(rd.y, 0.0);
      vec3 sky = mix(vec3(1.0, 0.8, 0.55), vec3(0.3, 0.5, 0.85), pow(ry, 0.6));
      vec3 deep = vec3(0.03, 0.16, 0.16), shallow = vec3(0.12, 0.34, 0.26); float r = length(p) / 2.2;
      vec3 c = mix(deep, shallow, smoothstep(0.55, 1.0, r));
      vec3 sunW = normalize(uSunW); float sp = pow(max(dot(rd, sunW), 0.0), 400.0) * 30.0 + pow(max(dot(rd, sunW), 0.0), 40.0) * 0.8;
      c = mix(c, sky, fr) + sp * vec3(1.0, 0.85, 0.6);
      gl_FragColor = vec4(c, smoothstep(1.0, 0.94, r)); }` });


// ---------------------------------------------------------------- the GARDEN
const GN = noise3(808), GM = noise3(809);
export const POND = { c: V(-2.2, 0, 1.6), r: 2.2, y: -0.12 };
export const gardenH = (x: number, z: number) => { const n = GN(x * 0.12 + 3, 1.1, z * 0.12 + 3, 4), m = GM(x * 0.6, 2.4, z * 0.6, 3); let h = 1.2 * (n - 0.5) + 0.12 * (m - 0.5) + 0.02 * Math.max(0, -z - 4);
  const pd = Math.hypot(x - POND.c.x, z - POND.c.z) / POND.r; h = h * sstep(0.85, 1.4, pd) + (1 - sstep(0.85, 1.4, pd)) * (-0.32 + 0.2 * pd * pd);
  return h; };
export type Flower = { root: THREE.Group; head: THREE.Group; top: THREE.Vector3 };
const buildFlower = (petal: string, h: number, seed: number): Flower => {
  const root = new THREE.Group(), r = rand(seed);
  const stemC = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.03, h * 0.35, 0.01), V(-0.02, h * 0.7, 0.0), V(0, h, 0)]);
  root.add(mesh(new THREE.TubeGeometry(stemC, 24, 0.012, 8), pbr("#3f8a3a", 0.6)));
  for (const [y, a] of [[0.3, 0.6], [0.55, 2.7]]) { const lf = mesh(leafGeo(), pbr("#4c9a44", 0.6, 0, { side: THREE.DoubleSide })); lf.scale.setScalar(1.5); lf.position.set(0, h * y, 0); lf.rotation.y = a; root.add(lf); }
  const head = new THREE.Group(); head.position.set(0, h, 0); head.rotation.set(-0.35, 0, 0); root.add(head);
  const pm = pbr(petal, 0.5, 0, { side: THREE.DoubleSide, sheen: 0.8, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.5 });
  for (let i = 0; i < 8; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.07, 0.05, 0.08, 0.2, 0.025, 0.24); s.lineTo(0, 0.225); s.lineTo(-0.025, 0.24); s.bezierCurveTo(-0.08, 0.2, -0.07, 0.05, 0, 0);
    const g = new THREE.ShapeGeometry(s, 8); const p = g.attributes.position as THREE.BufferAttribute; for (let k = 0; k < p.count; k++) { const yy = p.getY(k); p.setZ(k, 0.25 * yy * yy - 0.02 * Math.cos(p.getX(k) * 30)); } g.computeVertexNormals(); g.rotateX(-Math.PI / 2 + 0.25);
    const m = mesh(g, pm); m.rotation.y = (i / 8) * TAU + r() * 0.1; m.position.y = 0.004; head.add(m); }
  const discG = new THREE.SphereGeometry(0.06, 24, 12, 0, TAU, 0, Math.PI / 2); const dp = discG.attributes.position as THREE.BufferAttribute; const dn = noise3(seed);
  for (let i = 0; i < dp.count; i++) { const v = V(dp.getX(i), dp.getY(i), dp.getZ(i)); v.multiplyScalar(1 + 0.12 * (dn(v.x * 90, v.y * 90, v.z * 90, 2) - 0.5)); dp.setXYZ(i, v.x, v.y * 0.45, v.z); } discG.computeVertexNormals();
  head.add(mesh(discG, pbr("#f2b20c", 0.7, 0, { emissive: new THREE.Color("#ff9a00"), emissiveIntensity: 0.12 })));
  return { root, head, top: V(0, h + 0.03, 0) };
};
export type Garden = { root: THREE.Group; flowers: Flower[]; deck: THREE.Group; deckY: number; pollen: THREE.Points; pollenU: { uT: { value: number } }; pads: THREE.InstancedMesh };
const buildGarden = (dot: THREE.Texture): Garden => {
  const root = new THREE.Group(), r = rand(909), S = 60, SEG = 220;
  const g = new THREE.PlaneGeometry(S, S, SEG, SEG); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), G1 = new THREE.Color("#4f8f3a"), G2 = new THREE.Color("#7aae46"), MUD = new THREE.Color("#5a4a34");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = gardenH(x, z); p.setY(i, y); const n = GM(x * 0.3, 5.5, z * 0.3, 3);
    c.copy(G1).lerp(G2, n); const pd = Math.hypot(x - POND.c.x, z - POND.c.z) / POND.r; if (pd < 1.25) c.lerp(MUD, sstep(1.25, 1.0, pd) * 0.8); col.set([c.r, c.g, c.b], i * 3); }
  g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  root.add(mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })));
  const water = new THREE.Mesh(new THREE.CircleGeometry(POND.r * 1.02, 96), pondMat()); water.rotation.x = -Math.PI / 2; water.position.set(POND.c.x, POND.y, POND.c.z); water.renderOrder = 2;
  water.geometry.rotateX(0); root.add(water);
  // the pond shader reads local xz: rebuild the circle in xz so position.xz is the pond's local plane
  const wg = new THREE.CircleGeometry(POND.r * 1.02, 96); wg.rotateX(-Math.PI / 2); water.geometry = wg; water.rotation.set(0, 0, 0);
  const padS = new THREE.Shape(); padS.moveTo(0, 0); padS.absarc(0, 0, 0.16, 0.25, TAU - 0.05, false); padS.lineTo(0, 0); const padG = new THREE.ShapeGeometry(padS, 20); padG.rotateX(-Math.PI / 2);
  const pads = new THREE.InstancedMesh(padG, pbr("#3f8f3e", 0.45, 0, { side: THREE.DoubleSide, clearcoat: 0.5 }), 9); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1);
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 0.5 + 1.3 * r(), k = 0.8 + 0.8 * r(); m4.compose(V(POND.c.x + Math.cos(a) * d, POND.y + 0.006, POND.c.z + Math.sin(a) * d), q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)), s.set(k, 1, k)); pads.setMatrixAt(i, m4); }
  pads.castShadow = false; root.add(pads);
  // grass, clover and daisies (instanced; the heads share the stems' sway)
  const blade = new THREE.PlaneGeometry(0.025, 0.28, 1, 3); blade.translate(0, 0.14, 0); const tuft = mergeGeometries([0, 1, 2, 3, 4].map((i) => { const b = blade.clone(); b.rotateZ((i - 2) * 0.22); b.rotateY(i * 1.3); return b; }))!;
  const gm = new THREE.MeshStandardMaterial({ color: "#6fae4a", roughness: 0.8, side: THREE.DoubleSide }); sway(gm, 1.4, "spidGrass");
  const NG = 9000, grass = new THREE.InstancedMesh(tuft, gm, NG), tc = new THREE.Color();
  const okAt = (x: number, z: number) => Math.hypot(x - POND.c.x, z - POND.c.z) > POND.r * 1.08 && !(x > 0.9 && x < 4.6 && z > -1.6 && z < 1.4);
  let gi = 0; while (gi < NG) { const x = (r() - 0.5) * 30, z = (r() - 0.6) * 26; if (!okAt(x, z)) continue; const k = 0.7 + 0.9 * r(); q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); s.set(k, k * (0.8 + 0.6 * r()), k); m4.compose(V(x, gardenH(x, z) - 0.02, z), q, s); grass.setMatrixAt(gi, m4); grass.setColorAt(gi, tc.setHSL(0.25 + 0.06 * r(), 0.45, 0.3 + 0.18 * r())); gi++; }
  grass.castShadow = false; root.add(grass);
  const stemG = new THREE.CylinderGeometry(0.005, 0.007, 0.34, 4); stemG.translate(0, 0.17, 0);
  const headG = new THREE.SphereGeometry(0.035, 10, 8); headG.scale(1, 0.75, 1); headG.translate(0, 0.35, 0);
  const sm = new THREE.MeshStandardMaterial({ color: "#4c8f3c", roughness: 0.7 }); sway(sm, 1.4, "spidStem");
  const hm = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }); sway(hm, 1.4, "spidHead");
  const NF = 1600, stems = new THREE.InstancedMesh(stemG, sm, NF), heads = new THREE.InstancedMesh(headG, hm, NF);
  const pal = ["#d86ab8", "#f5f1ea", "#b48ae8", "#ffd04a", "#ff8fa8"];
  let fi = 0; while (fi < NF) { const x = (r() - 0.5) * 26, z = (r() - 0.6) * 22; if (!okAt(x, z)) continue; const k = 0.7 + 0.8 * r(); q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.2, r() * TAU, (r() - 0.5) * 0.2)); s.set(k, k, k);
    m4.compose(V(x, gardenH(x, z) - 0.02, z), q, s); stems.setMatrixAt(fi, m4); heads.setMatrixAt(fi, m4); heads.setColorAt(fi, tc.set(pal[Math.floor(r() * pal.length)]).offsetHSL(0, 0, (r() - 0.5) * 0.1)); fi++; }
  stems.castShadow = false; heads.castShadow = false; root.add(stems, heads);
  // round trees behind
  const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); sway(tm, 0.02, "spidTree2");
  const NT = 60, trees = new THREE.InstancedMesh(tree(), tm, NT);
  for (let i = 0; i < NT; i++) { const a = -Math.PI * 0.95 + r() * Math.PI * 0.9, d = 13 + 14 * r(), x = Math.cos(a) * d, z = Math.sin(a) * d - 2, k = 1.4 + 1.4 * r(); q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); s.set(k, k * (0.85 + 0.4 * r()), k); m4.compose(V(x, gardenH(x, z) - 0.1, z), q, s); trees.setMatrixAt(i, m4); trees.setColorAt(i, tc.setHSL(0, 0, 0.8 + 0.3 * r())); }
  root.add(trees);
  // two hero flowers by the deck
  const flowers = [buildFlower("#ff7fb0", 0.95, 11), buildFlower("#c79bff", 0.78, 12)];
  flowers[0].root.position.set(0.15, gardenH(0.15, 0.4), 0.4); flowers[1].root.position.set(-0.75, gardenH(-0.75, -0.2), -0.2); flowers[1].root.rotation.y = 0.8; flowers.forEach((fl) => root.add(fl.root));
  // the observation deck (planks with varied tone), posts and a rail
  const deck = new THREE.Group(), deckY = 0.55; deck.position.set(2.7, 0, -0.1); root.add(deck);
  const wood = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.75 }), NP = 14, planks = new THREE.InstancedMesh(new RoundedBoxGeometry(0.26, 0.05, 2.6, 2, 0.015), wood, NP);
  for (let i = 0; i < NP; i++) { m4.makeTranslation(-1.7 + i * 0.262, deckY, 0); planks.setMatrixAt(i, m4); planks.setColorAt(i, tc.set("#b9814e").offsetHSL(0, 0, (r() - 0.5) * 0.12)); }
  planks.castShadow = true; planks.receiveShadow = true; deck.add(planks);
  for (const [x, z] of [[-1.7, -1.2], [1.7, -1.2], [-1.7, 1.2], [1.7, 1.2]]) { const pst = mesh(new THREE.CylinderGeometry(0.05, 0.05, deckY + 0.6, 10), pbr("#8a5a34", 0.8)); pst.position.set(x, (deckY + 0.6) / 2 - 0.2, z); deck.add(pst); }
  const rail = mesh(new THREE.BoxGeometry(3.5, 0.05, 0.06), pbr("#9a6a40", 0.7)); rail.position.set(0, deckY + 0.38, -1.2); deck.add(rail);
  // pollen in the warm light
  const NPo = 900, pp = new Float32Array(NPo * 3), ps = new Float32Array(NPo);
  for (let i = 0; i < NPo; i++) { pp.set([(r() - 0.5) * 9, 0.2 + r() * 2.6, (r() - 0.5) * 7], i * 3); ps[i] = 0.5 + r(); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3)); pg.setAttribute("aS", new THREE.BufferAttribute(ps, 1));
  const pollenU = { uT: { value: 0 }, uMap: { value: dot } };
  const pollen = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: pollenU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aS; uniform float uT; varying float vK; void main() { vec3 p = position + vec3(sin(uT * 0.4 + aS * 9.0) * 0.25 + uT * 0.03 * aS, sin(uT * 0.3 + aS * 5.0) * 0.15, cos(uT * 0.35 + aS * 7.0) * 0.25);
      vK = 0.6 + 0.4 * sin(uT * 1.7 + aS * 40.0); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = aS * 30.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vK; void main() { float a = texture2D(uMap, gl_PointCoord).a * vK; gl_FragColor = vec4(vec3(1.0, 0.82, 0.45) * a * 1.4, a); }` }));
  pollen.frustumCulled = false; root.add(pollen);
  return { root, flowers, deck, deckY, pollen, pollenU, pads };
};


// ---------------------------------------------------------------- the SPIDER (a small linyphiid-like ballooner, cartoon-plausible)
// Two body parts (a cephalothorax and an abdomen joined by a narrow waist), eight legs of two bones each (a two-bone IK
// per leg, knees up), pedipalps, chelicerae, a cluster of eyes and spinnerets at the abdomen's tip. Glossy black-brown
// body, amber legs. Posed from the frame: standing, tiptoeing (legs straight, abdomen raised) or airborne (legs relaxed).
export const SPI = { L1: 0.064, L2: 0.07, L3: 0.022 };
export type SpiderPose = { f: number; at: THREE.Vector3; yaw?: number; up?: THREE.Vector3; tip?: number; air?: number; scale?: number; halfW?: number; seed?: number; wave?: number };
export type Spider = { root: THREE.Group; body: THREE.Group; abd: THREE.Group; legs: { a: THREE.Mesh; b: THREE.Mesh; c: THREE.Mesh; k: THREE.Mesh; j: THREE.Mesh; ft: THREE.Mesh }[]; spin: THREE.Object3D;
  pose: (o: SpiderPose) => THREE.Vector3 };
const HIP = [0.55, 0.18, -0.2, -0.62], FOOT = [1.0, 0.42, -0.32, -0.92], FR = [0.13, 0.115, 0.11, 0.125];
const buildSpider = (): Spider => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const shell = pbr("#5a3a26", 0.34, 0, { clearcoat: 1, clearcoatRoughness: 0.16, sheen: 0.6, sheenColor: new THREE.Color("#ffb070") });
  const legM = pbr("#c8843a", 0.4, 0, { clearcoat: 0.7, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: new THREE.Color("#ffd090") }), legD = pbr("#6a3c1c", 0.45, 0, { clearcoat: 0.6 });
  const ceph = mesh(new THREE.SphereGeometry(1, 28, 18), shell); ceph.scale.set(0.034, 0.024, 0.04); ceph.position.set(0, 0.004, 0.018); body.add(ceph);
  const head = mesh(new THREE.SphereGeometry(1, 20, 14), shell); head.scale.set(0.024, 0.02, 0.018); head.position.set(0, 0.012, 0.046); body.add(head);
  const eyeM = pbr("#050608", 0.05, 0, { clearcoat: 1, clearcoatRoughness: 0.02 });
  [[-0.008, 0.026, 0.058, 0.0065], [0.008, 0.026, 0.058, 0.0065], [-0.016, 0.024, 0.052, 0.004], [0.016, 0.024, 0.052, 0.004], [-0.006, 0.031, 0.05, 0.0035], [0.006, 0.031, 0.05, 0.0035], [-0.013, 0.03, 0.045, 0.003], [0.013, 0.03, 0.045, 0.003]]
    .forEach(([x, y, z, r]) => { const e = mesh(new THREE.SphereGeometry(r, 12, 8), eyeM); e.position.set(x, y, z); body.add(e); });
  for (const s of [-1, 1]) { const ch = mesh(new THREE.CapsuleGeometry(0.0055, 0.014, 4, 8), shell); ch.position.set(s * 0.006, -0.006, 0.062); ch.rotation.x = 0.5; body.add(ch);
    const pp = mesh(new THREE.CapsuleGeometry(0.004, 0.022, 4, 8), legM); pp.position.set(s * 0.016, -0.002, 0.07); pp.rotation.set(1.1, 0, s * -0.4); body.add(pp); }
  const waist = mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.014, 10), shell); waist.rotation.x = Math.PI / 2; waist.position.set(0, 0.006, -0.022); body.add(waist);
  const abd = new THREE.Group(); abd.position.set(0, 0.008, -0.026); body.add(abd);
  const abShell = pbr("#3e2a20", 0.3, 0, { clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.5, sheenColor: new THREE.Color("#ffb070") }); const ab = mesh(new THREE.SphereGeometry(1, 30, 20), abShell); ab.scale.set(0.036, 0.033, 0.046); ab.position.set(0, 0.012, -0.044); abd.add(ab);
  for (let k = 0; k < 4; k++) { const ch = mesh(new THREE.SphereGeometry(1, 20, 10), pbr("#d9a060", 0.4, 0, { clearcoat: 1 })); ch.scale.set(0.016 - k * 0.003, 0.003, 0.006); ch.position.set(0, 0.0445 - k * 0.002, -0.026 - k * 0.014); ch.rotation.x = -0.25 - k * 0.12; abd.add(ch); }
  const sp = mesh(new THREE.ConeGeometry(0.006, 0.012, 10), legD); sp.rotation.x = -Math.PI / 2; sp.position.set(0, 0.006, -0.092); abd.add(sp);
  const spin = new THREE.Object3D(); spin.position.set(0, 0.006, -0.098); abd.add(spin);
  const cyl = new THREE.CylinderGeometry(1, 0.8, 1, 10); cyl.translate(0, 0.5, 0);
  const cylT = new THREE.CylinderGeometry(0.7, 1, 1, 10); cylT.translate(0, 0.5, 0);
  const legs = Array.from({ length: 8 }, () => { const a = mesh(cylT.clone(), legM), b = mesh(cyl.clone(), legM), c = mesh(cyl.clone(), legD), k = mesh(new THREE.SphereGeometry(1, 10, 8), legM), j = mesh(new THREE.SphereGeometry(1, 10, 8), legM), ft = mesh(new THREE.SphereGeometry(1, 8, 6), legD);
    root.add(a, b, c, k, j, ft); return { a, b, c, k, j, ft }; });
  const seg = (m: THREE.Mesh, p: THREE.Vector3, q: THREE.Vector3, r: number) => { const d = q.clone().sub(p), L = Math.max(1e-5, d.length()); m.position.copy(p); m.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / L)); m.scale.set(r, L, r); };
  const toWorld = (v: THREE.Vector3) => root.localToWorld(v.clone());
  const pose = (o: SpiderPose) => {
    const s = o.scale ?? 1, tip = o.tip ?? 0, air = o.air ?? 0, f = o.f, sd = o.seed ?? 0;
    root.position.copy(o.at); root.quaternion.setFromUnitVectors(UP, (o.up ?? UP).clone().normalize()); root.rotateY(o.yaw ?? 0); root.scale.setScalar(s);
    const h = 0.034 + 0.04 * tip + 0.03 * air, pitch = -0.1 * (1 - air) - 0.18 * tip - 0.12 * air;
    body.position.set(0, h + 0.002 * Math.sin(f / 9 + sd), 0); body.rotation.set(pitch, 0, 0.03 * Math.sin(f / 23 + sd) * air);
    abd.rotation.set(-0.95 * tip - 0.75 * air + 0.04 * Math.sin(f / 17 + sd), 0, 0);
    root.updateMatrixWorld(true);
    const hw = o.halfW ?? 9;
    legs.forEach((lg, i) => { const pr = i % 4, sd2 = i < 4 ? -1 : 1;
      const hip = body.localToWorld(V(sd2 * 0.026 * Math.cos(HIP[pr] * 0.5), 0.002, 0.018 + 0.03 * Math.sin(HIP[pr]))); const hipL = root.worldToLocal(hip.clone());
      const a = FOOT[pr], R = FR[pr] * (1 - 0.18 * tip);
      const plant = V(sd2 * R * Math.cos(a), 0, R * Math.sin(a) * (1 - 0.15 * tip)); if (Math.abs(plant.x) > hw) { plant.x = Math.sign(plant.x) * hw; plant.y = -0.006; }
      const wig = 0.012 * Math.sin(f / 7 + i * 1.7 + sd) * air * (o.wave ?? 1);
      const hang = V(sd2 * R * 0.72 * Math.cos(a), h - 0.075 + wig, R * 0.8 * Math.sin(a) + wig * 0.5);
      const foot = plant.lerp(hang, air), out = V(sd2 * Math.cos(a), 0, Math.sin(a)).normalize();
      const ankle = foot.clone().add(V(0, SPI.L3 * 0.85, 0)).addScaledVector(out, -SPI.L3 * 0.45);
      const d = ankle.clone().sub(hipL); let L = d.length(); const Lmax = (SPI.L1 + SPI.L2) * 0.985; if (L > Lmax) { d.setLength(Lmax); L = Lmax; ankle.copy(hipL).add(d); foot.copy(ankle).add(V(0, -SPI.L3 * 0.85, 0)).addScaledVector(out, SPI.L3 * 0.45); }
      const u = d.clone().normalize(), aa = (SPI.L1 * SPI.L1 - SPI.L2 * SPI.L2 + L * L) / (2 * L), hk = Math.sqrt(Math.max(0, SPI.L1 * SPI.L1 - aa * aa));
      const pole = UP.clone().add(V(sd2 * 0.6, 0, 0)).sub(u.clone().multiplyScalar(UP.clone().add(V(sd2 * 0.6, 0, 0)).dot(u))).normalize();
      const knee = hipL.clone().addScaledVector(u, aa).addScaledVector(pole, hk);
      const H = toWorld(hipL), K = toWorld(knee), A = toWorld(ankle), F = toWorld(foot);
      seg(lg.a, H, K, 0.0044 * s); seg(lg.b, K, A, 0.0034 * s); seg(lg.c, A, F, 0.0022 * s);
      lg.k.position.copy(K); lg.k.scale.setScalar(0.0037 * s); lg.j.position.copy(A); lg.j.scale.setScalar(0.0027 * s); lg.ft.position.copy(F); lg.ft.scale.setScalar(0.0022 * s); });
    return spin.getWorldPosition(V(0, 0, 0));
  };
  // the leg meshes live in world space: keep them out of the root's transform
  legs.forEach((lg) => { root.remove(lg.a, lg.b, lg.c, lg.k, lg.j, lg.ft); });
  const legGroup = new THREE.Group(); legs.forEach((lg) => legGroup.add(lg.a, lg.b, lg.c, lg.k, lg.j, lg.ft)); (root as THREE.Group & { legGroup?: THREE.Group }).legGroup = legGroup;
  return { root, body, abd, legs, spin, pose };
};

// ---------------------------------------------------------------- SILK: fine strands drawn as screen-space ribbons
// Each strand is a polyline; the ribbon keeps a fixed width in pixels (thin, never a rope), brightest where it catches
// the light, fading toward its free end.
export const SILK_N = 44, SILK_MAX = 9;
export type Silk = { root: THREE.Mesh; u: { uRes: { value: THREE.Vector2 }; uW: { value: number }; uK: { value: number }; uCol: { value: THREE.Color } }; set: (strands: THREE.Vector3[][]) => void };
const buildSilk = (): Silk => {
  const NV = SILK_MAX * SILK_N * 2, pos = new Float32Array(NV * 3), nxt = new Float32Array(NV * 3), side = new Float32Array(NV), uu = new Float32Array(NV), idx: number[] = [];
  for (let s = 0; s < SILK_MAX; s++) for (let i = 0; i < SILK_N; i++) { const v = (s * SILK_N + i) * 2; side[v] = -1; side[v + 1] = 1; uu[v] = uu[v + 1] = i / (SILK_N - 1);
    if (i < SILK_N - 1) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aNext", new THREE.BufferAttribute(nxt, 3));
  g.setAttribute("aSide", new THREE.BufferAttribute(side, 1)); g.setAttribute("aU", new THREE.BufferAttribute(uu, 1)); g.setIndex(idx);
  const u = { uRes: { value: new THREE.Vector2(1080, 1920) }, uW: { value: 1.5 }, uK: { value: 1 }, uCol: { value: new THREE.Color("#fff1d6") } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aNext; attribute float aSide; attribute float aU; uniform vec2 uRes; uniform float uW; varying float vU; varying float vS;
      void main() { vec4 c0 = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vec4 c1 = projectionMatrix * modelViewMatrix * vec4(aNext, 1.0);
        vec2 s0 = c0.xy / c0.w, s1 = c1.xy / c1.w; vec2 dd = (s1 - s0) * uRes; vec2 dir = length(dd) > 1e-6 ? normalize(dd) : vec2(0.0, 1.0); vec2 nr = vec2(-dir.y, dir.x);
        c0.xy += nr * aSide * uW / uRes * c0.w; vU = aU; vS = aSide; gl_Position = c0; }`,
    fragmentShader: `uniform float uK; uniform vec3 uCol; varying float vU; varying float vS;
      void main() { float edge = 1.0 - smoothstep(0.35, 1.0, abs(vS)); float a = uK * edge * smoothstep(0.0, 0.04, vU) * (1.0 - smoothstep(0.55, 1.0, vU) * 0.85);
        gl_FragColor = vec4(uCol * (0.95 + 0.55 * (1.0 - vU)), a * 0.9); }` }));
  m.frustumCulled = false; m.renderOrder = 8; m.castShadow = false;
  const set = (strands: THREE.Vector3[][]) => {
    for (let s = 0; s < SILK_MAX; s++) { const st = strands[s];
      for (let i = 0; i < SILK_N; i++) { const v = (s * SILK_N + i) * 2;
        const p = st ? st[Math.min(i, st.length - 1)] : V(0, -999, 0), q = st ? (i < st.length - 1 ? st[i + 1] : st[st.length - 1].clone().multiplyScalar(2).sub(st[st.length - 2])) : V(0, -998, 0);
        for (const k of [v, v + 1]) { pos.set([p.x, p.y, p.z], k * 3); nxt.set([q.x, q.y, q.z], k * 3); } } }
    g.attributes.position.needsUpdate = true; (g.attributes.aNext as THREE.BufferAttribute).needsUpdate = true; };
  return { root: m, u, set };
};
/** a fan of strands from the spinnerets: grown to a length, fanned (charged strands spread apart), bent downwind,
 *  and stirred by a gentle noise; deterministic from the frame */
const SN = noise3(5656);
export const silkFan = (S: THREE.Vector3, f: number, o: { n?: number; len: number; fan?: number; wind?: THREE.Vector3; still?: boolean; seed?: number; up?: THREE.Vector3; grow?: number }) => {
  const n = o.n ?? 7, out: THREE.Vector3[][] = [], up = (o.up ?? UP).clone().normalize(), t = f / 30, sd = o.seed ?? 0;
  const side = Math.abs(up.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0).cross(up).normalize(), side2 = up.clone().cross(side).normalize();
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + sd * 1.3 + 0.3 * Math.sin(i * 2.1), sp = (o.fan ?? 0.35) * (0.7 + 0.5 * hashN(i, sd));
    const dir = up.clone().addScaledVector(side, Math.cos(a) * sp).addScaledVector(side2, Math.sin(a) * sp).normalize(), L = o.len * (0.75 + 0.45 * hashN(i + 7, sd)) * (o.grow ?? 1);
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k < SILK_N; k++) { const u = k / (SILK_N - 1), p = S.clone().addScaledVector(dir, L * u);
      if (o.wind) p.addScaledVector(o.wind, L * u * u);
      const amp = (o.still ? 0.012 : 0.05) * L * u * u;
      p.x += amp * (SN(i * 3.1 + u * 2.0, t * 0.6 + sd, 0.5, 2) - 0.5) * 2; p.z += amp * (SN(i * 3.1 + 9, u * 2.0, t * 0.6 + sd, 2) - 0.5) * 2;
      pts.push(p); }
    out.push(pts); }
  return out;
};
const hashN = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------- the HERO GRASS BLADE (the spider's launch point)
export type Blade = { root: THREE.Group; perch: (u: number) => { p: THREE.Vector3; n: THREE.Vector3; t: THREE.Vector3; halfW: number } };
const BLADE_PTS = [V(0, 0, 0), V(0.0, 0.32, 0), V(0.035, 0.66, 0), V(0.12, 0.92, 0), V(0.26, 1.06, 0), V(0.42, 1.12, 0), V(0.56, 1.11, 0)];
const bladeW = (u: number) => 0.075 * (1 - Math.pow(u, 6)) * (0.75 + 0.25 * (1 - u)) + 0.002;
const buildBlade = (): Blade => {
  const root = new THREE.Group(), curve = new THREE.CatmullRomCurve3(BLADE_PTS), NU = 80, NW = 6, pos: number[] = [], col: number[] = [], ind: number[] = [];
  const c = new THREE.Color(), G1 = new THREE.Color("#4f9a3c"), G2 = new THREE.Color("#a8c860");
  for (let i = 0; i <= NU; i++) { const u = i / NU, p = curve.getPointAt(u), w = bladeW(u);
    for (let j = 0; j <= NW; j++) { const v = j / NW - 0.5, fold = 0.012 * (1 - 4 * v * v) * (1 - u); const t = curve.getTangentAt(u), n = V(-t.y, t.x, 0);
      const q = p.clone().add(V(0, 0, v * 2 * w)).addScaledVector(n, fold); pos.push(q.x, q.y, q.z); c.copy(G1).lerp(G2, u * 0.7 + 0.15 * Math.abs(v)); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j; ind.push(a, a + NW + 1, a + 1, a + 1, a + NW + 1, a + NW + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind); g.computeVertexNormals();
  root.add(mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color("#e8ffb0"), clearcoat: 0.3 })));
  // dew beads along the blade (sun glints)
  const dew = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 10, 8), pbr("#ffffff", 0.02, 0, { transmission: 0.9, thickness: 0.01, ior: 1.33, clearcoat: 1 }), 14), m4 = new THREE.Matrix4(), r = rand(57);
  for (let i = 0; i < 14; i++) { const u = 0.2 + 0.55 * r(), p = curve.getPointAt(u), t = curve.getTangentAt(u), n = V(-t.y, t.x, 0); m4.makeTranslation(p.x + n.x * 0.007, p.y + n.y * 0.007, (r() - 0.5) * bladeW(u) * 1.4); dew.setMatrixAt(i, m4); }
  root.add(dew);
  const perch = (u: number) => { root.updateMatrixWorld(true); const p = curve.getPointAt(u), t = curve.getTangentAt(u), n = V(-t.y, t.x, 0);
    return { p: root.localToWorld(p.clone().addScaledVector(n, 0.004)), n: n.transformDirection(root.matrixWorld), t: t.transformDirection(root.matrixWorld), halfW: bladeW(u) }; };
  return { root, perch };
};

// ---------------------------------------------------------------- the LEG MACRO (a spider's leg segment, its hairs)
// A tibia in close-up: fine dark setae all over, and a row of long, very fine trichobothria (the hairs that sense air
// movement; the 2018 study found they also move in weak electric fields) standing in cup-shaped sockets.
export type LegMacro = { root: THREE.Group; tricho: THREE.Group[]; set: (bend: number[], f: number) => void };
const buildLegMacro = (): LegMacro => {
  const root = new THREE.Group(), r = rand(616), n = noise3(617);
  const g = new THREE.CylinderGeometry(0.15, 0.18, 3.4, 64, 48, true); g.rotateZ(Math.PI / 2);
  { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), rr = Math.hypot(v.y, v.z), k = 1 + 0.03 * (n(v.x * 4, v.y * 9, v.z * 9, 3) - 0.5); p.setY(i, v.y * k); p.setZ(i, v.z * k); void rr; } g.computeVertexNormals(); }
  const cuticle = pbr("#b8742e", 0.32, 0, { clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.5, sheenColor: new THREE.Color("#ffd08a") });
  root.add(mesh(g, cuticle));
  for (const x of [-1.7, 1.7]) { const j = mesh(new THREE.SphereGeometry(0.19, 32, 16), pbr("#7a4a22", 0.35, 0, { clearcoat: 1 })); j.scale.set(0.5, 1, 1); j.position.x = x; root.add(j); }
  const setG = new THREE.ConeGeometry(0.008, 0.22, 6); setG.translate(0, 0.11, 0);
  const NS = 340, setae = new THREE.InstancedMesh(setG, pbr("#3a2414", 0.5), NS), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < NS; i++) { const x = -1.6 + 3.2 * r(), a = -0.3 + Math.PI * 1.6 * r(), rr = 0.165 - 0.009 * x; const p = V(x, Math.cos(a) * rr, Math.sin(a) * rr), nrm = V(0, Math.cos(a), Math.sin(a));
    const dir = nrm.clone().multiplyScalar(0.55).add(V(1, 0, 0)).normalize(); q.setFromUnitVectors(UP, dir); m4.compose(p, q, V(1, 0.7 + 0.6 * r(), 1)); setae.setMatrixAt(i, m4); }
  root.add(setae);
  const tricho: THREE.Group[] = [];
  [-0.9, -0.35, 0.2, 0.75].forEach((x, i) => { const grp = new THREE.Group(); grp.position.set(x, 0.17, 0.02 * (i % 2 ? 1 : -1)); root.add(grp);
    const cup = mesh(new THREE.TorusGeometry(0.03, 0.011, 10, 24), pbr("#5a3418", 0.4, 0, { clearcoat: 1 })); cup.rotation.x = Math.PI / 2; grp.add(cup);
    const hairG = new THREE.CylinderGeometry(0.004, 0.011, 1.0, 10); hairG.translate(0, 0.5, 0);
    const hair = mesh(hairG, pbr("#ffe2a8", 0.3, 0, { emissive: new THREE.Color("#ffb040"), emissiveIntensity: 0.25 })); grp.add(hair); tricho.push(grp); });
  return { root, tricho, set: (bend, f) => tricho.forEach((t, i) => { t.rotation.set(0.02 * Math.sin(f / 13 + i), 0, -0.18 - (bend[i] ?? 0) + 0.015 * Math.sin(f / 7 + i * 2)); }) };
};

// ---------------------------------------------------------------- the CHAMBER (a conceptual still-air test chamber)
// A clear acrylic box with aluminium edges; a raised platform on a post; two plain plates (top and bottom; a simplified
// stand-in for how a vertical field was applied); a small closed console outside. No wiring, no hardware detail.
export const CH = { W: 1.0, D: 0.8, H: 1.15, PLAT: 0.5 };
export type Chamber = { root: THREE.Group; led: THREE.Mesh; screen: THREE.Mesh; topPlate: THREE.Mesh; set: (k: number) => void };
const buildChamber = (): Chamber => {
  const root = new THREE.Group(), al = pbr("#c9d1d9", 0.28, 0.9), plateM = pbr("#aab4bc", 0.35, 0.85);
  const acryl = pbr("#eafcff", 0.03, 0, { transparent: true, opacity: 0.07, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
  const { W, D, H } = CH;
  for (const [x, z, ry, w] of [[0, -D / 2, 0, W], [0, D / 2, 0, W], [-W / 2, 0, Math.PI / 2, D], [W / 2, 0, Math.PI / 2, D]] as [number, number, number, number][]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, H), acryl); p.position.set(x, H / 2, z); p.rotation.y = ry; p.renderOrder = 3; p.castShadow = false; root.add(p); }
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(W, D), acryl); lid.rotation.x = -Math.PI / 2; lid.position.y = H; lid.renderOrder = 3; root.add(lid);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const e = mesh(new THREE.BoxGeometry(0.03, H, 0.03), al); e.position.set((x * W) / 2, H / 2, (z * D) / 2); root.add(e); }
  for (const y of [0.015, H]) for (const [x, z, ry, w] of [[0, -D / 2, 0, W], [0, D / 2, 0, W], [-W / 2, 0, Math.PI / 2, D], [W / 2, 0, Math.PI / 2, D]] as [number, number, number, number][]) {
    const b = mesh(new THREE.BoxGeometry(w + 0.03, 0.03, 0.03), al); b.position.set(x, y, z); b.rotation.y = ry; root.add(b); }
  const base = mesh(new RoundedBoxGeometry(W + 0.1, 0.03, D + 0.1, 2, 0.01), pbr("#2f3c4a", 0.6, 0.2)); base.position.y = -0.0; root.add(base);
  const bot = mesh(new THREE.BoxGeometry(W - 0.12, 0.012, D - 0.12), plateM); bot.position.y = 0.035; root.add(bot);
  const topPlate = mesh(new THREE.BoxGeometry(W - 0.12, 0.012, D - 0.12), pbr("#dfe6ea", 0.5, 0.4, { emissive: new THREE.Color("#7a868c"), emissiveIntensity: 0.8 })); topPlate.receiveShadow = false; topPlate.position.y = H - 0.05; root.add(topPlate);
  const corkT = dataTex(128, 128, (d) => { const nn = noise3(71); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = nn(x * 0.2, y * 0.2, 0.4, 3); d.set([150 + 60 * v, 104 + 44 * v, 64 + 30 * v, 255], (y * 128 + x) * 4); } });
  const post = mesh(new THREE.CylinderGeometry(0.03, 0.04, CH.PLAT - 0.04, 20), pbr("#d8c8a8", 0.7)); post.position.y = 0.04 + (CH.PLAT - 0.04) / 2; root.add(post);
  const plat = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.025, 40), pbr("#ffffff", 0.8, 0, { map: corkT })); plat.position.y = CH.PLAT; root.add(plat);
  const con = new THREE.Group(); con.position.set(W / 2 + 0.38, 0, 0.12); root.add(con);
  con.add(mesh(new RoundedBoxGeometry(0.42, 0.26, 0.3, 3, 0.03), pbr("#e8edf1", 0.4, 0.1))); con.children[0].position.y = 0.13;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.1), emissiveGlow("#43f0d0", 1.4)); screen.position.set(-0.03, 0.17, 0.151); con.add(screen);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), emissiveGlow("#ffb040", 3)); led.position.set(0.14, 0.17, 0.151); con.add(led);
  const knob = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16), pbr("#24384a", 0.4)); knob.rotation.x = Math.PI / 2; knob.position.set(0.14, 0.08, 0.152); con.add(knob);
  return { root, led, screen, topPlate, set: (k) => { (led.material as THREE.MeshBasicMaterial).color.set("#ffb040").multiplyScalar(0.25 + 2.8 * k); (screen.material as THREE.MeshBasicMaterial).color.set("#43f0d0").multiplyScalar(0.4 + 1.2 * k); } };
};

// ---------------------------------------------------------------- SCHEMATIC ARROWS (field, force, breeze; instanced, emissive)
export type Arrow = { from: THREE.Vector3; to: THREE.Vector3; color: THREE.ColorRepresentation; w?: number; k?: number };
export type Arrows = { root: THREE.InstancedMesh; set: (a: Arrow[]) => void };
const buildArrows = (): Arrows => {
  const shaft = new THREE.CylinderGeometry(1, 1, 1, 10); shaft.translate(0, 0.5, 0);
  const g = mergeGeometries([shaft, (() => { const c = new THREE.ConeGeometry(1, 1, 16); c.translate(0, 0.5, 0); return c; })()].map((x) => { x.deleteAttribute("uv"); return x; }), true)!;
  // one instanced mesh for the shafts and one for the heads would need two draws; use two meshes in one group instead
  void g;
  const MAX = 220, mat = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true, opacity: 0.92, depthWrite: false, fog: false });
  const shafts = new THREE.InstancedMesh(shaft, mat, MAX), heads = new THREE.InstancedMesh((() => { const c = new THREE.ConeGeometry(1, 1, 16); c.translate(0, 0.5, 0); return c; })(), mat, MAX);
  shafts.add(heads); shafts.renderOrder = 9; heads.renderOrder = 9; shafts.castShadow = heads.castShadow = false; shafts.frustumCulled = heads.frustumCulled = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const set = (list: Arrow[]) => { for (let i = 0; i < MAX; i++) { const a = list[i];
      if (!a || (a.k ?? 1) < 0.01) { m4.makeScale(0, 0, 0); shafts.setMatrixAt(i, m4); heads.setMatrixAt(i, m4); continue; }
      const d = a.to.clone().sub(a.from), L = d.length() * (a.k ?? 1), w = a.w ?? 0.012, hl = Math.min(L * 0.4, w * 5); q.setFromUnitVectors(UP, d.normalize());
      m4.compose(a.from, q, V(w, Math.max(1e-4, L - hl), w)); shafts.setMatrixAt(i, m4);
      m4.compose(a.from.clone().addScaledVector(d, L - hl), q, V(w * 2.6, hl, w * 2.6)); heads.setMatrixAt(i, m4);
      c.set(a.color).multiplyScalar(2.2); shafts.setColorAt(i, c); heads.setColorAt(i, c); }
    shafts.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; if (shafts.instanceColor) shafts.instanceColor.needsUpdate = true; if (heads.instanceColor) heads.instanceColor.needsUpdate = true; };
  set([{ from: V(0, 0, 0), to: V(0, 1, 0), color: "#ffffff", k: 0 }]);
  return { root: shafts, set };
};

// ---------------------------------------------------------------- the STUDIO (the macro and the graphics)
export type Studio = { root: THREE.Group };
const buildStudio = (): Studio => {
  const root = new THREE.Group();
  const cyc = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, depthWrite: false,
    vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vP; void main() { vec3 d = normalize(vP); float t = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); vec3 c = mix(vec3(0.02, 0.08, 0.09), vec3(0.01, 0.03, 0.06), t);
      c += vec3(0.35, 0.22, 0.08) * pow(max(dot(d, normalize(vec3(-0.6, 0.2, -0.7))), 0.0), 6.0) * 0.5; gl_FragColor = vec4(c, 1.0); }` }));
  cyc.renderOrder = -5; root.add(cyc);
  return { root };
};

// ---------------------------------------------------------------- far rolling hills around the meadow (noise displaced)
const buildHills = () => {
  const g = new THREE.PlaneGeometry(420, 420, 200, 200); g.rotateX(-Math.PI / 2); const n = noise3(5757), p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z + 4), far = sstep(26, 60, r);
    const y = -0.6 + far * (14 * (n(x * 0.012 + 3, 0.2, z * 0.012 + 3, 4) - 0.3)) + 0.8 * far * (n(x * 0.06, 1.3, z * 0.06, 3) - 0.5); p.setY(i, y);
    c.set("#5d9a46").lerp(new THREE.Color("#a3b86a"), n(x * 0.03, 4.4, z * 0.03, 3) * 0.7).lerp(new THREE.Color("#8fae9a"), sstep(80, 200, r) * 0.6); col.set([c.r, c.g, c.b], i * 3); }
  g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = true; return m;
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; top: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; warm: THREE.PointLight;
  mike: Mike; sky: { root: THREE.Mesh; u: SkyU }; water: WaterU; lab: Lab; studio: Studio; garden: Garden; blade: Blade; spiders: Spider[]; silks: Silk[]; chamber: Chamber; leg: LegMacro; arrows: Arrows; sway: typeof swayU };
export const LAB0 = V(0, 0, 0), STUDIO0 = V(0, 0, -300), GARDEN0 = V(0, 0, 300);
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#e8c8a8"), 40, 200); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10, x = g.attributes.position.getX(i) / 10, z = g.attributes.position.getZ(i) / 10;
      c.set(y > 0.5 ? "#cfe0f4" : y > 0 ? (x < -0.3 && z < 0 ? "#ffd09a" : "#b8c8d4") : "#56704a"); if (y > 0.2 && y < 0.35 && Math.abs(x) < 0.25) c.set("#ffffff"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight("#ffe7c0", 3.0); scene.add(key, key.target);
  softShadows(key, { size: 4, mapSize: 4096, far: 60 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.006;
  const rim = new THREE.DirectionalLight("#ffd090", 1.2); scene.add(rim, rim.target);
  const fill = new THREE.HemisphereLight("#cfe4ff", "#8a7a60", 0.9); scene.add(fill);
  const front = new THREE.DirectionalLight("#fff2e0", 0.5); scene.add(front, front.target);
  const top = new THREE.DirectionalLight("#ffffff", 0.8); scene.add(top, top.target);
  const warm = new THREE.PointLight("#ffb46a", 0, 8, 1.5); scene.add(warm);
  const dot = dotTexture();
  const sky = buildSky(); scene.add(sky.root);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const lab = buildLab(dot), studio = buildStudio(), garden = buildGarden(dot), blade = buildBlade(), chamber = buildChamber(), leg = buildLegMacro(), arrows = buildArrows();
  garden.root.add(buildHills());
  const spiders = [buildSpider(), buildSpider(), buildSpider()], silks = [buildSilk(), buildSilk(), buildSilk()];
  lab.root.position.copy(LAB0); studio.root.position.copy(STUDIO0); garden.root.position.copy(GARDEN0);
  scene.add(lab.root, studio.root, garden.root, blade.root, chamber.root, leg.root, arrows.root, ...spiders.map((s) => s.root), ...spiders.map((s) => (s.root as THREE.Group & { legGroup: THREE.Group }).legGroup), ...silks.map((s) => s.root));
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rim, front, top, fill, fog, warm, mike, sky, water: waterU, lab, studio, garden, blade, spiders, silks, chamber, leg, arrows, sway: swayU };
};
export type Name = "mike" | "sky" | "lab" | "studio" | "garden" | "blade" | "spider0" | "spider1" | "spider2" | "silk0" | "silk1" | "silk2" | "chamber" | "leg" | "arrows";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const lg = (i: number) => (w.spiders[i].root as THREE.Group & { legGroup: THREE.Group }).legGroup;
  const objs: Record<Name, THREE.Object3D[]> = { mike: [w.mike.rig.root], sky: [w.sky.root], lab: [w.lab.root], studio: [w.studio.root], garden: [w.garden.root], blade: [w.blade.root],
    spider0: [w.spiders[0].root, lg(0)], spider1: [w.spiders[1].root, lg(1)], spider2: [w.spiders[2].root, lg(2)], silk0: [w.silks[0].root], silk1: [w.silks[1].root], silk2: [w.silks[2].root],
    chamber: [w.chamber.root], leg: [w.leg.root], arrows: [w.arrows.root] };
  for (const [k, os] of Object.entries(objs)) for (const o of os) o.visible = on.has(k);
};
