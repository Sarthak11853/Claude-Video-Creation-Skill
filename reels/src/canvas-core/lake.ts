// FROZEN LAKES CAN SING?! A ~44 s vertical (9:16) 3D cartoon explainer, narrated. Established winter science, not a
// new discovery; every scene is an illustration and every ice sound in the mix is an illustrative effect.
//
// Story in three sentences:
//   Setup:          at sunrise Mike, on a snowy bank, hears strange sounds roll across a frozen lake: the ice itself.
//   Transformation: as temperatures rise and fall the ice expands and contracts; held in by the shore, stress builds
//                   until the ice cracks or flexes, sending vibrations racing through it.
//   Payoff:         the whole lake acts like a giant drumhead (booms, groans, laser-like sounds), but the sounds are no
//                   safety test: when a lake sings, that is physics in action.
// The token: the one lake, its hero crack and the schematic sound ring.
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field, bloom, crepuscular rays from the
// sunrise, haze, ACES and a colour grade. The world (lakeWorld.ts): noise displacement (the snowy basin, the mountains,
// the boulders, the shores); procedural modelling (pines, the platform, the drum, the section); instanced foliage (900
// snowy pines, swaying) and boulders; PBR (Mike, lacquer, brass, chrome, wood, slab ice); PCF soft shadow maps; water
// shaders (the open inlet, the water under the ice in the section); a custom ice shader; volumetric light (rays, haze);
// HDR emissives (the crack, sound rings, arrows, lanterns, Mike); particle systems (snow and diamond dust).
//
// Honesty: Mike always stays on land, nobody walks on the ice; the waves, rings and arrows are schematic and exaggerated
// (not visible sound); the drumhead is an analogy; the sounds do not indicate whether ice is safe.
//
// Clock: the narration (Kokoro, voice af_heart; films/lake/narration.json, baked in lakeVoice.ts) is measured first;
// every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.

import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./lakeVoice";
import { lakeScore } from "./lakeScore";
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
import { buildWorld, showOnly, lakeH, LC, RX, RZ, HOLE, PLAT, SEC, LAKE0, STUDIO0, DRUM0, type World, type Arrow } from "./lakeWorld";
import { sstep } from "./sandboxWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1293) on the 22-bar score: 1320 (44.0 s)
const CUTS = [0, 9, 15, 24, 31, 39, 47, 53, 64, 73].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["LAKES CAN SING?!", "NO SPEAKERS REQUIRED", "TEMPERATURE CHANGES", "PRESSURE BUILDS", "CRACK!", "VIBRATIONS TRAVEL", "A GIANT DRUMHEAD", "NATURE'S STRANGE SOUNDS", "NOT A SAFETY TEST", "NATURE HAS A VOICE"];
const TITLE_ACCENT = ["#5ff2ff", "#43f0d0", "#ffb040", "#ff8a3a", "#bff6ff", "#5ff2ff", "#ffc61a", "#43f0d0", "#ffc61a", "#ffb040"];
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
const NOTE = ["ILLUSTRATION · ILLUSTRATIVE SOUND EFFECTS", "ILLUSTRATION · NOT REAL FOOTAGE", "SIMPLIFIED DIAGRAM · EXAGGERATED MOTION", "SIMPLIFIED DIAGRAM · NOT TO SCALE",
  "MIKE STAYS ON LAND · NOBODY ON THE ICE", "WAVES ARE SCHEMATIC · NOT VISIBLE SOUND", "AN ANALOGY · NOT AN EXACT MATCH", "ILLUSTRATIVE SOUND EFFECTS", "NEVER USE SOUND TO JUDGE ICE SAFETY", "ILLUSTRATION · NOT REAL FOOTAGE"];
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
const SUN_RISE = v3(-0.78, 0.17, -0.6).normalize(), SUN_STUDIO = v3(0.45, 0.8, 0.4).normalize();
type LightO = { sun: THREE.Vector3; key?: number; keyC?: string; size?: number; rim?: number; rimC?: string; rimDir?: THREE.Vector3; fill?: number; fillC?: string; groundC?: string; top?: number; env?: number; sunK?: number; warmSky?: number;
  fog?: [string, number, number]; warm?: number; warmAt?: THREE.Vector3 };
