// THE VENUS FROST WORLD. Everything "Could Venus Have Metallic Snow?!" shows, built once (memo) and posed from the frame
// alone by vfrost.ts. Every surface scene, the spacecraft, the radar map and the condensation diagram are artistic
// concepts: the radar map is SIMULATED from this film's own terrain, not mission data, and the grey coating on the peaks
// is a visualised HYPOTHESIS (a thin, restrained mineral crust, never chrome, never white snow).
//
//   Venus      a rugged highland massif rising out of reddish-brown volcanic plains (noise-displaced terrain, ridged
//              noise for the range, lava-flow streaks), scattered basalt boulders (instanced, noise displaced), a thick
//              golden hazy sky with a diffuse hidden sun, drifting dust motes (a particle system). The terrain shader can
//              grow a patchy dark-grey mineral coating above a height line (PBR: metalness and roughness change with it).
//   Globe      Venus from orbit: pale yellow banded clouds, a soft atmosphere rim, distant stars; a cloud deck to descend
//              through (soft cloud sprites).
//   Craft      a generic conceptual radar orbiter (gold foil bus, a dish, dark solar wings, a status light) and a
//              schematic radar beam with travelling pulses.
//   Radar      a studio screen showing a SIMULATED grayscale radar map painted from the terrain: dark plains, bright
//              patches on the highest ground; a scan line reveals it.
//   Profile    the side-view terrain profile (an extruded cross-section of the same massif): rock strata, a muted amber
//              temperature encoding, a hypothetical coating line, and conceptual "molecule" dots (a particle system) that
//              rise from the warm lowlands and settle on the cooler peak.
//   Samples    two stylised mineral samples on lit pedestals: a lead-sulfide-like cubic cluster and a bismuth-sulfide-like
//              needle cluster (both dark metallic grey, PBR), and a modelled Venus rock with a thin proposed coating.
//   Dioramas   a side-by-side comparison: an Earth mountain (white water snow, instanced pines, a little lake with a water
//              shader) and a Venus highland (hot ochre rock with a subtle grey proposed coating).
//   Holo       Mike as a virtual holographic presenter on the Venus surface (translucent, glowing), with a projector base.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Env } from "./core";
import { softShadows, emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { noise3, dotTexture, atmosphere } from "./cleoWorld";
import { sstep } from "./sandboxWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };
const pbr = (color: THREE.ColorRepresentation, roughness = 0.5, metalness = 0, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...o });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
const GLSL_NOISE = `float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }`;

// ---------------------------------------------------------------- the COATING patch: a patchy dark-grey mineral crust above a height line (local y)
export type CoatU = { uCoat: { value: number }; uLine: { value: number }; uSoft: { value: number }; uScale: { value: number }; uGlint: { value: number } };
const coatU = (line: number, scale = 1): CoatU => ({ uCoat: { value: 0 }, uLine: { value: line }, uSoft: { value: 0.6 * scale }, uScale: { value: 1 / scale }, uGlint: { value: 1 } });
const coatPatch = (m: THREE.MeshStandardMaterial, u: CoatU, key: string) => {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLP = transformed;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vLP; uniform float uCoat; uniform float uLine; uniform float uSoft; uniform float uScale; uniform float uGlint;\n${GLSL_NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec2 cq = vLP.xz * uScale; float cn = n2(cq * 1.3) * 0.6 + n2(cq * 5.0) * 0.4;
        float coat = uCoat * smoothstep(uLine - uSoft, uLine + uSoft * 0.5, vLP.y + (cn - 0.5) * uSoft * 2.4) * smoothstep(0.3, 0.5, cn + 0.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.1, 0.11) * (0.8 + 0.4 * n2(cq * 22.0)), coat * 0.92);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.68, coat);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.32, coat);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.86, 0.62) * coat * step(0.986, h2(floor(cq * 34.0))) * 0.5 * uGlint;"); };
  m.customProgramCacheKey = () => key;
};

