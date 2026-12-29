// THE DRIFTING MOON WORLD. Everything "The Moon Is Slowly Moving Away From Earth!" shows, built once (memo) and posed from
// the frame alone by drift.ts. Every diagram is schematic and not to scale.
//
//   Sky        a navy sky dome and a star field drawn at the far plane (so the post chain's crepuscular rays can come
//              from them), a milky band, and an HDR sun disc.
//   Earth      a globe coloured from the Natural Earth coastlines (geoData, via waterfallWorld's land mask; real shapes,
//              not invented continents), land lifted by noise displacement, a PBR ocean whose normals ripple (a water
//              shader: animated waves and a moving sun glint on the oceans only), drifting clouds, an atmosphere rim,
//              and a translucent ocean shell (a second water shader: fresnel, ripples, specular) that can stretch into
//              two exaggerated tidal bulges along any axis.
//   Moon       a sphere displaced by seeded craters (bowls and raised rims) and fine noise, with a matching albedo map:
//              bright highlands, dark maria, bright young craters.
//   Diagram    the schematic orbit seen from above: the orbit now (dashed cyan), a slightly wider later orbit (dashed
//              gold), the Earth-Moon axis, Earth's spin arrow (and a faster "earlier" ghost), the Moon's orbit arrow, the
//              forward tug arrow and a dashed tug line from the leading bulge.
//   Station    Mike's fictional observation station: a deck of PBR panels, a wall with a round window (its shadow and
//              a pool of sunlight come from the shadow map), the glass, cyan light strips, two hydroponic planters with
//              instanced, swaying plants under emissive grow lights, a light shaft through the window, dust motes that
//              shine only inside it, and a hologram projector pad.
//   Ruler      a clear acrylic ruler with instanced millimetre ticks and a glowing 3.8 cm span that grows; a model
//              fingertip whose nail edge grows a little (an illustration).
//   Graph      a hologram panel: axes, faint grid, an illustrative curve (a tiny upward trend under larger repeating
//              wiggles; not real data) drawn progressively, a dashed trend line and a moving dot.
//   Observatory a night hill (noise-displaced terrain), instanced pines and swaying grass, a white observatory with a lit
//              slit and a telescope; a symbolic dotted pulse path (instanced glowing dots, not a visible beam).
//   Lunar site cratered regolith (noise displacement and craters), instanced rocks, a corner-cube reflector array.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Env } from "./core";
import { softShadows, emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { noise3, dotTexture, atmosphere } from "./cleoWorld";
import { landMask, blur, GW, GH } from "./waterfallWorld";
import { sstep } from "./sandboxWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const add = (color: THREE.ColorRepresentation, k = 1, opacity = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const pbr = (color: THREE.ColorRepresentation, roughness = 0.5, metalness = 0, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...o });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
};
const s8 = (c: THREE.Color) => { const s = c.clone().convertLinearToSRGB(); return [s.r, s.g, s.b].map((v) => Math.round(255 * clamp(v))); };
/** sway for instanced foliage: bend each instance by its height, phased by where it stands */
const swayU = { uT: { value: 0 } };
const sway = (m: THREE.Material, amp: number, key: string) => {
  m.onBeforeCompile = (s) => { s.uniforms.uT = swayU.uT;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 ip = instanceMatrix[3].xyz; float h = max(position.y, 0.0); float ph = ip.x * 1.7 + ip.z * 1.3;
        transformed.x += ${amp.toFixed(3)} * h * h * sin(uT * 1.4 + ph); transformed.z += ${(amp * 0.6).toFixed(3)} * h * h * cos(uT * 1.1 + ph * 0.7); }
      #endif`); };
  m.customProgramCacheKey = () => key;
};

// ---------------------------------------------------------------- SKY: dome, stars, the sun (all at the far plane)
export type SkyU = { uSun: { value: THREE.Vector3 }; uT: { value: number }; uSunK: { value: number }; uStarK: { value: number } };
export type Sky = { root: THREE.Group; u: SkyU };
const buildSky = (): Sky => {
  const u: SkyU = { uSun: { value: V(0, 1, 0) }, uT: { value: 0 }, uSunK: { value: 1 }, uStarK: { value: 1 } };
  const root = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 uSun; uniform float uSunK; varying vec3 vD;
      float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() { vec3 d = normalize(vD);
        float band = exp(-pow(dot(d, normalize(vec3(0.35, 0.8, -0.45))) * 3.2, 2.0));
        float neb = n3(d * 3.0) * 0.6 + n3(d * 7.0) * 0.4;
        vec3 c = mix(vec3(0.006, 0.01, 0.03), vec3(0.015, 0.03, 0.08), 0.5 + 0.5 * d.y);
        c += band * (0.025 + 0.05 * neb) * vec3(0.35, 0.45, 0.9) + pow(neb, 3.0) * 0.03 * vec3(0.2, 0.5, 0.8);
        float s = max(dot(d, normalize(uSun)), 0.0);
        c += uSunK * (pow(s, 2000.0) * 60.0 + pow(s, 300.0) * 3.0 + pow(s, 24.0) * 0.12) * vec3(1.0, 0.86, 0.6);
        gl_FragColor = vec4(c, 1.0); }` }));
  dome.frustumCulled = false; dome.renderOrder = -10; root.add(dome);
  const r = rand(5353), NS = 3400, pos = new Float32Array(NS * 3), sz = new Float32Array(NS), col = new Float32Array(NS * 3), axis = V(0.35, 0.8, -0.45).normalize();
  for (let i = 0; i < NS; i++) { let d = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (d.lengthSq() > 1 || d.lengthSq() < 0.01) d = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); d.normalize();
    if (i < 1400) { d.addScaledVector(axis, -d.dot(axis) * (0.85 + 0.1 * r())).normalize(); }
    pos.set([d.x, d.y, d.z], i * 3); sz[i] = 1.2 + 4.5 * r() ** 6; const t = r(), c = t < 0.15 ? [1, 0.8, 0.6] : t < 0.4 ? [0.7, 0.85, 1] : [1, 1, 1]; col.set(c, i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aS", new THREE.BufferAttribute(sz, 1)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const stars = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aS; attribute vec3 color; uniform float uT; uniform float uStarK; varying vec3 vC; varying float vK;
      void main() { vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 90.0, 1.0); gl_Position = p.xyww;
        float tw = 0.75 + 0.25 * sin(uT * (1.0 + 2.0 * fract(aS * 13.7)) + aS * 40.0); gl_PointSize = aS * 2.0; vC = color; vK = tw * uStarK; }`,
    fragmentShader: `varying vec3 vC; varying float vK; void main() { vec2 c = gl_PointCoord - 0.5; float d = length(c); float a = smoothstep(0.5, 0.0, d); a *= a; gl_FragColor = vec4(vC * a * vK * 1.6, a); }` }));
  stars.frustumCulled = false; stars.renderOrder = -9; root.add(stars);
  return { root, u };
};

// ---------------------------------------------------------------- EARTH
export type EarthU = { uT: { value: number } };
export type TideU = { uT: { value: number }; uSunV: { value: THREE.Vector3 }; uK: { value: number } };
export type Earth = { root: THREE.Group; spin: THREE.Group; ball: THREE.Mesh; clouds: THREE.Mesh; atmo: THREE.Mesh; tide: THREE.Mesh; u: EarthU; tideU: TideU;
  set: (o: { f: number; spin: number; tide?: number; bulge?: number; tideYaw?: number }) => void };
