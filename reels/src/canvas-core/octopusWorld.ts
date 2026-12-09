// THE OCTOPUS'S WORLD. Characters, animals and props of "An Octopus Has Three Hearts and Blue Blood!",
// built once (memo) on top of the reef of the jellyfish film (jellyWorld: sand with caustics, rocks,
// corals, swaying weed, marine snow, Mike, his glass pod, a magnifier, bubbles, sparkles) and posed from
// the frame alone by the shots in octopus.ts.
//
//   Octopus    a friendly rust-orange common octopus (Octopus vulgaris-like), cartoon proportions but real
//              anatomy: a soft egg-shaped MANTLE behind the head, the head with two raised eyes whose pupils
//              are horizontal bars, a SIPHON (funnel) on the side, a web joining the arm bases round the mouth,
//              and EXACTLY EIGHT arms that taper to fine tips, each with two rows of pale suckers on its
//              underside. The arms are live tubes: every frame each arm's spine is laid out from a handful of
//              pose numbers (droop, curl, sway, length), so the octopus can sit, unfurl, glide and wave.
//   Ghost      the same octopus in pale glass: the "abstract educational overlay" of the brief. Inside it,
//              at their real places: two GILLS in the mantle, a BRANCHIAL HEART at the base of each, and the
//              SYSTEMIC HEART between them; flow particles run body -> branchial hearts -> gills -> systemic
//              heart -> body and arms, pale before the gills, blue after them.
//   Props      glossy heart icons, a blue droplet, a rocky den, a lab bench with two sealed vials (red, blue),
//              abstract iron and copper "carrier" models, simplified protein blobs and paired oxygen particles.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Env } from "./core";
import { emissiveGlow } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildWorld as buildReef, showOnly as reefOnly, type World as Reef } from "./jellyWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const skin = (color: THREE.ColorRepresentation) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ffc9a0") });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const shadowAll = (o: THREE.Object3D, on = true) => o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { (c as THREE.Mesh).castShadow = on; (c as THREE.Mesh).receiveShadow = on; } });
const lumpy = (r: number, seed: number, amt = 0.15) => {
  const g = new THREE.IcosahedronGeometry(r, 4), p = g.attributes.position, rr = rand(seed), ph = [rr() * 6, rr() * 6, rr() * 6];
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + amt * (Math.sin(v.x * 5 + ph[0]) * Math.sin(v.y * 4 + ph[1]) * Math.sin(v.z * 6 + ph[2])); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};

// ---------------------------------------------------------------- icons
const heartShape = () => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.1, -0.38, -0.55, -0.1, -0.52, 0.17); s.bezierCurveTo(-0.5, 0.45, -0.12, 0.52, 0, 0.27); s.bezierCurveTo(0.12, 0.52, 0.5, 0.45, 0.52, 0.17); s.bezierCurveTo(0.55, -0.1, 0.1, -0.38, 0, -0.5); return s; };
const HEART_GEO = (() => { const g = new THREE.ExtrudeGeometry(heartShape(), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 6, curveSegments: 24 }); g.center(); g.computeVertexNormals(); return g; })();
export type Heart = { root: THREE.Group; mat: THREE.MeshPhysicalMaterial; glow: THREE.Mesh };
export const makeHeart = (color = "#ff3d5e", glow = "#ff7a9a"): Heart => {
  const root = new THREE.Group(), mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, emissive: new THREE.Color(color), emissiveIntensity: 0.35 });
  root.add(mesh(HEART_GEO, mat)); const gl = mesh(new THREE.PlaneGeometry(2.2, 2.2), halo(glow, 0.0)); (gl.material as THREE.MeshBasicMaterial).map = DOT; gl.renderOrder = 2; root.add(gl);
  return { root, mat, glow: gl };
};
const DOT = (() => { const s = 64, d = new Uint8Array(s * s * 4); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const r = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2), a = Math.max(0, 1 - r) ** 1.8; d.set([255, 255, 255, Math.round(255 * a)], (y * s + x) * 4); } const t = new THREE.DataTexture(d, s, s, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const dropGeo = () => { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * Math.PI; pts.push(new THREE.Vector2(Math.sin(a) * 0.32 * (1 - 0.95 * (1 - t) ** 2.4) , -Math.cos(a) * 0.36 + (1 - t) ** 3 * 0.32)); } return new THREE.LatheGeometry(pts, 48); };

