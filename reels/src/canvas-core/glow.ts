// YOUR BODY GLOWS IN THE DARK! A ~43 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike switches off the lab lamp beside Sam, a volunteer, and asks: what if you are glowing
//                   right now? A faint golden glow drifts from Sam's skin, a thousand times too dim to see.
//   Transformation: inside a skin cell, reactive oxygen leaves a molecule excited, and as it relaxes it lets go
//                   of one golden photon; a sensitive camera records the glow, which rises and falls through
//                   the day, and which is not the infrared of body heat.
//   Payoff:         in a dark exhibit only the firefly visibly glows, but a brief overlay shows Sam glows too.
// The token: the single golden photon (on the stand, out of the molecule, on the screens, round Sam).
//
// Clock: the narration (Kokoro, voice af_heart; films/glow/narration.json, baked in glowVoice.ts) is measured
// first; every cut sits on the 100 bpm grid (a beat = 18 frames) just before its line.
// THE GLOW IS EXAGGERATED: real ultraweak photon emission is ~1000x below what eyes can see. The cell and the
// molecules are simplified, abstract pictures. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./glowVoice";
import { glowScore } from "./glowScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, posePerson, type World, type Name, type Screen, type PersonPose } from "./glowWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100;
const T = VOICE.timing;
const N = 1296;                                                              // 18 bars: the voice (1252) up to the bar
const CUTS = [0, 108, 216, 324, 396, 540, 648, 810, 954, 1062, N];           // each just before its line, on the grid
const TITLES = ["YOU ARE GLOWING!", "INVISIBLE LIGHT", "1,000× TOO FAINT", "INSIDE YOUR CELLS", "CHEMISTRY MAKES LIGHT", "TINY PHOTONS", "SPECIAL CAMERAS", "GLOW CHANGES", "NOT BODY HEAT", "HIDDEN SUPERPOWER?"];
const TITLE_ACCENT = ["#ffd34a", "#ffd34a", "#62e8ff", "#ff9ec4", "#ffb35a", "#ffd34a", "#62e8ff", "#ffb35a", "#ff6a5a", "#ffd34a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const GOLD = new THREE.Color("#ffc94a");

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const LAB: Bg = { top: "#1b2460", mid: "#121a48", low: "#0a0f2c", glow: "rgba(98,232,255,0.16)" };
const DARK: Bg = { top: "#0b0f2a", mid: "#070a1f", low: "#04060f", glow: "rgba(98,120,255,0.08)" };
const CELL: Bg = { top: "#ff9ec4", mid: "#b45fd0", low: "#4b2390", glow: "rgba(255,230,180,0.25)" };
const backdrop = (ctx: Ctx, env: Env, o: Bg) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top); g.addColorStop(0.5, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  if (o.glow) { const rg = ctx.createRadialGradient(env.W * 0.5, env.H * 0.38, 0, env.W * 0.5, env.H * 0.38, env.H * 0.55); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H); }
  ctx.restore();
};
const wash = (ctx: Ctx, env: Env, color: string, a: number) => { if (a <= 0) return; ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = color; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); };
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.78;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) {
    let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j;
    lines = [text.slice(0, best).trim(), text.slice(best).trim()];
  }
  let px = 100; ctx.font = FONT(px, 800);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { px = Math.floor((px * maxW) / widest); ctx.font = FONT(px, 800); }
  const lh = px * 1.08, cx = env.W * 0.45, cy = env.H * 0.17 - ((lines.length - 1) * lh) / 2;
  ctx.translate(cx, cy); ctx.rotate(-0.03 + wob); ctx.scale(k, k);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  lines.forEach((l, j) => {
    const y = j * lh;
    ctx.fillStyle = "rgba(5,6,30,0.6)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#16205a"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd34a", color: "#ffffff", plate: "rgba(10,14,48,0.78)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const labels = (ctx: Ctx, env: Env, cam: THREE.PerspectiveCamera, ls: Label[]) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  for (const l of ls) {
    if (l.k <= 0.01) continue;
    const p = l.at.clone().project(cam), x = (p.x + 1) / 2 * env.W, y = (1 - p.y) / 2 * env.H, lx = x + (l.dx ?? 0), ly = y + (l.dy ?? -90), k = E.outBack(Math.min(1, l.k));
    ctx.globalAlpha = Math.min(1, l.k * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); ctx.fillStyle = l.color; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(lx, ly); ctx.scale(k, k);
    const px = 40; ctx.font = FONT(px, 800); const tw = ctx.measureText(l.text).width, pw = tw + 44, ph = px * 1.5;
    ctx.fillStyle = "rgba(8,12,44,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const capsuleMike = (w: World, f: number, at: V3, scale: number, o: Omit<MikeOpts, "at" | "scale" | "float"> = {}) => {
  const c = w.capsule; c.visible = true; c.position.set(at[0], at[1] + 0.05 * scale * Math.sin(f / 18), at[2]); c.rotation.set(0, o.yaw ?? 0.45, 0.05 * Math.sin(f / 23)); c.scale.setScalar(scale);
  poseMike(w, f, { ...o, scale: 0.82 * scale, at: [c.position.x, c.position.y + 0.05 * scale, c.position.z] });
};
const handOf = (w: World, side: "left" | "right") => wp(w.mike.rig.limbs[`arms.${side}`].end);
type Lights = { key?: number; rimA?: number; rimB?: number; fill?: number; env?: number; from?: THREE.Vector3 };
const lightAt = (w: World, focus: THREE.Vector3, o: Lights = {}) => {
  w.key.position.copy(o.from ?? focus.clone().add(v3(3, 6, 5))); w.key.target.position.copy(focus); w.key.intensity = 2.6 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-5, 3, -5)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.4 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(5, 2, -5)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.5 * (o.rimB ?? 1);
  w.fill.intensity = 0.8 * (o.fill ?? 1); w.scene.environmentIntensity = 0.35 * (o.env ?? 1);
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
/** Sam, standing; a gentle breath and blinks */
const poseSam = (w: World, f: number, o: PersonPose) => posePerson(w.sam, { blink: blinkAt(f, 5), bob: 0.006 * Math.sin(f / 22), ...o });
/** the exaggerated glow: golden points leave Sam's face, hands and clothes and fade (k: how many, 0..1) */
const photonsAt = (w: World, f: number, k: number, o: { spread?: number; bright?: number } = {}) => {
  const P = w.photons; P.pts.visible = k > 0;
  const head = wp(w.sam.head), hl = wp(w.sam.arms.left.hand), hr = wp(w.sam.arms.right.hand), chest = wp(w.sam.body).add(v3(0, 1.0 * w.sam.root.scale.x, 0)), s = w.sam.root.scale.x;
  const d = new THREE.Vector3(), spread = o.spread ?? 0.5, bright = o.bright ?? 1;
  for (let i = 0; i < P.seeds.length; i++) {
    const [a, b, c, ph, sp, br] = P.seeds[i];
    const on = i / P.seeds.length < k;
    const src = a < 0.5 ? head : a < 0.62 ? hl : a < 0.74 ? hr : chest, r0 = (a < 0.5 ? 0.22 : a < 0.74 ? 0.07 : 0.24) * s;
    const th = b * TAU, u = c * 2 - 1; d.set(Math.sqrt(1 - u * u) * Math.cos(th), u, Math.sqrt(1 - u * u) * Math.sin(th));
    if (a >= 0.74) { d.y *= 0.6; d.normalize(); }
    const t = ((f * (0.006 + 0.006 * sp) + ph) % 1), dist = r0 + t * spread * s * (0.6 + sp);
    P.pos[i * 3] = src.x + d.x * dist + Math.sin(f / 13 + i) * 0.01; P.pos[i * 3 + 1] = src.y + d.y * dist + t * 0.08 * s; P.pos[i * 3 + 2] = src.z + d.z * dist;
    const e = on ? Math.sin(Math.PI * t) * (0.4 + 0.6 * br) * bright : 0;
    P.col[i * 3] = GOLD.r * e; P.col[i * 3 + 1] = GOLD.g * e; P.col[i * 3 + 2] = GOLD.b * e;
  }
  (P.pts.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true; (P.pts.geometry.getAttribute("color") as THREE.BufferAttribute).needsUpdate = true;
  (P.pts.material as THREE.PointsMaterial).size = 0.075 * s;
};

// ---------------------------------------------------------------- screen pictures (canvas, repainted per frame)
const silhouette = (g: Ctx, w: number, h: number) => { g.beginPath(); g.arc(w / 2, h * 0.36, h * 0.16, 0, TAU); g.moveTo(w * 0.16, h); g.bezierCurveTo(w * 0.18, h * 0.62, w * 0.36, h * 0.56, w / 2, h * 0.56); g.bezierCurveTo(w * 0.64, h * 0.56, w * 0.82, h * 0.62, w * 0.84, h); g.closePath(); };
const paint = (s: Screen, fn: (g: Ctx, w: number, h: number) => void) => { const g = s.layer.ctx; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); fn(g, s.w, s.h); g.restore(); s.tex.needsUpdate = true; };
/** a false-colour photon-count picture of a face and shoulders; level 0..1 = how bright the glow is */
const falseColor = (s: Screen, f: number, level: number) => paint(s, (g, w, h) => {
  g.fillStyle = "#05061a"; g.fillRect(0, 0, w, h);
  const ramp = ["#140c46", "#4b1a8a", "#b5287a", "#ff5a3c", "#ffb33a", "#fff4a8"];
  const cx = w / 2, cy = h * 0.4;
  for (let k = 0; k < 6; k++) {
    const rr = h * (0.62 - k * 0.09) * (0.75 + 0.35 * level);
    if (k / 5 > 0.2 + level * 0.85) break;
    g.save(); silhouette(g, w, h); g.clip();
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rr); rg.addColorStop(0, ramp[k]); rg.addColorStop(1, k ? "rgba(0,0,0,0)" : ramp[0]); g.fillStyle = rg; g.fillRect(0, 0, w, h); g.restore();
  }
  const r = rand(7); for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, tw = 0.5 + 0.5 * Math.sin(f / 5 + i); g.fillStyle = `rgba(255,220,120,${0.25 * tw * level})`; g.fillRect(x, y, 3, 3); }
  // a little brightness meter along the bottom
  g.fillStyle = "rgba(255,255,255,0.15)"; g.fillRect(w * 0.1, h * 0.9, w * 0.8, h * 0.04);
  const mg = g.createLinearGradient(w * 0.1, 0, w * 0.9, 0); ramp.forEach((c, i) => mg.addColorStop(i / 5, c)); g.fillStyle = mg; g.fillRect(w * 0.1, h * 0.9, w * 0.8 * level, h * 0.04);
});
const visiblePanel = (s: Screen, f: number, k: number) => paint(s, (g, w, h) => {
  g.fillStyle = "#04051a"; g.fillRect(0, 0, w, h);
  g.save(); silhouette(g, w, h); g.strokeStyle = "rgba(160,180,255,0.25)"; g.lineWidth = 4; g.stroke(); g.restore();
  const r = rand(21);
  for (let i = 0; i < 70; i++) {
    let x = 0, y = 0; for (let tries = 0; tries < 8; tries++) { x = w * (0.18 + r() * 0.64); y = h * (0.2 + r() * 0.8); const inHead = Math.hypot(x - w / 2, y - h * 0.36) < h * 0.16, inBody = y > h * 0.6 && Math.abs(x - w / 2) < w * 0.3; if (inHead || inBody) break; }
    const tw = Math.max(0, Math.sin(f / 4 + i * 2.3)), a = tw * k; if (a < 0.05) continue;
    const rg = g.createRadialGradient(x, y, 0, x, y, 16); rg.addColorStop(0, `rgba(255,230,140,${a})`); rg.addColorStop(1, "rgba(255,200,80,0)"); g.fillStyle = rg; g.fillRect(x - 16, y - 16, 32, 32);
  }
});
const thermalPanel = (s: Screen, f: number, k: number) => paint(s, (g, w, h) => {
  g.fillStyle = "#0a0a3a"; g.fillRect(0, 0, w, h);
  g.save(); silhouette(g, w, h); g.clip();
  const ramp: [number, string][] = [[0, "#fffbe0"], [0.25, "#ffd23a"], [0.5, "#ff7a1a"], [0.75, "#d81e5b"], [1, "#4a1a8a"]];
  const head = g.createRadialGradient(w / 2, h * 0.38, 0, w / 2, h * 0.38, h * 0.2); ramp.forEach(([t, c]) => head.addColorStop(t, c)); g.fillStyle = head; g.fillRect(0, 0, w, h * 0.56);
  const body = g.createRadialGradient(w / 2, h * 0.85, 0, w / 2, h * 0.85, h * 0.45); ramp.forEach(([t, c]) => body.addColorStop(t, c)); g.fillStyle = body; g.fillRect(0, h * 0.54, w, h);
  g.restore();
  g.fillStyle = `rgba(10,10,58,${1 - k})`; g.fillRect(0, 0, w, h);
  void f;
});

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Bg; vig?: number; labels?: Label[]; wash?: [string, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const BASE: Name[] = ["lab", "wall", "bench", "lamp", "flasks", "mike"];
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "glowWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "glowCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 200));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, BASE);
  for (const s of w.sparkles.children) s.visible = false;
  w.glowLight.intensity = 0; w.lamp.spot.intensity = 30; (w.lamp.bulb.material as THREE.MeshBasicMaterial).color.set("#fff1c4").multiplyScalar(2.5); (w.lamp.glow.material as THREE.MeshBasicMaterial).opacity = 0.5;
  w.sam.root.scale.setScalar(1); w.capsule.scale.setScalar(1); w.magnifier.scale.setScalar(1);
  w.win.sky.color.set("#121845"); w.win.sun.visible = false; (w.win.sunGlow.material as THREE.MeshBasicMaterial).opacity = 0; (w.win.light.material as THREE.MeshBasicMaterial).opacity = 0; w.key.color.set("#fff1dc");
  const out = fn(w, f, local, cam, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  backdrop(ctx, env, out.bg ?? LAB);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.3, "#03051a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};
const lampOff = (w: World, off: number) => {
  w.lamp.spot.intensity = 30 * (1 - off); (w.lamp.bulb.material as THREE.MeshBasicMaterial).color.set("#fff1c4").multiplyScalar(0.25 + 2.25 * (1 - off)); (w.lamp.glow.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - off);
};

// 1 · YOU ARE GLOWING! In the lab, Mike reaches over and switches off the desk lamp beside Sam; the room goes
// dark, only Mike's eyes and the flasks glow, then a faint golden shimmer rises off Sam. Slow push in.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...BASE, "sam", "photons"]);
  const reach = tween(l, 8, 26, E.outBack) * (1 - tween(l, 46, 60, E.inOutSine)), off = tween(l, 30, 40, E.inOutSine);
  poseSam(w, f, { at: [0.5, 0, -0.55], yaw: -0.25, headYaw: l < 40 ? -0.45 : 0.15 * tween(l, 40, 60), armL: [0.15, 0.1, 0.25], armR: [0.15, 0.1, 0.25] });
  poseMike(w, f, { at: [-0.7, 0, -1.05], yaw: 0.35, surprise: 0.3 * off, look: l < 44 ? v3(-0.4, 1.1, -1.7) : v3(0.4, 1.4, 0), arms: { right: { target: v3(-0.42, 1.02, -1.6), weight: reach } } });
  w.stars.visible = off > 0.6;
  lampOff(w, off);
  photonsAt(w, f, 0.6 * tween(l, 58, 90, E.inOutSine), { spread: 0.35, bright: 0.9 });
  w.glowLight.position.copy(wp(w.sam.head)).add(v3(0.1, 0.1, 0.45)); w.glowLight.intensity = 2.2 * tween(l, 40, 90);
  const dark = off;
  lightAt(w, v3(0, 1, -0.8), { key: 1 - 0.92 * dark, rimA: 1 - 0.6 * dark, rimB: 1 - 0.75 * dark, fill: 1 - 0.85 * dark, env: 1 - 0.8 * dark });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0, 1.45, 4.3 - 0.9 * t], [0.0, 1.05, -0.7], 46), bg: dark > 0.5 ? DARK : LAB, exposure: 1 - 0.1 * dark, vig: 0.3 + 0.15 * dark };
};

