// THE MOON IS SLOWLY MOVING AWAY FROM EARTH! A ~44 s vertical (9:16) 3D cartoon explainer, narrated. An established fact
// (lunar laser ranging; NASA gives about 3.8 cm per year today), not a new discovery.
//
// Story in three sentences:
//   Setup:          Mike, in his fictional observation station, watches the Moon and learns its orbit grows about 3.8 cm a
//                   year on average (roughly the pace fingernails grow).
//   Transformation: the Moon raises two tidal bulges; Earth spins faster than the Moon orbits and carries them slightly
//                   ahead; the leading bulge tugs the Moon forward, widening its orbit, while Earth's spin slowly slows.
//   Payoff:         scientists time laser pulses bounced off reflectors left on the Moon, and decades of measurements show
//                   the slow drift: it is not leaving anytime soon.
// The token: the dashed orbit ring (shots 1, 5, 6, 10) and the glowing 3.8 cm span (shots 2, 3).
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field, bloom, crepuscular rays from the far
// sky (sun, stars), haze, ACES and a colour grade. The world (driftWorld.ts): a noise-displaced Earth from real coastlines
// with an ocean water shader and a tidal ocean shell (second water shader), a crater-displaced Moon, noise-displaced
// terrain on a night hill and on the lunar surface, procedural station, ruler, finger, graph, observatory and reflector,
// instanced hydroponic plants, pines and grass (swaying), PBR materials, PCF soft shadow maps (the window's pool of light),
// a volumetric light shaft with dust motes, HDR emissives (Mike, light strips, grow lights, diagrams, holograms) and
// particle systems (stars, dust motes, pulse dots).
//
// Honesty: every view is an illustration; sizes and distances are not to scale; the bulges and the wider orbit are
// exaggerated; the rate is today's average and is not constant over Earth's history; the pulse path is symbolic (no
// visible beam); the graph is illustrative, not real data; the station is fictional.
//
// Clock: the narration (Kokoro, voice af_heart; films/drift/narration.json, baked in driftVoice.ts) is measured first;
// every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./driftVoice";
import { driftScore } from "./driftScore";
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
import { buildWorld, showOnly, WIN, LEDGE, DR, CM, GRAPH, graphY, hillH, lunarH, pointArrow, lineBetween, type World } from "./driftWorld";
import { sstep } from "./sandboxWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1254) on the 22-bar score: 1320 (44.0 s)
const CUTS = [0, 7, 16, 22, 32, 42, 50, 57, 67, 73].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["THE MOON IS MOVING AWAY?!", "3.8 CENTIMETRES EACH YEAR", "AS FAST AS FINGERNAILS", "THE MOON CREATES TIDES", "EARTH ROTATES FASTER", "A GRAVITATIONAL TRANSFER", "EARTH SLOWS DOWN", "HOW DO SCIENTISTS KNOW?", "DECADES OF MEASUREMENTS", "OUR CHANGING COSMIC NEIGHBOUR"];
const TITLE_ACCENT = ["#5ff2ff", "#ffd34a", "#ffb070", "#5ff2ff", "#7dd8ff", "#ff8ad0", "#ffd34a", "#7dff9a", "#7dffd2", "#ffd34a"];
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
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(8,12,34,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(14,16,36,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const NOTE = ["ILLUSTRATION · FICTIONAL OBSERVATION STATION", "AVERAGE RATE TODAY · NOT TO SCALE", "ROUGH COMPARISON · NAIL GROWTH VARIES", "BULGES EXAGGERATED · NOT TO SCALE",
  "SCHEMATIC · SEEN FROM ABOVE THE NORTH POLE", "SCHEMATIC · WIDER ORBIT EXAGGERATED", "CONCEPTUAL · FAR TOO SLOW TO SEE", "SYMBOLIC PULSE PATH · ILLUSTRATION", "ILLUSTRATIVE GRAPH · NOT REAL DATA", "ILLUSTRATION · NOT TO SCALE"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#5ff2ff", k: seg(l, 4, 10), px: 22 });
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

// ---------------------------------------------------------------- places and light (constant; set every frame so any frame renders alone)
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const lerpV = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
const camDist = (c: CamState) => v3(...c.pos).distanceTo(v3(...c.target));
const D0 = v3(0, 0, -300), OB = v3(0, 0, 400), LS = v3(0, 0, 800);           // the diagram, the observatory hill, the lunar site
const SUN_ST = v3(-0.6, 0.5, -0.62).normalize(), SUN_D = v3(0.3, 0.55, 0.78).normalize(), SUN_END = v3(-0.78, 0.32, 0.5).normalize();
const EARTH_BASE = -1.83;                                                       // spin that turns Africa and Europe toward +z
type LightO = { sun: THREE.Vector3; key?: number; keyC?: string; size?: number; rim?: number; fill?: number; fillC?: string; groundC?: string; env?: number; sunK?: number; starK?: number; warm?: number; warmAt?: THREE.Vector3 };
const light = (w: World, f: number, focus: THREE.Vector3, o: LightO) => {
  w.sky.u.uSun.value.copy(o.sun); w.sky.u.uT.value = f / FPS; w.sky.u.uSunK.value = o.sunK ?? 1; w.sky.u.uStarK.value = o.starK ?? 1; w.sway.uT.value = f / FPS;
  w.key.color.set(o.keyC ?? "#ffe7c0"); w.key.intensity = 3.2 * (o.key ?? 1); w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(o.sun, 30);
  const c = w.key.shadow.camera as THREE.OrthographicCamera, s = o.size ?? 4; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 1; c.far = 80; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * s / 4096) * 2;
  w.rim.color.set("#5ff2ff"); w.rim.intensity = 1.6 * (o.rim ?? 1); w.rim.target.position.copy(focus); w.rim.position.copy(focus).add(o.sun.clone().multiplyScalar(-6).add(v3(0, 4, -6)));
  w.fill.color.set(o.fillC ?? "#6f8fd8"); w.fill.groundColor.set(o.groundC ?? "#141a38"); w.fill.intensity = 0.7 * (o.fill ?? 1);
  w.front.color.set("#bfe6ff"); w.front.intensity = 0.35; w.front.target.position.copy(focus); w.front.position.copy(focus).add(v3(2, 3, 10));
  w.warm.intensity = o.warm ?? 0; w.warm.position.copy(o.warmAt ?? v3(-0.6, 3.9, 2.2)); w.warm.distance = 16; w.warm.decay = 1.1;
  w.scene.environmentIntensity = o.env ?? 0.5;
  w.fog.color.set("#050a1a"); w.fog.near = 200; w.fog.far = 400;
  w.earth.tideU.uSunV.value.set(0, 0, 1);
  return o.sun;
};
const GRADE = { exposure: 1.05, temp: 0.02, tint: 0, contrast: 1.1, pivot: 0.4, saturation: 1.05, vibrance: 0.16, split: 0.3, shadows: "#0a1840", highlights: "#ffd08a", lift: [0.004, 0.008, 0.02] as [number, number, number], vignette: 0.34 };
const SPACE_P: PostOpts = { bloom: 0.55, threshold: 1.1, knee: 0.6, rays: 0.35, rayDecay: 0.965, haze: 0, sunColor: "#ffe0a8", grade: GRADE };
const STATION_P: PostOpts = { bloom: 0.5, threshold: 1.15, knee: 0.6, rays: 0.15, rayDecay: 0.96, haze: 0.012, hazeColor: "#5aa0d0", hazePhase: 0.5, sunColor: "#ffe0a8", grade: { ...GRADE, temp: 0.04, exposure: 1.08 } };
const NIGHT_P: PostOpts = { bloom: 0.65, threshold: 1.0, knee: 0.6, rays: 0.3, rayDecay: 0.965, haze: 0.02, hazeColor: "#1a2a5a", hazePhase: 0.4, sunColor: "#dfe8ff", grade: { ...GRADE, exposure: 1.18, shadows: "#0a1030", highlights: "#ffc080" } };
/** the view vector of a sun direction in a camera's space (for the tide shell's specular) */
const sunView = (w: World, cam: THREE.PerspectiveCamera, sun: THREE.Vector3) => { cam.updateMatrixWorld(true); w.earth.tideU.uSunV.value.copy(sun).transformDirection(cam.matrixWorldInverse); };

type StandO = { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; point?: THREE.Vector3; pointK?: number; hold?: [THREE.Vector3, THREE.Vector3] | null; holdK?: number; l?: number; scale?: number; float?: boolean };
/** Mike standing (or floating) at `at`, facing yaw (0 = +z) */
const standMike = (w: World, f: number, at: THREE.Vector3, yaw: number, o: StandO = {}) => {
  const sc = o.scale ?? 1, ball = ballAt(f, P3(at), !!o.float, sc), arms: Record<string, LimbPose> = {};
  if (o.wave) arms.right = { target: wave(ball, o.l ?? f, sc), weight: o.wave };
  if (o.point && (o.pointK ?? 0) > 0) arms.left = { target: reach(ball, o.point, 0.5 * sc), weight: o.pointK ?? 0 };
  if (o.hold && (o.holdK ?? 1) > 0) { arms.left = { target: o.hold[0], weight: o.holdK ?? 1 }; arms.right = { target: o.hold[1], weight: o.holdK ?? 1 }; }
  poseMike(w, f, { at: P3(at), yaw, look: o.look, joy: o.joy, surprise: o.surprise, arms, float: o.float, scale: sc });
  return ball;
};
/** place the Earth and the Moon for a view (Earth's axis tilt `tilt`) */
const planets = (w: World, f: number, e: THREE.Vector3, es: number, m: THREE.Vector3, ms: number, o: { spin?: number; tilt?: number; tide?: number; bulge?: number; tideYaw?: number } = {}) => {
  w.earth.root.visible = true; w.earth.root.position.copy(e); w.earth.root.scale.setScalar(es); w.earth.root.rotation.set(0, 0, o.tilt ?? 0);
  w.earth.set({ f, spin: o.spin ?? EARTH_BASE + f * 0.0012, tide: o.tide, bulge: o.bulge, tideYaw: o.tideYaw });
  w.moon.root.visible = true; w.moon.root.position.copy(m); w.moon.root.scale.setScalar(ms); w.moon.root.rotation.set(0.2, 2.6 + f * 0.0004, 0);
};
/** a dashed orbit ring around the Earth through the Moon, tilted toward a viewer at `eye` */
const orbitThrough = (w: World, e: THREE.Vector3, m: THREE.Vector3, eye: THREE.Vector3, k: number) => {
  const rel = m.clone().sub(e), toEye = eye.clone().sub(e).normalize(), n = rel.clone().cross(toEye.clone().add(v3(0, -0.9, 0)).normalize()).normalize();
  const d = w.diag; d.root.visible = true; d.root.position.copy(e); d.root.scale.setScalar(rel.length() / DR); d.root.quaternion.setFromUnitVectors(v3(0, 1, 0), n);
  // turn the ring in its plane so its dashes do not crawl, and hide the diagram's other parts
  for (const o of [d.later, d.axis, d.tugLine, d.spin.root, d.ghost.root, d.orbit.root, d.tug.root]) o.visible = false;
  d.now.visible = k > 0.01; (d.now.material as THREE.MeshBasicMaterial).opacity = k;
};
const diagReset = (w: World) => { const d = w.diag; d.root.position.copy(D0); d.root.quaternion.identity(); d.root.scale.setScalar(1);
  for (const o of [d.now, d.later, d.axis, d.tugLine, d.spin.root, d.ghost.root, d.orbit.root, d.tug.root]) { o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); }
  d.tug.root.quaternion.identity(); d.mats.forEach((m) => (m.opacity = 1)); };
const op = (o: THREE.Object3D, k: number) => { o.visible = k > 0.01; o.traverse((c) => { const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m && "opacity" in m) m.opacity = k; }); };