const light = (w: World, f: number, focus: THREE.Vector3, o: LightO) => {
  w.sky.u.uSun.value.copy(o.sun); w.sky.u.uK.value = o.sunK ?? 1; w.sky.u.uWarm.value = o.warmSky ?? 0; w.sway.uT.value = f / FPS;
  w.water.uT.value = f / FPS; w.water.uSunW.value.copy(o.sun); w.lake.iceU.uT.value = f / FPS; w.lake.iceU.uSunW.value.copy(o.sun); w.lake.iceU.uWarm.value = o.warmSky ?? 0;
  w.snow.u.uT.value = f / FPS; w.snow.u.uSunW.value.copy(o.sun); w.section.wU.uT.value = f / FPS; w.lake.setFrags(f);
  w.key.color.set(o.keyC ?? "#ffe7c0"); w.key.intensity = 3.2 * (o.key ?? 1); w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(o.sun, 30);
  const c = w.key.shadow.camera as THREE.OrthographicCamera, s = o.size ?? 2; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = 60; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * s / 4096) * 2;
  w.rim.color.set(o.rimC ?? "#ffd090"); w.rim.intensity = 1.4 * (o.rim ?? 1); w.rim.target.position.copy(focus); w.rim.position.copy(focus).add((o.rimDir ?? v3(-0.3, 0.5, -1)).clone().normalize().multiplyScalar(10));
  w.fill.color.set(o.fillC ?? "#cfe4ff"); w.fill.groundColor.set(o.groundC ?? "#a8b8d0"); w.fill.intensity = 0.9 * (o.fill ?? 1);
  w.front.color.set("#fff2e0"); w.front.intensity = 0.45; w.front.target.position.copy(focus); w.front.position.copy(focus).add(v3(2, 3, 10));
  w.top.intensity = 0.7 * (o.top ?? 1); w.top.target.position.copy(focus); w.top.position.copy(focus).add(v3(0.5, 10, 1));
  w.warm.intensity = o.warm ?? 0; w.warm.position.copy(o.warmAt ?? focus);
  w.scene.environmentIntensity = o.env ?? 0.6;
  const fg = o.fog ?? ["#e8d8d0", 30, 140]; w.fog.color.set(fg[0]); w.fog.near = fg[1]; w.fog.far = fg[2]; w.lake.iceU.uFogC.value.set(fg[0]); w.lake.iceU.uFog.value.set(fg[1], fg[2]);
  return o.sun;
};
const GRADE = { exposure: 0.98, temp: 0.04, tint: 0, contrast: 1.1, pivot: 0.42, saturation: 1.08, vibrance: 0.2, split: 0.32, shadows: "#0b2f4a", highlights: "#ffc888", lift: [0.004, 0.01, 0.016] as [number, number, number], vignette: 0.3 };
const LAKE_P: PostOpts = { bloom: 0.5, threshold: 1.05, knee: 0.6, rays: 0.4, rayDecay: 0.966, haze: 0.01, hazeColor: "#ffd0a8", hazePhase: 0.55, sunColor: "#ffc88a", grade: { ...GRADE, temp: 0.06, exposure: 0.9, contrast: 1.16, saturation: 1.15 } };
const STUDIO_P: PostOpts = { bloom: 0.62, threshold: 1.0, knee: 0.6, rays: 0, rayDecay: 0.96, haze: 0, sunColor: "#ffe0a8", grade: { ...GRADE, exposure: 1.04, temp: 0.0, shadows: "#06262c", vignette: 0.36 } };
const L = (x: number, y: number, z: number) => LAKE0.clone().add(v3(x, y, z));
const LH = (x: number, z: number, dy = 0) => L(x, Math.max(lakeH(x, z), 0.02) + dy, z);
const IL = (x: number, z: number) => new THREE.Vector2(x - LC.x, z - LC.z);          // lake-local -> ice-local
const LAKE_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => light(w, f, focus, { sun: SUN_RISE, size: 2.5, keyC: "#ffc890", key: 1.05, fill: 0.8, fillC: "#a8c0ec", groundC: "#8a9cbc",
  rim: 1.8, rimC: "#ffc070", rimDir: SUN_RISE, env: 0.5, warmSky: 1, fog: ["#d4d4e4", 70, 300], ...o });
const STUDIO_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => light(w, f, focus, { sun: SUN_STUDIO, size: 4, key: 0.9, fill: 0.7, fillC: "#7fb8d8", groundC: "#0c2a36", env: 0.55, rim: 1.6, rimC: "#ffc070", rimDir: v3(-0.6, 0.3, -1), fog: ["#06182c", 20, 60], ...o });

