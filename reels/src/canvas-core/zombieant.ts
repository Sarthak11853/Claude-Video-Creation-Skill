// THE FUNGUS THAT TURNS ANTS INTO ZOMBIES! A vertical (9:16) 3D cartoon explainer about Ophiocordyceps and carpenter
// ants, narrated, under 45 s.
//
// Story in three sentences:
//   Setup:          Mike's lantern finds an ant crossing a leaf in the night rainforest: real zombies? He meets
//                   Ophiocordyceps, a fungus that infects certain ants, and its spore.
//   Transformation: inside the ant the fungus spreads; the ant leaves its trail, climbs a plant and clamps its jaws on a
//                   leaf; the fungal cells surround its muscles but not its brain; the ant dies and a stalk grows from
//                   behind its head and rains spores on the ants below.
//   Payoff:         it is not really undead (the cartoon zombie dissolves) but a remarkable case of parasite
//                   manipulation; nature is stranger than fiction, and a healthy ant walks by as Mike waves.
// The token: the golden fungus (the spore, the cells, the strands, the stalk, the spores).
//
// Clock: the narration (Kokoro, voice af_heart; films/zombieant/narration.json, baked in zombieantVoice.ts) is measured
// first; every cut sits on the score's grid (100 bpm: a beat = 18 frames, a bar = 72) just before its line.
// EVERYTHING IS A STYLISED, FAMILY-FRIENDLY ILLUSTRATION: the cutaway, cells, strands and spores are educational symbols,
// simplified and not to scale; no gore. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./zombieantVoice";
import { zombieantScore } from "./zombieantScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, antPose, growStalk, spreadCells, NSPORE, NDEW, NMOTE, type World, type Ant, type AntPose } from "./zombieantWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100;
const T = VOICE.timing;
const N = 1296;                                                              // 18 bars of 72 frames
const CUTS = [0, 90, 216, 324, 396, 504, 684, 792, 918, 1062, N];             // each just before its line, on the beat grid
const TITLES = ["REAL ZOMBIES?", "MEET THE FUNGUS", "HIDDEN INFECTION", "BEHAVIOUR CHANGES", "CLIMBING UP", "THE BRAIN SURPRISE", "A STRANGE END", "SPORES SPREAD", "NOT A REAL ZOMBIE", "NATURE IS WILD!"];
const TITLE_ACCENT = ["#b8ff7a", "#ffcf4a", "#ffcf4a", "#ff8ab0", "#7fe36a", "#62c8ff", "#d8b27a", "#ffe08a", "#b48cff", "#7fe36a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const JUNGLE: Bg = { top: "#9fe0b0", mid: "#3aa070", low: "#16603e", glow: "rgba(255,240,170,0.35)" };
const NIGHT: Bg = { top: "#071628", mid: "#0c2a3a", low: "#103a30", glow: "rgba(120,200,255,0.12)" };
const LABG: Bg = { top: "#06201c", mid: "#0b3a30", low: "#0f4a3a", glow: "rgba(120,255,200,0.14)" };
const DUSK: Bg = { top: "#2a3a5a", mid: "#2f6a5a", low: "#174a36", glow: "rgba(255,200,140,0.22)" };
const fillBg = (ctx: Ctx, env: Env, o: Bg, y0: number, y1: number, alpha = 1) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = Math.min(1, alpha); ctx.beginPath(); ctx.rect(0, y0, env.W, y1 - y0); ctx.clip();
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, o.top); g.addColorStop(0.55, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, y0, env.W, y1 - y0);
  if (o.glow) { const cy = y0 + (y1 - y0) * 0.25, rg = ctx.createRadialGradient(env.W * 0.5, cy, 0, env.W * 0.5, cy, env.H * 0.6); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, y0, env.W, y1 - y0); }
  ctx.restore();
};
const backdrop = (ctx: Ctx, env: Env, o: Bg, alpha = 1) => { if (alpha > 0) fillBg(ctx, env, o, 0, env.H, alpha); };
const wash = (ctx: Ctx, env: Env, color: string, a: number) => { if (a <= 0) return; ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = color; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); };
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.8;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) {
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
    ctx.fillStyle = "rgba(2,20,12,0.5)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#0c3a2a"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd34a", color: "#ffffff", plate: "rgba(6,34,24,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(6,34,24,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const frac = (x: number) => x - Math.floor(x);
const sd = (w: World, i: number, k: number) => w.seeds[i % w.seeds.length][k % 4];

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.visible = true; w.mike.rig.root.scale.setScalar(o.scale ?? 1); w.mike.rig.root.updateMatrixWorld(true);
  const m = w.mike, bob = o.float ? Math.sin(f / 19) * 0.045 : 0, breathe = Math.sin(f / 22) * 0.012;
  const p: Pose = { at: [o.at[0], o.at[1] + bob, o.at[2]], yaw: o.yaw ?? 0, lift: (o.lift ?? 0) + breathe, tilt: (o.tilt ?? 0) + (o.float ? Math.sin(f / 27) * 0.04 : 0), lean: o.lean ?? 0, squash: o.squash ?? 0,
    arms: o.arms ?? {}, flags: { blink: o.joy ? 0 : blinkAt(f, 1), joy: !!o.joy, antenna: Math.sin(f / 7) * 0.12 + (o.lift ?? 0) * 1.2, hat: false, glow: 0.5 + 0.5 * Math.sin(f / 5) } };
  if (o.look) p.look = { target: o.look, amount: 0.8 };
  pose(m.rig, p);
  const s = 1 + 0.4 * (o.surprise ?? 0); m.eyeL.scale.multiplyScalar(s); m.eyeR.scale.multiplyScalar(s);
  m.shadow.visible = !o.float; m.shadow.position.y = 0.006 - (o.lift ?? 0) - breathe;
  m.rig.root.updateMatrixWorld(true);
};
const handOf = (w: World, side: "left" | "right") => wp(w.mike.rig.limbs[`arms.${side}`].end);
/** a point in front of Mike (yaw 0 faces +z) */
const front = (at: V3, yaw: number, d: number, h: number) => v3(at[0] + Math.sin(yaw) * d, at[1] + h, at[2] + Math.cos(yaw) * d);
type Lights = { key?: number; rimA?: number; rimB?: number; fill?: number; env?: number; dir?: THREE.Vector3 };
const lightAt = (w: World, focus: THREE.Vector3, o: Lights = {}) => {
  w.key.position.copy(focus).add((o.dir ?? v3(0.45, 0.7, 0.55)).clone().normalize().multiplyScalar(22)); w.key.target.position.copy(focus); w.key.intensity = 2.7 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-5, 3, -5)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.0 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(5, 2, -5)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.3 * (o.rimB ?? 1);
  w.fill.intensity = 1.0 * (o.fill ?? 1); w.scene.environmentIntensity = 0.5 * (o.env ?? 1);
};
const sparkle = (w: World, f: number, center: THREE.Vector3, radius: number, count: number, seed = 1, size = 1) => {
  const r = rand(seed); w.sparkles.visible = true;
  w.sparkles.children.forEach((s, i) => {
    if (i >= count) { s.visible = false; return; }
    const a = r() * TAU, b = (r() - 0.5) * 2, ph = r() * 40, per = 26 + r() * 20, t = ((f + ph) % per) / per, rad = radius * (0.7 + 0.5 * r());
    s.visible = true; s.userData.spin = t * 1.5;
    s.position.set(center.x + Math.cos(a) * rad, center.y + b * radius * 0.8, center.z + Math.sin(a) * rad * 0.6);
    s.scale.setScalar(Math.sin(Math.PI * t) * (0.6 + r() * 0.8) * size);
  });
};
const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), P0 = new THREE.Vector3(), S0 = new THREE.Vector3();
const zero = (m: THREE.InstancedMesh) => { M4.makeScale(0, 0, 0); for (let i = 0; i < m.count; i++) m.setMatrixAt(i, M4); m.instanceMatrix.needsUpdate = true; };
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
/** stand an ant at pos, heading along fwd, its back toward up (so it can walk on a branch, climb a stem or hang under a leaf) */
const antOn = (a: Ant, f: number, pos: THREE.Vector3, fwd: THREE.Vector3, up: THREE.Vector3, scale: number, p: AntPose = {}) => {
  _z.copy(fwd).normalize(); _y.copy(up).addScaledVector(_z, -up.dot(_z)).normalize(); _x.crossVectors(_y, _z);
  _m.makeBasis(_x, _y, _z); a.root.quaternion.setFromRotationMatrix(_m); a.root.position.copy(pos); a.root.scale.setScalar(scale); a.root.visible = true;
  antPose(a, f, p); a.root.updateMatrixWorld(true);
};
/** walking: the gait phase for a distance travelled (one cycle moves the body two strides) */
const gait = (dist: number, scale: number, stride = 0.16) => dist / (2 * stride * scale);
/** floating forest motes round a centre */
const motesOn = (w: World, f: number, c: THREE.Vector3, size: THREE.Vector3, n: number, s = 0.025) => {
  const M = w.forest.motes;
  for (let i = 0; i < NMOTE; i++) { if (i >= n) { M4.makeScale(0, 0, 0); M.setMatrixAt(i, M4); continue; }
    const [a, b, cc, d] = w.forest.moteSeeds[i], tw = 0.5 + 0.5 * Math.sin(f / 7 + i * 2.3);
    P0.set(c.x + (a - 0.5) * size.x + 0.2 * Math.sin(f / 40 + i), c.y + (b - 0.5) * size.y + 0.15 * Math.sin(f / 33 + i * 1.7), c.z + (cc - 0.5) * size.z); S0.setScalar(s * (0.5 + d) * tw); M4.compose(P0, Q0, S0); M.setMatrixAt(i, M4); }
  M.instanceMatrix.needsUpdate = true;
};
/** spores drifting down and outward from a source */
const sporesFrom = (w: World, f: number, src: THREE.Vector3, n: number, drop: number, spread: number, rate = 0.006, size = 0.018, k = 1) => {
  const S = w.spores; S.visible = true;
  for (let i = 0; i < NSPORE; i++) { if (i >= n) { M4.makeScale(0, 0, 0); S.setMatrixAt(i, M4); continue; }
    const a = sd(w, i, 0), b = sd(w, i, 1), c = sd(w, i, 2), t = frac(a + f * rate * (0.7 + 0.6 * c)), ang = b * TAU, rr = spread * Math.sqrt(t) * (0.4 + 0.6 * c);
    P0.set(src.x + Math.cos(ang) * rr + 0.08 * Math.sin(f / 13 + i), src.y - t * drop, src.z + Math.sin(ang) * rr * 0.6); S0.setScalar(size * (0.6 + 0.8 * c) * Math.min(1, t * 8) * (1 - sstep(0.85, 1, t)) * k); M4.compose(P0, Q0, S0); S.setMatrixAt(i, M4); }
  S.instanceMatrix.needsUpdate = true;
};
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const forestOn = (w: World, f: number, o: { plants?: boolean; rays?: boolean; motes?: number; motesAt?: THREE.Vector3 } = {}) => {
  const F = w.forest; F.root.position.set(0, 0, 0); F.plants.visible = o.plants ?? true; F.rays.visible = o.rays ?? true;
  F.rays.children.forEach((m, i) => { m.position.x = (m.userData.base as number) + 0.4 * Math.sin(f * 0.01 + i * 1.7); ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.07 + 0.05 * (0.5 + 0.5 * Math.sin(f * 0.03 + i * 2.3)); });
  motesOn(w, f, o.motesAt ?? v3(0, 2, 0), v3(8, 4, 6), o.motes ?? 40);
};
const labFloor = (w: World) => { w.floor.position.set(0, 0, -1.5); (w.floor.material as THREE.MeshStandardMaterial).color.set("#0f3a2e"); };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Bg; vig?: number; labels?: Label[]; pills?: Pill[]; wash?: [string, number]; fog?: [string, number, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "zombieantWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "zombieantCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.1, 2000));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.sparkles.children) s.visible = false;
  const objs: THREE.Object3D[] = [w.hero.root, w.holo.root, ...w.line.map((a) => a.root), w.forest.root, w.branch.root, w.stem.root, w.log.root, w.lantern, w.lens, w.binos, w.spore.root, w.zombie.root, ...w.platforms, w.floor, w.leaf];
  for (const o of objs) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.floor.rotation.x = -Math.PI / 2;
  if (w.hero.stalk) growStalk(w.hero.stalk, 0);
  w.holo.inner!.brainRing.scale.setScalar(1); (w.holo.inner!.brainRing.material as THREE.MeshBasicMaterial).color.set("#7fd0ff").multiplyScalar(1.6);
  w.spore.ball.rotation.set(0, 0, 0);
  w.zombie.mat.opacity = 1; w.zombie.eyes.opacity = 1;
  zero(w.spores); zero(w.dew); zero(w.forest.motes);
  w.warm.intensity = 0; w.beam.intensity = 0; w.key.color.set("#fff0d6"); w.fill.color.set("#d9ffd0"); w.fill.groundColor.set("#3a2a1a"); w.rimA.color.set("#ff7ab8"); w.rimB.color.set("#7fe7ff");
  (w.leaf.material as THREE.MeshPhysicalMaterial).emissive.set("#000000"); (w.leaf.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 1;
  const out = fn(w, f, local, cam, len);
  const fog = w.scene.fog as THREE.Fog;
  if (out.fog) { fog.color.set(out.fog[0]); fog.near = out.fog[1]; fog.far = out.fog[2]; } else { fog.near = 1000; fog.far = 3000; }
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  backdrop(ctx, env, out.bg ?? JUNGLE);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.24, "#04261a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.pills) pills(ctx, env, out.pills);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.016, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · REAL ZOMBIES? Night in the rainforest: Mike holds up a little lantern; on a big glowing leaf an ant crosses as a dark
// silhouette, its legs ticking. Fireflies drift. A slow dolly in.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "forest", "leaf", "hero", "lantern"]);
  forestOn(w, f, { rays: false, motes: 60, motesAt: v3(0, 1.8, -1) });
  const L = w.leaf; L.position.set(0.55, 0.55, -1.2); L.rotation.set(-Math.PI / 2 + 0.25, 0, -0.12); L.scale.setScalar(2.4);
  const lm = L.material as THREE.MeshPhysicalMaterial; lm.emissive.set("#9fe060"); lm.emissiveIntensity = 0.55;
  const k = tween(l, 6, len, E.linear), x = -0.45 + 0.95 * k;
  const pos = v3(0.55 + x, 1.55 + 0.08 * Math.sin(k * 3), -1.0);
  antOn(w.hero, f, pos, v3(1, 0.12 * Math.cos(k * 3), 0), v3(0, 0.25, 1), 0.42, { phase: gait(0.95 * k, 0.42), stride: 0.16, wiggle: 1.2 });
  const M: V3 = [-0.55, 0, 1.3], yaw = 0.45;
  poseMike(w, f, { at: M, yaw, look: pos, surprise: 0.2 + 0.6 * seg(l, 30, 40),
    arms: { left: { target: front(M, yaw, 0.45, 1.1).add(v3(0.25, 0, 0)), weight: 0.95 } } });
  const LP = handOf(w, "left").add(v3(0, -0.16, 0.02)); w.lantern.position.copy(LP); w.lantern.scale.setScalar(1.5); w.lantern.rotation.z = 0.08 * Math.sin(f / 11);
  w.warm.position.copy(LP); w.warm.intensity = 3; w.warm.distance = 4;
  w.beam.position.copy(LP); w.beam.target.position.copy(pos); w.beam.intensity = 18; w.beam.distance = 8;
  lightAt(w, v3(0, 1, -0.5), { dir: v3(-0.3, 0.8, 0.6), key: 0.4, fill: 0.45, env: 0.5, rimA: 0.7, rimB: 1.0 });
  w.key.color.set("#9fc8ff"); w.fill.color.set("#6f9fcf"); w.rimB.color.set("#7fc8ff");
  const d = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.15, 1.45, 5.9 - 1.0 * d], [0.05, 0.95, -0.6], 50), bg: NIGHT, fog: ["#0c2a3a", 6, 22], vig: 0.34, labels: [
    { at: pos.clone().add(v3(0, 0.12, 0)), text: "CARPENTER ANT", color: "#b8ff7a", k: seg(l, 40, 50), dx: 0, dy: -170 },
  ] };
};

