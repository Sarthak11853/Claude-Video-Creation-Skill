// THE SHRIMP THAT CREATES SHOCK WAVES! A ~43 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          on a sunny reef, Mike (in a glass diving helmet) meets a tiny orange shrimp whose one snap sends a
//                   ripple through the water that rocks him back.
//   Transformation: slowed down and magnified, the snap is revealed: the giant claw shuts so fast it shoots a jet of
//                   water, the jet's low pressure opens a vapour bubble, and the bubble's collapse (not the claw) makes
//                   the pressure wave, the loud snap, a pinpoint flash of light and, inside it, at least 5,000 K.
//   Payoff:         back on the reef the wave stuns a passing crab (dizzy, unhurt), and Mike gives the shrimp a thumbs up.
// The token: the ring of the pressure wave, seen first as a mystery (shot 1) and last as an understood thing (shot 9).
//
// Clock: the narration (Kokoro, voice af_heart; films/shrimp/narration.json, baked in shrimpVoice.ts) is measured
// first; every cut sits on the 112.5 bpm grid (a beat = 16 frames) just before its line, and each snap lands on the
// word that names it. The microscopic events are enlarged and slowed down for clarity; the flash is a pinpoint, not
// an explosion, and the 5,000 K is the bubble's inside only, never the water's.
// Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./shrimpVoice";
import { shrimpScore } from "./shrimpScore";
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
import { buildWorld, showOnly, shrimpPose, crabPose, setJet, setBubble, setWave, type World, type Shrimp, type ShrimpPose } from "./shrimpWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 112.5;
const T = VOICE.timing;
const N = 1280;                                                              // 20 bars: the voice (1253) up to the bar
const CUTS = [0, 112, 240, 352, 480, 592, 704, 832, 976, 1088, N];           // each just before its line, on the grid
const TITLES = ["TINY SHRIMP, BIG SNAP!", "MEET THE PISTOL SHRIMP", "NOT AN ORDINARY CLAW", "CAVITATION", "POP!", "THE SOUND SECRET", "A FLASH OF LIGHT", "EXTREME HEAT", "NATURAL SURVIVAL", "NATURE IS INCREDIBLE"];
const TITLE_ACCENT = ["#ff9a4a", "#ff7a3a", "#ffb347", "#62f4ff", "#9feaff", "#ffd23f", "#fff2a8", "#ffb43a", "#7dff9a", "#ff9a4a"];
const EVENTS = phrases(T, { shape: "9x16", maxChars: 26, maxWords: 4 });
const TAU = Math.PI * 2;
// the snaps, in film frames (each on the word that names it)
const SNAP1 = 88, SHUT3 = 240 + 18, COLLAPSE5 = 480 + 24, SHUT6 = 592 + 12, COLLAPSE6 = 592 + 50, FLASH7 = 704 + 99, SNAP9 = 976 + 30;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Water = { top?: string; mid?: string; low?: string };
const water = (ctx: Ctx, env: Env, o: Water = {}) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top ?? "#55d2ee"); g.addColorStop(0.5, o.mid ?? "#1580b8"); g.addColorStop(1, o.low ?? "#0b3f7a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  const rg = ctx.createRadialGradient(env.W * 0.55, -env.H * 0.05, 0, env.W * 0.55, -env.H * 0.05, env.H * 0.6); rg.addColorStop(0, "rgba(230,255,255,0.35)"); rg.addColorStop(1, "rgba(230,255,255,0)");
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
/** a brief white-blue lift of the whole frame (the flash of shot 7), screen-blended, centred on a point */
const bloom = (ctx: Ctx, env: Env, x: number, y: number, k: number) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalCompositeOperation = "screen";
  const g = ctx.createRadialGradient(x, y, 0, x, y, env.W * 0.7); g.addColorStop(0, `rgba(235,248,255,${0.55 * k})`); g.addColorStop(0.25, `rgba(170,220,255,${0.2 * k})`); g.addColorStop(1, "rgba(170,220,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H); ctx.restore();
};
/** the scene's on-screen title: pops in with a bounce, in the top band clear of the phone's UI */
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

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.visible = true; w.helmet.root.visible = true;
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
/** where Mike's ball will be this frame (from his own placement, never from the last frame's pose) */
const ballAt = (f: number, at: V3, float = false, scale = 1) => v3(at[0], at[1] + (float ? Math.sin(f / 19) * 0.045 : 0) + 0.52 * scale, at[2]);
const handOf = (w: World, side: "left" | "right") => { const v = new THREE.Vector3(); w.mike.rig.limbs[`arms.${side}`].end.getWorldPosition(v); return v; };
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
/** a fish crossing the back of the reef */
const fishAt = (w: World, f: number, y: number, z: number, x0: number, speed = 0.012) => {
  const fi = w.props.fish; fi.visible = true; fi.position.set(x0 - f * speed, y + 0.06 * Math.sin(f / 15), z); fi.rotation.set(0, 0, 0.05 * Math.sin(f / 9)); fi.scale.setScalar(0.45);
  w.props.tail.rotation.y = 0.5 * Math.sin(f / 3);
};

// ---------------------------------------------------------------- the shrimp, its claw, its jet
type ShrOpts = { at: V3; scale: number; yaw: number; pose?: ShrimpPose };
const placeShrimp = (s: Shrimp, f: number, o: ShrOpts) => {
  s.root.visible = true; s.root.position.set(...o.at); s.root.scale.setScalar(o.scale); s.root.rotation.set(0, o.yaw, 0);
  shrimpPose(s, f, { blink: blinkAt(f, 4), ...o.pose }); s.root.updateMatrixWorld(true);
};
const muzzleOf = (s: Shrimp) => wp(s.muzzle);
const dirOf = (s: Shrimp) => v3(0, 0, 1).applyQuaternion(s.palm.getWorldQuaternion(new THREE.Quaternion()));
/** the jet out of the claw: L in the shrimp's own units, k its strength */
const aimJet = (w: World, s: Shrimp, f: number, L: number, k: number) => {
  w.jet.root.position.copy(muzzleOf(s)); s.palm.getWorldQuaternion(w.jet.root.quaternion); w.jet.root.scale.setScalar(s.root.scale.x);
  setJet(w.jet, f, L, k);
};
/** a point d (shrimp units) down the jet */
const alongJet = (s: Shrimp, d: number) => muzzleOf(s).addScaledVector(dirOf(s), d * s.root.scale.x);
/** a snap's claw: cocked open by `cock`, shut fast at `shut` (frames in the same clock) over `dur` frames */
const clawAt = (t: number, cock: [number, number], shut: number, dur = 2) => (t < shut ? E.outCubic(seg(t, cock[0], cock[1])) : 1 - E.inCubic(seg(t, shut, shut + dur)));
/** the shrimp's whole-body recoil on a snap */
const kick = (t: number, at: number) => (t >= at ? Math.exp(-(t - at) / 4) * Math.sin((t - at) / 1.6) : 0);

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Water; vig?: number; rays?: number; labels?: Label[]; pills?: Pill[]; bloom?: { at: THREE.Vector3; k: number } };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const REEF = ["mike", "helmet", "floor", "seabed", "snow"];
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "shrimpWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "shrimpCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 200));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, REEF);
  SWAY.t.value = f / FPS;
  w.caustics.offset.set(f * 0.0011, f * 0.0007);
  w.snow.position.set(Math.sin(f / 200) * 0.3, -((f * 0.0025) % 1), 0); w.snow.rotation.y = f * 0.0004;
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  for (const s of [w.shrimp, w.shrimp2]) { s.root.position.set(0, -300, 0); s.root.scale.setScalar(1); s.root.rotation.set(0, 0, 0); s.antennae.visible = true; }
  w.crab.root.position.set(0, -300, 0); w.crab.root.rotation.set(0, 0, 0); w.crab.root.scale.setScalar(1);
  w.jet.root.position.set(0, -300, 0); w.jet.root.quaternion.identity(); w.jet.root.scale.setScalar(1); setJet(w.jet, f, 0, 0);
  (w.jet.low.material as THREE.MeshBasicMaterial).opacity = 0; w.jet.low.scale.setScalar(1); w.jet.low.position.set(0, 0, 0);
  w.bubble.root.position.set(0, -300, 0); setBubble(w.bubble, 0);
  w.wave.root.position.set(0, -300, 0); setWave(w.wave, -1);
  w.burrow.position.set(0, -300, 0); w.burrow.rotation.set(0, 0, 0); w.burrow.scale.setScalar(1);
  w.tank.root.position.set(0, -300, 0); w.thermo.root.position.set(0, -300, 0); w.thermo.root.rotation.set(0, 0, 0); w.thermo.root.scale.setScalar(1); w.thermo.level.scale.set(1, 0.15, 1);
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
  if (out.bloom) { const p = out.bloom.at.clone().project(cam); bloom(ctx, env, (p.x + 1) / 2 * env.W, (1 - p.y) / 2 * env.H, out.bloom.k); }
  vignette(ctx, env, out.vig ?? 0.26, "#04163a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.pills) pills(ctx, env, out.pills);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};
const SLOWMO = (l: number, a: number, b: number): Pill => ({ x: 0.5, y: 0.255, text: "SLOW MOTION", color: "#62f4ff", k: seg(l, a, a + 8) * (1 - seg(l, b, b + 6)), px: 34 });

// 1 · TINY SHRIMP, BIG SNAP! On the reef Mike, in his glass diving helmet, floats over to a tiny orange shrimp at its
// burrow; it cocks its giant claw and SNAPS (on "snap!"): a ring of pressure rolls out and rocks Mike back. Dolly in.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "shrimp", "burrow", "wave", "bubbles", "sparkles", "fish"]);
  w.burrow.position.set(0.75, 0, -0.95); w.burrow.rotation.y = -0.3; w.burrow.scale.setScalar(0.85);
  const k = kick(f, SNAP1);
  placeShrimp(w.shrimp, f, { at: [0.48 + 0.03 * k, 0, 0.05], scale: 0.68, yaw: -Math.PI / 2 + 0.45, pose: { open: clawAt(l, [52, 66], SNAP1), flick: 0.6 * Math.max(0, k) } });
  const mz = muzzleOf(w.shrimp);
  w.wave.root.position.copy(mz); setWave(w.wave, l - SNAP1, { speed: 0.075, gap: 6, maxR: 2.4, n: 3 });
  const hit = tween(l, SNAP1 + 9, SNAP1 + 15, E.outBack) * (1 - tween(l, SNAP1 + 16, SNAP1 + 24, E.inOutSine) * 0.6);
  poseMike(w, f, { at: [-0.5, 0.3, -0.05], yaw: 0.55, float: true, look: mz, lean: -0.35 * hit, tilt: 0.12 * hit, surprise: Math.max(0.15 * seg(l, 52, 60), hit),
    arms: { left: { offset: [-0.1, 0.3, 0.08], weight: hit }, right: { offset: [0.1, 0.3, 0.08], weight: hit } } });
  if (l > SNAP1) sparkle(w, f, mz, 0.25, 6, 3, 0.45);
  bubblesAt(w, f, v3(0.2, 0.1, -0.6), 2.6, 3.4, 22);
  fishAt(w, f, 1.6, -2.4, 2.6, 0.02);
  lightAt(w, v3(0, 0.6, 0), { from: v3(2, 9, 4) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.05, 1.2, 4.7 - 0.7 * t], [0.0, 0.7, -0.1], 46), labels: [
    { at: wp(w.shrimp.body).add(v3(0, 0.12, 0)), text: "TINY SHRIMP", color: "#ff9a4a", k: seg(l, 24, 34) * (1 - seg(l, 80, 86)), dx: 110, dy: -150 },
  ] };
};

