// MOONQUAKES?! A ~43 s vertical (9:16) 3D cartoon explainer, narrated.
//
// Story in three sentences:
//   Setup:          Mike stands on the grey lunar plain beside a little lander when the pebbles at his feet tremble:
//                   the Moon has quakes of its own.
//   Transformation: Apollo astronauts left seismometers that recorded thousands of vibrations (1969-1977); Earth's
//                   gravity stretches the Moon and helps trigger deep moonquakes; the Moon cools and shrinks, faults
//                   slip and make shallow moonquakes, some shaking for more than ten minutes.
//   Payoff:         engineers can design safer homes for future explorers; Mike waves from a ridge under an Earthrise:
//                   the Moon is not as quiet as it looks.
// The token: the gold-foil seismometer, placed in shot 3, modelled in the exhibit (4), tracing in 8, beside Mike in 10.
//
// Honesty: the hologram, the cutaway Moon, the tidal stretch (exaggerated), the fault blocks and the habitat are
// illustrations (pills say so); the astronaut is stylised and anonymous. No sound is shown travelling through space:
// the music and the few soft effects are non-diegetic, and every seismic wave travels through rock.
//
// Clock: the narration (Kokoro, voice af_heart; films/moon/narration.json, baked in moonVoice.ts) is measured first;
// every cut sits on the 100 bpm grid (a beat = 18 frames) just before its line, and each event lands on the word that
// names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./moonVoice";
import { moonScore } from "./moonScore";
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
import { buildWorld, showOnly, groundY, setPebbles, setDust, type World, type Name } from "./moonWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 100;
const T = VOICE.timing;
const N = 1296;                                                              // 18 bars: the voice (1257) up to the bar
const CUTS = [0, 108, 198, 324, 450, 594, 702, 846, 954, 1098, N];           // each just before its line, on the grid
const TITLES = ["MOONQUAKES?!", "THE MOON SHAKES", "APOLLO DISCOVERY", "THOUSANDS OF SIGNALS", "GRAVITY AT WORK", "THE MOON IS SHRINKING", "FAULTS CAN SLIP", "OVER 10 MINUTES!", "FUTURE MOON BASES", "THE MOON IS ACTIVE!"];
const TITLE_ACCENT = ["#ffd34a", "#7fe7ff", "#ffc24a", "#5fe39a", "#8fd0ff", "#ff9a6a", "#ffb347", "#ffd34a", "#7fe7ff", "#5fe39a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const ROOM: Sky = { top: "#141a2c", mid: "#1a2236", low: "#141a28" };
const sky = (ctx: Ctx, env: Env, o: Sky = {}) => {
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, env.H); g.addColorStop(0, o.top ?? "#010207"); g.addColorStop(0.55, o.mid ?? "#04060e"); g.addColorStop(1, o.low ?? "#0a0d18");
  ctx.fillStyle = g; ctx.fillRect(0, 0, env.W, env.H);
  ctx.restore();
};
const title = (ctx: Ctx, env: Env, i: number, local: number) => {
  const t = local - 3; if (t < 0) return;
  const k = E.outBack(seg(t, 0, 10)), wob = Math.sin(t / 9) * 0.012, text = TITLES[i], maxW = env.W * 0.76;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.font = FONT(100, 800);
  let lines = [text];
  if (ctx.measureText(text).width > maxW && text.includes(" ")) {
    let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j;
    lines = [text.slice(0, best).trim(), text.slice(best).trim()];
  }
  let px = 100; ctx.font = FONT(px, 800);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); if (widest > maxW) { px = Math.floor((px * maxW) / widest); ctx.font = FONT(px, 800); }
  const lh = px * 1.08, cx = env.W * 0.45, cy = env.H * 0.14 - ((lines.length - 1) * lh) / 2;
  ctx.translate(cx, cy); ctx.rotate(-0.03 + wob); ctx.scale(k, k);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  lines.forEach((l, j) => {
    const y = j * lh;
    ctx.fillStyle = "rgba(0,0,10,0.6)"; ctx.fillText(l, 5, y + 9);
    ctx.lineWidth = px * 0.2; ctx.strokeStyle = "#141a3a"; ctx.strokeText(l, 0, y);
    const g = ctx.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#ffffff"); g.addColorStop(0.56, TITLE_ACCENT[i]); g.addColorStop(1, TITLE_ACCENT[i]);
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
  probeRect(ctx, env, -w / 2 - px * 0.1, -px * 0.6, w + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text");
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(10,14,36,0.8)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(10,14,40,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const TOP = (l: number, text: string, color: string, a = 6, b = 9999): Pill => ({ x: 0.5, y: 0.255, text, color, k: seg(l, a, a + 8) * (1 - seg(l, b, b + 6)), px: 32 });

const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 97; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const on = (x: number, z: number): V3 => [x, groundY(x, z), z];

type MikeOpts = { at: V3; yaw?: number; arms?: Record<string, LimbPose>; look?: THREE.Vector3; lift?: number; tilt?: number; lean?: number; squash?: number; joy?: boolean; surprise?: number; float?: boolean; scale?: number; helmet?: boolean };
const poseMike = (w: World, f: number, o: MikeOpts) => {
  w.mike.rig.root.visible = true; w.helmet.root.visible = o.helmet ?? true;
  w.mike.rig.root.scale.setScalar(o.scale ?? 1); w.mike.rig.root.updateMatrixWorld(true);
  const m = w.mike, bob = o.float ? Math.sin(f / 19) * 0.045 : 0, breathe = Math.sin(f / 22) * 0.012;
  const p: Pose = { at: [o.at[0], o.at[1] + bob, o.at[2]], yaw: o.yaw ?? 0, lift: (o.lift ?? 0) + breathe, tilt: (o.tilt ?? 0) + (o.float ? Math.sin(f / 27) * 0.04 : 0), lean: o.lean ?? 0, squash: o.squash ?? 0,
    arms: o.arms ?? {}, flags: { blink: o.joy ? 0 : blinkAt(f, 1), joy: !!o.joy, antenna: Math.sin(f / 7) * 0.12 + (o.lift ?? 0) * 1.2, hat: false, glow: 0.5 + 0.5 * Math.sin(f / 5) } };
  if (o.look) p.look = { target: o.look, amount: 0.8 };
  pose(m.rig, p);
  const s = 1 + 0.4 * (o.surprise ?? 0); m.eyeL.scale.multiplyScalar(s); m.eyeR.scale.multiplyScalar(s);
  m.shadow.visible = !o.float; m.shadow.position.y = 0.006 - (o.lift ?? 0) - breathe;
  m.rig.root.updateMatrixWorld(true);
};
const yawTo = (from: V3, to: THREE.Vector3) => Math.atan2(to.x - from[0], to.z - from[2]);
const ballAt = (f: number, at: V3, float = false, scale = 1) => v3(at[0], at[1] + (float ? Math.sin(f / 19) * 0.045 : 0) + 0.52 * scale, at[2]);
const handOf = (w: World, side: "left" | "right") => { const v = new THREE.Vector3(); w.mike.rig.limbs[`arms.${side}`].end.getWorldPosition(v); return v; };
const reach = (from: THREE.Vector3, to: THREE.Vector3, d = 0.55) => from.clone().add(to.clone().sub(from).normalize().multiplyScalar(d));
const wave = (ball: THREE.Vector3, l: number, scale = 1) => ball.clone().add(v3((0.3 + 0.07 * Math.sin(l / 3)) * scale, 0.35 * scale, 0.15 * scale));
const lightAt = (w: World, focus: THREE.Vector3, o: { key?: number; rimA?: number; rimB?: number; fill?: number; from?: THREE.Vector3 } = {}) => {
  w.key.position.copy(o.from ?? focus.clone().add(v3(5, 4, 4))); w.key.target.position.copy(focus); w.key.intensity = 2.1 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-6, 3, -6)); w.rimA.target.position.copy(focus); w.rimA.intensity = 2.0 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(6, 2, -6)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.0 * (o.rimB ?? 1);
  w.fill.intensity = 0.55 * (o.fill ?? 1);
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
const earthAt = (w: World, f: number, at: THREE.Vector3, scale: number) => { const e = w.props.earth; e.visible = true; e.position.copy(at); e.scale.setScalar(scale); e.rotation.set(0.35, 2.2 + f * 0.0015, 0.1); };
const podAt = (w: World, f: number, at: V3, scale = 1) => { const p = w.props.pod; p.visible = true; p.scale.setScalar(scale); p.position.set(at[0], at[1] + Math.sin(f / 19) * 0.045, at[2]); p.rotation.set(0, 0.3, Math.sin(f / 27) * 0.04); };
const platformAt = (w: World, f: number, at: V3, scale = 1) => { const p = w.props.platform; p.visible = true; p.scale.setScalar(scale); p.position.set(at[0], at[1] + Math.sin(f / 19) * 0.045, at[2]); p.rotation.set(0, 0, Math.sin(f / 27) * 0.03); };
/** expanding rings: each starts at a frame, grows at `speed` per frame, fades by `life` frames */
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
const seismoLamp = (w: World, f: number, k = 1) => { const s = 0.7 + 0.6 * k * Math.max(0, Math.sin(f / 4)); w.seismo.lamp.scale.setScalar(s); };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; shake?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const PLAIN: Name[] = ["mike", "helmet", "ground", "rocks", "stars", "earth"];
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "moonWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "moonCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 300));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, PLAIN);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const P = w.props;
  for (const o of [w.holo.root, w.astro.root, w.seismo.root, w.console.root, w.cut.root, w.fault.root, w.watch.root, w.recorder.root, w.habitat, w.shaker.root, P.lander.root, P.pod, P.platform, P.earth]) { o.position.set(0, -300, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
  w.astro.upper.rotation.set(0, 0, 0); for (const g of [w.astro.armL, w.astro.armR, w.astro.legL, w.astro.legR]) g.rotation.set(0, 0, 0);
  w.cut.root.scale.set(1, 1, 1); w.cut.arrows.forEach((a) => { a.visible = false; }); w.cut.dots.forEach((d) => { (d.material as THREE.MeshBasicMaterial).opacity = 0; });
  for (const m of w.cut.faceMats) { m.uniforms.uCool.value = 0; m.uniforms.uPulse.value = 0; m.uniforms.uStress.value = 0; m.uniforms.uT.value = f; }
  for (const m of [w.cut.pulse.material, (w.cut.pulse.children[0] as THREE.Mesh).material] as THREE.MeshBasicMaterial[]) m.opacity = 0;
  w.fault.hanging.position.set(0, 0, 0); (w.fault.glow.material as THREE.MeshBasicMaterial).opacity = 0;
  w.watch.hand.rotation.set(0, 0, 0); w.watch.sub.rotation.set(0, 0, 0); w.watch.arcMat.uniforms.uA.value = 0; w.watch.arcMat.uniforms.uHot.value = 0;
  w.shaker.plate.position.set(0, 0.4, 0); w.shaker.plate.rotation.set(0, 0, 0);
  w.seismo.lamp.scale.setScalar(1);
  w.holo.mat.uniforms.uT.value = f; w.holo.mat.uniforms.uF1.value = -1; w.holo.mat.uniforms.uF2.value = -1; w.holo.globe.rotation.set(0, 0, 0);
  for (const m of w.console.screens) { m.uniforms.uT.value = f * 0.025; m.uniforms.uK.value = 0.2; }
  setPebbles(w.ground, f, 0, -300, 0.1, 0, 0); setDust(w.ground, v3(0, -300, 0), 0.1, 0, 0);
  for (const m of P.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  w.stars.rotation.set(0, 0, 0);
  const out = fn(w, f, local, cam, len);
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
  if (out.pills) pills(ctx, env, out.pills);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// 1 · MOONQUAKES?! Mike, in his bubble helmet, stands on the grey cratered plain beside a small lander, Earth hanging
// in the black sky. On "shaking" the pebbles at his feet tremble and hop; Mike looks down, surprised. Slow push in.
const M1 = on(0.35, 0.55);
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...PLAIN, "lander", "pebbles", "dust", "rings"]);
  const ld = w.props.lander.root; ld.position.set(...on(-1.7, -1.6)); ld.rotation.y = 0.55; ld.scale.setScalar(0.9);
  earthAt(w, f, v3(2.4, 9.2, -32), 2.4);
  const shake = seg(l, AT(86, 0), AT(92, 0));
  setPebbles(w.ground, f, M1[0] - 0.1, M1[2] + 0.2, 1.7, shake, 70);
  setDust(w.ground, v3(M1[0], M1[1], M1[2] + 0.1), 0.7, shake * 0.8, l - AT(88, 0));
  ringsAt(w, l, { at: v3(M1[0], M1[1] + 0.02, M1[2]), starts: [AT(88, 0), AT(88, 0) + 7, AT(88, 0) + 14], speed: 0.07, life: 22, color: "#bfe8ff", opacity: 0.4 });
  const earthP = w.props.earth.position, feet = v3(M1[0] + 0.2, M1[1], M1[2] + 0.5), camP = v3(0.2, 1.2, 4.4);
  const surprise = seg(l, AT(89, 0), AT(89, 0) + 6);
  poseMike(w, f, { at: M1, yaw: l < 40 ? 0.35 : 0.2, look: l < 34 ? earthP : l < AT(88, 0) ? camP : feet, joy: l > 8 && l < 34, surprise, lift: 0.05 * surprise * Math.abs(Math.sin(l / 2)),
    arms: { left: { target: ballAt(f, M1).add(v3(-0.38, 0.15 + 0.08 * surprise, 0.15)), weight: surprise }, right: { target: ballAt(f, M1).add(v3(0.38, 0.15 + 0.08 * surprise, 0.15)), weight: surprise } } });
  lightAt(w, v3(0, 0.5, 0), { from: v3(6, 4.5, 3), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.25, 1.2 - 0.1 * t, 4.6 - 0.8 * t], [-0.15, 0.85, -0.4], 46), shake: shake * 0.8, pills: [TOP(l, "ON THE MOON", "#ffd34a", 8, 70)] };
};

