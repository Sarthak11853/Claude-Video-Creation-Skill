// SCIENTISTS MADE TRANSPARENT WOOD! A ~42.5 s vertical (9:16) 3D cartoon explainer about a strong, flexible,
// transparent cellulose film made from balsa wood (Marcos Celada, Olsén et al., Linköping University, Advanced
// Functional Materials, 2026), narrated.
//
// Story in three sentences:
//   Setup:          Mike compares an opaque balsa veneer with a hazy, see-through film in a bright lab.
//   Transformation: wood is full of tiny cells; the team removed lignin and hemicellulose, chemically modified the
//                   cellulose left behind, and as it air-dried it collapsed by itself into a thin, dense film.
//   Payoff:         it lets through up to ~80 % of light (hazily), is about as strong as aluminium for its weight and
//                   can bend; it might someday replace some plastics, but scaling up is still a challenge.
// The token: the hazy film (shots 1, 2, 5, 6, 7, 8, 10) and the patterned card seen blurred through it (1, 6).
//
// Honesty: every image is an artist's impression; the lab is fictional; the cells and molecules are conceptual; no
// recipe, reagent or condition is shown; no press is drawn (the film densifies as it dries); light transmission is
// "up to" ~80 % and the film is hazy, never glass-clear, and never thick timber; "as strong as aluminium" is per
// weight (density) only; the products are hypothetical and labelled so.
//
// Clock: the narration (Kokoro, voice af_heart; films/wood/narration.json, baked in woodVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./woodVoice";
import { woodScore } from "./woodScore";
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
import { buildWorld, showOnly, CARD_W, CARD_H, type World } from "./woodWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 75 * BEAT;                                                             // the voice (1237) plus a breath, on the beat: 1275
const CUTS = [0, 7, 14, 21, 30, 39, 46, 53, 57, 66].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["TRANSPARENT WOOD?!", "A SWEDISH BREAKTHROUGH", "WOOD HAS TINY GAPS", "CHEMISTRY CHANGES WOOD", "IT DENSIFIES AS IT DRIES", "LIGHT PASSES THROUGH", "STRONG FOR ITS WEIGHT", "FLEXIBLE TOO", "FUTURE MATERIALS?", "NATURE INSPIRES INNOVATION"];
const TITLE_ACCENT = ["#ffd34a", "#7fe7ff", "#f0c98a", "#ff9a3c", "#7fe7ff", "#fff0b0", "#ffd34a", "#7fe7ff", "#b4f0a0", "#7fdc8a"];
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
const NOTE = ["ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION · A FICTIONAL LAB", "CONCEPTUAL CELLS · NOT TO SCALE", "CONCEPTUAL MOLECULES · NO RECIPE SHOWN",
  "CONCEPTUAL · AIR-DRYING, NO PRESS", "SYMBOLIC LIGHT RAYS · ARTIST'S IMPRESSION", "CONCEPTUAL TEST · NOT A REAL MEASUREMENT", "ARTIST'S IMPRESSION",
  "HYPOTHETICAL USES · NOT REAL PRODUCTS", "ARTIST'S IMPRESSION"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#7fe7ff", k: seg(l, 4, 10), px: 22 });
const LAB: Sky = { top: "#7fc4ec", mid: "#bfe3f4", low: "#eaf6f2" };
const MICRO: Sky = { top: "#06141c", mid: "#0c2a34", low: "#123c40" };
const SPACE_ = SPACE; void SPACE_;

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
  const w = memo(env, "woodWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "woodCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const movers: THREE.Object3D[] = [w.card.root, ...w.films.map((x) => x.root), ...w.veneers, ...w.holders, w.cells.root, w.net.root, w.rays.root, w.rays.film, ...w.stands.map((s) => s.root), ...w.hands.map((h) => h.root),
    w.scope.root, ...w.trays, w.products.root, w.products.roll, ...w.products.items];
  for (const o of movers) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); }
  w.products.items.forEach((it) => (it.position.y = 0.36));
  for (const fl of w.films) { fl.bend(0); fl.sheet.material = fl.plain; fl.plain.opacity = 0.55; }
  w.cells.set(0, 0, 0); w.net.set(0, 0, 0); w.rays.set(0, 0, 0); w.stands.forEach((s) => s.set(0, 0));
  w.products.roll.visible = true; w.products.plinths.forEach((p) => (p.visible = true));
  for (const v of w.props.vapor.children) ((v as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0;
  w.key.color.set("#fff0d6"); w.fog.near = 300; w.fog.far = 600;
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
const yawTo = (at: V3, p: THREE.Vector3) => Math.atan2(p.x - at[0], p.z - at[2]);
const BASE = 0.065;                                                       // the top of a holder: a standing sheet starts here
const standFilm = (w: World, i: number, x: number, z: number, fw: number, fh: number, hold = -1, ry = 0) => {
  const F = w.films[i]; F.root.visible = true; F.root.position.set(x, BASE + fh / 2, z); F.root.rotation.y = ry; F.root.scale.set(fw, fh, fw);
  if (hold >= 0) { const H = w.holders[hold]; H.visible = true; H.position.set(x, 0, z); H.rotation.y = ry; H.scale.set(Math.max(1, fw / 0.24), 1, 1); }
};
const standVeneer = (w: World, i: number, x: number, z: number, vw: number, vh: number, hold = -1, ry = 0) => {
  const Vn = w.veneers[i]; Vn.visible = true; Vn.position.set(x, BASE + vh / 2, z); Vn.rotation.y = ry; Vn.scale.set(vw, vh, 1);
  if (hold >= 0) { const H = w.holders[hold]; H.visible = true; H.position.set(x, 0, z); H.rotation.y = ry; H.scale.set(Math.max(1, vw / 0.24), 1, 1); }
};
// the film in front of the card shows the card blurred and washed out: the patch it covers, seen from the camera
const CARD_Y = 0.06 + CARD_H / 2;
const viewThrough = (w: World, i: number, camP: THREE.Vector3, fc: THREE.Vector3, fw: number, fh: number) => {
  const C = w.card.root.position, t = (C.z - camP.z) / (fc.z - camP.z), P = camP.clone().add(fc.clone().sub(camP).multiplyScalar(t));
  const F = w.films[i]; F.sheet.material = F.view; F.setView(new THREE.Vector2(C.x, CARD_Y), new THREE.Vector2(P.x, P.y), fw * t, fh * t);
};
const vapor = (w: World, f: number, center: THREE.Vector3, width: number, k: number) => {
  w.props.vapor.visible = k > 0.01;
  w.props.vapor.children.forEach((m, i) => { const [a, b, c] = m.userData.seed as number[], per = 40 + 30 * b, t = ((f + c * per) % per) / per;
    m.position.set(center.x + (a - 0.5) * width, center.y + t * 0.9, center.z + (c - 0.5) * 0.3); m.scale.setScalar(0.5 + 1.2 * t);
    ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.45 * k * Math.sin(Math.PI * t); });
};

// 1 · TRANSPARENT WOOD?! In a bright lab two sheets stand in front of a patterned card: an opaque balsa veneer hides it;
// a hazy film shows it blurred. Mike points from one to the other. A slow push in.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "card", "sparkles"]);
  w.card.root.position.set(0, 0, -0.75);
  const FW = 0.46, FH = 0.62, FX = 0.3, FZ = -0.48;
  standVeneer(w, 0, -FX, FZ, FW, FH, 0); standFilm(w, 0, FX, FZ, FW, FH, 1);
  const MK: V3 = [0.98, 0, -0.15], ball = ballAt(f, MK), ven = v3(-FX, BASE + FH * 0.55, FZ), fil = v3(FX, BASE + FH * 0.55, FZ);
  const tT = AT(35, 0), tB = AT(63, 0), tS = AT(91, 0), tgt = l < tT - 4 ? ven : fil;
  poseMike(w, f, { at: MK, yaw: yawTo(MK, v3(0, 0.4, 0.6)) - 0.35, look: l < tS ? tgt : v3(0.6, 0.9, 3), surprise: 0.6 * seg(l, tT, tT + 5) * (1 - seg(l, tS - 6, tS)), joy: l > tS,
    lift: 0.08 * seg(l, tS, tS + 4) * (1 - seg(l, tS + 8, tS + 14)),
    arms: l < tS ? { left: { target: reach(ball, tgt, 0.55), weight: seg(l, 6, 14) } } : { left: { target: ball.clone().add(v3(-0.3, 0.32, 0.12)), weight: 1 }, right: { target: ball.clone().add(v3(0.3, 0.32, 0.12)), weight: 1 } } });
  if (l > tT && l < tT + 22) sparkle(w, f, fil.clone().add(v3(0, 0.1, 0.05)), 0.32, 9, 1, 0.3);
  if (l > tS && l < tS + 26) sparkle(w, f, v3(MK[0], 1.2, MK[2]), 0.4, 9, 11, 0.3);
  lightAt(w, v3(0.2, 0.5, -0.4), { from: v3(2.5, 5, 5), key: 1.1, fill: 0.9, rimA: 1.0 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(0.4, 1.05, 4.4).lerp(v3(0.35, 0.95, 3.8), t);
  viewThrough(w, 0, p, v3(FX, BASE + FH / 2, FZ), FW, FH);
  return { cam: look(P3(p), [0.3, 0.52, -0.4], 46), bg: LAB, vig: 0.22, labels: [
    { at: ven.clone().add(v3(0, 0.2, 0.02)), text: "BALSA WOOD", color: "#f0c98a", k: seg(l, 8, 16), dx: -40, dy: -260 },
    { at: fil.clone().add(v3(0, 0.2, 0.02)), text: "SEE-THROUGH FILM", color: "#7fe7ff", k: seg(l, tT, tT + 8), dx: 20, dy: -370 },
  ], pills: [TOP(l, "FLEXIBLE · STRONG · SEE-THROUGH", "#ffd34a", tB, 9999, 28)] };
};

// 2 · A SWEDISH BREAKTHROUGH. Mike strolls along the bench behind two trays: balsa veneers on one, thin hazy films on the
// other; the forest glows in the window. A sideways track.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "tray0", "tray1", "ven1", "ven2", "ven3", "film1", "film2", "film3", "sparkles"]);
  const T0 = v3(-0.62, 0, -0.25), T1 = v3(0.62, 0, -0.25);
  w.trays[0].position.copy(T0); w.trays[0].rotation.y = 0.06; w.trays[1].position.copy(T1); w.trays[1].rotation.y = -0.06;
  [-0.25, 0, 0.25].forEach((dx, j) => { const Vn = w.veneers[1 + j]; Vn.visible = true; Vn.position.set(T0.x + dx, 0.062 + 0.016 * j, T0.z + 0.02 * (j - 1)); Vn.rotation.set(-Math.PI / 2, 0, 0.12 * (j - 1)); Vn.scale.set(0.24, 0.44, 0.6);
    const F = w.films[1 + j]; F.root.visible = true; F.root.position.set(T1.x + dx, 0.05 + 0.006 * j, T1.z + 0.02 * (1 - j)); F.root.rotation.set(-Math.PI / 2, 0, -0.1 * (j - 1)); F.root.scale.set(0.24, 0.44, 0.24); w.films[1 + j].plain.opacity = 0.62; });
  const k = tween(l, 4, AT(208, 1), E.inOutSine), MK: V3 = [-1.25 + 1.3 * k, 0, -0.95];
  const moving = seg(l, 4, 10) * (1 - seg(l, AT(208, 1) - 8, AT(208, 1)));
  const tgt = l < AT(208, 1) + 6 ? T0.clone().add(v3(0, 0.1, 0)) : T1.clone().add(v3(0, 0.1, 0));
  poseMike(w, f, { at: MK, yaw: moving > 0.5 ? Math.PI / 2 - 0.3 : yawTo(MK, tgt), look: tgt, walk: { dist: 1.3 * k, moving }, joy: l > AT(219, 1) + 4,
    arms: l > AT(208, 1) - 2 ? { right: { target: reach(ballAt(f, MK), tgt, 0.5), weight: seg(l, AT(208, 1) - 2, AT(208, 1) + 6) * (1 - seg(l, AT(219, 1), AT(219, 1) + 6)) }, left: { target: reach(ballAt(f, MK), T1.clone().add(v3(0, 0.1, 0)), 0.5), weight: seg(l, AT(219, 1), AT(219, 1) + 6) } } : undefined });
  if (l > AT(153, 1) && l < AT(153, 1) + 20) sparkle(w, f, v3(MK[0], 1.2, MK[2]), 0.35, 7, 2, 0.3);
  lightAt(w, v3(0, 0.3, -0.4), { from: v3(2, 5, 5), key: 1.1, fill: 0.9, rimA: 1.0 });
  const t = tween(l, 0, len, E.inOutSine), x = -0.35 + 0.6 * t;
  return { cam: look([x, 1.5, 3.0], [x * 0.6, 0.25, -0.5], 46), bg: LAB, vig: 0.2, labels: [
    { at: T0.clone().add(v3(0, 0.1, 0)), text: "BALSA VENEERS", color: "#f0c98a", k: seg(l, AT(208, 1), AT(208, 1) + 8), dx: 60, dy: -330 },
    { at: T1.clone().add(v3(0, 0.08, 0)), text: "THIN FILMS", color: "#7fe7ff", k: seg(l, AT(219, 1), AT(219, 1) + 8), dx: 60, dy: -330 },
  ], pills: [TOP(l, "LINKÖPING UNIVERSITY · SWEDEN", "#7fe7ff", AT(153, 1) - 2, 9999, 30)] };
};

// 3 · WOOD HAS TINY GAPS. Mike peers into a microscope at a balsa veneer; a match cut into a conceptual cross-section:
// a honeycomb of hollow cells whose empty spaces glow. A slow push.
const s3: ShotFn = (w, f, l, cam, len) => {
  const tB = AT(266, 2);
  if (l < tB) {
    showOnly(w, ["mike", "lab", "scope", "ven0", "sparkles"]);
    const S = w.scope; S.root.position.set(0.2, 0, -0.3); S.root.rotation.y = -0.55; S.root.scale.setScalar(0.85); S.root.updateMatrixWorld(true);
    const stg = S.root.localToWorld(S.stage.clone()), eye = S.root.localToWorld(S.eye.clone());
    const Vn = w.veneers[0]; Vn.visible = true; Vn.position.copy(stg).add(v3(0, 0.012, 0)); Vn.rotation.set(-Math.PI / 2, 0, -0.55); Vn.scale.set(0.2, 0.15, 0.4);
    const MK: V3 = [-0.42, 0, 0.12];
    poseMike(w, f, { at: MK, yaw: yawTo(MK, eye), look: eye, lean: 0.22 * seg(l, 0, 10), lift: 0.06 * seg(l, 0, 10), surprise: 0.6 * seg(l, 12, 18),
      arms: { right: { target: eye.clone().add(v3(0.08, -0.12, 0.1)), weight: seg(l, 2, 10) } } });
    lightAt(w, v3(0, 0.5, -0.2), { from: v3(2, 5, 5), key: 1.1, fill: 0.9, rimA: 1.0 });
    const t = tween(l, 0, tB, E.inOutSine), p = v3(1.15, 1.1, 3.4).lerp(v3(1.0, 1.0, 3.0), t);
    return { cam: look(P3(p), [-0.05, 0.5, -0.15], 46), bg: LAB, vig: 0.25, labels: [], pills: [TOP(l, "UP CLOSE", "#f0c98a", 4, 9999, 32)] };
  }
  showOnly(w, ["cells", "sparkles"]);
  const u = l - tB, C = w.cells; C.root.position.set(0, 1.0, 0); C.root.rotation.set(-0.12, 0.18, 0);
  const em = seg(l, AT(311, 2) - 4, AT(311, 2) + 8) * (0.75 + 0.25 * Math.sin(f / 4)); C.set(0, 0, em);
  if (l > AT(311, 2) && l < AT(311, 2) + 26) sparkle(w, f, v3(0, 1.0, 0.4), 0.8, 12, 3, 0.25);
  lightAt(w, v3(0, 1.0, 0), { from: v3(2, 4, 6), key: 1.2, fill: 0.6, rimA: 1.4 });
  const t = tween(u, 0, len - tB, E.outCubic), p = v3(0.1, 1.2, 3.4).lerp(v3(0.25, 1.15, 2.6), t);
  return { cam: look(P3(p), [0, 0.98, 0], 46), bg: MICRO, vig: 0.35, labels: [
    { at: v3(-0.39, 1.12, 0.26), text: "TINY CELLS", color: "#f0c98a", k: seg(l, AT(292, 2) - 4, AT(292, 2) + 4), dx: -60, dy: -300 },
    { at: v3(0.39, 1.25, 0.26), text: "EMPTY SPACES", color: "#7fe7ff", k: seg(l, AT(311, 2), AT(311, 2) + 8), dx: 40, dy: -200 },
  ], pills: [TOP(u, "BALSA WOOD, MAGNIFIED", "#f0c98a", 2, 9999, 28)] };
};

// 4 · CHEMISTRY CHANGES WOOD. A conceptual molecular network: white cellulose chains held among orange lignin and
// green hemicellulose. Those two drift away and fade; small cyan groups then mark the chemically modified cellulose.
// No recipe, no conditions. A slow orbit.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["net", "sparkles"]);
  const Nt = w.net; Nt.root.position.set(0, 1.0, 0); Nt.root.scale.setScalar(0.85); Nt.root.rotation.set(0.1, -0.2 + 0.0015 * l, 0);
  const rem = tween(f, 376, 418, E.inOutSine), mod = tween(f, 432, 470, E.outCubic); Nt.set(rem, mod, f); Nt.root.updateMatrixWorld(true);
  if (f > 447 && f < 475) sparkle(w, f, v3(0, 1.0, 0.3), 0.9, 12, 4, 0.25);
  lightAt(w, v3(0, 1.0, 0), { from: v3(2, 4, 6), key: 1.3, fill: 0.6, rimA: 1.4 });
  const a = -0.25 + 0.45 * tween(l, 0, len, E.inOutSine), R = 3.2, p = v3(Math.sin(a) * R, 1.35, Math.cos(a) * R);
  const wp3 = (q: THREE.Vector3) => Nt.root.localToWorld(q.clone());
  return { cam: look(P3(p), [0, 0.98, 0], 46), bg: MICRO, vig: 0.35, labels: [
    { at: wp3(Nt.celAt), text: "CELLULOSE", color: "#ffffff", k: seg(l, 4, 12) * (1 - seg(f, 440, 446)), dx: -40, dy: -380 },
    { at: wp3(Nt.ligAt), text: "LIGNIN", color: "#ff9a3c", k: seg(l, 8, 16) * (1 - seg(f, 392, 400)), dx: -60, dy: -220 },
    { at: wp3(Nt.hemAt), text: "HEMICELLULOSE", color: "#5fd06a", k: seg(l, 12, 20) * (1 - seg(f, 392, 400)), dx: 20, dy: -300 },
    { at: wp3(Nt.celAt), text: "MODIFIED CELLULOSE", color: "#7fe7ff", k: seg(f, 447, 455), dx: 60, dy: -380 },
  ], pills: [TOP(l, "SOME PARTS REMOVED", "#ff9a3c", AT(376, 3), AT(430, 3), 30), TOP(l, "THE CELLULOSE IS CHANGED", "#7fe7ff", AT(432, 3), 9999, 30)] };
};

// 5 · IT DENSIFIES AS IT DRIES. The wet honeycomb, its cells full of water; the water evaporates in soft wisps and the
// walls fold together by themselves into a thin, dense sheet. No press is drawn. A gentle push.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["cells", "vapor", "sparkles"]);
  const C = w.cells; C.root.position.set(0, 1.0, 0); C.root.rotation.set(-0.16, 0.22, 0);
  const wat = 1 - tween(f, 521, 600, E.inOutSine), col = tween(f, 545, 604, E.inOutCubic); C.set(col, wat, 0);
  const sy = 1 - 0.84 * col; vapor(w, f, v3(0, 1.0 + 0.95 * sy, 0.1), 2.2, seg(f, 521, 530) * (1 - seg(f, 600, 625)));
  if (f > 601 && f < 628) sparkle(w, f, v3(0, 1.0, 0.3), 1.0, 12, 5, 0.25);
  lightAt(w, v3(0, 1.0, 0), { from: v3(2, 4, 6), key: 1.3, fill: 0.6, rimA: 1.4 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(-0.2, 1.6, 4.4).lerp(v3(0.1, 1.4, 3.4), t);
  return { cam: look(P3(p), [0, 0.98, 0], 46), bg: MICRO, vig: 0.35, labels: [
    { at: v3(0.1, 1.0 + 0.85 * sy, 0.25), text: "WATER EVAPORATES", color: "#5fb8ff", k: seg(f, 524, 532) * (1 - seg(f, 590, 598)), dx: 80, dy: -110 },
    { at: v3(0.0, 1.0, 0.27), text: "A THIN, DENSE FILM", color: "#ffe9b8", k: seg(f, 601, 609), dx: 0, dy: -260 },
  ], pills: [TOP(l, "IT SHRINKS ALL BY ITSELF", "#7fe7ff", AT(545, 4), AT(625, 4), 30), TOP(l, "NO MECHANICAL PRESSING", "#ffd34a", AT(627, 4), 9999, 30)] };
};

// 6 · LIGHT PASSES THROUGH. (a) A lamp shines symbolic rays at a film standing on edge: most pass through and fan out,
// a few do not. (b) Seen through the film, the patterned card stays recognisable but blurred: hazy, never glass-clear.
const s6: ShotFn = (w, f, l, cam, len) => {
  const tB = AT(741, 5);
  if (l < tB) {
    showOnly(w, ["mike", "lab", "rays", "hold0", "sparkles"]);
    const Ry = w.rays; Ry.root.position.set(0.1, 0, -0.35); Ry.root.rotation.y = 0.7; Ry.root.updateMatrixWorld(true);
    const FF = w.films[5]; FF.root.position.set(0, BASE + 0.34, 0); FF.root.rotation.y = Math.PI / 2; FF.root.scale.set(0.42, 0.68, 0.42); FF.plain.opacity = 0.6;
    const H = w.holders[0]; H.visible = true; H.position.set(0.1, 0, -0.35); H.rotation.y = Math.PI / 2 + 0.7; H.scale.set(1.75, 1, 1);
    Ry.set(tween(f, 670, 689, E.outCubic), tween(f, 689, 716, E.outCubic), f);
    const MK: V3 = [-0.8, 0, -1.65], fc = v3(0.1, 0.5, -0.35), rw = (x: number) => Ry.root.localToWorld(v3(x, 0.5, 0));
    poseMike(w, f, { at: MK, yaw: yawTo(MK, fc), look: f < 700 ? rw(-0.6) : rw(0.7), surprise: 0.6 * seg(f, 689, 696), joy: f > 716 });
    if (f > 712 && f < 736) sparkle(w, f, rw(0.9), 0.4, 8, 6, 0.25);
    lightAt(w, v3(0, 0.5, -0.4), { from: v3(2, 5, 5), key: 1.0, fill: 0.85, rimA: 1.0 });
    const t = tween(l, 0, tB, E.inOutSine), p = v3(0.1, 1.15, 3.6).lerp(v3(0.15, 1.0, 3.1), t);
    return { cam: look(P3(p), [0.0, 0.45, -0.45], 46), bg: LAB, vig: 0.22, labels: [
      { at: v3(0.1, 0.72, -0.35), text: "THE FILM", color: "#ffffff", k: seg(l, 4, 12), dx: -60, dy: -230 },
      { at: rw(0.95), text: "LIGHT SCATTERS", color: "#fff0b0", k: seg(f, 716, 724), dx: 20, dy: 230 },
    ], pills: [TOP(l, "UP TO ~80% OF LIGHT GOT THROUGH", "#fff0b0", AT(689, 5), 9999, 28)] };
  }
  showOnly(w, ["lab", "card", "hold1", "sparkles"]);
  const u = l - tB; w.card.root.position.set(0, 0, -0.95);
  const FW = 0.62, FH = 0.6, FZ = -0.62; standFilm(w, 0, 0.05, FZ, FW, FH, 1);
  lightAt(w, v3(0, 0.5, -0.6), { from: v3(2, 5, 5), key: 1.0, fill: 0.9, rimA: 1.0 });
  const t = tween(u, 0, len - tB, E.outCubic), p = v3(0.1, 0.72, 2.2).lerp(v3(0.05, 0.66, 1.75), t);
  viewThrough(w, 0, p, v3(0.05, BASE + FH / 2, FZ), FW, FH);
  return { cam: look(P3(p), [-0.05, 0.5, -0.7], 46), bg: LAB, vig: 0.22, labels: [
    { at: v3(0.05, BASE + FH * 0.9, FZ), text: "STILL HAZY", color: "#7fe7ff", k: seg(f, 756, 764), dx: 60, dy: -240 },
  ], pills: [TOP(l, "UP TO ~80% OF LIGHT GOT THROUGH", "#fff0b0", 0, 9999, 28)] };
};

// 7 · STRONG FOR ITS WEIGHT. Two conceptual tensile stands: a film strip and an aluminium strip, both pulled (gold
// arrows). Mike looks from one to the other. The comparison is strength for weight, not the same load. A slow push.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "stand0", "stand1", "sparkles"]);
  const [A, B] = w.stands; A.root.position.set(-0.72, 0, -0.45); A.root.rotation.y = 0.18; B.root.position.set(0.72, 0, -0.45); B.root.rotation.y = -0.18;
  const pk = tween(f, 826, 842, E.outBack); A.set(pk, f); B.set(pk, f);
  const MK: V3 = [0, 0, 0.05], tgt = f < 850 ? v3(-0.72, 0.8, -0.45) : v3(0.72, 0.8, -0.45);
  poseMike(w, f, { at: MK, yaw: f < 850 ? -0.5 : 0.5, look: f < 885 ? tgt : v3(0, 0.9, 3), joy: f > 878,
    arms: f > 870 ? { left: { target: reach(ballAt(f, MK), v3(-0.72, 0.8, -0.45), 0.5), weight: seg(f, 870, 878) }, right: { target: reach(ballAt(f, MK), v3(0.72, 0.8, -0.45), 0.5), weight: seg(f, 870, 878) } } : undefined });
  if (f > 870 && f < 896) sparkle(w, f, v3(0, 1.25, 0.05), 0.5, 10, 7, 0.3);
  lightAt(w, v3(0, 0.7, -0.4), { from: v3(2, 5, 5), key: 1.1, fill: 0.9, rimA: 1.0 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(0.0, 1.25, 4.1).lerp(v3(0.0, 1.1, 3.5), t);
  return { cam: look(P3(p), [0, 0.72, -0.3], 46), bg: LAB, vig: 0.22, labels: [
    { at: v3(-0.72, 0.75, -0.43), text: "WOOD FILM", color: "#7fe7ff", k: seg(l, 4, 12), dx: 0, dy: -300 },
    { at: v3(0.72, 0.75, -0.43), text: "ALUMINIUM", color: "#cfd4dc", k: seg(l, 8, 16), dx: 0, dy: -300 },
  ], pills: [TOP(l, "STRENGTH FOR ITS WEIGHT", "#ffd34a", AT(799, 6), AT(868, 6), 30), TOP(l, "COMPARABLE TO ALUMINIUM", "#ffd34a", AT(870, 6), 9999, 30)] };
};

// 8 · FLEXIBLE TOO. Two gloved hands hold a thin film by its ends and gently bend it into an arch; Mike watches from the
// bench. A close, steady frame.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "film2", "hand0", "hand1", "sparkles"]);
  const F = w.films[2]; F.root.visible = true; F.root.position.set(0, 0.62, 0); F.root.rotation.set(Math.PI / 2 - 0.35, 0, 0); F.root.scale.set(1.05, 0.5, 1.05); F.plain.opacity = 0.62;
  const bk = 0.6 * tween(f, 912, 942, E.inOutSine) * (1 - 0.25 * tween(f, 950, 966, E.inOutSine)); F.bend(bk); F.root.updateMatrixWorld(true);
  ([-1, 1] as const).forEach((side, i) => { const e = F.endAt(bk, side), p = F.root.localToWorld(e.p.clone()), H = w.hands[i];
    H.root.visible = true; H.root.scale.setScalar(0.42);
    const inner = F.root.localToWorld(F.pointAt(bk, side * 0.42)), dir = inner.clone().sub(p).normalize();
    H.root.position.copy(p).addScaledVector(dir, -0.1).add(v3(0, 0.045, 0)); H.root.lookAt(H.root.position.clone().sub(dir)); void e; });
  const MK: V3 = [-0.25, 0, -1.05];
  poseMike(w, f, { at: MK, yaw: 0.15, look: v3(0, 0.7, 0), surprise: 0.5 * seg(f, 930, 940), joy: f > 942, lift: 0.06 * seg(f, 942, 946) * (1 - seg(f, 950, 956)) });
  if (f > 942 && f < 966) sparkle(w, f, v3(0, 0.95, 0), 0.4, 8, 8, 0.25);
  lightAt(w, v3(0, 0.6, 0), { from: v3(2, 5, 5), key: 1.1, fill: 0.9, rimA: 1.0 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(0.1, 1.05, 2.9).lerp(v3(0.05, 0.98, 2.55), t);
  return { cam: look(P3(p), [0, 0.6, -0.25], 46), bg: LAB, vig: 0.22, labels: [], pills: [TOP(l, "THIN AND FLEXIBLE", "#7fe7ff", 6, 9999, 32)] };
};

// 9 · FUTURE MATERIALS? (a) A speculative display on glowing plinths: a packaging box, a curved panel, a window panel,
// each with a hologram outline (hypothetical). (b) A tiny lab sample beside a ghost roll: making lots of it is the
// challenge. A slow drift.
const s9: ShotFn = (w, f, l, cam, len) => {
  const tB = AT(1047, 8);
  if (l < tB) {
    showOnly(w, ["mike", "lab", "products", "sparkles"]);
    const Pr = w.products; Pr.root.position.set(0.25, 0, -0.6); Pr.root.scale.setScalar(0.92); Pr.roll.visible = false;
    Pr.items.forEach((it, i) => { const k = tween(f, 990 + 8 * i, 1002 + 8 * i, E.outBack); it.scale.setScalar(Math.max(1e-3, k)); it.rotation.y = 0.3 * Math.sin(f / 30 + i); it.position.y = 0.36 + 0.03 * Math.sin(f / 14 + i); });
    const MK: V3 = [-1.0, 0, 0.25], tgt = v3(0.25 - 0.74 + 0.74 * Math.min(2, Math.floor(seg(f, 990, 1030) * 3)), 0.6, -0.6);
    poseMike(w, f, { at: MK, yaw: yawTo(MK, v3(0.25, 0.5, -0.6)), look: tgt, joy: f > 1018 && f < 1040, arms: { right: { target: reach(ballAt(f, MK), tgt, 0.55), weight: seg(f, 990, 998) } } });
    if (f > 997 && f < 1024) sparkle(w, f, v3(0.15, 0.85, -0.55), 0.9, 12, 9, 0.25);
    lightAt(w, v3(0, 0.5, -0.5), { from: v3(2, 5, 5), key: 1.0, fill: 0.85, rimA: 1.1 });
    const t = tween(l, 0, tB, E.inOutSine), p = v3(-0.3, 1.35, 4.7).lerp(v3(-0.2, 1.25, 4.3), t);
    const it = (i: number) => Pr.items[i].getWorldPosition(v3(0, 0, 0)).add(v3(0, 0.3, 0));
    return { cam: look(P3(p), [-0.22, 0.5, -0.4], 46), bg: LAB, vig: 0.22, labels: [
      { at: it(0), text: "PACKAGING?", color: "#b4f0a0", k: seg(f, 1000, 1008), dx: -20, dy: -250 },
      { at: it(1), text: "PANELS?", color: "#b4f0a0", k: seg(f, 1008, 1016), dx: 0, dy: -360 },
      { at: it(2), text: "WINDOWS?", color: "#b4f0a0", k: seg(f, 1016, 1024), dx: 20, dy: -250 },
    ], pills: [TOP(l, "IT MIGHT REPLACE SOME PLASTICS", "#b4f0a0", AT(997, 8), 9999, 28)] };
  }
  showOnly(w, ["mike", "lab", "products", "film3", "tray1", "sparkles"]);
  const u = l - tB, Pr = w.products; Pr.root.position.set(0.35, 0, -0.65); Pr.plinths.forEach((p) => (p.visible = false));
  const kr = tween(u, 2, 18, E.outBack); Pr.roll.scale.setScalar(Math.max(1e-3, kr)); Pr.roll.rotation.y = -0.1; Pr.roll.position.set(0, 0, 0);
  w.trays[1].position.set(-0.5, 0, 0.3); w.trays[1].scale.setScalar(0.55); w.trays[1].rotation.y = 0.25;
  const F = w.films[3]; F.root.visible = true; F.root.position.set(-0.5, 0.034, 0.3); F.root.rotation.set(-Math.PI / 2, 0, 0.25); F.root.scale.set(0.22, 0.3, 0.22); F.plain.opacity = 0.7;
  const MK: V3 = [-1.05, 0, -0.3];
  poseMike(w, f, { at: MK, yaw: yawTo(MK, v3(0, 0.3, -0.3)), look: f < 1080 ? v3(-0.5, 0.05, 0.3) : v3(0.35, 0.4, -0.65), surprise: 0.5 * seg(f, 1088, 1094),
    arms: { right: { target: reach(ballAt(f, MK), f < 1080 ? v3(-0.5, 0.1, 0.3) : v3(0.35, 0.4, -0.65), 0.5), weight: seg(u, 4, 12) } } });
  lightAt(w, v3(0, 0.4, -0.3), { from: v3(2, 5, 5), key: 1.0, fill: 0.85, rimA: 1.1 });
  const t = tween(u, 0, len - tB, E.inOutSine), p = v3(-0.2, 1.45, 4.3).lerp(v3(-0.15, 1.35, 3.9), t);
  return { cam: look(P3(p), [-0.2, 0.38, -0.3], 46), bg: LAB, vig: 0.22, labels: [
    { at: v3(-0.5, 0.04, 0.3), text: "A LAB SAMPLE", color: "#7fe7ff", k: seg(u, 6, 14), dx: -40, dy: -330 },
    { at: v3(0.35, 0.62, -0.65), text: "MAKING LOTS?", color: "#ffd34a", k: seg(f, 1060, 1068), dx: 20, dy: -280 },
  ], pills: [TOP(l, "SCALING UP IS STILL A CHALLENGE", "#ffd34a", tB, 9999, 28)] };
};

// 10 · NATURE INSPIRES INNOVATION. Mike waves between a balsa sample and the hazy film; the camera rises and pulls back
// to the big window and the green forest outside.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "sparkles"]);
  standVeneer(w, 0, -0.75, -0.2, 0.36, 0.5, 0, 0.25); standFilm(w, 4, 0.75, -0.2, 0.36, 0.5, 1, -0.25); w.films[4].plain.opacity = 0.6;
  const tF = AT(1189, 9), MK: V3 = [0, 0, 0.05], ball = ballAt(f, MK);
  const wv = tween(l, tF - 4, tF + 6, E.outBack) * (1 - tween(l, len - 22, len - 8, E.inOutSine));
  poseMike(w, f, { at: MK, yaw: l < 30 ? -0.6 + 1.2 * seg(l, 6, 26) : 0, look: l < 30 ? v3(-0.75 + 1.5 * seg(l, 6, 26), 0.4, -0.2) : v3(0, 1.0, 5), joy: l > tF - 6,
    arms: wv > 0 ? { right: { target: wave(ball, l, 1.2), weight: wv } } : {} });
  if (l > tF && l < tF + 30) sparkle(w, f, v3(MK[0], 1.25, MK[2]), 0.45, 12, 10, 0.3);
  lightAt(w, v3(0, 0.6, -0.2), { from: v3(2, 5, 5), key: 1.05, fill: 0.9, rimA: 1.1 });
  const t = tween(l, 8, len - 6, E.inOutCubic), p = v3(0.05, 0.95, 3.5).lerp(v3(0.1, 1.45, 5.0), t), c = v3(0, 0.5, -0.2).lerp(v3(0.05, 1.15, -1.6), t);
  return { cam: look(P3(p), P3(c), 46), bg: LAB, vig: 0.2, labels: [
    { at: v3(-0.75, 0.6, -0.2), text: "WOOD", color: "#f0c98a", k: seg(l, 8, 16) * (1 - seg(l, 60, 68)), dx: -20, dy: -200 },
    { at: v3(0.75, 0.6, -0.2), text: "WOOD FILM", color: "#7fe7ff", k: seg(l, 18, 26) * (1 - seg(l, 60, 68)), dx: 20, dy: -200 },
  ], pills: [TOP(l, "COULD WOOD SHAPE TOMORROW?", "#7fdc8a", AT(1142, 9), 9999, 30)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = woodScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 35, kind: "chime", variant: "sparkle", label: "transparent" },
  { frame: 153, kind: "pop", label: "Sweden" },
  { frame: 266, kind: "whoosh", variant: "soft", label: "into the microscope" },
  { frame: 311, kind: "chime", variant: "glint", label: "empty spaces" },
  { frame: 376, kind: "whoosh", variant: "soft", label: "parts removed" },
  { frame: 447, kind: "pop", label: "cellulose changed" },
  { frame: 601, kind: "chime", variant: "glint", label: "dense film" },
  { frame: 689, kind: "chime", variant: "sparkle", label: "eighty percent" },
  { frame: 828, kind: "pop", label: "pull" },
  { frame: 942, kind: "pop", label: "bend" },
  { frame: 1000, kind: "pop", label: "packaging" },
  { frame: 1189, kind: "chime", variant: "sparkle", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const wood: Film = {
  meta: { title: "Scientists Made Transparent Wood!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 30,
    score: { tempo: BPM, form: "mystery lab cells chemistry drying light strong flex future finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
