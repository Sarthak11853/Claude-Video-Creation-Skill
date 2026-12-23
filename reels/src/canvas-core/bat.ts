// INDIA'S GOLDEN BAT! A ~41 s vertical (9:16) 3D cartoon explainer about the Nellai golden leaf-nosed bat, Hipposideros
// bicolor prabajemilarum, a proposed new subspecies described by researchers from Sarah Tucker College (Jemila et al.,
// published 14 December 2026) from a specimen collected in Tirunelveli district, Tamil Nadu, on 4 August 2024; narrated.
//
// Story in three sentences:
//   Setup:          a golden bat roosting in an Indian stone temple: researchers from Sarah Tucker College found it in
//                   Tamil Nadu and call it the Nellai golden leaf-nosed bat.
//   Transformation: Mike studies what sets it apart: extra leaf-like flaps on its nose, wings about 27 cm across (the
//                   one specimen), golden-brown fur and 12 ridges on each ear, and a DNA barcode about 4 % different
//                   from its closest relatives in Southeast Asia.
//   Payoff:         so it is proposed as a new subspecies, not a whole new species; India's wildlife still holds so many
//                   secrets: what else is out there?
// The token: the golden bat itself (1, 3-6, 8-10) and the gold of Tamil Nadu (2), of its DNA stripes (7) and branch (8).
//
// Honesty: every image is an artist's impression; the bat is an illustrative leaf-nosed bat built from the reported
// traits, not a specimen reconstruction; the temple is fictional and no roost location is shown; the measurements
// belong to the one reference specimen; the 4 % is one DNA region (COI barcode), not the whole genome; the DNA stripes
// are abstract; the classification is a proposal that further study may refine. Nobody touches or disturbs a bat.
//
// Clock: the narration (Kokoro, voice af_heart; films/bat/narration.json, baked in batVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./batVoice";
import { batScore } from "./batScore";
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
import { buildWorld, showOnly, mapXY, type World, type Bat } from "./batWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 72 * BEAT;                                                             // the voice (1194) up to the beat: 1224
const CUTS = [0, 7, 14, 19, 28, 34, 41, 50, 58, 63].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["INDIA'S GOLDEN BAT!", "TAMIL NADU, INDIA", "NELLAI GOLDEN LEAF-NOSED BAT", "A LEAF-SHAPED NOSE", "A 27 CM WINGSPAN", "UNUSUAL EAR RIDGES", "DNA CLUES", "A PROPOSED SUBSPECIES", "INDIA'S HIDDEN BIODIVERSITY", "WHAT ELSE IS OUT THERE?"];
const TITLE_ACCENT = ["#ffc94a", "#5fe3c0", "#ffc94a", "#ff9ab0", "#ffd34a", "#ffb347", "#7fe7ff", "#c9a7ff", "#7fe39a", "#ffc94a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];
// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const SPACE: Sky = { top: "#03050d", mid: "#08102a", low: "#0f1638" };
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
const NOTE = ["ARTIST'S IMPRESSION · FICTIONAL TEMPLE", "ARTIST'S IMPRESSION · SIMPLIFIED MAP", "ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION · ILLUSTRATIVE ANATOMY",
  "ARTIST'S IMPRESSION · ONE SPECIMEN MEASURED", "ARTIST'S IMPRESSION · ILLUSTRATIVE ANATOMY", "ILLUSTRATIVE DNA STRIPES · NOT REAL SEQUENCE DATA", "ARTIST'S IMPRESSION · A PROPOSAL, STILL BEING STUDIED",
  "ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#7fe7ff", k: seg(l, 4, 10), px: 22 });
const NIGHT: Sky = { top: "#060d24", mid: "#13234a", low: "#2a3462" };
const STUDIO: Sky = { top: "#0e1a2c", mid: "#16243a", low: "#0c1626" };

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
const lerpSky = (a: Sky, b: Sky, k: number): Sky => { const c = (x: string, y: string) => "#" + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString(); return { top: c(a.top!, b.top!), mid: c(a.mid!, b.mid!), low: c(a.low!, b.low!) }; };
const wp = (o: THREE.Object3D) => o.getWorldPosition(v3(0, 0, 0));

