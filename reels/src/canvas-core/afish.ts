// THESE FISH HAVE NATURAL ANTIFREEZE! A ~44 s vertical (9:16) 3D cartoon explainer, narrated. Established science, not
// a new discovery: Antarctic notothenioid fishes make antifreeze glycoproteins (AFGPs) that bind to tiny ice crystals
// and stop them growing, which helps keep their body fluids from freezing in seawater near -2 degrees C. A freezing-
// AVOIDANCE adaptation (not freeze tolerance), with limits; not all fish have it.
//
// Story in three sentences:
//   Setup:          Mike watches a notothen swim under the sea ice from his observation pod: it lives in water near -2 C.
//   Transformation: growing ice crystals would be dangerous; the fish's antifreeze glycoproteins stick to the crystals'
//                   faces and stop them growing (a side-by-side comparison), a natural protein, not car antifreeze.
//   Payoff:         the fish thrive in the Southern Ocean: built-in protection against ice. Nature is incredible.
// The token: the same silvery-brown notothen, and the same small pale-blue hexagonal crystal with its gold proteins.
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field, bloom, crepuscular rays from the lead
// in the ice, ACES and a colour grade. The world (afishWorld.ts): noise displacement (the ice ceiling, the seabed, the
// boulders, the lab's fluid); procedural modelling (the fish and its fins, the crystals and their arms, the protein
// chains, the pod, the tank); instanced foliage (swaying brown and red seaweed) plus instanced sponges, sea stars and
// fish; PBR (the silvery fish, Mike, the pod, ice and glass); PCF soft shadow maps; a water shader (the surface seen from
// below through the lead: Snell's window and glints); volumetric light (beams through the lead, god rays); HDR emissives
// (Mike's eyes, the proteins, the rings, the hologram); particle systems (marine snow, ice platelets, fluid particles).
//
// Honesty: the molecule scenes are a simplified model, not to scale and not microscopy; the comparison is illustrative.
//
// Clock: the narration (Kokoro, voice af_heart; films/afish/narration.json, baked in afishVoice.ts) is measured first;
// every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.

