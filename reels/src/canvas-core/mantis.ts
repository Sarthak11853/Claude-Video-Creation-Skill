// MANTIS SHRIMP: SUPER VISION? A ~43 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike, in his underwater pod, watches a prism split light into a rainbow, with a glow past the
//                   violet edge that human eyes cannot see; then he meets a peacock mantis shrimp with stalked eyes.
//   Transformation: our eyes have three kinds of cone, the shrimp has up to twelve kinds of colour receptor, sees
//                   ultraviolet and can even detect circularly polarized light; yet in tests it struggles to tell
//                   very similar shades apart, so it probably processes colour differently, not "better".
//   Payoff:         back on the reef, light ribbons swirl over Mike and the shrimp: what would YOU see with eyes like these?
// The token: the band of light past violet, a mystery in shot 1 and part of the shrimp's chart in shot 4.
//
// Honesty: the violet glows, the false-colour patterns, the polarized wave and the neural pattern are illustrations
// (pills say so); the twelve receptor peaks are a schematic; the colour test follows Thoen et al. (2014) without
// inventing numbers. Nobody knows what the shrimp actually experiences.
//
// Clock: the narration (Kokoro, voice af_heart; films/mantis/narration.json, baked in mantisVoice.ts) is measured
// first; every cut sits on the 1800/17 bpm grid (a beat = 17 frames) just before its line, and each event lands on the
// word that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./mantisVoice";
import { mantisScore } from "./mantisScore";
import { filmAudio } from "./music/render";
import { filmSfx } from "./music/sfxMix";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { SWAY } from "./jellyWorld";
import { buildWorld, showOnly, mantisPose, setPrism, beamPoint, growChart, xOf, SHRIMP12, HUMAN, wl, type World, type Mantis, type MantisPose, type EyeAim } from "./mantisWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1292;                                                              // 19 bars: the voice (1210) up to the bar
const CUTS = [0, 119, 238, 357, 476, 578, 731, 850, 952, 1071, N];           // each just before its line, on the grid
const TITLES = ["SUPER VISION?", "MEET THE MANTIS SHRIMP", "HUMANS: 3 TYPES", "SHRIMP: UP TO 12", "ULTRAVIOLET VISION", "HIDDEN LIGHT PATTERNS", "THE BIG TWIST", "A DIFFERENT SYSTEM", "NATURE SEES DIFFERENTLY", "WHAT WOULD YOU SEE?"];
const TITLE_ACCENT = ["#c58bff", "#5fe39a", "#ff7a7a", "#ffd34a", "#c58bff", "#7fe7ff", "#ffb347", "#ffc24a", "#9fdcff", "#5fe39a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Water = { top?: string; mid?: string; low?: string };
const LAB: Water = { top: "#1d4f8f", mid: "#0f2c62", low: "#081638" };
const water = (ctx: Ctx, env: Env, o: Water = {}) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top ?? "#55d2ee"); g.addColorStop(0.5, o.mid ?? "#1580b8"); g.addColorStop(1, o.low ?? "#0b3f7a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  const rg = ctx.createRadialGradient(env.W * 0.55, -env.H * 0.05, 0, env.W * 0.55, -env.H * 0.05, env.H * 0.6); rg.addColorStop(0, "rgba(230,255,255,0.3)"); rg.addColorStop(1, "rgba(230,255,255,0)");
  ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H);
  ctx.restore();
};
const rays = (ctx: Ctx, env: Env, f: number, k = 1) => {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 6; i++) {
    const x0 = env.W * (0.05 + i * 0.19) + Math.sin(f / 70 + i * 1.7) * 40, w0 = 60 + 40 * Math.sin(i * 2.3 + 1), lean = 0.22 + 0.05 * Math.sin(f / 90 + i), len = env.H * (0.75 + 0.15 * Math.sin(i * 3.1));
    const a = (0.07 + 0.04 * Math.sin(f / 45 + i * 2.1)) * k, g = ctx.createLinearGradient(0, 0, 0, len); g.addColorStop(0, `rgba(220,255,255,${a})`); g.addColorStop(1, "rgba(220,255,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + w0, 0); ctx.lineTo(x0 + w0 * 2.4 + len * lean, len); ctx.lineTo(x0 + len * lean, len); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
};
/** a violet false-colour wash (the "what UV might look like" illustration), screen-blended around a point */
const uvWash = (ctx: Ctx, env: Env, x: number, y: number, k: number) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalCompositeOperation = "screen";
  const g = ctx.createRadialGradient(x, y, 0, x, y, env.W * 0.8); g.addColorStop(0, `rgba(150,80,255,${0.45 * k})`); g.addColorStop(0.6, `rgba(110,60,220,${0.22 * k})`); g.addColorStop(1, "rgba(90,40,200,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H); ctx.restore();
};
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.76;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) {
    let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j;
    lines = [text.slice(0, best).trim(), text.slice(best).trim()];
  }
  let px = 100; ctx.font = FONT(px, 800);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { px = Math.floor((px * maxW) / widest); ctx.font = FONT(px, 800); }
  const lh = px * 1.08, cx = env.W * 0.45, cy = env.H * 0.14 - ((lines.length - 1) * lh) / 2;
  ctx.translate(cx, cy); ctx.rotate(-0.03 + wob); ctx.scale(k, k);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  lines.forEach((l, j) => {
    const y = j * lh;
    ctx.fillStyle = "rgba(5,6,30,0.6)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#16205a"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(8,30,70,0.78)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(8,24,60,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = color; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, 0, 2);
  probeRect(ctx, env, -pw / 2, -ph / 2, pw, ph, text, "text");
  ctx.restore();
};
const labels = (ctx: Ctx, env: Env, cam: THREE.PerspectiveCamera, ls: Label[]) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  for (const l of ls) {
    if (l.k <= 0.01) continue;
    const p = l.at.clone().project(cam), x = (p.x + 1) / 2 * env.W, y = (1 - p.y) / 2 * env.H, lx = x + (l.dx ?? 0), ly = y + (l.dy ?? -90);
    ctx.globalAlpha = Math.min(1, l.k * 2);
    if (Math.hypot(lx - x, ly - y) > 30) {
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); ctx.fillStyle = l.color; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, TAU); ctx.fill();
    }
    pill(ctx, env, lx, ly, l.text, l.color, l.k);
  }
  ctx.restore();
};
type Pill = { x: number; y: number; text: string; color: string; k: number; px?: number };
const pills = (ctx: Ctx, env: Env, ps: Pill[]) => { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); for (const p of ps) pill(ctx, env, p.x * env.W, p.y * env.H, p.text, p.color, p.k, p.px); ctx.restore(); };
const TOP = (l: number, text: string, color: string, a = 6, b = 9999): Pill => ({ x: 0.5, y: 0.255, text, color, k: seg(l, a, a + 8) * (1 - seg(l, b, b + 6)), px: 32 });

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number; helmet?: boolean };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.visible = true; w.helmet.root.visible = o.helmet ?? true;
  w.mike.rig.root.scale.setScalar(o.scale ?? 1); w.mike.rig.root.updateMatrixWorld(true);
  const m = w.mike, bob = o.float ? Math.sin(f / 19) * 0.045 : 0, breathe = Math.sin(f / 22) * 0.012;
  const p: Pose = { at: [o.at[0], o.at[1] + bob, o.at[2]], yaw: o.yaw ?? 0, lift: (o.lift ?? 0) + breathe, tilt: (o.tilt ?? 0) + (o.float ? Math.sin(f / 27) * 0.04 : 0), lean: o.lean ?? 0, squash: o.squash ?? 0,
    arms: o.arms ?? {}, flags: { blink: o.joy ? 0 : blinkAt(f, 1), joy: !!o.joy, antenna: Math.sin(f / 7) * 0.12 + (o.lift ?? 0) * 1.2, hat: false, glow: 0.5 + 0.5 * Math.sin(f / 5) } };
  if (o.look) p.look = { target: o.look, amount: 0.8 };
  pose(m.rig, p);
  const s = 1 + 0.4 * (o.surprise ?? 0); m.eyeL.scale.multiplyScalar(s); m.eyeR.scale.multiplyScalar(s);
  m.shadow.visible = !o.float; m.shadow.position.y = 0.006 - (o.lift ?? 0) - breathe;
  m.rig.root.updateMatrixWorld(true);
};
/** Mike three-quarters to the camera: half his turn toward what he looks at */
const yawTo = (from: V3, to: THREE.Vector3) => Math.atan2(to.x - from[0], to.z - from[2]);
const ballAt = (f: number, at: V3, float = false, scale = 1) => v3(at[0], at[1] + (float ? Math.sin(f / 19) * 0.045 : 0) + 0.52 * scale, at[2]);
const handOf = (w: World, side: "left" | "right") => { const v = new THREE.Vector3(); w.mike.rig.limbs[`arms.${side}`].end.getWorldPosition(v); return v; };
const reach = (from: THREE.Vector3, to: THREE.Vector3, d = 0.55) => from.clone().add(to.clone().sub(from).normalize().multiplyScalar(d));
const podAt = (w: World, f: number, at: V3, scale = 1) => { const p = w.props.pod; p.visible = true; p.scale.setScalar(scale); p.position.set(at[0], at[1] + Math.sin(f / 19) * 0.045, at[2]); p.rotation.set(0, 0.3, Math.sin(f / 27) * 0.04); };
const lightAt = (w: World, focus: THREE.Vector3, o: { key?: number; rimA?: number; rimB?: number; fill?: number; from?: THREE.Vector3 } = {}) => {
  w.key.position.copy(o.from ?? focus.clone().add(v3(5, 6, 6))); w.key.target.position.copy(focus); w.key.intensity = 2.8 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-6, 3, -6)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.4 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(6, 2, -6)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.6 * (o.rimB ?? 1);
  w.fill.intensity = 0.75 * (o.fill ?? 1);
};
const sparkle = (w: World, f: number, center: THREE.Vector3, radius: number, count: number, seed = 1, size = 1) => {
  const r = rand(seed); w.props.sparkles.visible = true;
  w.props.sparkles.children.forEach((s, i) => {
    if (i >= count) { s.visible = false; return; }
    const a = r() * TAU, b = (r() - 0.5) * 2, ph = r() * 40, per = 26 + r() * 20, t = ((f + ph) % per) / per, rad = radius * (0.7 + 0.5 * r());
    s.visible = true; s.userData.spin = t * 1.5;
    s.position.set(center.x + Math.cos(a) * rad, center.y + b * radius * 0.8, center.z + Math.sin(a) * rad * 0.6);
    s.scale.setScalar(Math.sin(Math.PI * t) * (0.6 + r() * 0.8) * size);
  });
};
const bubblesAt = (w: World, f: number, c: THREE.Vector3, wd: number, h: number, n = 40) => {
  const b = w.props.bubbles, seeds = b.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), s = new THREE.Vector3();
  b.visible = true;
  for (let i = 0; i < seeds.length; i++) {
    const [a, sp, d, sz] = seeds[i], t = ((f * (0.006 + 0.006 * sp) + a) % 1);
    pos.set(c.x + (a - 0.5) * wd + Math.sin(f / 13 + i) * 0.05, c.y + t * h, c.z + (d - 0.5) * wd * 0.6); s.setScalar(i < n ? (0.5 + sz) * Math.min(1, t * 8) * Math.min(1, (1 - t) * 8) : 0);
    m.compose(pos, q, s); b.setMatrixAt(i, m);
  }
  b.instanceMatrix.needsUpdate = true;
};
const fishAt = (w: World, f: number, y: number, z: number, x0: number, speed = 0.012) => {
  const fi = w.props.fish; fi.visible = true; fi.position.set(x0 - f * speed, y + 0.06 * Math.sin(f / 15), z); fi.rotation.set(0, 0, 0.05 * Math.sin(f / 9)); fi.scale.setScalar(0.45);
  w.props.tail.rotation.y = 0.5 * Math.sin(f / 3);
};