// 2 · INVISIBLE LIGHT. Sam, a soft silhouette against the black lab, lifts a hand and looks at it: an
// exaggerated golden glow drifts off the skin. Mike watches. Gentle orbit.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["lab", "sam", "photons", "mike", "stars"]);
  const lift = tween(l, 10, 30, E.inOutSine);
  poseSam(w, f, { at: [0.15, 0, -0.4], yaw: 0, headYaw: -0.25 * lift, headTilt: -0.08 * lift, armL: [0.15, 0.1, 0.25], armR: [0.25, 1.1 * lift, 1.3 * lift] });
  poseMike(w, f, { at: [-0.62, 0, -0.05], yaw: 0.55, surprise: 0.4, look: wp(w.sam.head) });
  photonsAt(w, f, 0.55 + 0.45 * tween(l, 0, 30), { spread: 0.5 });
  w.glowLight.position.copy(wp(w.sam.head)).add(v3(0.1, 0.1, 0.45)); w.glowLight.intensity = 2.0;
  lightAt(w, v3(0.15, 1.1, -0.4), { key: 0.12, rimA: 0.9, rimB: 0.7, fill: 0.18, env: 0.25 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.25 + 0.45 * t, R = 3.6;
  return { cam: look([0.1 + Math.sin(a) * R, 1.45, -0.4 + Math.cos(a) * R], [0.0, 1.15, -0.4], 46), bg: DARK, vig: 0.42 };
};

// 3 · 1,000× TOO FAINT. On a round stand, a bright reference lamp beside one tiny dim photon under a glass
// dome; Mike peers at the photon through his magnifier. The camera moves from the lamp to the photon.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["lab", "stand", "mike", "magnifier", "sparkles", "stars"]);
  w.stand.root.position.set(0.15, 0, -0.5); w.stand.root.updateMatrixWorld(true);
  const lampP = wp(w.stand.ref).add(v3(0, 0.8, 0)), dimP = wp(w.stand.dim).add(v3(0, 0.8, 0));
  const peer = tween(l, 30, 46, E.outBack);
  poseMike(w, f, { at: [0.95, 0.16, 0.35], yaw: -0.45, surprise: 0.5 * peer, look: dimP, arms: { right: { target: dimP.clone().lerp(v3(0.95, 0.75, 0.35), 0.45), weight: peer } } });
  const mg = w.magnifier, h = handOf(w, "right"); mg.visible = true; mg.position.copy(h).add(v3(0, -0.08, 0.02)); mg.rotation.set(0, -0.6, 0.15); mg.scale.setScalar(0.9);
  if (l > 50) sparkle(w, f, dimP, 0.18, 5, 3, 0.35);
  w.stand.refLight.intensity = 6 * (1 - 0.3 * tween(l, 40, 80));
  lightAt(w, v3(0.15, 0.8, -0.5), { key: 0.45, rimA: 0.9, rimB: 0.8, fill: 0.4, env: 0.4 });
  const t = tween(l, 10, 70, E.inOutCubic), tgt = lampP.clone().lerp(dimP, t);
  return { cam: look([tgt.x * 0.5 + 0.1, 1.55, 4.3 - 0.6 * t], [tgt.x * 0.6 + 0.1, tgt.y - 0.25, tgt.z], 46), bg: DARK, vig: 0.38, labels: [
    { at: lampP, text: "EYES CAN SEE", color: "#ffe9a8", k: seg(l, 8, 18) * (1 - seg(l, 60, 70)), dx: 20, dy: -190 },
    { at: dimP, text: "YOUR GLOW", color: "#ffd34a", k: seg(l, 54, 64), dx: -120, dy: -170 },
  ] };
};

