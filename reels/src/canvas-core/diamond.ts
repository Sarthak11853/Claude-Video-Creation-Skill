// COULD IT RAIN DIAMONDS ON OTHER PLANETS? A ~57 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike opens a glowing umbrella under a (clearly imaginary) shower of diamonds: could
//                   it really rain diamonds, deep inside Neptune and Uranus?
//   Transformation: inside the ice giants, carbon from methane is squeezed and heated until its atoms
//                   lock into the diamond lattice; the denser crystals sink; labs on Earth made tiny ones.
//   Payoff:         it has not been seen on those planets, but experiments support it: natural diamond factories.
// The token: a small faceted diamond, from the umbrella shower to the hologram in Mike's hands.
//
// Clock: the narration (ElevenLabs, voice Jessica; films/diamond/narration.json, baked in diamondVoice.ts)
// is measured first; every cut sits on the 1800/17 = 105.9 bpm grid (a beat = 17 frames) just before its line.
// The interiors are illustrative hypotheses, not observed footage, and nothing is to scale.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./diamondVoice";
import { diamondScore } from "./diamondScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, setHolo, showOnly, TETRA, type World, type Planet } from "./diamondWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17, BEAT = 17;
const T = VOICE.timing;
const N = Math.ceil(T.totalFrames / BEAT) * BEAT;                              // 1700: the voice's length, up to the beat
const CUTS = [0, 153, 289, 408, 578, 765, 935, 1105, 1309, 1479, N];         // each between two lines, on the grid
const TITLES = ["DIAMOND RAIN?!", "MEET THE ICE GIANTS", "DEEP INSIDE", "CARBON + HYDROGEN", "EXTREME PRESSURE", "DIAMONDS FORM", "SINKING DIAMONDS", "TESTED ON EARTH", "NOT DIRECTLY SEEN", "SPACE IS WILD!"];
const TITLE_ACCENT = ["#62f4ff", "#7fb2ff", "#62f4ff", "#ffd23f", "#ff9a5a", "#62f4ff", "#7fb2ff", "#ff7eb6", "#ffd23f", "#62f4ff"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
/** deep space: navy to violet, two soft nebula clouds; the 3D stars are drawn over it */
const space = (ctx: Ctx, env: Env, f: number, o: { top?: string; mid?: string; low?: string; neb?: number } = {}) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top ?? "#0a0c2c"); g.addColorStop(0.55, o.mid ?? "#1f1656"); g.addColorStop(1, o.low ?? "#3a1d5c");
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  const neb = o.neb ?? 1;
  if (neb > 0) for (const [x, y, r, c, a] of [[0.15, 0.32, 0.55, "255,90,190", 0.22], [0.9, 0.62, 0.6, "60,200,255", 0.18], [0.55, 0.9, 0.5, "150,100,255", 0.2]] as const) {
    const cx = env.W * x + Math.sin(f / 160 + x * 9) * 20, cy = env.H * y, rr = env.W * r, rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
    rg.addColorStop(0, `rgba(${c},${a * neb})`); rg.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H);
  }
  ctx.restore();
};
/** the scene's on-screen title: pops in with a bounce, one or two lines, in the top band clear of the phone's UI */
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.76;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) {        // break at ": " or the space nearest the middle
    const at = text.indexOf(": ") > 0 ? text.indexOf(": ") + 1 : (() => { let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j; return best; })();
    lines = [text.slice(0, at).trim(), text.slice(at).trim()];
  }
  let px = 100; ctx.font = FONT(px, 800);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { px = Math.floor((px * maxW) / widest); ctx.font = FONT(px, 800); }
  const lh = px * 1.08, cx = env.W * 0.45, cy = env.H * 0.19 - ((lines.length - 1) * lh) / 2;
  ctx.translate(cx, cy); ctx.rotate(-0.03 + wob); ctx.scale(k, k);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  lines.forEach((l, j) => {
    const y = j * lh;
    ctx.fillStyle = "rgba(5,6,30,0.6)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#16205a"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#62f4ff", color: "#ffffff", plate: "rgba(10,14,56,0.76)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.scale.setScalar(o.scale ?? 1); w.mike.rig.root.updateMatrixWorld(true);
  const m = w.mike, bob = o.float ? Math.sin(f / 19) * 0.045 : 0, breathe = Math.sin(f / 22) * 0.012;
  const p: Pose = { at: [o.at[0], o.at[1] + bob, o.at[2]], yaw: o.yaw ?? 0, lift: (o.lift ?? 0) + breathe, tilt: (o.tilt ?? 0) + (o.float ? Math.sin(f / 27) * 0.04 : 0), lean: o.lean ?? 0, squash: o.squash ?? 0,
    arms: o.arms ?? {}, flags: { blink: o.joy ? 0 : blinkAt(f, 1), joy: !!o.joy, antenna: Math.sin(f / 7) * 0.12 + (o.lift ?? 0) * 1.2, hat: false, glow: 0.5 + 0.5 * Math.sin(f / 5) } };
  if (o.look) p.look = { target: o.look, amount: 0.8 };
  pose(m.rig, p);
  const s = 1 + 0.4 * (o.surprise ?? 0); m.eyeL.scale.multiplyScalar(s); m.eyeR.scale.multiplyScalar(s);
  m.shadow.visible = !o.float; m.shadow.position.y = 0.006 - (o.lift ?? 0) - breathe;
};
/** a planet placed, scaled and turned: spin is its rotation about its own axis (radians, + = counterclockwise from above) */
const putPlanet = (p: Planet, at: V3, scale: number, spin: number, yaw = 0) => {
  p.root.visible = true; p.root.position.set(...at); p.root.scale.setScalar(scale); p.spin.rotation.y = yaw; p.body.rotation.y = spin;
};
const lightAt = (w: World, focus: THREE.Vector3, o: { key?: number; rimA?: number; rimB?: number; fill?: number; from?: THREE.Vector3 } = {}) => {
  w.key.position.copy(o.from ?? focus.clone().add(v3(5, 6, 6))); w.key.target.position.copy(focus); w.key.intensity = 2.8 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-6, 3, -6)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.4 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(6, 2, -6)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.6 * (o.rimB ?? 1);
  w.fill.intensity = 0.75 * (o.fill ?? 1);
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
/** inside an ice giant: a deep blue gradient with slow luminous bands flowing sideways (no surface, no clouds) */
const interior = (ctx: Ctx, env: Env, f: number) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, "#1d6ad8"); g.addColorStop(0.5, "#0e3596"); g.addColorStop(1, "#071447");
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 7; i++) {
    const y0 = env.H * (0.08 + i * 0.14), a = 0.05 + 0.03 * Math.sin(i * 1.7);
    ctx.beginPath();
    for (let x = -20; x <= env.W + 20; x += 20) { const y = y0 + Math.sin(x / 170 + f / 40 + i * 1.3) * 38 + Math.sin(x / 61 - f / 25 + i) * 10; if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.lineWidth = 70 + 30 * Math.sin(i); ctx.strokeStyle = `rgba(${i % 2 ? "110,210,255" : "150,140,255"},${a})`; ctx.stroke();
  }
  ctx.restore();
};
const handOf = (w: World, side: "left" | "right") => { const v = new THREE.Vector3(); w.mike.rig.limbs[`arms.${side}`].end.getWorldPosition(v); return v; };
/** place the shared small diamonds: fn gives each a position, a size and a turn, or null to hide it */
const gemsAt = (w: World, fn: (i: number, s: number[]) => { p: THREE.Vector3; s: number; r: number } | null) => {
  const g = w.props.gems, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  g.visible = true;
  w.props.gemSeeds.forEach((sd, i) => { const o = fn(i, sd); if (!o) { m.makeScale(0, 0, 0); g.setMatrixAt(i, m); return; } e.set(0.3 * Math.sin(o.r * 0.7 + i), o.r, 0.25 * Math.cos(o.r * 0.5 + i)); q.setFromEuler(e); m.compose(o.p, q, sc.setScalar(o.s)); g.setMatrixAt(i, m); });
  g.instanceMatrix.needsUpdate = true;
};
const burstAt = (w: World, f: number, f0: number, c: THREE.Vector3, power = 1, count = 999) => {
  const b = w.props.burst, seeds = b.userData.seeds as number[][], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), s = new THREE.Vector3();
  b.visible = true;
  for (let i = 0; i < seeds.length; i++) {
    const [u, a, sp, ph, k] = seeds[i], t = f - f0 - k * 6;
    const z = u * 2 - 1, rr = Math.sqrt(1 - z * z), dir = v3(Math.cos(a * TAU) * rr, z * 0.8 + 0.25, Math.sin(a * TAU) * rr * 0.6 + 0.2);
    const d = (1 - Math.exp(-Math.max(0, t) / 16)) * (1.2 + 1.8 * sp) * power;
    pos.copy(c).addScaledVector(dir, d); pos.y -= Math.max(0, t) * 0.0025;
    e.set(t / (8 + 6 * ph), t / (7 + 5 * k), t / 11); q.setFromEuler(e);
    s.setScalar(t < 0 || i >= count ? 0 : Math.min(1, t / 5) * (1 - seg(t, 80, 150)) * (0.8 + 0.6 * sp));
    m.compose(pos, q, s); b.setMatrixAt(i, m);
  }
  b.instanceMatrix.needsUpdate = true;
};