// 2 · MEET THE PISTOL SHRIMP. Macro on the sand by its rocky burrow: the orange shrimp with one huge snapping claw and
// one slim small claw; Mike points, delighted. Gentle orbit.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "shrimp", "burrow", "bubbles", "sparkles", "fish"]);
  w.burrow.position.set(0.75, 0, -1.05); w.burrow.rotation.y = -0.2; w.burrow.scale.setScalar(1.0);
  const step = tween(l, 4, 40, E.inOutSine);
  placeShrimp(w.shrimp, f, { at: [0.35 - 0.12 * step, 0, -0.15 + 0.08 * step], scale: 1.0, yaw: -Math.PI / 2 + 0.62, pose: { walk: l < 44 ? f / 22 : undefined, open: 0.25 * seg(l, 60, 72) * (1 - seg(l, 96, 104)), clawLift: seg(l, 60, 72) } });
  const palm = wp(w.shrimp.palm), body = wp(w.shrimp.body);
  const point = tween(l, 16, 28, E.outBack);
  poseMike(w, f, { at: [-0.78, 0, -0.25], yaw: 0.55, joy: l > 30 && l < 60, surprise: 0.4 * seg(l, 60, 70), look: palm,
    arms: { right: { target: ballAt(f, [-0.78, 0, -0.25]).lerp(palm, 0.42).add(v3(0, 0.08, 0)), weight: point } } });
  if (l > 64) sparkle(w, f, palm, 0.3, 6, 5, 0.45);
  bubblesAt(w, f, v3(0.6, 0.3, -0.9), 1.2, 3, 14);
  fishAt(w, f, 1.9, -2.6, 2.4, 0.016);
  lightAt(w, v3(0, 0.4, 0), { from: v3(2, 9, 5), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine), a = 0.32 - 0.36 * t, R = 4.1;
  return { cam: look([Math.sin(a) * R - 0.05, 1.2, Math.cos(a) * R], [-0.05, 0.56, 0], 46), labels: [
    { at: body.clone().add(v3(0, 0.15, 0)), text: "PISTOL SHRIMP", color: "#ff7a3a", k: seg(l, 18, 28), dx: -40, dy: -200 },
    { at: palm, text: "GIANT CLAW", color: "#ffb347", k: seg(l, 64, 74), dx: 150, dy: -130 },
  ] };
};

