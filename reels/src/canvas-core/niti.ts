// A METAL THAT CAN REMEMBER ITS SHAPE! A ~44 s vertical (9:16) 3D cartoon explainer, narrated. Established materials
// science (Nitinol, a nickel-titanium shape-memory alloy), not a new discovery; every scene is an illustration.
//
// Story in three sentences:
//   Setup:          Mike finds a bent wire beside the ghost of its loop: it is Nitinol, an alloy of nickel and titanium.
//   Transformation: the trained loop is bent into a zigzag while cool and stays bent; lowered into warm water (above
//                   its designed transition temperature) it moves back toward its trained loop by itself, in one shot.
//   Payoff:         inside, the atoms take different crystal structures (cool martensite that can deform, warm
//                   austenite that holds the trained shape); engineers build tiny mechanisms that move when heated;
//                   it depends on the alloy, training, temperature and how far it is bent.
// The token: the one wire specimen (its trained loop and its temporary zigzag), and its dashed hologram outline.
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field, bloom, crepuscular rays from the
// window, haze, ACES and a colour grade. The world (nitiWorld.ts): procedural wire (curvature-built, length-true), stand,
// gripper, beaker, hot plate, actuator, lattice and lab; noise displacement (the water surface, the hills outside, the
// brushed metal); instanced foliage (trees outside, potted leaves, swaying); PBR metals and glass; PCF soft shadow
// maps; a water shader; a volumetric light shaft; HDR emissives (LED strips, the amber warmth cues, the hologram
// outline, cell edges, Mike); particle systems (dust motes).
//
// Honesty: no melting, no glowing metal, no flames, no DIY steps; the wire returns only when heated; recovery is
// "toward" its trained shape, within limits; the crystal diagrams are simplified schematics, not real atoms; the
// actuator is a concept; not every metal (or every Nitinol part) behaves the same way.
//
// Clock: the narration (Kokoro, voice af_heart; films/niti/narration.json, baked in nitiVoice.ts) is measured first;
// every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./nitiVoice";
import { nitiScore } from "./nitiScore";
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
import { buildWorld, showOnly, wirePts, WIRE, BEAKER, PLAT, ACT, LAB0, STUDIO0, type World, type Atom, type Bond } from "./nitiWorld";
import { sstep } from "./sandboxWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1304) on the 22-bar score: 1320 (44.0 s)
const CUTS = [0, 9, 18, 26, 33, 42, 52, 61, 70, 78].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["METAL WITH A MEMORY?", "MEET NITINOL", "BEND IT", "ADD HEAT", "IT REMEMBERS!", "THE SECRET IS INSIDE", "COOL VS WARM", "REAL TECHNOLOGY", "A REAL MATERIAL", "SCIENCE OR MAGIC?"];
const TITLE_ACCENT = ["#5ff2ff", "#ffc61a", "#43f0d0", "#ffa040", "#5ff2ff", "#9fc4ff", "#ffa040", "#43f0d0", "#ffc61a", "#ffc61a"];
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
const NOTE = ["ILLUSTRATION · NOT REAL LAB FOOTAGE", "SIMPLIFIED ATOM MODEL · NOT TO SCALE", "A SPECIALLY TRAINED SPECIMEN · ILLUSTRATION", "ILLUSTRATION · NOT A DIY EXPERIMENT",
  "ONE CONTINUOUS SHOT · NO CUT", "SIMPLIFIED SCHEMATIC · NOT REAL ATOMS", "SIMPLIFIED SCHEMATIC · NOT REAL ATOMS", "CONCEPTUAL ACTUATOR · SIMPLIFIED", "NOT EVERY METAL BEHAVES THIS WAY", "NO MELTING · A SOLID-STATE CHANGE"];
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
const SUN_LAB = v3(-0.35, 0.5, -0.8).normalize(), SUN_STUDIO = v3(0.45, 0.8, 0.4).normalize();
type LightO = { sun: THREE.Vector3; key?: number; keyC?: string; size?: number; rim?: number; rimC?: string; rimDir?: THREE.Vector3; fill?: number; fillC?: string; groundC?: string; top?: number; env?: number; sunK?: number; warmSky?: number;
  fog?: [string, number, number]; warm?: number; warmAt?: THREE.Vector3 };
