// COULD VENUS HAVE METALLIC SNOW?! A ~44 s vertical (9:16) 3D cartoon explainer, narrated. An established planetary-
// science mystery, not a new discovery: radar found unusually reflective highlands on Venus; a mineral "frost" of
// metal-containing compounds is one plausible HYPOTHESIS, not a confirmed observation.
//
// Story in three sentences:
//   Setup:          Mike, a virtual holographic presenter on Venus, looks up at peaks that might wear a metallic frost.
//   Transformation: radar maps showed some mountaintops reflecting radar far more strongly than the plains; the peaks are
//                   slightly cooler, so one idea is that metal-containing gases rise and condense there (lead sulfide and
//                   bismuth sulfide are candidates); it would be mineral frost, not frozen water.
//   Payoff:         nobody has confirmed the cause; possible metal frost on Venus: space is stranger than fiction.
// The token: the same ochre massif, its grey "possible" coating, and the radar-bright patches on its simulated map.
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field, bloom, crepuscular rays through the
// golden haze, ACES and a colour grade. The world (vfrostWorld.ts): noise displacement (the terrain, the massif, the
// boulders, the dioramas); procedural modelling (the profile, the spacecraft, the minerals, the pedestals, the pines);
// instanced foliage (pines on the Earth diorama, swaying) and boulders; PBR (Mike, gold foil, metallic minerals, the
// proposed coating); PCF soft shadow maps; a water shader (the Earth diorama's lake); volumetric light (rays, the radar
// beam, the hologram cone); HDR emissives (the hologram, pedestal rims, the radar screen, the beam); particle systems
// (dust motes, the cloud deck, conceptual condensation dots, stars).
//
// Honesty: every surface view, the craft and the condensation are artistic concepts; the radar map is simulated; the
// coating is labelled "possible" or "hypothesis" whenever it shows; no water snow, no falling metal flakes on Venus.
//
// Clock: the narration (Kokoro, voice af_heart; films/vfrost/narration.json, baked in vfrostVoice.ts) is measured first;
// every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.

import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./vfrostVoice";
import { vfrostScore } from "./vfrostScore";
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
import { buildWorld, showOnly, vH, MX, MZ, LINE, MAP, PRO, proY, proLineY, PED, DIO, VEN0, SPACE0, STUDIO0, PROFILE0, RADAR0, SAMPLES0, DIO0, type World } from "./vfrostWorld";
import { sstep } from "./sandboxWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1300) on the 22-bar score: 1320 (44.0 s)
const CUTS = [0, 8, 16, 24, 33, 41, 52, 60, 67, 75].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["METALLIC SNOW?!", "WELCOME TO VENUS", "A RADAR MYSTERY", "BRIGHT MOUNTAINS", "COOLER, NOT COLD", "THE FROST HYPOTHESIS", "POSSIBLE MINERALS", "NOT EARTH SNOW", "STILL A MYSTERY", "STRANGER THAN FICTION"];
const TITLE_ACCENT = ["#ffc61a", "#ffb040", "#ffd27a", "#ffe9b0", "#ff8a3a", "#ffc61a", "#d8dce6", "#ffffff", "#ffb040", "#ffc61a"];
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
const NOTE = ["ARTISTIC CONCEPT · COATING IS A HYPOTHESIS", "ARTISTIC CONCEPT · NOT MISSION IMAGERY", "CONCEPT SPACECRAFT · SIMULATED RADAR MAP", "SIMULATED RADAR MAP · NOT MISSION DATA",
  "SIMPLIFIED PROFILE · NOT TO SCALE", "HYPOTHESIS · DOTS ARE SCHEMATIC", "CANDIDATES ONLY · NOT CONFIRMED", "ARTISTIC CONCEPT · COATING IS A HYPOTHESIS", "CAUSE NOT YET CONFIRMED", "ARTISTIC CONCEPT · MIKE IS A HOLOGRAM"];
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
const SUN_V = v3(0.42, 0.5, -0.76).normalize(), SUN_S = v3(0.5, 0.75, 0.45).normalize(), SUN_SPACE = v3(-0.85, 0.25, 0.45).normalize();
type LightO = { sun: THREE.Vector3; key?: number; keyC?: string; size?: number; rim?: number; rimC?: string; rimDir?: THREE.Vector3; fill?: number; fillC?: string; groundC?: string; top?: number; env?: number; sunK?: number;
  fog?: [string, number, number]; warm?: number; warmAt?: THREE.Vector3; warmC?: string };