import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./afishVoice";
import { afishScore } from "./afishScore";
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
import { buildWorld, showOnly, boundAt, CEIL, LAB0, STUDIO0, leadZ, floorH, type World, type Crystal } from "./afishWorld";
import { sstep } from "./sandboxWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1263) on the 22-bar score: 1320 (44.0 s)
const CUTS = [0, 6, 16, 26, 34, 41, 49, 56, 63, 69].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["FISH WITH ANTIFREEZE?!", "AN ICY WORLD", "WHY DOESN'T IT FREEZE?", "THE SECRET PROTEINS", "THEY BIND TO ICE", "STOPPING GROWTH", "NOT A CHEMICAL ADDITIVE", "LIFE UNDER THE ICE", "EXTRAORDINARY EVOLUTION", "NATURE'S ANTIFREEZE"];
const TITLE_ACCENT = ["#5ff2ff", "#9fe8ff", "#bfe8ff", "#ffd24a", "#3af0c0", "#ffd24a", "#3af0c0", "#5ff2ff", "#ffd24a", "#5ff2ff"];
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
const SUB = { highlight: true, accent: "#ffd24a", color: "#ffffff", plate: "rgba(4,18,34,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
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
const NOTE = ["ARTISTIC ANIMATION · SOME ANTARCTIC FISH, NOT ALL", "ARTISTIC ANIMATION · NOT REAL FOOTAGE", "SIMPLIFIED MODEL · NOT TO SCALE", "SIMPLIFIED MODEL · NOT MICROSCOPY",
  "SIMPLIFIED MODEL · NOT TO SCALE", "ILLUSTRATIVE COMPARISON · NOT LAB DATA", "A NATURAL PROTEIN · NOT A CHEMICAL ADDITIVE", "ARTISTIC ANIMATION · NOT REAL FOOTAGE", "DIAGRAM AND ANIMAL SHOWN SEPARATELY", "ARTISTIC ANIMATION · BASED ON PUBLISHED RESEARCH"];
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


// ---------------------------------------------------------------- light, water and the school (set every frame so any frame renders alone)
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const lerpV = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const camDist = (c: CamState) => v3(...c.pos).distanceTo(v3(...c.target));
const yawTo = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(to.x - from.x, to.z - from.z);
const SUN_V = v3(0.12, 1, 0.3).normalize();
type LightO = { dir?: THREE.Vector3; key?: number; keyC?: string; size?: number; rim?: number; rimC?: string; rimDir?: THREE.Vector3; fill?: number; fillC?: string; groundC?: string; env?: number;
  fog?: [string, number, number]; warm?: number; warmAt?: THREE.Vector3; cool?: number; coolAt?: THREE.Vector3 };
const light = (w: World, f: number, focus: THREE.Vector3, o: LightO) => {
  const t = f / FPS; w.ocean.sway.uT.value = t; w.ocean.surfU.uT.value = t; w.ocean.beamU.uT.value = t; w.lab.u.uT.value = t; w.studio.weedU.uT.value = t;
  w.studio.holo.u.uPh.value = f * 0.2; w.lab.holo.u.uPh.value = f * 0.2;
  const P = w.ocean.period; w.ocean.snow.position.set(Math.sin(f / 90) * 0.12, -((f * 0.0032) % P), 0); w.ocean.plate.position.set(Math.sin(f / 70) * 0.1, -((f * 0.0018) % P), 0);
  const dir = o.dir ?? SUN_V;
  w.key.color.set(o.keyC ?? "#e8fbff"); w.key.intensity = 2.4 * (o.key ?? 1); w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(dir, 30);
  const c = w.key.shadow.camera as THREE.OrthographicCamera, s = o.size ?? 2; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = 70; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * s / 4096) * 2;
  w.rim.color.set(o.rimC ?? "#7fe8ff"); w.rim.intensity = 1.3 * (o.rim ?? 1); w.rim.target.position.copy(focus); w.rim.position.copy(focus).add((o.rimDir ?? v3(-0.5, 0.35, -1)).clone().normalize().multiplyScalar(10));
  w.fill.color.set(o.fillC ?? "#8fe0ff"); w.fill.groundColor.set(o.groundC ?? "#0a2440"); w.fill.intensity = 1.1 * (o.fill ?? 1);
  w.warm.intensity = o.warm ?? 0; w.warm.position.copy(o.warmAt ?? focus);
  w.cool.intensity = o.cool ?? 0; w.cool.position.copy(o.coolAt ?? focus);
  w.scene.environmentIntensity = o.env ?? 0.7;
  const fg = o.fog ?? ["#0a3a5e", 3, 24]; w.fog.color.set(fg[0]); w.fog.near = fg[1]; w.fog.far = fg[2];
};
const GRADE = { exposure: 1.1, temp: -0.03, tint: -0.01, contrast: 1.08, pivot: 0.38, saturation: 1.08, vibrance: 0.2, split: 0.26, shadows: "#04203a", highlights: "#e0fff4", lift: [0.004, 0.012, 0.02] as [number, number, number], vignette: 0.32 };
const OCEAN_P: PostOpts = { bloom: 0.72, threshold: 0.85, knee: 0.6, rays: 0.34, rayDecay: 0.965, haze: 0.016, hazeColor: "#2a8ab8", hazePhase: 0.4, sunColor: "#e8fcff", grade: { ...GRADE } };
const LAB_P: PostOpts = { bloom: 0.78, threshold: 0.8, knee: 0.6, rays: 0, rayDecay: 0.96, haze: 0, sunColor: "#e8fcff", grade: { ...GRADE, exposure: 1.12, vignette: 0.42 } };
const STUDIO_P: PostOpts = { bloom: 0.7, threshold: 0.85, knee: 0.6, rays: 0, rayDecay: 0.96, haze: 0, sunColor: "#e8fcff", grade: { ...GRADE, exposure: 1.1, vignette: 0.38 } };
const OCEAN_L = (w: World, f: number, focus: THREE.Vector3, o: LightO = {}) => light(w, f, focus, { size: 2, ...o });
const LAB_L = (w: World, f: number, focus: THREE.Vector3, o: LightO = {}) => light(w, f, focus, { dir: v3(0.3, 1, 0.6).normalize(), size: 2.5, key: 0.7, keyC: "#cff4ff", fill: 0.6, fillC: "#4ac8e8", groundC: "#02101c", rim: 1.2, rimC: "#5ff2ff", env: 0.5,
  fog: ["#02121e", 60, 200], cool: 2.5, coolAt: focus.clone().add(v3(-1.2, 1.0, 1.2)), warm: 1.6, warmAt: focus.clone().add(v3(1.2, 0.6, 1.0)), ...o });
const STUDIO_L = (w: World, f: number, focus: THREE.Vector3, o: LightO = {}) => light(w, f, focus, { dir: v3(0.4, 1, 0.7).normalize(), size: 3.5, key: 0.9, keyC: "#d8f0ff", fill: 0.8, fillC: "#4aa8d8", groundC: "#06101c", rim: 1.4, rimC: "#5ff2ff", rimDir: v3(0.6, 0.4, -1), env: 0.6,
  fog: ["#04101e", 30, 90], ...o });
type Out0 = { cam: CamState; focus: THREE.Vector3; post: PostOpts; sunAt?: THREE.Vector3; frontK?: number };

