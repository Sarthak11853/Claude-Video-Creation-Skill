// SHARKS ARE OLDER THAN TREES! A ~54 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike stands between a little shark and a leafy tree and asks which came first; a time
//                   portal opens.
//   Transformation: back in the Ordovician sea (no forests on the bare land), tiny fossil scales hint at
//                   shark-like ancestors, confirmed scales date to ~420 million years, and the oldest known
//                   fossil forests (~390 million years) come tens of millions of years later.
//   Payoff:         the lineage changed shape and survived Earth's upheavals; Mike waves beside a modern
//                   shark while the portal shows the scales and the first trees behind them.
// The token: the fossil scale (a dermal denticle), from the lab to the museum to the timeline to the portal.
//
// Clock: the narration (ElevenLabs, voice Jessica; films/shark/narration.json, baked in sharkVoice.ts) is
// measured first; every cut sits on the 105.9 bpm grid (a beat = 17 frames) between two lines.
// The prehistoric animals and plants are illustrative reconstructions, not exact ones.
// Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./sharkVoice";
import { sharkScore } from "./sharkScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, type World, type Shark, type Name } from "./sharkWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1632;                                                                 // 24 bars: the voice (1561) and a button
const CUTS = [0, 153, 340, 442, 612, 765, 952, 1088, 1224, 1360, N];           // each between two lines, on the grid
const TITLES = ["OLDER THAN TREES?", "450 MILLION YEARS AGO", "NO FORESTS YET", "TINY FOSSIL CLUES", "420 MILLION YEARS", "THE FIRST FORESTS", "OCEAN BEFORE FOREST", "EVOLUTION NEVER STOPPED", "SURVIVORS OF DEEP TIME", "FOLLOW FACT TOONZ"];
const TITLE_ACCENT = ["#62f4ff", "#ffd23f", "#ffb347", "#7ff4ff", "#ffd23f", "#9dff7a", "#62f4ff", "#ff9ad6", "#ffd23f", "#62f4ff"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string; gx?: number; gy?: number };
const WATER: Bg = { top: "#55d2ee", mid: "#1580b8", low: "#0b3f7a", glow: "rgba(230,255,255,0.35)" };
const backdrop = (ctx: Ctx, env: Env, o: Bg) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top); g.addColorStop(0.5, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  if (o.glow) { const x = env.W * (o.gx ?? 0.55), y = env.H * (o.gy ?? -0.05), rg = ctx.createRadialGradient(x, y, 0, x, y, env.H * 0.6); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H); }
  ctx.restore();
};
const lerpBg = (a: Bg, b: Bg, t: number): Bg => { const m = (x: string, y: string) => "#" + new THREE.Color(x).lerp(new THREE.Color(y), t).getHexString(); return { top: m(a.top, b.top), mid: m(a.mid, b.mid), low: m(a.low, b.low), glow: t < 0.5 ? a.glow : b.glow }; };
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
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.76;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) { let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j; lines = [text.slice(0, best), text.slice(best + 1)]; }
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

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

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
const lightAt = (w: World, focus: THREE.Vector3, o: { key?: number; rimA?: number; rimB?: number; fill?: number; from?: THREE.Vector3; keyColor?: string; fillSky?: string; fillGround?: string } = {}) => {
  w.key.position.copy(o.from ?? focus.clone().add(v3(5, 6, 6))); w.key.target.position.copy(focus); w.key.intensity = 2.8 * (o.key ?? 1); w.key.color.set(o.keyColor ?? "#fff3d6");
  w.rimA.position.copy(focus).add(v3(-6, 3, -6)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.4 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(6, 2, -6)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.6 * (o.rimB ?? 1);
  w.fill.intensity = 0.75 * (o.fill ?? 1); w.fill.color.set(o.fillSky ?? "#9fe6ff"); w.fill.groundColor.set(o.fillGround ?? "#24406e");
};
const fog = (w: World, color: string, near: number, far: number) => { w.fog.color.set(color); w.fog.near = near; w.fog.far = far; };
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
/** a shark (or relative) swimming in place: position, heading (radians about y; 0 = nose to +x), size */
const swim = (s: Shark, f: number, at: V3, heading: number, scale: number, rate = 1, bank = 0) => {
  s.root.visible = true; s.root.position.set(at[0], at[1] + 0.04 * Math.sin(f / 23 + s.len * 3), at[2]); s.root.rotation.set(0, heading, bank + 0.04 * Math.sin(f / 31)); s.root.scale.setScalar(scale); s.set(f, rate);
};
const seabedLife = (w: World, f: number, crinoids = true) => { w.seabed.crinoids.forEach((c) => { c.root.visible = crinoids; c.set(f); }); w.seabed.trilobites.forEach((t) => { t.root.visible = crinoids; t.set(f); }); };
const UNDER: Name[] = ["seabed", "snow"];

// ---------------------------------------------------------------- the frame
type ShotFn = (w: World, f: number, local: number, len: number) => { cam: CamState; exposure?: number; bg: Bg; vig?: number; rays?: number };
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "sharkWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "sharkCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 300));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, ["mike"]);
  w.caustics.offset.set(f * 0.0011, f * 0.0007);
  w.snow.position.set(Math.sin(f / 200) * 0.3, -((f * 0.0025) % 1), 0); w.snow.rotation.y = f * 0.0004;
  w.props.past.position.set(0, 0, 0); w.props.pod.scale.setScalar(1);
  const out = fn(w, f, local, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, env.H * 0.06, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  backdrop(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  rays(ctx, env, f, out.rays ?? 0);
  vignette(ctx, env, out.vig ?? 0.26, "#04163a");
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · OLDER THAN TREES? On a little round stage Mike stands between a floating miniature shark and a
// leafy tree; behind him a glowing time portal opens and his eyes go wide. Slow push in.
const s1: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "studio", "leafy", "portal", "sparkles"], ["white"]);
  fog(w, "#1d2a5e", 8, 40);
  const open = E.outBack(seg(l, 48, 78)), turn = tween(l, 70, 92, E.inOutSine);
  w.props.portal.root.position.set(0, 1.45, -1.6); w.props.portal.root.rotation.set(0, 0, l * 0.01); w.props.portal.set(1.15 * open, f / FPS);
  swim(w.sharks.white, f, [-0.85, 1.2, 0.2], 0.35, 0.6, 1.2);
  w.props.leafy.position.set(0.95, 0.06, 0.05); w.props.leafy.scale.setScalar(0.95);
  const lookAt = l < 70 ? (Math.sin(l / 22) > 0 ? v3(-0.85, 1.2, 0.2) : v3(0.95, 1.0, 0.05)) : v3(0, 1.4, -1.6);
  poseMike(w, f, { scale: 0.95, at: [0, 0.06, 0.45], yaw: -0.15 * turn, surprise: 0.6 * E.outBack(seg(l, 74, 86)), look: lookAt, lean: -0.05 * turn,
    arms: { left: { offset: [-0.1, 0.3, 0.05], weight: tween(l, 76, 88, E.outBack) }, right: { offset: [0.1, 0.3, 0.05], weight: tween(l, 76, 88, E.outBack) } } });
  if (open > 0.3) sparkle(w, f, v3(0, 1.45, -1.5), 1.2, 14, 3, open);
  lightAt(w, v3(0, 0.9, 0), { from: v3(3, 8, 6), rimA: 1.3, rimB: 1.3 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0, 1.3, 5.4 - 1.1 * t], [0, 1.12, 0], 50), bg: { top: "#3a2f7a", mid: "#1d2a5e", low: "#0c1434", glow: "rgba(150,120,255,0.35)" }, vig: 0.32 };
};

