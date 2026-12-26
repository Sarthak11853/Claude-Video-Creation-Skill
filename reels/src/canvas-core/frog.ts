// THE FROG THAT BECOMES ALMOST INVISIBLE! A ~44 s vertical (9:16) 3D cartoon explainer about Fleischmann's glass frog
// (Hyalinobatrachium fleischmanni), narrated. An established finding (Taboada et al. 2022, Science 378: 1315-1320), not
// a new discovery.
//
// Story in three sentences:
//   Setup:          a small green glass frog sleeps upside down under a backlit rainforest leaf, and light passes
//                   through its limbs and underside; Mike, on a separate twig, is astonished.
//   Transformation: red blood cells absorb light and would give the frog away, so when it rests it moves about 89 % of
//                   them into its liver and becomes two to three times more transparent; packed tightly, they do not
//                   clot; when it wakes, the cells return and it becomes less transparent.
//   Payoff:         the sleeping frog stays hard to spot in the rainforest.
// The token: the soft red disc (the red blood cell) and the white liver that hides them (shots 4, 5, 7, 8).
//
// Honesty: every internal view is a SIMPLIFIED, NON-GRAPHIC EDUCATIONAL ILLUSTRATION, not actual imaging; the frog is
// never shown invisible (eyes, organs and bones always show); no blood outside the body; 89 % is of the red blood cells
// (not of all blood; plasma and some cells keep circulating); 2-3x is a relative change in transparency measured at rest;
// no clotting was observed and how is not fully understood; camouflage is a likely benefit, not immunity; no handling.
//
// Clock: the narration (Kokoro, voice af_heart; films/frog/narration.json, baked in frogVoice.ts) is measured first;
// every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line, and each event lands on the word that
// names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./frogVoice";
import { frogScore } from "./frogScore";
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
import { buildWorld, showOnly, underLeaf, type World, type Frog, type Leaf } from "./frogWorld";
import { groundH } from "./sandboxWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1315) on the 22-bar score: 1320
const CUTS = [0, 9, 17, 23, 32, 41, 51, 60, 69, 77].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["INVISIBLE WHILE SLEEPING?", "MEET THE GLASS FROG", "HIDING ON LEAVES", "THE BLOOD PROBLEM", "89% OF RED BLOOD CELLS", "TWO TO THREE TIMES CLEARER", "A HIDDEN STORAGE SPACE", "WHEN IT WAKES UP", "NATURE'S CAMOUFLAGE", "COULD YOU DO THAT?"];
const TITLE_ACCENT = ["#9fe86a", "#ffd34a", "#9fe86a", "#ff7a7a", "#ff8a8a", "#7fe7d0", "#e8f4ff", "#ffc070", "#9fe86a", "#ffd34a"];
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
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(14,20,12,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(14,22,14,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const TOP = (l: number, text: string, color: string, a = 6, b = 9999, px = 32, y = 0.255): Pill => ({ x: 0.5, y, text, color, k: seg(l, a, a + 8) * (1 - seg(l, b, b + 6)), px });
const NOTE = ["ILLUSTRATION · HYALINOBATRACHIUM FLEISCHMANNI", "ILLUSTRATION · FLEISCHMANN'S GLASS FROG", "ILLUSTRATION · RESTING BY DAY", "SIMPLIFIED DIAGRAM · NOT ACTUAL IMAGING",
  "SIMPLIFIED DIAGRAM · TABOADA ET AL. (2022)", "ILLUSTRATION · SAME FRAMING AND LIGHT", "SIMPLIFIED DIAGRAM · NOT ACTUAL IMAGING", "ILLUSTRATION · SIMPLIFIED DIAGRAM",
  "ILLUSTRATION · FICTIONAL REMOTE CAMERA", "ILLUSTRATION"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#9fe86a", k: seg(l, 4, 10), px: 22 });
const JUNGLE: Sky = { top: "#5f8f3a", mid: "#b8d07a", low: "#f2dfa0" };
const GOLD: Sky = { top: "#6a7a3a", mid: "#e8b860", low: "#ffd890" };
const STUDIO: Sky = { top: "#0c2228", mid: "#14363a", low: "#1e4a44" };
const DUSK: Sky = { top: "#3a3a5a", mid: "#b07a6a", low: "#f0b070" };
const CANOPY: Sky = { top: "#cfe8a0", mid: "#a8d070", low: "#6a9a3a" };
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
const lerpSky = (a: Sky, b: Sky, k: number): Sky => { const c = (x: string, y: string) => "#" + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString(); return { top: c(a.top!, b.top!), mid: c(a.mid!, b.mid!), low: c(a.low!, b.low!) }; };
const wp = (o: THREE.Object3D) => o.getWorldPosition(v3(0, 0, 0));

// ---------------------------------------------------------------- the layout (constant; set every frame so any frame renders alone)
const at = (x: number, z: number, dy = 0) => v3(x, groundH(x, z) + dy, z);
const BR = at(-4, 3, 1.9), SA = v3(70, 0, 70), MKG = at(-2.2, 5.6);
const FROG_S = 0.42, MODEL_S = 1.35;
const layout = (w: World) => {
  w.branch.root.position.copy(BR); w.branch.root.rotation.set(0, 0.3, 0);
  w.branch.twig.position.copy(BR).add(v3(0.75, -0.55, 1.25)); w.branch.twig.rotation.set(0, -0.35, 0);
  w.studio.root.position.copy(SA);
  w.monitor.root.position.copy(MKG).add(v3(0.7, 0, 0.1)); w.monitor.root.rotation.set(0, -0.6, 0);
  w.frog.root.position.set(0, -50, 0); w.frogB.root.position.set(0, -50, 0);
};
// the frog clings upside down under a leaf: its belly toward the leaf, its back toward the ground, its head toward the tip
const QX = new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), -Math.PI / 2);
const slope = (y: number) => Math.atan(-0.32 * y + 0.36 * Math.cos(9 * y));
const attachQ = (lf: Leaf, yaw: number, y = HY) => { lf.root.updateMatrixWorld(true); const q = lf.root.getWorldQuaternion(new THREE.Quaternion()); return q.multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), slope(y))).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), yaw)).multiply(QX); };
const attachP = (lf: Leaf, x: number, y: number, s = FROG_S) => lf.root.localToWorld(underLeaf(lf, x, y, (0.125 * s) / lf.L));
const attach = (fr: Frog, lf: Leaf, x: number, y: number, yaw = 0, s = FROG_S) => { fr.root.position.copy(attachP(lf, x, y, s)); fr.root.quaternion.copy(attachQ(lf, yaw, y)); fr.root.scale.setScalar(s); fr.root.updateMatrixWorld(true); };
const HOME = (w: World) => w.branch.home, NEXT = (w: World) => w.branch.next;
const HX = 0.02, HY = 0.5, HYAW = 0.15;                                   // the frog's resting spot on its home leaf
const frogAt = (w: World, fr: Frog, p: THREE.Vector3) => fr.root.localToWorld(p.clone());   // a point in frog units -> world
const leafN = (lf: Leaf) => v3(0, 0, 1).applyQuaternion(lf.root.getWorldQuaternion(new THREE.Quaternion()));
const model = (fr: Frog, p: THREE.Vector3, yaw: number, s = MODEL_S) => { fr.root.position.copy(p).add(v3(0, 0.15 * s, 0)); fr.root.quaternion.setFromEuler(new THREE.Euler(0.12, yaw, 0)); fr.root.scale.setScalar(s); fr.root.updateMatrixWorld(true); };

