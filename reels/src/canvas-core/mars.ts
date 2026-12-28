// WHY SUNSETS ON MARS ARE BLUE! A ~44 s vertical (9:16) 3D cartoon explainer, narrated. Established science (NASA / JPL:
// Curiosity's Mastcam sunset sequence from Gale Crater, sol 956, 15 April 2015), not a new discovery.
//
// Story in three sentences:
//   Setup:          Mike watches the Sun set from a rocky Martian ridge and sees a soft blue glow around it, on the red planet.
//   Transformation: on Earth, air molecules scatter blue light all over the sky, and a long sunset path leaves warm
//                   colours; Mars has a thin, dusty atmosphere whose fine dust sends blue light forward, near the Sun.
//   Payoff:         so the blue glow gathers close to the setting Sun (Curiosity photographed one), under a Sun only about
//                   two thirds as wide: warm sunsets on Earth, a blue glow on Mars.
// The token: the small solar disc with its cool halo (shots 1, 7, 8, 10), and the blue ray that stays "forward".
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field, bloom, crepuscular rays from the visible
// sky plus sun-phase haze, ACES and a colour grade per shot. The world (marsWorld.ts): noise-displaced terrains, a
// procedural rover and diagrams, instanced rocks and foliage (Earth's grass and trees), PBR materials, PCF soft shadow
// maps, a lake water shader, HDR emissives (the suns, the rays, Mike) and particle systems (dust, stars).
//
// Honesty: every planetary view is an artist's impression (no NASA image is reproduced); the ray diagrams are simplified
// and not a quantitative scattering model; the blue is shown only near the Sun, never the whole sky; the solar discs are
// drawn a little large but in the right ratio (Mars ~2/3 of Earth's); apparent size and colours vary with conditions.
//
// Clock: the narration (Kokoro, voice af_heart; films/mars/narration.json, baked in marsVoice.ts) is measured first;
// every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./marsVoice";
import { marsScore } from "./marsScore";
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
import { buildWorld, showOnly, marsH, earthH, sunDir, SUN_R_EARTH, SUN_R_MARS, type World } from "./marsWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 89 * BEAT;                                                             // the voice (1334) on the 22-bar score + a beat: 1335 (44.5 s)
const CUTS = [0, 8, 17, 26, 35, 44, 53, 61, 71, 79].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["BLUE SUNSETS?!", "THE RED PLANET", "EARTH'S FAMILIAR SKY", "EARTH'S RED SUNSET", "MARS HAS A DUSTY SKY", "BLUE LIGHT STAYS NEAR THE SUN", "THE BLUE GLOW", "NASA CAPTURED IT", "A SUN THAT LOOKS SMALLER", "TWO WORLDS, TWO SUNSETS"];
const TITLE_ACCENT = ["#8cc8ff", "#ff9a5a", "#8cc8ff", "#ffa060", "#ffb070", "#8cc8ff", "#8cc8ff", "#ffd34a", "#ffd34a", "#8cc8ff"];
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
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(12,14,32,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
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
const NOTE = ["ARTIST'S IMPRESSION · NOT A NASA IMAGE", "ILLUSTRATION · NOT ACTUAL FOOTAGE", "SIMPLIFIED ILLUSTRATION", "SIMPLIFIED ILLUSTRATION",
  "ARTIST'S IMPRESSION · DUST ENLARGED", "SIMPLIFIED ILLUSTRATION · NOT TO SCALE", "ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION · NOT A NASA IMAGE", "APPARENT SIZE VARIES WITH ORBITAL DISTANCE", "ARTIST'S IMPRESSION · SIMPLIFIED"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#8cc8ff", k: seg(l, 4, 10), px: 22 });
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

// ---------------------------------------------------------------- places and planets (constant; set every frame so any frame renders alone)
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const yawTo = (a: THREE.Vector3, p: THREE.Vector3) => Math.atan2(p.x - a.x, p.z - a.z);
const onMars = (x: number, z: number) => v3(x, marsH(x, z), z);
const onEarth = (x: number, z: number) => v3(x, earthH(x, z), z);
const MK = onMars(-0.15, 0.3);                                                 // Mike's spot on the ridge
const D0 = v3(0, 40, 0);                                                       // the diagrams float high in the sky
const DS = v3(0, -60, 0);                                                      // the solar-disc studio (alone)
const RV = onMars(0.9, -12);                                                  // the rover on the crater floor
const lerpV = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
const lc = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);
type Sky3 = { mode: 0 | 1; el: number; az?: number; dusk: number; glow: number; size?: number; dust?: number; key?: number };
/** set the sky, the sun, the lights and the fog for one planet; returns the sun direction */
const planet = (w: World, f: number, o: Sky3, focus: THREE.Vector3) => {
  const sun = sunDir(o.el, o.az ?? 0.12), U = w.skyU, d = o.dusk;
  U.uSun.value.copy(sun); U.uMode.value = o.mode; U.uDusk.value = d; U.uGlow.value = o.glow; U.uSunR.value = o.mode ? SUN_R_MARS : SUN_R_EARTH; U.uSunI.value = o.mode ? 9 : 14; U.uExp.value = 1;
  const lowSun = sstepN(0.02, 0.3, o.el);
  w.key.color.copy(o.mode ? lc("#ffc49a", "#ffe6cc", lowSun) : lc("#ffa060", "#fff2dc", lowSun)); w.key.intensity = (o.key ?? 1) * (o.mode ? 2.4 + 1.0 * lowSun : 2.2 + 1.2 * lowSun);
  w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(sun, 40);
  const c = w.key.shadow.camera as THREE.OrthographicCamera, s = o.size ?? 4; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 0.5; c.far = 90; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * s / 4096) * 2;
  w.rim.color.set(o.mode ? "#8cc0ff" : "#ffd0a0"); w.rim.intensity = o.mode ? 0.6 + 0.8 * o.glow * d : 0.5; w.rim.target.position.copy(focus); w.rim.position.copy(focus).addScaledVector(sun, 30).add(v3(0, 2, 0));
  if (o.mode) { w.fill.color.copy(lc("#e8b890", "#b08a88", d)); w.fill.groundColor.copy(lc("#8a4a28", "#5a2a1a", d)); w.fill.intensity = 0.9 + 0.1 * d; }
  else { w.fill.color.copy(lc("#a8ccff", "#7a6aa0", d)); w.fill.groundColor.copy(lc("#3a5a22", "#2a2a1a", d)); w.fill.intensity = 0.8 - 0.3 * d; }
  w.front.target.position.copy(focus); w.front.position.copy(focus).add(v3(8, 6, 20)); w.front.color.set(o.mode ? "#ffc4a0" : "#ffe6cc"); w.front.intensity = o.mode ? 0.5 + 0.9 * d : 0.35 + 0.4 * d;
  w.scene.environmentIntensity = o.mode ? 0.8 : 0.6;
  const fogC = o.mode ? new THREE.Color().setRGB(0.9 - 0.44 * d, 0.68 - 0.39 * d, 0.47 - 0.29 * d) : new THREE.Color().setRGB(0.62 + 0.6 * d, 0.78 - 0.25 * d, 1.0 - 0.7 * d);
  w.fog.color.copy(fogC); w.fog.near = o.mode ? 22 : 35; w.fog.far = o.mode ? 150 : 190;
  w.mars.set(f, focus, sun, o.dust ?? 1);
  w.earth.set(f, sun, lc("#3f7fe0", "#1a2a6a", d), lc("#bfdcff", "#ff9a5a", d), lc("#fff2d0", "#ffb070", d));
  return sun;
};
const sstepN = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const space = (w: World, focus: THREE.Vector3, from: THREE.Vector3) => {
  w.key.color.set("#fff4e8"); w.key.intensity = 3.4; w.key.target.position.copy(focus); w.key.position.copy(focus).add(from);
  const c = w.key.shadow.camera as THREE.OrthographicCamera; c.left = -2; c.right = 2; c.top = 2; c.bottom = -2; c.near = 0.5; c.far = 90; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * 2 / 4096) * 2;
  w.rim.color.set("#8cc0ff"); w.front.color.set("#ffe6cc"); w.fog.color.set("#000000");
  w.rim.intensity = 0; w.front.intensity = 0; w.scene.environmentIntensity = 0.3; w.fill.color.set("#20283a"); w.fill.groundColor.set("#000000"); w.fill.intensity = 0.12; w.fog.near = 1000; w.fog.far = 2000;
};
const MARS: PostOpts = { bloom: 0.32, threshold: 1.6, knee: 0.6, rays: 0.35, haze: 0.004, hazeColor: "#c08a64", hazePhase: 0.7, sunColor: "#c8d8ff",
  grade: { exposure: 1.1, temp: 0.06, tint: 0, contrast: 1.1, pivot: 0.42, saturation: 1.02, vibrance: 0.12, split: 0.4, shadows: "#3a5a8a", highlights: "#ffb070", lift: [0.012, 0.012, 0.02], vignette: 0.34 } };
