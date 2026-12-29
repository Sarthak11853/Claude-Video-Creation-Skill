// BUMBLEBEES CAN LEARN FROM EACH OTHER! A ~44 s vertical (9:16) 3D cartoon explainer, narrated. Based on an established
// 2024 study (Bridges et al., Nature 627, 572-578), not a new discovery; every lab scene is a simplified illustration.
//
// Story in three sentences:
//   Setup:          Mike watches a bumblebee meet a two-step puzzle box: move the blue tab (no food), then push the red
//                   tab to turn the clear lid and reach the sugar.
//   Transformation: untrained bees never solved it alone (up to 24 days), so demonstrators were trained (a bonus for
//                   step one, later removed), and new bees spent time with them.
//   Payoff:         about one in three observers learned to open it with no reward for step one: social learning, not
//                   every bee, and no teaching implied.
// The token: the puzzle box (one consistent design, the blue tab always before the red), and the yellow sugar target.
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field (rack focus), bloom, crepuscular rays
// from the sky (the lab window, the garden sun), haze, ACES and a colour grade. The world (beeWorld.ts): shell-fur
// bumblebees with IK legs, procedural box, lab, studio, flowers and deck; noise-displaced meadow, flower discs and fur
// cut by noise; instanced leaves, trees, grass, clover and daisies (swaying); PBR materials; PCF soft shadow maps; water
// shaders (the sugar drops, the garden pond); a volumetric light shaft with dust motes; HDR emissives (LED strips, the
// target glow, hologram bees, Mike) and particle systems (dust motes, pollen).
//
// Honesty: an illustration, not lab footage; the box is simplified and research-inspired; the bonus for step one was
// used only while training demonstrators; observers had no step-one reward; "1 in 3" is a proportion, not the sample
// size; untrained bees failing alone is a result under the study's conditions; no deliberate teaching is shown.
//
// Clock: the narration (Kokoro, voice af_heart; films/bee/narration.json, baked in beeVoice.ts) is measured first;
// every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./beeVoice";
import { beeScore } from "./beeScore";
import { filmAudio } from "./music/render";
import { filmSfx } from "./music/sfxMix";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { memo, stage } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, walkCycle, type Pose, type LimbPose } from "../three-core/rig";
import { grain } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, BOX, TARGET_A, HOLE_A0, polar, tangent, blueContact, redContact, ARENA, POND, gardenH, LAB0, STUDIO0, GARDEN0, type World, type BeePose } from "./beeWorld";
import { sstep } from "./sandboxWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1256) on the 22-bar score: 1320 (44.0 s)
const CUTS = [0, 6, 13, 20, 27, 38, 48, 56, 67, 74].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["BEES CAN SOLVE PUZZLES?!", "A TWO-STEP CHALLENGE", "STEP ONE: BLUE TAB", "STEP TWO: RED TAB", "ALONE, THEY DIDN'T SOLVE IT", "THE EXPERT BEE", "WATCHING AND LEARNING", "ONE THIRD LEARNED IT", "SOCIAL LEARNING", "TINY BRAINS, AMAZING SKILLS"];
const TITLE_ACCENT = ["#ffc61a", "#43f0d0", "#6ea8ff", "#ff6a6a", "#a8c4e0", "#ffc61a", "#43f0d0", "#ffc61a", "#7dffb0", "#ffc61a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const SPACE: Sky = { top: "#03050d", mid: "#08102a", low: "#0f1638" };
const sky = (ctx: Ctx, env: Env, o: Sky = SPACE) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top ?? SPACE.top!); g.addColorStop(0.55, o.mid ?? SPACE.mid!); g.addColorStop(1, o.low ?? SPACE.low!);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  ctx.restore();
};
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.8;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW && text.includes(" ")) {
    let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j;
    lines = [text.slice(0, best).trim(), text.slice(best).trim()];
  }
  let px = 100; ctx.font = FONT(px, 800);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { px = Math.floor((px * maxW) / widest); ctx.font = FONT(px, 800); }
  const lh = px * 1.08, cx = env.W * 0.47, cy = env.H * 0.14 - ((lines.length - 1) * lh) / 2;
  ctx.translate(cx, cy); ctx.rotate(-0.03 + wob); ctx.scale(k, k);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  lines.forEach((l, j) => {
    const y = j * lh;
    ctx.fillStyle = "rgba(0,0,10,0.6)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#1e1a2e"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(8,12,34,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(14,16,36,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const TOP = (l: number, text: string, color: string, a = 6, b = 9999, px = 32, y = 0.255): Pill => ({ x: 0.5, y, text, color, k: seg(l, a, a + 8) * (1 - seg(l, b, b + 6)), px });
const NOTE = ["ILLUSTRATION · NOT REAL LAB FOOTAGE", "SIMPLIFIED RESEARCH-INSPIRED PUZZLE BOX", "ILLUSTRATION · BRIDGES ET AL., NATURE 2024", "ILLUSTRATION · REWARD ONLY AFTER STEP TWO",
  "TIME-LAPSE ILLUSTRATION · SEPARATE BEES", "TRAINING STAGES · SIMPLIFIED", "ILLUSTRATION · NO DELIBERATE TEACHING SHOWN", "1 IN 3 IS A PROPORTION · NOT THE SAMPLE SIZE", "CONCEPT RECAP · NOT EVERY BEE LEARNS", "ILLUSTRATION · BUFF-TAILED BUMBLEBEES"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#43f0d0", k: seg(l, 4, 10), px: 22 });
const SPACE_ = SPACE; void SPACE_;

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hash = (a: number, b: number, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number; walk?: { dist: number; moving: number } };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.visible = true;
  const sc = o.scale ?? 1;
  w.mike.rig.root.scale.setScalar(sc); w.mike.rig.root.updateMatrixWorld(true);
  const m = w.mike, bob = o.float ? Math.sin(f / 19) * 0.045 : 0, breathe = Math.sin(f / 22) * 0.012;
  const wk = o.walk ? walkCycle(f, { distance: o.walk.dist / sc, stride: 0.34, bob: 0.03, lift: 0.07, moving: o.walk.moving }) : null;
  const p: Pose = { at: [o.at[0], o.at[1] + bob, o.at[2]], yaw: o.yaw ?? 0, lift: (o.lift ?? 0) + breathe + (wk ? wk.bob : 0), tilt: (o.tilt ?? 0) + (o.float ? Math.sin(f / 27) * 0.04 : 0) + (wk ? wk.sway * 0 + 0.05 * wk.twist : 0), lean: o.lean ?? 0, squash: o.squash ?? 0,
    arms: o.arms ?? (wk ? { left: { offset: [0, 0.02 * Math.abs(wk.arms[1]), 0.1 * wk.arms[1]] }, right: { offset: [0, 0.02 * Math.abs(wk.arms[0]), 0.1 * wk.arms[0]] } } : {}),
    flags: { blink: o.joy ? 0 : blinkAt(f, 1), joy: !!o.joy, antenna: Math.sin(f / 7) * 0.12 + (o.lift ?? 0) * 1.2, hat: false, glow: 0.5 + 0.5 * Math.sin(f / 5) } };
  if (o.look) p.look = { target: o.look, amount: 0.8 };
  pose(m.rig, p);
  // the feet are separate pieces under the ball: they step with the walk (and rest otherwise)
  (["left", "right"] as const).forEach((side, i) => { const ft = m.rig.root.getObjectByName(`foot.${side}`); if (!ft) return; const s = side === "left" ? -1 : 1;
    ft.position.set(0.14 * s, 0.05 + (wk ? wk.feet[i].lift : 0) - (wk ? wk.bob : 0) * 0, 0.03 + (wk ? wk.feet[i].fwd : 0)); });
  const s = 1 + 0.4 * (o.surprise ?? 0); m.eyeL.scale.multiplyScalar(s); m.eyeR.scale.multiplyScalar(s);
  m.shadow.visible = !o.float; m.shadow.position.y = 0.006 - (o.lift ?? 0) - breathe;
  m.rig.root.updateMatrixWorld(true);
};
const ballAt = (f: number, at: V3, float = false, scale = 1) => v3(at[0], at[1] + (float ? Math.sin(f / 19) * 0.045 : 0) + 0.52 * scale, at[2]);
const reach = (from: THREE.Vector3, to: THREE.Vector3, d = 0.55) => from.clone().add(to.clone().sub(from).normalize().multiplyScalar(d));
const wave = (ball: THREE.Vector3, l: number, scale = 1) => ball.clone().add(v3((0.3 + 0.07 * Math.sin(l / 3)) * scale, 0.35 * scale, 0.15 * scale));
const wp = (o: THREE.Object3D) => o.getWorldPosition(v3(0, 0, 0));

// ---------------------------------------------------------------- places and light (set every frame so any frame renders alone)
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const lerpV = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
const camDist = (c: CamState) => v3(...c.pos).distanceTo(v3(...c.target));
const SUN_LAB = v3(-0.35, 0.5, -0.8).normalize(), SUN_GARDEN = v3(-0.55, 0.32, -0.77).normalize(), SUN_STUDIO = v3(0.45, 0.8, 0.4).normalize();
const MIKE_LAB = v3(2.15, 0, 1.15);
type LightO = { sun: THREE.Vector3; key?: number; keyC?: string; size?: number; rim?: number; rimC?: string; rimDir?: THREE.Vector3; fill?: number; fillC?: string; groundC?: string; top?: number; env?: number; sunK?: number; warmSky?: number;
  fog?: [string, number, number]; warm?: number; warmAt?: THREE.Vector3 };
const light = (w: World, f: number, focus: THREE.Vector3, o: LightO) => {
  w.sky.u.uSun.value.copy(o.sun); w.sky.u.uK.value = o.sunK ?? 1; w.sky.u.uWarm.value = o.warmSky ?? 0; w.sway.uT.value = f / FPS; w.water.uT.value = f / FPS; w.water.uK.value = 1;
  w.key.color.set(o.keyC ?? "#ffe7c0"); w.key.intensity = 3.2 * (o.key ?? 1); w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(o.sun, 30);
  const c = w.key.shadow.camera as THREE.OrthographicCamera, s = o.size ?? 2; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = 60; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * s / 4096) * 2;
  w.rim.color.set(o.rimC ?? "#7ff2e0"); w.rim.intensity = 1.4 * (o.rim ?? 1); w.rim.target.position.copy(focus); w.rim.position.copy(focus).add((o.rimDir ?? v3(-0.3, 0.5, -1)).clone().normalize().multiplyScalar(10));
  w.fill.color.set(o.fillC ?? "#cfe4ff"); w.fill.groundColor.set(o.groundC ?? "#8a7a60"); w.fill.intensity = 0.9 * (o.fill ?? 1);
  w.front.color.set("#fff2e0"); w.front.intensity = 0.45; w.front.target.position.copy(focus); w.front.position.copy(focus).add(v3(2, 3, 10));
  w.top.intensity = 0.7 * (o.top ?? 1); w.top.target.position.copy(focus); w.top.position.copy(focus).add(v3(0.5, 10, 1));
  w.warm.intensity = o.warm ?? 0; w.warm.position.copy(o.warmAt ?? focus);
  w.scene.environmentIntensity = o.env ?? 0.6;
  const fg = o.fog ?? ["#cfe2ee", 30, 120]; w.fog.color.set(fg[0]); w.fog.near = fg[1]; w.fog.far = fg[2];
  return o.sun;
};
const GRADE = { exposure: 1.04, temp: 0.05, tint: 0, contrast: 1.08, pivot: 0.42, saturation: 1.08, vibrance: 0.18, split: 0.3, shadows: "#0b3a3a", highlights: "#ffd08a", lift: [0.004, 0.01, 0.01] as [number, number, number], vignette: 0.3 };
const LAB_P: PostOpts = { bloom: 0.45, threshold: 1.1, knee: 0.6, rays: 0.3, rayDecay: 0.962, haze: 0.012, hazeColor: "#ffe0b0", hazePhase: 0.5, sunColor: "#ffe0a8", grade: { ...GRADE, exposure: 0.94, contrast: 1.12 } };
const STUDIO_P: PostOpts = { bloom: 0.6, threshold: 1.0, knee: 0.6, rays: 0, rayDecay: 0.96, haze: 0, sunColor: "#ffe0a8", grade: { ...GRADE, temp: 0.02, shadows: "#06262c", vignette: 0.38 } };
const GARDEN_P: PostOpts = { bloom: 0.55, threshold: 1.05, knee: 0.6, rays: 0.45, rayDecay: 0.966, haze: 0.025, hazeColor: "#ffd9a0", hazePhase: 0.55, sunColor: "#ffd49a", grade: { ...GRADE, temp: 0.09, exposure: 1.06 } };

type StandO = { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; point?: THREE.Vector3; pointK?: number; l?: number; scale?: number; lift?: number };
const standMike = (w: World, f: number, at: THREE.Vector3, yaw: number, o: StandO = {}) => {
  const sc = o.scale ?? 1, ball = ballAt(f, P3(at), false, sc), arms: Record<string, LimbPose> = {};
  if (o.wave) arms.right = { target: wave(ball, o.l ?? f, sc), weight: o.wave };
  if (o.point && (o.pointK ?? 0) > 0) arms.left = { target: reach(ball, o.point, 0.5 * sc), weight: o.pointK ?? 0 };
  poseMike(w, f, { at: P3(at), yaw, look: o.look, joy: o.joy, surprise: o.surprise, arms, scale: sc, lift: o.lift });
  return ball;
};
const yawTo = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(to.x - from.x, to.z - from.z);

/** a bee at a world point facing a direction, posed */
const beeAt = (w: World, i: number, p: THREE.Vector3, dir: THREE.Vector3, f: number, pose: Omit<BeePose, "f"> = {}, scale = 1) => {
  const b = w.bees[i]; b.root.visible = true; b.root.position.copy(p); b.root.rotation.set(0, Math.atan2(dir.x, dir.z), 0); b.root.scale.setScalar(scale); b.set({ f, ...pose }); b.root.updateMatrixWorld(true); return b;
};
/** box-local keyframes: position (and facing); between keys the bee walks (inOutSine), facing its motion unless given */
type K = { f: number; p: THREE.Vector3; d?: THREE.Vector3 };
const along = (f: number, ks: K[]) => {
  const dirOf = (a: K, b: K) => { const m = b.p.clone().sub(a.p).setY(0); return m.lengthSq() > 1e-8 ? m.normalize() : a.d ?? v3(0, 0, 1); };
  if (f <= ks[0].f) return { p: ks[0].p.clone(), d: (ks[0].d ?? dirOf(ks[0], ks[1])).clone(), moving: 0 };
  for (let i = 0; i < ks.length - 1; i++) { const a = ks[i], b = ks[i + 1]; if (f <= b.f) {
    const t = E.inOutSine((f - a.f) / Math.max(1, b.f - a.f)), mv = b.p.clone().sub(a.p), moving = mv.lengthSq() > 1e-6 ? Math.min(1, 4 * t * (1 - t) + 0.35) : 0;
    const da = a.d ?? dirOf(a, b), db = b.d ?? dirOf(a, b); const d = da.clone().lerp(db, sstep(0.0, 1.0, t)).normalize();
    return { p: a.p.clone().lerp(b.p, t), d: d.lengthSq() > 0.5 ? d : db.clone(), moving }; } }
  const z = ks[ks.length - 1]; return { p: z.p.clone(), d: (z.d ?? dirOf(ks[ks.length - 2], z)).clone(), moving: 0 };
};
/** the bee root that touches the blue bar (swing s) or the red tab (turn k) with its head */
const atBlue = (s: number) => { const c = blueContact(s); return { p: c.p.clone().addScaledVector(c.dir, -0.2), d: c.dir }; };
const atRed = (k: number) => { const c = redContact(k); return { p: c.p.clone().addScaledVector(c.dir, -0.17), d: c.dir }; };
const RED_END = atRed(1), BLUE_END = atBlue(1);
const DRINK = { p: polar(TARGET_A + 0.03, 0.71, BOX.H + BOX.LID), d: polar(TARGET_A + 0.03, 1).negate() };
const LID_Y = BOX.H + BOX.LID;
/** a box placed in the world */
const placeBox = (w: World, i: number, at: THREE.Vector3, o: { lid?: number; blue?: number; marker?: number; ring?: number; drop?: number; redNudge?: number } = {}, yaw = 0, scale = 1) => {
  const b = w.boxes[i]; b.root.visible = true; b.root.position.copy(at); b.root.rotation.set(0, yaw, 0); b.root.scale.setScalar(scale); b.set(o); b.root.updateMatrixWorld(true); return b; };
const BW = (w: World, i: number, p: THREE.Vector3) => w.boxes[i].root.localToWorld(p.clone());
const BD = (w: World, i: number, d: THREE.Vector3) => d.clone().applyQuaternion(w.boxes[i].root.quaternion);
/** a bee posed from box-local keyframes */
const beeOnBox = (w: World, bi: number, boxI: number, f: number, ks: K[], pose: Omit<BeePose, "f"> = {}, scale = 1) => {
  const a = along(f, ks); return { bee: beeAt(w, bi, BW(w, boxI, a.p), BD(w, boxI, a.d), f, { walk: a.moving, ...pose }, scale), p: a.p }; };
/** the full two-step solution as keyframes, starting at frame t0 (blue push, walk round, red push, climb to drink) */
const solve = (t0: number, o: { from?: THREE.Vector3; approach?: number; blue?: number; round?: number; red?: number; climb?: number } = {}) => {
  const ap = o.approach ?? 12, bl = o.blue ?? 26, rd = o.round ?? 22, rp = o.red ?? 34, cl = o.climb ?? 12;
  const b0 = atBlue(0), r0 = atRed(0), t1 = t0 + ap, t2 = t1 + bl, t3 = t2 + rd, t4 = t3 + rp, t5 = t4 + cl;
  const ks: K[] = [{ f: t0, p: o.from ?? polar(0.05, 1.35) }, { f: t1, p: b0.p, d: b0.d }];
  for (let i = 1; i <= 6; i++) { const s = i / 6, c = atBlue(s); ks.push({ f: t1 + (bl * i) / 6, p: c.p, d: c.d }); }
  ks.push({ f: t2 + rd * 0.3, p: polar(0.3, 1.18) }, { f: t2 + rd * 0.65, p: polar(-0.12, 1.15) }, { f: t3, p: r0.p, d: r0.d });
  for (let i = 1; i <= 8; i++) { const k = i / 8, c = atRed(k); ks.push({ f: t3 + (rp * i) / 8, p: c.p, d: c.d }); }
  ks.push({ f: t4 + cl * 0.5, p: polar(TARGET_A + 0.05, 0.86, LID_Y * 0.6), d: DRINK.d }, { f: t5, p: DRINK.p, d: DRINK.d });
  const blueK = (f: number) => E.inOutSine(seg(f, t1, t2)), lidK = (f: number) => E.inOutSine(seg(f, t3, t4)), drinkK = (f: number) => seg(f, t5, t5 + 6);
  return { ks, blueK, lidK, drinkK, t: [t0, t1, t2, t3, t4, t5] };
};
const sunViewSet = (w: World, cam: THREE.PerspectiveCamera) => { cam.updateMatrixWorld(true); w.water.uSunV.value.copy(w.sky.u.uSun.value).transformDirection(cam.matrixWorldInverse); w.water.uSunW.value.copy(w.sky.u.uSun.value); };
const lidTop = (a: number, r: number) => polar(a, r, LID_Y + 0.01);

// ---------------------------------------------------------------- 1. BEES CAN SOLVE PUZZLES?!
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "mike", "bee0", "box0"]); const sun = light(w, f, v3(0.8, 0.2, 0.4), { sun: SUN_LAB, size: 2.6 }); w.lab.set(f, sun, 1);
  placeBox(w, 0, LAB0);
  const b = beeOnBox(w, 0, 0, f, [{ f: 0, p: polar(-1.0, 1.62) }, { f: 70, p: polar(-0.62, 1.14) }, { f: 90, p: polar(-0.6, 1.12), d: polar(-0.45, 1).negate() }], { feelers: 1 });
  const bp = BW(w, 0, b.p);
  standMike(w, f, MIKE_LAB, yawTo(MIKE_LAB, bp), { look: bp.clone().add(v3(0, 0.1, 0)), surprise: E.outBack(seg(f, 12, 22)) * (1 - seg(f, 60, 80)), scale: 0.8 });
  const t = tween(l, 22, 80, E.inOutCubic), eye = lerpV(v3(1.3, 1.2, 3.7), bp.clone().add(v3(0.55, 0.22, 0.75)), t), tgt = lerpV(v3(1.6, 0.2, 0.85), bp.clone().add(v3(-0.1, 0.07, -0.15)), t);
  const cam = look(P3(eye), P3(tgt), 46 - 6 * t);
  return { cam, focus: lerpV(MIKE_LAB.clone().add(v3(0, 0.4, 0)), bp, t), post: { ...LAB_P, dof: { focus: camDist(cam) * (t < 0.5 ? 0.92 : 1), aperture: 0.12 + 0.25 * t } },
    labels: [{ at: bp.clone().add(v3(0, 0.14, 0)), text: "BUMBLEBEE", color: "#ffc61a", k: seg(f, 11, 19), dx: 170, dy: -170 }, { at: BW(w, 0, polar(0, 0, LID_Y + 0.05)), text: "PUZZLE BOX", color: "#43f0d0", k: seg(f, 53, 61), dx: 40, dy: -300 }],
    pills: [TOP(l, "BASED ON A REAL 2024 STUDY", "#ffc61a", 22, 50, 30)] };
};

