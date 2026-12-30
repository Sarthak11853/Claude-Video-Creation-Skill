// SPIDERS CAN FLY USING ELECTRICITY?! A ~44 s vertical (9:16) 3D cartoon explainer, narrated. Established research
// (Morley & Robert, Current Biology 2018), not a new discovery; every scene is an illustration.
//
// Story in three sentences:
//   Setup:          at sunrise Mike watches a tiny spider on a grass blade lift off with no wings: ballooning.
//   Transformation: it tiptoes, raises its abdomen and lets out fine silk that the air carries; but wind is not the only
//                   force: the atmosphere has an electric field, and the spider's sensory hairs move in it; in a closed,
//                   still-air chamber spiders began ballooning when a field was applied, and some took off.
//   Payoff:         electric forces on charged silk can add lift, alongside air currents, and ballooning can carry some
//                   spiders far from where they hatched: no wings, no engine, just silk, air and a little electricity.
// The token: the one small spider and its fan of fine silk.
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field, bloom, crepuscular rays from the
// sunrise, haze, ACES and a colour grade. The world (spidWorld.ts): a procedural spider (two-bone IK legs), silk as
// screen-space ribbons, a hero grass blade, a leg macro, a chamber, schematic arrows; noise displacement (the meadow,
// the rolling hills, the cuticle); instanced foliage (grass, clover, daisies, trees, potted leaves, swaying); PBR shell,
// metals, acrylic, dew; PCF soft shadow maps; a water shader (the pond); volumetric light (rays, the window shaft);
// HDR emissives (the silk's glints, arrows, console, Mike); particle systems (pollen, dust motes).
//
// Honesty: no wings, no balloon-shaped web, no rope silk, no lightning or sparks; wind still matters; not every spider
// balloons; the field arrows and charges are simplified schematics; the chamber is a reconstruction, not study footage.
//
// Clock: the narration (Kokoro, voice af_heart; films/spid/narration.json, baked in spidVoice.ts) is measured first;
// every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./spidVoice";
import { spidScore } from "./spidScore";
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
import { buildWorld, showOnly, silkFan, gardenH, CH, LAB0, STUDIO0, GARDEN0, type World, type Arrow } from "./spidWorld";
import { sstep } from "./sandboxWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1294) on the 22-bar score: 1320 (44.0 s)
const CUTS = [0, 7, 14, 23, 31, 39, 50, 57, 67, 74].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["SPIDERS CAN FLY?!", "BALLOONING", "SILK TAKES FLIGHT", "THE ELECTRIC FIELD", "SENSORY HAIRS", "A SURPRISING EXPERIMENT", "LIFT OFF", "ELECTRIC FORCES", "TRAVELLING FAR", "NATURE IS INCREDIBLE"];
const TITLE_ACCENT = ["#ffc61a", "#43f0d0", "#ffe0a0", "#5ff2ff", "#ffb040", "#43f0d0", "#ffc61a", "#5ff2ff", "#7dffb0", "#ffc61a"];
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
const NOTE = ["ILLUSTRATION · NOT REAL FOOTAGE", "ILLUSTRATION · A SMALL BALLOONING SPIDER", "SILK DRAWN THICKER TO BE SEEN", "SIMPLIFIED DIAGRAM · NOT TO SCALE",
  "TRICHOBOTHRIA · SIMPLIFIED ILLUSTRATION", "ARTISTIC RECONSTRUCTION · NOT STUDY FOOTAGE", "MORLEY & ROBERT, CURRENT BIOLOGY 2018", "SIMPLIFIED SCHEMATIC · NOT TO SCALE", "NOT EVERY SPIDER BALLOONS", "ILLUSTRATION · NO WINGS NEEDED"];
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
const UP3 = v3(0, 1, 0);
const SUN_RISE = v3(-0.42, 0.15, -0.9).normalize(), SUN_LAB = v3(-0.45, 0.3, -0.84).normalize(), SUN_STUDIO = v3(0.45, 0.8, 0.4).normalize();
type LightO = { sun: THREE.Vector3; key?: number; keyC?: string; size?: number; rim?: number; rimC?: string; rimDir?: THREE.Vector3; fill?: number; fillC?: string; groundC?: string; top?: number; env?: number; sunK?: number; warmSky?: number;
  fog?: [string, number, number]; warm?: number; warmAt?: THREE.Vector3 };
