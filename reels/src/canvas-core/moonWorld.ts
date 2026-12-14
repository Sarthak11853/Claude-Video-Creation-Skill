// THE MOONQUAKE WORLD. Characters and props of "Moonquakes?!", built once (memo) and posed from the frame alone by
// moon.ts. Mike and his bubble helmet; the Apollo lunar module, the Earth's globe and the textured Moon come from
// cleoWorld (the Moon-landing film); the rest is built here.
//
//   Ground     a grey cratered plain (one heightfield, groundY() for anything set on it) with a low ridge behind,
//              boulders, and loose pebbles that can tremble.
//   Holo       a miniature holographic Moon: cyan, scan-lined, with seismic ripples that run over the globe from an
//              epicentre and a pulse deep inside (an illustration; nothing travels through space).
//   Apollo     a stylised, anonymous astronaut (white suit, gold visor, no face, no flag) and a gold-foil seismometer
//              in the shape of the Apollo passive seismic experiment: a foil-wrapped drum on a spread thermal skirt.
//   Exhibit    a retro mission-control console: three CRT screens whose glowing traces scroll (a shader; no lettering),
//              rows of lamps and knobs, a miniature seismometer on the desk; a dim room with a Moon picture.
//   Cutaway    the Moon with one quarter cut away: crust, mantle, deep zone and core painted on the two cut faces
//              (warm to cool on a uniform), a deep pulse, inward "shrinking" arrows, and dots for Earth's pull.
//   Fault      two blocks of lunar rock on an inclined fault (a thrust: the upper block rides up the plane), strata,
//              a regolith top, a stress glow along the fault.
//   Time       an oversized analog stopwatch with tick marks and no numerals, a sweeping hand and a progress arc;
//              a drum seismograph whose pen keeps tracing.
//   Future     a conceptual lunar habitat (dome and module on broad, wide-footed supports) and a miniature of it on a
//              vibration test table.
//   Shared     a floating pod and a hovering platform for Mike, expanding rings, dust puffs, sparkles, stars, the Earth.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { makeLander, moonTexture, earthTexture, atmosphere, dotTexture, field, noise3, type Lander } from "./cleoWorld";
import { fresnel } from "./shrimpWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const matte = (color: THREE.ColorRepresentation, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough });
const foilM = (color = "#e3a93c") => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.3, clearcoat: 0.6, flatShading: true, side: THREE.DoubleSide });
export const haloM = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#d6f6ff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 8, 20);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, s = 10) => {
  const g = mesh(cyl(r, r, a.distanceTo(b), s), m); g.position.copy(a).add(b).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return g;
};
/** crumple a geometry a little (foil, rock) */
const crinkle = <G extends THREE.BufferGeometry>(g: G, seed: number, amt: number): G => {
  const r = rand(seed), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (r() - 0.5) * amt, p.getY(i) + (r() - 0.5) * amt, p.getZ(i) + (r() - 0.5) * amt);
  g.computeVertexNormals(); return g;
};

// ---------------------------------------------------------------- the ground
const NZ = noise3(4242), NC = noise3(17);
type Crater = { x: number; z: number; R: number; d: number };
const CRATERS: Crater[] = (() => {
  const r = rand(1969), list: Crater[] = [{ x: -2.7, z: -2.6, R: 0.8, d: 0.22 }, { x: 3.4, z: -5.2, R: 1.8, d: 0.3 }, { x: -6.5, z: -10, R: 3.2, d: 0.35 }, { x: 7, z: -2, R: 1.3, d: 0.28 }];
  for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 90, z = -r() * 85 + 14, R = 0.6 + r() ** 2 * 5, d = 0.15 + r() * 0.3; if (Math.hypot(x, z) > 5.5 + R) list.push({ x, z, R, d }); }
  return list;
})();
/** the height of the plain at world (x, z): gentle near the origin, cratered beyond, a low ridge at z = -17 */
export const groundY = (x: number, z: number) => {
  const far = Math.min(1, Math.max(0, (Math.hypot(x, z) - 2.5) / 8));
  let y = (NZ(x * 0.13, 0, z * 0.13, 4) - 0.5) * (0.12 + 0.8 * far);
  for (const c of CRATERS) { const d = Math.hypot(x - c.x, z - c.z) / c.R; if (d < 1) y -= c.d * c.R * 0.35 * (1 - d * d); else if (d < 1.6) y += c.d * c.R * 0.12 * Math.exp(-(((d - 1.05) / 0.18) ** 2)); }
  y += 1.4 * Math.exp(-(((z + 17) / 2.4) ** 2)) * (1 - Math.min(1, Math.max(0, (Math.abs(x) - 5) / 9)));
  return y;
};
export type Ground = { root: THREE.Group; plain: THREE.Mesh; rocks: THREE.InstancedMesh; pebbles: THREE.InstancedMesh; dust: THREE.InstancedMesh };
const buildGround = (r: () => number): Ground => {
  const root = new THREE.Group(), OZ = -20;
  const plain = field(110, 110, 320, (x, z) => groundY(x, z + OZ), (x, z, y, c) => { const v = 0.34 + y * 0.04 + (NC(x * 0.7, 3, z * 0.7, 3) - 0.5) * 0.12; c.setRGB(v, v * 0.985, v * 0.955); }, { roughness: 1 });
  plain.position.z = OZ; root.add(plain);
  // boulders, scattered away from the near stage
  const rg = new THREE.IcosahedronGeometry(1, 1); crinkle(rg, 5, 0.35);
  const rocks = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: "#6e6c67", roughness: 1, flatShading: true }), 70);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 70; i++) {
    let x = 0, z = 0; do { x = (r() - 0.5) * 50; z = -r() * 45 + 8; } while (Math.hypot(x, z) < 3.2);
    const s = 0.08 + r() ** 2 * 0.5; q.setFromEuler(e.set(r() * 3, r() * 3, r() * 3));
    m.compose(V(x, groundY(x, z) + s * 0.3, z), q, V(s * (0.8 + r() * 0.5), s * (0.6 + r() * 0.4), s * (0.8 + r() * 0.5))); rocks.setMatrixAt(i, m);
  }
  rocks.castShadow = true; rocks.receiveShadow = true; root.add(rocks);
  // loose pebbles: placed (and shaken) by setPebbles
  const pg = new THREE.DodecahedronGeometry(1, 0); crinkle(pg, 9, 0.25);
  const pebbles = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: "#7d7a74", roughness: 1, flatShading: true }), 90);
  pebbles.userData.seeds = Array.from({ length: 90 }, () => [r(), r(), 0.014 + r() ** 2 * 0.045, r() * TAU, r() * TAU]);
  pebbles.castShadow = true; pebbles.receiveShadow = true; pebbles.frustumCulled = false; root.add(pebbles);
  const dust = new THREE.InstancedMesh(sphere(1, 10, 8), new THREE.MeshStandardMaterial({ color: "#a8a49b", roughness: 1, transparent: true, opacity: 0.22, depthWrite: false }), 60);
  dust.userData.seeds = Array.from({ length: 60 }, () => [r() * TAU, r(), r(), r()]); dust.frustumCulled = false; root.add(dust);
  return { root, plain, rocks, pebbles, dust };
};
/** lay the pebbles in a disc round (cx, cz) and shake them by `shake` (0 = still); y from the ground unless `y` is given */
export const setPebbles = (g: Ground, f: number, cx: number, cz: number, radius: number, shake: number, count = 90, y?: number) => {
  const seeds = g.pebbles.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < seeds.length; i++) {
    const [a, b, sz, ra, rb] = seeds[i], ang = a * TAU, rad = radius * Math.sqrt(b), x = cx + Math.cos(ang) * rad, z = cz + Math.sin(ang) * rad;
    const j = shake * (0.5 + sz * 8), hop = Math.max(0, Math.sin(f * 1.9 + i * 2.3)) * 0.05 * j;
    p.set(x + Math.sin(f * 2.7 + i) * 0.012 * j, (y ?? groundY(x, z)) + sz * 0.55 + hop, z + Math.cos(f * 3.1 + i * 1.7) * 0.012 * j);
    q.setFromEuler(e.set(ra + Math.sin(f * 1.3 + i) * 0.25 * j, rb, 0)); s.setScalar(i < count ? sz : 0); m.compose(p, q, s); g.pebbles.setMatrixAt(i, m);
  }
  g.pebbles.instanceMatrix.needsUpdate = true;
};
/** dust puffs rising from a disc round c; k is the strength 0..1 and t the time since they began, in frames */
export const setDust = (g: Ground, c: THREE.Vector3, radius: number, k: number, t: number, count = 60) => {
  const seeds = g.dust.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < seeds.length; i++) {
    const [a, b, sp, sz] = seeds[i], u = Math.max(0, t) / (40 + 40 * sp), rad = radius * (0.3 + 0.8 * b) + u * 0.4;
    p.set(c.x + Math.cos(a) * rad, c.y + 0.03 + u * (0.25 + 0.3 * sp) - u * u * 0.2, c.z + Math.sin(a) * rad);
    s.setScalar(i < count && k > 0 && u < 1 ? k * (0.03 + 0.05 * sz) * (0.4 + u) * (1 - u) * 2 : 0); m.compose(p, q, s); g.dust.setMatrixAt(i, m);
  }
  g.dust.instanceMatrix.needsUpdate = true;
};