// ---------------------------------------------------------------- the frame
type Split = { x: number; apply: (w: World) => void };
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number; split?: Split };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "frogWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "frogCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  layout(w);
  for (const fr of [w.frog, w.frogB, w.modelA, w.modelB]) fr.set({ rest: 0, eyes: 0, pose: 0, f });
  for (const lf of w.branch.leaves) lf.mat.emissiveIntensity = lf.mat.userData.g0 ?? 0.3;
  w.branch.home.mat.emissiveIntensity = 0.32; (w.props.glint.material as THREE.MeshBasicMaterial).opacity = 0;
  w.fog.color.set("#b9cf8a"); w.fog.near = 14; w.fog.far = 60; w.key.color.set("#ffd9a0"); w.fill.color.set("#e6f4c0"); w.fill.groundColor.set("#6a8a3c");
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 900; cam.near = 0.01;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  const face = () => { for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); } if (w.props.glint.visible) w.props.glint.quaternion.copy(cam.quaternion); };
  face(); w.scene.updateMatrixWorld(true);
  sky(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  if (out.split && out.split.x < 0.999) {
    out.split.apply(w); w.scene.updateMatrixWorld(true);
    ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.beginPath(); ctx.rect(env.W * out.split.x, 0, env.W * (1 - out.split.x), env.H); ctx.clip();
    sky(ctx, env, out.bg);
    draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
    ctx.restore();
    ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); const x = env.W * out.split.x;
    const g = ctx.createLinearGradient(x - 14, 0, x + 14, 0); g.addColorStop(0, "rgba(200,255,230,0)"); g.addColorStop(0.5, "rgba(220,255,240,0.95)"); g.addColorStop(1, "rgba(200,255,230,0)");
    ctx.fillStyle = g; ctx.fillRect(x - 14, 0, 28, env.H); ctx.restore();
  }
  vignette(ctx, env, out.vig ?? 0.28, "#061006");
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
const yawTo = (a: V3, p: THREE.Vector3) => Math.atan2(p.x - a[0], p.z - a[2]);
const pulse = (f: number, a: number, up = 4, down = 18) => seg(f, a, a + up) * (1 - seg(f, a + up, a + up + down));
// a camera below the leaf: from the frog F, out along the leaf's downward normal, swung around by `ang` and pulled to `d`
const under = (w: World, F: THREE.Vector3, d: number, ang: number, drop = 0.75) => { const n = leafN(HOME(w)).multiplyScalar(-1), side = v3(Math.cos(ang), 0, Math.sin(ang));
  return F.clone().add(n.multiplyScalar(drop * d)).add(side.multiplyScalar(d * Math.sqrt(1 - drop * drop))); };
