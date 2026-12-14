// THE FROG THAT SURVIVES BEING FROZEN! A ~43 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          in a snowy wood Mike finds a wood frog lying still under frosty leaves; back in autumn the same
//                   little frog had hopped up to say hello.
//   Transformation: as winter comes it shelters under leaf litter and freezes: ice forms between its cells, its liver
//                   floods the body with glucose that protects the cells, and its heartbeat and breathing stop; Alaskan
//                   wood frogs have survived more than six months like this.
//   Payoff:         in spring the ice melts, the heart starts beating again and the frog hops away to the pond: it
//                   never died. Nature has survival superpowers.
// The token: the same frog in the same leaf shelter, seen through every season.
//
// Clock: the narration (Kokoro, voice af_heart; films/frog/narration.json, baked in frogVoice.ts) is measured first;
// every cut sits on the 1800/17 bpm grid (a beat = 17 frames) just before its line.
// HONESTY AND CARE: the insides (cells, ice, the liver, the glucose and the heart) are simplified, non-graphic
// illustrations, not to scale; ice is shown only BETWEEN the cells, never inside them. The frog is never harmed or
// handled, and the film says plainly that nobody should freeze a real frog. A 2014 field study followed Alaskan wood
// frogs that stayed frozen for 193 days on average (over six months). Every value is set from the frame; nothing reads
// a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./frogVoice";
import { frogScore } from "./frogScore";
import { filmAudio } from "./music/render";
import { filmSfx } from "./music/sfxMix";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, poseFrog, hopArc, poseTissue, poseHolo, sstep, gh, POND, type World, type FrogPose, type Season } from "./frogWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1292;                                                              // 19 bars: the voice (1252) up to the bar
const CUTS = [0, 119, 255, 374, 510, 646, 731, 867, 986, 1105, N];          // each just before its line, on the grid
const TITLES = ["FROZEN ALIVE?", "MEET THE WOOD FROG", "WINTER ARRIVES", "ICE INSIDE", "NATURAL ANTIFREEZE", "HEART STOPS", "MONTHS FROZEN", "SPRING THAW", "BACK TO HOPPING", "NATURE IS AMAZING"];
const TITLE_ACCENT = ["#9fe2ff", "#ffbf5a", "#cfe8ff", "#7fd4ff", "#ffd23f", "#ff8aa8", "#b8c8ff", "#8dff7a", "#7dff9a", "#ffd23f"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const WINTER: Bg = { top: "#4f8fd0", mid: "#a9cdec", low: "#eef5fb" };
const AUTUMN: Bg = { top: "#5aa0dc", mid: "#f3cf98", low: "#f6b874" };
const SPRING: Bg = { top: "#3f9ee8", mid: "#a8dcff", low: "#e6f7dc" };
const NIGHT: Bg = { top: "#070b26", mid: "#18205a", low: "#34407c" };
const MICRO: Bg = { top: "#071434", mid: "#123067", low: "#1c4a86", glow: "rgba(120,220,255,0.18)" };
const HOLO: Bg = { top: "#06122a", mid: "#0f2a4a", low: "#163d5f", glow: "rgba(120,255,200,0.14)" };
const mixBg = (a: Bg, b: Bg, t: number): Bg => { const m = (x: string, y: string) => "#" + new THREE.Color(x).lerp(new THREE.Color(y), t).getHexString(); return { top: m(a.top, b.top), mid: m(a.mid, b.mid), low: m(a.low, b.low) }; };
const backdrop = (ctx: Ctx, env: Env, o: Bg) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top); g.addColorStop(0.55, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  if (o.glow) { const rg = ctx.createRadialGradient(env.W * 0.5, env.H * 0.4, 0, env.W * 0.5, env.H * 0.4, env.H * 0.6); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H); }
  ctx.restore();
};
/** the finale's split sky: frost on the left of `x` (0..1 of the width), blossom on the right */
const splitBackdrop = (ctx: Ctx, env: Env, x: number) => {
  backdrop(ctx, env, SPRING);
  if (x <= 0) return;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const bx = env.W * x; ctx.beginPath(); ctx.rect(0, 0, bx, env.H); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, WINTER.top); g.addColorStop(0.55, WINTER.mid); g.addColorStop(1, WINTER.low); ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  ctx.restore();
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); const e = ctx.createLinearGradient(bx - 40, 0, bx + 40, 0); e.addColorStop(0, "rgba(255,255,255,0)"); e.addColorStop(0.5, "rgba(255,255,255,0.7)"); e.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = e; ctx.fillRect(bx - 40, 0, 80, env.H); ctx.restore();
};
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
    ctx.fillStyle = "rgba(6,12,20,0.45)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#14285e"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd34a", color: "#ffffff", plate: "rgba(14,24,64,0.8)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(14,22,58,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const TOP = (text: string, color: string, k: number): Pill => ({ x: 0.5, y: 0.255, text, color, k, px: 34 });

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const frac = (x: number) => x - Math.floor(x);
const yawTo = (from: V3, to: THREE.Vector3) => Math.atan2(to.x - from[0], to.z - from[2]);
const on = (x: number, z: number, dy = 0): V3 => [x, gh(x, z) + dy, z];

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
const ballAt = (f: number, at: V3, float = false, scale = 1) => v3(at[0], at[1] + (float ? Math.sin(f / 19) * 0.045 : 0) + 0.52 * scale, at[2]);
const reach = (from: THREE.Vector3, to: THREE.Vector3, d = 0.55) => from.clone().add(to.clone().sub(from).normalize().multiplyScalar(d));
type Lights = { key?: number; rimA?: number; rimB?: number; fill?: number; env?: number; dir?: THREE.Vector3 };
const KEYDIR = v3(0.5, 0.75, 0.6).normalize();
const lightAt = (w: World, focus: THREE.Vector3, o: Lights = {}) => {
  w.key.position.copy(focus).add((o.dir ?? KEYDIR).clone().normalize().multiplyScalar(20)); w.key.target.position.copy(focus); w.key.intensity = 2.6 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-5, 3, -5)); w.rimA.target.position.copy(focus); w.rimA.intensity = 1.4 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(5, 2, -5)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.2 * (o.rimB ?? 1);
  w.fill.intensity = 0.9 * (o.fill ?? 1); w.scene.environmentIntensity = 0.5 * (o.env ?? 1);
};
const sparkle = (w: World, f: number, center: THREE.Vector3, radius: number, count: number, seed = 1, size = 1, color = "#eaf6ff") => {
  const r = rand(seed); w.sparkles.visible = true;
  w.sparkles.children.forEach((s, i) => {
    if (i >= count) { s.visible = false; return; }
    const a = r() * TAU, b = (r() - 0.5) * 2, ph = r() * 40, per = 26 + r() * 20, t = ((f + ph) % per) / per, rad = radius * (0.7 + 0.5 * r());
    s.visible = true; s.userData.spin = t * 1.5;
    s.position.set(center.x + Math.cos(a) * rad, center.y + b * radius * 0.5, center.z + Math.sin(a) * rad * 0.6);
    s.scale.setScalar(Math.sin(Math.PI * t) * (0.6 + r() * 0.8) * size);
    ((s as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(color);
  });
};
const SEASON = { autumn: { autumn: 1, snow: 0, spring: 0 }, winter: { autumn: 1, snow: 1, spring: 0 }, spring: { autumn: 0, snow: 0, spring: 1 } } satisfies Record<string, Season>;
const setFog = (w: World, color: string, near = 12, far = 40) => { w.fog.color.set(color); w.fog.near = near; w.fog.far = far; };
/** falling snow: n flakes in a box round `c` */
const snowAt = (w: World, f: number, c: THREE.Vector3, wd: number, h: number, k: number, speed = 0.01) => {
  const s = w.forest.snowfall, r = rand(5101), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = v3(1, 1, 1);
  s.visible = k > 0.01;
  for (let i = 0; i < s.count; i++) { const a = r(), b = r(), sp = r(), u = frac(f * speed * (0.7 + 0.6 * sp) + r()); sc.setScalar(k * (0.6 + 0.8 * r()));
    m.compose(v3(c.x + (a - 0.5) * wd + 0.2 * Math.sin(f / 23 + i), c.y + h * (0.5 - u), c.z + (b - 0.5) * wd * 0.7), q, sc); s.setMatrixAt(i, m); }
  s.instanceMatrix.needsUpdate = true; };
const petalsAt = (w: World, f: number, c: THREE.Vector3, wd: number, h: number, k: number) => {
  const s = w.forest.petals, r = rand(5201), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = v3(1, 1, 1);
  s.visible = k > 0.01;
  for (let i = 0; i < s.count; i++) { const a = r(), b = r(), u = frac(f * 0.006 * (0.7 + 0.6 * r()) + r()); e.set(f * 0.05 + i, f * 0.07 + i * 2, i); q.setFromEuler(e); sc.setScalar(k);
    m.compose(v3(c.x + (a - 0.5) * wd + 0.4 * Math.sin(f / 30 + i), c.y + h * (0.5 - u), c.z + (b - 0.5) * wd * 0.6), q, sc); s.setMatrixAt(i, m); }
  s.instanceMatrix.needsUpdate = true; };
/** the frog placed in the world */
const placeFrog = (w: World, f: number, at: V3, yaw: number, scale: number, p: FrogPose) => { const fr = w.frog; fr.root.visible = true; fr.root.position.set(...at); fr.root.rotation.set(0, yaw, 0); fr.root.scale.setScalar(scale); poseFrog(fr, { f, ...p }); };
/** a run of hops from `from` toward `to`: hop k of n spans frames [s + k*len, s + (k+1)*len) */
const hopsAlong = (l: number, start: number, len: number, n: number, from: V3, to: V3, height = 0.14) => {
  const k = Math.min(n - 1, Math.max(0, Math.floor((l - start) / len))), ph = l < start ? 0 : l >= start + n * len ? 0 : ((l - start) % len) / len;
  const done = l >= start + n * len ? n : k + (l < start ? 0 : hopArc(ph).fwd), u = done / n, up = l < start || l >= start + n * len ? 0 : hopArc(ph).up;
  const x = from[0] + (to[0] - from[0]) * u, z = from[2] + (to[2] - from[2]) * u;
  return { at: [x, gh(x, z) + up * height, z] as V3, hop: l < start || l >= start + n * len ? 0 : ph };
};
/** a heartbeat: each beat a quick swell that settles, and a ring that spreads and fades */
const heartAt = (w: World, l: number, beats: number[], at: THREE.Vector3, scale: number, fade = 1) => {
  const h = w.heart; h.root.visible = fade > 0.01; h.root.position.copy(at);
  let last = -1; for (const b of beats) if (b <= l) last = b;
  const k = last < 0 ? 99 : l - last, pulse = Math.exp(-k / 3) - 0.5 * Math.exp(-k / 1.5) * 0;
  h.shell.scale.setScalar(scale * (1 + 0.16 * pulse)); (h.shell.material as THREE.MeshPhysicalMaterial).opacity = 0.75 * fade; (h.shell.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.3 + 0.6 * pulse;
  const rk = Math.min(1, k / 18); h.ring.scale.setScalar(scale * (1 + 1.4 * rk)); h.ringMat.opacity = 0.75 * (1 - rk) * fade * (last < 0 ? 0 : 1);
  (h.halo.material as THREE.MeshBasicMaterial).opacity = (0.15 + 0.3 * pulse) * fade; h.halo.scale.setScalar(scale);
  return pulse;
};

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; bg: Bg; split?: number; exposure?: number; vig?: number; labels?: Label[]; pills?: Pill[]; wash?: [string, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const SHELTER: V3 = [0, 0, 0], NEST: V3 = [0, 0.012, -0.1], NEST_S = 0.95;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "frogWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "frogCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 200));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  // reset everything a shot may move (so any frame renders the same, in any order)
  for (const s of w.sparkles.children) s.visible = false;
  const objs: THREE.Object3D[] = [w.frog.root, w.shelter.root, w.tissue.root, w.holo.root, w.heart.root, w.flashlight, w.calendar.root, w.sky.sun, w.sky.moon, w.platform];
  for (const o of objs) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.calendar.pages.forEach((p) => p.rotation.set(0, 0, 0));
  w.forest.set(SEASON.winter); w.forest.ripples.forEach((r) => ((r.material as THREE.MeshBasicMaterial).opacity = 0));
  w.shelter.set(0, 0); w.shelter.drops.visible = false;
  w.key.color.set("#fff0d6"); w.rimA.color.set("#ff9ad5"); w.rimB.color.set("#7fe7ff"); w.fill.color.set("#e6f6ff"); w.fill.groundColor.set("#6a5a3a");
  w.spot.intensity = 0; w.spot.position.set(0, -300, 0);
  setFog(w, "#dfeaf6");
  const out = fn(w, f, local, cam, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  const opts = { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 } as const;
  if (out.split !== undefined) splitBackdrop(ctx, env, out.split); else backdrop(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, opts);
  vignette(ctx, env, out.vig ?? 0.22, "#0a1a2a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.pills) pills(ctx, env, out.pills);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};
const nestFrog = (w: World, f: number, p: FrogPose) => placeFrog(w, f, NEST, 0, NEST_S, p);
const shelterAt = (w: World, snow: number, frost: number) => { w.shelter.root.position.set(...SHELTER); w.shelter.set(snow, frost); };
const FROG_C = v3(0, 0.16, -0.05);

// 1 · FROZEN ALIVE? In a snowy wood, Mike peers at a wood frog lying perfectly still in its hollow under frosty leaves;
// ice crystals sparkle and his eyes widen. Slow macro dolly toward the frog.
const M1: V3 = [-1.15, 0, 0.35];
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "frog", "forest", "shelter", "sparkles", "snowfall"]);
  shelterAt(w, 0.55, 1); nestFrog(w, f, { frozen: 1 });
  snowAt(w, f, v3(0, 2, 0), 6, 5, 0.7, 0.006);
  const wow = seg(l, 68, 76);
  poseMike(w, f, { at: M1, yaw: yawTo(M1, FROG_C) , look: FROG_C, lean: 0.18, surprise: 0.9 * wow, squash: 0.04 * wow * Math.sin(l / 2),
    arms: { left: { offset: [-0.2, 0.18, 0.14], weight: 0.85 * wow }, right: { offset: [0.2, 0.18, 0.14], weight: 0.85 * wow } } });
  sparkle(w, f, FROG_C.clone().add(v3(0, 0.15, 0.1)), 0.35, 12, 3, 0.4);
  lightAt(w, FROG_C, { key: 0.9, dir: v3(0.4, 0.8, 0.6) }); w.key.color.set("#eef4ff"); w.fill.groundColor.set("#bcd0e6");
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.3 - 0.15 * t, 1.1 - 0.4 * t, 3.5 - 1.0 * t], [-0.3, 0.3, 0], 50), bg: WINTER, labels: [
    { at: FROG_C.clone().add(v3(0.05, 0.05, 0.1)), text: "FROZEN SOLID?", color: "#9fe2ff", k: seg(l, 16, 24) * (1 - seg(l, 90, 96)), dx: 140, dy: -260 },
  ] };
};