// ---------------------------------------------------------------- the mantis shrimp
type ManOpts = { at: V3; scale: number; yaw: number; pose?: MantisPose; look?: THREE.Vector3 | [THREE.Vector3, THREE.Vector3] };
const eyeOf = (m: Mantis, i: number) => wp(m.eyes[i].ball);
/** aim each eye at a world point (eyes swivel on their own: each gets its own target) */
const aimAt = (m: Mantis, i: number, target: THREE.Vector3): EyeAim => {
  m.root.updateMatrixWorld(true);
  const e = m.eyes[i].root, local = m.head.worldToLocal(target.clone()), base = e.position.clone().add(v3(0, 0.17, 0));
  const d = local.sub(base), yaw = Math.max(-1.2, Math.min(1.2, Math.atan2(d.x, d.z))), el = Math.atan2(d.y, Math.hypot(d.x, d.z));
  return { yaw, pitch: Math.max(-0.9, Math.min(0.5, -el - 0.25)) };
};
const placeMantis = (m: Mantis, f: number, o: ManOpts) => {
  m.root.visible = true; m.root.position.set(...o.at); m.root.scale.setScalar(o.scale); m.root.rotation.set(0, o.yaw, 0);
  let eyes = o.pose?.eyes;
  if (o.look) { mantisPose(m, f, { ...o.pose }); const L = Array.isArray(o.look) ? o.look : [o.look, o.look]; eyes = [aimAt(m, 0, L[0]), aimAt(m, 1, L[1])]; }
  mantisPose(m, f, { blink: blinkAt(f, 4), ...o.pose, eyes }); m.root.updateMatrixWorld(true);
};

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Water; vig?: number; rays?: number; labels?: Label[]; pills?: Pill[]; wash?: { at: THREE.Vector3; k: number } };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const REEF = ["mike", "helmet", "floor", "seabed", "snow"];
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "mantisWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "mantisCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 200));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, REEF);
  SWAY.t.value = f / FPS;
  w.caustics.offset.set(f * 0.0011, f * 0.0007);
  w.snow.position.set(Math.sin(f / 200) * 0.3, -((f * 0.0025) % 1), 0); w.snow.rotation.y = f * 0.0004;
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  w.mantis.antennules.visible = true; w.mantis.root.position.set(0, -300, 0); w.mantis.root.scale.setScalar(1); w.mantis.root.rotation.set(0, 0, 0); mantisPose(w.mantis, f, {});
  w.props.pod.position.set(0, -300, 0); w.props.pod.scale.setScalar(1); w.props.pod.rotation.set(0, 0, 0);
  for (const o of [w.prism.root, w.human.root, w.chart3.root, w.chart12.root, w.scanner.root, w.marks.root, w.polar.root, w.shell, w.tiles.root, w.targets.root, w.neural.root, w.ribbons.root, w.tank.root, w.burrow]) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.neural.signals.position.set(0, 0, 0); w.neural.signals.count = 0;
  (w.scanner.cone.material as THREE.MeshBasicMaterial).opacity = 0; w.scanner.root.quaternion.identity();
  for (const m of w.marks.marks) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); m.scale.setScalar(1); }
  w.polar.spin.rotation.set(0, 0, 0);
  w.ribbons.loops.forEach((l) => l.rotation.set(0, 0, 0));
  w.props.magnifier.position.set(0, -300, 0); w.props.magnifier.rotation.set(0, 0, 0); w.props.magnifier.scale.setScalar(1);
  w.props.fish.position.set(0, -300, 0);
  const out = fn(w, f, local, cam, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  water(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  rays(ctx, env, f, out.rays ?? 1);
  if (out.wash) { const p = out.wash.at.clone().project(cam); uvWash(ctx, env, (p.x + 1) / 2 * env.W, (1 - p.y) / 2 * env.H, out.wash.k); }
  vignette(ctx, env, out.vig ?? 0.26, "#04163a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.pills) pills(ctx, env, out.pills);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · SUPER VISION? Mike, in his glass pod, watches a white beam hit a prism and fan out into a rainbow (on "light");
// past the violet edge a faint violet glow appears (on "invisible"): light our eyes can't see. Slow push in.
const PRISM1 = v3(0.3, 1.85, -0.5), POD1: V3 = [-0.5, 0.55, 0.45];
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "pod", "prism", "bubbles", "sparkles", "fish"]);
  const p = w.prism; p.root.position.copy(PRISM1); p.root.scale.setScalar(0.62); p.root.rotation.set(0, -0.15, 0.05);
  const kIn = tween(l, 10, 26, E.outCubic), spread = tween(l, AT(29, 0) + 2, AT(29, 0) + 30, E.outCubic), uv = tween(l, AT(57, 0), AT(57, 0) + 20, E.inOutSine);
  setPrism(p, f, kIn, spread, uv);
  podAt(w, f, POD1, 0.85);
  const ball = ballAt(f, [POD1[0], POD1[1] + 0.04, POD1[2]], true, 0.7), mid = beamPoint(p, 3, 0.9), uvP = beamPoint(p, "uv", 1.7);
  const point = tween(l, AT(57, 0) + 4, AT(57, 0) + 14, E.outBack);
  poseMike(w, f, { helmet: false, scale: 0.7, at: [POD1[0], POD1[1] + 0.04, POD1[2]], float: true, yaw: 0.45 * yawTo(POD1, mid), look: l < AT(57, 0) ? mid : uvP,
    surprise: Math.max(0.5 * seg(l, AT(29, 0) + 4, AT(29, 0) + 12), 0.8 * seg(l, AT(69, 0), AT(69, 0) + 8)),
    arms: { right: { target: reach(ball, uvP, 0.4), weight: point } } });
  if (l > AT(57, 0)) sparkle(w, f, uvP, 0.25, 6, 3, 0.4);
  bubblesAt(w, f, v3(0.2, 0.1, -0.6), 2.6, 3.4, 20);
  fishAt(w, f, 1.1, -2.6, 2.6, 0.02);
  lightAt(w, v3(0, 0.8, 0), { from: v3(2, 9, 4) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1, 1.35, 4.9 - 0.6 * t], [0.12, 1.25, -0.2], 46), labels: [
    { at: mid, text: "VISIBLE LIGHT", color: "#ffd34a", k: seg(l, AT(29, 0) + 14, AT(29, 0) + 24) * (1 - seg(l, AT(57, 0) - 4, AT(57, 0) + 2)), dx: -60, dy: 150 },
    { at: uvP, text: "BEYOND VIOLET", color: "#c58bff", k: seg(l, AT(57, 0) + 8, AT(57, 0) + 18), dx: -140, dy: 130 },
  ], pills: [TOP(l, "ILLUSTRATION", "#c58bff", 8)] };
};

