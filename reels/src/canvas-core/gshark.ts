// A 400-YEAR-OLD SHARK? A ~43 s vertical (9:16) 3D cartoon explainer about the Greenland shark's longevity, narrated.
//
// Story in three sentences:
//   Setup:          from inside his submarine Mike watches an old Greenland shark glide past: could it live for nearly
//                   four hundred years?
//   Transformation: it grows less than a centimeter a year; the clue to its age hides in its eye lens, whose core
//                   formed before birth and can be radiocarbon dated; in 2016 the oldest shark studied came out at
//                   about 392 years, an estimate with a wide range (about 272 to 512 years).
//   Payoff:         it may take about 150 years to grow up, scientists are still studying why (slow metabolism? DNA
//                   repair?), and the same shark glides on beneath the Arctic ice: it could outlive many generations.
// The token: the same gray-brown Greenland shark (1, 2, 6, 8, 10) and its hologram (3).
//
// Honesty: the holograms, the eye model, the carbon dots, the timeline, the time-lapse and the ship panorama are
// illustrations (pills say so where it matters); 392 is an estimate with a 95% range, shown as one; the "why" is
// labelled as open questions.
//
// Clock: the narration (Kokoro, voice af_heart; films/gshark/narration.json, baked in gsharkVoice.ts) is measured
// first; every cut sits on the 100 bpm grid (a beat = 18 frames) just before its line, and each event lands on the
// word that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./gsharkVoice";
import { gsharkScore } from "./gsharkScore";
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
import { buildWorld, showOnly, SURF, type World } from "./gsharkWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 18, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 100 bpm (the brief asks ~102)
const T = VOICE.timing;
const N = 72 * BEAT;                                                             // 18 bars (1296): the voice (1249) up to the bar
const CUTS = [0, 5, 12, 17, 22, 30, 39, 46, 53, 61].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["A 400-YEAR-OLD SHARK?", "MEET THE GREENLAND SHARK", "SLOW GROWTH", "A CLUE IN ITS EYE", "RADIOCARBON DATING", "392 YEARS?", "AN ESTIMATE, NOT EXACT", "150 YEARS TO MATURITY", "WHY SO LONG?", "NATURE IS AMAZING"];
const TITLE_ACCENT = ["#7fe7ff", "#ffd34a", "#5fe39a", "#7fe7ff", "#ffb347", "#ffd34a", "#7fe7ff", "#5fe39a", "#c9a0ff", "#5fe39a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const DEEP: Sky = { top: "#1f78a0", mid: "#0e4468", low: "#061a2e" };
const LAB: Sky = { top: "#cfe6ee", mid: "#dcedf2", low: "#e6f2f5" };
const STUDIO: Sky = { top: "#071528", mid: "#0b2440", low: "#0e2e52" };
const DUSK: Sky = { top: "#0c1830", mid: "#18305a", low: "#0a1426" };
const SPACE = DEEP;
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

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number; walk?: { dist: number; moving: number } };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.visible = true;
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
/** the Greenland shark at a place, heading along `yaw` (0 = +x), swimming with its body wave */
const swim = (w: World, f: number, at: THREE.Vector3, yaw: number, scale = 1, o: { rate?: number; amp?: number; pitch?: number } = {}) => {
  const s = w.shark; s.root.visible = true; s.root.position.copy(at); s.root.rotation.set(0, yaw, o.pitch ?? 0); s.root.scale.setScalar(scale); s.set(f, { rate: o.rate ?? 0.7, amp: o.amp ?? 1 });
};
/** the submarine (nose along +x after `yaw`), Mike in its dome; he faces the camera side (+z of the sub) unless turned */
type SubOpts = { mikeYaw?: number; look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; l?: number; tilt?: number };
const subAt = (w: World, f: number, at: THREE.Vector3, yaw: number, scale = 1, o: SubOpts = {}) => {
  const S = w.sub, bob = Math.sin(f / 19) * 0.04;
  S.root.visible = true; S.root.position.copy(at).add(v3(0, bob, 0)); S.root.rotation.set(0, yaw, (o.tilt ?? 0) + Math.sin(f / 27) * 0.03); S.root.scale.setScalar(scale);
  S.prop.rotation.x = f * 0.35; S.beams.forEach((b) => b.scale.set(0.55, 0.8, 0.8)); S.root.updateMatrixWorld(true);
  const seat = S.root.localToWorld(S.seat.clone()), ms = 0.42 * scale;
  const ball = seat.clone().add(v3(0, 0.52 * ms, 0));
  poseMike(w, f, { at: [seat.x, seat.y, seat.z], scale: ms, yaw: yaw + (o.mikeYaw ?? 0), look: o.look, joy: o.joy, surprise: o.surprise,
    arms: o.wave ? { right: { target: wave(ball, o.l ?? f, ms), weight: o.wave } } : {} });
  w.mike.shadow.visible = false;
};
const water = (w: World, f: number, o: { near?: number; far?: number; color?: string; snowZ?: number } = {}) => {
  const O = w.ocean; O.root.visible = true; O.root.position.set(0, 0, o.snowZ ?? 0);
  const P = O.snow.userData.period as number; O.snow.position.y = -((f * 0.004) % P); O.snow.position.x = Math.sin(f / 90) * 0.2;
  O.surfMat.uniforms.uT.value = f * 0.0012; O.beamMat.uniforms.uK.value = 0.3 + 0.06 * Math.sin(f / 23);
  O.beams.forEach((b, i) => { b.rotation.z = 0.12 + Math.sin(f / 60 + i) * 0.04 + (i % 2 ? 0.05 : -0.05); });
  w.fog.color.set(o.color ?? "#0e4468"); w.fog.near = o.near ?? 4; w.fog.far = o.far ?? 26;
};

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; shake?: number; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "gsharkWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "gsharkCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const P = w.props;
  for (const o of [w.shark.root, w.sub.root, w.ocean.root, w.cabin.root, w.clock.root, w.studio.root, w.measure.root, w.eye.root, w.eye.holo, w.lab.root, w.glass.root, w.pano.root, w.calendar.root, w.dna.root, w.timeline.root, P.magnifier]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.shark.set(0); w.sub.beams.forEach((b) => b.visible = true);
  w.eye.core.visible = true; w.eye.holo.visible = false; w.eye.core.scale.setScalar(1);
  w.timeline.band.scale.set(1, 1, 1); w.calendar.page.rotation.set(0, 0, 0);
  w.measure.inc.scale.setScalar(1); w.measure.incBar.scale.setScalar(1);
  w.fog.near = 200; w.fog.far = 400; w.fog.color.set("#0e4468");
  for (const m of P.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 400; cam.near = 0.05;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  const sh = out.shake ?? 0, cs = sh ? { ...out.cam, pos: [out.cam.pos[0] + Math.sin(f * 2.3) * 0.02 * sh, out.cam.pos[1] + Math.sin(f * 3.1 + 1) * 0.015 * sh, out.cam.pos[2]] as V3 } : out.cam;
  place(cam, { ...cs, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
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

// 1 · A 400-YEAR-OLD SHARK? Inside the submarine: Mike stands before a huge round window; outside, an old Greenland
// shark glides slowly past in the dark Arctic water; a hologram clock spins behind him. On "four hundred" he turns to
// us, astonished. Quick push in.
const M1: V3 = [0.05, 0, 0.35];
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "cabin", "clock", "shark", "ocean", "sparkles"]);
  water(w, f, { near: 6, far: 22, snowZ: -13 });
  const sx = 2.6 - 0.05 * l; swim(w, f, v3(sx, 1.55, -4.2), Math.PI, 1.0, { rate: 0.6 });
  const C = w.clock; C.root.position.set(0.85, 2.45, -0.9); C.root.scale.setScalar(0.55); C.root.rotation.set(0, 0.25, 0);
  C.minute.rotation.z = -f * 0.22; C.hour.rotation.z = -f * 0.02;
  const turn = tween(l, AT(54, 0), AT(62, 0), E.inOutSine), gasp = seg(l, AT(60, 0), AT(66, 0));
  const ball = ballAt(f, M1, false, 1);
  poseMike(w, f, { at: M1, yaw: -2.6 * (1 - turn), look: turn < 0.5 ? v3(sx, 1.6, -4.2) : v3(0, 1.0, 4), surprise: gasp, lift: 0.05 * gasp * (1 - seg(l, AT(72, 0) + 6, AT(72, 0) + 12)),
    arms: gasp > 0 ? { left: { target: ball.clone().add(v3(-0.3, 0.25, 0.25)), weight: gasp }, right: { target: ball.clone().add(v3(0.3, 0.25, 0.25)), weight: gasp } } : {} });
  if (l > AT(60, 0)) sparkle(w, f, v3(0.85, 2.45, -0.85), 0.45, 8, 3, 0.35);
  lightAt(w, v3(0, 0.8, 0), { from: v3(3, 5, 6), fill: 0.9, rimA: 1.6 });
  const t = tween(l, 0, len, E.inOutCubic);
  return { cam: look([0.1, 1.5 - 0.3 * t, 5.6 - 1.9 * t], [0.0, 1.2 - 0.3 * t, 0], 46), bg: DEEP, vig: 0.35,
    pills: [TOP(l, "ARCTIC WATERS", "#7fe7ff", 8)] };
};

// 2 · MEET THE GREENLAND SHARK. Open Arctic water: the big, slow, gray-brown shark (rounded snout, small eyes, two small
// dorsal fins, no spines) glides past; Mike follows in his little teal submarine. Wide tracking shot.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "shark", "ocean", "sparkles"]);
  water(w, f, { near: 4, far: 20 });
  const sx = -0.6 + 0.006 * l, S = v3(sx, 0.2, 0);
  swim(w, f, S, 0, 1.0, { rate: 0.55 });
  subAt(w, f, v3(sx - 1.45, 1.45, -1.6), 0.12, 0.7, { mikeYaw: 0.6, look: S.clone().add(v3(1.0, 0, 0)), joy: l > AT(129, 1) + 6, surprise: 0.4 * seg(l, AT(118, 1), AT(118, 1) + 6) });
  lightAt(w, S, { from: S.clone().add(v3(2, 7, 5)), fill: 0.9, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([sx + 0.2 - 0.3 * t, 1.0, 5.6], [sx - 0.5, 0.55, 0], 46), bg: DEEP, vig: 0.32, labels: [
    { at: S.clone().add(v3(0.95, 0.25, 0.2)), text: "GREENLAND SHARK", color: "#ffd34a", k: seg(l, AT(118, 1), AT(118, 1) + 8), dx: -190, dy: -300 },
    { at: S.clone().add(v3(-0.07, 0.42, 0)), text: "SMALL FINS, NO SPINES", color: "#7fe7ff", k: seg(l, AT(153, 1), AT(153, 1) + 8) * (1 - seg(l, AT(192, 1), AT(196, 1))), dx: -140, dy: 260 },
  ], pills: [TOP(l, "ICY ARCTIC & NORTH ATLANTIC", "#7fe7ff", AT(181, 1))] };
};

// 3 · SLOW GROWTH. A dark hologram stage: two shark holograms, one a whisker longer; a tiny gold increment glows
// beside an unmarked ruler ("less than one centimeter"). Mike compares them. Slow lateral dolly.
const M3: V3 = [-0.85, 0.14, 1.1];
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "measure", "sparkles"]);
  const Ms = w.measure; Ms.root.position.set(0.15, 0.14, -0.1); Ms.a.set(f, { rate: 0.4, amp: 0.25 }); Ms.b.set(f, { rate: 0.4, amp: 0.25 });
  const glow = seg(l, AT(263, 2), AT(263, 2) + 8), pulse = 1 + 0.35 * glow * (0.5 + 0.5 * Math.sin(l / 3));
  Ms.inc.scale.setScalar(Math.max(0.001, glow * pulse)); Ms.incBar.scale.setScalar(Math.max(0.001, glow * pulse));
  if (glow > 0) sparkle(w, f, Ms.root.localToWorld(Ms.inc.position.clone()), 0.18, 6, 5, 0.25);
  poseMike(w, f, { at: M3, yaw: 1.0, look: l < AT(255, 2) ? v3(0.15, 1.3, 0) : Ms.root.localToWorld(Ms.inc.position.clone()), surprise: 0.4 * seg(l, AT(270, 2), AT(270, 2) + 6), joy: l > AT(292, 2),
    arms: { right: { target: reach(ballAt(f, M3), Ms.root.localToWorld(Ms.incBar.position.clone()), 0.5), weight: tween(l, AT(263, 2), AT(263, 2) + 8, E.outBack) } } });
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 5), fill: 0.7, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), x = -0.7 + 0.55 * t;
  const incW = Ms.root.localToWorld(Ms.inc.position.clone());
  return { cam: look([x, 1.75, 4.8], [x * 0.5 + 0.05, 1.05, 0], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: incW, text: "< 1 CM A YEAR", color: "#ffd34a", k: glow, dx: 60, dy: 150 },
  ], pills: [TOP(l, "HOLOGRAM · ILLUSTRATION", "#7fe7ff", 6)] };
};