const light = (w: World, f: number, focus: THREE.Vector3, o: LightO) => {
  w.sky.u.uSun.value.copy(o.sun); w.sky.u.uK.value = o.sunK ?? 1; w.dust.u.uT.value = f / FPS; w.globe.u.uT.value = f / FPS; w.holo.u.uT.value = f / FPS; w.craft.beamU.uT.value = f / FPS;
  w.radar.u.uT.value = f / FPS; w.water.uT.value = f / FPS; w.dioramas.sway.uT.value = f / FPS;
  w.key.color.set(o.keyC ?? "#ffe0b0"); w.key.intensity = 3.0 * (o.key ?? 1); w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(o.sun, 30);
  const c = w.key.shadow.camera as THREE.OrthographicCamera, s = o.size ?? 2; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = 70; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * s / 4096) * 2;
  w.rim.color.set(o.rimC ?? "#ffd090"); w.rim.intensity = 1.4 * (o.rim ?? 1); w.rim.target.position.copy(focus); w.rim.position.copy(focus).add((o.rimDir ?? v3(-0.3, 0.5, -1)).clone().normalize().multiplyScalar(10));
  w.fill.color.set(o.fillC ?? "#ffd8a0"); w.fill.groundColor.set(o.groundC ?? "#6a3a26"); w.fill.intensity = 0.9 * (o.fill ?? 1);
  w.front.color.set("#fff2e0"); w.front.intensity = 0.45; w.front.target.position.copy(focus); w.front.position.copy(focus).add(v3(2, 3, 10));
  w.top.intensity = 0.7 * (o.top ?? 1); w.top.target.position.copy(focus); w.top.position.copy(focus).add(v3(0.5, 10, 1));
  w.warm.intensity = o.warm ?? 0; w.warm.position.copy(o.warmAt ?? focus); w.warm.color.set(o.warmC ?? "#ffb46a");
  w.scene.environmentIntensity = o.env ?? 0.6;
  const fg = o.fog ?? ["#d49a5c", 25, 170]; w.fog.color.set(fg[0]); w.fog.near = fg[1]; w.fog.far = fg[2];
  return o.sun;
};
const GRADE = { exposure: 0.96, temp: 0.05, tint: 0, contrast: 1.12, pivot: 0.42, saturation: 0.98, vibrance: 0.18, split: 0.3, shadows: "#3a1e2a", highlights: "#ffcc80", lift: [0.012, 0.006, 0.004] as [number, number, number], vignette: 0.32 };
const VEN_P: PostOpts = { bloom: 0.5, threshold: 1.08, knee: 0.6, rays: 0.4, rayDecay: 0.966, haze: 0.012, hazeColor: "#e8b070", hazePhase: 0.5, sunColor: "#ffd090", grade: { ...GRADE, exposure: 0.92, contrast: 1.16, saturation: 0.92, split: 0.12, shadows: "#2a2430" } };
const STUDIO_P: PostOpts = { bloom: 0.62, threshold: 1.0, knee: 0.6, rays: 0, rayDecay: 0.96, haze: 0, sunColor: "#ffe0a8", grade: { ...GRADE, exposure: 1.02, temp: 0.02, shadows: "#1e1020", vignette: 0.36 } };
const SPACE_P: PostOpts = { clear: "#05060e", bloom: 0.7, threshold: 0.95, knee: 0.6, rays: 0, rayDecay: 0.96, haze: 0, sunColor: "#ffe0a8", grade: { ...GRADE, exposure: 1.0, temp: 0.02, shadows: "#0a0a1a", vignette: 0.4 } };
const VL = (x: number, y: number, z: number) => VEN0.clone().add(v3(x, y, z));
const VH = (x: number, z: number, dy = 0) => VL(x, vH(x, z) + dy, z);
const VEN_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => light(w, f, focus, { sun: SUN_V, size: 2.5, keyC: "#ffe6c4", key: 0.8, fill: 1.15, fillC: "#f4dcb8", groundC: "#5a4a40",
  rim: 1.2, rimC: "#ffc070", rimDir: SUN_V, env: 0.55, fog: ["#c89058", 45, 320], ...o });