// the fish: a heading (dx, dz) gives the yaw; the school is a cloud of fixed offsets with a gentle wander
const FS = 0.3;
const yawOf = (d: THREE.Vector3) => Math.atan2(-d.z, d.x);
const OFF = Array.from({ length: 40 }, (_, i) => v3((hash(i, 1) - 0.5) * 2.4, (hash(i, 2) - 0.5) * 0.9, (hash(i, 3) - 0.5) * 1.8));
const fishAt = (w: World, i: number, p: THREE.Vector3, d: THREE.Vector3, f: number, o: { s?: number; rate?: number; pitch?: number } = {}) =>
  w.school.set(i, p, yawOf(d), o.pitch ?? 0, FS * (o.s ?? 1), f * 0.24 * (o.rate ?? 1) + i * 1.7);
const school = (w: World, f: number, c0: THREE.Vector3, d: THREE.Vector3, speed: number, n: number, spread: THREE.Vector3, from = 1) => {
  for (let k = 0; k < n; k++) { const i = from + k, o = OFF[i], wan = v3(Math.sin(f / 40 + i) * 0.08, Math.sin(f / 33 + i * 2) * 0.05, Math.cos(f / 47 + i) * 0.08);
    const p = c0.clone().addScaledVector(d, speed * f * (0.95 + 0.1 * hash(i, 5))).add(v3(o.x * spread.x, o.y * spread.y, o.z * spread.z)).add(wan);
    const dd = d.clone().add(v3(Math.cos(f / 40 + i) * 0.06, 0, -Math.sin(f / 47 + i) * 0.06)).normalize();
    fishAt(w, i, p, dd, f, { s: 0.85 + 0.3 * hash(i, 4), pitch: Math.cos(f / 33 + i * 2) * 0.05 }); } };
const LEAD_SUN = (x: number) => v3(x, CEIL + 30, leadZ(x));

/** Mike's observation pod (nose along +x after `yaw`), Mike in its dome looking at `look` */
type SubOpts = { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; l?: number; scale?: number };
const subAt = (w: World, f: number, at: THREE.Vector3, yaw: number, o: SubOpts = {}) => {
  const S = w.sub, sc = o.scale ?? 0.55, bob = Math.sin(f / 19) * 0.02;
  S.root.visible = true; S.root.position.copy(at).add(v3(0, bob, 0)); S.root.rotation.set(0, yaw, Math.sin(f / 27) * 0.02); S.root.scale.setScalar(sc);
  S.prop.rotation.x = f * 0.25; S.beams.forEach((b) => b.scale.set(0.5, 0.7, 0.7)); S.root.updateMatrixWorld(true);
  const seat = S.root.localToWorld(S.seat.clone()), ms = 0.42 * sc, ball = seat.clone().add(v3(0, 0.52 * ms, 0));
  const my = o.look ? yawTo(seat, o.look) : yaw + Math.PI / 2;
  poseMike(w, f, { at: [seat.x, seat.y, seat.z], scale: ms, yaw: my, look: o.look, joy: o.joy, surprise: o.surprise,
    arms: o.wave ? { right: { target: wave(ball, o.l ?? f, ms), weight: o.wave } } : {} });
  w.mike.shadow.visible = false;
  return ball;
};
const stand = (w: World, f: number, at: THREE.Vector3, yaw: number, o: { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; point?: THREE.Vector3; l?: number; scale?: number } = {}) => {
  const sc = o.scale ?? 1, ball = ballAt(f, P3(at), false, sc), arms: Record<string, LimbPose> = {};
  if (o.wave) arms.right = { target: wave(ball, o.l ?? f, sc), weight: o.wave };
  if (o.point) arms.left = { target: reach(ball, o.point, 0.55 * sc), weight: 1 };
  poseMike(w, f, { at: P3(at), yaw, look: o.look, joy: o.joy, surprise: o.surprise, arms, scale: sc }); return ball; };

// the lab sample: a crystal at a place, tilted to show its faces; proteins free (drifting) or bound (on its faces)
const TILT = new THREE.Euler(0.55, 0.3, 0.12);
const crystalAt = (c: Crystal, at: THREE.Vector3, R: number, arms: number, spin: number) => { c.root.visible = true; c.root.position.copy(at); c.root.rotation.set(TILT.x, TILT.y + spin, TILT.z); c.grow(R, arms); c.root.updateMatrixWorld(true); };
const freeAt = (i: number, f: number, c: THREE.Vector3, r0: number) => { const a = hash(i, 11) * TAU + f * 0.004 * (hash(i, 12) - 0.5), b = Math.acos(2 * hash(i, 13) - 1), d = r0 * (0.75 + 0.6 * hash(i, 14));
  return c.clone().add(v3(Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d * 0.7 + Math.sin(f / 50 + i) * 0.04, Math.sin(b) * Math.sin(a) * d)); };
