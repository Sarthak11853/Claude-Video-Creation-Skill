// A DAY ON MERCURY LASTS TWO MERCURY YEARS! A vertical (9:16) 3D cartoon explainer about Mercury's 3:2 spin-orbit
// resonance, narrated, under 45 s.
//
// Story in three sentences:
//   Setup:          on a grey cratered plain under a black sky, Mike holds two party hats for "a day that lasts two
//                   years", then flies his little glass ship to Mercury, the closest planet to the Sun.
//   Transformation: Mercury circles the Sun in 88 Earth days but spins once in about 59; a spin is not a solar day:
//                   it spins three times for every two orbits, so sunrise to sunrise takes about 176 Earth days.
//   Payoff:         that is two Mercury years, and in some places the Sun even seems to back up for a while; Mike
//                   waves from his ship as Mercury and the Sun recede.
// The token: the glowing cyan surface marker on Mercury (on the planet, the hologram, the orrery, the crater rim flag).
//
// Clock: the narration (Kokoro, voice af_heart; films/mercury/narration.json, baked in mercuryVoice.ts) is measured
// first; every cut sits on the score's grid (1800/17 bpm: a beat = 17 frames, a bar = 68) just before its line.
// EVERYTHING IS A STYLISED, SCHEMATIC ILLUSTRATION: sizes, distances and the orbit's shape are not to scale, and the
// motions are compressed in time; the 2:3 ratio of orbits to spins is shown as it is. Nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./mercuryVoice";
import { mercuryScore } from "./mercuryScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, orbitAt, CRATER, type World, type Planet } from "./mercuryWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1292;                                                              // 19 bars of 68 frames
const CUTS = [0, 119, 221, 323, 459, 561, 680, 850, 918, 1054, N];            // each just before its line, on the beat grid
const TITLES = ["TWO YEARS IN ONE DAY?", "MEET MERCURY", "88 EARTH DAYS", "59 EARTH DAYS", "TWO DIFFERENT CLOCKS", "THREE SPINS, TWO ORBITS", "176 EARTH DAYS", "TWO MERCURY YEARS", "A VERY STRANGE SUN", "FOLLOW FACT TOONZ"];
const TITLE_ACCENT = ["#ffd34a", "#c9c2b6", "#62f4ff", "#7fe36a", "#ffb35a", "#b48cff", "#ffd34a", "#62f4ff", "#ff8a5c", "#7fe36a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const SPACE: Bg = { top: "#04051a", mid: "#0b0d34", low: "#1a1850", glow: "rgba(140,120,255,0.14)" };
const DEEP: Bg = { top: "#03040f", mid: "#080a26", low: "#121640", glow: "rgba(90,150,255,0.1)" };
const SKY: Bg = { top: "#020309", mid: "#070818", low: "#1c1426" };
const LAB: Bg = { top: "#0b0f36", mid: "#151a52", low: "#22226a", glow: "rgba(120,200,255,0.16)" };
const WARMSPACE: Bg = { top: "#0a0718", mid: "#1d1236", low: "#3a1e3e", glow: "rgba(255,190,110,0.16)" };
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
    ctx.fillStyle = "rgba(2,4,20,0.5)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#141a4e"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd34a", color: "#ffffff", plate: "rgba(8,10,40,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(8,10,40,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
/** screen-space pills (counters) at fractions of the frame */
type Pill = { x: number; y: number; text: string; color: string; k: number; px?: number };
const pills = (ctx: Ctx, env: Env, ps: Pill[]) => { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); for (const p of ps) pill(ctx, env, p.x * env.W, p.y * env.H, p.text, p.color, p.k, p.px); ctx.restore(); };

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
/** Mike riding in his little glass-domed ship; yaw 0 faces +z */
const shipMike = (w: World, f: number, at: V3 | THREE.Vector3, scale: number, o: Omit<MikeOpts, "at" | "scale" | "float"> & { pitch?: number; bank?: number } = {}) => {
  const q = Array.isArray(at) ? at : [at.x, at.y, at.z] as V3;
  const c = w.ship; c.visible = true; c.position.set(q[0], q[1] + 0.05 * scale * Math.sin(f / 18), q[2]); c.rotation.set(o.pitch ?? 0, o.yaw ?? 0, (o.bank ?? 0) + 0.05 * Math.sin(f / 23), "YXZ"); c.scale.setScalar(scale);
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
/** put the ground so that its point (ox, oz) sits at the world origin; returns the local height */
const groundAt = (w: World, ox: number, oz: number) => { const G = w.ground, h0 = G.h(ox, oz); G.root.position.set(-ox, -h0, -oz); return (x: number, z: number) => G.h(x + ox, z + oz) - h0; };
/** stand a prop that lives on the ground (station, flag, screen) at world (x, z), for a ground placed by groundAt(ox, oz) */
const onGround = (w: World, o: THREE.Object3D, ox: number, oz: number, x: number, z: number) => { o.position.set(x + ox, w.ground.h(x + ox, z + oz), z + oz); };
/** a hand-held party hat */
const hatAt = (h: THREE.Group, at: THREE.Vector3, tilt: number, s = 1.35) => { h.visible = true; h.position.copy(at); h.rotation.set(0, 0, tilt); h.scale.setScalar(s); };
const marker = (p: Planet, k: number) => { p.marker.scale.setScalar(k); };
/** a planet's spin, counterclockwise seen from above */
const spinTo = (p: Planet, a: number) => { p.spin.rotation.set(0, a, 0); };
const lab = (w: World) => { w.floor.position.set(0, 0, -1.5); w.floor.scale.setScalar(1); const fm = w.floor.material as THREE.MeshPhysicalMaterial; fm.color.set("#151a4a"); fm.roughness = 0.8; fm.clearcoat = 0; };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Bg; layers?: [Bg, number][]; vig?: number; labels?: Label[]; pills?: Pill[]; wash?: [string, number]; post?: (ctx: Ctx, env: Env, cam: THREE.PerspectiveCamera) => void };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "mercuryWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "mercuryCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.1, 2000));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  // reset everything shared between shots (the world is memoised)
  for (const s of w.sparkles.children) s.visible = false;
  const objs: THREE.Object3D[] = [w.ship, w.planet.root, w.sun.root, w.ground.root, w.ground.station, w.ground.screen, w.ground.flag, w.orrery.root, w.orrery.planet.root, w.table.root, w.lamp.root, w.lamp.globe.root,
    ...w.clocks.map((c) => c.root), w.crater.root, w.crater.sunIcon, ...w.hats, ...w.platforms, w.floor];
  for (const o of objs) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.ground.station.position.set(0, -300, 0); w.ground.screen.position.set(0, -300, 0); w.ground.flag.position.set(0, -300, 0);
  w.lamp.globe.root.position.set(1.4, 1.05, 0); w.orrery.planet.root.scale.setScalar(0.22); w.orrery.sun.root.scale.setScalar(0.42);
  for (const p of [w.planet, w.orrery.planet, w.table.planet, w.lamp.globe]) { spinTo(p, 0); marker(p, 1); }
  w.orrery.trail.geometry.setDrawRange(0, 0); w.orrery.trail2.geometry.setDrawRange(0, 0); w.orrery.ring.visible = true; w.orrery.ticks.visible = false;
  w.floor.rotation.x = -Math.PI / 2;
  w.table.beamMat.opacity = 0; w.ground.stationLamp.intensity = 0; w.lamp.light.intensity = 0;
  w.sun.halos.forEach((h, j) => { (h.material as THREE.MeshBasicMaterial).opacity = [0.8, 0.45, 0.22][j]; });
  w.stars.visible = true;
  w.warm.intensity = 0; w.cool.intensity = 0; w.key.color.set("#fff0d6"); w.fill.color.set("#cfe8ff"); w.fill.groundColor.set("#3a3450"); w.rimA.color.set("#c79bff"); w.rimB.color.set("#7fe7ff");
  const out = fn(w, f, local, cam, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  backdrop(ctx, env, out.bg ?? SPACE); for (const [b, a] of out.layers ?? []) backdrop(ctx, env, b, a);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.26, "#03041a");
  if (out.post) out.post(ctx, env, cam);
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.pills) pills(ctx, env, out.pills);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.016, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · TWO YEARS IN ONE DAY? Mike on a grey cratered plain under a black sky, a huge Sun peeking over the horizon behind
// him, holds up two blank party hats, astonished. A slow dolly in.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "ground", "sun", "hat0", "hat1", "stars"]);
  groundAt(w, 0, 2);
  w.sun.root.position.set(-5, -6, -70); w.sun.root.scale.setScalar(13);
  const up = tween(l, 8, 22, E.outBack);
  poseMike(w, f, { at: [0, 0, 0], yaw: 0.1 * Math.sin(f / 30), look: v3(0, 1.0, 6), surprise: 0.4 + 0.6 * seg(l, 14, 22), lift: 0.06 * seg(l, 14, 18) * (1 - seg(l, 22, 30)),
    arms: { left: { offset: [-0.2, 0.36, 0.14], weight: 0.25 + 0.75 * up }, right: { offset: [0.2, 0.36, 0.14], weight: 0.25 + 0.75 * up } } });
  hatAt(w.hats[0], handOf(w, "left").add(v3(-0.02, 0.06, 0)), 0.25 + 0.08 * Math.sin(f / 8));
  hatAt(w.hats[1], handOf(w, "right").add(v3(0.02, 0.06, 0)), -0.25 - 0.08 * Math.sin(f / 8 + 1));
  lightAt(w, v3(0, 0.6, 0), { dir: v3(0.35, 0.6, 0.8), key: 0.75, fill: 0.5, env: 0.8, rimA: 1.6, rimB: 0.8 });
  w.rimA.color.set("#ffc070"); w.rimA.position.set(-4, 2, -8);
  const k = tween(l, 0, len, E.inOutSine), H0 = wp(w.hats[0]), H1 = wp(w.hats[1]);
  return { cam: look([0.2, 1.25 - 0.1 * k, 5.4 - 1.4 * k], [0, 0.95, 0], 50), bg: SKY, vig: 0.3, labels: [
    { at: H0.add(v3(0, 0.2, 0)), text: "1 DAY", color: "#ffd34a", k: seg(l, 40, 50), dx: -60, dy: -200 },
    { at: H1.add(v3(0, 0.2, 0)), text: "2 YEARS?", color: "#62f4ff", k: seg(l, 60, 70), dx: 60, dy: -200 },
  ] };
};

