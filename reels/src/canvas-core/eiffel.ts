// THE EIFFEL TOWER GROWS TALLER IN SUMMER! A ~41 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          on the lawn under the Eiffel Tower, Mike holds up a tiny measuring tape in disbelief: the
//                   tower grows in summer, and nobody adds any metal (the toolbox stays shut).
//   Transformation: sunshine warms the iron, its atoms jiggle and spread apart, so the tower grows a little,
//                   shrinks again in winter, leans away from the Sun, and its tip traces a loop over a day.
//   Payoff:         all of it is normal and safe; Mike waves beside a model tower between a sun and a snowflake.
// The token: the tower's tip (Mike's tape points at it, the guide lines measure it, it traces the loop).
//
// Clock: the narration (Kokoro, voice af_heart; films/eiffel/narration.json, baked in eiffelVoice.ts) is
// measured first; every cut sits on the 100 bpm grid (a beat = 18 frames) just before its line.
// ALL MOVEMENT IS EXAGGERATED: the real tower changes height by centimetres over the year and its summit's
// loop on a sunny day is about 15 cm across. The atom lattice is an illustration, not a measurement. Every
// value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./eiffelVoice";
import { eiffelScore } from "./eiffelScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { posePerson } from "./glowWorld";
import { buildWorld, showOnly, tintTower, towerTop, setSeason, poseAtoms, snowAt, P1, type World, type Name, type Tower, type Tint } from "./eiffelWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100;
const T = VOICE.timing;
const N = 1224;                                                              // 17 bars: the voice (1208) up to the bar
const CUTS = [0, 108, 198, 288, 414, 522, 630, 774, 918, 1026, N];           // each just before its line, on the grid
const TITLES = ["IT ACTUALLY GROWS!", "NO EXTRA METAL", "SUMMER HEAT", "THERMAL EXPANSION", "A TINY CHANGE", "WINTER SHRINKS IT", "THE SUN MOVES IT", "15 CM PATH", "COMPLETELY NORMAL", "FOLLOW FOR MORE"];
const TITLE_ACCENT = ["#ffd34a", "#ff6a5a", "#ffb35a", "#ff9a4a", "#ffd34a", "#7fc8ff", "#ffb35a", "#ffd34a", "#7dff9a", "#ffd34a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const S = 30;                                                                // the big tower: 1 unit = 100 m, shown at 30 m a unit (99 m tall)
const MZ = 165;                                                              // where Mike stands on the avenue, 165 m from the tower

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const SKY: Bg = { top: "#3a96ff", mid: "#8fcbff", low: "#d6eaff", glow: "rgba(255,244,214,0.28)" };
const WINTER: Bg = { top: "#8297bd", mid: "#bccbe2", low: "#e4ecf7", glow: "rgba(255,255,255,0.22)" };
const EVENING: Bg = { top: "#4b5bb8", mid: "#ff9f7a", low: "#ffd9a8", glow: "rgba(255,200,140,0.3)" };
const COLD: Bg = { top: "#18275e", mid: "#22316f", low: "#0b1236", glow: "rgba(120,200,255,0.22)" };
const HOT: Bg = { top: "#4a1d5c", mid: "#9a3a52", low: "#2a0c2a", glow: "rgba(255,170,90,0.32)" };
const backdrop = (ctx: Ctx, env: Env, o: Bg, alpha = 1) => {
  if (alpha <= 0) return;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top); g.addColorStop(0.55, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  if (o.glow) { const rg = ctx.createRadialGradient(env.W * 0.5, env.H * 0.42, 0, env.W * 0.5, env.H * 0.42, env.H * 0.55); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H); }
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
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly); ctx.stroke();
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
/** place a tower: at a point, a size, a growth (height factor) and a lean (radians about x and z, from its feet) */
const placeTower = (tw: Tower, at: V3, scale: number, o: { grow?: number; leanX?: number; leanZ?: number; yaw?: number; tint?: Tint } = {}) => {
  tw.root.visible = true; tw.root.position.set(...at); tw.root.scale.setScalar(scale); tw.root.rotation.set(0, o.yaw ?? 0, 0);
  tw.body.scale.set(1, o.grow ?? 1, 1); tw.body.rotation.set(o.leanX ?? 0, 0, o.leanZ ?? 0);
  tintTower(tw, o.tint ?? {});
  tw.root.updateMatrixWorld(true);
};
/** a horizontal guide line (centre, length) drawn at a thickness scale s */
const guide = (g: THREE.Group, c: THREE.Vector3, len: number, s: number, vertical = false) => {
  g.visible = true; g.position.copy(c); g.scale.setScalar(s); g.rotation.set(0, 0, vertical ? Math.PI / 2 : 0);
  g.children[0].scale.x = len / s; g.children[1].position.x = -len / (2 * s); g.children[2].position.x = len / (2 * s);
};
const sunAt = (w: World, p: THREE.Vector3, size: number, f: number) => { const s = w.sun; s.root.visible = true; s.root.position.copy(p); s.root.scale.setScalar(size); s.rays.rotation.z = f / 60; };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Bg; bg2?: [Bg, number]; vig?: number; labels?: Label[]; wash?: [string, number]; fog?: string };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const BASE: Name[] = ["lawn", "tower", "mike"];
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "eiffelWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "eiffelCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.1, 2000));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, BASE);
  // reset everything shared between shots (the world is memoised)
  for (const s of w.sparkles.children) s.visible = false;
  setSeason(w.lawn, false);
  placeTower(w.tower, [0, 0, 0], S);
  w.models.forEach((m) => placeTower(m, [0, -50, 0], 0.3)); w.models.forEach((m) => (m.root.visible = false));
  (w.tower.beaconHalo.material as THREE.MeshBasicMaterial).opacity = 0;
  w.scarf.visible = false; w.thumb.visible = false; w.badge.position.set(0, -0.22, 0.335); w.badge.rotation.set(0.55, 0, 0);
  w.warmLight.intensity = 0; w.coolLight.intensity = 0; w.key.color.set("#fff0d6"); w.fill.color.set("#cfe8ff");
  (w.scene.fog as THREE.Fog).color.set("#d6eaff");
  w.loop.geometry.setDrawRange(0, Infinity); w.capsule.scale.setScalar(1);
  w.plinths.forEach((p) => { p.root.position.set(0, -50, 0); p.root.scale.set(1, 1, 1); });
  const out = fn(w, f, local, cam, len);
  if (out.fog) (w.scene.fog as THREE.Fog).color.set(out.fog);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  backdrop(ctx, env, out.bg ?? SKY);
  if (out.bg2) backdrop(ctx, env, out.bg2[0], out.bg2[1]);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.22, "#0a1240");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};
