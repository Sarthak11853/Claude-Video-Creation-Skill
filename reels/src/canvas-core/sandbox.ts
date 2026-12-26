// THE TREE WITH EXPLODING FRUITS! A ~43 s vertical (9:16) 3D cartoon explainer about the sandbox tree (Hura crepitans),
// narrated. An established science fact (Swaine & Beer 1977, New Phytologist 78: 695-708), not a new discovery.
//
// Story in three sentences:
//   Setup:          a ribbed, pumpkin-like fruit high in a tropical tree suddenly splits apart and its flat seeds fly;
//                   Mike, watching on a remote monitor far away, jumps.
//   Transformation: the sandbox tree's woody capsules ripen from green to brown and split with a sudden crack, sending
//                   seeds away from the parent tree; in one study a seed started at over 252 km/h, the average ~155 km/h.
//   Payoff:         scattered seeds reach fresh ground with less competition; with sharp prickles and toxic sap, the
//                   tree is one to admire from a distance.
// The token: the capsule splitting into segments (shots 1, 4, 5) and the flat seed (1, 5, 6, 8).
//
// Honesty: every sequence is a CONCEPTUAL ILLUSTRATION; the slow motion is an editorial device, not a reconstruction of
// measured motion; >252 km/h was one exceptional initial seed speed and ~155 km/h the study's mean (43 m/s); no flame,
// smoke, explosive, weapon, target, trajectory or distance claim; nobody touches the fruit, the prickles or the sap; Mike
// watches from far away; less competition is a general ecological benefit, not a promise for every seed.
//
// Clock: the narration (Kokoro, voice af_heart; films/sandbox/narration.json, baked in sandboxVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./sandboxVoice";
import { sandboxScore } from "./sandboxScore";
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
import { buildWorld, showOnly, groundH, VIEW, PATCH_AT, type World } from "./sandboxWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 76 * BEAT;                                                             // the voice (1291) plus the score's button, on the beat: 1292
const CUTS = [0, 8, 14, 21, 27, 34, 43, 52, 59, 67].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["THIS FRUIT EXPLODES?!", "MEET THE SANDBOX TREE", "MINIATURE PUMPKINS", "A NATURAL BURST", "SEEDS GO FLYING", "OVER 252 KM/H!", "NOT EVERY SEED", "WHY SCATTER SEEDS?", "OBSERVE FROM A DISTANCE", "NATURE IS INCREDIBLE"];
const TITLE_ACCENT = ["#ffd34a", "#9fe86a", "#ffc070", "#ffb44a", "#c8f07a", "#ff9a4a", "#7fe7d0", "#9fe86a", "#ffd34a", "#ffd34a"];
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
const NOTE = ["CONCEPTUAL ILLUSTRATION · STYLIZED SLOW MOTION", "ILLUSTRATION · HURA CREPITANS", "BOTANICAL ILLUSTRATION", "TIME-LAPSE ILLUSTRATION",
  "CONCEPTUAL ILLUSTRATION · STYLIZED SLOW MOTION", "SWAINE & BEER (1977) · ONE EXCEPTIONAL READING", "ILLUSTRATIVE BARS · SWAINE & BEER (1977)", "CONCEPTUAL ILLUSTRATION",
  "ILLUSTRATION · LOOK, DON'T TOUCH", "ILLUSTRATION"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#9fe86a", k: seg(l, 4, 10), px: 22 });
const JUNGLE: Sky = { top: "#5f8f3a", mid: "#b8d07a", low: "#f2dfa0" };
const GOLD: Sky = { top: "#6a7a3a", mid: "#e8b860", low: "#ffd890" };
const STUDIO: Sky = { top: "#12261c", mid: "#1e3a2a", low: "#2e4a2a" };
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
const TW = v3(-4, 3.2, 10), TW_S = 0.3;                        // the close-up twig, out in the forest, the tree behind it
const at = (x: number, z: number, dy = 0) => v3(x, groundH(x, z) + dy, z);
const MON = at(VIEW.x + 0.75, VIEW.z + 0.15), G0 = at(10.5, 11.2), SIGN = at(8.3, 4.4), DK = at(13.2, -1.6), YT = at(11.4, -5.0);
const layout = (w: World) => {
  w.twig.root.position.copy(TW); w.twig.root.scale.setScalar(TW_S); w.twig.root.rotation.set(0, 0, 0);
  w.monitor.root.position.copy(MON); w.monitor.root.rotation.set(0, -0.55, 0);
  w.gauge.root.position.copy(G0); w.gauge.root.rotation.set(0, 0.25, 0);
  w.bars.root.position.copy(G0); w.bars.root.rotation.set(0, 0.25, 0);
  w.sign.root.position.copy(SIGN); w.sign.root.rotation.set(0, 0.85, 0);
  w.deck.root.position.copy(DK).add(v3(0, -0.5, 0)); w.deck.root.rotation.set(0, 0.55, 0);
  w.young.root.position.copy(YT); w.young.root.rotation.set(0, 1.0, 0);
  w.patch.root.position.copy(at(PATCH_AT.x, PATCH_AT.z, 0)); w.tree.root.position.set(0, 0, 0);
  w.cap.root.position.set(0, -50, 0);
};

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "sandboxWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "sandboxCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  layout(w);
  w.twig.capA.set({ ripe: 0 }); w.twig.capB.set({ ripe: 1 }); w.cap.set({}); w.patch.grow([]); w.bars.set(1, 1); w.gauge.setNeedle(0);
  (w.gauge.glow.material as THREE.MeshBasicMaterial).opacity = 0; (w.props.crack.material as THREE.MeshBasicMaterial).opacity = 0;
  w.fog.color.set("#b9cf8a"); w.fog.near = 14; w.fog.far = 60; w.key.color.set("#ffd9a0");
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 900; cam.near = 0.02;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  if (w.props.crack.visible) w.props.crack.quaternion.copy(cam.quaternion);
  sky(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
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
const camRel = (p: THREE.Vector3, c: THREE.Vector3, rx: number, uy: number, fz: number) => {
  const fw = c.clone().sub(p).normalize(), rt = fw.clone().cross(v3(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
  return p.clone().add(fw.multiplyScalar(fz)).add(rt.multiplyScalar(rx)).add(up.multiplyScalar(uy));
};
const capA = (w: World) => w.twig.capA.root.getWorldPosition(v3(0, 0, 0));
const capB = (w: World) => w.twig.capB.root.getWorldPosition(v3(0, 0, 0));
const crackAt = (w: World, f: number, f0: number, p: THREE.Vector3, s: number) => { const c = w.props.crack, k = seg(f, f0, f0 + 10); if (f < f0 || k >= 1) return; c.visible = true; c.position.copy(p); c.scale.setScalar(s * (0.6 + 1.4 * k)); (c.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - k); };
// the burst: the segments separate (open) and the seeds drift outward in stylized slow motion (seedT grows slowly)
const burst = (w: World, f: number, f0: number, ripe = 1, slow = 16) => { const t = Math.max(0, f - f0); w.twig.capA.set({ ripe, open: f < f0 ? 0 : E.outCubic(seg(t, 0, 18)) * 0.9 + 0.004 * t, seedT: t / slow, seedOn: f >= f0 }); };
const mikeAtView = (w: World, f: number, o: Partial<MikeOpts> = {}) => { const a: V3 = P3(at(VIEW.x, VIEW.z)); poseMike(w, f, { at: a, yaw: yawTo(a, MON), ...o }); return a; };
const TREE_TOP = v3(0, 7.5, 0);

// 1 · THIS FRUIT EXPLODES?! A fast macro reveal: a ribbed brown capsule hangs among broad leaves, then splits into its
// woody segments in clearly stylized slow motion, flat seeds drifting out. Cut: far away on the trail, Mike watches it on
// a remote monitor, jumps, and points to the tall tree in the distance.
const s1: ShotFn = (w, f, l) => {
  const tC = 63;
  if (l < tC) {
    showOnly(w, ["twig", "jungle", "tree", "crack", "sparkles"]);
    const C = capA(w); burst(w, f, 38, 1, 10); crackAt(w, f, 38, C, 0.5);
    lightAt(w, C, { from: C.clone().add(v3(-3, 4, 4)), key: 1.0, fill: 0.9, rimA: 1.3, rimB: 0.9 });
    const t = tween(l, 0, 36, E.outCubic), p = C.clone().add(v3(0.55, 0.05, 1.7)).lerp(C.clone().add(v3(0.35, 0.0, 1.05)), t).add(v3(0, 0, 0.25 * tween(l, 38, 62, E.outCubic)));
    return { cam: look(P3(p), P3(C.clone().add(v3(0, -0.04, 0))), 44), bg: JUNGLE, vig: 0.3, labels: [] };
  }
  showOnly(w, ["mike", "monitor", "jungle", "tree"]);
  const a = mikeAtView(w, f, { surprise: 0.8 * pulse(f, tC + 2, 4, 26), joy: f > 100 && f < 128, lift: 0.12 * pulse(f, tC + 2, 4, 14),
    look: f < 100 ? w.monitor.screen.getWorldPosition(v3(0, 0, 0)) : TREE_TOP, yaw: f < 100 ? yawTo(P3(at(VIEW.x, VIEW.z)), MON) : yawTo(P3(at(VIEW.x, VIEW.z)), v3(0, 0, 0)),
    arms: f >= 100 ? { left: { target: reach(ballAt(f, P3(at(VIEW.x, VIEW.z))), TREE_TOP, 0.6), weight: seg(f, 100, 108) } } : {} });
  lightAt(w, v3(a[0], a[1] + 0.6, a[2]), { from: v3(a[0] - 5, a[1] + 7, a[2] + 5), key: 1.0, fill: 0.95, rimA: 1.3, rimB: 0.9 });
  const t = tween(l, tC, 135, E.inOutSine), p = v3(a[0] + 2.2, a[1] + 1.3, a[2] + 3.6).lerp(v3(a[0] + 3.0, a[1] + 1.7, a[2] + 5.0), t);
  return { cam: look(P3(p), [a[0] - 0.5, a[1] + 0.9, a[2] - 0.8], 46), bg: JUNGLE, vig: 0.3, labels: [
    { at: w.monitor.screen.getWorldPosition(v3(0, 0, 0)), text: "REMOTE VIEW", color: "#7fe7ff", k: seg(l, tC + 4, tC + 12) * (1 - seg(f, 98, 104)), dx: 40, dy: -150 },
  ], pills: [TOP(l, "ONE TREE DOES THIS!", "#ffd34a", AT(100, 0), 9999, 32)] };
};

// 2 · MEET THE SANDBOX TREE. A low-angle view from Mike's safe spot on the trail: the tall, prickly trunk tilts up to
// its broad canopy, ribbed fruits hanging below the leaves.
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "jungle", "tree"]);
  const a = mikeAtView(w, f, { yaw: yawTo(P3(at(VIEW.x, VIEW.z)), v3(0, 0, 0)), look: v3(0, 4 + 3 * tween(l, 10, 90, E.inOutSine), 0) });
  lightAt(w, v3(0, 3, 0), { from: v3(-7, 11, 7), key: 1.0, fill: 0.9, rimA: 1.4, rimB: 1.0 });
  const t = tween(l, 0, 100, E.inOutSine), p = v3(a[0] + 1.0, a[1] + 0.6, a[2] + 4.4), c = v3(0, 1.6, 0).lerp(v3(0, 6.2, 0), t);
  return { cam: look(P3(p), P3(c), 46), bg: JUNGLE, vig: 0.28, labels: [
    { at: v3(0.35, 2.4, 0.3), text: "HURA CREPITANS", color: "#9fe86a", k: seg(f, 162, 170), dx: -150, dy: 60 },
    { at: v3(0.3, 4.2, 0.35), text: "PRICKLY TRUNK", color: "#ffc070", k: seg(f, 176, 184) * (1 - seg(f, 210, 216)), dx: 150, dy: -40 },
  ], pills: [TOP(l, "NATIVE TO TROPICAL AMERICA", "#9fe86a", AT(202, 1), 9999, 30)] };
};

// 3 · MINIATURE PUMPKINS. A slow macro orbit: a green, flattened capsule with many vertical lobes among broad leaves,
// then the nearby mature brown one. No one touches them.
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["twig", "jungle", "tree", "sparkles"]);
  const A = capA(w), B = capB(w), focus = A.clone().lerp(B, tween(f, 312, 330, E.inOutSine));
  if (f > 285 && f < 312) sparkle(w, f, A, 0.42, 9, 3, 0.18);
  lightAt(w, focus, { from: focus.clone().add(v3(-3, 4, 4)), key: 1.0, fill: 0.95, rimA: 1.4, rimB: 1.0 });
  const ang = -0.35 + 0.7 * tween(l, 0, 118, E.inOutSine), d = 1.25 - 0.1 * tween(f, 312, 330, E.inOutSine), p = focus.clone().add(v3(Math.sin(ang) * d, 0.12, Math.cos(ang) * d));
  return { cam: look(P3(p), P3(focus.clone().add(v3(0, -0.05, 0))), 44), bg: JUNGLE, vig: 0.3, labels: [
    { at: A.clone().add(v3(0.0, 0.18, 0)), text: "LIKE A TINY PUMPKIN", color: "#c8f07a", k: seg(f, 285, 293) * (1 - seg(f, 310, 316)), dx: 0, dy: -230 },
    { at: B.clone().add(v3(0.1, 0.12, 0.1)), text: "RIDGED SECTIONS", color: "#ffc070", k: seg(f, 318, 326), dx: -40, dy: -230 },
  ] };
};

