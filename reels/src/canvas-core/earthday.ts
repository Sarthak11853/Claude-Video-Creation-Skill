// A DAY ON EARTH WAS ONCE ONLY 18.7 HOURS LONG! A vertical (9:16) 3D cartoon explainer, narrated, under 45 s.
//
// Story in three sentences:
//   Setup:          Mike watches a clock lose more than five hours, then rides his glass pod through a time portal to
//                   the barren Earth of about 1.4 billion years ago, where a day lasted only about 18.7 hours.
//   Transformation: the young Earth spun faster (sunrises racing past) and the Moon was closer; the Moon's tides and
//                   their friction brake Earth's spin while the Moon drifts outward, about 3.8 cm a year today.
//   Payoff:         rock layers and lasers bounced off the Moon tell us so; back on a sky deck Mike learns that our
//                   24-hour day is only today's length.
// The token: the glowing day ring / clock (the clock losing hours, the ring filling once per turn, the clock at the end).
//
// Clock: the narration (Kokoro, voice af_heart; films/earthday/narration.json, baked in earthdayVoice.ts) is measured
// first; every cut sits on the 100 bpm grid (a beat = 18 frames) just before its line.
// EVERYTHING IS STYLISED AND NOT TO SCALE: planet sizes, the Moon's distance, the tidal bulge and the widening of the
// orbit are exaggerated illustrations. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./earthdayVoice";
import { earthdayScore } from "./earthdayScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { setClock } from "./gpsWorld";
import { buildWorld, showOnly, drawPart, beamBetween, type World, type Planet } from "./earthdayWorld";
import type { Globe } from "./waterfallWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100;
const T = VOICE.timing;
const N = 1224;                                                              // 17 bars: the voice (1216) up to the bar
const CUTS = [0, 90, 216, 342, 432, 522, 666, 774, 900, 1044, N];           // each just before its line, on the grid
const TITLES = ["ONLY 18 HOURS?", "1.4 BILLION YEARS AGO", "18.7 HOURS", "FASTER ROTATION", "THE MOON WAS CLOSER", "TIDAL FORCES", "A COSMIC EXCHANGE", "3.8 CM EVERY YEAR", "HOW DO WE KNOW?", "TIME KEEPS CHANGING"];
const TITLE_ACCENT = ["#ffd34a", "#ffb35a", "#ffd34a", "#62e8ff", "#d9dcff", "#5ff4ff", "#9fd8ff", "#ffd34a", "#7fff9a", "#ffb35a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const SPACE: Bg = { top: "#070826", mid: "#121444", low: "#22205e", glow: "rgba(140,120,255,0.16)" };
const DEEPSPACE: Bg = { top: "#05061c", mid: "#0c0f36", low: "#171a4e", glow: "rgba(90,150,255,0.12)" };
const LAB: Bg = { top: "#16205a", mid: "#24357e", low: "#3a4fa8", glow: "rgba(150,200,255,0.22)" };
const NIGHT: Bg = { top: "#05071f", mid: "#0f1442", low: "#25275e" };
const DUSK: Bg = { top: "#2b2a78", mid: "#b04e8a", low: "#ffa66a", glow: "rgba(255,200,140,0.35)" };
const DAY: Bg = { top: "#2f7fe0", mid: "#7cc4ff", low: "#d6eeff", glow: "rgba(255,240,190,0.35)" };
const backdrop = (ctx: Ctx, env: Env, o: Bg, alpha = 1) => {
  if (alpha <= 0) return;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = Math.min(1, alpha);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top); g.addColorStop(0.55, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  if (o.glow) { const rg = ctx.createRadialGradient(env.W * 0.5, env.H * 0.3, 0, env.W * 0.5, env.H * 0.3, env.H * 0.6); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H); }
  ctx.restore();
};
const wash = (ctx: Ctx, env: Env, color: string, a: number) => { if (a <= 0) return; ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = color; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); };
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.8;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) {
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
    ctx.fillStyle = "rgba(5,6,30,0.45)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#141a5e"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd34a", color: "#ffffff", plate: "rgba(10,12,48,0.8)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const labels = (ctx: Ctx, env: Env, cam: THREE.PerspectiveCamera, ls: Label[]) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  for (const l of ls) {
    if (l.k <= 0.01) continue;
    const p = l.at.clone().project(cam), x = (p.x + 1) / 2 * env.W, y = (1 - p.y) / 2 * env.H, lx = x + (l.dx ?? 0), ly = y + (l.dy ?? -90), k = E.outBack(Math.min(1, l.k));
    ctx.globalAlpha = Math.min(1, l.k * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); ctx.fillStyle = l.color; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(lx, ly); ctx.scale(k, k);
    const px = 40; ctx.font = FONT(px, 800); const tw = ctx.measureText(l.text).width, pw = tw + 44, ph = px * 1.5;
    ctx.fillStyle = "rgba(10,12,48,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = l.color; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(l.text, 0, 2);
    probeRect(ctx, env, -pw / 2, -ph / 2, pw, ph, l.text, "text");
    ctx.restore();
  }
  ctx.restore();
};

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const frac = (x: number) => x - Math.floor(x);
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.visible = true; w.mike.rig.root.scale.setScalar(o.scale ?? 1); w.mike.rig.root.updateMatrixWorld(true);
  const m = w.mike, bob = o.float ? Math.sin(f / 19) * 0.045 : 0, breathe = Math.sin(f / 22) * 0.012;
  const p: Pose = { at: [o.at[0], o.at[1] + bob, o.at[2]], yaw: o.yaw ?? 0, lift: (o.lift ?? 0) + breathe, tilt: (o.tilt ?? 0) + (o.float ? Math.sin(f / 27) * 0.04 : 0), lean: o.lean ?? 0, squash: o.squash ?? 0,
    arms: o.arms ?? {}, flags: { blink: o.joy ? 0 : blinkAt(f, 1), joy: !!o.joy, antenna: Math.sin(f / 7) * 0.12 + (o.lift ?? 0) * 1.2, hat: false, glow: 0.5 + 0.5 * Math.sin(f / 5) } };
  if (o.look) p.look = { target: o.look, amount: 0.8 };
  pose(m.rig, p);
  const s = 1 + 0.4 * (o.surprise ?? 0); m.eyeL.scale.multiplyScalar(s); m.eyeR.scale.multiplyScalar(s);
  m.shadow.visible = !o.float; m.shadow.position.y = 0.006 - (o.lift ?? 0) - breathe;
  m.rig.root.updateMatrixWorld(true);
};
/** Mike riding in his glass pod */
const podMike = (w: World, f: number, at: V3, scale: number, o: Omit<MikeOpts, "at" | "scale" | "float"> = {}) => {
  const c = w.capsule; c.visible = true; c.position.set(at[0], at[1] + 0.05 * scale * Math.sin(f / 18), at[2]); c.rotation.set(0, o.yaw ?? 0.45, 0.05 * Math.sin(f / 23)); c.scale.setScalar(scale);
  poseMike(w, f, { ...o, scale: 0.82 * scale, at: [c.position.x, c.position.y + 0.05 * scale, c.position.z] });
};
const handOf = (w: World, side: "left" | "right") => wp(w.mike.rig.limbs[`arms.${side}`].end);
/** a reach toward a far point that stays within the arm: from the shoulder, a short way along the direction */
const reach = (from: THREE.Vector3, to: THREE.Vector3, d = 0.55) => from.clone().add(to.clone().sub(from).normalize().multiplyScalar(d));
type Lights = { key?: number; rimA?: number; rimB?: number; fill?: number; env?: number; dir?: THREE.Vector3 };
const lightAt = (w: World, focus: THREE.Vector3, o: Lights = {}) => {
  w.key.position.copy(focus).add((o.dir ?? v3(0.45, 0.7, 0.55)).clone().normalize().multiplyScalar(22)); w.key.target.position.copy(focus); w.key.intensity = 2.7 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-5, 3, -5)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.0 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(5, 2, -5)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.3 * (o.rimB ?? 1);
  w.fill.intensity = 1.0 * (o.fill ?? 1); w.scene.environmentIntensity = 0.5 * (o.env ?? 1);
};
const sparkle = (w: World, f: number, center: THREE.Vector3, radius: number, count: number, seed = 1, size = 1) => {
  const r = rand(seed); w.sparkles.visible = true;
  w.sparkles.children.forEach((s, i) => {
    if (i >= count) { s.visible = false; return; }
    const a = r() * TAU, b = (r() - 0.5) * 2, ph = r() * 40, per = 26 + r() * 20, t = ((f + ph) % per) / per, rad = radius * (0.7 + 0.5 * r());
    s.visible = true; s.userData.spin = t * 1.5;
    s.position.set(center.x + Math.cos(a) * rad, center.y + b * radius * 0.8, center.z + Math.sin(a) * rad * 0.6);
    s.scale.setScalar(Math.sin(Math.PI * t) * (0.6 + r() * 0.8) * size);
  });
};
/** a planet at a place and size, turned `ang` radians about its own (tilted) axis */
const planet = (p: Planet, at: V3, s: number, ang: number) => { p.root.position.set(...at); p.root.scale.setScalar(s); p.spin.rotation.y = ang; p.root.updateMatrixWorld(true); };
/** today's Earth: the globe turned `ang` about an axis tilted by `tilt` */
const earth = (g: Globe, at: V3, s: number, ang: number, tilt = 0.41) => { g.root.position.set(...at); g.root.scale.setScalar(s); g.root.rotation.set(0, ang, tilt, "ZYX"); g.root.updateMatrixWorld(true); };
const moonAt = (p: Planet, at: THREE.Vector3 | V3, s: number, f: number) => { const q = Array.isArray(at) ? at : [at.x, at.y, at.z] as V3; planet(p, q, s, 0.6 + f * 0.002); };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Bg; layers?: [Bg, number][]; vig?: number; labels?: Label[]; wash?: [string, number]; fog?: [string, number, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "earthdayWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "earthdayCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.1, 2000));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  // reset everything shared between shots (the world is memoised)
  for (const s of w.sparkles.children) s.visible = false;
  const objs: THREE.Object3D[] = [w.capsule, ...w.globes.map((g) => g.root), ...w.ancients.map((a) => a.root), ...w.moons.map((m) => m.root), w.sun.root, ...w.clocks.map((c) => c.root), w.dayRing.root,
    w.portal.root, w.coast.root, w.sea.root, ...w.orbits, w.spiral.root, w.tidal.root, w.ruler.root, w.rock.root, w.scope.root, w.deck.root, ...w.platforms, w.floor];
  for (const o of objs) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.ancients.forEach((a) => { a.root.rotation.z = 0.41; a.spin.rotation.set(0, 0, 0); });
  w.moons.forEach((m) => m.spin.rotation.set(0, 0, 0));
  w.floor.rotation.x = -Math.PI / 2; (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#1d2260");
  w.portal.set(0, 0);
  w.clocks.forEach((c, k) => setClock(c, 0, { rim: k ? "#62e8ff" : "#ffd34a" }));
  drawPart(w.dayRing.fill, 1); drawPart(w.spiral.path, 1);
  w.tidal.bulge.scale.setScalar(1); w.tidal.arrows.rotation.set(0, 0, 0); w.tidal.brake.scale.setScalar(1.55); w.tidal.brake.rotation.set(0, Math.PI, 0); w.tidal.brake.visible = true; w.tidal.arrows.visible = true;
  w.ruler.markA.position.x = 0; w.ruler.markB.position.x = 0; w.ruler.gap.scale.x = 1; w.ruler.gap.visible = true;
  w.rock.lens.position.set(0, 0, 0); w.rock.lens.rotation.set(0, 0, 0); w.rock.lens.visible = true;
  w.scope.tube.rotation.set(0, 0, 0); w.scope.beam.visible = false; w.scope.pulse.visible = false; w.scope.reflector.position.set(0, -300, 0); w.scope.reflector.quaternion.identity();
  const starMat = w.stars.material as THREE.MeshBasicMaterial; starMat.transparent = true; starMat.opacity = 1;
  w.warm.intensity = 0; w.cool.intensity = 0; w.warm.distance = 12; w.cool.distance = 12; w.key.color.set("#fff0d6"); w.fill.color.set("#cfe8ff"); w.fill.groundColor.set("#3a3a7a"); w.rimA.color.set("#c79bff"); w.rimB.color.set("#7fe7ff");
  const out = fn(w, f, local, cam, len);
  const fog = w.scene.fog as THREE.Fog;
  if (out.fog) { fog.color.set(out.fog[0]); fog.near = out.fog[1]; fog.far = out.fog[2]; } else { fog.near = 1000; fog.far = 3000; }
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  backdrop(ctx, env, out.bg ?? SPACE); for (const [b, a] of out.layers ?? []) backdrop(ctx, env, b, a);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.24, "#070826");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · ONLY 18 HOURS? Mike stands on a floating platform among the stars beside a big glowing clock whose hands race
// round, and a little Earth turning. The clock settles and a red wedge of more than five hours glows on its face: the
// hours that would go missing. Slow dolly in.
const CLOCK1 = v3(-0.95, 1.75, 0.1);
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "plat0", "clock0", "globe0", "stars", "sparkles"]);
  w.platforms[0].position.set(0, 0, 0.3);
  const race = 1 - seg(l, 26, 44), tc = 9.5 * 3600 + 260 * l * race + 260 * 60 * (1 - race) + 40 * l;
  const C = w.clocks[0]; C.root.position.copy(CLOCK1).add(v3(0, 0.04 * Math.sin(f / 21), 0)); C.root.scale.setScalar(1.25); C.root.rotation.set(0, 0.28, 0.04 * Math.sin(f / 30));
  const cut = E.outCubic(seg(l, 38, 58)) * (5.3 / 12) * TAU;
  setClock(C, tc, { arc: cut > 0.01 ? [0, cut] : null, rim: l > 38 ? "#ff6a5c" : "#ffd34a" });
  earth(w.globes[0], [1.05, 1.55, -0.3], 0.42, f * 0.06);
  poseMike(w, f, { at: [0.15, 0, 0.6], yaw: -0.25, surprise: 0.25 + 0.75 * seg(l, 38, 50), look: l < 20 ? wp(w.globes[0].root) : C.root.position,
    arms: { right: { target: reach(v3(0.35, 0.85, 0.6), C.root.position, 0.5), weight: tween(l, 40, 50, E.outBack) * 0.85 }, left: { offset: [-0.1, 0.35, 0.1], weight: tween(l, 48, 58, E.outBack) * 0.6 } } });
  if (l > 40) sparkle(w, f, C.root.position, 0.8, 10, 4, 0.3);
  lightAt(w, v3(0, 1, 0.3), { dir: v3(0.55, 0.7, 0.7), key: 1.0, fill: 0.7, env: 1.0, rimA: 1.3, rimB: 1.3 });
  w.warm.position.copy(C.root.position).add(v3(0.3, 0, 0.8)); w.warm.intensity = 3 + 4 * seg(l, 38, 50); w.warm.color.set(l > 38 ? "#ff8a6a" : "#ffd98a");
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.3 - 0.2 * k, 1.2, 7.4 - 1.6 * k], [0.05, 0.62, 0], 46), bg: SPACE, vig: 0.26, labels: [
    { at: wp(w.globes[0].root).add(v3(0, 0.42, 0)), text: "TODAY: 24 h", color: "#62e8ff", k: seg(l, 4, 12) * (1 - seg(l, 34, 40)), dx: 60, dy: -120 },
    { at: C.root.position.clone().add(v3(0.35, 0.45, 0.1)), text: "−5.3 h", color: "#ff6a5c", k: seg(l, 50, 60), dx: 40, dy: -120 },
  ] };
};

