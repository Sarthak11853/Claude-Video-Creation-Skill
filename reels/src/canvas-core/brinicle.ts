// THE ICICLE THAT GROWS UNDERWATER! A ~44 s vertical (9:16) 3D cartoon explainer about brinicles, the hollow tubes of
// ice that can grow down from floating polar sea ice, narrated. An established phenomenon (Cartwright et al. 2013,
// Langmuir; Testón-Martínez et al. 2024, The Cryosphere), not a new discovery.
//
// Story in three sentences:
//   Setup:          from his little fictional observation pod under the sea ice, Mike spots a white tube of ice hanging
//                   down into the blue water: a brinicle, hollow and open at its tip.
//   Transformation: when seawater freezes, much of its salt is left out of the ice as cold, dense liquid brine; it
//                   sinks into seawater already close to freezing, chills it, and ice forms around the falling stream,
//                   so the hollow tube grows downward while the brine keeps flowing through its centre.
//   Payoff:         unlike an ordinary (solid) icicle, it is a tube built by sinking brine, from centimetres to metres.
// The token: the violet-tinted stream of brine (an illustrative colour) inside the whitish tube (shots 3-9).
//
// Honesty: every diagram and cutaway is a SIMPLIFIED ILLUSTRATION, not footage or a measured reconstruction; the violet
// tint for brine and the fast growth are illustrative (time-compressed, labelled); the tube always forms AROUND a liquid
// stream (never frozen solid brine); no universal length or speed is shown; not every brine drainage makes a long
// brinicle; the pod is fictional; the sea life on the seabed is healthy and far from the tube.
//
// Clock: the narration (Kokoro, voice af_heart; films/brinicle/narration.json, baked in brinicleVoice.ts) is measured
// first; every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./brinicleVoice";
import { brinicleScore } from "./brinicleScore";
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
import { buildWorld, showOnly, CEIL, iceH, floorH, rOut, type World } from "./brinicleWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1316) on the 22-bar score: 1320
const CUTS = [0, 10, 19, 28, 36, 42, 51, 60, 70, 78].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["ICE GROWING UNDERWATER?!", "MEET THE BRINICLE", "SEA ICE STARTS TO FORM", "COLD AND EXTRA SALTY", "THE BRINE SINKS", "WATER FREEZES AROUND IT", "IT GROWS DOWNWARD", "NOT A SOLID ICICLE", "FROM CENTIMETRES TO METRES", "NATURE'S UNDERWATER ICICLE"];
const TITLE_ACCENT = ["#7fe8ff", "#ffd34a", "#bfeaff", "#c6a8ff", "#c6a8ff", "#7fe8ff", "#ffd34a", "#bfeaff", "#ffd34a", "#7fe8ff"];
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
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(8,18,34,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(8,20,36,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const NOTE = ["ILLUSTRATION · FICTIONAL OBSERVATION POD", "ILLUSTRATION · NOT ACTUAL FOOTAGE", "SIMPLIFIED DIAGRAM · COLOURS ILLUSTRATIVE", "SIMPLIFIED DIAGRAM · VIOLET = BRINE (ILLUSTRATIVE)",
  "CONCEPTUAL ILLUSTRATION", "CONCEPTUAL CUTAWAY · TIME-COMPRESSED", "TIME-COMPRESSED ILLUSTRATION", "SIMPLIFIED COMPARISON", "ILLUSTRATIVE SCALE · NOT MEASUREMENTS", "ILLUSTRATION · FICTIONAL POD"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#7fe8ff", k: seg(l, 4, 10), px: 22 });
const OCEAN: Sky = { top: "#4fb8e0", mid: "#14609e", low: "#061c3e" };
const STUDIO: Sky = { top: "#0a1e3a", mid: "#0f3050", low: "#16405e" };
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
const SA = v3(90, 0, 0);                                                  // the hologram studio, far from the ocean
const BT = v3(0, iceH(0, 0) + 0.04, 0);                                   // where the brinicle hangs from the ice
const SM = v3(1.7, iceH(1.7, 0.6) + 0.03, 0.6);                           // a small, young brinicle nearby (shot 9)
const DG = SA.clone().add(v3(0, 2.3, 0));                                 // the sea-ice diagram (its sea surface)
const layout = (w: World) => {
  w.brin.root.position.copy(BT); w.small.root.position.copy(SM); w.cut.root.position.copy(BT);
  w.studio.root.position.copy(SA); w.diagram.root.position.copy(DG);
  w.air.root.position.copy(SA).add(v3(-1.05, 0, 0)); w.sea.root.position.copy(SA).add(v3(1.05, 0, 0));
  w.sub.root.position.set(0, -60, 0);
};
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const yawTo = (a: V3 | THREE.Vector3, p: THREE.Vector3) => { const ax = Array.isArray(a) ? a[0] : a.x, az = Array.isArray(a) ? a[2] : a.z; return Math.atan2(p.x - ax, p.z - az); };
const pulse = (f: number, a: number, up = 4, down = 18) => seg(f, a, a + up) * (1 - seg(f, a + up, a + up + down));
const tipAt = (L: number) => BT.clone().add(v3(0, -L, 0));
const onTube = (d: number, ang = 0.9) => BT.clone().add(v3(Math.sin(ang) * rOut(d), -d, Math.cos(ang) * rOut(d)));

/** Mike's observation pod (nose along +x after `yaw`), Mike in its dome looking at `look` */
type SubOpts = { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; l?: number; scale?: number };
const subAt = (w: World, f: number, at: THREE.Vector3, yaw: number, o: SubOpts = {}) => {
  const S = w.sub, sc = o.scale ?? 0.75, bob = Math.sin(f / 19) * 0.03;
  S.root.visible = true; S.root.position.copy(at).add(v3(0, bob, 0)); S.root.rotation.set(0, yaw, Math.sin(f / 27) * 0.025); S.root.scale.setScalar(sc);
  S.prop.rotation.x = f * 0.25; S.beams.forEach((b) => b.scale.set(0.5, 0.7, 0.7)); S.root.updateMatrixWorld(true);
  const seat = S.root.localToWorld(S.seat.clone()), ms = 0.42 * sc, ball = seat.clone().add(v3(0, 0.52 * ms, 0));
  const my = o.look ? yawTo(seat, o.look) : yaw + Math.PI / 2;
  poseMike(w, f, { at: [seat.x, seat.y, seat.z], scale: ms, yaw: my, look: o.look, joy: o.joy, surprise: o.surprise,
    arms: o.wave ? { right: { target: wave(ball, o.l ?? f, ms), weight: o.wave } } : {} });
  w.mike.shadow.visible = false;
  return ball;
};
const water = (w: World, f: number, o: { near?: number; far?: number; color?: string; beams?: number } = {}) => {
  const O = w.ocean; O.root.visible = true;
  const P = O.snow.userData.period as number; O.snow.position.y = -((f * 0.0035) % P); O.snow.position.x = Math.sin(f / 90) * 0.15;
  O.beamMat.uniforms.uK.value = (o.beams ?? 0.3) * (1 + 0.15 * Math.sin(f / 23));
  O.beams.forEach((b, i) => { b.rotation.z = 0.1 + Math.sin(f / 60 + i) * 0.035 + (i % 2 ? 0.04 : -0.04); });
  w.fog.color.set(o.color ?? "#0d4274"); w.fog.near = o.near ?? 3; w.fog.far = o.far ?? 24;
  w.key.color.set("#e8fbff"); w.fill.color.set("#9fe4ff"); w.fill.groundColor.set("#0a2a4a");
};
const studio = (w: World) => { w.studio.root.visible = true; w.fog.color.set("#0f3050"); w.fog.near = 14; w.fog.far = 60; w.key.color.set("#f2fbff"); w.fill.color.set("#bfeaff"); w.fill.groundColor.set("#0a2238"); };
const sunLight = (w: World, focus: THREE.Vector3, k = 1) => lightAt(w, focus, { from: focus.clone().add(v3(1.5, 8, 2.5)), key: 1.0 * k, fill: 1.0, rimA: 1.1, rimB: 0.7 });

// 1 · ICE GROWING UNDERWATER?! From behind Mike in his little pod, a fast push past the dome to a white tube of ice
// hanging from the underside of the sea ice into the blue water (already there, not falling).
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["ocean", "brin", "mike", "sub"]); water(w, f, { beams: 0.34 });
  const L = 3.9; w.brin.set({ len: L, f, tint: 0.28, flow: 0.4 });
  const focus = BT.clone().add(v3(0, -1.6, 0));
  const SUBP = v3(-0.55, 2.7, 3.3), ball = subAt(w, f, SUBP, -2.3, { look: focus, surprise: tween(f, 26, 34, E.outBack) * (1 - seg(f, 110, 126)), joy: f > 112 });
  sunLight(w, focus);
  const t = tween(l, 36, 84, E.inOutCubic);
  const p0 = SUBP.clone().add(v3(0.2, 1.15, 2.7)), p1 = focus.clone().add(v3(0.7, -0.6, 3.1));
  const drift = tween(l, 84, 150, E.inOutSine), p = p0.clone().lerp(p1, t).add(v3(0.25 * drift, 0.15 * drift, -0.15 * drift));
  const c = SUBP.clone().lerp(focus, 0.45 + 0.55 * t).add(v3(0, 0.5 + 0.2 * t, 0));
  return { cam: look(P3(p), P3(c), 46 - 4 * t), bg: OCEAN, vig: 0.32,
    pills: [TOP(l, "UNDER POLAR SEA ICE", "#7fe8ff", AT(88, 0), 9999, 30)] };
};

// 2 · MEET THE BRINICLE. A slow orbit: the textured sea-ice ceiling, drifting particles, one long whitish translucent
// tube hanging from it, its open tip just visible.
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["ocean", "brin"]); water(w, f, { beams: 0.38 });
  const L = 3.9; w.brin.set({ len: L, f, tint: 0.3, flow: 0.4 });
  const focus = BT.clone().add(v3(0, -2.0, 0)); sunLight(w, focus);
  const a = 0.35 + 0.55 * tween(l, 0, 135, E.inOutSine), d = 6.4, p = focus.clone().add(v3(Math.sin(a) * d, -1.3, Math.cos(a) * d));
  return { cam: look(P3(p), P3(focus.clone().add(v3(0, 0.2, 0))), 44), bg: OCEAN, vig: 0.3, labels: [
    { at: onTube(2.0, a), text: "HOLLOW ICE TUBE", color: "#ffd34a", k: seg(f, 200, 208), dx: -200, dy: -60 },
    { at: tipAt(L).add(v3(0, 0.02, 0)), text: "OPEN TIP", color: "#7fe8ff", k: seg(f, 212, 220), dx: 190, dy: -190 },
  ], pills: [TOP(l, "FLOATING SEA ICE ABOVE", "#bfeaff", AT(236, 1), 9999, 30)] };
};

