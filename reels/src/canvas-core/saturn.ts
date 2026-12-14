// SATURN COULD FLOAT IN WATER! A ~43 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          in a magical space lab Mike gazes at a little golden Saturn hovering over an enormous bathtub:
//                   could a planet float? Out in space, Saturn is a giant, yet its average density is low.
//   Transformation: density is mass packed into a space (two equal cubes, many beads against few); things less dense
//                   than water float (wood floats, metal sinks); Saturn averages 687 kg per cubic metre against
//                   about 1,000 for water, because it is mostly hydrogen and helium.
//   Payoff:         in an imaginary cosmic bathtub a model with Saturn's density floats! Then the tub dissolves into a
//                   hologram: real Saturn has no solid surface, so it is a thought experiment, and Saturn is the only
//                   planet less dense than water.
// The token: the little golden Saturn model, hovering in the lab, bobbing in the tub, glowing as a hologram at the end.
//
// Clock: the narration (Kokoro, voice af_heart; films/saturn/narration.json, baked in saturnVoice.ts) is measured
// first; every cut sits on the 1800/17 bpm grid (a beat = 17 frames) just before its line.
// HONESTY: the bathtub is labelled imaginary and the film says plainly that the experiment is impossible; the cutaway
// is labelled simplified; the Earth and Saturn models are in true size ratio (Saturn about 9.4 times wider); a model
// with Saturn's average density floats with about 69 % of its volume under water, and that is how it is drawn.
// Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./saturnVoice";
import { saturnScore } from "./saturnScore";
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
import { buildWorld, showOnly, LAYERS, OBLATE, type World, type Saturn, type Cube } from "./saturnWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1292;                                                              // 19 bars: the voice (1236) up to the bar
const CUTS = [0, 85, 170, 289, 391, 493, 697, 799, 935, 1071, N];            // each just before its line, on the grid
const TITLES = ["A FLOATING PLANET?", "MEET SATURN", "SIZE IS DECEIVING", "WHAT IS DENSITY?", "FLOAT OR SINK?", "687 KG PER CUBIC METRE", "MOSTLY HYDROGEN AND HELIUM", "THE GIANT BATHTUB", "NOT A REAL EXPERIMENT", "SCIENCE IS AMAZING"];
const TITLE_ACCENT = ["#ffd34a", "#ffc46a", "#7fd4ff", "#c69bff", "#62e8ff", "#ffd34a", "#ffae4a", "#5ff7e0", "#ff9ad5", "#ffd34a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const mixBg = (a: Bg, b: Bg, t: number): Bg => { const m = (x: string, y: string) => "#" + new THREE.Color(x).lerp(new THREE.Color(y), t).getHexString(); return { top: m(a.top, b.top), mid: m(a.mid, b.mid), low: m(a.low, b.low) }; };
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
const ballAt = (f: number, at: V3, float = false, scale = 1) => v3(at[0], at[1] + (float ? Math.sin(f / 19) * 0.045 : 0) + 0.52 * scale, at[2]);
const reach = (from: THREE.Vector3, to: THREE.Vector3, d = 0.55) => from.clone().add(to.clone().sub(from).normalize().multiplyScalar(d));
type Lights = { key?: number; rimA?: number; rimB?: number; fill?: number; env?: number; dir?: THREE.Vector3 };
const KEYDIR = v3(0.5, 0.75, 0.6).normalize();
const lightAt = (w: World, focus: THREE.Vector3, o: Lights = {}) => {
  w.key.position.copy(focus).add((o.dir ?? KEYDIR).clone().normalize().multiplyScalar(20)); w.key.target.position.copy(focus); w.key.intensity = 2.6 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-5, 3, -5)); w.rimA.target.position.copy(focus); w.rimA.intensity = 1.4 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(5, 2, -5)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.2 * (o.rimB ?? 1);
  w.fill.intensity = 0.9 * (o.fill ?? 1); w.scene.environmentIntensity = 0.5 * (o.env ?? 1);
};
const sparkle = (w: World, f: number, center: THREE.Vector3, radius: number, count: number, seed = 1, size = 1, color = "#eaf6ff") => {
  const r = rand(seed); w.sparkles.visible = true;
  w.sparkles.children.forEach((s, i) => {
    if (i >= count) { s.visible = false; return; }
    const a = r() * TAU, b = (r() - 0.5) * 2, ph = r() * 40, per = 26 + r() * 20, t = ((f + ph) % per) / per, rad = radius * (0.7 + 0.5 * r());
    s.visible = true; s.userData.spin = t * 1.5;
    s.position.set(center.x + Math.cos(a) * rad, center.y + b * radius * 0.5, center.z + Math.sin(a) * rad * 0.6);
    s.scale.setScalar(Math.sin(Math.PI * t) * (0.6 + r() * 0.8) * size);
    ((s as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(color);
  });
};
const SPACE: Bg = { top: "#04051a", mid: "#12164a", low: "#2b1d5c", glow: "rgba(140,110,255,0.16)" };
const NEBULA: Bg = { top: "#070726", mid: "#24145a", low: "#4a1f6a", glow: "rgba(255,140,210,0.18)" };
/** a point given in an object's own frame, in world space */
const wp = (o: THREE.Object3D, x: number, y: number, z: number) => { o.updateMatrixWorld(true); return o.localToWorld(v3(x, y, z)); };
const placeSaturn = (s: Saturn, at: THREE.Vector3, scale: number, tilt: [number, number, number], spin: number) => {
  s.root.visible = true; s.root.position.copy(at); s.root.scale.setScalar(scale); s.tilt.rotation.set(...tilt); s.body.rotation.y = spin; s.root.updateMatrixWorld(true); };
/** fade a set of materials (k = 0..1), remembering each one's own opacity / strength */
const fadeMats = (mats: THREE.Material[], k: number) => {
  for (const m of mats) {
    const sm = m as THREE.ShaderMaterial;
    if (sm.uniforms && sm.uniforms.uK) { if (m.userData.k0 === undefined) m.userData.k0 = sm.uniforms.uK.value; sm.uniforms.uK.value = m.userData.k0 * k; continue; }
    if (m.userData.o0 === undefined) { m.userData.o0 = m.opacity; m.userData.t0 = m.transparent; m.userData.d0 = m.depthWrite; }
    m.opacity = m.userData.o0 * k; m.transparent = k < 0.999 ? true : m.userData.t0; m.depthWrite = k < 0.999 ? false : m.userData.d0;
  }
};
/** Mike in his observation pod: the pod bobs exactly as a floating Mike does */
const podAt = (w: World, f: number, at: V3) => { w.pod.visible = true; w.pod.position.set(at[0], at[1] + Math.sin(f / 19) * 0.045, at[2]); w.pod.rotation.set(0, 0, Math.sin(f / 27) * 0.04); };
const ripplesAt = (rs: THREE.Mesh[], l: number, start: number, x: number, z: number, r0: number, r1: number, life = 30) => {
  rs.forEach((r, k) => { const u = (l - start - k * 6) / life; const on = u >= 0 && u <= 1; r.visible = on; if (!on) return;
    r.position.x = x; r.position.z = z; r.scale.setScalar(r0 + (r1 - r0) * u); (r.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - u); }); };
const dropsAt = (d: THREE.InstancedMesh, l: number, start: number, x: number, y: number, z: number, size: number, seed: number) => {
  const r = rand(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), u = (l - start) / 16; d.visible = u >= 0 && u <= 1;
  for (let i = 0; i < d.count; i++) { const a = r() * TAU, sp = 0.4 + r() * 0.6, h = 0.5 + r() * 0.5, s = size * (0.5 + r() * 0.8) * (1 - Math.max(0, u - 0.6) / 0.4);
    m.compose(v3(x + Math.cos(a) * sp * 0.18 * u, y + h * 0.28 * (4 * u * (1 - u)), z + Math.sin(a) * sp * 0.12 * u), q, v3(s, s, s)); d.setMatrixAt(i, m); }
  d.instanceMatrix.needsUpdate = true; };
const confettiAt = (w: World, l: number, start: number, c: THREE.Vector3) => {
  const s = w.confetti, r = rand(5300), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), t = l - start; s.visible = t >= 0;
  if (t < 0) return;
  for (let i = 0; i < s.count; i++) { const a = r() * TAU, sp = 0.02 + r() * 0.035, vy = 0.05 + r() * 0.05, x = c.x + Math.cos(a) * sp * t * 0.8, z = c.z + Math.sin(a) * sp * t * 0.5, y = c.y + vy * t - 0.0016 * t * t;
    e.set(t * 0.2 + i, t * 0.15 + i * 2, i); q.setFromEuler(e); m.compose(v3(x + 0.1 * Math.sin(t / 9 + i), Math.max(0.02, y), z), q, v3(1, 1, 1)); s.setMatrixAt(i, m); }
  s.instanceMatrix.needsUpdate = true; };
/** the balance scale at `at`: the beam tilts (+ raises the right pan) and the pans hang level; cubes ride the pans */
const scaleAt = (w: World, at: V3, size: number, tiltZ: number, left: Cube, right: Cube, cubeS = 0.72) => {
  const sc = w.scale; sc.root.visible = true; sc.root.position.set(...at); sc.root.scale.setScalar(size); sc.root.rotation.set(0, 0, 0);
  sc.beam.rotation.z = tiltZ; sc.pans.forEach((p) => (p.rotation.z = -tiltZ)); sc.root.updateMatrixWorld(true);
  [left, right].forEach((c, k) => { c.root.visible = true; c.root.position.copy(sc.pans[k].localToWorld(v3(0, -0.59, 0))); c.root.scale.setScalar(cubeS); c.root.rotation.set(0, 0, 0); });
};

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; bg: Bg; exposure?: number; vig?: number; labels?: Label[]; pills?: Pill[]; wash?: [string, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "saturnWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "saturnCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 300));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  // reset everything a shot may move (so any frame renders the same, in any order)
  for (const s of w.sparkles.children) s.visible = false;
  const objs: THREE.Object3D[] = [w.real.root, w.toy.root, w.holo.root, w.cut.root, w.earth, w.tub.root, w.holoTub.root, w.pod, w.table, w.scale.root, w.tank.root, w.wood, w.steel, ...Object.values(w.cubes).map((c) => c.root)];
  for (const o of objs) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  for (const s of [w.real, w.toy, w.holo]) { s.tilt.rotation.set(0, 0, 0); s.body.rotation.set(0, 0, 0); fadeMats(s.mats, 1); }
  fadeMats(w.tub.mats, 1); fadeMats(w.holoTub.mats, 1);
  w.cut.open(0); w.cut.tilt.rotation.set(0, 0, 0);
  w.tub.ripples.forEach((r) => (r.visible = false)); w.holoTub.ripples.forEach((r) => (r.visible = false)); w.tank.ripples.forEach((r) => (r.visible = false)); w.tank.drops.visible = false;
  w.scale.beam.rotation.set(0, 0, 0); w.scale.pans.forEach((p) => p.rotation.set(0, 0, 0));
  w.key.color.set("#fff0d6"); w.rimA.color.set("#ff9ad5"); w.rimB.color.set("#7fe7ff"); w.fill.color.set("#e6f0ff"); w.fill.groundColor.set("#3a3a7a");
  w.warm.intensity = 0; w.warm.position.set(0, -300, 0);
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
  vignette(ctx, env, out.vig ?? 0.22, "#0a0a2a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.pills) pills(ctx, env, out.pills);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};
const LAB_LIGHT = (w: World, focus: THREE.Vector3, k = 1) => { lightAt(w, focus, { key: 1.0 * k, rimA: 1.2, rimB: 1.2, fill: 0.9 }); w.fill.groundColor.set("#2a2a6a"); };
const SPACE_LIGHT = (w: World, focus: THREE.Vector3) => { lightAt(w, focus, { key: 1.15, dir: v3(0.8, 0.45, 0.5), rimA: 1.5, rimB: 1.3, fill: 0.45, env: 0.6 }); w.key.color.set("#fff1d8"); w.fill.color.set("#9fb0ff"); w.fill.groundColor.set("#1a1440"); };
const TOY_TILT: [number, number, number] = [0.38, 0, 0.42];

// 1 · A FLOATING PLANET? In the magical space lab, a miniature golden Saturn hovers above an enormous blue bathtub;
// Mike, beside it, goes wide-eyed. Fast push in.
const TUB1: V3 = [0.45, 0, -0.75], M1: V3 = [-0.55, 0, -0.05];
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "stars", "tub", "toy", "sparkles"]);
  w.tub.root.position.set(...TUB1); w.tub.root.scale.setScalar(1.1);
  const sat = v3(TUB1[0], 1.55 + 0.05 * Math.sin(f / 14), TUB1[2]);
  placeSaturn(w.toy, sat, 0.27, TOY_TILT, f * 0.02);
  const wow = seg(l, AT(47, 0) - 4, AT(47, 0) + 4);
  poseMike(w, f, { at: M1, yaw: 0.45 * yawTo(M1, sat), look: sat, surprise: 0.8 * wow, lift: 0.05 * wow * Math.max(0, Math.sin(l / 4)), lean: -0.04,
    arms: { left: { offset: [-0.25, 0.22, 0.12], weight: wow * 0.8 }, right: { offset: [0.25, 0.22, 0.12], weight: wow * 0.8 } } });
  sparkle(w, f, sat, 0.5, 12, 3, 0.35, "#fff2c0");
  w.warm.position.copy(sat); w.warm.intensity = 1.2;
  LAB_LIGHT(w, v3(0, 0.6, -0.3));
  const t = tween(l, 0, len, E.outCubic);
  return { cam: look([0.05, 1.45 - 0.15 * t, 5.0 - 1.5 * t], [0.05, 0.9, -0.4], 50), bg: SPACE };
};