// 2 · MEET THE FUNGUS. Mike crouches beside a magnified carpenter ant with his magnifying lens; a golden fungal spore
// floats between them. A macro push in.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "forest", "hero", "lens", "spore"]);
  forestOn(w, f, { motes: 40, motesAt: v3(0, 1.6, -1) });
  const AP = v3(0.55, 0.02, -0.2);
  antOn(w.hero, f, AP, v3(-0.8, 0, 0.6), v3(0, 1, 0), 0.85, { headYaw: 0.25 * Math.sin(f / 30), headPitch: -0.15, wiggle: 1 });
  const SP = v3(0.05 + 0.06 * Math.sin(f / 23), 1.3 + 0.07 * Math.sin(f / 17), 0.0); w.spore.root.position.copy(SP); w.spore.root.scale.setScalar(0.13 * E.outBack(seg(l, 8, 20)) + 0.001); w.spore.ball.rotation.set(f * 0.01, f * 0.02, 0.3);
  const M: V3 = [-0.55, 0, 0.55], yaw = 0.6;
  poseMike(w, f, { at: M, yaw, look: SP, lift: -0.05, squash: 0.08, surprise: 0.3 + 0.3 * seg(l, 20, 30),
    arms: { right: { target: front(M, yaw, 0.42, 0.85), weight: tween(l, 2, 12, E.outBack) } } });
  const LP = handOf(w, "right").add(v3(0.0, 0.34, 0.02)); w.lens.position.copy(LP); w.lens.scale.setScalar(1.0);
  const CAM = v3(0.0, 1.35, 4.9 - 0.8 * tween(l, 0, len, E.inOutSine)); w.lens.lookAt(CAM);
  lightAt(w, v3(0, 0.8, 0), { dir: v3(0.45, 0.75, 0.6), key: 1.0, fill: 0.85, env: 1.0, rimA: 1.0, rimB: 1.0 });
  return { cam: look([CAM.x, CAM.y, CAM.z], [0.0, 0.6, -0.2], 48), bg: JUNGLE, fog: ["#3a9a6a", 7, 26], vig: 0.24, labels: [
    { at: SP.clone(), text: "FUNGUS SPORE", color: "#ffcf4a", k: seg(l, 26, 36), dx: 80, dy: -170 },
    { at: wp(w.hero.gaster).add(v3(0, 0.1, 0)), text: "CARPENTER ANT", color: "#ff9a6a", k: seg(l, 50, 60), dx: 0, dy: -150 },
  ] };
};