// 4 · INSIDE YOUR CELLS. A block of skin, cut open: rounded cells on top, pink dermis, yellow fat. Mike's tiny
// capsule flies down to one glowing cell and the camera dives after it, into a warm flash.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["skin", "capsule", "mike", "sparkles"]);
  w.skin.root.position.set(0, 0.6, -0.6); w.skin.root.rotation.set(0.12, -0.25, 0); w.skin.root.updateMatrixWorld(true);
  const tgt = wp(w.skin.target), t = tween(l, 0, len, E.inCubic), go = tween(l, 0, 56, E.inOutSine);
  (w.skin.target.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.4 + 0.4 * Math.sin(f / 5);
  const start = v3(-1.2, 2.2, 1.2);
  capsuleMike(w, f, [start.x + (tgt.x + 0.1 - start.x) * go, start.y + (tgt.y + 0.32 - start.y) * go, start.z + (tgt.z + 0.25 - start.z) * go], 0.32 * (1 - 0.5 * go), { yaw: 0.6, surprise: 0.3, look: tgt });
  sparkle(w, f, tgt, 0.3, 6, 5, 0.4);
  lightAt(w, tgt, { from: v3(2, 6, 5), key: 1.0, rimA: 1.2, rimB: 1.0, fill: 1.0 });
  const pos = v3(0.3, 2.4, 3.8).lerp(tgt.clone().add(v3(0.05, 0.25, 0.55)), t);
  return { cam: look([pos.x, pos.y, pos.z], [tgt.x, tgt.y + 0.05 * (1 - t), tgt.z], 46), bg: CELL, vig: 0.3, wash: ["#ffd6e6", seg(l, 56, 72)], labels: [
    { at: tgt, text: "ONE CELL", color: "#ff9ec4", k: seg(l, 12, 22) * (1 - seg(l, 44, 52)), dx: 160, dy: -150 },
  ] };
};

