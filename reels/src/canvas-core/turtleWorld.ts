// THE TURTLE FILM'S WORLD. Characters and props of "Some Turtles Can Breathe Through Their Butts!", built once (memo)
// and posed from the frame alone by the shots in turtle.ts.
//
//   Turtle     the Fitzroy River turtle (Rheodytes leukops) as a cartoon: a low, streamlined, oval carapace in
//              olive-brown with darker mottles and soft scute seams, a cream plastron, an olive-grey head with a
//              pointed snout (nostrils at its tip) and big eyes ringed in pale cream (its "white eyes"), four webbed,
//              clawed paddling feet and a short tail. A rig: head and neck, four limbs that stroke in diagonal
//              pairs, a tail. The same model, in a hologram material, is the lab diagram.
//   Mike       the teal robot (jonathanWorld), and his little transparent observation submarine (the glass pod
//              with a shrouded propeller).
//   River      a sunlit sandy riverbed with rounded pebbles, swaying eelgrass and colourful plants, caustic light
//              on the sand, sunbeams from a rippled surface, drifting motes, rainbowfish; a red-earth riverbank with
//              gum trees above the water; a glass-walled "aquarium" volume for the split-level view; Mike's raft.
//   Lab        a round observation window in an underwater station, hologram arrows, a lung icon, a water-drop
//              icon with oxygen bubbles, an unnumbered clock, the two-pouch cutaway with folded walls and red and
//              blue capillaries, and a macro cross-section: water, a thin folded membrane, blood vessels.
// ALL OF IT IS A STYLISED, FAMILY-FRIENDLY ILLUSTRATION: the oxygen particles and the internal structures are
// educational metaphors, simplified and not to scale. Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { softShadows, contactShadow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { haloCard } from "./glowWorld";
import { buildCapsule } from "./eiffelWorld";
import { buildPlatform, buildClock, type Clock } from "./gpsWorld";

const TAU = Math.PI * 2;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.45), clearcoat: 0.25, clearcoatRoughness: 0.4 });
const metal = (color: THREE.ColorRepresentation, rough = 0.2) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.08 });
const glow = (color: THREE.ColorRepresentation, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: false });
const add = (color: THREE.ColorRepresentation, opacity = 0.3, map?: THREE.Texture) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color), map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const shadowAll = (o: THREE.Object3D, on = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = on; (c as THREE.Mesh).receiveShadow = on; } });
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, srgb = true) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
const noise3 = (seed: number) => {
  const r = rand(seed), P = Array.from({ length: 512 }, () => r());
  const h = (x: number, y: number, z: number) => P[(((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 512];
  const sm = (t: number) => t * t * (3 - 2 * t), l = (a: number, b: number, t: number) => a + (b - a) * t;
  const n = (x: number, y: number, z: number) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), xf), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf), zf); };
  return (x: number, y: number, z: number, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * n(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };
};
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- shared textures
/** soft dashes along u, for arrows and flow tubes: scroll offset.x */
export const DASH = dataTex(128, 8, (d) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 128; x++) { const u = x / 128, v = Math.max(0, Math.sin(u * TAU)) ** 1.5, w = Math.round(255 * (0.2 + 0.8 * v)); d.set([w, w, w, 255], (y * 128 + x) * 4); } }, false);
/** a beam's falloff along v (bright at v = 1, the surface) */
const BEAM = dataTex(8, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 8; x++) { const v = y / 127, u = Math.sin(((x + 0.5) / 8) * Math.PI), w = Math.round(255 * Math.pow(v, 1.8) * u); d.set([w, w, w, 255], (y * 8 + x) * 4); } }, false);
/** a round soft dot */
const DOT = dataTex(64, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const r = Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32, a = Math.round(255 * Math.max(0, 1 - r) ** 1.6); d.set([255, 255, 255, a], (y * 64 + x) * 4); } }, false);
/** tileable caustics: the bright edges between Worley cells (F2 - F1 small), softened */
export const CAUSTIC = (() => { const S = 256, G = 7, r = rand(2020), pts: [number, number][] = [];
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) pts.push([(i + 0.15 + 0.7 * r()) / G, (j + 0.15 + 0.7 * r()) / G]);
  return dataTex(S, S, (d) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = (x + 0.5) / S, v = (y + 0.5) / S; let d1 = 9, d2 = 9;
    for (const [px, py] of pts) for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const dd = Math.hypot(u - px - ox, v - py - oy); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
    const e = d2 - d1, w = Math.round(255 * Math.pow(Math.max(0, 1 - e / 0.035), 2.2)); d.set([w, w, w, 255], (y * S + x) * 4); } }, false); })();
/** the rippled underside of the river's surface */
const RIPPLE = (() => { const fbm = noise3(2021); return dataTex(256, 256, (d) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const a = (x / 256) * TAU, b = (y / 256) * TAU;
  const n = fbm(Math.cos(a) * 1.6 + 5, Math.sin(a) * 1.6 + 5, Math.cos(b) * 1.6 + Math.sin(b) * 1.6 + 5, 4), w = Math.round(255 * sstep(0.38, 0.72, n)); d.set([w, w, w, 255], (y * 256 + x) * 4); } }, false); })();
/** sand: warm golden with darker grains and pale patches */
const SAND = (() => { const fbm = noise3(2022), r = rand(2023), A = new THREE.Color("#e3c48a"), B = new THREE.Color("#c99f62"), P = new THREE.Color("#f2ddb0"), c = new THREE.Color();
  return dataTex(256, 256, (d) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const a = (x / 256) * TAU, b = (y / 256) * TAU, n = fbm(Math.cos(a) * 2 + 3, Math.sin(a) * 2 + 3, Math.cos(b) * 2 + Math.sin(b) * 2.2, 5);
    c.copy(A).lerp(B, sstep(0.45, 0.7, n)).lerp(P, sstep(0.5, 0.25, n) * 0.6).offsetHSL(0, 0, (r() - 0.5) * 0.06);
    d.set([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255], (y * 256 + x) * 4); } }); })();

/** a hologram material: brighter at grazing angles (fresnel), additive */
export const holoMat = (color: THREE.ColorRepresentation, k = 1) => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: k } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, toneMapped: false,
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 uC; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = (0.14 + 0.86 * pow(f, 2.0)) * uK; gl_FragColor = vec4(uC * a * 1.6, a); }",
});