// 4 · A NATURAL BURST. A locked macro time-lapse: the green capsule ripens to woody brown; then a slightly wider view as the
// dry capsule naturally splits with a sudden crack (stylized slow motion; no hand, no setup).
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["twig", "jungle", "tree", "crack"]);
  const A = capA(w), ripe = tween(f, 370, 425, E.inOutSine);
  burst(w, f, 440, ripe, 12); if (f < 440) w.twig.capA.set({ ripe }); crackAt(w, f, 440, A, 0.5);
  lightAt(w, A, { from: A.clone().add(v3(-3, 4, 4)), key: 1.0, fill: 0.95, rimA: 1.3, rimB: 1.0 });
  const wide = tween(f, 426, 436, E.inOutCubic), p = A.clone().add(v3(0.1, 0.06, 1.3)).lerp(A.clone().add(v3(0.3, 0.12, 1.9)), wide);
  return { cam: look(P3(p), P3(A.clone().add(v3(0, -0.03, 0))), 44), bg: JUNGLE, vig: 0.3, labels: [
    { at: A.clone().add(v3(0.12, 0.1, 0.05)), text: "WOODY CAPSULE", color: "#ffc070", k: seg(f, 393, 401) * (1 - seg(f, 424, 428)), dx: 0, dy: -240 },
  ], pills: [TOP(l, "TIME-LAPSE", "#9fe86a", 4, AT(424, 3), 30), TOP(l, "CRACK!", "#ffd34a", AT(440, 3), 9999, 40)] };
};

