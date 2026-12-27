// THE GREENLAND SHARK'S WORLD. Characters and props of "The Shark That Can Live for 400 Years!", built once (memo)
// and posed from the frame alone by gshark.ts.
//
//   Shark      a friendly, slow Greenland shark: a heavy, round, gray-brown body (only faintly paler below, finely
//              mottled), a short rounded snout, small eyes, two small low dorsal fins of similar size set far back, small
//              rounded pectoral and pelvic fins, NO anal fin and NO fin spines, a tail whose upper lobe is a little
//              longer. The trunk bends as it swims (the bend runs nose to tail), and every fin rides the bend.
//   Sub        Mike's rounded teal submarine: a glass dome he sits in, headlights, a shrouded propeller, little fins.
//   Arctic     dark blue water with drifting marine snow, soft sunbeams, the bright surface with caustics and ice floes.
//   Cabin      inside the sub: a huge round window, brass rivets, a glowing console; a hologram clock.
//   Studio     a dark hologram stage for the measuring platform (two shark holograms and an unmarked ruler), the
//              uncertainty timeline and the DNA hologram (energy particles, a double helix, a question-shaped light).
//   Eye        an educational acrylic model of a shark eye: inside, the lens, its onion layers and a glowing core.
//   Lab        a bench, a sealed sample vial and a display of abstract carbon dots.
//   Time       a giant golden hourglass, a panorama on which a sailing ship, a steamship and a modern ship pass; a
//              symbolic calendar whose blank pages flip.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { dotTexture, noise3 } from "./cleoWorld";
import { fresnel } from "./shrimpWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const matte = (color: THREE.ColorRepresentation, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough });
export const haloM = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#d6f6ff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const cyl = (r1: number, r2: number, h: number, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);
const rbox = (w: number, h: number, d: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D) => o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => {
  const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
const finGeo = (pts: [number, number][], thick = 0.02) => {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i + 1 < pts.length; i += 2) s.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.8, bevelSize: thick * 0.8, bevelSegments: 3, curveSegments: 12 }); g.translate(0, 0, -thick / 2); return g;
};
const causticTexture = () => {
  const s = 256, data = new Uint8Array(s * s * 4), r = rand(77), pts = Array.from({ length: 28 }, () => [r() * s, r() * s]);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    let d1 = 1e9, d2 = 1e9;
    for (const [px, py] of pts) for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { const d = Math.hypot(x - px - ox, y - py - oy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const e = Math.max(0, 1 - (d2 - d1) / 9) ** 2.2, v = Math.round(255 * e); data.set([v, v, v, 255], (y * s + x) * 4);
  }
  const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};

// ---------------------------------------------------------------- the Greenland shark
const DORSAL = finGeo([[0.12, 0], [0.07, 0.11], [-0.03, 0.15], [-0.07, 0.07], [-0.12, 0]], 0.022);
const PECT = finGeo([[0.08, 0], [0.07, 0.13], [-0.02, 0.22], [-0.1, 0.16], [-0.09, 0]], 0.02);
const PELV = finGeo([[0.06, 0], [0.03, 0.07], [-0.05, 0.1], [-0.05, 0.04], [-0.08, 0]], 0.016);
const TAIL = finGeo([[0.03, 0.05], [-0.12, 0.13], [-0.32, 0.3], [-0.24, 0.1], [-0.17, 0], [-0.24, -0.08], [-0.27, -0.2], [-0.1, -0.07], [0.03, -0.04]], 0.024);
export type GShark = { root: THREE.Group; body: THREE.Group; L: number; R: number; set: (f: number, o?: { rate?: number; amp?: number }) => void; holo: boolean; mats: THREE.Material[] };
export const makeGShark = (o: { holo?: boolean; color?: string; seed?: number } = {}): GShark => {
  const L = 2.4, R = 0.34, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const prof = (u: number) => u < 0.58 ? R * (0.13 + 0.87 * Math.pow(Math.sin((Math.PI / 2) * (u / 0.58)), 1.25)) : R * Math.pow(Math.max(0, 1 - Math.pow((u - 0.58) / 0.42, 2.4)), 0.5);
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 64; i++) { const u = i / 64; pts.push(new THREE.Vector2(Math.max(0.0005, prof(u)), (u - 0.5) * L)); }
  const g = new THREE.LatheGeometry(pts, 48); g.rotateZ(-Math.PI / 2);
  const n = noise3(o.seed ?? 404);
  { const p = g.getAttribute("position"), col = new Float32Array(p.count * 3), a = new THREE.Color("#988b7a"), b = new THREE.Color(o.color ?? "#5d5349"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) * 0.95, z = p.getZ(i), k = Math.atan2(y, Math.abs(z) + 1e-6) / (Math.PI / 2);
      const mott = 0.9 + 0.2 * n(x * 9, y * 9, z * 9, 3) - (n(x * 30, y * 30, z * 30, 2) > 0.68 ? 0.12 : 0);
      c.copy(a).lerp(b, Math.min(1, Math.max(0, 0.55 + k * 1.3))).multiplyScalar(mott); col.set([c.r, c.g, c.b], i * 3); p.setY(i, y); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); }
  const base = Float32Array.from(g.getAttribute("position").array as Float32Array);
  const holo = !!o.holo;
  const skin: THREE.Material = holo ? fresnel("#62f4ff", 1.0, 1.8) : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.35, sheen: 0.3, sheenColor: new THREE.Color("#c9d8e0") });
  const finM: THREE.Material = holo ? skin : glossy("#584e44", 0.5), dark = glossy("#10141c", 0.12);
  const trunk = mesh(g, skin); body.add(trunk);
  if (holo) { const core = mesh(g, haloM("#2ad0ff", 0.08)); body.add(core); }
  // fins ride the bend: each sits in a pivot that follows the trunk's sideways offset and slope at its station
  const pivots: { p: THREE.Group; x: number }[] = [];
  const station = (u: number) => { const p = new THREE.Group(), x = (u - 0.5) * L; p.position.x = x; body.add(p); pivots.push({ p, x }); return p; };
  const add = (u: number, geo: THREE.BufferGeometry, pos: [number, number, number], rot: [number, number, number], s: number) => { const m = mesh(geo, finM); m.position.set(pos[0], pos[1], pos[2]); m.rotation.set(rot[0], rot[1], rot[2]); m.scale.setScalar(s); station(u).add(m); return m; };
  add(0.47, DORSAL, [0, prof(0.47) * 0.93, 0], [0, 0, 0], 1.0);                   // first dorsal: small, low, mid-back
  add(0.3, DORSAL, [0, prof(0.3) * 0.93, 0], [0, 0, 0], 0.95);                    // second dorsal: about the same size
  for (const s of [-1, 1]) {
    add(0.74, PECT, [0, -prof(0.74) * 0.45, s * prof(0.74) * 0.78], [s * (Math.PI / 2 + 0.55), 0, -0.3], 1.25);
    add(0.31, PELV, [0, -prof(0.31) * 0.62, s * prof(0.31) * 0.5], [s * (Math.PI / 2 + 0.75), 0, -0.3], 1.3);
  }
  const tail = station(0.012); { const t = mesh(TAIL, finM); t.scale.setScalar(1.45); tail.add(t); }
  // the head: small eyes with a highlight, nostrils, a gentle mouth, five small gill slits (no teeth anywhere)
  const head = station(0.9);
  if (!holo) {
    const ue = 0.9, re = prof(ue);
    for (const s of [-1, 1]) {
      const e = mesh(sphere(0.036, 20, 14), dark); e.position.set(0.0, re * 0.36, s * re * 0.9); head.add(e);
      const hl = mesh(sphere(0.012, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" })); hl.position.set(0.016, re * 0.36 + 0.016, s * (re * 0.9 + 0.028)); head.add(hl);
      const lid = mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 16, Math.PI), glossy("#4a4038", 0.5)); lid.position.set(0, re * 0.36 + 0.004, s * re * 0.9); lid.rotation.set(0, s > 0 ? 0 : Math.PI, 0); head.add(lid);
      const sm = mesh(new THREE.TorusGeometry(0.09, 0.011, 6, 20, Math.PI * 0.5), dark); sm.position.set(0.07, -re * 0.5, s * re * 0.62); sm.rotation.set(0, s > 0 ? 0 : Math.PI, Math.PI * 1.2); sm.scale.set(1, 0.55, 1); head.add(sm);
      const ns = mesh(sphere(0.014, 10, 8), dark); ns.position.set(0.16, -re * 0.3, s * 0.06); head.add(ns);
      for (let k = 0; k < 5; k++) { const gs = mesh(new THREE.CapsuleGeometry(0.008, 0.07, 3, 6), glossy("#3f362e", 0.5)); const u = 0.8 - k * 0.022; gs.position.set((u - 0.9) * L, -prof(u) * 0.25, s * prof(u) * 0.95); head.add(gs); }
    }
  }
  if (!holo) shadowAll(root);
  const ph0 = (o.seed ?? 1) * 1.3;
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const off = (x: number, ph: number, A: number) => { const xn = (L / 2 - x) / L; return A * (0.08 + Math.pow(xn, 1.8)) * Math.sin(ph - 4.2 * xn); };
  const set = (f: number, so: { rate?: number; amp?: number } = {}) => {
    const ph = f * 0.1 * (so.rate ?? 1) + ph0, A = 0.16 * (so.amp ?? 1), arr = pos.array as Float32Array;
    for (let i = 0; i < pos.count; i++) { const x = base[i * 3]; arr[i * 3 + 2] = base[i * 3 + 2] + off(x, ph, A); }
    pos.needsUpdate = true; g.computeVertexNormals();
    for (const { p, x } of pivots) { const z = off(x, ph, A), dz = (off(x + 0.01, ph, A) - off(x - 0.01, ph, A)) / 0.02; p.position.z = z; p.rotation.y = -Math.atan(dz); }
  };
  set(0);
  return { root, body, L, R, set, holo, mats: [skin, finM] };
};

