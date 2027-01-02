// THE PISTOL SHRIMP'S WORLD. Characters and props of "The Shrimp That Creates Shock Waves!", built once (memo)
// on top of the reef of the jellyfish film (jellyWorld: sand with caustics, rocks, corals, swaying weed, marine
// snow, Mike, a magnifier, bubbles, sparkles) and posed from the frame alone by the shots in shrimp.ts.
//
//   Shrimp   a snapping (pistol) shrimp, Alpheus-like, cartoon proportions but real anatomy: a smooth carapace
//            whose front hoods half cover two round eyes, a short rostrum, two long antennae and two short
//            antennules, a six-segment abdomen with pale bands, a tail fan (telson and four uropods), four pairs
//            of thin walking legs, a SMALL claw on one side and the oversized SNAPPING CLAW on the other: a
//            swollen palm (propodus) with a fixed finger below and a hinged finger (dactyl) on top that cocks
//            open and snaps shut. The plunger on the dactyl's underside fits a socket in the palm, as on the real
//            animal; the jet leaves the claw's tip (the "muzzle").
//   Crab     a small lavender cartoon crab (the prey of shot 9): eyes on stalks, two little claws, six legs,
//            and dizzy stars for "stunned" (no injury shown).
//   Helmet   a clear glass diving helmet (a fishbowl) that fits over Mike, with a teal collar.
//   Physics  the water jet (a scrolling translucent cone with streaming droplets), the cavitation bubble (a
//            glassy vapour sphere), the pressure wave (expanding fresnel shells and rings), the pinpoint flash,
//            and the hot core (a tiny golden glow inside the collapsing bubble).
//   Props    a rocky burrow, a lab tank (glass box with a teal frame) and a cartoon thermometer.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Env } from "./core";
import { emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildWorld as buildReef, showOnly as reefOnly, type World as Reef } from "./jellyWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const shell = (color: THREE.ColorRepresentation, rough = 0.32) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ffd2a8") });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#d6f6ff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const shadowAll = (o: THREE.Object3D, on = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh && !((c as THREE.Mesh).material as THREE.Material).transparent) { (c as THREE.Mesh).castShadow = on; (c as THREE.Mesh).receiveShadow = on; } });
const lumpy = (r: number, seed: number, amt = 0.15) => {
  const g = new THREE.IcosahedronGeometry(r, 4), p = g.attributes.position, rr = rand(seed), ph = [rr() * 6, rr() * 6, rr() * 6];
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + amt * (Math.sin(v.x * 5 + ph[0]) * Math.sin(v.y * 4 + ph[1]) * Math.sin(v.z * 6 + ph[2])); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
/** a tapering tube through points */
const tube = (pts: THREE.Vector3[], r0: number, r1: number, segs = 24) => {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, segs, 1, 8, false), p = g.attributes.position, n = g.attributes.normal;
  // taper: pull each ring toward the curve by its radius at that point
  const ctr = new THREE.Vector3(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) { c.getPointAt(i / segs, ctr); const r = r0 + (r1 - r0) * (i / segs);
    for (let j = 0; j <= 8; j++) { const k = i * 9 + j; nn.fromBufferAttribute(n, k); v.copy(ctr).addScaledVector(nn, r); p.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
};
/** a cylinder from a to b (for leg segments) */
const between = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
  const d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, L, 1);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
};
const dataTex = (w: number, h: number, paint: (d: Uint8Array) => void) => { const d = new Uint8Array(w * h * 4); paint(d); const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
/** soft stripes along v (the jet's length): scroll offset.y */
export const STREAK = dataTex(16, 128, (d) => { const r = rand(8); const ph = Array.from({ length: 16 }, () => r()); for (let y = 0; y < 128; y++) for (let x = 0; x < 16; x++) { const v = Math.max(0, Math.sin((y / 128) * TAU * 3 + ph[x] * 6)) ** 2, w = Math.round(255 * (0.25 + 0.75 * v)); d.set([w, w, w, 255], (y * 16 + x) * 4); } });
export const DOT = dataTex(64, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const rr = Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32, a = Math.max(0, 1 - rr) ** 1.6; d.set([255, 255, 255, Math.round(255 * a)], (y * 64 + x) * 4); } });
/** a fresnel shell: bright at the rim, clear in the middle (pressure fronts, the bubble's skin) */
export const fresnel = (color: THREE.ColorRepresentation, k = 1, pw = 2.2) => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: k } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.FrontSide,
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: `uniform vec3 uC; uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = (0.04 + 0.96 * pow(f, ${pw.toFixed(2)})) * uK; gl_FragColor = vec4(uC * a * 1.4, a); }`,
});

// ---------------------------------------------------------------- THE SHRIMP
const ORANGE = "#ff7a2e", DEEP = "#e2501f", BAND = "#ffe0c2", CLAW = "#ff5a2a";
export type Leg = { a: THREE.Mesh; b: THREE.Mesh; hip: THREE.Vector3; side: number; k: number };
export type Shrimp = { root: THREE.Group; body: THREE.Group; tail: THREE.Group; segs: THREE.Group[]; fan: THREE.Group; claw: THREE.Group; palm: THREE.Group; dactyl: THREE.Group; small: THREE.Group;
  muzzle: THREE.Object3D; eyes: THREE.Group[]; lids: THREE.Mesh[]; antennae: THREE.Group; legs: Leg[]; mats: THREE.Material[] };