// ---------------------------------------------------------------- Mike's bubble helmet
export type Helmet = { root: THREE.Group };
const buildHelmet = (): Helmet => {
  const root = new THREE.Group();
  const C0 = 0.08, R = 0.64, yc = -0.5, th = Math.acos((yc - C0) / R), rr = Math.sqrt(R * R - (yc - C0) ** 2);
  const glass = mesh(new THREE.SphereGeometry(R, 64, 40, 0, TAU, 0, th), glassMat(0.1, "#e6f8ff")); glass.position.y = C0; root.add(glass);
  const rim = mesh(new THREE.SphereGeometry(R + 0.003, 64, 40, 0, TAU, 0, th), fresnel("#cdeeff", 0.45, 3.0)); rim.position.y = C0; root.add(rim);
  const collar = mesh(new THREE.TorusGeometry(rr, 0.035, 14, 64), glossy("#0f8f86", 0.25)); collar.rotation.x = Math.PI / 2; collar.position.y = yc; root.add(collar);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, b = mesh(sphere(0.016, 12, 8), metal("#ffd23f", 0.2)); b.position.set(Math.cos(a) * rr, yc + 0.03, Math.sin(a) * rr); root.add(b); }
  const shine = mesh(new THREE.RingGeometry(0.44, 0.5, 48, 1, 0.5, 0.9), haloM("#ffffff", 0.18)); shine.position.set(0, C0, 0); root.add(shine); shine.userData.bill = true;
  return { root };
};

