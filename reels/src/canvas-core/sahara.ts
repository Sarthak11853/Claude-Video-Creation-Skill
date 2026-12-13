// THE SAHARA DESERT WAS ONCE GREEN! A ~43 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          on a golden dune Mike shades his eyes; a portal opens onto the same land, green, and he steps
//                   through it into the Sahara of about eight thousand years ago: lakes, rivers, grassland, wildlife
//                   and people.
//   Transformation: slow changes in Earth's orbit and the wobble of its axis gave northern summers more sunlight,
//                   strengthening the monsoon; rain filled Lake Mega-Chad, once Africa's largest lake.
//   Payoff:         as the orbit kept shifting the rains weakened, the lakes shrank and around five thousand years
//                   ago much of the region turned dry again; a split globe (then | now) shows that Earth's
//                   landscapes never stand still.
// The token: the land itself, one place seen green and gold (the portal window, the time-lapse, the split globe).
//
// Clock: the narration (Kokoro, voice af_heart; films/sahara/narration.json, baked in saharaVoice.ts) is measured
// first; every cut sits on the 1800/17 bpm grid (a beat = 17 frames) just before its line.
// THOUSANDS OF YEARS ARE COMPRESSED, AND THE GREEN INTERVAL (ROUGHLY 15,000 TO 5,000 YEARS AGO) VARIED BY REGION:
// the north-east stays drier on the globe, and the land never turns uniformly green. The orbit model, the axis wobble
// and every size are illustrations, not to scale. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./saharaVoice";
import { saharaScore } from "./saharaScore";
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
import { buildWorld, showOnly, landH, faceLL, fromLL, poseBeast, posePerson, flap, sstep, FULL, DRY_LEVEL, LAKE, OASES, OUTCROP, type World, type Beast, type Person } from "./saharaWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1292;                                                              // 19 bars: the voice (1262) up to the bar
const CUTS = [0, 102, 238, 357, 476, 595, 731, 850, 986, 1105, N];          // each just before its line, on the grid
const TITLES = ["GREEN SAHARA?", "TRAVEL BACK IN TIME", "LAKES AND RIVERS", "A DIFFERENT WORLD", "EARTH'S ORBIT", "STRONGER MONSOONS", "MEGA LAKE CHAD", "RAIN BEGINS TO FADE", "A DESERT RETURNS", "EARTH NEVER STANDS STILL"];
const TITLE_ACCENT = ["#8dff7a", "#62f4ff", "#5fd0ff", "#ffd23f", "#ffcf5a", "#62e8ff", "#4fc3ff", "#ffb35a", "#ffbf5a", "#8dff7a"];
const EVENTS = phrases(T, { shape: "9x16", maxChars: 26, maxWords: 4 });
const TAU = Math.PI * 2;
const PORTAL_OPEN1 = 34, THROUGH2 = 102 + 76, FLASH6 = 595 + 96;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const SPACE: Bg = { top: "#050720", mid: "#0f1442", low: "#1f2160", glow: "rgba(120,140,255,0.16)" };
const backdrop = (ctx: Ctx, env: Env, o: Bg) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top); g.addColorStop(0.55, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  if (o.glow) { const rg = ctx.createRadialGradient(env.W * 0.5, env.H * 0.35, 0, env.W * 0.5, env.H * 0.35, env.H * 0.6); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H); }
  ctx.restore();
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
    ctx.fillStyle = "rgba(20,12,6,0.45)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#2a1a5e"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd34a", color: "#ffffff", plate: "rgba(24,22,64,0.8)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(24,20,60,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const gy = (x: number, z: number) => landH(x, z);
const on = (x: number, z: number, dy = 0): V3 => [x, gy(x, z) + dy, z];
const frac = (x: number) => x - Math.floor(x);
/** a point in Mike's own frame (x right, y up, z forward) placed at `at`, turned `yaw` */
const local = (at: V3, yaw: number, o: V3) => v3(at[0] + o[0] * Math.cos(yaw) + o[2] * Math.sin(yaw), at[1] + o[1], at[2] - o[0] * Math.sin(yaw) + o[2] * Math.cos(yaw));
const yawTo = (from: V3, to: THREE.Vector3) => Math.atan2(to.x - from[0], to.z - from[2]);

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
/** where Mike's ball will be this frame (from his own placement, never from the last frame's pose) */
const ballAt = (f: number, at: V3, float = false, scale = 1) => v3(at[0], at[1] + (float ? Math.sin(f / 19) * 0.045 : 0) + 0.52 * scale, at[2]);
/** a reach toward a far point that stays within the arm: from the ball, a short way along the direction */
const reach = (from: THREE.Vector3, to: THREE.Vector3, d = 0.55) => from.clone().add(to.clone().sub(from).normalize().multiplyScalar(d));
/** Mike riding in his glass pod */
const podMike = (w: World, f: number, at: V3, scale: number, o: Omit<MikeOpts, "at" | "scale" | "float"> = {}) => {
  const c = w.capsule; c.visible = true; c.position.set(at[0], at[1] + 0.05 * scale * Math.sin(f / 18), at[2]); c.rotation.set(0, o.yaw ?? 0, 0.05 * Math.sin(f / 23)); c.scale.setScalar(scale);
  poseMike(w, f, { ...o, scale: 0.82 * scale, at: [c.position.x, c.position.y + 0.05 * scale, c.position.z] });
};
type Lights = { key?: number; rimA?: number; rimB?: number; fill?: number; env?: number; dir?: THREE.Vector3 };
const SUN = v3(0.55, 0.62, 0.35).normalize();
const lightAt = (w: World, focus: THREE.Vector3, o: Lights = {}) => {
  w.key.position.copy(focus).add((o.dir ?? SUN).clone().normalize().multiplyScalar(30)); w.key.target.position.copy(focus); w.key.intensity = 2.7 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-5, 3, -5)); w.rimA.target.position.copy(focus); w.rimA.intensity = 1.6 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(5, 2, -5)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.2 * (o.rimB ?? 1);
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