// 2 · MEET THE MANTIS SHRIMP. On the reef by its burrow: a peacock mantis shrimp, iridescent green with orange legs,
// red folded clubs and stalked eyes swivelling on their own. Mike waves from his pod. Gentle orbit.
const MAN2: V3 = [0.2, 0, 0.15], POD2: V3 = [-0.55, 1.05, -0.5];
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "mantis", "burrow", "pod", "bubbles", "sparkles", "fish"]);
  w.burrow.position.set(0.85, 0, -1.05); w.burrow.rotation.y = -0.3; w.burrow.scale.setScalar(0.95);
  const step = tween(l, 0, 40, E.inOutSine);
  podAt(w, f, POD2, 0.75);
  const ball = ballAt(f, [POD2[0], POD2[1] + 0.04, POD2[2]], true, 0.62);
  // the eyes: wander, then one looks at Mike, then both look at the camera on "eyes"
  const camP = v3(0, 0.9, 4);
  placeMantis(w.mantis, f, { at: [MAN2[0] + 0.12 * (1 - step), 0, MAN2[2] - 0.1 * (1 - step)], scale: 1.25, yaw: -0.35, pose: { walk: l < 40 ? f / 18 : undefined },
    look: l < AT(184, 1) ? undefined : l < AT(216, 1) ? [ball, camP] : camP });
  const body = wp(w.mantis.head), eye = eyeOf(w.mantis, 1);
  const wave = tween(l, 8, 18, E.outBack) * (1 - tween(l, 70, 82, E.inOutSine));
  poseMike(w, f, { helmet: false, scale: 0.62, at: [POD2[0], POD2[1] + 0.04, POD2[2]], float: true, yaw: 0.45 * yawTo(POD2, body), look: body, joy: l > 20 && l < 70,
    arms: { right: { target: ball.clone().add(v3(0.25 + 0.05 * Math.sin(l / 3), 0.28, 0.1)), weight: wave } } });
  if (l > AT(205, 1)) sparkle(w, f, eye, 0.18, 5, 5, 0.35);
  bubblesAt(w, f, v3(0.7, 0.3, -1.0), 1.2, 3, 12);
  fishAt(w, f, 1.9, -2.6, 2.4, 0.016);
  lightAt(w, v3(0, 0.4, 0), { from: v3(2, 9, 5), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine), a = 0.22 - 0.3 * t, R = 3.15;
  return { cam: look([Math.sin(a) * R + 0.05, 1.1, Math.cos(a) * R + 0.1], [0.02, 0.6, 0.05], 46), labels: [
    { at: body.clone().add(v3(0, 0.1, 0)), text: "PEACOCK MANTIS SHRIMP", color: "#5fe39a", k: seg(l, AT(135, 1), AT(135, 1) + 10) * (1 - seg(l, AT(205, 1) - 6, AT(205, 1))), dx: -40, dy: -260 },
    { at: eye, text: "STALKED EYES", color: "#7fe7ff", k: seg(l, AT(216, 1) - 6, AT(216, 1) + 4), dx: 120, dy: -170 },
  ] };
};

