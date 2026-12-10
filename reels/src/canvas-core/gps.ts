// YOUR GPS WORKS BECAUSE TIME MOVES DIFFERENTLY IN SPACE! A ~41 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          at twilight in a toy city, Mike checks the map on his phone; a signal beam rises from it to
//                   satellites carrying atomic clocks, whose timing tells the phone how far away each one is.
//   Transformation: speed makes the orbiting clocks tick slower (about 7 µs a day) and weaker gravity makes them
//                   tick faster (about 45 µs a day): left alone they would gain 38 µs a day, enough for about
//                   11 km of ranging error, so engineers correct them.
//   Payoff:         the clocks tick in sync, and at dawn Mike follows his glowing route to the park.
// The token: the clock (on the satellite, on the scale, in sync at the end) and Mike's phone.
//
// Clock: the narration (Kokoro, voice af_heart; films/gps/narration.json, baked in gpsVoice.ts) is measured first;
// every cut sits on the 100 bpm grid (a beat = 18 frames) just before its line.
// THE CLOCK DIFFERENCES ARE EXAGGERATED: the real ones are millionths of a second a day, far too small to see on a
// clock face; the gravity well, orbits and sizes are not to scale. The 11 km is the error in the distances the
// phone works out (38 µs of light travel), not a promise of where a map would put you. Every value is set from the
// frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./gpsVoice";
import { gpsScore } from "./gpsScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, setClock, paintPhone, beamAt, type World, type Name, type Clock, type Sat } from "./gpsWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100;
const T = VOICE.timing;
const N = 1224;                                                              // 17 bars: the voice (1225) up to the bar
const CUTS = [0, 126, 252, 360, 432, 558, 666, 810, 936, 1062, N];           // each just before its line, on the grid
const TITLES = ["TIME RUNS DIFFERENTLY!", "GPS SATELLITES", "TIMING = DISTANCE", "SPEED SLOWS TIME", "−7 MICROSECONDS", "GRAVITY CHANGES TIME", "+38 MICROSECONDS", "11 KM OF RANGE ERROR", "EINSTEIN TO THE RESCUE", "PHYSICS IN YOUR POCKET"];
const TITLE_ACCENT = ["#7fe0ff", "#ffd34a", "#7fe0ff", "#62a8ff", "#62a8ff", "#ffb35a", "#ffd34a", "#ff6a7a", "#7dff9a", "#ffd34a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const TWILIGHT: Bg = { top: "#1b1f5e", mid: "#5a4aa8", low: "#ff9e7a", glow: "rgba(255,190,140,0.25)" };
const SPACE: Bg = { top: "#03061a", mid: "#08123a", low: "#142a6e", glow: "rgba(90,160,255,0.18)" };
const LAB: Bg = { top: "#121850", mid: "#232c78", low: "#3a2f86", glow: "rgba(120,220,255,0.2)" };
const WELL: Bg = { top: "#07061f", mid: "#150f4a", low: "#2a1c72", glow: "rgba(150,120,255,0.2)" };
const SKY: Bg = { top: "#3a96ff", mid: "#8fcbff", low: "#d6eaff", glow: "rgba(255,244,214,0.28)" };
const DAWN: Bg = { top: "#5c8cf0", mid: "#ffb7a0", low: "#ffe3b8", glow: "rgba(255,230,190,0.3)" };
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
/** the planet spun about its own axis, its pole tipped sideways so the camera sees its green middle, not the ice */
const spinEarth = (w: World, spin: number, tx = 0.3, tz = 1.15) => { const e = w.earth.root; e.rotation.order = "ZXY"; e.rotation.set(tx, spin, tz); };
const secAngle = (t: number) => (((t % 60) + 60) % 60) / 60 * TAU;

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
/** Mike's phone in his right hand, its screen turned to his eyes */
const holdPhone = (w: World, f: number, route: number, dawn = false, size = 1.3) => {
  const p = w.phone; p.root.visible = true; p.root.position.copy(handOf(w, "right")).add(v3(0, 0.06, 0.02)); p.root.scale.setScalar(size);
  p.root.lookAt(wp(w.mike.eyes)); paintPhone(p, f, route, dawn);
};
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
const placeSat = (s: Sat, at: THREE.Vector3, scale: number, rot: V3 = [0, 0, 0]) => { s.root.visible = true; s.root.position.copy(at); s.root.scale.setScalar(scale); s.root.rotation.set(...rot); s.root.updateMatrixWorld(true); };
const placeClock = (c: Clock, at: THREE.Vector3, scale: number, yaw = 0) => { c.root.visible = true; c.root.position.copy(at); c.root.scale.setScalar(scale); c.root.rotation.set(0, yaw, 0); };
/** a glowing pulse travelling from a to b (u 0..1) */
const pulseAt = (p: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, u: number, size = 1) => { p.visible = u > 0 && u < 1; p.position.copy(a).lerp(b, u); p.scale.setScalar(size * (0.7 + 0.3 * Math.sin(Math.PI * u))); };
/** the city at twilight (0) or dawn (1) */
const cityLight = (w: World, dawn: number) => {
  w.city.winMat.emissiveIntensity = 1.3 * (1 - dawn) + 0.15 * dawn;
  w.city.lampMat.color.set("#ffe2a0").multiplyScalar(2 * (1 - dawn) + 0.6 * dawn);
  w.city.lampHalos.forEach((h) => { (h.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - dawn) + 0.05 * dawn; });
};

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Bg; bg2?: [Bg, number]; vig?: number; labels?: Label[]; wash?: [string, number]; fog?: [string, number, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "gpsWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "gpsCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.1, 2000));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  // reset everything shared between shots (the world is memoised)
  for (const s of w.sparkles.children) s.visible = false;
  w.sats.forEach((s) => { s.root.position.set(0, -200, 0); s.root.rotation.set(0, 0, 0); s.root.scale.setScalar(1); s.wings.forEach((x) => x.scale.setScalar(1)); s.clock.root.scale.setScalar(0.5); setClock(s.clock, 0); });
  w.clocks.forEach((c, k) => { c.root.position.set(0, -200, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); setClock(c, 0, { rim: k ? "#ffd34a" : "#62e8ff" }); });
  w.earth.root.position.set(0, 0, 0); w.earth.root.rotation.set(0, 0, 0); w.earth.root.scale.setScalar(1); w.earth.clouds.rotation.set(0, 0, 0); w.sats.forEach((s) => s.led.color.set("#7dff9a").multiplyScalar(2));
  w.orbits.forEach((o) => { o.geometry.setDrawRange(0, Infinity); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); });
  w.spheres.forEach((s) => s.scale.setScalar(1));
  w.capsule.scale.setScalar(1); w.thumb.visible = false;
  w.elevator.cab.position.y = 0; w.scale.beam.rotation.set(0, 0, 0); w.scale.pans.forEach((p) => p.rotation.set(0, 0, 0));
  w.hills.dashes.count = 60; w.hills.pins.forEach((p) => p.scale.setScalar(1));
  w.console.dial.rotation.set(0.35, 0, 0); w.console.lights.forEach((m) => m.color.set("#ff5a5a"));
  w.platforms.forEach((p) => { p.position.set(0, -200, 0); p.scale.setScalar(1); });
  w.key.color.set("#fff0d6"); w.fill.color.set("#cfe8ff");
  cityLight(w, 0);
  const out = fn(w, f, local, cam, len);
  const fog = w.scene.fog as THREE.Fog;
  if (out.fog) { fog.color.set(out.fog[0]); fog.near = out.fog[1]; fog.far = out.fog[2]; } else { fog.near = 1000; fog.far = 3000; }
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  backdrop(ctx, env, out.bg ?? LAB);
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