// ---------------------------------------------------------------- 1. THE MOON IS MOVING AWAY?! (the station window)
const E1 = v3(-3.0, 3.3, -40), M1 = v3(3.6, 6.4, -46);
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "station", "mike"]); const sun = light(w, f, v3(0.4, 1, -0.6), { sun: SUN_ST, size: 4.5, fill: 1.6, env: 0.7, warm: 9 });
  w.station.set(f, sun, 1, 0);
  planets(w, f, E1, 2.7, M1, 0.75, { tilt: 0.35 });
  const t = tween(l, 0, 105, E.outCubic), cam = look(P3(lerpV(v3(0.45, 1.35, 6.4), v3(0.4, 1.45, 4.2), t)), P3(v3(0.3, 1.55, -2.2)), 46);
  orbitThrough(w, E1, M1, v3(...cam.pos), seg(l, 10, 30));
  const mk = standMike(w, f, v3(1.0, LEDGE, -1.2), -0.75, { look: lerpV(v3(-1, 2.5, -10), M1, seg(f, 25, 40)), surprise: E.outBack(seg(f, 50, 58)) * (1 - seg(f, 90, 104)) });
  void mk;
  return { cam, focus: v3(1.0, 1.0, -1.2), post: { ...STATION_P, dof: { focus: camDist(cam) - 1.5, aperture: 0.18 } },
    labels: [{ at: M1, text: "THE MOON", color: "#5ff2ff", k: seg(f, 31, 39), dx: -40, dy: -110 }],
    pills: [TOP(l, "VERY SLOWLY · ON AVERAGE", "#ffd34a", 50, 9999, 30)] };
};