// ---------------------------------------------------------------- the octopus
export type ArmPose = { droop: number; curl: number; sway: number; len: number; lift?: number; side?: number };
export type Octopus = { root: THREE.Group; body: THREE.Group; arms: THREE.Mesh[]; suckers: THREE.InstancedMesh; spines: THREE.Vector3[][]; mats: THREE.Material[];
  eyes: THREE.Group[]; set: (f: number, poses: ArmPose[], o?: { blink?: number; look?: number; ground?: boolean }) => void };
const NS = 30, RING = 12, SUCK = 11;
const ARM_BASE_R = 0.27, ARM_Y = 0.3, ARM_LEN = 1.35;
/** the spine of arm k: a curve from its base on the web, laid out from the pose numbers */
const spineOf = (k: number, p: ArmPose, f: number, out: THREE.Vector3[], ground = false) => {
  const th = ((k + 0.5) / 8) * TAU, R = new THREE.Vector3(Math.cos(th), 0, Math.sin(th)), U = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3().crossVectors(R, U);
  const pos = new THREE.Vector3(R.x * ARM_BASE_R, ARM_Y, R.z * ARM_BASE_R), ds = (ARM_LEN * p.len) / (NS - 1), d = new THREE.Vector3();
  for (let i = 0; i < NS; i++) {
    const s = i / (NS - 1);
    if (ground) pos.y = Math.max(pos.y, radiusAt(s) * 0.85);
    out[i].copy(pos);
    const phi = p.droop + p.curl * s ** 1.6 + (p.lift ?? 0) * (1 - s), psi = (p.side ?? 0) + p.sway * Math.sin(f / 17 + k * 1.3 + s * 3.2) * s;
    d.copy(R).multiplyScalar(Math.cos(phi) * Math.cos(psi)).addScaledVector(U, -Math.sin(phi) * Math.cos(psi)).addScaledVector(S, Math.sin(psi));
    pos.addScaledVector(d, ds);
  }
};
const radiusAt = (s: number) => 0.1 * (1 - s) ** 0.9 + 0.012;
export const makeOctopus = (o: { ghost?: boolean } = {}): Octopus => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const ghost = !!o.ghost;
  const skinM = ghost ? new THREE.MeshPhysicalMaterial({ color: "#ffd2b8", roughness: 0.15, transparent: true, opacity: 0.3, depthWrite: false, clearcoat: 1, emissive: new THREE.Color("#ff9a6a"), emissiveIntensity: 0.2, side: THREE.DoubleSide }) : skin("#e2672e");
  const paleM = ghost ? skinM : skin("#f2a46a"), suckM = ghost ? new THREE.MeshBasicMaterial({ color: "#ffe2cc", transparent: true, opacity: 0.25, depthWrite: false }) : skin("#f7d6b8");
  const mats: THREE.Material[] = [skinM, paleM, suckM];
  // mantle: the soft sac behind and above the head (the octopus's "big head" is really its body)
  const mantle = mesh(sphere(0.5, 64, 48), skinM); mantle.scale.set(0.95, 1.25, 1.0); mantle.position.set(0, 1.0, -0.28); mantle.rotation.x = -0.45; body.add(mantle);
  const head = mesh(sphere(0.38, 64, 48), skinM); head.scale.set(1.05, 0.9, 1); head.position.set(0, 0.56, 0.06); body.add(head);
  const web = mesh(sphere(0.36, 48, 24), skinM); web.scale.set(1, 0.42, 1); web.position.set(0, 0.33, 0); body.add(web);
  // a few paler skin bumps on the mantle
  if (!ghost) { const r = rand(5); for (let i = 0; i < 16; i++) { const a = r() * TAU, b = 0.2 + r() * 1.2, sp = mesh(sphere(0.035 + r() * 0.03, 16, 12), paleM); sp.position.set(Math.sin(b) * Math.cos(a) * 0.47, 1.0 + Math.cos(b) * 0.6, -0.28 + Math.sin(b) * Math.sin(a) * 0.5); sp.scale.y = 0.5; body.add(sp); } }
  // siphon (funnel) on the left side, below the eye
  const siph = mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.2, 20, 1, true), skinM); siph.position.set(-0.36, 0.5, -0.02); siph.rotation.z = 1.2; body.add(siph);
  // eyes: raised bumps with big glossy eyes; the pupil is a horizontal bar, as in real octopuses
  const eyes: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(sx * 0.22, 0.7, 0.24); e.rotation.y = sx * 0.35; body.add(e);
    { const bump = mesh(sphere(0.12, 32, 24), skinM); bump.position.z = -0.03; e.add(bump); }
    const ball = mesh(sphere(0.115, 40, 30), ghost ? new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6 }) : glossy("#fffaf0", 0.1)); ball.position.z = 0.07; e.add(ball);
    const pupil = mesh(new RoundedBoxGeometry(0.11, 0.05, 0.03, 3, 0.02), glossy("#1a1430", 0.1)); pupil.position.set(0, -0.005, 0.178); pupil.name = "pupil"; e.add(pupil);
    const hl = mesh(sphere(0.022, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" })); hl.position.set(-0.035, 0.04, 0.183); e.add(hl);
    const lid = mesh(sphere(0.14, 32, 16, ), skinM); lid.scale.set(1.05, 0.35, 1.05); lid.position.set(0, 0.17, 0.0); lid.name = "lid"; e.add(lid);
    if (ghost) e.visible = false;
    eyes.push(e);
  }
  // eight arms: live tubes
  const arms: THREE.Mesh[] = [], spines: THREE.Vector3[][] = [];
  for (let k = 0; k < 8; k++) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(NS * RING * 3), idx: number[] = [];
    for (let i = 0; i < NS - 1; i++) for (let j = 0; j < RING; j++) { const a = i * RING + j, b = i * RING + ((j + 1) % RING), c = (i + 1) * RING + j, d = (i + 1) * RING + ((j + 1) % RING); idx.push(a, c, b, b, c, d); }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = mesh(g, skinM); m.frustumCulled = false; body.add(m); arms.push(m); spines.push(Array.from({ length: NS }, () => new THREE.Vector3()));
  }
  const suckers = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.8, 0.5, 14), suckM, 8 * SUCK * 2); suckers.frustumCulled = false; body.add(suckers);
  if (!ghost) shadowAll(root); else { shadowAll(root, false); root.traverse((c) => { (c as THREE.Mesh).renderOrder = 3; }); }
  const tmpT = new THREE.Vector3(), tmpN = new THREE.Vector3(), tmpB = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UPV = new THREE.Vector3(0, 1, 0), SC = new THREE.Vector3();
  const set = (f: number, poses: ArmPose[], oo: { blink?: number; look?: number; ground?: boolean } = {}) => {
    let si = 0;
    for (let k = 0; k < 8; k++) {
      const sp = spines[k]; spineOf(k, poses[k], f, sp, !!oo.ground);
      const th = ((k + 0.5) / 8) * TAU, side = new THREE.Vector3(Math.cos(th), 0, Math.sin(th)).cross(UPV), attr = arms[k].geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < NS; i++) {
        const a = sp[Math.max(0, i - 1)], b = sp[Math.min(NS - 1, i + 1)]; tmpT.subVectors(b, a).normalize();
        tmpB.copy(side).addScaledVector(tmpT, -side.dot(tmpT)).normalize(); tmpN.crossVectors(tmpB, tmpT).normalize();   // tmpN: the arm's "top" (away from the suckers)
        const r = radiusAt(i / (NS - 1));
        for (let j = 0; j < RING; j++) { const an = (j / RING) * TAU, cx = Math.cos(an) * r, cy = Math.sin(an) * r * 0.85; attr.setXYZ(i * RING + j, sp[i].x + tmpB.x * cx + tmpN.x * cy, sp[i].y + tmpB.y * cx + tmpN.y * cy, sp[i].z + tmpB.z * cx + tmpN.z * cy); }
        if (i >= 2 && i < NS - 3 && (i - 2) % 2 === 0 && si < 8 * SUCK * 2 - 1) for (const sd of [-1, 1]) {   // two rows of suckers on the underside
          const rr = r * 0.36; tmpN.negate();
          const p = new THREE.Vector3().copy(sp[i]).addScaledVector(tmpN, r * 0.8).addScaledVector(tmpB, sd * r * 0.45);
          Q.setFromUnitVectors(UPV, tmpN); M4.compose(p, Q, SC.set(rr, rr * 0.9, rr)); suckers.setMatrixAt(si++, M4); tmpN.negate();
        }
      }
      attr.needsUpdate = true; arms[k].geometry.computeVertexNormals(); arms[k].geometry.computeBoundingSphere();
    }
    for (; si < 8 * SUCK * 2; si++) { M4.makeScale(0, 0, 0); suckers.setMatrixAt(si, M4); }
    suckers.instanceMatrix.needsUpdate = true;
    const bl = oo.blink ?? 0, lk = oo.look ?? 0;
    for (const e of eyes) { const lid = e.getObjectByName("lid")!, pu = e.getObjectByName("pupil")!; lid.position.y = 0.17 - 0.15 * bl; lid.scale.y = 0.35 + 0.65 * bl; pu.position.x = lk * 0.04; }
  };
  return { root, body, arms, suckers, spines, mats, eyes, set };
};
/** a few ready-made arm poses */
export const POSE = {
  sit: (k: number, f: number): ArmPose => ({ droop: 0.75, curl: -2.6 - 0.3 * Math.sin(k * 2.1), sway: 0.25, len: 1, side: 0.08 * Math.sin(k * 1.7 + f / 40) }),
  tuck: (k: number): ArmPose => ({ droop: 1.2, curl: 2.6, sway: 0.1, len: 0.55 }),
  glide: (k: number, f: number): ArmPose => ({ droop: 1.5, curl: -0.3 + 0.25 * Math.sin(f / 9 + k), sway: 0.3, len: 1.05, side: 0.12 * Math.cos(((k + 0.5) / 8) * TAU) }),
  wave: (k: number, f: number): ArmPose => ({ droop: -0.9, curl: -1.4 + 0.6 * Math.sin(f / 4), sway: 0.15, len: 1 }),
  spread: (k: number, f: number): ArmPose => ({ droop: 0.55, curl: -1.6, sway: 0.2, len: 1.05, side: 0.05 * Math.sin(f / 30 + k) }),
};
export const mixPose = (a: ArmPose, b: ArmPose, t: number): ArmPose => ({ droop: a.droop + (b.droop - a.droop) * t, curl: a.curl + (b.curl - a.curl) * t, sway: a.sway + (b.sway - a.sway) * t, len: a.len + (b.len - a.len) * t, lift: (a.lift ?? 0) + ((b.lift ?? 0) - (a.lift ?? 0)) * t, side: (a.side ?? 0) + ((b.side ?? 0) - (a.side ?? 0)) * t });