const STUDIO_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => light(w, f, focus, { sun: SUN_S, size: 3, key: 0.85, keyC: "#fff0dc", fill: 0.7, fillC: "#c8a8d8", groundC: "#2a1a14", env: 0.6, rim: 1.6, rimC: "#ffb860", rimDir: v3(-0.6, 0.3, -1), fog: ["#1e1626", 30, 80], ...o });
// the massif's summit (sampled once from the terrain)
const PEAK = (() => { let best = v3(0, -1, 0); for (let x = -24; x <= 24; x += 0.5) for (let z = MZ - 14; z <= MZ + 14; z += 0.5) { const y = vH(x, z); if (y > best.y) best = v3(x, y, z); } return best; })();
const COATED = (() => { const out: THREE.Vector3[] = []; for (let x = -20; x <= 20; x += 1) for (let z = MZ - 10; z <= MZ + 8; z += 1) { const y = vH(x, z); if (y > LINE + 1.2) out.push(v3(x, y, z)); } return out; })();
const nearestCoat = (x: number) => COATED.reduce((a, b) => (Math.abs(b.x - x) + Math.abs(b.y - PEAK.y) * 0.3 < Math.abs(a.x - x) + Math.abs(a.y - PEAK.y) * 0.3 ? b : a), COATED[0] ?? PEAK);

type StandO = { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; point?: THREE.Vector3; pointK?: number; chin?: number; l?: number; scale?: number; lift?: number; tilt?: number };
const standMike = (w: World, f: number, at: THREE.Vector3, yaw: number, o: StandO = {}) => {
  const sc = o.scale ?? 1, ball = ballAt(f, P3(at), false, sc), arms: Record<string, LimbPose> = {};
  if (o.wave) arms.right = { target: wave(ball, o.l ?? f, sc), weight: o.wave };
  if (o.point && (o.pointK ?? 0) > 0) arms.left = { target: reach(ball, o.point, 0.5 * sc), weight: o.pointK ?? 0 };
  if (o.chin) { const fwd = v3(Math.sin(yaw), 0, Math.cos(yaw)); arms.right = { target: ball.clone().add(fwd.multiplyScalar(0.36 * sc)).add(v3(0, -0.12 * sc, 0)), weight: o.chin }; }
  poseMike(w, f, { at: P3(at), yaw, look: o.look, joy: o.joy, surprise: o.surprise, arms, scale: sc, lift: o.lift, tilt: o.tilt });
  return ball;
};
const holoMike = (w: World, f: number, at: THREE.Vector3, yaw: number, o: StandO = {}) => {
  w.setHolo(1); w.holo.root.visible = true; w.holo.root.position.copy(at); w.holo.root.scale.setScalar((o.scale ?? 1) * 1.15);
  const ball = standMike(w, f, at.clone().add(v3(0, 0.07 * (o.scale ?? 1), 0)), yaw, { ...o, lift: (o.lift ?? 0) + 0.03 * Math.sin(f / 17) });
  w.mike.shadow.visible = false; return ball;
};
const yawTo = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(to.x - from.x, to.z - from.z);
const MK = () => VH(1.2, 2.5);                                                    // Mike's (virtual) spot on the plains

// ---------------------------------------------------------------- 1. METALLIC SNOW?! (a reveal from the lowlands to peaks with a possible grey coating; Mike, a hologram, looks up)
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "venus", "dust", "mike", "holo"]); const mk = MK();
  w.venus.coat.uCoat.value = 1; VEN_L(w, f, mk.clone().add(v3(0, 0.5, 0)), { size: 2 });
  const t = tween(l, 0, 110, E.inOutCubic);
  holoMike(w, f, mk, yawTo(mk, PEAK) + 0.1, { look: lerpV(VL(0, 1, -10), PEAK, t), surprise: E.outBack(seg(f, 58, 68)) * (1 - seg(f, 100, 118)), scale: 0.8, tilt: 0.12 * seg(f, 60, 75) });
  const eye = lerpV(VL(1.9, 0.95, 6.8), VL(2.6, 1.7, 7.2), t), tgt = lerpV(VL(1.0, -0.7, -4), PEAK.clone().add(VEN0).add(v3(0, -4.0, 0)), t);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: mk, post: { ...VEN_P, dof: { focus: camDist(cam) * (1 - 0.5 * t), aperture: 0.05 } },
    labels: [{ at: PEAK.clone().add(VEN0), text: "POSSIBLE METAL FROST", color: "#ffc61a", k: seg(f, 60, 68), dx: -90, dy: -150 }],
    pills: [TOP(l, "AN ARTIST'S CONCEPT", "#ffffff", 12, 9999, 26)] };
};