// ---------------------------------------------------------------- 2. A TWO-STEP CHALLENGE (overhead orbit)
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "box0"]); const sun = light(w, f, v3(0.2, 0, 0.4), { sun: SUN_LAB, size: 2.6 }); w.lab.set(f, sun, 0.8);
  placeBox(w, 0, LAB0);
  const a = 0.35 - 0.6 * tween(l, 0, 105, E.inOutSine), c = v3(0.15, 0, 0.25), off = v3(1.35 * Math.sin(a), 3.05, 1.35 * Math.cos(a)), cam = look(P3(c.clone().add(off)), P3(c), 46);
  return { cam, focus: v3(0.3, 0, 0.2), post: { ...LAB_P, rays: 0.1, dof: { focus: camDist(cam), aperture: 0.06 } },
    labels: [{ at: BW(w, 0, lidTop(-1.3, 0.62)), text: "CLEAR TURNING LID", color: "#9ffcff", k: seg(f, 131, 139), dx: -60, dy: -120 }, { at: BW(w, 0, polar(TARGET_A, BOX.HOLE_AT, BOX.H)), text: "SUGAR REWARD", color: "#ffc61a", k: seg(f, 140, 148), dx: -100, dy: -150 },
      { at: BW(w, 0, blueContact(0, 0.15).p.setY(0.12)), text: "1: BLUE TAB", color: "#6ea8ff", k: seg(f, 155, 163), dx: 40, dy: -190 }, { at: BW(w, 0, polar(BOX.RED, 0.9, 0.13)), text: "2: RED TAB", color: "#ff6a6a", k: seg(f, 163, 171), dx: 60, dy: 150 }],
    pills: [TOP(l, "TWO ACTIONS · ONE REWARD", "#43f0d0", 82, 9999, 30)] };
};

