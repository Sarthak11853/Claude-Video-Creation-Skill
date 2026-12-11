// A BILLION-TON TEASPOON! A ~41 s vertical (9:16) 3D cartoon explainer about neutron stars, narrated.
//
// Story in three sentences:
//   Setup:          in his observatory, Mike cannot lift a teaspoon holding one tiny glowing bead: a hologram
//                   mountain shows that it has a mountain's mass. Stuff like it is found inside a neutron star.
//   Transformation: a giant star dies, its core collapses under gravity, its outer layers blast away in a
//                   supernova, and what is left is a city-sized ball with more mass than the Sun, crushed so hard
//                   that most of it becomes neutrons.
//   Payoff:         a teaspoon of it would hold about a billion tons, a mountain's worth (a thought experiment);
//                   Mike waves from his spaceship as the neutron star shines.
// The token: the glowing bead in the teaspoon (Mike's spoon, the shrinking core, the hologram spoon at the end).
//
// Clock: the narration (Kokoro, voice af_heart; films/neutron/narration.json, baked in neutronVoice.ts) is
// measured first; every cut sits on the 100 bpm grid (a beat = 18 frames) just before its line.
// EVERYTHING IS STYLISED AND NOT TO SCALE: the cutaway layers, the collapse hologram, the particles and the
// teaspoon are illustrations, and the billion-ton teaspoon is NASA's rough comparison, not a real sample. Every
// value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./neutronVoice";
import { neutronScore } from "./neutronScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, guideLen, tunnelAt, type World, type Guide } from "./neutronWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100;
const T = VOICE.timing;
const N = 1224;                                                              // 17 bars: the voice (1163) up to the bar
const CUTS = [0, 108, 198, 306, 450, 540, 684, 774, 900, 1008, N];           // each just before its line, on the grid
const TITLES = ["A BILLION-TON SPOON?", "MEET A NEUTRON STAR", "A MASSIVE STAR", "CORE COLLAPSE", "SUPERNOVA", "CITY-SIZED STAR", "MORE MASS THAN THE SUN", "EXTREME DENSITY", "ONE BILLION TONS", "SPACE IS UNBELIEVABLE"];
const TITLE_ACCENT = ["#ffd34a", "#9fd8ff", "#ff7a4a", "#ffb35a", "#ff6ab0", "#62e8ff", "#ffd34a", "#9fb8ff", "#ffd34a", "#b58cff"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const SPACE: Bg = { top: "#03061a", mid: "#08123a", low: "#142a6e", glow: "rgba(90,160,255,0.18)" };
const LAB: Bg = { top: "#121850", mid: "#232c78", low: "#3a2f86", glow: "rgba(120,220,255,0.2)" };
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
const NEB: Bg = { top: "#0a0624", mid: "#21104f", low: "#3a1a6e", glow: "rgba(180,120,255,0.22)" };
const DUSK: Bg = { top: "#120a3a", mid: "#3a2478", low: "#7a4aa8", glow: "rgba(255,170,220,0.22)" };
const DEEP: Bg = { top: "#040a2a", mid: "#0a1a52", low: "#102a7a", glow: "rgba(120,170,255,0.25)" };
/** soft nebula clouds painted over the backdrop (seeded, drifting slowly with the frame) */
const nebula = (ctx: Ctx, env: Env, f: number, seed: number, cols: string[], a = 1) => {
  const r = rand(seed); ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 9; i++) { const x = env.W * (r() * 1.2 - 0.1) + Math.sin(f / 300 + i) * 20, y = env.H * (r() * 0.9) + Math.cos(f / 340 + i) * 16, rad = env.W * (0.25 + r() * 0.45), c = cols[i % cols.length];
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.globalAlpha = a * (0.25 + 0.35 * r()); ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  ctx.restore();
};
const NEB_COLS = ["rgba(255,90,200,0.55)", "rgba(110,120,255,0.55)", "rgba(80,220,255,0.4)", "rgba(190,90,255,0.5)"];
/** a horizontal measuring guide (centre, length) */
const guideAt = (g: Guide, c: THREE.Vector3, len: number) => { g.root.visible = true; g.root.position.copy(c); g.root.rotation.set(0, 0, 0); guideLen(g, len); };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Bg; bg2?: [Bg, number]; neb?: [number, number]; vig?: number; labels?: Label[]; wash?: [string, number]; fog?: [string, number, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "neutronWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "neutronCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.1, 2000));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  // reset everything shared between shots (the world is memoised)
  for (const s of w.sparkles.children) s.visible = false;
  for (const o of [w.spoon.root, w.holoSpoon.root, w.holoMountain.root, w.mountain.root, w.nstar.root, w.giant.root, w.collapse.root, w.nova.root, w.sun.root, w.city.root, w.wall.root, w.ship.root, w.scale.root, w.floor, ...w.platforms]) {
    o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.floor.rotation.x = -Math.PI / 2;
  w.nstar.flares.forEach((m, k) => ((m.material as THREE.MeshBasicMaterial).opacity = [0.75, 0.28, 0.9][k]));
  (w.giant.shell.material as THREE.MeshBasicMaterial).opacity = 1; w.giant.shell.visible = true;
  w.collapse.shells.forEach((s) => s.scale.setScalar(1)); w.collapse.core.scale.setScalar(1);
  w.capsule.scale.setScalar(1); w.scale.beam.rotation.set(0, 0, 0); w.scale.pans.forEach((p) => p.rotation.set(0, 0, 0));
  w.warm.intensity = 0; w.cool.intensity = 0; w.key.color.set("#fff0d6"); w.fill.color.set("#cfe8ff");
  w.wall.wallMat.color.set("#2a2f6e");
  const out = fn(w, f, local, cam, len);
  const fog = w.scene.fog as THREE.Fog;
  if (out.fog) { fog.color.set(out.fog[0]); fog.near = out.fog[1]; fog.far = out.fog[2]; } else { fog.near = 1000; fog.far = 3000; }
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  backdrop(ctx, env, out.bg ?? SPACE);
  if (out.bg2) backdrop(ctx, env, out.bg2[0], out.bg2[1]);
  if (out.neb) nebula(ctx, env, f, out.neb[0], NEB_COLS, out.neb[1]);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.24, "#0a0830");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};