// ---------------------------------------------------------------- 2. WELCOME TO VENUS (the cloud-covered planet; a descent through the cloud deck to the hot plains)
const s2: ShotFn = (w, f, l) => {
  if (l < 70) {
    showOnly(w, ["globe"]); w.globe.u.uSun.value.copy(SUN_SPACE);
    const t = E.inOutSine(seg(l, 0, 70)), eye = SPACE0.clone().add(v3(-4 * t, 4 + 4 * t, 64 - 26 * t)), tgt = SPACE0.clone().add(v3(0, 1.5 + 4.5 * t, 0));
    light(w, f, SPACE0, { sun: SUN_SPACE }); const cam = look(P3(eye), P3(tgt), 46);
    return { cam, focus: SPACE0, post: { ...SPACE_P, dof: { focus: camDist(cam), aperture: 0 } },
      labels: [{ at: SPACE0.clone().add(v3(-6.2, 5.5, 5)), text: "VENUS", color: "#ffc61a", k: seg(f, 144, 152), dx: -60, dy: -150 }],
      pills: [TOP(l, "THICK CLOUDS", "#ffffff", 46, 9999, 28)],
      extra: (ctx, env) => { const a = seg(l, 58, 70); if (a > 0) { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = `rgba(255,226,170,${a})`; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); } } };
  }
  const below = seg(l, 92, 108), t = E.inOutSine(seg(l, 70, 120));
  showOnly(w, ["sky", "venus", "dust", "clouds"]); w.venus.coat.uCoat.value = 0;
  const eye = VL(0, 64 - 46 * t, 22 - 6 * t), tgt = VL(0, 54 - 54 * t, -8 - 20 * t);
  VEN_L(w, f, VL(0, 0, -6), { size: 12, fog: below < 1 ? ["#efd0a0", 4 + 21 * below, 40 + 130 * below] : ["#c89058", 45, 320] });
  w.clouds.u.uK.value = 1 - 0.6 * below;
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, post: { ...VEN_P, dof: { focus: camDist(cam), aperture: 0 } }, labels: [],
    pills: [TOP(l, "SURFACE ≈ 460 °C · HOT ENOUGH TO MELT LEAD", "#ff8a3a", 88, 9999, 24)],
    extra: (ctx, env) => { const a = 1 - seg(l, 70, 82); if (a > 0) { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = `rgba(255,226,170,${a})`; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); } } };
};

// ---------------------------------------------------------------- 3. A RADAR MYSTERY (a conceptual orbiter pings the surface; match cut to a simulated radar map)
const CRAFT_AT = SPACE0.clone().add(v3(-2.4, 12.6, 4.6));
const s3: ShotFn = (w, f, l) => {
  if (l < 60) {
    showOnly(w, ["globe", "craft"]); w.globe.u.uSun.value.copy(SUN_SPACE);
    const c = w.craft.root; c.position.copy(CRAFT_AT); const toC = SPACE0.clone().sub(CRAFT_AT).normalize(); c.quaternion.setFromUnitVectors(v3(0, -1, 0), toC);
    const alt = CRAFT_AT.distanceTo(SPACE0) - 10; w.craft.beam.scale.set(1, alt - 0.3, 1); w.craft.beamU.uK.value = seg(l, 6, 14);
    const hit = toC.clone().negate(); w.globe.u.uHit.value.set(hit.x, hit.y, hit.z, seg(l, 10, 18) * (0.7 + 0.3 * Math.sin(f / 3)));
    (w.craft.light.material as THREE.MeshBasicMaterial).color.set("#ff9a40").multiplyScalar(f % 20 < 10 ? 4 : 1.2);
    light(w, f, CRAFT_AT, { sun: SUN_SPACE, size: 3, key: 1.1, fill: 0.25, fillC: "#ffd8a0", groundC: "#1a1020", rim: 1.4, rimDir: v3(0.6, 0.3, -1), env: 0.8 });
    const t = E.inOutSine(seg(l, 0, 60)), eye = CRAFT_AT.clone().add(v3(2.6 - 0.8 * t, 1.0 + 0.3 * t, 5.4 + 0.6 * t)), tgt = CRAFT_AT.clone().add(v3(-0.2, -1.3 - 0.4 * t, -0.6));
    const cam = look(P3(eye), P3(tgt), 46);
    return { cam, focus: CRAFT_AT, post: { ...SPACE_P, dof: { focus: camDist(cam), aperture: 0.03 } },
      labels: [{ at: CRAFT_AT.clone().add(v3(0.6, 0.4, 0)), text: "CONCEPT SPACECRAFT", color: "#ffffff", k: seg(f, 250, 258), dx: 40, dy: -120 }, { at: CRAFT_AT.clone().addScaledVector(toC, 1.8), text: "RADAR PULSES", color: "#ffc61a", k: seg(f, 260, 268), dx: -150, dy: 60 }], pills: [] };
  }
  showOnly(w, ["studio", "radar"]); STUDIO_L(w, f, RADAR0, { size: 3 });
  w.radar.u.uScan.value = E.inOutSine(seg(f, 300, 344)); w.radar.u.uHi.value = 0;
  const t = E.inOutSine(seg(l, 60, 120)), eye = RADAR0.clone().add(v3(0.25 - 0.2 * t, 0.15, 5.6 - 0.4 * t)), tgt = RADAR0.clone().add(v3(0, -0.05, 0)), cam = look(P3(eye), P3(tgt), 46);
  const hi = w.radar.mapAt(PEAK.x, PEAK.z).applyMatrix4(w.radar.root.matrixWorld);
  return { cam, focus: tgt, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.02 } },
    labels: [{ at: hi, text: "HIGHLANDS", color: "#ffd27a", k: seg(f, 335, 343), dx: 120, dy: -330 }],
    pills: [TOP(l, "SIMULATED RADAR MAP", "#ffd27a", 62, 9999, 28)] };
};

