// SCIENTISTS DISCOVERED A MAMMAL LIGHTER THAN A COIN! A ~43 s vertical (9:16) 3D cartoon explainer about the
// Miipuvuchi shrew, Sorex miipuvuchi (Journal of Mammalogy, 15 December 2026), narrated.
//
// Story in three sentences:
//   Setup:          on a little balance in the forest, a tiny shrew is lighter than a nickel: meet a brand-new species
//                   from Colorado, 1.1 to 3 grams, living in mixed conifer forests of the southern San Juan Mountains.
//   Transformation: a surprisingly tiny skull with unusual teeth in 2012 was the clue; skull scans and DNA showed a
//                   distinct species; only nine have been found, and it is the first new US land mammal from newly
//                   collected specimens since a pocket mouse in 1938.
//   Payoff:         its known range is small and much is still unknown; what else is hiding? The shrew peeks out of the
//                   leaves and Mike waves.
// The token: the shrew (1, 2, 3, 4, 7, 10) and the nickel (1, 3).
//
// Honesty: every shot is an ARTIST'S IMPRESSION; the coat is not the species' exact coat; the skulls, the CT scan and
// the DNA tree are illustrative and conceptual (no data); the compared quantity is MASS, not size; nine is a sampling
// result, not a population; the habitat outline is illustrative; no formal conservation status is claimed.
//
// Clock: the narration (Kokoro, voice af_heart; films/shrew/narration.json, baked in shrewVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) just before its line, and each event lands on the word
// that names it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./shrewVoice";
import { shrewScore } from "./shrewScore";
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
import { buildWorld, showOnly, floorH, landH, outlookTop, HIDE, PATCH, type World, type Shrew, type ShrewPose } from "./shrewWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 76 * BEAT;                                                             // the voice (1284) up to the beat: 1292
const CUTS = [0, 7, 15, 20, 26, 35, 43, 50, 60, 67].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["LIGHTER THAN A COIN!", "A BRAND-NEW SPECIES", "1.1–3 GRAMS", "HIDDEN IN THE MOUNTAINS", "A CLUE IN 2012", "DNA + TINY TEETH", "ONLY 9 DOCUMENTED", "FIRST SINCE 1938", "MORE TO DISCOVER", "WHAT'S STILL HIDING?"];
const TITLE_ACCENT = ["#ffd34a", "#5fe39a", "#5fe39a", "#7fe7ff", "#ffb347", "#7fe7ff", "#ffd34a", "#ffb347", "#5fe39a", "#ffd34a"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
const AT = (frame: number, cut: number) => frame - CUTS[cut];

// ---------------------------------------------------------------- shared helpers

// ---------------------------------------------------------------- shared helpers
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
type Sky = { top?: string; mid?: string; low?: string };
const SPACE: Sky = { top: "#7fc4ee", mid: "#cfe6f2", low: "#f2e2c8" };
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
const NOTE = ["ARTIST'S IMPRESSION · ILLUSTRATIVE COMPARISON", "ARTIST'S IMPRESSION · NOT THE EXACT COAT", "ARTIST'S IMPRESSION · ILLUSTRATIVE SCALE", "ARTIST'S IMPRESSION",
  "ILLUSTRATIVE SKULLS · NOT THE SPECIMENS", "CONCEPTUAL · NOT REAL SCANS OR DATA", "ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION", "ILLUSTRATIVE AREA · NOT A RANGE MAP", "ARTIST'S IMPRESSION"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#7fe7ff", k: seg(l, 4, 10), px: 22 });
const FOREST: Sky = { top: "#f0c47e", mid: "#e8d4a8", low: "#c9ad82" };
const SKY: Sky = { top: "#5f9fd8", mid: "#b8d4ea", low: "#e6e2d2" };
const LAB: Sky = { top: "#1e3438", mid: "#2c4a4e", low: "#1a2c30" };
const STUDIO: Sky = { top: "#0e1a2c", mid: "#16243a", low: "#0c1626" };
const MUSEUM: Sky = { top: "#0b1a1e", mid: "#12282e", low: "#091416" };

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
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "shrewWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "shrewCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 400));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  const P = w.props;
  for (const o of [w.shrew.root, w.shrew2.root, w.balance.root, w.nickel, w.nickel2, w.floor.root, w.land.root, w.lab.root, w.ct.root, w.ct.spin, w.ct.holo, w.tree.root, w.tree.helix, w.museum.root, w.studio.root, w.studio.holo, w.land.patch, P.magnifier]) {
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); }
  w.ct.holo.position.set(0, w.ct.Y + 1.3, 0); w.ct.holo.scale.setScalar(0.7); w.ct.holo.visible = true; w.ct.plane.position.set(0, w.ct.Y, 0);
  w.tree.helix.position.set(-2.0, 1.2, -0.4); w.tree.set(1, 0);
  w.studio.holo.position.set(0, 1.55, -0.6); w.studio.holo.visible = true; w.studio.setHolo(0);
  for (const c of w.studio.root.children) c.visible = true;
  { const pt = w.land.patch; pt.position.set(PATCH.x, landH(PATCH.x, PATCH.z) + 1.5, PATCH.z); }
  w.balance.set(0); w.floor.stump.visible = true; w.land.patch.visible = false;
  w.museum.pages.forEach((pg) => { pg.rotation.set(-0.25, 0, 0); });
  w.key.color.set("#ffe2b0"); w.fog.near = 200; w.fog.far = 400; w.fog.color.set("#e8d6b0");
  for (const m of P.rings) { (m.material as THREE.MeshBasicMaterial).opacity = 0; m.position.set(0, -300, 0); }
  for (let k = 0; k < 48; k++) P.dots.setMatrixAt(k, new THREE.Matrix4().makeScale(0, 0, 0));
  const out = fn(w, f, local, cam, len);
  P.dots.instanceMatrix.needsUpdate = true;
  cam.far = out.far ?? 400; cam.near = (out.far ?? 400) > 1000 ? 0.3 : 0.02;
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

