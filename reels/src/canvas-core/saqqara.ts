// EGYPT'S 3,200-YEAR-OLD ROYAL DISCOVERY! A ~44 s vertical (9:16) 3D cartoon explainer about the burial shaft announced
// at South Saqqara on 21 December 2026 by Egypt's Ministry of Tourism and Antiquities (a joint mission of the Supreme
// Council of Antiquities and Misr University for Science and Technology): three sarcophagi linked to Queen Isetnofret
// and her son Prince Khaemwaset, a son of Ramses II, with alabaster vessels and amulets; narrated.
//
// Story in three sentences:
//   Setup:          Egypt has revealed a royal discovery about 3,200 years old: at Saqqara, near ancient Memphis, a
//                   burial shaft about eleven metres deep.
//   Transformation: inside, three sarcophagi linked to Ramses the Great's family: one of pink granite bearing Queen
//                   Isetnofret's name, two naming her son, Prince Khaemwaset, a high priest who restored older monuments;
//                   alabaster vessels and amulets of turquoise and carnelian.
//   Payoff:         experts are still studying everything: what else might Egypt's sands still hold?
// The token: the pink granite sarcophagus (1, 4, 5, 10) and the gold of discovery (the pin, the gauge, the cartouche).
//
// Honesty: every image is an artist's impression. The chamber, the cross-section (only its ~11 m depth is reported) and
// the arrangement of the sarcophagi are conceptual, not the real site; the carvings are decorative with an EMPTY
// cartouche (no invented inscriptions); the prince is a cartoon after his ancient statues, not a portrait; the
// restoration scene is conceptual; "early archaeologist" is flagged as a modern nickname; the objects are generic shapes,
// not replicas; nothing is said about human remains, which the announcement did not describe.
//
// Clock: the narration (Kokoro, voice af_heart; films/saqqara/narration.json, baked in saqqaraVoice.ts) is measured first;
// every cut sits on the ~105.9 bpm grid (a beat = 17 frames) at its line, and each event lands on the word that names
// it. Every value is set from the frame; nothing reads a clock.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./saqqaraVoice";
import { saqqaraScore } from "./saqqaraScore";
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
import { buildWorld, showOnly, mapXY, SAQQARA, SEC, posePerson, type World, type Sarc, type Person, type PersonPose } from "./saqqaraWorld";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 17, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: ~105.9 bpm (the brief asks 105)
const T = VOICE.timing;
const N = 77 * BEAT;                                                             // the voice (1301) up to the beat: 1309
const CUTS = [0, 10, 19, 24, 32, 40, 48, 54, 64, 68].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["3,200-YEAR-OLD SECRET", "SAQQARA, EGYPT", "11 METRES UNDERGROUND", "THREE ROYAL SARCOPHAGI", "QUEEN ISETNOFRET", "PRINCE KHAEMWASET", "AN ANCIENT PRESERVATION PIONEER", "ANCIENT CRAFTSMANSHIP", "A MYSTERY STILL UNFOLDING", "WHAT ELSE IS BURIED?"];
const TITLE_ACCENT = ["#ffc94a", "#5fe3c0", "#ffd34a", "#ff9ab0", "#ff9ab0", "#7fe7ff", "#ffb347", "#5fe3c0", "#c9a7ff", "#ffc94a"];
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
const NOTE = ["ARTIST'S IMPRESSION · NOT THE REAL CHAMBER", "ARTIST'S IMPRESSION · SIMPLIFIED MAP", "ILLUSTRATIVE · NOT TO SCALE · NOT A SITE PLAN", "ARTIST'S IMPRESSION · NOT THE REAL ARRANGEMENT",
  "ARTIST'S IMPRESSION · DECORATIVE CARVINGS, NOT REAL TEXT", "ARTIST'S IMPRESSION · CARVINGS ILLUSTRATIVE", "ARTIST'S IMPRESSION · A CONCEPTUAL SCENE", "ARTIST'S IMPRESSION · NOT REPLICAS OF THE FINDS",
  "ARTIST'S IMPRESSION", "ARTIST'S IMPRESSION"];
const ILLUS = (i: number, l: number, note?: string): Pill => ({ x: 0.5, y: 0.805, text: note ?? NOTE[i], color: "#7fe7ff", k: seg(l, 4, 10), px: 22 });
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

const DAWN: Sky = { top: "#33407a", mid: "#d98a78", low: "#ffd09a" };
const DAY: Sky = { top: "#3f7fc8", mid: "#8fc0e8", low: "#f4dcb4" };
const GOLDEN: Sky = { top: "#4a5a9a", mid: "#f0a070", low: "#ffd8a0" };
const CAVE: Sky = { top: "#0c0806", mid: "#1a120c", low: "#2a1c12" };
const GALLERY: Sky = { top: "#140c10", mid: "#22161a", low: "#2e1e18" };
const LAB: Sky = { top: "#0e1a2c", mid: "#1a2240", low: "#2a1f3e" };

