// THE WORLD of "The Sea Slug That Can Regrow Its Entire Body!", built entirely in code.
//
//   Water        an underwater sky dome that is also the WATER SHADER: the surface seen from below, with Snell's window
//                (the bright circle overhead), animated ripples on a virtual surface plane (parallax-correct), total
//                internal reflection outside the window, a golden sun, and a turquoise depth gradient; volumetric light
//                as additive shafts from the surface, plus the post chain's crepuscular rays and sun-phase haze.
//   Seabed       a noise-displaced sandy floor with ripples and a low algae-covered rock shelf; vertex colours, a
//                procedural normal map, and procedural CAUSTICS (a GLSL pattern injected into the PBR shader) that drift
//                across every lit, up-facing surface; instanced rocks (noise-displaced spheres).
//   Foliage      instanced algae turf (feathery green tufts, like the Bryopsis these slugs eat), sea-grass blades and tall
//                kelp ribbons, all swaying in a vertex shader seeded by each instance's position.
//   Slugs        a procedural Elysia sea slug (lofted body, two folded leaf-like parapodia with wavy margins, a small head
//                with two rolled rhinophores and tiny eyes) with a GROWTH parameter: 0 = the head alone with a smooth,
//                healed rear; 1 = the full slug. Two species looks: E. cf. marginata (emerald, orange-and-black margins)
//                and E. atroviridis (darker green, pale speckles). A shed-body variant (no head). A translucent "diagram"
//                material for the conceptual stages, and a soft symbolic heart icon.
//   Pod          Mike's fictional mini observation pod (the teal submarine), bubbles, marine snow (particle systems).
//   Diagrams     calendar cards, a tissue model with cells and green chloroplasts under sunlight, two explanatory icons
//                (food algae; sunlight on chloroplasts) on a holographic display.
// Every value that changes is set from the frame by set(); nothing reads a clock.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Env } from "./core";
import { softShadows, emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { buildSub, type Sub } from "./gsharkWorld";
import { noise3, dotTexture } from "./cleoWorld";
import { lin, sstep } from "./sandboxWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const linTex = (w: number, h: number, paint: (d: Uint8Array) => void, repeat = 1) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
const normalMap = (S: number, h: (x: number, y: number) => number, k: number, repeat = 1) => {
  const H = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = h(x / S, y / S);
  return linTex(S, S, (d) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const hx = H[y * S + ((x + 1) % S)] - H[y * S + ((x + S - 1) % S)], hy = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x];
    const n = V(-hx * k, -hy * k, 1).normalize(), i = (y * S + x) * 4; d[i] = Math.round((n.x * 0.5 + 0.5) * 255); d[i + 1] = Math.round((n.y * 0.5 + 0.5) * 255); d[i + 2] = Math.round((n.z * 0.5 + 0.5) * 255); d[i + 3] = 255; } }, repeat);
};
const tileNoise = (seed: number, f: number) => { const n = noise3(seed); return (x: number, y: number) => {
  const a = n(x * f, y * f, 0.5, 4), b = n((x - 1) * f, y * f, 0.5, 4), c = n(x * f, (y - 1) * f, 0.5, 4), d = n((x - 1) * f, (y - 1) * f, 0.5, 4);
  return (a * (1 - x) + b * x) * (1 - y) + (c * (1 - x) + d * x) * y; }; };

/** the surface height above the seabed, and the sun's direction (high, slightly toward -z) */
export const SURF = 9;
export const SUN = V(0.18, 0.95, -0.25).normalize();

// ---------------------------------------------------------------- shared water uniforms and the caustic pattern
export const WU = { uT: { value: 0 }, uCaus: { value: 1 }, uCausC: { value: new THREE.Color(1.0, 0.93, 0.7) } };
const CAUS = `float causticF(vec2 uv, float t) {
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0; vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < 4; n++) { float tt = t * (1.0 - (3.5 / float(n + 1))); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten))); }
  c /= 4.0; c = 1.17 - pow(c, 1.4); return pow(abs(c), 8.0); }`;
