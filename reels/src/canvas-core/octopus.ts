// AN OCTOPUS HAS THREE HEARTS AND BLUE BLOOD! A ~43 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike, in his glass pod on a sunny reef, imagines three hearts and blue blood, and meets an
//                   octopus unfurling its eight arms from its den.
//   Transformation: a see-through diagram of the octopus shows its three hearts at work: two pump blood through
//                   the gills, where it picks up oxygen, and the third sends it round the body; the blood is
//                   blue because it carries oxygen on copper (hemocyanin) where ours uses iron (hemoglobin).
//   Payoff:         the octopus glides over the reef and waves back at Mike beside three hearts and a blue drop.
// The token: the heart icon, one in Mike's hand, three in the octopus, three again at the end.
//
// Clock: the narration (Kokoro, voice af_heart; films/octopus/narration.json, baked in octopusVoice.ts) is
// measured first; every cut sits on the 112.5 bpm grid (a beat = 16 frames) just before its line.
// The anatomy is simplified and enlarged for clarity; the molecules are abstract, not real structures.
// Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./octopusVoice";
import { octopusScore } from "./octopusScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { SWAY } from "./jellyWorld";
import { buildWorld, showOnly, POSE, mixPose, ORGANS, type World, type Octopus, type ArmPose, type Heart } from "./octopusWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 112.5, BEAT = 16;
const T = VOICE.timing;
const N = 1280;                                                              // 20 bars: the voice (1246) up to the bar
const CUTS = [0, 112, 224, 320, 448, 560, 688, 864, 976, 1088, N];           // each just before its line, on the grid
const TITLES = ["THREE HEARTS?!", "MEET THE OCTOPUS", "NOT ONE, BUT THREE", "TWO GILL HEARTS", "ONE BODY HEART", "BLUE BLOOD?!", "COPPER VS IRON", "OXYGEN CHANGES COLOR", "OCEAN SURVIVOR", "NATURE IS AMAZING"];
const TITLE_ACCENT = ["#ff7a9a", "#ffb347", "#ff7a9a", "#ff9ab8", "#ff5a6a", "#62b8ff", "#ffb06a", "#62f4ff", "#7dff9a", "#ffd23f"];
const EVENTS = phrases(T, { shape: "9x16", maxChars: 26, maxWords: 4 });
const TAU = Math.PI * 2;
const BLUE = new THREE.Color("#3d8bff"), PALE = new THREE.Color("#f2ecff");

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Water = { top?: string; mid?: string; low?: string };
const water = (ctx: Ctx, env: Env, f: number, o: Water = {}) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top ?? "#55d2ee"); g.addColorStop(0.5, o.mid ?? "#1580b8"); g.addColorStop(1, o.low ?? "#0b3f7a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  const rg = ctx.createRadialGradient(env.W * 0.55, -env.H * 0.05, 0, env.W * 0.55, -env.H * 0.05, env.H * 0.6); rg.addColorStop(0, "rgba(230,255,255,0.35)"); rg.addColorStop(1, "rgba(230,255,255,0)");
  ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H);
  ctx.restore(); void f;
};
const rays = (ctx: Ctx, env: Env, f: number, k = 1) => {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 6; i++) {
    const x0 = env.W * (0.05 + i * 0.19) + Math.sin(f / 70 + i * 1.7) * 40, w0 = 60 + 40 * Math.sin(i * 2.3 + 1), lean = 0.22 + 0.05 * Math.sin(f / 90 + i), len = env.H * (0.75 + 0.15 * Math.sin(i * 3.1));
    const a = (0.07 + 0.04 * Math.sin(f / 45 + i * 2.1)) * k, g = ctx.createLinearGradient(0, 0, 0, len); g.addColorStop(0, `rgba(220,255,255,${a})`); g.addColorStop(1, "rgba(220,255,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + w0, 0); ctx.lineTo(x0 + w0 * 2.4 + len * lean, len); ctx.lineTo(x0 + len * lean, len); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
};
/** the scene's on-screen title: pops in with a bounce, in the top band clear of the phone's UI */
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.76;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) {
    let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j;
    lines = [text.slice(0, best).trim(), text.slice(best).trim()];
  }
  let px = 100; ctx.font = FONT(px, 800);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { px = Math.floor((px * maxW) / widest); ctx.font = FONT(px, 800); }
  const lh = px * 1.08, cx = env.W * 0.45, cy = env.H * 0.19 - ((lines.length - 1) * lh) / 2;
  ctx.translate(cx, cy); ctx.rotate(-0.03 + wob); ctx.scale(k, k);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  lines.forEach((l, j) => {
    const y = j * lh;
    ctx.fillStyle = "rgba(5,6,30,0.6)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#16205a"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(8,30,70,0.74)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
/** a small labelled pill pinned to a point in the scene (dx, dy: its offset on screen, in px; a thin leader joins them) */
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const labels = (ctx: Ctx, env: Env, cam: THREE.PerspectiveCamera, ls: Label[]) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  for (const l of ls) {
    if (l.k <= 0.01) continue;
    const p = l.at.clone().project(cam), x = (p.x + 1) / 2 * env.W, y = (1 - p.y) / 2 * env.H, lx = x + (l.dx ?? 0), ly = y + (l.dy ?? -90), k = E.outBack(Math.min(1, l.k));
    ctx.globalAlpha = Math.min(1, l.k * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); ctx.fillStyle = l.color; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(lx, ly); ctx.scale(k, k);
    const px = 40; ctx.font = FONT(px, 800); const tw = ctx.measureText(l.text).width, pw = tw + 44, ph = px * 1.5;
    ctx.fillStyle = "rgba(8,24,60,0.86)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = l.color; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(l.text, 0, 2);
    probeRect(ctx, env, -pw / 2, -ph / 2, pw, ph, l.text, "text");
    ctx.restore();
  }
  ctx.restore();
};

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** a heartbeat: a quick double thump on each beat of the music (0 rest .. 1 squeezed) */
const beatAt = (f: number, per = BEAT * 2, ph = 0) => { const p = ((((f + ph) % per) + per) % per) / per; return Math.max(0, 1 - p / 0.12) * (p < 0.12 ? 1 : 0) + (p > 0.18 && p < 0.32 ? 0.7 * Math.sin(((p - 0.18) / 0.14) * Math.PI) : 0) + (p < 0.12 ? Math.sin((p / 0.12) * Math.PI) : 0) * 0; };

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.scale.setScalar(o.scale ?? 1); w.mike.rig.root.updateMatrixWorld(true);
  const m = w.mike, bob = o.float ? Math.sin(f / 19) * 0.045 : 0, breathe = Math.sin(f / 22) * 0.012;
  const p: Pose = { at: [o.at[0], o.at[1] + bob, o.at[2]], yaw: o.yaw ?? 0, lift: (o.lift ?? 0) + breathe, tilt: (o.tilt ?? 0) + (o.float ? Math.sin(f / 27) * 0.04 : 0), lean: o.lean ?? 0, squash: o.squash ?? 0,
    arms: o.arms ?? {}, flags: { blink: o.joy ? 0 : blinkAt(f, 1), joy: !!o.joy, antenna: Math.sin(f / 7) * 0.12 + (o.lift ?? 0) * 1.2, hat: false, glow: 0.5 + 0.5 * Math.sin(f / 5) } };
  if (o.look) p.look = { target: o.look, amount: 0.8 };
  pose(m.rig, p);
  const s = 1 + 0.4 * (o.surprise ?? 0); m.eyeL.scale.multiplyScalar(s); m.eyeR.scale.multiplyScalar(s);
  m.shadow.visible = !o.float; m.shadow.position.y = 0.006 - (o.lift ?? 0) - breathe;
};
const podMike = (w: World, f: number, at: V3, o: Omit<MikeOpts, "at" | "scale" | "float"> = {}) => {
  const pod = w.props.pod; pod.visible = true; pod.position.set(at[0], at[1] + 0.05 * Math.sin(f / 18), at[2]); pod.rotation.set(0, o.yaw ?? 0.45, 0.04 * Math.sin(f / 23)); pod.scale.setScalar(1);
  poseMike(w, f, { ...o, scale: 0.82, at: [pod.position.x, pod.position.y + 0.05, pod.position.z] });
};
const lightAt = (w: World, focus: THREE.Vector3, o: { key?: number; rimA?: number; rimB?: number; fill?: number; from?: THREE.Vector3 } = {}) => {
  w.key.position.copy(o.from ?? focus.clone().add(v3(5, 6, 6))); w.key.target.position.copy(focus); w.key.intensity = 2.8 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-6, 3, -6)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.4 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(6, 2, -6)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.6 * (o.rimB ?? 1);
  w.fill.intensity = 0.75 * (o.fill ?? 1);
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
const bubblesAt = (w: World, f: number, c: THREE.Vector3, wd: number, h: number, n = 40) => {
  const b = w.props.bubbles, seeds = b.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), s = new THREE.Vector3();
  b.visible = true;
  for (let i = 0; i < seeds.length; i++) {
    const [a, sp, d, sz] = seeds[i], t = ((f * (0.006 + 0.006 * sp) + a) % 1);
    pos.set(c.x + (a - 0.5) * wd + Math.sin(f / 13 + i) * 0.05, c.y + t * h, c.z + (d - 0.5) * wd * 0.6); s.setScalar(i < n ? (0.5 + sz) * Math.min(1, t * 8) * Math.min(1, (1 - t) * 8) : 0);
    m.compose(pos, q, s); b.setMatrixAt(i, m);
  }
  b.instanceMatrix.needsUpdate = true;
};
const handOf = (w: World, side: "left" | "right") => { const v = new THREE.Vector3(); w.mike.rig.limbs[`arms.${side}`].end.getWorldPosition(v); return v; };

