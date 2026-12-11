// THE PLANET WHERE IT MAY RAIN GLASS SIDEWAYS! A vertical (9:16) 3D cartoon explainer about HD 189733 b, narrated,
// under 45 s.
//
// Story in three sentences:
//   Setup:          from his spacecraft window Mike spots a cobalt-blue planet and meets HD 189733 b, a gas giant whose
//                   blue is not oceans.
//   Transformation: it is hotter than 1,000 °C; tiny silicate particles may help colour it blue and may form glass-like
//                   droplets, and winds of over 8,000 km/h could blow that glassy rain sideways.
//   Payoff:         Hubble measured its colour and other telescopes its winds; the glass rain is a possibility, not an
//                   observation, and Mike waves goodbye to the beautiful, extreme world.
// The token: the glowing glassy droplets (the hologram, the dome, the storm).
//
// Clock: the narration (Kokoro, voice af_heart; films/glassrain/narration.json, baked in glassrainVoice.ts) is measured
// first; every cut sits on the 112.5 bpm grid (a beat = 16 frames) just before its line.
// EVERYTHING IS A STYLISED ILLUSTRATION: the glass rain is a proposed possibility, not something observed; sizes,
// distances, the particles and the storm are not to scale. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./glassrainVoice";
import { glassrainScore } from "./glassrainScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, NG, ND, NS, NR, type World, type Giant } from "./glassrainWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 112.5;
const T = VOICE.timing;
const N = 1280;                                                              // 20 bars of 64 frames
const CUTS = [0, 96, 272, 352, 464, 576, 688, 800, 880, 1024, N];            // each just before its line, on the grid
const TITLES = ["GLASS RAIN?!", "HD 189733 b", "NOT ANOTHER EARTH", "OVER 1,000°C", "SILICATE CLOUDS", "GLASS-LIKE DROPLETS", "8,690 KM/H", "SIDEWAYS STORMS", "HOW DO WE KNOW?", "BEAUTIFUL BUT EXTREME"];
const TITLE_ACCENT = ["#7fe8ff", "#5fb0ff", "#7fe36a", "#ff8a4a", "#9fd8ff", "#bff6ff", "#ffd34a", "#7fe8ff", "#b48cff", "#5fb0ff"];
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
const giantAt = (g: Giant, at: V3 | THREE.Vector3, s: number, f: number, rate = 0.004) => { const q = Array.isArray(at) ? at : [at.x, at.y, at.z] as V3; g.root.position.set(...q); g.root.scale.setScalar(s); g.spin.rotation.y = f * rate; g.wisps.rotation.y = f * rate * 0.6; g.root.updateMatrixWorld(true); };
const LABWARM: Bg = { top: "#1d1450", mid: "#3a2470", low: "#6a3070", glow: "rgba(255,150,90,0.2)" };
const STORMBG: Bg = { top: "#0c2f7e", mid: "#2a66c8", low: "#78b4ee", glow: "rgba(220,245,255,0.3)" };
const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), P0 = new THREE.Vector3(), S0 = new THREE.Vector3(), C0 = new THREE.Color();
const seedOf = (w: World, i: number, k: number) => w.swarm.seeds[(i * 4 + k) % w.swarm.seeds.length];
const hide = (m: THREE.InstancedMesh, from: number) => { M4.makeScale(0, 0, 0); for (let i = from; i < m.count; i++) m.setMatrixAt(i, M4); };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Bg; layers?: [Bg, number][]; vig?: number; labels?: Label[]; wash?: [string, number]; fog?: [string, number, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "glassrainWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "glassrainCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.1, 2000));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  // reset everything shared between shots (the world is memoised)
  for (const s of w.sparkles.children) s.visible = false;
  const objs: THREE.Object3D[] = [w.capsule, w.shield, ...w.giants.map((g) => g.root), w.star.root, w.globe.root, w.ship.root, w.thermo.root, w.slab.root, w.microscope.root, w.dome.root, w.flow.root, w.storm.root, w.tele.root, w.transit.root, ...w.platforms, w.floor];
  for (const o of objs) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.giants.forEach((g) => { g.spin.rotation.set(0, 0, 0); g.wisps.rotation.set(0, 0, 0); });
  w.floor.rotation.x = -Math.PI / 2; (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#1d2260");
  w.thermo.fill.scale.y = 0.001; w.thermo.fillMat.color.set("#ff6a2a").multiplyScalar(1.5);
  w.flow.lines.forEach((m) => ((m.material as THREE.MeshBasicMaterial).opacity = 1));
  (w.shield.material as THREE.MeshBasicMaterial).opacity = 0.12;
  w.transit.dot.position.set(0, -300, 0); w.transit.bands.forEach((b) => { b.scale.set(1, 0.001, 1); b.position.y = 0; });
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

// 1 · GLASS RAIN?! Inside his spacecraft Mike gazes through a round window at a cobalt-blue planet; on a holographic
// display beside the window, glowing droplets streak sideways in an imagined storm. He turns, astonished, and the
// camera pushes toward his eyes.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "ship", "giant0", "stars"]);
  w.ship.root.position.set(0, 0, 0);
  giantAt(w.giants[0], [0.4, 1.75, -15], 3.4, f);
  const H = w.ship.holoDrops;
  for (let i = 0; i < 30; i++) { const a = seedOf(w, i, 0), b = seedOf(w, i, 1), c = seedOf(w, i, 2), x = -0.72 + 1.44 * frac(a + f * (0.02 + 0.015 * c)), y = -0.42 + 0.84 * b - 0.12 * frac(a + f * 0.02);
    const fade = Math.min(1, (x + 0.72) * 6, (0.72 - x) * 6), sz = 0.018 + 0.012 * c; S0.set(sz * (2.6 + 2 * c), sz, sz).multiplyScalar(fade); P0.set(x, y, 0.03); M4.compose(P0, Q0, S0); H.setMatrixAt(i, M4); }
  H.instanceMatrix.needsUpdate = true;
  const turn = tween(l, 44, 60, E.inOutCubic), MK: V3 = [0.75, 0, 1.0];
  poseMike(w, f, { at: MK, yaw: Math.PI - 0.15 + (-0.35 - Math.PI + 0.15 + TAU) * 0 + turn * (TAU - Math.PI - 0.2), look: turn < 0.5 ? v3(0.4, 1.75, -15) : v3(-0.6, 1.1, 5), surprise: 0.2 + 0.8 * seg(l, 50, 62), lift: 0.03 * seg(l, 50, 58),
    arms: { left: { target: v3(0.35, 0.95, 0.55), weight: (1 - turn) * 0.7 }, right: { offset: [0.12, 0.42, 0.08], weight: tween(l, 58, 68, E.outBack) * 0.6 } } });
  lightAt(w, v3(0.5, 1.0, 0.8), { dir: v3(-0.25, 0.7, 0.9), key: 0.9, fill: 0.6, env: 0.9, rimA: 1.2, rimB: 1.3 });
  w.cool.position.set(0.2, 1.5, -0.6); w.cool.intensity = 7; w.cool.distance = 6; w.cool.color.set("#4fa8ff");
  w.warm.position.set(-1.8, 1.6, 1.2); w.warm.intensity = 2.5; w.warm.distance = 4; w.warm.color.set("#7fe8ff");
  const k = tween(l, 0, len, E.inOutSine), p0 = v3(-1.6, 1.55, 6.6), p1 = v3(0.3, 0.95, 3.3), t0 = v3(-0.55, 1.25, -1), t1 = v3(0.7, 0.55, 1.0);
  const pos = p0.lerp(p1, k), tgt = t0.lerp(t1, tween(l, 0, len, E.inOutCubic));
  return { cam: look([pos.x, pos.y, pos.z], [tgt.x, tgt.y, tgt.z], 48), bg: DEEPSPACE, vig: 0.3, labels: [
    { at: w.ship.holo.localToWorld(v3(0, 0.5, 0)), text: "IMAGINED STORM", color: "#7fe8ff", k: seg(l, 10, 20) * (1 - seg(l, 46, 52)), dx: 130, dy: -130 },
  ] };
};

