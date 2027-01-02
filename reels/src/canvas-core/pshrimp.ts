// THIS TINY SHRIMP MAKES A BUBBLE AS HOT AS THE SUN! A ~44 s vertical (9:16) 3D cartoon explainer, narrated.
// Established science: a pistol (snapping) shrimp shuts its oversized claw so fast that it shoots a jet of water; the
// jet's low pressure opens a cavitation bubble, and the bubble's collapse makes a shockwave, the loud snap and a brief
// flash of light. A 2001 study (Lohse, Schmitz and Versluis, Nature) estimated at least 5,000 K inside the collapsing
// bubble; the shrimp and the water around it do not heat up.
//
// Story in three sentences:
//   Setup:          on a sunny reef Mike meets a small shrimp with one huge claw.
//   Transformation: slowed down and enlarged, the snap shoots a jet, the jet opens a bubble, the bubble collapses into
//                   a shockwave and a tiny flash, and for an instant its inside reaches thousands of kelvin.
//   Payoff:         the shrimp itself stays cool; the trick stuns small prey and defends its home: nature's physicist.
// The token: the clear ring of the pressure wave, seen first as a mystery and last as a tool.
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field, bloom, god rays through the water,
// ACES and a colour grade. The world (pshrimpWorld.ts): noise displacement (the rippled sand, the boulders, the brain
// corals), procedural modelling (the shrimp, branching corals and sea fans, the reef fish, the jet and bubble), instanced
// foliage (swaying seagrass, soft corals and sea fans) plus instanced corals and fish; PBR (the shrimp's glossy shell,
// Mike, the glassy bubble); PCF soft shadow maps; a water shader (the surface seen from below: Snell's window, glints)
// and animated caustics on the sand; volumetric light (sunbeams, god rays); HDR emissives (Mike's eyes, fluorescent
// coral tips, the flash, the hot core); particle systems (plankton, rising bubbles, the cloud the shockwave pushes).
//
// Honesty: the shrimp is drawn large next to a small Mike; the jet, bubble, wave and flash are enlarged and slowed
// down (a reconstruction, not footage); the flash was measured with a light detector and is far too faint and brief to see.
//
// Clock: the narration (Kokoro, voice af_heart; films/pshrimp/narration.json, baked in pshrimpVoice.ts) is measured
// first; every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.

import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./pshrimpVoice";
import { pshrimpScore } from "./pshrimpScore";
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
import { buildWorld, showOnly, floorH, SURF, HOME, type World } from "./pshrimpWorld";
import { shrimpPose, setJet, setBubble, setWave, type Shrimp, type ShrimpPose } from "./shrimpWorld";
import { sstep } from "./sandboxWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1292) on the 22-bar score: 1320 (44.0 s)
const CUTS = [0, 10, 17, 24, 32, 39, 46, 57, 67, 74].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["A SHRIMP WITH A SUPERPOWER?!", "MEET THE PISTOL SHRIMP", "ONE LIGHTNING-FAST SNAP", "A BUBBLE FORMS", "THE BUBBLE COLLAPSES", "A FLASH OF LIGHT!", "AT LEAST 5,000 K", "THE SHRIMP STAYS COOL", "A SONIC HUNTING TRICK", "NATURE'S TINY PHYSICIST"];
const TITLE_ACCENT = ["#ffc61a", "#ff9a4a", "#5ff2ff", "#9feaff", "#9feaff", "#e8f4ff", "#ffb43a", "#5ff2ff", "#ffc61a", "#ffc61a"];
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
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#0a1a2e"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffc61a", color: "#ffffff", plate: "rgba(4,22,34,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(6,20,36,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const NOTE = ["ARTISTIC ANIMATION · SIZES STYLISED", "ARTISTIC ANIMATION · NOT REAL FOOTAGE", "SLOW-MOTION RECONSTRUCTION · NOT REAL FOOTAGE", "ENLARGED & SLOWED · NOT TO SCALE",
  "ENLARGED & SLOWED · NOT TO SCALE", "ILLUSTRATION · THE REAL FLASH IS FAR TOO FAINT TO SEE", "ILLUSTRATIVE GLOW · INSIDE THE BUBBLE ONLY", "ARTISTIC ANIMATION · SIZES STYLISED", "ARTISTIC ANIMATION · NO ANIMAL HARMED", "ARTISTIC ANIMATION · BASED ON PUBLISHED RESEARCH"];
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


// ---------------------------------------------------------------- light, water and the reef (set every frame so any frame renders alone)
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const lerpV = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const camDist = (c: CamState) => v3(...c.pos).distanceTo(v3(...c.target));
const yawTo = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(to.x - from.x, to.z - from.z);
const gy = (x: number, z: number) => floorH(x, z);
const SUN_V = v3(0.25, 1, 0.35).normalize();
type LightO = { dir?: THREE.Vector3; key?: number; keyC?: string; size?: number; rim?: number; rimC?: string; rimDir?: THREE.Vector3; fill?: number; fillC?: string; groundC?: string; env?: number;
  fog?: [string, number, number]; warm?: number; warmAt?: THREE.Vector3; dark?: number; caus?: number };