// 3 · HIDDEN INFECTION. A translucent cutaway ant on a display platform: tiny golden fungal cells spread from the gaster
// through the body, round the muscles. Mike points from the side. A gentle orbit.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "holo", "plat0", "floor"]);
  labFloor(w);
  w.platforms[0].position.set(0, 0.06, -0.3); w.platforms[0].scale.setScalar(0.9);
  const H = w.holo; antOn(H, f, v3(0, 0.08, -0.3), v3(1, 0, 0.15), v3(0, 1, 0), 1.75, { wiggle: 0.6, jaw: 0.3 });
  spreadCells(H, tween(l, 10, len - 8, E.inOutSine), 0, f);
  const M: V3 = [-1.35, 0, 0.55], yaw = 0.55;
  poseMike(w, f, { at: M, yaw, look: wp(H.gaster), surprise: 0.3,
    arms: { right: { target: front(M, yaw, 0.5, 0.95).add(v3(0.1, 0, -0.1)), weight: tween(l, 6, 16, E.outBack) * 0.9 } } });
  lightAt(w, v3(0, 1, 0), { dir: v3(0.3, 0.9, 0.7), key: 0.85, fill: 0.7, env: 0.9, rimA: 0.8, rimB: 0.8 });
  const a = -0.35 + 0.55 * tween(l, 0, len, E.inOutSine);
  return { cam: look([Math.sin(a) * 5.6, 2.1, Math.cos(a) * 5.6 - 0.3], [0, 0.45, -0.3], 50), bg: LABG, vig: 0.28, labels: [
    { at: wp(H.gaster), text: "FUNGAL CELLS", color: "#ffcf4a", k: seg(l, 30, 40), dx: 40, dy: -220 },
  ] };
};

