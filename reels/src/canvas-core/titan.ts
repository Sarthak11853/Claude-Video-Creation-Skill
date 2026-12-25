// A MOON WHERE IT RAINS METHANE! A ~43 s vertical (9:16) 3D cartoon explainer about Titan's methane weather cycle,
// narrated. An established science fact (NASA Science, Titan facts; Cassini observations), not a new discovery.
//
// Story in three sentences:
//   Setup:          Mike, under a fictional protective canopy, watches clear drops fall through Titan's orange haze:
//                   rain made of liquid methane, on Saturn's biggest moon.
//   Transformation: at about -179 degrees Celsius, methane and ethane are liquid: they evaporate, form clouds, fall as rain,
//                   flow through channels and pool in lakes and seas, the largest, Kraken Mare, about 1,200 km long.
//   Payoff:         Cassini's radar mapped them through the haze: besides Earth, the only known world with stable
//                   surface liquid. The same cycle, a different liquid.
// The token: the falling drop and its ripples (shots 1, 5, 10) and the dark mirror-like lake (1, 4, 6, 10).
//
// Honesty: every surface and weather image is an ARTIST'S IMPRESSION, not footage; methane itself is clear (the orange
// comes from the haze and the light); the shelter, rover, pod and spacecraft are fictional or illustrative (not a
// replica of Cassini); the polar map and radar map are stylized, not cartographic products; no lightning, no flames, no
// life, no breathable air; Saturn is never shown clearly from the surface; Earth-like only in its cycle, not habitability.
//
// Clock: the narration (Kokoro, voice af_heart; films/titan/narration.json, baked in titanVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./titanVoice";
import { titanScore } from "./titanScore";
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
import { buildWorld, showOnly, surfH, LAKE_Y, type World } from "./titanWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 76 * BEAT;                                                             // the voice (1268) plus the score's button, on the beat: 1292
const CUTS = [0, 7, 14, 21, 27, 35, 42, 51, 59, 67].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["RAIN MADE OF METHANE?!", "MEET TITAN", "COLDER THAN YOU THINK", "LIQUID METHANE", "CLOUDS AND RAIN", "RIVERS AND SEAS", "KRAKEN MARE", "CASSINI FOUND THEM", "EARTH'S STRANGE COUSIN", "ANOTHER KIND OF WEATHER"];
const TITLE_ACCENT = ["#ffb44a", "#ffd34a", "#9fe8ff", "#ffb44a", "#fff0b0", "#ffc070", "#7fe7ff", "#9fe8ff", "#8fd0ff", "#ffd34a"];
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
const TOP = (l: number, text: string, color: string, a = 6, b = 9999, px = 32, y = 0.255): Pill => ({ x: 0.5, y, text, color, k: seg(l, a, a + 8) * (1 - seg(l, b, b + 6)), px });
const NOTE = ["ARTIST'S IMPRESSION · FICTIONAL SHELTER", "ARTIST'S IMPRESSION · NOT TO SCALE", "ARTIST'S IMPRESSION · FICTIONAL ROVER", "ARTIST'S IMPRESSION",
  "CONCEPTUAL DIAGRAM · ARTIST'S IMPRESSION", "A SIMPLIFIED EXAMPLE · NOT REAL GEOGRAPHY", "STYLIZED MAP · NOT A CARTOGRAPHIC PRODUCT", "ILLUSTRATIVE SPACECRAFT · ABSTRACT RADAR MAP",
  "CONCEPTUAL GLOBES · NOT TO SCALE", "ARTIST'S IMPRESSION"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#ffb44a", k: seg(l, 4, 10), px: 22 });
const HAZE: Sky = { top: "#4a2a0e", mid: "#a65e1e", low: "#e6a24c" };
const STUDIO: Sky = { top: "#120a06", mid: "#2a170c", low: "#4a2a14" };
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


// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "titanWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "titanCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const movers: THREE.Object3D[] = [w.titan.root, w.titan.spin, w.titan2.root, w.titan2.spin, w.saturn.root, w.earth.root, w.shelter.root, w.pod.root, w.cycle.root, w.rivers.root, w.map.root, w.craft.root, w.craft.beam, w.radar.root, w.props.drop];
  for (const o of movers) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); }
  w.props.drop.scale.set(1, 1.35, 1);
  w.titan.setHaze(1); w.titan2.setHaze(1); w.shelter.wheels.visible = false; (w.shelter.beam.material as THREE.MeshBasicMaterial).opacity = 0; (w.craft.beam.material as THREE.MeshBasicMaterial).opacity = 0;
  (w.map.krakenEdge.material as THREE.MeshBasicMaterial).opacity = 0; w.map.scale.visible = false; w.radar.reveal(1);
  w.cycle.set(f, 0, 0, 0, 0); w.rivers.set(f, 0); w.props.setRain(f, v3(0, 0, 0), 0);
  for (const m of w.props.ripples) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  w.scene.environment = w.envSurface; w.key.color.set("#ffe0c2"); w.fog.color.set("#b8742e"); w.fog.near = 8; w.fog.far = 70;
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
const pulse = (f: number, at: number, up = 4, down = 18) => seg(f, at, at + up) * (1 - seg(f, at + up, at + up + down));
const ground = (x: number, z: number) => surfH(x, z);
const space = (w: World) => { w.scene.environment = w.envSpace; w.fog.near = 2000; w.fog.far = 3000; w.key.color.set("#fff0dc"); };
// Mike stands inside the canopy (scaled to fit under the dome)
const SH_S = 0.72;
const inShelter = (w: World, f: number, x: number, z: number, o: Partial<MikeOpts> = {}) => {
  const y = ground(x, z); w.shelter.root.visible = true; w.shelter.root.position.set(x, y, z); w.shelter.root.updateMatrixWorld(true);
  const at: V3 = [x, y + 0.16, z]; poseMike(w, f, { at, scale: SH_S, ...o }); return at;
};
// ripples: each starts at a frame and grows from its centre
const ripplesAt = (w: World, f: number, rs: { at: THREE.Vector3; start: number; max?: number }[]) => {
  w.props.ripples.forEach((m, i) => { const r = rs[i], mat = m.material as THREE.MeshBasicMaterial; if (!r || f < r.start) { mat.opacity = 0; return; }
    const t = f - r.start, u = t / 30; m.position.copy(r.at).add(v3(0, 0.01, 0)); m.scale.setScalar(Math.max(0.01, Math.min(r.max ?? 0.45, 0.02 + t * 0.018))); mat.opacity = u < 1 ? 0.8 * (1 - u) : 0; });
};
// a pod with Mike seated in it
const POD_MIKE = 0.36;
const inPod = (w: World, f: number, p: THREE.Vector3, s: number, yaw: number, o: Partial<MikeOpts> = {}) => {
  const P = w.pod.root; P.visible = true; P.position.copy(p); P.scale.setScalar(s); P.rotation.y = yaw; P.position.y += 0.03 * Math.sin(f / 17); P.updateMatrixWorld(true);
  const seat = P.localToWorld(w.pod.seat.clone()); poseMike(w, f, { at: P3(seat), scale: POD_MIKE * s, yaw: yaw + Math.PI / 2, ...o }); return seat;
};
// a point at camera-relative offsets (right, up, forward) from a camera at p looking at c
const camRel = (p: THREE.Vector3, c: THREE.Vector3, rx: number, uy: number, fz: number) => {
  const fw = c.clone().sub(p).normalize(), rt = fw.clone().cross(v3(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
  return p.clone().add(fw.multiplyScalar(fz)).add(rt.multiplyScalar(rx)).add(up.multiplyScalar(uy));
};

// 1 · RAIN MADE OF METHANE?! A macro shot follows one clear drop down through the orange haze into a puddle; then a
// wide reveal: Mike under his fictional protective canopy watches the slow drops on an icy, rocky landscape.
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "surface", "shelter", "rain", "drop", "haze", "sparkles"]);
  const P0 = w.surface.puddleAt[4], tI = 26;
  w.props.setRain(f, v3(0.5, 0, 0.3), seg(l, tI, tI + 10));
  const yd = P0.y + 0.06 + 2.4 * (1 - E.inQuad(Math.min(1, l / tI)));
  w.props.drop.visible = l < tI; w.props.drop.position.set(P0.x, yd, P0.z);
  const rs = [{ at: P0, start: tI, max: 0.5 }, { at: P0, start: tI + 6, max: 0.5 }, { at: P0, start: tI + 14, max: 0.5 }];
  w.surface.puddleAt.slice(0, 4).forEach((p, j) => { for (let k = 0; k < 2; k++) rs.push({ at: p, start: 20 + j * 17 + k * 41, max: 0.3 }); });
  ripplesAt(w, f, rs);
  inShelter(w, f, 0, 0, { yaw: 0.5, look: f < 60 ? v3(0.5, 2.5, 0.8) : v3(1.0, 0.8, 5), surprise: 0.6 * pulse(f, 30, 4, 20), joy: f > 100,
    arms: f > 100 ? { right: { target: wave(ballAt(f, [0, 0.16, 0], false, SH_S), l, SH_S), weight: seg(f, 100, 106) } } : {} });
  if (f > 104) sparkle(w, f, v3(0, 1.0, 0), 0.5, 10, 1, 0.22);
  lightAt(w, v3(0.4, 0.5, 0), { from: v3(-3, 5, 4), key: 0.95, fill: 0.9, rimA: 1.3, rimB: 1.1 });
  let p: THREE.Vector3, c: THREE.Vector3;
  if (l < tI) { p = v3(P0.x + 0.5, yd + 0.12, P0.z + 0.7); c = v3(P0.x, yd - 0.12, P0.z); }
  else { const t = tween(l, tI, 92, E.inOutCubic); p = v3(P0.x + 0.5, P0.y + 0.25, P0.z + 0.8).lerp(v3(1.0, 1.7, 6.6), t); c = v3(P0.x, P0.y, P0.z).lerp(v3(0.4, 0.35, 0), t); }
  return { cam: look(P3(p), P3(c), 46), bg: HAZE, vig: 0.3, labels: [
    { at: v3(1.6, 1.5, 0.8), text: "LIQUID METHANE", color: "#9fe8ff", k: seg(f, 48, 56), dx: 60, dy: -120 },
  ], pills: [TOP(l, "NOT WATER!", "#ffb44a", AT(72, 0), 9999, 34)] };
};