const mikeOnTwig = (w: World, x = 0.15) => P3(w.branch.twig.localToWorld(v3(x, 0.06, 0)));
const homeFrog = (w: World, rest: number, eyes: number, pose = 0) => { attach(w.frog, HOME(w), HX, HY, HYAW); w.frog.set({ rest, eyes, pose, f: 0 }); return frogAt(w, w.frog, v3(0, 0, 0.05)); };
const glow = (w: World, k: number) => { HOME(w).mat.emissiveIntensity = k; };

// 1 · INVISIBLE WHILE SLEEPING? A quick macro push-in from below on a small glass frog asleep upside down under a backlit
// leaf; on "see-through" the light through the leaf rises and its limbs and underside turn clearer (it never vanishes:
// the eyes, organs and bones still show). A cut to Mike, on his own twig nearby, astonished.
const s1: ShotFn = (w, f, l) => {
  const tC = 88;
  const k = tween(f, 36, 62, E.inOutSine);
  if (l < tC) {
    showOnly(w, ["frog", "branch", "jungle", "sparkles"]);
    const F = homeFrog(w, k, 0); w.frog.set({ rest: k, eyes: 0, pose: 0, f });
    glow(w, 0.3 + 0.35 * k);
    if (f > 38) sparkle(w, f, F, 0.12, 8, 3, 0.12 * seg(f, 38, 46));
    lightAt(w, F, { from: F.clone().add(v3(1.5, -2.2, 2.0)), key: 0.9, fill: 1.0, rimA: 1.3, rimB: 1.0 });
    const t = tween(l, 0, tC, E.outCubic), p = under(w, F, 1.05 - 0.4 * t, 2.2, 0.62);
    return { cam: look(P3(p), P3(F.clone().add(v3(0, 0.02, 0))), 40), bg: CANOPY, vig: 0.3, exposure: 1.02, labels: [
      { at: frogAt(w, w.frog, v3(0.2, -0.08, -0.1)), text: "CLEARER LIMBS", color: "#9fe86a", k: seg(f, 50, 58), dx: 150, dy: 200 },
    ] };
  }
  showOnly(w, ["mike", "frog", "branch", "twig", "jungle"]);
  const F = homeFrog(w, 1, 0); glow(w, 0.6);
  const MK = mikeOnTwig(w);
  poseMike(w, f, { at: MK, yaw: yawTo(MK, F), look: F, surprise: tween(f, 92, 100, E.outBack), lift: 0.04 * pulse(f, 92, 4, 14), scale: 0.42,
    arms: { left: { target: ballAt(f, MK, false, 0.42).add(v3(-0.12, 0.12, 0.1)), weight: seg(f, 92, 98) }, right: { target: ballAt(f, MK, false, 0.42).add(v3(0.12, 0.12, 0.1)), weight: seg(f, 92, 98) } } });
  lightAt(w, F, { from: F.clone().add(v3(-2, 2, 3)), key: 1.0, fill: 1.0 });
  const mb = ballAt(f, MK, false, 0.42), mid = mb.clone().lerp(F, 0.5), t = tween(l, tC, 135, E.inOutSine);
  const dd = F.clone().sub(mb).setY(0).normalize(), perp = v3(dd.z, 0, -dd.x);
  const p = mid.clone().add(perp.multiplyScalar(2.0 - 0.15 * t)).add(dd.clone().multiplyScalar(-0.7)).add(v3(0, -0.6, 0));
  return { cam: look(P3(p), P3(mid.clone().add(v3(0, 0.08, 0))), 50), bg: CANOPY, vig: 0.28, labels: [
    { at: frogAt(w, w.frog, v3(0, 0, 0)), text: "A SLEEPING GLASS FROG", color: "#9fe86a", k: seg(f, 104, 112), dx: 0, dy: -170 },
  ] };
};
const camRel = (p: THREE.Vector3, _c: THREE.Vector3, _rx: number, _uy: number, _fz: number) => p.clone();

