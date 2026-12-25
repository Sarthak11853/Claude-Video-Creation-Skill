// REINDEER EYES CHANGE COLOUR IN WINTER! A ~40.8 s vertical (9:16) 3D cartoon explainer about the seasonal colour
// shift of the reindeer's tapetum lucidum (Stokkan et al., "Shifting mirrors", Proc. R. Soc. B 280, 20132451, 2013),
// narrated.
//
// Story in three sentences:
//   Setup:          Mike meets a reindeer in the snowy Arctic twilight, where winter brings long darkness.
//   Transformation: behind the retina a mirror-like layer bounces light back for a second chance; golden in summer,
//                   it turns deep blue in winter as tiny collagen fibres pack closer together.
//   Payoff:         that is linked to more light sensitivity (with less sharp detail), which may help reindeer spot
//                   moving predators in the long twilight: a real winter vision upgrade, no glowing nose needed.
// The token: the eye model's reflective layer, gold then blue (shots 1, 3, 4, 5, 6, 10).
//
// Honesty: every image is an artist's impression; the eye model is simplified and non-graphic; the colour change is on
// the reflective layer at the back of the eye, NEVER the iris (the reindeer's irises stay brown); the eyes never glow;
// the change happens over seasons (time-compressed here); fibres and views are schematic, not measured data; no
// "x-times" figure is used; reindeer cannot see in total darkness; the wolf stays far away (no chase).
//
// Clock: the narration (Kokoro, voice af_heart; films/reindeer/narration.json, baked in reindeerVoice.ts) is measured
// first; every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the
// word that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./reindeerVoice";
import { reindeerScore } from "./reindeerScore";
import { filmAudio } from "./music/render";
import { filmSfx } from "./music/sfxMix";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, walkCycle, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, groundH, GOLD, BLUE, type World } from "./reindeerWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 72 * BEAT;                                                             // the voice (1182) plus the score's button, on the beat: 1224
const CUTS = [0, 7, 14, 21, 28, 35, 40, 47, 54, 61].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["BUILT-IN WINTER VISION?", "THE ARCTIC CHALLENGE", "A HIDDEN MIRROR", "LIGHT GETS A SECOND CHANCE", "SUMMER: GOLDEN", "WINTER: DEEP BLUE", "TINY FIBRES CHANGE", "MORE LIGHT SENSITIVITY", "A WINTER SURVIVAL ADVANTAGE", "NATURE'S WINTER MODE"];
const TITLE_ACCENT = ["#8fc4ff", "#b9b0ff", "#ffd34a", "#fff0b0", "#ffc23a", "#5b9cff", "#f0e2cc", "#7fe7ff", "#b9b0ff", "#8fc4ff"];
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
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(20,14,10,0.8)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(24,16,10,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const TOP = (l: number, text: string, color: string, a = 6, b = 9999, px = 32): Pill => ({ x: 0.5, y: 0.255, text, color, k: seg(l, a, a + 8) * (1 - seg(l, b, b + 6)), px });
const NOTE = ["ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION", "SIMPLIFIED EYE MODEL · NOT TO SCALE", "SIMPLIFIED DIAGRAM · ILLUSTRATIVE RAYS",
  "SIMPLIFIED MODEL · THE IRIS STAYS BROWN", "SEASONS TIME-COMPRESSED · SIMPLIFIED MODELS", "SCHEMATIC FIBRES · NOT MEASURED DATA", "ILLUSTRATIVE VIEWS · NOT REAL VISION",
  "ARTIST'S IMPRESSION · A DISTANT WOLF, NO CHASE", "ARTIST'S IMPRESSION"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#8fc4ff", k: seg(l, 4, 10), px: 22 });
const TWI: Sky = { top: "#10153c", mid: "#343a7e", low: "#a47fb0" };
const SUMMER: Sky = { top: "#4f9fe0", mid: "#9fd0f0", low: "#f2e8c4" };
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
const lightAt = (w: World, focus: THREE.Vector3, o: { key?: number; rimA?: number; rimB?: number; fill?: number; from?: THREE.Vector3 } = {}) => {
  w.key.position.copy(o.from ?? focus.clone().add(v3(5, 4, 4))); w.key.target.position.copy(focus); w.key.intensity = 2.2 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-6, 3, -6)); w.rimA.target.position.copy(focus); w.rimA.intensity = 1.6 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(6, 2, -6)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.0 * (o.rimB ?? 1);
  w.fill.intensity = 0.8 * (o.fill ?? 1);
};
const sparkle = (w: World, f: number, center: THREE.Vector3, radius: number, count: number, seed = 1, size = 1) => {
  const r = rand(seed); w.props.sparkles.visible = true;
  w.props.sparkles.children.forEach((s, i) => {
    if (i >= count) { s.visible = false; return; }
    const a = r() * TAU, b = (r() - 0.5) * 2, ph = r() * 40, per = 26 + r() * 20, t = ((f + ph) % per) / per, rad = radius * (0.7 + 0.5 * r());
    s.visible = true; s.userData.spin = t * 1.5;
    s.position.set(center.x + Math.cos(a) * rad, center.y + b * radius * 0.8, center.z + Math.sin(a) * rad * 0.6);
    s.scale.setScalar(Math.sin(Math.PI * t) * (0.6 + r() * 0.8) * size);
  });
};
const lerpSky = (a: Sky, b: Sky, k: number): Sky => { const c = (x: string, y: string) => "#" + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString(); return { top: c(a.top!, b.top!), mid: c(a.mid!, b.mid!), low: c(a.low!, b.low!) }; };
const wp = (o: THREE.Object3D) => o.getWorldPosition(v3(0, 0, 0));


// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "reindeerWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "reindeerCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const movers: THREE.Object3D[] = [w.deer.root, ...w.herd.map((h) => h.root), w.wolf.root, ...w.eyes.map((e) => e.root), ...w.fib.map((x) => x.root), w.views.root, w.base];
  for (const o of movers) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); }
  w.deer.set(f); w.herd.forEach((h, j) => h.set(f + j * 13)); w.wolf.set(f, 0);
  for (const e of w.eyes) { e.setTap(GOLD, 0); e.dots(() => 0); e.rays(0, 0, f); (e.flash.material as THREE.MeshBasicMaterial).opacity = 0; }
  w.fib.forEach((x) => x.set(0, f)); w.views.set(0.3); w.tundra.setSeason(1); w.props.setFlakes(f, v3(0, 0, 0), 0);
  w.key.color.set("#ffd7b0"); w.fog.color.set("#5d5f9e"); w.fog.near = 30; w.fog.far = 170;
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 900; cam.near = 0.02;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  sky(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.3, "#000006");
  if (out.labels) labels(ctx, env, cam, out.labels);
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// ---------------------------------------------------------------- shot helpers
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const yawTo = (at: V3, p: THREE.Vector3) => Math.atan2(p.x - at[0], p.z - at[2]);
// a reindeer stands on the ground at (x, z); yaw turns its +x (forward) toward (cos yaw, -sin yaw) in (x, z)
const stand = (o: THREE.Object3D, x: number, z: number, yaw: number, s = 1) => { o.position.set(x, groundH(x, z), z); o.rotation.y = yaw; o.scale.setScalar(s); };
const eyeAt = (w: World, i: number, p: THREE.Vector3, s: number, ry = 0) => { const e = w.eyes[i]; e.root.visible = true; e.root.position.copy(p); e.root.scale.setScalar(s); e.root.rotation.y = ry; e.root.updateMatrixWorld(true); return e; };
const onEye = (w: World, i: number, x: number, y: number) => w.eyes[i].root.localToWorld(v3(x, y, 0.02));
const pulse = (f: number, at: number, up = 4, down = 18) => seg(f, at, at + up) * (1 - seg(f, at + up, at + up + down));
const twilight = (w: World, f: number, c: THREE.Vector3, k = 1) => { w.tundra.setSeason(1); w.props.setFlakes(f, c, k); w.key.color.set("#ffc9b8"); w.fog.color.set("#5d5f9e"); };
const DARK: Sky = { top: "#05071a", mid: "#11163c", low: "#2c2f62" };
const BLUEHOUR: Sky = { top: "#0f1a4c", mid: "#2b4390", low: "#7f9ad4" };
const MICRO: Sky = { top: "#060a20", mid: "#0d1540", low: "#18235a" };

