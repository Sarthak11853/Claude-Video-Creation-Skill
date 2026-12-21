// DINOSAURS FOUND "HOLDING HANDS" AFTER 200 MILLION YEARS?! A ~42 s vertical (9:16) 3D cartoon explainer about the
// Plateosaurus pair from the Gruhalde clay pit in Frick, Switzerland (Current Biology, December 2026), narrated.
//
// Story in three sentences:
//   Setup:          in a clay trench Mike finds two fossil skeletons lying across each other, one forelimb over the
//                   other's body with the fingers close together; they come from Frick, in northern Switzerland.
//   Transformation: two ~6 m plant-eating Plateosaurus, likely trapped in mud more than 200 million years ago, buried
//                   and dug up again: "Romeo & Juliet" (nicknames; sexes unknown); with them, over thirty small
//                   reptiles, among them two new pterosaur species told apart by their teeth.
//   Payoff:         pterosaurs are flying reptiles, not dinosaurs; together they reveal a lost Late Triassic world,
//                   which Mike sees as a museum diorama before he waves beside the fossil pair.
// The token: the fossil slab with its two close-set hands (1, 5, 10).
//
// Honesty: every CGI shot is labelled an ARTIST'S IMPRESSION; the arms overlap but are not clasped (pills say so);
// the sexes are unknown; no species names, counts per group or anatomy of the new species are shown (the pterosaurs
// are illustrative); the mud trap is the leading explanation, shown without injury.
//
// Clock: the narration (Kokoro, voice af_heart; films/dino/narration.json, baked in dinoVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./dinoVoice";
import { dinoScore } from "./dinoScore";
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
import { buildWorld, showOnly, quarryH, landH, mapAt, MUD, DIO_S, type World, type Plateo, type PlateoPose, type Ptero } from "./dinoWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 74 * BEAT;                                                             // the voice (1253) up to the beat: 1258
const CUTS = [0, 10, 16, 24, 32, 40, 46, 53, 59, 65].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["200 MILLION YEARS LATER!", "FRICK, SWITZERLAND", "MEET PLATEOSAURUS", "A PREHISTORIC MUD TRAP", "ROMEO & JULIET", "30+ SMALL REPTILES", "TWO NEW SPECIES", "FLYING REPTILES ≠ DINOSAURS", "A LOST ECOSYSTEM", "WHAT ELSE IS BURIED?"];
const TITLE_ACCENT = ["#ffb347", "#ff6a6a", "#5fe39a", "#ffb347", "#ff8fb0", "#5fe39a", "#7fe7ff", "#ffb347", "#ffd34a", "#ffd34a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers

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
const NOTE = ["ARTIST'S IMPRESSION · NOT REAL FOOTAGE", "ARTIST'S IMPRESSION · STYLISED MAP", "ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION · A RECONSTRUCTION", "ARTIST'S IMPRESSION",
  "ARTIST'S IMPRESSION", "ILLUSTRATIVE · NOT EXACT SPECIES ANATOMY", "ILLUSTRATIVE · NOT EXACT SPECIES ANATOMY", "ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#7fe7ff", k: seg(l, 4, 10), px: 22 });