// ---------------------------------------------------------------- the frame
type Out = { cam: CamState; exposure?: number; bg?: Sky; vig?: number; labels?: Label[]; pills?: Pill[]; far?: number; note?: string };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "saqqaraWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "saqqaraCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.05, 900));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const s of w.props.sparkles.children) s.visible = false;
  // reset everything a shot may move (so any frame renders the same, in any order)
  for (const o of [w.desert.root, w.desert.step, w.desert.pit, w.chamber.root, w.section.root, ...w.sarcs.map((s) => s.root), w.prince.root, ...w.workers.map((p) => p.root), ...w.sci.map((p) => p.root),
    w.pylon, w.ruin.root, w.trays.root, w.map.root, w.map.pin, w.gallery.root, ...w.gallery.plinths, w.lab.table, w.lab.camera, w.lab.book, w.lab.glass, w.obs.root, w.sunDisc, w.props.dust]) {
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0, "XYZ"); o.quaternion.identity(); o.scale.setScalar(1); }
  w.desert.step.position.set(-4, 0, -60); w.desert.step.scale.setScalar(1.6);
  { const pp = mapXY(...SAQQARA); w.map.pin.position.set(pp.x, pp.y, 0.07); w.map.pin.visible = true; }
  (w.map.glow.material as THREE.MeshBasicMaterial).opacity = 0;
  w.section.set(1); w.ruin.set(1);
  w.gallery.cones.forEach((c) => { (c.material as THREE.MeshBasicMaterial).opacity = 0.06; });
  w.gallery.plinths.forEach((p, k) => p.position.set(50 + k * 4, 0, -50));
  (w.lab.flash.material as THREE.MeshBasicMaterial).color.set("#000000");
  w.chamber.lights.forEach((l) => { l.intensity = 6; });
  w.pylon.traverse((o) => { if (o.name === "flag") o.rotation.set(0, 0, 0); });
  w.key.color.set("#ffe2b0"); w.fog.near = 300; w.fog.far = 600; w.fog.color.set("#e8c29a");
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
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local, out.note)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.02, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, cam, env);
};

// ---------------------------------------------------------------- shot helpers
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const putSarc = (s: Sarc, x: number, y: number, z: number, yaw: number) => { s.root.position.set(x, y, z); s.root.rotation.set(0, yaw, 0); s.root.updateMatrixWorld(true); };
const placeP = (p: Person, at: V3, yaw: number, o: PersonPose) => { p.root.position.set(at[0], at[1], at[2]); p.root.rotation.set(0, yaw, 0); posePerson(p, o); p.root.updateMatrixWorld(true); };
const cartAt = (s: Sarc) => s.cartouche.getWorldPosition(v3(0, 0, 0));
const outdoors = (w: World, sun: THREE.Vector3, size: number, fog = "#f0c8a0", near = 40, far = 260) => { w.sunDisc.position.copy(sun); w.sunDisc.scale.setScalar(size); w.fog.color.set(fog); w.fog.near = near; w.fog.far = far; };

// 1 · 3,200-YEAR-OLD SECRET. Dawn over the Saqqara plateau, a crane down to Mike before the step pyramid; then a
// conceptual rock-cut chamber lit by work lamps, a pink granite sarcophagus in the light.
const s1: ShotFn = (w, f, l, cam, len) => {
  const tIn = AT(100, 0);
  if (l < tIn) {
    showOnly(w, ["desert", "mike", "sunDisc"]);
    outdoors(w, v3(42, 8, -170), 7, "#f2b890");
    poseMike(w, f, { at: [-0.7, 0, 0], yaw: 0.3, look: v3(1.2, 2.4, 6), surprise: 0.45 * sst(30, 44, l) });
    w.key.color.set("#ffc58a"); lightAt(w, v3(0, 1, 0), { from: v3(14, 6, 9), key: 1.25, rimA: 1.0, rimB: 1.4, fill: 0.85 });
    const t = tween(l, 0, tIn, E.inOutCubic), p = v3(0.6, 7.5, 10).lerp(v3(0.5, 1.25, 3.9), t), c = v3(-3, 3.5, -60).lerp(v3(-1.9, 1.6, -40), t);
    return { cam: look(P3(p), P3(c), 46), bg: DAWN, vig: 0.3, far: 900, labels: [], pills: [], note: "ARTIST'S IMPRESSION · SOUTH SAQQARA, STYLISED" };
  }
  const lo = l - tIn, lb = len - tIn;
  showOnly(w, ["chamber", "sarc0", "dust"]);
  putSarc(w.sarcs[0], 0.2, 0, -1.4, -0.15);
  w.props.dust.position.set(0, 1.6, -0.5); w.props.dust.rotation.y = f * 0.003;
  w.key.color.set("#ffb070"); lightAt(w, v3(0.2, 0.6, -1.4), { from: v3(2, 3, 6), key: 0.55, rimA: 0.6, rimB: 0.5, fill: 0.25 });
  const t = tween(lo, 0, lb, E.outCubic), p = v3(1.0, 2.0, 5.6).lerp(v3(0.6, 1.7, 4.4), t);
  return { cam: look(P3(p), [0.15, 0.5, -1.4], 46), bg: CAVE, vig: 0.45, exposure: 1.05, labels: [], pills: [TOP(lo, "ABOUT 3,200 YEARS OLD · 19TH DYNASTY", "#ffc94a", AT(112, 0) - tIn, 9999, 28)] };
};

