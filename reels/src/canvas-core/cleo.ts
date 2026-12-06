// CLEOPATRA WAS CLOSER TO THE MOON LANDING THAN THE GREAT PYRAMID! A ~62 s vertical (9:16) 3D cartoon
// explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike stands between a golden pyramid and a lunar lander and wonders which was closer to
//                   Cleopatra.
//   Transformation: the Great Pyramid rises around 2560 BCE and ages for centuries; Cleopatra is born in
//                   Ptolemaic Alexandria about 2,500 years later and dies in 30 BCE; history races forward to
//                   Apollo 11 landing on the Moon in 1969, only 1,998 years after her.
//   Payoff:         at true proportion the gold ribbon (pyramid to Cleopatra) is longer than the blue one
//                   (Cleopatra to the Moon); Mike celebrates between the pyramid and the Moon.
// The token: the golden pyramid and the lander, first as miniatures, then as the timeline's end points.
//
// Clock: the narration (ElevenLabs, voice Jessica; films/cleo/narration.json, baked in cleoVoice.ts) is
// measured first; every cut sits on the 105.9 bpm grid (a beat = 17 frames) between two lines.
// The people and places are illustrative reconstructions, not portraits. Nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./cleoVoice";
import { cleoScore } from "./cleoScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, haul, showOnly, type World } from "./cleoWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1870;                                                                  // 110 beats: the voice (1799) and a button
const CUTS = [0, 187, 357, 493, 731, 935, 1054, 1241, 1428, 1598, N];          // each between two lines, on the grid
const TITLES = ["PYRAMIDS OR MOON?", "2560 BCE", "CENTURIES PASS", "69 BCE", "30 BCE", "FAST FORWARD", "JULY 20, 1969", "1,998 YEARS", "OVER 500 YEARS CLOSER", "HISTORY IS WILD!"];
const TITLE_ACCENT = ["#ffd23f", "#ffb347", "#ffd23f", "#ffcf5a", "#ff9ad6", "#62f4ff", "#9fd8ff", "#62f4ff", "#ffd23f", "#ffd23f"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const KHUFU = new THREE.Vector3(0, 0, -12), KS = 10, KH = 1.27 * KS;           // the Great Pyramid: half base 10, height 12.7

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
const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHexString();
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.78;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) { let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j; lines = [text.slice(0, best), text.slice(best + 1)]; }
  let px = 100; ctx.font = FONT(px, 800);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { px = Math.floor((px * maxW) / widest); ctx.font = FONT(px, 800); }
  const lh = px * 1.08, cx = env.W * 0.47, cy = env.H * 0.18 - ((lines.length - 1) * lh) / 2;
  ctx.translate(cx, cy); ctx.rotate(-0.03 + wob); ctx.scale(k, k);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  lines.forEach((l, j) => {
    const y = j * lh;
    ctx.fillStyle = "rgba(5,6,30,0.6)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#2a1a4a"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(30,18,60,0.74)", font: (px: number) => FONT(px, 700), home: [0.47, 0.72] as [number, number] };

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
type CleoOpts = { at: V3; yaw?: number; look?: THREE.Vector3; arms?: Record<string, LimbPose>; lean?: number; tilt?: number };
const poseCleo = (w: World, f: number, o: CleoOpts) => {
  const c = w.cleo, breathe = Math.sin(f / 26) * 0.006;
  pose(c.rig, { at: o.at, yaw: o.yaw ?? 0, lift: breathe, lean: o.lean ?? 0, tilt: o.tilt ?? 0, arms: o.arms ?? {}, ...(o.look ? { look: { target: o.look, amount: 0.7 } } : {}) });
  const b = blinkAt(f, 4), lid = 0.22 + 0.62 * b; c.lidL.scale.y = lid; c.lidR.scale.y = lid; c.smile.visible = false;
  c.ribbons.forEach((r, i) => { r.rotation.x = 0.25 + 0.06 * Math.sin(f / 21 + i); });
};
const lightAt = (w: World, focus: THREE.Vector3, o: { key?: number; rimA?: number; rimB?: number; fill?: number; from?: THREE.Vector3; keyColor?: string; fillSky?: string; fillGround?: string; rimAColor?: string; rimBColor?: string } = {}) => {
  w.key.position.copy(o.from ?? focus.clone().add(v3(5, 6, 6))); w.key.target.position.copy(focus); w.key.intensity = 2.8 * (o.key ?? 1); w.key.color.set(o.keyColor ?? "#fff3d6");
  w.rimA.position.copy(focus).add(v3(-6, 3, -6)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.4 * (o.rimA ?? 1); w.rimA.color.set(o.rimAColor ?? "#5ff2ff");
  w.rimB.position.copy(focus).add(v3(6, 2, -6)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.6 * (o.rimB ?? 1); w.rimB.color.set(o.rimBColor ?? "#ff9ad6");
  w.fill.intensity = 0.75 * (o.fill ?? 1); w.fill.color.set(o.fillSky ?? "#9fe6ff"); w.fill.groundColor.set(o.fillGround ?? "#24406e");
};
const fog = (w: World, color: string, near: number, far: number) => { w.fog.color.set(color); w.fog.near = near; w.fog.far = far; };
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
const khufu = (w: World, built: number, cased: number) => { const p = w.pyramid; p.root.position.copy(KHUFU); p.root.scale.setScalar(KS); p.root.rotation.set(0, 0, 0); p.set(built, cased); };
const NIGHT: Bg = { top: "#1d1850", mid: "#2a2470", low: "#0e0c2e", glow: "rgba(255,210,120,0.18)" };

// ---------------------------------------------------------------- the frame
type ShotFn = (w: World, f: number, local: number, len: number) => { cam: CamState; exposure?: number; bg: Bg; vig?: number };
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "cleoWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "cleoCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, ["mike"]);
  w.props.lander.flame.visible = false; w.props.lander.root.rotation.set(0, 0, 0);
  for (const s of w.props.sparkles.children) s.visible = false;
  w.desert.nileMat.color.set("#4fa64a"); w.desert.ledge.scale.set(1, 1, 1); w.props.question.visible = true;
  w.stars.rotation.set(0, 0, 0); (w.stars.material as THREE.PointsMaterial).opacity = 0.9; (w.stars.material as THREE.PointsMaterial).color.set("#ffffff");
  const out = fn(w, f, local, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, env.H * 0.06, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  backdrop(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.26, "#120a30");
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · PYRAMIDS OR MOON? On a round stage Mike stands between a miniature golden pyramid and a silver lunar
// lander, looks from one to the other, scratches his head; a glowing question mark pops up. Slow dolly in.
const s1: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "studio", "stars", "goldPyr", "lander", "question", "sparkles"]);
  fog(w, "#2a2470", 10, 60);
  const gp = w.props.goldPyr; gp.position.set(-1.12, 0.06, -0.1); gp.scale.setScalar(0.48); gp.rotation.y = 0.5 + l * 0.004;
  const lm = w.props.lander.root; lm.position.set(1.1, 0.06, -0.15); lm.scale.setScalar(0.34); lm.rotation.y = -0.45 - l * 0.003;
  const q = w.props.question, pop = E.outBack(seg(l, 64, 82));
  q.position.set(0.05, 1.42 + 0.04 * Math.sin(l / 10), 0.35); q.scale.setScalar(Math.max(0.001, 0.55 * pop)); q.rotation.set(0, 0.25 * Math.sin(l / 24), 0.08 * Math.sin(l / 15)); q.visible = pop > 0.01;
  const lookAt = l < 30 ? v3(-1.12, 0.4, -0.1) : l < 60 ? v3(1.1, 0.5, -0.15) : l < 110 ? v3(0.05, 1.5, 0.6) : (Math.floor(l / 26) % 2 ? v3(-1.12, 0.4, -0.1) : v3(1.1, 0.5, -0.15));
  const scratch = tween(l, 70, 84, E.outBack) * (1 - tween(l, 150, 166, E.inOutSine));
  poseMike(w, f, { scale: 0.95, at: [0, 0.06, 0.45], yaw: l < 30 ? -0.35 : l < 60 ? 0.35 : 0, tilt: 0.14 * Math.sin(l / 18) * tween(l, 60, 80), look: lookAt, surprise: 0.25 * pop,
    arms: { right: { offset: [0.02 + 0.03 * Math.sin(l / 3), 0.42, 0.06], weight: scratch }, left: { offset: [-0.06, 0.12, 0.12], weight: tween(l, 90, 110, E.inOutSine) } } });
  if (pop > 0.2) sparkle(w, f, v3(0.05, 1.45, 0.35), 0.6, 10, 3, pop * 0.7);
  lightAt(w, v3(0, 0.8, 0), { from: v3(3, 8, 6), keyColor: "#ffe8c0", rimA: 1.3, rimB: 1.3, rimAColor: "#ffcf5a", rimBColor: "#62c8ff" });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0, 1.25, 5.6 - 1.2 * t], [0, 1.02, 0], 52), bg: { top: "#3a2f7a", mid: "#2a2470", low: "#100c30", glow: "rgba(255,200,120,0.3)" }, vig: 0.3 };
};