// 3 · NOT AN ORDINARY CLAW. Side view, slowed right down: the claw is cocked; it SNAPS SHUT (on "snaps shut") and a
// translucent blue jet of water shoots out of it, streaming droplets. Mike studies it through his magnifier. Tracking.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "shrimp", "jet", "magnifier", "sparkles"]);
  const shut = SHUT3 - 240;
  placeShrimp(w.shrimp, f, { at: [0.75, 0, 0], scale: 0.75, yaw: -Math.PI / 2, pose: { open: clawAt(l, [-20, 8], shut, 9), flick: 0.3 * Math.max(0, kick(l, shut + 8)) } });
  const jl = E.outCubic(seg(l, shut + 6, shut + 70)) * 1.25;
  aimJet(w, w.shrimp, f, jl, seg(l, shut + 5, shut + 10));
  const mz = muzzleOf(w.shrimp), tip = alongJet(w.shrimp, jl);
  poseMike(w, f, { at: [0.35, 0.45, -1.2], yaw: -0.25, float: true, look: mz, surprise: 0.5 * seg(l, shut + 8, shut + 16),
    arms: { right: { target: ballAt(f, [0.35, 0.45, -1.2], true).lerp(mz, 0.28).add(v3(0, 0.05, 0.3)), weight: tween(l, 0, 12, E.outBack) } } });
  const mg = w.props.magnifier, h = handOf(w, "right"); mg.position.copy(h).add(v3(0, -0.1, 0.02)); mg.rotation.set(0, -0.2, 0.25); mg.scale.setScalar(1.0);
  if (l > shut + 30) sparkle(w, f, tip, 0.2, 5, 7, 0.4);
  lightAt(w, v3(0, 0.4, 0), { from: v3(2, 8, 5), rimA: 1.3 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.15 - 0.35 * t, 1.05, 3.3], [0.1 - 0.35 * t, 0.55, -0.2], 50), labels: [
    { at: wp(w.shrimp.dactyl), text: "SNAPS SHUT", color: "#ffb347", k: seg(l, shut + 2, shut + 10) * (1 - seg(l, 60, 66)), dx: 120, dy: -170 },
    { at: alongJet(w.shrimp, jl * 0.7), text: "WATER JET", color: "#62f4ff", k: seg(l, 76, 86), dx: -40, dy: -130 },
  ], pills: [SLOWMO(l, 4, 108)] };
};