// 2 · SAQQARA, EGYPT. Mike's holo-map of Egypt and the Nile: a gold pin drops on Saqqara, near ancient Memphis; then
// the plateau, where a timber collar marks the shaft (generic, not the real site).
const s2: ShotFn = (w, f, l, cam, len) => {
  const tB = AT(252, 1);
  if (l < tB) {
    showOnly(w, ["mike", "obs", "map", "sparkles", "rings"]);
    const M = w.map; M.root.position.set(0.3, 1.45, -0.4); const rise = tween(l, 0, 12, E.outBack); M.root.scale.setScalar(0.35 + 0.5 * rise); M.root.updateMatrixWorld(true);
    const tS = AT(182, 1), drop = tween(l, tS - 4, tS + 6, E.outBounce), pp = mapXY(...SAQQARA);
    M.pin.position.set(pp.x, pp.y, 0.07 + 0.9 * (1 - drop)); M.pin.visible = l > tS - 4; M.root.updateMatrixWorld(true);
    const pinW = M.root.localToWorld(pp.clone().add(v3(0, 0, 0.2)));
    (M.glow.material as THREE.MeshBasicMaterial).opacity = 0.5 * sst(tS, tS + 6, l) * (0.7 + 0.3 * Math.sin(f / 4));
    ringsAt(w, l, { at: pinW, q: new THREE.Quaternion(), starts: [tS + 4, tS + 16, tS + 28], speed: 0.02, life: 26, color: "#ffd36a", opacity: 0.8, max: 0.5 });
    if (l > tS && l < tS + 26) sparkle(w, f, pinW, 0.25, 8, 2, 0.25);
    const MK: V3 = [-0.95, 0, 0.35], ball = ballAt(f, MK), pt = tween(l, 6, 16, E.outBack);
    poseMike(w, f, { at: MK, yaw: 0.35, look: pinW, arms: { right: { target: reach(ball, pinW, 0.55), weight: pt } } });
    lightAt(w, v3(0, 1.4, 0), { from: v3(2, 4, 4), key: 1.0, fill: 0.8, rimA: 1.4 });
    const t = tween(l, 4, tB, E.inOutCubic), c = v3(0.0, 1.4, -0.4).lerp(v3(0.15, 1.6, -0.4), t), p = v3(0.0, 1.5, 6.0).lerp(v3(0.1, 1.65, 4.6), t);
    return { cam: look(P3(p), P3(c), 46), bg: LAB, vig: 0.3, labels: [
      { at: M.root.localToWorld(mapXY(32.2, 26.7).add(v3(0, 0, 0.1))), text: "THE NILE", color: "#7fd6ff", k: seg(l, 12, 20) * (1 - seg(l, tS - 6, tS)), dx: 140, dy: 30 },
      { at: pinW, text: "SAQQARA", color: "#ffd34a", k: seg(l, tS + 2, tS + 10), dx: 160, dy: -70 },
    ], pills: [TOP(l, "NEAR ANCIENT MEMPHIS", "#ffd34a", AT(221, 1), 9999, 30)] };
  }
  const lo = l - tB, lb = len - tB, tS = AT(284, 1) - tB;
  showOnly(w, ["desert", "pit", "mike", "sunDisc"]);
  outdoors(w, v3(42, 14, -170), 6, "#f2cca4");
  w.desert.pit.position.set(0.55, 0, -0.5);
  poseMike(w, f, { at: [-0.45, 0, 0.75], yaw: 0.75, look: v3(0.55, 0, -0.5), surprise: 0.35 * sst(tS - 4, tS + 6, lo) });
  w.key.color.set("#ffd29a"); lightAt(w, v3(0, 0.5, 0), { from: v3(10, 10, 8), key: 1.3, rimA: 0.9, rimB: 1.2, fill: 0.85 });
  const t = tween(lo, 0, lb, E.outCubic), p = v3(1.3, 2.5, 6.2).lerp(v3(1.0, 2.1, 5.2), t);
  return { cam: look(P3(p), [0.1, 0.4, -3], 46), bg: DAY, vig: 0.28, far: 900, labels: [
    { at: v3(0.55, 0.05, -0.5), text: "A BURIAL SHAFT", color: "#ffd34a", k: seg(lo, tS, tS + 8), dx: 150, dy: -260 },
  ], pills: [TOP(lo, "SOUTH SAQQARA · AN EGYPTIAN MISSION", "#5fe3c0", 4, 9999, 28)], note: "ARTIST'S IMPRESSION · NOT THE REAL SITE" };
};