// 2 · 450 MILLION YEARS AGO. Mike floats in a glass pod above an Ordovician sea floor: trilobites crawl,
// crinoids wave their feathery arms, early jawless fish pass as silhouettes far off. Gentle descent.
const s2: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", ...UNDER, "pod", "bubbles"], ["ghost0", "ghost1", "ghost2", "ghost3", "ghost4"]);
  seabedLife(w, f); fog(w, "#1580b8", 3, 15);
  ([[0.7, 0.9, 0.5, 0.75], [1.15, 0.1, 2.4, 0.6], [-0.5, 1.6, -0.6, 0.55], [0.15, -0.3, 1.2, 0.5], [-1.1, 0.4, 0.3, 0.6]] as number[][]).forEach(([x, z, ry, s], k) => { const tr = w.seabed.trilobites[k].root; tr.position.set(x + 0.05 * Math.sin(l / 30 + k), 0.03, z); tr.rotation.y = ry; tr.scale.setScalar(s); });
  ([[-1.2, -0.6, 1.0], [1.3, -0.9, 1.3], [0.4, -1.6, 1.1], [-0.4, -1.1, 0.8]] as number[][]).forEach(([x, z, s], k) => { const c = w.seabed.crinoids[k].root; c.position.set(x, 0, z); c.scale.setScalar(s); });
  const t = tween(l, 0, len, E.inOutSine);
  const pod = w.props.pod; pod.position.set(-0.2, 1.45 - 0.3 * t + 0.05 * Math.sin(l / 18), 0.4); pod.rotation.set(0, 0.4, 0.04 * Math.sin(l / 23));
  poseMike(w, f, { scale: 0.8, at: [pod.position.x, pod.position.y + 0.05, pod.position.z], yaw: 0.4, surprise: 0.3, look: v3(0.6, 0.2, -0.5), arms: { right: { offset: [0.12, 0.12, 0.2], weight: tween(l, 30, 44, E.outBack) } } });
  w.ghosts.forEach((g, k) => { const x = -7 + ((l * (0.02 + k * 0.004) + k * 3.1) % 14); swim(g, f, [x, 1.6 + k * 0.35, -6.5 - k * 1.3], 0, 0.9 + 0.2 * k, 0.8); });
  bubblesAt(w, f, v3(-0.3, 0.8, 0.5), 1.6, 2.6, 18);
  lightAt(w, v3(0, 0.6, 0), { from: v3(2, 9, 4), rimA: 1.2 });
  return { cam: look([0.3, 2.9 - 0.9 * t, 5.6 - 0.4 * t], [0.05, 1.0 - 0.3 * t, 0], 52), bg: WATER, rays: 1, vig: 0.3 };
};

