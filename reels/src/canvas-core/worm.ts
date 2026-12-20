// THE WORM THAT DELETES 61% OF ITS OWN DNA! A ~44 s vertical (9:16) 3D cartoon explainer about programmed DNA
// elimination in the nematode Auanema rhodense (PNAS, December 2026), narrated.
//
// Story in three sentences:
//   Setup:          in a microscopy lab a conceptual DNA hologram loses pieces: could an animal really delete over half
//                   its DNA before it is born? Mike meets the culprit under his microscope: a tiny, smooth roundworm.
//   Transformation: DNA is the cell's instruction book; inside the egg, as the embryo's cells divide, the future body
//                   cells discard about 61% of the DNA sequence, while two cells (thought to lead to eggs and sperm)
//                   keep it all; what goes is mostly repeated DNA with very few genes, and seven chromosomes become
//                   fourteen smaller ones.
//   Payoff:         sequencing revealed it, but why it happens is still a mystery; the worm crawls on as Mike waves.
// The token: the same translucent roundworm (2, 10) and the DNA ribbon (1 helix, 5, 6, 7).
//
// Honesty: every scientific visual is an ILLUSTRATION; the 61/39 split is a share of DNA sequence, not of genes (a pill
// says so); the two cells are "thought to" lead to eggs and sperm; cell positions are not reconstructed; some repeats
// stay (not all repeats are useless); the "why" is open.
//
// Clock: the narration (Kokoro, voice af_heart; films/worm/narration.json, baked in wormVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./wormVoice";
import { wormScore } from "./wormScore";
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
import { buildWorld, eggRadius, showOnly, type World } from "./wormWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 106)
const T = VOICE.timing;
const N = 78 * BEAT;                                                             // 19.5 bars (1326): the voice (1283) up to the beat
const CUTS = [0, 9, 17, 24, 30, 38, 46, 53, 60, 68].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["IT DELETES ITS OWN DNA?!", "MEET THE TINY WORM", "DNA: LIFE'S INSTRUCTIONS", "BEFORE IT HATCHES", "61% REMOVED", "TWO CELLS KEEP IT", "MOSTLY REPEATED DNA", "7 BECOMES 14", "WHY? STILL A MYSTERY", "NATURE STILL SURPRISES US"];
const TITLE_ACCENT = ["#ff8fb0", "#5fe39a", "#ffd34a", "#7fe7ff", "#ff8fb0", "#ffd34a", "#c9a0ff", "#5fe39a", "#ffb347", "#5fe39a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const SPACE: Sky = { top: "#13284a", mid: "#1b3a5e", low: "#0f2238" };
const LABSKY: Sky = SPACE;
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
const ILLUS = (l: number): Pill => ({ x: 0.5, y: 0.805, text: "ILLUSTRATION · NOT TO SCALE", color: "#7fe7ff", k: seg(l, 4, 10), px: 24 });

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
const mote = (w: World, i: number, p: THREE.Vector3, s: number, col: THREE.ColorRepresentation) => {
  const m4 = new THREE.Matrix4().compose(p, new THREE.Quaternion(), v3(s, s, 1)); w.props.motes.setMatrixAt(i, m4); w.props.motes.setColorAt(i, new THREE.Color(col));
};

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; shake?: number; far?: number; iris?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "wormWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "wormCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const P = w.props;
  for (const o of [w.worm.root, w.lawn, w.helix.root, w.book.root, w.egg.root, w.ribbon.root, w.embryo.root, w.strand.root, w.chromo.root, w.diagram, w.wormProj, w.lab.question, w.lab.scope]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.lawn.rotation.x = 0; w.key.color.set("#ffe6c0");
  for (let k = 0; k < 160; k++) P.motes.setMatrixAt(k, new THREE.Matrix4().makeScale(0, 0, 0));
  P.motes.instanceMatrix.needsUpdate = true; if (P.motes.instanceColor) P.motes.instanceColor.needsUpdate = true;
  w.fog.near = 200; w.fog.far = 400; w.fog.color.set("#0b1d30");
  for (const m of P.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  const out = fn(w, f, local, cam, len);
  P.motes.instanceMatrix.needsUpdate = true; if (P.motes.instanceColor) P.motes.instanceColor.needsUpdate = true;
  cam.far = out.far ?? 400; cam.near = 0.02;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  sky(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.3, "#000006");
  if (out.iris !== undefined) iris(ctx, env, out.iris);
  if (out.labels) labels(ctx, env, cam, out.labels);
  pills(ctx, env, [...(out.pills ?? []), ILLUS(local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};
/** the microscope's round field of view: dark outside a circle of radius k x half the width */
const iris = (ctx: Ctx, env: Env, k: number) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const cx = env.W / 2, cy = env.H * 0.44, R = Math.max(1, (env.W / 2) * 0.98 * k);
  ctx.fillStyle = "#04080f"; ctx.beginPath(); ctx.rect(0, 0, env.W, env.H); ctx.arc(cx, cy, R, 0, TAU, true); ctx.fill("evenodd");
  const g = ctx.createRadialGradient(cx, cy, R * 0.82, cx, cy, R); g.addColorStop(0, "rgba(4,8,15,0)"); g.addColorStop(1, "rgba(4,8,15,0.85)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(127,231,255,0.5)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.restore();
};

// 1 · IT DELETES ITS OWN DNA?! A microscopy lab: a large conceptual DNA hologram glows above a projector; on "deleting"
// glowing segments float out and dissolve, and Mike is astonished. Fast push in.
const M1: V3 = [-0.5, 0, 0.35], HX1 = v3(0.5, 0, -0.5);
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "helix", "motes", "sparkles"]);
  const H = w.helix; H.root.position.copy(HX1); H.root.scale.setScalar(0.72); H.root.rotation.y = l * 0.012;
  H.rungs.forEach((g) => { g.position.set(0, 0, 0); g.scale.setScalar(1); g.rotation.set(0, 0, 0); g.visible = true; });
  H.root.updateMatrixWorld(true);
  let mi = 0;
  H.lost.forEach((ri, j) => {
    const t0 = AT(39, 0) + j * 6, k = seg(l, t0, t0 + 34), g = H.rungs[ri];
    if (k <= 0) return;
    const c = new THREE.Box3().setFromObject(g).getCenter(v3(0, 0, 0)), out = c.clone().sub(H.root.localToWorld(v3(0, c.y, 0))).setY(0).normalize();
    const loc = H.root.worldToLocal(c.clone().add(out.clone().multiplyScalar(0.9 * E.outCubic(k))).add(v3(0, 0.3 * k, 0)));
    const base = H.root.worldToLocal(c.clone());
    g.position.copy(loc.sub(base)); g.rotation.z = 0.6 * k; g.scale.setScalar(Math.max(0.001, 1 - E.inCubic(k)));
    for (let q = 0; q < 6 && mi < 160; q++, mi++) { const a = q * 1.05 + j, rr = 0.15 + 0.5 * k; mote(w, mi, c.clone().add(out.clone().multiplyScalar(0.9 * k)).add(v3(Math.cos(a) * rr, 0.25 * k + Math.sin(a * 1.7) * rr * 0.6, Math.sin(a) * rr)), 0.12 * (1 - k) + 0.02, ["#ff8fb0", "#5fe39a", "#ffd34a", "#5ab4ff"][q % 4]); }
  });
  const wow = seg(l, AT(39, 0), AT(45, 0)), mid = H.root.localToWorld(v3(0, 1.7, 0));
  poseMike(w, f, { at: M1, yaw: 0.65, look: l < AT(116, 0) ? mid : v3(0, 1.1, 5), surprise: 0.6 * wow, lift: 0.05 * wow * (1 - seg(l, AT(59, 0), AT(65, 0))),
    arms: wow > 0 ? { left: { target: ballAt(f, M1).add(v3(-0.3, 0.25, 0.25)), weight: wow * (1 - seg(l, AT(96, 0), AT(104, 0))) }, right: { target: ballAt(f, M1).add(v3(0.3, 0.25, 0.25)), weight: wow * (1 - seg(l, AT(96, 0), AT(104, 0))) } } : {} });
  if (l > AT(68, 0)) sparkle(w, f, mid, 0.9, 10, 3, 0.3);
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 6), fill: 0.8, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutCubic);
  return { cam: look([0.15 - 0.1 * t, 1.25, 6.0 - 1.6 * t], [0.05, 0.8, 0], 46), bg: LABSKY, vig: 0.33,
    pills: [TOP(l, "CONCEPTUAL HOLOGRAM", "#7fe7ff", 8, AT(59, 0) - 4), TOP(l, "MORE THAN HALF?!", "#ff8fb0", AT(59, 0), 9999, 34)] };
};