const DUSK: Sky = { top: "#231a52", mid: "#7a3f78", low: "#ff9a62" };
const ROOST: Sky = { top: "#120c0a", mid: "#24170f", low: "#3a2617" };
const LAB: Sky = { top: "#0e1a2c", mid: "#1a2240", low: "#2a1f3e" };
// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "batWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "batCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  for (const o of [w.bat.root, w.bat2.root, ...w.flock.map((b) => b.root), w.temple.root, w.temple.ceiling, w.map.root, w.obs.root, w.helix.root, w.codes.root, w.tree.root, w.ruler.root, w.ghats.root, w.sunDisc, w.props.dust]) {
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0, "XYZ"); o.quaternion.identity(); o.scale.setScalar(1); }
  for (const b of [w.bat, w.bat2, ...w.flock]) b.set({ open: 0 });
  w.obs.projector.position.set(0.62, 0.06, 0); w.obs.projector.visible = false;
  w.map.tnMat.emissiveIntensity = 0.7; (w.map.glow.material as THREE.MeshBasicMaterial).opacity = 0;
  w.helix.set(0, 1); w.codes.set(1, 0, 0); w.tree.set(1); w.ruler.set(1, 1);
  w.key.color.set("#ffe2b0"); w.fog.near = 300; w.fog.far = 600; w.fog.color.set("#3a2a50");
  for (const m of w.props.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 900; cam.near = 0.02;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  sky(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.3, "#000006");
  if (out.labels) labels(ctx, env, cam, out.labels);
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// ---------------------------------------------------------------- shot helpers
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const FEET = v3(0, -0.01, -0.48);
/** a bat hanging by its feet from `at` (upside down), turned by yaw, swaying gently, head lifted to look around */
const hang = (b: Bat, at: THREE.Vector3, yaw: number, s: number, f: number, seed = 0, o: { pitch?: number; look?: number } = {}) => {
  const sw = Math.sin(f / 23 + seed) * 0.05;
  b.root.position.set(0, 0, 0); b.root.rotation.set(Math.PI / 2 + sw * 0.4, yaw + sw, 0, "YXZ"); b.root.scale.setScalar(s); b.root.updateMatrixWorld(true);
  const ft = b.body.localToWorld(FEET.clone()); b.root.position.copy(at).sub(ft);
  b.set({ open: 0, headPitch: o.pitch ?? 0.85, headYaw: (o.look ?? 0) + Math.sin(f / 31 + seed) * 0.12, ear: 0.5 + 0.5 * Math.sin(f / 9 + seed), blink: blinkAt(f, 3 + seed) });
  b.root.updateMatrixWorld(true);
};
/** a bat in flight: heading (yaw), flapping with phase ph */
const fly = (b: Bat, pos: THREE.Vector3, heading: number, s: number, ph: number, bank = 0, pitch = -0.05) => {
  b.root.position.copy(pos); b.root.rotation.set(pitch, heading, bank, "YXZ"); b.root.scale.setScalar(s);
  b.set({ open: 1, flap: Math.sin(ph) * 0.7, tuck: Math.max(0, Math.cos(ph)) * 0.55, headPitch: -0.15, ear: 0.3 }); b.root.updateMatrixWorld(true);
};
const faceDir = (b: Bat) => { const h = wp(b.head); return b.head.localToWorld(v3(0, 0, 1)).sub(h).normalize(); };
const yawTo = (from: V3, to: THREE.Vector3) => Math.atan2(to.x - from[0], to.z - from[2]);
const CEIL = v3(0, 3.0, 0);                       // the roost ceiling's height (beams hang 0.4 below)
const ROD = v3(0.55, 2.55, -0.1);                 // the museum display rod in the lab

// 1 · INDIA'S GOLDEN BAT! A golden leaf-nosed bat hangs from a carved stone ceiling (a quick dramatic push-in); on
// "in an Indian stone temple" a cut outside: Mike looks up at a fictional South Indian temple at dusk.
const s1: ShotFn = (w, f, l, cam, len) => {
  const tOut = AT(64, 0);
  if (l < tOut) {
    showOnly(w, ["bat", "ceiling", "dust"]);
    w.temple.ceiling.position.copy(CEIL);
    const at = v3(1.1, CEIL.y - 0.4, 0.1); hang(w.bat, at, Math.PI * 0.45, 1.4, f, 0, { look: -0.5 });
    w.props.dust.position.set(1.1, 2.0, 0.4); w.props.dust.rotation.y = f * 0.004;
    const c = at.clone().add(v3(0, -1.0, 0)), t = tween(l, 0, tOut, E.outCubic);
    w.key.color.set("#ffc27a"); lightAt(w, c, { from: c.clone().add(v3(1.6, -1.6, 2.4)), key: 1.2, rimA: 1.6, rimB: 0.8, fill: 0.45 });
    const p = c.clone().add(v3(0.5, -0.5, 2.9).lerp(v3(0.3, -0.38, 1.95), t));
    if (l > AT(9, 0) && l < AT(9, 0) + 26) sparkle(w, f, c, 0.45, 8, 1, 0.35);
    return { cam: look(P3(p), P3(c.clone().add(v3(0, 0.04, 0))), 46), bg: ROOST, vig: 0.45, exposure: 1.05, labels: [], pills: [] };
  }
  const lo = l - tOut, lenB = len - tOut;
  showOnly(w, ["temple", "mike", "stars", "sunDisc"]);
  w.sunDisc.position.set(-30, 2.5, -90); w.sunDisc.scale.setScalar(4.5);
  const MK: V3 = [-1.05, 0, 3.4];
  poseMike(w, f, { at: MK, yaw: Math.PI + 0.35, look: v3(0, 4.5, -1.6), surprise: 0.5 * sst(0, 8, lo) });
  w.key.color.set("#ffb070"); lightAt(w, v3(0, 2, 0), { from: v3(-6, 4, 6), key: 1.15, rimA: 1.4, rimB: 1.2, fill: 0.7 });
  const t = tween(lo, 0, lenB, E.outCubic), p = v3(1.2, 1.3, 11.5).lerp(v3(0.4, 1.7, 8.6), t);
  return { cam: look(P3(p), [0, 3.6, -0.5], 46), bg: DUSK, vig: 0.35, labels: [], pills: [] };
};

// 2 · TAMIL NADU, INDIA. In the lab Mike presents a simplified map of India; Tamil Nadu rises in gold as the camera zooms.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "map", "sparkles", "rings"]);
  const M = w.map; M.root.position.set(0.3, 1.45, -0.4); const rise = tween(l, 0, 12, E.outBack); M.root.scale.setScalar(0.3 + 0.48 * rise);
  const tT = AT(208, 1), tn = M.root.localToWorld(mapXY(78.4, 10.6).add(v3(0, 0, 0.12)));
  M.tn.scale.z = 1 + 1.6 * tween(l, tT - 4, tT + 8, E.outBack); M.tnMat.emissiveIntensity = 0.7 + 0.6 * sst(tT - 4, tT + 8, l) * (0.7 + 0.3 * Math.sin(f / 4));
  ringsAt(w, l, { at: tn, q: new THREE.Quaternion(), starts: [tT, tT + 12, tT + 24], speed: 0.02, life: 26, color: "#ffd36a", opacity: 0.8, max: 0.5 });
  if (l > tT && l < tT + 26) sparkle(w, f, tn, 0.25, 8, 2, 0.25);
  const MK: V3 = [-0.95, 0, 0.35], ball = ballAt(f, MK), pt = tween(l, 6, 16, E.outBack);
  poseMike(w, f, { at: MK, yaw: 0.35, look: tn, arms: { right: { target: reach(ball, l > tT - 10 ? tn : M.root.localToWorld(mapXY(80, 22)), 0.55), weight: pt } } });
  lightAt(w, v3(0, 1.4, 0), { from: v3(2, 4, 4), key: 1.0, fill: 0.8, rimA: 1.4 });
  const t = tween(l, 4, len, E.inOutCubic), c = v3(0.0, 1.45, -0.4).lerp(tn.clone().add(v3(-0.05, 0.15, 0)), t), p = v3(0.0, 1.5, 6.0).lerp(tn.clone().add(v3(0.3, 0.4, 3.8)), t);
  return { cam: look(P3(p), P3(c), 46), bg: LAB, vig: 0.3, labels: [
    { at: tn, text: "TAMIL NADU", color: "#ffd34a", k: seg(l, tT - 2, tT + 6), dx: 150, dy: -40 },
  ], pills: [TOP(l, "RESEARCHERS FROM SARAH TUCKER COLLEGE", "#5fe3c0", AT(136, 1), AT(200, 1), 26), TOP(l, "TIRUNELVELI DISTRICT", "#ffd34a", AT(205, 1), 9999, 30)] };
};