// 4 · CAVITATION. Magnified: the jet streams out of the claw; around its fast core the pressure drops (a faint violet
// haze) and a tiny vapour bubble opens and grows. Mike watches from the edge. Slow push in.
const BUB_D = 0.42;
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "floor", "snow", "shrimp", "jet", "bubble", "sparkles"]);
  placeShrimp(w.shrimp, f, { at: [2.55, 0, 0], scale: 1.6, yaw: -Math.PI / 2, pose: { open: 0, bob: 0.003 } }); w.shrimp.antennae.visible = false;
  aimJet(w, w.shrimp, f, 1.15, 1);
  const lowK = seg(l, 26, 44); (w.jet.low.material as THREE.MeshBasicMaterial).opacity = 0.16 * lowK * (0.85 + 0.15 * Math.sin(f / 4));
  w.jet.low.position.set(0, 0, BUB_D); w.jet.low.scale.set(0.16 + 0.03 * lowK, 0.16 + 0.03 * lowK, 0.3);
  const bp = alongJet(w.shrimp, BUB_D), r = 0.2 * E.outCubic(seg(l, 46, 112)) + 0.012 * Math.sin(f / 3) * seg(l, 46, 60);
  w.bubble.root.position.copy(bp); setBubble(w.bubble, r, { wobble: 1, f });
  poseMike(w, f, { scale: 0.75, at: [-0.85, 0.75, -1.7], yaw: 0.4, float: true, look: bp, surprise: 0.5 * seg(l, 90, 100) });
  if (l > 92) sparkle(w, f, bp, 0.3, 6, 9, 0.4);
  lightAt(w, bp, { from: v3(2, 7, 5), key: 0.9, rimA: 1.4 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([bp.x + 0.35, 0.6, 2.9 - 0.5 * t], [bp.x + 0.25, bp.y + 0.05, 0], 46), bg: { top: "#2a8fc4", mid: "#0f5a92", low: "#083060" }, vig: 0.34, rays: 0.6 };
};