// ---------------------------------------------------------------- 4. BRIGHT MOUNTAINS (radar-bright highlands; darker plains; a topographic cross-section)
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "radar"]); STUDIO_L(w, f, RADAR0, { size: 3 });
  w.radar.u.uScan.value = 1; w.radar.u.uHi.value = E.inOutSine(seg(f, 404, 424));
  const t = tween(l, 0, 135, E.inOutSine), eye = RADAR0.clone().add(v3(0.05, 0.12, 5.2 - 0.5 * t)), tgt = RADAR0.clone().add(v3(0, -0.3, 0)), cam = look(P3(eye), P3(tgt), 46);
  w.scene.updateMatrixWorld(true);
  const M = (x: number, z: number) => w.radar.mapAt(x, z).applyMatrix4(w.radar.root.matrixWorld);
  const extra = (ctx: Ctx, env: Env) => { const k = seg(f, 438, 450); if (k <= 0.01) return;
    const c2 = cam0(env); const L = M(MAP.x0, MZ).project(c2), Rr = M(MAP.x1, MZ).project(c2), xl = (L.x + 1) / 2 * env.W, xr = (Rr.x + 1) / 2 * env.W, yl = (1 - L.y) / 2 * env.H;
    ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = Math.min(1, k * 1.5);
    ctx.setLineDash([14, 10]); ctx.strokeStyle = "rgba(255,210,122,0.9)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(xl, yl); ctx.lineTo(xr, yl); ctx.stroke(); ctx.setLineDash([]);
    const top = env.H * 0.585, hgt = env.H * 0.07; ctx.fillStyle = "rgba(20,14,24,0.86)"; ctx.beginPath(); ctx.roundRect(xl - 10, top - 14, xr - xl + 20, hgt + 50, 18); ctx.fill(); ctx.strokeStyle = "#ffd27a"; ctx.lineWidth = 3; ctx.stroke();
    const mx = Math.max(...Array.from({ length: 121 }, (_, i) => vH(MAP.x0 + (MAP.x1 - MAP.x0) * i / 120, MZ)));
    for (let i = 0; i < 120; i++) { const xa = MAP.x0 + (MAP.x1 - MAP.x0) * i / 120, xb = MAP.x0 + (MAP.x1 - MAP.x0) * (i + 1) / 120, ya = vH(xa, MZ), yb = vH(xb, MZ);
      ctx.strokeStyle = (ya + yb) / 2 > LINE ? "#ffe9b0" : "#8a7a70"; ctx.lineWidth = (ya + yb) / 2 > LINE ? 6 : 4; ctx.beginPath();
      ctx.moveTo(xl + (xr - xl) * i / 120, top + hgt - hgt * Math.max(0, ya) / mx); ctx.lineTo(xl + (xr - xl) * (i + 1) / 120, top + hgt - hgt * Math.max(0, yb) / mx); ctx.stroke(); }
    ctx.font = FONT(20, 800); ctx.fillStyle = "#ffd27a"; ctx.textAlign = "left"; ctx.fillText("ELEVATION ALONG THE LINE", xl + 6, top + hgt + 26); probeRect(ctx, env, xl, top, xr - xl, hgt + 30, "ELEVATION ALONG THE LINE", "text");
    ctx.restore(); };
  return { cam, focus: tgt, extra, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.02 } },
    labels: [{ at: M(PEAK.x, PEAK.z), text: "RADAR-BRIGHT HIGHLANDS", color: "#ffe9b0", k: seg(f, 396, 404), dx: 40, dy: -300 },
      { at: M(-22, -12), text: "DARKER PLAINS", color: "#b8a8a0", k: seg(f, 469, 477), dx: 60, dy: -120 }],
    pills: [TOP(l, "BRIGHT ON RADAR, NOT TO THE EYE", "#ffe9b0", 10, 9999, 26)] };
};
// the shot's camera, re-placed for 2D overlays drawn after the 3D (set by the wrapper)
let CAM0: THREE.PerspectiveCamera | null = null;
const cam0 = (env: Env) => { void env; return CAM0!; };

