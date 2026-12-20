// WEBB MAY HAVE FOUND THE FIRST STARS! A ~43 s vertical (9:16) 3D cartoon explainer about the Hebe announcement
// (December 18, 2026), narrated.
//
// Story in three sentences:
//   Setup:          in an orbital observatory Mike sees a faint galaxy on a hologram display: scientists may have found
//                   stars from the dawn of the universe; the evidence comes from the James Webb Space Telescope.
//   Transformation: the clue is a compact galaxy nicknamed Hebe, seen about 440 million years after the Big Bang; the
//                   first stars formed from almost pure hydrogen and helium, models suggest they averaged over a
//                   hundred times the Sun's mass, Webb's spectrum shows what they contain, and their explosions later
//                   seeded the heavier elements for new stars and planets.
//   Payoff:         the signals fit first-generation stars, but it is evidence, not final proof; Mike waves as we pull
//                   back through the stars to Webb: we are reading the universe's earliest chapters.
// The token: the compact pink-white-blue Hebe patch (1 display, 3, 7 source, 10 hologram) and Webb (2, 10).
//
// Honesty: every scientific scene is labelled ARTIST'S IMPRESSION; the scale compares MASS (the star is drawn no
// bigger than the heap of suns); "over one hundred" is a model average; the spectrum is abstract and false-colour;
// the last science shot says best fit, one team's analysis, not final proof.
//
// Clock: the narration (Kokoro, voice af_heart; films/webb/narration.json, baked in webbVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./webbVoice";
import { webbScore } from "./webbScore";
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
import { buildWorld, showOnly, TUNNEL_LEN, type World } from "./webbWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks ~104)
const T = VOICE.timing;
const N = 76 * BEAT;                                                             // 19 bars (1292): the voice (1253) up to the bar
const CUTS = [0, 6, 13, 18, 25, 34, 42, 49, 56, 65].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["BREAKING SPACE DISCOVERY", "DECEMBER 18, 2026", "MEET HEBE", "440 MILLION YEARS", "PRIMORDIAL STARS", "100 TIMES THE SUN?", "HOW WEBB KNOWS", "COSMIC ELEMENT FACTORIES", "EVIDENCE, NOT FINAL PROOF", "LOOKING BACK IN TIME"];
const TITLE_ACCENT = ["#ffd34a", "#7fe7ff", "#ff9ad8", "#ffb347", "#9fc8ff", "#ffd34a", "#7fe7ff", "#ffb347", "#c9a0ff", "#ffd34a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const SPACE: Sky = { top: "#03061a", mid: "#0a0f33", low: "#160b30" };
const OBS: Sky = { top: "#060c22", mid: "#0b1636", low: "#0e1a3c" };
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
const IMPRESSION = (l: number): Pill => ({ x: 0.5, y: 0.805, text: "ARTIST'S IMPRESSION", color: "#c9a0ff", k: seg(l, 4, 10), px: 24 });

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
/** Mike's pod (nose along +x after `yaw`), Mike in its dome; he faces the pod's +z side unless turned */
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

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; shake?: number; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "webbWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "webbCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const P = w.props;
  for (const o of [w.webb.root, w.pod.root, w.obs.root, w.deep.root, w.tunnel.root, w.birth.root, w.scale.root, w.spectro.root, w.nova.root, w.studio, P.mini, P.near, ...w.models.map((m) => m.root)]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.key.color.set("#fff1d8"); (P.stars.material as THREE.PointsMaterial).opacity = 0.95; (P.near.material as THREE.PointsMaterial).opacity = 0.9;
  w.fog.near = 200; w.fog.far = 400; w.fog.color.set("#0b1030");
  for (const m of P.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 400; cam.near = 0.05;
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
  pills(ctx, env, [...(out.pills ?? []), IMPRESSION(local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · BREAKING SPACE DISCOVERY. Inside an orbital observatory: a holographic telescope display floats beside Mike and
// shows a faint galaxy; its golden light falls on his face; on "first stars" the galaxy brightens and he turns to us,
// astonished. Fast push in.
const M1: V3 = [-0.55, 0, 0.45];
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "stars", "sparkles"]);
  const O = w.obs, wow = seg(l, AT(77, 0), AT(85, 0)); O.display.visible = O.projector.visible = O.beam.visible = true;
  (O.galaxy.material as THREE.MeshBasicMaterial).opacity = 0.3 + 0.12 * Math.sin(l / 7) + 0.55 * wow; O.galaxy.rotation.z = l * 0.004;
  O.galaxy.scale.setScalar(1 + 0.12 * wow); (O.beam.material as THREE.MeshBasicMaterial).opacity = 0.05 + 0.04 * wow;
  const disp = O.display.position.clone();
  const turn = tween(l, AT(74, 0), AT(84, 0), E.inOutSine), gasp = seg(l, AT(80, 0), AT(86, 0));
  const ball = ballAt(f, M1, false, 1);
  poseMike(w, f, { at: M1, yaw: 0.6 * (1 - turn) + 0.15 * turn, look: turn < 0.5 ? disp.clone().add(v3(0, -0.2, 1.6)) : v3(0, 1.1, 5), surprise: 0.3 + 0.5 * gasp, lift: 0.05 * gasp,
    arms: gasp > 0 ? { left: { target: ball.clone().add(v3(-0.3, 0.25, 0.25)), weight: gasp }, right: { target: ball.clone().add(v3(0.3, 0.25, 0.25)), weight: gasp } } : {} });
  if (l > AT(80, 0)) sparkle(w, f, disp, 0.6, 10, 3, 0.35);
  lightAt(w, v3(-0.3, 1.0, 0.5), { from: v3(2.2, 2.6, 1.6), fill: 0.7, rimA: 1.4, key: 1.1 }); w.key.color.set("#ffc870");
  const t = tween(l, 0, len, E.inOutCubic);
  return { cam: look([0.1, 1.2 - 0.15 * t, 6.2 - 2.0 * t], [0.0, 0.88 - 0.05 * t, 0], 46), bg: OBS, vig: 0.35,
    pills: [TOP(l, "A FAINT, DISTANT GALAXY", "#ffd34a", 14)] };
};

// 2 · DECEMBER 18, 2026. Open space: the golden James Webb Space Telescope (18 hexagonal mirror segments, a silver,
// five-layer sunshield) hangs against the stars; Mike watches from his little pod, never touching it. Wide orbital sweep.
const WEBB2 = v3(-0.7, -0.2, -1.6);
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pod", "webb", "stars", "sparkles"]);
  const W = w.webb; W.root.position.copy(WEBB2); W.root.rotation.set(0.05, 0.35, 0);
  const mirW = W.root.localToWorld(W.mirror.position.clone()), POD = v3(1.2, 1.75, 1.4);
  podAt(w, f, POD, Math.PI - 0.35, 0.55, { mikeYaw: -0.6 - (Math.PI - 0.35), look: mirW, joy: l > AT(201, 1) + 4, surprise: 0.4 * seg(l, AT(201, 1), AT(201, 1) + 6), thrust: 0.3 });
  if (l > AT(201, 1)) sparkle(w, f, mirW, 1.0, 12, 5, 0.4);
  lightAt(w, mirW, { from: mirW.clone().add(v3(4, 5, 7)), fill: 0.8, rimA: 1.6, key: 1.15 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.15 + 0.35 * t, R = 7.8, C = v3(0.0, 1.0, 0.0);
  return { cam: look([C.x + Math.sin(a) * R, 1.9 - 0.3 * t, C.z + Math.cos(a) * R], [C.x - 0.1, 1.05, C.z], 46), bg: SPACE, vig: 0.3, labels: [
    { at: mirW.clone().add(v3(0.5, 0.6, 0.2)), text: "18 GOLD MIRROR SEGMENTS", color: "#ffd34a", k: seg(l, AT(137, 1), AT(137, 1) + 8) * (1 - seg(l, AT(186, 1), AT(190, 1))), dx: 40, dy: -260 },
    { at: W.root.localToWorld(v3(-1.7, 0.1, 0.7)), text: "5-LAYER SUNSHIELD", color: "#c9a0ff", k: seg(l, AT(161, 1), AT(161, 1) + 8) * (1 - seg(l, AT(190, 1), AT(194, 1))), dx: 90, dy: -200 },
  ], pills: [TOP(l, "ANNOUNCED DEC 18, 2026", "#7fe7ff", AT(154, 1), AT(201, 1) - 4), TOP(l, "JAMES WEBB SPACE TELESCOPE", "#ffd34a", AT(201, 1), 9999, 32)] };
};

// 3 · MEET HEBE. A deep-field hologram full of tiny distant galaxies; a circle closes round one compact pink-white-blue
// patch: Hebe. Macro zoom.
const M3: V3 = [-1.25, 0, 1.25], DEEP3 = v3(0.05, 1.5, -0.2);
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "deep", "stars", "sparkles", "rings"]);
  const D = w.deep; D.root.position.copy(DEEP3);
  D.root.updateMatrixWorld(true);
  const hebeW = D.hebe.getWorldPosition(v3(0, 0, 0)), find = tween(l, AT(268, 2), AT(278, 2), E.outBack);
  D.ring.scale.setScalar(Math.max(0.001, 2.4 - 1.4 * find)); (D.ring.material as THREE.MeshBasicMaterial).color.set("#ffd36a").multiplyScalar(find > 0 ? 1.6 : 0.001);
  D.hebeGlow.scale.setScalar(1 + 0.5 * seg(l, AT(278, 2), AT(278, 2) + 6) * (0.7 + 0.3 * Math.sin(l / 3)));
  ringsAt(w, l, { at: hebeW.clone().add(v3(0, 0, 0.02)), q: new THREE.Quaternion(), starts: [AT(278, 2), AT(278, 2) + 8], speed: 0.012, life: 24, color: "#ff9ad8", opacity: 0.5, max: 0.4 });
  if (l > AT(278, 2)) sparkle(w, f, hebeW, 0.18, 6, 7, 0.12);
  poseMike(w, f, { at: M3, yaw: 0.7, look: l < AT(256, 2) ? DEEP3 : hebeW, surprise: 0.4 * seg(l, AT(278, 2), AT(278, 2) + 6), joy: l > AT(278, 2) + 10,
    arms: { right: { target: reach(ballAt(f, M3), hebeW, 0.55), weight: tween(l, AT(268, 2) - 6, AT(268, 2) + 4, E.outBack) } } });
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 5), fill: 0.7, rimA: 1.5 });
  const z = tween(l, 4, len, E.inOutCubic), p0 = v3(-0.15, 1.5, 5.4), p1 = hebeW.clone().add(v3(-0.05, -0.05, 1.25)), t0 = v3(-0.1, 1.35, 0), t1 = hebeW.clone().add(v3(0, -0.06, 0));
  return { cam: look(p0.lerp(p1, z).toArray() as V3, t0.lerp(t1, z).toArray() as V3, 46), bg: SPACE, vig: 0.32, labels: [
    { at: hebeW.clone().add(v3(0, 0.1, 0)), text: "HEBE", color: "#ff9ad8", k: seg(l, AT(278, 2), AT(278, 2) + 6), dx: 0, dy: -170 },
  ], pills: [TOP(l, "AN ANCIENT GALAXY", "#ff9ad8", AT(238, 2))] };
};

