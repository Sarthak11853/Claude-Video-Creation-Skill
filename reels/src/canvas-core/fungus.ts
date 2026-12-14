// THE HUMONGOUS FUNGUS. A ~43 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike walks through a misty Oregon pine forest and a golden pulse runs under his feet: something
//                   huge is alive down there.
//   Transformation: the honey mushrooms by a tree are only the fruiting bodies of one fungus (Armillaria ostoyae) whose
//                   hidden mycelium spreads through soil and roots over about 9.65 km² (about 1,350 football fields),
//                   can infect trees, and was shown by genetic tests to be one individual, perhaps 2,000+ years old.
//   Payoff:         back at the little mushroom cluster, the camera pulls back over the glowing network and Mike waves:
//                   next time you see a mushroom, think of what's hiding below.
// The token: the honey-mushroom tuft at the foot of tree A (shots 2, 3, 9 and 10).
//
// Honesty: the glowing network, the amber footprint over the forest, the cutaways and the DNA patterns are
// illustrations (pills say so); the size and the age are estimates (pills say so).
//
// Clock: the narration (Kokoro, voice af_heart; films/fungus/narration.json, baked in fungusVoice.ts) is measured
// first; every cut sits on the 100 bpm grid (a beat = 18 frames) just before its line, and each event lands on the
// word that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./fungusVoice";
import { fungusScore } from "./fungusScore";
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
import { buildWorld, showOnly, groundY, aerialY, pitchAt, PITCH, CLUSTER, TREE_A, TREE_B, TREE_C, DNA_COL, type World, type Name } from "./fungusWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100;
const T = VOICE.timing;
const N = 1296;                                                              // 18 bars: the voice (1253) up to the bar
const CUTS = [0, 108, 234, 360, 522, 630, 756, 882, 1008, 1098, N];          // each just before its line, on the grid
const TITLES = ["ONE GIANT ORGANISM?", "HUMONGOUS FUNGUS", "THE HIDDEN NETWORK", "9.65 SQUARE KILOMETRES", "1,350 FOOTBALL FIELDS", "MYCELIUM", "ROOT TO ROOT", "ONE GENETIC INDIVIDUAL", "THOUSANDS OF YEARS", "NATURE IS AMAZING"];
const TITLE_ACCENT = ["#ffd34a", "#ffb347", "#ffd34a", "#ffb347", "#5fe39a", "#ffe08a", "#ff9a6a", "#7fe7ff", "#ffd34a", "#5fe39a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const MIST: Sky = { top: "#6f9ea4", mid: "#a4c4c0", low: "#b3cdc6" };
const CUT: Sky = { top: "#6f9ea4", mid: "#a4c4c0", low: "#24180f" };
const SOIL: Sky = { top: "#2a1d14", mid: "#1d140e", low: "#120c08" };
const sky = (ctx: Ctx, env: Env, o: Sky = MIST) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top ?? MIST.top!); g.addColorStop(0.55, o.mid ?? MIST.mid!); g.addColorStop(1, o.low ?? MIST.low!);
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
const on = (x: number, z: number): V3 => [x, groundY(x, z), z];
const hash = (a: number, b: number, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number; helmet?: boolean; walk?: { dist: number; moving: number } };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.visible = true; w.props.helmet.visible = o.helmet ?? false;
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
const podAt = (w: World, f: number, at: V3, scale = 1) => { const p = w.props.pod; p.visible = true; p.scale.setScalar(scale); p.position.set(at[0], at[1] + Math.sin(f / 19) * 0.045, at[2]); p.rotation.set(0, 0.3, Math.sin(f / 27) * 0.04); };
/** golden pulses running along curves: n per curve, from u0, at speed (u per frame) */
const pulsesOn = (w: World, curves: THREE.CatmullRomCurve3[], l: number, per: number, speed: number, k = 1, size = 1) => {
  const P = w.soil.pulses, H = P.userData.halo as THREE.InstancedMesh, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
  curves.forEach((c, ci) => { for (let j = 0; j < per && n < 40; j++) { const u = (((l * speed + j / per + hash(ci, j) * 0.3) % 1) + 1) % 1, p = c.getPointAt(u), s = size * k * Math.sin(Math.PI * u) ** 0.5;
    m4.compose(p, q, v3(s, s, s)); P.setMatrixAt(n, m4); H.setMatrixAt(n, m4); n++; } });
  P.count = n; H.count = n; P.instanceMatrix.needsUpdate = true; H.instanceMatrix.needsUpdate = true;
};
/** the network reveal: cords, threads and bridges show within r of the cluster, glowing */
const netAt = (w: World, f: number, r: number, glow: number, rootsGlow = 0) => {
  const S = w.soil.mats;
  for (const m of [S.cords, S.threads, S.bridge]) { m.uniforms.uR.value = r; m.uniforms.uGlow.value = glow; m.uniforms.uT.value = f; }
  S.roots.uniforms.uGlow.value = rootsGlow;
};

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; shake?: number; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const FOREST: Name[] = ["mike", "forest", "trees", "far"];
type Base = { fol: THREE.Color[]; sick: THREE.Color; ground: THREE.Color; moss: THREE.Color; fog: THREE.Color };
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "fungusWorld", (e) => buildWorld(e, st.renderer));
  const base = memo(env, "fungusBase", (): Base => ({ fol: w.mats.fol.map((m) => m.color.clone()), sick: w.mats.sick.color.clone(), ground: w.mats.ground.color.clone(), moss: w.mats.moss.color.clone(), fog: w.fog.color.clone() }));
  const cam = memo(env, "fungusCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 300));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, FOREST);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const P = w.props;
  for (const o of [P.magnifier, P.pod, w.glass.root, w.lab.root, w.fields.tower]) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.clip.constant = 1e4;
  w.fog.color.copy(base.fog); w.fog.near = 8; w.fog.far = 45;
  w.mats.fol.forEach((m, k) => m.color.copy(base.fol[k])); w.mats.sick.color.copy(base.sick); w.mats.ground.color.copy(base.ground); w.mats.moss.color.copy(base.moss);
  w.forest.clusters.forEach((c, k) => c.root.scale.setScalar([1, 0.8, 0.85][k]));
  netAt(w, f, 1000, 0); for (const m of Object.values(w.soil.mats)) m.uniforms.uC.value.set(CLUSTER.x, -0.08, CLUSTER.z);
  for (const b of w.soil.bridge) b.geometry.setDrawRange(0, Infinity);
  w.soil.pulses.count = 0; (w.soil.pulses.userData.halo as THREE.InstancedMesh).count = 0;
  w.aerial.footMat.uniforms.uK.value = 0; w.aerial.footMat.uniforms.uT.value = f;
  w.macro.mat.uniforms.uT.value = f;
  P.trail.count = 0; P.flakes.count = 0;
  w.glass.top.scale.setScalar(1); w.glass.bottom.scale.setScalar(1); w.glass.stream.visible = false;
  for (const m of P.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 300; cam.near = (out.far ?? 300) > 300 ? 0.2 : 0.05;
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

// 1 · ONE GIANT ORGANISM? Mike strolls through a misty conifer clearing and stops; on "feet" a golden pulse runs over
// the forest floor and right under him; he looks down, surprised; the camera sinks toward the soil.
const PATH1 = new THREE.CatmullRomCurve3([v3(-7, 0, -6), v3(-4, 0, -2.5), v3(-1.8, 0, -0.4), v3(0.05, 0, 1.45), v3(1.8, 0, 2.6), v3(4.5, 0, 3.6)]);
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...FOREST, "trail", "rings", "sparkles"]);
  const walkK = tween(l, 0, 58, E.outQuad), x = -1.25 + 1.3 * walkK, M1: V3 = [x, 0, 1.45];
  const tP = AT(86, 0), head = (l - tP) / 22;                                 // the pulse reaches his feet on "feet"
  const T1 = w.props.trail, m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  if (l > tP - 30) { T1.count = 70; for (let k = 0; k < 70; k++) { const u = k / 69, p = PATH1.getPointAt(u), d = head * 0.52 + 0.4 - u, b = d < 0 ? 0 : Math.exp(-d * 6), s = 0.2 + 2.2 * b;
    p.y = groundY(p.x, p.z) + 0.02; m4.compose(p, q, v3(s, 1, s)); T1.setMatrixAt(k, m4); } T1.instanceMatrix.needsUpdate = true; }
  ringsAt(w, l, { at: v3(M1[0], 0.02, M1[2]), starts: [AT(93, 0), AT(93, 0) + 7], speed: 0.06, life: 18, color: "#ffc24a", opacity: 0.6 });
  const surprise = seg(l, AT(93, 0), AT(93, 0) + 5), feet = v3(M1[0] + 0.1, 0, M1[2] + 0.3), camP = v3(0.3, 1.2, 5);
  poseMike(w, f, { at: M1, yaw: 0.55 * (1 - walkK) + 0.15, walk: { dist: 1.3 * walkK, moving: 1 - seg(l, 46, 60) }, look: l < 60 ? camP : l < AT(88, 0) ? v3(-3, 0.2, -1.5) : feet, surprise,
    lift: 0.04 * surprise * Math.abs(Math.sin(l / 2)) });
  if (l > AT(93, 0)) sparkle(w, f, feet.clone().add(v3(0, 0.1, 0)), 0.35, 6, 3, 0.35);
  lightAt(w, v3(0, 0.6, 0), { from: v3(5, 7, 4) });
  const dn = tween(l, 70, len, E.inOutSine), t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.45 - 0.25 * t, 1.3 - 0.85 * dn, 4.4 - 1.0 * t], [-0.3 + 0.3 * t, 0.8 - 0.65 * dn, 0.6], 46),
    pills: [TOP(l, "MISTY PINE FOREST", "#7fe7ff", 10, 70)] };
};

