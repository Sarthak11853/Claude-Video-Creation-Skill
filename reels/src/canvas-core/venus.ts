// A DAY ON VENUS IS LONGER THAN ITS YEAR. A ~53 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike floats in his observatory, astonished: a year that ends before one spin?
//   Transformation: he compares Earth (one spin in a day) with Venus (one spin in 243 days, one year
//                   in 225), sees the year ring close before the spin ring, and that Venus spins backwards.
//   Payoff:         so the Sun rises in the west, sunrise to sunrise takes 117 days, and time is weird in space.
// The token: the glowing pin on Venus, which the eye follows through every comparison.
//
// Clock: the narration (ElevenLabs, voice Jessica; films/venus/narration.json, baked in venusVoice.ts)
// is measured first; every cut sits on the 112.5 bpm grid (a beat = 16 frames) just before its line.
// The astronomy is schematic, not to scale, but the ratios are true: 225/243 of a spin per year, a
// solar day of 1 / (1/225 + 1/243) = 116.75 days. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./venusVoice";
import { venusScore } from "./venusScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, type World, type Planet } from "./venusWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 112.5, BEAT = 16;
const T = VOICE.timing;
const N = Math.ceil(T.totalFrames / BEAT) * BEAT;                         // 1584: the voice's length, up to the beat
const CUTS = [0, 160, 272, 384, 528, 688, 880, 992, 1152, 1344, N];       // each just before its line, on the grid
const TITLES = ["A DAY LONGER THAN A YEAR?", "MEET VENUS", "EARTH: ABOUT 24 HOURS", "VENUS: 243 EARTH DAYS", "ONE YEAR = 225 EARTH DAYS", "YEAR FINISHES FIRST", "IT SPINS BACKWARDS!", "SUNRISE IN THE WEST", "SUNRISE TO SUNRISE: 117 DAYS", "TIME IS WEIRD IN SPACE!"];
const TITLE_ACCENT = ["#ffd23f", "#ffb347", "#62f4ff", "#ffb347", "#ffd23f", "#ffd23f", "#ff7eb6", "#ffb347", "#62f4ff", "#ff7eb6"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
/** deep space: navy to violet, two soft nebula clouds; the 3D stars are drawn over it */
const space = (ctx: Ctx, env: Env, f: number, o: { top?: string; mid?: string; low?: string; neb?: number } = {}) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top ?? "#0a0c2c"); g.addColorStop(0.55, o.mid ?? "#1f1656"); g.addColorStop(1, o.low ?? "#3a1d5c");
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  const neb = o.neb ?? 1;
  if (neb > 0) for (const [x, y, r, c, a] of [[0.15, 0.32, 0.55, "255,90,190", 0.22], [0.9, 0.62, 0.6, "60,200,255", 0.18], [0.55, 0.9, 0.5, "150,100,255", 0.2]] as const) {
    const cx = env.W * x + Math.sin(f / 160 + x * 9) * 20, cy = env.H * y, rr = env.W * r, rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
    rg.addColorStop(0, `rgba(${c},${a * neb})`); rg.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H);
  }
  ctx.restore();
};
/** the scene's on-screen title: pops in with a bounce, one or two lines, in the top band clear of the phone's UI */
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.76;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) {        // break at ": " or the space nearest the middle
    const at = text.indexOf(": ") > 0 ? text.indexOf(": ") + 1 : (() => { let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j; return best; })();
    lines = [text.slice(0, at).trim(), text.slice(at).trim()];
  }
  let px = 100; ctx.font = FONT(px, 800);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { px = Math.floor((px * maxW) / widest); ctx.font = FONT(px, 800); }
  const lh = px * 1.08, cx = env.W * 0.45, cy = env.H * 0.19 - ((lines.length - 1) * lh) / 2;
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
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(12,14,52,0.76)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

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
/** a planet placed, scaled and turned: spin is its rotation about its own axis (radians, + = counterclockwise from above) */
const putPlanet = (p: Planet, at: V3, scale: number, spin: number, tilt = 0) => {
  p.root.visible = true; p.root.position.set(...at); p.root.scale.setScalar(scale); p.spin.rotation.set(0, spin, tilt);
};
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
/** the calendar's pages flip over the top: `rate` pages a frame */
const flipCalendar = (w: World, l: number, rate: number) => {
  const F = l * rate, idx = Math.floor(F) % w.props.pages.length, p = F - Math.floor(F), prev = (idx + w.props.pages.length - 1) % w.props.pages.length;
  w.props.pages.forEach((pg, i) => { pg.rotation.x = i === idx ? -Math.PI * E.inOutCubic(p) * 0.97 : i === prev ? -Math.PI * 0.97 : 0; pg.position.z = i === idx ? 0.02 : 0.004 + 0.001 * i; });
};
const clockAt = (w: World, hours: number) => { w.props.hourHand.rotation.z = -(hours / 12) * TAU; w.props.minuteHand.rotation.z = -hours * TAU; };
const burstAt = (w: World, f: number, f0: number, c: THREE.Vector3, power = 1) => {
  const b = w.props.burst, seeds = b.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), s = new THREE.Vector3();
  b.visible = true;
  for (let i = 0; i < seeds.length; i++) {
    const [u, a, sp, ph, k] = seeds[i], t = f - f0 - k * 6;
    const z = u * 2 - 1, rr = Math.sqrt(1 - z * z), dir = v3(Math.cos(a * TAU) * rr, z * 0.8 + 0.25, Math.sin(a * TAU) * rr * 0.6 + 0.2);
    const d = (1 - Math.exp(-Math.max(0, t) / 16)) * (1.2 + 1.8 * sp) * power;
    pos.copy(c).addScaledVector(dir, d); pos.y -= Math.max(0, t) * 0.0025;
    e.set(t / (8 + 6 * ph), t / (7 + 5 * k), t / 11); q.setFromEuler(e);
    s.setScalar(t < 0 ? 0 : Math.min(1, t / 5) * (1 - seg(t, 80, 150)) * (0.8 + 0.6 * sp));
    m.compose(pos, q, s); b.setMatrixAt(i, m);
  }
  b.instanceMatrix.needsUpdate = true;
};

