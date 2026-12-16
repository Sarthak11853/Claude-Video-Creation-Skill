// NO SPACESUIT?! A ~44 s vertical (9:16) 3D cartoon explainer about tardigrades and space, narrated.
//
// Story in three sentences:
//   Setup:          Mike floats above the Earth beside a specimen chamber: a tiny creature inside can survive space
//                   without a space suit.
//   Transformation: the tardigrade (a water bear, eight stubby legs) lives in damp moss; when the water disappears it
//                   curls into a dormant tun and its metabolism slows dramatically; in 2007 dried tardigrades spent
//                   ten days exposed to space in low Earth orbit, and back on Earth some revived.
//   Payoff:         intense ultraviolet light killed many, so they are not invincible; in a science museum Mike waves
//                   beside a cheerful model water bear: tiny body, incredible survival skills.
// The token: the water bear itself, walking (2, 3, 8, 10), curled into a tun (4, 5, 6, 7, 9).
//
// Honesty: the magnified insets, the cutaway "activity" particles, the time-lapses and the ultraviolet beam are
// illustrations (pills say so); the research capsule is stylised and carries no markings or agency logos. The water
// bear always has exactly eight legs.
//
// Clock: the narration (Kokoro, voice af_heart; films/tardi/narration.json, baked in tardiVoice.ts) is measured
// first; every cut sits on the ~106 bpm grid (a beat = 17 frames) just before its
// line, and each event lands on the word that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./tardiVoice";
import { tardiScore } from "./tardiScore";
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
import { buildWorld, showOnly, setTardi, type Tardi, type World, type Name } from "./tardiWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks ~104)
const T = VOICE.timing;
const N = 76 * BEAT;                                                             // 19 bars (1292): the voice (1241) up to the bar
const CUTS = [0, 7, 15, 20, 27, 35, 43, 49, 57, 65].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["NO SPACESUIT?!", "MEET THE WATER BEAR", "TINY SURVIVOR", "SURVIVAL MODE", "LIFE ON PAUSE", "SPACE EXPERIMENT", "10 DAYS IN SPACE", "THEY SURVIVED!", "NOT INVINCIBLE", "NATURE IS AMAZING"];
const TITLE_ACCENT = ["#7fe7ff", "#ffd34a", "#5fe39a", "#ffb347", "#ffd34a", "#7fe7ff", "#ffd34a", "#5fe39a", "#c9a0ff", "#5fe39a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const SPACE: Sky = { top: "#010207", mid: "#04060e", low: "#0a0d18" };
const LAB: Sky = { top: "#cfeae6", mid: "#dff2ee", low: "#e8f4f2" };
const MOSS: Sky = { top: "#2f6b4a", mid: "#5c9a5e", low: "#9cc79a" };
const DARK: Sky = { top: "#0b1e26", mid: "#10303a", low: "#0a1a20" };
const MUSEUM: Sky = { top: "#1d2a4a", mid: "#2e4a7a", low: "#3a5a8a" };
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
const thousands = (n: number) => { const s = String(Math.round(n)); return s.length > 3 ? `${s.slice(0, -3)},${s.slice(-3)}` : s; };

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hash = (a: number, b: number, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number; helmet?: boolean; walk?: { dist: number; moving: number } };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.visible = true; w.props.helmet.visible = o.helmet ?? false;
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
type RingSet = { at: THREE.Vector3; q?: THREE.Quaternion; starts: number[]; speed: number; life: number; color?: string; max?: number; opacity?: number };
const ringsAt = (w: World, l: number, o: RingSet) => {
  const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  w.props.rings.forEach((m, i) => {
    const s0 = o.starts[i], mat = m.material as THREE.MeshBasicMaterial;
    if (s0 === undefined || l < s0) { mat.opacity = 0; m.scale.setScalar(0.001); return; }
    const t = l - s0, u = t / o.life; m.visible = true; m.position.copy(o.at); m.quaternion.copy(o.q ?? flat);
    m.scale.setScalar(Math.max(0.001, Math.min(o.max ?? 99, 0.05 + t * o.speed))); mat.color.set(o.color ?? "#ffd36a"); mat.opacity = u < 1 ? (o.opacity ?? 0.7) * Math.min(1, t / 4) * (1 - u) : 0;
  });
};
const yawTo = (from: V3, to: THREE.Vector3) => Math.atan2(to.x - from[0], to.z - from[2]);
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const earthAt = (w: World, f: number, at: THREE.Vector3, scale: number) => { const e = w.props.earth; e.visible = true; e.position.copy(at); e.scale.setScalar(scale); e.rotation.set(-0.95, 2.2 + f * 0.0012, 0.1); };
/** a water bear walking along +x of its own frame: distance travelled drives the gait (feet never slide) */
const walkTardi = (t: Tardi, at: THREE.Vector3, yaw: number, scale: number, dist: number, o: { k?: number; walk?: number; dim?: number; breathe?: number } = {}) => {
  t.root.visible = true; t.root.position.copy(at); t.root.rotation.set(0, yaw, 0); t.root.scale.setScalar(scale);
  setTardi(t, { phase: dist / (0.36 * scale), walk: o.walk ?? 1, k: o.k ?? 0, dim: o.dim, breathe: o.breathe });
};
const fwd = (yaw: number) => v3(Math.cos(yaw), 0, -Math.sin(yaw));          // a tardigrade's head (+x) after a yaw

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; shake?: number; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "tardiWorld", (e) => buildWorld(e, st.renderer));
  const base = memo(env, "tardiBase", () => ({ leaf: w.moss.leafMat.color.clone() }));
  const cam = memo(env, "tardiCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const P = w.props;
  for (const o of [w.hero.root, w.bubble.root, w.chamber.root, w.craft.root, w.moss.root, w.lab.root, w.slide.root, w.uv.root, w.concept.root, w.museum.root, P.magnifier, P.earth]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  setTardi(w.hero, {}); setTardi(w.bubble.tardi, {}); w.uv.alive.forEach((t) => setTardi(t, {})); w.uv.dead.forEach((t) => setTardi(t, { k: 1, dim: 0.45 }));
  w.bubble.mound.visible = true; w.bubble.tardi.root.visible = true; w.bubble.tuns.visible = false;
  w.moss.leafMat.color.copy(base.leaf); w.moss.film.visible = false; w.moss.drops.forEach((d) => d.visible = true);
  w.moss.film.scale.set(1.6, 0.08, 1.05); w.moss.film.position.set(0, 0, 0); w.moss.filmMat.opacity = 0.42;
  w.craft.flame.visible = false; w.craft.lid.rotation.set(-1.9, 0, 0);
  w.slide.drop.visible = false; w.slide.puddle.visible = false; w.slide.pipette.position.set(0, 1.4, 0);
  w.concept.dots.count = 0;
  w.fog.near = 200; w.fog.far = 400;
  for (const m of P.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 400; cam.near = 0.05;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  const sh = out.shake ?? 0, cs = sh ? { ...out.cam, pos: [out.cam.pos[0] + Math.sin(f * 2.3) * 0.02 * sh, out.cam.pos[1] + Math.sin(f * 3.1 + 1) * 0.015 * sh, out.cam.pos[2]] as V3 } : out.cam;
  place(cam, { ...cs, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion));
    if (o.userData.back) { const lc = o.parent.worldToLocal(cam.position.clone()).normalize(); o.position.copy(lc).multiplyScalar(-o.userData.back); } } });
  sky(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.3, "#000006");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.pills) pills(ctx, env, out.pills);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};