// ---------------------------------------------------------------- 3. STEP ONE: BLUE TAB
const S3 = solve(203, { from: polar(-0.05, 1.42), approach: 15, blue: 32 });
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "bee0", "box0"]); const sun = light(w, f, v3(0.6, 0.1, -0.2), { sun: SUN_LAB, size: 1.4 }); w.lab.set(f, sun, 0.7);
  const bk = S3.blueK(f); placeBox(w, 0, LAB0, { blue: bk });
  const ks = S3.ks.slice(0, 9).concat([{ f: 300, p: atBlue(1).p, d: atBlue(1).d }]);
  const b = beeOnBox(w, 0, 0, f, ks, { feelers: 0.8, pitch: 0.06 * (bk > 0 && bk < 1 ? 1 : 0) });
  const bp = BW(w, 0, b.p), tgtP = BW(w, 0, polar(TARGET_A, BOX.HOLE_AT, BOX.H + 0.02));
  const hold = tween(f, 252, 290, E.inOutSine), tgt = lerpV(bp.clone().add(v3(0, 0.07, 0)), tgtP, hold);
  const eye = lerpV(BW(w, 0, polar(0.05, 1.95, 0.42)), BW(w, 0, polar(0.35, 1.95, 0.75)), tween(l, 0, 105, E.inOutSine));
  const cam = look(P3(eye), P3(tgt), 40);
  const bar = w.boxes[0].blue.localToWorld(v3(-0.15, 0.05, 0));
  return { cam, focus: tgt, post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.3 } },
    labels: [{ at: bar, text: "1: BLUE TAB", color: "#6ea8ff", k: seg(f, 230, 238), dx: 90, dy: -170 }, { at: tgtP, text: "STILL COVERED", color: "#ffc61a", k: seg(f, 257, 265), dx: -40, dy: -170 }],
    pills: [TOP(l, "STEP ONE · NO FOOD YET", "#6ea8ff", 62, 9999, 30)] };
};