export const buildShrimp = (): Shrimp => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.position.y = 0.2;
  const mO = shell(ORANGE), mD = shell(DEEP), mB = shell(BAND, 0.4), mC = shell(CLAW, 0.28), mTip = shell("#fff1e4", 0.3), mats = [mO, mD, mB, mC, mTip];
  // carapace: a smooth, slightly flattened capsule, its front rounded over the eyes (the orbital hoods)
  const cara = mesh(new THREE.CapsuleGeometry(0.13, 0.32, 12, 32), mO); cara.rotation.x = Math.PI / 2; cara.scale.set(0.92, 1, 1.02); cara.position.set(0, 0.02, 0.22); body.add(cara);
  const ridge = mesh(new THREE.CapsuleGeometry(0.035, 0.3, 6, 16), mD); ridge.rotation.x = Math.PI / 2; ridge.position.set(0, 0.135, 0.22); body.add(ridge);
  for (const s of [-1, 1]) { const hood = mesh(sphere(0.085, 32, 20), mO); hood.position.set(0.055 * s, 0.06, 0.47); hood.scale.set(1, 0.85, 1.1); body.add(hood); }
  const rostrum = mesh(new THREE.ConeGeometry(0.025, 0.09, 12), mD); rostrum.rotation.x = Math.PI / 2; rostrum.position.set(0, 0.08, 0.57); body.add(rostrum);
  // eyes: glossy black pupils peeking from under the hoods; the hood's lower lid blinks
  const eyes: THREE.Group[] = [], lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(0.075 * s, 0.09, 0.56); body.add(e); eyes.push(e);
    e.add(mesh(sphere(0.055, 32, 20), glossy("#ffffff", 0.15)));
    const pu = mesh(sphere(0.034, 24, 16), glossy("#121634", 0.1)); pu.position.set(0.008 * s, 0, 0.03); e.add(pu);
    const hl = mesh(sphere(0.012, 12, 8), emissiveGlow("#ffffff", 1)); hl.position.set(0.012 * s + 0.01, 0.018, 0.058); e.add(hl);
    const lid = mesh(sphere(0.054, 32, 16, ), mO); lid.scale.set(1, 1, 1); e.add(lid); lids.push(lid);
  }
  // antennae (long) and antennules (short), sweeping forward and out
  const antennae = new THREE.Group(); antennae.position.set(0, 0.05, 0.52); body.add(antennae);
  const antM = shell("#ffb27a", 0.4);
  for (const s of [-1, 1]) {
    antennae.add(mesh(tube([new THREE.Vector3(0.03 * s, 0, 0), new THREE.Vector3(0.12 * s, 0.1, 0.25), new THREE.Vector3(0.3 * s, 0.22, 0.55), new THREE.Vector3(0.55 * s, 0.2, 0.85), new THREE.Vector3(0.8 * s, 0.1, 1.05)], 0.012, 0.003, 40), antM));
    antennae.add(mesh(tube([new THREE.Vector3(0.02 * s, 0.02, 0), new THREE.Vector3(0.06 * s, 0.12, 0.12), new THREE.Vector3(0.1 * s, 0.22, 0.24), new THREE.Vector3(0.14 * s, 0.26, 0.34)], 0.01, 0.004, 20), antM));
  }
  // abdomen: six segments behind the carapace, each a little smaller, banded; a tail fan at the end
  const tail = new THREE.Group(); tail.position.set(0, 0.0, 0.02); body.add(tail);
  const segs: THREE.Group[] = []; let parent: THREE.Object3D = tail;
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(); g.position.set(0, i ? -0.008 : 0, i ? -0.095 : 0); parent.add(g); segs.push(g);
    const r = 0.125 - i * 0.013, s = mesh(sphere(r, 32, 20), mO); s.scale.set(0.95, 0.9, 0.85); s.position.z = -0.05; g.add(s);
    const band = mesh(new THREE.TorusGeometry(r * 0.9, r * 0.16, 10, 40), mB); band.position.z = -0.09; band.scale.set(0.95, 0.88, 1); g.add(band);
    parent = g;
  }
  const fan = new THREE.Group(); fan.position.set(0, -0.01, -0.13); parent.add(fan);
  const blade = (w: number, l: number, m: THREE.Material) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(w, l * 0.2, w * 0.9, l * 0.9, 0, l); sh.bezierCurveTo(-w * 0.9, l * 0.9, -w, l * 0.2, 0, 0);
    const gg = new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3 }); gg.rotateX(Math.PI / 2); gg.rotateY(Math.PI); return mesh(gg, m); };
  const telson = blade(0.06, 0.2, mO); fan.add(telson);
  for (const [a, m] of [[-0.55, mD], [-0.25, mB], [0.25, mB], [0.55, mD]] as const) { const u = blade(0.055, 0.19, m); u.rotation.y = a; fan.add(u); }
  // walking legs: four pairs, thin and two-jointed, under the carapace
  const legM = shell("#ff9b5a", 0.4), legs: Leg[] = [], legG = new THREE.CylinderGeometry(0.011, 0.009, 1, 8);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = mesh(legG, legM), b = mesh(legG, legM); body.add(a, b); legs.push({ a, b, hip: new THREE.Vector3(0.08 * s, -0.06, 0.36 - k * 0.09), side: s, k }); }
  // the small claw (left): slim, on a thin arm
  const small = new THREE.Group(); small.position.set(-0.1, -0.03, 0.42); body.add(small);
  const sArm = mesh(new THREE.CapsuleGeometry(0.022, 0.16, 6, 12), mO); sArm.rotation.x = Math.PI / 2 - 0.3; sArm.position.set(-0.02, 0.0, 0.08); small.add(sArm);
  const sPalm = mesh(new THREE.CapsuleGeometry(0.035, 0.1, 8, 16), mO); sPalm.rotation.x = Math.PI / 2; sPalm.position.set(-0.03, 0.03, 0.22); small.add(sPalm);
  for (const dy of [0.02, -0.02]) { const fg = mesh(new THREE.ConeGeometry(0.014, 0.08, 10), mTip); fg.rotation.x = Math.PI / 2; fg.position.set(-0.03, 0.03 + dy, 0.32); small.add(fg); }
  // THE SNAPPING CLAW (right): arm, swollen palm, fixed finger below, hinged dactyl above
  const claw = new THREE.Group(); claw.position.set(0.12, -0.03, 0.4); body.add(claw);
  const arm = mesh(new THREE.CapsuleGeometry(0.04, 0.14, 8, 16), mO); arm.rotation.x = Math.PI / 2; arm.position.set(0.02, 0, 0.07); claw.add(arm);
  const wrist = mesh(sphere(0.05, 24, 16), mD); wrist.position.set(0.03, 0, 0.16); claw.add(wrist);
  const palm = new THREE.Group(); palm.position.set(0.04, 0.02, 0.17); claw.add(palm);
  const pm = mesh(sphere(0.12, 48, 32), mC); pm.scale.set(0.82, 0.95, 1.75); pm.position.z = 0.18; palm.add(pm);
  const stripe = mesh(new THREE.TorusGeometry(0.1, 0.012, 10, 48), mTip); stripe.position.z = 0.1; stripe.scale.set(0.82, 0.95, 1); palm.add(stripe);
  const fixed = mesh(tube([new THREE.Vector3(0, -0.04, 0.33), new THREE.Vector3(0, -0.055, 0.42), new THREE.Vector3(0, -0.035, 0.5), new THREE.Vector3(0, 0.0, 0.54)], 0.045, 0.014, 24), mC); palm.add(fixed);
  const fixedTip = mesh(sphere(0.02, 16, 12), mTip); fixedTip.position.set(0, 0.0, 0.54); palm.add(fixedTip);
  const socket = mesh(sphere(0.03, 16, 12), shell("#9a2a10", 0.5)); socket.position.set(0, 0.02, 0.36); palm.add(socket);
  const dactyl = new THREE.Group(); dactyl.position.set(0, 0.075, 0.31); palm.add(dactyl);
  const dm = mesh(tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.03, 0.09), new THREE.Vector3(0, 0.01, 0.18), new THREE.Vector3(0, -0.04, 0.24)], 0.05, 0.016, 24), mC); dactyl.add(dm);
  const dTip = mesh(sphere(0.022, 16, 12), mTip); dTip.position.set(0, -0.04, 0.24); dactyl.add(dTip);
  const plunger = mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.05, 16), mD); plunger.position.set(0, -0.045, 0.05); dactyl.add(plunger);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, -0.01, 0.58); palm.add(muzzle);
  shadowAll(root);
  return { root, body, tail, segs, fan, claw, palm, dactyl, small, muzzle, eyes, lids, antennae, legs, mats };
};
export type ShrimpPose = { open?: number; walk?: number; blink?: number; flick?: number; clawLift?: number; look?: number; bob?: number };
/** open 0 shut .. 1 cocked (about 85 degrees); walk: a phase that steps the legs; flick: the tail fan curls */
export const shrimpPose = (s: Shrimp, f: number, o: ShrimpPose = {}) => {
  const open = Math.max(0, Math.min(1, o.open ?? 0));
  s.dactyl.rotation.x = -1.45 * open;
  s.claw.rotation.set(-0.12 - 0.2 * (o.clawLift ?? 0), -0.06, 0);
  s.small.rotation.set(0.1 * Math.sin(f / 11), 0.15, 0.05 * Math.sin(f / 13));
  s.body.position.y = 0.2 + (o.bob ?? 0.008) * Math.sin(f / 9);
  s.body.rotation.y = (o.look ?? 0) * 0.25;
  const fl = o.flick ?? 0;
  s.segs.forEach((g, i) => { g.rotation.x = 0.06 + 0.03 * Math.sin(f / 14 - i * 0.6) + 0.12 * fl; });
  s.fan.rotation.x = 0.15 + 0.4 * fl + 0.05 * Math.sin(f / 10);
  s.antennae.rotation.set(-0.05 + 0.06 * Math.sin(f / 17), 0.08 * Math.sin(f / 23), 0);
  s.antennae.children.forEach((c, i) => { c.rotation.set(0.05 * Math.sin(f / 7 + i), 0.08 * Math.sin(f / 9 + i * 1.3), 0); });
  const b = Math.max(0, Math.min(1, o.blink ?? 0));
  s.lids.forEach((l) => { l.rotation.x = -1.15 + 2.1 * b; });
  // legs: each foot on the sand (y = -body.y), stepping with the walk phase
  const w = o.walk ?? 0, hipW = new THREE.Vector3(), knee = new THREE.Vector3(), foot = new THREE.Vector3();
  for (const L of s.legs) {
    const ph = w * TAU + L.k * 1.6 + (L.side > 0 ? Math.PI : 0), lift = o.walk !== undefined ? Math.max(0, Math.sin(ph)) * 0.05 : 0, sw = o.walk !== undefined ? Math.cos(ph) * 0.05 : 0;
    hipW.copy(L.hip); foot.set(L.side * 0.24, -s.body.position.y + lift, L.hip.z + 0.02 + sw - (L.k - 1.5) * 0.03);
    knee.copy(hipW).lerp(foot, 0.45); knee.x += L.side * 0.06; knee.y += 0.1;
    between(L.a, hipW, knee); between(L.b, knee, foot);
  }
};
/** the lids are hemispheres over the eye tops: built as full spheres clipped by thetaLength */
const LIDG = new THREE.SphereGeometry(0.061, 32, 16, 0, TAU, 0, Math.PI * 0.5);
export const fixLids = (s: Shrimp) => s.lids.forEach((l) => { l.geometry = LIDG; });