// 3 · NELLAI GOLDEN LEAF-NOSED BAT. A close view of the bat hanging from the stone ceiling, a gentle orbit.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["bat", "ceiling", "dust", "sparkles"]);
  w.temple.ceiling.position.copy(CEIL);
  const at = v3(1.1, CEIL.y - 0.4, 0.1); hang(w.bat, at, Math.PI * 0.55, 1.4, f, 0, { look: -0.4 });
  w.props.dust.position.set(1.1, 2.0, 0.4); w.props.dust.rotation.y = f * 0.004;
  const c = at.clone().add(v3(0, -1.0, 0)), a = -0.5 + 0.9 * tween(l, 0, len, E.inOutSine), d = 2.1;
  if (l > AT(275, 2) && l < AT(275, 2) + 26) sparkle(w, f, c, 0.4, 8, 3, 0.3);
  w.key.color.set("#ffc27a"); lightAt(w, c, { from: c.clone().add(v3(1.6, -1.4, 2.6)), key: 1.2, rimA: 1.6, rimB: 0.8, fill: 0.5 });
  const p = c.clone().add(v3(Math.sin(a) * d, -0.42, Math.cos(a) * d));
  return { cam: look(P3(p), P3(c), 46), bg: ROOST, vig: 0.42, exposure: 1.05, labels: [], pills: [TOP(l, "HIPPOSIDEROS BICOLOR PRABAJEMILARUM", "#ffc94a", AT(264, 2) - 6, 9999, 25)] };
};