// ---------------------------------------------------------------- 4. STEP TWO: RED TAB
const S4 = solve(300, { from: atBlue(1).p, approach: 0, blue: 0.0001, round: 1, red: 48, climb: 14 });
const S4K: K[] = [{ f: 300, p: polar(-0.62, 1.02) }, { f: 316, p: atRed(0).p, d: atRed(0).d }, ...S4.ks.filter((k) => k.f > 317)];
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "bee0", "box0"]); const sun = light(w, f, v3(0.4, 0.1, -0.3), { sun: SUN_LAB, size: 1.6 }); w.lab.set(f, sun, 0.7);
  const lk = E.inOutSine(seg(f, 316, 364)); placeBox(w, 0, LAB0, { blue: 1, lid: lk });
  const ks = S4K.map((k, i) => (i >= 2 && k.f <= 364 ? { ...k, f: 316 + ((k.f - S4.t[3]) / 48) * 48 } : k));
  const b = beeOnBox(w, 0, 0, f, ks, { tongue: seg(f, 380, 388), feelers: f > 380 ? 0.3 : 0.8 });
  const bp = BW(w, 0, b.p), ba = Math.atan2(-b.p.z, b.p.x);
  const tgtP = BW(w, 0, polar(TARGET_A, BOX.HOLE_AT, BOX.H + 0.02));
  const ea = ba - 0.75 + 0.25 * tween(f, 364, 405, E.inOutSine), eye = BW(w, 0, polar(ea, 1.85, 1.25 - 0.2 * tween(f, 364, 405, E.inOutSine)));
  const tgt = lerpV(bp.clone().add(v3(0, 0.05, 0)), tgtP.clone().lerp(bp, 0.4), tween(f, 360, 384, E.inOutSine));
  const cam = look(P3(eye), P3(tgt), 42);
  return { cam, focus: tgt, post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.22 } },
    labels: [{ at: w.boxes[0].red.localToWorld(v3(0, 0.06, 0)), text: "2: RED TAB", color: "#ff6a6a", k: seg(f, 326, 334) * (1 - seg(f, 370, 376)), dx: 80, dy: -170 },
      { at: BW(w, 0, lidTop(HOLE_A0 + lk * BOX.OPEN, BOX.HOLE_AT + 0.12)), text: "LID TURNS", color: "#9ffcff", k: seg(f, 355, 363) * (1 - seg(f, 378, 384)), dx: -120, dy: -150 },
      { at: tgtP, text: "SUGAR REWARD", color: "#ffc61a", k: seg(f, 386, 394), dx: -90, dy: 170 }],
    pills: [TOP(l, "THE REWARD COMES ONLY NOW", "#ffc61a", 75, 9999, 30)] };
};