const holdLens = (w: World, ball: THREE.Vector3, lens: THREE.Vector3, sc: number, k: number) => {
  const mg = w.props.magnifier, dir = lens.clone().sub(ball).normalize(), z = v3(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize(), x = new THREE.Vector3().crossVectors(dir, z);
  mg.visible = k > 0.001; mg.position.copy(lens).addScaledVector(dir, -0.42 * sc); mg.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, dir, z)); mg.scale.setScalar(Math.max(0.001, sc * k));
  return mg.position.clone().addScaledVector(dir, 0.06 * sc);
};
const fogAt = (w: World, color: string, near: number, far: number) => { w.fog.color.set(color); w.fog.near = near; w.fog.far = far; };
const putShrew = (S: Shrew, f: number, p: THREE.Vector3, yaw: number, s: number, o: ShrewPose = {}) => { S.root.visible = true; S.root.position.copy(p); S.root.rotation.set(0, yaw, 0); S.root.scale.setScalar(s); S.set(f, o); S.root.updateMatrixWorld(true); };
const onFloor = (x: number, z: number) => v3(x, floorH(x, z), z);
const snoutOf = (S: Shrew) => wp(S.nose);
const ST = v3(-0.4, 1.0, 0.6);                                                  // the stump top centre

// 1 · LIGHTER THAN A COIN! On a cut stump in the forest, a miniature brass balance: a tiny shrew sits calmly on one broad
// pan, a nickel on the other, and the coin side sinks. Mike looks, amazed. Quick push in. An illustrative comparison.
const M1: V3 = [0.5, 1.0, -0.95];
const s1: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "balance", "shrew", "nickel", "sparkles", "rings"]);
  const Bl = w.balance; Bl.root.position.set(ST.x + 0.25, ST.y, ST.z - 0.35);
  const tilt = -0.2 * tween(l, 14, 44, E.outBack) + 0.025 * Math.sin(l / 5) * Math.exp(-Math.max(0, l - 44) / 18) * seg(l, 14, 44);
  Bl.set(tilt); Bl.root.updateMatrixWorld(true);
  const panL = Bl.root.localToWorld(Bl.pans[0].position.clone()).add(v3(0, 0.04, 0)), panR = Bl.root.localToWorld(Bl.pans[1].position.clone()).add(v3(0, 0.04, 0));
  putShrew(w.shrew, f, panL.clone().add(v3(0.1, 0, 0.05)), -0.4, 0.62, { curl: 1.2, sniff: 0.8 });
  const N = w.nickel; N.visible = true; N.position.copy(panR); N.scale.setScalar(1.2); N.rotation.set(0, 0.6, 0);
  const sn = snoutOf(w.shrew), ball = ballAt(f, M1), pt = tween(l, AT(104, 0), AT(104, 0) + 8, E.outBack);
  poseMike(w, f, { at: M1, yaw: -0.2, look: l < AT(95, 0) ? sn : panR, surprise: 0.6 * seg(l, AT(87, 0), AT(92, 0)), lean: 0.1 * pt, joy: l > AT(104, 0) + 4,
    arms: { right: { target: reach(ball, panR, 0.55), weight: pt } } });
  if (l > AT(104, 0)) sparkle(w, f, panR.clone().add(v3(0, 0.12, 0)), 0.25, 8, 1, 0.3);
  ringsAt(w, l, { at: panR.clone().add(v3(0, 0.03, 0)), starts: [AT(104, 0), AT(104, 0) + 10], speed: 0.02, life: 22, color: "#ffd36a", opacity: 0.6, max: 0.45 });
  lightAt(w, v3(ST.x, 2, ST.z), { from: v3(4, 9, 6), key: 1.15, fill: 0.95, rimA: 1.2 });
  fogAt(w, "#dcc496", 14, 70);
  const t = tween(l, 0, len - 4, E.outCubic), p = v3(0.3, 2.3, 7.6).lerp(v3(0.05, 2.05, 5.0), t), c = v3(-0.2, 1.55, 0.0).lerp(v3(-0.15, 1.75, 0.0), t);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: FOREST, vig: 0.26, labels: [
    { at: sn.clone().add(v3(0, 0.08, 0)), text: "A TINY SHREW", color: "#5fe39a", k: seg(l, AT(49, 0), AT(49, 0) + 8), dx: 60, dy: -200 },
    { at: panR.clone().add(v3(0, 0.05, 0)), text: "A US NICKEL · 5 g", color: "#ffd34a", k: seg(l, AT(104, 0), AT(104, 0) + 8), dx: -80, dy: 170 },
  ], pills: [TOP(l, "LESS THAN A NICKEL", "#ffd34a", AT(87, 0), 9999, 32)] };
};

