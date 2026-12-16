// THE TARDIGRADE'S WORLD. Characters and props of "The Tiny Animal That Can Survive Outer Space", built once (memo)
// and posed from the frame alone by tardi.ts.
//
//   Water bear  a plump, segmented, translucent-beige tardigrade with EXACTLY EIGHT stubby legs (four pairs, the last
//               pair pointing backward), each ending in a soft foot with four tiny claws; a round snout with a mouth
//               ring and two dark eyespots. It walks with a wave gait and can curl into a barrel-shaped tun: legs and
//               head withdraw, the body shortens and dries to a darker brown (setTardi).
//   Space       stars, the Earth, a stylised uncrewed research capsule (no markings) with solar wings and an external
//               experiment tray of dried tuns, a transparent specimen chamber, a magnifying "inset" bubble.
//   Lab         a bright room, a table and a microscope sized for Mike; a giant glass slide with a pipette for the
//               rehydration; two specimen chambers, one shaded, one under a violet ultraviolet beam.
//   Moss        a microscopic moss world: a broad leaf to stand on, towering moss stems, water droplets, a water film.
//   Concept     a large translucent tun with glowing activity particles (an illustration, not anatomy).
//   Museum      a whimsical science museum: a globe on a plinth, a moss display with a big model water bear.
// Everything is seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Env } from "./core";
import { emissiveGlow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { buildMike, type Mike } from "./jonathanWorld";
import { atmosphere, dotTexture, earthTexture, noise3 } from "./cleoWorld";
import { fresnel } from "./shrimpWorld";

const TAU = Math.PI * 2;
const glossy = (color: THREE.ColorRepresentation, rough = 0.3) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satin = (color: THREE.ColorRepresentation, rough = 0.6) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) });
const metal = (color: THREE.ColorRepresentation, rough = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.1 });
const matte = (color: THREE.ColorRepresentation, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough });
export const haloM = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
const glassMat = (opacity = 0.16, color: THREE.ColorRepresentation = "#d6f6ff") => new THREE.MeshPhysicalMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
export const waterMat = () => new THREE.MeshPhysicalMaterial({ color: "#bfeaff", roughness: 0.02, metalness: 0, transparent: true, opacity: 0.5, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, emissive: new THREE.Color("#0a2a3a") });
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
const cb = (v: number) => Math.max(0, Math.min(255, v));
/** a tapering tube through points */
const tube = (pts: THREE.Vector3[], r0: number, r1: number, segs = 24, radial = 8) => {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, segs, 1, radial, false), p = g.attributes.position, n = g.attributes.normal;
  const ctr = new THREE.Vector3(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) { c.getPointAt(Math.min(1, i / segs), ctr); const r = r0 + (r1 - r0) * (i / segs);
    for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; nn.fromBufferAttribute(n, k); v.copy(ctr).addScaledVector(nn, r); p.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
};

// ---------------------------------------------------------------- the water bear
const tardiTexture = () => dataTex(256, 128, (d) => {
  const n = noise3(31), r = rand(32);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) {
    const v = y / 128, ring = 1 - 0.16 * Math.pow(Math.abs(Math.sin(v * Math.PI * 9)), 10), fine = 1 - 0.05 * Math.pow(Math.abs(Math.sin(v * Math.PI * 38 + Math.sin(x * 0.1) * 0.6)), 4);
    const m = 0.94 + 0.1 * n(x * 0.06, y * 0.06, 1, 3), spot = n(x * 0.25, y * 0.25, 2, 2) > 0.7 ? 1.08 : 1;
    const k = ring * fine * m * spot * (0.98 + (r() - 0.5) * 0.03);
    d.set([cb(240 * k), cb(214 * k), cb(170 * k), 255], (y * 256 + x) * 4);
  }
});
/** the body profile along the lathe axis (u from tail 0 to head 1): plump, a little narrower at the snout */
const bodyProfile = () => { const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 48; i++) { const u = i / 48, env = Math.pow(Math.sin(Math.PI * u), 0.55), snout = u > 0.78 ? 1 - 0.3 * Math.pow((u - 0.78) / 0.22, 1.4) : 1, tail = u < 0.15 ? 0.9 + 0.1 * (u / 0.15) : 1;
    const groove = 1 - 0.045 * Math.pow(Math.abs(Math.cos(Math.PI * (u - 0.1) * 4.5)), 14);
    pts.push(new THREE.Vector2(Math.max(0.0001, 0.4 * env * snout * tail * groove), -0.82 + 1.64 * u)); }
  return pts; };