// 4 · A CLUE IN ITS EYE. An educational acrylic model of a shark eye on a stand; Mike peers through a magnifying lens.
// Inside sits the lens, its layers around a golden core; on "eyes" the core lifts out and becomes a hologram. Macro zoom.
const M4: V3 = [-0.8, 0, 0.35], EYE = v3(0.3, 0, -0.1);
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "eye", "magnifier", "sparkles"]);
  const Y = w.eye; Y.root.position.copy(EYE); Y.ball.rotation.set(0, -0.25, 0);
  const lens = Y.core.parent!, lift = tween(l, AT(379, 3), AT(379, 3) + 14, E.outBack);
  Y.root.updateMatrixWorld(true);
  const coreW = lens.localToWorld(v3(0, 0, 0));
  Y.core.scale.setScalar(1 + 0.4 * seg(l, AT(340, 3), AT(340, 3) + 6) * (0.6 + 0.4 * Math.sin(l / 2.5)));
  if (lift > 0) { Y.holo.visible = true; const to = v3(0.3, 2.3, 0.6); Y.holo.position.copy(Y.root.worldToLocal(coreW.clone().lerp(to, Math.min(1, lift)))); Y.holo.scale.setScalar(Math.max(0.001, 0.3 + 0.4 * lift)); Y.holo.rotation.set(0.3, l * 0.04, 0);
    Y.holoRings.forEach((h, i) => { h.rotation.set(Math.PI / 2 + i * 0.5, l * 0.02 * (i + 1), 0); }); Y.core.visible = lift < 0.2; }
  const hand = v3(-0.35, 1.25, 0.5), ball = ballAt(f, M4);
  const M = w.props.magnifier; M.position.copy(hand).add(v3(0, -0.06, 0)); M.rotation.set(0, Math.PI / 2 - 0.5, -0.25); M.scale.setScalar(0.9);
  poseMike(w, f, { at: M4, yaw: 0.85, look: lift > 0.3 ? v3(0.3, 2.3, 0.6) : coreW, surprise: 0.45 * seg(l, AT(379, 3), AT(379, 3) + 6), joy: false,
    arms: { right: { target: hand, weight: tween(l, 0, 8, E.outBack) } } });
  void ball;
  if (lift > 0.2) sparkle(w, f, v3(0.3, 2.3, 0.6), 0.35, 8, 7, 0.3);
  lightAt(w, v3(0.3, 1.4, 0), { from: v3(3, 6, 5), fill: 0.8, rimA: 1.5 });
  const z = tween(l, 0, len, E.inOutCubic);
  return { cam: look([0.0 + 0.1 * z, 1.6 + 0.1 * z, 5.0 - 1.0 * z], [-0.15, 1.3 + 0.25 * lift, 0], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: coreW, text: "EYE LENS", color: "#7fe7ff", k: seg(l, AT(351, 3), AT(351, 3) + 6) * (1 - seg(l, AT(379, 3), AT(379, 3) + 4)), dx: 150, dy: 170 },
    { at: v3(0.3, 2.3, 0.6), text: "LENS CORE", color: "#ffd34a", k: seg(l, AT(388, 3), AT(388, 3) + 6), dx: 40, dy: 190 },
  ], pills: [TOP(l, "EDUCATIONAL MODEL", "#7fe7ff", 6)] };
};