// 2 · HUMONGOUS FUNGUS. Mike kneels by the tuft of honey mushrooms at the foot of tree A and studies them through a
// magnifying glass; slow orbit. "Oregon" and "honey fungus" are pinned.
const M2: V3 = [0.5, 0, -0.02];
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...FOREST, "magnifier", "sparkles"]);
  const cl = w.forest.clusters[0], capW = cl.caps[2].getWorldPosition(v3(0, 0, 0));
  const ball = ballAt(f, M2, false, 0.72).add(v3(0, -0.1, 0)), lensK = tween(l, 6, 22, E.outBack);
  const lens = ball.clone().lerp(capW, 0.52).add(v3(0, 0.05, 0)), mg = w.props.magnifier, sc = 0.75;
  mg.position.copy(lens).add(v3(0, -0.42 * sc, 0)); mg.scale.setScalar(sc * Math.max(0.001, lensK)); mg.lookAt(mg.position.clone().add(capW.clone().sub(ball).setY(0)));
  const grip = mg.position.clone().add(v3(0, 0.08 * sc, 0));
  poseMike(w, f, { at: M2, scale: 0.72, yaw: -0.5, lift: -0.08, lean: 0.12, look: capW, joy: l > AT(200, 1), surprise: 0.3 * seg(l, AT(161, 1), AT(161, 1) + 6),
    arms: { right: { target: grip, weight: lensK }, left: { target: ball.clone().add(v3(-0.32, -0.1, 0.2)), weight: 0.6 } } });
  if (l > AT(200, 1)) sparkle(w, f, capW.clone().add(v3(-0.1, 0.1, 0)), 0.4, 8, 5, 0.35);
  lightAt(w, v3(-0.2, 0.4, -0.5), { from: v3(4, 6, 4) });
  const t = tween(l, 0, len, E.inOutSine), a = -0.02 - 0.4 * t, R = 2.4;
  return { cam: look([0.0 + Math.sin(a) * R, 0.9, -0.45 + Math.cos(a) * R], [0.08, 0.52, -0.4], 46), labels: [
    { at: capW, text: "HONEY MUSHROOMS", color: "#ffb347", k: seg(l, AT(161, 1), AT(161, 1) + 8), dx: 40, dy: -330 },
  ], pills: [TOP(l, "MALHEUR NATIONAL FOREST · OREGON", "#7fe7ff", AT(124, 1), AT(195, 1), 30), TOP(l, "ARMILLARIA OSTOYAE", "#ffb347", AT(200, 1), 9999, 32)] };
};