// 2 · MEET THE WOOD FROG. Autumn flashback: the same frog hops over the moss and leaves and stops beside Mike, who
// waves. Warm amber leaves, cool shadows. Low tracking shot.
const M2: V3 = [-0.55, 0, 0.0], F2A: V3 = [1.9, 0, 0.45], F2B: V3 = [-0.05, 0, 0.45];
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "frog", "forest", "sparkles"]);
  w.forest.set(SEASON.autumn);
  const hp = hopsAlong(l, 6, 24, 3, F2A, F2B, 0.16), yaw = -Math.PI / 2 + 0.25 * seg(l, 80, 92);
  placeFrog(w, f, hp.at, yaw, 0.8, { hop: hp.hop, eyes: 1 });
  const fc = v3(hp.at[0], 0.18, hp.at[2]), wave = seg(l, 64, 70) * (1 - seg(l, 112, 120));
  poseMike(w, f, { at: M2, yaw: yawTo(M2, fc) - 0.2, look: fc, joy: l > 70 && l < 115,
    arms: { right: { offset: [0.16 + 0.07 * Math.sin(l / 3), 0.42, 0.08], weight: wave } } });
  lightAt(w, v3(0.4, 0.3, 0.3), { dir: v3(0.7, 0.6, 0.5), rimA: 1.2 }); w.key.color.set("#ffd8a0"); w.rimA.color.set("#ff9a5a"); w.fill.color.set("#ffe6c0"); w.fill.groundColor.set("#7a4a2a");
  setFog(w, "#f3c890", 10, 34);
  const camX = (hp.at[0] + M2[0]) / 2 + 0.15;
  return { cam: look([camX, 0.62, 3.1], [camX - 0.1, 0.3, 0.1], 50), bg: AUTUMN, labels: [
    { at: fc.clone().add(v3(0, 0.05, 0)), text: "WOOD FROG", color: "#ffbf5a", k: seg(l, AT(141, 1) - 2, AT(141, 1) + 6) * (1 - seg(l, 74, 80)), dx: -120, dy: -230 },
    { at: v3(hp.at[0] - 0.1, 0.25, hp.at[2] + 0.02), text: "DARK EYE MASK", color: "#ffd8a0", k: seg(l, 84, 92), dx: 60, dy: -260 },
  ], pills: [TOP("FLASHBACK: AUTUMN", "#ffbf5a", seg(l, 4, 12))] };
};

