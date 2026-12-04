// JONATHAN'S WORLD. The characters, props and places of "The World's Oldest Living Land Animal",
// built once (memo) and posed from the frame alone by the shots in jonathan.ts.
//
//   Mike      a small round glossy teal robot: navy face screen, glowing cyan oval eyes and smile,
//             a short antenna with a glowing yellow bulb, small rounded teal arms, navy feet,
//             a yellow star badge on his belly. A rig with two posable arms and a head pivot.
//   Jonathan  a giant cartoon tortoise: a domed shell with raised, weathered scutes (real relief,
//             not a painted texture), a wrinkled neck, a big kind face whose eyes can turn milky.
//   Props     a golden question mark, a trophy, Plantation House, palms, a parchment map, a
//             five-pence coin with Jonathan in relief, a desk calendar with a wax seal, confetti,
//             party hat and horn, floating music notes, sparkles.
//
// Look: a modern animated-feature palette. Warm sun key, a coloured rim, a sky fill; clearcoat on
// Mike, satin skin and shell, metal only where it is metal (and lit by a studio environment so it
// reads as metal, not as black). Everything seeded; nothing reads a clock.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Env } from "./core";
import { emissiveGlow, contactShadow, softShadows } from "../three-core/look";
import { rand } from "../three-core/stage";
import { flag, head, limb, makeRig, part, type Rig } from "../three-core/rig";

// ---------------------------------------------------------------- palette
export const C = {
  teal: "#17b8ab", tealDeep: "#0f8f86", navy: "#141a3c", navyFeet: "#1b2550", cyan: "#62f4ff", yellow: "#ffd23f",
  skin: "#9a8e74", skinDark: "#7c715b", shellA: "#7a5f3a", shellB: "#8f7445", shellC: "#64502f", seam: "#3d2f1c", rim: "#c9b07a",
  grass: "#55c23a", grassDeep: "#2f9a35", grassFar: "#9ed36a", sky: "#7cc8ff", horizon: "#fff0c8",
  gold: "#ffc53a", silver: "#d9dee6", white: "#f6f1e6", roof: "#5c6f8c", window: "#2b3f66",
};

// ---------------------------------------------------------------- materials
const glossy = (color: THREE.ColorRepresentation, rough = 0.32) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12 });
const satinSkin = (color: THREE.ColorRepresentation, rough = 0.62) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#fff3dc"), 0.5) });
const metal = (color: THREE.ColorRepresentation, rough = 0.22) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.1 });
const flat = (color: THREE.ColorRepresentation, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
/** a soft additive halo: the glow around a bulb or an eye */
const halo = (color: THREE.ColorRepresentation, opacity = 0.35) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });

const sphere = (r: number, w = 48, h = 32) => new THREE.SphereGeometry(r, w, h);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => new THREE.Mesh(g, m);

// ---------------------------------------------------------------- MIKE
export type Mike = { rig: Rig; eyes: THREE.Group; eyeL: THREE.Object3D; eyeR: THREE.Object3D; joyL: THREE.Object3D; joyR: THREE.Object3D;
  smile: THREE.Mesh; antenna: THREE.Group; bulb: THREE.Object3D; hat: THREE.Group; ballHead: THREE.Group; shadow: THREE.Mesh };