const DAY: Sky = SPACE;
const MAPBG: Sky = { top: "#24415e", mid: "#355d7e", low: "#22405c" };
const TRI: Sky = { top: "#f0b27a", mid: "#f6d7a8", low: "#ecd2ac" };
const TRI2: Sky = { top: "#d98a5c", mid: "#efbe8a", low: "#e6c49a" };
const LAB: Sky = { top: "#cfdde6", mid: "#d8e3ea", low: "#b9c6cf" };
const STUDIO: Sky = { top: "#1c1430", mid: "#2c1f42", low: "#1a1228" };
const MUSEUM: Sky = { top: "#0b1a1e", mid: "#12282e", low: "#091416" };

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
/** the diorama clips the miniature floodplain to its box; elsewhere the planes clip nothing */
const CLIP = { on: false, planes: [new THREE.Plane(v3(0, 0, -1), 1e6), new THREE.Plane(v3(0, 0, 1), 1e6), new THREE.Plane(v3(1, 0, 0), 1e6), new THREE.Plane(v3(-1, 0, 0), 1e6)] };
const BOX: [number, number, number, number] = [-3.26, 7.55, 2.73, 2.73];
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "dinoWorld", (e) => { const W0 = buildWorld(e, st.renderer);
    W0.land.root.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const x of Array.isArray(m) ? m : [m]) x.clippingPlanes = CLIP.planes; }); return W0; });
  st.renderer.localClippingEnabled = true;
  const cam = memo(env, "dinoCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const P = w.props;
  for (const o of [w.plateoA.root, w.plateoB.root, w.slab.root, w.quarry.root, w.map.root, w.land.root, w.lab.root, w.jaws.root, w.ptA.root, w.ptB.root, w.ptC.root, w.holoA.root, w.holoB.root,
    w.museum.root, w.studio, P.magnifier]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); }
  w.jaws.a.rotation.set(0, 0, 0); w.jaws.b.rotation.set(0, 0, 0); w.map.pin.position.copy(w.map.pinAt);
  for (const L of w.slab.layers) { L.visible = false; L.scale.set(1, 1, 1); }
  CLIP.on = false;
  w.key.color.set("#ffe2b0"); w.fog.near = 200; w.fog.far = 400; w.fog.color.set("#e8c9a0");
  for (const m of P.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  for (let k = 0; k < 48; k++) P.dots.setMatrixAt(k, new THREE.Matrix4().makeScale(0, 0, 0));
  const out = fn(w, f, local, cam, len);
  const [zf, zb, xl, xr] = BOX, big = 1e6;
  CLIP.planes[0].constant = CLIP.on ? w.museum.dioFloor.z * 0 + zf : big; CLIP.planes[1].constant = CLIP.on ? zb : big;
  CLIP.planes[2].constant = CLIP.on ? xl : big; CLIP.planes[3].constant = CLIP.on ? xr : big;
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
const putDino = (P: Plateo, f: number, p: THREE.Vector3, yaw: number, s: number, o: PlateoPose = {}) => { P.root.visible = true; P.root.position.copy(p); P.root.rotation.set(0, yaw, 0); P.root.scale.setScalar(s); P.set(f, o); };
const fly = (Pt: Ptero, f: number, p: THREE.Vector3, yaw: number, s: number, bank: number, o: { flap?: number; rate?: number; phase?: number } = {}) => {
  Pt.root.visible = true; Pt.root.position.copy(p); Pt.root.rotation.set(bank, yaw, 0, "YXZ"); Pt.root.scale.setScalar(s); Pt.set(f, o); Pt.root.updateMatrixWorld(true); };
/** the magnifier held from Mike's ball toward a lens point, lens facing up; returns the grip */
const holdLens = (w: World, ball: THREE.Vector3, lens: THREE.Vector3, sc: number, k: number) => {
  const mg = w.props.magnifier, dir = lens.clone().sub(ball).normalize(), z = v3(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize(), x = new THREE.Vector3().crossVectors(dir, z);
  mg.visible = k > 0.001; mg.position.copy(lens).addScaledVector(dir, -0.42 * sc); mg.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, dir, z)); mg.scale.setScalar(Math.max(0.001, sc * k));
  return mg.position.clone().addScaledVector(dir, 0.06 * sc);
};
const slabTips = (w: World) => { const S = w.slab; S.root.updateMatrixWorld(true); const a = S.root.localToWorld(S.tipR.clone()), b = S.root.localToWorld(S.tipJ.clone()); return { a, b, mid: a.clone().lerp(b, 0.5) }; };
const fogAt = (w: World, color: string, near: number, far: number) => { w.fog.color.set(color); w.fog.near = near; w.fog.far = far; };
const C_L = v3(4, 0, -1.5);
const dio = (w: World, p: THREE.Vector3) => w.museum.dioFloor.clone().add(p.clone().sub(C_L).multiplyScalar(DIO_S));
/** the floodplain in miniature inside the museum diorama, clipped to its box */
const diorama = (w: World, f: number, l: number) => {
  const L = w.land; L.root.visible = true; L.root.position.copy(dio(w, v3(0, 0, 0))); L.root.scale.setScalar(DIO_S); L.root.updateMatrixWorld(true); CLIP.on = true;
  putDino(w.plateoA, f, dio(w, v3(-1 + 0.03 * l, landH(-1, 9), 9)), 0, 3.0 * DIO_S, { walk: 1 });
  putDino(w.plateoB, f, dio(w, v3(10, landH(10, 5), 5)), 2.6, 3.0 * DIO_S, { browse: 0.7 });
  fly(w.ptA, f, dio(w, v3(1 + 0.04 * l, 14, -2)), 0.2, DIO_S * 6, 0.1, { flap: 0.4, rate: 0.3 });
  fly(w.ptB, f, dio(w, v3(12 - 0.03 * l, 18, -12)), Math.PI - 0.2, DIO_S * 6, -0.1, { flap: 0.3, rate: 0.28, phase: 2 });
};

