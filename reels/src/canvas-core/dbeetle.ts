// THIS TINY BEETLE USES THE MILKY WAY AS A COMPASS! A ~42 s vertical (9:16) 3D cartoon explainer, narrated. Established
// 2013 research (Dacke et al., Current Biology), not a new discovery: some African ball-rolling dung beetles can use the
// Milky Way's band of light to keep a straight course at night. It is about ORIENTATION (holding a direction), not
// finding a known destination, and not every dung beetle.
//
// Story in three sentences:
//   Setup:          Mike gazes up at the Milky Way while a tiny dung beetle rolls its ball past him.
//   Transformation: beetles roll balls away from rivals in straight lines, even on moonless nights; under clouds their
//                   paths wander; in a planetarium, the Milky Way alone worked about as well as the full starry sky.
//   Payoff:         the glowing band keeps a direction without picking out single stars: a tiny insect guided by the
//                   Milky Way. Nature is amazing.
// The token: the same small black beetle and its brown ball, and the straight golden route line behind it.
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field, bloom, crepuscular rays from the
// Milky Way's core, ACES and a colour grade. The world (dbeetleWorld.ts): noise displacement (the ground, the ball, the
// rocks, the dung pile, the Milky Way's noise); procedural modelling (the beetle, the acacias, the planetarium, the
// domes, the grass blades); instanced foliage (swaying grass tufts, acacia canopies) and pebbles; PBR (the glossy
// beetle, Mike, the ball, the glass); PCF soft shadow maps; a water shader (the waterhole reflecting the band);
// volumetric light (core rays, the projector's light beams); HDR emissives (Mike's eyes and bulb, route lines, dome
// rings, aisle lights, projector studs); particle systems (stars, dust puffs behind the ball).
//
// Honesty: the planetarium, the domes and every route line are artistic reconstructions (schematic, not data); in the
// experiments Mike's bulb is dimmed and he stands apart from the arena; the "beetle view" is an impression.
//
// Clock: the narration (Kokoro, voice af_heart; films/dbeetle/narration.json, baked in dbeetleVoice.ts) is measured
// first; every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.

import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./dbeetleVoice";
import { dbeetleScore } from "./dbeetleScore";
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
import { buildWorld, showOnly, gH, route, rollPose, dancePose, walkPose, BALL_R, GAL_N, GAL_C, POND, ROCK, PILE, DOME, PLAN, SAV0, STUDIO0, PLAN0, DOMEA, DOMEB, HERO_S, DOME_S, PLAN_S, type World, type Route, type Beetle } from "./dbeetleWorld";
import { sstep } from "./sandboxWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 84 * BEAT;                                                             // the voice (1247) on the 21-bar score: 1260 (42.0 s)
const CUTS = [0, 7, 16, 22, 30, 38, 46, 54, 64, 69].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["A BEETLE WITH A COSMIC COMPASS", "A NIGHTTIME JOURNEY", "WHY GO STRAIGHT?", "NO MOON NEEDED", "THE CLOUD TEST", "INSIDE A PLANETARIUM", "JUST THE MILKY WAY", "A NATURAL COMPASS", "TINY EYES, HUGE SKY", "NATURE IS INCREDIBLE"];
const TITLE_ACCENT = ["#ffc61a", "#ffb040", "#ffd27a", "#9fd8ff", "#c8d0e0", "#ffc61a", "#e8dcff", "#ffd23f", "#9fd8ff", "#ffc61a"];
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
const NOTE = ["ARTISTIC ANIMATION · SOME DUNG BEETLES, NOT ALL", "STYLISED BEETLES · NATURAL SIX LEGS", "ILLUSTRATIVE ROUTE · NOT TRACKING DATA", "ARTISTIC NIGHT SKY · NO MOON",
  "SCHEMATIC PATHS · NOT EXPERIMENT DATA", "ARTISTIC RECONSTRUCTION · NOT LAB FOOTAGE", "SCHEMATIC PATHS · NOT EXPERIMENT DATA", "CONCEPTUAL ARROW · NO MAP, NO GPS", "ARTIST'S IMPRESSION · NOT EXACT BEETLE VISION", "ARTISTIC ANIMATION · BASED ON 2013 RESEARCH"];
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
const STAR_V = v3(0.25, 1, 0.35).normalize(), STUDIO_V = v3(0.45, 0.8, 0.55).normalize();
type LightO = { dir: THREE.Vector3; key?: number; keyC?: string; size?: number; rim?: number; rimC?: string; rimDir?: THREE.Vector3; fill?: number; fillC?: string; groundC?: string; env?: number;
  fog?: [string, number, number]; warm?: number; warmAt?: THREE.Vector3; cool?: number; coolAt?: THREE.Vector3 };