export const buildMike = (): Mike => {
  const rig = makeRig("mike", { hipHeight: 0.52 });
  // the head IS the body: one glossy ball that tilts, nods and turns on a pivot at its centre
  const h = head(rig, "ball", { at: [0, 0, 0], max: [1.0, 0.5] }), ball = h.pivot;
  const body = part(rig, ball, "body", mesh(sphere(0.4, 64, 48), glossy(C.teal)));
  body.scale.set(1, 0.97, 0.93);
  // a subtle belt seam where a toy's two halves would meet
  const seam = part(rig, ball, "seam", mesh(new THREE.TorusGeometry(0.392, 0.008, 8, 96), glossy(C.tealDeep, 0.4)));
  seam.rotation.x = Math.PI / 2; seam.position.y = -0.1; seam.scale.set(1, 0.93, 1);
  // face screen: a dark glossy lens bulging from the front of the ball
  const screen = part(rig, ball, "screen", mesh(sphere(0.3, 64, 40), glossy(C.navy, 0.12)));
  screen.scale.set(0.98, 0.74, 0.5); screen.position.set(0, 0.06, 0.24);
  const bezel = part(rig, ball, "bezel", mesh(new THREE.TorusGeometry(0.295, 0.022, 16, 96), glossy(C.tealDeep, 0.3)));
  bezel.scale.set(0.98, 0.74, 0.6); bezel.position.set(0, 0.06, 0.255); bezel.rotation.x = -0.12;
  // eyes: glowing cyan ovals on the screen, with a soft halo; joy eyes are happy arcs (^ ^)
  const eyes = new THREE.Group(); eyes.position.set(0, 0.085, 0.385); eyes.rotation.x = -0.18; ball.add(eyes);
  const eyeGeo = sphere(0.052, 24, 16), eyeMat = emissiveGlow(C.cyan, 1.5), glow = halo(C.cyan, 0.28);
  const mkEye = (x: number) => { const g = new THREE.Group(); g.position.x = x; const e = mesh(eyeGeo, eyeMat); e.scale.set(0.78, 1.18, 0.35); const hl = mesh(sphere(0.11, 16, 12), glow); hl.scale.set(0.8, 1, 0.2); g.add(e, hl); eyes.add(g); return g; };
  const eyeL = mkEye(-0.1), eyeR = mkEye(0.1);
  const arcGeo = new THREE.TorusGeometry(0.045, 0.014, 10, 24, Math.PI);
  const mkJoy = (x: number) => { const a = mesh(arcGeo, eyeMat); a.position.set(x, -0.01, 0); a.visible = false; eyes.add(a); return a; };
  const joyL = mkJoy(-0.1), joyR = mkJoy(0.1);
  const smile = mesh(new THREE.TorusGeometry(0.055, 0.012, 10, 32, Math.PI), eyeMat); smile.rotation.z = Math.PI; smile.position.set(0, -0.085, 0.0); eyes.add(smile);
  // badge: a yellow disc with a raised star, on the belly
  const badge = new THREE.Group(); badge.position.set(0, -0.22, 0.335); badge.rotation.x = 0.55; ball.add(badge);
  const disc = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 40), glossy(C.yellow, 0.25)); disc.rotation.x = Math.PI / 2; badge.add(disc);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.02 : 0.048; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) star.lineTo(x, y); else star.moveTo(x, y); }
  const starM = mesh(new THREE.ExtrudeGeometry(star, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }), glossy("#fff2a8", 0.2)); starM.position.z = 0.012; badge.add(starM);
  // antenna with a glowing bulb; it bends from its base (flag "antenna")
  const antenna = new THREE.Group(); antenna.position.set(0, 0.37, 0); ball.add(antenna);
  const stalk = mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.17, 16), glossy(C.navyFeet, 0.3)); stalk.position.y = 0.085; antenna.add(stalk);
  const collar = mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.03, 24), glossy(C.tealDeep, 0.3)); antenna.add(collar);
  const bulb = new THREE.Group(); bulb.position.y = 0.2; antenna.add(bulb);
  bulb.add(mesh(sphere(0.05, 24, 16), emissiveGlow(C.yellow, 1.6)));
  const bh = mesh(sphere(0.12, 16, 12), halo(C.yellow, 0.3)); bulb.add(bh);
  // party hat (scene 10): a striped cone that sits over the antenna base
  const hat = new THREE.Group(); hat.position.set(0.05, 0.36, 0.02); hat.rotation.z = -0.25; hat.visible = false; ball.add(hat);
  const cone = mesh(new THREE.ConeGeometry(0.11, 0.26, 32, 6, true), new THREE.MeshPhysicalMaterial({ map: stripeTexture(), roughness: 0.45, clearcoat: 0.6, side: THREE.DoubleSide })); cone.position.y = 0.13; hat.add(cone);
  const pom = mesh(sphere(0.035, 16, 12), glossy("#ff4f8b", 0.4)); pom.position.y = 0.27; hat.add(pom);
  // arms: short rounded teal limbs with round hands, hanging from the sides of the ball
  const armMat = glossy(C.teal, 0.3), handMat = glossy(C.tealDeep, 0.3);
  for (const side of ["left", "right"] as const) {
    const s = side === "left" ? -1 : 1;
    limb(rig, `arms.${side}`, { parent: ball, at: [0.34 * s, -0.12, 0.1], lengths: [0.17, 0.16], radius: [0.042, 0.038], rest: [0.08 * s, -0.22, 0.03], pole: [0.1 * s, 0, -0.2], material: armMat, jointMaterial: armMat,
      end: () => { const g = new THREE.Group(); const hand = mesh(sphere(0.058, 24, 16), handMat); hand.position.y = 0.04; hand.scale.set(1, 1.05, 0.9); g.add(hand); return g; },
      gripPoint: [0, 0.05, 0.03], gripAxis: [1, 0, 0] });
  }
  // feet: navy domes under the ball, on the root (they stay planted when Mike hops)
  for (const s of [-1, 1]) { const foot = part(rig, rig.root, `foot.${s < 0 ? "left" : "right"}`, mesh(sphere(0.1, 32, 20, ), glossy(C.navyFeet, 0.3))); foot.scale.set(1, 0.55, 1.35); foot.position.set(0.14 * s, 0.05, 0.03); }
  // flags
  flag(rig, "blink", (r, v) => { const y = 1 - 0.92 * v; for (const e of [eyeL, eyeR]) e.scale.set(1, y, 1); });
  flag(rig, "joy", (r, v) => { const on = v > 0.5; eyeL.visible = eyeR.visible = !on; joyL.visible = joyR.visible = on; });
  flag(rig, "antenna", (r, v) => { antenna.rotation.z = v * 0.5; });
  flag(rig, "hat", (r, v) => { hat.visible = v > 0.5; });
  flag(rig, "glow", (r, v) => { const k = 0.85 + 0.3 * v; bh.scale.setScalar(k); });
  const shadow = contactShadow(0.95, 0.7, { opacity: 0.5, color: "#2b3a1e" }); shadow.position.y = 0.006; rig.root.add(shadow);
  return { rig, eyes, eyeL, eyeR, joyL, joyR, smile, antenna, bulb, hat, ballHead: ball, shadow };
};

/** pink and white stripes for the party hat, drawn once */
const stripeTexture = () => {
  const w = 64, h = 64, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const on = Math.floor((x + y * 0.6) / 8) % 2 === 0; data.set(on ? [255, 92, 150, 255] : [255, 236, 120, 255], (y * w + x) * 4); }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
};

// ---------------------------------------------------------------- JONATHAN
export type Tortoise = { root: THREE.Group; neck: THREE.Group; headPivot: THREE.Group; irisMats: THREE.MeshPhysicalMaterial[]; pupils: THREE.Mesh[];
  lids: THREE.Mesh[]; legs: THREE.Group[]; jaw: THREE.Group; shadow: THREE.Mesh; horn: THREE.Group };

/**
 * The shell as real relief: a dome whose surface is split into scutes (a Voronoi on the sphere, seeds
 * laid out like a giant tortoise's: a row of vertebrals, costals either side, a ring of marginals),
 * each scute raised toward its middle and ringed with growth lines, seams sunk and darker.
 */