// ---------------------------------------------------------------- skies and eras
type Sky = { top: THREE.Color; mid: THREE.Color; hor: THREE.Color; ground: THREE.Color; sunK: number };
const sky = (top: string, mid: string, hor: string, ground: string, sunK = 1): Sky => ({ top: new THREE.Color(top), mid: new THREE.Color(mid), hor: new THREE.Color(hor), ground: new THREE.Color(ground), sunK });
const DESERT = sky("#3a8bdf", "#a6d3f2", "#f6ddb1", "#c79a5a");
const GREEN = sky("#2c82e3", "#8fcaf3", "#dcefee", "#6f8a4a");
const RAINY = sky("#5a76a3", "#9db3cd", "#cad6db", "#5f7650", 0.15);
const mixSky = (a: Sky, b: Sky, t: number): Sky => ({ top: a.top.clone().lerp(b.top, t), mid: a.mid.clone().lerp(b.mid, t), hor: a.hor.clone().lerp(b.hor, t), ground: a.ground.clone().lerp(b.ground, t), sunK: a.sunK + (b.sunK - a.sunK) * t });
type Era = { g: number; level: number; wet?: number; sky: Sky; fog?: [number, number] };
const NOW_ERA: Era = { g: 0, level: DRY_LEVEL, wet: 0, sky: DESERT };
const GREEN_ERA: Era = { g: 1, level: FULL, wet: 1, sky: GREEN };
const applyEra = (w: World, e: Era, cam: THREE.PerspectiveCamera) => {
  w.land.set(e.g, e.level, e.wet ?? e.g);
  const u = w.sky.u; u.uTop.value.copy(e.sky.top); u.uMid.value.copy(e.sky.mid); u.uHor.value.copy(e.sky.hor); u.uSun.value.copy(SUN); u.uSunK.value = e.sky.sunK;
  w.sky.mesh.position.copy(cam.position);
  w.fog.color.copy(e.sky.hor); w.fog.near = e.fog?.[0] ?? 28; w.fog.far = e.fog?.[1] ?? 95;
  w.fill.groundColor.copy(e.sky.ground);
};

// ---------------------------------------------------------------- life, weather
const placeBeast = (b: Beast, f: number, at: V3, yaw: number, scale: number, o: Parameters<typeof poseBeast>[2]) => {
  b.root.visible = true; b.root.position.set(...at); b.root.rotation.set(0, yaw, 0); b.root.scale.setScalar(scale); poseBeast(b, f, o); };
const placePerson = (p: Person, f: number, at: V3, yaw: number, scale: number, o: Parameters<typeof posePerson>[2]) => {
  p.root.visible = true; p.root.position.set(...at); p.root.rotation.set(0, yaw, 0); p.root.scale.setScalar(scale); posePerson(p, f, o); };
/** a herd grazing: each one's head goes down and up on its own slow cycle */
const grazeAt = (f: number, seed: number) => { const t = frac(f / (150 + 40 * Math.sin(seed * 7)) + seed * 0.37); return sstep(0.05, 0.18, t) * (1 - sstep(0.62, 0.76, t)); };
/** a flock of egrets crossing: from `from` along `dir` */
const birdsAt = (w: World, f: number, n: number, from: THREE.Vector3, dir: THREE.Vector3, speed: number, scale = 1) => {
  const r = rand(77), d = dir.clone().normalize(), yaw = Math.atan2(d.x, d.z);
  w.birds.forEach((b, i) => { if (i >= n) return; b.root.visible = true; const o = v3((r() - 0.5) * 3, (r() - 0.5) * 0.8, (r() - 0.5) * 2.2);
    b.root.position.copy(from).add(o).addScaledVector(d, f * speed); b.root.rotation.set(0, yaw, 0); b.root.scale.setScalar(scale * (0.8 + 0.4 * r())); flap(b, f, i); });
};
const cloudsAt = (w: World, list: [number, number, number, number][], k = 1) => {
  w.weather.cloudMat.opacity = k;
  w.weather.clouds.forEach((c, i) => { const q = list[i]; if (!q || k <= 0.01) { c.visible = false; return; } c.visible = true; c.position.set(q[0], q[1], q[2]); c.scale.setScalar(q[3]); c.rotation.y = i * 1.3; });
};
const rainAt = (w: World, f: number, c: THREE.Vector3, wd: number, h: number, k: number) => {
  const r = rand(91), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.12)), s = v3(1, 1, 1), p = v3(0, 0, 0);
  w.weather.rain.visible = k > 0.01; w.weather.rainMat.opacity = 0.5 * k;
  for (let i = 0; i < w.weather.rain.count; i++) { const a = r(), b = r(), sp = r(), t = frac(f * (0.045 + 0.02 * sp) + r());
    p.set(c.x + (a - 0.5) * wd + 0.12 * h * t, c.y + h * (0.5 - t), c.z + (b - 0.5) * wd * 0.8); s.setScalar(k > 0.01 ? 1 : 0); m.compose(p, q, s); w.weather.rain.setMatrixAt(i, m); }
  w.weather.rain.instanceMatrix.needsUpdate = true;
};
/** glowing motes of moist air flowing along `path` (0..1 -> a point), n of them */
const motesAt = (w: World, f: number, n: number, path: (u: number, i: number) => THREE.Vector3, speed: number, size: number, k: number) => {
  const r = rand(93), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = v3(1, 1, 1);
  w.weather.motes.visible = k > 0.01; w.weather.moteMat.opacity = 0.85 * k;
  for (let i = 0; i < w.weather.motes.count; i++) { const ph = r(), sz = 0.6 + 0.8 * r(); if (i >= n) { s.setScalar(0); m.compose(v3(0, -300, 0), q, s); w.weather.motes.setMatrixAt(i, m); continue; }
    const u = frac(f * speed * (0.8 + 0.4 * sz) + ph), fade = Math.min(1, u * 6, (1 - u) * 6); s.setScalar(size * sz * fade); m.compose(path(u, i), q, s); w.weather.motes.setMatrixAt(i, m); }
  w.weather.motes.instanceMatrix.needsUpdate = true;
};