// ---------------------------------------------------------------- SKY: a thick golden hazy Venus sky (no blue), a diffuse hidden sun
export type SkyU = { uSun: { value: THREE.Vector3 }; uK: { value: number } };
const buildSky = (): { root: THREE.Mesh; u: SkyU } => {
  const u: SkyU = { uSun: { value: V(0, 1, 0) }, uK: { value: 1 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 uSun; uniform float uK; varying vec3 vD;
      float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() { vec3 d = normalize(vD); float y = clamp(d.y, -0.2, 1.0);
        vec3 zen = vec3(0.5, 0.3, 0.14), hor = vec3(0.92, 0.68, 0.4);
        vec3 c = mix(hor, zen, pow(max(y, 0.0), 0.55));
        float cl = n3(d * vec3(2.5, 7.0, 2.5) + 2.0) * 0.6 + n3(d * vec3(6.0, 16.0, 6.0)) * 0.4;
        c *= 0.86 + 0.28 * smoothstep(0.3, 0.8, cl) * smoothstep(0.02, 0.4, y);
        float s = max(dot(d, normalize(uSun)), 0.0);
        c += vec3(1.0, 0.82, 0.52) * uK * (pow(s, 6.0) * 0.25 + pow(s, 60.0) * 0.6 + pow(s, 400.0) * 1.4);
        c = mix(c, vec3(0.9, 0.62, 0.34), smoothstep(0.0, -0.15, d.y));
        gl_FragColor = vec4(c, 1.0); }` }));
  dome.frustumCulled = false; dome.renderOrder = -10;
  return { root: dome, u };
};

// ---------------------------------------------------------------- the VENUS terrain (local: Mike's spot on the plains near the origin; the massif lies toward -z)
export const MX = 0, MZ = -30;
const TN = noise3(5858), TM = noise3(5859), TR = noise3(5860);
const ridged = (x: number, z: number) => { const v = TR(x, 2.1, z, 4); return 1 - Math.abs(2 * v - 1); };
export const vH = (x: number, z: number) => {
  const plain = 0.35 * (TN(x * 0.05, 0.3, z * 0.05, 4) - 0.5) + 0.07 * (TM(x * 0.5, 1.1, z * 0.5, 3) - 0.5);
  const dm = Math.hypot((x - MX) / 23, (z - MZ) / 13), base = sstep(1.25, 0.08, dm);
  const mass = 13 * Math.pow(base, 1.25) * (0.18 + 0.95 * Math.pow(ridged(x * 0.08, z * 0.08), 1.6)) + 1.4 * base * (TM(x * 0.22, 3.3, z * 0.22, 3) - 0.5);
  const far = sstep(50, 95, Math.hypot(x, z - 10)) * 9 * Math.max(0, TN(x * 0.018 + 5, 4.1, z * 0.018, 3) - 0.32);
  return plain + mass + far; };
/** the massif's top, and the height line above which the hypothetical coating (and the simulated radar brightness) appears */
export const TOPH = (() => { let m = 0; for (let x = -26; x <= 26; x += 0.5) for (let z = MZ - 14; z <= MZ + 14; z += 0.5) m = Math.max(m, vH(x, z)); return m; })();
export const LINE = TOPH - 4.0;
const rockGeo = (seed: number, det = 3) => { const g = new THREE.IcosahedronGeometry(1, det), n = noise3(seed), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); v.multiplyScalar(1 + 0.38 * (n(v.x * 1.6, v.y * 1.6, v.z * 1.6, 3) - 0.5)); p.setXYZ(i, v.x, v.y * 0.6, v.z); } g.computeVertexNormals(); return g; };
export type Venus = { root: THREE.Group; terrain: THREE.Mesh; coat: CoatU; rocks: THREE.InstancedMesh };
const buildVenus = (): Venus => {
  const root = new THREE.Group(), r = rand(5858);
  const S = 220, SEG = 380, g = new THREE.PlaneGeometry(S, S, SEG, SEG); g.rotateX(-Math.PI / 2); g.translate(0, 0, -50);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const BAS = new THREE.Color("#5c5048"), BAS2 = new THREE.Color("#403832"), OCH = new THREE.Color("#a8703e"), TAN = new THREE.Color("#c08a52");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = vH(x, z); p.setY(i, y);
    const flow = TM(x * 0.04 + z * 0.012, 7.7, z * 0.11, 3), st = sstep(0.48, 0.56, flow) * (1 - sstep(0.56, 0.66, flow));
    c.copy(BAS).lerp(BAS2, st * 0.8 + 0.25 * (TN(x * 0.3, 9.1, z * 0.3, 2) - 0.4)).lerp(OCH, sstep(0.8, 4.5, y) * 0.75).lerp(TAN, sstep(5, 9, y) * 0.3);
    col.set([c.r, c.g, c.b], i * 3); }
  g.computeVertexNormals(); const nr = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const sl = 1 - nr.getY(i); if (sl > 0.3) { c.setRGB(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]).lerp(new THREE.Color("#5a3424"), sstep(0.3, 0.65, sl) * 0.6); col.set([c.r, c.g, c.b], i * 3); } }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), coat = coatU(LINE, 1); coatPatch(tm, coat, "vfrostTerrain");
  const terrain = mesh(g, tm); root.add(terrain);
  // basalt boulders on the plains and lower slopes (instanced, noise displaced)
  const NR = 520, rocks = new THREE.InstancedMesh(rockGeo(58), pbr("#ffffff", 0.82, 0), NR), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V(1, 1, 1), tc = new THREE.Color();
  for (let i = 0; i < NR; i++) { const near = i < 360, x = near ? (r() - 0.5) * 30 : (r() - 0.5) * 60, z = near ? 8 - 24 * r() : -12 - 8 * r(), k = (near ? 0.06 : 0.12) + (near ? 0.32 : 0.4) * r() * r();
    if (Math.hypot(x - 1.2, z - 2.5) < 1.4) { i--; continue; }
    q.setFromEuler(e.set(r() * 0.5, r() * TAU, r() * 0.5)); m4.compose(V(x, vH(x, z) + k * 0.12, z), q, s.set(k * (0.8 + 0.5 * r()), k, k * (0.8 + 0.5 * r()))); rocks.setMatrixAt(i, m4);
    rocks.setColorAt(i, tc.set(r() < 0.5 ? "#5c3a2a" : "#7a4c34").offsetHSL(0, 0, (r() - 0.5) * 0.08)); }
  root.add(rocks);
  return { root, terrain, coat, rocks };
};

// ---------------------------------------------------------------- DUST: drifting motes in the thick air (a particle system)
export type DustU = { uT: { value: number }; uK: { value: number } };
const buildDust = (dot: THREE.Texture) => {
  const r = rand(5861), N = 2600, pp = new Float32Array(N * 3), ps = new Float32Array(N);
  for (let i = 0; i < N; i++) { pp.set([(r() - 0.5) * 34, r() * 10, -24 + r() * 32], i * 3); ps[i] = 0.4 + r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pp, 3)); g.setAttribute("aS", new THREE.BufferAttribute(ps, 1));
  const u = { uT: { value: 0 }, uK: { value: 1 }, uMap: { value: dot } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aS; uniform float uT; varying float vK;
      void main() { vec3 p = position; p.x = mod(p.x + uT * (0.18 + 0.2 * aS) + 17.0, 34.0) - 17.0; p.y += sin(uT * 0.4 + aS * 13.0) * 0.3; p.z += cos(uT * 0.3 + aS * 9.0) * 0.3;
        vK = 0.5 + 0.5 * sin(uT * 0.8 + aS * 40.0); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = aS * 26.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uK; varying float vK; void main() { float a = texture2D(uMap, gl_PointCoord).a * (0.35 + 0.4 * vK) * uK; gl_FragColor = vec4(vec3(1.0, 0.78, 0.45) * a, a); }` }));
  pts.frustumCulled = false;
  return { root: pts, u: u as unknown as DustU };
};