// 1 · 200 MILLION YEARS LATER! In a clay trench lie two fossil skeletons, overlapping; Mike gasps and points at their
// forelimbs, whose fingers lie close together (no grasp). Fast push in to the hands.
const M1: V3 = [1.35, quarryH(1.35, -2.75), -2.75];
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "hat", "quarry", "slab", "sparkles", "rings"]);
  w.slab.root.position.set(0, -0.45, 0);
  const { mid } = slabTips(w), gasp = seg(l, AT(44, 0), AT(50, 0)), pt = tween(l, AT(77, 0), AT(86, 0), E.outBack), ball = ballAt(f, M1);
  poseMike(w, f, { at: M1, yaw: -0.25, look: mid, surprise: 0.6 * gasp * (1 - seg(l, AT(118, 0), AT(130, 0))), lean: 0.12 * pt, joy: l > AT(137, 0),
    arms: { right: { target: reach(ball, mid, 0.6), weight: pt }, left: { target: ball.clone().add(v3(-0.28, 0.3, 0.15)), weight: gasp * (1 - pt) } } });
  if (l > AT(137, 0)) sparkle(w, f, mid.clone().add(v3(0, 0.15, 0)), 0.35, 10, 1, 0.3);
  ringsAt(w, l, { at: mid.clone().add(v3(0, 0.03, 0)), starts: [AT(137, 0), AT(137, 0) + 9, AT(146, 0) + 6], speed: 0.018, life: 26, color: "#ffd36a", opacity: 0.65, max: 0.5 });
  lightAt(w, v3(0, 0, 0.5), { from: v3(5, 8, 6), key: 1.15, fill: 1.0, rimA: 1.1 });
  fogAt(w, "#d8e8f2", 40, 140);
  const t = tween(l, 10, len - 8, E.inOutCubic), p0 = v3(0.4, 3.6, 7.6), p1 = mid.clone().add(v3(0.25, 1.5, 1.6)), c0 = v3(-0.4, -0.1, 0.5);
  return { cam: look(p0.lerp(p1, t).toArray() as V3, c0.lerp(mid, t).toArray() as V3, 46), bg: DAY, vig: 0.24, pills: [TOP(l, "ARMS OVERLAPPING · NOT CLASPED", "#ffd34a", AT(89, 0), 9999, 30)] };
};