// 3 · SEA ICE STARTS TO FORM. A cutaway block of the sea surface: columnar ice crystals grow down, and the dissolved
// salt (symbolic dots) is left out of the new ice, gathering in tiny pockets of liquid brine between the crystals and in
// the water below.
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "diagram"]); studio(w);
  const fz = tween(f, 296, 404, E.inOutSine); w.diagram.set({ freeze: fz, drain: 0, f });
  const C = DG.clone().add(v3(0, -0.35, 0.3)); lightAt(w, C, { from: C.clone().add(v3(2, 6, 5)), key: 1.0, fill: 1.0 });
  const t = tween(l, 0, 135, E.inOutCubic), p = DG.clone().add(v3(0.5 - 0.6 * t, 1.1 - 0.9 * t, 5.6 - 1.9 * t)), c = DG.clone().add(v3(-0.1 * t, -0.6 + 0.2 * t, 0.3 * t));
  const pk = w.diagram.pocketAt.map((q) => w.diagram.root.localToWorld(q.clone())).filter((q) => q.z > DG.z + 0.35).sort((a2, b2) => Math.abs(a2.x - DG.x + 0.2) - Math.abs(b2.x - DG.x + 0.2))[0] ?? DG.clone();
  return { cam: look(P3(p), P3(c), 44), bg: STUDIO, vig: 0.3, labels: [
    { at: DG.clone().add(v3(0.3, -0.15 * fz, 0.5)), text: "ICE CRYSTALS", color: "#bfeaff", k: seg(f, 318, 326), dx: 130, dy: -220 },
    { at: pk, text: "LIQUID BRINE", color: "#c6a8ff", k: seg(f, 396, 404), dx: 60, dy: -260 },
    { at: DG.clone().add(v3(0.1, -0.85 * Math.max(0.2, fz) - 0.12, 0.5)), text: "SALT LEFT OUT", color: "#ffd45a", k: seg(f, 345, 353), dx: 170, dy: -110 },
  ], pills: [TOP(l, "SEAWATER FREEZES", "#bfeaff", AT(303, 2), 9999, 30)] };
};