// 2 · A BRAND-NEW SPECIES. The shrew darts through leaf litter; Mike crouches nearby at a respectful distance. Low
// tracking shot.
const M2: V3 = [1.3, 0, -2.2];
const s2: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "shrew", "sparkles"]); w.floor.stump.visible = false;
  const x = -3.2 + 0.042 * l - 0.6 * seg(l, 70, 90) * 0, z = -0.6 + 0.25 * Math.sin(l / 22), pause = seg(l, 60, 66) * (1 - seg(l, 92, 98));
  const xs = -3.2 + 0.042 * Math.min(l, 60) + 0.042 * Math.max(0, l - 95) + 0.006 * Math.max(0, Math.min(l, 95) - 60);
  void x;
  putShrew(w.shrew, f, onFloor(xs, z), -0.25 * Math.cos(l / 22), 0.85, { run: 1 - pause, sniff: 0.4 + pause, look: pause * 0.5 });
  const sn = snoutOf(w.shrew);
  poseMike(w, f, { at: [M2[0], floorH(M2[0], M2[2]), M2[2]], yaw: -0.68, look: sn, squash: 0.12, lift: -0.04, lean: 0.25, joy: l > AT(199, 1) });
  lightAt(w, v3(0, 0.3, 0), { from: v3(-4, 7, 6), key: 1.15, fill: 0.9, rimA: 1.3 });
  fogAt(w, "#dcc496", 12, 60);
  const cx = Math.min(xs + 0.8, 2.0);
  return { cam: look([cx + 0.4, 0.55, 3.3], [cx - 0.1, 0.3, -0.7], 46), bg: FOREST, vig: 0.26, labels: [
    { at: sn.clone().add(v3(0, 0.1, 0)), text: "MIIPUVUCHI SHREW", color: "#5fe39a", k: seg(l, AT(144, 1), AT(144, 1) + 8), dx: -20, dy: -230 },
  ], pills: [TOP(l, "SOREX MIIPUVUCHI", "#5fe39a", AT(160, 1), AT(210, 1) - 4, 32), TOP(l, "SHREWS ARE NOT RODENTS", "#ffd34a", AT(210, 1), 9999, 30)] };
};