// 1 · TIME RUNS DIFFERENTLY! Twilight in a toy city: Mike checks the glowing map on his phone. A signal beam shoots
// up out of it and the camera rises after its tip into the sky, ending in a flash.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["city", "mike", "phone"]);
  const at: V3 = [0, 0, 0.3], hold = tween(l, 0, 10, E.outCubic), rise = tween(l, 58, len, E.inOutCubic), up = l > 50;
  poseMike(w, f, { at, yaw: 0.35, surprise: 0.55 * tween(l, 46, 56), look: up ? v3(0.1, 3 + 30 * rise, 0.6) : v3(0.35, 0.82, 0.95), lift: 0.04 * Math.max(0, Math.sin(l / 3)) * seg(l, 48, 60) * (1 - seg(l, 60, 72)),
    arms: { right: { target: v3(0.32, 0.86 + 0.25 * tween(l, 50, 62, E.outBack), 0.82), weight: hold } } });
  holdPhone(w, f, tween(l, 8, 48, E.inOutSine));
  const ph = wp(w.phone.root), tip = ph.clone().add(v3(0, 0.02 + 46 * E.inCubic(seg(l, 52, 120)), 0));
  if (l > 52) { beamAt(w.beams[0], ph, tip, 0.06); w.beams[0].visible = true; for (let k = 0; k < 5; k++) { const y = ((l - 52) * 0.55 + k * 1.3); pulseAt(w.pulses[k], ph, ph.clone().add(v3(0, 60, 0)), y / 60, 1.1); if (wp(w.pulses[k]).y > tip.y) w.pulses[k].visible = false; } }
  cityLight(w, 0);
  w.key.color.set("#ffb98a"); w.fill.color.set("#9fa8ff");
  lightAt(w, v3(0, 0.8, 0.3), { dir: v3(-0.6, 0.45, 0.5), key: 0.7, fill: 0.7, rimA: 1.3, env: 0.8 });
  const k = tween(l, 0, 58, E.inOutSine);
  const cp: V3 = [1.5 - 0.3 * k + 1.0 * rise, 1.5 + 3.3 * rise, 5.4 - 0.5 * k + 2.2 * rise], tg: V3 = [0.15, 0.45 + 22.5 * rise, 0.35 - 0.3 * rise];
  return { cam: look(cp, tg, 46), bg: TWILIGHT, fog: ["#5a4aa8", 30, 110], wash: ["#ffffff", seg(l, 114, len)] };
};