// 2 · MEET TITAN. Space: the amber-hazed globe of Titan in the foreground, ringed Saturn far behind (sizes in their
// true ratio, the distance not to scale); Mike looks on from a small separate pod. A smooth orbital sweep.
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "titan", "saturn", "stars", "pod"]); space(w);
  w.titan.spin.rotation.y = 1.2 + f * 0.0025; w.titan.root.rotation.z = 0.1;
  const a = 0.1 - 0.14 * tween(l, 0, 119, E.inOutSine), p = v3(6.0 * Math.sin(a), 0.55, 6.0 * Math.cos(a)), c = v3(0, -0.6, 0);
  w.saturn.root.position.copy(camRel(v3(6.0 * Math.sin(0.03), 0.55, 6.0 * Math.cos(0.03)), c, 0.2 * 420, 0.3 * 420, 420)); w.saturn.root.scale.setScalar(22.6); w.saturn.tilt.rotation.y = 0.4;
  inPod(w, f, camRel(p, c, 0.3, -0.08, 1.9), 0.3, -0.5, { look: v3(0, 0.2, 0), joy: f > 182 && f < 200 });
  lightAt(w, v3(0, 0, 0), { from: v3(12, 3, 8), key: 1.25, fill: 0.25, rimA: 0.6, rimB: 0.4 });
  return { cam: look(P3(p), P3(c), 46), bg: SPACE, vig: 0.35, labels: [
    { at: v3(-0.75, 0.3, 0.4), text: "TITAN", color: "#ffb44a", k: seg(f, 140, 148), dx: -40, dy: -40 },
    { at: w.saturn.root.position.clone(), text: "SATURN", color: "#ffd34a", k: seg(f, 164, 172), dx: 0, dy: 110 },
    { at: v3(-0.85, -0.25, 0.55), text: "THICK ORANGE HAZE", color: "#ffc070", k: seg(f, 214, 222), dx: -20, dy: 160 },
  ] };
};