// 3 · 1.1–3 GRAMS. Neutral pedestals: the shrew on one, a nickel on the other (true relative size); Mike presents a
// hologram balance that tips toward the coin. Macro orbit.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "studio", "shrew", "nickel", "sparkles"]);
  putShrew(w.shrew, f, v3(-0.9, 0.5, 0.12), 0.9, 0.8, { curl: 1.0, sniff: 0.9 });
  const N = w.nickel; N.visible = true; N.position.set(0.95, 0.5, 0.05); N.scale.setScalar(1.08); N.rotation.set(0, 0.3, 0);
  const k = tween(l, 4, 16, E.outBack); w.studio.holo.scale.setScalar(Math.max(0.001, k)); w.studio.setHolo(-0.22 * tween(l, AT(293, 2), AT(311, 2), E.outBack));
  const ball = ballAt(f, [0, 0, -1.0]);
  poseMike(w, f, { at: [0, 0, -1.0], yaw: 0, look: v3(0, 1.5, -0.6), joy: l > AT(311, 2), arms: { right: { target: ball.clone().add(v3(0.35, 0.45, 0.2)), weight: k }, left: { target: ball.clone().add(v3(-0.35, 0.45, 0.2)), weight: k } } });
  if (l > AT(311, 2)) sparkle(w, f, v3(0.95, 0.6, 0.05), 0.25, 8, 3, 0.25);
  w.key.color.set("#fff1dc"); lightAt(w, v3(0, 0.6, 0), { from: v3(3, 6, 5), key: 1.05, fill: 0.8, rimA: 1.5 });
  const a = -0.3 + 0.6 * tween(l, 0, len, E.inOutSine), R = 4.4;
  return { cam: look([Math.sin(a) * R, 1.6, Math.cos(a) * R], [0, 0.85, -0.25], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: wp(w.shrew.body).add(v3(0, 0.12, 0)), text: "1.1–3 g", color: "#5fe39a", k: seg(l, AT(275, 2), AT(275, 2) + 8), dx: 110, dy: -230 },
    { at: v3(0.95, 0.53, 0.05), text: "NICKEL · 5 g", color: "#ffd34a", k: seg(l, AT(293, 2), AT(293, 2) + 8), dx: -130, dy: -300 },
  ], pills: [TOP(l, "MASS, NOT SIZE", "#7fe7ff", AT(304, 2), 9999, 32)] };
};

// 4 · HIDDEN IN THE MOUNTAINS. A crane down over the southern San Juan Mountains to the mixed conifer forest, then down
// on the forest floor, where the shrew noses beneath fallen needles.
const CUT4 = 72;
const s4: ShotFn = (w, f, l, cam, len) => {
  const pills = [TOP(l, "MIXED CONIFER FORESTS", "#5fe39a", AT(360, 3), AT(405, 3) - 4, 32), TOP(l, "SAN JUAN MOUNTAINS · COLORADO", "#ffd34a", AT(405, 3), 9999, 30)];
  if (l < CUT4) {
    showOnly(w, ["land"]);
    lightAt(w, v3(0, 0, -100), { from: v3(-300, 400, 200), key: 1.2, fill: 1.0, rimA: 0.8 }); w.key.shadow.camera.updateProjectionMatrix();
    fogAt(w, "#c8d8e6", 300, 1600);
    const t = tween(l, 0, CUT4, E.inOutSine), p = v3(-420, 190, 40).lerp(v3(-60, 26, 18), t), c = v3(300, 90, -30).lerp(v3(60, 4, -12), t);
    return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: SKY, vig: 0.2, far: 2600, pills };
  }
  showOnly(w, ["floor", "shrew"]); w.floor.stump.visible = false;
  const u = l - CUT4;
  putShrew(w.shrew, f, onFloor(-0.6 + 0.012 * u, 0.4), 0.3, 0.85, { run: 0.35, sniff: 1, crouch: 0.4 });
  lightAt(w, v3(0, 0.3, 0), { from: v3(-4, 7, 6), key: 1.1, fill: 0.9, rimA: 1.3 }); fogAt(w, "#dcc496", 12, 60);
  const t = tween(u, 0, len - CUT4, E.outCubic);
  return { cam: look([0.9 - 0.3 * t, 1.1 - 0.5 * t, 2.9 - 0.6 * t], [-0.3, -0.12, 0.1], 46), bg: FOREST, vig: 0.26, pills };
};