// 3 · WINTER ARRIVES. Time-lapse: snow piles up over the leaf litter; a cutaway reveals the frog resting in a shallow
// hollow under the leaves while Mike watches from beside it, careful not to disturb it. Gentle crane down.
const M3: V3 = [-1.0, 0, 0.15];
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "frog", "forest", "shelter", "snowfall", "sparkles"]);
  const sn = tween(l, 0, 80, E.inOutSine);
  w.forest.set({ autumn: 1, snow: sn, spring: 0 });
  shelterAt(w, 0.6 * tween(l, 20, 100, E.inOutSine), sn);
  nestFrog(w, f, { frozen: 0.5 * seg(l, 88, 115), eyes: 1 - seg(l, 85, 105), breathe: 1 });
  snowAt(w, f, v3(0, 2.4, 0), 7, 5, seg(l, 0, 10), 0.012);
  poseMike(w, f, { at: M3, yaw: yawTo(M3, FROG_C) - 0.1, look: FROG_C, lean: 0.12, tilt: -0.05 });
  lightAt(w, v3(-0.3, 0.3, 0), { key: 0.9 - 0.2 * sn }); w.key.color.set("#fff0d6").lerp(new THREE.Color("#e6efff"), sn);
  setFog(w, "#" + new THREE.Color("#f3c890").lerp(new THREE.Color("#dfeaf6"), sn).getHexString(), 10, 36);
  if (sn > 0.5) sparkle(w, f, v3(0, 0.6, 0.2), 0.8, 8, 5, 0.3);
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.3 - 0.1 * t, 2.6 - 1.7 * t, 3.2 - 0.9 * t], [-0.25, 0.3 - 0.0 * t, 0], 50), bg: mixBg(AUTUMN, WINTER, sn), labels: [
    { at: v3(-0.4, 0.55, -0.2), text: "LEAF SHELTER", color: "#ffbf5a", k: seg(l, AT(322, 2) - 4, AT(322, 2) + 4), dx: 40, dy: -240 },
  ], pills: [TOP("TIME-LAPSE", "#cfe8ff", seg(l, 6, 14))] };
};