// 3 · THE HIDDEN NETWORK. The forest opens into a cutaway: under the tuft, roots, black cords and cream threads; on
// "much bigger" the network spreads from the mushrooms, glowing (illustration). The camera tilts down; Mike peers in.
const M3: V3 = [0.55, 0, 0.32];
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...FOREST, "soil", "sparkles"]);
  w.clip.constant = 0.6;
  const rv = tween(l, AT(330, 2), AT(362, 2) + 10, E.inOutSine);
  netAt(w, f, l < AT(330, 2) ? 0.35 : 0.35 + 7.5 * rv, 0.35 + 0.4 * seg(l, AT(330, 2), AT(347, 2)));
  const capW = w.forest.clusters[0].caps[2].getWorldPosition(v3(0, 0, 0)), soilP = v3(-1.4, -1.0, -0.2);
  poseMike(w, f, { at: M3, scale: 0.8, yaw: -0.25, lift: -0.06, lean: 0.25, look: l < AT(320, 2) ? capW : v3(-0.4, -0.8, 0.5), surprise: 0.4 * seg(l, AT(338, 2), AT(338, 2) + 6) });
  if (l > AT(338, 2)) sparkle(w, f, v3(CLUSTER.x, -0.4, CLUSTER.z + 0.6), 0.6, 8, 7, 0.35);
  lightAt(w, v3(0, -0.5, 0), { from: v3(4, 6, 6), fill: 1.2 });
  const t = tween(l, 18, len, E.inOutCubic);
  return { cam: look([0.25, 0.75 - 1.05 * t, 3.4 + 1.0 * t], [-0.25, 0.3 - 0.95 * t, -0.6], 46), labels: [
    { at: capW, text: "MUSHROOMS = FRUIT", color: "#ffb347", k: seg(l, AT(305, 2), AT(305, 2) + 8) * (1 - seg(l, AT(338, 2), AT(343, 2))), dx: 120, dy: -260 },
    { at: soilP, text: "HIDDEN MYCELIUM", color: "#ffd34a", k: seg(l, AT(347, 2), AT(347, 2) + 8), dx: 120, dy: -230 },
  ], bg: CUT, pills: [TOP(l, "CUTAWAY · ILLUSTRATION", "#ffd34a", 20)] };
};