// 2 · HD 189733 b. A sweeping orbital reveal of the azure gas giant with its wispy white bands and its golden-orange
// star nearby; Mike floats in his clear pod. The camera arcs round the planet.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "giant0", "star", "stars"]);
  const P = v3(0, 1.3, -1.2); giantAt(w.giants[0], P, 1.9, f);
  w.star.root.position.set(-4.6, 4.5, -12); w.star.root.scale.setScalar(1.2);
  podMike(w, f, [1.0, 0.05, 2.0], 0.45, { yaw: -0.7, surprise: 0.4 + 0.3 * seg(l, 20, 40), look: P, joy: l > len - 40 });
  lightAt(w, P, { dir: v3(-0.55, 0.3, 0.35), key: 1.25, fill: 0.35, env: 0.6, rimA: 0.6, rimB: 1.5 });
  w.key.color.set("#ffe0b0");
  const a = -0.3 + 0.55 * tween(l, 0, len, E.inOutSine);
  return { cam: look([Math.sin(a) * 7.4, 1.5, Math.cos(a) * 7.4 - 1.2], [0.15, 1.0, -1.0], 46), bg: DEEPSPACE, vig: 0.3, labels: [
    { at: P.clone().add(v3(0.9, 1.4, 0.6)), text: "GAS GIANT", color: "#5fb0ff", k: seg(l, 16, 26), dx: 60, dy: -130 },
    { at: w.star.root.position.clone(), text: "ITS STAR", color: "#ffc46a", k: seg(l, 40, 50), dx: 170, dy: 40 },
    { at: P.clone().add(v3(-1.2, -1.0, 0.9)), text: "≈ 64 LIGHT-YEARS AWAY", color: "#d9dcff", k: seg(l, 90, 100), dx: 200, dy: 150 },
  ] };
};