type StandO = { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; point?: THREE.Vector3; pointK?: number; l?: number; scale?: number; lift?: number; tilt?: number };
const standMike = (w: World, f: number, at: THREE.Vector3, yaw: number, o: StandO = {}) => {
  const sc = o.scale ?? 1, ball = ballAt(f, P3(at), false, sc), arms: Record<string, LimbPose> = {};
  if (o.wave) arms.right = { target: wave(ball, o.l ?? f, sc), weight: o.wave };
  if (o.point && (o.pointK ?? 0) > 0) arms.left = { target: reach(ball, o.point, 0.5 * sc), weight: o.pointK ?? 0 };
  poseMike(w, f, { at: P3(at), yaw, look: o.look, joy: o.joy, surprise: o.surprise, arms, scale: sc, lift: o.lift, tilt: o.tilt });
  return ball;
};
const yawTo = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(to.x - from.x, to.z - from.z);
const thermo = (ctx: Ctx, x: number, y: number, s: number, fill: number, k: number, hot: string) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); ctx.scale(s * E.outBack(Math.min(1, k)), s * E.outBack(Math.min(1, k)));
  ctx.fillStyle = "rgba(10,18,36,0.9)"; ctx.beginPath(); ctx.roundRect(-30, -62, 60, 116, 30); ctx.fill(); ctx.strokeStyle = hot; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.roundRect(-8, -48, 16, 70, 8); ctx.fill(); ctx.beginPath(); ctx.arc(0, 30, 14, 0, TAU); ctx.fill();
  ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(0, 30, 9, 0, TAU); ctx.fill(); const h = 10 + 52 * fill; ctx.fillRect(-4, 24 - h, 8, h); ctx.restore(); };

const MK = () => LH(0.3, 1.1);                                                   // Mike's place on the snowy bank
const SEC0 = STUDIO0.clone().add(v3(0, 1.2, 0));
const S0 = (x: number, y: number, z = 0) => SEC0.clone().add(v3(x, y, z));
const ringsOff = (w: World) => w.section.rings.forEach((r) => { (r.material as THREE.MeshBasicMaterial).opacity = 0; r.visible = false; });
const arcs = (w: World, f: number, at: THREE.Vector3, start: number, every: number, life: number, r0: number, r1: number, k = 1) => {
  w.section.rings.forEach((r, i) => { const age = f - start - i * every; const a = age / life; r.visible = a > 0 && a < 1;
    if (!r.visible) return; r.position.copy(at); r.rotation.set(0, 0, 0); r.scale.setScalar(r0 + (r1 - r0) * E.outCubic(a)); (r.material as THREE.MeshBasicMaterial).opacity = k * Math.sin(Math.PI * Math.min(1, a * 1.4)) * (1 - a) * 1.6; }); };

// ---------------------------------------------------------------- 1. LAKES CAN SING?! (a boom rolls across the frozen lake; Mike, on the bank, tilts his head)
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lake", "snow", "mike"]); const mk = MK();
  LAKE_L(w, f, mk.clone().add(v3(0, 0.5, 0)), { size: 2 });
  const rk = seg(f, 18, 30) * (1 - seg(f, 90, 120)); w.lake.iceU.uRing0.value.set(-2.5, -1.5, 1 + 10 * E.outCubic(seg(f, 18, 110)), 0.8 * rk);
  w.lake.iceU.uRing1.value.set(-2.5, -1.5, 0.5 + 8 * E.outCubic(seg(f, 34, 120)), 0.5 * seg(f, 34, 44) * (1 - seg(f, 100, 125)));
  const tilt = 0.18 * E.inOutSine(seg(f, 30, 48)) * (1 - E.inOutSine(seg(f, 110, 130)));
  standMike(w, f, mk, Math.PI + 0.15, { look: L(-2.5, 0.2, -10), surprise: E.outBack(seg(f, 26, 36)) * (1 - seg(f, 100, 120)), scale: 0.8, tilt });
  const t = tween(l, 0, 70, E.inOutCubic), eye = lerpV(L(2.4, 5.2, 9.5), L(1.7, 1.5, 4.4), t), tgt = lerpV(L(-0.6, -1.2, -8), mk.clone().add(v3(-0.3, 0.5, -1.4)), t);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: mk, post: { ...LAKE_P, dof: { focus: camDist(cam), aperture: 0.04 + 0.12 * t } }, labels: [], pills: [] };
};