// 3 · HUMANS: 3 TYPES. A stylised human eye, cut open: on its retina three kinds of cone glow (blue, green, red), and
// on a spectrum plate below their three response ribbons rise one by one (on "three ... types"). Mike points.
const EYE3 = v3(-0.32, 1.85, -0.3), CH3 = v3(0, 0.62, 0), M3: V3 = [0.78, 1.05, 0.55];
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "snow", "human", "chart3", "sparkles"]);
  const he = w.human; he.root.position.copy(EYE3); he.root.scale.setScalar(0.78); he.root.rotation.set(0.1, -0.75 + 0.06 * Math.sin(f / 40), 0);
  const ch = w.chart3; ch.root.position.copy(CH3); ch.root.scale.setScalar(0.56); ch.root.rotation.set(0.42, 0, 0);
  const grow = seg(l, AT(279, 2) - 4, AT(297, 2) + 18); growChart(ch, grow, f);
  he.cones.forEach((set, k) => { const on = seg(grow * 3, k * 0.92, k * 0.92 + 0.6); for (const c of set) c.scale.setScalar(1 + 0.6 * on * (0.6 + 0.4 * Math.sin(f / 4 + k))); });
  const peak = (k: number) => ch.root.localToWorld(v3(xOf(HUMAN[k]), 1.1, -0.05 + k * 0.06));
  const point = tween(l, AT(259, 2), AT(259, 2) + 10, E.outBack) * (1 - tween(l, 100, 112, E.inOutSine));
  poseMike(w, f, { scale: 0.72, at: M3, float: true, yaw: 0.45 * yawTo(M3, EYE3), look: l < AT(279, 2) ? EYE3 : peak(Math.min(2, Math.floor(grow * 3))), surprise: 0.3 * seg(l, AT(279, 2), AT(279, 2) + 8),
    arms: { left: { target: reach(ballAt(f, M3, true, 0.72), EYE3, 0.38), weight: point } } });
  lightAt(w, v3(0, 1.2, 0), { from: v3(2, 7, 6), key: 0.95, rimA: 1.3, fill: 0.8 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.05, 1.3, 4.2 - 0.35 * t], [0.02, 1.07, -0.1], 46), bg: LAB, rays: 0.3, vig: 0.32, labels: [
    { at: EYE3.clone().add(v3(-0.2, -0.1, 0.25)), text: "RETINA", color: "#ff9a8a", k: seg(l, 8, 18) * (1 - seg(l, AT(279, 2) - 2, AT(279, 2) + 4)), dx: 60, dy: -170 },
    ...["BLUE", "GREEN", "RED"].map((txt, k) => ({ at: peak(k), text: txt, color: ["#5a86ff", "#4cff7a", "#ff4a4a"][k], k: seg(grow * 3, k * 0.92 + 0.5, k * 0.92 + 0.9), dx: [-90, 0, 90][k], dy: -95 - 75 * (k % 2) })),
  ], pills: [{ x: 0.5, y: 0.255, text: "CONE CELLS · STYLISED", color: "#ff7a7a", k: seg(l, AT(322, 2), AT(322, 2) + 8), px: 32 }] };
};