// 3 · COLDER THAN YOU THINK. A low dolly across the ice: Mike's fictional rover-shelter rolls up to hard, rounded
// water-ice boulders in the misty brown terrain and scans them. Nothing melts.
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "surface", "shelter", "haze"]);
  w.shelter.wheels.visible = true;
  const x = -0.6 + 0.6 * tween(l, 0, 70, E.outQuad), z = 0.3;
  const at = inShelter(w, f, x, z, { yaw: Math.PI / 2 - 0.25, look: w.surface.hero[0].position.clone(), surprise: 0.5 * pulse(f, 300, 4, 20) });
  w.shelter.wheels.children.forEach((c, i) => { if (i % 2 === 0) c.rotation.y = -0.6 * tween(l, 0, 70, E.outQuad) * 5; });
  const tgt = w.surface.hero[0].position, S = w.shelter.scanner.getWorldPosition(v3(0, 0, 0)), d = tgt.clone().sub(S), kb = seg(f, 268, 278) * (0.75 + 0.25 * Math.sin(f / 3));
  const B = w.shelter.beam; B.quaternion.setFromUnitVectors(v3(1, 0, 0), d.clone().normalize()); B.scale.set(d.length() / 3, 0.22, 0.22); (B.material as THREE.MeshBasicMaterial).opacity = 0.18 * kb;
  void at;
  lightAt(w, v3(1.2, 0.4, -0.4), { from: v3(-2, 4, 5), key: 0.9, fill: 0.85, rimA: 1.3, rimB: 1.0 });
  w.fog.near = 3; w.fog.far = 30;
  const t = tween(l, 0, 119, E.inOutSine), p = v3(-0.1, 0.95, 4.8).lerp(v3(0.7, 0.9, 4.5), t);
  return { cam: look(P3(p), [0.9, 0.3, -0.4], 46), bg: HAZE, vig: 0.32, labels: [
    { at: tgt.clone().add(v3(0, 0.4, 0)), text: "WATER ICE: HARD AS ROCK", color: "#e2d8c6", k: seg(f, 300, 308), dx: -230, dy: -170 },
  ], pills: [TOP(l, "ABOUT -179°C", "#9fe8ff", AT(264, 2), 9999, 46)] };
};