// 2 · 1.4 BILLION YEARS AGO. Mike's glass pod flies into a swirling time portal; a flash, and on the far side hangs
// the young Earth: one wide ocean and bare rust-red land, no plants yet. Push through, then a slow drift.
const PORTAL2 = v3(0, 1.75, -1.6);
const s2: ShotFn = (w, f, l, cam, len) => {
  const A = Math.round(len * 0.48);
  if (l < A) {
    showOnly(w, ["mike", "capsule", "portal", "stars", "sparkles"]);
    const open = E.outBack(seg(l, 0, 16)); w.portal.root.position.copy(PORTAL2); w.portal.set(1.5 * open, f / 9);
    const go = tween(l, 8, A, E.inCubic), at = v3(1.2, 1.15, 2.4).lerp(PORTAL2, go);
    podMike(w, f, [at.x, at.y, at.z], 0.55, { yaw: -0.55 - 0.3 * go, surprise: 0.6, joy: l > 14, look: PORTAL2 });
    sparkle(w, f, PORTAL2, 1.4, 14, 9, 0.4);
    lightAt(w, v3(0, 1, 0), { dir: v3(0.4, 0.7, 0.8), key: 0.9, fill: 0.7, env: 1.0 });
    w.cool.position.copy(PORTAL2).add(v3(0, 0, 0.8)); w.cool.intensity = 6 * open; w.cool.color.set("#7fe7ff");
    const push = tween(l, 18, A, E.inCubic), p0 = v3(1.6, 1.5, 6.6), p1 = PORTAL2.clone().add(v3(0, 0, 0.4)), pos = p0.lerp(p1, push);
    return { cam: look([pos.x, pos.y, pos.z], [PORTAL2.x * 0.6, PORTAL2.y - 0.1, PORTAL2.z], 48), bg: SPACE, vig: 0.26, wash: ["#e8fbff", seg(l, A - 6, A)] };
  }
  const b = l - A, lb = len - A;
  showOnly(w, ["mike", "capsule", "ancient0", "sun", "stars"]);
  planet(w.ancients[0], [0, 1.25, -1.2], 1.75, 1.2 + f * 0.012);
  w.sun.root.position.set(-26, 9, -40); w.sun.root.scale.setScalar(2.6);
  podMike(w, f, [0.85, -0.15, 1.9], 0.42, { yaw: -0.7, surprise: 0.5 + 0.3 * seg(b, 10, 24), look: v3(0, 1.25, -1.2) });
  lightAt(w, v3(0, 1.2, -1.2), { dir: v3(-0.9, 0.35, 0.55), key: 1.15, fill: 0.35, env: 0.6, rimA: 0.8, rimB: 1.4 });
  const k = tween(b, 0, lb, E.outCubic);
  return { cam: look([0.9 - 0.5 * k, 0.9, 6.6 + 0.6 * k], [0.15, 0.85, -0.6], 46), bg: DEEPSPACE, vig: 0.28, wash: ["#e8fbff", 1 - seg(b, 0, 10)], labels: [
    { at: w.ancients[0].root.localToWorld(v3(-0.55, 0.35, 0.8)), text: "BARE ROCKY LAND", color: "#ffb35a", k: seg(b, 16, 26), dx: 110, dy: -170 },
    { at: w.ancients[0].root.localToWorld(v3(0.5, -0.4, 0.8)), text: "NO PLANTS YET", color: "#7fe36a", k: seg(b, 36, 46), dx: 20, dy: 160 },
  ] };
};