// 2 · MEET SATURN. Out in space, Mike floats in a transparent observation pod beside golden Saturn and its broad icy
// rings, against the stars. Sweeping orbital reveal.
const SAT2 = v3(0.9, 1.75, -3.4), POD2: V3 = [-0.25, 0.25, 0.85];
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "stars", "real", "pod", "sparkles"]);
  placeSaturn(w.real, SAT2, 1.6, [0.32, 0, 0.42], f * 0.004);
  podAt(w, f, POD2);
  const point = seg(l, AT(136, 1) - 6, AT(136, 1) + 4);
  poseMike(w, f, { at: POD2, float: true, yaw: 0.1, look: SAT2, joy: l > AT(127, 1), surprise: 0.5 * seg(l, AT(101, 1) - 4, AT(101, 1) + 2) * (1 - point),
    arms: { right: { target: reach(ballAt(f, POD2, true), SAT2, 0.55), weight: point } } });
  SPACE_LIGHT(w, SAT2);
  const t = tween(l, 0, len, E.inOutSine), a = -0.45 + 0.45 * t, c = v3(0.3, 1.05, -1.0), R = 4.6;
  const ringPt = wp(w.real.tilt, 1.75, 0, 1.0), top = wp(w.real.tilt, -0.35, 0.8, 0.45);
  return { cam: look([c.x + Math.sin(a) * R, c.y + 0.55 - 0.25 * t, c.z + Math.cos(a) * R], [c.x, c.y, c.z], 50), bg: SPACE, labels: [
    { at: top, text: "SATURN", color: "#ffd34a", k: seg(l, AT(101, 1) - 2, AT(101, 1) + 6), dx: -60, dy: -170 },
    { at: ringPt, text: "ICY RINGS", color: "#9fe2ff", k: seg(l, AT(136, 1) - 2, AT(136, 1) + 6), dx: -40, dy: 150 },
  ] };
};