// ---------------------------------------------------------------- THE CRAB (shot 9)
export type Crab = { root: THREE.Group; body: THREE.Group; eyes: THREE.Group[]; pupils: THREE.Mesh[]; claws: THREE.Group[]; legs: { a: THREE.Mesh; b: THREE.Mesh; hip: THREE.Vector3; side: number; k: number }[]; stars: THREE.Group };
export const buildCrab = (): Crab => {
  const root = new THREE.Group(), body = new THREE.Group(); body.position.y = 0.16; root.add(body);
  const m = shell("#9b8cff", 0.3), mL = shell("#c9bfff", 0.35), mD = shell("#6b5ad8", 0.35);
  const sh = mesh(sphere(0.18, 48, 32), m); sh.scale.set(1.25, 0.62, 1); body.add(sh);
  const spots = rand(42); for (let i = 0; i < 7; i++) { const a = spots() * TAU, d = 0.05 + spots() * 0.12, sp = mesh(sphere(0.022, 12, 8), mL); sp.position.set(Math.cos(a) * d * 1.2, 0.1 - d * 0.25, Math.sin(a) * d); sp.scale.y = 0.4; body.add(sp); }
  const eyes: THREE.Group[] = [], pupils: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const st = mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.12, 10), mD); st.position.set(0.06 * s, 0.13, 0.11); body.add(st);
    const e = new THREE.Group(); e.position.set(0.06 * s, 0.2, 0.11); body.add(e); eyes.push(e);
    e.add(mesh(sphere(0.042, 24, 16), glossy("#ffffff", 0.15)));
    const p = mesh(sphere(0.022, 16, 12), glossy("#141a3c", 0.1)); p.position.z = 0.03; e.add(p); pupils.push(p);
  }
  const smile = mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 24, Math.PI), glossy("#3a2a8a", 0.3)); smile.rotation.z = Math.PI; smile.position.set(0, 0.03, 0.175); body.add(smile);
  const claws: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); c.position.set(0.17 * s, 0.0, 0.1); body.add(c); claws.push(c);
    const a = mesh(new THREE.CapsuleGeometry(0.022, 0.08, 6, 12), m); a.rotation.z = Math.PI / 2; a.position.x = 0.05 * s; c.add(a);
    const p = mesh(sphere(0.05, 24, 16), m); p.scale.set(1, 0.8, 1.2); p.position.set(0.11 * s, 0.03, 0.05); c.add(p);
    const fgr = mesh(new THREE.ConeGeometry(0.018, 0.06, 10), mL); fgr.rotation.x = Math.PI / 2; fgr.position.set(0.11 * s, 0.05, 0.11); c.add(fgr);
  }
  const legs: Crab["legs"] = [], lg = new THREE.CylinderGeometry(0.014, 0.01, 1, 8);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = mesh(lg, m), b = mesh(lg, m); body.add(a, b); legs.push({ a, b, hip: new THREE.Vector3(0.16 * s, -0.03, 0.02 - k * 0.07), side: s, k }); }
  // dizzy stars: three small yellow stars that orbit over the head when stunned
  const stars = new THREE.Group(); stars.position.set(0, 0.32, 0.05); body.add(stars);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.PI / 2, r = i % 2 ? 0.018 : 0.045; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) star.lineTo(x, y); else star.moveTo(x, y); }
  const sg = new THREE.ExtrudeGeometry(star, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 }); sg.center();
  for (let i = 0; i < 3; i++) { const s = mesh(sg, emissiveGlow("#ffd23f", 0.9)); stars.add(s); }
  shadowAll(root);
  return { root, body, eyes, pupils, claws, legs, stars };
};
export const crabPose = (c: Crab, f: number, o: { walk?: number; stun?: number; wave?: number } = {}) => {
  const stun = Math.max(0, Math.min(1, o.stun ?? 0)), w = o.walk;
  c.body.position.y = 0.16 + (w !== undefined ? 0.012 * Math.abs(Math.sin(w * TAU * 2)) : 0.006 * Math.sin(f / 10)) - 0.03 * stun;
  c.body.rotation.z = 0.08 * stun * Math.sin(f / 4);
  c.claws.forEach((cl, i) => { cl.rotation.z = (i ? -1 : 1) * (0.2 * Math.sin(f / 8 + i) * (1 - stun) - 0.25 * stun); cl.rotation.x = -0.15 * (o.wave ?? 0); });
  c.eyes.forEach((e, i) => { e.rotation.z = stun * 0.3 * (i ? 1 : -1); e.scale.set(1, 1 - 0.55 * stun, 1); });
  c.pupils.forEach((p, i) => { const sp = stun * 0.012; p.position.set(Math.cos(f / 3 + i * Math.PI) * sp, Math.sin(f / 3 + i * Math.PI) * sp, 0.03); });
  c.stars.visible = stun > 0.02;
  c.stars.children.forEach((s, i) => { const a = f / 7 + (i / 3) * TAU; s.position.set(Math.cos(a) * 0.12, 0.02 * Math.sin(a * 2), Math.sin(a) * 0.12); s.scale.setScalar(stun); s.rotation.set(0, -a, f / 5); });
  const hip = new THREE.Vector3(), knee = new THREE.Vector3(), foot = new THREE.Vector3();
  for (const L of c.legs) {
    const ph = (w ?? 0) * TAU * 2 + L.k * 2.1 + (L.side > 0 ? Math.PI : 0), lift = w !== undefined ? Math.max(0, Math.sin(ph)) * 0.04 : 0;
    hip.copy(L.hip); foot.set(L.side * (0.34 + 0.04 * stun), -c.body.position.y + lift, L.hip.z - 0.04 + L.k * -0.02); knee.copy(hip).lerp(foot, 0.4); knee.y += 0.1;
    between(L.a, hip, knee); between(L.b, knee, foot);
  }
};