// 5 · POP! Locked macro: the jet dies away, the bubble squeezes in on itself and vanishes (on "collapses"), and a
// clear ring of pressure spreads out through the water in exaggerated slow motion. No fire, no blast. Mike rocks back.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "floor", "snow", "shrimp", "jet", "bubble", "wave", "sparkles"]);
  placeShrimp(w.shrimp, f, { at: [2.55, 0, 0], scale: 1.6, yaw: -Math.PI / 2, pose: { open: 0, bob: 0.003 } }); w.shrimp.antennae.visible = false;
  aimJet(w, w.shrimp, f, 1.15, 1 - seg(l, 0, 16));
  const c = COLLAPSE5 - 480, bp = alongJet(w.shrimp, BUB_D);
  const r = l < c ? 0.2 * (1 - E.inCubic(seg(l, 6, c))) : 0;
  w.bubble.root.position.copy(bp); setBubble(w.bubble, r, { wobble: 1 - seg(l, 4, 12), f });
  w.wave.root.position.copy(bp); setWave(w.wave, l - c, { speed: 0.032, gap: 9, maxR: 2.6 });
  const R0 = Math.max(0, (l - c) * 0.032), hit = l > c + 36 ? tween(l, c + 36, c + 42, E.outBack) * (1 - 0.6 * tween(l, c + 44, c + 56, E.inOutSine)) : 0;
  poseMike(w, f, { scale: 0.75, at: [-0.85, 0.75, -1.7], yaw: 0.4, float: true, look: bp, lean: -0.3 * hit, surprise: 0.3 + 0.7 * hit,
    arms: { left: { offset: [-0.1, 0.28, 0.08], weight: hit }, right: { offset: [0.1, 0.28, 0.08], weight: hit } } });
  if (l >= c && l < c + 14) sparkle(w, f, bp, 0.12 + R0, 8, 11, 0.4);
  lightAt(w, bp, { from: v3(2, 7, 5), key: 0.9, rimA: 1.4 });
  return { cam: look([bp.x + 0.35, 0.6, 2.4], [bp.x + 0.25, bp.y + 0.05, 0], 46), bg: { top: "#2a8fc4", mid: "#0f5a92", low: "#083060" }, vig: 0.34, rays: 0.6, labels: [
    { at: bp.clone().add(v3(0, Math.min(R0, 0.7) * 0.95, 0)), text: "PRESSURE WAVE", color: "#9feaff", k: seg(l, c + 18, c + 28), dx: 60, dy: -110 },
  ], pills: [SLOWMO(l, 4, 38)] };
};