// 2 · 2560 BCE. An Old Kingdom building site in a stylised time lapse: haulers in linen kilts drag a block
// on a sledge toward a mud-brick ramp while one pours water before the runners; the pyramid climbs course by
// course, then its white casing rises and the gold capstone lands. Mike watches. Crane up.
const s2: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "desert", "pyramid", "site", "sun"]);
  fog(w, "#f0c98e", 30, 140);
  const built = 0.32 + 0.68 * tween(l, 0, len * 0.72, E.inOutSine), cased = tween(l, len * 0.66, len - 6, E.inOutSine);
  khufu(w, built, cased);
  const S = w.site, hTop = Math.min(built, 0.97) * KH, zFace = KHUFU.z + KS * (1 - hTop / KH) + 0.4, zFoot = 9;
  const rampLen = Math.hypot(hTop, zFoot - zFace), ang = Math.atan2(hTop, zFoot - zFace), rampK = 1 - tween(l, len * 0.62, len * 0.8, E.inOutSine);
  S.ramp.visible = rampK > 0.01; S.ramp.scale.set(2.2, 1.2, rampLen / 8 * rampK + 0.001); S.ramp.rotation.set(ang, 0, 0);
  S.ramp.position.set(3.2, hTop / 2 * rampK, zFoot - (zFoot - zFace) / 2 * rampK - (1 - rampK) * 0.5 * (zFoot - zFace));
  S.blocks.position.set(-4, 0, 5);
  const sx = 3.2, sz = 13.6 - 1.5 * tween(l, 0, len), ph = l / 9;
  S.sledge.position.set(sx, 0, sz); S.sledge.rotation.y = 0;
  S.haulers.forEach((hw, k) => { const col = k % 2 ? 1 : -1, row = Math.floor(k / 2); hw.root.position.set(sx + 0.45 * col, 0, sz - 1.3 - row * 0.85); hw.root.rotation.y = Math.PI; haul(hw, ph + k * 0.37); });
  const pr = S.pourer; pr.root.position.set(sx - 0.65, 0, sz - 0.75); pr.root.rotation.y = Math.PI * 0.75; haul(pr, 0, 0.1); pr.legL.rotation.x = 0; pr.legR.rotation.x = 0; pr.armR.rotation.x = -1.6 + 0.2 * Math.sin(l / 8); pr.armL.rotation.x = -0.4;
  w.sun.position.set(40, 60, -120);
  poseMike(w, f, { scale: 1.05, at: [5.0, 0, 16.4], yaw: -0.6, look: l < len * 0.55 ? v3(sx, 1, sz - 2) : v3(KHUFU.x, KH * 0.8, KHUFU.z), surprise: 0.5 * tween(l, len * 0.6, len * 0.7, E.outBack), joy: l > len * 0.85,
    arms: { left: { offset: [-0.06, 0.32, 0.1], weight: tween(l, len * 0.7, len * 0.8, E.outBack) } } });
  lightAt(w, v3(3, 1, 12), { from: v3(12, 14, 20), keyColor: "#ffe2b0", key: 1.05, rimA: 0.6, rimB: 1.0, fill: 1.1, fillSky: "#ffe6bf", fillGround: "#8a6a48", rimAColor: "#ffd9a0", rimBColor: "#ffb070" });
  w.key.shadow.camera.updateProjectionMatrix();
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([7.0 - 1.2 * t, 1.5 + 3.2 * t, 21.5 + 2 * t], [2.8 - 2.4 * t, 1.3 + 4.4 * t, 10 - 10 * t], 58), bg: { top: "#79b4e8", mid: "#f6d29a", low: "#f3a866", glow: "rgba(255,245,200,0.7)", gx: 0.75, gy: 0.1 }, vig: 0.18, exposure: 1.02 };
};

