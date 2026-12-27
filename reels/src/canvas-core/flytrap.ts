// THE PLANT THAT CAN COUNT! A ~44 s vertical (9:16) 3D cartoon explainer about the Venus flytrap (Dionaea muscipula)
// counting the electrical signals from its trigger hairs, narrated. Established research (Böhm et al. 2016, Current
// Biology; Scherzer et al. 2019, Nature Plants), not a new discovery.
//
// Story in three sentences:
//   Setup:          Mike finds an open flytrap in a sunny bog; inside each trap are a few tiny trigger hairs.
//   Transformation: a fly bends a hair and the leaf fires one electrical signal (one dot lights): not enough, the trap
//                   stays open; a second signal soon after and it snaps shut; movement inside keeps firing signals,
//                   and by five the glands switch on digestive enzymes and take up nutrients its poor soil lacks.
//   Payoff:         no brain and no arithmetic, just cells that respond as signals add up: two to close, five to digest.
// The token: the row of five signal dots (shots 3-10), lit one at a time.
//
// Rendering: a frame-pure post chain (three-core/post.ts): HDR target, depth of field, bloom, crepuscular rays from the
// visible sky plus sun-phase haze, ACES tone mapping and a colour grade per shot. The world (flytrapWorld.ts) has a
// noise-displaced terrain, a procedural flytrap, instanced foliage, PBR materials, PCF soft shadow maps, a water
// shader, HDR emissives (the dots, the pulse, the glands) and particle systems (motes, enzymes, nutrients).
//
// Honesty: the electrical signal is invisible in reality; the pulse ring and the dots are illustrations; the gland
// cutaway and its icons are symbolic; the "five" threshold comes from lab stimulation experiments; one touch can
// sometimes fire two signals, so the film counts SIGNALS, not touches; the hairs are drawn a little large; the fly is
// shown walking, then the camera cuts away once the trap closes (no distress, nothing graphic); no person triggers it.
//
// Clock: the narration (Kokoro, voice af_heart; films/flytrap/narration.json, baked in flytrapVoice.ts) is measured
// first; every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./flytrapVoice";
import { flytrapScore } from "./flytrapScore";
import { filmAudio } from "./music/render";
import { filmSfx } from "./music/sfxMix";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { memo, stage } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, walkCycle, type Pose, type LimbPose } from "../three-core/rig";
import { grain } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, groundH, type World } from "./flytrapWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 89 * BEAT;                                                             // the voice (1334) on the 22-bar score + a beat: 1335
const CUTS = [0, 8, 16, 25, 35, 42, 52, 60, 69, 78].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["A PLANT THAT CAN COUNT?!", "TINY TRIGGER HAIRS", "ONE ELECTRICAL SIGNAL", "ONE IS USUALLY NOT ENOUGH", "TWO SIGNALS: SNAP!", "THE COUNT CONTINUES", "FIVE SIGNALS: DIGESTION", "NUTRIENTS FROM INSECTS", "NO BRAIN REQUIRED", "NATURE'S LIVING COUNTER"];
const TITLE_ACCENT = ["#9fe86a", "#ffd34a", "#6cffc0", "#ffd34a", "#ff8a6a", "#6cffc0", "#ff9a5a", "#9fe86a", "#ffd34a", "#9fe86a"];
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
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(10,26,16,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(10,28,18,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const NOTE = ["ILLUSTRATION · NOT ACTUAL FOOTAGE", "ILLUSTRATION · HAIRS ENLARGED FOR CLARITY", "SIGNAL VISUALISED · NOT VISIBLE IN REALITY", "DOTS = SIGNALS COUNTED (ILLUSTRATIVE)",
  "ILLUSTRATION · SIGNALS SHOWN AS DOTS", "ILLUSTRATION · NO INSECT DETAIL SHOWN", "SIMPLIFIED · FROM LAB STIMULATION EXPERIMENTS", "SIMPLIFIED DIAGRAM · ICONS ARE SYMBOLIC", "ANALOGY · NO BRAIN, NO ARITHMETIC", "ILLUSTRATION · SIMPLIFIED SCIENCE"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#9fe86a", k: seg(l, 4, 10), px: 22 });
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
const wp = (o: THREE.Object3D) => o.getWorldPosition(v3(0, 0, 0));

// ---------------------------------------------------------------- the layout (constant; set every frame so any frame renders alone)
const GD = v3(0, 30, 40);                                                 // the gland cutaway (shown alone, against a dark backdrop)
const MZ = v3(1.0, groundH(1.0, 3.0), 3.0);                             // Mike's meter-and-abacus spot on the moss
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const yawTo = (a: V3 | THREE.Vector3, p: THREE.Vector3) => { const ax = Array.isArray(a) ? a[0] : a.x, az = Array.isArray(a) ? a[2] : a.z; return Math.atan2(p.x - ax, p.z - az); };
const layout = (w: World) => {
  w.plant.root.position.set(0, groundH(0, 0) - 0.01, 0); w.plant.root.rotation.set(0, 0, 0);
  w.glands.root.position.copy(GD); w.meter.root.position.copy(MZ).add(v3(0.75, 0, 0)); w.meter.root.rotation.set(0, -0.25, 0);
  w.dots.root.position.set(0, -50, 0); w.lens.position.set(0, -50, 0); w.fly.root.position.set(0, -50, 0);
  w.scene.updateMatrixWorld(true);
};
/** trap-local (the hero trap: x along its midrib, y up, z across) to world */
const TL = (w: World, x: number, y: number, z: number) => w.plant.hero.root.localToWorld(v3(x, y, z));
const camL = (w: World, p: [number, number, number], t: [number, number, number], fov: number) => look(P3(TL(w, ...p)), P3(TL(w, ...t)), fov);
const onGround = (w: World, x: number, z: number) => { const p = TL(w, x, 0, z); p.y = groundH(p.x, p.z); return p; };
const pulseAt = (f: number, a: number, len = 44) => ({ r: 1.35 * E.outCubic(seg(f, a, a + len)), k: seg(f, a, a + 3) * (1 - seg(f, a + len * 0.6, a + len * 1.2)) });
const brush = (f: number, a: number) => seg(f, a - 4, a + 2) * (1 - seg(f, a + 10, a + 26));
/** stand the fly on the far lobe's inner face at (u, v), heading along +u (dir 1) or -u */
const flyOn = (w: World, f: number, u: number, v: number, dir: number, walk: number) => {
  const T = w.plant.hero, side = -1, p = T.surf(side, u, v, 0.008), n = T.norm(side, u, v), fwd = T.surf(side, u + 0.02 * dir, v).sub(T.surf(side, u, v)).normalize();
  fwd.addScaledVector(n, -fwd.dot(n)).normalize(); const x = n.clone().cross(fwd).normalize(), m = new THREE.Matrix4().makeBasis(x, n, fwd);
  const q = new THREE.Quaternion().setFromRotationMatrix(m), wq = T.root.getWorldQuaternion(new THREE.Quaternion());
  w.fly.root.visible = true; w.fly.root.position.copy(T.root.localToWorld(p)); w.fly.root.quaternion.copy(wq.multiply(q)); w.fly.root.scale.setScalar(1); w.fly.set({ f, walk });
  w.fly.root.updateMatrixWorld(true); return w.fly.root.position.clone();
};
type DotsAt = { lit: number[]; sx: number; sy: number; d?: number };
const sun = (w: World, focus: THREE.Vector3, size = 3) => {
  w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(w.SUN, 15); w.key.intensity = 2.9;
  const c = w.key.shadow.camera as THREE.OrthographicCamera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * size / 4096) * 1.5;
  w.rim.target.position.copy(focus); w.rim.position.copy(focus).add(v3(-4, 3, -6)); w.rim.intensity = 1.1;
  w.bounce.target.position.copy(focus); w.fill.intensity = 0.6; w.bounce.intensity = 0.5;
};
const GOLD: PostOpts = { bloom: 0.45, threshold: 1.3, knee: 0.6, rays: 0.75, haze: 0.004, hazeColor: "#d9dcc0", hazePhase: 0.72, sunColor: "#ffe2b0",
  grade: { exposure: 1.0, temp: 0.36, tint: -0.03, contrast: 1.12, pivot: 0.42, saturation: 0.96, vibrance: 0.1, split: 0.5, shadows: "#3a7a80", highlights: "#ffbe5a", lift: [0.015, 0.014, 0.01], vignette: 0.32 } };
const LAB: PostOpts = { clear: "#5d9a78", bloom: 0.85, threshold: 0.9, knee: 0.6, rays: 0, haze: 0,
  grade: { exposure: 1.05, temp: 0.08, contrast: 1.1, pivot: 0.4, saturation: 1.1, vibrance: 0.2, split: 0.35, shadows: "#1f6a5a", highlights: "#ffd090", vignette: 0.45 } };

// 1 · A PLANT THAT CAN COUNT?! Low behind Mike on the moss, a quick push past him to an open flytrap in the sunny bog.
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["bog", "plant", "mike"]);
  const MK = onGround(w, -0.75, 1.75), trapC = TL(w, 0, 0.2, 0);
  poseMike(w, f, { at: P3(MK), scale: 0.55, yaw: yawTo(MK, trapC), look: trapC, surprise: tween(f, 20, 28, E.outBack) * (1 - seg(f, 70, 86)), joy: f > 92 });
  const t = tween(l, 30, 84, E.inOutCubic), p0: [number, number, number] = [-1.35, 0.62, 3.35], p1: [number, number, number] = [0.12, 0.72, 1.5];
  const p = p0.map((a, i) => a + (p1[i] - a) * t) as [number, number, number], tg: [number, number, number] = [-0.45 + 0.45 * t, 0.38 - 0.2 * t, 1.0 - 1.0 * t];
  const cam = camL(w, [p[0] + 0.05 * Math.sin(l / 40), p[1], p[2]], tg, 44 - 4 * t);
  sun(w, trapC, 3.2);
  const focus = 3.0 - 1.4 * t;
  return { cam, focus: trapC, post: { ...GOLD, dof: { focus: Math.max(0.8, focus), aperture: 0.55 } },
    pills: [TOP(l, "DIONAEA MUSCIPULA", "#9fe86a", AT(97, 0), 9999, 30)] };
};