const TOP = () => v3(0, 3.3 * S, 0);
const SUNDIR = v3(-0.55, 0.62, 0.55);                                        // the summer sun: high, front left

// 1 · IT ACTUALLY GROWS! Mike on the avenue under the tower pulls out a tiny measuring tape, stretches it up
// towards the summit, looks up in disbelief, and the tape flops. Slow dolly in.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...BASE, "tape"]);
  const raise = tween(l, 6, 22, E.outBack), ext = tween(l, 18, 52, E.outCubic), flop = tween(l, 74, 86, E.outBack);
  poseMike(w, f, { at: [-0.55, 0, MZ], yaw: 0.3, surprise: 0.6 * tween(l, 40, 56), look: l < 30 ? v3(0.3, 1.4, MZ + 2) : TOP(), lift: 0.03 * Math.sin(l / 4) * seg(l, 56, 74),
    arms: { right: { target: v3(-0.15, 1.05, MZ + 0.25), weight: raise } } });
  const h = handOf(w, "right"), t = w.tape; t.root.visible = true; t.root.position.copy(h).add(v3(0.03, 0.02, 0.04)); t.root.rotation.set(0, 0.25, -0.1);
  t.blade.scale.set(1, 0.02 + 0.55 * ext, 1); t.blade.rotation.z = 0.06 * Math.sin(l / 5) * ext - 1.2 * flop; (t.hook as THREE.Mesh).scale.set(1, 1 / Math.max(0.05, t.blade.scale.y), 1); t.hook.position.y = 1;
  if (l > 40 && l < 80) sparkle(w, f, TOP().add(v3(0, -4, 0)), 6, 6, 3, 9);
  lightAt(w, v3(-0.2, 0.8, MZ), { dir: SUNDIR });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.3, 1.35, MZ + 6.0 - 1.4 * k], [-0.05, 4.4 + 0.2 * k, MZ - 10], 50) };
};