// 4 · SHRIMP: UP TO 12. A macro of the compound eye: the midband's six rows of ommatidia between its two halves. The
// camera rises to a spectrum plate where twelve receptor columns rise (on "twelve"), from ultraviolet to far red.
const MAN4: V3 = [0, 0, 0.35], CH4 = v3(0, 1.75, -0.35);
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["floor", "seabed", "snow", "mantis", "chart12", "sparkles", "bubbles"]);
  const camHere = v3(0.25, 1.0, 2.4);
  placeMantis(w.mantis, f, { at: MAN4, scale: 1.7, yaw: 0.2, look: [camHere, camHere], pose: { bob: 0.003 } });
  w.mantis.antennules.visible = false;
  const eye = eyeOf(w.mantis, 1);
  const ch = w.chart12; ch.root.position.copy(CH4); ch.root.scale.setScalar(0.55); ch.root.rotation.set(0.42, 0, 0);
  const grow = seg(l, AT(407, 3) - 2, AT(438, 3) + 14); growChart(ch, grow, f);
  const lift = tween(l, 30, 64, E.inOutCubic);
  const c0 = eye.clone().add(v3(0.12, 0.04, 0.62)), c1 = v3(0.02, 2.05, 3.45), tg0 = eye.clone(), tg1 = CH4.clone().add(v3(0, 0.25, 0));
  const pos = c0.clone().lerp(c1, lift), tg = tg0.clone().lerp(tg1, lift);
  if (l > 70) sparkle(w, f, CH4.clone().add(v3(0, 0.5, 0)), 0.9, 10, 7, 0.4);
  bubblesAt(w, f, v3(0.4, 0.4, -0.8), 2.2, 3, 16);
  lightAt(w, eye, { from: eye.clone().add(v3(1.5, 3, 4)), key: 0.95, rimA: 1.3 });
  const end = (nm: number) => ch.root.localToWorld(v3(xOf(nm), 0.1, 0.32));
  return { cam: look(pos.toArray() as V3, tg.toArray() as V3, 46 + 4 * lift), rays: 0.6, labels: [
    { at: eye.clone().add(v3(0.035, 0, 0.04)), text: "MIDBAND", color: "#ffd34a", k: seg(l, 8, 16) * (1 - seg(l, 32, 38)), dx: 130, dy: -160 },
    { at: end(310), text: "UV", color: "#c58bff", k: seg(l, AT(415, 3), AT(415, 3) + 8), dx: 20, dy: 110 },
    { at: end(690), text: "FAR RED", color: "#ff5a5a", k: seg(l, AT(415, 3), AT(415, 3) + 8), dx: -40, dy: 110 },
  ], pills: [TOP(l, "SCHEMATIC", "#ffd34a", 50), { x: 0.5, y: 0.4, text: `${Math.min(12, Math.max(1, Math.ceil(grow * 12)))} RECEPTOR TYPES`, color: "#ffd34a", k: seg(l, AT(407, 3) + 4, AT(407, 3) + 12), px: 36 }] };
};

// 5 · ULTRAVIOLET VISION. Mike sweeps a (fictional) UV scanner over the reef: inside its violet beam, false-colour
// bullseye patterns light up on the rocks and on the shrimp's shell. An illustration, not what the shrimp sees.
const M5: V3 = [-0.5, 0, 0.35], MAN5: V3 = [0.4, 0, -0.25];
const MARKS5 = [v3(1.12, 0.45, -0.8), v3(0.5, 0.62, -1.3), v3(1.3, 0.15, -0.25), v3(0.0, 0.3, -1.1), v3(0.9, 0.95, -1.6)];
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "mantis", "burrow", "scanner", "marks", "sparkles", "bubbles"]);
  w.burrow.position.set(0.95, 0, -1.15); w.burrow.rotation.y = -0.4; w.burrow.scale.setScalar(0.9);
  const on = tween(l, AT(488, 4), AT(495, 4) + 4, E.outCubic);
  placeMantis(w.mantis, f, { at: MAN5, scale: 0.95, yaw: -0.7, pose: { uv: on * seg(l, AT(495, 4) + 6, AT(520, 4)) } });
  const sweep = Math.sin(l / 22) * 0.4, aim = v3(0.8 + sweep, 0.32, -0.55);
  w.marks.root.position.set(0, 0, 0);
  const lift = tween(l, 2, 14, E.outBack);
  poseMike(w, f, { at: M5, scale: 0.85, yaw: 0.75, look: aim, surprise: 0.4 * seg(l, AT(545, 4), AT(545, 4) + 8),
    arms: { right: { target: reach(ballAt(f, M5, false, 0.85), aim, 0.45).add(v3(0, -0.05, 0.12)), weight: lift } } });
  const sc = w.scanner, h = handOf(w, "right"); sc.root.position.copy(h); sc.root.scale.setScalar(1.25);
  sc.root.quaternion.setFromUnitVectors(v3(0, 1, 0), aim.clone().sub(h).normalize());
  (sc.cone.material as THREE.MeshBasicMaterial).opacity = 0.3 * on * (0.85 + 0.15 * Math.sin(f / 3));
    w.marks.marks.forEach((m, k) => { if (k >= MARKS5.length) return; const p = MARKS5[k];
    m.position.copy(p); m.scale.setScalar(0.75 + 0.15 * Math.sin(f / 9 + k)); (m.material as THREE.MeshBasicMaterial).opacity = 0.95 * on * seg(l, AT(495, 4) + 4 + k * 3, AT(495, 4) + 14 + k * 3); });
  if (on > 0.5) sparkle(w, f, aim, 0.45, 8, 9, 0.35);
  bubblesAt(w, f, v3(0.3, 0.2, -1.0), 2.2, 3, 14);
  lightAt(w, v3(0, 0.4, 0), { from: v3(2, 9, 5), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.05 - 0.1 * t, 1.15, 3.7 - 0.3 * t], [0.12, 0.5, -0.4], 46), wash: { at: aim, k: on }, labels: [
    { at: wp(w.mantis.head).add(v3(0, 0.08, 0)), text: "ULTRAVIOLET", color: "#c58bff", k: seg(l, AT(495, 4) + 6, AT(495, 4) + 14), dx: 40, dy: -230 },
    { at: MARKS5[0], text: "HIDDEN PATTERNS", color: "#d08bff", k: seg(l, AT(545, 4), AT(545, 4) + 8), dx: -80, dy: -260 },
  ], pills: [TOP(l, "FALSE COLOR · ILLUSTRATION", "#c58bff", AT(488, 4))] };
};