// ---------------------------------------------------------------- the GLOBE (Venus from orbit), stars and the cloud deck to descend through
export type GlobeU = { uT: { value: number }; uSun: { value: THREE.Vector3 }; uHit: { value: THREE.Vector4 } };
const buildGlobe = (dot: THREE.Texture) => {
  const root = new THREE.Group(), u: GlobeU = { uT: { value: 0 }, uSun: { value: V(1, 0.3, 0.6).normalize() }, uHit: { value: new THREE.Vector4(0, 1, 0, 0) } };
  const body = new THREE.Mesh(new THREE.SphereGeometry(10, 128, 80), new THREE.ShaderMaterial({ uniforms: u as unknown as Record<string, THREE.IUniform>, fog: false,
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vP = position / 10.0; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; uniform vec3 uSun; uniform vec4 uHit; varying vec3 vN; varying vec3 vP; varying vec3 vW; ${GLSL_NOISE}
      void main() { float lat = asin(clamp(vP.y, -1.0, 1.0)), lon = atan(vP.z, vP.x);
        float v = fbm(vec2(lon * 2.0 + 1.6 * abs(lat) * 2.0 + uT * 0.01, lat * 6.0)) * 0.7 + fbm(vec2(lon * 6.0 + abs(lat) * 5.0, lat * 18.0)) * 0.3;
        vec3 c = mix(vec3(0.82, 0.66, 0.38), vec3(1.0, 0.92, 0.7), smoothstep(0.3, 0.75, v)); c = mix(c, vec3(0.9, 0.76, 0.5), smoothstep(0.7, 1.0, abs(lat) / 1.57) * 0.5);
        float l = dot(normalize(vN), normalize(uSun)); float lit = smoothstep(-0.25, 0.6, l);
        vec3 vv = normalize(cameraPosition - vW); float rim = pow(1.0 - max(dot(normalize(vN), vv), 0.0), 3.0);
        c = c * (0.06 + 1.05 * lit) + vec3(1.0, 0.8, 0.45) * rim * 0.5 * (0.3 + lit);
        float hd = acos(clamp(dot(normalize(vP), normalize(uHit.xyz)), -1.0, 1.0)); c += vec3(1.0, 0.85, 0.55) * uHit.w * (exp(-hd * hd * 900.0) * 1.6 + exp(-pow((hd - 0.03) * 70.0, 2.0)) * 0.8);
        gl_FragColor = vec4(c, 1.0); }` }));
  root.add(body);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(10.9, 64, 40), atmosphere("#ffc870", 2.4, 1.6)); root.add(atmo);
  const r = rand(5862), N = 2400, sp = new Float32Array(N * 3), ss = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), R = 200; sp.set([Math.sin(b) * Math.cos(a) * R, Math.cos(b) * R, Math.sin(b) * Math.sin(a) * R], i * 3); ss[i] = 0.4 + r() * r() * 2.2; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("aS", new THREE.BufferAttribute(ss, 1));
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: { uMap: { value: dot } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aS; varying float vS; void main() { vS = aS; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS * 3.2; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vS; void main() { float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(0.95, 0.92, 1.0) * a * (0.5 + 0.4 * vS), a); }` }));
  stars.frustumCulled = false; root.add(stars);
  return { root, u };
};
const cloudTex = () => dataTex(128, 128, (d) => { const n = noise3(31); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const rr = Math.hypot(x - 64, y - 64) / 64, v = n(x * 0.05, y * 0.05, 0.3, 4);
  const a = Math.max(0, Math.min(1, (1 - rr) * 1.6 * (0.45 + v))) ** 1.4; d.set([255, 255, 255, Math.round(255 * a)], (y * 128 + x) * 4); } }, false);
const buildCloudDeck = () => {
  const r = rand(5863), N = 900, pp = new Float32Array(N * 3), ps = new Float32Array(N), pc = new Float32Array(N);
  for (let i = 0; i < N; i++) { pp.set([(r() - 0.5) * 70, 26 + r() * 44, -40 + r() * 60], i * 3); ps[i] = 0.6 + r(); pc[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pp, 3)); g.setAttribute("aS", new THREE.BufferAttribute(ps, 1)); g.setAttribute("aC", new THREE.BufferAttribute(pc, 1));
  const u = { uMap: { value: cloudTex() }, uK: { value: 1 } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute float aS; attribute float aC; varying float vC; varying float vY; void main() { vC = aC; vY = position.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(900.0, aS * 5200.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uK; varying float vC; varying float vY; void main() { float a = texture2D(uMap, gl_PointCoord).a * 0.55 * uK;
      vec3 c = mix(vec3(0.86, 0.66, 0.38), vec3(1.0, 0.93, 0.74), clamp((vY - 26.0) / 44.0 + vC * 0.3, 0.0, 1.0)); gl_FragColor = vec4(c, a); }` }));
  pts.frustumCulled = false;
  return { root: pts, u };
};

// ---------------------------------------------------------------- the CRAFT (a generic conceptual radar orbiter) and its schematic beam
export type Craft = { root: THREE.Group; light: THREE.Mesh; beam: THREE.Mesh; beamU: { uT: { value: number }; uK: { value: number } }; dish: THREE.Object3D };
const buildCraft = (): Craft => {
  const root = new THREE.Group(), n = noise3(64);
  const foil = dataTex(128, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = 160 + 95 * n(x * 0.12, y * 0.12, 0.5, 3); d.set([v, v, v, 255], (y * 128 + x) * 4); } }, false);
  const bus = mesh(new RoundedBoxGeometry(0.62, 0.7, 0.56, 3, 0.04), pbr("#d9a440", 0.4, 1, { roughnessMap: foil, bumpMap: foil, bumpScale: 0.8 })); root.add(bus);
  const deck = mesh(new THREE.BoxGeometry(0.66, 0.05, 0.6), pbr("#c8c8cc", 0.35, 0.8)); deck.position.y = 0.37; root.add(deck);
  const dish = new THREE.Group(); dish.position.set(0, -0.42, 0); root.add(dish);
  const dg = new THREE.SphereGeometry(0.6, 48, 16, 0, TAU, Math.PI * 0.62, Math.PI * 0.38); const d = mesh(dg, pbr("#f2efe8", 0.4, 0.1, { side: THREE.DoubleSide })); d.position.y = 0.48; dish.add(d);
  const feed = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), pbr("#9a9a9e", 0.3, 0.9)); feed.position.y = -0.12; dish.add(feed);
  const cell = dataTex(64, 128, (dd) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const line = x % 16 < 1 || y % 16 < 1 ? 1 : 0; const v = line ? [150, 150, 160] : [24, 30, 58]; dd.set([...v, 255], (y * 64 + x) * 4); } });
  for (const sd of [-1, 1]) { const arm = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), pbr("#b0b0b4", 0.3, 0.9)); arm.rotation.z = Math.PI / 2; arm.position.set(sd * 0.55, 0.05, 0); root.add(arm);
    const wing = mesh(new THREE.BoxGeometry(1.5, 0.025, 0.62), pbr("#ffffff", 0.3, 0.6, { map: cell, clearcoat: 0.8 })); wing.position.set(sd * 1.55, 0.05, 0); root.add(wing); }
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), emissiveGlow("#ff9a40", 4)); light.position.set(0.24, 0.42, 0.24); root.add(light);
  const beamU = { uT: { value: 0 }, uK: { value: 0 } };
  const bg = new THREE.CylinderGeometry(0.25, 2.4, 1, 48, 24, true); bg.translate(0, -0.5, 0);
  const beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying float vY; varying vec3 vN; varying vec3 vW; void main() { vY = -position.y; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; uniform float uK; varying float vY; varying vec3 vN; varying vec3 vW;
      void main() { vec3 vv = normalize(cameraPosition - vW); float edge = 1.0 - abs(dot(normalize(vN), vv)); float band = pow(0.5 + 0.5 * sin((vY * 9.0 - uT * 5.0)), 10.0);
        float a = uK * (0.08 + 0.5 * band) * (0.35 + 0.65 * edge) * smoothstep(0.0, 0.08, vY) * (1.0 - smoothstep(0.85, 1.0, vY)); gl_FragColor = vec4(vec3(1.0, 0.84, 0.5) * a, a); }` }));
  beam.renderOrder = 8; beam.castShadow = false; dish.add(beam);
  return { root, light, beam, beamU, dish };
};