const light = (w: World, f: number, focus: THREE.Vector3, o: LightO) => {
  const t = f / FPS; w.sky.u.uT.value = t; w.stars.u.uT.value = t; w.water.uT.value = t; w.sav.sway.uT.value = t; w.plan.beamU.uT.value = t;
  for (const d of [w.domeA, w.domeB]) { d.sky.uT.value = t; d.stars.uT.value = t; } w.plan.sky.uT.value = t; w.plan.stars.uT.value = t;
  w.key.color.set(o.keyC ?? "#b8c4ff"); w.key.intensity = 2.3 * (o.key ?? 1); w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(o.dir, 30);
  const c = w.key.shadow.camera as THREE.OrthographicCamera, s = o.size ?? 2; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = 70; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * s / 4096) * 2;
  w.rim.color.set(o.rimC ?? "#ffc080"); w.rim.intensity = 1.6 * (o.rim ?? 1); w.rim.target.position.copy(focus); w.rim.position.copy(focus).add((o.rimDir ?? v3(-0.4, 0.25, 1)).clone().normalize().multiplyScalar(10));
  w.fill.color.set(o.fillC ?? "#5a6ac8"); w.fill.groundColor.set(o.groundC ?? "#8a5a30"); w.fill.intensity = 1.4 * (o.fill ?? 1);
  w.warm.intensity = o.warm ?? 0; w.warm.position.copy(o.warmAt ?? focus);
  w.cool.intensity = o.cool ?? 0; w.cool.position.copy(o.coolAt ?? focus);
  w.scene.environmentIntensity = o.env ?? 0.5;
  const fg = o.fog ?? ["#0e0e22", 30, 160]; w.fog.color.set(fg[0]); w.fog.near = fg[1]; w.fog.far = fg[2];
};
const GRADE = { exposure: 1.18, temp: -0.02, tint: 0.01, contrast: 1.08, pivot: 0.36, saturation: 1.0, vibrance: 0.16, split: 0.28, shadows: "#1a1a44", highlights: "#ffd8a0", lift: [0.006, 0.006, 0.014] as [number, number, number], vignette: 0.34 };
const NIGHT_P: PostOpts = { bloom: 0.7, threshold: 0.85, knee: 0.6, rays: 0.28, rayDecay: 0.965, haze: 0.008, hazeColor: "#3a3a70", hazePhase: 0.4, sunColor: "#ffd8a0", grade: { ...GRADE } };
const STUDIO_P: PostOpts = { bloom: 0.66, threshold: 0.9, knee: 0.6, rays: 0, rayDecay: 0.96, haze: 0, sunColor: "#ffe0a8", grade: { ...GRADE, exposure: 1.08, vignette: 0.38 } };
const PLAN_P: PostOpts = { bloom: 0.72, threshold: 0.85, knee: 0.6, rays: 0, rayDecay: 0.96, haze: 0, sunColor: "#ffe0a8", grade: { ...GRADE, exposure: 1.15, vignette: 0.4 } };
const NIGHT_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => light(w, f, focus, { dir: STAR_V, size: 1.5, key: 1, fill: 1, env: 0.5, rim: 1.1, rimDir: v3(-0.5, 0.22, 1),
  warm: 0.3, warmAt: focus.clone().add(v3(0.6, 0.35, 0.8)), cool: 0.9, coolAt: focus.clone().add(v3(-0.5, 0.35, -0.6)), ...o });
const STUDIO_L = (w: World, f: number, focus: THREE.Vector3, o: Partial<LightO> = {}) => light(w, f, focus, { dir: STUDIO_V, size: 3, key: 1.2, keyC: "#c8d0ff", fill: 0.8, fillC: "#4a4a9a", groundC: "#3a2a20", env: 0.6, rim: 1.4, rimC: "#ffb060", rimDir: v3(-0.6, 0.3, -1), fog: ["#0c0c20", 30, 80], ...o });
const yawTo = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(to.x - from.x, to.z - from.z);
type Out0 = { cam: CamState; focus: THREE.Vector3; post: PostOpts; sun?: THREE.Vector3; frontK?: number };

// the routes (each ground point on the savanna follows the ground)
const HR = BALL_R * HERO_S, SPEED = 0.0048;                                     // the ball's radius; world units per frame (the same pace in every shot)
const HERO_RT = route(v3(0.92, 0, 0.18), () => 2.07, HR, gH);                   // out of the pile, a straight line toward the east-north-east
const S1_RT = route(v3(-1.15, 0, 0.55), () => 1.62, HR, gH);                    // in front of Mike's rock (scene 1)
const RIV = [-0.55, 3.95, 5.2, 0.9, 3.0].map((h, i) => route(PILE.clone().add(v3(Math.sin(h) * 0.42, 0, Math.cos(h) * 0.42)), () => h, BALL_R * HERO_S * (0.85 + 0.08 * (i % 3)), gH));
const MIKE_AT = (w: World) => v3(ROCK.x, w.sav.rockTop, ROCK.z);
const bandDir = (elev: number, side = 0) => { const e2 = GAL_N.clone().cross(GAL_C).normalize(); const a = elev; return GAL_C.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)).addScaledVector(GAL_N, side).normalize(); };
const trail = (rt: Route, s: number, n = 12) => Array.from({ length: n }, (_, i) => { const age = i / n; return { p: rt(Math.max(0, s - SPEED * age * 30)).p, age: s > 0.01 ? age : 1 }; });
const stand = (w: World, f: number, at: THREE.Vector3, yaw: number, o: { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; l?: number; scale?: number; tilt?: number } = {}) => {
  const sc = o.scale ?? 1, ball = ballAt(f, P3(at), false, sc), arms: Record<string, LimbPose> = {};
  if (o.wave) arms.right = { target: wave(ball, o.l ?? f, sc), weight: o.wave };
  poseMike(w, f, { at: P3(at), yaw, look: o.look, joy: o.joy, surprise: o.surprise, arms, scale: sc, tilt: o.tilt }); return ball; };