// ---------------------------------------------------------------- 2. 3.8 CENTIMETRES EACH YEAR (the ruler)
const RL = v3(-0.6, 1.2, -0.7);
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "station", "mike", "ruler"]); const sun = light(w, f, v3(0, 0.8, 0.5), { sun: SUN_ST, size: 4.5, fill: 1.6, env: 0.7, warm: 9 });
  w.station.set(f, sun, 0.8, 0); planets(w, f, E1, 2.7, M1, 0.75, { tilt: 0.35 }); orbitThrough(w, E1, M1, v3(0, 1.6, 4), 0.7);
  w.ruler.root.visible = true; w.ruler.root.position.copy(RL); w.ruler.root.rotation.set(0, 0.12, 0); w.ruler.set(E.outCubic(seg(f, 160, 200)));
  w.scene.updateMatrixWorld(true);
  const r0 = w.ruler.root.localToWorld(v3(0.62, 0, 0.02)), r1 = w.ruler.root.localToWorld(v3(0.98, 0, 0.02));
  standMike(w, f, v3(0.75, LEDGE, -1.05), -0.45, { look: w.ruler.root.localToWorld(v3(0.1, 0, 0)), hold: [r1, r0], holdK: 1, joy: f > 205 && f < 230 });
  const spanC = w.ruler.root.localToWorld(v3(1.9 * CM, 0, 0));
  const t = tween(l, 0, 135, E.inOutSine), cam = look(P3(lerpV(v3(0.05, 1.3, 2.4), v3(-0.05, 1.45, 3.0), t)), P3(lerpV(v3(-0.05, 1.0, -0.8), v3(-0.1, 1.35, -1.6), t)), 46);
  return { cam, focus: spanC, post: { ...STATION_P, dof: { focus: camDist(cam) * (1 - 0.3 * t), aperture: 0.25 } },
    labels: [{ at: spanC.clone().add(v3(0, -0.03, 0)), text: "≈ 3.8 CM", color: "#ffd34a", k: seg(f, 189, 197), dx: 40, dy: 190 }, { at: M1, text: "", color: "#5ff2ff", k: 0 }],
    pills: [TOP(l, "ABOUT 3.8 CM PER YEAR · AVERAGE", "#ffd34a", 92, 9999, 30)] };
};