const beadPulse = (g: THREE.Group, f: number, k = 1) => g.scale.setScalar(k * (1 + 0.12 * Math.sin(f / 4)));

// 1 · A BILLION-TON SPOON? In a futuristic observatory, Mike heaves at the handle of a silver teaspoon with one tiny
// glowing bead in it: the spoon barely rocks. A hologram mountain flickers up behind it. Slow push in.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "spoon", "holoMountain", "wall", "floor", "plat0", "stars"]);
  w.floor.position.set(0, 0, 0); w.wall.root.position.set(0, 3.0, -5.5); w.wall.root.scale.setScalar(2.4);
  w.platforms[0].position.set(0, 0.01, 0); w.platforms[0].scale.setScalar(1.6);
  const heave = l > 14 ? Math.max(0, Math.sin((l - 14) / 4.5)) * seg(l, 14, 24) * (1 - seg(l, 88, 96)) : 0, slip = tween(l, 88, 96, E.outBack);
  const sp = w.spoon.root; sp.position.set(0.75, 0.02, 0.35); sp.rotation.set(0, Math.PI / 2 - 0.25, 0); sp.rotateX(0.05 * heave); sp.updateMatrixWorld(true);
  beadPulse(w.spoon.bead, f);
  const grip = sp.localToWorld(v3(0, 0.43, -1.5));
  poseMike(w, f, { at: [-0.95, 0, 0.75], yaw: 1.05, lean: -0.22 * heave - 0.35 * slip, tilt: 0.04 * Math.sin(l * 1.7) * heave, squash: -0.06 * heave, surprise: 0.2 + 0.5 * slip, look: l < 60 ? grip : v3(0.4, 1.6, -2.2),
    lift: 0.02 * heave, arms: { left: { target: grip.clone().add(v3(0, 0.02, 0.06)), weight: tween(l, 4, 14, E.outBack) * (1 - slip) }, right: { target: grip.clone().add(v3(0, 0.02, -0.06)), weight: tween(l, 4, 14, E.outBack) * (1 - slip) } } });
  const m = w.holoMountain.root, up = E.outBack(seg(l, 36, 56)), flick = l < 56 ? 0.75 + 0.25 * Math.sin(l * 2.3) : 1; m.position.set(0.75, 0.02, -2.4); m.scale.set(0.95, 0.95 * up * flick + 0.001, 0.95); m.rotation.y = l / 200;
  if (l > 60) sparkle(w, f, wp(w.spoon.bead), 0.25, 6, 3, 0.3);
  lightAt(w, v3(0, 0.6, 0.4), { dir: v3(0.4, 0.75, 0.6), key: 1.0, fill: 0.75, env: 1.0 });
  w.cool.position.set(0.8, 0.5, 0.5); w.cool.intensity = 2.5;
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.1, 1.7 - 0.15 * k, 7.0 - 1.0 * k], [-0.1, 0.35, -0.3], 46), bg: NEB, neb: [3, 0.8], labels: [
    { at: wp(w.spoon.bead), text: "TINY BEAD", color: "#9fd8ff", k: seg(l, 22, 32) * (1 - seg(l, 70, 78)), dx: 120, dy: -200 },
  ] };
};