// 5 · CHEMISTRY MAKES LIGHT. Inside the cell (nucleus, mitochondria, ribbons of ER): a red reactive-oxygen
// pair drifts in and bumps a blue molecule, which turns warm gold and quivers, excited. Slow tracking.
const molAt = (w: World, i: number, at: THREE.Vector3, f: number, gold: number) => {
  const m = w.cell.mols[i]; m.root.visible = true; m.root.position.copy(at); m.root.rotation.set(f / 70 + i, f / 55 + i * 2, 0);
  const jit = gold > 0.3 ? 0.012 * gold : 0; m.root.position.add(v3(Math.sin(f * 1.7 + i) * jit, Math.cos(f * 2.1) * jit, 0));
  m.mat.color.set("#4f8dff").lerp(new THREE.Color("#ffc23a"), gold); m.mat.emissive.set("#2a5bff").lerp(new THREE.Color("#ff9a1a"), gold); m.mat.emissiveIntensity = 0.25 + 0.9 * gold;
  (m.glow.material as THREE.MeshBasicMaterial).opacity = 0.55 * gold; m.root.scale.setScalar(1 + 0.08 * gold * Math.sin(f / 2));
};
const cellSet = (w: World, f: number) => {
  w.cell.root.position.set(0, 0, 0); w.cell.root.visible = true;
  w.cell.nucleus.rotation.y = f / 200; w.cell.mitos.forEach((m, i) => { m.rotation.x += 0; m.position.y += 0; m.rotation.y = i + f / 160; });
  w.cell.er.forEach((e, i) => (e.position.y = 0.4 + 0.04 * Math.sin(f / 30 + i)));
  w.cell.photon.visible = false; w.cell.trail.forEach((t) => (t.visible = false)); w.cell.ros.visible = false;
};
const MOLS = [v3(0.35, 1.2, 0.2), v3(-0.85, 0.75, -0.6), v3(1.05, 0.5, -0.9)];
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["cell", "capsule", "mike", "sparkles"]);
  cellSet(w, f);
  const hit = 66, gold = tween(l, hit, hit + 14, E.outCubic);
  MOLS.forEach((p, i) => molAt(w, i, p.clone().add(v3(0, 0.05 * Math.sin(f / 20 + i), 0)), f, i === 0 ? gold : 0));
  const ros = w.cell.ros, rt = tween(l, 6, hit, E.inOutSine), bounce = tween(l, hit, hit + 30, E.outCubic);
  ros.visible = true; ros.position.copy(v3(-1.3, 1.9, 0.6).lerp(MOLS[0].clone().add(v3(-0.32, 0.14, 0.05)), rt)).add(v3(-0.6 * bounce, 0.45 * bounce, 0.2 * bounce)); ros.rotation.set(0, f / 20, f / 30);
  if (l > hit) sparkle(w, f, MOLS[0], 0.4, 8, 7, 0.5);
  capsuleMike(w, f, [-1.25, 0.15, 0.9], 0.55, { yaw: 0.5, surprise: 0.6 * gold, look: MOLS[0] });
  lightAt(w, MOLS[0], { from: v3(2, 5, 5), key: 1.0, rimA: 1.3, rimB: 1.2, fill: 1.1 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.55 - 0.6 * t, 1.35, 3.4], [0.2 - 0.3 * t, 1.0, -0.3], 50), bg: CELL, vig: 0.32, labels: [
    { at: ros.position.clone(), text: "REACTIVE OXYGEN", color: "#ff5a6a", k: seg(l, 12, 22) * (1 - seg(l, 60, 66)), dx: 60, dy: -170 },
    { at: MOLS[0].clone(), text: "EXCITED!", color: "#ffc23a", k: seg(l, 100, 110), dx: 120, dy: -170 },
  ] };
};