// 4 · 9.65 SQUARE KILOMETRES. The camera cranes up from Mike, through the canopy, to a wide aerial view of the
// forest; on "covers" an irregular, patchy amber footprint spreads over the trees (an illustration, not a map).
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "aerial"]);
  w.fog.color.set("#b6cfd0"); w.fog.near = 90; w.fog.far = 430;
  const y0 = aerialY(0, 0), M4: V3 = [0, y0, 0];
  w.aerial.footMat.uniforms.uK.value = tween(l, AT(399, 3), AT(484, 3), E.inOutSine);
  poseMike(w, f, { at: M4, yaw: 0.1, look: l < 16 ? v3(0, y0 + 0.8, 4) : v3(0, y0 + 30, 6), joy: l > 20 && l < 70,
    arms: { right: { target: ballAt(f, M4).add(v3(0.3, 0.4, 0.1)), weight: tween(l, 14, 22, E.outBack) * (1 - tween(l, 46, 56, E.inOutSine)) } } });
  lightAt(w, v3(0, y0, 0), { from: v3(60, y0 + 80, 50), key: 1.1, fill: 1.1 });
  w.key.shadow.camera.updateProjectionMatrix();
  const c = tween(l, 8, 118, E.inOutCubic), p0 = v3(0.2, y0 + 1.0, 3.6), p1 = v3(0, y0 + 170, 165), t0 = v3(0, y0 + 0.7, 0), t1 = v3(0, y0 - 5, -18);
  const pos = p0.clone().lerp(p1, c * c * 0.35 + c * 0.65);
  return { cam: look(pos.toArray() as V3, t0.lerp(t1, Math.min(1, c * 1.3)).toArray() as V3, 46), far: 1500, bg: { top: "#7fb2c8", mid: "#a8cad0", low: "#b6cfd0" }, labels: [
    { at: v3(0, y0 + 0.6, 0), text: "MIKE", color: "#7fe7ff", k: seg(l, 96, 104) * (1 - seg(l, 150, 156)), dx: 150, dy: -140 },
  ], pills: [TOP(l, "FOOTPRINT · ILLUSTRATION", "#ffb347", AT(399, 3) + 2, AT(431, 3) - 4), { x: 0.5, y: 0.255, text: "≈ 9.65 KM² · 2,385 ACRES", color: "#ffd34a", k: seg(l, AT(431, 3), AT(431, 3) + 8), px: 34 }] };
};

