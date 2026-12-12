// SOME TURTLES CAN BREATHE THROUGH THEIR BUTTS! A vertical (9:16) 3D cartoon explainer about the Fitzroy River
// turtle's cloacal respiration, narrated, under 45 s.
//
// Story in three sentences:
//   Setup:          from an underwater station Mike does a double take at a passing turtle, and meets the Fitzroy
//                   River turtle of Queensland, Australia, which has lungs and breathes air at the surface like others.
//   Transformation: underwater it has a second way to get oxygen: it pumps water through its cloaca, near its tail,
//                   into two special pouches whose thin, folded walls pass dissolved oxygen into its blood.
//   Payoff:         so it can stay underwater much longer; not every turtle does this so well and it still has lungs;
//                   nature is full of surprises, and Mike waves from his little submarine.
// The token: the glowing cyan oxygen particles (in the river, through the pouches, across the membrane).
//
// Clock: the narration (Kokoro, voice af_heart; films/turtle/narration.json, baked in turtleVoice.ts) is measured
// first; every cut sits on the score's grid (1800/17 bpm: a beat = 17 frames, a bar = 68) just before its line.
// EVERYTHING IS A STYLISED, FAMILY-FRIENDLY ILLUSTRATION: the oxygen particles, the arrows, the pouches and the membrane
// are educational metaphors, simplified and not to scale. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./turtleVoice";
import { turtleScore } from "./turtleScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, swim, memY, MEM, NO2, NB, NDOT, NGRASS, SURF, bedH, waveBank, type World, type Turtle, type SwimOpts } from "./turtleWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1292;                                                              // 19 bars of 68 frames
const CUTS = [0, 102, 255, 391, 510, 629, 765, 884, 969, 1088, N];            // each just before its line, on the beat grid
const TITLES = ["BREATHING THROUGH WHAT?", "MEET THE FITZROY TURTLE", "TURTLES HAVE LUNGS", "A SECRET SECOND ROUTE", "CLOACAL RESPIRATION", "TWO SPECIAL POUCHES", "OXYGEN INTO BLOOD", "LONGER DIVES", "NOT EVERY TURTLE", "NATURE IS WILD!"];
const TITLE_ACCENT = ["#ffd34a", "#7fe36a", "#ff8ab0", "#7ff8ff", "#5fc8ff", "#ff9aa8", "#ff5a6a", "#ffd34a", "#b48cff", "#7fe36a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const RIVER: Bg = { top: "#8ff0e6", mid: "#2fb0c0", low: "#137a96", glow: "rgba(255,250,200,0.3)" };
const DEEPER: Bg = { top: "#4fd0d8", mid: "#1d8fae", low: "#0f5a80", glow: "rgba(220,255,240,0.2)" };
const LAB: Bg = { top: "#1d6a9e", mid: "#145a8a", low: "#0d3a6a", glow: "rgba(150,240,255,0.22)" };
const SKY: Bg = { top: "#3f8fe8", mid: "#8fd0ff", low: "#e6f6ff", glow: "rgba(255,240,190,0.35)" };
const WATERBG: Bg = { top: "#3fc0d0", mid: "#1d8fae", low: "#0f5a80" };
const TISSUE: Bg = { top: "#8a2a4a", mid: "#6a1a3a", low: "#3a0a26", glow: "rgba(255,120,150,0.18)" };
const fillBg = (ctx: Ctx, env: Env, o: Bg, y0: number, y1: number, alpha = 1) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = Math.min(1, alpha); ctx.beginPath(); ctx.rect(0, y0, env.W, y1 - y0); ctx.clip();
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, o.top); g.addColorStop(0.55, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, y0, env.W, y1 - y0);
  if (o.glow) { const cy = y0 + (y1 - y0) * 0.25, rg = ctx.createRadialGradient(env.W * 0.5, cy, 0, env.W * 0.5, cy, env.H * 0.6); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, y0, env.W, y1 - y0); }
  ctx.restore();
};
const backdrop = (ctx: Ctx, env: Env, o: Bg, alpha = 1) => { if (alpha > 0) fillBg(ctx, env, o, 0, env.H, alpha); };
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
    ctx.fillStyle = "rgba(4,30,50,0.45)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#0c3a5e"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd34a", color: "#ffffff", plate: "rgba(6,36,60,0.8)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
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
    ctx.fillStyle = "rgba(6,36,60,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