// 4 · 440 MILLION YEARS. A symbolic journey through time: an early universe that is hot and glowing everywhere (no
// explosion into empty space) cools and expands into gas clouds and then small young galaxies; Mike rides a tiny time
// capsule forward. Forward tracking.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pod", "tunnel", "stars"]);
  const U = w.tunnel, prog = seg(l, 0, len), podZ = 3 - (TUNNEL_LEN - 6) * E.inOutSine(prog) * 0.92;
  const ex = 1 + 0.55 * prog, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  U.base.forEach((b, i) => {
    const z = b.p.z, ahead = podZ - z, cool = Math.min(1, Math.max(0, 1 - seg(prog, 0.15, 0.6) * (b.kind === 0 ? 0.65 : 0)));
    const s = b.s * (b.kind === 2 ? 1 : 1 + 0.25 * prog), fade = Math.min(1, Math.max(0, (ahead + 1.5) / 2.5)) * Math.min(1, Math.max(0, 1 - (ahead - 28) / 8));
    q.setFromAxisAngle(v3(0, 0, 1), b.rot); m4.compose(v3(b.p.x * ex, (b.p.y - 0.4) * ex + 0.4, z), q, v3(s, s * b.e, 1)); U.puffs.setMatrixAt(i, m4);
    U.puffs.setColorAt(i, col.copy(b.col).multiplyScalar(cool * fade));
  });
  U.puffs.instanceMatrix.needsUpdate = true; if (U.puffs.instanceColor) U.puffs.instanceColor.needsUpdate = true;
  (w.props.stars.material as THREE.PointsMaterial).opacity = 0.95 * seg(prog, 0.35, 0.75);
  const POD = v3(0, 1.0, podZ);
  podAt(w, f, POD, Math.PI / 2, 0.6, { mikeYaw: 0.75, look: POD.clone().add(v3(0.6, 0.3, -3)), joy: prog > 0.6, surprise: 0.3 * seg(l, AT(332, 3), AT(332, 3) + 6), thrust: 1.0, tilt: 0.04 });
  lightAt(w, POD, { from: POD.clone().add(v3(3, 4, 3)), fill: 0.9, rimA: 1.4 }); w.key.color.set(new THREE.Color("#ffc88a").lerp(new THREE.Color("#e8f0ff"), seg(prog, 0.2, 0.6)));
  const hot = 1 - seg(prog, 0.12, 0.55);
  const bg = lerpSky({ top: "#03061a", mid: "#0a0f33", low: "#160b30" }, { top: "#ff9a4a", mid: "#ffc070", low: "#ff7a3a" }, hot);
  return { cam: look([POD.x + 0.2, POD.y + 0.25, POD.z + 2.6], [POD.x + 0.1, POD.y - 0.9, POD.z - 4], 46), bg, vig: 0.3, exposure: 1.0,
    pills: [TOP(l, "EARLY UNIVERSE: HOT EVERYWHERE", "#ffb347", 6, 44), TOP(l, "SPACE EXPANDS AND COOLS", "#9fc8ff", 50, AT(332, 3) - 4), TOP(l, "~440 MILLION YEARS AFTER THE BIG BANG", "#ffd34a", AT(332, 3), 9999, 28)] };
};