// 1 · BUILT-IN WINTER VISION? Snowy twilight: Mike beside a reindeer; a small hologram of an eye model flips its
// hidden back layer from gold to blue (never the iris), and Mike turns to the reindeer.
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "deer", "tundra", "flakes", "eye0", "sparkles"]);
  twilight(w, f, v3(0, 0, 1));
  stand(w.deer.root, 0.55, -0.55, Math.PI + 0.4); w.deer.set(f, { head: -0.05 + 0.1 * seg(f, 74, 90), turn: 0.25 * seg(f, 74, 90) });
  const MK: V3 = [-0.8, 0, 0.35], E0 = v3(-0.95, 1.85, 0.3), ke = tween(f, 18, 28, E.outBack);
  const e = eyeAt(w, 0, E0, Math.max(1e-3, 0.36 * ke), 0.25 * Math.sin(f / 40));
  const kb = tween(f, 50, 60, E.inOutSine); e.setTap(GOLD.clone().lerp(BLUE, kb), 0.4 + 0.5 * pulse(f, 52, 4, 14)); e.rays(1, 1, f);
  const toDeer = f > 72;
  poseMike(w, f, { at: MK, yaw: toDeer ? yawTo(MK, v3(0.55, 1, -0.55)) * seg(f, 72, 82) : 0.25, look: toDeer ? v3(0.9, 1.7, -0.5) : f > 16 ? E0 : v3(0, 1, 5), surprise: 0.6 * pulse(f, 52, 4, 20), joy: f > 98,
    arms: { right: { target: toDeer ? reach(ballAt(f, MK), v3(0.55, 1.4, -0.55), 0.55) : reach(ballAt(f, MK), E0, 0.5), weight: seg(f, 20, 28) } } });
  if (f > 100) sparkle(w, f, v3(0.7, 1.9, -0.5), 0.6, 12, 1, 0.25);
  lightAt(w, v3(0, 1, -0.3), { from: v3(-4, 3, 5), key: 0.95, fill: 0.85, rimA: 1.3, rimB: 1.2 });
  const t = tween(l, 0, 119, E.inOutSine), p = v3(0.1, 1.5, 6.5).lerp(v3(0.05, 1.5, 5.9), t);
  return { cam: look(P3(p), [-0.05, 0.95, -0.2], 46), bg: TWI, vig: 0.3, labels: [
    { at: onEye(w, 0, -0.75, 0.45), text: "GOLD TO BLUE", color: "#8fc4ff", k: seg(f, 52, 60) * (1 - seg(f, 84, 90)), dx: 60, dy: -120 },
  ], pills: [TOP(l, "REINDEER HAVE ONE!", "#8fc4ff", AT(74, 0), 9999, 32)] };
};

// 2 · THE ARCTIC CHALLENGE. Wide tundra under the twilight; a small herd walks through the snow, Mike watches from
// the foreground; the sky sinks into darkness, then a dim blue twilight.
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "deer", "herd", "tundra", "flakes"]);
  twilight(w, f, v3(0, 0, 2));
  const all = [w.deer, ...w.herd], X0 = [-3.4, -4.6, -2.2, -5.6, -1.2], Z0 = [-7.5, -8.6, -9.2, -7.0, -10.2];
  all.forEach((d, j) => { const x = X0[j] + 0.018 * (f - 119); stand(d.root, x, Z0[j], 0.08 * Math.sin(j * 2.1), j ? 0.92 + 0.05 * (j % 2) : 1); d.set(f + j * 11, { walk: 1, head: -0.12 }); });
  const MK: V3 = [0.35, 0, -0.9];
  poseMike(w, f, { at: MK, yaw: yawTo(MK, v3(-1.5, 1, -8.5)), look: v3(-1.5 + 0.018 * (f - 119), 1.0, -8.5) });
  const kd = tween(f, 160, 178, E.inOutSine) * (1 - tween(f, 192, 210, E.inOutSine)), kb = tween(f, 192, 210, E.inOutSine);
  const bg = lerpSky(lerpSky(TWI, DARK, kd), BLUEHOUR, kb);
  lightAt(w, v3(-1, 0.8, -6), { from: v3(6, 3, -8), key: 0.9 - 0.45 * kd + 0.1 * kb, fill: 0.85 - 0.35 * kd, rimA: 1.2, rimB: 1.4 });
  w.fog.color.set(new THREE.Color("#5d5f9e").lerp(new THREE.Color("#1e2250"), kd).lerp(new THREE.Color("#5470b4"), kb));
  const t = tween(l, 0, 119, E.inOutSine), p = v3(0.7, 1.35, 5.4).lerp(v3(0.5, 1.3, 4.8), t);
  return { cam: look(P3(p), [-0.6, 0.75, -5], 46), bg, vig: 0.35, exposure: 1 - 0.25 * kd, pills: [TOP(l, "LONG DARKNESS", "#b9b0ff", AT(162, 1), AT(195, 1), 32), TOP(l, "DIM BLUE TWILIGHT", "#8fc4ff", AT(200, 1), 9999, 32)] };
};