// 2 · MEET THE GLASS FROG. A gentle side orbit on the frog, awake: lime-green back, pale translucent underside, golden
// eyes, toes with round pads holding the leaf. Mike watches from his own twig behind, without touching.
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "frog", "branch", "twig", "jungle"]);
  const F = homeFrog(w, 0.4, 1, 0.15); w.frog.set({ rest: 0.4, eyes: 1, pose: 0.15, f }); glow(w, 0.45);
  const MK = mikeOnTwig(w, 0.3); poseMike(w, f, { at: MK, yaw: yawTo(MK, F), look: F, scale: 0.42, joy: f > 200 });
  lightAt(w, F, { from: F.clone().add(v3(2, -1.2, 2.2)), key: 1.0, fill: 1.0, rimA: 1.5, rimB: 1.2 });
  const t = tween(l, 0, 120, E.inOutSine), p = under(w, F, 0.68, 0.9 + 0.6 * t, 0.5);
  return { cam: look(P3(p), P3(F.clone().add(v3(0, 0.01, 0))), 40), bg: CANOPY, vig: 0.28, labels: [
    { at: frogAt(w, w.frog, v3(0.09, 0.1, 0.33)), text: "GOLDEN EYES", color: "#ffd34a", k: seg(f, 158, 166) * (1 - seg(f, 196, 202)), dx: 150, dy: -230 },
    { at: frogAt(w, w.frog, v3(-0.17, -0.02, -0.05)), text: "SEE-THROUGH UNDERSIDE", color: "#9fe86a", k: seg(f, 207, 215), dx: -100, dy: -260 },
  ], pills: [TOP(l, "FLEISCHMANN'S GLASS FROG", "#9fe86a", 14, 9999, 30)] };
};

// 3 · HIDING ON LEAVES. A slow low-angle track under the broad leaves; the one sleeping frog is tucked against its leaf,
// blending with the green light (still visible).
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["frog", "branch", "jungle", "sparkles"]);
  const F = homeFrog(w, 1, 0); w.frog.set({ rest: 1, eyes: 0, pose: 0, f }); glow(w, 0.55);
  for (const lf of w.branch.leaves.slice(1)) lf.mat.emissiveIntensity = 0.3;
  lightAt(w, F, { from: F.clone().add(v3(1, -2, 2)), key: 0.8, fill: 1.0 });
  const t = tween(l, 0, 90, E.inOutSine), p = under(w, F, 1.0 - 0.22 * t, 2.9 - 0.5 * t, 0.58), c = F.clone().add(v3(-0.12 + 0.12 * t, 0.02, 0.05 - 0.05 * t));
  return { cam: look(P3(p), P3(c), 44), bg: CANOPY, vig: 0.32, labels: [
    { at: F.clone(), text: "RESTING BY DAY", color: "#9fe86a", k: seg(f, 279, 287), dx: 0, dy: -220 },
  ], pills: [TOP(l, "UNDER GREEN LEAVES", "#9fe86a", AT(286, 2), 9999, 30)] };
};