const spaceLight = (w: World, focus: THREE.Vector3) => lightAt(w, focus, { from: focus.clone().add(v3(6, 3, 4)), rimA: 1.3, fill: 0.55 });

// 1 · NO SPACESUIT?! Mike floats in his bubble helmet beside a transparent specimen chamber high above the Earth; on
// "creature" a magnifying bubble opens with a plump eight-legged water bear inside; on "space suit" Mike gasps.
const M1: V3 = [-0.62, 0.05, 0.25], C1 = v3(0.62, -0.3, -0.1), B1 = v3(0.62, 1.32, -0.1);
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "stars", "earth", "chamber", "bubble", "sparkles"]);
  earthAt(w, f, v3(0, -27, -34), 22);
  const ch = w.chamber.root; ch.position.copy(C1); ch.position.y += Math.sin(f / 23) * 0.03; ch.rotation.set(0.08, f * 0.004, 0.05);
  const open = tween(l, AT(22, 0), AT(22, 0) + 14, E.outBack), bb = w.bubble;
  bb.root.position.copy(B1).add(v3(0, Math.sin(f / 19) * 0.03, 0)); bb.root.scale.setScalar(Math.max(0.001, 0.62 * open));
  walkTardi(bb.tardi, v3(-0.35 + 0.5 * Math.sin(l / 50), -0.44, 0.05), 0.35, 0.5, l * 0.012);
  const ball = ballAt(f, M1, true, 0.9), gasp = seg(l, AT(102, 0), AT(102, 0) + 6);
  poseMike(w, f, { at: M1, scale: 0.9, float: true, helmet: true, yaw: 0.45, look: l < AT(22, 0) ? v3(0, 0.6, 4) : B1, surprise: gasp + 0.3 * seg(l, AT(22, 0), AT(22, 0) + 6) * (1 - seg(l, 50, 60)), joy: l > 50 && l < AT(100, 0),
    arms: { right: { target: reach(ball, B1, 0.45), weight: tween(l, AT(22, 0) + 4, AT(22, 0) + 12, E.outBack) * (1 - tween(l, AT(98, 0), AT(102, 0), E.inOutSine)) }, ...(gasp > 0 ? { left: { target: ball.clone().add(v3(-0.25, 0.2, 0.3)), weight: gasp } } : {}) } });
  if (open > 0.5 && l < AT(22, 0) + 30) sparkle(w, f, B1, 0.7, 10, 3, 0.4);
  w.props.stars.visible = true;
  spaceLight(w, v3(0, 0.4, 0));
  const t = tween(l, 0, len, E.inOutCubic);
  return { cam: look([0.15, 0.7 - 0.1 * t, 5.6 - 1.7 * t], [0.0, 0.55, 0], 46), bg: SPACE, labels: [
    { at: bb.root.position.clone().add(v3(-0.2, -0.3, 0.3)), text: "WATER BEAR", color: "#ffd34a", k: seg(l, AT(40, 0), AT(40, 0) + 8) * (1 - seg(l, AT(95, 0), AT(100, 0))), dx: -200, dy: 60 },
  ], pills: [TOP(l, "MAGNIFIED · ILLUSTRATION", "#7fe7ff", AT(28, 0), AT(98, 0))] };
};