// 3 · SIZE IS DECEIVING. On Mike's lab table a tiny Earth model and a much bigger Saturn model hover side by side, in
// their true size ratio. The camera starts on the little Earth and pulls back to reveal Saturn.
const TABLE3: V3 = [0.05, 0, -0.75], EARTH3 = v3(-0.72, 1.0, -0.6), SAT3 = v3(0.42, 1.28, -0.8), M3: V3 = [1.0, 0, 0.2];
const SAT3_S = 0.42;
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "stars", "table", "toy", "earth", "sparkles"]);
  w.table.position.set(...TABLE3);
  placeSaturn(w.toy, v3(SAT3.x, SAT3.y + 0.03 * Math.sin(f / 16), SAT3.z), SAT3_S, TOY_TILT, f * 0.012);
  w.earth.position.copy(EARTH3).add(v3(0, 0.02 * Math.sin(f / 13 + 1), 0)); w.earth.scale.setScalar(SAT3_S / 9.4); w.earth.children[0].rotation.y = f * 0.03;
  const amazed = seg(l, AT(200, 2) - 4, AT(200, 2) + 4);
  poseMike(w, f, { at: M3, yaw: -0.45, look: l < AT(200, 2) ? EARTH3 : SAT3, surprise: 0.6 * amazed * (1 - seg(l, 70, 80)), lean: -0.05 * amazed,
    arms: { right: { target: reach(ballAt(f, M3), l < AT(224, 2) ? EARTH3 : SAT3, 0.55), weight: seg(l, 10, 18) } } });
  sparkle(w, f, SAT3, 0.7, 8, 5, 0.3, "#fff2c0");
  w.warm.position.copy(SAT3); w.warm.intensity = 0.8;
  LAB_LIGHT(w, v3(-0.2, 0.9, -0.6));
  const t = tween(l, 6, 62, E.inOutCubic);
  const from = v3(-0.6, 1.1, 0.45), to = v3(0.2, 1.45, 3.8), lf = v3(-0.72, 1.0, -0.6), lt = v3(0.18, 0.9, -0.5);
  const p = from.clone().lerp(to, t), q = lf.clone().lerp(lt, t);
  return { cam: look([p.x, p.y, p.z], [q.x, q.y, q.z], 50), bg: SPACE, labels: [
    { at: EARTH3.clone().add(v3(0, 0.04, 0)), text: "EARTH", color: "#7fd4ff", k: seg(l, 4, 12), dx: -40, dy: -150 },
    { at: SAT3.clone().add(v3(0.1, SAT3_S * 0.85, 0)), text: "SATURN: ≈9× WIDER", color: "#ffd34a", k: seg(l, AT(192, 2), AT(192, 2) + 8), dx: 0, dy: -150 },
  ], pills: [TOP("MODELS IN TRUE SIZE RATIO", "#7fd4ff", seg(l, 8, 16) * (1 - seg(l, AT(231, 2) - 6, AT(231, 2))) ), TOP("BIG, BUT LOW AVERAGE DENSITY", "#ffd34a", seg(l, AT(241, 2) - 2, AT(241, 2) + 6))] };
};