// ---------------------------------------------------------------- 3. AS FAST AS FINGERNAILS
const FG = v3(-0.95, 1.18, -0.75), RL3 = v3(0.15, 1.18, -0.75);
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "station", "mike", "ruler", "finger", "miniMoon"]); const sun = light(w, f, v3(0, 0.8, 0.6), { sun: SUN_ST, size: 4.5, fill: 1.6, env: 0.7, warm: 10 });
  w.station.set(f, sun, 0.7, 0); planets(w, f, E1, 2.7, M1, 0.75, { tilt: 0.35 }); w.earth.root.visible = false; w.moon.root.visible = false; w.diag.root.visible = false;
  w.finger.root.visible = true; w.finger.root.position.copy(FG); w.finger.root.rotation.set(0, 0.25, 0); w.finger.set(E.inOutSine(seg(f, 262, 322)));
  w.ruler.root.visible = true; w.ruler.root.position.copy(RL3); w.ruler.root.rotation.set(0, -0.15, 0); w.ruler.set(1);
  const mk = v3(-0.3, LEDGE, -1.35), ball = ballAt(f, P3(mk));
  const mm = ball.clone().add(v3(0.32, 0.38 + 0.03 * Math.sin(f / 9), 0.15));
  w.miniMoon.root.visible = true; w.miniMoon.root.position.copy(mm); w.miniMoon.root.scale.setScalar(0.11); w.miniMoon.root.rotation.set(0.3, f * 0.01, 0);
  standMike(w, f, mk, 0.1, { look: lerpV(FG, RL3.clone().add(v3(0.1, 0, 0)), seg(f, 280, 300)), hold: [mm.clone().add(v3(0.06, -0.1, 0)), mm.clone().add(v3(-0.08, -0.1, 0))], holdK: 0.0, wave: 0, point: mm, pointK: 1 });
  w.scene.updateMatrixWorld(true);
  const edge = w.finger.edge.getWorldPosition(v3(0, 0, 0)), span = w.ruler.root.localToWorld(v3(1.9 * CM, -0.03, 0));
  const t = tween(l, 0, 90, E.inOutSine), cam = look(P3(v3(-0.5 + 0.4 * t, 1.5, 2.6)), P3(v3(-0.25 + 0.2 * t, 1.05, -1.0)), 46);
  return { cam, focus: v3(-0.3, 1.1, -0.8), post: { ...STATION_P, dof: { focus: camDist(cam), aperture: 0.22 } },
    labels: [{ at: edge, text: "FINGERNAILS", color: "#ffb070", k: seg(f, 290, 298), dx: 80, dy: -220 }, { at: span, text: "MOON: ~3.8 CM / YEAR", color: "#ffd34a", k: seg(f, 300, 308), dx: -20, dy: 170 }],
    pills: [TOP(l, "ROUGHLY THE SAME PACE", "#ffb070", 30, 9999, 30)] };
};

// ---------------------------------------------------------------- the schematic diagram (shots 4-7): Earth at D0, the Moon on the orbit
const theta = (f: number) => Math.PI / 2 - 0.2 + (f - 480) * 0.0012;           // the Moon's angle (counterclockwise from above)
const moonOn = (th: number, s = 1) => D0.clone().add(v3(DR * s * Math.cos(th), 0, -DR * s * Math.sin(th)));
const LEAD = 0.26;                                                               // the bulge's lead (exaggerated)
const spinOf = (f: number) => EARTH_BASE + f * 0.03;

// ---------------------------------------------------------------- 4. THE MOON CREATES TIDES
const MD4 = v3(0.62, 0.42, -0.66).normalize();
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "mike"]); diagReset(w);
  const mp = D0.clone().addScaledVector(MD4, 3.3);
  const sun = light(w, f, D0, { sun: SUN_D, size: 6, env: 0.35, sunK: 0 });
  planets(w, f, D0, 1, mp, 0.3, { spin: EARTH_BASE + f * 0.004, tide: seg(f, 380, 400), bulge: E.inOutSine(seg(f, 395, 440)) });
  w.earth.tide.quaternion.setFromUnitVectors(v3(1, 0, 0), MD4);
  w.diag.root.visible = false;
  const a = -0.25 + 0.4 * tween(l, 0, 150, E.inOutSine), R = 6.3, eye = D0.clone().add(v3(R * Math.sin(a), 0.6, R * Math.cos(a)));
  const cam = look(P3(eye), P3(D0.clone().add(v3(0.3, 0.45, 0))), 46);
  const mk = D0.clone().add(v3(-1.45, -0.6, 1.6)); standMike(w, f, mk, 0.5, { float: true, scale: 0.42, look: D0, surprise: E.outBack(seg(f, 414, 420)) * (1 - seg(f, 450, 470)) });
  const camO = new THREE.PerspectiveCamera(); camO.position.copy(eye); camO.lookAt(D0); sunView(w, camO, sun);
  const b1 = D0.clone().addScaledVector(MD4, 1.2), b2 = D0.clone().addScaledVector(MD4, -1.2);
  return { cam, focus: D0, post: { ...SPACE_P, dof: { focus: camDist(cam), aperture: 0.06 } },
    labels: [{ at: mp, text: "MOON", color: "#5ff2ff", k: seg(f, 347, 355), dx: -40, dy: -130 }, { at: b1, text: "BULGE", color: "#7dd8ff", k: seg(f, 414, 422), dx: 130, dy: -40 }, { at: b2, text: "BULGE", color: "#7dd8ff", k: seg(f, 420, 428), dx: -30, dy: -150 }],
    pills: [TOP(l, "OCEANS PULLED INTO TWO BULGES", "#7dd8ff", 84, 9999, 28)] };
};