// 2 · TINY TRIGGER HAIRS. A slow macro orbit over the open lobes, the focus racking from the marginal cilia on the near
// rim to the slender trigger hairs inside (normally three per lobe); Mike watches through a magnifier.
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["bog", "plant", "mike", "lens"]);
  const T = w.plant.hero, trapC = TL(w, 0, 0.15, 0);
  const a = 0.3 - 0.5 * tween(l, 0, 120, E.inOutSine), R = 1.2, cam = camL(w, [Math.cos(a) * R + 0.1, 0.88, Math.sin(a) * R], [0.0, 0.1, 0], 40);
  const MK = onGround(w, 0.45, 1.0), mb = ballAt(f, P3(MK), false, 0.5);
  const lensAt = reach(mb, trapC, 0.32).add(v3(0, 0.08, 0));
  poseMike(w, f, { at: P3(MK), scale: 0.5, yaw: yawTo(MK, trapC), look: trapC, arms: { right: { target: lensAt, weight: seg(f, 126, 140) } }, joy: f > 205 });
  w.lens.position.copy(lensAt); w.lens.lookAt(trapC); w.lens.scale.setScalar(0.55 * seg(f, 126, 140));
  sun(w, trapC, 2.2);
  const near = TL(w, 0.42, 0.3, 0.3), far = T.root.localToWorld(T.hairBase(3)), cp = v3(...cam.pos);
  const df = cp.distanceTo(near) + (cp.distanceTo(far) - cp.distanceTo(near)) * tween(f, 172, 190, E.inOutSine);
  return { cam, focus: trapC, post: { ...GOLD, rays: 0.35, dof: { focus: df, aperture: 0.9, max: 16 } }, labels: [
    { at: TL(w, 0.3, 0.42, 0.42), text: "MARGINAL CILIA", color: "#bfe86a", k: seg(f, 146, 154) * (1 - seg(f, 178, 184)), dx: -170, dy: -170 },
    { at: T.root.localToWorld(T.hairBase(3).add(v3(0, 0.1, 0))), text: "TRIGGER HAIRS", color: "#ffd34a", k: seg(f, 186, 194), dx: 120, dy: -230 },
    { at: T.root.localToWorld(T.hairBase(4).add(v3(0, 0.1, 0))), text: "", color: "#ffd34a", k: 0 },
  ], pills: [TOP(l, "USUALLY 3 PER LOBE", "#ffd34a", AT(205, 1), 9999, 30)] };
};

