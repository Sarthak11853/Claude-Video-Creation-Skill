// THE MANTIS SHRIMP'S WORLD. Characters and props of "Mantis Shrimp: Super Vision?", built once (memo) on top of
// the pistol-shrimp film's reef (shrimpWorld: sand with caustics, rocks, corals, swaying weed, marine snow, Mike and
// his glass diving helmet, the pod, a lab tank, a burrow, bubbles, sparkles) and posed from the frame alone by mantis.ts.
//
//   Mantis   a PEACOCK MANTIS SHRIMP (Odontodactylus scyllarus), cartoon proportions but real anatomy: a small
//            carapace speckled with dark leopard spots, three exposed thoracic segments, a broad flattened six-
//            segment abdomen and a spiny telson with blue-and-orange uropods; iridescent green shell; orange-red
//            walking legs; the two folded raptorial "clubs" (red, bulbous) tucked under the head; orange-pink
//            antennal scales and three-branched antennules; and the STALKED COMPOUND EYES, each one split by a
//            MIDBAND (six rows of ommatidia, drawn as six coloured rows) into an upper and a lower half, with three
//            dark pseudopupils looking out. Each eye swivels on its own.
//   Science  a glass prism splitting white light into a rainbow, with a violet glow past the violet edge (illustrative);
//            a stylised human eye cut open to show the retina and its three kinds of cone; a spectrum plate with
//            three response ribbons (humans) and one with twelve receptor columns (the shrimp, schematic); a
//            handheld UV scanner with a violet beam and false-colour bullseye patterns; a circularly polarized
//            light wave (electric-field arrows turning round the direction of travel); a pearly shell; two nearly
//            identical colour tiles and two light targets for the aquarium; an abstract neural pattern with signals;
//            swirling light ribbons.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Env } from "./core";
import { emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildWorld as buildShrimpWorld, showOnly as shrimpOnly, DOT, type World as SW } from "./shrimpWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const shellM = (color: THREE.ColorRepresentation, rough = 0.32) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ffd2a8") });
const irid = (color: THREE.ColorRepresentation, rough = 0.28) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [180, 620], sheen: 0.5, sheenRoughness: 0.4, sheenColor: new THREE.Color("#9affe0") });
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#d6f6ff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const shadowAll = (o: THREE.Object3D, on = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh && !((c as THREE.Mesh).material as THREE.Material).transparent) { (c as THREE.Mesh).castShadow = on; (c as THREE.Mesh).receiveShadow = on; } });
const tube = (pts: THREE.Vector3[], r0: number, r1: number, segs = 24, closed = false) => {
  const c = new THREE.CatmullRomCurve3(pts, closed), g = new THREE.TubeGeometry(c, segs, 1, 8, closed), p = g.attributes.position, n = g.attributes.normal;
  const ctr = new THREE.Vector3(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) { c.getPointAt(Math.min(1, i / segs), ctr); const r = r0 + (r1 - r0) * (i / segs);
    for (let j = 0; j <= 8; j++) { const k = i * 9 + j; nn.fromBufferAttribute(n, k); v.copy(ctr).addScaledVector(nn, r); p.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
};
const between = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
  const d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, L, 1);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
};
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void, wrap = true) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (wrap) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; } t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };

// ---------------------------------------------------------------- light: wavelength to a display colour
/** an sRGB display colour for a wavelength in nm (380-720 visible; below 400 a false-colour violet, the UV stand-in) */
export const wl = (nm: number) => {
  let r = 0, g = 0, b = 0;
  if (nm < 400) { const t = Math.max(0, Math.min(1, (nm - 300) / 100)); r = 0.42 + 0.12 * t; g = 0.1; b = 0.78 + 0.12 * t; }
  else if (nm < 440) { r = -(nm - 440) / 60; b = 1; r = 0.35 + 0.35 * r; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else { r = 1; g = 0; b = 0; }
  const fade = nm > 700 ? 0.55 + 0.45 * (1 - (nm - 700) / 40) : 1;
  return new THREE.Color().setRGB(r * fade, g * fade, b * fade, THREE.SRGBColorSpace);
};
export const NM0 = 300, NM1 = 720, PLATE_W = 3.2;
export const xOf = (nm: number) => ((nm - NM0) / (NM1 - NM0) - 0.5) * PLATE_W;
/** the human cones (S, M, L) and the mantis shrimp's twelve spectral classes, schematic peaks in nm */
export const HUMAN = [420, 534, 564];
export const SHRIMP12 = [310, 330, 345, 380, 410, 435, 465, 495, 525, 555, 605, 665];
const SPECTRUM = dataTex(512, 8, (d) => {
  for (let x = 0; x < 512; x++) { const nm = NM0 + (x / 511) * (NM1 - NM0), c = wl(nm).convertLinearToSRGB(); const uv = nm < 400;
    for (let y = 0; y < 8; y++) { const hatch = uv && ((x + y * 3) % 12 < 5) ? 0.55 : 1, k = uv ? 0.6 * hatch : 0.9; d.set([Math.round(255 * c.r * k), Math.round(255 * c.g * k), Math.round(255 * c.b * k), 255], (y * 512 + x) * 4); } }
}, false);

// ---------------------------------------------------------------- THE MANTIS SHRIMP
/** hexagonal ommatidia: a pale lattice on the eye's colour (multiplied by the material colour) */
const HEX = dataTex(128, 128, (d) => {
  const s = 16, h = s * Math.sqrt(3) / 2;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    let best = 1e9; for (let j = -1; j <= 9; j++) for (let i = -1; i <= 9; i++) { const cx = i * s + (j % 2 ? s / 2 : 0), cy = j * h; best = Math.min(best, Math.hypot(x - cx, y - cy)); }
    const e = Math.min(1, best / (s * 0.5)), v = Math.round(255 * (0.62 + 0.38 * (1 - e * e)));
    d.set([v, v, v, 255], (y * 128 + x) * 4);
  }
});
HEX.colorSpace = THREE.NoColorSpace;
/** the midband: six rows of enlarged ommatidia, each row its own colour (rows 1-4 colour, 5-6 polarization) */
const ROWS = ["#ffd35a", "#ff8f4a", "#ff6f9a", "#b672ff", "#5fd8ff", "#7dffa8"];
const MIDBAND = dataTex(256, 96, (d) => {
  for (let y = 0; y < 96; y++) for (let x = 0; x < 256; x++) {
    const row = Math.min(5, Math.floor(y / 16)), c = new THREE.Color(ROWS[5 - row]).convertLinearToSRGB(), cy = row * 16 + 8, cx = Math.round((x - (row % 2 ? 8 : 0)) / 16) * 16 + (row % 2 ? 8 : 0);
    const e = Math.min(1, Math.hypot(x - cx, y - cy) / 8.5), k = 0.55 + 0.45 * (1 - e * e * e);
    d.set([Math.round(255 * c.r * k), Math.round(255 * c.g * k), Math.round(255 * c.b * k), 255], (y * 256 + x) * 4);
  }
});
export type Eye = { root: THREE.Group; ball: THREE.Group; lid: THREE.Mesh };
const buildEye = (side: number): Eye => {
  const root = new THREE.Group();
  const stalkM = shellM("#5fcf8a", 0.35);
  const stalk = mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.16, 16), stalkM); stalk.position.y = 0.08; root.add(stalk);
  const ball = new THREE.Group(); ball.position.y = 0.2; root.add(ball);
  const hexM = new THREE.MeshPhysicalMaterial({ color: "#3fd0b0", map: HEX, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.6, iridescenceIOR: 1.3, iridescenceThicknessRange: [200, 500] });
  HEX.repeat.set(6, 3);
  const R = 0.075, GAP = 0.013, SY = 1.22;
  const top = mesh(new THREE.SphereGeometry(R, 48, 24, 0, TAU, 0, Math.PI / 2), hexM); top.scale.set(1, SY, 1); top.position.y = GAP; ball.add(top);
  const bot = mesh(new THREE.SphereGeometry(R, 48, 24, 0, TAU, Math.PI / 2, Math.PI / 2), hexM); bot.scale.set(1, SY, 1); bot.position.y = -GAP; ball.add(bot);
  const band = mesh(new THREE.CylinderGeometry(R * 1.01, R * 1.01, GAP * 2.2, 48, 1, true), new THREE.MeshPhysicalMaterial({ map: MIDBAND, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, emissive: new THREE.Color("#ffffff"), emissiveMap: MIDBAND, emissiveIntensity: 0.25 }));
  MIDBAND.repeat.set(3, 1); ball.add(band);
  // three pseudopupils (upper half, midband, lower half), dark and glossy, looking forward (+z)
  const pupM = glossy("#0b1430", 0.08);
  for (const y of [0.05, 0, -0.05]) { const p = mesh(sphere(y === 0 ? 0.013 : 0.02, 20, 14), pupM); p.scale.set(1, y === 0 ? 0.8 : 1.1, 0.45); p.position.set(0, y + (y ? Math.sign(y) * GAP * 0.4 : 0), Math.sqrt(Math.max(0, R * R - (y / SY) ** 2)) * 0.98); ball.add(p);
    const hl = mesh(sphere(0.005, 10, 8), emissiveGlow("#ffffff", 1)); hl.position.copy(p.position).add(V(0.006 * side + 0.004, 0.007, 0.006)); ball.add(hl); }
  // a blink: a green lid that closes over the ball (scale y)
  const lid = mesh(new THREE.SphereGeometry(R * 1.04, 40, 20, 0, TAU, 0, Math.PI / 2), shellM("#46b874", 0.35)); lid.scale.set(1, 0.001, 1); lid.position.y = GAP + 0.002; lid.visible = false; ball.add(lid);
  shadowAll(root); return { root, ball, lid };
};
export type Mantis = { root: THREE.Group; body: THREE.Group; head: THREE.Group; abdomen: THREE.Group[]; tail: THREE.Group; eyes: Eye[]; clubs: THREE.Group[]; legs: { a: THREE.Mesh; b: THREE.Mesh; hip: THREE.Vector3; side: number; k: number }[];
  antennules: THREE.Group; uv: THREE.Group; uvMats: THREE.MeshBasicMaterial[]; mats: THREE.Material[] };