const light = (w: World, f: number, focus: THREE.Vector3, o: LightO) => {
  w.sky.u.uSun.value.copy(o.sun); w.sky.u.uK.value = o.sunK ?? 1; w.sky.u.uWarm.value = o.warmSky ?? 0; w.sway.uT.value = f / FPS; w.beaker.u.uT.value = f / FPS; w.beaker.u.uSunW.value.copy(o.sun);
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
const GRADE = { exposure: 0.96, temp: 0.05, tint: 0, contrast: 1.1, pivot: 0.42, saturation: 1.08, vibrance: 0.18, split: 0.3, shadows: "#0b3a3a", highlights: "#ffd08a", lift: [0.004, 0.01, 0.01] as [number, number, number], vignette: 0.3 };
const LAB_P: PostOpts = { bloom: 0.45, threshold: 1.1, knee: 0.6, rays: 0.3, rayDecay: 0.962, haze: 0.012, hazeColor: "#ffe0b0", hazePhase: 0.5, sunColor: "#ffe0a8", grade: GRADE };
const STUDIO_P: PostOpts = { bloom: 0.6, threshold: 1.0, knee: 0.6, rays: 0, rayDecay: 0.96, haze: 0, sunColor: "#ffe0a8", grade: { ...GRADE, exposure: 1.02, temp: 0.02, shadows: "#06262c", vignette: 0.38 } };
const LAB_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => { const sun = light(w, f, focus, { sun: SUN_LAB, size: 1.8, ...o }); w.lab.set(f, sun, 0.85); return sun; };
const STUDIO_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => light(w, f, focus, { sun: SUN_STUDIO, size: 2.5, key: 0.9, fill: 0.5, fillC: "#5fa8b8", groundC: "#06262c", env: 0.45, rim: 1.6, rimDir: v3(-0.4, 0.6, -1), fog: ["#03121a", 14, 40], ...o });

type StandO = { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; point?: THREE.Vector3; pointK?: number; l?: number; scale?: number; lift?: number };
const standMike = (w: World, f: number, at: THREE.Vector3, yaw: number, o: StandO = {}) => {
  const sc = o.scale ?? 1, ball = ballAt(f, P3(at), false, sc), arms: Record<string, LimbPose> = {};
  if (o.wave) arms.right = { target: wave(ball, o.l ?? f, sc), weight: o.wave };
  if (o.point && (o.pointK ?? 0) > 0) arms.left = { target: reach(ball, o.point, 0.5 * sc), weight: o.pointK ?? 0 };
  poseMike(w, f, { at: P3(at), yaw, look: o.look, joy: o.joy, surprise: o.surprise, arms, scale: sc, lift: o.lift });
  return ball;
};
const yawTo = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(to.x - from.x, to.z - from.z);

/** the main stand and its wire: placed, the arm at a height (above the stand's base), the wire at blend t */
const PY = PLAT.H;
const placeStand = (w: World, i: number, at: THREE.Vector3, armY: number) => { const s = w.stands[i]; s.root.visible = true; s.root.position.copy(at); s.set(armY); s.root.updateMatrixWorld(true); return s; };
const wireAt = (w: World, t: number, u: number) => { const p = wirePts(t, 60); return w.stands[0].jaw.localToWorld(p[Math.round(u * 60)].clone()); };
const loopCentre = (w: World) => { const p = wirePts(0, 60); const c = v3(0, 0, 0); for (let i = 26; i < 54; i++) c.add(p[i]); return w.stands[0].jaw.localToWorld(c.multiplyScalar(1 / 28)); };
const BX = 0.1, ARM_LAB = 1.0, ARM_HIGH = 1.8, ARM_WATER = 1.12;

// the lattice: two species, cool or warm tint
const NI = new THREE.Color("#7fe0b0"), TI = new THREE.Color("#8f9cff"), COOLC = new THREE.Color("#6ea8ff"), WARMC = new THREE.Color("#ffa040");
type Shape = (i: number, j: number) => [number, number];
const slab = (out: { a: Atom[]; b: Bond[] }, c: THREE.Vector3, nx: number, ny: number, a: number, shape: Shape, tint: THREE.Color, k = 1, depth = 2) => {
  if (k <= 0.001) return;
  const idx = (i: number, j: number, l: number) => out.a.length - nx * ny * depth + (l * ny + j) * nx + i;
  const ox = ((nx - 1) * a) / 2, oy = ((ny - 1) * a) / 2;
  for (let l = 0; l < depth; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, y] = shape(i, j), ni = (i + j + l) % 2 === 0;
    out.a.push({ p: c.clone().add(v3(x - ox, y - oy, -l * a)), c: (ni ? NI : TI).clone().lerp(tint, 0.35), r: (ni ? 0.036 : 0.041) * k }); }
  const bc = tint.clone().multiplyScalar(1.7);
  for (let l = 0; l < depth; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = out.a[idx(i, j, l)].p;
    if (i + 1 < nx) out.b.push({ a: p, b: out.a[idx(i + 1, j, l)].p, c: bc, r: 0.006 * k }); if (j + 1 < ny) out.b.push({ a: p, b: out.a[idx(i, j + 1, l)].p, c: bc, r: 0.006 * k });
    if (l + 1 < depth) out.b.push({ a: p, b: out.a[idx(i, j, l + 1)].p, c: bc, r: 0.004 * k }); }
};
const LA = 0.12;
const AUS: Shape = (i, j) => [i * LA, j * LA];
const tri = (j: number) => { const m = ((j % 4) + 4) % 4; return m <= 2 ? m : 4 - m; };
const MART: Shape = (i, j) => [i * LA + 0.028 * tri(j), j * LA * 0.96];
const DETW: Shape = (i, j) => [i * LA + 0.028 * j, j * LA * 0.96];
const mixS = (A: Shape, B: Shape, t: number): Shape => (i, j) => { const a = A(i, j), b = B(i, j); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };

// 2D glyphs: a thermometer and a bend arrow (conceptual icons)
const thermo = (ctx: Ctx, x: number, y: number, s: number, fill: number, k: number) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); ctx.scale(s * E.outBack(Math.min(1, k)), s * E.outBack(Math.min(1, k)));
  ctx.fillStyle = "rgba(14,16,36,0.88)"; ctx.beginPath(); ctx.roundRect(-30, -62, 60, 116, 30); ctx.fill(); ctx.strokeStyle = "#ffa040"; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.roundRect(-8, -48, 16, 70, 8); ctx.fill(); ctx.beginPath(); ctx.arc(0, 30, 14, 0, TAU); ctx.fill();
  ctx.fillStyle = "#ffa040"; ctx.beginPath(); ctx.arc(0, 30, 9, 0, TAU); ctx.fill(); const h = 10 + 52 * fill; ctx.fillRect(-4, 24 - h, 8, h); ctx.restore(); };
const bendIcon = (ctx: Ctx, x: number, y: number, s: number, k: number) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); ctx.scale(s * E.outBack(Math.min(1, k)), s * E.outBack(Math.min(1, k)));
  ctx.fillStyle = "rgba(14,16,36,0.88)"; ctx.beginPath(); ctx.roundRect(-58, -58, 116, 116, 30); ctx.fill(); ctx.strokeStyle = "#43f0d0"; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-30, 30); ctx.quadraticCurveTo(-30, -30, 26, -30); ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(38, -30); ctx.lineTo(16, -46); ctx.lineTo(16, -14); ctx.closePath(); ctx.fill(); ctx.restore(); };
const toScreen = (p: THREE.Vector3, cam: THREE.PerspectiveCamera, env: Env) => { const q = p.clone().project(cam); return { x: ((q.x + 1) / 2) * env.W, y: ((1 - q.y) / 2) * env.H }; };

// ---------------------------------------------------------------- 1. METAL WITH A MEMORY? (a bent wire, the ghost of its loop)
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "platform", "stand0", "mike"]); LAB_L(w, f, v3(0.2, 0.6, 0));
  placeStand(w, 0, v3(0, PY, 0), ARM_LAB); w.wire.set(1, { ghost: seg(f, 60, 80) });
  const mk = v3(0.6, PY, -0.75), mid = wireAt(w, 1, 0.55);
  standMike(w, f, mk, yawTo(mk, mid), { look: mid, surprise: E.outBack(seg(f, 10, 20)) * (1 - seg(f, 100, 125)), scale: 0.7 });
  const t = tween(l, 4, 46, E.inOutCubic), eye = lerpV(v3(1.55, 1.05, 3.1), v3(0.32, 0.86, 1.95), t), tgt = lerpV(v3(0.45, 0.58, 0), v3(0.22, 0.62, 0), t);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: mid, post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.08 + 0.18 * t } },
    labels: [{ at: wireAt(w, 1, 0.62), text: "BENT METAL", color: "#c9ccd0", k: seg(f, 22, 30), dx: -170, dy: -40 }, { at: loopCentre(w), text: "ITS ORIGINAL SHAPE", color: "#5ff2ff", k: seg(f, 91, 99), dx: 120, dy: 190 }],
    pills: [] };
};