const light = (w: World, f: number, focus: THREE.Vector3, o: LightO) => {
  w.sky.u.uSun.value.copy(o.sun); w.sky.u.uK.value = o.sunK ?? 1; w.sky.u.uWarm.value = o.warmSky ?? 0; w.sway.uT.value = f / FPS; w.water.uT.value = f / FPS; w.water.uK.value = 1; w.water.uSunW.value.copy(o.sun);
  w.garden.pollenU.uT.value = f / FPS;
  w.key.color.set(o.keyC ?? "#ffe7c0"); w.key.intensity = 3.2 * (o.key ?? 1); w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(o.sun, 30);
  const c = w.key.shadow.camera as THREE.OrthographicCamera, s = o.size ?? 2; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = 60; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * s / 4096) * 2;
  w.rim.color.set(o.rimC ?? "#ffd090"); w.rim.intensity = 1.4 * (o.rim ?? 1); w.rim.target.position.copy(focus); w.rim.position.copy(focus).add((o.rimDir ?? v3(-0.3, 0.5, -1)).clone().normalize().multiplyScalar(10));
  w.fill.color.set(o.fillC ?? "#cfe4ff"); w.fill.groundColor.set(o.groundC ?? "#8a7a60"); w.fill.intensity = 0.9 * (o.fill ?? 1);
  w.front.color.set("#fff2e0"); w.front.intensity = 0.45; w.front.target.position.copy(focus); w.front.position.copy(focus).add(v3(2, 3, 10));
  w.top.intensity = 0.7 * (o.top ?? 1); w.top.target.position.copy(focus); w.top.position.copy(focus).add(v3(0.5, 10, 1));
  w.warm.intensity = o.warm ?? 0; w.warm.position.copy(o.warmAt ?? focus);
  w.scene.environmentIntensity = o.env ?? 0.6;
  const fg = o.fog ?? ["#cfe2ee", 30, 120]; w.fog.color.set(fg[0]); w.fog.near = fg[1]; w.fog.far = fg[2];
  return o.sun;
};
const GRADE = { exposure: 0.96, temp: 0.05, tint: 0, contrast: 1.1, pivot: 0.42, saturation: 1.08, vibrance: 0.18, split: 0.3, shadows: "#0b3a3a", highlights: "#ffd08a", lift: [0.004, 0.01, 0.01] as [number, number, number], vignette: 0.3 };
const LAB_P: PostOpts = { bloom: 0.45, threshold: 1.1, knee: 0.6, rays: 0.3, rayDecay: 0.962, haze: 0.012, hazeColor: "#ffe0b0", hazePhase: 0.5, sunColor: "#ffe0a8", grade: { ...GRADE, exposure: 0.94, contrast: 1.12 } };
const STUDIO_P: PostOpts = { bloom: 0.6, threshold: 1.0, knee: 0.6, rays: 0, rayDecay: 0.96, haze: 0, sunColor: "#ffe0a8", grade: { ...GRADE, exposure: 1.02, temp: 0.02, shadows: "#06262c", vignette: 0.38 } };
const GARDEN_P: PostOpts = { bloom: 0.6, threshold: 1.02, knee: 0.6, rays: 0.55, rayDecay: 0.968, haze: 0.03, hazeColor: "#ffcf94", hazePhase: 0.55, sunColor: "#ffc88a", grade: { ...GRADE, temp: 0.12, exposure: 1.04 } };
const G = (x: number, y: number, z: number) => GARDEN0.clone().add(v3(x, y, z));
const GH = (x: number, z: number, dy = 0) => G(x, gardenH(x, z) + dy, z);
const GARDEN_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => light(w, f, focus, { sun: SUN_RISE, size: 2.5, keyC: "#ffc890", key: 1.0, fill: 0.8, fillC: "#b8ccf0", groundC: "#6a6a3a",
  rim: 1.8, rimC: "#ffc070", rimDir: SUN_RISE, env: 0.55, warmSky: 1, fog: ["#f0c8a0", 18, 90], ...o });
const LAB_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => { const sun = light(w, f, focus, { sun: SUN_LAB, size: 1.8, keyC: "#ffd8a8", warmSky: 0.8, ...o }); w.lab.set(f, sun, 0.9); return sun; };
const STUDIO_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => light(w, f, focus, { sun: SUN_STUDIO, size: 2.5, key: 0.9, fill: 0.5, fillC: "#5fa8b8", groundC: "#06262c", env: 0.45, rim: 1.6, rimC: "#ffc070", rimDir: v3(-0.6, 0.3, -1), fog: ["#03121a", 14, 40], ...o });
const sunViewSet = (w: World, cam: THREE.PerspectiveCamera) => { cam.updateMatrixWorld(true); w.water.uSunV.value.copy(w.sky.u.uSun.value).transformDirection(cam.matrixWorldInverse); };