const EARTH: PostOpts = { bloom: 0.38, threshold: 1.5, knee: 0.6, rays: 0.5, haze: 0.004, hazeColor: "#cfe0f0", hazePhase: 0.7, sunColor: "#fff0d0",
  grade: { exposure: 1.0, temp: 0.12, tint: 0, contrast: 1.08, pivot: 0.42, saturation: 1.05, vibrance: 0.15, split: 0.3, shadows: "#2a5a8a", highlights: "#ffd090", vignette: 0.3 } };
const SPACEP: PostOpts = { clear: "#02030a", bloom: 0.7, threshold: 1.0, knee: 0.5, rays: 0, haze: 0, grade: { exposure: 1.05, contrast: 1.1, saturation: 1.05, vignette: 0.4 } };
const STUDIO: PostOpts = { clear: "#141a30", bloom: 0.8, threshold: 1.0, knee: 0.5, rays: 0, haze: 0, grade: { exposure: 1.0, contrast: 1.06, saturation: 1.05, split: 0.3, shadows: "#2a3a6a", highlights: "#ffd090", vignette: 0.35 } };
const DIAG = (p: PostOpts): PostOpts => ({ ...p, rays: 0.25, bloom: 0.85, threshold: 1.0 });
const camDist = (c: CamState) => v3(...c.pos).distanceTo(v3(...c.target));