// 3 · NO FORESTS YET. The pod rises out of the sea above a rocky coastline: bare rock, a few low green
// mats at the water's edge, the open ocean under a golden sun. Wide crane up.
const s3: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "coast", "pod"]);
  fog(w, "#f3c98a", 25, 110);
  const t = tween(l, 0, len, E.inOutSine), sea = w.coast.seaGeo.getAttribute("position") as THREE.BufferAttribute, base = w.coast.seaBase;
  for (let i = 0; i < sea.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; sea.setY(i, 0.05 * Math.sin(x * 0.7 + f * 0.06) + 0.035 * Math.sin(z * 0.9 - f * 0.05 + x * 0.2)); }
  sea.needsUpdate = true; w.coast.seaGeo.computeVertexNormals();
  const pod = w.props.pod; pod.position.set(1.6, 0.9 + 1.4 * t + 0.04 * Math.sin(l / 14), 3.6); pod.rotation.set(0, -0.6, 0.05 * Math.sin(l / 20));
  poseMike(w, f, { scale: 0.8, at: [pod.position.x, pod.position.y + 0.05, pod.position.z], yaw: -0.9, look: v3(-4, 1.5, -2), surprise: 0.2 });
  lightAt(w, v3(0, 1, 0), { from: v3(14, 7, -6), keyColor: "#ffd59a", key: 1.1, rimA: 0.6, rimB: 1.4, fill: 1.1, fillSky: "#ffe0b0", fillGround: "#6b5a48" });
  return { cam: look([5.5, 1.6 + 2.4 * t, 9.5], [0.2, 1.2 + 1.4 * t, -0.5], 58), bg: { top: "#7fb6e6", mid: "#f6cf8f", low: "#f39a5a", glow: "rgba(255,240,190,0.75)", gx: 0.8, gy: 0.35 }, vig: 0.18, exposure: 1.02 };
};