// 5 · SEEDS GO FLYING. A slow-motion side view: the woody segments separate and the pale, flat seeds move away into the
// open forest; then a soft cut to the forest floor, seeds lying apart, far from the parent tree.
const s5: ShotFn = (w, f, l) => {
  const tC = AT(530, 4);
  if (l < tC) {
    showOnly(w, ["twig", "jungle", "tree"]);
    const A = capA(w); w.twig.capA.set({ ripe: 1, open: 0.9 + 0.0015 * l, seedT: 1.4 + l / 26, seedOn: true });
    lightAt(w, A, { from: A.clone().add(v3(-3, 4, 4)), key: 1.0, fill: 0.95, rimA: 1.3, rimB: 1.0 });
    const t = tween(l, 0, tC, E.inOutSine), p = A.clone().add(v3(0.3 + 0.5 * t, 0.05, 1.9 + 0.5 * t)), c = A.clone().add(v3(0.25 * t, -0.08, 0));
    return { cam: look(P3(p), P3(c), 46), bg: JUNGLE, vig: 0.3, labels: [
      { at: A.clone().add(v3(0.85, 0.05, 0.3)), text: "AWAY FROM THE TREE", color: "#c8f07a", k: seg(f, 494, 502), dx: -330, dy: -230 },
    ] };
  }
  showOnly(w, ["patch", "jungle", "tree"]);
  const Pc = at(PATCH_AT.x, PATCH_AT.z);
  lightAt(w, Pc, { from: Pc.clone().add(v3(-4, 8, 5)), key: 1.0, fill: 0.95, rimA: 1.3, rimB: 1.0 });
  const t = tween(l, tC, 118, E.inOutSine), p = Pc.clone().add(v3(-1.2, 0.45, 3.6)).lerp(Pc.clone().add(v3(-0.6, 0.55, 4.0)), t);
  return { cam: look(P3(p), P3(Pc.clone().add(v3(1.6, 0.6, -2.5))), 46), bg: JUNGLE, vig: 0.3, pills: [TOP(l, "NOT JUST STRAIGHT DOWN", "#c8f07a", AT(532, 4), 9999, 30)] };
};