type StandO = { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; point?: THREE.Vector3; pointK?: number; l?: number; scale?: number; lift?: number };
const standMike = (w: World, f: number, at: THREE.Vector3, yaw: number, o: StandO = {}) => {
  const sc = o.scale ?? 1, ball = ballAt(f, P3(at), false, sc), arms: Record<string, LimbPose> = {};
  if (o.wave) arms.right = { target: wave(ball, o.l ?? f, sc), weight: o.wave };
  if (o.point && (o.pointK ?? 0) > 0) arms.left = { target: reach(ball, o.point, 0.5 * sc), weight: o.pointK ?? 0 };
  poseMike(w, f, { at: P3(at), yaw, look: o.look, joy: o.joy, surprise: o.surprise, arms, scale: sc, lift: o.lift });
  return ball;
};
const yawTo = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(to.x - from.x, to.z - from.z);

// the hero blade and the spider on it
const BLADE_AT = (): THREE.Vector3 => GH(-0.4, -2.6, -0.02);
const BLADE_YAW = -0.55, PERCH_U = 0.84;
const placeBlade = (w: World) => { w.blade.root.visible = true; w.blade.root.position.copy(BLADE_AT()); w.blade.root.rotation.set(0, BLADE_YAW, 0); w.blade.root.updateMatrixWorld(true); };
const onPerch = (w: World, i: number, f: number, o: { tip?: number; air?: number; scale?: number; lift?: THREE.Vector3; seed?: number }) => {
  const pr = w.blade.perch(PERCH_U), sc = o.scale ?? 1, q = new THREE.Quaternion().setFromUnitVectors(UP3, pr.n), tl = pr.t.clone().applyQuaternion(q.clone().invert());
  const air = o.air ?? 0, up = pr.n.clone().lerp(UP3, air).normalize();
  const S = w.spiders[i].pose({ f, at: pr.p.clone().add(o.lift ?? v3(0, 0, 0)), up, yaw: Math.atan2(tl.x, tl.z), tip: o.tip, air, scale: sc, halfW: (pr.halfW * 1.05) / sc, seed: o.seed });
  return { S, body: w.spiders[i].body.getWorldPosition(v3(0, 0, 0)), perch: pr.p };
};
const airSpider = (w: World, i: number, f: number, at: THREE.Vector3, o: { scale?: number; yaw?: number; seed?: number } = {}) => {
  const S = w.spiders[i].pose({ f, at, up: UP3, yaw: o.yaw ?? 0.4, tip: 0, air: 1, scale: o.scale ?? 1, seed: o.seed ?? i });
  return { S, body: w.spiders[i].body.getWorldPosition(v3(0, 0, 0)) };
};
const showSilk = (w: World, i: number, strands: THREE.Vector3[][], k = 1, px = 1.6) => { w.silks[i].root.visible = true; w.silks[i].set(strands); w.silks[i].u.uK.value = k; w.silks[i].u.uW.value = px; };
const BREEZE = v3(1, 0.05, 0.15).normalize();

// schematic charge marks (2D) on world points
const charges = (pts: THREE.Vector3[], text: string, color: string, k: number): Label[] => pts.map((p) => ({ at: p, text, color, k, dx: 0, dy: 0 }));

// ---------------------------------------------------------------- 1. SPIDERS CAN FLY?! (a tiny spider lifts from a grass tip at sunrise)
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "garden", "blade", "spider0", "silk0", "mike"]); placeBlade(w);
  const lift = E.inOutSine(seg(f, 62, 100)), sp = onPerch(w, 0, f, { tip: 1, air: lift, lift: v3(0.06 * lift, 0.16 * lift, 0) });
  GARDEN_L(w, f, sp.perch, { size: 1.6 });
  showSilk(w, 0, silkFan(sp.S, f, { n: 7, len: 0.55 + 0.25 * lift, fan: 0.4, wind: BREEZE.clone().multiplyScalar(0.25), seed: 1 }), seg(f, 2, 14));
  const mk = BLADE_AT().add(v3(0.95, 0, -0.4)); standMike(w, f, mk, yawTo(mk, sp.body), { look: sp.body, surprise: E.outBack(seg(f, 30, 40)), scale: 0.75 });
  const t = tween(l, 0, 60, E.inOutCubic), eye = lerpV(sp.perch.clone().add(v3(0.75, 0.05, 2.9)), sp.perch.clone().add(v3(0.15, 0.1, 0.85)), t), tgt = lerpV(sp.perch.clone().add(v3(0.42, -0.32, -0.2)), sp.body.clone().add(v3(0.02, 0.08, 0)), t);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: sp.body, post: { ...GARDEN_P, dof: { focus: camDist(cam), aperture: 0.08 + 0.3 * t } },
    labels: [{ at: sp.body, text: "8 LEGS · NO WINGS", color: "#ffc61a", k: seg(f, 48, 56), dx: 150, dy: -200 }], pills: [] };
};