const MS = 0.55;                                                                // Mike's scale on the savanna (he is a little robot; the beetle is tinier)
const roll = (w: World, b: Beetle, rt: Route, s: number, f: number) => rollPose(b, rt, s, f);

// ---------------------------------------------------------------- 1. A BEETLE WITH A COSMIC COMPASS (a ground-level push-in past a rolling beetle to Mike, then a tilt up to the band)
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "stars", "savanna", "hero", "mike", "puff"]); w.setBulb(1);
  const s = 0.2 + SPEED * l, r = roll(w, w.hero, S1_RT, s, f); w.puff.set(trail(S1_RT, s), 1);
  const mk = MIKE_AT(w), up = seg(l, 62, 100);
  stand(w, f, mk, yawTo(mk, v3(0.2, 0, 2.5)) + 0.5, { look: mk.clone().add(bandDir(0.9).multiplyScalar(10)), scale: MS, surprise: E.outBack(seg(f, 50, 60)) * (1 - seg(f, 90, 104)), tilt: 0.1 * up });
  NIGHT_L(w, f, r.ball, { size: 1.2 });
  const t = E.inOutSine(seg(l, 0, 60)), tu = E.inOutCubic(up);
  const eye = lerpV(v3(0.15, 0.1, 1.45), v3(-0.1, 0.16, 1.1), t).add(v3(0, 0.35 * tu, 0.25 * tu));
  const tgt = lerpV(lerpV(r.ball.clone().add(v3(0, 0.02, 0)), mk.clone().add(v3(0, 0.25, 0)), t), eye.clone().add(bandDir(0.62).multiplyScalar(8)), tu);
  const cam = look(P3(eye), P3(tgt), 44);
  return { cam, focus: r.ball, sun: GAL_C, post: { ...NIGHT_P, dof: { focus: lerp(eye.distanceTo(r.ball), eye.distanceTo(mk), t) * (1 + 4 * tu), aperture: 0.06 * (1 - tu) } },
    labels: [{ at: r.ball.clone().add(v3(0, HR, 0)), text: "DUNG BEETLE", color: "#ffc61a", k: seg(f, 22, 30) * (1 - seg(f, 58, 64)), dx: 110, dy: -150 },
      { at: eye.clone().add(bandDir(0.7).multiplyScalar(30)), text: "THE MILKY WAY", color: "#9fd8ff", k: seg(f, 66, 74), dx: -40, dy: 120 }],
    pills: [TOP(l, "SOME AFRICAN DUNG BEETLES", "#ffffff", 14, 9999, 26)] };
};

// ---------------------------------------------------------------- 2. A NIGHTTIME JOURNEY (low tracking at a dung pile; one beetle rolls a ball away with its hind legs, head down)
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "stars", "savanna", "hero", "crowd", "puff"]);
  const s = Math.max(0, SPEED * (l - 18)), r = roll(w, w.hero, HERO_RT, s, f); w.puff.set(trail(HERO_RT, s), 1);
  w.crowd.forEach((b, i) => { if (i < 3) { const a = 1.3 + i * 2.1 + f * 0.004 * (i % 2 ? -1 : 1), rr = 0.34 + 0.03 * i, at = PILE.clone().add(v3(Math.cos(a) * rr, 0, Math.sin(a) * rr)); at.y = gH(at.x, at.z);
    walkPose(b, at, Math.atan2(-Math.sin(a), Math.cos(a)) * (i % 2 ? -1 : 1) + (i % 2 ? Math.PI : 0), f * 0.045 + i * 0.3, f); }
    else roll(w, b, RIV[i - 2], 0.05 + SPEED * 0.8 * (l + 20 * i), f); });
  NIGHT_L(w, f, r.ball, { size: 0.9, warm: 0.4 });
  const t = E.inOutSine(seg(l, 0, 135));
  const eye = r.ball.clone().add(v3(-0.32 + 0.5 * t, 0.12 + 0.03 * t, 0.78 - 0.1 * t));
  const tgt = lerpV(PILE.clone().add(v3(0.2, 0.06, 0)), r.ball.clone().add(v3(-0.05, 0.02, 0)), E.inOutSine(seg(l, 10, 60)));
  const cam = look(P3(eye), P3(tgt), 40), hind = wp(w.hero.legs[5].knee);
  return { cam, focus: r.ball, sun: GAL_C, post: { ...NIGHT_P, dof: { focus: eye.distanceTo(r.ball), aperture: 0.08 } },
    labels: [{ at: PILE.clone().add(v3(0, 0.1, 0)), text: "DUNG PILE", color: "#ffb040", k: seg(f, 128, 136) * (1 - seg(f, 168, 174)), dx: -60, dy: -170 },
      { at: hind, text: "HIND LEGS PUSH", color: "#ffc61a", k: seg(f, 152, 160), dx: 80, dy: -210 },
      { at: wp(w.crowd[3].root), text: "RIVALS", color: "#ff8a3a", k: seg(f, 208, 216), dx: -90, dy: -120 }],
    pills: [TOP(l, "IT ROLLS BACKWARDS, HEAD DOWN", "#ffffff", 70, 9999, 26)] };
};