// ---------------------------------------------------------------- 5. COOLER, NOT COLD (the side-view profile: hot lowlands, slightly cooler peaks)
const PX = (x: number, dy = 0, z = 0.36) => PROFILE0.clone().add(v3(x, proY(x) + dy, z));
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "profile"]); STUDIO_L(w, f, PROFILE0, { size: 3.4 });
  const th = E.inOutSine(seg(f, 505, 528)); w.profile.u.uTh.value = th; w.profile.u.uGlow.value = th; w.profile.u.uCoat.value = 0;
  const t = tween(l, 0, 120, E.inOutSine), pk = w.profile.peakX;
  const eye = lerpV(PROFILE0.clone().add(v3(-0.4, 0.8, 9.0)), PROFILE0.clone().add(v3(pk * 0.3, 2.2, 9.4)), t), tgt = lerpV(PROFILE0.clone().add(v3(-0.3, 0.9, 0)), PROFILE0.clone().add(v3(pk * 0.3, 1.3, 0)), t);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.02 } },
    labels: [{ at: PX(-2.0, 0, 0.36), text: "LOWLANDS ≈ 460 °C", color: "#ff8a3a", k: seg(f, 525, 533), dx: 120, dy: -260 },
      { at: PX(pk, 0, 0.36), text: "HIGHEST PEAK ≈ 380 °C", color: "#ffd27a", k: seg(f, 579, 587), dx: -40, dy: -180 }],
    pills: [TOP(l, "STILL FAR HOTTER THAN AN OVEN", "#ff8a3a", 75, 9999, 26)] };
};

// ---------------------------------------------------------------- 6. THE FROST HYPOTHESIS (conceptual dots rise from the warm lowlands and settle on the cooler peak)
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "profile", "vapor"]); STUDIO_L(w, f, PROFILE0, { size: 3.4 });
  const landed = w.profile.setVapor(f, 636, seg(f, 636, 644));
  w.profile.u.uTh.value = 0.55; w.profile.u.uGlow.value = 0.6; w.profile.u.uCoat.value = Math.min(1, E.inOutSine(seg(f, 712, 770)) * 0.6 + landed * 0.7);
  const t = tween(l, 10, 150, E.inOutCubic), pk = w.profile.peakX;
  const eye = lerpV(PROFILE0.clone().add(v3(-1.6, 1.0, 3.4)), PROFILE0.clone().add(v3(pk * 0.3, 1.9, 9.0)), t), tgt = lerpV(PROFILE0.clone().add(v3(-1.3, 0.9, 0)), PROFILE0.clone().add(v3(pk * 0.3, 1.25, 0)), t);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.04 * (1 - t) + 0.015 } },
    labels: [{ at: PX(-1.3, 0.55, 0.2), text: "METAL-CONTAINING GASES", color: "#d8dce6", k: seg(f, 666, 674) * (1 - seg(f, 724, 730)), dx: 40, dy: -170 },
      { at: PX(pk, 0.02, 0.3), text: "CONDENSE ON COOLER PEAKS", color: "#ffc61a", k: seg(f, 730, 738), dx: -30, dy: -120 }],
    pills: [TOP(l, "ONE HYPOTHESIS · NOT CONFIRMED", "#ffc61a", 12, 9999, 26)] };
};

// ---------------------------------------------------------------- 7. POSSIBLE MINERALS (two candidate samples and a modelled coated rock; a slow side orbit)
const SP_ = (p: THREE.Vector3, dy: number) => SAMPLES0.clone().add(p).add(v3(0, PED.h + dy, 0));
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "samples"]); STUDIO_L(w, f, SAMPLES0.clone().add(v3(0, PED.h, 0)), { size: 2, rim: 2 });
  w.samples.rockCoat.uCoat.value = 1;
  w.samples.rings.forEach((r, i) => ((r.material as THREE.MeshBasicMaterial).color.set("#ffb040").multiplyScalar(2.2 + (i === (f < 816 ? 0 : f < 860 ? 1 : 2) ? 1.6 : 0))));
  const a = -0.3 + 0.45 * tween(l, 0, 120, E.inOutSine), R = 3.0, c = SAMPLES0.clone().add(v3(0, PED.h - 0.3, 0.0));
  const eye = c.clone().add(v3(Math.sin(a) * R, 1.75, Math.cos(a) * R)), cam = look(P3(eye), P3(c), 46);
  return { cam, focus: c, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.03 } },
    labels: [{ at: SP_(PED.galena, 0.2), text: "LEAD SULFIDE · CANDIDATE", color: "#d8dce6", k: seg(f, 790, 798), dx: 90, dy: 140 },
      { at: SP_(PED.bismuth, 0.25), text: "BISMUTH SULFIDE · CANDIDATE", color: "#d8dce6", k: seg(f, 823, 831), dx: -200, dy: 290 },
      { at: SP_(PED.rock, 0.32), text: "MODELLED COATING ?", color: "#ffc61a", k: seg(f, 864, 872), dx: 150, dy: -110 }],
    pills: [TOP(l, "STYLISED SAMPLES · NOT THE REAL THING", "#ffffff", 12, 9999, 24)] };
};