// ---------------------------------------------------------------- the frame
type PortalView = { c: THREE.Vector3; n: THREE.Vector3; r: number; era: Era };
type Out = { cam: CamState; era?: Era; space?: Bg; portal?: PortalView; exposure?: number; vig?: number; labels?: Label[]; pills?: Pill[]; wash?: [string, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "saharaWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "saharaCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  st.renderer.clippingPlanes = [];
  // reset everything a shot may move (so any frame renders the same, in any order)
  for (const s of w.sparkles.children) s.visible = false;
  const objs: THREE.Object3D[] = [w.capsule, w.portal.root, w.platform, w.huts, w.fire, w.canoe, w.past.root, w.split.root, w.orbit.root, ...w.beasts.map((b) => b.root), ...w.people.map((p) => p.root), ...w.birds.map((b) => b.root), ...w.weather.clouds];
  for (const o of objs) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.huts.children.forEach((h) => { h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); });
  w.portal.set(0, 0); w.portal.mat.uniforms.uA.value = 1;
  (w.past.sunCap.material as THREE.MeshBasicMaterial).opacity = 0; (w.past.band.material as THREE.MeshBasicMaterial).opacity = 0;
  w.orbit.prec.rotation.set(0, 0, 0); w.orbit.spin.rotation.set(0, 0, 0); w.orbit.earth.position.set(0, 0, 0);
  w.weather.cloudMat.opacity = 1; w.weather.cloudMat.color.set("#ffffff"); w.weather.cloudMat.emissive.set("#dfe9ff");
  rainAt(w, f, v3(0, -300, 0), 1, 1, 0); motesAt(w, f, 0, () => v3(0, -300, 0), 0, 0, 0);
  w.key.color.set("#fff0d6"); w.fill.color.set("#d6ecff"); w.fill.groundColor.set("#a07a4a"); w.fog.color.set("#f4dcae"); w.fog.near = 28; w.fog.far = 95; w.sky.mesh.position.set(0, 0, 0); w.rimA.color.set("#ffd9a8"); w.rimB.color.set("#9fe2ff");
  const out = fn(w, f, local, cam, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  const opts = { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 } as const;
  if (out.space) { backdrop(ctx, env, out.space); w.fog.near = 1000; w.fog.far = 3000; }
  if (out.era) { w.sky.mesh.visible = true; applyEra(w, out.era, cam); backdrop(ctx, env, { top: "#" + out.era.sky.top.getHexString(), mid: "#" + out.era.sky.mid.getHexString(), low: "#" + out.era.sky.hor.getHexString() }); }
  draw3d(ctx, env, w.scene, cam, opts);
  if (out.portal && out.era) portalPass(ctx, env, w, cam, st.renderer, out.portal, opts);
  vignette(ctx, env, out.vig ?? 0.22, out.space ? "#070826" : "#3a2a1a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.pills) pills(ctx, env, out.pills);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};
/** the window through the portal: the land beyond the portal's plane, in the other era, inside the ring's opening;
 *  then Mike again on top wherever he is on this side of the plane */
const portalPass = (ctx: Ctx, env: Env, w: World, cam: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer, p: PortalView, opts: Parameters<typeof draw3d>[4]) => {
  const n = p.n.clone().normalize(), side = n.dot(cam.position.clone().sub(p.c));        // n points back toward the camera
  const toScreen = (q: THREE.Vector3) => { const s = q.clone().project(cam); return [(s.x + 1) / 2 * env.W, (1 - s.y) / 2 * env.H]; };
  const right = v3(0, 1, 0).cross(n).normalize(), up = n.clone().cross(right).normalize();
  const [cx, cy] = toScreen(p.c), [rx1, ry1] = toScreen(p.c.clone().addScaledVector(right, p.r)), [ux, uy] = toScreen(p.c.clone().addScaledVector(up, p.r));
  const rx = Math.hypot(rx1 - cx, ry1 - cy), ry = Math.hypot(ux - cx, uy - cy), full = side < 0.3 || rx > env.H * 2;
  if (!full && (rx < 2 || side < 0)) return;
  const beyond = new THREE.Plane().setFromNormalAndCoplanarPoint(n.clone().negate(), p.c);
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  if (!full) { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.clip(); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  applyEra(w, p.era, cam);
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, "#" + p.era.sky.top.getHexString()); g.addColorStop(1, "#" + p.era.sky.hor.getHexString()); ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H); ctx.restore();
  renderer.clippingPlanes = [beyond];
  draw3d(ctx, env, w.scene, cam, opts);
  renderer.clippingPlanes = [];
  ctx.restore();
  // Mike on this side of the plane, over the window
  const vis = w.scene.children.map((o) => o.visible);
  w.scene.children.forEach((o) => { if (o !== w.mike.rig.root && !(o as THREE.Light).isLight) o.visible = false; });
  renderer.clippingPlanes = [beyond.clone().negate()];
  draw3d(ctx, env, w.scene, cam, opts);
  renderer.clippingPlanes = [];
  w.scene.children.forEach((o, k) => { o.visible = vis[k]; });
};

// 1 · GREEN SAHARA? On a golden dune under a hot sky Mike shades his eyes and gazes out; beside him a portal swirls
// open, and through it the same land is green, with trees and lakes. He turns to it, amazed. Push in.
const M1: V3 = on(0, 0);
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "land", "sky", "portal", "sparkles", "clouds", "beasts"]);
  const open = E.outBack(seg(l, PORTAL_OPEN1, PORTAL_OPEN1 + 18)), R = 0.95;
  const pc = v3(0.95, M1[1] + 1.1, -0.1), camPos = v3(-0.2, M1[1] + 1.5, 5.2 - 0.8 * tween(l, 0, len, E.inOutSine));
  w.portal.root.position.copy(pc); w.portal.set(R * open, f / 9); w.portal.mat.uniforms.uA.value = 0.18; w.portal.root.rotation.set(0, Math.atan2(camPos.x - pc.x, camPos.z - pc.z), 0);
  const turn = tween(l, 40, 56, E.inOutSine), yaw = -0.35 + (yawTo(M1, pc) + 0.25 - -0.35) * turn;
  const shade = tween(l, 2, 12, E.outBack) * (1 - tween(l, 40, 50, E.inOutSine)), point = tween(l, 62, 74, E.outBack);
  poseMike(w, f, { at: M1, yaw, look: turn > 0.5 ? pc : v3(-6, M1[1] + 1.2, -6), surprise: 0.8 * seg(l, 50, 58) * (1 - 0.4 * seg(l, 80, 95)), lean: -0.1 * seg(l, 50, 58),
    arms: { right: { target: local(M1, yaw, [0.14, 0.86, 0.3]), weight: shade * 0.9 + 0 }, left: { target: reach(ballAt(f, M1), pc, 0.5), weight: point } } });
  if (open > 0.2) sparkle(w, f, pc, 0.9, 10, 3, 0.5);
  cloudsAt(w, [[-30, 16, -60, 3], [25, 18, -70, 3.6], [6, 20, -85, 3]], 0.8);
  // through the window: a giraffe and two gazelles on the green land beyond
  placeBeast(w.beasts[8], f, on(9, -8), -0.6, 1, { graze: 0.2 * grazeAt(f, 1) });
  placeBeast(w.beasts[0], f, on(6.5, -5.5), -1.2, 1, { graze: grazeAt(f, 2) }); placeBeast(w.beasts[1], f, on(7.6, -4.6), -2.0, 1, { graze: grazeAt(f, 3) });
  lightAt(w, v3(0, M1[1] + 0.6, 0));
  return { cam: look([camPos.x, camPos.y, camPos.z], [0.55, M1[1] + 0.5, 0], 50), era: NOW_ERA, portal: open > 0.02 ? { c: pc, n: camPos.clone().sub(pc).setY(0), r: R * open * 0.96, era: GREEN_ERA } : undefined,
    pills: [TOP("THE SAHARA TODAY", "#ffbf5a", seg(l, 8, 16) * (1 - seg(l, 44, 50)))] };
};