// 2 · GPS SATELLITES. In orbit high above the curve of the Earth, a gold satellite with blue solar wings carries
// a glowing atomic clock and beams signals down; Mike floats beside it in his glass capsule. Slow orbit.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["earth", "sat0", "sat1", "sat2", "mike", "capsule", "stars"]);
  const e = w.earth.root; e.position.set(0, -34, -6); e.scale.setScalar(30); spinEarth(w, 1.2 + f / 1400, 0.2, 1.25); w.earth.clouds.rotation.y = f / 900;
  const sat = w.sats[0]; placeSat(sat, v3(0.15, 0.25, 0), 1.25, [0.1, -0.3 + 0.06 * Math.sin(l / 40), 0.05]); setClock(sat.clock, 12 + f * 0.5);
  sat.led.color.set(l % 30 < 15 ? "#7dff9a" : "#2a7a40").multiplyScalar(2);
  placeSat(w.sats[1], v3(9, 3, -20), 1.1, [0.2, 0.8 + l / 300, 0]); placeSat(w.sats[2], v3(-13, -1, -26), 1.1, [0.1, -0.6, 0.2]);
  const dish = wp(sat.dish);
  for (let k = 0; k < 4; k++) pulseAt(w.pulses[k], dish, dish.clone().add(v3(-0.5, -9, -2)), ((l * 0.018 + k * 0.25) % 1), 1.2);
  capsuleMike(w, f, [-1.2, -0.75, 1.9], 0.62, { yaw: 0.75, surprise: 0.45, joy: l > 80, look: wp(sat.clock.root) });
  lightAt(w, v3(0, 0.2, 0), { dir: v3(0.7, 0.45, 0.6), key: 1.15, fill: 0.55, env: 0.9, rimA: 1.3 });
  const k = tween(l, 0, len, E.inOutSine), a = 0.42 - 0.45 * k, R = 5.4;
  return { cam: look([Math.sin(a) * R, 0.85 + 0.2 * k, Math.cos(a) * R], [-0.35, 0.0, 0], 48), bg: SPACE, vig: 0.3, wash: ["#ffffff", 1 - seg(l, 0, 10)], labels: [
    { at: wp(sat.clock.root), text: "ATOMIC CLOCK", color: "#ffd34a", k: seg(l, 34, 44), dx: 120, dy: -260 },
  ] };
};