const light = (w: World, f: number, focus: THREE.Vector3, o: LightO) => {
  const t = f / FPS, R = w.reef; R.sway.uT.value = t; R.surfU.uT.value = t; R.beamU.uT.value = t; R.causU.uT.value = t; w.cloud.u.uT.value = t;
  const P = R.period; R.plankton.position.set(Math.sin(f / 90) * 0.1, -((f * 0.0025) % P), 0); R.rise.position.set(0, (f * 0.012) % P, 0);
  const dk = o.dark ?? 0; R.deepU.uDark.value = dk; R.causU.uK.value = (o.caus ?? 1) * (1 - 0.6 * dk); R.beamU.uK.value = 0.3 * (1 - 0.7 * dk);
  const dir = o.dir ?? SUN_V;
  w.key.color.set(o.keyC ?? "#fff2d8"); w.key.intensity = 2.15 * (o.key ?? 1) * (1 - 0.5 * dk); w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(dir, 30);
  const c = w.key.shadow.camera as THREE.OrthographicCamera, s = o.size ?? 1.5; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = 70; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * s / 4096) * 2;
  w.rim.color.set(o.rimC ?? "#8ff0ff"); w.rim.intensity = 1.3 * (o.rim ?? 1); w.rim.target.position.copy(focus); w.rim.position.copy(focus).add((o.rimDir ?? v3(-0.6, 0.4, -1)).clone().normalize().multiplyScalar(10));
  w.fill.color.set(o.fillC ?? "#9ff0ff"); w.fill.groundColor.set(o.groundC ?? "#c8a878"); w.fill.intensity = 0.72 * (o.fill ?? 1) * (1 - 0.45 * dk);
  w.warm.intensity = o.warm ?? 0; w.warm.position.copy(o.warmAt ?? focus);
  w.scene.environmentIntensity = (o.env ?? 0.8) * (1 - 0.4 * dk);
  const fg = o.fog ?? ["#1a7a8e", 4, 26]; w.fog.color.set(fg[0]).multiplyScalar(1 - 0.6 * dk); w.fog.near = fg[1]; w.fog.far = fg[2];
};
const GRADE = { exposure: 0.98, temp: 0.03, tint: -0.01, contrast: 1.08, pivot: 0.4, saturation: 1.1, vibrance: 0.22, split: 0.24, shadows: "#04303a", highlights: "#fff0d0", lift: [0.004, 0.012, 0.016] as [number, number, number], vignette: 0.3 };
const REEF_P: PostOpts = { bloom: 0.6, threshold: 0.9, knee: 0.6, rays: 0.36, rayDecay: 0.965, haze: 0.012, hazeColor: "#3ab8c8", hazePhase: 0.4, sunColor: "#fff4d8", grade: { ...GRADE } };
const MACRO_P: PostOpts = { bloom: 0.78, threshold: 0.82, knee: 0.6, rays: 0.16, rayDecay: 0.96, haze: 0.006, hazeColor: "#2a9ab8", hazePhase: 0.4, sunColor: "#fff4d8", grade: { ...GRADE, vignette: 0.4 } };
type Out0 = { cam: CamState; focus: THREE.Vector3; post: PostOpts; sunAt?: THREE.Vector3; frontK?: number };
const SKY_SUN = (focus: THREE.Vector3) => focus.clone().add(v3(3, 40, -14));

// the reef fish: a heading gives the yaw; a school is a cloud of fixed offsets with a gentle wander
const yawOf = (d: THREE.Vector3) => Math.atan2(-d.z, d.x);
const OFF = Array.from({ length: 30 }, (_, i) => v3((hash(i, 1) - 0.5) * 2.4, (hash(i, 2) - 0.5) * 0.8, (hash(i, 3) - 0.5) * 1.6));
const fishAt = (w: World, i: number, p: THREE.Vector3, d: THREE.Vector3, f: number, o: { s?: number; rate?: number; pitch?: number } = {}) =>
  w.fish.set(i, p, yawOf(d), o.pitch ?? 0, o.s ?? 0.28, f * 0.3 * (o.rate ?? 1) + i * 1.7);
const school = (w: World, f: number, c0: THREE.Vector3, d: THREE.Vector3, speed: number, n: number, spread: THREE.Vector3, from = 1, s = 0.28) => {
  for (let k = 0; k < n; k++) { const i = from + k, o = OFF[i], wan = v3(Math.sin(f / 40 + i) * 0.08, Math.sin(f / 33 + i * 2) * 0.05, Math.cos(f / 47 + i) * 0.08);
    const p = c0.clone().addScaledVector(d, speed * f * (0.95 + 0.1 * hash(i, 5))).add(v3(o.x * spread.x, o.y * spread.y, o.z * spread.z)).add(wan);
    const dd = d.clone().add(v3(Math.cos(f / 40 + i) * 0.06, 0, -Math.sin(f / 47 + i) * 0.06)).normalize();
    fishAt(w, i, p, dd, f, { s: s * (0.8 + 0.4 * hash(i, 4)), pitch: Math.cos(f / 33 + i * 2) * 0.05 }); } };