// 3 · ONE ELECTRICAL SIGNAL. A small fly walks across the far lobe and brushes a trigger hair: an (illustrative) pulse
// spreads from the hair's base through the leaf's cells; the first dot lights; the trap stays open.
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["bog", "plant", "fly", "dots"]);
  const T = w.plant.hero, mv = tween(f, 240, 262, E.inOutSine) * 0.72 + 0.1 * tween(f, 300, 370, E.inOutSine);
  const u = -0.95 + mv * 0.85, fp = flyOn(w, f, u, 0.56, 1, f < 264 || f > 300 ? 1 : 0.2);
  const pu = pulseAt(f, 301);
  T.set({ open: 1, f, bend: [0, 0, 0, brush(f, 260), 0, 0], pulses: [{ hair: 3, ...pu }] });
  const back = tween(l, 50, 110, E.inOutCubic), tc = T.root.worldToLocal(fp.clone());
  const cam = camL(w, [tc.x + 1.0 + 0.35 * back - tc.x * back, 0.72 + 0.2 * back, tc.z * 0.4 * (1 - back) + 0.12], [tc.x * (1 - back), tc.y * (1 - back) + 0.1 * back, tc.z * (1 - back) - 0.05 * back], 40);
  sun(w, TL(w, 0, 0.2, 0), 2.2);
  const cp = v3(...cam.pos), df = cp.distanceTo(v3(...cam.target));
  return { cam, focus: fp, post: { ...GOLD, rays: 0.3, dof: { focus: df, aperture: 0.8, max: 14 } },
    dots: { lit: [seg(f, 329, 334)], sx: 0.5, sy: 0.34 }, labels: [
    { at: T.root.localToWorld(T.hairBase(3).add(v3(0, 0.06, 0))), text: "HAIR BENT", color: "#ffd34a", k: seg(f, 260, 266) * (1 - seg(f, 296, 302)), dx: 160, dy: -170 },
    { at: T.root.localToWorld(T.hairBase(3)), text: "ELECTRICAL SIGNAL", color: "#6cffc0", k: seg(f, 317, 323), dx: -40, dy: 210 },
  ] };
};