// ---------------------------------------------------------------- the frame
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => { cam: CamState; exposure?: number; bg?: { top?: string; mid?: string; low?: string; neb?: number }; vig?: number };
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "venusWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "venusCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 600));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, ["mike"]); w.stars.visible = true;
  for (const p of [w.venus, w.earth]) { p.marker.scale.setScalar(1); p.markerGlow.scale.setScalar(1); if (p.atmo) p.atmo.visible = true; }
  const out = fn(w, f, local, cam, len);
  // shots are framed by their HORIZONTAL angle (what fits across a phone); three wants the vertical one
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, env.H * 0.06, env.W, env.H); cam.updateMatrixWorld(true);
  // camera-facing things face THIS frame's camera
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  for (const h of w.sun.halos) h.quaternion.copy(cam.quaternion);
  w.stars.position.copy(cam.position);                                    // the stars are infinitely far: they never parallax
  space(ctx, env, f, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.28, "#05061e");
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · A DAY LONGER THAN A YEAR? Mike in his observatory beside Venus and a tiny Sun, astonished as a
// calendar flips and flips while the globe barely turns. Quick push in on Mike, then over to Venus.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "platform", "venus", "sun", "calendar", "sparkles"]);
  putPlanet(w.venus, [-1.5, 1.85, -3.8], 1.15, 0.9 + l * 0.0012, 0.05);
  w.sun.root.visible = true; w.sun.root.position.set(2.4, 2.9, -7); w.sun.root.scale.setScalar(0.42);
  const cal = w.props.calendar, pop = E.outBack(seg(l, 4, 18));
  cal.position.set(0.72, 1.15, 0.45); cal.rotation.set(-0.05, -0.4, 0.04 * Math.sin(l / 14)); cal.scale.setScalar(0.7 * pop);
  flipCalendar(w, l, 0.3);
  const gasp = tween(l, 22, 34, E.outBack);
  poseMike(w, f, { at: [0.0, 0, 0.35], yaw: 0.35 - 0.6 * tween(l, 80, 120, E.inOutSine), surprise: gasp, lift: 0.05 * gasp * Math.max(0, Math.sin((l - 22) / 4)),
    look: l < 80 ? v3(0.72, 1.1, 0.45) : v3(-1.5, 1.85, -3.8), arms: { left: { offset: [-0.14, 0.2, 0.12], weight: gasp }, right: { offset: [0.14, 0.2, 0.12], weight: gasp } } });
  sparkle(w, f, v3(-1.5, 1.85, -3.8), 1.3, 8, 3);
  lightAt(w, v3(0, 0.5, 0));
  const push = E.outCubic(seg(l, 0, 40)), pan = tween(l, 70, len, E.inOutSine);
  const pos: V3 = [0.4 - 0.1 * push + 0.5 * pan, 1.25 - 0.1 * push + 0.2 * pan, 5.0 - 1.4 * push + 1.6 * pan];
  const tgt: V3 = [0.25 - 1.4 * pan, 0.9 + 0.6 * pan, 0.2 - 2.4 * pan];
  return { cam: look(pos, tgt, 40) };
};