const freeQ = (i: number, f: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(hash(i, 15) * TAU + f * 0.01, hash(i, 16) * TAU + f * 0.013, hash(i, 17) * TAU));
const PS = 0.6;                                                                // a protein's drawn size (exaggerated: not to scale)
const proteins = (w: World, c: Crystal, f: number, n: number, k: (i: number) => number, free0 = 0.9) => {
  const cw = c.root.position, qc = c.root.getWorldQuaternion(new THREE.Quaternion());
  for (let i = 0; i < n; i++) { const kk = k(i), b = boundAt(i, c.R, c.T, PS), bp = c.root.localToWorld(b.p.clone()), bq = qc.clone().multiply(b.q);
    const fp = freeAt(i, f, cw, free0), fq = freeQ(i, f), e = E.inOutCubic(kk);
    const p = fp.lerp(bp, e), q = fq.slerp(bq, e); w.lab.prot.set(i, p, q, PS); } };

// ---------------------------------------------------------------- 1. FISH WITH ANTIFREEZE?! (a macro reveal: a notothen glides past the lens, then Mike in his pod beneath the ice)
const POD1 = v3(0.4, 3.0, -0.6);
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["ocean", "school", "sub", "mike"]); w.setBulb(1);
  const fp = v3(-0.55 + 0.0062 * l, 3.36, 0.62), fd = v3(1, 0, -0.08).normalize(); fishAt(w, 0, fp, fd, f, { s: 1.05 });
  school(w, f, v3(-4.5, 3.9, -3.5), v3(1, 0, 0.05), 0.008, 10, v3(1.4, 1, 1.2));
  const ball = subAt(w, f, POD1, 0.45, { look: fp, surprise: E.outBack(seg(l, 30, 40)) * (1 - seg(l, 70, 84)) });
  OCEAN_L(w, f, lerpV(fp, POD1, 0.5), { size: 1.6 });
  const t = E.inOutCubic(seg(l, 18, 80));
  const eye = lerpV(v3(0.05, 3.42, 1.25), v3(0.55, 3.55, 2.35), t), tgt = lerpV(fp.clone().add(v3(0.05, 0, 0)), ball.clone().add(v3(-0.05, 0.05, 0)), E.inOutSine(seg(l, 24, 74)));
  const cam = look(P3(eye), P3(tgt), 44);
  return { cam, focus: fp, sunAt: LEAD_SUN(0.5), post: { ...OCEAN_P, dof: { focus: lerp(eye.distanceTo(fp), eye.distanceTo(ball), t), aperture: 0.08 } },
    labels: [{ at: fp.clone().add(v3(0.08, 0.02, 0)), text: "ANTARCTIC NOTOTHEN", color: "#5ff2ff", k: seg(f, 30, 38) * (1 - seg(f, 70, 76)), dx: 240, dy: -200 }],
    pills: [TOP(l, "SOME ANTARCTIC FISH", "#ffffff", 14, 9999, 26)] };
};

// ---------------------------------------------------------------- 2. AN ICY WORLD (a wide glide: a school of notothens beneath floating sea ice, light through a crack)
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["ocean", "school"]);
  const c0 = v3(-3.4, 3.9, -1.9), d = v3(1, 0.02, 0.1).normalize();
  school(w, f, c0.clone().addScaledVector(d, -0.012 * 90), d, 0.012, 26, v3(1.3, 1, 1.1), 0);
  const c = c0.clone().addScaledVector(d, 0.012 * (f - 90));
  OCEAN_L(w, f, c, { size: 3.5 });
  const t = E.inOutSine(seg(l, 0, 150));
  const eye = lerpV(v3(-4.2, 2.5, 3.0), v3(-1.6, 2.7, 2.6), t), tgt = c.clone().add(v3(0.3, 0.55, -0.4));
  const cam = look(P3(eye), P3(tgt), 50);
  return { cam, focus: c, sunAt: LEAD_SUN(c.x + 1), post: { ...OCEAN_P, dof: { focus: eye.distanceTo(c), aperture: 0.02 } },
    labels: [{ at: v3(c.x + 1.2, CEIL - 0.25, c.z - 1.2), text: "SEA ICE", color: "#bfe8ff", k: seg(f, 118, 126) * (1 - seg(f, 178, 184)), dx: -80, dy: 120 },
      { at: c.clone().add(v3(0.2, -0.3, 0.3)), text: "NEAR \u22122 \u00B0C", color: "#5ff2ff", k: seg(f, 192, 200), dx: 40, dy: -200 }],
    pills: [TOP(l, "SALTY SEAWATER STAYS LIQUID BELOW 0 \u00B0C", "#ffffff", 20, 9999, 24)] };
};