// 3 · TIMING = DISTANCE. A little Earth with tiny Mike on top; four satellites around it each send a pulse, and
// a sphere of distance grows round each one until they all meet at Mike. The camera descends.
const SP = [v3(-3.3, 4.0, 1.2), v3(3.0, 4.4, -1.0), v3(0.9, 4.7, 2.9), v3(-0.9, 4.3, -3.1)];
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["earth", "sat0", "sat1", "sat2", "sat3", "mike", "spheres", "orbits", "stars"]);
  w.earth.root.scale.setScalar(2); spinEarth(w, 2.6 + f / 900); w.earth.clouds.rotation.y = f / 600;
  poseMike(w, f, { at: [0, 1.99, 0], scale: 0.3, yaw: 0.3, surprise: 0.4 * tween(l, 60, 72), joy: l > 74, look: v3(2, 6, 6), arms: l > 74 ? { left: { offset: [-0.1 - 0.1 * Math.sin(l / 3), 0.42, 0.08], weight: tween(l, 74, 84, E.outBack) } } : {} });
  const me = v3(0, 2.2, 0);
  w.sats.forEach((s, k) => { placeSat(s, SP[k], 0.34); s.root.lookAt(me); setClock(s.clock, 10 + f * 0.5); s.root.updateMatrixWorld(true); });
  w.orbits.forEach((o, k) => { o.scale.setScalar(5.1); o.rotation.set(Math.PI / 2 + [0.35, -0.4, 0.1][k], [0.3, 1.2, -0.8][k], 0); });
  w.spheres.forEach((s, k) => { const d = SP[k].distanceTo(me), g = E.outCubic(seg(l, 14 + k * 7, 66 + k * 4)); s.position.copy(SP[k]); s.scale.setScalar(Math.max(0.001, d * g)); s.visible = g > 0.01; });
  for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) pulseAt(w.pulses[k * 2 + j], SP[k], me, ((l * 0.022 + k * 0.13 + j * 0.5) % 1), 0.7);
  if (l > 70) sparkle(w, f, me, 0.45, 8, 3, 0.35);
  lightAt(w, v3(0, 2, 0), { dir: v3(0.5, 0.8, 0.5), key: 1.1, fill: 0.7, env: 1.0 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([2.6 - 1.4 * k, 9.4 - 4.2 * k, 10.2 - 3.8 * k], [0, 2.6 - 0.4 * k, 0], 48), bg: SPACE, vig: 0.3, labels: [
    { at: me, text: "YOU ARE HERE", color: "#7dff9a", k: seg(l, 72, 82), dx: 170, dy: -170 },
  ] };
};

// 4 · SPEED SLOWS TIME. On a glowing lab platform a clock at rest ticks beside Mike; on the next platform a
// satellite races round a tight loop, and its own clock's second hand creeps (exaggerated). Sideways track.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["plat0", "plat1", "clock0", "sat0", "mike", "orbits"]);
  w.orbits[1].visible = w.orbits[2].visible = false;
  w.platforms[0].position.set(-1.25, 0, -0.2); w.platforms[1].position.set(1.35, 0, -0.2); w.platforms.forEach((p) => p.scale.setScalar(0.72));
  placeClock(w.clocks[0], v3(-1.25, 1.6, -0.2), 1.05, 0.12); setClock(w.clocks[0], 20 + l * 1.4);
  const c = v3(1.35, 1.6, -0.2), th = 0.6 + l * 0.17, R = 0.85, sat = w.sats[0];
  sat.wings.forEach((x) => x.scale.setScalar(0.42)); sat.clock.root.scale.setScalar(0.85);
  placeSat(sat, c.clone().add(v3(Math.cos(th) * R, Math.sin(th) * R, 0.15)), 0.62, [0, -0.12, 0.25 * Math.sin(th)]); setClock(sat.clock, 20 + l * 0.55);
  const o = w.orbits[0]; o.position.copy(c); o.scale.setScalar(R); o.rotation.set(0, 0, th - 1.6); o.geometry.setDrawRange(0, Math.floor((o.geometry.index!.count * 1.6) / TAU / 6) * 6);
  poseMike(w, f, { at: [-0.25, 0, 0.75], yaw: 0.25, surprise: 0.5 * tween(l, 24, 36), look: l < 22 ? v3(-1.25, 1.6, -0.2) : wp(sat.root), arms: { right: { target: v3(0.25, 1.15, 0.75), weight: tween(l, 26, 38, E.outBack) } } });
  lightAt(w, v3(0, 1.2, 0), { dir: v3(0.3, 0.7, 0.7), key: 1.0, fill: 0.85, env: 1.1 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.45 + 0.8 * k, 1.65, 7.6], [0.05 + 0.15 * k, 1.05, -0.2], 46), bg: LAB, labels: [
    { at: v3(-1.25, 2.15, -0.2), text: "AT REST", color: "#62e8ff", k: seg(l, 6, 16), dx: -30, dy: -170 },
    { at: c.clone().add(v3(0, 0.85, 0)), text: "MOVING", color: "#ffd34a", k: seg(l, 14, 24), dx: 30, dy: -230 },
  ] };
};

