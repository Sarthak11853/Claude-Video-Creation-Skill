// THE METAL THAT MELTS IN YOUR HAND! A ~41 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          in a turquoise lab Mike finds a gleaming silver nugget on a ceramic tray: gallium, a soft,
//                   silvery metal.
//   Transformation: it melts at just 29.76 °C, so in a sealed pouch a warm water bath and then a gloved hand turn it
//                   into a shiny puddle; its atoms loosen from order into a flow, it is not mercury, it expands when it
//                   freezes and it can even stay liquid below its freezing point.
//   Payoff:         gallium compounds help make LEDs and fast electronics, and Mike celebrates beside a mirror-bright
//                   puddle of the metal that melts in your hand.
// The token: the silver sample itself, solid nugget to mirror puddle and back (tray, bath, hand, chambers, tray).
//
// Clock: the narration (Kokoro, voice af_heart; films/gallium/narration.json, baked in galliumVoice.ts) is measured
// first; every cut sits on the 1800/17 bpm grid (a beat = 17 frames) just before its line.
// SAFETY AND HONESTY: the gallium is always sealed (pouch or chamber) and only a gloved cartoon hand touches it; no
// aluminium is anywhere near it. The melting speed (a time-lapse), the atom picture and every size are illustrations,
// not to scale. LEDs are made from gallium COMPOUNDS (such as gallium nitride), never claimed to be liquid gallium.
// Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./galliumVoice";
import { galliumScore } from "./galliumScore";
import { filmAudio } from "./music/render";
import { filmSfx } from "./music/sfxMix";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, poseAtoms, sstep, CHIPS, type World, type Pouch } from "./galliumWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1224;                                                              // 18 bars: the voice (1178) up to the bar
const CUTS = [0, 85, 187, 323, 442, 561, 680, 782, 901, 1037, N];           // each just before its line, on the grid
const TITLES = ["METAL THAT MELTS?", "MEET GALLIUM", "29.76°C", "BODY HEAT", "SOLID TO LIQUID", "NOT MERCURY", "FREEZING SURPRISE", "LIQUID BELOW MELTING POINT", "REAL TECHNOLOGY", "SCIENCE IS AMAZING"];
const TITLE_ACCENT = ["#cfe3ff", "#9feaff", "#ff8a5a", "#ffb35a", "#9feaff", "#ff8a3d", "#7fd4ff", "#62c8ff", "#7dff9a", "#ffd23f"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const GLEAM1 = 36, LIQUID4 = 409 - 323, MICRO5 = 442, FREEZE7 = 739 - 680, CITY9 = 901, HAND10 = 1085;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const LAB: Bg = { top: "#1f8f8a", mid: "#2fb7ad", low: "#e9f6f5" };
const MICRO: Bg = { top: "#0a0f33", mid: "#1a1f5c", low: "#2b2f7a", glow: "rgba(120,220,255,0.18)" };
const CITY: Bg = { top: "#050a1e", mid: "#0c1838", low: "#12305a", glow: "rgba(90,255,190,0.12)" };
const backdrop = (ctx: Ctx, env: Env, o: Bg) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top); g.addColorStop(0.55, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  if (o.glow) { const rg = ctx.createRadialGradient(env.W * 0.5, env.H * 0.4, 0, env.W * 0.5, env.H * 0.4, env.H * 0.6); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H); }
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
    ctx.fillStyle = "rgba(6,12,20,0.45)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#14285e"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd34a", color: "#ffffff", plate: "rgba(14,24,64,0.8)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(14,22,58,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const TOP = (text: string, color: string, k: number): Pill => ({ x: 0.5, y: 0.255, text, color, k, px: 34 });

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const frac = (x: number) => x - Math.floor(x);
/** a point in Mike's own frame (x right, y up, z forward) placed at `at`, turned `yaw` */
const local = (at: V3, yaw: number, o: V3) => v3(at[0] + o[0] * Math.cos(yaw) + o[2] * Math.sin(yaw), at[1] + o[1], at[2] - o[0] * Math.sin(yaw) + o[2] * Math.cos(yaw));
const yawTo = (from: V3, to: THREE.Vector3) => Math.atan2(to.x - from[0], to.z - from[2]);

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
/** where Mike's ball will be this frame (from his own placement, never from the last frame's pose) */
const ballAt = (f: number, at: V3, float = false, scale = 1) => v3(at[0], at[1] + (float ? Math.sin(f / 19) * 0.045 : 0) + 0.52 * scale, at[2]);
const reach = (from: THREE.Vector3, to: THREE.Vector3, d = 0.55) => from.clone().add(to.clone().sub(from).normalize().multiplyScalar(d));
type Lights = { key?: number; rimA?: number; rimB?: number; fill?: number; env?: number; dir?: THREE.Vector3 };
const KEYDIR = v3(0.45, 0.75, 0.55).normalize();
const lightAt = (w: World, focus: THREE.Vector3, o: Lights = {}) => {
  w.key.position.copy(focus).add((o.dir ?? KEYDIR).clone().normalize().multiplyScalar(20)); w.key.target.position.copy(focus); w.key.intensity = 2.6 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-5, 3, -5)); w.rimA.target.position.copy(focus); w.rimA.intensity = 1.6 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(5, 2, -5)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.3 * (o.rimB ?? 1);
  w.fill.intensity = 0.9 * (o.fill ?? 1); w.scene.environmentIntensity = 0.6 * (o.env ?? 1);
};
const sparkle = (w: World, f: number, center: THREE.Vector3, radius: number, count: number, seed = 1, size = 1, gold = false) => {
  const r = rand(seed); w.sparkles.visible = true;
  w.sparkles.children.forEach((s, i) => {
    if (i >= count) { s.visible = false; return; }
    const a = r() * TAU, b = (r() - 0.5) * 2, ph = r() * 40, per = 26 + r() * 20, t = ((f + ph) % per) / per, rad = radius * (0.7 + 0.5 * r());
    s.visible = true; s.userData.spin = t * 1.5;
    s.position.set(center.x + Math.cos(a) * rad, center.y + b * radius * 0.6, center.z + Math.sin(a) * rad * 0.6);
    s.scale.setScalar(Math.sin(Math.PI * t) * (0.6 + r() * 0.8) * size);
    ((s as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(gold ? "#ffd86a" : "#fff7d6");
  });
};
/** the tray, and a pouch or the nugget resting on it */
const TRAY_TOP = 0.05;
const putTray = (w: World, x: number, z: number, yaw = 0) => { w.tray.visible = true; w.tray.position.set(x, 0, z); w.tray.rotation.set(0, yaw, 0); };
const putNugget = (w: World, f: number, at: THREE.Vector3, melt: number, s = 0.2, yaw = 0) => {
  const n = w.nugget; n.mesh.visible = true; n.set(melt, f); n.mesh.scale.setScalar(s); n.mesh.rotation.set(0, yaw, 0); n.mesh.position.set(at.x, at.y - n.bottom() * s + 0.004, at.z); };
const putPouch = (p: Pouch, f: number, at: THREE.Vector3, melt: number, s = 1, yaw = 0, o: { wobble?: number; grow?: number; bulge?: number } = {}) => {
  p.root.visible = true; p.root.position.copy(at); p.root.rotation.set(0, yaw, 0); p.root.scale.setScalar(s); p.set(melt, f, o); };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; bg: Bg; exposure?: number; vig?: number; labels?: Label[]; pills?: Pill[]; wash?: [string, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "galliumWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "galliumCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 200));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  // reset everything a shot may move (so any frame renders the same, in any order)
  for (const s of w.sparkles.children) s.visible = false;
  const objs: THREE.Object3D[] = [w.tray, w.nugget.mesh, ...w.pouches.map((p) => p.root), w.bath.root, w.thermo.root, w.hand.root, w.magnifier, w.atoms.root, w.platform, ...w.displays.map((d) => d.root), w.expand.root, w.cooler.root, w.circuit.root];
  for (const o of objs) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.key.color.set("#fff0d6"); w.rimA.color.set("#ff9ad5"); w.rimB.color.set("#7fe7ff"); w.fill.color.set("#e6f6ff"); w.fill.groundColor.set("#3a6a7a");
  w.warm.intensity = 0; w.cool.intensity = 0; w.warm.position.set(0, -300, 0); w.cool.position.set(0, -300, 0);
  (w.hand.warm.material as THREE.MeshBasicMaterial).opacity = 0;
  w.cooler.light.intensity = 0; for (const fr of w.cooler.frost) (fr.material as THREE.MeshBasicMaterial).opacity = 0;
  w.thermo.level.scale.y = 0.2;
  const out = fn(w, f, local, cam, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  const opts = { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 } as const;
  backdrop(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, opts);
  vignette(ctx, env, out.vig ?? 0.22, "#0a1a2a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.pills) pills(ctx, env, out.pills);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · METAL THAT MELTS? In the turquoise lab, Mike spots a silver nugget on a white ceramic tray; it gleams and his
// eyes widen. Slow dolly in.
const M1: V3 = [-0.45, 0, -0.5], TR1 = v3(0.45, 0, -0.05);
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "tray", "nugget", "sparkles"]);
  putTray(w, TR1.x, TR1.z, -0.15); const nug = v3(TR1.x, TRAY_TOP, TR1.z); putNugget(w, f, nug, 0, 0.2, 0.4);
  const turn = tween(l, 14, 26, E.inOutSine), yaw = -0.6 + (yawTo(M1, nug) + 0.6) * turn;
  const wow = seg(l, GLEAM1 - 4, GLEAM1 + 4);
  poseMike(w, f, { at: M1, yaw, look: turn > 0.4 ? nug.clone().add(v3(0, 0.1, 0)) : v3(-2, 1.0, -2), surprise: 0.9 * wow, lean: 0.12 * wow, lift: 0.05 * Math.max(0, Math.sin((l - GLEAM1) / 3)) * seg(l, GLEAM1, GLEAM1 + 3) * (1 - seg(l, GLEAM1 + 9, GLEAM1 + 12)),
    arms: { left: { offset: [-0.2, 0.18, 0.12], weight: 0.9 * wow * (1 - seg(l, 70, 80)) }, right: { offset: [0.2, 0.18, 0.12], weight: 0.9 * wow * (1 - seg(l, 70, 80)) } } });
  if (l > GLEAM1 - 6) sparkle(w, f, nug.clone().add(v3(0, 0.15, 0)), 0.22, 6, 3, 0.45 * seg(l, GLEAM1 - 6, GLEAM1));
  w.warm.position.set(nug.x, 1.2, nug.z + 0.3); w.warm.intensity = 2.5 * seg(l, 0, 30);
  lightAt(w, v3(-0.2, 0.4, 0), { key: 0.7 + 0.3 * seg(l, 20, 40), fill: 0.7 + 0.3 * seg(l, 20, 40) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.2 - 0.1 * t, 1.3 - 0.2 * t, 4.5 - 1.1 * t], [-0.03, 0.42, 0], 50), bg: LAB, exposure: 0.9 + 0.1 * seg(l, 10, 40), vig: 0.35 - 0.12 * seg(l, 10, 40),
    pills: [TOP("A REAL METAL", "#cfe3ff", seg(l, 48, 56))] };
};