// ---------------------------------------------------------------- the frame
type Bg = { top?: string; mid?: string; low?: string; neb?: number; inside?: boolean };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => { cam: CamState; exposure?: number; bg?: Bg; vig?: number };
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "diamondWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "diamondCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 600));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, ["mike"]); w.stars.visible = true; setHolo(w, false);
  const out = fn(w, f, local, cam, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, env.H * 0.06, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  w.stars.position.copy(cam.position);
  if (out.bg?.inside) interior(ctx, env, f); else space(ctx, env, f, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.28, "#05061e");
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · DIAMOND RAIN?! Mike, floating in space, pops open a glowing umbrella as sparkling diamonds tumble
// down all round him: a clearly imaginary opening. Rapid push in.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "umbrella", "gems", "sparkles", "neptune"]);
  putPlanet(w.neptune, [2.6, -2.2, -9], 3.2, 0.6 + l * 0.001);
  const open = tween(l, 12, 28, E.outBack), raise = tween(l, 4, 14, E.outCubic);
  poseMike(w, f, { scale: 1, at: [0, 0.35, 0.3], yaw: 0.15, float: true, joy: l > 34, surprise: tween(l, 2, 12, E.outBack) * (1 - seg(l, 30, 40)), look: v3(0.2, 2.4, 1.5),
    arms: { right: { offset: [0.06, 0.34, 0.06], weight: raise }, left: { offset: [-0.12, 0.12, 0.16], weight: tween(l, 34, 46, E.outBack) } } });
  const u = w.props.umbrella, h = handOf(w, "right");
  u.root.position.copy(h).add(v3(-0.02, -0.12, 0)); u.root.rotation.set(0.05, 0, 0.12 + 0.03 * Math.sin(l / 11)); u.root.scale.setScalar(0.95);
  u.canopy.scale.set(0.22 + 0.78 * open, 1.3 - 0.3 * open, 0.22 + 0.78 * open);
  gemsAt(w, (i, [a, b, c, d, e]) => {
    const y = 3.4 - ((d * 5 + l * 0.022 * (0.7 + 0.6 * c)) % 5), x = (a - 0.5) * 3.6, z = (b - 0.5) * 2.4 - 0.2;
    if (Math.abs(x - u.root.position.x) < 0.55 && y < u.root.position.y + 0.8 && Math.abs(z - 0.3) < 0.55) return null;   // the umbrella keeps Mike dry
    return { p: v3(x, y, z), s: (0.07 + 0.07 * e) * Math.min(1, (3.4 - y) * 3) * Math.min(1, (y + 1.6) * 3), r: l * 0.05 * (0.5 + c) + i };
  });
  sparkle(w, f, v3(0, 1.5, 0.3), 1.7, 16, 3);
  lightAt(w, v3(0, 1, 0), { from: v3(4, 6, 7), key: 1.05, rimA: 1.3, rimB: 1.3 });
  const push = E.outCubic(seg(l, 0, 36));
  return { cam: look([0.15, 1.35, 7.4 - 3.2 * push], [0.05, 1.3, 0.2], 46), bg: { neb: 1 } };
};