// 4 · ICE INSIDE. Into a simplified, see-through tissue model: blue ice crystals grow in the spaces BETWEEN rounded
// cells, never inside them. Mike points his tiny flashlight. Macro orbit.
const TIS4 = v3(0.3, 1.25, -0.6), M4: V3 = [-0.95, 0.42, 0.9];
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "tissue", "platform", "flashlight", "sparkles"]);
  const ts = w.tissue; ts.root.position.copy(TIS4); ts.root.rotation.set(0.12, -0.35 + 0.0025 * l, 0);
  poseTissue(ts, f, tween(l, 8, 110, E.inOutSine));
  w.platform.position.set(M4[0], M4[1] - 0.15, M4[2]); w.platform.scale.setScalar(0.6);
  const ball = ballAt(f, M4, false, 0.8), hand = reach(ball, TIS4, 0.42).add(v3(0, -0.05, 0));
  poseMike(w, f, { at: M4, yaw: yawTo(M4, TIS4) - 0.15, look: TIS4, scale: 0.8, surprise: 0.4 * seg(l, 60, 70), arms: { right: { target: hand, weight: tween(l, 4, 14, E.outBack) } } });
  const fl = w.flashlight; fl.position.copy(hand); fl.lookAt(TIS4); fl.scale.setScalar(0.9 * tween(l, 4, 14, E.outBack) + 0.0001);
  w.spot.position.copy(TIS4).add(v3(-0.8, 0.3, 1.0)); w.spot.intensity = 3;
  sparkle(w, f, TIS4, 1.3, 10, 9, 0.3, "#bfe8ff");
  lightAt(w, TIS4, { dir: v3(0.4, 0.7, 0.8), rimA: 1.2, rimB: 1.4, fill: 0.7 }); w.rimA.color.set("#7fb8ff");
  setFog(w, "#123067", 60, 120);
  const ang = 0.25 - 0.5 * tween(l, 0, len, E.inOutSine), R = 4.6;
  const cell = ts.root.localToWorld(ts.cellPos[13].clone()), ice = ts.root.localToWorld(ts.icePos[ts.iceOrder[4]].clone());
  return { cam: look([TIS4.x - 0.3 + Math.sin(ang) * R, 1.5, TIS4.z + 0.6 + Math.cos(ang) * R], [0.0, 1.05, -0.3], 50), bg: MICRO, wash: ["#ffffff", 0.7 * (1 - seg(l, 0, 8))], labels: [
    { at: ice, text: "ICE", color: "#7fd4ff", k: seg(l, AT(388, 3) + 6, AT(388, 3) + 14), dx: -60, dy: -170 },
    { at: cell, text: "CELLS", color: "#ffb7a0", k: seg(l, AT(425, 3) - 4, AT(425, 3) + 4), dx: 90, dy: -200 },
  ], pills: [TOP("ICE ONLY BETWEEN CELLS · ILLUSTRATION", "#7fd4ff", seg(l, 56, 64))] };
};