/** put an octopus somewhere and lay out its arms */
type OctoOpts = { at: V3; scale: number; yaw?: number; pitch?: number; roll?: number; arms: (k: number) => ArmPose; look?: number; blink?: number; ground?: boolean; breathe?: number };
const placeOcto = (o: Octopus, f: number, p: OctoOpts) => {
  o.root.visible = true; o.root.position.set(...p.at); o.root.scale.setScalar(p.scale);
  o.root.rotation.set(p.pitch ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ");
  const br = (p.breathe ?? 1) * Math.sin(f / 24); o.body.scale.set(1 + 0.015 * br, 1 - 0.012 * br, 1 + 0.015 * br);
  o.set(f, Array.from({ length: 8 }, (_, k) => p.arms(k)), { blink: p.blink ?? blinkAt(f, 3), look: p.look ?? 0, ground: p.ground });
  o.root.updateMatrixWorld(true);
};
const popHeart = (h: Heart, at: THREE.Vector3, size: number, k: number, beat: number, glow = 0.35) => {
  h.root.visible = k > 0.001; h.root.position.copy(at); h.root.scale.setScalar(size * Math.max(0.001, E.outBack(Math.min(1, k))) * (1 + 0.12 * beat));
  (h.glow.material as THREE.MeshBasicMaterial).opacity = glow * (0.6 + 0.4 * beat) * Math.min(1, k); h.mat.emissiveIntensity = 0.3 + 0.5 * beat;
};

// ---------------------------------------------------------------- the circulation, drawn as particles in the ghost
type Flow = { veins?: number; gills?: number; arteries?: number; arms?: number; o2?: number };
const curve = (pts: THREE.Vector3[]) => new THREE.CatmullRomCurve3(pts, false, "centripetal");
const PATHS = (() => {
  const P: { c: THREE.CatmullRomCurve3; key: keyof Flow; blueFrom: number; n: number; speed: number }[] = [];
  for (const sx of [-1, 1]) {
    const b = sx < 0 ? ORGANS.bL : ORGANS.bR, g = sx < 0 ? ORGANS.gillL : ORGANS.gillR;
    P.push({ c: curve([v3(sx * 0.05, 0.36, 0.12), v3(sx * 0.2, 0.5, 0.08), b]), key: "veins", blueFrom: 2, n: 22, speed: 0.012 });
    P.push({ c: curve([b, v3(sx * 0.34, 0.84, -0.12), g.clone().add(v3(0, 0.12, 0))]), key: "gills", blueFrom: 0.72, n: 28, speed: 0.012 });
    P.push({ c: curve([g.clone().add(v3(0, 0.12, 0)), v3(sx * 0.16, 1.12, -0.38), ORGANS.sys]), key: "arteries", blueFrom: -1, n: 24, speed: 0.012 });
  }
  P.push({ c: curve([ORGANS.sys, v3(0, 1.25, -0.48), v3(0.08, 1.48, -0.36)]), key: "arteries", blueFrom: -1, n: 16, speed: 0.01 });
  return P;
})();
const setFlow = (w: World, f: number, fl: Flow) => {
  const fm = w.circ.flow, m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  let i = 0;
  const put = (pos: THREE.Vector3, size: number, col: THREE.Color) => { if (i >= fm.count) return; m.compose(pos, q, s.setScalar(size)); fm.setMatrixAt(i, m); fm.setColorAt(i, col); i++; };
  PATHS.forEach((P, pi) => {
    const k = fl[P.key] ?? 0; if (k <= 0) return;
    for (let j = 0; j < P.n; j++) {
      if (j / P.n > k) continue;
      const t = (f * P.speed + j / P.n + pi * 0.13) % 1; P.c.getPointAt(t, p);
      c.copy(PALE).lerp(BLUE, P.blueFrom < 0 ? 1 : E.inOutSine(seg(t, P.blueFrom, P.blueFrom + 0.2)));
      put(p, 1 + 0.25 * Math.sin(j * 2.1), c);
    }
  });
  const ka = fl.arms ?? 0;
  if (ka > 0) for (let a = 0; a < 8; a++) {
    const sp = w.ghost.spines[a], cv = curve([ORGANS.sys, v3(0, 0.62, -0.12), sp[0], sp[6], sp[12], sp[18], sp[24]]);
    for (let j = 0; j < 14; j++) {
      const t = (f * 0.011 + j / 14 + a * 0.07) % 1; if (t > ka) continue;
      cv.getPointAt(t, p); put(p, 0.95 * (1 - 0.5 * t), BLUE);
    }
  }
  for (; i < fm.count; i++) { m.makeScale(0, 0, 0); fm.setMatrixAt(i, m); }
  fm.instanceMatrix.needsUpdate = true; if (fm.instanceColor) fm.instanceColor.needsUpdate = true;
};
/** the ghost's organs: hearts beating, gills glowing, flow on */
const ghostAt = (w: World, f: number, p: OctoOpts, o: { hearts: number; sysScale?: number; beatB?: number; beatS?: number; gillGlow?: number; heartSize?: number; flow: Flow }) => {
  placeOcto(w.ghost, f, { ...p, blink: 0, breathe: 0.5 });
  const hs = o.heartSize ?? 1, bb = o.beatB ?? 0, bs = o.beatS ?? 0;
  w.circ.bHearts.forEach((h, k) => popHeart(h, k ? ORGANS.bR : ORGANS.bL, 0.17 * hs, o.hearts, bb, 0.5));
  popHeart(w.circ.sHeart, ORGANS.sys, 0.24 * hs * (o.sysScale ?? 1), o.hearts, bs, 0.5);
  w.circ.gills.forEach((g) => { g.scale.setScalar(1 + 0.04 * Math.sin(f / 6)); g.children.forEach((l) => { ((l as THREE.Mesh).material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.3 + 0.9 * (o.gillGlow ?? 0); }); });
  setFlow(w, f, o.flow);
};
const world = (p: THREE.Vector3, o: Octopus) => p.clone().applyMatrix4(o.body.matrixWorld);

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Water; vig?: number; rays?: number; labels?: Label[] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "octopusWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "octopusCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 200));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, ["mike", "floor", "seabed", "snow"]);
  SWAY.t.value = f / FPS;
  w.caustics.offset.set(f * 0.0011, f * 0.0007);
  w.snow.position.set(Math.sin(f / 200) * 0.3, -((f * 0.0025) % 1), 0); w.snow.rotation.y = f * 0.0004;
  w.micro.blobs.forEach((b) => (b.visible = true)); w.micro.o2.forEach((g) => (g.visible = true));
  w.micro.root.position.set(0, 0, 0); w.micro.root.rotation.set(0, 0, 0); w.micro.root.scale.setScalar(1);
  for (const s of w.props.sparkles.children) s.visible = false;
  const out = fn(w, f, local, cam, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  water(ctx, env, f, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  rays(ctx, env, f, out.rays ?? 1);
  vignette(ctx, env, out.vig ?? 0.26, "#04163a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · THREE HEARTS?! Mike, in his glass pod by the reef, imagines it: three glossy hearts pop in one by one
// ("three hearts"), beating, and a glowing blue drop falls between them ("blue blood"). Slow push in.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "pod", "hearts", "drop", "sparkles", "bubbles"]);
  podMike(w, f, [-0.55, 0.95, 0.55], { yaw: 0.45, surprise: tween(l, 30, 44, E.outBack), look: v3(0.55, 1.7, -0.2), arms: { right: { offset: [0.12, 0.2, 0.16], weight: tween(l, 34, 46, E.outBack) } } });
  const spots = [v3(0.2, 2.05, -0.25), v3(0.75, 1.8, -0.15), v3(0.35, 1.5, -0.05)];
  w.hearts.forEach((h, k) => popHeart(h, spots[k].clone().add(v3(0, 0.04 * Math.sin(f / 15 + k * 2), 0)), 0.34, seg(l, 28 + k * 5, 40 + k * 5), beatAt(f, 32, k * 4)));
  w.hearts.forEach((h, k) => (h.root.rotation.set(0, 0.25 * Math.sin(f / 30 + k), 0.12 * Math.sin(f / 22 + k))));
  const d = w.drop, dk = tween(l, 70, 86, E.outBack), fall = tween(l, 70, 96, E.outCubic);
  d.visible = l > 68; d.position.set(0.95, 2.3 - 0.55 * fall + 0.03 * Math.sin(f / 13), -0.05); d.scale.setScalar(0.5 * dk); d.rotation.y = f / 40;
  if (l > 72) sparkle(w, f, v3(0.95, 1.8, -0.05), 0.3, 8, 3, 0.6);
  bubblesAt(w, f, v3(-0.6, 0.2, 0.4), 2.5, 3.2, 20);
  lightAt(w, v3(0, 1.2, 0), { from: v3(2, 9, 4) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.15, 1.55, 4.9 - 0.8 * t], [0.15, 1.5, 0], 46) };
};

// 2 · MEET THE OCTOPUS. A rust-orange octopus slides out of its rocky den and unfurls all eight arms;
// Mike waves from his pod. Slow tracking.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "pod", "octo", "den", "bubbles", "sparkles"]);
  w.den.position.set(0.55, 0, -0.9); w.den.rotation.y = -0.2; w.den.scale.setScalar(1);
  const out = tween(l, 0, 44, E.inOutSine), open = tween(l, 26, 74, E.inOutCubic);
  placeOcto(w.octo, f, { at: [0.55 - 0.15 * out, 0.02, -0.95 + 1.05 * out], scale: 0.48 + 0.3 * out, yaw: -0.25 * (1 - out) - 0.15, ground: true, look: -0.6 * seg(l, 50, 60),
    arms: (k) => mixPose(POSE.tuck(k), POSE.spread(k, f), open) });
  const wave = tween(l, 50, 62, E.outBack), sway = Math.sin(l / 3.2) * 0.1;
  podMike(w, f, [-0.8, 1.2, 0.6], { yaw: 0.5, joy: l > 58, surprise: 0.4 * tween(l, 12, 24, E.outBack), look: v3(0.4, 0.7, 0), arms: { right: { offset: [0.08 + sway, 0.38, 0.08], weight: wave } } });
  if (open > 0.6) sparkle(w, f, v3(0.4, 0.8, 0.1), 0.8, 8, 5, 0.6);
  bubblesAt(w, f, v3(0.5, 0.3, -0.6), 1.5, 3, 14);
  lightAt(w, v3(0.3, 0.6, 0), { from: v3(2, 9, 5), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.45 - 0.4 * t, 1.25, 4.2], [0.15 - 0.2 * t, 0.95, -0.1], 48) };
};