// ---------------------------------------------------------------- 5. ALONE, THEY DIDN'T SOLVE IT (a time-lapse montage)
const VIG = [405, 460, 515, 570];
const s5: ShotFn = (w, f, l) => {
  const v = f < VIG[1] ? 0 : f < VIG[2] ? 1 : 2, lv = f - VIG[v];
  const suns = [v3(-0.35, 0.5, -0.8), v3(-0.1, 0.62, -0.78), v3(-0.55, 0.42, -0.72)].map((s) => s.normalize());
  showOnly(w, ["sky", "lab", "mike", "box0", v === 1 ? "bee2" : v === 0 ? "bee1" : "bee0"]); const sun = light(w, f, v3(0.8, 0.2, 0.6), { sun: suns[v], size: 2.8, key: [1, 0.85, 1.1][v] }); w.lab.set(f, sun, 0.9);
  let lid = 0, label = v3(0, 0, 0);
  if (v === 1) lid = (E.inOutSine(seg(f, 470, 492)) * 0.41 + 0.012 * Math.sin(f * 1.3) * seg(f, 492, 496) * (1 - seg(f, 500, 506))) / BOX.OPEN;
  placeBox(w, 0, LAB0, { lid });
  if (v === 0) { const b = beeOnBox(w, 1, 0, f, [{ f: VIG[0], p: lidTop(1.5, 0.72) }, { f: VIG[0] + 36, p: lidTop(TARGET_A + 0.1, 0.56), d: polar(TARGET_A, 1).negate() }, { f: VIG[1], p: lidTop(TARGET_A + 0.1, 0.56), d: polar(TARGET_A - 0.6, 1).negate() }], { feelers: 1, headYaw: 0.25 * Math.sin(f / 6) }, 0.95); label = BW(w, 0, b.p); }
  else if (v === 1) {
    const r0 = atRed(0), rk = atRed(lid), back = atRed(0).p.clone().addScaledVector(r0.d, -0.25);
    const b = beeOnBox(w, 2, 0, f, [{ f: VIG[1], p: polar(-0.75, 1.05) }, { f: 470, p: r0.p, d: r0.d }, { f: 492, p: atRed(0.41 / BOX.OPEN).p, d: atRed(0.41 / BOX.OPEN).d }, { f: 503, p: atRed(0.41 / BOX.OPEN).p, d: atRed(0.41 / BOX.OPEN).d }, { f: VIG[2], p: back.clone().add(polar(-0.9, 0.15)), d: polar(-0.4, 1) }], { feelers: 0.9 }, 1.04);
    void rk; label = BW(w, 0, b.p); }
  else { const b = beeOnBox(w, 0, 0, f, [{ f: VIG[2], p: polar(1.55, 1.3) }, { f: VIG[2] + 30, p: polar(2.1, 1.1), d: tangent(2.1) }, { f: VIG[3], p: polar(2.8, 1.35) }], { feelers: 1 }, 0.98); label = BW(w, 0, b.p); }
  const mk = v3(2.45, 0, 0.55); standMike(w, f, mk, yawTo(mk, v3(0, 0, 0)), { look: label.clone().add(v3(0, 0.1, 0)), scale: 0.8 });
  const eyes = [v3(-1.3, 1.35, 1.65), v3(-0.75, 1.05, 1.75), v3(-0.2, 1.5, 1.75)], tg = [v3(0.4, -0.1, -0.25), v3(0.55, -0.1, -0.05), v3(-0.45, -0.1, -0.45)];
  const cam = look(P3(eyes[v].clone().add(v3(-0.15 * seg(lv, 0, 55), 0, -0.2 * seg(lv, 0, 55)))), P3(tg[v]), 46);
  const flash = (fr: number) => Math.max(0, 1 - Math.abs(f - fr) / 4);
  const days = Math.min(24, Math.floor(1 + 23 * seg(l, 0, 150)));
  const extra = (ctx: Ctx, env: Env) => { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
    const k = Math.max(flash(VIG[1]), flash(VIG[2])); if (k > 0) { ctx.fillStyle = `rgba(255,250,235,${0.55 * k})`; ctx.fillRect(0, 0, env.W, env.H); }
    const n = 24, sz = 24, gap = 8, W0 = n * sz + (n - 1) * gap, x0 = (env.W - W0) / 2, y0 = env.H * 0.305, a = seg(l, 4, 12);
    ctx.globalAlpha = a; for (let i = 0; i < n; i++) { ctx.fillStyle = i < days ? "#ffc61a" : "rgba(20,26,44,0.7)"; ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x0 + i * (sz + gap), y0, sz, sz, 6); ctx.fill(); ctx.stroke(); }
    probeRect(ctx, env, x0, y0, W0, sz, "day bar", "box"); ctx.restore(); };
  return { cam, focus: label, post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.1 } }, extra,
    labels: [{ at: label.clone().add(v3(0, 0.12, 0)), text: v === 0 ? "UNTRAINED BEE" : v === 1 ? "RED TAB BLOCKED" : "ANOTHER UNTRAINED BEE", color: "#a8c4e0", k: v === 0 ? seg(f, 438, 446) : seg(lv, 8, 14), dx: v === 2 ? 40 : -60, dy: v === 2 ? 150 : -100 }],
    pills: [TOP(l, "NONE SOLVED IT ALONE", "#a8c4e0", 56, 9999, 30), TOP(l, "UP TO 24 DAYS OF EXPOSURE", "#ffc61a", 122, 9999, 26, 0.36)] };
};