// 3 · NOT ANOTHER EARTH. On two glowing platforms, Earth with its oceans and continents and the blue giant with its
// swirling bands; Mike stands between them and gestures from one to the other. The camera tracks sideways.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "plat0", "plat1", "globe", "giant1", "floor", "stars"]);
  w.floor.position.set(0, -0.01, 0); (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#1a1d58");
  const L = v3(-1.55, 0, -0.4), R = v3(1.55, 0, -0.4); w.platforms[0].position.copy(L); w.platforms[1].position.copy(R);
  const cL = L.clone().add(v3(0, 1.45, 0)), cR = R.clone().add(v3(0, 1.45, 0));
  const G = w.globe.root; G.position.copy(cL); G.scale.setScalar(0.62); G.rotation.set(0, 1.2 + f * 0.01, 0.41, "ZYX"); G.updateMatrixWorld(true);
  giantAt(w.giants[1], cR, 0.66, f, 0.02);
  const half = len * 0.45;
  poseMike(w, f, { at: [0, 0, 0.8], yaw: l < half ? -0.4 : 0.4, look: l < half ? cL : cR, surprise: 0.35,
    arms: { left: { target: reach(v3(-0.25, 0.85, 0.8), cL, 0.5), weight: tween(l, 4, 12, E.outBack) * (1 - tween(l, half - 4, half)) * 0.85 },
      right: { target: reach(v3(0.25, 0.85, 0.8), cR, 0.5), weight: tween(l, half, half + 8, E.outBack) * 0.85 } } });
  lightAt(w, v3(0, 1, 0), { dir: v3(0.3, 0.8, 0.75), key: 0.95, fill: 0.75, env: 1.0, rimA: 1.2, rimB: 1.2 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.7 + 1.4 * k, 1.9, 7.4], [-0.2 + 0.4 * k, 0.75, 0], 50), bg: SPACE, vig: 0.26, labels: [
    { at: cL.clone().add(v3(0, 0.62, 0)), text: "EARTH: OCEANS", color: "#7fe36a", k: seg(l, 4, 12), dx: 10, dy: -120 },
    { at: cR.clone().add(v3(0, 0.66, 0)), text: "GAS + CLOUDS", color: "#5fb0ff", k: seg(l, half, half + 8), dx: -10, dy: -120 },
  ] };
};

