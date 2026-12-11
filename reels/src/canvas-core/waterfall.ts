// THE WORLD'S LARGEST WATERFALL IS UNDERWATER! A ~41 s vertical (9:16) 3D cartoon explainer about the Denmark Strait
// cataract, narrated.
//
// Story in three sentences:
//   Setup:          Mike admires a little roaring waterfall on a cliff, and a magical portal dives him into the ocean:
//                   the biggest waterfall on Earth is down there, between Greenland and Iceland.
//   Transformation: in his yellow submarine he finds it looks nothing like a waterfall on land: cold, dense water
//                   slides under the warmer water and gravity carries it down the sloping floor, about 3,500 m, over
//                   three times Angel Falls, about 3.5 million cubic metres every second.
//   Payoff:         it helps drive the whole ocean's circulation; Mike surfaces into a golden sunset and waves.
// The token: the glowing cyan tracer dots of the cold water (tank, seabed, comparison column, globe ribbon).
//
// Clock: the narration (Kokoro, voice af_heart; films/waterfall/narration.json, baked in waterfallVoice.ts) is
// measured first; every cut sits on the 100 bpm grid (a beat = 18 frames) just before its line.
// EVERYTHING IS STYLISED AND NOT TO SCALE: the tracer colours, the cross-section, the seabed and the globe's ribbons
// are illustrations (the comparison bars are to one scale with each other). Every value is set from the frame;
// nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./waterfallVoice";
import { waterfallScore } from "./waterfallScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, fromLL, seabedH, currentHalf, secY, secCold, bracketAt, waveSea, DOTS, Z0, ZL, SEC, CMP, type World } from "./waterfallWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100;
const T = VOICE.timing;
const N = 1224;                                                              // 17 bars: the voice (1183) up to the bar
const CUTS = [0, 108, 234, 342, 450, 558, 666, 774, 918, 1008, N];           // each just before its line, on the grid
const TITLES = ["BIGGEST WATERFALL?", "GREENLAND + ICELAND", "HIDDEN IN THE DEEP", "COLD WATER SINKS", "OCEAN FLOOR CASCADE", "3,500 METRES", "OVER 3× ANGEL FALLS", "3.5 MILLION m³/s", "OCEAN CIRCULATION", "FOLLOW FACT TOONZ"];
const TITLE_ACCENT = ["#ffd34a", "#9fe8ff", "#62e8ff", "#5ff4ff", "#62e8ff", "#ffd34a", "#7fe36a", "#ffd34a", "#9fe8ff", "#ffb35a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Bg = { top: string; mid: string; low: string; glow?: string };
const SKY: Bg = { top: "#2f7fe0", mid: "#7cc4ff", low: "#d2f0ff", glow: "rgba(255,240,190,0.35)" };
const ABYSS: Bg = { top: "#0a2f6e", mid: "#071d4e", low: "#041236", glow: "rgba(90,200,255,0.18)" };
const SHALLOW: Bg = { top: "#2a9ae0", mid: "#1366b8", low: "#0a3a84", glow: "rgba(150,240,255,0.25)" };
const DEEP: Bg = { top: "#0b3a7e", mid: "#082a62", low: "#051a44", glow: "rgba(80,190,255,0.16)" };
const MIDWATER: Bg = { top: "#1d78c8", mid: "#0f4c98", low: "#0a2f6e", glow: "rgba(120,230,255,0.22)" };
const backdrop = (ctx: Ctx, env: Env, o: Bg, alpha = 1) => {
  if (alpha <= 0) return;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top); g.addColorStop(0.55, o.mid); g.addColorStop(1, o.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  if (o.glow) { const rg = ctx.createRadialGradient(env.W * 0.5, env.H * 0.3, 0, env.W * 0.5, env.H * 0.3, env.H * 0.6); rg.addColorStop(0, o.glow); rg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H); }
  ctx.restore();
};
/** the sunset sky, laid out round the horizon's height on screen */
const sunset = (ctx: Ctx, env: Env, hy: number, f: number) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, hy - env.H * 0.75, 0, hy); g.addColorStop(0, "#2b2a78"); g.addColorStop(0.45, "#a04a9a"); g.addColorStop(0.78, "#ff8a5a"); g.addColorStop(1, "#ffd27a");
  ctx.fillStyle = "#2b2a78"; ctx.fillRect(0, 0, env.W, env.H); ctx.fillStyle = g; ctx.fillRect(0, hy - env.H * 0.75, env.W, env.H * 0.75); ctx.fillStyle = "#ffc27a"; ctx.fillRect(0, hy, env.W, env.H);
  const sx = env.W * 0.5, sy = hy - env.H * 0.065, rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, env.W * 0.7); rg.addColorStop(0, "rgba(255,240,180,0.9)"); rg.addColorStop(0.2, "rgba(255,190,110,0.45)"); rg.addColorStop(1, "rgba(255,120,80,0)");
  ctx.fillStyle = rg; ctx.fillRect(0, 0, env.W, env.H);
  ctx.fillStyle = "#fff3c4"; ctx.beginPath(); ctx.arc(sx, sy, env.W * 0.095 * (1 + 0.01 * Math.sin(f / 9)), 0, TAU); ctx.fill();
  const r = rand(8); ctx.globalAlpha = 0.5;
  for (let i = 0; i < 6; i++) { const cx = env.W * r() + Math.sin(f / 200 + i) * 12, cy = hy - env.H * (0.18 + 0.4 * r()), w = env.W * (0.25 + 0.3 * r()); ctx.fillStyle = i % 2 ? "rgba(255,170,150,0.55)" : "rgba(255,210,170,0.45)"; ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, w * 0.07, 0, 0, TAU); ctx.fill(); }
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
    ctx.fillStyle = "rgba(5,6,30,0.45)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#0e2a5e"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd34a", color: "#ffffff", plate: "rgba(6,22,60,0.8)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const labels = (ctx: Ctx, env: Env, cam: THREE.PerspectiveCamera, ls: Label[]) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  for (const l of ls) {
    if (l.k <= 0.01) continue;
    const p = l.at.clone().project(cam), x = (p.x + 1) / 2 * env.W, y = (1 - p.y) / 2 * env.H, lx = x + (l.dx ?? 0), ly = y + (l.dy ?? -90), k = E.outBack(Math.min(1, l.k));
    ctx.globalAlpha = Math.min(1, l.k * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); ctx.fillStyle = l.color; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(lx, ly); ctx.scale(k, k);
    const px = 40; ctx.font = FONT(px, 800); const tw = ctx.measureText(l.text).width, pw = tw + 44, ph = px * 1.5;
    ctx.fillStyle = "rgba(6,20,58,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = l.color; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(l.text, 0, 2);
    probeRect(ctx, env, -pw / 2, -ph / 2, pw, ph, l.text, "text");
    ctx.restore();
  }
  ctx.restore();
};

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const frac = (x: number) => x - Math.floor(x);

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
/** the submarine at a place, facing yaw (its nose is +z), gently bobbing; Mike in his seat behind the dome */
const subMike = (w: World, f: number, at: V3, yaw: number, scale: number, o: Omit<MikeOpts, "at" | "scale" | "float" | "yaw"> & { pitch?: number; beams?: number; bob?: number } = {}) => {
  const S = w.sub; S.root.visible = true; S.root.position.set(at[0], at[1] + (o.bob ?? 0.05) * scale * Math.sin(f / 18), at[2]); S.root.rotation.set(o.pitch ?? 0, yaw, 0.04 * Math.sin(f / 23), "YXZ"); S.root.scale.setScalar(scale); S.root.updateMatrixWorld(true);
  S.prop.rotation.z = f * 0.45; S.beamMat.opacity = 0.22 * (o.beams ?? 0); S.beams.forEach((b) => (b.visible = (o.beams ?? 0) > 0.01));
  const seat = wp(S.seat);
  poseMike(w, f, { ...o, scale: 0.8 * scale, at: [seat.x, seat.y, seat.z], yaw, lean: (o.lean ?? 0) + (o.pitch ?? 0) * 0.6 });
};
/** bubbles from the propeller, rising behind the sub */
const bubbleTrail = (w: World, f: number, n = 26) => {
  const B = w.bubbles, S = w.sub.root, r = rand(23), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = S.scale.x; B.visible = true;
  for (let i = 0; i < 40; i++) { if (i >= n) { mx.makeScale(0, 0, 0); B.setMatrixAt(i, mx); continue; }
    const ph = r() * 50, t = frac((f + ph) / 50), jx = (r() - 0.5) * 0.4, jz = (r() - 0.5) * 0.4, base = S.localToWorld(v3(jx, jz, -1.45 - 1.6 * t)), sz = (0.03 + 0.05 * r()) * s * (0.6 + t);
    mx.compose(base.add(v3(0, 1.6 * t * t * s, 0)), q, v3(sz, sz, sz)); B.setMatrixAt(i, mx); }
  B.instanceMatrix.needsUpdate = true;
};
const handOf = (w: World, side: "left" | "right") => wp(w.mike.rig.limbs[`arms.${side}`].end);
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
/** the current's tracer dots on the seabed */
const flowDots = (w: World, f: number, k = 1) => {
  const D = w.bed.dots, sd = w.bed.seeds, mx = new THREE.Matrix4(), q = new THREE.Quaternion(), p = v3(0, 0, 0), sc = v3(1, 1, 1);
  for (let i = 0; i < DOTS; i++) { const lane = sd[i * 4], h = sd[i * 4 + 1], ph = sd[i * 4 + 2], sp = sd[i * 4 + 3], s = frac(ph + f * 0.0032 * sp), z = Z0 + ZL * Math.pow(s, 1.25), x = lane * currentHalf(z);
    p.set(x, seabedH(x, z) + 0.12 + h * (0.5 + 0.02 * Math.max(0, z)), z); const fade = Math.min(1, s * 12, (1 - s) * 12) * k, r = (0.045 + 0.03 * (1 - h)) * fade; sc.set(r, r, r); mx.compose(p, q, sc); D.setMatrixAt(i, mx); }
  D.instanceMatrix.needsUpdate = true; w.bed.sheetTex.offset.y = -f * 0.03;
};
/** the cross-section's tracers: warm water drifting one way above, the cold layer sliding the other way beneath it */
const sectionTracers = (w: World, f: number) => {
  const S = w.section, mx = new THREE.Matrix4(), q = new THREE.Quaternion(), p = v3(0, 0, 0), one = v3(1, 1, 1), W8 = SEC.x1 - SEC.x0;
  for (let i = 0; i < SEC.NA; i++) { const a = S.aSeeds[i * 3], b = S.aSeeds[i * 3 + 1], c = S.aSeeds[i * 3 + 2], x = SEC.x1 - ((a * W8 + f * 0.006 * (0.7 + 0.6 * c)) % W8);
    p.set(x, secCold(x) + 0.14 + b * (-0.14 - secCold(x) - 0.14), (c - 0.5) * 0.8); mx.compose(p, q, one); S.amber.setMatrixAt(i, mx); }
  for (let i = 0; i < SEC.NC; i++) { const a = S.cSeeds[i * 3], b = S.cSeeds[i * 3 + 1], c = S.cSeeds[i * 3 + 2], x = SEC.x0 + ((a * W8 + f * 0.013 * (0.7 + 0.6 * c)) % W8);
    p.set(x, secY(x) + 0.07 + b * (secCold(x) - secY(x) - 0.14), (c - 0.5) * 0.8); mx.compose(p, q, one); S.cyan.setMatrixAt(i, mx); }
  S.amber.instanceMatrix.needsUpdate = true; S.cyan.instanceMatrix.needsUpdate = true;
};
const globeFace = (w: World, lon: number, lat: number, tilt = 1) => { const G = w.globe.root; G.rotation.set(lat * tilt * Math.PI / 180, -(lon + 90) * Math.PI / 180, 0, "XYZ"); G.updateMatrixWorld(true); };
const onGlobe = (w: World, lon: number, lat: number, r = 1.03) => w.globe.root.localToWorld(fromLL(lon, lat, r));
const ribbonDraw = (m: THREE.Mesh, k: number) => { const n = m.geometry.index!.count; m.geometry.setDrawRange(0, Math.floor((n * Math.min(1, Math.max(0, k))) / 6) * 6); };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Bg; bg2?: [Bg, number]; sky?: boolean; vig?: number; labels?: Label[]; wash?: [string, number]; fog?: [string, number, number] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "waterfallWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "waterfallCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.1, 2000));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  // reset everything shared between shots (the world is memoised)
  for (const s of w.sparkles.children) s.visible = false;
  for (const o of [w.sub.root, w.cliff.root, w.portal.root, w.globe.root, w.bed.root, w.section.root, w.compare.root, w.gate.root, w.sea.root, w.rays, w.snow, w.floor, ...w.platforms]) {
    o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.floor.rotation.x = -Math.PI / 2; (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#1d3a7a");
  w.portal.set(0, 0); w.sub.beams.forEach((b) => (b.visible = false));
  w.globe.overflow.visible = w.globe.deep.visible = w.globe.surface.visible = false; w.globe.strait.visible = true; w.globe.strait.scale.setScalar(1);
  [w.globe.overflow, w.globe.deep, w.globe.surface].forEach((m) => ribbonDraw(m, 1));
  w.section.bracket.visible = false; w.section.dash.visible = false; w.section.coldMat.opacity = 0.24; w.section.warmMat.opacity = 0.1;
  w.compare.gold.scale.set(1, 1, 1); w.compare.column.scale.set(1, 1, 1); w.compare.ghosts.forEach((g) => { g.visible = true; g.scale.setScalar(1); });
  w.bed.dots.visible = true; w.bed.sheet.visible = true;
  w.gate.paneMat.opacity = 0.12;
  w.warm.intensity = 0; w.cool.intensity = 0; w.key.color.set("#fff0d6"); w.fill.color.set("#cfe8ff"); w.fill.groundColor.set("#3a3a7a"); w.rimA.color.set("#c79bff"); w.rimB.color.set("#7fe7ff");
  const out = fn(w, f, local, cam, len);
  const fog = w.scene.fog as THREE.Fog;
  if (out.fog) { fog.color.set(out.fog[0]); fog.near = out.fog[1]; fog.far = out.fog[2]; } else { fog.near = 1000; fog.far = 3000; }
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent && o.visible) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  if (out.sky) { const far = cam.position.clone().add(cam.getWorldDirection(v3(0, 0, 0)).setY(0).normalize().multiplyScalar(1500)); far.y = 0; const p = far.project(cam); sunset(ctx, env, (1 - p.y) / 2 * env.H, f); }
  else { backdrop(ctx, env, out.bg ?? DEEP); if (out.bg2) backdrop(ctx, env, out.bg2[0], out.bg2[1]); }
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.24, "#04143a");
  if (out.labels) labels(ctx, env, cam, out.labels);
  if (out.wash) wash(ctx, env, out.wash[0], out.wash[1]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · BIGGEST WATERFALL? On a grassy island Mike admires a little roaring waterfall pouring off a cliff. A magical
// ocean portal swirls open beside him; his eyes widen and the camera dives through it. Fast push in.
const PORTAL1 = v3(1.95, 1.5, -0.1);
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "cliff", "portal", "sparkles"]);
  const C = w.cliff; C.root.position.set(0, 0, 0);
  C.streak[0].offset.y = -f * 0.05; C.streak[1].offset.y = f * 0.07;
  C.foam.forEach((m, k) => m.scale.setScalar(1 + 0.25 * Math.sin(f / 4 + m.userData.ph) + 0.1 * Math.sin(f / 2.3 + k)));
  C.spray.scale.setScalar(1 + 0.15 * Math.sin(f / 3));
  const open = E.outBack(seg(l, 36, 58)); w.portal.root.position.copy(PORTAL1); w.portal.root.rotation.set(0, -0.35, 0); w.portal.set(0.95 * open, f / 9);
  const fallAt = v3(-0.85, 1.0, 0.35);
  poseMike(w, f, { at: [0.25, 0, 1.15], yaw: l < 44 ? -0.75 : 0.75, surprise: 0.2 + 0.8 * seg(l, 44, 60), look: l < 44 ? fallAt : PORTAL1, lean: l > 60 ? -0.12 : 0,
    arms: { left: { target: v3(-0.2, 1.05, 0.95), weight: tween(l, 6, 16, E.outBack) * (1 - tween(l, 38, 46)) }, right: { offset: [0.12, 0.42, 0.06], weight: tween(l, 58, 68, E.outBack) * 0.8 } } });
  if (l > 40) sparkle(w, f, PORTAL1, 1.0, 12, 4, 0.35);
  lightAt(w, v3(0, 0.8, 0.3), { dir: v3(0.5, 0.8, 0.6), key: 1.05, fill: 0.9, env: 1.1 });
  w.fill.color.set("#dff2ff"); w.fill.groundColor.set("#5a8a5a"); w.cool.position.copy(PORTAL1).add(v3(0, 0, 0.6)); w.cool.intensity = 4 * open;
  const push = tween(l, 66, len, E.inCubic), k = tween(l, 0, 66, E.inOutSine);
  const a: V3 = [0.1 + 0.4 * k, 1.75, 7.6 - 0.7 * k], b: V3 = [PORTAL1.x + 0.1, PORTAL1.y, PORTAL1.z + 0.3];
  const pos: V3 = [a[0] + (b[0] - a[0]) * push, a[1] + (b[1] - a[1]) * push, a[2] + (b[2] - a[2]) * push];
  const tgt: V3 = [0.25 + (PORTAL1.x - 0.25) * push, 0.75 + (PORTAL1.y - 0.75) * push, 0 + (PORTAL1.z - 2) * push];
  return { cam: look(pos, tgt, 46), bg: SKY, vig: 0.18, wash: ["#0a3a7e", seg(l, len - 8, len)] };
};