// ---------------------------------------------------------------- 6. THE EXPERT BEE (training stages; a match cut)
const ST1 = solve(572, { from: polar(0.0, 1.4), approach: 12, blue: 26 }), ST2 = solve(646, { from: polar(0.0, 1.4), approach: 6, blue: 20 });
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "bee0", "box0"]); const sun = light(w, f, v3(0.8, 0.1, -0.4), { sun: SUN_LAB, size: 1.8 }); w.lab.set(f, sun, 0.8);
  const stage2 = f >= 645, part2b = f >= 682;
  let ret: { p: THREE.Vector3 };
  if (!stage2) { const bk = ST1.blueK(f); placeBox(w, 0, LAB0, { blue: bk, marker: 1 });
    const mp = polar(BOX.MARK[1], BOX.MARK[0]), md = mp.clone().sub(atBlue(1).p).setY(0).normalize();
    const ks = ST1.ks.slice(0, 9).concat([{ f: 612, p: mp.clone().addScaledVector(md, -0.21), d: md }, { f: 645, p: mp.clone().addScaledVector(md, -0.21), d: md }]);
    ret = beeOnBox(w, 0, 0, f, ks, { tongue: seg(f, 614, 620), feelers: f > 614 ? 0.3 : 0.8 }); }
  else if (!part2b) { const bk = ST2.blueK(f); placeBox(w, 0, LAB0, { blue: bk, ring: seg(f, 655, 662) });
    ret = beeOnBox(w, 0, 0, f, ST2.ks.slice(0, 9).concat([{ f: 682, p: atBlue(1).p, d: atBlue(1).d }]), { feelers: 0.8 }); }
  else { const lk = E.inOutSine(seg(f, 684, 708)); placeBox(w, 0, LAB0, { blue: 1, lid: lk, ring: 1 });
    const ks: K[] = [{ f: 682, p: atRed(0).p, d: atRed(0).d }]; for (let i = 1; i <= 8; i++) { const k = i / 8, c = atRed(k); ks.push({ f: 684 + 24 * k, p: c.p, d: c.d }); }
    ks.push({ f: 714, p: polar(TARGET_A + 0.05, 0.86, LID_Y * 0.6), d: DRINK.d }, { f: 720, p: DRINK.p, d: DRINK.d });
    ret = beeOnBox(w, 0, 0, f, ks, { feelers: 0.8 }); }
  const bp = BW(w, 0, ret.p);
  const eye = part2b ? BW(w, 0, polar(-0.35, 1.95, 0.9)) : BW(w, 0, polar(0.2, 2.0, 0.85)), tgt = part2b ? BW(w, 0, polar(0.35, 0.75, 0.05)) : BW(w, 0, polar(0.55, 0.95, 0.05));
  const cam = look(P3(eye.clone().add(v3(0, 0, 0.1 * Math.sin(l / 40)))), P3(tgt.lerp(bp, 0.3)), 44);
  const wipe = (ctx: Ctx, env: Env) => { const k = seg(f, 641, 651); if (k <= 0 || k >= 1) return; ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
    const x = env.W * (1.2 * k - 0.1); ctx.fillStyle = "rgba(10,40,44,0.92)"; ctx.fillRect(x - env.W * 0.5, 0, env.W * 0.5, env.H); ctx.fillStyle = "#43f0d0"; ctx.fillRect(x - 10, 0, 20, env.H); ctx.restore(); };
  const markerW = BW(w, 0, polar(BOX.MARK[1], BOX.MARK[0], 0.03));
  return { cam, focus: bp, post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.18 } }, extra: wipe,
    labels: [{ at: markerW, text: "TEMPORARY BONUS", color: "#ffc61a", k: seg(f, 607, 615) * (1 - seg(f, 638, 644)), dx: 40, dy: -190 },
      { at: markerW, text: "BONUS REMOVED", color: "#a8c4e0", k: seg(f, 658, 666) * (1 - seg(f, 678, 682)), dx: 40, dy: -190 },
      { at: BW(w, 0, polar(TARGET_A, BOX.HOLE_AT, BOX.H + 0.02)), text: "FINAL REWARD ONLY", color: "#ffc61a", k: seg(f, 704, 710), dx: -60, dy: -170 }],
    pills: [TOP(l, "TRAINING STAGE 1 · BONUS FOR STEP 1", "#ffc61a", 8, 70, 26), TOP(l, "LATER STAGE · BONUS REMOVED", "#a8c4e0", 80, 9999, 28)] };
};

// ---------------------------------------------------------------- 7. WATCHING AND LEARNING (a demonstrator and an observer; rack focus)
const S7 = solve(724, { from: polar(0.0, 1.38), approach: 10, blue: 24, round: 22, red: 32, climb: 10 });
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "bee0", "bee1", "box0"]); const sun = light(w, f, v3(0.6, 0.1, 0), { sun: SUN_LAB, size: 1.8 }); w.lab.set(f, sun, 0.8);
  placeBox(w, 0, LAB0, { blue: S7.blueK(f), lid: S7.lidK(f) });
  const d = beeOnBox(w, 0, 0, f, S7.ks, { tongue: S7.drinkK(f), feelers: 0.8 });
  const obsK: K[] = [{ f: 720, p: polar(-0.55, 1.5), d: polar(0.1, 1.2).sub(polar(-0.55, 1.5)).normalize() }, { f: 770, p: polar(-0.5, 1.48), d: polar(0.3, 1.0).sub(polar(-0.5, 1.48)).normalize() },
    { f: 800, p: polar(-0.32, 1.32) }, { f: 840, p: polar(-0.25, 1.3), d: polar(0.4, 0.8).sub(polar(-0.25, 1.3)).normalize() }];
  const o = beeOnBox(w, 1, 0, f, obsK, { feelers: 1, headYaw: 0.3 * Math.sin(f / 9) });
  const dp = BW(w, 0, d.p), op = BW(w, 0, o.p);
  const t = tween(l, 0, 120, E.inOutSine), eye = BW(w, 0, v3(1.5 + 0.1 * t, 0.72 - 0.08 * t, 1.85)), tgt = op.clone().lerp(dp, 0.62).add(v3(0, -0.02, 0));
  const cam = look(P3(eye), P3(tgt), 42);
  const rack = sstep(780, 800, f), fd = (1 - rack) * eye.distanceTo(dp) + rack * eye.distanceTo(op);
  return { cam, focus: tgt, post: { ...LAB_P, dof: { focus: fd, aperture: 0.38 } },
    labels: [{ at: dp.clone().add(v3(0, 0.13, 0)), text: "DEMONSTRATOR", color: "#ffc61a", k: seg(f, 734, 742) * (1 - seg(f, 785, 791)), dx: -40, dy: -170 }, { at: op.clone().add(v3(0, 0.13, 0)), text: "OBSERVER", color: "#43f0d0", k: seg(f, 775, 783), dx: -40, dy: -170 }],
    pills: [TOP(l, "FREE TO WATCH AND INTERACT", "#43f0d0", 36, 9999, 28)] };
};