// 2 · THE MOON SHAKES. Mike unfolds a miniature holographic Moon above his hands; on "quakes" golden ripples run over
// the globe from an epicentre, again on "moonquakes", with a pulse inside. Waves in rock, not in space. Gentle orbit.
const M2 = on(-0.55, 0.25), EPI = v3(0.25, 0.45, 0.86).normalize();
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...PLAIN, "lander", "holo", "sparkles"]);
  const ld = w.props.lander.root; ld.position.set(...on(-2.4, -3.2)); ld.rotation.y = 0.7; ld.scale.setScalar(0.9);
  earthAt(w, f, v3(-6.5, 5.5, -30), 2.2);
  const open = tween(l, 4, 22, E.outBack), H = w.holo, R = 0.42, c = v3(0.5, M2[1] + 1.12, 0.35);
  H.root.position.copy(c); H.root.scale.setScalar(Math.max(0.001, R * open)); H.globe.rotation.y = -0.6 + f * 0.006;
  const u = H.mat.uniforms; u.uEpi.value.copy(EPI); u.uA.value = Math.min(1, open);
  u.uF1.value = l < AT(150, 1) ? -1 : (l - AT(150, 1)) * 0.075; u.uF2.value = l < AT(174, 1) ? -1 : (l - AT(174, 1)) * 0.075;
  H.core.position.copy(EPI).applyEuler(H.globe.rotation).multiplyScalar(0.5);
  const pk = Math.max(Math.exp(-Math.max(0, l - AT(150, 1)) / 8) * (l >= AT(150, 1) ? 1 : 0), Math.exp(-Math.max(0, l - AT(174, 1)) / 8) * (l >= AT(174, 1) ? 1 : 0));
  H.core.scale.setScalar(0.4 + 1.2 * pk); (H.core.material as THREE.MeshBasicMaterial).opacity = 0.3 + 0.7 * pk;
  const ball = ballAt(f, M2, false, 0.85), hand = reach(ball, c, 0.42).add(v3(0, -0.05, 0.05));
  // the projector beam: from Mike's hand up to the globe's base ring
  const baseP = c.clone().add(v3(0, -1.25 * R * open, 0)), d = baseP.clone().sub(hand);
  H.beam.position.copy(H.root.worldToLocal(hand.clone().add(baseP).multiplyScalar(0.5)));
  H.beam.scale.set(0.5, d.length() / Math.max(0.001, R * open), 0.5); H.beam.quaternion.setFromUnitVectors(v3(0, -1, 0), d.clone().normalize().negate());
  (H.beam.material as THREE.MeshBasicMaterial).opacity = 0.14 * Math.min(1, open);
  poseMike(w, f, { at: M2, scale: 0.85, yaw: 0.55, look: c, joy: l > 24 && l < AT(150, 1), surprise: 0.5 * seg(l, AT(150, 1), AT(150, 1) + 6),
    arms: { right: { target: hand, weight: tween(l, 0, 8, E.outBack) }, left: { target: ball.clone().add(v3(-0.1, 0.2, 0.42)), weight: tween(l, 2, 10, E.outBack) } } });
  if (l < 24) sparkle(w, f, c, 0.45, 8, 3, 0.4 * (1 - seg(l, 18, 24)));
  lightAt(w, v3(0, 0.6, 0), { from: v3(6, 4.5, 3), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine), a = 0.28 - 0.32 * t, Rr = 3.9;
  const epiW = H.globe.localToWorld(EPI.clone());
  return { cam: look([Math.sin(a) * Rr - 0.05, 1.2, Math.cos(a) * Rr + 0.3], [0.0, M2[1] + 0.85, 0.25], 46), labels: [
    { at: epiW, text: "MOONQUAKE", color: "#ffd34a", k: seg(l, AT(150, 1) + 2, AT(150, 1) + 10), dx: 40, dy: -200 },
  ], pills: [TOP(l, "WAVES THROUGH ROCK · ILLUSTRATION", "#7fe7ff", 26)] };
};