// 4 · LIQUID METHANE. Ground level at the shore: a dark, still, mirror-like lake of methane and ethane with low
// shores under the amber haze; the camera tracks slowly along the shore past Mike's canopy.
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["surface", "haze"]);
  lightAt(w, v3(-0.5, 0, -3), { from: v3(-5, 4, -6), key: 0.85, fill: 0.85, rimA: 1.3, rimB: 1.2 });
  w.fog.near = 18; w.fog.far = 140;
  const t = tween(l, 0, 102, E.inOutSine), p = v3(-0.6, 1.9, 2.4).lerp(v3(0.3, 1.9, 2.5), t);
  return { cam: look(P3(p), [-0.2, -0.6, -3.4], 46), bg: HAZE, vig: 0.32, exposure: 1.02, labels: [
    { at: v3(-0.9, LAKE_Y + 0.05, -4.2), text: "METHANE + ETHANE", color: "#9fe8ff", k: seg(f, 391, 399), dx: 0, dy: -200 },
  ], pills: [TOP(l, "LIQUID LAKES AND SEAS", "#ffb44a", AT(420, 3), 9999, 30)] };
};

// 5 · CLOUDS AND RAIN. A conceptual cutaway: faint vapour rises from a dark lake, clouds form at altitude, then
// isolated rain falls over the plain; subtle flow dots trace the loop. The camera tilts up and back down.
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "cycle", "sparkles"]);
  const kv = seg(f, 470, 486), kc = seg(f, 505, 520), kr = seg(f, 545, 558), kf = seg(f, 486, 500);
  w.cycle.root.position.set(0, 0.2, 0); w.cycle.set(f, kv, kc, kr, kf);
  const MK: V3 = [-1.85, 1.05, 0.9], tgt = f < 505 ? v3(-1.2, 0.8, 0) : f < 545 ? v3(0.6, 2.5, 0) : v3(1.2, 1.0, 0);
  poseMike(w, f, { at: MK, scale: 0.5, float: true, yaw: 0.6, look: tgt, joy: f > 567 && f < 585, arms: { right: { target: reach(ballAt(f, MK, true, 0.5), tgt, 0.35), weight: seg(f, 480, 488) } } });
  lightAt(w, v3(0, 1, 0), { from: v3(-2, 5, 6), key: 1.0, fill: 0.9, rimA: 1.2, rimB: 1.0 });
  const up = tween(f, 495, 520, E.inOutSine) * (1 - tween(f, 540, 565, E.inOutSine) * 0.6), c = v3(0.0, 0.55 + 0.6 * up, 0), p = v3(0.0, 1.3 + 0.6 * up, 7.6);
  return { cam: look(P3(p), P3(c), 46), bg: STUDIO, vig: 0.3, labels: [
    { at: v3(-1.3, 1.1, 0.2), text: "EVAPORATES", color: "#fff1d8", k: seg(f, 482, 490) * (1 - seg(f, 530, 536)), dx: 40, dy: -120 },
    { at: v3(0.6, 2.6, 0.2), text: "CLOUDS", color: "#e9c79a", k: seg(f, 512, 520), dx: 0, dy: -150 },
    { at: v3(1.4, 0.9, 0.3), text: "RAIN", color: "#9fe8ff", k: seg(f, 567, 575), dx: 60, dy: 140 },
  ] };
};

