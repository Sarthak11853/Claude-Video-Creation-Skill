// A CLOUD CAN WEIGH 500,000 KILOGRAMS! A ~65 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike lies back in a sunny meadow, looks up at a fluffy cumulus and imagines it weighs as
//                   much as a parade of a hundred elephants.
//   Transformation: inside, the cloud is countless tiny droplets, about half a gram of water in each cubic
//                   metre; a cloud a kilometre each way holds a billion cubic metres, about 500 tonnes of water,
//                   yet the droplets fall so slowly that rising air keeps them up until they merge and rain.
//   Payoff:         after the rain Mike stands in the sunny meadow and looks up at a fluffy cloud (and one
//                   shaped like an elephant) knowing all that water is floating above him.
// The token: the elephants, first as an imagined parade, then on the scale, finally as a cloud.
// The sum: 1 km^3 = 1,000,000,000 m^3, x 0.5 g/m^3 = 500,000,000 g = 500,000 kg = 500 t (liquid water only;
// typical fair-weather cumulus hold roughly 0.2 to 1 g/m^3), ~ 100 elephants at ~5 t each (illustrative).
//
// Clock: the narration (ElevenLabs, voice Jessica; films/cloud/narration.json, baked in cloudVoice.ts) is
// measured first; every cut sits on the 105.9 bpm grid (a beat = 17 frames) between two lines.
// Nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./cloudVoice";
import { cloudScore } from "./cloudScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, gripFrame, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { amble, buildWorld, groundY, helixAt, HELICES, showOnly, still, type World } from "./cloudWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1938;                                                                  // 114 beats: the voice (1889) and a button
const CUTS = [0, 153, 323, 510, 697, 952, 1122, 1309, 1479, 1666, N];          // each between two lines, on the grid
const TITLES = ["100 ELEPHANTS?!", "500,000 KG", "WHAT IS INSIDE?", "0.5 GRAMS", "1 BILLION CUBIC METRES", "500 TONNES", "WHY DOES IT FLOAT?", "RISING AIR", "THEN COMES RAIN", "LOOK UP!"];
const TITLE_ACCENT = ["#ffd23f", "#ffd23f", "#62f4ff", "#62f4ff", "#8ff3ff", "#ffd23f", "#9fe6ff", "#ffb347", "#9fd8ff", "#ffd23f"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string; gx?: number; gy?: number };
const backdrop = (ctx: Ctx, env: Env, o: Bg) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top); g.addColorStop(0.5, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  if (o.glow) { const x = env.W * (o.gx ?? 0.55), y = env.H * (o.gy ?? -0.05), rg = ctx.createRadialGradient(x, y, 0, x, y, env.H * 0.6); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H); }
  ctx.restore();
};
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.8;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) { let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j; lines = [text.slice(0, best), text.slice(best + 1)]; }
  let px = 100; ctx.font = FONT(px, 800);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { px = Math.floor((px * maxW) / widest); ctx.font = FONT(px, 800); }
  const lh = px * 1.08, cx = env.W * 0.47, cy = env.H * 0.17 - ((lines.length - 1) * lh) / 2;
  ctx.translate(cx, cy); ctx.rotate(-0.03 + wob); ctx.scale(k, k);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  lines.forEach((l, j) => {
    const y = j * lh;
    ctx.fillStyle = "rgba(5,6,30,0.55)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#1c2a5a"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(22,30,70,0.74)", font: (px: number) => FONT(px, 700), home: [0.47, 0.72] as [number, number] };

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), PS = new THREE.Vector3();
const setInst = (im: THREE.InstancedMesh, i: number, p: THREE.Vector3, s: number, sy = s) => { M4.compose(p, Q.identity(), SC.set(s, sy, s)); im.setMatrixAt(i, M4); };

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.scale.setScalar(o.scale ?? 1); w.mike.rig.root.updateMatrixWorld(true);
  const m = w.mike, bob = o.float ? Math.sin(f / 19) * 0.045 : 0, breathe = Math.sin(f / 22) * 0.012;
  const p: Pose = { at: [o.at[0], o.at[1] + bob, o.at[2]], yaw: o.yaw ?? 0, lift: (o.lift ?? 0) + breathe, tilt: (o.tilt ?? 0) + (o.float ? Math.sin(f / 27) * 0.04 : 0), lean: o.lean ?? 0, squash: o.squash ?? 0,
    arms: o.arms ?? {}, flags: { blink: o.joy ? 0 : blinkAt(f, 1), joy: !!o.joy, antenna: Math.sin(f / 7) * 0.12 + (o.lift ?? 0) * 1.2, hat: false, glow: 0.5 + 0.5 * Math.sin(f / 5) } };
  if (o.look) p.look = { target: o.look, amount: 0.8 };
  pose(m.rig, p);
  const s = 1 + 0.4 * (o.surprise ?? 0); m.eyeL.scale.multiplyScalar(s); m.eyeR.scale.multiplyScalar(s);
  m.shadow.visible = !o.float; m.shadow.position.y = 0.006 - (o.lift ?? 0) - breathe;
};
const lightAt = (w: World, focus: THREE.Vector3, o: { key?: number; rimA?: number; rimB?: number; fill?: number; from?: THREE.Vector3; keyColor?: string; fillSky?: string; fillGround?: string; rimAColor?: string; rimBColor?: string; shadow?: number } = {}) => {
  w.key.position.copy(o.from ?? focus.clone().add(v3(5, 8, 6))); w.key.target.position.copy(focus); w.key.intensity = 2.6 * (o.key ?? 1); w.key.color.set(o.keyColor ?? "#fff3d6");
  const sc = w.key.shadow.camera as THREE.OrthographicCamera, sz = o.shadow ?? 7; sc.left = -sz; sc.right = sz; sc.top = sz; sc.bottom = -sz; sc.updateProjectionMatrix();
  w.rimA.position.copy(focus).add(v3(-6, 3, -6)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.0 * (o.rimA ?? 1); w.rimA.color.set(o.rimAColor ?? "#c79bff");
  w.rimB.position.copy(focus).add(v3(6, 2, -6)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.3 * (o.rimB ?? 1); w.rimB.color.set(o.rimBColor ?? "#7fe7ff");
  w.fill.intensity = 1.0 * (o.fill ?? 1); w.fill.color.set(o.fillSky ?? "#cfe8ff"); w.fill.groundColor.set(o.fillGround ?? "#6e9a3c");
};
const fog = (w: World, color: string, near: number, far: number) => { w.fog.color.set(color); w.fog.near = near; w.fog.far = far; };
const sparkle = (w: World, f: number, center: THREE.Vector3, radius: number, count: number, seed = 1, size = 1) => {
  const r = rand(seed); w.props.sparkles.visible = true;
  w.props.sparkles.children.forEach((s, i) => {
    if (i >= count) { s.visible = false; return; }
    const a = r() * TAU, b = (r() - 0.5) * 2, ph = r() * 40, per = 26 + r() * 20, t = ((f + ph) % per) / per, rad = radius * (0.7 + 0.5 * r());
    s.visible = true; s.userData.spin = t * 1.5;
    s.position.set(center.x + Math.cos(a) * rad, center.y + b * radius * 0.8, center.z + Math.sin(a) * rad * 0.6);
    s.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * t) * (0.6 + r() * 0.8) * size));
  });
};
const SKY: Bg = { top: "#3f97ea", mid: "#8fcaf8", low: "#e4f4ff", glow: "rgba(255,246,200,0.65)", gx: 0.82, gy: 0.06 };
const HAZE: Bg = { top: "#b4cbec", mid: "#e2ecf9", low: "#f6faff", glow: "rgba(255,255,255,0.55)", gx: 0.5, gy: 0.3 };
const MEADOW_LIGHT = { from: v3(9, 14, 10), keyColor: "#fff0d0", key: 1.05, rimA: 0.7, rimB: 0.9, fill: 1.1 };
/** the inside of a cloud: soft white haze, drifting mist, the droplets placed by the shot */
const haze = (w: World, f: number, center: THREE.Vector3) => {
  fog(w, "#eaf2ff", 3, 24);
  w.props.mist.position.copy(center).add(v3(0, Math.sin(f / 60) * 0.3, 0)); w.props.mist.rotation.y = f * 0.0015;
};
/** the droplets in a box around `c`, drifting slowly down (`fall` units a frame), wrapping */
const dropField = (im: THREE.InstancedMesh, f: number, n: number, c: THREE.Vector3, size: V3, r0: number, r1: number, fall: number, seed: number) => {
  const r = rand(seed); im.count = n;
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * size[0], y0 = (r() - 0.5) * size[1], z = (r() - 0.5) * size[2], s = r0 + (r1 - r0) * r(), ph = r() * TAU;
    const y = ((((y0 - f * fall + size[1] / 2) % size[1]) + size[1]) % size[1]) - size[1] / 2;
    setInst(im, i, PS.set(c.x + x + 0.05 * Math.sin(f / 40 + ph), c.y + y, c.z + z), s);
  }
  im.instanceMatrix.needsUpdate = true;
};