// 2 · MEET MERCURY. Mike pilots his glass-domed teal ship toward grey cratered Mercury, the Sun blazing beside it, the
// starfield black. A wide orbital sweep.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "ship", "planet", "sun", "stars"]);
  const k = tween(l, 0, len, E.inOutSine);
  const P = w.planet; P.root.position.set(0, 0.6, 0); P.root.scale.setScalar(1.9); spinTo(P, f * 0.004); marker(P, 0);
  w.sun.root.position.set(-9, 6, -24); w.sun.root.scale.setScalar(2.6);
  const a = -0.5 + 0.55 * k, CP = v3(Math.sin(a) * 10.5 + 1.0, 0.6 + 0.6 * k, Math.cos(a) * 10.5);
  const S = CP.clone().lerp(v3(0, 0.6, 0), 0.4 + 0.12 * k).add(v3(0.55, -0.55, 0));
  shipMike(w, f, S, 0.55, { yaw: Math.PI * 0.75, pitch: -0.1, bank: 0.1, look: v3(0, 0, 0), surprise: 0.3, joy: l > 70 });
  lightAt(w, v3(0, 0, 0), { dir: v3(-0.75, 0.25, -0.4), key: 1.5, fill: 0.35, env: 0.6, rimA: 0.4, rimB: 0.8 });
  w.key.color.set("#fff4e0");
  return { cam: look([CP.x, CP.y, CP.z], [-0.3, -0.3, 0], 48), bg: DEEP, vig: 0.3, labels: [
    { at: v3(0, 2.5, 0), text: "MERCURY", color: "#c9c2b6", k: seg(l, 26, 36), dx: 60, dy: -110 },
    { at: w.sun.root.position.clone(), text: "SUN", color: "#ffd34a", k: seg(l, 44, 54), dx: 40, dy: 110 },
  ] };
};