// 6 · HIDDEN LIGHT PATTERNS. A light wave whose electric field turns round its direction of travel: circularly
// polarized light. The camera pulls back: the wave leaves a pearly shell and reaches the shrimp's watching eye.
const SHELL6 = v3(-0.75, 0, -0.25), MAN6: V3 = [0.7, 0, -0.05];
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["floor", "seabed", "snow", "mantis", "shell", "polar", "sparkles", "bubbles"]);
  w.shell.position.copy(SHELL6); w.shell.rotation.set(0, 0.6, 0.1); w.shell.scale.setScalar(0.62);
  const shellTop = SHELL6.clone().add(v3(0.12, 0.42, 0.05));
  placeMantis(w.mantis, f, { at: MAN6, scale: 0.85, yaw: -Math.PI / 2 + 0.55, look: shellTop });
  const eye = eyeOf(w.mantis, 0), from = shellTop.clone(), to = eye.clone().add(v3(-0.12, 0, 0)), d = to.clone().sub(from), L = d.length();
  const pw = w.polar; pw.root.position.copy(from); pw.root.quaternion.setFromUnitVectors(v3(1, 0, 0), d.clone().normalize()); pw.root.scale.set(L / (pw.L + 0.2), 1.25, 1.25);
  pw.spin.rotation.x = -f * 0.13;
  const mid = from.clone().lerp(to, 0.5);
  const pull = tween(l, 70, 120, E.inOutCubic);
  const c0 = mid.clone().add(v3(0.05, 0.12, 1.9)), c1 = v3(0.0, 1.05, 3.7), pos = c0.lerp(c1, pull), tg = mid.clone().lerp(v3(0.0, 0.42, -0.1), pull);
  if (l > AT(681, 5)) sparkle(w, f, shellTop, 0.25, 7, 11, 0.4);
  bubblesAt(w, f, v3(0.1, 0.2, -1.0), 2.2, 3, 12);
  lightAt(w, v3(0, 0.4, 0), { from: v3(2, 9, 5), rimA: 1.3 });
  const arrow = pw.root.localToWorld(v3(pw.L * 0.62, Math.cos(0.62 * 3.5 * TAU - f * 0.13) * pw.R, Math.sin(0.62 * 3.5 * TAU - f * 0.13) * pw.R));
  return { cam: look(pos.toArray() as V3, tg.toArray() as V3, 46), rays: 0.8, labels: [
    { at: arrow, text: "ELECTRIC FIELD TURNS", color: "#c9a8ff", k: seg(l, AT(616, 5) - 2, AT(616, 5) + 8) * (1 - seg(l, 64, 70)), dx: -60, dy: -210 },
    { at: to, text: "TRAVEL", color: "#ffffff", k: seg(l, AT(639, 5), AT(639, 5) + 8) * (1 - seg(l, 64, 70)), dx: -40, dy: 150 },
    { at: shellTop, text: "SHELL", color: "#ffd2e4", k: seg(l, 104, 112), dx: 0, dy: -160 },
    { at: eye, text: "SHRIMP EYE", color: "#7fe7ff", k: seg(l, 112, 120), dx: -20, dy: -220 },
  ], pills: [TOP(l, "CIRCULARLY POLARIZED LIGHT · ILLUSTRATION", "#7fe7ff", AT(616, 5) - 4)] };
};

// 7 · THE BIG TWIST. A research aquarium: the shrimp sits before two colour tiles that look almost the same. Mike,
// outside the glass, is surprised (on "But"): more receptors don't automatically mean finer colour vision.
const TANK7 = v3(0.25, 0, -0.75), M7: V3 = [-0.6, 0, 0.5];
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "tank", "mantis", "tiles", "sparkles", "bubbles"]);
  const tk = w.tank.root; tk.position.copy(TANK7); tk.scale.setScalar(0.62);
  const floorY = TANK7.y + 0.13 * 0.62;
  w.tiles.root.position.set(TANK7.x, floorY, TANK7.z - 0.25); w.tiles.root.scale.setScalar(0.9);
  const tA = wp(w.tiles.a).add(v3(0, 0.38, 0)), tB = wp(w.tiles.b).add(v3(0, 0.38, 0));
  const look7 = Math.floor(l / 26) % 2 ? tB : tA;
  placeMantis(w.mantis, f, { at: [TANK7.x - 0.05, floorY, TANK7.z + 0.2], scale: 0.58, yaw: Math.PI - 0.25, look: [look7, look7] });
  const jump = tween(l, AT(735, 6), AT(735, 6) + 7, E.outBack) * (1 - tween(l, 22, 34, E.inOutSine));
  const shrug = tween(l, AT(782, 6), AT(782, 6) + 8, E.outBack);
  const ball = ballAt(f, M7, false, 0.85);
  poseMike(w, f, { at: M7, scale: 0.85, yaw: 0.6, look: l < 60 ? wp(w.mantis.head) : tA.clone().lerp(tB, 0.5), surprise: Math.max(jump, 0.3 * shrug), lift: 0.08 * jump, tilt: 0.12 * shrug,
    arms: { left: { target: ball.clone().add(v3(-0.36, 0.1 + 0.08 * shrug, 0.12)), weight: shrug }, right: { target: ball.clone().add(v3(0.36, 0.1 + 0.08 * shrug, 0.12)), weight: Math.max(shrug, jump) } } });
  bubblesAt(w, f, v3(0.5, 0.2, -1.2), 1.6, 3, 10);
  lightAt(w, TANK7.clone().add(v3(0, 0.5, 0)), { from: v3(2, 8, 6), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.05 + 0.15 * t, 1.1, 3.6 - 0.4 * t], [0.0, 0.55, -0.45], 46), labels: [
    { at: wp(w.mantis.head).add(v3(0, 0.05, 0)), text: "12 RECEPTOR TYPES", color: "#5fe39a", k: seg(l, 8, 16) * (1 - seg(l, 58, 64)), dx: 60, dy: -210 },
    { at: tA.clone().lerp(tB, 0.5).add(v3(0, 0.12, 0)), text: "NEARLY THE SAME COLOR", color: "#ffb347", k: seg(l, AT(797, 6) - 4, AT(797, 6) + 4), dx: 0, dy: -250 },
  ], pills: [TOP(l, "RESEARCH AQUARIUM", "#ffb347", 6, 52)] };
};