// ---------------------------------------------------------------- Mike's diving helmet
export type Helmet = { root: THREE.Group; glass: THREE.Mesh; shine: THREE.Mesh };
const buildHelmet = (): Helmet => {
  const root = new THREE.Group();
  // a bubble helmet round the whole robot: open only at the bottom, where a small collar rings his feet
  const C0 = 0.08, R = 0.64, yc = -0.5, th = Math.acos((yc - C0) / R), rr = Math.sqrt(R * R - (yc - C0) ** 2);
  const glass = mesh(new THREE.SphereGeometry(R, 64, 40, 0, TAU, 0, th), glassMat(0.12, "#dff8ff")); glass.position.y = C0; root.add(glass);
  const rim = mesh(new THREE.SphereGeometry(R + 0.003, 64, 40, 0, TAU, 0, th), fresnel("#bff4ff", 0.5, 3.0)); rim.position.y = C0; root.add(rim);
  const collar = mesh(new THREE.TorusGeometry(rr, 0.035, 14, 64), glossy("#0f8f86", 0.25)); collar.rotation.x = Math.PI / 2; collar.position.y = yc; root.add(collar);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, b = mesh(sphere(0.016, 12, 8), metal("#ffd23f", 0.2)); b.position.set(Math.cos(a) * rr, yc + 0.03, Math.sin(a) * rr); root.add(b); }
  const shine = mesh(new THREE.RingGeometry(0.44, 0.5, 48, 1, 0.5, 0.9), halo("#ffffff", 0.2)); shine.position.set(0, C0, 0); root.add(shine); shine.userData.bill = true;
  return { root, glass, shine };
};

