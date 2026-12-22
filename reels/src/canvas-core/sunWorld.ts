// THE WORLD of "The Sun's Hidden Sound Waves!": characters and props built once (memo) and posed from the frame alone
// by sun.ts.
//
//   Sun          a stylised glowing Sun: a granulated, limb-darkened disc with a dark coronal hole (a patch where
//                magnetic field lines open into space), layered halos, faint corona streamers (for the eclipse) and
//                a ripple "cutaway" card: a translucent window in which compression waves are drawn (never outside it).
//   Field lines  open magnetic field lines from the coronal hole, drawn as glowing tubes that can wiggle sideways
//                (Alfvén-like, transverse); glowing particles stream outward along them (the solar wind).
//   Plasma       a slab of glowing particles that a compressive (sound-like) wave squeezes and spreads as it travels,
//                with energy glow; the same slab ends at a hard edge for the "no sound in a vacuum" diagram.
//   Site         a night-blue eclipse landscape: hills, a small white observatory dome, a telescope on a mount.
//   Spacecraft   two generic, unbranded probes (one with a round heat shield, one with long solar wings).
//   Earth        Earth (from the GPS film) with a stylised magnetosphere, dipole loops, soft aurora rings and a small
//                generic satellite.
//   Observatory  Mike's orbital observatory (from the Webb film), his pod (from the Webb film), a hologram two-stage
//                rocket (an analogy) and a small solar model with an inner gold zone and an outer cyan zone.
// ALL OF IT IS AN ARTIST'S IMPRESSION: sizes, distances, colours and speeds are schematic; colours are not a temperature
// or measurement scale. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3, atmosphere } from "./cleoWorld";
import { haloCard } from "./glowWorld";
import { buildPod, buildObservatory, galaxyTexture, haloM, type Pod, type Observatory } from "./webbWorld";
import { buildEarth, type Earth } from "./gpsWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const bill = <T extends THREE.Object3D>(m: T) => { m.userData.bill = true; return m; };
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
const add = (color: THREE.ColorRepresentation, opacity = 0.5, map?: THREE.Texture) => new THREE.MeshBasicMaterial({ color, map: map ?? null, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** soft glowing dots for an InstancedMesh of unit planes: each instance faces the camera (instance scale = size) */
export const dotsMat = (map: THREE.Texture, color: THREE.ColorRepresentation, k = 1.6) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map }, col: { value: new THREE.Color(color).multiplyScalar(k) }, op: { value: 1 } },
  vertexShader: "varying vec2 vUv; varying vec3 vC; void main(){ vUv = uv; vec4 c = viewMatrix * modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0); float s = length(instanceMatrix[0].xyz) * length(modelMatrix[0].xyz); c.xy += position.xy * s; vC = vec3(1.0);\n#ifdef USE_INSTANCING_COLOR\n vC = instanceColor;\n#endif\n gl_Position = projectionMatrix * c; }",
  fragmentShader: "uniform sampler2D map; uniform vec3 col; uniform float op; varying vec2 vUv; varying vec3 vC; void main(){ float a = texture2D(map, vUv).a * op; gl_FragColor = vec4(col * vC * a, a); }",
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
});

// ---------------------------------------------------------------- THE SUN
export const HOLE = V(0.32, 0.62, 0.72).normalize();          // the coronal hole's centre (the Sun's local frame)
const SUN_TEX = (() => { const W = 512, H = 256, fbm = noise3(4001), fine = noise3(4002);
  return dataTex(W, H, (d) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lon = (x / W) * TAU, lat = (0.5 - y / H) * Math.PI, cx = Math.cos(lat) * Math.cos(lon), cy = Math.sin(lat), cz = Math.cos(lat) * Math.sin(lon);
    const g = fine(cx * 22 + 9, cy * 22 + 9, cz * 22 + 9, 2), n = fbm(cx * 3 + 4, cy * 3 + 4, cz * 3 + 4, 4);
    const cell = 0.35 + 0.65 * sst(0.3, 0.72, g), k = 0.55 + 0.45 * cell * (0.75 + 0.5 * n);
    d.set([255, Math.round(Math.min(255, 95 + 140 * k)), Math.round(Math.min(255, 20 + 110 * k * k * k)), 255], (y * W + x) * 4); } }); })();