// 3 · 11 METRES UNDERGROUND. An illustrative cut through the ground: Mike peers down the shaft at the top, the camera
// descends beside a gauge that fills one metre at a time to about eleven, to a small chamber below.
const s3: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["section", "desert", "mike", "sunDisc"]);
  w.desert.root.position.set(0, -0.02, -212); w.desert.step.position.set(-8, 0, 150); w.desert.step.scale.setScalar(1.2);
  outdoors(w, v3(30, 14, -170), 6, "#f2cca4");
  const tE = AT(349, 2), k = tween(l, 4, tE + 16, E.inOutSine); w.section.set(k);
  poseMike(w, f, { at: [-1.0, 0, -0.45], yaw: 1.25, look: v3(0, -2, -0.4), lean: 0.25 });
  w.key.color.set("#ffd7a0"); lightAt(w, v3(0, -2, 0), { from: v3(3, 4, 8), key: 1.15, fill: 0.9, rimA: 0.8 });
  const t = tween(l, 2, len - 4, E.inOutSine), p = v3(0.3, 0.5, 5.6).lerp(v3(0.4, -3.6, 5.0), t), c = v3(0.0, -0.7, -0.5).lerp(v3(0.35, -4.5, -0.5), t);
  w.section.root.updateMatrixWorld(true);
  const gTip = w.section.gauge.localToWorld(v3(0, -Math.max(0.05, k) * SEC.depth, 0.02));
  return { cam: look(P3(p), P3(c), 46), bg: DAY, vig: 0.3, far: 900, labels: [
    { at: gTip, text: "ABOUT 11 METRES DOWN", color: "#ffd34a", k: seg(l, tE - 2, tE + 6), dx: 250, dy: -120 },
    { at: w.section.root.localToWorld(v3(0.55, -SEC.depth + 0.3, -0.4)), text: "A BURIAL CHAMBER", color: "#ffffff", k: seg(l, AT(371, 2), AT(371, 2) + 8), dx: 80, dy: -230 },
  ], pills: [] };
};

// 4 · THREE ROYAL SARCOPHAGI. A museum-style montage (not the real arrangement): three plinths light up one, two,
// three; two of the boxes are pink granite.
const s4: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["gallery", "sarc0", "sarc1", "sarc2", "mike", "sparkles", "dust"]);
  const P = [v3(-0.9, 0, 0.6), v3(0.3, 0, -1.9), v3(1.4, 0, -4.4)];
  w.gallery.plinths.forEach((p, k) => { p.position.copy(P[k]); p.rotation.y = 0.25; });
  w.sarcs.forEach((s, k) => putSarc(s, P[k].x, 0.45, P[k].z, 0.25));
  const tT = AT(427, 3), on = [tT, tT + 5, tT + 10];
  w.gallery.cones.forEach((c, k) => { (c.material as THREE.MeshBasicMaterial).opacity = 0.08 * sst(on[k], on[k] + 4, l); });
  const lit = sst(tT - 6, tT + 14, l), last = on.filter((t0) => l > t0).length - 1;
  if (last >= 0 && l < on[last] + 22) sparkle(w, f, P[last].clone().add(v3(0, 1.1, 0)), 0.55, 8, 3 + last, 0.3);
  w.props.dust.position.set(0.3, 1.6, -1.6); w.props.dust.rotation.y = f * 0.002;
  w.key.color.set("#ffd6a0"); lightAt(w, v3(0.3, 0.8, -1.9), { from: v3(1, 7, 4), key: 0.35 + 0.9 * lit, fill: 0.35 + 0.45 * lit, rimA: 1.2, rimB: 0.8 });
  poseMike(w, f, { at: [-1.35, 0, 2.3], yaw: 0.75, look: P[1].clone().add(v3(0, 1, 0)), surprise: 0.6 * sst(tT, tT + 8, l) });
  const t = tween(l, 0, len, E.inOutSine), p = v3(-1.4, 3.4, 8.2).lerp(v3(-0.9, 3.0, 7.0), t);
  return { cam: look(P3(p), [0.25, 0.2, -1.6], 46), bg: GALLERY, vig: 0.4, labels: [],
    pills: [TOP(l, "TWO OF THEM ARE PINK GRANITE", "#ff9ab0", AT(447, 3), AT(482, 3), 28), TOP(l, "LINKED TO THE FAMILY OF RAMSES II", "#ffc94a", AT(485, 3), 9999, 28)] };
};