// 2 · MEET VENUS. Mike pilots a glass pod past a golden Venus; the Sun and Mercury far off on their
// orbit. A sweeping reveal; schematic, not to scale.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pod", "venus", "sun", "mercury", "sparkles"]);
  putPlanet(w.venus, [0, 0, 0], 2.1, 1.2 + l * 0.002, 0.05);
  w.sun.root.visible = true; w.sun.root.position.set(-15, 2.5, -22); w.sun.root.scale.setScalar(1.7);
  putPlanet(w.mercury, [-8.5, 1.4, -14], 0.32, l * 0.01); w.mercury.marker.visible = false;
  const ob = w.props.orbit, sunP = w.sun.root.position, R = sunP.length(); ob.position.copy(sunP); ob.scale.setScalar(R); ob.rotation.set(Math.PI / 2 + 0.06, 0, 0.1);
  const t = tween(l, 0, len, E.inOutSine), pod = w.props.pod;
  pod.position.set(3.6 - 1.6 * t, 1.4 + 0.15 * Math.sin(l / 16), 3.4 - 0.4 * t); pod.rotation.set(0.08 * Math.sin(l / 20), -0.5 - 0.35 * t, -0.08 + 0.05 * Math.sin(l / 13));
  const wave = Math.sin(l / 3.2) * 0.09, up = tween(l, 20, 34, E.outBack);
  poseMike(w, f, { scale: 0.85, at: [pod.position.x, pod.position.y + 0.05, pod.position.z], yaw: pod.rotation.y + 0.9, joy: l > 30, look: v3(0, 0.5, 0),
    arms: { right: { offset: [0.06 + wave, 0.4, 0.06], weight: up }, left: { offset: [-0.1, 0.12, 0.15] } } });
  lightAt(w, v3(0, 0, 0), { from: v3(-10, 6, 8), key: 1.05, rimA: 1.2 });
  return { cam: look([6.4 - 2.6 * t, 2.2 - 0.6 * t, 7.6 + 1.4 * t], [2.6 - 2.2 * t, 1.2 - 0.6 * t, 2.2 - 2.0 * t], 52) };
};