// 6 · OVER 252 KM/H! Mike beside a fictional educational display: one flat seed icon and a speedometer arc, no digits;
// the needle sweeps high and the accurate label goes at the top.
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "gauge", "jungle", "sparkles"]);
  const k = tween(f, 600, 657, E.inOutCubic) * 0.96 + 0.012 * Math.sin(f / 2.5) * seg(f, 657, 670);
  w.gauge.setNeedle(k); (w.gauge.glow.material as THREE.MeshBasicMaterial).opacity = 0.5 * pulse(f, 657, 4, 30);
  const face = w.gauge.root.localToWorld(v3(0.2, 1.42, 0.1));
  if (f > 657 && f < 700) sparkle(w, f, face, 0.7, 10, 6, 0.22);
  const MK: V3 = P3(w.gauge.root.localToWorld(v3(-1.25, 0, 1.1)));
  poseMike(w, f, { at: MK, yaw: yawTo(MK, face) + 0.3, look: face, surprise: 0.7 * pulse(f, 657, 4, 22), joy: f > 680, arms: f > 640 ? { right: { target: reach(ballAt(f, MK), face, 0.6), weight: seg(f, 640, 648) } } : {} });
  lightAt(w, face, { from: face.clone().add(v3(-3, 5, 5)), key: 1.0, fill: 0.95, rimA: 1.2, rimB: 0.9 });
  const t = tween(l, 0, 150, E.inOutSine), p = w.gauge.root.localToWorld(v3(-0.6, 1.3, 5.6)).lerp(w.gauge.root.localToWorld(v3(-0.55, 1.3, 4.7)), t);
  return { cam: look(P3(p), P3(w.gauge.root.localToWorld(v3(-0.5, 1.0, 0))), 46), bg: JUNGLE, vig: 0.3, labels: [
    { at: w.gauge.root.localToWorld(v3(-0.82, 1.05, 0.15)), text: "ONE SEED", color: "#e8d3a4", k: seg(f, 621, 629), dx: -110, dy: -120 },
  ], pills: [TOP(l, "ONE RECORDED SEED: >252 KM/H", "#ff9a4a", AT(657, 5), 9999, 32), TOP(l, "STARTING SPEED", "#9fe86a", AT(630, 5), AT(655, 5), 30)] };
};