// 3 · CENTURIES PASS. From a rocky overlook across the Nile, Mike watches the finished Great Pyramid while
// days and nights race past: the sun arcs over, stars wheel, the river floods, greens and ripens (Egypt's
// three seasons), and Khafre's and Menkaure's pyramids now stand beside it. Gentle push forward.
const DAY: Bg = { top: "#6fb0ea", mid: "#bfe0f2", low: "#f3d6a0", glow: "rgba(255,250,220,0.6)" };
const DUSK: Bg = { top: "#3a3a8a", mid: "#e88a6a", low: "#ffc07a", glow: "rgba(255,180,120,0.6)" };
const s3: ShotFn = (w, f, l, len) => {
  const cyc = (l / len) * 3 + 0.18, ph = cyc % 1, sunA = ph * TAU, day = Math.max(0, Math.sin(sunA)), dusk = Math.max(0, 1 - Math.abs(Math.sin(sunA)) * 3.2) * (Math.cos(sunA) > -2 ? 1 : 0);
  showOnly(w, ["mike", "desert", "others", "nile", "ledge", "pyramid", "sun", ...(day < 0.25 ? (["stars"] as const) : [])]);
  fog(w, mix("#2a2a60", "#f1d7a8", day), 40, 180);
  khufu(w, 1, 1);
  w.sun.position.set(Math.cos(sunA) * 120, Math.sin(sunA) * 90 - 6, -150); w.sun.visible = Math.sin(sunA) > -0.08;
  w.stars.rotation.z = l * 0.01; (w.stars.material as THREE.PointsMaterial).opacity = 0.95 * Math.max(0, 1 - day * 4);
  // the seasons: flood (blue), growth (green), harvest (gold)
  const season = (l / len) * 3 % 3, cols = ["#4d9ed0", "#4fa64a", "#d9b24a"], si = Math.floor(season), sf = E.inOutSine(seg(season - si, 0.6, 1));
  w.desert.nileMat.color.set(mix(cols[si], cols[(si + 1) % 3], sf));
  const ledge = w.desert.ledge; ledge.position.set(5.4, -0.12, 13.3); ledge.rotation.y = -0.3; ledge.scale.set(0.7, 0.5, 0.6);
  poseMike(w, f, { scale: 1, at: [5.2, 0.13, 13.4], yaw: Math.PI + 0.45, look: v3(KHUFU.x, KH * 0.7, KHUFU.z), tilt: 0.05 * Math.sin(l / 20), joy: l > len * 0.6 });
  const keyCol = mix("#7f8cff", mix("#ffb070", "#fff0d0", day * 1.5), Math.min(1, day * 3 + dusk));
  lightAt(w, v3(0, 3, -4), { from: v3(Math.cos(sunA) * 40, Math.max(4, Math.sin(sunA) * 40), -10), keyColor: keyCol, key: 0.35 + 0.8 * Math.min(1, day * 2), rimA: 0.5, rimB: 0.8, fill: 0.5 + 0.7 * day, fillSky: mix("#3a4a9a", "#ffe8c8", day), fillGround: "#6b5a48", rimAColor: "#9fb8ff", rimBColor: "#ffb070" });
  const bg = day > 0.3 ? DAY : { top: mix(NIGHT.top, DUSK.top, dusk), mid: mix(NIGHT.mid, DUSK.mid, dusk), low: mix(NIGHT.low, DUSK.low, dusk), glow: dusk > 0.3 ? DUSK.glow : NIGHT.glow };
  const blend = Math.min(1, day / 0.3);
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([8.6 - 0.6 * t, 1.7, 21.0 - 1.4 * t], [0.0, 3.0, -6], 56), bg: { top: mix(bg.top, DAY.top, blend), mid: mix(bg.mid, DAY.mid, blend), low: mix(bg.low, DAY.low, blend), glow: blend > 0.5 ? DAY.glow : bg.glow, gx: 0.5 + 0.4 * Math.cos(sunA), gy: 0.35 - 0.3 * Math.sin(sunA) }, vig: 0.22, exposure: 0.9 + 0.12 * day };
};