// 4 · ONE IS USUALLY NOT ENOUGH. Held on the same open trap after the first pulse: one dot lit in the status row; Mike
// gestures to the still-open lobes; the fly rests by the hair.
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["bog", "plant", "fly", "dots", "mike"]);
  const T = w.plant.hero; flyOn(w, f, -0.3, 0.56, 1, 0.15 * Math.max(0, Math.sin(f / 9)));
  T.set({ open: 1, f, pulses: [] });
  const trapC = TL(w, 0, 0.2, 0), MK = onGround(w, 0.95, 0.85), mb = ballAt(f, P3(MK), false, 0.5);
  poseMike(w, f, { at: P3(MK), scale: 0.5, yaw: yawTo(MK, trapC), look: trapC, arms: { right: { target: reach(mb, trapC, 0.3), weight: seg(f, 455, 466) * (1 - seg(f, 505, 516)) } }, joy: f > 496 });
  const s = tween(l, 0, 150, E.inOutSine), cam = camL(w, [1.55 + 0.1 * s, 1.0 + 0.12 * s, 0.25 + 0.15 * s], [0, 0.22 + 0.1 * s, 0], 44);
  sun(w, trapC, 2.4);
  const df = v3(...cam.pos).distanceTo(trapC);
  return { cam, focus: trapC, post: { ...GOLD, rays: 0.45, dof: { focus: df, aperture: 0.6 } },
    dots: { lit: [1], sx: 0.5, sy: 0.34 }, labels: [], dotLabels: [{ i: 0, text: "1 SIGNAL: PRIMED", color: "#6cffc0", k: seg(f, 391, 399), dy: -120 }],
    pills: [TOP(l, "THE TRAP STAYS OPEN", "#ffd34a", AT(458, 3), AT(494, 3), 30), TOP(l, "SAVING ENERGY", "#9fe86a", AT(496, 3), 9999, 30)] };
};