// 4 · OVER 1,000°C. Mike watches an unmarked thermometer hologram rise beside a glowing cross-section of the
// atmosphere: hot orange layers below, with heat shimmer, blue cloud decks above. The camera tilts upward.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "thermo", "slab", "floor"]);
  w.floor.position.set(0, 0, 0); (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#2a1d5e");
  w.slab.root.position.set(0.75, 0, -0.7); w.slab.root.rotation.y = -0.25; w.slab.shimmer.offset.y = -f * 0.012; w.slab.bands.offset.x = f * 0.004;
  const Th = w.thermo; Th.root.position.set(-0.85, 0.25, 0.15); const rise = E.inOutCubic(seg(l, 6, 70));
  Th.fill.scale.y = Math.max(0.001, 0.15 + 2.15 * rise); Th.fillMat.color.set("#ff9a3a").lerp(new THREE.Color("#ff3a2a"), rise).multiplyScalar(1.6);
  poseMike(w, f, { at: [-1.6, 0, 0.3], yaw: 0.55, look: Th.root.localToWorld(v3(0, 0.4 + 2.2 * rise, 0)), surprise: 0.3 + 0.6 * seg(l, 60, 72), lean: -0.05 * seg(l, 60, 72) });
  lightAt(w, v3(0, 1.2, 0), { dir: v3(0.3, 0.8, 0.8), key: 0.85, fill: 0.6, env: 0.9, rimA: 1.0, rimB: 1.0 });
  w.warm.position.set(0.5, 0.7, 0.6); w.warm.intensity = 6; w.warm.distance = 5; w.warm.color.set("#ff8a4a");
  w.cool.position.copy(Th.root.position).add(v3(0, 0.3, 0.5)); w.cool.intensity = 2 + 3 * rise; w.cool.color.set("#ff6a3a"); w.cool.distance = 3;
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.45, 1.0 + 0.35 * k, 6.4], [-0.25, 0.6 + 0.55 * k, 0], 48), bg: LABWARM, vig: 0.26, labels: [
    { at: w.slab.root.localToWorld(v3(0.6, 2.6, 0.22)), text: "BLUE CLOUD DECKS", color: "#7fc8ff", k: seg(l, 12, 22), dx: -40, dy: -120 },
    { at: w.slab.root.localToWorld(v3(0.6, 0.45, 0.22)), text: "SCORCHING LAYERS", color: "#ff8a4a", k: seg(l, 28, 38), dx: -110, dy: 120 },
    { at: Th.root.localToWorld(v3(0, 0.35 + 2.15 * rise, 0)), text: "1,000°C +", color: "#ff6a4a", k: seg(l, 66, 76), dx: -40, dy: -150 },
  ] };
};