// 7 · NOT EVERY SEED. Two plain bars: the exceptional reading, then the average (about 61 % as tall); Mike points at the
// average. Neither bar is drawn as a maximum.
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "bars", "jungle", "sparkles"]);
  const kb = tween(f, 736, 752, E.outBack), ka = tween(f, 784, 800, E.outBack); w.bars.set(ka, kb);
  const A = w.bars.a.getWorldPosition(v3(0, 0, 0)), B = w.bars.b.getWorldPosition(v3(0, 0, 0)), hA = w.bars.HB * 0.61, hB = w.bars.HB;
  const topA = A.clone().add(v3(0, hA + 0.12, 0)), topB = B.clone().add(v3(0, hB + 0.12, 0));
  if (f > 810 && f < 850) sparkle(w, f, topA.clone().add(v3(0, 0.1, 0)), 0.35, 8, 7, 0.18);
  const MK: V3 = P3(w.bars.root.localToWorld(v3(-1.25, 0, 1.0)));
  poseMike(w, f, { at: MK, yaw: yawTo(MK, A) + 0.25, look: f < 784 ? topB : topA, arms: f > 796 ? { right: { target: reach(ballAt(f, MK), topA, 0.62), weight: seg(f, 796, 806) } } : {} });
  lightAt(w, A, { from: A.clone().add(v3(-3, 5, 5)), key: 1.0, fill: 0.95, rimA: 1.2, rimB: 0.9 });
  const t = tween(l, 0, 150, E.inOutSine), p = w.bars.root.localToWorld(v3(0.0, 1.4, 5.2)).lerp(w.bars.root.localToWorld(v3(-0.4, 1.35, 5.0)), t);
  return { cam: look(P3(p), P3(w.bars.root.localToWorld(v3(-0.3, 1.1, 0))), 46), bg: JUNGLE, vig: 0.3, labels: [
    { at: topB, text: "ONE SEED: >252 KM/H", color: "#ff9a4a", k: seg(f, 756, 764), dx: -90, dy: -120 },
    { at: topA, text: "AVERAGE: ≈155 KM/H", color: "#3fc6a8", k: seg(f, 810, 818), dx: -40, dy: -200 },
  ], pills: [TOP(l, "AN EXCEPTIONAL READING", "#ff9a4a", AT(754, 6), AT(806, 6), 30)] };
};

