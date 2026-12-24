// THE EGG-SHAPED DWARF PLANET! A ~40 s vertical (9:16) 3D cartoon explainer about Haumea's fast spin and layered
// interior (Proudfoot et al., The Astrophysical Journal Letters, published online 21 December 2026; NASA Hubble release
// of the same day), narrated.
//
// Story in three sentences:
//   Setup:          Mike gapes at an egg-shaped (triaxial) world, Haumea, far beyond Neptune, whose day lasts 3.9 hours.
//   Transformation: that fast spin helps stretch it; twenty years of Hubble data on its two moons measured its gravity,
//                   which shows a dense, rock-rich core inside an ice-rich mantle (the exact layering is uncertain).
//   Payoff:         all of it learned from far away, with no spacecraft landing; what else hides beyond Neptune?
// The token: Haumea's stretched, spinning shape (every shot but 5b) and its gold long-axis line (3, 4, 7).
//
// Honesty: every image is an artist's impression, never a telescope close-up; Hubble sees Haumea only as a point of
// light; the map, orbits and layer thicknesses are not to scale; the two-layer cutaway is a plausible model, not a scan,
// with a three-layer alternative shown; no ocean is drawn or claimed; the spin "helps explain" the shape.
//
// Clock: the narration (Kokoro, voice af_heart; films/haumea/narration.json, baked in haumeaVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./haumeaVoice";
import { haumeaScore } from "./haumeaScore";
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
import { buildWorld, showOnly, HA, OC, type World } from "./haumeaWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 71 * BEAT;                                                             // the voice (1174) plus a breath, on the beat: 1207
const CUTS = [0, 8, 14, 19, 27, 32, 40, 46, 54, 60].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["AN EGG-SHAPED WORLD?!", "MEET HAUMEA", "A DAY = 3.9 HOURS", "SPIN SHAPES THE WORLD", "20 YEARS OF HUBBLE DATA", "TWO MOONS REVEAL CLUES", "A ROCKY CORE", "AN ICE-RICH MANTLE", "NO LANDING REQUIRED", "WHAT ELSE IS OUT THERE?"];
const TITLE_ACCENT = ["#7fe7ff", "#ffd34a", "#ffd34a", "#7fe7ff", "#eaf4ff", "#ff9ad8", "#ffb27a", "#bfe6ff", "#9a9bff", "#ffd34a"];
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
const NOTE = ["ARTIST'S IMPRESSION · NOT A REAL CLOSE-UP", "CONCEPTUAL MAP · NOT TO SCALE", "ARTIST'S IMPRESSION · A TIME-LAPSE", "ILLUSTRATIVE COMPARISON · ARTIST'S IMPRESSION",
  "ARTIST'S IMPRESSION · NOT A REAL HUBBLE IMAGE", "ILLUSTRATIVE ORBITS · NOT TO SCALE", "ARTIST'S IMPRESSION · A MODEL, NOT A SCAN", "ILLUSTRATIVE LAYERS · THICKNESSES NOT TO SCALE",
  "CONCEPTUAL DIAGRAM · ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION"];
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

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "haumeaWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "haumeaCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  for (const o of [w.hau.root, w.hau.tilt, w.hau.spin, w.cut.root, w.cut.tilt, w.cut.spin, w.alt.root, w.alt.tilt, w.alt.spin, w.cmp.root, w.cmp.slow, w.cmp.fast, w.map.root, w.scope.root, w.earth.root,
    w.field.root, w.moons.root, w.moons.hau.spin, w.occ.root, w.clock.root, w.obs.root, w.pod.root, w.sunLamp]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); }
  w.cmp.slow.position.set(-1.15, 1.0, 0); w.cmp.fast.position.set(1.15, 1.0, 0);
  w.hau.xRod.visible = false; w.hau.yRod.visible = false;
  w.cut.open(0); w.alt.open(0); w.cut.glow(0, 0); w.cut.glow(1, 0); w.alt.glow(0, 0); w.alt.glow(1, 0); w.alt.glow(2, 0);
  w.moons.base.visible = true; w.moons.orbits.forEach((o) => (o.visible = true)); w.moons.pulls.forEach((p) => (p.visible = false));
  w.map.hdot.scale.set(1.0, 0.5, 0.78);
  w.clock.second.visible = false; w.clock.ghost.visible = false; w.clock.arc.geometry.setDrawRange(0, 0);
  w.key.color.set("#ffe2b0"); w.fog.near = 300; w.fog.far = 600; w.fog.color.set("#0b1030");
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
const hauAt = (w: World, p: THREE.Vector3, s: number, spin: number, tiltX = 0.32, tiltZ = 0.12) => {
  const H = w.hau; H.root.position.copy(p); H.root.scale.setScalar(s); H.tilt.rotation.set(tiltX, 0, tiltZ); H.spin.rotation.y = spin; H.root.updateMatrixWorld(true);
};
const hPt = (w: World, local: THREE.Vector3) => { w.hau.spin.updateMatrixWorld(true); return w.hau.spin.localToWorld(local.clone()); };
const WIN_H = v3(0.4, 2.1, -30);           // Haumea seen through the observatory window