// ---------------------------------------------------------------- Mike's submarine
export type Sub = { root: THREE.Group; prop: THREE.Group; seat: THREE.Vector3; beams: THREE.Mesh[] };
export const buildSub = (): Sub => {
  const root = new THREE.Group(), teal = glossy("#18a99c", 0.22), yel = glossy("#ffc93a", 0.25), white = glossy("#eef6f4", 0.3), brass = metal("#d8a64a", 0.25);
  const hullG = new THREE.CapsuleGeometry(0.42, 0.9, 16, 40); hullG.rotateZ(Math.PI / 2); hullG.scale(1, 0.92, 1);
  const hull = mesh(hullG, teal); root.add(hull);
  const belly = mesh(new THREE.CapsuleGeometry(0.3, 0.7, 12, 28).rotateZ(Math.PI / 2), white); belly.position.y = -0.2; belly.scale.set(1, 0.6, 1.05); root.add(belly);
  for (const x of [-0.3, 0.55]) { const st = mesh(new THREE.TorusGeometry(0.395, 0.022, 10, 64), yel); st.rotation.y = Math.PI / 2; st.position.x = x; st.scale.set(1, 0.92, 1); root.add(st); }
  // the dome Mike sits in, and its collar
  const dome = mesh(new THREE.SphereGeometry(0.4, 48, 32, 0, TAU, 0, Math.PI * 0.56), glassMat(0.14, "#e6fbff")); dome.position.set(0.18, 0.3, 0); root.add(dome);
  const domeRim = mesh(new THREE.SphereGeometry(0.402, 48, 32, 0, TAU, 0, Math.PI * 0.56), fresnel("#cdf6ff", 0.5, 3)); domeRim.position.copy(dome.position); root.add(domeRim);
  const collar = mesh(new THREE.TorusGeometry(0.385, 0.04, 12, 64), yel); collar.rotation.x = Math.PI / 2; collar.position.set(0.18, 0.3 + 0.4 * Math.cos(Math.PI * 0.56), 0); root.add(collar);
  const shine = mesh(new THREE.RingGeometry(0.3, 0.34, 48, 1, 0.5, 0.9), haloM("#ffffff", 0.2)); shine.position.copy(dome.position); shine.userData.bill = true; root.add(shine);
  // headlights with soft beams
  const beams: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const hl = mesh(sphere(0.07, 20, 14), emissiveGlow("#fff3b0", 1.6)); hl.position.set(0.82, -0.05, s * 0.2); root.add(hl);
    const hr = mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 24), brass); hr.position.copy(hl.position); hr.rotation.y = Math.PI / 2; root.add(hr);
    const bg = new THREE.CylinderGeometry(0.06, 0.7, 3.2, 32, 1, true); bg.translate(0, -1.6, 0); bg.rotateZ(Math.PI / 2);
    const b = mesh(bg, haloM("#fff1b8", 0.035)); b.position.copy(hl.position); b.rotation.y = s * -0.08; root.add(b); beams.push(b);
  }
  // portholes
  for (const [x, s] of [[-0.25, 1], [0.15, 1], [-0.25, -1], [0.15, -1]] as [number, number][]) { const r = mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 28), brass); r.position.set(x, 0.02, s * 0.4); root.add(r); const gl = mesh(new THREE.CircleGeometry(0.07, 24), glossy("#bff2ff", 0.05)); gl.position.set(x, 0.02, s * 0.402); if (s < 0) gl.rotation.y = Math.PI; root.add(gl); }
  // the tail: fins, a shroud and a propeller
  const finG = finGeo([[0.12, 0], [0.04, 0.12], [-0.12, 0.26], [-0.16, 0.1], [-0.2, 0]], 0.02);
  for (const [rx, ry] of [[0, 0], [Math.PI, 0], [Math.PI / 2, 0], [-Math.PI / 2, 0]] as [number, number][]) { const f = mesh(finG, yel); f.position.set(-0.78, 0, 0); f.rotation.set(rx, ry, 0); root.add(f); }
  const shroud = mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 40), teal); shroud.rotation.y = Math.PI / 2; shroud.position.x = -1.02; root.add(shroud);
  const hub = mesh(sphere(0.05, 16, 12), brass); hub.position.x = -1.0; root.add(hub);
  const prop = new THREE.Group(); prop.position.x = -1.0; root.add(prop);
  for (let i = 0; i < 3; i++) { const bl = mesh(rbox(0.02, 0.16, 0.06, 0.01), brass); bl.position.y = 0.09; const arm = new THREE.Group(); arm.rotation.x = (i / 3) * TAU; arm.add(bl); bl.rotation.y = 0.5; prop.add(arm); }
  const ant = mesh(cyl(0.012, 0.012, 0.25, 8), metal("#c8d0d8", 0.3)); ant.position.set(-0.45, 0.47, 0); root.add(ant);
  const bulb = mesh(sphere(0.035, 14, 10), emissiveGlow("#ff6a5a", 1.4)); bulb.position.set(-0.45, 0.6, 0); root.add(bulb);
  shadowAll(root);
  return { root, prop, seat: V(0.18, 0.16, 0), beams };
};