// ---------------------------------------------------------------- the RADAR map: SIMULATED from the terrain (dark plains, bright highest ground)
export const MAP = { x0: -30, x1: 30, z0: -60, z1: 0 };
export type Radar = { root: THREE.Group; u: { uScan: { value: number }; uHi: { value: number }; uT: { value: number }; uDim: { value: number } }; W: number; mapAt: (x: number, z: number) => THREE.Vector3 };
const buildRadar = (): Radar => {
  const NP = 384, n = noise3(91), r = rand(92), W = 2.3;
  const tex = dataTex(NP, NP, (d) => { for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) { const x = MAP.x0 + (MAP.x1 - MAP.x0) * (i / NP), z = MAP.z0 + (MAP.z1 - MAP.z0) * (j / NP), e = 0.18;
      const h = vH(x, z), hx = vH(x + e * 2, z) - vH(x - e * 2, z), hz = vH(x, z + e * 2) - vH(x, z - e * 2), facing = Math.max(0, Math.min(1, 0.5 + 1.1 * (hx * 0.7 + hz * 0.4)));
      let g = 0.1 + 0.4 * facing * facing + 0.1 * n(x * 0.6, z * 0.6, 0.5, 3) + 0.08 * (r() - 0.5) + 0.06 * sstep(0.5, 3, h);
      const hi = sstep(LINE - 0.9, LINE + 0.5, h + 3.2 * (n(x * 0.35, z * 0.35, 2.2, 3) - 0.5)); g += hi * (0.5 + 0.2 * (r() - 0.3));
      const v = Math.round(255 * Math.max(0, Math.min(1, g))); d.set([v, v, hi > 0.5 ? Math.min(255, v + 1) : v, Math.round(255 * hi)], ((NP - 1 - j) * NP + i) * 4); } }, false);
  const root = new THREE.Group(), u = { uScan: { value: 1 }, uHi: { value: 0 }, uT: { value: 0 }, uDim: { value: 1 } };
  const bezel = mesh(new RoundedBoxGeometry(W + 0.22, W + 0.22, 0.12, 4, 0.05), pbr("#26202a", 0.35, 0.6, { clearcoat: 1 })); bezel.position.z = -0.065; root.add(bezel);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.ShaderMaterial({ uniforms: { ...u, uMap: { value: tex } }, fog: false, toneMapped: false,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uScan; uniform float uHi; uniform float uT; uniform float uDim; varying vec2 vUv;
      void main() { vec4 t = texture2D(uMap, vUv); float g = t.r; float rev = step(1.0 - uScan, 1.0 - vUv.y);
        vec3 c = vec3(g) * (1.0 + uHi * 0.6 * t.a) + vec3(1.0, 0.8, 0.45) * uHi * t.a * 0.35 * (0.6 + 0.4 * sin(uT * 3.0));
        vec2 gr = abs(fract(vUv * 8.0) - 0.5); float grid = 1.0 - smoothstep(0.0, 0.012, min(gr.x, gr.y)); c += vec3(0.5, 0.42, 0.3) * grid * 0.12;
        float sl = exp(-pow((1.0 - vUv.y - (1.0 - uScan)) * 60.0, 2.0)) * step(0.001, uScan) * step(uScan, 0.999); c = c * rev + vec3(1.0, 0.85, 0.55) * sl * 1.4;
        c *= 0.95 * uDim; gl_FragColor = vec4(c, 1.0); }` }));
  scr.position.z = 0.002; root.add(scr);
  const mapAt = (x: number, z: number) => V(((x - MAP.x0) / (MAP.x1 - MAP.x0) - 0.5) * W, (0.5 - (z - MAP.z0) / (MAP.z1 - MAP.z0)) * W * -1, 0.01);
  return { root, u, W, mapAt };
};

// ---------------------------------------------------------------- the PROFILE diagram (a side-view cross-section of the same massif) and the condensation dots
export const PRO = { W: 5.6, H: 1.9, B: 0.55, D: 0.7 };
const PROF_N = 220;
const profY: number[] = []; let profMax = 1;
const initProfile = () => { if (profY.length) return; for (let i = 0; i <= PROF_N; i++) profY.push(vH(-30 + 60 * (i / PROF_N), MZ)); profMax = Math.max(...profY); };
/** the diagram's surface height (section-local, the base at y = 0) at diagram x (-W/2 .. W/2) */
export const proY = (x: number) => { initProfile(); const t = Math.max(0, Math.min(1, x / PRO.W + 0.5)) * PROF_N, i = Math.min(PROF_N - 1, Math.floor(t)), f = t - i;
  return PRO.B + Math.max(0, profY[i] * (1 - f) + profY[i + 1] * f) / profMax * PRO.H; };
export const proLineY = () => { initProfile(); return PRO.B + (LINE / profMax) * PRO.H; };
export type Profile = { root: THREE.Group; u: { uTh: { value: number }; uGlow: { value: number } } & CoatU; vapor: THREE.Points; setVapor: (f: number, start: number, k: number) => number; peakX: number };
const buildProfile = (dot: THREE.Texture): Profile => {
  initProfile(); const root = new THREE.Group(), sh = new THREE.Shape();
  sh.moveTo(-PRO.W / 2, 0); for (let i = 0; i <= PROF_N; i++) { const x = -PRO.W / 2 + PRO.W * (i / PROF_N); sh.lineTo(x, proY(x)); } sh.lineTo(PRO.W / 2, 0); sh.lineTo(-PRO.W / 2, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: PRO.D, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, steps: 1, curveSegments: 1 }); g.translate(0, 0, -PRO.D / 2);
  const u = { uTh: { value: 0 }, uGlow: { value: 0 }, ...coatU(proLineY(), 0.22) };
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82 });
  const top = PRO.B + PRO.H;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLP = transformed;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vLP; uniform float uTh; uniform float uGlow; uniform float uCoat; uniform float uLine; uniform float uSoft; uniform float uScale; uniform float uGlint;\n${GLSL_NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float hy = clamp(vLP.y / ${top.toFixed(3)}, 0.0, 1.0); float strata = 0.5 + 0.5 * sin(vLP.y * 26.0 + n2(vLP.xy * 3.0) * 3.0);
        vec3 rock = mix(vec3(0.36, 0.2, 0.13), vec3(0.62, 0.42, 0.24), smoothstep(0.1, 0.9, hy)) * (0.85 + 0.2 * strata);
        float tt = smoothstep(${PRO.B.toFixed(2)} / ${top.toFixed(3)}, 1.0, hy);
        vec3 therm = mix(vec3(1.0, 0.34, 0.08), vec3(0.86, 0.64, 0.34), tt);
        diffuseColor.rgb = mix(rock, therm * 0.8, uTh);
        vec2 cq = vec2(vLP.x * 4.0, vLP.z * 4.0 + vLP.y * 2.0); float cn = n2(cq * 1.3) * 0.6 + n2(cq * 5.0) * 0.4;
        float coat = uCoat * smoothstep(uLine - 0.04, uLine + 0.06, vLP.y + (cn - 0.5) * 0.08);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.2, 0.215) * (0.8 + 0.4 * n2(cq * 22.0)), coat * 0.9);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.4, coat);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.72, coat);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += therm * uTh * uGlow * 0.55 + vec3(1.0, 0.86, 0.62) * coat * step(0.985, h2(floor(cq * 30.0))) * 0.6 * uGlint;"); };
  m.customProgramCacheKey = () => "vfrostProfile";
  const body = mesh(g, m); root.add(body);
  const base = mesh(new RoundedBoxGeometry(PRO.W + 0.3, 0.1, PRO.D + 0.3, 3, 0.03), pbr("#2e2428", 0.4, 0.3, { clearcoat: 0.8 })); base.position.y = -0.05; root.add(base);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(PRO.W + 0.32, 0.012, PRO.D + 0.32), emissiveGlow("#ffb040", 2.2)); glow.position.y = -0.1; root.add(glow);
  // conceptual "molecule" dots: rise from the warm lowlands, settle on the cooler peak
  let peakX = 0, best = -1; for (let i = 0; i <= PROF_N; i++) { const x = -PRO.W / 2 + PRO.W * (i / PROF_N); if (proY(x) > best) { best = proY(x); peakX = x; } }
  const hiXs: number[] = []; for (let i = 0; i <= PROF_N; i++) { const x = -PRO.W / 2 + PRO.W * (i / PROF_N); if (proY(x) > proLineY() + 0.06) hiXs.push(x); }
  const r = rand(5864), N = 420, P = Array.from({ length: N }, () => { let x0 = (r() - 0.5) * PRO.W * 0.92; while (proY(x0) > PRO.B + 0.5) x0 = (r() - 0.5) * PRO.W * 0.92;
    return { x0, z0: (r() - 0.5) * PRO.D * 0.8, xt: hiXs[Math.floor(r() * hiXs.length)], zt: (r() - 0.5) * PRO.D * 0.85, b: r(), s: 0.6 + 0.6 * r(), w: r() * TAU }; });
  const pos = new Float32Array(N * 3), al = new Float32Array(N), sz = new Float32Array(N);
  const vg = new THREE.BufferGeometry(); vg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); vg.setAttribute("aA", new THREE.BufferAttribute(al, 1)); vg.setAttribute("aS", new THREE.BufferAttribute(sz, 1));
  const vapor = new THREE.Points(vg, new THREE.ShaderMaterial({ uniforms: { uMap: { value: dot } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute float aA; attribute float aS; varying float vA; void main() { vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS * 120.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; void main() { float a = texture2D(uMap, gl_PointCoord).a; float core = smoothstep(0.35, 0.75, a); gl_FragColor = vec4(mix(vec3(0.55, 0.56, 0.62), vec3(1.0, 0.9, 0.7), core) * (0.6 + 0.9 * core), a * vA); }` }));
  vapor.renderOrder = 9; vapor.frustumCulled = false; root.add(vapor);
  const setVapor = (f: number, start: number, k: number) => { let landed = 0;
    P.forEach((p, i) => { const born = start + p.b * 110, L = 62 + 24 * p.s, t = (f - born) / L;
      if (k <= 0.001 || t < 0) { pos.set([0, -9, 0], i * 3); al[i] = 0; sz[i] = 0; return; }
      const tt = Math.min(1, t), e = tt * tt * (3 - 2 * tt), y0 = proY(p.x0) + 0.03, yt = proY(p.xt) + 0.025;
      const x = p.x0 + (p.xt - p.x0) * e + 0.05 * Math.sin(f * 0.15 + p.w) * (1 - tt), y = y0 + (yt - y0) * e + 0.55 * Math.sin(Math.PI * tt) * (1 - 0.2 * p.s) + 0.03 * Math.sin(f * 0.21 + p.w) * (1 - tt), z = p.z0 + (p.zt - p.z0) * e;
      pos.set([x, y, z], i * 3); al[i] = k * Math.min(1, t * 4) * (tt >= 1 ? 0.75 : 1); sz[i] = p.s * (tt >= 1 ? 0.6 : 1); if (tt >= 1) landed++; });
    vg.attributes.position.needsUpdate = true; vg.attributes.aA.needsUpdate = true; vg.attributes.aS.needsUpdate = true; return landed / N; };
  setVapor(0, 0, 0);
  return { root, u, vapor, setVapor, peakX };
};