// 1 · BLUE SUNSETS?! Behind Mike on a rocky Martian ridge at sunset: a small Sun low over the crater rim, a subtle cool
// glow close around it in a dusty ochre sky; a quick push-in past Mike toward the horizon.
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "mars", "mike"]);
  const sun = planet(w, f, { mode: 1, el: 0.075, dusk: 1, glow: 1, size: 3 }, MK);
  poseMike(w, f, { at: P3(MK), scale: 0.6, yaw: Math.PI, look: MK.clone().addScaledVector(sun, 50), surprise: tween(f, 73, 82, E.outBack) * (1 - seg(f, 100, 116)), lift: 0.05 * tween(f, 73, 82, E.outBack) * (1 - seg(f, 96, 112)) });
  const t = tween(l, 22, 112, E.inOutCubic), p = lerpV(MK.clone().add(v3(0.4, 0.36, 2.0)), MK.clone().add(v3(0.3, 0.5, 0.45)), t), tg = lerpV(MK.clone().add(v3(0, 0.72, -3)), MK.clone().add(v3(0.1, 0.8, -9)), t);
  const cam = look(P3(p), P3(tg), 44 - 8 * t);
  return { cam, focus: MK, post: { ...MARS, dof: { focus: 2.1 + 30 * t * t, aperture: 0.22, max: 12 } }, pills: [TOP(l, "MARS · AT SUNSET", "#8cc8ff", 30, 9999, 30)] };
};

// 2 · THE RED PLANET. Mars in space, an orbital sweep across its rusty face; match cut to the ground: Mike on his
// little rover inspects ochre rocks and dust by day.
const s2: ShotFn = (w, f, l) => {
  if (f < 196) {
    showOnly(w, ["globe"]); const G = v3(0, 0, 0); space(w, G, v3(6, 1.6, 3.2));
    const a = 0.95 - 0.8 * tween(l, 0, 76, E.inOutSine), R = 3.6 - 0.8 * tween(l, 40, 76, E.inCubic);
    const cam = look([Math.sin(a) * R, 0.35, Math.cos(a) * R], [0, -0.32, 0], 44);
    return { cam, focus: G, post: { ...SPACEP, dof: { focus: R - 1, aperture: 0.05 } }, pills: [TOP(l, "4TH PLANET FROM THE SUN", "#ff9a5a", 14, 9999, 28)] };
  }
  showOnly(w, ["sky", "mars", "mike", "mini"]);
  const MR = onMars(0.9, -1.4); planet(w, f, { mode: 1, el: 0.6, az: 2.3, dusk: 0, glow: 0.2, size: 2 }, MR);
  w.mini.root.visible = true; w.mini.root.position.copy(MR); w.mini.root.rotation.set(0, 2.2, 0); w.mini.root.scale.setScalar(0.32); w.mini.set({ f, roll: 0, pan: -0.5, tilt: -0.25 });
  const rockP = onMars(0.1, -0.7).add(v3(0, 0.05, 0)), seat = MR.clone().add(v3(0, 0.39, 0));
  const mb = ballAt(f, P3(seat), false, 0.42);
  poseMike(w, f, { at: P3(seat), scale: 0.42, yaw: yawTo(seat, rockP), look: rockP, arms: { right: { target: reach(mb, rockP, 0.26), weight: seg(f, 214, 224) } }, joy: f > 238 });
  const t = tween(f, 196, 255, E.outCubic), cam = look(P3(MR.clone().add(v3(-1.0 - 0.25 * t, 0.75 + 0.05 * t, 1.5 + 0.35 * t))), P3(MR.clone().add(v3(-0.3, 0.05, -0.1))), 44);
  return { cam, focus: MR, post: { ...MARS, rays: 0.3, dof: { focus: camDist(cam), aperture: 0.35 } }, labels: [
    { at: rockP, text: "IRON OXIDES (RUST)", color: "#ff9a5a", k: seg(f, 224, 232), dx: 60, dy: -260 },
  ] };
};