// 3 · NOT ONE, BUT THREE. Mike holds up one red heart ("unlike us"); beside him the octopus turns see-through
// and its three hearts light up inside it, one after another. Slow orbit.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "ghost", "held", "sparkles"]);
  const g: OctoOpts = { at: [0.45, 0.02, -0.25], scale: 1.15, yaw: -0.3, ground: true, arms: (k) => POSE.spread(k, f) };
  const hk = tween(l, 44, 62, E.outCubic);
  ghostAt(w, f, g, { hearts: hk, heartSize: 1.25, beatB: beatAt(f, 32), beatS: beatAt(f, 32, 6), gillGlow: 0.2, flow: {} });
  const lift = tween(l, 8, 22, E.outBack);
  poseMike(w, f, { at: [-0.9, 0, 0.7], yaw: 0.5, look: l < 40 ? v3(-0.6, 1.4, 1.5) : v3(0.4, 1.0, -0.2), arms: { right: { offset: [0.06, 0.38, 0.2], weight: lift } } });
  w.mike.rig.root.updateMatrixWorld(true);
  popHeart(w.held, handOf(w, "right").add(v3(0, 0.16, 0.04)), 0.2, seg(l, 8, 20), beatAt(f, 32));
  const hearts = [ORGANS.bL, ORGANS.bR, ORGANS.sys].map((p) => world(p, w.ghost));
  if (l > 50) sparkle(w, f, hearts[2], 0.5, 8, 7, 0.5);
  lightAt(w, v3(0, 0.9, 0), { from: v3(2, 9, 5), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.18 + 0.3 * t, R = 4.0;
  return { cam: look([Math.sin(a) * R + 0.1, 1.25, Math.cos(a) * R], [0.05, 1.0, -0.1], 50), labels: [
    { at: handOf(w, "right").add(v3(0, 0.2, 0.04)), text: "US: 1", color: "#ff3d5e", k: seg(l, 14, 24), dx: -20, dy: -150 },
    { at: hearts[2], text: "OCTOPUS: 3", color: "#ff7a9a", k: seg(l, 52, 62), dx: 90, dy: -260 },
  ] };
};

// 4 · TWO GILL HEARTS. Macro on the diagram: the two small hearts at the gill bases squeeze in time, pushing
// pale blood up into the feathery gills; oxygen drifts in from the water and the blood leaves the gills blue.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "snow", "ghost", "micro", "sparkles"]);
  const g: OctoOpts = { at: [0.1, 0.02, -0.2], scale: 1.6, yaw: 0, ground: true, arms: (k) => POSE.spread(k, f) };
  ghostAt(w, f, g, { hearts: 1, heartSize: 1.3, sysScale: 0.6, beatB: beatAt(f, 32), beatS: 0.15 * beatAt(f, 32, 6), gillGlow: tween(l, 50, 70, E.inOutSine),
    flow: { veins: tween(l, 4, 30, E.inOutSine), gills: tween(l, 14, 52, E.inOutSine) } });
  w.micro.blobs.forEach((b) => (b.visible = false));
  const gl = world(ORGANS.gillL, w.ghost), gr = world(ORGANS.gillR, w.ghost);
  w.micro.o2.forEach((o, k) => {
    const tgt = k % 2 ? gr : gl, side = k % 2 ? 1 : -1, t = ((l - 60 - k * 7) / 46);
    o.visible = t > 0 && t < 1; const e = E.inOutSine(Math.min(1, Math.max(0, t)));
    o.position.set(tgt.x + side * (0.65 - 0.6 * e), tgt.y + 0.22 * (1 - e) + 0.05 * Math.sin(f / 9 + k), tgt.z + 0.25 * (1 - e)); o.rotation.z = f / 20 + k; o.scale.setScalar(1.2 * (1 - 0.4 * e));
  });
  if (l > 60) sparkle(w, f, gl.clone().lerp(gr, 0.5), 0.5, 6, 9, 0.45);
  poseMike(w, f, { at: [-1.2, 0, 1.2], yaw: 0.6, surprise: 0.3, look: gl, arms: { right: { target: gl.clone().lerp(v3(-1.2, 1.0, 1.2), 0.55), weight: tween(l, 10, 24, E.outBack) } } });
  lightAt(w, gl, { from: v3(2, 8, 5), key: 0.9, rimA: 1.3 });
  const t = tween(l, 0, len, E.inOutSine), mid = gl.clone().lerp(gr, 0.5);
  const bl = world(ORGANS.bL, w.ghost), br = world(ORGANS.bR, w.ghost);
  return { cam: look([mid.x + 0.35 - 0.5 * t, mid.y + 0.05, 3.0 - 0.35 * t], [mid.x + 0.05 - 0.1 * t, mid.y - 0.12, mid.z], 44), bg: { top: "#3fb8de", mid: "#11679f", low: "#083768" }, labels: [
    { at: bl, text: "GILL HEART", color: "#ff9ab8", k: seg(l, 12, 22), dx: -120, dy: -60 },
    { at: br, text: "GILL HEART", color: "#ff9ab8", k: seg(l, 16, 26), dx: 130, dy: 70 },
    { at: gr.clone().add(v3(0.1, 0.12, 0)), text: "GILLS", color: "#ff6f9a", k: seg(l, 50, 60), dx: 120, dy: -150 },
    { at: w.micro.o2[0].getWorldPosition(new THREE.Vector3()), text: "O₂", color: "#9fe8ff", k: seg(l, 66, 74) * (1 - seg(l, 96, 102)), dx: -90, dy: -40 },
  ] };
};