// 8 · WHY SCATTER SEEDS? A wide, high view of the forest floor: seeds lying apart in separate spaces; then a time-lapse as a
// few healthy seedlings grow where light reaches the soil (not every seed sprouts); the camera drops to one seedling.
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["patch", "jungle", "mike", "sparkles"]);
  const ks = [0, 1, 2, 3].map((i) => tween(f, 930 + i * 9, 975 + i * 9, E.outCubic)); w.patch.grow(ks);
  const Pc = at(PATCH_AT.x, PATCH_AT.z), S = w.patch.sprouts[1].getWorldPosition(v3(0, 0, 0));
  if (f > 975) sparkle(w, f, S.clone().add(v3(0, 0.45, 0)), 0.3, 6, 8, 0.12);
  const MK: V3 = P3(Pc.clone().add(v3(3.8, 0, 1.4))); poseMike(w, f, { at: [MK[0], groundH(MK[0], MK[2]), MK[2]], yaw: yawTo(MK, Pc), look: Pc, joy: f > 980, scale: 1 });
  lightAt(w, Pc, { from: Pc.clone().add(v3(-3, 9, 4)), key: 1.05, fill: 0.9, rimA: 1.2, rimB: 0.9 });
  const t = tween(l, 0, 119, E.inOutCubic), p = Pc.clone().add(v3(0.4, 6.4, 4.2)).lerp(S.clone().add(v3(0.5, 0.55, 1.6)), t), c = Pc.clone().add(v3(0, 0, -0.2)).lerp(S.clone().add(v3(0, 0.3, 0)), t);
  return { cam: look(P3(p), P3(c), 46), bg: JUNGLE, vig: 0.28, labels: [
    { at: S.clone().add(v3(0, 0.5, 0)), text: "FRESH GROUND", color: "#c8f07a", k: seg(f, 935, 943) * (1 - seg(f, 966, 970)), dx: 30, dy: -160 },
  ], pills: [TOP(l, "LESS COMPETITION", "#9fe86a", AT(970, 7), 9999, 32)] };
};

// 9 · OBSERVE FROM A DISTANCE. A botanical close-up of the trunk's sharp conical prickles; then a pull-back to Mike on the
// trail well away, reading a pictogram sign (look, don't touch). No sap, no handling.
const s9: ShotFn = (w, f, l) => {
  const tC = AT(1068, 8);
  if (l < tC) {
    showOnly(w, ["tree", "jungle"]);
    const C = v3(0.62, 2.6, 0.62);
    lightAt(w, C, { from: C.clone().add(v3(-3, 4, 5)), key: 1.0, fill: 0.95, rimA: 1.5, rimB: 1.0 });
    const t = tween(l, 0, tC, E.inOutSine), p = v3(1.35, 2.75 - 0.3 * t, 1.6), c = v3(0.35, 2.55 + 0.2 * t, 0.35);
    return { cam: look(P3(p), P3(c), 44), bg: JUNGLE, vig: 0.32, labels: [
      { at: v3(0.45, 2.7, 0.45), text: "SHARP PRICKLES", color: "#ffc070", k: seg(f, 1031, 1039), dx: -60, dy: -230 },
    ], pills: [TOP(l, "TOXIC SAP: DON'T TOUCH", "#ff9a4a", AT(1051, 8), 9999, 30)] };
  }
  showOnly(w, ["mike", "sign", "jungle", "tree"]);
  const face = w.sign.root.localToWorld(v3(0, 1.15, 0)), MK: V3 = P3(w.sign.root.localToWorld(v3(-0.95, 0, 0.9)));
  poseMike(w, f, { at: [MK[0], groundH(MK[0], MK[2]), MK[2]], yaw: yawTo(MK, face), look: f < 1100 ? face : TREE_TOP, joy: f > 1104,
    arms: f > 1100 ? { left: { target: reach(ballAt(f, MK), TREE_TOP, 0.55), weight: seg(f, 1100, 1108) } } : {} });
  lightAt(w, face, { from: face.clone().add(v3(-5, 7, 5)), key: 1.0, fill: 0.95, rimA: 1.3, rimB: 1.0 });
  const t = tween(l, tC, 134, E.inOutSine), p = w.sign.root.localToWorld(v3(-0.1, 1.5, 4.4)).lerp(w.sign.root.localToWorld(v3(0.6, 2.1, 6.4)), t);
  return { cam: look(P3(p), P3(w.sign.root.localToWorld(v3(-0.5, 0.45, 0.2))), 46), bg: JUNGLE, vig: 0.3, pills: [TOP(l, "ADMIRE FROM A DISTANCE", "#ffd34a", AT(1084, 8), 9999, 30)] };
};