// ---------------------------------------------------------------- the physics pieces
export type Jet = { root: THREE.Group; cone: THREE.Mesh; core: THREE.Mesh; mat: THREE.MeshBasicMaterial; drops: THREE.InstancedMesh; low: THREE.Mesh };
const NDROP = 70;
export const buildJet = (): Jet => {
  const root = new THREE.Group();
  const cg = new THREE.CylinderGeometry(0.11, 0.035, 1, 32, 1, true); cg.translate(0, 0.5, 0); cg.rotateX(Math.PI / 2);   // base at 0, along +z
  const mat = new THREE.MeshBasicMaterial({ color: "#3fb0ff", map: STREAK, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false });
  const cone = mesh(cg, mat); root.add(cone);
  const kg = new THREE.CylinderGeometry(0.05, 0.02, 1, 24, 1, true); kg.translate(0, 0.5, 0); kg.rotateX(Math.PI / 2);
  const core = mesh(kg, new THREE.MeshBasicMaterial({ color: "#b8ecff", map: STREAK, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, fog: false })); root.add(core);
  const drops = new THREE.InstancedMesh(sphere(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: "#d6f4ff", transparent: true, opacity: 0.7, toneMapped: false }), NDROP); root.add(drops);
  drops.userData.seeds = (() => { const r = rand(31); return Array.from({ length: NDROP }, () => [r(), r(), r(), r()]); })();
  // the low-pressure zone: a soft violet haze round the jet's throat (scale/opacity set per shot)
  const low = mesh(sphere(1, 32, 20), new THREE.MeshBasicMaterial({ color: "#7a5cff", transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); root.add(low);
  return { root, cone, core, mat, drops, low };
};
/** lay the jet out: length L (world units in jet space), k 0..1 strength, flow phase from the frame */
export const setJet = (j: Jet, f: number, L: number, k: number) => {
  j.root.visible = k > 0.001 && L > 0.001;
  j.cone.scale.set(1, 1, Math.max(0.001, L)); j.core.scale.set(1, 1, Math.max(0.001, L * 0.9));
  j.mat.opacity = 0.5 * k; (j.core.material as THREE.MeshBasicMaterial).opacity = 0.4 * k;
  STREAK.offset.set(0, -f * 0.09);
  const seeds = j.drops.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < NDROP; i++) { const [a, b, c, d] = seeds[i], t = (a + f * (0.03 + 0.03 * b)) % 1, z = t * L, rr = (0.02 + 0.07 * t) * Math.sqrt(c);
    p.set(Math.cos(d * TAU) * rr, Math.sin(d * TAU) * rr, z); s.setScalar(k * (0.6 + 0.8 * b) * Math.min(1, (1 - t) * 6)); m.compose(p, q, s); j.drops.setMatrixAt(i, m); }
  j.drops.instanceMatrix.needsUpdate = true;
};
export type Bubble = { root: THREE.Group; skin: THREE.Mesh; rim: THREE.Mesh; glow: THREE.Mesh; core: THREE.Mesh; coreGlow: THREE.Mesh; flash: THREE.Group; flashStar: THREE.Mesh; flashGlow: THREE.Mesh };
export const buildBubble = (): Bubble => {
  const root = new THREE.Group();
  const skin = mesh(sphere(1, 64, 40), new THREE.MeshPhysicalMaterial({ color: "#e6fbff", roughness: 0.02, metalness: 0, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.8, iridescenceIOR: 1.3, depthWrite: false, envMapIntensity: 1.6 })); root.add(skin);
  const rim = mesh(sphere(1.005, 64, 40), fresnel("#aef0ff", 0.9, 2.4)); root.add(rim);
  const glow = mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: DOT, color: "#8fe6ff", transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); glow.userData.bill = true; root.add(glow);
  const hl = mesh(sphere(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7, toneMapped: false })); hl.position.set(-0.42, 0.48, 0.62); hl.scale.set(1, 0.55, 0.3); root.add(hl);
  // the hot core: a tiny golden glow at the centre (shot 8)
  const core = mesh(sphere(0.12, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd46a").multiplyScalar(1.6), toneMapped: false })); root.add(core);
  const coreGlow = mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: DOT, color: "#ffb43a", transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); coreGlow.userData.bill = true; core.add(coreGlow);
  // the flash: a pinpoint star with a short-lived glow (scaled per frame; zero most of the time)
  const flash = new THREE.Group(); root.add(flash);
  const st = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? 0.05 : (i % 4 ? 0.35 : 0.8); const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) st.lineTo(x, y); else st.moveTo(x, y); }
  const flashStar = mesh(new THREE.ShapeGeometry(st), new THREE.MeshBasicMaterial({ color: "#fffbe8", transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); flashStar.userData.bill = true; flash.add(flashStar);
  const flashGlow = mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: DOT, color: "#bfe8ff", transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); flashGlow.userData.bill = true; flash.add(flashGlow);
  return { root, skin, rim, glow, core, coreGlow, flash, flashStar, flashGlow };
};
/** the bubble at radius r (0 hides it); heat 0..1 lights the core; flash 0..1 the pinpoint */
export const setBubble = (b: Bubble, r: number, o: { heat?: number; flash?: number; wobble?: number; f?: number } = {}) => {
  b.root.visible = r > 0.002 || (o.flash ?? 0) > 0.01;
  const wb = (o.wobble ?? 0) * Math.sin((o.f ?? 0) / 2.2);
  b.skin.visible = b.rim.visible = b.glow.visible = r > 0.002;
  b.skin.scale.set(r * (1 + 0.05 * wb), r * (1 - 0.05 * wb), r); b.rim.scale.copy(b.skin.scale); b.glow.scale.setScalar(Math.max(0.001, r));
  b.root.children[3].scale.set(r, r * 0.55, r * 0.3); b.root.children[3].position.set(-0.42 * r, 0.48 * r, 0.62 * r); b.root.children[3].visible = r > 0.05;
  const h = o.heat ?? 0; b.core.visible = h > 0.01; b.core.scale.setScalar(Math.max(0.001, h) * Math.max(0.25, Math.min(1, r * 1.5)));
  const fl = o.flash ?? 0; b.flash.visible = fl > 0.01; b.flash.scale.setScalar(Math.max(0.001, fl));
};
export type Wave = { root: THREE.Group; shells: THREE.Mesh[]; rings: THREE.Mesh[] };
const NWAVE = 4;
export const buildWave = (): Wave => {
  const root = new THREE.Group(), shells: THREE.Mesh[] = [], rings: THREE.Mesh[] = [];
  for (let i = 0; i < NWAVE; i++) {
    const s = mesh(sphere(1, 64, 40), fresnel("#9feaff", 1, 3.2)); root.add(s); shells.push(s);
    const r = mesh(new THREE.RingGeometry(0.97, 1, 128), new THREE.MeshBasicMaterial({ color: "#dffbff", transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false })); r.userData.bill = true; root.add(r); rings.push(r);
  }
  return { root, shells, rings };
};
/** pressure fronts leaving the centre: t = time since the collapse (frames); speed in units per frame; maxR fades them out */
export const setWave = (wv: Wave, t: number, o: { speed?: number; gap?: number; maxR?: number; k?: number; n?: number } = {}) => {
  const sp = o.speed ?? 0.06, gap = o.gap ?? 7, maxR = o.maxR ?? 3, k = o.k ?? 1, n = o.n ?? NWAVE;
  wv.root.visible = t >= 0 && k > 0;
  for (let i = 0; i < NWAVE; i++) {
    const ti = t - i * gap, R = Math.max(0.001, ti * sp), on = i < n && ti > 0 && R < maxR, fade = on ? (1 - R / maxR) ** 1.3 * Math.min(1, ti / 3) : 0;
    wv.shells[i].visible = wv.rings[i].visible = on;
    wv.shells[i].scale.setScalar(R); wv.rings[i].scale.setScalar(R);
    (wv.shells[i].material as THREE.ShaderMaterial).uniforms.uK.value = 0.85 * fade * k * (i ? 0.6 : 1);
    (wv.rings[i].material as THREE.MeshBasicMaterial).opacity = 0.75 * fade * k * (i ? 0.55 : 1);
  }
};