// ---------------------------------------------------------------- THE TURTLE
export type Limb = { pivot: THREE.Group; foot: THREE.Group };
export type Turtle = { root: THREE.Group; body: THREE.Group; neck: THREE.Group; head: THREE.Group; lids: THREE.Mesh[]; limbs: { fl: Limb; fr: Limb; bl: Limb; br: Limb }; tail: THREE.Group; shadow: THREE.Mesh; mats: THREE.Material[] };
const SKIN = "#8f8d5c", SKIN_DARK = "#6f6d44", THROAT = "#d9cf94", PLASTRON = "#eadcae";
/** the carapace: a low oval dome (wider behind the middle), scutes as soft Voronoi cells, olive-brown with mottles */
const carapaceGeo = () => {
  const r = rand(2030), fbm = noise3(2031), dirs: THREE.Vector3[] = [];
  const at = (polarDeg: number, azDeg: number) => { const p = (polarDeg * Math.PI) / 180, a = (azDeg * Math.PI) / 180; return v3(Math.sin(p) * Math.sin(a), Math.cos(p), Math.sin(p) * Math.cos(a)); };
  for (const p of [0, 30, -30, 56, -56]) dirs.push(p >= 0 ? at(p, 0) : at(-p, 180));
  for (const az of [40, 90, 140]) { dirs.push(at(48, az)); dirs.push(at(48, -az)); }
  for (let i = 0; i < 24; i++) dirs.push(at(78, (i / 24) * 360 + 7.5));
  const tints = dirs.map(() => r());
  const geo = new THREE.SphereGeometry(1, 128, 48, 0, TAU, 0, Math.PI / 2 + 0.05);
  const pos = geo.getAttribute("position"), col = new Float32Array(pos.count * 3), v = v3();
  const A = new THREE.Color("#5f4a22"), B = new THREE.Color("#76602e"), Cc = new THREE.Color("#4e3f1c"), SEAM = new THREE.Color("#3e321a"), MOT = new THREE.Color("#3f3a1e"), RIM = new THREE.Color("#a68a4e"), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    let d1 = 9, d2 = 9, k = 0;
    for (let j = 0; j < dirs.length; j++) { const d = v.angleTo(dirs[j]); if (d < d1) { d2 = d1; d1 = d; k = j; } else if (d < d2) d2 = d; }
    const edge = d2 - d1, lift = Math.min(1, edge / 0.25), bump = lift * lift * (3 - 2 * lift);
    const rim = v.y < 0.1 ? (0.1 - v.y) / 0.15 : 0;
    const radial = 1 + 0.018 * bump - 0.012 * (1 - Math.min(1, edge / 0.03)) + 0.04 * Math.min(1, rim);
    pos.setXYZ(i, v.x * radial, v.y * radial, v.z * radial);
    tmp.copy(A).lerp(tints[k] < 0.5 ? B : Cc, Math.abs(tints[k] - 0.5) * 1.4);
    const m = fbm(v.x * 6 + 2, v.y * 6 + 2, v.z * 6 + 2, 4); tmp.lerp(MOT, sstep(0.55, 0.75, m) * 0.6);
    tmp.lerp(RIM, 0.18 * (1 - lift) * 0.6);
    if (edge < 0.03) tmp.lerp(SEAM, 0.6 * (1 - edge / 0.03));
    if (v.y < 0.12) tmp.lerp(RIM, 0.3 * Math.min(1, (0.12 - v.y) / 0.12));
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  return geo;
};
/** a webbed paddle foot: a rounded fan with three to four small pale claws at its rim */
const paddle = (len: number, wid: number, skin: THREE.Material, web: THREE.Material, claw: THREE.Material, claws: number) => {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(-wid * 0.22, 0); s.quadraticCurveTo(-wid * 0.62, len * 0.55, -wid * 0.42, len * 0.98); s.quadraticCurveTo(0, len * 1.12, wid * 0.42, len * 0.98); s.quadraticCurveTo(wid * 0.62, len * 0.55, wid * 0.22, 0); s.lineTo(-wid * 0.22, 0);
  const fan = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 3, curveSegments: 18 }), web); fan.rotation.x = -Math.PI / 2; fan.position.y = -0.02; g.add(fan);
  for (let i = 0; i < claws; i++) { const a = (i / (claws - 1) - 0.5) * 1.1, toe = mesh(new THREE.CapsuleGeometry(0.028, len * 0.6, 6, 12), skin); toe.rotation.set(Math.PI / 2, 0, 0); toe.rotation.order = "YXZ"; toe.rotation.y = -a * 0.8; toe.position.set(Math.sin(a) * wid * 0.25, 0.012, len * 0.45); g.add(toe);
    const c = mesh(new THREE.ConeGeometry(0.02, 0.07, 10), claw); c.position.set(Math.sin(a) * wid * 0.42, 0.0, len * 1.02); c.rotation.set(Math.PI / 2, 0, 0); c.rotation.y = -a * 0.8; g.add(c); }
  return g;
};
export const buildTurtle = (holo?: THREE.Material): Turtle => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = holo ?? satin(SKIN, 0.55), skinDark = holo ?? satin(SKIN_DARK, 0.6), throat = holo ?? satin(THROAT, 0.55), web = holo ?? satin("#a3a06a", 0.55), claw = holo ?? satin("#efe6c8", 0.4);
  const shellMat = holo ?? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.15, sheenColor: new THREE.Color("#d9c78f") });
  const plastronMat = holo ?? satin(PLASTRON, 0.5);
  const shell = mesh(carapaceGeo(), shellMat); shell.scale.set(0.68, 0.4, 0.86); shell.position.y = 0.02; body.add(shell);
  const plastron = mesh(sphere(1, 64, 24), plastronMat); plastron.scale.set(0.62, 0.11, 0.78); plastron.position.y = 0.02; body.add(plastron);
  // the soft body showing between shell and plastron at the limb openings
  const bodyCore = mesh(sphere(1, 48, 24), skinDark); bodyCore.scale.set(0.6, 0.14, 0.76); bodyCore.position.y = 0.03; body.add(bodyCore);
  // neck and head (+z forward)
  const neck = new THREE.Group(); neck.position.set(0, 0.04, 0.7); neck.rotation.order = "YXZ"; body.add(neck);
  const neckGeo = new THREE.CapsuleGeometry(0.12, 0.26, 10, 24); neckGeo.rotateX(Math.PI / 2); const nk = mesh(neckGeo, skin); nk.position.z = 0.12; neck.add(nk);
  const head = new THREE.Group(); head.position.set(0, 0.04, 0.38); head.rotation.order = "YXZ"; head.scale.setScalar(1.25); neck.add(head);
  const skull = mesh(sphere(0.19, 48, 32), skin); skull.scale.set(0.95, 0.8, 1.15); head.add(skull);
  const snout = mesh(sphere(0.12, 40, 24), skin); snout.scale.set(0.8, 0.62, 1.15); snout.position.set(0, -0.025, 0.17); head.add(snout);
  const chin = mesh(sphere(0.15, 40, 24), throat); chin.scale.set(0.85, 0.5, 1.05); chin.position.set(0, -0.07, 0.04); head.add(chin);
  for (const s of [-1, 1]) { const n = mesh(sphere(0.012, 12, 8), holo ?? satin("#2f2a18", 0.5)); n.position.set(0.022 * s, 0.0, 0.305); head.add(n); }
  const mouth = mesh(new THREE.TorusGeometry(0.1, 0.008, 8, 40, Math.PI * 0.62), holo ?? satin("#3d3a22", 0.6)); mouth.rotation.set(Math.PI / 2 - 0.25, 0, Math.PI + Math.PI * 0.19); mouth.position.set(0, -0.06, 0.13); head.add(mouth);
  const lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(0.1 * s, 0.065, 0.1); eye.rotation.y = 0.5 * s; eye.scale.setScalar(1.3); head.add(eye);
    eye.add(mesh(sphere(0.064, 32, 24), holo ?? glossy("#f6f1de", 0.15)));
    const ring = mesh(new THREE.TorusGeometry(0.066, 0.012, 10, 40), holo ?? satin("#efe8cf", 0.4)); ring.position.z = 0.012; eye.add(ring);   // the pale ring: "leukops", white-eyed
    const iris = mesh(sphere(0.04, 32, 20), holo ?? glossy("#c9d6cf", 0.1)); iris.scale.set(1, 1, 0.5); iris.position.z = 0.05; eye.add(iris);
    const pupil = mesh(sphere(0.027, 24, 16), holo ?? glossy("#0f1410", 0.08)); pupil.scale.set(1, 1, 0.5); pupil.position.z = 0.064; eye.add(pupil);
    if (!holo) { const hl = mesh(sphere(0.009, 12, 8), glow("#ffffff", 1.3)); hl.position.set(0.014, 0.016, 0.077); eye.add(hl); }
    const lid = mesh(new THREE.SphereGeometry(0.07, 32, 16, 0, TAU, 0, Math.PI * 0.5), skin); lid.rotation.x = -1.2; eye.add(lid); lids.push(lid);
  }
  // limbs: front paddles longer, rear broader; each pivots at its shoulder or hip
  const mk = (x: number, z: number, side: number, front: boolean): Limb => {
    const pivot = new THREE.Group(); pivot.position.set(x, 0.0, z); pivot.rotation.order = "YZX"; body.add(pivot);
    const arm = mesh(new THREE.CapsuleGeometry(0.075, front ? 0.18 : 0.14, 8, 16), skin); arm.rotation.z = Math.PI / 2; arm.position.x = side * (front ? 0.13 : 0.11); pivot.add(arm);
    const foot = new THREE.Group(); foot.position.set(side * (front ? 0.26 : 0.22), -0.01, 0); pivot.add(foot);
    const pd = paddle(front ? 0.3 : 0.26, front ? 0.24 : 0.28, skin, web, claw, front ? 4 : 4); pd.rotation.y = side * (front ? 1.2 : 1.9); foot.add(pd);
    return { pivot, foot };
  };
  const limbs = { fl: mk(-0.5, 0.42, -1, true), fr: mk(0.5, 0.42, 1, true), bl: mk(-0.44, -0.5, -1, false), br: mk(0.44, -0.5, 1, false) };
  const tail = new THREE.Group(); tail.position.set(0, 0.02, -0.74); body.add(tail);
  const tl = mesh(new THREE.ConeGeometry(0.06, 0.24, 16), skin); tl.rotation.x = -Math.PI / 2; tl.position.z = -0.1; tail.add(tl);
  const shadow = contactShadow(2.2, 0.6, { opacity: 0.45, color: "#5a4a2a", aspect: 0.8 }); shadow.position.y = -0.2; root.add(shadow); shadow.visible = !holo;
  if (!holo) shadowAll(root); else root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).castShadow = false; o.renderOrder = 6; } });
  if (!holo) shadow.castShadow = false;
  return { root, body, neck, head, lids, limbs, tail, shadow, mats: [skin, shellMat] };
};
export type SwimOpts = { stroke?: number; rate?: number; headYaw?: number; headPitch?: number; neck?: number; blink?: number; tuck?: number };
/** a frame's swimming pose: diagonal pairs stroke together (front-left with back-right), the body rolls a little */
export const swim = (t: Turtle, f: number, o: SwimOpts = {}) => {
  const a = o.stroke ?? 1, ph = f * (o.rate ?? 0.12), s = Math.sin(ph), c = Math.cos(ph), tuck = o.tuck ?? 0;
  const front = (L: Limb, side: number, w: number) => { L.pivot.rotation.set(0, side * (0.25 + 0.55 * w * a) - side * tuck * 0.6, side * (-0.15 + 0.2 * Math.max(0, -w) * a)); L.foot.rotation.set(0, 0, side * 0.35 * w * a); };
  const back = (L: Limb, side: number, w: number) => { L.pivot.rotation.set(0, side * (-0.35 + 0.45 * w * a) + side * tuck * 0.4, side * (-0.1 + 0.15 * w * a)); L.foot.rotation.set(0, 0, side * 0.3 * w * a); };
  front(t.limbs.fl, -1, s); front(t.limbs.fr, 1, -s); back(t.limbs.bl, -1, -s); back(t.limbs.br, 1, s);
  t.body.rotation.set(0.03 * c * a, 0, 0.04 * s * a); t.body.position.y = 0.02 * c * a;
  t.neck.rotation.set(-(o.headPitch ?? 0), (o.headYaw ?? 0) * 0.5, 0); t.neck.position.z = 0.7 + 0.08 * (o.neck ?? 0) - 0.12 * tuck;
  t.head.rotation.set(-(o.headPitch ?? 0) * 0.6 + 0.04 * c * a, (o.headYaw ?? 0) * 0.5, 0);
  t.tail.rotation.set(0, 0.25 * s * a, 0);
  const b = o.blink ?? 0; t.lids.forEach((l) => (l.rotation.x = -1.2 + 1.05 * b));
};

