// NASA FOUND LIFE'S INGREDIENTS ON AN ASTEROID! A ~43 s vertical (9:16) 3D cartoon explainer about phosphorus
// chemistry in the Bennu samples (Nature, Nature Astronomy, December 2026), narrated.
//
// Story in three sentences:
//   Setup:          from an orbital observatory Mike watches a dark asteroid: could some of life's ingredients come
//                   from space? Bennu is a rubble pile from the early solar system; OSIRIS-REx brought pieces home.
//   Transformation: in a cleanroom the sealed samples give up their December findings: phosphorus compounds, some with
//                   the carbon-oxygen-phosphate bond of DNA's backbone, others in phosphate chains like the part of ATP
//                   that carries energy; salty water drying on Bennu's ancient parent body may have made them.
//   Payoff:         ingredients are not life (no living things were found); could space have helped stock Earth's
//                   early chemistry? The early Earth turns into today's Earth as Mike waves.
// The token: the asteroid (1, 2, 3, 10) and the phosphate group (orange centre, four red beads: 5, 6, 7, 9).
//
// Honesty: every space shot is an ARTIST'S IMPRESSION, not NASA footage; the molecule models are conceptual (no exact
// structures); the DNA helix is a separate hologram (no DNA in the rock); ATP itself was not found (a pill says so);
// the parent-body idea is labelled a leading idea; no life was found; no Bennu-to-Earth route is drawn.
//
// Clock: the narration (Kokoro, voice af_heart; films/bennu/narration.json, baked in bennuVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./bennuVoice";
import { bennuScore } from "./bennuScore";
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
import { buildWorld, placeRod, showOnly, type World } from "./bennuWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 76 * BEAT;                                                             // 19 bars (1292): the voice (1248) up to the bar
const CUTS = [0, 5, 12, 21, 28, 36, 42, 50, 58, 65].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["LIFE'S INGREDIENTS IN SPACE?", "MEET BENNU", "SAMPLES RETURNED IN 2023", "A DECEMBER DISCOVERY", "PHOSPHORUS CHEMISTRY", "DNA CONNECTION", "ENERGY CONNECTION", "AN ANCIENT CHEMISTRY LAB", "NOT ALIEN LIFE", "WHERE DID LIFE BEGIN?"];
const TITLE_ACCENT = ["#ffb347", "#7fe7ff", "#ffd34a", "#7fe7ff", "#ff9a3a", "#ff8fb0", "#5fe39a", "#62d8ff", "#c9a0ff", "#ffd34a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const SPACE: Sky = { top: "#03061a", mid: "#0a0f33", low: "#160b30" };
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
const NOTE = ["ARTIST'S IMPRESSION · NOT NASA FOOTAGE", "ARTIST'S IMPRESSION · NOT NASA FOOTAGE", "ARTIST'S IMPRESSION · NOT NASA FOOTAGE", "ARTIST'S IMPRESSION",
  "CONCEPTUAL MODELS · NOT EXACT STRUCTURES", "CONCEPTUAL MODELS", "CONCEPTUAL MODELS", "ARTIST'S IMPRESSION · NOT TO SCALE", "CONCEPTUAL MODELS", "ARTIST'S IMPRESSION · NOT TO SCALE"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#7fe7ff", k: seg(l, 4, 10), px: 22 });
const OBSK: Sky = { top: "#060c22", mid: "#0b1636", low: "#0e1a3c" };
const DESK: Sky = { top: "#4f8fcf", mid: "#f0c08c", low: "#e6a06a" };
const CLEAN: Sky = { top: "#bcd3e6", mid: "#a9c2d8", low: "#8fa9c0" };
const STUDIO: Sky = { top: "#0b1430", mid: "#13234a", low: "#0c1734" };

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
  const w = memo(env, "bennuWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "bennuCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const P = w.props;
  for (const o of [w.bennu.root, w.bennu.spin, w.craft.root, w.craft.arm, w.capsule.root, w.capsule.chute, w.clean.root, w.grain.root, w.grain.inside, w.link.root, w.link.model, w.helix.root, w.chain.root, w.chain.model,
    w.battery.root, w.parent.root, w.tray.root, w.cell.root, w.pod.root, w.obs.root, w.earth.root, P.icons]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.craft.arm.position.set(0, -0.26, 0.22); w.capsule.chute.position.y = 1.55; w.link.model.position.y = 1.15; w.chain.model.position.y = 1.15;
  w.early.root.position.set(0, 0, 0); w.early.root.rotation.set(0, 0, 0.41); w.early.root.scale.setScalar(1); w.early.spin.rotation.set(0, 0, 0);
  w.key.color.set("#fff1d8"); w.fog.near = 200; w.fog.far = 400; w.fog.color.set("#0b1030");
  for (const m of P.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  for (let k = 0; k < 48; k++) P.dots.setMatrixAt(k, new THREE.Matrix4().makeScale(0, 0, 0));
  const out = fn(w, f, local, cam, len);
  P.dots.instanceMatrix.needsUpdate = true;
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
  if (out.labels) labels(ctx, env, cam, out.labels);
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};
type PodOpts = { mikeYaw?: number; look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; l?: number; tilt?: number; thrust?: number };
const podAt = (w: World, f: number, at: THREE.Vector3, yaw: number, scale = 1, o: PodOpts = {}) => {
  const S = w.pod, bob = Math.sin(f / 19) * 0.04;
  S.root.visible = true; S.root.position.copy(at).add(v3(0, bob, 0)); S.root.rotation.set(0, yaw, (o.tilt ?? 0) + Math.sin(f / 27) * 0.03); S.root.scale.setScalar(scale);
  const th = o.thrust ?? 0.5; S.flames.forEach((fl, i) => { fl.scale.set(0.4 + th * (0.9 + 0.15 * Math.sin(f * 1.7 + i)), 1, 1); });
  S.root.updateMatrixWorld(true);
  const seat = S.root.localToWorld(S.seat.clone()), ms = 0.42 * scale;
  const ball = seat.clone().add(v3(0, 0.52 * ms, 0));
  poseMike(w, f, { at: [seat.x, seat.y, seat.z], scale: ms, yaw: yaw + (o.mikeYaw ?? 0), look: o.look, joy: o.joy, surprise: o.surprise,
    arms: o.wave ? { right: { target: wave(ball, o.l ?? f, ms), weight: o.wave } } : {} });
  w.mike.shadow.visible = false;
};
/** a dotted glowing arc (n dots) from a to b, bulging by `lift`, drawn up to fraction k */
const dotArc = (w: World, a: THREE.Vector3, b: THREE.Vector3, lift: number, k: number, f: number, n = 26) => {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), mid = a.clone().lerp(b, 0.5).add(v3(0, lift, 0));
  for (let j = 0; j < n; j++) { const t = j / (n - 1); if (t > k) continue;
    const p = a.clone().multiplyScalar((1 - t) ** 2).add(mid.clone().multiplyScalar(2 * t * (1 - t))).add(b.clone().multiplyScalar(t * t)), s = 0.8 + 0.4 * Math.sin(f / 3 - j * 0.7);
    m4.compose(p, q, v3(s, s, s)); w.props.dots.setMatrixAt(j, m4); }
  w.props.dots.visible = true;
};

// 1 · LIFE'S INGREDIENTS IN SPACE? Inside an orbital observatory, Mike is amazed as a dark asteroid turns beyond the
// big round window; small hologram icons of chemical ingredients pop up. Fast push in, then focus on the asteroid.
const M1: V3 = [-0.4, 0, -0.45], BN1 = v3(0.35, 1.95, -9);
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "bennu", "stars", "icons", "sparkles"]);
  w.bennu.root.position.copy(BN1); w.bennu.root.scale.setScalar(1.7); w.bennu.root.rotation.z = 0.2; w.bennu.spin.rotation.y = f * 0.012;
  const I = w.props.icons; I.position.set(0.2, 1.75, -1.1);
  I.children.forEach((ic, k) => { const a = -0.9 + k * 0.45, pop = tween(l, AT(27, 0) + k * 3, AT(27, 0) + k * 3 + 8, E.outBack);
    ic.position.set(Math.sin(a) * 1.05, 0.15 * Math.cos(k * 1.7) + 0.05 * Math.sin(l / 9 + k), Math.cos(a) * 0.2); ic.rotation.set(l * 0.02 + k, l * 0.03, 0); ic.scale.setScalar(Math.max(0.001, pop * 0.55)); ic.visible = pop > 0.001; });
  const ast = w.bennu.root.position, wow = seg(l, AT(27, 0), AT(33, 0));
  poseMike(w, f, { at: M1, yaw: 0.35, look: l < AT(40, 0) ? I.localToWorld(v3(0, 0, 0)) : ast, surprise: 0.6 * wow, lift: 0.05 * wow * (1 - seg(l, AT(45, 0), AT(52, 0))),
    arms: { left: { target: ballAt(f, M1).add(v3(-0.3, 0.28, 0.2)), weight: wow * (1 - seg(l, AT(62, 0), AT(70, 0))) }, right: { target: ballAt(f, M1).add(v3(0.3, 0.28, 0.2)), weight: wow * (1 - seg(l, AT(62, 0), AT(70, 0))) } } });
  if (l > AT(27, 0)) sparkle(w, f, I.position.clone().add(v3(0, 0.1, 0.2)), 1.0, 10, 1, 0.25);
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 6), fill: 0.8, rimA: 1.5 });
  const t = tween(l, 0, 40, E.outCubic), rk = tween(l, 46, len - 4, E.inOutSine);
  return { cam: look([0.15 - 0.1 * t, 1.25 + 0.15 * rk, 5.8 - 1.4 * t], [0.05 + 0.2 * rk, 0.65 + 0.7 * rk, -1.0 * rk], 46 - 4 * rk), bg: OBSK, vig: 0.33,
    pills: [TOP(l, "CHEMICAL INGREDIENTS, NOT LIFE", "#ffb347", AT(40, 0))] };
};