// the shrimp, its claw, its jet (after shrimp.ts): positions in world units, lengths along the jet in shrimp units
const SS = 0.55, MS = 0.42, RB = 0.075;                                          // shrimp and Mike scales; the bubble's radius
const PH = v3(0, 0, 0.45); PH.y = gy(PH.x, PH.z);                                // the shrimp at its burrow's mouth
type ShrOpts = { at: THREE.Vector3; scale?: number; yaw: number; pose?: ShrimpPose };
const placeShrimp = (w: World, f: number, o: ShrOpts) => { const s = w.shrimp;
  s.root.visible = true; s.root.position.copy(o.at); s.root.scale.setScalar(o.scale ?? SS); s.root.rotation.set(0, o.yaw, 0);
  shrimpPose(s, f, { blink: blinkAt(f, 4), ...o.pose }); s.root.updateMatrixWorld(true); };
const muzzleOf = (s: Shrimp) => wp(s.muzzle);
const dirOf = (s: Shrimp) => v3(0, 0, 1).applyQuaternion(s.palm.getWorldQuaternion(new THREE.Quaternion()));
const aimJet = (w: World, f: number, L: number, k: number) => { const s = w.shrimp;
  w.jet.root.position.copy(muzzleOf(s)); s.palm.getWorldQuaternion(w.jet.root.quaternion); const sx = s.root.scale.x; w.jet.root.scale.set(sx * 0.45, sx * 0.45, sx); setJet(w.jet, f, L, k); };
const alongJet = (s: Shrimp, d: number) => muzzleOf(s).addScaledVector(dirOf(s), d * s.root.scale.x);
const clawAt = (t: number, cock: [number, number], shut: number, dur = 2) => (t < shut ? E.outCubic(seg(t, cock[0], cock[1])) : 1 - E.inCubic(seg(t, shut, shut + dur)));
const kick = (t: number, at: number) => (t >= at ? Math.exp(-(t - at) / 4) * Math.sin((t - at) / 1.6) : 0);
const PROFILE = (w: World, f: number, pose: ShrimpPose = {}) => { placeShrimp(w, f, { at: PH, yaw: Math.PI / 2, pose: { open: 0, bob: 0.003, ...pose } }); w.shrimp.antennae.visible = true; };
const BUB = 0.42;                                                                 // where the bubble opens, along the jet
const cloudAt = (w: World, at: THREE.Vector3, k: number, front = 0, push = 0.1) => { const c = w.cloud; c.pts.visible = k > 0.01; c.pts.position.copy(at); c.pts.scale.setScalar(0.9); c.u.uK.value = k; c.u.uR.value = front / 0.9; c.u.uPush.value = push; };

const mikeAt = (w: World, f: number, at: THREE.Vector3, o: { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; point?: THREE.Vector3; l?: number; yaw?: number; lean?: number } = {}) => {
  const ball = ballAt(f, P3(at), true, MS), arms: Record<string, LimbPose> = {};
  if (o.wave) arms.right = { target: wave(ball, o.l ?? f, MS), weight: o.wave };
  if (o.point) arms.left = { target: reach(ball, o.point, 0.55 * MS), weight: 1 };
  poseMike(w, f, { at: P3(at), yaw: o.yaw ?? (o.look ? yawTo(at, o.look) : 0), look: o.look, joy: o.joy, surprise: o.surprise, arms, scale: MS, float: true, lean: o.lean }); return ball; };

// ---------------------------------------------------------------- 1. A SHRIMP WITH A SUPERPOWER?! (Mike meets the shrimp at its burrow; a fast macro push onto the claw)
const SH = v3(0.05, 0, 0.42); SH.y = gy(SH.x, SH.z);
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["reef", "burrow", "shrimp", "mike", "fish"]); w.setBulb(1);
  placeShrimp(w, f, { at: SH, yaw: 0.55, pose: { open: 0.25 + 0.15 * Math.sin(f / 20), look: 0.4 * Math.sin(f / 30) } });
  const M = v3(-0.55, SH.y + 0.14, 0.95), claw = wp(w.shrimp.palm);
  mikeAt(w, f, M, { look: claw, surprise: E.outBack(seg(l, 36, 46)) * (1 - seg(l, 96, 110)), lean: -0.15 * seg(l, 36, 44) });
  school(w, f, v3(-5, 1.5, -2.6), v3(1, 0, 0.06), 0.01, 12, v3(1.6, 0.8, 1.0), 1, 0.3);
  light(w, f, lerpV(SH, M, 0.4), { size: 1.6 });
  const t = E.inOutCubic(seg(l, 82, 128));
  const eye0 = v3(0.45, 0.85, 2.7).lerp(v3(0.3, 0.72, 2.2), E.inOutSine(seg(l, 0, 80))), eye1 = claw.clone().add(v3(0.55, 0.16, 0.42));
  const tgt = lerpV(v3(-0.25, 0.42, 0.55), claw.clone().add(v3(0, 0.05, 0)), t), eye = lerpV(eye0, eye1, t), cam = look(P3(eye), P3(tgt), lerp(48, 40, t));
  return { cam, focus: SH, sunAt: SKY_SUN(SH), post: { ...REEF_P, dof: { focus: eye.distanceTo(lerpV(SH, claw, t)), aperture: 0.02 + 0.05 * t } },
    labels: [{ at: wp(w.shrimp.body).add(v3(0, 0.06, 0)), text: "A TINY SHRIMP", color: "#ff9a4a", k: seg(l, 36, 44) * (1 - seg(l, 78, 84)), dx: 120, dy: -170 }],
    pills: [TOP(l, "NEARLY AS HOT AS THE SUN'S SURFACE?!", "#ffffff", 100, 9999, 26)] };
};