// 3 · APOLLO DISCOVERY. A stylised, anonymous astronaut sets a gold-foil seismometer on the dust (on "left
// instruments"); the lunar module stands behind; on "measure" its lamp blinks and rings spread. Mike watches. Low track.
const A3 = on(0.42, -0.35), S3 = on(0.32, 0.38), M3 = on(-0.95, -0.15);
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...PLAIN, "lander", "astro", "seismo", "pebbles", "rings", "sparkles"]);
  const ld = w.props.lander.root; ld.position.set(...on(-0.7, -3.4)); ld.rotation.y = 0.45; ld.scale.setScalar(1.05);
  earthAt(w, f, v3(-4.5, 9.0, -34), 2.2);
  setPebbles(w.ground, f, 0, 0.2, 2.4, 0, 60);
  const a = w.astro, lean = tween(l, AT(243, 2), AT(262, 2), E.inOutSine) * (1 - tween(l, AT(275, 2), AT(290, 2), E.inOutSine));
  a.root.position.set(...A3); a.root.rotation.y = -0.25; a.root.position.y += Math.abs(Math.sin(l / 9)) * 0.01 * (1 - lean);
  a.upper.rotation.x = 0.55 * lean; a.root.position.y -= 0.1 * lean;
  a.legL.rotation.x = -0.25 * lean; a.legR.rotation.x = 0.15 * lean;
  const hold = 1 - seg(l, AT(268, 2), AT(276, 2));
  a.armL.rotation.set(-0.65 - 0.35 * lean * hold - 0.0, 0, -0.25 * hold); a.armR.rotation.set(-0.65 - 0.35 * lean * hold, 0, 0.25 * hold);
  if (hold < 1) { a.armL.rotation.x = -0.2 - 0.4 * hold; a.armR.rotation.x = -0.2 - 0.4 * hold; a.armL.rotation.z = -0.12; a.armR.rotation.z = 0.12; }
  a.root.updateMatrixWorld(true);
  const gL = a.armL.localToWorld(v3(0, -0.62, 0)), gR = a.armR.localToWorld(v3(0, -0.62, 0)), between = gL.clone().lerp(gR, 0.5).add(v3(0, -0.2, 0));
  const down = tween(l, AT(250, 2), AT(272, 2), E.inOutSine), sp = between.clone().lerp(v3(...S3), down);
  const sm = w.seismo; sm.root.position.copy(l < AT(272, 2) ? sp : v3(...S3)); sm.root.rotation.y = 0.3; sm.root.scale.setScalar(0.75);
  sm.skirt.scale.setScalar(0.3 + 0.7 * seg(l, AT(268, 2), AT(282, 2)));
  const meas = seg(l, AT(299, 2), AT(299, 2) + 4); seismoLamp(w, f, meas);
  ringsAt(w, l, { at: v3(S3[0], S3[1] + 0.03, S3[2]), starts: [AT(299, 2), AT(299, 2) + 8, AT(299, 2) + 16], speed: 0.04, life: 24, opacity: 0.55 });
  if (l > AT(299, 2)) sparkle(w, f, v3(S3[0], S3[1] + 0.35, S3[2]), 0.25, 6, 5, 0.35);
  const smTop = wp(sm.root).add(v3(0, 0.3, 0));
  poseMike(w, f, { at: M3, scale: 0.8, yaw: 0.5 * yawTo(M3, smTop) + 0.2, look: l < AT(250, 2) ? wp(a.upper).add(v3(0, 0.8, 0)) : smTop, surprise: 0.3 * meas,
    joy: l > AT(299, 2) + 6 });
  lightAt(w, v3(0, 0.8, 0), { from: v3(6, 5, 4), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.5 + 0.8 * t, 0.62, 3.9 - 0.2 * t], [-0.1 + 0.25 * t, 0.85, -0.3], 46), labels: [
    { at: wp(a.upper).add(v3(0, 0.85, 0)), text: "ASTRONAUT", color: "#ffffff", k: seg(l, AT(225, 2), AT(225, 2) + 8) * (1 - seg(l, AT(250, 2), AT(255, 2))), dx: 120, dy: -150 },
    { at: smTop, text: "SEISMOMETER", color: "#ffc24a", k: seg(l, AT(271, 2), AT(271, 2) + 8), dx: 90, dy: -230 },
  ], pills: [TOP(l, "APOLLO · 1969–1972", "#ffc24a", 6)] };
};