export type TardiLeg = { hip: THREE.Group; side: number; pair: number; base: THREE.Vector3; rot: THREE.Euler };
export type Tardi = { root: THREE.Group; body: THREE.Group; legs: TardiLeg[]; face: THREE.Group; mat: THREE.MeshPhysicalMaterial; shell: THREE.Mesh; base: THREE.Color };
const TARDI_BASE = new THREE.Color("#f0dcb4"), TARDI_DRY = new THREE.Color("#a6814f");
const makeTardi = (tex: THREE.Texture): Tardi => {
  const root = new THREE.Group(), body = new THREE.Group(); body.position.y = 0.4; root.add(body);
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, color: TARDI_BASE.clone(), roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.35, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color("#fff3da") });
  const lg = new THREE.LatheGeometry(bodyProfile(), 48); lg.rotateZ(-Math.PI / 2);                 // the lathe's axis -> +x (head forward)
  const trunk = mesh(lg, mat); trunk.scale.set(1, 0.86, 1); body.add(trunk);
  const shell = mesh(lg, fresnel("#fff1cf", 0.35, 2.4)); shell.scale.set(1.015, 0.875, 1.015); body.add(shell);
  // face: a mouth ring on the snout, two small dark eyespots with a glint, rosy cheeks
  const face = new THREE.Group(); face.position.set(0.66, 0.02, 0); body.add(face);
  const mouth = mesh(new THREE.TorusGeometry(0.045, 0.016, 10, 24), satin("#d9b07e", 0.5)); mouth.rotation.y = Math.PI / 2; mouth.position.set(0.155, -0.03, 0); face.add(mouth);
  const hole = mesh(new THREE.CircleGeometry(0.034, 20), matte("#5a3a26", 0.8)); hole.rotation.y = Math.PI / 2; hole.position.set(0.152, -0.03, 0); face.add(hole);
  for (const s of [-1, 1]) {
    const eye = mesh(sphere(0.05, 20, 14), glossy("#1a1220", 0.2)); eye.position.set(0.03, 0.14, s * 0.13); face.add(eye);
    const glint = mesh(sphere(0.012, 10, 8), emissiveGlow("#ffffff", 1.2)); glint.position.set(0.065, 0.165, s * 0.145); face.add(glint);
    const cheek = mesh(sphere(0.05, 16, 10), new THREE.MeshBasicMaterial({ color: "#ffb0a0", transparent: true, opacity: 0.3, depthWrite: false })); cheek.scale.set(0.6, 0.5, 0.25); cheek.position.set(0.03, 0.0, s * 0.215); face.add(cheek);
  }
  // EIGHT legs: four pairs; the last pair points backward
  const legM = mat, clawM = matte("#5a4026", 0.6), legs: TardiLeg[] = [];
  const legG = cyl(0.085, 0.108, 0.23, 16); legG.translate(0, -0.115, 0);
  const footG = sphere(0.075, 16, 12), clawG = new THREE.ConeGeometry(0.011, 0.055, 6); clawG.rotateZ(-Math.PI / 2 - 0.5);
  const PAIRS: [number, number, number][] = [[0.42, -0.13, 0], [0.13, -0.16, 0], [-0.18, -0.15, 0], [-0.58, -0.06, -0.75]];
  PAIRS.forEach(([x, y, back], pair) => { for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(x, y, s * 0.24); body.add(hip);
    const rot = new THREE.Euler(-s * 0.28, 0, back); hip.rotation.copy(rot);
    const leg = mesh(legG, legM); hip.add(leg);
    const foot = mesh(footG, legM); foot.scale.set(1.2, 0.7, 1.05); foot.position.y = -0.235; hip.add(foot);
    for (let c = 0; c < 4; c++) { const cl = mesh(clawG, clawM); cl.position.set(0.075, -0.26, (c - 1.5) * 0.028); hip.add(cl); }
    legs.push({ hip, side: s, pair, base: hip.position.clone(), rot });
  } });
  shadowAll(root);
  return { root, body, legs, face, mat, shell, base: TARDI_BASE.clone() };
};
/** pose a water bear: phase drives the wave gait (0 = still), k curls it into a tun (0 walking .. 1 tun) */
export const setTardi = (t: Tardi, o: { phase?: number; walk?: number; k?: number; dim?: number; breathe?: number }) => {
  const k = Math.max(0, Math.min(1, o.k ?? 0)), w = (o.walk ?? 0) * (1 - k), ph = o.phase ?? 0, br = o.breathe ?? 0;
  t.body.position.y = 0.4 - 0.07 * k + 0.012 * Math.sin(ph * TAU * 2) * w;
  t.body.scale.set(1 - 0.36 * k + 0.01 * br, 1 + 0.1 * k + 0.015 * br, 1 + 0.08 * k + 0.015 * br);
  t.body.rotation.set(0.03 * Math.sin(ph * TAU) * w, 0, 0.12 * k);
  t.face.scale.setScalar(Math.max(0.02, 1 - 0.85 * k)); t.face.position.x = 0.66 - 0.12 * k;
  for (const L of t.legs) {
    const a = ph * TAU + L.pair * (Math.PI / 2) + (L.side > 0 ? Math.PI : 0), swing = 0.38 * Math.sin(a) * w, lift = 0.05 * Math.max(0, Math.cos(a)) * w;
    L.hip.rotation.set(L.rot.x * (1 - k), 0, L.rot.z + swing);
    L.hip.position.set(L.base.x * (1 - 0.3 * k), L.base.y + lift + 0.14 * k, L.base.z * (1 - 0.35 * k));
    L.hip.scale.setScalar(Math.max(0.02, 1 - 0.96 * k));
  }
  t.mat.color.copy(t.base).lerp(TARDI_DRY, k * 0.85).multiplyScalar(1 - 0.55 * (o.dim ?? 0));
  t.mat.roughness = 0.48 + 0.35 * k;
  (t.shell.material as THREE.ShaderMaterial).uniforms.uK.value = 0.35 * (1 - 0.6 * k) * (1 - (o.dim ?? 0));
};
/** a simple dried tun (a wrinkled barrel) for trays */
const tunGeometry = () => { const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector2(Math.max(0.0001, 0.5 * Math.pow(Math.sin(Math.PI * u), 0.5) * (1 - 0.07 * Math.pow(Math.abs(Math.cos(Math.PI * u * 5)), 8))), -0.5 + u)); }
  const g = new THREE.LatheGeometry(pts, 24); g.rotateZ(-Math.PI / 2); g.scale(0.52, 0.42, 0.46); return g; };