// 2 · MEET GALLIUM. Close on the faceted nugget: Mike leans in with a magnifier; facets catch the light. Macro orbit.
const M2: V3 = [-0.35, 0, -0.75], TR2 = v3(0.25, 0, -0.1);
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "tray", "nugget", "magnifier", "sparkles"]);
  putTray(w, TR2.x, TR2.z, -0.1); const nug = v3(TR2.x, TRAY_TOP, TR2.z); putNugget(w, f, nug, 0, 0.24, 0.4 + 0.004 * l);
  const yaw = yawTo(M2, nug) - 0.25, ball = ballAt(f, M2);
  const hold = tween(l, 4, 16, E.outBack), MS = 0.75, lens = ball.clone().lerp(nug.clone().add(v3(0, 0.1, 0)), 0.42).add(v3(0, 0.06, 0)), hand = lens.clone().add(v3(0.04, -0.3 * MS, 0));
  poseMike(w, f, { at: M2, yaw, look: nug.clone().add(v3(0, 0.08, 0)), lean: 0.14, surprise: 0.4 * seg(l, 20, 28), joy: l > 70 && l < 92,
    arms: { right: { target: hand, weight: hold } } });
  // the magnifier in his right hand, its lens turned toward the nugget
  const mg = w.magnifier; mg.position.set(lens.x, lens.y - 0.42 * MS - 0.4 * (1 - hold), lens.z); mg.scale.setScalar(MS); mg.rotation.set(0, Math.atan2(nug.x - lens.x, nug.z - lens.z), 0);
  sparkle(w, f, nug.clone().add(v3(0, 0.14, 0)), 0.2, 5, 4, 0.35);
  lightAt(w, nug, { dir: v3(0.3, 0.8, 0.6) });
  const a = 0.3 - 0.5 * tween(l, 0, len, E.inOutSine), R = 2.3;
  return { cam: look([nug.x + Math.sin(a) * R - 0.2, 1.0, nug.z + Math.cos(a) * R], [nug.x - 0.25, 0.34, nug.z - 0.3], 50), bg: LAB, labels: [
    { at: nug.clone().add(v3(0.05, 0.18, 0)), text: "GALLIUM (Ga)", color: "#9feaff", k: seg(l, 106 - 85, 114 - 85), dx: 60, dy: -330 },
    { at: nug.clone().add(v3(0.12, 0.08, 0.1)), text: "SOFT · SILVERY", color: "#cfe3ff", k: seg(l, 133 - 85, 141 - 85), dx: 90, dy: -200 },
  ], pills: [TOP("ELEMENT 31", "#9feaff", seg(l, 30, 38))] };
};