// ---------------------------------------------------------------- 5. EARTH ROTATES FASTER (top-down)
const diagram = (w: World, f: number, o: { tug?: number; later?: number; ghost?: number; spinK?: number; orbitK?: number; axisK?: number }) => {
  diagReset(w); w.diag.root.visible = true; const d = w.diag, th = theta(f), mp = moonOn(th);
  planets(w, f, D0, 1, mp, 0.27, { spin: spinOf(f), tide: 1, bulge: 1, tideYaw: th + LEAD });
  op(d.now, 1); d.spin.root.rotation.y = f * 0.03; op(d.spin.root, o.spinK ?? 1); op(d.ghost.root, o.ghost ?? 0);
  d.orbit.root.rotation.y = th - 0.4; op(d.orbit.root, o.orbitK ?? 1);
  lineBetween(d.axis, D0, mp); d.axis.position.sub(D0); op(d.axis, o.axisK ?? 0.8);
  const bt = D0.clone().add(v3(1.25 * Math.cos(th + LEAD), 0, -1.25 * Math.sin(th + LEAD)));
  lineBetween(d.tugLine, bt, mp); d.tugLine.position.sub(D0); op(d.tugLine, o.tug ?? 0);
  const tan = v3(-Math.sin(th), 0, -Math.cos(th)); pointArrow(d.tug, mp.clone().sub(D0).addScaledVector(tan, 0.3), tan); d.tug.root.scale.setScalar(0.85); op(d.tug.root, o.tug ?? 0);
  const ls = 1 + 0.14 * E.inOutSine(o.later ?? 0); d.later.scale.setScalar(ls / 1.14); op(d.later, Math.min(1, (o.later ?? 0) * 3));
  return { th, mp, bt, tan };
};
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "mike"]);
  const sun = light(w, f, D0, { sun: v3(0.2, 0.95, 0.25).normalize(), size: 6, env: 0.35, sunK: 0, rim: 0.6 });
  const g = diagram(w, f, { orbitK: seg(f, 530, 540), spinK: seg(f, 495, 505), axisK: 0.7 * seg(f, 560, 570) });
  const t = tween(l, 0, 150, E.inOutSine), eye = D0.clone().add(v3(0.25 - 0.3 * t, 6.2 - 0.3 * t, 3.0 + 0.5 * t)), cam = look(P3(eye), P3(D0.clone().add(v3(0.0, 0, -1.35))), 46);
  const camO = new THREE.PerspectiveCamera(); camO.position.copy(eye); camO.lookAt(D0); sunView(w, camO, sun);
  standMike(w, f, D0.clone().add(v3(1.25, 0.1, 1.35)), -0.6, { float: true, scale: 0.42, look: D0, point: D0, pointK: seg(f, 500, 512) * (1 - seg(f, 600, 615)) });
  const sp = D0.clone().add(v3(1.42 * Math.cos(f * 0.03 + 2.2), 0, -1.42 * Math.sin(f * 0.03 + 2.2)));
  const oa = D0.clone().add(v3((DR + 0.3) * Math.cos(g.th + 0.25), 0, -(DR + 0.3) * Math.sin(g.th + 0.25)));
  return { cam, focus: D0, post: { ...SPACE_P, rays: 0.1, dof: { focus: camDist(cam), aperture: 0.05 } },
    labels: [{ at: sp, text: "EARTH SPINS", color: "#5ff2ff", k: seg(f, 497, 505), dx: -100, dy: 200 }, { at: oa, text: "MOON ORBITS", color: "#ffd34a", k: seg(f, 534, 542), dx: 60, dy: -120 },
      { at: g.bt, text: "BULGE CARRIED AHEAD", color: "#7dd8ff", k: seg(f, 600, 608), dx: 120, dy: -200 }],
    pills: [TOP(l, "SAME DIRECTION · EARTH SPINS FASTER", "#5ff2ff", 29, 9999, 27)] };
};