// 4 · BEHAVIOUR CHANGES. Ants march in an orderly line along a branch; one ant breaks away, wobbles onto a side twig
// and wanders upward. Mike watches from below with surprised eyes. A tracking shot.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "forest", "branch", "line", "hero"]);
  forestOn(w, f, { motes: 30, motesAt: v3(0, 1.8, -1) });
  w.branch.root.position.set(0, 0, 0);
  const B = w.branch, S = 0.42, CL = B.curve.getLength(), sp = 0.62, v = 0.012;
  w.line.forEach((a, i) => { const d = CL * 0.5 - 3.2 + i * sp + (i >= 3 ? sp : 0) + l * v * 1.5; const u = Math.min(0.999, d / CL);
    const p = B.curve.getPointAt(u), t = B.curve.getTangentAt(u); antOn(a, f, p.clone().add(v3(0, B.R, 0)), t, v3(0, 1, 0), S, { phase: gait(d, S), stride: 0.16, wiggle: 1 }); });
  // the hero: in the line, then off onto the twig with stops and wobbles
  const off = 28, dl = l - off, hx0 = CL * 0.5 - 3.2 + 3 * sp + (l < off ? l : off) * v * 1.5 + 0.0;
  if (l < off) { const u = hx0 / CL, p = B.curve.getPointAt(u), t = B.curve.getTangentAt(u); antOn(w.hero, f, p.add(v3(0, B.R, 0.0)), t, v3(0, 1, 0), S, { phase: gait(hx0, S), stride: 0.16 }); }
  else { const g = Math.min(1, dl / (len - off - 6)), u = g - 0.04 * Math.sin(g * 18) * (1 - g), uu = Math.max(0, Math.min(1, u)); const p = B.twig.getPointAt(uu), t = B.twig.getTangentAt(uu);
    const n = v3(0, 0, 1).cross(t).cross(t).multiplyScalar(-1).normalize(); const wob = 0.6 * Math.sin(dl / 4);
    antOn(w.hero, f, p.add(n.clone().multiplyScalar(0.06)), t.clone().add(v3(0.25 * wob, 0, 0.25 * Math.cos(dl / 5))), n, S, { phase: gait(uu * 2, S) + 0.1 * Math.sin(dl / 3), stride: 0.12, headYaw: 0.5 * Math.sin(dl / 6), wiggle: 2 }); }
  const HP = wp(w.hero.root);
  const M: V3 = [1.45, 0, 0.3], yaw = -0.4;
  poseMike(w, f, { at: M, yaw, look: HP, surprise: 0.2 + 0.8 * seg(l, off + 4, off + 12), lift: 0.06 * seg(l, off + 4, off + 8) * (1 - seg(l, off + 12, off + 18)),
    arms: { left: { offset: [-0.1, 0.38, 0.12], weight: tween(l, off + 6, off + 12, E.outBack) * 0.7 }, right: { offset: [0.1, 0.38, 0.12], weight: tween(l, off + 6, off + 12, E.outBack) * 0.7 } } });
  lightAt(w, v3(0.5, 1.2, 0), { dir: v3(0.4, 0.8, 0.6), key: 1.0, fill: 0.85, env: 1.0, rimA: 1.0, rimB: 1.0 });
  const k = tween(l, 0, len, E.inOutSine), cx = 0.2 + 0.8 * k;
  return { cam: look([cx + 0.3, 1.8 + 0.3 * k, 5.2], [cx, 1.05 + 0.25 * k, 0], 50), bg: JUNGLE, fog: ["#3a9a6a", 7, 26], vig: 0.24, labels: [
    { at: HP.clone().add(v3(0, 0.1, 0)), text: "INFECTED ANT", color: "#ff8ab0", k: seg(l, off + 8, off + 16), dx: -60, dy: -170 },
  ] };
};