// ---------------------------------------------------------------- MIKE'S LITTLE GLASS SUBMARINE
export type MiniSub = { root: THREE.Group; prop: THREE.Group };
const buildMiniSub = (): MiniSub => {
  const root = buildCapsule();
  const shroud = mesh(new THREE.TorusGeometry(0.2, 0.035, 12, 48), glossy("#17b8ab", 0.25)); shroud.position.set(0, 0.0, -0.74); root.add(shroud);
  const shaft = mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.22, 16), metal("#c9d1e3")); shaft.rotation.x = Math.PI / 2; shaft.position.set(0, 0.0, -0.62); root.add(shaft);
  const prop = new THREE.Group(); prop.position.set(0, 0.0, -0.74); root.add(prop);
  prop.add(mesh(sphere(0.05, 20, 14), metal("#c9d1e3")));
  for (let i = 0; i < 3; i++) { const b = mesh(new RoundedBoxGeometry(0.07, 0.17, 0.02, 2, 0.008), glossy("#ff8a5c", 0.3)); b.position.set(0, 0.09, 0); const p = new THREE.Group(); p.rotation.z = (i * TAU) / 3; b.rotation.y = 0.5; p.add(b); prop.add(p); }
  const lamp = haloCard("#fff2c8", 0.9, 0.35); lamp.position.set(0, 0.05, 0.66); root.add(lamp);
  shadowAll(root, true); root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && m.transparent) (o as THREE.Mesh).castShadow = false; });
  return { root, prop };
};