// 5 · ONE BODY HEART. The central heart beats hard and blue, oxygen-rich blood streams out of it into the
// mantle and down all eight arms. The camera pulls back from the heart to the whole animal.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "ghost", "sparkles"]);
  const g: OctoOpts = { at: [0.1, 0.02, -0.2], scale: 1.6, yaw: 0, ground: true, arms: (k) => POSE.spread(k, f) };
  ghostAt(w, f, g, { hearts: 1, heartSize: 1.3, beatB: 0.5 * beatAt(f, 32), beatS: beatAt(f, 32, 6), gillGlow: 0.6,
    flow: { veins: 1, gills: 1, arteries: tween(l, 2, 30, E.inOutSine), arms: tween(l, 30, 100, E.inOutSine) } });
  const sh = world(ORGANS.sys, w.ghost);
  sparkle(w, f, sh, 0.35, 6, 11, 0.45);
  poseMike(w, f, { at: [-1.35, 0, 1.0], yaw: 0.55, joy: l > 80, look: sh, arms: { right: { offset: [0.06, 0.4, 0.15], weight: tween(l, 70, 84, E.outBack) } } });
  lightAt(w, sh, { from: v3(2, 8, 5), key: 0.9, rimA: 1.3 });
  const t = tween(l, 0, len, E.inOutCubic);
  return { cam: look([sh.x + 0.25 - 0.35 * t, sh.y - 0.1 * t, sh.z + 1.6 + 3.3 * t], [sh.x - 0.15 * t, sh.y - 0.5 * t, sh.z], 44), labels: [
    { at: sh, text: "BODY HEART", color: "#ff5a6a", k: seg(l, 6, 16) * (1 - seg(l, 96, 106)), dx: 150, dy: -190 },
  ] };
};