// 5 · NATURAL ANTIFREEZE. A glowing hologram of the frog: the liver sends golden glucose (sugar) along the vessels to
// the cells, which glow safe and whole; then the flow slows as circulation stops. Mike watches. Smooth follow shot.
const HOLO5 = v3(0.35, 0.35, -0.7), M5: V3 = [-0.75, 0.42, 0.65];
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "holo", "platform", "sparkles"]);
  const h = w.holo; h.root.position.copy(HOLO5); h.root.rotation.set(0, 0.55, 0);
  const slow = seg(l, 112, 134), flow = seg(l, AT(548, 4) - 12, AT(548, 4));
  poseHolo(h, l, flow, 0.014 * (1 - 0.85 * slow));
  const cellGlow = seg(l, 70, 90); h.cellMat.opacity = 0.35 + 0.55 * cellGlow; h.cells.forEach((c, k) => c.scale.setScalar(1 + 0.12 * cellGlow * Math.sin(f / 5 + k)));
  (h.liver.material as THREE.ShaderMaterial).uniforms.uK.value = 1.2 + 0.8 * seg(l, AT(525, 4) - 4, AT(525, 4) + 4) * (0.7 + 0.3 * Math.sin(f / 4));
  h.root.updateMatrixWorld(true);
  w.platform.position.set(M5[0], M5[1] - 0.15, M5[2]); w.platform.scale.setScalar(0.6);
  const liver = h.root.localToWorld(h.liver.position.clone()), cell = h.root.localToWorld(h.cells[3].position.clone()), mid = h.root.localToWorld(h.vessels[2].getPoint(0.5));
  poseMike(w, f, { at: M5, yaw: yawTo(M5, HOLO5) - 0.1, look: l < 60 ? liver : cell, scale: 0.8, joy: l > 92 && l < 112, surprise: 0.4 * seg(l, 34, 42) * (1 - seg(l, 70, 80)),
    arms: { right: { target: reach(ballAt(f, M5, false, 0.8), liver, 0.44), weight: tween(l, 8, 18, E.outBack) * (1 - seg(l, 52, 60)) } } });
  sparkle(w, f, cell, 0.25, 6, 13, 0.3 * cellGlow, "#ffe69a");
  lightAt(w, HOLO5, { dir: v3(0.3, 0.8, 0.8), fill: 0.7 });
  setFog(w, "#0f2a4a", 60, 120);
  const t = tween(l, 0, len, E.inOutSine), tg = liver.clone().lerp(cell, 0.5 * t);
  return { cam: look([0.0 + 0.3 * t, 1.6, 4.9 - 0.6 * t], [tg.x - 0.45, tg.y + 0.15, tg.z], 50), bg: HOLO, labels: [
    { at: liver, text: "LIVER", color: "#ff8a4a", k: seg(l, AT(525, 4) - 2, AT(525, 4) + 6) * (1 - seg(l, 60, 66)), dx: -120, dy: -220 },
    { at: mid, text: "GLUCOSE = SUGAR", color: "#ffd23f", k: seg(l, AT(548, 4) - 2, AT(548, 4) + 6) * (1 - seg(l, 84, 90)), dx: 0, dy: -260 },
    { at: cell, text: "CELLS PROTECTED", color: "#ffe69a", k: seg(l, AT(597, 4) - 4, AT(597, 4) + 4), dx: -60, dy: -240 },
  ], pills: [TOP("SIMPLIFIED ILLUSTRATION", "#8fffc8", seg(l, 6, 14))] };
};