// ---------------------------------------------------------------- 3. WHY DOESN'T IT FREEZE? (a conceptual magnified view: one small ice crystal grows freely in liquid)
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["lab"]); w.lab.holo.u.uK.value = 0; w.lab.holo.mesh.visible = false; w.lab.divider.visible = false;
  const g = E.inOutSine(seg(l, 14, 140)), C = LAB0.clone().add(v3(0, 0.15, 0));
  crystalAt(w.lab.cA, C, 0.14 + 0.2 * g, 0.55 * sstep(0.25, 1, g), f * 0.004);
  LAB_L(w, f, C);
  const t = E.inOutSine(seg(l, 0, 150)), eye = C.clone().add(v3(0.15, 0.8 - 0.15 * t, 3.3 - 0.5 * t)), cam = look(P3(eye), P3(C.clone().add(v3(0, 0.05, 0))), 42);
  return { cam, focus: C, post: { ...LAB_P, dof: { focus: eye.distanceTo(C), aperture: 0.03 } },
    labels: [{ at: C.clone().add(v3(0.05, 0.05, 0.1)), text: "ICE CRYSTAL", color: "#bfe8ff", k: seg(f, 310, 318) * (1 - seg(f, 340, 346)), dx: 40, dy: -260 },
      { at: w.lab.cA.root.localToWorld(v3(w.lab.cA.R + 0.25, 0, 0)), text: "GROWING UNCHECKED", color: "#ff8a6a", k: seg(f, 346, 354), dx: -60, dy: 240 }],
    pills: [TOP(l, "WITHOUT PROTECTION", "#ffffff", 14, 9999, 26)] };
};

// ---------------------------------------------------------------- 4. THE SECRET PROTEINS (a match cut: a push into a hologram of the fish, to a sample of its body fluid)
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["lab"]); w.lab.divider.visible = false;
  const C = LAB0.clone().add(v3(0, 0.1, 0));
  const hk = 1 - seg(l, 26, 56); w.lab.holo.mesh.visible = hk > 0.01; w.lab.holo.u.uK.value = hk; w.lab.holo.mesh.position.copy(C).add(v3(0, 0.05, 0)); w.lab.holo.mesh.rotation.set(0, 0, 0);
  crystalAt(w.lab.cA, C, 0.2, 0, f * 0.004);
  const pk = seg(l, 30, 60); proteins(w, w.lab.cA, f, 18, () => 0, 0.6 + 0.35 * (1 - pk));
  LAB_L(w, f, C);
  const t = E.inOutCubic(seg(l, 0, 64)), eye = lerpV(C.clone().add(v3(0.2, 0.6, 6.2)), C.clone().add(v3(0.25, 0.42, 1.7)), t), cam = look(P3(eye), P3(C), 44);
  return { cam, focus: C, post: { ...LAB_P, dof: { focus: eye.distanceTo(C), aperture: 0.03 * t } },
    labels: [{ at: C.clone().add(v3(-0.02, 0.03, 0.05)), text: "TINY ICE CRYSTAL", color: "#bfe8ff", k: seg(f, 432, 440) * (1 - seg(f, 470, 476)), dx: -60, dy: -250 },
      { at: freeAt(3, f, C, 0.6), text: "ANTIFREEZE GLYCOPROTEINS", color: "#ffd24a", k: seg(f, 462, 470), dx: -120, dy: -230 }],
    pills: [TOP(l, "MADE BY THE FISH ITSELF", "#ffffff", 64, 9999, 26)] };
};

// ---------------------------------------------------------------- 5. THEY BIND TO ICE (a gentle orbit: the proteins settle onto the crystal's faces)
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["lab"]); w.lab.holo.mesh.visible = false; w.lab.divider.visible = false;
  const C = LAB0.clone().add(v3(0, 0.1, 0)); crystalAt(w.lab.cA, C, 0.24, 0, 0.2 + f * 0.003);
  proteins(w, w.lab.cA, f, 30, (i) => seg(l, 8 + i * 1.6, 34 + i * 1.6), 0.6);
  LAB_L(w, f, C);
  const a = 0.35 + 0.6 * E.inOutSine(seg(l, 0, 105)), R = 1.45, eye = C.clone().add(v3(Math.sin(a) * R, 0.55, Math.cos(a) * R)), cam = look(P3(eye), P3(C.clone().add(v3(0, 0.02, 0))), 42);
  return { cam, focus: C, post: { ...LAB_P, dof: { focus: eye.distanceTo(C), aperture: 0.03 } },
    labels: [{ at: C.clone(), text: "ICE CRYSTAL", color: "#bfe8ff", k: seg(f, 520, 528) * (1 - seg(f, 560, 566)), dx: -80, dy: -260 },
      { at: w.lab.cA.root.localToWorld(boundAt(1, 0.24, w.lab.cA.T, PS).p), text: "PROTEIN BINDING", color: "#ffd24a", k: seg(f, 548, 556), dx: 40, dy: -250 }],
    pills: [TOP(l, "THEY STICK TO THE ICE SURFACE", "#ffffff", 12, 9999, 26)] };
};