// 5 · 1,350 FOOTBALL FIELDS. A miniature forest on a grid; from Mike's observation tower a wave turns it, plot by plot,
// into green football pitches while a counter runs to 1,350; the camera pulls far back over the whole mosaic.
const TOWER = v3(0, 0, (PITCH.rows / 2) * (PITCH.d + PITCH.gap) + 1.2);
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "fields", "sparkles"]);
  w.fog.color.set("#b9d4cf"); w.fog.near = 50; w.fog.far = 160;
  const F5 = w.fields; F5.tower.position.copy(TOWER); F5.tower.scale.setScalar(1);
  const t0 = AT(542, 4), speed = 50 / (AT(598, 4) - t0), front = (l - t0) * speed;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), jit = F5.minis.userData.jit as number[][]; let n = 0;
  for (let i = 0; i < PITCH.cols * PITCH.rows; i++) {
    const p = pitchAt(i), d = Math.hypot(p.x - TOWER.x, p.z - TOWER.z) - 1, k = E.outBack(Math.max(0, Math.min(1, (front - d) / 3)));
    if (front - d > 0) n++;
    m4.compose(v3(p.x, 0.002, p.z), q, v3(Math.max(0.001, k), 1, Math.max(0.001, k))); F5.pitches.setMatrixAt(i, m4);
    for (let j = 0; j < 3; j++) { const J = jit[i * 3 + j], s = Math.max(0.001, (1 - Math.min(1, Math.max(0, (front - d + 1.5) / 2))) * J[2]);
      m4.compose(v3(p.x + J[0] * PITCH.w * 0.8, 0, p.z + J[1] * PITCH.d * 0.8), q, v3(s, s, s)); F5.minis.setMatrixAt(i * 3 + j, m4); }
  }
  F5.pitches.instanceMatrix.needsUpdate = true; F5.minis.instanceMatrix.needsUpdate = true;
  const done = front > 60, count = done ? 1350 : n;
  const M5: V3 = [TOWER.x, TOWER.y + 1.48, TOWER.z];
  poseMike(w, f, { at: M5, scale: 0.42, yaw: 0, look: l < t0 ? v3(0, 2, TOWER.z + 4) : v3(0, 0, TOWER.z - 10), joy: done, surprise: 0.4 * seg(l, t0, t0 + 6) * (done ? 0 : 1),
    arms: { right: { target: ballAt(f, M5, false, 0.42).add(v3(0.16, 0.15, -0.12)), weight: tween(l, t0 - 6, t0 + 2, E.outBack) * (1 - tween(l, 80, 90, E.inOutSine)) } } });
  if (done) sparkle(w, f, v3(0, 1, 0), 9, 14, 9, 1.6);
  lightAt(w, v3(0, 0, 0), { from: v3(20, 40, 30), fill: 1.1 });
  const c = tween(l, 6, len, E.inOutCubic), p0 = v3(0.35, TOWER.y + 1.95, TOWER.z + 1.8), p1 = v3(0, 46, TOWER.z + 12), tg0 = v3(0, 1.7, TOWER.z), tg1 = v3(0, 0, -2);
  return { cam: look(p0.lerp(p1, c).toArray() as V3, tg0.lerp(tg1, Math.min(1, c * 1.15)).toArray() as V3, 46), far: 600, bg: { top: "#7fb2c8", mid: "#a8cad0", low: "#b9d4cf" },
    pills: [{ x: 0.5, y: 0.255, text: `${thousands(count)} FIELDS`, color: "#5fe39a", k: seg(l, t0 - 4, t0 + 4), px: 40 }, { x: 0.5, y: 0.31, text: "APPROX. · SOCCER PITCHES", color: "#ffffff", k: seg(l, AT(601, 4), AT(601, 4) + 8), px: 28 }] };
};

// 6 · MYCELIUM. A magnified journey: Mike rides his pod between giant soil grains along branching, segmented threads
// whose tips glow; "mycelium", "tiny threads" and "hyphae" are pinned as he passes. Tracking camera.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "pod", "macro", "sparkles"]);
  w.fog.color.set("#2a1d14"); w.fog.near = 3; w.fog.far = 13;
  const x = -6.2 + 8.4 * tween(l, 0, len, (u) => u), M6: V3 = [x, 0.55, 1.25];
  podAt(w, f, M6, 0.62);
  const tip = (at: number) => { const target = v3(-6.2 + 8.4 * (at / len) + 0.9, 0.4, -0.6); let best = w.macro.tips[0]; for (const t of w.macro.tips) if (t.position.distanceTo(target) < best.position.distanceTo(target)) best = t; return best.position.clone(); };
  const tipA = tip(AT(667, 5)), tipB = tip(AT(743, 5));
  w.macro.tips.forEach((t, k) => t.scale.setScalar(1 + 0.35 * Math.sin(f / 6 + k)));
  const lookP = l < AT(720, 5) ? tipA : tipB;
  poseMike(w, f, { at: [M6[0], M6[1] + 0.04, M6[2]], scale: 0.55, float: true, yaw: 0.35, helmet: true, look: lookP, joy: l > AT(700, 5) && l < AT(735, 5),
    arms: { left: { target: reach(ballAt(f, [M6[0], M6[1] + 0.04, M6[2]], true, 0.55), lookP, 0.3), weight: tween(l, AT(667, 5), AT(667, 5) + 8, E.outBack) * (1 - tween(l, AT(700, 5), AT(708, 5), E.inOutSine)) + tween(l, AT(743, 5), AT(743, 5) + 8, E.outBack) } } });
  sparkle(w, f, v3(x + 0.8, 0.6, 0.2), 1.0, 8, 11, 0.25);
  lightAt(w, v3(x, 0.5, 0), { from: v3(x + 3, 4, 4), fill: 0.9, rimA: 1.3 });
  return { cam: look([x + 0.55, 0.95, 3.7], [x + 0.25, 0.45, 0], 46), bg: SOIL, vig: 0.38, labels: [
    { at: tipA, text: "MYCELIUM", color: "#ffe08a", k: seg(l, AT(667, 5), AT(667, 5) + 8) * (1 - seg(l, AT(711, 5) - 6, AT(711, 5))), dx: 40, dy: -300 },
    { at: tipB, text: "HYPHAE", color: "#ffe08a", k: seg(l, AT(743, 5), AT(743, 5) + 8), dx: -30, dy: -300 },
  ], pills: [TOP(l, "MAGNIFIED · ILLUSTRATION", "#ffe08a", 8)] };
};