// ---------------------------------------------------------------- the circulation, inside the ghost
export type Circ = { root: THREE.Group; gills: THREE.Group[]; bHearts: Heart[]; sHeart: Heart; flow: THREE.InstancedMesh; tubes: THREE.Mesh[]; tubeMats: THREE.MeshBasicMaterial[] };
export const ORGANS = { gillL: new THREE.Vector3(-0.27, 0.98, -0.22), gillR: new THREE.Vector3(0.27, 0.98, -0.22), bL: new THREE.Vector3(-0.25, 0.72, -0.12), bR: new THREE.Vector3(0.25, 0.72, -0.12), sys: new THREE.Vector3(0, 0.86, -0.34) };
const buildCirc = (): Circ => {
  const root = new THREE.Group(), gills: THREE.Group[] = [], tubes: THREE.Mesh[] = [], tubeMats: THREE.MeshBasicMaterial[] = [];
  for (const sx of [-1, 1]) {   // a gill: a feathery comb of thin lamellae along a short stem
    const g = new THREE.Group(); g.position.copy(sx < 0 ? ORGANS.gillL : ORGANS.gillR); g.rotation.set(-0.5, 0, sx * 0.25);
    const m = new THREE.MeshPhysicalMaterial({ color: "#ff9ab8", roughness: 0.3, clearcoat: 1, emissive: new THREE.Color("#ff6f9a"), emissiveIntensity: 0.4, transparent: true, opacity: 0.95 });
    for (let i = 0; i < 9; i++) { const l = mesh(sphere(0.07, 20, 12), m); l.scale.set(1.25 - Math.abs(i - 4) * 0.12, 0.22, 0.7); l.position.y = (i - 4) * 0.045; g.add(l); }
    root.add(g); gills.push(g);
  }
  const bHearts = [makeHeart("#ff5c8a", "#ff9ab8"), makeHeart("#ff5c8a", "#ff9ab8")], sHeart = makeHeart("#ff2a4a", "#ff7a9a");
  bHearts[0].root.position.copy(ORGANS.bL); bHearts[1].root.position.copy(ORGANS.bR); sHeart.root.position.copy(ORGANS.sys);
  bHearts.forEach((h) => { h.root.scale.setScalar(0.17); root.add(h.root); }); sHeart.root.scale.setScalar(0.24); root.add(sHeart.root);
  const flow = new THREE.InstancedMesh(sphere(0.022, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), 420); flow.frustumCulled = false; root.add(flow);
  root.traverse((c) => { (c as THREE.Mesh).renderOrder = 4; });
  return { root, gills, bHearts, sHeart, flow, tubes, tubeMats };
};