// 4 · THE BLOOD PROBLEM. A push into the awake frog from below (thin red vessels showing), then a match cut to the large
// see-through educational model: soft red discs, red blood cells, flowing inside the vessels (never outside the body).
const SC = (w: World) => w.studio.root.position.clone();
const s4: ShotFn = (w, f, l) => {
  const tC = AT(372, 3);
  if (l < tC) {
    showOnly(w, ["frog", "branch", "jungle"]);
    const F = homeFrog(w, 0, 1, 0.1); w.frog.set({ rest: 0, eyes: 1, pose: 0.1, f }); glow(w, 0.5);
    lightAt(w, F, { from: F.clone().add(v3(1.5, -2, 2)), key: 0.9, fill: 1.0 });
    const t = tween(l, 0, tC, E.inCubic), p = under(w, F, 0.7 - 0.25 * t, 1.6, 0.62);
    return { cam: look(P3(p), P3(F), 40), bg: CANOPY, vig: 0.3 };
  }
  showOnly(w, ["modelA", "studio", "standA"]);
  w.fog.far = 400; const S0 = SC(w); w.standA.root.position.copy(S0); model(w.modelA, S0.clone().add(v3(0, 0.93, 0)), Math.PI + 0.45); w.modelA.set({ rest: 0, f });
  const M = frogAt(w, w.modelA, v3(0, 0, 0));
  lightAt(w, M, { from: M.clone().add(v3(-3, 5, 4)), key: 0.9, fill: 0.9, rimA: 1.4, rimB: 1.4 }); w.fill.color.set("#cfffee"); w.fill.groundColor.set("#1a3a3a");
  const t = tween(l, tC, 135, E.outCubic), p = M.clone().add(v3(0.15 - 0.1 * t, 2.0 - 0.3 * t, 1.5 - 0.25 * t));
  return { cam: look(P3(p), P3(M.clone().add(v3(0, -0.05, 0.05))), 44), bg: STUDIO, vig: 0.3, labels: [
    { at: frogAt(w, w.modelA, v3(0.13, -0.02, -0.1)), text: "RED BLOOD CELLS", color: "#ff7a7a", k: seg(f, 376, 384), dx: 130, dy: -220 },
  ], pills: [TOP(l, "THEY ABSORB LIGHT", "#ff8a8a", AT(396, 3), 9999, 30)] };
};

// 5 · 89% OF RED BLOOD CELLS. Two matching models side by side: ACTIVE, discs circulating; RESTING, most discs gathering
// into the liver while some keep circulating. Organs stay in place. Mike points at the comparison.
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["modelA", "modelB", "studio", "standA", "standB", "mike"]);
  w.fog.far = 400; const S0 = SC(w), A0 = S0.clone().add(v3(-0.62, 0, -0.1)), B0 = S0.clone().add(v3(0.62, 0, -0.1));
  w.standA.root.position.copy(A0); w.standB.root.position.copy(B0);
  model(w.modelA, A0.clone().add(v3(0, 0.93, 0)), Math.PI + 0.12, 1.15); model(w.modelB, B0.clone().add(v3(0, 0.93, 0)), Math.PI - 0.12, 1.15);
  const k = tween(f, 523, 604, E.inOutSine); w.modelA.set({ rest: 0, f }); w.modelB.set({ rest: k, f: f + 40 });
  const MK: V3 = P3(S0.clone().add(v3(0.0, 0, 0.3))), tgt = frogAt(w, w.modelB, w.modelB.liverAt);
  poseMike(w, f, { at: MK, yaw: yawTo(MK, S0.clone().add(v3(0.4, 0, 0))), look: tgt, joy: f > 600,
    arms: f > 540 ? { right: { target: reach(ballAt(f, MK), tgt, 0.55), weight: seg(f, 540, 550) } } : {} });
  const C = S0.clone().add(v3(0, 1.05, 0));
  lightAt(w, C, { from: C.clone().add(v3(-3, 5, 4)), key: 0.9, fill: 0.9, rimA: 1.4, rimB: 1.4 }); w.fill.color.set("#cfffee"); w.fill.groundColor.set("#1a3a3a");
  const t = tween(l, 0, 135, E.inOutSine), p = C.clone().add(v3(-0.1 + 0.2 * t, 2.1, 2.2));
  return { cam: look(P3(p), P3(C.clone().add(v3(0, -0.45, -0.1))), 46), bg: STUDIO, vig: 0.28, labels: [
    { at: frogAt(w, w.modelA, v3(0, 0.12, 0)), text: "ACTIVE", color: "#ff8a8a", k: seg(f, 488, 496), dx: 0, dy: -170 },
    { at: frogAt(w, w.modelB, v3(0, 0.12, 0)), text: "RESTING", color: "#7fe7d0", k: seg(f, 488, 496), dx: 0, dy: -170 },
    { at: tgt, text: "INTO THE LIVER", color: "#e8f4ff", k: seg(f, 596, 604), dx: 60, dy: 170 },
  ], pills: [TOP(l, "≈89% OF RED BLOOD CELLS", "#ff8a8a", AT(546, 4), 9999, 32, 0.3)] };
};