// 5 · −7 MICROSECONDS. Two big clocks side by side, started together: the satellite's falls behind the ground's;
// a ghost hand shows where it should be and a glowing arc measures the gap (exaggerated). Mike points from his
// capsule. Push in.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["clock0", "clock1", "mike", "capsule", "stars"]);
  placeClock(w.clocks[0], v3(-1.02, 1.85, 0), 1.72, 0.08); placeClock(w.clocks[1], v3(1.02, 1.85, 0), 1.72, -0.08);
  const tG = 14 + l * 0.7, lag = 7 * tween(l, 18, 96, E.inOutSine), tS = tG - lag;
  setClock(w.clocks[0], tG); setClock(w.clocks[1], tS, { ghost: secAngle(tG), arc: [secAngle(tS), secAngle(tS) + (lag / 60) * TAU] });
  const point = tween(l, 56, 68, E.outBack);
  capsuleMike(w, f, [0.1, 0.25, 1.35], 0.6, { yaw: 0.35, surprise: 0.4 * tween(l, 40, 56), look: l < 50 ? v3(-1, 1.8, 0) : v3(1, 1.8, 0), arms: { right: { target: v3(0.55, 0.95, 1.7), weight: point } } });
  lightAt(w, v3(0, 1.4, 0), { dir: v3(0.2, 0.6, 0.8), key: 0.9, fill: 0.9, env: 1.0 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0, 1.6, 8.6 - 1.0 * k], [0, 1.25, 0], 46), bg: SPACE, vig: 0.28, labels: [
    { at: v3(-1.02, 2.75, 0), text: "GROUND", color: "#62e8ff", k: seg(l, 4, 14), dx: 0, dy: -110 },
    { at: v3(1.02, 2.75, 0), text: "SATELLITE", color: "#ffd34a", k: seg(l, 10, 20), dx: 0, dy: -110 },
    { at: v3(1.02, 0.98, 0.1), text: "−7 µs A DAY", color: "#62a8ff", k: seg(l, 72, 82), dx: 0, dy: 100 },
  ] };
};

// 6 · GRAVITY CHANGES TIME. A funnel of glowing grid lines dips round a little Earth: a clock deep in the well
// ticks slowly, and Mike rides a glass elevator up out of it beside a clock that speeds up as it climbs. Crane up.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["well", "earth", "clock0", "clock1", "elevator", "mike", "stars"]);
  w.well.root.position.set(0, 0, 0);
  w.earth.root.position.set(0, -1.75, 0); w.earth.root.scale.setScalar(0.72); spinEarth(w, f / 500);
  const ex = 2.75, ez = 1.0, rise = tween(l, 8, 84, E.inOutSine), ey = w.well.depth(Math.hypot(ex, ez));
  w.elevator.root.position.set(ex, ey, ez); w.elevator.root.rotation.y = -0.35; w.elevator.cab.position.y = 2.6 * rise;
  const cab = wp(w.elevator.cab);
  poseMike(w, f, { at: [cab.x, cab.y + 0.08, cab.z], scale: 0.62, yaw: -0.2, surprise: 0.3 + 0.3 * rise, joy: l > 84, look: l < 50 ? v3(0, -1.2, 0.6) : v3(cab.x + 1, cab.y + 1.2, cab.z) });
  placeClock(w.clocks[0], v3(-0.2, -0.55, 1.15), 0.62, 0.1); setClock(w.clocks[0], 18 + l * 0.45);
  placeClock(w.clocks[1], v3(cab.x + 1.05, cab.y + 1.2, cab.z + 0.1), 0.62, -0.25); setClock(w.clocks[1], 18 + l * 0.45 + 0.55 * l * rise);
  lightAt(w, v3(1.4, 0.8, 0.5), { dir: v3(0.3, 0.7, 0.7), key: 1.0, fill: 0.8, env: 1.0 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([1.0 + 0.4 * k, 2.2 + 1.4 * k, 10.2 - 0.3 * k], [1.6 + 0.4 * k, -1.2 + 1.4 * k, 0.2], 50), bg: WELL, vig: 0.3, labels: [
    { at: v3(-0.2, -0.1, 1.15), text: "SLOWER", color: "#b58cff", k: seg(l, 12, 22) * (1 - seg(l, 74, 82)), dx: -80, dy: 260 },
    { at: v3(cab.x + 1.05, cab.y + 1.62, cab.z + 0.1), text: "FASTER", color: "#ffd34a", k: seg(l, 46, 56) * (1 - seg(l, 80, 86)), dx: -60, dy: -120 },
    { at: v3(cab.x + 1.05, cab.y + 1.62, cab.z + 0.1), text: "+45 µs A DAY", color: "#ffd34a", k: seg(l, 86, 96), dx: -260, dy: 40 },
  ] };
};