// 2 · MEET A NEUTRON STAR. From behind, Mike leans at a big round spaceship window: out there a small blue-white star
// glows against a violet nebula. Gentle orbit.
const STAR2 = v3(0.6, 3.2, -36);
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "wall", "nstar", "stars", "floor"]);
  w.floor.position.set(0, 0, 0); w.wall.root.position.set(0, 1.75, -0.6); w.wall.root.scale.setScalar(1.45); w.wall.wallMat.color.set("#222660");
  w.nstar.root.position.copy(STAR2); w.nstar.root.scale.setScalar(1.3); w.nstar.ball.rotation.y = f / 80;
  poseMike(w, f, { at: [-0.15, 0, 0.35], yaw: Math.PI + 0.25, surprise: 0.4 * tween(l, 20, 34), look: STAR2, lean: 0.08, arms: { left: { target: v3(-0.45, 1.0, -0.4), weight: tween(l, 6, 18, E.outBack) } } });
  lightAt(w, v3(0, 0.8, 0.3), { dir: v3(0.1, 0.5, -0.9), key: 0.8, fill: 0.65, rimA: 1.5, rimB: 1.6, env: 0.9 });
  w.key.color.set("#bfe4ff"); w.warm.position.set(1.2, 1.6, 2.4); w.warm.intensity = 3;
  const k = tween(l, 0, len, E.inOutSine), a = -0.4 + 0.65 * k, R = 6.2;
  return { cam: look([Math.sin(a) * R + 0.1, 1.6, Math.cos(a) * R + 0.4], [0.15, 0.6, -3], 46), bg: NEB, neb: [7, 1], labels: [
    { at: STAR2, text: "NEUTRON STAR", color: "#9fd8ff", k: seg(l, 30, 40), dx: -40, dy: 150 },
  ] };
};

// 3 · A MASSIVE STAR. A huge red supergiant fills the sky in front of Mike's capsule; its surface fades away into a
// stylised cutaway of glowing layers down to a white-hot core. Slow crane towards it.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "giant", "stars"]);
  const G = w.giant, gp = v3(0.3, 3.2, -12); G.root.position.copy(gp); G.root.scale.setScalar(4.6); G.root.rotation.set(0.15, 0.25, 0);
  const open = tween(l, 40, 76, E.inOutSine); (G.shell.material as THREE.MeshBasicMaterial).opacity = 1 - open; G.shell.visible = open < 0.999; G.shell.rotation.y = f / 300;
  capsuleMike(w, f, [-0.5, 1.2, 2.0], 0.6, { yaw: 2.6, surprise: 0.3 + 0.4 * open, look: gp, arms: { right: { target: v3(-0.4, 0.95, 1.7), weight: tween(l, 70, 82, E.outBack) } } });
  lightAt(w, v3(-0.9, 0.4, 2.2), { dir: v3(0.1, 0.5, -0.9), key: 1.2, fill: 0.6, env: 0.8 });
  w.key.color.set("#ff9a5a"); w.warm.position.set(-0.6, 1.2, 1.0); w.warm.intensity = 3;
  const k = tween(l, 0, len, E.inOutCubic);
  return { cam: look([-0.2 + 0.4 * k, 1.0 + 0.6 * k, 5.6 - 1.0 * k], [0.0, 1.5 + 0.6 * k, -6], 48), bg: SPACE, neb: [11, 0.5], labels: [
    { at: gp.clone().add(v3(0, 0, 1.1)), text: "HOT CORE", color: "#fff0a0", k: seg(l, 80, 90), dx: 150, dy: -260 },
  ] };
};