// 4 · WHAT IS DENSITY? Mike compares two equal-sized glass cubes on a balance scale: one packed with glowing beads,
// one with only a few. The packed cube sinks: more mass in the same space. Slow drift from cube to cube.
const SC4: V3 = [0.55, 0, -0.7], M4: V3 = [-0.55, 0, -0.1];
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "stars", "scale", "many", "few", "sparkles"]);
  const tilt = 0.17 * tween(l, AT(328, 3) - 4, AT(328, 3) + 14, E.outBack);
  scaleAt(w, SC4, 0.62, tilt, w.cubes.many, w.cubes.few);
  const cm = w.cubes.many.root.position.clone().add(v3(0, 0.15, 0)), cf = w.cubes.few.root.position.clone().add(v3(0, 0.15, 0));
  const gest = seg(l, AT(318, 3) - 6, AT(318, 3) + 2) * (1 - seg(l, 90, 100));
  poseMike(w, f, { at: M4, yaw: 0.45 * yawTo(M4, v3(SC4[0], 0, SC4[2])), look: l < AT(344, 3) ? cm : cf, lean: 0.04,
    arms: { right: { target: reach(ballAt(f, M4), cm, 0.55), weight: gest } } });
  LAB_LIGHT(w, v3(0.2, 0.7, -0.5));
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.05 + 0.15 * t, 1.25, 3.1 - 0.2 * t], [0.12 + 0.1 * t, 0.55, -0.5], 50), bg: SPACE, labels: [
    { at: cm.clone().add(v3(0, 0.14, 0)), text: "MORE MASS", color: "#ff9ad5", k: seg(l, AT(328, 3), AT(328, 3) + 8), dx: -70, dy: -230 },
    { at: cf.clone().add(v3(0, 0.14, 0)), text: "LESS MASS", color: "#9fe2ff", k: seg(l, AT(338, 3), AT(338, 3) + 8), dx: -90, dy: -190 },
  ], pills: [TOP("SAME SIZE · DIFFERENT MASS", "#c69bff", seg(l, 6, 14)), ] };
};