// ---------------------------------------------------------------- the holographic Moon
export type Holo = { root: THREE.Group; globe: THREE.Mesh; mat: THREE.ShaderMaterial; core: THREE.Mesh; base: THREE.Mesh; beam: THREE.Mesh };
const buildHolo = (map: THREE.Texture): Holo => {
  const root = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uT: { value: 0 }, uEpi: { value: V(0.3, 0.5, 0.8).normalize() }, uF1: { value: -1 }, uF2: { value: -1 }, uA: { value: 1 } },
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vP = normalize(position); vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform sampler2D uMap; uniform float uT; uniform vec3 uEpi; uniform float uF1; uniform float uF2; uniform float uA;
      varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      float rings(float d, float f){ if (f < 0.0) return 0.0; float k = 16.0, fade = exp(-f * 0.55);
        return fade * (exp(-pow((d - f) * k, 2.0)) + 0.6 * exp(-pow((d - f + 0.3) * k, 2.0)) * step(0.3, f) + 0.35 * exp(-pow((d - f + 0.6) * k, 2.0)) * step(0.6, f)); }
      void main(){ float lum = texture2D(uMap, vUv).r; float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
        vec3 base = mix(vec3(0.03, 0.28, 0.38), vec3(0.6, 1.0, 1.0), lum * lum);
        float d = acos(clamp(dot(vP, uEpi), -1.0, 1.0)), r = rings(d, uF1) + rings(d, uF2);
        float scan = 0.82 + 0.18 * sin(vP.y * 80.0 - uT * 3.0);
        vec3 c = base * scan * 0.85 + vec3(1.0, 0.82, 0.32) * r * 1.7 + vec3(0.45, 1.0, 1.0) * fr * 0.9;
        gl_FragColor = vec4(c, (0.5 + 0.45 * fr + 0.4 * r) * uA); }`,
  });
  const globe = mesh(sphere(1, 96, 64), mat); root.add(globe);
  const core = mesh(sphere(0.12, 24, 16), haloM("#ffd36a", 0.9)); root.add(core);
  core.add(mesh(sphere(0.3, 24, 16), haloM("#ffb347", 0.25)));
  const base = mesh(new THREE.RingGeometry(0.5, 0.85, 64), haloM("#62f4ff", 0.35)); base.rotation.x = -Math.PI / 2; base.position.y = -1.25; root.add(base);
  const beam = mesh(new THREE.ConeGeometry(1, 1, 40, 1, true), haloM("#62f4ff", 0.14)); root.add(beam);
  return { root, globe, mat, core, base, beam };
};

// ---------------------------------------------------------------- the astronaut and the seismometer
export type Astro = { root: THREE.Group; upper: THREE.Group; armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group };
const buildAstro = (): Astro => {
  const root = new THREE.Group(), suit = satin("#f1f0ea", 0.75), joint = satin("#c9c8c2", 0.8), boot = satin("#9a9a96", 0.85), glove = satin("#e2e1db", 0.7);
  const visor = new THREE.MeshPhysicalMaterial({ color: "#d9a23a", metalness: 1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const legs = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(0.13 * s, 0.78, 0); root.add(g);
    const thigh = mesh(cap(0.105, 0.28), suit); thigh.position.y = -0.2; g.add(thigh);
    const knee = mesh(sphere(0.1, 16, 12), joint); knee.position.y = -0.4; g.add(knee);
    const shin = mesh(cap(0.1, 0.22), suit); shin.position.y = -0.55; g.add(shin);
    const b = mesh(rbox(0.2, 0.12, 0.32, 0.05), boot); b.position.set(0, -0.72, 0.05); g.add(b);
    return g;
  });
  const upper = new THREE.Group(); upper.position.y = 0.78; root.add(upper);
  const torso = mesh(cap(0.27, 0.32), suit); torso.position.y = 0.3; torso.scale.set(1, 1, 0.8); upper.add(torso);
  const belt = mesh(new THREE.TorusGeometry(0.25, 0.035, 10, 40), joint); belt.rotation.x = Math.PI / 2; belt.position.y = 0.06; belt.scale.set(1, 0.8, 1); upper.add(belt);
  const chest = mesh(rbox(0.26, 0.16, 0.08, 0.03), satin("#b8bcc4", 0.6)); chest.position.set(0, 0.36, 0.22); upper.add(chest);
  for (let i = 0; i < 3; i++) { const b = mesh(cyl(0.018, 0.018, 0.02, 12), emissiveGlow(["#ff5a4a", "#4ad2ff", "#ffd23f"][i], 1.3)); b.rotation.x = Math.PI / 2; b.position.set(-0.07 + i * 0.07, 0.36, 0.265); upper.add(b); }
  const pack = mesh(rbox(0.46, 0.56, 0.22, 0.05), suit); pack.position.set(0, 0.38, -0.3); upper.add(pack);
  const packTop = mesh(rbox(0.36, 0.1, 0.18, 0.03), joint); packTop.position.set(0, 0.7, -0.3); upper.add(packTop);
  const collar = mesh(new THREE.TorusGeometry(0.17, 0.04, 12, 40), metal("#c7ccd6", 0.3)); collar.rotation.x = Math.PI / 2; collar.position.y = 0.62; upper.add(collar);
  const helm = mesh(sphere(0.25, 40, 28), suit); helm.position.y = 0.84; upper.add(helm);
  // SphereGeometry's phi runs from -x toward +z: phi = pi/2 is +z, so the window is centred there
  const vis = mesh(new THREE.SphereGeometry(0.235, 40, 24, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.2, Math.PI * 0.5), visor); vis.position.set(0, 0.84, 0.03); upper.add(vis);
  const arms = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(0.33 * s, 0.5, 0); upper.add(g);
    const sh = mesh(sphere(0.1, 16, 12), joint); g.add(sh);
    const a1 = mesh(cap(0.085, 0.2), suit); a1.position.y = -0.17; g.add(a1);
    const el = mesh(sphere(0.08, 14, 10), joint); el.position.y = -0.32; g.add(el);
    const a2 = mesh(cap(0.08, 0.18), suit); a2.position.y = -0.46; g.add(a2);
    const gl = mesh(sphere(0.085, 16, 12), glove); gl.scale.set(1, 1.15, 0.9); gl.position.y = -0.62; g.add(gl);
    return g;
  });
  shadowAll(root);
  return { root, upper, armL: arms[0], armR: arms[1], legL: legs[0], legR: legs[1] };
};
export type Seismo = { root: THREE.Group; drum: THREE.Mesh; skirt: THREE.Mesh; lamp: THREE.Mesh };
const buildSeismo = (seed: number, cable = true): Seismo => {
  const root = new THREE.Group(), foil = foilM(), r = rand(seed);
  const sg = new THREE.CircleGeometry(0.56, 40, 0, TAU); sg.rotateX(-Math.PI / 2);
  { const p = sg.getAttribute("position"); for (let i = 1; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), k = 1 + (r() - 0.5) * 0.12; p.setXYZ(i, x * k, 0.012 + (r() - 0.3) * 0.025 * d, z * k); } sg.computeVertexNormals(); }
  const skirt = mesh(sg, foil); root.add(skirt);
  const drum = mesh(crinkle(cyl(0.16, 0.19, 0.27, 14), seed + 1, 0.018), foil); drum.position.y = 0.15; root.add(drum);
  const lid = mesh(crinkle(new THREE.SphereGeometry(0.17, 14, 6, 0, TAU, 0, Math.PI / 2), seed + 2, 0.012), foil); lid.position.y = 0.285; lid.scale.y = 0.45; root.add(lid);
  const top = mesh(cyl(0.05, 0.05, 0.05, 16), metal("#d4d8de", 0.25)); top.position.y = 0.33; root.add(top);
  const lamp = mesh(sphere(0.022, 12, 8), emissiveGlow("#7dffb0", 1.4)); lamp.position.set(0, 0.37, 0); root.add(lamp);
  if (cable) { const c = new THREE.CatmullRomCurve3([V(0.17, 0.04, 0), V(0.5, 0.02, 0.1), V(1.1, 0.02, -0.1), V(2.2, 0.02, 0.2)]); root.add(mesh(new THREE.TubeGeometry(c, 40, 0.012, 6), matte("#2b2b2e", 0.6))); }
  shadowAll(root); skirt.castShadow = false;
  return { root, drum, skirt, lamp };
};

// ---------------------------------------------------------------- traces (seismograph lines, drawn by a shader)
/** a scrolling seismic trace: uT scrolls, uK is the activity 0..1, uLong stretches each event's tail (long shaking) */
export const traceMat = (ink: string, seed: number, paper = false) => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uK: { value: 0.3 }, uLong: { value: 0 }, uC: { value: new THREE.Color(ink) }, uSeed: { value: seed }, uPaper: { value: paper ? 1 : 0 } },
  toneMapped: false,
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: `uniform float uT; uniform float uK; uniform float uLong; uniform vec3 uC; uniform float uSeed; uniform float uPaper; varying vec2 vUv;
    float h(float n){ return fract(sin(n * 12.9898 + uSeed * 78.233) * 43758.5453); }
    float wave(float x){ float w = 0.025 * sin(x * 41.0 + uSeed) + 0.018 * sin(x * 77.0 + uSeed * 2.0) + 0.012 * sin(x * 131.0);
      float ph = x / 1.9, i = floor(ph), fr = fract(ph), a = h(i);
      float env = fr < 0.04 ? fr / 0.04 : exp(-(fr - 0.04) * mix(7.0, 0.9, uLong));
      return w * (0.6 + 0.4 * uK) + uK * env * (0.12 + 0.26 * a) * sin(x * 48.0 + i * 7.0) * step(0.25, a); }
    void main(){ float x = vUv.x * 5.0 + uT, y = vUv.y - 0.5, w = wave(x), dx = 0.004, sl = (wave(x + dx) - wave(x - dx)) / (2.0 * dx) * 0.2;
      float d = abs(y - w) / sqrt(1.0 + sl * sl * 25.0), line = exp(-pow(d / 0.012, 2.0)), glow = exp(-d / 0.05) * 0.35;
      float grid = max(step(0.97, fract(vUv.x * 10.0)), step(0.96, fract(vUv.y * 6.0))) * 0.08;
      vec3 bg = mix(vec3(0.01, 0.05, 0.04) + uC * grid, vec3(0.95, 0.93, 0.86) - vec3(0.25, 0.15, 0.05) * grid, uPaper);
      vec3 c = mix(bg + uC * (line * 1.4 + glow), mix(bg, uC, line), uPaper);
      gl_FragColor = vec4(c, 1.0); }`,
});

// ---------------------------------------------------------------- the mission-control exhibit
export type Console = { root: THREE.Group; screens: THREE.ShaderMaterial[]; lamps: THREE.Mesh[]; mini: Seismo; room: THREE.Group };
const buildConsole = (map: THREE.Texture): Console => {
  const root = new THREE.Group(), body = satin("#b9b3a2", 0.55), dark = satin("#3a3f48", 0.6), trim = metal("#9aa1ab", 0.3);
  const desk = mesh(rbox(2.8, 0.78, 0.95, 0.04), body); desk.position.set(0, 0.39, 0); root.add(desk);
  const panel = mesh(rbox(2.8, 0.08, 0.55, 0.02), dark); panel.position.set(0, 0.86, 0.05); panel.rotation.x = 0.32; root.add(panel);
  const riser = mesh(rbox(2.8, 0.82, 0.5, 0.04), body); riser.position.set(0, 1.25, -0.32); root.add(riser);
  const hood = mesh(rbox(2.9, 0.08, 0.62, 0.03), trim); hood.position.set(0, 1.68, -0.28); root.add(hood);
  const screens: THREE.ShaderMaterial[] = [], lamps: THREE.Mesh[] = [];
  const inks = ["#55ff9a", "#ffbf4a", "#55ff9a"];
  for (let i = 0; i < 3; i++) {
    const x = -0.92 + i * 0.92, bez = mesh(rbox(0.78, 0.6, 0.12, 0.05), dark); bez.position.set(x, 1.26, -0.05); root.add(bez);
    const mat = traceMat(inks[i], 3 + i * 5); screens.push(mat);
    const scr = mesh(new THREE.PlaneGeometry(0.66, 0.48), mat); scr.position.set(x, 1.26, 0.015); root.add(scr);
    const gl = mesh(new THREE.PlaneGeometry(0.66, 0.48), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.08, clearcoat: 1, depthWrite: false })); gl.position.set(x, 1.26, 0.02); root.add(gl);
  }
  // lamps and knobs on the sloping panel (no lettering)
  const LC = ["#ff5a4a", "#ffd23f", "#55ff9a", "#4ad2ff", "#ffffff"];
  for (let i = 0; i < 18; i++) {
    const col = i % 9, row = Math.floor(i / 9), l = mesh(rbox(0.09, 0.03, 0.06, 0.01), emissiveGlow(LC[(i * 7) % 5], 1.0));
    l.position.set(-1.25 + col * 0.11, 0.9 + row * 0.05, 0.08 - row * 0.12); l.rotation.x = 0.32; root.add(l); lamps.push(l);
  }
  for (let i = 0; i < 6; i++) { const k = mesh(cyl(0.035, 0.04, 0.05, 16), metal("#c9ced6", 0.3)); k.position.set(0.25 + i * 0.16, 0.91, 0.0); k.rotation.x = 0.32; root.add(k); }
  const mini = buildSeismo(77, false); mini.root.position.set(1.05, 0.9, 0.12); mini.root.scale.setScalar(0.42); root.add(mini.root);
  const plinth = mesh(cyl(0.3, 0.3, 0.03, 32), dark); plinth.position.set(1.05, 0.885, 0.12); root.add(plinth);
  // the exhibit room: floor, back wall, a lit picture of the Moon, ceiling strips
  const room = new THREE.Group(); root.add(room);
  const floor = mesh(new THREE.PlaneGeometry(30, 20), satin("#1d2433", 0.85)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; room.add(floor);
  const wall = mesh(new THREE.PlaneGeometry(30, 10), satin("#26304a", 0.8)); wall.position.set(0, 5, -2.6); wall.receiveShadow = true; room.add(wall);
  const pic = mesh(new THREE.CircleGeometry(1.1, 64), new THREE.MeshBasicMaterial({ map, color: "#cfd6e6", toneMapped: false })); pic.position.set(-1.0, 2.55, -2.55); pic.scale.setScalar(0.7); room.add(pic);
  const picRim = mesh(new THREE.TorusGeometry(0.79, 0.035, 10, 96), emissiveGlow("#62f4ff", 1.1)); picRim.position.copy(pic.position).add(V(0, 0, 0.02)); room.add(picRim);
  pic.visible = false; picRim.visible = false; // kept clear of the title band
  for (let i = 0; i < 4; i++) { const s = mesh(rbox(1.6, 0.06, 0.06, 0.02), emissiveGlow("#ffe9c2", 0.9)); s.position.set(-4.5 + i * 3, 4.6, -2.5); room.add(s); }
  for (let i = 0; i < 2; i++) { const c2 = mesh(rbox(1.9, 0.72, 0.8, 0.04), body); c2.position.set(i ? 3.4 : -3.4, 0.36, -1.2); c2.rotation.y = i ? -0.35 : 0.35; room.add(c2);
    const sc = mesh(new THREE.PlaneGeometry(0.5, 0.36), emissiveGlow(i ? "#2e7a5a" : "#7a5a2e", 0.8)); sc.position.set(i ? 3.3 : -3.3, 0.95, -1.35); sc.rotation.y = i ? -0.35 : 0.35; room.add(sc); }
  shadowAll(root);
  return { root, screens, lamps, mini, room };
};

// ---------------------------------------------------------------- the cutaway Moon
export type Cut = { root: THREE.Group; body: THREE.Group; faceMats: THREE.ShaderMaterial[]; pulse: THREE.Mesh; arrows: THREE.Mesh[]; dots: THREE.Mesh[] };
const buildCut = (map: THREE.Texture): Cut => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const shell = mesh(new THREE.SphereGeometry(1, 96, 64, 0, Math.PI * 1.5), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })); body.add(shell);
  const faceMat = new THREE.ShaderMaterial({
    uniforms: { uCool: { value: 0 }, uPulse: { value: 0 }, uPR: { value: 0 }, uPP: { value: new THREE.Vector2(-0.45, -0.05) }, uStress: { value: 0 }, uT: { value: 0 } },
    side: THREE.DoubleSide, toneMapped: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float uCool; uniform float uPulse; uniform float uPR; uniform vec2 uPP; uniform float uStress; uniform float uT; varying vec2 vUv;
      void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p);
        float heat = clamp((1.0 - r) * 1.5 - uCool * 0.55 + 0.1, 0.0, 1.0);
        vec3 cool = vec3(0.26, 0.33, 0.45), warm = vec3(0.86, 0.36, 0.14), hot = vec3(1.0, 0.72, 0.3);
        vec3 c = mix(cool, warm, smoothstep(0.0, 0.6, heat)); c = mix(c, hot, smoothstep(0.65, 1.0, heat));
        c *= 0.9 + 0.1 * sin(r * 60.0);
        float band = smoothstep(0.255, 0.245, r); c = mix(c, hot * 1.2, band * (1.0 - 0.45 * uCool));
        c = mix(c, vec3(0.55, 0.54, 0.52), smoothstep(0.915, 0.93, r));
        c += vec3(0.0, 0.0, 0.0) + step(abs(r - 0.92), 0.004) * 0.15;
        float a = atan(p.y, p.x); c += vec3(1.0, 0.55, 0.2) * uStress * smoothstep(0.88, 0.95, r) * (0.55 + 0.45 * sin(a * 26.0 + uT * 0.2));
        float d = length(p - uPP); c += vec3(1.0, 0.85, 0.4) * uPulse * (exp(-pow((d - uPR) * 26.0, 2.0)) * 1.2 + exp(-d * 18.0) * 1.6);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const f1 = mesh(new THREE.CircleGeometry(1, 96, Math.PI / 2, Math.PI), faceMat); body.add(f1);
  const faceMat2 = faceMat.clone(); const f2 = mesh(new THREE.CircleGeometry(1, 96, Math.PI / 2, Math.PI), faceMat2); f2.rotation.y = -Math.PI / 2; body.add(f2);
  body.rotation.y = Math.PI * 0.75; // the missing quarter faces +z
  const pulse = mesh(sphere(0.06, 16, 12), haloM("#ffd36a", 0.0)); pulse.add(mesh(sphere(0.16, 16, 12), haloM("#ffb347", 0.0))); root.add(pulse);
  const arrows: THREE.Mesh[] = [], am = () => emissiveGlow("#9fe8ff", 1.15);
  for (let i = 0; i < 8; i++) {
    const a = mesh(cyl(0.035, 0.035, 0.32, 12), am()); const head = mesh(new THREE.ConeGeometry(0.09, 0.16, 16), am()); head.position.y = -0.22; head.rotation.x = Math.PI; a.add(head);
    root.add(a); arrows.push(a);
  }
  const dots: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const d = mesh(sphere(0.05, 12, 8), haloM("#8fe6ff", 0.0)); root.add(d); dots.push(d); }
  return { root, body, faceMats: [faceMat, faceMat2], pulse, arrows, dots };
};

// ---------------------------------------------------------------- the fault
export type Fault = { root: THREE.Group; hanging: THREE.Group; foot: THREE.Group; glow: THREE.Mesh; dir: THREE.Vector3 };
/** a rock-layer texture: bands of grey-brown basalt and breccia with speckle; extrude UVs are the shape's (x, y) in units */
const strataTex = (seed: number) => {
  const W = 256, H = 256, d = new Uint8Array(W * H * 4), r = rand(seed), n = noise3(seed);
  const pal = [[112, 106, 98], [140, 133, 121], [88, 90, 98], [124, 116, 104], [100, 96, 92]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, wob = (n(u * 6, v * 2, 0.5, 3) - 0.5) * 0.9, b = Math.floor((v * 6 + wob + 10) % 5), c = pal[b];
    const k = 0.86 + 0.28 * n(u * 30, v * 30, 2, 2) + (r() - 0.5) * 0.12;
    d.set([c[0] * k, c[1] * k, c[2] * k, 255].map((q) => Math.max(0, Math.min(255, q))), (y * W + x) * 4);
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.8, 0.8);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
const rockBlock = (pts: [number, number][], map: THREE.Texture) => {
  const g = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 1.3, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, steps: 1 });
  geo.translate(0, 0, -0.65);
  g.add(mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 1 })));
  shadowAll(g); return g;
};
const buildFault = (): Fault => {
  const root = new THREE.Group();
  const map = strataTex(31), hanging = rockBlock([[-1.6, -0.6], [-0.3, -0.6], [0.3, 0.6], [-1.6, 0.6]], map), foot = rockBlock([[-0.3, -0.6], [1.6, -0.6], [1.6, 0.6], [0.3, 0.6]], map);
  root.add(hanging, foot);
  // regolith on the tops: lighter, a little lumpy
  for (const [b, x0, x1] of [[hanging, -1.6, 0.3], [foot, 0.3, 1.6]] as const) {
    const w = x1 - x0, g = crinkle(new THREE.BoxGeometry(w, 0.06, 1.3, 16, 1, 8), x0 > 0 ? 3 : 4, 0.02), m = mesh(g, matte("#77746e", 1));
    m.position.set(x0 + w / 2 - (x0 > 0 ? 0 : 0), 0.63, 0); b.add(m); m.receiveShadow = true; m.castShadow = true;
  }
  const dir = V(0.6, 1.2, 0).normalize();
  const glow = mesh(new THREE.PlaneGeometry(0.06, 1.34), haloM("#ffb347", 0)); glow.position.set(0, 0, 0.7); glow.rotation.z = -Math.atan2(0.6, 1.2); root.add(glow);
  return { root, hanging, foot, glow, dir };
};

// ---------------------------------------------------------------- the stopwatch and the drum seismograph
export type Watch = { root: THREE.Group; hand: THREE.Group; sub: THREE.Group; arcMat: THREE.ShaderMaterial };
const buildWatch = (): Watch => {
  const root = new THREE.Group(), chrome = metal("#dfe3ea", 0.18), ink = matte("#1c2440", 0.6);
  const face = new THREE.Group(); face.position.y = 0.95; root.add(face);
  const caseM = mesh(cyl(0.7, 0.7, 0.2, 96), chrome); caseM.rotation.x = Math.PI / 2; face.add(caseM);
  const bez = mesh(new THREE.TorusGeometry(0.69, 0.055, 16, 96), chrome); bez.position.z = 0.1; face.add(bez);
  const dial = mesh(new THREE.CircleGeometry(0.645, 96), satin("#fbf6e8", 0.5)); dial.position.z = 0.102; face.add(dial);
  const arcMat = new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0 }, uMark: { value: 10 / 15 }, uHot: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform float uA; uniform float uMark; uniform float uHot; varying vec2 vUv;
      void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p); float a = atan(p.x, p.y); a = a < 0.0 ? a + 6.2831853 : a; float u = a / 6.2831853;
        float ring = smoothstep(0.42, 0.45, r) * smoothstep(0.8, 0.77, r);
        float fill = step(u, uA) * ring; vec3 c = mix(vec3(0.2, 0.85, 0.8), vec3(1.0, 0.75, 0.25), uHot * step(uMark, u));
        float mark = step(abs(u - uMark), 0.006) * smoothstep(0.35, 0.4, r) * smoothstep(0.92, 0.88, r);
        gl_FragColor = vec4(mix(c, vec3(1.0, 0.7, 0.15), mark), max(fill * 0.55, mark)); }`,
  });
  const arc = mesh(new THREE.CircleGeometry(0.645, 96), arcMat); arc.position.z = 0.104; face.add(arc);
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, big = i % 5 === 0, t = mesh(new THREE.BoxGeometry(big ? 0.028 : 0.012, big ? 0.1 : 0.05, 0.006), ink); const rr = big ? 0.56 : 0.585;
    t.position.set(Math.sin(a) * rr, Math.cos(a) * rr, 0.108); t.rotation.z = -a; face.add(t); }
  const subDial = mesh(new THREE.CircleGeometry(0.15, 48), satin("#e9e2cf", 0.5)); subDial.position.set(0, -0.28, 0.106); face.add(subDial);
  const subRim = mesh(new THREE.TorusGeometry(0.15, 0.008, 8, 48), ink); subRim.position.set(0, -0.28, 0.107); face.add(subRim);
  const sub = new THREE.Group(); sub.position.set(0, -0.28, 0.112); face.add(sub);
  const sh = mesh(new THREE.BoxGeometry(0.016, 0.12, 0.006), ink); sh.position.y = 0.05; sub.add(sh);
  const hand = new THREE.Group(); hand.position.z = 0.118; face.add(hand);
  const hb = mesh(new THREE.BoxGeometry(0.03, 0.62, 0.012), glossy("#e8413a", 0.3)); hb.position.y = 0.23; hand.add(hb);
  const hc = mesh(cyl(0.045, 0.045, 0.03, 24), glossy("#e8413a", 0.3)); hc.rotation.x = Math.PI / 2; hand.add(hc);
  const crown = mesh(cyl(0.07, 0.08, 0.16, 24), chrome); crown.position.set(0, 0.79, 0); face.add(crown);
  const bow = mesh(new THREE.TorusGeometry(0.14, 0.03, 12, 40), chrome); bow.position.set(0, 0.97, 0); face.add(bow);
  for (const s of [-1, 1]) { const b = mesh(cyl(0.045, 0.05, 0.12, 16), chrome); b.position.set(Math.sin(0.75 * s) * 0.76, Math.cos(0.75) * 0.76, 0); b.rotation.z = -0.75 * s; face.add(b); }
  const stand = mesh(rbox(0.7, 0.1, 0.4, 0.04), satin("#2c3a5e", 0.5)); stand.position.y = 0.05; root.add(stand);
  const neck = mesh(rbox(0.16, 0.25, 0.14, 0.04), chrome); neck.position.y = 0.17; root.add(neck);
  shadowAll(root); arc.castShadow = false;
  return { root, hand, sub, arcMat };
};
export type Recorder = { root: THREE.Group; drum: THREE.Mesh; pen: THREE.Group; mat: THREE.ShaderMaterial };
const buildRecorder = (): Recorder => {
  const root = new THREE.Group(), body = satin("#2c3a5e", 0.5), chrome = metal("#cfd4dc", 0.25);
  const base = mesh(rbox(1.0, 0.12, 0.5, 0.04), body); base.position.y = 0.06; root.add(base);
  for (const s of [-1, 1]) { const p = mesh(rbox(0.06, 0.42, 0.08, 0.02), chrome); p.position.set(0.47 * s, 0.31, 0); root.add(p); }
  const mat = traceMat("#1c3a8a", 11, true);
  const drum = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.86, 48, 1), mat); drum.rotation.z = Math.PI / 2; drum.position.y = 0.42; root.add(drum);
  for (const s of [-1, 1]) { const e = mesh(cyl(0.205, 0.205, 0.02, 48), chrome); e.rotation.z = Math.PI / 2; e.position.set(0.435 * s, 0.42, 0); root.add(e); }
  // the pen: a post behind the drum, an arm over its top, the tip resting on the paper
  const pen = new THREE.Group(); pen.position.set(0, 0.66, -0.45); root.add(pen);
  const arm = mesh(rbox(0.025, 0.025, 0.46, 0.01), chrome); arm.position.z = 0.22; pen.add(arm);
  const tip = mesh(new THREE.ConeGeometry(0.022, 0.07, 12), glossy("#e8413a", 0.3)); tip.rotation.x = Math.PI; tip.position.set(0, -0.02, 0.45); pen.add(tip);
  const post = mesh(rbox(0.08, 0.6, 0.08, 0.02), body); post.position.set(0, 0.36, -0.45); root.add(post);
  shadowAll(root);
  return { root, drum, pen, mat };
};