// 2 · NO EXTRA METAL. At the foot of one leg, Mike holds his magnifier up to a riveted girder: the same beams
// as ever; his red toolbox sits closed beside him. Gentle orbit.
const LEG = v3(-0.52 * S, 0, 0.52 * S);
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...BASE, "magnifier", "toolbox"]);
  const at: V3 = [LEG.x + 2.2, 0, LEG.z + 3.6], beam = v3(LEG.x + 1.1, 0.75, LEG.z + 2.55);
  const peer = tween(l, 6, 22, E.outBack);
  poseMike(w, f, { at, yaw: 0.15, surprise: 0.35 * peer, look: beam, arms: { left: { target: beam.clone().lerp(v3(at[0], 0.8, at[2]), 0.5), weight: peer } } });
  const mg = w.magnifier, h = handOf(w, "left"); mg.position.copy(h).add(v3(0, -0.06, 0)); mg.rotation.set(0, Math.PI / 2 - 0.5, -0.25); mg.scale.setScalar(0.9);
  w.toolbox.position.set(at[0] + 0.8, 0, at[2] + 0.25); w.toolbox.rotation.set(0, -0.35, 0);
  if (l > 30) sparkle(w, f, beam, 0.5, 4, 5, 0.6);
  lightAt(w, v3(at[0], 0.8, at[2]), { dir: v3(0.5, 0.75, 0.6), fill: 1.1 });
  const a = -0.2 + 0.35 * tween(l, 0, len, E.inOutSine), R = 3.6, c = v3(at[0] - 0.45, 0.9, at[2] - 0.3);
  return { cam: look([c.x + Math.sin(a) * R, 1.25, c.z + Math.cos(a) * R], [c.x - 0.1, 1.3, c.z], 50), labels: [
    { at: beam, text: "SAME METAL", color: "#ffd34a", k: seg(l, 26, 36), dx: -40, dy: -260 },
  ] };
};

// 3 · SUMMER HEAT. Sunshine sweeps across the tower, which warms from bronze to a hot amber glow; beside Mike a
// thermometer without markings rises. The camera cranes up from Mike to the summit.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...BASE, "thermo", "sun"]);
  const heat = tween(l, 8, 70, E.inOutSine);
  placeTower(w.tower, [0, 0, 0], S, { tint: { warm: 0.75 * heat } });
  poseMike(w, f, { at: [-0.55, 0, MZ], yaw: 0.45, surprise: 0.4 * heat, joy: l > 70, look: l < 40 ? v3(0.45, 1.0, MZ + 0.1) : TOP(), arms: { left: { target: v3(-0.9, 1.25, MZ + 0.2), weight: tween(l, 20, 32, E.outBack) * 0.0 } } });
  const th = w.thermo; th.root.position.set(0.45, 0, MZ + 0.1); th.root.rotation.y = -0.3; th.liquid.scale.y = 0.15 + 0.9 * heat; th.liquid.position.y = 0.26 + 0.5 * (0.15 + 0.9 * heat); (th.glow.material as THREE.MeshBasicMaterial).opacity = 0.5 * heat;
  sunAt(w, v3(-210, 330, -260), 14, f);
  w.key.color.set("#fff0d6").lerp(new THREE.Color("#ffc27a"), heat * 0.7);
  if (l > 40) sparkle(w, f, TOP().add(v3(0, -30, 0)), 20, 10, 9, 22);
  lightAt(w, v3(0, 0.8, MZ), { dir: v3(-0.6, 0.6, 0.5), key: 1 + 0.25 * heat });
  const k = tween(l, 26, len, E.inOutCubic);
  return { cam: look([0.2, 1.2 + 2.4 * k, MZ + 4.8 + 0.8 * k], [0, 2.7 + 28 * k, MZ - 6 - 150 * k], 50), bg: SKY, labels: [
    { at: wp(th.root).add(v3(0, 1.3, 0)), text: "WARMER", color: "#ff6a5a", k: seg(l, 20, 30) * (1 - seg(l, 56, 64)), dx: 120, dy: -80 },
  ] };
};