// 4 · CORE COLLAPSE. On a lab platform beside Mike, a hologram of the star's layers shrinks inwards, faster and faster,
// round a core that crushes down to a brilliant point (no black hole). Controlled dolly in.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "collapse", "plat0", "plat1", "floor", "stars", "sparkles"]);
  w.floor.position.set(0, 0, 0); w.platforms[0].position.set(0.55, 0.01, -0.2); w.platforms[0].scale.setScalar(0.85); w.platforms[1].position.set(-1.3, 0.01, 0.7); w.platforms[1].scale.setScalar(0.5);
  const C = w.collapse, c = v3(0.55, 1.75, -0.2); C.root.position.copy(c); C.root.scale.setScalar(1.15); C.root.rotation.set(0.2, l / 90, 0);
  const crush = E.inCubic(seg(l, 18, 112)), bounce = E.outBack(seg(l, 112, 124)) * (1 - seg(l, 124, 144));
  C.shells.forEach((s, i) => { const base = [1, 0.78, 0.56, 0.36][i], start = 18 + i * 8, k = E.inCubic(seg(l, start, 112)); s.scale.setScalar(base * (1 - 0.82 * k) + 0.12 * bounce * base); s.rotation.y = (l / 60) * (i % 2 ? -1 : 1); });
  C.core.scale.setScalar(1.5 - 0.9 * crush + 0.5 * bounce);
  if (l > 108) sparkle(w, f, c, 0.6, 10, 9, 0.4);
  poseMike(w, f, { at: [-1.3, 0.01, 0.7], yaw: 0.55, surprise: 0.3 + 0.5 * crush, look: c, lean: -0.1 * crush, arms: { right: { target: v3(-0.85, 1.25, 0.6), weight: tween(l, 30, 42, E.outBack) * (1 - tween(l, 100, 110)) } } });
  lightAt(w, v3(-0.4, 0.8, 0.3), { dir: v3(0.3, 0.7, 0.7), key: 0.9, fill: 0.75, env: 1.0 });
  w.cool.position.copy(c); w.cool.intensity = 2 + 4 * crush;
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.5 + 0.2 * k, 1.7, 8.0 - 1.6 * k], [-0.4 + 0.2 * k, 0.85, -0.2], 46), bg: DEEP, labels: [
    { at: c.clone().add(v3(0.6, 0.55, 0)), text: "LAYERS", color: "#ffb35a", k: seg(l, 8, 18) * (1 - seg(l, 60, 68)), dx: 120, dy: -170 },
    { at: c, text: "CORE", color: "#9fe8ff", k: seg(l, 66, 76), dx: 150, dy: -200 },
  ] };
};

// 5 · SUPERNOVA. Far away, a brilliant flash: a shell of glowing gas and filaments bursts outwards, leaving a tiny
// bright dot. Mike watches safely from his capsule on an observation deck. Slow pull back.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "nova", "plat0", "stars"]);
  const V = w.nova, c = v3(0.2, 3.0, -10); V.root.position.copy(c);
  const g = E.outCubic(seg(l, 0, len + 30)), R = 0.4 + 5.2 * g, mx = new THREE.Matrix4(), q = new THREE.Quaternion();
  V.dirs.forEach((d, i) => { const r = R * d.s, s = d.size * (1 + 1.6 * g); mx.compose(d.d.clone().multiplyScalar(r), q, new THREE.Vector3(s, s, s)); V.puffs.setMatrixAt(i, mx); });
  V.puffs.instanceMatrix.needsUpdate = true; (V.puffs.material as THREE.MeshBasicMaterial).opacity = 0.9 - 0.35 * g;
  V.fil.forEach((m, k) => { m.scale.setScalar(R * (0.9 + 0.08 * (k % 3))); const n = m.geometry.index!.count; m.geometry.setDrawRange(0, Math.floor((n * Math.min(1, 0.25 + g)) / 6) * 6); });
  V.flash.scale.setScalar(3 * (1 - seg(l, 4, 30)) + 0.2); V.flash.visible = l < 30;
  V.remnant.visible = l > 20; V.remnant.scale.setScalar(1 + 0.2 * Math.sin(f / 3));
  w.platforms[0].position.set(0.7, -0.5, 2.4); w.platforms[0].scale.setScalar(0.7);
  capsuleMike(w, f, [0.7, -0.2, 2.4], 0.55, { yaw: 3.4, surprise: 0.9 - 0.4 * seg(l, 30, 70), look: c, lean: -0.15 * (1 - seg(l, 10, 40)) });
  lightAt(w, v3(-0.9, 0.4, 2.2), { dir: v3(0.1, 0.5, -0.9), key: 1.4 - 0.5 * g, fill: 0.6, env: 0.9 });
  w.key.color.set("#ffd7f0");
  const k = tween(l, 0, len, E.outCubic);
  return { cam: look([-0.3 + 0.3 * k, 0.9 + 0.6 * k, 4.6 + 2.4 * k], [0, 1.6 + 0.4 * k, -6], 50), bg: SPACE, neb: [21, 0.35 + 0.4 * g], wash: ["#ffffff", 0.9 * (1 - seg(l, 0, 9))] };
};