// 3 · 18.7 HOURS. The ancient Earth turns once under a distant Sun (a clear day side and night side) while a golden
// day ring round it fills in step with the turn; one full ring is one day, about 18.7 hours. Slow orbit.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "ancient0", "dayRing", "sun", "stars"]);
  const turn = tween(l, 6, len - 6, E.inOutSine), P: V3 = [0, 1.2, -0.6];
  planet(w.ancients[0], P, 1.25, 0.4 + turn * TAU);
  const R = w.dayRing; R.root.position.set(...P); R.root.rotation.set(Math.PI / 2, 0, -Math.PI / 2, "ZYX"); R.root.scale.set(-1.25 * 1.36, 1.25 * 1.36, 1.25 * 1.36); drawPart(R.fill, Math.max(0.001, turn));
  w.sun.root.position.set(-30, 6, -30); w.sun.root.scale.setScalar(2.2);
  podMike(w, f, [1.0, -0.45, 1.9], 0.38, { yaw: -0.8, surprise: 0.3, joy: l > len - 24, look: v3(...P) });
  lightAt(w, v3(...P), { dir: v3(-1, 0.2, 0.55), key: 1.3, fill: 0.3, env: 0.45, rimA: 0.6, rimB: 0.9 });
  const a = -0.12 + 0.26 * tween(l, 0, len, E.inOutSine);
  return { cam: look([Math.sin(a) * 7.0, 1.4, Math.cos(a) * 7.0 - 0.6], [0.1, 0.95, -0.6], 46), bg: DEEPSPACE, vig: 0.3, labels: [
    { at: wp(R.root).add(v3(0, 1.25 * 1.36, 0)), text: "1 TURN = 1 DAY", color: "#ffd34a", k: seg(l, 12, 22) * (1 - seg(l, len - 40, len - 32)), dx: 0, dy: -110 },
    { at: wp(R.root).add(v3(0, 1.25 * 1.36, 0)), text: "≈ 18.7 HOURS", color: "#ffd34a", k: seg(l, len - 30, len - 20), dx: 0, dy: -110 },
  ] };
};