// 2 · TRAVEL BACK IN TIME. Mike hops through the portal and the camera follows him in: the dune gives way to the same
// land, green with grass and acacias, gazelles in the distance. Forward tracking.
const PZ = -2.6;
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "land", "sky", "portal", "sparkles", "clouds", "beasts", "birds"]);
  const walk = tween(l, 4, 112, E.inOutSine), mz = 0.2 - 8.6 * walk, mx = 0.15 * Math.sin(walk * 3), at: V3 = on(mx, mz), hop = Math.abs(Math.sin(walk * 8.6 * 2.4)) * seg(l, 4, 12) * (1 - seg(l, 104, 112));
  const pc = v3(0.05, gy(0, PZ) + 1.05, PZ);
  w.portal.root.position.copy(pc); w.portal.set(1.35, f / 9); w.portal.mat.uniforms.uA.value = 0.18;
  const cz = 3.6 - 8.2 * tween(l, 6, 118, E.inOutSine), camPos = v3(0.45, Math.max(gy(0.45, cz), at[1]) + 1.45, cz);
  const inside = camPos.z < PZ - 0.05;
  poseMike(w, f, { at: [at[0], at[1] + 0.09 * hop, at[2]], yaw: Math.PI + 0.1 * Math.sin(walk * 3), joy: l > 100, lift: 0, tilt: 0.06 * Math.sin(walk * 8.6 * 2.4),
    look: l > 112 ? v3(-4, at[1] + 1.2, mz - 6) : undefined, arms: l > 112 ? { left: { offset: [-0.18, 0.32, 0.1], weight: tween(l, 112, 120, E.outBack) }, right: { offset: [0.18, 0.32, 0.1], weight: tween(l, 112, 120, E.outBack) } } : {} });
  if (Math.abs(at[2] - PZ) < 0.9) sparkle(w, f, pc, 1.0, 14, 5, 0.55);
  cloudsAt(w, [[-26, 15, -55, 3], [20, 17, -62, 3.6], [2, 19, -80, 3.2], [-10, 18, -40, 2.6]], 1);
  placeBeast(w.beasts[0], f, on(3.2, -11), -2.5, 1, { graze: grazeAt(f, 2) }); placeBeast(w.beasts[1], f, on(4.4, -12.2), -2.1, 1, { graze: grazeAt(f, 3) });
  placeBeast(w.beasts[2], f, on(-4.2, -13), 2.4, 1, { graze: grazeAt(f, 4) }); placeBeast(w.beasts[8], f, on(-7, -16), 1.2, 1, { graze: 0.3 * grazeAt(f, 5) });
  birdsAt(w, f, 5, v3(-9, 4.2, -14), v3(1, 0, 0.15), 0.07, 1.1);
  lightAt(w, v3(at[0], at[1] + 0.6, at[2]));
  const era = inside ? GREEN_ERA : NOW_ERA;
  return { cam: look([camPos.x, camPos.y, camPos.z], [at[0] * 0.5, at[1] + 0.35, at[2] - 2.6], 52), era, portal: inside ? undefined : { c: pc, n: v3(0, 0, 1), r: 1.35 * 0.96, era: GREEN_ERA },
    pills: [TOP("≈ 8,000 YEARS AGO", "#8dff7a", seg(l, 14, 22))] };
};