// 5 · PRIMORDIAL STARS. A miniature simulation: a gas cloud of hydrogen (pink) and helium (gold) collapses into three
// knots that ignite as blue-white young stars; Mike watches. Crane up.
const M5: V3 = [-0.85, 0, 0.3], BIRTH5 = v3(0.5, 0, -0.4);
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "birth", "stars", "sparkles"]);
  const B = w.birth; B.root.position.copy(BIRTH5); B.root.updateMatrixWorld(true);
  const c = E.inOutSine(seg(l, AT(443, 4), AT(500, 4))), ign = seg(l, AT(489, 4), AT(506, 4) + 6);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  B.seeds.forEach((s, i) => {
    const k = B.knots[s.knot], p = s.a.clone().lerp(k.clone().add(s.j.clone().multiplyScalar(1.2 - 0.9 * c)), c);
    p.add(v3(Math.sin(l / 17 + i) * 0.02, Math.cos(l / 19 + i * 1.3) * 0.02, 0).multiplyScalar(1 - c));
    const sz = (0.13 - 0.06 * c) * (1 - 0.6 * ign);
    m4.compose(p, q, v3(sz, sz, 1)); B.gas.setMatrixAt(i, m4);
    B.gas.setColorAt(i, col.set(s.he ? "#ffd36a" : "#ff7fae").multiplyScalar(0.8 * (1 - 0.65 * ign)));
  });
  B.gas.instanceMatrix.needsUpdate = true; if (B.gas.instanceColor) B.gas.instanceColor.needsUpdate = true;
  B.stars.forEach((g, i) => { const k = tween(l, AT(489, 4) + i * 5, AT(489, 4) + i * 5 + 12, E.outBack); g.scale.setScalar(Math.max(0.001, k * (1 + 0.08 * Math.sin(l / 3 + i)))); g.rotation.z = 0.4 + i; });
  const centre = B.root.localToWorld(v3(0, 1.4, 0)), k0 = B.root.localToWorld(B.knots[0].clone()), k1 = B.root.localToWorld(B.knots[1].clone());
  if (ign > 0.3) sparkle(w, f, centre, 0.6, 8, 9, 0.3);
  poseMike(w, f, { at: M5, yaw: 0.8, look: centre, surprise: 0.45 * seg(l, AT(489, 4), AT(489, 4) + 6), joy: l > AT(520, 4) });
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 5), fill: 0.7, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.05 + 0.1 * t, 0.7 + 1.0 * t, 5.5 - 0.2 * t], [-0.05, 1.05 - 0.1 * t, 0], 46), bg: SPACE, vig: 0.3, labels: [
    { at: k0, text: "HYDROGEN", color: "#ff7fae", k: seg(l, AT(544, 4), AT(544, 4) + 6), dx: -150, dy: -230 },
    { at: k1, text: "HELIUM", color: "#ffd36a", k: seg(l, AT(568, 4), AT(568, 4) + 6), dx: 140, dy: -170 },
  ], pills: [TOP(l, "SIMULATION", "#9fc8ff", 6, AT(540, 4) - 4), TOP(l, "ALMOST PURE HYDROGEN + HELIUM", "#ff9ad8", AT(544, 4), 9999, 30)] };
};