// 5 · RADIOCARBON DATING. A bright research lab: a sealed vial holds the glowing lens-core sample; Mike examines it, then
// a display of abstract carbon dots pulses. Rack focus: sample, then display.
const M5: V3 = [-1.65, 0, 0.2];
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "sparkles"]);
  const Lb = w.lab, vialW = wp(Lb.vial).add(v3(0, 0.2, 0)), scr = wp(Lb.screen);
  (Lb.glow.material as THREE.MeshBasicMaterial).opacity = 0.4 + 0.15 * Math.sin(f / 4);
  const dated = seg(l, AT(494, 4), AT(494, 4) + 10), m4 = new THREE.Matrix4(), col = new THREE.Color();
  Lb.seeds.forEach((sd, k) => { const i = k % 9, j = Math.floor(k / 9), gold = sd < 0.22 && dated > 0, ph = Math.sin(f / 6 + sd * 20);
    const s = gold ? 1 + 0.5 * dated * (0.5 + 0.5 * ph) : 0.8 + 0.15 * ph; m4.compose(v3(-0.56 + i * 0.14, -0.35 + j * 0.14, 0.07), new THREE.Quaternion(), v3(s, s, s)); Lb.dots.setMatrixAt(k, m4);
    Lb.dots.setColorAt(k, gold ? col.set("#ffd34a") : col.set("#62d8ff").multiplyScalar(0.7 + 0.3 * ph)); });
  Lb.dots.instanceMatrix.needsUpdate = true; if (Lb.dots.instanceColor) Lb.dots.instanceColor.needsUpdate = true;
  const toScreen = tween(l, AT(476, 4), AT(500, 4), E.inOutCubic);
  poseMike(w, f, { at: M5, yaw: 1.25 - 0.3 * toScreen, look: toScreen < 0.5 ? vialW : scr, surprise: 0.35 * seg(l, AT(494, 4), AT(494, 4) + 6), joy: l > AT(519, 4),
    arms: { right: { target: reach(ballAt(f, M5), vialW, 0.5), weight: tween(l, 8, 18, E.outBack) * (1 - toScreen) } } });
  if (dated > 0) sparkle(w, f, scr, 0.7, 8, 9, 0.3);
  lightAt(w, v3(0, 1.2, 0), { from: v3(3, 7, 6), fill: 1.2, key: 0.9 });
  const p0 = v3(-0.75, 1.3, 2.5), p1 = v3(-0.25, 1.65, 3.6), t0 = vialW.clone().add(v3(-0.45, -0.05, 0)), t1 = scr.clone().add(v3(-0.6, -0.3, 0));
  return { cam: look(p0.lerp(p1, toScreen).toArray() as V3, t0.lerp(t1, toScreen).toArray() as V3, 46), bg: LAB, vig: 0.22, exposure: 1.0, labels: [
    { at: vialW, text: "SEALED LENS SAMPLE", color: "#ffb347", k: seg(l, AT(425, 4), AT(425, 4) + 8) * (1 - seg(l, AT(476, 4), AT(480, 4))), dx: -60, dy: -250 },
    { at: scr.clone().add(v3(0.3, 0.45, 0)), text: "CARBON-14 CLUES", color: "#ffd34a", k: dated, dx: -60, dy: -200 },
  ], pills: [TOP(l, "PROTEINS FORMED BEFORE BIRTH", "#ffb347", AT(454, 4), AT(494, 4) - 4, 30)] };
};