/** inject drifting caustics (and an optional sway for foliage) into a PBR material */
const aquatic = <M extends THREE.MeshStandardMaterial>(m: M, sway = 0, caus = 1): M => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = WU.uT; s.uniforms.uCaus = WU.uCaus; s.uniforms.uCausC = WU.uCausC; s.uniforms.uSway = { value: sway }; s.uniforms.uCK = { value: caus };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT; uniform float uSway; varying vec3 vWP; varying vec3 vWN;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        { vec3 ip = vec3(0.0);
          #ifdef USE_INSTANCING
          ip = instanceMatrix[3].xyz;
          #endif
          float hg = max(position.y, 0.0);
          transformed.x += uSway * hg * hg * sin(uT * 1.3 + ip.x * 1.7 + ip.z * 1.1);
          transformed.z += uSway * hg * hg * 0.6 * cos(uT * 1.1 + ip.x * 0.9 - ip.z * 1.3); }`)
      .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
        { vec4 wq = vec4(transformed, 1.0); vec3 wn = objectNormal;
          #ifdef USE_INSTANCING
          wq = instanceMatrix * wq; wn = mat3(instanceMatrix) * wn;
          #endif
          vWP = (modelMatrix * wq).xyz; vWN = normalize(mat3(modelMatrix) * wn); }`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uT; uniform float uCaus; uniform float uCK; uniform vec3 uCausC; varying vec3 vWP; varying vec3 vWN;\n" + CAUS)
      .replace("#include <opaque_fragment>", `{ float cz = causticF(vWP.xz * 0.42 + vec2(0.13, 0.07) * uT, uT * 0.9) * 0.65 + causticF(vWP.xz * 0.27 + 1.7, uT * 0.7) * 0.55;
          outgoingLight += diffuseColor.rgb * uCausC * (uCaus * uCK * cz * smoothstep(-0.1, 0.9, abs(vWN.y) * sign(vWN.y + 0.3))); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `aquatic:${sway}:${caus}`;
  return m;
};

// ---------------------------------------------------------------- the water (sky dome seen from below)
export type WaterU = { uSun: { value: THREE.Vector3 }; uCamP: { value: THREE.Vector3 }; uT: { value: number }; uSurf: { value: number }; uExp: { value: number } };
const waterDome = (U: WaterU) => new THREE.ShaderMaterial({ depthWrite: false, side: THREE.BackSide, uniforms: U as unknown as Record<string, THREE.IUniform>,
  vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: `uniform vec3 uSun, uCamP; uniform float uT, uSurf, uExp; varying vec3 vD; ${CAUS}
    void main() { vec3 d = normalize(vD); float y = d.y;
      vec3 deep = vec3(0.004, 0.05, 0.075), mid = vec3(0.02, 0.2, 0.25), up = vec3(0.07, 0.42, 0.46);
      vec3 c = mix(deep, mid, smoothstep(-0.5, 0.1, y)); c = mix(c, up, smoothstep(0.05, 0.6, y));
      if (y > 0.01) { float tt = (uSurf - uCamP.y) / y; vec2 p = uCamP.xz + d.xz * tt;
        float rip = causticF(p * 0.09, uT * 0.6) * 0.6 + causticF(p * 0.05 + 3.1, uT * 0.45) * 0.5;
        float win = smoothstep(0.6, 0.76, y);                         // Snell's window: about 48.6 degrees from straight up
        vec3 bright = vec3(0.45, 0.85, 0.9) * 0.85;
        c = mix(c, bright * (0.55 + 0.9 * rip), win) + mix(vec3(0.04, 0.24, 0.26), vec3(0.35, 0.6, 0.6), win) * rip * 0.35 * smoothstep(0.02, 0.35, y); }
      float mu = max(dot(d, uSun), 0.0);
      c += vec3(1.0, 0.9, 0.62) * (pow(mu, 80.0) * 4.0 + pow(mu, 9.0) * 0.45) * smoothstep(0.3, 0.75, y);
      gl_FragColor = vec4(c * uExp, 1.0); }` });
const beamMat = () => new THREE.ShaderMaterial({ uniforms: { uK: { value: 0.3 }, uC: { value: new THREE.Color("#ffeec0") }, uT: WU.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform float uK, uT; uniform vec3 uC; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); float fl = 0.7 + 0.3 * sin(uT * 0.8 + vUv.x * 18.0); float a = pow(vUv.y, 1.3) * e * uK * fl; gl_FragColor = vec4(uC * a, a); }" });

// ---------------------------------------------------------------- the seabed
const fN = noise3(5301), fR = noise3(5302);
export const floorH = (x: number, z: number) => {
  const r = Math.hypot(x, z);
  const ripples = 0.012 * Math.sin(x * 9 + z * 2 + fN(x * 0.5, z * 0.5, 0, 2) * 6) * sstep(0.8, 2.5, r);
  const dunes = 0.4 * (fN(x * 0.12 + 5, z * 0.12, 1, 4) - 0.5) * sstep(1.5, 6, r);
  const shelf = 0.1 * Math.exp(-(x * x + z * z) / 4);
  const far = sstep(8, 30, r) * 3 * (fN(x * 0.04, z * 0.04, 3, 3) - 0.3);
  return dunes + shelf + ripples + far + 0.012 * (fN(x * 3, z * 3, 7, 2) - 0.5);
};
const SAND_N = normalMap(256, tileNoise(5303, 14), 5, 30);
const rockGeo = (seed: number, detail = 1) => { const g = new THREE.SphereGeometry(1, 10 + detail * 8, 7 + detail * 5), p = g.attributes.position as THREE.BufferAttribute, n = noise3(seed);
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = 0.72 + 0.55 * n(v.x * 1.6 + 3, v.y * 1.6, v.z * 1.6, 3); v.multiplyScalar(k); if (v.y < -0.25) v.y = -0.25 - (v.y + 0.25) * 0.2; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g; };
/** a blade: a tapered, curved strip with its base at the origin (y up) */
const bladeGeo = (w: number, h: number, bend: number, seg = 6, wavy = 0) => {
  const g = new THREE.PlaneGeometry(w, h, 1, seg); g.translate(0, h / 2, 0); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = y / h; p.setX(i, p.getX(i) * (1 - 0.85 * t) * (1 + wavy * Math.sin(t * 20)) + bend * t * t); p.setZ(i, bend * 0.3 * t * t); }
  g.computeVertexNormals(); return g; };
/** a feathery algal tuft: blades fanned around the base, leaning out */
const tuftGeo = (seed: number) => { const r = rand(seed), parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) { const b = bladeGeo(0.022, 0.09 + r() * 0.08, 0.02 + r() * 0.03, 5, 0.25); b.rotateZ(-(0.2 + r() * 0.5)); b.rotateY((i / 9) * TAU + r() * 0.4); parts.push(b); }
  return mergeGeometries(parts); };

export type Seabed = { root: THREE.Group; ground: THREE.Mesh; rocks: THREE.InstancedMesh; turf: THREE.InstancedMesh; grass: THREE.InstancedMesh; kelp: THREE.InstancedMesh; beams: THREE.Mesh[]; snow: THREE.Points;
  set: (f: number, focus: THREE.Vector3) => void };
const buildSeabed = (dot: THREE.Texture): Seabed => {
  const root = new THREE.Group(), r = rand(5350);
  const S = 300, gg = new THREE.PlaneGeometry(90, 90, S, S); gg.rotateX(-Math.PI / 2);
  { const p = gg.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color(), cn = noise3(5304);
    const sand = lin("#d6b98a"), dark = lin("#a88a62"), alg = lin("#4f9a3e"), rock = lin("#7c746a");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = floorH(x, z); p.setY(i, y); const rr = Math.hypot(x, z);
      c.copy(sand).lerp(dark, sstep(0.4, 0.75, cn(x * 0.3, z * 0.3, 0.2, 4)) * 0.7).lerp(rock, sstep(0.6, 0.78, cn(x * 0.15, z * 0.15, 4.4, 3)) * 0.6)
        .lerp(alg, sstep(0.42, 0.62, cn(x * 0.8, z * 0.8, 9.3, 3)) * (1 - sstep(2.5, 6, rr)) * 0.7 + 0.22 * Math.exp(-(x * x + z * z) / 2.5));
      col.set([c.r, c.g, c.b], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals(); }
  const ground = mesh(gg, aquatic(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, normalMap: SAND_N, normalScale: new THREE.Vector2(0.6, 0.6) }))); ground.castShadow = false; root.add(ground);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  // rocks
  const rocks = new THREE.InstancedMesh(rockGeo(5305, 2), aquatic(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8, normalMap: SAND_N, normalScale: new THREE.Vector2(0.8, 0.8) })), 700);
  for (let i = 0; i < 700; i++) { const a = r() * TAU, d = 1.6 + Math.pow(r(), 1.3) * 26, x = Math.cos(a) * d, z = Math.sin(a) * d, s = (0.06 + Math.pow(r(), 2) * 0.5) * (0.6 + d / 14);
    e.set(r() * TAU, r() * TAU, r() * TAU); q.setFromEuler(e); m4.compose(V(x, floorH(x, z) + s * 0.05, z), q, V(s * (0.8 + r() * 0.6), s * (0.5 + r() * 0.4), s * (0.8 + r() * 0.6))); rocks.setMatrixAt(i, m4);
    c.set(r() < 0.4 ? "#6f6a60" : r() < 0.7 ? "#8a7a62" : "#5f7a4a").multiplyScalar(0.8 + 0.3 * r()); rocks.setColorAt(i, c); }
  root.add(rocks);
  // algae turf (feathery tufts), dense around the slugs' rock shelf; short in the lane they crawl along
  const NT = 5200, turf = new THREE.InstancedMesh(tuftGeo(5306), aquatic(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.55, side: THREE.DoubleSide }), 2.2, 0.8), NT);
  for (let i = 0; i < NT; i++) { const a = r() * TAU, d = 0.12 + Math.pow(r(), 0.8) * 4.5, x = Math.cos(a) * d * 1.3, z = Math.sin(a) * d;
    const lane = z > -0.4 && z < 1.9 && Math.abs(x) < 2.2 ? 0.3 + 0.7 * sstep(1.6, 2.2, Math.abs(x)) : 1;
    const s = (0.32 + r() * 0.42) * lane * (1 - 0.3 * sstep(2.5, 5, d)); q.setFromEuler(e.set(0, r() * TAU, 0)); m4.compose(V(x, floorH(x, z) - 0.005, z), q, V(s, s * (0.8 + r() * 0.5), s)); turf.setMatrixAt(i, m4);
    c.set(r() < 0.45 ? "#5fc24a" : r() < 0.75 ? "#8bd84a" : "#2f9a48").multiplyScalar(0.75 + 0.35 * r()); turf.setColorAt(i, c); }
  turf.castShadow = false; root.add(turf);
  // sea grass
  const NG = 7000, grass = new THREE.InstancedMesh(bladeGeo(0.03, 1, 0.12, 6), aquatic(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, side: THREE.DoubleSide }), 0.28, 0.6), NG);
  for (let i = 0; i < NG; i++) { const a = r() * TAU, d = 2.4 + Math.pow(r(), 1.1) * 13, x = Math.cos(a) * d, z = Math.sin(a) * d - 2, h = 0.22 + r() * 0.4, out = Math.hypot(x, z) < 3.4 || Math.hypot(x, z - 1.1) < 3.4 || Math.hypot(x, z - 5.2) < 2.5;
    q.setFromEuler(e.set(0, r() * TAU, (r() - 0.5) * 0.3)); m4.compose(V(x, floorH(x, z) - (out ? 60 : 0.01), z), q, V(1, h, 1)); grass.setMatrixAt(i, m4);
    c.set(r() < 0.5 ? "#4aa04a" : "#79b840").multiplyScalar(0.7 + 0.3 * r()); grass.setColorAt(i, c); }
  grass.castShadow = false; root.add(grass);
  // kelp ribbons, mostly behind
  const NK = 170, kelp = new THREE.InstancedMesh(bladeGeo(0.18, 1, 0.25, 14, 0.12), aquatic(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5, side: THREE.DoubleSide }), 0.06, 0.5), NK);
  for (let i = 0; i < NK; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.6, d = 5 + r() * 18, x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d, h = 1.8 + r() * 3.2;
    q.setFromEuler(e.set(0, r() * TAU, 0)); m4.compose(V(x, floorH(x, z) - 0.05, z), q, V(1, h, 1)); kelp.setMatrixAt(i, m4);
    c.set(r() < 0.5 ? "#7a8a2a" : "#5e7a24").multiplyScalar(0.7 + 0.3 * r()); kelp.setColorAt(i, c); }
  root.add(kelp);
  // light shafts
  const bm = beamMat(), beams: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.25 + r() * 0.3, 0.8 + r() * 0.7, 14, 24, 1, true), bm); b.position.set(-7 + i * 1.8 + r(), SURF - 6.5, -2 - r() * 7);
    b.rotation.set(0.25, 0, -0.18 + (r() - 0.5) * 0.15); b.castShadow = false; b.receiveShadow = false; root.add(b); beams.push(b); }
  // marine snow (wraps around the focus)
  const NS = 1800, sp = new Float32Array(NS * 3), ph = new Float32Array(NS); for (let i = 0; i < NS; i++) { sp.set([(r() - 0.5) * 8, (r() - 0.5) * 8, (r() - 0.5) * 8], i * 3); ph[i] = r(); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
  const snowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uMap: { value: dot }, uC: { value: V(0, 0, 0) } },
    vertexShader: `attribute float aPh; uniform float uT; uniform vec3 uC; varying float vA;
      void main() { vec3 p = position + vec3(sin(uT * 0.011 + aPh * 6.3) * 0.3, -uT * 0.006, cos(uT * 0.009 + aPh * 4.1) * 0.3); p = uC + mod(p - uC + 4.0, 8.0) - 4.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 38.0 * (0.3 + 0.7 * fract(aPh * 7.7)) / -mv.z; vA = 0.35 + 0.4 * fract(aPh * 13.1); }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; void main() { float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(0.75, 0.95, 0.9) * a * vA, a); }` });
  const snow = new THREE.Points(sg, snowM); snow.frustumCulled = false; root.add(snow);
  return { root, ground, rocks, turf, grass, kelp, beams, snow, set: (f, focus) => { snowM.uniforms.uT.value = f; (snowM.uniforms.uC.value as THREE.Vector3).copy(focus); } };
};

// ---------------------------------------------------------------- the sea slug (Elysia), growth 0..1
export type SlugKind = "marginata" | "atroviridis";
export type SlugSet = { f: number; g: number; crawl?: number; holo?: number; heart?: number; dull?: number; open?: number };
export type Slug = { root: THREE.Group; body: THREE.Mesh; wings: THREE.Mesh[]; head: THREE.Group; heart: THREE.Mesh; length: (g: number) => number; set: (o: SlugSet) => void };
const LH = 0.28, LB = 0.72;                                                  // head and body lengths of the full slug (units)
const holoMat = (c = "#7dffd2", k = 1) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  uniforms: { uC: { value: new THREE.Color(c) }, uK: { value: k } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 uC; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float fr = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = (0.12 + 0.9 * pow(fr, 2.2)) * uK; gl_FragColor = vec4(uC * a * 1.6, a); }" });
const heartShape = () => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.15, -0.3, -0.55, -0.05, -0.5, 0.25); s.bezierCurveTo(-0.45, 0.55, -0.1, 0.6, 0, 0.32); s.bezierCurveTo(0.1, 0.6, 0.45, 0.55, 0.5, 0.25); s.bezierCurveTo(0.55, -0.05, 0.15, -0.3, 0, -0.5); return s; };
export const heartGeo = () => { const g = new THREE.ExtrudeGeometry(heartShape(), { depth: 0.18, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 4, curveSegments: 24 }); g.center(); return g; };
export const makeSlug = (kind: SlugKind, shed = false): Slug => {
  const root = new THREE.Group(), cn = noise3(kind === "marginata" ? 5401 : 5402);
  const PAL = kind === "marginata"
    ? { body: lin("#44cc5e"), back: lin("#86e46e"), foot: lin("#c2eea0"), wing: lin("#3cc458"), vein: lin("#22843a"), m1: lin("#f2a23a"), m2: lin("#14180f"), spot: lin("#dff7c8") }
    : { body: lin("#2c9446"), back: lin("#46a84e"), foot: lin("#9ad08a"), wing: lin("#2a8a44"), vein: lin("#18602c"), m1: lin("#d8ecc0"), m2: lin("#1f5a2a"), spot: lin("#e8f8de") };
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color("#c8ffb0"), side: THREE.DoubleSide,
    emissive: new THREE.Color("#1a6a24"), emissiveIntensity: 0.45 });
  const holo = holoMat("#7dffd2", 1), dullC = new THREE.Color();
  // the body: a lofted tube along x (head toward +x); rings of NT points
  const NS = 120, NT = 36, bodyG = new THREE.BufferGeometry(), bp = new Float32Array(NS * NT * 3), bc = new Float32Array(NS * NT * 3), idx: number[] = [];
  for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NT; j++) { const a = i * NT + j, b = i * NT + ((j + 1) % NT), c = (i + 1) * NT + j, d = (i + 1) * NT + ((j + 1) % NT); idx.push(a, c, b, b, c, d); }
  bodyG.setIndex(idx); bodyG.setAttribute("position", new THREE.BufferAttribute(bp, 3)); bodyG.setAttribute("color", new THREE.BufferAttribute(bc, 3));
  const body = mesh(bodyG, mat); root.add(body);
  // the parapodia: two sheets over the body section
  const NI = 70, NJ = 14, wings: THREE.Mesh[] = [];
  const wingIdx: number[] = []; for (let i = 0; i < NI - 1; i++) for (let j = 0; j < NJ - 1; j++) { const a = i * NJ + j, b = a + 1, c = a + NJ, d = c + 1; wingIdx.push(a, c, b, b, c, d); }
  for (const side of [-1, 1]) { const g = new THREE.BufferGeometry(); g.setIndex(wingIdx); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NI * NJ * 3), 3)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(NI * NJ * 3), 3));
    const w = mesh(g, mat); w.userData.side = side; root.add(w); wings.push(w); }
  const cap = (d: number, R: number) => (d >= R ? 1 : d <= 0 ? 0 : Math.sqrt(1 - (1 - d / R) ** 2));
  const prof = (x: number, Lb: number, hasHead: boolean) => {
    const v = Lb > 1e-4 ? clamp(-x / Lb) : 0;
    let W = x >= 0 ? 0.085 + 0.008 * Math.sin((x / LH) * Math.PI) : 0.085 * (1 - 0.82 * v ** 2.2) * (1 + 0.12 * Math.sin(v * Math.PI));
    if (hasHead) W *= cap(LH - x, 0.11); else W *= cap(-x, 0.08);
    W *= cap(x + Lb, Lb > 0.3 ? 0.05 : 0.085);
    if (hasHead && Lb > 0.05 && x < 0.03 && x > -0.06) W *= 1 - 0.1 * Math.exp(-((x + 0.01) ** 2) / 0.0006) * sstep(0.05, 0.3, Lb);
    const H = W * 0.78; return { W, H, cy: H * 0.72 };
  };
  const headG = new THREE.Group(); root.add(headG);
  if (!shed) {
    const rhinoM = mat, eyeM = new THREE.MeshPhysicalMaterial({ color: "#05080a", roughness: 0.15, clearcoat: 1 });
    for (const s of [-1, 1]) {
      const pts = [V(0, 0, 0), V(0.02, 0.04, 0.01 * s), V(0.05, 0.075, 0.025 * s), V(0.085, 0.09, 0.04 * s)];
      const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.016, 12, false), p = tg.attributes.position as THREE.BufferAttribute, uvA = tg.attributes.uv as THREE.BufferAttribute;
      const col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = uvA.getX(i), k = 1 - 0.55 * t; const base = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)); const ctr = new THREE.CatmullRomCurve3(pts).getPoint(t);
        p.setXYZ(i, ctr.x + (base.x - ctr.x) * k, ctr.y + (base.y - ctr.y) * k, ctr.z + (base.z - ctr.z) * k); const cc = PAL.body.clone().lerp(PAL.vein, t * 0.6); col.set([cc.r, cc.g, cc.b], i * 3); }
      tg.setAttribute("color", new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
      const rh = mesh(tg, rhinoM); rh.name = "rhino"; rh.position.set(LH * 0.72, 0, 0.032 * s); headG.add(rh);
      const eye = mesh(new THREE.SphereGeometry(0.009, 12, 8), eyeM); eye.position.set(LH * 0.5, 0, 0.04 * s); eye.name = "eye"; headG.add(eye);
    }
  }
  const heart = new THREE.Mesh(heartGeo(), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff6a8a").multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }));
  heart.scale.setScalar(0.06); heart.renderOrder = 5; root.add(heart);
  const length = (g: number) => (shed ? LB : LH + LB * g);
  const set = (o: SlugSet) => {
    const g = shed ? 1 : clamp(o.g), Lb = shed ? LB : LB * g, hasHead = !shed, x0 = -Lb, x1 = hasHead ? LH : 0, f = o.f, crawl = o.crawl ?? 0, open = o.open ?? 0;
    const wave = (x: number) => 0.006 * crawl * Math.sin(x * 14 - f * 0.25);
    const col = new THREE.Color();
    for (let i = 0; i < NS; i++) { const x = x0 + ((x1 - x0) * i) / (NS - 1), { W, H, cy } = prof(x, Lb, hasHead), lift = wave(x);
      for (let j = 0; j < NT; j++) { const th = (j / NT) * TAU, sn = Math.sin(th), cs = Math.cos(th), k = (i * NT + j) * 3;
        bp[k] = x; bp[k + 1] = cy + lift + H * (sn < 0 ? sn * 0.32 : sn); bp[k + 2] = W * cs * (sn < 0 ? 1.04 : 1);
        const top = clamp(sn), n = cn(x * 40, th * 3, 0.3, 2);
        col.copy(PAL.body).lerp(PAL.back, top * 0.6).lerp(PAL.foot, clamp(-sn) * 0.8);
        if (n > 0.72 && sn > -0.2) col.lerp(PAL.spot, 0.75);
        bc[k] = col.r; bc[k + 1] = col.g; bc[k + 2] = col.b; } }
    bodyG.attributes.position.needsUpdate = true; bodyG.attributes.color.needsUpdate = true; bodyG.computeVertexNormals(); bodyG.computeBoundingSphere();
    // wings: from the body's flank up and over the back, folding in; a wavy margin; they grow with the body
    const wa = x0 + Lb * 0.03, wb = hasHead ? -0.035 : -0.02, wl = wb - wa, Pk = 0.27 * sstep(0.08, 1, g) + 0.02;
    for (const wm of wings) { const s = wm.userData.side as number, g2 = wm.geometry as THREE.BufferGeometry, wp = g2.attributes.position as THREE.BufferAttribute, wc = g2.attributes.color as THREE.BufferAttribute;
      for (let i = 0; i < NI; i++) { const x = wa + (wl * i) / (NI - 1), u = i / (NI - 1), { W, H, cy } = prof(x, Lb, hasHead), lift = wave(x);
        const env = Math.pow(Math.sin(Math.PI * clamp(u * 0.97 + 0.015)), 0.75) * (1 - 0.25 * u), Hw = Pk * env * (1 + 0.04 * Math.sin(u * 23 + (s > 0 ? 0 : 1.3)));
        for (let j = 0; j < NJ; j++) { const t = j / (NJ - 1), k = i * NJ + j;
          const flare = 0.68 + 0.25 * open + 0.06 * Math.sin(f * 0.05 + u * 3);
          const z = s * (W * 0.92 + Hw * flare * Math.sin(Math.PI * t * 0.92) - W * 0.75 * t * t + Hw * 0.13 * Math.sin(x * 48 + s) * t ** 2.5);
          const y = cy + lift + H * 0.15 + Hw * (1 - (1 - t) ** 1.7) * 0.92 + Hw * 0.11 * Math.cos(x * 48 + s * 0.7) * t ** 2.5;
          wp.setXYZ(k, x, y, z);
          const vein = Math.pow(Math.abs(Math.sin(x * 95 + t * 5 + Math.sin(x * 30) * 0.8)), 14) * (1 - t) * 0.7;
          col.copy(PAL.wing).lerp(PAL.back, 0.35 * t).lerp(PAL.vein, vein);
          if (cn(x * 55, t * 9, s * 2.1, 2) > 0.74) col.lerp(PAL.spot, 0.55);
          if (t > 0.86) col.copy(PAL.m1).lerp(PAL.m2, sstep(0.93, 0.99, t));
          wc.setXYZ(k, col.r, col.g, col.b); } }
      wp.needsUpdate = true; wc.needsUpdate = true; g2.computeVertexNormals(); g2.computeBoundingSphere(); wm.visible = Pk > 0.025; }
    // the head's top (rhinophores and eyes ride on it), the heart behind the head
    if (hasHead) { const ph = prof(LH * 0.72, Lb, true), pe = prof(LH * 0.5, Lb, true);
      headG.children.forEach((c) => { if (c.name === "rhino") { c.position.y = ph.cy + ph.H * 0.85; c.rotation.set(0, 0, 0.1 * Math.sin(f * 0.09 + c.position.z * 50) * (0.4 + crawl)); }
        if (c.name === "eye") c.position.y = pe.cy + pe.H * 0.82; }); }
    const hx = hasHead ? -0.06 : -0.08, phh = prof(hx, Lb, hasHead), hk = o.heart ?? 0;
    heart.position.set(hx, phh.cy + 0.01, 0); heart.rotation.set(0, Math.PI / 2, 0); heart.scale.setScalar(Math.max(1e-4, 0.07 * hk * (1 + 0.08 * Math.sin(f * 0.5)))); heart.visible = hk > 0.01;
    const isHolo = o.holo !== undefined, hl = o.holo ?? 0;
    const m = isHolo ? holo : mat; body.material = m; wings.forEach((w) => (w.material = m)); headG.traverse((c) => { if ((c as THREE.Mesh).isMesh && c.name === "rhino") (c as THREE.Mesh).material = m; if (c.name === "eye") c.visible = !isHolo; });
    holo.uniforms.uK.value = hl; root.visible = root.visible && (!isHolo || hl > 0.01);
    (heart.material as THREE.MeshBasicMaterial).opacity = 0.95 * (isHolo ? Math.min(1, hl * 1.5) : 1);
    body.castShadow = !isHolo; wings.forEach((w) => (w.castShadow = !isHolo));
    const dl = o.dull ?? 0; mat.color.copy(dullC.setRGB(1, 1, 1).lerp(new THREE.Color(0.62, 0.66, 0.62), dl)); mat.emissiveIntensity = 0.45 * (1 - dl);
  };
  set({ f: 0, g: 1 });
  return { root, body, wings, head: headG, heart, length, set };
};

// ---------------------------------------------------------------- props: calendar cards, tissue model, icons, a holo display
export type Cards = { root: THREE.Group; cards: THREE.Mesh[]; set: (k: number) => void };
const buildCards = (): Cards => {
  const root = new THREE.Group(), cards: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.MeshPhysicalMaterial({ color: "#eaf6f2", roughness: 0.4, clearcoat: 0.6, emissive: new THREE.Color("#7dffd2"), emissiveIntensity: 0 });
    const c = mesh(new THREE.BoxGeometry(0.16, 0.2, 0.02), m); c.position.set((i - 3) * 0.2, 0, 0); root.add(c); cards.push(c);
    const tab = mesh(new THREE.BoxGeometry(0.16, 0.04, 0.025), new THREE.MeshStandardMaterial({ color: "#ff7a6a", roughness: 0.5 })); tab.position.set(0, 0.095, 0.002); c.add(tab); }
  return { root, cards, set: (k) => cards.forEach((c, i) => { const on = clamp(k * 7 - i); c.rotation.x = -Math.PI * 0.5 * (1 - on); (c.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.6 * on * (i === 6 ? 2 : 1); c.scale.setScalar(0.001 + on); }) };
};
export type Tissue = { root: THREE.Group; cells: THREE.InstancedMesh; plastids: THREE.InstancedMesh; set: (f: number, k: number) => void };
const buildTissue = (): Tissue => {
  const root = new THREE.Group(), r = rand(5501);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 1.6, 1, 1, 1), new THREE.MeshPhysicalMaterial({ color: "#9fe8b0", roughness: 0.25, transmission: 0, transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false })); root.add(slab);
  const NC = 40, cells = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: "#d6ffe2", roughness: 0.2, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false }), NC);
  const NP = 420, plastids = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color: "#3fcf4a", roughness: 0.4, emissive: new THREE.Color("#1f8a2a"), emissiveIntensity: 0.6 }), NP);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ctr: THREE.Vector3[] = [];
  for (let i = 0; i < NC; i++) { const p = V(-1.15 + (i % 8) * 0.33 + (r() - 0.5) * 0.05, (r() - 0.5) * 0.12, -0.6 + Math.floor(i / 8) * 0.3 + (r() - 0.5) * 0.05); ctr.push(p); m4.compose(p, q.identity(), V(0.16, 0.12, 0.14)); cells.setMatrixAt(i, m4); }
  const pd: { c: number; o: THREE.Vector3; e: THREE.Euler }[] = [];
  for (let i = 0; i < NP; i++) { const c = i % NC; pd.push({ c, o: V((r() - 0.5) * 0.2, (r() - 0.5) * 0.12, (r() - 0.5) * 0.18), e: new THREE.Euler(r() * TAU, r() * TAU, r() * TAU) }); }
  root.add(cells, plastids); cells.castShadow = false; plastids.castShadow = false;
  const set = (f: number, k: number) => { pd.forEach((p, i) => { const s = 0.026 * clamp(k * 3 - (i / NP) * 2); q.setFromEuler(new THREE.Euler(p.e.x + f * 0.004, p.e.y, p.e.z));
    m4.compose(ctr[p.c].clone().add(p.o).add(V(0, 0.01 * Math.sin(f * 0.05 + i), 0)), q, V(s * 1.6, s * 0.8, s)); plastids.setMatrixAt(i, m4); }); plastids.instanceMatrix.needsUpdate = true; };
  set(0, 1);
  return { root, cells, plastids, set };
};
export type Display = { root: THREE.Group; algae: THREE.Group; sun: THREE.Group; plastid: THREE.Mesh; frame: THREE.Mesh; set: (f: number, k: number) => void };
const buildDisplay = (): Display => {
  const root = new THREE.Group();
  const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color("#7dffd2").multiplyScalar(1.4), toneMapped: false }), frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.014, 0.01), fm); frame.position.y = 0.525; root.add(frame);
  for (const [x, y, w, h] of [[0, -0.525, 1.75, 0.014], [-0.875, 0, 0.014, 1.064], [0.875, 0, 0.014, 1.064]] as [number, number, number, number][]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.01), fm); b.position.set(x, y, 0); root.add(b); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.05), new THREE.MeshBasicMaterial({ color: "#05282a", transparent: true, opacity: 0.45, depthWrite: false })); glass.position.z = -0.05; root.add(glass);
  const algae = new THREE.Group(); { const tm = new THREE.MeshStandardMaterial({ color: "#6fd04a", roughness: 0.5, side: THREE.DoubleSide, emissive: new THREE.Color("#1f6a1a"), emissiveIntensity: 0.4 }); const t = mesh(tuftGeo(5601), tm); t.scale.setScalar(1.6); algae.add(t); const t2 = mesh(tuftGeo(5602), tm); t2.scale.setScalar(1.2); t2.position.set(0.08, 0, 0.03); algae.add(t2); }
  algae.position.set(-0.55, -0.12, 0.05); root.add(algae);
  const sun = new THREE.Group(); { sun.add(new THREE.Mesh(new THREE.CircleGeometry(0.07, 40), emissiveGlow("#ffe08a", 2.2))); for (let i = 0; i < 10; i++) { const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.05), emissiveGlow("#ffd060", 1.8)); const a = (i / 10) * TAU; ray.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0); ray.rotation.z = a - Math.PI / 2; sun.add(ray); } }
  sun.position.set(0.5, 0.22, 0.05); root.add(sun);
  const plastid = mesh(new THREE.SphereGeometry(0.06, 24, 16), new THREE.MeshStandardMaterial({ color: "#3fcf4a", roughness: 0.4, emissive: new THREE.Color("#1f8a2a"), emissiveIntensity: 0.8 })); plastid.scale.set(1.6, 0.8, 1); plastid.position.set(0.5, -0.12, 0.05); root.add(plastid);
  return { root, algae, sun, plastid, frame, set: (f, k) => { root.scale.setScalar(0.001 + k); sun.rotation.z = f * 0.01; } };
};

// ---------------------------------------------------------------- bubbles
export type Bubbles = { root: THREE.Points; set: (f: number, at: THREE.Vector3, k: number) => void };
const buildBubbles = (dot: THREE.Texture): Bubbles => {
  const r = rand(5701), N = 140, p = new Float32Array(N * 3), ph = new Float32Array(N); for (let i = 0; i < N; i++) { p.set([(r() - 0.5) * 0.25, r() * 3, (r() - 0.5) * 0.25], i * 3); ph[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uMap: { value: dot }, uC: { value: V(0, 0, 0) }, uK: { value: 1 } },
    vertexShader: `attribute float aPh; uniform float uT; uniform vec3 uC; varying float vA;
      void main() { vec3 q = position; q.y = mod(q.y + uT * (0.012 + 0.01 * aPh), 3.0); q.x += sin(uT * 0.1 + aPh * 20.0) * 0.04 * q.y; vec3 w = uC + q;
        vec4 mv = modelViewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 30.0 * (0.4 + 0.6 * fract(aPh * 5.3)) / -mv.z; vA = 1.0 - smoothstep(2.2, 3.0, q.y); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uK; varying float vA; void main() { vec2 c = gl_PointCoord - 0.5; float d = length(c); float ring = smoothstep(0.5, 0.42, d) * (0.35 + 0.65 * smoothstep(0.25, 0.45, d)); gl_FragColor = vec4(vec3(0.85, 1.0, 1.0) * ring * vA * uK, ring); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  return { root: pts, set: (f, at, k) => { m.uniforms.uT.value = f; (m.uniforms.uC.value as THREE.Vector3).copy(at); m.uniforms.uK.value = k; } };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; mike: Mike; sub: Sub;
  dome: THREE.Mesh; waterU: WaterU; sea: Seabed; hero: Slug; atro: Slug; stA: Slug; stB: Slug; shed: Slug; holo: Slug; cards: Cards; tissue: Tissue; display: Display; bubbles: Bubbles };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color(0.02, 0.2, 0.25), 2, 26); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; c.set(y > 0.5 ? "#c8fff4" : y > 0 ? "#3aa8a8" : "#0a3a3a"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight("#fff0c8", 3.0); scene.add(key, key.target);
  softShadows(key, { size: 3, mapSize: 4096, far: 60 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
  const rim = new THREE.DirectionalLight("#ffd27a", 1.0); scene.add(rim, rim.target);
  const fill = new THREE.HemisphereLight("#7fe0e0", "#2a4a3a", 0.9); scene.add(fill);
  const front = new THREE.DirectionalLight("#bff4ff", 0.6); scene.add(front, front.target);
  const dot = dotTexture();
  const waterU: WaterU = { uSun: { value: SUN.clone() }, uCamP: { value: V(0, 1, 3) }, uT: { value: 0 }, uSurf: { value: SURF }, uExp: { value: 1 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 64, 32), waterDome(waterU)); dome.frustumCulled = false; dome.castShadow = false; dome.receiveShadow = false; dome.renderOrder = -10; scene.add(dome);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const sub = buildSub(); scene.add(sub.root);
  const sea = buildSeabed(dot), hero = makeSlug("marginata"), atro = makeSlug("atroviridis"), stA = makeSlug("marginata"), stB = makeSlug("marginata"), shed = makeSlug("marginata", true), holo = makeSlug("marginata");
  const cards = buildCards(), tissue = buildTissue(), display = buildDisplay(), bubbles = buildBubbles(dot);
  scene.add(sea.root, hero.root, atro.root, stA.root, stB.root, shed.root, holo.root, cards.root, tissue.root, display.root, bubbles.root);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rim, front, fill, fog, mike, sub, dome, waterU, sea, hero, atro, stA, stB, shed, holo, cards, tissue, display, bubbles };
};
export type Name = "mike" | "sub" | "dome" | "sea" | "hero" | "atro" | "stA" | "stB" | "shed" | "holo" | "cards" | "tissue" | "display" | "bubbles";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, sub: w.sub.root, dome: w.dome, sea: w.sea.root, hero: w.hero.root, atro: w.atro.root, stA: w.stA.root, stB: w.stB.root, shed: w.shed.root, holo: w.holo.root,
    cards: w.cards.root, tissue: w.tissue.root, display: w.display.root, bubbles: w.bubbles.root };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