// 6 · CITY-SIZED STAR. Mike stands between two floating holograms: a glowing ball and a miniature city, the same
// width; yellow guides measure both, about 20 km. Sideways track.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "nstar", "city", "plat0", "plat1", "floor", "guide0", "guide1", "stars"]);
  w.floor.position.set(0, 0, 0);
  const A = v3(-1.25, 1.45, -0.3), Bc = v3(1.3, 0.95, -0.3);
  w.platforms[0].position.set(A.x, 0.01, A.z); w.platforms[1].position.set(Bc.x, 0.01, Bc.z); w.platforms.forEach((p) => p.scale.setScalar(0.75));
  const popA = E.outBack(seg(l, 4, 18)), popB = E.outBack(seg(l, 14, 28));
  w.nstar.root.position.copy(A); w.nstar.root.scale.setScalar(0.95 * popA + 0.001); w.nstar.ball.rotation.y = f / 60;
  w.nstar.flares.forEach((m, k) => ((m.material as THREE.MeshBasicMaterial).opacity = [0.5, 0.12, 0.3][k]));
  w.city.root.position.copy(Bc); w.city.root.scale.setScalar(0.95 * popB + 0.001); w.city.root.rotation.set(0.32, l / 120, 0);
  const g = tween(l, 40, 56, E.outCubic);
  guideAt(w.guides[0], v3(A.x, A.y - 1.15, A.z + 0.4), 1.9 * g + 0.001); guideAt(w.guides[1], v3(Bc.x, A.y - 1.15, Bc.z + 0.4), 1.9 * g + 0.001);
  poseMike(w, f, { at: [0.05, 0, 0.75], yaw: l < 70 ? -0.35 : 0.35, surprise: 0.3, joy: l > 110, look: l < 70 ? A : Bc, arms: { left: { target: v3(-0.5, 1.2, 0.5), weight: tween(l, 8, 20, E.outBack) * (1 - tween(l, 66, 76)) }, right: { target: v3(0.6, 1.2, 0.5), weight: tween(l, 72, 84, E.outBack) } } });
  lightAt(w, v3(0, 0.8, 0.3), { dir: v3(0.3, 0.7, 0.7), key: 0.9, fill: 0.8, env: 1.0 });
  w.cool.position.copy(A).add(v3(0, 0, 1)); w.cool.intensity = 3;
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.7 + 1.4 * k, 1.6, 7.2], [-0.3 + 0.6 * k, 0.72, -0.3], 48), bg: DEEP, labels: [
    { at: v3(A.x, A.y + 0.9, A.z), text: "≈ 20 KM", color: "#ffd34a", k: seg(l, 56, 66), dx: 0, dy: -120 },
    { at: v3(Bc.x, Bc.y + 0.5, Bc.z), text: "A CITY", color: "#62e8ff", k: seg(l, 64, 74), dx: 0, dy: -170 },
  ] };
};