// ---------------------------------------------------------------- 2. MEET NITINOL (the specimen on a stand; the two metals; an ordered lattice)
const C2 = STUDIO0.clone().add(v3(0.55, 1.15, 0));
const B2 = (() => { const sites: { p: THREE.Vector3; ni: boolean }[] = [], A = 0.15;
  for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) for (let k = 0; k <= 3; k++) sites.push({ p: v3((i - 1.5) * A, (j - 1.5) * A, (k - 1.5) * A), ni: false });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) sites.push({ p: v3((i - 1) * A, (j - 1) * A, (k - 1) * A), ni: true });
  return sites; })();
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "stand0", "lattice"]); STUDIO_L(w, f, STUDIO0.clone().add(v3(0, 0.9, 0)), { fill: 1.3, env: 0.75 });
  const PED = STUDIO0.clone().add(v3(-0.75, 0, 0)); w.studio.ped.position.set(-0.75, 0, 0);
  placeStand(w, 0, PED.clone().add(v3(0.42, 0.6, 0)), 1.0); w.wire.set(0);
  const yaw = 0.5 + l * 0.006, rot = (p: THREE.Vector3) => p.clone().applyAxisAngle(v3(0, 1, 0), yaw);
  const out = { a: [] as Atom[], b: [] as Bond[] };
  let niT = C2.clone(), tiT = C2.clone();
  B2.forEach((s, n) => { const site = rot(s.p).add(C2), h = hash(n, 3), lead = n === 21 || n === 64 + 13;
    const start = lead ? (s.ni ? C2.clone().add(v3(-0.32, 0.05, 0.2)) : C2.clone().add(v3(0.32, -0.02, 0.2))) : C2.clone().add(v3((hash(n, 1) - 0.5) * 1.6, (hash(n, 2) - 0.5) * 1.2, (h - 0.5) * 1.0 + 0.3));
    const appear = lead ? seg(f, s.ni ? 223 : 240, (s.ni ? 223 : 240) + 8) : seg(f, 244 + 10 * h, 250 + 10 * h);
    const go = E.inOutCubic(seg(f, 246 + 12 * h, 258 + 12 * h)), p = start.lerp(site, go).add(v3(0, lead ? 0.02 * Math.sin(f / 9 + n) * (1 - go) : 0, 0));
    const big = lead ? 1.9 - 0.9 * go : 1;
    if (lead) { if (s.ni) niT = p.clone(); else tiT = p.clone(); }
    if (appear > 0) out.a.push({ p, c: (s.ni ? NI : TI).clone(), r: (s.ni ? 0.04 : 0.046) * big * E.outBack(Math.min(1, appear)) }); });
  const bk = seg(f, 258, 268);
  if (bk > 0) { const A = 0.15; for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) for (let k = 0; k <= 3; k++) { const p = rot(v3((i - 1.5) * A, (j - 1.5) * A, (k - 1.5) * A)).add(C2);
    for (const d of [v3(A, 0, 0), v3(0, A, 0), v3(0, 0, A)]) { const q = v3((i - 1.5) * A, (j - 1.5) * A, (k - 1.5) * A).add(d); if (Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)) > 1.5 * A + 1e-6) continue;
      out.b.push({ a: p, b: rot(q).add(C2), c: new THREE.Color("#43f0d0").multiplyScalar(1.6), r: 0.005 * bk }); } } }
  w.lattice.set(out.a, out.b);
  const t = tween(l, 58, 122, E.inOutCubic), wireMid = wireAt(w, 0, 0.5);
  const eye = lerpV(wireMid.clone().add(v3(0.16, 0.12, 1.3)), C2.clone().add(v3(0.05, 0.12, 2.1)), t), tgt = lerpV(wireMid.clone().add(v3(0.08, 0.1, 0)), C2.clone().add(v3(-0.15, -0.12, 0)), t);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: tgt, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.06 } },
    labels: [{ at: wireAt(w, 0, 0.3), text: "NITINOL WIRE", color: "#c9ccd0", k: seg(f, 184, 192) * (1 - seg(f, 216, 222)), dx: 190, dy: -110 },
      { at: niT, text: "Ni · NICKEL", color: "#7fe0b0", k: seg(f, 223, 231) * (1 - seg(f, 250, 256)), dx: -100, dy: -150 }, { at: tiT, text: "Ti · TITANIUM", color: "#8f9cff", k: seg(f, 240, 248) * (1 - seg(f, 256, 262)), dx: -200, dy: 150 }],
    pills: [TOP(l, "NITINOL = NICKEL + TITANIUM", "#ffc61a", 72, 9999, 30)] };
};