// 2 · MEET THE TINY WORM. Mike peers into the microscope; we push through the eyepiece into the magnified view: a
// slender, translucent, unsegmented roundworm curving across a moist bacterial lawn. Macro push-through.
const M2: V3 = [-0.55, 0, 0.12], SWITCH2 = AT(180, 1);
const s2: ShotFn = (w, f, l, cam, len) => {
  if (l < SWITCH2) {
    showOnly(w, ["mike", "lab", "scope", "sparkles"]);
    const eye = w.lab.eyepiece;
    poseMike(w, f, { at: M2, yaw: Math.PI / 2, look: eye, lean: 0.12 * seg(l, 4, 14),
      arms: { left: { target: eye.clone().add(v3(-0.12, -0.08, 0.1)), weight: tween(l, 4, 12, E.outBack) }, right: { target: eye.clone().add(v3(0.12, -0.08, 0.1)), weight: tween(l, 4, 12, E.outBack) } } });
    lightAt(w, v3(0, 0.8, 0.3), { from: v3(3, 6, 5), fill: 0.85, rimA: 1.5 });
    const z = E.inCubic(seg(l, 0, SWITCH2)), p0 = v3(0.7, 1.15, 2.3), p1 = v3(0.1, 0.63, 0.32), t0 = v3(-0.25, 0.55, 0.05), t1 = v3(0, 0.565, 0.03);
    return { cam: look(p0.lerp(p1, z).toArray() as V3, t0.lerp(t1, z).toArray() as V3, 46), bg: LABSKY, vig: 0.3 + 0.5 * z, pills: [TOP(l, "UNDER THE MICROSCOPE", "#5fe39a", 6)] };
  }
  showOnly(w, ["worm", "lawn"]);
  const u = l - SWITCH2, W = w.worm; W.root.position.set(-0.55 + 0.004 * u, 0.075, 0.1); W.root.rotation.y = 0.25; W.set(f, { rate: 0.9, amp: 1 });
  const head = W.root.localToWorld(v3(W.L * 0.45, 0, 0));
  lightAt(w, v3(0, 0, 0), { from: v3(1.5, 6, 3), fill: 1.0, rimA: 1.3, key: 1.1 });
  const z = tween(u, 0, len - SWITCH2, E.outCubic);
  return { cam: look([0.1, 2.5 - 0.5 * z, 1.9 - 0.35 * z], [0.0, 0, 0.05], 46), bg: LABSKY, vig: 0.2, iris: E.outCubic(seg(u, 0, 10)), labels: [
    { at: W.root.localToWorld(v3(-W.L * 0.15, 0, 0)), text: "SMOOTH, NO SEGMENTS", color: "#7fe7ff", k: seg(l, AT(233, 1), AT(233, 1) + 8), dx: 250, dy: -200 },
  ], pills: [TOP(l, "MAGNIFIED VIEW", "#5fe39a", SWITCH2 + 4, AT(185, 1) - 4), TOP(l, "AUANEMA RHODENSE", "#5fe39a", AT(185, 1), 9999, 34)] };
};