// 3 · A HIDDEN MIRROR. A simplified eye model floats beside Mike on a hologram base and slowly turns: cornea, pupil,
// lens, the retina at the back, and the thin reflective layer behind it, highlighted on its name.
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "tundra", "flakes", "eye0", "base"]);
  twilight(w, f, v3(0, 0, 1), 0.6);
  w.base.position.set(0.4, 0.35, -0.25);
  const e = eyeAt(w, 0, v3(0.4, 1.45 + 0.03 * Math.sin(f / 20), -0.25), 0.72, 0.32 - 0.42 * tween(l, 0, 119, E.inOutSine));
  const kt = seg(f, 290, 300); e.setTap(GOLD, 0.15 + 0.5 * kt + 0.6 * pulse(f, 321, 5, 20)); e.dots(() => 0.15);
  const MK: V3 = [-0.8, 0, 0.6], tgt = f < 285 ? onEye(w, 0, -0.75, -0.45) : onEye(w, 0, -0.78, 0.47);
  poseMike(w, f, { at: MK, yaw: yawTo(MK, v3(0.4, 1, -0.25)), look: tgt, surprise: 0.4 * pulse(f, 321, 4, 16), arms: { right: { target: reach(ballAt(f, MK), tgt, 0.55), weight: seg(f, 250, 258) } } });
  lightAt(w, v3(0.3, 1.2, -0.2), { from: v3(-2, 4, 6), key: 0.9, fill: 0.9, rimA: 1.2 });
  const p = v3(-0.1, 1.5, 4.4);
  return { cam: look(P3(p), [-0.15, 0.85, -0.2], 46), bg: TWI, vig: 0.32, labels: [
    { at: onEye(w, 0, 1.1, 0.05), text: "CORNEA", color: "#bfeeff", k: seg(l, 4, 10) * (1 - seg(f, 276, 282)), dx: -40, dy: -170 },
    { at: onEye(w, 0, 0.56, -0.15), text: "LENS", color: "#e8f8ff", k: seg(l, 10, 16) * (1 - seg(f, 276, 282)), dx: 60, dy: 150 },
    { at: onEye(w, 0, -0.76, -0.42), text: "RETINA", color: "#f0a0a0", k: seg(f, 253, 260) * (1 - seg(f, 314, 320)), dx: 40, dy: 190 },
    { at: onEye(w, 0, -0.8, 0.48), text: "TAPETUM LUCIDUM", color: "#ffc23a", k: seg(f, 321, 329), dx: -150, dy: -60 },
  ], pills: [TOP(l, "A MIRROR-LIKE LAYER", "#ffd34a", AT(280, 2), AT(316, 2), 32)] };
};

// 4 · LIGHT GETS A SECOND CHANCE. The cross-section, close: rays cross the pupil and lens to the retina, reflect from
// the layer behind it and pass back through the retina: its light-sensitive cells light up a second time.
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "tundra", "eye0", "base"]);
  twilight(w, f, v3(0, 0, 1), 0);
  w.base.position.set(0.3, 0.3, -0.3);
  const e = eyeAt(w, 0, v3(0.3, 1.4, -0.3), 0.74, 0);
  const inK = tween(f, 370, 392, E.inOutSine), outK = tween(f, 394, 412, E.outCubic);
  const p1 = pulse(f, 390, 3, 14), p2 = pulse(f, 404, 3, 16) + pulse(f, 438, 4, 22);
  e.rays(inK, outK, f); e.setTap(GOLD, 0.4 + 0.6 * p2);
  e.dots((i) => Math.exp(-(((i - 7) / 3.2) ** 2)) * Math.min(1, 0.15 + p1 + 1.2 * p2));
  (e.flash.material as THREE.MeshBasicMaterial).opacity = 0.8 * Math.min(1, p1 + p2);
  const MK: V3 = [-0.6, 0, 0.75], F = onEye(w, 0, e.F.x, e.F.y);
  poseMike(w, f, { at: MK, scale: 0.85, yaw: yawTo(MK, v3(0.3, 1, -0.3)), look: f < 384 ? onEye(w, 0, 2.2, 0) : F, joy: f > 444 && f < 462,
    arms: { right: { target: reach(ballAt(f, MK, false, 0.85), F, 0.5), weight: seg(f, 396, 404) } } });
  lightAt(w, v3(0.2, 1.2, -0.3), { from: v3(-2, 4, 6), key: 0.85, fill: 0.85, rimA: 1.1 });
  const t = tween(l, 0, 119, E.inOutSine), p = v3(0.2, 1.45, 4.3).lerp(v3(0.15, 1.45, 4.0), t);
  return { cam: look(P3(p), [0.0, 0.88, -0.3], 46), bg: TWI, vig: 0.34, labels: [
    { at: onEye(w, 0, 1.9, 0.12), text: "LIGHT IN", color: "#fff4cc", k: seg(f, 374, 382) * (1 - seg(f, 408, 414)), dx: -20, dy: -150 },
    { at: F, text: "BOUNCED BACK", color: "#ffc23a", k: seg(f, 396, 404) * (1 - seg(f, 432, 438)), dx: -200, dy: -50 },
    { at: F, text: "A 2ND CHANCE", color: "#fff0b0", k: seg(f, 438, 446), dx: -200, dy: -50 },
  ], pills: [TOP(l, "BACK THROUGH THE RETINA", "#fff0b0", AT(400, 3), 9999, 30)] };
};