// ---------------------------------------------------------------- the magnifying inset bubble and the specimen chamber
export type Bubble = { root: THREE.Group; tardi: Tardi; mound: THREE.Group; tuns: THREE.Group; ring: THREE.Mesh };
const buildBubble = (tex: THREE.Texture, moss: THREE.BufferGeometry[], r: () => number): Bubble => {
  const root = new THREE.Group();
  root.add(mesh(sphere(1, 64, 40), glassMat(0.1, "#dff6ff")));
  root.add(mesh(sphere(1.004, 64, 40), fresnel("#bff4ff", 0.7, 2.6)));
  const back = mesh(new THREE.CircleGeometry(0.98, 64), new THREE.MeshBasicMaterial({ color: "#0f3b44", transparent: true, opacity: 0.55, depthWrite: false, fog: false })); back.userData.bill = true; back.userData.back = 0.6; root.add(back);
  const ring = mesh(new THREE.TorusGeometry(1.02, 0.045, 16, 96), metal("#f0c050", 0.2)); ring.userData.bill = true; root.add(ring);
  const mound = new THREE.Group(); root.add(mound);
  const m = mesh(sphere(0.78, 40, 20), satin("#4f9a3a", 0.8)); m.scale.set(1, 0.32, 0.8); m.position.y = -0.62; mound.add(m);
  for (let i = 0; i < 9; i++) { const g = moss[i % moss.length], s = mesh(g, satin(["#3f8a34", "#5aa83e", "#4a9638"][i % 3], 0.75)); const a = r() * TAU, d = 0.35 + r() * 0.3;
    s.position.set(Math.cos(a) * d, -0.48, Math.sin(a) * d * 0.7 - 0.15); s.scale.setScalar(0.14 + r() * 0.06); s.rotation.y = r() * TAU; mound.add(s); }
  const drop = mesh(sphere(0.07, 24, 16), waterMat()); drop.position.set(0.32, -0.38, 0.2); mound.add(drop);
  const tardi = makeTardi(tex); tardi.root.scale.setScalar(0.5); tardi.root.position.set(-0.1, -0.44, 0.05); root.add(tardi.root);
  const tuns = new THREE.Group(); root.add(tuns);
  const tg = tunGeometry(), tm = satin("#b08a58", 0.8);
  [[-0.35, -0.2, 0.1, 0.4], [0.05, -0.1, 0.25, -0.3], [0.38, -0.28, 0.0, 1.2], [-0.05, 0.25, -0.1, 2.0], [0.3, 0.3, 0.2, 0.7]].forEach(([x, y, z, a]) => { const t = mesh(tg, tm); t.position.set(x, y, z); t.rotation.set(a, a * 1.7, a * 0.5); t.scale.setScalar(0.6); tuns.add(t); });
  return { root, tardi, mound, tuns, ring };
};
export type Chamber = { root: THREE.Group; inner: THREE.Group; glow: THREE.Mesh[] };
const makeChamber = (h = 0.8, r = 0.4): Chamber => {
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner);
  const glass = mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true), glassMat(0.13, "#e6f8ff")); glass.position.y = 0.06 + h / 2; root.add(glass);
  const rim = mesh(new THREE.CylinderGeometry(r * 1.003, r * 1.003, h, 48, 1, true), fresnel("#bff4ff", 0.55, 2.4)); rim.position.y = 0.06 + h / 2; root.add(rim);
  const capM = metal("#cfd6df", 0.25), glow: THREE.Mesh[] = [];
  for (const y of [0.03, h + 0.09]) { const c = mesh(cyl(r * 1.1, r * 1.1, 0.07, 48), capM); c.position.y = y; root.add(c);
    const g = mesh(new THREE.TorusGeometry(r * 1.1, 0.014, 8, 64), emissiveGlow("#62f4ff", 1.3)); g.rotation.x = Math.PI / 2; g.position.y = y + (y < 0.1 ? 0.035 : -0.035); root.add(g); glow.push(g); }
  const plate = mesh(cyl(r * 0.9, r * 0.9, 0.02, 40), satin("#e8eef4", 0.4)); plate.position.y = 0.08; root.add(plate);
  shadowAll(root);
  return { root, inner, glow };
};