// 6 · THE SOUND SECRET. Two moments in one shot: (1) the claw shuts, quietly; (2) the bubble it leaves collapses, and
// THAT is the snap. Mike claps his hands to his helmet. Side tracking from the claw to the bubble.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "shrimp", "jet", "bubble", "wave", "sparkles"]);
  const shut = SHUT6 - 592, c = COLLAPSE6 - 592;
  placeShrimp(w.shrimp, f, { at: [0.85, 0, 0], scale: 0.78, yaw: -Math.PI / 2, pose: { open: clawAt(l, [-20, 0], shut, 3), flick: 0.3 * Math.max(0, kick(l, shut)) } });
  const jl = E.outCubic(seg(l, shut + 1, shut + 22)) * 1.05;
  aimJet(w, w.shrimp, f, jl, seg(l, shut + 1, shut + 4) * (1 - seg(l, c - 10, c + 4)));
  const bp = alongJet(w.shrimp, 0.6), r = l < c ? 0.17 * E.outCubic(seg(l, shut + 6, shut + 24)) * (1 - E.inCubic(seg(l, c - 8, c))) : 0;
  w.bubble.root.position.copy(bp); setBubble(w.bubble, r, { wobble: 0.6, f });
  w.wave.root.position.copy(bp); setWave(w.wave, l - c, { speed: 0.045, gap: 7, maxR: 1.9 });
  const cup = tween(l, c + 6, c + 14, E.outBack);
  poseMike(w, f, { at: [-0.35, 0.36, -1.05], yaw: 0.15, float: true, look: l < c ? wp(w.shrimp.palm) : bp, surprise: cup, lift: 0.04 * cup,
    arms: { left: { target: ballAt(f, [-0.35, 0.36, -1.05], true).add(v3(-0.5, 0.18 + 0.04 * cup, 0.12)), weight: cup }, right: { target: ballAt(f, [-0.35, 0.36, -1.05], true).add(v3(0.5, 0.18 + 0.04 * cup, 0.12)), weight: cup } } });
  if (l >= c && l < c + 18) sparkle(w, f, bp, 0.2, 8, 13, 0.45);
  lightAt(w, v3(0, 0.45, 0), { from: v3(2, 8, 5), rimA: 1.3 });
  const t = tween(l, 4, c + 4, E.inOutSine);
  return { cam: look([0.35 - 0.55 * t, 1.08, 3.4], [0.25 - 0.55 * t, 0.56, -0.25], 50), labels: [
    { at: wp(w.shrimp.dactyl), text: "1 · CLAW SHUTS", color: "#ffb347", k: seg(l, shut + 2, shut + 10), dx: 0, dy: -130 },
    { at: bp, text: "2 · BUBBLE POPS: SNAP!", color: "#ffd23f", k: seg(l, c + 2, c + 10), dx: 0, dy: -270 },
  ] };
};

// 7 · A FLASH OF LIGHT. A dark lab: in a glass tank a magnified bubble shrinks in slow motion, and at its collapse (on
// "flash") a tiny pinpoint of light blinks and is gone. Mike watches from behind the glass. Slow push in.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "snow", "tank", "bubble", "wave", "sparkles"]);
  w.tank.root.position.set(0, 0.25, 0); w.tank.root.scale.setScalar(0.6);
  const c = FLASH7 - 704, bp = v3(-0.08, 0.82, 0.03);
  const r = l < c ? 0.22 * (1 - E.inQuad(seg(l, 8, c))) : 0;
  const fl = l >= c ? Math.max(0, 1 - (l - c) / 5) ** 1.5 : 0;
  w.bubble.root.position.copy(bp); setBubble(w.bubble, r, { wobble: 0.5, f, flash: 0.45 * fl });
  w.wave.root.position.copy(bp); setWave(w.wave, l - c, { speed: 0.025, gap: 7, maxR: 0.75, n: 2, k: 0.8 });
  poseMike(w, f, { at: [0.32, 0.25, -1.0], yaw: -0.2, float: true, look: bp, surprise: 0.25 + 0.75 * seg(l, c, c + 6), lean: -0.12 * seg(l, c, c + 6) });
  if (l > c + 2) sparkle(w, f, bp, 0.25, 6, 15, 0.35);
  lightAt(w, bp, { from: v3(1, 6, 5), key: 0.6, rimA: 1.5, rimB: 1.2, fill: 0.55 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.05, 1.05, 3.4 - 0.7 * t], [0.0, 0.72, 0], 50), bg: { top: "#123a6e", mid: "#0a2350", low: "#06122e" }, rays: 0.15, vig: 0.42, exposure: 0.95,
    bloom: { at: bp, k: fl }, labels: [
      { at: bp, text: "TINY, BRIEF FLASH", color: "#fff2a8", k: seg(l, c + 1, c + 8), dx: 0, dy: -230 },
    ], pills: [{ x: 0.5, y: 0.255, text: "MAGNIFIED", color: "#9feaff", k: seg(l, 6, 14), px: 34 }] };
};