// 2 · FRICK, SWITZERLAND. Mike in a field hat on the rim of today's clay pit; crane down to the trench; then a stylised
// map of Switzerland where a pin drops in the north.
const M2: V3 = [-1.6, 0, 14.5];
const s2: ShotFn = (w, f, l, cam, len) => {
  const cut = AT(224, 1) - 6;
  if (l < cut) {
    showOnly(w, ["mike", "hat", "quarry", "slab"]);
    w.slab.root.position.set(0, -0.45, 0);
    const at: V3 = [M2[0], quarryH(M2[0], M2[2]), M2[2]];
    poseMike(w, f, { at, yaw: 2.6, look: v3(0, 0, 0), lean: 0.1, joy: l > AT(210, 1) });
    lightAt(w, v3(0, 1, 6), { from: v3(8, 12, 14), key: 1.1, fill: 1.0, rimA: 1.0 });
    fogAt(w, "#d8e8f2", 40, 140);
    const t = tween(l, 0, cut, E.inOutSine), p = v3(3.2, 8.6, 21).lerp(v3(1.6, 6.2, 18.6), t), c = v3(-0.8, 3.6, 11).lerp(v3(-0.2, 0.6, 3), t);
    return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: DAY, vig: 0.22, pills: [TOP(l, "A CLAY PIT, TODAY", "#ffd34a", AT(204, 1), 9999, 30)] };
  }
  showOnly(w, ["mike", "map", "sparkles", "rings"]);
  const u = l - cut, Mp = w.map, drop = tween(u, 3, 13, E.outBounce);
  Mp.pin.position.copy(Mp.pinAt).add(v3(0, 1.6 * (1 - drop), 0)); Mp.root.updateMatrixWorld(true);
  ringsAt(w, u, { at: Mp.pinAt.clone().add(v3(0, 0.01, 0)), starts: [13, 25, 37], speed: 0.012, life: 24, color: "#ffd34a", opacity: 0.8, max: 0.4 });
  const head = Mp.pinAt.clone().add(v3(0, 0.38, 0)); if (u > 12) sparkle(w, f, head, 0.18, 8, 3, 0.14);
  const ma = mapAt(7.45, 46.95, 0.12), ms = 0.3, ball = ballAt(f, [ma.x, ma.y, ma.z], false, ms);
  poseMike(w, f, { at: [ma.x, ma.y, ma.z], scale: ms, yaw: 0.9, look: head, joy: u > 14, arms: { right: { target: reach(ball, head, 0.55 * ms), weight: tween(u, 10, 16, E.outBack) } } });
  lightAt(w, v3(0, 0, 0), { from: v3(3, 7, 5), key: 1.05, fill: 0.95, rimA: 1.0 });
  const t = tween(u, 0, len - cut, E.inOutSine), p = v3(0.3, 4.3, 3.6).lerp(Mp.pinAt.clone().add(v3(0.35, 2.3, 2.1)), t), c = v3(0.1, 0, -0.1).lerp(Mp.pinAt.clone().add(v3(0, -0.05, 0.1)), t);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: MAPBG, vig: 0.3, labels: [{ at: head, text: "FRICK", color: "#ff6a6a", k: seg(u, 14, 22), dx: 150, dy: -90 }],
    pills: [TOP(l, "NORTHERN SWITZERLAND", "#5fe39a", AT(238, 1) - 4, 9999, 30)] };
};

// 3 · MEET PLATEOSAURUS. Two Plateosaurus on two legs: one browses ferns, one walks past; Mike watches from a safe
// distance. Side tracking shot.
const DA3 = v3(-1.5, 0, -0.9), M3: V3 = [1.6, 0, 1.0];
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "plateoA", "plateoB", "land", "sparkles"]);
  putDino(w.plateoA, f, DA3, -0.15, 0.75, { browse: 0.55 + 0.35 * Math.sin(l / 21) });
  const yb = 0.12, pb = v3(-7.2, 0, -2.6).add(v3(Math.cos(yb), 0, -Math.sin(yb)).multiplyScalar(0.024 * l));
  putDino(w.plateoB, f, pb, yb, 0.75, { walk: 1, look: 0.15 });
  const headA = wp(w.plateoA.head);
  poseMike(w, f, { at: [M3[0], landH(M3[0], M3[2]), M3[2]], yaw: -0.9, look: headA, surprise: 0.3 * seg(l, AT(287, 2), AT(293, 2)) * (1 - seg(l, AT(320, 2), AT(330, 2))), joy: l > AT(363, 2) });
  lightAt(w, v3(0, 1.5, -1), { from: v3(-5, 9, 8), key: 1.2, fill: 0.9, rimA: 1.3 });
  fogAt(w, "#ecd2ac", 26, 120);
  const t = tween(l, 0, len, E.inOutSine), x = -1.4 + 2.2 * t;
  return { cam: look([x, 3.0, 7.4], [x * 0.4 - 0.3, 1.05, -1.0], 46), bg: TRI, vig: 0.24, labels: [
    { at: headA.clone().add(v3(0, 0.15, 0)), text: "PLATEOSAURUS", color: "#5fe39a", k: seg(l, AT(287, 2), AT(287, 2) + 8), dx: -180, dy: -170 },
  ], pills: [TOP(l, "LATE TRIASSIC · ON TWO LEGS", "#ffd34a", 6, AT(339, 2) - 4, 30), TOP(l, "~6 m LONG · PLANT-EATER", "#5fe39a", AT(339, 2), 9999, 32)] };
};