// 5 · TWO SIGNALS: SNAP! The fly brushes a second hair; the second dot lights; a quick push in, and the lobes snap shut
// along the hinge (about a tenth of a second), the cilia interlacing loosely. Cut away at once.
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["bog", "plant", "fly", "dots"]);
  const T = w.plant.hero, mv = tween(f, 525, 546, E.inOutSine);
  const close = E.inCubic(seg(f, 604, 609)), open = 1 - close + 0.06 * Math.sin(Math.PI * seg(f, 609, 618)) * close;
  if (f < 606) flyOn(w, f, -0.3 + 0.3 * mv, 0.56 - 0.24 * mv, 1, f < 548 ? 1 : 0.1);
  T.set({ open, f, bend: [0, 0, 0, 0, 0, brush(f, 544)], pulses: [{ hair: 5, ...pulseAt(f, 551, 40) }] });
  const trapC = TL(w, 0, 0.18, 0), pin = tween(l, 30, 76, E.inOutCubic), side = tween(f, 607, 626, E.inOutCubic), shake = f >= 604 && f < 614 ? Math.sin(f * 2.7) * 0.012 * (1 - seg(f, 604, 614)) : 0;
  const pA: [number, number, number] = [1.45 - 0.35 * pin, 0.95 - 0.2 * pin, 0.08], pB: [number, number, number] = [0.9, 0.42, 1.1];
  const p = pA.map((a, i) => a + (pB[i] - a) * side) as [number, number, number];
  const cam = camL(w, [p[0] + shake, p[1] + shake, p[2]], [0.05, 0.16 - 0.04 * side, 0], 42);
  sun(w, trapC, 2.2);
  return { cam, focus: trapC, post: { ...GOLD, rays: 0.4, dof: { focus: v3(...cam.pos).distanceTo(trapC), aperture: 0.6 } },
    dots: { lit: [1, seg(f, 551, 556)], sx: 0.5, sy: 0.34 }, dotLabels: [{ i: 1, text: "2 SIGNALS CLOSE TOGETHER: CLOSURE", color: "#ff9a6a", k: seg(f, 560, 568), dy: -120 }],
    labels: [{ at: TL(w, 0.1, 0.5, 0), text: "CILIA INTERLACE", color: "#bfe86a", k: seg(f, 616, 620), dx: 150, dy: 140 }] };
};

// 6 · THE COUNT CONTINUES. The closed trap, intact, in a slow side orbit; two more dots light as movement inside fires
// more signals. Nothing of the insect is shown.
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["bog", "plant", "dots"]);
  const T = w.plant.hero; T.set({ open: 0, f });
  const trapC = TL(w, 0, 0.2, 0), a = 0.7 + 0.5 * tween(l, 0, 150, E.inOutSine), R = 1.45;
  const cam = camL(w, [Math.sin(a) * R, 0.5 + 0.08 * Math.sin(l / 50), Math.cos(a) * R], [0.0, 0.25, 0], 42);
  sun(w, trapC, 2.2);
  return { cam, focus: trapC, post: { ...GOLD, rays: 0.6, dof: { focus: v3(...cam.pos).distanceTo(trapC), aperture: 0.55 } },
    dots: { lit: [1, 1, seg(f, 693, 698), seg(f, 745, 750)], sx: 0.5, sy: 0.34 },
    labels: [{ at: TL(w, 0, 0.3, 0), text: "MOVEMENT INSIDE", color: "#ffd34a", k: seg(f, 650, 658) * (1 - seg(f, 700, 706)), dx: -140, dy: 220 }],
    pills: [TOP(l, "MORE SIGNALS", "#6cffc0", AT(693, 5), AT(742, 5), 30), TOP(l, "PREY IS THERE", "#ffd34a", AT(745, 5), 9999, 30)] };
};