// ---------------------------------------------------------------- 2. NO SPEAKERS REQUIRED (a low glide over the ice: natural fracture patterns)
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lake", "snow"]);
  const t = tween(l, 0, 90, E.inOutSine), eye = L(-4 + 3.5 * t, 2.1 - 0.4 * t, -3.5 - 2.5 * t), tgt = L(-2.5 + 3.5 * t, 0.0, -11 - 2 * t);
  LAKE_L(w, f, tgt, { size: 4 });
  w.lake.iceU.uRing0.value.set(-1.5 + 3.5 * t, 3 - 2 * t, 0.4 + 4 * E.outCubic(seg(f, 190, 225)), 0.6 * seg(f, 190, 198));
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, post: { ...LAKE_P, dof: { focus: camDist(cam), aperture: 0.03 } }, labels: [{ at: L(-1.5 + 3.5 * t, 0, -11 - 2 * t), text: "THE ICE ITSELF", color: "#5ff2ff", k: seg(f, 195, 203), dx: 120, dy: -170 }],
    pills: [TOP(l, "NO PEOPLE ON THE ICE", "#ffffff", 10, 9999, 26)] };
};

// ---------------------------------------------------------------- 3. TEMPERATURE CHANGES (the section: warm expands, cold contracts)
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "section", "arrows"]); STUDIO_L(w, f, SEC0);
  const ex = E.inOutSine(seg(f, 300, 318)), co = E.inOutSine(seg(f, 324, 342)), Lk = 1 + 0.045 * ex - 0.09 * co;
  const warmK = ex * (1 - co); w.section.set({ L: Lk, f, tint: warmK > 0.5 ? "#7a4a20" : "#2a6a90", stress: 0 });
  w.section.u.uA.value = 0; w.section.u.uM.value = 0;
  const hl = (SEC.L / 2) * Lk, ar: Arrow[] = [];
  for (const sd of [-1, 1]) for (const yy of [-0.05, 0.12]) {
    ar.push({ from: S0(sd * (hl + 0.08), yy, 0.7), to: S0(sd * (hl + 0.68), yy, 0.7), color: "#ffb040", w: 0.022, k: seg(f, 303, 312) * (1 - seg(f, 322, 326)) });
    ar.push({ from: S0(sd * (hl + 0.7), yy, 0.7), to: S0(sd * (hl + 0.1), yy, 0.7), color: "#5ff2ff", w: 0.022, k: seg(f, 328, 337) }); }
  w.arrows.set(ar);
  const t = tween(l, 0, 135, E.inOutSine), eye = lerpV(S0(0.5, 2.0, 10.2), S0(0.2, 1.6, 9.2), t), tgt = S0(0, 0.15, 0);
  const cam = look(P3(eye), P3(tgt), 46);
  const extra = (ctx: Ctx, env: Env) => { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
    const ph = seg(f, 245, 262) - seg(f, 270, 290) + 0.9 * seg(f, 300, 312) - 0.9 * seg(f, 324, 336);
    thermo(ctx, env.W * 0.5, env.H * 0.36, 1.25, 0.35 + 0.55 * Math.max(0, ph), seg(f, 236, 246), ph > 0.4 ? "#ffa040" : "#5ff2ff"); ctx.restore(); };
  return { cam, focus: tgt, extra, post: { ...STUDIO_P, grade: { ...STUDIO_P.grade!, temp: 0.12 * warmK - 0.08 * co }, dof: { focus: camDist(cam), aperture: 0.02 } },
    labels: [{ at: S0(0, 0.18, 0.6), text: "LAKE ICE", color: "#bff6ff", k: seg(f, 232, 240) * (1 - seg(f, 296, 300)), dx: -150, dy: -120 },
      { at: S0(-0.8, -0.7, 0.6), text: "WATER", color: "#43f0d0", k: seg(f, 236, 244) * (1 - seg(f, 296, 300)), dx: 0, dy: 140 },
      { at: S0(hl + 0.68, 0.12, 0.7), text: "EXPANSION", color: "#ffb040", k: seg(f, 309, 316) * (1 - seg(f, 322, 326)), dx: -120, dy: -150 },
      { at: S0(hl + 0.1, 0.12, 0.7), text: "CONTRACTION", color: "#5ff2ff", k: seg(f, 330, 337), dx: -140, dy: -150 }],
    pills: [] };
};