// 3 · EARTH: ABOUT 24 HOURS. In the floating lab Mike points at an Earth globe that turns exactly once:
// its pin leaves the camera and comes back. A clock beside it goes round twice. Gentle dolly in.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "platform", "earth", "clock", "sparkles"]);
  const turn = tween(l, 6, len - 14, E.inOutSine);
  putPlanet(w.earth, [0.55, 1.25, -0.3], 0.62, 0.25 + TAU * turn, 0);
  const ck = w.props.clock; ck.position.set(-1.0, 1.3, -0.6); ck.rotation.set(0, 0.35, 0); ck.scale.setScalar(0.55 * E.outBack(seg(l, 4, 18)));
  clockAt(w, 24 * turn);
  const point = tween(l, 10, 24, E.outBack);
  poseMike(w, f, { scale: 1, at: [-0.35, 0, 0.55], yaw: 0.5, look: v3(0.55, 1.25, -0.3), joy: turn > 0.97, arms: { right: { target: v3(0.05, 1.2, -0.05), weight: point } } });
  if (turn > 0.92) sparkle(w, f, v3(0.55 + 0.62 * Math.sin(0.25), 1.25, -0.3 + 0.62 * Math.cos(0.25)), 0.4, 6, 5, 0.8);
  lightAt(w, v3(0, 0.8, 0), { from: v3(4, 5, 6) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1, 1.3, 5.2 - 1.0 * t], [0.0, 1.0, 0], 44) };
};

// 4 · VENUS: 243 EARTH DAYS. Venus turns, but barely: its pin creeps, while blank calendar sheets
// stream past Mike, whose eyes go wide. Slow push in.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "platform", "venus", "calendar", "sheets", "sparkles"]);
  const t = tween(l, 0, len, E.inOutSine);
  putPlanet(w.venus, [0.45, 1.35, -0.8], 0.88, 0.55 - 0.3 * t, 0.05);
  const cal = w.props.calendar; cal.position.set(-1.05, 1.0, 0.2); cal.rotation.set(-0.05, 0.45, 0.03 * Math.sin(l / 10)); cal.scale.setScalar(0.75);
  flipCalendar(w, l, 0.5);
  const sh = w.props.sheets, seeds = sh.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < seeds.length; i++) {
    const [a, b, c, d] = seeds[i], tt = (l * (0.035 + 0.02 * b) + a) % 1, x = 2.6 - 5.4 * tt, y = 0.3 + 2.2 * c + Math.sin(l / 12 + i) * 0.1, z = -0.4 + 1.5 * d;
    e.set(Math.sin(l / 9 + i) * 0.6, l / (14 + 8 * b) + i, Math.sin(l / 7 + i * 2) * 0.5); q.setFromEuler(e);
    m.compose(v3(x, y, z), q, v3(1, 1, 1).multiplyScalar(seg(l, i * 1.5, i * 1.5 + 8))); sh.setMatrixAt(i, m);
  }
  sh.instanceMatrix.needsUpdate = true;
  const wide = tween(l, 18, 40, E.outBack);
  poseMike(w, f, { scale: 1, at: [-0.45, 0, 0.75], yaw: 0.45, surprise: wide, lean: -0.08 * wide, look: v3(0.45, 1.35, -0.8), arms: { left: { offset: [-0.1, 0.24, 0.12], weight: wide }, right: { offset: [0.1, 0.24, 0.12], weight: wide } } });
  sparkle(w, f, v3(0.45 + Math.sin(0.55 - 0.3 * t) * 0.97, 1.35, -0.8 + Math.cos(0.55 - 0.3 * t) * 0.97), 0.3, 4, 7, 0.7);
  lightAt(w, v3(0, 0.8, 0), { from: v3(5, 5, 6) });
  return { cam: look([0.05, 1.3, 5.6 - 1.1 * t], [0.0, 1.1, 0], 46) };
};