// 2 · MEET THE ICE GIANTS. Mike in a little glass pod between a deep-blue Neptune and a pale-cyan Uranus
// (tipped on its side, faint rings), pointing at one, then the other. Wide orbital pan.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pod", "neptune", "uranus", "sparkles"]);
  putPlanet(w.neptune, [-2.5, 1.7, -3.2], 1.55, 0.4 + l * 0.003);
  putPlanet(w.uranus, [2.4, 2.3, -4.0], 1.35, l * 0.002, -0.75);
  const pod = w.props.pod; pod.position.set(0, 0.35 + 0.08 * Math.sin(l / 16), 0.9); pod.rotation.set(0.05 * Math.sin(l / 20), 0.0, 0.04 * Math.sin(l / 13));
  const toU = tween(l, 58, 72, E.inOutCubic);
  poseMike(w, f, { scale: 0.85, at: [pod.position.x, pod.position.y + 0.05, pod.position.z], yaw: -0.4 + 0.8 * toU, joy: l > 20 && l < 56, look: toU < 0.5 ? v3(-2.5, 1.7, -3.2) : v3(2.4, 2.3, -4),
    arms: { left: { target: v3(-0.7, 1.25, 0.6), weight: tween(l, 10, 22, E.outBack) * (1 - toU) }, right: { target: v3(0.7, 1.3, 0.6), weight: toU } } });
  sparkle(w, f, v3(0, 1.8, -3.5), 2.6, 8, 5, 0.8);
  lightAt(w, v3(0, 1, -1), { from: v3(3, 5, 8), key: 1.0, rimA: 1.3, rimB: 1.3 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.3 + 0.6 * t, R = 6.4;
  return { cam: look([Math.sin(a) * R, 1.25, Math.cos(a) * R], [0, 1.45, -1.2], 60) };
};

// 3 · DEEP INSIDE. Neptune turns to show a quarter cut away: blue gas, a glowing dense icy mantle, a warm
// core. Mike, a cyan hologram on a projector, presents it. A smooth dive toward the cut.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "cut", "projector", "sparkles"]);
  const turn = tween(l, 0, 70, E.inOutCubic), c = w.cut;
  c.root.visible = true; c.root.position.set(0.25, 1.55, -0.6); c.root.scale.setScalar(1.25);
  c.spin.rotation.set(0.32, Math.PI / 4 + 0.35 + 2.6 * (1 - turn), 0);
  (c.glow.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.15 * Math.sin(l / 6);
  const pj = w.props.projector; pj.position.set(-0.55, 0.15, 1.25); pj.scale.setScalar(0.62);
  setHolo(w, true, f / FPS);
  poseMike(w, f, { scale: 0.62, at: [-0.55, 0.2, 1.25], yaw: 0.5, float: true, look: v3(0.25, 1.5, -0.6), arms: { right: { target: v3(-0.2, 0.85, 1.1), weight: tween(l, 40, 56, E.outBack) } } });
  if (turn > 0.8) sparkle(w, f, v3(0.4, 1.5, -0.1), 0.6, 8, 7, 0.7);
  lightAt(w, v3(0.25, 1.4, -0.6), { from: v3(4, 5, 6), key: 1.0, rimA: 1.3, rimB: 1.2 });
  const t = E.inOutCubic(seg(l, 10, len));
  return { cam: look([0.3 - 0.2 * t, 1.3 + 0.1 * t, 5.8 - 1.8 * t], [0.0 + 0.05 * t, 1.15 + 0.1 * t, -0.2], 50) };
};

// 4 · CARBON + HYDROGEN. A methane model, one dark carbon and four pale hydrogens in a tetrahedron,
// builds itself beside Mike, who points at it. Macro orbit.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "molecule", "sparkles"]);
  const mo = w.props.molecule, c = v3(0.3, 1.2, 0);
  mo.root.position.copy(c); mo.root.rotation.set(0.35, 0.5 + l * 0.012, 0.15); mo.root.scale.setScalar(0.95 * E.outBack(seg(l, 0, 14)));
  mo.hs.forEach((h, k) => { const p = E.outBack(seg(l, 14 + k * 9, 26 + k * 9)); h.scale.setScalar(p); h.position.copy(TETRA[k]).multiplyScalar(0.68 * (0.6 + 0.4 * p)); });
  mo.bonds.forEach((b, k) => { const p = seg(l, 14 + k * 9, 24 + k * 9); b.scale.x = b.scale.z = p; });
  const point = tween(l, 18, 32, E.outBack);
  poseMike(w, f, { scale: 0.9, at: [-0.55, -0.1, 0.8], yaw: 0.6, float: true, joy: l > 70, look: c, arms: { right: { target: v3(-0.15, 0.95, 0.6), weight: point } } });
  if (l > 50) sparkle(w, f, c, 0.85, 8, 9, 0.7);
  lightAt(w, c, { from: v3(4, 6, 6), key: 1.05, rimA: 1.3, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.45 + 0.7 * t, R = 3.9;
  return { cam: look([Math.sin(a) * R, 1.25, Math.cos(a) * R], [-0.05, 0.95, 0.2], 50) };
};

// 5 · EXTREME PRESSURE. In a glass chamber two pistons close in on jiggling molecules while heat glows
// orange around them; Mike watches from behind a transparent shield. Slow macro push.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "chamber", "shield", "sparkles"]);
  const ch = w.props.chamber, c = v3(0.2, 0.9, -0.3), sq = tween(l, 10, 120, E.inOutSine), heat = tween(l, 30, 140, E.inOutSine);
  ch.root.position.copy(c); ch.root.rotation.set(0, 0.2, 0); ch.root.scale.setScalar(0.72);
  const gap = 0.7 - 0.38 * sq; ch.top.position.y = gap - 0.0; ch.bottom.position.y = -gap;
  ch.heatMats.forEach((m, k) => { m.opacity = [0.42, 0.24, 0.14][k] * heat * (0.85 + 0.15 * Math.sin(l / 4 + k)); });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), hp = new THREE.Vector3();
  ch.seeds.forEach(([a, b, u, s1, s2, s3], i) => {
    const jig = 0.015 + 0.045 * heat, rad = 0.45 * Math.sqrt(b);
    p.set(Math.cos(a * TAU) * rad + jig * Math.sin(l * (0.7 + s1) + i), (u - 0.5) * 2 * (gap - 0.12) + jig * Math.sin(l * (0.8 + s2) + i * 2), Math.sin(a * TAU) * rad + jig * Math.cos(l * (0.75 + s3) + i));
    m.compose(p, q.identity(), one); ch.carbons.setMatrixAt(i, m);
    e.set(l * 0.05 * (s1 - 0.5) + i, l * 0.06 * (s2 - 0.5), i * 0.7); q.setFromEuler(e);
    for (let k = 0; k < 4; k++) { hp.copy(TETRA[k]).applyQuaternion(q).multiplyScalar(0.11).add(p); m.compose(hp, q, one); ch.hydros.setMatrixAt(i * 4 + k, m); }
  });
  ch.carbons.instanceMatrix.needsUpdate = true; ch.hydros.instanceMatrix.needsUpdate = true;
  const sh = ch.shield; sh.position.copy(c); sh.position.y = 0.55; sh.rotation.set(0, -0.78, 0); sh.scale.setScalar(1);
  poseMike(w, f, { scale: 0.85, at: [-0.75, -0.05, 1.05], yaw: 0.7, float: true, surprise: 0.6 * heat, look: c, arms: { left: { offset: [-0.06, 0.22, 0.2], weight: tween(l, 40, 56, E.outBack) }, right: { offset: [0.06, 0.22, 0.2], weight: tween(l, 40, 56, E.outBack) } } });
  if (heat > 0.6) sparkle(w, f, c, 0.6, 6, 11, 0.5);
  lightAt(w, c, { from: v3(4, 6, 6), key: 1.0, rimA: 1.2, rimB: 1.0 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.55 - 0.25 * t, 1.15, 5.2 - 1.2 * t], [-0.15, 0.8, 0.1], 52), bg: { top: "#120c2c", mid: "#3a1a4e", low: "#5a2a3c", neb: 0.6 } };
};