// 3 · 88 EARTH DAYS. A miniature solar system seen from above at an angle: Mercury runs once round its slightly oval
// orbit, laying a glowing trail; Mike points from a floating platform.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "orrery", "plat0", "stars"]);
  const O = w.orrery; O.root.position.set(-0.2, 0, -0.9); O.root.scale.setScalar(0.8);
  const yr = tween(l, 8, len - 8, E.linear), p = orbitAt(yr);
  O.planet.root.position.copy(p.p); O.planet.root.scale.setScalar(0.3); spinTo(O.planet, yr * TAU * (88 / 58.6)); marker(O.planet, 0);
  O.trail.geometry.setDrawRange(0, Math.floor(yr * 240) * 60);
  w.platforms[0].position.set(1.45, -0.55, 1.75); w.platforms[0].scale.setScalar(0.45);
  poseMike(w, f, { at: [1.45, -0.55, 1.75], yaw: -0.4, scale: 0.85, look: wp(O.planet.root), surprise: 0.2, float: true,
    arms: { right: { target: v3(0.9, 0.2, 1.1), weight: tween(l, 6, 16, E.outBack) * 0.85 } } });
  lightAt(w, v3(0, 0, 0), { dir: v3(0.2, 1, 0.4), key: 1.0, fill: 0.9, env: 1.0, rimA: 1.0, rimB: 1.0 });
  const k = tween(l, 0, len, E.inOutSine);
  const days = Math.round(88 * yr);
  return { cam: look([0.2, 7.4 - 0.4 * k, 7.4 - 0.3 * k], [0.1, -0.6, 0.3], 54), bg: DEEP, vig: 0.28, labels: [
    { at: wp(O.sun.root), text: "SUN", color: "#ffd34a", k: seg(l, 2, 12) * (1 - seg(l, 60, 70)), dx: 0, dy: -120 },
  ], pills: [{ x: 0.5, y: 0.255, text: `ONE ORBIT: ${days} DAYS`, color: "#62f4ff", k: seg(l, 10, 18), px: 44 }] };
};