// 4 · COLD AND EXTRA SALTY. The same block, frozen: the brine (tinted violet, only to tell it apart) collects in
// channels and drains toward the open water below; Mike watches from his pod beside it.
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "diagram", "mike", "sub"]); studio(w);
  const dr = tween(f, 432, 520, E.inOutSine); w.diagram.set({ freeze: 1, drain: dr, f });
  const C = DG.clone().add(v3(0, -0.7, 0.3)); lightAt(w, C, { from: C.clone().add(v3(2, 6, 5)), key: 1.0, fill: 1.0 });
  subAt(w, f, DG.clone().add(v3(1.0, -1.75, 1.5)), -2.6, { look: DG.clone().add(v3(0, -0.9, 0.4)), surprise: tween(f, 462, 470, E.outBack) * (1 - seg(f, 500, 516)), scale: 0.55 });
  const t = tween(l, 0, 120, E.inOutSine), p = DG.clone().add(v3(0.35, 0.3 - 0.7 * t, 5.4)), c = DG.clone().add(v3(0.2, -0.45 - 0.55 * t, 0.2));
  return { cam: look(P3(p), P3(c), 46), bg: STUDIO, vig: 0.3, labels: [
    { at: DG.clone().add(v3(-0.45, -0.95 - 0.4 * dr, 0.45)), text: "COLD, DENSE BRINE", color: "#c6a8ff", k: seg(f, 462, 470), dx: -40, dy: -330 },
  ], pills: [TOP(l, "DENSER THAN THE WATER BELOW", "#c6a8ff", AT(491, 3), 9999, 28)] };
};