// 4 · TINY FOSSIL CLUES. In a glowing lab Mike peers through a magnifier at a tiny fossil scale; an
// enlarged tooth-like scale turns slowly against the dark blue. Macro dolly in.
const s4: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "bench", "labMag", "tiny", "denticle", "sparkles"]);
  fog(w, "#0e1d4a", 6, 30);
  w.props.bench.position.set(0, 0, 0); w.props.bench.scale.setScalar(0.72);
  w.props.labMag.position.set(0.18 + 0.52 * 0.62, 0.61, 0.0); w.props.labMag.scale.setScalar(0.62); w.props.labMag.rotation.y = Math.PI;
  w.props.tiny.root.position.set(0.18, 0.62, 0); w.props.tiny.root.scale.setScalar(0.06); w.props.tiny.root.rotation.y = l * 0.02;
  const big = w.props.denticle.root, grow = E.outBack(seg(l, 10, 34));
  big.position.set(0.5, 1.7 + 0.04 * Math.sin(l / 16), -0.4); big.scale.setScalar(0.85 * grow); big.rotation.set(0.85, 0.4 + l * 0.022, 0, "XYZ");
  const peer = tween(l, 6, 24, E.inOutSine);
  poseMike(w, f, { scale: 1, at: [-0.3, 0, -0.55], yaw: 0.25, lean: 0.14 * peer, look: l < 62 ? v3(0.18, 0.63, 0) : v3(0.5, 1.7, -0.4), surprise: 0.45 * E.outBack(seg(l, 62, 76)), joy: l > 120,
    arms: { right: { target: v3(0.0, 0.8, -0.15), weight: 0.8 * peer } } });
  sparkle(w, f, v3(0.5, 1.7, -0.4), 0.55, 10, 5, 0.6 * grow);
  lightAt(w, v3(0.2, 1.2, 0), { from: v3(2, 7, 5), rimA: 1.5, rimB: 1.2, fill: 0.8, fillSky: "#8fb6ff", fillGround: "#1a2450" });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.2 + 0.1 * t, 1.45, 3.9 - 0.8 * t], [0.1 + 0.05 * t, 1.2, 0], 50), bg: { top: "#1e3a8a", mid: "#0f2160", low: "#081236", glow: "rgba(120,200,255,0.35)", gx: 0.6, gy: 0.3 }, vig: 0.34 };
};

// 5 · 420 MILLION YEARS. A layered rock slab on a museum plinth splits open to reveal a fossil scale;
// Mike points at it, delighted. Slow orbit.
const s5: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "plinth", "slab", "fossil", "sparkles"]);
  fog(w, "#2a2036", 8, 40);
  w.props.plinth.position.set(0, 0, 0);
  const sl = w.props.slab, open = tween(l, 14, 50, E.inOutCubic);
  sl.root.position.set(0, 0.81, 0); sl.root.scale.setScalar(0.85);
  sl.left.position.x = -0.32 * open; sl.left.rotation.y = 0.55 * open; sl.right.position.x = 0.32 * open; sl.right.rotation.y = -0.55 * open;
  (sl.glow.material as THREE.MeshBasicMaterial).opacity = 0.5 * open;
  const fo = w.props.fossil.root; fo.position.set(0, 1.28 + 0.05 * Math.sin(l / 14), 0.05); fo.scale.setScalar(0.42 * E.outBack(seg(l, 34, 56))); fo.rotation.set(0.5, -0.5 + l * 0.012, 0);
  const point = tween(l, 50, 64, E.outBack);
  poseMike(w, f, { scale: 0.9, at: [-0.7, 0, 0.95], yaw: 0.55, joy: l > 70, surprise: 0.4 * point, look: v3(0, 1.28, 0.05), arms: { right: { target: v3(-0.2, 1.1, 0.6), weight: point } } });
  if (open > 0.6) sparkle(w, f, v3(0, 1.3, 0.1), 0.45, 10, 7, 0.6);
  lightAt(w, v3(0, 1.1, 0), { from: v3(1, 8, 4), keyColor: "#ffe6c0", rimA: 1.2, rimB: 1.4, fill: 0.7, fillSky: "#ffd9b0", fillGround: "#2a1e30" });
  const a = -0.45 + 0.55 * tween(l, 0, len, E.inOutSine), R = 3.9;
  return { cam: look([Math.sin(a) * R - 0.15, 1.6, Math.cos(a) * R + 0.3], [-0.15, 1.12, 0], 54), bg: { top: "#4a3550", mid: "#2a2036", low: "#140f1e", glow: "rgba(255,210,150,0.35)", gx: 0.5, gy: 0.1 }, vig: 0.36 };
};

