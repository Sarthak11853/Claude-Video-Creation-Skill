// THE HIDDEN PHYSICS OF WAITING! A ~43 s vertical (9:16) 3D cartoon explainer about where people wait on a train
// platform (Sickert Karam, Castro, Schoukens and Corbetta, Eindhoven University of Technology; Journal of Statistical
// Mechanics: Theory and Experiment, December 2026), narrated.
//
// Story in three sentences:
//   Setup:          Mike arrives on a platform and the view flips overhead: where people wait has a pattern; scientists
//                   watched anonymous positions at a Dutch station for sixty days and turned thousands of snapshots
//                   into dots.
//   Transformation: two influences shape the dots (a pull toward useful spots like benches, signs and places to lean,
//                   and a little space from strangers); a model from statistical physics, first made for interacting
//                   particles, matched the typical patterns, and did even better on busier platforms.
//   Payoff:         it could help design better waiting spaces; next time you wait, notice where everyone stands, and
//                   Mike waves as the train pulls in.
// The token: the dot (3, 5, 6, 7, 8) and its cyan halo.
//
// Honesty: every passenger is an anonymous toy figure; every position, dot, halo and map is an ILLUSTRATION, never the
// study's sensor data; the halos make no fixed-distance claim; the particle chamber is a metaphor (no real forces act on
// people); the model describes typical patterns, not any one person's choice; the design use is a possibility, not a
// tested result. The data were collected in spring 2022; the paper and its coverage date from December 2026.
//
// Clock: the narration (Kokoro, voice af_heart; films/wait/narration.json, baked in waitVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./waitVoice";
import { waitScore } from "./waitScore";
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
import { buildWorld, showOnly, sampleCrowd, BENCHES, BOARD, COLUMNS, SENSORS, PLAT, type World, type Spot, type PaxPose, type Schematic } from "./waitWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 76 * BEAT;                                                             // the voice (1286) up to the beat: 1292
const CUTS = [0, 6, 15, 22, 31, 36, 43, 52, 61, 66].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["WAITING HAS A PATTERN!", "60 DAYS OF OBSERVATIONS", "2,629 SNAPSHOTS", "ATTRACTION", "PERSONAL SPACE", "TWO COMPETING INFLUENCES", "PHYSICS OF PARTICLES", "CROWDS CAN BE MODELLED", "SMARTER PUBLIC SPACES", "WHERE WOULD YOU STAND?"];
const TITLE_ACCENT = ["#ffd34a", "#7fe7ff", "#5fe3d0", "#ffb347", "#7fe7ff", "#ffd34a", "#9a9bff", "#5fe3d0", "#5fe39a", "#ffd34a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const SPACE: Sky = { top: "#7fc4ee", mid: "#cfe6f2", low: "#f2e2c8" };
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
const NOTE = ["ILLUSTRATION · NOT REAL SENSOR DATA", "ILLUSTRATION · ANONYMOUS FIGURES", "ILLUSTRATION · NOT THE MEASURED POSITIONS", "ILLUSTRATION",
  "ILLUSTRATION · NO FIXED DISTANCE", "ILLUSTRATIVE MAP · NOT THE STUDY'S DATA", "A METAPHOR · NO REAL FORCES ON PEOPLE", "ILLUSTRATIVE LAYOUTS · NO REAL METRICS",
  "CONCEPT MODEL · NOT A TESTED DESIGN", "ILLUSTRATION"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#7fe7ff", k: seg(l, 4, 10), px: 22 });
const DAY: Sky = { top: "#5ea6e0", mid: "#bfdcef", low: "#eee4d0" };
const GOLD: Sky = { top: "#e89a5e", mid: "#f4cc94", low: "#f6e2c2" };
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
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number; flash?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "waitWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "waitCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  for (const o of [w.train, w.schemA.root, w.schemB.root, w.chamber.root, w.room.root, w.platform.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); }
  for (const S of [w.schemA, w.schemB]) { S.fade(1); S.bg.visible = false; S.obs.set([]); S.model.set([]); S.halos.set([]); for (const g of S.glows) (g.material as THREE.MeshBasicMaterial).opacity = 0; (S.halos.mesh.material as THREE.MeshBasicMaterial).opacity = 0.55; }
  const Pl = w.platform; Pl.canopy.visible = true; Pl.sensors.visible = true; Pl.halos.set([]);
  for (const b of Pl.beams) (b.material as THREE.MeshBasicMaterial).opacity = 0;
  for (const g of Pl.glows) (g.material as THREE.MeshBasicMaterial).opacity = 0;
  w.room.table.visible = true; w.room.model.visible = true; w.room.model.rotation.set(0, 0, 0); w.room.model.scale.setScalar(1);
  w.key.color.set("#ffe2b0"); w.fog.near = 40; w.fog.far = 140; w.fog.color.set("#dfe8ee");
  for (const m of w.props.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 400; cam.near = 0.02;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  sky(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  if (out.flash && out.flash > 0.002) { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = `rgba(255,255,250,${Math.min(0.85, out.flash)})`; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); }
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
type Kind = Spot["kind"];
const fogAt = (w: World, color: string, near: number, far: number) => { w.fog.color.set(color); w.fog.near = near; w.fog.far = far; };
const crowd = (list: Spot[], f: number, grow?: (i: number) => number): PaxPose[] => list.map((s, i) => ({ x: s.x, z: s.z, yaw: s.yaw, kind: s.kind, f, phase: i * 1.3 + s.id, grow: grow ? grow(i) : 1 }));
const putPax = (w: World, poses: PaxPose[]) => w.pax.forEach((p, i) => { const o = poses[i]; if (!o) { p.root.visible = false; return; } p.set(o); });
/** a passenger walking from one spot to another (a straight path), then settling into how they wait */
const walker = (from: [number, number], to: [number, number], l: number, a: number, b: number, f: number, end: { kind: Kind; yaw: number }, ph = 0): PaxPose => {
  const t = seg(l, a, b), dx = to[0] - from[0], dz = to[1] - from[1], d = Math.hypot(dx, dz);
  if (t >= 1) return { x: to[0], z: to[1], yaw: end.yaw, kind: end.kind, f, phase: ph };
  return { x: from[0] + dx * t, z: from[1] + dz * t, yaw: Math.atan2(dx, dz), kind: "walk", walk: (d * t) / 0.55, f, phase: ph };
};
const dots = (list: Spot[], k: (i: number) => number, sc = 1) => list.map((s, i) => ({ x: s.x, z: s.z, s: k(i) * sc }));
const placeSchem = (S: Schematic, p: THREE.Vector3, scale: number, rx = 0, ry = 0) => { S.root.position.copy(p); S.root.scale.setScalar(scale); S.root.rotation.set(rx, ry, 0); S.root.updateMatrixWorld(true); };
const sPt = (S: Schematic, x: number, z: number, y = 0) => S.root.localToWorld(v3(x, y, z));
const UPRIGHT = Math.PI / 2;
const TOPDOWN = (cx: number, cz: number, h: number, dz = 0.12): CamState => look([cx, h, cz + dz], [cx, 0, cz], 46);
const yawTo = (from: V3, to: THREE.Vector3) => Math.atan2(to.x - from[0], to.z - from[2]);

// the crowds: seeded illustrative samples (a pull toward useful spots + a push away from others)
const C1 = sampleCrowd(11, 13, { zMax: 4.0 });
const TL = [5, 11, 8, 14, 7, 12].map((n, k) => sampleCrowd(20 + k, n));
const SNAP = [9, 13, 10, 12].map((n, k) => sampleCrowd(40 + k, n));
const BG4 = sampleCrowd(50, 3, { zMin: -7, zMax: -6.2 }).concat(sampleCrowd(51, 3, { zMin: 5.8, zMax: 6.8 }));
const C5 = sampleCrowd(60, 11, { attract: 0.8, repel: 1.6, seats: false });
const MAP = sampleCrowd(70, 14), MAP0 = sampleCrowd(170, 14, { attract: 0, repel: 0.2, seats: false });
const BOARD7 = sampleCrowd(80, 12);
const QUIET = [sampleCrowd(90, 5), sampleCrowd(91, 5)], BUSY = [sampleCrowd(92, 16), sampleCrowd(93, 16)];
const C10 = sampleCrowd(12, 12, { zMax: 4.0 });

// 1 · WAITING HAS A PATTERN! Mike walks onto a sunny platform and looks up; a fast push-in, then the camera rises through
// the canopy to a bird's-eye view of people waiting, scattered but not random.
const M1: V3 = [-0.7, 0, 3.0];
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pax", "platform", "sparkles"]);
  putPax(w, crowd(C1, f));
  const wk = 1 - seg(l, 26, 32), z = M1[2] - 2.6 * (1 - tween(l, 0, 30, E.outCubic));
  poseMike(w, f, { at: [M1[0], 0, z], yaw: 0, walk: { dist: 2.6 * tween(l, 0, 30, E.outCubic), moving: wk }, look: l > 34 ? v3(M1[0] + 0.4, 4, z - 3) : undefined, surprise: 0.5 * seg(l, 36, 42) * (1 - seg(l, 70, 80)), lift: 0.04 * seg(l, 36, 42) * (1 - seg(l, 46, 54)) });
  lightAt(w, v3(0, 0, 0), { from: v3(6, 10, 7), key: 1.15, fill: 0.95, rimA: 1.2 });
  const up = tween(l, 46, len - 4, E.inOutCubic), push = tween(l, 0, 30, E.outCubic);
  const p0 = v3(-1.9, 1.25, 9.6).lerp(v3(-1.3, 1.15, 6.1), push), c0 = v3(-0.5, 0.85, 2.4);
  const p = p0.clone().lerp(v3(-0.1, 14.5, 2.3), up), c = c0.clone().lerp(v3(-0.1, 0, 0.2), up);
  w.platform.canopy.visible = p.y < 3.45;
  if (l > AT(19, 0) && l < AT(19, 0) + 26) sparkle(w, f, v3(M1[0], 1.3, z), 0.35, 8, 1, 0.3);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: DAY, vig: 0.22, labels: [], pills: [TOP(l, "WHERE DO PEOPLE WAIT?", "#ffd34a", AT(52, 0), 9999, 32)] };
};

// 2 · 60 DAYS OF OBSERVATIONS. Under the canopy, small overhead sensor domes glow (anonymous: positions only); the camera
// cranes up through the roof as a time-lapse of different crowds comes and goes on the platform.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pax", "platform"]);
  const win = 24, k = l < 30 ? 0 : 1 + Math.floor((l - 30) / win), lk = l < 30 ? l + 20 : (l - 30) % win, C = TL[k % TL.length];
  putPax(w, crowd(C, f, (i) => (k === 0 ? 1 : E.outBack(seg(lk, i * 0.6, i * 0.6 + 5))) * (1 - seg(lk, win - 4, win))));
  for (const b of w.platform.beams) (b.material as THREE.MeshBasicMaterial).opacity = (0.07 + 0.04 * Math.sin(f / 5)) * seg(l, AT(145, 1) - 6, AT(145, 1) + 4);
  poseMike(w, f, { at: [-1.4, 0, -0.8], yaw: 0.6, look: v3(0.3, 1.0, 0.5) });
  w.key.color.set(k % 2 ? "#ffd6a0" : "#ffeccc");
  lightAt(w, v3(0, 0, 0), { from: v3(6, 10, 7), key: 1.15, fill: 0.95, rimA: 1.2 });
  const t = tween(l, 50, len, E.inOutSine), p = v3(-2.5, 1.7, 7.2).lerp(v3(-0.2, 14.5, 2.4), t), c = v3(0.2, 2.4, -2.5).lerp(v3(-0.1, 0, 0.1), t);
  w.platform.canopy.visible = p.y < 3.45;
  const sens = v3(SENSORS[1][0], 3.42, SENSORS[1][1]);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: DAY, vig: 0.22, labels: [
    { at: sens, text: "ANONYMOUS SENSOR", color: "#7fe7ff", k: seg(l, AT(145, 1), AT(145, 1) + 8) * (1 - seg(l, 70, 78)), dx: 60, dy: 170 },
  ], pills: [TOP(l, "EINDHOVEN CENTRAL STATION", "#7fe7ff", AT(196, 1), AT(225, 1) - 4, 30), TOP(l, "60 DAYS · SPRING 2022", "#ffd34a", AT(225, 1), 9999, 32)] };
};