// 10 · NATURE IS INCREDIBLE. Golden hour from a wooden viewing deck: a healthy young sandbox tree nearby, the big one
// beyond; Mike waves, and the camera pulls smoothly back to the forest vista.
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "deck", "young", "jungle", "tree", "sparkles"]);
  w.fog.color.set("#e8c27a"); w.key.color.set("#ffc070");
  const MK: V3 = P3(w.deck.root.localToWorld(v3(0.2, 0.54, 0.2)));
  const wv = seg(f, 1212, 1222);
  poseMike(w, f, { at: MK, yaw: f < 1205 ? yawTo(MK, v3(0, 0, 0)) : yawTo(MK, MK[0] !== 0 ? v3(MK[0] + 6, MK[1], MK[2] + 4) : v3(0, 0, 0)), look: f < 1205 ? TREE_TOP : undefined, joy: f > 1166,
    arms: f > 1205 ? { right: { target: wave(ballAt(f, MK), l), weight: wv } } : {} });
  if (f > 1170) sparkle(w, f, v3(MK[0], MK[1] + 1.0, MK[2]), 0.6, 10, 10, 0.2);
  lightAt(w, v3(MK[0], MK[1], MK[2]), { from: v3(MK[0] - 12, MK[1] + 5, MK[2] + 3), key: 1.05, fill: 0.85, rimA: 1.2, rimB: 1.3 });
  const t = tween(l, 0, 150, E.inOutCubic), p = v3(MK[0] + 3.2, MK[1] + 1.2, MK[2] + 3.2).lerp(v3(MK[0] + 7.5, MK[1] + 3.6, MK[2] + 6.5), t), c = v3(MK[0] - 1.2, MK[1] + 0.35, MK[2] - 1.2).lerp(v3(MK[0] - 4, MK[1] + 1.15, MK[2] - 1.5), t);
  return { cam: look(P3(p), P3(c), 46), bg: GOLD, vig: 0.3, exposure: 1.02, labels: [
    { at: w.young.root.localToWorld(v3(0, 3.6, 0)), text: "A YOUNG SANDBOX TREE", color: "#9fe86a", k: seg(f, 1150, 1158) * (1 - seg(f, 1192, 1198)), dx: 40, dy: -140 },
  ], pills: [TOP(l, "NATURE'S SEED LAUNCHER", "#ffd34a", AT(1161, 9), 9999, 30)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = sandboxScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 38, kind: "pop", label: "capsule cracks" },
  { frame: 64, kind: "chime", variant: "glint", label: "Mike jumps" },
  { frame: 162, kind: "whoosh", variant: "soft", label: "sandbox tree" },
  { frame: 285, kind: "chime", variant: "sparkle", label: "pumpkins" },
  { frame: 440, kind: "pop", label: "crack" },
  { frame: 494, kind: "whoosh", variant: "soft", label: "seeds away" },
  { frame: 657, kind: "chime", variant: "glint", label: "252" },
  { frame: 810, kind: "chime", variant: "sparkle", label: "average" },
  { frame: 935, kind: "chime", variant: "sparkle", label: "fresh ground" },
  { frame: 1051, kind: "chime", variant: "glint", label: "caution" },
  { frame: 1215, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const sandbox: Film = {
  meta: { title: "The Tree With Exploding Fruits!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 50,
    score: { tempo: BPM, form: "surprise tree pumpkins burst fly speed average grow caution finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