// 5 · ONE YEAR = 225 EARTH DAYS. Overhead: a little Venus goes once round a glowing Sun on a luminous
// orbit, while its pin turns only 225/243 of the way round. Mike watches from the side. Tracking.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "venus", "sun", "orbit", "sparkles"]);
  const R = 2.2, y = 0, p = tween(l, 8, len - 16, E.inOutSine), th = -0.35 + TAU * p;
  w.sun.root.visible = true; w.sun.root.position.set(0, y, 0); w.sun.root.scale.setScalar(0.52);
  const ob = w.props.orbit; ob.position.set(0, y, 0); ob.scale.setScalar(R); ob.rotation.set(Math.PI / 2, 0, 0);
  const vp: V3 = [R * Math.cos(th), y, -R * Math.sin(th)];
  putPlanet(w.venus, vp, 0.3, Math.PI / 2 - TAU * (225 / 243) * p, 0);
  w.venus.marker.scale.setScalar(1.4);
  poseMike(w, f, { scale: 0.9, at: [1.05, 0.3, 2.7], yaw: -0.4, float: true, look: v3(...vp), joy: p > 0.98, arms: { left: { offset: [-0.06, 0.1, 0.18] } } });
  if (p > 0.97) sparkle(w, f, v3(...vp), 0.45, 8, 9, 0.8);
  lightAt(w, v3(0, 0, 0), { from: v3(0, 8, 2), key: 0.7, rimA: 1.0 });
  const a = 0.15 * Math.sin(th * 0.5);
  return { cam: look([6.2 * Math.sin(a) + 0.3, 7.2, 6.2 * Math.cos(a) * 0.62 + 0.4], [0.3, -0.2, 0.25], 50), bg: { neb: 0.8 } };
};

// 6 · YEAR FINISHES FIRST. Two rings fill side by side: the year ring closes and glows gold, the spin
// ring stops just short. Mike cheers, then tilts his head, puzzled. Subtle push toward both.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "ringOrbit", "ringSpin", "sparkles"]);
  const raw = tween(l, 10, 118, E.inOutSine), done = seg(l, 118, 132);
  const ro = w.props.ringOrbit, rs = w.props.ringSpin, pop = E.outBack(seg(l, 0, 14));
  ro.group.position.set(-0.86, 1.62, 0); ro.group.scale.setScalar(0.7 * pop * (1 + 0.06 * Math.sin(Math.PI * done)));
  rs.group.position.set(0.86, 1.62, 0); rs.group.scale.setScalar(0.7 * pop);
  ro.set(raw, done); rs.set(raw * (225 / 243), 0);
  const ang = Math.PI / 2 - TAU * raw; w.orbitDot.position.set(Math.cos(ang) * 0.45, Math.sin(ang) * 0.45, 0.05);
  w.spinIcon.rotation.z = -TAU * raw * (225 / 243);
  const cheer = seg(l, 120, 128) * (1 - seg(l, 146, 156)), puzzle = tween(l, 150, 168, E.outBack);
  poseMike(w, f, { scale: 1.0, at: [0.0, 0.0, 0.9], yaw: 0, float: true, joy: cheer > 0.5, surprise: 0.3 * puzzle, tilt: -0.22 * puzzle,
    lift: cheer * Math.max(0, Math.sin((l - 120) / 4)) * 0.08, look: puzzle > 0.1 ? v3(0.86, 1.6, 0) : v3(0, 1.8, 2),
    arms: { left: { offset: [-0.08, 0.42, 0.05], weight: cheer }, right: { offset: (puzzle > 0 ? [-0.18, 0.3, 0.2] : [0.08, 0.42, 0.05]) as V3, weight: Math.max(cheer, puzzle) } } });
  if (done > 0) sparkle(w, f, v3(-0.86, 1.62, 0.1), 0.85, 12, 11, done);
  lightAt(w, v3(0, 1.2, 0), { from: v3(3, 5, 7) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0, 1.2, 5.6 - 0.7 * t], [0, 1.15, 0], 46) };
};