// ---------------------------------------------------------------- 6. A GRAVITATIONAL TRANSFER
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "mike"]);
  const sun = light(w, f, D0, { sun: v3(0.2, 0.95, 0.25).normalize(), size: 6, env: 0.35, sunK: 0, rim: 0.6 });
  const g = diagram(w, f, { tug: seg(f, 658, 668), later: tween(f, 712, 745, E.linear), axisK: 0.5 });
  const t = tween(l, 0, 120, E.inOutSine), tgt = lerpV(g.bt.clone().add(v3(0, 0, 0.2)), D0.clone().add(v3(-0.1, 0, -1.6)), t);
  const eye = tgt.clone().add(v3(0.2, 3.6 + 3.0 * t, 2.4 + 1.2 * t)), cam = look(P3(eye), P3(tgt), 46);
  const camO = new THREE.PerspectiveCamera(); camO.position.copy(eye); camO.lookAt(D0); sunView(w, camO, sun);
  standMike(w, f, D0.clone().add(v3(1.3, 0.3, 0.9)), -0.5, { float: true, scale: 0.42, look: g.mp, point: g.mp, pointK: seg(f, 660, 672), joy: f > 735 });
  const tip = g.mp.clone().addScaledVector(g.tan, 1.05), lt = D0.clone().add(v3(DR * 1.14 * Math.cos(g.th - 0.55), 0, -DR * 1.14 * Math.sin(g.th - 0.55)));
  return { cam, focus: tgt, post: { ...SPACE_P, rays: 0.1, dof: { focus: camDist(cam), aperture: 0.06 } },
    labels: [{ at: g.bt, text: "LEADING BULGE", color: "#7dd8ff", k: seg(f, 637, 645) * (1 - seg(f, 700, 708)), dx: 80, dy: 200 }, { at: tip, text: "FORWARD TUG", color: "#ff8ad0", k: seg(f, 675, 683), dx: 60, dy: -150 },
      { at: lt, text: "WIDER ORBIT · EXAGGERATED", color: "#ffd34a", k: seg(f, 712, 720), dx: -260, dy: 200 }],
    pills: [TOP(l, "ANGULAR MOMENTUM TRANSFERRED", "#ff8ad0", 68, 9999, 28)] };
};

// ---------------------------------------------------------------- 7. EARTH SLOWS DOWN
const SPIN7: number[] = (() => { const a: number[] = []; let s = 0; for (let f = 750; f <= 855; f++) { a.push(s); s += 0.075 - 0.035 * sstep(790, 840, f); } return a; })();
const s7: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "mike"]); diagReset(w);
  const sun = light(w, f, D0, { sun: SUN_D, size: 6, env: 0.35, sunK: 0 });
  const sp = SPIN7[Math.min(SPIN7.length - 1, l)];
  planets(w, f, D0, 1, moonOn(theta(f)), 0.3, { spin: EARTH_BASE + sp, tilt: 0 });
  w.moon.root.visible = false;
  const d = w.diag; d.root.visible = true; for (const o of [d.now, d.later, d.axis, d.tugLine, d.orbit.root, d.tug.root]) o.visible = false;
  d.spin.root.visible = true; d.spin.root.rotation.y = sp; op(d.spin.root, 1);
  d.ghost.root.visible = true; d.ghost.root.rotation.y = l * 0.075 + 1.2; op(d.ghost.root, 0.75 * seg(f, 785, 800));
  const a = -0.5 + 0.4 * tween(l, 0, 105, E.inOutSine), R = 4.3, eye = D0.clone().add(v3(R * Math.sin(a), 2.3, R * Math.cos(a))), cam = look(P3(eye), P3(D0.clone().add(v3(0, 0.25, 0))), 46);
  standMike(w, f, D0.clone().add(v3(1.55, -1.25, 1.2)), -0.4, { float: true, scale: 0.45, look: D0 });
  const camO = new THREE.PerspectiveCamera(); camO.position.copy(eye); camO.lookAt(D0); sunView(w, camO, sun);
  const gp = D0.clone().add(v3(-1.72 * Math.sin(a), 0, -1.72 * Math.cos(a)).multiplyScalar(-1)), cp = D0.clone().add(v3(1.42 * Math.sin(a + 0.9), 0, 1.42 * Math.cos(a + 0.9)));
  return { cam, focus: D0, post: { ...SPACE_P, dof: { focus: camDist(cam), aperture: 0.06 } },
    labels: [{ at: gp, text: "EARLIER: FASTER SPIN", color: "#ffd34a", k: seg(f, 800, 808), dx: -80, dy: 200 }, { at: cp, text: "TODAY", color: "#5ff2ff", k: seg(f, 819, 827), dx: -120, dy: -220 }],
    pills: [TOP(l, "DAYS LENGTHEN BY MILLISECONDS PER CENTURY", "#ffd34a", 55, 9999, 25)] };
};

// ---------------------------------------------------------------- 8. HOW DO SCIENTISTS KNOW? (the observatory, then the reflector)
const MOON_DIR = v3(-0.4, 0.55, -0.73).normalize(), EARTH_DIR = v3(-0.42, 0.42, -0.8).normalize();
const pulses = (f: number, from: THREE.Vector3, dir: THREE.Vector3, f0: number, max: number, back = false) => { const out: { p: THREE.Vector3; s: number; k: number }[] = [];
  for (let e = 0; e < 4; e++) { const age = f - (f0 + e * 18); if (age < 0) continue;
    for (let j = 0; j < 5; j++) { const d = age * 0.24 - j * 0.22; if (d < 0 || d > max) continue; out.push({ p: from.clone().addScaledVector(dir, back ? max - d : d), s: 0.045 * (1 - j * 0.12), k: (1 - j * 0.16) * (1 - sstep(max * 0.7, max, d)) * (back ? 0.8 : 1) }); } }
  return out; };