// 3 · 29.76 °C. A sealed, see-through pouch of gallium rests in a warm water bath; a thermometer with no markings rises
// and the nugget's edges begin to soften. Mike watches. Gentle push in.
const BATH3 = v3(0.3, 0, -0.35), M3: V3 = [-0.85, 0, 0.5];
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "bath", "pouch0", "thermo", "sparkles"]);
  const b = w.bath; b.root.position.copy(BATH3);
  const rise = tween(l, 18, 100, E.inOutSine), melt = 0.3 * tween(l, 60, 130, E.inOutSine);
  putPouch(w.pouches[0], f, BATH3.clone().add(v3(-0.15, 0.2, 0)), melt, 1, 0.2, { wobble: 0.3 * seg(l, 70, 110) });
  const th = w.thermo; th.root.position.copy(BATH3).add(v3(0.5, 0.2, -0.25)); th.root.scale.setScalar(0.95); th.root.rotation.set(0, 0, -0.08); th.level.scale.y = 0.15 + 0.62 * rise;
  th.liquid.color.set("#ff4d4d").multiplyScalar(1.3);
  b.dial.color.set("#ffb35a").multiplyScalar(1.4);
  { // warm water: slow bubbles
    const r = rand(310), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = v3(1, 1, 1);
    for (let k = 0; k < b.bubbles.count; k++) { const x = (r() - 0.5) * 1.3, z = (r() - 0.5) * 0.8, ph = r(), u = frac(f * (0.008 + 0.006 * r()) + ph), sz = (0.5 + r()) * seg(l, 0, 10);
      s.setScalar(sz * Math.min(1, (1 - u) * 5)); m.compose(v3(x, 0.22 + 0.5 * u, z), q, s); b.bubbles.setMatrixAt(k, m); }
    b.bubbles.instanceMatrix.needsUpdate = true; }
  const yaw = yawTo(M3, BATH3) - 0.1;
  poseMike(w, f, { at: M3, yaw, look: l < 60 ? th.root.position.clone().add(v3(0, 0.9, 0)) : BATH3.clone().add(v3(-0.15, 0.3, 0)), surprise: 0.6 * seg(l, 48, 56) * (1 - 0.5 * seg(l, 90, 100)),
    arms: { left: { target: reach(ballAt(f, M3), th.root.position.clone().add(v3(0, 1.0, 0)), 0.5), weight: tween(l, 44, 54, E.outBack) * (1 - seg(l, 84, 92)) } } });
  w.warm.position.copy(BATH3).add(v3(0, 0.9, 0.6)); w.warm.intensity = 1.6 * rise;
  if (melt > 0.05) sparkle(w, f, BATH3.clone().add(v3(-0.15, 0.32, 0)), 0.25, 5, 5, 0.3);
  lightAt(w, BATH3.clone().add(v3(-0.4, 0.4, 0)));
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0 - 0.1 * t, 1.6 - 0.15 * t, 4.6 - 1.0 * t], [-0.18, 0.5, -0.2], 50), bg: LAB, labels: [
    { at: th.root.position.clone().add(v3(0, 0.2 + 0.72 * (0.15 + 0.62 * rise), 0)), text: "29.76 °C", color: "#ff8a5a", k: seg(l, 237 - 187, 245 - 187), dx: -190, dy: -130 },
    { at: BATH3.clone().add(v3(-0.15, 0.3, 0.2)), text: "EDGES SOFTEN", color: "#cfe3ff", k: seg(l, 104, 112), dx: 0, dy: -300 },
  ], pills: [TOP("SEALED SAMPLE · ILLUSTRATION", "#9feaff", seg(l, 6, 14))] };
};