// ---------------------------------------------------------------- 2. MEET THE PISTOL SHRIMP (a slow macro orbit: the big snapping claw beside the small one; Mike behind for scale)
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["reef", "burrow", "shrimp", "mike", "fish"]); w.setBulb(1);
  placeShrimp(w, f, { at: SH, yaw: 0.55, pose: { open: 0.15, look: 0.2 * Math.sin(f / 26) } });
  const c = wp(w.shrimp.body).add(v3(0.04, 0.02, 0.05)), M = v3(0.95, SH.y + 0.2, -0.35);
  mikeAt(w, f, M, { look: c, wave: E.inOutSine(seg(l, 20, 30)) * (1 - seg(l, 60, 70)), l });
  school(w, f, v3(-4, 1.6, -3), v3(1, 0, 0.04), 0.01, 10, v3(1.6, 0.8, 1.0), 1, 0.3);
  light(w, f, c, { size: 1.2 });
  const a = 0.95 - 1.05 * E.inOutSine(seg(l, 0, 105)), R = 0.95, eye = c.clone().add(v3(Math.sin(a) * R, 0.32, Math.cos(a) * R)), cam = look(P3(eye), P3(c.clone().add(v3(0, 0.1, 0))), 44);
  return { cam, focus: c, sunAt: SKY_SUN(c), post: { ...REEF_P, dof: { focus: eye.distanceTo(c), aperture: 0.06 } },
    labels: [{ at: wp(w.shrimp.palm).add(v3(0, 0.04, 0)), text: "SNAPPING CLAW", color: "#ff7a3a", k: seg(f, 206, 214), dx: -140, dy: -230 },
      { at: wp(w.shrimp.small), text: "SMALL CLAW", color: "#ffd0a0", k: seg(f, 220, 228), dx: -170, dy: -320 }],
    pills: [TOP(l, "ALSO CALLED A SNAPPING SHRIMP", "#ffffff", 12, 9999, 26)] };
};

// ---------------------------------------------------------------- 3. ONE LIGHTNING-FAST SNAP (slow motion, in profile: the claw shuts; a narrow jet of water shoots out; particles show it)
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["reef", "burrow", "shrimp", "jet", "cloud"]);
  const shut = 14;
  PROFILE(w, f, { open: clawAt(l, [-12, 0], shut, 5), flick: 0.25 * Math.max(0, kick(l, shut)) });
  const jl = 1.3 * E.outCubic(seg(l, shut + 3, shut + 44));
  aimJet(w, f, jl, seg(l, shut + 2, shut + 6));
  const mz = muzzleOf(w.shrimp), tip = alongJet(w.shrimp, Math.max(0.2, jl));
  cloudAt(w, alongJet(w.shrimp, 0.5), 0.55);
  light(w, f, mz, { size: 0.9, dark: 0.15 });
  const t = E.inOutSine(seg(l, 10, 90)), tgt = lerpV(mz.clone().add(v3(-0.1, 0.06, 0)), alongJet(w.shrimp, 0.6).add(v3(0, 0.05, 0)), t), eye = tgt.clone().add(v3(-0.05, 0.1, 1.1 - 0.1 * t)), cam = look(P3(eye), P3(tgt), 42);
  return { cam, focus: mz, sunAt: SKY_SUN(mz), post: { ...MACRO_P, dof: { focus: eye.distanceTo(tgt), aperture: 0.06 } },
    labels: [{ at: wp(w.shrimp.dactyl), text: "CLAW SNAPS SHUT", color: "#ff9a4a", k: seg(f, 272, 280) * (1 - seg(f, 312, 318)), dx: 140, dy: -220 },
      { at: lerpV(mz, tip, 0.6), text: "HIGH-SPEED WATER JET", color: "#5ff2ff", k: seg(f, 322, 330), dx: 0, dy: -230 }],
    pills: [TOP(l, "SLOWED DOWN MANY TIMES", "#ffffff", 4, 9999, 26)] };
};