/** Mike riding in his little glass submarine; yaw 0 faces +z */
const subMike = (w: World, f: number, at: V3, scale: number, o: Omit<MikeOpts, "at" | "scale" | "float"> & { pitch?: number } = {}) => {
  const c = w.sub.root; c.visible = true; c.position.set(at[0], at[1] + 0.05 * scale * Math.sin(f / 18), at[2]); c.rotation.set(o.pitch ?? 0, o.yaw ?? 0, 0.05 * Math.sin(f / 23), "YXZ"); c.scale.setScalar(scale);
  w.sub.prop.rotation.z = f * 0.5;
  poseMike(w, f, { ...o, scale: 0.82 * scale, at: [c.position.x, c.position.y + 0.05 * scale, c.position.z] });
};
const handOf = (w: World, side: "left" | "right") => wp(w.mike.rig.limbs[`arms.${side}`].end);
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
const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), P0 = new THREE.Vector3(), S0 = new THREE.Vector3();
const sd = (w: World, i: number, k: number) => w.seeds[(i * 4 + k) % w.seeds.length];
const zero = (m: THREE.InstancedMesh, from = 0) => { M4.makeScale(0, 0, 0); for (let i = from; i < m.count; i++) m.setMatrixAt(i, M4); m.instanceMatrix.needsUpdate = true; };
/** place the turtle: position, heading (yaw 0 swims toward +z), pitch (+ dives nose-down), and its swimming pose */
const turtleAt = (t: Turtle, f: number, at: V3 | THREE.Vector3, yaw: number, o: SwimOpts & { pitch?: number; roll?: number; scale?: number } = {}) => {
  const q = Array.isArray(at) ? at : [at.x, at.y, at.z] as V3; t.root.position.set(...q); t.root.rotation.set(o.pitch ?? 0, yaw, o.roll ?? 0, "YXZ"); t.root.scale.setScalar(o.scale ?? 1);
  swim(t, f, { blink: blinkAt(f, 3), ...o }); t.root.updateMatrixWorld(true);
};
/** the river: caustics, swaying grass, sunbeams and motes, all from the frame */
const riverOn = (w: World, f: number, o: { y?: number; surface?: boolean; rays?: boolean; speed?: number; motes?: boolean; plants?: boolean } = {}) => {
  const R = w.river, sp = o.speed ?? 1; R.root.position.set(0, o.y ?? 0, 0);
  R.causticTex[0].offset.set(f * 0.0021 * sp, f * 0.0013 * sp); R.causticTex[1].offset.set(-f * 0.0016 * sp, f * 0.0019 * sp);
  R.grassU.value = f * sp; R.rippleTex.offset.set(f * 0.0012 * sp, f * 0.0008 * sp);
  R.grass.visible = R.bushes.visible = o.plants ?? true; R.surface.visible = o.surface ?? true; R.rays.visible = o.rays ?? true; R.motes.visible = o.motes ?? true;
  R.rays.children.forEach((m, i) => { m.position.x = (m.userData.base as number) + 0.6 * Math.sin(f * 0.01 * sp + i * 1.7); ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (0.06 + 0.05 * (0.5 + 0.5 * Math.sin(f * 0.03 * sp + i * 2.3))); });
  R.motes.position.set(0.1 * Math.sin(f / 90), frac(f * 0.0006) * 0.8 - 0.4, 0);
};
/** rising bubbles from a point (a breath of air, a stream from the station) */
const bubblesFrom = (w: World, f: number, from: THREE.Vector3, n: number, spread = 0.25, rise = 2.2, size = 0.05, seed = 0) => {
  const B = w.bubbles; B.visible = true;
  for (let i = 0; i < NB; i++) { if (i >= n) { M4.makeScale(0, 0, 0); B.setMatrixAt(i, M4); continue; }
    const a = sd(w, i + seed, 0), b = sd(w, i + seed, 1), c = sd(w, i + seed, 2), t = frac(a + f * (0.008 + 0.006 * c)), s = size * (0.5 + c) * (t < 0.08 ? t / 0.08 : 1);
    P0.set(from.x + (b - 0.5) * spread + 0.06 * Math.sin(f / 9 + i), from.y + t * rise, from.z + (c - 0.5) * spread); S0.setScalar(s); M4.compose(P0, Q0, S0); B.setMatrixAt(i, M4); }
  B.instanceMatrix.needsUpdate = true;
};
/** dissolved oxygen as tiny glowing particles drifting in a box (symbolic, not bubbles) */
const o2Cloud = (w: World, f: number, c: THREE.Vector3, size: THREE.Vector3, n: number, s = 0.022, k = 1) => {
  const O = w.o2; O.visible = true;
  for (let i = 0; i < NDOT; i++) { if (i >= n) { M4.makeScale(0, 0, 0); O.setMatrixAt(i, M4); continue; }
    const a = sd(w, i + 300, 0), b = sd(w, i + 300, 1), cc = sd(w, i + 300, 2), d = sd(w, i + 300, 3), tw = 0.6 + 0.4 * Math.sin(f / 6 + i * 2.1);
    P0.set(c.x + (frac(a + f * 0.0012 * (d - 0.5)) - 0.5) * size.x, c.y + (b - 0.5) * size.y + 0.08 * Math.sin(f / 30 + i), c.z + (cc - 0.5) * size.z); S0.setScalar(s * (0.6 + 0.8 * d) * tw * k); M4.compose(P0, Q0, S0); O.setMatrixAt(i, M4); }
  O.instanceMatrix.needsUpdate = true;
};