// 2 · GREENLAND + ICELAND. Mike's yellow submarine hovers by a big glossy globe turned to the North Atlantic; a ring
// pulses on the strait between Greenland and Iceland and the overflow's path glows south. Smooth orbit.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "globe", "bubbles", "stars"]);
  const G = w.globe, k = tween(l, 0, len, E.inOutSine); G.root.scale.setScalar(2.2); G.root.position.set(0, 0.2, 0); globeFace(w, -30 + 8 * (1 - k), 58, 1);
  G.strait.scale.setScalar(1 + 0.35 * frac(f / 30)); G.overflow.visible = l > 60; ribbonDraw(G.overflow, tween(l, 60, 100, E.inOutSine)); G.tex[0].offset.x = -f * 0.02;
  const st = onGlobe(w, -27.5, 66.2), gl = onGlobe(w, -42, 72), ic = onGlobe(w, -18.5, 64.8);
  subMike(w, f, [1.05, -1.25, 2.6], -0.85, 0.36, { look: st, surprise: 0.3 + 0.3 * seg(l, 40, 60), arms: { right: { target: st.clone().lerp(v3(1.1, -1.2, 2.5), 0.85), weight: tween(l, 70, 82, E.outBack) * 0.7 } } });
  bubbleTrail(w, f, 14);
  lightAt(w, v3(0, 0.3, 0), { dir: v3(0.6, 0.6, 0.8), key: 1.0, fill: 0.55, env: 0.9, rimA: 1.4, rimB: 1.4 });
  const a = -0.18 + 0.32 * k;
  return { cam: look([Math.sin(a) * 7.4, 0.9, Math.cos(a) * 7.4], [0.1, 0.25, 0], 46), bg: ABYSS, vig: 0.3, labels: [
    { at: gl, text: "GREENLAND", color: "#f4f8ff", k: seg(l, 10, 20), dx: -60, dy: -160 },
    { at: ic, text: "ICELAND", color: "#7fe36a", k: seg(l, 22, 32), dx: 120, dy: -140 },
    { at: st, text: "DENMARK STRAIT", color: "#62f4ff", k: seg(l, 44, 54), dx: 60, dy: 190 },
  ] };
};