// 4 · FASTER ROTATION. On an ancient bare-rock headland above the sea, Mike watches the Sun race across the sky,
// set, and rise again; the sky flicks from day to dusk to starry night and back. Locked wide.
const DAYP = 50;
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "coast", "sea", "sun", "stars"]);
  w.coast.root.position.set(0, 0, 0); w.sea.root.position.set(0, 0.05, 0); w.coast.root.children.forEach((o, j) => (o.visible = j === 0));
  const c = w.sea.root.geometry.attributes.position as THREE.BufferAttribute;     // waves, written from the frame
  for (let i = 0; i < c.count; i++) { const x = w.sea.base[i * 3], z = w.sea.base[i * 3 + 2]; c.setY(i, 0.09 * Math.sin(x * 0.55 + f / 14) + 0.07 * Math.sin(z * 0.7 - f / 17 + x * 0.2)); }
  c.needsUpdate = true; w.sea.root.geometry.computeVertexNormals();
  const ph = frac((l + 4) / DAYP), up = ph < 0.66, a = up ? -0.08 + (Math.PI + 0.16) * (ph / 0.66) : -1, sa = up ? Math.sin(a) : -0.6;
  const sun = v3(-Math.cos(a) * 44, sa * 19 - 1.0, -46); w.sun.root.position.copy(sun); w.sun.root.scale.setScalar(2.4); w.sun.root.visible = up;
  const day = up ? sstep(-0.02, 0.35, sa) : 0, dusk = up ? (1 - day) * sstep(-0.1, 0.05, sa) : 0, night = 1 - day - dusk;
  (w.stars.material as THREE.MeshBasicMaterial).opacity = Math.min(1, night * 1.2);
  const h = w.coast.height(0, 0);
  poseMike(w, f, { at: [0, h, 0], yaw: Math.PI - 0.2 + 0.5 * Math.cos(a) * (up ? 1 : 0), look: up ? sun : v3(0, h + 2, -20), surprise: 0.4 + 0.3 * day, joy: day > 0.6 && l > 30,
    arms: { right: { offset: [0.12, 0.45, 0.05], weight: tween(l, 40, 50, E.outBack) * 0.7 * (1 - seg(l, 80, 90)) } } });
  const dir = up ? sun.clone().normalize() : v3(0.3, 0.6, 0.6);
  lightAt(w, v3(0, h, 0), { dir, key: 0.12 + 1.05 * day + 0.45 * dusk, fill: 0.3 + 0.7 * day + 0.2 * dusk, env: 0.4 + 0.6 * day, rimA: 0.4 + 0.6 * night, rimB: 0.4 + 0.6 * night });
  w.key.color.set("#fff0d6").lerp(new THREE.Color("#ff9a5a"), 1 - day); w.fill.color.set("#cfe8ff").lerp(new THREE.Color("#4a4aa0"), night); w.fill.groundColor.set("#3a2e36");
  w.rimA.color.set("#8a9aff"); w.rimB.color.set("#9fd8ff");
  return { cam: look([1.5, h + 0.95, 4.9], [-0.4, h + 0.55, -6], 50), bg: NIGHT, layers: [[DUSK, dusk], [DAY, day]], fog: ["#" + new THREE.Color("#25275e").lerp(new THREE.Color("#bfe2ff"), day).lerp(new THREE.Color("#ff9a7a"), dusk * 0.6).getHexString(), 30, 120], vig: 0.24, labels: [
    { at: sun.clone(), text: "SUNRISE AGAIN!", color: "#ffd34a", k: l > DAYP - 4 && ph < 0.25 ? seg(ph, 0.02, 0.08) : 0, dx: 120, dy: -110 },
  ] };
};