// 2 · MEET BENNU. A dark spinning-top rubble pile crowded with boulders turns in sunlight; Mike's little pod glides
// alongside. Wide orbital sweep.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pod", "bennu", "stars", "near"]);
  const B = w.bennu; B.root.position.set(0.15, 1.55, -0.6); B.root.scale.setScalar(1.25); B.root.rotation.z = 0.15; B.spin.rotation.y = f * 0.012;
  const pod = v3(-0.55 + 0.004 * l, 0.45, 1.3);
  podAt(w, f, pod, 0.45, 0.62, { look: B.root.position, surprise: 0.3 * seg(l, AT(103, 1), AT(110, 1)), joy: l > AT(147, 1) });
  lightAt(w, B.root.position, { from: v3(5, 4, 5), key: 1.25, fill: 0.55, rimA: 1.8 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.35 + 0.6 * t, R = 5.4;
  return { cam: look([Math.sin(a) * R, 1.35, Math.cos(a) * R], [0.0, 1.05, 0], 46), bg: OBSK, vig: 0.32, labels: [
    { at: B.root.position.clone().add(v3(0.6, 0.85, 0)), text: "BENNU", color: "#7fe7ff", k: seg(l, AT(103, 1), AT(103, 1) + 8), dx: 120, dy: -70 },
  ], pills: [TOP(l, "A RUBBLE-PILE ASTEROID · ~500 m WIDE", "#7fe7ff", AT(129, 1), AT(177, 1) - 4, 28), TOP(l, "LEFTOVER FROM THE EARLY SOLAR SYSTEM", "#ffd34a", AT(177, 1), 9999, 26)] };
};

// 3 · SAMPLES RETURNED IN 2023. A sample-return spacecraft lowers its arm to Bennu's boulder-strewn surface and touches
// down in a puff of dust; match cut to a small capsule drifting down under its parachute above a desert.
const CUT3 = AT(292, 2);
const s3: ShotFn = (w, f, l, cam, len) => {
  if (l < CUT3) {
    showOnly(w, ["bennu", "craft", "stars", "sparkles", "rings"]);
    const B = w.bennu; B.root.position.set(0, -2.45, -0.3); B.root.scale.setScalar(3.1); B.spin.rotation.y = 0.6;
    const C = w.craft, down = tween(l, 0, AT(261, 2), E.inOutSine), reach = tween(l, 4, AT(261, 2) - 6, E.inOutCubic), up = tween(l, AT(270, 2), CUT3, E.inOutSine);
    C.root.position.set(0.05, 1.95 - 0.38 * down + 0.3 * up, -0.25); C.root.rotation.set(0.05, -0.5, 0.04 * Math.sin(l / 20));
    C.arm.rotation.x = 1.7 * (1 - reach) + 0.08 + 0.5 * up;
    C.root.updateMatrixWorld(true);
    const head = wp(C.head), touch = seg(l, AT(261, 2), AT(261, 2) + 4) * (1 - seg(l, AT(268, 2), AT(282, 2)));
    (C.flash.material as THREE.MeshBasicMaterial).opacity = 0.8 * touch;
    if (l > AT(259, 2)) sparkle(w, f, head.clone().add(v3(0, -0.02, 0)), 0.45, 14, 3, 0.35);
    ringsAt(w, l, { at: head.clone().add(v3(0, -0.06, 0)), starts: [AT(261, 2), AT(261, 2) + 5], speed: 0.03, life: 22, color: "#e8d0b0", opacity: 0.5, max: 0.8 });
    lightAt(w, v3(0, 0.5, 0), { from: v3(5, 5, 4), key: 1.2, fill: 0.6, rimA: 1.6 });
    const t = tween(l, 0, CUT3, E.inOutSine);
    return { cam: look([1.6 - 0.4 * t, 1.3 + 0.1 * t, 3.9 - 0.5 * t], [0.0, 1.05, -0.2], 46), bg: OBSK, vig: 0.32, labels: [
      { at: head, text: "SAMPLE ARM", color: "#ffd34a", k: seg(l, AT(229, 2), AT(229, 2) + 8) * (1 - seg(l, AT(258, 2), AT(262, 2))), dx: 160, dy: -220 },
    ], pills: [TOP(l, "OSIRIS-REX · SAMPLE GRAB, 2020", "#ffd34a", AT(229, 2), 9999, 30)] };
  }
  showOnly(w, ["capsule", "desert"]);
  const u = l - CUT3, Cp = w.capsule; Cp.root.position.set(0, 4.3 - 0.012 * u, -1); Cp.root.rotation.set(0.05 * Math.sin(u / 14), u * 0.01, 0.06 * Math.sin(u / 11)); Cp.chute.scale.setScalar(tween(u, 0, 6, E.outCubic) * 0.15 + 0.85);
  w.key.color.set("#ffe2b0"); lightAt(w, Cp.root.position, { from: v3(6, 9, 4), key: 1.2, fill: 1.1, rimA: 0.8 });
  w.fog.color.set("#f0c08c"); w.fog.near = 30; w.fog.far = 90;
  const cp = Cp.root.position;
  return { cam: look([0.4, cp.y + 0.1, 4.6 - 0.01 * u], [0.0, cp.y + 0.55, -1], 46), bg: DESK, vig: 0.22, exposure: 1.02, labels: [
    { at: cp.clone().add(v3(0.3, 0, 0)), text: "RETURN CAPSULE", color: "#ffffff", k: seg(u, 6, 14), dx: 180, dy: -60 },
  ], pills: [TOP(l, "LANDED IN UTAH · SEPT 24, 2023", "#ffd34a", AT(303, 2), 9999, 30)] };
};

// 4 · A DECEMBER DISCOVERY. In a pale cleanroom Mike peers through the glass of a sealed glovebox at closed dishes of
// dark grains; a floating microscope display glows nearby. Slow dolly toward the specimens.
const M4: V3 = [-0.45, 0, -0.05];
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "clean", "sparkles"]);
  const Cl = w.clean; Cl.display.position.set(-0.9, 1.75, -1.0); Cl.root.updateMatrixWorld(true);
  const sample = Cl.sample.clone(), disp = wp(Cl.display), pulse = seg(l, AT(430, 3), AT(436, 3)) * (1 - seg(l, AT(448, 3), AT(458, 3)));
  Cl.display.scale.setScalar(1 + 0.06 * pulse); Cl.grainDisc.rotation.z = l * 0.004;
  poseMike(w, f, { at: M4, yaw: Math.PI * 0.85, look: l < AT(425, 3) ? sample : disp, lean: 0.1 * seg(l, 6, 16), surprise: 0.35 * seg(l, AT(430, 3), AT(436, 3)), joy: l > AT(455, 3) });
  if (l > AT(430, 3)) sparkle(w, f, disp, 0.5, 8, 5, 0.22);
  lightAt(w, v3(0, 0.8, -0.4), { from: v3(2, 7, 5), key: 0.95, fill: 1.15, rimA: 1.0 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([1.8 - 0.4 * t, 1.4 - 0.1 * t, 3.9 - 0.7 * t], [-0.2, 0.65, -0.5], 46), bg: CLEAN, vig: 0.22, exposure: 0.95, labels: [
    { at: sample, text: "SEALED BENNU SAMPLES", color: "#ffd34a", k: seg(l, AT(455, 3) - 8, AT(455, 3)), dx: 80, dy: -230 },
  ], pills: [TOP(l, "DECEMBER 2026 · TWO NEW STUDIES", "#7fe7ff", AT(374, 3), 9999, 30)] };
};