// 3 · HIDDEN IN THE DEEP. The submarine sinks through darkening blue water, headlamps on, marine snow drifting in the
// beams, towards a broad underwater ridge rising out of the gloom. No falling water anywhere. Slow tracking descent.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "bed", "snow", "rays", "bubbles"]);
  w.bed.root.position.set(0, 0, 0); w.bed.dots.visible = false; w.bed.sheet.visible = false;
  const k = tween(l, 0, len, E.inOutSine), y = 5.2 - 3.6 * k, sp: V3 = [-0.6, y, 2.4];
  w.snow.position.set(0, 2 - f * 0.004, 3); w.rays.position.set(0, 9, -6); w.rays.visible = k < 0.7;
  w.rays.children.forEach((r) => (((r as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.1 * (1 - k)));
  subMike(w, f, sp, 0.35, 0.65, { pitch: 0.16, beams: tween(l, 10, 30), look: v3(0, seabedH(0, 5), 6), surprise: 0.2 + 0.3 * k });
  bubbleTrail(w, f, 18);
  const ridge = v3(0.5, seabedH(0.5, 4.5), 4.5);
  lightAt(w, v3(0, y - 1, 3), { dir: v3(0.1, 1, 0.3), key: 0.9 - 0.4 * k, fill: 0.55, env: 0.7, rimA: 1, rimB: 1.2 });
  w.key.color.set("#bfe8ff"); w.fill.color.set("#7fc4ff"); w.fill.groundColor.set("#0a2a5a");
  w.warm.position.copy(w.sub.root.localToWorld(v3(0, -0.4, 3.2))); w.warm.intensity = 7 * tween(l, 10, 30); w.warm.distance = 9; w.warm.color.set("#fff0c8");
  const fogC = new THREE.Color("#1a6ab8").lerp(new THREE.Color("#082a5e"), k);
  return { cam: look([3.8, y + 0.4, 9.6], [-0.2, y - 2.4, 1.6], 50), bg: SHALLOW, bg2: [DEEP, k], fog: ["#" + fogC.getHexString(), 9, 36], vig: 0.3, labels: [
    { at: ridge, text: "UNDERWATER RIDGE", color: "#62e8ff", k: seg(l, 72, 82), dx: 60, dy: -120 },
  ] };
};

// 4 · COLD WATER SINKS. A transparent ocean cross-section: amber tracers drift in the warmer upper water while cyan
// tracers of the cold, dense layer slide beneath it and over the sill. Mike watches from his sub. Side tracking.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "section", "snow", "bubbles"]);
  w.section.root.position.set(0, 0, 0); sectionTracers(w, f); w.snow.position.set(0, -1 - f * 0.003, 0);
  subMike(w, f, [-0.2 + 0.5 * tween(l, 0, len, E.inOutSine), 0.75, 1.3], 0.35, 0.5, { pitch: 0.18, look: v3(-1.4, -1.0, 0.3), surprise: 0.3 });
  bubbleTrail(w, f, 10);
  lightAt(w, v3(0, -1.2, 0.5), { dir: v3(0.3, 0.8, 0.8), key: 0.85, fill: 0.8, env: 1.0 });
  w.fill.color.set("#9fdcff"); w.fill.groundColor.set("#0a2a5a");
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([-1.2 + 1.4 * k, -0.4, 8.6], [-0.6 + 1.2 * k, -1.2, 0], 48), bg: MIDWATER, vig: 0.26, labels: [
    { at: v3(-2.7, -0.35, 0.45), text: "WARMER WATER", color: "#ffb347", k: seg(l, 8, 18), dx: 230, dy: -150 },
    { at: v3(-2.4, -1.15, 0.45), text: "COLD, DENSE WATER", color: "#5ff4ff", k: seg(l, 30, 40), dx: 260, dy: 200 },
  ] };
};