// ---------------------------------------------------------------- 2. BALLOONING (tiptoe, abdomen up, silk out)
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "garden", "blade", "spider0", "silk0"]); placeBlade(w);
  const tip = E.inOutSine(seg(f, 118, 150)), sp = onPerch(w, 0, f, { tip });
  GARDEN_L(w, f, sp.perch, { size: 1.2 });
  const grow = E.outCubic(seg(f, 150, 205));
  if (grow > 0) showSilk(w, 0, silkFan(sp.S, f, { n: 6, len: 0.5, grow: Math.max(0.02, grow), fan: 0.32, wind: BREEZE.clone().multiplyScalar(0.18), seed: 2 }), 1);
  const yaw = 0.95 - 0.35 * tween(l, 0, 105, E.inOutSine), eye = sp.perch.clone().add(v3(Math.sin(yaw) * 0.95, 0.16, Math.cos(yaw) * 0.95)), tgt = sp.perch.clone().add(v3(0, 0.0, 0));
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: sp.body, post: { ...GARDEN_P, dof: { focus: camDist(cam), aperture: 0.4 } },
    labels: [{ at: sp.S, text: "RAISED ABDOMEN", color: "#ffc61a", k: seg(f, 136, 144) * (1 - seg(f, 175, 181)), dx: 170, dy: 150 },
      { at: sp.S, text: "SPINNERETS: SILK", color: "#ffe0a0", k: seg(f, 183, 191), dx: 170, dy: 150 }],
    pills: [TOP(l, "TIPTOE, THEN SILK", "#43f0d0", 16, 9999, 30)] };
};

// ---------------------------------------------------------------- 3. SILK TAKES FLIGHT (the strands catch the air; the spider lets go)
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "garden", "blade", "spider0", "silk0"]); placeBlade(w);
  const go = E.inOutSine(seg(f, 300, 345)), air = seg(f, 298, 312);
  const sp = onPerch(w, 0, f, { tip: 1, air, lift: BREEZE.clone().multiplyScalar(0.28 * go).add(v3(0, 0.42 * go, 0)) });
  GARDEN_L(w, f, sp.perch, { size: 1.8 });
  const len = 0.5 + 0.55 * E.outCubic(seg(f, 212, 290)), wind = 0.2 + 0.25 * seg(f, 286, 320);
  showSilk(w, 0, silkFan(sp.S, f, { n: 7, len, fan: 0.34, wind: BREEZE.clone().multiplyScalar(wind), seed: 2 }), 1);
  const t = tween(l, 0, 135, E.inOutSine), eye = lerpV(sp.perch.clone().add(v3(-0.1, 0.25, 1.05)), sp.perch.clone().add(v3(0.05, 0.6, 1.3)), t), tgt = lerpV(sp.perch.clone().add(v3(0.12, 0.38, 0)), sp.body.clone().add(v3(0.1, 0.12, 0)), t);
  const cam = look(P3(eye), P3(tgt), 46);
  const strandMid = sp.S.clone().add(v3(0.12, len * 0.55, 0));
  const ar: Arrow[] = [0, 1, 2].map((i) => { const a = sp.S.clone().add(v3(-0.5, 0.25 + i * 0.22, -0.1)); return { from: a, to: a.clone().addScaledVector(BREEZE, 0.32), color: "#ffffff", w: 0.006, k: seg(f, 296 + i * 4, 312 + i * 4) }; });
  w.arrows.root.visible = true; w.arrows.set(ar);
  return { cam, focus: sp.body, post: { ...GARDEN_P, dof: { focus: camDist(cam), aperture: 0.25 } },
    labels: [{ at: strandMid, text: "FINE SILK", color: "#ffe0a0", k: seg(f, 254, 262), dx: -170, dy: -60 }, { at: ar[1].to, text: "MOVING AIR", color: "#ffffff", k: seg(f, 300, 308), dx: 120, dy: -80 }],
    pills: [] };
};