// 5 · THE MOON WAS CLOSER. Two models on glowing platforms: THEN, the ancient Earth with its Moon on a tight orbit;
// NOW, today's Earth with the Moon much farther out. Mike stands between them and gestures. Slow pan.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "plat0", "plat1", "ancient1", "globe1", "moon0", "moon1", "orbit0", "orbit1", "floor", "stars"]);
  w.floor.position.set(0, -0.01, 0); (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#1a1d58");
  const L = v3(-1.8, 0, -0.4), R = v3(1.8, 0, -0.4);
  w.platforms[0].position.copy(L); w.platforms[1].position.copy(R);
  const cL = L.clone().add(v3(0, 1.35, 0)), cR = R.clone().add(v3(0, 1.35, 0));
  planet(w.ancients[1], [cL.x, cL.y, cL.z], 0.45, f * 0.05); earth(w.globes[1], [cR.x, cR.y, cR.z], 0.45, f * 0.035);
  const tilt = 0.32, r0 = 0.78, r1 = 1.3;
  w.orbits[0].position.copy(cL); w.orbits[0].rotation.x = tilt; w.orbits[0].scale.setScalar(r0);
  w.orbits[1].position.copy(cR); w.orbits[1].rotation.x = tilt; w.orbits[1].scale.setScalar(r1);
  const on = (c: THREE.Vector3, r: number, a: number) => v3(Math.cos(a) * r, 0, -Math.sin(a) * r).applyAxisAngle(v3(1, 0, 0), tilt).add(c);
  moonAt(w.moons[0], on(cL, r0, -1.2 + f * 0.03), 0.13, f); moonAt(w.moons[1], on(cR, r1, -1.6 + f * 0.012), 0.13, f);
  const side = l < len * 0.5 ? cL : cR;
  poseMike(w, f, { at: [0, 0, 0.9], yaw: l < len * 0.5 ? -0.35 : 0.35, look: side, surprise: 0.3,
    arms: { left: { target: reach(v3(-0.25, 0.85, 0.9), cL, 0.5), weight: tween(l, 6, 16, E.outBack) * (1 - tween(l, len * 0.5 - 6, len * 0.5)) * 0.85 },
      right: { target: reach(v3(0.25, 0.85, 0.9), cR, 0.5), weight: tween(l, len * 0.5, len * 0.5 + 10, E.outBack) * 0.85 } } });
  lightAt(w, v3(0, 1, 0), { dir: v3(0.3, 0.8, 0.75), key: 0.95, fill: 0.75, env: 1.0, rimA: 1.2, rimB: 1.2 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.4 + 0.8 * k, 2.0, 8.2], [0, 0.7, 0], 50), bg: SPACE, vig: 0.26, labels: [
    { at: cL.clone().add(v3(0, 0.45, 0)), text: "THEN", color: "#ffb35a", k: seg(l, 6, 16), dx: 0, dy: -170 },
    { at: cR.clone().add(v3(0, 0.45, 0)), text: "NOW", color: "#62e8ff", k: seg(l, 18, 28), dx: 0, dy: -170 },
    { at: wp(w.moons[0].root), text: "CLOSER MOON", color: "#d9dcff", k: seg(l, 30, 40), dx: 10, dy: 120 },
  ] };
};