// ---------------------------------------------------------------- the Arctic water
export type Ocean = { root: THREE.Group; snow: THREE.Points; beams: THREE.Mesh[]; beamMat: THREE.ShaderMaterial; surface: THREE.Mesh; surfMat: THREE.ShaderMaterial; floes: THREE.Group };
export const SURF = 7;
const buildOcean = (r: () => number, dot: THREE.Texture): Ocean => {
  const root = new THREE.Group();
  const P = 6, NS = 900, sp = new Float32Array(NS * 5 * 3);
  for (let i = 0; i < NS; i++) { const x = (r() - 0.5) * 30, y = r() * P, z = (r() - 0.5) * 30 - 4; for (let k = 0; k < 5; k++) sp.set([x, y + (k - 2) * P, z], (i * 5 + k) * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.05, map: dot, color: "#cfefff", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); snow.userData.period = P; root.add(snow);
  const beamMat = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0.35 }, uC: { value: new THREE.Color("#bff4ff") } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float uK; uniform vec3 uC; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); float a = pow(vUv.y, 1.6) * e * uK; gl_FragColor = vec4(uC * a, a); }" });
  const beams: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) { const b = mesh(new THREE.CylinderGeometry(0.5 + r() * 0.4, 1.2 + r() * 0.8, 16, 24, 1, true), beamMat); b.position.set(-7 + i * 2.3 + r(), SURF - 8, -3 - r() * 6); b.rotation.set(0, 0, (r() - 0.5) * 0.25 + 0.12); root.add(b); beams.push(b); }
  const surfMat = new THREE.ShaderMaterial({ uniforms: { uTex: { value: causticTexture() }, uT: { value: 0 }, uC: { value: new THREE.Color("#7fdcf2") } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform sampler2D uTex; uniform float uT; uniform vec3 uC; varying vec2 vUv; void main(){ float c = texture2D(uTex, vUv * 9.0 + vec2(uT, uT * 0.6)).r * 0.6 + texture2D(uTex, vUv * 6.0 - vec2(uT * 0.7, uT * 0.3)).r * 0.4; float fall = 1.0 - smoothstep(0.08, 0.5, length(vUv - 0.5)); float a = (0.25 + 0.75 * c) * fall * 0.8; gl_FragColor = vec4(uC * a, a); }" });
  const surface = mesh(new THREE.PlaneGeometry(60, 60), surfMat); surface.rotation.x = Math.PI / 2; surface.position.y = SURF; root.add(surface);
  // ice floes: rounded, irregular slabs floating at the surface (seen from below)
  const floes = new THREE.Group(); root.add(floes);
  const iceM = new THREE.MeshPhysicalMaterial({ color: "#e4f6ff", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.2, emissive: new THREE.Color("#4aa6c8"), emissiveIntensity: 0.3 });
  const nn = noise3(7);
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Shape(), R0 = 1.6 + r() * 2.6, M = 40;
    for (let k = 0; k <= M; k++) { const a = (k / M) * TAU, rr = R0 * (0.75 + 0.5 * nn(Math.cos(a) * 1.5 + i * 3, Math.sin(a) * 1.5, i, 3)); if (k === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.35 + r() * 0.4, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 4, curveSegments: 8 }); g.rotateX(Math.PI / 2);
    const fl = mesh(g, iceM); fl.position.set([-5, 4.5, 0.5, 9, -10, 2][i], SURF + 0.2, [-6, -8, -3.5, -3, -9, -15][i]); fl.scale.setScalar([1, 1, 0.75, 1, 1, 1.2][i]); fl.rotation.y = r() * TAU; floes.add(fl);
  }
  return { root, snow, beams, beamMat, surface, surfMat, floes };
};

// ---------------------------------------------------------------- inside the sub: the big window, and the hologram clock
export type Cabin = { root: THREE.Group; glass: THREE.Mesh; console: THREE.Group };
const buildCabin = (): Cabin => {
  const root = new THREE.Group(), WR = 1.45, wallM = satin("#1f6f7a", 0.55), brass = metal("#d8a64a", 0.25);
  const s = new THREE.Shape(); s.moveTo(-6, -3); s.lineTo(6, -3); s.lineTo(6, 6); s.lineTo(-6, 6); s.lineTo(-6, -3);
  const hole = new THREE.Path(); hole.absarc(0, 1.7, WR, 0, TAU, true); s.holes.push(hole);
  const wall = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 64 }), wallM); wall.position.z = -1.4; root.add(wall);
  const frame = mesh(new THREE.TorusGeometry(WR + 0.04, 0.12, 20, 96), brass); frame.position.set(0, 1.7, -1.18); root.add(frame);
  const inner = mesh(new THREE.CylinderGeometry(WR, WR, 0.22, 96, 1, true), satin("#164e57", 0.6)); inner.rotation.x = Math.PI / 2; inner.position.set(0, 1.7, -1.3); root.add(inner);
  const rv = new THREE.InstancedMesh(sphere(0.035, 12, 8), brass, 24), m4 = new THREE.Matrix4();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; m4.makeTranslation(Math.cos(a) * (WR + 0.24), 1.7 + Math.sin(a) * (WR + 0.24), -1.17); rv.setMatrixAt(i, m4); } root.add(rv);
  const glass = mesh(new THREE.CircleGeometry(WR, 96), new THREE.MeshPhysicalMaterial({ color: "#9fe8ff", roughness: 0.02, transparent: true, opacity: 0.08, clearcoat: 1, depthWrite: false })); glass.position.set(0, 1.7, -1.22); root.add(glass);
  for (const [a, l] of [[0.6, 0.9], [0.75, 0.5]]) { const st = mesh(new THREE.PlaneGeometry(0.06, l), haloM("#ffffff", 0.12)); st.position.set(-0.6 + a * 0.2, 2.2 + a * 0.3, -1.2); st.rotation.z = -0.6; root.add(st); }
  const floor = mesh(new THREE.PlaneGeometry(12, 6), satin("#2a3e48", 0.7)); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.001, 1.2); root.add(floor);
  for (const sx of [-1, 1]) { const pipe = mesh(cyl(0.07, 0.07, 6, 16), brass); pipe.position.set(sx * 2.6, 2.5, -1.2); root.add(pipe); const pipe2 = mesh(cyl(0.05, 0.05, 6, 16), metal("#8aa0a8", 0.3)); pipe2.position.set(sx * 2.8, 2.5, -1.15); root.add(pipe2); }
  const console = new THREE.Group(); console.position.set(1.7, 0, -0.6); root.add(console);
  const desk = mesh(rbox(1.3, 0.75, 0.6, 0.08), satin("#2b5a66", 0.5)); desk.position.y = 0.375; console.add(desk);
  const top = mesh(rbox(1.35, 0.06, 0.66, 0.03), glossy("#163a44", 0.3)); top.position.y = 0.77; top.rotation.x = 0.2; console.add(top);
  for (let i = 0; i < 6; i++) { const b = mesh(sphere(0.04, 12, 8), emissiveGlow(["#62f4ff", "#ffd34a", "#ff7a8a", "#5fe39a"][i % 4], 1.3)); b.position.set(-0.45 + i * 0.18, 0.82, 0.05); console.add(b); }
  shadowAll(root);
  return { root, glass, console };
};
export type Clock = { root: THREE.Group; hour: THREE.Mesh; minute: THREE.Mesh };
const buildClock = (): Clock => {
  const root = new THREE.Group(), gold = emissiveGlow("#ffd36a", 1.2);
  const ring = mesh(new THREE.TorusGeometry(0.62, 0.025, 10, 96), gold); root.add(ring);
  const ring2 = mesh(new THREE.TorusGeometry(0.7, 0.008, 8, 96), emissiveGlow("#ffe7a8", 1)); root.add(ring2);
  const face = mesh(new THREE.CircleGeometry(0.62, 64), haloM("#ffcf70", 0.07)); root.add(face);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, t = mesh(new THREE.BoxGeometry(i % 3 ? 0.02 : 0.035, i % 3 ? 0.07 : 0.11, 0.01), gold); t.position.set(Math.sin(a) * 0.53, Math.cos(a) * 0.53, 0); t.rotation.z = -a; root.add(t); }
  const hg = new THREE.BoxGeometry(0.035, 0.3, 0.01); hg.translate(0, 0.13, 0); const hour = mesh(hg, gold); root.add(hour);
  const mg = new THREE.BoxGeometry(0.022, 0.44, 0.01); mg.translate(0, 0.2, 0); const minute = mesh(mg, gold); root.add(minute);
  const hub = mesh(new THREE.CircleGeometry(0.04, 20), gold); hub.position.z = 0.01; root.add(hub);
  return { root, hour, minute };
};