// 5 · THE BRINE SINKS. Back under the ice, a conceptual view: a faint violet stream leaves a small opening under the
// ice and falls naturally into the near-freezing seawater; the camera follows it down. (No pump; only gravity.)
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["ocean", "brin"]); water(w, f, { beams: 0.16 });
  const tail = 0.6 + 2.4 * tween(f, 548, 626, E.inOutSine); w.brin.set({ len: 0.22, f, tint: 1.15, flow: 1, tail }); w.brin.om.uniforms.uFade.value = 0.3; w.brin.out.scale.x *= 1.5; w.brin.out.scale.z *= 1.5;
  const yTop = BT.y - 0.2, yB = BT.y - 0.3 - tail * 0.8, t = tween(l, 0, 90, E.inOutSine), cy = yTop + (yB - yTop) * t;
  const focus = v3(0, cy, 0); sunLight(w, focus);
  const p = v3(0.6, cy + 0.15, 2.3);
  return { cam: look(P3(p), P3(focus), 44), bg: OCEAN, vig: 0.32, labels: [
    { at: v3(0.05, cy - 0.1, 0.1), text: "DENSE BRINE SINKS", color: "#c6a8ff", k: seg(f, 562, 570), dx: 190, dy: -170 },
  ], pills: [TOP(l, "INTO NEAR-FREEZING SEAWATER", "#7fe8ff", AT(605, 4), 9999, 28)] };
};

// 6 · WATER FREEZES AROUND IT. A close orbit on a cutaway of the young tube: the brine flows down the open middle,
// and a thin shell of new ice thickens around the outside of the stream (time-compressed).
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["ocean", "cut", "sparkles"]); water(w, f, { beams: 0.26, near: 2, far: 18 });
  const wall = 0.15 + 0.85 * tween(f, 668, 760, E.inOutSine); w.cut.set({ wall, f, tint: 1 });
  const focus = BT.clone().add(v3(0, -1.25, 0)); sunLight(w, focus, 0.9);
  if (f > 719) sparkle(w, f, focus.clone().add(v3(0, -0.2, 0.15)), 0.32, 10, 6, 0.07 * seg(f, 719, 727));
  const a = -0.35 + 0.6 * tween(l, 0, 135, E.inOutSine), d = 2.3, p = focus.clone().add(v3(Math.sin(a) * d, -0.05, Math.cos(a) * d));
  return { cam: look(P3(p), P3(focus), 40), bg: OCEAN, vig: 0.34, labels: [
    { at: focus.clone().add(v3(0, 0.35, 0.02)), text: "BRINE FLOWS DOWN", color: "#c6a8ff", k: seg(f, 654, 662), dx: -150, dy: -150 },
    { at: focus.clone().add(v3(0.27, -0.2, 0.02)), text: "NEW ICE WALL", color: "#bfeaff", k: seg(f, 727, 735), dx: 160, dy: 130 },
  ], pills: [TOP(l, "TIME-COMPRESSED", "#7fe8ff", 6, 9999, 26)] };
};