// 3 · DNA: LIFE'S INSTRUCTIONS. Mike opens a luminous instruction book; it dissolves into a coiled DNA model inside a
// clean stylised nucleus. Gentle orbit.
const M3: V3 = [-0.5, 0, 0.4], BK3 = v3(0.45, 0, -0.4);
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "book", "sparkles"]);
  const B = w.book; B.root.position.copy(BK3);
  const open = tween(l, AT(321, 2), AT(346, 2), E.inOutCubic), dis = seg(l, AT(372, 2), AT(390, 2)), nuc = tween(l, AT(378, 2), AT(396, 2), E.outBack);
  B.cover.rotation.z = 2.9 * open;
  const bookG = B.cover.parent!; bookG.scale.setScalar(Math.max(0.001, 1 - E.inCubic(dis))); bookG.visible = dis < 1;
  (B.glow.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.35 * open * (1 - dis) + 0.3 * Math.sin(Math.PI * dis);
  B.nucleus.scale.setScalar(Math.max(0.001, nuc)); B.nucleus.visible = nuc > 0.001; B.nucleus.rotation.y = l * 0.01;
  B.coil.geometry.setDrawRange(0, Math.floor((B.coilCount * seg(l, AT(380, 2), AT(400, 2) + 6)) / 3) * 3);
  B.root.updateMatrixWorld(true);
  const bookW = bookG.getWorldPosition(v3(0, 0, 0)), nucW = B.nucleus.getWorldPosition(v3(0, 0, 0));
  let mi = 0; if (dis > 0 && dis < 1) for (let q = 0; q < 40; q++, mi++) { const a = q * 2.4, rr = 0.5 * (1 - dis) + 0.1; mote(w, mi, bookW.clone().lerp(nucW, dis).add(v3(Math.cos(a + dis * 4) * rr, Math.sin(q * 1.3) * rr * 0.6, Math.sin(a + dis * 4) * rr)), 0.07, q % 2 ? "#ffd36a" : "#ff8fb0"); }
  if (nuc > 0.5) sparkle(w, f, nucW, 0.8, 8, 5, 0.3);
  poseMike(w, f, { at: M3, yaw: 0.75, look: l < AT(372, 2) ? bookW : nucW, surprise: 0.35 * seg(l, AT(380, 2), AT(386, 2)), joy: l > AT(396, 2),
    arms: { right: { target: reach(ballAt(f, M3), bookW, 0.6), weight: tween(l, AT(315, 2), AT(323, 2), E.outBack) * (1 - seg(l, AT(346, 2), AT(354, 2))) } } });
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 5), fill: 0.8, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.2 + 0.35 * t, R = 4.5;
  return { cam: look([Math.sin(a) * R, 1.35, Math.cos(a) * R], [0.0, 0.85, 0], 46), bg: LABSKY, vig: 0.3, labels: [
    { at: bookW, text: "INSTRUCTIONS", color: "#ffd34a", k: seg(l, AT(346, 2), AT(346, 2) + 8) * (1 - seg(l, AT(372, 2), AT(376, 2))), dx: 40, dy: -230 },
    { at: nucW.clone().add(v3(0.3, 0.4, 0)), text: "DNA IN THE NUCLEUS", color: "#ff8fb0", k: seg(l, AT(396, 2), AT(396, 2) + 8), dx: 0, dy: -200 },
  ], pills: [TOP(l, "A SYMBOL FOR DNA", "#ffd34a", 8)] };
};