// 4 · THERMAL EXPANSION. Into the iron: a lattice of shiny metal atoms on springy bonds. As it heats, the
// atoms jiggle harder and their spacing grows a little (exaggerated); Mike watches from his pod. Macro push in.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["atoms", "capsule", "mike", "sparkles"]);
  const heat = tween(l, 22, 96, E.inOutSine);
  w.atoms.root.position.set(0, 1.4, 0); w.atoms.root.rotation.set(0.25, -0.5 + l / 500, 0); poseAtoms(w.atoms, f, heat);
  capsuleMike(w, f, [-0.9, -0.75, 2.2], 0.5, { yaw: 0.6, surprise: 0.3 + 0.5 * heat, joy: l > 100, look: v3(0, 1.4, 0) });
  if (heat > 0.5) sparkle(w, f, v3(0, 1.4, 0), 1.6, 10, 11, 0.6);
  w.key.color.set("#dfe9ff").lerp(new THREE.Color("#ffd2a0"), heat);
  lightAt(w, v3(0, 1.4, 0), { dir: v3(0.4, 0.8, 0.6), key: 1.0, rimA: 1.2, rimB: 1.2, fill: 0.7, env: 1.2 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.35 - 0.2 * k, 1.6, 7.6 - 1.6 * k], [0.0, 1.05, 0], 50), bg: COLD, bg2: [HOT, heat], vig: 0.32, wash: ["#fff4e0", 1 - seg(l, 0, 8)], labels: [
    { at: v3(0.55, 1.95, 0.6), text: "IRON ATOMS", color: "#9fe8ff", k: seg(l, 8, 18) * (1 - seg(l, 52, 60)), dx: 120, dy: -230 },
    { at: v3(0.0, 1.4, 0.0), text: "MORE SPACE", color: "#ffb35a", k: seg(l, 88, 98), dx: 90, dy: -300 },
  ] };
};

// 5 · A TINY CHANGE. Two identical model towers on plinths, bases level: a cool blue light on the left one,
// warm amber on the right. The warm one grows (exaggerated); guide lines mark both tops. Mike points up.
// Locked shot.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["lawn", "mike", "model0", "model1", "plinth0", "plinth1", "guide0", "guide1"]);
  const grow = tween(l, 24, 64, E.inOutSine), pL = w.plinths[0], pR = w.plinths[1];
  pL.root.position.set(-0.8, 0, MZ - 0.4); pR.root.position.set(0.8, 0, MZ - 0.4);
  placeTower(w.models[0], [-0.8, pL.top, MZ - 0.4], 0.3, { tint: { cool: 0.85 }, yaw: 0.3 });
  placeTower(w.models[1], [0.8, pR.top, MZ - 0.4], 0.3, { tint: { warm: 0.85 }, grow: 1 + 0.09 * grow, yaw: 0.3 });
  const hL = pL.top + 3.3 * 0.3, hR = pR.top + 3.3 * 0.3 * (1 + 0.09 * grow);
  guide(w.guides[0], v3(0, hL, MZ - 0.4), 2.5, 1.2); guide(w.guides[1], v3(0, hR, MZ - 0.4), 2.5 * seg(l, 20, 30) + 0.001, 1.2);
  w.coolLight.position.set(-1.3, 1.8, MZ + 0.5); w.coolLight.intensity = 5; w.warmLight.position.set(1.3, 1.8, MZ + 0.5); w.warmLight.intensity = 5;
  const point = tween(l, 60, 72, E.outBack);
  poseMike(w, f, { at: [0, 0, MZ + 0.3], yaw: 0, surprise: 0.4 * grow, look: l < 60 ? v3(0.8, 1.4, MZ) : v3(0.5, hR, MZ - 0.4), arms: { right: { target: v3(0.45, 1.4, MZ + 0.1), weight: point } } });
  lightAt(w, v3(0, 1.0, MZ), { dir: v3(0.1, 0.7, 0.8), key: 0.75, fill: 0.8 });
  return { cam: look([0, 1.45, MZ + 3.9], [0, 1.15, MZ - 0.4], 48), labels: [
    { at: v3(-0.8, hL, MZ - 0.4), text: "COLD", color: "#7fb0ff", k: seg(l, 8, 18), dx: 30, dy: -150 },
    { at: v3(0.8, hR, MZ - 0.4), text: "HOT", color: "#ffb35a", k: seg(l, 30, 40), dx: -30, dy: -170 },
  ] };
};