// 5 · OCEAN FLOOR CASCADE. Wide over the real-looking seabed: the cold current, a broad river of glowing cyan dots,
// spills over the sill and slides down the long slope; Mike's sub follows at a distance. Gentle crane down.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "bed", "snow", "bubbles"]);
  w.bed.root.position.set(0, 0, 0); flowDots(w, f); w.snow.position.set(2, -2 - f * 0.003, 6);
  const k = tween(l, 0, len, E.inOutSine), sz = 3 + 6 * k, sx = 2.2, sp: V3 = [sx, seabedH(sx, sz) + 2.2, sz];
  subMike(w, f, sp, 0.25, 0.5, { pitch: 0.12, beams: 0.6, look: v3(0, seabedH(0, sz + 4), sz + 4), surprise: 0.3 });
  bubbleTrail(w, f, 14);
  lightAt(w, v3(0, -3, 8), { dir: v3(0.4, 1, 0.2), key: 0.8, fill: 0.6, env: 0.8, rimA: 1.2, rimB: 1.2 });
  w.key.color.set("#bfe8ff"); w.fill.color.set("#7fc4ff"); w.fill.groundColor.set("#0a2a5a");
  w.cool.position.set(0, seabedH(0, 8) + 2, 8); w.cool.intensity = 6; w.cool.distance = 14;
  return { cam: look([13 - 1.5 * k, 7.5 - 3.5 * k, 2 + 3 * k], [0.5, -3.2 - 1.0 * k, 9.5 + 1.5 * k], 50), bg: DEEP, fog: ["#0a3a78", 12, 44], vig: 0.3, labels: [
    { at: v3(-0.6, seabedH(-0.6, 9) + 0.4, 9), text: "DENSE CURRENT", color: "#5ff4ff", k: seg(l, 20, 30), dx: -40, dy: -210 },
    { at: v3(1.5, seabedH(1.5, 15) + 0.3, 15), text: "GRAVITY PULLS IT DOWN", color: "#ffd34a", k: seg(l, 52, 62), dx: 60, dy: -160 },
  ] };
};