// 5 · A CLUE IN 2012. A museum research tray: Mike peers through a magnifier at a tiny shrew skull with red-tipped
// teeth; a larger shrew skull lies beside it for comparison. The camera moves from Mike to the skull.
const M5: V3 = [-1.15, 0.62, -1.15];
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "lab", "magnifier", "sparkles"]);
  const L = w.lab, sm = L.small.position.clone(), lg = L.large.position.clone();
  const ball = ballAt(f, M5), lensK = tween(l, AT(515, 4) - 8, AT(515, 4) + 4, E.outBack), grip = holdLens(w, ball, sm.clone().add(v3(0.05, 0.32, 0.1)), 1.2, lensK);
  poseMike(w, f, { at: M5, yaw: 0.75, look: sm, lean: 0.18 * lensK, surprise: 0.4 * seg(l, AT(533, 4), AT(538, 4)) * (1 - seg(l, AT(560, 4), AT(566, 4))), joy: l > AT(576, 4),
    arms: { right: { target: grip, weight: lensK } } });
  if (l > AT(542, 4) && l < AT(542, 4) + 30) sparkle(w, f, sm.clone().add(v3(0, 0.1, 0)), 0.25, 8, 5, 0.18);
  w.key.color.set("#fff1dc"); lightAt(w, v3(-0.3, 0.8, 0), { from: v3(2, 6, 5), key: 1.05, fill: 0.9, rimA: 1.2 });
  const t = tween(l, 6, AT(542, 4), E.inOutSine), p = v3(-1.5, 1.55, 2.6).lerp(v3(-0.3, 1.85, 3.5), t), c = v3(-1.1, 1.15, -1.0).lerp(v3(-0.35, 0.72, -0.3), t);
  const teeth = L.small.localToWorld(v3(0.6, -0.12, 0));
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: LAB, vig: 0.3, exposure: 1.02, labels: [
    { at: sm.clone().add(v3(-0.05, 0.12, 0)), text: "A TINY SKULL", color: "#ffd34a", k: seg(l, AT(542, 4), AT(542, 4) + 8), dx: 40, dy: -280 },
    { at: teeth, text: "UNUSUAL TEETH", color: "#ff8f7a", k: seg(l, AT(563, 4), AT(563, 4) + 8), dx: 60, dy: 150 },
    { at: lg.clone().add(v3(0.1, 0.18, 0)), text: "A LARGER SHREW", color: "#7fe7ff", k: seg(l, AT(554, 4), AT(554, 4) + 8), dx: -150, dy: -170 },
  ], pills: [TOP(l, "2012 · A SURPRISING SPECIMEN", "#ffd34a", AT(458, 4), 9999, 30)] };
};