// ---------------------------------------------------------------- 4. PRESSURE BUILDS (held by the shores, stress builds inside the sheet)
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "section", "shores", "arrows"]); STUDIO_L(w, f, SEC0);
  const st = E.inOutSine(seg(f, 405, 455)), Lk = 0.985 + 0.015 * E.inOutSine(seg(f, 368, 392));
  w.section.set({ L: Lk, f, stress: 0.85 * st + 0.08 * st * Math.sin(f / 3) }); w.section.u.uA.value = 0; w.section.u.uM.value = 0;
  const ar: Arrow[] = [];
  for (const sd of [-1, 1]) for (const yy of [-0.04, 0.12]) ar.push({ from: S0(sd * 3.15, yy, 0.7), to: S0(sd * 2.5, yy, 0.7), color: "#ff8a3a", w: 0.024, k: seg(f, 409, 420) });
  for (const x of [-1.2, 0, 1.2]) for (const sd of [-1, 1]) ar.push({ from: S0(x + sd * 0.08, 0.03, 0.66), to: S0(x + sd * 0.45, 0.03, 0.66), color: "#ffb040", w: 0.012, k: seg(f, 395, 405) * (0.6 + 0.4 * Math.sin(f / 5 + x)) });
  w.arrows.set(ar);
  const t = tween(l, 0, 105, E.inOutSine), eye = lerpV(S0(0, 5.5, 12.5), S0(0, 3.2, 10.5), t), tgt = S0(0, 0.1, 0);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.02 } },
    labels: [{ at: S0(-3.0, 0.35, 0), text: "SHORE", color: "#ffffff", k: seg(f, 374, 381), dx: 40, dy: -150 }, { at: S0(3.0, 0.35, 0), text: "SHORE", color: "#ffffff", k: seg(f, 376, 383), dx: -40, dy: -150 },
      { at: S0(0, 0.18, 0.6), text: "STRESS", color: "#ff8a3a", k: seg(f, 409, 417), dx: 0, dy: 200 }],
    pills: [TOP(l, "THE SHORE HOLDS IT IN", "#ff8a3a", 14, 9999, 28)] };
};

// ---------------------------------------------------------------- 5. CRACK! (a narrow natural fracture runs across an empty stretch of ice)
const CR = { x0: -6.5, len: 10.5, z0: 7.4 };                                     // ice-local (crack start x, length, base z)
const crackW = (u: number) => { const xx = u * CR.len, cp = 0.9 * Math.sin(xx * 0.35 + 0.4) + 0.35 * Math.sin(xx * 1.1 + 2) + 0.12 * Math.sin(xx * 3.7) + 0.05 * Math.sin(xx * 11);
  return L(CR.x0 + xx + LC.x, 0.01, CR.z0 + cp + LC.z); };
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lake", "snow", "mike"]); const mk = LH(-0.8, -0.6);
  const ck = E.inOutSine(seg(f, 514, 560)), u = w.lake.iceU;
  u.uCrack.value = Math.max(0.0001, ck); u.uCrackGlow.value = seg(f, 514, 520) * (1 - 0.7 * seg(f, 565, 585)); u.uCrackA.value.set(CR.x0, CR.z0); u.uCrackLen.value = CR.len;
  const tipP = crackW(ck), mid = crackW(0.5);
  u.uFlex.value.set(mid.x - LAKE0.x - LC.x, mid.z - LAKE0.z - LC.z + 1.2, 0.05 * seg(f, 530, 540) * (1 - seg(f, 570, 585)), (f - 530) * 0.5);
  LAKE_L(w, f, mid, { size: 3 });
  standMike(w, f, mk, yawTo(mk, tipP), { look: tipP, surprise: E.outBack(seg(f, 518, 526)) * (1 - seg(f, 560, 575)), scale: 0.8, point: tipP, pointK: seg(f, 540, 550) * (1 - seg(f, 575, 585)) });
  const t = tween(l, 0, 120, E.inOutSine), eye = lerpV(L(-4.2, 3.0, 4.6), L(3.6, 2.8, 4.8), t), tgt = lerpV(crackW(0.25).add(v3(0, 0.2, 2.0)), crackW(0.75).add(v3(0, 0.1, 2.6)), t);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, post: { ...LAKE_P, dof: { focus: camDist(cam), aperture: 0.04 } },
    labels: [{ at: tipP, text: "CRACK", color: "#bff6ff", k: seg(f, 520, 528) * (1 - seg(f, 552, 558)), dx: 40, dy: -190 }, { at: mid, text: "RELEASING STRESS", color: "#ffb040", k: seg(f, 555, 563), dx: -40, dy: -200 }],
    pills: [TOP(l, "ON AN EMPTY STRETCH OF ICE", "#ffffff", 12, 9999, 26)] };
};