// ---------------------------------------------------------------- the SAMPLES (two stylised candidate minerals and a modelled coated rock)
export type Samples = { root: THREE.Group; galena: THREE.Group; bismuth: THREE.Group; rock: THREE.Group; rockCoat: CoatU; pedestals: THREE.Mesh[]; rings: THREE.Mesh[] };
export const PED = { galena: V(-0.56, 0, 0.42), bismuth: V(0.56, 0, 0.42), rock: V(0, 0, -0.5), h: 0.9 };
const buildSamples = (): Samples => {
  const root = new THREE.Group(), r = rand(5865), pedestals: THREE.Mesh[] = [], rings: THREE.Mesh[] = [];
  const pedM = pbr("#2c2428", 0.3, 0.2, { clearcoat: 1, clearcoatRoughness: 0.1 });
  for (const p of [PED.galena, PED.bismuth, PED.rock]) { const pd = mesh(new THREE.CylinderGeometry(0.27, 0.31, PED.h, 48), pedM); pd.position.set(p.x, PED.h / 2, p.z); root.add(pd); pedestals.push(pd);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.008, 8, 64), emissiveGlow("#ffb040", 2.6)); ring.rotation.x = Math.PI / 2; ring.position.set(p.x, PED.h + 0.002, p.z); root.add(ring); rings.push(ring); }
  const matrix = (seed: number, c: string) => { const m = mesh(rockGeo(seed, 3), pbr(c, 0.85)); m.scale.set(0.2, 0.12, 0.17); return m; };
  // a cubic cluster (stylised lead sulfide): intergrown cubes, lead-grey metallic
  const galena = new THREE.Group(); galena.position.set(PED.galena.x, PED.h, PED.galena.z); root.add(galena); galena.add(matrix(71, "#5a4a42"));
  const gm = pbr("#8e929a", 0.26, 1, { clearcoat: 0.3 });
  for (let i = 0; i < 9; i++) { const s = 0.07 + 0.1 * r(), c = mesh(new RoundedBoxGeometry(s, s, s, 2, s * 0.06), gm); c.position.set((r() - 0.5) * 0.24, 0.05 + s * 0.4 + r() * 0.06, (r() - 0.5) * 0.2); c.rotation.set(0.15 * (r() - 0.5), r() * 0.6, 0.15 * (r() - 0.5)); galena.add(c); }
  // a needle cluster (stylised bismuth sulfide): radiating thin prisms, grey metallic
  const bismuth = new THREE.Group(); bismuth.position.set(PED.bismuth.x, PED.h, PED.bismuth.z); root.add(bismuth); bismuth.add(matrix(72, "#544640"));
  const bm = pbr("#90909a", 0.3, 1, { clearcoat: 0.2 }), ng = new THREE.BoxGeometry(1, 1, 1); ng.translate(0, 0.5, 0);
  const NN = 34, needles = new THREE.InstancedMesh(ng, bm, NN), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < NN; i++) { const L = 0.16 + 0.24 * r(), w = 0.012 + 0.012 * r(); q.setFromEuler(e.set((r() - 0.5) * 1.3, r() * TAU, (r() - 0.5) * 1.3)); m4.compose(V((r() - 0.5) * 0.06, 0.06, (r() - 0.5) * 0.06), q, V(w, L, w)); needles.setMatrixAt(i, m4); }
  needles.castShadow = needles.receiveShadow = true; bismuth.add(needles);
  // a modelled Venus rock with a thin proposed coating on its top
  const rock = new THREE.Group(); rock.position.set(PED.rock.x, PED.h, PED.rock.z); root.add(rock);
  const rm = new THREE.MeshStandardMaterial({ color: "#7a4a32", roughness: 0.9 }), rockCoat = coatU(0.25, 0.25); coatPatch(rm, rockCoat, "vfrostRock");
  const rk = mesh(rockGeo(73, 4), rm); rk.scale.set(0.26, 0.42, 0.22); rk.position.y = 0.1; rock.add(rk);
  return { root, galena, bismuth, rock, rockCoat, pedestals, rings };
};