/** Mike's underwater lab: a dark glossy floor with drifting glints, so the holograms read */
const labFloor = (w: World, f: number) => { w.floor.position.set(0, 0.0, -2); w.floor.scale.setScalar(1.6); const fm = w.floor.material as THREE.MeshPhysicalMaterial; fm.color.set("#0f3556"); fm.roughness = 0.75; fm.clearcoat = 0.15; o2Cloud(w, f, v3(0, 2.4, -2.5), v3(10, 4.5, 5), 120, 0.014, 0.7); };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Bg; layers?: [Bg, number][]; split?: [THREE.Vector3, Bg, Bg]; vig?: number; labels?: Label[]; wash?: [string, number]; fog?: [string, number, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "turtleWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "turtleCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.1, 2000));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  // reset everything shared between shots (the world is memoised)
  for (const s of w.sparkles.children) s.visible = false;
  const objs: THREE.Object3D[] = [w.sub.root, w.turtle.root, ...w.holo.map((h) => h.root), w.station.root, w.river.root, ...w.fish.map((x) => x.root), w.bank.root, ...w.lungs, w.drop.root, w.clock.root, w.pouches.root, w.membrane.root, ...w.platforms, w.floor];
  for (const o of objs) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.holo.forEach((h) => { h.body.scale.set(1, 1, 1); h.root.rotation.order = "YXZ"; });
  w.turtle.root.rotation.order = "YXZ";
  w.floor.rotation.x = -Math.PI / 2; (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#1d6a8a");
  w.arrows.forEach((a) => (a.mat.opacity = 0.9));
  w.pouches.pouches.forEach((p) => p.scale.setScalar(1));
  zero(w.bubbles); zero(w.o2);
  w.warm.intensity = 0; w.cool.intensity = 0; w.warm.distance = 12; w.cool.distance = 12; w.key.color.set("#fff0d6"); w.fill.color.set("#cff8ff"); w.fill.groundColor.set("#6a5a3a"); w.rimA.color.set("#9fffe0"); w.rimB.color.set("#ffd27f");
  w.station.lamp.intensity = 5;
  const out = fn(w, f, local, cam, len);
  const fog = w.scene.fog as THREE.Fog;
  if (out.fog) { fog.color.set(out.fog[0]); fog.near = out.fog[1]; fog.far = out.fog[2]; } else { fog.near = 1000; fog.far = 3000; }
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  if (out.split) { const p = out.split[0].clone().project(cam), y = Math.min(env.H, Math.max(0, (1 - p.y) / 2 * env.H)); fillBg(ctx, env, out.split[1], 0, y); fillBg(ctx, env, out.split[2], y, env.H); }
  else { backdrop(ctx, env, out.bg ?? RIVER); for (const [b, a] of out.layers ?? []) backdrop(ctx, env, b, a); }
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.22, "#04263a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.016, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · BREATHING THROUGH WHAT? Mike peers out of a round window in an underwater station as a friendly olive-brown
// turtle swims past; he follows it, turns to us astonished (a double take) and snaps back to look again. Bubbles drift
// up. The camera pushes in quickly.
const WINY = 1.75;
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "station", "river", "turtle", "bubbles"]);
  riverOn(w, f, { surface: false });
  w.station.root.position.set(0, WINY, -1.2);
  const k = tween(l, 4, len - 6, E.inOutSine), tx = -2.6 + 5.4 * k, TP = v3(tx, WINY - 0.35, 0.95);
  turtleAt(w.turtle, f, TP, Math.PI / 2 + 0.12, { stroke: 1, rate: 0.16, headYaw: -0.35, headPitch: 0.05, pitch: -0.05 });
  // the double take: follows the turtle, swings to camera with a start, snaps back
  const take = seg(l, 40, 46) * (1 - seg(l, 58, 64)), M = v3(0, WINY - 0.5, -1.75);
  const lookAt = TP.clone().lerp(v3(0, WINY + 0.2, 6), take);
  poseMike(w, f, { at: [M.x, M.y, M.z], yaw: 0.05 * Math.sin(f / 20), look: lookAt, surprise: 0.25 + 0.75 * seg(l, 42, 48), lift: 0.08 * seg(l, 42, 46) * (1 - seg(l, 52, 60)), squash: -0.05 * seg(l, 42, 46),
    arms: { left: { offset: [-0.1, 0.38, 0.12], weight: tween(l, 44, 50, E.outBack) * 0.7 }, right: { offset: [0.1, 0.38, 0.12], weight: tween(l, 44, 50, E.outBack) * 0.7 } } });
  bubblesFrom(w, f, v3(-1.1, 0.2, 0.4), 26, 2.6, 3.6, 0.06);
  lightAt(w, v3(0, 1.6, 0.5), { dir: v3(0.2, 1.0, 0.5), key: 1.0, fill: 0.8, env: 1.0, rimA: 1.0, rimB: 1.0 });
  w.warm.position.set(0, WINY, -1.0); w.warm.intensity = 3; w.warm.distance = 3; w.warm.color.set("#ffd9a8");
  const push = tween(l, 0, len, E.inOutCubic);
  return { cam: look([0.15, WINY + 0.2 - 0.15 * push, 7.4 - 3.0 * push], [0, WINY - 0.25, -0.5], 48), bg: RIVER, fog: ["#3ab4c4", 6, 30], vig: 0.24 };
};

// 2 · MEET THE FITZROY TURTLE. A sunlit river in Queensland: the streamlined turtle with its flattened olive-brown shell
// and pale eye rings glides over golden pebbles; Mike follows in his little transparent submarine. The camera tracks.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "river", "turtle", "fish"]);
  riverOn(w, f);
  const k = tween(l, 0, len, E.inOutSine), x = -2.2 + 3.6 * k, TP = v3(x, 1.15 + 0.06 * Math.sin(f / 25), 0.2);
  turtleAt(w.turtle, f, TP, Math.PI / 2 - 0.35, { stroke: 1, rate: 0.13, headYaw: 0.25, roll: 0.04 });
  subMike(w, f, [x - 1.45, 1.8, -0.7], 0.5, { yaw: Math.PI / 2 - 0.5, look: TP, surprise: 0.3, joy: l > len - 50 });
  w.fish.forEach((fi, i) => { if (i > 5) { fi.root.visible = false; return; } const a = sd(w, i + 900, 0), b = sd(w, i + 900, 1), fx = -6 + 12 * frac(a + f * 0.0025), fy = 1.9 + 1.6 * b; fi.root.position.set(fx, fy + 0.05 * Math.sin(f / 10 + i), -3.5 - 2 * b); fi.root.rotation.set(0, Math.PI / 2, 0); fi.tail.rotation.y = 0.5 * Math.sin(f * 0.5 + i); });
  lightAt(w, TP, { dir: v3(0.3, 1.0, 0.4), key: 1.05, fill: 0.85, env: 1.0, rimA: 1.1, rimB: 1.1 });
  return { cam: look([x + 0.55, 1.75, 4.8], [x + 0.4, 1.05, 0], 50), bg: RIVER, fog: ["#3ab4c4", 7, 34], vig: 0.22, labels: [
    { at: w.turtle.head.localToWorld(v3(0.1, 0.08, 0.12)), text: "PALE EYE RINGS", color: "#fff3c8", k: seg(l, 30, 40), dx: -80, dy: -170 },
    { at: w.turtle.body.localToWorld(v3(0, 0.3, -0.1)), text: "STREAMLINED SHELL", color: "#c9b06a", k: seg(l, 60, 70), dx: -60, dy: -230 },
    { at: TP.clone().add(v3(0.4, -0.6, 0)), text: "QUEENSLAND, AUSTRALIA", color: "#7fe36a", k: seg(l, 96, 106), dx: 0, dy: 200 },
  ] };
};