// 6 · 392 YEARS? A giant golden hourglass and a five-metre shark; behind them a panorama where a tall sailing ship, a
// steamship and a modern ship pass by in turn (four centuries). Slow orbit.
const M6: V3 = [0.6, 0, 2.7];
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "glass", "pano", "shark", "sparkles", "rings"]);
  const G = w.glass; G.root.position.set(-1.25, 0.14, -0.4); G.root.scale.setScalar(2.1);
  const run = seg(l, 0, len), topK = 1 - 0.75 * run;
  G.top.scale.set(topK ** 0.5, Math.max(0.02, topK), topK ** 0.5); G.bottom.scale.set(1, 0.3 + 0.7 * run, 1);
  G.stream.position.set(0, 0.42, 0); G.stream.scale.set(1, 0.42, 1);
  const SH = v3(0.85, 1.45, -0.3); swim(w, f, SH, -0.12, 1.0, { rate: 0.45, amp: 0.6 });
  const Pn = w.pano; Pn.root.position.set(0, 0, 0.5);
  Pn.ships.forEach((s, k) => { const u = seg(l, k * 40, k * 40 + 80), a = Math.PI * (1.28 - 0.56 * u); s.visible = u > 0 && u < 1;
    s.position.set(Math.sin(a) * 8.7, 2.06 - 0.02, Math.cos(a) * 8.7); s.rotation.set(0, a + Math.PI, 0); s.scale.setScalar(0.9); });
  const big = seg(l, AT(655, 5), AT(655, 5) + 8);
  ringsAt(w, l, { at: v3(-1.25, 1.4, -0.4), q: new THREE.Quaternion(), starts: [AT(655, 5), AT(655, 5) + 6, AT(674, 5)], speed: 0.06, life: 20, color: "#ffd36a", opacity: 0.55 });
  if (l > AT(655, 5)) sparkle(w, f, v3(-1.25, 1.5, -0.4), 1.0, 12, 11, 0.4);
  poseMike(w, f, { at: M6, yaw: -0.2, look: l < AT(630, 5) ? SH : v3(0, 1.2, 5), surprise: 0.5 * big, joy: l > AT(689, 5) - 6, lift: 0.05 * Math.max(0, Math.sin((l - AT(674, 5)) / 3.5)) * seg(l, AT(674, 5), AT(674, 5) + 4) * (1 - seg(l, AT(674, 5) + 22, AT(674, 5) + 28)) });
  lightAt(w, v3(0, 1.2, 0), { from: v3(4, 7, 6), fill: 0.85, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.32 + 0.6 * t, R = 6.0;
  return { cam: look([Math.sin(a) * R, 1.85, Math.cos(a) * R], [-0.1, 1.35, 0], 46), bg: DUSK, vig: 0.3, labels: [
    { at: SH.clone().add(v3(0.9, 0.3, 0)), text: "OLDEST: ABOUT 5 M LONG", color: "#7fe7ff", k: seg(l, AT(598, 5), AT(598, 5) + 8) * (1 - seg(l, AT(655, 5) - 6, AT(655, 5))), dx: -330, dy: -250 },
  ], pills: [TOP(l, "2016 STUDY · ESTIMATE", "#7fe7ff", AT(550, 5), AT(655, 5) - 4), { x: 0.5, y: 0.255, text: "ABOUT 392 YEARS OLD", color: "#ffd34a", k: big, px: 44 }] };
};

// 7 · AN ESTIMATE, NOT EXACT. A blank timeline: a glowing marker for the best estimate and a wide, translucent band of
// uncertainty that opens around it; Mike points. Gentle side pan.
const M7: V3 = [-0.9, 0.14, 1.2];
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "timeline", "sparkles"]);
  const T7 = w.timeline; T7.root.position.set(0.2, 1.45, -0.2);
  const open = tween(l, AT(764, 6), AT(764, 6) + 16, E.outCubic), wB = 0.05 + 1.15 * open;
  T7.band.scale.set(wB, 1, 1); T7.bandEdge.forEach((e, i) => { e.position.x = (i ? 1 : -1) * 0.5 * wB; e.visible = open > 0.02; });
  T7.marker.scale.setScalar(Math.max(0.001, tween(l, AT(737, 6) - 4, AT(737, 6) + 6, E.outBack))); T7.marker.position.y = 0.02 * Math.sin(l / 6);
  const mk = T7.root.localToWorld(v3(0, 0.48, 0));
  poseMike(w, f, { at: M7, yaw: 1.05, look: mk, joy: l > AT(797, 6), surprise: 0.3 * seg(l, AT(805, 6), AT(805, 6) + 6),
    arms: { right: { target: reach(ballAt(f, M7), mk, 0.55), weight: tween(l, AT(737, 6) - 6, AT(737, 6) + 4, E.outBack) } } });
  if (l > AT(805, 6)) sparkle(w, f, mk, 0.6, 8, 13, 0.3);
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 5), fill: 0.7, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), x = -0.8 + 0.8 * t;
  return { cam: look([x, 1.75, 4.9], [x * 0.5 + 0.05, 1.15, 0], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: mk, text: "BEST ESTIMATE", color: "#ffd34a", k: seg(l, AT(737, 6), AT(737, 6) + 8), dx: 0, dy: -190 },
    { at: T7.root.localToWorld(v3(0.5 * wB, -0.17, 0)), text: "LIKELY RANGE", color: "#7fe7ff", k: seg(l, AT(773, 6), AT(773, 6) + 8), dx: -40, dy: 170 },
  ], pills: [TOP(l, "ABOUT 272 TO 512 YEARS", "#7fe7ff", AT(773, 6), 9999, 32)] };
};