// ---------------------------------------------------------------- 6. VIBRATIONS TRAVEL (a flexural wave runs along the slab; sound arcs rise into the air)
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "section", "shores", "rings"]); STUDIO_L(w, f, SEC0);
  const x0 = -1.4, R = 4.4 * E.inOutSine(seg(f, 612, 700));
  w.section.set({ L: 1, f, crack: E.outCubic(seg(f, 603, 610)), stress: 0.4 * (1 - seg(f, 603, 625)) }); w.section.crack.position.x = x0;
  w.section.u.uX0.value = x0; w.section.u.uR.value = R; w.section.u.uA.value = 0.075 * seg(f, 606, 618) * (1 - 0.5 * seg(f, 680, 705)); w.section.u.uM.value = 0;
  arcs(w, f, S0(x0, 0.2, 0), 628, 12, 56, 0.2, 1.4, 1);
  const front = x0 + R, t = tween(l, 0, 120, E.inOutSine);
  const eye = S0(-0.6 + 1.2 * t, 1.6, 8.2), tgt = S0(-0.5 + 1.2 * t, 0.45, 0);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.02 } },
    labels: [{ at: S0(Math.min(front, 2.2), w.section.surfY(Math.min(front, 2.2)), 0.6), text: "VIBRATIONS", color: "#5ff2ff", k: seg(f, 646, 654), dx: -60, dy: -170 },
      { at: S0(x0, 1.6, 0), text: "SOUND IN THE AIR", color: "#ffffff", k: seg(f, 667, 675), dx: 60, dy: -150 }],
    pills: [] };
};

// ---------------------------------------------------------------- 7. A GIANT DRUMHEAD (Mike taps a small drum; match-cut to the whole sheet vibrating)
const s7: ShotFn = (w, f, l) => {
  if (f < 752) {
    showOnly(w, ["drum", "mike", "rings"]); const top = DRUM0.clone().add(v3(0, w.drum.top, 0));
    STUDIO_L(w, f, top, { size: 2, fill: 0.8 });
    const hit = f - 724, a = hit > 0 ? 0.028 * Math.exp(-hit / 16) : 0; w.drum.u.uDA.value = a; w.drum.u.uDP.value = hit * 1.3;
    const mk = DRUM0.clone().add(v3(0.78, 0, 0.32));
    const tap = top.clone().add(v3(0.12, 0.08 - 0.08 * seg(f, 716, 724) + 0.1 * seg(f, 724, 734), 0.06));
    standMike(w, f, mk, yawTo(mk, top), { look: top, scale: 0.85, point: tap, pointK: seg(f, 708, 716), joy: f > 728 });
    arcs(w, f, top.clone().add(v3(0, 0.05, 0)), 724, 8, 30, 0.15, 0.9, 0.9);
    const eye = DRUM0.clone().add(v3(0.05 + 0.15 * seg(f, 705, 750), 1.4, 3.9)), tgt = DRUM0.clone().add(v3(0.48, 0.62, 0));
    const cam = look(P3(eye), P3(tgt), 46);
    return { cam, focus: top, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.06 } }, labels: [{ at: top, text: "A DRUMHEAD VIBRATES", color: "#ffc61a", k: seg(f, 728, 735), dx: -80, dy: -190 }], pills: [] };
  }
  showOnly(w, ["studio", "section", "shores", "rings"]); STUDIO_L(w, f, SEC0);
  w.section.set({ L: 1, f }); w.section.u.uA.value = 0; w.section.u.uM.value = 0.09 * seg(f, 752, 760); w.section.u.uPh.value = (f - 752) * 0.42;
  arcs(w, f, S0(0, 0.3, 0), 754, 10, 40, 0.3, 1.6, 0.9);
  const eye = S0(0, 2.0, 10.5), tgt = S0(0, 0.3, 0), cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.02 } }, labels: [], pills: [TOP(l, "THE WHOLE SHEET VIBRATES", "#ffc61a", 54, 9999, 28)] };
};