// 7 · FIVE SIGNALS: DIGESTION. The fifth dot lights; Mike compares the row; then a macro zoom into a simplified cutaway
// of the inner leaf surface: digestive glands switch on, symbolic enzyme icons leave them.
const s7: ShotFn = (w, f, l) => {
  if (f < 838) {
    showOnly(w, ["bog", "plant", "dots", "mike"]); const T = w.plant.hero; T.set({ open: 0, f });
    const trapC = TL(w, 0, 0.2, 0), MK = onGround(w, 0.85, 1.05), mb = ballAt(f, P3(MK), false, 0.5);
    const cam = camL(w, [0.35, 0.72, 1.85 - 0.25 * tween(l, 0, 58, E.inOutSine)], [0.25, 0.42, 0], 44);
    sun(w, trapC, 2.4);
    return { cam, focus: trapC, post: { ...GOLD, rays: 0.5, dof: { focus: v3(...cam.pos).distanceTo(trapC), aperture: 0.5 } },
      mike: { at: MK, mb, look: "dots" }, dots: { lit: [1, 1, 1, 1, seg(f, 787, 792)], sx: 0.5, sy: 0.34 },
      dotLabels: [{ i: 4, text: "5 SIGNALS: DIGESTIVE RESPONSE", color: "#ff9a5a", k: seg(f, 796, 804), dy: -120, dx: -260 }],
      pills: [TOP(l, "SEEN IN LAB EXPERIMENTS", "#bfe86a", AT(820, 6), 9999, 28)] };
  }
  showOnly(w, ["glands"]);
  const en = seg(f, 846, 872); w.glands.set({ f, enzymes: en, nutrients: 0 });
  const z = tween(f, 838, 900, E.outCubic), C = GD.clone().add(v3(0.1, 0.05, 0));
  const cam = look(P3(C.clone().add(v3(0.25 - 0.1 * z, 1.5 - 0.6 * z, 3.0 - 1.4 * z))), P3(C.clone().add(v3(0, 0.05, 0))), 44);
  lab(w, C);
  const g = GD.clone().add(w.glands.glandAt[2]);
  return { cam, focus: C, post: { ...LAB, dof: { focus: v3(...cam.pos).distanceTo(C), aperture: 0.25 } }, labels: [
    { at: g.clone().add(v3(0, 0.1, 0)), text: "DIGESTIVE GLANDS", color: "#ff7a8a", k: seg(f, 846, 852), dx: -120, dy: 230 },
    { at: g.clone().add(v3(0.05, 0.38, 0)), text: "ENZYMES", color: "#ffa040", k: seg(f, 860, 866), dx: 150, dy: -170 },
  ] };
};
const lab = (w: World, C: THREE.Vector3) => { sun(w, C, 2); w.key.intensity = 2.4; w.fill.intensity = 1.0; w.rim.intensity = 1.6; w.bounce.position.copy(C).add(v3(0, 2, 5)); w.bounce.target.position.copy(C); };

// 8 · NUTRIENTS FROM INSECTS. In the cutaway, nutrient particles are drawn into the glands through their transporters;
// then a pull back from the trap to the whole plant on its poor, acidic bog soil, still in full sunlight.
const s8: ShotFn = (w, f, l) => {
  if (f < 985) {
    showOnly(w, ["glands"]);
    const nu = seg(f, 930, 950); w.glands.set({ f, enzymes: 0.6, nutrients: nu });
    const C = GD.clone().add(v3(0.1, 0.05, 0)), a = -0.25 + 0.4 * tween(l, 0, 85, E.inOutSine);
    const cam = look(P3(C.clone().add(v3(Math.sin(a) * 1.7, 0.85, Math.cos(a) * 1.7))), P3(C.clone().add(v3(0, 0.1, 0))), 44);
    lab(w, C);
    const g = GD.clone().add(w.glands.glandAt[1]);
    return { cam, focus: C, post: { ...LAB, dof: { focus: v3(...cam.pos).distanceTo(C), aperture: 0.25 } }, labels: [
      { at: g.clone().add(v3(0, 0.42, 0)), text: "NUTRIENTS IN", color: "#b8ff5a", k: seg(f, 950, 956), dx: -100, dy: -210 },
      { at: g.clone().add(v3(0, 0.12, 0)), text: "GLANDS ABSORB", color: "#ff7a8a", k: seg(f, 934, 940), dx: 150, dy: 200 },
    ] };
  }
  showOnly(w, ["bog", "plant"]); w.plant.hero.set({ open: 0, f });
  const t = tween(f, 985, 1035, E.inOutCubic), trapC = TL(w, 0, 0.2, 0), base = w.plant.root.position.clone();
  const p = trapC.clone().lerp(base, t).add(v3(0.2 + 0.9 * t, 0.55 + 1.6 * t, 1.1 + 3.2 * t)), tg = trapC.clone().lerp(base.clone().add(v3(-0.4, 0.1, -0.6)), t);
  const cam = look(P3(p), P3(tg), 42 + 6 * t);
  sun(w, base, 4.5);
  return { cam, focus: tg, post: { ...GOLD, rays: 0.9, dof: { focus: p.distanceTo(tg), aperture: 0.35 } }, labels: [
    { at: base.clone().add(v3(0.5, 0.02, 1.3)), text: "POOR, ACIDIC BOG SOIL", color: "#ffd34a", k: seg(f, 1001, 1008), dx: 0, dy: 200 },
  ], pills: [TOP(l, "IT STILL MAKES FOOD FROM SUNLIGHT", "#9fe86a", AT(1012, 7), 9999, 26)] };
};