// 2 · MEET THE WATER BEAR. A bright lab: Mike peers into a microscope; on "tardigrade" a magnified bubble rises from
// the stage with the water bear walking over moss, and the camera zooms in to it.
const M2: V3 = [0.8, 0, 0.05], B2 = v3(0.05, 1.72, 0.05);
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "room", "scope", "bubble", "sparkles"]);
  const L = w.lab; L.lamp.scale.setScalar(0.9 + 0.1 * Math.sin(f / 5));
  const open = tween(l, AT(147, 1), AT(147, 1) + 16, E.outBack), bb = w.bubble;
  bb.root.position.copy(B2).add(v3(0, -0.5 * (1 - Math.min(1, open)) + Math.sin(f / 19) * 0.02, 0)); bb.root.scale.setScalar(Math.max(0.001, 0.5 * open));
  walkTardi(bb.tardi, v3(-0.4 + 0.008 * l, -0.44, 0.05), 0.15, 0.5, l * 0.008);
  const peer = 1 - tween(l, AT(140, 1), AT(150, 1), E.inOutSine), eye = L.eyepiece;
  poseMike(w, f, { at: M2, scale: 0.92, yaw: -Math.PI / 2 + 0.55 * (1 - peer), lean: 0.22 * peer, lift: -0.04 * peer, look: peer > 0.5 ? eye : B2, surprise: 0.4 * seg(l, AT(147, 1), AT(147, 1) + 6), joy: l > AT(177, 1),
    arms: { left: { target: v3(0.32, 0.55, 0.15), weight: 0.8 * peer }, right: { target: reach(ballAt(f, M2, false, 0.92), B2, 0.42), weight: tween(l, AT(160, 1), AT(170, 1), E.outBack) } } });
  if (open > 0.4 && l < AT(147, 1) + 40) sparkle(w, f, B2, 0.55, 10, 5, 0.35);
  lightAt(w, v3(0, 0.8, 0), { from: v3(3, 6, 5), fill: 1.2, key: 0.9 });
  const z = tween(l, AT(150, 1), len, E.inOutCubic), p0 = v3(1.25, 1.15, 3.4), p1 = v3(0.4, 1.78, 1.65), t0 = v3(0.3, 0.75, 0), t1 = v3(0.08, 1.62, 0.05);
  return { cam: look(p0.lerp(p1, z).toArray() as V3, t0.lerp(t1, z).toArray() as V3, 46), bg: LAB, vig: 0.22, labels: [
    { at: B2.clone().add(v3(0.0, 0.5, 0)), text: "TARDIGRADE", color: "#ffd34a", k: seg(l, AT(150, 1), AT(150, 1) + 8) * (1 - seg(l, AT(209, 1), AT(214, 1))), dx: -200, dy: 60 },
  ], pills: [TOP(l, "LAB MICROSCOPE", "#7fe7ff", 6, AT(147, 1)), TOP(l, "USUALLY ABOUT 0.5 MM LONG", "#ffd34a", AT(217, 1))] };
};