// ---------------------------------------------------------------- 3. WHY GO STRAIGHT? (overhead tracking: beetles leave a crowded pile along straight routes; a route line)
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "stars", "savanna", "hero", "crowd", "puff"]);
  const s = 0.55 + SPEED * 1.6 * l, r = roll(w, w.hero, HERO_RT, s, f); w.puff.set(trail(HERO_RT, s), 0.8);
  w.crowd.forEach((b, i) => roll(w, b, RIV[i], 0.15 + SPEED * 1.5 * (l + 14 * i), f));
  NIGHT_L(w, f, lerpV(PILE, r.ball, 0.5), { size: 2.2, warm: 0.6 });
  const t = E.inOutSine(seg(l, 0, 90)), c = lerpV(PILE.clone().add(v3(0.35, 0, -0.1)), r.ball, 0.3 + 0.2 * t);
  const eye = c.clone().add(v3(0.25, 2.5 + 0.5 * t, 1.05)), cam = look(P3(eye), P3(c), 42);
  const s0 = 0.0;
  return { cam, focus: c, post: { ...NIGHT_P, rays: 0, dof: { focus: camDist(cam), aperture: 0.02 } },
    labels: [{ at: PILE.clone().add(v3(0, 0.05, 0)), text: "CROWDED DUNG PILE", color: "#ffb040", k: seg(f, 250, 258), dx: 90, dy: -200 },
      { at: r.ball.clone(), text: "STRAIGHT ROUTE OUT", color: "#ffc61a", k: seg(f, 287, 295), dx: 40, dy: 180 }],
    pills: [TOP(l, "STRAIGHT = THE QUICKEST ESCAPE", "#ffffff", 40, 9999, 26)],
    extra: (ctx, env) => routeLine(ctx, env, HERO_RT, s0, s, 1.0, seg(l, 6, 16)) };
};
/** a golden route line on the ground (projected), solid where the ball has been, dashed a little way ahead */
const routeLine = (ctx: Ctx, env: Env, rt: Route, s0: number, s1: number, ahead: number, k: number, color = "#ffd23f") => {
  if (k <= 0 || !CAM0) return; const cam = CAM0;
  const pt = (s: number) => { const p = rt(s).p.clone().add(v3(0, 0.004, 0)).project(cam); return [(p.x + 1) / 2 * env.W, (1 - p.y) / 2 * env.H] as [number, number]; };
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = k; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.shadowColor = color; ctx.shadowBlur = 18; ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.beginPath();
  const n = 24; for (let i = 0; i <= n; i++) { const [x, y] = pt(s0 + (s1 - s0) * (i / n)); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke();
  ctx.setLineDash([18, 16]); ctx.globalAlpha = k * 0.6; ctx.lineWidth = 6; ctx.beginPath(); { const [x, y] = pt(s1); ctx.moveTo(x, y); const [x2, y2] = pt(s1 + ahead); ctx.lineTo(x2, y2); ctx.stroke();
    const a = Math.atan2(y2 - y, x2 - x); ctx.setLineDash([]); ctx.globalAlpha = k * 0.8; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x2 + Math.cos(a) * 22, y2 + Math.sin(a) * 22); ctx.lineTo(x2 + Math.cos(a + 2.5) * 20, y2 + Math.sin(a + 2.5) * 20); ctx.lineTo(x2 + Math.cos(a - 2.5) * 20, y2 + Math.sin(a - 2.5) * 20); ctx.closePath(); ctx.fill(); }
  ctx.restore();
};

// ---------------------------------------------------------------- 4. NO MOON NEEDED (a wide moonless savanna under the band, into a macro of the same beetle rolling straight)
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "stars", "savanna", "hero", "puff"]);
  const s = 1.05 + SPEED * l, r = roll(w, w.hero, HERO_RT, s, f); w.puff.set(trail(HERO_RT, s), 1);
  NIGHT_L(w, f, r.ball, { size: 1.2 });
  const t = E.inOutCubic(seg(l, 20, 100)), d = r.d;
  const wideEye = v3(1.2, 1.5, 5.2), wideTgt = v3(1.0, 4.5, -10);
  const macEye = r.ball.clone().addScaledVector(d, 0.5).add(v3(0.32, 0.08, 0.25)), macTgt = r.ball.clone().addScaledVector(d, -0.05).add(v3(0, 0.01, 0));
  const eye = lerpV(wideEye, macEye, t), tgt = lerpV(wideTgt, macTgt, E.inOutSine(seg(l, 20, 95)));
  const cam = look(P3(eye), P3(tgt), 44 - 6 * t);
  return { cam, focus: r.ball, sun: GAL_C, frontK: 0.9 + 1.2 * t, post: { ...NIGHT_P, dof: { focus: lerp(12, eye.distanceTo(r.ball), t), aperture: 0.06 * t } },
    labels: [{ at: v3(1.0, 0, 0).add(bandDir(0.35).multiplyScalar(40)), text: "NO MOON, CLEAR SKY", color: "#9fd8ff", k: seg(f, 348, 356) * (1 - seg(f, 380, 386)), dx: 0, dy: 160 },
      { at: r.ball.clone().addScaledVector(d, -0.25), text: "A STRAIGHT PATH", color: "#ffc61a", k: seg(f, 414, 422), dx: 170, dy: -190 }],
    pills: [TOP(l, "STARS AND THE MILKY WAY", "#ffffff", 16, 9999, 26)],
    extra: (ctx, env) => routeLine(ctx, env, HERO_RT, Math.max(0, s - 0.9), s, 0.35, seg(l, 100, 110) * 0.9) };
};