// ---------------------------------------------------------------- props
export const buildBurrow = (): THREE.Group => {
  const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: "#a7896a", roughness: 0.85, sheen: 0.4, sheenColor: new THREE.Color("#e8cfa8") }), m2 = new THREE.MeshPhysicalMaterial({ color: "#8f86b8", roughness: 0.85, sheen: 0.3, sheenColor: new THREE.Color("#c9c2ee") });
  const parts: [number, number, number, number, number, number, number][] = [[-0.55, 0.22, 0, 0.42, 0.45, 0.45, 0], [0.55, 0.22, 0.02, 0.45, 0.48, 0.45, 1], [0, 0.6, -0.04, 0.8, 0.3, 0.48, 0], [-0.25, 0.12, -0.38, 0.5, 0.3, 0.35, 1], [0.35, 0.1, -0.42, 0.45, 0.26, 0.35, 0]];
  parts.forEach(([x, y, z, sx, sy, sz, k], i) => { const r = mesh(lumpy(1, 700 + i, 0.16), k ? m2 : m); r.position.set(x, y, z); r.scale.set(sx, sy, sz); g.add(r); });
  const hole = mesh(sphere(0.34, 32, 20), new THREE.MeshBasicMaterial({ color: "#1a1430" })); hole.scale.set(1, 0.75, 0.32); hole.position.set(0, 0.28, -0.05); g.add(hole);
  const sponge = mesh(lumpy(0.2, 88, 0.25), glossy("#ffb347", 0.55)); sponge.scale.set(1, 0.7, 0.9); sponge.position.set(0.62, 0.62, 0.1); g.add(sponge);
  const anemone = new THREE.Group(); anemone.position.set(-0.6, 0.55, 0.15); g.add(anemone);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, t = mesh(new THREE.CapsuleGeometry(0.02, 0.12, 4, 8), glossy("#ff6f91", 0.4)); t.position.set(Math.cos(a) * 0.05, 0.07, Math.sin(a) * 0.05); t.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); anemone.add(t); }
  shadowAll(g); return g;
};
export type Tank = { root: THREE.Group; glass: THREE.Mesh };
const buildTank = (): Tank => {
  const root = new THREE.Group(), W = 2.6, H = 1.7, D = 1.3;
  const glass = mesh(new THREE.BoxGeometry(W, H, D), glassMat(0.1, "#cfefff")); glass.position.y = H / 2 + 0.1; root.add(glass);
  const fm = glossy("#17b8ab", 0.25), e = 0.045;
  for (const [sx, sy, sz, x, y, z] of [[W, e, e, 0, 0, 1], [W, e, e, 0, 1, 1], [W, e, e, 0, 0, -1], [W, e, e, 0, 1, -1], [e, H, e, 1, 0.5, 1], [e, H, e, -1, 0.5, 1], [e, H, e, 1, 0.5, -1], [e, H, e, -1, 0.5, -1], [e, e, D, 1, 0, 0], [e, e, D, -1, 0, 0], [e, e, D, 1, 1, 0], [e, e, D, -1, 1, 0]] as const) {
    const b = mesh(new THREE.BoxGeometry(sx + e, sy + e, sz + e), fm); b.position.set((x * W) / 2, 0.1 + y * H, (z * D) / 2); root.add(b);
  }
  const base = mesh(new RoundedBoxGeometry(W + 0.2, 0.12, D + 0.2, 4, 0.04), glossy("#e9eef7", 0.3)); base.position.y = 0.04; root.add(base);
  const light = mesh(new RoundedBoxGeometry(0.5, 0.05, 0.08, 3, 0.02), emissiveGlow("#7fe7ff", 1.2)); light.position.set(0, 0.07, D / 2 + 0.11); root.add(light);
  shadowAll(root); return { root, glass };
};
export type Thermo = { root: THREE.Group; level: THREE.Mesh; bulbGlow: THREE.Mesh };
const buildThermo = (): Thermo => {
  const root = new THREE.Group();
  const tubeG = mesh(new THREE.CapsuleGeometry(0.07, 0.9, 8, 24), glassMat(0.25, "#f2fbff")); tubeG.position.y = 0.62; root.add(tubeG);
  const bulb = mesh(sphere(0.13, 32, 20), new THREE.MeshPhysicalMaterial({ color: "#ff5a2a", roughness: 0.15, clearcoat: 1, emissive: new THREE.Color("#ff6a1a"), emissiveIntensity: 0.6 })); bulb.position.y = 0.1; root.add(bulb);
  const lg = new THREE.CylinderGeometry(0.038, 0.038, 1, 16); lg.translate(0, 0.5, 0);
  const level = mesh(lg, new THREE.MeshPhysicalMaterial({ color: "#ff6a2a", roughness: 0.2, emissive: new THREE.Color("#ff8a2a"), emissiveIntensity: 0.6 })); level.position.y = 0.18; root.add(level);
  for (let i = 0; i < 7; i++) { const t = mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), glossy("#16205a", 0.4)); t.position.set(0.09, 0.3 + i * 0.12, 0.03); root.add(t); }
  const bulbGlow = mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: DOT, color: "#ffb43a", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); bulbGlow.userData.bill = true; bulbGlow.position.y = 0.1; root.add(bulbGlow);
  return { root, level, bulbGlow };
};