// 5 · PHOSPHORUS CHEMISTRY. A macro dive into one dark mineral grain; inside, a conceptual display: phosphate groups
// (orange with red beads) and small carbon groups float, then link up. Smooth microscopic zoom.
const G5 = v3(0, 1.3, 0);
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["grain", "stars"]);
  const G = w.grain; G.root.position.copy(G5); G.rock.rotation.set(0.2, l * 0.006, 0.1);
  const fade = seg(l, 18, 40), show = tween(l, 22, 44, E.outCubic);
  (G.rock.material as THREE.MeshStandardMaterial).opacity = 1 - fade; G.rock.visible = fade < 1; (G.glints.material as THREE.MeshBasicMaterial).opacity = 1 - fade; G.glints.visible = fade < 1;
  G.inside.scale.setScalar(Math.max(0.001, show)); G.inside.visible = show > 0.001; G.inside.rotation.y = l * 0.004;
  const linkK = (j: number) => tween(l, AT(565, 4) + j * 5, AT(565, 4) + j * 5 + 10, E.outCubic);
  const shown = (j: number, w0: number) => tween(l, AT(w0, 4) + j * 4, AT(w0, 4) + j * 4 + 8, E.outBack);
  G.phos.forEach((p, j) => { const a = j * 2.09 + 0.4, k = linkK(j), base = v3(Math.cos(a) * 0.62, 0.32 * Math.sin(a * 1.6), Math.sin(a) * 0.35);
    p.position.copy(base).add(v3(0.04 * Math.sin(l / 11 + j), 0.04 * Math.cos(l / 13 + j), 0)); p.rotation.set(l * 0.015 + j, l * 0.02, 0); p.scale.setScalar(Math.max(0.001, shown(j, 498)));
    const c = G.carbs[j], away = base.clone().add(v3(0.42, 0.18, 0.2).applyAxisAngle(v3(0, 1, 0), j * 2.09)), near = base.clone().add(v3(0.3, 0.06, 0.1).applyAxisAngle(v3(0, 1, 0), j * 2.09));
    c.position.copy(away.lerp(near, k)); c.rotation.set(0, l * 0.02 + j, 0); c.scale.setScalar(Math.max(0.001, shown(j, 513)));
    const L = G.links[j]; L.visible = k > 0.02; placeRod(L, p.position, p.position.clone().lerp(c.position, Math.max(0.02, k))); L.scale.x = L.scale.z = 1; });
  if (l > AT(565, 4)) sparkle(w, f, G5, 0.7, 10, 7, 0.2);
  lightAt(w, G5, { from: v3(3, 5, 5), fill: 0.9, rimA: 1.6 });
  const z = tween(l, 0, 44, E.inOutCubic), a = 0.25 * tween(l, 44, len, E.inOutSine);
  const R = 4.6 - 1.8 * z;
  return { cam: look([Math.sin(a) * R, 1.3 + 0.25 * (1 - z), Math.cos(a) * R], [0, 1.3, 0], 46), bg: STUDIO, vig: 0.34, labels: [
    { at: G.root.localToWorld(G.phos[0].position.clone()), text: "PHOSPHATE GROUP", color: "#ff9a3a", k: seg(l, AT(505, 4), AT(505, 4) + 8), dx: -120, dy: -260 },
    { at: G.root.localToWorld(G.carbs[1].position.clone()), text: "CARBON GROUP", color: "#bfc7d6", k: seg(l, AT(520, 4), AT(520, 4) + 8), dx: -40, dy: 220 },
  ], pills: [TOP(l, "INSIDE ONE GRAIN", "#bfc7d6", 8, AT(498, 4) - 4), TOP(l, "PHOSPHORUS COMPOUNDS", "#ff9a3a", AT(498, 4), 9999, 34)] };
};