// 6 · RIVERS AND SEAS. An aerial glide over a simplified example landscape: branching dark channels carry liquid down
// into a dark lake; flow dots drift along them. Mike flies alongside in his pod.
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["rivers", "haze"]);
  w.rivers.set(f, seg(f, 612, 622));
  w.fog.near = 12; w.fog.far = 55;
  const t = tween(l, 0, 119, E.inOutSine), p = v3(-1.0, 15, -8).lerp(v3(0.5, 13, -4), t), c = v3(0.0, 0, 2.5).lerp(v3(0.0, 0, 5.0), t);
  lightAt(w, v3(0, 0, 4), { from: v3(-6, 10, 2), key: 1.0, fill: 0.95, rimA: 1.0, rimB: 0.8 });
  const L = v3(0, 0, (0.78 - 0.5) * 30);
  return { cam: look(P3(p), P3(c), 46), bg: HAZE, vig: 0.3, labels: [
    { at: v3(-2.4, 0.1, 0.5), text: "CHANNELS", color: "#ffd9a0", k: seg(f, 617, 625), dx: 60, dy: -160 },
    { at: L, text: "LAKE", color: "#9fe8ff", k: seg(f, 637, 645), dx: 0, dy: -140 },
  ], pills: [TOP(l, "LIKE EARTH'S WATER CYCLE", "#ffc070", AT(664, 5), 9999, 30)] };
};