// 7 · IT SPINS BACKWARDS! Seen from above: Earth turns counterclockwise, Venus clockwise, each circled
// by a glowing arrow. Mike gestures from one to the other. A steady overhead view.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "earth", "venus", "arrowCCW", "arrowCW"]);
  const sp = l * 0.045;
  putPlanet(w.earth, [-1.2, 0, -0.3], 0.62, 0.3 + sp, 0);
  putPlanet(w.venus, [1.2, 0, -0.3], 0.62, 0.3 - sp, 0);
  const pop = E.outBack(seg(l, 6, 20));
  w.props.arrowCCW.position.set(-1.2, 0.05, -0.3); w.props.arrowCCW.rotation.set(-Math.PI / 2, 0, sp * 0.5); w.props.arrowCCW.scale.set(0.95 * pop, 0.95 * pop, 0.95 * pop);
  w.props.arrowCW.position.set(1.2, 0.05, -0.3); w.props.arrowCW.rotation.set(-Math.PI / 2, 0, sp * 0.5); w.props.arrowCW.scale.set(-0.95 * pop, 0.95 * pop, 0.95 * pop);
  const toEarth = 1 - tween(l, 50, 62, E.inOutCubic);
  poseMike(w, f, { scale: 0.85, at: [0, 0.15, 1.15], yaw: 0, float: true, look: toEarth > 0.5 ? v3(-1.2, 0, -0.3) : v3(1.2, 0, -0.3), tilt: 0.12 * (toEarth - 0.5),
    arms: { left: { target: v3(-0.75, 0.55, 0.6), weight: toEarth * tween(l, 8, 20, E.outBack) }, right: { target: v3(0.75, 0.55, 0.6), weight: 1 - toEarth } } });
  lightAt(w, v3(0, 0, 0), { from: v3(2, 7, 4), key: 0.9 });
  return { cam: look([0, 5.0, 4.0], [0, 0.0, 0.15], 52) };
};

// 8 · SUNRISE IN THE WEST. Above the clouds of Venus: the Sun comes up over the left-hand, western
// horizon; a compass rose without letters lights its west point. Mike points, surprised. Panoramic sweep.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "cloudSea", "sun", "compass", "sparkles"]);
  const t = tween(l, 0, len, E.inOutSine), rise = tween(l, 10, len - 10, E.inOutSine);
  w.cloudSea.position.set(0, -60, 0); w.cloudSea.rotation.set(0, -l * 0.0008, 0);
  w.sun.root.visible = true; w.sun.root.position.set(-13, -3.2 + 7 * rise, -40); w.sun.root.scale.setScalar(3.0);
  const cp = w.props.compass; cp.position.set(0.85, 1.05, 0.6); cp.rotation.set(-1.0, 0.0, 0); cp.scale.setScalar(0.55 * E.outBack(seg(l, 6, 22)));
  (w.props.westGlow.material as THREE.MeshBasicMaterial).opacity = 0.65 * rise * (0.85 + 0.15 * Math.sin(l / 5));
  const point = tween(l, 30, 44, E.outBack);
  poseMike(w, f, { scale: 1, at: [-0.35, 0.7, 1.4], yaw: -0.4, float: true, surprise: point, look: v3(-13, 2, -40), arms: { left: { target: v3(-1.0, 1.55, 1.0), weight: point } } });
  sparkle(w, f, v3(0.45, 1.05, 0.7), 0.35, 4, 13, 0.7 * rise);
  lightAt(w, v3(0, 0.8, 0.8), { from: v3(-13, -2 + 7 * rise, -40).normalize().multiplyScalar(10).add(v3(0, 1.5, 0)), key: 0.6 + 0.6 * rise, rimA: 1.2, rimB: 0.6, fill: 1.1 });
  return { cam: look([0.4, 1.55, 5.4], [0.9 - 2.2 * t, 1.25 + 0.15 * t, 0], 56), bg: { top: "#1a1758", mid: "#9a4f8f", low: "#ffb877", neb: 0.3 } };
};