const sunMat = () => new THREE.ShaderMaterial({
  uniforms: { map: { value: SUN_TEX }, hole: { value: HOLE.clone() }, holeK: { value: 1 }, gain: { value: 1.25 } },
  vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vL; varying vec3 vV; void main(){ vUv = uv; vL = normalize(position); vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }",
  fragmentShader: "uniform sampler2D map; uniform vec3 hole; uniform float holeK; uniform float gain; varying vec2 vUv; varying vec3 vN; varying vec3 vL; varying vec3 vV; void main(){ vec3 c = texture2D(map, vUv).rgb; float mu = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0); float limb = 0.5 + 0.5*pow(mu, 0.45); float h = smoothstep(0.955, 0.985, dot(normalize(vL), normalize(hole))) * holeK; c = mix(c, vec3(0.30, 0.10, 0.06), h*0.8); gl_FragColor = vec4(c*limb*gain, 1.0); }",
  toneMapped: false, fog: false,
});
/** radial corona streamers (for the eclipse), alpha = brightness */
const STREAM_TEX = (() => { const S = 256, r = rand(4010), spokes = Array.from({ length: 16 }, () => [r() * TAU, 0.05 + 0.12 * r(), 0.5 + 0.5 * r()]);
  return dataTex(S, S, (d) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = (x + 0.5) / S * 2 - 1, dy = (y + 0.5) / S * 2 - 1, rr = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    let s = 0.25; for (const [a0, w, k] of spokes) { let da = Math.abs(a - a0); da = Math.min(da, TAU - da); s += k * Math.exp(-(da * da) / (w * w * (0.3 + rr))); }
    const fall = rr < 0.27 ? 1 : Math.pow(0.27 / rr, 3.2) * (1 - sst(0.85, 1, rr)), v = Math.min(1, fall * s);
    d.set([255, 255, 255, Math.round(255 * v)], (y * S + x) * 4); } }, false); })();
