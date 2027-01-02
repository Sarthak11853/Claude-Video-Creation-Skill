// THE PISTOL SHRIMP'S REEF. Everything "This Tiny Shrimp Makes a Bubble as Hot as the Sun!" shows, built once (memo) and
// posed from the frame alone by pshrimp.ts. Sizes are stylised for clarity: the shrimp is drawn large next to a small
// Mike, and the bubble physics (jet, bubble, pressure wave, flash) is enlarged and slowed down.
//
//   Reef       a sunlit shallow reef: a noise-displaced, rippled sand floor with animated caustics, noise-displaced
//              boulders, instanced corals built procedurally (branching staghorn with fluorescent tips, brain corals
//              with meandering ridges, flat sea fans, swaying soft corals) and instanced swaying seagrass; the water
//              surface seen from below (a water shader: Snell's window, ripples, glints), soft light beams down through
//              the water (volumetric), drifting plankton and rising bubbles (particle systems), and small reef fish.
//   Shrimp     the Alpheus-like snapping shrimp of shrimpWorld.ts (real anatomy: hooded eyes, two long antennae and
//              two short antennules, one oversized snapping claw with a plunger and socket, one small claw, four
//              pairs of walking legs, a six-segment abdomen and a tail fan), with its jet, bubble and pressure-wave
//              pieces, and its rocky burrow.
//   Cloud      suspended particles round the claw that the pressure wave pushes outward (a shader on a point cloud).
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Env } from "./core";
import { softShadows, emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { noise3, dotTexture } from "./cleoWorld";
import { sstep } from "./sandboxWorld";
import { buildShrimp, fixLids, buildJet, buildBubble, buildWave, buildBurrow, type Shrimp, type Jet, type Bubble, type Wave } from "./shrimpWorld";

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const pbr = (color: THREE.ColorRepresentation, roughness = 0.5, metalness = 0, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...o });
const GLSL = `float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm3(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }`;
const colorize = (g: THREE.BufferGeometry, fn: (p: THREE.Vector3) => THREE.Color) => { const h = g.index ? g.toNonIndexed() : g; if (h.getAttribute("uv")) h.deleteAttribute("uv");
  const p = h.getAttribute("position"), a = new Float32Array(p.count * 3), v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = fn(v); a.set([c.r, c.g, c.b], i * 3); }
  h.setAttribute("color", new THREE.BufferAttribute(a, 3)); if (!h.getAttribute("normal")) h.computeVertexNormals(); return h; };

// ---------------------------------------------------------------- places
export const SURF = 7;                                                             // the water surface
export const HOME = V(0, 0, 0);                                                    // the shrimp's burrow
export const SHRIMP_S = 0.5, MIKE_S = 0.42;
const NF = noise3(6101), NR = noise3(6102);
export const floorH = (x: number, z: number) => 0.35 * (NF(x * 0.12, z * 0.12, 1, 4) - 0.5) * 2 * sstep(0.8, 3.5, Math.hypot(x, z)) + 0.012 * Math.sin(x * 9 + 2.2 * Math.sin(z * 1.3));   // flat (but rippled) round the burrow