// ---------------------------------------------------------------- 3. BEND IT (a gripper bends the trained loop into a zigzag; it stays)
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "platform", "stand0", "gripper"]); LAB_L(w, f, v3(0.1, 0.6, 0));
  placeStand(w, 0, v3(0, PY, 0), ARM_LAB);
  const t = E.inOutSine(seg(f, 300, 346)); w.wire.set(t);
  const tip = w.stands[0].jaw.localToWorld(w.wire.tipAt(t));
  const inK = E.outCubic(seg(f, 272, 294)), outK = E.inCubic(seg(f, 358, 384));
  w.gripper.root.visible = true; w.gripper.root.position.copy(tip).add(v3(0.7 * (1 - inK) + 0.8 * outK, 0.12 * (1 - inK) + 0.1 * outK, 0)); w.gripper.root.rotation.set(0, 0, -0.15);
  w.gripper.set(1 - seg(f, 292, 298) + seg(f, 350, 356));
  const eye = v3(0.14 + 0.05 * Math.sin(l / 40), 0.82, 2.0), tgt = v3(0.14 + 0.06 * (tip.x - 0.05), 0.64, 0);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: wireAt(w, t, 0.5), post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.25 } },
    labels: [{ at: loopCentre(w), text: "TRAINED SHAPE", color: "#5ff2ff", k: seg(f, 279, 287) * (1 - seg(f, 300, 306)), dx: 150, dy: 160 },
      { at: wireAt(w, 1, 0.55), text: "TEMPORARY SHAPE", color: "#c9ccd0", k: seg(f, 366, 374), dx: -150, dy: 200 }],
    pills: [TOP(l, "BENT WHILE COOL", "#43f0d0", 64, 9999, 30)] };
};

// ---------------------------------------------------------------- 4. ADD HEAT (lowered into warm water; amber cues, not glowing metal)
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "platform", "stand0", "beaker", "mike"]);
  const bt = v3(BX, PY, 0); w.beaker.root.position.copy(bt);
  LAB_L(w, f, v3(0.2, 0.7, 0), { warm: 1.4, warmAt: bt.clone().add(v3(0, 0.2, 0.45)) });
  const k = E.inOutCubic(seg(f, 398, 470)); placeStand(w, 0, v3(0, PY, 0), ARM_HIGH + (ARM_WATER - ARM_HIGH) * k); w.wire.set(1);
  w.beaker.set({ warm: 0.35 + 0.65 * seg(f, 405, 420), thermo: 0.2 + 0.7 * E.inOutSine(seg(f, 410, 490)) });
  const mk = v3(0.95, PY, -1.0); standMike(w, f, mk, yawTo(mk, bt), { look: wireAt(w, 1, 0.8), scale: 0.7 });
  const t = tween(l, 0, 105, E.inOutSine), eye = lerpV(v3(1.05, 1.36, 2.35), v3(0.9, 1.3, 2.1), t), tgt = v3(0.38, 0.9, 0);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: v3(0.1, 1.0, 0), post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.12 } },
    labels: [{ at: bt.clone().add(v3(-0.2, 0.62, 0.3)), text: "WARM WATER", color: "#ffa040", k: seg(f, 408, 416), dx: 110, dy: -170 }],
    pills: [TOP(l, "ABOVE ITS TRANSITION TEMPERATURE", "#ffa040", 58, 9999, 26)] };
};

// ---------------------------------------------------------------- 5. IT REMEMBERS! (one continuous shot: the zigzag returns toward the loop)
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "platform", "stand0", "beaker", "mike"]);
  const bt = v3(BX, PY, 0); w.beaker.root.position.copy(bt);
  LAB_L(w, f, v3(0.1, 0.7, 0), { warm: 1.4, warmAt: bt.clone().add(v3(0, 0.2, 0.45)) });
  placeStand(w, 0, v3(0, PY, 0), ARM_WATER);
  const t = 1 - E.inOutSine(seg(f, 515, 600)); w.wire.set(t, { ghost: seg(f, 500, 512) * (1 - seg(f, 600, 618)) * 0.8 });
  w.beaker.set({ warm: 1, thermo: 0.9 });
  const mk = v3(-0.5, PY, -0.85); standMike(w, f, mk, yawTo(mk, v3(0.1, 0.8, 0.5)), { look: wireAt(w, t, 0.6), surprise: E.outBack(seg(f, 548, 560)), joy: f > 600, scale: 0.7 });
  const d = tween(l, 0, 135, E.inOutSine), eye = v3(0.16, 0.88 - 0.02 * d, 1.95 - 0.25 * d), tgt = v3(0.12, 0.72, 0);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: v3(0.1, 0.75, 0), post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.2 } },
    labels: [{ at: loopCentre(w), text: "BACK TOWARD ITS TRAINED SHAPE", color: "#5ff2ff", k: seg(f, 600, 608), dx: 0, dy: 230 }],
    pills: [TOP(l, "ALL BY ITSELF, ONCE WARMED", "#ffa040", 91, 9999, 28)] };
};

