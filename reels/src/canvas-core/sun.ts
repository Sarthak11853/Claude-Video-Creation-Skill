// THE SUN'S HIDDEN SOUND WAVES! A ~41 s vertical (9:16) 3D cartoon explainer about what powers the solar wind (Rivera et
// al., "Measured Energy Exchange in Coronal-hole Solar Wind from Its Solar Origins to the Heliosphere", The Astrophysical
// Journal, 7 December 2026; Center for Astrophysics | Harvard & Smithsonian), narrated.
//
// Story in three sentences:
//   Setup:          Mike watches the Sun from his observatory: it constantly streams out charged particles (the solar
//                   wind), and its outer atmosphere is far hotter than its surface; around the 2024 total eclipse,
//                   telescopes and two spacecraft tracked one stream.
//   Transformation: sound-like (compressive) waves seem to give the plasma an early energy boost; farther out, magnetic
//                   (Alfvén) waves take over: like a two-stage rocket (an analogy).
//   Payoff:         it could help us understand space weather that affects satellites; and no, you can't hear it: the
//                   waves travel through plasma, not empty space; scientists are still working out the details.
// The token: the gold compression ripple (1, 5, 7, 9, 10) and the cyan wiggling field line (2, 6, 7, 10).
//
// Honesty: every image is an artist's impression, not spacecraft footage; colours are illustrative, never a temperature
// scale; ripples are drawn only inside plasma (a cutaway or a diagram), never crossing empty space; the rocket is an
// analogy; the result concerns one studied stream; the compressive signal is inferred, and wave speeds and transfer
// rates are still under study; the space-weather link is a possible benefit, not a demonstrated forecast improvement.
//
// Clock: the narration (Kokoro, voice af_heart; films/sun/narration.json, baked in sunVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./sunVoice";
import { sunScore } from "./sunScore";
import { filmAudio } from "./music/render";
import { filmSfx } from "./music/sfxMix";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { draw3d, memo, stage, rand } from "../three-core/stage";
import { look, place, type CamState, type V3 } from "../three-core/camera";
import { ease as E, seg, tween } from "../three-core/time";
import { pose, walkCycle, type Pose, type LimbPose } from "../three-core/rig";
import { grain, vignette } from "../three-core/look";
import { checking, registerRig, resetChecks, runChecks } from "../three-core/checks3d";
import { buildWorld, showOnly, HOLE, type World } from "./sunWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 72 * BEAT;                                                             // the voice (1206) up to the beat: 1224
const CUTS = [0, 5, 13, 19, 28, 36, 42, 46, 53, 61].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["THE SUN HAS SOUND WAVES?!", "MEET THE SOLAR WIND", "A LONG-STANDING MYSTERY", "THE 2024 ECLIPSE", "AN EARLY ENERGY BOOST", "MAGNETIC WAVES TAKE OVER", "LIKE A TWO-STAGE ROCKET", "SPACE WEATHER", "CAN YOU HEAR IT?", "MORE SOLAR SECRETS"];
const TITLE_ACCENT = ["#ffd34a", "#7fe7ff", "#ff9ad8", "#eaf4ff", "#ffb347", "#7fe7ff", "#ffd34a", "#5fe39a", "#9a9bff", "#ffd34a"];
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
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(20,14,10,0.8)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
type Label = { at: THREE.Vector3; text: string; color: string; k: number; dx?: number; dy?: number };
const pill = (ctx: Ctx, env: Env, x: number, y: number, text: string, color: string, k: number, px = 40) => {
  if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); ctx.translate(x, y); const s = E.outBack(Math.min(1, k)); ctx.scale(s, s);
  ctx.font = FONT(px, 800); const tw = ctx.measureText(text).width, pw = tw + px * 1.1, ph = px * 1.5;
  ctx.fillStyle = "rgba(24,16,10,0.88)"; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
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
const TOP = (l: number, text: string, color: string, a = 6, b = 9999, px = 32): Pill => ({ x: 0.5, y: 0.255, text, color, k: seg(l, a, a + 8) * (1 - seg(l, b, b + 6)), px });
const NOTE = ["ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION · NOT TO SCALE", "ARTIST'S IMPRESSION · COLOURS ARE NOT A TEMPERATURE SCALE", "ARTIST'S IMPRESSION · NOT REAL FOOTAGE",
  "ARTIST'S IMPRESSION · A CONCEPTUAL WAVE", "ARTIST'S IMPRESSION · A CONCEPTUAL WAVE", "AN ANALOGY · NOT A REAL ROCKET", "ARTIST'S IMPRESSION · NOT TO SCALE",
  "ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#7fe7ff", k: seg(l, 4, 10), px: 22 });