// ---------------------------------------------------------------- the hologram studio
export type Studio = { root: THREE.Group; ring: THREE.Mesh };
const buildStudio = (): Studio => {
  const root = new THREE.Group();
  const gridT = dataTex(128, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const l = x % 32 < 2 || y % 32 < 2, c = l ? [40, 110, 140] : [10, 26, 40]; d.set([c[0], c[1], c[2], 255], (y * 128 + x) * 4); } }); gridT.repeat.set(16, 16);
  const floor = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({ map: gridT, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; root.add(floor);
  const plat = mesh(cyl(1.9, 2.0, 0.14, 72), glossy("#162a44", 0.3)); plat.position.y = 0.07; root.add(plat);
  const ring = mesh(new THREE.TorusGeometry(1.92, 0.03, 10, 128), emissiveGlow("#62f4ff", 1.3)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.145; root.add(ring);
  const glow = mesh(new THREE.CircleGeometry(1.7, 64), haloM("#2ad0ff", 0.1)); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.15; root.add(glow);
  shadowAll(root); floor.castShadow = false;
  return { root, ring };
};
export type Measure = { root: THREE.Group; a: GShark; b: GShark; inc: THREE.Mesh; incBar: THREE.Mesh; ruler: THREE.Group };
const buildMeasure = (): Measure => {
  const root = new THREE.Group();
  const a = makeGShark({ holo: true, seed: 2 }), b = makeGShark({ holo: true, seed: 3 });
  a.root.scale.setScalar(0.5); a.root.position.set(0, 1.0, 0); root.add(a.root);
  b.root.scale.set(0.5 * 1.05, 0.5, 0.5); b.root.position.set(0.5 * 2.4 * 0.025, 1.6, 0); root.add(b.root);
  for (const s of [a, b]) (s.mats[0] as THREE.ShaderMaterial).uniforms.uC.value.set(s === a ? "#62f4ff" : "#8fffd0");
  // an unmarked ruler: a glowing rail with plain ticks (no numbers)
  const ruler = new THREE.Group(); ruler.position.set(0, 0.55, 0.2); root.add(ruler);
  const rail = mesh(rbox(1.5, 0.05, 0.05, 0.02), emissiveGlow("#9fefff", 0.9)); ruler.add(rail);
  for (let i = 0; i <= 20; i++) { const t = mesh(new THREE.BoxGeometry(0.012, i % 5 ? 0.06 : 0.11, 0.012), emissiveGlow("#cff8ff", 0.9)); t.position.set(-0.72 + i * 0.072, 0.06, 0); ruler.add(t); }
  const nose = 0.6;   // a's nose at x = 0.6 (local half length 1.2 * 0.5)
  const inc = mesh(rbox(0.06, 0.12, 0.12, 0.03), emissiveGlow("#ffd34a", 1.6)); inc.position.set(nose + 0.035, 1.6, 0); root.add(inc);
  const incBar = mesh(rbox(0.06, 0.07, 0.07, 0.02), emissiveGlow("#ffd34a", 1.6)); incBar.position.set(nose + 0.035, 0.55, 0.2); root.add(incBar);
  return { root, a, b, inc, incBar, ruler };
};

// ---------------------------------------------------------------- the eye model and the lens core
export type EyeModel = { root: THREE.Group; ball: THREE.Group; core: THREE.Group; layers: THREE.Mesh[]; holo: THREE.Group; holoRings: THREE.Mesh[] };
const buildEye = (): EyeModel => {
  const root = new THREE.Group();
  const stand = mesh(cyl(0.32, 0.42, 0.9, 40), satin("#e9e2d2", 0.45)); stand.position.y = 0.45; root.add(stand);
  const cap = mesh(cyl(0.36, 0.36, 0.06, 40), metal("#d8a64a", 0.25)); cap.position.y = 0.93; root.add(cap);
  const ball = new THREE.Group(); ball.position.set(0, 1.55, 0); root.add(ball);
  const shell = mesh(sphere(0.6, 64, 48), new THREE.MeshPhysicalMaterial({ color: "#d9eef5", roughness: 0.08, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false })); ball.add(shell);
  ball.add(mesh(sphere(0.603, 64, 48), fresnel("#cff4ff", 0.5, 2.6)));
  const back = mesh(new THREE.SphereGeometry(0.59, 64, 48, 0, TAU, Math.PI * 0.55, Math.PI * 0.45), satin("#5a7d8c", 0.6)); back.rotation.x = -Math.PI / 2; ball.add(back);   // the back of the eye, a soft blue-grey
  const iris = mesh(new THREE.RingGeometry(0.12, 0.34, 64), new THREE.MeshPhysicalMaterial({ color: "#3d8a86", roughness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); iris.position.z = 0.5; ball.add(iris);
  const cornea = mesh(new THREE.SphereGeometry(0.38, 48, 24, 0, TAU, 0, Math.PI * 0.32), glassMat(0.18, "#e6fbff")); cornea.rotation.x = Math.PI / 2; cornea.position.z = 0.24; ball.add(cornea);
  // the lens: a clear sphere of onion layers around a golden core (the oldest part)
  const lens = new THREE.Group(); lens.position.z = 0.3; ball.add(lens);
  const layers: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const l = mesh(sphere(0.2 - i * 0.035, 40, 28), new THREE.MeshPhysicalMaterial({ color: ["#e8f8ff", "#d8f2ff", "#fff0c8", "#ffe2a0"][i], roughness: 0.05, transparent: true, opacity: 0.22 + i * 0.06, depthWrite: false, clearcoat: 1 })); lens.add(l); layers.push(l); }
  const core = new THREE.Group(); lens.add(core);
  core.add(mesh(sphere(0.06, 28, 20), emissiveGlow("#ffcf5a", 1.8)), mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: dotTexture(), color: "#ffcf5a", transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
  (core.children[1] as THREE.Mesh).userData.bill = true;
  // the hologram the core becomes: rings of growth layers around a bright centre
  const holo = new THREE.Group(); root.add(holo);
  holo.add(mesh(sphere(0.12, 28, 20), emissiveGlow("#ffd36a", 1.6)));
  const holoRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const h = mesh(new THREE.TorusGeometry(0.2 + i * 0.1, 0.008, 8, 96), emissiveGlow(i === 0 ? "#ffd36a" : "#7fe7ff", 1.1)); holo.add(h); holoRings.push(h); }
  shadowAll(root);
  return { root, ball, core, layers, holo, holoRings };
};

// ---------------------------------------------------------------- the lab: a sealed sample and a display of carbon dots
export type Lab = { root: THREE.Group; vial: THREE.Group; glow: THREE.Mesh; dots: THREE.InstancedMesh; seeds: number[]; screen: THREE.Group };
const buildLab = (r: () => number): Lab => {
  const root = new THREE.Group();
  const floor = mesh(new THREE.PlaneGeometry(30, 30), satin("#cfdfe6", 0.6)); floor.rotation.x = -Math.PI / 2; root.add(floor);
  const wall = mesh(new THREE.PlaneGeometry(30, 12), satin("#a9cbd8", 0.8)); wall.position.set(0, 6, -3); root.add(wall);
  const bench = mesh(rbox(2.6, 0.08, 1.0, 0.03), satin("#f2f4f6", 0.4)); bench.position.set(0, 0.58, 0); root.add(bench);
  const body = mesh(rbox(2.5, 0.54, 0.9, 0.05), satin("#2f6f86", 0.5)); body.position.set(0, 0.27, 0); root.add(body);
  // the vial: a sealed glass tube with a cap; inside, the tiny glowing lens-core sample
  const vial = new THREE.Group(); vial.position.set(-0.55, 0.62, 0.15); root.add(vial);
  const tube = mesh(new THREE.CapsuleGeometry(0.11, 0.36, 8, 32), glassMat(0.2, "#e6fbff")); tube.position.y = 0.3; vial.add(tube);
  vial.add(mesh(new THREE.CapsuleGeometry(0.112, 0.36, 8, 32).translate(0, 0.3, 0), fresnel("#cdf6ff", 0.5, 3)));
  const capM = glossy("#ff8a5a", 0.3), cap = mesh(cyl(0.125, 0.125, 0.12, 32), capM); cap.position.y = 0.62; vial.add(cap);
  const capT = mesh(cyl(0.1, 0.11, 0.04, 32), capM); capT.position.y = 0.7; vial.add(capT);
  const sample = mesh(sphere(0.045, 24, 16), emissiveGlow("#ffcf5a", 1.8)); sample.position.y = 0.2; vial.add(sample);
  const glow = mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: dotTexture(), color: "#ffcf5a", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glow.position.y = 0.2; glow.userData.bill = true; vial.add(glow);
  const holder = mesh(cyl(0.18, 0.2, 0.08, 32), metal("#c8d0d8", 0.3)); holder.position.y = 0.04; vial.add(holder);
  // a small instrument
  const inst = mesh(rbox(0.6, 0.4, 0.45, 0.05), satin("#eef2f4", 0.4)); inst.position.set(0.05, 0.82, -0.15); root.add(inst);
  for (let i = 0; i < 3; i++) { const b = mesh(sphere(0.025, 12, 8), emissiveGlow(["#5fe39a", "#ffd34a", "#62f4ff"][i], 1.3)); b.position.set(-0.12 + i * 0.12, 0.9, 0.08); root.add(b); }
  // the display: a dark screen with a grid of abstract carbon dots (a few pulse gold)
  const screen = new THREE.Group(); screen.position.set(0.75, 1.5, -0.6); root.add(screen);
  const frame = mesh(rbox(1.5, 1.05, 0.08, 0.05), satin("#22313f", 0.4)); screen.add(frame);
  const panel = mesh(new THREE.PlaneGeometry(1.36, 0.92), new THREE.MeshBasicMaterial({ color: "#0b2236" })); panel.position.z = 0.045; screen.add(panel);
  const stand = mesh(cyl(0.04, 0.05, 0.6, 12), metal("#c8d0d8", 0.3)); stand.position.set(0, -0.62, -0.05); screen.add(stand);
  const NX = 9, NY = 6, dots = new THREE.InstancedMesh(sphere(0.035, 14, 10), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), NX * NY), m4 = new THREE.Matrix4(), seeds: number[] = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; m4.makeTranslation(-0.56 + i * 0.14, -0.35 + j * 0.14, 0.07); dots.setMatrixAt(k, m4); dots.setColorAt(k, new THREE.Color("#62d8ff")); seeds.push(r()); }
  screen.add(dots);
  shadowAll(root); floor.castShadow = false;
  return { root, vial, glow, dots, seeds, screen };
};

// ---------------------------------------------------------------- time: the hourglass, the ship panorama, the calendar
export type Hourglass = { root: THREE.Group; top: THREE.Mesh; bottom: THREE.Mesh; stream: THREE.Mesh };
const buildHourglass = (): Hourglass => {
  const root = new THREE.Group(), gold = metal("#e2b04a", 0.22), sand = new THREE.MeshStandardMaterial({ color: "#f0c060", roughness: 0.8, emissive: new THREE.Color("#5a3a08") });
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 40; i++) { const u = i / 40, y = -0.45 + 0.9 * u, w = 0.05 + 0.27 * Math.pow(Math.abs(Math.sin(u * Math.PI)), 0.75) * (1 - 0.2 * Math.abs(u - 0.5)); prof.push(new THREE.Vector2(Math.abs(u - 0.5) < 0.04 ? 0.04 : w, y)); }
  const glass = mesh(new THREE.LatheGeometry(prof, 48), glassMat(0.18, "#eaf8ff")); glass.position.y = 0.6; root.add(glass);
  { const rim = mesh(new THREE.LatheGeometry(prof, 48), fresnel("#cdeeff", 0.35, 3)); rim.position.y = 0.6; root.add(rim); }
  for (const y of [0.1, 1.1]) { const c = mesh(cyl(0.36, 0.36, 0.08, 40), gold); c.position.y = y; root.add(c); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, p = mesh(cyl(0.025, 0.025, 1.0, 10), gold); p.position.set(Math.cos(a) * 0.32, 0.6, Math.sin(a) * 0.32); root.add(p); }
  const tg = new THREE.ConeGeometry(0.22, 0.3, 32); tg.rotateX(Math.PI); tg.translate(0, 0.15, 0); const top = mesh(tg, sand); top.position.y = 0.62; root.add(top);
  const bg = new THREE.ConeGeometry(0.26, 0.22, 32); bg.translate(0, 0.11, 0); const bottom = mesh(bg, sand); bottom.position.y = 0.16; root.add(bottom);
  const stream = mesh(cyl(0.008, 0.008, 1, 8), sand); root.add(stream);
  shadowAll(root);
  return { root, top, bottom, stream };
};
const shipShape = (kind: number) => {
  const s = new THREE.Shape();
  if (kind === 0) { // a tall sailing ship: a curved hull, three masts, square sails
    s.moveTo(-0.9, 0.12); s.quadraticCurveTo(-0.75, -0.18, -0.3, -0.2); s.lineTo(0.5, -0.2); s.quadraticCurveTo(0.85, -0.15, 1.0, 0.18); s.lineTo(0.7, 0.1); s.lineTo(-0.6, 0.1); s.lineTo(-0.75, 0.3); s.lineTo(-0.9, 0.12);
    const sails: THREE.Shape[] = [];
    for (const [x, h] of [[-0.4, 0.95], [0.1, 1.15], [0.55, 0.85]]) for (let k = 0; k < 3; k++) { const y0 = 0.22 + k * h * 0.3, w = 0.34 - k * 0.07, sh = new THREE.Shape(); sh.moveTo(x - w, y0); sh.quadraticCurveTo(x, y0 + 0.04, x + w, y0); sh.lineTo(x + w * 0.92, y0 + h * 0.26); sh.quadraticCurveTo(x, y0 + h * 0.3, x - w * 0.92, y0 + h * 0.26); sh.lineTo(x - w, y0); sails.push(sh); }
    for (const [x, h] of [[-0.4, 1.05], [0.1, 1.3], [0.55, 0.95]]) { const m = new THREE.Shape(); m.moveTo(x - 0.015, 0.1); m.lineTo(x + 0.015, 0.1); m.lineTo(x + 0.01, 0.1 + h); m.lineTo(x - 0.01, 0.1 + h); sails.push(m); }
    return [s, ...sails];
  }
  if (kind === 1) { // a steamship: hull, deckhouse, two funnels
    s.moveTo(-1.0, 0.1); s.lineTo(-0.9, -0.18); s.lineTo(0.8, -0.18); s.lineTo(1.05, 0.12); s.lineTo(-1.0, 0.1);
    const h = new THREE.Shape(); h.moveTo(-0.5, 0.1); h.lineTo(0.5, 0.1); h.lineTo(0.5, 0.3); h.lineTo(-0.5, 0.3);
    const f1 = new THREE.Shape(); f1.moveTo(-0.25, 0.3); f1.lineTo(-0.1, 0.3); f1.lineTo(-0.12, 0.75); f1.lineTo(-0.27, 0.75);
    const f2 = new THREE.Shape(); f2.moveTo(0.12, 0.3); f2.lineTo(0.27, 0.3); f2.lineTo(0.25, 0.75); f2.lineTo(0.1, 0.75);
    return [s, h, f1, f2];
  }
  // a modern ship: a long hull, stacked containers, a bridge at the back
  s.moveTo(-1.3, 0.12); s.lineTo(-1.2, -0.16); s.lineTo(1.1, -0.16); s.lineTo(1.35, 0.14); s.lineTo(-1.3, 0.12);
  const parts = [s];
  for (let i = 0; i < 7; i++) { const b = new THREE.Shape(), x = -0.7 + i * 0.25, h = 0.18 + ((i * 37) % 3) * 0.08; b.moveTo(x, 0.12); b.lineTo(x + 0.22, 0.12); b.lineTo(x + 0.22, 0.12 + h); b.lineTo(x, 0.12 + h); parts.push(b); }
  const br = new THREE.Shape(); br.moveTo(-1.15, 0.12); br.lineTo(-0.85, 0.12); br.lineTo(-0.85, 0.62); br.lineTo(-1.15, 0.62); parts.push(br);
  return parts;
};
export type Pano = { root: THREE.Group; ships: THREE.Group[] };
const buildPano = (): Pano => {
  const root = new THREE.Group();
  const skyT = dataTex(4, 256, (d) => { for (let y = 0; y < 256; y++) { const v = y / 255, sea = v < 0.42, c = sea ? [20 + 40 * v, 70 + 90 * v, 110 + 90 * v] : [255 - 60 * (v - 0.42), 210 - 90 * (v - 0.42), 150 - 40 * (v - 0.42)]; for (let x = 0; x < 4; x++) d.set([c[0], c[1], c[2], 255], (y * 4 + x) * 4); } });
  skyT.wrapS = THREE.ClampToEdgeWrapping; skyT.wrapT = THREE.ClampToEdgeWrapping;
  const wall = mesh(new THREE.CylinderGeometry(9, 9, 7, 96, 1, true, Math.PI * 0.62, Math.PI * 0.76), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, transparent: true, opacity: 0.85, toneMapped: false })); wall.position.y = 2.6; root.add(wall);
  const hz = mesh(new THREE.TorusGeometry(8.9, 0.015, 6, 200, Math.PI * 0.76), emissiveGlow("#ffe7b0", 1)); hz.rotation.set(Math.PI / 2, 0, Math.PI * 0.12 + Math.PI / 2 + Math.PI * 0.0); hz.position.y = 2.6 - 3.5 + 7 * 0.42; root.add(hz);
  const ships: THREE.Group[] = [];
  const sil = new THREE.MeshBasicMaterial({ color: "#1b2a3a", toneMapped: false });
  for (let k = 0; k < 3; k++) { const g = new THREE.Group(); for (const s of shipShape(k)) g.add(mesh(new THREE.ShapeGeometry(s, 12), sil)); g.scale.setScalar(0.9); root.add(g); ships.push(g); }
  return { root, ships };
};
export type Calendar = { root: THREE.Group; page: THREE.Group; pageMat: THREE.MeshStandardMaterial };
const buildCalendar = (): Calendar => {
  const root = new THREE.Group();
  const gridT = dataTex(64, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const top = y > 50, l = !top && (x % 9 < 1 || y % 9 < 1), c = top ? [232, 92, 80] : l ? [190, 196, 206] : [250, 250, 246]; d.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4); } });
  gridT.wrapS = gridT.wrapT = THREE.ClampToEdgeWrapping; gridT.magFilter = THREE.NearestFilter;
  const back = mesh(rbox(0.62, 0.72, 0.08, 0.03), satin("#2a4a5a", 0.5)); root.add(back);
  const sheet = mesh(new THREE.PlaneGeometry(0.56, 0.64), new THREE.MeshStandardMaterial({ map: gridT, roughness: 0.8 })); sheet.position.z = 0.045; root.add(sheet);
  for (let i = 0; i < 3; i++) { const ring = mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 20), metal("#c8d0d8", 0.3)); ring.position.set(-0.18 + i * 0.18, 0.34, 0.05); ring.rotation.y = Math.PI / 2; root.add(ring); }
  const page = new THREE.Group(); page.position.set(0, 0.33, 0.05); root.add(page);
  const pg = new THREE.PlaneGeometry(0.56, 0.64); pg.translate(0, -0.32, 0.002);
  const pageMat = new THREE.MeshStandardMaterial({ map: gridT, roughness: 0.8, side: THREE.DoubleSide });
  page.add(mesh(pg, pageMat));
  shadowAll(root);
  return { root, page, pageMat };
};