// 6 · TWO TO THREE TIMES CLEARER. The same frog, same leaf, same framing and light: awake on the left, resting on the
// right, revealed by a gentle wipe. The resting frog lets more light through; eyes, organs and bones still show.
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["frog", "branch", "jungle"]);
  glow(w, 0.55);
  const F = homeFrog(w, 0, 0); w.frog.set({ rest: 0, eyes: 0, pose: 0, f });
  lightAt(w, F, { from: F.clone().add(v3(1.2, -2.2, 2)), key: 0.85, fill: 1.0, rimA: 1.2, rimB: 1.0 });
  const p = under(w, F, 0.62, 1.75, 0.66);
  const x = 1 - 0.36 * tween(f, 636, 664, E.inOutCubic);
  return { cam: look(P3(p), P3(F), 40), bg: CANOPY, vig: 0.3,
    split: { x, apply: (ww) => { ww.frog.set({ rest: 1, eyes: 0, pose: 0, f }); } },
    pills: [
      { x: 0.32, y: 0.64, text: "AWAKE", color: "#ff8a8a", k: seg(f, 640, 648), px: 34 },
      { x: 0.84, y: 0.64, text: "RESTING", color: "#7fe7d0", k: seg(f, 664, 672), px: 34 },
      TOP(l, "2–3× MORE TRANSPARENT", "#7fe7d0", AT(700, 5), 9999, 32),
    ] };
};

// 7 · A HIDDEN STORAGE SPACE. A controlled orbit around the resting model: the red discs packed closely inside the white,
// reflective liver, organised, not blocking other vessels. Mike examines the model. No intervention, no medical claim.
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["modelB", "studio", "standB", "mike", "sparkles"]);
  w.fog.far = 400; const S0 = SC(w); w.standB.root.position.copy(S0); model(w.modelB, S0.clone().add(v3(0, 0.93, 0)), Math.PI + 0.6 - 0.5 * tween(l, 0, 135, E.inOutSine)); w.modelB.set({ rest: 1, f: f + 40 });
  const L = frogAt(w, w.modelB, w.modelB.liverAt), MK: V3 = P3(S0.clone().add(v3(-0.95, 0, 0.55)));
  poseMike(w, f, { at: MK, yaw: yawTo(MK, L), look: L, joy: f > 870 });
  if (f > 813) sparkle(w, f, L, 0.16, 6, 7, 0.12 * seg(f, 813, 820));
  lightAt(w, L, { from: L.clone().add(v3(-3, 5, 4)), key: 0.9, fill: 0.9, rimA: 1.4, rimB: 1.4 }); w.fill.color.set("#cfffee"); w.fill.groundColor.set("#1a3a3a");
  const t = tween(l, 0, 135, E.inOutSine), p = L.clone().add(v3(0.35 - 0.15 * t, 1.25, 1.05 - 0.15 * t));
  return { cam: look(P3(p), P3(L.clone().add(v3(-0.1, -0.1, 0))), 44), bg: STUDIO, vig: 0.3, labels: [
    { at: L.clone(), text: "LIVER", color: "#e8f4ff", k: seg(f, 779, 787), dx: 120, dy: -200 },
    { at: L.clone().add(v3(0.05, 0.02, 0.05)), text: "PACKED TIGHTLY", color: "#ff8a8a", k: seg(f, 813, 821), dx: 110, dy: 210 },
  ], pills: [TOP(l, "NO CLOTS OBSERVED", "#7fe7d0", AT(851, 6), 9999, 30)] };
};