// 7 · +38 MICROSECONDS. A glowing balance scale: the slowing from speed (a blue clock) on one pan, the speeding up
// from gravity (a gold clock) on the other. Gravity wins, the gold pan sinks, and the difference lights up: +38.
// Mike points. The camera circles.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["scale", "clock0", "clock1", "mike", "plat0"]);
  w.platforms[0].position.set(0, 0, 0); w.platforms[0].scale.setScalar(1.05);
  const tip = E.outBack(seg(l, 34, 64)), wob = 0.07 * Math.sin(l / 5) * (1 - seg(l, 26, 34)), th = wob - 0.2 * tip;
  w.scale.root.position.set(0, 0, 0); w.scale.beam.rotation.z = th; w.scale.pans.forEach((p) => (p.rotation.z = -th));
  w.scale.root.updateMatrixWorld(true);
  const pL = wp(w.scale.pans[0]).add(v3(0, -0.62 + 0.03 + 0.4, 0)), pR = wp(w.scale.pans[1]).add(v3(0, -0.62 + 0.03 + 0.4, 0));
  placeClock(w.clocks[0], pL, 0.72); placeClock(w.clocks[1], pR, 0.72);
  setClock(w.clocks[0], 20 + l * 0.35); setClock(w.clocks[1], 20 + l * 0.75);
  const point = tween(l, 84, 96, E.outBack);
  poseMike(w, f, { at: [1.35, 0, 0.55], yaw: -0.55, surprise: 0.35 * tip, joy: l > 100, look: l < 84 ? pR : v3(0, 2.5, 0), arms: { left: { target: v3(1.0, 1.4, 0.35), weight: point } } });
  if (l > 96) sparkle(w, f, v3(0, 2.55, 0), 0.7, 10, 7, 0.5);
  lightAt(w, v3(0, 1.2, 0), { dir: v3(0.3, 0.7, 0.7), key: 1.0, fill: 0.85, env: 1.1 });
  const k = tween(l, 0, len, E.inOutSine), a = -0.42 + 0.55 * k, R = 6.6;
  return { cam: look([Math.sin(a) * R + 0.2, 1.75, Math.cos(a) * R], [0.2, 0.95, 0], 48), bg: LAB, labels: [
    { at: pL.clone().add(v3(0, 0.36, 0)), text: "SPEED −7", color: "#62a8ff", k: seg(l, 6, 16), dx: -60, dy: -200 },
    { at: pR.clone().add(v3(0, 0.36, 0)), text: "GRAVITY +45", color: "#ffd34a", k: seg(l, 18, 28), dx: 40, dy: -260 },
    { at: v3(0, 1.85, 0), text: "NET +38 µs A DAY", color: "#7dff9a", k: seg(l, 96, 106), dx: 0, dy: -400 },
  ] };
};

// 8 · 11 KM OF RANGE ERROR. Over rolling green hills, a light beam races along a dashed route away from the green
// "true spot" pin, where Mike stands, to a red pin far off: the drift after one day. High sweeping camera.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["hills", "mike"]);
  const H = w.hills.height, route = w.hills.route, run = tween(l, 18, 84, E.inOutSine);
  w.hills.dashes.count = Math.floor(60 * run);
  w.hills.pins.forEach((p, k) => p.scale.setScalar(1.7 * E.outBack(seg(l, k ? 70 : 4, k ? 82 : 16))));
  const head = route.getPointAt(Math.max(0.001, run)).add(v3(0, 0.25, 0)); pulseAt(w.pulses[0], head, head, 0.5, 2.4); w.pulses[0].visible = run > 0.01 && run < 0.995;
  const mx = -1.0, mz = 2.7;
  poseMike(w, f, { at: [mx, H(mx, mz), mz], yaw: 0.9, surprise: 0.7 * tween(l, 70, 82), lift: 0.05 * Math.max(0, Math.sin(l / 3)) * seg(l, 82, 96), look: l < 18 ? v3(mx + 2, H(mx, mz) + 0.5, mz + 3) : head,
    arms: { left: { target: v3(mx + 0.2, H(mx, mz) + 1.5, mz + 0.4), weight: tween(l, 76, 88, E.outBack) }, right: { target: v3(mx + 0.55, H(mx, mz) + 1.35, mz + 0.1), weight: tween(l, 76, 88, E.outBack) } } });
  lightAt(w, v3(0, 0.5, -2), { dir: v3(-0.4, 0.75, 0.55), key: 1.1, fill: 1.0 });
  const k = tween(l, 0, len, E.inOutSine), mid = route.getPointAt(0.5);
  return { cam: look([-4.4 + 1.0 * k, H(mx, mz) + 3.4 + 2.0 * k, 9.4 + 0.4 * k], [0.8 + 0.4 * k, -0.4 - 0.4 * k, -3.6 - 0.6 * k], 50), bg: SKY, fog: ["#d6eaff", 22, 75], labels: [
    { at: wp(w.hills.pins[0]).add(v3(0, 1.6, 0)), text: "TRUE SPOT", color: "#3fd06a", k: seg(l, 10, 20), dx: -170, dy: -150 },
    { at: wp(w.hills.pins[1]).add(v3(0, 1.6, 0)), text: "WAY OFF", color: "#ff4f6a", k: seg(l, 78, 88), dx: 40, dy: -130 },
    { at: mid, text: "≈ 11 KM", color: "#ffd34a", k: seg(l, 90, 100), dx: 160, dy: 110 },
  ] };
};