export const buildMantis = (): Mantis => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 0.17;
  const GREEN = irid("#35c060"), TEAL = irid("#2fb39a"), DARK = shellM("#1f7a46", 0.4), RED = shellM("#ff3a4e", 0.3), ORANGE = shellM("#ff7a3a", 0.35), PINK = shellM("#ff9ab0", 0.35), SPOT = shellM("#123a2a", 0.5);
  const mats: THREE.Material[] = [GREEN, TEAL, DARK, RED, ORANGE, PINK, SPOT];
  // head + carapace: a flattened shield with leopard spots, a small rostral plate between the eyes
  const head = new THREE.Group(); head.position.set(0, 0, 0.32); body.add(head);
  const CR = 0.14, CS: [number, number, number] = [1, 0.6, 1.35];
  const cara = mesh(sphere(CR, 48, 32), GREEN); cara.scale.set(...CS); head.add(cara);
  const r = rand(2801);
  for (let i = 0; i < 14; i++) { const x = (r() - 0.5) * 1.5 * CR, z = (r() - 0.5) * 1.6 * CR * CS[2], q = 1 - (x / CR) ** 2 - (z / (CR * CS[2])) ** 2; if (q < 0.15) continue;
    const s = mesh(sphere(0.012 + r() * 0.008, 12, 8), SPOT); s.position.set(x, CR * CS[1] * Math.sqrt(q) - 0.001, z); s.scale.set(1, 0.35, 1); head.add(s); }
  const rost = mesh(new THREE.ConeGeometry(0.035, 0.07, 3), TEAL); rost.rotation.x = Math.PI / 2; rost.scale.set(1, 1, 0.3); rost.position.set(0, 0.035, CR * CS[2] + 0.015); head.add(rost);
  // eyes on stalks, from the front of the head
  const eyes: Eye[] = [];
  for (const s of [-1, 1]) { const e = buildEye(s); e.root.position.set(0.05 * s, 0.03, CR * CS[2] - 0.01); e.root.rotation.set(0.25, 0, -0.18 * s); head.add(e.root); eyes.push(e); }
  // antennules (three flagella each) and the antennal scales (orange-pink paddles)
  const antennules = new THREE.Group(); antennules.position.set(0, 0.02, CR * CS[2]); head.add(antennules);
  const antM = shellM("#ffb27a", 0.4);
  for (const s of [-1, 1]) {
    const base = [V(0.02 * s, 0, 0), V(0.05 * s, 0.05, 0.1)];
    for (const [dx, dy, L] of [[0.12, 0.16, 0.5], [0.2, 0.1, 0.42], [0.08, 0.24, 0.36]] as const)
      antennules.add(mesh(tube([...base, V((0.05 + dx * 0.5) * s, 0.05 + dy * 0.5, 0.1 + L * 0.5), V((0.05 + dx) * s, 0.05 + dy, 0.1 + L)], 0.008, 0.002, 24), antM));
    const scale = mesh(sphere(0.06, 24, 16), PINK); scale.scale.set(0.5, 0.15, 1.3); scale.position.set(0.13 * s, -0.01, CR * CS[2] - 0.02); scale.rotation.set(0.1, 0.5 * s, 0.25 * s); head.add(scale);
    const rim = mesh(sphere(0.061, 24, 16), ORANGE); rim.scale.set(0.42, 0.12, 1.1); rim.position.copy(scale.position).add(V(0.008 * s, -0.004, -0.005)); rim.rotation.copy(scale.rotation); head.add(rim);
  }
  // the raptorial appendages: red folded "clubs" tucked under the front of the head
  const clubs: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(0.07 * s, -0.06, 0.08); head.add(g); clubs.push(g);
    const merus = mesh(new THREE.CapsuleGeometry(0.026, 0.13, 8, 16), RED); between(merus, V(0, 0, 0), V(0.02 * s, -0.03, 0.17)); merus.scale.set(1, 1, 1); g.add(merus);
    const club = mesh(sphere(0.042, 32, 20), RED); club.position.set(0.025 * s, -0.035, 0.19); club.scale.set(0.85, 1, 1.15); g.add(club);
    for (const [dx, dy, dz] of [[0.02, 0.02, 0.02], [-0.015, 0.025, -0.01], [0.03, -0.005, -0.02]] as const) { const sp = mesh(sphere(0.008, 10, 8), shellM("#fff1e4", 0.3)); sp.position.copy(club.position).add(V(dx * s, dy, dz)); g.add(sp); }
    const prop = mesh(new THREE.CapsuleGeometry(0.02, 0.14, 8, 16), PINK); between(prop, V(0.025 * s, -0.05, 0.19), V(0.015 * s, -0.07, 0.03)); g.add(prop);
    const dact = mesh(new THREE.ConeGeometry(0.012, 0.08, 10), shellM("#fff1e4", 0.3)); between(dact, V(0.015 * s, -0.07, 0.03), V(0.01 * s, -0.062, -0.04)); dact.scale.set(1, 0.08, 1); g.add(dact);
  }
  // thorax: three exposed segments
  for (let i = 0; i < 3; i++) { const t = mesh(sphere(0.12, 40, 24), i % 2 ? GREEN : TEAL); t.scale.set(1.05, 0.55, 0.42); t.position.set(0, -0.005, 0.15 - i * 0.065); body.add(t); }
  // abdomen: six broad, flattened segments, each with a darker rear edge; then the telson and the tail fan
  const tail = new THREE.Group(); tail.position.set(0, -0.005, -0.04); body.add(tail);
  const abdomen: THREE.Group[] = []; let parent: THREE.Object3D = tail;
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(); g.position.set(0, i ? 0.002 : 0, i ? -0.095 : 0); parent.add(g); abdomen.push(g);
    const rr = 0.15 - i * 0.004, sgm = mesh(sphere(rr, 40, 24), i % 2 ? TEAL : GREEN); sgm.scale.set(1.08, 0.5, 0.42); sgm.position.z = -0.045; g.add(sgm);
    const edge = mesh(new THREE.TorusGeometry(rr * 0.98, rr * 0.07, 8, 48), DARK); edge.rotation.x = Math.PI / 2; edge.scale.set(1.08, 0.42, 1); edge.position.set(0, 0.006, -0.085); g.add(edge);
    const keel = mesh(new THREE.CapsuleGeometry(0.012, 0.05, 4, 8), DARK); keel.rotation.x = Math.PI / 2; keel.position.set(0, rr * 0.5, -0.045); g.add(keel);
    parent = g;
  }
  const fan = new THREE.Group(); fan.position.set(0, -0.005, -0.11); parent.add(fan);
  const telson = mesh(sphere(0.13, 40, 24), GREEN); telson.scale.set(1, 0.3, 0.9); telson.position.z = -0.08; fan.add(telson);
  for (let k = -3; k <= 3; k++) { const sp = mesh(new THREE.ConeGeometry(0.014, 0.06, 8), ORANGE); sp.rotation.x = -Math.PI / 2; sp.position.set(k * 0.033, 0.0, -0.19 + Math.abs(k) * 0.012); fan.add(sp); }
  const keelT = mesh(new THREE.CapsuleGeometry(0.014, 0.12, 4, 8), DARK); keelT.rotation.x = Math.PI / 2; keelT.position.set(0, 0.035, -0.08); fan.add(keelT);
  for (const s of [-1, 1]) { const u = new THREE.Group(); u.position.set(0.1 * s, 0, -0.03); u.rotation.y = 0.55 * s; fan.add(u);
    const blade = mesh(sphere(0.07, 32, 16), shellM("#2f7bff", 0.3)); blade.scale.set(0.55, 0.14, 1.3); blade.position.z = -0.07; u.add(blade);
    const tip = mesh(sphere(0.04, 24, 12), ORANGE); tip.scale.set(0.6, 0.16, 0.9); tip.position.z = -0.14; u.add(tip); }
  // walking legs: three pairs under the thorax, orange-red
  const legG = new THREE.CylinderGeometry(0.013, 0.01, 1, 8), legs: Mantis["legs"] = [];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = mesh(legG, ORANGE), b = mesh(legG, ORANGE); body.add(a, b); legs.push({ a, b, hip: V(0.09 * s, -0.03, 0.14 - k * 0.065), side: s, k }); }
  // swimmerets: little orange fringes under the abdomen
  abdomen.forEach((g, i) => { if (i > 4) return; for (const s of [-1, 1]) { const p = mesh(sphere(0.03, 12, 8), ORANGE); p.scale.set(0.7, 0.35, 1.2); p.position.set(0.11 * s, -0.04, -0.05); p.rotation.y = 0.3 * s; g.add(p); } });
  // false-colour UV patterns (an illustration of "hidden" markings), off until a shot turns them on
  const uv = new THREE.Group(); body.add(uv); const uvMats: THREE.MeshBasicMaterial[] = [];
  const ringT = dataTex(64, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const q = Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32, a = q > 1 ? 0 : (0.5 + 0.5 * Math.cos(q * Math.PI * 4)) * (1 - q * 0.6); d.set([255, 255, 255, Math.round(255 * a)], (y * 64 + x) * 4); } }, false);
  const uvSpot = (at: THREE.Vector3, s: number, par: THREE.Object3D) => { const m = new THREE.MeshBasicMaterial({ map: ringT, color: "#c27bff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }); uvMats.push(m);
    const p = mesh(new THREE.PlaneGeometry(s, s), m); p.rotation.x = -Math.PI / 2; p.position.copy(at); par.add(p); };
  uvSpot(V(0, CR * CS[1] + 0.005, 0.02), 0.2, head);
  abdomen.forEach((g, i) => { if (i % 2 === 0) uvSpot(V(0, 0.08, -0.045), 0.17, g); });
  uvSpot(V(0, 0.05, -0.08), 0.22, fan);
  shadowAll(root);
  return { root, body, head, abdomen, tail, eyes, clubs, legs, antennules, uv, uvMats, mats };
};
export type EyeAim = { yaw: number; pitch: number };
export type MantisPose = { eyes?: [EyeAim, EyeAim]; walk?: number; blink?: number; club?: number; bob?: number; curl?: number; uv?: number; antenna?: number };
/** pose from the frame: eyes swivel on their own (wander unless aimed), legs step with walk, club raises a greeting */
export const mantisPose = (m: Mantis, f: number, o: MantisPose = {}) => {
  m.body.position.y = 0.17 + (o.bob ?? 0.006) * Math.sin(f / 11);
  m.eyes.forEach((e, i) => {
    const s = i ? 1 : -1, wander: EyeAim = { yaw: 0.35 * Math.sin(f / (23 + i * 7) + i * 2) * s, pitch: 0.18 * Math.sin(f / (31 - i * 5) + i) };
    const a = o.eyes ? o.eyes[i] : wander;
    e.root.rotation.set(0.25 + a.pitch, a.yaw, -0.18 * s + 0.08 * Math.sin(f / 17 + i));
    const bl = o.blink ?? 0; e.lid.visible = bl > 0.02; e.lid.scale.set(1, Math.max(0.001, bl * 1.3), 1);
  });
  m.abdomen.forEach((g, i) => { g.rotation.x = -(o.curl ?? 0) * 0.12 + 0.015 * Math.sin(f / 14 - i * 0.6); });
  m.antennules.rotation.set(-0.1 + 0.06 * Math.sin(f / 9) + (o.antenna ?? 0), 0, 0.03 * Math.sin(f / 13));
  m.clubs.forEach((c, i) => { const k = i === 1 ? (o.club ?? 0) : 0; c.rotation.set(-1.2 * k + 0.03 * Math.sin(f / 15 + i), 0, 0.35 * k * (i ? -1 : 1) * Math.sin(f / 4)); });
  const walk = o.walk;
  for (const l of m.legs) {
    const ph = walk === undefined ? 0 : walk * TAU + l.k * 2.1 + (l.side > 0 ? Math.PI : 0), lift = walk === undefined ? 0 : Math.max(0, Math.sin(ph)) * 0.03, sw = walk === undefined ? 0 : Math.cos(ph) * 0.03;
    const knee = l.hip.clone().add(V(0.1 * l.side, 0.03, 0.01 - l.k * 0.01)), foot = V(l.hip.x + 0.17 * l.side, -m.body.position.y + 0.005 + lift, l.hip.z + 0.03 - l.k * 0.04 + sw);
    between(l.a, l.hip, knee); between(l.b, knee, foot);
  }
  for (const mm of m.uvMats) mm.opacity = 0.95 * (o.uv ?? 0);
  for (const k of [0, 1]) { const mm = m.mats[k] as THREE.MeshPhysicalMaterial; mm.emissive.set("#8a3dff").multiplyScalar(0.45 * (o.uv ?? 0)); }
};

// ---------------------------------------------------------------- PRISM, rainbow and the glow past violet
export type Prism = { root: THREE.Group; glass: THREE.Mesh; beamIn: THREE.Mesh; beams: THREE.Mesh[]; uvBeam: THREE.Mesh; uvGlow: THREE.Mesh; exit: THREE.Vector3; angles: number[]; uvAngle: number };
const FADE = dataTex(128, 4, (d) => { for (let x = 0; x < 128; x++) for (let y = 0; y < 4; y++) { const t = x / 127, a = Math.min(1, t * 12) * (1 - t) ** 0.8; d.set([255, 255, 255, Math.round(255 * a)], (y * 128 + x) * 4); } }, false);
const DASH = dataTex(128, 4, (d) => { for (let x = 0; x < 128; x++) for (let y = 0; y < 4; y++) { const t = x / 127, a = Math.min(1, t * 12) * (1 - t) ** 0.8 * ((x % 16) < 9 ? 1 : 0.25); d.set([255, 255, 255, Math.round(255 * a)], (y * 128 + x) * 4); } }, false);
const wedge = (w0: number, w1: number) => { const s = new THREE.Shape(); s.moveTo(0, -w0 / 2); s.lineTo(1, -w1 / 2); s.lineTo(1, w1 / 2); s.lineTo(0, w0 / 2); s.closePath(); const g = new THREE.ShapeGeometry(s);
  const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), 0.5); return g; };