const shellGeometry = (seed = 11) => {
  const r = rand(seed), dirs: THREE.Vector3[] = [];
  const at = (polarDeg: number, azDeg: number) => { const p = (polarDeg * Math.PI) / 180, a = (azDeg * Math.PI) / 180; return new THREE.Vector3(Math.sin(p) * Math.sin(a), Math.cos(p), Math.sin(p) * Math.cos(a)); };
  // vertebrals along the midline (z is the head end)
  for (const p of [0, 26, -26, 50, -50]) dirs.push(p >= 0 ? at(p, 0) : at(-p, 180));
  // costals, four a side
  for (const az of [38, 82, 112, 150]) { dirs.push(at(42 + (az > 100 ? 8 : 0), az)); dirs.push(at(42 + (az > 100 ? 8 : 0), -az)); }
  // marginals: a ring near the rim
  for (let i = 0; i < 22; i++) dirs.push(at(76, (i / 22) * 360 + 8));
  const tints = dirs.map(() => r());
  const geo = new THREE.SphereGeometry(1, 160, 80, 0, Math.PI * 2, 0, Math.PI / 2 + 0.06);
  const pos = geo.getAttribute("position"), col = new Float32Array(pos.count * 3), v = new THREE.Vector3();
  const cA = new THREE.Color(C.shellA), cB = new THREE.Color(C.shellB), cC = new THREE.Color(C.shellC), cS = new THREE.Color(C.seam), cRim = new THREE.Color(C.rim), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    let d1 = 9, d2 = 9, k = 0;
    for (let j = 0; j < dirs.length; j++) { const d = v.angleTo(dirs[j]); if (d < d1) { d2 = d1; d1 = d; k = j; } else if (d < d2) d2 = d; }
    const edge = d2 - d1;                                   // 0 on a seam, grows toward the scute's middle
    const lift = Math.min(1, edge / 0.22), bump = lift * lift * (3 - 2 * lift);
    const rings = 0.5 + 0.5 * Math.cos(d1 * 70);            // growth rings around each scute's centre
    const below = v.y < 0.12 ? (0.12 - v.y) / 0.18 : 0;     // the lip flares out a little at the rim
    const radial = 1 + 0.06 * bump + 0.008 * rings * lift - 0.025 * (1 - Math.min(1, edge / 0.03)) + 0.05 * Math.min(1, below);
    pos.setXYZ(i, v.x * radial, v.y * radial, v.z * radial);
    const t = tints[k];
    tmp.copy(cA).lerp(t < 0.5 ? cB : cC, Math.abs(t - 0.5) * 1.6);
    tmp.lerp(cRim, 0.22 * rings * (1 - lift) + 0.12 * Math.max(0, 1 - d1 / 0.12));   // pale growth bands toward the seams, a worn pale centre
    if (edge < 0.035) tmp.lerp(cS, 0.75 * (1 - edge / 0.035));
    if (v.y < 0.1) tmp.lerp(cRim, 0.35 * Math.min(1, (0.1 - v.y) / 0.12));
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
};

export const buildTortoise = (): Tortoise => {
  const root = new THREE.Group(); root.name = "jonathan";
  const skinMat = satinSkin(C.skin), skinDark = satinSkin(C.skinDark, 0.7);
  const shellMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.3, sheenColor: new THREE.Color("#e6d3a8") });
  const shell = mesh(shellGeometry(), shellMat); shell.scale.set(1.15, 0.78, 1.38); shell.position.y = 0.42; shell.name = "shell";
  root.add(shell);
  // the lower body under the shell, mostly hidden: it closes the gap above the legs
  const belly = mesh(sphere(1, 48, 24), skinDark); belly.scale.set(1.05, 0.32, 1.28); belly.position.y = 0.45; root.add(belly);
  // legs: stubby, scaly columns with round feet and pale nails; each on its own group so it can step
  const legs: THREE.Group[] = [];
  const legGeo = new THREE.CylinderGeometry(0.2, 0.25, 0.55, 28, 6);
  { const p = legGeo.getAttribute("position"), q = new THREE.Vector3(); const r = rand(5); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const n = 1 + 0.06 * Math.sin(q.y * 30 + Math.atan2(q.z, q.x) * 6) * (0.5 + r() * 0.5); p.setXYZ(i, q.x * n, q.y, q.z * n); } legGeo.computeVertexNormals(); }
  const nailMat = satinSkin("#efe2c4", 0.4);
  for (const [x, z, yaw] of [[0.82, 0.86, 0.3], [-0.82, 0.86, -0.3], [0.8, -0.86, -0.3], [-0.8, -0.86, 0.3]] as const) {
    const g = new THREE.Group(); g.position.set(x, 0.3, z); g.rotation.y = yaw; root.add(g);
    const leg = mesh(legGeo, skinMat); g.add(leg);
    const foot = mesh(sphere(0.27, 32, 16), skinMat); foot.scale.set(1, 0.42, 1.08); foot.position.y = -0.27; g.add(foot);
    for (let n = 0; n < 4; n++) { const a = (n - 1.5) * 0.36, nail = mesh(new THREE.ConeGeometry(0.035, 0.08, 12), nailMat); nail.position.set(Math.sin(a) * 0.25, -0.3, Math.cos(a) * 0.25 * Math.sign(z)); nail.rotation.x = Math.sign(z) * 1.35; nail.rotation.z = -a * Math.sign(z); g.add(nail); }
    legs.push(g);
  }
  // tail
  const tail = mesh(new THREE.ConeGeometry(0.1, 0.3, 16), skinMat); tail.position.set(0, 0.32, -1.38); tail.rotation.x = -1.9; root.add(tail);
  // neck: a wrinkled tube from under the front of the shell, on a pivot so it can rise, rest and turn
  const neck = new THREE.Group(); neck.position.set(0, 0.5, 1.15); neck.rotation.order = "YXZ"; root.add(neck);
  const neckGeo = new THREE.CapsuleGeometry(0.2, 0.62, 12, 28); neckGeo.rotateX(Math.PI / 2);
  const neckM = mesh(neckGeo, skinMat); neckM.position.z = 0.32; neck.add(neckM);
  for (let i = 0; i < 5; i++) { const w = mesh(new THREE.TorusGeometry(0.205 - i * 0.004, 0.018, 8, 40), skinDark); w.position.z = 0.1 + i * 0.12; w.scale.set(1, 1, 0.6); neck.add(w); }
  // head
  const headPivot = new THREE.Group(); headPivot.position.set(0, 0.06, 0.74); headPivot.rotation.order = "YXZ"; neck.add(headPivot);
  const skull = mesh(sphere(0.3, 48, 32), skinMat); skull.scale.set(0.92, 0.82, 1.05); headPivot.add(skull);
  const snout = mesh(sphere(0.22, 40, 24), skinMat); snout.scale.set(0.95, 0.7, 0.9); snout.position.set(0, -0.06, 0.2); headPivot.add(snout);
  // a gentle beak-line smile and two nostrils
  const jaw = new THREE.Group(); jaw.position.set(0, -0.1, 0.28); headPivot.add(jaw);
  const mouth = mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 40, Math.PI * 0.7), satinSkin("#4a3d2c", 0.6)); mouth.rotation.set(0.2, 0, Math.PI + Math.PI * 0.15); jaw.add(mouth);
  for (const s of [-1, 1]) { const n = mesh(sphere(0.016, 12, 8), flat("#3a2f24")); n.position.set(0.05 * s, 0.01, 0.45); headPivot.add(n); }
  // eyes: white, a warm brown iris (milky blue-grey when blind), a pupil, a highlight, and a heavy lid
  const irisMats: THREE.MeshPhysicalMaterial[] = [], pupils: THREE.Mesh[] = [], lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(0.17 * s, 0.07, 0.17); eye.rotation.y = 0.45 * s; headPivot.add(eye);
    eye.add(mesh(sphere(0.085, 32, 24), glossy("#fbf7ee", 0.2)));
    const irisMat = new THREE.MeshPhysicalMaterial({ color: "#6b4424", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }); irisMats.push(irisMat);
    const iris = mesh(sphere(0.052, 32, 20), irisMat); iris.scale.set(1, 1, 0.55); iris.position.z = 0.062; eye.add(iris);
    const pupil = mesh(sphere(0.03, 24, 16), glossy("#120c08", 0.1)); pupil.scale.set(1, 1, 0.5); pupil.position.z = 0.088; eye.add(pupil); pupils.push(pupil);
    const hl = mesh(sphere(0.012, 12, 8), emissiveGlow("#ffffff", 1.2)); hl.position.set(0.02, 0.025, 0.098); eye.add(hl);
    const lid = mesh(new THREE.SphereGeometry(0.095, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), skinMat); lid.rotation.x = -0.35; eye.add(lid); lids.push(lid);
    const brow = mesh(new THREE.TorusGeometry(0.09, 0.016, 8, 24, Math.PI * 0.8), skinDark); brow.position.set(0, 0.03, 0.02); brow.rotation.set(-0.5, 0, Math.PI * 0.1); eye.add(brow);
  }
  // a party horn (scene 10), resting against the shell
  const horn = new THREE.Group(); horn.position.set(0.95, 0.65, 0.55); horn.rotation.set(0.2, 0.3, -0.9); horn.visible = false; root.add(horn);
  const hornTube = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 12), glossy("#3fa9ff", 0.3)); hornTube.position.y = 0.15; horn.add(hornTube);
  const hornBell = mesh(new THREE.ConeGeometry(0.09, 0.22, 24, 1, true), new THREE.MeshPhysicalMaterial({ map: stripeTexture(), roughness: 0.4, clearcoat: 0.6, side: THREE.DoubleSide })); hornBell.position.y = 0.4; hornBell.rotation.z = Math.PI; horn.add(hornBell);
  const shadow = contactShadow(3.4, 0.65, { opacity: 0.55, color: "#2b3a1e", aspect: 0.85 }); shadow.position.y = 0.008; root.add(shadow);
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o !== shadow) { o.castShadow = true; o.receiveShadow = false; } });
  return { root, neck, headPivot, irisMats, pupils, lids, legs, jaw, shadow, horn };
};