// ---------------------------------------------------------------- THE OBSERVATION WINDOW
export type Station = { root: THREE.Group; glass: THREE.Mesh; lamp: THREE.PointLight };
export const WIN = 0.85;
const buildStation = (): Station => {
  const root = new THREE.Group(), R = WIN, P = 2.0, hull = glossy("#f1ede2", 0.35), teal = glossy("#17b8ab", 0.25);
  // a round station module seen end-on: a thick bevelled front plate with the window, a short drum behind it
  const s = new THREE.Shape(); s.absarc(0, 0, P, 0, TAU, false);
  const hole = new THREE.Path(); hole.absarc(0, 0, R, 0, TAU, true); s.holes.push(hole);
  const plate = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 6, curveSegments: 96 }), hull); plate.position.z = -0.3; root.add(plate);
  const drum = mesh(new THREE.CylinderGeometry(P + 0.05, P + 0.05, 2.6, 96, 1, true), hull); drum.rotation.x = Math.PI / 2; drum.position.z = -1.65; root.add(drum);
  for (const z of [-0.75, -2.4]) { const band = mesh(new THREE.TorusGeometry(P + 0.07, 0.08, 16, 120), teal); band.position.z = z; root.add(band); }
  const stripe = mesh(new THREE.TorusGeometry(P - 0.35, 0.05, 12, 120), glossy("#ffc81e", 0.3)); stripe.position.z = 0.04; root.add(stripe);
  const rim = mesh(new THREE.TorusGeometry(R + 0.02, 0.13, 24, 96), metal("#e0b25a", 0.25)); rim.position.z = 0.04; root.add(rim);
  const rim2 = mesh(new THREE.TorusGeometry(R + 0.22, 0.05, 16, 96), teal); rim2.position.z = 0.05; root.add(rim2);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, rv = mesh(sphere(0.045, 16, 12), metal("#f0c870", 0.2)); rv.position.set(Math.cos(a) * (R + 0.13), Math.sin(a) * (R + 0.13), 0.15); root.add(rv); }
  for (const a of [0.6, 2.2, 3.9]) { const lamp = mesh(sphere(0.07, 16, 12), glow("#fff2c8", 2)); lamp.position.set(Math.cos(a) * (P - 0.25), Math.sin(a) * (P - 0.25), 0.05); root.add(lamp); const lh = haloCard("#fff2c8", 0.5, 0.4); lh.position.copy(lamp.position); root.add(lh); }
  // stubby legs to the riverbed
  for (const sx of [-1, 1]) { const leg = mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 20), teal); leg.position.set(sx * 1.3, -P - 0.2, -1.4); leg.rotation.z = -sx * 0.25; root.add(leg); }
  const glass = mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshPhysicalMaterial({ color: "#d8fbff", roughness: 0.03, transparent: true, opacity: 0.12, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false })); glass.position.z = -0.05; glass.renderOrder = 7; root.add(glass);
  const glint = mesh(new THREE.RingGeometry(R * 0.66, R * 0.74, 48, 1, 0.5, 0.9), add("#ffffff", 0.2)); glint.position.z = -0.04; glint.renderOrder = 8; root.add(glint);
  // the warm room inside
  const room = mesh(new THREE.SphereGeometry(1.9, 48, 24, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#ffcf9a", roughness: 0.8, side: THREE.BackSide })); room.rotation.x = -Math.PI / 2; room.position.z = -0.3; root.add(room);
  const lamp = new THREE.PointLight("#ffd9a8", 5, 4, 1.5); lamp.position.set(0.3, 0.5, -0.7); root.add(lamp);
  shadowAll(root, false); plate.receiveShadow = true;
  return { root, glass, lamp };
};

// ---------------------------------------------------------------- THE RIVER
export const SURF = 4.2;                      // the water's surface height in river shots
export const bedH = (x: number, z: number) => 0.18 * Math.sin(x * 0.35 + 1) * Math.sin(z * 0.27) + 0.1 * Math.sin(x * 0.9 + z * 0.6);
export type River = { root: THREE.Group; floor: THREE.Mesh; caustic: THREE.Mesh; causticTex: THREE.Texture[]; pebbles: THREE.InstancedMesh; grass: THREE.InstancedMesh; grassU: { value: number }; bushes: THREE.Group; rays: THREE.Group; surface: THREE.Mesh; rippleTex: THREE.Texture; motes: THREE.Points };
export const NGRASS = 420;
const buildRiver = (): River => {
  const root = new THREE.Group(), r = rand(2040);
  const g = new THREE.PlaneGeometry(70, 70, 140, 140); g.rotateX(-Math.PI / 2);
  { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, bedH(p.getX(i), p.getZ(i))); g.computeVertexNormals(); }
  const st = SAND.clone(); st.repeat.set(10, 10);
  const floor = mesh(g, new THREE.MeshStandardMaterial({ map: st, roughness: 0.92 })); floor.receiveShadow = true; root.add(floor);
  // caustics: two scrolling layers on a sheet that follows the sand
  const cg = g.clone(); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.03); }
  const ct = [CAUSTIC.clone(), CAUSTIC.clone()]; ct[0].repeat.set(12, 12); ct[1].repeat.set(9, 9);
  const cm = add("#fff6d0", 0.32, ct[0]); cm.fog = true; const caustic = mesh(cg, cm); caustic.renderOrder = 2; root.add(caustic);
  const cm2 = add("#d8fff4", 0.22, ct[1]); cm2.fog = true; const caustic2 = mesh(cg, cm2); caustic2.renderOrder = 2; caustic.add(caustic2);
  // pebbles: rounded, river-worn, in warm greys, ochres and rust
  const N = 900, pebbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), satin("#ffffff", 0.55), N), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const PAL = ["#b9a68a", "#8f8778", "#c98e5a", "#a65a3a", "#d9c7a0", "#6f6a62", "#e0b07a", "#9a7a5a"];
  for (let i = 0; i < N; i++) { const rr = 1.2 + 14 * Math.sqrt(r()), a = r() * TAU, x = Math.cos(a) * rr + (r() - 0.5) * 2, z = Math.sin(a) * rr * 0.9 - 2; const s = (0.05 + 0.2 * r() ** 2.2) * (1 + 0.5 * sstep(4, 14, rr));
    e.set(r() * 0.4, r() * TAU, r() * 0.4); q.setFromEuler(e); mx.compose(v3(x, bedH(x, z) + s * 0.25, z), q, v3(s * (1 + 0.4 * r()), s * (0.45 + 0.25 * r()), s * (0.9 + 0.4 * r()))); pebbles.setMatrixAt(i, mx);
    pebbles.setColorAt(i, c.set(PAL[Math.floor(r() * PAL.length)]).offsetHSL(0, 0, (r() - 0.5) * 0.08)); }
  pebbles.castShadow = pebbles.receiveShadow = true; root.add(pebbles);
  // eelgrass: tapered ribbons that sway, bent in the vertex shader from a frame uniform (seeded phase per blade)
  const bg = new THREE.PlaneGeometry(0.07, 1, 1, 14); bg.translate(0, 0.5, 0);
  { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - 0.7 * y)); } }
  const grassU = { value: 0 }, gm = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, side: THREE.DoubleSide });
  gm.onBeforeCompile = (sh) => { sh.uniforms.uT = grassU;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT; attribute float aPh;").replace("#include <begin_vertex>",
      "#include <begin_vertex>\nfloat yy = position.y; transformed.x += (sin(uT * 0.06 + aPh * 6.2831 + yy * 2.2) * 0.22 + 0.12) * yy * yy; transformed.z += cos(uT * 0.045 + aPh * 4.0 + yy * 1.7) * 0.1 * yy * yy;"); };
  const grass = new THREE.InstancedMesh(bg, gm, NGRASS), ph = new Float32Array(NGRASS), GC = [new THREE.Color("#3f9a3a"), new THREE.Color("#6cc24a"), new THREE.Color("#2f7f4a"), new THREE.Color("#8fd05a")];
  for (let i = 0; i < NGRASS; i++) { const clump = Math.floor(i / 12), cr = rand(3000 + clump), ca = cr() * TAU, cd = 2.5 + 12 * Math.sqrt(cr()), cx = Math.cos(ca) * cd, cz = Math.sin(ca) * cd * 0.8 - 3;
    const x = cx + (r() - 0.5) * 0.7, z = cz + (r() - 0.5) * 0.7, h = 0.9 + 1.6 * r(); e.set(0, r() * TAU, (r() - 0.5) * 0.2); q.setFromEuler(e); mx.compose(v3(x, bedH(x, z) - 0.02, z), q, v3(1 + r(), h, 1)); grass.setMatrixAt(i, mx);
    grass.setColorAt(i, c.copy(GC[Math.floor(r() * 4)])); ph[i] = r(); }
  bg.setAttribute("aPh", new THREE.InstancedBufferAttribute(ph, 1)); grass.castShadow = true; grass.frustumCulled = false; root.add(grass);
  // colourful rounded water plants (red, purple, lime) for the finale's garden
  const bushes = new THREE.Group(); root.add(bushes);
  { const cols = ["#ff5a6a", "#b45aff", "#9be04a", "#ff9a3a", "#ff6fb0", "#4ad8a8"];
    for (let k = 0; k < 16; k++) { const br = rand(3100 + k), bx = (br() - 0.5) * 16, bz = -10 + br() * 9, b = new THREE.Group(), col = cols[k % cols.length], m = satin(col, 0.45);
      b.position.set(bx, bedH(bx, bz), bz); bushes.add(b);
      for (let j = 0; j < 7; j++) { const h = 0.35 + 0.9 * br(), stem = mesh(new THREE.CylinderGeometry(0.02, 0.03, h, 8), satin("#3f8a3a", 0.6)); const ax = (br() - 0.5) * 0.7, az = (br() - 0.5) * 0.7; stem.position.set(ax * 0.5, h / 2, az * 0.5); stem.rotation.set(az * 0.5, 0, -ax * 0.5); b.add(stem);
        const top = mesh(sphere(0.12 + 0.12 * br(), 20, 14), m); top.position.set(ax * 0.5 + Math.sin(-ax * 0.5) * -h * 0.5, h, az * 0.5 + Math.sin(az * 0.5) * h * 0.5); top.scale.set(1, 0.8, 1); b.add(top); }
      shadowAll(b, true); } }
  // sunbeams from the surface
  const rays = new THREE.Group(); root.add(rays);
  for (let i = 0; i < 11; i++) { const m = mesh(new THREE.PlaneGeometry(0.8 + r() * 1.6, 12), add("#fff4c8", 0.06 + r() * 0.06, BEAM)); m.position.set((r() - 0.5) * 16, SURF - 6, (r() - 0.5) * 8 - 3); m.rotation.set(0, (r() - 0.5) * 0.6, 0.28 + (r() - 0.5) * 0.12); m.userData.base = m.position.x; rays.add(m); }
  // the surface seen from below
  const rt = RIPPLE.clone(); rt.repeat.set(5, 5);
  const surface = mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color("#c8fff6"), map: rt, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }));
  surface.rotation.x = Math.PI / 2; surface.position.y = SURF; root.add(surface);
  // drifting motes
  const NM = 900, mp = new Float32Array(NM * 3); for (let i = 0; i < NM; i++) mp.set([(r() - 0.5) * 20, r() * SURF, (r() - 0.5) * 16 - 2], i * 3);
  const mgeo = new THREE.BufferGeometry(); mgeo.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mgeo, new THREE.PointsMaterial({ size: 0.04, map: DOT, color: "#f4fff0", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); motes.frustumCulled = false; root.add(motes);
  return { root, floor, caustic, causticTex: ct, pebbles, grass, grassU, bushes, rays, surface, rippleTex: rt, motes };
};