// 3 · 2,629 SNAPSHOTS. A bird's-eye view: camera-flash snapshots of different moments; then each person shrinks into a dot
// and the platform becomes a clean map (illustrative positions, not the measured data).
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["pax", "platform", "schemA"]); w.platform.canopy.visible = false; w.platform.sensors.visible = false;
  const F = [AT(290, 2), AT(290, 2) + 11, AT(290, 2) + 22], k = l < F[0] ? 0 : l < F[1] ? 1 : l < F[2] ? 2 : 3, C = SNAP[k];
  const m0 = AT(320, 2);
  putPax(w, crowd(C, f, (i) => 1 - E.inOutCubic(seg(l, m0 + i * 1.6, m0 + i * 1.6 + 8))));
  const S = w.schemA; placeSchem(S, v3(0, 0.05, 0), 1);
  const fk = seg(l, AT(348, 2), AT(361, 2)); S.root.visible = fk > 0.001; S.fade(fk); S.bg.visible = true; w.platform.root.visible = fk < 0.98;
  S.obs.set(k === 3 ? dots(C, (i) => E.outBack(seg(l, m0 + i * 1.6 + 3, m0 + i * 1.6 + 9))) : []);
  lightAt(w, v3(0, 0, 0), { from: v3(6, 10, 7), key: 1.15, fill: 0.95, rimA: 1.2 });
  let flash = 0; for (const a of F) flash = Math.max(flash, l >= a ? 1 - seg(l, a, a + 7) : 0);
  const d = C[3] ?? C[0];
  return { cam: TOPDOWN(-0.1 + 0.15 * tween(l, 0, len), 0.15, 14.6 - 0.6 * tween(l, 0, len)), bg: DAY, vig: 0.22, flash: flash * 0.75, labels: [
    { at: v3(d.x, 0.1, d.z), text: "1 PERSON = 1 DOT", color: "#5fe3d0", k: seg(l, AT(361, 2), AT(361, 2) + 8), dx: 0, dy: 150 },
  ], pills: [TOP(l, "2,629 SNAPSHOTS ANALYSED", "#5fe3d0", AT(270, 2), 9999, 32)] };
};