const buildEarth = (): Earth => {
  const mask = landMask(true), mf = Float32Array.from(mask), near = blur(mf, 10), soft = blur(mf, 2, 1), dome = blur(mf, 28), fbm = noise3(53);
  const OCEAN = new THREE.Color("#0f3c96"), SHELF = new THREE.Color("#2aa6e6"), GREEN = new THREE.Color("#4aac46"), FOREST = new THREE.Color("#2f8a3e"), DRY = new THREE.Color("#a9a454"), DESERT = new THREE.Color("#e6b468"),
    TUNDRA = new THREE.Color("#8fb281"), ICE = new THREE.Color("#f3f8ff"), c = new THREE.Color();
  const isGreenland = (lon: number, lat: number) => lat > 59 && lon > -75 && lon < -11 && !(lon > -25 && lat < 67.5);
  const box = (lon: number, lat: number, a0: number, a1: number, b0: number, b1: number, m = 5) => sstep(a0 - m, a0 + m, lon) * (1 - sstep(a1 - m, a1 + m, lon)) * sstep(b0 - m, b0 + m, lat) * (1 - sstep(b1 - m, b1 + m, lat));
  const desertW = (lon: number, lat: number, n: number) => { const j = 6 * (n - 0.5), L = lon + j, B = lat + j;
    return Math.max(box(L, B, -16, 34, 16, 31), box(L, B, 34, 58, 15, 31, 4) * 0.95, box(L, B, 55, 72, 25, 38, 4) * 0.7, box(L, B, 120, 142, -31, -20, 5) * 0.9, box(L, B, 75, 110, 38, 46, 5) * 0.6,
      box(L, B, -117, -104, 28, 37, 3) * 0.6, box(L, B, 14, 25, -28, -19, 3) * 0.55, box(L, B, -72, -68, -27, -18, 2) * 0.6); };
  const sph = (lon: number, lat: number): [number, number, number] => { const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180; return [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]; };
  const tex = dataTex(GW, GH, (d) => { for (let y = 0; y < GH; y++) { const lat = -90 + (180 * (y + 0.5)) / GH; for (let x = 0; x < GW; x++) { const lon = -180 + (360 * (x + 0.5)) / GW, i = y * GW + x;
    const [px, py, pz] = sph(lon, lat), n = fbm(px * 9 + 3, py * 9, pz * 9, 3);
    if (mask[i]) { const dw = desertW(lon, lat, n), polar = sstep(56, 68, Math.abs(lat) + 6 * (n - 0.5)), wet = clamp(0.5 + 0.9 * (n - 0.5) + 0.35 * sstep(18, 0, Math.abs(lat)) - 0.25 * sstep(20, 35, Math.abs(lat)));
      c.copy(GREEN).lerp(FOREST, wet); c.lerp(DRY, clamp(dw * 2.2) * 0.8); c.lerp(DESERT, clamp((dw - 0.35) * 1.8)); c.lerp(TUNDRA, polar);
      if (lat < -60 || isGreenland(lon, lat)) c.copy(ICE).lerp(new THREE.Color("#cfe3f7"), 0.5 * (1 - Math.min(1, dome[i] * 1.6)));
      c.offsetHSL(0, 0, (n - 0.5) * 0.08); }
    else { c.copy(OCEAN).lerp(SHELF, Math.min(1, near[i] * 2.2)).offsetHSL(0, 0, (n - 0.5) * 0.04); if (Math.abs(lat) > 72) c.lerp(ICE, 0.3 * sstep(72, 85, Math.abs(lat))); }
    const b = s8(c); d.set([b[0], b[1], b[2], 255], i * 4); } } });
  const landT = dataTex(GW, GH, (d) => { for (let i = 0; i < GW * GH; i++) { const v = Math.round(255 * clamp(soft[i])); d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } }, false);
  const g = new THREE.SphereGeometry(1, 384, 192), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const uu = uv.getX(i), vv = uv.getY(i), px = Math.min(GW - 1, Math.floor(uu * GW)), py = Math.min(GH - 1, Math.floor(vv * GH)), k = py * GW + px, lon = -180 + 360 * uu, lat = -90 + 180 * vv;
    const [sx, sy, sz] = sph(lon, lat), hn = fbm(sx * 14, sy * 14, sz * 14, 3);
    const h = soft[k] * (0.006 + 0.016 * hn + (isGreenland(lon, lat) || lat < -62 ? 0.02 * Math.min(1, dome[k] * 1.5) : 0));
    const s = 1 + h; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); }
  g.computeVertexNormals();
  const u: EarthU = { uT: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0 });
  m.onBeforeCompile = (s) => { s.uniforms.uT = u.uT; s.uniforms.uLand = { value: landT };
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uT; uniform sampler2D uLand;")
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        float landK = texture2D(uLand, vMapUv).r; roughnessFactor = mix(0.2, 0.92, landK);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec2 q = vMapUv * vec2(300.0, 150.0); float t = uT;
          vec2 wv = vec2(sin(q.x + t * 1.3 + 1.7 * sin(q.y * 0.37)), cos(q.y * 1.13 - t * 1.1 + 1.3 * sin(q.x * 0.41)))
            + 0.5 * vec2(sin(q.y * 2.3 + t * 2.1 + q.x * 0.7), cos(q.x * 2.7 - t * 1.7 - q.y * 0.5));
          normal = normalize(normal + (1.0 - landK) * 0.07 * vec3(wv, 0.0)); }`); };
  m.customProgramCacheKey = () => "driftEarth";
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  const ball = mesh(g, m); spin.add(ball);
  const cloudT = dataTex(1024, 512, (d) => { const cl = noise3(77); for (let y = 0; y < 512; y++) for (let x = 0; x < 1024; x++) { const lon = -180 + (360 * (x + 0.5)) / 1024, lat = -90 + (180 * (y + 0.5)) / 512, [px, py, pz] = sph(lon, lat);
    const v = cl(px * 3 + 40, py * 5 + 40, pz * 3 + 40, 5), band = 1 - 0.35 * Math.exp(-((Math.abs(lat) - 25) ** 2) / 120), a = clamp((v * band - 0.5) * 4.2) * 0.92; d.set([255, 255, 255, Math.round(255 * a)], (y * 1024 + x) * 4); } });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.028, 128, 64), new THREE.MeshStandardMaterial({ map: cloudT, transparent: true, depthWrite: false, roughness: 1 })); clouds.receiveShadow = false; spin.add(clouds);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.075, 96, 48), atmosphere("#7fd4ff", 2.6, 1.5)); root.add(atmo);
  const tideU: TideU = { uT: { value: 0 }, uSunV: { value: V(0, 0, 1) }, uK: { value: 0 } };
  const tide = new THREE.Mesh(new THREE.SphereGeometry(1.045, 160, 80), new THREE.ShaderMaterial({ uniforms: tideU, transparent: true, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main() { vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT; uniform float uK; uniform vec3 uSunV; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() { vec3 n = normalize(vN), v = normalize(vV); float fr = pow(1.0 - abs(dot(n, v)), 2.2);
        float rip = 0.5 + 0.5 * sin(vP.x * 38.0 + uT * 2.2 + 3.0 * sin(vP.y * 21.0 - uT * 1.3) + 2.0 * sin(vP.z * 17.0 + uT));
        float sp = pow(max(dot(reflect(-uSunV, n), v), 0.0), 40.0), day = 0.35 + 0.65 * max(dot(n, uSunV), 0.0);
        vec3 c = mix(vec3(0.03, 0.32, 0.62), vec3(0.35, 0.92, 1.0), fr * 0.8 + 0.2 * rip) * day + vec3(1.0, 0.95, 0.8) * sp * 1.4;
        float a = (0.14 + 0.62 * fr + 0.07 * rip) * uK; gl_FragColor = vec4(c * (0.6 + 0.9 * fr), a); }` }));
  tide.renderOrder = 3; root.add(tide);
  return { root, spin, ball, clouds, atmo, tide, u, tideU, set: (o) => {
    u.uT.value = o.f / 30; spin.rotation.set(0, o.spin, 0); clouds.rotation.y = o.f * 0.0006;
    const k = o.tide ?? 0, b = o.bulge ?? 0; tide.visible = k > 0.01; tideU.uK.value = k; tideU.uT.value = o.f / 30;
    tide.scale.set(1 + 0.2 * b, 1 - 0.05 * b, 1 - 0.05 * b); tide.rotation.set(0, o.tideYaw ?? 0, 0); } };
};