// ---------------------------------------------------------------- 4. A BUBBLE FORMS (around the jet's fast core the pressure drops and a small vapour bubble opens and grows)
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["reef", "burrow", "shrimp", "jet", "bubble", "cloud", "mike"]); w.setBulb(1);
  PROFILE(w, f); aimJet(w, f, 1.3, 1);
  const lowK = seg(l, 24, 50); (w.jet.low.material as THREE.MeshBasicMaterial).opacity = 0.16 * lowK * (0.85 + 0.15 * Math.sin(f / 4));
  w.jet.low.position.set(0, 0, BUB); w.jet.low.scale.set(0.18 + 0.03 * lowK, 0.18 + 0.03 * lowK, 0.32);
  const bp = alongJet(w.shrimp, BUB), r = RB * E.outCubic(seg(l, 60, 108)) + 0.003 * Math.sin(f / 3) * seg(l, 60, 70);
  w.bubble.root.position.copy(bp); setBubble(w.bubble, r, { wobble: 1, f });
  cloudAt(w, bp, 0.5);
  mikeAt(w, f, bp.clone().add(v3(-0.22, 0.0, -0.8)), { look: bp, surprise: seg(l, 100, 110) });
  light(w, f, bp, { size: 0.9, dark: 0.35 });
  const t = E.inOutSine(seg(l, 0, 120)), eye = bp.clone().add(v3(-0.12 + 0.06 * t, 0.08, 0.8 - 0.2 * t)), cam = look(P3(eye), P3(bp.clone().add(v3(-0.06, 0.05, 0))), 42);
  return { cam, focus: bp, sunAt: SKY_SUN(bp), post: { ...MACRO_P, dof: { focus: eye.distanceTo(bp), aperture: 0.05 } },
    labels: [{ at: bp.clone().add(v3(-0.05, 0.05, 0)), text: "LOW PRESSURE", color: "#b89aff", k: seg(f, 440, 448) * (1 - seg(f, 458, 462)), dx: -40, dy: -240 },
      { at: bp.clone().add(v3(0, r * 0.9, 0)), text: "CAVITATION BUBBLE", color: "#9feaff", k: seg(f, 460, 468), dx: 0, dy: -240 }],
    pills: [TOP(l, "A POCKET OF WATER VAPOUR", "#ffffff", 70, 9999, 26)] };
};

// ---------------------------------------------------------------- 5. THE BUBBLE COLLAPSES (locked macro: it squeezes in on itself and vanishes; a clean ring of pressure pushes the particles out)
const C5 = 26;
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["reef", "burrow", "shrimp", "jet", "bubble", "wave", "cloud"]);
  PROFILE(w, f); aimJet(w, f, 1.3, 1 - seg(l, 0, 18));
  const bp = alongJet(w.shrimp, BUB), r = l < C5 ? RB * (1 - E.inCubic(seg(l, 2, C5))) : 0, fl = l >= C5 ? Math.max(0, 1 - (l - C5) / 4) ** 1.5 : 0;
  w.bubble.root.position.copy(bp); setBubble(w.bubble, r, { wobble: 1 - seg(l, 2, 10), f, flash: 0.08 * fl });
  const sp = 0.011, R = Math.max(0, (l - C5) * sp);
  w.wave.root.position.copy(bp); setWave(w.wave, l - C5, { speed: sp, gap: 9, maxR: 1.0, n: 3 });
  cloudAt(w, bp, 0.6, R, 0.12);
  w.flashL.position.copy(bp); w.flashL.intensity = 1.0 * fl;
  light(w, f, bp, { size: 0.9, dark: 0.35 });
  const eye = bp.clone().add(v3(-0.02, 0.1, 0.95)), cam = look(P3(eye), P3(bp.clone().add(v3(-0.04, 0.06, 0))), 44);
  return { cam, focus: bp, sunAt: SKY_SUN(bp), post: { ...MACRO_P, dof: { focus: eye.distanceTo(bp), aperture: 0.04 } },
    labels: [{ at: bp.clone().add(v3(Math.min(R, 0.22) * 0.7, Math.min(R, 0.22) * 0.7, 0)), text: "SHOCKWAVE", color: "#9feaff", k: seg(f, 552, 560), dx: -100, dy: -170 }],
    pills: [TOP(l, "IN A FRACTION OF A MILLISECOND", "#ffffff", 20, 9999, 26)] };
};