/** Jonathan's blind eyes (scene 6 on): the iris clouds over to a milky blue-grey, the pupil fades into it */
export const setCloudy = (t: Tortoise, k: number) => {
  const a = new THREE.Color("#6b4424"), b = new THREE.Color("#c9d3d6");
  for (const m of t.irisMats) m.color.copy(a).lerp(b, k);
  for (const p of t.pupils) p.scale.set(1 - 0.75 * k, 1 - 0.75 * k, 0.5);
};

// ---------------------------------------------------------------- THE MEADOW
export type World = { scene: THREE.Scene; key: THREE.DirectionalLight; rimA: THREE.DirectionalLight; rimB: THREE.DirectionalLight; sky: THREE.HemisphereLight;
  mike: Mike; jon: Tortoise; props: Props; grass: THREE.InstancedMesh; flowers: THREE.InstancedMesh; ground: THREE.Mesh };

const groundHeight = (x: number, z: number) => 0.18 * Math.sin(x * 0.17 + 1.3) * Math.cos(z * 0.13) + 0.12 * Math.sin(z * 0.31 + x * 0.07) - (Math.hypot(x, z) < 6 ? 0.3 * (1 - Math.hypot(x, z) / 6) ** 2 * 0 : 0);
/** the lawn is flat where the characters stand (|x|,|z| < 5) and rolls gently beyond */
export const groundY = (x: number, z: number) => { const d = Math.hypot(x, z + 2), k = Math.min(1, Math.max(0, (d - 5) / 6)); return groundHeight(x, z) * k * k; };

const tree = (r: () => number, s: number, tint: number) => {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.12 * s, 0.2 * s, 1.6 * s, 12), satinSkin("#7a5233", 0.8)); trunk.position.y = 0.8 * s; g.add(trunk);
  const leaf = new THREE.Color("#3fae45").lerp(new THREE.Color(tint < 0.5 ? "#8bd34a" : "#1f8a4a"), Math.abs(tint - 0.5) * 2);
  for (let i = 0; i < 5; i++) { const b = mesh(new THREE.IcosahedronGeometry((0.65 + r() * 0.35) * s, 3), satinSkin(leaf.clone().offsetHSL(0, 0, (r() - 0.5) * 0.08), 0.75)); b.position.set((r() - 0.5) * 1.1 * s, (1.9 + r() * 0.9) * s, (r() - 0.5) * 1.1 * s); g.add(b); }
  return g;
};
export const palm = (r: () => number, s = 1) => {
  const g = new THREE.Group(), bark = satinSkin("#9a7350", 0.85);
  let y = 0, x = 0; const bend = (r() - 0.5) * 0.25;
  for (let i = 0; i < 9; i++) { const seg = mesh(new THREE.CylinderGeometry(0.11 * s * (1 - i * 0.04), 0.13 * s * (1 - i * 0.04), 0.48 * s, 12), bark); seg.position.set(x, y + 0.24 * s, 0); seg.rotation.z = -bend * 1.2; g.add(seg); y += 0.45 * s; x += bend * 0.45 * s; }
  const crown = new THREE.Group(); crown.position.set(x, y, 0); g.add(crown);
  const frondMat = satinSkin("#3c9a3a", 0.7);
  for (let i = 0; i < 9; i++) {
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(0.35 * s, 0.9 * s, 0, 2.1 * s); shape.quadraticCurveTo(-0.35 * s, 0.9 * s, 0, 0);
    const fg = new THREE.ShapeGeometry(shape, 12); const p = fg.getAttribute("position");
    for (let k = 0; k < p.count; k++) { const yy = p.getY(k); p.setZ(k, -0.25 * (yy / s) ** 2 * s); } fg.computeVertexNormals();
    const f = mesh(fg, new THREE.MeshStandardMaterial({ color: frondMat.color, roughness: 0.7, side: THREE.DoubleSide }));
    f.rotation.set(-0.5 - r() * 0.3, (i / 9) * Math.PI * 2, 0, "YXZ"); crown.add(f);
  }
  return g;
};
const hedge = (w: number, h: number, d: number) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(h, d) * 0.45), satinSkin("#2f8f3e", 0.8));