// 6 · HEART STOPS. Over the frog in its snowy hollow a soft see-through heart beats slower and slower, then stops; its
// pulse light fades and the heart melts away to the still frog. Mike watches quietly. Slow push in.
const M6: V3 = [-0.75, 0, 0.6], BEATS6 = [0, 12, 27, 47];
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "frog", "forest", "shelter", "heart", "snowfall", "sparkles"]);
  shelterAt(w, 0.65, 1); nestFrog(w, f, { frozen: 1 });
  snowAt(w, f, v3(0, 2.4, 0), 6, 5, 0.6, 0.005);
  const fade = 1 - seg(l, 56, 70);
  heartAt(w, l, BEATS6, v3(0.05, 0.78, 0.35), 0.42, fade);
  poseMike(w, f, { at: M6, yaw: yawTo(M6, FROG_C), look: l < 60 ? v3(0.05, 0.78, 0.35) : FROG_C, tilt: -0.06, lean: 0.05 });
  lightAt(w, FROG_C, { key: 0.7, fill: 0.8 }); w.key.color.set("#dfe8ff"); w.fill.groundColor.set("#a8bcd6");
  setFog(w, "#c6d6ea");
  w.spot.position.set(0.05, 0.9, 0.7); w.spot.intensity = 1.8 * fade;
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.25 - 0.1 * t, 1.15 - 0.35 * t, 2.8 - 0.8 * t], [-0.15, 0.42 - 0.12 * t, 0], 50), bg: mixBg(WINTER, NIGHT, 0.35), exposure: 0.95, labels: [
    { at: FROG_C.clone().add(v3(0.0, 0.05, 0.1)), text: "MOTIONLESS", color: "#b8c8ff", k: seg(l, AT(702, 5) - 4, AT(702, 5) + 4), dx: 130, dy: -230 },
  ], pills: [TOP("NO HEARTBEAT · NO BREATHING", "#ff8aa8", seg(l, AT(689, 5) - 6, AT(689, 5) + 2))] };
};

// 7 · MONTHS FROZEN. A locked-off time-lapse over the same snowy shelter: the sun and the moon wheel across the sky,
// snow falls and the light changes, while Mike watches a blank flip calendar spin through its pages.
const M7: V3 = [-0.95, 0, 0.45], CAL7: V3 = [0.5, 0, 0.85];
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "frog", "forest", "shelter", "calendar", "sun", "moon", "snowfall", "sparkles"]);
  shelterAt(w, 0.7, 1); nestFrog(w, f, { frozen: 1 });
  const P = 46, a = (l / P) * TAU - Math.PI / 2 + 0.6, day = sstep(-0.25, 0.35, Math.sin(a));
  w.sky.sun.position.set(Math.cos(a) * 9, Math.sin(a) * 6 + 2.5, -16); w.sky.moon.position.set(-Math.cos(a) * 9, -Math.sin(a) * 6 + 2.5, -16);
  w.sky.sun.visible = w.sky.sun.position.y > -1; w.sky.moon.visible = w.sky.moon.position.y > -1;
  snowAt(w, f, v3(0, 2.4, 0), 7, 5, 0.8, 0.012);
  const c = w.calendar; c.root.position.set(...CAL7); c.root.rotation.set(0, -0.35 + 0.2 * Math.sin(l / 25), 0); c.root.scale.setScalar(0.66);
  c.pages.forEach((p, k) => { const u = frac(l / 9 / c.pages.length + k / c.pages.length); p.rotation.x = -Math.PI * sstep(0.0, 0.16, u) * (1 - sstep(0.95, 1, u)); });
  poseMike(w, f, { at: M7, yaw: yawTo(M7, v3(CAL7[0], 0.4, CAL7[2])), look: v3(CAL7[0], 0.4, CAL7[2]), surprise: 0.7 * seg(l, AT(819, 6) - 4, AT(819, 6) + 2), lean: 0.06,
    arms: { right: { target: reach(ballAt(f, M7), v3(CAL7[0], 0.45, CAL7[2]), 0.5), weight: tween(l, AT(819, 6) - 4, AT(819, 6) + 6, E.outBack) * (1 - seg(l, 120, 130)) } } });
  lightAt(w, v3(-0.4, 0.3, 0.3), { key: 0.25 + 0.75 * day, fill: 0.45 + 0.55 * day, env: 0.5 + 0.5 * day, rimA: 0.6 + 0.6 * day });
  w.key.color.set("#bcd0ff").lerp(new THREE.Color("#fff2dc"), day); w.fill.color.set("#7088c8").lerp(new THREE.Color("#e6f6ff"), day); w.fill.groundColor.set("#a8bcd6");
  w.spot.position.set(0, 0.9, 0.8); w.spot.intensity = 0.6 * (1 - day);
  setFog(w, "#" + new THREE.Color(NIGHT.low).lerp(new THREE.Color(WINTER.low), day).getHexString(), 12, 40);
  sparkle(w, f, v3(0, 0.6, 0.2), 0.9, 8, 15, 0.3 * (1 - day));
  return { cam: look([0.0, 1.25, 3.6], [-0.1, 0.4, 0.2], 50), bg: mixBg(NIGHT, WINTER, day), labels: [
    { at: v3(CAL7[0], 0.65, CAL7[2]), text: "≈193 DAYS (AVERAGE)", color: "#ffd23f", k: seg(l, AT(828, 6), AT(828, 6) + 8), dx: -150, dy: -330 },
  ], pills: [TOP(l < AT(810, 6) ? "ALASKA · FIELD STUDY" : "OVER 6 MONTHS FROZEN", "#b8c8ff", seg(l, AT(752, 6) - 4, AT(752, 6) + 4))] };
};