const s8: ShotFn = (w, f, l) => {
  if (f < 935) {
    showOnly(w, ["sky", "obs", "moon", "dots"]); w.obs.root.position.copy(OB); w.obs.aim(MOON_DIR);
    const sun = light(w, f, OB.clone().add(v3(0, 1.6, 0)), { sun: MOON_DIR, key: 1.1, keyC: "#d6e2ff", size: 7, fill: 2.2, fillC: "#6a8ad8", groundC: "#1a2a40", env: 0.5, sunK: 0, starK: 1.0, rim: 1.0, warm: 2.2, warmAt: OB.clone().add(v3(1.0, 2.3, 1.9)) }); void sun;
    w.scene.updateMatrixWorld(true);
    const mouth = w.obs.mouth.getWorldPosition(v3(0, 0, 0)), moonP = mouth.clone().addScaledVector(MOON_DIR, 70);
    w.moon.root.visible = true; w.moon.root.position.copy(moonP); w.moon.root.scale.setScalar(5); w.moon.root.rotation.set(0.2, 2.6, 0);
    w.dots.set(pulses(f, mouth, MOON_DIR, 878, 14));
    const t = tween(l, 0, 80, E.inOutSine), tgt = lerpV(mouth.clone().add(v3(0, -0.6, 0)), mouth.clone().addScaledVector(MOON_DIR, 4.5), t);
    const eye = OB.clone().add(v3(2.4 - 0.4 * t, 2.0 + 0.2 * t, 5.6 - 0.3 * t)), cam = look(P3(eye), P3(tgt), 46);
    return { cam, focus: mouth, post: { ...NIGHT_P, dof: { focus: camDist(cam), aperture: 0.15 } },
      labels: [{ at: mouth, text: "TELESCOPE", color: "#ffc070", k: seg(f, 870, 878) * (1 - seg(f, 925, 932)), dx: 150, dy: 120 }, { at: mouth.clone().addScaledVector(MOON_DIR, 2.6), text: "LASER PULSES (SYMBOLIC)", color: "#7dff9a", k: seg(f, 902, 910) * (1 - seg(f, 925, 932)), dx: 140, dy: -150 }],
      pills: [TOP(l, "TIMING THE ROUND TRIP OF LIGHT", "#7dff9a", 20, 9999, 28)] };
  }
  showOnly(w, ["sky", "lunar", "earth", "dots"]); w.lunar.root.position.copy(LS);
  const sun = light(w, f, LS, { sun: v3(-0.85, 0.28, -0.2).normalize(), key: 1.1, size: 3, fill: 0.5, env: 0.3, sunK: 0, starK: 1.2 });
  w.scene.updateMatrixWorld(true);
  const face = w.lunar.face.getWorldPosition(v3(0, 0, 0)), ep = face.clone().addScaledVector(EARTH_DIR, 60);
  planets(w, f, ep, 6, v3(0, -500, 0), 0.01, { tilt: 0.4 }); w.moon.root.visible = false; sunView(w, new THREE.PerspectiveCamera(), sun); void sun;
  const L = 6, inc = pulses(f, face, EARTH_DIR, 905, L, true), out = pulses(f, face, EARTH_DIR, 905 + Math.round(L / 0.24), L).map((q) => ({ ...q, k: q.k * 0.85 }));
  w.dots.set([...inc.filter((q) => q.p.distanceTo(face) > 0.05), ...out]);
  const t = tween(f, 935, 1005, E.inOutSine), eye = LS.clone().add(v3(1.35 - 0.3 * t, lunarH(1.3, 1.6) + 0.5 + 0.1 * t, 1.6 - 0.15 * t)), cam = look(P3(eye), P3(face.clone().add(v3(-0.1, 0.12 + 0.1 * t, 0))), 46);
  void hillH;
  return { cam, focus: face, post: { ...SPACE_P, rays: 0.2, dof: { focus: camDist(cam), aperture: 0.2 } },
    labels: [{ at: face, text: "REFLECTOR ON THE MOON", color: "#ffd34a", k: seg(f, 944, 952), dx: 40, dy: -300 }],
    pills: [TOP(l, "LEFT BY APOLLO-ERA MISSIONS", "#ffd34a", 109, 9999, 28)] };
};

// ---------------------------------------------------------------- 9. DECADES OF MEASUREMENTS (the hologram graph in the station)
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "station", "mike", "graph"]); const sun = light(w, f, v3(0.6, 1, 0.3), { sun: SUN_ST, size: 4.5, fill: 1.5, env: 0.7, warm: 9 });
  w.station.set(f, sun, 0.7, seg(l, 2, 12)); planets(w, f, E1, 2.7, M1, 0.75, { tilt: 0.35 }); orbitThrough(w, E1, M1, v3(0, 1.6, 4), 0.5);
  const pad = w.station.pad.position, G0 = pad.clone().add(v3(-GRAPH.W / 2 * 0.95, 0.95, 0));
  w.graph.root.visible = true; w.graph.root.position.copy(G0); w.graph.root.rotation.set(0, 0.1, 0); w.graph.set(tween(f, 1012, 1068, E.inOutSine), seg(f, 1068, 1082), E.outBack(seg(l, 0, 10)));
  w.scene.updateMatrixWorld(true);
  const gp = (x: number, y: number) => w.graph.root.localToWorld(v3(x * GRAPH.W, y * GRAPH.H, 0));
  standMike(w, f, v3(-0.1, 0, 0.9), 0.8, { look: gp(tween(f, 1012, 1068, E.inOutSine), 0.4), point: gp(0.5, 0.4), pointK: seg(f, 1042, 1052) * (1 - seg(f, 1085, 1094)) });
  const t = tween(l, 0, 90, E.inOutSine), tgt = lerpV(gp(0.4, 0.45), gp(0.62, 0.45), t), cam = look(P3(tgt.clone().add(v3(-0.4 + 0.3 * t, -0.05, 4.0))), P3(tgt.clone().add(v3(-0.2, -0.32, 0))), 46);
  void graphY;
  return { cam, focus: tgt, post: { ...STATION_P, bloom: 0.65, dof: { focus: camDist(cam), aperture: 0.22 } },
    labels: [{ at: gp(1, 0), text: "TIME →", color: "#7dffd2", k: seg(f, 1010, 1018), dx: -40, dy: 110 }, { at: gp(0, 1), text: "AVERAGE DISTANCE ↑", color: "#7dffd2", k: seg(f, 1012, 1020), dx: 120, dy: -80 },
      { at: gp(0.85, 0.22), text: "SLOW DRIFT", color: "#ffd34a", k: seg(f, 1077, 1085), dx: -40, dy: 200 }],
    pills: [TOP(l, "PRECISE TO A FEW MILLIMETRES", "#7dffd2", 23, 9999, 28)] };
};