// ---------------------------------------------------------------- 8. ONE THIRD LEARNED IT (an observer solves it; then a proportion graphic)
const S8 = solve(846, { from: polar(-0.25, 1.3), approach: 10, blue: 24, round: 20, red: 30, climb: 10 });
const s8: ShotFn = (w, f, l) => {
  if (f < 946) {
    showOnly(w, ["sky", "lab", "bee1", "box0"]); const sun = light(w, f, v3(0.6, 0.1, -0.2), { sun: SUN_LAB, size: 1.8 }); w.lab.set(f, sun, 0.8);
    placeBox(w, 0, LAB0, { blue: S8.blueK(f), lid: S8.lidK(f) });
    const o = beeOnBox(w, 1, 0, f, S8.ks, { tongue: S8.drinkK(f), feelers: 0.8 });
    const op = BW(w, 0, o.p), tgtP = BW(w, 0, polar(TARGET_A, BOX.HOLE_AT, BOX.H + 0.02));
    const t = tween(f, 846, 940, E.inOutSine), eye = lerpV(BW(w, 0, polar(0.15, 1.8, 1.7)), BW(w, 0, polar(1.2, 1.9, 1.35)), t);
    const tgt = lerpV(v3(0.95, -0.2, 0.15), op.clone().lerp(tgtP, 0.5), t), cam = look(P3(eye), P3(tgt), 44);
    return { cam, focus: tgt, post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.2 } },
      labels: [{ at: op.clone().add(v3(0, 0.13, 0)), text: "OBSERVER BEE", color: "#43f0d0", k: seg(f, 850, 858) * (1 - seg(f, 905, 911)), dx: 70, dy: -160 }, { at: tgtP, text: "SOLVED!", color: "#ffc61a", k: seg(f, 926, 932), dx: -80, dy: -170 }],
      pills: [TOP(l, "AN OBSERVER, AT THE BOX", "#43f0d0", 10, 9999, 30)] };
  }
  showOnly(w, ["studio", "bee0", "bee1", "bee2", "mike"]); light(w, f, STUDIO0, { sun: SUN_STUDIO, size: 2.5, key: 0.9, fill: 0.5, fillC: "#5fa8b8", groundC: "#06262c", env: 0.35, rim: 1.6, rimDir: v3(-0.4, 0.6, -1), fog: ["#03121a", 14, 40] });
  w.studio.set({ gold: seg(f, 952, 960), grey: seg(f, 948, 956) });
  const pop = (k: number) => 1.5 * (0.6 + 0.4 * E.outBack(Math.min(1, k)));
  [0, 1, 2].forEach((i) => { const x = (i - 1) * 0.62, k = seg(f, 946 + i * 3, 956 + i * 3); beeAt(w, [0, 1, 2][i], STUDIO0.clone().add(v3(x - 0.06, 0, 0.03)), v3(1, 0, 0.35).normalize(), f, { ghost: i === 1 ? 0 : 1, feelers: 0.6 }, pop(k) * 0.85); });
  const mk = STUDIO0.clone().add(v3(0.78, 0, -0.95)); standMike(w, f, mk, yawTo(mk, STUDIO0.clone().add(v3(0, 0, 1.5))), { joy: f > 958, lift: 0.04 * Math.abs(Math.sin((f - 958) / 5)) * seg(f, 958, 964), look: STUDIO0.clone().add(v3(0, 0.2, 0)), scale: 0.75 });
  const t = tween(f, 946, 1005, E.inOutSine), cam = look(P3(STUDIO0.clone().add(v3(0.0, 1.05 - 0.1 * t, 3.2 - 0.25 * t))), P3(STUDIO0.clone().add(v3(0.0, -0.28, 0))), 46);
  return { cam, focus: STUDIO0, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.06 } },
    labels: [],
    pills: [TOP(l, "ABOUT 1 IN 3 OBSERVER BEES LEARNED", "#ffc61a", 110, 9999, 28), TOP(l, "WITH NO REWARD FOR STEP ONE", "#43f0d0", 115, 9999, 26, 0.31)] };
};

// ---------------------------------------------------------------- 9. SOCIAL LEARNING (a symmetric comparison)
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "box0", "box1", "bee1", "bee2", "mike"]); light(w, f, STUDIO0.clone().add(v3(0, 0.5, 0)), { sun: SUN_STUDIO, size: 2.8, key: 0.95, fill: 0.55, fillC: "#5fa8b8", groundC: "#06262c", env: 0.4, rim: 1.6, rimDir: v3(-0.2, 0.6, -1), fog: ["#03121a", 14, 40] });
  w.studio.set({ peds: 1 });
  const YAW = -1.25, SC = 0.7, L = STUDIO0.clone().add(v3(-0.88, 0.5, 0)), R = STUDIO0.clone().add(v3(0.88, 0.5, 0));
  placeBox(w, 0, L, { lid: 0, blue: 0 }, YAW, SC); placeBox(w, 1, R, { lid: 1, blue: 1 }, YAW, SC);
  const u = beeOnBox(w, 2, 0, f, [{ f: 1005, p: lidTop(1.7, 0.5) }, { f: 1060, p: lidTop(0.9, 0.45) }, { f: 1110, p: lidTop(0.5, 0.52) }], { feelers: 1 }, 1.0);
  beeOnBox(w, 1, 1, f, [{ f: 1005, p: DRINK.p, d: DRINK.d }], { tongue: 1, feelers: 0.3 }, 1.0);
  const mk = STUDIO0.clone().add(v3(0, 0, -0.85)), lp = L.clone().add(v3(0, 0.2, 0)), rp = R.clone().add(v3(0, 0.2, 0));
  const toR = seg(f, 1050, 1060), pk = seg(f, 1014, 1022) * (1 - seg(f, 1095, 1105));
  standMike(w, f, mk, yawTo(mk, STUDIO0.clone().add(v3(0, 0, 3))), { look: lerpV(rp, lp, 1 - toR), point: lerpV(rp, lp, 1 - toR), pointK: pk, joy: f > 1060, scale: 0.85 });
  const t = tween(l, 0, 105, E.inOutSine), cam = look(P3(STUDIO0.clone().add(v3(-0.15 + 0.3 * t, 2.1, 5.4))), P3(STUDIO0.clone().add(v3(-0.05 + 0.1 * t, 0.2, 0))), 46);
  void u;
  return { cam, focus: STUDIO0.clone().add(v3(0, 0.5, 0)), post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.05 } },
    labels: [{ at: L.clone().add(v3(0, 0.18, 0)), text: "ALONE: NOT SOLVED", color: "#a8c4e0", k: seg(f, 1064, 1072), dx: 30, dy: -250 }, { at: R.clone().add(v3(0, 0.18, 0)), text: "AFTER INTERACTION: SOLVED", color: "#ffc61a", k: seg(f, 1020, 1028), dx: -60, dy: -330 }],
    pills: [TOP(l, "SOME OBSERVERS LEARNED · NOT ALL", "#7dffb0", 51, 9999, 28)] };
};