// 3 · TINY SURVIVOR. Microscopic scale: Mike on a broad moss leaf among giant water droplets; the water bear walks
// past on its eight stubby legs. Tracking camera.
const M3: V3 = [0.55, 0, 0.5];
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "moss", "hero", "sparkles"]);
  const d = 0.011 * l, x = -1.8 + d, H = v3(x, 0.0, 0.05);
  walkTardi(w.hero, H, 0.05, 1, d);
  poseMike(w, f, { at: M3, scale: 0.85, yaw: -0.55, look: H.clone().add(v3(0.6, 0.4, 0)), joy: l > AT(275, 2), surprise: 0.3 * seg(l, AT(268, 2), AT(268, 2) + 6),
    arms: { left: { target: reach(ballAt(f, M3, false, 0.85), H.clone().add(v3(0.5, 0.4, 0)), 0.42), weight: tween(l, AT(275, 2), AT(275, 2) + 8, E.outBack) * (1 - tween(l, 70, 80, E.inOutSine)) } } });
  sparkle(w, f, v3(0.5, 1.6, -1.5), 3.0, 12, 7, 0.4);
  lightAt(w, v3(0, 0.4, 0), { from: v3(4, 7, 5), fill: 1.0 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([x + 1.6, 1.15, 5.0], [x + 1.2, 0.5, 0], 46), bg: MOSS, vig: 0.3, labels: [
    { at: w.hero.root.localToWorld(v3(0.2, 0.85, 0)), text: "WATER BEAR", color: "#ffd34a", k: seg(l, AT(268, 2), AT(268, 2) + 8) * (1 - seg(l, AT(299, 2) - 4, AT(299, 2))), dx: -40, dy: -200 },
    { at: v3(x - 0.6 + 0 * t, 1.6, -2.2), text: "DAMP MOSS", color: "#5fe39a", k: seg(l, AT(299, 2), AT(299, 2) + 8), dx: 40, dy: -160 },
  ], pills: [TOP(l, "MAGNIFIED · ILLUSTRATION", "#5fe39a", 8)] };
};

// 4 · SURVIVAL MODE. The water film around the water bear dries away (on "disappears"); it pulls in its eight legs and
// curls into a barrel-shaped tun (on "curl", done by "tun"); Mike watches. Time-lapse; macro orbit.
const M4: V3 = [0.95, 0, 0.55];
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "moss", "hero", "rings", "sparkles"]);
  const dry = tween(l, AT(362, 3), AT(362, 3) + 40, E.inOutSine), k = tween(l, AT(400, 3), AT(434, 3), E.inOutSine);
  const H = v3(0, 0, 0); walkTardi(w.hero, H, 0.35, 1, l * 0.004, { k, walk: 0.6 * (1 - dry) + 0.2 });
  const F = w.moss.film; F.visible = dry < 0.99; F.scale.set(1.6 * (1 - 0.8 * dry), 0.08 * (1 - 0.6 * dry), 1.05 * (1 - 0.8 * dry)); w.moss.filmMat.opacity = 0.42 * (1 - dry);
  w.moss.drops.forEach((dr, i) => { if (i < 5) dr.visible = dry < 0.6 + i * 0.08; });
  w.moss.leafMat.color.lerp(new THREE.Color("#d8c070"), 0.45 * dry);
  ringsAt(w, l, { at: v3(0, 0.03, 0), starts: [AT(436, 3), AT(436, 3) + 6], speed: 0.05, life: 16, color: "#ffd36a", opacity: 0.5 });
  if (l > AT(436, 3)) sparkle(w, f, v3(0, 0.45, 0), 0.5, 6, 9, 0.3);
  poseMike(w, f, { at: M4, scale: 0.7, yaw: -0.8, look: v3(0, 0.35, 0), surprise: 0.5 * seg(l, AT(400, 3), AT(400, 3) + 6) * (1 - seg(l, AT(436, 3), AT(436, 3) + 8)), joy: l > AT(436, 3) + 4 });
  lightAt(w, v3(0, 0.3, 0), { from: v3(4, 7, 5), fill: 1.0 });
  const t = tween(l, 0, len, E.inOutSine), a = 0.95 - 0.75 * t, R = 3.2;
  return { cam: look([Math.sin(a) * R + 0.2, 1.15, Math.cos(a) * R], [0.4, 0.35, 0.2], 46), bg: MOSS, vig: 0.3, labels: [
    { at: v3(0, 0.15, 0.9), text: "WATER DRYING UP", color: "#7fe7ff", k: seg(l, AT(362, 3), AT(362, 3) + 8) * (1 - seg(l, AT(400, 3) - 4, AT(400, 3))), dx: -60, dy: -330 },
    { at: v3(0, 0.62, 0), text: "TUN", color: "#ffb347", k: seg(l, AT(436, 3), AT(436, 3) + 6), dx: -30, dy: -240 },
  ], pills: [TOP(l, "TIME-LAPSE · ILLUSTRATION", "#ffb347", 6)] };
};