// 8 · 150 YEARS TO MATURITY. A time-lapse in cold, deep water: a small Greenland shark slowly grows into an adult while a
// symbolic calendar beside Mike's submarine flips its blank pages faster and faster. Gradual pullback.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "shark", "ocean", "calendar", "sparkles"]);
  water(w, f, { near: 4, far: 22 });
  const grow = E.inOutSine(seg(l, 6, len - 14)), sc = 0.3 + 0.7 * grow, S = v3(0.55, 0.25, 0);
  swim(w, f, S, 0.15, sc, { rate: 0.8 - 0.3 * grow });
  subAt(w, f, v3(-1.15, 1.45, 0.3), 0.35, 0.6, { mikeYaw: 0.25, look: S, joy: l > AT(930, 7) });
  const Cl = w.calendar; Cl.root.position.set(-0.45, 2.15, 0.9); Cl.root.rotation.set(0, 0.15, 0.05); Cl.root.scale.setScalar(0.85);
  let ph = 0; for (let i = 0; i < l; i++) ph += 0.05 + 0.12 * seg(i, 10, 80);
  Cl.page.rotation.x = -Math.PI * Math.min(1, (ph % 1) * 1.3);
  lightAt(w, S, { from: S.clone().add(v3(2, 7, 5)), fill: 0.9, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1 - 0.3 * t, 1.25 + 0.25 * t, 3.9 + 2.6 * t], [-0.15, 1.05, 0], 46), bg: DEEP, vig: 0.32, labels: [
    { at: S.clone().add(v3(0.3 * sc, 0.32 * sc, 0)), text: grow < 0.6 ? "YOUNG SHARK" : "ADULT", color: grow < 0.6 ? "#7fe7ff" : "#5fe39a", k: seg(l, 10, 18) * (1 - seg(l, 50, 56)) + seg(l, AT(930, 7) - 4, AT(930, 7) + 4), dx: 60, dy: -200 },
  ], pills: [TOP(l, "TIME-LAPSE · ILLUSTRATION", "#7fe7ff", 6, AT(870, 7) - 4), TOP(l, "ABOUT 150 YEARS TO ADULTHOOD", "#5fe39a", AT(870, 7), 9999, 30)] };
};