// ---------------------------------------------------------------- 6. THE SECRET IS INSIDE (through the metal surface into a schematic)
const C6 = STUDIO0.clone().add(v3(0, 1.15, 0));
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "lattice"]); STUDIO_L(w, f, C6);
  w.studio.ped.position.set(0, -5, 0);
  const s = w.lattice.surf; s.visible = true; s.position.copy(C6).add(v3(0, 0, 3.5)); w.lattice.surfMat.opacity = 1 - seg(f, 650, 666);
  const k = E.outBack(seg(f, 660, 690)), out = { a: [] as Atom[], b: [] as Bond[] };
  slab(out, C6.clone().add(v3(-0.5, 0, 0)), 6, 8, LA, MART, COOLC, k); slab(out, C6.clone().add(v3(0.5, 0, 0)), 6, 8, LA, AUS, WARMC, Math.max(0, E.outBack(seg(f, 668, 698))));
  w.lattice.set(out.a, out.b);
  const t = E.inOutCubic(seg(f, 630, 676)), eye = C6.clone().add(v3(0.0, 0.0, 5.65 - 2.45 * t - 0.15 * seg(f, 676, 780))), tgt = C6.clone().add(v3(0, -0.12 * t, 0));
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: C6, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.05 } },
    labels: [{ at: C6.clone().add(v3(-0.5, 0.5, 0)), text: "COOL", color: "#6ea8ff", k: seg(f, 738, 746), dx: 0, dy: -70 }, { at: C6.clone().add(v3(0.5, 0.5, 0)), text: "WARM", color: "#ffa040", k: seg(f, 746, 754), dx: 0, dy: -70 }],
    pills: [TOP(l, "DIFFERENT CRYSTAL STRUCTURES", "#9fc4ff", 66, 9999, 28)] };
};

// ---------------------------------------------------------------- 7. COOL VS WARM (martensite can deform; heating restores austenite)
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "lattice"]); STUDIO_L(w, f, C6);
  w.studio.ped.position.set(0, -5, 0);
  const k1 = E.inOutSine(seg(f, 817, 842)), k2 = E.inOutSine(seg(f, 852, 897)), out = { a: [] as Atom[], b: [] as Bond[] };
  slab(out, C6.clone().add(v3(-0.05 - 0.1 * k1 * (1 - k2), 0, 0)), 8, 8, LA, mixS(mixS(MART, DETW, k1), AUS, k2), COOLC.clone().lerp(WARMC, k2), 1);
  w.lattice.set(out.a, out.b);
  const yaw = -0.18 + 0.36 * tween(l, 0, 135, E.inOutSine), eye = C6.clone().add(v3(Math.sin(yaw) * 2.75, 0.05, Math.cos(yaw) * 2.75)), tgt = C6.clone().add(v3(0, -0.25, 0));
  const cam = look(P3(eye), P3(tgt), 46);
  const extra = (ctx: Ctx, env: Env) => { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
    const a = seg(f, 812, 820) * (1 - seg(f, 842, 848)); if (a > 0) { const y = env.H * 0.335, x0 = env.W * 0.3, x1 = env.W * 0.3 + env.W * 0.4 * (0.3 + 0.7 * k1);
      ctx.globalAlpha = a; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 12; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(x1 + 30, y); ctx.lineTo(x1 - 4, y - 24); ctx.lineTo(x1 - 4, y + 24); ctx.closePath(); ctx.fill(); probeRect(ctx, env, x0, y - 24, x1 + 30 - x0, 48, "push arrow", "box"); }
    ctx.restore();
    ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); thermo(ctx, env.W * 0.86, env.H * 0.44, 1, k2, seg(f, 847, 855)); ctx.restore(); };
  return { cam, focus: C6, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.05 } }, extra,
    labels: [{ at: C6.clone().add(v3(0.2, -0.5, 0)), text: "CAN DEFORM", color: "#6ea8ff", k: seg(f, 817, 825) * (1 - seg(f, 848, 854)), dx: 0, dy: 50 },
      { at: C6.clone().add(v3(0.2, -0.5, 0)), text: "ITS TRAINED SHAPE", color: "#ffa040", k: seg(f, 889, 897), dx: 0, dy: 50 }],
    pills: [TOP(l, "COOL: MARTENSITE", "#6ea8ff", 9, 66, 30), TOP(l, "WARM: AUSTENITE", "#ffa040", 76, 9999, 30)] };
};