// 4 · THOUSANDS OF SIGNALS. A retro mission-control exhibit: three CRT screens with glowing traces that come alive on
// "recorded" and burst on "thousands"; a model seismometer on the desk; Mike watches from a hover disc. Dolly across.
const M4: V3 = [1.05, 0.62, 1.25];
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "console", "platform", "sparkles"]);
  const C = w.console; C.root.position.set(0, 0, 0);
  const k = 0.15 + 0.35 * seg(l, AT(338, 3), AT(338, 3) + 8) + 0.5 * seg(l, AT(352, 3), AT(352, 3) + 10);
  C.screens.forEach((m, i) => { m.uniforms.uT.value = f * 0.03 + i * 1.7; m.uniforms.uK.value = k * (0.85 + 0.15 * Math.sin(f / 9 + i)); });
  C.lamps.forEach((lp, i) => lp.scale.setScalar(Math.sin(f / 5 + i * 1.9) > 0.2 - 0.6 * k ? 1 : 0.35));
  C.mini.lamp.scale.setScalar(0.7 + 0.6 * Math.max(0, Math.sin(f / 4)));
  platformAt(w, f, [M4[0], M4[1] - 0.06, M4[2]], 0.75);
  const scr = v3(0, 1.26, 0), look4 = l < AT(377, 3) ? scr : v3(-0.92 + 0.92 * (Math.floor(l / 20) % 3), 1.26, 0);
  poseMike(w, f, { at: M4, scale: 0.8, float: true, yaw: -0.5, look: look4, surprise: 0.45 * seg(l, AT(352, 3), AT(352, 3) + 6) * (1 - seg(l, 70, 80)), joy: l > 80,
    arms: { left: { target: reach(ballAt(f, M4, true, 0.8), scr, 0.4), weight: tween(l, AT(352, 3), AT(352, 3) + 8, E.outBack) * (1 - tween(l, 70, 80, E.inOutSine)) } } });
  if (l > AT(352, 3)) sparkle(w, f, v3(0, 1.5, 0.1), 1.1, 10, 7, 0.35);
  lightAt(w, v3(0, 1.0, 0), { from: v3(2.5, 5, 5), key: 0.75, rimA: 0.9, rimB: 0.8, fill: 1.1 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.9 + 1.5 * t, 1.45, 3.7 - 0.2 * t], [-0.35 + 1.0 * t, 1.05, -0.1], 46), bg: ROOM, vig: 0.34, labels: [
    { at: wp(C.mini.root).add(v3(0, 0.12, 0)), text: "SEISMOMETER MODEL", color: "#ffc24a", k: seg(l, 8, 16) * (1 - seg(l, AT(352, 3) - 4, AT(352, 3))), dx: -280, dy: -290 },
  ], pills: [TOP(l, "RETRO EXHIBIT", "#5fe39a", 4, AT(352, 3) - 4), { x: 0.5, y: 0.255, text: "THOUSANDS OF EVENTS", color: "#5fe39a", k: seg(l, AT(352, 3), AT(352, 3) + 8) * (1 - seg(l, AT(408, 3) - 6, AT(408, 3))), px: 34 },
    { x: 0.5, y: 0.255, text: "RECORDED 1969–1977", color: "#ffc24a", k: seg(l, AT(408, 3), AT(408, 3) + 8), px: 34 }] };
};