const buildPrism = (): Prism => {
  const root = new THREE.Group();
  const glass = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.5, 3, 1), glassMat(0.28, "#e8fbff")); glass.rotation.set(Math.PI / 2, 0, Math.PI / 2); root.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: "#e9fdff", transparent: true, opacity: 0.85, toneMapped: false })); edges.rotation.copy(glass.rotation); root.add(edges);
  const inner = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.44, 3, 1), halo("#bff4ff", 0.12)); inner.rotation.copy(glass.rotation); root.add(inner);
  const beamIn = mesh(wedge(0.07, 0.07), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide }));
  root.add(beamIn);
  const exit = V(0.14, -0.04, 0), angles = [-0.14, -0.21, -0.28, -0.35, -0.42, -0.5, -0.58], cols = [650, 600, 575, 530, 490, 455, 415];
  const beams = angles.map((a, i) => { const m = mesh(wedge(0.03, 0.2), new THREE.MeshBasicMaterial({ map: FADE, color: wl(cols[i]).multiplyScalar(1.25), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide }));
    m.position.copy(exit); m.rotation.z = a; root.add(m); return m; });
  const uvAngle = -0.7;
  const uvBeam = mesh(wedge(0.04, 0.34), new THREE.MeshBasicMaterial({ map: DASH, color: new THREE.Color("#a35bff").multiplyScalar(1.1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide }));
  uvBeam.position.copy(exit); uvBeam.rotation.z = uvAngle; root.add(uvBeam);
  const uvGlow = mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: DOT, color: "#8a4dff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); root.add(uvGlow);
  return { root, glass, beamIn, beams, uvBeam, uvGlow, exit, angles, uvAngle };
};
/** k: the white beam arrives (0..1); s: the rainbow spreads (0..1); u: the glow past violet (0..1) */
export const setPrism = (p: Prism, f: number, k: number, s: number, u: number) => {
  const from = V(-2.4, 0.75, 0), to = V(-0.13, 0.05, 0), d = to.clone().sub(from), L = d.length() * k;
  p.beamIn.position.copy(from); p.beamIn.rotation.z = Math.atan2(d.y, d.x); p.beamIn.scale.set(Math.max(0.001, L), 1 + 0.06 * Math.sin(f / 3), 1);
  p.beams.forEach((b, i) => { const l = 2.3 * Math.max(0, Math.min(1, s * 1.25 - i * 0.04)); b.visible = l > 0.01; b.scale.set(Math.max(0.001, l), 1, 1); (b.material as THREE.MeshBasicMaterial).opacity = 0.85 + 0.1 * Math.sin(f / 5 + i); });
  p.uvBeam.scale.set(Math.max(0.001, 2.3 * u), 1, 1); (p.uvBeam.material as THREE.MeshBasicMaterial).opacity = 0.9 * u * (0.85 + 0.15 * Math.sin(f / 4));
  const at = p.exit.clone().add(V(Math.cos(p.uvAngle) * 1.7, Math.sin(p.uvAngle) * 1.7, 0.02)); p.uvGlow.position.copy(at); p.uvGlow.scale.setScalar(0.8 + 0.25 * Math.sin(f / 7));
  (p.uvGlow.material as THREE.MeshBasicMaterial).opacity = 0.7 * u;
};
/** a point along beam i (or "uv"), d from the exit, in the prism's world */
export const beamPoint = (p: Prism, i: number | "uv", d: number) => { const a = i === "uv" ? p.uvAngle : p.angles[i]; return p.root.localToWorld(p.exit.clone().add(V(Math.cos(a) * d, Math.sin(a) * d, 0))); };