// 5 · CLIMBING UP. The infected ant climbs a green stem, turns under the leaf at the top and clamps its jaws onto the
// leaf's midrib. Mike follows it through binoculars from a mossy log. A vertical tracking shot up.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "forest", "stem", "hero", "binos", "log"]);
  forestOn(w, f, { motes: 30, motesAt: v3(0, 2.2, -1) });
  const St = w.stem, SS = 0.8; St.root.position.set(0.15, 0, -0.4); St.root.scale.setScalar(SS);
  w.log.root.position.set(-1.0, 0, 0.6); w.log.root.rotation.y = 0.5; w.log.root.scale.setScalar(0.8);
  const AS = 0.36, climb = tween(l, 0, len * 0.62, E.linear), under = tween(l, len * 0.62, len * 0.8, E.inOutSine), clamp = tween(l, len * 0.8, len * 0.88, E.outBack);
  const top = v3(0.15, St.H * SS, -0.4);
  if (under <= 0) { const u = 0.08 + 0.88 * climb, p = St.curve.getPointAt(u).multiplyScalar(SS).add(St.root.position), t = St.curve.getTangentAt(u);
    antOn(w.hero, f, p.add(v3(0, 0, 0.07 * SS)), t, v3(0, 0, 1), AS, { phase: gait(u * St.H * SS, AS), stride: 0.15, wiggle: 1.3 }); }
  else { const fwd = new THREE.Vector3(0, 1, 0).lerp(v3(1, 0, 0), under).normalize(), up = v3(0, 0, 1).lerp(v3(0, -1, 0), under).normalize();
    const p = top.clone().add(v3(0.38 * under, -0.04 - 0.05 * under, 0.07 * (1 - under)));
    antOn(w.hero, f, p, fwd, up, AS, { phase: gait(0.4 * under, AS) + (clamp > 0 ? 0 : 0), stride: clamp > 0 ? 0 : 0.15, jaw: 0.6 - 0.62 * clamp, headPitch: -0.25 * clamp, still: clamp, wiggle: 1.2 }); }
  const HP = wp(w.hero.head);
  const M: V3 = [-1.0, 0.8 * 1.15, 0.6], yaw = 0.45;
  poseMike(w, f, { at: M, yaw, look: HP, surprise: 0.2 + 0.5 * clamp });
  const bh = w.mike.ballHead, bq = new THREE.Quaternion(); bh.getWorldQuaternion(bq);
  const BP = wp(bh).add(v3(0, 0.04, 0.42).applyQuaternion(bq)); w.binos.position.copy(BP); w.binos.quaternion.copy(bq); w.binos.scale.setScalar(1.15);
  poseMike(w, f, { at: M, yaw, look: HP, surprise: 0.2 + 0.5 * clamp, arms: { left: { target: BP.clone().add(v3(-0.1, -0.05, 0).applyQuaternion(bq)), weight: 0.95 }, right: { target: BP.clone().add(v3(0.1, -0.05, 0).applyQuaternion(bq)), weight: 0.95 } } });
  lightAt(w, v3(0, 1.5, 0), { dir: v3(0.4, 0.8, 0.6), key: 1.0, fill: 0.85, env: 1.0, rimA: 1.0, rimB: 1.0 });
  const ty = 1.0 + 1.6 * tween(l, 4, len * 0.7, E.inOutSine);
  return { cam: look([0.25, ty + 0.35, 4.2], [-0.05, ty, -0.4], 50), bg: JUNGLE, fog: ["#3a9a6a", 7, 26], vig: 0.24, labels: [
    { at: HP.clone(), text: "JAW CLAMP!", color: "#7fe36a", k: seg(l, len * 0.84, len * 0.9), dx: 40, dy: -180 },
  ] };
};