// 5 · SILICATE CLOUDS. Mike peers through a futuristic microscope; above it a holographic bubble of blue haze holds
// tiny translucent silicate grains. A golden beam passes through and blue light scatters every way. The camera dives in.
const HAZE = v3(0.55, 1.75, -0.6);
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "microscope", "shield", "grains", "rays", "floor", "plat0"]);
  w.floor.position.set(0, 0, 0); (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#1d2a6e");
  w.microscope.root.position.set(-0.75, 0, 1.1); w.microscope.root.rotation.y = 0.5;
  w.platforms[0].position.set(HAZE.x, 0.02, HAZE.z); w.platforms[0].scale.setScalar(0.8);
  w.shield.position.copy(HAZE); w.shield.scale.setScalar(1.25); (w.shield.material as THREE.MeshBasicMaterial).opacity = 0.14;
  const G = w.swarm.grains;
  for (let i = 0; i < NG; i++) { const a = seedOf(w, i, 0) * TAU, b = Math.acos(2 * seedOf(w, i, 1) - 1), r = 1.15 * Math.cbrt(seedOf(w, i, 2)), s = 0.022 + 0.03 * seedOf(w, i, 3);
    P0.setFromSphericalCoords(r, b, a + f * 0.004 * (0.5 + seedOf(w, i, 3))).add(HAZE).add(v3(0, 0.03 * Math.sin(f / 20 + i), 0)); Q0.setFromEuler(new THREE.Euler(f * 0.02 + i, i * 1.3, 0)); S0.setScalar(s); M4.compose(P0, Q0, S0); G.setMatrixAt(i, M4); }
  G.instanceMatrix.needsUpdate = true; Q0.identity();
  // rays: 0 is the golden beam crossing the haze; the rest scatter blue from grains it passes
  const Ry = w.swarm.rays, beamOn = tween(l, 10, 24), up = v3(0, 1, 0), q = new THREE.Quaternion();
  { const a = HAZE.clone().add(v3(-1.9, 0.25, 0.2)), b = HAZE.clone().add(v3(1.9, -0.15, -0.2)), d = b.clone().sub(a), mid = a.clone().add(b).multiplyScalar(0.5); q.setFromUnitVectors(up, d.clone().normalize()); S0.set(0.035 * beamOn + 0.001, d.length(), 0.035 * beamOn + 0.001); M4.compose(mid, q, S0); Ry.setMatrixAt(0, M4); Ry.setColorAt(0, C0.set("#ffcf6a")); }
  for (let i = 1; i < NR; i++) { const t = (i - 1) / (NR - 1), o = HAZE.clone().add(v3(-1.0 + 2.0 * t, 0.15 - 0.3 * t, 0.1 - 0.2 * t)), ang = seedOf(w, i + 50, 0) * TAU, el = (seedOf(w, i + 50, 1) - 0.5) * 2.4, dir = v3(Math.cos(ang) * Math.cos(el), Math.sin(el), Math.sin(ang) * Math.cos(el));
    const fl = 0.5 + 0.5 * Math.sin(f / 4 + i * 1.7), len2 = (0.25 + 0.45 * seedOf(w, i + 50, 2)) * seg(l, 22 + i, 32 + i) * (0.6 + 0.4 * fl), mid = o.clone().add(dir.clone().multiplyScalar(len2 / 2));
    q.setFromUnitVectors(up, dir); S0.set(0.008, len2 + 0.001, 0.008); M4.compose(mid, q, S0); Ry.setMatrixAt(i, M4); Ry.setColorAt(i, C0.set("#5fb8ff")); }
  Ry.instanceMatrix.needsUpdate = true; if (Ry.instanceColor) Ry.instanceColor.needsUpdate = true;
  poseMike(w, f, { at: [-1.2, 0, 1.55], yaw: 0.6, look: w.microscope.root.localToWorld(v3(0, 1.17, 0.04)), lean: 0.12, lift: 0.08, surprise: 0.3 + 0.4 * seg(l, 24, 36),
    arms: { right: { target: w.microscope.root.localToWorld(v3(0.12, 0.9, -0.05)), weight: 0.75 } } });
  lightAt(w, v3(0, 1.2, 0), { dir: v3(0.3, 0.8, 0.8), key: 0.9, fill: 0.7, env: 1.0, rimA: 1.2, rimB: 1.2 });
  w.cool.position.copy(HAZE); w.cool.intensity = 5; w.cool.distance = 4; w.cool.color.set("#4fa8ff");
  const dive = tween(l, 30, len, E.inOutCubic), p0 = v3(-0.5, 1.55, 6.0), p1 = HAZE.clone().add(v3(0.15, 0.05, 1.9)), pos = p0.lerp(p1, dive), tgt = v3(-0.15, 1.15, 0).lerp(HAZE, tween(l, 10, len, E.inOutSine));
  return { cam: look([pos.x, pos.y, pos.z], [tgt.x, tgt.y, tgt.z], 48), bg: SPACE, vig: 0.28, labels: [
    { at: HAZE.clone().add(v3(0.6, 0.75, 0.3)), text: "SILICATE PARTICLES", color: "#bfe8ff", k: seg(l, 10, 20), dx: -60, dy: -150 },
    { at: HAZE.clone().add(v3(0.6, -0.35, 0.3)), text: "BLUE LIGHT SCATTERS", color: "#5fb8ff", k: seg(l, 40, 50), dx: -40, dy: 170 },
  ] };
};