// 5 · FLOAT OR SINK? Mike drops a solid metal ball and a wooden ball into a clear water tank: the metal ball settles to
// the bottom, the wooden ball bobs and floats. Side-on tracking.
const TANK5: V3 = [0.4, 0, -0.5], M5: V3 = [-0.5, 0, -0.1];
const STEEL_START = 6, WOOD_START = 40, FALL = 9;
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "stars", "tank", "wood", "steel", "sparkles"]);
  const tk = w.tank; tk.root.position.set(...TANK5);
  const top = TANK5[1] + tk.WATER_TOP, floor = TANK5[1] + tk.FLOOR, y0 = top + 0.62;
  const fallY = (t: number) => y0 - (y0 - top) * (t / FALL) ** 2;
  // the metal ball: falls, enters the water, settles on the floor
  { const t = l - STEEL_START, r = 0.11, x = TANK5[0] - 0.24, z = TANK5[2];
    const y = t < 0 ? y0 : t < FALL ? fallY(t) : floor + r + (top - floor - r) * Math.exp(-(t - FALL) / 6);
    w.steel.visible = true; w.steel.position.set(x, y, z); w.steel.scale.setScalar(t < 0 ? Math.max(0.001, seg(l, 0, STEEL_START)) : 1); w.steel.rotation.set(0, 0, -t * 0.02); }
  // the wooden ball: falls, dips, bobs up and floats a little more than half under
  const WR = 0.13, eq = top - 0.13 * WR;
  { const t = l - WOOD_START, x = TANK5[0] + 0.24, z = TANK5[2];
    const y = t < 0 ? y0 : t < FALL ? fallY(t) : eq - 0.13 * Math.exp(-(t - FALL) / 12) * Math.cos((t - FALL) / 3.4);
    w.wood.visible = true; w.wood.position.set(x, y, z); w.wood.scale.setScalar(t < -8 ? 0.001 : t < 0 ? Math.max(0.001, seg(l, WOOD_START - 8, WOOD_START)) : 1); w.wood.rotation.set(0.3, 0, -Math.max(0, t) * 0.015); }
  const splashA = STEEL_START + FALL, splashB = WOOD_START + FALL, lastS = l >= splashB ? splashB : splashA, sx = lastS === splashB ? 0.24 : -0.24;
  ripplesAt(tk.ripples, l, lastS, sx, 0, 0.06, 0.32, 28);
  dropsAt(tk.drops, l, lastS, sx, tk.WATER_TOP, 0, 0.018, 5400 + lastS);
  const drop = (l < STEEL_START + 2 || (l > WOOD_START - 10 && l < WOOD_START + 2)) ? 1 : 0;
  const hand = v3(TANK5[0] + (l < 24 ? -0.24 : 0.24), y0 + 0.05, TANK5[2]);
  poseMike(w, f, { at: M5, yaw: 0.45 * yawTo(M5, v3(TANK5[0], 0, TANK5[2])), look: l < 24 ? w.steel.position : w.wood.position, joy: l > AT(465, 4), lean: 0.05,
    arms: { right: { target: reach(ballAt(f, M5), hand, 0.62), weight: Math.max(drop * 0.9, 0.5 * seg(l, 0, 4) * (1 - seg(l, 14, 24))) } } });
  sparkle(w, f, v3(TANK5[0] + 0.24, top + 0.1, TANK5[2]), 0.25, 6, 7, 0.25 * seg(l, AT(465, 4), AT(465, 4) + 6), "#fff2c0");
  LAB_LIGHT(w, v3(TANK5[0], 0.5, TANK5[2]));
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0 + 0.2 * t, 1.25, 2.9], [0.08 + 0.12 * t, 0.42, -0.45], 50), bg: SPACE, labels: [
    { at: v3(TANK5[0] - 0.24, floor + 0.11, TANK5[2]), text: "METAL SINKS", color: "#c9d1e3", k: seg(l, STEEL_START + FALL + 6, STEEL_START + FALL + 12), dx: -60, dy: 170 },
    { at: v3(TANK5[0] + 0.24, eq + 0.13, TANK5[2]), text: "WOOD FLOATS", color: "#ffbf5a", k: seg(l, WOOD_START + FALL + 8, WOOD_START + FALL + 14), dx: 70, dy: -260 },
  ] };
};