// ---------------------------------------------------------------- 4. THE ELECTRIC FIELD (a wide sunrise becomes a diagram)
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "garden", "blade", "mike", "arrows"]); placeBlade(w);
  GARDEN_L(w, f, G(0, 0.5, -1), { size: 4 });
  const mk = BLADE_AT().add(v3(0.75, 0, 0.55)); standMike(w, f, mk, yawTo(mk, G(-1, 2, -6)), { look: G(-1, 3, -6), scale: 0.75 });
  const dk = E.inOutSine(seg(f, 392, 420)), ar: Arrow[] = [];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const x = -4.5 + i * 1.5 + (j % 2) * 0.75, z = -1 - j * 2.6, top = G(x, 4.6, z), bot = GH(x, z, 0.45);
    ar.push({ from: top, to: bot, color: "#5ff2ff", w: 0.028, k: dk * seg(f, 396 + (i + j) * 2, 420 + (i + j) * 2) }); }
  w.arrows.set(ar);
  const t = tween(l, 0, 120, E.inOutSine), eye = lerpV(G(0.9, 1.25, 4.2), G(0.9, 1.6, 5.6), t), tgt = G(-0.2, 1.65, -2.5);
  const cam = look(P3(eye), P3(tgt), 46);
  const plus = [G(-3.5, 5.0, -3.5), G(-1.2, 5.2, -4.5), G(1.2, 5.2, -4.5), G(3.4, 5.0, -3.5)], minus = [GH(-2.5, -2.5, 0.3), GH(0, -3.5, 0.3), GH(2.3, -2.5, 0.3)];
  return { cam, focus: G(0, 1, -1), post: { ...GARDEN_P, rays: 0.55 * (1 - 0.6 * dk), grade: { ...GARDEN_P.grade!, saturation: 1.08 - 0.45 * dk, temp: 0.12 - 0.2 * dk, exposure: 1.04 - 0.16 * dk }, dof: { focus: camDist(cam), aperture: 0.02 } },
    labels: [...charges(plus, "+", "#ffb040", seg(f, 410, 418)), ...charges(minus, "−", "#5ff2ff", seg(f, 416, 424)),
      { at: G(0.75, 3.0, -1), text: "ATMOSPHERIC ELECTRIC FIELD", color: "#5ff2ff", k: seg(f, 402, 410), dx: 0, dy: -40 }],
    pills: [TOP(l, "WIND ISN'T THE ONLY FORCE", "#ffc61a", 16, 9999, 28)] };
};

// ---------------------------------------------------------------- 5. SENSORY HAIRS (trichobothria deflect in a weak field)
const L5 = STUDIO0.clone().add(v3(0, 1.3, 0));
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "leg", "arrows"]); STUDIO_L(w, f, L5);
  w.leg.root.visible = true; w.leg.root.position.copy(L5); w.leg.root.rotation.set(0.15, -0.2, -0.05);
  const fk = E.inOutSine(seg(f, 546, 572)), bend = [0, 1, 2, 3].map((i) => fk * (0.3 + 0.06 * i) + fk * 0.04 * Math.sin(f / 6 + i));
  w.leg.set(bend, f); w.leg.root.updateMatrixWorld(true);
  const ar: Arrow[] = []; for (let i = 0; i < 5; i++) { const x = -1.3 + i * 0.65; ar.push({ from: L5.clone().add(v3(x, 1.25, -0.9)), to: L5.clone().add(v3(x, -0.5, -0.9)), color: "#5ff2ff", w: 0.007, k: seg(f, 540 + i * 2, 560 + i * 2) }); }
  w.arrows.set(ar);
  const t = tween(l, 0, 120, E.inOutSine), eye = lerpV(L5.clone().add(v3(0.4, 0.5, 2.7)), L5.clone().add(v3(0.15, 0.42, 2.0)), t), tgt = L5.clone().add(v3(0.05, 0.3, 0));
  const cam = look(P3(eye), P3(tgt), 46);
  const hairTip = w.leg.tricho[1].localToWorld(v3(0, 0.55, 0));
  const extra = (ctx: Ctx, env: Env) => { const k = seg(f, 560, 568); if (k <= 0.01) return; ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = Math.min(1, k * 2);
    const x = env.W * 0.33, y = env.H * 0.835, W = env.W * 0.34, H = env.H * 0.13; ctx.fillStyle = "rgba(8,14,30,0.9)"; ctx.beginPath(); ctx.roundRect(x, y, W, H, 26); ctx.fill(); ctx.strokeStyle = "#5ff2ff"; ctx.lineWidth = 4; ctx.stroke();
    ctx.font = FONT(24, 800); ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.fillText("INSET: ONE HAIR", x + W / 2, y + 36);
    const bx = x + W * 0.38, by = y + H - 34; ctx.fillStyle = "#b8742e"; ctx.fillRect(x + 20, by, W - 40, 16); ctx.fillStyle = "#5a3418"; ctx.beginPath(); ctx.ellipse(bx, by, 16, 7, 0, 0, TAU); ctx.fill();
    const ang = -0.2 - 0.55 * fk - 0.06 * Math.sin(f / 5); ctx.strokeStyle = "#ffe2a8"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.sin(-ang) * 150 * 0.85, by - Math.cos(ang) * 150 * 0.85); ctx.stroke();
    ctx.setLineDash([8, 8]); ctx.strokeStyle = "rgba(255,226,168,0.4)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.sin(0.2) * 128, by - Math.cos(0.2) * 128); ctx.stroke(); ctx.setLineDash([]);
    probeRect(ctx, env, x, y, W, H, "inset", "box"); ctx.restore(); };
  return { cam, focus: tgt, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.06 } }, extra,
    labels: [{ at: hairTip, text: "TRICHOBOTHRIA", color: "#ffb040", k: seg(f, 494, 502), dx: -150, dy: 60 }, { at: L5.clone().add(v3(0.65, 0.75, -0.9)), text: "ELECTRIC FIELD", color: "#5ff2ff", k: seg(f, 556, 564), dx: -60, dy: -40 }],
    pills: [TOP(l, "SENSORY HAIRS ON A LEG", "#ffb040", 12, 9999, 28)] };
};