// 3 · TURTLES HAVE LUNGS. A split-level view: the river below, sky and red-earth banks with gum trees above. The turtle
// lifts its snout so its nostrils break the surface; Mike watches from his floating raft; a pink lung icon glows BESIDE
// the turtle, not inside it. The camera rises through the waterline.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "river", "turtle", "bank", "lung0", "bubbles"]);
  riverOn(w, f, { y: -3.2, surface: false, rays: false, motes: false });
  w.bank.root.position.set(0, 0, 0); waveBank(w.bank, f);
  w.bank.raft.position.set(-1.55, 0.02 * Math.sin(f / 16), 0.4); w.bank.raft.rotation.set(0.03 * Math.sin(f / 21), 0.4, 0.03 * Math.sin(f / 17));
  const up = E.inOutCubic(seg(l, 6, 40)), TP = v3(0.55, -0.62 + 0.3 * up, 0.5);
  turtleAt(w.turtle, f, TP, -0.55, { stroke: 0.35, rate: 0.08, pitch: -0.22 * up, headPitch: 0.55 * up, neck: up });
  poseMike(w, f, { at: [-1.55, 0.12, 0.4], yaw: 0.7, look: wp(w.turtle.head), surprise: 0.3 + 0.4 * seg(l, 40, 50), joy: l > len - 40 && l < len - 4,
    arms: { right: { target: reach(v3(-1.35, 0.95, 0.5), wp(w.turtle.head), 0.5), weight: tween(l, 50, 60, E.outBack) * 0.75 } } });
  const L = w.lungs[0]; L.position.set(1.3, 1.0 + 0.05 * Math.sin(f / 15), 0.7); const br = 1.7 * (1 + 0.06 * Math.sin(f / 9) * seg(l, 60, 70)) * E.outBack(seg(l, 52, 66)) + 0.001; L.scale.set(br, br, br);
  bubblesFrom(w, f, wp(w.turtle.head).add(v3(0, -0.2, 0)), l < 40 ? 10 : 0, 0.15, 0.8, 0.035, 40);
  lightAt(w, v3(0, 0, 0), { dir: v3(0.5, 0.9, 0.5), key: 1.0, fill: 0.9, env: 1.0, rimA: 0.9, rimB: 1.1 });
  const rise = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.25, -0.85 + 1.75 * rise, 6.4], [0.2, -0.15 + 0.75 * rise, 0], 50), split: [v3(0, 0, 2.5), SKY, WATERBG], vig: 0.2, labels: [
    { at: wp(w.turtle.head).add(v3(0, 0.12, 0.05)), text: "NOSTRILS UP", color: "#7ff8ff", k: seg(l, 34, 44), dx: -40, dy: -140 },
    { at: L.position.clone().add(v3(0, 0.4, 0)), text: "LUNGS: AIR", color: "#ff8ab0", k: seg(l, 64, 74), dx: -30, dy: -120 },
  ] };
};

// 4 · A SECRET SECOND ROUTE. The turtle dives into the clear river; Mike follows at a safe distance in his submarine.
// Tiny glowing particles stand for oxygen dissolved in the water (not air bubbles). A descending tracking shot.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "river", "turtle", "o2"]);
  riverOn(w, f);
  const k = tween(l, 0, len, E.inOutSine), TP = v3(0.3 - 0.4 * k, 3.0 - 1.9 * k, 0.2 - 0.6 * k);
  turtleAt(w.turtle, f, TP, -0.35, { stroke: 1, rate: 0.14, pitch: 0.55 - 0.45 * k, headPitch: -0.1 });
  subMike(w, f, [1.1 - 0.3 * k, 3.6 - 1.7 * k, 1.4 - 0.5 * k], 0.48, { yaw: -0.6, pitch: 0.25, look: TP, surprise: 0.3 });
  o2Cloud(w, f, v3(0.2, 2.0, -0.2), v3(6, 4, 4), 240, 0.022, seg(l, 6, 30));
  lightAt(w, TP, { dir: v3(0.25, 1.0, 0.35), key: 1.0, fill: 0.85, env: 1.0, rimA: 1.1, rimB: 1.0 });
  return { cam: look([1.0 - 0.4 * k, 3.4 - 1.8 * k, 5.4 - 0.4 * k], [0.25 - 0.3 * k, 2.6 - 1.8 * k, 0], 50), bg: RIVER, layers: [[DEEPER, k * 0.6]], fog: ["#36a8bc", 7, 32], vig: 0.24, labels: [
    { at: v3(-1.1, 2.6 - 1.2 * k, 0.6), text: "OXYGEN IN THE WATER", color: "#7ff8ff", k: seg(l, 30, 40), dx: 170, dy: -170 },
  ] };
};