// 3 · EARTH'S FAMILIAR SKY. Earth by day: green hills, a lake, a small Sun high in a blue sky; Mike on a hill. Then a
// simplified diagram: white sunlight meets air molecules, and blue is scattered all around.
const s3: ShotFn = (w, f, l) => {
  const el = 0.75;
  if (f < 300) {
    showOnly(w, ["sky", "earth", "mike"]); const E0 = onEarth(0, 4.5); planet(w, f, { mode: 0, el, dusk: 0, glow: 0, size: 3 }, E0);
    const MKe = onEarth(0.3, 2.0), t = tween(l, 10, 44, E.inOutSine);
    poseMike(w, f, { at: P3(MKe), scale: 0.55, yaw: Math.PI - 0.3, look: MKe.clone().add(sunDir(el).multiplyScalar(30)), joy: f > 285 });
    const p = E0.clone().add(v3(0.55, 0.75, 0)), tg = p.clone().add(v3(-0.1, -0.3 + 1.25 * t, -2));
    const cam = look(P3(p), P3(tg), 46);
    return { cam, focus: MKe, post: { ...EARTH, dof: { focus: p.distanceTo(MKe), aperture: 0.25 } } };
  }
  showOnly(w, ["sky", "earth", "dayRays"]); planet(w, f, { mode: 0, el, dusk: 0, glow: 0 }, D0);
  w.dayRays.root.position.copy(D0); w.dayRays.set(seg(f, 302, 368), f);
  const z = tween(f, 300, 330, E.outCubic), cam = look(P3(D0.clone().add(v3(0.05, -0.1, 3.2 + 1.2 * z))), P3(D0.clone().add(v3(0, -0.32, 0))), 44);
  return { cam, focus: D0, post: { ...DIAG(EARTH), dof: { focus: camDist(cam), aperture: 0.4 } }, labels: [
    { at: D0.clone().add(v3(-1.05, 0.72, 0)), text: "SUNLIGHT: ALL COLOURS", color: "#ffe060", k: seg(f, 303, 310), dx: 120, dy: -150 },
    { at: D0.clone(), text: "AIR MOLECULES", color: "#a8d0ff", k: seg(f, 314, 320), dx: -140, dy: 230 },
    { at: D0.clone().add(v3(0.44, 0.44, 0)), text: "BLUE SCATTERS ALL AROUND", color: "#5aa0ff", k: seg(f, 327, 334), dx: -40, dy: -200 },
  ] };
};

