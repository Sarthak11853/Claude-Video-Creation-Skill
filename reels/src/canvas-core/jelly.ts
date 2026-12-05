// THE JELLYFISH THAT CAN REVERSE ITS AGE. A ~52 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike, in his underwater pod, watches a clock run backwards: what if life could restart?
//   Transformation: he meets Turritopsis dohrnii (tinier than a fingernail) and watches it, when stressed,
//                   shrink into a cyst, grow into a polyp, and bud brand-new jellyfish, its cells changing roles.
//   Payoff:         immortal is not invincible (a fish swims by), and the whole cycle turns as a ring.
// The token: the little red-orange stomach, the one thing that carries through every stage.
//
// Clock: the narration (ElevenLabs, voice Jessica; films/jelly/narration.json, baked in jellyVoice.ts)
// is measured first; every cut sits on the 100 bpm grid (a beat = 18 frames) just before its line.
// The animal is enlarged for clarity and its transformation is time-compressed and conceptual.
// Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./jellyVoice";
import { jellyScore } from "./jellyScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, SWAY, type World, type Jelly } from "./jellyWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100, BEAT = 18;
const T = VOICE.timing;
const N = Math.ceil(T.totalFrames / BEAT) * BEAT;                         // 1566: the voice's length, up to the beat
const CUTS = [0, 126, 270, 378, 504, 684, 810, 972, 1188, 1350, N];       // each just before its line, on the grid
const TITLES = ["RESTART YOUR LIFE?", "IMMORTAL JELLYFISH", "JUST 4–5 MM", "WHEN STRESSED", "BACK TO A CYST", "POLYP STAGE", "NEW JELLYFISH", "CELLS CHANGE ROLES", "NOT INVINCIBLE", "WOULD YOU RESET?"];
const TITLE_ACCENT = ["#62f4ff", "#ff7eb6", "#ffd23f", "#ffb347", "#ffb347", "#7dff9a", "#62f4ff", "#ff7eb6", "#ff6a5a", "#ffd23f"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Water = { top?: string; mid?: string; low?: string; rays?: number };
/** open water: bright surface blue at the top fading to the deep, with a glow where the light comes down */
const water = (ctx: Ctx, env: Env, f: number, o: Water = {}) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top ?? "#55d2ee"); g.addColorStop(0.5, o.mid ?? "#1580b8"); g.addColorStop(1, o.low ?? "#0b3f7a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  const rg = ctx.createRadialGradient(env.W * 0.55, -env.H * 0.05, 0, env.W * 0.55, -env.H * 0.05, env.H * 0.6); rg.addColorStop(0, "rgba(230,255,255,0.35)"); rg.addColorStop(1, "rgba(230,255,255,0)");
  ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H);
  ctx.restore();
};
/** light shafts from the surface, swaying slowly, laid over the picture */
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
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(8,30,70,0.74)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };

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
/** a jellyfish beat: a quick squeeze, a slow relax (0 relaxed .. 1 squeezed) */
const pulseAt = (f: number, per = 40, ph = 0) => { const p = (((f + ph) % per) + per) % per / per; return p < 0.28 ? E.inOutSine(p / 0.28) : 1 - E.inOutSine((p - 0.28) / 0.72); };
const placeJelly = (j: Jelly, at: V3, scale: number, f: number, o: { per?: number; ph?: number; contract?: number; tilt?: number } = {}) => {
  const p = pulseAt(f, o.per ?? 40, o.ph ?? 0);
  j.root.visible = true; j.root.position.set(at[0], at[1] + 0.03 * scale * Math.sin(((f + (o.ph ?? 0)) / (o.per ?? 40)) * TAU), at[2]); j.root.scale.setScalar(scale);
  j.root.rotation.set(0.12 * Math.sin(f / 50 + (o.ph ?? 0)), f / 300, (o.tilt ?? 0) + 0.08 * Math.sin(f / 37 + (o.ph ?? 0)));
  j.set(p, o.contract ?? 0);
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
const handOf = (w: World, side: "left" | "right") => { const v = new THREE.Vector3(); w.mike.rig.limbs[`arms.${side}`].end.getWorldPosition(v); return v; };

// ---------------------------------------------------------------- the frame
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => { cam: CamState; exposure?: number; bg?: Water; vig?: number; rays?: number };
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "jellyWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "jellyCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 200));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, ["mike", "floor", "seabed", "snow"]);
  SWAY.t.value = f / FPS;
  w.caustics.offset.set(f * 0.0011, f * 0.0007);
  w.snow.position.set(Math.sin(f / 200) * 0.3, -((f * 0.0025) % 1), 0); w.snow.rotation.y = f * 0.0004;
  w.jelly.body.scale.setScalar(1); w.jelly.root.rotation.set(0, 0, 0);
  for (const m of w.props.clockMats) (m as THREE.MeshBasicMaterial).opacity = (m as THREE.MeshBasicMaterial).blending === THREE.AdditiveBlending ? 0.35 : 1;
  const out = fn(w, f, local, cam, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, env.H * 0.06, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  water(ctx, env, f, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  rays(ctx, env, f, out.rays ?? 1);
  vignette(ctx, env, out.vig ?? 0.26, "#04163a");
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · RESTART YOUR LIFE? Mike in his glass pod watches a glowing clock run backwards beside a tiny
// jellyfish; then the clock dissolves into sparkles. Slow dolly in.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "pod", "clock", "jelly", "sparkles", "bubbles"]);
  const pod = w.props.pod; pod.position.set(-0.42, 0.85 + 0.05 * Math.sin(l / 18), 0.55); pod.rotation.set(0, 0.45, 0.04 * Math.sin(l / 23));
  poseMike(w, f, { scale: 0.82, at: [pod.position.x, pod.position.y + 0.05, pod.position.z], yaw: 0.45, surprise: tween(l, 20, 32, E.outBack), look: v3(0.7, 1.6, -0.4), arms: { right: { offset: [0.12, 0.18, 0.16], weight: tween(l, 24, 36, E.outBack) } } });
  const ck = w.props.clock, gone = tween(l, 82, 110, E.inOutSine);
  ck.position.set(0.7, 1.72, -0.4); ck.rotation.set(0, -0.3, 0.05 * Math.sin(l / 15)); ck.scale.setScalar(0.55 * E.outBack(seg(l, 2, 16)) * (1 + 0.4 * gone));
  w.props.hourHand.rotation.z = -TAU * 10 / 12 + l * 0.012; w.props.minuteHand.rotation.z = l * 0.11 * TAU / 6;          // both hands run backwards (counterclockwise)
  for (const m of w.props.clockMats) (m as THREE.MeshBasicMaterial).opacity *= 1 - gone;
  ck.visible = gone < 0.99;
  if (l > 70) sparkle(w, f, v3(0.7, 1.72, -0.4), 0.5, 12, 3, Math.min(1, (l - 70) / 15));
  placeJelly(w.jelly, [0.75, 1.0, -0.15], 0.24, f);
  bubblesAt(w, f, v3(-0.6, 0.2, 0.4), 2.5, 3.2, 20);
  lightAt(w, v3(0, 0.8, 0), { from: v3(2, 9, 4) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0, 1.3, 4.5 - 0.9 * t], [0.0, 1.15, 0], 46) };
};