// 4 · ATTRACTION. Low, smooth lateral tracking along the platform: one passenger sits on the bench, one stops under the
// departure board, one leans on a column; a soft amber glow marks each useful spot as it is named.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pax", "platform"]);
  const tB = AT(450, 3), tS = AT(471, 3), tL = AT(510, 3);
  const slot: [number, number] = [BENCHES[0][0] + 0.02, BENCHES[0][1]], under: [number, number] = [BOARD[0] - 1.0, BOARD[1] + 0.15], lean: [number, number] = [COLUMNS[1][0] - 0.27, COLUMNS[1][1]];
  putPax(w, [
    walker([-0.9, -8.6], slot, l, 6, tB - 6, f, { kind: "sit", yaw: -Math.PI / 2 }, 0.3),
    walker([-1.2, 6.6], under, l, 22, tS - 2, f, { kind: "board", yaw: Math.PI / 2 }, 1.1),
    walker([-0.5, 9.2], lean, l, 40, tL - 2, f, { kind: "lean", yaw: -Math.PI / 2 }, 2.3),
    ...crowd(BG4, f),
  ]);
  [tB, tS, tL].forEach((t, i) => { (w.platform.glows[i].material as THREE.MeshBasicMaterial).opacity = 0.42 * seg(l, t - 2, t + 8); });
  const zc = -5.0 + 6.6 * tween(l, tB + 2, tS - 2, E.inOutSine) + 1.6 * tween(l, tS + 14, tL - 4, E.inOutSine), mv = Math.abs(zc - (-5.0 + 6.6 * tween(l - 1, tB + 2, tS - 2, E.inOutSine) + 1.6 * tween(l - 1, tS + 14, tL - 4, E.inOutSine)));
  const MK: V3 = [0.9, 0, zc - 1.0];
  poseMike(w, f, { at: MK, yaw: mv > 0.005 ? 0.3 : -1.3, walk: { dist: zc + 5, moving: Math.min(1, mv * 25) }, look: l < tS ? v3(slot[0], 0.9, slot[1]) : l < tL ? v3(under[0], 1.6, under[1]) : v3(lean[0], 1.2, lean[1]), joy: l > tL + 4 });
  lightAt(w, v3(0, 0, zc), { from: v3(6, 9, zc + 6), key: 1.15, fill: 0.95, rimA: 1.3 });
  const cz = zc - 0.4;
  return { cam: look([-2.5, 1.35, cz + 1.0], [1.4, 1.05, cz], 46), bg: DAY, vig: 0.24, labels: [
    { at: v3(BENCHES[0][0], 0.6, BENCHES[0][1] - 0.6), text: "BENCH", color: "#ffb347", k: seg(l, tB, tB + 8) * (1 - seg(l, tS - 6, tS)), dx: -40, dy: -260 },
    { at: v3(BOARD[0], 2.3, BOARD[1] - 0.4), text: "INFO BOARD", color: "#ffd34a", k: seg(l, tS, tS + 8) * (1 - seg(l, tL - 6, tL)), dx: -140, dy: 80 },
    { at: v3(COLUMNS[1][0], 1.9, COLUMNS[1][1]), text: "A PLACE TO LEAN", color: "#ffb347", k: seg(l, tL, tL + 8), dx: -120, dy: -150 },
  ], pills: [TOP(l, "PEOPLE LIKE USEFUL SPOTS", "#ffb347", AT(403, 3), 9999, 30)] };
};