// 6 · THE BRAIN SURPRISE. A big translucent ant diagram: golden fungal strands wind round the pink muscles in the head
// and thorax, while the blue brain stays clean, ringed and glowing. Mike stands beside it. A slow macro pan to the head.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "holo", "plat0", "floor"]);
  labFloor(w);
  w.platforms[0].position.set(0.2, 0.06, -0.4); w.platforms[0].scale.setScalar(1.0);
  const H = w.holo; antOn(H, f, v3(0.2, 0.12, -0.4), v3(1, 0, 0), v3(0, 1, 0), 2.3, { wiggle: 0.5, jaw: 0.3 });
  spreadCells(H, 1, tween(l, 10, len * 0.55, E.inOutSine), f);
  H.inner!.brainRing.scale.setScalar(1 + 0.08 * Math.sin(f / 6)); (H.inner!.brainRing.material as THREE.MeshBasicMaterial).color.set("#7fd0ff").multiplyScalar(1.2 + 0.6 * seg(l, len * 0.55, len * 0.62));
  const M: V3 = [2.6, 0, 0.55], yaw = -0.8;
  poseMike(w, f, { at: M, yaw, look: wp(H.head), surprise: 0.3 + 0.5 * seg(l, len * 0.55, len * 0.62), joy: l > len * 0.75,
    arms: { right: { target: front(M, yaw, 0.5, 1.0), weight: tween(l, 4, 14, E.outBack) * 0.85 } } });
  lightAt(w, v3(0, 1, 0), { dir: v3(0.3, 0.9, 0.7), key: 0.85, fill: 0.7, env: 0.9, rimA: 0.8, rimB: 0.8 });
  const k = tween(l, 0, len, E.inOutSine), cx = -0.2 + 1.5 * k;
  return { cam: look([cx + 0.2, 1.9, 5.3 - 0.6 * k], [cx, 0.7, -0.4], 50), bg: LABG, vig: 0.28, labels: [
    { at: wp(H.inner!.muscles[2]), text: "MUSCLES + FUNGUS", color: "#ffcf4a", k: seg(l, 26, 36) * (1 - seg(l, len * 0.5, len * 0.56)), dx: -60, dy: -240 },
    { at: wp(H.inner!.brain), text: "BRAIN: NO FUNGUS", color: "#62c8ff", k: seg(l, len * 0.56, len * 0.64), dx: 40, dy: -230 },
  ] };
};