// ---------------------------------------------------------------- 6. A SURPRISING EXPERIMENT (a closed chamber, a spider on a platform)
const C6 = LAB0.clone().add(v3(0.15, 0, -0.3)), PLAT6 = () => C6.clone().add(v3(0, CH.PLAT + 0.0125, 0));
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "chamber", "spider0", "mike"]); LAB_L(w, f, C6.clone().add(v3(0, 0.5, 0)), { size: 1.6 });
  w.chamber.root.position.copy(C6); w.chamber.set(E.inOutSine(seg(f, 681, 700)));
  const sp = w.spiders[0].pose({ f, at: PLAT6(), up: UP3, yaw: 0.6, tip: 0, air: 0, scale: 0.9 }); void sp;
  const body = w.spiders[0].body.getWorldPosition(v3(0, 0, 0));
  const mk = C6.clone().add(v3(0.5, 0, -0.8)); standMike(w, f, mk, yawTo(mk, body), { look: body, scale: 0.62 });
  const yaw = 0.42 - 0.38 * tween(l, 0, 165, E.inOutSine), eye = C6.clone().add(v3(Math.sin(yaw) * 2.35, 1.05, Math.cos(yaw) * 2.35)), tgt = C6.clone().add(v3(0.15, 0.5, 0));
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: body, post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.05 } },
    labels: [{ at: body, text: "SPIDER ON A RAISED PLATFORM", color: "#ffc61a", k: seg(f, 656, 664), dx: 60, dy: -230 }, { at: C6.clone().add(v3(0.5, 1.15, 0.4)), text: "CLOSED CHAMBER", color: "#43f0d0", k: seg(f, 719, 727), dx: 90, dy: -80 }],
    pills: [TOP(l, "A 2018 STUDY", "#43f0d0", 16, 9999, 30)] };
};

// ---------------------------------------------------------------- 7. LIFT OFF (still air: tiptoe, silk, a gentle rise)
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "chamber", "spider0", "silk0", "arrows"]); LAB_L(w, f, PLAT6(), { size: 0.8 });
  w.chamber.root.position.copy(C6); w.chamber.set(1);
  const tip = E.inOutSine(seg(f, 760, 784)), rise = E.inOutSine(seg(f, 805, 852)), air = seg(f, 802, 814);
  const S = w.spiders[0].pose({ f, at: PLAT6().add(v3(0, 0.2 * rise, 0)), up: UP3, yaw: 0.6, tip: tip * (1 - air), air, scale: 0.9 });
  const body = w.spiders[0].body.getWorldPosition(v3(0, 0, 0));
  const grow = E.outCubic(seg(f, 778, 810));
  if (grow > 0) showSilk(w, 0, silkFan(S, f, { n: 8, len: 0.42 - 0.18 * rise, grow: Math.max(0.02, grow), fan: 0.5, still: true, seed: 3 }), 1, 2.0);
  const ar: Arrow[] = []; for (const [x, z] of [[-0.36, -0.26], [0.36, -0.26], [-0.36, 0.26], [0.36, 0.26]]) ar.push({ from: C6.clone().add(v3(x, CH.H - 0.08, z)), to: C6.clone().add(v3(x, 0.1, z)), color: "#5ff2ff", w: 0.008, k: 0.8 });
  w.arrows.set(ar);
  const tgt = PLAT6().add(v3(0, 0.1 + 0.22 * rise, 0)), eye = PLAT6().add(v3(0.1, 0.27 + 0.14 * rise, 0.95)), cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: body, post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.18 } },
    labels: [{ at: body, text: "AIRBORNE", color: "#ffc61a", k: seg(f, 807, 815), dx: 150, dy: 120 }],
    pills: [TOP(l, "BALLOONING BEHAVIOUR", "#43f0d0", 11, 70, 28), TOP(l, "NO FAN · STILL AIR", "#ffffff", 76, 9999, 28)] };
};