// 3 · LAKES AND RIVERS. High over the green land in his glass pod, Mike looks down on a wide lake, rivers winding in
// through grassland and acacias. Crane up.
const POD3: V3 = [-4.4, 6.2, -5.8];
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "land", "sky", "clouds", "birds", "beasts"]);
  const t = tween(l, 0, len, E.inOutSine);
  const pod: V3 = [POD3[0] + 0.6 * t, POD3[1] + 0.3 * t, POD3[2] - 1.0 * t], lake = v3(LAKE.x - 2, FULL, LAKE.z + 6);
  podMike(w, f, pod, 1.0, { yaw: Math.PI - 0.5, look: lake, joy: l > 30 && l < 70, arms: { right: { target: reach(ballAt(f, pod, false, 0.82), lake, 0.5), weight: tween(l, 12, 24, E.outBack) * (1 - tween(l, 80, 92, E.inOutSine)) } } });
  cloudsAt(w, [[-30, 14, -50, 3.4], [22, 15, -58, 3.8], [0, 17, -78, 3.6], [36, 16, -30, 3], [-40, 15, -20, 3.2]], 1);
  birdsAt(w, f, 7, v3(-10, 3.6, -16), v3(1, 0, -0.3), 0.06, 1.4);
  placeBeast(w.beasts[0], f, on(-3, -13), -2.5, 1.2, { graze: grazeAt(f, 2) }); placeBeast(w.beasts[1], f, on(-2, -14), -2.1, 1.2, { graze: grazeAt(f, 3) });
  placeBeast(w.beasts[8], f, on(-6, -15.5), 1.2, 1.2, { graze: 0.3 * grazeAt(f, 5) });
  lightAt(w, v3(pod[0], 0, pod[2] - 6));
  const cp = v3(-3.4 + 0.4 * t, 7.4 + 3.6 * t, -1.2 + 1.6 * t), tg = v3(-2.6 + 2.5 * t, 4.6 - 3.8 * t, -9.5 - 8 * t);
  return { cam: look([cp.x, cp.y, cp.z], [tg.x, tg.y, tg.z], 54), era: { ...GREEN_ERA, fog: [40, 130] }, labels: [
    { at: lake, text: "LAKE", color: "#5fd0ff", k: seg(l, 8, 16), dx: 0, dy: -110 },
    { at: v3(-15.5, gy(-15.5, -14.6) + 0.1, -14.6), text: "RIVER", color: "#62f4ff", k: seg(l, 22, 30), dx: -30, dy: -120 },
    { at: v3(-1.5, gy(-1.5, -11) + 0.3, -11), text: "GRASSLAND", color: "#8dff7a", k: seg(l, 36, 44), dx: 120, dy: -60 },
  ] };
};

// 4 · A DIFFERENT WORLD. By the lake shore: gazelles graze, two giraffes browse an acacia, egrets fly over the water;
// further along, little faceless people by round thatched huts, a campfire, a dugout canoe on the lake. Lateral pan.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["land", "sky", "clouds", "beasts", "people", "huts", "fire", "canoe", "birds"]);
  const t = tween(l, 0, len, E.inOutSine);
  const herd: [number, number, number][] = [[-4.2, -11.6, -1.9], [-3.1, -12.4, -2.4], [-2.2, -11.3, -1.6], [-1.0, -12.8, -2.8], [-0.2, -11.9, -2.0], [-3.6, -13.6, -2.9]];
  herd.forEach(([x, z, yaw], k) => placeBeast(w.beasts[k], f, on(x, z), yaw + 0.25 * Math.sin(f / 60 + k), 1, { graze: grazeAt(f, k + 1), seed: k }));
  placeBeast(w.beasts[8], f, on(1.8, -14.2), -0.4, 1, { graze: 0.6 * grazeAt(f, 9), seed: 8 }); placeBeast(w.beasts[9], f, on(2.9, -13.2), 2.6, 0.9, { graze: 0.5 * grazeAt(f, 10), seed: 9 });
  const huts = w.huts; huts.position.set(0, 0, 0);
  [[6.4, -13.6, 0.4], [7.9, -14.6, -0.3], [8.9, -12.9, -0.8]].forEach(([x, z, yaw], k) => { const h = huts.children[k]; h.position.set(x, gy(x, z) - 0.05, z); h.rotation.y = yaw; });
  huts.children[3].position.set(0, -300, 0);
  w.fire.position.set(...on(7.2, -12.4)); (w.fire.getObjectByName("flame") as THREE.Mesh).scale.set(1 + 0.15 * Math.sin(f / 2.3), 1 + 0.3 * Math.sin(f / 1.7), 1);
  const walkP = tween(l, 0, len, (x) => x);
  placePerson(w.people[0], f, on(5.6 + 0.9 * walkP, -12.1), Math.PI / 2, 1, { walk: f / 30, seed: 0 });
  placePerson(w.people[1], f, on(8.3, -11.9), -2.4, 0.95, { seed: 1 });
  placePerson(w.people[2], f, on(7.6, -11.6), 3.0, 0.7, { seed: 2, wave: seg(l, 70, 80) });
  placePerson(w.people[3], f, on(6.7, -12.0), 1.1, 0.95, { seed: 3 });
  const cz = -18.6, cx = 9.5 - 0.6 * t; w.canoe.position.set(cx, FULL - 0.06, cz); w.canoe.rotation.set(0.02 * Math.sin(f / 15), Math.PI / 2 + 0.3, 0.03 * Math.sin(f / 11));
  placePerson(w.people[4], f, [cx, FULL + 0.02, cz], Math.PI / 2 + 0.3, 0.8, { seed: 4 }); w.people[4].legL.rotation.x = -1.4; w.people[4].legR.rotation.x = -1.4; w.people[4].armR.rotation.x = -0.6 + 0.5 * Math.sin(f / 8);
  birdsAt(w, f, 6, v3(-6, 3.2, -19), v3(1, 0, -0.1), 0.05, 1.2);
  cloudsAt(w, [[-20, 13, -55, 3], [14, 15, -62, 3.6], [34, 14, -48, 3]], 1);
  lightAt(w, v3(1.5 + 4 * t, 0.5, -12.5));
  const cp = v3(-2.4 + 9.6 * t, 0, -4.6 - 0.3 * t); cp.y = gy(cp.x, cp.z) + 2.0;
  return { cam: look([cp.x, cp.y, cp.z], [cp.x + 0.4, cp.y - 1.5, -13.6], 50), era: GREEN_ERA, labels: [
    { at: v3(-0.2, gy(-0.2, -11.9) + 1.0, -11.9), text: "WILDLIFE", color: "#ffd23f", k: seg(l, 12, 20) * (1 - seg(l, 52, 58)), dx: 40, dy: -170 },
    { at: v3(6.9, gy(6.9, -12.1) + 1.2, -12.1), text: "PEOPLE", color: "#ff9a4a", k: seg(l, 62, 70), dx: -120, dy: -190 },
  ] };
};