// ---------------------------------------------------------------- the research capsule
export type Craft = { root: THREE.Group; flame: THREE.Mesh; lid: THREE.Group; tray: THREE.Group; tuns: THREE.InstancedMesh; trayTop: THREE.Vector3 };
const panelTexture = () => dataTex(128, 64, (d) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const line = x % 16 < 1 || y % 16 < 1, c = line ? [190, 200, 220] : [32 + (y % 16) * 2, 62 + (x % 16), 140 + (y % 16) * 3]; d.set([c[0], c[1], c[2], 255], (y * 128 + x) * 4); } });
const foilTexture = () => dataTex(128, 128, (d) => { const n = noise3(77); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const v = n(x * 0.12, y * 0.12, 1, 3), c = 0.75 + 0.5 * v; d.set([cb(232 * c), cb(176 * c), cb(70 * c), 255], (y * 128 + x) * 4); } });
const buildCraft = (): Craft => {
  const root = new THREE.Group();
  const foil = new THREE.MeshPhysicalMaterial({ map: foilTexture(), metalness: 0.9, roughness: 0.32, clearcoat: 0.4 }), white = glossy("#eef2f7", 0.3), dark = metal("#4a5260", 0.4);
  const svc = mesh(cyl(0.62, 0.66, 1.1, 40), foil); svc.position.y = 0; root.add(svc);
  const band = mesh(cyl(0.68, 0.68, 0.08, 40), dark); band.position.y = 0.55; root.add(band);
  const cap = mesh(sphere(0.66, 48, 32), white); cap.position.y = 1.05; cap.scale.set(1, 0.95, 1); root.add(cap);
  const hatch = mesh(cyl(0.12, 0.12, 0.03, 24), metal("#aab3bf", 0.3)); hatch.rotation.x = Math.PI / 2; hatch.position.set(0.25, 1.25, 0.56); hatch.lookAt(V(0.25, 1.25, 0.56).multiplyScalar(2).setY(1.25 * 2 - 1.05)); root.add(hatch);
  const shield = mesh(cyl(0.66, 0.3, 0.3, 40), dark); shield.position.y = -0.7; root.add(shield);
  for (const s of [-1, 1]) { const arm = mesh(cyl(0.03, 0.03, 0.5, 10), dark); arm.rotation.z = Math.PI / 2; arm.position.set(s * 0.88, 0.15, 0); root.add(arm);
    const panel = mesh(rbox(1.7, 0.03, 0.62, 0.01), new THREE.MeshStandardMaterial({ map: panelTexture(), metalness: 0.4, roughness: 0.35 })); panel.position.set(s * 2.0, 0.15, 0); root.add(panel); }
  const dish = mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, TAU, 0, 1.1), white); dish.position.set(-0.3, 1.72, -0.2); dish.rotation.set(0.5, 0, 0.4); root.add(dish);
  const mast = mesh(cyl(0.015, 0.015, 0.4, 8), dark); mast.position.set(-0.28, 1.6, -0.2); root.add(mast);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4, nz = mesh(cyl(0.05, 0.1, 0.16, 16), dark); nz.position.set(Math.cos(a) * 0.3, -0.92, Math.sin(a) * 0.3); root.add(nz); }
  const flame = mesh(new THREE.ConeGeometry(0.42, 1.6, 24, 1, true), haloM("#8fdcff", 0.5)); flame.rotation.x = Math.PI; flame.position.y = -1.75; root.add(flame);
  // the external experiment tray: mounted on the side, lid hinged open, twelve wells of dried tuns
  const tray = new THREE.Group(); tray.position.set(0, 0.05, 0.7); root.add(tray);
  const box = mesh(rbox(0.9, 0.12, 0.5, 0.02), metal("#d8dde4", 0.3)); tray.add(box);
  const lid = new THREE.Group(); lid.position.set(0, 0.06, -0.25); tray.add(lid);
  const lidP = mesh(rbox(0.9, 0.03, 0.5, 0.01), metal("#bfc6cf", 0.3)); lidP.position.set(0, 0.015, 0.25); lid.add(lidP);
  const wellM = matte("#2a3240", 0.7), tg = tunGeometry(), tuns = new THREE.InstancedMesh(tg, satin("#b08a58", 0.8), 24); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let k = 0; const rr = rand(55);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -0.3 + i * 0.2, z = -0.14 + j * 0.14, w = mesh(new THREE.CircleGeometry(0.055, 24), wellM); w.rotation.x = -Math.PI / 2; w.position.set(x, 0.061, z); tray.add(w);
    for (let t = 0; t < 2; t++) { m4.compose(V(x + (t - 0.5) * 0.04, 0.072, z + (rr() - 0.5) * 0.03), q.setFromEuler(e.set(0, rr() * 3, 0)), V(0.06, 0.06, 0.06)); tuns.setMatrixAt(k++, m4); } }
  tray.add(tuns);
  shadowAll(root);
  return { root, flame, lid, tray, tuns, trayTop: V(0, 0.12, 0.7) };
};

// ---------------------------------------------------------------- moss
const mossStem = (r: () => number, h: number) => {
  const geos: THREE.BufferGeometry[] = [];
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 6; i++) pts.push(V(Math.sin(i * 0.9) * 0.06 * h, (i / 6) * h, Math.cos(i * 0.7) * 0.05 * h));
  geos.push(tube(pts, 0.045 * h, 0.02 * h, 18, 8).toNonIndexed());
  const c = new THREE.CatmullRomCurve3(pts), leaf = sphere(1, 10, 6); leaf.scale(0.05, 0.012, 0.2); leaf.translate(0, 0, 0.17);
  const nl = 46;
  for (let i = 0; i < nl; i++) { const u = 0.08 + 0.9 * (i / nl), p = c.getPointAt(u), g = leaf.clone(), s = h * (1.1 - 0.6 * u);
    g.scale(s, s, s); g.rotateX(-0.75 + 0.25 * u); g.rotateY(i * 2.4 + r() * 0.3); g.translate(p.x, p.y, p.z); geos.push(g.toNonIndexed()); }
  return mergeGeometries(geos)!;
};
const leafTexture = () => dataTex(256, 128, (d) => { const n = noise3(61);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const v = Math.abs(y / 64 - 1), rib = Math.exp(-Math.pow(v / 0.05, 2)), veins = Math.pow(Math.abs(Math.sin(x * 0.12 + v * 6)), 30) * (1 - v),
    k = 0.9 + 0.15 * n(x * 0.05, y * 0.05, 1, 3); const c = [80 + 60 * rib + 30 * veins, 150 + 40 * rib + 20 * veins, 62 + 30 * rib];
    d.set([cb(c[0] * k), cb(c[1] * k), cb(c[2] * k), 255], (y * 256 + x) * 4); } });