// 5 · PERSONAL SPACE. A bird's-eye drift over a moderately busy platform: soft cyan halos (of different sizes: no fixed
// distance) appear around each person, and two newcomers pick the gaps between strangers.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pax", "platform"]); w.platform.canopy.visible = false; w.platform.sensors.visible = false;
  const tS = AT(570, 4), tN = AT(589, 4), poses = crowd(C5.slice(0, 9), f);
  const a = C5[9], b = C5[10];
  poses.push(walker([-1.6, -7.6], [a.x, a.z], l, 14, tS + 6, f, { kind: a.kind, yaw: a.yaw }, 0.7), walker([-1.4, 7.8], [b.x, b.z], l, 26, tN + 4, f, { kind: b.kind, yaw: b.yaw }, 1.9));
  putPax(w, poses);
  const hk = (i: number) => seg(l, tS - 4 + i * 0.8, tS + 4 + i * 0.8) * (1.15 + 0.3 * hash(i, 5) - 0.15);
  w.platform.halos.set(poses.map((p, i) => ({ x: p.x, z: p.z, s: i < 9 ? hk(i) : seg(l, (i === 9 ? tS + 6 : tN + 4), (i === 9 ? tS + 12 : tN + 10)) * 1.1 })));
  poseMike(w, f, { at: [-1.7, 0, 0.4], yaw: 1.2, look: v3(0.5, 0.5, 0) });
  lightAt(w, v3(0, 0, 0), { from: v3(6, 10, 7), key: 1.15, fill: 0.95, rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: TOPDOWN(-0.3 + 0.4 * t, 0.2 - 0.6 * t, 14.2), bg: DAY, vig: 0.22, labels: [
    { at: v3(b.x, 0.1, b.z), text: "A NEWCOMER PICKS A GAP", color: "#7fe7ff", k: seg(l, tN + 6, tN + 14), dx: -30, dy: -170 },
  ], pills: [TOP(l, "A LITTLE SPACE FROM STRANGERS", "#7fe7ff", AT(563, 4), 9999, 28)] };
};