// ---------------------------------------------------------------- 8. NATURE'S STRANGE SOUNDS (three calm scenes: a broad sheet, a flexing area, thin pieces by the shore)
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lake", "snow"]); const u = w.lake.iceU;
  const SFX = (text: string, at: THREE.Vector3, a: number, color = "#ffffff"): Label => ({ at, text, color, k: seg(f, a, a + 7), dx: 0, dy: -170 });
  if (f < 880) {          // a broad ice sheet: a deep boom rolls out
    const c = IL(1, -15); u.uRing0.value.set(c.x, c.y, 0.5 + 14 * E.outCubic(seg(f, 862, 940)), 0.9 * seg(f, 862, 870));
    u.uWave.value.set(c.x, c.y, 13 * seg(f, 862, 940), 0.05 * seg(f, 862, 870));
    const t = tween(l, 0, 85, E.inOutSine), eye = L(-6 + 3 * t, 4.2, 3.5), tgt = L(0.5, 0, -15);
    LAKE_L(w, f, tgt, { size: 4 }); const cam = look(P3(eye), P3(tgt), 46);
    return { cam, focus: tgt, post: { ...LAKE_P, dof: { focus: camDist(cam), aperture: 0.02 } }, labels: [SFX("BOOM", L(1, 0, -15), 866, "#5ff2ff")], pills: [TOP(l, "A BROAD ICE SHEET", "#ffffff", 8, 9999, 26)] };
  }
  if (f < 905) {          // a small flexing area: a low groan
    const c = IL(5, -8); u.uFlex.value.set(c.x, c.y, 0.09 * seg(f, 880, 888), (f - 880) * 0.35);
    const eye = L(8.5, 1.7, -2.5), tgt = L(5, 0, -8); LAKE_L(w, f, tgt, { size: 3 }); const cam = look(P3(eye), P3(tgt), 46);
    return { cam, focus: tgt, post: { ...LAKE_P, dof: { focus: camDist(cam), aperture: 0.04 } }, labels: [SFX("GROAN", L(5, 0.1, -8), 886, "#ffb040")], pills: [TOP(l, "A SMALL FLEXING AREA", "#ffffff", 86, 9999, 26)] };
  }
  // thin ice pieces by the shore, and a laser-like "pew" that zips across the ice (high pitches arrive first)
  const c = IL(HOLE.x + 2.6, HOLE.z - 1.4); u.uRing0.value.set(c.x, c.y, 0.4 + 9 * E.outCubic(seg(f, 921, 960)), 0.8 * seg(f, 921, 926)); u.uRing1.value.set(c.x, c.y, 0.3 + 9 * E.outCubic(seg(f, 938, 960)), 0.7 * seg(f, 938, 943));
  const eye = L(HOLE.x + 3.2, 1.35, HOLE.z + 3.4), tgt = L(HOLE.x + 0.2, -0.05, HOLE.z - 0.3); LAKE_L(w, f, tgt, { size: 3 }); const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, post: { ...LAKE_P, dof: { focus: camDist(cam), aperture: 0.06 } },
    labels: [SFX("PEW-PEW!", L(HOLE.x + 2.6, 0, HOLE.z - 1.4), 924, "#43f0d0"), SFX("TINKLE", L(HOLE.x, 0, HOLE.z), 910, "#bff6ff")], pills: [TOP(l, "THIN ICE PIECES BY THE SHORE", "#ffffff", 112, 9999, 26)] };
};

// ---------------------------------------------------------------- 9. NOT A SAFETY TEST (Mike stays on the dry, snowy shore)
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lake", "snow", "mike"]); const mk = MK();
  LAKE_L(w, f, mk.clone().add(v3(0, 0.5, 0)), { size: 2.4 });
  const no = seg(f, 1000, 1040), shake = 0.35 * Math.sin((f - 1000) / 3.2) * Math.sin(Math.PI * no);
  const eye = L(1.9, 1.5, 5.4), cam = look(P3(eye), P3(L(-0.3, 0.75, -2.5)), 46);
  standMike(w, f, mk, yawTo(mk, eye) + shake, { look: eye, scale: 0.8 });
  return { cam, focus: mk, post: { ...LAKE_P, dof: { focus: camDist(cam), aperture: 0.05 } },
    labels: [{ at: L(-3.4, 0.05, -6), text: "UNTOUCHED ICE", color: "#bff6ff", k: seg(f, 986, 994), dx: -40, dy: -200 }],
    pills: [TOP(l, "SOUNDS DO NOT INDICATE ICE SAFETY", "#ffc61a", 41, 9999, 26), TOP(l, "STAY ON THE SHORE", "#ffffff", 105, 9999, 26, 0.3)] };
};