// 6 · BLUE BLOOD?! On a little lab bench on the sand: a sealed red vial (ours) and a sealed blue one (the
// octopus's); a small octopus perches by the blue one; Mike's eyes go wide. Push in.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "lab", "octo", "sparkles", "bubbles"]);
  w.lab.root.position.set(0.15, 0, -0.3);
  const blue = tween(l, 92, 104, E.outBack);
  w.lab.vials.forEach((v, k) => { v.rotation.y = 0; v.scale.setScalar(1 + (k ? 0.12 * blue + 0.03 * Math.sin(f / 6) * blue : 0)); });
  ((w.lab.liquids[1].material as THREE.MeshPhysicalMaterial)).emissiveIntensity = 0.35 + 0.5 * blue;
  w.lab.root.updateMatrixWorld(true);
  placeOcto(w.octo, f, { at: [1.02, 0.76, -0.25], scale: 0.34, yaw: -0.5, ground: true, look: -0.5, arms: (k) => (k === 1 ? mixPose(POSE.sit(k, f), POSE.wave(k, f), tween(l, 96, 108, E.outBack)) : POSE.sit(k, f)) });
  poseMike(w, f, { at: [-1.0, 0, 0.45], yaw: 0.5, surprise: 0.9 * blue, joy: false, look: v3(0.6, 1.2, -0.2), lift: Math.max(0, Math.sin((l - 92) / 5)) * 0.05 * seg(l, 92, 100) * (1 - seg(l, 108, 116)),
    arms: { left: { offset: [-0.1, 0.35, 0.12], weight: blue }, right: { offset: [0.1, 0.35, 0.12], weight: blue } } });
  const bv = w.lab.vials[1].getWorldPosition(new THREE.Vector3()).add(v3(0, 0.45, 0)), rv = w.lab.vials[0].getWorldPosition(new THREE.Vector3()).add(v3(0, 0.45, 0));
  if (l > 92) sparkle(w, f, bv, 0.45, 10, 13, 0.6);
  bubblesAt(w, f, v3(0.4, 1.4, -0.3), 0.5, 1.6, 8);
  lightAt(w, v3(0.1, 1.0, -0.2), { from: v3(2, 9, 5) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0, 1.35, 4.7 - 0.6 * t], [-0.05, 0.95, -0.2], 54), labels: [
    { at: rv, text: "OUR BLOOD", color: "#ff3d5e", k: seg(l, 20, 30), dx: -150, dy: 260 },
    { at: bv, text: "OCTOPUS", color: "#3d8bff", k: seg(l, 26, 36), dx: 140, dy: 330 },
  ] };
};