// ---------------------------------------------------------------- the DNA hologram
export const DNA_COL = ["#ff6b6b", "#5fe39a", "#ffd34a", "#5ab4ff"];
export type Dna = { root: THREE.Group; helix: THREE.Group; energy: THREE.InstancedMesh; seeds: number[][]; question: THREE.Group; repair: THREE.Mesh };
const buildDna = (r: () => number): Dna => {
  const root = new THREE.Group(), helix = new THREE.Group(); root.add(helix);
  const N = 14, H = 2.0, R = 0.32, back = emissiveGlow("#cfefff", 1.0);
  const beads = new THREE.InstancedMesh(sphere(0.05, 14, 10), back, N * 3 * 2), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
  for (let i = 0; i < N * 3; i++) { const u = i / (N * 3 - 1), a = u * TAU * 1.5, y = u * H; for (const s of [0, Math.PI]) { m4.compose(V(Math.cos(a + s) * R, y, Math.sin(a + s) * R), q, V(1, 1, 1)); beads.setMatrixAt(k++, m4); } }
  helix.add(beads);
  let repair: THREE.Mesh | null = null;
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, a = u * TAU * 1.5, y = u * H;
    for (const half of [0, 1]) { const rg = mesh(cyl(0.022, 0.022, R, 8), emissiveGlow(DNA_COL[(i * 2 + half) % 4], 1.1)); rg.position.set(0, y, 0); rg.rotation.set(0, -a + half * Math.PI, Math.PI / 2); rg.rotation.order = "YZX"; rg.translateY(-R / 2); helix.add(rg); if (i === 6 && half === 1) repair = rg; } }
  // slow "energy" particles around the cell (an illustration of a slow metabolism)
  const energy = new THREE.InstancedMesh(sphere(0.04, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffd36a", transparent: true, opacity: 0.85, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }), 40), seeds: number[][] = [];
  for (let i = 0; i < 40; i++) seeds.push([r(), r(), r(), r()]);
  root.add(energy);
  const cell = mesh(sphere(1.25, 48, 32), fresnel("#7fe7ff", 0.55, 2.4)); cell.position.y = 1.0; root.add(cell);
  // a question-shaped light: an open hook, a short stem and a dot (a shape, no lettering)
  const question = new THREE.Group(); root.add(question);
  const gm = emissiveGlow("#ffd36a", 1.4);
  const hook = mesh(new THREE.TorusGeometry(0.22, 0.045, 12, 48, Math.PI * 1.45), gm); hook.rotation.z = -Math.PI * 0.45; hook.position.y = 0.42; question.add(hook);
  const stem = mesh(cyl(0.045, 0.045, 0.16, 12), gm); stem.position.set(0.0, 0.1, 0); question.add(stem);
  const dotM = mesh(sphere(0.06, 16, 12), gm); dotM.position.y = -0.12; question.add(dotM);
  return { root, helix, energy, seeds, question, repair: repair! };
};

// ---------------------------------------------------------------- the world
export type Props = { sparkles: THREE.Group; rings: THREE.Mesh[]; magnifier: THREE.Group };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; shark: GShark; sub: Sub; ocean: Ocean; cabin: Cabin; clock: Clock; studio: Studio; measure: Measure; eye: EyeModel; lab: Lab; glass: Hourglass; pano: Pano; calendar: Calendar; dna: Dna; timeline: Timeline; props: Props };
export type Timeline = { root: THREE.Group; bar: THREE.Mesh; band: THREE.Mesh; bandEdge: THREE.Mesh[]; marker: THREE.Group };
const buildTimeline = (): Timeline => {
  const root = new THREE.Group();
  const bar = mesh(rbox(3.2, 0.08, 0.08, 0.03), emissiveGlow("#9fefff", 0.8)); root.add(bar);
  for (let i = 0; i <= 16; i++) { const t = mesh(new THREE.BoxGeometry(0.015, i % 4 ? 0.07 : 0.13, 0.015), emissiveGlow("#cff8ff", 0.8)); t.position.set(-1.6 + i * 0.2, 0.07, 0); root.add(t); }
  const band = mesh(rbox(1.0, 0.34, 0.2, 0.08), haloM("#7fe7ff", 0.22)); root.add(band);
  const bandEdge = [-1, 1].map((s) => { const e = mesh(rbox(0.03, 0.42, 0.03, 0.012), emissiveGlow("#7fe7ff", 1.0)); e.position.x = s * 0.5; root.add(e); return e; });
  const marker = new THREE.Group(); root.add(marker);
  marker.add(mesh(cyl(0.018, 0.018, 0.45, 10).translate(0, 0.22, 0), emissiveGlow("#ffd36a", 1.3)));
  marker.add(mesh(sphere(0.08, 20, 14).translate(0, 0.48, 0), emissiveGlow("#ffd36a", 1.6)));
  return { root, bar, band, bandEdge, marker };
};
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#0b2a44"), 200, 400); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff1d8", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 8, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#7fe0ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#9fd8ff", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cfeeff", "#1a2a3a", 0.8); scene.add(fill);
  const r = rand(3232), dot = dotTexture();
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const shark = makeGShark({ seed: 1 }); scene.add(shark.root);
  const sub = buildSub(); scene.add(sub.root);
  const ocean = buildOcean(r, dot); scene.add(ocean.root);
  const cabin = buildCabin(); scene.add(cabin.root);
  const clock = buildClock(); scene.add(clock.root);
  const studio = buildStudio(); scene.add(studio.root);
  const measure = buildMeasure(); scene.add(measure.root);
  const eye = buildEye(); scene.add(eye.root);
  const lab = buildLab(r); scene.add(lab.root);
  const glass = buildHourglass(); scene.add(glass.root);
  const pano = buildPano(); scene.add(pano.root);
  const calendar = buildCalendar(); scene.add(calendar.root);
  const dna = buildDna(r); scene.add(dna.root);
  const timeline = buildTimeline(); scene.add(timeline.root);
  const magnifier = new THREE.Group(); scene.add(magnifier);
  { const mring = mesh(new THREE.TorusGeometry(0.2, 0.025, 16, 64), metal("#e0b04a", 0.2)); mring.position.y = 0.42; magnifier.add(mring);
    const lens = mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.02, transparent: true, opacity: 0.2, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); lens.position.y = 0.42; magnifier.add(lens);
    const handle = mesh(cyl(0.028, 0.034, 0.24, 16), glossy("#0f8f86", 0.3)); handle.position.y = 0.11; magnifier.add(handle); shadowAll(magnifier); }
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 30; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#ffd36b", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); } }
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.RingGeometry(0.94, 1.0, 96), haloM("#ffd36a", 0)); scene.add(m); rings.push(m); }
  return { scene, key, rimA, rimB, fill, fog, mike, shark, sub, ocean, cabin, clock, studio, measure, eye, lab, glass, pano, calendar, dna, timeline, props: { sparkles, rings, magnifier } };
};

export type Name = "mike" | "shark" | "sub" | "ocean" | "floes" | "cabin" | "clock" | "studio" | "measure" | "eye" | "lab" | "glass" | "pano" | "calendar" | "dna" | "timeline" | "magnifier" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, shark: w.shark.root, sub: w.sub.root, ocean: w.ocean.root, floes: w.ocean.floes, cabin: w.cabin.root, clock: w.clock.root, studio: w.studio.root, measure: w.measure.root,
    eye: w.eye.root, lab: w.lab.root, glass: w.glass.root, pano: w.pano.root, calendar: w.calendar.root, dna: w.dna.root, timeline: w.timeline.root, magnifier: P.magnifier, sparkles: P.sparkles, rings: P.rings[0] };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  if (on.has("floes")) w.ocean.root.visible = true;
  if (on.has("ocean") && !on.has("floes")) w.ocean.floes.visible = false;
  for (const m of P.rings) m.visible = on.has("rings");
};