// 5 · QUEEN ISETNOFRET. A slow slide along the pink granite to the cartouche frame where her name and titles are carved
// (the frame is left empty here: no inscription is invented).
const s5: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["gallery", "sarc0", "sparkles", "rings", "dust"]);
  w.gallery.plinths[0].position.set(0, 0, -1);
  const S = w.sarcs[0]; putSarc(S, 0, 0.45, -1, 0);
  const cart = cartAt(S), tN = AT(617, 4), tG = AT(552, 4);
  ringsAt(w, l, { at: cart.clone().add(v3(0, 0, 0.03)), q: new THREE.Quaternion(), starts: [tN, tN + 12], speed: 0.012, life: 24, color: "#ffd36a", opacity: 0.8, max: 0.4 });
  if (l > tN && l < tN + 24) sparkle(w, f, cart, 0.22, 8, 5, 0.2);
  w.props.dust.position.set(0, 1.2, -0.3); w.props.dust.rotation.y = f * 0.002;
  w.key.color.set("#ffd6a0"); lightAt(w, cart, { from: cart.clone().add(v3(2.5, 3, 3)), key: 1.1, fill: 0.6, rimA: 1.2, rimB: 0.8 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(1.1, 1.1, 0.7).lerp(v3(0.3, 1.1, 1.75), t), c = v3(0.75, 0.85, -0.52).lerp(v3(0.05, 0.7, -0.52), t);
  return { cam: look(P3(p), P3(c), 46), bg: GALLERY, vig: 0.38, labels: [
    { at: S.root.localToWorld(v3(0.6, 0.25, 0.48)), text: "PINK GRANITE", color: "#ff9ab0", k: seg(l, tG, tG + 8) * (1 - seg(l, tN - 10, tN - 4)), dx: -220, dy: 60 },
    { at: cart, text: "HER NAME AND TITLES", color: "#ffd34a", k: seg(l, tN, tN + 8), dx: 0, dy: -240 },
  ], pills: [TOP(l, "A ROYAL WIFE OF RAMSES II", "#ff9ab0", AT(628, 4), 9999, 30)] };
};

// 6 · PRINCE KHAEMWASET. The other two boxes carry his name; then an artist's impression of the prince, a priest in
// linen, broad collar and leopard-skin sash, before a temple gateway; Mike looks up at him.
const s6: ShotFn = (w, f, l, cam, len) => {
  const tB = AT(722, 5);
  if (l < tB) {
    showOnly(w, ["gallery", "sarc1", "sarc2", "dust"]);
    const P = [v3(-0.55, 0, -0.2), v3(1.35, 0, -3.2)];
    w.gallery.plinths.forEach((p, k) => { if (k < 2) { p.position.copy(P[k]); p.rotation.y = 0.2; } });
    putSarc(w.sarcs[1], P[0].x, 0.45, P[0].z, 0.2); putSarc(w.sarcs[2], P[1].x, 0.45, P[1].z, 0.2);
    const c1 = cartAt(w.sarcs[1]), c2 = cartAt(w.sarcs[2]);
    w.props.dust.position.set(0.3, 1.4, -1.6); w.props.dust.rotation.y = f * 0.002;
    w.key.color.set("#ffd6a0"); lightAt(w, v3(0.3, 0.8, -1.6), { from: v3(1.5, 6, 5), key: 1.2, fill: 0.7, rimA: 1.2, rimB: 0.9 });
    const t = tween(l, 0, tB, E.outCubic), p = v3(-0.4, 2.6, 6.2).lerp(v3(-0.2, 2.4, 5.4), t);
    return { cam: look(P3(p), [0.4, 0.4, -1.7], 46), bg: GALLERY, vig: 0.38, labels: [
      { at: c1, text: "HIS NAME", color: "#7fe7ff", k: seg(l, AT(693, 5), AT(693, 5) + 8), dx: -140, dy: -170 },
      { at: c2, text: "HIS NAME", color: "#7fe7ff", k: seg(l, AT(701, 5), AT(701, 5) + 8), dx: 120, dy: -180 },
    ], pills: [] };
  }
  const lo = l - tB, lb = len - tB, tN = AT(731, 5) - tB, tP = AT(763, 5) - tB;
  showOnly(w, ["desert", "pylon", "prince", "mike", "sunDisc", "sparkles"]);
  outdoors(w, v3(-50, 22, -170), 6, "#f2d0a8");
  w.pylon.position.set(0, 0, -4.6); w.pylon.traverse((o) => { if (o.name === "flag") o.rotation.y = Math.sin(f / 7 + o.position.x) * 0.35; });
  placeP(w.prince, [0.15, 0, 0.3], -0.2, { armR: [-0.55, -0.4], armL: [-0.2, 0.08], f, seed: 1, headYaw: 0.05 });
  poseMike(w, f, { at: [-0.7, 0, 1.1], yaw: 0.65, look: wp(w.prince.head), joy: lo > tN + 6 });
  if (lo > tN && lo < tN + 26) sparkle(w, f, wp(w.prince.head).add(v3(0, 0.1, 0)), 0.45, 10, 8, 0.25);
  w.key.color.set("#ffe0b0"); lightAt(w, v3(0, 1.2, 0), { from: v3(5, 6, 7), key: 1.25, fill: 0.85, rimA: 1.3, rimB: 1.2 });
  const t = tween(lo, 0, lb, E.inOutSine), p = v3(0.5, 1.9, 5.4).lerp(v3(0.35, 1.8, 4.5), t);
  return { cam: look(P3(p), [-0.05, 0.85, -1], 46), bg: DAY, vig: 0.3, far: 900, labels: [],
    pills: [TOP(lo, "SON OF RAMSES II AND ISETNOFRET", "#7fe7ff", 4, tP - 4, 28), TOP(lo, "HIGH PRIEST OF PTAH AT MEMPHIS", "#ffc94a", tP, 9999, 28)], note: "ARTIST'S IMPRESSION · NOT A PORTRAIT" };
};

// 7 · AN ANCIENT PRESERVATION PIONEER. An older, weathered pyramid; two artisans slide fresh blocks into its gaps
// while the prince directs; the camera tracks past.
const s7: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["desert", "ruin", "workers", "prince", "mike", "sunDisc", "dust"]);
  outdoors(w, v3(48, 18, -170), 6, "#f2d0a8");
  w.desert.step.position.set(30, 0, -90);
  w.ruin.root.position.set(0, 0, -1.6);
  const a = AT(826, 6), b = AT(905, 6), k = seg(l, a, b); w.ruin.set(k);
  const push = (s: number) => -1.25 + 0.12 * Math.sin(f / 5 + s);
  placeP(w.workers[0], [-0.75, 0, 0.5], Math.PI * 0.82, { armL: [push(0), 0.1], armR: [push(1), -0.1], lean: 0.32, walk: (f / 40) % 1, f, seed: 2 });
  placeP(w.workers[1], [0.7, 0, 0.55], -Math.PI * 0.82, { armL: [push(2), 0.1], armR: [push(3), -0.1], lean: 0.34, walk: (f / 40 + 0.5) % 1, f, seed: 3 });
  placeP(w.prince, [2.0, 0, 0.7], -0.85, { armR: [-1.15, -0.25], armL: [-0.2, 0.08], f, seed: 1, headYaw: -0.25 });
  poseMike(w, f, { at: [-1.4, 0, 1.6], yaw: 0.45, look: v3(0, 1.0, -1), joy: l > AT(878, 6) });
  const gi = Math.min(4, Math.floor(k * 5 - 0.001)); if (k > 0 && k < 1) { const g = wp(w.ruin.gaps[Math.max(0, gi)]); if ((k * 5) % 1 > 0.75) sparkle(w, f, g, 0.3, 6, 9 + gi, 0.22); }
  w.props.dust.position.set(0, 0.6, -0.2); w.props.dust.rotation.y = f * 0.004;
  w.key.color.set("#ffe0b0"); lightAt(w, v3(0, 1, -1), { from: v3(6, 7, 6), key: 1.3, fill: 0.85, rimA: 1.2, rimB: 1.2 });
  const t = tween(l, 0, len, E.inOutSine), p = v3(-2.1, 1.8, 6.6).lerp(v3(1.3, 2.0, 6.1), t);
  return { cam: look(P3(p), P3(v3(-0.35 + 0.7 * t, 1.25, -1.2)), 46), bg: DAY, vig: 0.3, far: 900, labels: [],
    pills: [TOP(l, "HE RESTORED OLDER PYRAMIDS AND TEMPLES", "#ffc94a", AT(829, 6), AT(864, 6), 26), TOP(l, "\u201CEARLY ARCHAEOLOGIST\u201D IS A MODERN NICKNAME", "#7fe7ff", AT(869, 6), 9999, 25)] };
};