// 6 · TINY PHOTONS. The excited gold molecule calms back to blue and lets go of one golden photon, which
// streaks away leaving a trail; Mike, in his capsule, follows it with wide eyes. Macro follow.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["cell", "capsule", "mike", "sparkles"]);
  cellSet(w, f);
  const relax = tween(l, 12, 44, E.inOutSine), emit = 40;
  MOLS.forEach((p, i) => molAt(w, i, p.clone().add(v3(0, 0.05 * Math.sin(f / 20 + i), 0)), f, i === 0 ? 1 - relax : 0));
  const ph = w.cell.photon, pt = Math.max(0, l - emit) / 60, path = (u: number) => MOLS[0].clone().add(v3(0.2 + 0.55 * u, 0.15 + 0.75 * u + 0.15 * Math.sin(u * 5), 1.1 * u));
  ph.visible = l > emit; ph.position.copy(path(E.outCubic(Math.min(1, pt)))); ph.scale.setScalar(E.outBack(seg(l, emit, emit + 8)) * (1 + 0.15 * Math.sin(f / 2)));
  w.cell.trail.forEach((tr, i) => { const u = E.outCubic(Math.min(1, Math.max(0, pt - (i + 1) * 0.035))); tr.visible = l > emit + 2 + i; tr.position.copy(path(u)); });
  if (l > emit) sparkle(w, f, ph.position, 0.3, 6, 9, 0.45);
  capsuleMike(w, f, [-0.95, 0.35, 0.95], 0.55, { yaw: 0.45, surprise: 0.9 * seg(l, emit, emit + 8), joy: l > 85, look: l > emit ? ph.position : MOLS[0] });
  lightAt(w, MOLS[0], { from: v3(2, 5, 5), key: 1.0, rimA: 1.3, rimB: 1.2, fill: 1.1 });
  const t = tween(l, 0, len, E.inOutSine), foc = MOLS[0].clone().lerp(ph.visible ? ph.position : MOLS[0], 0.5 * seg(l, emit, emit + 40));
  return { cam: look([foc.x + 0.1, foc.y + 0.25, foc.z + 3.0 - 0.3 * t], [foc.x, foc.y - 0.1, foc.z], 48), bg: CELL, vig: 0.32, labels: [
    { at: ph.position.clone(), text: "PHOTON", color: "#ffd34a", k: seg(l, emit + 10, emit + 18), dx: -190, dy: -120 },
  ] };
};