// 6 · 3,500 METRES. The cross-section again, now huge: a golden bracket measures the drop from the sill down to the
// deep basin, and Mike's sub is a tiny dot at the top. Wide pull back.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "section", "snow"]);
  const S = w.section, sc = 1.7; S.root.position.set(0, 0, 0); S.root.scale.setScalar(sc); S.root.updateMatrixWorld(true); sectionTracers(w, f);
  const g = tween(l, 18, 50, E.outCubic), top = -1.2, bot = top + (-4.0 - top) * g; S.bracket.visible = true; bracketAt(S, 3.4, top, bot, 0.55);
  S.dash.visible = true; S.dash.position.set(0.9, top, 0.5); S.dash.scale.set(5.0, 1, 1);
  const subAt = S.root.localToWorld(v3(-1.9, -0.75, 0.9));
  subMike(w, f, [subAt.x, subAt.y, subAt.z], 0.9, 0.16, { look: S.root.localToWorld(v3(2, -3.5, 0)), surprise: 0.6 });
  w.snow.position.set(0, -3 - f * 0.003, 0); w.snow.scale.setScalar(1.6);
  lightAt(w, v3(0, -3.5, 1), { dir: v3(0.3, 0.8, 0.8), key: 0.85, fill: 0.8, env: 1.0 });
  w.fill.color.set("#9fdcff"); w.fill.groundColor.set("#0a2a5a");
  const k = tween(l, 0, len, E.inOutCubic), c0 = subAt.clone(), c1 = v3(0.4, -3.6, 0);
  const tgt = c0.clone().lerp(c1, k), dist = 3.2 + 17 * k;
  return { cam: look([tgt.x + 0.15 * dist, tgt.y + 0.06 * dist, tgt.z + dist], [tgt.x, tgt.y, tgt.z], 48), bg: MIDWATER, vig: 0.26, labels: [
    { at: S.root.localToWorld(v3(3.4, (top + bot) / 2, 0.55)), text: "≈ 3,500 m", color: "#ffd34a", k: seg(l, 50, 60), dx: -40, dy: -120 },
    { at: subAt.clone().add(v3(0, 0.15, 0)), text: "MIKE", color: "#ffc81e", k: seg(l, 4, 12) * (1 - seg(l, 36, 44)), dx: 90, dy: -130 },
  ] };
};