// ---------------------------------------------------------------- 6. A FLASH OF LIGHT! (darker water; another collapse ends in a brief blue-white pinpoint; Mike watches from a distance)
const C6 = 70;
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["reef", "burrow", "shrimp", "bubble", "wave", "cloud", "mike"]); w.setBulb(0);
  PROFILE(w, f);
  const bp = alongJet(w.shrimp, BUB), r = l < C6 ? RB * (1 - E.inCubic(seg(l, 0, C6))) : 0, fl = l >= C6 ? Math.exp(-(l - C6) / 3.5) : 0;
  w.bubble.root.position.copy(bp); setBubble(w.bubble, r, { wobble: 0.5, f, flash: 0.16 * fl });
  w.wave.root.position.copy(bp); setWave(w.wave, l - C6, { speed: 0.011, gap: 9, maxR: 0.6, n: 2, k: 0.7 });
  cloudAt(w, bp, 0.35, Math.max(0, (l - C6) * 0.011), 0.08);
  w.flashL.position.copy(bp); w.flashL.intensity = 1.6 * fl;
  const M = bp.clone().add(v3(-0.55, -0.12, -0.9));
  mikeAt(w, f, M, { look: bp, surprise: 0.2 + 0.8 * seg(l, C6, C6 + 5), lean: -0.12 * seg(l, C6, C6 + 5) });
  light(w, f, bp, { size: 0.9, dark: 0.75 });
  const t = E.inOutSine(seg(l, 0, 105)), eye = bp.clone().add(v3(0.2 - 0.1 * t, 0.12, 0.85 - 0.15 * t)), cam = look(P3(eye), P3(bp.clone().add(v3(-0.08, 0.06, 0))), 44);
  return { cam, focus: bp, sunAt: SKY_SUN(bp), post: { ...MACRO_P, bloom: 0.9, dof: { focus: eye.distanceTo(bp), aperture: 0.04 } },
    labels: [{ at: bp.clone(), text: "A TINY, BRIEF FLASH", color: "#e8f4ff", k: seg(f, 657, 665), dx: 0, dy: -240 }],
    pills: [TOP(l, "MEASURED WITH A SENSITIVE LIGHT DETECTOR", "#ffffff", 16, 9999, 24)] };
};

// ---------------------------------------------------------------- 7. AT LEAST 5,000 K (a cutaway of the collapsing bubble: a small hot glow inside it, the water round it still blue)
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["reef", "burrow", "shrimp", "bubble", "cloud"]);
  PROFILE(w, f);
  const bp = alongJet(w.shrimp, BUB), sq = E.inOutSine(seg(l, 0, 150)), r = RB * (1.25 - 0.55 * sq) + 0.002 * Math.sin(f / 2.5) * sq, heat = E.inOutSine(seg(l, 40, 100));
  w.bubble.root.position.copy(bp); setBubble(w.bubble, r, { heat: heat * 0.32 * (1 + 0.08 * Math.sin(f / 1.7)), wobble: 0.4, f });
  w.warm.position.copy(bp); w.warm.intensity = 1.2 * heat;
  cloudAt(w, bp, 0.35);
  light(w, f, bp, { size: 0.9, dark: 0.55 });
  const t = E.inOutSine(seg(l, 0, 165)), eye = bp.clone().add(v3(0.1 - 0.06 * t, 0.06, 0.75 - 0.33 * t)), cam = look(P3(eye), P3(bp.clone().add(v3(-0.02, 0.03, 0))), 42);
  return { cam, focus: bp, sunAt: SKY_SUN(bp), post: { ...MACRO_P, dof: { focus: eye.distanceTo(bp), aperture: 0.05 } },
    labels: [{ at: bp.clone(), text: "AT LEAST 5,000 K INSIDE", color: "#ffb43a", k: seg(f, 786, 794), dx: 0, dy: -250 },
      { at: wp(w.shrimp.palm), text: "SHRIMP AND WATER: NORMAL", color: "#5ff2ff", k: seg(f, 820, 828), dx: 40, dy: 230 }],
    pills: [TOP(l, "LOHSE, SCHMITZ & VERSLUIS · NATURE, 2001", "#ffffff", 14, 9999, 24)] };
};

// ---------------------------------------------------------------- 8. THE SHRIMP STAYS COOL (the glow is gone at once; pull back to the ordinary shrimp by its shelter; Mike points from bubble to shrimp)
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["reef", "burrow", "shrimp", "bubble", "mike", "fish"]); w.setBulb(1);
  PROFILE(w, f, { open: 0.2, look: 0.3 * Math.sin(f / 24), bob: 0.008 });
  const bp = alongJet(w.shrimp, BUB), gone = seg(l, 14, 30), r = RB * 0.7 * (1 - gone), heat = 1 - gone;
  w.bubble.root.position.copy(bp); setBubble(w.bubble, r, { heat: heat * 0.32, wobble: 0.3, f });
  w.warm.position.copy(bp); w.warm.intensity = 1.2 * heat;
  const body = wp(w.shrimp.body), M = v3(-0.35, PH.y + 0.2, 0.75);
  const pt = l < 58 ? undefined : l < 92 ? bp : body;
  mikeAt(w, f, M, { look: pt ?? bp, point: pt, joy: l > 120 });
  school(w, f, v3(-4, 1.5, -2.8), v3(1, 0, 0.05), 0.01, 10, v3(1.6, 0.8, 1.0), 1, 0.3);
  light(w, f, lerpV(bp, body, 0.5), { size: 1.4, dark: 0.55 * (1 - seg(l, 20, 80)) });
  const t = E.inOutCubic(seg(l, 20, 112)), eye = lerpV(bp.clone().add(v3(0.02, 0.03, 0.3)), v3(0.15, 0.62, 2.35), t), tgt = lerpV(bp, v3(-0.15, 0.36, 0.45), t), cam = look(P3(eye), P3(tgt), lerp(40, 46, t));
  return { cam, focus: body, sunAt: SKY_SUN(body), post: { ...REEF_P, dof: { focus: eye.distanceTo(tgt), aperture: 0.05 * (1 - t) + 0.02 } },
    labels: [{ at: body.clone().add(v3(0, 0.06, 0)), text: "THE SHRIMP STAYS COOL", color: "#5ff2ff", k: seg(f, 893, 901), dx: -40, dy: -230 },
      { at: bp, text: "HEAT: ONE INSTANT, ONE TINY BUBBLE", color: "#ffb43a", k: seg(f, 932, 940) * (1 - seg(f, 984, 990)), dx: 60, dy: 210 }],
    pills: [] };
};