// 2 · IMMORTAL JELLYFISH. Close on a clear, bell-shaped Turritopsis with its red-orange stomach and a
// fringe of fine tentacles, pulsing in blue water; Mike watches through a magnifier. Macro push in.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "jelly", "magnifier", "sparkles", "bubbles"]);
  placeJelly(w.jelly, [0.3, 1.5, 0], 1.25, f, { per: 42 });
  const lift = tween(l, 6, 22, E.outBack);
  poseMike(w, f, { scale: 1, at: [-0.95, 0, 0.95], yaw: 0.55, look: v3(0.3, 1.5, 0), surprise: 0.3, arms: { right: { offset: [0.04, 0.3, 0.2], weight: lift } } });
  const mg = w.props.magnifier, h = handOf(w, "right"); mg.position.copy(h).add(v3(0, -0.08, 0.02)); mg.rotation.set(0, 0.55, -0.15); mg.scale.setScalar(1.1);
  sparkle(w, f, v3(0.3, 1.6, 0), 0.9, 8, 5, 0.7);
  bubblesAt(w, f, v3(0.5, 0.2, -0.6), 3, 3.5, 24);
  lightAt(w, v3(0.2, 1.2, 0), { from: v3(2, 9, 5), rimA: 1.3 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.05 + 0.1 * t, 1.35, 4.6 - 1.2 * t], [0.0 + 0.1 * t, 1.22, 0], 46) };
};