// 7 · OVER 3× ANGEL FALLS. On the seabed floor: a green tepui with its thin waterfall and a gold bar for Angel Falls
// (979 m); beside them a tall glass column of the underwater descent (about 3,500 m), to the same scale, and three
// gold copies stack up next to it. Slow pull back.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "compare", "floor", "snow", "sparkles"]);
  w.floor.position.set(0, 0, 0); (w.floor.material as THREE.MeshPhysicalMaterial).color.set("#2a5aa0");
  const C = w.compare, H1 = CMP.H1, H2 = CMP.H2; C.root.position.set(0, 0, 0);
  C.fallTex.offset.y = f * 0.06;
  C.gold.scale.y = Math.max(0.001, E.outCubic(seg(l, 2, 18)));
  C.column.scale.y = Math.max(0.001, E.outCubic(seg(l, 16, 44)));
  C.ghosts.forEach((g, k) => { const s = E.outBack(seg(l, 46 + k * 12, 56 + k * 12)); g.visible = s > 0.01; g.scale.setScalar(Math.max(0.001, s)); });
  { const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), r = rand(5), n = C.drops.count; for (let i = 0; i < n; i++) { const a = r(), b = r(), c = r(), y = H2 * (1 - frac(a + f * 0.006)) * C.column.scale.y;
    mx.compose(v3(0.18 * Math.sin(y * 3 + b * 6), y, (c - 0.5) * 0.36), q, v3(1, 1, 1)); C.drops.setMatrixAt(i, mx); } C.drops.instanceMatrix.needsUpdate = true; }
  if (l > 80) sparkle(w, f, v3(CMP.colX, H2 + 0.1, 0), 0.35, 8, 7, 0.35);
  subMike(w, f, [2.05, 0.7, 1.2], -0.7, 0.36, { look: v3(CMP.colX, Math.min(H2, 0.8 + 3 * seg(l, 16, 50)), 0), surprise: 0.3 + 0.5 * seg(l, 40, 60), joy: l > 92 });
  w.snow.position.set(0, 3 - f * 0.003, 0);
  lightAt(w, v3(0, 1.4, 0), { dir: v3(0.3, 0.8, 0.8), key: 0.95, fill: 0.85, env: 1.0 });
  w.fill.color.set("#bfe8ff"); w.fill.groundColor.set("#1a3a6a"); w.cool.position.set(CMP.colX, H2 * 0.6, 0.8); w.cool.intensity = 3;
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.25, 0.9 + 1.0 * k, 4.6 + 3.4 * k], [0.15, 0.75 + 1.05 * k, 0], 50), bg: MIDWATER, fog: ["#0f4c98", 12, 40], vig: 0.24, labels: [
    { at: v3(CMP.goldX, H1 + 0.05, 0), text: "ANGEL FALLS 979 m", color: "#ffd34a", k: seg(l, 12, 22), dx: -20, dy: -150 },
    { at: v3(CMP.colX, H2, 0), text: "≈ 3,500 m", color: "#5ff4ff", k: seg(l, 40, 50), dx: -120, dy: -90 },
    { at: v3(CMP.ghostX, 3 * H1, 0), text: "3.6 ×", color: "#ffe27a", k: seg(l, 82, 92), dx: -170, dy: -40 },
  ] };
};