/** concentric compression ripples inside a soft-edged window; phase moves them outward */
export const rippleMat = (color: string, opacity = 0.9, backing?: string) => new THREE.ShaderMaterial({
  uniforms: { bg: { value: new THREE.Color(backing ?? "#000000") }, bgA: { value: backing ? 0.8 : 0 }, phase: { value: 0 }, op: { value: opacity }, col: { value: new THREE.Color(color) }, k: { value: 26 }, center: { value: new THREE.Vector2(0.5, 0.0) }, cutX: { value: 2 }, edge: { value: 0.48 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: "uniform vec3 bg; uniform float bgA; uniform float phase; uniform float op; uniform vec3 col; uniform float k; uniform vec2 center; uniform float cutX; uniform float edge; varying vec2 vUv; void main(){ vec2 q = vUv - vec2(0.5); float win = 1.0 - smoothstep(edge-0.03, edge, length(q)); float r = length(vUv - center); float w = 0.5+0.5*sin(r*k - phase); float bands = pow(w, 3.0); float fade = 1.0 - smoothstep(0.0, 1.1, r); float cut = 1.0 - smoothstep(cutX-0.01, cutX, vUv.x); float a = (0.18 + 0.82*bands) * fade * win * cut * op; float rim = smoothstep(edge-0.03, edge-0.01, length(q)) * win * op; if (bgA > 0.0) { float m = (0.15 + 0.85*bands) * fade * cut; gl_FragColor = vec4(mix(bg, col*1.3, m) + vec3(rim), win*op*bgA + rim*0.2); return; } gl_FragColor = vec4(col*(0.6+0.9*bands) + vec3(rim*0.6), clamp(a + rim*0.5, 0.0, 1.0)); }",
  transparent: true, depthWrite: false, blending: backing ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false, fog: false, side: THREE.DoubleSide,
});
export type Sun = { root: THREE.Group; core: THREE.Mesh; mat: THREE.ShaderMaterial; halos: THREE.Mesh[]; streamers: THREE.Mesh; cut: THREE.Mesh; cutMat: THREE.ShaderMaterial; hot: THREE.Mesh };
const buildSun = (): Sun => { const root = new THREE.Group(), mat = sunMat();
  const core = mesh(sphere(1, 96, 64), mat); root.add(core);
  const halos = [haloCard("#fff0b0", 2.9, 0.7), haloCard("#ffc85a", 4.6, 0.4), haloCard("#ff8a3a", 8, 0.2)]; halos.forEach((h) => root.add(h));
  const streamers = bill(mesh(new THREE.PlaneGeometry(9, 9), add("#eaf4ff", 0.0, STREAM_TEX))); root.add(streamers);
  // the "hotter" overlay: a separate magenta-violet shell (an illustrative overlay, not a colour scale)
  const hot = bill(mesh(new THREE.RingGeometry(1.05, 2.6, 96), new THREE.ShaderMaterial({ uniforms: { op: { value: 0 } },
    vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "uniform float op; varying vec2 vP; void main(){ float r = length(vP); float a = smoothstep(1.05, 1.25, r) * (1.0 - smoothstep(1.4, 2.6, r)); gl_FragColor = vec4(vec3(1.0, 0.35, 0.85)*a*op, a*op); }",
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false, side: THREE.DoubleSide })));
  root.add(hot);
  const cutMat = rippleMat("#ffe27a", 0, "#4a1406"); const cut = bill(mesh(new THREE.PlaneGeometry(1, 1), cutMat)); root.add(cut);
  return { root, core, mat, halos, streamers, cut, cutMat, hot };
};

// ---------------------------------------------------------------- OPEN FIELD LINES + THE SOLAR WIND
/** a tube whose points wiggle sideways (along `perp`) as a travelling wave: amp * sin(k*s - phase), growing with s */
const lineMat = (color: string, perp: THREE.Vector3) => new THREE.ShaderMaterial({
  uniforms: { phase: { value: 0 }, amp: { value: 0 }, k: { value: 18 }, op: { value: 0.7 }, col: { value: new THREE.Color(color) }, perp: { value: perp }, len: { value: 1 } },
  vertexShader: "uniform float phase; uniform float amp; uniform float k; uniform vec3 perp; uniform float len; varying float vS; void main(){ vS = uv.x; float g = smoothstep(0.0, 0.25, uv.x); vec3 p = position + perp * amp * g * sin(uv.x*k - phase) * (0.3 + uv.x); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }",
  fragmentShader: "uniform float op; uniform vec3 col; uniform float len; varying float vS; void main(){ float a = op * (1.0 - smoothstep(0.75, 1.0, vS)) * step(vS, len); gl_FragColor = vec4(col*a, a); }",
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
});
export type Lines = { root: THREE.Group; curves: THREE.CatmullRomCurve3[]; mats: THREE.ShaderMaterial[]; perps: THREE.Vector3[]; parts: THREE.InstancedMesh; seeds: { line: number; off: number; sp: number; s: number }[];
  set: (o: { phase: number; amp: number; op?: number; len?: number; k?: number }) => void; flow: (t: number, o: { phase: number; amp: number; k?: number; size?: number; max?: number; boost?: (s: number) => number }) => void };
const buildLines = (n: number, seed: number, reach: number, spread: number, color: string, dot: THREE.Texture): Lines => {
  const root = new THREE.Group(), r = rand(seed), curves: THREE.CatmullRomCurve3[] = [], mats: THREE.ShaderMaterial[] = [], perps: THREE.Vector3[] = [];
  const up = Math.abs(HOLE.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0), e1 = up.clone().cross(HOLE).normalize(), e2 = HOLE.clone().cross(e1).normalize();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.4, rr = Math.sqrt((i + 0.5) / n) * 0.3, off = e1.clone().multiplyScalar(Math.cos(a) * rr).add(e2.clone().multiplyScalar(Math.sin(a) * rr));
    const pts: THREE.Vector3[] = []; for (let k = 0; k <= 12; k++) { const s = k / 12, d = HOLE.clone().add(off.clone().multiplyScalar(1 + spread * Math.sqrt(s) * 3)).normalize(); pts.push(d.multiplyScalar(1.0 + reach * s)); }
    const c = new THREE.CatmullRomCurve3(pts); curves.push(c);
    const pp = c.getTangentAt(0.5).clone().cross(V(0.3, 1, 0.2)).normalize(); perps.push(pp);
    const m = lineMat(color, pp); mats.push(m); root.add(mesh(new THREE.TubeGeometry(c, 160, 0.008 + 0.004 * r(), 6, false), m));
  }
  const NP = n * 14, parts = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), dotsMat(dot, "#fff2c0", 1.6), NP);
  root.add(parts);
  const seeds = Array.from({ length: NP }, (_, j) => ({ line: j % n, off: r(), sp: 0.7 + 0.6 * r(), s: 0.6 + 0.8 * r() }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(1, 1, 1), p = V(0, 0, 0);
  const set: Lines["set"] = (o) => mats.forEach((m) => { m.uniforms.phase.value = o.phase; m.uniforms.amp.value = o.amp; m.uniforms.op.value = o.op ?? 0.7; m.uniforms.len.value = o.len ?? 1; if (o.k) m.uniforms.k.value = o.k; });
  const flow: Lines["flow"] = (t, o) => { seeds.forEach((s, j) => { if (j >= (o.max ?? NP)) { m4.makeScale(0, 0, 0); parts.setMatrixAt(j, m4); return; }
    const u = (s.off + t * s.sp) % 1, c = curves[s.line]; c.getPointAt(u, p);
    const g = sst(0, 0.25, u), k = o.k ?? 18; p.addScaledVector(perps[s.line], o.amp * g * Math.sin(u * k - o.phase) * (0.3 + u));
    const z = (o.size ?? 0.06) * s.s * (1 - sst(0.85, 1, u)) * sst(0, 0.04, u) * (o.boost ? o.boost(u) : 1); sc.set(z, z, z); m4.compose(p, q, sc); parts.setMatrixAt(j, m4); });
    parts.instanceMatrix.needsUpdate = true; };
  return { root, curves, mats, perps, parts, seeds, set, flow };
};

// ---------------------------------------------------------------- PLASMA SLAB: a compressive wave in glowing particles
export type Slab = { root: THREE.Group; parts: THREE.InstancedMesh; base: THREE.Vector3[]; W: number; H: number; crests: THREE.Mesh[];
  set: (o: { phase: number; amp: number; k: number; axis: "x" | "y"; cut?: number; glow?: number; size?: number; f: number }) => void };
const buildSlab = (n: number, W: number, H: number, D: number, seed: number, dot: THREE.Texture, color: string): Slab => {
  const root = new THREE.Group(), r = rand(seed), base: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) base.push(V((r() - 0.5) * W, (r() - 0.5) * H, (r() - 0.5) * D));
  const parts = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), dotsMat(dot, "#ffffff", 1.5), n);
  root.add(parts);
  const tint = new THREE.Color(color), hotC = new THREE.Color("#fff6d0"), c = new THREE.Color();
  for (let i = 0; i < n; i++) parts.setColorAt(i, tint);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(1, 1, 1), p = V(0, 0, 0);
  const set: Slab["set"] = (o) => { base.forEach((b, i) => {
    const x0 = o.axis === "x" ? b.x : b.y, half = (o.axis === "x" ? W : H) / 2, u = x0 + half;            // distance along the wave's path
    const inside = o.cut === undefined || x0 < o.cut;
    const th = o.k * u - o.phase, env = inside ? 1 : 0, d = o.amp * Math.sin(th) * env;
    p.copy(b); if (o.axis === "x") p.x += d; else p.y += d;
    const dens = 1 + o.k * o.amp * Math.cos(th) * env * 1.2, jig = 0.012 * Math.sin(o.f * 0.21 + i * 1.7);
    p.x += jig; p.z += 0.01 * Math.cos(o.f * 0.17 + i);
    const z = (o.size ?? 0.09) * (0.45 + 0.55 * Math.max(0.2, dens)) * (0.6 + 0.4 * ((i * 7919) % 13) / 13); sc.set(z, z, z); m4.compose(p, q, sc); parts.setMatrixAt(i, m4);
    c.copy(tint).multiplyScalar(0.05 + 1.1 * Math.max(0, dens - 0.5) * Math.max(0, dens - 0.5)).lerp(hotC, Math.max(0, Math.min(1, (dens - 1) * 0.8)) * (o.glow ?? 1)); parts.setColorAt(i, c);
  }); parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true; };
  // soft glowing bars that mark the compressions (wave fronts); posed by the shot
  const CT = dataTex(64, 32, (d) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { const v = Math.exp(-Math.pow((y + 0.5) / 32 - 0.5, 2) * 40) * Math.sin(Math.PI * (x + 0.5) / 64); d.set([255, 255, 255, Math.round(255 * v)], (y * 64 + x) * 4); } }, false);
  const crests = Array.from({ length: 6 }, () => { const m = mesh(new THREE.PlaneGeometry(W * 1.1, 0.5), add("#ffc860", 0, CT)); m.visible = false; root.add(m); return m; });
  return { root, parts, base, W, H, crests, set };
};