// 7 · IT GROWS DOWNWARD. A time-compressed wide view: the tube lengthens from the ice, its tip open and the brine
// still flowing through its centre; the camera tracks down with the tip toward the seafloor.
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["ocean", "brin"]); water(w, f, { beams: 0.32 });
  const L = 1.4 + 3.4 * tween(f, 786, 892, E.inOutSine); w.brin.set({ len: L, f, tint: 0.7, flow: 1, crystals: 0.55 });
  const tip = tipAt(L), cy = Math.max(1.2, tip.y + 0.25), focus = v3(0, cy, 0); sunLight(w, focus);
  const p = v3(1.05, cy - 0.1, 3.3);
  return { cam: look(P3(p), P3(focus), 46), bg: OCEAN, vig: 0.32, labels: [
    { at: tip.clone(), text: "OPEN, GROWING TIP", color: "#ffd34a", k: seg(f, 798, 806), dx: 200, dy: -150 },
  ], pills: [TOP(l, "TIME-COMPRESSED", "#7fe8ff", 6, AT(862, 6), 26), TOP(l, "TOWARD THE SEAFLOOR", "#ffd34a", AT(868, 6), 9999, 28)] };
};

// 8 · NOT A SOLID ICICLE. Two cutaway cases side by side on the hologram stage: an ordinary icicle in air (solid ice
// right through) and a brinicle under sea ice in seawater (hollow, brine flowing down its open centre). Mike, between
// them, gestures to each as the camera slides across.
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["studio", "air", "sea", "mike"]); studio(w);
  w.sea.tube!.set({ wall: 1, f, tint: 1.1 });
  const A = w.air.root.position.clone().add(v3(0, 1.4, 0.1)), S = w.sea.root.position.clone().add(v3(0, 1.4, 0.1)), MK: V3 = [SA.x, SA.y, SA.z + 0.75];
  lightAt(w, SA.clone().add(v3(0, 1.3, 0)), { from: SA.clone().add(v3(1.5, 6, 6)), key: 1.0, fill: 1.0 });
  const side = f < 960 ? -1 : 1, mb = ballAt(f, MK, false, 0.8), tgt = side < 0 ? A : S;
  poseMike(w, f, { at: MK, scale: 0.8, yaw: yawTo(MK, tgt) * 0.6, look: tgt, joy: f > 1000,
    arms: side < 0 ? { left: { target: reach(mb, A, 0.5), weight: seg(f, 916, 926) * (1 - seg(f, 952, 962)) } } : { right: { target: reach(mb, S, 0.5), weight: seg(f, 962, 972) } } });
  const t = tween(l, 0, 150, E.inOutSine), x = -0.4 + 0.8 * t, p = SA.clone().add(v3(x, 1.55, 6.3)), c = SA.clone().add(v3(x * 0.8, 1.25, 0));
  return { cam: look(P3(p), P3(c), 46), bg: STUDIO, vig: 0.3, labels: [
    { at: A.clone().add(v3(0, -0.1, 0)), text: "SOLID ICE", color: "#bfeaff", k: seg(f, 929, 937), dx: -40, dy: -330 },
    { at: S.clone().add(v3(0, 0.15, 0)), text: "HOLLOW", color: "#ffd34a", k: seg(f, 965, 973), dx: 60, dy: -340 },
    { at: S.clone().add(v3(0, -0.4, 0.06)), text: "SALTY WATER FLOWS", color: "#c6a8ff", k: seg(f, 1000, 1008), dx: 40, dy: 300 },
  ], pills: [{ x: 0.27, y: 0.64, text: "ICICLE · AIR", color: "#bfeaff", k: seg(f, 906, 914), px: 28 }, { x: 0.75, y: 0.64, text: "BRINICLE · SEAWATER", color: "#7fe8ff", k: seg(f, 958, 966), px: 28 }] };
};