// ---------------------------------------------------------------- 8. ELECTRIC FORCES (charged silk, an upward force; then a breeze)
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "garden", "spider0", "silk0", "arrows"]);
  const drift = E.inOutSine(seg(f, 948, 1005)), at = G(0.2 + 0.35 * drift, 2.35 + 0.08 * Math.sin(f / 30), 0.4);
  const sp = airSpider(w, 0, f, at, { yaw: 0.5, seed: 4 });
  GARDEN_L(w, f, sp.body, { size: 1.6 });
  const wind = 0.05 + 0.3 * seg(f, 945, 980), len = 0.85;
  const strands = silkFan(sp.S, f, { n: 7, len, fan: 0.42, wind: BREEZE.clone().multiplyScalar(wind), seed: 4 });
  showSilk(w, 0, strands, 1);
  const fk = seg(f, 870, 890), ar: Arrow[] = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const x = -0.75 + i * 0.38 + 0.2 * drift, z = -0.4 - j * 0.5; ar.push({ from: G(x, 3.55, z), to: G(x, 1.3, z), color: "#5ff2ff", w: 0.01, k: fk * (1 - 0.6 * seg(f, 948, 970)) }); }
  const gold = { from: sp.body.clone().add(v3(-0.14, 0.04, 0.05)), to: sp.body.clone().add(v3(-0.14, 0.4, 0.05)), color: "#ffc61a", w: 0.016, k: seg(f, 880, 896) };
  ar.push(gold);
  for (let i = 0; i < 4; i++) { const a = sp.body.clone().add(v3(-0.75 + (i % 2) * 0.2, -0.25 + i * 0.2, 0.2)); ar.push({ from: a, to: a.clone().addScaledVector(BREEZE, 0.42), color: "#ffffff", w: 0.008, k: seg(f, 948 + i * 4, 968 + i * 4) }); }
  w.arrows.set(ar);
  const t = tween(l, 0, 150, E.inOutSine), eye = sp.body.clone().add(v3(-0.4 + 0.55 * t, 0.15, 1.4)), tgt = sp.body.clone().add(v3(-0.05, 0.05, 0));
  const cam = look(P3(eye), P3(tgt), 46);
  const qs = [strands[0][24], strands[2][30], strands[4][20], strands[5][34]];
  return { cam, focus: sp.body, post: { ...GARDEN_P, dof: { focus: camDist(cam), aperture: 0.08 } },
    labels: [...charges(qs, "−", "#5ff2ff", seg(f, 902, 910)), { at: gold.to, text: "ELECTRIC FORCE", color: "#ffc61a", k: seg(f, 886, 894), dx: -160, dy: 120 },
      { at: strands[3][38], text: "CHARGED SILK", color: "#5ff2ff", k: seg(f, 906, 914) * (1 - seg(f, 960, 966)), dx: 150, dy: -40 },
      { at: sp.body.clone().add(v3(-0.4, 0.15, 0.2)), text: "AIR CURRENTS", color: "#ffffff", k: seg(f, 970, 978), dx: -40, dy: 170 }],
    pills: [TOP(l, "ALONGSIDE AIR CURRENTS", "#ffffff", 93, 9999, 28)] };
};

// ---------------------------------------------------------------- 9. TRAVELLING FAR (a wide pullback over meadow and hills)
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "garden", "spider0", "silk0", "spider1", "silk1", "spider2", "silk2"]);
  const t = tween(l, 0, 105, E.inOutSine), at = G(-0.4 + 0.5 * t, 3.3 + 0.25 * t, -1);
  const sp = airSpider(w, 0, f, at, { yaw: 0.6, seed: 5 });
  GARDEN_L(w, f, G(0, 1, -2), { size: 5, fog: ["#f0c8a0", 40, 260] });
  showSilk(w, 0, silkFan(sp.S, f, { n: 7, len: 0.85, fan: 0.42, wind: BREEZE.clone().multiplyScalar(0.3), seed: 5 }), 1, 1.8);
  const far = [[G(-7, 5.2, -12), 1, 2.4], [G(6, 6.8, -16), 2, 2.8]] as [THREE.Vector3, number, number][];
  far.forEach(([p, i, sc]) => { const s = airSpider(w, i, f, p.clone().add(v3(0.3 * t, 0, 0)), { scale: sc, seed: i }); showSilk(w, i, silkFan(s.S, f, { n: 6, len: 0.85 * sc, fan: 0.42, wind: BREEZE.clone().multiplyScalar(0.3), seed: i }), 1, 1.2); });
  const eye = lerpV(sp.body.clone().add(v3(0.3, 0.1, 1.6)), G(0.4, 6.8, 12), t), tgt = lerpV(sp.body.clone().add(v3(0.02, 0.28, 0)), G(-0.2, 2.6, -8), t);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: sp.body, post: { ...GARDEN_P, dof: { focus: camDist(cam), aperture: 0.06 * (1 - t) } },
    labels: [{ at: sp.body, text: "BALLOONING SPIDER", color: "#ffc61a", k: seg(f, 1048, 1056), dx: 150, dy: 140 }],
    pills: [TOP(l, "DISTANCES VARY", "#7dffb0", 46, 9999, 30)] };
};