// 3 · JUST 4–5 MM. A stylised fingertip for scale: the jellyfish floats beside the nail, much smaller
// than it; Mike holds up his magnifying glass. Gentle pan.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "jelly", "magnifier", "finger", "sparkles"]);
  const fg = w.props.finger; fg.position.set(0.5, 1.0, -0.45); fg.rotation.set(0.05, -0.15, 0.04); fg.scale.setScalar(0.62);
  placeJelly(w.jelly, [-0.12, 1.12, -0.25], 0.16, f, { per: 34 });
  const up = tween(l, 4, 18, E.outBack);
  poseMike(w, f, { scale: 1, at: [-0.9, 0, 0.75], yaw: 0.5, look: v3(-0.12, 1.1, -0.25), arms: { right: { offset: [0.06, 0.34, 0.24], weight: up } } });
  const mg = w.props.magnifier, h = handOf(w, "right"); mg.position.copy(h).add(v3(0, -0.08, 0.02)); mg.rotation.set(0, 0.6, -0.2); mg.scale.setScalar(1.05);
  sparkle(w, f, v3(-0.12, 1.15, -0.2), 0.22, 5, 7, 0.45);
  lightAt(w, v3(0, 1, 0), { from: v3(2, 8, 5) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.45 + 0.7 * t, 1.25, 3.4], [-0.35 + 0.6 * t, 1.02, -0.2], 44) };
};

// 4 · WHEN STRESSED. An adult jellyfish pulses slowly in a sparse, dimmer patch of sea; Mike watches,
// worried. No wounds, nothing violent. Slow tracking.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "snow", "jelly"]);
  const t = tween(l, 0, len, E.inOutSine), x = 0.65 - 0.6 * t;
  placeJelly(w.jelly, [x, 1.55, -0.3], 0.95, f, { per: 64, tilt: 0.12 });
  (w.jelly.bell.material as THREE.MeshPhysicalMaterial).color.set("#c4dbe6");
  poseMike(w, f, { scale: 1, at: [-0.95, 0, 0.8], yaw: 0.5, tilt: 0.16 * tween(l, 10, 30, E.inOutSine), lean: 0.06, surprise: -0.15, look: v3(x, 1.5, -0.3),
    arms: { left: { offset: [0.12, 0.2, 0.14], weight: tween(l, 14, 30, E.inOutSine) } } });
  lightAt(w, v3(0, 1, 0), { from: v3(2, 9, 4), key: 0.7, rimA: 0.9, rimB: 0.5, fill: 0.8 });
  return { cam: look([0.1 - 0.35 * t, 1.3, 4.2], [0.0 - 0.3 * t, 1.18, 0], 48), exposure: 0.92, bg: { top: "#3a9fc4", mid: "#0f5f95", low: "#08305f" }, rays: 0.5, vig: 0.34 };
};