// 6 · THE FIRST FORESTS. A portal opens onto a Devonian landscape: slender cladoxylopsid trees with
// tufted crowns, low leafless stems; Mike explores the forest floor. Forward tracking through the portal.
const s6: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "forest", "portal2", "sparkles"]);
  fog(w, "#c9d6a8", 5, 32);
  const t = tween(l, 0, len, E.inOutSine), cz = 6.2 - 3.6 * t;
  const po = w.props.portal2; po.root.position.set(0, 1.35, 4.9); po.root.rotation.set(0, 0, l * 0.01); po.set(1.9 * E.outBack(seg(l, 0, 16)), f / FPS);
  po.root.visible = cz > 4.95;
  const yaw = -0.3 + 0.7 * tween(l, 30, 120, E.inOutSine);
  poseMike(w, f, { scale: 1, at: [0.25, 0, 0.2 - 0.6 * t], yaw, look: v3(-1 + 2.4 * tween(l, 30, 120, E.inOutSine), 3.2, -3), tilt: -0.06, joy: l > 90 });
  lightAt(w, v3(0, 1.4, -1), { from: v3(4, 10, 3), keyColor: "#fff0c8", rimA: 0.9, rimB: 1.2, fill: 1.05, fillSky: "#e8f0c8", fillGround: "#5a5a32" });
  return { cam: look([0.1, 1.25, cz], [0.15, 1.55, cz - 5], 54), bg: { top: "#a8cfe0", mid: "#dfe6b8", low: "#c9d6a8", glow: "rgba(255,250,220,0.6)", gx: 0.6, gy: 0.2 }, vig: 0.22 };
};

// 7 · OCEAN BEFORE FOREST. An unlabelled timeline: a glowing path runs from the sea to the land; fossil
// scales glow on the ocean side first, and primitive trees rise further along. Mike hops between them.
// Smooth lateral tracking.
const s7: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "timeline", "sparkles"]);
  fog(w, "#bfe6f0", 8, 34);
  const t = tween(l, 0, len, E.inOutSine), mx = -4.2 + 8.4 * t, hop = Math.abs(Math.sin(l / 5)) * 0.08 * Math.min(1, l / 10) * (1 - seg(l, len - 12, len));
  w.timeline.scales.forEach((s, k) => { const p = E.outBack(seg(l, 4 + k * 8, 20 + k * 8)); s.scale.setScalar(0.5 * p); s.rotation.y = l * 0.03 + k; s.position.y = 0.2 + 0.03 * Math.sin(l / 12 + k); });
  w.timeline.trees.forEach((tr, k) => { const g = E.outCubic(seg(l, 60 + k * 14, 96 + k * 14)); tr.scale.set(Math.max(0.001, 0.4 + 0.6 * g), Math.max(0.001, g), Math.max(0.001, 0.4 + 0.6 * g)); tr.visible = g > 0.001; });
  poseMike(w, f, { scale: 0.9, at: [mx, 0.02, 0.15], yaw: 1.15, lift: hop, look: mx < 0 ? v3(-4, 0.4, 0.6) : v3(4, 1.4, -1), joy: l > 100 });
  sparkle(w, f, v3(mx < 0 ? -4.1 : 4, 0.6, 0.4), 0.8, 8, 9, 0.6);
  lightAt(w, v3(mx, 0.8, 0), { from: v3(mx + 3, 9, 5), rimA: 1.1, rimB: 1.1 });
  return { cam: look([mx + 0.2, 1.75, 4.6], [mx + 0.35, 0.95, 0], 52), bg: { top: "#7fc4ec", mid: "#c7ecf2", low: "#e7f3d8", glow: "rgba(255,255,230,0.5)", gx: 0.5, gy: 0.15 }, vig: 0.2 };
};