// 7 · KRAKEN MARE. A stylized top-down map of Titan's north pole with broad sea outlines; the camera zooms toward the
// largest dark sea as its edge lights up; a scale line marks about 1,200 km. Mike points from beside the map.
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "map", "sparkles"]);
  w.map.root.position.set(0, 0, 0); w.map.root.rotation.y = 0.0;
  const ke = seg(f, 748, 758), kpulse = 0.6 + 0.4 * Math.sin(f / 4);
  (w.map.krakenEdge.material as THREE.MeshBasicMaterial).opacity = ke * kpulse; w.map.scale.visible = f > 788; w.map.scale.scale.setScalar(Math.max(1e-3, tween(f, 788, 800, E.outBack)));
  const K = w.map.toWorld(new THREE.Vector2(0.28, -0.32));
  const MK: V3 = [1.2, 0.3, -0.9];
  poseMike(w, f, { at: MK, scale: 0.55, float: true, yaw: yawTo(MK, K), look: K, surprise: 0.5 * pulse(f, 790, 4, 18), arms: { right: { target: reach(ballAt(f, MK, true, 0.55), K, 0.38), weight: seg(f, 740, 750) } } });
  if (f > 790 && f < 815) sparkle(w, f, K.clone().add(v3(0, 0.15, 0)), 0.6, 12, 7, 0.2);
  lightAt(w, v3(0, 0, 0), { from: v3(-2, 6, 4), key: 1.0, fill: 0.9, rimA: 1.0 });
  const t = tween(f, 740, 800, E.inOutCubic), p = v3(0.1, 4.4, 3.6).lerp(v3(0.5, 2.9, 2.6), t), c = v3(0, 0, -0.15).lerp(K.clone().add(v3(0, 0, -0.1)), t);
  return { cam: look(P3(p), P3(c), 46), bg: STUDIO, vig: 0.32, labels: [
    { at: K.clone().add(v3(0.25, 0.05, -0.28)), text: "KRAKEN MARE", color: "#7fe7ff", k: seg(f, 750, 758), dx: 40, dy: -170 },
    { at: K.clone().add(v3(0, 0.08, 0)), text: "ABOUT 1,200 KM", color: "#ffffff", k: seg(f, 792, 800), dx: -30, dy: 190 },
  ], pills: [TOP(l, "TITAN'S NORTH POLE", "#ffb44a", 4, AT(745, 6), 30)] };
};

// 8 · CASSINI FOUND THEM. An original, illustrative spacecraft with a big dish glides over hazy Titan; a schematic
// radar beam sweeps down through the haze; then an abstract monochrome radar-style map wipes in, its lakes dark.
const s8: ShotFn = (w, f, l, _c, len) => {
  const tB = AT(962, 7);
  if (l < tB) {
    showOnly(w, ["titan", "craft", "stars"]); space(w);
    w.titan.root.scale.setScalar(6); w.titan.spin.rotation.set(0.3, 0.8 + f * 0.001, 0);
    const C = w.craft.root; C.scale.setScalar(1.0); C.position.set(-0.6 + 0.012 * l, 7.6, 0.2); C.rotation.set(Math.PI, 0, 0.2); C.updateMatrixWorld(true);
    const Bm = w.craft.beam; Bm.position.set(0, 0.6, 0); Bm.rotation.set(Math.PI, 0, 0); Bm.rotation.z = 0.25 * Math.sin(f / 9); Bm.scale.set(0.7, 0.4, 0.7);
    (Bm.material as THREE.MeshBasicMaterial).opacity = 0.22 * seg(f, 940, 948) * (0.8 + 0.2 * Math.sin(f / 2));
    lightAt(w, v3(0, 6, 0), { from: v3(10, 12, 8), key: 1.25, fill: 0.35, rimA: 0.8, rimB: 0.5 });
    const p = v3(2.8 + 0.01 * l, 8.5, 6.6), c = v3(-0.4 + 0.01 * l, 6.6, 0);
    return { cam: look(P3(p), P3(c), 46), bg: SPACE, vig: 0.35, labels: [
      { at: C.position.clone().add(v3(0.2, 0.3, 0)), text: "NASA'S CASSINI", color: "#ffd34a", k: seg(f, 880, 888) * (1 - seg(f, 936, 942)), dx: 160, dy: -60 },
      { at: C.position.clone().add(v3(0.1, -0.9, 0.1)), text: "RADAR", color: "#9fe8ff", k: seg(f, 944, 950), dx: 120, dy: 60 },
    ] };
  }
  const u = l - tB;
  showOnly(w, ["mike", "radar", "stars"]); space(w);
  w.radar.root.position.set(0.1, 1.3, 0); w.radar.root.scale.setScalar(0.85); w.radar.reveal(tween(u, 0, 22, E.inOutSine));
  const MK: V3 = [0.85, 0.95, 0.9], tgt = v3(0.1 + 0.28 * 0.85, 1.3 - 0.32 * 0.85, 0);
  poseMike(w, f, { at: MK, scale: 0.5, float: true, yaw: yawTo(MK, tgt), look: tgt, joy: u > 24 && u < 40, arms: { right: { target: reach(ballAt(f, MK, true, 0.5), tgt, 0.35), weight: seg(u, 18, 26) } } });
  lightAt(w, v3(0, 1.4, 0), { from: v3(-2, 4, 6), key: 1.0, fill: 0.8, rimA: 1.0 });
  const p = v3(0.15, 1.5, 4.0).lerp(v3(0.15, 1.45, 3.7), tween(u, 0, len - tB, E.inOutSine));
  return { cam: look(P3(p), [0.15, 1.1, 0], 46), bg: SPACE, vig: 0.34, labels: [
    { at: v3(0.1 + 0.28 * 0.85, 1.3 - 0.32 * 0.85, 0.02), text: "DARK = LIQUID", color: "#9fe8ff", k: seg(u, 22, 30), dx: -60, dy: 230 },
  ], pills: [TOP(l, "RADAR SEES THROUGH HAZE", "#9fe8ff", tB + 2, 9999, 30)] };
};