// 9 · WHY SO LONG? A hologram cell: slow energy particles drift, a DNA double helix turns and one rung glows as it is
// mended, and a question-shaped light hangs above: an open question. Macro orbit.
const M9: V3 = [-0.9, 0.14, 1.3];
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "dna", "sparkles"]);
  const D = w.dna; D.root.position.set(0.35, 0.14, -0.25); D.helix.position.set(0, 0.0, 0); D.helix.rotation.y = l * 0.012;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), slow = 1 - 0.6 * seg(l, AT(1003, 8), AT(1014, 8) + 10);
  let tau = 0; for (let i = 0; i < l; i++) tau += 1 - 0.6 * seg(i, AT(1003, 8), AT(1014, 8) + 10);
  D.seeds.forEach(([a, b, c, d], i) => { const r0 = 0.5 + 0.55 * a, ang = c * TAU + tau * (0.01 + 0.012 * d), y = 0.2 + 1.6 * b + 0.08 * Math.sin(tau * 0.03 + i);
    const s = 0.7 + 0.5 * Math.sin(tau * 0.05 + i); m4.compose(v3(Math.cos(ang) * r0, y, Math.sin(ang) * r0), q, v3(s, s, s)); D.energy.setMatrixAt(i, m4); });
  D.energy.instanceMatrix.needsUpdate = true; (D.energy.material as THREE.MeshBasicMaterial).opacity = 0.45 + 0.4 * slow;
  const fix = seg(l, AT(1065, 8), AT(1065, 8) + 8); (D.repair.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.1 + 2.2 * fix * (0.5 + 0.5 * Math.sin(l / 2.5));
  D.question.position.set(0.6, 2.3 + 0.05 * Math.sin(l / 9), 0.3); D.question.rotation.y = Math.sin(l / 25) * 0.3; D.question.scale.setScalar(Math.max(0.001, tween(l, 6, 18, E.outBack)));
  const repairW = D.repair.getWorldPosition(v3(0, 0, 0));
  poseMike(w, f, { at: M9, yaw: 0.95, look: l < AT(1052, 8) ? v3(0.35, 1.0, -0.25) : repairW, joy: l > AT(1078, 8), surprise: 0.3 * seg(l, AT(1052, 8), AT(1052, 8) + 6) });
  if (fix > 0) sparkle(w, f, repairW, 0.3, 6, 17, 0.25);
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 5), fill: 0.7, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), a = 0.42 - 0.6 * t, R = 4.7;
  return { cam: look([0.0 + Math.sin(a) * R, 1.6, Math.cos(a) * R], [-0.15, 1.25, 0.1], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: v3(0.35 - 0.6, 0.6, -0.25), text: "SLOW METABOLISM?", color: "#ffd34a", k: seg(l, AT(1003, 8), AT(1003, 8) + 8), dx: -60, dy: -330 },
    { at: repairW, text: "DNA REPAIR?", color: "#5fe39a", k: seg(l, AT(1052, 8), AT(1052, 8) + 8), dx: 110, dy: -200 },
  ], pills: [TOP(l, "STILL BEING STUDIED", "#c9a0ff", 6)] };
};