// 8 · ANCIENT CRAFTSMANSHIP. A macro orbit over archive trays: pale banded alabaster vessels, then small amulets of
// turquoise and carnelian and a string of blue faience beads (generic shapes, not the finds).
const s8: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["obs", "lab", "trays", "sparkles", "dust"]);
  w.obs.root.position.set(0, 0, -1.2);
  w.trays.root.position.set(0, 0.86, 0); w.scene.updateMatrixWorld(true);
  const tA = AT(966, 7), tM = AT(1014, 7), tT = AT(1033, 7), tC = AT(1055, 7);
  const tur = wp(w.trays.tur.children[0]), car = wp(w.trays.car.children[0]), ala = wp(w.trays.alab).add(v3(0, 0.25, 0));
  const pan = sst(tM - 20, tM + 4, l), a = -0.35 + 0.5 * tween(l, 0, len, E.inOutSine);
  const c = v3(-0.8, 1.05, 0).lerp(v3(0.82, 0.98, 0), pan), d = 1.55 - 0.25 * sst(tT - 10, tT + 10, l), p = c.clone().add(v3(Math.sin(a) * d, 0.75, Math.cos(a) * d));
  w.props.dust.position.copy(c); w.props.dust.scale.setScalar(0.5); w.props.dust.rotation.y = f * 0.003;
  w.key.color.set("#ffe6c0"); lightAt(w, c, { from: c.clone().add(v3(1.5, 3, 2.5)), key: 1.15, fill: 0.7, rimA: 1.4, rimB: 1.0 });
  if (l > tT - 2 && l < tT + 20) sparkle(w, f, tur, 0.18, 8, 6, 0.16); else if (l > tC - 2 && l < tC + 22) sparkle(w, f, car, 0.18, 8, 7, 0.16);
  return { cam: look(P3(p), P3(c), 46), bg: LAB, vig: 0.34, labels: [
    { at: ala, text: "ALABASTER VESSELS", color: "#fff2d0", k: seg(l, tA, tA + 8) * (1 - seg(l, tM - 14, tM - 8)), dx: 60, dy: -210 },
    { at: tur, text: "TURQUOISE", color: "#5fe3c0", k: seg(l, tT, tT + 8), dx: 40, dy: -230 },
    { at: car, text: "CARNELIAN", color: "#ff8a5a", k: seg(l, tC, tC + 8), dx: -60, dy: -320 },
  ], pills: [TOP(l, "AMULETS · AND BLUE FAIENCE BEADS", "#7fb8ff", tM, 9999, 30)] };
};