// ---------------------------------------------------------------- THE ECLIPSE SITE: hills, a dome, a telescope
export type Site = { root: THREE.Group; dome: THREE.Group; scope: THREE.Group; tube: THREE.Group; screen: THREE.Mesh; moon: THREE.Mesh };
const buildSite = (): Site => { const root = new THREE.Group(), fbm = noise3(4020);
  const g = new THREE.PlaneGeometry(120, 80, 200, 120); g.rotateX(-Math.PI / 2); g.translate(0, 0, -25); const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), far = Math.max(0, -z - 6), y = (fbm(x * 0.05 + 3, 1, z * 0.05 + 3, 4) - 0.45) * (0.6 + far * 0.18) + 0.02 * Math.sin(x * 1.3); p.setY(i, Math.max(-0.4, y) * (Math.abs(x) < 4 && z > -3 ? 0.15 : 1));
    c.set("#1f3550").lerp(new THREE.Color("#2c4a3e"), sst(-2, 6, -z) * 0.5).lerp(new THREE.Color("#121c30"), sst(10, 40, -z)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const land = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); land.receiveShadow = true; root.add(land);
  // the dome: a white drum and hemisphere with a dark slit, on the right
  const dome = new THREE.Group(); dome.position.set(2.6, 0, -3.4); root.add(dome);
  const drum = mesh(cyl(1.25, 1.3, 1.3, 64), glossy("#e9eef6", 0.35)); drum.position.y = 0.65; dome.add(drum);
  const hemi = mesh(new THREE.SphereGeometry(1.28, 64, 32, 0, TAU, 0, Math.PI / 2), glossy("#f4f7fb", 0.25)); hemi.position.y = 1.3; dome.add(hemi);
  const slit = mesh(rbox(0.42, 1.5, 0.3, 0.05), satin("#13203a", 0.6)); slit.position.set(-0.55, 1.95, 0.75); slit.rotation.set(-0.7, -0.6, 0.35); dome.add(slit);
  const band = mesh(new THREE.TorusGeometry(1.29, 0.04, 10, 64), glossy("#17b8ab", 0.25)); band.rotation.x = Math.PI / 2; band.position.y = 1.31; dome.add(band);
  const door = mesh(rbox(0.5, 0.8, 0.06, 0.03), satin("#2a3b5c")); door.position.set(0, 0.4, 1.27); door.rotation.y = 0; dome.add(door);
  const lamp = mesh(sphere(0.05, 12, 8), emissiveGlow("#ffd98a", 1.6)); lamp.position.set(0, 0.9, 1.33); dome.add(lamp);
  // the telescope: a tripod, a mount, a white tube aimed at the sky, and a small screen
  const scope = new THREE.Group(); scope.position.set(-0.9, 0, -0.6); root.add(scope);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.3, leg = mesh(cyl(0.025, 0.03, 1.05, 10), metal("#c9d1e3")); leg.position.set(Math.cos(a) * 0.22, 0.48, Math.sin(a) * 0.22); leg.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); scope.add(leg); }
  const head = mesh(sphere(0.1, 20, 14), satin("#2a3b5c")); head.position.y = 0.98; scope.add(head);
  const tube = new THREE.Group(); tube.position.y = 1.02; scope.add(tube);
  const body = mesh(cyl(0.11, 0.11, 0.95, 32), glossy("#f2f5fb", 0.25)); body.position.y = 0.3; tube.add(body);
  const hood = mesh(cyl(0.135, 0.125, 0.22, 32), glossy("#17b8ab", 0.25)); hood.position.y = 0.82; tube.add(hood);
  const lens = mesh(new THREE.CircleGeometry(0.115, 32), new THREE.MeshPhysicalMaterial({ color: "#16233c", roughness: 0.05, clearcoat: 1, metalness: 0.2 })); lens.rotation.x = -Math.PI / 2; lens.position.y = 0.93; tube.add(lens);
  const finder = mesh(cyl(0.03, 0.03, 0.3, 12), glossy("#ffc93a", 0.3)); finder.position.set(0.15, 0.35, 0); tube.add(finder);
  const screen = mesh(rbox(0.42, 0.28, 0.04, 0.02), satin("#1a2840")); screen.position.set(0.3, 0.95, 0.12); scope.add(screen);
  const sface = mesh(new THREE.PlaneGeometry(0.36, 0.22), new THREE.MeshBasicMaterial({ color: "#0d1426", toneMapped: false })); sface.position.set(0, 0, 0.022); screen.add(sface);
  const ring = mesh(new THREE.RingGeometry(0.05, 0.075, 48), emissiveGlow("#eaf4ff", 1.2)); ring.position.set(0, 0, 0.026); screen.add(ring);
  shadowAll(root); land.castShadow = false;
  const moon = mesh(sphere(1, 64, 40), new THREE.MeshBasicMaterial({ color: "#070a12", fog: false }));
  return { root, dome, scope, tube, screen, moon };
};