// ---------------------------------------------------------------- 9. A SONIC HUNTING TRICK (a small fish comes close; a snap; the ripple reaches it, it pauses, then darts away; the shrimp backs into its burrow)
const SN9 = 11;
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["reef", "burrow", "shrimp", "jet", "wave", "fish"]);
  const back = E.inOutSine(seg(l, 62, 100));
  placeShrimp(w, f, { at: lerpV(PH, v3(0, PH.y, 0.2), back), yaw: Math.PI / 2 + 0.5 * back, pose: { open: clawAt(l, [-20, 0], SN9, 2), flick: 0.3 * Math.max(0, kick(l, SN9)), walk: back > 0 && back < 1 ? l / 14 : undefined } });
  aimJet(w, f, 1.0 * E.outCubic(seg(l, SN9 + 1, SN9 + 8)), seg(l, SN9 + 1, SN9 + 3) * (1 - seg(l, SN9 + 8, SN9 + 18)));
  const mz = alongJet(w.shrimp, 0.42);
  w.wave.root.position.copy(mz); setWave(w.wave, l - SN9 - 6, { speed: 0.03, gap: 7, maxR: 1.4, n: 3 });
  // the little fish: swims in (-x), pauses as the ripple reaches it (no harm shown), then darts away (+x)
  const arrive = E.outCubic(seg(l, 0, 18)), dart = E.inCubic(seg(l, 46, 70)), stun = seg(l, 24, 28) * (1 - seg(l, 44, 48));
  const fp = v3(1.2 - 0.45 * arrive + 2.6 * dart, PH.y + 0.18 + 0.02 * Math.sin(f / 9) + 0.25 * dart, 0.5 - 0.3 * dart);
  w.fish.u.uAmp.value = 0.12;
  fishAt(w, 0, fp, v3(dart > 0.01 ? 1 : -1, 0, 0), f, { s: 0.2, rate: stun > 0.5 ? 0.1 : dart > 0 ? 2.5 : 1, pitch: 0.12 * stun });
  school(w, f, v3(-4, 1.6, -3), v3(1, 0, 0.05), 0.01, 8, v3(1.6, 0.8, 1.0), 1, 0.3);
  light(w, f, v3(0.4, 0.25, 0.4), { size: 1.4 });
  const t = E.inOutSine(seg(l, 0, 105)), tgt = v3(0.45 - 0.35 * t, PH.y + 0.32, 0.35), eye = tgt.clone().add(v3(0.1, 0.3, 1.75)), cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, sunAt: SKY_SUN(tgt), post: { ...REEF_P, dof: { focus: eye.distanceTo(tgt), aperture: 0.025 } },
    labels: [{ at: fp.clone().add(v3(0, 0.06, 0)), text: "STUNS SMALL PREY", color: "#ffc61a", k: seg(f, 1030, 1038) * (1 - seg(f, 1050, 1056)), dx: -200, dy: -220 },
      { at: v3(0, PH.y + 0.3, 0.05), text: "DEFENDS ITS HOME", color: "#5ff2ff", k: seg(f, 1074, 1082), dx: -40, dy: -260 }],
    pills: [TOP(l, "THE SNAP IS ONE OF THE LOUDEST SOUNDS IN THE SEA", "#ffffff", 12, 9999, 22)] };
};