export type Moss = { root: THREE.Group; leaf: THREE.Mesh; leafMat: THREE.MeshPhysicalMaterial; stemMats: THREE.MeshPhysicalMaterial[]; drops: THREE.Mesh[]; film: THREE.Mesh; filmMat: THREE.MeshPhysicalMaterial };
const buildMoss = (r: () => number, stems: THREE.BufferGeometry[]): Moss => {
  const root = new THREE.Group();
  const leafMat = new THREE.MeshPhysicalMaterial({ map: leafTexture(), roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color("#d8ffb0"), clearcoat: 0.3 });
  const leaf = mesh(sphere(1, 96, 32), leafMat); leaf.scale.set(5.5, 0.16, 1.9); leaf.position.y = -0.16; root.add(leaf);
  const under = mesh(sphere(1, 48, 24), satin("#2f6a2a", 0.8)); under.scale.set(14, 1.2, 6); under.position.set(0, -2.6, -4); root.add(under);
  const stemMats = ["#3f8a34", "#5aa83e", "#4a9638", "#68b048"].map((c) => satin(c, 0.7));
  for (let i = 0; i < 34; i++) { let x = 0, z = 0; do { x = (r() - 0.5) * 22; z = -1.8 - r() * 9; } while (Math.abs(x) < 1.5 && z > -2.5);
    const s = mesh(stems[i % stems.length], stemMats[i % 4]); const sc = 0.9 + r() * 1.2; s.scale.setScalar(sc); s.position.set(x, -1.2 - r() * 0.6, z); s.rotation.set((r() - 0.5) * 0.2, r() * TAU, (r() - 0.5) * 0.25); root.add(s); }
  for (let i = 0; i < 8; i++) { const x = (r() - 0.5) * 12, z = 1.2 + r() * 2.5, s = mesh(stems[i % stems.length], stemMats[(i + 1) % 4]); s.scale.setScalar(0.5 + r() * 0.4); s.position.set(x, -2.2, z); s.rotation.y = r() * TAU; root.add(s); }
  const wm = waterMat(), drops: THREE.Mesh[] = [];
  for (const [x, y, z, s] of [[1.9, 0.27, -0.45, 0.3], [2.5, 0.15, 0.3, 0.17], [-2.6, 0.2, -0.3, 0.22], [-1.6, 0.12, 0.55, 0.13], [3.4, 0.1, -0.1, 0.11], [0.9, 1.9, -3.4, 0.35], [-3.2, 2.6, -4.2, 0.45]] as const) {
    const d = mesh(sphere(1, 40, 24), wm); d.scale.set(s, s * 0.88, s); d.position.set(x, y, z); root.add(d); drops.push(d);
    const hi = mesh(sphere(0.25, 12, 8), emissiveGlow("#ffffff", 1.0)); hi.position.set(-0.35, 0.45, 0.5); d.add(hi); }
  const filmMat = waterMat(); filmMat.opacity = 0.42;
  const film = mesh(sphere(1, 64, 16), filmMat); film.scale.set(1.6, 0.08, 1.05); film.position.y = 0.0; root.add(film);
  shadowAll(root); leaf.receiveShadow = true;
  return { root, leaf, leafMat, stemMats, drops, film, filmMat };
};