// 6 · DIAMONDS FORM. Scattered carbon atoms fly into the diamond lattice, the bonds snap on, and the
// lattice gives way to a tiny clear faceted crystal. Mike's eyes go wide. A rack from atoms to gem.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lattice", "gem", "sparkles"]);
  const L = w.props.lattice, c = v3(0.3, 1.3, 0), r = rand(77), swap = tween(l, 100, 128, E.inOutCubic);
  L.root.position.copy(c); L.root.rotation.set(0.45, 0.6 + l * 0.01, 0.1); L.root.scale.setScalar(1.55 * (1 - 0.7 * swap));
  L.atoms.forEach((a, i) => { const from = v3((r() - 0.5) * 1.8, (r() - 0.5) * 1.6, (r() - 0.5) * 1.4), k = E.inOutCubic(seg(l, 4 + i * 2.5, 34 + i * 2.5)); a.position.copy(from).lerp(L.home[i], k); a.scale.setScalar(1 - swap); });
  L.bonds.forEach((b, i) => { const k = E.outBack(seg(l, 66 + i * 1.5, 76 + i * 1.5)) * (1 - swap); b.scale.x = b.scale.z = k; });
  const g = w.props.gem; g.position.copy(c); g.rotation.set(0.25, l * 0.03, 0.1); g.scale.setScalar(0.62 * E.outBack(seg(l, 112, 132)));
  const wow = tween(l, 116, 128, E.outBack);
  poseMike(w, f, { scale: 0.85, at: [-0.6, -0.1, 0.95], yaw: 0.6, float: true, surprise: wow, joy: l > 150, look: c, arms: { left: { offset: [-0.12, 0.26, 0.14], weight: wow }, right: { offset: [0.12, 0.26, 0.14], weight: wow } } });
  if (l > 112) sparkle(w, f, c, 0.75, 12, 13, seg(l, 112, 124));
  lightAt(w, c, { from: v3(4, 6, 6), key: 1.05, rimA: 1.4, rimB: 1.3 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.15 + 0.2 * t, 1.25, 4.1 - 0.6 * t], [0.0 + 0.1 * t, 1.0, 0.2], 50) };
};