// 7 · A STRANGE END. Locked macro time-lapse: the ant hangs still under a leaf, jaws clamped; days and nights flicker
// past as a slender fungal stalk grows out from behind its head. Gentle and non-graphic.
const hangAnt = (w: World, f: number, LP: THREE.Vector3, s: number, g: number) => {
  antOn(w.hero, f, LP.clone().add(v3(0.42 * 2.0 * 0.5, -0.05, 0)), v3(1, 0, 0), v3(0, -1, 0), s, { jaw: -0.02, headPitch: -0.25, still: 1, crouch: 0.02 });
  growStalk(w.hero.stalk!, g);
};
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["forest", "leaf", "hero"]);
  forestOn(w, f, { motes: 20, motesAt: v3(0, 2, -1) });
  const L = w.leaf, LP = v3(-0.35, 2.05, 0); L.position.copy(LP); L.rotation.set(-0.06, Math.PI / 2, 0, "YXZ"); L.scale.setScalar(1.9);
  const g = tween(l, 12, len - 12, E.inOutSine); hangAnt(w, f, LP, 0.62, g * 0.82);
  const day = 0.5 + 0.5 * Math.cos(tween(l, 8, len - 4, E.linear) * TAU * 2);
  lightAt(w, v3(0.4, 1.8, 0), { dir: v3(0.4 - 0.8 * (1 - day), 0.8, 0.5), key: 0.35 + 0.75 * day, fill: 0.35 + 0.5 * day, env: 0.45 + 0.55 * day, rimA: 1.0, rimB: 0.8 });
  w.key.color.set("#9fc8ff").lerp(new THREE.Color("#fff0d6"), day);
  return { cam: look([0.7, 1.55, 2.9], [0.45, 1.6, 0], 46), bg: JUNGLE, fog: ["#3a9a6a", 6, 24], vig: 0.26, exposure: 0.8 + 0.25 * day,
    wash: ["#0c2a3a", 0.35 * (1 - day)], labels: [
    { at: w.hero.stalk!.tip.getWorldPosition(new THREE.Vector3()), text: "FUNGAL STALK", color: "#d8b27a", k: seg(l, len * 0.55, len * 0.65), dx: 230, dy: -20 },
  ], pills: [{ x: 0.5, y: 0.255, text: "TIME-LAPSE", color: "#9fc8ff", k: seg(l, 6, 14), px: 36 }] };
};

// 8 · SPORES SPREAD. The grown stalk releases a drift of tiny glowing spores; the camera cranes down with them to the
// forest floor, where other ants walk far below and Mike watches.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "forest", "leaf", "hero", "spores", "line"]);
  forestOn(w, f, { motes: 30, motesAt: v3(0, 2, -1) });
  const L = w.leaf, LP = v3(-0.6, 3.1, -0.3); L.position.copy(LP); L.rotation.set(-0.06, Math.PI / 2, 0, "YXZ"); L.scale.setScalar(1.9);
  hangAnt(w, f, LP, 0.62, 1);
  const src = wp(w.hero.stalk!.cushion);
  sporesFrom(w, f, src, Math.floor(NSPORE * tween(l, 0, 24, E.linear)), 3.2, 1.6, 0.006, 0.02);
  w.line.forEach((a, i) => { if (i > 4) { a.root.visible = false; return; } const d = f * 0.012 + i * 0.7, x = -2.2 + (d % 4.4); antOn(a, f, v3(x, 0.03, 0.4 + 0.35 * Math.sin(i * 2.1)), v3(1, 0, 0.1 * Math.sin(i)), v3(0, 1, 0), 0.3, { phase: gait(d, 0.3), stride: 0.16 }); });
  const M: V3 = [1.25, 0, 1.0], yaw = -0.5;
  poseMike(w, f, { at: M, yaw, look: src.clone().lerp(v3(0, 0.3, 0.4), tween(l, 20, len, E.inOutSine)), surprise: 0.4 });
  lightAt(w, v3(0, 1.5, 0), { dir: v3(0.4, 0.8, 0.6), key: 1.0, fill: 0.85, env: 1.0, rimA: 1.0, rimB: 1.0 });
  const k = tween(l, 4, len - 4, E.inOutSine);
  return { cam: look([0.3, 3.4 - 2.0 * k, 4.4], [-0.1, 2.9 - 2.2 * k, 0], 52), bg: JUNGLE, fog: ["#3a9a6a", 7, 26], vig: 0.24, labels: [
    { at: src.clone(), text: "SPORES", color: "#ffe08a", k: seg(l, 12, 22) * (1 - seg(l, 70, 80)), dx: 70, dy: -120 },
    { at: wp(w.line[2].root).add(v3(0, 0.1, 0)), text: "ANTS BELOW", color: "#ff9a6a", k: seg(l, 84, 94), dx: -40, dy: -150 },
  ] };
};