// ---------------------------------------------------------------- swaying (instanced foliage) and swimming
export type SwayU = { uT: { value: number } };
const swayMat = (base: THREE.MeshStandardMaterial, u: SwayU, key: string, amp: number) => { base.onBeforeCompile = (s) => { s.uniforms.uT = u.uT;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", `#include <begin_vertex>
    #ifdef USE_INSTANCING
    { vec3 ip = instanceMatrix[3].xyz; float h = max(position.y, 0.0); float ph = ip.x * 2.1 + ip.z * 1.7; transformed.x += ${amp.toFixed(3)} * h * h * (sin(uT * 1.1 + ph) + 0.35 * sin(uT * 2.3 + ph * 1.7)); transformed.z += ${(amp * 0.7).toFixed(3)} * h * h * sin(uT * 0.8 + ph * 0.8); }
    #endif`); }; base.customProgramCacheKey = () => key; return base; };
const SWIM = (ph: string) => `{ float xn = clamp((0.3 - transformed.x) / 0.8, 0.0, 1.0); transformed.z += uAmp * (0.04 + xn * xn) * sin(${ph} - 5.0 * xn); }`;
export type FishU = { uAmp: { value: number } };
const swimify = <M extends THREE.Material>(m: M, u: FishU, key: string): M => { m.onBeforeCompile = (s) => { s.uniforms.uAmp = u.uAmp;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uAmp; attribute float aPh;").replace("#include <begin_vertex>", `#include <begin_vertex>\n${SWIM("aPh")}`); };
  m.customProgramCacheKey = () => key; return m; };

// ---------------------------------------------------------------- procedural geometry
const rockGeo = (seed: number) => { const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, n = noise3(seed);
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const k = 0.7 + 0.6 * n(v.x * 1.4 + 3, v.y * 1.4, v.z * 1.4, 4) + 0.06 * n(v.x * 6, v.y * 6, v.z * 6, 2); v.multiplyScalar(k); v.y = v.y > 0 ? v.y * 0.75 : v.y * 0.35; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return colorize(g, (v) => { const k = n(v.x * 3 + 9, v.y * 3, v.z * 3, 3); return new THREE.Color("#8a7a8e").lerp(new THREE.Color("#c07a8a"), sstep(0.55, 0.75, k)).lerp(new THREE.Color("#6a7a6a"), sstep(0.2, 0.4, 1 - k) * 0.5); }); };
/** a branching (staghorn-like) coral: tapering tubes that fork upward; returns the body and the tips */
const branchGeo = (seed: number) => { const r = rand(seed), parts: THREE.BufferGeometry[] = [], tips: THREE.BufferGeometry[] = [];
  const grow = (p: THREE.Vector3, d: THREE.Vector3, L: number, rad: number, depth: number) => {
    const e = p.clone().addScaledVector(d, L), g = new THREE.CylinderGeometry(rad * 0.72, rad, L, 8, 1, false); g.translate(0, L / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); g.translate(p.x, p.y, p.z); parts.push(g.toNonIndexed());
    if (depth <= 0 || rad < 0.012) { const t = new THREE.SphereGeometry(rad * 0.9, 8, 6); t.translate(e.x, e.y, e.z); tips.push(t.toNonIndexed()); return; }
    const n = depth > 2 ? 3 : 2; for (let i = 0; i < n; i++) { const a = r() * TAU, tilt = 0.35 + r() * 0.45, nd = d.clone().applyAxisAngle(V(Math.cos(a), 0, Math.sin(a)), tilt).normalize(); nd.y = Math.max(0.25, nd.y); nd.normalize();
      grow(e, nd, L * (0.7 + r() * 0.2), rad * 0.72, depth - 1); } };
  grow(V(0, -0.02, 0), V(0, 1, 0), 0.22, 0.06, 4);
  const body = colorize(mergeGeometries(parts)!, (v) => new THREE.Color("#c06a4a").lerp(new THREE.Color("#f0b08a"), sstep(0, 0.8, v.y)));
  return { body, tips: mergeGeometries(tips)! }; };
/** a brain coral: a squashed noise dome with meandering ridges painted (and pushed) into it */
const brainGeo = (seed: number) => { const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, n = noise3(seed);
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const rid = Math.abs(Math.sin(n(v.x * 2.5, v.y * 2.5, v.z * 2.5, 3) * 26)); v.multiplyScalar(1 + 0.035 * rid + 0.1 * (n(v.x, v.y, v.z, 2) - 0.5)); v.y = v.y > 0 ? v.y * 0.7 : v.y * 0.2; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return colorize(g, (v) => { const rid = Math.abs(Math.sin(n(v.x * 2.5 / 1.03, v.y * 2.5 / 0.7, v.z * 2.5 / 1.03, 3) * 26)); return new THREE.Color("#8a9a3a").lerp(new THREE.Color("#e8d08a"), sstep(0.3, 0.9, rid)); }); };
/** a sea fan: a flat lattice of thin branches in the x-y plane */
const fanGeo = (seed: number) => { const r = rand(seed), parts: THREE.BufferGeometry[] = [];
  const grow = (p: THREE.Vector3, a: number, L: number, rad: number, depth: number) => { const d = V(Math.sin(a), Math.cos(a), 0), e = p.clone().addScaledVector(d, L), g = new THREE.CylinderGeometry(rad * 0.8, rad, L, 5, 1, true); g.translate(0, L / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); g.translate(p.x, p.y, p.z); parts.push(g.toNonIndexed());
    if (depth > 0) { grow(e, a - 0.25 - r() * 0.3, L * 0.8, rad * 0.8, depth - 1); grow(e, a + 0.25 + r() * 0.3, L * 0.8, rad * 0.8, depth - 1); } };
  grow(V(0, 0, 0), 0, 0.18, 0.018, 6);
  return colorize(mergeGeometries(parts)!, (v) => new THREE.Color("#7a2a8a").lerp(new THREE.Color("#e06ad0"), sstep(0.1, 1.0, v.y))); };
/** blades (seagrass) or a tuft of tentacles (soft coral), from the base up */
const bladeGeo = (seed: number, kind: "grass" | "soft") => { const r = rand(seed), parts: THREE.BufferGeometry[] = [], nb = kind === "grass" ? 9 : 14;
  for (let b = 0; b < nb; b++) { const h = kind === "grass" ? 0.35 + 0.45 * r() : 0.14 + 0.1 * r(), w = kind === "grass" ? 0.018 + 0.01 * r() : 0.014, a = r() * TAU, lean = kind === "grass" ? 0.15 + 0.3 * r() : 0.5 + 0.3 * r(), seg = 7, pos: number[] = [], col: number[] = [], idx: number[] = [];
    const c0 = new THREE.Color(kind === "grass" ? "#2a5a1a" : "#c84a7a"), c1 = new THREE.Color(kind === "grass" ? (r() < 0.5 ? "#8ac84a" : "#6aa83a") : (r() < 0.5 ? "#ffb0d0" : "#ffd0a0"));
    for (let i = 0; i <= seg; i++) { const t = i / seg, y = h * t, off = lean * t * t * h, ww = w * (1 - t * 0.7), cx = Math.cos(a) * (off + (kind === "soft" ? 0.02 : 0)), cz = Math.sin(a) * (off + (kind === "soft" ? 0.02 : 0)), px = -Math.sin(a + t) * ww, pz = Math.cos(a + t) * ww;
      pos.push(cx - px, y, cz - pz, cx + px, y, cz + pz); const cc = c0.clone().lerp(c1, Math.pow(t, 0.7)); col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b);
      if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    g.translate((r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.05); parts.push(g.toNonIndexed()); }
  return mergeGeometries(parts)!; };
/** a small reef fish (after a damselfish): head at +x, length 1, deep body, forked tail; pale so instance colours tint it */
const reefFishGeo = () => { const body = new THREE.SphereGeometry(0.5, 32, 20); body.scale(1, 0.62, 0.26);
  const tail = new THREE.Shape(); tail.moveTo(0, 0); tail.lineTo(-0.3, 0.24); tail.lineTo(-0.22, 0); tail.lineTo(-0.3, -0.24); tail.closePath();
  const tg = new THREE.ExtrudeGeometry(tail, { depth: 0.02, bevelEnabled: false }); tg.translate(-0.4, 0, -0.01);
  const dor = new THREE.Shape(); dor.moveTo(0.2, 0); dor.quadraticCurveTo(0, 0.2, -0.38, 0.02); dor.closePath(); const dg = new THREE.ExtrudeGeometry(dor, { depth: 0.015, bevelEnabled: false }); dg.translate(0, 0.27, -0.0075);
  const an = new THREE.Shape(); an.moveTo(0.0, 0); an.quadraticCurveTo(-0.12, -0.14, -0.34, -0.02); an.closePath(); const ag = new THREE.ExtrudeGeometry(an, { depth: 0.015, bevelEnabled: false }); ag.translate(0, -0.26, -0.0075);
  const eye = new THREE.SphereGeometry(0.055, 14, 10); const eL = eye.clone().translate(0.32, 0.06, 0.1), eR = eye.clone().translate(0.32, 0.06, -0.1);
  const W = new THREE.Color("#ffffff"), D = new THREE.Color("#5a6a7a");
  const parts = [colorize(body, (v) => W.clone().lerp(D, sstep(0.05, 0.3, v.y) * 0.5).lerp(new THREE.Color("#fff8e8"), sstep(-0.05, -0.25, v.y))), colorize(tg, () => W.clone().multiplyScalar(0.9)), colorize(dg, () => W.clone().multiplyScalar(0.8)), colorize(ag, () => W.clone().multiplyScalar(0.85)),
    colorize(eL, () => new THREE.Color("#0a0a14")), colorize(eR, () => new THREE.Color("#0a0a14"))];
  parts.forEach((g) => { if (g.getAttribute("uv")) g.deleteAttribute("uv"); });
  const m = mergeGeometries(parts)!; m.computeVertexNormals(); return m; };

// ---------------------------------------------------------------- the REEF
export type Fish = { mesh: THREE.InstancedMesh; ph: THREE.InstancedBufferAttribute; u: FishU; n: number; set: (i: number, p: THREE.Vector3, yaw: number, pitch: number, s: number, ph: number) => void; hide: () => void };
export type CloudU = { uR: { value: number }; uK: { value: number }; uPush: { value: number }; uScale: { value: number }; uT: { value: number } };
export type Reef = { root: THREE.Group; surf: THREE.Mesh; beams: THREE.Group; plankton: THREE.Points; rise: THREE.Points; floor: THREE.Mesh; sway: SwayU; surfU: { uT: { value: number } }; beamU: { uK: { value: number }; uT: { value: number } };
  causU: { uT: { value: number }; uK: { value: number } }; period: number; deep: THREE.Mesh; deepU: { uDark: { value: number } } };
const buildReef = (dot: THREE.Texture): Reef => {
  const root = new THREE.Group(), r = rand(6120), sway: SwayU = { uT: { value: 0 } };
  // the open water: a gradient sphere, bright toward the surface (uDark dims it for the close-up physics shots)
  const deepU = { uDark: { value: 0 } };
  const deep = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 24), new THREE.ShaderMaterial({ uniforms: deepU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform float uDark; varying vec3 vD; void main(){ vec3 fogc = vec3(0.07, 0.42, 0.52); vec3 c = mix(fogc * 0.45, fogc * 1.5, smoothstep(-0.45, 0.6, vD.y)); gl_FragColor = vec4(c * (1.0 - 0.7 * uDark), 1.0); }" }));
  deep.renderOrder = -10; deep.position.y = 2; root.add(deep);
  // the water surface seen from below: Snell's window, ripples and glints (HDR)
  const surfU = { uT: { value: 0 } };
  const surfM = new THREE.ShaderMaterial({ uniforms: surfU, side: THREE.DoubleSide, fog: false,
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uT; varying vec3 vW; ${GLSL}
      void main(){ vec3 v = normalize(vW - cameraPosition);
        float e = 0.04; vec3 q = vec3(vW.x * 1.1, uT * 0.4, vW.z * 1.1);
        float hx = fbm3(q + vec3(e, 0.0, 0.0)) - fbm3(q - vec3(e, 0.0, 0.0)), hz = fbm3(q + vec3(0.0, 0.0, e)) - fbm3(q - vec3(0.0, 0.0, e));
        vec3 nn = normalize(vec3(-hx * 5.0, -1.0, -hz * 5.0));
        float c = dot(v, -nn), win = smoothstep(0.6, 0.72, c);
        vec3 sky = mix(vec3(0.5, 0.85, 1.0), vec3(1.0, 0.97, 0.88), smoothstep(0.78, 1.0, c)) * 2.6;
        vec3 refl = vec3(0.04, 0.3, 0.36) + vec3(0.12, 0.45, 0.5) * pow(fbm3(q * 2.0 + 3.0), 2.0);
        float glint = pow(max(0.0, fbm3(q * 4.0 + 9.0) - 0.55) * 2.6, 6.0) * win;
        gl_FragColor = vec4(mix(refl, sky, win) + vec3(1.0) * glint * 4.0, 1.0); }` });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(140, 140, 1, 1), surfM); surf.rotation.x = Math.PI / 2; surf.position.y = SURF; root.add(surf);
  // beams of sunlight down through the water (volumetric: additive cones with a soft flicker)
  const beamU = { uK: { value: 0.3 }, uT: { value: 0 } };
  const beamM = new THREE.ShaderMaterial({ uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW; ${GLSL}
      void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float fl = 0.6 + 0.8 * fbm3(vec3(vW.x * 1.1 + uT * 0.45, vW.y * 0.2, vW.z * 1.1));
        float a = pow(vUv.y, 1.4) * e * uK * fl; gl_FragColor = vec4(vec3(1.0, 0.95, 0.8) * a, a); }` });
  const beams = new THREE.Group(); root.add(beams);
  for (let i = 0; i < 22; i++) { const x = (r() - 0.5) * 16, z = -1 - r() * 9 + (i < 6 ? 5 : 0), h = 8 + r() * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.15 + r() * 0.2, 0.5 + r() * 0.6, h, 20, 1, true), beamM);
    b.position.set(x, SURF - h / 2, z); b.rotation.set(0.18 + (r() - 0.5) * 0.08, 0, -0.1 + (r() - 0.5) * 0.1); b.renderOrder = 3; beams.add(b); }
  // the sand floor: noise displaced and rippled, vertex coloured, with animated caustics added to its light
  const causU = { uT: { value: 0 }, uK: { value: 1 } };
  const fg = new THREE.PlaneGeometry(90, 90, 260, 260); fg.rotateX(-Math.PI / 2);
  { const p = fg.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), c = new THREE.Color(), a = new THREE.Color("#cdb88e"), b = new THREE.Color("#a8926c"), dk = new THREE.Color("#8a7c62");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, floorH(x, z)); const k = NF(x * 0.8, z * 0.8, 7, 3), g2 = NR(x * 4, z * 4, 8, 2);
      c.copy(a).lerp(b, sstep(0.4, 0.7, k)).lerp(dk, sstep(0.6, 0.85, g2) * 0.5); col.set([c.r, c.g, c.b], i * 3); }
    fg.setAttribute("color", new THREE.BufferAttribute(col, 3)); fg.computeVertexNormals(); }
  const floorM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  floorM.onBeforeCompile = (s) => { s.uniforms.uT = causU.uT; s.uniforms.uCk = causU.uK;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uT; uniform float uCk; varying vec3 vWp; ${GLSL}
      float caus(vec2 p) { float a = n3(vec3(p * 2.2, uT * 0.55)), b = n3(vec3(p * 2.2 + 7.3, uT * 0.55 + 3.1)); float ra = pow(1.0 - abs(a * 2.0 - 1.0), 7.0), rb = pow(1.0 - abs(b * 2.0 - 1.0), 7.0); return ra + rb; }`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.97, 0.85) * caus(vWp.xz) * 0.32 * uCk;"); };
  floorM.customProgramCacheKey = () => "pshrimp-caustic-floor";
  const floor = new THREE.Mesh(fg, floorM); floor.receiveShadow = true; root.add(floor);
  // boulders (noise displaced), four shapes instanced, ringed round the clearing; each spot can carry corals
  const spots: { x: number; z: number; s: number; y: number }[] = [];
  const rockM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  for (let gI = 0; gI < 4; gI++) { const im = new THREE.InstancedMesh(rockGeo(6130 + gI), rockM, 16), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 16; i++) { const a = r() * TAU, d = 1.8 + Math.pow(r(), 0.7) * 11, x = Math.cos(a) * d; let z = Math.sin(a) * d * 0.9 - 2.5; const s = 0.3 + r() * 0.9;
      if (z > 0.2 && Math.abs(x) < 4) z = -0.6 - r() * 2;                          // keep the foreground sand open
      const y = floorH(x, z) - s * 0.15; spots.push({ x, z, s, y: y + s * 0.6 });
      q.setFromEuler(new THREE.Euler(r() * 0.3, r() * TAU, r() * 0.3)); m4.compose(V(x, y, z), q, V(s * (1 + r() * 0.5), s, s * (1 + r() * 0.4))); im.setMatrixAt(i, m4); }
    im.castShadow = true; im.receiveShadow = true; root.add(im); }
  const onSpot = () => { const sp = spots[Math.floor(r() * spots.length)], a = r() * TAU, d = sp.s * (0.2 + r() * 0.7); return { x: sp.x + Math.cos(a) * d, z: sp.z + Math.sin(a) * d, y: sp.y - 0.25 * sp.s * (d / sp.s) }; };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pal = ["#ff9a6a", "#ffd06a", "#c878ff", "#6ad0ff", "#ff6a8a", "#9af06a"];
  // branching corals with fluorescent (emissive) tips, three shapes
  for (let k = 0; k < 3; k++) { const { body, tips } = branchGeo(6140 + k), n = 26;
    const bm = new THREE.InstancedMesh(body, pbr("#ffffff", 0.6, 0, { vertexColors: true, sheen: 0.4, sheenColor: new THREE.Color("#ffe0c0") }), n), tm = new THREE.InstancedMesh(tips, emissiveGlow("#7affd8", 1.1), n);
    for (let i = 0; i < n; i++) { const o = i < 18 ? onSpot() : (() => { const a = r() * TAU, d = 1.4 + r() * 6; const x = Math.cos(a) * d, z = -Math.abs(Math.sin(a)) * d - 0.5; return { x, z, y: floorH(x, z) }; })(), s = 0.9 + r() * 1.3;
      q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3)); m4.compose(V(o.x, o.y, o.z), q, V(s, s, s)); bm.setMatrixAt(i, m4); tm.setMatrixAt(i, m4);
      bm.setColorAt(i, new THREE.Color(pal[(i + k) % pal.length]).lerp(new THREE.Color("#ffffff"), 0.35)); tm.setColorAt(i, new THREE.Color(["#7affd8", "#c0ff7a", "#ffd07a"][i % 3])); }
    bm.castShadow = true; bm.receiveShadow = true; root.add(bm, tm); }
  // brain corals
  { const bm = new THREE.InstancedMesh(brainGeo(6150), pbr("#ffffff", 0.7, 0, { vertexColors: true }), 24);
    for (let i = 0; i < 24; i++) { const o = i < 14 ? onSpot() : (() => { const a = r() * TAU, d = 1.6 + r() * 7; const x = Math.cos(a) * d, z = -Math.abs(Math.sin(a)) * d - 0.3; return { x, z, y: floorH(x, z) }; })(), s = 0.15 + r() * 0.3;
      q.setFromAxisAngle(V(0, 1, 0), r() * TAU); m4.compose(V(o.x, o.y - 0.02, o.z), q, V(s, s, s)); bm.setMatrixAt(i, m4); bm.setColorAt(i, new THREE.Color(["#ffffff", "#e0ffd0", "#ffe0d0"][i % 3])); }
    bm.castShadow = true; bm.receiveShadow = true; root.add(bm); }
  // sea fans (swaying), soft corals (swaying) and seagrass (swaying): the instanced foliage
  const foliage: THREE.InstancedMesh[] = [];
  const plant = (g: THREE.BufferGeometry, n: number, amp: number, key: string, place: (i: number) => { x: number; y: number; z: number; s: number; yaw: number }, tint?: (i: number) => THREE.Color) => {
    const im = new THREE.InstancedMesh(g, swayMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide }), sway, key, amp), n);
    for (let i = 0; i < n; i++) { const o = place(i); q.setFromAxisAngle(V(0, 1, 0), o.yaw); m4.compose(V(o.x, o.y, o.z), q, V(o.s, o.s, o.s)); im.setMatrixAt(i, m4); if (tint) im.setColorAt(i, tint(i)); }
    im.castShadow = true; im.receiveShadow = true; root.add(im); foliage.push(im); };
  plant(fanGeo(6160), 18, 0.05, "ps-fan", () => { const o = onSpot(); return { ...o, s: 0.9 + r() * 1.4, yaw: r() * TAU }; }, (i) => new THREE.Color(["#ffffff", "#ffd0f0", "#d0c0ff"][i % 3]));
  plant(bladeGeo(6161, "soft"), 60, 0.9, "ps-soft", () => { const o = onSpot(); return { ...o, s: 0.8 + r() * 1.2, yaw: r() * TAU }; });
  for (const [seed, n] of [[6162, 140], [6163, 140]] as const) plant(bladeGeo(seed, "grass"), n, 0.35, "ps-grass-" + seed, () => { let x = 0, z = 0;
    for (let t = 0; t < 20; t++) { x = (r() - 0.5) * 20; z = -r() * 12 + 3.5; const cx = x, cz = z - 0.6; if (Math.hypot(cx * 0.8, cz) > 1.6) break; }
    return { x, z, y: floorH(x, z) - 0.01, s: 0.7 + r() * 0.8, yaw: r() * TAU }; });
  // plankton (drifting, wrapping vertically) and rising bubbles (particle systems)
  const P = 7, mk = (NS: number, size: number, color: string, op: number) => { const sp = new Float32Array(NS * 3 * 2);
    for (let i = 0; i < NS; i++) { const x = (r() - 0.5) * 22, y = r() * P, z = (r() - 0.5) * 18 - 2; sp.set([x, y, z], i * 6); sp.set([x, y - P, z], i * 6 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const pt = new THREE.Points(g, new THREE.PointsMaterial({ size, map: dot, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); pt.frustumCulled = false; return pt; };
  const plankton = mk(2400, 0.022, "#f0fff4", 0.5), rise = mk(360, 0.05, "#e8fcff", 0.6); root.add(plankton, rise);
  return { root, surf, beams, plankton, rise, floor, sway, surfU, beamU, causU, period: P, deep, deepU };
};

// ---------------------------------------------------------------- the reef fish
const buildFish = (n: number): Fish => {
  const g = reefFishGeo(), ph = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute("aPh", ph);
  const u: FishU = { uAmp: { value: 0.12 } };
  const mat = swimify(pbr("#ffffff", 0.35, 0.05, { vertexColors: true, clearcoat: 0.8, clearcoatRoughness: 0.2, iridescence: 0.3, iridescenceIOR: 1.5 }), u, "ps-swim");
  const m = new THREE.InstancedMesh(g, mat, n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  m.customDepthMaterial = swimify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), u, "ps-swim-depth");
  const cols = ["#3ad0f0", "#5ae8ff", "#ffd23a", "#ff8a3a", "#7ae0c0"];
  for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(i === 0 ? "#ffd23a" : cols[i % 2]));
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  const s: Fish = { mesh: m, ph, u, n, set: (i, p, yaw, pitch, sc, phase) => { E.set(0, yaw, pitch, "YZX"); Q.setFromEuler(E); M4.compose(p, Q, V(sc, sc, sc)); m.setMatrixAt(i, M4); ph.setX(i, phase); m.instanceMatrix.needsUpdate = true; ph.needsUpdate = true; },
    hide: () => { for (let i = 0; i < n; i++) m.setMatrixAt(i, Z); m.instanceMatrix.needsUpdate = true; } };
  s.hide(); return s;
};

// ---------------------------------------------------------------- the particle cloud the pressure wave pushes
const buildCloud = (dot: THREE.Texture): { pts: THREE.Points; u: CloudU } => {
  const r = rand(6170), N = 1400, a = new Float32Array(N * 3), rnd = new Float32Array(N);
  for (let i = 0; i < N; i++) { const d = Math.pow(r(), 0.55) * 1.0, th = r() * TAU, ph = Math.acos(2 * r() - 1); a.set([Math.sin(ph) * Math.cos(th) * d, Math.cos(ph) * d * 0.8, Math.sin(ph) * Math.sin(th) * d], i * 3); rnd[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("aR", new THREE.BufferAttribute(rnd, 1));
  const u: CloudU = { uR: { value: 0 }, uK: { value: 0 }, uPush: { value: 0.12 }, uScale: { value: 1 }, uT: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: { ...u, uMap: { value: dot } } as unknown as Record<string, THREE.IUniform>, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    vertexShader: `uniform float uR; uniform float uPush; uniform float uScale; uniform float uT; attribute float aR; varying float vA;
      void main(){ vec3 p = position + 0.02 * vec3(sin(uT * 0.7 + aR * 40.0), sin(uT * 0.5 + aR * 30.0), cos(uT * 0.6 + aR * 20.0));
        float d = length(p); float past = clamp((uR - d) * 6.0, 0.0, 1.0); float front = exp(-pow((d - uR) / 0.06, 2.0));
        p += normalize(p + 1e-4) * uPush * past / (1.0 + d * 2.5);
        vA = 0.35 + 0.65 * aR + 1.6 * front;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (4.0 + 5.0 * aR) * uScale * (1.0 + front) / max(0.05, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uK; varying float vA; void main(){ float t = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(0.85, 0.97, 1.0) * t * vA * uK, t * vA * uK); }` });
  (m.uniforms as Record<string, THREE.IUniform>).uR = u.uR; (m.uniforms as Record<string, THREE.IUniform>).uK = u.uK; (m.uniforms as Record<string, THREE.IUniform>).uPush = u.uPush; (m.uniforms as Record<string, THREE.IUniform>).uScale = u.uScale; (m.uniforms as Record<string, THREE.IUniform>).uT = u.uT;
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; return { pts, u };
};

// ---------------------------------------------------------------- the WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rim: THREE.DirectionalLight; front: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; flashL: THREE.PointLight; fog: THREE.Fog;
  mike: Mike; reef: Reef; fish: Fish; shrimp: Shrimp; jet: Jet; bubble: Bubble; wave: Wave; burrow: THREE.Group; cloud: { pts: THREE.Points; u: CloudU }; setBulb: (k: number) => void };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env; const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#1a7a8e"), 3, 24); scene.fog = fog;
  { const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), col = new Float32Array(g.attributes.position.count * 3), c = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 10; c.set(y > 0.5 ? "#fff6e0" : y > -0.1 ? "#3ab8c8" : "#c8b088"); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.02).texture; pm.dispose(); }
  scene.environmentIntensity = 0.8;
  const key = new THREE.DirectionalLight("#fff2d8", 2.6); scene.add(key, key.target);
  softShadows(key, { size: 3, mapSize: 4096, far: 80 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.003;
  const rim = new THREE.DirectionalLight("#8ff0ff", 1.2); scene.add(rim, rim.target);
  const front = new THREE.DirectionalLight("#fff0e0", 0.7); scene.add(front, front.target);
  const fill = new THREE.HemisphereLight("#9ff0ff", "#c8a878", 1.0); scene.add(fill);
  const warm = new THREE.PointLight("#ffc070", 0, 3, 1.6); scene.add(warm);
  const flashL = new THREE.PointLight("#cfe8ff", 0, 2, 2); scene.add(flashL);
  const dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const reef = buildReef(dot); scene.add(reef.root);
  const fish = buildFish(30); scene.add(fish.mesh);
  const shrimp = buildShrimp(); fixLids(shrimp); scene.add(shrimp.root);
  const jet = buildJet(); scene.add(jet.root);
  const bubble = buildBubble(); scene.add(bubble.root);
  const wave = buildWave(); scene.add(wave.root);
  const burrow = buildBurrow(); burrow.position.copy(HOME).add(V(0, floorH(0, 0) - 0.03, 0)); burrow.scale.setScalar(0.5); scene.add(burrow);
  const cloud = buildCloud(dot); scene.add(cloud.pts);
  scene.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Points).isPoints) o.frustumCulled = false; });
  const bulbMesh = mike.bulb.children[0] as THREE.Mesh, bulbOn = bulbMesh.material, bulbOff = pbr("#8a7a3a", 0.35, 0, { clearcoat: 1 }), bulbHalo = mike.bulb.children[1];
  const setBulb = (k: number) => { const on = k > 0.5; bulbMesh.material = on ? bulbOn : bulbOff; if (bulbHalo) bulbHalo.visible = on; };
  return { scene, key, rim, front, fill, warm, flashL, fog, mike, reef, fish, shrimp, jet, bubble, wave, burrow, cloud, setBulb };
};
export type Name = "mike" | "reef" | "fish" | "shrimp" | "jet" | "bubble" | "wave" | "burrow" | "cloud";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names);
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, reef: w.reef.root, fish: w.fish.mesh, shrimp: w.shrimp.root, jet: w.jet.root, bubble: w.bubble.root, wave: w.wave.root, burrow: w.burrow, cloud: w.cloud.pts };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