// ---------------------------------------------------------------- 5. THE CLOUD TEST (two matched domes: a clear starry sky and an overcast sky; same start, same scale)
const DA_C = () => DOMEA.clone().add(v3(0, DOME.h + 0.003, 0)), DB_C = () => DOMEB.clone().add(v3(0, DOME.h + 0.003, 0));
const DR = BALL_R * DOME_S, DSPEED = 0.0085;
const RT_CLEAR = route(DA_C(), () => 0.55, DR, () => DOMEA.y + DOME.h + 0.003);
const RT_CLOUD = route(DB_C(), (s) => 0.55 + 1.5 * Math.sin(s * 8.5) + 0.8 * Math.sin(s * 21 + 1.3), DR, () => DOMEB.y + DOME.h + 0.003);
const RT_FULL = route(DA_C(), () => 0.62, DR, () => DOMEA.y + DOME.h + 0.003);
const RT_MW = route(DB_C(), (s) => 0.5 + 0.08 * Math.sin(s * 10), DR, () => DOMEB.y + DOME.h + 0.003);
const trailPts = (rt: Route, at: THREE.Vector3, L: number) => () => Array.from({ length: 61 }, (_, i) => rt((i / 60) * L).p.clone().sub(at));
const L5 = 0.78;
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "domes"]); w.domeA.hideTrails(); w.domeB.hideTrails();
  w.domeA.sky.uMode.value = 0; w.domeA.sky.uCloud.value = 0; w.domeA.stars.uK.value = 1; w.domeA.stars.uCloud.value = 0;
  const cl = E.inOutSine(seg(l, 8, 26)); w.domeB.sky.uMode.value = 0; w.domeB.sky.uCloud.value = cl; w.domeB.stars.uK.value = 1; w.domeB.stars.uCloud.value = cl;
  const s = Math.min(L5, Math.max(0, DSPEED * (l - 22)));
  rollPose(w.dA, RT_CLEAR, s, f); rollPose(w.dB, RT_CLOUD, s, f);
  w.domeA.setTrail("clear", trailPts(RT_CLEAR, DOMEA, L5), s / L5, "#ffd23f"); w.domeB.setTrail("cloud", trailPts(RT_CLOUD, DOMEB, L5), s / L5, "#ffb040");
  const c = STUDIO0.clone().add(v3(0, 0.75, 0)); STUDIO_L(w, f, c, { size: 2.6 });
  const t = E.inOutSine(seg(l, 0, 120)), eye = STUDIO0.clone().add(v3(0.05, 3.6 - 0.2 * t, 6.4 - 0.4 * t)), cam = look(P3(eye), P3(c.clone().add(v3(0, -0.5, 0))), 50);
  return { cam, focus: c, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.015 } },
    labels: [{ at: DOMEA.clone().add(v3(0, DOME.h + DOME.R, 0)), text: "CLEAR SKY", color: "#9fd8ff", k: seg(f, 457, 465), dx: 0, dy: -110 },
      { at: DOMEB.clone().add(v3(0, DOME.h + DOME.R, 0)), text: "OVERCAST", color: "#c8d0e0", k: seg(f, 466, 474), dx: 0, dy: -110 },
      { at: RT_CLEAR(L5 * 0.8).p, text: "STRAIGHT", color: "#ffd23f", k: seg(f, 512, 520), dx: -40, dy: -150 },
      { at: RT_CLOUD(L5 * 0.7).p, text: "LESS DIRECT", color: "#ffb040", k: seg(f, 533, 541), dx: 40, dy: -150 }],
    pills: [TOP(l, "SAME START · SAME SCALE", "#ffffff", 40, 9999, 26)] };
};