// ---------------------------------------------------------------- 8. REAL TECHNOLOGY (a conceptual actuator; one motion)
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "platform", "actuator", "mike"]); LAB_L(w, f, v3(0.1, 0.4, 0));
  const AT0 = v3(-0.15, PY, 0); w.actuator.root.position.copy(AT0); w.actuator.root.visible = true;
  const k = E.inOutSine(seg(f, 1000, 1032)); w.actuator.set({ k, warm: seg(f, 990, 1000) }); w.actuator.root.updateMatrixWorld(true);
  const L = (p: THREE.Vector3) => w.actuator.root.localToWorld(p.clone());
  const tipW = L(w.actuator.tip(k)), wireMid = L(ACT.POST.clone().lerp(w.actuator.attach(k), 0.45)), springMid = L(w.actuator.attach(k).clone().lerp(ACT.SPOST, 0.5));
  const mk = v3(1.05, PY, -1.05); standMike(w, f, mk, yawTo(mk, v3(0.2, 0.4, 1.5)), { look: tipW, joy: f > 1036, scale: 0.65 });
  const t = tween(l, 0, 135, E.inOutSine), eye = v3(0.15 + 0.1 * t, 0.7, 2.95 - 0.2 * t), tgt = v3(0.12 + 0.12 * (tipW.x - 0.12), 0.3, 0);
  const cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: v3(0.1, 0.4, 0), post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.08 } },
    labels: [{ at: wireMid, text: "NITINOL WIRE", color: "#c9ccd0", k: seg(f, 939, 947), dx: -60, dy: 190 }, { at: springMid, text: "RETURN SPRING", color: "#43f0d0", k: seg(f, 969, 977), dx: 110, dy: -190 },
      { at: tipW, text: "LEVER", color: "#ffc61a", k: seg(f, 986, 994), dx: -230, dy: 50 }],
    pills: [TOP(l, "WARMED, THE WIRE SHORTENS", "#ffa040", 82, 9999, 28)] };
};

// ---------------------------------------------------------------- 9. A REAL MATERIAL (three specimens; what it depends on)
const s9: ShotFn = (w, f, l, pc) => {
  showOnly(w, ["sky", "lab", "platform", "stand0", "stand1", "stand2"]); LAB_L(w, f, v3(0.1, 0.5, 0), { size: 2.2 });
  placeStand(w, 0, v3(0.15, PY, 0), ARM_LAB); w.wire.set(0);
  placeStand(w, 1, v3(-0.95, PY, 0.05), 0.95); placeStand(w, 2, v3(1.1, PY, 0.05), 0.95);
  const sp = [w.stands[1], w.stands[0], w.stands[2]].map((s) => s.jaw.getWorldPosition(v3(0, 0, 0)));
  const t = tween(l, 0, 120, E.inOutSine), eye = v3(-0.05 + 0.25 * t, 1.05, 4.45), tgt = v3(0.0 + 0.15 * t, 0.58, 0);
  const cam = look(P3(eye), P3(tgt), 46);
  const extra = (ctx: Ctx, env: Env) => { pc.updateMatrixWorld(true); ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
    sp.forEach((p, i) => { const s = toScreen(p.clone().add(v3(0, -0.38, 0)), pc, env); thermo(ctx, s.x - 80, s.y, 0.7, [0.35, 0.8, 0.55][i], seg(f, 1117 + i * 3, 1125 + i * 3)); bendIcon(ctx, s.x + (i === 1 ? 190 : 80), s.y, 0.6, seg(f, 1146 + i * 3, 1154 + i * 3)); });
    ctx.restore(); };
  return { cam, focus: v3(0.1, 0.6, 0), post: { ...LAB_P, dof: { focus: camDist(cam), aperture: 0.06 } }, extra,
    labels: [{ at: sp[1], text: "TRAINED LOOP", color: "#5ff2ff", k: seg(l, 6, 14), dx: 0, dy: -110 }, { at: sp[0], text: "ANOTHER ALLOY", color: "#c9ccd0", k: seg(f, 1082, 1090), dx: 150, dy: -190 },
      { at: sp[2], text: "OTHER TRAINING", color: "#c9ccd0", k: seg(f, 1099, 1107), dx: -120, dy: -190 }],
    pills: [TOP(l, "IT DEPENDS ON THE DETAILS", "#ffc61a", 14, 9999, 28)] };
};