// ---------------------------------------------------------------- the frame
type ShotFn = (w: World, f: number, local: number, len: number) => { cam: CamState; exposure?: number; bg: Bg; vig?: number; flash?: number };
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "cloudWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "cloudCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  // every shot starts from the same world: nothing carries over from whichever frame was drawn before
  showOnly(w, ["mike"]);
  const P = w.props;
  w.scene.add(w.miniCloud); P.all.add(P.tank.root);
  for (const o of [w.bigCloud, w.eleCloud, w.miniCloud, P.tank.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); }
  (w.bigCloud.material as THREE.MeshStandardMaterial).color.set("#ffffff"); (w.bigCloud.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.16;
  for (const s of P.sparkles.children) s.visible = false;
  P.drops.count = 0; P.glowDrops.count = 0; P.rain.count = 0;
  P.balance.set(0); P.tank.set(0); P.grid.set(1); P.box.inset.visible = true; P.box.leader.visible = true;
  P.ribbonMat.uniforms.uK.value = 1; P.ribbonMat.uniforms.uT.value = f;
  P.box.root.scale.set(1, 1, 1);
  P.parade.forEach((e) => { e.root.scale.setScalar(1); e.root.rotation.set(0, 0, 0); amble(e, 0, 0); });
  P.herd.forEach((e, k) => still(e, f, k));
  w.sun.position.set(60, 90, -160);
  w.meadow.puddles.forEach((p, k) => { const s = [0.8, 0.6, 0.9, 0.55][k]; p.position.set([1.4, -1.7, 0.5, -0.4][k], 0.012, [1.5, 0.4, -1.9, 2.4][k]); p.scale.set(s * 1.3, s, 1); });
  const out = fn(w, f, local, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, env.H * 0.06, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of P.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  if (P.box.root.visible) { const pq = P.box.root.getWorldQuaternion(new THREE.Quaternion()).invert(); P.box.inset.quaternion.copy(pq.multiply(cam.quaternion)); }
  backdrop(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  if (out.flash) { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = `rgba(250,252,255,${Math.min(1, out.flash)})`; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); }
  vignette(ctx, env, out.vig ?? 0.22, "#14204a");
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · 100 ELEPHANTS?! Mike in a sunny meadow looks up; a giant cumulus floats over a parade of elephants he
// imagines marching across the far meadow. The camera tilts from Mike up to the sky.
const s1: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "meadow", "sun", "bigCloud", "skyClouds", "parade", "sparkles"]);
  fog(w, "#d6ecff", 40, 320);
  w.bigCloud.position.set(3, 13, -34); w.bigCloud.scale.set(19, 17, 15); w.bigCloud.rotation.y = 0.3 + f * 0.0008;
  w.props.parade.forEach((e, k) => {
    const pop = E.outBack(seg(l, 70 + k * 7, 84 + k * 7)), x = -11 + k * 5.2 + l * 0.035, z = -17 - (k % 2) * 1.5;
    e.root.visible = pop > 0.01; e.root.scale.setScalar(Math.max(0.001, 1.35 * pop)); e.root.position.set(x, groundY(x, z), z); e.root.rotation.y = Math.PI / 2; amble(e, l / 7 + k * 1.3);
  });
  if (l > 70) sparkle(w, f, v3(-1, 2.5, -17), 9, 26, 5, 1.6 * tween(l, 70, 100));
  const up = tween(l, 18, 110, E.inOutSine);
  poseMike(w, f, { at: [0, 0, 1.2], yaw: 0.15, look: v3(1, 1 + 14 * up, -20), surprise: 0.6 * tween(l, 90, 104, E.outBack), lean: -0.05 * up,
    arms: { right: { offset: [0.06, 0.42, 0.05], weight: tween(l, 40, 56, E.outBack) * (1 - tween(l, 128, 146)) } } });
  lightAt(w, v3(0, 0.6, 1), MEADOW_LIGHT);
  return { cam: look([0.3, 0.85 + 1.15 * up, 4.6 + 0.9 * up], [0.1 + 0.4 * up, 0.7 + 6.5 * up, 1.0 - 21 * up], 54), bg: SKY, vig: 0.16, exposure: 1.02 };
};