// 5 · GRAVITY AT WORK. In space: the Moon, a quarter cut away to show its layers, beside a distant Earth (not to
// scale). Dots of pull stream from Earth; on "stretches" the Moon bulges toward it (exaggerated); on "deep moonquakes"
// a pulse flares deep inside. Mike points from his pod. Curved flyby.
const C5 = v3(0.55, 1.3, 0), E5 = v3(-1.55, 1.8, -1.2), M5: V3 = [1.0, 0.0, 1.5];
const PP: [number, number] = [-0.42, -0.08];
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "stars", "earth", "cut", "pod", "sparkles"]);
  earthAt(w, f, E5, 0.48);
  const c = w.cut, k = tween(l, AT(477, 4), AT(477, 4) + 20, E.inOutSine);
  c.root.position.copy(C5); c.root.rotation.set(0.12, -0.2, 0); c.root.scale.set(1 + 0.16 * k, 1 - 0.05 * k, 1 - 0.05 * k); c.root.updateMatrixWorld(true);
  const pull = seg(l, AT(466, 4), AT(466, 4) + 8);
  c.dots.forEach((d, i) => { const u = ((l * 0.014 + i / c.dots.length) % 1), p = E5.clone().lerp(C5, 0.12 + 0.7 * u); d.position.copy(c.root.worldToLocal(p)); d.scale.setScalar(0.8 + 0.4 * Math.sin(u * Math.PI));
    (d.material as THREE.MeshBasicMaterial).opacity = 0.75 * pull * Math.sin(u * Math.PI); });
  const p1 = l - AT(549, 4), p2 = l - AT(549, 4) - 18, pulse = (p: number) => (p < 0 ? 0 : Math.exp(-p / 14));
  for (const m of c.faceMats) m.uniforms.uPP.value.set(...PP);
  const pu = c.faceMats[0].uniforms; pu.uPulse.value = Math.max(pulse(p1), pulse(p2)); pu.uPR.value = (p2 >= 0 ? p2 : Math.max(0, p1)) * 0.012;
  c.pulse.position.copy(v3(PP[0], PP[1], 0.02).applyQuaternion(c.body.quaternion));
  (c.pulse.material as THREE.MeshBasicMaterial).opacity = 0.9 * pu.uPulse.value; ((c.pulse.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 * pu.uPulse.value;
  const deep = wp(c.pulse);
  podAt(w, f, M5, 0.62);
  const ball = ballAt(f, [M5[0], M5[1] + 0.04, M5[2]], true, 0.55);
  poseMike(w, f, { at: [M5[0], M5[1] + 0.04, M5[2]], scale: 0.55, float: true, yaw: 0.5 * yawTo(M5, C5) + 0.3, look: l < AT(549, 4) ? C5 : deep,
    surprise: 0.4 * seg(l, AT(549, 4), AT(549, 4) + 6),
    arms: { left: { target: reach(ball, l < AT(530, 4) ? E5 : deep, 0.32), weight: tween(l, AT(454, 4), AT(454, 4) + 10, E.outBack) } } });
  if (l > AT(549, 4)) sparkle(w, f, deep, 0.2, 6, 9, 0.3);
  w.stars.rotation.y = f * 0.0004;
  lightAt(w, C5, { from: C5.clone().add(v3(5, 3, 5)), rimA: 1.3 });
  const t = tween(l, 0, len, E.inOutSine), a = 0.22 - 0.36 * t, R = 5.6;
  return { cam: look([Math.sin(a) * R + 0.1, 1.55, Math.cos(a) * R], [0.05, 1.18, 0], 46), labels: [
    { at: E5, text: "EARTH", color: "#8fd0ff", k: seg(l, AT(454, 4), AT(454, 4) + 8) * (1 - seg(l, AT(530, 4), AT(536, 4))), dx: 40, dy: -190 },
    { at: C5.clone().add(v3(-0.9, 0.55, 0.3)), text: "TIDAL STRETCH", color: "#9fe8ff", k: seg(l, AT(490, 4), AT(490, 4) + 8) * (1 - seg(l, AT(545, 4), AT(549, 4))), dx: -20, dy: -240 },
    { at: deep, text: "DEEP MOONQUAKE", color: "#ffd34a", k: seg(l, AT(549, 4) + 2, AT(549, 4) + 10), dx: 60, dy: -330 },
  ], pills: [TOP(l, "EXAGGERATED · NOT TO SCALE", "#9fe8ff", AT(477, 4))] };
};

// 6 · THE MOON IS SHRINKING. The cutaway Moon, close: its warm interior cools (on "cools"), the globe shrinks a little
// with arrows closing in (on "shrinks"), the crust lights with stress (on "stresses"). Mike on a hover platform. Zoom.
const C6 = v3(0, 1.25, 0), M6: V3 = [1.3, 0.2, 0.9];
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "stars", "cut", "platform", "sparkles"]);
  const c = w.cut, cool = tween(l, AT(621, 5), AT(621, 5) + 26, E.inOutSine), shrink = tween(l, AT(641, 5), AT(641, 5) + 20, E.inOutSine), stress = tween(l, AT(666, 5), AT(666, 5) + 10, E.inOutSine);
  c.root.position.copy(C6); c.root.rotation.set(0.1, -0.15, 0); c.root.scale.setScalar(1 - 0.07 * shrink); c.root.updateMatrixWorld(true);
  for (const m of c.faceMats) { m.uniforms.uCool.value = cool; m.uniforms.uStress.value = stress * (0.8 + 0.2 * Math.sin(f / 4)); }
  c.arrows.forEach((ar, i) => { const a = (i / c.arrows.length) * TAU + 0.2, n = v3(Math.cos(a), Math.sin(a), 0.45).normalize(), k = seg(l, AT(641, 5) + i, AT(641, 5) + 8 + i);
    ar.visible = k > 0.01; ar.position.copy(n.clone().multiplyScalar(1.5 - 0.12 * Math.abs(Math.sin(l / 6 + i)) * k)); ar.quaternion.setFromUnitVectors(v3(0, -1, 0), n.clone().negate()); ar.scale.setScalar(Math.max(0.001, 0.6 * k)); });
  const crust = c.body.localToWorld(v3(-0.64, 0.7, 0.01));
  platformAt(w, f, M6, 0.55);
  poseMike(w, f, { at: [M6[0], M6[1] + 0.05, M6[2]], scale: 0.6, float: true, yaw: 0.5 * yawTo(M6, C6) + 0.25, look: l < AT(666, 5) ? C6 : crust, surprise: 0.4 * seg(l, AT(641, 5), AT(641, 5) + 6),
    arms: { left: { target: reach(ballAt(f, M6, true, 0.6), crust, 0.34), weight: tween(l, AT(676, 5), AT(676, 5) + 8, E.outBack) } } });
  if (l > AT(682, 5)) sparkle(w, f, crust, 0.18, 5, 11, 0.3);
  w.stars.rotation.y = 0.3 + f * 0.0004;
  lightAt(w, C6, { from: C6.clone().add(v3(5, 3, 5)), rimA: 1.3 });
  const z = tween(l, 58, len, E.inOutCubic), p0 = v3(0.25, 1.4, 4.8), p1 = crust.clone().add(v3(0.55, 0.0, 2.3)), pos = p0.lerp(p1, z), tg = C6.clone().lerp(crust.clone().add(v3(0.25, -0.15, 0)), z);
  const centre = c.body.localToWorld(v3(-0.05, -0.05, 0.01));
  return { cam: look(pos.toArray() as V3, tg.toArray() as V3, 46), labels: [
    { at: centre, text: "WARM INTERIOR", color: "#ffb347", k: seg(l, 6, 14) * (1 - seg(l, AT(621, 5) + 8, AT(621, 5) + 14)), dx: -120, dy: -390 },
    { at: centre, text: "COOLING", color: "#9fe8ff", k: seg(l, AT(621, 5) + 12, AT(621, 5) + 20) * (1 - seg(l, AT(666, 5) - 4, AT(666, 5) + 2)), dx: -120, dy: -390 },
    { at: crust, text: "CRUST", color: "#ff9a6a", k: seg(l, AT(682, 5) - 2, AT(682, 5) + 6), dx: 60, dy: -200 },
  ], pills: [TOP(l, "CUTAWAY · ILLUSTRATION", "#ff9a6a", 6, AT(641, 5)), { x: 0.5, y: 0.255, text: "SLOWLY SHRINKING", color: "#9fe8ff", k: seg(l, AT(641, 5), AT(641, 5) + 8) * (1 - seg(l, AT(676, 5), AT(681, 5))), px: 34 }] };
};