// 5 · LIFE ON PAUSE. A conceptual, translucent tun: inside, glowing specks of activity slow and dim almost to darkness
// (on "slows dramatically"); Mike examines it. An illustration, not anatomy. Slow dolly in.
const C5 = v3(0, 0.95, 0), M5: V3 = [1.15, 0.35, 0.85];
const activity = (l: number) => 1 - 0.93 * E.inOutSine(seg(l, AT(482, 4) - 4, AT(496, 4) + 30));
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "concept", "sparkles"]);
  const C = w.concept; C.root.position.copy(C5); C.root.rotation.set(0.05, -0.35 + 0.002 * l, 0.06);
  let tau = 0; for (let i = 0; i < l; i++) tau += activity(i);
  const A = activity(l), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  C.dots.count = C.seeds.length;
  C.seeds.forEach(([a, b, c, d], i) => { const p = v3((a - 0.5) * 1.2, (b - 0.5) * 0.85, (c - 0.5) * 0.95), sp = 0.08 + 0.1 * d;
    p.add(v3(Math.sin(tau * sp + i) * 0.12, Math.cos(tau * sp * 1.3 + i * 2) * 0.09, Math.sin(tau * sp * 0.7 + i * 3) * 0.1));
    const s = (0.35 + 0.9 * A) * (0.6 + 0.4 * Math.sin(tau * 0.2 + i)) * (A > 0.2 || i % 4 === 0 ? 1 : 0.25 + 0.6 * A); m4.compose(p, q, v3(s, s, s)); C.dots.setMatrixAt(i, m4); });
  C.dots.instanceMatrix.needsUpdate = true; (C.dots.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.7 * A;
  C.shellMat.color.set("#e8c898").lerp(new THREE.Color("#a6814f"), 0.6 * seg(l, AT(555, 4), AT(573, 4) + 10));
  const ball = ballAt(f, M5, true, 0.75);
  poseMike(w, f, { at: M5, scale: 0.75, float: true, yaw: -0.75, look: C5, surprise: 0.35 * seg(l, AT(496, 4), AT(496, 4) + 6),
    arms: { left: { target: reach(ball, C5, 0.38), weight: tween(l, AT(465, 4), AT(465, 4) + 8, E.outBack) * (1 - tween(l, AT(529, 4), AT(537, 4), E.inOutSine)) } } });
  lightAt(w, C5, { from: v3(4, 6, 5), fill: 0.7, rimA: 1.4 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.65, 1.25 - 0.1 * t, 5.0 - 1.5 * t], [0.45, 0.95, 0], 46), bg: DARK, vig: 0.4, labels: [
    { at: C5.clone().add(v3(-0.3, 0.6, 0)), text: A > 0.5 ? "METABOLISM" : "METABOLISM: VERY LOW", color: "#ffd34a", k: seg(l, AT(465, 4), AT(465, 4) + 8), dx: 90, dy: -140 },
  ], pills: [TOP(l, "CONCEPT · ILLUSTRATION", "#ffd34a", 6, AT(544, 4)), TOP(l, "SURVIVES DRYING OUT", "#ffb347", AT(555, 4))] };
};