// 6 · DNA CONNECTION. Mike presents an abstract carbon-oxygen-phosphate link on one projector; a separate DNA
// double-helix hologram stands on another; a glowing dotted arc shows the shared kind of bond. Sideways slide.
const LK6 = v3(-0.55, 0, -0.35), HX6 = v3(0.75, 0, -0.55), M6: V3 = [-0.9, 0, 0.2];
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "link", "helix", "sparkles", "dots"]);
  const Lk = w.link, Hx = w.helix; Lk.root.position.copy(LK6); Lk.model.rotation.y = 0.25 * Math.sin(l / 40); Hx.root.position.copy(HX6); Hx.body.rotation.y = 0.5;
  const pulse = seg(l, AT(647, 5), AT(652, 5)) * (1 - seg(l, AT(662, 5), AT(672, 5)));
  Lk.bond.scale.x = Lk.bond.scale.z = 1 + 0.8 * pulse;
  Lk.root.updateMatrixWorld(true); Hx.root.updateMatrixWorld(true);
  const bondW = wp(Lk.bond), bead = wp(Hx.backbone[4]);
  dotArc(w, bondW, bead, 0.55, tween(l, AT(659, 5), AT(680, 5), E.inOutSine), f);
  Hx.backbone.forEach((b, k) => b.scale.setScalar(1 + 0.5 * seg(l, AT(696, 5) + k, AT(696, 5) + k + 4) * (1 - seg(l, AT(696, 5) + k + 6, AT(696, 5) + k + 12))));
  if (pulse > 0) sparkle(w, f, bondW, 0.3, 6, 9, 0.2);
  poseMike(w, f, { at: M6, yaw: 0.55, look: l < AT(680, 5) ? bondW : bead, surprise: 0.3 * seg(l, AT(647, 5), AT(652, 5)), joy: l > AT(696, 5),
    arms: { right: { target: reach(ballAt(f, M6), l < AT(680, 5) ? bondW : bead, 0.55), weight: tween(l, AT(626, 5), AT(634, 5), E.outBack) * (1 - seg(l, len - 12, len - 4)) } } });
  lightAt(w, v3(0, 1, -0.4), { from: v3(3, 6, 5), fill: 0.8, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), x = -0.35 + 0.55 * t;
  return { cam: look([x, 1.4, 4.9], [x * 0.5 + 0.05, 0.8, -0.3], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: bondW, text: "C–O–P BOND", color: "#ffe08a", k: seg(l, AT(647, 5), AT(647, 5) + 8), dx: -20, dy: -270 },
    { at: Hx.root.localToWorld(v3(0, 2.15, 0)), text: "DNA BACKBONE", color: "#7fe7ff", k: seg(l, AT(680, 5), AT(680, 5) + 8), dx: 150, dy: -40 },
  ], pills: [TOP(l, "PHOSPHOESTERS FOUND", "#ff9a3a", AT(626, 5), AT(680, 5) - 4, 32), TOP(l, "A SIMILAR BOND · NO DNA IN THE ROCK", "#7fe7ff", AT(680, 5), 9999, 26)] };
};