// 4 · 59 EARTH DAYS. A tabletop hologram of Mercury turns once; its glowing marker comes back to face the same distant
// star. Mike watches beside the table.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "table", "floor", "stars"]);
  lab(w);
  const Tb = w.table; Tb.root.position.set(0.15, 0, -0.5);
  const turn = tween(l, 14, len - 14, E.inOutSine); spinTo(Tb.planet, turn * TAU);
  const SP = v3(1.45, 1.55, 0); Tb.star.position.copy(SP);
  const c = Math.cos(turn * TAU), aligned = Math.max(0, c) ** 8;
  Tb.beamMat.opacity = 0.55 * aligned; Tb.beam.position.set(0.72, 1.55, 0); Tb.beam.scale.set(1, 1.45, 1); Tb.beam.rotation.set(0, 0, Math.PI / 2);
  Tb.star.scale.setScalar(1 + 0.5 * aligned);
  const PW = wp(Tb.planet.root);
  poseMike(w, f, { at: [-0.7, 0, 0.75], yaw: 0.5, look: PW, surprise: 0.25 + 0.5 * seg(l, len - 20, len - 10), tilt: 0.12 * Math.sin(f / 20),
    arms: { right: { target: PW.clone().add(v3(-0.5, -0.2, 0.3)), weight: tween(l, 4, 14, E.outBack) * 0.7 * (1 - seg(l, 70, 80)) } } });
  lightAt(w, v3(0, 1, 0), { dir: v3(0.3, 0.9, 0.7), key: 0.9, fill: 0.8, env: 1.0, rimA: 1.0, rimB: 1.0 });
  w.cool.position.set(0.15, 1.6, 0); w.cool.intensity = 6; w.cool.distance = 5;
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1 + 0.2 * k, 2.3, 5.9 - 0.4 * k], [0.25, 0.85, -0.3], 52), bg: LAB, vig: 0.26, labels: [
    { at: wp(Tb.star), text: "DISTANT STAR", color: "#cfe4ff", k: seg(l, 6, 16) * (1 - seg(l, 60, 70)), dx: -60, dy: -150 },
    { at: wp(Tb.planet.marker).add(v3(0, 0, 0)), text: "MARKER", color: "#62f4ff", k: seg(l, 16, 26) * (1 - seg(l, 44, 52)), dx: -170, dy: -110 },
  ], pills: [{ x: 0.5, y: 0.255, text: "ONE SPIN: ABOUT 59 DAYS", color: "#7fe36a", k: seg(l, len - 30, len - 22), px: 42 }] };
};