// 2 · 500,000 KG. A giant brass balance in the meadow: the mini elephants on one pan, and a cloud that
// floats down onto the other; the beam swings and settles level. Mike gasps. Slow orbit.
const s2: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "meadow", "sun", "skyClouds", "balance", "herd", "miniCloud", "sparkles"]);
  fog(w, "#d6ecff", 40, 320);
  const B = w.props.balance, land = tween(l, 12, 58, E.inOutSine), after = l - 58;
  const tilt = l < 58 ? -0.3 + 0.04 * land : -0.26 * Math.exp(-after / 20) * Math.cos(after / 7.5);
  B.root.position.set(0, 0, -1.2); B.set(tilt);
  B.loads[0].add(w.miniCloud); w.miniCloud.position.set(0, 2.6 * (1 - land), 0); w.miniCloud.scale.set(0.95, 0.85, 0.85); w.miniCloud.rotation.y = f * 0.004;
  const gasp = tween(l, 76, 92, E.outBack), a = -0.45 + 0.7 * tween(l, 0, len, E.inOutSine), cp = v3(Math.sin(a) * 8.6, 2.5, -1.2 + Math.cos(a) * 8.6);
  const fw = v3(0.1 - cp.x, 0, -1.0 - cp.z).normalize(), rt = v3(-fw.z, 0, fw.x), mp = cp.clone().addScaledVector(fw, 3.5).addScaledVector(rt, 0.72);
  const toB = Math.atan2(-mp.x, -1.2 - mp.z), toC = Math.atan2(cp.x - mp.x, cp.z - mp.z), yaw = toB + (toC - toB) * 0.75 * tween(l, 74, 90) * (1 - 0.6 * tween(l, 135, 160));
  poseMike(w, f, { at: [mp.x, 0, mp.z], yaw, look: l > 76 && l < 140 ? cp.clone() : l < 60 ? v3(-2.6, 2.4 + 2 * (1 - land), -1.2) : v3(0, 3.1, -1.2), surprise: 0.8 * gasp, lift: 0.08 * Math.max(0, Math.sin(seg(l, 76, 96) * Math.PI)), joy: l > 140,
    arms: { left: { offset: [-0.1, 0.36, 0.1], weight: gasp * (1 - tween(l, 130, 150)) }, right: { offset: [0.1, 0.36, 0.1], weight: gasp * (1 - tween(l, 130, 150)) } } });
  if (l > 70) sparkle(w, f, v3(0, 3.4, -1.2), 2.6, 18, 7, tween(l, 70, 90));
  lightAt(w, v3(0, 1.5, 1), { ...MEADOW_LIGHT, shadow: 10 });
  return { cam: look([cp.x, cp.y, cp.z], [0.1, 2.15, -1.0], 54), bg: SKY, vig: 0.16, exposure: 1.02 };
};