// 9 · A MYSTERY STILL UNFOLDING. A conservation lab: one archaeologist photographs the objects (a flash), another
// writes notes; Mike looks closer with a magnifying glass.
const s9: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["obs", "lab", "camera", "book", "glass", "trays", "sci", "mike", "sparkles"]);
  w.obs.root.position.set(0, 0, -1.4);
  w.lab.table.position.set(0.3, 0, -0.3); w.trays.root.position.set(0.3, 0.86, -0.3); w.trays.root.scale.setScalar(0.7);
  w.lab.camera.position.set(-0.45, 0, 0.75); w.lab.camera.rotation.y = Math.PI + 0.5;
  w.lab.book.position.set(1.2, 0.87, 0.05); w.lab.book.rotation.y = -0.4;
  placeP(w.sci[0], [1.55, 0, 0.6], -0.75, { armR: [-0.95, -0.15], armL: [-0.75, 0.25], headPitch: 0.35, lean: 0.12, f, seed: 4 });
  placeP(w.sci[1], [-0.8, 0, 1.15], Math.PI * 0.78, { armL: [-1.35, 0.3], armR: [-1.35, -0.3], f, seed: 5 });
  const tF = AT(1106, 8), flash = l > tF && l < tF + 4;
  (w.lab.flash.material as THREE.MeshBasicMaterial).color.set(flash ? "#ffffff" : "#20242c").multiplyScalar(flash ? 6 : 1);
  w.scene.updateMatrixWorld(true);
  const MK: V3 = [-0.25, 0, 0.75], ball = ballAt(f, MK), tgt = wp(w.trays.alab).add(v3(0, 0.12, 0.15)), hand = reach(ball, tgt, 0.55);
  poseMike(w, f, { at: MK, yaw: 0.75, look: tgt, arms: { right: { target: hand, weight: tween(l, 2, 12, E.outBack) } } });
  w.lab.glass.position.copy(hand).add(v3(0.04, 0.14, 0.04)); w.lab.glass.rotation.set(0, 0.75 - Math.PI / 2, 0.1);
  w.key.color.set("#ffe6c0"); lightAt(w, v3(0.2, 1, -0.2), { from: v3(2, 5, 5), key: 1.0 + (flash ? 0.8 : 0), fill: 0.8, rimA: 1.4 });
  const t = tween(l, 0, len, E.outCubic), p = v3(0.6, 2.25, 6.1).lerp(v3(0.45, 1.95, 4.9), t);
  return { cam: look(P3(p), [0.15, 1.0, -0.1], 46), bg: LAB, vig: 0.3, labels: [], pills: [TOP(l, "MORE DETAILS AFTER SCIENTIFIC REVIEW", "#7fe7ff", 6, 9999, 28)] };
};