// ---------------------------------------------------------------- the DIORAMAS (Earth snow vs a Venus proposed coating)
export type WaterU = { uT: { value: number } };
const waterU: WaterU = { uT: { value: 0 } };
const waterMat = () => new THREE.ShaderMaterial({ uniforms: waterU as unknown as Record<string, THREE.IUniform>, fog: false,
  vertexShader: `uniform float uT; varying vec3 vW; varying vec2 vL; void main() { vec3 p = position; vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vL = position.xy; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uT; varying vec3 vW; varying vec2 vL;
    vec2 wav(vec2 p, vec2 d, float k, float s, float a) { float ph = dot(p, d) * k + uT * s; return d * cos(ph) * a * k; }
    void main() { vec2 p = vL; vec2 g = wav(p, normalize(vec2(1.0, 0.3)), 30.0, 1.4, 0.003) + wav(p, normalize(vec2(-0.4, 1.0)), 47.0, 2.0, 0.002) + wav(p, normalize(vec2(0.7, -0.8)), 71.0, 2.6, 0.001);
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); vec3 vv = normalize(cameraPosition - vW); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(n, vv), 0.0), 5.0);
      vec3 rd = reflect(-vv, n); vec3 sky = mix(vec3(0.75, 0.85, 0.95), vec3(0.3, 0.55, 0.85), pow(max(rd.y, 0.0), 0.6));
      vec3 c = mix(vec3(0.03, 0.16, 0.24), sky, fr); float sp = max(dot(rd, normalize(vec3(0.4, 0.8, 0.4))), 0.0); c += pow(sp, 300.0) * 6.0 * vec3(1.0, 0.95, 0.85);
      gl_FragColor = vec4(c, 1.0); }` });
const pineGeo = () => { const parts: THREE.BufferGeometry[] = [];
  const col = (g: THREE.BufferGeometry, c: THREE.Color) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
  const t = new THREE.CylinderGeometry(0.07, 0.11, 0.9, 7); t.translate(0, 0.45, 0); parts.push(col(t, new THREE.Color("#5a3e2c")));
  for (let k = 0; k < 4; k++) { const r = 0.85 - k * 0.17, h = 1.0 - k * 0.12, y = 0.55 + k * 0.62;
    const c = new THREE.ConeGeometry(r, h, 9); c.translate(0, y + h / 2, 0); parts.push(col(c, new THREE.Color("#1f6a44").offsetHSL(0, 0, k * 0.02)));
    const s = new THREE.ConeGeometry(r * 0.6, h * 0.42, 9); s.translate(0, y + h * 0.82, 0); parts.push(col(s, new THREE.Color("#f2f6ff"))); }
  return mergeGeometries(parts.map((g) => { g.deleteAttribute("uv"); const gg = g.index ? g.toNonIndexed() : g; gg.computeVertexNormals(); return gg; }))!; };