// 7 · FAULTS CAN SLIP. A cutaway of lunar rock: two blocks on an inclined fault. Stress glows along it (on "stressed"),
// then the upper block suddenly slips up the plane (on "slip"), dust puffs and ripples spread through the rock.
// Mike watches from the top of the lower block, wobbles, then studies the step. Macro side pan.
const F7 = v3(0, 0.6, 0), M7: V3 = [0.95, 1.26, 0.1];
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "helmet", "stars", "fault", "pebbles", "dust", "rings", "sparkles"]);
  const fl = w.fault; fl.root.position.copy(F7); fl.root.rotation.set(0, -0.3, 0);
  const tSlip = AT(752, 6) - 2, slip = 0.17 * E.outCubic(seg(l, tSlip, tSlip + 6)), jolt = l > tSlip ? Math.exp(-(l - tSlip) / 9) : 0;
  fl.hanging.position.copy(fl.dir).multiplyScalar(slip).add(v3(Math.sin(l * 2.6) * 0.01 * jolt, 0, 0));
  fl.foot.position.set(Math.sin(l * 3.1) * 0.006 * jolt, 0, 0);
  const stress = seg(l, AT(721, 6), AT(730, 6)) * (1 - seg(l, tSlip + 2, tSlip + 20));
  (fl.glow.material as THREE.MeshBasicMaterial).opacity = (0.65 + 0.35 * Math.sin(l * 0.9)) * stress + 0.6 * jolt;
  fl.root.updateMatrixWorld(true);
  const footTop = fl.root.localToWorld(v3(0.95, 0.66, 0.05));
  setPebbles(w.ground, f, footTop.x + 0.15, footTop.z, 0.5, jolt * 1.4, 26, footTop.y - 0.02);
  const scarp = fl.root.localToWorld(v3(0.3 + 0.08, 0.66, 0));
  setDust(w.ground, scarp, 0.25, l > tSlip ? 1 : 0, l - tSlip, 40);
  const hypo = fl.root.localToWorld(v3(0.0, 0.0, 0.71)), q = fl.root.getWorldQuaternion(new THREE.Quaternion());
  ringsAt(w, l, { at: hypo, q, starts: [tSlip, tSlip + 7, tSlip + 14, AT(793, 6), AT(793, 6) + 8], speed: 0.03, life: 26, max: 0.75, opacity: 0.8 });
  const ball = ballAt(f, M7, false, 0.55);
  poseMike(w, f, { at: M7, scale: 0.55, yaw: -0.25, look: l < tSlip ? hypo : l < tSlip + 30 ? scarp : hypo, surprise: 0.8 * jolt + 0.25 * seg(l, AT(793, 6), AT(793, 6) + 6),
    lift: 0.06 * jolt * Math.abs(Math.sin(l / 2)), tilt: 0.12 * jolt * Math.sin(l / 2.5),
    arms: { left: { target: ball.clone().add(v3(-0.25, 0.08 + 0.1 * jolt, 0.08)), weight: jolt }, right: { target: ball.clone().add(v3(0.25, 0.08 + 0.1 * jolt, 0.08)), weight: jolt } } });
  if (l > tSlip) sparkle(w, f, scarp.clone().add(v3(0, 0.1, 0)), 0.25, 6, 13, 0.3 * jolt);
  lightAt(w, v3(0, 0.6, 0), { from: v3(4, 6, 5), rimA: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([-0.2 + 0.5 * t, 1.5, 4.9 - 0.3 * t], [0.15 + 0.2 * t, 0.75, 0], 46), shake: 0.6 * jolt, labels: [
    { at: fl.root.localToWorld(v3(-0.55, 0.15, 0.71)), text: "STRESSED ROCK", color: "#ffb347", k: seg(l, AT(721, 6), AT(721, 6) + 8) * (1 - seg(l, tSlip - 4, tSlip)), dx: 130, dy: -330 },
    { at: fl.root.localToWorld(v3(0.15, 0.3, 0.67)), text: "FAULT", color: "#ffd34a", k: seg(l, AT(769, 6), AT(769, 6) + 8) * (1 - seg(l, AT(793, 6) - 4, AT(793, 6))), dx: -170, dy: 250 },
    { at: hypo, text: "SHALLOW MOONQUAKE", color: "#ffd34a", k: seg(l, AT(793, 6), AT(793, 6) + 8), dx: -20, dy: -330 },
  ], pills: [TOP(l, "CUTAWAY · ILLUSTRATION", "#ffb347", 6)] };
};