// 1 · AN EGG-SHAPED WORLD?! In his observatory Mike gapes at the window: outside, a huge stretched icy world turns end
// over end against the stars. A fast push toward the window.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "hau", "stars", "sparkles"]);
  hauAt(w, WIN_H, 5.2, 0.6 + f * 0.035, 0.35, 0.18);
  const MK: V3 = [-0.6, 0, 0.9];
  const tS = AT(14, 0), tH = AT(104, 0);
  poseMike(w, f, { at: MK, yaw: 2.7, look: WIN_H, surprise: 0.7 * seg(l, tS, tS + 5) * (1 - seg(l, 70, 80)), lift: 0.05 * seg(l, tH, tH + 5) * (1 - seg(l, tH + 8, tH + 14)),
    arms: { left: { target: ballAt(f, MK).add(v3(-0.25, 0.32, -0.2)), weight: seg(l, tS, tS + 6) * (1 - seg(l, 60, 70)) }, right: { target: ballAt(f, MK).add(v3(0.25, 0.32, -0.2)), weight: seg(l, tS, tS + 6) * (1 - seg(l, 60, 70)) } } });
  if (l > tH && l < tH + 24) sparkle(w, f, v3(MK[0], 1.25, MK[2]), 0.35, 8, 1, 0.3);
  w.key.color.set("#ffe6c0"); lightAt(w, v3(-0.5, 0.8, 0.5), { from: v3(3, 6, 6), key: 1.0, fill: 0.7, rimA: 1.3 });
  const t = tween(l, 24, len, E.inOutCubic), p = v3(1.1, 1.3, 6.4).lerp(v3(0.35, 1.95, 1.3), t), c = v3(-0.2, 1.15, -1.5).lerp(WIN_H.clone().multiplyScalar(0.25), t);
  return { cam: look(P3(p), P3(c), 46), bg: STUDIO, vig: 0.3,
    pills: [TOP(l, "A DAY SHORTER THAN 4 HOURS", "#7fe7ff", tH, 9999, 32)] };
};