// ---------------------------------------------------------------- the human eye model (retina, three cones)
export type HumanEye = { root: THREE.Group; cones: THREE.Mesh[][] };
const buildHumanEye = (): HumanEye => {
  const root = new THREE.Group(), R = 0.5;
  // the eye cut open: a quarter wedge removed so the retina inside shows; the cornea and iris look toward +x
  const sclera = mesh(new THREE.SphereGeometry(R, 64, 48, Math.PI * 0.1, Math.PI * 1.55), glossy("#f6f3ee", 0.3)); sclera.rotation.y = Math.PI * 0.4; root.add(sclera);
  const retina = mesh(new THREE.SphereGeometry(R * 0.94, 64, 48, Math.PI * 0.1, Math.PI * 1.55), new THREE.MeshPhysicalMaterial({ color: "#ff8f86", roughness: 0.5, side: THREE.BackSide, emissive: new THREE.Color("#ff5a4a"), emissiveIntensity: 0.18 })); retina.rotation.copy(sclera.rotation); root.add(retina);
  const cut = mesh(new THREE.RingGeometry(R * 0.94, R, 48, 1), glossy("#ffd9cf", 0.4)); root.add(cut); cut.visible = false;
  const iris = mesh(new THREE.CircleGeometry(0.2, 48), glossy("#3f8fe0", 0.25)); iris.position.set(R * 0.97, 0, 0); iris.rotation.y = Math.PI / 2; root.add(iris);
  const ringI = mesh(new THREE.RingGeometry(0.2, 0.215, 48), glossy("#1c4a8a", 0.3)); ringI.position.copy(iris.position).add(V(0.002, 0, 0)); ringI.rotation.y = Math.PI / 2; root.add(ringI);
  const pupil = mesh(new THREE.CircleGeometry(0.09, 40), glossy("#0b0f22", 0.1)); pupil.position.set(R * 0.975, 0, 0); pupil.rotation.y = Math.PI / 2; root.add(pupil);
  const cornea = mesh(new THREE.SphereGeometry(0.26, 40, 24, 0, TAU, 0, Math.PI * 0.32), glassMat(0.22, "#e8fbff")); cornea.rotation.z = -Math.PI / 2; cornea.position.set(R * 0.82, 0, 0); root.add(cornea);
  const lens = mesh(sphere(0.13, 32, 20), glassMat(0.3, "#fff6d8")); lens.scale.set(0.55, 1, 1); lens.position.set(R * 0.66, 0, 0); root.add(lens);
  const nerve = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.32, 24), glossy("#f2d2a8", 0.5)); nerve.rotation.z = Math.PI / 2; nerve.position.set(-R - 0.12, -0.04, 0); root.add(nerve);
  // the cones on the back of the retina: blue, green, red (S, M, L), as small glowing capsules
  const cones: THREE.Mesh[][] = [[], [], []], cg = new THREE.CapsuleGeometry(0.018, 0.05, 4, 10), r = rand(3303);
  const cm = ["#4f7dff", "#4cff7a", "#ff4a4a"].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.3), toneMapped: false, fog: false }));
  for (let i = 0; i < 27; i++) { const t = i % 3, th = Math.PI + (r() - 0.5) * 1.6, ph = (r() - 0.5) * 1.5, dir = V(Math.cos(th) * Math.cos(ph), Math.sin(ph), Math.sin(th) * Math.cos(ph));
    if (dir.z > 0.35) dir.z = -dir.z; dir.normalize();
    const c = mesh(cg, cm[t]); c.position.copy(dir).multiplyScalar(R * 0.88); c.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().negate()); root.add(c); cones[t].push(c); }
  shadowAll(root); return { root, cones };
};