// ---------------------------------------------------------------- 10. NATURE'S TINY PHYSICIST (a hero shot on top of its rock, claw raised; Mike waves; pull back to the sunlit reef)
const TOPP = v3(0.02, 0, -0.02);
const s10: ShotFn = (w, f, l, _c, len) => {
  showOnly(w, ["reef", "burrow", "shrimp", "mike", "fish"]); w.setBulb(1);
  TOPP.y = w.burrow.position.y + 0.42;
  placeShrimp(w, f, { at: TOPP, yaw: 0.5, pose: { open: 0.35 + 0.1 * Math.sin(f / 18), clawLift: 0.8, look: 0.3 * Math.sin(f / 30), bob: 0.006 } });
  const M = v3(0.62, PH.y + 0.22, -0.15), body = wp(w.shrimp.body);
  mikeAt(w, f, M, { look: f < 1166 ? body : v3(0.6, 0.5, 4), joy: f > 1150 && f < 1240, wave: E.inOutSine(seg(f, 1166, 1176)) * (1 - seg(f, 1236, 1246)), l });
  school(w, f, v3(-3.5, 1.3, -2.2), v3(1, 0.02, 0.08), 0.011, 18, v3(1.6, 0.9, 1.1), 1, 0.3);
  light(w, f, lerpV(body, M, 0.4), { size: 2.2 });
  const t = E.inOutCubic(seg(l, 0, 190)), eye = lerpV(v3(0.55, 0.75, 1.75), v3(0.9, 1.15, 3.4), t), tgt = lerpV(v3(0.3, 0.55, 0), v3(0.2, 0.75, -0.6), t);
  const cam = look(P3(eye), P3(tgt), 44 + 6 * t), fade = seg(l, len - 20, len);
  return { cam, focus: body, sunAt: SKY_SUN(body), post: { ...REEF_P, dof: { focus: eye.distanceTo(body), aperture: 0.04 * (1 - t) } },
    labels: [{ at: wp(w.shrimp.palm), text: "TINY CLAW, BIG PHYSICS", color: "#ffc61a", k: seg(f, 1122, 1130) * (1 - seg(f, 1176, 1182)), dx: -80, dy: -230 }],
    pills: [TOP(l, "PISTOL (SNAPPING) SHRIMP · ALPHEIDAE", "#ffffff", 80, 9999, 24)],
    extra: (ctx, env) => { if (fade > 0) { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = `rgba(2,14,20,${fade})`; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); } } };
};

// ---------------------------------------------------------------- the shot wrapper
type Out = Out0 & { labels?: Label[]; pills?: Pill[]; extra?: (ctx: Ctx, env: Env) => void };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const PQ = new THREE.Quaternion();
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "pshrimpWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "pshrimpCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.005, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []); w.setBulb(1); w.fish.hide(); w.fish.u.uAmp.value = 0.12;
  w.shrimp.antennae.visible = true; w.shrimp.root.position.set(0, -300, 0);
  w.jet.root.position.set(0, -300, 0); w.jet.root.quaternion.identity(); w.jet.root.scale.setScalar(1); setJet(w.jet, f, 0, 0);
  (w.jet.low.material as THREE.MeshBasicMaterial).opacity = 0; w.jet.low.scale.setScalar(1); w.jet.low.position.set(0, 0, 0);
  w.bubble.root.position.set(0, -300, 0); setBubble(w.bubble, 0); w.wave.root.position.set(0, -300, 0); setWave(w.wave, -1);
  w.cloud.u.uK.value = 0; w.cloud.u.uR.value = 0; w.flashL.intensity = 0; w.warm.intensity = 0;
  w.cloud.u.uScale.value = env.H * 0.0016 * 2;
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  { const d = camDist(out.cam); out.cam = { ...out.cam, target: [out.cam.target[0], out.cam.target[1] + 0.05 * d, out.cam.target[2]] }; }   // tilt up: subjects sit lower, clear of the titles
  w.front.intensity = out.frontK ?? 0.45; w.front.position.copy(v3(...out.cam.pos)).add(v3(0, 0.3 * camDist(out.cam), 0)); w.front.target.position.copy(out.focus);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.near = 0.005; cam.far = 400; cam.updateProjectionMatrix();
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(PQ); o.quaternion.copy(PQ.invert().multiply(cam.quaternion)); } });
  w.scene.updateMatrixWorld(true);
  drawPost(ctx, env, w.scene, cam, { ...out.post, sun: out.sunAt ?? cam.position.clone().add(SUN_V.clone().multiplyScalar(150)) });
  const labCam = cam.clone(); labCam.updateMatrixWorld(true);
  if (out.extra) out.extra(ctx, env);
  labels(ctx, env, labCam, (out.labels ?? []).filter((x) => x.text));
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, labCam, env);
};
void sstep; void AT; void sky; void tween; void walkCycle; void SURF; void HOME; void lerp;

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = pshrimpScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 38, kind: "chime", variant: "sparkle", label: "surprise" },
  { frame: 152, kind: "swish", variant: "soft", label: "underwater orbit" },
  { frame: 269, kind: "tap", variant: "tickHi", label: "claw click" },
  { frame: 322, kind: "swish", variant: "soft", label: "water jet" },
  { frame: 460, kind: "chime", variant: "glint", label: "bubble forms" },
  { frame: 470, kind: "riser", variant: "soft", label: "bubble squeezes" },
  { frame: 506, kind: "impact", variant: "soft", label: "bubble collapses" },
  { frame: 655, kind: "chime", variant: "sparkle", label: "tiny flash" },
  { frame: 786, kind: "chime", variant: "bell", label: "5,000 K" },
  { frame: 893, kind: "chime", variant: "glint", label: "stays cool" },
  { frame: 1016, kind: "tap", variant: "tock", label: "snap" },
  { frame: 1146, kind: "chime", variant: "sparkle", label: "incredible" },
  { frame: 1300, kind: "pop", label: "end" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const pshrimp: Film = {
  meta: { title: "This Tiny Shrimp Makes a Bubble as Hot as the Sun!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 140,
    score: { tempo: BPM, form: "reef meet snap bubble collapse flash heat cool home finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