// 8 · A DIFFERENT SYSTEM. Two light targets of very slightly different shade; the shrimp's eyes flick from one to the
// other, unsure (a question mark). Based on Thoen et al. (2014); no invented numbers. Slow push in.
const TANK8 = v3(0.05, 0, -0.55), M8: V3 = [-0.68, 0.3, 0.05];
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "tank", "mantis", "targets", "sparkles"]);
  const tk = w.tank.root; tk.position.copy(TANK8); tk.scale.setScalar(0.62);
  const floorY = TANK8.y + 0.13 * 0.62;
  w.targets.root.position.set(TANK8.x, floorY, TANK8.z - 0.22); w.targets.root.scale.setScalar(0.85);
  for (const [g, k] of [[w.targets.glowA, 0], [w.targets.glowB, 1]] as const) if (g) (g.material as THREE.MeshBasicMaterial).opacity = 0.4 + 0.08 * Math.sin(f / 7 + k * 2);
  const tA = wp(w.targets.a).add(v3(0, 0.43, 0)), tB = wp(w.targets.b).add(v3(0, 0.43, 0));
  // the eyes flick: both to A, both to B, one each, ... (unsure)
  const ph = Math.floor((l + 6) / 14) % 4, eyes: [THREE.Vector3, THREE.Vector3] = ph === 0 ? [tA, tA] : ph === 1 ? [tB, tB] : ph === 2 ? [tA, tB] : [tB, tA];
  placeMantis(w.mantis, f, { at: [TANK8.x, floorY, TANK8.z + 0.22], scale: 0.55, yaw: Math.PI, look: eyes, pose: { antenna: 0.15 * Math.sin(l / 5) } });
  poseMike(w, f, { at: M8, float: true, scale: 0.68, yaw: 0.45 * yawTo(M8, TANK8), look: wp(w.mantis.head), surprise: 0.2,
    arms: { right: { target: ballAt(f, M8, true, 0.68).add(v3(0.12, 0.05, 0.3)), weight: tween(l, 10, 22, E.outBack) } } });
  const mg = w.props.magnifier; mg.visible = true; mg.position.copy(handOf(w, "right")).add(v3(0, -0.08, 0.02)); mg.rotation.set(0, 0.3, -0.2); mg.scale.setScalar(0.8);
  lightAt(w, TANK8.clone().add(v3(0, 0.5, 0)), { from: v3(2, 8, 6), rimA: 1.2, key: 0.9 });
  const t = tween(l, 0, len, E.inOutSine), head = wp(w.mantis.head);
  return { cam: look([0.0, 1.0, 3.0 - 0.45 * t], [-0.05, 0.62, -0.5], 46), labels: [
    { at: tA, text: "SHADE A", color: "#ffc24a", k: seg(l, 10, 18) * (1 - seg(l, AT(921, 7) - 8, AT(921, 7) - 2)), dx: -40, dy: -150 },
    { at: tB, text: "SHADE B", color: "#ffca55", k: seg(l, 14, 22) * (1 - seg(l, AT(921, 7) - 8, AT(921, 7) - 2)), dx: 40, dy: -150 },
    { at: head.clone().add(v3(0, 0.12, 0)), text: "?", color: "#ffffff", k: seg(l, AT(876, 7), AT(876, 7) + 6) * (0.85 + 0.15 * Math.sin(l / 3)), dx: 0, dy: -120 },
    { at: tA.clone().lerp(tB, 0.5), text: "VERY SIMILAR SHADES", color: "#ffb347", k: seg(l, AT(921, 7) - 4, AT(921, 7) + 4), dx: 0, dy: -250 },
  ], pills: [TOP(l, "BASED ON THOEN ET AL. 2014", "#ffc24a", 4)] };
};