export const buildWorld = (env: Env, renderer: THREE.WebGLRenderer): World => {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(new THREE.Color("#cfe9e6"), 26, 90);
  // a studio environment so metal (trophy, coin, seal) and clearcoat read as shiny, never as black
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55; pm.dispose(); }
  // lights: warm sun key (casts the only shadows), two coloured rims (lilac and cyan), a sky fill
  const key = new THREE.DirectionalLight("#fff0d6", 2.7); key.position.set(6, 9, 7); scene.add(key, key.target);
  softShadows(key, { size: 7, mapSize: 2048 });
  const rimA = new THREE.DirectionalLight("#c79bff", 2.2); rimA.position.set(-6, 4, -7); scene.add(rimA, rimA.target);
  const rimB = new THREE.DirectionalLight("#7fe7ff", 1.4); rimB.position.set(7, 3, -6); scene.add(rimB, rimB.target);
  const sky = new THREE.HemisphereLight("#cfe8ff", "#6e9a3c", 1.05); scene.add(sky);
  // ground: rolling lawn with vertex colour from vivid near green to a sunny far green
  const gg = new THREE.PlaneGeometry(200, 200, 160, 160); gg.rotateX(-Math.PI / 2);
  { const p = gg.getAttribute("position"), col = new Float32Array(p.count * 3), a = new THREE.Color(C.grass), b = new THREE.Color(C.grassFar), d = new THREE.Color(C.grassDeep), t = new THREE.Color(), r = rand(3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundY(x, z)); const far = Math.min(1, Math.hypot(x, z) / 60); t.copy(a).lerp(b, far * 0.8).lerp(d, 0.25 * (0.5 + 0.5 * Math.sin(x * 0.4 + z * 0.3)) + r() * 0.05); col.set([t.r, t.g, t.b], i * 3); }
    gg.setAttribute("color", new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals(); }
  const ground = mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);
  // grass tufts and flowers, instanced and seeded; denser near the middle where the camera looks
  const r = rand(17), blade = new THREE.ConeGeometry(0.026, 0.22, 4, 1); blade.translate(0, 0.11, 0);
  const N = 5200, grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ roughness: 0.8 }), N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const rad = 0.8 + Math.pow(r(), 1.6) * 26, a = r() * Math.PI * 2, x = Math.cos(a) * rad, z = Math.sin(a) * rad - 2;
    e.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); q.setFromEuler(e); const s = 0.6 + r() * 0.9;
    m.compose(new THREE.Vector3(x, groundY(x, z) - 0.02, z), q, new THREE.Vector3(s, s * (0.8 + r() * 0.7), s)); grass.setMatrixAt(i, m);
    grass.setColorAt(i, c.set(C.grassDeep).lerp(new THREE.Color("#a6e05a"), r() * 0.8));
  }
  grass.receiveShadow = true; scene.add(grass);
  const petal = new THREE.IcosahedronGeometry(0.06, 1), NF = 900, flowers = new THREE.InstancedMesh(petal, new THREE.MeshPhysicalMaterial({ roughness: 0.5, sheen: 0.5 }), NF);
  const fc = ["#ff7eb6", "#ffd84d", "#ffffff", "#b58cff", "#ff9a5a", "#6fd3ff"];
  for (let i = 0; i < NF; i++) {
    const rad = 1.6 + Math.pow(r(), 1.3) * 22, a = r() * Math.PI * 2, x = Math.cos(a) * rad, z = Math.sin(a) * rad - 2, s = 0.7 + r() * 0.8;
    m.compose(new THREE.Vector3(x, groundY(x, z) + 0.22 * s, z), q.identity(), new THREE.Vector3(s, s * 0.7, s)); flowers.setMatrixAt(i, m); flowers.setColorAt(i, c.set(fc[Math.floor(r() * fc.length)]));
  }
  scene.add(flowers);
  // trees and hills on the horizon ring, clouds above
  const ring = new THREE.Group(); scene.add(ring);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + r() * 0.2, d = 18 + r() * 16, t = tree(r, 0.9 + r() * 0.9, r()); const x = Math.cos(a) * d, z = Math.sin(a) * d - 4; t.position.set(x, groundY(x, z), z); t.rotation.y = r() * 6; ring.add(t); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, d = 62 + r() * 10, hill = mesh(sphere(14 + r() * 10, 48, 24), satinSkin(new THREE.Color("#5fb84a").lerp(new THREE.Color("#9fd36b"), r()), 0.9)); hill.scale.y = 0.42; hill.position.set(Math.cos(a) * d, -3, Math.sin(a) * d); ring.add(hill); }
  const cloudMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: new THREE.Color("#fff6ea"), emissiveIntensity: 0.35, fog: false });
  for (let i = 0; i < 9; i++) { const cl = new THREE.Group(), a = (i / 9) * Math.PI * 2 + 0.3, d = 70; for (let k = 0; k < 6; k++) { const b = mesh(sphere(2.4 + r() * 2.4, 24, 16), cloudMat); b.position.set((k - 2.5) * 2.6, r() * 1.6, r() * 1.5); b.scale.y = 0.7; cl.add(b); } cl.position.set(Math.cos(a) * d, 20 + r() * 10, Math.sin(a) * d); cl.lookAt(0, cl.position.y, 0); scene.add(cl); }
  const mike = buildMike(), jon = buildTortoise();
  scene.add(mike.rig.root, jon.root);
  const props = buildProps(env, r);
  scene.add(props.all);
  return { scene, key, rimA, rimB, sky, mike, jon, props, grass, flowers, ground };
};

// ---------------------------------------------------------------- PROPS
export type Props = { all: THREE.Group; question: THREE.Group; trophy: THREE.Group; sparkles: THREE.Group; house: THREE.Group; palms: THREE.Group;
  map: THREE.Group; coin: THREE.Group; calendar: THREE.Group; seal: THREE.Group; confetti: THREE.InstancedMesh; notes: THREE.Group; shadeTree: THREE.Group };