// 5 · SUMMER: GOLDEN. The bright Arctic summer: green moss, a low sun, the reindeer grazing beside Mike; then a match
// cut to the back of the eye, where the reflective layer shines gold. The iris stays brown.
const s5: ShotFn = (w, f, l) => {
  const tB = AT(524, 4);
  if (l < tB) {
    showOnly(w, ["mike", "deer", "tundra"]);
    w.tundra.setSeason(0); w.fog.color.set("#cfe2f0"); w.key.color.set("#ffe2a8");
    stand(w.deer.root, 0.5, -0.5, Math.PI + 0.35); w.deer.set(f, { head: -0.55 + 0.1 * Math.sin(f / 15), tail: 0.6 });
    const MK: V3 = [-0.85, 0, 0.4];
    poseMike(w, f, { at: MK, yaw: yawTo(MK, v3(0.5, 1, -0.5)), look: v3(0.9, 1.0, -0.5), joy: f > 496 && f < 512, arms: { right: { target: wave(ballAt(f, MK), l), weight: pulse(f, 494, 6, 16) } } });
    lightAt(w, v3(0, 1, -0.3), { from: v3(6, 2.2, 4), key: 1.25, fill: 1.0, rimA: 0.9, rimB: 0.8 });
    const p = v3(0.15, 1.4, 5.5).lerp(v3(0.1, 1.42, 5.2), tween(l, 0, tB, E.inOutSine));
    return { cam: look(P3(p), [-0.05, 0.8, -0.2], 46), bg: SUMMER, vig: 0.2, exposure: 1.05, pills: [TOP(l, "BRIGHT ARCTIC SUMMER", "#ffd34a", 4, 9999, 32)] };
  }
  const u = l - tB;
  showOnly(w, ["tundra", "eye0"]);
  w.tundra.setSeason(0); w.fog.color.set("#cfe2f0"); w.key.color.set("#ffe2a8");
  const e = eyeAt(w, 0, v3(0.1, 1.35, 0), 0.74, 0.12 - 0.12 * tween(u, 0, len5 - tB, E.inOutSine));
  e.setTap(GOLD, 0.5 + 0.9 * seg(f, 558, 566) + 0.5 * pulse(f, 563, 4, 20)); e.rays(1, tween(f, 540, 560, E.outCubic), f); e.dots((i) => 0.25 * Math.exp(-(((i - 7) / 3.2) ** 2)));
  lightAt(w, v3(0, 1.3, 0), { from: v3(3, 3, 6), key: 1.1, fill: 1.0, rimA: 0.8 });
  const p = v3(-0.1, 1.4, 3.9).lerp(v3(0.0, 1.4, 3.6), tween(u, 0, len5 - tB, E.inOutSine));
  return { cam: look(P3(p), [0.0, 0.92, 0], 46), bg: SUMMER, vig: 0.24, exposure: 1.0, labels: [
    { at: onEye(w, 0, -0.8, 0.48), text: "GOLDEN", color: "#ffc23a", k: seg(f, 562, 570), dx: 40, dy: -110 },
    { at: onEye(w, 0, 0.8, -0.3), text: "IRIS: STILL BROWN", color: "#e0b08a", k: seg(u, 8, 16), dx: -150, dy: 220 },
  ] };
};
const len5 = CUTS[5] - CUTS[4];