// 7 · SINKING DIAMONDS. Inside the planet: no surface, no clouds, only a dense flowing blue. Small
// sparkling crystals sink past; Mike's pod rides down with them. Downward tracking.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "pod", "gems", "flow", "sparkles"]);
  w.stars.visible = false;
  const t = tween(l, 0, len, E.inOutSine), dy = -1.6 * t;
  w.props.flow.position.set(Math.sin(l / 60) * 0.3, 0.6 + l * 0.004, 0); w.props.flow.rotation.z = l * 0.0006;
  gemsAt(w, (i, [a, b, c, d, e]) => {
    if (i > 46) return null;
    const y = 3.0 - ((d * 5.2 + l * 0.02 * (0.7 + 0.6 * c)) % 5.2), x = (a - 0.5) * 3.6, z = (b - 0.5) * 2.4 - 0.6;
    return { p: v3(x + 0.15 * Math.sin(l / 30 + i), y, z), s: (0.06 + 0.09 * e) * Math.min(1, (3.0 - y) * 3) * Math.min(1, (y + 2.2) * 3), r: l * 0.04 * (0.5 + c) + i };
  });
  const pod = w.props.pod; pod.position.set(-0.6, 0.55 + dy + 0.06 * Math.sin(l / 14), 0.9); pod.rotation.set(0.1, 0.5, 0.05 * Math.sin(l / 17));
  poseMike(w, f, { scale: 0.62, at: [pod.position.x, pod.position.y + 0.04, pod.position.z], yaw: 0.6, look: v3(0.5, 0.6 + dy, 0), surprise: 0.4 });
  sparkle(w, f, v3(0.3, 0.9 + dy, 0), 1.3, 10, 15, 0.8);
  lightAt(w, v3(0, 0.9 + dy, 0), { from: v3(2, 8, 5), key: 0.9, rimA: 1.1, rimB: 1.6, fill: 1.3 });
  return { cam: look([0.15, 1.35 + dy, 4.4], [0.1, 0.95 + dy, 0], 50), bg: { inside: true }, vig: 0.38 };
};