// 8 · WHEN IT WAKES UP. Dusk: the same frog opens its eyes, untucks and steps across to the next leaf (no sudden colour
// change); a match cut to the model as the discs flow out of the liver back into the vessels.
const s8: ShotFn = (w, f, l) => {
  const tC = AT(960, 7);
  if (l < tC) {
    showOnly(w, ["frog", "branch", "jungle"]);
    w.fog.color.set("#c09070"); w.key.color.set("#ffb070"); w.fill.color.set("#f0c8a0"); w.fill.groundColor.set("#4a3a3a"); glow(w, 0.32);
    for (const lf of w.branch.leaves) lf.mat.emissive.set("#ffc890");
    const eyes = tween(f, 916, 924, E.outQuad), pose = tween(f, 922, 934, E.inOutSine), mv = tween(f, 930, 956, E.inOutSine);
    const pA = attachP(HOME(w), HX, HY), qA = attachQ(HOME(w), HYAW), pB = attachP(NEXT(w), 0.0, 0.45), qB = attachQ(NEXT(w), -0.4, 0.45);
    const P = pA.clone().lerp(pB, mv).add(leafN(HOME(w)).multiplyScalar(-0.06 * Math.sin(Math.PI * mv)));
    w.frog.root.position.copy(P); w.frog.root.quaternion.copy(qA.clone().slerp(qB, mv)); w.frog.root.scale.setScalar(FROG_S); w.frog.root.updateMatrixWorld(true);
    w.frog.set({ rest: 1 - 0.3 * pose, eyes, pose: pose * (1 - 0.6 * Math.max(0, mv - 0.8) * 5), f });
    const C = pA.clone().lerp(pB, 0.5);
    lightAt(w, C, { from: C.clone().add(v3(2, -1.5, 2)), key: 0.85, fill: 0.9, rimA: 0.9, rimB: 1.4 });
    const p = under(w, C, 1.0, 1.3, 0.45);
    const out = { cam: look(P3(p), P3(C), 42), bg: DUSK, vig: 0.32, exposure: 0.98 } as Out;
    return out;
  }
  showOnly(w, ["modelA", "studio", "standA"]);
  w.fog.far = 400; const S0 = SC(w); w.standA.root.position.copy(S0); model(w.modelA, S0.clone().add(v3(0, 0.93, 0)), Math.PI + 0.45);
  const k = 1 - tween(f, 962, 1012, E.inOutSine); w.modelA.set({ rest: k, f });
  const M = frogAt(w, w.modelA, v3(0, 0, 0));
  lightAt(w, M, { from: M.clone().add(v3(-3, 5, 4)), key: 0.9, fill: 0.9, rimA: 1.4, rimB: 1.4 }); w.fill.color.set("#cfffee"); w.fill.groundColor.set("#1a3a3a");
  const t = tween(l, tC, 135, E.outCubic), p = M.clone().add(v3(-0.2 + 0.15 * t, 2.0 - 0.3 * t, 1.5 - 0.25 * t));
  return { cam: look(P3(p), P3(M.clone().add(v3(0, -0.05, 0.05))), 44), bg: STUDIO, vig: 0.3, labels: [
    { at: frogAt(w, w.modelA, v3(-0.13, -0.02, -0.1)), text: "BACK INTO CIRCULATION", color: "#ff8a8a", k: seg(f, 966, 974), dx: -40, dy: -230 },
  ], pills: [TOP(l, "LESS TRANSPARENT", "#ffc070", AT(990, 7), 9999, 30)] };
};

// 9 · NATURE'S CAMOUFLAGE. A wide look up into the dappled leaves; the camera slowly finds the sleeping frog under its
// leaf (no predator, no chase). A cut to Mike far below, watching quietly on a fictional remote camera.
const s9: ShotFn = (w, f, l) => {
  const tC = AT(1104, 8);
  if (l < tC) {
    showOnly(w, ["frog", "branch", "jungle", "twig"]);
    const F = homeFrog(w, 1, 0); w.frog.set({ rest: 1, eyes: 0, pose: 0, f }); glow(w, 0.5);
    for (const lf of w.branch.leaves.slice(1)) lf.mat.emissiveIntensity = 0.32;
    lightAt(w, F, { from: F.clone().add(v3(1, -2, 2)), key: 0.85, fill: 1.0 });
    const t = tween(l, 0, tC, E.inOutSine), p = under(w, F, 2.6 - 1.75 * t, 2.4, 0.6), c = F.clone().add(v3(0.4 * (1 - t), 0.5 * (1 - t), -0.3 * (1 - t)));
    return { cam: look(P3(p), P3(c), 46), bg: CANOPY, vig: 0.32, pills: [TOP(l, "HARD TO SPOT", "#9fe86a", AT(1097, 8), 9999, 30)] };
  }
  showOnly(w, ["mike", "monitor", "jungle", "branch", "frog", "twig"]);
  const F = homeFrog(w, 1, 0);
  const MK: V3 = P3(MKG), scr = w.monitor.root.localToWorld(v3(0, 1.18, 0));
  poseMike(w, f, { at: MK, yaw: yawTo(MK, scr), look: scr, joy: f > 1130 });
  lightAt(w, scr, { from: scr.clone().add(v3(-4, 6, 5)), key: 1.0, fill: 1.0 });
  const t = tween(l, tC, 120, E.inOutSine), p = MKG.clone().add(v3(-1.6 - 0.3 * t, 1.0, 2.9 + 0.3 * t));
  return { cam: look(P3(p), P3(MKG.clone().add(v3(0.35, 0.5, 0))), 44), bg: CANOPY, vig: 0.3, labels: [
    { at: F.clone(), text: "THE FROG", color: "#9fe86a", k: seg(f, 1112, 1120), dx: 0, dy: -110 },
  ], pills: [TOP(l, "HARD TO SPOT", "#9fe86a", 0, 9999, 30)] };
};