// 4 · A PREHISTORIC MUD TRAP. The two dinosaurs stand sunk to their bellies in a sticky mud basin and struggle mildly;
// ripples spread. Slow pan across the basin. A reconstruction: no injury.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["plateoA", "plateoB", "land", "rings"]);
  const A = MUD.clone().add(v3(-1.2, -1.55, 0.5)), B = MUD.clone().add(v3(1.3, -1.65, -0.8)); w.land.mudMat.color.set("#3a2416");
  putDino(w.plateoA, f, A, 0.4, 0.75, { struggle: 0.55 });
  putDino(w.plateoB, f, B, 2.5, 0.75, { struggle: 0.45 });
  ringsAt(w, l, { at: MUD.clone().add(v3(-0.4, -0.07, 0.1)), starts: [6, 30, 54, 78, 102], speed: 0.04, life: 44, color: "#e8c8a0", opacity: 0.35, max: 2.4 });
  lightAt(w, MUD, { from: MUD.clone().add(v3(-7, 6, 7)), key: 1.05, fill: 0.85, rimA: 1.4 });
  w.key.color.set("#ffd2a0"); fogAt(w, "#e6c49a", 24, 110);
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look(MUD.clone().add(v3(-3.0 + 3.4 * t, 4.2, 7.4)).toArray() as V3, MUD.clone().add(v3(-0.8 + 1.4 * t, -0.2, -0.4)).toArray() as V3, 46), bg: TRI2, vig: 0.28,
    pills: [TOP(l, "OVER 200 MILLION YEARS AGO", "#ffd34a", AT(412, 3), AT(489, 3) - 4, 30), TOP(l, "LIKELY TRAPPED IN MUD", "#ffb347", AT(489, 3), 9999, 32)] };
};

// 5 · ROMEO & JULIET. A time-lapse: sediment layers bury the trench, then are dug away again to the fossil slab; Mike
// examines the forelimbs and the close-set fingers with a magnifier. Overhead drift, then close on the hands.
const M5: V3 = [0.6, 0, 2.3];
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "hat", "magnifier", "quarry", "slab", "sparkles", "rings"]);
  w.slab.root.position.set(0, -0.45, 0);
  const n = w.slab.layers.length;
  w.slab.layers.forEach((L, i) => { const up = seg(l, 1 + i * 2, 3 + i * 2), off = seg(l, 15 + (n - 1 - i) * 3, 18 + (n - 1 - i) * 3), s = up * (1 - off); L.visible = s > 0.002; L.scale.y = Math.max(0.002, s); });
  const { mid } = slabTips(w), S = w.slab, sk = (p: THREE.Vector3) => S.root.localToWorld(p.clone());
  const tl = 1 - seg(l, 34, 40), flick = 1 - tl * 0.35 * (0.5 + 0.5 * Math.sin(l * 1.3));
  const lensK = tween(l, 40, 52, E.outBack), ms = 1.15, ball = ballAt(f, M5, false, ms), lens = mid.clone().add(v3(0.02, 0.3, 0.05)), grip = holdLens(w, ball, lens, 1.45, lensK);
  poseMike(w, f, { at: M5, scale: ms, yaw: Math.PI * 1.2, look: mid, lean: 0.25 * lensK, joy: l > AT(606, 4) && l < AT(629, 4),
    arms: { right: { target: grip, weight: lensK } } });
  if (l > 40 && l < 46) sparkle(w, f, mid.clone().add(v3(0, 0.1, 0)), 0.4, 8, 5, 0.25);
  ringsAt(w, l, { at: mid.clone().add(v3(0, 0.03, 0)), starts: [AT(584, 4), AT(606, 4)], speed: 0.016, life: 24, color: "#ff8fb0", opacity: 0.55, max: 0.45 });
  lightAt(w, v3(0, 0, 0.5), { from: v3(5, 8, 6), key: 1.15 * flick, fill: 1.0, rimA: 1.1 });
  fogAt(w, "#d8e8f2", 40, 140);
  const t = tween(l, 0, len - 6, E.inOutSine), p = v3(0.2, 8.6, 4.2).lerp(mid.clone().add(v3(-0.3, 2.8, 3.2)), t), c = v3(0, -0.2, 0.15).lerp(mid.clone().add(v3(0.35, -0.35, 0.6)), t);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: DAY, vig: 0.24, labels: [
    { at: sk(S.chestR), text: "ROMEO", color: "#ff8fb0", k: seg(l, AT(584, 4), AT(584, 4) + 8), dx: -60, dy: -150 },
    { at: sk(S.chestJ), text: "JULIET", color: "#c9a0ff", k: seg(l, AT(606, 4), AT(606, 4) + 8), dx: 80, dy: 130 },
  ], pills: [TOP(l, "TIME-LAPSE · BURIED, THEN DUG UP", "#ffd34a", 2, 36, 28), TOP(l, "NICKNAMES ONLY · SEXES UNKNOWN", "#ff8fb0", AT(629, 4), 9999, 28)] };
};