// ---------------------------------------------------------------- the habitat and the shake table
const makeHabitat = (lit = 1) => {
  const g = new THREE.Group(), white = satin("#eef0f2", 0.5), panel = new THREE.MeshPhysicalMaterial({ color: "#e4e7ec", roughness: 0.45, flatShading: true, clearcoat: 0.4 }), strut = metal("#b8bec8", 0.3), teal = glossy("#17b8ab", 0.3);
  const deck = mesh(cyl(1.15, 1.15, 0.16, 48), strut); deck.position.y = 0.95; g.add(deck);
  const dome = mesh(new THREE.SphereGeometry(1.05, 16, 8, 0, TAU, 0, Math.PI / 2), panel); dome.position.y = 1.03; g.add(dome);
  const band = mesh(new THREE.TorusGeometry(1.07, 0.05, 12, 64), teal); band.rotation.x = Math.PI / 2; band.position.y = 1.06; g.add(band);
  for (let i = 0; i < 4; i++) { const a = -0.5 + i * 0.33, w = mesh(new THREE.CircleGeometry(0.09, 24), emissiveGlow("#ffd59a", 1.2 * lit)); w.position.set(Math.sin(a) * 1.02, 1.42, Math.cos(a) * 1.02); w.lookAt(w.position.clone().multiplyScalar(2).setY(1.42)); g.add(w); }
  // broad supports: six splayed legs with wide round footpads
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26, top = V(Math.sin(a) * 0.9, 0.9, Math.cos(a) * 0.9), foot = V(Math.sin(a) * 1.55, 0.06, Math.cos(a) * 1.55);
    g.add(rod(top, foot, 0.06, strut, 12)); const pad = mesh(cyl(0.34, 0.38, 0.08, 32), strut); pad.position.copy(foot).setY(0.04); g.add(pad);
    g.add(rod(V(Math.sin(a) * 0.5, 0.88, Math.cos(a) * 0.5), V(Math.sin(a) * 1.3, 0.35, Math.cos(a) * 1.3), 0.03, strut, 8)); }
  // a long module on the side, and an airlock
  const mod = mesh(cap(0.42, 1.2), white); mod.rotation.z = Math.PI / 2; mod.position.set(1.9, 0.95, -0.2); g.add(mod);
  for (let i = 0; i < 3; i++) { const w = mesh(new THREE.CircleGeometry(0.07, 20), emissiveGlow("#ffd59a", 1.1 * lit)); w.position.set(1.5 + i * 0.32, 1.05, 0.22); g.add(w); }
  for (const x of [1.5, 2.3]) { const leg = mesh(cyl(0.05, 0.05, 0.62, 10), strut); leg.position.set(x, 0.38, -0.2); g.add(leg); const pad = mesh(cyl(0.28, 0.3, 0.06, 28), strut); pad.position.set(x, 0.03, -0.2); g.add(pad); }
  const lock = mesh(rbox(0.36, 0.48, 0.3, 0.06), white); lock.position.set(-0.75, 1.25, 0.72); lock.rotation.y = -0.8; g.add(lock);
  const mast = mesh(cyl(0.02, 0.02, 0.7, 8), strut); mast.position.set(0.2, 2.35, 0); g.add(mast);
  const dish = mesh(new THREE.SphereGeometry(0.18, 20, 8, 0, TAU, 0, Math.PI / 3), white); (dish.material as THREE.Material).side = THREE.DoubleSide; dish.position.set(0.2, 2.72, 0); dish.rotation.x = Math.PI * 0.75; g.add(dish);
  const beacon = mesh(sphere(0.035, 10, 8), emissiveGlow("#ff5a4a", 1.5)); beacon.position.set(0.2, 2.72, 0); g.add(beacon);
  shadowAll(g); return g;
};
export type Shaker = { root: THREE.Group; plate: THREE.Group; leds: THREE.Mesh[] };
const buildShaker = (): Shaker => {
  const root = new THREE.Group(), body = satin("#2c3a5e", 0.5), chrome = metal("#c9ced6", 0.25);
  const base = mesh(rbox(1.5, 0.28, 1.1, 0.05), body); base.position.y = 0.14; root.add(base);
  const stripe = mesh(rbox(1.52, 0.04, 1.12, 0.02), glossy("#17b8ab", 0.3)); stripe.position.y = 0.22; root.add(stripe);
  for (let i = 0; i < 4; i++) { const a = mesh(cyl(0.06, 0.06, 0.1, 16), chrome); a.position.set(i % 2 ? 0.55 : -0.55, 0.33, i < 2 ? 0.38 : -0.38); root.add(a); }
  const plate = new THREE.Group(); plate.position.y = 0.4; root.add(plate);
  const pm = mesh(rbox(1.4, 0.06, 1.0, 0.02), chrome); plate.add(pm);
  for (let i = 0; i < 25; i++) { const h = mesh(cyl(0.012, 0.012, 0.005, 8), matte("#5a606a")); h.position.set(-0.6 + (i % 5) * 0.3, 0.032, -0.4 + Math.floor(i / 5) * 0.2); plate.add(h); }
  const mini = makeHabitat(); mini.scale.setScalar(0.17); mini.position.set(-0.1, 0.03, 0); plate.add(mini);
  const leds: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const l = mesh(sphere(0.025, 10, 8), emissiveGlow(i === 3 ? "#ff5a4a" : "#55ff9a", 1.3)); l.position.set(-0.45 + i * 0.12, 0.17, 0.555); root.add(l); leds.push(l); }
  shadowAll(root);
  return { root, plate, leds };
};