// 2 · MEET HAUMEA. A conceptual solar-system hologram (not to scale): the camera pulls out from the Sun past Neptune's
// orbit to the dotted Kuiper Belt, where Mike's tiny pod arrives at Haumea on its tilted orbit.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["map", "pod", "mike", "stars"]);
  const M = w.map; M.root.updateMatrixWorld(true);
  const U = 0.13, hl = M.at(U); M.hdot.position.copy(hl); M.hdot.rotation.y = f * 0.12; M.hdot.scale.set(1.0, 0.5, 0.78).multiplyScalar(1.4); M.root.updateMatrixWorld(true);
  const H = M.hdot.getWorldPosition(v3(0, 0, 0)), nep = v3(Math.cos(0.35) * 3.0, 0, Math.sin(0.35) * 3.0);
  const k = tween(l, 30, len - 8, E.inOutCubic), from = nep.clone().lerp(H, 0.1).add(v3(0, 0.35, 0)), to = H.clone().add(v3(-0.3, 0.25, 0.1));
  const PP = from.clone().lerp(to, k); w.pod.root.position.copy(PP); w.pod.root.scale.setScalar(0.22); w.pod.root.lookAt(H); w.pod.root.rotateY(-Math.PI / 2); w.pod.root.position.y += Math.sin(f / 17) * 0.02; w.pod.root.updateMatrixWorld(true);
  const seat = w.pod.root.localToWorld(w.pod.seat.clone());
  poseMike(w, f, { at: [seat.x, seat.y, seat.z], scale: 0.09, yaw: w.pod.root.rotation.y, look: H, joy: l > AT(150, 1) });
  w.mike.shadow.visible = false;
  w.key.color.set("#fff1dc"); lightAt(w, H, { from: v3(0, 0.5, 0), key: 1.2, fill: 0.7, rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(0.9, 2.6, 3.6).lerp(v3(1.0, 5.6, 8.4), t), c = v3(0.6, 0, 0.6).lerp(H.clone().multiplyScalar(0.55).add(v3(0, -0.5, 0)), t);
  return { cam: look(P3(p), P3(c), 46), bg: SPACE, vig: 0.25, labels: [
    { at: v3(0, 0.25, 0), text: "THE SUN", color: "#ffd34a", k: seg(l, 10, 18) * (1 - seg(l, 70, 78)), dx: -120, dy: -110 },
    { at: H.clone().add(v3(0, 0.12, 0)), text: "HAUMEA", color: "#eaf6ff", k: seg(l, AT(150, 1), AT(150, 1) + 8), dx: 40, dy: -170 },
    { at: nep.clone().multiplyScalar(-1).applyAxisAngle(v3(0, 1, 0), 0.9), text: "NEPTUNE'S ORBIT", color: "#7fe7ff", k: seg(l, AT(213, 1) - 4, AT(213, 1) + 4), dx: -40, dy: 150 },
  ], pills: [TOP(l, "A DWARF PLANET IN THE KUIPER BELT", "#ffd34a", AT(177, 1), 9999, 28)] };
};

// 3 · A DAY = 3.9 HOURS. Haumea turns once about its short polar axis (glowing cyan) while a blank clock dial above it
// sweeps 3.9 hours: one full spin in a time-lapse. A steady orbital track.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["hau", "clock", "stars", "sparkles"]);
  const k = tween(l, 6, len - 2, E.inOutSine);
  hauAt(w, v3(0, 0, 0), 1.55, 0.3 + TAU * k, 0.38, 0.0);
  w.hau.yRod.visible = true;
  const C = w.clock; C.root.position.set(0, 2.35, 0.3); C.root.scale.setScalar(1.15);
  C.hour.rotation.z = -TAU * (3.9 / 12) * k; C.minute.rotation.z = -TAU * 3.9 * k;
  const idx = C.arc.geometry.index ? C.arc.geometry.index.count : 0; C.arc.rotation.z = Math.PI / 2; C.arc.scale.set(-0.43, 0.43, 0.43); C.arc.geometry.setDrawRange(0, Math.floor((idx * (3.9 / 12) * k) / 6) * 6);
  const tT = AT(286, 2);
  if (l > len - 14) sparkle(w, f, v3(0, 2.35, 0.3), 0.6, 10, 3, 0.3);
  w.key.color.set("#fff1dc"); lightAt(w, v3(0, 0.6, 0), { from: v3(4, 3, 6), key: 1.2, fill: 0.6, rimA: 1.5 });
  const a = -0.25 + 0.35 * tween(l, 0, len, E.inOutSine), R = 6.9;
  const p = v3(Math.sin(a) * R, 1.35, Math.cos(a) * R);
  return { cam: look(P3(p), [0, 0.95, 0], 46), bg: SPACE, vig: 0.25, labels: [
    { at: hPt(w, v3(0, 0, 0)).add(v3(0, 0.95, 0)), text: "SPIN AXIS", color: "#7fe7ff", k: seg(l, 14, 22) * (1 - seg(l, tT - 4, tT)), dx: 170, dy: -40 },
    { at: v3(0.55, 2.35, 0.3), text: "3.9 HOURS", color: "#ffd34a", k: seg(l, tT, tT + 8), dx: 170, dy: 20 },
  ], pills: [TOP(l, "ONE SPIN = ONE HAUMEA DAY", "#7fe7ff", AT(248, 2), 9999, 30)] };
};

