// ANTARCTICA IS THE WORLD'S LARGEST DESERT! A ~54 s vertical (9:16) narrated explainer in LOW-POLY: every dune,
// ice sheet, globe and map is a triangle mesh flat-shaded facet by facet under one low sun (antarcticaWorld.ts),
// the sky behind it a field of flat jittered triangles, and Mike himself re-made in facets.
//
// Story in three sentences:
//   Setup:          Mike stands on a Sahara dune, sure it is the biggest desert on Earth; a spin of the globe
//                   drops him onto the Antarctic plateau instead.
//   Transformation: a desert is defined by how little precipitation falls, not by heat; Antarctica (about 14
//                   million km2) outsizes the Sahara (about 9 million km2) on an equal-area map, its interior
//                   gets about 50 mm of water a year because cold air holds little vapour, and that little snow
//                   has piled into ice over thousands of years, about 60 % of the world's fresh water.
//   Payoff:         Mike stands on the seam between a dune and the ice sheet, points at the ice and waves.
// The token: the dune and the ice side by side, from the diorama to the finale.
// Facts (British Antarctic Survey, National Geographic, Guinness): Antarctica ~14 million km2 (with its ice
// shelves; the Natural Earth land outline on the maps is ~12 million km2), Sahara ~9 million km2 (the map's
// Sahara region, Africa between 16 and 30.5 N, is ~8 million km2: the two are drawn at ONE equal-area scale, so
// the comparison on the floor is true); interior precipitation can be as low as ~50 mm water equivalent a year;
// the Antarctic ice sheet holds ~60 % of the world's fresh water.
//
// Clock: the narration (ElevenLabs takes, voice Jessica; films/antarctica/narration.json, baked in
// antarcticaVoice.ts) is measured first; every cut sits on the 105.9 bpm grid (a beat = 17 frames) between two
// lines. Nothing reads a clock: every value is set from the frame.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./antarcticaVoice";
import { antarcticaScore } from "./antarcticaScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, duneH, fromLonLat, iceH, showOnly, splitH, type World } from "./antarcticaWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 1800 / 17;
const T = VOICE.timing;
const N = 1632;                                                                  // 96 beats: the voice (1586) and a button
const CUTS = [0, 153, 272, 442, 595, 765, 952, 1088, 1224, 1394, N];           // each between two lines, on the grid
const TITLES = ["BIGGEST DESERT?", "SURPRISE!", "WHAT IS A DESERT?", "14 MILLION KM²", "SAHARA: ~9 MILLION KM²", "ONLY 50 MM?", "COLD AIR, LITTLE MOISTURE", "ICE BUILDS UP", "FROZEN WATER", "DESERT ≠ HOT"];
const ACCENT = ["#ffc35c", "#8fe3ff", "#ffc35c", "#8fe3ff", "#ffc35c", "#8fe3ff", "#8fe3ff", "#8fe3ff", "#8fe3ff", "#ffc35c"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the faceted sky (2D, behind the meshes)
type Sky = { top: string; mid: string; low: string; sun?: [number, number, string, number]; left?: string; stars?: number };
const mixC = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
const sky = (ctx: Ctx, env: Env, o: Sky, seed: number) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const W = env.W, H = env.H, cols = 7, rows = 13, r = rand(seed), top = new THREE.Color(o.top), mid = new THREE.Color(o.mid), low = new THREE.Color(o.low), left = o.left ? new THREE.Color(o.left) : null;
  const P: [number, number][][] = [];
  for (let j = 0; j <= rows; j++) { const row: [number, number][] = []; for (let i = 0; i <= cols; i++) { const e = i === 0 || i === cols || j === 0 || j === rows;
    row.push([(i / cols) * W + (e ? 0 : (r() - 0.5) * 0.6 * (W / cols)), (j / rows) * H + (e ? 0 : (r() - 0.5) * 0.6 * (H / rows))]); } P.push(row); }
  const colAt = (x: number, y: number) => {
    const t = y / H; let c = t < 0.5 ? mixC(top, mid, t / 0.5) : mixC(mid, low, (t - 0.5) / 0.5);
    if (left) c = mixC(c, left.clone().lerp(c, t * 0.5), Math.max(0, 1 - x / (W * 0.6)) * 0.85);
    if (o.sun) { const [sx, sy, sc, sr] = o.sun, d = Math.hypot(x - sx * W, y - sy * H) / (sr * W); c = mixC(c, new THREE.Color(sc), Math.max(0, 1 - d) ** 1.6 * 0.8); }
    return c.multiplyScalar(0.97 + 0.06 * r());
  };
  const tri = (a: [number, number], b: [number, number], c: [number, number]) => { const col = colAt((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3);
    ctx.fillStyle = `#${col.getHexString()}`; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i], d = P[j + 1][i + 1]; if ((i + j) % 2) { tri(a, b, d); tri(a, d, c); } else { tri(a, b, c); tri(b, d, c); } }
  if (o.sun) { const [sx, sy, , sr] = o.sun, R = sr * W * 0.22, n = 9; ctx.fillStyle = "#fff4d6"; ctx.beginPath(); for (let k = 0; k < n; k++) { const a = (k / n) * TAU; ctx[k ? "lineTo" : "moveTo"](sx * W + Math.cos(a) * R, sy * H + Math.sin(a) * R); } ctx.closePath(); ctx.fill(); }
  if (o.stars) { const rs = rand(seed + 9); for (let k = 0; k < o.stars; k++) { const x = rs() * W, y = rs() * H * 0.9, s = 2 + rs() * 3; ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.5 * rs()})`; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.6, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.6, y); ctx.closePath(); ctx.fill(); } }
  ctx.restore();
};

// ---------------------------------------------------------------- titles, subtitles
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), text = TITLES[i], maxW = env.W * 0.84;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW) { let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j; lines = [text.slice(0, best), text.slice(best + 1)]; }
  let px = 100; ctx.font = FONT(px, 800);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { px = Math.floor((px * maxW) / widest); ctx.font = FONT(px, 800); }
  const lh = px * 1.08, cx = env.W * 0.5, cy = env.H * 0.15 - ((lines.length - 1) * lh) / 2;
  ctx.translate(cx, cy); ctx.rotate(-0.025 + Math.sin(t / 9) * 0.01); ctx.scale(k, k);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "miter"; ctx.miterLimit = 2;
  lines.forEach((l, j) => {
    const y = j * lh;
    ctx.fillStyle = "rgba(12,18,48,0.5)"; ctx.fillText(l, 6, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#16244f"; ctx.strokeText(l, 0, y);
    // two flat facets per letter: a lit upper plane and a shaded lower one, split on a slant
    const g = ctx.createLinearGradient(-px * 0.3, y - px * 0.5, px * 0.3, y + px * 0.5); g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, "#ffffff"); g.addColorStop(0.5, ACCENT[i]); g.addColorStop(1, ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(18,28,72,0.78)", font: (px: number) => FONT(px, 700), home: [0.5, 0.72] as [number, number] };

// ---------------------------------------------------------------- Mike, light, helpers
const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number; antenna?: number };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.scale.setScalar(o.scale ?? 1); w.mike.rig.root.updateMatrixWorld(true);
  const m = w.mike, bob = o.float ? Math.sin(f / 19) * 0.045 : 0, breathe = Math.sin(f / 22) * 0.012;
  const p: Pose = { at: [o.at[0], o.at[1] + bob, o.at[2]], yaw: o.yaw ?? 0, lift: (o.lift ?? 0) + breathe, tilt: (o.tilt ?? 0) + (o.float ? Math.sin(f / 27) * 0.04 : 0), lean: o.lean ?? 0, squash: o.squash ?? 0,
    arms: o.arms ?? {}, flags: { blink: o.joy ? 0 : blinkAt(f, 1), joy: !!o.joy, antenna: Math.sin(f / 7) * 0.12 + (o.lift ?? 0) * 1.2 + (o.antenna ?? 0), hat: false, glow: 0.5 + 0.5 * Math.sin(f / 5) } };
  if (o.look) p.look = { target: o.look, amount: 0.8 };
  pose(m.rig, p);
  const s = 1 + 0.4 * (o.surprise ?? 0); m.eyeL.scale.multiplyScalar(s); m.eyeR.scale.multiplyScalar(s);
  m.shadow.visible = !o.float; m.shadow.position.y = 0.006 - (o.lift ?? 0) - breathe;
};
type Light = { from: THREE.Vector3; focus: THREE.Vector3; color: string; k?: number; sky: string; ground: string; hk?: number; shadow?: number };
const light = (w: World, o: Light) => {
  w.key.position.copy(o.focus).add(o.from); w.key.target.position.copy(o.focus); w.key.color.set(o.color); w.key.intensity = 2.3 * (o.k ?? 1);
  const sc = w.key.shadow.camera as THREE.OrthographicCamera, sz = o.shadow ?? 6; sc.left = -sz; sc.right = sz; sc.top = sz; sc.bottom = -sz; sc.updateProjectionMatrix();
  w.hemi.color.set(o.sky); w.hemi.groundColor.set(o.ground); w.hemi.intensity = 1.25 * (o.hk ?? 1);
};
const fog = (w: World, color: string, near: number, far: number) => { w.fog.color.set(color); w.fog.near = near; w.fog.far = far; };
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), PS = new THREE.Vector3(), EU = new THREE.Euler();
const setInst = (im: THREE.InstancedMesh, i: number, p: THREE.Vector3, s: number, rx = 0, ry = 0, rz = 0) => { M4.compose(p, Q.setFromEuler(EU.set(rx, ry, rz)), SC.set(s, s, s)); im.setMatrixAt(i, M4); };
/** a few four-point glints popping around a centre */
const sparkle = (w: World, f: number, c: THREE.Vector3, radius: number, count: number, seed: number, size = 1) => {
  const r = rand(seed), im = w.sparks; im.visible = true; im.count = count;
  for (let i = 0; i < count; i++) { const a = r() * TAU, b = (r() - 0.5) * 2, ph = r() * 40, per = 24 + r() * 18, t = ((f + ph) % per) / per, rad = radius * (0.6 + 0.6 * r());
    setInst(im, i, PS.set(c.x + Math.cos(a) * rad, c.y + b * radius * 0.7, c.z + Math.sin(a) * rad * 0.6), Math.max(0.0001, Math.sin(Math.PI * t) * 0.06 * size * (0.6 + r() * 0.8)), 0, t * 2, 0); }
  im.instanceMatrix.needsUpdate = true;
};
/** snowflakes drifting down through a box; returns nothing, fills w.flakes from `start` */
const snow = (w: World, f: number, start: number, n: number, c: THREE.Vector3, size: V3, fall: number, seed: number, s = 1) => {
  const r = rand(seed), im = w.flakes; im.visible = true;
  for (let i = 0; i < n; i++) { const x = (r() - 0.5) * size[0], y0 = r() * size[1], z = (r() - 0.5) * size[2], ph = r() * TAU;
    const y = (((y0 - f * fall) % size[1]) + size[1]) % size[1];
    setInst(im, start + i, PS.set(c.x + x + 0.08 * Math.sin(f / 23 + ph), c.y + y, c.z + z + 0.06 * Math.cos(f / 29 + ph)), s * (0.7 + 0.6 * r()), f * 0.03 + ph, f * 0.02, ph); }
  im.count = Math.max(im.count, start + n); im.instanceMatrix.needsUpdate = true;
};
/** turn the globe so the point (lon, lat) faces direction `to` */
const faceGlobe = (w: World, lon: number, lat: number, to: THREE.Vector3, spin = 0) => {
  const q = new THREE.Quaternion().setFromUnitVectors(fromLonLat(lon, lat).normalize(), to.clone().normalize());
  w.globe.root.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(to.clone().normalize(), spin).multiply(q));
};

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; sky: Sky; seed?: number; exposure?: number; vig?: number; flash?: number };
type ShotFn = (w: World, f: number, local: number, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "antarcticaWorld", (e) => buildWorld(e));
  const cam = memo(env, "antarcticaCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  void st;
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  // every shot starts from the same world: nothing carries over from whichever frame was drawn before
  showOnly(w, ["mike"]);
  w.flakes.count = 0; w.drops.count = 0; w.sparks.count = 0;
  w.globe.root.position.set(0, 0, 0); w.globe.root.scale.setScalar(1); w.globe.root.quaternion.identity(); w.globe.setRise(0); (w.globe.saharaGlow.material as THREE.MeshBasicMaterial).opacity = 0;
  for (const o of [w.maps.antarctica, w.maps.africa, w.maps.sahara, w.maps.floor]) o.visible = true;
  const casts = i !== 4; for (const g of [w.pod, w.mike.rig.root]) g.traverse((o) => { o.castShadow = casts; });   // s5 is top-down: a hovering pod's shadow would read as land
  w.pod.position.set(0, 0, 0); w.pod.scale.setScalar(1); w.cyl.root.position.set(0, 0, 0);
  w.platform.position.set(0, 0, 0); w.iceWall.position.set(0, 0, 0); w.waterGlobe.root.position.set(0, 0, 0); w.waterGlobe.root.rotation.set(0, 0, 0);
  w.dunes.position.set(0, 0, 0); w.ice.position.set(0, 0, 0); w.peaks.position.set(0, 0, 0);
  const out = fn(w, f, local, len);
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, env.H * 0.06, env.W, env.H); cam.updateMatrixWorld(true);
  sky(ctx, env, out.sky, out.seed ?? 70 + i);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  if (out.flash) { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = `rgba(246,251,255,${Math.min(1, out.flash)})`; ctx.fillRect(0, 0, env.W, env.H); ctx.restore(); }
  vignette(ctx, env, out.vig ?? 0.2, "#182450");
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.015, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

const DESERT_SKY: Sky = { top: "#4f8fdb", mid: "#93c4ec", low: "#f6d3a0", sun: [0.8, 0.36, "#ffe7b0", 0.55] };
const ICE_SKY: Sky = { top: "#4c86d8", mid: "#a9d1f6", low: "#eef6ff", sun: [0.24, 0.4, "#fff4dc", 0.5] };
const SPACE: Sky = { top: "#0f1a46", mid: "#1d3373", low: "#2e4f9a", stars: 70 };
const STUDIO: Sky = { top: "#2a3f86", mid: "#4f6db8", low: "#8fb0e6" };
const DESERT_LIGHT = (focus: THREE.Vector3): Light => ({ from: v3(9, 5.5, 2.5), focus, color: "#ffd9a0", k: 1.05, sky: "#8fa6e8", ground: "#e0a070", hk: 0.95, shadow: 5 });
const ICE_LIGHT = (focus: THREE.Vector3): Light => ({ from: v3(-8, 5, 4), focus, color: "#fff1dc", k: 0.95, sky: "#9fc0f2", ground: "#dfe9f8", hk: 1.0, shadow: 5 });

// 1 · BIGGEST DESERT? Mike on a golden dune crest surveys the endless Sahara and points at the horizon; a tiny
// glint pops on his antenna. Slow dolly in.
const s1: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "dunes", "sparks"]);
  fog(w, "#f2d2a2", 22, 150);
  const y0 = duneH(0, 0), point = tween(l, 30, 48, E.outBack) * (1 - tween(l, 132, 150));
  poseMike(w, f, { at: [0, y0, 0], yaw: 0.35 - 0.15 * tween(l, 20, 50, E.inOutSine), look: v3(-5, y0 + 1.5, 1.5), lean: -0.04,
    arms: { left: { offset: [-0.2, 0.36, -0.12], weight: point } } });
  if (l > 52 && l < 120) sparkle(w, f, v3(0, y0 + 1.48, 0), 0.12, 6, 11, 1.4 * tween(l, 52, 62) * (1 - tween(l, 105, 120)));
  light(w, DESERT_LIGHT(v3(0, y0, 0)));
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([1.5 - 0.5 * k, y0 + 1.0 - 0.1 * k, 5.4 - 1.6 * k], [-0.9 + 0.3 * k, y0 + 1.25, -6], 50), sky: DESERT_SKY, exposure: 1.02 };
};

// 2 · SURPRISE! A swirling globe carries Mike from the dunes to the Antarctic plateau: the globe spins from
// Africa down to the south pole, the camera dives into the ice, and Mike stands astonished on the white
// plateau as the camera cranes up.
const s2: ShotFn = (w, f, l, len) => {
  if (l < 56) {
    showOnly(w, ["globe"]);
    fog(w, "#1d3373", 50, 200);
    const t = tween(l, 4, 46, E.inOutCubic), lon = 15 + 25 * t, lat = 22 - 100 * t;
    faceGlobe(w, lon, Math.max(-88, lat), v3(0, 0.25, 1), -t * TAU * 0.5);
    (w.globe.saharaGlow.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - tween(l, 6, 20));
    light(w, { from: v3(-3, 2, 4), focus: v3(0, 0, 0), color: "#fff1dc", k: 1.0, sky: "#9fc0f2", ground: "#2e4f9a", hk: 0.9 });
    const dive = tween(l, 40, 56, E.inCubic);
    return { cam: look([0, 0.5 - 0.3 * dive, 3.6 - 2.45 * dive], [0, 0, 0], 50), sky: SPACE, flash: tween(l, 46, 56) ** 2 };
  }
  showOnly(w, ["mike", "ice", "peaks", "sparks"]);
  fog(w, "#eaf3ff", 25, 170);
  const ll = l - 56, y0 = iceH(0, 0), wow = tween(ll, 6, 18, E.outBack);
  poseMike(w, f, { at: [0, y0, 0], yaw: 0.15, look: v3(4 * Math.sin(ll / 20), y0 + 1.2, -10), surprise: 0.9 * wow, squash: -0.06 * Math.exp(-Math.max(0, ll - 8) / 6) * (ll > 8 ? 1 : 0),
    arms: { left: { offset: [-0.12, 0.38, 0.06], weight: wow }, right: { offset: [0.12, 0.38, 0.06], weight: wow } } });
  if (ll > 10) sparkle(w, f, v3(0, y0 + 1.0, 0.1), 0.6, 10, 21, 1.2 * (1 - tween(ll, 40, 60)));
  light(w, ICE_LIGHT(v3(0, y0, 0)));
  const k = tween(ll, 0, len - 56, E.inOutSine);
  return { cam: look([0.4 + 0.3 * k, y0 + 0.85 + 1.9 * k, 3.1 + 2.0 * k], [0, y0 + 0.75 + 0.2 * k, -4 * k], 50), sky: ICE_SKY, flash: 1 - tween(ll, 0, 12) };
};

// 3 · WHAT IS A DESERT? Mike stands between two miniature landscapes, one sandy, one icy, under little clouds
// that let fall only a few drops and a few flakes. Gentle orbit.
const s3: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "diorama", "maps", "drops", "flakes"]);
  for (const o of [w.maps.antarctica, w.maps.africa, w.maps.sahara]) o.visible = false;
  fog(w, "#4f6db8", 30, 120);
  const D = w.diorama; D.clouds.forEach((c, k) => { c.position.y = 2.45 + 0.06 * Math.sin(f / 23 + k * 2); c.rotation.y = 0.2 * Math.sin(f / 50 + k); });
  // only a few: three drops over the sand, four flakes over the ice
  const r = rand(31); w.drops.visible = true; w.drops.count = 3;
  for (let i = 0; i < 3; i++) { const ph = r() * 60, y = 2.2 - (((l + ph) % 60) / 60) * 1.45; setInst(w.drops, i, PS.set(-1.35 + (r() - 0.5) * 0.9, y, (r() - 0.5) * 0.7), 1, Math.PI, 0, 0); }
  w.drops.instanceMatrix.needsUpdate = true;
  w.flakes.count = 0; snow(w, f, 0, 4, v3(1.35, 0.78, 0), [0.9, 1.45, 0.7], 0.018, 32, 1.1);
  const ask = tween(l, 60, 76, E.outBack) * (1 - tween(l, 140, 160));
  poseMike(w, f, { at: [0, 0, 0.9], yaw: 0, look: v3(Math.sin(l / 40) * 1.4, 1.6, 0), tilt: 0.12 * ask,
    arms: { left: { offset: [-0.18, 0.3, 0.08], weight: tween(l, 20, 36, E.outBack) * (1 - tween(l, 90, 104)) }, right: { offset: [0.18, 0.3, 0.08], weight: tween(l, 96, 112, E.outBack) * (1 - tween(l, 150, 166)) } } });
  light(w, { from: v3(-5, 7, 6), focus: v3(0, 0.6, 0), color: "#fff0d8", k: 1.0, sky: "#b9c8f5", ground: "#3a4c7a", hk: 1.0, shadow: 4 });
  const a = (-16 + 30 * tween(l, 0, len, E.inOutSine)) * (Math.PI / 180), R = 7.4;
  return { cam: look([Math.sin(a) * R, 2.5, Math.cos(a) * R], [0, 1.2, 0], 50), sky: STUDIO };
};

// 4 · 14 MILLION KM². Antarctica rises out of a faceted blue globe; Mike hovers beside it in a little pod.
// Slow overhead push.
const s4: ShotFn = (w, f, l, len) => {
  showOnly(w, ["globe", "mike", "pod", "sparks"]);
  fog(w, "#1d3373", 50, 200);
  faceGlobe(w, 0, -90, v3(0, 0.85, 0.53), 0.3 + l * 0.0025);
  const rise = tween(l, 18, 92, E.inOutCubic); w.globe.setRise(rise);
  const pod = v3(0.98, 1.05 + 0.04 * Math.sin(f / 19), 0.75); w.pod.position.copy(pod); w.pod.scale.setScalar(0.42); w.pod.rotation.set(0.08 * Math.sin(f / 31), 0, -0.1);
  poseMike(w, f, { at: [pod.x, pod.y - 0.17, pod.z], scale: 0.3, yaw: -0.9, look: v3(0, 0.8, 0), surprise: 0.5 * tween(l, 70, 90, E.outBack), float: true,
    arms: { left: { offset: [-0.16, 0.3, 0.12], weight: tween(l, 90, 106, E.outBack) } } });
  if (rise > 0.6) sparkle(w, f, v3(0, 0.95, 0.5), 0.55, 12, 41, 0.7 * tween(l, 70, 90));
  light(w, { from: v3(-3, 4, 3), focus: v3(0, 0.5, 0), color: "#fff1dc", k: 1.0, sky: "#a7c3f5", ground: "#2e4f9a", hk: 0.95, shadow: 2.5 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.3, 2.9 - 0.4 * k, 3.3 - 0.6 * k], [0.3, 0.5, 0.15], 50), sky: SPACE };
};

// 5 · SAHARA: ~9 MILLION KM². Antarctica and Africa, its Sahara region lit gold, lie on the floor at ONE
// equal-area scale (1 unit = 1000 km); Mike stands between them and gestures from one to the other.
// Top-down slide.
const s5: ShotFn = (w, f, l, len) => {
  showOnly(w, ["maps", "mike", "pod"]);
  fog(w, "#2c5f9e", 40, 160);
  const pod = v3(-2.55, 3 + 0.12 * Math.sin(f / 19), -1.0); w.pod.position.copy(pod); w.pod.scale.setScalar(2.24); w.pod.rotation.set(0.05 * Math.sin(f / 31), 0, -0.06);
  const toSahara = tween(l, 40, 58, E.outBack) * (1 - tween(l, 98, 112)), toAnt = tween(l, 104, 120, E.outBack) * (1 - tween(l, 156, 170));
  poseMike(w, f, { at: [pod.x, pod.y - 0.91, pod.z], scale: 1.6, yaw: 0.25, look: v3(0, 17, 4), float: true,
    arms: { right: { offset: [0.16, 0.06, 0.3], weight: toSahara }, left: { offset: [-0.1, 0.3, -0.25], weight: toAnt } } });
  light(w, { from: v3(-6, 9, 5), focus: v3(0, 0, 0), color: "#fff3e0", k: 1.0, sky: "#c9d8ff", ground: "#2c5f9e", hk: 0.9, shadow: 9 });
  const k = tween(l, 0, len, E.inOutSine), z = -3.1 + 0.8 * k;
  return { cam: look([0.15, 17, z + 2.4], [0.15, 0, z], 44), sky: STUDIO };
};

// 6 · ONLY 50 MM? On the vast plateau Mike sets down a clear measuring cylinder; a few flakes fall in, pile up
// a little and melt to a thin layer of water. Macro push in.
const s6: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "ice", "peaks", "cyl", "flakes"]);
  fog(w, "#eaf3ff", 20, 160);
  const C0 = v3(0.3, iceH(0.3, 0.35), 0.35), place_ = tween(l, 4, 34, E.inOutCubic), held = l < 36;
  w.cyl.root.position.set(C0.x - 0.25 * (1 - place_), C0.y + 0.45 * (1 - place_), C0.z);
  const settle = tween(l, 36, 120), melt = tween(l, 124, 172, E.inOutSine);
  const snowH = 0.16 * settle * (1 - melt), waterH = 0.035 * melt;
  w.cyl.snow.visible = snowH > 0.004; w.cyl.snow.scale.set(1, Math.max(0.001, snowH), 1); w.cyl.snow.position.y = 0.05 + snowH / 2;
  w.cyl.water.visible = waterH > 0.002; w.cyl.water.scale.set(1, Math.max(0.001, waterH), 1); w.cyl.water.position.y = 0.05 + waterH / 2;
  // a sparse fall: a handful over the cylinder, a few more across the plateau
  w.flakes.count = 0; snow(w, f, 0, 9, v3(C0.x, C0.y + 0.1, C0.z), [0.32, 1.5, 0.32], 0.012, 61, 0.8); snow(w, f, 9, 16, v3(0, 0.1, 0), [5, 2.2, 3], 0.012, 62, 0.9);
  if (l < 30) w.flakes.count = 0;
  const y0 = iceH(-0.35, -0.8);
  poseMike(w, f, { at: [-0.35, y0, -0.8], yaw: 0.5, look: v3(C0.x, C0.y + 0.4, C0.z), surprise: 0.4 * tween(l, 120, 140),
    arms: { right: held ? { target: v3(w.cyl.root.position.x - 0.2, w.cyl.root.position.y + 0.45, C0.z + 0.05), weight: 1 - tween(l, 30, 40) } : { offset: [0.18, 0.18, 0.12], weight: tween(l, 140, 152, E.outBack) * (1 - tween(l, 170, 186)) } } });
  light(w, ICE_LIGHT(v3(0, y0, 0)));
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.05 + 0.25 * k, y0 + 1.2 - 0.35 * k, 3.6 - 1.4 * k], [-0.1 + 0.2 * k, y0 + 0.55 - 0.15 * k, 0.05 + 0.2 * k], 50), sky: ICE_SKY };
};

// 7 · COLD AIR, LITTLE MOISTURE. Two clear chambers: warm air crowded with glowing water molecules, cold air
// holding only a few; Mike turns the dial between them. Sideways tracking.
const s7: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "chambers", "maps"]);
  for (const o of [w.maps.antarctica, w.maps.africa, w.maps.sahara]) o.visible = false;
  fog(w, "#4f6db8", 30, 120);
  const Ch = w.chambers, r = rand(71); let n = 0;
  Ch.root.position.y = 0.75; Ch.dial.position.set(0, -0.15, 1.05);
  const fill = (cx: number, count: number, speed: number) => { for (let i = 0; i < count; i++) {
    const bx = cx + (r() - 0.5) * 1.3, by = 1.1 + r() * 1.3, bz = (r() - 0.5) * 1.1, ph = r() * TAU, A = 0.06 + 0.05 * speed;
    const p = v3(bx + A * Math.sin(f * 0.11 * speed + ph), by + A * Math.cos(f * 0.13 * speed + ph * 2), bz + A * Math.sin(f * 0.09 * speed + ph * 3)), rot = f * 0.03 * speed + ph;
    setInst(Ch.molO, n, p, 1, rot, rot * 0.7, 0);
    for (const sd of [-1, 1]) { const a = rot + sd * 0.91; setInst(Ch.molH, n * 2 + (sd > 0 ? 1 : 0), PS.set(p.x + Math.cos(a) * 0.1, p.y - Math.abs(Math.sin(a)) * 0.07 - 0.02, p.z + Math.sin(a) * 0.05), 1); }
    n++; } };
  fill(-1.05, 34, 2.2); fill(1.05, 6, 0.6);
  Ch.molO.count = n; Ch.molH.count = n * 2; Ch.molO.instanceMatrix.needsUpdate = true; Ch.molH.instanceMatrix.needsUpdate = true;
  const turn = tween(l, 34, 70, E.inOutCubic) - tween(l, 92, 120, E.inOutCubic) * 0.5, knob = Ch.dial.getObjectByName("knob")!; knob.rotation.z = 0.9 - 1.8 * turn;
  (Ch.coldGlow.material as THREE.MeshBasicMaterial).color.set("#5fb3ff").multiplyScalar(0.8 + 0.4 * turn);
  (Ch.warmGlow.material as THREE.MeshBasicMaterial).color.set("#ff9a3c").multiplyScalar(1.0);
  const kp = knob.getWorldPosition(new THREE.Vector3());
  poseMike(w, f, { at: [0.5, 0, 1.3], yaw: -0.7, look: l < 70 ? kp : v3(1.05, 1.9, 0),
    arms: { right: { target: v3(kp.x + 0.05, kp.y, kp.z + 0.1), weight: tween(l, 20, 34, E.outBack) * (1 - tween(l, 108, 124)) } } });
  light(w, { from: v3(-4, 7, 6), focus: v3(0, 0.8, 0), color: "#fff0d8", k: 0.95, sky: "#b9c8f5", ground: "#2b3f70", hk: 1.0, shadow: 4 });
  const k = tween(l, 0, len, E.inOutSine), x = -1.1 + 2.0 * k;
  return { cam: look([x, 2.4, 6.8], [x * 0.7, 1.75, 0], 50), sky: STUDIO };
};

// 8 · ICE BUILDS UP. A time-lapse cross-section: thin layers of snow land, pile up and press down into thick
// blue ice; Mike watches from a safe platform. Slow vertical reveal.
const LAYERS = 20, OLD = 8;
const s8: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "layers", "platform", "ice", "peaks", "flakes"]);
  fog(w, "#eaf3ff", 18, 150);
  w.ice.position.y = -0.55; w.peaks.position.y = -0.55;
  const L = w.layers, fresh = new THREE.Color("#f8fcff"), mid = new THREE.Color("#c7def6"), old = new THREE.Color("#5f8fd6"), deep = new THREE.Color("#3a64b8");
  let y = 0;
  for (let i = 0; i < LAYERS; i++) {
    const born = i < OLD ? -400 + i * 40 : 6 + (i - OLD) * 9, age = l - born, s = L.slabs[i];
    if (age < 0) { s.visible = false; continue; }
    s.visible = true;
    const th = 0.2 * (0.3 + 0.7 * Math.exp(-age / 50)), drop = (1 - tween(age, 0, 8, E.outCubic)) * 0.6;
    s.scale.set(1, th, 1); s.position.set(0, y + drop, 0); y += th;
    const c = age < 40 ? fresh.clone().lerp(mid, age / 40) : age < 160 ? mid.clone().lerp(old, (age - 40) / 120) : old.clone().lerp(deep, Math.min(1, (age - 160) / 200));
    L.mats[i].color.copy(c).multiplyScalar(i % 2 ? 0.86 : 1.04);
  }
  w.platform.position.set(2.55, 1.15, 0.2);
  w.flakes.count = 0; snow(w, f, 0, 60, v3(0, y + 0.05, 0), [3.2, 2.2, 1.6], 0.02, 81, 1.2);
  poseMike(w, f, { at: [2.55, 1.19, 0.25], scale: 0.85, yaw: -0.35, look: v3(0.6, y * 0.8, 1.6), surprise: 0.3 * tween(l, 90, 110),
    arms: { left: { offset: [-0.14, 0.26, 0.12], weight: tween(l, 70, 84, E.outBack) * (1 - tween(l, 118, 132)) } } });
  light(w, { ...ICE_LIGHT(v3(0.8, 1, 0)), from: v3(-4, 5, 8) });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([1.3 + 0.2 * k, 2.5 - 1.3 * k, 6.4 + 1.0 * k], [1.0, 1.6 - 1.0 * k, 0], 54), sky: ICE_SKY };
};

// 9 · FROZEN WATER. Mike looks into a luminous ice-sheet cross-section; the camera pulls back to a freshwater
// globe in five parts, three of them lighting icy blue, two staying plain. Pull back.
const s9: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "iceWall", "waterGlobe", "ice", "peaks", "sparks"]);
  fog(w, "#dfeeff", 22, 160);
  w.ice.position.y = -0.02;
  w.iceWall.position.set(-0.4, 1.5, -0.6);
  const G = w.waterGlobe; G.root.position.set(0.95, 4.75, -1.6); G.root.scale.setScalar(1.15); G.root.rotation.set(1.05, -0.5 + l * 0.004, 0.15);
  G.wedges.forEach((wd, i) => { const on = i < 3 ? tween(l, 66 + i * 20, 80 + i * 20, E.outBack) : 0, mat = G.mats[i];
    mat.color.set(i < 3 ? new THREE.Color("#cfd6e2").lerp(new THREE.Color("#8fe0ff"), on) : new THREE.Color("#d8cdb8")); mat.emissive.set(i < 3 ? "#2a9cff" : "#000000"); mat.emissiveIntensity = 0.55 * on;
    const mid = wd.userData.mid as number, pop = 0.06 + 0.1 * on; wd.position.set(Math.sin(mid) * pop, 0, Math.cos(mid) * pop); });
  if (l > 120) sparkle(w, f, G.root.position, 1.3, 12, 91, 1.2 * tween(l, 120, 136));
  poseMike(w, f, { at: [0.75, iceH(0.75, 0.6), 0.6], yaw: -2.6 + 1.2 * tween(l, 70, 100, E.inOutSine), look: l < 70 ? v3(-0.4, 1.4, -0.6) : v3(0.95, 4.6, -1.6), surprise: 0.6 * tween(l, 100, 116, E.outBack) });
  light(w, ICE_LIGHT(v3(0, 1.5, 0)));
  const k = tween(l, 0, len, E.inOutCubic);
  return { cam: look([1.9 + 0.3 * k, 1.35 + 2.0 * k, 2.4 + 6.4 * k], [0.1 + 0.3 * k, 1.35 + 1.9 * k, -0.6 - 0.4 * k], 50), sky: ICE_SKY };
};

// 10 · DESERT ≠ HOT. Mike stands on the seam between little dunes and an immense ice sheet, points proudly
// at the ice, then waves. Gentle hero push.
const s10: ShotFn = (w, f, l, len) => {
  showOnly(w, ["mike", "miniDunes", "peaks", "sparks"]);
  fog(w, "#eaeef8", 22, 150);
  w.peaks.position.set(20, 0, 10);
  const y0 = splitH(0, 0.3), point = tween(l, 20, 36, E.outBack) * (1 - tween(l, 96, 112)), wave = l > 110 ? tween(l, 110, 124, E.outBack) : 0;
  poseMike(w, f, { at: [0, y0, 0.3], yaw: l < 100 ? 0.35 * tween(l, 10, 30) : 0.35 * (1 - tween(l, 100, 116)), look: l < 100 ? v3(6, y0 + 1.2, -6) : v3(0, 1.0, 5), joy: l > 112,
    lift: l > 130 && l < 190 ? 0.06 * Math.abs(Math.sin((l - 130) / 6)) : 0,
    arms: { right: l < 112 ? { offset: [0.24, 0.3, -0.02], weight: point } : { offset: [0.16 + 0.07 * Math.sin((l - 110) / 3.2), 0.42, 0.06], weight: wave } } });
  if (l > 150) sparkle(w, f, v3(0, y0 + 1.0, 0.3), 0.9, 14, 101, 1.1 * tween(l, 150, 166));
  light(w, { from: v3(3, 6, 6), focus: v3(0, y0 + 0.5, 0), color: "#ffe9c8", k: 1.0, sky: "#a9c3f0", ground: "#e9d3b0", hk: 1.0, shadow: 5 });
  const k = tween(l, 0, len, E.inOutSine);
  return { cam: look([0, y0 + 1.15 - 0.1 * k, 5.6 - 1.9 * k], [0, y0 + 0.95, -2], 50), sky: { top: "#4c86d8", mid: "#a9d1f6", low: "#eef6ff", left: "#f6c98d", sun: [0.16, 0.42, "#ffe2a8", 0.45] } };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(antarcticaScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const antarctica: Film = {
  meta: { title: "Antarctica Is the World's Largest Desert!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 300,
    score: { tempo: BPM, form: "sahara reveal define size compare dry cold ice water finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