/** rainbowfish: a deep, flattened body graded blue to gold to red, a forked tail on a pivot */
export type Fish = { root: THREE.Group; tail: THREE.Group };
const buildFish = (seed: number): Fish => {
  const r = rand(seed), root = new THREE.Group();
  const g = sphere(1, 32, 20), p = g.attributes.position, col = new Float32Array(p.count * 3), A = new THREE.Color(["#3a7aff", "#2ad0ff", "#7a5aff"][seed % 3]), B = new THREE.Color("#ffd23f"), Cr = new THREE.Color(["#ff5a4a", "#ff8a3a", "#ff4f9a"][seed % 3]), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); t.copy(A).lerp(B, sstep(0.2, -0.6, z) * 0.7).lerp(Cr, sstep(-0.3, -0.9, y) * 0.6); col.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const body = mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.6 })); body.scale.set(0.05, 0.11, 0.2); root.add(body);
  for (const s of [-1, 1]) { const ey = mesh(sphere(0.022, 12, 8), glossy("#ffffff", 0.1)); ey.position.set(0.035 * s, 0.025, 0.12); root.add(ey); const pu = mesh(sphere(0.012, 10, 8), glossy("#101010", 0.1)); pu.position.set(0.045 * s, 0.027, 0.13); root.add(pu); }
  const tail = new THREE.Group(); tail.position.z = -0.18; root.add(tail);
  const ts = new THREE.Shape(); ts.moveTo(0, 0); ts.lineTo(-0.11, -0.15); ts.quadraticCurveTo(-0.05, 0, -0.11, 0.15); ts.lineTo(0, 0);
  const tm = mesh(new THREE.ShapeGeometry(ts), new THREE.MeshPhysicalMaterial({ color: Cr, roughness: 0.4, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })); tm.rotation.y = Math.PI / 2; tail.add(tm);
  const fin = mesh(new THREE.ShapeGeometry(ts), new THREE.MeshPhysicalMaterial({ color: B, roughness: 0.4, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })); fin.rotation.set(0, Math.PI / 2, -Math.PI / 2); fin.scale.setScalar(0.6); fin.position.set(0, 0.09, 0.0); root.add(fin);
  root.scale.setScalar(0.9 + 0.5 * r());
  return { root, tail };
};