// ---------------------------------------------------------------- 6. INSIDE A PLANETARIUM (a dome of projected stars tilts down to a small arena; Mike watches from outside it, his bulb off)
const PB_RT = route(PLAN0.clone().add(v3(0, PLAN.arenaH + 0.003, 0)), () => 2.35, BALL_R * PLAN_S, () => PLAN0.y + PLAN.arenaH + 0.003);
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["plan", "mike"]); w.setBulb(0);
  w.plan.sky.uMode.value = 1; w.plan.sky.uCloud.value = 0; w.plan.stars.uK.value = 1; w.plan.beamU.uK.value = 1;
  const s = Math.max(0, 0.006 * (l - 40)); rollPose(w.pb, PB_RT, Math.min(0.85, s), f);
  const mk = PLAN0.clone().add(v3(-1.55, 0, -1.6)); stand(w, f, mk, yawTo(mk, PLAN0), { look: PLAN0.clone().add(v3(0, PLAN.arenaH, 0)), scale: 0.75 });
  const c = PLAN0.clone().add(v3(0, PLAN.arenaH, 0)); light(w, f, c, { dir: v3(0.2, 1, 0.3).normalize(), size: 2.4, key: 0.55, keyC: "#c0c8ff", fill: 0.7, fillC: "#4a4a9a", groundC: "#2a2030", rim: 0.6, rimC: "#ffb060", env: 0.35,
    cool: 3.0, coolAt: c.clone().add(v3(0.3, 1.6, 0.5)), warm: 0.6, warmAt: mk.clone().add(v3(0.4, 0.8, 0.6)), fog: ["#0a0a1a", 30, 80] });
  const t = E.inOutCubic(seg(l, 0, 80)), eye = PLAN0.clone().add(v3(0.5, 1.1 + 0.6 * t, 4.8 - 2.2 * t));
  const tgt = lerpV(PLAN0.clone().add(v3(-0.5, 7.5, -6)), c.clone().add(v3(-0.3, 0.2, 0)), t), cam = look(P3(eye), P3(tgt), 54 - 4 * t);
  return { cam, focus: c, post: { ...PLAN_P, dof: { focus: lerp(9, eye.distanceTo(c), t), aperture: 0.02 * t } },
    labels: [{ at: PLAN0.clone().add(v3(-1.0, 7.5, -6)), text: "ARTIFICIAL NIGHT SKY", color: "#9fd8ff", k: seg(f, 600, 608) * (1 - seg(f, 628, 634)), dx: 0, dy: 160 },
      { at: c.clone().add(v3(0.15, 0.04, 0.1)), text: "PLANETARIUM TEST", color: "#ffc61a", k: seg(f, 660, 668), dx: 0, dy: -240 }],
    pills: [TOP(l, "2013 · A PLANETARIUM IN JOHANNESBURG", "#ffffff", 14, 9999, 24)] };
};

// ---------------------------------------------------------------- 7. JUST THE MILKY WAY (matched domes: a full projected star field vs only the band; both paths comparably direct)
const L7 = 0.8;
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "domes"]); w.domeA.hideTrails(); w.domeB.hideTrails();
  w.domeA.sky.uMode.value = 1; w.domeA.sky.uCloud.value = 0; w.domeA.stars.uK.value = 1; w.domeA.stars.uCloud.value = 0;
  w.domeB.sky.uMode.value = 2; w.domeB.sky.uCloud.value = 0; w.domeB.stars.uK.value = 0; w.domeB.stars.uCloud.value = 0;
  const sa = Math.min(L7, Math.max(0, DSPEED * (l - 6))), sb = Math.min(L7, Math.max(0, DSPEED * (l - 30)));
  rollPose(w.dA, RT_FULL, sa, f); rollPose(w.dB, RT_MW, sb, f);
  w.domeA.setTrail("full", trailPts(RT_FULL, DOMEA, L7), sa / L7, "#ffd23f"); w.domeB.setTrail("mw", trailPts(RT_MW, DOMEB, L7), sb / L7, "#ffd23f");
  const c = STUDIO0.clone().add(v3(0, 0.75, 0)); STUDIO_L(w, f, c, { size: 2.6 });
  const pan = E.inOutCubic(seg(l, 26, 50)), back = E.inOutCubic(seg(l, 66, 100));
  const foc = lerpV(lerpV(DOMEA, DOMEB, pan).add(v3(0, DOME.h + 0.3, 0)), c, back);
  const eye = lerpV(foc.clone().add(v3(0, 1.5, 2.4)), STUDIO0.clone().add(v3(0.05, 4.1, 7.0)), back), cam = look(P3(eye), P3(foc), 46 + 4 * back);
  return { cam, focus: foc, post: { ...STUDIO_P, dof: { focus: camDist(cam), aperture: 0.015 } },
    labels: [{ at: DOMEA.clone().add(v3(0, DOME.h + DOME.R, 0)), text: "FULL STAR FIELD", color: "#ffffff", k: seg(f, 703, 711), dx: 0, dy: -50 },
      { at: DOMEB.clone().add(v3(0, DOME.h + DOME.R, 0)), text: "MILKY WAY ONLY", color: "#e8dcff", k: seg(f, 716, 724), dx: 0, dy: -50 },
      { at: RT_MW(L7 * 0.75).p, text: "ABOUT AS DIRECT", color: "#ffd23f", k: seg(f, 758, 766), dx: -60, dy: -160 }],
    pills: [TOP(l, "PROJECTED SKIES · A REAL 2013 TEST", "#ffffff", 80, 9999, 24)] };
};