// 6 · GLASS-LIKE DROPLETS. Inside a protected hologram dome a hot atmospheric layer glows; the mineral grains drift
// together into rounded, glowing, glass-like droplets (never sharp shards). Mike watches. The camera gently orbits.
const DOME = v3(0.35, 0.02, -0.5), DS = 1.3;
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "dome", "plat0", "grains", "drops", "floor"]);
  w.floor.position.set(0, 0, 0); (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#2a1d5e");
  w.platforms[0].position.copy(DOME).add(v3(0, 0.05, 0)); w.platforms[0].scale.setScalar(DS / 1.4 * 1.05);
  w.dome.root.position.copy(DOME).add(v3(0, 0.06, 0)); w.dome.root.scale.setScalar(DS);
  const k = E.inOutCubic(seg(l, 6, 80)), NDV = 16, centres: THREE.Vector3[] = [];
  for (let j = 0; j < NDV; j++) { const a = j * 2.39996, r = 0.2 + 0.72 * Math.sqrt((j + 0.5) / NDV), y = 0.45 + 0.75 * seedOf(w, j + 100, 0);
    centres.push(v3(Math.cos(a) * r * DS * 0.62, y * DS, Math.sin(a) * r * DS * 0.62).add(DOME).add(v3(0, 0.05 * Math.sin(f / 15 + j), 0))); }
  const G = w.swarm.grains;
  for (let i = 0; i < NG; i++) { const j = i % NDV, a = seedOf(w, i, 0) * TAU, b = Math.acos(2 * seedOf(w, i, 1) - 1), r = DS * 0.78 * Math.cbrt(seedOf(w, i, 2));
    const start = v3(0, 0, 0).setFromSphericalCoords(r, b, a + f * 0.003); start.y = Math.abs(start.y) * 0.9 + 0.3; start.add(DOME);
    const mine = Math.min(1, Math.max(0, k * 1.25 - seedOf(w, i, 3) * 0.25)); P0.copy(start).lerp(centres[j], mine); S0.setScalar((0.02 + 0.02 * seedOf(w, i, 3)) * (1 - mine)); Q0.setFromEuler(new THREE.Euler(f * 0.02 + i, i, 0)); M4.compose(P0, Q0, S0); G.setMatrixAt(i, M4); }
  G.instanceMatrix.needsUpdate = true; Q0.identity();
  const D = w.swarm.drops;
  for (let j = 0; j < ND; j++) { if (j >= NDV) { M4.makeScale(0, 0, 0); D.setMatrixAt(j, M4); continue; } const s = (0.07 + 0.05 * seedOf(w, j + 100, 1)) * DS * E.outBack(seg(k, 0.35 + 0.02 * j, 0.75 + 0.015 * j)); S0.set(s, s * (1 + 0.06 * Math.sin(f / 6 + j)), s); M4.compose(centres[j], Q0, S0); D.setMatrixAt(j, M4); }
  D.instanceMatrix.needsUpdate = true;
  poseMike(w, f, { at: [-1.45, 0, 0.8], yaw: 0.75, look: DOME.clone().add(v3(0, 0.9, 0)), surprise: 0.3 + 0.5 * seg(l, 60, 76), joy: l > len - 24 });
  lightAt(w, DOME.clone().add(v3(0, 0.8, 0)), { dir: v3(0.3, 0.8, 0.8), key: 0.85, fill: 0.6, env: 1.0, rimA: 1.3, rimB: 1.3 });
  w.warm.position.copy(DOME).add(v3(0, 0.25, 0)); w.warm.intensity = 7; w.warm.distance = 3.5; w.warm.color.set("#ff8a3a");
  w.cool.position.copy(DOME).add(v3(0.4, 1.4, 1.2)); w.cool.intensity = 5; w.cool.distance = 4; w.cool.color.set("#7fe8ff");
  const a = 0.25 - 0.45 * tween(l, 0, len, E.inOutSine);
  return { cam: look([DOME.x + Math.sin(a) * 6.2 - 0.5, 2.1, DOME.z + Math.cos(a) * 6.2], [DOME.x - 0.5, 0.62, DOME.z], 48), bg: LABWARM, vig: 0.28, labels: [
    { at: DOME.clone().add(v3(0.6, 1.2, 0.4)), text: "MINERAL PARTICLES", color: "#bfe8ff", k: seg(l, 6, 16) * (1 - seg(l, 44, 50)), dx: 40, dy: -170 },
    { at: centres[3], text: "GLASS-LIKE DROPLETS", color: "#7fe8ff", k: seg(l, 60, 70), dx: 40, dy: -200 },
  ] };
};

// 7 · 8,690 KM/H. Wide on the blue giant: luminous streamlines race from its lit day side round to its dark night
// side, faster and faster; Mike watches from his pod in orbit. The camera follows the curve of the flow.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "giant0", "flow", "stars"]);
  const P = v3(0, 1.3, -1.0), S = 1.55; giantAt(w.giants[0], P, S, f, 0.006);
  const F = w.flow; F.root.position.copy(P); F.root.scale.setScalar(S); F.root.rotation.set(0.12, -0.35, 0);
  F.tex.offset.x = -(f * 0.012 + l * l * 0.00022);
  podMike(w, f, [0.95, 0.05, 2.1], 0.4, { yaw: -0.75, surprise: 0.5 + 0.4 * seg(l, 40, 60), look: P });
  const sunDir = v3(1, 0.15, 0.3).applyAxisAngle(v3(0, 1, 0), -0.35);
  lightAt(w, P, { dir: sunDir, key: 1.35, fill: 0.2, env: 0.45, rimA: 0.5, rimB: 0.6 });
  w.key.color.set("#ffd6a0");
  const a = 0.35 - 0.5 * tween(l, 0, len, E.inOutSine);
  return { cam: look([Math.sin(a) * 7.0, 1.9, Math.cos(a) * 7.0 - 1.0], [0.1, 1.05, -1.0], 48), bg: DEEPSPACE, vig: 0.3, labels: [
    { at: F.root.localToWorld(v3(1.0, 0.3, 0.15)), text: "DAY SIDE", color: "#ffd34a", k: seg(l, 8, 18), dx: 40, dy: -170 },
    { at: F.root.localToWorld(v3(-0.75, 0.2, 0.75)), text: "NIGHT SIDE", color: "#9fa8ff", k: seg(l, 26, 36), dx: 60, dy: -190 },
    { at: F.root.localToWorld(v3(0.2, -0.75, 0.75)), text: "WINDS 8,690 km/h", color: "#7fe8ff", k: seg(l, 50, 60), dx: 0, dy: 170 },
  ] };
};