// 8 · SPRING THAW. Warm sunlight melts the snow on the shelter, drops of meltwater gather and fall; a soft heart
// starts to pulse again over the frog, and the frog opens its eyes as Mike smiles. Gentle focus shift.
const M8: V3 = [-0.8, 0, 0.6], BEATS8 = [68, 84, 98, 109];
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "frog", "forest", "shelter", "heart", "sparkles"]);
  const melt = tween(l, 4, 74, E.inOutSine);
  w.forest.set({ autumn: 1, snow: 1 - 0.85 * melt, spring: melt });
  shelterAt(w, 0.7 * (1 - melt), 1 - melt);
  const thaw = seg(l, 40, 92), open = seg(l, AT(959, 7) - 4, AT(959, 7) + 4);
  nestFrog(w, f, { frozen: 1 - thaw, eyes: open, breathe: open });
  { const d = w.shelter.drops, r = rand(5301), m = new THREE.Matrix4(), q = new THREE.Quaternion(); d.visible = melt > 0.05 && melt < 0.98;
    for (let i = 0; i < d.count; i++) { const ph = (r() * 0.9 + 0.05) * Math.PI, R = w.shelter.R + 0.2 * (1 - melt), u = frac(l / (14 + 10 * r()) + r()), x = Math.cos(ph) * R * 0.98, z = -Math.sin(ph) * R * 0.3;
      m.compose(v3(x, Math.max(0, 0.12 * (1 - u) + 0.05), z + 0.15), q, v3(1, 1.3, 1).multiplyScalar(Math.sin(Math.PI * u))); d.setMatrixAt(i, m); }
    d.instanceMatrix.needsUpdate = true; }
  const hk = seg(l, 64, 70) * (1 - seg(l, 112, 119));
  heartAt(w, l, BEATS8, v3(0.0, 0.62, 0.25), 0.26, hk);
  poseMike(w, f, { at: M8, yaw: yawTo(M8, FROG_C), look: FROG_C, joy: l > AT(959, 7) - 2, lean: 0.08, lift: 0.04 * Math.max(0, Math.sin((l - 95) / 4)) * seg(l, 95, 100),
    arms: { left: { offset: [-0.2, 0.25, 0.1], weight: seg(l, 96, 104) }, right: { offset: [0.2, 0.25, 0.1], weight: seg(l, 96, 104) } } });
  sparkle(w, f, v3(0, 0.7, 0.1), 0.7, 10, 17, 0.35, "#fff2c0");
  lightAt(w, FROG_C, { key: 1.1, dir: v3(0.6, 0.7, 0.5) }); w.key.color.set("#ffe2b0"); w.fill.groundColor.set("#8a7a5a");
  setFog(w, "#" + new THREE.Color(WINTER.low).lerp(new THREE.Color(SPRING.low), melt * 0.6).getHexString());
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.45 - 0.25 * t, 1.25 - 0.55 * t, 2.2 + 0.2 * t], [-0.05 - 0.15 * t, 0.62 - 0.3 * t, 0], 50), bg: mixBg(WINTER, SPRING, melt * 0.7), labels: [
    { at: v3(0.5, 0.5, 0.05), text: "ICE MELTS", color: "#7fd4ff", k: seg(l, AT(908, 7) - 4, AT(908, 7) + 4) * (1 - seg(l, 62, 66)), dx: 60, dy: -260 },
    { at: v3(0.0, 0.62, 0.25), text: "BEATING AGAIN", color: "#ff8aa8", k: seg(l, AT(951, 7) - 4, AT(951, 7) + 4), dx: 110, dy: -230 },
  ] };
};