// 9 · EINSTEIN TO THE RESCUE. Mike, the engineer, turns the big dial on a calibration console: the satellite
// clock's lead shrinks to nothing, both rims turn from red to green, the lights go green, and the signal pulses
// arrive in a steady rhythm. Push in.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["console", "clock0", "clock1", "mike", "sat0", "plat0"]);
  w.platforms[0].position.set(0.1, 0, 0.2); w.platforms[0].scale.setScalar(1.15);
  w.console.root.position.set(0.25, 0, 0); w.console.root.rotation.set(0, -0.25, 0);
  const sync = tween(l, 14, 78, E.inOutSine), done = l > 78;
  w.console.dial.rotation.set(0.35, 0, 0); w.console.dial.rotateY(-3.2 * sync);
  w.console.root.updateMatrixWorld(true);
  const dial = wp(w.console.dial);
  poseMike(w, f, { at: [-0.65, 0, 0.75], yaw: 0.75, surprise: done ? 0 : 0.2, joy: done, look: l < 80 ? dial : v3(0.2, 2.4, -0.9), lift: done ? 0.04 * Math.max(0, Math.sin(l / 3)) : 0,
    arms: { right: { target: dial.clone().add(v3(0.03 * Math.sin(sync * 9), 0.12, 0.05)), weight: tween(l, 4, 16, E.outBack) * (1 - tween(l, 80, 92)) } } });
  const red = new THREE.Color("#ff5a5a"), green = new THREE.Color("#4dff88"), rim = "#" + red.clone().lerp(green, E.inOutSine(seg(sync, 0.75, 1))).getHexString();
  const tG = 16 + l * 0.6, lead = 9 * (1 - sync), tS = tG + lead;
  placeClock(w.clocks[0], v3(-0.75, 2.35, -1.0), 1.05, 0.15); placeClock(w.clocks[1], v3(1.15, 2.35, -1.0), 1.05, -0.15);
  setClock(w.clocks[0], tG, { rim }); setClock(w.clocks[1], tS, { rim, ghost: lead > 0.05 ? secAngle(tG) : null, arc: lead > 0.05 ? [secAngle(tG), secAngle(tG) + (lead / 60) * TAU] : null });
  w.console.lights.forEach((m, i) => m.color.set(sync > (i + 1) / 4.2 ? "#4dff88" : "#ff5a5a").multiplyScalar(2));
  const sat = w.sats[0]; sat.wings.forEach((x) => x.scale.setScalar(0.7)); placeSat(sat, v3(2.2, 3.9, -2.4), 0.48, [0.3, -0.7, 0.1]); setClock(sat.clock, tS);
  const ant = v3(0.25, 0.95, 0.05);
  for (let k = 0; k < 4; k++) pulseAt(w.pulses[k], v3(2.2, 3.6, -2.4), ant, done ? ((l * 0.03 + k * 0.25) % 1) : ((l * (0.017 + 0.011 * k) + k * 0.37) % 1), 0.8);
  if (done) sparkle(w, f, v3(0.2, 2.4, -1.0), 1.1, 12, 5, 0.5);
  lightAt(w, v3(0, 1.2, 0), { dir: v3(0.3, 0.7, 0.7), key: 1.0, fill: 0.85, env: 1.1 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.5 - 0.3 * k, 1.9, 7.0 - 0.8 * k], [-0.05, 1.2, -0.3], 48), bg: LAB, labels: [
    { at: v3(0.2, 2.95, -1.0), text: "IN SYNC!", color: "#4dff88", k: seg(l, 80, 90), dx: 0, dy: -150 },
  ] };
};