// 6 · 30+ SMALL REPTILES. At a palaeontology bench, trays of sediment blocks hold small fragments (jaws, a wing bone,
// leg bones, vertebrae); Mike, standing on the bench, holds a magnifier over one tiny jaw. A slow macro dolly.
const M6: V3 = [-1.12, 0.66, 0.13];
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "magnifier", "sparkles"]);
  const focus = w.lab.focus.clone();
  const ms = 0.45, ball = ballAt(f, M6, false, ms), lensK = tween(l, AT(715, 5) - 6, AT(715, 5) + 6, E.outBack), grip = holdLens(w, ball, focus.clone().add(v3(0, 0.13, 0.02)), 0.6, lensK);
  poseMike(w, f, { at: M6, scale: ms, yaw: -Math.PI / 2 + 0.35, look: focus, joy: l > AT(751, 5), surprise: 0.3 * seg(l, AT(738, 5), AT(744, 5)), arms: { right: { target: grip, weight: lensK } } });
  if (l > AT(751, 5)) sparkle(w, f, focus.clone().add(v3(0, 0.08, 0)), 0.18, 8, 7, 0.12);
  w.key.color.set("#ffffff"); lightAt(w, v3(-0.8, 0.8, -0.3), { from: v3(2, 6, 5), key: 1.0, fill: 1.2, rimA: 0.9 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(-2.05, 1.5, 1.9).lerp(v3(-1.9, 1.3, 1.45), t), c = v3(-1.3, 0.6, -0.2).lerp(v3(-1.35, 0.68, -0.2), t);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: LAB, vig: 0.2, exposure: 0.95, labels: [
    { at: focus, text: "A TINY JAW", color: "#ffd34a", k: seg(l, AT(726, 5), AT(726, 5) + 8), dx: 150, dy: -230 },
  ], pills: [TOP(l, "PTEROSAURS & TUATARA RELATIVES", "#5fe39a", AT(751, 5), 9999, 28)] };
};

// 7 · TWO NEW SPECIES. Two stylised jaw fragments with clearly different teeth on two projectors; a macro slide from
// one to the other, then a pull back as two illustrative pterosaur holograms rise above them.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["jaws", "studio", "holoA", "holoB", "sparkles"]);
  const J = w.jaws; J.a.rotation.y = 0.25 * Math.sin(l / 40); J.b.rotation.y = -0.25 * Math.sin(l / 40 + 1);
  const k = tween(l, AT(876, 6) - 10, AT(876, 6) + 2, E.outBack);
  for (const [H, x, yaw, ph] of [[w.holoA, -0.95, -Math.PI / 2 + 0.5, 0], [w.holoB, 0.95, -Math.PI / 2 - 0.5, 1.7]] as [Ptero, number, number, number][]) {
    fly(H, f, v3(x, 1.95 + 0.06 * Math.sin(l / 12 + ph), 0.1), yaw, Math.max(0.001, 1.45 * k), 0.15, { flap: 0.55, rate: 0.25, phase: ph }); H.root.visible = k > 0.002; }
  if (k > 0.1 && l < AT(876, 6) + 14) sparkle(w, f, v3(0, 1.9, 0.1), 1.1, 12, 9, 0.25);
  w.key.color.set("#fff0d8"); lightAt(w, v3(0, 1.1, 0), { from: v3(3, 6, 5), key: 1.1, fill: 0.8, rimA: 1.5 });
  const s = tween(l, 0, AT(844, 6), E.inOutSine), b = tween(l, AT(844, 6), len - 4, E.inOutCubic);
  const p = v3(-1.0 + 1.9 * s, 1.4, 1.75).lerp(v3(0, 3.1, 4.9), b), c = v3(-0.95 + 1.9 * s, 1.03, 0).lerp(v3(0, 1.3, 0), b);
  const aT = J.a.localToWorld(v3(0.1, 0.2, 0)), bT = J.b.localToWorld(v3(0.55, 0.3, 0));
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: STUDIO, vig: 0.3, labels: [
    { at: aT, text: "TEETH: TYPE 1", color: "#7fe7ff", k: seg(l, AT(818, 6), AT(818, 6) + 8) * (1 - seg(l, AT(844, 6) - 6, AT(844, 6))), dx: 40, dy: -260 },
    { at: bT, text: "TEETH: TYPE 2", color: "#ffb347", k: seg(l, AT(830, 6), AT(830, 6) + 8) * (1 - seg(l, AT(854, 6) - 6, AT(854, 6))), dx: -40, dy: -260 },
    { at: v3(-0.95, 2.2, 0.1), text: "NEW SPECIES 1", color: "#7fe7ff", k: seg(l, AT(859, 6), AT(859, 6) + 8), dx: 0, dy: -120 },
    { at: v3(0.95, 2.2, 0.1), text: "NEW SPECIES 2", color: "#ffb347", k: seg(l, AT(865, 6), AT(865, 6) + 8), dx: 0, dy: -120 },
  ], pills: [TOP(l, "IDENTIFIED BY THEIR TEETH", "#ffd34a", AT(818, 6) - 6, AT(854, 6) - 4, 30), TOP(l, "TWO NEW PTEROSAUR SPECIES", "#7fe7ff", AT(854, 6), 9999, 30)] };
};