// 4 · BODY HEAT. A cartoon gloved hand holds the sealed pouch; in time-lapse the solid slumps into a shiny puddle
// inside it while Mike watches in wonder. Close-up tilt.
const HAND4 = v3(0.6, 0.42, 0.15), M4: V3 = [-0.75, 0, -0.75];
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "hand", "pouch0", "sparkles"]);
  const h = w.hand; h.root.position.copy(HAND4).add(v3(0, 0.015 * Math.sin(f / 21), 0)); h.root.rotation.set(0, Math.PI / 2 + 0.4, 0.05); h.root.scale.setScalar(1.35);
  const melt = 0.3 + 0.7 * tween(l, 14, LIQUID4, E.inOutSine);
  putPouch(w.pouches[0], f, h.root.position.clone().add(v3(0, 0.1, 0)), melt, 1.2, 0.15, { wobble: 0.6 * seg(l, 30, 60) });
  (h.warm.material as THREE.MeshBasicMaterial).opacity = 0.25 * seg(l, 10, 30) * (0.85 + 0.15 * Math.sin(f / 5));
  const pc = h.root.position.clone().add(v3(0, 0.2, 0));
  poseMike(w, f, { at: M4, yaw: yawTo(M4, pc), look: pc, surprise: 0.8 * seg(l, LIQUID4 - 6, LIQUID4) , joy: l > LIQUID4 + 8, lean: 0.1,
    arms: { left: { offset: [-0.2, 0.2, 0.12], weight: seg(l, LIQUID4, LIQUID4 + 6) }, right: { offset: [0.2, 0.2, 0.12], weight: seg(l, LIQUID4, LIQUID4 + 6) } } });
  if (melt > 0.85) sparkle(w, f, pc.clone().add(v3(0, -0.05, 0)), 0.35, 7, 7, 0.4);
  w.warm.position.copy(pc).add(v3(0, 0.5, 0.6)); w.warm.intensity = 1.2;
  lightAt(w, pc, { dir: v3(0.2, 0.8, 0.7) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1, 2.2 - 0.9 * t, 3.6 - 0.2 * t], [0.0, 0.32 + 0.12 * t, -0.1], 50), bg: LAB, labels: [
    { at: h.root.position.clone().add(v3(0.4, 0.05, 0.2)), text: "HAND ≈ 37 °C", color: "#ffb35a", k: seg(l, 341 - 323, 349 - 323) * (1 - seg(l, 74, 80)), dx: -230, dy: 170 },
    { at: pc.clone().add(v3(0, -0.05, 0)), text: "LIQUID!", color: "#9feaff", k: seg(l, LIQUID4, LIQUID4 + 6), dx: -40, dy: -230 },
  ], pills: [TOP("TIME-LAPSE · NOT A DIY EXPERIMENT", "#ffb35a", seg(l, 6, 14))] };
};