// 6 · TWO COMPETING INFLUENCES. Mike studies a miniature map of the platform on a table; the camera dives in until the
// map fills the frame: amber glows on the useful spots, cyan halos around the dots, and the dots settle into a pattern.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "room", "schemA", "sparkles"]); w.room.model.visible = false;
  const R = w.room, S = w.schemA, sc = 0.15; placeSchem(S, v3(0.15, R.TOP + 0.004, 0.05), sc, 0, Math.PI / 2);
  const tI = AT(642, 5), tP = AT(672, 5), tM = AT(699, 5);
  S.glows.forEach((g, i) => { (g.material as THREE.MeshBasicMaterial).opacity = 0.5 * seg(l, tI + i * 2, tI + 8 + i * 2); });
  const settle = E.inOutCubic(seg(l, tP - 6, tM + 4));
  const pts = MAP.map((s, i) => { const o = MAP0[i]; return { x: o.x + (s.x - o.x) * settle + 0.08 * Math.sin(f / 6 + i) * (1 - settle), z: o.z + (s.z - o.z) * settle + 0.08 * Math.cos(f / 7 + i) * (1 - settle), s: E.outBack(seg(l, 4 + i, 10 + i)) }; });
  S.obs.set(pts); S.halos.set(pts.map((p, i) => ({ ...p, s: seg(l, tP + i * 0.6, tP + 8 + i * 0.6) * (1.1 + 0.25 * hash(i, 9)) })));
  const MK: V3 = [-0.75, 0, -1.05];
  poseMike(w, f, { at: MK, yaw: 0.25, look: v3(0.1, R.TOP, 0.05), lean: 0.12, joy: l > tM + 6, surprise: 0.4 * seg(l, tP, tP + 5) * (1 - seg(l, tP + 20, tP + 26)) });
  if (l > tM && l < tM + 26) sparkle(w, f, v3(0.15, R.TOP + 0.25, 0.05), 0.5, 10, 6, 0.25);
  w.key.color.set("#fff1dc"); lightAt(w, v3(0, R.TOP, 0), { from: v3(3, 7, 5), key: 1.05, fill: 0.85, rimA: 1.4 });
  const t = tween(l, 18, tP + 6, E.inOutCubic), p = v3(0.6, 1.75, 2.9).lerp(v3(0.15, R.TOP + 2.05, 0.08), t), c = v3(-0.15, 0.9, -0.35).lerp(v3(0.15, R.TOP, 0.05), t);
  const g1 = sPt(S, BOARD[0] - 1.0, BOARD[1], 0.05), h1 = sPt(S, pts[5].x, pts[5].z, 0.05);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46, 90 * t), bg: STUDIO, vig: 0.3, labels: [
    { at: g1, text: "USEFUL SPOTS", color: "#ffb347", k: seg(l, tI + 4, tI + 12), dx: 150, dy: -190 },
    { at: h1, text: "PERSONAL SPACE", color: "#7fe7ff", k: seg(l, tP + 10, tP + 18), dx: -110, dy: 170 },
  ], pills: [TOP(l, "PULL + PUSH = A PATTERN", "#ffd34a", AT(699, 5), 9999, 30)] };
};