// 5 · CLOACAL RESPIRATION. In Mike's underwater lab a hologram turtle hovers in side view; gentle blue arrows show water
// drawn in and pushed out near its tail, where the cloaca opens (no anatomy shown). Mike points. A slow orbit.
const HOLO = v3(-0.3, 1.45, -0.4);
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "holo0", "arrow0", "arrow1", "plat0", "floor", "o2"]);
  labFloor(w, f);
    w.platforms[0].position.set(HOLO.x - 0.2, 0.08, HOLO.z); w.platforms[0].scale.setScalar(1.0);
  const H = w.holo[0]; turtleAt(H, f, HOLO, Math.PI / 2 - 0.3, { stroke: 0.3, rate: 0.06, scale: 1.3 });
  const pump = 0.5 + 0.5 * Math.sin(f * 0.11);
  w.arrows[0].mat.opacity = 0.25 + 0.75 * pump; w.arrows[1].mat.opacity = 0.25 + 0.75 * (1 - pump);
  w.arrows[0].tex.offset.x = -f * 0.03; w.arrows[1].tex.offset.x = -f * 0.03;
  w.arrows.forEach((a) => a.root.scale.setScalar(E.outBack(seg(l, 14 + 6 * w.arrows.indexOf(a), 26 + 6 * w.arrows.indexOf(a))) + 0.001));
  const tailW = H.body.localToWorld(v3(0, -0.02, -0.9));
  poseMike(w, f, { at: [0.85, 0, 0.85], yaw: -0.6, look: tailW, surprise: 0.3, lean: 0.05,
    arms: { right: { target: reach(v3(0.65, 0.85, 0.9), tailW, 0.55), weight: tween(l, 20, 30, E.outBack) * 0.85 } } });
  lightAt(w, HOLO, { dir: v3(0.3, 0.9, 0.7), key: 0.9, fill: 0.8, env: 1.0, rimA: 1.0, rimB: 1.0 });
  w.cool.position.copy(HOLO).add(v3(0, 0.4, 0.8)); w.cool.intensity = 4; w.cool.distance = 4; w.cool.color.set("#62f0ff");
  const a = 0.2 - 0.35 * tween(l, 0, len, E.inOutSine);
  return { cam: look([Math.sin(a) * 5.6 - 0.3, 2.9, Math.cos(a) * 5.6 + 0.2], [-0.45, 0.95, -0.3], 50), bg: LAB, fog: ["#1d6a9e", 6, 28], vig: 0.26, labels: [
    { at: tailW, text: "CLOACA: NEAR THE TAIL", color: "#5fc8ff", k: seg(l, 30, 40), dx: 170, dy: 170 },
    { at: H.body.localToWorld(v3(0, 0.3, -1.7)), text: "WATER IN", color: "#4fb8ff", k: seg(l, 50, 60), dx: 60, dy: -130 },
    { at: H.body.localToWorld(v3(0, -0.35, -1.65)), text: "WATER OUT", color: "#bff6ff", k: seg(l, 70, 80), dx: 20, dy: 110 },
  ] };
};