// 7 · ENERGY CONNECTION. Three linked phosphate groups light up one after another on one projector; beside it, on a
// separate projector, a battery-like model of how cells carry energy charges up. Components only. Macro orbit.
const CH7 = v3(-0.45, 0, -0.35), BT7 = v3(0.95, 0, -0.6), M7: V3 = [-0.95, 0, 0.15];
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "chain", "battery", "sparkles"]);
  const Ch = w.chain, Bt = w.battery; Ch.root.position.copy(CH7); Ch.model.rotation.set(0.15 * Math.sin(l / 30), 0.3 * Math.sin(l / 45), 0); Bt.root.position.copy(BT7);
  Ch.cores.forEach((c, k) => { const on = seg(l, AT(742, 6) + k * 6, AT(742, 6) + k * 6 + 6); (c.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.2 + 1.4 * on * (0.85 + 0.15 * Math.sin(l / 4 + k)); c.scale.setScalar(1 + 0.15 * on); });
  Ch.links.forEach((m, k) => m.visible = l > AT(742, 6) + k * 6 + 3);
  const charge = seg(l, AT(801, 6), AT(822, 6));
  Bt.bars.forEach((b, k) => { const on = Math.min(1, Math.max(0, charge * 4 - k)); b.scale.set(1, Math.max(0.001, on), 1); b.visible = on > 0; });
  Bt.bolt.scale.setScalar(Math.max(0.001, tween(l, AT(810, 6), AT(818, 6), E.outBack)));
  Ch.root.updateMatrixWorld(true); Bt.root.updateMatrixWorld(true);
  const chainW = Ch.root.localToWorld(v3(0, 1.15, 0)), batW = Bt.root.localToWorld(v3(0, 1.1, 0));
  if (l > AT(742, 6)) sparkle(w, f, chainW, 0.6, 8, 11, 0.2);
  poseMike(w, f, { at: M7, yaw: 0.6, look: l < AT(781, 6) ? chainW : batW, surprise: 0.3 * seg(l, AT(742, 6), AT(748, 6)), joy: l > AT(810, 6),
    arms: { right: { target: reach(ballAt(f, M7), chainW, 0.55), weight: tween(l, AT(742, 6) - 4, AT(742, 6) + 4, E.outBack) * (1 - seg(l, AT(781, 6), AT(789, 6))) } } });
  lightAt(w, v3(0, 1, -0.4), { from: v3(3, 6, 5), fill: 0.8, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.22 + 0.4 * t, R = 4.7;
  return { cam: look([Math.sin(a) * R, 1.35, Math.cos(a) * R], [0.05, 0.82, -0.35], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: chainW, text: "PHOSPHATE CHAIN · FOUND", color: "#ff9a3a", k: seg(l, AT(756, 6), AT(756, 6) + 8) * (1 - seg(l, AT(801, 6) - 6, AT(801, 6))), dx: -100, dy: -250 },
    { at: batW.clone().add(v3(0, 0.45, 0)), text: "HOW CELLS STORE ENERGY", color: "#5fe39a", k: seg(l, AT(801, 6), AT(801, 6) + 8), dx: -150, dy: -170 },
  ], pills: [TOP(l, "TRIPHOSPHATE & LONGER CHAINS", "#ff9a3a", AT(742, 6), AT(801, 6) - 4, 30), TOP(l, "ATP ITSELF WAS NOT FOUND", "#5fe39a", AT(801, 6), 9999, 32)] };
};

// 8 · AN ANCIENT CHEMISTRY LAB. A model of Bennu's larger, ancient parent body with a quarter cut away: fluid runs
// through glowing fractures, a salty pocket dries out and leaves pale minerals behind. Mike watches. Slow crane in.
const PB8 = v3(0.25, 1.25, -0.45), M8: V3 = [-0.7, 0, 0.2];
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "parent", "sparkles"]);
  const Pa = w.parent; Pa.root.position.copy(PB8); Pa.root.scale.setScalar(0.85); Pa.root.rotation.y = -0.25;
  const dry = tween(l, AT(875, 7), AT(940, 7), E.inOutSine), flowOn = 1 - seg(l, AT(930, 7), AT(950, 7));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let j = 0; j < 60; j++) { const c = Pa.curves[j % 4], t = ((l * 0.012 + Math.floor(j / 4) / 15) % 1), s = flowOn * (0.8 + 0.3 * Math.sin(j)); m4.compose(c.getPoint(t), q, v3(s, s, s)); Pa.flows.setMatrixAt(j, m4); }
  Pa.flows.instanceMatrix.needsUpdate = true;
  Pa.pocket.scale.set(0.2 * (1 - 0.92 * dry) + 0.002, 0.12 * (1 - 0.92 * dry) + 0.002, 0.05); (Pa.pocket.material as THREE.MeshPhysicalMaterial).opacity = 0.75 * (1 - dry * 0.7);
  Pa.crystals.forEach((c, k) => { const g = seg(l, AT(900, 7) + k * 2.5, AT(900, 7) + k * 2.5 + 10); c.scale.setScalar(Math.max(0.001, c.userData.s * E.outBack(g))); c.visible = g > 0; });
  Pa.root.updateMatrixWorld(true);
  const pocket = Pa.root.localToWorld(Pa.pocketAt.clone());
  if (dry > 0.3) sparkle(w, f, pocket, 0.3, 8, 13, 0.18);
  poseMike(w, f, { at: M8, yaw: 0.5, look: pocket, surprise: 0.3 * seg(l, AT(930, 7), AT(936, 7)), lean: 0.08 });
  lightAt(w, PB8, { from: v3(4, 6, 6), fill: 0.85, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), p0 = v3(1.7, 2.7, 5.2), p1 = v3(1.2, 1.9, 4.3);
  return { cam: look(p0.lerp(p1, t).toArray() as V3, [0.05, 0.95 + 0.1 * (1 - t), -0.25], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: pocket, text: "SALTY WATER", color: "#62d8ff", k: seg(l, AT(868, 7), AT(868, 7) + 8) * (1 - seg(l, AT(925, 7), AT(930, 7))), dx: 200, dy: -300 },
    { at: pocket, text: "MINERALS LEFT BEHIND", color: "#ffd9a0", k: seg(l, AT(930, 7), AT(930, 7) + 8), dx: 20, dy: -360 },
  ], pills: [TOP(l, "BENNU'S ANCIENT PARENT BODY", "#62d8ff", AT(902, 7) - 30, AT(949, 7) - 4, 30), TOP(l, "A LEADING IDEA, NOT PROVEN", "#ffd34a", AT(949, 7), 9999, 32)] };
};

