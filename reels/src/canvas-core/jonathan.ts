// THE WORLD'S OLDEST LIVING LAND ANIMAL. A ~52 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike the little robot wonders who the oldest living land animal is.
//   Transformation: he meets Jonathan, a giant tortoise, and learns his life: his home at Plantation
//                   House on Saint Helena, his blindness and good hearing, his face on a coin.
//   Payoff:         Jonathan gets an official birthday, December 4, and they celebrate.
// The token: the golden question mark of shot 1 becomes the golden glow of the birthday seal.
//
// Clock: the narration (ElevenLabs, voice Jessica; films/jonathan/narration.json, baked in
// jonathanVoice.ts) is measured first and every cut sits on the beat grid (100 bpm = 18 frames)
// just before its line. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./jonathanVoice";
import { jonathanScore } from "./jonathanScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, spring, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, groundY, setCloudy, showOnly, type World } from "./jonathanWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100, BEAT = 18;
const T = VOICE.timing;
const N = Math.ceil(T.totalFrames / BEAT) * BEAT;                      // 1548: the voice's length, up to the beat
const CUTS = [0, 144, 324, 486, 612, 738, 864, 1008, 1134, 1332, N];    // each just before its line, on the grid
const TITLES = ["OLDEST ANIMAL?", "MEET JONATHAN!", "RECORD HOLDER!", "PLANTATION HOUSE", "GOVERNOR RESIDENCE", "BLIND & NO SMELL", "GREAT HEARING!", "5-PENCE COIN!", "OFFICIAL BIRTHDAY", "DECEMBER 4TH!"];
const TITLE_ACCENT = ["#ffd23f", "#62f4ff", "#ffd23f", "#ffffff", "#ffffff", "#b9e8ff", "#7dff9a", "#e6ebf2", "#ffb52e", "#ff7eb6"];
const EVENTS = phrases(T, { shape: "9x16" });
const lineStart = (i: number) => T.lines[i].start;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
const sky = (ctx: Ctx, env: Env, top = "#5fb4ff", mid = "#a8dcff", low = "#e4f5e8") => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, top); g.addColorStop(0.45, mid); g.addColorStop(0.75, low); g.addColorStop(1, low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H); ctx.restore();
};
/** the scene's on-screen title: pops in with a bounce, sits in the top band clear of the phone's UI */
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  let px = 104; ctx.font = FONT(px, 800); const maxW = env.W * 0.74;
  const tw = ctx.measureText(TITLES[i]).width; if (tw > maxW) { px = Math.floor((px * maxW) / tw); ctx.font = FONT(px, 800); }
  const w = ctx.measureText(TITLES[i]).width, cx = env.W * 0.45, cy = env.H * 0.205;
  ctx.translate(cx, cy); ctx.rotate(-0.035 + wob); ctx.scale(k, k);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  // a chunky drop shadow, a dark navy outline, white face with the scene's accent on a lower band
  ctx.fillStyle = "rgba(15,20,60,0.55)"; ctx.fillText(TITLES[i], 5, 9);
  ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#16205a"; ctx.strokeText(TITLES[i], 0, 0);
  const g = ctx.createLinearGradient(0, -px * 0.45, 0, px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
  ctx.fillStyle = g; ctx.fillText(TITLES[i], 0, 0);
  ctx.globalAlpha = k > 0.5 ? 1 : 0;
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, px * 1.2, TITLES[i], "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(18,24,64,0.74)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };

/** blink every few seconds, seeded per character so the two never blink together */
const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; hat?: boolean; surprise?: number };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  const m = w.mike, breathe = Math.sin(f / 22) * 0.012;
  const p: Pose = { at: [o.at[0], groundY(o.at[0], o.at[2]) + o.at[1], o.at[2]], yaw: o.yaw ?? 0, lift: (o.lift ?? 0) + breathe, tilt: o.tilt ?? 0, lean: o.lean ?? 0, squash: o.squash ?? 0,
    arms: o.arms ?? {}, flags: { blink: o.joy ? 0 : blinkAt(f, 1), joy: !!o.joy, antenna: Math.sin(f / 7) * 0.12 + (o.lift ?? 0) * 1.2, hat: !!o.hat, glow: 0.5 + 0.5 * Math.sin(f / 5) } };
  if (o.look) p.look = { target: o.look, amount: 0.8 };
  pose(m.rig, p);
  const s = 1 + 0.35 * (o.surprise ?? 0); m.eyeL.scale.multiplyScalar(s); m.eyeR.scale.multiplyScalar(s);
  m.shadow.position.y = 0.006 - (o.lift ?? 0) - breathe; m.shadow.scale.setScalar(1 - Math.min(0.4, (o.lift ?? 0) * 1.5));
};
type JonOpts = { at: V3; yaw?: number; neck?: number; neckYaw?: number; headPitch?: number; cloudy?: number; droop?: number; horn?: boolean };
const poseJon = (w: World, f: number, o: JonOpts) => {
  const j = w.jon;
  j.root.position.set(o.at[0], groundY(o.at[0], o.at[2]) + o.at[1], o.at[2]); j.root.rotation.set(0, o.yaw ?? 0, 0);
  j.root.scale.set(1, 1 + Math.sin(f / 26) * 0.006, 1);                          // slow breathing
  j.neck.rotation.set(-(o.neck ?? 0.15), o.neckYaw ?? 0, 0);
  j.headPivot.rotation.set(o.headPitch ?? 0.1, 0, 0);
  const b = blinkAt(f, 4), droop = o.droop ?? 0.15;
  for (const lid of j.lids) lid.rotation.x = -0.35 + (0.95 * Math.max(b, droop));
  setCloudy(j, o.cloudy ?? 0); j.horn.visible = !!o.horn;
  j.jaw.rotation.x = 0;
};
/** grass and flowers sway in a breeze: a vertex shader driven by a uniform set from the frame */
const breeze = (w: World, f: number, k = 1) => {
  for (const im of [w.grass, w.flowers]) {
    const mat = im.material as THREE.MeshStandardMaterial & { userData: { t?: { value: number }; k?: { value: number } } };
    if (!mat.userData.t) {
      mat.userData.t = { value: 0 }; mat.userData.k = { value: 1 };
      mat.onBeforeCompile = (sh) => { sh.uniforms.uT = mat.userData.t!; sh.uniforms.uK = mat.userData.k!;
        sh.vertexShader = "uniform float uT;\nuniform float uK;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
          float sway = sin(uT * 1.7 + instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.45) * 0.5 + sin(uT * 3.1 + instanceMatrix[3].x * 1.3) * 0.2;
          transformed.x += sway * 0.09 * uK * max(0.0, position.y) / 0.22;`); };
      mat.customProgramCacheKey = () => "jonathan-breeze"; mat.needsUpdate = true;
    }
    mat.userData.t!.value = f / FPS; mat.userData.k!.value = k;
  }
};
const lightAt = (w: World, focus: THREE.Vector3, o: { key?: number; rimA?: number; rimB?: number; sky?: number } = {}) => {
  w.key.position.copy(focus).add(v3(6, 9, 7)); w.key.target.position.copy(focus); w.key.intensity = 2.7 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-6, 4, -7)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.2 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(7, 3, -6)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.4 * (o.rimB ?? 1);
  w.sky.intensity = 1.05 * (o.sky ?? 1);
};
const sparkle = (w: World, f: number, center: THREE.Vector3, radius: number, count: number, cam: THREE.Camera, seed = 1) => {
  const r = rand(seed); w.props.sparkles.visible = true;
  w.props.sparkles.children.forEach((s, i) => {
    if (i >= count) { s.visible = false; return; }
    const a = r() * Math.PI * 2, b = (r() - 0.5) * 2, ph = r() * 40, per = 26 + r() * 20, t = ((f + ph) % per) / per;
    s.visible = true; const rad = radius * (0.7 + 0.5 * r());
    s.position.set(center.x + Math.cos(a) * rad, center.y + b * radius * 0.8, center.z + Math.sin(a) * rad * 0.6);
    s.userData.spin = t * 1.5;
    s.scale.setScalar(Math.sin(Math.PI * t) * (0.6 + r() * 0.8));
  });
};
const confettiAt = (w: World, f: number, f0: number, area: { c: THREE.Vector3; w: number; h: number }, density = 1) => {
  const cf = w.props.confetti, seeds = cf.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), s = new THREE.Vector3();
  cf.visible = true;
  for (let i = 0; i < seeds.length; i++) {
    const [a, b, c, d, g] = seeds[i], on = a < density;
    const fall = 0.035 + 0.025 * b, t = f - f0 + c * 200;
    const y = area.c.y + area.h - ((t * fall) % (area.h + 0.5)), x = area.c.x + (a - 0.5) * area.w + Math.sin(t / 15 + g * 6) * 0.15, z = area.c.z + (d - 0.5) * area.w * 0.8;
    pos.set(x, y, z); e.set(t / (9 + 6 * b), t / (7 + 5 * g), t / 11); q.setFromEuler(e); s.setScalar(on && f >= f0 ? 1 : 0);
    m.compose(pos, q, s); cf.setMatrixAt(i, m);
  }
  cf.instanceMatrix.needsUpdate = true;
};

// ---------------------------------------------------------------- the frame
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => { cam: CamState; exposure?: number; sky?: [string, string, string]; vig?: number };
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "jonathanWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "jonathanCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  // every frame starts from the same neutral state: props hidden, characters at rest, no confetti
  showOnly(w.props, []); w.mike.rig.root.visible = true; w.jon.root.visible = true;
  breeze(w, f, 1);
  const out = fn(w, f, local, cam, len);
  // the shots are framed by their HORIZONTAL angle (what fits across a phone); three wants the vertical one
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  // lift the picture 7 % so the action sits between the title band and the subtitle band
  cam.setViewOffset(env.W, env.H, 0, env.H * 0.07, env.W, env.H); cam.updateMatrixWorld(true);
  // sparkles face the camera of THIS frame (placed above), never the last frame's
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  sky(ctx, env, ...(out.sky ?? ["#5fb4ff", "#a8dcff", "#e4f5e8"]));
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.22, "#1d2a4a");
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig); registerRig("jonathan", w.jon.root);
  if (checking()) runChecks(f, cam, env);
};

// 1 · OLDEST ANIMAL? Mike wonders beside a floating golden question mark. Slow dolly in.
const s1: ShotFn = (w, f, l, cam, len) => {
  w.jon.root.visible = false; showOnly(w.props, ["question", "sparkles"]);
  const q = w.props.question, pop = E.outBack(seg(l, 6, 22));
  q.position.set(0.85, 1.18 + Math.sin(l / 14) * 0.06, -0.2); q.rotation.set(0, Math.sin(l / 30) * 0.5, Math.sin(l / 20) * 0.06); q.scale.setScalar(0.62 * pop);
  const think = tween(l, 40, 58, E.inOutCubic), glance = Math.sin(l / 18) * (1 - think);
  poseMike(w, f, { at: [0, 0, 0], yaw: 0.25, look: v3(0.95 + glance * 1.2, 1.3, 1.5 - think * 1.6), tilt: -0.16 * think + 0.04 * Math.sin(l / 11),
    arms: { right: { offset: [-0.24, 0.1, 0.27], weight: think } } });
  sparkle(w, f, q.position, 0.6, 8, cam, 3);
  lightAt(w, v3(0, 0, 0));
  const base = look([0.6, 1.05, 4.3], [0.35, 0.92, 0], 34), k = Math.exp(Math.log(0.75) * tween(l, 0, len, E.inOutSine));
  return { cam: { ...base, pos: [base.target[0] + (base.pos[0] - base.target[0]) * k, base.target[1] + (base.pos[1] - base.target[1]) * k, base.target[2] + (base.pos[2] - base.target[2]) * k] } };
};

// 2 · MEET JONATHAN! The giant tortoise rests on a sunny lawn, Mike waves at us. Gentle pan right.
const s2: ShotFn = (w, f, l, cam, len) => {
  const wave = Math.sin(l / 3.2) * 0.09, up = tween(l, 4, 16, E.outBack);
  poseMike(w, f, { at: [-1.15, 0, 1.25], yaw: 0.35, joy: l > 20 && l < 140, look: v3(-0.5, 1.2, 6), lift: Math.max(0, Math.sin(l / 6)) * 0.03 * up,
    arms: { right: { offset: [0.06 + wave, 0.4, 0.06], weight: up } } });
  const rise = tween(l, 10, 60, E.inOutSine);
  poseJon(w, f, { at: [0.45, 0, -0.6], yaw: -0.45, neck: 0.05 + 0.3 * rise, neckYaw: 0.25 * rise + Math.sin(l / 40) * 0.05, headPitch: 0.12 - 0.15 * rise });
  lightAt(w, v3(0, 0, 0));
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-1.1 + 1.6 * t, 1.75, 6.9], [-0.55 + 0.9 * t, 1.0, 0], 38) };
};

// 3 · RECORD HOLDER! A golden trophy floats beside Jonathan, sparkling; Mike points. Low angle tilt up.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w.props, ["trophy", "sparkles"]);
  const tr = w.props.trophy, pop = E.outBack(seg(l, 8, 26));
  tr.position.set(1.45, 1.3 + Math.sin(l / 12) * 0.07, 0.7); tr.rotation.set(0.05, l / 40, 0); tr.scale.setScalar(0.55 * pop);
  poseJon(w, f, { at: [-0.75, 0, -0.9], yaw: 0.55, neck: 0.3, neckYaw: -0.15, headPitch: 0.0, droop: 0.25 });
  const point = tween(l, 18, 32, E.outBack);
  poseMike(w, f, { at: [0.75, 0, 2.0], yaw: -0.3, joy: l > 30, look: tr.position.clone(), lift: point * Math.max(0, Math.sin((l - 30) / 5)) * 0.04,
    arms: { right: { target: v3(1.45, 1.35, 0.7), weight: point }, left: { offset: [-0.05, 0.05, 0.05] } } });
  sparkle(w, f, tr.position.clone().add(v3(0, 0.35, 0)), 0.75, 14, cam, 7);
  lightAt(w, v3(0.5, 0, 0.5), { key: 1.05, rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutCubic);
  return { cam: look([0.35, 0.55, 5.6], [0.25, 0.75 + 0.85 * t, 0.2], 40) };
};

// 4 · PLANTATION HOUSE. A wide view of the white Georgian house among palms; Mike admires it. Crane up.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w.props, ["house", "palms"]);
  poseMike(w, f, { at: [0.9, 0, 2.6], yaw: Math.PI + 0.3, look: v3(0, 3, -16), arms: { left: { offset: [0.02, 0.06, 0.04] } } });
  poseJon(w, f, { at: [-3.4, 0, -6.5], yaw: 0.9, neck: -0.05, headPitch: 0.35, droop: 0.3 });
  lightAt(w, v3(0, 0, -8), { key: 1.05 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([1.6 + 0.2 * t, 1.0 + 4.2 * t, 6.4 + 1.5 * t], [0.4, 1.6 + 1.6 * t, -9 - 3 * t], 48), sky: ["#56aefc", "#9fd6ff", "#e8f6e6"] };
};

// 5 · GOVERNOR RESIDENCE. Mike, tour guide, holds the island map and presents the house. Orbit left.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w.props, ["house", "palms", "map"]);
  w.jon.root.visible = false;
  const present = tween(l, 10, 26, E.outBack);
  poseMike(w, f, { at: [0, 0, -5.4], yaw: 0.2, joy: l > 40, look: v3(1.5, 1.1, 1.0),
    arms: { left: { offset: [-0.12, 0.26, 0.1], weight: present }, right: { offset: [0.0, 0.12, 0.2] } } });
  // the map rides Mike's right hand: its left roll in the palm, the sheet facing the camera
  const hand = new THREE.Vector3(); w.mike.rig.limbs["arms.right"].end.getWorldPosition(hand);
  const mp = w.props.map; mp.position.copy(hand).add(v3(0.3, 0.12, 0.08)); mp.rotation.set(-0.15, 0.35, 0.08); mp.scale.setScalar(1);
  lightAt(w, v3(0, 0, -6));
  const a = 0.55 - 0.75 * tween(l, 0, len, E.inOutSine), R = 3.4, c: V3 = [0, 0.95, -5.4];
  return { cam: look([c[0] + Math.sin(a) * R, 1.15, c[2] + Math.cos(a) * R], [c[0] + 0.1, 1.2, c[2] - 1.2], 50) };
};

// 6 · BLIND & NO SMELL. Close on Jonathan resting his head in the grass, eyes milky. Slow push in.
const s6: ShotFn = (w, f, l, cam, len) => {
  w.mike.rig.root.visible = false;
  poseJon(w, f, { at: [0, 0, 0], yaw: 0.25, neck: 0.05, neckYaw: 0.1, headPitch: -0.12 + Math.sin(l / 30) * 0.03, cloudy: 1, droop: 0.42 });
  breeze(w, f, 1.8);
  lightAt(w, v3(0, 0, 1), { key: 0.85, rimA: 0.8, rimB: 2.2, sky: 1.1 });
  const head = new THREE.Vector3(); w.jon.headPivot.getWorldPosition(head);
  const t = tween(l, 0, len, E.inOutSine), d = 2.6 - 0.9 * t;
  return { cam: look([head.x + 0.55 * d / 2.6, head.y + 0.12 + 0.08 * (1 - t), head.z + d], [head.x, head.y + 0.08, head.z], 36), exposure: 0.97, vig: 0.3 };
};

// 7 · GREAT HEARING! Under a shade tree Jonathan perks up; Mike cups his ear; music notes drift. Floating static.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w.props, ["shadeTree", "notes"]);
  const perk = tween(l, 12, 34, E.outBack);
  poseJon(w, f, { at: [0.35, 0, -0.9], yaw: -0.35, neck: -0.1 + 0.5 * perk, neckYaw: -0.2 * perk, headPitch: 0.1 - 0.12 * perk, cloudy: 1, droop: 0.3 - 0.2 * perk });
  const cup = tween(l, 6, 20, E.outBack);
  poseMike(w, f, { at: [-1.25, 0, 0.9], yaw: 0.35, surprise: cup, tilt: 0.14 * cup, look: v3(0, 1.6, 6),
    arms: { right: { offset: [-0.02, 0.3, -0.05], weight: cup } } });
  w.props.notes.children.forEach((n, i) => {
    const sd = n.userData.seed as number, per = 70 + sd * 40, t = ((l + sd * 90) % per) / per;
    n.position.set(-0.6 + ((i * 0.37) % 1) * 2.4 + Math.sin(l / 14 + i) * 0.12, 0.9 + t * 1.7, 0.3 + ((i * 0.61) % 1) * 0.8);
    n.rotation.set(0, Math.sin(l / 20 + i) * 0.6, Math.sin(l / 9 + i) * 0.25); n.scale.setScalar(Math.sin(Math.PI * t) * 1.2);
  });
  lightAt(w, v3(0, 0, 0), { key: 0.8, rimA: 1.3 });
  const fl = Math.sin(l / 25) * 0.08;
  return { cam: look([-0.2 + fl, 1.25 + fl * 0.6, 5.6], [-0.25, 1.05, 0], 40) };
};

// 8 · 5-PENCE COIN! A big silver coin turns to show Jonathan in relief; Mike presents it. Slow orbit.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w.props, ["coin", "sparkles"]);
  w.jon.root.visible = false;
  const cn = w.props.coin, pop = E.outBack(seg(l, 4, 20)), t = tween(l, 0, len, E.inOutSine);
  cn.position.set(0.25, 1.35 + Math.sin(l / 16) * 0.05, 0); cn.scale.setScalar(0.72 * pop);
  const orbit = -0.7 + 1.0 * t;
  cn.rotation.set(0, orbit + Math.PI * 2 * (1 - E.outCubic(seg(l, 4, 60))) * 0.5, 0);
  const show = tween(l, 22, 36, E.outBack);
  poseMike(w, f, { at: [-0.45, 0, 0.8], yaw: 0.45, joy: l > 40, look: cn.position.clone(),
    arms: { right: { offset: [0.12, 0.28, 0.14], weight: show } } });
  sparkle(w, f, cn.position, 0.95, 12, cam, 11);
  lightAt(w, v3(0, 1, 0), { key: 1.1, rimA: 1.5, rimB: 1.6 });
  const R = 4.4;
  return { cam: look([0.2 + Math.sin(orbit) * R, 1.6, Math.cos(orbit) * R], [0.05, 1.3, 0], 40), sky: ["#6aa8ff", "#c3b5ff", "#ffe3f1"] };
};

// 9 · OFFICIAL BIRTHDAY. Mike holds up a big desk calendar with a glowing golden seal. Dolly out.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w.props, ["calendar", "seal", "confetti"]);
  w.jon.root.visible = false;
  const cal = w.props.calendar, lift = tween(l, 4, 22, E.outBack);
  cal.position.set(-0.4, 0.55 + 0.25 * lift, 0.3); cal.rotation.set(-0.05, 0.25, 0.03 * Math.sin(l / 18)); cal.scale.setScalar(0.85);
  const seal = w.props.seal; seal.scale.setScalar(1 + 0.08 * Math.sin(l / 6) * seg(l, 30, 40));
  const hold = new THREE.Vector3(-0.4 + 0.33, 0.55 + 0.25 * lift, 0.36);
  poseMike(w, f, { at: [0.4, 0, 0.35], yaw: -0.25, joy: l > 50, look: v3(-0.5, 0.9, 3),
    arms: { left: { target: hold }, right: { offset: [0.12, 0.36, 0.08], weight: tween(l, 26, 40, E.outBack) } } });
  confettiAt(w, f, CUTS[8] + 20, { c: v3(0, 0, 0.3), w: 4, h: 3.2 }, 0.35);
  lightAt(w, v3(0, 0, 0), { key: 1.05, rimA: 1.3 });
  const t = tween(l, 0, len, E.inOutCubic), d = 1.7 + 2.5 * t;
  return { cam: look([-0.1 + 0.3 * t, 0.95 + 0.25 * t, 0.3 + d], [-0.2 + 0.25 * t, 0.85 + 0.1 * t, 0.3], 38) };
};

// 10 · DECEMBER 4TH! Confetti rains; Mike in a party hat jumps for joy; Jonathan with a party horn. Fast tilt up.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w.props, ["confetti", "sparkles"]);
  const hop = Math.max(0, Math.sin(l / 5.5)) * 0.16, cheer = tween(l, 4, 12, E.outBack);
  poseMike(w, f, { at: [-0.95, 0, 1.1], yaw: 0.3, joy: true, hat: true, lift: hop, squash: hop > 0.01 ? 0.05 : -0.06 * Math.max(0, -Math.sin(l / 5.5)), look: v3(0, 1.4, 6),
    arms: { left: { offset: [-0.08, 0.42, 0.05], weight: cheer }, right: { offset: [0.08 + Math.sin(l / 3) * 0.05, 0.42, 0.05], weight: cheer } } });
  poseJon(w, f, { at: [0.75, 0, -0.55], yaw: -0.4, neck: 0.4 + Math.sin(l / 12) * 0.05, neckYaw: 0.2, headPitch: -0.05, cloudy: 1, droop: 0.1, horn: true });
  confettiAt(w, f, CUTS[9] - 120, { c: v3(0, 0, 0), w: 6, h: 4.5 }, 1);
  sparkle(w, f, v3(-0.2, 1.8, 0.4), 1.6, 18, cam, 13);
  lightAt(w, v3(0, 0, 0), { key: 1.1, rimA: 1.4, rimB: 1.2 });
  const t = E.outCubic(seg(l, 0, 40)), settle = tween(l, 40, len, E.inOutSine);
  return { cam: look([-0.05, 0.5 + 0.9 * t + 0.15 * settle, 6.1 - 0.5 * settle], [0.0, 0.1 + 1.05 * t, 0], 40), sky: ["#5fb4ff", "#b6dcff", "#fff0d6"] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(jonathanScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const jonathan: Film = {
  meta: { title: "The World's Oldest Living Land Animal", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 420,
    score: { tempo: BPM, form: "intro A A' B C finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