// 6 · DNA + TINY TEETH. A conceptual micro-CT ring turns around the skull and a hologram reconstruction appears; match
// cut to an abstract DNA tree that grows until one gold branch stands apart. No names, no data.
const CUT6 = AT(633, 5) - 4;
const s6: ShotFn = (w, f, l, cam, len) => {
  if (l < CUT6) {
    showOnly(w, ["studio", "ct"]); w.studio.holo.visible = false;
    for (const pd of w.studio.root.children) if ((pd as THREE.Mesh).geometry?.type === "CylinderGeometry") pd.visible = false;
    const C = w.ct; C.spin.rotation.z = f * 0.25; C.plane.position.x = -0.5 + 1.0 * ((l / 26) % 1);
    const hk = tween(l, AT(615, 5) - 4, AT(615, 5) + 8, E.outBack); C.holo.visible = hk > 0.01; C.holo.scale.setScalar(Math.max(0.001, 0.7 * hk)); C.holo.rotation.y = l * 0.03; C.holo.position.y = C.Y + 1.05;
    w.key.color.set("#eef6ff"); lightAt(w, v3(0, C.Y, 0), { from: v3(3, 6, 5), key: 1.0, fill: 0.8, rimA: 1.5 });
    const t = tween(l, 0, CUT6, E.inOutSine);
    return { cam: look([3.0 - 0.5 * t, 1.9 + 0.2 * t, 3.9 - 0.4 * t], [0, 1.6 + 0.15 * t, 0], 46), bg: STUDIO, vig: 0.3, labels: [
      { at: C.holo.position.clone().add(v3(0, 0.25, 0)), text: "SKULL SCANS", color: "#7fe7ff", k: seg(l, AT(615, 5), AT(615, 5) + 8), dx: 190, dy: 90 },
    ], pills: [TOP(l, "MICRO-CT · CONCEPTUAL", "#7fe7ff", 6, 9999, 30)] };
  }
  showOnly(w, ["studio", "tree", "mike", "sparkles", "rings"]); w.studio.holo.visible = false;
  for (const pd of w.studio.root.children) if ((pd as THREE.Mesh).geometry?.type === "CylinderGeometry") pd.visible = false;
  const u = l - CUT6, T = w.tree; T.root.position.set(0.25, 0.25, -0.8); T.set(Math.min(1, u / 52), f); T.root.updateMatrixWorld(true);
  const tip = T.root.localToWorld(T.tip.clone()), ball = ballAt(f, [-0.95, 0, 0.6]), pt = tween(l, AT(689, 5), AT(689, 5) + 8, E.outBack);
  poseMike(w, f, { at: [-0.95, 0, 0.6], yaw: 0.5, look: tip, joy: l > AT(700, 5), arms: { right: { target: reach(ball, tip, 0.55), weight: pt } } });
  if (l > AT(689, 5)) sparkle(w, f, tip, 0.3, 10, 7, 0.3);
  ringsAt(w, l, { at: tip, q: new THREE.Quaternion(), starts: [AT(689, 5), AT(689, 5) + 10], speed: 0.02, life: 24, color: "#ffd34a", opacity: 0.7, max: 0.5 });
  lightAt(w, v3(0, 1, 0), { from: v3(3, 6, 5), key: 1.0, fill: 0.8, rimA: 1.5 });
  const t = tween(u, 0, len - CUT6, E.inOutSine);
  return { cam: look([-0.2, 1.7, 7.2 - 0.6 * t], [-0.25, 1.3, -0.6], 46), bg: STUDIO, vig: 0.3, labels: [
    { at: tip.clone().add(v3(0, 0.12, 0)), text: "A DISTINCT SPECIES", color: "#ffd34a", k: seg(l, AT(689, 5), AT(689, 5) + 8), dx: -200, dy: 110 },
  ], pills: [TOP(l, "DNA · A SEPARATE BRANCH", "#ffd34a", AT(644, 5), 9999, 30)] };
};

// 7 · ONLY 9 DOCUMENTED. Mike on the forest floor looks across the vast, tall forest while one shrew scurries under the
// leaves into a leaf pile: easy to miss. Slow pullback.
const M7: V3 = [-0.85, 0, 0.6];
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "shrew"]); w.floor.stump.visible = false;
  const hide = seg(l, 70, 92), sp = v3(-0.4 + 0.032 * Math.min(l, 70), 0, 0.1 - 0.008 * Math.min(l, 70)).lerp(HIDE.clone().add(v3(-0.15, 0, 0.2)), hide);
  putShrew(w.shrew, f, onFloor(sp.x, sp.z).add(v3(0, -0.12 * hide, 0)), 0.15, 0.8, { run: 1 - hide, sniff: 0.5, crouch: hide });
  w.shrew.root.visible = hide < 0.98;
  poseMike(w, f, { at: [M7[0], floorH(M7[0], M7[2]), M7[2]], yaw: 1.2, look: l < 72 ? snoutOf(w.shrew) : v3(-2, 6, -20), tilt: 0.1 * seg(l, 72, 90) });
  lightAt(w, v3(0, 0.5, -2), { from: v3(-6, 10, 4), key: 1.1, fill: 0.95, rimA: 1.4 });
  fogAt(w, "#dcc496", 16, 80);
  const t = tween(l, 0, len, E.inOutSine);
  return { cam: look([0.15 + 0.1 * t, 1.0 + 0.9 * t, 4.6 + 2.6 * t], [0.35, 0.1 + 0.5 * t, -3], 46), bg: FOREST, vig: 0.26,
    pills: [TOP(l, "125,000+ TRAP-NIGHTS OF SURVEYS", "#7fe7ff", AT(747, 6), AT(789, 6) - 4, 28), TOP(l, "ONLY 9 FOUND SO FAR", "#ffd34a", AT(789, 6), 9999, 32)] };
};