// 6 · TWO SPECIAL POUCHES. A stylised cutaway: a passage from the opening branches into two soft rounded pouches with
// finely folded walls threaded with red and blue capillaries; they gently fill and empty, glowing oxygen flowing in.
// Mike presents from a little hologram platform. A slow macro push.
const PCH = v3(0.35, 1.7, -0.6);
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pouches", "plat0", "plat1", "floor", "o2"]);
  labFloor(w, f);
    w.platforms[0].position.set(PCH.x, 0.06, PCH.z); w.platforms[0].scale.setScalar(0.85);
  w.platforms[1].position.set(-1.15, 0.06, 0.6); w.platforms[1].scale.setScalar(0.42);
  const P = w.pouches; P.root.position.copy(PCH); P.root.scale.setScalar(0.95 * E.outBack(seg(l, 0, 14)) + 0.001); P.root.rotation.y = -0.15 + 0.1 * Math.sin(f / 60);
  const pump = 0.5 + 0.5 * Math.sin(f * 0.11); P.pouches.forEach((p) => p.scale.setScalar(0.94 + 0.1 * pump));
  for (let i = 0; i < NO2; i++) { const side = i % 2, path = P.inflow[side], t = frac(sd(w, i, 0) + f * 0.006), u = t * (path.length - 1), j = Math.min(path.length - 2, Math.floor(u)), r = u - j;
    P0.copy(path[j]).lerp(path[j + 1], r); const inside = j === path.length - 2; if (inside) { const a = sd(w, i, 1) * TAU, b = (sd(w, i, 2) - 0.5) * 2; P0.add(v3(Math.cos(a) * 0.3 * r, b * 0.3 * r, Math.sin(a) * 0.25 * r)); }
    P0.x += (sd(w, i, 3) - 0.5) * 0.12 * (1 - (inside ? 1 : 0)); S0.setScalar(0.022 * (inside ? 1 - 0.7 * r : 1) * seg(l, 10, 20)); M4.compose(P0, Q0, S0); P.o2.setMatrixAt(i, M4); }
  P.o2.instanceMatrix.needsUpdate = true;
  poseMike(w, f, { at: [-1.15, 0.08, 0.6], yaw: 0.45, look: PCH.clone().add(v3(0, 0.3, 0)), surprise: 0.3 + 0.3 * seg(l, 50, 60), joy: l > len - 30,
    arms: { right: { target: reach(v3(-0.95, 0.95, 0.65), PCH.clone().add(v3(-0.4, 0.4, 0)), 0.55), weight: tween(l, 16, 26, E.outBack) * 0.85 } } });
  lightAt(w, PCH, { dir: v3(0.3, 0.9, 0.8), key: 0.95, fill: 0.8, env: 1.1, rimA: 1.2, rimB: 1.2 });
  w.warm.position.copy(PCH).add(v3(0, 0.3, 1.2)); w.warm.intensity = 4; w.warm.distance = 4; w.warm.color.set("#ffc0c8");
  const k = tween(l, 0, len, E.inOutSine);
  const lp = P.root.localToWorld(P.pouches[0].position.clone()), rp = P.root.localToWorld(P.pouches[1].position.clone());
  return { cam: look([-0.4 + 0.35 * k, 1.9 - 0.1 * k, 6.6 - 1.3 * k], [0.0 + 0.2 * k, 1.0 + 0.15 * k, -0.4], 50), bg: LAB, fog: ["#1d6a9e", 6, 28], vig: 0.26, labels: [
    { at: lp.clone().add(v3(-0.3, 0.45, 0.2)), text: "POUCH", color: "#ff9aa8", k: seg(l, 20, 30), dx: -40, dy: -150 },
    { at: rp.clone().add(v3(0.3, 0.45, 0.2)), text: "POUCH", color: "#ff9aa8", k: seg(l, 26, 36), dx: 40, dy: -150 },
    { at: rp.clone().add(v3(0.25, -0.15, 0.45)), text: "FOLDED WALLS", color: "#ffd0e0", k: seg(l, 60, 70), dx: 60, dy: 170 },
    { at: P.root.localToWorld(v3(0, -1.05, 0.15)), text: "WATER FLOWS IN", color: "#7ff8ff", k: seg(l, 84, 94), dx: -120, dy: 60 },
  ] };
};

// 7 · OXYGEN INTO BLOOD. A macro cross-section: water above a thin folded membrane, blood vessels below with red cells
// streaming past. Glowing cyan oxygen particles cross the membrane into the vessels and are carried away; the water
// itself stays on its side. Tiny Mike watches from his submarine, delighted. A lateral slide.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "membrane"]);
  const Mb = w.membrane; Mb.root.position.set(0, 0, 0);
  // oxygen: drifts down through the water, crosses the membrane (a brief flash), joins the top vessel's flow
  for (let i = 0; i < MEM.NO; i++) { const a = sd(w, i + 500, 0), b = sd(w, i + 500, 1), c = sd(w, i + 500, 2), t = frac(a + f * 0.0055), x0 = MEM.x0 + (MEM.x1 - MEM.x0) * b;
    let x = x0, y = 0, z = (c - 0.5) * 1.6, s = 0.035;
    if (t < 0.5) { const u = t / 0.5; y = 1.9 - (1.9 - memY(x0)) * u; x = x0 + 0.1 * Math.sin(f / 13 + i); }
    else if (t < 0.6) { const u = (t - 0.5) / 0.1; y = memY(x0) - (memY(x0) - MEM.vy[0]) * u; s *= 1 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 2)); }
    else { const u = (t - 0.6) / 0.4; x = x0 + 3 * u; y = MEM.vy[0] + 0.12 * Math.sin(i + u * 6); z = -0.2 + (c - 0.5) * 0.3; }
    P0.set(x, y, z); S0.setScalar(s * seg(l, 4, 14)); M4.compose(P0, Q0, S0); Mb.o2.setMatrixAt(i, M4); }
  Mb.o2.instanceMatrix.needsUpdate = true;
  // water molecules: wander above the membrane and bounce off it
  for (let i = 0; i < MEM.NW; i++) { const a = sd(w, i + 700, 0), b = sd(w, i + 700, 1), c = sd(w, i + 700, 2), x = MEM.x0 + (MEM.x1 - MEM.x0) * frac(a + f * 0.0007 * (c - 0.5));
    const y = memY(x) + 0.18 + 1.7 * Math.abs(Math.sin(b * 9 + f * 0.012 * (0.6 + c))); P0.set(x, y, (c - 0.5) * 2); S0.setScalar(0.06 + 0.03 * c); M4.compose(P0, Q0, S0); Mb.water.setMatrixAt(i, M4); }
  Mb.water.instanceMatrix.needsUpdate = true;
  // red cells along both vessels
  const qq = new THREE.Quaternion();
  for (let i = 0; i < MEM.NC; i++) { const v = i % 2, a = sd(w, i + 800, 0), b = sd(w, i + 800, 1), x = MEM.x0 - 0.5 + (MEM.x1 - MEM.x0 + 1) * frac(a + f * (v ? 0.003 : 0.004)), y = MEM.vy[v] + (b - 0.5) * 0.25, z = -0.2 + 0.4 * v + (sd(w, i + 800, 2) - 0.5) * 0.25;
    qq.setFromEuler(new THREE.Euler(a * 6 + f * 0.02, b * 6, 0)); P0.set(x, y, z); S0.setScalar(0.075); M4.compose(P0, qq, S0); Mb.cells.setMatrixAt(i, M4); }
  Mb.cells.instanceMatrix.needsUpdate = true;
  const k = tween(l, 0, len, E.inOutSine), cx = -1.4 + 2.6 * k;
  subMike(w, f, [cx - 0.7, 0.85, 1.0], 0.34, { yaw: 0.5, pitch: 0.3, look: v3(cx, 0, 0), joy: l > 30 });
  lightAt(w, v3(cx, 0, 0), { dir: v3(0.2, 0.9, 0.7), key: 1.0, fill: 0.8, env: 1.1, rimA: 1.0, rimB: 1.0 });
  return { cam: look([cx, 0.0, 4.6], [cx + 0.1, -0.35, 0], 48), split: [v3(cx, 0, 0), WATERBG, TISSUE], vig: 0.26, labels: [
    { at: v3(cx + 0.8, 0.9, 0), text: "WATER", color: "#5aa8ff", k: seg(l, 8, 18), dx: 30, dy: -70 },
    { at: v3(cx + 0.6, memY(cx + 0.6), 0.5), text: "THIN SURFACE", color: "#ffd0e0", k: seg(l, 30, 40), dx: 120, dy: -90 },
    { at: v3(cx - 0.4, MEM.vy[0], 0), text: "OXYGEN INTO BLOOD", color: "#ff5a6a", k: seg(l, 60, 70), dx: 60, dy: 200 },
  ] };
};