// 7 · COPPER VS IRON. Over each vial floats its oxygen carrier: a red bead cage round one iron ball over ours
// ("iron-based hemoglobin"), then a blue one round two copper balls over the octopus's ("copper-based
// hemocyanin"). The camera slides from one to the other.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "lab", "iron", "copper", "sparkles"]);
  w.lab.root.position.set(0.15, 0, -0.3); w.lab.vials.forEach((v) => v.scale.setScalar(1)); w.lab.root.updateMatrixWorld(true);
  const rv = w.lab.vials[0].getWorldPosition(new THREE.Vector3()), bv = w.lab.vials[1].getWorldPosition(new THREE.Vector3());
  const ki = seg(l, 18, 32), kc = seg(l, 112, 126);
  for (const [c, at, k, ph] of [[w.iron, rv, ki, 0], [w.copper, bv, kc, 2]] as const) {
    c.root.visible = k > 0.001; c.root.position.copy(at).add(v3(0, 1.6 + 0.05 * Math.sin(f / 14 + ph), 0.05)); c.root.scale.setScalar(0.85 * E.outBack(k));
    c.ring.rotation.set(0.5, f / 40 + ph, 0.2); c.root.rotation.y = 0.2 * Math.sin(f / 50);
  }
  poseMike(w, f, { at: [-1.05, 0, 0.75], yaw: 0.55, look: l < 100 ? rv.clone().add(v3(0, 1.7, 0)) : bv.clone().add(v3(0, 1.7, 0)), surprise: 0.3 * kc, joy: l > 140,
    arms: { right: { target: (l < 100 ? rv : bv).clone().add(v3(-0.3, 1.25, 0.4)), weight: tween(l, 24, 36, E.outBack) } } });
  if (l > 112) sparkle(w, f, bv.clone().add(v3(0, 1.75, 0)), 0.45, 8, 15, 0.55);
  lightAt(w, v3(0.1, 1.6, -0.2), { from: v3(2, 9, 5) });
  const t = tween(l, 70, 120, E.inOutSine), x = rv.x + (bv.x - rv.x) * t;
  return { cam: look([x * 0.9, 1.9, 3.6], [x * 0.7, 1.75, -0.2], 46), labels: [
    { at: rv.clone().add(v3(0, 1.3, 0.05)), text: "IRON", color: "#ff5a6a", k: seg(l, 26, 34), dx: -40, dy: 200 },
    { at: bv.clone().add(v3(0, 1.3, 0.05)), text: "COPPER", color: "#ffb06a", k: seg(l, 120, 128), dx: 40, dy: 200 },
  ] };
};