// ---------------------------------------------------------------- 10. NATURE HAS A VOICE (a golden sunrise pullback; Mike waves from the viewing platform)
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lake", "snow", "mike"]);
  const plat = L(PLAT.x, w.lake.platY + 0.025, PLAT.z), mk = plat.clone().add(v3(0, 0, 0.1));
  LAKE_L(w, f, mk.clone().add(v3(0, 0.4, 0)), { size: 3.2, rim: 2.2, warm: 1.2, warmAt: plat.clone().add(v3(0, 0.9, -0.9)) });
  w.lake.lanterns.forEach((b) => (b.material as THREE.MeshBasicMaterial).color.set("#ffb040").multiplyScalar(2.2 + 0.3 * Math.sin(f / 9)));
  const c = IL(-1, -13); w.lake.iceU.uRing0.value.set(c.x, c.y, 2 + 9 * E.outCubic(seg(f, 1100, 1300)), 0.6 * (1 - seg(f, 1150, 1300)));
  const t = tween(l, 0, 225, E.inOutCubic), eye = lerpV(L(4.4, 1.5, 3.0), L(3.6, 2.6, 7.6), t), tgt = lerpV(mk.clone().add(v3(-0.6, 0.6, -1.5)), mk.clone().add(v3(-1.6, 0.9, -6)), t);
  const faceCam = seg(f, 1185, 1200);
  const yaw = yawTo(mk, L(-1, 0, -13)) * (1 - faceCam) + yawTo(mk, eye) * faceCam;
  standMike(w, f, mk, yaw, { look: faceCam > 0.5 ? eye : L(-1, 0.5, -13), joy: f > 1160, wave: seg(f, 1200, 1208) * (1 - seg(f, 1300, 1316)), l, scale: 0.85 });
  const cam = look(P3(eye), P3(tgt), 46), fade = seg(f, 1296, 1320);
  return { cam, focus: mk, post: { ...LAKE_P, grade: { ...LAKE_P.grade!, exposure: 1.0 * (1 - 0.25 * fade), vignette: 0.3 + 0.25 * fade }, dof: { focus: camDist(cam), aperture: 0.08 * (1 - t) + 0.02 } },
    labels: [], pills: [TOP(l, "PHYSICS IN ACTION", "#ffb040", 64, 9999, 30)] };
};

// ---------------------------------------------------------------- the shot wrapper
type View = { cam: CamState; focus: THREE.Vector3; post: PostOpts };
type Out = View & { labels?: Label[]; pills?: Pill[]; extra?: (ctx: Ctx, env: Env) => void };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "lakeWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "lakeCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.01, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  const u = w.lake.iceU; u.uCrack.value = 0; u.uCrackGlow.value = 0; u.uRing0.value.set(0, 0, 0, 0); u.uRing1.value.set(0, 0, 0, 0); u.uFlex.value.set(0, 0, 0, 0); u.uWave.value.set(0, 0, 0, 0); u.uSnow.value = 1;
  w.section.set({ L: 1, f }); w.section.u.uA.value = 0; w.section.u.uM.value = 0; w.section.u.uR.value = 0; w.section.u.uPh.value = 0; w.section.crack.position.x = 0;
  w.drum.u.uDA.value = 0; w.drum.u.uDP.value = 0; ringsOff(w); w.arrows.set([]);
  w.lake.lanterns.forEach((b) => (b.material as THREE.MeshBasicMaterial).color.set("#ffb040").multiplyScalar(2.4));
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.near = 0.01; cam.far = 400;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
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
void sstep; void hash; void AT; void sky; void RX; void RZ; void probeRect;

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = lakeScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 20, kind: "whoosh", variant: "deep", label: "distant ice boom (illustrative)" },
  { frame: 196, kind: "tap", variant: "tock", label: "soft icy creak (illustrative)" },
  { frame: 300, kind: "swish", variant: "out", label: "transition" },
  { frame: 409, kind: "whoosh", variant: "soft", label: "suspense" },
  { frame: 518, kind: "brick", variant: "snap", label: "ice crack (illustrative)" },
  { frame: 606, kind: "whoosh", variant: "deep", label: "resonant boom (illustrative)" },
  { frame: 724, kind: "tap", variant: "thump", label: "muted drum tap" },
  { frame: 866, kind: "impact", variant: "soft", label: "boom (illustrative)" },
  { frame: 886, kind: "swish", variant: "out", label: "groan (illustrative)" },
  { frame: 910, kind: "chime", variant: "glint", label: "tinkle (illustrative)" },
  { frame: 924, kind: "swish", variant: "out", label: "pew (illustrative)" },
  { frame: 940, kind: "swish", variant: "out", label: "pew (illustrative)" },
  { frame: 1175, kind: "chime", variant: "sparkle", label: "physics in action" },
  { frame: 1290, kind: "pop", label: "end" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const lake: Film = {
  meta: { title: "Frozen Lakes Can Sing?!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "question ice temp pressure crack vibrate drum sounds safety finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