// 8 · EXTREME HEAT. A cutaway of the collapsing bubble: as it squeezes, a tiny golden core glows at its centre while the
// water round it stays cool blue. Mike's thermometer shoots up; he gapes. Macro zoom in, then pull back.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "snow", "bubble", "thermo", "sparkles"]);
  const bp = v3(0.32, 1.05, -0.1);
  const sq = E.inOutSine(seg(l, 0, 96)), r = 0.48 - 0.26 * sq + 0.01 * Math.sin(f / 2.5) * sq, heat = E.inOutSine(seg(l, 34, 84));
  w.bubble.root.position.copy(bp); setBubble(w.bubble, r, { heat: heat * (1 + 0.08 * Math.sin(f / 1.7)), wobble: 0.4, f });
  const gape = seg(l, 66, 74);
  poseMike(w, f, { at: [-0.72, 0.38, -0.65], yaw: 0.6, float: true, look: bp, surprise: 0.2 + 0.8 * gape, lean: -0.15 * gape,
    arms: { left: { offset: [-0.02, 0.22, 0.18], weight: tween(l, 4, 18, E.outBack) }, right: { offset: [0.12, 0.3, 0.1], weight: gape } } });
  const th = w.thermo, hl = handOf(w, "left"); th.root.position.copy(hl).add(v3(-0.05, -0.15, 0.06)); th.root.rotation.set(0, 0.4, 0.12); th.root.scale.setScalar(0.6);
  th.level.scale.set(1, 0.15 + 0.82 * E.outCubic(seg(l, 62, 92)), 1);
  if (l > 66) sparkle(w, f, bp, 0.18, 6, 17, 0.35);
  lightAt(w, bp, { from: v3(1, 6, 5), key: 0.7, rimA: 1.5, rimB: 1.1, fill: 0.6 });
  const zin = tween(l, 0, 70, E.inOutSine), zout = tween(l, 84, len, E.inOutSine);
  return { cam: look([-0.05 + 0.15 * zin - 0.15 * zout, 1.0, 3.4 - 0.7 * zin + 0.8 * zout], [-0.05 + 0.2 * zin - 0.2 * zout, 0.88, 0], 48), bg: { top: "#1d6fb0", mid: "#0d3f80", low: "#072656" }, rays: 0.3, vig: 0.36, labels: [
    { at: bp, text: "AT LEAST 5,000 K", color: "#ffb43a", k: seg(l, 66, 76), dx: 40, dy: -260 },
    { at: bp.clone().add(v3(0.5, -0.1, 0)), text: "WATER STAYS COOL", color: "#62b8ff", k: seg(l, 100, 110), dx: -150, dy: 105 },
  ] };
};