// 4 · A LEAF-SHAPED NOSE. A macro view of the face: the horseshoe noseleaf, then its extra leaflets (three pairs).
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["bat", "ceiling", "dust", "sparkles"]);
  w.temple.ceiling.position.copy(CEIL);
  const at = v3(1.1, CEIL.y - 0.4, 0.1); hang(w.bat, at, Math.PI * 0.88, 1.25, f, 0, { pitch: 1.0 });
  const nose = w.bat.pt("nose"), fd = faceDir(w.bat), side = v3(0, 1, 0).cross(fd).normalize();
  const tF = AT(394, 3), t = tween(l, 0, len, E.inOutCubic);
  const c = nose.clone().add(v3(0, 0.06, 0)), p = c.clone().add(fd.clone().multiplyScalar(1.25 - 0.4 * t)).add(side.clone().multiplyScalar(0.28 - 0.2 * t)).add(v3(0, -0.06 + 0.04 * t, 0));
  if (l > AT(407, 3) && l < AT(407, 3) + 26) sparkle(w, f, nose, 0.12, 8, 4, 0.12);
  w.key.color.set("#ffd2a0"); lightAt(w, nose, { from: nose.clone().add(fd.clone().multiplyScalar(2)).add(v3(0.8, 0.6, 0)), key: 1.15, rimA: 1.5, rimB: 0.8, fill: 0.6 });
  const leafS = nose.clone().add(side.clone().multiplyScalar(-0.055 * 1.25)).add(v3(0, -0.01, 0));
  return { cam: look(P3(p), P3(c), 46), bg: ROOST, vig: 0.42, exposure: 1.08, labels: [
    { at: nose, text: "NOSELEAF", color: "#ff9ab0", k: seg(l, AT(337, 3), AT(337, 3) + 8) * (1 - seg(l, tF - 4, tF + 2)), dx: 170, dy: -150 },
    { at: leafS, text: "EXTRA LEAF-LIKE FLAPS", color: "#ffd34a", k: seg(l, tF, tF + 8), dx: -110, dy: -170 },
  ], pills: [TOP(l, "THREE PAIRS OF EXTRA LEAFLETS", "#ff9ab0", AT(356, 3), 9999, 28)] };
};