// 9 · NOT A REAL ZOMBIE. A little forest science display: on the left a goofy cartoon zombie silhouette dissolves into
// sparkles; on the right a stylised ant with its fungal stalk. Mike gestures from one to the other. A gentle pull back.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "forest", "plat0", "plat1", "zombie", "hero", "sparkles"]);
  forestOn(w, f, { motes: 30, motesAt: v3(0, 2, -1) });
  const A = v3(-1.15, 0, -0.5), B = v3(1.15, 0, -0.5);
  w.platforms[0].position.set(A.x, 0.12, A.z); w.platforms[0].scale.setScalar(0.62); w.platforms[1].position.set(B.x, 0.12, B.z); w.platforms[1].scale.setScalar(0.62);
  const dis = tween(l, 34, 60, E.inOutSine), Z = w.zombie;
  Z.root.visible = dis < 0.99; Z.root.position.set(A.x - 0.1, 0.12, A.z); Z.root.rotation.y = -0.45; Z.root.scale.setScalar(0.9 * (1 - 0.3 * dis)); Z.mat.opacity = 1 - dis; Z.eyes.opacity = 1 - dis;
  Z.root.rotation.z = 0.06 * Math.sin(f / 6) * (1 - dis);
  if (l > 30 && l < 80) sparkle(w, f, v3(A.x, 0.85, A.z), 0.7, 20, 9, 0.35 * (1 - seg(l, 66, 80)));
  antOn(w.hero, f, B.clone().add(v3(0, 0.14, 0)), v3(-0.7, 0, 0.7), v3(0, 1, 0), 0.62, { jaw: 0.0, still: 1, headPitch: 0.15 });
  growStalk(w.hero.stalk!, 1);
  const M: V3 = [0, 0, 0.7], half = 62;
  poseMike(w, f, { at: M, yaw: l < half ? -0.35 : 0.35, look: (l < half ? A : B).clone().add(v3(0, 0.8, 0)), surprise: 0.3, joy: l > len - 30,
    arms: { left: { target: front(M, -0.6, 0.5, 0.8), weight: tween(l, 6, 14, E.outBack) * (1 - tween(l, half - 4, half)) * 0.85 },
      right: { target: front(M, 0.6, 0.5, 0.8), weight: tween(l, half, half + 8, E.outBack) * 0.85 } } });
  lightAt(w, v3(0, 1, 0), { dir: v3(0.3, 0.9, 0.7), key: 1.0, fill: 0.85, env: 1.0, rimA: 1.0, rimB: 1.0 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0, 1.7 + 0.4 * k, 4.3 + 1.3 * k], [0, 0.95, -0.3], 52), bg: JUNGLE, fog: ["#3a9a6a", 8, 28], vig: 0.24, labels: [
    { at: v3(A.x, 1.0, A.z), text: "MYTH", color: "#b48cff", k: seg(l, 8, 18) * (1 - seg(l, 60, 70)), dx: -10, dy: -260 },
    { at: wp(w.hero.head).add(v3(0, 0.2, 0)), text: "REAL FUNGUS", color: "#ffcf4a", k: seg(l, half + 4, half + 14), dx: 0, dy: -240 },
  ], pills: [{ x: 0.5, y: 0.85, text: "PARASITE MANIPULATION", color: "#7fe36a", k: seg(l, len - 50, len - 40), px: 40 }] };
};

// 10 · NATURE IS WILD! Mike waves from a mossy log among glowing dew and colourful foliage; a tiny healthy ant walks
// safely along in the foreground. A wide cinematic pullback with sparkles.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "forest", "log", "line", "dew", "sparkles"]);
  forestOn(w, f, { motes: 70, motesAt: v3(0, 1.8, 0) });
  w.log.root.position.set(0, 0, -0.4);
  const k = tween(l, 0, len, E.inOutSine), wave = tween(l, 14, 26, E.outBack);
  const M: V3 = [0.1, 1.15, -0.25];
  poseMike(w, f, { at: M, yaw: -0.1, joy: l > 18, look: v3(0.2, 1.4, 6), arms: { left: { offset: [-0.08 - 0.1 * Math.sin(l / 3), 0.42, 0.08], weight: wave } } });
  if (l > 16) sparkle(w, f, v3(0.1, 1.7, -0.25), 0.9, 18, 17, 0.32);
  const r = rand(5); const D = w.dew;
  for (let i = 0; i < NDEW; i++) { const x = (r() - 0.5) * 4.4, y = 0.3 + r() * 1.6, z = -1.2 + r() * 1.6, s = 0.03 + 0.04 * r(); P0.set(x, y + 0.02 * Math.sin(f / 20 + i), z); S0.setScalar(s * (0.9 + 0.1 * Math.sin(f / 8 + i))); M4.compose(P0, Q0, S0); D.setMatrixAt(i, M4); }
  D.instanceMatrix.needsUpdate = true;
  w.line.forEach((a, i) => { if (i > 0) { a.root.visible = false; return; } const d = 0.6 + l * 0.011; antOn(a, f, v3(-1.1 + d, 0.03, 0.55), v3(1, 0, -0.08), v3(0, 1, 0), 0.3, { phase: gait(d, 0.3), stride: 0.16 }); });
  lightAt(w, v3(0, 1.2, 0), { dir: v3(0.4, 1.0, 0.5), key: 1.1, fill: 0.9, env: 1.0, rimA: 1.2, rimB: 1.2 });
  return { cam: look([0.3, 1.5 + 0.8 * k, 3.4 + 2.6 * k], [0.1, 1.15 + 0.3 * k, -0.4], 50), bg: JUNGLE, fog: ["#3a9a6a", 8, 30], vig: 0.22, labels: [
    { at: wp(w.line[0].root).add(v3(0, 0.08, 0)), text: "HEALTHY ANT", color: "#7fe36a", k: seg(l, 40, 52) * (1 - seg(l, 180, 190)), dx: -150, dy: -90 },
  ] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(zombieantScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const zombieant: Film = {
  meta: { title: "The Fungus That Turns Ants Into Zombies!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "curious meet infection behaviour climb brain end spores myth finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
void DUSK;