// 8 · OXYGEN CHANGES COLOR. Inside the blood, magnified: pale, lumpy protein blobs (hemocyanin, abstract); pairs
// of glowing oxygen drift in and dock, and each blob turns blue. Mike watches through his magnifier. Macro zoom.
const BLOBS = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU + 0.4, r = i === 0 ? 0 : 0.48; return i === 0 ? v3(0, 0, 0) : v3(Math.cos(a) * r, Math.sin(a) * r * 0.9, Math.sin(a * 2) * 0.15); });
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "snow", "micro", "magnifier", "sparkles"]);
  const c = v3(0.45, 1.3, 0); w.micro.root.position.copy(c); w.micro.root.rotation.set(0, 0, 0); w.micro.root.scale.setScalar(1);
  w.micro.blobs.forEach((b, i) => {
    const at = BLOBS[i]; b.position.set(at.x + 0.02 * Math.sin(f / 17 + i), at.y + 0.02 * Math.cos(f / 13 + i), at.z); b.rotation.set(f / 90 + i, f / 70, 0);
    const bind = 26 + ((i * 3) % 7) * 7, k = tween(l, bind + 18, bind + 30, E.inOutSine), m = w.micro.mats[i];
    m.color.copy(new THREE.Color("#e8eef5")).lerp(new THREE.Color("#2f7bff"), k); m.emissiveIntensity = 0.5 * k; b.scale.setScalar(1 + 0.08 * Math.sin(Math.PI * seg(l, bind + 16, bind + 30)));
    const o = w.micro.o2[i], t = E.inOutSine(seg(l, bind, bind + 18)), from = v3(1.5 + 0.2 * Math.sin(i), 0.7 - (i % 3) * 0.6, 0.4);
    o.visible = l > bind - 10; o.position.copy(from).lerp(v3(at.x + 0.18, at.y + 0.18, at.z + 0.2), t); o.rotation.z = f / 15 + i; o.scale.setScalar(1.3);
  });
  poseMike(w, f, { scale: 0.9, at: [-0.72, 0.6, 0.95], yaw: 0.6, float: true, surprise: 0.3 + 0.4 * seg(l, 70, 80), look: c, joy: l > 90, arms: { right: { offset: [0.04, 0.3, 0.2], weight: tween(l, 4, 18, E.outBack) } } });
  const mg = w.props.magnifier, h = handOf(w, "right"); mg.position.copy(h).add(v3(0, -0.08, 0.02)); mg.rotation.set(0, 0.55, -0.15); mg.scale.setScalar(1.1);
  if (l > 60) sparkle(w, f, c, 0.8, 10, 17, 0.55);
  lightAt(w, c, { from: v3(2, 6, 5), key: 0.9, rimA: 1.4, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.15 - 0.05 * t, 1.4, 4.2 - 0.7 * t], [0.1 + 0.1 * t, 1.25, 0], 50), bg: { top: "#123a6e", mid: "#0a2350", low: "#06122e" }, rays: 0.25, vig: 0.4, labels: [
    { at: w.micro.o2[0].getWorldPosition(new THREE.Vector3()), text: "O₂", color: "#9fe8ff", k: seg(l, 22, 30) * (1 - seg(l, 50, 56)), dx: 40, dy: -120 },
  ] };
};