// 4 · BEFORE IT HATCHES. In a round microscope display, a clear ellipsoidal egg: its cells divide 1, 2, 4, 8, 16 in a
// time-lapse. Mike watches beside the display. Locked macro.
const M4: V3 = [-0.7, 0, 0.35], EG4 = v3(0.35, 1.35, -0.4);
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "egg", "sparkles"]);
  const G = w.egg; G.root.position.copy(EG4); G.root.scale.setScalar(0.9);
  const s = 4 * seg(l, 8, len - 16), K = Math.min(3, Math.floor(s)), fr = s >= 4 ? 1 : E.inOutSine(s - K);
  const n = 2 ** (K + 1);
  G.cells.forEach((c, j) => { if (j >= n) { c.visible = false; return; } c.visible = true;
    const p = G.levels[K][j >> 1].clone().lerp(G.levels[K + 1][j], fr), rad = eggRadius(K) + (eggRadius(K + 1) - eggRadius(K)) * fr;
    c.position.copy(p); c.scale.setScalar(rad * (1 + 0.03 * Math.sin(l / 5 + j))); });
  G.shell.rotation.set(0, 0, 0);
  const tick = Math.floor(s) !== Math.floor(4 * seg(l - 1, 8, len - 16));
  if (tick || (s > 0 && s - K < 0.15)) sparkle(w, f, EG4, 0.7, 6, 7 + K, 0.22);
  poseMike(w, f, { at: M4, yaw: 0.7, look: EG4, surprise: 0.3 * seg(l, AT(443, 3), AT(450, 3)), joy: l > AT(487, 3) });
  lightAt(w, EG4, { from: v3(3, 6, 5), fill: 0.85, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.0 + 0.05 * t, 1.3, 4.9 - 0.2 * t], [-0.05, 0.85, 0], 46), bg: LABSKY, vig: 0.3, labels: [
    { at: EG4.clone().add(v3(0.95, 0.2, 0)), text: "EGG", color: "#7fe7ff", k: seg(l, AT(500, 3), AT(500, 3) + 6), dx: 10, dy: -260 },
  ], pills: [TOP(l, "EARLY EMBRYO · TIME-LAPSE", "#7fe7ff", 8)] };
};