// ---------------------------------------------------------------- 10. OUR CHANGING COSMIC NEIGHBOUR (pull back from the window)
const E10 = v3(-3.2, 1.4, -26), M10 = v3(2.6, 4.2, -19);
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["sky", "station", "mike"]); const sun = light(w, f, v3(0.4, 1, -0.6), { sun: SUN_END, size: 4.5, fill: 1.5, env: 0.7, sunK: 0, warm: 8 });
  w.station.set(f, sun, 0, 0); planets(w, f, E10, 3.0, M10, 0.85, { tilt: 0.35, spin: EARTH_BASE + 0.5 + f * 0.0012 });
  const t = tween(l, 0, 225, E.inOutCubic), eye = lerpV(v3(0.0, 1.95, -1.4), v3(0.45, 1.5, 5.6), t), cam = look(P3(eye), P3(lerpV(v3(-0.2, 2.15, -12), v3(0.2, 1.75, -2.2), t)), 46);
  orbitThrough(w, E10, M10, eye, 0.6 * seg(l, 20, 40));
  standMike(w, f, v3(1.3, LEDGE, -1.3), -0.5, { look: f < 1185 ? M10 : v3(...cam.pos), wave: seg(f, 1189, 1197) * (1 - seg(f, 1300, 1315)), l, joy: f > 1195 });
  return { cam, focus: v3(1.3, 1.0, -1.3), post: { ...STATION_P, rays: 0.25, dof: { focus: Math.max(1, camDist(cam) * (0.3 + 0.7 * t) - 1), aperture: 0.12 } },
    pills: [TOP(l, "ON AVERAGE ~384,400 KM AWAY", "#5ff2ff", 47, 9999, 30)] };
};

// ---------------------------------------------------------------- the shot wrapper
type View = { cam: CamState; focus: THREE.Vector3; post: PostOpts };
type Out = View & { labels?: Label[]; pills?: Pill[] };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "driftWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "driftCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.02, 300));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const o of [w.earth.root, w.moon.root, w.miniMoon.root, w.ruler.root, w.finger.root, w.graph.root]) o.position.set(0, -200, 0);
  w.station.root.position.set(0, 0, 0); w.obs.root.position.copy(OB); w.lunar.root.position.copy(LS);
  diagReset(w); w.dots.set([]); w.ruler.set(0); w.finger.set(0); w.graph.set(0, 0, 1); w.earth.set({ f, spin: 0 }); w.station.set(f, SUN_ST, 0, 0);
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.near = 0.02; cam.far = 300;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  w.scene.updateMatrixWorld(true);
  drawPost(ctx, env, w.scene, cam, { ...out.post, sun: cam.position.clone().add(w.sky.u.uSun.value.clone().multiplyScalar(150)) });
  const labCam = cam.clone(); labCam.updateMatrixWorld(true);
  labels(ctx, env, labCam, (out.labels ?? []).filter((x) => x.text));
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, labCam, env);
};
void sstep; void TAU; void hash; void WIN;

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = driftScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 52, kind: "chime", variant: "sparkle", label: "drifting away" },
  { frame: 160, kind: "chime", variant: "glint", label: "the span grows" },
  { frame: 292, kind: "pop", label: "fingernails" },
  { frame: 400, kind: "whoosh", variant: "soft", label: "the ocean shell" },
  { frame: 500, kind: "pop", label: "spin arrow" },
  { frame: 600, kind: "chime", variant: "glint", label: "bulge ahead" },
  { frame: 676, kind: "whoosh", variant: "soft", label: "forward tug" },
  { frame: 713, kind: "chime", variant: "sparkle", label: "wider orbit" },
  { frame: 880, kind: "pop", label: "pulse out" },
  { frame: 944, kind: "chime", variant: "glint", label: "reflector" },
  { frame: 1078, kind: "chime", variant: "sparkle", label: "the drift" },
  { frame: 1160, kind: "pop", label: "soon" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const drift: Film = {
  meta: { title: "The Moon Is Slowly Moving Away From Earth!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 75,
    score: { tempo: BPM, form: "wonder rate nails tides spin transfer slow laser decades finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