// 3 · WHAT IS INSIDE? Mike flies his little glass pod into the cloud; a white-out, then a macro view inside:
// round droplets, widely spaced, drifting. Push in.
const s3: ShotFn = (w, f, l, len) => {
  const P = w.props, inside = l >= 78, k = tween(l, 0, 78, E.inOutSine);
  if (!inside) {
    showOnly(w, ["mike", "meadow", "sun", "bigCloud", "skyClouds", "pod"]);
    fog(w, "#d6ecff", 40, 320);
    w.bigCloud.position.set(0, 9, -42); w.bigCloud.scale.set(20, 17, 16);
    const p = v3(0.4 - 0.6 * k, 6 + 5.5 * k, 6 - 36 * k);
    P.pod.position.copy(p); P.pod.rotation.set(-0.12, 0, 0.05 * Math.sin(l / 9));
    poseMike(w, f, { scale: 0.62, at: [p.x, p.y - 0.06, p.z], yaw: Math.PI - 0.55, look: v3(0, 14, -42), joy: l < 40, float: true,
      arms: { right: { offset: [0.12, 0.38, 0.05], weight: tween(l, 10, 22, E.outBack) * (1 - tween(l, 46, 58)) } } });
    lightAt(w, p, MEADOW_LIGHT);
    return { cam: look([p.x + 1.3, p.y + 0.5, p.z + 3.2], [p.x - 0.8, p.y + 0.6 + 1.5 * k, p.z - 4], 56), bg: SKY, vig: 0.16, flash: tween(l, 58, 78, E.inCubic), exposure: 1.02 };
  }
  showOnly(w, ["mike", "pod", "mist", "drops"]);
  const c = v3(0, 0, 0); haze(w, f, v3(0, 0, -6));
  dropField(P.drops, f, 70, v3(0, 0.4, -2.5), [9, 7, 12], 0.07, 0.15, 0.002, 11);
  P.pod.position.set(0, 0.03 * Math.sin(l / 14), 0); P.pod.rotation.set(0, 0.2 * Math.sin(l / 50), 0);
  const ll = l - 78;
  poseMike(w, f, { scale: 0.62, at: [0, P.pod.position.y - 0.06, 0], yaw: 0.25 * Math.sin(ll / 26), look: ll < 50 ? v3(-1.2, 0.8, 1.4) : v3(1.0, 0.4, 1.5), surprise: 0.5 * tween(ll, 6, 20, E.outBack), float: true,
    arms: { left: { offset: [-0.04, 0.3, 0.16], weight: tween(ll, 30, 44, E.outBack) } } });
  lightAt(w, c, { from: v3(3, 8, 6), key: 0.9, fill: 1.4, fillSky: "#ffffff", fillGround: "#c8d8f0", rimA: 0.8, rimB: 1.1, rimAColor: "#ffffff", rimBColor: "#9fe6ff" });
  const t = tween(ll, 0, len - 78, E.inOutSine);
  return { cam: look([0.25, 0.42, 4.6 - 1.9 * t], [0, 0.22, 0], 54), bg: HAZE, vig: 0.12, flash: 1 - tween(l, 78, 96, E.outCubic), exposure: 1.0 };
};

// 4 · 0.5 GRAMS. Mike beside a glass cube a metre on a side, faint mist inside; a round lens shows one
// droplet enlarged. Sideways dolly.
const s4: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "meadow", "sun", "skyClouds", "box", "sparkles"]);
  fog(w, "#d6ecff", 40, 320);
  const B = w.props.box, grow = E.outBack(seg(l, 2, 22)), pop = E.outBack(seg(l, 100, 118));
  B.root.position.set(0.6, 0, 0.1); B.root.scale.setScalar(Math.max(0.001, grow)); B.root.rotation.y = -0.25;
  B.inset.position.set(0.55, 1.55, 0.35); B.inset.scale.setScalar(Math.max(0.001, pop)); B.inset.visible = pop > 0.01;
  B.drop.scale.set(1 + 0.04 * Math.sin(l / 5), 1 - 0.04 * Math.sin(l / 5), 1);
  const a = B.mote.position, b = B.inset.position.clone().add(v3(-0.25, -0.28, 0)), mid = a.clone().lerp(b, 0.5), d = b.clone().sub(a);
  B.leader.visible = pop > 0.3; B.leader.position.copy(mid); B.leader.scale.set(1, d.length() * pop, 1); B.leader.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize());
  B.mote.scale.setScalar(1 + 0.4 * Math.sin(l / 4) * pop);
  (B.mist.material as THREE.PointsMaterial).opacity = 0.55 + 0.15 * Math.sin(l / 13);
  poseMike(w, f, { at: [-0.5, 0, 0.75], yaw: 0.45, look: l < 96 ? v3(0.6, 0.6, 0.1) : v3(1.1, 1.6, 0.4), surprise: 0.4 * pop,
    arms: { right: { offset: [0.16, 0.2, 0.16], weight: tween(l, 30, 46, E.outBack) * (1 - tween(l, 150, 166)) } } });
  if (pop > 0.1) sparkle(w, f, v3(1.0, 1.7, 0.4), 0.5, 10, 9, pop * 0.6);
  lightAt(w, v3(0, 0.5, 0.4), MEADOW_LIGHT);
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.9 + 1.5 * t, 1.45, 4.3], [-0.05 + 0.3 * t, 0.75, 0.2], 58), bg: SKY, vig: 0.16, exposure: 1.02 };
};