// 5 · EARTH'S ORBIT. Among the stars, on a little floating stage, Mike points at a model: the Sun, a near-circular
// orbit and a small Earth whose tilted axis slowly wobbles, tracing a golden circle. Slow orbit.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "platform", "orbit", "stars", "sparkles"]);
  w.platform.position.set(-0.75, 0.33, 0.9); w.platform.scale.setScalar(0.75);
  const o = w.orbit; o.root.position.set(0.55, 1.45, -1.3); o.root.scale.setScalar(0.85); o.root.rotation.set(0.12, 0, 0);
  const a = 0.8 + l * 0.011; o.earth.position.set(Math.cos(a) * o.R * 1.03, 0, Math.sin(a) * o.R);
  o.prec.rotation.y = -l * 0.035; o.spin.rotation.y = f * 0.12; o.cone.rotation.z = 0;
  o.root.updateMatrixWorld(true);
  const earth = wp(o.earth), sun = wp(o.sun), M: V3 = [-0.75, 0.48, 0.9];
  const point = tween(l, 8, 20, E.outBack), aim = l < 60 ? sun : earth;
  poseMike(w, f, { at: M, yaw: 0.55, look: aim, joy: l > 96, surprise: 0.3 * seg(l, 70, 80), arms: { right: { target: reach(ballAt(f, M), aim, 0.55), weight: point } } });
  sparkle(w, f, sun, 0.6, 8, 7, 0.45);
  lightAt(w, v3(0, 1, 0), { dir: v3(0.6, 0.5, 0.8), rimA: 1.2, fill: 0.8 });
  const ang = 0.25 - 0.45 * tween(l, 0, len, E.inOutSine), R = 5.0;
  return { cam: look([Math.sin(ang) * R - 0.2, 2.3, Math.cos(ang) * R + 0.2], [0.0, 0.95, -0.7], 50), space: SPACE, labels: [
    { at: earth.clone().add(v3(0, 0.25, 0)), text: "AXIS SLOWLY WOBBLES", color: "#ffd34a", k: seg(l, 72, 80), dx: -30, dy: -150 },
    { at: o.root.localToWorld(v3(-o.R * 1.03, 0, 0)), text: "ORBIT", color: "#9fd8ff", k: seg(l, 40, 48) * (1 - seg(l, 64, 70)), dx: 20, dy: -110 },
  ], pills: [TOP("NOT TO SCALE", "#9fd8ff", seg(l, 6, 14))] };
};

// 6 · STRONGER MONSOONS. The green-era Earth: a golden glow of stronger summer sun lights the north, and glowing
// motes of moist ocean air flow north over Africa; then, down on the land, rain clouds roll in and rain falls on the
// grass while Mike holds out his hands. Glide.
const s6: ShotFn = (w, f, l, cam, len) => {
  if (l < FLASH6 - 595) {
    showOnly(w, ["mike", "capsule", "past", "stars", "motes", "sparkles"]);
    const g = w.past; g.root.position.set(0.2, 1.35, 0); g.root.scale.setScalar(1.08); faceLL(g.root, 8 - 6 * tween(l, 0, 96, E.inOutSine), 14);
    (g.sunCap.material as THREE.MeshBasicMaterial).opacity = 0.26 * seg(l, 26, 44) * (0.9 + 0.1 * Math.sin(f / 6));
    (g.band.material as THREE.MeshBasicMaterial).opacity = 0.35 * seg(l, 66, 84);
    g.root.updateMatrixWorld(true);
    const flowK = seg(l, 52, 64);
    motesAt(w, f, 150, (u, i) => { const r = rand(500 + i)(); const lon = -24 + 50 * r, lat = -6 + 30 * u + 3 * Math.sin(u * 6 + i); return g.root.localToWorld(fromLL(lon, lat, 1.03)); }, 0.012, 0.32, flowK);
    const M: V3 = [-0.7, 0.5, 1.15];
    podMike(w, f, M, 0.7, { yaw: 0.6, look: g.root.position, arms: { right: { target: reach(ballAt(f, [M[0], M[1] + 0.035, M[2]], false, 0.574), g.root.position, 0.4), weight: tween(l, 30, 42, E.outBack) } } });
    lightAt(w, g.root.position, { dir: v3(-0.2, 0.55, 0.8), rimA: 1.1, fill: 0.7 });
    const t = tween(l, 0, 96, E.inOutSine);
    const north = g.root.localToWorld(fromLL(10, 30, 1.0)), wet = g.root.localToWorld(fromLL(14, 12, 1.0));
    return { cam: look([0.2 - 0.4 * t, 1.6, 4.9 - 0.4 * t], [0.05, 0.95, 0], 50), space: SPACE, wash: ["#ffffff", 0.8 * sstep(86, 96, l)], labels: [
      { at: north, text: "MORE SUMMER SUN", color: "#ffcf5a", k: seg(l, 44, 52) * (1 - seg(l, 84, 90)), dx: -20, dy: -270 },
      { at: wet, text: "MONSOON RAIN", color: "#62e8ff", k: seg(l, 82, 88), dx: 60, dy: -120 },
    ] };
  }
  // down on the land: rain on the grass
  showOnly(w, ["mike", "land", "sky", "clouds", "rain", "motes", "beasts"]);
  const k = l - (FLASH6 - 595), M: V3 = on(0.4, -3.2);
  const lake = v3(LAKE.x, FULL, LAKE.z);
  cloudsAt(w, [[-2, 6.2, -9, 1.6], [4, 6.8, -11, 1.9], [-7, 6.5, -13, 1.7], [9, 7.2, -16, 2.2], [-14, 7, -18, 2.2], [1, 7.5, -20, 2.3]], 1);
  w.weather.cloudMat.color.set("#c9d3e2"); w.weather.cloudMat.emissive.set("#8a9ab4");
  rainAt(w, f, v3(0, 3.0, -6.5), 18, 6.5, sstep(0, 8, k));
  motesAt(w, f, 90, (u, i) => { const r = rand(700 + i); const a = r(), b = r(); return v3(-9 + 18 * u, 1.0 + 3 * b + 0.3 * Math.sin(u * 7 + i), -2 - 12 * a); }, 0.01, 0.6, 0.8);
  placeBeast(w.beasts[0], f, on(3.4, -6.4), -2.2, 1, { graze: grazeAt(f, 2) }); placeBeast(w.beasts[1], f, on(4.5, -7.6), -1.8, 1, { graze: grazeAt(f, 3) });
  const up = tween(k, 2, 12, E.outBack);
  poseMike(w, f, { at: M, yaw: 0.3, joy: k > 6, look: v3(0.6, M[1] + 3, -1), lift: 0.03 * Math.max(0, Math.sin(k / 3)) * seg(k, 6, 10),
    arms: { left: { offset: [-0.22, 0.2, 0.2], weight: up }, right: { offset: [0.22, 0.2, 0.2], weight: up } } });
  lightAt(w, v3(M[0], M[1] + 0.6, M[2]), { key: 0.55, fill: 1.15, dir: v3(0.3, 0.8, 0.4) });
  void lake;
  const t = tween(k, 0, len - (FLASH6 - 595), E.inOutSine);
  return { cam: look([1.6 - 0.8 * t, M[1] + 1.25, M[2] + 3.6], [0.2, M[1] + 0.85, M[2] - 1.2], 54), era: { ...GREEN_ERA, sky: RAINY, fog: [18, 70] }, exposure: 1.02, wash: ["#ffffff", 0.8 * (1 - sstep(0, 8, k))], labels: [
    { at: v3(-1.6, M[1] + 2.4, M[2] - 2.5), text: "MONSOON RAIN", color: "#62e8ff", k: seg(k, 0, 4), dx: 0, dy: -260 },
  ] };
};