const NIGHT: Sky = { top: "#060d24", mid: "#13234a", low: "#2a3462" };
const STUDIO: Sky = { top: "#0e1a2c", mid: "#16243a", low: "#0c1626" };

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
const lightAt = (w: World, focus: THREE.Vector3, o: { key?: number; rimA?: number; rimB?: number; fill?: number; from?: THREE.Vector3 } = {}) => {
  w.key.position.copy(o.from ?? focus.clone().add(v3(5, 4, 4))); w.key.target.position.copy(focus); w.key.intensity = 2.2 * (o.key ?? 1);
  w.rimA.position.copy(focus).add(v3(-6, 3, -6)); w.rimA.target.position.copy(focus); w.rimA.intensity = 1.6 * (o.rimA ?? 1);
  w.rimB.position.copy(focus).add(v3(6, 2, -6)); w.rimB.target.position.copy(focus); w.rimB.intensity = 1.0 * (o.rimB ?? 1);
  w.fill.intensity = 0.8 * (o.fill ?? 1);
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
const lerpSky = (a: Sky, b: Sky, k: number): Sky => { const c = (x: string, y: string) => "#" + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString(); return { top: c(a.top!, b.top!), mid: c(a.mid!, b.mid!), low: c(a.low!, b.low!) }; };
const wp = (o: THREE.Object3D) => o.getWorldPosition(v3(0, 0, 0));

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const CYAN = new THREE.Color("#7fe7ff");
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "sunWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "sunCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  for (const o of [w.sun.root, w.slab.root, w.vac.root, w.vacBox, w.site.moon, w.probe.root, w.orbiter.root, w.shield.root, w.obs.root, w.pod.root, w.rocket.root, w.model.root, w.shield.sat.root, w.shield.earth.root]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); }
  w.shield.sat.root.scale.setScalar(0.28);
  const S = w.sun; S.mat.uniforms.holeK.value = 1; S.mat.uniforms.gain.value = 1.25; S.halos.forEach((h) => (h.visible = true));
  (S.streamers.material as THREE.MeshBasicMaterial).opacity = 0; ((S.hot.material as THREE.ShaderMaterial).uniforms.op.value = 0);
  S.cutMat.uniforms.op.value = 0; S.cutMat.uniforms.phase.value = 0; S.cut.position.set(0, 0, 1.1); S.cut.scale.setScalar(1);
  w.lines.mats.forEach((m) => m.uniforms.col.value.copy(CYAN)); w.lines.set({ phase: 0, amp: 0, op: 0.6, len: 1, k: 18 }); w.lines.flow(0, { phase: 0, amp: 0, max: 0 });
  w.model.lines.set({ phase: 0, amp: 0, op: 0.7, len: 1, k: 18 }); w.model.lines.flow(0, { phase: 0, amp: 0, max: 0 }); w.model.innerMat.uniforms.op.value = 0;
  w.shield.set({ shell: 1, loops: 1, aurora: 0 });
  w.obs.projector.position.set(0.62, 0.06, 0); w.obs.projector.visible = false;
  const R = w.rocket; R.s1.position.set(0, 0.3, 0); R.s1.rotation.set(0, 0, 0); R.s2.position.set(0, 0.81, 0); R.s1.visible = true; R.flame1.visible = true; R.flame2.visible = false;
  w.site.tube.quaternion.identity(); for (const c of [...w.slab.crests, ...w.vac.crests]) { c.visible = false; c.rotation.set(0, 0, 0); c.position.set(0, 0, 0); }
  w.key.color.set("#ffe2b0"); w.fog.near = 300; w.fog.far = 600; w.fog.color.set("#0b1030");
  for (const m of w.props.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.far = out.far ?? 900; cam.near = 0.02;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  for (const s of w.props.sparkles.children) if (s.visible) { s.quaternion.copy(cam.quaternion); s.rotateZ(s.userData.spin ?? 0); }
  const pq = new THREE.Quaternion();
  w.scene.traverse((o) => { if (o.userData.bill && o.parent) { o.parent.getWorldQuaternion(pq); o.quaternion.copy(pq.invert().multiply(cam.quaternion)); } });
  sky(ctx, env, out.bg);
  draw3d(ctx, env, w.scene, cam, { ss: 2, shadows: true, clear: null, toneMapping: THREE.NeutralToneMapping, exposure: out.exposure ?? 1.0 });
  vignette(ctx, env, out.vig ?? 0.3, "#000006");
  if (out.labels) labels(ctx, env, cam, out.labels);
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// ---------------------------------------------------------------- shot helpers
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sunAt = (w: World, p: THREE.Vector3, s: number) => { w.sun.root.position.copy(p); w.sun.root.scale.setScalar(s); w.sun.root.updateMatrixWorld(true); };
const sunPt = (w: World, d: THREE.Vector3, r = 1) => w.sun.root.localToWorld(d.clone().normalize().multiplyScalar(r));
const linePt = (w: World, i: number, u: number) => { w.lines.root.updateMatrixWorld(true); return w.lines.root.localToWorld(w.lines.curves[i].getPointAt(u)); };
const UP = Math.abs(HOLE.y) < 0.9 ? v3(0, 1, 0) : v3(1, 0, 0), E1 = UP.clone().cross(HOLE).normalize(), E2 = HOLE.clone().cross(E1).normalize();
const yawTo = (from: V3, to: THREE.Vector3) => Math.atan2(to.x - from[0], to.z - from[2]);
const WIN_SUN = v3(0.3, 2.4, -42);        // the Sun seen through the observatory window

// 1 · THE SUN HAS SOUND WAVES?! In his observatory Mike watches the Sun through the round window; a translucent cutaway
// window on the disc shows gold compression ripples rising through the plasma (only inside it); a fast push toward the Sun.
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "sun", "stars", "sparkles"]);
  sunAt(w, WIN_SUN, 7);
  const S = w.sun, ck = seg(l, AT(10, 0), AT(19, 0) + 8);
  S.cutMat.uniforms.op.value = 0.95 * ck; S.cutMat.uniforms.phase.value = f * 0.45; S.cut.position.set(0.12, 0.2, 1.1); S.cut.scale.setScalar(1.05);
  const MK: V3 = [-0.6, 0, 0.9];
  poseMike(w, f, { at: MK, yaw: 2.65, look: WIN_SUN, surprise: 0.6 * seg(l, AT(10, 0), AT(10, 0) + 5) * (1 - seg(l, 60, 70)), lift: 0.04 * seg(l, AT(19, 0), AT(19, 0) + 5) * (1 - seg(l, AT(19, 0) + 8, AT(19, 0) + 14)) });
  if (l > AT(19, 0) && l < AT(19, 0) + 24) sparkle(w, f, v3(MK[0], 1.25, MK[2]), 0.35, 8, 1, 0.3);
  w.key.color.set("#ffcf8a"); lightAt(w, v3(-0.5, 0.8, 0.5), { from: v3(0.3, 3.5, -5), key: 1.2, fill: 0.7, rimA: 1.3 });
  const t = tween(l, 30, len, E.inOutCubic), p = v3(1.2, 1.45, 6.6).lerp(v3(0.32, 2.0, 0.6), t), c = v3(-0.2, 1.05, -1.5).lerp(WIN_SUN, t);
  return { cam: look(P3(p), P3(c), 46), bg: STUDIO, vig: 0.3, labels: [
    { at: S.cut.getWorldPosition(v3(0, 0, 0)).add(v3(0, 2.2, 0)), text: "PLASMA CUTAWAY", color: "#ffd34a", k: seg(l, AT(30, 0), AT(30, 0) + 8), dx: -150, dy: -120 },
  ], pills: [TOP(l, "WHAT POWERS THE SUN'S WIND?", "#ffd34a", AT(39, 0), 9999, 30)] };
};