// ---------------------------------------------------------------- 6. STOPPING GROWTH (a symmetrical comparison: the same starting crystal with and without proteins)
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["lab"]); w.lab.holo.mesh.visible = false; w.lab.divider.visible = true;
  const CA = LAB0.clone().add(v3(-0.55, 0.15, 0)), CB = LAB0.clone().add(v3(0.55, 0.15, 0)), g = E.inOutSine(seg(l, 20, 112));
  crystalAt(w.lab.cA, CA, 0.16 + 0.16 * g, 0.38 * sstep(0.3, 1, g), 0); w.lab.cB.root.visible = true; crystalAt(w.lab.cB, CB, 0.16, 0, 0);
  proteins(w, w.lab.cB, f, 30, () => 1, 0.5);
  w.lab.divider.position.copy(LAB0).add(v3(0, 0.15, -0.2));
  LAB_L(w, f, LAB0.clone().add(v3(0, 0.15, 0)), { cool: 2.2, coolAt: CA.clone().add(v3(-0.4, 0.8, 1.0)), warm: 2.0, warmAt: CB.clone().add(v3(0.4, 0.8, 1.0)) });
  const t = E.inOutSine(seg(l, 0, 120)), C = LAB0.clone().add(v3(0, 0.15, 0)), eye = C.clone().add(v3(0, 0.55 - 0.05 * t, 4.4 - 0.2 * t)), cam = look(P3(eye), P3(C.clone().add(v3(0, -0.05, 0))), 42);
  return { cam, focus: C, post: { ...LAB_P, dof: { focus: eye.distanceTo(C), aperture: 0.012 } },
    labels: [{ at: CA.clone().add(v3(0, 0.12, 0)), text: "NO ANTIFREEZE", color: "#ff8a6a", k: seg(f, 624, 632), dx: 60, dy: -300 },
      { at: CB.clone().add(v3(0, 0.12, 0)), text: "WITH AFGPs", color: "#ffd24a", k: seg(f, 636, 644), dx: -50, dy: -300 },
      { at: CA.clone().add(v3(0, -0.2, 0)), text: "KEEPS GROWING", color: "#ff8a6a", k: seg(f, 676, 684), dx: 20, dy: 150 },
      { at: CB.clone().add(v3(0, -0.2, 0)), text: "GROWTH INHIBITED", color: "#3af0c0", k: seg(f, 700, 708), dx: -20, dy: 150 }],
    pills: [TOP(l, "SAME START · SAME CONDITIONS", "#ffffff", 10, 9999, 26)] };
};

// ---------------------------------------------------------------- 7. NOT A CHEMICAL ADDITIVE (Mike, a virtual presenter, beside a hologram of the fish and an inset of a coated crystal)
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "mike"]); w.setBulb(1);
  const S = w.studio; S.tank.visible = false; S.holo.mesh.visible = true; S.holo.u.uK.value = 1; S.holo.mesh.position.set(0.55, 1.3, -0.5); S.holo.mesh.scale.setScalar(1.7); S.holo.mesh.rotation.set(0, 0.25, 0);
  S.inset.visible = true; S.inset.position.set(-0.5, 1.8, -0.3); S.inset.rotation.set(0, 0.3, 0); S.insetC.root.rotation.set(0.5, 0.3 + f * 0.01, 0);
  const mk = STUDIO0.clone().add(v3(-0.25, 0, 0.55)), hf = STUDIO0.clone().add(S.holo.mesh.position), ins = STUDIO0.clone().add(S.inset.position);
  stand(w, f, mk, yawTo(mk, v3(STUDIO0.x + 0.2, 0, STUDIO0.z + 3)), { look: f < 800 ? hf : v3(STUDIO0.x, 1.2, STUDIO0.z + 4), point: f > 760 && f < 800 ? hf : undefined, joy: f > 812 && f < 835 });
  const C = STUDIO0.clone().add(v3(0, 0.8, -0.2)); STUDIO_L(w, f, C, { cool: 1.2, coolAt: hf.clone().add(v3(0, 0.6, 0.8)) });
  const t = E.inOutSine(seg(l, 0, 105)), eye = STUDIO0.clone().add(v3(-0.5 + 0.7 * t, 1.2, 4.0)), cam = look(P3(eye), P3(C.clone().add(v3(-0.1 + 0.2 * t, 0, 0))), 46);
  return { cam, focus: C, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.02 } },
    labels: [{ at: hf.clone().add(v3(0.2, 0.1, 0)), text: "EVOLVED NATURALLY", color: "#3af0c0", k: seg(f, 766, 774), dx: 40, dy: -150 },
      { at: ins, text: "COATED ICE CRYSTAL", color: "#ffd24a", k: seg(f, 784, 792) * (1 - seg(f, 808, 814)), dx: 0, dy: -190 }],
    pills: [TOP(l, "NOT THE ANTIFREEZE USED IN CARS", "#ffffff", 74, 9999, 26)] };
};