// 8 · SIDEWAYS STORMS. An imagined flight through blue cloud bands: rounded, glowing glassy droplets sweep
// horizontally past Mike's shielded pod. No ground, no impacts. The camera tracks with the droplets.
const POD = v3(0, 1.25, 0);
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "shield", "storm", "streaks"]);
  w.storm.root.position.set(0, 1.2, 0); w.storm.tex.forEach((t, i) => (t.offset.x = i * 0.37 - f * (0.002 + 0.0012 * i)));
  w.shield.position.copy(POD).add(v3(0, 0.35 + 0.04 * Math.sin(f / 18), 0)); w.shield.scale.setScalar(0.95); (w.shield.material as THREE.MeshBasicMaterial).opacity = 0.16 + 0.06 * Math.sin(f / 5);
  podMike(w, f, [POD.x, POD.y, POD.z], 0.62, { yaw: 0.35, surprise: 0.6, look: v3(-3, 1.4, 0.5), lean: -0.06 });
  const St = w.swarm.streaks;
  for (let i = 0; i < NS; i++) { const a = seedOf(w, i, 0), b = seedOf(w, i, 1), c = seedOf(w, i, 2), z = -6 + 8.5 * c, span = 14 + 0.8 * (2.5 - z), x = -span / 2 + span * frac(a + f * (0.022 + 0.01 * seedOf(w, i, 3)));
    let y = -1.6 + 5.6 * b; const near = Math.hypot(x - POD.x, (y - POD.y - 0.35) * 1.2, z - POD.z); if (near < 1.1) y += (y > POD.y + 0.35 ? 1 : -1) * (1.1 - near);
    const sz = 0.03 + 0.022 * seedOf(w, i, 3); S0.set(sz * (5 + 4 * c), sz * 0.8, sz * 0.8); P0.set(x, y - 0.25 * frac(a + f * 0.02), z); M4.compose(P0, Q0, S0); St.setMatrixAt(i, M4); }
  St.instanceMatrix.needsUpdate = true;
  lightAt(w, POD, { dir: v3(0.2, 0.9, 0.6), key: 0.9, fill: 0.9, env: 1.0, rimA: 1.2, rimB: 1.4 });
  w.fill.color.set("#dff2ff"); w.fill.groundColor.set("#2a5aa8");
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-1.2 + 0.7 * k, 1.75, 4.6 - 0.4 * k], [0.1, 1.15, 0], 50), bg: STORMBG, fog: ["#4f8ad8", 6, 26], vig: 0.26, labels: [
    { at: POD.clone().add(v3(0.55, 0.9, 0)), text: "ARTIST'S IMPRESSION", color: "#d9dcff", k: seg(l, 14, 24), dx: 40, dy: -150 },
  ] };
};