// 7 · PHYSICS OF PARTICLES. A sideways slide from the platform map (dots with halos) to a glass chamber of particles that
// keep a little distance from one another; a pull-back shows the two side by side. A metaphor, not a force on people.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "room", "chamber", "schemB", "sparkles"]); w.room.table.visible = false; w.room.model.visible = false;
  const C = w.chamber; C.root.position.set(-1.65, 0, -0.2); C.root.updateMatrixWorld(true);
  C.parts.forEach((m, i) => { const s = C.seeds[i], wv = s[6]; m.position.set(s[0] + 0.1 * Math.sin(f * 0.06 * wv + s[3]), C.Y + s[1] + 0.1 * Math.sin(f * 0.053 * wv + s[4]), s[2] + 0.1 * Math.sin(f * 0.067 * wv + s[5])); C.halos[i].position.copy(m.position);
    (C.halos[i].material as THREE.MeshBasicMaterial).opacity = 0.5 * seg(l, AT(841, 6) - 4, AT(841, 6) + 6); });
  const S = w.schemB; placeSchem(S, v3(1.1, 1.4, -0.2), 0.15, UPRIGHT, 0);
  S.obs.set(dots(BOARD7, (i) => E.outBack(seg(l, 2 + i, 8 + i)))); S.halos.set(dots(BOARD7, (i) => seg(l, 14 + i, 22 + i) * (1.1 + 0.25 * hash(i, 3))));
  const tS = AT(783, 6), tI = AT(841, 6);
  poseMike(w, f, { at: [-0.25, 0, 0.9], yaw: l < tS ? 0.7 : l < 118 ? -0.7 : 0, look: l < tS ? v3(1.1, 1.3, -0.2) : l < 118 ? v3(-1.65, 1.2, -0.2) : v3(0, 1.2, 4), joy: l > tI + 8 });
  if (l > tI && l < tI + 26) sparkle(w, f, v3(-1.65, 1.3, -0.2), 0.6, 10, 7, 0.25);
  w.key.color.set("#eef6ff"); lightAt(w, v3(0, 1, 0), { from: v3(3, 7, 6), key: 1.0, fill: 0.8, rimA: 1.5 });
  const slide = tween(l, tS - 14, tS + 14, E.inOutSine), back = tween(l, 112, len - 2, E.inOutSine);
  const x = 1.1 + (-1.65 - 1.1) * slide, p = v3(x, 1.45, 4.0).lerp(v3(-0.2, 1.55, 7.4), back), c = v3(x, 1.3, -0.2).lerp(v3(-0.2, 1.25, -0.2), back);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: STUDIO, vig: 0.3, labels: [
    { at: v3(1.1, 2.55, -0.2), text: "PEOPLE AS DOTS", color: "#5fe3d0", k: seg(l, 8, 16) * (1 - seg(l, tS - 10, tS - 4)) + seg(l, 124, 132), dx: -40, dy: -60 },
    { at: v3(-1.65, 2.0, -0.2), text: "INTERACTING PARTICLES", color: "#9a9bff", k: seg(l, tI, tI + 8), dx: 0, dy: -90 },
  ], pills: [TOP(l, "BEST FIT: A GIBBS POINT PROCESS", "#9a9bff", AT(750, 6), AT(799, 6) - 2, 28), TOP(l, "A MODEL FROM STATISTICAL PHYSICS", "#7fe7ff", AT(799, 6), 9999, 28)] };
};