// 6 · 687 KG PER CUBIC METRE. Two equal-volume glass cubes on the balance: one holds golden "Saturn stuff" (an
// abstract model of Saturn's AVERAGE density, a tiny Saturn inside), the other plain water. The water side sinks.
const SC6: V3 = [0.5, 0, -0.7], M6: V3 = [-0.55, 0, -0.1];
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "stars", "scale", "saturnCube", "waterCube", "sparkles"]);
  const tilt = -0.15 * tween(l, AT(629, 5) - 2, AT(629, 5) + 16, E.outBack);
  scaleAt(w, SC6, 0.62, tilt, w.cubes.saturn, w.cubes.water);
  const mini = w.cubes.saturn.root.children.find((c) => c.type === "Group"); if (mini) mini.rotation.y = f * 0.02;
  const cs = w.cubes.saturn.root.position.clone().add(v3(0, 0.15, 0)), cw = w.cubes.water.root.position.clone().add(v3(0, 0.15, 0));
  const atW = l >= AT(629, 5) - 4;
  poseMike(w, f, { at: M6, yaw: 0.45 * yawTo(M6, v3(SC6[0], 0, SC6[2])), look: atW ? cw : cs, lean: 0.04, joy: l > AT(658, 5) + 6,
    arms: { right: { target: reach(ballAt(f, M6), atW ? cw : cs, 0.58), weight: seg(l, AT(515, 5), AT(515, 5) + 8) * (1 - seg(l, 185, 200)) } } });
  sparkle(w, f, cs, 0.22, 6, 11, 0.2, "#ffe9a8");
  LAB_LIGHT(w, v3(0.3, 0.7, -0.5));
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0 + 0.2 * t, 1.25, 3.1], [0.08 + 0.18 * t, 0.55, -0.5], 50), bg: SPACE, labels: [
    { at: cs.clone().add(v3(0, 0.14, 0)), text: "SATURN (AVG): 687 kg/m³", color: "#ffd34a", k: seg(l, AT(533, 5) - 2, AT(533, 5) + 6), dx: 80, dy: -190 },
    { at: cw.clone().add(v3(0, 0.14, 0)), text: "WATER: ≈1,000 kg/m³", color: "#62e8ff", k: seg(l, AT(658, 5) - 4, AT(658, 5) + 4), dx: -170, dy: -110 },
  ], pills: [TOP("SAME VOLUME", "#c69bff", seg(l, 4, 12) * (1 - seg(l, AT(629, 5) - 6, AT(629, 5)))), TOP("WATER IS HEAVIER", "#62e8ff", seg(l, AT(640, 5), AT(640, 5) + 6))] };
};

// 7 · MOSTLY HYDROGEN AND HELIUM. A stylised cutaway of Saturn opens: broad golden atmosphere, deeper liquid and
// metallic hydrogen, a dense central core. Mike points from his pod. Gentle zoom.
const CUT7 = v3(0.55, 1.45, -2.4), POD7: V3 = [-0.7, 0.5, 0.4], CUT7_S = 1.45;
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "stars", "cut", "pod", "sparkles"]);
  const c = w.cut; c.root.visible = true; c.root.position.copy(CUT7); c.root.scale.setScalar(CUT7_S); c.root.rotation.set(0, -0.28, 0); c.tilt.rotation.set(0.12, 0, 0.16);
  c.open(tween(l, 4, 24, E.outBack)); c.root.updateMatrixWorld(true);
  podAt(w, f, POD7);
  const ph = Math.PI / 2 + 0.85, gas = wp(c.spin, -Math.cos(ph) * 0.9, 0.28 * OBLATE, Math.sin(ph) * 0.9), core = wp(c.spin, 0, 0, 0);
  const point = seg(l, AT(733, 6) - 6, AT(733, 6) + 2);
  poseMike(w, f, { at: POD7, float: true, yaw: 0.6, look: l < AT(759, 6) ? gas : core, surprise: 0.4 * seg(l, 14, 22) * (1 - seg(l, 40, 50)),
    arms: { right: { target: reach(ballAt(f, POD7, true), l < AT(759, 6) ? gas : core, 0.55), weight: point } } });
  SPACE_LIGHT(w, CUT7); w.key.position.copy(CUT7).add(v3(4, 4, 14)); w.key.intensity = 2.8;
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.05, 1.45, 4.3 - 0.7 * t], [0.12, 1.15, -1.0], 50), bg: SPACE, labels: [
    { at: gas, text: "HYDROGEN + HELIUM", color: "#ffd34a", k: seg(l, AT(740, 6) - 2, AT(740, 6) + 6), dx: -200, dy: -210 },
    { at: core, text: "DENSE CORE", color: "#ff8a6a", k: seg(l, AT(768, 6) - 4, AT(768, 6) + 4), dx: 40, dy: 170 },
  ], pills: [TOP("SIMPLIFIED CUTAWAY", "#ffae4a", seg(l, 10, 18))] };
};
void LAYERS;