// 8 · FLYING REPTILES ≠ DINOSAURS. Small long-tailed pterosaurs glide over the floodplain on membrane wings while the two
// Plateosaurus walk on their hind legs below. Tilt up from land to sky.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["plateoA", "plateoB", "land", "ptA", "ptB", "ptC"]);
  putDino(w.plateoA, f, v3(-2.6 + 0.026 * l, 0, -1.3), 0, 0.75, { walk: 1 });
  putDino(w.plateoB, f, v3(-6.6 + 0.026 * l, 0, -3.6), 0.05, 0.75, { walk: 1, look: -0.2 });
  fly(w.ptA, f, v3(-2.6 + 0.05 * l, 4.4 + 0.25 * Math.sin(l / 18), 3.4), 0.08, 1.9, 0.12 * Math.sin(l / 25), { flap: 0.32, rate: 0.26 });
  fly(w.ptB, f, v3(-4.2 + 0.05 * l, 5.6 + 0.2 * Math.sin(l / 20 + 1), 0.6), 0.15, 1.7, -0.1, { flap: 0.5, rate: 0.3, phase: 2 });
  fly(w.ptC, f, v3(-0.6 + 0.045 * l, 6.4 + 0.2 * Math.sin(l / 16 + 2), -1.6), -0.05, 1.6, 0.05, { flap: 0.25, rate: 0.24, phase: 4 });
  lightAt(w, v3(0, 3, -1), { from: v3(-5, 10, 8), key: 1.2, fill: 0.95, rimA: 1.3 });
  fogAt(w, "#ecd2ac", 26, 120);
  const tt = tween(l, 10, 62, E.inOutSine);
  const pA = w.ptA.root.position.clone(), hA = wp(w.plateoA.head);
  return { cam: look([0.9 + 0.3 * tt, 2.6 + 0.6 * tt, 10.6], [0.6, 1.0 + 1.9 * tt, -0.5], 46), bg: TRI, vig: 0.24, labels: [
    { at: pA, text: "PTEROSAUR", color: "#ffb347", k: seg(l, AT(913, 7), AT(913, 7) + 8), dx: 60, dy: -170 },
    { at: hA.clone().add(v3(0, 0.2, 0)), text: "DINOSAUR", color: "#5fe39a", k: seg(l, AT(977, 7), AT(977, 7) + 8), dx: 120, dy: -150 },
  ], pills: [TOP(l, "FLYING REPTILES", "#ffb347", AT(933, 7), AT(974, 7) - 4, 32), TOP(l, "PTEROSAURS ARE NOT DINOSAURS", "#5fe39a", AT(974, 7), 9999, 28)] };
};