// 7 · SPECIAL CAMERAS. The sealed dark lab: a sensitive camera on a tripod, its red light blinking, aimed at
// Sam (face and hands bare); Mike works the camera. A faint (exaggerated) glow on Sam. Slow pan.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["lab", "wall", "flasks", "bench", "lamp", "sam", "photons", "mike", "cam", "stars"]);
  lampOff(w, 1);
  poseSam(w, f, { at: [0.55, 0, -1.0], yaw: -0.35, headYaw: 0.15, armL: [0.35, 0.6, 1.2], armR: [0.35, 0.6, 1.2] });
  const c = w.cam; c.position.set(-0.2, 0, 0.15); c.rotation.set(0, Math.atan2(0.55 - -0.2, -1.0 - 0.15), 0); c.scale.setScalar(1);
  const led = c.getObjectByName("led") as THREE.Mesh; (led.material as THREE.MeshBasicMaterial).color.set("#ff3355").multiplyScalar(f % 30 < 15 ? 2.5 : 0.4);
  c.updateMatrixWorld(true);
  poseMike(w, f, { at: [-0.72, 0, -0.05], yaw: 0.75, look: l < 60 ? wp(c).add(v3(0, 1.4, 0)) : wp(w.sam.head), arms: { right: { target: wp(c).add(v3(-0.1, 1.38, 0.05)), weight: tween(l, 4, 18, E.outBack) } } });
  photonsAt(w, f, 0.5 * tween(l, 40, 80), { spread: 0.35, bright: 0.7 });
  w.glowLight.position.copy(wp(w.sam.head)).add(v3(0.1, 0.1, 0.45)); w.glowLight.intensity = 1.6 * tween(l, 0, 40);
  lightAt(w, v3(0, 1, -0.3), { key: 0.22, rimA: 0.8, rimB: 0.6, fill: 0.25, env: 0.3 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.6 + 0.8 * t, 1.6, 3.9], [-0.15 + 0.45 * t, 1.05, -0.3], 50), bg: DARK, vig: 0.4, labels: [
    { at: wp(c).add(v3(0, 1.5, 0)), text: "2009", color: "#62e8ff", k: seg(l, 8, 16) * (1 - seg(l, 120, 130)), dx: -60, dy: -260 },
  ] };
};