// 6 · 100 TIMES THE SUN? A balance: one blue-white massive star on the left pan, small golden suns pouring onto the right
// until, on "one hundred", the beam levels. Mass, not size. Mike points. Side-to-side tracking.
const M6: V3 = [-1.05, 0, 0.75], SC6 = v3(0.45, 0, -0.35);
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "scale", "stars", "sparkles", "rings"]);
  const S = w.scale; S.root.position.copy(SC6);
  const fill = seg(l, AT(607, 5), AT(659, 5)), n = Math.round(100 * fill);
  S.suns.count = n;
  const settle = l > AT(659, 5) ? 0.05 * Math.exp(-(l - AT(659, 5)) / 8) * Math.sin((l - AT(659, 5)) / 2) : 0;
  S.beam.rotation.z = 0.26 * (1 - E.inOutSine(fill)) + settle; S.panL.rotation.z = -S.beam.rotation.z; S.panR.rotation.z = -S.beam.rotation.z;
  S.root.updateMatrixWorld(true);
  const starW = S.star.getWorldPosition(v3(0, 0, 0)), heapW = S.panR.localToWorld(v3(0, -0.45, 0)), lvl = seg(l, AT(659, 5), AT(659, 5) + 8);
  ringsAt(w, l, { at: S.root.localToWorld(v3(0, 1.42, 0)), q: new THREE.Quaternion(), starts: [AT(659, 5), AT(659, 5) + 6], speed: 0.05, life: 20, color: "#ffd36a", opacity: 0.5 });
  if (l > AT(659, 5)) sparkle(w, f, heapW, 0.4, 8, 11, 0.3);
  const pt = l < AT(646, 5) ? starW : heapW;
  poseMike(w, f, { at: M6, yaw: 0.85, look: pt, surprise: 0.5 * lvl, joy: l > AT(687, 5), lift: 0.04 * lvl * (1 - seg(l, AT(659, 5) + 10, AT(659, 5) + 16)),
    arms: { right: { target: reach(ballAt(f, M6), pt, 0.55), weight: tween(l, AT(594, 5), AT(594, 5) + 8, E.outBack) * (1 - seg(l, AT(687, 5), AT(696, 5)) * 0.7) } } });
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 5), fill: 0.7, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), x = -0.45 + 0.6 * t;
  return { cam: look([x, 1.45, 5.9], [x * 0.5 + 0.05, 0.9, 0], 46), bg: SPACE, vig: 0.3, labels: [
    { at: starW, text: "ONE FIRST STAR", color: "#9fc8ff", k: seg(l, AT(618, 5), AT(618, 5) + 8), dx: -40, dy: -280 },
    { at: heapW.clone().add(v3(0, 0.1, 0)), text: n >= 100 ? "100 SUNS" : `${n} SUNS`, color: "#ffd36a", k: seg(l, AT(612, 5), AT(612, 5) + 8), dx: 40, dy: -330 },
  ], pills: [TOP(l, "MASS, NOT SIZE", "#9fc8ff", 6, AT(659, 5) - 4), TOP(l, ">100 SUN MASSES (MODEL AVERAGE)", "#ffd34a", AT(659, 5), 9999, 30)] };
};