// 5 · SOLID TO LIQUID. Inside the metal: orderly silver spheres jiggle in a lattice, then loosen into a jumbled flow;
// Mike watches from a tiny floating platform. Smooth microscopic zoom.
const ATOM5 = v3(0.45, 1.35, -0.6), M5: V3 = [-0.9, 0.42, 0.85];
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "atoms", "platform", "sparkles"]);
  const a = w.atoms; a.root.position.copy(ATOM5); a.root.rotation.set(0.25, -0.5 + 0.002 * l, 0);
  const melt = tween(l, 58, 100, E.inOutSine);
  poseAtoms(a, f, 0.4 + 0.6 * seg(l, 30, 60), melt);
  w.platform.position.set(M5[0], M5[1] - 0.15, M5[2]); w.platform.scale.setScalar(0.6);
  poseMike(w, f, { at: M5, yaw: yawTo(M5, ATOM5) - 0.2, look: ATOM5, scale: 0.8, joy: l > 104, surprise: 0.5 * seg(l, 70, 80),
    arms: { right: { target: reach(ballAt(f, M5, false, 0.8), ATOM5, 0.44), weight: tween(l, 10, 22, E.outBack) * (1 - seg(l, 50, 60)) } } });
  sparkle(w, f, ATOM5, 1.4, 10, 9, 0.35);
  lightAt(w, ATOM5, { dir: v3(0.4, 0.7, 0.8), rimA: 1.3, rimB: 1.3, fill: 0.7 });
  const t = tween(l, 0, len, E.inOutSine);
  const lab = (k: number) => a.root.localToWorld(v3(0, 0.8, 0)).add(v3(0, 0, 0)).multiplyScalar(1).setY(ATOM5.y + 0.85 + 0 * k);
  return { cam: look([0.15 - 0.3 * t, 1.6 - 0.1 * t, 6.2 - 1.8 * t], [0.0, 1.05, -0.2], 50), bg: MICRO, wash: ["#ffffff", 0.7 * (1 - seg(l, 0, 8))], labels: [
    { at: lab(0), text: "SOLID: IN ROWS", color: "#cfe3ff", k: seg(l, 517 - 442 - 6, 517 - 442 + 2) * (1 - seg(l, 536 - 442 - 6, 536 - 442 - 2)), dx: 0, dy: -110 },
    { at: lab(1), text: "LIQUID: FLOWING", color: "#9feaff", k: seg(l, 536 - 442 - 2, 536 - 442 + 6), dx: 0, dy: -110 },
  ], pills: [TOP("SAME ATOMS · ILLUSTRATION", "#9feaff", seg(l, 14, 22))] };
};

// 6 · NOT MERCURY. Mike beside two sealed glass display chambers on coloured bases: solid gallium on orange, liquid
// mercury on purple. Nobody touches or mixes them. Lateral slide.
const D6A = v3(-0.05, 0, -0.35), D6B = v3(1.05, 0, -0.5), M6: V3 = [-0.85, 0, 0.45];
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "display0", "display1", "sparkles"]);
  const [ga, hg] = w.displays; ga.root.position.copy(D6A); ga.root.rotation.y = 0.2; hg.root.position.copy(D6B); hg.root.rotation.y = -0.2;
  hg.blob.set(1, f, { wobble: 0.4 }); ga.blob.set(0, f);
  const aim = l < 30 ? D6B : D6A;
  poseMike(w, f, { at: M6, yaw: yawTo(M6, v3(0.4, 0, -0.4)), look: aim.clone().add(v3(0, 0.3, 0)), surprise: 0.4 * seg(l, 20, 28) * (1 - seg(l, 50, 60)),
    arms: { right: { target: reach(ballAt(f, M6), aim.clone().add(v3(0, 0.35, 0)), 0.5), weight: tween(l, 18, 28, E.outBack) * (1 - seg(l, 96, 106)) } } });
  sparkle(w, f, D6A.clone().add(v3(0, 0.35, 0)), 0.3, 4, 11, 0.3);
  lightAt(w, v3(0.3, 0.4, -0.3));
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.5 + 0.55 * t, 1.4, 4.2], [-0.22 + 0.5 * t, 0.5, -0.2], 50), bg: LAB, labels: [
    { at: D6B.clone().add(v3(0, 0.3, 0)), text: "MERCURY (Hg)", color: "#c04bff", k: seg(l, 584 - 561 - 4, 584 - 561 + 4), dx: -40, dy: -190 },
    { at: D6A.clone().add(v3(0, 0.3, 0)), text: "GALLIUM (Ga)", color: "#ff8a3d", k: seg(l, 40, 48), dx: -50, dy: -330 },
  ], pills: [TOP("DIFFERENT ELEMENTS", "#ffd23f", seg(l, 636 - 561 - 4, 636 - 561 + 4))] };
};