// 10 · NATURE IS AMAZING. Sunbeams through blue water under the Arctic ice: the same shark glides peacefully beneath an
// ice floe; Mike waves from his submarine on "Follow". Slow crane back to the wide ocean.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "shark", "floes", "sparkles"]);
  water(w, f, { near: 5, far: 30, color: "#1a6a92" });
  const sx = -1.3 + 0.0075 * l, S = v3(sx, SURF - 2.3, -0.6);
  swim(w, f, S, 0.05, 1.0, { rate: 0.5, pitch: 0.03 });
  const wv = tween(l, AT(1193, 9) - 4, AT(1193, 9) + 6, E.outBack) * (1 - tween(l, len - 20, len - 8, E.inOutSine));
  subAt(w, f, v3(-1.0, SURF - 3.3, 1.2), -0.25, 0.8, { mikeYaw: 0.3, look: l < AT(1159, 9) ? S : v3(0, SURF - 2.5, 8), joy: l > AT(1159, 9), wave: wv, l });
  sparkle(w, f, v3(0, SURF - 0.6, -2), 2.4, 14, 19, 0.5 * seg(l, 60, 90));
  lightAt(w, S, { from: S.clone().add(v3(1, 8, 4)), fill: 1.0, rimA: 1.4 });
  const z = tween(l, 20, len - 6, E.inOutCubic), p0 = v3(0.1, SURF - 2.2, 4.4), p1 = v3(0.4, SURF - 4.6, 11.5), t0 = v3(-0.3, SURF - 2.6, 0), t1 = v3(0, SURF - 1.2, -2);
  return { cam: look(p0.lerp(p1, z).toArray() as V3, t0.lerp(t1, z).toArray() as V3, 46), bg: DEEP, vig: 0.28, exposure: 1.05,
    pills: [TOP(l, "COULD OUTLIVE MANY GENERATIONS", "#5fe39a", 8, AT(1193, 9) - 6, 30)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = gsharkScore(), MUSIC = filmAudio(SCORE, N / FPS);
// soft, non-diegetic accents only
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 60, kind: "chime", variant: "glint", label: "four hundred years" },
  { frame: 118, kind: "chime", variant: "sparkle", label: "meet the Greenland shark" },
  { frame: 380, kind: "chime", variant: "glint", label: "the lens core lifts" },
  { frame: 540, kind: "whoosh", variant: "soft", label: "into the 2016 study" },
  { frame: 655, kind: "chime", variant: "sparkle", label: "three hundred ninety-two" },
  { frame: 1193, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const gshark: Film = {
  meta: { title: "The Shark That Can Live for 400 Years!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "arctic meet clue lab discovery estimate grow why finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