// 5 · 61% REMOVED. A teaching diagram of one nucleus: a ribbon of 100 units; 61 dim and float into small packages, 39
// remain. A share of DNA sequence, not of genes. Mike gestures in surprise. Slow lateral tracking.
const M5: V3 = [-0.8, 0, 0.4], RB5 = v3(0.3, 1.45, -0.4);
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "ribbon", "sparkles", "rings"]);
  const Rb = w.ribbon; Rb.root.position.copy(RB5);
  const dim = seg(l, AT(559, 4), AT(570, 4)), pk = tween(l, AT(559, 4) - 6, AT(559, 4) + 6, E.outBack);
  Rb.pkgs.forEach((g, k) => { g.scale.setScalar(Math.max(0.001, pk * (1 + 0.04 * Math.sin(l / 4 + k)))); g.visible = pk > 0.001; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(); let lostN = 0;
  Rb.home.forEach((h, i) => {
    let p = h.clone(), s = 1;
    if (Rb.lost[i]) { const order = lostN++, t0 = AT(574, 4) + order * 0.55, mv = E.inOutCubic(seg(l, t0, t0 + 14)), k = Rb.pkgOf[i];
      const slot = v3(Math.cos(order * 2.4) * 0.07, Math.sin(order * 1.7) * 0.07, Math.sin(order * 3.1) * 0.05);
      p = h.clone().lerp(Rb.pkgs[k].position.clone().add(slot), mv).add(v3(0, 0.25 * Math.sin(Math.PI * mv), 0.1 * mv)); s = 1 - 0.55 * mv;
      col.set("#3ad0c0").lerp(new THREE.Color("#9a7ab8"), dim).multiplyScalar(1 - 0.35 * dim);
    } else col.set("#3ad0c0").lerp(new THREE.Color("#5fffe0"), seg(l, AT(618, 4), AT(624, 4)) * (0.6 + 0.4 * Math.sin(l / 3)));
    m4.compose(p, q, v3(s, s, s)); Rb.units.setMatrixAt(i, m4); Rb.units.setColorAt(i, col);
  });
  Rb.units.instanceMatrix.needsUpdate = true; if (Rb.units.instanceColor) Rb.units.instanceColor.needsUpdate = true;
  Rb.root.updateMatrixWorld(true);
  const pkW = Rb.root.localToWorld(v3(0.0, -0.72, 0.15)), ribW = Rb.root.localToWorld(v3(0.0, 0.34, 0.02)), big = seg(l, AT(586, 4), AT(586, 4) + 8);
  ringsAt(w, l, { at: Rb.root.localToWorld(v3(0, 0, 0.05)), q: new THREE.Quaternion(), starts: [AT(586, 4), AT(586, 4) + 6], speed: 0.06, life: 20, color: "#ff8fb0", opacity: 0.45, max: 1.6 });
  if (l > AT(586, 4)) sparkle(w, f, pkW, 0.8, 8, 9, 0.25);
  poseMike(w, f, { at: M5, yaw: 0.75, look: l < AT(586, 4) ? ribW : pkW, surprise: 0.6 * big, lift: 0.05 * big * (1 - seg(l, AT(603, 4), AT(609, 4))),
    arms: { right: { target: reach(ballAt(f, M5), l < AT(603, 4) ? ribW : pkW, 0.55), weight: tween(l, AT(586, 4) - 4, AT(586, 4) + 6, E.outBack) },
      left: { target: ballAt(f, M5).add(v3(-0.3, 0.3, 0.2)), weight: big * (1 - seg(l, AT(618, 4), AT(626, 4))) } } });
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 5), fill: 0.8, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), x = -0.3 + 0.4 * t;
  return { cam: look([x, 1.35, 5.4], [x * 0.5 + 0.0, 0.88, 0], 46), bg: LABSKY, vig: 0.3, labels: [
    { at: pkW, text: "61% REMOVED", color: "#ff8fb0", k: seg(l, AT(603, 4), AT(603, 4) + 8), dx: 120, dy: 150 },
    { at: ribW.clone().add(v3(0.6, 0.1, 0)), text: "39% KEPT", color: "#5fffe0", k: seg(l, AT(618, 4), AT(618, 4) + 8), dx: 150, dy: -110 },
  ], pills: [TOP(l, "ONE NUCLEUS · 100 UNITS", "#7fe7ff", 8, AT(586, 4) - 4), TOP(l, "SHARE OF DNA SEQUENCE, NOT GENES", "#ffd34a", AT(586, 4), 9999, 26)] };
};