// ---------------------------------------------------------------- SPACECRAFT (generic, unbranded)
const PANEL = dataTex(32, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) { const l = x % 8 === 0 || y % 8 === 0, c = l ? [190, 210, 240] : [30, 70, 170]; d.set([c[0], c[1], c[2], 255], (y * 32 + x) * 4); } });
export type Craft = { root: THREE.Group; light: THREE.Mesh };
/** a probe that flies close to the Sun: a big round heat shield in front, a slim body and small angled wings behind */
const buildProbe = (): Craft => { const root = new THREE.Group();
  const shield = mesh(cyl(0.62, 0.62, 0.1, 6).rotateX(Math.PI / 2), glossy("#f1ede4", 0.4)); shield.position.z = 0.55; root.add(shield);
  const rim = mesh(new THREE.TorusGeometry(0.62, 0.025, 8, 6).rotateZ(Math.PI / 6), metal("#c9d1e3")); rim.position.z = 0.55; root.add(rim);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU, st = mesh(cyl(0.015, 0.015, 0.5, 8), metal("#c9d1e3")); st.rotation.x = Math.PI / 2; st.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.3); root.add(st); }
  const body = mesh(cyl(0.18, 0.22, 0.55, 8).rotateX(Math.PI / 2), metal("#d8a64a", 0.35)); body.position.z = -0.05; root.add(body);
  for (const s of [-1, 1]) { const w = mesh(rbox(0.5, 0.02, 0.26, 0.01), new THREE.MeshPhysicalMaterial({ map: PANEL, roughness: 0.3, metalness: 0.3, clearcoat: 1 })); w.position.set(s * 0.42, 0, -0.15); w.rotation.z = s * 0.5; root.add(w); }
  const ant = mesh(cyl(0.008, 0.008, 0.5, 6), metal("#c9d1e3")); ant.rotation.x = Math.PI / 2; ant.position.set(0, 0.12, -0.55); root.add(ant);
  const light = mesh(sphere(0.03, 12, 8), emissiveGlow("#7fe7ff", 1.8)); light.position.set(0, 0.2, -0.2); root.add(light);
  shadowAll(root); return { root, light };
};
/** an orbiter: a boxy body with a dark heat shield, two long solar wings and a dish */
const buildOrbiter = (): Craft => { const root = new THREE.Group();
  const body = mesh(rbox(0.6, 0.5, 0.6, 0.04), metal("#d8a64a", 0.35)); root.add(body);
  const shield = mesh(rbox(0.75, 0.65, 0.06, 0.02), satin("#22252e", 0.6)); shield.position.z = 0.34; root.add(shield);
  for (const s of [-1, 1]) { const arm = mesh(cyl(0.015, 0.015, 0.3, 8), metal("#c9d1e3")); arm.rotation.z = Math.PI / 2; arm.position.x = s * 0.45; root.add(arm);
    for (let k = 0; k < 3; k++) { const w = mesh(rbox(0.42, 0.34, 0.02, 0.01), new THREE.MeshPhysicalMaterial({ map: PANEL, roughness: 0.3, metalness: 0.3, clearcoat: 1 })); w.position.set(s * (0.82 + k * 0.44), 0, 0); root.add(w); } }
  const boom = mesh(cyl(0.01, 0.01, 1.6, 6), metal("#c9d1e3")); boom.rotation.x = Math.PI / 2; boom.position.set(0, 0.2, -1.0); root.add(boom);
  const dish = mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, TAU, 0, Math.PI / 2.6), new THREE.MeshPhysicalMaterial({ color: "#f4f6fb", roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })); dish.position.set(0, -0.32, -0.1); dish.rotation.x = Math.PI; root.add(dish);
  const light = mesh(sphere(0.03, 12, 8), emissiveGlow("#7fe7ff", 1.8)); light.position.set(0.2, 0.28, -0.2); root.add(light);
  shadowAll(root); return { root, light };
};
/** a small generic satellite for the space-weather scene */
const buildSat = (): Craft => { const root = new THREE.Group();
  const body = mesh(rbox(0.36, 0.36, 0.5, 0.04), metal("#e0b84a", 0.35)); root.add(body);
  for (const s of [-1, 1]) { const w = mesh(rbox(0.7, 0.02, 0.3, 0.01), new THREE.MeshPhysicalMaterial({ map: PANEL, roughness: 0.3, metalness: 0.3, clearcoat: 1 })); w.position.set(s * 0.6, 0, 0); root.add(w); }
  const dish = mesh(new THREE.SphereGeometry(0.14, 20, 10, 0, TAU, 0, Math.PI / 2.6), new THREE.MeshPhysicalMaterial({ color: "#f4f6fb", roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide })); dish.position.set(0, -0.25, 0); dish.rotation.x = Math.PI; root.add(dish);
  const light = mesh(sphere(0.025, 12, 8), emissiveGlow("#7dff9a", 1.8)); light.position.set(0.1, 0.2, 0.2); root.add(light);
  shadowAll(root); return { root, light };
};