// 6 · WINTER: DEEP BLUE. A time-lapse: the tundra fills with snow (seasons, time-compressed); then two identical eye
// models under the same light: the summer layer gold, the winter layer deep blue; the camera slides between them.
const s6: ShotFn = (w, f, l, _c, len) => {
  const tB = AT(626, 5);
  if (l < tB) {
    showOnly(w, ["mike", "deer", "tundra", "flakes"]);
    const k = tween(f, 597, 622, E.inOutSine);
    w.tundra.setSeason(k); w.props.setFlakes(f, v3(0, 0, 1), seg(f, 602, 612)); w.fog.color.set(new THREE.Color("#cfe2f0").lerp(new THREE.Color("#5d5f9e"), k));
    w.key.color.set(new THREE.Color("#ffe2a8").lerp(new THREE.Color("#ffc9b8"), k));
    stand(w.deer.root, 0.5, -0.5, Math.PI + 0.35); w.deer.set(f, { head: -0.4 + 0.4 * k });
    const MK: V3 = [-0.85, 0, 0.4];
    poseMike(w, f, { at: MK, yaw: yawTo(MK, v3(0.5, 1, -0.5)) * (1 - k) + 0.3 * k, look: k < 0.5 ? v3(0.9, 1.0, -0.5) : v3(0, 2.5, 2), surprise: 0.6 * seg(f, 606, 614) });
    lightAt(w, v3(0, 1, -0.3), { from: v3(6, 2.2, 4).lerp(v3(-4, 3, 5), k), key: 1.25 - 0.3 * k, fill: 1.0 - 0.15 * k, rimA: 0.9 + 0.4 * k, rimB: 0.8 + 0.4 * k });
    const p = v3(0.1, 1.5, 5.8).lerp(v3(0.1, 1.6, 6.5), tween(l, 0, tB, E.inOutSine));
    return { cam: look(P3(p), [-0.05, 0.85, -0.2], 46), bg: lerpSky(SUMMER, TWI, k), vig: 0.2 + 0.1 * k, exposure: 1.05 - 0.05 * k, pills: [TOP(l, "MONTHS PASS...", "#b9b0ff", 2, 9999, 32)] };
  }
  const u = l - tB;
  showOnly(w, ["tundra", "flakes", "eye0", "eye1"]);
  twilight(w, f, v3(0, 0, 1), 0.5);
  const e0 = eyeAt(w, 0, v3(-0.56, 1.3, 0), 0.42, 0.1), e1 = eyeAt(w, 1, v3(0.56, 1.3, 0), 0.42, -0.1);
  const kb = tween(f, 648, 660, E.inOutSine);
  e0.setTap(GOLD, 0.7); e0.rays(1, 1, f); e1.setTap(GOLD.clone().lerp(BLUE, kb), 0.7 + 0.6 * pulse(f, 658, 4, 16)); e1.rays(1, 1, f);
  lightAt(w, v3(0, 1.3, 0), { from: v3(0, 4, 6), key: 0.9, fill: 0.9, rimA: 1.0, rimB: 1.0 });
  const p = v3(-0.35, 1.38, 3.55).lerp(v3(0.3, 1.38, 3.55), tween(u, 0, len - tB, E.inOutSine));
  return { cam: look(P3(p), [p.x * 0.6, 0.95, 0], 46), bg: TWI, vig: 0.32, labels: [
    { at: onEye(w, 0, 0, -0.9), text: "SUMMER", color: "#ffc23a", k: seg(u, 3, 9), dx: 0, dy: 120 },
    { at: onEye(w, 1, 0, -0.9), text: "WINTER", color: "#5b9cff", k: seg(f, 650, 658), dx: 0, dy: 120 },
  ], pills: [TOP(l, "THE SAME LAYER", "#8fc4ff", AT(626, 5), 9999, 32)] };
};

// 7 · TINY FIBRES CHANGE. Schematic, magnified: parallel collagen fibres, summer (wider spacing, gold reflection) above
// winter; the winter fibres squeeze closer on "pack closer", and its reflection is blue. Same scale; not measured data.
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "fib0", "fib1", "sparkles"]);
  const k0 = tween(f, 688, 698, E.outBack), k1 = tween(f, 698, 708, E.outBack);
  w.fib[0].root.position.set(-0.15, 2.2, 0); w.fib[0].root.scale.setScalar(Math.max(1e-3, 0.85 * k0));
  w.fib[1].root.position.set(-0.15, 0.9, 0); w.fib[1].root.scale.setScalar(Math.max(1e-3, 0.85 * k1));
  const sq = 2 - tween(f, 751, 772, E.inOutCubic);
  w.fib[0].set(tween(f, 708, 732, E.inOutSine), f); w.fib[1].set(tween(f, 770, 792, E.inOutSine), f, sq);
  const MK: V3 = [0.85, 0.15, 0.6], tgt = f < 748 ? v3(-0.15, 2.2, 0) : v3(-0.15, 0.9, 0);
  poseMike(w, f, { at: MK, scale: 0.5, float: true, yaw: yawTo(MK, v3(-0.1, 1, 0)), look: tgt, surprise: 0.5 * pulse(f, 770, 4, 16), arms: { right: { target: reach(ballAt(f, MK, true, 0.5), tgt, 0.35), weight: seg(f, 714, 722) } } });
  if (f > 772 && f < 795) sparkle(w, f, v3(-0.15, 0.9, 0.2), 0.6, 10, 7, 0.2);
  lightAt(w, v3(0, 1.4, 0), { from: v3(-2, 4, 6), key: 0.9, fill: 0.9, rimA: 1.0 });
  const p = v3(0.05, 1.6, 5.0).lerp(v3(0.05, 1.6, 4.8), tween(l, 0, 119, E.inOutSine));
  return { cam: look(P3(p), [0.05, 1.12, 0], 46), bg: MICRO, vig: 0.3, labels: [
    { at: v3(-0.15, 1.72, 0.1), text: "SUMMER: WIDER", color: "#ffc23a", k: seg(f, 696, 704), dx: 0, dy: 0 },
    { at: v3(-0.15, 0.42, 0.1), text: "WINTER: CLOSER", color: "#5b9cff", k: seg(f, 756, 764), dx: 0, dy: 0 },
  ] };
};