// 7 · MORE MASS THAN THE SUN. A glowing balance in Mike's lab: a big golden Sun model above one pan, a tiny blue
// neutron star above the other, and the tiny side sinks (symbolic). Gentle pan.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "scale", "sun", "nstar", "plat0", "floor", "stars", "sparkles"]);
  w.floor.position.set(0, 0, 0); w.platforms[0].position.set(0, 0.01, 0); w.platforms[0].scale.setScalar(1.05);
  const tip = E.outBack(seg(l, 20, 50)), th = 0.05 * Math.sin(l / 5) * (1 - seg(l, 14, 22)) + 0.22 * tip;   // + lowers the left pan
  w.scale.root.position.set(0, 0, 0); w.scale.beam.rotation.z = th; w.scale.pans.forEach((p) => (p.rotation.z = -th)); w.scale.root.updateMatrixWorld(true);
  const pL = wp(w.scale.pans[0]).add(v3(0, -0.62 + 0.3, 0)), pR = wp(w.scale.pans[1]).add(v3(0, -0.62 + 0.75, 0));
  w.nstar.root.position.copy(pL).add(v3(0, 0.05 * Math.sin(f / 9), 0)); w.nstar.root.scale.setScalar(0.13); w.nstar.ball.rotation.y = f / 40;
  w.nstar.flares.forEach((m, k) => ((m.material as THREE.MeshBasicMaterial).opacity = [0.9, 0.3, 0.9][k]));
  w.sun.root.position.copy(pR).add(v3(0, 0.05 * Math.sin(f / 11), 0)); w.sun.root.scale.setScalar(0.55); w.sun.root.rotation.y = f / 120;
  if (l > 50) sparkle(w, f, pL, 0.35, 8, 4, 0.35);
  poseMike(w, f, { at: [-1.6, 0, 1.1], yaw: 0.6, surprise: 0.4 * tip, joy: l > 64, look: l < 20 ? pR : pL, arms: { right: { target: v3(-1.1, 1.3, 0.9), weight: tween(l, 50, 62, E.outBack) } } });
  lightAt(w, v3(0, 1.0, 0), { dir: v3(0.3, 0.7, 0.7), key: 0.95, fill: 0.85, env: 1.0 });
  w.warm.position.copy(pR).add(v3(0, 0, 0.8)); w.warm.intensity = 3; w.cool.position.copy(pL).add(v3(0, 0, 0.6)); w.cool.intensity = 2;
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1 - 0.8 * k, 1.8, 7.0], [-0.35 - 0.2 * k, 0.95, 0], 48), bg: DEEP, labels: [
    { at: pR.clone().add(v3(0, 0.55, 0)), text: "THE SUN", color: "#ffd34a", k: seg(l, 4, 14), dx: 30, dy: -170 },
    { at: pL.clone().add(v3(0, 0.1, 0)), text: "NEUTRON STAR", color: "#9fd8ff", k: seg(l, 10, 20), dx: -40, dy: -300 },
  ] };
};

// 8 · EXTREME DENSITY. A macro fly-through: Mike's capsule glides down a tunnel through tightly packed glowing
// particles, nearly all of them neutrons (blue), a few protons (pink). Conceptual, not literal. Tracking.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "lattice"]);
  const u = tween(l, 0, len, E.inOutSine), zc = 0.6 - 9 * u, p = tunnelAt(zc);
  capsuleMike(w, f, [p.x, p.y - 0.18, p.z], 0.36, { yaw: Math.PI - 0.3, surprise: 0.5, joy: l > 90, look: tunnelAt(zc - 3) });
  const cp = tunnelAt(zc + 1.9).add(v3(0.22, 0.2, 0));
  lightAt(w, p, { dir: v3(0.3, 0.6, 0.8), key: 1.0, fill: 0.7, env: 1.2, rimA: 1.2, rimB: 1.4 });
  w.warm.position.copy(p).add(v3(0, 0.5, 0.4)); w.warm.intensity = 2.5; w.cool.position.copy(tunnelAt(zc - 3)); w.cool.intensity = 6;
  return { cam: look([cp.x, cp.y, cp.z], [p.x - 0.05, p.y + 0.02, p.z - 1.2], 56), bg: DEEP, fog: ["#0a1a52", 2.5, 13], vig: 0.34, labels: [
    { at: v3(p.x + 0.9, p.y + 0.55, zc - 1.0), text: "NEUTRONS", color: "#7fa8ff", k: seg(l, 24, 34) * (1 - seg(l, 100, 108)), dx: -170, dy: -200 },
  ] };
};