// ---------------------------------------------------------------- EARTH'S MAGNETIC SHIELD
export type Shield = { root: THREE.Group; earth: Earth; shell: THREE.Mesh; loops: THREE.Group; aurora: THREE.Mesh[]; sat: Craft; set: (o: { shell: number; loops: number; aurora: number }) => void };
const buildShield = (): Shield => { const root = new THREE.Group(), earth = buildEarth(); root.add(earth.root);
  // a teardrop envelope: blunt toward the Sun (+x), a long tail away (-x)
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 40; i++) { const t = i / 40, x = 3.2 - t * 12, r = t < 0.2 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.2) / 0.2, 2))) * 2.9 : 2.9 + (t - 0.2) * 1.2; prof.push(new THREE.Vector2(Math.max(0.001, r), x)); }
  const sg = new THREE.LatheGeometry(prof, 64); sg.rotateZ(-Math.PI / 2);
  const shell = mesh(sg, atmosphere("#5fd8ff", 2.2, 0.9)); root.add(shell);
  const loops = new THREE.Group(); root.add(loops); const lm = add("#7fe7ff", 0.45);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, L = i % 2 ? 2.1 : 1.6, pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 48; k++) { const lat = -1.2 + (2.4 * k) / 48, rr = L * Math.cos(lat) * Math.cos(lat); if (rr < 1.02) continue; pts.push(V(rr * Math.cos(lat) * Math.cos(a), rr * Math.sin(lat), rr * Math.cos(lat) * Math.sin(a))); }
    if (pts.length > 3) loops.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.012, 5, false), lm)); }
  const aurora = [1, -1].map((s) => { const m = mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 64), add("#7dffb0", 0)); m.rotation.x = Math.PI / 2; m.position.y = s * 0.91; root.add(m); return m; });
  const sat = buildSat(); sat.root.scale.setScalar(0.28); root.add(sat.root);
  const set: Shield["set"] = (o) => { (shell.material as THREE.ShaderMaterial).uniforms.uK.value = 0.55 * o.shell; shell.visible = o.shell > 0.01; lm.opacity = 0.45 * o.loops; loops.visible = o.loops > 0.01; aurora.forEach((m) => { (m.material as THREE.MeshBasicMaterial).opacity = 0.7 * o.aurora; m.visible = o.aurora > 0.01; }); };
  return { root, earth, shell, loops, aurora, sat, set };
};