// ---------------------------------------------------------------- 8. LIFE UNDER THE ICE (tracking the same fish over a rocky seabed with seaweed, the ice above)
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["ocean", "school"]);
  const d = v3(1, 0, -0.12).normalize(), fp = v3(-2.4, 0, 0.9).addScaledVector(d, 0.011 * l); fp.y = Math.max(floorH(fp.x, fp.z), 0) + 1.05 + 0.05 * Math.sin(l / 20);
  fishAt(w, 0, fp, d, f, { s: 1.05 });
  school(w, f, v3(-3.5, 2.3, -1.6), v3(1, 0, -0.05), 0.011, 12, v3(1.6, 1.2, 1.2), 1);
  OCEAN_L(w, f, fp, { size: 1.4 });
  const eye = fp.clone().add(v3(-0.45 + 0.15 * Math.sin(l / 60), -0.3, 1.0)), tgt = fp.clone().add(v3(-0.08, 0.08, 0)), cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: fp, sunAt: LEAD_SUN(fp.x + 1), post: { ...OCEAN_P, dof: { focus: eye.distanceTo(fp), aperture: 0.06 } },
    labels: [{ at: fp.clone().add(v3(0.6, 0.9, -1.2)), text: "THE SOUTHERN OCEAN", color: "#5ff2ff", k: seg(f, 918, 926), dx: 0, dy: -120 }],
    pills: [TOP(l, "AT HOME AROUND ANTARCTICA", "#ffffff", 26, 9999, 26)] };
};

// ---------------------------------------------------------------- 9. EXTRAORDINARY EVOLUTION (a rack focus: from the crystal diagram to a healthy fish in a display tank)
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "mike", "school"]); w.setBulb(1);
  const S = w.studio; S.tank.visible = true; S.tank.position.set(0.45, 0, -0.7); S.holo.mesh.visible = false; S.inset.visible = true;
  S.inset.position.set(-0.2, 1.62, 0.55); S.inset.rotation.set(0, 0.1, 0); S.insetC.root.rotation.set(0.5, 0.3 + f * 0.01, 0);
  const ins = STUDIO0.clone().add(S.inset.position), tc = STUDIO0.clone().add(S.tank.position).add(v3(0, 0.75, 0));
  const a = f * 0.012, fp = tc.clone().add(v3(Math.cos(a) * 0.55, 0.05 * Math.sin(f / 25), Math.sin(a) * 0.2)), fd = v3(-Math.sin(a) * 0.55, 0, Math.cos(a) * 0.2).normalize();
  fishAt(w, 0, fp, fd, f, { s: 1.6, rate: 0.8 });
  const rk = E.inOutSine(seg(l, 24, 46)), mk = STUDIO0.clone().add(v3(-0.72, 0, -0.1));
  stand(w, f, mk, yawTo(mk, lerpV(ins, tc, 0.6)), { look: lerpV(ins, fp, rk), joy: f > 1000 && f < 1030, scale: 0.9 });
  const C = STUDIO0.clone().add(v3(0, 1.1, 0)); STUDIO_L(w, f, C, { warm: 1.0, warmAt: ins.clone().add(v3(0.3, 0.3, 0.6)), cool: 0.8, coolAt: tc.clone().add(v3(0, 0.9, 1.0)) });
  const eye = STUDIO0.clone().add(v3(0.1, 1.35, 4.0 - 0.25 * E.inOutSine(seg(l, 0, 90)))), cam = look(P3(eye), P3(STUDIO0.clone().add(v3(0.15, 1.0, 0))), 50);
  return { cam, focus: C, post: { ...STUDIO_P, dof: { focus: lerp(eye.distanceTo(ins), eye.distanceTo(fp), rk), aperture: 0.05 } },
    labels: [{ at: ins.clone().add(v3(0.25, 0.1, 0)), text: "SIMPLIFIED DIAGRAM", color: "#ffd24a", k: seg(f, 955, 963) * (1 - seg(f, 985, 991)), dx: 130, dy: 60 },
      { at: fp.clone().add(v3(0, 0.08, 0)), text: "A HEALTHY FISH", color: "#5ff2ff", k: seg(f, 988, 996), dx: 0, dy: -200 }],
    pills: [TOP(l, "A FREEZING-AVOIDANCE ADAPTATION", "#ffffff", 10, 9999, 24)] };
};