// 9 · BACK TO HOPPING. Spring: fresh green shoots and flowers; the frog hops out of its shelter toward the sparkling
// pond while Mike cheers with raised arms. Low tracking camera, warm sunlight.
const F9A: V3 = [0.15, 0, 0.35], F9B: V3 = [1.1, 0, 0.15], M9: V3 = [1.45, 0, -1.05];
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "frog", "forest", "shelter", "sparkles"]);
  w.forest.set(SEASON.spring); shelterAt(w, 0, 0);
  const hp = hopsAlong(l, AT(1037, 8) - 8, 20, 3, F9A, F9B, 0.18), yaw = Math.atan2(F9B[0] - F9A[0], F9B[2] - F9A[2]);
  placeFrog(w, f, hp.at, l < AT(1037, 8) - 14 ? yaw * seg(l, 0, 20) : yaw, 0.8, { hop: hp.hop, eyes: 1, breathe: 1 });
  const cheer = seg(l, 40, 48);
  poseMike(w, f, { at: M9, yaw: yawTo(M9, v3(hp.at[0], 0, hp.at[2])), look: v3(hp.at[0], 0.2, hp.at[2]), joy: l > 40, lift: 0.08 * Math.max(0, Math.sin((l - 40) / 5)) * cheer,
    arms: { left: { offset: [-0.24, 0.32 + 0.04 * Math.sin(l / 3), 0.06], weight: cheer }, right: { offset: [0.24, 0.32 + 0.04 * Math.sin(l / 3 + 1), 0.06], weight: cheer } } });
  sparkle(w, f, v3(POND.x - 0.3, 0.05, POND.z + 0.4), 1.0, 14, 19, 0.35, "#fff7d6");
  w.forest.ripples.forEach((r, k) => { const u = frac(l / 50 + k / 3); r.position.set(-0.4 + k * 0.3, -0.04, 0.4 - k * 0.2); r.scale.setScalar(0.2 + 0.6 * u); (r.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - u); });
  lightAt(w, v3(0.4, 0.3, -0.4), { key: 1.1, dir: v3(0.6, 0.7, 0.4), rimA: 1.2 }); w.key.color.set("#fff0c8"); w.fill.color.set("#e6fff0"); w.fill.groundColor.set("#4a7a3a");
  setFog(w, SPRING.low, 12, 40);
  const t = tween(l, 0, len, E.inOutSine), fx = hp.at[0], fz = hp.at[2];
  return { cam: look([0.75 + 0.2 * fx, 1.0, 2.9 + 0.2 * fz], [0.6 + 0.2 * fx, 0.3, -0.4 + 0.2 * fz], 50), bg: SPRING, labels: [
    { at: v3(fx, 0.2, fz), text: "BREATHING", color: "#7dff9a", k: seg(l, AT(1006, 8) - 2, AT(1006, 8) + 6) * (1 - seg(l, 40, 46)), dx: 40, dy: -220 },
  ], pills: [TOP("IT NEVER DIED!", "#7dff9a", seg(l, AT(1069, 8) - 4, AT(1069, 8) + 4))] };
  void t;
};

// 10 · NATURE IS AMAZING. Mike and the wood frog side by side at the spring pond; behind them the sky wipes from frost
// to blossom, petals drift down. The frog gives a happy hop and Mike waves. Gentle pullback.
const F10: V3 = [0.25, 0, -0.55], M10: V3 = [-0.45, 0, -0.35];
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "frog", "forest", "sparkles", "petals"]);
  w.forest.set(SEASON.spring);
  const hop = l > 40 && l < 62 ? (l - 40) / 22 : 0, arc = hopArc(hop);
  placeFrog(w, f, [F10[0], gh(F10[0], F10[2]) + 0.1 * arc.up, F10[2]], -0.3, 0.85, { hop, eyes: 1, breathe: 1 });
  const wave = seg(l, AT(1144, 9), AT(1144, 9) + 6) * (1 - seg(l, 160, 175));
  poseMike(w, f, { at: M10, yaw: 0.35, joy: true, look: v3(0.2, 0.8, 4), lift: 0.06 * Math.max(0, Math.sin((l - 20) / 5)) * seg(l, 20, 26) * (1 - seg(l, 34, 40)),
    arms: { right: { offset: [0.16 + 0.07 * Math.sin(l / 3), 0.42, 0.08], weight: wave }, left: { offset: [-0.22, 0.25, 0.1], weight: seg(l, 14, 22) * (1 - seg(l, 34, 40)) } } });
  petalsAt(w, f, v3(0, 1.6, -0.5), 5, 3.4, seg(l, 20, 40));
  sparkle(w, f, v3(-0.1, 0.6, -0.4), 1.1, 14, 23, 0.45, "#fff2c0");
  w.forest.ripples.forEach((r, k) => { const u = frac(l / 50 + k / 3); r.position.set(-0.4 + k * 0.3, -0.04, 0.4 - k * 0.2); r.scale.setScalar(0.2 + 0.6 * u); (r.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - u); });
  lightAt(w, v3(0, 0.3, -0.5), { key: 1.1, dir: v3(0.5, 0.7, 0.6), rimA: 1.3, rimB: 1.3 }); w.key.color.set("#fff0c8"); w.rimA.color.set("#ff9ad5"); w.fill.color.set("#e6fff0"); w.fill.groundColor.set("#4a7a3a");
  setFog(w, SPRING.low, 14, 45);
  const t = tween(l, 0, len, E.inOutSine), split = 0.55 - 0.7 * tween(l, 30, 120, E.inOutSine);
  return { cam: look([0.0, 0.85 + 0.7 * t, 2.4 + 2.2 * t], [-0.05, 0.38 + 0.1 * t, -0.5], 50), bg: SPRING, split: Math.max(0, split), pills: [
    TOP("NEVER FREEZE A REAL FROG", "#9fe2ff", seg(l, 6, 14) * (1 - seg(l, AT(1176, 9) - 10, AT(1176, 9) - 4))),
    TOP("FOLLOW FACT TOONZ", "#ffd23f", seg(l, AT(1176, 9) - 2, AT(1176, 9) + 6)),
  ] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = frogScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 70, kind: "chime", variant: "sparkle", label: "frost sparkles" },
  { frame: 374 + 1, kind: "whoosh", variant: "soft", label: "into the tissue" },
  { frame: 986 + AT(1037, 8) - 8 + 4, kind: "pop", label: "first hop" },
  { frame: 1105 + 40 + 2, kind: "bubble", variant: "splash", label: "happy hop" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const frog: Film = {
  meta: { title: "The Frog That Survives Being Frozen!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 400,
    score: { tempo: BPM, form: "mystery autumn winter ice glucose stop months thaw hop finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