// ---------------------------------------------------------------- ABOVE THE WATER (the split-level view)
export type Bank = { root: THREE.Group; water: THREE.Mesh; top: THREE.Mesh; topBase: Float32Array; raft: THREE.Group };
const buildBank = (): Bank => {
  const root = new THREE.Group(), r = rand(2060), fbm = noise3(2061);
  // the far bank: red earth rising out of the water, a grassy top, gum trees
  const g = new THREE.PlaneGeometry(40, 10, 160, 40); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), EARTH = new THREE.Color("#b5563a"), DARK = new THREE.Color("#7f3a2a"), GR = new THREE.Color("#8fb04a"), GD = new THREE.Color("#5f8a3a");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n = fbm(x * 0.3 + 4, 2, z * 0.3 + 4), h = 1.6 * sstep(3.5, -1.5, z) * (0.8 + 0.4 * n) - 0.6; p.setY(i, h);
    c.copy(EARTH).lerp(DARK, sstep(0.4, 0.7, fbm(x * 1.4, 5, z * 1.4))).lerp(GR, sstep(0.6, 1.0, h)).lerp(GD, sstep(0.9, 1.1, h) * 0.5 * n); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const land = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); land.position.set(0, 0, -9); land.receiveShadow = true; root.add(land);
  for (let k = 0; k < 9; k++) { const tr = new THREE.Group(), x = -14 + k * 3.4 + (r() - 0.5) * 1.5, z = -12 + (r() - 0.5) * 2.5, h = 2.2 + 1.6 * r(); tr.position.set(x, 0.8, z); root.add(tr);
    const trunk = mesh(new THREE.CylinderGeometry(0.08, 0.16, h, 10), satin("#efe6da", 0.6)); trunk.position.y = h / 2; trunk.rotation.z = (r() - 0.5) * 0.25; tr.add(trunk);
    for (let j = 0; j < 6; j++) { const cl = mesh(new THREE.IcosahedronGeometry(0.55 + 0.4 * r(), 2), satin(["#6f9a4a", "#8fae5a", "#5a8a4a"][j % 3], 0.7)); cl.position.set((r() - 0.5) * 1.4, h + (r() - 0.3) * 0.8, (r() - 0.5) * 0.9); cl.scale.set(1.2, 0.75, 1); tr.add(cl); } }
  // the river's surface from above: a rippling, glossy sheet (deformed per frame)
  const tg = new THREE.PlaneGeometry(40, 17.5, 120, 60); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -6.25);
  const top = mesh(tg, new THREE.MeshPhysicalMaterial({ color: "#2fa8b8", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })); top.renderOrder = 8; root.add(top);
  // the underwater volume: its glass-clear front face tints everything below the waterline
  const water = mesh(new THREE.BoxGeometry(40, 8, 17.5), new THREE.MeshBasicMaterial({ color: "#1a9ab8", transparent: true, opacity: 0.28, depthWrite: false, side: THREE.FrontSide })); water.position.set(0, -4, -6.25); water.renderOrder = 7; root.add(water);
  // Mike's floating research raft: a yellow deck on an orange float ring, a little mast with a lamp
  const raft = new THREE.Group(); root.add(raft);
  const deck = mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 48), glossy("#ffc81e", 0.3)); deck.position.y = 0.05; raft.add(deck);
  const ring = mesh(new THREE.TorusGeometry(0.78, 0.12, 16, 64), glossy("#ff8a5c", 0.3)); ring.rotation.x = Math.PI / 2; raft.add(ring);
  const mast = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 10), metal("#c9d1e3")); mast.position.set(-0.5, 0.5, -0.3); raft.add(mast);
  const lampB = mesh(sphere(0.06, 16, 12), glow("#ffe680", 2)); lampB.position.set(-0.5, 0.97, -0.3); raft.add(lampB);
  shadowAll(raft, true);
  return { root, water, top, topBase: Float32Array.from(tg.attributes.position.array), raft };
};
export const waveBank = (b: Bank, f: number) => { const p = b.top.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = b.topBase[i * 3], z = b.topBase[i * 3 + 2]; p.setY(i, 0.04 * Math.sin(x * 1.3 + f / 9) + 0.03 * Math.sin(z * 1.7 - f / 11 + x * 0.4)); } p.needsUpdate = true; b.top.geometry.computeVertexNormals(); };

// ---------------------------------------------------------------- LAB PIECES
/** a flowing arrow along a curve: a dashed glowing tube (scroll tex.offset.x) and a cone at its end */
export type Arrow = { root: THREE.Group; tex: THREE.Texture; mat: THREE.MeshBasicMaterial; head: THREE.Mesh };
const buildArrow = (pts: THREE.Vector3[], color: string, r = 0.035): Arrow => {
  const root = new THREE.Group(), curve = new THREE.CatmullRomCurve3(pts), tex = DASH.clone(); tex.repeat.set(4, 1);
  const mat = add(color, 0.9, tex); const tube = mesh(new THREE.TubeGeometry(curve, 64, r, 12), mat); tube.renderOrder = 9; root.add(tube);
  const head = mesh(new THREE.ConeGeometry(r * 2.6, r * 6, 20), glow(color, 1.6)); const end = curve.getPoint(1), dir = curve.getTangent(1); head.position.copy(end); head.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); root.add(head);
  return { root, tex, mat, head };
};
/** the lung icon: two rounded lobes, a windpipe and its two branches, in a pink hologram */
const buildLungs = () => { const root = new THREE.Group(), m = holoMat("#ff8ab0", 2.2), m2 = holoMat("#ffd0e0", 2.4);
  for (const s of [-1, 1]) { const lobe = mesh(sphere(0.3, 40, 28), m); lobe.scale.set(0.62, 1.0, 0.7); lobe.position.set(0.24 * s, -0.12, 0); lobe.rotation.z = 0.12 * s; root.add(lobe);
    const br = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 12), m2); br.position.set(0.09 * s, 0.1, 0); br.rotation.z = 0.9 * s; root.add(br); }
  const pipe = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 12), m2); pipe.position.y = 0.33; root.add(pipe);
  root.add(haloCard("#ff8ab0", 1.4, 0.12)); return root; };