// 8 · EVOLUTION NEVER STOPPED. From his pod Mike watches a parade: stylised prehistoric fish (a jawless
// armoured fish, a spiny acanthodian, an early Cladoselache-like shark, a brush-backed Stethacanthus-like
// shark), a glowing curtain, then modern sharks (reef, hammerhead, whale shark). Gentle pan.
const s8: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", ...UNDER, "pod", "bubbles"], ["jawless", "spiny", "clado", "stetha", "reef", "hammer", "whale"]);
  seabedLife(w, f, false); fog(w, "#1580b8", 6, 24);
  const t = tween(l, 0, len, E.inOutSine), cx = -2.6 + 6.6 * t, S = w.sharks;
  swim(S.jawless, f, [-3.3, 1.5, 0], 0.15, 1.0, 1); swim(S.spiny, f, [-2.1, 1.55, 0], 0.15, 1.1, 1.1); swim(S.clado, f, [-0.7, 1.6, 0], 0.15, 1.0, 1); swim(S.stetha, f, [0.7, 1.55, 0], 0.15, 1.1, 1);
  swim(S.reef, f, [2.4, 1.6, 0], 0.15, 1.0, 1.1); swim(S.hammer, f, [3.9, 1.55, -0.1], 0.15, 1.0, 1); swim(S.whale, f, [5.9, 1.7, -1.2], 0.15, 0.9, 0.6);
  const pod = w.props.pod; pod.position.set(cx - 0.95, 0.3 + 0.04 * Math.sin(l / 18), 1.2); pod.rotation.set(0, 0.5, 0.03 * Math.sin(l / 21)); pod.scale.setScalar(0.62);
  poseMike(w, f, { scale: 0.5, at: [pod.position.x, pod.position.y + 0.03, pod.position.z], yaw: 0.5, look: v3(cx + 0.3, 1.5, 0), surprise: 0.3, joy: l > 90 });
  bubblesAt(w, f, v3(cx, 0.6, -0.6), 3, 2.6, 24);
  lightAt(w, v3(cx, 1.3, 0), { from: v3(cx + 2, 9, 5), rimA: 1.2, rimB: 1.2 });
  return { cam: look([cx, 1.3, 4.0], [cx + 0.1, 1.2, 0], 56), bg: WATER, rays: 0.9, vig: 0.3 };
};