// 9 · A LOST ECOSYSTEM. In a museum, the whole floodplain sits in miniature in a diorama: dinosaurs, pterosaurs,
// conifers, ferns, small reptiles. The camera starts inside the scene and pulls back to reveal Mike looking in.
const M9: V3 = [-1.1, 0, -2.5];
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "museum", "sparkles"]);
  diorama(w, f, l + 60);
  poseMike(w, f, { at: M9, yaw: Math.PI + 0.4, look: dio(w, v3(1, 2, -1)), joy: l > AT(1078, 8), surprise: 0.3 * seg(l, AT(1052, 8), AT(1058, 8)) });
  if (l > AT(1061, 8)) sparkle(w, f, w.museum.dioFloor.clone().add(v3(0, 0.9, 1.2)), 1.4, 12, 11, 0.25);
  lightAt(w, w.museum.dioFloor, { from: w.museum.dioFloor.clone().add(v3(3, 6, 7)), key: 1.15, fill: 0.9, rimA: 1.1 });
  const t = tween(l, 4, len - 4, E.inOutCubic), p = v3(0.15, 1.3, -2.45).lerp(v3(-0.9, 1.45, 1.6), t), c = v3(0.0, 0.75, -5.2).lerp(v3(-0.2, 0.85, -3.4), t);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: MUSEUM, vig: 0.3, pills: [TOP(l, "LATE TRIASSIC EUROPE", "#ffd34a", AT(1061, 8) - 6, 9999, 32)] };
};

// 10 · WHAT ELSE IS BURIED? Mike waves beside the softly lit fossil slab on its plinth; behind him the diorama glows.
// Pull back; end on Mike and the fossil pair.
const M10: V3 = [-0.6, 0, 0.95];
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "museum", "slab", "sparkles", "rings"]);
  diorama(w, f, l + 160);
  const S = w.slab; S.root.position.copy(w.museum.plinthTop); S.root.scale.setScalar(0.4); S.root.rotation.y = -0.2;
  const { mid } = slabTips(w), ball = ballAt(f, M10), wv = tween(l, AT(1179, 9) - 4, AT(1179, 9) + 6, E.outBack) * (1 - tween(l, len - 20, len - 8, E.inOutSine));
  poseMike(w, f, { at: M10, yaw: 0.45, look: l < AT(1179, 9) - 6 ? mid : v3(0.4, 1.4, 6), joy: l > AT(1155, 9), arms: wv > 0 ? { right: { target: wave(ball, l), weight: wv } } : {} });
  ringsAt(w, l, { at: mid.clone().add(v3(0, 0.02, 0)), starts: [AT(1130, 9), AT(1155, 9)], speed: 0.008, life: 26, color: "#ffd36a", opacity: 0.6, max: 0.22 });
  if (l > AT(1155, 9)) sparkle(w, f, mid.clone().add(v3(0, 0.1, 0)), 0.25, 8, 13, 0.15);
  lightAt(w, v3(0.5, 0.9, 0.3), { from: v3(4, 7, 6), key: 1.1, fill: 0.85, rimA: 1.3 });
  const t = tween(l, 4, len - 6, E.inOutCubic), p = v3(-0.6, 2.5, 3.6).lerp(v3(0.0, 2.85, 5.6), t), c = v3(0.2, 0.5, 0.1).lerp(v3(0.35, 0.8, -0.6), t);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: MUSEUM, vig: 0.3, labels: [
    { at: mid, text: "FINGERS CLOSE · NOT CLASPED", color: "#ffd34a", k: seg(l, AT(1130, 9), AT(1130, 9) + 8) * (1 - seg(l, AT(1179, 9) - 8, AT(1179, 9))), dx: -300, dy: -210 },
  ], pills: [TOP(l, "MORE FOSSILS STILL BURIED", "#ffd34a", AT(1149, 9), 9999, 30)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = dinoScore(), MUSIC = filmAudio(SCORE, N / FPS);
// soft, non-diegetic accents only
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 137, kind: "chime", variant: "sparkle", label: "the hands" },
  { frame: 212, kind: "whoosh", variant: "soft", label: "to the map" },
  { frame: 228, kind: "pop", label: "pin drop" },
  { frame: 287, kind: "chime", variant: "glint", label: "plateosaurus" },
  { frame: 584, kind: "chime", variant: "glint", label: "romeo" },
  { frame: 751, kind: "chime", variant: "sparkle", label: "small reptiles" },
  { frame: 866, kind: "chime", variant: "sparkle", label: "new species" },
  { frame: 1061, kind: "chime", variant: "glint", label: "triassic world" },
  { frame: 1179, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const dino: Film = {
  meta: { title: "Dinosaurs Found Holding Hands After 200 Million Years?!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 620,
    score: { tempo: BPM, form: "mystery frick plateo mud romeo reptiles species pterosaurs wonder finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