// 8 · 3.5 MILLION m³/s. Down on the slope Mike watches the vast river of glowing dots pass through an imaginary
// golden measuring frame; the frame pulses once every second. A broad current, not a falling curtain. Lateral track.
const GZ = 13;
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "bed", "gate", "snow", "bubbles"]);
  w.bed.root.position.set(0, 0, 0); flowDots(w, f);
  const hw = currentHalf(GZ) * 1.05, gy = seabedH(0, GZ) - 0.35; w.gate.root.position.set(0, gy, GZ); w.gate.root.scale.set(hw * 2, 2.6, 1);
  const pulse = Math.exp(-(((f - CUTS[7]) % 30) / 6)); w.gate.paneMat.opacity = 0.1 + 0.3 * pulse; w.gate.frameMat.color.set("#ffd34a").multiplyScalar(1.4 + 1.2 * pulse);
  const k = tween(l, 0, len, E.inOutSine), sp: V3 = [-3.4 + 1.4 * k, gy + 3.2, GZ + 6.5];
  subMike(w, f, sp, 2.6, 0.6, { look: v3(0, gy + 1, GZ), surprise: 0.4, beams: 0.5, joy: l > 110, arms: { right: { target: v3(sp[0] + 0.1, sp[1] + 0.1, sp[2] - 0.3), weight: tween(l, 60, 72, E.outBack) * 0.6 } } });
  bubbleTrail(w, f, 12); w.snow.position.set(0, -5 - f * 0.003, GZ);
  lightAt(w, v3(0, gy, GZ), { dir: v3(0.4, 1, 0.5), key: 0.8, fill: 0.6, env: 0.8, rimA: 1.2, rimB: 1.2 });
  w.key.color.set("#bfe8ff"); w.fill.color.set("#7fc4ff"); w.fill.groundColor.set("#0a2a5a"); w.warm.position.set(0, gy + 1.5, GZ + 0.5); w.warm.intensity = 4 + 5 * pulse; w.warm.distance = 10; w.warm.color.set("#ffd98a");
  return { cam: look([-5 + 5 * k, gy + 5.2, GZ + 17], [-0.8 + 1.8 * k, gy + 0.6, GZ], 50), bg: DEEP, fog: ["#0a3a78", 14, 46], vig: 0.3, labels: [
    { at: v3(hw * 0.55, gy + 2.6, GZ), text: "MEASURING FRAME", color: "#ffd34a", k: seg(l, 10, 20) * (1 - seg(l, 56, 64)), dx: -40, dy: -150 },
    { at: v3(hw * 0.35, gy + 2.6, GZ), text: "EVERY SECOND", color: "#5ff4ff", k: l > 64 ? 0.6 + 0.4 * pulse : 0, dx: -60, dy: -150 },
  ] };
};