// 7 · HOW WEBB KNOWS. A beam of light from the compact galaxy enters a stylised spectrometer and leaves as a false-colour
// rainbow; a screen draws an abstract spectrum: two strong peaks (hydrogen, helium) and nothing heavier. Follow the beam.
const M7: V3 = [-1.55, 0, 1.05];
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "spectro", "stars", "sparkles"]);
  const S = w.spectro;
  const go = seg(l, AT(727, 6), AT(747, 6)), out = seg(l, AT(754, 6), AT(764, 6)), draw = seg(l, AT(764, 6), AT(800, 6));
  S.ray.scale.set(Math.max(0.001, 1.47 * go), 1, 1); S.ray.visible = go > 0;
  S.fan.forEach((m, i) => { m.scale.set(Math.max(0.001, 1.0 * out), 1, 1); m.visible = out > 0; (m.material as THREE.MeshBasicMaterial).opacity = 0.8 * out; void i; });
  (S.detector.material as THREE.MeshBasicMaterial).color.setScalar(0.15 + 0.85 * out); (S.strip.material as THREE.MeshBasicMaterial).opacity = 0.9 * seg(l, AT(760, 6), AT(770, 6));
  S.curve.geometry.setDrawRange(0, Math.floor((S.curveCount * draw) / 3) * 3); S.curve.visible = draw > 0;
  S.root.updateMatrixWorld(true);
  const src = S.source.getWorldPosition(v3(0, 0, 0)), boxW = S.box.getWorldPosition(v3(0, 0, 0)), scr = S.screen.getWorldPosition(v3(0, 0, 0));
  const pk = S.peaks.map((p) => S.screen.localToWorld(p.clone()));
  if (draw > 0.6) sparkle(w, f, pk[0], 0.25, 6, 13, 0.22);
  const lookAt = l < AT(747, 6) ? src : l < AT(764, 6) ? boxW : scr;
  poseMike(w, f, { at: M7, yaw: 0.75, look: lookAt, surprise: 0.35 * seg(l, AT(764, 6), AT(764, 6) + 6), joy: l > AT(814, 6) });
  lightAt(w, v3(0, 1.2, 0), { from: v3(3, 6, 5), fill: 0.7, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), x = -1.15 + 2.0 * t;
  return { cam: look([x, 1.85 + 0.25 * t, 4.9], [x + 0.05, 1.6 + 0.25 * t, 0], 46), bg: SPACE, vig: 0.3, labels: [
    { at: src, text: "LIGHT FROM HEBE", color: "#ff9ad8", k: seg(l, AT(727, 6), AT(727, 6) + 8) * (1 - seg(l, AT(760, 6), AT(764, 6))), dx: 60, dy: -230 },
    { at: pk[0], text: "H", color: "#ff7fae", k: seg(l, AT(788, 6), AT(788, 6) + 6), dx: -70, dy: -110 },
    { at: pk[1], text: "He", color: "#ffd36a", k: seg(l, AT(800, 6), AT(800, 6) + 6), dx: 80, dy: -110 },
  ], pills: [TOP(l, "SPECTRUM · FALSE COLOUR", "#7fe7ff", AT(754, 6), AT(814, 6) - 4), TOP(l, "NO METALS DETECTED", "#5fe39a", AT(814, 6), 9999, 32)] };
};