// 5 · TWO DIFFERENT CLOCKS. Two blank clocks float side by side, one for a spin, one for a solar day, above a fixed
// golden lamp and a miniature Mercury globe; Mike looks from one to the other and tilts his head.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "clock0", "clock1", "lamp", "floor", "stars"]);
  lab(w);
  const [A, B] = w.clocks;
  const pop = (c: typeof A, x: number, t0: number) => { c.root.position.set(x, 2.25 + 0.04 * Math.sin(f / 14 + x), -0.6); c.root.rotation.set(0, -x * 0.12, 0); c.root.scale.setScalar(0.68 * E.outBack(seg(l, t0, t0 + 12)) + 0.001); c.second.visible = false; c.ghost.visible = false; c.arc.visible = false; };
  pop(A, -0.78, 2); pop(B, 0.78, 10);
  const run = tween(l, 14, len, E.linear);
  A.minute.rotation.z = -run * TAU * 1.5; A.hour.rotation.z = -run * TAU * 1.5 / 12;
  B.minute.rotation.z = -run * TAU * 0.5; B.hour.rotation.z = -run * TAU * 0.5 / 12;
  const L = w.lamp; L.root.position.set(-0.95, 0, -1.4); L.light.intensity = 8; spinTo(L.globe, f * 0.03); L.globe.root.scale.setScalar(0.3);
  const which = l < len * 0.5 ? A : B;
  poseMike(w, f, { at: [0.55, 0, 0.75], yaw: -0.3, look: wp(which.root), tilt: 0.22 * Math.sin(l / 14), surprise: 0.2,
    arms: { left: { offset: [-0.06, 0.3, 0.16], weight: 0.6 * seg(l, 60, 70) } } });
  lightAt(w, v3(0, 1, 0), { dir: v3(0.4, 0.9, 0.7), key: 0.9, fill: 0.8, env: 1.0, rimA: 1.0, rimB: 1.0 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.1 + 0.2 * k, 2.0, 5.6 - 0.3 * k], [0, 1.15, -0.4], 54), bg: LAB, vig: 0.26, labels: [
    { at: wp(A.root).add(v3(0, 0.36, 0)), text: "SPIN", color: "#62f4ff", k: seg(l, 14, 24), dx: 0, dy: -70 },
    { at: wp(B.root).add(v3(0, 0.36, 0)), text: "SOLAR DAY", color: "#ffd34a", k: seg(l, 24, 34), dx: 0, dy: -70 },
    { at: wp(L.bulb), text: "SUN", color: "#ffd34a", k: seg(l, 40, 50), dx: -40, dy: 110 },
  ] };
};