// 9 · NATURE SEES DIFFERENTLY. Close on the stalked eyes: coloured signals stream from them, one colour per receptor
// type, into an abstract neural pattern that lights up as pulses run through it. A hypothesis, drawn abstractly.
const MAN9: V3 = [0, 0, 0.1], NEU9 = v3(0, 1.12, 0.35);
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mantis", "snow", "neural", "signals", "sparkles"]);
  const camP = v3(0, 1.1, 3.6);
  placeMantis(w.mantis, f, { at: MAN9, scale: 1.55, yaw: 0, look: [camP, camP], pose: { bob: 0.003 } });
  const nr = w.neural; nr.root.position.copy(NEU9); nr.root.rotation.set(0, 0, Math.PI / 2); nr.root.scale.setScalar(0.5); nr.root.updateMatrixWorld(true);
  const e0 = eyeOf(w.mantis, 0), e1 = eyeOf(w.mantis, 1);
  // the signals: four waves of twelve, each from an eye to its first-layer node
  const sg = nr.signals, m = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  sg.count = 48; const start = AT(982, 8) - 10;
  for (let k = 0; k < 48; k++) {
    const i = k % 12, wave = Math.floor(k / 12), u = (l - start - wave * 18 - i * 1.2) / 26, node = nr.root.localToWorld(nr.pos[i].clone()), src = i % 2 ? e1 : e0;
    const on = u > 0 && u < 1; pv.copy(src).lerp(node, E.inOutSine(Math.max(0, Math.min(1, u)))); pv.z += Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * 0.15;
    sv.setScalar(on ? 0.9 + 0.3 * Math.sin(u * Math.PI) : 0); m.compose(pv, q, sv); sg.setMatrixAt(k, m);
  }
  sg.instanceMatrix.needsUpdate = true;
  // the network: nodes glow as signals arrive, layer by layer; pulses run along edges
  const lit = (L: number) => seg(l, start + 20 + L * 14, start + 34 + L * 14);
  const c = new THREE.Color();
  nr.pos.forEach((p, i) => { const L = nr.layer[i], k = lit(L) * (0.75 + 0.25 * Math.sin(f / 5 + i)); c.copy(nr.base[i]).multiplyScalar(0.25 + 1.2 * k); nr.nodes.setColorAt(i, c);
    m.compose(p, q, sv.setScalar(0.7 + 0.6 * k)); nr.nodes.setMatrixAt(i, m); });
  nr.nodes.instanceMatrix.needsUpdate = true; if (nr.nodes.instanceColor) nr.nodes.instanceColor.needsUpdate = true;
  (nr.lines.material as THREE.LineBasicMaterial).opacity = 0.12 + 0.35 * lit(0);
  const r = rand(919);
  for (let k = 0; k < nr.pulses.count; k++) { const [a, b] = nr.edges[Math.floor(r() * nr.edges.length)], ph = r(), u = ((l - start - 20) / 20 + ph) % 1, onp = l > start + 24 + nr.layer[a] * 14;
    pv.copy(nr.pos[a]).lerp(nr.pos[b], u < 0 ? 0 : u); m.compose(pv, q, sv.setScalar(onp ? Math.sin(Math.max(0, u) * Math.PI) : 0)); nr.pulses.setMatrixAt(k, m); }
  nr.pulses.instanceMatrix.needsUpdate = true;
  const top = nr.root.localToWorld(nr.pos[nr.pos.length - 2].clone());
  if (l > start + 62) sparkle(w, f, top, 0.35, 8, 13, 0.4);
  lightAt(w, e1, { from: e1.clone().add(v3(1.5, 3, 4)), key: 0.9, rimA: 1.4, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0, 1.05 + 0.15 * t, 2.9 + 0.4 * t], [0, 1.12 + 0.1 * t, 0.2], 46), bg: LAB, rays: 0.25, vig: 0.36, labels: [
    { at: e1, text: "RECEPTOR SIGNALS", color: "#9fdcff", k: seg(l, start + 8, start + 16) * (1 - seg(l, start + 50, start + 56)), dx: 90, dy: 150 },
    ], pills: [TOP(l, "A HYPOTHESIS · ILLUSTRATION", "#9fdcff", 6), { x: 0.5, y: 0.37, text: "A DIFFERENT WAY TO PROCESS COLOR?", color: "#ffd36a", k: seg(l, AT(1018, 8), AT(1018, 8) + 8), px: 34 }] };
};

// 10 · WHAT WOULD YOU SEE? Back on the bright reef: Mike and the shrimp side by side under swirling ribbons of light
// (ultraviolet to far red); the shrimp raises a club, Mike waves to us on "Follow". Cinematic pull back and up.
const M10: V3 = [-0.48, 0, 0.3], MAN10: V3 = [0.45, 0, 0.05];
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "mantis", "burrow", "ribbons", "bubbles", "sparkles", "fish"]);
  w.burrow.position.set(1.0, 0, -0.95); w.burrow.rotation.y = -0.3; w.burrow.scale.setScalar(0.9);
  const rb = w.ribbons; rb.root.position.set(0, 1.6, -0.3); rb.root.scale.setScalar(0.62 + 0.18 * tween(l, 0, 80, E.outCubic)); rb.root.rotation.set(0.25, f * 0.012, 0);
  rb.loops.forEach((lp, i) => lp.rotation.set(0.08 * Math.sin(f / 40 + i), 0.15 * Math.sin(f / 50 + i * 1.3), 0.06 * Math.sin(f / 35 + i)));
  const camP = v3(0, 1.0, 4);
  const club = tween(l, 30, 40, E.outBack) * (1 - tween(l, 62, 72, E.inOutSine));
  placeMantis(w.mantis, f, { at: MAN10, scale: 0.85, yaw: -0.5, look: l < 50 ? [v3(0, 1.6, -0.3), v3(0, 1.6, -0.3)] : [camP, camP], pose: { club } });
  const wave = tween(l, AT(1138, 9) - 4, AT(1138, 9) + 6, E.outBack) * (1 - tween(l, 150, 165, E.inOutSine)), ball = ballAt(f, M10);
  poseMike(w, f, { at: M10, yaw: 0.45 * yawTo(M10, camP), joy: l > 20, look: l < 60 ? v3(0, 1.7, -0.3) : camP,
    lift: 0.05 * Math.max(0, Math.sin((l - 70) / 4)) * seg(l, 70, 74) * (1 - seg(l, 84, 90)),
    arms: { right: { target: ball.clone().add(v3(0.3 + 0.07 * Math.sin(l / 3), 0.35, 0.15)), weight: wave }, left: { offset: [-0.06, 0.08, 0.14] } } });
  sparkle(w, f, v3(0.0, 1.6, -0.3), 1.0, 14, 21, 0.55);
  bubblesAt(w, f, v3(0.1, 0.2, -0.4), 3.2, 3.8, 40);
  fishAt(w, f, 1.9, -2.4, 3.0, 0.02);
  lightAt(w, v3(0, 0.6, 0), { from: v3(2, 9, 5), key: 1.05, rimA: 1.3, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0, 0.95 + 0.9 * t, 3.3 + 1.9 * t], [0.0, 0.75 + 0.35 * t, -0.1], 46), rays: 1.5 };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = mantisScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 31, kind: "chime", variant: "sparkle", label: "the rainbow fans out" },
  { frame: CUTS[3] + AT(407, 3), kind: "chime", variant: "glint", label: "twelve columns rise" },
  { frame: CUTS[4] + AT(488, 4), kind: "whoosh", variant: "soft", label: "UV scanner on" },
  { frame: CUTS[5] + AT(681, 5), kind: "chime", variant: "glint", label: "the shell glints" },
  { frame: CUTS[9] + AT(1138, 9), kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const mantis: Film = {
  meta: { title: "Mantis Shrimp: Super Vision?", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 420,
    score: { tempo: BPM, form: "wonder meet humans twelve uv polar twist system finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