// ---------------------------------------------------------------- 8. NOT EARTH SNOW (Earth's water snow vs Venus's proposed mineral frost, side by side)
const DP = (p: THREE.Vector3, dy: number) => DIO0.clone().add(p).add(v3(0, DIO.h + dy, 0));
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "dioramas"]); STUDIO_L(w, f, DIO0.clone().add(v3(0, DIO.h, 0)), { size: 2.6, rim: 1.8 });
  w.dioramas.vCoat.uCoat.value = 1;
  const t = tween(l, 0, 60, E.inOutCubic), c = DIO0.clone().add(v3(-1.05 * (1 - t), DIO.h + 0.45, 0));
  const eye = c.clone().add(v3(0, 1.5 + 0.4 * t, 4.0 + 2.2 * t)), cam = look(P3(eye), P3(c), 46);
  return { cam, focus: c, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.02 } },
    labels: [{ at: DP(DIO.earth, 1.05), text: "EARTH: FROZEN WATER", color: "#ffffff", k: seg(f, 906, 914), dx: 0, dy: -170 },
      { at: DP(DIO.venus, 0.95), text: "VENUS: POSSIBLE MINERAL FROST", color: "#ffc61a", k: seg(f, 939, 947), dx: -200, dy: -290 }],
    pills: [TOP(l, "NOT FROZEN WATER", "#ffffff", 66, 9999, 28)] };
};

// ---------------------------------------------------------------- 9. STILL A MYSTERY (Mike, thoughtful, at the radar screen; the cause is not confirmed)
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "radar", "mike"]); w.setHolo(0); STUDIO_L(w, f, RADAR0, { size: 3 });
  w.radar.u.uScan.value = 1; w.radar.u.uHi.value = 0.6 + 0.4 * Math.sin(f / 12);
  w.scene.updateMatrixWorld(true);
  const mk = STUDIO0.clone().add(v3(-10.4, 0, 1.0)), hiP = w.radar.mapAt(PEAK.x, PEAK.z).applyMatrix4(w.radar.root.matrixWorld);
  standMike(w, f, mk, yawTo(mk, RADAR0) + 0.25, { look: hiP, chin: seg(f, 1020, 1032) * (1 - seg(f, 1100, 1118)), scale: 0.95, tilt: 0.14 * seg(f, 1028, 1045) });
  const rf = E.inOutSine(seg(f, 1040, 1070));
  const eye = STUDIO0.clone().add(v3(-9.6, 1.55, 7.2)), tgt = STUDIO0.clone().add(v3(-11.2, 1.4, 0.5)), cam = look(P3(eye), P3(tgt), 46);
  const dS = eye.distanceTo(RADAR0), dM = eye.distanceTo(mk.clone().add(v3(0, 0.5, 0)));
  return { cam, focus: tgt, post: { ...STUDIO_P, dof: { focus: dS + (dM - dS) * rf, aperture: 0.09 } },
    labels: [{ at: hiP, text: "?", color: "#ffc61a", k: seg(f, 1031, 1039), dx: 0, dy: -110 }],
    pills: [TOP(l, "CAUSE NOT CONFIRMED", "#ffb040", 26, 9999, 28), TOP(l, "FROST? OTHER MINERALS? ROCK PROPERTIES?", "#ffffff", 50, 9999, 22, 0.3)] };
};