// 9 · SURVIVORS OF DEEP TIME. Mike watches a symbolic Earth turn while its continents drift from one
// ancient landmass to today's; the stars give way to blue water and a group of modern sharks glides past.
// Slow orbit.
const s9: ShotFn = (w, f, l, len) => {
  const water = tween(l, 70, 96, E.inOutSine);
  showOnly(w, ["mike", "earth", "stars", "sparkles", ...(water > 0.01 ? (["snow", "bubbles"] as Name[]) : [])], water > 0.01 ? ["extra0", "extra1", "extra2"] : []);
  fog(w, water > 0.5 ? "#1580b8" : "#0b1236", 10, 60);
  const e = w.props.earth, em = e.modernMat, k = tween(l, 18, 70, E.inOutSine);
  e.root.position.set(0.45, 2.0 + 0.9 * water, -1.8 - 1.5 * water); e.root.scale.setScalar(1.05 * (1 - 0.45 * water)); e.root.rotation.set(0.35, l * 0.012, 0.15);
  em.opacity = k; em.needsUpdate = false;
  (w.stars.material as THREE.PointsMaterial).opacity = 0.9 * (1 - water);
  w.extra.slice(0, 3).forEach((s, j) => { const x = 4.5 - 9 * seg(l, 72 + j * 8, len + 20 + j * 8); swim(s, f, [x, 1.1 + j * 0.42, 0.6 - j * 0.7], Math.PI, 0.7 - j * 0.05, 1.1); });
  poseMike(w, f, { scale: 0.85, at: [-0.7, 0.55, 1.0], yaw: 0.45, float: true, look: water < 0.5 ? v3(0.45, 2.0, -1.8) : v3(1.5, 1.4, 0.4), surprise: 0.3, joy: l > 100 });
  sparkle(w, f, v3(0.45, 2.0, -1.8), 1.4, 10, 11, 0.6 * (1 - water));
  if (water > 0.01) bubblesAt(w, f, v3(0, 0.4, 0), 3, 3, 30);
  lightAt(w, v3(0, 1.4, 0), { from: v3(5, 6, 6), rimA: 1.3, rimB: 1.0, fill: 0.6 + 0.4 * water });
  const a = -0.2 + 0.35 * tween(l, 0, len, E.inOutSine), R = 4.4;
  return { cam: look([Math.sin(a) * R, 1.55, Math.cos(a) * R], [0.0, 1.45, 0], 52), bg: lerpBg({ top: "#1a1f5e", mid: "#0b1236", low: "#05081e", glow: "rgba(120,160,255,0.25)" }, WATER, water), rays: water, vig: 0.32 };
};

// 10 · FOLLOW FACT TOONZ. A bright sea: Mike waves beside a friendly modern shark; behind them a time
// portal shows a fossil scale and two primitive trees; sparkles everywhere. Gentle pullback.
const s10: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", ...UNDER, "portal", "past", "sparkles", "bubbles"], ["white"]);
  seabedLife(w, f, false); fog(w, "#2aa6d8", 7, 28);
  const open = E.outBack(seg(l, 10, 40));
  const po = w.props.portal; po.root.position.set(0.15, 2.0, -2.3); po.root.rotation.set(0, 0, l * 0.008); po.set(1.25 * open, f / FPS); (po.mat.uniforms.uA as { value: number }).value = 0.45;
  w.props.past.position.set(0.15, 1.75, -2.75); w.props.past.scale.setScalar(Math.max(0.001, open * 0.9)); w.props.past.rotation.y = 0.2 + 0.1 * Math.sin(l / 40);
  w.props.past.children[0].rotation.y = l * 0.02;
  swim(w.sharks.white, f, [0.55, 1.15, 0.3], Math.PI - 0.35, 0.8, 1.1);
  const waveW = tween(l, 30, 42, E.outBack), wave = Math.sin(l / 3.2) * 0.1;
  poseMike(w, f, { scale: 1, at: [-0.6, 0, 0.85], yaw: 0.25, joy: true, look: l < 40 ? v3(0.55, 1.15, 0.3) : v3(-0.4, 1.0, 5),
    arms: { right: { offset: [0.08 + wave, 0.4, 0.08], weight: waveW }, left: { offset: [-0.06, 0.1, 0.16] } } });
  sparkle(w, f, v3(0.1, 1.6, -0.6), 1.6, 22, 19);
  bubblesAt(w, f, v3(0.2, 0.3, -0.3), 3.4, 3.6, 50);
  lightAt(w, v3(0, 1.2, 0), { from: v3(2, 9, 5), key: 1.1, rimA: 1.3, rimB: 1.3 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.05, 1.3 + 0.2 * t, 3.9 + 1.3 * t], [0.05, 1.3 + 0.1 * t, -0.2], 52), bg: { top: "#7fe6ff", mid: "#2aa6d8", low: "#0d5fa0", glow: "rgba(240,255,255,0.45)" }, rays: 1.1, vig: 0.24, exposure: 1.05 };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(sharkScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const shark: Film = {
  meta: { title: "Sharks Are Older Than Trees!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 700,
    score: { tempo: BPM, form: "portal ancient coast fossil confirm forest timeline evolve deeptime finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