// 10 · COULD YOU DO THAT? A hero shot of the same resting frog under its leaf, Mike in the foreground on his own twig;
// he waves on "Follow", and the camera pulls back to the rainforest.
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "frog", "branch", "twig", "jungle", "sparkles"]);
  const F = homeFrog(w, 1, 0); w.frog.set({ rest: 1, eyes: 0, pose: 0, f }); glow(w, 0.55);
  const MK = mikeOnTwig(w, 0.1), mb = ballAt(f, MK, false, 0.42);
  const wv = seg(f, 1238, 1246);
  const camAt = mb.clone().add(v3(F.z - mb.z, 0, mb.x - F.x).normalize());
  poseMike(w, f, { at: MK, yaw: f < 1232 ? yawTo(MK, F) : yawTo(MK, camAt), look: f < 1232 ? F : undefined, joy: f > 1190, scale: 0.42,
    arms: f > 1232 ? { right: { target: wave(mb, l, 0.42), weight: wv } } : {} });
  if (f > 1200) sparkle(w, f, F, 0.14, 6, 11, 0.1);
  lightAt(w, F, { from: F.clone().add(v3(1.5, -1.5, 2.5)), key: 1.0, fill: 1.0, rimA: 1.3, rimB: 1.1 });
  if (f < 1232) { const t = tween(l, 0, 77, E.inOutSine), p = under(w, F, 0.85 - 0.12 * t, 2.0 + 0.5 * t, 0.58);
    return { cam: look(P3(p), P3(F), 40), bg: CANOPY, vig: 0.3, exposure: 1.02, pills: [TOP(l, "IT HIDES ITS OWN RED BLOOD CELLS", "#ff8a8a", AT(1189, 9), 9999, 28)] }; }
  const t = tween(f, 1232, 1320, E.inOutSine), dd = F.clone().sub(mb).setY(0).normalize(), perp = v3(dd.z, 0, -dd.x);
  const C = mb.clone().add(v3(0, -0.02, 0)), p = C.clone().add(perp.multiplyScalar(1.05 + 0.35 * t)).add(dd.clone().multiplyScalar(-0.35)).add(v3(0, 0.08, 0));
  return { cam: look(P3(p), P3(C), 46), bg: CANOPY, vig: 0.3, exposure: 1.02,
    pills: [TOP(l, "IT HIDES ITS OWN RED BLOOD CELLS", "#ff8a8a", AT(1189, 9), 9999, 28)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = frogScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 38, kind: "chime", variant: "sparkle", label: "see-through" },
  { frame: 92, kind: "chime", variant: "glint", label: "Mike astonished" },
  { frame: 207, kind: "chime", variant: "sparkle", label: "transparent" },
  { frame: 372, kind: "whoosh", variant: "soft", label: "into the diagram" },
  { frame: 546, kind: "chime", variant: "glint", label: "89 percent" },
  { frame: 650, kind: "whoosh", variant: "soft", label: "wipe" },
  { frame: 813, kind: "chime", variant: "sparkle", label: "packed" },
  { frame: 919, kind: "chime", variant: "glint", label: "wakes" },
  { frame: 1104, kind: "whoosh", variant: "soft", label: "remote camera" },
  { frame: 1240, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const frog: Film = {
  meta: { title: "The Frog That Becomes Almost Invisible!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "surprise meet hide problem reveal clearer storage wake camo finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