// 8 · GLOW CHANGES. Time-lapse: through the lab window the sky goes from morning to a golden afternoon to
// evening while a monitor shows false-colour pictures of the glow, dim, brightest, dimmer. Lateral move.
const SKY: [number, string][] = [[0, "#bfe4ff"], [0.5, "#ffd27a"], [0.72, "#ff9a5a"], [1, "#2a2a6a"]];
const skyAt = (u: number) => { let a = SKY[0], b = SKY[SKY.length - 1]; for (let i = 0; i < SKY.length - 1; i++) if (u >= SKY[i][0] && u <= SKY[i + 1][0]) { a = SKY[i]; b = SKY[i + 1]; } return new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), (u - a[0]) / Math.max(1e-6, b[0] - a[0])); };
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["lab", "wall", "flasks", "bench", "lamp", "mike", "screen0"]);
  lampOff(w, 1);
  const u = tween(l, 4, 136, E.inOutSine), level = 0.15 + 0.85 * Math.exp(-(((u - 0.55) / 0.22) ** 2));
  w.win.sky.color.copy(skyAt(u)); w.win.sun.position.set(-0.45 + 0.9 * u, -0.1 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.15)), 0.005); w.win.sun.visible = u < 0.9; w.win.sunGlow.position.copy(w.win.sun.position).setZ(0.004);
  (w.win.sun.material as THREE.MeshBasicMaterial).color.set(u < 0.6 ? "#fff2b0" : "#ffb070"); (w.win.sunGlow.material as THREE.MeshBasicMaterial).opacity = 0.6 * (u < 0.9 ? 1 : 0);
  (w.win.light.material as THREE.MeshBasicMaterial).color.copy(skyAt(u)); (w.win.light.material as THREE.MeshBasicMaterial).opacity = 0.18 * (1 - 0.7 * seg(u, 0.75, 1));
  const s = w.screens[0]; s.root.position.set(0.45, 0, -1.0); s.root.rotation.y = -0.15; falseColor(s, f, level);
  poseMike(w, f, { at: [-0.5, 0, -0.1], yaw: 0.35, surprise: 0.3 + 0.4 * level, joy: level > 0.85, look: wp(s.root).add(v3(0, 1.45, 0)), arms: { right: { target: wp(s.root).add(v3(-0.55, 1.2, 0.3)), weight: tween(l, 70, 84, E.outBack) * (1 - tween(l, 120, 134)) } } });
  const dayLight = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 1.1));
  lightAt(w, v3(-0.4, 1.1, -1.2), { from: v3(-1.6, 3.5, -2.2).add(v3(0, 0, 3)), key: 0.45 * dayLight, rimA: 0.7, rimB: 0.4 + 0.6 * dayLight, fill: 0.3 + 0.4 * dayLight });
  w.key.color.copy(skyAt(u)).lerp(new THREE.Color("#ffffff"), 0.4);
  const t = tween(l, 0, len, E.inOutSine), clock = u < 0.33 ? "10 AM" : u < 0.78 ? "4 PM" : "10 PM";
  return { cam: look([-0.7 + 0.8 * t, 1.6, 3.6], [-0.45 + 0.6 * t, 1.4, -1.2], 50), bg: LAB, vig: 0.35, labels: [
    { at: wp(w.win.root).add(v3(0, 0.75, 0)), text: clock, color: u < 0.33 ? "#bfe4ff" : u < 0.78 ? "#ffd27a" : "#9a8cff", k: seg(l, 6, 14), dx: 30, dy: -90 },
    { at: wp(s.root).add(v3(0.5, 1.9, 0)), text: level > 0.8 ? "BRIGHTEST" : "GLOW LEVEL", color: "#ffb35a", k: seg(l, 20, 30), dx: 0, dy: -110 },
  ] };
};