// ---------------------------------------------------------------- the spectrum plates: 3 ribbons, 12 columns
export type Chart = { root: THREE.Group; plate: THREE.Mesh; items: THREE.Group[]; peaks: number[] };
const buildPlate = (root: THREE.Group) => {
  const base = mesh(new RoundedBoxGeometry(PLATE_W + 0.24, 0.07, 0.62, 4, 0.03), glossy("#1b2a5c", 0.35)); base.position.y = 0.035; root.add(base);
  const plate = mesh(new THREE.PlaneGeometry(PLATE_W, 0.42), new THREE.MeshBasicMaterial({ map: SPECTRUM, toneMapped: false, fog: false })); plate.rotation.x = -Math.PI / 2; plate.position.y = 0.072; root.add(plate);
  const tick = (nm: number) => { const t = mesh(new THREE.BoxGeometry(0.012, 0.01, 0.08), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })); t.position.set(xOf(nm), 0.075, 0.27); root.add(t); };
  for (const nm of [300, 400, 500, 600, 700]) tick(nm);
  // the edge of human vision (400 nm): a thin white rail
  const edge = mesh(new THREE.BoxGeometry(0.014, 0.012, 0.46), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })); edge.position.set(xOf(400), 0.076, 0); root.add(edge);
  return plate;
};
const buildHumanChart = (): Chart => {
  const root = new THREE.Group(), plate = buildPlate(root), items: THREE.Group[] = [];
  const cols = ["#5a86ff", "#4cff7a", "#ff4a4a"], sig = [32, 42, 46];
  HUMAN.forEach((pk, i) => {
    const g = new THREE.Group(); root.add(g); items.push(g);
    const pts: THREE.Vector3[] = []; for (let nm = 380; nm <= 700; nm += 5) { const h = 1.0 * Math.exp(-(((nm - pk) / sig[i]) ** 2)); pts.push(V(xOf(nm), 0.08 + h, -0.05 + i * 0.06)); }
    const col = new THREE.Color(cols[i]);
    g.add(mesh(tube(pts, 0.022, 0.022, 120), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.35), toneMapped: false, fog: false })));
    // the curtain under the curve
    const pos: number[] = [], idx: number[] = []; pts.forEach((p, k) => { pos.push(p.x, 0.08, p.z, p.x, p.y, p.z); if (k) { const a = (k - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); cg.setIndex(idx);
    g.add(mesh(cg, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })));
  });
  return { root, plate, items, peaks: HUMAN };
};
const buildShrimpChart = (): Chart => {
  const root = new THREE.Group(), plate = buildPlate(root), items: THREE.Group[] = [];
  SHRIMP12.forEach((pk, i) => {
    const g = new THREE.Group(); g.position.set(xOf(pk), 0.075, 0); root.add(g); items.push(g);
    const col = wl(pk), h = 0.85 + 0.25 * Math.sin(i * 1.7 + 0.4);
    const c = mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 24), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.25, transparent: true, opacity: 0.78, emissive: col, emissiveIntensity: 0.9, clearcoat: 1 }));
    c.geometry.translate(0, 0.5, 0); c.scale.y = h; g.add(c);
    const cap = mesh(sphere(0.085, 24, 16), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.4), toneMapped: false, fog: false })); cap.position.y = h; g.add(cap);
    const glow = mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: DOT, color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); glow.position.y = h; glow.userData.bill = true; g.add(glow);
  });
  return { root, plate, items, peaks: SHRIMP12 };
};
/** grow a chart's items in turn: k 0..1 over the set */
export const growChart = (c: Chart, k: number, f: number) => {
  const n = c.items.length;
  c.items.forEach((g, i) => { const u = Math.max(0, Math.min(1, k * n - i * 0.92)), e = u < 1 ? 1 - (1 - u) ** 3 + Math.sin(u * Math.PI) * 0.12 : 1; g.visible = u > 0.001; g.scale.set(1, Math.max(0.001, e) * (1 + 0.02 * Math.sin(f / 9 + i)), 1); });
};