const canvasTexture = (env: Env, w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const layer = env.canvas(w, h), g = layer.ctx as unknown as CanvasRenderingContext2D; paint(g, w, h);
  const t = new THREE.CanvasTexture(layer.canvas as unknown as HTMLCanvasElement); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
};
/** a cartoon tortoise in profile, as a relief height map (white = raised) for the coin */
const tortoiseRelief = (g: CanvasRenderingContext2D, w: number, h: number, ink: string, bg: string) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, R = w * 0.47;
  g.strokeStyle = ink; g.lineWidth = w * 0.025; g.beginPath(); g.arc(cx, cy, R * 0.9, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; g.fillStyle = ink; g.beginPath(); g.arc(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96, w * 0.006, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = ink;
  // shell dome
  g.beginPath(); g.ellipse(cx - w * 0.03, cy + h * 0.02, w * 0.25, h * 0.19, 0, Math.PI, 0); g.closePath(); g.fill();
  // legs
  for (const lx of [-0.18, -0.05, 0.08, 0.17]) { g.beginPath(); g.roundRect(cx + lx * w - w * 0.03, cy + h * 0.0, w * 0.06, h * 0.11, w * 0.02); g.fill(); }
  // neck and head
  g.beginPath(); g.moveTo(cx + w * 0.19, cy - h * 0.02); g.quadraticCurveTo(cx + w * 0.27, cy - h * 0.06, cx + w * 0.3, cy - h * 0.12); g.lineTo(cx + w * 0.34, cy - h * 0.1); g.quadraticCurveTo(cx + w * 0.3, cy, cx + w * 0.2, cy + h * 0.04); g.fill();
  g.beginPath(); g.ellipse(cx + w * 0.33, cy - h * 0.13, w * 0.06, h * 0.045, -0.3, 0, Math.PI * 2); g.fill();
  // scute lines cut back into the shell
  g.strokeStyle = bg; g.lineWidth = w * 0.008;
  for (const [x0, x1] of [[-0.15, -0.1], [-0.03, -0.03], [0.08, 0.04]]) { g.beginPath(); g.moveTo(cx + x0 * w, cy - h * 0.15); g.lineTo(cx + x1 * w, cy + h * 0.02); g.stroke(); }
  g.beginPath(); g.ellipse(cx - w * 0.03, cy - h * 0.02, w * 0.2, h * 0.1, 0, Math.PI * 1.05, -0.05); g.stroke();
  // ground line and a big 5
  g.fillStyle = ink; g.fillRect(cx - w * 0.3, cy + h * 0.13, w * 0.6, h * 0.012);
  g.font = `800 ${Math.round(w * 0.2)}px Poppins, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("5", cx, cy + h * 0.28);
};

const buildProps = (env: Env, r: () => number): Props => {
  const all = new THREE.Group(), gold = metal(C.gold, 0.2);
  // golden question mark: a fat glossy tube hook and a ball
  const question = new THREE.Group(); all.add(question);
  const hook = new THREE.CatmullRomCurve3([[-0.42, 0.55], [-0.38, 0.88], [0, 1.08], [0.4, 0.9], [0.42, 0.58], [0.15, 0.32], [0, 0.12], [0, -0.12]].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal");
  question.add(mesh(new THREE.TubeGeometry(hook, 120, 0.13, 32, false), gold));
  for (const end of [hook.getPoint(0), hook.getPoint(1)]) { const cap = mesh(sphere(0.13, 32, 16), gold); cap.position.copy(end); question.add(cap); }
  const dot = mesh(sphere(0.16, 40, 24), gold); dot.position.y = -0.5; question.add(dot);
  // trophy: a lathed cup, two handles, a stem and a two-tier base
  const trophy = new THREE.Group(); all.add(trophy);
  const prof = [[0, 0], [0.42, 0], [0.42, 0.12], [0.3, 0.14], [0.3, 0.28], [0.1, 0.32], [0.07, 0.6], [0.14, 0.7], [0.36, 0.82], [0.46, 1.05], [0.5, 1.4], [0.46, 1.42], [0.4, 1.12], [0.3, 0.92], [0, 0.88]].map(([x, y]) => new THREE.Vector2(x, y));
  trophy.add(mesh(new THREE.LatheGeometry(prof, 72), gold));
  for (const s of [-1, 1]) { const hd = mesh(new THREE.TorusGeometry(0.2, 0.045, 16, 48, Math.PI * 1.1), gold); hd.position.set(0.48 * s, 1.08, 0); hd.rotation.z = s < 0 ? Math.PI * 0.45 : -Math.PI * 0.45 + Math.PI; trophy.add(hd); }
  const plate = mesh(new RoundedBoxGeometry(0.4, 0.09, 0.02, 2, 0.01), metal("#8c5a2b", 0.35)); plate.position.set(0, 0.2, 0.31); trophy.add(plate);
  // sparkles: four-point stars, additive, used around the trophy and the coin and in the finale
  const sparkles = new THREE.Group(); all.add(sparkles);
  const sp = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, rr = i % 2 ? 0.05 : 0.22; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) sp.lineTo(x, y); else sp.moveTo(x, y); }
  const spGeo = new THREE.ShapeGeometry(sp);
  for (let i = 0; i < 18; i++) { const s = mesh(spGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 3 ? "#fff3b0" : "#ffffff").multiplyScalar(1.6), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); s.userData.seed = r(); sparkles.add(s); }
  // Plantation House: a long white Georgian house, two storeys, hipped grey-blue roof, sash windows,
  // a central door under a small portico, chimneys; lawns and hedges in front
  const house = new THREE.Group(); house.position.set(0, 0, -16); all.add(house);
  const wall = satinSkin(C.white, 0.75), trim = satinSkin("#ffffff", 0.6), glassM = new THREE.MeshPhysicalMaterial({ color: C.window, roughness: 0.08, metalness: 0, clearcoat: 1 }), roofM = satinSkin(C.roof, 0.7);
  const body = mesh(new RoundedBoxGeometry(14, 5.2, 4.2, 3, 0.08), wall); body.position.y = 2.6; house.add(body);
  const roof = mesh(new THREE.CylinderGeometry(0.01, 1, 1, 4, 1), roofM); roof.scale.set(7.4 * 1.41, 1.9, 2.4 * 1.41); roof.rotation.y = Math.PI / 4; roof.position.y = 5.2 + 0.95; house.add(roof);
  for (const x of [-4.5, 4.5]) { const ch = mesh(new RoundedBoxGeometry(0.6, 1.4, 0.6, 2, 0.05), satinSkin("#e9e2d2", 0.8)); ch.position.set(x, 6.4, -0.4); house.add(ch); }
  const corn = mesh(new RoundedBoxGeometry(14.3, 0.22, 4.5, 2, 0.05), trim); corn.position.y = 5.25; house.add(corn);
  const band = mesh(new RoundedBoxGeometry(14.1, 0.14, 4.3, 2, 0.04), trim); band.position.y = 2.6; house.add(band);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) {
    if (row === 0 && i === 4) continue;
    const x = (i - 4) * 1.45, y = row === 0 ? 1.35 : 3.9, win = new THREE.Group(); win.position.set(x, y, 2.11); house.add(win);
    const frame = mesh(new RoundedBoxGeometry(0.82, 1.4, 0.1, 2, 0.03), trim); win.add(frame);
    const pane = mesh(new THREE.PlaneGeometry(0.66, 1.24), glassM); pane.position.z = 0.055; win.add(pane);
    const bar = mesh(new THREE.BoxGeometry(0.66, 0.04, 0.03), trim); bar.position.z = 0.07; win.add(bar);
    const barV = mesh(new THREE.BoxGeometry(0.035, 1.24, 0.03), trim); barV.position.z = 0.07; win.add(barV);
    for (const s of [-1, 1]) { const sh = mesh(new RoundedBoxGeometry(0.3, 1.36, 0.06, 2, 0.02), satinSkin("#3f7f5c", 0.6)); sh.position.set(0.58 * s, 0, 0.03); win.add(sh); }
  }
  const door = mesh(new RoundedBoxGeometry(1.0, 2.0, 0.12, 2, 0.04), satinSkin("#2d5a45", 0.5)); door.position.set(0, 1.0, 2.13); house.add(door);
  const port = mesh(new RoundedBoxGeometry(2.6, 0.25, 1.4, 2, 0.05), trim); port.position.set(0, 2.45, 2.75); house.add(port);
  const ped = mesh(new THREE.CylinderGeometry(0.01, 1, 1, 3, 1), trim); ped.scale.set(1.55, 0.55, 0.4); ped.rotation.set(Math.PI / 2, 0, 0); ped.rotation.order = "XYZ"; ped.position.set(0, 2.85, 3.35); ped.rotation.set(-Math.PI / 2, 0, Math.PI); house.add(ped);
  for (const s of [-1, 1]) { const col = mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.35, 20), trim); col.position.set(1.05 * s, 1.18, 3.35); house.add(col); }
  const steps = mesh(new RoundedBoxGeometry(3.2, 0.3, 1.6, 2, 0.05), satinSkin("#d8d0c0", 0.85)); steps.position.set(0, 0.15, 2.9); house.add(steps);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const hg = hedge(3.2, 0.9, 0.9); hg.position.set(s * (2.6 + i * 3.4), 0.45, 4.4); house.add(hg); }
  const path = mesh(new THREE.PlaneGeometry(2.4, 14), satinSkin("#e8d9b5", 0.95)); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.02, 10.5); house.add(path);
  const palms = new THREE.Group(); all.add(palms);
  for (const [x, z, s] of [[-9.5, -10, 1.5], [9.8, -11, 1.6], [-6.5, -4, 1.2], [7, -5, 1.25], [-12, -13, 1.4], [12.5, -14, 1.5]] as const) { const p = palm(r, s); p.position.set(x, groundY(x, z), z); p.rotation.y = r() * 6; palms.add(p); }
  // parchment map: a sheet with an island drawn on it, rolled at both ends
  const mapTex = canvasTexture(env, 512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#f3e2b8"); gr.addColorStop(1, "#e6cc93"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const rr = rand(23); g.fillStyle = "rgba(150,110,60,0.10)"; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(rr() * w, rr() * h, 4 + rr() * 22, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#8fd0e8"; g.fillRect(28, 28, w - 56, h - 56);
    g.fillStyle = "#7cc16a"; g.strokeStyle = "#5a7d3a"; g.lineWidth = 5; g.beginPath();
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, rad = 1 + 0.18 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 7); const x = w / 2 + Math.cos(a) * 140 * rad, y = h / 2 + Math.sin(a) * 100 * rad; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#a88a55"; for (const [x, y] of [[230, 170], [270, 150], [300, 190]]) { g.beginPath(); g.moveTo(x, y - 26); g.lineTo(x + 22, y + 12); g.lineTo(x - 22, y + 12); g.closePath(); g.fill(); }
    g.setLineDash([10, 10]); g.strokeStyle = "#b5462f"; g.lineWidth = 5; g.beginPath(); g.moveTo(150, 260); g.quadraticCurveTo(220, 230, 300, 250); g.stroke(); g.setLineDash([]);
    g.strokeStyle = "#c0392b"; g.lineWidth = 8; g.beginPath(); g.moveTo(296, 236); g.lineTo(320, 260); g.moveTo(320, 236); g.lineTo(296, 260); g.stroke();
    g.strokeStyle = "#7a5a2a"; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
  });
  const map = new THREE.Group(); all.add(map);
  const sheet = mesh(new THREE.PlaneGeometry(0.62, 0.46, 24, 1), new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.9, side: THREE.DoubleSide }));
  { const p = sheet.geometry.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setZ(i, 0.02 * Math.sin((p.getX(i) / 0.62) * Math.PI * 2)); sheet.geometry.computeVertexNormals(); }
  map.add(sheet);
  for (const s of [-1, 1]) { const roll = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.48, 24), satinSkin("#e2c68a", 0.85)); roll.position.set(0.33 * s, 0, 0); map.add(roll); }
  // the five-pence coin, with Jonathan in relief on one face and reeding round the edge
  const coin = new THREE.Group(); all.add(coin);
  const relief = canvasTexture(env, 1024, 1024, (g, w, h) => tortoiseRelief(g, w, h, "#ffffff", "#5a5a5a"));
  relief.colorSpace = THREE.NoColorSpace;
  const faceMat = new THREE.MeshPhysicalMaterial({ color: C.silver, metalness: 1, roughness: 0.28, bumpMap: relief, bumpScale: 6, clearcoat: 0.5, clearcoatRoughness: 0.15 });
  const reed = canvasTexture(env, 512, 16, (g, w, h) => { for (let x = 0; x < w; x += 4) { g.fillStyle = x % 8 ? "#ffffff" : "#404040"; g.fillRect(x, 0, 4, h); } }); reed.colorSpace = THREE.NoColorSpace; reed.wrapS = THREE.RepeatWrapping; reed.repeat.set(3, 1);
  const edgeMat = new THREE.MeshPhysicalMaterial({ color: "#c9ced6", metalness: 1, roughness: 0.3, bumpMap: reed, bumpScale: 3 });
  const coinGeo = new THREE.CylinderGeometry(1, 1, 0.12, 128, 1);
  const coinM = mesh(coinGeo, [edgeMat, faceMat, faceMat]); coinM.rotation.x = Math.PI / 2; coin.add(coinM);
  const rimT = mesh(new THREE.TorusGeometry(0.985, 0.035, 12, 128), metal(C.silver, 0.25)); rimT.position.z = 0.055; coin.add(rimT);
  const rimB = rimT.clone(); rimB.position.z = -0.055; coin.add(rimB);
  // desk calendar: a tent stand, a page with autumn leaves and a day grid, binder rings, a golden wax seal
  const calendar = new THREE.Group(); all.add(calendar);
  const page = canvasTexture(env, 512, 640, (g, w, h) => {
    g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#e85d3a"; g.fillRect(0, 0, w, 70);
    const rr = rand(31), leafCols = ["#e8742a", "#d9452b", "#f2b233", "#b8572a", "#f08a3a"];
    for (let i = 0; i < 9; i++) { const x = 60 + rr() * (w - 120), y = 110 + rr() * 170, s = 26 + rr() * 22, a = rr() * 6.28; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = leafCols[i % leafCols.length]; g.beginPath();
      for (let k = 0; k <= 10; k++) { const t = (k / 10) * Math.PI * 2, rad = s * (0.6 + 0.4 * Math.abs(Math.cos(t * 2.5))); const px = Math.cos(t) * rad, py = Math.sin(t) * rad; if (k) g.lineTo(px, py); else g.moveTo(px, py); }
      g.closePath(); g.fill(); g.strokeStyle = "rgba(90,40,20,0.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, s * 0.9); g.lineTo(0, -s * 0.6); g.stroke(); g.restore(); }
    g.strokeStyle = "#e3d6c0"; g.lineWidth = 2;
    for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) { const x = 36 + col * 63, y = 330 + row * 58; g.strokeRect(x, y, 56, 50); g.fillStyle = "#c8b9a2"; g.beginPath(); g.arc(x + 12, y + 12, 4, 0, Math.PI * 2); g.fill(); }
  });
  const stand = mesh(new RoundedBoxGeometry(0.9, 0.06, 0.5, 2, 0.02), satinSkin("#8a5a3a", 0.6)); stand.position.y = -0.58; calendar.add(stand);
  const back = mesh(new RoundedBoxGeometry(0.86, 1.08, 0.03, 2, 0.01), satinSkin("#5c3b26", 0.6)); back.position.z = -0.03; calendar.add(back);
  const pg = mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshStandardMaterial({ map: page, roughness: 0.85 })); pg.position.z = -0.01; calendar.add(pg);
  for (let i = 0; i < 6; i++) { const ringM = mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 24), metal("#c0c6cf", 0.3)); ringM.position.set(-0.3 + i * 0.12, 0.52, 0); ringM.rotation.y = Math.PI / 2; calendar.add(ringM); }
  const seal = new THREE.Group(); seal.position.set(0.12, -0.18, 0.02); calendar.add(seal);
  const sealShape = new THREE.Shape(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, rad = 0.11 * (1 + 0.08 * Math.sin(a * 7) + 0.05 * Math.sin(a * 3)); const x = Math.cos(a) * rad, y = Math.sin(a) * rad; if (i) sealShape.lineTo(x, y); else sealShape.moveTo(x, y); }
  const sealM = mesh(new THREE.ExtrudeGeometry(sealShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 4, curveSegments: 6 }), metal("#ffb52e", 0.25)); seal.add(sealM);
  const sealStar = mesh(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr2 = i % 2 ? 0.025 : 0.06; const x = Math.cos(a) * rr2, y = Math.sin(a) * rr2; if (i) s.lineTo(x, y); else s.moveTo(x, y); } return s; })(), { depth: 0.012, bevelEnabled: false }), metal("#fff0b0", 0.2)); sealStar.position.z = 0.03; seal.add(sealStar);
  const sealGlow = mesh(sphere(0.22, 16, 12), halo("#ffc94d", 0.35)); sealGlow.scale.z = 0.2; seal.add(sealGlow);
  // confetti: small two-sided cards, instanced, every one placed from the frame by its own seed
  const NC = 420, confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.11), new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide }), NC);
  const cc = ["#ff4f8b", "#ffd23f", "#3fa9ff", "#62e08a", "#b58cff", "#ff8a3d", "#ffffff"], col = new THREE.Color();
  for (let i = 0; i < NC; i++) confetti.setColorAt(i, col.set(cc[i % cc.length]));
  confetti.userData.seeds = Array.from({ length: NC }, () => [r(), r(), r(), r(), r()]); confetti.frustumCulled = false; all.add(confetti);
  // music notes: a head, a stem and a flag, in soft glowing colours
  const notes = new THREE.Group(); all.add(notes);
  const ncol = ["#ff7eb6", "#62f4ff", "#ffd84d", "#b58cff", "#7dff9a"];
  for (let i = 0; i < 7; i++) { const n = new THREE.Group(), m2 = glossy(ncol[i % ncol.length], 0.25); m2.emissive = new THREE.Color(ncol[i % ncol.length]); m2.emissiveIntensity = 0.35;
    const hd = mesh(sphere(0.075, 24, 16), m2); hd.scale.set(1.25, 0.9, 0.8); hd.rotation.z = 0.4; n.add(hd);
    const stem = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), m2); stem.position.set(0.07, 0.16, 0); n.add(stem);
    const fl = mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.07, 0.32, 0), new THREE.Vector3(0.17, 0.26, 0), new THREE.Vector3(0.15, 0.12, 0)), 16, 0.014, 8), m2); n.add(fl);
    n.userData.seed = r(); notes.add(n); }
  // a big shade tree for scene 7
  const shadeTree = tree(rand(41), 2.4, 0.35); shadeTree.position.set(-2.2, 0, -3.2); all.add(shadeTree);
  all.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  confetti.castShadow = false; sparkles.traverse((o) => { o.castShadow = false; });
  return { all, question, trophy, sparkles, house, palms, map, coin, calendar, seal, confetti, notes, shadeTree };
};

/** show only the named props (everything else in Props is hidden) */
export const showOnly = (p: Props, names: (keyof Omit<Props, "all">)[]) => {
  for (const k of Object.keys(p) as (keyof Props)[]) if (k !== "all") (p[k] as THREE.Object3D).visible = names.includes(k as keyof Omit<Props, "all">);
};