// 8 · MORE LIGHT SENSITIVITY. Two illustrative dim twilight views of one snowfield: the less sensitive one barely shows
// a distant reindeer walking; the more sensitive one shows it clearly, but softer. Mike gestures between them.
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "views", "tundra", "flakes"]);
  twilight(w, f, v3(0, 0, 1), 0.5);
  w.views.root.position.set(0, 0.05, -0.2); w.views.set(0.1 + 0.8 * tween(l, 0, 119, E.linear));
  const MK: V3 = [0, 0, 0.75], R = v3(0.62, 1.1, -0.2), L = v3(-0.62, 1.1, -0.2), tgt = f < 830 ? L : R;
  poseMike(w, f, { at: MK, scale: 0.7, yaw: f < 830 ? -0.35 : 0.35, look: tgt, joy: f > 846 && f < 866,
    arms: f < 830 ? { left: { target: reach(ballAt(f, MK, false, 0.7), L, 0.4), weight: seg(f, 812, 820) } } : { right: { target: reach(ballAt(f, MK, false, 0.7), R, 0.4), weight: seg(f, 832, 840) } } });
  lightAt(w, v3(0, 1, -0.2), { from: v3(-2, 4, 6), key: 0.9, fill: 0.9, rimA: 1.1 });
  const p = v3(0, 1.3, 3.9).lerp(v3(0, 1.3, 3.65), tween(l, 0, 119, E.inOutSine));
  return { cam: look(P3(p), [0, 0.78, -0.2], 46), bg: TWI, vig: 0.32, labels: [
    { at: v3(-0.62, 1.72, -0.2), text: "LESS SENSITIVE", color: "#ffc23a", k: seg(f, 812, 820), dx: -20, dy: -60 },
    { at: v3(0.62, 1.72, -0.2), text: "MORE SENSITIVE", color: "#5b9cff", k: seg(f, 837, 845), dx: 20, dy: -60 },
    { at: w.views.sils[1].getWorldPosition(v3(0, 0, 0)), text: "BUT SOFTER", color: "#fff0b0", k: seg(f, 880, 888), dx: 0, dy: 170 },
  ] };
};

// 9 · A WINTER SURVIVAL ADVANTAGE. Telephoto: the reindeer, head down in the snow, calmly raises its head as a distant
// wolf silhouette walks across the far snowfield (keeps its distance; no chase). Mike in the foreground looks too.
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "deer", "wolf", "tundra", "flakes"]);
  twilight(w, f, v3(0, 0, 0), 0.8);
  stand(w.deer.root, 1.6, 0, Math.PI - 0.45); w.deer.set(f, { head: -0.55 + 0.75 * tween(f, 950, 970, E.inOutSine), turn: -0.2 * seg(f, 960, 980), ear: 1 });
  const wx = -10 + 0.045 * (f - 918); stand(w.wolf.root, wx, -16, 0, 1.15); w.wolf.set(f, 1);
  const MK: V3 = [0.9, 0, 2.5];
  poseMike(w, f, { at: MK, yaw: yawTo(MK, v3(wx, 0.5, -16)) * seg(f, 958, 972) + yawTo(MK, v3(1.6, 1, 0)) * (1 - seg(f, 958, 972)), look: f < 960 ? v3(1.6, 1.4, 0) : v3(wx, 0.6, -16), surprise: 0.5 * pulse(f, 964, 4, 18) });
  lightAt(w, v3(0, 1, -4), { from: v3(6, 3, -6), key: 0.75, fill: 0.7, rimA: 1.3, rimB: 1.4 });
  const t = tween(l, 0, 119, E.inOutSine), p = v3(2.9, 1.5, 8.8).lerp(v3(2.7, 1.5, 8.8), t), c = v3(0.0, 0.75, -3).lerp(v3(-0.8, 0.65, -4.5), t);
  return { cam: look(P3(p), P3(c), 34), bg: lerpSky(TWI, BLUEHOUR, 0.4), vig: 0.36, exposure: 0.95, labels: [
    { at: v3(wx + 0.4, groundH(wx, -16) + 1.1, -16), text: "A DISTANT WOLF", color: "#b9b0ff", k: seg(f, 966, 974), dx: 0, dy: -150 },
  ], pills: [TOP(l, "SPOTTING MOVEMENT", "#8fc4ff", AT(960, 8), 9999, 32)] };
};