// 9 · NO BRAIN REQUIRED. Mike beside a simple schematic: an abacus icon (arithmetic) fades out; a threshold meter fills
// as signals add up, with marks at two (close) and five (digest).
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["bog", "mike", "meter"]);
  const ab = 1 - seg(f, 1074, 1092), fill = 5 * tween(f, 1112, 1160, E.inOutSine); w.meter.set({ fill, abacus: ab });
  const C = MZ.clone().add(v3(0.2, 0.6, 0)), MK = MZ.clone().add(v3(0.05, 0, 0.5)), mb = ballAt(f, P3(MK), false, 0.55), mtr = w.meter.root.position.clone().add(v3(0, 0.7, 0));
  poseMike(w, f, { at: P3(MK), scale: 0.55, yaw: yawTo(MK, f < 1095 ? w.meter.abacus.getWorldPosition(v3(0, 0, 0)) : mtr) * 0.7, look: f < 1095 ? w.meter.abacus.getWorldPosition(v3(0, 0, 0)) : mtr,
    arms: f > 1100 ? { right: { target: reach(mb, mtr, 0.4), weight: seg(f, 1100, 1110) } } : {}, joy: f > 1150 });
  const x = -0.25 + 0.3 * tween(l, 0, 135, E.inOutSine), cam = look(P3(C.clone().add(v3(x, 0.3, 3.0))), P3(C.clone().add(v3(x * 0.6, -0.05, 0))), 44);
  sun(w, C, 3);
  return { cam, focus: C, post: { ...GOLD, rays: 0.6, dof: { focus: 3.05, aperture: 0.45 } }, labels: [
    { at: w.meter.abacus.getWorldPosition(v3(0, 0, 0)).add(v3(0, 0.38, 0)), text: "NOT ARITHMETIC", color: "#ff8a6a", k: seg(f, 1057, 1064) * ab, dx: 0, dy: -120 },
    { at: w.meter.markAt(2), text: "2 · CLOSE", color: "#ffd34a", k: seg(f, 1128, 1134), dx: 170, dy: 0 },
    { at: w.meter.markAt(5), text: "5 · DIGEST", color: "#ff9a5a", k: seg(f, 1157, 1162), dx: 170, dy: 0 },
  ], pills: [TOP(l, "CELLS RESPOND AS SIGNALS ADD UP", "#6cffc0", AT(1099, 8), 9999, 26)] };
};

// 10 · NATURE'S LIVING COUNTER. The healthy rosette in warm sun: open traps beside one closed one; the recap (two dots,
// then five); Mike waves from the foreground; a cinematic pull back over the bog.
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["bog", "plant", "mike", "dots"]); w.plant.hero.set({ open: 1, f });
  const base = w.plant.root.position.clone(), t = tween(l, 0, 165, E.inOutCubic);
  const MK = base.clone().add(v3(0.19, 0, 1.88)); MK.y = groundH(MK.x, MK.z);
  const p = base.clone().add(v3(1.7 + 0.8 * t, 0.75 + 0.95 * t, 3.3 + 2.6 * t)), tg = base.clone().add(v3(0.55 - 0.2 * t, 0.3 + 0.25 * t, -0.2));
  const cam = look(P3(p), P3(tg), 44 + 4 * t);
  const mb = ballAt(f, P3(MK), false, 0.6);
  poseMike(w, f, { at: P3(MK), scale: 0.6, yaw: yawTo(MK, f < 1255 ? base : p), look: f < 1255 ? base : p, joy: f > 1200,
    arms: { right: { target: wave(mb, l, 0.6), weight: seg(f, 1258, 1266) } } });
  sun(w, base, 4.5);
  const two = seg(f, 1185, 1190), five = seg(f, 1221, 1226);
  return { cam, focus: tg, post: { ...GOLD, rays: 0.95, dof: { focus: p.distanceTo(tg), aperture: 0.32 } },
    dots: { lit: [two, two, five, five, five], sx: 0.5, sy: 0.34, d: p.distanceTo(tg) * 0.8 },
    pills: [TOP(l, "2 SIGNALS → CLOSE", "#ffd34a", AT(1185, 9), AT(1218, 9), 30), TOP(l, "5 SIGNALS → DIGEST", "#ff9a5a", AT(1221, 9), 9999, 30)] };
};