// 8 · COSMIC ELEMENT FACTORIES. Far away, seen safely through the observatory window: a massive star ends as a glowing,
// non-graphic shell; its coloured debris (heavier elements) spreads, then dissolves into a new star with a dusty disk
// and a small rocky planet. Pullback and match dissolve.
const M8: V3 = [0.85, 0, -0.1], NOVA = v3(-0.1, 1.85, -9.5);
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "nova", "stars", "sparkles"]);
  const Nv = w.nova; Nv.root.position.copy(NOVA); w.obs.display.visible = w.obs.projector.visible = w.obs.beam.visible = false;
  const t0 = AT(849, 7), boom = seg(l, t0, t0 + 6), grow = E.outCubic(seg(l, t0, t0 + 55)), dis = E.inOutSine(seg(l, AT(900, 7), AT(930, 7)));
  Nv.flash.scale.setScalar(Math.max(0.001, (0.45 + 0.7 * boom) * (1 - 0.92 * seg(l, t0 + 4, t0 + 18)) * (l >= t0 - 12 ? 1 : 0.6)));
  (Nv.glow.material as THREE.MeshBasicMaterial).opacity = (0.3 + 0.5 * boom * (1 - seg(l, t0 + 8, t0 + 50))) * (1 - dis);
  Nv.shell.scale.setScalar(Math.max(0.001, (0.3 + 2.3 * grow) * (1 + 0.2 * dis))); Nv.shellMat.uniforms.uK.value = 0.9 * seg(l, t0, t0 + 4) * (1 - dis);
  const m4 = new THREE.Matrix4(), col = new THREE.Color(), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, 0, 0));
  Nv.seeds.forEach((s, i) => {
    const pOut = s.d.clone().multiplyScalar(2.4 * grow * s.sp), a = s.ang + l * 0.03 / Math.sqrt(s.rad);
    const pDisk = v3(Math.cos(a) * s.rad, 0, Math.sin(a) * s.rad).applyQuaternion(tilt);
    const p = pOut.lerp(pDisk, dis), sz = (0.18 + 0.1 * Math.sin(i)) * (l >= t0 ? 1 : 0.001) * (1 - 0.4 * dis);
    m4.compose(p, new THREE.Quaternion(), v3(sz, sz, 1)); Nv.debris.setMatrixAt(i, m4);
    Nv.debris.setColorAt(i, col.copy(s.col).multiplyScalar((l >= t0 ? 1 : 0) * (1 - 0.5 * dis)));
  });
  Nv.debris.instanceMatrix.needsUpdate = true; if (Nv.debris.instanceColor) Nv.debris.instanceColor.needsUpdate = true;
  const born = tween(l, AT(915, 7), AT(928, 7), E.outBack); Nv.star.scale.setScalar(Math.max(0.001, born));
  Nv.disk.scale.setScalar(Math.max(0.001, dis)); (Nv.disk.material as THREE.MeshBasicMaterial).opacity = 0.22 * dis;
  const pa = l * 0.035, pl = tween(l, AT(941, 7) - 4, AT(941, 7) + 8, E.outBack);
  Nv.planet.position.copy(v3(Math.cos(pa) * 1.35, 0, Math.sin(pa) * 1.35).applyQuaternion(tilt)); Nv.planet.scale.setScalar(Math.max(0.001, pl));
  const novaW = NOVA.clone();
  poseMike(w, f, { at: M8, yaw: Math.PI + 0.55, look: novaW, surprise: 0.5 * boom, joy: l > AT(941, 7) });
  lightAt(w, v3(0.5, 1, 0), { from: v3(-1, 7, -3.5), fill: 0.75, rimA: 1.2, key: 0.9 + 0.6 * boom * (1 - seg(l, t0 + 6, t0 + 30)) }); w.key.color.set("#ffd0a0");
  const z = tween(l, 0, len, E.inOutCubic);
  return { cam: look([1.55 + 0.3 * z, 1.15 + 0.1 * z, 3.6 + 2.0 * z], [0.15 - 0.2 * z, 0.85, -1.6], 46), bg: OBS, vig: 0.33, labels: [
    { at: novaW.clone().add(v3(1.6, 1.2, 0)), text: "CARBON, OXYGEN, IRON…", color: "#ffb347", k: seg(l, AT(891, 7), AT(891, 7) + 8) * (1 - seg(l, AT(912, 7), AT(916, 7))), dx: -260, dy: -150 },
  ], pills: [TOP(l, "FAR AWAY · SAFE DISTANCE", "#7fe7ff", 8, AT(882, 7) - 4), TOP(l, "HEAVIER ELEMENTS SPREAD", "#ffb347", AT(882, 7), AT(920, 7) - 4), TOP(l, "NEW STARS & ROCKY PLANETS", "#5fe39a", AT(920, 7), 9999, 30)] };
};