// 2 · MEET THE SOLAR WIND. A wide orbit around the Sun: from a dark coronal hole, open magnetic field lines fan out and
// glowing charged particles stream along them into space; Mike watches from his pod at a safe distance.
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["sun", "lines", "pod", "mike", "stars"]);
  sunAt(w, v3(0, 0, 0), 3);
  w.lines.set({ phase: 0, amp: 0, op: 0.55 }); w.lines.flow(f * 0.0035, { phase: 0, amp: 0, size: 0.05, max: 999 });
  const PP = v3(6.4, 3.4, 9.6); w.pod.root.position.copy(PP); w.pod.root.rotation.y = 2.3; w.pod.root.position.y += Math.sin(f / 19) * 0.05; w.pod.root.updateMatrixWorld(true);
  const seat = w.pod.root.localToWorld(w.pod.seat.clone()), MK: V3 = [seat.x, seat.y, seat.z];
  poseMike(w, f, { at: MK, scale: 0.42, yaw: -2.0, look: sunPt(w, HOLE, 1), float: false, joy: l > AT(201, 1) });
  w.mike.shadow.visible = false;
  w.key.color.set("#ffd6a0"); lightAt(w, PP, { from: v3(0, 0, 0), key: 1.3, fill: 0.5, rimA: 1.4 });
  const a = 0.55 + 0.4 * tween(l, 0, len, E.inOutSine), Rr = 21, T = v3(2.2, 3.6, 3.2);
  const p = T.clone().add(v3(Math.sin(a) * Rr, 3.5, Math.cos(a) * Rr));
  return { cam: look(P3(p), P3(T), 46), bg: SPACE, vig: 0.25, labels: [
    { at: sunPt(w, HOLE, 1.01), text: "CORONAL HOLE", color: "#ffb347", k: seg(l, 12, 20) * (1 - seg(l, 80, 86)), dx: -160, dy: 130 },
    { at: linePt(w, 3, 0.55), text: "CHARGED PARTICLES", color: "#fff2c0", k: seg(l, AT(147, 1), AT(147, 1) + 8), dx: -60, dy: 170 },
  ], pills: [TOP(l, "THE SOLAR WIND", "#7fe7ff", AT(193, 1), 9999, 34)] };
};