// 5 · A 27 CM WINGSPAN. In the lab the bat spreads its wings (a neutral science view); a gold bar measures tip to tip.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "bat", "ruler", "sparkles"]);
  const B = w.bat, tO = AT(499, 4), o = tween(l, tO - 6, tO + 14, E.inOutCubic), C = v3(0.2, 2.05, -0.2);
  B.root.position.copy(C).add(v3(0, Math.sin(f / 13) * 0.03, 0)); B.root.rotation.set(-Math.PI / 2, 0, 0, "YXZ"); B.root.scale.setScalar(1.5);
  B.set({ open: 0.05 + 0.95 * o, flap: Math.sin(f / 6) * 0.08 * o, headPitch: 1.1, ear: 0.4, blink: blinkAt(f, 5) }); B.root.updateMatrixWorld(true);
  const tl = B.pt("tipL"), tr = B.pt("tipR"), span = tl.distanceTo(tr), tR = AT(509, 4);
  w.ruler.root.position.set((tl.x + tr.x) / 2, C.y - 0.85, C.z + 0.1); w.ruler.set(tween(l, tR, tR + 16, E.outCubic), span);
  const MK: V3 = [-0.8, 0, 1.0], ball = ballAt(f, MK), rp = wp(w.ruler.root);
  poseMike(w, f, { at: MK, yaw: 0.45, look: l < tR ? C : rp, arms: l > tR ? { right: { target: reach(ball, rp, 0.55), weight: tween(l, tR, tR + 8, E.outBack) } } : {} });
  if (l > AT(538, 4) && l < AT(538, 4) + 24) sparkle(w, f, rp, 0.5, 10, 5, 0.25);
  lightAt(w, C, { from: C.clone().add(v3(1.5, 2.5, 4)), key: 1.1, fill: 0.8, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(0.1, 1.55, 5.2).lerp(v3(0.15, 1.6, 4.7), t);
  return { cam: look(P3(p), [0.1, 1.32, -0.2], 46), bg: LAB, vig: 0.3, labels: [
    { at: rp, text: "ABOUT 27 CM, TIP TO TIP", color: "#ffd34a", k: seg(l, AT(538, 4), AT(538, 4) + 8), dx: 0, dy: 70 },
  ], pills: [TOP(l, "ONE SPECIMEN · FOREARM 52 MM", "#ffd34a", AT(482, 4), 9999, 28)] };
};

// 6 · UNUSUAL EAR RIDGES. Museum-style: the bat hangs from a display rod; the camera pans over its golden back and pale
// belly, then into the ear: 12 transverse ridges (its relatives have about 6 to 9).
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["obs", "bat", "sparkles"]);
  hang(w.bat, ROD, Math.PI * 0.72, 1.4, f, 1, { pitch: 0.75, look: 0.25 });
  const tE = AT(643, 5), back = w.bat.pt("back"), belly = w.bat.pt("belly"), ear = w.bat.pt("earL"), fd = faceDir(w.bat);
  const k = tween(l, tE - 14, tE + 8, E.inOutCubic), body = back.clone().lerp(belly, 0.5);
  const c = body.clone().lerp(ear, k), p0 = body.clone().add(v3(0.6, 0.15, 1.75)), p1 = ear.clone().add(fd.clone().multiplyScalar(0.5)).add(v3(0.12, -0.08, 0.08));
  const p = p0.lerp(p1, k);
  if (l > AT(651, 5) && l < AT(651, 5) + 26) sparkle(w, f, ear, 0.12, 8, 6, 0.12);
  lightAt(w, c, { from: c.clone().add(v3(1.2, 1.2, 2.5)), key: 1.15, fill: 0.7, rimA: 1.6 });
  return { cam: look(P3(p), P3(c), 46), bg: LAB, vig: 0.32, exposure: 1.05, labels: [
    { at: back, text: "GOLDEN-BROWN FUR", color: "#ffb347", k: seg(l, AT(609, 5), AT(609, 5) + 8) * (1 - seg(l, tE - 16, tE - 10)), dx: -140, dy: -170 },
    { at: belly, text: "PALE BELLY", color: "#fff2c0", k: seg(l, AT(609, 5) + 8, AT(609, 5) + 16) * (1 - seg(l, tE - 16, tE - 10)), dx: 150, dy: 150 },
    { at: ear, text: "12 RIDGES ON EACH EAR", color: "#ffb347", k: seg(l, AT(651, 5), AT(651, 5) + 8), dx: 0, dy: -260 },
  ], pills: [TOP(l, "PALE HAIR TIPS · ITS RELATIVES: 6 TO 9 RIDGES", "#ffb347", AT(661, 5), 9999, 24)] };
};