// 10 · PHYSICS IN YOUR POCKET. Dawn in the toy city: Mike hops along the glowing blue route on the street to the
// park and waves. A flash, and we pull back to the whole Earth ringed by satellites, Mike waving from his capsule.
const s10: ShotFn = (w, f, l, cam, len) => {
  const space = l >= 98;
  if (!space) {
    showOnly(w, ["city", "mike", "phone"]);
    cityLight(w, 1);
    const cv = w.city.routeCurve, u = tween(l, 4, 74, E.inOutSine), p = cv.getPointAt(Math.min(0.999, u)), t = cv.getTangentAt(Math.min(0.999, u)), arrived = l > 74;
    const hop = Math.abs(Math.sin(u * 46)) * 0.09 * (1 - seg(l, 70, 76)), yaw = arrived ? -0.25 * tween(l, 74, 86) + Math.atan2(t.x, t.z) * (1 - tween(l, 74, 86)) : Math.atan2(t.x, t.z);
    const wave = tween(l, 80, 90, E.outBack);
    poseMike(w, f, { at: [p.x, 0, p.z], yaw, lift: hop, lean: 0.12 * (1 - seg(l, 70, 76)), joy: arrived, look: arrived ? v3(p.x + 1, 1.2, p.z + 6) : undefined,
      arms: { right: { target: v3(p.x + Math.sin(yaw) * 0.42 + Math.cos(yaw) * 0.25, 0.9, p.z + Math.cos(yaw) * 0.42 - Math.sin(yaw) * 0.25), weight: 1 }, left: { offset: [-0.08 - 0.1 * Math.sin(l / 3), 0.42, 0.08], weight: wave } } });
    holdPhone(w, f, Math.min(1, u * 1.02), true, 1.2);
    w.key.color.set("#ffd9b0"); w.fill.color.set("#dfe8ff");
    lightAt(w, v3(p.x, 0.8, p.z), { dir: v3(0.7, 0.45, 0.4), key: 1.05, fill: 1.0, env: 1.0 });
    const k = tween(l, 0, 98, E.inOutSine);
    return { cam: look([Math.min(p.x + 0.6, 3.2), 2.6 + 2.0 * k, p.z + 4.4 + 1.0 * k], [p.x + 0.1, 0.7 + 0.2 * k, p.z - 0.8], 50), bg: DAWN, fog: ["#ffd9c0", 30, 110],
      wash: ["#ffffff", seg(l, 90, 98)] };
  }
  const s = l - 98;
  showOnly(w, ["earth", "sat0", "sat1", "sat2", "orbits", "mike", "capsule", "stars"]);
  w.earth.root.scale.setScalar(2.1); spinEarth(w, 0.8 + f / 500); w.earth.clouds.rotation.y = f / 400;
  w.orbits.forEach((o, k) => { o.scale.setScalar(3.3); o.rotation.set(Math.PI / 2 + [0.42, -0.3, 0.05][k], [0.2, 1.3, -0.9][k], [0.0, 0.2, -0.3][k]); o.updateMatrixWorld(true); });
  w.sats.slice(0, 3).forEach((sat, k) => { const a = f / 70 + k * 2.1, p = w.orbits[k].localToWorld(v3(Math.cos(a), Math.sin(a), 0)); placeSat(sat, p, 0.34); sat.root.lookAt(0, 0, 0); sat.root.rotateY(Math.PI); setClock(sat.clock, f * 0.5); });
  const wave = tween(s, 6, 16, E.outBack);
  capsuleMike(w, f, [1.35, 0.6, 3.1], 0.7, { yaw: -0.35, joy: true, look: v3(1, 1.2, 9), arms: { left: { offset: [-0.08 - 0.1 * Math.sin(s / 3), 0.42, 0.08], weight: wave } } });
  if (s > 20) sparkle(w, f, wp(w.mike.bulb), 0.3, 8, 17, 0.3);
  lightAt(w, v3(0.5, 0.5, 0.5), { dir: v3(0.6, 0.5, 0.7), key: 1.1, fill: 0.6, env: 0.9 });
  const k = tween(s, 0, len - 98, E.outCubic);
  return { cam: look([0.9 + 0.3 * k, 1.5 + 0.5 * k, 6.2 + 3.2 * k], [0.6, 0.6, 0], 48), bg: SPACE, vig: 0.3, wash: ["#ffffff", 1 - seg(s, 0, 10)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(gpsScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });
void (null as unknown as Name);

export const gps: Film = {
  meta: { title: "Your GPS Works Because Time Moves Differently in Space", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "mystery satellites timing speed gravity balance error fix finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