// 9 · HOW DO WE KNOW? Mike stands beside a holographic space telescope; a planet crosses the face of its star (a
// transit), and then unlabelled spectral bands rise, the blue one brightest. The camera gently pulls back.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "plat0", "tele", "transit", "floor", "stars"]);
  w.floor.position.set(0, 0, 0); (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#1a1d58");
  w.platforms[0].position.set(-0.85, 0, -0.4); w.platforms[0].scale.setScalar(0.75);
  w.tele.root.position.set(-0.85, 1.35 + 0.05 * Math.sin(f / 20), -0.2); w.tele.root.rotation.set(0.15, 0.6 + f * 0.006, 0.12); w.tele.root.scale.setScalar(0.75);
  const Tr = w.transit; Tr.root.position.set(1.15, 2.05, -1.2); Tr.star.scale.setScalar(0.62);
  const cross = seg(l, 4, 70); Tr.dot.position.set(-1.0 + 2.0 * cross, 0.08, 0.7); Tr.dot.scale.setScalar(cross > 0 && cross < 1 ? 0.55 : 0.001);
  const HB = [0.45, 0.55, 0.6, 0.65, 1.15, 0.9, 0.5];
  Tr.bands.forEach((b, i) => { b.position.set(-0.8 + i * 0.27, -1.9, 0.2); b.scale.set(1, Math.max(0.001, HB[i] * E.outBack(seg(l, 72 + i * 4, 88 + i * 4))), 1); });
  poseMike(w, f, { at: [-0.15, 0, 1.0], yaw: 0.25, look: l < 70 ? wp(Tr.dot) : Tr.root.localToWorld(v3(0.27, -1.2, 0.2)), surprise: 0.3 + 0.4 * seg(l, 80, 96), joy: l > len - 30,
    arms: { right: { target: reach(v3(0.05, 0.85, 1.0), Tr.root.position, 0.5), weight: tween(l, 20, 30, E.outBack) * 0.75 } } });
  lightAt(w, v3(0, 1.2, 0), { dir: v3(0.3, 0.8, 0.8), key: 0.95, fill: 0.7, env: 1.0, rimA: 1.3, rimB: 1.3 });
  w.warm.position.copy(Tr.root.position).add(v3(0, 0, 1)); w.warm.intensity = 3; w.warm.distance = 4; w.warm.color.set("#ffc46a");
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1, 1.6 + 0.3 * k, 6.0 + 1.4 * k], [0, 0.95, -0.4], 48), bg: SPACE, vig: 0.26, labels: [
    { at: w.tele.root.position.clone().add(v3(0, 0.3, 0)), text: "HUBBLE", color: "#d9dcff", k: seg(l, 8, 18), dx: -20, dy: -150 },
    { at: Tr.root.localToWorld(v3(0, 0.62, 0)), text: "TRANSIT", color: "#ffc46a", k: seg(l, 30, 40), dx: 0, dy: -120 },
    { at: Tr.root.localToWorld(v3(0.28, -0.6, 0.2)), text: "BLUE LIGHT", color: "#5fb8ff", k: seg(l, 96, 106), dx: 110, dy: -40 },
  ] };
};

// 10 · BEAUTIFUL BUT EXTREME. Mike's pod drifts away from the cobalt planet into the stars; the wind streamlines fade
// into a peaceful orbital view and Mike waves, his antenna glowing. The camera pulls back for the finale.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "giant0", "flow", "star", "stars", "sparkles"]);
  const back = tween(l, 0, len, E.inOutSine), P = v3(-0.3, 1.9, -5 - 4 * back); giantAt(w.giants[0], P, 2.4, f, 0.004);
  const F = w.flow; F.root.position.copy(P); F.root.scale.setScalar(2.4); F.root.rotation.set(0.12, -0.35, 0); F.tex.offset.x = -f * 0.012;
  const fade = 1 - seg(l, 20, 70); F.lines.forEach((m) => ((m.material as THREE.MeshBasicMaterial).opacity = fade)); F.root.visible = fade > 0.01;
  w.star.root.position.set(9, 6.5, -22); w.star.root.scale.setScalar(1.4);
  const wave = tween(l, 14, 26, E.outBack);
  podMike(w, f, [0.25, 0.55, 1.5], 0.6, { yaw: 0.1, joy: l > 18, look: v3(0.3, 1.0, 6), arms: { left: { offset: [-0.08 - 0.1 * Math.sin(l / 3), 0.42, 0.08], weight: wave } } });
  if (l > 16) sparkle(w, f, v3(0.25, 1.1, 1.5), 1.1, 18, 17, 0.35);
  lightAt(w, v3(0, 1, 0), { dir: v3(0.6, 0.5, 0.7), key: 1.1, fill: 0.6, env: 0.9, rimA: 1.4, rimB: 1.4 });
  w.key.color.set("#ffe0b0");
  return { cam: look([0.55, 1.15 + 0.5 * back, 4.6 + 1.8 * back], [0.05, 0.95 + 0.35 * back, -1.5 * back], 48), bg: DEEPSPACE, vig: 0.26, labels: [
    { at: P.clone().add(v3(1.2, 1.6, 1)), text: "POSSIBLE, NOT OBSERVED", color: "#ffd34a", k: seg(l, 40, 52) * (1 - seg(l, 150, 160)), dx: -60, dy: -100 },
  ] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(glassrainScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const glassrain: Film = {
  meta: { title: "The Planet Where It May Rain Glass Sideways", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "curious reveal contrast heat particles droplets winds storm evidence finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