// 7 · MEGA LAKE CHAD. Mike's pod skims out over a vast lake: islands, reeds, wetlands, egrets and a dugout canoe,
// the far shore lost in haze. Aerial sweep.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "capsule", "land", "sky", "clouds", "birds", "canoe", "people"]);
  const t = tween(l, 0, len, E.inOutSine);
  const pod: V3 = [-6.5 + 10 * t, 3.4 - 0.6 * t, -15.5 - 9 * t];
  podMike(w, f, pod, 1.0, { yaw: Math.PI - 0.75 + 0.3 * t, joy: l > 36, look: v3(pod[0] + 4, FULL, pod[2] - 8) });
  const cz = -27, cx = 1.5 + 0.8 * t; w.canoe.position.set(cx, FULL - 0.06, cz); w.canoe.rotation.set(0, 0.8, 0.03 * Math.sin(f / 11));
  placePerson(w.people[4], f, [cx, FULL + 0.02, cz], 0.8, 0.8, { seed: 4 }); w.people[4].legL.rotation.x = -1.4; w.people[4].legR.rotation.x = -1.4; w.people[4].armR.rotation.x = -0.6 + 0.5 * Math.sin(f / 8);
  birdsAt(w, f, 9, v3(-6, 2.6, -21), v3(1, 0, -0.45), 0.06, 1.2);
  cloudsAt(w, [[-26, 13, -60, 3.4], [18, 15, -70, 3.8], [40, 14, -45, 3], [-5, 16, -85, 3.6]], 1);
  lightAt(w, v3(pod[0], 0, pod[2] - 6));
  const cp = v3(-8.5 + 9 * t, 4.8 + 1.4 * t, -10.5 - 6.5 * t), lk = v3(cp.x + 3 + 2 * t, 0.6, cp.z - 12);
  return { cam: look([cp.x, cp.y, cp.z], [lk.x, lk.y, lk.z], 56), era: { ...GREEN_ERA, fog: [24, 110] }, labels: [
    { at: v3(LAKE.x - 1, FULL, LAKE.z + 4), text: "LAKE MEGA-CHAD", color: "#4fc3ff", k: seg(l, 26, 34), dx: 20, dy: -200 },
  ], pills: [TOP("AFRICA'S LARGEST LAKE", "#4fc3ff", seg(l, 88, 96))] };
};

// 8 · RAIN BEGINS TO FADE. From a rocky outcrop above the shore, in time-lapse: the clouds thin, the grass thins and
// yellows, sand shows through in patches and the shoreline slides away across a pale dry bed. Locked camera, slow zoom.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "land", "sky", "clouds", "beasts"]);
  const dry = E.inOutSine(seg(l, 34, 128)), g = 1 - 0.58 * dry, level = FULL - 0.85 * E.inOutSine(seg(l, 50, 126));
  const top = gy(OUTCROP.x, OUTCROP.z) + 0.55, M: V3 = [OUTCROP.x + 0.15, top, OUTCROP.z - 0.2];
  const lake = v3(LAKE.x, FULL, LAKE.z), shore = v3(0, 0, 0);
  for (let k = 0; k <= 200; k++) { const u = k / 200, x = M[0] + (lake.x - M[0]) * u, z = M[2] + (lake.z - M[2]) * u; shore.set(x, level, z); if (gy(x, z) < level) break; }
  poseMike(w, f, { at: M, yaw: yawTo(M, lake) + 0.1, look: l > 100 ? shore : lake, surprise: 0.6 * seg(l, 108, 118), lean: -0.1 * seg(l, 108, 118),
    arms: { right: { target: local(M, yawTo(M, lake) + 0.1, [0.14, 0.86, 0.3]), weight: tween(l, 4, 14, E.outBack) * (1 - tween(l, 96, 104, E.inOutSine)) } } });
  placeBeast(w.beasts[0], f, on(-1.6, -16.2), 0.3, 1, { walk: dry > 0.5 ? f / 20 : undefined, graze: dry > 0.5 ? 0 : grazeAt(f, 2) });
  const ck = 1 - sstep(0.2, 0.85, dry);
  cloudsAt(w, [[-18, 13, -50, 3], [10, 14, -58, 3.6], [30, 13, -40, 3], [-4, 15, -72, 3.4]].map(([x, y, z, s], i) => [x + l * 0.25 * (i % 2 ? 1 : -1), y, z, s * (0.6 + 0.4 * ck)] as [number, number, number, number]), ck);
  const era: Era = { g, level, wet: 1 - dry, sky: mixSky(GREEN, DESERT, dry), fog: [30, 100] };
  lightAt(w, v3(M[0] + 2, 0, M[2] - 4));
  const z = tween(l, 0, len, E.inOutSine), d = v3(lake.x - M[0], 0, lake.z - M[2]).normalize(), pp = v3(-d.z, 0, d.x);
  const cp = v3(M[0], top, M[2]).addScaledVector(d, -3.4 + 0.7 * z).addScaledVector(pp, -1.3).add(v3(0, 2.9 - 0.2 * z, 0)), tg = v3(M[0], top - 2.3, M[2]).addScaledVector(d, 7).addScaledVector(pp, 1.2);
  return { cam: look([cp.x, cp.y, cp.z], [tg.x, tg.y, tg.z], 56), era, labels: [
    { at: shore, text: "LAKE SHRINKS", color: "#ffb35a", k: seg(l, 112, 120), dx: 80, dy: -200 },
  ], pills: [TOP("THOUSANDS OF YEARS PASS", "#ffb35a", seg(l, 24, 32))] };
};