// ---------------------------------------------------------------- the lab: room, table, microscope, slide, chambers
export type Lab = { root: THREE.Group; room: THREE.Group; scope: THREE.Group; lamp: THREE.Mesh; eyepiece: THREE.Vector3 };
const buildLab = (): Lab => {
  const root = new THREE.Group(), room = new THREE.Group(); root.add(room);
  const floor = mesh(new THREE.PlaneGeometry(30, 30), matte("#c9d6dc", 0.6)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.95; room.add(floor);
  const wall = mesh(new THREE.PlaneGeometry(30, 12), matte("#d9efe9", 0.9)); wall.position.set(0, 4, -3); room.add(wall);
  const win = mesh(rbox(2.6, 1.8, 0.05, 0.08), emissiveGlow("#fff6e0", 1.15)); win.position.set(-2.6, 1.6, -2.95); room.add(win);
  for (const x of [-2.6]) for (const [w2, h2, y] of [[0.06, 1.8, 1.6], [2.6, 0.06, 1.6]] as const) { const b = mesh(new THREE.BoxGeometry(w2, h2, 0.08), matte("#9fb8c0")); b.position.set(x, y, -2.9); room.add(b); }
  const shelfM = satin("#b98a5a", 0.6);
  for (const y of [1.2, 2.0]) { const sh = mesh(rbox(2.4, 0.06, 0.4, 0.02), shelfM); sh.position.set(2.4, y, -2.75); room.add(sh); }
  const FL = ["#ff8fb0", "#7fe7ff", "#ffd34a", "#9b8cff", "#5fe39a"];
  for (let i = 0; i < 5; i++) { const fl = new THREE.Group(); fl.position.set(1.5 + i * 0.45, i < 3 ? 1.23 : 2.03, -2.72); room.add(fl);
    const g = mesh(cyl(0.06, 0.14, 0.3, 24), glassMat(0.3, "#e9f6ff")); g.position.y = 0.15; fl.add(g);
    const liq = mesh(cyl(0.05, 0.12, 0.16, 24), satin(FL[i], 0.3)); liq.position.y = 0.09; fl.add(liq); }
  const table = mesh(rbox(5.2, 0.12, 2.2, 0.04), satin("#f2f4f6", 0.35)); table.position.set(0, -0.06, -0.4); room.add(table);
  for (const [x, z] of [[-2.4, -1.3], [2.4, -1.3], [-2.4, 0.5], [2.4, 0.5]]) { const l = mesh(cyl(0.05, 0.05, 0.85, 12), metal("#aeb6bf", 0.3)); l.position.set(x, -0.55, z); room.add(l); }
  // the microscope, sized for Mike
  const scope = new THREE.Group(); root.add(scope);
  const W = glossy("#f4f7fb", 0.25), T = glossy("#17b8ab", 0.25), D = metal("#3b4452", 0.35);
  const base = mesh(rbox(0.62, 0.08, 0.48, 0.03), W); base.position.y = 0.04; scope.add(base);
  const arm = mesh(tube([V(-0.2, 0.06, 0), V(-0.26, 0.35, 0), V(-0.2, 0.7, 0), V(-0.05, 0.82, 0)], 0.07, 0.06, 20, 12), T); scope.add(arm);
  const stage = mesh(rbox(0.46, 0.035, 0.4, 0.01), D); stage.position.set(0.03, 0.4, 0); scope.add(stage);
  const lamp = mesh(cyl(0.05, 0.05, 0.02, 20), emissiveGlow("#fff2b0", 1.6)); lamp.position.set(0.03, 0.42, 0); scope.add(lamp);
  const slide = mesh(rbox(0.3, 0.01, 0.1, 0.004), glassMat(0.4, "#dff4ff")); slide.position.set(0.03, 0.425, 0); scope.add(slide);
  const head = mesh(rbox(0.22, 0.16, 0.2, 0.04), W); head.position.set(0.0, 0.84, 0); scope.add(head);
  const turret = mesh(cyl(0.09, 0.07, 0.07, 24), D); turret.position.set(0.03, 0.73, 0); scope.add(turret);
  const obj = mesh(cyl(0.03, 0.022, 0.18, 16), metal("#c8ced6", 0.2)); obj.position.set(0.03, 0.6, 0); scope.add(obj);
  const tubeE = mesh(cyl(0.045, 0.05, 0.32, 20), W); tubeE.position.set(0.16, 0.96, 0); tubeE.rotation.z = -0.95; scope.add(tubeE);
  const eye = mesh(cyl(0.055, 0.055, 0.06, 20), D); eye.position.set(0.3, 1.06, 0); eye.rotation.z = -0.95; scope.add(eye);
  for (const s of [-1, 1]) { const knob = mesh(cyl(0.07, 0.07, 0.05, 24), T); knob.rotation.x = Math.PI / 2; knob.position.set(-0.22, 0.5, s * 0.1); scope.add(knob); }
  shadowAll(root);
  return { root, room, scope, lamp, eyepiece: V(0.32, 1.08, 0) };
};
export type Slide = { root: THREE.Group; pipette: THREE.Group; drop: THREE.Mesh; puddle: THREE.Mesh; glow: THREE.Mesh };
const buildSlide = (): Slide => {
  const root = new THREE.Group();
  const glow = mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshBasicMaterial({ color: "#d8f6ff", toneMapped: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = -0.6; root.add(glow);
  const glass = mesh(rbox(12, 0.18, 4.2, 0.08), new THREE.MeshPhysicalMaterial({ color: "#e6f7ff", roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false })); glass.position.y = -0.09; root.add(glass);
  const edge = mesh(rbox(12.05, 0.19, 4.25, 0.08), fresnel("#bff4ff", 0.6, 2.0)); edge.position.y = -0.09; root.add(edge);
  const pipette = new THREE.Group(); root.add(pipette);
  const pt = mesh(new THREE.CylinderGeometry(0.42, 0.06, 3.2, 40, 1, true), glassMat(0.28, "#eaf8ff")); pt.position.y = 1.6; pipette.add(pt);
  pipette.add(Object.assign(mesh(new THREE.CylinderGeometry(0.425, 0.062, 3.2, 40, 1, true), fresnel("#cdeeff", 0.5, 2.2)), {}));
  (pipette.children[1] as THREE.Mesh).position.y = 1.6;
  const liquid = mesh(new THREE.CylinderGeometry(0.3, 0.05, 1.4, 32), waterMat()); liquid.position.y = 0.75; pipette.add(liquid);
  const drop = mesh(sphere(0.22, 32, 20), waterMat()); root.add(drop);
  const puddle = mesh(sphere(1, 64, 16), waterMat()); root.add(puddle);
  return { root, pipette, drop, puddle, glow };
};
export type UV = { root: THREE.Group; shaded: Chamber; bright: Chamber; beam: THREE.Mesh; shade: THREE.Mesh; alive: Tardi[]; dead: Tardi[] };
const buildUV = (tex: THREE.Texture): UV => {
  const root = new THREE.Group();
  const shaded = makeChamber(0.95, 0.5), bright = makeChamber(0.95, 0.5); shaded.root.position.set(-0.72, 0, -0.3); bright.root.position.set(0.72, 0, -0.3); root.add(shaded.root, bright.root);
  const shade = mesh(cyl(0.72, 0.72, 0.04, 48), new THREE.MeshPhysicalMaterial({ color: "#2a3a4a", roughness: 0.4, transparent: true, opacity: 0.85 })); shade.position.set(-0.72, 1.55, -0.3); root.add(shade);
  const sm = mesh(cyl(0.02, 0.02, 0.5, 8), metal("#aeb6bf")); sm.position.set(-0.72, 1.32, -0.3); root.add(sm);
  const beam = mesh(new THREE.CylinderGeometry(0.3, 0.62, 2.9, 40, 1, true), new THREE.MeshBasicMaterial({ color: "#9a5cff", transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.position.set(0.72, 2.5, -0.3); root.add(beam);
  const lampH = mesh(cyl(0.38, 0.3, 0.2, 32), glossy("#3b2f5a", 0.3)); lampH.position.set(0.72, 4.05, -0.3); root.add(lampH);
  const lampF = mesh(new THREE.CircleGeometry(0.33, 32), emissiveGlow("#d6b8ff", 1.6)); lampF.rotation.x = Math.PI / 2; lampF.position.set(0.72, 3.94, -0.3); root.add(lampF);
  const alive = [0, 1].map((i) => { const t = makeTardi(tex); t.root.scale.setScalar(0.3); t.root.position.set(-0.16 + i * 0.3, 0.09, -0.1 + i * 0.16); t.root.rotation.y = 0.4 - i * 0.9; shaded.inner.add(t.root); return t; });
  const dead = [0, 1, 2].map((i) => { const t = makeTardi(tex); t.root.scale.setScalar(0.3); t.root.position.set(-0.2 + i * 0.2, 0.09, (i % 2) * 0.2 - 0.08); t.root.rotation.y = i * 1.3; bright.inner.add(t.root); t.base.set("#c9c2b4"); return t; });
  return { root, shaded, bright, beam, shade, alive, dead };
};

// ---------------------------------------------------------------- the concept tun
export type Concept = { root: THREE.Group; shellMat: THREE.MeshPhysicalMaterial; dots: THREE.InstancedMesh; seeds: number[][] };
const buildConcept = (r: () => number): Concept => {
  const root = new THREE.Group(), g = tunGeometry();
  const shellMat = new THREE.MeshPhysicalMaterial({ color: "#e8c898", roughness: 0.35, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
  const shell = mesh(g, shellMat); shell.scale.setScalar(3); root.add(shell);
  const rim = mesh(g, fresnel("#ffe6b0", 0.8, 2.2)); rim.scale.setScalar(3.03); root.add(rim);
  const dots = new THREE.InstancedMesh(sphere(0.035, 10, 8), haloM("#ffd36a", 0.95), 150); dots.frustumCulled = false; root.add(dots);
  const seeds = Array.from({ length: 150 }, () => [r(), r(), r(), r()]);
  return { root, shellMat, dots, seeds };
};

// ---------------------------------------------------------------- the museum
export type Museum = { root: THREE.Group; globe: THREE.Group; display: THREE.Group };
const tileTexture = () => dataTex(128, 128, (d) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const a = (Math.floor(x / 64) + Math.floor(y / 64)) % 2, line = x % 64 < 2 || y % 64 < 2, c = line ? [180, 160, 130] : a ? [238, 226, 204] : [214, 196, 168]; d.set([c[0], c[1], c[2], 255], (y * 128 + x) * 4); } });
const buildMuseum = (r: () => number, stems: THREE.BufferGeometry[]): Museum => {
  const root = new THREE.Group();
  const tex = tileTexture(); tex.repeat.set(10, 10);
  const floor = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.35, clearcoat: 0.6 })); floor.rotation.x = -Math.PI / 2; root.add(floor);
  const wall = mesh(new THREE.CylinderGeometry(11, 11, 9, 64, 1, true, Math.PI * 0.6, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color: "#2e4a7a", roughness: 0.9, side: THREE.BackSide })); wall.position.set(0, 4.5, 4); root.add(wall);
  for (let i = 0; i < 6; i++) { const a = Math.PI * 0.62 + (i / 5) * Math.PI * 0.76, x = Math.sin(a) * 10.4, z = Math.cos(a) * 10.4 + 4;
    const col = mesh(cyl(0.35, 0.4, 7, 24), satin("#efe6d2", 0.5)); col.position.set(x, 3.5, z); root.add(col);
    const banner = mesh(rbox(1.2, 2.2, 0.05, 0.05), satin(["#ff9a6a", "#7fe7ff", "#ffd34a", "#9b8cff", "#5fe39a", "#ff8fb0"][i], 0.6)); banner.position.set(x * 0.97, 4.2, z * 0.97 + 0.03 * 4); banner.lookAt(0, 4.2, 4); root.add(banner); }
  // the globe on its plinth
  const globe = new THREE.Group(); globe.position.set(0, 0, -5); root.add(globe);
  const plinth = mesh(cyl(1.1, 1.3, 1.4, 48), satin("#efe6d2", 0.45)); plinth.position.y = 0.7; globe.add(plinth);
  const band = mesh(new THREE.TorusGeometry(1.12, 0.05, 10, 64), metal("#f0c050", 0.2)); band.rotation.x = Math.PI / 2; band.position.y = 1.36; globe.add(band);
  const earthM = new THREE.MeshPhysicalMaterial({ map: earthTexture(), roughness: 0.5, clearcoat: 0.6 });
  const ball = mesh(sphere(1.25, 96, 64), earthM); ball.position.y = 2.9; ball.rotation.z = 0.4; ball.name = "globeBall"; globe.add(ball);
  const atm = mesh(sphere(1.33, 64, 40), atmosphere("#8fe6ff", 2.4, 1.4)); atm.position.y = 2.9; globe.add(atm);
  const mer = mesh(new THREE.TorusGeometry(1.42, 0.04, 10, 96, Math.PI * 1.2), metal("#f0c050", 0.2)); mer.position.y = 2.9; mer.rotation.set(0, 0, -Math.PI * 0.1 + 0.4); globe.add(mer);
  // the display: a moss mound where the model water bear walks
  const display = new THREE.Group(); display.position.set(0.6, 0, 0.2); root.add(display);
  const pedestal = mesh(cyl(1.5, 1.6, 0.4, 48), satin("#3b2f5a", 0.4)); pedestal.position.y = 0.2; display.add(pedestal);
  const glowR = mesh(new THREE.TorusGeometry(1.52, 0.03, 8, 96), emissiveGlow("#62f4ff", 1.2)); glowR.rotation.x = Math.PI / 2; glowR.position.y = 0.41; display.add(glowR);
  const mound = mesh(sphere(1.4, 48, 20), satin("#4f9a3a", 0.75)); mound.scale.set(1, 0.18, 1); mound.position.y = 0.4; display.add(mound);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + r() * 0.4, d = 1.15 + r() * 0.18, s = mesh(stems[i % stems.length], satin(["#3f8a34", "#5aa83e", "#68b048"][i % 3], 0.7)); s.scale.setScalar(0.15 + r() * 0.06); s.position.set(Math.cos(a) * d, 0.42, Math.sin(a) * d); s.rotation.y = r() * TAU; display.add(s); }
  shadowAll(root); floor.castShadow = false;
  return { root, globe, display };
};

// ---------------------------------------------------------------- the world
export type Props = { helmet: THREE.Group; sparkles: THREE.Group; rings: THREE.Mesh[]; magnifier: THREE.Group; earth: THREE.Group; stars: THREE.Points };
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; fill: THREE.HemisphereLight; fog: THREE.Fog;
  mike: Mike; hero: Tardi; bubble: Bubble; chamber: Chamber; craft: Craft; moss: Moss; lab: Lab; slide: Slide; uv: UV; concept: Concept; museum: Museum; props: Props };