// 5 · 1 BILLION CUBIC METRES. Mike hovers in his pod beside a translucent grid a kilometre on each side,
// the cloud inside it; a rapid, smooth pullback over the landscape.
const s5: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "meadow", "sun", "bigCloud", "skyClouds", "grid", "pod", "sparkles"]);
  fog(w, "#d6ecff", 80, 520);
  const S = 30, C = v3(0, 9 + S / 2, -34), G = w.props.grid;
  G.root.position.copy(C); G.root.scale.setScalar(S); G.set(tween(l, 40, 110, E.inOutCubic));
  w.bigCloud.position.set(C.x, 9.2, C.z); w.bigCloud.scale.set(13.5, 25, 13); w.bigCloud.rotation.y = 0.8;
  const p = v3(C.x + S / 2 + 1.6, 10.6, C.z + S / 2 + 1.2);
  w.props.pod.position.copy(p); w.props.pod.rotation.set(0.04 * Math.sin(l / 15), -0.6, 0.05 * Math.sin(l / 11));
  poseMike(w, f, { scale: 0.62, at: [p.x, p.y - 0.06, p.z], yaw: -0.4, look: l < 70 ? v3(C.x, C.y, C.z) : v3(p.x + 3, p.y + 1, p.z + 5), surprise: 0.6 * tween(l, 175, 190, E.outBack), float: true, joy: l > 200,
    arms: { left: { offset: [-0.12, 0.4, 0.05], weight: tween(l, 60, 76, E.outBack) * (1 - tween(l, 150, 168)) } } });
  if (l > 175) sparkle(w, f, C, 18, 24, 13, 6 * tween(l, 175, 195));
  lightAt(w, C, { ...MEADOW_LIGHT, from: C.clone().add(v3(40, 60, 50)), shadow: 30 });
  const t = tween(l, 30, 215, E.inOutCubic), from = p.clone().add(v3(0.9, 0.35, 2.4)), to = v3(58, 34, 62);
  const pos = from.clone().lerp(to, t), tgt = p.clone().add(v3(-0.4, 0.4, 0)).lerp(C.clone().add(v3(0, -2, 0)), tween(l, 55, 190, E.inOutSine));
  return { cam: look([pos.x, pos.y, pos.z], [tgt.x, tgt.y, tgt.z], 56), bg: SKY, vig: 0.14, exposure: 1.02 };
};

// 6 · 500 TONNES. A fantasy lab: glowing droplets stream from a little cloud into a glass tank on the balance;
// as it fills, the beam comes level with the pile of elephants. Mike watches. Crane down.
const s6: ShotFn = (w, f, l, len) => {
  const P = w.props;
  showOnly(w, ["mike", "lab", "balance", "herd", "tank", "miniCloud", "funnel", "glowDrops", "sparkles"]);
  fog(w, "#0f1c48", 18, 60);
  const B = P.balance, fill = tween(l, 4, 96, E.inOutSine), after = l - 96;
  const tilt = l < 96 ? -0.3 * (1 - fill) : 0.05 * Math.exp(-after / 14) * Math.sin(after / 5);
  B.root.position.set(0, 0.16, -1); B.set(tilt);
  B.loads[0].add(P.tank.root); P.tank.root.position.set(0, 0, 0); P.tank.set(0.06 + 0.82 * fill);
  w.miniCloud.position.set(-4.4, 6.3, -1.4); w.miniCloud.scale.set(1.5, 1.3, 1.3); w.miniCloud.rotation.y = f * 0.003;
  P.funnel.position.set(-4.3, 6.35, -1.3);
  B.root.updateMatrixWorld(true);
  const top = P.tank.root.getWorldPosition(new THREE.Vector3()).add(v3(0, 1.4, 0)), a = v3(-4.3, 5.75, -1.3), c = v3(-3.4, 6.4, -1.2);
  const flow = 1 - tween(l, 96, 112), n = 90; P.glowDrops.count = n;
  for (let i = 0; i < n; i++) { const s = (i / n + l * 0.011) % 1, u = 1 - s, p = a.clone().multiplyScalar(u * u).add(c.clone().multiplyScalar(2 * u * s)).add(top.clone().multiplyScalar(s * s)); setInst(P.glowDrops, i, p.add(v3(0.04 * Math.sin(i * 1.7), 0, 0.04 * Math.cos(i * 2.3))), 0.055 * flow * (0.8 + 0.4 * ((i * 37) % 10) / 10)); }
  P.glowDrops.instanceMatrix.needsUpdate = true;
  P.lab.pillars.forEach((p, k) => { p.position.y = 3 + 2.5 * Math.sin(f / 40 + k); });
  const joy = l > 100;
  poseMike(w, f, { at: [2.3, 0.16, 1.5], yaw: -0.55, look: l < 96 ? (Math.floor(l / 30) % 2 ? v3(-2.7, 2.3, -1) : v3(2.7, 1.5, -1)) : v3(0, 3.6, -1), joy, surprise: 0.5 * tween(l, 92, 104, E.outBack),
    lift: joy ? 0.1 * Math.abs(Math.sin((l - 100) / 5)) : 0, arms: { left: { offset: [-0.1, 0.42, 0.06], weight: tween(l, 100, 112, E.outBack) }, right: { offset: [0.1, 0.42, 0.06], weight: tween(l, 100, 112, E.outBack) } } });
  if (l > 96) sparkle(w, f, v3(0, 3.4, -1), 3, 24, 17, tween(l, 96, 116));
  lightAt(w, v3(0, 1.5, -0.5), { from: v3(4, 10, 7), key: 1.0, fill: 0.7, fillSky: "#9fe6ff", fillGround: "#1a2350", rimA: 1.4, rimB: 1.4, rimAColor: "#62f4ff", rimBColor: "#ffd23f", shadow: 8 });
  const t = tween(l, 0, len * 0.8, E.inOutSine);
  return { cam: look([0.6 + 0.6 * t, 9.5 - 7.4 * t, 7.5 - 0.4 * t], [-0.1, 1.2 + 0.9 * t, -1.2], 56), bg: { top: "#0b1638", mid: "#13265a", low: "#0a1230", glow: "rgba(98,244,255,0.22)", gx: 0.5, gy: 0.2 }, vig: 0.28, exposure: 1.05 };
};