// 9 · FROM CENTIMETRES TO METRES. Close on a small, young tube a few centimetres long, then a smooth pull back to a
// long one metres long, with Mike's pod for scale (illustrative sizes, not measurements).
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["ocean", "brin", "small", "mike", "sub"]); water(w, f, { beams: 0.34 });
  w.small.root.scale.setScalar(0.1); w.small.set({ len: 2.4, f, tint: 0.5, flow: 0.6 }); w.brin.set({ len: 4.8, f, tint: 0.3, flow: 0.4 });
  const sTip = SM.clone().add(v3(0, -0.16, 0)), big = BT.clone().add(v3(0, -2.4, 0));
  subAt(w, f, v3(-1.25, 2.4, 1.4), 0.4, { look: big, joy: f > 1140, scale: 0.75 });
  sunLight(w, big);
  const t = tween(l, 30, 108, E.inOutCubic), p0 = sTip.clone().add(v3(0.08, -0.06, 0.55)), p1 = v3(1.4, 2.3, 7.2);
  const p = p0.clone().lerp(p1, t), c = sTip.clone().lerp(big.clone().add(v3(0.2, 0.1, 0)), t);
  return { cam: look(P3(p), P3(c), 42 + 4 * t), bg: OCEAN, vig: 0.32, labels: [
    { at: sTip.clone(), text: "CENTIMETRES", color: "#7fe8ff", k: seg(f, 1088, 1096) * (1 - seg(f, 1104, 1110)), dx: 0, dy: 230 },
  ], pills: [TOP(l, "TO SEVERAL METRES", "#ffd34a", AT(1135, 8), 9999, 30)] };
};

// 10 · NATURE'S UNDERWATER ICICLE. The long pale brinicle in filtered blue light; Mike waves from his pod; healthy sea
// stars rest on the seabed far from it; a cinematic pull back to a calm, wide view under the ice.
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["ocean", "brin", "mike", "sub", "sparkles"]); water(w, f, { beams: 0.4, far: 28 });
  w.brin.set({ len: 4.9, f, tint: 0.3, flow: 0.4, crystals: 0.4 });
  const focus = BT.clone().add(v3(0, -2.6, 0)); sunLight(w, focus);
  const t = tween(l, 0, 150, E.inOutCubic), p = v3(1.7 + 1.6 * t, 2.2 + 0.4 * t, 3.4 + 4.0 * t);
  const SUBP = v3(1.05, 2.9, 1.0), wv = seg(f, 1236, 1244);
  subAt(w, f, SUBP, 2.6, { look: f < 1230 ? focus : p.clone(), joy: f > 1196, wave: wv, l, scale: 0.7 });
  if (f > 1200) sparkle(w, f, focus.clone().add(v3(0, 0.6, 0.2)), 0.6, 8, 11, 0.12);
  return { cam: look(P3(p), P3(focus.clone().add(v3(0.35, 0.35 * t, 0))), 46), bg: OCEAN, vig: 0.3, exposure: 1.02,
    pills: [TOP(l, "BUILT BY SINKING BRINE", "#c6a8ff", AT(1208, 9), 9999, 28)] };
};

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  st.renderer.localClippingEnabled = true;
  const w = memo(env, "brinicleWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "brinicleCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  layout(w); w.small.root.scale.setScalar(1);
  w.brin.om.uniforms.uFade.value = 0.9; w.brin.set({ len: 4, f, tint: 0.3 }); w.small.set({ len: 0.2, f, tint: 0.3 }); w.cut.set({ wall: 1, f });
  (w.props.glint.material as THREE.MeshBasicMaterial).opacity = 0;
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 900; cam.near = 0.01;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  w.scene.updateMatrixWorld(true);
  sky(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.28, "#020a18");
  if (out.labels) labels(ctx, env, cam, out.labels);
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = brinicleScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 50, kind: "chime", variant: "glint", label: "Mike spots it" },
  { frame: 200, kind: "chime", variant: "sparkle", label: "hollow" },
  { frame: 303, kind: "chime", variant: "sparkle", label: "freezes" },
  { frame: 462, kind: "chime", variant: "glint", label: "cold brine" },
  { frame: 562, kind: "whoosh", variant: "soft", label: "sinks" },
  { frame: 719, kind: "chime", variant: "sparkle", label: "ice forms" },
  { frame: 868, kind: "chime", variant: "glint", label: "seafloor" },
  { frame: 965, kind: "chime", variant: "sparkle", label: "hollow" },
  { frame: 1135, kind: "whoosh", variant: "soft", label: "metres" },
  { frame: 1240, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const brinicle: Film = {
  meta: { title: "The Icicle That Grows Underwater!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 100,
    score: { tempo: BPM, form: "surprise meet freeze dense sink chill grow hollow scale finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