// 7 · FREEZING SURPRISE. A split view: on the left the sealed pouch of liquid gallium; on the right the same metal
// frozen solid and a little bigger, light trails pushing outward (nothing bursts). Gentle pan.
const L7 = v3(-0.62, 0, 0), R7 = v3(0.62, 0, 0), M7: V3 = [0.05, 0, -1.15];
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "pouch0", "pouch1", "expand", "sparkles"]);
  const grow = 0.07 * tween(l, FREEZE7 - 4, FREEZE7 + 14, E.outBack);
  putPouch(w.pouches[0], f, L7, 1, 1, 0.1, { wobble: 0.4 });
  putPouch(w.pouches[1], f, R7, 0, 1, -0.1, { grow, bulge: grow / 0.07 });
  const ex = w.expand; ex.root.position.set(0, 0, 0);
  const pc = R7.clone().add(v3(0, 0.16, 0.1)), k = seg(l, FREEZE7 - 2, FREEZE7 + 8);
  ex.arrows.forEach((ar, j) => { const a = (j / ex.arrows.length) * TAU + 0.3, push = frac(l / 30 + j * 0.17), r = 0.5 + 0.18 * push;
    ar.visible = k > 0.01; ar.position.set(pc.x + Math.cos(a) * r, pc.y + Math.sin(a) * r * 0.55, pc.z + 0.3); ar.rotation.set(0, 0, a); ar.scale.setScalar(k * Math.sin(Math.PI * push)); });
  ex.ring.position.set(R7.x, 0.02, R7.z); ex.ring.scale.set(0.5, 1, 0.42); ex.ring.visible = k > 0.01;
  ex.divider.position.set(0, 0.25, 0.2); ex.divider.scale.set(1, 0.36, 1);
  poseMike(w, f, { at: M7, yaw: 0, look: l < FREEZE7 - 10 ? L7.clone().add(v3(0, 0.2, 0)) : pc, surprise: 0.9 * seg(l, FREEZE7 - 2, FREEZE7 + 4) * (1 - 0.4 * seg(l, 85, 100)), lean: 0.08 * k });
  lightAt(w, v3(0, 0.3, 0));
  w.cool.position.set(R7.x, 0.9, R7.z + 0.6); w.cool.intensity = 1.4;
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.25 + 0.5 * t, 1.8, 3.4], [-0.05 + 0.1 * t, 0.18, -0.35], 50), bg: LAB, labels: [
    { at: L7.clone().add(v3(0, 0.12, 0)), text: "LIQUID", color: "#9feaff", k: seg(l, 8, 16), dx: -30, dy: -230 },
    { at: R7.clone().add(v3(0, 0.2, 0)), text: "FROZEN", color: "#7fd4ff", k: seg(l, 24, 32), dx: 30, dy: -230 },
  ], pills: [TOP("EXPANDS ≈ 3% WHEN IT FREEZES", "#7fd4ff", seg(l, FREEZE7, FREEZE7 + 8))] };
};