// 6 · TWO CELLS KEEP IT. An illustrative cluster of early embryo cells: every cell's ribbon shortens except two, which
// glow gold with the full ribbon (thought to lead to eggs and sperm). Gentle overhead orbit.
const EM6 = v3(0.25, 1.2, -0.3), M6: V3 = [-0.75, 0, 0.45];
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "embryo", "sparkles"]);
  const Em = w.embryo; Em.root.position.copy(EM6); Em.root.rotation.y = l * 0.004;
  const cut = E.inOutCubic(seg(l, AT(669, 5), AT(688, 5))), gl = seg(l, AT(663, 5), AT(669, 5));
  Em.bars.forEach((b, i) => { const g = Em.gold.includes(i); b.scale.set(g ? 1 + 0.05 * Math.sin(l / 3) : 1 + 1.57 * (1 - cut), 1, 1); });
  Em.cells.forEach((c, i) => { const g = Em.gold.includes(i); const mt = c.material as THREE.MeshPhysicalMaterial; mt.emissiveIntensity = g ? 0.3 + 1.7 * gl * (0.85 + 0.15 * Math.sin(l / 4)) : 0.12; mt.opacity = g ? 0.75 : 0.38; c.scale.setScalar(g ? 1 + 0.12 * gl : 1); });
  Em.root.updateMatrixWorld(true);
  const gw = Em.gold.map((i) => Em.cells[i].getWorldPosition(v3(0, 0, 0)));
  if (gl > 0) { sparkle(w, f, gw[0], 0.3, 5, 11, 0.2); }
  poseMike(w, f, { at: M6, yaw: 0.8, look: gw[0], surprise: 0.4 * gl, joy: l > AT(742, 5) });
  lightAt(w, EM6, { from: v3(2, 7, 4), fill: 0.85, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.2 + 0.35 * t, R = 3.6;
  return { cam: look([EM6.x + Math.sin(a) * R - 0.3, 3.3, EM6.z + Math.cos(a) * R + 0.3], [EM6.x - 0.3, 0.75, EM6.z + 0.25], 46), bg: LABSKY, vig: 0.3, labels: [
    { at: gw[0], text: "FULL GENOME", color: "#ffd34a", k: seg(l, AT(742, 5), AT(742, 5) + 8), dx: 150, dy: -200 },
    { at: gw[1], text: "LIKELY EGG & SPERM LINE", color: "#ffd34a", k: seg(l, AT(699, 5), AT(699, 5) + 8) * (1 - seg(l, AT(738, 5), AT(742, 5))), dx: -40, dy: 220 },
  ], pills: [TOP(l, "BODY CELLS: SHORTER", "#7fe7ff", AT(669, 5), AT(742, 5) - 4), TOP(l, "TWO CELLS KEEP IT ALL", "#ffd34a", AT(742, 5), 9999, 32)] };
};

// 7 · MOSTLY REPEATED DNA. One strand: long runs of identical repeated beads and distinct gene blocks; most repeat runs
// drop away, the gene blocks stay (one small one goes, and one repeat run stays). Mike compares. Macro slide.
const M7: V3 = [-0.55, 0, 0.6];
/** the strand wrapped into three reading rows (left to right, top to bottom), so it fits a vertical frame */
const rowOf = (x: number) => { const u = x + 4.25, r = Math.min(2, Math.floor(u / 3.2)); return v3(u - r * 3.2 - 1.55, 0.5 - r * 0.5, 0); };
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "strand", "sparkles"]);
  const S = w.strand; S.root.position.set(0.12, 1.25, -0.35); S.root.scale.setScalar(0.72); S.root.children[0].visible = false;
  S.items.forEach((it) => { const h = rowOf(it.x), order = (0.5 - h.y) / 0.5 * 3.2 + h.x + 1.55, t0 = AT(822, 6) + order * 3.2, k = it.fades ? E.inCubic(seg(l, t0, t0 + 14)) : 0;
    it.m.position.copy(h).add(v3(0, -0.35 * k, 0.15 * k)); it.m.scale.setScalar(Math.max(0.001, 1 - k)); it.m.visible = k < 1; it.m.rotation.set(0, 0, it.rep ? 0 : 0.05 * Math.sin(l / 9 + it.x)); });
  S.root.updateMatrixWorld(true);
  const firstRep = S.items.find((it) => it.rep)!, gene = S.items.find((it) => !it.rep && !it.fades && it.x > -1.5)!, kept = S.items.find((it) => it.rep && !it.fades)!;
  const repW = S.root.localToWorld(rowOf(firstRep.x + 0.4)), geneW = S.root.localToWorld(rowOf(gene.x)), keptW = S.root.localToWorld(rowOf(kept.x + 0.4));
  const t = tween(l, 0, len, E.inOutSine), x = -0.25 + 0.5 * t;
  poseMike(w, f, { at: M7, yaw: 0.6, look: l < AT(864, 6) ? repW : geneW, surprise: 0.3 * seg(l, AT(826, 6), AT(832, 6)), joy: l > AT(884, 6),
    arms: { right: { target: reach(ballAt(f, M7), l < AT(864, 6) ? repW : geneW, 0.55), weight: tween(l, AT(826, 6) - 4, AT(826, 6) + 6, E.outBack) * (1 - seg(l, len - 14, len - 6)) } } });
  lightAt(w, v3(0, 1.0, 0), { from: v3(3, 6, 5), fill: 0.85, rimA: 1.5 });
  return { cam: look([x, 1.3, 4.6], [x * 0.6 + 0.05, 0.85, 0], 46), bg: LABSKY, vig: 0.3, labels: [
    { at: repW, text: "REPEATED DNA", color: "#ff8fb0", k: seg(l, AT(826, 6), AT(826, 6) + 8) * (1 - seg(l, AT(860, 6), AT(864, 6))), dx: 0, dy: -150 },
    { at: geneW, text: "GENES", color: "#5fe39a", k: seg(l, AT(884, 6) - 6, AT(884, 6) + 2), dx: 60, dy: -170 },
    { at: keptW, text: "SOME REPEATS STAY", color: "#c9a0ff", k: seg(l, AT(869, 6), AT(869, 6) + 8), dx: 80, dy: 130 },
  ], pills: [TOP(l, "WHAT IS LOST?", "#c9a0ff", 8, AT(826, 6) - 4), TOP(l, "MOSTLY REPEATS · ~3% OF GENES", "#ffd34a", AT(826, 6), 9999, 28)] };
};