// 6 · WINTER SHRINKS IT. The same avenue in summer, a white whoosh, then snow: Mike in a scarf, snow on the trees,
// a frosty tower; a height marker by the summit slides down as the iron contracts. Seasonal match cut.
const s6: ShotFn = (w, f, l, cam, len) => {
  const winter = l >= 30;
  showOnly(w, [...BASE, "guide2", ...(winter ? (["snow"] as Name[]) : [])]);
  setSeason(w.lawn, winter);
  const shrink = winter ? tween(l, 40, 84, E.inOutSine) : 0, grow = 1.05 - 0.09 * shrink;
  placeTower(w.tower, [0, 0, 0], S, { grow, tint: winter ? { cool: 0.45, snow: 1 } : { warm: 0.4 } });
  const top = 3.3 * S * grow;
  guide(w.guides[2], v3(0, top, 0), 34, 18);
  w.scarf.visible = winter; if (winter) { w.badge.position.set(0, -0.28, 0.3); w.badge.rotation.set(0.75, 0, 0); }
  poseMike(w, f, { at: [-0.55, 0, MZ], yaw: 0.25, surprise: winter ? 0.25 : 0.2, look: winter && l < 44 ? v3(0.3, 1.6, MZ + 3) : TOP(), lift: winter ? 0.01 * Math.sin(l * 1.7) : 0,
    arms: winter ? { left: { target: v3(-0.82, 0.62, MZ + 0.32), weight: 1 }, right: { target: v3(-0.25, 0.62, MZ + 0.36), weight: 1 } } : {} });
  if (winter) { snowAt(w.snow, f, v3(0, -0.5, MZ + 1.5), 10, 7, 9, 0.07); w.key.color.set("#dfe8ff"); w.fill.color.set("#e8f0ff"); }
  lightAt(w, v3(-0.2, 0.8, MZ), winter ? { dir: v3(0.3, 0.5, 0.8), key: 0.7, fill: 1.25, env: 1.2 } : { dir: SUNDIR });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.3, 1.35, MZ + 5.2 - 0.6 * k], [-0.05, 4.4 + 0.3 * k, MZ - 10], 50), bg: winter ? WINTER : SKY, fog: winter ? "#e4ecf7" : undefined, wash: ["#ffffff", Math.max(0, 1 - Math.abs(l - 30) / 8)],
    labels: [{ at: v3(17, top, 0), text: winter ? "SHORTER" : "SUMMER HEIGHT", color: winter ? "#7fc8ff" : "#ffb35a", k: winter ? seg(l, 44, 54) : seg(l, 4, 12) * (1 - seg(l, 22, 28)), dx: 150, dy: 60 }] };
};

// 7 · THE SUN MOVES IT. A model tower on a plinth, the Sun on the left: its left girders glow warm, its right ones
// stay cool, and it leans a little to the right, away from the Sun (exaggerated); a vertical guide shows the
// lean. Mike points at the Sun. Slow side orbit.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["lawn", "mike", "model0", "plinth0", "sun", "guide2"]);
  const warm = tween(l, 8, 44, E.inOutSine), lean = tween(l, 44, 96, E.inOutSine), p = w.plinths[0];
  p.root.position.set(0.0, 0, MZ - 0.2); p.root.scale.set(1, 0.55, 1); const top = p.top * 0.55;
  placeTower(w.models[0], [0.0, top, MZ - 0.2], 0.5, { tint: { side: warm }, leanZ: -0.07 * lean, yaw: 0 });
  guide(w.guides[2], v3(0.0, top + 0.85, MZ - 0.2 + 0.32), 1.7, 1.0, true);
  sunAt(w, v3(-5.0, 6.2, MZ - 12), 0.9, f);
  w.warmLight.position.set(-1.6, 1.6, MZ + 0.3); w.warmLight.intensity = 4 * warm;
  const point = tween(l, 70, 84, E.outBack);
  poseMike(w, f, { at: [0.8, 0, MZ + 0.6], yaw: -0.4, surprise: 0.3 * lean, look: l < 66 ? v3(0.0, 1.6, MZ) : v3(-5, 6.2, MZ - 12), arms: { left: { target: v3(0.45, 1.45, MZ + 0.4), weight: point } } });
  lightAt(w, v3(0, 1.1, MZ), { dir: v3(-0.9, 0.6, 0.25), key: 1.1, rimB: 0.6 });
  const a = -0.18 + 0.32 * tween(l, 0, len, E.inOutSine), R = 4.3;
  return { cam: look([0.1 + Math.sin(a) * R, 1.4, MZ - 0.2 + Math.cos(a) * R], [0.25, 1.3, MZ - 0.2], 48), labels: [
    { at: v3(-0.25, top + 0.6, MZ - 0.2), text: "WARMER", color: "#ff9a4a", k: seg(l, 16, 26) * (1 - seg(l, 60, 68)), dx: -150, dy: -120 },
    { at: v3(0.25, top + 0.6, MZ - 0.2), text: "COOLER", color: "#7fb0ff", k: seg(l, 28, 38) * (1 - seg(l, 60, 68)), dx: 140, dy: -60 },
    { at: wp(w.models[0].tip), text: "LEANS AWAY", color: "#ffd34a", k: seg(l, 74, 84), dx: 160, dy: -140 },
  ] };
};