// ---------------------------------------------------------------- the UV scanner and false-colour bullseyes
export type Scanner = { root: THREE.Group; cone: THREE.Mesh; screen: THREE.Mesh; tip: THREE.Object3D };
const buildScanner = (): Scanner => {
  const root = new THREE.Group();
  const bodyM = glossy("#17b8ab", 0.25);
  const b = mesh(new RoundedBoxGeometry(0.15, 0.24, 0.07, 4, 0.03), bodyM); root.add(b);
  const grip = mesh(new RoundedBoxGeometry(0.08, 0.14, 0.06, 3, 0.025), glossy("#e9eef7", 0.3)); grip.position.set(0, -0.17, 0); root.add(grip);
  const screen = mesh(new THREE.PlaneGeometry(0.11, 0.12), emissiveGlow("#b77bff", 1.2)); screen.position.set(0, 0.02, 0.036); root.add(screen);
  for (let i = 0; i < 3; i++) { const bar = mesh(new THREE.PlaneGeometry(0.07 - i * 0.015, 0.012), emissiveGlow("#ffffff", 1)); bar.position.set(-0.01 + i * 0.006, 0.05 - i * 0.025, 0.037); root.add(bar); }
  const lens = mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.05, 24), glossy("#2a2f66", 0.2)); lens.position.set(0, 0.14, 0); root.add(lens);
  const lensGlow = mesh(sphere(0.03, 16, 12), emissiveGlow("#c58bff", 1.5)); lensGlow.position.set(0, 0.165, 0); root.add(lensGlow);
  const tip = new THREE.Object3D(); tip.position.set(0, 0.17, 0); root.add(tip);
  const cg = new THREE.ConeGeometry(0.5, 2.4, 40, 1, true); cg.translate(0, -1.2, 0); cg.rotateX(Math.PI); // apex at 0, opening toward +y
  const cone = mesh(cg, new THREE.MeshBasicMaterial({ color: "#9a5cff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); tip.add(cone);
  shadowAll(root); return { root, cone, screen, tip };
};
export type Marks = { root: THREE.Group; marks: THREE.Mesh[] };
const buildMarks = (): Marks => {
  const root = new THREE.Group(), marks: THREE.Mesh[] = [];
  const t = dataTex(128, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const q = Math.hypot(x + 0.5 - 64, y + 0.5 - 64) / 64, a = q > 1 ? 0 : q < 0.25 ? 1 : (Math.cos((q - 0.25) * Math.PI * 6) > 0.1 ? 0.9 : 0.12) * (1 - q * 0.5); d.set([255, 255, 255, Math.round(255 * a)], (y * 128 + x) * 4); } }, false);
  for (let i = 0; i < 6; i++) { const m = mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: t, color: i % 2 ? "#d08bff" : "#9f6bff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); m.userData.bill = true; root.add(m); marks.push(m); }
  return { root, marks };
};

// ---------------------------------------------------------------- circularly polarized light
export type Polar = { root: THREE.Group; spin: THREE.Group; L: number; R: number; arrows: THREE.Mesh[] };
const buildPolar = (): Polar => {
  const root = new THREE.Group(), spin = new THREE.Group(); root.add(spin);
  const L = 3.0, R = 0.28, n = 48, turns = 3.5;
  const axisM = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, fog: false });
  const axis = mesh(new THREE.CylinderGeometry(0.012, 0.012, L + 0.2, 12), axisM); axis.rotation.z = Math.PI / 2; axis.position.x = L / 2; root.add(axis);
  const head = mesh(new THREE.ConeGeometry(0.06, 0.16, 20), axisM); head.rotation.z = -Math.PI / 2; head.position.x = L + 0.18; root.add(head);
  const arrows: THREE.Mesh[] = [], pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = t * L, a = t * turns * TAU, tipP = V(x, Math.cos(a) * R, Math.sin(a) * R); pts.push(tipP);
    const col = new THREE.Color("#8a5cff").lerp(new THREE.Color("#5ff2ff"), t).multiplyScalar(1.25), m = new THREE.MeshBasicMaterial({ color: col, toneMapped: false, fog: false, transparent: true, opacity: 0.95 });
    const st = mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 8), m); between(st, V(x, 0, 0), tipP); spin.add(st); arrows.push(st);
    const dot = mesh(sphere(0.022, 12, 8), m); dot.position.copy(tipP); spin.add(dot);
  }
  spin.add(mesh(tube(pts, 0.016, 0.016, 300), new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9a8ff").multiplyScalar(1.2), toneMapped: false, fog: false })));
  // end-on: the circle the field traces, with a turning arrow
  const ring = mesh(new THREE.TorusGeometry(R, 0.01, 8, 64), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, toneMapped: false, fog: false })); ring.rotation.y = Math.PI / 2; ring.position.x = L + 0.02; root.add(ring);
  return { root, spin, L, R, arrows };
};

// ---------------------------------------------------------------- a pearly shell (a little sea snail)
const buildShell = () => {
  const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: "#ffe9f2", roughness: 0.18, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 800], sheen: 0.6, sheenColor: new THREE.Color("#bfe8ff") });
  for (let i = 0; i < 70; i++) { const t = i / 69, a = t * 3.2 * TAU, rr = 0.3 * Math.exp(-2.1 * t), s = mesh(sphere(0.2 * Math.exp(-2.0 * t) + 0.012, 32, 20), m); s.position.set(Math.cos(a) * rr, 0.08 + t * 0.42, Math.sin(a) * rr); g.add(s); }
  const lip = mesh(new THREE.TorusGeometry(0.16, 0.035, 12, 40), shellM("#ffc6a8", 0.25)); lip.position.set(0.27, 0.1, 0.05); lip.rotation.set(0.2, 0.5, 0.3); g.add(lip);
  shadowAll(g); return g;
};

// ---------------------------------------------------------------- the aquarium tests: two tiles, two light targets
export const TILE_A = "#ff8f3c", TILE_B = "#ff9844";
export const TARGET_A = "#ffc24a", TARGET_B = "#ffca55";
export type Pair = { root: THREE.Group; a: THREE.Group; b: THREE.Group; glowA?: THREE.Mesh; glowB?: THREE.Mesh };
const buildTiles = (): Pair => {
  const root = new THREE.Group(), stand = glossy("#e9eef7", 0.3);
  const one = (col: string, x: number) => { const g = new THREE.Group(); g.position.x = x; root.add(g);
    const t = mesh(new RoundedBoxGeometry(0.42, 0.42, 0.05, 4, 0.02), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.5, clearcoat: 0.3 })); t.position.y = 0.42; g.add(t);
    const post = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 12), stand); post.position.y = 0.11; g.add(post);
    const base = mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 24), stand); base.position.y = 0.015; g.add(base); return g; };
  const a = one(TILE_A, -0.34), b = one(TILE_B, 0.34); shadowAll(root); return { root, a, b };
};
const buildTargets = (): Pair => {
  const root = new THREE.Group(), stand = glossy("#e9eef7", 0.3);
  const one = (col: string, x: number) => { const g = new THREE.Group(); g.position.x = x; root.add(g);
    const disc = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.15), toneMapped: false, fog: false })); disc.rotation.x = Math.PI / 2; disc.position.y = 0.5; g.add(disc);
    const rim = mesh(new THREE.TorusGeometry(0.175, 0.02, 10, 48), glossy("#2a2f66", 0.3)); rim.position.y = 0.5; g.add(rim);
    const glow = mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: DOT, color: col, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); glow.position.set(0, 0.5, 0.03); g.add(glow);
    const post = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.33, 12), stand); post.position.y = 0.165; g.add(post);
    const base = mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 24), stand); base.position.y = 0.015; g.add(base); return { g, glow }; };
  const A = one(TARGET_A, -0.45), B2 = one(TARGET_B, 0.45); shadowAll(root); return { root, a: A.g, b: B2.g, glowA: A.glow, glowB: B2.glow };
};