// ---------------------------------------------------------------- MOON
type Crater = { d: THREE.Vector3; s: number; young: boolean };
export type Moon = { root: THREE.Group; ball: THREE.Mesh };
const craterList = (seed: number, n: number) => { const r = rand(seed), out: Crater[] = [];
  for (let i = 0; i < n; i++) { const a = r() * TAU, z = 2 * r() - 1, q = Math.sqrt(1 - z * z); out.push({ d: V(q * Math.cos(a), z, q * Math.sin(a)), s: 0.025 + 0.16 * r() ** 3.2, young: r() < 0.12 }); }
  return out; };
const craterH = (cr: Crater[], p: THREE.Vector3, ripple = 1) => { let h = 0; for (const c of cr) { const dt = p.dot(c.d); if (dt < Math.cos(c.s * 1.6)) continue; const d = Math.acos(Math.min(1, dt)) / c.s, D = 0.18 * c.s;
  h += d < 1 ? -D * (1 - d * d) * ripple + 0.3 * D * d ** 6 : 0.3 * D * Math.exp(-((d - 1) ** 2) / 0.09); } return h; };
const buildMoon = (): Moon => {
  const cr = craterList(1969, 170), n = noise3(11), mare = noise3(4);
  const g = new THREE.SphereGeometry(1, 256, 128), p = g.attributes.position, q = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { q.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); const h = craterH(cr, q) + 0.012 * (n(q.x * 6, q.y * 6, q.z * 6, 4) - 0.5) - 0.006 * clamp((mare(q.x * 1.3 + 4, q.y * 1.3, q.z * 1.3, 4) - 0.52) * 8);
    p.setXYZ(i, q.x * (1 + h), q.y * (1 + h), q.z * (1 + h)); }
  g.computeVertexNormals();
  const W = 1024, H = 512, t = V(0, 0, 0);
  const tex = dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W, v = (y + 0.5) / H, phi = u * TAU, th = (1 - v) * Math.PI; t.set(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th));
    const m = clamp((mare(t.x * 1.3 + 4, t.y * 1.3, t.z * 1.3, 4) - 0.52) * 8), det = n(t.x * 18, t.y * 18, t.z * 18, 3);
    let val = 0.72 + 0.1 * (det - 0.5) - 0.36 * m;
    for (const c of cr) { const dt = t.dot(c.d); if (dt < Math.cos(c.s * (c.young ? 3.5 : 1.4))) continue; const dd = Math.acos(Math.min(1, dt)) / c.s;
      if (dd < 1) val -= 0.05 * (1 - dd); else if (dd < 1.3) val += 0.06; if (c.young && dd < 3.5) val += 0.08 * (1 - dd / 3.5) * (0.6 + 0.4 * Math.sin(Math.atan2(t.y - c.d.y, t.x - c.d.x) * 9) ** 2); }
    val = clamp(val, 0.18, 0.95); const c = new THREE.Color(val * 1.0, val * 0.98, val * 0.94), b = s8(c); d.set([b[0], b[1], b[2], 255], (y * W + x) * 4); } });
  const ball = mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.96, metalness: 0 }));
  const root = new THREE.Group(); root.add(ball); return { root, ball };
};

// ---------------------------------------------------------------- DIAGRAM pieces: dashed rings, arrows
const DASH = dataTex(64, 4, (d) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 64; x++) { const a = x < 36 ? 255 : 0; d.set([a, a, a, 255], (y * 64 + x) * 4); } }, false);
DASH.minFilter = THREE.LinearFilter; DASH.generateMipmaps = false;
const ringCurve = (r: number) => new THREE.CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => V(r * Math.cos((i / 160) * TAU), 0, -r * Math.sin((i / 160) * TAU))), true);
const dashed = (curve: THREE.Curve<THREE.Vector3>, tube: number, color: THREE.ColorRepresentation, k: number, dashes: number, closed = true) => {
  const t = DASH.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(dashes, 1); t.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 600, tube, 8, closed), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), alphaMap: t, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  m.renderOrder = 6; return m; };
export type Arrow = { root: THREE.Group; mat: THREE.MeshBasicMaterial };
const arrow = (len: number, rad: number, color: THREE.ColorRepresentation, k = 1.6): Arrow => {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, toneMapped: false, fog: false, depthWrite: false });
  const root = new THREE.Group(), hl = Math.min(len * 0.4, rad * 5);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len - hl, 16), mat); sh.position.y = (len - hl) / 2; const hd = new THREE.Mesh(new THREE.ConeGeometry(rad * 2.6, hl, 20), mat); hd.position.y = len - hl / 2;
  sh.renderOrder = hd.renderOrder = 7; root.add(sh, hd); return { root, mat };
};
/** an arc arrow in the XZ plane from angle a0 to a1 (counterclockwise seen from +y), head at a1 */
const arcArrow = (r: number, a0: number, a1: number, tube: number, color: THREE.ColorRepresentation, k = 1.6): Arrow => {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, toneMapped: false, fog: false, depthWrite: false });
  const P = (a: number) => V(r * Math.cos(a), 0, -r * Math.sin(a)), hl = tube * 7, aEnd = a1 - hl / r;
  const pts = Array.from({ length: 64 }, (_, i) => P(a0 + ((aEnd - a0) * i) / 63));
  const root = new THREE.Group(), sh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, tube, 10, false), mat);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(tube * 2.8, hl, 20), mat); const tip = P(a1), base = P(aEnd); hd.position.copy(base.clone().lerp(tip, 0.5)); hd.quaternion.setFromUnitVectors(V(0, 1, 0), tip.clone().sub(base).normalize());
  sh.renderOrder = hd.renderOrder = 7; root.add(sh, hd); return { root, mat };
};
export const pointArrow = (a: Arrow, from: THREE.Vector3, dir: THREE.Vector3) => { a.root.position.copy(from); a.root.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); };
export const DR = 2.9;                                                           // the diagram's orbit radius (not to scale)
export type Diagram = { root: THREE.Group; now: THREE.Mesh; later: THREE.Mesh; axis: THREE.Mesh; tugLine: THREE.Mesh; spin: Arrow; ghost: Arrow; orbit: Arrow; tug: Arrow; mats: THREE.MeshBasicMaterial[] };
const buildDiagram = (): Diagram => {
  const root = new THREE.Group();
  const now = dashed(ringCurve(DR), 0.032, "#5ff2ff", 1.6, 70), later = dashed(ringCurve(DR * 1.14), 0.032, "#ffd34a", 1.7, 80);
  const axis = dashed(new THREE.LineCurve3(V(0, 0, 0), V(1, 0, 0)), 0.012, "#ffffff", 0.9, 22, false);
  const tugLine = dashed(new THREE.LineCurve3(V(0, 0, 0), V(1, 0, 0)), 0.014, "#ff8ad0", 1.4, 18, false);
  const spin = arcArrow(1.42, 0.3, 0.3 + TAU * 0.78, 0.03, "#5ff2ff", 1.7), ghost = arcArrow(1.72, 0.3, 0.3 + TAU * 0.78, 0.022, "#ffd34a", 1.2);
  const orbit = arcArrow(DR + 0.3, 0, 0.8, 0.035, "#ffd34a", 1.7), tug = arrow(0.9, 0.04, "#ff8ad0", 2.0);
  root.add(now, later, axis, tugLine, spin.root, ghost.root, orbit.root, tug.root);
  const mats = [now, later, axis, tugLine].map((m) => m.material as THREE.MeshBasicMaterial).concat([spin.mat, ghost.mat, orbit.mat, tug.mat]);
  return { root, now, later, axis, tugLine, spin, ghost, orbit, tug, mats };
};
/** stretch a unit line-tube (along +x from 0 to 1) between two points */
export const lineBetween = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a); m.position.copy(a); m.scale.set(d.length(), 1, 1); m.quaternion.setFromUnitVectors(V(1, 0, 0), d.normalize()); };