// 6 · THREE SPINS, TWO ORBITS. A locked overhead view: Mercury runs twice counterclockwise round the Sun while its
// marker turns three times against the fixed stars (the ticks on the rim). Counters keep score.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["orrery", "stars"]);
  const O = w.orrery; O.root.position.set(0, 0, 0); O.ticks.visible = true; O.sun.root.scale.setScalar(0.5);
  const t = tween(l, 10, len - 6, E.linear), orb = (t * 2) % 1, p = orbitAt(t >= 1 ? 0 : orb);
  O.planet.root.position.copy(p.p); O.planet.root.scale.setScalar(0.4); spinTo(O.planet, Math.PI + t * 3 * TAU); marker(O.planet, 1.6);
  O.trail.geometry.setDrawRange(0, Math.floor(Math.min(1, t * 2) * 240) * 60);
  O.trail2.geometry.setDrawRange(0, Math.floor(Math.max(0, Math.min(1, t * 2 - 1)) * 240) * 60);
  lightAt(w, v3(0, 0, 0), { dir: v3(0.1, 1, 0.2), key: 1.0, fill: 1.0, env: 1.0, rimA: 0.6, rimB: 0.6 });
  const orbits = Math.min(2, Math.floor(t * 2 + 1e-6)), spins = Math.min(3, Math.floor(t * 3 + 1e-6));
  return { cam: look([0, 10.2, 0.25], [0, 0, 0.25], 64), bg: DEEP, vig: 0.3, pills: [
    { x: 0.3, y: 0.27, text: `ORBITS ${orbits}`, color: "#ffd34a", k: seg(l, 6, 14), px: 42 },
    { x: 0.7, y: 0.27, text: `SPINS ${spins}`, color: "#62f4ff", k: seg(l, 10, 18), px: 42 },
  ] };
};

// 7 · 176 EARTH DAYS. A time-lapse from the same flagged crater rim: the Sun rises, crosses the black sky and sets; night
// with stars; the Sun rises again. Mike keeps watch at his little observation station.
const sunPath = (th: number) => v3(-Math.cos(th) * 13, -1.5 + Math.sin(th) * 6.5, -40);
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "ground", "sun", "stars"]);
  const hy = groundAt(w, -0.5, -3.2);
  const k = tween(l, 6, len - 4, E.linear), th = 0.12 + k * TAU, S = sunPath(th), day = Math.max(0, Math.min(1, (Math.sin(th) + 0.08) / 0.3));
  w.sun.root.position.copy(S); w.sun.root.scale.setScalar(2.2);
  onGround(w, w.ground.station, -0.5, -3.2, -1.0, -0.4); w.ground.station.rotation.y = 0.6; w.ground.stationLamp.intensity = 4 * (1 - day);
  onGround(w, w.ground.flag, -0.5, -3.2, 0.9, -0.5);
  poseMike(w, f, { at: [0.2, hy(0.2, 0.3), 0.3], yaw: -0.25, look: S.clone().multiplyScalar(0.2), surprise: 0.2 + 0.4 * (1 - day), squash: 0 });
  const dir = S.clone().normalize(); dir.y = Math.max(0.05, dir.y);
  lightAt(w, v3(0, 0.5, 0), { dir, key: 1.3 * day, fill: 0.06 + 0.6 * day, env: 0.12 + 0.8 * day, rimA: 0.5 + 0.7 * (1 - day), rimB: 0.4 * day });
  w.rimA.color.set("#8fa8ff"); w.key.color.set("#fff0d6");
  const days = Math.round(176 * k);
  return { cam: look([1.0, 3.2, 6.5], [-0.2, 0.6, -2], 56), bg: SKY, vig: 0.3, exposure: 0.75 + 0.3 * day, pills: [
    { x: 0.5, y: 0.84, text: `DAY ${days}`, color: "#ffd34a", k: seg(l, 6, 14), px: 46 },
    { x: 0.5, y: 0.895, text: day > 0.5 ? (k < 0.5 ? "SUNRISE → SUNSET" : "SUNRISE AGAIN!") : "NIGHT", color: day > 0.5 ? "#ffb35a" : "#8fa8ff", k: seg(l, 14, 22), px: 34 },
  ] };
};