// 4 · SPIN SHAPES THE WORLD. In the observatory: an illustrative pair, a round world turning slowly and a stretched one
// spinning fast, with Mike watching; a sideways slide; then Haumea itself, its long axis (gold) and short axis (cyan).
const s4: ShotFn = (w, f, l, cam, len) => {
  const tB = AT(408, 3) - 6;
  if (l < tB) {
    showOnly(w, ["mike", "obs", "cmp", "sparkles"]);
    const C = w.cmp; C.slow.rotation.y = f * 0.012; C.fast.rotation.y = f * 0.16;
    C.arrows[0].rotation.set(Math.PI / 2, 0, -f * 0.012); C.arrows[1].rotation.set(Math.PI / 2, 0, -f * 0.16);
    const MK: V3 = [0, 0, 0.75], ball = ballAt(f, MK), pt = l < AT(348, 3) ? v3(-1.15, 1.0, 0) : v3(1.15, 1.0, 0);
    poseMike(w, f, { at: MK, yaw: l < AT(348, 3) ? -0.35 : 0.35, look: pt, joy: l > AT(381, 3), arms: { right: { target: reach(ball, pt, 0.5), weight: seg(l, AT(341, 3), AT(341, 3) + 8) } } });
    if (l > AT(381, 3) && l < AT(381, 3) + 22) sparkle(w, f, v3(1.15, 1.0, 0), 0.6, 10, 4, 0.3);
    w.key.color.set("#fff1dc"); lightAt(w, v3(0, 0.8, 0), { from: v3(3, 6, 6), key: 1.0, fill: 0.8, rimA: 1.4 });
    const t = tween(l, 0, tB, E.inOutSine), x = -0.35 + 0.75 * t;
    return { cam: look([x, 1.6, 6.4], [x * 0.7, 0.95, 0], 46), bg: STUDIO, vig: 0.3, labels: [
      { at: v3(-1.15, 1.55, 0), text: "SLOW SPIN: ROUND", color: "#7fe7ff", k: seg(l, AT(341, 3) - 4, AT(341, 3) + 4), dx: -20, dy: -140 },
      { at: v3(1.15, 1.4, 0), text: "FAST SPIN: STRETCHED", color: "#ffd34a", k: seg(l, AT(348, 3), AT(348, 3) + 8), dx: 0, dy: -230 },
    ], pills: [TOP(l, "AN ILLUSTRATIVE COMPARISON", "#7fe7ff", 4, 9999, 28)] };
  }
  showOnly(w, ["hau", "stars", "sparkles"]);
  const u = l - tB;
  hauAt(w, v3(0, 0, 0), 1.6, 0.06 + u * 0.004, 0.12, 0.0);
  w.hau.xRod.visible = true; w.hau.yRod.visible = true;
  w.key.color.set("#fff1dc"); lightAt(w, v3(0, 0, 0), { from: v3(4, 4, 6), key: 1.2, fill: 0.6, rimA: 1.5 });
  const t = tween(u, 0, len - tB, E.outCubic), x = 0.5 - 0.5 * t;
  return { cam: look([x, 0.9, 6.6], [x * 0.5, 0.25, 0], 46), bg: SPACE, vig: 0.25, labels: [
    { at: hPt(w, v3(1.0, 0, 0)).add(v3(0.1, 0, 0)), text: "LONGEST AXIS", color: "#ffd34a", k: seg(u, 3, 10), dx: -150, dy: -230 },
    { at: hPt(w, v3(0, 0, 0)).add(v3(0, 1.1, 0)), text: "SHORT POLAR AXIS", color: "#7fe7ff", k: seg(u, AT(421, 3) - tB, AT(421, 3) - tB + 8), dx: -120, dy: -120 },
  ], pills: [TOP(u, "ABOUT TWICE AS LONG AS IT IS TALL", "#ffd34a", 4, 9999, 28)] };
};