// ---------------------------------------------------------------- 10. NATURE IS INCREDIBLE (a sunrise hero shot; Mike on the deck)
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "garden", "spider0", "silk0", "mike"]);
  const at = G(1.45, 1.4 + 0.05 * Math.sin(f / 26), 0.6);
  const sp = airSpider(w, 0, f, at, { yaw: 0.4, seed: 6, scale: 1.4 });
  GARDEN_L(w, f, G(1.8, 0.9, 0.2), { size: 2.6, rim: 2.2 });
  showSilk(w, 0, silkFan(sp.S, f, { n: 7, len: 1.0, fan: 0.42, wind: BREEZE.clone().multiplyScalar(0.25), seed: 6 }), 1);
  const mk = G(2.25, 0.575, 0.3), t = tween(l, 0, 210, E.inOutCubic);
  const eye = lerpV(G(1.5, 1.3, 3.1), G(1.1, 1.9, 5.6), t), tgt = lerpV(G(1.75, 1.15, 0.2), G(1.4, 1.5, -1.2), t);
  standMike(w, f, mk, yawTo(mk, f < 1236 ? sp.body : eye), { look: f < 1236 ? sp.body : eye, joy: f > 1150, wave: seg(f, 1241, 1249) * (1 - seg(f, 1300, 1316)), l, scale: 0.75 });
  const cam = look(P3(eye), P3(tgt), 46), fade = seg(f, 1296, 1320);
  const P = (text: string, color: string, x: number, a: number): Pill => ({ x, y: 0.255, text, color, k: seg(f, a, a + 8), px: 28 });
  return { cam, focus: tgt, post: { ...GARDEN_P, grade: { ...GARDEN_P.grade!, exposure: 1.04 * (1 - 0.25 * fade), vignette: 0.3 + 0.25 * fade }, dof: { focus: camDist(cam), aperture: 0.12 * (1 - t) + 0.03 } },
    labels: [], pills: [P("SILK", "#ffe0a0", 0.27, 1176), P("AIR", "#ffffff", 0.47, 1192), P("ELECTRICITY", "#5ff2ff", 0.7, 1212)] };
};

// ---------------------------------------------------------------- the shot wrapper
type View = { cam: CamState; focus: THREE.Vector3; post: PostOpts };
type Out = View & { labels?: Label[]; pills?: Pill[]; extra?: (ctx: Ctx, env: Env) => void };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "spidWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "spidCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.01, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  w.blade.root.position.set(0, -200, 0); w.chamber.root.position.set(0, -200, 0); w.chamber.set(0); w.leg.root.position.set(0, -200, 0); w.leg.set([], f);
  w.spiders.forEach((s) => s.pose({ f, at: v3(0, -200, 0) })); w.silks.forEach((s) => { s.set([]); s.u.uK.value = 1; s.u.uW.value = 1.5; s.u.uRes.value.set(env.W, env.H); });
  w.arrows.set([]); w.lab.set(f, SUN_LAB, 0); w.garden.pollenU.uT.value = f / FPS;
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.near = 0.01; cam.far = 400;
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
void sstep; void hash; void AT; void sky; void STUDIO_P;

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = spidScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 34, kind: "chime", variant: "sparkle", label: "surprise" },
  { frame: 150, kind: "pop", variant: "tiny", label: "curiosity" },
  { frame: 300, kind: "whoosh", variant: "soft", label: "silk takes flight" },
  { frame: 400, kind: "chime", variant: "glint", label: "discovery" },
  { frame: 548, kind: "pop", variant: "tiny", label: "soft pulse" },
  { frame: 681, kind: "click", label: "lab tone" },
  { frame: 805, kind: "chime", variant: "bell", label: "lift off" },
  { frame: 880, kind: "chime", variant: "glint", label: "electric force" },
  { frame: 950, kind: "swish", label: "breeze" },
  { frame: 1062, kind: "whoosh", variant: "soft", label: "far" },
  { frame: 1176, kind: "pop", variant: "tiny", label: "silk" },
  { frame: 1212, kind: "chime", variant: "sparkle", label: "electricity" },
  { frame: 1290, kind: "pop", label: "end" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const spid: Film = {
  meta: { title: "Spiders Can Fly Using Electricity?!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "question balloon silk field hairs study liftoff forces travel finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