// ---------------------------------------------------------------- the world
export type World = Reef & { shrimp: Shrimp; shrimp2: Shrimp; crab: Crab; helmet: Helmet; jet: Jet; bubble: Bubble; wave: Wave; burrow: THREE.Group; tank: Tank; thermo: Thermo; dark: THREE.Mesh };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  const reef = buildReef(env, renderer), sc = reef.scene;
  const shrimp = buildShrimp(); fixLids(shrimp); sc.add(shrimp.root);
  const shrimp2 = buildShrimp(); fixLids(shrimp2); sc.add(shrimp2.root);
  const crab = buildCrab(); sc.add(crab.root);
  const helmet = buildHelmet(); reef.mike.ballHead.add(helmet.root);
  const jet = buildJet(); sc.add(jet.root);
  const bubble = buildBubble(); sc.add(bubble.root);
  const wave = buildWave(); sc.add(wave.root);
  const burrow = buildBurrow(); sc.add(burrow);
  const tank = buildTank(); sc.add(tank.root);
  const thermo = buildThermo(); sc.add(thermo.root);
  // a dark backdrop sphere for the "lab" macro shots (so the reef fog doesn't wash them)
  const dark = mesh(sphere(40, 32, 16), new THREE.MeshBasicMaterial({ color: "#061a3a", side: THREE.BackSide, fog: false })); sc.add(dark);
  return Object.assign(reef, { shrimp, shrimp2, crab, helmet, jet, bubble, wave, burrow, tank, thermo, dark });
};
export type Name = "shrimp" | "shrimp2" | "crab" | "helmet" | "jet" | "bubble" | "wave" | "burrow" | "tank" | "thermo" | "dark";
/** show the reef pieces named (jellyWorld names: mike, floor, seabed, snow, magnifier, fish, sparkles, bubbles, ...) and these */
export const showOnly = (w: World, names: string[]) => {
  reefOnly(w, names); const on = new Set(names);
  const objs: Record<Name, THREE.Object3D> = { shrimp: w.shrimp.root, shrimp2: w.shrimp2.root, crab: w.crab.root, helmet: w.helmet.root, jet: w.jet.root, bubble: w.bubble.root, wave: w.wave.root, burrow: w.burrow, tank: w.tank.root, thermo: w.thermo.root, dark: w.dark };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
};