// 3 · A LONG-STANDING MYSTERY. Close to the Sun's edge: the bright surface below, the faint outer atmosphere (corona)
// above; a separate magenta overlay marks the hotter corona (an illustrative overlay, not a colour scale). Slow tilt up.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["sun", "stars"]);
  sunAt(w, v3(0, 0, 0), 3);
  const S = w.sun; S.mat.uniforms.holeK.value = 0; (S.streamers.material as THREE.MeshBasicMaterial).opacity = 0.35; S.streamers.scale.setScalar(0.85);
  (S.hot.material as THREE.ShaderMaterial).uniforms.op.value = 0.7 * seg(l, AT(284, 2) - 6, AT(284, 2) + 10);
  const t = tween(l, 0, len, E.inOutSine), p = v3(0.4, 2.0, 6.4).lerp(v3(0.2, 3.0, 8.6), t), c = v3(0, 2.3, 0).lerp(v3(0, 3.9, 0), t);
  return { cam: look(P3(p), P3(c), 42), bg: SPACE, vig: 0.28, labels: [
    { at: v3(-0.6, 4.1, 0.4), text: "CORONA: OVER 1,000,000 °C", color: "#ff9ad8", k: seg(l, AT(245, 2), AT(245, 2) + 8), dx: 40, dy: -110 },
    { at: sunPt(w, v3(0.25, 0.93, 0.27), 1), text: "SURFACE: ABOUT 5,500 °C", color: "#ffd34a", k: seg(l, AT(302, 2) - 4, AT(302, 2) + 4), dx: -60, dy: -90 },
  ], pills: [TOP(l, "WHY IS THE CORONA SO HOT?", "#ff9ad8", 6, 9999, 30)] };
};

// 4 · THE 2024 ECLIPSE. (a) A night-blue landscape: the Moon slides over the Sun and pale corona streamers appear; Mike
// watches beside a telescope near a small dome. (b) A match cut to the telescope. (c) In space: two spacecraft sit along
// one highlighted stream of solar wind.
const s4: ShotFn = (w, f, l, cam, len) => {
  const tT = AT(395, 3) - 4, tC = AT(421, 3) - 5;
  if (l < tC) {
    showOnly(w, ["site", "sun", "moon", "mike", "stars"]);
    const SP = v3(-3.5, 15, -62); sunAt(w, SP, 3);
    const k = tween(l, 0, 42, E.outCubic), moon = w.site.moon; moon.position.copy(SP).add(v3(7.5 * (1 - k), 1.2 * (1 - k), 2)); moon.scale.setScalar(3.06);
    (w.sun.streamers.material as THREE.MeshBasicMaterial).opacity = 0.95 * seg(l, 32, 46); w.sun.streamers.scale.setScalar(1.15);
    w.sun.mat.uniforms.gain.value = 1.6 - 0.6 * seg(l, 34, 44);
    const dir = SP.clone().sub(v3(-0.9, 2.0, -0.6)).normalize(); w.site.tube.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
    const MK: V3 = [0.45, 0, 1.1];
    poseMike(w, f, { at: MK, yaw: -0.9, look: SP, surprise: 0.5 * seg(l, 40, 46) * (1 - seg(l, 70, 80)), joy: l > 50 && l < 70 });
    w.key.color.set("#9fb4ff"); lightAt(w, v3(0, 0.6, 0), { from: v3(3, 6, 6), key: 0.55, fill: 0.55, rimA: 1.2, rimB: 0.4 });
    if (l < tT) {
      const t = tween(l, 0, tT, E.inOutSine), p = v3(1.6, 0.75, 4.6).lerp(v3(1.2, 0.9, 4.1), t), c = v3(-0.8, 4.0, -18).lerp(v3(-1.2, 5.2, -24), t);
      return { cam: look(P3(p), P3(c), 46), bg: NIGHT, vig: 0.3, exposure: 1.0, labels: [
        { at: w.site.moon.position.clone().add(v3(0, -3.6, 0)), text: "THE MOON BLOCKS THE BRIGHT DISC", color: "#eaf4ff", k: seg(l, 46, 54) * (1 - seg(l, tT - 6, tT)), dx: 0, dy: 120 },
      ], pills: [TOP(l, "8 APRIL 2024 · TOTAL ECLIPSE", "#eaf4ff", AT(347, 3), 9999, 30)] };
    }
    const u = tween(l, tT, tC, E.outCubic), p = v3(0.2, 1.7, 1.6).lerp(v3(-0.1, 1.55, 1.3), u), c = v3(-0.9, 1.45, -0.6);
    return { cam: look(P3(p), P3(c), 46), bg: NIGHT, vig: 0.3, labels: [
      { at: v3(-0.9, 1.6, -0.6).add(dir.clone().multiplyScalar(0.3)), text: "TELESCOPES ON THE GROUND", color: "#7fe7ff", k: seg(l, tT + 1, tT + 6), dx: 80, dy: 60 },
    ], pills: [TOP(l, "8 APRIL 2024 · TOTAL ECLIPSE", "#eaf4ff", 0, 9999, 30)] };
  }
  showOnly(w, ["sun", "lines", "probe", "orbiter", "stars", "sparkles"]);
  sunAt(w, v3(0, 0, 0), 3);
  const L0 = 6; w.lines.set({ phase: 0, amp: 0, op: 0.25 }); w.lines.mats[L0].uniforms.col.value.set("#ffd34a"); w.lines.mats[L0].uniforms.op.value = 0.9 * seg(l, tC, tC + 10) + 0.25;
  w.lines.flow(f * 0.0035, { phase: 0, amp: 0, size: 0.045, max: 999 });
  const a = linePt(w, L0, 0.22), b = linePt(w, L0, 0.48), sunC = v3(0, 0, 0);
  w.probe.root.position.copy(a).add(E1.clone().multiplyScalar(0.0)); w.probe.root.lookAt(sunC); w.probe.root.scale.setScalar(1.5);
  w.orbiter.root.position.copy(b); w.orbiter.root.lookAt(sunC); w.orbiter.root.scale.setScalar(1.2);
  w.key.color.set("#ffe0b0"); lightAt(w, a.clone().lerp(b, 0.5), { from: v3(0, 0, 0), key: 1.3, fill: 0.5, rimA: 1.2 });
  if (l > AT(449, 3) && l < AT(449, 3) + 26) sparkle(w, f, linePt(w, L0, 0.36), 1.2, 10, 4, 0.5);
  const mid = a.clone().lerp(b, 0.45), t = tween(l, tC, len, E.inOutSine);
  const p = mid.clone().add(E1.clone().multiplyScalar(13 - 1.5 * t)).add(v3(0, 0.5, 3.0));
  return { cam: look(P3(p), P3(mid.clone().add(v3(0, -1.0, 0))), 46), bg: SPACE, vig: 0.25, labels: [
    { at: a, text: "PARKER SOLAR PROBE", color: "#7fe7ff", k: seg(l, tC + 2, tC + 9), dx: -40, dy: -130 },
    { at: b, text: "SOLAR ORBITER", color: "#7fe7ff", k: seg(l, tC + 8, tC + 15), dx: 40, dy: 130 },
    { at: linePt(w, L0, 0.36), text: "ONE STREAM", color: "#ffd34a", k: seg(l, AT(449, 3), AT(449, 3) + 8), dx: 150, dy: 60 },
  ], pills: [TOP(l, "TRACKED FROM THE SUN OUTWARD", "#ffd34a", tC + 2, 9999, 28)] };
};