// 8 · LIQUID BELOW MELTING POINT. In a frosty, blue-lit cooling chamber the sealed sample is chilled below 29.76 °C,
// yet it stays liquid. Mike watches, amazed. Slow arc.
const C8 = v3(0.3, 0, -0.45), M8: V3 = [-0.8, 0, 0.45];
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "cooler", "pouch0", "sparkles"]);
  const c = w.cooler; c.root.position.copy(C8);
  const cold = seg(l, 0, 40);
  for (const fr of c.frost) (fr.material as THREE.MeshBasicMaterial).opacity = 0.75 * cold;
  c.light.intensity = 2.2 * (0.6 + 0.4 * cold);
  c.thermo.level.scale.y = 0.45 - 0.25 * cold;
  { const r = rand(820), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = v3(1, 1, 1);
    for (let k = 0; k < c.mist.count; k++) { const a = r() * TAU, rad = 0.75 + 0.35 * r(), u = frac(f * 0.006 + r()), sz = (0.6 + r()) * Math.sin(Math.PI * u);
      s.set(sz * 1.6, sz * 0.7, sz * 1.6); m.compose(v3(Math.cos(a) * rad * (1 + 0.5 * u), 0.08 + 0.1 * u, Math.sin(a) * rad * 0.8 * (1 + 0.5 * u)), q, s); c.mist.setMatrixAt(k, m); }
    c.mist.instanceMatrix.needsUpdate = true; }
  putPouch(w.pouches[0], f, C8.clone().add(v3(-0.05, 0.2, 0)), 1, 1, 0.3, { wobble: 0.5 });
  w.key.color.set("#d6ebff"); w.fill.color.set("#cfe8ff"); w.rimA.color.set("#7fb8ff");
  const pc = C8.clone().add(v3(-0.05, 0.3, 0));
  poseMike(w, f, { at: M8, yaw: yawTo(M8, pc), look: pc, surprise: 0.8 * seg(l, 814 - 782 - 4, 814 - 782 + 2) * (1 - 0.3 * seg(l, 90, 110)), squash: 0.04 * Math.sin(f / 2.5) * seg(l, 4, 10) * (1 - seg(l, 24, 30)),
    arms: { left: { offset: [-0.2, 0.05, 0.12], weight: 0.8 * seg(l, 4, 10) * (1 - seg(l, 24, 30)) }, right: { offset: [0.2, 0.05, 0.12], weight: 0.8 * seg(l, 4, 10) * (1 - seg(l, 24, 30)) } } });
  sparkle(w, f, pc, 0.3, 5, 13, 0.3);
  lightAt(w, pc, { key: 0.8, rimA: 1.2 });
  const a = 0.05 + 0.4 * tween(l, 0, len, E.inOutSine), R = 4.0;
  return { cam: look([C8.x - 0.5 + Math.sin(a) * R, 1.5, C8.z + Math.cos(a) * R], [-0.2, 0.5, -0.25], 50), bg: LAB, exposure: 0.96, labels: [
    { at: pc.clone(), text: "STILL LIQUID!", color: "#9feaff", k: seg(l, 814 - 782 - 2, 814 - 782 + 6), dx: 30, dy: -330 },
    { at: C8.clone().add(v3(0.95 * 0.8 + 0.0, 0.6, 0.3)), text: "BELOW 29.76 °C", color: "#62c8ff", k: seg(l, 841 - 782 - 4, 841 - 782 + 4), dx: -230, dy: 170 },
  ], pills: [TOP("SUPERCOOLED", "#62c8ff", seg(l, 858 - 782 - 4, 858 - 782 + 4))] };
};

// 9 · REAL TECHNOLOGY. Mike walks along an avenue of a miniature circuit city: chip buildings, glowing gold traces,
// LEDs in every colour and shining semiconductor wafers. Crane forward.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "circuit", "sparkles"]);
  const c = w.circuit; c.root.position.set(0, 0, 0);
  c.boardMat.emissiveIntensity = 0.45 + 0.25 * (0.5 + 0.5 * Math.sin(f / 9));
  c.leds.forEach((led, k) => { const on = 0.75 + 0.25 * Math.sin(f / 6 + k * 1.7); (led.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 1.6 * on; (c.ledHalos[k].material as THREE.MeshBasicMaterial).opacity = 0.42 * on; });
  c.wafers.forEach((wf, k) => { wf.rotation.y = [0.5, -0.5, 0][k] + 0.25 * Math.sin(f / 50 + k); });
  const walk = tween(l, 0, len - 10, E.inOutSine), mz = -3.2 + 2.7 * walk, at: V3 = [0.1 * Math.sin(walk * 5), 0, mz], hop = Math.abs(Math.sin(walk * 2.7 * 3.4));
  const yaw = 0.15 * Math.sin(walk * 6), ledK = 966 - 901;
  poseMike(w, f, { at: [at[0], 0.06 * hop, at[2]], yaw, tilt: 0.06 * Math.sin(walk * 2.7 * 6.8), joy: l > ledK && l < ledK + 30, look: l < ledK ? v3(-1.5, 0.5, mz - 1) : v3(1.6, 0.6, mz - 0.5),
    arms: { right: { offset: [0.18, 0.3, 0.1], weight: seg(l, ledK, ledK + 6) * (1 - seg(l, ledK + 30, ledK + 36)) } } });
  lightAt(w, v3(0, 0.4, mz), { key: 0.75, rimA: 1.4, rimB: 1.5, fill: 0.55, env: 0.8, dir: v3(0.3, 0.8, 0.4) });
  w.key.color.set("#e6f0ff"); w.fill.color.set("#9fc8ff"); w.fill.groundColor.set("#103020");
  const t = tween(l, 0, len, E.inOutSine);
  const chip = CHIPS[1], led = c.leds[3].position.clone(), wafer = c.wafers[0].position.clone().add(v3(0, 1.0, 0));
  return { cam: look([0.3 - 0.2 * t, 4.4 - 2.9 * t, 3.4 - 1.2 * t], [0, 0.4 - 0.05 * t, -2.6 + 1.6 * t], 54), bg: CITY, exposure: 1.0, vig: 0.3, labels: [
    { at: wafer, text: "WAFER", color: "#cfe3ff", k: seg(l, 30, 38) * (1 - seg(l, 60, 64)), dx: 190, dy: -60 },
    { at: led, text: "LEDs", color: "#7dff9a", k: seg(l, ledK - 2, ledK + 6), dx: 0, dy: -150 },
    { at: v3(chip[0], chip[3], chip[1]), text: "FAST CHIPS", color: "#9feaff", k: seg(l, 999 - 901 - 2, 999 - 901 + 6), dx: -190, dy: -150 },
  ], pills: [TOP("GALLIUM COMPOUNDS: GaN · GaAs", "#7dff9a", seg(l, 14, 22))] };
};