// 8 · TESTED ON EARTH. A lab press squeezes a tiny glowing sample in a beam; diffraction rings light up
// one by one on a blank display; a sparkle in the window: tiny diamonds. Mike watches. Lateral dolly.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "sparkles"]);
  const lb = w.props.lab; lb.root.position.set(0.25, 0.15, -0.3); lb.root.rotation.set(0, -0.15, 0); lb.root.scale.setScalar(1.1);
  const on = seg(l, 10, 16); lb.beam.scale.x = lb.beam.scale.z = on; lb.beam.visible = on > 0.01;
  (lb.sampleGlow.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.35 * on * (0.8 + 0.2 * Math.sin(l / 3));
  lb.rings.forEach((rg, i) => { const k = E.outBack(seg(l, 34 + i * 16, 46 + i * 16)); rg.scale.setScalar(Math.max(0.001, k)); rg.visible = k > 0.001; });
  const m = new THREE.Matrix4(), rad = [0.07, 0.12, 0.17, 0.22, 0.27];
  lb.spotSeeds.forEach(([ri, a], i) => { const k = seg(l, 46 + ri * 16 + 4, 56 + ri * 16 + 4); const ang = a * TAU; m.makeTranslation(Math.cos(ang) * rad[ri], Math.sin(ang) * rad[ri], 0); m.scale(v3(k, k, k)); lb.spots.setMatrixAt(i, m); });
  lb.spots.instanceMatrix.needsUpdate = true;
  const sp = new THREE.Vector3(); lb.sample.getWorldPosition(sp);
  if (l > 120) sparkle(w, f, sp.clone().add(v3(0, 0, 0.05)), 0.16, 8, 17, 0.45 * seg(l, 120, 130));
  poseMike(w, f, { scale: 0.85, at: [-0.85, 0.0, 0.95], yaw: 0.55, float: true, joy: l > 150, look: l < 100 ? sp : v3(0.55, 1.6, -0.5), arms: { right: { target: v3(-0.4, 0.8, 0.75), weight: tween(l, 130, 144, E.outBack) } } });
  lightAt(w, v3(0, 0.8, 0), { from: v3(4, 6, 6), key: 1.0, rimA: 1.2, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.8 - 0.9 * t, 1.25, 4.3], [0.15 - 0.35 * t, 0.9, 0.0], 52), bg: { top: "#0e1640", mid: "#1f2a6e", low: "#2c2a6a", neb: 0.5 } };
};