// 5 · BACK TO A CYST. Time-compressed: the bell collapses, the tentacles draw in, and the jellyfish
// sinks and settles on a rock as a tiny round cyst. A steady macro close-up.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["floor", "seabed", "snow", "jelly", "rock", "cyst", "sparkles"]);
  w.rock.position.set(0, 0.05, 0);
  const c = tween(l, 14, 120, E.inOutSine), fade = seg(l, 112, 138), settle = tween(l, 100, 140, E.outCubic);
  placeJelly(w.jelly, [0, 1.35 - 0.8 * c, 0.02], 0.85, f, { per: 40 + 40 * c, contract: c });
  w.jelly.body.scale.setScalar(Math.max(0.001, 1 - fade));
  w.cyst.visible = l > 104; w.cyst.position.set(0, 0.5 + 0.12 * (1 - settle), 0.02); w.cyst.scale.setScalar(1.3 * E.outBack(seg(l, 104, 132))); w.cyst.rotation.set(0, l / 90, 0.1);
  if (l > 100 && l < 160) sparkle(w, f, v3(0, 0.6, 0.05), 0.35, 8, 11, 0.6);
  lightAt(w, v3(0, 0.6, 0), { from: v3(1.5, 8, 4), rimA: 1.3 });
  return { cam: look([0.15, 0.95, 2.9], [0, 0.82, 0], 42), rays: 0.8 };
};

// 6 · POLYP STAGE. Time-lapse: from the cyst on the rock a branching stalk grows, each branch tipped
// with a little feeding polyp; Mike points in wonder. Slow tilt up.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "rock", "cyst", "polyp", "sparkles"]);
  w.rock.position.set(0, 0.05, 0);
  const g = tween(l, 6, 112, E.inOutSine);
  w.cyst.visible = true; w.cyst.position.set(0, 0.48, 0.02); w.cyst.scale.setScalar(1.3 * (1 - 0.45 * g));
  w.polyp.root.position.set(0, 0.5, 0.02); w.polyp.root.scale.setScalar(1.05); w.polyp.root.rotation.y = 0.3; w.polyp.set(g);
  const point = tween(l, 18, 32, E.outBack);
  poseMike(w, f, { scale: 1, at: [-0.95, 0, 0.75], yaw: 0.55, joy: l > 60, surprise: 0.4 * point, look: v3(0, 0.6 + 0.8 * g, 0), arms: { right: { target: v3(-0.45, 0.95, 0.4), weight: point } } });
  if (g > 0.85) sparkle(w, f, v3(0, 1.1, 0), 0.6, 8, 13, 0.6);
  lightAt(w, v3(0, 0.8, 0), { from: v3(2, 9, 4) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.15, 0.85 + 0.35 * t, 3.4], [-0.15, 0.7 + 0.45 * t, 0], 46) };
};

// 7 · NEW JELLYFISH. The polyp colony buds tiny new medusae, clear bells with fine tentacles, which
// let go and drift upward. The camera follows them up.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "rock", "polyp", "minis", "sparkles", "bubbles"]);
  w.rock.position.set(0, 0.05, 0);
  w.polyp.root.position.set(0, 0.5, 0.02); w.polyp.root.scale.setScalar(1.05); w.polyp.root.rotation.y = 0.3; w.polyp.set(1);
  w.polyp.root.updateMatrixWorld(true);
  w.minis.forEach((j, k) => {
    const tb = 6 + k * 20, age = l - tb, tip = new THREE.Vector3(); w.polyp.tips[(k % 5) + 1].getWorldPosition(tip);
    if (age < 0) { j.root.visible = false; return; }
    const grow = E.outBack(seg(age, 0, 14)), rise = Math.max(0, age - 14);
    placeJelly(j, [tip.x + Math.sin(rise / 20 + k) * 0.12 * Math.min(1, rise / 20), tip.y + 0.08 + rise * 0.014, tip.z + 0.05], 0.2 * grow, f, { per: 26 + k * 3, ph: k * 9 });
  });
  poseMike(w, f, { scale: 1, at: [-1.0, 0, 0.7], yaw: 0.5, joy: l > 40, look: v3(0, 1.2 + l * 0.008, 0), lift: Math.max(0, Math.sin(l / 6)) * 0.03 * seg(l, 40, 60),
    arms: { left: { offset: [-0.08, 0.4, 0.06], weight: tween(l, 40, 52, E.outBack) }, right: { offset: [0.08, 0.4, 0.06], weight: tween(l, 40, 52, E.outBack) } } });
  bubblesAt(w, f, v3(0.1, 0.4, 0), 1.6, 3.4, 30);
  lightAt(w, v3(0, 1, 0), { from: v3(2, 9, 4), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1, 1.0 + 1.0 * t, 3.6], [-0.1, 0.85 + 1.15 * t, 0], 48) };
};