// 9 · EARTH'S STRANGE COUSIN. Two conceptual globes: Earth with blue oceans and white clouds, Titan with its haze cut
// away to show dark polar seas. Mike floats between them; a slow, symmetrical orbit. Not a claim of habitability.
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["mike", "earth", "titan2", "stars", "sparkles"]); space(w);
  w.earth.root.position.set(-0.62, 1.5, 0); w.earth.root.scale.setScalar(0.5); w.earth.root.rotation.set(0.35, 2.2 + f * 0.003, 0);
  const T2 = w.titan2; T2.root.position.set(0.62, 1.5, 0); T2.root.scale.setScalar(0.5); T2.root.rotation.x = 0.75; T2.spin.rotation.y = 0.9 + f * 0.003;
  T2.setHaze(1 - 0.72 * tween(f, 1048, 1066, E.inOutSine));
  const MK: V3 = [0, 2.05, 0.5];
  poseMike(w, f, { at: MK, scale: 0.45, float: true, yaw: f < 1040 ? -0.5 : 0.5, look: f < 1040 ? v3(-0.62, 1.5, 0) : v3(0.62, 1.5, 0), joy: f > 1108 });
  if (f > 1108) sparkle(w, f, v3(0, 1.5, 0), 1.2, 12, 9, 0.22);
  lightAt(w, v3(0, 1.5, 0), { from: v3(2, 3, 8), key: 1.2, fill: 0.5, rimA: 0.9, rimB: 0.7 });
  const a = -0.12 + 0.24 * tween(l, 0, 136, E.inOutSine), p = v3(4.2 * Math.sin(a), 1.6, 4.2 * Math.cos(a));
  return { cam: look(P3(p), [0, 1.18, 0], 46), bg: SPACE, vig: 0.34, labels: [
    { at: v3(-0.62, 0.98, 0), text: "EARTH: WATER", color: "#7fc8ff", k: seg(f, 1018, 1026), dx: -10, dy: 110 },
    { at: v3(0.62, 0.98, 0), text: "TITAN: METHANE", color: "#ffb44a", k: seg(f, 1051, 1059), dx: 10, dy: 110 },
  ], pills: [TOP(l, "STABLE SURFACE LIQUIDS", "#8fd0ff", AT(1085, 8), 9999, 30)] };
};