// ---------------------------------------------------------------- HOLOGRAMS: a two-stage rocket (analogy) and a solar model
const holo = (color: string, opacity = 0.32) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
export type Rocket = { root: THREE.Group; s1: THREE.Group; s2: THREE.Group; flame1: THREE.Mesh; flame2: THREE.Mesh };
const buildRocket = (): Rocket => { const root = new THREE.Group(), gold = holo("#ffc84a", 0.42), cyan = holo("#62e6ff", 0.42), edgeG = emissiveGlow("#ffd36a", 1.3), edgeC = emissiveGlow("#7fe7ff", 1.3);
  const s1 = new THREE.Group(); root.add(s1); const s2 = new THREE.Group(); root.add(s2);
  s1.add(mesh(cyl(0.16, 0.16, 0.6, 32, ), gold)); for (const y of [-0.3, 0.3]) { const r = mesh(new THREE.TorusGeometry(0.16, 0.01, 6, 48), edgeG); r.rotation.x = Math.PI / 2; r.position.y = y; s1.add(r); }
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU, fin = mesh(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0.16, -0.12, 0), V(0, 0.18, 0)]).setIndex([0, 1, 2]), gold); fin.position.set(Math.cos(a) * 0.16, -0.18, Math.sin(a) * 0.16); fin.rotation.y = -a; s1.add(fin); }
  s1.position.y = 0.3;
  s2.add(mesh(cyl(0.13, 0.13, 0.42, 32), cyan)); const nose = mesh(new THREE.ConeGeometry(0.13, 0.3, 32), cyan); nose.position.y = 0.36; s2.add(nose);
  for (const y of [-0.21, 0.21]) { const r = mesh(new THREE.TorusGeometry(0.13, 0.01, 6, 48), edgeC); r.rotation.x = Math.PI / 2; r.position.y = y; s2.add(r); }
  s2.position.y = 0.81;
  const flame1 = mesh(new THREE.ConeGeometry(0.12, 0.45, 24, 1, true).rotateX(Math.PI), holo("#ffb040", 0.6)); flame1.position.y = -0.24; s1.add(flame1);
  const flame2 = mesh(new THREE.ConeGeometry(0.09, 0.35, 24, 1, true).rotateX(Math.PI), holo("#7fe7ff", 0.6)); flame2.position.y = -0.38; s2.add(flame2);
  return { root, s1, s2, flame1, flame2 };
};
export type Model = { root: THREE.Group; core: THREE.Mesh; inner: THREE.Mesh; innerMat: THREE.ShaderMaterial; lines: Lines; base: THREE.Group; beam: THREE.Mesh };
const buildModel = (dot: THREE.Texture): Model => { const root = new THREE.Group();
  const base = new THREE.Group(); root.add(base);
  base.add(mesh(cyl(0.4, 0.46, 0.1, 48), glossy("#1a2c4a", 0.3))); const pr = mesh(new THREE.TorusGeometry(0.41, 0.018, 8, 64), emissiveGlow("#ffd36a", 1.2)); pr.rotation.x = Math.PI / 2; pr.position.y = 0.05; base.add(pr);
  const beam = mesh(new THREE.CylinderGeometry(0.5, 0.36, 0.6, 48, 1, true), haloM("#ffd36a", 0.06)); beam.position.y = 0.35; base.add(beam);
  const sunG = new THREE.Group(); sunG.position.y = 1.0; root.add(sunG);
  const core = mesh(sphere(0.22, 48, 32), sunMat()); sunG.add(core); sunG.add(haloCard("#ffc85a", 0.9, 0.45)); sunG.add(haloCard("#ff8a3a", 1.6, 0.18));
  const innerMat = rippleMat("#ffd36a", 0.8); innerMat.uniforms.center.value.set(0.5, 0.5); innerMat.uniforms.k.value = 60; innerMat.uniforms.edge.value = 0.5;
  const inner = bill(mesh(new THREE.RingGeometry(0.0, 0.5, 64), innerMat)); (inner.geometry as THREE.BufferGeometry).computeBoundingSphere(); sunG.add(inner);
  // remap the ring geometry's uv to a 0..1 square so the ripple shader's centre is the Sun's
  { const g = inner.geometry as THREE.BufferGeometry, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 0.5, p.getY(i) + 0.5); uv.needsUpdate = true; }
  const lines = buildLines(10, 4050, 3.2, 0.25, "#7fe7ff", dot); lines.root.scale.setScalar(0.22); sunG.add(lines.root);
  return { root, core, inner, innerMat, lines, base, beam };
};