// 7 · WHY DOES IT FLOAT? Inside the cloud: tiny droplets drift down slowly while a big drop plummets past.
// Mike floats behind a magnifying glass that shows the tiny drops enlarged. Tracking shot.
const s7: ShotFn = (w, f, l, len) => {
  const P = w.props;
  showOnly(w, ["mike", "mist", "drops", "magnifier", "bigDrop", "streak"]);
  haze(w, f, v3(0, 0, -7));
  const tx = -0.5 + 1.0 * tween(l, 0, len, E.inOutSine);
  dropField(P.drops, f, 260, v3(tx, 0.5, -1.6), [7, 5, 6], 0.012, 0.022, 0.0035, 21);
  const M = P.magnifier; M.root.position.set(tx + 0.45, 0.62 + 0.04 * Math.sin(l / 17), 0.7); M.root.rotation.set(0.05, -0.25, 0.08 * Math.sin(l / 23));
  const rr = rand(4);
  M.inside.forEach((d) => { const x = (rr() - 0.5) * 0.7, rad = 0.045 + 0.04 * rr(), ph = rr(), y = 0.44 - ((l * 0.0018 + ph * 0.88) % 0.88); d.position.set(x, y, -0.06); d.scale.setScalar(rad); d.visible = x * x + y * y < (0.47 - rad) ** 2; });
  // the big drop: every 62 frames it falls through, fast
  const cyc = 62, k = ((l + 20) % cyc) / cyc, fall = k * 1.25, y = 3.2 - 7.5 * fall, bx = tx + 1.55;
  P.bigDrop.visible = fall < 1; P.bigDrop.position.set(bx, y, -0.4); P.bigDrop.scale.setScalar(0.16); P.bigDrop.rotation.set(0, 0, 0);
  P.streak.visible = fall < 1; P.streak.position.set(bx, y + 0.12, -0.4); P.streak.scale.set(0.07, 1.6, 0.07);
  poseMike(w, f, { at: [tx - 0.55, -0.15, 0.2], yaw: 0.55, float: true, look: fall > 0.1 && fall < 0.8 ? v3(bx, y, -0.4) : M.root.position.clone(), surprise: 0.3 * Math.sin(Math.PI * Math.min(1, fall)),
    arms: { right: { offset: [0.18, 0.22, 0.12], weight: 0.9 } } });
  lightAt(w, v3(tx, 0.4, 0), { from: v3(3, 8, 6), key: 0.95, fill: 1.4, fillSky: "#ffffff", fillGround: "#c8d8f0", rimA: 0.8, rimB: 1.1, rimAColor: "#ffffff", rimBColor: "#9fe6ff" });
  return { cam: look([tx + 0.2, 0.55, 3.5], [tx + 0.35, 0.45, 0], 54), bg: HAZE, vig: 0.12, exposure: 1.0 };
};