// 7 · ROOT TO ROOT. The cutaway again, wider: on "spreads" dark cords grow root to root from tree A toward its
// neighbours, golden pulses running along them; on "damage the trees" the thin, pale tree B is pinned. Slow pan.
const M7: V3 = [1.55, 0, 0.3];
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...FOREST, "soil", "sparkles"]);
  w.clip.constant = 0.6;
  netAt(w, f, 1000, 0.12);
  const g0 = AT(775, 6);
  w.soil.bridge.forEach((b, k) => { const u = tween(l, g0 + k * 8, g0 + 34 + k * 8, E.inOutSine), total = (b.geometry.index?.count ?? 0); b.geometry.setDrawRange(0, Math.floor((u * total) / 36) * 36); });
  const S = w.soil.mats.bridge; S.uniforms.uGlow.value = 0.9;
  if (l > g0 + 40) pulsesOn(w, w.soil.bridgeCurves, l, 3, 0.012, seg(l, g0 + 40, g0 + 48), 1);
  const mid = w.soil.bridgeCurves[0].getPointAt(0.55), sick = w.forest.tB.localToWorld(v3(0, 1.1, 0));
  poseMike(w, f, { at: M7, scale: 0.7, yaw: -0.2, lift: -0.04, lean: 0.2, look: l < AT(840, 6) ? mid : sick, surprise: 0.35 * seg(l, AT(840, 6), AT(840, 6) + 6) });
  lightAt(w, v3(1, -0.5, 0), { from: v3(5, 6, 6), fill: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { bg: CUT, cam: look([-0.3 + 2.6 * t, 0.15, 5.4], [-0.2 + 2.5 * t, -0.45, -0.8], 46), labels: [
    { at: mid, text: "FUNGAL CORDS", color: "#ffb347", k: seg(l, AT(810, 6), AT(810, 6) + 8) * (1 - seg(l, AT(849, 6), AT(853, 6))), dx: -60, dy: 330 },
    { at: sick, text: "INFECTED TREE", color: "#ff9a6a", k: seg(l, AT(857, 6), AT(857, 6) + 8), dx: -170, dy: 110 },
  ], pills: [TOP(l, "CUTAWAY · ILLUSTRATION", "#ffb347", 8, AT(836, 6)), TOP(l, "CAN CAUSE ROOT DISEASE", "#ff9a6a", AT(840, 6))] };
};

// 8 · ONE GENETIC INDIVIDUAL. A woodland field table: three sample dishes flagged to three pins on a map; three
// stylised DNA ladders flicker, each different, then on "same" lock to one identical pattern. Push in.
const LAB = v3(0, 0, 1.3), M8: V3 = [-1.02, 0.55, 0.95];
const PATTERN = Array.from({ length: 12 }, (_, j) => DNA_COL[Math.floor(hash(j, 5) * 4)]);
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...FOREST, "lab", "rings", "sparkles"]);
  const L = w.lab; L.root.position.copy(LAB); L.root.rotation.y = 0; L.root.updateMatrixWorld(true);
  const tLock = AT(981, 7), tOn = AT(898, 7);
  L.helices.forEach((h, k) => {
    h.root.rotation.y = f * 0.035 + k * 1.3; h.root.scale.setScalar(E.outBack(seg(l, tOn + k * 4, tOn + 10 + k * 4)) || 0.001);
    h.rungs.forEach((rg, j) => { const locked = l >= tLock + j, c = locked ? PATTERN[j] : DNA_COL[Math.floor(hash(k, j, Math.floor(l / 5)) * 4)];
      (rg.material as THREE.MeshBasicMaterial).color.set(c).multiplyScalar(locked ? 1.25 : 0.75); });
  });
  L.pins.forEach((p, k) => p.scale.setScalar(1 + 0.6 * Math.exp(-Math.max(0, l - AT(917, 7) - k * 5) / 6) * (l >= AT(917, 7) + k * 5 ? 1 : 0)));
  const mid = L.helices[1].root.localToWorld(v3(0, 0.95, 0));
  ringsAt(w, l, { at: L.helices[1].root.getWorldPosition(v3(0, 0, 0)).add(v3(0, 0.45, 0)), q: new THREE.Quaternion(), starts: l >= tLock ? [tLock + 10, tLock + 16] : [], speed: 0.06, life: 20, color: "#7fe7ff", opacity: 0.6 });
  if (l > tLock + 10) sparkle(w, f, mid.clone().add(v3(0, -0.4, 0)), 0.9, 12, 13, 0.4);
  poseMike(w, f, { at: M8, scale: 0.7, yaw: 0.45, float: true, look: l < AT(911, 7) ? L.dishes[2].getWorldPosition(v3(0, 0, 0)) : l < tLock ? L.board.localToWorld(v3(0, 1.6, 0)) : mid, joy: l > tLock + 12, surprise: 0.4 * seg(l, tLock + 8, tLock + 14),
    arms: { left: { target: reach(ballAt(f, M8, true, 0.7), L.board.localToWorld(v3(0, 1.6, 0)), 0.38), weight: tween(l, AT(917, 7), AT(917, 7) + 8, E.outBack) * (1 - tween(l, tLock - 10, tLock, E.inOutSine)) } } });
  lightAt(w, LAB.clone().add(v3(0, 1, 0)), { from: v3(4, 6, 6), fill: 1.1 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.25 - 0.1 * t, 1.55 - 0.1 * t, 5.0 - 1.1 * t], [-0.12, 1.12, LAB.z - 0.2], 46), labels: [
  ], pills: [TOP(l, "SAMPLES FROM DIFFERENT SITES", "#ff9a6a", tOn, tLock - 4, 30), TOP(l, "SAME GENETIC INDIVIDUAL", "#7fe7ff", tLock + 4, 9999, 32)] };
};