// ---------------------------------------------------------------- 10. TINY BRAINS, AMAZING SKILLS (the garden; a pullback)
const fpath = (pts: THREE.Vector3[], t: number) => new THREE.CatmullRomCurve3(pts).getPoint(Math.min(1, Math.max(0, t)));
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "garden", "mike", "bee0", "bee1"]);
  const G = (x: number, y: number, z: number) => GARDEN0.clone().add(v3(x, y, z));
  const sun = light(w, f, G(0.6, 0.5, 0.2), { sun: SUN_GARDEN, size: 3.2, keyC: "#ffd49a", key: 1.05, fill: 0.85, fillC: "#bcd6ff", groundC: "#6a7a3a", rim: 1.4, rimC: "#ffd49a", rimDir: SUN_GARDEN, env: 0.55, warmSky: 0.55, fog: ["#e8d8b8", 16, 70] }); void sun;
  w.garden.pollenU.uT.value = f / FPS;
  w.scene.updateMatrixWorld(true);
  const top0 = w.garden.flowers[0].head.localToWorld(v3(0, 0.025, 0)), top1 = w.garden.flowers[1].head.localToWorld(v3(0, 0.025, 0));
  // bee 0 feeds, then lifts off toward the sun
  const tk = seg(f, 1124, 1215), p0 = fpath([top0, top0.clone().add(v3(-0.1, 0.25, 0.05)), top0.clone().add(v3(-0.7, 0.8, -0.4)), top0.clone().add(v3(-2.3, 2.0, -1.9))], E.inOutSine(tk));
  const p0n = fpath([top0, top0.clone().add(v3(-0.1, 0.25, 0.05)), top0.clone().add(v3(-0.7, 0.8, -0.4)), top0.clone().add(v3(-2.3, 2.0, -1.9))], E.inOutSine(Math.min(1, tk + 0.02)));
  const fly0 = sstep(1122, 1130, f), d0 = f < 1124 ? v3(-0.6, 0, 0.8).normalize() : p0n.clone().sub(p0).setY(0).normalize();
  if (tk < 0.999) beeAt(w, 0, p0.clone().add(v3(0, 0.015 * Math.sin(f / 3) * fly0, 0)), d0.lengthSq() > 0.5 ? d0 : v3(-0.6, 0, 0.8).normalize(), f, { fly: fly0, tongue: 1 - seg(f, 1116, 1124), pitch: 0.3 * (1 - fly0), feelers: 0.6 });
  // bee 1 flies in and lands on the second flower
  const lk = seg(f, 1110, 1152), p1 = fpath([top1.clone().add(v3(1.9, 0.9, 1.2)), top1.clone().add(v3(0.9, 0.5, 0.7)), top1.clone().add(v3(0.25, 0.15, 0.2)), top1], E.outCubic(lk));
  const fly1 = 1 - sstep(1146, 1154, f), d1 = v3(-0.75, 0, -0.55).normalize();
  beeAt(w, 1, p1.clone().add(v3(0, 0.012 * Math.sin(f / 3) * fly1, 0)), d1, f, { fly: fly1, tongue: seg(f, 1158, 1166), pitch: 0.25 * (1 - fly1), feelers: 0.6 });
  // Mike on the deck, waving
  const mk = G(1.55, w.garden.deckY + 0.025, 0.3), camEnd = G(0.7, 2.3, 5.3);
  standMike(w, f, mk, yawTo(mk, camEnd), { look: f < 1185 ? top1 : camEnd, wave: seg(f, 1189, 1197) * (1 - seg(f, 1300, 1315)), l, joy: f > 1195 });
  const t = tween(l, 0, 200, E.inOutCubic), eye = lerpV(top0.clone().add(v3(0.32, 0.06, 0.72)), camEnd, t), tgt = lerpV(top0.clone().add(v3(-0.05, 0.03, 0)), G(0.7, 0.45, 0.0), t);
  const cam = look(P3(eye), P3(tgt), 44);
  const fade = seg(f, 1296, 1320);
  return { cam, focus: tgt, post: { ...GARDEN_P, grade: { ...GARDEN_P.grade!, exposure: 1.06 * (1 - 0.22 * fade), vignette: 0.3 + 0.25 * fade }, dof: { focus: camDist(cam), aperture: 0.22 * (1 - t) + 0.05 } },
    pills: [TOP(l, "NATURE KEEPS SURPRISING US", "#ffc61a", 45, 9999, 30)] };
};

// ---------------------------------------------------------------- the shot wrapper
type View = { cam: CamState; focus: THREE.Vector3; post: PostOpts };
type Out = View & { labels?: Label[]; pills?: Pill[]; extra?: (ctx: Ctx, env: Env) => void };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "beeWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "beeCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.01, 300));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  w.bees.forEach((b) => { b.root.position.set(0, -200, 0); b.root.rotation.set(0, 0, 0); b.root.scale.setScalar(1); b.set({ f }); });
  w.boxes.forEach((b) => { b.root.position.set(0, -200, 0); b.root.rotation.set(0, 0, 0); b.root.scale.setScalar(1); b.set({}); });
  w.studio.set({}); w.lab.set(f, SUN_LAB, 0); w.garden.pollenU.uT.value = f / FPS;
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.near = 0.01; cam.far = 300;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  sunViewSet(w, cam);
  w.scene.updateMatrixWorld(true);
  drawPost(ctx, env, w.scene, cam, { ...out.post, sun: cam.position.clone().add(w.sky.u.uSun.value.clone().multiplyScalar(150)) });
  if (out.extra) out.extra(ctx, env);
  const labCam = cam.clone(); labCam.updateMatrixWorld(true);
  labels(ctx, env, labCam, (out.labels ?? []).filter((x) => x.text));
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, labCam, env);
};
void sstep; void TAU; void hash; void ARENA; void POND; void gardenH; void tangent;

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = beeScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 13, kind: "chime", variant: "sparkle", label: "bumblebees" },
  { frame: 131, kind: "pop", label: "box" },
  { frame: 224, kind: "press", variant: "soft", label: "blue tab" },
  { frame: 330, kind: "whoosh", variant: "soft", label: "the lid turns" },
  { frame: 366, kind: "ink", variant: "plip", label: "sugar revealed" },
  { frame: 462, kind: "tap", variant: "tock", label: "never" },
  { frame: 612, kind: "ink", variant: "plip", label: "temporary bonus" },
  { frame: 645, kind: "whoosh", variant: "air", label: "stage wipe" },
  { frame: 658, kind: "pop", variant: "tiny", label: "bonus removed" },
  { frame: 740, kind: "press", variant: "soft", label: "demonstrator" },
  { frame: 926, kind: "chime", variant: "sparkle", label: "solved" },
  { frame: 956, kind: "pop", label: "one in three" },
  { frame: 1052, kind: "chime", variant: "glint", label: "comparison" },
  { frame: 1124, kind: "whoosh", variant: "air", label: "take-off" },
  { frame: 1242, kind: "pop", label: "end" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const bee: Film = {
  meta: { title: "Bumblebees Can Learn From Each Other!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "question box blue red alone train watch third social finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