// 4 · EARTH'S RED SUNSET. The same Earth landscape, a time-compressed sunset over the lake (the water shader catches
// the glitter path); then the diagram: a long, grazing path through the air shell, blue scattered out, warm light on.
const s4: ShotFn = (w, f, l) => {
  if (f < 446) {
    showOnly(w, ["sky", "earth", "mike"]); const t = tween(l, 0, 56, E.inOutSine), el = 0.3 - 0.265 * t, dusk = sstepN(0.0, 0.85, t);
    const E1 = onEarth(-2, 5.5); planet(w, f, { mode: 0, el, az: -0.17, dusk, glow: 0, size: 3 }, E1);
    const MKe = onEarth(-2.5, -0.2); poseMike(w, f, { at: P3(MKe), scale: 0.55, yaw: Math.PI + 0.17, look: MKe.clone().add(sunDir(el, -0.17).multiplyScalar(30)) });
    const cam = look(P3(E1.clone().add(v3(0.4, 1.3, 0))), P3(E1.clone().add(v3(-1.6, 1.15, -12))), 44);
    return { cam, focus: MKe, post: { ...EARTH, rays: 0.6, sunColor: "#ffb070", dof: { focus: 3.2, aperture: 0.2 }, grade: { ...EARTH.grade, temp: 0.12 + 0.25 * dusk } } };
  }
  showOnly(w, ["sky", "earth", "setRays"]); planet(w, f, { mode: 0, el: 0.035, az: 0.0, dusk: 1, glow: 0 }, D0);
  w.setRays.root.position.copy(D0); w.setRays.set(seg(f, 448, 516), f);
  const z = tween(f, 446, 476, E.outCubic), cam = look(P3(D0.clone().add(v3(-0.05, -0.05, 3.4 + 1.0 * z))), P3(D0.clone().add(v3(0, -0.25, 0))), 44);
  const mid = D0.clone().add(v3(-0.1, 0.09, 0));
  return { cam, focus: D0, post: { ...DIAG(EARTH), sunColor: "#ffb070", dof: { focus: camDist(cam), aperture: 0.4 }, grade: { ...EARTH.grade, temp: 0.35 } }, labels: [
    { at: mid, text: "A LONG PATH THROUGH AIR", color: "#ffe060", k: seg(f, 450, 457), dx: 0, dy: 230 },
    { at: D0.clone().add(v3(-0.4, 0.5, 0)), text: "BLUE SCATTERED AWAY", color: "#5aa0ff", k: seg(f, 465, 472), dx: 60, dy: -190 },
    { at: D0.clone().add(v3(0.95, -0.04, 0)), text: "WARM LIGHT REACHES US", color: "#ff9a5a", k: seg(f, 487, 494), dx: -120, dy: 170 },
  ] };
};

// 5 · MARS HAS A DUSTY SKY. A wide Martian day: a pale tan-orange sky over the ridge, haze and floating dust; a slow
// dolly toward a magnified view of fine dust grains that Mike points at.
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "mars", "mike", "lens"]);
  planet(w, f, { mode: 1, el: 0.5, az: 0.75, dusk: 0.12, glow: 0.25, size: 3, dust: 1.8 }, MK);
  const LZ = MK.clone().add(v3(0.8, 0.72, -0.55)), t = tween(l, 0, 135, E.inOutSine);
  const p = lerpV(MK.clone().add(v3(-0.55, 0.4, 2.4)), LZ.clone().add(v3(-0.6, -0.1, 2.4)), t), tg = lerpV(MK.clone().add(v3(0.3, 0.78, -3)), LZ.clone().add(v3(-0.25, -0.25, 0)), t);
  const cam = look(P3(p), P3(tg), 44);
  const mb = ballAt(f, P3(MK), false, 0.6);
  poseMike(w, f, { at: P3(MK), scale: 0.6, yaw: yawTo(MK, f < 600 ? MK.clone().add(v3(0.6, 0, -3)) : LZ), look: f < 600 ? MK.clone().add(v3(1, 0.6, -6)) : LZ,
    arms: { right: { target: reach(mb, LZ, 0.36), weight: seg(f, 612, 624) } }, joy: f > 640 });
  const ls = 0.34 * E.outBack(seg(f, 606, 618)); w.lens.visible = ls > 0.001; w.lens.position.copy(LZ); w.lens.scale.setScalar(Math.max(1e-3, ls)); w.lens.lookAt(v3(...cam.pos));
  const gr = w.lens.getObjectByName("grains"); if (gr) gr.rotation.z = f * 0.004;
  return { cam, focus: MK, post: { ...MARS, haze: 0.009, rays: 0.4, dof: { focus: v3(...cam.pos).distanceTo(f < 600 ? MK : LZ), aperture: 0.3 } }, labels: [
    { at: LZ.clone().add(v3(0, -0.33, 0)), text: "FINE DUST (MAGNIFIED)", color: "#ffb070", k: seg(f, 625, 632), dx: 0, dy: 70 },
  ], pills: [TOP(l, "LESS THAN 1% OF EARTH'S AIR PRESSURE", "#ffb070", AT(573, 4), AT(620, 4), 26)] };
};