// 10 · ANOTHER KIND OF WEATHER. A wide lake scene: Mike safe under his canopy on the shore, gentle drops, haze and
// clouds; then the camera pulls back from the hazy moon into space. No life, no Saturn seen from the ground.
const s10: ShotFn = (w, f, l, _c, len) => {
  const tB = AT(1192, 9);
  if (l < tB) {
    showOnly(w, ["mike", "surface", "shelter", "rain", "haze", "sparkles"]);
    w.props.setRain(f, v3(0.5, 0, 0.3), 0.5);
    ripplesAt(w, f, w.surface.puddleAt.flatMap((p, j) => [{ at: p, start: CUTS[9] + 4 + j * 9, max: 0.3 }, { at: p, start: CUTS[9] + 30 + j * 7, max: 0.3 }]));
    inShelter(w, f, 0, 0, { yaw: 0.25, look: v3(0.5, 1.0, 5), joy: f > 1170 });
    if (f > 1172) sparkle(w, f, v3(0, 1.0, 0), 0.5, 10, 10, 0.22);
    lightAt(w, v3(0, 0.4, -1), { from: v3(-3, 5, 4), key: 0.95, fill: 0.9, rimA: 1.3, rimB: 1.1 });
    const t = tween(l, 0, tB, E.inOutSine), p = v3(0.3, 1.0, 3.6).lerp(v3(0.5, 1.7, 5.8), t);
    return { cam: look(P3(p), [0.0, 0.45, -1.5], 46), bg: HAZE, vig: 0.3, pills: [TOP(l, "SAME CYCLE, DIFFERENT LIQUID", "#ffd34a", AT(1149, 9), 9999, 28)] };
  }
  const u = l - tB;
  showOnly(w, ["mike", "titan", "pod", "stars", "sparkles"]); space(w);
  w.titan.spin.rotation.y = 2.0 + f * 0.0025; w.titan.root.rotation.z = 0.1;
  const t = tween(u, 0, len - tB - 4, E.inOutCubic), d = 3.4 + 4.6 * t, p = v3(0.6, 0.6 + 0.6 * t, d), c = v3(0, -0.5 - 0.4 * t, 0);
  const sp = camRel(p, c, 0.25, -0.1, 1.8), wv = tween(f, 1196, 1204, E.outBack);
  const seat = inPod(w, f, sp, 0.34, -0.45, { look: v3(0.6, 0.8, 9), joy: true, arms: { right: { target: wave(ballAt(f, P3(sp), false, POD_MIKE * 0.34).add(v3(0, 0.05, 0)), u, POD_MIKE * 0.34), weight: wv } } });
  void seat;
  if (u > 4 && u < 40) sparkle(w, f, sp.clone().add(v3(0, 0.25, 0)), 0.3, 10, 11, 0.12);
  lightAt(w, v3(0, 0, 0), { from: v3(12, 3, 8), key: 1.25, fill: 0.25, rimA: 0.6, rimB: 0.4 });
  return { cam: look(P3(p), P3(c), 46), bg: SPACE, vig: 0.35, pills: [TOP(l, "SAME CYCLE, DIFFERENT LIQUID", "#ffd34a", AT(1149, 9), 9999, 28)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = titanScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 26, kind: "pop", label: "drop lands" },
  { frame: 72, kind: "chime", variant: "glint", label: "not water" },
  { frame: 140, kind: "whoosh", variant: "soft", label: "Titan" },
  { frame: 264, kind: "chime", variant: "glint", label: "minus 179" },
  { frame: 420, kind: "chime", variant: "sparkle", label: "lakes" },
  { frame: 512, kind: "whoosh", variant: "soft", label: "clouds" },
  { frame: 567, kind: "pop", label: "rain" },
  { frame: 617, kind: "whoosh", variant: "soft", label: "channels" },
  { frame: 748, kind: "chime", variant: "glint", label: "Kraken" },
  { frame: 790, kind: "pop", label: "1,200 km" },
  { frame: 944, kind: "chime", variant: "glint", label: "radar" },
  { frame: 964, kind: "whoosh", variant: "soft", label: "radar map" },
  { frame: 1051, kind: "chime", variant: "sparkle", label: "only known" },
  { frame: 1196, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const titan: Film = {
  meta: { title: "A Moon Where It Rains Methane!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "mystery titan cold lakes rain rivers kraken cassini cousin finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