// 9 · THOUSANDS OF YEARS. A time-lapse over the cutaway: summer, autumn (the honey mushrooms fruit), winter snow,
// spring; below, the network keeps spreading. Mike watches a little hourglass drain; a counter runs past 2,000 years.
const M9: V3 = [0.85, 0, 0.28], G9 = v3(1.45, 0, 0.32);
const season = (l: number) => Math.min(3.999, Math.max(0, (l - 4) / 21));
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...FOREST, "soil", "glass", "flakes", "sparkles"]);
  w.clip.constant = 0.6;
  const s = season(l), si = Math.floor(s), autumn = Math.max(0, 1 - Math.abs(s - 1.5) * 1.5), winter = Math.max(0, Math.min(1, 1.6 - Math.abs(s - 2.5) * 1.6)), spring = Math.max(0, Math.min(1, (s - 3.1) * 2));
  const snow = new THREE.Color("#f2f6ff"), amber = new THREE.Color("#c98a3a");
  w.mats.fol.forEach((m, k) => m.color.lerp(snow, 0.55 * winter).lerp(new THREE.Color("#4fae5a"), 0.35 * spring).multiplyScalar(1 + 0.0 * k));
  w.mats.ground.color.lerp(amber, 0.4 * autumn).lerp(snow, 0.85 * winter); w.mats.moss.color.lerp(snow, 0.8 * winter);
  w.forest.clusters.forEach((c, k) => c.root.scale.setScalar(Math.max(0.001, [1, 0.8, 0.85][k] * (si === 1 ? E.outBack(seg(s, 1, 1.25)) * (1 - seg(s, 1.85, 2)) : 0.001))));
  netAt(w, f, 1.2 + 7.5 * tween(l, 0, len, E.inOutSine), 0.55);
  // falling leaves in autumn, snow in winter
  const FL = w.props.flakes, seeds = FL.userData.seeds as number[][], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const fall = Math.max(autumn, winter); FL.count = fall > 0.02 ? 220 : 0;
  (FL.material as THREE.MeshBasicMaterial).color.set(winter > autumn ? "#ffffff" : "#e0903a");
  for (let k = 0; k < FL.count; k++) { const [a, b, c, d] = seeds[k], y = 3.6 - (((l * (0.04 + 0.03 * d) + a * 3.6) % 3.6)), x = -3.2 + 6.4 * b + 0.15 * Math.sin(l / 7 + d * 9);
    m4.compose(v3(x, y, -2.2 + 2.7 * c), q.setFromEuler(e.set(l * 0.1 + a * 6, l * 0.07 + b * 6, 0)), v3(fall, fall, fall)); FL.setMatrixAt(k, m4); }
  FL.instanceMatrix.needsUpdate = true;
  const G = w.glass; G.root.position.copy(G9); G.root.scale.setScalar(0.5);
  const u = tween(l, 4, len - 6, (x) => x); G.top.scale.set(1 - 0.9 * u, Math.max(0.05, 1 - 0.9 * u), 1 - 0.9 * u); G.bottom.scale.set(0.3 + 0.7 * u, 0.15 + 0.85 * u, 0.3 + 0.7 * u);
  G.stream.visible = u < 0.98; G.stream.position.set(0, 0.42, 0); G.stream.scale.set(1, 0.38, 1);
  poseMike(w, f, { at: M9, scale: 0.72, yaw: -0.15, look: l < 30 ? G9.clone().add(v3(0, 0.3, 0)) : v3(0.2, -0.8, 0.6), joy: l > AT(1066, 8), surprise: 0.25 * seg(l, AT(1044, 8), AT(1044, 8) + 6) });
  lightAt(w, v3(0, -0.2, 0), { from: v3(5, 6, 6), fill: 1.15 + 0.2 * winter });
  const years = 2000 * E.outCubic(seg(l, 6, AT(1066, 8))), t = tween(l, 0, len, E.inOutSine);
  const bg: Sky = winter > 0.3 ? { top: "#8aa4b8", mid: "#c4d4dc", low: "#24180f" } : autumn > 0.3 ? { top: "#8a8f78", mid: "#c4b79a", low: "#24180f" } : CUT;
  return { cam: look([0.3, 0.5 - 0.15 * t, 6.4 - 0.5 * t], [0.05, -0.35, -0.6], 46), bg, labels: [
    { at: G9.clone().add(v3(0, 0.55, 0)), text: ["SUMMER", "AUTUMN", "WINTER", "SPRING"][si], color: ["#5fe39a", "#ffb347", "#bfe8ff", "#ff9ad6"][si], k: 1, dx: -170, dy: -230 },
  ], pills: [{ x: 0.5, y: 0.255, text: l < AT(1066, 8) ? `${thousands(years)} YEARS` : "2,000+ YEARS (ESTIMATE)", color: "#ffd34a", k: seg(l, 2, 8), px: 36 }] };
};