// 6 · SPACE EXPERIMENT. A stylised, unmarked research capsule rises over the Earth on a soft thruster glow; the camera
// cranes up and around to its open external tray of dried tuns; Mike floats beside it. "2007" is pinned.
const M6: V3 = [1.2, -0.25, 1.5];
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "stars", "earth", "craft", "sparkles"]);
  earthAt(w, f, v3(0, -38, -28), 30);
  const rise = tween(l, 0, 70, E.outCubic), K = w.craft;
  K.root.position.set(0, -3.2 + 3.2 * rise, 0); K.root.rotation.set(0, -0.5 + 0.35 * rise, 0.05 * (1 - rise));
  K.flame.visible = rise < 0.97; K.flame.scale.set(1, 0.4 + 0.8 * (1 - rise), 1); (K.flame.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - rise);
  K.lid.rotation.x = -0.2 - 1.7 * tween(l, 50, 70, E.inOutSine);
  K.root.updateMatrixWorld(true);
  const tray = K.tray.localToWorld(v3(0, 0.1, 0));
  const ball = ballAt(f, M6, true, 0.5);
  poseMike(w, f, { at: M6, scale: 0.5, float: true, helmet: true, yaw: 0.1, look: l < 60 ? wp(K.root).add(v3(0, 0.6, 0)) : tray, joy: l > AT(685, 5),
    arms: { right: { target: reach(ball, tray, 0.25), weight: tween(l, AT(674, 5), AT(674, 5) + 8, E.outBack) } } });
  if (l > AT(674, 5)) sparkle(w, f, tray, 0.35, 6, 11, 0.25);
  w.props.stars.visible = true;
  spaceLight(w, v3(0, 0.3, 0));
  const c = tween(l, 0, len, E.inOutCubic), p0 = v3(1.6, -3.0, 6.6), p1 = v3(1.9, 0.75, 2.95), t0 = v3(0, -2.2, 0), t1 = v3(0.35, 0.15, 0.7);
  return { cam: look(p0.lerp(p1, c).toArray() as V3, t0.lerp(t1, c).toArray() as V3, 46), bg: SPACE, far: 400, labels: [
    { at: tray, text: "DRIED TARDIGRADES", color: "#ffb347", k: seg(l, AT(674, 5), AT(674, 5) + 8), dx: -60, dy: -260 },
  ], pills: [{ x: 0.5, y: 0.255, text: "2007 · UNCREWED RESEARCH CAPSULE", color: "#7fe7ff", k: seg(l, AT(611, 5), AT(611, 5) + 8) * (1 - seg(l, AT(704, 5) - 4, AT(704, 5))), px: 30 }, TOP(l, "LOW EARTH ORBIT", "#7fe7ff", AT(704, 5))] };
};

// 7 · 10 DAYS IN SPACE. The open tray in orbit, sunlight glinting; a magnified bubble shows the dormant tuns; a day
// counter runs from 1 to 10. Slow orbital tracking.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "stars", "earth", "craft", "bubble", "sparkles"]);
  earthAt(w, f, v3(0, -36, -26), 30);
  const K = w.craft; K.root.rotation.set(0, -0.15 + 0.0015 * l, 0); K.lid.rotation.x = -1.9; K.root.updateMatrixWorld(true);
  const tray = K.tray.localToWorld(v3(0, 0.1, 0)), bb = w.bubble, BP = tray.clone().add(v3(0.0, 0.65, 0.3));
  bb.root.position.copy(BP); bb.root.scale.setScalar(0.42 * tween(l, 4, 18, E.outBack) || 0.001); bb.mound.visible = false; bb.tardi.root.visible = false; bb.tuns.visible = true; bb.tuns.rotation.set(0.2, l * 0.01, 0);
  sparkle(w, f, tray.clone().add(v3(0.2, 0.08, 0)), 0.45, 6, 13, 0.45);
  const M7: V3 = [tray.x + 0.95, tray.y + 0.05, tray.z + 0.5];
  poseMike(w, f, { at: M7, scale: 0.5, float: true, helmet: true, yaw: -0.6, look: l < 50 ? tray : BP, joy: l > 80 });
  w.props.stars.visible = true;
  spaceLight(w, tray);
  const t = tween(l, 0, len, E.inOutSine), a = 0.75 - 0.5 * t, R = 2.7, day = 1 + Math.floor(9.999 * seg(l, AT(743, 6), len - 8));
  return { cam: look([tray.x + 1.2 + 0.4 * Math.sin(a), tray.y + 1.3, tray.z + 2.0 + 0.3 * Math.cos(a)], [tray.x + 0.2, tray.y + 0.2, tray.z], 46), bg: SPACE, labels: [
    { at: BP.clone().add(v3(0.3, 0, 0)), text: "DORMANT TUNS", color: "#ffb347", k: seg(l, 18, 26), dx: 230, dy: -20 },
  ], pills: [{ x: 0.5, y: 0.255, text: `DAY ${day}`, color: "#ffd34a", k: seg(l, AT(743, 6), AT(743, 6) + 6), px: 40 }, { x: 0.5, y: 0.31, text: "VACUUM OF SPACE", color: "#7fe7ff", k: seg(l, AT(801, 6), AT(801, 6) + 8), px: 28 }] };
};