// 8 · FIRST SINCE 1938. In a museum gallery: the new shrew model under glass (2026), a desk calendar whose blank pages
// flip backward, and an archival sepia pocket-mouse illustration (1938). A gentle lateral slide from right to left.
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["museum", "mike"]);
  const Mu = w.museum; Mu.figure.set(f, { sniff: 0.3 }); Mu.root.updateMatrixWorld(true);
  const fk = seg(l, AT(897, 7), AT(957, 7));
  Mu.pages.forEach((pg, i) => { const s0 = i / Mu.pages.length, u = Math.min(1, Math.max(0, fk * Mu.pages.length - (Mu.pages.length - 1 - i))); void s0; pg.rotation.x = -0.25 + u * -(Math.PI - 0.5); });
  poseMike(w, f, { at: [1.05, 0, 0.05], yaw: l < AT(924, 7) ? 0.3 : -0.4, look: l < AT(924, 7) ? Mu.domeAt.clone().add(v3(0, 0.3, 0)) : Mu.frameAt, joy: l > AT(976, 7) });
  lightAt(w, v3(0, 1.2, -0.8), { from: v3(2, 7, 6), key: 1.05, fill: 0.85, rimA: 1.3 });
  const x = 2.1 - 4.2 * tween(l, 4, len - 8, E.inOutSine);
  return { cam: look([x * 0.9 + 0.2, 1.75, 3.6], [x * 0.95, 1.2, -1.0], 46), bg: MUSEUM, vig: 0.3, labels: [
    { at: Mu.domeAt.clone().add(v3(0, 0.55, 0)), text: "2026 · THIS SHREW", color: "#5fe39a", k: seg(l, AT(888, 7), AT(888, 7) + 8), dx: 0, dy: -260 },
    { at: Mu.frameAt.clone().add(v3(0, -0.66, 0.1)), text: "1938 · A POCKET MOUSE", color: "#ffb347", k: seg(l, AT(976, 7) - 6, AT(976, 7) + 2), dx: 0, dy: 110 },
  ], pills: [TOP(l, "FROM NEWLY COLLECTED SPECIMENS", "#7fe7ff", AT(924, 7), 9999, 28)] };
};

// 9 · MORE TO DISCOVER. From a rocky outlook Mike looks across the valley; a wide aerial sweep over mountains and patchy
// forest, where a small glowing outline marks an illustrative patch of habitat.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["land", "mike"]);
  const top = outlookTop(), ms = 1.0;
  poseMike(w, f, { at: [top.x, top.y, top.z], scale: ms, yaw: 1.1, look: PATCH });
  const pk = seg(l, AT(1067, 8) - 6, AT(1067, 8) + 6); w.land.patch.visible = pk > 0.01; w.land.patch.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * pk));
  lightAt(w, v3(0, 0, -60), { from: v3(-300, 420, 260), key: 1.2, fill: 1.0, rimA: 0.8 });
  fogAt(w, "#c8d8e6", 300, 1600);
  const t = tween(l, 8, len, E.inOutSine), p = top.clone().add(v3(5, 2.2, 5.5)).lerp(v3(-10, 120, 130), t), c = top.clone().add(v3(0, 0.2, 0)).lerp(PATCH.clone().add(v3(0, landH(PATCH.x, PATCH.z), 0)), Math.min(1, t * 1.4));
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: SKY, vig: 0.22, far: 2600, labels: [
    { at: w.land.patch.position.clone().add(v3(0, 6, 0)), text: "ILLUSTRATIVE AREA", color: "#ffd34a", k: seg(l, AT(1067, 8), AT(1067, 8) + 8) * seg(t, 0.4, 0.5), dx: 0, dy: -200 },
  ], pills: [TOP(l, "A SMALL KNOWN RANGE", "#ffd34a", AT(1046, 8), AT(1093, 8) - 4, 32), TOP(l, "POPULATION STILL UNKNOWN", "#7fe7ff", AT(1093, 8), 9999, 30)] };
};