// 5 · 20 YEARS OF HUBBLE DATA. (a) An unbranded space telescope (an artist's impression of Hubble) glides over Earth. (b) A
// match cut to what such a telescope can see: Haumea only as a point of light with two fainter moons moving round it
// (a time-lapse; not a resolved image).
const s5: ShotFn = (w, f, l, cam, len) => {
  const tB = AT(514, 4) - 4;
  if (l < tB) {
    showOnly(w, ["scope", "earth", "stars", "sparkles"]);
    w.earth.root.position.set(0.5, -6.2, -3.5); w.earth.root.scale.setScalar(4.6); w.earth.root.rotation.y = 1.3 + f * 0.0015;
    const S = w.scope; S.root.position.set(0.15 - 0.004 * l, 0.15, 0); S.root.rotation.set(0.15, -0.5 + 0.002 * l, 0.25);
    w.key.color.set("#fff4e0"); lightAt(w, v3(0, 0, 0), { from: v3(6, 5, 4), key: 1.3, fill: 0.5, rimA: 1.4 });
    const t = tween(l, 0, tB, E.inOutSine), p = v3(-2.0, 1.1, 6.2).lerp(v3(-1.1, 0.8, 5.0), t);
    return { cam: look(P3(p), [0.1, -0.35, 0], 46), bg: SPACE, vig: 0.25, labels: [
      { at: v3(0.75, 0.25, 0.1), text: "A SPACE TELESCOPE", color: "#eaf4ff", k: seg(l, 6, 14), dx: 40, dy: -200 },
    ], pills: [TOP(l, "ABOUT 20 YEARS OF OBSERVATIONS", "#ffd34a", AT(486, 4), 9999, 28)] };
  }
  showOnly(w, ["field", "stars"]);
  const u = l - tB, F = w.field; F.root.position.set(0, 1.2, -6); F.root.scale.setScalar(1.0);
  F.ring.scale.setScalar(1.75 * (1 - 0.15 * (1 - tween(u, 0, 10, E.outCubic))));
  const tl = f * 0.06;
  F.moons[0].position.set(Math.cos(tl) * 1.05, Math.sin(tl) * 0.32, 0.01); F.moons[1].position.set(Math.cos(tl * 2.1 + 1.8) * 0.6, Math.sin(tl * 2.1 + 1.8) * 0.26, 0.01);
  F.hau.scale.setScalar(1 + 0.08 * Math.sin(f / 5));
  return { cam: look([0, 1.2, 0], [0, 1.2, -6], 46), bg: SPACE, vig: 0.35, labels: [
    { at: v3(0, 1.2, -6), text: "HAUMEA: A POINT OF LIGHT", color: "#eaf6ff", k: seg(u, 4, 12), dx: 0, dy: -300 },
    { at: F.moons[0].getWorldPosition(v3(0, 0, 0)), text: "TWO FAINT MOONS", color: "#ffd34a", k: seg(u, 10, 18), dx: 0, dy: 280 },
  ], pills: [TOP(l, "ABOUT 20 YEARS OF OBSERVATIONS", "#ffd34a", 0, 9999, 28)] };
};