// 9 · NOT DIRECTLY SEEN. Mike peers through a telescope at a distant Neptune; a translucent thought
// bubble above him holds a little cutaway with crystals drifting down: a hypothesis. Pull back.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "scope", "neptune", "bubble", "miniCut", "gems", "sparkles"]);
  const nep = v3(-4.2, 3.4, -7); putPlanet(w.neptune, [nep.x, nep.y, nep.z], 1.1, 0.5 + l * 0.002);
  const sc = w.props.scope; sc.root.position.set(0.0, 0, 0.3); sc.root.scale.setScalar(0.8); sc.root.updateMatrixWorld(true);
  const tp = new THREE.Vector3(); sc.tube.getWorldPosition(tp); sc.tube.lookAt(tp.clone().multiplyScalar(2).sub(nep)); sc.tube.updateMatrixWorld(true);
  const ep = new THREE.Vector3(0, 0, 0.62).applyMatrix4(sc.tube.matrixWorld);
  poseMike(w, f, { scale: 0.85, at: [ep.x + 0.22, ep.y - 0.5, ep.z + 0.05], yaw: -1.25, float: true, look: ep.clone().add(v3(-1.0, 0.25, 0.5)), arms: { left: { target: ep.clone().add(v3(0.02, -0.06, 0.06)), weight: 1 }, right: { target: ep.clone().add(v3(0.08, -0.12, -0.08)), weight: 0.8 } } });
  const head = v3(ep.x + 0.22, ep.y + 0.2, ep.z + 0.05), pop = E.outBack(seg(l, 30, 50)), bs = 0.6;
  const bc = head.clone().add(v3(-1.18 * bs, 1.75 * bs, -0.2)), b = w.props.bubble;
  b.position.copy(bc); b.scale.setScalar(bs * pop); b.rotation.set(0, Math.PI, 0);
  const mc = w.miniCut; mc.root.position.set(0, 0, 0); mc.root.scale.setScalar(0.55); mc.spin.rotation.set(0.3, Math.PI / 4 + 0.35 + Math.PI + l * 0.004, 0);
  gemsAt(w, (i, [a, bb, c, d, e]) => {
    if (i > 14 || pop < 0.05) return null;
    const ang = a * TAU, rr = 0.12 + 0.2 * bb, y = 0.25 - ((d * 0.6 + l * 0.004 * (0.6 + c)) % 0.6);
    return { p: bc.clone().add(v3(Math.cos(ang) * rr * bs, y * bs, (Math.sin(ang) * rr + 0.35) * bs)), s: (0.035 + 0.02 * e) * pop, r: l * 0.05 + i };
  });
  sparkle(w, f, bc, 0.6 * pop, 8, 19, 0.6 * pop);
  lightAt(w, v3(0, 1, 0), { from: v3(4, 6, 6), key: 1.0, rimA: 1.3, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.55 - 0.2 * t, 1.0 + 0.4 * t, 3.1 + 2.0 * t], [0.05 - 0.4 * t, 0.85 + 0.7 * t, 0.0 - 0.3 * t], 50) };
};