// 10 · WHAT ELSE IS BURIED? A museum gallery at golden hour, its window on the desert and the step pyramid; Mike gazes
// out, then turns and waves as the camera pulls back.
const s10: ShotFn = (w, f, l, cam, len) => {
  showOnly(w, ["gallery", "desert", "sunDisc", "sarc0", "sarc2", "mike", "sparkles"]);
  w.desert.root.position.set(0, -0.02, -6); w.desert.step.position.set(-2, 0, -52);
  outdoors(w, v3(34, 10, -170), 8, "#f3b98a", 30, 300);
  const P = [v3(-2.6, 0, -2.2), v3(2.6, 0, -2.6)];
  w.gallery.plinths.forEach((p, k) => { if (k < 2) { p.position.copy(P[k]); p.rotation.y = k ? -0.5 : 0.5; } });
  putSarc(w.sarcs[0], P[0].x, 0.45, P[0].z, 0.5); putSarc(w.sarcs[2], P[1].x, 0.45, P[1].z, -0.5);
  w.gallery.cones.forEach((c) => { (c.material as THREE.MeshBasicMaterial).opacity = 0.04; });
  const tF = AT(1230, 9), MK: V3 = [0, 0, 0.6], ball = ballAt(f, MK), turn = sst(tF - 12, tF - 2, l);
  const wv = tween(l, tF - 4, tF + 6, E.outBack) * (1 - tween(l, len - 16, len - 4, E.inOutSine));
  poseMike(w, f, { at: MK, yaw: Math.PI * 0.85 * (1 - turn) + 0.1 * turn, look: turn < 0.5 ? v3(-2, 4, -40) : v3(0.2, 1.3, 6), joy: l > tF - 4, arms: wv > 0 ? { right: { target: wave(ball, l, 1.3), weight: wv } } : {} });
  if (l > tF && l < tF + 26) sparkle(w, f, ball.clone().add(v3(0.3, 0.4, 0)), 0.5, 10, 11, 0.28);
  w.key.color.set("#ffc890"); lightAt(w, v3(0, 1, -1), { from: v3(4, 6, 6), key: 1.0, fill: 0.8, rimA: 1.2, rimB: 1.6 });
  const t = tween(l, 8, len - 4, E.inOutCubic), p = v3(0.2, 1.25, 3.3).lerp(v3(0.3, 1.9, 6.6), t), c = v3(0, 1.0, -2).lerp(v3(0, 1.45, -4), t);
  return { cam: look(P3(p), P3(c), 46), bg: GOLDEN, vig: 0.28, far: 900, labels: [], pills: [TOP(l, "SOUTH SAQQARA, EGYPT", "#ffc94a", 6, 9999, 28)] };
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = saqqaraScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 9, kind: "chime", variant: "sparkle", label: "secret" },
  { frame: 100, kind: "whoosh", variant: "soft", label: "into the chamber" },
  { frame: 182, kind: "pop", label: "Saqqara pin" },
  { frame: 252, kind: "whoosh", variant: "soft", label: "to the site" },
  { frame: 349, kind: "chime", variant: "glint", label: "eleven metres" },
  { frame: 427, kind: "pop", label: "three" },
  { frame: 617, kind: "chime", variant: "sparkle", label: "her name" },
  { frame: 731, kind: "chime", variant: "glint", label: "the prince" },
  { frame: 1033, kind: "chime", variant: "glint", label: "turquoise" },
  { frame: 1106, kind: "pop", label: "camera flash" },
  { frame: 1230, kind: "pop", label: "wave" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const saqqara: Film = {
  meta: { title: "Egypt's 3,200-Year-Old Royal Discovery!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 470,
    score: { tempo: BPM, form: "secret saqqara shaft sarcophagi queen prince restorer crafts mystery finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