// 8 · CELLS CHANGE ROLES. A stylised view inside: glowing cells regroup from a loose cluster into a
// ring, then into two layers, changing colour (their job) as they go. Mike watches. Smooth orbit.
const PATTERNS = (s: number[], i: number, n: number): [THREE.Vector3, THREE.Vector3, THREE.Vector3] => {
  const [a, b, c] = s, u = a * 2 - 1, th = b * TAU, rr = Math.cbrt(c) * 0.75;
  const cluster = v3(Math.sqrt(1 - u * u) * Math.cos(th) * rr, u * rr, Math.sqrt(1 - u * u) * Math.sin(th) * rr * 0.7);
  const ringA = (i / n) * TAU * 2, ring = v3(Math.cos(ringA) * (0.72 + (i % 2) * 0.16), Math.sin(ringA) * (0.72 + (i % 2) * 0.16), (i % 3 - 1) * 0.08);
  const col = i % 14, row = Math.floor(i / 14) % 5, layer = i % 2, sheet = v3((col - 6.5) * 0.13, (row - 2) * 0.13 + (layer ? 0.42 : -0.42) * 0.9, (layer ? -0.1 : 0.1));
  return [cluster, ring, sheet];
};
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "snow", "cells", "sparkles"]);
  const cm = w.props.cells.mesh, seeds = w.props.cells.seeds, n = seeds.length, m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color(), center = v3(0.35, 1.45, 0);
  const C1 = new THREE.Color("#5ff2ff"), C2a = new THREE.Color("#ff7eb6"), C3a = new THREE.Color("#ffd23f"), C3b = new THREE.Color("#7dff9a");
  cm.visible = true;
  for (let i = 0; i < n; i++) {
    const sd = seeds[i], [A, Bp, Cp] = PATTERNS(sd, i, n), st = sd[3] * 18;
    const k1 = E.inOutCubic(seg(l, 40 + st, 80 + st)), k2 = E.inOutCubic(seg(l, 118 + st, 158 + st));
    pos.copy(A).lerp(Bp, k1).lerp(Cp, k2);
    pos.x += Math.sin(l / 17 + i) * 0.015; pos.y += Math.cos(l / 13 + i * 2) * 0.015; pos.add(center);
    const wob = 1 + 0.08 * Math.sin(l / 9 + i * 1.3); s.set(wob, 1 / wob, 1).multiplyScalar(seg(l, sd[4] * 10, sd[4] * 10 + 10) * (0.85 + 0.3 * sd[5]));
    m.compose(pos, q, s); cm.setMatrixAt(i, m);
    col.copy(C1).lerp(i % 2 ? C2a : C1, k1).lerp(i % 2 ? C3a : C3b, k2); cm.setColorAt(i, col);
  }
  cm.instanceMatrix.needsUpdate = true; if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
  poseMike(w, f, { scale: 0.95, at: [-1.15, 0.25, 0.85], yaw: 0.55, float: true, surprise: 0.3, look: center, joy: l > 170 });
  sparkle(w, f, center, 0.9, 10, 17, 0.6);
  lightAt(w, center, { from: v3(2, 6, 5), key: 0.9, rimA: 1.4, rimB: 1.2 });
  const a = -0.45 + 0.8 * tween(l, 0, len, E.inOutSine), R = 3.9;
  return { cam: look([center.x + Math.sin(a) * R - 0.3, 1.5, Math.cos(a) * R], [0.0, 1.25, 0], 50), bg: { top: "#123a6e", mid: "#0a2350", low: "#06122e" }, rays: 0.25, vig: 0.4 };
};