// 6 · TWO MOONS REVEAL CLUES. In the observatory a hologram: Haumea with its two moons on two different tilted, oval
// paths; faint lines show Haumea's pull on each. Mike watches; an overhead orbital sweep.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "moons", "sparkles"]);
  const M = w.moons; M.root.position.set(0.3, 0.95, -0.2); M.root.scale.setScalar(0.55); M.hau.spin.rotation.y = f * 0.12; M.hau.tilt.rotation.set(0.2, 0, 0);
  const us = [0.15 + f * 0.0042, 0.6 + f * 0.0095];
  M.moons.forEach((m, i) => m.position.copy(M.moonAt(i, us[i])));
  const tG = AT(647, 5), pk = seg(l, tG - 4, tG + 8);
  M.pulls.forEach((p, i) => { p.visible = pk > 0.01; const a = M.moons[i].position, d = a.length(); p.position.copy(a).multiplyScalar(0.5); p.quaternion.setFromUnitVectors(v3(0, 1, 0), a.clone().normalize()); p.scale.set(1, Math.max(0.001, d * 0.92), 1);
    (p.material as THREE.MeshBasicMaterial).opacity = 0.55 * pk * (0.7 + 0.3 * Math.sin(f / 3 + i)); });
  M.root.updateMatrixWorld(true);
  const m0 = M.moons[0].getWorldPosition(v3(0, 0, 0)), m1 = M.moons[1].getWorldPosition(v3(0, 0, 0)), Hc = v3(0.3, 0.95, -0.2);
  const MK: V3 = [-1.15, 0, 1.15], ball = ballAt(f, MK);
  poseMike(w, f, { at: MK, yaw: 0.75, look: Hc, joy: l > AT(613, 5) && l < AT(613, 5) + 30, arms: { right: { target: reach(ball, Hc, 0.5), weight: seg(l, AT(564, 5), AT(564, 5) + 8) * (1 - seg(l, AT(607, 5), AT(607, 5) + 8)) } } });
  if (l > tG && l < tG + 26) sparkle(w, f, Hc, 0.4, 10, 6, 0.3);
  w.key.color.set("#fff1dc"); lightAt(w, v3(0, 0.8, 0), { from: v3(3, 6, 6), key: 1.0, fill: 0.8, rimA: 1.4 });
  const a = -0.35 + 0.5 * tween(l, 0, len, E.inOutSine), R = 4.7, p = v3(Math.sin(a) * R - 0.1, 2.8 - 0.5 * tween(l, 0, len, E.inOutSine), Math.cos(a) * R);
  return { cam: look(P3(p), [-0.2, 0.7, 0], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: m0, text: "HI’IAKA", color: "#ffd34a", k: seg(l, AT(587, 5), AT(587, 5) + 8), dx: 120, dy: -150 },
    { at: m1, text: "NAMAKA", color: "#ff9ad8", k: seg(l, AT(587, 5) + 6, AT(587, 5) + 14), dx: -130, dy: -230 },
  ], pills: [TOP(l, "TRACKING HAUMEA'S TWO MOONS", "#ff9ad8", AT(564, 5), tG - 4, 28), TOP(l, "HAUMEA'S GRAVITY STEERS THEM", "#ffd34a", tG, 9999, 28)] };
};