// 8 · 15 CM PATH. High above Paris, looking down on the summit: a stylised sun circles round as the day goes by,
// and the tip, leaning away from it, traces a glowing loop (enlarged). Mike watches from his capsule. Tracking.
const LOOP_R = 1.8;
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["lawn", "tower", "mike", "capsule", "sun", "loop", "tipDot"]);
  const u = tween(l, 10, 128, E.inOutSine), az = -2.2 + u * TAU;                       // the sun's direction round the tower
  const lean = LOOP_R / (3.3 * S);
  placeTower(w.tower, [0, 0, 0], S, { leanX: Math.sin(az) * lean, leanZ: -Math.cos(az) * lean, tint: { warm: 0.25 } });   // the tip leans away from the sun
  const tip = towerTop(w.tower), c = v3(0, 3.3 * S, 0);
  w.loop.position.copy(c).setY(tip.y); w.loop.scale.setScalar(LOOP_R); w.loop.rotation.set(0, 0, 0);
  const idx = w.loop.geometry.index!.count; w.loop.geometry.setDrawRange(0, Math.floor(idx * u / 6) * 6);
  w.loop.rotation.y = 2.2;                                                     // the tube starts at angle 0 (+x): turn it to start where the tip starts
  w.tipDot.visible = true; w.tipDot.position.copy(tip); w.tipDot.scale.setScalar(1 + 0.15 * Math.sin(f / 4));
  const sunP = c.clone().add(v3(-Math.cos(az) * 6.5, 1.0, -Math.sin(az) * 6.5)); sunAt(w, sunP, 0.75, f);
  capsuleMike(w, f, [-3.2, c.y - 3.2, 3.0], 0.9, { yaw: 0.7, surprise: 0.5, joy: l > 120, look: tip });
  lightAt(w, c.clone().add(v3(0, -2, 0)), { dir: v3(-Math.cos(az), 0.75, -Math.sin(az)), key: 1.1, env: 1.1 });
  const k = tween(l, 0, len, E.inOutSine), ca = 0.6 + 0.35 * k;
  return { cam: look([Math.sin(ca) * 15, c.y + 7.5, Math.cos(ca) * 15], [0, c.y - 5.5, 0], 50), bg: SKY, bg2: [EVENING, 0.7 * seg(u, 0.6, 1)], labels: [
    { at: tip, text: "TIP", color: "#ffd34a", k: seg(l, 6, 14) * (1 - seg(l, 50, 58)), dx: 150, dy: -110 },
    { at: c.clone().add(v3(-LOOP_R, 0, 0)), text: "≈ 15 CM LOOP", color: "#ffd34a", k: seg(l, 96, 106), dx: -40, dy: 230 },
  ] };
};