// 6 · BLUE LIGHT STAYS NEAR THE SUN. The simplified optical diagram: mixed sunlight meets fine dust grains; blue rays go
// on in a narrow forward cone, red and orange spread far more widely. Track the bundle, then pull back.
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "mars", "dustRays"]); planet(w, f, { mode: 1, el: 0.12, dusk: 0.6, glow: 0.6 }, D0);
  w.dustRays.root.position.copy(D0); w.dustRays.set(seg(f, 672, 782), f);
  const t = tween(l, 0, 115, E.inOutCubic), cam = look(P3(D0.clone().add(v3(-0.75 * (1 - t), -0.05, 2.3 + 2.3 * t))), P3(D0.clone().add(v3(-0.65 * (1 - t), -0.32 * t, 0))), 44);
  const M = D0.clone().add(v3(-0.15, 0, 0));
  return { cam, focus: D0, post: { ...DIAG(MARS), dof: { focus: camDist(cam), aperture: 0.35 } }, labels: [
    { at: M.clone(), text: "FINE DUST GRAINS", color: "#ffb070", k: seg(f, 684, 690), dx: -90, dy: 260 },
    { at: M.clone().add(v3(1.15, 0.02, 0)), text: "BLUE: NARROW FORWARD CONE", color: "#5aa0ff", k: seg(f, 724, 731), dx: -230, dy: -210 },
    { at: M.clone().add(v3(Math.cos(1.25) * 0.6, Math.sin(1.25) * 0.6, 0)), text: "RED & ORANGE: SPREAD WIDELY", color: "#ff7a4a", k: seg(f, 750, 757), dx: 60, dy: -170 },
  ] };
};

// 7 · THE BLUE GLOW. Back on the same ridge, fixed: the Sun lowers toward the crater rim (time-compressed) and a subtle
// blue glow gathers close around it while the rest of the sky stays a muted, dusty ochre. Mike watches quietly.
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "mars", "mike"]);
  const t = tween(l, 0, 110, E.inOutSine), el = 0.2 - 0.148 * t, sun = planet(w, f, { mode: 1, el, dusk: 0.35 + 0.65 * t, glow: 0.2 + 0.9 * tween(l, 8, 100, E.inOutSine), size: 3 }, MK);
  poseMike(w, f, { at: P3(MK), scale: 0.6, yaw: Math.PI + 0.1, look: MK.clone().addScaledVector(sun, 50) });
  const cam = look(P3(MK.clone().add(v3(0.6, 0.38, 2.4))), P3(MK.clone().add(v3(0.5, 1.05, -9))), 42);
  const sp = v3(...cam.pos).addScaledVector(sun, 150);
  return { cam, focus: MK, post: { ...MARS, rays: 0.8, dof: { focus: v3(...cam.pos).distanceTo(MK), aperture: 0.18 } }, labels: [
    { at: sp, text: "BLUE GLOW, CLOSE TO THE SUN", color: "#8cc8ff", k: seg(f, 859, 866), dx: -170, dy: -190 },
  ], pills: [TOP(l, "THE REST OF THE SKY STAYS OCHRE", "#ffb070", AT(882, 6), 9999, 26)] };
};

// 8 · NASA CAPTURED IT. A conceptual six-wheeled rover (inspired by Curiosity) on the crater floor, its mast camera
// turned toward the low Sun and its modest blue glow; a slow orbit behind it toward the horizon. Mike looks on.
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "mars", "rover", "mike"]);
  const sun = planet(w, f, { mode: 1, el: 0.065, dusk: 1, glow: 1, size: 4 }, RV);
  w.rover.root.position.copy(RV); w.rover.root.rotation.set(0, Math.PI / 2 + 0.25, 0); w.rover.root.scale.setScalar(0.7); w.rover.set({ f, roll: 0, pan: 0.05 * Math.sin(l / 40), tilt: 0.06 });
  const MKr = onMars(RV.x - 1.5, RV.z - 0.2); poseMike(w, f, { at: P3(MKr), scale: 0.55, yaw: Math.PI + 0.25, look: MKr.clone().addScaledVector(sun, 40), joy: f > 1040 });
  const a = 0.6 - 0.45 * tween(l, 0, 150, E.inOutSine), R = 5.2, cam = look(P3(RV.clone().add(v3(Math.sin(a) * R, 1.55, Math.cos(a) * R))), P3(RV.clone().add(v3(-0.2, 0.55, -3.5))), 44);
  const head = w.rover.head.getWorldPosition(v3(0, 0, 0));
  return { cam, focus: RV, post: { ...MARS, rays: 0.8, dof: { focus: v3(...cam.pos).distanceTo(RV), aperture: 0.2 } }, labels: [
    { at: head, text: "MAST CAMERA", color: "#ffd34a", k: seg(f, 1004, 1011), dx: 120, dy: -170 },
  ], pills: [TOP(l, "15 APRIL 2015 · SOL 956", "#ffd34a", AT(926, 7), AT(1030, 7), 30), TOP(l, "GALE CRATER, MARS", "#ffb070", AT(1036, 7), 9999, 30)] };
};