// 6 · TIDAL FORCES. A big Earth with a see-through ocean shell stretched toward the nearby Moon (and pushed a little
// ahead by the spin); cyan arrows show the spin, an orange arrow the drag of the tides, and the spin visibly slows.
// Mike watches from a platform. Slow orbit.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "plat0", "globe0", "tidal", "moon2", "stars"]);
  const P: V3 = [-0.55, 1.3, -0.6], S = 1.1, sp = 0.09 - 0.06 * tween(l, 10, len, E.inOutSine), ang = 0.4 + l * (0.09 + sp) / 2;
  earth(w.globes[0], P, S, ang, 0);
  const Td = w.tidal; Td.root.position.set(...P); Td.root.scale.setScalar(S); Td.root.rotation.set(0, 0.28, 0);
  const bulge = 1 + 0.16 * E.outBack(seg(l, 6, 24)) + 0.012 * Math.sin(f / 8); Td.bulge.scale.set(bulge, 1 / Math.sqrt(bulge), 1 / Math.sqrt(bulge));
  Td.arrows.rotation.y = ang - 0.28; Td.brake.scale.set(1.55, 1.55, -1.55); Td.brake.rotation.set(0, 0.5, 0); Td.brake.visible = l > 36;
  Td.brake.scale.multiplyScalar(Math.max(0.001, E.outBack(seg(l, 36, 48))));
  moonAt(w.moons[2], [P[0] + 2.75, P[1] + 0.05, P[2]], 0.34, f);
  w.platforms[0].position.set(1.3, 0.15, 1.3); w.platforms[0].scale.setScalar(0.7);
  poseMike(w, f, { at: [1.3, 0.15, 1.3], yaw: -0.5, look: v3(...P), surprise: 0.35 + 0.3 * seg(l, 36, 48), joy: false });
  lightAt(w, v3(...P), { dir: v3(0.7, 0.5, 0.6), key: 1.0, fill: 0.6, env: 0.9, rimA: 1.3, rimB: 1.3 });
  const a = 0.08 - 0.22 * tween(l, 0, len, E.inOutSine);
  return { cam: look([Math.sin(a) * 7.2 + 0.2, 4.4, Math.cos(a) * 7.2 - 0.6], [0.2, 0.55, -0.4], 48), bg: DEEPSPACE, vig: 0.28, labels: [
    { at: Td.root.localToWorld(v3(1.18, 0.15, 0)), text: "TIDAL BULGE", color: "#5ff4ff", k: seg(l, 14, 24), dx: 40, dy: -200 },
    { at: Td.root.localToWorld(v3(0, 0, -1.4).applyAxisAngle(v3(0, 1, 0), 0.6)), text: "SPIN SLOWS", color: "#ff8a5c", k: seg(l, 48, 58), dx: 90, dy: -170 },
  ] };
};

// 7 · A COSMIC EXCHANGE. Top-three-quarter view of Earth and the Moon: as Earth's spin eases, the Moon spirals outward
// on a widening glowing path (the widening hugely exaggerated). Mike traces the path with his arm. Pull back.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "plat0", "globe0", "spiral", "moon0", "stars"]);
  const P: V3 = [0, 1.2, -0.8], t = 0.04 + 0.92 * tween(l, 4, len - 4, E.inOutSine), sp = 0.11 - 0.08 * t;
  earth(w.globes[0], P, 0.85, 0.6 + l * (0.11 + sp) / 2);
  const Sp = w.spiral; Sp.root.position.set(...P); Sp.root.rotation.set(0.42, 0, 0); Sp.root.scale.setScalar(0.85); drawPart(Sp.path, t);
  const m = Sp.root.localToWorld(Sp.pointAt(t)); moonAt(w.moons[0], m, 0.3, f);
  w.platforms[0].position.set(-0.95, 0.1, 2.1); w.platforms[0].scale.setScalar(0.7);
  const sh = v3(-0.8, 0.95, 2.15);
  poseMike(w, f, { at: [-0.95, 0.1, 2.1], yaw: 0.6, look: m, surprise: 0.3, joy: l > len - 30, arms: { right: { target: reach(sh, m, 0.5), weight: tween(l, 10, 20, E.outBack) * 0.85 } } });
  lightAt(w, v3(...P), { dir: v3(0.6, 0.7, 0.5), key: 1.0, fill: 0.6, env: 0.9, rimA: 1.3, rimB: 1.3 });
  const k = tween(l, 0, len, E.inOutCubic);
  return { cam: look([0.3, 3.2 + 1.4 * k, 6.2 + 2.4 * k], [0, 0.3, -0.4], 48), bg: SPACE, vig: 0.28, labels: [
    { at: wp(w.globes[0].root).add(v3(0, 0.85, 0)), text: "EARTH SLOWS", color: "#ff8a5c", k: seg(l, 12, 22), dx: -130, dy: -150 },
    { at: m, text: "MOON DRIFTS AWAY", color: "#9fd8ff", k: seg(l, 46, 56), dx: -120, dy: 150 },
  ] };
};