// 7 · DNA CLUES. Mike studies a DNA helix and two abstract "barcodes": a few stripes differ (about 4 %).
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "helix", "codes", "sparkles"]);
  w.obs.projector.visible = true; w.obs.projector.position.set(0.95, 0.06, 0.0);
  w.helix.root.position.set(1.0, 1.45, 0.0); w.helix.root.scale.setScalar(0.55); w.helix.set(f * 0.05, tween(l, 2, 26, E.outCubic));
  const CB = v3(0.0, 2.15, -0.35); w.codes.root.position.copy(CB); w.codes.root.scale.setScalar(0.95);
  const tB = AT(726, 6), tD = AT(780, 6); w.codes.set(tween(l, tB - 6, tB + 14, E.outCubic), sst(tD - 6, tD + 6, l), f);
  const MK: V3 = [-0.68, 0, 0.15], ball = ballAt(f, MK), mis = w.codes.root.localToWorld(v3(-0.8 + (11 + 0.5) * (1.6 / 50), -0.2, 0.02));
  poseMike(w, f, { at: MK, yaw: 0.4, look: l < tD ? CB : mis, arms: l > tD - 4 ? { right: { target: reach(ball, mis, 0.55), weight: tween(l, tD - 4, tD + 6, E.outBack) } } : {} });
  if (l > tD && l < tD + 26) sparkle(w, f, mis, 0.2, 8, 7, 0.2);
  lightAt(w, v3(0, 1.3, 0), { from: v3(2, 4, 4), key: 1.0, fill: 0.8, rimA: 1.4 });
  const t = tween(l, 0, len, E.inOutCubic), p = v3(0.2, 1.6, 5.4).lerp(v3(0.05, 1.9, 4.4), t), c = v3(0.05, 1.5, -0.3).lerp(v3(0.0, 1.85, -0.35), t);
  const top = w.codes.root.localToWorld(v3(-0.55, 0.2, 0)), bot = w.codes.root.localToWorld(v3(0.55, -0.2, 0));
  return { cam: look(P3(p), P3(c), 46), bg: LAB, vig: 0.3, labels: [
    { at: top, text: "THE TAMIL NADU BAT", color: "#ffd34a", k: seg(l, tB + 8, tB + 16), dx: -40, dy: -150 },
    { at: mis, text: "ABOUT 4 % DIFFERENT", color: "#ff9ab0", k: seg(l, tD, tD + 8), dx: 170, dy: 215 },
    { at: bot, text: "CLOSEST RELATIVES · SE ASIA", color: "#7fe7ff", k: seg(l, AT(814, 6), AT(814, 6) + 8), dx: -150, dy: 120 },
  ], pills: [TOP(l, "ONE DNA REGION · NOT THE WHOLE GENOME", "#7fe7ff", tB, 9999, 26)] };
};