// 8 · THEY SURVIVED! Back in a lab, on a giant glass slide: a pipette drips water on a dried tun; it swells, pushes out
// its eight legs and walks away (on "survived"). Mike cheers. Time-lapse; macro push in.
const M8: V3 = [1.35, 0, 0.6];
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "slide", "hero", "rings", "sparkles"]);
  const S = w.slide, tGrow = AT(848, 7), tFall = tGrow + 9, tHit = tFall + 10;
  S.pipette.position.set(0.0, 1.35 + 0.1 * (1 - seg(l, 0, 14)), 0);
  if (l >= tGrow && l < tHit) { const g = seg(l, tGrow, tFall), fall = seg(l, tFall, tHit); S.drop.visible = true; S.drop.scale.setScalar(0.4 + 0.6 * g); S.drop.position.set(0, 1.25 - 1.0 * fall * fall - 0.15 * g, 0); }
  const wet = tween(l, tHit, tHit + 12, E.outCubic); S.puddle.visible = wet > 0; S.puddle.scale.set(1.5 * wet + 0.001, 0.1 * wet + 0.001, 1.1 * wet + 0.001); S.puddle.position.set(0.2, 0, 0);
  const k = 1 - tween(l, AT(871, 7), AT(895, 7), E.inOutSine), go = tween(l, AT(895, 7), AT(895, 7) + 14, E.inOutSine);
  const dist = Math.max(0, l - AT(895, 7)) * 0.009 * Math.min(1, go * 1.5);
  walkTardi(w.hero, v3(dist * Math.cos(0.3), 0, -dist * Math.sin(0.3)), 0.3, 1, dist, { k, walk: go, breathe: k < 1 && k > 0 ? Math.sin(l / 2) : 0 });
  ringsAt(w, l, { at: v3(0.1, 0.02, 0), starts: [tHit, tHit + 6, tHit + 12], speed: 0.06, life: 18, color: "#bfeaff", opacity: 0.6 });
  if (l > AT(879, 7)) sparkle(w, f, v3(0.3, 0.5, 0), 0.7, 10, 15, 0.35);
  poseMike(w, f, { at: M8, scale: 0.85, yaw: -0.6, look: v3(0.2, 0.35, 0), joy: l > AT(879, 7), lift: 0.06 * Math.max(0, Math.sin((l - AT(879, 7)) / 3.5)) * seg(l, AT(879, 7), AT(879, 7) + 4) * (1 - seg(l, AT(879, 7) + 20, AT(879, 7) + 26)),
    arms: { right: { target: ballAt(f, M8, false, 0.85).add(v3(0.3, 0.38, 0.1)), weight: tween(l, AT(879, 7), AT(879, 7) + 6, E.outBack) * (1 - tween(l, AT(879, 7) + 30, AT(879, 7) + 40, E.inOutSine)) } } });
  lightAt(w, v3(0, 0.3, 0), { from: v3(3, 7, 5), fill: 1.2, key: 0.9 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.65 - 0.2 * t, 1.55 - 0.45 * t, 4.4 - 1.3 * t], [0.45, 0.45, 0], 46), bg: LAB, vig: 0.22, labels: [
    { at: v3(0.1, 0.75, 0), text: "DROP OF WATER", color: "#7fe7ff", k: seg(l, tGrow, tGrow + 6) * (1 - seg(l, AT(875, 7), AT(879, 7))), dx: -160, dy: -200 },
  ], pills: [TOP(l, "BACK ON EARTH · TIME-LAPSE", "#7fe7ff", 6, AT(875, 7)), TOP(l, "SOME SURVIVED!", "#5fe39a", AT(879, 7), 9999, 36),
    { x: 0.5, y: 0.315, text: "VACUUM + SOLAR RADIATION", color: "#ffd34a", k: seg(l, AT(891, 7), AT(891, 7) + 8), px: 28 }] };
};