// 9 · A SUN THAT LOOKS SMALLER. The two apparent solar discs at the same angular scale on a plain background: from
// Earth, and from Mars at about two thirds of the diameter.
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["discs", "mike"]); space(w, DS, v3(2, 3, 6)); w.fill.intensity = 0.6; w.fill.color.set("#8a9ad8");
  w.discs.root.position.copy(DS); w.discs.set(seg(f, 1076, 1086), seg(f, 1105, 1115));
  const MKs = DS.clone().add(v3(0, -1.08, 0.35)), mb = ballAt(f, P3(MKs), false, 0.42), ms = w.discs.marsSun.getWorldPosition(v3(0, 0, 0)), es = w.discs.earthSun.getWorldPosition(v3(0, 0, 0));
  poseMike(w, f, { at: P3(MKs), scale: 0.42, yaw: 0, look: f < 1105 ? es : ms, arms: f < 1100 ? { left: { target: reach(mb, es, 0.3), weight: seg(f, 1082, 1092) } } : { right: { target: reach(mb, ms, 0.3), weight: seg(f, 1112, 1122) } }, joy: f > 1150 });
  const t = tween(l, 0, 120, E.inOutSine), cam = look(P3(DS.clone().add(v3(0.05 - 0.1 * t, -0.3, 4.3))), P3(DS.clone().add(v3(0, -0.45, 0))), 44);
  return { cam, focus: DS, post: { ...STUDIO, dof: { focus: 4.3, aperture: 0.1 } }, labels: [
    { at: es.clone().add(v3(0, 0.36, 0)), text: "SUN FROM EARTH", color: "#ffd34a", k: seg(f, 1080, 1087), dx: -20, dy: -80 },
    { at: ms.clone().add(v3(0, 0.24, 0)), text: "SUN FROM MARS", color: "#ff9a5a", k: seg(f, 1112, 1119), dx: 20, dy: -110 },
  ], pills: [TOP(l, "ABOUT 2/3 AS WIDE", "#ffd34a", AT(1139, 8), 9999, 30, 0.255)] };
};

// 10 · TWO WORLDS, TWO SUNSETS. Side by side: Earth's warm sunset over the lake (left) and the Martian ridge with its
// soft local blue glow (right); Mike gestures between them and waves; the split slides away to the serene Martian horizon.
const s10: ShotFn = (w, f, l) => {
  const seam = 0.5 * (1 - tween(f, 1290, 1322, E.inOutCubic)), t = tween(l, 0, 150, E.inOutSine);
  showOnly(w, ["sky", "mars", "mike"]);
  const sun = planet(w, f, { mode: 1, el: 0.06, dusk: 1, glow: 1, size: 3 }, MK);
  const mb = ballAt(f, P3(MK), false, 0.6);
  poseMike(w, f, { at: P3(MK), scale: 0.6, yaw: f < 1262 ? Math.PI + 0.6 : 0.55, look: f < 1262 ? MK.clone().addScaledVector(sun, 40) : v3(MK.x + 1.5, MK.y + 0.6, MK.z + 2.6),
    arms: f < 1262 ? { left: { target: reach(mb, MK.clone().add(v3(-1, 0.5, 0)), 0.34), weight: seg(f, 1215, 1225) * (1 - seg(f, 1250, 1260)) } } : { right: { target: wave(mb, l, 0.6), weight: seg(f, 1264, 1272) } }, joy: f > 1262 });
  const cam = look(P3(MK.clone().add(v3(-0.55 - 0.2 * t, 0.62 + 0.15 * t, 2.2 + 0.9 * t))), P3(MK.clone().add(v3(0.25, 0.95, -9))), 42 + 4 * t);
  return { cam, focus: MK, offX: -(seam * 0.5), post: { ...MARS, rays: 0.8, dof: { focus: v3(...cam.pos).distanceTo(MK), aperture: 0.18 } },
    pills: [{ x: 0.25, y: 0.3, text: "EARTH: WARM SUNSET", color: "#ffa060", k: seg(f, 1197, 1205) * (1 - seg(f, 1284, 1290)), px: 22 }, { x: 0.75, y: 0.3, text: "MARS: BLUE GLOW NEAR SUN", color: "#8cc8ff", k: seg(f, 1231, 1239) * (1 - seg(f, 1284, 1290)), px: 22 }],
    then: seam > 0.002 ? { seam, run: () => {
      showOnly(w, ["sky", "earth"]); const E1 = onEarth(-2, 5.5); planet(w, f, { mode: 0, el: 0.04, az: -0.17, dusk: 1, glow: 0, size: 3 }, E1);
      const c2 = look(P3(E1.clone().add(v3(0.4, 1.3 + 0.2 * t, 0.8 * t))), P3(E1.clone().add(v3(-1.6, 1.15, -12))), 44 + 4 * t);
      return { cam: c2, focus: E1, offX: 0.25, post: { ...EARTH, rays: 0.8, sunColor: "#ffb070", dof: { focus: 6, aperture: 0.15 }, grade: { ...EARTH.grade, temp: 0.37 } } };
    } } : undefined };
};