// 9 · OCEAN CIRCULATION. The globe again, turned to the Atlantic: flowing ribbons trace the ocean's great loop, the
// cold deep leg (cyan) starting at the strait and the warm surface leg (amber) returning; Mike floats beside it. Orbit.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "globe", "bubbles", "stars"]);
  const G = w.globe, k = tween(l, 0, len, E.inOutSine); G.root.scale.setScalar(2.1); G.root.position.set(0, 0.35, 0); globeFace(w, -38 + 24 * k, 18, 1);
  G.deep.visible = G.surface.visible = true; ribbonDraw(G.deep, tween(l, 0, 50, E.inOutSine) + 0.001); ribbonDraw(G.surface, tween(l, 20, 70, E.inOutSine) + 0.001);
  G.tex[1].offset.x = -f * 0.02; G.tex[2].offset.x = -f * 0.02; G.strait.scale.setScalar(1 + 0.35 * frac(f / 30));
  subMike(w, f, [1.15, -1.35, 2.5], -0.8, 0.36, { look: onGlobe(w, -30, 20), surprise: 0.2, joy: l > 60 });
  bubbleTrail(w, f, 12);
  lightAt(w, v3(0, 0.3, 0), { dir: v3(0.6, 0.6, 0.8), key: 1.0, fill: 0.55, env: 0.9, rimA: 1.4, rimB: 1.4 });
  const a = 0.15 - 0.25 * k;
  return { cam: look([Math.sin(a) * 7.6, 0.6, Math.cos(a) * 7.6], [0.05, 0.25, 0], 46), bg: ABYSS, vig: 0.3, labels: [
    { at: onGlobe(w, -45, 30, 1.03), text: "COLD, DEEP", color: "#4fd0ff", k: seg(l, 12, 22), dx: -150, dy: -130 },
    { at: onGlobe(w, -15, -8, 1.03), text: "WARM, NEAR THE SURFACE", color: "#ffc46a", k: seg(l, 40, 50), dx: -40, dy: -260 },
  ] };
};

// 10 · FOLLOW FACT TOONZ. The submarine bobs up on a golden sunset sea; Mike waves from behind his dome, glowing
// sparkles trail round the sub, and the camera rises to the sun, leaving room for the words. Slow upward reveal.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "sub", "sea", "sparkles"]);
  w.sea.root.position.set(0, 0, 0); waveSea(w.sea, f);
  const k = tween(l, 0, len, E.inOutSine), wave = tween(l, 10, 22, E.outBack), rise = E.outCubic(seg(l, 0, 30));
  subMike(w, f, [0, -0.3 + 0.62 * rise, 0], 0.15, 0.8, { pitch: -0.05, bob: 0.08, joy: l > 20, look: v3(0.3, 1.2, 6),
    arms: { left: { offset: [-0.08 - 0.1 * Math.sin(l / 3), 0.42, 0.08], weight: wave } } });
  if (l > 20) sparkle(w, f, wp(w.sub.root).add(v3(0, 0.7, -0.4)), 1.0, 18, 17, 0.4);
  lightAt(w, v3(0, 0.4, 0), { dir: v3(0, 0.32, -1), key: 1.5, fill: 0.7, env: 0.8, rimA: 1.2, rimB: 1.6 });
  w.key.color.set("#ffb36a"); w.fill.color.set("#ffc89a"); w.fill.groundColor.set("#1f3f7a"); w.rimA.color.set("#ff9a6a"); w.rimB.color.set("#ffd27a");
  w.warm.position.set(0.6, 1.6, 3.2); w.warm.intensity = 5; w.warm.distance = 10; w.warm.color.set("#ffd9a8");
  return { cam: look([0.4, 0.75 + 2.4 * k, 4.6 + 2.2 * k], [0.05, 0.45 + 1.3 * k, -6 * k], 50), sky: true, fog: ["#ffb27a", 14, 75], vig: 0.2 };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(waterfallScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const waterfall: Film = {
  meta: { title: "The World's Largest Waterfall Is Underwater", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "curious discovery mystery descent reveal measure circulation finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