// 9 · NOT ALIEN LIFE. Mike holds a tray of glowing ingredient models beside an empty cell outline; he shakes his head
// at the cell and points back at the tray: ingredients are not life. Gentle pullback.
const M9: V3 = [-0.55, 0, 0.1], CL9 = v3(0.75, 0, -0.35);
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "tray", "cell", "sparkles"]);
  const Ce = w.cell; Ce.root.position.copy(CL9); Ce.skin.rotation.y = l * 0.01;
  const ball = ballAt(f, M9), shake = seg(l, AT(1024, 8), AT(1030, 8)) * (1 - seg(l, AT(1046, 8), AT(1052, 8)));
  const yaw = 0.3 + 0.32 * Math.sin((l - AT(1024, 8)) * 0.55) * shake;
  const Tr = w.tray; Tr.root.position.copy(ball).add(v3(0.12, -0.25, 0.5)); Tr.root.rotation.y = 0.3; Tr.root.scale.setScalar(0.9);
  Tr.root.updateMatrixWorld(true);
  const tray = Tr.root.position.clone(), cell = Ce.root.localToWorld(v3(0, 1.15, 0));
  const point = tween(l, AT(1058, 8), AT(1064, 8), E.outBack);
  poseMike(w, f, { at: M9, yaw, look: l < AT(1024, 8) ? tray : l < AT(1052, 8) ? cell : tray, joy: l > AT(1088, 8),
    arms: { left: { target: tray.clone().add(v3(-0.22, -0.02, 0)), weight: 1 }, right: { target: point > 0 ? reach(ball, tray.clone().add(v3(0.1, 0.25, 0)), 0.55) : tray.clone().add(v3(0.24, -0.02, 0)), weight: 1 } } });
  sparkle(w, f, tray.clone().add(v3(0, 0.1, 0)), 0.3, 6, 15, 0.16);
  lightAt(w, v3(0, 0.9, 0), { from: v3(3, 6, 6), fill: 0.85, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.1, 1.3, 3.9 + 1.0 * t], [0.1, 0.72, -0.1], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: tray, text: "INGREDIENTS", color: "#ffd34a", k: seg(l, AT(1009, 8), AT(1009, 8) + 8), dx: 230, dy: -60 },
    { at: cell.clone().add(v3(0, 0.55, 0)), text: "LIFE", color: "#c9a0ff", k: seg(l, AT(1036, 8), AT(1036, 8) + 8), dx: 0, dy: -100 },
  ], pills: [TOP(l, "INGREDIENTS ARE NOT LIFE", "#c9a0ff", AT(1024, 8), AT(1058, 8) - 4, 32), TOP(l, "NO LIFE FOUND IN THE SAMPLES", "#ffd34a", AT(1058, 8), 9999, 30)] };
};