// ---------------------------------------------------------------- props
export type Lab = { root: THREE.Group; bench: THREE.Mesh; vials: THREE.Group[]; liquids: THREE.Mesh[] };
const buildLab = (): Lab => {
  const root = new THREE.Group();
  const bench = mesh(new RoundedBoxGeometry(3.2, 0.7, 1.3, 6, 0.12), glossy("#eef3fa", 0.25)); bench.position.y = 0.35; root.add(bench);
  const top = mesh(new RoundedBoxGeometry(3.3, 0.08, 1.4, 4, 0.04), glossy("#1fb3a6", 0.3)); top.position.y = 0.72; root.add(top);
  const vials: THREE.Group[] = [], liquids: THREE.Mesh[] = [];
  for (const [i, col] of [["#d81e3c"], ["#1f6bff"]].entries()) {
    const v = new THREE.Group(); v.position.set(i ? 0.42 : -0.42, 0.76, 0.1); root.add(v); vials.push(v);
    const glass = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: "#e8fbff", roughness: 0.04, transparent: true, opacity: 0.25, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = 0.48; v.add(glass);
    const bottom = mesh(sphere(0.16, 32, 16, ), glass.material as THREE.Material); bottom.scale.y = 0.5; bottom.position.y = 0.03; v.add(bottom);
    const liq = mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.62, 40), new THREE.MeshPhysicalMaterial({ color: col[0], roughness: 0.1, clearcoat: 1, transmission: 0, emissive: new THREE.Color(col[0]), emissiveIntensity: 0.35 })); liq.position.y = 0.34; v.add(liq); liquids.push(liq);
    const cap = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 40), metal("#cfd6e2", 0.3)); cap.position.y = 0.98; v.add(cap);
    const capTop = mesh(sphere(0.18, 32, 12), metal("#cfd6e2", 0.3)); capTop.scale.y = 0.3; capTop.position.y = 1.05; v.add(capTop);
    const gl = mesh(new THREE.PlaneGeometry(1.3, 1.6), halo(col[0], 0.28)); (gl.material as THREE.MeshBasicMaterial).map = DOT; gl.position.set(0, 0.4, -0.05); v.add(gl);
  }
  shadowAll(root);
  return { root, bench, vials, liquids };
};
export type Carrier = { root: THREE.Group; core: THREE.Mesh[]; ring: THREE.Group; glow: THREE.Mesh };
/** an abstract oxygen carrier: a soft cage of beads round its metal core (one iron, or two copper) */
const buildCarrier = (copper: boolean): Carrier => {
  const root = new THREE.Group(), ring = new THREE.Group(); root.add(ring);
  const beadM = glossy(copper ? "#7fd0ff" : "#ff8a8a", 0.25);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, b = mesh(sphere(0.07, 20, 14), beadM); b.position.set(Math.cos(a) * 0.42, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.42); ring.add(b); }
  const tor = mesh(new THREE.TorusGeometry(0.42, 0.025, 10, 80), glossy(copper ? "#bfe8ff" : "#ffc0c0", 0.3)); tor.rotation.x = Math.PI / 2; ring.add(tor);
  const core = copper ? [-0.11, 0.11].map((x) => { const c = mesh(sphere(0.12, 32, 24), metal("#d9844a", 0.22)); c.position.x = x; root.add(c); return c; }) : [(() => { const c = mesh(sphere(0.15, 32, 24), metal("#9a4a3a", 0.3)); root.add(c); return c; })()];
  const glow = mesh(new THREE.PlaneGeometry(1.6, 1.6), halo(copper ? "#5fb8ff" : "#ff5a6a", 0.35)); (glow.material as THREE.MeshBasicMaterial).map = DOT; root.add(glow);
  return { root, core, ring, glow };
};
export type Micro = { root: THREE.Group; blobs: THREE.Mesh[]; mats: THREE.MeshPhysicalMaterial[]; o2: THREE.Group[] };
const buildMicro = (): Micro => {
  const root = new THREE.Group(), blobs: THREE.Mesh[] = [], mats: THREE.MeshPhysicalMaterial[] = [], o2: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.MeshPhysicalMaterial({ color: "#e8eef5", roughness: 0.25, clearcoat: 1, transparent: true, opacity: 0.9, emissive: new THREE.Color("#2a7bff"), emissiveIntensity: 0 }); mats.push(m); const b = mesh(lumpy(0.28, 50 + i, 0.18), m); root.add(b); blobs.push(b); }
  const oM = new THREE.MeshBasicMaterial({ color: "#eafcff", toneMapped: false });
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(); for (const x of [-0.055, 0.055]) { const s = mesh(sphere(0.06, 16, 12), oM); s.position.x = x; g.add(s); } const h = mesh(new THREE.PlaneGeometry(0.5, 0.5), halo("#9fe8ff", 0.45)); (h.material as THREE.MeshBasicMaterial).map = DOT; g.add(h); root.add(g); o2.push(g); }
  return { root, blobs, mats, o2 };
};
const buildDen = (): THREE.Group => {
  const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: "#7d7aa8", roughness: 0.85, sheen: 0.4, sheenColor: new THREE.Color("#b9b4e0") });
  const parts: [number, number, number, number, number, number][] = [[-0.85, 0.35, 0, 0.6, 0.75, 0.7], [0.85, 0.35, 0.05, 0.62, 0.8, 0.7], [0, 1.0, -0.05, 1.25, 0.45, 0.75], [-0.4, 0.2, -0.55, 0.7, 0.45, 0.5], [0.5, 0.15, -0.6, 0.6, 0.35, 0.5]];
  parts.forEach(([x, y, z, sx, sy, sz], i) => { const r = mesh(lumpy(1, 900 + i, 0.16), m); r.position.set(x, y, z); r.scale.set(sx, sy, sz); g.add(r); });
  const cave = mesh(sphere(0.55, 32, 20), new THREE.MeshBasicMaterial({ color: "#0b1638" })); cave.scale.set(1, 0.85, 0.35); cave.position.set(0, 0.45, -0.15); g.add(cave);
  const moss = mesh(lumpy(0.4, 77, 0.2), glossy("#ff6f91", 0.5)); moss.scale.set(0.6, 0.35, 0.5); moss.position.set(0.9, 0.95, 0.2); g.add(moss);
  shadowAll(g); return g;
};