// 7 · A ROCKY CORE. A cutaway of the stretched world: a wedge opens to show a dark, rock-rich core inside an icy layer.
// A slow push into the cutaway.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["cut", "stars", "sparkles"]);
  const C = w.cut, tO = AT(700, 6), tC = AT(752, 6);
  C.root.scale.setScalar(1.6); C.tilt.rotation.set(0.3, 0, 0); C.spin.rotation.y = -0.15 + 0.0025 * l;
  C.open(tween(l, tO, tO + 24, E.outBack)); C.glow(0, seg(l, tC - 4, tC + 10) * (0.8 + 0.2 * Math.sin(f / 4)));
  if (l > tC && l < tC + 24) sparkle(w, f, v3(0, 0.1, 0.6), 0.6, 10, 7, 0.3);
  w.key.color.set("#fff1dc"); lightAt(w, v3(0, 0, 0), { from: v3(3, 4, 7), key: 1.2, fill: 0.7, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(0.9, 1.9, 7.2).lerp(v3(0.5, 1.3, 5.2), t);
  return { cam: look(P3(p), [0.05, 0.05, 0], 46), bg: SPACE, vig: 0.25, labels: [
    { at: v3(0.1, 0.05, 0.55), text: "DENSE, ROCK-RICH CORE", color: "#ffb27a", k: seg(l, tC - 2, tC + 6), dx: 60, dy: -260 },
  ], pills: [TOP(l, "ONE UNIFORM BODY DOESN'T FIT THE DATA", "#ffb27a", AT(733, 6), 9999, 26)] };
};

// 8 · AN ICE-RICH MANTLE. The same cutaway: the thick blue-white icy layer around the core lights up; then a smaller
// three-layer alternative appears beside it, because the exact layering is still uncertain. A soft orbit.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["cut", "alt", "stars", "sparkles"]);
  const C = w.cut, tM = AT(810, 7), tX = AT(852, 7) - 2;
  C.root.position.set(-0.7, 0.35, 0); C.root.scale.setScalar(1.15); C.tilt.rotation.set(0.3, 0, 0); C.spin.rotation.y = -0.1 + 0.002 * l;
  C.open(1); C.glow(1, seg(l, tM - 4, tM + 10) * (0.75 + 0.25 * Math.sin(f / 5))); C.glow(0, 0.3);
  const A = w.alt, ka = tween(l, tX, tX + 14, E.outBack); A.root.position.set(1.4, 0.35, 0.1); A.root.scale.setScalar(Math.max(0.001, 0.62 * ka)); A.tilt.rotation.set(0.3, 0, 0); A.spin.rotation.y = -0.1 + 0.002 * l; A.open(1);
  if (l > tM && l < tM + 24) sparkle(w, f, v3(-0.7, 0.9, 0.5), 0.7, 10, 8, 0.3);
  w.key.color.set("#fff1dc"); lightAt(w, v3(0, 0, 0), { from: v3(3, 4, 7), key: 1.2, fill: 0.7, rimA: 1.5 });
  const a = -0.12 + 0.24 * tween(l, 0, len, E.inOutSine), cx = -0.55 + 0.75 * tween(l, tX - 10, tX + 20, E.inOutSine), R = 6.9;
  const p = v3(cx + Math.sin(a) * R, 1.6, Math.cos(a) * R);
  return { cam: look(P3(p), [cx, 0.2, 0], 46), bg: SPACE, vig: 0.25, labels: [
    { at: v3(-0.7 - 0.85, 0.42, 0.3), text: "ICE-RICH MANTLE", color: "#bfe6ff", k: seg(l, tM, tM + 8), dx: 90, dy: -330 },
    { at: v3(1.4, 0.75, 0.2), text: "OR MORE LAYERS?", color: "#ffd34a", k: seg(l, tX + 6, tX + 14), dx: 20, dy: -260 },
  ], pills: [TOP(l, "AROUND THE CORE", "#bfe6ff", 4, tX - 2, 30), TOP(l, "EXACT LAYERS STILL UNCERTAIN", "#ffd34a", tX, 9999, 28)] };
};

// 9 · NO LANDING REQUIRED. In the observatory Mike works a hologram display: a star slides behind Haumea's silhouette
// and a light curve dips while it is hidden (an occultation, which measures the shape); learned from far away.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "occ", "sparkles"]);
  const O = w.occ; O.root.position.set(0.35, 1.6, -0.4); O.root.scale.setScalar(0.66); O.root.updateMatrixWorld(true);
  const u = 0.06 + 0.88 * tween(l, 8, len - 8, E.linear), hid = O.hidden(u);
  O.star.position.copy(O.starAt(u)); O.star.visible = !hid; O.marker.position.copy(O.curveAt(u));
  const MK: V3 = [-0.95, 0, 1.05], ball = ballAt(f, MK), pt = O.root.localToWorld(v3(-1.0, -0.6, 0));
  poseMike(w, f, { at: MK, yaw: 0.6, look: O.root.localToWorld(O.starAt(u)), joy: l > AT(989, 8), arms: { right: { target: reach(ball, pt, 0.55), weight: seg(l, 4, 12) } } });
  if (l > AT(1002, 8) && l < AT(1002, 8) + 22) sparkle(w, f, v3(MK[0], 1.25, MK[2]), 0.35, 8, 9, 0.3);
  w.key.color.set("#fff1dc"); lightAt(w, v3(-0.3, 0.8, 0.3), { from: v3(3, 6, 6), key: 1.0, fill: 0.8, rimA: 1.4 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(-0.35, 1.45, 5.3).lerp(v3(-0.15, 1.45, 4.6), t);
  const dipW = O.root.localToWorld(O.curveAt(0.5));
  return { cam: look(P3(p), [0.0, 1.15, -0.3], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: O.root.localToWorld(v3(0, OC.sy + 0.2, 0)), text: "A STAR SLIPS BEHIND HAUMEA", color: "#fff2c0", k: seg(l, 18, 26), dx: 0, dy: -130 },
    { at: dipW, text: "ITS LIGHT DIPS", color: "#ffd34a", k: seg(l, 40, 48), dx: 150, dy: 140 },
  ], pills: [TOP(l, "STUDIED FROM VERY FAR AWAY", "#9a9bff", AT(934, 8), AT(971, 8) - 2, 28), TOP(l, "NO SPACECRAFT HAS VISITED", "#9a9bff", AT(971, 8), 9999, 28)] };
};