// 9 · NOT INVINCIBLE. Two specimen chambers: one shaded, its water bears walking; one under an intense violet
// ultraviolet beam, its tuns grey and still. Mike looks from one to the other. Gentle, not graphic. Sideways pan.
const M9: V3 = [0.0, 0, 0.75];
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "room", "uv", "sparkles"]);
  const U = w.uv; (U.beam.material as THREE.MeshBasicMaterial).opacity = 0.16 + 0.08 * Math.sin(f / 5) * seg(l, AT(981, 8), AT(992, 8)) + 0.06 * seg(l, AT(981, 8), AT(992, 8));
  U.alive.forEach((t, i) => setTardi(t, { phase: l * 0.03 + i * 0.4, walk: 1 }));
  U.dead.forEach((t) => setTardi(t, { k: 1, dim: 0.45 }));
  U.root.updateMatrixWorld(true);
  const A = U.shaded.root.getWorldPosition(v3(0, 0, 0)), B = U.bright.root.getWorldPosition(v3(0, 0, 0));
  sparkle(w, f, B.clone().add(v3(0, 1.4, 0)), 0.5, 12, 17, 0.3 * seg(l, AT(981, 8), AT(992, 8)));
  poseMike(w, f, { at: M9, scale: 0.72, yaw: l < AT(992, 8) ? -0.5 : l < AT(1063, 8) ? 0.5 : 0, look: (l < AT(992, 8) ? A : l < AT(1063, 8) ? B : v3(0, 0.8, 4)).clone().add(v3(0, 0.5, 0)),
    surprise: 0.3 * seg(l, AT(1027, 8), AT(1027, 8) + 6) * (1 - seg(l, AT(1063, 8), AT(1068, 8))) });
  lightAt(w, v3(0, 0.6, -0.3), { from: v3(-4, 6, 5), fill: 1.1, key: 0.9, rimB: 1.6 });
  const t = tween(l, 0, len, E.inOutSine), x = -0.5 + 1.0 * t;
  return { cam: look([x, 1.7, 4.6], [x * 0.6, 0.4, -0.3], 46), bg: LAB, vig: 0.24, labels: [
    { at: A.clone().add(v3(0, 1.25, 0)), text: "SHADED", color: "#5fe39a", k: seg(l, AT(977, 8), AT(977, 8) + 8), dx: -20, dy: -120 },
    { at: B.clone().add(v3(0, 1.25, 0)), text: "INTENSE UV", color: "#c9a0ff", k: seg(l, AT(992, 8), AT(992, 8) + 8), dx: 20, dy: -120 },
  ], pills: [TOP(l, "ILLUSTRATION", "#c9a0ff", 6, AT(1027, 8)), TOP(l, "UV KILLED MANY", "#c9a0ff", AT(1027, 8), 9999, 34)] };
};

// 10 · NATURE IS AMAZING. A whimsical science museum: Mike beside a big, cheerful model water bear walking over a moss
// display; he waves on "Follow" and the camera pulls back to the glowing globe on its plinth.
const M10: V3 = [-0.6, 0, 1.75];
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "museum", "hero", "sparkles"]);
  const D = w.museum.display, c = D.getWorldPosition(v3(0, 0, 0)), ang = -0.5 + l * 0.006, R = 0.5;
  const pos = v3(c.x + Math.cos(ang) * R, 0.6, c.z + Math.sin(ang) * R), yaw = -ang - Math.PI / 2 + Math.PI;
  walkTardi(w.hero, pos, yaw, 0.9, l * 0.006 * R / 1, { walk: 1 });
  const globe = w.museum.globe.getObjectByName("globeBall"); if (globe) globe.rotation.y = f * 0.004;
  const camP = v3(0, 1.2, 6), ball = ballAt(f, M10, false, 0.9);
  const wv = tween(l, AT(1187, 9) - 4, AT(1187, 9) + 6, E.outBack) * (1 - tween(l, 185, 200, E.inOutSine));
  poseMike(w, f, { at: M10, scale: 0.9, yaw: 0.3, look: l < 40 ? pos : camP, joy: l > 40,
    lift: 0.05 * Math.max(0, Math.sin((l - 30) / 4)) * seg(l, 30, 34) * (1 - seg(l, 46, 52)),
    arms: { right: { target: wave(ball, l, 0.9), weight: wv }, left: { offset: [-0.05, 0.06, 0.12] } } });
  sparkle(w, f, v3(0, 2.9, -5), 1.8, 14, 19, 0.6 * seg(l, 60, 90));
  lightAt(w, v3(0, 1, -1), { from: v3(4, 8, 6), fill: 1.0, rimA: 1.3 });
  const z = tween(l, 30, len - 12, E.inOutCubic), p0 = v3(0.05, 1.85, 4.7), p1 = v3(0.1, 2.7, 9.6), t0 = v3(0.15, 0.65, 0.4), t1 = v3(0, 2.1, -2.5);
  return { cam: look(p0.lerp(p1, z).toArray() as V3, t0.lerp(t1, z).toArray() as V3, 46), bg: MUSEUM, vig: 0.3, exposure: 1.05,
    pills: [TOP(l, "TINY BODY · INCREDIBLE SURVIVOR", "#5fe39a", 8, AT(1187, 9) - 6, 30)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = tardiScore(), MUSIC = filmAudio(SCORE, N / FPS);
// soft, non-diegetic accents only
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 22, kind: "chime", variant: "glint", label: "the bubble opens" },
  { frame: 147, kind: "chime", variant: "sparkle", label: "meet the tardigrade" },
  { frame: 436, kind: "chime", variant: "glint", label: "the tun" },
  { frame: 606, kind: "whoosh", variant: "soft", label: "the capsule rises" },
  { frame: 879, kind: "chime", variant: "sparkle", label: "they survived" },
  { frame: 1187, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const tardi: Film = {
  meta: { title: "The Tiny Animal That Can Survive Outer Space", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "space lab drying pause launch survived limits finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