export type Dioramas = { root: THREE.Group; earth: THREE.Group; venus: THREE.Group; vCoat: CoatU; sway: { uT: { value: number } } };
export const DIO = { earth: V(-1.05, 0, 0), venus: V(1.05, 0, 0), h: 0.7, R: 0.9 };
const buildDioramas = (): Dioramas => {
  const root = new THREE.Group(), r = rand(5866), swayU = { uT: { value: 0 } };
  const mount = (seed: number, snowLine: number, earth: boolean) => { const g = new THREE.CircleGeometry(DIO.R * 0.98, 160, 0, TAU); g.rotateX(-Math.PI / 2);
    const sub = new THREE.PlaneGeometry(DIO.R * 2, DIO.R * 2, 180, 180); sub.rotateX(-Math.PI / 2); void g;
    const p = sub.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), n = noise3(seed), rg = noise3(seed + 1);
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const d = Math.hypot(x, z); if (d > DIO.R * 0.98) { x *= DIO.R * 0.98 / d; z *= DIO.R * 0.98 / d; }
      const dm = Math.hypot(x + 0.1, z + 0.1) / 0.75, b = sstep(1.05, 0.0, dm), rid = 1 - Math.abs(2 * rg(x * 2.4, 1.1, z * 2.4, 4) - 1);
      const y = 0.03 + 1.05 * Math.pow(b, 1.6) * (0.55 + 0.6 * rid) + 0.05 * (n(x * 5, 0.2, z * 5, 3) - 0.5); p.setXYZ(i, x, y, z);
      if (earth) c.set(y > snowLine + 0.05 * (n(x * 8, 2, z * 8, 2) - 0.5) ? "#f4f8ff" : y > 0.25 ? "#6a6a70" : "#4a6a3a");
      else c.set(y > 0.25 ? "#a8703e" : "#6e3e2a").offsetHSL(0, 0, 0.06 * (n(x * 9, 3, z * 9, 2) - 0.5));
      col.set([c.r, c.g, c.b], i * 3); }
    sub.computeVertexNormals(); sub.setAttribute("color", new THREE.BufferAttribute(col, 3)); return sub; };
  const plinth = (at: THREE.Vector3, glowC: string) => { const g = new THREE.Group(); g.position.copy(at); root.add(g);
    const base = mesh(new THREE.CylinderGeometry(DIO.R, DIO.R + 0.06, DIO.h, 64), pbr("#2c2428", 0.3, 0.2, { clearcoat: 1 })); base.position.y = DIO.h / 2; g.add(base);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(DIO.R + 0.005, 0.01, 8, 96), emissiveGlow(glowC, 2.6)); ring.rotation.x = Math.PI / 2; ring.position.y = DIO.h + 0.002; g.add(ring); return g; };
  // Earth: a snowy mountain, instanced pines, a little lake with a water shader
  const earth = plinth(DIO.earth, "#ffffff");
  const em = mesh(mount(5867, 0.62, true), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); em.position.y = DIO.h; earth.add(em);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(0.22, 48), waterMat()); lake.rotation.x = -Math.PI / 2; lake.position.set(0.48, DIO.h + 0.045, 0.42); earth.add(lake);
  const pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  pm.onBeforeCompile = (s) => { s.uniforms.uT = swayU.uT; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
    #ifdef USE_INSTANCING
    { vec3 ip = instanceMatrix[3].xyz; float h = max(position.y, 0.0); transformed.x += 0.01 * h * h * sin(uT * 1.2 + ip.x * 30.0 + ip.z * 20.0); }
    #endif`); }; pm.customProgramCacheKey = () => "vfrostPine";
  const NP = 150, pines = new THREE.InstancedMesh(pineGeo(), pm, NP), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), tc = new THREE.Color();
  let k = 0; while (k < NP) { const a = r() * TAU, d = 0.45 + 0.45 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (d > DIO.R * 0.93 || Math.hypot(x - 0.48, z - 0.42) < 0.26) continue;
    const s = 0.045 + 0.03 * r(); q.setFromAxisAngle(V(0, 1, 0), r() * TAU); m4.compose(V(x, DIO.h + 0.03, z), q, V(s, s * (0.9 + 0.4 * r()), s)); pines.setMatrixAt(k, m4); pines.setColorAt(k, tc.setHSL(0, 0, 0.8 + 0.3 * r())); k++; }
  pines.castShadow = pines.receiveShadow = true; earth.add(pines);
  // Venus: a hot ochre highland with a subtle grey proposed coating on its upper slopes
  const venus = plinth(DIO.venus, "#ffb040");
  const vm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }), vCoat = coatU(0.62, 0.08); coatPatch(vm, vCoat, "vfrostDio");
  const vmesh = mesh(mount(5868, 9, false), vm); vmesh.position.y = DIO.h; venus.add(vmesh);
  const NR = 40, rocks = new THREE.InstancedMesh(rockGeo(59, 2), pbr("#5c3a2a", 0.85), NR);
  for (let i = 0; i < NR; i++) { const a = r() * TAU, d = 0.55 + 0.38 * r(), s = 0.015 + 0.03 * r(); m4.compose(V(Math.cos(a) * d, DIO.h + 0.04, Math.sin(a) * d), q.setFromAxisAngle(V(0, 1, 0), r() * TAU), V(s, s, s)); rocks.setMatrixAt(i, m4); }
  rocks.castShadow = rocks.receiveShadow = true; venus.add(rocks);
  return { root, earth, venus, vCoat, sway: swayU };
};