// 8 · TWO MERCURY YEARS. In the lab, a holographic orbit lights up twice (cyan, then gold) while above a model crater a
// golden Sun icon makes one full circle back to where it started. A slow crane up.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "orrery", "crater", "plat0", "floor", "stars"]);
  lab(w);
  const t = tween(l, 4, len - 6, E.linear);
  const O = w.orrery; O.root.position.set(0, 2.75, -1.3); O.root.scale.setScalar(0.5); O.root.rotation.set(0.35, 0, 0);
  O.trail.geometry.setDrawRange(0, Math.floor(Math.min(1, t * 2) * 240) * 60); O.trail2.geometry.setDrawRange(0, Math.floor(Math.max(0, Math.min(1, t * 2 - 1)) * 240) * 60);
  const p = orbitAt((t * 2) % 1); O.planet.root.position.copy(p.p); O.planet.root.scale.setScalar(0.34); marker(O.planet, 0);
  w.platforms[0].position.set(0, 0.06, -0.2); w.platforms[0].scale.setScalar(0.85);
  const C = w.crater; C.root.position.set(-0.2, 0.2, -0.2); C.root.scale.setScalar(0.8); C.sunIcon.scale.setScalar(1.8);
  const a = Math.PI / 2 + t * TAU; C.sunIcon.position.set(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0);
  poseMike(w, f, { at: [1.15, 0, 1.0], yaw: -0.6, look: wp(C.sunIcon), joy: l > len - 16, surprise: 0.3, arms: { left: { offset: [-0.08, 0.4, 0.1], weight: tween(l, len - 18, len - 8, E.outBack) }, right: { offset: [0.08, 0.4, 0.1], weight: tween(l, len - 18, len - 8, E.outBack) } } });
  lightAt(w, v3(0, 1, 0), { dir: v3(0.3, 0.9, 0.7), key: 0.9, fill: 0.8, env: 1.0, rimA: 1.0, rimB: 1.0 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.2, 2.6 + 0.9 * k, 5.6], [0, 0.55 + 0.2 * k, -0.6], 56), bg: LAB, vig: 0.26, pills: [
    { x: 0.3, y: 0.255, text: "YEAR 1", color: "#62f4ff", k: seg(l, 4, 10), px: 40 },
    { x: 0.7, y: 0.255, text: "YEAR 2", color: "#ffd34a", k: seg(l, 4 + (len - 10) / 2, 10 + (len - 10) / 2), px: 40 },
    { x: 0.5, y: 0.84, text: "= 1 SOLAR DAY", color: "#ffd34a", k: seg(l, len - 20, len - 12), px: 44 },
  ] };
};