// ---------------------------------------------------------------- 10. NATURE'S ANTIFREEZE (a hero pullback: the school glides past the pod beneath the glowing ice; Mike smiles)
const POD10 = v3(0.6, 3.1, -0.4);
const s10: ShotFn = (w, f, l, _c, len) => {
  showOnly(w, ["ocean", "school", "sub", "mike"]); w.setBulb(1);
  const d = v3(1, 0, 0.06).normalize(), fp = v3(-1.0, 3.35, 0.55).addScaledVector(d, 0.009 * l); fishAt(w, 0, fp, d, f, { s: 1.05 });
  school(w, f, v3(-2.6, 3.75, -1.2), d, 0.01, 20, v3(1.5, 0.9, 1.1), 1);
  const joy = f > 1140 && f < 1215;
  subAt(w, f, POD10, 0.55, { look: f < 1140 ? fp : v3(POD10.x + 0.5, POD10.y, POD10.z + 5), joy, wave: E.inOutSine(seg(f, 1166, 1176)) * (1 - seg(f, 1222, 1234)), l });
  OCEAN_L(w, f, POD10, { size: 2.6 });
  const t = E.inOutCubic(seg(l, 0, 200)), eye = lerpV(v3(0.75, 3.35, 1.55), v3(-0.3, 2.75, 4.3), t), tgt = lerpV(POD10.clone().add(v3(-0.1, 0.15, 0)), v3(0.4, 3.7, -1.5), E.inOutSine(seg(l, 40, 220)));
  const cam = look(P3(eye), P3(tgt), 44 + 8 * t), fade = seg(l, len - 20, len);
  return { cam, focus: POD10, sunAt: LEAD_SUN(1.2), post: { ...OCEAN_P, dof: { focus: eye.distanceTo(POD10), aperture: 0.05 * (1 - t) } },
    labels: [{ at: POD10.clone().add(v3(-0.55, 0.05, 0.1)), text: "BUILT-IN PROTECTION", color: "#3af0c0", k: seg(f, 1089, 1097) * (1 - seg(f, 1140, 1146)), dx: 60, dy: -260 }],
    pills: [TOP(l, "ANTARCTIC NOTOTHENIOID FISHES", "#ffffff", 60, 9999, 24)],
    extra: (ctx, env) => { if (fade > 0) { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = `rgba(2,10,20,${fade})`; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); } } };
};

// ---------------------------------------------------------------- the shot wrapper
type Out = Out0 & { labels?: Label[]; pills?: Pill[]; extra?: (ctx: Ctx, env: Env) => void };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "afishWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "afishCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.01, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []); w.setBulb(1); w.school.hide(); w.lab.prot.hide(); w.lab.cA.root.visible = true; w.lab.cB.root.visible = false; w.lab.holo.mesh.visible = false; w.lab.divider.visible = false;
  w.studio.tank.visible = true; w.studio.tank.position.set(1.5, 0, -0.9); w.studio.inset.visible = true; w.studio.holo.mesh.visible = true; w.sub.root.visible = true;
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.near = 0.01; cam.far = 400;
  w.front.intensity = out.frontK ?? 0.7; w.front.position.copy(v3(...out.cam.pos)).add(v3(0, 0.3 * camDist(out.cam), 0)); w.front.target.position.copy(out.focus);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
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
void sstep; void AT; void sky; void wp; void tween; void walkCycle;

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = afishScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 30, kind: "chime", variant: "sparkle", label: "surprise chime" },
  { frame: 112, kind: "swish", variant: "soft", label: "underwater glide" },
  { frame: 330, kind: "tap", variant: "tock", label: "suspense accent" },
  { frame: 462, kind: "chime", variant: "glint", label: "discovery ping" },
  { frame: 548, kind: "tap", variant: "tickHi", label: "soft click" },
  { frame: 570, kind: "tap", variant: "tickHi", label: "soft click" },
  { frame: 700, kind: "chime", variant: "bell", label: "reveal accent" },
  { frame: 767, kind: "chime", variant: "glint", label: "light science tone" },
  { frame: 884, kind: "swish", variant: "soft", label: "gentle ocean" },
  { frame: 987, kind: "chime", variant: "sparkle", label: "warm accent" },
  { frame: 1070, kind: "riser", variant: "soft", label: "lift into the finish" },
  { frame: 1112, kind: "impact", variant: "soft", label: "against ice" },
  { frame: 1158, kind: "chime", variant: "sparkle", label: "uplifting finish" },
  { frame: 1300, kind: "pop", label: "end" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const afish: Film = {
  meta: { title: "These Fish Have Natural Antifreeze!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "antifreeze icy danger secret bind stop natural ocean evolve finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