// 8 · 3.8 CM EVERY YEAR. Close on Mike holding a golden ruler: a gold marker slides a tiny step away from a cyan one,
// about 3.8 cm (the ruler's small ticks are centimetres); Earth and the Moon hang far behind. Macro push in.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "plat0", "ruler", "globe0", "moon0", "stars", "sparkles"]);
  w.platforms[0].position.set(0, 0, 0);
  const Ru = w.ruler, RP = v3(0, 0.4, 0.58); Ru.root.position.copy(RP); Ru.root.rotation.set(-0.08, 0, 0);
  const TICK = 1.32 / 28, x0 = -0.28, step = 3.8 * TICK * E.inOutCubic(seg(l, 24, 56));
  Ru.markA.position.x = x0; Ru.markB.position.x = x0 + step; Ru.gap.position.x = x0 + step / 2; Ru.gap.scale.x = Math.max(0.001, step); Ru.gap.visible = step > 0.005;
  Ru.markB.position.y = 0.14 + 0.01 * Math.sin(f / 5);
  earth(w.globes[0], [-2.0, 0.55, -6.5], 0.95, f * 0.01);
  moonAt(w.moons[0], [2.5, 1.0, -8.5], 0.34, f);
  poseMike(w, f, { at: [0, 0, 0], yaw: 0, look: Ru.root.localToWorld(v3(x0 + step, 0.14, 0)), surprise: 0.3 + 0.4 * seg(l, 50, 60), joy: l > 70,
    arms: { left: { target: Ru.root.localToWorld(v3(-0.58, -0.02, -0.04)), weight: 0.95 }, right: { target: Ru.root.localToWorld(v3(0.58, -0.02, -0.04)), weight: 0.95 } } });
  if (l > 56) sparkle(w, f, Ru.root.localToWorld(v3(x0 + step, 0.16, 0)), 0.18, 8, 12, 0.18);
  lightAt(w, RP, { dir: v3(0.4, 0.7, 0.9), key: 1.0, fill: 0.75, env: 1.0, rimA: 1.2, rimB: 1.2 });
  w.warm.position.copy(RP).add(v3(0, 0.3, 0.6)); w.warm.intensity = 2.5; w.warm.distance = 4; w.warm.color.set("#ffe2a0");
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.15, 1.45 - 0.1 * k, 4.2 - 1.4 * k], [0, 0.42 + 0.08 * k, 0.4], 44), bg: SPACE, vig: 0.28, labels: [
    { at: Ru.root.localToWorld(v3(x0 + step / 2, 0.17, 0)), text: "≈ 3.8 cm / YEAR", color: "#ffd34a", k: seg(l, 58, 68), dx: 30, dy: -200 },
  ] };
};