/** a water drop with oxygen bubbles orbiting it, in a blue hologram */
export type DropIcon = { root: THREE.Group; bubbles: THREE.Mesh[] };
const buildDropIcon = (): DropIcon => { const root = new THREE.Group(), pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 32; i++) { const t = i / 32, a = t * Math.PI; pts.push(new THREE.Vector2(Math.sin(a) * 0.22 * Math.pow(Math.sin(a / 2 + 0.0001), 0.0) * (1 - 0.0 * t) * (t < 0.5 ? Math.sin(t * Math.PI) ** 0.8 : 1) * (t > 0.5 ? 1 : 1), 0.42 * Math.cos(a) * (t < 0.5 ? 0.9 : 0.55))); }
  const drop = mesh(new THREE.LatheGeometry(pts, 40), holoMat("#5fc8ff", 2.2)); root.add(drop);
  const bubbles: THREE.Mesh[] = []; for (let i = 0; i < 5; i++) { const b = mesh(sphere(0.05 + 0.02 * (i % 2), 16, 12), glow("#9ff8ff", 1.8)); root.add(b); bubbles.push(b); }
  root.add(haloCard("#5fc8ff", 1.3, 0.12)); return { root, bubbles }; };
/** the two-pouch cutaway: a central passage that branches into two rounded pouches with folded walls, red and blue capillaries */
export type Pouches = { root: THREE.Group; pouches: THREE.Group[]; passage: THREE.Mesh; o2: THREE.InstancedMesh; inflow: THREE.Vector3[][] };
export const NO2 = 160;
const buildPouches = (): Pouches => {
  const root = new THREE.Group(), r = rand(2080);
  const flesh = new THREE.MeshPhysicalMaterial({ color: "#ff9aa8", roughness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: new THREE.Color("#ffd6dc"), transparent: true, opacity: 0.82 });
  const inner = new THREE.MeshPhysicalMaterial({ color: "#ff7a90", roughness: 0.4, clearcoat: 0.6, side: THREE.BackSide });
  // the passage: from the opening at the bottom up to a fork
  const pc = new THREE.CatmullRomCurve3([v3(0, -1.3, 0), v3(0, -0.8, 0.05), v3(0, -0.3, 0), v3(0, 0.05, 0)]);
  const passage = mesh(new THREE.TubeGeometry(pc, 48, 0.16, 24), flesh); root.add(passage);
  const lip = mesh(new THREE.TorusGeometry(0.17, 0.05, 14, 40), flesh); lip.rotation.x = Math.PI / 2; lip.position.y = -1.3; root.add(lip);
  const pouches: THREE.Group[] = [], inflow: THREE.Vector3[][] = [];
  for (const s of [-1, 1]) {
    const branch = new THREE.CatmullRomCurve3([v3(0, 0.0, 0), v3(0.18 * s, 0.22, 0), v3(0.45 * s, 0.42, 0)]); root.add(mesh(new THREE.TubeGeometry(branch, 24, 0.11, 18), flesh));
    const pg = new THREE.Group(); pg.position.set(0.78 * s, 0.68, 0); root.add(pg); pouches.push(pg);
    // the pouch wall: a sphere with fine folds (many small rounded ridges)
    const geo = new THREE.SphereGeometry(0.5, 96, 64), pos = geo.attributes.position, q = v3();
    for (let i = 0; i < pos.count; i++) { q.fromBufferAttribute(pos, i); const n = q.clone().normalize(), th = Math.atan2(n.z, n.x), ph = Math.acos(n.y), fold = 0.035 * Math.sin(th * 14) * Math.sin(ph * 12) + 0.02 * Math.sin(th * 31 + ph * 7); q.multiplyScalar(1 + fold); pos.setXYZ(i, q.x, q.y, q.z); }
    geo.computeVertexNormals(); const wall = mesh(geo, flesh); wall.scale.set(1, 1.15, 0.9); pg.add(wall); const lining = mesh(sphere(0.46, 48, 32), inner); lining.scale.copy(wall.scale); pg.add(lining);
    // capillaries: red and blue threads wandering over the wall
    for (let k = 0; k < 14; k++) { const red = k % 2 === 0, pts: THREE.Vector3[] = []; let th = r() * TAU, ph = 0.4 + r() * 2.3;
      for (let j = 0; j < 9; j++) { th += (r() - 0.5) * 0.9; ph = Math.min(2.9, Math.max(0.25, ph + (r() - 0.5) * 0.7)); pts.push(v3(Math.sin(ph) * Math.cos(th) * 0.53, Math.cos(ph) * 0.6, Math.sin(ph) * Math.sin(th) * 0.48)); }
      const cap = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.011, 8), new THREE.MeshPhysicalMaterial({ color: red ? "#e8283c" : "#3a5aff", emissive: red ? "#8a0a1a" : "#0a1a8a", emissiveIntensity: 0.6, roughness: 0.3, clearcoat: 0.8 })); pg.add(cap); }
    inflow.push([v3(0, -1.4, 0.0), v3(0, -0.4, 0.0), v3(0.0, 0.0, 0), v3(0.25 * s, 0.3, 0), v3(0.78 * s, 0.68, 0)]);
  }
  const o2 = new THREE.InstancedMesh(sphere(1, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7ff8ff").multiplyScalar(1.7), toneMapped: false, fog: false }), NO2); o2.frustumCulled = false; o2.renderOrder = 9; root.add(o2);
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = false; });
  return { root, pouches, passage, o2, inflow };
};
/** the macro view: water above, a thin folded membrane, blood vessels below with red cells, oxygen crossing */
export type Membrane = { root: THREE.Group; sheet: THREE.Mesh; o2: THREE.InstancedMesh; water: THREE.InstancedMesh; cells: THREE.InstancedMesh; vessels: THREE.Mesh[] };
export const MEM = { x0: -5, x1: 5, NO: 120, NW: 140, NC: 90, vy: [-0.75, -1.35] };
export const memY = (x: number) => 0.12 * Math.sin(x * 2.4) + 0.05 * Math.sin(x * 5.3 + 1);
const buildMembrane = (): Membrane => {
  const root = new THREE.Group();
  const g = new THREE.PlaneGeometry(MEM.x1 - MEM.x0, 3, 240, 12); g.rotateX(-Math.PI / 2);
  { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, memY(p.getX(i)) + 0.03 * Math.sin(p.getZ(i) * 3)); g.computeVertexNormals(); }
  const sheet = mesh(g, new THREE.MeshPhysicalMaterial({ color: "#ffb8c4", roughness: 0.35, clearcoat: 0.8, sheen: 0.8, sheenColor: new THREE.Color("#fff0f4"), transparent: true, opacity: 0.78, side: THREE.DoubleSide })); sheet.renderOrder = 3; root.add(sheet);
  const vessels: THREE.Mesh[] = [];
  MEM.vy.forEach((y, i) => { const curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => v3(MEM.x0 - 0.5 + (k * (MEM.x1 - MEM.x0 + 1)) / 8, y + 0.06 * Math.sin(k * 1.3 + i), -0.2 + 0.4 * i)));
    const ves = mesh(new THREE.TubeGeometry(curve, 120, i === 0 ? 0.26 : 0.22, 24), new THREE.MeshPhysicalMaterial({ color: i === 0 ? "#ff5a6a" : "#8a6aff", roughness: 0.3, clearcoat: 1, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })); ves.renderOrder = 4; root.add(ves); vessels.push(ves); });
  const o2 = new THREE.InstancedMesh(sphere(1, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7ff8ff").multiplyScalar(1.8), toneMapped: false, fog: false }), MEM.NO); o2.frustumCulled = false; o2.renderOrder = 9; root.add(o2);
  const water = new THREE.InstancedMesh(sphere(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: "#5aa8ff", roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.55 }), MEM.NW); water.frustumCulled = false; root.add(water);
  const cg = new THREE.TorusGeometry(1, 0.55, 12, 24); const cells = new THREE.InstancedMesh(cg, new THREE.MeshPhysicalMaterial({ color: "#e8283c", roughness: 0.35, clearcoat: 0.8 }), MEM.NC); cells.frustumCulled = false; root.add(cells);
  return { root, sheet, o2, water, cells, vessels };
};