// 9 · NOT INVINCIBLE. A curious fish swims right past the tiny jellyfish; Mike raises a hand: careful!
// Nothing is attacked. Gentle pullback.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "jelly", "fish", "bubbles"]);
  placeJelly(w.jelly, [0.35, 1.45, 0.05], 0.45, f, { per: 32 });
  const fx = 3.4 - 6.8 * tween(l, 8, 140, E.inOutSine), fish = w.props.fish;
  fish.position.set(fx, 1.62 + 0.1 * Math.sin(l / 9), -0.75); fish.rotation.set(0, 0.15 * Math.sin(l / 11), 0.05 * Math.sin(l / 7)); fish.scale.setScalar(0.9);
  w.props.tail.rotation.y = Math.sin(l / 2.6) * 0.55;
  const warn = tween(l, 14, 26, E.outBack);
  poseMike(w, f, { scale: 1, at: [-0.85, 0, 0.9], yaw: 0.35, surprise: 0.5 * warn, tilt: -0.08 * warn, look: v3(fx, 1.6, -0.75), arms: { right: { offset: [0.06, 0.4, 0.2], weight: warn } } });
  bubblesAt(w, f, v3(fx + 0.4, 1.4, -0.75), 0.4, 1.2, 10);
  lightAt(w, v3(0, 1, 0), { from: v3(2, 9, 4) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.05, 1.25 + 0.1 * t, 3.5 + 1.3 * t], [0.0, 1.2, 0], 48) };
};

// 10 · WOULD YOU RESET? Mike smiles beside a turning ring of the life cycle: medusa, cyst, polyp, new
// medusa, with colourful particles rising. He waves. A slow heroic orbit.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "cycle", "cycleRing", "sparkles", "bubbles"]);
  const c = v3(0.3, 1.62, -0.35), R = 0.85, pop = (k: number) => E.outBack(seg(l, 6 + k * 8, 20 + k * 8));
  const ring = w.props.cycleRing; ring.position.copy(c); ring.scale.setScalar(R * E.outBack(seg(l, 0, 16))); ring.rotation.set(0, 0, -l * 0.004);
  const cy = w.cycle;
  placeJelly(cy.jelly, [c.x, c.y + R - 0.08, c.z], 0.36 * pop(0), f, { per: 40 });
  cy.rock.position.set(c.x + R, c.y - 0.12, c.z); cy.rock.scale.set(0.9 * pop(1), 0.45 * pop(1), 0.8 * pop(1));
  cy.cyst.position.set(c.x + R, c.y + 0.06, c.z + 0.02); cy.cyst.scale.setScalar(1.2 * pop(1)); cy.cyst.rotation.y = l / 60;
  cy.polyp.root.position.set(c.x, c.y - R - 0.22, c.z); cy.polyp.root.scale.setScalar(0.45 * pop(2)); cy.polyp.set(1); cy.polyp.root.rotation.y = l / 80;
  placeJelly(cy.baby, [c.x - R, c.y - 0.02, c.z], 0.22 * pop(3), f, { per: 28, ph: 11 });
  const waveW = tween(l, 60, 72, E.outBack), wave = Math.sin(l / 3.2) * 0.1;
  poseMike(w, f, { scale: 1, at: [-0.8, 0, 0.75], yaw: 0.35, joy: true, look: l < 60 ? c : v3(-0.9, 1.0, 5),
    arms: { right: { offset: [0.08 + wave, 0.4, 0.08], weight: waveW }, left: { offset: [-0.06, 0.1, 0.16] } } });
  sparkle(w, f, c, 1.2, 16, 19);
  bubblesAt(w, f, v3(0.2, 0.3, -0.3), 3.2, 3.6, 50);
  lightAt(w, c, { from: v3(2, 9, 5), key: 1.05, rimA: 1.3, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.2 + 0.35 * t, Rc = 4.1;
  return { cam: look([Math.sin(a) * Rc, 1.05 + 0.3 * t, Math.cos(a) * Rc], [0.0, 1.25, -0.1], 50) };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(jellyScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const jelly: Film = {
  meta: { title: "The Jellyfish That Can Reverse Its Age", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 330,
    score: { tempo: BPM, form: "curious meet stressed cyst polyp medusae cells predators finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
void rand;