// 5 · AN EARLY ENERGY BOOST. Just above the Sun's surface, a conceptual slab of glowing plasma: a compressive (sound-like)
// wave travels outward, squeezing the particles together and spreading them apart; squeezed particles glow. The camera
// tracks the wave front upward.
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["sun", "slab", "stars", "sparkles"]);
  sunAt(w, v3(0, -60, -2), 60); w.sun.halos.forEach((h) => (h.visible = false)); w.sun.mat.uniforms.holeK.value = 0; w.sun.mat.uniforms.gain.value = 1.35;
  const SL = w.slab, k = 1.9, om = 0.14, ph = om * f, H = SL.H, front = -H / 2 + 0.074 * l;
  SL.root.position.set(0, 4.0, 0);
  SL.set({ phase: ph, amp: 0.36, k, axis: "y", cut: front, glow: 1, size: 0.08, f });
  // the wave fronts: a glow bar on each compression behind the front
  SL.crests.forEach((c, j) => { const n0 = Math.floor((k * (front + H / 2) - ph) / TAU), u = (ph + (n0 - j) * TAU) / k, y = u - H / 2; c.position.set(0, y, 0.55); c.visible = u > 0 && y < front;
    (c.material as THREE.MeshBasicMaterial).opacity = c.visible ? 0.55 * Math.min(1, (front - y) / 0.6) : 0; });
  const yc = 4.0 + Math.min(front - 1.2, 1.6), yC = Math.max(1.6, yc);
  // the compression nearest the frame centre, and the stretch half a wavelength away
  const uC = (yC - 4.0) + H / 2 - 0.4, n = Math.round((k * uC - ph) / TAU), uS = (ph + n * TAU) / k, ySq = uS - H / 2 + 4.0, ySp = ySq + Math.PI / k;
  if (l > AT(587, 4) && l < AT(587, 4) + 30) sparkle(w, f, v3(0, ySq, 0.4), 1.0, 12, 5, 0.4);
  const p = v3(0.35, yC + 0.4, 6.4), c = v3(0, yC - 0.1, 0);
  return { cam: look(P3(p), P3(c), 46), bg: SPACE, vig: 0.28, exposure: 1.0, labels: [
    { at: v3(0.9, ySq, 0.3), text: "SQUEEZED", color: "#fff2c0", k: seg(l, 26, 34) * (1 - seg(l, 104, 110)), dx: 140, dy: -40 },
    { at: v3(-0.9, ySp, 0.3), text: "SPREAD OUT", color: "#ffb347", k: seg(l, 34, 42) * (1 - seg(l, 104, 110)), dx: -120, dy: 80 },
  ], pills: [TOP(l, "SOUND-LIKE (COMPRESSIVE) WAVES", "#ffb347", 6, AT(558, 4) - 2, 28), TOP(l, "ENERGY FOR THE PLASMA", "#ffd34a", AT(558, 4), 9999, 30)] };
};