// 9 · SUNRISE TO SUNRISE: 117 DAYS. An orbital model from above: Venus goes round the Sun as it turns
// backwards; lit from the Sun, its pin starts in daylight, crosses the night side and comes back to
// face the Sun after half an orbit. Fixed overhead view; Mike watches.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "venus", "sun", "orbit", "sparkles"]);
  const R = 2.3, days = 116.75 * tween(l, 10, len - 22, E.inOutSine), th0 = -0.2, th = th0 + TAU * (days / 224.7);
  w.sun.root.visible = true; w.sun.root.position.set(0, 0, 0); w.sun.root.scale.setScalar(0.5);
  const ob = w.props.orbit; ob.position.set(0, 0, 0); ob.scale.setScalar(R); ob.rotation.set(Math.PI / 2, 0, 0);
  const vp = v3(R * Math.cos(th), 0, -R * Math.sin(th));
  const phi0 = Math.atan2(-Math.cos(th0), Math.sin(th0));                 // the pin faces the Sun at day 0
  putPlanet(w.venus, [vp.x, vp.y, vp.z], 0.5, phi0 - TAU * (days / 243), 0);
  if (w.venus.atmo) w.venus.atmo.visible = false;
  w.venus.marker.scale.setScalar(1.3);
  const facing = Math.cos(TAU * days / 116.75), lit = Math.max(0, facing);
  w.venus.markerGlow.scale.setScalar(1 + 1.2 * lit);
  if (lit > 0.9) sparkle(w, f, vp.clone().add(v3(-Math.cos(th), 0.2, Math.sin(th)).multiplyScalar(0.6)), 0.3, 6, 17, 0.7);
  poseMike(w, f, { scale: 0.9, at: [1.05, 0.3, 2.95], yaw: -0.4, float: true, look: vp, joy: days > 112, arms: { left: { offset: [-0.06, 0.1, 0.18] } } });
  // the Sun is the only real light on the model: night is night
  lightAt(w, vp, { from: v3(0, 0.2, 0), key: 1.1, rimA: 0.25, rimB: 0.2, fill: 0.35 });
  w.key.position.set(0, 0, 0);
  return { cam: look([0.25, 7.6, 4.4], [0.25, -0.2, 0.35], 54), bg: { neb: 0.7 } };
};

// 10 · TIME IS WEIRD IN SPACE! Mike floats beside Venus with a glowing clock (running backwards) and a
// flipping calendar, throws his arms up as coloured stars burst around him, and waves at us. Pull back.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "venus", "clock", "calendar", "burst", "sparkles"]);
  putPlanet(w.venus, [-1.35, 2.05, -2.8], 1.45, 0.8 - l * 0.002, 0.05);
  const ck = w.props.clock; ck.position.set(1.05, 2.1, -0.35); ck.rotation.set(0, -0.3, 0.06 * Math.sin(l / 12)); ck.scale.setScalar(0.75 * E.outBack(seg(l, 2, 16)));
  clockAt(w, 6 - l * 0.12);
  const cal = w.props.calendar; cal.position.set(-1.0, 1.05, 0.55); cal.rotation.set(-0.05, 0.45, 0.04 * Math.sin(l / 15)); cal.scale.setScalar(0.7 * E.outBack(seg(l, 4, 18)));
  flipCalendar(w, l, 0.18);
  const up = tween(l, 6, 16, E.outBack) * (1 - tween(l, 78, 90, E.inOutSine)), waveW = tween(l, 86, 98, E.outBack), wave = Math.sin(l / 3.2) * 0.1;
  poseMike(w, f, { scale: 1, at: [0.1, 0.55, 0.65], yaw: 0, float: true, joy: l > 8, lift: up * Math.max(0, Math.sin((l - 6) / 5)) * 0.06,
    look: v3(0.1, 1.2, 6),
    arms: { left: { offset: [-0.08, 0.42, 0.05], weight: up }, right: { offset: (l < 86 ? [0.08, 0.42, 0.05] : [0.08 + wave, 0.4, 0.08]) as V3, weight: Math.max(up, waveW) } } });
  burstAt(w, f, CUTS[9] + 12, v3(0.1, 1.3, 0.7), 1.1);
  sparkle(w, f, v3(0.1, 1.5, 0.2), 1.6, 18, 19);
  lightAt(w, v3(0, 1, 0), { from: v3(4, 6, 7), key: 1.05, rimA: 1.3, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0, 1.15 + 0.4 * t, 3.6 + 3.6 * t], [0, 1.15 + 0.15 * t, 0], 46) };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(venusScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const venus: Film = {
  meta: { title: "A Day on Venus Is Longer Than Its Year", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 800,
    score: { tempo: BPM, form: "hook venus spin year back sunrise bells finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