// ---------------------------------------------------------------- the world
export type World = Reef & { octo: Octopus; ghost: Octopus; circ: Circ; hearts: Heart[]; held: Heart; drop: THREE.Mesh; den: THREE.Group; lab: Lab; iron: Carrier; copper: Carrier; micro: Micro };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  const reef = buildReef(env, renderer), sc = reef.scene;
  const octo = makeOctopus(); sc.add(octo.root);
  const ghost = makeOctopus({ ghost: true }); sc.add(ghost.root);
  const circ = buildCirc(); ghost.body.add(circ.root);
  const hearts = [makeHeart(), makeHeart(), makeHeart()]; hearts.forEach((h) => sc.add(h.root));
  const held = makeHeart(); sc.add(held.root);
  const drop = mesh(dropGeo(), new THREE.MeshPhysicalMaterial({ color: "#2f7bff", roughness: 0.08, clearcoat: 1, emissive: new THREE.Color("#1f5bff"), emissiveIntensity: 0.45 })); sc.add(drop);
  const dh = mesh(new THREE.PlaneGeometry(1.8, 1.8), halo("#5fb8ff", 0.35)); (dh.material as THREE.MeshBasicMaterial).map = DOT; drop.add(dh);
  const den = buildDen(); sc.add(den);
  const lab = buildLab(); sc.add(lab.root);
  const iron = buildCarrier(false), copper = buildCarrier(true); sc.add(iron.root, copper.root);
  const micro = buildMicro(); sc.add(micro.root);
  void emissiveGlow;
  sc.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m && !Array.isArray(m) && m.map === DOT) o.userData.bill = true; });
  return Object.assign(reef, { octo, ghost, circ, hearts, held, drop, den, lab, iron, copper, micro });
};
export type Name = "octo" | "ghost" | "hearts" | "held" | "drop" | "den" | "lab" | "iron" | "copper" | "micro";
/** show the reef pieces named (jellyWorld names: mike, floor, seabed, snow, pod, magnifier, sparkles, bubbles, ...) and these */
export const showOnly = (w: World, names: string[]) => {
  reefOnly(w, names); const on = new Set(names);
  const objs: Record<Name, THREE.Object3D[]> = { octo: [w.octo.root], ghost: [w.ghost.root], hearts: w.hearts.map((h) => h.root), held: [w.held.root], drop: [w.drop], den: [w.den], lab: [w.lab.root], iron: [w.iron.root], copper: [w.copper.root], micro: [w.micro.root] };
  for (const [k, os] of Object.entries(objs)) for (const o of os) o.visible = on.has(k);
};