// 6 · MAGNETIC WAVES TAKE OVER. Farther out, the open field lines wiggle sideways (transverse, Alfvén-like) as the
// particles stream along them, the particles glowing brighter as energy passes into the plasma. The camera flies outward
// alongside the lines.
const s6: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["sun", "lines", "stars", "sparkles"]);
  sunAt(w, v3(0, 0, 0), 3);
  const amp = 0.07 * seg(l, AT(648, 5) - 6, AT(648, 5) + 12), ph = f * 0.45;
  w.lines.set({ phase: ph, amp, op: 0.85, k: 20 });
  w.lines.flow(f * 0.004, { phase: ph, amp, k: 20, size: 0.05, max: 999, boost: (u) => 0.6 + 1.1 * u * seg(l, AT(687, 5), AT(687, 5) + 20) + 0.3 });
  const t = tween(l, 0, len, E.inOutSine), d = 1.9 + 2.2 * t;
  const p = sunPt(w, HOLE, d).add(E1.clone().multiplyScalar(5.2)).add(E2.clone().multiplyScalar(-1.2)), c = sunPt(w, HOLE, d + 0.35);
  return { cam: look(P3(p), P3(c), 46), bg: SPACE, vig: 0.25, labels: [
    { at: linePt(w, 5, 0.42 + 0.2 * t), text: "FIELD LINES WIGGLE SIDEWAYS", color: "#7fe7ff", k: seg(l, AT(659, 5), AT(659, 5) + 8) * (1 - seg(l, AT(687, 5) - 4, AT(687, 5))), dx: -40, dy: -170 },
    { at: c.clone(), text: "MORE ENERGY FOR THE WIND", color: "#fff2c0", k: seg(l, AT(692, 5), AT(692, 5) + 8), dx: 0, dy: 200 },
  ], pills: [TOP(l, "ALFVÉN WAVES (MAGNETIC)", "#7fe7ff", AT(648, 5), 9999, 32)] };
};

// 7 · LIKE A TWO-STAGE ROCKET. In the observatory, a hologram rocket: stage one (gold, the sound-like waves) burns and
// drops away; stage two (cyan, the magnetic waves) carries on. Beside it a small solar model with a gold inner zone and
// cyan outer field lines. An analogy, not a real rocket. A lateral slide.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "rocket", "model", "sparkles"]);
  w.obs.projector.visible = true; w.obs.projector.position.set(-0.8, 0.06, 0);
  const R = w.rocket, tS = AT(754, 6), sep = tween(l, tS, tS + 22, E.outCubic);
  R.root.position.set(-0.8, 0.3 + 0.02 * Math.sin(f / 9), 0); R.root.scale.setScalar(1.3);
  R.s1.position.set(0.02 * sep, 0.3 - 0.45 * sep, 0); R.s1.rotation.z = -0.5 * sep; R.s2.position.y = 0.81 + 0.35 * sep;
  R.flame1.visible = sep < 0.05; R.flame1.scale.set(1, 0.8 + 0.25 * Math.sin(f * 1.7), 1); R.flame2.visible = sep > 0.02; R.flame2.scale.set(1, (0.8 + 0.25 * Math.sin(f * 1.9)) * sep, 1);
  const M = w.model; M.root.position.set(0.95, 0, -0.15); M.root.scale.setScalar(1.0);
  M.innerMat.uniforms.op.value = 0.8; M.innerMat.uniforms.phase.value = f * 0.4; M.lines.set({ phase: f * 0.5, amp: 0.06, op: 0.85, k: 20 }); M.lines.flow(f * 0.004, { phase: f * 0.5, amp: 0.06, k: 20, size: 0.05, max: 999 });
  if (l > tS && l < tS + 24) sparkle(w, f, v3(-0.8, 1.2, 0), 0.4, 10, 6, 0.3);
  const MK: V3 = [0.1, 0, 0.9], ball = ballAt(f, MK);
  const pt = l < tS + 8 ? v3(-0.8, 1.2, 0) : v3(0.95, 1.0, -0.15);
  poseMike(w, f, { at: MK, yaw: l < tS + 8 ? -0.45 : 0.45, look: pt, joy: l > tS + 4, arms: { [l < tS + 8 ? "left" : "right"]: { target: reach(ball, pt, 0.5), weight: seg(l, 2, 8) } } });
  w.key.color.set("#fff1dc"); lightAt(w, v3(0, 0.8, 0), { from: v3(3, 6, 6), key: 1.0, fill: 0.8, rimA: 1.4 });
  const t = tween(l, 0, len, E.inOutSine), x = -0.35 + 0.7 * t;
  return { cam: look([x, 1.45, 5.4], [x * 0.8, 0.85, 0], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: v3(-0.8 - 0.2, 0.3 + (0.3 - 0.45 * sep) * 1.3, 0), text: "1 · SOUND-LIKE WAVES", color: "#ffd34a", k: seg(l, 3, 10), dx: 130, dy: -60 },
    { at: v3(-0.8, 0.3 + (0.81 + 0.35 * sep) * 1.3, 0), text: "2 · MAGNETIC WAVES", color: "#7fe7ff", k: seg(l, 10, 17), dx: 80, dy: -110 },
  ], pills: [TOP(l, "AN ANALOGY, NOT A REAL ROCKET", "#ffd34a", 2, 9999, 28)] };
};