// 8 · LONGER DIVES. A time-lapse: the turtle calmly explores pebbles and eelgrass while sunbeams and caustics sweep
// across the riverbed; Mike, in his submarine, checks an unnumbered clock whose hands race. A wide, steady glide.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "river", "turtle", "clock", "fish"]);
  riverOn(w, f * 4, { speed: 1 });
  const k = tween(l, 0, len, E.linear), x = -1.4 + 2.4 * k, z = -0.2 + 0.3 * Math.sin(k * 5), TP = v3(x, bedH(x, z) + 0.24, z);
  turtleAt(w.turtle, f, TP, Math.PI / 2 + 0.4 * Math.sin(k * 7), { stroke: 0.5, rate: 0.35, headYaw: 0.6 * Math.sin(f * 0.07), headPitch: -0.25 + 0.15 * Math.sin(f * 0.11), pitch: 0.12 });
  subMike(w, f, [1.6, 1.7, 1.0], 0.48, { yaw: -0.45, look: w.clock.root.position, surprise: 0.2 + 0.3 * seg(l, 40, 60) });
  const C = w.clock; C.root.position.set(1.05, 2.45, 1.45); C.root.rotation.set(0, -0.35, 0); C.root.scale.setScalar(0.62 * E.outBack(seg(l, 4, 16)) + 0.001);
  C.minute.rotation.z = -f * 0.25; C.hour.rotation.z = -f * 0.25 / 12; C.second.visible = false;
  w.fish.forEach((fi, i) => { if (i < 6) { fi.root.visible = false; return; } const a = sd(w, i + 900, 0), b = sd(w, i + 900, 1), fx = 6 - 12 * frac(a + f * 0.006), fy = 1.6 + 1.6 * b; fi.root.position.set(fx, fy, -2.5 - 2.5 * b); fi.root.rotation.set(0, -Math.PI / 2, 0); fi.tail.rotation.y = 0.5 * Math.sin(f * 0.7 + i); });
  // the sun swings across the sky in time-lapse
  const sun = -0.9 + 1.8 * k;
  lightAt(w, TP, { dir: v3(Math.sin(sun) * 0.9, 1.0, 0.3 + 0.2 * Math.cos(sun)), key: 0.85 + 0.3 * Math.cos(sun), fill: 0.85, env: 1.0, rimA: 1.0, rimB: 1.0 });
  w.key.color.set("#ffe2b0").lerp(new THREE.Color("#fff6e8"), Math.cos(sun));
  return { cam: look([0.1 + 0.4 * k, 1.85, 5.2], [0.1 + 0.2 * k, 0.55, 0], 52), bg: RIVER, fog: ["#3ab4c4", 7, 34], vig: 0.22, labels: [
    { at: TP.clone().add(v3(0, 0.3, 0)), text: "STAYS UNDER LONGER", color: "#ffd34a", k: seg(l, 26, 36), dx: -40, dy: -260 },
  ] };
};