// 8 · RISING AIR. The sun warms the meadow; translucent ribbons of rising air spiral up and carry droplets
// into the cloud base. Mike points up. The camera follows the airflow upward.
const s8: ShotFn = (w, f, l, len) => {
  const P = w.props;
  showOnly(w, ["mike", "meadow", "sun", "bigCloud", "skyClouds", "air", "glowDrops"]);
  fog(w, "#ffe6c4", 40, 320);
  w.sun.position.set(40, 70, -120);
  w.bigCloud.position.set(0, 14.6, -4); w.bigCloud.scale.set(13, 11, 11); w.bigCloud.rotation.y = 1.4;
  P.ribbonMat.uniforms.uK.value = tween(l, 0, 24);
  const per = 16; P.glowDrops.count = HELICES.length * per;
  HELICES.forEach((h, j) => { for (let i = 0; i < per; i++) { const s = (i / per + l * 0.0032 + j * 0.13) % 1; setInst(P.glowDrops, j * per + i, helixAt(h, s), 0.07 * Math.min(1, s * 8) * tween(l, 10, 30)); } });
  P.glowDrops.instanceMatrix.needsUpdate = true;
  const point = tween(l, 26, 40, E.outBack);
  poseMike(w, f, { at: [0.4, 0, 1.6], yaw: -0.2, look: v3(-0.5, 2 + 12 * tween(l, 20, 120), -3), joy: l > 120,
    arms: { right: { offset: [0.06, 0.5, -0.02], weight: point }, left: { offset: [-0.08, 0.1, 0.1], weight: 0.4 } } });
  lightAt(w, v3(0, 0.6, 0), { ...MEADOW_LIGHT, keyColor: "#ffd9a0", key: 1.2, fillSky: "#ffe8c8" });
  const t = tween(l, 18, len - 8, E.inOutSine);
  return { cam: look([0.9, 0.9 + 8 * t, 6.4 + 4 * t], [0.1, 1.0 + 13 * t, 0.2 - 4 * t], 56), bg: { ...SKY, glow: "rgba(255,214,150,0.75)" }, vig: 0.16, exposure: 1.03 };
};

// 9 · THEN COMES RAIN. Droplets collide and merge into one big drop that falls; match cut to the rain falling
// on the meadow, where Mike stands happily under a bright umbrella.
const s9: ShotFn = (w, f, l, len) => {
  const P = w.props, CUT = 79;
  if (l < CUT) {
    showOnly(w, ["mike", "mist", "drops", "bigDrop"]);
    haze(w, f, v3(0, 0, -7));
    // the merging drops are the first instances; a light field of tiny ones around them
    dropField(P.drops, f, 120, v3(0, 0.3, -2), [7, 5, 5], 0.015, 0.025, 0.003, 23);
    const m1 = tween(l, 0, 26, E.inQuad), m2 = tween(l, 30, 52, E.inQuad), r1 = 0.24, r2 = 0.19, r3 = 0.21;
    const rA = m1 < 1 ? r1 : Math.cbrt(r1 ** 3 + r2 ** 3), rB = m2 < 1 ? rA : Math.cbrt(rA ** 3 + r3 ** 3);
    const wob = (t0: number) => (l > t0 ? 0.12 * Math.exp(-(l - t0) / 8) * Math.sin((l - t0) / 1.6) : 0);
    const c = v3(0, 0.7, 0), fallT = tween(l, 58, CUT, E.inQuad), fy = -4.5 * fallT;
    if (m1 < 1) { setInst(P.drops, 0, c.clone().add(v3(-1.3 * (1 - m1) + r1 * m1 * 0, 0.1 * (1 - m1), 0)), r1); setInst(P.drops, 1, c.clone().add(v3(1.2 * (1 - m1), -0.15 * (1 - m1), 0)), r2); }
    else { const w2 = wob(26); setInst(P.drops, 0, c.clone().add(v3(0, l < 58 ? 0 : fy, 0)), l < 58 ? rB * (1 + w2) : 0.0001, l < 58 ? rB * (1 - w2) : 0.0001); setInst(P.drops, 1, c, 0.0001); }
    if (m1 >= 1 && m2 < 1) { setInst(P.drops, 2, c.clone().add(v3(-0.9 * (1 - m2), 1.1 * (1 - m2), 0.2 * (1 - m2))), r3); setInst(P.drops, 0, c, rA * (1 + wob(26)), rA * (1 - wob(26))); }
    else if (m1 < 1) setInst(P.drops, 2, c.clone().add(v3(-0.9, 1.1, 0.2)), r3);
    else setInst(P.drops, 2, c, 0.0001);
    if (l >= 52 && l < 58) setInst(P.drops, 0, c, rB * (1 + wob(52)), rB * (1 - wob(52)));
    P.drops.instanceMatrix.needsUpdate = true;
    P.bigDrop.visible = l >= 58; P.bigDrop.position.set(0, 0.7 + fy, 0); P.bigDrop.scale.set(rB * 1.05, rB * (1.05 + 0.4 * fallT), rB * 1.05);
    poseMike(w, f, { scale: 0.7, at: [-0.62, -0.95, 0.4], yaw: 0.5, float: true, look: P.bigDrop.visible ? P.bigDrop.position.clone() : c, surprise: 0.6 * tween(l, 50, 60, E.outBack) });
    lightAt(w, c, { from: v3(3, 8, 6), key: 0.95, fill: 1.4, fillSky: "#ffffff", fillGround: "#c8d8f0", rimA: 0.8, rimB: 1.1, rimAColor: "#ffffff", rimBColor: "#9fe6ff" });
    const t = tween(l, 0, CUT, E.inOutSine);
    return { cam: look([0.1, 0.85 - 0.6 * fallT, 3.6 - 0.5 * t], [0, 0.65 - 1.6 * fallT, 0], 54), bg: HAZE, vig: 0.12, exposure: 1.0 };
  }
  // the rain
  const ll = l - CUT;
  showOnly(w, ["mike", "meadow", "bigCloud", "skyClouds", "umbrella", "rain", "ripples", "puddles"]);
  fog(w, "#a9b6c8", 18, 140);
  const cm = w.bigCloud.material as THREE.MeshStandardMaterial; cm.color.set("#8e9bb0"); cm.emissiveIntensity = 0.05;
  w.bigCloud.position.set(-2, 11, -14); w.bigCloud.scale.set(16, 9, 12);
  const R = P.rain, rr = rand(91), n = 850; R.count = n;
  for (let i = 0; i < n; i++) { const x = (rr() - 0.5) * 14, z = -9 + rr() * 13, ph = rr() * 10; const y = 10 - ((f * 0.36 + ph) % 10); M4.compose(PS.set(x, y, z), Q.setFromAxisAngle(v3(0, 0, 1), 0.08), SC.set(1, 1, 1)); R.setMatrixAt(i, M4); }
  R.instanceMatrix.needsUpdate = true;
  P.ripples.forEach((rp, i) => { const per = 22 + (i % 5) * 3, ph = i * 7.3, cyc = Math.floor((f + ph) / per), t = ((f + ph) % per) / per, r2 = rand(i * 131 + cyc * 7 + 3), x = (r2() - 0.5) * 7, z = -3 + r2() * 6;
    rp.position.set(x, groundY(x, z) + 0.02, z); rp.scale.setScalar(0.05 + 0.32 * t); (rp.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - t); });
  poseMike(w, f, { at: [0, 0, 0.8], yaw: 0.2 * Math.sin(ll / 30), joy: ll > 40, lift: ll > 40 ? 0.05 * Math.abs(Math.sin(ll / 7)) : 0, look: ll < 40 ? v3(0, 3, 0.5) : v3(0.2, 1, 5),
    arms: { right: { offset: [0.02, 0.28, 0.12], weight: 1 }, left: { offset: [-0.12, 0.3, 0.06], weight: tween(ll, 40, 54, E.outBack) * (0.6 + 0.4 * Math.sin(ll / 4)) } } });
  w.mike.rig.root.updateMatrixWorld(true);
  const hand = gripFrame(w.mike.rig.limbs["arms.right"]).point, U = P.umbrella.root;
  U.position.copy(hand); U.rotation.set(0, 0, 0.22 + 0.03 * Math.sin(ll / 11));
  lightAt(w, v3(0, 0.6, 0.6), { from: v3(4, 10, 8), key: 0.75, keyColor: "#e8eef8", fill: 1.25, fillSky: "#c8d4e4", fillGround: "#4f6a44", rimA: 0.6, rimB: 0.9, rimAColor: "#ffffff" });
  const t = tween(ll, 0, len - CUT, E.inOutSine);
  return { cam: look([0.2, 3.4 - 2.2 * t, 4.6 - 0.4 * t], [0, 2.4 - 1.6 * t, 0.4], 54), bg: { top: "#61728c", mid: "#93a4ba", low: "#c3cfdc" }, vig: 0.22, exposure: 1.02 };
};