// 8 · OVER 10 MINUTES! Mike beside an oversized stopwatch (ticks, no numerals): in time-lapse its hand sweeps and the
// arc fills past the gold mark; a drum seismograph beside the gold-foil sensor keeps tracing waves. Rack focus.
const W8 = on(0.3, -0.55), R8 = on(-0.8, 0.45), S8 = on(-1.35, -0.45), M8 = on(1.15, 0.5);
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...PLAIN, "watch", "recorder", "seismo", "pebbles", "rings", "sparkles"]);
  earthAt(w, f, v3(-4.2, 7.0, -34), 2.2);
  const wt = w.watch; wt.root.position.set(...W8); wt.root.rotation.y = -0.18;
  const u = Math.min(0.8, (l / AT(925, 7)) * (10 / 15)) + 0.04 * seg(l, AT(925, 7), len) * 0;
  wt.arcMat.uniforms.uA.value = u; wt.arcMat.uniforms.uHot.value = seg(l, AT(925, 7) - 2, AT(925, 7) + 4);
  wt.hand.rotation.z = -u * TAU; wt.sub.rotation.z = -l * 0.6;
  const rc = w.recorder; rc.root.position.set(...R8); rc.root.rotation.y = 0.35; rc.root.scale.setScalar(0.85);
  rc.drum.rotation.set(f * 0.06, 0, Math.PI / 2); rc.mat.uniforms.uT.value = f * 0.02; rc.mat.uniforms.uK.value = 0.95; rc.mat.uniforms.uLong.value = 1;
  rc.pen.rotation.set(0, 0.04 * Math.sin(f * 1.7) + 0.03 * Math.sin(f * 2.9), 0);
  const sm = w.seismo; sm.root.position.set(...S8); sm.root.rotation.y = -0.4; sm.root.scale.setScalar(0.7); seismoLamp(w, f, 1);
  setPebbles(w.ground, f, -0.6, 0.2, 1.4, 0.35, 50);
  ringsAt(w, l, { at: v3(S8[0], S8[1] + 0.03, S8[2]), starts: [0, 14, 28, 42, 56].map((s) => s + 2), speed: 0.03, life: 40, opacity: 0.35, color: "#bfe8ff" });
  const face = wt.root.localToWorld(v3(0, 0.95, 0.12)), mark = wt.root.localToWorld(v3(Math.sin((10 / 15) * TAU) * 0.62, 0.95 + Math.cos((10 / 15) * TAU) * 0.62, 0.12));
  if (l > AT(925, 7)) sparkle(w, f, mark, 0.22, 6, 17, 0.35);
  const ball = ballAt(f, M8, false, 0.75);
  poseMike(w, f, { at: M8, scale: 0.75, yaw: -0.45, look: l < 40 ? wp(rc.drum) : face, joy: l > AT(932, 7) + 4, surprise: 0.4 * seg(l, AT(925, 7), AT(925, 7) + 6),
    arms: { left: { target: reach(ball, face, 0.38), weight: tween(l, AT(894, 7), AT(894, 7) + 8, E.outBack) } } });
  lightAt(w, v3(0, 0.7, 0), { from: v3(5, 5, 5), rimA: 1.2 });
  const rack = tween(l, 34, 50, E.inOutSine), t = tween(l, 0, len, E.inOutSine);
  const tg = v3(-0.7, 0.55, 0.3).lerp(v3(0.3, 0.85, -0.4), rack);
  return { cam: look([-0.15 + 0.2 * t, 1.1, 3.6 - 0.25 * t], tg.toArray() as V3, 46), labels: [
    { at: wp(rc.drum).add(v3(0, 0.2, 0)), text: "STILL SHAKING", color: "#7fe7ff", k: seg(l, 8, 16) * (1 - seg(l, 40, 46)), dx: 60, dy: -230 },
  ], pills: [TOP(l, "TIME-LAPSE", "#ffd34a", 6, AT(925, 7) - 6), { x: 0.5, y: 0.255, text: "10+ MINUTES", color: "#ffd34a", k: seg(l, AT(925, 7), AT(925, 7) + 8), px: 36 }] };
};