// ---------------------------------------------------------------- STATION
export const WIN = { c: V(0, 1.95, -2.2), r: 1.6 };
export const LEDGE = 0.45;
export type Station = { root: THREE.Group; glass: THREE.Mesh; beam: THREE.Mesh; beamU: { uK: { value: number }; uDir: { value: THREE.Vector3 } }; motes: THREE.Points; moteU: { uT: { value: number }; uDir: { value: THREE.Vector3 }; uK: { value: number } };
  pad: THREE.Group; padRing: THREE.Mesh; padCone: THREE.Mesh; strips: THREE.Mesh[]; set: (f: number, sun: THREE.Vector3, beamK: number, padK: number) => void };
const panelTex = (S: number, cells: number, base: string, seam: string, seed: number) => { const n = noise3(seed), a = new THREE.Color(base), b = new THREE.Color(seam), c = new THREE.Color();
  return dataTex(S, S, (d) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const cx = (x % (S / cells)) / (S / cells), cy = (y % (S / cells)) / (S / cells), e = Math.min(cx, cy, 1 - cx, 1 - cy);
    const cell = Math.floor(x / (S / cells)) * 7 + Math.floor(y / (S / cells)) * 13, tone = 0.06 * (((cell * 37) % 11) / 11 - 0.5), bolt = Math.hypot(cx - 0.08, cy - 0.08) < 0.025 || Math.hypot(cx - 0.92, cy - 0.92) < 0.025;
    c.copy(a).offsetHSL(0, 0, tone + 0.03 * (n(x / 40, y / 40, 1, 2) - 0.5)); if (e < 0.012) c.copy(b); if (bolt) c.copy(b).offsetHSL(0, 0, 0.1); const o = s8(c); d.set([o[0], o[1], o[2], 255], (y * S + x) * 4); } }); };