// 10 · SCIENCE IS AMAZING. Back in the lab Mike celebrates beside the sealed pouch, a mirror-bright puddle of gallium
// on the ceramic tray, under golden sparkles, confetti and colourful lab lights. Dolly out.
const M10: V3 = [-0.75, 0, 0.3], TR10 = v3(0.45, 0, -0.1);
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "tray", "pouch0", "sparkles", "confetti"]);
  putTray(w, TR10.x, TR10.z, -0.1); putPouch(w.pouches[0], f, v3(TR10.x, TRAY_TOP, TR10.z), 1, 1.05, 0.25, { wobble: 0.3 });
  const pc = v3(TR10.x, 0.15, TR10.z), hk = HAND10 - 1037, hop = Math.max(0, Math.sin((l - 20) / 5)) * seg(l, 20, 26) * (1 - seg(l, 120, 130));
  const up = tween(l, 18, 28, E.outBack);
  poseMike(w, f, { at: M10, yaw: yawTo(M10, pc) - 0.45 * seg(l, 60, 70), joy: l > 16, lift: 0.1 * hop, squash: -0.05 * hop, look: l < 60 ? pc : v3(0.2, 0.9, 4),
    arms: { left: { offset: [-0.24, 0.3 + 0.04 * Math.sin(l / 3), 0.06], weight: up }, right: { offset: [0.24, 0.3 + 0.04 * Math.sin(l / 3 + 1), 0.06], weight: up * (1 - seg(l, hk - 8, hk)) + 0 } } });
  sparkle(w, f, pc.clone().add(v3(0, 0.3, 0)), 0.9, 18, 17, 0.55, true);
  { const r = rand(1010), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = v3(1, 1, 1), k = seg(l, 14, 22);
    for (let i = 0; i < w.confetti.count; i++) { const x0 = (r() - 0.5) * 4, z0 = -1.2 + r() * 2.2, sp = 0.012 + 0.01 * r(), ph = r(), u = frac(l * sp + ph);
      e.set(l * 0.1 * (0.5 + r()), l * 0.13 * (0.5 + r()), r() * TAU); q.setFromEuler(e); s.setScalar(k);
      m.compose(v3(x0 + 0.2 * Math.sin(l / 15 + i), 3.0 - 3.2 * u, z0), q, s); w.confetti.setMatrixAt(i, m); }
    w.confetti.instanceMatrix.needsUpdate = true; }
  w.rimA.color.set("#ff7ad0"); w.rimB.color.set("#62f4ff");
  w.warm.position.set(pc.x, 1.3, pc.z + 0.5); w.warm.intensity = 2.0;
  lightAt(w, v3(-0.1, 0.4, 0), { rimA: 1.4, rimB: 1.4 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1, 1.15 + 0.6 * t, 3.5 + 1.6 * t], [0.0, 0.42 + 0.05 * t, 0], 50), bg: LAB, labels: [
    { at: pc.clone().add(v3(0.1, 0, 0)), text: "MELTS AT 29.76 °C", color: "#ffd23f", k: seg(l, 26, 34) * (1 - seg(l, 60, 66)), dx: 0, dy: -280 },
  ], pills: [TOP("FOLLOW FACT TOONZ", "#ffd23f", seg(l, 1103 - 1037 - 2, 1103 - 1037 + 6))] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = galliumScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: GLEAM1, kind: "chime", variant: "sparkle", label: "the nugget gleams" },
  { frame: 323 + LIQUID4, kind: "bubble", variant: "gloop", label: "melts to liquid" },
  { frame: MICRO5 + 1, kind: "whoosh", variant: "soft", label: "into the metal" },
  { frame: CITY9 + 1, kind: "whoosh", variant: "air", label: "to the circuit city" },
  { frame: HAND10 - 2, kind: "chime", variant: "bell", label: "celebration" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const gallium: Film = {
  meta: { title: "The Metal That Melts in Your Hand!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 400,
    score: { tempo: BPM, form: "mystery discovery heat melting notmercury freezing supercooled technology finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