// 8 · A PROPOSED SUBSPECIES. A family-tree hologram: one species splits into two neighbouring branches; the golden bat
// hangs from one, a greyer cousin (another subspecies) from the other. The camera pulls back from the branches.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "tree", "bat", "bat2", "sparkles"]);
  w.obs.projector.visible = true; w.obs.projector.position.set(0.15, 0.06, 0.0);
  const TR = w.tree; TR.root.position.set(0.15, 0.45, 0); TR.root.scale.setScalar(1.25); TR.set(tween(l, 0, 24, E.outCubic)); TR.root.updateMatrixWorld(true);
  const gT = TR.root.localToWorld(TR.tips[1].clone().add(v3(0, -0.05, 0))), oT = TR.root.localToWorld(TR.tips[0].clone().add(v3(0, -0.05, 0)));
  const bk = tween(l, 10, 24, E.outBack);
  hang(w.bat, gT, Math.PI * 0.8, 0.95 * Math.max(0.001, bk), f, 2); hang(w.bat2, oT, Math.PI * 1.2, 0.95 * Math.max(0.001, bk), f, 4);
  const tN = AT(896, 7), tS = AT(934, 7);
  if (l > tN && l < tN + 26) sparkle(w, f, gT.clone().add(v3(0, -0.35, 0)), 0.35, 8, 8, 0.25);
  const MK: V3 = [-0.9, 0, 0.7];
  poseMike(w, f, { at: MK, yaw: 0.5, look: l < tS ? gT : TR.root.localToWorld(TR.node.clone()) });
  lightAt(w, v3(0, 1.6, 0), { from: v3(2, 4, 4), key: 1.0, fill: 0.85, rimA: 1.4 });
  const t = tween(l, 0, len, E.inOutCubic), p = gT.clone().add(v3(0.1, -0.5, 2.2)).lerp(v3(0.1, 1.75, 5.6), t), c = gT.clone().add(v3(-0.1, -0.5, 0)).lerp(v3(0.1, 1.6, 0), t);
  const node = TR.root.localToWorld(TR.node.clone());
  return { cam: look(P3(p), P3(c), 46), bg: LAB, vig: 0.3, labels: [
    { at: gT, text: "NEW SUBSPECIES (PROPOSED)", color: "#ffd34a", k: seg(l, tN, tN + 8), dx: -230, dy: -95 },
    { at: oT, text: "ANOTHER SUBSPECIES", color: "#c9d2e6", k: seg(l, tN + 10, tN + 18), dx: 110, dy: -170 },
    { at: node, text: "ONE SPECIES", color: "#ffffff", k: seg(l, tS, tS + 8), dx: 0, dy: 60 },
  ], pills: [TOP(l, "THE BICOLORED LEAF-NOSED BAT", "#c9a7ff", tS, 9999, 28)] };
};

// 9 · INDIA'S HIDDEN BIODIVERSITY. A wide aerial sweep over forested hills at dusk, a far temple, bats in flight.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["ghats", "temple", "flock", "sunDisc", "stars"]);
  w.temple.root.position.set(14, 0, -52); w.temple.root.rotation.y = -0.4; w.temple.root.scale.setScalar(1.6);
  w.sunDisc.position.set(-22, 10, -170); w.sunDisc.scale.setScalar(7);
  w.fog.color.set("#a0607a"); w.fog.near = 60; w.fog.far = 230;
  const t = tween(l, 0, len, E.inOutSine), p = v3(-8 + 10 * t, 20 - 3 * t, 34 - 4 * t), c = v3(2 + 4 * t, 9, -40);
  w.flock.forEach((b, i) => { const r = rand(90 + i), u = (l + r() * 60) / (len + 60), x = -26 + 52 * u + (r() - 0.5) * 4, y = 13 + r() * 9 + Math.sin(f / 15 + i) * 0.6, z = 6 + r() * 12;
    fly(b, v3(p.x * 0.4 + x, y, z), Math.PI / 2 - 0.2 + (r() - 0.5) * 0.3, 1.6 + r() * 0.6, f * 0.55 + i * 1.7, 0.1 * Math.sin(f / 20 + i)); });
  w.key.color.set("#ffb080"); lightAt(w, v3(0, 5, -20), { from: v3(-30, 18, -80), key: 1.3, fill: 0.9, rimA: 1.2, rimB: 1.4 });
  w.key.shadow.camera.updateProjectionMatrix();
  return { cam: look(P3(p), P3(c), 50), bg: DUSK, vig: 0.32, far: 900, labels: [], pills: [TOP(l, "SOUTHERN WESTERN GHATS", "#7fe39a", 4, AT(1031, 8), 28), TOP(l, "MORE FIELD SURVEYS ARE NEEDED", "#7fe39a", AT(1031, 8) + 2, 9999, 28)] };
};