// 10 · SPACE IS WILD! Mike floats joyfully between Neptune and Uranus with one glowing hologram diamond
// above his hands; coloured stars burst; he waves. Slow celebratory orbit.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "neptune", "uranus", "holoGem", "burst", "sparkles"]);
  putPlanet(w.neptune, [-2.1, 1.9, -2.8], 1.2, 0.8 + l * 0.003);
  putPlanet(w.uranus, [2.2, 2.6, -3.6], 1.05, l * 0.002, -0.75);
  const hg = w.props.holoGem, c = v3(0.0, 1.48, 0.75), pop = E.outBack(seg(l, 6, 22));
  hg.position.copy(c).add(v3(0, 0.03 * Math.sin(l / 9), 0)); hg.rotation.set(0.15, l * 0.035, 0); hg.scale.setScalar(0.42 * pop);
  const hold = 1 - tween(l, 150, 162, E.inOutSine), waveW = tween(l, 158, 170, E.outBack), wave = Math.sin(l / 3.2) * 0.1;
  poseMike(w, f, { scale: 1, at: [0, 0.35, 0.55], yaw: 0, float: true, joy: true, look: l < 150 ? c : v3(0, 1.2, 6),
    arms: { left: { offset: [-0.1, 0.22, 0.2], weight: hold * pop }, right: { offset: (l < 158 ? [0.1, 0.22, 0.2] : [0.08 + wave, 0.4, 0.08]) as V3, weight: Math.max(hold * pop, waveW) } } });
  burstAt(w, f, CUTS[9] + 96, c.clone().add(v3(0, 0.1, 0)), 0.9, 60);
  sparkle(w, f, c, 1.4, 18, 21);
  lightAt(w, v3(0, 1, 0), { from: v3(4, 6, 7), key: 1.05, rimA: 1.4, rimB: 1.3 });
  const t = tween(l, 0, len, E.inOutSine), a = -0.3 + 0.55 * t, R = 4.9;
  return { cam: look([Math.sin(a) * R, 1.3 + 0.2 * t, Math.cos(a) * R], [0, 1.4, 0], 50) };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(diamondScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const diamond: Film = {
  meta: { title: "Could It Rain Diamonds on Other Planets?", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 870,
    score: { tempo: BPM, form: "hook giants deep molecule pressure form sink lab reflect finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