export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  void env;
  const scene = new THREE.Scene(), fog = new THREE.Fog(new THREE.Color("#0a0c18"), 200, 400); scene.fog = fog;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35; pm.dispose(); }
  const key = new THREE.DirectionalLight("#fff4e0", 2.4); key.position.set(4, 7, 5); scene.add(key, key.target);
  softShadows(key, { size: 8, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#7fe0ff", 1.8); rimA.position.set(-5, 3, -5); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#ff9ad6", 1.2); rimB.position.set(5, 2, -5); scene.add(rimB, rimB.target);
  const fill = new THREE.HemisphereLight("#d8eef0", "#3a3a48", 0.8); scene.add(fill);
  const r = rand(3131), dot = dotTexture(), tex = tardiTexture();
  const stems = [mossStem(r, 3.2), mossStem(r, 4.2), mossStem(r, 3.7)];
  const mike = buildMike(); scene.add(mike.rig.root);
  mike.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
  const hero = makeTardi(tex); scene.add(hero.root);
  const bubble = buildBubble(tex, stems, r); scene.add(bubble.root);
  const chamber = makeChamber(); scene.add(chamber.root);
  { const tg = tunGeometry(), tm = satin("#b08a58", 0.8); for (let i = 0; i < 3; i++) { const t = mesh(tg, tm); t.scale.setScalar(0.22); t.position.set(-0.14 + i * 0.14, 0.12, (i % 2) * 0.1 - 0.05); t.rotation.y = i; chamber.inner.add(t); } }
  const craft = buildCraft(); scene.add(craft.root);
  const moss = buildMoss(r, stems); scene.add(moss.root);
  const lab = buildLab(); scene.add(lab.root);
  const slide = buildSlide(); scene.add(slide.root);
  const uv = buildUV(tex); scene.add(uv.root);
  const concept = buildConcept(r); scene.add(concept.root);
  const museum = buildMuseum(r, stems); scene.add(museum.root);
  const NT = 1600, tp = new Float32Array(NT * 3);
  for (let i = 0; i < NT; i++) { const a = r() * TAU, b = Math.acos(2 * r() - 1), d = 150 + r() * 40; tp.set([Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(tp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, map: dot, color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); scene.add(stars);
  const earth = new THREE.Group(); scene.add(earth);
  { const em = new THREE.MeshPhysicalMaterial({ map: earthTexture(), roughness: 0.6, clearcoat: 0.4 }); em.fog = false; const at = atmosphere("#8fe6ff", 2.4, 1.6); at.fog = false;
    const ball = mesh(sphere(1, 128, 96), em); ball.name = "earthBall"; earth.add(ball, mesh(sphere(1.04, 96, 64), at)); }
  const helmet = new THREE.Group(); mike.ballHead.add(helmet);
  { const C0 = 0.08, R = 0.64, yc = -0.5, th = Math.acos((yc - C0) / R), rr = Math.sqrt(R * R - (yc - C0) ** 2);
    const g = mesh(new THREE.SphereGeometry(R, 64, 40, 0, TAU, 0, th), glassMat(0.1, "#e6f8ff")); g.position.y = C0; helmet.add(g);
    const rim = mesh(new THREE.SphereGeometry(R + 0.003, 64, 40, 0, TAU, 0, th), fresnel("#cdeeff", 0.45, 3.0)); rim.position.y = C0; helmet.add(rim);
    const collar = mesh(new THREE.TorusGeometry(rr, 0.035, 14, 64), glossy("#0f8f86", 0.25)); collar.rotation.x = Math.PI / 2; collar.position.y = yc; helmet.add(collar);
    const shine = mesh(new THREE.RingGeometry(0.44, 0.5, 48, 1, 0.5, 0.9), haloM("#ffffff", 0.18)); shine.position.set(0, C0, 0); helmet.add(shine); shine.userData.bill = true; }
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
  return { scene, key, rimA, rimB, fill, fog, mike, hero, bubble, chamber, craft, moss, lab, slide, uv, concept, museum, props: { helmet, sparkles, rings, magnifier, earth, stars } };
};

export type Name = "mike" | "helmet" | "hero" | "bubble" | "chamber" | "craft" | "moss" | "lab" | "room" | "scope" | "slide" | "uv" | "concept" | "museum" | "stars" | "earth" | "magnifier" | "sparkles" | "rings";
export const showOnly = (w: World, names: Name[]) => {
  const on = new Set<string>(names), P = w.props;
  const objs: Record<Name, THREE.Object3D> = { mike: w.mike.rig.root, helmet: P.helmet, hero: w.hero.root, bubble: w.bubble.root, chamber: w.chamber.root, craft: w.craft.root, moss: w.moss.root, lab: w.lab.root,
    room: w.lab.room, scope: w.lab.scope, slide: w.slide.root, uv: w.uv.root, concept: w.concept.root, museum: w.museum.root, stars: P.stars, earth: P.earth, magnifier: P.magnifier, sparkles: P.sparkles, rings: P.rings[0] };
  for (const [k, o] of Object.entries(objs)) o.visible = on.has(k);
  if (on.has("room") || on.has("scope")) w.lab.root.visible = true;
  for (const m of P.rings) m.visible = on.has("rings");
};