// 4 · 69 BCE. A golden time portal glows in the palace of Ptolemaic Alexandria; Mike hops out of it into a
// colonnade with floral capitals and linen curtains; a gilded cradle shines in the middle and the Pharos
// burns across the harbour. Smooth tracking out of the portal.
const s4: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "alex", "portal", "cradle", "sparkles"]);
  fog(w, "#f6d7a8", 14, 70);
  const po = w.props.portal; po.root.position.set(-1.35, 1.35, -0.6); po.root.rotation.set(0, 0.2, l * 0.01); po.set(1.15 * (1 - 0.15 * tween(l, len - 40, len)), f / FPS);
  const cr = w.props.cradle; cr.position.set(0.85, 0, -0.85); cr.rotation.y = -0.5 + 0.06 * Math.sin(l / 30); cr.scale.setScalar(0.95);
  w.alex.curtains.forEach((c, k) => { const g = c.geometry.getAttribute("position") as THREE.BufferAttribute, base = c.userData.base as Float32Array; for (let i = 0; i < g.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; g.setZ(i, 0.08 * Math.sin(x * 5 + f * 0.05 + k) * (1.9 - y) * 0.5); } g.needsUpdate = true; c.geometry.computeVertexNormals(); });
  const out = tween(l, 22, 58, E.inOutSine), hop = Math.sin(Math.PI * seg(l, 22, 58)) * 0.25;
  poseMike(w, f, { scale: 0.95, at: [-1.35 + 0.85 * out, 0.0, -0.75 + 1.0 * out], yaw: 0.25 + 0.4 * tween(l, 70, 100, E.inOutSine), lift: hop, squash: -0.08 * Math.sin(Math.PI * seg(l, 56, 66)),
    look: l < 70 ? v3(0, 1, 4) : v3(1.05, 0.6, -0.7), surprise: 0.45 * tween(l, 70, 86, E.outBack), joy: l > 150,
    arms: { left: { offset: [-0.08, 0.3, 0.08], weight: tween(l, 60, 72, E.outBack) * (1 - tween(l, 130, 150)) }, right: { target: v3(0.6, 0.75, -0.5), weight: tween(l, 120, 140, E.outBack) } } });
  sparkle(w, f, v3(-1.0, 1.3, -0.3), 1.1, 16, 7, 0.8);
  lightAt(w, v3(0, 1, -0.5), { from: v3(4, 9, 6), keyColor: "#fff0d0", key: 1.05, rimA: 1.0, rimB: 1.2, fill: 1.0, fillSky: "#ffe6c0", fillGround: "#a08060", rimAColor: "#ffcf5a", rimBColor: "#7fd8ff" });
  const t = tween(l, 0, len * 0.75, E.inOutSine);
  return { cam: look([-1.25 + 1.95 * t, 1.4 + 0.25 * t, 2.4 + 3.8 * t], [-1.3 + 1.3 * t, 1.25 - 0.25 * t, -0.6], 50), bg: { top: "#7fc4ec", mid: "#cfe8f0", low: "#f3e2c0", glow: "rgba(255,245,210,0.7)", gx: 0.7, gy: 0.2 }, vig: 0.22 };
};