// 8 · THE GIANT BATHTUB. An explicitly fantastical cosmic bathtub floats among the stars; a toy-like golden Saturn
// model is lowered in and bobs on the turquoise water, rings above the surface. Mike cheers. Dramatic crane up.
const TUB8_S = 1.5, M8: V3 = [-0.6, 0.835, 0.9], SAT8_S = 0.38, SAT8_IN = 40, SAT8_WET = 60;
const satInTub = (w: World, l: number, tubS: number, ys: number) => {
  const water = w.tub.WATER_Y * tubS, eq = water - 0.26 * SAT8_S;                 // 69 % of its volume under water
  const y = l < SAT8_IN ? ys : l < SAT8_WET ? ys + (eq - 0.12 - ys) * E.inQuad((l - SAT8_IN) / (SAT8_WET - SAT8_IN)) : eq - 0.12 * Math.exp(-(l - SAT8_WET) / 14) * Math.cos((l - SAT8_WET) / 5);
  return { y, water };
};
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "stars", "tub", "toy", "sparkles"]);
  w.tub.root.position.set(0, 0, 0); w.tub.root.scale.setScalar(TUB8_S); w.tub.root.rotation.set(0, 0, 0);
  const { y, water } = satInTub(w, l, TUB8_S, 2.3), sat = v3(0.15, y, 0);
  placeSaturn(w.toy, sat, SAT8_S, TOY_TILT, f * 0.015);
  ripplesAt(w.tub.ripples, l, SAT8_WET - 4, 0.15 / TUB8_S, 0, 0.3, 0.8, 34);
  const cheer = seg(l, AT(912, 7) - 4, AT(912, 7) + 4);
  poseMike(w, f, { at: M8, yaw: 0.35, look: sat, joy: l > AT(912, 7) - 4, lift: 0.06 * cheer * Math.max(0, Math.sin(l / 4)),
    arms: { left: { offset: [-0.24, 0.32 + 0.04 * Math.sin(l / 3), 0.06], weight: cheer }, right: { offset: [0.24, 0.32 + 0.04 * Math.sin(l / 3 + 1), 0.06], weight: cheer } } });
  sparkle(w, f, v3(0.15, water + 0.3, 0), 0.8, 16, 13, 0.4 * Math.max(cheer, 0.4), "#fff2c0");
  SPACE_LIGHT(w, v3(0, 0.8, 0)); w.warm.position.set(0.15, water + 0.6, 0.4); w.warm.intensity = 1.5;
  const t = tween(l, 0, len, E.inOutCubic);
  return { cam: look([0.1, 1.05 + 1.55 * t, 4.1 - 0.7 * t], [0.0, 0.85 - 0.1 * t, 0], 50), bg: NEBULA, labels: [
    { at: sat.clone().add(v3(0, SAT8_S * 0.8, 0)), text: l < AT(912, 7) - 2 ? "MODEL: SATURN'S DENSITY" : "IT FLOATS!", color: l < AT(912, 7) - 2 ? "#ffd34a" : "#5ff7e0", k: seg(l, AT(877, 7) - 4, AT(877, 7) + 4), dx: 0, dy: -170 },
  ], pills: [TOP("IMAGINARY!", "#ff9ad5", seg(l, AT(810, 7) - 2, AT(810, 7) + 6))] };
};