// 9 · ONE BILLION TONS. A hologram teaspoon of neutron-star stuff glows beside a huge mountain, its imaginary equal in
// mass; Mike throws up his arms. Dramatic reveal: the camera pulls back and up from the spoon to the peak.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "holoSpoon", "mountain", "floor", "stars", "sparkles"]);
  w.floor.position.set(0, 0, 0);
  const M = w.mountain.root; M.position.set(1.6, 0, -9); M.scale.setScalar(3.1);
  const sp = w.holoSpoon.root, sc = v3(0.1, 1.45 + 0.05 * Math.sin(f / 14), 0.4); sp.position.copy(sc); sp.rotation.set(0.25, 2.3 + 0.1 * Math.sin(l / 30), 0); sp.scale.setScalar(1.1); beadPulse(w.holoSpoon.bead, f, 1.4);
  const wow = tween(l, 50, 62, E.outBack);
  poseMike(w, f, { at: [-1.3, 0, -2.2], yaw: 0.45, joy: l > 62, surprise: 0.4 + 0.4 * wow, look: l < 50 ? wp(w.holoSpoon.bead) : v3(1.6, 5, -9), lift: 0.04 * Math.max(0, Math.sin(l / 3)) * seg(l, 60, 70),
    arms: { left: { offset: [-0.15, 0.5, 0.05], weight: wow }, right: { offset: [0.15, 0.5, 0.05], weight: wow } } });
  if (l > 64) sparkle(w, f, wp(w.holoSpoon.bead), 0.45, 10, 6, 0.4);
  lightAt(w, v3(0.5, 0.8, 0.5), { dir: v3(-0.5, 0.5, 0.7), key: 0.9, fill: 0.8, env: 1.0, rimA: 1.5 });
  w.key.color.set("#ffd2e8"); w.cool.position.copy(sc).add(v3(0, 0.3, 0.5)); w.cool.intensity = 3;
  const k = tween(l, 4, 70, E.inOutCubic);
  return { cam: look([-0.1 + 0.6 * k, 1.4 + 1.4 * k, 3.0 + 4.6 * k], [-0.3 + 0.8 * k, 1.0 + 0.6 * k, 0.2 - 3 * k], 48), bg: DUSK, neb: [31, 0.5], fog: ["#3a2478", 14, 60], labels: [
    { at: wp(w.holoSpoon.bead), text: "1 TEASPOON", color: "#62e8ff", k: seg(l, 8, 18), dx: -60, dy: -190 },
    { at: v3(3.4, 3.2, -9), text: "≈ 1 BILLION TONS", color: "#ffd34a", k: seg(l, 66, 76), dx: -80, dy: -90 },
  ] };
};

// 10 · SPACE IS UNBELIEVABLE. Outside his little white spaceship, Mike waves from the glass cockpit; the distant
// neutron star shines among the stars and sparkles drift round his antenna bulb. Slow pull away.
const STAR10 = v3(5, 5.2, -34);
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "ship", "nstar", "stars", "sparkles"]);
  const S = w.ship.root; S.position.set(0, 0.05 * Math.sin(f / 30), 0); S.rotation.set(0.05 * Math.sin(f / 40), 0.35, 0.03 * Math.sin(f / 33)); S.updateMatrixWorld(true);
  const seat = wp(w.ship.seat), wave = tween(l, 10, 22, E.outBack);
  capsuleMike(w, f, [seat.x, seat.y + 0.1, seat.z], 1.0, { yaw: 0.25, joy: true, look: v3(1.4, 1.6, 8), arms: { left: { offset: [-0.08 - 0.1 * Math.sin(l / 3), 0.42, 0.08], weight: wave } } });
  w.nstar.root.position.copy(STAR10); w.nstar.root.scale.setScalar(1.6); w.nstar.ball.rotation.y = f / 80;
  (w.ship.engine.material as THREE.MeshBasicMaterial).color.set("#7fe0ff").multiplyScalar(1.8 + 0.4 * Math.sin(f / 3));
  if (l > 24) sparkle(w, f, wp(w.mike.bulb), 0.4, 12, 17, 0.35);
  lightAt(w, v3(0, 0.5, 0), { dir: v3(0.6, 0.5, 0.6), key: 1.0, fill: 0.6, env: 0.9, rimB: 1.8 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([1.6 + 1.2 * k, 1.9 + 0.6 * k, 3.8 + 4.4 * k], [0.75 + 0.5 * k, 1.1 + 0.1 * k, 0], 48), bg: NEB, neb: [41, 1], labels: [
    { at: STAR10, text: "NEUTRON STAR", color: "#9fd8ff", k: seg(l, 40, 50) * (1 - seg(l, 150, 160)), dx: -170, dy: 150 },
  ] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(neutronScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const neutron: Film = {
  meta: { title: "A Billion-Ton Teaspoon", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "mystery nebula giant collapse supernova city mass density billion finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