// 5 · 30 BCE. Golden hour: Cleopatra VII, in a chiton, purple mantle and diadem, stands on the sand with the
// pyramids far behind her; she turns to Mike and gestures back at them, and Mike's eyes go wide. Slow orbit.
const s5: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "cleo", "desert", "others", "nile", "pyramid", "sun"]);
  fog(w, "#f3b98a", 30, 150);
  khufu(w, 1, 1);
  w.sun.position.set(-110, 18, -150);
  const C0 = v3(1.6, 0, 18);
  const gest = tween(l, 64, 92, E.inOutSine) * (1 - tween(l, 168, 196, E.inOutSine));
  poseCleo(w, f, { at: [C0.x, 0, C0.z], yaw: -0.35 + 0.15 * tween(l, 40, 80, E.inOutSine), look: l < 40 ? v3(4, 1.8, 24) : l < 120 ? v3(0.7, 0.6, 18.8) : v3(-2, 5, -10), lean: 0.02,
    arms: { right: { offset: [0.1, 0.32, 0.08], weight: gest }, left: { offset: [-0.05, 0.12, 0.12], weight: 0.6 } } });
  poseMike(w, f, { scale: 0.8, at: [0.35, 0, 18.55], yaw: 0.7 + 0.3 * tween(l, 110, 140, E.inOutSine), look: l < 110 ? v3(C0.x, 1.65, C0.z) : v3(KHUFU.x, KH * 0.6, KHUFU.z), surprise: 0.6 * tween(l, 20, 34, E.outBack), lean: -0.08 * tween(l, 20, 34),
    arms: { left: { offset: [-0.1, 0.34, 0.08], weight: tween(l, 24, 36, E.outBack) }, right: { offset: [0.1, 0.34, 0.08], weight: tween(l, 24, 36, E.outBack) } } });
  lightAt(w, v3(1.2, 1.2, 18.3), { from: v3(-6, 5, 22), keyColor: "#ffc488", key: 1.1, rimA: 1.0, rimB: 1.4, fill: 0.9, fillSky: "#ffd8b0", fillGround: "#8a5a40", rimAColor: "#ffd27a", rimBColor: "#c58cff" });
  const a = -0.5 + 0.55 * tween(l, 0, len, E.inOutSine), R = 2.9;
  return { cam: look([C0.x - 0.4 + Math.sin(a) * R, 1.45, C0.z + 0.3 + Math.cos(a) * R], [C0.x - 0.4, 1.18, C0.z + 0.2], 50), bg: { top: "#6a5aa8", mid: "#f39a7a", low: "#ffd08a", glow: "rgba(255,210,140,0.8)", gx: 0.2, gy: 0.4 }, vig: 0.22 };
};