// ---------------------------------------------------------------- 8. A NATURAL COMPASS (a slow low orbit: the band overhead, a glowing arrow along the beetle's chosen heading)
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "stars", "savanna", "hero", "puff"]);
  const s = 1.75 + SPEED * l, r = roll(w, w.hero, HERO_RT, s, f); w.puff.set(trail(HERO_RT, s), 1);
  const ar = w.sav.arrow, ak = seg(l, 44, 60); ar.visible = ak > 0.01; ar.position.copy(r.p).addScaledVector(r.d, 0.12).add(v3(0, 0.006, 0)); ar.rotation.set(0, Math.atan2(r.d.x, r.d.z), 0); ar.scale.set(1, 1, 0.3 + 0.7 * E.outCubic(ak));
  (ar.material as THREE.MeshBasicMaterial).opacity = 0.9 * ak;
  NIGHT_L(w, f, r.ball, { size: 1.2 });
  const a = -1.9 + 0.55 * E.inOutSine(seg(l, 0, 150)), R = 0.9 - 0.15 * E.inOutSine(seg(l, 0, 150));
  const eye = r.ball.clone().add(v3(Math.sin(a) * R, 0.12 + 0.06 * Math.sin(l / 40), Math.cos(a) * R)), up = E.inOutSine(seg(l, 8, 40)) * (1 - E.inOutSine(seg(l, 46, 80)));
  const tgt = lerpV(r.ball.clone().addScaledVector(r.d, 0.15), eye.clone().add(bandDir(0.7).multiplyScalar(3)), up), cam = look(P3(eye), P3(tgt), 46);
  return { cam, focus: r.ball, sun: GAL_C, post: { ...NIGHT_P, dof: { focus: eye.distanceTo(r.ball), aperture: 0.05 * (1 - up) } },
    labels: [{ at: eye.clone().add(bandDir(0.8, 0).multiplyScalar(30)), text: "A BROAD BAND OF LIGHT", color: "#9fd8ff", k: seg(f, 830, 838) * (1 - seg(f, 860, 866)), dx: 0, dy: 160 },
      { at: ar.position.clone().addScaledVector(r.d, 0.5), text: "KEEPS A DIRECTION", color: "#ffd23f", k: seg(f, 866, 874), dx: -40, dy: -200 }],
    pills: [TOP(l, "A DIRECTION, NOT A DESTINATION", "#ffffff", 92, 9999, 26)] };
};

// ---------------------------------------------------------------- 9. TINY EYES, HUGE SKY (a macro of the beetle's eyes on top of its ball, then an impression of a soft band overhead)
const s9: ShotFn = (w, f, l) => {
  const s = 1.75 + SPEED * 150, r0 = HERO_RT(s), R = HR, C = r0.p.clone().add(v3(0, R, 0));
  if (l < 42) {
    showOnly(w, ["sky", "stars", "savanna", "hero"]);
    const yaw = Math.atan2(-r0.d.x, -r0.d.z) + 0.9 + 0.6 * E.inOutSine(seg(l, 0, 42)); dancePose(w.hero, C, yaw, f, r0.q);
    NIGHT_L(w, f, C, { size: 0.8, warm: 0.5, warmAt: C.clone().add(v3(0.3, 0.25, 0.3)) });
    const eyeW = wp(w.hero.eyes[1]), fwd = v3(Math.sin(yaw), 0, Math.cos(yaw)), rt = v3(Math.cos(yaw), 0, -Math.sin(yaw));
    const eye = C.clone().addScaledVector(fwd, 0.42).addScaledVector(rt, 0.24).add(v3(0, -0.02 + 0.03 * E.inOutSine(seg(l, 0, 42)), 0)), cam = look(P3(eye), P3(C.clone().add(v3(0, 0.1, 0))), 40);
    return { cam, focus: C, sun: GAL_C, frontK: 1.8, post: { ...NIGHT_P, rays: 0.12, dof: { focus: eye.distanceTo(C), aperture: 0.05 } },
      labels: [{ at: eyeW, text: "COMPOUND EYES", color: "#9fd8ff", k: seg(f, 969, 977), dx: -60, dy: -200 }],
      pills: [TOP(l, "ON TOP OF ITS BALL, IT SCANS THE SKY", "#ffffff", 4, 9999, 24)] };
  }
  showOnly(w, ["sky", "stars", "savanna"]);
  const k = E.inOutSine(seg(l, 42, 54)); w.sky.u.uBlur.value = k; w.stars.u.uBlur.value = k;
  NIGHT_L(w, f, C);
  const eye = C.clone().add(v3(0, 0.1, 0)), tgt = eye.clone().add(bandDir(0.5, 0.02).multiplyScalar(10)), cam = look(P3(eye), P3(tgt), 64);
  return { cam, focus: tgt, post: { ...NIGHT_P, rays: 0, bloom: 0.8, dof: { focus: 10, aperture: 0 } },
    labels: [], pills: [TOP(l, "NO NEED TO SPOT SINGLE STARS", "#ffffff", 46, 9999, 26), { x: 0.5, y: 0.52, text: "A SOFT BAND OF LIGHT", color: "#9fd8ff", k: seg(l, 52, 60), px: 34 }] };
};