// ---------------------------------------------------------------- WORLD
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; warm: THREE.PointLight; cool: THREE.PointLight;
  mike: Mike; sub: MiniSub; turtle: Turtle; holo: Turtle[]; station: Station; river: River; fish: Fish[]; bank: Bank; arrows: Arrow[]; lungs: THREE.Group[]; drop: DropIcon; clock: Clock; pouches: Pouches; membrane: Membrane;
  bubbles: THREE.InstancedMesh; o2: THREE.InstancedMesh; platforms: THREE.Group[]; floor: THREE.Mesh; sparkles: THREE.Group; seeds: Float32Array };
export const NB = 60, NDOT = 320;
export const buildWorld = (_env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff0d6", 2.7); key.position.set(6, 9, 7); scene.add(key, key.target); softShadows(key, { size: 7, mapSize: 2048, far: 60 });
  const rimA = new THREE.DirectionalLight("#9fffe0", 2.0); rimA.position.set(-6, 4, -7); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ffd27f", 1.3); rimB.position.set(7, 3, -6); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#cff8ff", "#6a5a3a", 1.0); scene.add(fill);
  const warm = new THREE.PointLight("#ffb35a", 0, 12, 1.6), cool = new THREE.PointLight("#7fc8ff", 0, 12, 1.6); scene.add(warm, cool);
  scene.fog = new THREE.Fog("#2a9cb0", 1000, 3000);
  const mike = buildMike(); scene.add(mike.rig.root); mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const sub = buildMiniSub(); scene.add(sub.root);
  const turtle = buildTurtle(); scene.add(turtle.root);
  const holo = [buildTurtle(holoMat("#62f0ff", 1.5)), buildTurtle(holoMat("#a8b8ff", 1.4))]; holo.forEach((h) => scene.add(h.root));
  const station = buildStation(); scene.add(station.root);
  const river = buildRiver(); scene.add(river.root);
  const fish = Array.from({ length: 14 }, (_, i) => buildFish(4000 + i)); fish.forEach((f) => scene.add(f.root));
  const bank = buildBank(); scene.add(bank.root);
  const T = (x: number, y: number, z: number) => v3(x, y, z);
  // in at the tail (blue), out again (pale): around the hologram turtle's tail end (-z), in its own frame
  const arrows = [buildArrow([T(0.0, 0.35, -2.0), T(0.0, 0.18, -1.45), T(0.0, 0.02, -1.02)], "#4fb8ff"), buildArrow([T(0.0, -0.05, -1.0), T(0.0, -0.25, -1.4), T(0.0, -0.45, -1.95)], "#bff6ff")];
  arrows.forEach((a) => holo[0].body.add(a.root));
  const lungs = [buildLungs(), buildLungs(), buildLungs()]; lungs.forEach((l) => scene.add(l));
  const drop = buildDropIcon(); scene.add(drop.root);
  const clock = buildClock("#62e8ff"); scene.add(clock.root);
  const pouches = buildPouches(); scene.add(pouches.root);
  const membrane = buildMembrane(); scene.add(membrane.root);
  const bubbles = new THREE.InstancedMesh(sphere(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: "#f0feff", roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1, depthWrite: false }), NB); bubbles.frustumCulled = false; bubbles.renderOrder = 8; scene.add(bubbles);
  const o2 = new THREE.InstancedMesh(sphere(1, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#8ffcff").multiplyScalar(1.8), toneMapped: false, fog: false }), NDOT); o2.frustumCulled = false; o2.renderOrder = 9; scene.add(o2);
  const platforms = [buildPlatform(), buildPlatform()]; platforms.forEach((p) => scene.add(p));
  const floor = mesh(new THREE.CircleGeometry(14, 96), glossy("#1d6a8a", 0.35)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const sparkles = new THREE.Group(); scene.add(sparkles);
  { const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
    const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    for (let i = 0; i < 24; i++) { const s = mesh(twG, twM); s.add(haloCard("#ffe9a8", 0.4, 0.45)); sparkles.add(s); } }
  const sr = rand(2099), seeds = Float32Array.from({ length: 2048 }, () => sr());
  return { scene, key, rimA, rimB, fill, warm, cool, mike, sub, turtle, holo, station, river, fish, bank, arrows, lungs, drop, clock, pouches, membrane, bubbles, o2, platforms, floor, sparkles, seeds };
};
export type Name = "mike" | "sub" | "turtle" | "holo0" | "holo1" | "station" | "river" | "fish" | "bank" | "arrow0" | "arrow1" | "lung0" | "lung1" | "lung2" | "drop" | "clock" | "pouches" | "membrane" | "bubbles" | "o2" | "plat0" | "plat1" | "floor" | "sparkles";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set(names);
  const objs: Record<Name, THREE.Object3D | THREE.Object3D[]> = { mike: w.mike.rig.root, sub: w.sub.root, turtle: w.turtle.root, holo0: w.holo[0].root, holo1: w.holo[1].root, station: w.station.root, river: w.river.root, fish: w.fish.map((f) => f.root), bank: w.bank.root,
    arrow0: w.arrows[0].root, arrow1: w.arrows[1].root, lung0: w.lungs[0], lung1: w.lungs[1], lung2: w.lungs[2], drop: w.drop.root, clock: w.clock.root, pouches: w.pouches.root, membrane: w.membrane.root, bubbles: w.bubbles, o2: w.o2,
    plat0: w.platforms[0], plat1: w.platforms[1], floor: w.floor, sparkles: w.sparkles };
  for (const [k, o] of Object.entries(objs)) for (const x of Array.isArray(o) ? o : [o]) x.visible = on.has(k as Name);
};