// 6 · FAST FORWARD. Mike rides a little hover pod down a glowing time corridor; silhouettes of a sailing
// ship, a steam locomotive and an early biplane slide past, and the corridor opens onto a Saturn V on its
// launch pad. Forward tracking.
const s6: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "corridor", "pod", "stars"]);
  fog(w, "#141238", 12, 80);
  const C = w.corridor, t = tween(l, 0, len, E.inOutSine), mz = 2 - 40 * t;
  C.rings.forEach((r, i) => { r.rotation.z = l * 0.01 + i * 0.3; r.position.z = -i * 1.8; r.scale.setScalar(1 + 0.03 * Math.sin(l / 5 + i)); });
  const S = C.streaks, seeds = S.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < seeds.length; i++) { const [a, rr, z0] = seeds[i]; p.set(Math.cos(a) * rr, Math.sin(a) * rr, -((z0 * 50 + l * 0.6) % 50)); m.compose(p, q, sc); S.setMatrixAt(i, m); }
  S.instanceMatrix.needsUpdate = true;
  C.plane.position.x = -3.2 + 0.02 * l;
  const pod = w.props.pod; pod.position.set(0, -0.85 + 0.05 * Math.sin(l / 6), mz); pod.rotation.set(0.08, 0, 0.05 * Math.sin(l / 9)); pod.scale.setScalar(0.62);
  poseMike(w, f, { scale: 0.62, at: [0, pod.position.y + 0.02, mz], yaw: Math.PI, look: v3(0, 0, mz - 10), joy: l > 70, arms: { left: { offset: [-0.12, 0.35, 0.0], weight: tween(l, 10, 22, E.outBack) }, right: { offset: [0.12, 0.35, 0.0], weight: tween(l, 10, 22, E.outBack) } } });
  lightAt(w, v3(0, 0, mz - 2), { from: v3(2, 6, mz + 4), keyColor: "#fff0d0", key: 0.9, rimA: 1.4, rimB: 1.4, fill: 0.7, fillSky: "#8fb6ff", fillGround: "#1a1440", rimAColor: "#ffcf5a", rimBColor: "#62f4ff" });
  return { cam: look([0.35, 0.05, mz + 2.4], [0.0, -0.3, mz - 8], 60), bg: { top: "#0b0a24", mid: "#1c1650", low: "#2a1a4a", glow: "rgba(120,200,255,0.25)", gx: 0.5, gy: 0.45 }, vig: 0.32 };
};

// 7 · JULY 20, 1969. From inside a little cabin, Mike watches through a round window as the gold-and-silver
// lunar module settles onto the grey plain, dust spreading out from the engine; the Earth hangs in the black
// sky, and Mike turns to us, thrilled. Slow descending tracking.
const s7: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "moon", "cabin", "dust", "lander", "earth", "stars"]);
  fog(w, "#000000", 60, 200);
  w.moon.root.position.set(0, 0, 0); w.moon.ground.position.set(0, -3.2, -18); w.moon.cabin.position.set(0, 0, 0);
  const land = tween(l, 0, len * 0.72, E.outCubic), lm = w.props.lander;
  const ly = -3.2 + 6.0 * (1 - land), lx = -2.9, lz = -11;
  lm.root.position.set(lx, ly + 0.08 * Math.sin(l / 9) * (1 - land), lz); lm.root.scale.setScalar(1.1); lm.root.rotation.set(0.02 * Math.sin(l / 13) * (1 - land), -0.5, 0);
  lm.flame.visible = land < 0.995; (lm.flame.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - land) + 0.05; lm.flame.scale.set(1, 0.6 + 0.4 * Math.sin(l * 1.7) * 0.2 + 0.8 * (1 - land), 1);
  const D = w.moon.dust, seeds = D.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const near = seg(ly, -0.4, -3.2);
  for (let i = 0; i < seeds.length; i++) { const [a, sp, ph] = seeds[i], k = (seg(l, len * 0.35, len) * (0.7 + 0.6 * sp) + ph * 0.25) % 1, rr = 0.6 + k * (3.5 + 2 * sp); p.set(lx + Math.cos(a) * rr, -3.15 + 0.25 * k * (1 - k) * 4 * sp, lz + Math.sin(a) * rr); s.setScalar(near * (0.6 + 1.6 * k) * (1 - k) * 1.6); m.compose(p, q, s); D.setMatrixAt(i, m); }
  D.instanceMatrix.needsUpdate = true;
  const e = w.props.earth; e.position.set(-4.5, 6.5, -32); e.scale.setScalar(2.6); e.rotation.set(0.4, l * 0.004, 0.2);
  w.stars.rotation.y = 0.3;
  const turn = tween(l, len * 0.74, len * 0.86, E.inOutSine);
  poseMike(w, f, { scale: 0.9, at: [0.75, 0, 1.25], yaw: Math.PI + 0.35 - (Math.PI * 0.75) * turn, look: turn < 0.5 ? v3(lx, ly + 1, lz) : v3(1.6, 1.6, 5), surprise: 0.4 * (1 - turn), joy: turn > 0.6,
    arms: { left: { target: v3(0.45, 0.8, 0.5), weight: 0.7 * (1 - turn) }, right: { offset: [0.08, 0.36, 0.06], weight: turn } } });
  lightAt(w, v3(0, 0.6, -6), { from: v3(14, 10, 6), keyColor: "#ffffff", key: 1.15, rimA: 0.6, rimB: 0.8, fill: 0.45, fillSky: "#8fa6ff", fillGround: "#101020", rimAColor: "#62f4ff", rimBColor: "#ffd27a" });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([1.5 - 0.4 * t, 2.6 - 0.9 * t, 4.4 - 1.0 * t], [0.0, 1.0 - 0.2 * t, -5], 54), bg: { top: "#000000", mid: "#04040c", low: "#0a0a1a" }, vig: 0.3, exposure: 1.0 };
};