// ---------------------------------------------------------------- the frame
type DotLabel = { i: number; text: string; color: string; k: number; dx?: number; dy?: number };
type Out = { cam: CamState; focus: THREE.Vector3; post: PostOpts; labels?: Label[]; pills?: Pill[]; dots?: DotsAt; dotLabels?: DotLabel[]; mike?: { at: THREE.Vector3; mb: THREE.Vector3; look: "dots" } };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "flytrapWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "flytrapCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.03, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  layout(w);
  w.plant.hero.set({ open: 1, f }); w.dots.set([], f); w.glands.set({ f, enzymes: 0, nutrients: 0 }); w.meter.set({ fill: 0, abacus: 0 }); w.fly.set({ f, walk: 0 });
  w.lens.scale.setScalar(1);
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  w.bog.set(f, out.focus);
  cam.near = 0.03; cam.far = 400;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  w.bounce.position.copy(cam.position).add(v3(0, 2, 0)); if (!out.post.clear) w.bounce.target.position.copy(out.focus);
  // the status row of signal dots: held at a fixed place on screen, at the focus distance (sharp, lit, glowing)
  let dotW: THREE.Vector3[] = [];
  if (out.dots) {
    const d = out.dots.d ?? v3(...out.cam.pos).distanceTo(v3(...out.cam.target)) * 0.82;
    const p = v3(out.dots.sx * 2 - 1, -(out.dots.sy * 2 - 1), 0.5).unproject(cam), dir = p.sub(cam.position).normalize();
    w.dots.root.visible = true; w.dots.root.position.copy(cam.position).addScaledVector(dir, d); w.dots.root.quaternion.copy(cam.quaternion); w.dots.root.scale.setScalar(d * 0.32);
    w.dots.set(out.dots.lit, f); w.dots.root.updateMatrixWorld(true); dotW = w.dots.beads.map((b) => b.getWorldPosition(v3(0, 0, 0)));
    if (out.post.dof) out.post = { ...out.post, dof: { ...out.post.dof } };
  }
  if (out.mike && dotW.length) { const m = out.mike, mid = dotW[2];
    poseMike(w, f, { at: P3(m.at), scale: 0.5, yaw: yawTo(m.at, mid), look: dotW[Math.min(4, Math.floor(seg(f, 780, 830) * 5))], arms: { right: { target: reach(m.mb, mid, 0.32), weight: seg(f, 790, 800) } }, joy: f > 800 }); }
  w.scene.updateMatrixWorld(true);
  drawPost(ctx, env, w.scene, cam, { ...out.post, sun: cam.position.clone().addScaledVector(w.SUN, 300) });
  const ls = [...(out.labels ?? []), ...(out.dotLabels ?? []).map((d) => ({ at: dotW[d.i] ?? v3(0, 0, 0), text: d.text, color: d.color, k: dotW.length ? d.k : 0, dx: d.dx ?? 0, dy: d.dy ?? -120 }))].filter((x) => x.text);
  labels(ctx, env, cam, ls);
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = flytrapScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 22, kind: "chime", variant: "glint", label: "a plant that counts?" },
  { frame: 178, kind: "chime", variant: "sparkle", label: "trigger hairs" },
  { frame: 301, kind: "chime", variant: "glint", label: "signal one" },
  { frame: 391, kind: "pop", label: "primed" },
  { frame: 551, kind: "chime", variant: "glint", label: "signal two" },
  { frame: 604, kind: "whoosh", variant: "soft", label: "snap" },
  { frame: 693, kind: "pop", label: "signal three" },
  { frame: 745, kind: "pop", label: "signal four" },
  { frame: 787, kind: "chime", variant: "sparkle", label: "five" },
  { frame: 950, kind: "chime", variant: "glint", label: "nutrients" },
  { frame: 1160, kind: "chime", variant: "sparkle", label: "signals add up" },
  { frame: 1262, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const flytrap: Film = {
  meta: { title: "The Plant That Can Count!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 110,
    score: { tempo: BPM, form: "question hairs signal wait build snap count digest nutrients nobrain finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