// 9 · OCEAN SURVIVOR. The octopus glides over the reef, arms trailing, and settles on a rock; Mike follows in
// his pod. Sunbeams. Wide tracking.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "pod", "octo", "rock", "bubbles", "sparkles"]);
  w.rock.position.set(0.9, 0.05, -0.4); w.rock.scale.set(1.3, 0.55, 1.1);
  const go = tween(l, 0, 78, E.inOutSine), land = tween(l, 64, 96, E.inOutCubic);
  const x = -1.1 + 2.0 * go, y = 1.5 - 0.5 * go + 0.08 * Math.sin(l / 10) * (1 - land) - 0.27 * land;
  placeOcto(w.octo, f, { at: [x, y, -0.4], scale: 0.62, yaw: (Math.PI / 2) * (1 - land) - 0.2 * land, pitch: 0.75 * (1 - land), ground: land > 0.5, look: 0.4,
    arms: (k) => mixPose(POSE.glide(k, f), POSE.sit(k, f), land) });
  podMike(w, f, [-1.25 + 1.0 * go, 1.25, 0.75], { yaw: 0.35, joy: l > 70, look: v3(x, y, -0.4) });
  bubblesAt(w, f, v3(x - 0.5, y - 0.3, -0.4), 0.4, 1.4, 12);
  if (land > 0.8) sparkle(w, f, v3(0.9, 0.9, -0.4), 0.5, 6, 19, 0.5);
  lightAt(w, v3(0, 1, 0), { from: v3(2, 9, 4) });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.55 + 0.9 * t, 1.45, 4.9], [-0.45 + 0.85 * t, 1.1, -0.2], 50), rays: 1.6 };
};

// 10 · NATURE IS AMAZING. The octopus sits on the sand and waves one arm; Mike waves back; above them three
// hearts and a blue drop bob among rising bubbles. Dolly out.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "seabed", "snow", "octo", "hearts", "drop", "sparkles", "bubbles"]);
  placeOcto(w.octo, f, { at: [0.62, 0.02, -0.4], scale: 0.8, yaw: -0.35, ground: true, look: -0.5, arms: (k) => (k === 0 ? mixPose(POSE.sit(k, f), POSE.wave(k, f), tween(l, 40, 56, E.outBack)) : POSE.sit(k, f)) });
  const c = v3(0.0, 1.95, -0.4), spots = [v3(-0.5, 0, 0), v3(0, 0.15, 0), v3(0.5, 0, 0)];
  w.hearts.forEach((h, k) => { popHeart(h, c.clone().add(spots[k]).add(v3(0, 0.05 * Math.sin(f / 14 + k * 2), 0)), 0.32, seg(l, 2 + k * 5, 14 + k * 5), beatAt(f, 32, k * 4)); h.root.rotation.set(0, 0.25 * Math.sin(f / 30 + k), 0.12 * Math.sin(f / 22 + k)); });
  const d = w.drop; d.visible = true; d.position.copy(c).add(v3(0, -0.45, 0.1)).add(v3(0, 0.04 * Math.sin(f / 13), 0)); d.scale.setScalar(0.36 * E.outBack(seg(l, 20, 32))); d.rotation.y = f / 40;
  const waveW = tween(l, 60, 72, E.outBack), wave = Math.sin(l / 3.2) * 0.1;
  poseMike(w, f, { at: [-0.85, 0, 0.55], yaw: 0.35, joy: true, look: l < 60 ? v3(0.6, 0.8, -0.4) : v3(-0.9, 1.0, 5),
    arms: { right: { offset: [0.08 + wave, 0.4, 0.08], weight: waveW }, left: { offset: [-0.06, 0.1, 0.16] } } });
  sparkle(w, f, c, 0.9, 14, 21);
  bubblesAt(w, f, v3(0.1, 0.3, -0.5), 3.2, 3.6, 50);
  lightAt(w, v3(0, 1.1, 0), { from: v3(2, 9, 5), key: 1.05, rimA: 1.3, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0, 1.15 + 0.1 * t, 4.1 + 1.0 * t], [0.0, 0.98, -0.2], 50), labels: [
    { at: w.octo.root.position.clone().add(v3(0.0, 1.35 * 0.78, 0)), text: "8 ARMS", color: "#ffb347", k: seg(l, 43, 52) * (1 - seg(l, 120, 130)), dx: 160, dy: -60 },
  ] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(octopusScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const octopus: Film = {
  meta: { title: "An Octopus Has Three Hearts and Blue Blood", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 400,
    score: { tempo: BPM, form: "mystery meet hearts flow blue chemistry oxygen ocean finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