// 10 · NATURE'S WINTER MODE. Mike beside the reindeer holds up two small eye models, gold and blue; he waves on
// "Follow", and the camera pulls back to a hero wide of the snowy twilight with the herd beyond.
const s10: ShotFn = (w, f, l, _c, len) => {
  showOnly(w, ["mike", "deer", "herd", "tundra", "flakes", "eye0", "eye1", "sparkles"]);
  twilight(w, f, v3(0, 0, 1));
  stand(w.deer.root, 0.6, -0.5, Math.PI + 0.4); w.deer.set(f, { head: 0.05, turn: 0.2, tail: 0.5 });
  w.herd.forEach((d, j) => { stand(d.root, -4 + 2.6 * j + 0.012 * (f - 1037), -9 - 1.3 * (j % 2), 0.05, 0.92); d.set(f + j * 9, { walk: 1, head: -0.15 }); });
  const MK: V3 = [-0.75, 0, 0.4], ball = ballAt(f, MK), wv = tween(f, 1104, 1114, E.outBack) * (1 - tween(f, 1190, 1204, E.inOutSine));
  const ke = tween(l, 2, 12, E.outBack), PL = ball.clone().add(v3(-0.42, 0.32, 0.25)), PR = ball.clone().add(v3(0.42, 0.32 + 0.12 * wv, 0.25));
  const e0 = eyeAt(w, 0, PL.clone().add(v3(0, 0.12, 0)), Math.max(1e-3, 0.15 * ke), 0.2 * Math.sin(f / 30)); e0.setTap(GOLD, 0.8); e0.rays(1, 1, f);
  const e1 = eyeAt(w, 1, PR.clone().add(v3(0, 0.12, 0)), Math.max(1e-3, 0.15 * ke), -0.2 * Math.sin(f / 30)); e1.setTap(BLUE, 0.8 + 0.6 * pulse(f, 1090, 4, 20)); e1.rays(1, 1, f);
  poseMike(w, f, { at: MK, yaw: 0.15, look: f < 1076 ? v3(0.95, 1.6, -0.4) : v3(0, 1.2, 6), joy: f > 1088,
    arms: { left: { target: PL, weight: seg(l, 0, 8) }, right: { target: wv > 0.01 ? wave(ball, l).lerp(PR, 0.3) : PR, weight: seg(l, 0, 8) } } });
  if (f > 1088 && f < 1120) sparkle(w, f, v3(-0.75, 1.3, 0.5), 0.7, 14, 10, 0.3);
  if (f > 1150) sparkle(w, f, v3(0, 1.6, -0.3), 1.4, 16, 11, 0.32);
  lightAt(w, v3(0, 1, -0.3), { from: v3(-4, 3, 5), key: 0.95, fill: 0.9, rimA: 1.3, rimB: 1.2 });
  const t = tween(l, 10, len - 8, E.inOutCubic), p = v3(-0.05, 1.6, 5.5).lerp(v3(0.2, 2.2, 8.8), t), c = v3(-0.05, 0.8, -0.3).lerp(v3(0.0, 1.0, -2.5), t);
  return { cam: look(P3(p), P3(c), 46), bg: TWI, vig: 0.3, labels: [
    { at: w.deer.nose.getWorldPosition(v3(0, 0, 0)), text: "NO GLOWING NOSE", color: "#b9b0ff", k: seg(f, 1050, 1058) * (1 - seg(f, 1078, 1084)), dx: 30, dy: -260 },
  ], pills: [TOP(l, "REAL SCIENCE, NOT MAGIC", "#8fc4ff", AT(1086, 9), 9999, 30)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = reindeerScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 20, kind: "pop", label: "eye model" },
  { frame: 52, kind: "chime", variant: "glint", label: "winter mode" },
  { frame: 200, kind: "chime", variant: "sparkle", label: "blue twilight" },
  { frame: 321, kind: "chime", variant: "glint", label: "tapetum" },
  { frame: 392, kind: "pop", label: "bounce" },
  { frame: 438, kind: "chime", variant: "sparkle", label: "second chance" },
  { frame: 524, kind: "whoosh", variant: "soft", label: "match cut" },
  { frame: 563, kind: "chime", variant: "glint", label: "golden" },
  { frame: 600, kind: "whoosh", variant: "soft", label: "seasons" },
  { frame: 658, kind: "chime", variant: "sparkle", label: "deep blue" },
  { frame: 770, kind: "pop", label: "fibres closer" },
  { frame: 837, kind: "pop", label: "more sensitive" },
  { frame: 964, kind: "chime", variant: "glint", label: "spot" },
  { frame: 1090, kind: "chime", variant: "sparkle", label: "real" },
  { frame: 1108, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const reindeer: Film = {
  meta: { title: "Reindeer Eyes Change Colour in Winter!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "mystery twilight mirror bounce summer winter fibres sensitivity predators finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