// 8 · 7 BECOMES 14. A two-stage diagram on a tray, seen from above: seven abstract chromosome rods (Mike counts them with
// glowing rings), then they break into fourteen smaller rods. Static top-down comparison.
const M8: V3 = [-1.0, 0, 0.45], CH8 = v3(0.35, 0, -0.6);
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "chromo", "sparkles"]);
  const C = w.chromo; C.root.position.copy(CH8); C.root.scale.setScalar(0.8);
  { const tm = C.tray.material as THREE.MeshPhysicalMaterial; tm.color.set("#0a1a2c"); tm.roughness = 0.75; if ("clearcoat" in tm) tm.clearcoat = 0.1; }
  const brk = E.inOutCubic(seg(l, AT(962, 7), AT(985, 7))), flash = seg(l, AT(962, 7), AT(966, 7)) * (1 - seg(l, AT(972, 7), AT(980, 7)));
  C.long.forEach((m, i) => { m.position.copy(C.homesL[i]); m.scale.setScalar(Math.max(0.001, 1 - Math.min(1, brk * 3))); m.visible = brk < 0.34; });
  C.short.forEach((m, j) => { const i = j >> 1, s = j & 1, from = C.homesL[i].clone().add(v3(0, 0, s ? 0.22 : -0.22)); m.position.copy(from.lerp(C.homesS[j], brk)); m.scale.setScalar(Math.max(0.001, Math.min(1, brk * 3))); m.visible = brk > 0; });
  C.icons.forEach((ic, k) => { let p: THREE.Vector3, on: number;
    if (k < 7) { on = seg(l, AT(917, 7) + k * 4, AT(917, 7) + k * 4 + 5) * (1 - seg(l, AT(958, 7), AT(962, 7))); p = C.homesL[k].clone().add(v3(0, 0.3, -0.62 + 0.02 * k * 0)); }
    else { const j = k - 7; on = 0; p = v3(0, 0, 0); void j; }
    ic.position.copy(p); ic.scale.setScalar(Math.max(0.001, E.outBack(Math.min(1, on)))); ic.visible = on > 0; });
  // the fourteen-count reuses the seven rings plus seven more, one above each small rod
  for (let j = 0; j < 14; j++) { const ic = C.icons[j], on = seg(l, AT(985, 7) + j * 2, AT(985, 7) + j * 2 + 5); if (on <= 0) continue;
    ic.visible = true; ic.position.copy(C.homesS[j].clone().add(v3(0, 0.25, j & 1 ? 0.3 : -0.3))); ic.scale.setScalar(Math.max(0.001, E.outBack(on))); }
  C.root.updateMatrixWorld(true);
  const trayW = C.root.localToWorld(v3(0, 0.2, 0));
  if (flash > 0) sparkle(w, f, trayW, 1.2, 14, 13, 0.3);
  const cnt = l < AT(985, 7) ? C.root.localToWorld(C.homesL[Math.min(6, Math.max(0, Math.floor((l - AT(917, 7)) / 4)))].clone()) : trayW;
  poseMike(w, f, { at: M8, yaw: 0.65, look: cnt, surprise: 0.4 * seg(l, AT(982, 7), AT(988, 7)), joy: l > AT(1000, 7),
    arms: { right: { target: reach(ballAt(f, M8), cnt, 0.55), weight: tween(l, AT(913, 7), AT(921, 7), E.outBack) * (1 - seg(l, AT(950, 7), AT(958, 7))) } } });
  lightAt(w, v3(0, 0.5, 0), { from: v3(2, 8, 4), fill: 0.85, rimA: 1.4 });
  return { cam: look([-0.25, 3.6, 3.5], [-0.15, 0.05, -0.35], 46), bg: LABSKY, vig: 0.3,
    pills: [TOP(l, "7 CHROMOSOMES", "#5fe39a", AT(917, 7), AT(982, 7) - 4, 34), TOP(l, "14 SMALLER ONES", "#ffd34a", AT(982, 7), 9999, 34)] };
};

// 9 · WHY? STILL A MYSTERY. Mike studies a sequencing readout of long, colourful bars; on "why" he scratches his head
// and a question-shaped light appears. Slow rack focus: screen, then Mike.
const M9: V3 = [-0.6, 0, 0.2];
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "screen", "question", "sparkles"]);
  const Lb = w.lab; Lb.screen.position.set(0.45, 1.6, -0.9); Lb.screen.rotation.set(0, -0.4, 0); Lb.screen.scale.setScalar(0.85);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  Lb.barSeeds.forEach((b, i) => { const t0 = 4 + b.t * 70, k = E.outCubic(seg(l, t0, t0 + 10)); m4.compose(v3(b.x + (1 - k) * 1.2, 0.5 - b.row * 0.075, 0.05), q, v3(Math.max(0.001, b.w * k), 1, 1)); Lb.bars.setMatrixAt(i, m4); Lb.bars.setColorAt(i, b.col); });
  Lb.bars.instanceMatrix.needsUpdate = true; if (Lb.bars.instanceColor) Lb.bars.instanceColor.needsUpdate = true;
  Lb.screen.updateMatrixWorld(true);
  const scr = Lb.screen.getWorldPosition(v3(0, 0, 0));
  const why = seg(l, AT(1107, 8), AT(1107, 8) + 8), ball = ballAt(f, M9);
  const Q = Lb.question; Q.position.copy(ball.clone().add(v3(0.15, 0.95 + 0.04 * Math.sin(l / 8), 0))); Q.scale.setScalar(Math.max(0.001, 0.75 * tween(l, AT(1107, 8), AT(1107, 8) + 10, E.outBack))); Q.rotation.y = Math.sin(l / 20) * 0.3; Q.visible = why > 0;
  const scratch = seg(l, AT(1103, 8), AT(1110, 8)) * (1 - seg(l, len - 14, len - 6));
  poseMike(w, f, { at: M9, yaw: l < AT(1103, 8) ? 1.0 : 0.45, look: l < AT(1103, 8) ? scr : v3(0, 1.4, 5), surprise: 0.2 * seg(l, AT(1063, 8), AT(1070, 8)),
    arms: { right: { target: ball.clone().add(v3(0.32, 0.32 + 0.04 * Math.sin(l * 0.9), 0.05)), weight: scratch } }, tilt: -0.08 * scratch });
  if (why > 0) sparkle(w, f, Q.position, 0.3, 5, 17, 0.2);
  lightAt(w, v3(0, 1.2, 0), { from: v3(3, 6, 5), fill: 0.85, rimA: 1.5 });
  const rk = tween(l, AT(1095, 8), AT(1115, 8), E.inOutCubic), p0 = v3(0.15, 1.5, 4.0), p1 = v3(-0.2, 1.3, 4.3), t0 = scr.clone().add(v3(-0.45, -0.6, 0)), t1 = v3(-0.2, 0.68, 0);
  return { cam: look(p0.lerp(p1, rk).toArray() as V3, t0.lerp(t1, rk).toArray() as V3, 46), bg: LABSKY, vig: 0.3,
    pills: [TOP(l, "LONG-READ DNA SEQUENCING", "#7fe7ff", AT(1047, 8), AT(1103, 8) - 4, 30), TOP(l, "THE PURPOSE IS STILL UNKNOWN", "#ffb347", AT(1103, 8), 9999, 28)] };
};