// 9 · A DESERT RETURNS. The last green fades: dunes and rocky plains spread, the lake is a pale dry bed, and only the
// oases keep their palms and ponds. Mike stands by an oasis as the camera pulls back and up.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "land", "sky", "clouds", "birds"]);
  const k = E.inOutSine(seg(l, 0, 78)), g = 0.42 * (1 - k), level = (FULL - 0.85) + (DRY_LEVEL - (FULL - 0.85)) * E.inOutSine(seg(l, 0, 50));
  const [ox, oz] = OASES[0], M: V3 = on(ox + 2.9, oz + 1.6), pond = v3(ox, -0.3, oz);
  poseMike(w, f, { at: M, yaw: yawTo(M, pond) - 0.4, look: l < 60 ? v3(M[0] + 4, M[1] + 0.6, M[2] - 8) : pond, joy: l > 76, surprise: 0.4 * seg(l, 40, 50) * (1 - seg(l, 70, 76)) });
  cloudsAt(w, [[-30, 16, -60, 2.6], [26, 18, -70, 3]], 0.5 * (1 - k));
  birdsAt(w, f, 3, v3(-12, 3.5, -10), v3(1, 0, -0.2), 0.05, 1.0);
  lightAt(w, v3(M[0], M[1] + 0.5, M[2]), { dir: v3(0.6, 0.5, 0.45) });
  const t = tween(l, 0, len, E.inOutSine);
  const cp = v3(M[0] + 1.2 + 2.2 * t, M[1] + 2.1 + 6.9 * t, M[2] + 3.4 + 7.5 * t), tg = v3(M[0] - 0.6 - 2.2 * t, M[1] - 0.5 - 0.3 * t, M[2] - 1.5 - 6.5 * t);
  return { cam: look([cp.x, cp.y, cp.z], [tg.x, tg.y, tg.z], 52), era: { g, level, wet: 0, sky: mixSky(GREEN, DESERT, 0.6 + 0.4 * k), fog: [32, 110] }, labels: [
    { at: pond.clone().add(v3(0, 0.6, 0)), text: "OASIS", color: "#5fd0ff", k: seg(l, 74, 82), dx: -60, dy: -150 },
  ], pills: [TOP("≈ 5,000 YEARS AGO", "#ffbf5a", seg(l, 16, 24))] };
};

// 10 · EARTH NEVER STANDS STILL. Among the stars Mike stands beside a floating split globe: green North Africa of
// the past on one side, the golden Sahara of today on the other. He waves, and the camera pulls back into the stars.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "platform", "split", "stars", "sparkles"]);
  const g = w.split; g.root.position.set(0.35, 1.55, -0.6); g.root.scale.setScalar(1.15); faceLL(g.root, 15, 18, 0.12 * Math.sin(f / 50));
  g.root.updateMatrixWorld(true);
  const pulse = 0.5 + 0.5 * Math.sin(f / 6); (g.halo.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.2 * pulse;
  w.platform.position.set(-0.55, 0.33, 0.75); w.platform.scale.setScalar(0.75);
  const M: V3 = [-0.55, 0.48, 0.75], wave = seg(l, 80, 88) * (1 - seg(l, 150, 160));
  poseMike(w, f, { at: M, yaw: 0.35, joy: l > 60, look: l < 76 ? g.root.position : v3(0.4, 1.4, 6),
    arms: { right: { offset: [0.16 + 0.07 * Math.sin(l / 3), 0.42, 0.08], weight: wave }, left: { target: reach(ballAt(f, M), g.root.position, 0.5), weight: tween(l, 10, 22, E.outBack) * (1 - seg(l, 60, 70)) } } });
  sparkle(w, f, g.root.position, 1.5, 16, 21, 0.55);
  lightAt(w, g.root.position, { dir: v3(0.3, 0.5, 0.9), rimA: 1.2, fill: 0.85 });
  const t = tween(l, 96, len, E.inOutSine);
  const then = g.root.localToWorld(fromLL(-2, 22, 1)), now = g.root.localToWorld(fromLL(30, 22, 1));
  return { cam: look([-0.2, 1.6 + 1.6 * t, 5.0 + 8.5 * t], [-0.1, 0.95 + 0.7 * t, -0.3], 50), space: SPACE, labels: [
    { at: then, text: "THEN", color: "#8dff7a", k: seg(l, 18, 26) * (1 - seg(l, 100, 106)), dx: -110, dy: -190 },
    { at: now, text: "NOW", color: "#ffbf5a", k: seg(l, 26, 34) * (1 - seg(l, 100, 106)), dx: 110, dy: -190 },
  ] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = saharaScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: PORTAL_OPEN1 + 2, kind: "chime", variant: "sparkle", label: "portal opens" },
  { frame: THROUGH2, kind: "whoosh", variant: "soft", label: "through the portal" },
  { frame: FLASH6, kind: "whoosh", variant: "soft", label: "down to the rain" },
  { frame: 1105 + 82, kind: "chime", variant: "bell", label: "wave" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const sahara: Film = {
  meta: { title: "The Sahara Desert Was Once Green!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 400,
    score: { tempo: BPM, form: "mystery portal lakes life orbit monsoon megachad fading desert finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