// 10 · WHAT ELSE IS OUT THERE? In the lab-museum a holographic golden bat loops above the projector; Mike waves.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "bat", "sparkles", "rings"]);
  w.obs.projector.visible = true; w.obs.projector.position.set(0.55, 0.06, -0.35); w.obs.beam.visible = false;
  const a = f * 0.05, ctr = v3(0.55, 1.75, -0.35), pos = ctr.clone().add(v3(Math.cos(a) * 0.75, Math.sin(f / 11) * 0.08, Math.sin(a) * 0.45));
  fly(w.bat, pos, -a, 1.05, f * 0.6, -0.35);
  const tF = AT(1123, 9), MK: V3 = [-0.6, 0, 0.35], ball = ballAt(f, MK);
  const wv = tween(l, tF - 4, tF + 6, E.outBack) * (1 - tween(l, len - 20, len - 6, E.inOutSine));
  poseMike(w, f, { at: MK, yaw: l < tF - 6 ? 0.85 : 0.15, look: l < tF - 6 ? pos : v3(0.2, 1.3, 5), joy: l > tF - 6, arms: wv > 0 ? { right: { target: wave(ball, l, 1.3), weight: wv } } : {} });
  ringsAt(w, l, { at: v3(0.55, 0.14, -0.35), starts: [AT(1086, 9), AT(1086, 9) + 14, AT(1086, 9) + 28], speed: 0.035, life: 30, color: "#ffd34a", opacity: 0.6, max: 1.2 });
  if (l > tF && l < tF + 30) sparkle(w, f, pos, 0.5, 12, 10, 0.3);
  w.key.color.set("#ffd6a0"); lightAt(w, v3(0, 0.8, 0), { from: v3(0.5, 4, 4), key: 1.1, fill: 0.85, rimA: 1.4 });
  const t = tween(l, 10, len - 4, E.inOutCubic), p = v3(0.15, 1.3, 4.3).lerp(v3(0.3, 2.1, 7.8), t), c = v3(0.0, 1.0, -0.3).lerp(v3(0.05, 1.5, -1.2), t);
  return { cam: look(P3(p), P3(c), 46), bg: LAB, vig: 0.28, labels: [], pills: [TOP(l, "PLEASE NEVER DISTURB ROOSTING BATS", "#ffc94a", AT(1086, 9) - 6, 9999, 26)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = batScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 9, kind: "chime", variant: "sparkle", label: "golden bat" },
  { frame: 64, kind: "whoosh", variant: "soft", label: "to the temple" },
  { frame: 208, kind: "pop", label: "Tamil Nadu" },
  { frame: 275, kind: "chime", variant: "glint", label: "golden" },
  { frame: 407, kind: "pop", label: "flaps" },
  { frame: 499, kind: "whoosh", variant: "soft", label: "wings" },
  { frame: 651, kind: "chime", variant: "glint", label: "ridges" },
  { frame: 780, kind: "pop", label: "four percent" },
  { frame: 896, kind: "chime", variant: "sparkle", label: "subspecies" },
  { frame: 1123, kind: "pop", label: "wave" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const bat: Film = {
  meta: { title: "India's Golden Bat!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 300,
    score: { tempo: BPM, form: "temple map name nose wings fur dna subspecies ghats finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