// ---------------------------------------------------------------- an abstract neural pattern with signals
export type Neural = { root: THREE.Group; nodes: THREE.InstancedMesh; pos: THREE.Vector3[]; layer: number[]; edges: [number, number][]; lines: THREE.LineSegments; pulses: THREE.InstancedMesh; signals: THREE.InstancedMesh; base: THREE.Color[] };
const buildNeural = (): Neural => {
  const root = new THREE.Group(), r = rand(5151), pos: THREE.Vector3[] = [], layer: number[] = [], base: THREE.Color[] = [];
  const sizes = [12, 8, 6, 3];
  sizes.forEach((n, L) => { for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * (L ? 0.24 + L * 0.05 : 0.15), x = L * 0.62, z = (r() - 0.5) * 0.25; pos.push(V(x, y + (r() - 0.5) * 0.05, z)); layer.push(L);
    base.push(L === 0 ? wl(SHRIMP12[i]) : new THREE.Color(["#7fe7ff", "#b9a8ff", "#ffd36a"][L - 1])); } });
  const edges: [number, number][] = []; let s0 = 0;
  for (let L = 0; L < sizes.length - 1; L++) { const s1 = s0 + sizes[L]; for (let i = 0; i < sizes[L]; i++) for (let j = 0; j < sizes[L + 1]; j++) if (r() < (L ? 0.7 : 0.38) || j === Math.floor((i / sizes[L]) * sizes[L + 1])) edges.push([s0 + i, s1 + j]); s0 = s1; }
  const nodes = new THREE.InstancedMesh(sphere(0.045, 20, 14), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, fog: false }), pos.length);
  const m = new THREE.Matrix4(); pos.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); nodes.setMatrixAt(i, m); nodes.setColorAt(i, base[i]); }); root.add(nodes);
  const lp: number[] = []; for (const [a, b] of edges) lp.push(pos[a].x, pos[a].y, pos[a].z, pos[b].x, pos[b].y, pos[b].z);
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#9fdcff", transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); root.add(lines);
  const pulses = new THREE.InstancedMesh(sphere(0.022, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, fog: false }), 40); root.add(pulses);
  const signals = new THREE.InstancedMesh(sphere(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, fog: false }), 12 * 4);
  for (let i = 0; i < signals.count; i++) signals.setColorAt(i, wl(SHRIMP12[i % 12]).multiplyScalar(1.4));
  return { root, nodes, pos, layer, edges, lines, pulses, signals, base };
};

// ---------------------------------------------------------------- swirling light ribbons
export type Ribbons = { root: THREE.Group; loops: THREE.Mesh[] };
const buildRibbons = (): Ribbons => {
  const root = new THREE.Group(), loops: THREE.Mesh[] = [], nms = [330, 420, 470, 510, 560, 590, 630, 680];
  nms.forEach((nm, i) => { const pts: THREE.Vector3[] = [], R = 1.0 + 0.12 * i, ph = i * 0.8;
    for (let k = 0; k < 64; k++) { const a = (k / 64) * TAU; pts.push(V(Math.cos(a) * R, 0.25 * Math.sin(2 * a + ph) + i * 0.035, Math.sin(a) * R * 0.85)); }
    const col = wl(nm).multiplyScalar(1.35), m = mesh(tube(pts, 0.025, 0.025, 160, true), new THREE.MeshBasicMaterial({ color: col, toneMapped: false, fog: false, transparent: true, opacity: 0.95 }));
    m.add(mesh(tube(pts, 0.07, 0.07, 160, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })));
    root.add(m); loops.push(m); });
  return { root, loops };
};

// ---------------------------------------------------------------- the world
export type World = SW & { mantis: Mantis; prism: Prism; human: HumanEye; chart3: Chart; chart12: Chart; scanner: Scanner; marks: Marks; polar: Polar; shell: THREE.Group;
  tiles: Pair; targets: Pair; neural: Neural; ribbons: Ribbons };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  const w = buildShrimpWorld(env, renderer), sc = w.scene;
  const mantis = buildMantis(); sc.add(mantis.root);
  const prism = buildPrism(); sc.add(prism.root);
  const human = buildHumanEye(); sc.add(human.root);
  const chart3 = buildHumanChart(); sc.add(chart3.root);
  const chart12 = buildShrimpChart(); sc.add(chart12.root);
  const scanner = buildScanner(); sc.add(scanner.root);
  const marks = buildMarks(); sc.add(marks.root);
  const polar = buildPolar(); sc.add(polar.root);
  const shell = buildShell(); sc.add(shell);
  const tiles = buildTiles(); sc.add(tiles.root);
  const targets = buildTargets(); sc.add(targets.root);
  const neural = buildNeural(); sc.add(neural.root, neural.signals);
  const ribbons = buildRibbons(); sc.add(ribbons.root);
  return Object.assign(w, { mantis, prism, human, chart3, chart12, scanner, marks, polar, shell, tiles, targets, neural, ribbons });
};
export type Name = "mantis" | "prism" | "human" | "chart3" | "chart12" | "scanner" | "marks" | "polar" | "shell" | "tiles" | "targets" | "neural" | "signals" | "ribbons";
/** show the reef / shrimp-film pieces named (mike, helmet, floor, seabed, snow, pod, tank, burrow, sparkles, bubbles, fish, ...) and these */
export const showOnly = (w: World, names: string[]) => {
  shrimpOnly(w, names); const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { mantis: w.mantis.root, prism: w.prism.root, human: w.human.root, chart3: w.chart3.root, chart12: w.chart12.root, scanner: w.scanner.root, marks: w.marks.root,
    polar: w.polar.root, shell: w.shell, tiles: w.tiles.root, targets: w.targets.root, neural: w.neural.root, signals: w.neural.signals, ribbons: w.ribbons.root };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