// 10 · WHAT ELSE IS OUT THERE? Mike waves from the observation deck as Haumea and its two tiny moons drift in the window;
// a wide pull-back.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "moons", "stars", "sparkles"]);
  const M = w.moons; M.root.position.set(0.4, 2.1, -28); M.root.scale.setScalar(3.0); M.base.visible = false; M.orbits.forEach((o) => (o.visible = false));
  M.hau.spin.rotation.y = f * 0.035; M.hau.tilt.rotation.set(0.3, 0, 0.15);
  const us = [0.3 + f * 0.0012, 0.75 + f * 0.0026]; M.moons.forEach((m, i) => m.position.copy(M.moonAt(i, us[i])));
  const tF = AT(1100, 9), MK: V3 = [-0.45, 0, 0.15], ball = ballAt(f, MK);
  const wv = tween(l, tF - 4, tF + 6, E.outBack) * (1 - tween(l, len - 22, len - 8, E.inOutSine));
  poseMike(w, f, { at: MK, yaw: l < tF - 8 ? 2.8 : 0.15, look: l < tF - 8 ? v3(0.5, 2.1, -28) : v3(0.2, 1.3, 5), joy: l > tF - 6,
    arms: wv > 0 ? { right: { target: wave(ball, l, 1.3), weight: wv } } : {} });
  if (l > tF && l < tF + 30) sparkle(w, f, v3(MK[0], 1.25, MK[2]), 0.45, 12, 10, 0.3);
  w.key.color.set("#ffd6a0"); lightAt(w, v3(0, 0.8, 0), { from: v3(2.5, 5, 5), key: 1.0, fill: 0.8, rimA: 1.4 });
  const t = tween(l, 10, len - 4, E.inOutCubic), p = v3(0.15, 0.95, 4.0).lerp(v3(0.3, 1.4, 7.2), t), c = v3(0.0, 0.8, -0.6).lerp(v3(0.05, 1.3, -1.4), t);
  return { cam: look(P3(p), P3(c), 46), bg: STUDIO, vig: 0.28, labels: [], pills: [TOP(l, "BEYOND NEPTUNE: THE KUIPER BELT", "#ffd34a", AT(1063, 9), 9999, 28)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = haumeaScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 14, kind: "chime", variant: "sparkle", label: "egg-shaped" },
  { frame: 150, kind: "pop", label: "Haumea" },
  { frame: 286, kind: "chime", variant: "glint", label: "3.9 hours" },
  { frame: 348, kind: "whoosh", variant: "soft", label: "fast spin" },
  { frame: 510, kind: "whoosh", variant: "soft", label: "match cut" },
  { frame: 647, kind: "chime", variant: "glint", label: "gravity" },
  { frame: 700, kind: "pop", label: "cutaway" },
  { frame: 852, kind: "pop", label: "more layers?" },
  { frame: 989, kind: "chime", variant: "sparkle", label: "no spacecraft" },
  { frame: 1100, kind: "pop", label: "wave" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const haumea: Film = {
  meta: { title: "The Egg-Shaped Dwarf Planet!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 30,
    score: { tempo: BPM, form: "mystery meet spin shape hubble moons core mantle remote finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