// 9 · NOT BODY HEAT. Two separate panels: on the left, a few golden visible photons; on the right, the warm
// thermal (infrared) picture of the same person. Mike looks from one to the other. Slow dolly.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["lab", "wall", "flasks", "mike", "screen1", "screen2", "stars"]);
  const A = w.screens[1], B = w.screens[2];
  A.root.position.set(-0.62, 0, -0.9); A.root.rotation.y = 0.18; B.root.position.set(0.62, 0, -0.9); B.root.rotation.y = -0.18;
  visiblePanel(A, f, tween(l, 2, 20)); thermalPanel(B, f, tween(l, 40, 60));
  const pa = wp(A.root).add(v3(0, 1.35, 0)), pb = wp(B.root).add(v3(0, 1.35, 0));
  poseMike(w, f, { at: [0, 0, 0.15], yaw: 0, look: l < 40 ? pa : pb, surprise: 0.3, arms: l < 40 ? { left: { target: pa.clone().lerp(v3(0, 0.9, 0.15), 0.55), weight: tween(l, 6, 18, E.outBack) * (1 - tween(l, 34, 42)) } } : { right: { target: pb.clone().lerp(v3(0, 0.9, 0.15), 0.55), weight: tween(l, 44, 56, E.outBack) } } });
  lightAt(w, v3(0, 1, -0.5), { key: 0.5, rimA: 0.9, rimB: 0.9, fill: 0.5, env: 0.5 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0, 1.45, 3.9 - 0.6 * t], [0, 1.25, -0.6], 50), bg: DARK, vig: 0.36, labels: [
    { at: pa.clone().add(v3(0, 0.62, 0)), text: "VISIBLE GLOW", color: "#ffd34a", k: seg(l, 8, 18), dx: -20, dy: -80 },
    { at: pb.clone().add(v3(0, 0.62, 0)), text: "INFRARED HEAT", color: "#ff6a5a", k: seg(l, 46, 56), dx: 20, dy: -170 },
  ] };
};

// 10 · HIDDEN SUPERPOWER? A dark, starry science exhibit: Sam waves, Mike waves, and a cartoon firefly loops
// between them, its lantern the only real glow; a brief golden overlay shows Sam's own (invisible) glow.
// The camera pulls back.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["lab", "wall", "flasks", "sam", "photons", "mike", "fly", "sparkles", "stars"]);
  const wave = tween(l, 60, 72, E.outBack), sw = Math.sin(l / 3.2);
  poseSam(w, f, { at: [0.5, 0, -0.6], yaw: -0.3, headYaw: l < 50 ? -0.2 : 0.1, armL: [0.15, 0.1, 0.25], armR: [0.4 + 2.0 * wave, 0.25 * wave, 0.4 + 0.9 * wave + 0.35 * sw * wave] });
  poseMike(w, f, { at: [-0.6, 0, 0.1], yaw: 0.4, joy: true, look: l < 48 ? wp(w.sam.head) : v3(-0.4, 1.0, 5), arms: { right: { offset: [0.08 + 0.1 * Math.sin(l / 3), 0.4, 0.08], weight: tween(l, 70, 82, E.outBack) } } });
  const ov = tween(l, 14, 26, E.inOutSine) * (1 - tween(l, 46, 60, E.inOutSine));
  photonsAt(w, f, 0.8 * ov, { spread: 0.45 }); w.glowLight.position.copy(wp(w.sam.head)).add(v3(0, 0, 0.3)); w.glowLight.intensity = 0.8 * ov;
  const fa = f / 22, fly = w.fly; fly.root.position.set(-0.05 + 0.45 * Math.cos(fa), 1.9 + 0.18 * Math.sin(fa * 2), -0.2 + 0.3 * Math.sin(fa)); fly.root.rotation.set(0.15, Math.atan2(-0.45 * Math.sin(fa), 0.3 * Math.cos(fa)) , 0); fly.root.scale.setScalar(1.25 * E.outBack(seg(l, 0, 14)));
  const flap = Math.sin(f * 1.6) * 0.6; fly.wings.forEach((wg) => (wg.parent!.rotation.set(0.2, 0, wg.userData.sx * (0.5 + flap))));
  const lit = 1 + 0.6 * seg(l, 44, 54) * (1 - seg(l, 90, 110)); (fly.lantern.material as THREE.MeshBasicMaterial).color.set("#d8ff6a").multiplyScalar(2.2 * lit); fly.light.intensity = 3 * lit; (fly.glow.material as THREE.MeshBasicMaterial).opacity = 0.55 * lit;
  sparkle(w, f, v3(0, 1.6, -0.3), 1.0, 12, 21, 0.7);
  lightAt(w, v3(0, 1, -0.3), { key: 0.35, rimA: 0.9, rimB: 0.8, fill: 0.35, env: 0.45 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0, 1.4 + 0.1 * t, 3.4 + 1.2 * t], [0.0, 1.15, -0.3], 50), bg: DARK, vig: 0.38, labels: [
    { at: wp(fly.root), text: "FIREFLY: VISIBLE", color: "#d8ff6a", k: seg(l, 46, 56) * (1 - seg(l, 96, 104)), dx: -40, dy: -150 },
    { at: wp(w.sam.head).add(v3(0.1, 0.1, 0)), text: "YOU: INVISIBLE", color: "#ffd34a", k: seg(l, 20, 30) * (1 - seg(l, 96, 104)), dx: 120, dy: 140 },
  ] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(glowScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const glow: Film = {
  meta: { title: "Your Body Glows in the Dark", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 180,
    score: { tempo: BPM, form: "mystery dark cells chemistry camera day heat finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