// 10 · WHERE DID LIFE BEGIN? Mike waves from his pod; the asteroid and the young Earth hang in a symbolic montage, then
// the early Earth becomes today's Earth. No route between them is drawn. Cinematic pullback.
const EA10 = v3(0.7, 2.1, -6.5), BN10 = v3(-2.4, 2.9, -8);
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pod", "bennu", "early", "earth", "stars", "near", "sparkles"]);
  const B = w.bennu; B.root.position.copy(BN10); B.root.scale.setScalar(0.55); B.spin.rotation.y = f * 0.012;
  const x = tween(l, AT(1170, 9), AT(1192, 9), E.inOutSine);
  const Ea = w.early; Ea.root.position.copy(EA10); Ea.root.scale.setScalar(2.2); Ea.spin.rotation.y = 0.8 + f * 0.004;
  Ea.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m) { m.opacity = (m.userData.base ?? 1) * (1 - x); } }); Ea.root.visible = x < 1;
  const G = w.earth; G.root.position.copy(EA10); G.root.scale.setScalar(2.18 * (0.97 + 0.03 * x)); G.root.rotation.set(0, 1.8 + f * 0.004, 0.41, "ZYX"); G.root.visible = x > 0;
  if (x > 0 && x < 1) sparkle(w, f, EA10, 2.2, 12, 17, 0.4);
  const wv = tween(l, AT(1199, 9) - 4, AT(1199, 9) + 6, E.outBack) * (1 - tween(l, len - 22, len - 10, E.inOutSine));
  podAt(w, f, v3(-0.05, 0.95, 1.0), 0.35, 0.8, { look: l < AT(1199, 9) ? EA10 : v3(0, 1.0, 6), joy: l > AT(1192, 9), wave: wv, l });
  lightAt(w, v3(0, 1, 0), { from: v3(6, 5, 6), key: 1.1, fill: 0.7, rimA: 1.6 });
  const z = tween(l, 6, len - 4, E.inOutCubic);
  return { cam: look([0.05, 1.3 + 0.2 * z, 4.2 + 1.8 * z], [0.1, 1.15 + 0.15 * z, -1.5], 46), bg: OBSK, vig: 0.3, labels: [
    { at: EA10.clone().add(v3(1.2, 1.4, 0)), text: "EARLY EARTH", color: "#ffb347", k: seg(l, AT(1162, 9), AT(1162, 9) + 8) * (1 - seg(l, AT(1170, 9), AT(1176, 9))), dx: 0, dy: -60 },
    { at: EA10.clone().add(v3(1.2, 1.4, 0)), text: "EARTH TODAY", color: "#5fe39a", k: seg(l, AT(1192, 9), AT(1192, 9) + 8), dx: 0, dy: -60 },
  ], pills: [TOP(l, "AN OPEN QUESTION", "#ffd34a", 10, 9999, 32)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = bennuScore(), MUSIC = filmAudio(SCORE, N / FPS);
// soft, non-diegetic accents only
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 30, kind: "chime", variant: "sparkle", label: "ingredients" },
  { frame: 261, kind: "pop", label: "touch down" },
  { frame: 292, kind: "whoosh", variant: "soft", label: "match cut to Earth" },
  { frame: 430, kind: "chime", variant: "glint", label: "findings" },
  { frame: 498, kind: "chime", variant: "sparkle", label: "phosphorus" },
  { frame: 647, kind: "chime", variant: "glint", label: "bond" },
  { frame: 810, kind: "chime", variant: "sparkle", label: "energy" },
  { frame: 930, kind: "chime", variant: "glint", label: "minerals" },
  { frame: 1170, kind: "whoosh", variant: "soft", label: "early Earth to today" },
  { frame: 1199, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const bennu: Film = {
  meta: { title: "NASA Found Life's Ingredients on an Asteroid!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 520,
    score: { tempo: BPM, form: "mystery orbit mission december reveal dna energy parent qualify finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