// 9 · HOW DO WE KNOW? First a slab of striped sedimentary rock on a lab bench, Mike reading its layers through a
// magnifier; then, on a flash, a laser telescope fires green pulses at a reflector on the Moon and catches them coming
// back. Low angle.
const s9: ShotFn = (w, f, l, cam, len) => {
  const A = Math.round(len * 0.5);
  if (l < A) {
    showOnly(w, ["mike", "rock", "floor"]);
    w.floor.position.set(0, 0, 0); (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#2a3a8a");
    const Rk = w.rock; Rk.root.position.set(0.55, 1.02, -0.1);
    const slabC = Rk.root.localToWorld(v3(-0.1, 0.45, 0.28)), sweep = Math.sin(l / 14) * 0.18;
    poseMike(w, f, { at: [-0.95, 0, 0.75], yaw: 0.75, look: slabC, surprise: 0.3, lean: 0.06, arms: { right: { target: slabC.clone().add(v3(-0.2 + sweep * 0.4, 0.08 + sweep * 0.3, 0.45)), weight: 0.9 } } });
    const hand = handOf(w, "right"), lp = hand.clone().add(v3(0.05, 0.3, 0.02));
    Rk.lens.position.copy(Rk.root.worldToLocal(lp)); Rk.lens.rotation.set(0, -0.6, 0);
    lightAt(w, v3(0, 1.2, 0), { dir: v3(0.3, 0.8, 0.8), key: 1.0, fill: 0.8, env: 1.0 });
    w.warm.position.set(0.3, 2.2, 1.5); w.warm.intensity = 4; w.warm.distance = 6; w.warm.color.set("#fff0c8");
    const k = tween(l, 0, A, E.inOutSine);
    return { cam: look([-0.45 - 0.2 * k, 1.95, 5.0 - 0.5 * k], [-0.2, 0.72, 0], 46), bg: LAB, vig: 0.26, wash: ["#ffffff", seg(l, A - 5, A)], labels: [
      { at: Rk.root.localToWorld(v3(0.5, 0.75, 0.28)), text: "ROCK LAYERS", color: "#ffb35a", k: seg(l, 10, 20), dx: -90, dy: -190 },
    ] };
  }
  const b = l - A;
  showOnly(w, ["mike", "scope", "moon2", "floor", "plat1", "stars"]);
  w.floor.position.set(0, 0, 0); (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#1a1d58");
  const Sc = w.scope; Sc.root.position.set(0.5, 0, -0.3); Sc.root.scale.setScalar(0.72); Sc.tube.rotation.set(-0.42, 0, -0.36);
  const MP = v3(3.4, 6.0, -8), MR = 1.15; moonAt(w.moons[2], MP, MR, f); Sc.root.updateMatrixWorld(true);
  const mouth = wp(Sc.mouth), dir = mouth.clone().sub(MP).normalize(), rf = MP.clone().add(dir.clone().multiplyScalar(MR * 1.01));
  Sc.reflector.position.copy(Sc.root.worldToLocal(rf.clone())); Sc.reflector.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
  const firing = b > 6; Sc.beam.visible = firing; beamBetween(Sc.beam, Sc.root.worldToLocal(mouth.clone()), Sc.root.worldToLocal(rf.clone()), (0.02 + 0.006 * Math.sin(f / 2)) / 0.72);
  const per = 28, ph = frac((b - 6) / per), out = ph < 0.5 ? ph * 2 : 2 - ph * 2; Sc.pulse.visible = firing; Sc.pulse.position.copy(Sc.root.worldToLocal(mouth.clone().lerp(rf, out))); Sc.pulse.scale.setScalar(2.2);
  w.platforms[1].position.set(-1.35, 1.05, 0.4); w.platforms[1].scale.setScalar(0.6);
  poseMike(w, f, { at: [-1.35, 1.05, 0.4], yaw: 0.55, look: MP, surprise: 0.5, joy: b > 30, arms: { right: { target: reach(v3(-1.15, 1.9, 0.4), MP, 0.5), weight: tween(b, 14, 24, E.outBack) * 0.8 } } });
  lightAt(w, v3(0, 1, 0), { dir: v3(0.5, 0.8, 0.6), key: 0.9, fill: 0.6, env: 0.9, rimA: 1.3, rimB: 1.3 });
  w.cool.position.copy(mouth).add(v3(0, 0.3, 0.5)); w.cool.intensity = firing ? 3 : 0; w.cool.color.set("#3aff7a"); w.cool.distance = 5;
  const k = tween(b, 0, len - A, E.inOutSine);
  return { cam: look([-0.9 + 0.4 * k, 1.5, 6.6 - 0.4 * k], [0.3, 1.85, -2], 50), bg: DEEPSPACE, vig: 0.28, wash: ["#ffffff", 1 - seg(b, 0, 8)], labels: [
    { at: mouth.clone().lerp(rf, 0.3), text: "LASER", color: "#7fff9a", k: seg(b, 10, 20), dx: 170, dy: 30 },
    { at: rf, text: "MIRROR ON THE MOON", color: "#d9dcff", k: seg(b, 28, 38), dx: -120, dy: -150 },
  ] };
};

// 10 · TIME KEEPS CHANGING. On a futuristic sky deck Mike waves; behind him hang today's Earth and the Moon, a clock
// glows and ticks beside him, sparkles drift. The camera rises and pulls back, leaving room for the words.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "deck", "globe0", "moon0", "clock1", "stars", "sparkles"]);
  w.deck.root.position.set(0, 0, 0);
  earth(w.globes[0], [-1.8, 1.35, -8.0], 2.2, 0.9 + f * 0.006);
  moonAt(w.moons[0], [3.0, 3.4, -12], 0.62, f);
  const C = w.clocks[1]; C.root.position.set(1.3, 1.55 + 0.05 * Math.sin(f / 21), -0.3); C.root.rotation.set(0, -0.3, 0); C.root.scale.setScalar(0.85);
  setClock(C, 10 * 3600 + 8 * 60 + f * 0.9, { rim: "#62e8ff" });
  const wave = tween(l, 12, 24, E.outBack);
  poseMike(w, f, { at: [-0.2, 0, 0.4], yaw: 0.15, joy: l > 16, look: v3(0.2, 1.2, 6), arms: { left: { offset: [-0.08 - 0.1 * Math.sin(l / 3), 0.42, 0.08], weight: wave } } });
  if (l > 10) sparkle(w, f, v3(0, 1.4, 0), 1.6, 20, 17, 0.4);
  lightAt(w, v3(0, 0.8, 0), { dir: v3(-0.6, 0.6, 0.7), key: 1.1, fill: 0.7, env: 1.0, rimA: 1.4, rimB: 1.4 });
  w.cool.position.copy(C.root.position).add(v3(0, 0, 0.6)); w.cool.intensity = 2.5;
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.5, 1.15 + 0.7 * k, 4.4 + 1.6 * k], [0.05, 0.3 + 0.2 * k, -1.2 * k], 48), bg: SPACE, vig: 0.24 };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(earthdayScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const earthday: Film = {
  meta: { title: "A Day on Earth Was Once Only 18.7 Hours Long", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 80,
    score: { tempo: BPM, form: "curious journey hours spin moon tides exchange ruler evidence finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