// ---------------------------------------------------------------- 10. STRANGER THAN FICTION (a golden hero panorama; Mike, a hologram, waves; a wide pullback)
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "venus", "dust", "mike", "holo"]); const mk = MK();
  w.venus.coat.uCoat.value = 1; VEN_L(w, f, mk.clone().add(v3(0, 0.5, 0)), { size: 2.4, sunK: 1.25, warm: 0.6, warmAt: mk.clone().add(v3(0, 1.0, 0.8)), warmC: "#7ff6ff" });
  const t = tween(l, 0, 195, E.inOutCubic);
  const eye = lerpV(VL(2.4, 1.3, 5.6), VL(3.0, 1.8, 8.0), t), tgt = lerpV(mk.clone().add(v3(-0.4, 0.95, -1.2)), mk.clone().add(v3(-0.6, -0.1, -6)), t);
  const faceCam = seg(f, 1250, 1264);
  const yaw = yawTo(mk, PEAK.clone().add(VEN0)) * (1 - faceCam) + yawTo(mk, eye) * faceCam;
  holoMike(w, f, mk, yaw, { look: faceCam > 0.5 ? eye : PEAK.clone().add(VEN0), joy: f > 1200, wave: seg(f, 1268, 1276) * (1 - seg(f, 1306, 1318)), l, scale: 0.8 });
  const cam = look(P3(eye), P3(tgt), 46), fade = seg(f, 1300, 1320);
  return { cam, focus: mk, post: { ...VEN_P, grade: { ...VEN_P.grade!, exposure: 0.96 * (1 - 0.3 * fade), vignette: 0.32 + 0.25 * fade }, dof: { focus: camDist(cam), aperture: 0.06 * (1 - t) + 0.015 } },
    labels: [{ at: nearestCoat(PEAK.x).clone().add(VEN0), text: "POSSIBLE METAL FROST", color: "#ffc61a", k: seg(f, 1152, 1160) * (1 - seg(f, 1240, 1248)), dx: -60, dy: -160 }],
    pills: [TOP(l, "A HYPOTHESIS · NOT CONFIRMED", "#ffc61a", 40, 9999, 26)] };
};

// ---------------------------------------------------------------- the shot wrapper
type View = { cam: CamState; focus: THREE.Vector3; post: PostOpts };
type Out = View & { labels?: Label[]; pills?: Pill[]; extra?: (ctx: Ctx, env: Env) => void };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "vfrostWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "vfrostCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.01, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []); w.setHolo(0);
  w.venus.coat.uCoat.value = 0; w.profile.u.uTh.value = 0; w.profile.u.uGlow.value = 0; w.profile.u.uCoat.value = 0; w.profile.setVapor(0, 0, 0);
  w.radar.u.uScan.value = 1; w.radar.u.uHi.value = 0; w.radar.u.uDim.value = 1; w.craft.beamU.uK.value = 0; w.globe.u.uHit.value.set(0, 1, 0, 0); w.clouds.u.uK.value = 1;
  w.samples.rockCoat.uCoat.value = 0; w.dioramas.vCoat.uCoat.value = 0;
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.near = 0.01; cam.far = 400;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  w.scene.updateMatrixWorld(true);
  drawPost(ctx, env, w.scene, cam, { ...out.post, sun: cam.position.clone().add(w.sky.u.uSun.value.clone().multiplyScalar(150)) });
  const labCam = cam.clone(); labCam.updateMatrixWorld(true); CAM0 = labCam;
  if (out.extra) out.extra(ctx, env);
  labels(ctx, env, labCam, (out.labels ?? []).filter((x) => x.text));
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, labCam, env);
};
void sstep; void hash; void AT; void sky; void MX; void proLineY; void wp; void TAU;

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = vfrostScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 60, kind: "riser", variant: "soft", label: "mystery accent" },
  { frame: 120, kind: "whoosh", variant: "deep", label: "soft planetary rumble" },
  { frame: 188, kind: "whoosh", variant: "air", label: "through the clouds" },
  { frame: 254, kind: "tap", variant: "tickHi", label: "radar ping" },
  { frame: 266, kind: "tap", variant: "tickHi", label: "radar ping" },
  { frame: 300, kind: "chime", variant: "glint", label: "discovery ping" },
  { frame: 406, kind: "tap", variant: "tick", label: "subtle radar pulse" },
  { frame: 495, kind: "swish", variant: "soft", label: "transition tone" },
  { frame: 640, kind: "chime", variant: "sparkle", label: "soft discovery tone" },
  { frame: 790, kind: "tap", variant: "tock", label: "quiet science accent" },
  { frame: 939, kind: "chime", variant: "bell", label: "gentle reveal" },
  { frame: 1031, kind: "impact", variant: "soft", label: "reflective pulse" },
  { frame: 1206, kind: "chime", variant: "sparkle", label: "uplifting finish" },
  { frame: 1300, kind: "pop", label: "end" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const vfrost: Film = {
  meta: { title: "Could Venus Have Metallic Snow?!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "question venus radar bright cooler idea minerals earth mystery finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