// ---------------------------------------------------------------- 10. SCIENCE OR MAGIC? (the recovered loop, Mike waves; a pullback)
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "lab", "platform", "stand0", "mike"]); LAB_L(w, f, v3(0.3, 0.6, 0), { rimC: "#ffc870", rim: 1.8, rimDir: v3(-0.4, 0.5, -1), size: 2.4 });
  placeStand(w, 0, v3(0, PY, 0), ARM_LAB); w.wire.set(0);
  const mk = v3(0.72, PY, 0.32), t = tween(l, 0, 150, E.inOutCubic), eye = lerpV(v3(0.2, 0.82, 1.35), v3(1.0, 1.35, 4.1), t);
  standMike(w, f, mk, yawTo(mk, eye), { look: f < 1238 ? loopCentre(w) : eye, wave: seg(f, 1241, 1249) * (1 - seg(f, 1300, 1316)), l, joy: f > 1214, scale: 0.75 });
  const tgt = lerpV(v3(0.1, 0.62, 0), v3(0.4, 0.62, 0), t), cam = look(P3(eye), P3(tgt), 46), fade = seg(f, 1296, 1320);
  return { cam, focus: tgt, post: { ...LAB_P, grade: { ...GRADE, exposure: 0.96 * (1 - 0.22 * fade), vignette: 0.3 + 0.25 * fade, temp: 0.08 }, dof: { focus: camDist(cam), aperture: 0.2 * (1 - t) + 0.05 } },
    labels: [{ at: loopCentre(w), text: "ITS TRAINED SHAPE", color: "#5ff2ff", k: seg(f, 1204, 1212) * (1 - seg(f, 1240, 1246)), dx: -150, dy: 180 }],
    pills: [TOP(l, "SCIENCE THAT FEELS LIKE MAGIC", "#ffc61a", 30, 9999, 28)] };
};

// ---------------------------------------------------------------- the shot wrapper
type View = { cam: CamState; focus: THREE.Vector3; post: PostOpts };
type Out = View & { labels?: Label[]; pills?: Pill[]; extra?: (ctx: Ctx, env: Env) => void };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "nitiWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "nitiCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.01, 300));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  w.stands.forEach((s) => { s.root.position.set(0, -200, 0); s.root.rotation.set(0, 0, 0); s.set(1); });
  w.wire.set(0, { ghost: 0 }); w.gripper.root.position.set(0, -200, 0); w.gripper.set(1);
  w.beaker.root.position.set(0, -200, 0); w.beaker.set({}); w.actuator.root.position.set(0, -200, 0); w.actuator.set({});
  w.lattice.set([], []); w.lattice.surf.visible = false; w.lattice.surfMat.opacity = 1; w.studio.ped.position.set(0, 0, 0);
  w.lab.set(f, SUN_LAB, 0);
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.near = 0.01; cam.far = 300;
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
void sstep; void TAU; void hash; void BEAKER; void WIRE; void LAB0; void AT; void sky;

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = nitiScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 10, kind: "chime", variant: "sparkle", label: "surprise" },
  { frame: 184, kind: "chime", variant: "glint", label: "Nitinol" },
  { frame: 223, kind: "pop", variant: "tiny", label: "nickel" },
  { frame: 240, kind: "pop", variant: "tiny", label: "titanium" },
  { frame: 296, kind: "click", label: "gripper" },
  { frame: 352, kind: "press", variant: "soft", label: "release" },
  { frame: 405, kind: "riser", label: "warming" },
  { frame: 600, kind: "chime", variant: "bell", label: "it remembers" },
  { frame: 652, kind: "whoosh", variant: "soft", label: "into the metal" },
  { frame: 817, kind: "swish", label: "deform" },
  { frame: 856, kind: "chime", variant: "glint", label: "austenite" },
  { frame: 1004, kind: "click", label: "lever" },
  { frame: 1082, kind: "pop", variant: "tiny", label: "alloy" },
  { frame: 1204, kind: "chime", variant: "sparkle", label: "remembers" },
  { frame: 1290, kind: "pop", label: "end" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const niti: Film = {
  meta: { title: "A Metal That Can Remember Its Shape!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "question meet bend heat remember inside coolwarm tech real finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