// 8 · CROWDS CAN BE MODELLED. Two illustrative maps of the same platform, quiet and busy: teal dots for where people
// waited, gold rings for where the model places them. A parallel dolly; the busy map glows as "even better".
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "room", "schemA", "schemB", "sparkles", "rings"]); w.room.table.visible = false; w.room.model.visible = false;
  const A = w.schemA, B = w.schemB, sc = 0.12; placeSchem(A, v3(-0.74, 1.72, -0.2), sc, UPRIGHT, 0); placeSchem(B, v3(0.74, 1.72, -0.2), sc, UPRIGHT, 0);
  const tM = AT(898, 7), tW = AT(917, 7), tB = AT(975, 7);
  A.obs.set(dots(QUIET[0], (i) => E.outBack(seg(l, 2 + i * 2, 8 + i * 2)))); B.obs.set(dots(BUSY[0], (i) => E.outBack(seg(l, 2 + i * 0.7, 8 + i * 0.7))));
  A.model.set(dots(QUIET[1], (i) => E.outBack(seg(l, tW + i * 2, tW + 6 + i * 2)))); B.model.set(dots(BUSY[1], (i) => E.outBack(seg(l, tW + i * 0.7, tW + 6 + i * 0.7))));
  B.halos.set(dots(BUSY[1], () => 0)); (B.halos.mesh.material as THREE.MeshBasicMaterial).opacity = 0;
  B.glows.forEach((g) => { (g.material as THREE.MeshBasicMaterial).opacity = 0.35 * seg(l, tB, tB + 10); });
  const bc = v3(0.74, 1.72, -0.15);
  ringsAt(w, l, { at: bc, q: new THREE.Quaternion(), starts: [tB, tB + 10], speed: 0.06, life: 26, color: "#ffd34a", opacity: 0.6, max: 1.4 });
  if (l > tB && l < tB + 30) sparkle(w, f, bc.clone().add(v3(0, 0, 0.1)), 0.9, 12, 8, 0.3);
  poseMike(w, f, { at: [0, 0, 0.25], yaw: l < tB ? -0.4 : 0.4, look: l < tB ? v3(-0.74, 1.7, -0.2) : bc, joy: l > tB + 4 });
  w.key.color.set("#eef6ff"); lightAt(w, v3(0, 1, 0), { from: v3(3, 7, 6), key: 1.0, fill: 0.8, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), x = -0.35 + 0.7 * t;
  const top = (S: Schematic) => sPt(S, -0.6, PLAT.z0, 0.02);
  return { cam: look([x, 1.75, 4.6], [x * 0.6, 1.55, -0.2], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: top(A), text: "QUIET", color: "#5fe3d0", k: seg(l, 4, 12), dx: 0, dy: 40 },
    { at: top(B), text: "BUSY", color: "#ffd34a", k: seg(l, 6, 14), dx: 0, dy: 40 },
  ], pills: [{ x: 0.3, y: 0.305, text: "TEAL = OBSERVED", color: "#5fe3d0", k: seg(l, tM, tM + 8), px: 22 }, { x: 0.7, y: 0.305, text: "GOLD = MODEL", color: "#ffd34a", k: seg(l, tW, tW + 8), px: 22 }, TOP(l, "IT MATCHED TYPICAL PATTERNS", "#5fe3d0", AT(898, 7), tB - 2, 28), TOP(l, "EVEN BETTER WHEN BUSIER", "#ffd34a", tB, 9999, 30)] };
};

// 9 · SMARTER PUBLIC SPACES. Mike studies a small architectural model of a station: clear walkways and seating options.
// A gentle orbit. A possible use of such models, not a tested design.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "room", "sparkles"]);
  const R = w.room, MK: V3 = [-1.25, R.TOP, 0.2]; R.model.rotation.y = Math.PI; R.model.scale.setScalar(0.8);
  poseMike(w, f, { at: MK, scale: 0.6, yaw: 1.9, look: v3(0, R.TOP + 0.1, 0), lean: 0.1, joy: l > AT(1089, 8) });
  if (l > AT(1089, 8) && l < AT(1089, 8) + 26) sparkle(w, f, v3(0, R.TOP + 0.3, 0), 0.6, 10, 9, 0.25);
  w.key.color.set("#fff1dc"); lightAt(w, v3(0, R.TOP, 0), { from: v3(3, 7, 5), key: 1.05, fill: 0.85, rimA: 1.4 });
  const a = -0.4 + 0.6 * tween(l, 0, len, E.inOutSine), Rr = 3.6;
  return { cam: look([-0.25 + Math.sin(a) * Rr, 2.5, Math.cos(a) * Rr], [-0.25, 0.85, 0], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: v3(0.2, R.TOP + 0.08, 0.1), text: "CLEAR WALKWAYS", color: "#7fe7ff", k: seg(l, AT(1056, 8), AT(1056, 8) + 8), dx: 80, dy: 210 },
    { at: v3(0.08, R.TOP + 0.09, 0.02), text: "SEATING OPTIONS", color: "#ffb347", k: seg(l, AT(1080, 8), AT(1080, 8) + 8), dx: -60, dy: -230 },
  ], pills: [TOP(l, "A POSSIBLE USE", "#5fe39a", AT(1050, 8), 9999, 32)] };
};

