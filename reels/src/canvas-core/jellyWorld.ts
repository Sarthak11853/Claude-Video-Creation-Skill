// THE JELLYFISH'S WORLD. Characters and props of "The Jellyfish That Can Reverse Its Age", built once
// (memo) and posed from the frame alone by the shots in jelly.ts.
//
//   Mike      the same little teal robot (buildMike), here underwater.
//   Jellyfish Turritopsis dohrnii, enlarged for clarity: a clear glassy bell with a red-orange
//             stomach, a pale rim and a fringe of fine tentacles that sway (a vertex shader). One rig
//             also plays the reverse: the bell rounds and shrinks, the tentacles draw in (contract 0..1).
//   Cyst      a small lumpy orange-tan ball that settles on a rock. Polyp colony: a branching stalk
//             that grows (grow 0..1), each branch ending in a little feeding polyp with a crown of
//             tentacles. Small medusae: little copies of the jellyfish that bud and drift up.
//   Props     a sandy floor with drifting caustics, rocks, coral, swaying seaweed, rising bubbles,
//             marine snow, a glass pod, a glowing clock, a magnifying glass, a stylised fingertip,
//             a cartoon fish, glowing cells, a ring of glowing arrows for the life cycle.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";

const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);
const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const TAU = Math.PI * 2;