// ---------------------------------------------------------------- the HOLO projector base (Mike appears as a virtual presenter on Venus)
export type Holo = { root: THREE.Group; disc: THREE.Mesh; cone: THREE.Mesh; u: { uT: { value: number }; uK: { value: number } } };
const buildHolo = (): Holo => {
  const root = new THREE.Group(), u = { uT: { value: 0 }, uK: { value: 1 } };
  const base = mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.06, 48), pbr("#3a3036", 0.3, 0.7, { clearcoat: 1 })); base.position.y = 0.03; root.add(base);
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 64), emissiveGlow("#7ff6ff", 2.4)); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.062; root.add(disc);
  const cg = new THREE.CylinderGeometry(0.42, 0.28, 1.5, 48, 12, true); cg.translate(0, 0.81, 0);
  const cone = new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying float vY; varying vec3 vN; varying vec3 vW; void main() { vY = position.y; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; uniform float uK; varying float vY; varying vec3 vN; varying vec3 vW;
      void main() { vec3 vv = normalize(cameraPosition - vW); float edge = 1.0 - abs(dot(normalize(vN), vv)); float sc = 0.75 + 0.25 * sin(vY * 60.0 - uT * 4.0);
        float a = uK * 0.16 * (1.0 - smoothstep(0.06, 1.55, vY)) * (0.4 + 0.6 * edge) * sc; gl_FragColor = vec4(vec3(0.5, 0.95, 1.0) * a, a); }` }));
  cone.renderOrder = 8; cone.castShadow = false; root.add(cone);
  return { root, disc, cone, u };
};

// ---------------------------------------------------------------- the STUDIO: a warm, dark gradient cyc and a floor
export type Studio = { root: THREE.Group; u: { uTop: { value: THREE.Color }; uBot: { value: THREE.Color } }; floor: THREE.Mesh };
const buildStudio = (): Studio => {
  const root = new THREE.Group(), u = { uTop: { value: new THREE.Color("#241a30") }, uBot: { value: new THREE.Color("#3e2a2a") } };
  const cyc = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, fog: false, depthWrite: false,
    vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uTop; uniform vec3 uBot; varying vec3 vP; void main() { vec3 d = normalize(vP); float t = clamp(d.y * 0.7 + 0.45, 0.0, 1.0); vec3 c = mix(uBot, uTop, t);
      c += vec3(0.5, 0.3, 0.12) * pow(max(dot(d, normalize(vec3(-0.5, 0.2, -0.8))), 0.0), 5.0) * 0.35; gl_FragColor = vec4(c, 1.0); }` }));
  cyc.renderOrder = -5; root.add(cyc);
  const floor = mesh(new THREE.CircleGeometry(20, 64), pbr("#1a1418", 0.55, 0, { clearcoat: 0.3 })); floor.rotation.x = -Math.PI / 2; root.add(floor);
  return { root, u, floor };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; top: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; warm: THREE.PointLight;
  mike: Mike; sky: { root: THREE.Mesh; u: SkyU }; venus: Venus; dust: { root: THREE.Points; u: DustU }; globe: { root: THREE.Group; u: GlobeU }; clouds: { root: THREE.Points; u: { uK: { value: number } } };
  craft: Craft; radar: Radar; profile: Profile; samples: Samples; dioramas: Dioramas; studio: Studio; holo: Holo; water: WaterU; setHolo: (k: number) => void };
export const VEN0 = V(0, 0, 300), SPACE0 = V(700, 0, 0), STUDIO0 = V(0, 0, -300);
export const PROFILE0 = STUDIO0.clone().add(V(0, 0.9, 0)), RADAR0 = STUDIO0.clone().add(V(-12, 1.75, 0)), SAMPLES0 = STUDIO0.clone().add(V(12, 0, 0)), DIO0 = STUDIO0.clone().add(V(0, 0, 12));
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#d9a060"), 20, 140); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10, x = g.attributes.position.getX(i) / 10;
      c.set(y > 0.5 ? "#e8c890" : y > 0 ? (x < -0.3 ? "#ffd8a0" : "#c89a68") : "#5a3a2a"); if (y > 0.2 && y < 0.35 && Math.abs(x) < 0.25) c.set("#ffffff"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight("#ffe0b0", 3.0); scene.add(key, key.target);
  softShadows(key, { size: 4, mapSize: 4096, far: 80 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.006;
  const rim = new THREE.DirectionalLight("#ffd090", 1.2); scene.add(rim, rim.target);
  const fill = new THREE.HemisphereLight("#ffd8a0", "#6a3a26", 0.9); scene.add(fill);
  const front = new THREE.DirectionalLight("#fff2e0", 0.5); scene.add(front, front.target);
  const top = new THREE.DirectionalLight("#ffffff", 0.8); scene.add(top, top.target);
  const warm = new THREE.PointLight("#ffb46a", 0, 8, 1.5); scene.add(warm);
  const dot = dotTexture();
  const sky = buildSky(); scene.add(sky.root);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const venus = buildVenus(), dust = buildDust(dot), globe = buildGlobe(dot), clouds = buildCloudDeck(), craft = buildCraft(), radar = buildRadar(), profile = buildProfile(dot), samples = buildSamples(), dioramas = buildDioramas(), studio = buildStudio(), holo = buildHolo();
  venus.root.position.copy(VEN0); dust.root.position.copy(VEN0); clouds.root.position.copy(VEN0); globe.root.position.copy(SPACE0); craft.root.position.copy(SPACE0).add(V(0, 13, 3));
  studio.root.position.copy(STUDIO0); radar.root.position.copy(RADAR0); profile.root.position.copy(PROFILE0); samples.root.position.copy(SAMPLES0); dioramas.root.position.copy(DIO0);
  scene.add(venus.root, dust.root, globe.root, clouds.root, craft.root, radar.root, profile.root, samples.root, dioramas.root, studio.root, holo.root);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  // the hologram look for Mike: translucent, glowing; the face screen's eyes stay bright
  const orig = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>(), holoM = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  mike.rig.root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m === mike.shadow) return; orig.set(m, m.material);
    const mk = (mt: THREE.Material) => { const c = mt.clone() as THREE.MeshPhysicalMaterial; if ((c as THREE.MeshPhysicalMaterial).isMeshStandardMaterial) { c.transparent = true; c.opacity = 0.62; c.emissive = new THREE.Color("#40d8e8"); c.emissiveIntensity = 0.55; c.depthWrite = true; } return c; };
    holoM.set(m, Array.isArray(m.material) ? m.material.map(mk) : mk(m.material)); });
  const setHolo = (k: number) => { const on = k > 0.5; for (const [m, mt] of orig) { m.material = on ? holoM.get(m)! : mt; m.castShadow = !on; } mike.shadow.visible = !on; };
  return { scene, key, rim, front, top, fill, fog, warm, mike, sky, venus, dust, globe, clouds, craft, radar, profile, samples, dioramas, studio, holo, water: waterU, setHolo };
};
export type Name = "mike" | "holo" | "sky" | "venus" | "dust" | "globe" | "clouds" | "craft" | "radar" | "profile" | "vapor" | "samples" | "dioramas" | "studio";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D[]> = { mike: [w.mike.rig.root], holo: [w.holo.root], sky: [w.sky.root], venus: [w.venus.root], dust: [w.dust.root], globe: [w.globe.root], clouds: [w.clouds.root],
    craft: [w.craft.root], radar: [w.radar.root], profile: [w.profile.root], vapor: [w.profile.vapor], samples: [w.samples.root], dioramas: [w.dioramas.root], studio: [w.studio.root] };
  for (const [k, os] of Object.entries(objs)) for (const o of os) o.visible = on.has(k);
  if (on.has("profile") && !on.has("vapor")) w.profile.vapor.visible = false;
};