// 10 · WHERE WOULD YOU STAND? Golden evening light: a train glides in beyond the platform edge, passengers wait in
// different spots, a gold ring marks an empty one ("you?"); Mike waves beside a bench. A cinematic pull-back.
const M10: V3 = [0.85, 0, 6.35];
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pax", "platform", "train", "sparkles", "rings"]);
  putPax(w, [...crowd(C10, f), { x: BENCHES[1][0] + 0.02, z: BENCHES[1][1] - 0.62, yaw: -Math.PI / 2, kind: "sit", f, phase: 4 }]);
  const tr = w.train; tr.rotation.y = Math.PI; tr.position.set(-5.4, 0, -5 - 72 * (1 - E.outCubic(seg(l, 0, 80)))); tr.updateMatrixWorld(true);
  const tN = AT(1159, 9), tS = AT(1184, 9), tF = AT(1208, 9), ball = ballAt(f, M10);
  const wv = tween(l, tF - 4, tF + 6, E.outBack) * (1 - tween(l, len - 22, len - 8, E.inOutSine));
  poseMike(w, f, { at: M10, yaw: l < tN ? 0.2 : l < tF - 4 ? -1.0 : -0.5, look: l < tN ? v3(-0.3, 1.0, 12) : l < tF - 4 ? v3(-0.6, 0.8, 2.6) : v3(-1.0, 1.4, 12), joy: l > tS,
    arms: wv > 0 ? { right: { target: wave(ball, l, 1.4), weight: wv } } : {} });
  const spot = v3(-0.55, 0.04, 2.7);
  ringsAt(w, l, { at: spot, starts: [tS, tS + 12, tS + 24, tS + 36], speed: 0.03, life: 30, color: "#ffd34a", opacity: 0.8, max: 0.8 });
  if (l > tS && l < tS + 30) sparkle(w, f, spot.clone().add(v3(0, 0.4, 0)), 0.4, 8, 10, 0.25);
  w.key.color.set("#ffcf90"); lightAt(w, v3(0, 0, 3), { from: v3(-7, 6, 9), key: 1.25, fill: 0.85, rimA: 1.6 });
  fogAt(w, "#f2d6b0", 30, 120);
  const t = tween(l, 8, len - 4, E.inOutCubic), p = v3(-0.4, 1.15, 9.4).lerp(v3(-1.9, 3.2, 15.2), t), c = v3(0.75, 0.75, 6.0).lerp(v3(-0.7, 0.9, 0.5), t);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: GOLD, vig: 0.24, labels: [
    { at: spot, text: "YOU?", color: "#ffd34a", k: seg(l, tS, tS + 8), dx: 0, dy: -160 },
  ], pills: [TOP(l, "NOTICE WHERE PEOPLE STAND", "#ffd34a", AT(1159, 9), 9999, 30)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = waitScore(), MUSIC = filmAudio(SCORE, N / FPS);
// soft, non-diegetic accents only
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 19, kind: "chime", variant: "sparkle", label: "math" },
  { frame: 145, kind: "pop", label: "anonymous sensors" },
  { frame: 290, kind: "pop", label: "snapshot" },
  { frame: 361, kind: "chime", variant: "glint", label: "a dot" },
  { frame: 450, kind: "pop", label: "bench" },
  { frame: 570, kind: "chime", variant: "glint", label: "personal space" },
  { frame: 642, kind: "whoosh", variant: "soft", label: "into the map" },
  { frame: 783, kind: "chime", variant: "sparkle", label: "statistical physics" },
  { frame: 975, kind: "chime", variant: "sparkle", label: "even better" },
  { frame: 1208, kind: "pop", label: "wave" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const wait: Film = {
  meta: { title: "The Hidden Physics of Waiting!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 330,
    score: { tempo: BPM, form: "pattern study dots attract space two physics busy design finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