// 9 · NOT EVERY TURTLE. Mike shows two friendly hologram turtles: a domed one with a lung icon, and the Fitzroy turtle
// with a lung icon AND a water-drop icon ringed by oxygen bubbles. No claim that other turtles cannot take oxygen
// from water. A gentle pan.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "holo0", "holo1", "lung1", "lung2", "drop", "plat0", "plat1", "floor", "o2"]);
  labFloor(w, f);
    const A = v3(-1.3, 0, -0.6), B = v3(1.3, 0, -0.6);
  w.platforms[0].position.set(A.x, 0.06, A.z); w.platforms[0].scale.setScalar(0.62); w.platforms[1].position.set(B.x, 0.06, B.z); w.platforms[1].scale.setScalar(0.62);
  const g = w.holo[1]; turtleAt(g, f, A.clone().add(v3(0, 0.75, 0)), 0.85, { stroke: 0.2, rate: 0.05, scale: 1.1 }); g.body.scale.set(1, 1.6, 1);
  const fz = w.holo[0]; turtleAt(fz, f, B.clone().add(v3(0, 0.75, 0)), -0.85, { stroke: 0.2, rate: 0.05, scale: 1.1 });
  const pop = (o: THREE.Object3D, at: THREE.Vector3, t0: number, s = 0.75) => { o.position.copy(at).add(v3(0, 0.05 * Math.sin(f / 15 + at.x), 0)); o.scale.setScalar(s * E.outBack(seg(l, t0, t0 + 12)) + 0.001); };
  pop(w.lungs[1], A.clone().add(v3(0, 1.9, 0)), 10, 1.05); pop(w.lungs[2], B.clone().add(v3(-0.4, 1.9, 0)), 22, 1.05);
  pop(w.drop.root, B.clone().add(v3(0.45, 1.9, 0)), 44, 1.0);
  w.drop.bubbles.forEach((b, i) => { const a = f * 0.05 + (i * TAU) / 5; b.position.set(Math.cos(a) * 0.38, 0.05 * Math.sin(a * 2), Math.sin(a) * 0.38); });
  const half = len * 0.45;
  poseMike(w, f, { at: [0, 0, 0.5], yaw: l < half ? -0.35 : 0.35, look: (l < half ? A : B).clone().add(v3(0, 1.2, 0)), surprise: 0.3,
    arms: { left: { target: reach(v3(-0.25, 0.85, 0.5), A.clone().add(v3(0, 1, 0)), 0.5), weight: tween(l, 6, 14, E.outBack) * (1 - tween(l, half - 4, half)) * 0.85 },
      right: { target: reach(v3(0.25, 0.85, 0.5), B.clone().add(v3(0, 1, 0)), 0.5), weight: tween(l, half, half + 8, E.outBack) * 0.85 } } });
  lightAt(w, v3(0, 1, 0), { dir: v3(0.3, 0.9, 0.7), key: 0.9, fill: 0.8, env: 1.0, rimA: 1.0, rimB: 1.0 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.4 + 0.8 * k, 3.0, 5.8], [-0.2 + 0.4 * k, 0.95, -0.4], 54), bg: LAB, fog: ["#1d6a9e", 6, 28], vig: 0.24, labels: [
    { at: A.clone().add(v3(0, 0.55, 0.5)), text: "MANY TURTLES", color: "#9fb8ff", k: seg(l, 12, 22), dx: -20, dy: 70 },
    { at: B.clone().add(v3(0, 0.55, 0.5)), text: "FITZROY TURTLE", color: "#62f0ff", k: seg(l, half, half + 10), dx: 20, dy: 70 },
    { at: w.drop.root.position.clone().add(v3(0.1, 0.35, 0)), text: "+ WATER OXYGEN", color: "#7ff8ff", k: seg(l, 56, 66), dx: -20, dy: -150 },
  ] };
};

// 10 · NATURE IS WILD! The Fitzroy turtle swims through a clear, sunlit river among rainbowfish and red, purple and lime
// water plants; Mike waves from his submarine, sparkles round him. The camera pulls back and rises.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "river", "turtle", "fish", "bubbles", "sparkles"]);
  riverOn(w, f);
  w.river.bushes.position.set(0, 0, 3);
  const k = tween(l, 0, len, E.inOutSine), TP = v3(-0.9 + 1.5 * k, 1.95 + 0.35 * k, 0.2 - 0.7 * k);
  turtleAt(w.turtle, f, TP, Math.PI / 2 - 0.5, { stroke: 1, rate: 0.13, headYaw: 0.35, roll: 0.05, pitch: -0.1 });
  const wave = tween(l, 14, 26, E.outBack);
  subMike(w, f, [0.7, 1.0, 1.6], 0.55, { yaw: -0.15, joy: l > 16, look: v3(0.3, 1.4, 6), arms: { left: { offset: [-0.08 - 0.1 * Math.sin(l / 3), 0.42, 0.08], weight: wave } } });
  if (l > 16) sparkle(w, f, v3(0.7, 1.35, 1.6), 0.9, 16, 17, 0.32);
  w.fish.forEach((fi, i) => { const a = sd(w, i + 950, 0), b = sd(w, i + 950, 1), dir = i % 2 ? 1 : -1, fx = dir * (-7 + 14 * frac(a + f * (0.004 + 0.002 * b))), fy = 0.8 + 3.0 * b;
    fi.root.position.set(fx, fy + 0.06 * Math.sin(f / 9 + i), -1.5 - 3.5 * sd(w, i + 950, 2)); fi.root.rotation.set(0, dir * Math.PI / 2, 0); fi.tail.rotation.y = 0.5 * Math.sin(f * 0.6 + i); });
  bubblesFrom(w, f, w.sub.root.position.clone().add(v3(-0.4, 0.1, -0.4)), 14, 0.3, 2.6, 0.04, 70);
  lightAt(w, v3(0, 1.2, 0), { dir: v3(0.4, 1.0, 0.5), key: 1.1, fill: 0.9, env: 1.0, rimA: 1.2, rimB: 1.2 });
  return { cam: look([0.4, 1.6 + 1.1 * k, 4.6 + 2.6 * k], [0.25, 1.3 + 0.6 * k, -0.6 * k], 50), bg: RIVER, fog: ["#3ab4c4", 8, 36], vig: 0.2, labels: [
    { at: TP.clone().add(v3(0, 0.25, 0)), text: "FITZROY RIVER TURTLE", color: "#7fe36a", k: seg(l, 40, 52) * (1 - seg(l, 150, 160)), dx: 0, dy: -170 },
  ] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(turtleScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const turtle: Film = {
  meta: { title: "Some Turtles Can Breathe Through Their Butts!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "comic reveal lungs dive cloaca pouches blood longer compare finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
void handOf; void NGRASS; void SURF;