// 8 · 1,998 YEARS. On the night stage Mike rolls out a glowing blue ribbon from a royal diadem to a little
// lunar lander, leaving the sky above for the number. Overhead tilt.
const s8: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "studio", "stars", "timeline", "diadem", "lander", "sparkles"]);
  fog(w, "#2a2470", 12, 60);
  const TL = w.timeline, A = -1.35, Bx = 1.35, u = tween(l, 18, len - 40, E.inOutSine), rx = A + (Bx - A) * u;
  TL.root.position.set(0, 0.06, 0); TL.gold.visible = false; TL.blue.visible = true;
  TL.blue.position.set(A, 0.075, 0); TL.blue.scale.set(Math.max(0.001, rx - A), 1, 1);
  TL.roll.visible = u < 0.995; TL.roll.position.set(rx + 0.12, 0.13, 0); TL.roll.scale.setScalar(Math.max(0.2, 1 - 0.75 * u)); TL.roll.rotation.set(Math.PI / 2, 0, -l * 0.15);
  TL.pads.forEach((p, k) => { p.visible = k < 2; p.position.set(k === 0 ? A : Bx, 0.06, 0); p.scale.setScalar(0.62); });
  const d = w.props.diadem; d.position.set(A, 0.5 + 0.04 * Math.sin(l / 14), 0); d.scale.setScalar(0.42); d.rotation.set(0.25, l * 0.02, 0);
  const lm = w.props.lander.root; lm.position.set(Bx, 0.1, 0); lm.scale.setScalar(0.24); lm.rotation.y = -0.5 + l * 0.006;
  const walk = Math.abs(Math.sin(l / 4)) * 0.05 * (u > 0.01 && u < 0.99 ? 1 : 0);
  poseMike(w, f, { scale: 0.85, at: [rx + 0.55, 0.06, -0.15], yaw: -1.25, lift: walk, lean: 0.12, look: v3(rx, 0.15, 0), joy: l > len - 40,
    arms: { right: { target: v3(rx + 0.2, 0.22, -0.05), weight: u < 0.99 ? 1 : 0 }, left: { target: v3(rx + 0.2, 0.22, 0.1), weight: u < 0.99 ? 1 : 0 } } });
  sparkle(w, f, v3(rx, 0.3, 0), 0.4, 8, 13, 0.5);
  lightAt(w, v3(0, 0.4, 0), { from: v3(2, 9, 5), keyColor: "#ffe8c0", rimA: 1.2, rimB: 1.2, rimAColor: "#62c8ff", rimBColor: "#ffcf5a" });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1, 6.2 - 3.6 * t, 1.0 + 3.8 * t], [0.05, 0.1 + 0.45 * t, 0], 52), bg: { top: "#2a2470", mid: "#211c5e", low: "#0e0c2e", glow: "rgba(120,200,255,0.25)" }, vig: 0.3 };
};