// 9 · COMPLETELY NORMAL. The tower stands firm on its four feet; visitors stroll along the avenue; Mike smiles and
// gives a thumbs-up. Pull back.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...BASE, "visitors"]);
  const up = tween(l, 18, 30, E.outBack);
  w.thumb.visible = up > 0.3;
  poseMike(w, f, { at: [-0.5, 0, MZ], yaw: 0.25, joy: l > 24, look: l < 18 ? TOP() : v3(1.5, 1.2, MZ + 6), lift: 0.04 * up * Math.max(0, Math.sin(l / 3)),
    arms: { right: { target: v3(-0.05, 1.18, MZ + 0.35), weight: up } } });
  const r = rand(55);
  w.visitors.forEach((p, i) => {
    const dir = i % 2 ? -1 : 1, x0 = -5 + r() * 10, z0 = MZ - 14 - r() * 34, sp = 0.035 + r() * 0.02, z = z0 + dir * sp * f % 60;
    const swing = Math.sin(f / 5 + i) * 0.35;
    posePerson(p, { at: [x0, 0, z], yaw: dir > 0 ? 0 : Math.PI, bob: Math.abs(Math.sin(f / 5 + i)) * 0.03, armL: [0.12, swing, 0.2], armR: [0.12, -swing, 0.2], headYaw: 0.2 * Math.sin(f / 40 + i), blink: blinkAt(f, i + 3) });
  });
  lightAt(w, v3(-0.2, 0.8, MZ), { dir: SUNDIR });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.3 + 0.5 * k, 1.3 + 0.3 * k, MZ + 4.6 + 3.0 * k], [0.0, 3.8 + 1.0 * k, MZ - 10], 50), labels: [
    { at: v3(-14, 18, 0), text: "SAFE & STRONG", color: "#7dff9a", k: seg(l, 40, 50), dx: -40, dy: -160 },
  ] };
};

// 10 · FOLLOW FOR MORE. Mike waves beside a model tower on a plinth while a glowing sun and an icy snowflake float
// on either side (the tower breathes taller and shorter with them); his antenna bulb sparkles. Dolly out.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...BASE, "model0", "plinth0", "sun", "flake"]);
  const p = w.plinths[0]; p.root.position.set(0.5, 0, MZ - 0.2);
  const pulse = Math.sin(l / 18);                                              // + summer, - winter
  placeTower(w.models[0], [0.5, p.top, MZ - 0.2], 0.33, { grow: 1 + 0.03 * pulse, tint: pulse > 0 ? { warm: 0.6 * pulse } : { cool: -0.6 * pulse }, yaw: 0.35 });
  const pop = E.outBack(seg(l, 4, 20));
  sunAt(w, v3(-0.95, 2.35 + 0.06 * Math.sin(l / 11), MZ - 0.1), 0.17 * pop * (1 + 0.12 * Math.max(0, pulse)), f);
  const fl = w.flake; fl.position.set(1.85, 2.3 + 0.06 * Math.sin(l / 13 + 1), MZ - 0.1); fl.scale.setScalar(0.3 * E.outBack(seg(l, 10, 26)) * (1 + 0.12 * Math.max(0, -pulse))); fl.rotation.set(0, 0, l / 40);
  const wave = tween(l, 14, 26, E.outBack);
  poseMike(w, f, { at: [-0.45, 0, MZ + 0.35], yaw: 0.2, joy: true, look: l < 40 ? v3(0.5, 1.4, MZ) : v3(-0.2, 1.1, MZ + 6), lift: 0.03 * Math.max(0, Math.sin(l / 4)) * seg(l, 20, 60),
    arms: { left: { offset: [-0.08 - 0.1 * Math.sin(l / 3), 0.42, 0.08], weight: wave } } });
  w.warmLight.position.set(-0.9, 2.1, MZ + 0.4); w.warmLight.intensity = 3 * Math.max(0, pulse) * pop; w.coolLight.position.set(1.8, 2.1, MZ + 0.4); w.coolLight.intensity = 3 * Math.max(0, -pulse);
  if (l > 140) sparkle(w, f, wp(w.mike.bulb), 0.35, 10, 17, 0.4);
  lightAt(w, v3(0.1, 1.0, MZ), { dir: SUNDIR });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.45, 1.5 + 0.2 * k, MZ + 4.0 + 1.6 * k], [0.45, 1.75 + 0.6 * k, MZ - 0.2], 50) };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(eiffelScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });
void P1;

export const eiffel: Film = {
  meta: { title: "The Eiffel Tower Grows Taller in Summer", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "curious discovery heat atoms change winter sun loop calm finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