// 10 · WHAT'S STILL HIDING? Golden light through the conifers; the shrew peeks out from a leaf pile; Mike waves. Pull
// back to the tall forest.
const M10: V3 = [0.6, 0, -1.6];
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["mike", "floor", "shrew", "sparkles"]); w.floor.stump.visible = false;
  const peek = tween(l, AT(1182, 9), AT(1187, 9) + 6, E.outBack);
  putShrew(w.shrew, f, HIDE.clone().add(v3(-0.55, floorH(HIDE.x, HIDE.z) - 0.25 + 0.25 * peek, 0.45)), 2.4, 1.0, { sniff: 1, rear: 0.25 * peek, look: 0.3 });
  const sn = snoutOf(w.shrew), ball = ballAt(f, [M10[0], floorH(M10[0], M10[2]), M10[2]]);
  const wv = tween(l, AT(1211, 9) - 4, AT(1211, 9) + 6, E.outBack) * (1 - tween(l, len - 22, len - 10, E.inOutSine));
  poseMike(w, f, { at: [M10[0], floorH(M10[0], M10[2]), M10[2]], yaw: l < AT(1211, 9) - 4 ? 0.83 : 0.3, look: l < AT(1211, 9) - 4 ? sn : v3(0.6, 1.0, 6), joy: l > AT(1187, 9) + 4, arms: wv > 0 ? { right: { target: wave(ball, l, 1.5), weight: wv } } : {} });
  if (peek > 0.5 && l < AT(1211, 9)) sparkle(w, f, sn.clone().add(v3(0, 0.1, 0)), 0.25, 8, 9, 0.2);
  lightAt(w, v3(1, 0.5, 0), { from: v3(-6, 9, -4), key: 1.25, fill: 0.85, rimA: 1.6 }); w.key.color.set("#ffd9a0");
  fogAt(w, "#e6c48e", 16, 80);
  const t = tween(l, 6, len - 4, E.inOutCubic), p = v3(1.6, 0.9, 3.2).lerp(v3(1.45, 1.4, 5.2), t), c = v3(1.3, 0.35, -0.8).lerp(v3(1.3, 0.45, -2), t);
  return { cam: look(p.toArray() as V3, c.toArray() as V3, 46), bg: FOREST, vig: 0.26, pills: [TOP(l, "NATURE STILL HAS SECRETS", "#ffd34a", AT(1176, 9), 9999, 30)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = shrewScore(), MUSIC = filmAudio(SCORE, N / FPS);
// soft, non-diegetic accents only
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 104, kind: "chime", variant: "sparkle", label: "lighter than a nickel" },
  { frame: 144, kind: "pop", label: "meet the shrew" },
  { frame: 293, kind: "chime", variant: "glint", label: "the balance tips" },
  { frame: 542, kind: "chime", variant: "glint", label: "a tiny skull" },
  { frame: 631, kind: "whoosh", variant: "soft", label: "match cut to DNA" },
  { frame: 689, kind: "chime", variant: "sparkle", label: "a distinct species" },
  { frame: 976, kind: "chime", variant: "glint", label: "1938" },
  { frame: 1067, kind: "chime", variant: "glint", label: "a small range" },
  { frame: 1187, kind: "pop", label: "peek" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const shrew: Film = {
  meta: { title: "Scientists Discovered a Mammal Lighter Than a Coin!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 100,
    score: { tempo: BPM, form: "tiny meet grams mountains clue scans nine first more finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