// 9 · OVER 500 YEARS CLOSER. The whole timeline at true proportion: a long gold ribbon from the pyramid to the
// diadem (2,530 years) and a shorter blue one from the diadem to the lander (1,998 years); Mike points at the
// shorter one. Slow side pan, rising to show both.
const s9: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "studio", "stars", "timeline", "goldPyr", "diadem", "lander", "sparkles"]);
  fog(w, "#2a2470", 14, 70);
  const TL = w.timeline, A = -2.7, total = 5.4, M = A + total * (2530 / (2530 + 1998)), Bx = A + total;
  TL.root.position.set(0, 0.06, 0); TL.gold.visible = true; TL.blue.visible = true; TL.roll.visible = false;
  const g = tween(l, 4, 44, E.inOutSine);
  TL.gold.position.set(A, 0.075, 0); TL.gold.scale.set(Math.max(0.001, (M - A) * g), 1, 1);
  const pulse = 1 + 0.25 * Math.max(0, Math.sin((l - 70) / 6)) * seg(l, 70, 90);
  TL.blue.position.set(M, 0.076, 0); TL.blue.scale.set(Bx - M, pulse, 1);
  TL.pads.forEach((p, k) => { p.visible = true; p.position.set([A, M, Bx][k], 0.06, 0); p.scale.setScalar(0.62); });
  const gp = w.props.goldPyr; gp.position.set(A, 0.1, 0); gp.scale.setScalar(0.26); gp.rotation.y = 0.4 + l * 0.005;
  const d = w.props.diadem; d.position.set(M, 0.5 + 0.04 * Math.sin(l / 14), 0); d.scale.setScalar(0.42); d.rotation.set(0.25, l * 0.02, 0);
  const lm = w.props.lander.root; lm.position.set(Bx, 0.1, 0); lm.scale.setScalar(0.24); lm.rotation.y = -0.5;
  const point = tween(l, 62, 76, E.outBack);
  poseMike(w, f, { scale: 1.15, at: [(M + Bx) / 2 + 0.1, 0.06, 0.75], yaw: -0.25, look: l < 60 ? v3(A + 1.5, 0.3, 0) : v3((M + Bx) / 2, 0.1, 0), joy: l > 100, surprise: 0.3 * point,
    arms: { right: { target: v3((M + Bx) / 2 + 0.3, 0.45, 0.25), weight: point } } });
  if (l > 70) sparkle(w, f, v3((M + Bx) / 2, 0.3, 0), 0.9, 12, 17, 0.6);
  lightAt(w, v3(0, 0.4, 0), { from: v3(2, 10, 6), keyColor: "#ffe8c0", rimA: 1.2, rimB: 1.2, rimAColor: "#62c8ff", rimBColor: "#ffcf5a" });
  const t = tween(l, 0, len, E.inOutSine), t2 = tween(l, len * 0.35, len, E.inOutSine);
  return { cam: look([-2.2 + 2.5 * t, 1.5 + 2.8 * t2, 3.8 + 2.6 * t2], [-2.2 + 2.4 * t, 0.5 - 0.2 * t2, 0], 54 + 6 * t2), bg: { top: "#2a2470", mid: "#211c5e", low: "#0e0c2e", glow: "rgba(255,200,120,0.25)" }, vig: 0.28 };
};

// 10 · HISTORY IS WILD! Mike bounces with joy between the glowing golden pyramid and the Moon while gold
// stars twinkle all around. Gentle pullback.
const s10: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "studio", "stars", "goldPyr", "moonGlobe", "sparkles"]);
  fog(w, "#2a2470", 10, 60);
  (w.stars.material as THREE.PointsMaterial).color.set("#ffe39a");
  const gp = w.props.goldPyr; gp.position.set(-1.2, 0.06, -0.2); gp.scale.setScalar(0.52); gp.rotation.y = 0.5 + l * 0.006;
  const mg = w.props.moonGlobe; mg.position.set(1.22, 0.95 + 0.05 * Math.sin(l / 20), -0.2); mg.scale.setScalar(0.56); mg.rotation.set(0.2, l * 0.008, 0);
  const hopT = (l % 22) / 22, hopping = l > 8 && l < len - 30, hop = hopping ? Math.sin(Math.PI * hopT) * 0.2 : 0, sq = hopping ? (hopT < 0.12 ? -0.12 * (1 - hopT / 0.12) : 0) : 0;
  const cheer = tween(l, 6, 16, E.outBack), wave = Math.sin(l / 3.2) * 0.1;
  poseMike(w, f, { scale: 1, at: [0, 0.06, 0.45], yaw: 0.08 * Math.sin(l / 20), lift: hop, squash: sq, joy: true, look: l < len - 50 ? v3(0, 1.1, 5) : v3(-1.2, 0.6, -0.2),
    arms: { left: { offset: [-0.1 - wave, 0.42, 0.06], weight: cheer }, right: { offset: [0.1 + wave, 0.42, 0.06], weight: cheer } } });
  sparkle(w, f, v3(0, 1.3, -0.2), 1.8, 30, 19, 0.9);
  lightAt(w, v3(0, 0.8, 0), { from: v3(2, 9, 6), key: 1.1, keyColor: "#ffe8c0", rimA: 1.3, rimB: 1.3, rimAColor: "#ffcf5a", rimBColor: "#62c8ff" });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0, 1.15 + 0.3 * t, 3.9 + 1.6 * t], [0, 1.0 + 0.15 * t, 0], 52), bg: { top: "#3a2f7a", mid: "#2a2470", low: "#100c30", glow: "rgba(255,210,120,0.35)" }, vig: 0.26, exposure: 1.04 };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(cleoScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const cleo: Film = {
  meta: { title: "Cleopatra Was Closer to the Moon Landing!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 1500,
    score: { tempo: BPM, form: "portal build centuries alexandria cleo fastfwd apollo gap reveal finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