/** a shared sway clock for every swaying thing (tentacles, seaweed): uniforms set from the frame */
export const SWAY = { t: { value: 0 } };
const swayMaterial = (mat: THREE.Material, amp: number, key: string) => {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = SWAY.t;
    sh.vertexShader = "uniform float uT;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float k = clamp(-position.y, 0.0, 10.0);
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * 7.0 + instanceMatrix[3].z * 5.0;
      #else
        float ph = 0.0;
      #endif
      transformed.x += sin(uT * 2.1 + ph + k * 3.0) * ${amp.toFixed(3)} * k;
      transformed.z += cos(uT * 1.7 + ph * 1.3 + k * 2.5) * ${(amp * 0.7).toFixed(3)} * k;`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
};

// ---------------------------------------------------------------- jellyfish
export type Jelly = { root: THREE.Group; body: THREE.Group; bell: THREE.Mesh; inner: THREE.Mesh; stomach: THREE.Group; rim: THREE.Mesh; tentacles: THREE.InstancedMesh; glow: THREE.Mesh;
  set: (pulse: number, contract?: number) => void };
const bellGeo = (() => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * (Math.PI / 2) * 1.05; pts.push(new THREE.Vector2(Math.sin(a) * 0.5, Math.cos(a) * 0.55 - 0.02)); }
  pts.push(new THREE.Vector2(0.47, -0.06));
  return new THREE.LatheGeometry(pts, 64);
})();
let tentacleMat: THREE.Material | null = null;
export const makeJelly = (nTent = 44): Jelly => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const bell = mesh(bellGeo, new THREE.MeshPhysicalMaterial({ color: "#d8f6ff", roughness: 0.08, metalness: 0, transparent: true, opacity: 0.38, clearcoat: 1, clearcoatRoughness: 0.05,
    emissive: new THREE.Color("#5fd0ff"), emissiveIntensity: 0.18, side: THREE.DoubleSide, depthWrite: false })); body.add(bell);
  const inner = mesh(sphere(0.36, 32, 20), halo("#8fe6ff", 0.14)); inner.scale.set(1, 0.7, 1); inner.position.y = 0.2; body.add(inner);
  // the red-orange stomach: a central blob with four lobes, as on Turritopsis
  const stomach = new THREE.Group(); stomach.position.y = 0.16; body.add(stomach);
  const sm = new THREE.MeshPhysicalMaterial({ color: "#ff4a2e", roughness: 0.35, clearcoat: 0.8, emissive: new THREE.Color("#ff3a1a"), emissiveIntensity: 0.35 });
  const core = mesh(sphere(0.11, 32, 20), sm); core.scale.set(1, 1.35, 1); stomach.add(core);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4, l = mesh(sphere(0.06, 20, 14), sm); l.position.set(Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12); l.scale.set(1, 1.6, 0.8); l.lookAt(0, 0.05, 0); stomach.add(l); }
  const rim = mesh(new THREE.TorusGeometry(0.47, 0.022, 10, 96), new THREE.MeshPhysicalMaterial({ color: "#fff2f6", roughness: 0.3, emissive: new THREE.Color("#ffd6ea"), emissiveIntensity: 0.4, transparent: true, opacity: 0.85 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = -0.05; body.add(rim);
  // the fringe: fine tentacles hanging from the rim, each swaying more toward its tip
  if (!tentacleMat) tentacleMat = swayMaterial(new THREE.MeshStandardMaterial({ color: "#f4fbff", roughness: 0.4, emissive: new THREE.Color("#bfefff"), emissiveIntensity: 0.5, transparent: true, opacity: 0.8 }), 0.06, "jelly-tentacle");
  const tg = new THREE.CylinderGeometry(0.006, 0.003, 1, 4, 12); tg.translate(0, -0.5, 0);
  const tentacles = new THREE.InstancedMesh(tg, tentacleMat, nTent), m = new THREE.Matrix4(), r = rand(nTent * 7 + 3);
  for (let i = 0; i < nTent; i++) { const a = (i / nTent) * TAU, len = 0.7 + r() * 0.5; m.compose(new THREE.Vector3(Math.cos(a) * 0.45, -0.06, Math.sin(a) * 0.45), new THREE.Quaternion(), new THREE.Vector3(1, len, 1)); tentacles.setMatrixAt(i, m); }
  tentacles.userData.base = Array.from({ length: nTent }, (_, i) => { const t = new THREE.Matrix4(); tentacles.getMatrixAt(i, t); return t; });
  body.add(tentacles);
  const glow = mesh(sphere(0.75, 24, 16), halo("#7fe0ff", 0.12)); glow.position.y = 0.15; body.add(glow);
  const tmp = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  const set = (pulse: number, contract = 0) => {
    const c = Math.max(0, Math.min(1, contract)), p = pulse * (1 - c);
    // the pulse: the bell narrows and lengthens, then relaxes; contracting, it rounds and shrinks
    const sx = (1 - 0.14 * p) * (1 - 0.55 * c), sy = (1 + 0.1 * p) * (1 - 0.35 * c);
    bell.scale.set(sx, sy, sx); inner.scale.set(sx, 0.7 * sy, sx); rim.scale.set(sx * (1 - 0.4 * c), sx * (1 - 0.4 * c), 1);
    stomach.scale.setScalar(1 - 0.25 * c);
    for (let i = 0; i < nTent; i++) { (tentacles.userData.base as THREE.Matrix4[])[i].decompose(pos, q, s); pos.x *= sx; pos.z *= sx; s.y *= (1 - 0.95 * c) * (1 + 0.08 * p); tmp.compose(pos, q, s); tentacles.setMatrixAt(i, tmp); }
    tentacles.instanceMatrix.needsUpdate = true;
    (bell.material as THREE.MeshPhysicalMaterial).color.set("#d8f6ff").lerp(new THREE.Color("#f0b27a"), c);
    (bell.material as THREE.MeshPhysicalMaterial).opacity = 0.38 + 0.4 * c;
  };
  set(0); return { root, body, bell, inner, stomach, rim, tentacles, glow, set };
};

// ---------------------------------------------------------------- cyst and polyp colony
const lumpy = (r: number, seed: number, amt = 0.12) => {
  const g = new THREE.IcosahedronGeometry(r, 4), p = g.getAttribute("position"), rr = rand(seed), bumps = Array.from({ length: 9 }, () => new THREE.Vector3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize()), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let k = 0; for (const b of bumps) k += Math.max(0, n.dot(b)) ** 6; v.multiplyScalar(1 + amt * k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
};
export type Polyp = { root: THREE.Group; branches: { pivot: THREE.Group; stalk: THREE.Mesh; head: THREE.Group; at: number; len: number }[]; tips: THREE.Object3D[]; set: (grow: number) => void };
const buildPolyp = (r: () => number): Polyp => {
  const root = new THREE.Group();
  const stalkMat = satin("#e8a06a", 0.55), headMat = new THREE.MeshPhysicalMaterial({ color: "#ffb48a", roughness: 0.4, clearcoat: 0.6, transparent: true, opacity: 0.92, emissive: new THREE.Color("#ff8a5a"), emissiveIntensity: 0.2 });
  const tentMat = new THREE.MeshStandardMaterial({ color: "#fff1e6", roughness: 0.5, emissive: new THREE.Color("#ffe0cc"), emissiveIntensity: 0.3 });
  const branches: Polyp["branches"] = [], tips: THREE.Object3D[] = [];
  // a main stalk and five side branches, each a pivot at its base on the main stalk
  const specs = [{ from: 0, at: 0, len: 0.85, ry: 0, rz: 0 }, ...[0.25, 0.4, 0.52, 0.64, 0.75].map((h, i) => ({ from: 0, at: h, len: 0.38 + 0.12 * r(), ry: i * 2.3, rz: 0.75 + 0.2 * r() }))];
  for (const sp of specs) {
    const pivot = new THREE.Group(); pivot.position.y = sp.at * 0.85; pivot.rotation.set(0, sp.ry, sp.rz); root.add(pivot);
    const stalk = mesh(new THREE.CylinderGeometry(0.018, 0.026, 1, 10, 4), stalkMat); stalk.geometry.translate(0, 0.5, 0); pivot.add(stalk);
    // the polyp head: a club with a crown of short tentacles, and a mouth cone
    const head = new THREE.Group(); pivot.add(head);
    const club = mesh(sphere(0.055, 24, 16), headMat); club.scale.set(1, 1.5, 1); head.add(club);
    const mouth = mesh(new THREE.ConeGeometry(0.03, 0.06, 16), headMat); mouth.position.y = 0.09; head.add(mouth);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU, t = mesh(new THREE.CylinderGeometry(0.006, 0.003, 0.11, 5), tentMat); t.geometry.translate(0, 0.055, 0); t.position.set(Math.cos(a) * 0.04, 0.05, Math.sin(a) * 0.04); t.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); head.add(t); }
    branches.push({ pivot, stalk, head, at: sp.at, len: sp.len }); tips.push(head);
  }
  const set = (grow: number) => {
    branches.forEach((b, i) => {
      const k = i === 0 ? Math.min(1, grow * 1.25) : Math.max(0, Math.min(1, (grow - b.at * 0.8) / 0.45));
      const L = b.len * k; b.stalk.scale.set(k > 0 ? 1 : 0, Math.max(0.001, L), k > 0 ? 1 : 0); b.head.position.y = L; b.head.scale.setScalar(Math.max(0, (k - 0.3) / 0.7)); b.pivot.visible = k > 0.001;
    });
  };
  set(1); return { root, branches, tips, set };
};

// ---------------------------------------------------------------- props
export type Cells = { mesh: THREE.InstancedMesh; seeds: number[][] };
export type Props = {
  all: THREE.Group; pod: THREE.Group; clock: THREE.Group; hourHand: THREE.Object3D; minuteHand: THREE.Object3D; clockMats: THREE.Material[];
  magnifier: THREE.Group; finger: THREE.Group; fish: THREE.Group; tail: THREE.Object3D; cells: Cells; cycleRing: THREE.Group; sparkles: THREE.Group; bubbles: THREE.InstancedMesh;
};
const buildProps = (r: () => number, dot: THREE.Texture): Props => {
  const all = new THREE.Group();
  // observation pod (as in the Venus film): glass bubble, teal collar, a little propeller glow
  const pod = new THREE.Group(); all.add(pod);
  const glass = mesh(sphere(0.78, 64, 40), new THREE.MeshPhysicalMaterial({ color: "#c6f6ff", roughness: 0.05, transparent: true, opacity: 0.17, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = 0.5; pod.add(glass);
  const collar = mesh(new THREE.TorusGeometry(0.62, 0.09, 20, 96), glossy("#17b8ab", 0.25)); collar.rotation.x = Math.PI / 2; pod.add(collar);
  const base = mesh(sphere(0.6, 48, 24), glossy("#e9eef7", 0.3)); base.scale.set(1, 0.32, 1); base.position.y = -0.06; pod.add(base);
  const lamp = mesh(sphere(0.08, 16, 12), emissiveGlow("#ffe680", 1.5)); lamp.position.set(0, 0.05, 0.62); pod.add(lamp); lamp.add(mesh(sphere(0.25, 16, 12), halo("#ffe680", 0.35)));
  // clock: a glowing dial with ticks and two hands (transparent, so it can dissolve)
  const clock = new THREE.Group(); all.add(clock);
  const clockMats: THREE.Material[] = [];
  const cm = (m: THREE.Material) => { m.transparent = true; clockMats.push(m); return m; };
  const face = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 64), cm(glossy("#fff8ea", 0.3))); face.rotation.x = Math.PI / 2; clock.add(face);
  const bez = mesh(new THREE.TorusGeometry(0.46, 0.05, 16, 96), cm(glossy("#ffc53a", 0.25))); clock.add(bez);
  const bezGlow = mesh(new THREE.TorusGeometry(0.47, 0.14, 12, 64), cm(halo("#7fe7ff", 0.35))); clock.add(bezGlow);
  const tickM = cm(glossy("#2a2f66", 0.4));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, t = mesh(new THREE.BoxGeometry(0.02, i % 3 ? 0.05 : 0.09, 0.02), tickM); t.position.set(Math.sin(a) * 0.36, Math.cos(a) * 0.36, 0.04); t.rotation.z = -a; clock.add(t); }
  const hand = (len: number, w: number, color: string) => { const p = new THREE.Group(); const b = mesh(new THREE.BoxGeometry(w, len, 0.02), cm(glossy(color, 0.3))); b.position.y = len / 2 - 0.03; p.add(b); p.position.z = 0.05; clock.add(p); return p; };
  const hourHand = hand(0.22, 0.04, "#2a2f66"), minuteHand = hand(0.32, 0.026, "#e8475a");
  // magnifying glass: brass ring, a clear lens, a teal handle (the grip at the handle's end)
  const magnifier = new THREE.Group(); all.add(magnifier);
  const mring = mesh(new THREE.TorusGeometry(0.2, 0.025, 16, 64), metal("#e0b04a", 0.2)); mring.position.y = 0.42; magnifier.add(mring);
  const lens = mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshPhysicalMaterial({ color: "#dff8ff", roughness: 0.02, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); lens.position.y = 0.42; magnifier.add(lens);
  const shine = mesh(new THREE.RingGeometry(0.12, 0.15, 32, 1, 0.6, 0.9), halo("#ffffff", 0.5)); shine.position.set(0, 0.42, 0.01); magnifier.add(shine);
  const handle = mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.24, 16), glossy("#0f8f86", 0.3)); handle.position.y = 0.11; magnifier.add(handle);
  // a stylised fingertip for scale: a rounded skin capsule with a glossy nail on top
  const finger = new THREE.Group(); all.add(finger);
  const tipM = satin("#f2b896", 0.55);
  const tip = mesh(new THREE.CapsuleGeometry(0.42, 1.6, 12, 32), tipM); tip.rotation.z = Math.PI / 2; tip.position.x = 0.8; finger.add(tip);
  const nail = mesh(new RoundedBoxGeometry(0.62, 0.06, 0.56, 4, 0.025), glossy("#ffd7d0", 0.15)); nail.position.set(-0.08, 0.38, 0); nail.rotation.z = 0.12; finger.add(nail);
  const crescent = mesh(new RoundedBoxGeometry(0.14, 0.062, 0.5, 3, 0.02), glossy("#fff3ee", 0.2)); crescent.position.set(-0.36, 0.345, 0); crescent.rotation.z = 0.12; finger.add(crescent);
  // a cartoon fish: a rounded orange body with blue stripes, big eyes, a swishing tail
  const fish = new THREE.Group(); all.add(fish);
  const fb = mesh(sphere(0.3, 48, 32), glossy("#ff8a3a", 0.3)); fb.scale.set(1.5, 1, 0.7); fish.add(fb);
  for (const x of [-0.1, 0.12]) { const st = mesh(new THREE.TorusGeometry(0.28, 0.035, 10, 48, Math.PI), glossy("#2f7bff", 0.3)); st.position.x = x; st.rotation.y = Math.PI / 2; st.scale.set(0.72, 1, 1); fish.add(st); }
  for (const z of [-0.17, 0.17]) { const eye = mesh(sphere(0.085, 24, 16), glossy("#ffffff", 0.15)); eye.position.set(-0.3, 0.07, z); fish.add(eye); const pu = mesh(sphere(0.045, 16, 12), glossy("#141a3c", 0.1)); pu.position.set(-0.36, 0.07, z * 1.15); fish.add(pu); }
  const tail = new THREE.Group(); tail.position.x = 0.42; fish.add(tail);
  const tf = mesh(new THREE.ConeGeometry(0.22, 0.32, 3), glossy("#ff6a2a", 0.3)); tf.rotation.z = Math.PI / 2; tf.position.x = 0.13; tf.scale.set(1, 1, 0.25); tail.add(tf);
  const fin = mesh(new THREE.ConeGeometry(0.1, 0.22, 3), glossy("#ff6a2a", 0.3)); fin.position.set(0.02, 0.33, 0); fin.scale.set(1, 1, 0.25); fish.add(fin);
  // glowing cells: soft spheres with a bright nucleus; positions and colours set per frame
  const NC = 140, cellMesh = new THREE.InstancedMesh(sphere(0.09, 24, 16), new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.85, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.35 }), NC);
  const seeds = Array.from({ length: NC }, () => [r(), r(), r(), r(), r(), r()]); cellMesh.setColorAt(0, new THREE.Color("#ffffff")); all.add(cellMesh);
  // the life-cycle ring: four glowing arcs with arrowheads, clockwise
  const cycleRing = new THREE.Group(); all.add(cycleRing);
  for (let i = 0; i < 4; i++) {
    const a0 = Math.PI / 2 - i * (Math.PI / 2) - 0.32, arc = Math.PI / 2 - 0.64, m = new THREE.MeshBasicMaterial({ color: new THREE.Color(["#5ff2ff", "#ffd23f", "#ff7eb6", "#7dff9a"][i]).multiplyScalar(1.2), toneMapped: false });
    const seg = mesh(new THREE.TorusGeometry(1, 0.025, 10, 48, arc), m); seg.rotation.z = a0 - arc; cycleRing.add(seg);
    const head = mesh(new THREE.ConeGeometry(0.07, 0.16, 16), m); const ae = a0 - arc; head.position.set(Math.cos(ae), Math.sin(ae), 0); head.rotation.z = ae + Math.PI; cycleRing.add(head);
    const g = mesh(new THREE.TorusGeometry(1, 0.08, 10, 48, arc), halo(["#5ff2ff", "#ffd23f", "#ff7eb6", "#7dff9a"][i], 0.25)); g.rotation.z = a0 - arc; cycleRing.add(g);
  }
  // sparkles (camera-facing twinkles)
  const sparkles = new THREE.Group(); all.add(sparkles);
  const tw = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.03 : 0.16; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) tw.lineTo(x, y); else tw.moveTo(x, y); }
  const twG = new THREE.ShapeGeometry(tw), twM = new THREE.MeshBasicMaterial({ color: "#fff7d6", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  for (let i = 0; i < 20; i++) { const s = mesh(twG, twM); s.add(mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: dot, color: "#bff6ff", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))); sparkles.add(s); }
  // bubbles: clear spheres rising (positions set per frame)
  const bubbles = new THREE.InstancedMesh(sphere(0.04, 16, 12), new THREE.MeshPhysicalMaterial({ color: "#e8fbff", roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1, emissive: new THREE.Color("#bff2ff"), emissiveIntensity: 0.2 }), 60);
  bubbles.userData.seeds = Array.from({ length: 60 }, () => [r(), r(), r(), r()]); all.add(bubbles);
  return { all, pod, clock, hourHand, minuteHand, clockMats, magnifier, finger, fish, tail, cells: { mesh: cellMesh, seeds }, cycleRing, sparkles, bubbles };
};

// ---------------------------------------------------------------- the world
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight;
  floor: THREE.Mesh; caustics: THREE.Texture; seabed: THREE.Group; weed: THREE.InstancedMesh; snow: THREE.Points; mike: Mike;
  jelly: Jelly; minis: Jelly[]; cyst: THREE.Mesh; rock: THREE.Mesh; polyp: Polyp; cycle: { jelly: Jelly; cyst: THREE.Mesh; polyp: Polyp; baby: Jelly; rock: THREE.Mesh; root: THREE.Group }; props: Props };
const causticTexture = () => {
  const s = 256, data = new Uint8Array(s * s * 4), r = rand(77), pts = Array.from({ length: 28 }, () => [r() * s, r() * s]);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    let d1 = 1e9, d2 = 1e9;
    for (const [px, py] of pts) for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { const d = Math.hypot(x - px - ox, y - py - oy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const e = Math.max(0, 1 - (d2 - d1) / 9) ** 2.2, v = Math.round(255 * e); data.set([v, v, v, 255], (y * s + x) * 4);
  }
  const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};
const dotTexture = () => {
  const s = 64, data = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const rr = Math.hypot(x + 0.5 - s / 2, y + 0.5 - s / 2) / (s / 2), a = Math.max(0, 1 - rr) ** 1.6; data.set([255, 255, 255, Math.round(255 * a)], (y * s + x) * 4); }
  const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color("#1580b8"), 5, 26);
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff3d6", 2.4); key.position.set(2, 9, 4); scene.add(key, key.target);
  softShadows(key, { size: 5, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#5ff2ff", 2.4); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ff9ad6", 1.3); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#9fe6ff", "#24406e", 1.0); scene.add(fill);
  const r = rand(19), dot = dotTexture();
  // the sea floor: rippled sand with drifting caustic light
  const fg = new THREE.PlaneGeometry(80, 80, 160, 160); fg.rotateX(-Math.PI / 2);
  { const p = fg.getAttribute("position"), col = new Float32Array(p.count * 3), a = new THREE.Color("#f0d9a8"), b = new THREE.Color("#c9a978"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = 0.04 * Math.sin(x * 3.1 + Math.sin(z * 0.7) * 2) + 0.15 * Math.sin(x * 0.3) * Math.cos(z * 0.25) * Math.min(1, Math.hypot(x, z) / 4); p.setY(i, y); c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 0.8 + z * 0.6)); col.set([c.r, c.g, c.b], i * 3); }
    fg.setAttribute("color", new THREE.BufferAttribute(col, 3)); fg.computeVertexNormals(); }
  const caustics = causticTexture();
  const floor = mesh(fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissiveMap: caustics, emissive: new THREE.Color("#bff4ff"), emissiveIntensity: 0.32 })); floor.receiveShadow = true; scene.add(floor);
  // the seabed: rocks, coral, shells, seaweed (instanced, swaying)
  const seabed = new THREE.Group(); scene.add(seabed);
  const rockM = satin("#7d7aa8", 0.85);
  // keep the camera corridor clear: anything between the cameras (z ~ 3..5) and the stage (z ~ 0) goes behind it
  const clearZ = (x: number, z: number) => (z > -1.4 && Math.abs(x) < 4.5 ? -2.2 - Math.abs(z) * 0.6 : z);
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 2.2 + r() * 12, rk = mesh(lumpy(0.3 + r() * 0.7, 100 + i, 0.25), rockM); rk.position.set(Math.cos(a) * d, 0, clearZ(Math.cos(a) * d, Math.sin(a) * d - 3)); rk.scale.y = 0.6; rk.rotation.y = r() * 6; rk.receiveShadow = true; rk.castShadow = true; seabed.add(rk); }
  const coralCols = ["#ff6f91", "#ffb347", "#b58cff", "#ff8a5a", "#ffd23f", "#62f4ff"];
  for (let i = 0; i < 22; i++) {
    const a = r() * TAU, d = 2.6 + r() * 10, cl = new THREE.Group(), col = coralCols[i % coralCols.length], m = glossy(col, 0.45);
    for (let k = 0; k < 5; k++) { const h = 0.25 + r() * 0.45, c = mesh(new THREE.CylinderGeometry(0.04, 0.06, h, 10), m); c.position.set((r() - 0.5) * 0.3, h / 2, (r() - 0.5) * 0.3); c.rotation.set((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6); cl.add(c); const tipB = mesh(sphere(0.07, 16, 12), m); tipB.position.copy(c.position).add(new THREE.Vector3(Math.sin(c.rotation.z) * -h / 2, h / 2, Math.sin(c.rotation.x) * h / 2)); cl.add(tipB); }
    if (i % 3 === 0) { const brain = mesh(lumpy(0.3, 300 + i, 0.18), satin(col, 0.6)); brain.scale.y = 0.6; cl.add(brain); }
    cl.position.set(Math.cos(a) * d, 0, clearZ(Math.cos(a) * d, Math.sin(a) * d - 3)); cl.scale.setScalar(0.8 + r() * 0.8); seabed.add(cl);
  }
  const weedGeo = new THREE.ConeGeometry(0.05, 1.4, 5, 10); weedGeo.rotateX(Math.PI); weedGeo.translate(0, -0.7, 0); // base at 0, tip at +1.4: sway grows toward the tip
  // (the sway shader keys on -position.y: the tip sits at y = -1.4 in local space; each instance turns it back up)
  const weedMat = swayMaterial(new THREE.MeshStandardMaterial({ roughness: 0.7 }), 0.08, "jelly-weed");
  const NW = 260, weed = new THREE.InstancedMesh(weedGeo, weedMat, NW), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < NW; i++) { const a = r() * TAU, d = 2.4 + Math.pow(r(), 1.3) * 13, x = Math.cos(a) * d, z = clearZ(x, Math.sin(a) * d - 3), s = 0.5 + r() * 0.9; q.setFromEuler(new THREE.Euler(Math.PI, r() * 6, 0)); mm.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); weed.setMatrixAt(i, mm); weed.setColorAt(i, c.set(["#2fbf71", "#1f9e6e", "#7ddc5a", "#2fa8a0"][i % 4])); }
  seabed.add(weed);
  // marine snow: tiny pale specks drifting everywhere
  const NS = 1600, sp = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) sp.set([(r() - 0.5) * 16, r() * 7, (r() - 0.5) * 16 - 2], i * 3);
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, map: dot, color: "#e6fbff", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); scene.add(snow);
  // the characters
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const jelly = makeJelly(48); scene.add(jelly.root);
  const minis = Array.from({ length: 6 }, () => { const j = makeJelly(24); scene.add(j.root); return j; });
  const cystM = new THREE.MeshPhysicalMaterial({ color: "#e09a5c", roughness: 0.45, clearcoat: 0.7, sheen: 0.4, sheenColor: new THREE.Color("#ffd6a8"), emissive: new THREE.Color("#ff7a3a"), emissiveIntensity: 0.12 });
  const cyst = mesh(lumpy(0.12, 5, 0.2), cystM); cyst.castShadow = true; scene.add(cyst);
  const rock = mesh(lumpy(0.55, 7, 0.22), satin("#8a86b8", 0.85)); rock.scale.set(1.3, 0.55, 1.1); rock.castShadow = rock.receiveShadow = true; scene.add(rock);
  const polyp = buildPolyp(r); scene.add(polyp.root);
  // the cycle ring's own small cast (shot 10)
  const croot = new THREE.Group(); scene.add(croot);
  const cj = makeJelly(24), cb = makeJelly(24), cc = mesh(lumpy(0.12, 5, 0.2), cystM), cp = buildPolyp(rand(91)), cr = mesh(lumpy(0.3, 9, 0.22), satin("#8a86b8", 0.85));
  croot.add(cj.root, cb.root, cc, cp.root, cr);
  const props = buildProps(r, dot); scene.add(props.all);
  return { scene, key, rimA, rimB, fill, floor, caustics, seabed, weed, snow, mike, jelly, minis, cyst, rock, polyp, cycle: { jelly: cj, cyst: cc, polyp: cp, baby: cb, rock: cr, root: croot }, props };
};

export const showOnly = (w: World, names: string[]) => {
  const on = new Set(names);
  const objs: Record<string, THREE.Object3D> = { mike: w.mike.rig.root, jelly: w.jelly.root, cyst: w.cyst, rock: w.rock, polyp: w.polyp.root, cycle: w.cycle.root, seabed: w.seabed, floor: w.floor, snow: w.snow,
    pod: w.props.pod, clock: w.props.clock, magnifier: w.props.magnifier, finger: w.props.finger, fish: w.props.fish, cells: w.props.cells.mesh, cycleRing: w.props.cycleRing, sparkles: w.props.sparkles, bubbles: w.props.bubbles };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  for (const m of w.minis) m.root.visible = on.has("minis");
};