// 9 · NATURAL SURVIVAL. Back on the reef: a little crab scuttles toward the burrow; the shrimp snaps (on "stun"), the
// ring rolls over the crab, and it stops still, dizzy stars circling (unhurt). Mike watches from a safe distance. Pan.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "shrimp", "crab", "burrow", "wave", "bubbles", "sparkles"]);
  w.burrow.position.set(0.85, 0, -0.75); w.burrow.rotation.y = -0.3; w.burrow.scale.setScalar(0.85);
  const sn = SNAP9 - 976, k = kick(l, sn), go = tween(l, 70, 112, E.inOutSine);
  placeShrimp(w.shrimp, f, { at: [0.72 - 0.15 * go + 0.02 * k, 0, -0.2 + 0.05 * go], scale: 0.62, yaw: -Math.PI / 2 + 0.3, pose: { open: clawAt(l, [6, 20], sn), flick: 0.5 * Math.max(0, k), walk: l > 70 ? f / 22 : undefined } });
  const mz = muzzleOf(w.shrimp);
  aimJet(w, w.shrimp, f, 0.6 * seg(l, sn, sn + 6), seg(l, sn, sn + 2) * (1 - seg(l, sn + 8, sn + 16)));
  w.wave.root.position.copy(mz); setWave(w.wave, l - sn, { speed: 0.06, gap: 6, maxR: 1.6, n: 3 });
  const walk = tween(l, 0, 32, E.outCubic), stun = tween(l, sn + 6, sn + 12, E.outBack);
  w.crab.root.position.set(-1.25 + 0.85 * walk, 0, 0.05); w.crab.root.rotation.set(0, Math.PI / 2 - 0.25, 0); w.crab.root.scale.setScalar(0.85);
  crabPose(w.crab, f, { walk: l < 32 ? l / 30 : undefined, stun });
  poseMike(w, f, { scale: 0.85, at: [-1.05, 0.55, -1.25], yaw: 0.45, float: true, look: wp(w.crab.body), surprise: 0.35 * stun });
  bubblesAt(w, f, v3(0.6, 0.2, -1.0), 1.6, 3, 14);
  lightAt(w, v3(0, 0.4, 0), { from: v3(2, 9, 5), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.45 + 0.4 * t, 1.1, 3.35], [-0.35 + 0.4 * t, 0.52, -0.2], 46), labels: [
    { at: wp(w.crab.body).add(v3(0, 0.1, 0)), text: "STUNNED, NOT HURT", color: "#7dff9a", k: seg(l, sn + 14, sn + 22), dx: 20, dy: -230 },
  ] };
};

// 10 · NATURE IS INCREDIBLE. The bright reef in sunbeams: Mike gives a thumbs up beside the shrimp, which clicks its
// claw open and shut in a wave; bubbles rise, sparkles. Crane out.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...REEF, "shrimp", "burrow", "bubbles", "sparkles", "fish"]);
  w.burrow.position.set(0.95, 0, -0.85); w.burrow.rotation.y = -0.3; w.burrow.scale.setScalar(0.9);
  placeShrimp(w.shrimp, f, { at: [0.62, 0, 0.3], scale: 0.85, yaw: -Math.PI / 2 + 0.75, pose: { open: 0.35 + 0.3 * Math.sin(l / 5) * seg(l, 20, 30), clawLift: 0.8 * seg(l, 20, 30) } });
  const up = tween(l, 56, 68, E.outBack);
  poseMike(w, f, { at: [-0.42, 0, 0.25], yaw: 0.35, joy: l > 30, lift: 0.05 * Math.max(0, Math.sin((l - 56) / 4)) * seg(l, 56, 60) * (1 - seg(l, 70, 76)),
    look: l < 56 ? wp(w.shrimp.body) : v3(0.2, 1.0, 5),
    arms: { right: { offset: [0.06, 0.4, 0.14], weight: up }, left: { offset: [-0.06, 0.08, 0.14] } } });
  sparkle(w, f, v3(0.05, 1.2, 0), 0.9, 12, 21, 0.6);
  bubblesAt(w, f, v3(0.1, 0.2, -0.4), 3.2, 3.8, 50);
  fishAt(w, f, 1.7, -2.2, 3.0, 0.02);
  lightAt(w, v3(0, 0.6, 0), { from: v3(2, 9, 5), key: 1.05, rimA: 1.3, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0, 1.0 + 0.75 * t, 3.2 + 1.5 * t], [0.0, 0.62 + 0.25 * t, 0], 46), rays: 1.6 };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
// the snap you hear: a crisp click for each claw snap and a soft pop when a bubble collapses, kept comfortable
const SCORE = shrimpScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: SNAP1, kind: "pop", variant: "cork", label: "snap 1" },
  { frame: SHUT3 + 6, kind: "pop", variant: "tiny", label: "claw shuts (slow motion)" },
  { frame: COLLAPSE5, kind: "bubble", variant: "gloop", label: "bubble collapse" },
  { frame: COLLAPSE6, kind: "pop", variant: "cork", label: "the real snap" },
  { frame: FLASH7, kind: "chime", variant: "glint", label: "flash" },
  { frame: SNAP9, kind: "pop", variant: "cork", label: "snap 9" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const shrimp: Film = {
  meta: { title: "The Shrimp That Creates Shock Waves!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 640,
    score: { tempo: BPM, form: "curious meet claw cavitation pop sound flash heat survival finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