// 8 · SPACE WEATHER. A wide illustration (not to scale): a stream of solar-wind particles flows from the distant Sun and
// bends around Earth's magnetic shield; a small satellite orbits; soft aurora rings glow. A pull-back from Sun to Earth.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["shield", "sun", "slab", "stars", "sparkles"]);
  const SP = v3(48, 9, -34); sunAt(w, SP, 5);
  const Sh = w.shield; Sh.earth.root.rotation.y = 1.2 + f * 0.004; Sh.set({ shell: 1, loops: 1, aurora: seg(l, AT(861, 7) - 4, AT(861, 7) + 10) });
  Sh.shell.quaternion.setFromUnitVectors(v3(1, 0, 0), SP.clone().normalize()); Sh.loops.quaternion.identity();
  const a = 0.8 + f * 0.02; Sh.sat.root.position.set(Math.cos(a) * 1.75, 0.35 * Math.sin(a), Math.sin(a) * 1.75); Sh.sat.root.lookAt(0, 0, 0);
  // the stream: particles from the Sun to Earth that slide around the shield
  const parts = w.slab.parts, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = v3(1, 1, 1), pp = v3(0, 0, 0), dirS = SP.clone().normalize(), col = new THREE.Color();
  const e1 = v3(0, 1, 0).cross(dirS).normalize(), e2 = dirS.clone().cross(e1).normalize();
  for (let i = 0; i < parts.count; i++) { const h1 = hash(i, 1), h2 = hash(i, 2), h3 = hash(i, 3), u = (h1 + f * (0.004 + 0.002 * h2)) % 1;
    const s = SP.length() * (1 - u) - 8 * u, ra = 0.9 + 2.6 * Math.sqrt(h3) + 0.04 * s, an = h2 * TAU;
    pp.copy(dirS).multiplyScalar(s).addScaledVector(e1, Math.cos(an) * ra).addScaledVector(e2, Math.sin(an) * ra);
    const along = pp.dot(dirS), lat = pp.clone().addScaledVector(dirS, -along), lr = lat.length(), wall = along > 3.2 ? 0 : along > -1 ? 2.9 * Math.sqrt(Math.max(0, 1 - Math.pow((along - 3.2) / 4.2, 2))) + 0.2 : 3.1 + (-1 - along) * 0.1;
    if (lr < wall && lr > 0.001) pp.addScaledVector(lat, (wall - lr) / lr);
    const z = 0.24 * (0.6 + 0.6 * h2) * sst(0, 0.03, u) * (1 - sst(0.9, 1, u)); sc.set(z, z, z); m4.compose(pp, q, sc); parts.setMatrixAt(i, m4); parts.setColorAt(i, col.set(i % 3 ? "#ffd38a" : "#fff2c0")); }
  parts.instanceMatrix.needsUpdate = true; if (parts.instanceColor) parts.instanceColor.needsUpdate = true;
  if (l > AT(868, 7) && l < AT(868, 7) + 26) sparkle(w, f, Sh.sat.root.position.clone(), 0.4, 8, 8, 0.3);
  w.key.color.set("#fff1dc"); lightAt(w, v3(0, 0, 0), { from: SP, key: 1.3, fill: 0.35, rimA: 1.2 });
  const t = tween(l, 0, len - 30, E.inOutCubic), p = v3(34, 8, -16).lerp(v3(-3.4, 2.6, 9.6), t), c = SP.clone().lerp(v3(4.5, 1.8, -4.0), t);
  return { cam: look(P3(p), P3(c), 46), bg: SPACE, vig: 0.25, far: 900, labels: [
    { at: v3(0, 2.9, 0).applyQuaternion(Sh.shell.quaternion).add(v3(0.5, 0, 0)), text: "EARTH'S MAGNETIC SHIELD", color: "#7fe7ff", k: seg(l, 70, 78), dx: 110, dy: -140 },
    { at: Sh.sat.root.position.clone(), text: "SATELLITES", color: "#ffd34a", k: seg(l, AT(861, 7), AT(861, 7) + 8), dx: 140, dy: -100 },
  ], pills: [TOP(l, "SOLAR WIND REACHES EARTH", "#ffd34a", AT(823, 7), 9999, 30)] };
};