const leafPlant = () => { const parts: THREE.BufferGeometry[] = [], r = rand(808);
  const leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.05, 0.07, 0, 0.18); leaf.quadraticCurveTo(-0.05, 0.07, 0, 0);
  for (let i = 0; i < 9; i++) { const g = new THREE.ShapeGeometry(leaf, 6), a = (i / 9) * TAU + r() * 0.4, tilt = 0.35 + 0.5 * r(), s = 0.8 + 0.5 * r();
    g.scale(s, s, s); g.rotateX(-tilt); g.rotateY(a); g.translate(0, 0.02 * r(), 0); const col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color().setHSL(0.3 + 0.04 * r(), 0.65, 0.32 + 0.12 * r());
    for (let k = 0; k < g.attributes.position.count; k++) { const y = g.attributes.position.getY(k); const cc = c.clone().offsetHSL(0, 0, 0.6 * y); col.set([cc.r, cc.g, cc.b], k * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.deleteAttribute("uv"); parts.push(g); }
  return mergeGeometries(parts)!; };
const buildStation = (dot: THREE.Texture): Station => {
  const root = new THREE.Group();
  const floorT = panelTex(1024, 8, "#6a7aa4", "#2a3456", 21); floorT.repeat.set(1, 1);
  const deck = mesh(new THREE.PlaneGeometry(9, 9), pbr("#ffffff", 0.42, 0.55, { map: floorT, clearcoat: 0.3, clearcoatRoughness: 0.4 })); deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, 2.3); deck.castShadow = false; root.add(deck);
  const wallT = panelTex(1024, 6, "#4a62a0", "#1e2a50", 33);
  const sh = new THREE.Shape(); sh.moveTo(-4.5, 0); sh.lineTo(4.5, 0); sh.lineTo(4.5, 4.8); sh.lineTo(-4.5, 4.8); sh.lineTo(-4.5, 0);
  const hole = new THREE.Path(); hole.absarc(0, WIN.c.y, WIN.r, 0, TAU, true); sh.holes.push(hole);
  const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 96 }); { const uv = wg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 9 + 0.5, uv.getY(i) / 9); }
  const wall = mesh(wg, pbr("#ffffff", 0.5, 0.35, { map: wallT })); wall.position.set(0, 0, WIN.c.z - 0.3); root.add(wall);
  const frame = mesh(new THREE.TorusGeometry(WIN.r, 0.12, 24, 160), pbr("#d6ecf2", 0.22, 0.75, { clearcoat: 1 })); frame.position.copy(WIN.c); root.add(frame);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(WIN.r - 0.1, 0.018, 10, 160), emissiveGlow("#5ff2ff", 2.2)); inner.position.copy(WIN.c).add(V(0, 0, 0.06)); root.add(inner);
  const bolts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 12, 8), pbr("#9fb6c8", 0.3, 0.8), 28); for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; bolts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(WIN.c.x + Math.cos(a) * (WIN.r + 0.2), WIN.c.y + Math.sin(a) * (WIN.r + 0.2), WIN.c.z + 0.02)); } root.add(bolts);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(WIN.r, 96), pbr("#bfefff", 0.04, 0, { transparent: true, opacity: 0.07, depthWrite: false, clearcoat: 1, envMapIntensity: 1.6 })); glass.position.copy(WIN.c).add(V(0, 0, -0.15)); glass.castShadow = false; glass.receiveShadow = false; root.add(glass);
  const side = (x: number) => { const s = mesh(new THREE.PlaneGeometry(9, 4.8), pbr("#ffffff", 0.55, 0.3, { map: wallT })); s.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; s.position.set(x, 2.4, 2.3); root.add(s); };
  side(-4.5); side(4.5);
  const ceil = mesh(new THREE.PlaneGeometry(9, 9), pbr("#1b2440", 0.7, 0.2)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.8, 2.3); root.add(ceil);
  const strips: THREE.Mesh[] = [];
  for (const x of [-3.2, -2.0, 2.0, 3.2]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.6, 0.03), emissiveGlow("#5ff2ff", 1.6)); s.position.set(x, 2.5, WIN.c.z + 0.02); root.add(s); strips.push(s); }
  for (const x of [-4.47, 4.47]) for (const z of [-0.6, 1.6, 3.8]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, 3.0, 0.05), emissiveGlow("#5ff2ff", 1.3)); s.position.set(x, 2.4, z); root.add(s); strips.push(s); }
  // the observation ledge in front of the window (Mike stands on it)
  const ledge = mesh(new RoundedBoxGeometry(3.4, LEDGE, 1.15, 4, 0.06), pbr("#dfe8f0", 0.32, 0.2, { clearcoat: 0.7 })); ledge.position.set(0.5, LEDGE / 2, WIN.c.z + 0.62); root.add(ledge);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.025, 0.02), emissiveGlow("#5ff2ff", 2.0)); lip.position.set(0.5, LEDGE - 0.04, WIN.c.z + 1.2); root.add(lip);
  // planters and their instanced plants
  const plant = leafPlant(), pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }); sway(pm, 0.6, "driftPlants");
  const NP = 260, plants = new THREE.InstancedMesh(plant, pm, NP); plants.castShadow = true; plants.receiveShadow = true;
  const r = rand(4242), mtx = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = V(1, 1, 1);
  for (const sx of [-1, 1]) { const trough = mesh(new RoundedBoxGeometry(1.9, 0.55, 0.7, 4, 0.08), pbr("#e8eef4", 0.35, 0.1, { clearcoat: 0.6 })); trough.position.set(sx * 2.85, 0.275, WIN.c.z + 0.55); root.add(trough);
    const soil = mesh(new THREE.BoxGeometry(1.75, 0.04, 0.56), pbr("#3a2a1e", 0.95)); soil.position.set(sx * 2.85, 0.56, WIN.c.z + 0.55); root.add(soil);
    const lamp = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.06, 0.14, 2, 0.03), emissiveGlow("#ffd9ef", 2.6)); lamp.position.set(sx * 2.85, 1.75, WIN.c.z + 0.55); root.add(lamp);
    const arm = mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 8), pbr("#9fb6c8", 0.3, 0.8)); arm.position.set(sx * 2.85, 2.35, WIN.c.z + 0.55); root.add(arm); }
  for (let i = 0; i < NP; i++) { const sx = i % 2 ? 1 : -1, x = sx * (2.85 + (r() - 0.5) * 1.7), z = WIN.c.z + 0.55 + (r() - 0.5) * 0.5, s = 0.8 + 0.9 * r();
    qq.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); sc.set(s, s * (0.8 + 0.6 * r()), s); mtx.compose(V(x, 0.57, z), qq, sc); plants.setMatrixAt(i, mtx); }
  root.add(plants);
  // the light shaft through the window, and the dust it shows
  const beamU = { uK: { value: 1 }, uDir: { value: V(1, -0.3, 0.2) } };
  const bg = new THREE.CylinderGeometry(WIN.r * 0.98, WIN.r * 1.02, 9, 64, 1, true); bg.translate(0, -4.5, 0);
  const beam = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying float vL; varying vec3 vN; varying vec3 vV; varying float vY; void main() { vL = -position.y / 9.0; vec4 wp = modelMatrix * vec4(position, 1.0); vY = wp.y; vec4 mv = viewMatrix * wp; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uK; varying float vL; varying vec3 vN; varying vec3 vV; varying float vY; void main() { if (vY < 0.0) discard; float th = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
      float a = uK * th * (1.0 - smoothstep(0.45, 1.0, vL)) * smoothstep(0.0, 0.05, vL) * 0.28; gl_FragColor = vec4(vec3(1.0, 0.82, 0.52) * a, a); }` }));
  beam.renderOrder = 4; beam.castShadow = false; beam.receiveShadow = false; root.add(beam);
  const NM = 1100, mp = new Float32Array(NM * 3), ph = new Float32Array(NM);
  for (let i = 0; i < NM; i++) { mp.set([(r() - 0.5) * 8.6, 0.1 + r() * 4.4, WIN.c.z + 0.1 + r() * 6], i * 3); ph[i] = r(); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3)); mg.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
  const moteU = { uT: { value: 0 }, uDir: { value: V(1, -0.3, 0.2) }, uK: { value: 1 }, uC: { value: WIN.c.clone() }, uR: { value: WIN.r }, uMap: { value: dot } };
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({ uniforms: moteU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute float aPh; uniform float uT; uniform vec3 uDir; uniform vec3 uC; uniform float uR; uniform float uK; varying float vA;
      void main() { vec3 p = position + vec3(sin(uT * 0.21 + aPh * 30.0), sin(uT * 0.17 + aPh * 17.0) * 0.6, cos(uT * 0.19 + aPh * 23.0)) * 0.18;
        vec3 d = normalize(uDir); vec3 w = (modelMatrix * vec4(p, 1.0)).xyz; float t = dot(w - uC, d); vec3 q = w - uC - d * t; float inB = (1.0 - smoothstep(uR * 0.75, uR, length(q))) * step(0.0, t);
        vA = uK * (0.08 + 0.92 * inB) * (0.5 + 0.5 * sin(uT * 2.0 + aPh * 60.0)); vec4 mv = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (14.0 + 22.0 * fract(aPh * 7.3)) / -mv.z; }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA; void main() { float a = texture2D(uMap, gl_PointCoord).a * vA; gl_FragColor = vec4(vec3(1.0, 0.88, 0.62) * a * 1.4, a); }` }));
  motes.frustumCulled = false; root.add(motes);
  // the hologram projector pad
  const pad = new THREE.Group(); pad.position.set(1.15, 0, 0.35); root.add(pad);
  pad.add(mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.1, 48), pbr("#c9dbe6", 0.3, 0.7, { clearcoat: 1 })));
  const padRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.02, 10, 64), emissiveGlow("#5ff2ff", 2.4)); padRing.rotation.x = Math.PI / 2; padRing.position.y = 0.105; pad.add(padRing);
  const cg = new THREE.CylinderGeometry(0.75, 0.36, 1.3, 48, 1, true); cg.translate(0, 0.75, 0);
  const padCone = new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying float vH; varying vec3 vN; varying vec3 vV; void main() { vH = (position.y - 0.1) / 1.3; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uK; varying float vH; varying vec3 vN; varying vec3 vV; void main() { float a = uK * (1.0 - vH) * pow(abs(dot(normalize(vN), normalize(vV))), 1.5) * 0.25; gl_FragColor = vec4(vec3(0.37, 0.95, 1.0) * a, a); }` }));
  padCone.castShadow = false; pad.add(padCone);
  return { root, glass, beam, beamU, motes, moteU, pad, padRing, padCone, strips, set: (f, sun, beamK, padK) => {
    const d = sun.clone().negate().normalize(); beam.position.copy(WIN.c).add(V(0, 0, -0.1)); beam.quaternion.setFromUnitVectors(V(0, -1, 0), d); beamU.uK.value = beamK;
    moteU.uT.value = f / 30; moteU.uDir.value.copy(d); moteU.uK.value = 0.4 + 0.6 * beamK; (padCone.material as THREE.ShaderMaterial).uniforms.uK.value = padK; padRing.scale.setScalar(0.9 + 0.1 * padK); } };
};

// ---------------------------------------------------------------- RULER and FINGER
export const CM = 0.05;                                                          // one centimetre on the model ruler
export type Ruler = { root: THREE.Group; span: THREE.Mesh; capA: THREE.Mesh; capB: THREE.Mesh; set: (k: number) => void };
const buildRuler = (): Ruler => {
  const root = new THREE.Group(), L = 21 * CM;
  const body = mesh(new RoundedBoxGeometry(L, 0.2, 0.025, 3, 0.008), pbr("#bff4ff", 0.06, 0, { transparent: true, opacity: 0.4, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, envMapIntensity: 1.8 }));
  body.position.x = L / 2 - CM / 2; body.castShadow = false; root.add(body);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(L, 0.006, 0.027), add("#bff4ff", 0.9, 0.8)); edge.position.set(L / 2 - CM / 2, 0.097, 0); root.add(edge);
  const NT = 201, ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0035, 1, 0.028), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(1.3), toneMapped: false, fog: false }), NT), m4 = new THREE.Matrix4();
  for (let i = 0; i < NT; i++) { const h = i % 50 === 0 ? 0.09 : i % 10 === 0 ? 0.07 : i % 5 === 0 ? 0.045 : 0.028; m4.compose(V(i * CM * 0.1, 0.1 - h / 2, 0), new THREE.Quaternion(), V(1, h, 1)); ticks.setMatrixAt(i, m4); }
  root.add(ticks);
  const span = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd34a").multiplyScalar(2.4), toneMapped: false, fog: false, transparent: true, opacity: 0.95 }));
  span.position.y = -0.03; root.add(span);
  const capG = new THREE.BoxGeometry(0.008, 0.2, 0.034), capM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd34a").multiplyScalar(2.8), toneMapped: false, fog: false });
  const capA = new THREE.Mesh(capG, capM), capB = new THREE.Mesh(capG, capM); root.add(capA, capB);
  return { root, span, capA, capB, set: (k) => { const w = Math.max(0.0001, 3.8 * CM * k); span.scale.set(w, 1, 1); span.position.x = w / 2; span.visible = k > 0.005; capA.position.set(0, 0, 0); capB.position.set(w, 0, 0); capB.visible = capA.visible = k > 0.005; } };
};
export type Finger = { root: THREE.Group; edge: THREE.Mesh; set: (k: number) => void };
const buildFinger = (): Finger => {
  const root = new THREE.Group(), skin = pbr("#e8a988", 0.55, 0, { sheen: 0.6, sheenColor: new THREE.Color("#ffd0b8"), clearcoat: 0.15 });
  const fg = new THREE.CapsuleGeometry(0.095, 0.5, 8, 24); fg.rotateZ(Math.PI / 2); root.add(mesh(fg, skin));
  for (const x of [-0.05, 0.12]) { const cr = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.004, 6, 32, Math.PI), pbr("#c98466", 0.7)); cr.rotation.set(0, Math.PI / 2, Math.PI / 2); cr.position.set(x, 0, 0); root.add(cr); }
  const nailG = new THREE.SphereGeometry(1, 32, 16, 0, Math.PI, 0, Math.PI / 2); nailG.rotateX(-Math.PI / 2); nailG.scale(0.11, 0.07, 0.022);
  const nail = mesh(nailG, pbr("#ffd2cf", 0.15, 0, { clearcoat: 1, clearcoatRoughness: 0.05 })); nail.rotation.set(0, Math.PI / 2, 0); nail.position.set(0.25, 0.0, 0.08); nail.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
  nail.position.set(0.24, 0.088, 0); root.add(nail);
  const edge = mesh(new RoundedBoxGeometry(1, 0.012, 0.13, 2, 0.005), pbr("#fff4ee", 0.3, 0, { clearcoat: 0.8 })); edge.position.set(0.34, 0.088, 0); root.add(edge);
  return { root, edge, set: (k) => { const w = 0.015 + 0.04 * k; edge.scale.set(w, 1, 1); edge.position.x = 0.335 + w / 2; } };
};

// ---------------------------------------------------------------- GRAPH (illustrative, not real data)
export const GRAPH = { W: 1.5, H: 0.9 };
export const graphY = (x: number) => 0.12 + 0.12 * x + 0.16 * Math.sin(x * TAU * 4.2) * (0.85 + 0.15 * Math.sin(x * 9.1)) + 0.04 * Math.sin(x * TAU * 11.3);
export type Graph = { root: THREE.Group; curve: THREE.Mesh; trend: THREE.Mesh; dot: THREE.Mesh; frameMat: THREE.MeshBasicMaterial; set: (k: number, trendK: number, show: number) => void };
const buildGraph = (): Graph => {
  const root = new THREE.Group(), { W, H } = GRAPH;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.2, H + 0.2), new THREE.MeshBasicMaterial({ color: "#0a2a44", transparent: true, opacity: 0.45, depthWrite: false, fog: false })); glass.position.set(W / 2, H / 2, -0.01); root.add(glass);
  const frameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#5ff2ff").multiplyScalar(1.8), toneMapped: false, transparent: true, fog: false, depthWrite: false });
  const bar = (w: number, h: number, x: number, y: number) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), frameMat); b.position.set(x, y, 0); root.add(b); };
  bar(W + 0.2, 0.012, W / 2, -0.1); bar(W + 0.2, 0.012, W / 2, H + 0.1); bar(0.012, H + 0.2, -0.1, H / 2); bar(0.012, H + 0.2, W + 0.1, H / 2);
  bar(W, 0.016, W / 2, 0); bar(0.016, H, 0, H / 2);
  const gridM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#5ff2ff").multiplyScalar(0.5), transparent: true, opacity: 0.35, toneMapped: false, depthWrite: false, fog: false });
  for (let i = 1; i < 6; i++) { const g = new THREE.Mesh(new THREE.PlaneGeometry(0.005, H), gridM); g.position.set((W * i) / 6, H / 2, -0.005); root.add(g); }
  for (let i = 1; i < 4; i++) { const g = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.005), gridM); g.position.set(W / 2, (H * i) / 4, -0.005); root.add(g); }
  const pts = Array.from({ length: 400 }, (_, i) => { const x = i / 399; return V(x * W, graphY(x) * H, 0.005); });
  const curve = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 800, 0.008, 6, false), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7dffd2").multiplyScalar(2.2), toneMapped: false, fog: false })); root.add(curve);
  const trend = dashed(new THREE.LineCurve3(V(0, 0.12 * H, 0.01), V(W, 0.24 * H, 0.01)), 0.007, "#ffd34a", 2.2, 26, false); root.add(trend);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(3), toneMapped: false, fog: false })); root.add(dot);
  root.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
  const idx = curve.geometry.index!.count;
  return { root, curve, trend, dot, frameMat, set: (k, trendK, show) => { const kk = clamp(k); curve.geometry.setDrawRange(0, Math.floor((idx * kk) / 6) * 6); curve.visible = kk > 0.002;
    (trend.material as THREE.MeshBasicMaterial).opacity = trendK; trend.visible = trendK > 0.01; dot.visible = kk > 0.002 && kk < 0.999; dot.position.set(kk * W, graphY(kk) * H, 0.01);
    root.scale.setScalar(0.0001 + 0.9999 * show); frameMat.opacity = show; } };
};

// ---------------------------------------------------------------- OBSERVATORY (a night hill)
export const hillH = (x: number, z: number) => { const n = HN(x * 0.08 + 7, 1.3, z * 0.08 + 7), m = HN(x * 0.3, 4.1, z * 0.3), d = Math.hypot(x, z);
  const hill = 1.6 * Math.exp(-(d * d) / 60) - 0.04 * d, rough = 2.2 * (n - 0.5) + 0.35 * (m - 0.5);
  return sstep(2.2, 5.5, d) * (hill + rough * sstep(1, 12, d)) + (1 - sstep(2.2, 5.5, d)) * 1.6 + 0.03 * (m - 0.5); };
const HN = noise3(707);
export type Observatory = { root: THREE.Group; scope: THREE.Group; mouth: THREE.Object3D; slit: THREE.Mesh; door: THREE.PointLight; aim: (dir: THREE.Vector3) => void };
const pine = () => { const parts: THREE.BufferGeometry[] = [];
  const col = (g: THREE.BufferGeometry, c: THREE.Color, k: number) => { const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i); const cc = c.clone().offsetHSL(0, 0, k * y); a.set([cc.r, cc.g, cc.b], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
  const trunk = new THREE.CylinderGeometry(0.035, 0.05, 0.4, 8); trunk.translate(0, 0.2, 0); parts.push(col(trunk, new THREE.Color("#4a3322"), 0));
  [[0.42, 0.55, 0.35], [0.33, 0.48, 0.65], [0.23, 0.42, 0.92]].forEach(([r, h, y]) => { const c = new THREE.ConeGeometry(r, h, 10, 1); c.translate(0, y + h / 2 - 0.1, 0); parts.push(col(c, new THREE.Color("#1f5a38"), 0.18)); });
  return mergeGeometries(parts.map((g) => { g.deleteAttribute("uv"); return g.index ? g.toNonIndexed() : g; }))!; };
const buildObservatory = (): Observatory => {
  const root = new THREE.Group(), r = rand(1123), S = 70, SEG = 260;
  const g = new THREE.PlaneGeometry(S, S, SEG, SEG); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), G1 = new THREE.Color("#2c5a34"), G2 = new THREE.Color("#4a7a3a"), ROCK = new THREE.Color("#6b6f78"), PATH = new THREE.Color("#a89a80");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = hillH(x, z); p.setY(i, y); const n = HN(x * 0.5, 2.2, z * 0.5);
    c.copy(G1).lerp(G2, n); if (n > 0.66) c.lerp(ROCK, (n - 0.66) * 2.5); if (Math.hypot(x, z) < 2.4) c.copy(PATH).lerp(G1, 0.25); col.set([c.r, c.g, c.b], i * 3); }
  g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const ground = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); root.add(ground);
  const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); sway(tm, 0.05, "driftPine");
  const NT = 1500, trees = new THREE.InstancedMesh(pine(), tm, NT), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1), tc = new THREE.Color();
  for (let i = 0; i < NT; i++) { let x = 0, z = 0; do { x = (r() - 0.5) * S * 0.9; z = (r() - 0.5) * S * 0.9; } while (Math.hypot(x, z) < 4.2 || Math.hypot(x - 2.2, z - 5.6) < 5 || HN(x * 0.15, 9, z * 0.15) < 0.42);
    const k = 0.9 + 1.4 * r(); q.setFromEuler(new THREE.Euler(0, r() * TAU, (r() - 0.5) * 0.08)); s.set(k, k * (0.9 + 0.5 * r()), k); m4.compose(V(x, hillH(x, z) - 0.05, z), q, s); trees.setMatrixAt(i, m4); trees.setColorAt(i, tc.setHSL(0, 0, 0.75 + 0.4 * r())); }
  root.add(trees);
  const blade = new THREE.PlaneGeometry(0.02, 0.22, 1, 3); blade.translate(0, 0.11, 0); const tuftParts = [0, 1, 2, 3].map((i) => { const b = blade.clone(); b.rotateZ((i - 1.5) * 0.25); b.rotateY(i * 1.1); return b; });
  const tuft = mergeGeometries(tuftParts)!, gm = new THREE.MeshStandardMaterial({ color: "#5a9a48", roughness: 0.8, side: THREE.DoubleSide }); sway(gm, 1.6, "driftGrass");
  const NG = 7000, grass = new THREE.InstancedMesh(tuft, gm, NG); grass.castShadow = false;
  for (let i = 0; i < NG; i++) { const a = r() * TAU, d = 2.0 + 11 * r() ** 1.4, x = Math.cos(a) * d, z = Math.sin(a) * d, k = 0.7 + 0.8 * r(); q.setFromEuler(new THREE.Euler(0, r() * TAU, 0)); s.set(k, k * (0.8 + 0.7 * r()), k); m4.compose(V(x, hillH(x, z) - 0.02, z), q, s); grass.setMatrixAt(i, m4); grass.setColorAt(i, tc.setHSL(0.27 + 0.05 * r(), 0.4, 0.3 + 0.2 * r())); }
  root.add(grass);
  // the building: a white drum, a dome with a lit slit, a telescope that aims
  const white = pbr("#e8eef4", 0.4, 0.15, { clearcoat: 0.5 }), Y0 = 1.6;
  const drum = mesh(new THREE.CylinderGeometry(1.15, 1.2, 1.3, 64), white); drum.position.y = Y0 + 0.65; root.add(drum);
  const ring = mesh(new THREE.TorusGeometry(1.16, 0.04, 10, 96), pbr("#9fb6c8", 0.3, 0.8)); ring.rotation.x = Math.PI / 2; ring.position.y = Y0 + 1.3; root.add(ring);
  const domeG = new THREE.SphereGeometry(1.16, 64, 32, 0, TAU, 0, Math.PI / 2), dome = mesh(domeG, pbr("#f2f6fa", 0.25, 0.45, { clearcoat: 1 })); dome.position.y = Y0 + 1.3; root.add(dome);
  const slitPts = Array.from({ length: 40 }, (_, i) => { const a = (i / 39) * (Math.PI / 2 + 0.05); return V(0, Math.sin(a) * 1.17, Math.cos(a) * 1.17); });
  const slit = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(slitPts), 80, 0.17, 4, false), emissiveGlow("#ffb45a", 1.6)); slit.scale.set(1, 1, 1); slit.position.y = Y0 + 1.3; root.add(slit);
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, wdw = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.24, 0.04, 2, 0.02), emissiveGlow("#ffc070", 2.0)); wdw.position.set(Math.sin(a) * 1.19, Y0 + 0.8, Math.cos(a) * 1.19); wdw.rotation.y = a; root.add(wdw); }
  const doorM = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.7, 0.05, 2, 0.03), emissiveGlow("#ffc070", 2.4)); doorM.position.set(0.55, Y0 + 0.36, 1.02); doorM.rotation.y = 0.5; root.add(doorM);
  const door = new THREE.PointLight("#ffb060", 5, 7, 1.6); door.position.set(0.9, Y0 + 0.7, 1.7); root.add(door);
  const scope = new THREE.Group(); scope.position.set(0, Y0 + 1.25, 0); root.add(scope);
  const tube = mesh(new THREE.CylinderGeometry(0.17, 0.2, 1.6, 32), pbr("#f4f7fb", 0.25, 0.4, { clearcoat: 1 })); tube.position.y = 0.55; scope.add(tube);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.16, 32), emissiveGlow("#7dff9a", 1.4)); lens.rotation.x = -Math.PI / 2; lens.position.y = 1.36; scope.add(lens);
  const mouth = new THREE.Object3D(); mouth.position.y = 1.38; scope.add(mouth);
  return { root, scope, mouth, slit, door, aim: (dir) => { const dd = dir.clone().normalize(); scope.quaternion.setFromUnitVectors(V(0, 1, 0), dd); slit.rotation.y = Math.atan2(dd.x, dd.z); } };
};

// ---------------------------------------------------------------- LUNAR SITE and the reflector array
const LN = noise3(1971), LCR = craterList(2021, 60).map((c) => ({ ...c, s: c.s * 0.9 }));
export const lunarH = (x: number, z: number) => { const n = LN(x * 0.18, 0.5, z * 0.18, 4), m = LN(x * 1.1, 2.5, z * 1.1, 3); let h = 0.9 * (n - 0.5) + 0.12 * (m - 0.5);
  for (let i = 0; i < 26; i++) { const cx = Math.sin(i * 12.9898) * 14, cz = Math.cos(i * 78.233) * 14 - 2, rr = 0.5 + 2.2 * Math.abs(Math.sin(i * 3.7)) ** 3, d = Math.hypot(x - cx, z - cz) / rr, D = 0.22 * rr;
    if (Math.hypot(cx, cz) < 3) continue; h += d < 1 ? -D * (1 - d * d) : 0.3 * D * Math.exp(-((d - 1) ** 2) / 0.08); }
  return h * sstep(0.8, 3.0, Math.hypot(x, z)) + 0.02 * (m - 0.5); };
export type Lunar = { root: THREE.Group; array: THREE.Group; face: THREE.Object3D };
const buildLunar = (): Lunar => {
  void LCR;
  const root = new THREE.Group(), S = 40, SEG = 240, g = new THREE.PlaneGeometry(S, S, SEG, SEG); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = lunarH(x, z); p.setY(i, y); const n = LN(x * 0.9, 7, z * 0.9, 3); c.setRGB(0.42 + 0.14 * n, 0.41 + 0.14 * n, 0.4 + 0.13 * n); col.set([c.r, c.g, c.b], i * 3); }
  g.computeVertexNormals(); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  root.add(mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97 })));
  const r = rand(77), NR = 500, rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.1, 1), new THREE.MeshStandardMaterial({ color: "#8a8a8e", roughness: 0.95, flatShading: true }), NR), m4 = new THREE.Matrix4();
  for (let i = 0; i < NR; i++) { const a = r() * TAU, d = 1.2 + 14 * r() ** 1.3, x = Math.cos(a) * d, z = Math.sin(a) * d, k = 0.3 + 1.6 * r() ** 3; m4.compose(V(x, lunarH(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), V(k, k * 0.7, k)); rocks.setMatrixAt(i, m4); }
  rocks.castShadow = true; rocks.receiveShadow = true; root.add(rocks);
  const array = new THREE.Group(); array.position.set(0, lunarH(0, 0) + 0.18, 0); root.add(array);
  const metal = pbr("#c8ccd2", 0.28, 0.85, { clearcoat: 0.4 }), dark = pbr("#20242c", 0.3, 0.6);
  const face = new THREE.Group(); face.rotation.x = -0.55; array.add(face);
  face.add(mesh(new RoundedBoxGeometry(0.95, 0.06, 0.66, 2, 0.015), metal));
  const NC = 10 * 7, cells = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 6), pbr("#e6f4ff", 0.04, 1.0, { clearcoat: 1, envMapIntensity: 2.2 }), NC);
  const rims = new THREE.InstancedMesh(new THREE.TorusGeometry(0.038, 0.006, 6, 6), dark, NC);
  for (let i = 0; i < NC; i++) { const cx = (i % 10) - 4.5, cz = Math.floor(i / 10) - 3; m4.makeTranslation(cx * 0.085, 0.04, cz * 0.085); cells.setMatrixAt(i, m4); m4.compose(V(cx * 0.085, 0.05, cz * 0.085), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), V(1, 1, 1)); rims.setMatrixAt(i, m4); }
  face.add(cells, rims);
  for (const [x, z] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) { const leg = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 8), metal); leg.position.set(x, -0.12, z); array.add(leg); }
  const faceN = new THREE.Object3D(); faceN.position.y = 0.06; face.add(faceN);
  return { root, array, face: faceN };
};

// ---------------------------------------------------------------- DOTS (a pulse drawn as glowing dots; additive)
export type Dots = { mesh: THREE.InstancedMesh; set: (pts: { p: THREE.Vector3; s: number; k: number }[]) => void };
const buildDots = (n: number, color: string): Dots => {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), n);
  m.castShadow = false; m.renderOrder = 8; const base = new THREE.Color(color), m4 = new THREE.Matrix4(), cc = new THREE.Color();
  for (let i = 0; i < n; i++) m.setColorAt(i, base);
  return { mesh: m, set: (pts) => { for (let i = 0; i < n; i++) { const q = pts[i]; if (!q || q.k <= 0.001) { m4.makeScale(0, 0, 0); m4.setPosition(0, -500, 0); m.setMatrixAt(i, m4); continue; }
    m4.makeScale(q.s, q.s, q.s); m4.setPosition(q.p); m.setMatrixAt(i, m4); m.setColorAt(i, cc.copy(base).multiplyScalar(2.4 * q.k)); }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog; warm: THREE.PointLight;
  mike: Mike; sky: Sky; earth: Earth; moon: Moon; miniMoon: Moon; diag: Diagram; station: Station; ruler: Ruler; finger: Finger; graph: Graph; obs: Observatory; lunar: Lunar; dots: Dots; sway: typeof swayU };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#050a1a"), 200, 400); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10, x = g.attributes.position.getX(i) / 10; c.set(y > 0.55 ? "#9fe8ff" : y > 0 ? (x > 0.3 ? "#ffd8a0" : "#3a5a9a") : "#0c1430"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.5;
  const key = new THREE.DirectionalLight("#ffe7c0", 3.0); scene.add(key, key.target);
  softShadows(key, { size: 5, mapSize: 4096, far: 80 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
  const rim = new THREE.DirectionalLight("#5ff2ff", 1.6); scene.add(rim, rim.target);
  const fill = new THREE.HemisphereLight("#6f8fd8", "#141a38", 0.7); scene.add(fill);
  const front = new THREE.DirectionalLight("#bfe6ff", 0.5); scene.add(front, front.target);
  const warm = new THREE.PointLight("#ffb46a", 0, 8, 1.5); scene.add(warm);
  const dot = dotTexture();
  const sky = buildSky(); scene.add(sky.root);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const earth = buildEarth(), moon = buildMoon(), miniMoon = { root: new THREE.Group(), ball: new THREE.Mesh(moon.ball.geometry, moon.ball.material) };
  miniMoon.root.add(miniMoon.ball); miniMoon.ball.castShadow = true;
  const diag = buildDiagram(), station = buildStation(dot), ruler = buildRuler(), finger = buildFinger(), graph = buildGraph(), obs = buildObservatory(), lunar = buildLunar(), dots = buildDots(60, "#7dff9a");
  scene.add(earth.root, moon.root, miniMoon.root, diag.root, station.root, ruler.root, finger.root, graph.root, obs.root, lunar.root, dots.mesh);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  return { scene, key, rim, front, fill, fog, warm, mike, sky, earth, moon, miniMoon, diag, station, ruler, finger, graph, obs, lunar, dots, sway: swayU };
};
export type Name = "mike" | "sky" | "earth" | "moon" | "miniMoon" | "diag" | "station" | "ruler" | "finger" | "graph" | "obs" | "lunar" | "dots";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, sky: w.sky.root, earth: w.earth.root, moon: w.moon.root, miniMoon: w.miniMoon.root, diag: w.diag.root, station: w.station.root, ruler: w.ruler.root,
    finger: w.finger.root, graph: w.graph.root, obs: w.obs.root, lunar: w.lunar.root, dots: w.dots.mesh };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