// 10 · NATURE STILL SURPRISES US. The roundworm crawls across a magnified hologram lawn; Mike waves beside a glowing cell
// diagram, and the camera pulls back into the laboratory. Gentle pullback.
const M10: V3 = [-0.45, 0, 0.3], WP10 = v3(0.55, 0, -0.6), DG10 = v3(-1.15, 0, -0.95);
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "scope", "worm", "wormProj", "diagram", "sparkles"]);
  w.wormProj.position.copy(WP10); w.diagram.position.copy(DG10); w.diagram.rotation.y = l * 0.01;
  const W = w.worm; W.root.position.copy(WP10).add(v3(0.05 * Math.sin(l / 40), 1.1, 0)); W.root.rotation.set(1.05, 0.3 + 0.15 * Math.sin(l / 60), 0); W.root.scale.setScalar(0.42);
  { const disc = w.wormProj.children[w.wormProj.children.length - 1]; disc.rotation.x = -Math.PI / 2 + 1.05; } W.set(f, { rate: 0.9 });
  w.lab.scope.position.set(1.9, 0, -1.4);
  const wv = tween(l, AT(1234, 9) - 4, AT(1234, 9) + 6, E.outBack) * (1 - tween(l, len - 22, len - 10, E.inOutSine)), ball = ballAt(f, M10);
  poseMike(w, f, { at: M10, yaw: 0.1, look: l < AT(1205, 9) ? W.root.position : v3(0, 1.1, 6), joy: l > AT(1211, 9), arms: { right: { target: wave(ball, l), weight: wv } } });
  sparkle(w, f, W.root.position, 0.6, 8, 19, 0.2);
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 6), fill: 0.9, rimA: 1.5 });
  const z = tween(l, 10, len - 4, E.inOutCubic), p0 = v3(0.2, 1.5, 3.5), p1 = v3(-0.05, 1.5, 5.2), t0 = v3(0.1, 0.68, -0.4), t1 = v3(-0.1, 0.74, -0.4);
  return { cam: look(p0.lerp(p1, z).toArray() as V3, t0.lerp(t1, z).toArray() as V3, 46), bg: LABSKY, vig: 0.28, exposure: 1.03,
    pills: [TOP(l, "A TINY WORM, A BIG MYSTERY", "#5fe39a", 10, AT(1234, 9) - 6, 30)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = wormScore(), MUSIC = filmAudio(SCORE, N / FPS);
// soft, non-diegetic accents only
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 45, kind: "chime", variant: "glint", label: "deleting" },
  { frame: 180, kind: "whoosh", variant: "soft", label: "into the microscope" },
  { frame: 335, kind: "chime", variant: "sparkle", label: "the book opens" },
  { frame: 586, kind: "chime", variant: "sparkle", label: "sixty-one percent" },
  { frame: 669, kind: "chime", variant: "glint", label: "two cells" },
  { frame: 985, kind: "chime", variant: "glint", label: "fourteen" },
  { frame: 1107, kind: "chime", variant: "glint", label: "why" },
  { frame: 1234, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const worm: Film = {
  meta: { title: "The Worm That Deletes 61% of Its Own DNA!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 590,
    score: { tempo: BPM, form: "mystery microscope book egg reveal keep repeats chromo mystery2 finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