// 10 · NATURE IS AMAZING. Back at the honey-mushroom tuft; the camera pulls back and the forest opens to the glowing
// network beneath it (illustration). Mike waves to us on "Follow".
const M10: V3 = [0.5, 0, 0.22];
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...FOREST, "soil", "sparkles"]);
  const open = tween(l, 40, 80, E.inOutSine);
  w.clip.constant = open > 0 ? 0.6 : 1e4;
  netAt(w, f, 1000, 0.25 + 0.55 * open, 0.05);
  if (open > 0) pulsesOn(w, w.soil.curves.slice(0, 13), l, 3, 0.008, open, 1.1);
  const capW = w.forest.clusters[0].caps[2].getWorldPosition(v3(0, 0, 0)), camP = v3(0.3, 0.8, 6);
  const ball = ballAt(f, M10, false, 0.8);
  const wv = tween(l, AT(1204, 9) - 4, AT(1204, 9) + 6, E.outBack) * (1 - tween(l, 180, 195, E.inOutSine));
  poseMike(w, f, { at: M10, scale: 0.8, yaw: -0.1, look: l < 40 ? capW : camP, joy: l > 60,
    lift: 0.05 * Math.max(0, Math.sin((l - 120) / 4)) * seg(l, 120, 124) * (1 - seg(l, 136, 142)),
    arms: { right: { target: wave(ball, l, 0.8), weight: wv }, left: { offset: [-0.05, 0.06, 0.12] } } });
  if (l < 40) sparkle(w, f, capW, 0.35, 8, 17, 0.3);
  sparkle(w, f, v3(0, -1.2, 0), 2.5, 14, 19, 0.6 * open);
  lightAt(w, v3(0, 0, 0), { from: v3(5, 6, 6), fill: 1.1 });
  const z = tween(l, 18, len - 10, E.inOutCubic), p0 = v3(0.4, 0.62, 2.0), p1 = v3(0.25, 0.55, 7.0), t0 = v3(-0.02, 0.32, -0.5), t1 = v3(0, -0.62, -1.0);
  return { bg: CUT, cam: look(p0.lerp(p1, z).toArray() as V3, t0.lerp(t1, z).toArray() as V3, 46), exposure: 1.05,
    pills: [TOP(l, "NETWORK · ILLUSTRATION", "#ffd34a", 50, AT(1204, 9) - 6)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = fungusScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 93, kind: "chime", variant: "glint", label: "the pulse under his feet" },
  { frame: 338, kind: "chime", variant: "sparkle", label: "the network spreads" },
  { frame: 601, kind: "chime", variant: "sparkle", label: "1,350 fields" },
  { frame: 640, kind: "whoosh", variant: "soft", label: "into the soil" },
  { frame: 991, kind: "chime", variant: "glint", label: "the DNA matches" },
  { frame: 1204, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const fungus: Film = {
  meta: { title: "The Humongous Fungus", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 300,
    score: { tempo: BPM, form: "mystery honey hidden reveal fields mycelium roots discovery finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