// 9 · CAN YOU HEAR IT? Mike points at a hologram diagram: in the plasma panel a compressive wave squeezes the particles;
// at the edge of empty space it simply stops (no sound crosses a vacuum to anyone's ears).
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "vac", "stars", "sparkles"]);
  const B = w.vacBox, sc = 0.8; B.position.set(0.15, 1.65, -0.3); B.scale.setScalar(sc); B.updateMatrixWorld(true);
  w.vac.root.position.copy(B.localToWorld(v3(-0.85, 0, -0.26))); w.vac.root.scale.setScalar(sc);
  w.vac.set({ axis: "x", k: 7, amp: 0.075, phase: f * 0.3, f, size: 0.05, glow: 1 });
  w.vac.crests.forEach((c, j) => { const n0 = Math.floor((7 * 1.6 - f * 0.3) / TAU), u = (f * 0.3 + (n0 - j) * TAU) / 7, x = u - 0.8; c.rotation.z = Math.PI / 2; c.scale.set(0.95, 0.45, 1); c.position.set(x, 0, 0.25); c.visible = u > 0 && x < 0.78;
    (c.material as THREE.MeshBasicMaterial).opacity = c.visible ? 0.5 : 0; });
  const MK: V3 = [-0.95, 0, 0.75], ball = ballAt(f, MK), left = B.localToWorld(v3(-0.85, 0, 0)), right = B.localToWorld(v3(0.85, 0, 0));
  const pt = l < AT(1006, 8) ? left : right;
  poseMike(w, f, { at: MK, yaw: 0.55, look: pt, joy: l > AT(1020, 8) + 4, arms: { right: { target: reach(ball, pt, 0.55), weight: seg(l, AT(923, 8), AT(923, 8) + 8) } } });
  w.key.color.set("#fff1dc"); lightAt(w, v3(-0.3, 0.8, 0.3), { from: v3(3, 6, 6), key: 1.0, fill: 0.8, rimA: 1.4 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(-0.3, 1.5, 5.4).lerp(v3(-0.1, 1.55, 4.7), t), c = v3(-0.2, 1.2, -0.2);
  return { cam: look(P3(p), P3(c), 46), bg: STUDIO, vig: 0.3, labels: [
    { at: B.localToWorld(v3(-0.85, -0.66, 0)), text: "PLASMA: WAVES TRAVEL", color: "#ffb347", k: seg(l, AT(980, 8) - 4, AT(980, 8) + 4), dx: 30, dy: 70 },
    { at: B.localToWorld(v3(0.85, 0.66, 0)), text: "EMPTY SPACE: NO SOUND", color: "#9a9bff", k: seg(l, AT(1010, 8) - 2, AT(1010, 8) + 6), dx: -170, dy: -60 },
  ], pills: [TOP(l, "NO SOUND CROSSES EMPTY SPACE", "#9a9bff", AT(914, 8), 9999, 28)] };
};

// 10 · MORE SOLAR SECRETS. Mike waves beside a luminous solar model (gold ripples inside, cyan field lines wiggling
// outside) as the camera pulls back through the observatory to the starry window and the Sun beyond.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "obs", "model", "sun", "stars", "sparkles", "rings"]);
  sunAt(w, WIN_SUN, 7);
  const M = w.model; M.root.position.set(0.55, 0, -0.35);
  M.innerMat.uniforms.op.value = 0.8; M.innerMat.uniforms.phase.value = f * 0.4; M.lines.set({ phase: f * 0.5, amp: 0.06, op: 0.85, k: 20 }); M.lines.flow(f * 0.004, { phase: f * 0.5, amp: 0.06, k: 20, size: 0.05, max: 999 });
  const tF = AT(1129, 9), MK: V3 = [-0.5, 0, 0.1], ball = ballAt(f, MK);
  const wv = tween(l, tF - 4, tF + 6, E.outBack) * (1 - tween(l, len - 20, len - 6, E.inOutSine));
  poseMike(w, f, { at: MK, yaw: l < tF - 6 ? 0.95 : 0.15, look: l < tF - 6 ? v3(0.55, 1.0, -0.35) : v3(0.2, 1.3, 5), joy: l > tF - 6,
    arms: wv > 0 ? { right: { target: wave(ball, l, 1.3), weight: wv } } : {} });
  ringsAt(w, l, { at: v3(0.55, 1.0 * 1, -0.35), q: new THREE.Quaternion(), starts: [AT(1075, 9), AT(1075, 9) + 14, AT(1075, 9) + 28], speed: 0.035, life: 30, color: "#ffd34a", opacity: 0.6, max: 1.2 });
  if (l > tF && l < tF + 30) sparkle(w, f, v3(0.55, 1.0, -0.35), 0.6, 12, 10, 0.3);
  w.key.color.set("#ffd6a0"); lightAt(w, v3(0, 0.8, 0), { from: v3(0.5, 4, -4), key: 1.1, fill: 0.8, rimA: 1.4 });
  const t = tween(l, 10, len - 4, E.inOutCubic), p = v3(0.15, 1.3, 4.3).lerp(v3(0.3, 2.1, 7.8), t), c = v3(0.0, 0.8, -0.3).lerp(v3(0.05, 1.45, -1.2), t);
  return { cam: look(P3(p), P3(c), 46), bg: STUDIO, vig: 0.28, labels: [], pills: [TOP(l, "SCIENTISTS ARE STILL INVESTIGATING", "#ffd34a", AT(1075, 9), 9999, 28)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = sunScore(), MUSIC = filmAudio(SCORE, N / FPS);
// soft, non-diegetic accents only (no sound is claimed to come from the Sun)
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 19, kind: "chime", variant: "sparkle", label: "sound waves" },
  { frame: 147, kind: "pop", label: "charged particles" },
  { frame: 284, kind: "whoosh", variant: "soft", label: "hotter" },
  { frame: 363, kind: "chime", variant: "glint", label: "eclipse" },
  { frame: 421, kind: "pop", label: "spacecraft" },
  { frame: 587, kind: "chime", variant: "sparkle", label: "boost" },
  { frame: 648, kind: "whoosh", variant: "soft", label: "magnetic" },
  { frame: 754, kind: "pop", label: "rocket" },
  { frame: 868, kind: "chime", variant: "glint", label: "satellites" },
  { frame: 1129, kind: "pop", label: "wave" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const sun: Film = {
  meta: { title: "The Sun's Hidden Sound Waves!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 760,
    score: { tempo: BPM, form: "mystery wind hot eclipse sound magnetic rocket weather hear finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