// 9 · EVIDENCE, NOT FINAL PROOF. Three competing hologram models on pedestals: ordinary stars, a black hole, first-
// generation stars; on "fit" the first-generation model glows as the best fit while the others fade. Side pan.
const M9: V3 = [-1.0, 0, 0.6], MX = [-0.4, 0.5, 1.4];
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "models", "stars", "sparkles", "rings"]);
  const best = seg(l, AT(986, 8), AT(995, 8)), fade = seg(l, AT(995, 8), AT(1013, 8));
  w.models.forEach((M, k) => {
    M.root.position.set(MX[k], 0, -0.45 - (k === 1 ? 0.2 : 0)); M.root.scale.setScalar(0.85); M.core.rotation.y = l * 0.01 * (k + 1);
    const on = k === 2 ? 1 + 0.6 * best * (0.75 + 0.25 * Math.sin(l / 4)) : 1 - 0.75 * fade;
    M.mats.forEach((m) => { if ((m as THREE.ShaderMaterial).uniforms?.uK) (m as THREE.ShaderMaterial).uniforms.uK.value = 0.6 * on; else (m as THREE.MeshBasicMaterial).opacity = Math.min(1, (m === M.halo.material ? 0.35 : 0.95) * on); });
    (M.ring.material as THREE.MeshBasicMaterial).color.set(k === 2 && best > 0 ? "#ffd36a" : "#62d8ff").multiplyScalar((k === 2 ? 1.2 + 0.6 * best : 1.2 * (1 - 0.6 * fade)));
    M.halo.scale.setScalar(k === 2 ? 1 + 0.35 * best : 1);
  });
  w.scene.updateMatrixWorld(true);
  const cw = w.models.map((M) => M.core.getWorldPosition(v3(0, 0, 0)));
  ringsAt(w, l, { at: w.models[2].root.localToWorld(v3(0, 0.52, 0)), starts: [AT(995, 8), AT(995, 8) + 8], speed: 0.04, life: 22, color: "#ffd36a", opacity: 0.5, max: 1.0 });
  if (best > 0.5) sparkle(w, f, cw[2], 0.45, 8, 17, 0.28);
  poseMike(w, f, { at: M9, yaw: 0.9, look: l < AT(986, 8) ? cw[1] : cw[2], joy: l > AT(1013, 8) && l < AT(1044, 8), surprise: 0.3 * seg(l, AT(1044, 8), AT(1050, 8)),
    arms: { right: { target: reach(ballAt(f, M9), cw[2], 0.55), weight: tween(l, AT(995, 8) - 4, AT(995, 8) + 6, E.outBack) * (1 - seg(l, AT(1040, 8), AT(1050, 8))) } } });
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 5), fill: 0.7, rimA: 1.5 });
  const t = tween(l, 0, len, E.inOutSine), x = -0.25 + 0.45 * t;
  return { cam: look([x, 1.4, 5.9], [x * 0.5 + 0.15, 0.85, 0], 46), bg: SPACE, vig: 0.3, labels: [
    { at: cw[0], text: "NORMAL STARS", color: "#ffd890", k: seg(l, AT(969, 8), AT(969, 8) + 8) * (1 - 0.6 * fade), dx: -10, dy: -200 },
    { at: cw[1], text: "BLACK HOLE", color: "#ff9a4a", k: seg(l, AT(974, 8), AT(974, 8) + 8) * (1 - 0.6 * fade), dx: 0, dy: -250 },
    { at: cw[2], text: best > 0.5 ? "BEST FIT" : "FIRST STARS", color: best > 0.5 ? "#ffd34a" : "#9fc8ff", k: seg(l, AT(979, 8), AT(979, 8) + 8), dx: -20, dy: -200 },
  ], pills: [TOP(l, "WHICH MODEL FITS?", "#9fc8ff", 6, AT(1056, 8) - 4), TOP(l, "ONE TEAM'S ANALYSIS · MORE DATA NEEDED", "#c9a0ff", AT(1056, 8), 9999, 26)] };
};