// ---------------------------------------------------------------- THE WORLD
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; stars: THREE.Points; near: THREE.Points };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; sun: Sun; lines: Lines; slab: Slab; vac: Slab; site: Site; probe: Craft; orbiter: Craft; shield: Shield; obs: Observatory; pod: Pod; rocket: Rocket; model: Model; vacBox: THREE.Group; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#0b1030"), 300, 600); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff1d8", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 9, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#7fe7ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffc98a", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfe0ff", "#1a1a3a", 0.8); scene.add(fill);
  const r = rand(4040), dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const sun = buildSun(); scene.add(sun.root);
  const lines = buildLines(22, 4041, 5.5, 0.32, "#7fe7ff", dot); sun.root.add(lines.root);
  const slab = buildSlab(2600, 3.2, 7.5, 1.0, 4042, dot, "#ffb24a"); scene.add(slab.root);
  const vac = buildSlab(700, 1.6, 1.2, 0.4, 4043, dot, "#ffb24a"); scene.add(vac.root);
  // the vacuum diagram's frame: two panels (plasma | empty space) with a glowing boundary
  const vacBox = new THREE.Group(); scene.add(vacBox);
  { const pl = mesh(new THREE.PlaneGeometry(1.7, 1.3), holo("#ff9a3a", 0.08)); pl.position.set(-0.85, 0, -0.3); vacBox.add(pl);
    const em = mesh(new THREE.PlaneGeometry(1.7, 1.3), new THREE.MeshBasicMaterial({ color: "#05070f", transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, fog: false })); em.position.set(0.85, 0, -0.3); vacBox.add(em);
    for (let i = 0; i < 26; i++) { const s = mesh(new THREE.PlaneGeometry(0.03, 0.03), new THREE.MeshBasicMaterial({ map: dot, color: "#dfe8ff", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); s.position.set(0.1 + r() * 1.5, (r() - 0.5) * 1.2, -0.28); vacBox.add(s); }
    const edge = mesh(rbox(0.025, 1.32, 0.02, 0.01), emissiveGlow("#ffffff", 1.4)); edge.position.set(0, 0, -0.28); vacBox.add(edge);
    for (const [w, h, x, y] of [[3.42, 0.02, 0, 0.66], [3.42, 0.02, 0, -0.66], [0.02, 1.34, 1.71, 0], [0.02, 1.34, -1.71, 0]]) { const b = mesh(rbox(w, h, 0.02, 0.008), emissiveGlow("#ffd36a", 1.2)); b.position.set(x, y, -0.3); vacBox.add(b); } }
  const site = buildSite(); scene.add(site.root); scene.add(site.moon);
  const probe = buildProbe(); scene.add(probe.root);
  const orbiter = buildOrbiter(); scene.add(orbiter.root);
  const shield = buildShield(); scene.add(shield.root);
  const obs = buildObservatory(galaxyTexture(41, [255, 200, 150])); scene.add(obs.root);
  obs.display.visible = false; obs.beam.visible = false; obs.projector.visible = false;
  const pod = buildPod(dot); scene.add(pod.root);
  const rocket = buildRocket(); scene.add(rocket.root);
  const model = buildModel(dot); scene.add(model.root);
  const NT = 1800, tp = new Float32Array(NT * 3), tc = new Float32Array(NT * 3), sc = new THREE.Color();
  for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 250 + r() * 40; tp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d], i * 3);
    sc.set(["#ffffff", "#cfe0ff", "#ffe8c8", "#ffd0f0"][i % 4]).multiplyScalar(0.5 + 0.5 * r()); tc.set([sc.r, sc.g, sc.b], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(tp, 3)); sg.setAttribute("color", new THREE.BufferAttribute(tc, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, map: dot, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  const NN = 1400, np = new Float32Array(NN * 3); for (let i = 0; i < NN; i++) np.set([(r() - 0.5) * 60, (r() - 0.5) * 40, -r() * 60 + 14], i * 3);
  const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(np, 3));
  const near = new THREE.Points(ng, new THREE.PointsMaterial({ size: 0.07, sizeAttenuation: true, map: dot, color: "#e8f0ff", transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(near);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) o.frustumCulled = false; });
  return { scene, key, rimA, rimB, fill, fog, mike, sun, lines, slab, vac, site, probe, orbiter, shield, obs, pod, rocket, model, vacBox, props: { sparkles, rings, stars, near } };
};

export type Name = "mike" | "sun" | "lines" | "slab" | "vac" | "site" | "moon" | "probe" | "orbiter" | "shield" | "obs" | "pod" | "rocket" | "model" | "stars" | "near" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Exclude<Name, "rings">, THREE.Object3D> = { mike: w.mike.rig.root, sun: w.sun.root, lines: w.lines.root, slab: w.slab.root, vac: w.vacBox, site: w.site.root, moon: w.site.moon, probe: w.probe.root, orbiter: w.orbiter.root,
    shield: w.shield.root, obs: w.obs.root, pod: w.pod.root, rocket: w.rocket.root, model: w.model.root, stars: P.stars, near: P.near, sparkles: P.sparkles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  w.vac.root.visible = on.has("vac");
  for (const m of P.rings) m.visible = on.has("rings");
};