// ---------------------------------------------------------------- the world
export type Props = { lander: Lander; pod: THREE.Group; platform: THREE.Group; earth: THREE.Group; sparkles: THREE.Group; rings: THREE.Mesh[] };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  stars: THREE.Points; mike: Mike; helmet: Helmet; ground: Ground; holo: Holo; astro: Astro; seismo: Seismo; console: Console; cut: Cut; fault: Fault; watch: Watch; recorder: Recorder;
  habitat: THREE.Group; shaker: Shaker; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#07080f"), 28, 70); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.25; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fffaf0", 3.0); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 8, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#7fd8ff", 2.0); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffc9a0", 1.0); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#9fb6d8", "#2a2a30", 0.7); scene.add(fill);
  const r = rand(1969), dot = dotTexture(), moonMap = moonTexture();
  const NT = 1400, tp = new Float32Array(NT * 3);
  for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 80 + r() * 30; tp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d], i * 3); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.BufferAttribute(tp, 3));
  const stars = new THREE.Points(tg, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, map: dot, color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const helmet = buildHelmet(); mike.ballHead.add(helmet.root);
  const ground = buildGround(r); scene.add(ground.root);
  const holo = buildHolo(moonMap); scene.add(holo.root);
  const astro = buildAstro(); scene.add(astro.root);
  const seismo = buildSeismo(21); scene.add(seismo.root);
  const consoleX = buildConsole(moonMap); scene.add(consoleX.root);
  const cut = buildCut(moonMap); scene.add(cut.root);
  const fault = buildFault(); scene.add(fault.root);
  const watch = buildWatch(); scene.add(watch.root);
  const recorder = buildRecorder(); scene.add(recorder.root);
  const habitat = makeHabitat(); scene.add(habitat);
  const shaker = buildShaker(); scene.add(shaker.root);
  // props
  const lander = makeLander(r); scene.add(lander.root); lander.flame.visible = false;
  const pod = new THREE.Group(); scene.add(pod);
  { const collar = mesh(new THREE.TorusGeometry(0.62, 0.09, 20, 96), glossy("#17b8ab", 0.25)); collar.rotation.x = Math.PI / 2; pod.add(collar);
    const pbase = mesh(sphere(0.6, 48, 24), glossy("#e9eef7", 0.3)); pbase.scale.set(1, 0.32, 1); pbase.position.y = -0.06; pod.add(pbase);
    const jet = mesh(sphere(0.3, 24, 16), haloM("#62f4ff", 0.5)); jet.scale.set(1.4, 0.4, 1.4); jet.position.y = -0.22; pod.add(jet); }
  const platform = new THREE.Group(); scene.add(platform);
  { const disc = mesh(cyl(0.55, 0.5, 0.1, 48), glossy("#e9eef7", 0.3)); platform.add(disc);
    const rim = mesh(new THREE.TorusGeometry(0.55, 0.025, 10, 64), emissiveGlow("#62f4ff", 1.3)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05; platform.add(rim);
    const jet = mesh(sphere(0.3, 24, 16), haloM("#62f4ff", 0.4)); jet.scale.set(1.3, 0.35, 1.3); jet.position.y = -0.12; platform.add(jet); }
  const earth = new THREE.Group(); scene.add(earth);
  { const em = new THREE.MeshPhysicalMaterial({ map: earthTexture(), roughness: 0.6, clearcoat: 0.4 }); em.fog = false; const at = atmosphere("#8fe6ff", 2.4, 1.6); at.fog = false;
    earth.add(mesh(sphere(1, 96, 64), em), mesh(sphere(1.07, 64, 40), at)); }
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  shadowAll(lander.root);
  return { scene, key, rimA, rimB, fill, fog, stars, mike, helmet, ground, holo, astro, seismo, console: consoleX, cut, fault, watch, recorder, habitat, shaker,
    props: { lander, pod, platform, earth, sparkles, rings } };
};

export type Name = "mike" | "helmet" | "ground" | "rocks" | "pebbles" | "dust" | "stars" | "holo" | "astro" | "seismo" | "console" | "cut" | "fault" | "watch" | "recorder" | "habitat" | "shaker"
  | "lander" | "pod" | "platform" | "earth" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, helmet: w.helmet.root, ground: w.ground.plain, rocks: w.ground.rocks, pebbles: w.ground.pebbles, dust: w.ground.dust, stars: w.stars,
    holo: w.holo.root, astro: w.astro.root, seismo: w.seismo.root, console: w.console.root, cut: w.cut.root, fault: w.fault.root, watch: w.watch.root, recorder: w.recorder.root, habitat: w.habitat, shaker: w.shaker.root,
    lander: P.lander.root, pod: P.pod, platform: P.platform, earth: P.earth, sparkles: P.sparkles, rings: P.rings[0] };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const m of P.rings) m.visible = on.has("rings");
};