// 10 · LOOK UP! After the rain: the sun is back, a fluffy cloud and, beside it, one shaped like an elephant;
// a rainbow. Mike waves. Slow crane up.
const s10: ShotFn = (w, f, l, len) => {
  const P = w.props;
  showOnly(w, ["mike", "meadow", "sun", "bigCloud", "eleCloud", "skyClouds", "rainbow", "puddles", "sparkles"]);
  fog(w, "#d6ecff", 40, 320);
  w.bigCloud.position.set(-11, 15, -42); w.bigCloud.scale.set(14, 12, 11); w.bigCloud.rotation.y = 0.6 + f * 0.0006;
  w.eleCloud.position.set(7, 15, -44); w.eleCloud.scale.setScalar(3.1); w.eleCloud.rotation.y = 0.1;
  P.rainbow.position.set(4, -4, -90); P.rainbow.scale.setScalar(1.5); (P.rainbow.material as THREE.ShaderMaterial).uniforms.uA.value = tween(l, 10, 60);
  w.meadow.puddles.forEach((p) => { p.scale.multiplyScalar(0.85); });
  const wave = l > 150 ? Math.sin((l - 150) / 3.5) * 0.08 : 0;
  poseMike(w, f, { at: [0, 0, 1.1], yaw: l < 150 ? -0.1 : 0.1, joy: l > 60, look: l < 150 ? v3(4, 10, -40) : v3(0.2, 1, 6), lift: l > 60 && l < 150 ? 0.06 * Math.abs(Math.sin(l / 6)) : 0,
    arms: { right: { offset: [0.08 + wave, 0.46, 0.06], weight: tween(l, 40, 56, E.outBack) }, left: { offset: [-0.1, 0.4, 0.06], weight: tween(l, 150, 166, E.outBack) * (1 - tween(l, 236, 256)) } } });
  sparkle(w, f, v3(0, 1.2, 1), 1.4, 20, 19, 0.8 * tween(l, 150, 170));
  lightAt(w, v3(0, 0.6, 1), MEADOW_LIGHT);
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.2, 0.8 + 0.9 * t, 4.3 + 1.6 * t], [0.4, 0.9 + 7.2 * t, 1 - 19.9 * t], 56), bg: SKY, vig: 0.16, exposure: 1.03 };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(cloudScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const cloud: Film = {
  meta: { title: "A Cloud Can Weigh 500,000 Kilograms!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 1050,
    score: { tempo: BPM, form: "mystery scale inside gram billion tonnes float rising rain finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