// ---------------------------------------------------------------- 10. NATURE IS INCREDIBLE (a wide pullback: the beetle rolls away under the band; Mike smiles from his own rock)
const s10: ShotFn = (w, f, l, _c, len) => {
  showOnly(w, ["sky", "stars", "savanna", "hero", "mike", "puff"]); w.setBulb(1);
  const s = 2.6 + SPEED * 1.2 * l, r = roll(w, w.hero, HERO_RT, s, f); w.puff.set(trail(HERO_RT, s), 1);
  const mk = MIKE_AT(w), joy = f > 1131 && f < 1200;
  stand(w, f, mk, yawTo(mk, v3(0.8, 0, 4)) + 0.35, { look: f < 1125 ? mk.clone().add(bandDir(0.9).multiplyScalar(10)) : r.ball, joy, scale: MS, wave: E.inOutSine(seg(f, 1170, 1180)) * (1 - seg(f, 1215, 1228)), l });
  NIGHT_L(w, f, lerpV(r.ball, mk, 0.5), { size: 3.5, warm: 0.6 });
  const t = E.inOutCubic(seg(l, 0, 170)), eye = lerpV(r.ball.clone().add(v3(-0.6, 0.12, 0.75)), v3(-1.1, 1.1, 4.4), t);
  const tgt = lerpV(r.ball.clone().add(v3(0, 0.03, 0)), v3(-0.6, 2.4, -8), E.inOutSine(seg(l, 20, 190))), cam = look(P3(eye), P3(tgt), 44 + 6 * t);
  const fade = seg(l, len - 20, len);
  return { cam, focus: r.ball, sun: GAL_C, post: { ...NIGHT_P, dof: { focus: lerp(eye.distanceTo(r.ball), 8, t), aperture: 0.05 * (1 - t) } },
    labels: [{ at: eye.clone().add(bandDir(0.75).multiplyScalar(30)), text: "GUIDED BY THE MILKY WAY", color: "#9fd8ff", k: seg(f, 1099, 1107) * (1 - seg(f, 1165, 1172)), dx: 0, dy: 150 }],
    pills: [TOP(l, "SOME DUNG BEETLES · DACKE ET AL. 2013", "#ffffff", 92, 9999, 24)],
    extra: (ctx, env) => { if (fade > 0) { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = `rgba(4,4,14,${fade})`; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); } } };
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
let CAM0: THREE.PerspectiveCamera | null = null;

// ---------------------------------------------------------------- the shot wrapper
type Out = Out0 & { labels?: Label[]; pills?: Pill[]; extra?: (ctx: Ctx, env: Env) => void };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "dbeetleWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "dbeetleCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.005, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []); w.setBulb(1); w.sav.arrow.visible = false; w.puff.set([], 0);
  w.sky.u.uBlur.value = 0; w.stars.u.uBlur.value = 0; w.sky.u.uCloud.value = 0; w.stars.u.uCloud.value = 0;
  for (const b of [w.hero, ...w.crowd, w.dA, w.dB, w.pb]) b.ball.visible = b.root.visible;
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  for (const b of [w.hero, ...w.crowd, w.dA, w.dB, w.pb]) if (!b.root.visible) b.ball.visible = false;
  cam.near = 0.005; cam.far = 400;
  w.front.intensity = out.frontK ?? 0.9; w.front.position.copy(v3(...out.cam.pos)).add(v3(0, 0.3 * camDist(out.cam), 0)); w.front.target.position.copy(out.focus);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  w.scene.updateMatrixWorld(true);
  drawPost(ctx, env, w.scene, cam, { ...out.post, sun: cam.position.clone().add((out.sun ?? GAL_C).clone().multiplyScalar(150)) });
  const labCam = cam.clone(); labCam.updateMatrixWorld(true); CAM0 = labCam;
  if (out.extra) out.extra(ctx, env);
  labels(ctx, env, labCam, (out.labels ?? []).filter((x) => x.text));
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, labCam, env);
};
void sstep; void hash; void AT; void sky; void wp; void TAU; void POND; void SAV0; void PLAN0; void GAL_N; void reach;

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = dbeetleScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 8, kind: "chime", variant: "sparkle", label: "wonder chime" },
  { frame: 152, kind: "tap", variant: "tock", label: "soft rolling" },
  { frame: 168, kind: "tap", variant: "tock", label: "soft rolling" },
  { frame: 253, kind: "tap", variant: "tickHi", label: "light rhythmic tick" },
  { frame: 287, kind: "tap", variant: "tickHi", label: "light rhythmic tick" },
  { frame: 334, kind: "swish", variant: "soft", label: "quiet night transition" },
  { frame: 512, kind: "tap", variant: "tock", label: "soft contrast accent" },
  { frame: 607, kind: "chime", variant: "glint", label: "discovery ping" },
  { frame: 709, kind: "chime", variant: "bell", label: "reveal tone" },
  { frame: 866, kind: "tap", variant: "tick", label: "gentle science pulse" },
  { frame: 1002, kind: "chime", variant: "sparkle", label: "soft wonder tone" },
  { frame: 1080, kind: "riser", variant: "soft", label: "lift into the finish" },
  { frame: 1106, kind: "impact", variant: "soft", label: "the Milky Way" },
  { frame: 1191, kind: "chime", variant: "sparkle", label: "uplifting finish" },
  { frame: 1240, kind: "pop", label: "end" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const dbeetle: Film = {
  meta: { title: "This Tiny Beetle Uses the Milky Way as a Compass!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 80,
    score: { tempo: BPM, form: "compass journey straight moonless clouds planetarium milkyway direction stars finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