// 10 · LOOKING BACK IN TIME. Mike waves from his pod beside a small hologram of Hebe; we pull back through the stars until
// the golden Webb shines in the distance. Pullback.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pod", "mini", "near", "stars", "webb", "sparkles"]);
  const POD = v3(-0.35, 1.0, 0), MINI = v3(0.75, 1.55, 0.25);
  const wv = tween(l, AT(1201, 9) - 4, AT(1201, 9) + 6, E.outBack) * (1 - tween(l, len - 22, len - 10, E.inOutSine));
  podAt(w, f, POD, 0.2, 0.75, { mikeYaw: -0.15, look: l < AT(1161, 9) ? MINI : v3(0, 1.3, 8), joy: l > AT(1161, 9), wave: wv, l, thrust: 0.4 });
  w.props.mini.position.copy(MINI).add(v3(0, 0.04 * Math.sin(l / 11), 0)); w.props.mini.scale.setScalar(0.55); w.props.mini.rotation.y = 0;
  const W = w.webb; W.root.position.set(-4.6, 4.2, -15); W.root.rotation.set(0.08, 0.45, 0);
  w.props.near.position.set(0, 0, 0);
  sparkle(w, f, MINI, 0.35, 8, 19, 0.2);
  lightAt(w, POD, { from: POD.clone().add(v3(3, 5, 6)), fill: 0.9, rimA: 1.4 });
  const z = tween(l, 18, len - 4, E.inOutCubic), p0 = v3(0.55, 1.4, 3.9), p1 = v3(1.2, 2.3, 11.5), t0 = v3(0.3, 1.2, 0), t1 = v3(-1.5, 1.9, -5);
  return { cam: look(p0.lerp(p1, z).toArray() as V3, t0.lerp(t1, z).toArray() as V3, 46), bg: SPACE, vig: 0.28, exposure: 1.05, labels: [
    { at: W.root.localToWorld(W.mirror.position.clone()), text: "JAMES WEBB", color: "#ffd34a", k: seg(l, AT(1170, 9), AT(1170, 9) + 8) * (1 - seg(l, AT(1201, 9) - 6, AT(1201, 9))), dx: 0, dy: -150 },
  ], pills: [TOP(l, "LIGHT THAT TRAVELLED OVER 13 BILLION YEARS", "#ffd34a", 8, AT(1201, 9) - 6, 26)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = webbScore(), MUSIC = filmAudio(SCORE, N / FPS);
// soft, non-diegetic accents only
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 80, kind: "chime", variant: "glint", label: "first stars" },
  { frame: 201, kind: "chime", variant: "sparkle", label: "Webb" },
  { frame: 278, kind: "chime", variant: "glint", label: "Hebe" },
  { frame: 306, kind: "whoosh", variant: "soft", label: "into the past" },
  { frame: 659, kind: "chime", variant: "sparkle", label: "one hundred" },
  { frame: 764, kind: "chime", variant: "glint", label: "the spectrum" },
  { frame: 995, kind: "chime", variant: "glint", label: "best fit" },
  { frame: 1201, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const webb: Film = {
  meta: { title: "Webb May Have Found the First Stars!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 80,
    score: { tempo: BPM, form: "mystery wonder lookback birth reveal spectrum factories evidence finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