// 9 · A VERY STRANGE SUN. From a fixed spot on the crater rim the Sun climbs, slows, stops, slides back a little, then
// carries on; Mike watches through his amber protective viewing screen. A dotted trail shows its path.
const sunWob = (u: number) => u - 0.25 * Math.sin(TAU * (u - 0.5));
const strangeSun = (k: number) => { const u = sunWob(k); return v3(-12 + 20 * u, 5.5 + 5 * Math.sin(Math.PI * u), -40); };
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "ground", "sun", "stars"]);
  const hy = groundAt(w, 0, 4);
  const k = tween(l, 6, len - 6, E.linear), S = strangeSun(k);
  w.sun.root.position.copy(S); w.sun.root.scale.setScalar(2.4);
  onGround(w, w.ground.screen, 0, 4, -0.45, -1.1);
  poseMike(w, f, { at: [0.1, hy(0.1, -0.2), -0.2], yaw: Math.PI - 0.15, look: S.clone().multiplyScalar(0.25), surprise: 0.3 + 0.6 * seg(l, len * 0.42, len * 0.5) });
  lightAt(w, v3(0, 0.6, 0), { dir: S.clone().normalize().add(v3(0, 0.4, 0.9)), key: 1.0, fill: 0.7, env: 0.9, rimA: 1.2, rimB: 0.6 });
  w.rimA.color.set("#ffc070"); w.rimA.position.copy(S.clone().normalize().multiplyScalar(6));
  const back = (() => { const a = sunWob(k), b = sunWob(Math.max(0, k - 0.02)); return a < b; })();
  return { cam: look([1.0, 0.95, 4.2], [-0.4, 1.2, -6], 54), bg: SKY, vig: 0.28, post: (ctx, env, c) => {
    // the dotted trail of where the Sun has been
    ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
    for (let j = 1; j <= 26; j++) { const kk = k - j * 0.018; if (kk < 0) break; const p = strangeSun(kk).project(c); const x = (p.x + 1) / 2 * env.W, y = (1 - p.y) / 2 * env.H;
      ctx.globalAlpha = 0.85 * (1 - j / 27); ctx.fillStyle = "#ffd36a"; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill(); }
    ctx.restore();
  }, pills: [{ x: 0.5, y: 0.255, text: back ? "THE SUN GOES BACK!" : k > 0.75 ? "…THEN ON AGAIN" : "SUN MOVING", color: back ? "#ff8a5c" : "#ffd34a", k: seg(l, 8, 16), px: 42 }] };
};

// 10 · FOLLOW FACT TOONZ. Mike waves from his ship's dome as Mercury and the Sun recede behind him; sparkles.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "ship", "planet", "sun", "stars", "sparkles"]);
  const k = tween(l, 0, len, E.inOutSine);
  const P = w.planet; P.root.position.set(-1.4 - 0.4 * k, 2.2, -8 - 9 * k); P.root.scale.setScalar(2.0); spinTo(P, f * 0.004); marker(P, 0.9);
  w.sun.root.position.set(5, 5.5, -34 - 18 * k); w.sun.root.scale.setScalar(3.4);
  const wave = tween(l, 14, 26, E.outBack);
  shipMike(w, f, [0.2, 0.6 + 0.15 * k, 1.6], 0.8, { yaw: -0.12, joy: l > 18, look: v3(0.2, 1.2, 8), arms: { left: { offset: [-0.08 - 0.1 * Math.sin(l / 3), 0.42, 0.08], weight: wave } } });
  if (l > 16) sparkle(w, f, v3(0.2, 1.1, 1.6), 1.0, 18, 17, 0.32);
  lightAt(w, v3(0, 1, 0), { dir: v3(0.5, 0.7, 0.6), key: 1.0, fill: 0.85, env: 1.0, rimA: 1.0, rimB: 1.0 });
  return { cam: look([0.35, 1.25 + 0.3 * k, 5.0 + 0.8 * k], [0.0, 0.6 + 0.2 * k, -2], 50), bg: SPACE, vig: 0.26, labels: [
    { at: v3(0.2, 0.3, 1.6), text: "BYE, MERCURY!", color: "#7fe36a", k: seg(l, 40, 52), dx: 0, dy: 170 },
  ] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(mercuryScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const mercury: Film = {
  meta: { title: "A Day on Mercury Lasts Two Mercury Years!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "mystery meet orbit spin clocks resonance timelapse years strange finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
void CRATER; void WARMSPACE;