// 9 · NOT A REAL EXPERIMENT. The toy bathtub dissolves into a hologram and fades, revealing the real gas giant out in
// space; Mike gently shakes his head. Dissolve and pull back.
const REAL9 = v3(0.4, 2.4, -7.5), POD9: V3 = [-1.1, 0.6, 0.45];
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "stars", "tub", "holoTub", "toy", "real", "pod", "sparkles"]);
  const dis = tween(l, 2, 28, E.inOutSine), gone = tween(l, 40, 70, E.inOutSine);
  w.tub.root.position.set(0, 0, 0); w.tub.root.scale.setScalar(TUB8_S); fadeMats(w.tub.mats, 1 - dis); w.tub.root.visible = dis < 0.999;
  w.holoTub.root.position.set(0, 0, 0); w.holoTub.root.scale.setScalar(TUB8_S * 1.002); fadeMats(w.holoTub.mats, Math.min(dis * 1.4, 1) * (1 - gone)); w.holoTub.root.visible = gone < 0.999;
  const { y } = satInTub(w, 999, TUB8_S, 2.3); placeSaturn(w.toy, v3(0.15, y, 0), SAT8_S, TOY_TILT, f * 0.015); fadeMats(w.toy.mats, 1 - gone); w.toy.root.visible = gone < 0.999;
  placeSaturn(w.real, REAL9, 3.0, [0.3, 0, 0.4], f * 0.004);
  podAt(w, f, POD9);
  const shake = seg(l, AT(977, 8) - 4, AT(977, 8)) * (1 - seg(l, AT(1000, 8), AT(1000, 8) + 6));
  poseMike(w, f, { at: POD9, float: true, yaw: 0.5 + 0.35 * shake * Math.sin(l / 2.6), look: l < 40 ? v3(0.15, y, 0) : REAL9, tilt: -0.05 * shake });
  SPACE_LIGHT(w, v3(0, 1.2, -2));
  const t = tween(l, 0, len, E.inOutCubic);
  return { cam: look([0.1 - 0.1 * t, 2.6 - 0.4 * t, 3.4 + 3.6 * t], [0.0 + 0.2 * t, 0.75 + 1.1 * t, 0 - 3.5 * t], 50), bg: SPACE, labels: [
    { at: wp(w.real.tilt, -0.2, 0.75, 0.6), text: "NO SOLID SURFACE", color: "#ff9ad5", k: seg(l, AT(983, 8) - 4, AT(983, 8) + 4), dx: 60, dy: -90 },
  ], pills: [TOP("HOLOGRAM · NOT REAL", "#9fe2ff", seg(l, 10, 18) * (1 - seg(l, AT(1034, 8) - 8, AT(1034, 8) - 2))), TOP("A THOUGHT EXPERIMENT", "#ff9ad5", seg(l, AT(1034, 8) - 2, AT(1034, 8) + 6))] };
};

// 10 · SCIENCE IS AMAZING. Back in the lab, Mike waves beside a beautiful glowing Saturn hologram; golden sparkles and
// blue stars, then confetti. Slow orbit.
const HOLO10 = v3(0.4, 1.45, -0.7), M10: V3 = [-0.5, 0, -0.05], TABLE10: V3 = [0.3, 0, -0.8];
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "stars", "table", "holo", "sparkles", "confetti"]);
  w.table.position.set(...TABLE10);
  placeSaturn(w.holo, v3(HOLO10.x, HOLO10.y + 0.04 * Math.sin(f / 15), HOLO10.z), 0.5, [0.38, 0, 0.42], f * 0.02);
  const wave = seg(l, AT(1162, 9) - 6, AT(1162, 9)) * (1 - seg(l, 200, 215));
  poseMike(w, f, { at: M10, yaw: 0.25, joy: true, look: l < AT(1142, 9) ? HOLO10 : v3(0, 0.9, 4), lift: 0.06 * Math.max(0, Math.sin((l - 72) / 5)) * seg(l, 72, 78) * (1 - seg(l, 86, 92)),
    arms: { right: { offset: [0.16 + 0.07 * Math.sin(l / 3), 0.42, 0.08], weight: wave }, left: { target: reach(ballAt(f, M10), HOLO10, 0.55), weight: seg(l, 18, 26) * (1 - seg(l, AT(1162, 9) - 8, AT(1162, 9))) } } });
  sparkle(w, f, HOLO10, 1.0, 20, 17, 0.4, l % 2 < 1 ? "#ffe9a8" : "#ffe9a8");
  confettiAt(w, l, AT(1142, 9), v3(0, 1.6, -0.3));
  w.warm.position.copy(HOLO10); w.warm.intensity = 1.4;
  LAB_LIGHT(w, v3(0, 0.8, -0.3));
  const t = tween(l, 0, len, E.inOutSine), a = -0.3 + 0.45 * t, c = v3(-0.05, 0.78, -0.35), R = 3.7;
  return { cam: look([c.x + Math.sin(a) * R, 1.2 + 0.1 * t, c.z + Math.cos(a) * R], [c.x, c.y, c.z], 50), bg: SPACE, pills: [
    TOP("ONLY PLANET LESS DENSE THAN WATER", "#ffd34a", seg(l, AT(1096, 9) - 2, AT(1096, 9) + 6) * (1 - seg(l, AT(1162, 9) - 8, AT(1162, 9) - 2))),
    TOP("FOLLOW FACT TOONZ", "#62e8ff", seg(l, AT(1162, 9) - 2, AT(1162, 9) + 6)),
  ] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = saturnScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 40, kind: "chime", variant: "sparkle", label: "the little Saturn glints" },
  { frame: CUTS[1] + 1, kind: "whoosh", variant: "soft", label: "out into space" },
  { frame: CUTS[4] + STEEL_START + FALL, kind: "bubble", variant: "splash", label: "metal ball in" },
  { frame: CUTS[4] + WOOD_START + FALL, kind: "bubble", variant: "splash", label: "wooden ball in" },
  { frame: CUTS[7] + SAT8_WET - 3, kind: "bubble", variant: "splash", label: "Saturn in the tub" },
  { frame: CUTS[9] + AT(1142, 9), kind: "pop", label: "confetti" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const saturn: Film = {
  meta: { title: "Saturn Could Float in Water!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 870,
    score: { tempo: BPM, form: "curiosity saturn density float numbers gases bathtub thoughtful finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