// 9 · FUTURE MOON BASES. Mike studies a miniature habitat on a vibration test table that starts to shake (on
// "engineers"); the camera cranes up to reveal the full-size concept habitat on broad, wide-footed supports. Crane.
const T9 = on(0.15, 0.3), M9 = on(-0.6, 0.9), H9 = on(1.0, -8.0);
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...PLAIN, "shaker", "habitat", "seismo", "rings", "sparkles"]);
  earthAt(w, f, v3(9, 6.5, -34), 2.2);
  const sk = w.shaker; sk.root.position.set(...T9); sk.root.rotation.y = -0.25;
  const run = seg(l, AT(990, 8), AT(990, 8) + 6);
  sk.plate.position.set(0.035 * run * Math.sin(l * 1.7), 0.4 + 0.006 * run * Math.sin(l * 2.9), 0.02 * run * Math.sin(l * 1.3 + 1));
  sk.leds.forEach((d, i) => d.scale.setScalar(run > 0 && Math.sin(f / 4 + i * 1.5) > 0 ? 1.2 : 0.6));
  const hb = w.habitat; hb.position.set(...H9); hb.rotation.y = 0.5; hb.scale.setScalar(1.65);
  const sm = w.seismo; sm.root.position.set(...on(2.2, -4.6)); sm.root.scale.setScalar(0.7); seismoLamp(w, f, 0.6);
  sk.root.updateMatrixWorld(true);
  const plateTop = sk.plate.localToWorld(v3(0, 0.05, 0)), mini = sk.plate.localToWorld(v3(-0.1, 0.25, 0));
  ringsAt(w, l, { at: plateTop.clone().add(v3(0, -0.02, 0)), starts: run > 0 ? [AT(990, 8), AT(990, 8) + 10, AT(990, 8) + 20, AT(990, 8) + 30, AT(990, 8) + 40] : [], speed: 0.025, life: 22, max: 0.8, opacity: 0.35, color: "#7fe7ff" });
  const ball = ballAt(f, M9, false, 0.8);
  poseMike(w, f, { at: M9, scale: 0.8, yaw: 0.35, look: l < 90 ? mini : wp(hb).add(v3(0, 2.5, 0)), joy: l > 100, surprise: 0.3 * run * (1 - seg(l, 60, 70)),
    arms: { right: { target: reach(ball, mini, 0.4), weight: tween(l, 10, 20, E.outBack) * (1 - tween(l, 85, 95, E.inOutSine)) } } });
  if (l > AT(1019, 8)) sparkle(w, f, wp(hb).add(v3(0, 2.4, 0)), 1.6, 10, 19, 0.6);
  lightAt(w, v3(0, 0.6, -2), { from: v3(6, 5, 3), rimA: 1.2 });
  const c = tween(l, 44, len - 6, E.inOutCubic), p0 = v3(-0.15, 1.0, 3.2), p1 = v3(0.1, 2.5, 4.6), t0 = v3(-0.2, 0.5, 0.3), t1 = v3(0.4, 1.45, -4.5);
  return { cam: look(p0.lerp(p1, c).toArray() as V3, t0.lerp(t1, c).toArray() as V3, 46), labels: [
    { at: plateTop.clone().add(v3(0.5, 0, 0)), text: "VIBRATION TEST", color: "#7fe7ff", k: seg(l, AT(990, 8) + 2, AT(990, 8) + 10) * (1 - seg(l, 56, 62)), dx: -220, dy: -260 },
    { at: hb.localToWorld(v3(1.0, 0.3, 1.0)), text: "BROAD SUPPORTS", color: "#ffd34a", k: seg(l, AT(1042, 8), AT(1042, 8) + 8), dx: -160, dy: -240 },
  ], pills: [TOP(l, "CONCEPT · ILLUSTRATION", "#7fe7ff", AT(1019, 8))] };
};

// 10 · THE MOON IS ACTIVE! Mike on a ridge, a little gold seismometer at his side, as the Earth rises huge behind him
// (not to scale). He waves to us on "Follow". Pull back.
const M10 = on(0, -17), S10 = on(0.75, -16.85);
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, [...PLAIN, "seismo", "pebbles", "rings", "sparkles"]);
  const rise = tween(l, 0, len, E.outCubic);
  earthAt(w, f, v3(-1.6, M10[1] - 4 + 10 * rise, -62), 7);
  const sm = w.seismo; sm.root.position.set(...S10); sm.root.rotation.y = -0.3; sm.root.scale.setScalar(0.6); seismoLamp(w, f, 0.8);
  ringsAt(w, l, { at: v3(S10[0], S10[1] + 0.03, S10[2]), starts: [10, 50, 90, 130, 170], speed: 0.03, life: 30, opacity: 0.3, color: "#bfe8ff" });
  setPebbles(w.ground, f, 0.2, -16.6, 1.6, 0, 40);
  const camP = v3(0.1, M10[1] + 0.8, -13.5), ball = ballAt(f, M10);
  const wv = tween(l, AT(1182, 9) - 4, AT(1182, 9) + 6, E.outBack) * (1 - tween(l, 170, 185, E.inOutSine));
  poseMike(w, f, { at: M10, yaw: 0.2, look: l < 40 ? w.props.earth.position : camP, joy: l > 46,
    lift: 0.05 * Math.max(0, Math.sin((l - 100) / 4)) * seg(l, 100, 104) * (1 - seg(l, 116, 122)),
    arms: { right: { target: wave(ball, l), weight: wv }, left: { offset: [-0.06, 0.08, 0.14] } } });
  sparkle(w, f, w.props.earth.position.clone().add(v3(0, 0, 8)), 5.5, 12, 23, 1.6 * seg(l, 20, 40));
  lightAt(w, v3(0, M10[1] + 0.6, -17), { from: v3(6, M10[1] + 4, -13), rimA: 1.3, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.15, M10[1] + 0.55 + 0.5 * t, -13.9 + 2.8 * t], [-0.2, M10[1] + 0.45 + 0.35 * t, -18], 46), exposure: 1.05 };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = moonScore(), MUSIC = filmAudio(SCORE, N / FPS);
// soft, non-diegetic accents only: nothing implies sound travelling through space
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 150, kind: "chime", variant: "glint", label: "the hologram's first ripple" },
  { frame: 352, kind: "chime", variant: "sparkle", label: "thousands of traces" },
  { frame: 549, kind: "chime", variant: "glint", label: "the deep pulse" },
  { frame: 750, kind: "whoosh", variant: "soft", label: "the fault slips" },
  { frame: 925, kind: "chime", variant: "sparkle", label: "past ten minutes" },
  { frame: 1182, kind: "pop", label: "follow" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const moon: Film = {
  meta: { title: "Moonquakes?!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 760,
    score: { tempo: BPM, form: "curious shake apollo signals gravity shrink faults hopeful finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