// ---------------------------------------------------------------- the frame
type View = { cam: CamState; focus: THREE.Vector3; post: PostOpts; offX?: number };
type Out = View & { labels?: Label[]; pills?: Pill[]; then?: { seam: number; run: () => View } };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "marsWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "marsCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.03, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const o of [w.dayRays.root, w.setRays.root, w.dustRays.root]) o.position.set(0, -200, 0);
  w.discs.root.position.set(0, -200, 0); w.rover.root.position.set(0, -200, 0); w.mini.root.position.set(0, -200, 0); w.lens.position.set(0, -200, 0); w.lens.scale.setScalar(1);
  w.globe.set(f); w.dayRays.set(0, f); w.setRays.set(0, f); w.dustRays.set(0, f); w.discs.set(1, 1);
  w.scene.updateMatrixWorld(true);
  const view = (v: View) => {
    cam.near = 0.03; cam.far = 400;
    const vfov = (2 * Math.atan(Math.tan((v.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
    place(cam, { ...v.cam, fov: vfov }, env);
    cam.setViewOffset(env.W, env.H, -(v.offX ?? 0) * env.W, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
    w.sky.position.copy(cam.position);
    w.scene.updateMatrixWorld(true);
    return drawPost(ctx, env, w.scene, cam, { ...v.post, sun: cam.position.clone().add(w.skyU.uSun.value.clone().multiplyScalar(300)) });
  };
  const out = fn(w, f, local, cam, len);
  view(out);
  const labCam = cam.clone(); labCam.updateMatrixWorld(true);
  if (out.then) {
    const sx = out.then.seam;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(0, 0, ctx.canvas.width * sx, ctx.canvas.height); ctx.clip();
    view(out.then.run());
    ctx.restore();
    ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); const x = env.W * sx;
    const g = ctx.createLinearGradient(x - 10, 0, x + 10, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,244,220,0.95)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(x - 10, 0, 20, env.H); ctx.restore();
  }
  labels(ctx, env, labCam, (out.labels ?? []).filter((x) => x.text));
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, labCam, env);
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = marsScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 74, kind: "chime", variant: "sparkle", label: "a blue glow" },
  { frame: 196, kind: "whoosh", variant: "soft", label: "down to the ground" },
  { frame: 300, kind: "whoosh", variant: "soft", label: "earth diagram" },
  { frame: 327, kind: "chime", variant: "glint", label: "blue scatters" },
  { frame: 446, kind: "whoosh", variant: "soft", label: "sunset diagram" },
  { frame: 608, kind: "pop", label: "dust magnified" },
  { frame: 724, kind: "chime", variant: "glint", label: "forward" },
  { frame: 859, kind: "chime", variant: "sparkle", label: "the blue glow" },
  { frame: 926, kind: "pop", label: "2015" },
  { frame: 1109, kind: "pop", label: "smaller sun" },
  { frame: 1231, kind: "chime", variant: "glint", label: "blue glow on mars" },
  { frame: 1273, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const mars: Film = {
  meta: { title: "Why Sunsets on Mars Are Blue!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 100,
    score: { tempo: BPM, form: "glow red earth sunset dust forward bluering rover smallsun finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
