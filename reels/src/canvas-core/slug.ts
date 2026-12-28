// THE SEA SLUG THAT CAN REGROW ITS ENTIRE BODY! A ~44 s vertical (9:16) 3D cartoon explainer, narrated. Established research
// (Mitoh & Yusa 2021, Current Biology 31(5): R233-R234), not a new discovery.
//
// Story in three sentences:
//   Setup:          Mike, in his little observation pod, watches a green Elysia sea slug crawl over algae.
//   Transformation: some of these slugs naturally shed their main body, heart included; the head keeps moving and feeds,
//                   starts a new heart within about a week and, in some young slugs, rebuilds its body in about 20 days.
//   Payoff:         chloroplasts kept from algae may help the head survive (a hypothesis, not proven); the shed body never
//                   regrows a head and older slugs failed: a whole new body, heart and all, in some young slugs.
// The token: the slug's silhouette growing back from the head (shots 1, 5, 6, 9, 10) and the small symbolic heart.
//
// Rendering: the frame-pure post chain (three-core/post.ts): HDR, depth of field, bloom, crepuscular rays from the bright
// water surface plus sun-phase haze, ACES and a colour grade. The world (slugWorld.ts): a noise-displaced seabed with
// procedural caustics, procedural slugs that regrow, instanced algae, sea grass and kelp (swaying), instanced rocks, PBR
// materials, PCF soft shadow maps, an underwater water-surface shader (Snell's window, ripples), light shafts, HDR
// emissives (Mike, the pod's lamps, the heart icon, the displays) and particle systems (marine snow, bubbles).
//
// Honesty: every view is an illustration, not research footage; the stages are conceptual and non-graphic (no injury, no
// handling); shedding is natural; the timings are for some young E. cf. marginata studied; the role of photosynthesis is a
// hypothesis; the pod is fictional; the slugs are enlarged.
//
// Clock: the narration (Kokoro, voice af_heart; films/slug/narration.json, baked in slugVoice.ts) is measured first;
// every cut sits on the 120 bpm grid (a beat = 15 frames) just before its line. Every value is set from the frame.
import * as THREE from "three";
import type { Ctx, Env } from "./core";
import { probeRect } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./slugVoice";
import { slugScore } from "./slugScore";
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
import { buildWorld, showOnly, floorH, SUN, WU, type World, type Slug } from "./slugWorld";
import { sstep } from "./sandboxWorld";
import { drawPost, type PostOpts } from "../three-core/post";

registerFaces([{ family: "Poppins", file: poppins }]);

const BEAT = 15, FPS = 30, BPM = (60 * FPS) / BEAT;                             // a whole-frame beat: 120 bpm
const T = VOICE.timing;
const N = 88 * BEAT;                                                             // the voice (1309) on the 22-bar score: 1320 (44.0 s)
const CUTS = [0, 8, 16, 25, 34, 43, 51, 60, 69, 78].map((b) => b * BEAT).concat(N);   // each on a beat just before its line
const TITLES = ["REGROW AN ENTIRE BODY?!", "MEET ELYSIA", "SHEDDING THE BODY", "THE HEAD KEEPS MOVING", "A NEW HEART", "A NEW BODY IN ABOUT 20 DAYS", "A SOLAR-POWERED SURVIVAL CLUE", "HOW DOES IT SURVIVE?", "NOT EVERY SLUG SURVIVES", "NATURE'S EXTRAORDINARY REBUILD"];
const TITLE_ACCENT = ["#7dff9a", "#7dffd2", "#ffb070", "#7dff9a", "#ff8aa8", "#7dff9a", "#ffd34a", "#7dffd2", "#ffb070", "#7dff9a"];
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
const SUB = { highlight: true, accent: "#ffd23f", color: "#ffffff", plate: "rgba(12,14,32,0.82)", font: (px: number) => FONT(px, 700), home: [0.45, 0.72] as [number, number] };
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
const NOTE = ["ILLUSTRATION · NOT RESEARCH FOOTAGE", "REPRESENTATIVE ILLUSTRATIONS · ENLARGED", "SIMPLIFIED DIAGRAM · NATURAL SHEDDING", "ILLUSTRATION · HEALED HEAD STAGE",
  "CONCEPTUAL TIMELINE · YOUNG E. cf. MARGINATA", "ILLUSTRATION · NOT MICROSCOPY", "CONCEPTUAL ILLUSTRATION · NOT TO SCALE", "HYPOTHESIS · NOT PROVEN", "SCHEMATIC · NOT EVERY SLUG REGROWS", "ILLUSTRATION · FICTIONAL OBSERVATION POD"];
const ILLUS = (i: number, l: number): Pill => ({ x: 0.5, y: 0.805, text: NOTE[i], color: "#7dffd2", k: seg(l, 4, 10), px: 22 });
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


// ---------------------------------------------------------------- places and the water (constant; set every frame so any frame renders alone)
const P3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const onBed = (x: number, z: number) => v3(x, floorH(x, z), z);
const lerpV = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
const DG = v3(0, 2.0, 5.2);                                                    // the holographic diagrams float in open water
const camDist = (c: CamState) => v3(...c.pos).distanceTo(v3(...c.target));
/** the water, the sun, the lights and the fog for one frame; returns the sun direction */
const water = (w: World, f: number, focus: THREE.Vector3, o: { size?: number; key?: number; caus?: number; beams?: number; fogFar?: number } = {}) => {
  WU.uT.value = (f / FPS) * 0.55; WU.uCaus.value = 1.1 * (o.caus ?? 1); w.waterU.uT.value = (f / FPS) * 0.55; w.waterU.uSun.value.copy(SUN);
  w.key.color.set("#fff0c8"); w.key.intensity = 3.6 * (o.key ?? 1); w.key.target.position.copy(focus); w.key.position.copy(focus).addScaledVector(SUN, 20);
  const c = w.key.shadow.camera as THREE.OrthographicCamera, s = o.size ?? 1.6; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 0.5; c.far = 50; c.updateProjectionMatrix(); w.key.shadow.normalBias = (2 * s / 4096) * 2;
  w.rim.color.set("#ffd27a"); w.rim.intensity = 1.1; w.rim.target.position.copy(focus); w.rim.position.copy(focus).add(v3(-3, 4, -8));
  w.fill.color.set("#7fe0e0"); w.fill.groundColor.set("#2a5a44"); w.fill.intensity = 1.25;
  w.front.color.set("#bff4ff"); w.front.intensity = 0.55; w.front.target.position.copy(focus); w.front.position.copy(focus).add(v3(2, 3, 10));
  w.scene.environmentIntensity = 0.6;
  w.fog.color.setRGB(0.02, 0.2, 0.25); w.fog.near = 1.5; w.fog.far = o.fogFar ?? 24;
  w.sea.root.visible = true; w.sea.set(f, focus);
  const bk = (o.beams ?? 1) * (0.26 + 0.05 * Math.sin(f / 23)); (w.sea.beams[0].material as THREE.ShaderMaterial).uniforms.uK.value = bk;
  return SUN;
};
const SEA: PostOpts = { bloom: 0.4, threshold: 1.3, knee: 0.6, rays: 0.45, rayDecay: 0.97, haze: 0.02, hazeColor: "#1f8a96", hazePhase: 0.6, sunColor: "#ffe6a8",
  grade: { exposure: 1.08, temp: 0.03, tint: -0.01, contrast: 1.08, pivot: 0.42, saturation: 1.0, vibrance: 0.15, split: 0.35, shadows: "#0a4a6a", highlights: "#ffd080", lift: [0.005, 0.02, 0.025], vignette: 0.32 } };
const DIAG: PostOpts = { ...SEA, bloom: 0.75, threshold: 1.0, rays: 0.4, haze: 0.03 };
type PodOpts = { look?: THREE.Vector3; joy?: boolean; surprise?: number; wave?: number; point?: THREE.Vector3; pointK?: number; l?: number };
/** Mike's observation pod (nose along +x after `yaw`), Mike in its dome facing the pod's +z side */
const podAt = (w: World, f: number, at: THREE.Vector3, yaw: number, scale: number, o: PodOpts = {}) => {
  const S = w.sub, bob = Math.sin(f / 19) * 0.03 * scale;
  S.root.visible = true; S.root.position.copy(at).add(v3(0, bob, 0)); S.root.rotation.set(0, yaw, Math.sin(f / 27) * 0.03); S.root.scale.setScalar(scale);
  S.prop.rotation.x = f * 0.35; S.beams.forEach((b) => b.scale.set(0.5, 0.7, 0.7)); S.root.updateMatrixWorld(true);
  const seat = S.root.localToWorld(S.seat.clone()), ms = 0.42 * scale, ball = seat.clone().add(v3(0, 0.52 * ms, 0));
  const arms: Record<string, LimbPose> = {};
  if (o.wave) arms.right = { target: wave(ball, o.l ?? f, ms), weight: o.wave };
  if (o.point && (o.pointK ?? 0) > 0) arms.left = { target: reach(ball, o.point, 0.5 * ms), weight: o.pointK ?? 0 };
  poseMike(w, f, { at: [seat.x, seat.y, seat.z], scale: ms, yaw, look: o.look, joy: o.joy, surprise: o.surprise, arms });
  w.mike.shadow.visible = false;
  w.bubbles.root.visible = true; w.bubbles.set(f, S.root.localToWorld(v3(-1.0, 0.1, 0)), 0.8);
  return ball;
};
/** place a slug: its neck at `at` (on the bed), heading `yaw` (0 = +x) */
const slugAt = (s: Slug, f: number, at: THREE.Vector3, yaw: number, o: { g: number; crawl?: number; holo?: number; heart?: number; dull?: number; scale?: number; open?: number }) => {
  s.root.visible = true; s.root.position.copy(at); s.root.rotation.set(0, yaw, 0); s.root.scale.setScalar(o.scale ?? 1);
  s.set({ f, g: o.g, crawl: o.crawl, holo: o.holo, heart: o.heart, dull: o.dull, open: o.open }); s.root.updateMatrixWorld(true);
};
const mid = (s: Slug, g: number, h = 0.08) => s.root.localToWorld(v3((0.28 - s.length(g)) / 2 + (0.28 - 0.28), h, 0));
const headP = (s: Slug, h = 0.1) => s.root.localToWorld(v3(0.2, h, 0));

// 1 · REGROW AN ENTIRE BODY?! A fast macro push-in to a green Elysia crawling over algae; Mike, in his pod behind, reacts;
// a small holographic silhouette above the pod grows from a head to a whole slug (a tease, no injury shown).
const s1: ShotFn = (w, f, l) => {
  showOnly(w, ["dome", "sea", "hero", "mike", "sub", "holo"]);
  const H = onBed(-0.15 + 0.0012 * f, 0.0); water(w, f, H, { size: 2 });
  slugAt(w.hero, f, H, 0.0, { g: 1, crawl: 1 });
  const P = v3(1.05, 0.62, -1.25), ball = podAt(w, f, P, -0.35, 0.5, { look: H.clone().add(v3(0, 0.1, 0)), surprise: tween(f, 97, 106, E.outBack) * (1 - seg(f, 112, 120)) });
  const hk = seg(f, 58, 66); slugAt(w.holo, f, P.clone().add(v3(-0.15, 0.55, 0.2)), 0.3, { g: tween(f, 66, 104, E.inOutSine), holo: hk, scale: 0.55 });
  void ball;
  const t = tween(l, 0, 46, E.outCubic), t2 = tween(l, 50, 110, E.inOutSine);
  const p = lerpV(v3(0.9, 0.8, 2.8), v3(0.2, 0.36, 1.4), t).add(v3(0.25 * t2, 0.12 * t2, 0.45 * t2)), tg = lerpV(H.clone().add(v3(0.1, 0.12, 0)), H.clone().add(v3(0.35, 0.34, -0.6)), t2);
  const cam = look(P3(p), P3(tg), 44);
  return { cam, focus: H, post: { ...SEA, dof: { focus: p.distanceTo(H) * (1 - 0.1 * t2), aperture: 0.06, max: 10 } } };
};

// 2 · MEET ELYSIA. Two representative slugs, each on its own algae-covered patch: E. cf. marginata (emerald, orange-edged
// parapodia) and the darker E. atroviridis; a smooth sideways slide from one to the other.
const s2: ShotFn = (w, f, l) => {
  showOnly(w, ["dome", "sea", "hero", "atro"]);
  const A = onBed(-0.45, 0.15), B = onBed(0.55, -0.2); water(w, f, v3(0, 0, 0), { size: 2 });
  slugAt(w.hero, f, A, 0.35, { g: 1, crawl: 0.8 }); slugAt(w.atro, f, B, 2.6, { g: 1, crawl: 0.8, scale: 0.85 });
  const t = tween(l, 0, 120, E.inOutSine), x = -0.45 + 0.9 * t;
  const cam = look([x, 0.62, 1.95], [x * 0.85, 0.08, -0.05], 46);
  return { cam, focus: v3(x, 0, 0), post: { ...SEA, dof: { focus: 1.95, aperture: 0.05 } }, labels: [
    { at: A.clone().add(v3(-0.15, 0.22, 0)), text: "ELYSIA cf. MARGINATA", color: "#ffb070", k: seg(f, 140, 148), dx: 230, dy: -280 },
    { at: B.clone().add(v3(-0.1, 0.2, 0)), text: "ELYSIA ATROVIRIDIS", color: "#7dffd2", k: seg(f, 168, 176), dx: -40, dy: -150 },
  ], pills: [TOP(l, "GREEN, ALGAE-EATING SEA SLUGS", "#7dff9a", 30, 9999, 28)] };
};

// 3 · SHEDDING THE BODY. A non-graphic holographic diagram: the whole slug, then (a dissolve, no separation shown) two
// separate silhouettes: the head with a smooth, healed rear, and the shed body with a symbolic heart inside it.
const s3: ShotFn = (w, f, l) => {
  showOnly(w, ["dome", "sea", "holo", "stA", "shed"]);
  water(w, f, DG, { caus: 0.6, beams: 0.6 });
  const kA = 1 - seg(f, 280, 298), kB = seg(f, 286, 304);
  slugAt(w.holo, f, DG.clone().add(v3(0.3, 0, 0)), 0, { g: 1, holo: kA, scale: 1.2 });
  slugAt(w.stA, f, DG.clone().add(v3(0.42, 0, 0)), 0, { g: 0, holo: kB, scale: 1.2 });
  slugAt(w.shed, f, DG.clone().add(v3(0.05, 0, 0)), 0, { g: 1, holo: kB, heart: E.outBack(seg(f, 334, 344)), scale: 1.2 });
  const t = tween(l, 0, 135, E.inOutSine), cam = look(P3(DG.clone().add(v3(0.1 + 0.1 * t, 1.0, 3.2 - 0.3 * t))), P3(DG.clone().add(v3(0.15, 0.25, 0))), 46);
  return { cam, focus: DG, post: { ...DIAG, dof: { focus: camDist(cam), aperture: 0.04 } }, labels: [
    { at: DG.clone().add(v3(0.7, 0.18, 0)), text: "HEAD", color: "#7dff9a", k: seg(f, 300, 308), dx: 60, dy: -200 },
    { at: DG.clone().add(v3(-0.45, 0.14, 0)), text: "SHED BODY", color: "#ffb070", k: seg(f, 290, 298), dx: -40, dy: -260 },
    { at: DG.clone().add(v3(-0.03, 0.08, 0)), text: "HEART", color: "#ff8aa8", k: seg(f, 336, 344), dx: 230, dy: -40 },
  ] };
};

// 4 · THE HEAD KEEPS MOVING. Low macro tracking: the small, smooth head (a healed stage) glides on its own beside algae and
// begins to nibble; Mike watches from his pod at a distance.
const s4: ShotFn = (w, f, l) => {
  showOnly(w, ["dome", "sea", "hero", "mike", "sub"]);
  const t = tween(l, 0, 135, E.inOutSine), hx = -0.55 + 0.5 * t - 0.03 * seg(f, 458, 470) * (1 - seg(f, 490, 505)), H = onBed(hx, 0.02);
  water(w, f, H, { size: 1.2 });
  slugAt(w.hero, f, H, 0.25 * seg(f, 452, 466), { g: 0, crawl: 1 });
  podAt(w, f, v3(0.85, 0.55, -1.7), -0.5, 0.45, { look: H, joy: f > 470 });
  const cam = look(P3(v3(hx + 0.32, 0.2, 0.62)), P3(v3(hx + 0.12, 0.16, -0.3)), 44);
  return { cam, focus: H, post: { ...SEA, dof: { focus: 0.62, aperture: 0.05, max: 12 } }, labels: [
    { at: headP(w.hero, 0.1), text: "THE HEAD, ON ITS OWN", color: "#7dff9a", k: seg(f, 410, 418), dx: -40, dy: -330 },
  ], pills: [TOP(l, "FEEDING ON ALGAE WITHIN HOURS", "#ffd34a", AT(458, 3), 9999, 28)] };
};

// 5 · A NEW HEART. A conceptual timeline: seven calendar cards turn over while a holographic head grows a short body, and a
// soft symbolic heart appears in the regrowing region within about a week.
const s5: ShotFn = (w, f, l) => {
  showOnly(w, ["dome", "sea", "holo", "cards"]);
  water(w, f, DG, { caus: 0.6, beams: 0.6 });
  const g = 0.22 * tween(f, 530, 640, E.inOutSine);
  slugAt(w.holo, f, DG.clone().add(v3(0.05, 0.05, 0)), 0, { g, holo: 1, heart: E.outBack(seg(f, 578, 590)), scale: 1.5 });
  w.cards.root.visible = true; w.cards.root.position.copy(DG).add(v3(0, 0.62, -0.1)); w.cards.root.rotation.set(0, 0, 0); w.cards.root.scale.setScalar(0.62); w.cards.set(tween(f, 535, 615, (x) => x));
  const t = tween(l, 0, 135, E.inOutSine), cam = look(P3(DG.clone().add(v3(0.05, 0.6, 2.4 - 0.25 * t))), P3(DG.clone().add(v3(0, 0.33, 0))), 46);
  return { cam, focus: DG, post: { ...DIAG, dof: { focus: camDist(cam), aperture: 0.03 } }, labels: [
    { at: DG.clone().add(v3(0.05 - 0.09 * 1.5, 0.1, 0)), text: "NEW HEART", color: "#ff8aa8", k: seg(f, 584, 592), dx: -110, dy: -190 },
  ], pills: [TOP(l, "HEART REGROWTH BEGINS: WITHIN ~7 DAYS", "#ff8aa8", AT(596, 4), 9999, 26)] };
};

// 6 · A NEW BODY IN ABOUT 20 DAYS. Three matched stages side by side on the algae: the head, a short growing body, the full
// leaf-shaped slug; a slow slide across them.
const s6: ShotFn = (w, f, l) => {
  showOnly(w, ["dome", "sea", "stA", "stB", "hero"]);
  const A = onBed(-0.95, 0.0), B = onBed(-0.12, 0.0), C = onBed(0.98, 0.0); water(w, f, B, { size: 1.8 });
  slugAt(w.stA, f, A, 0, { g: 0, crawl: 0.5 }); slugAt(w.stB, f, B, 0, { g: 0.42, crawl: 0.5 }); slugAt(w.hero, f, C, 0, { g: 1, crawl: 0.5 });
  const t = tween(l, 0, 120, E.inOutSine), x = -0.75 + 1.3 * t;
  const cam = look([x, 0.5, 1.45], [x, 0.1, 0], 46);
  return { cam, focus: v3(x, 0, 0), post: { ...SEA, dof: { focus: 1.5, aperture: 0.04 } }, labels: [
    { at: A.clone().add(v3(0.12, 0.13, 0)), text: "THE HEAD", color: "#7dff9a", k: seg(f, 650, 658), dx: 0, dy: -170 },
    { at: B.clone().add(v3(-0.1, 0.2, 0)), text: "REGROWING", color: "#7dffd2", k: seg(f, 690, 698), dx: 90, dy: -200 },
    { at: C.clone().add(v3(-0.3, 0.28, 0)), text: "ABOUT 20 DAYS", color: "#ffd34a", k: seg(f, 728, 736), dx: -60, dy: -230 },
  ], pills: [TOP(l, "SOME YOUNG SLUGS STUDIED · NOT ALL", "#ffd34a", AT(705, 4), 9999, 26)] };
};

// 7 · A SOLAR-POWERED SURVIVAL CLUE. Up to the sunlit surface (Snell's window, light shafts), then down to a conceptual tissue
// model: translucent cells holding green chloroplasts kept from algae, sunlight filtering in from above (no magic glow).
const s7: ShotFn = (w, f, l) => {
  const TZ = v3(0, 1.7, 0.6);
  if (f < 806) {
    showOnly(w, ["dome", "sea", "hero"]); const H = onBed(0.1, 0.0); water(w, f, H, { size: 2, beams: 1.4 });
    slugAt(w.hero, f, H, 0.0, { g: 1, crawl: 0.6 });
    const t = tween(l, 0, 41, E.inOutCubic), p = lerpV(v3(0.2, 0.9, 1.6), v3(0.15, 0.5, 0.95), t), tg = lerpV(v3(0.4, 4.0, -2.2), H.clone().add(v3(-0.2, 0.12, 0)), t);
    const cam = look(P3(p), P3(tg), 50 - 6 * t);
    return { cam, focus: H, post: { ...SEA, rays: 0.5, grade: { ...SEA.grade, exposure: 1.08 - 0.3 * (1 - t) }, dof: { focus: 1.2 + 6 * (1 - t), aperture: 0.04 } }, pills: [TOP(l, "SUNLIGHT FROM ABOVE", "#ffd34a", 6, 36, 28)] };
  }
  showOnly(w, ["dome", "sea", "tissue", "mike", "sub"]); water(w, f, TZ, { caus: 0.5, beams: 1.4 });
  w.tissue.root.visible = true; w.tissue.root.position.copy(TZ); w.tissue.root.rotation.set(0.35, -0.25, 0); w.tissue.root.scale.setScalar(0.62); w.tissue.set(f, tween(f, 806, 846, E.outCubic));
  podAt(w, f, TZ.clone().add(v3(0.95, 0.75, -0.35)), -0.6, 0.38, { look: TZ, point: TZ, pointK: seg(f, 820, 830), joy: f > 862 });
  const t = tween(f, 806, 900, E.outCubic), cam = look(P3(TZ.clone().add(v3(0.25, 0.55 + 0.2 * (1 - t), 3.0 - 0.4 * t))), P3(TZ.clone().add(v3(0.25, -0.1, 0))), 46);
  return { cam, focus: TZ, post: { ...DIAG, rays: 0.8, dof: { focus: camDist(cam), aperture: 0.04 } }, labels: [
    { at: TZ.clone().add(v3(-0.3, 0.05, 0.3)), text: "CHLOROPLASTS FROM ALGAE", color: "#7dff9a", k: seg(f, 812, 820), dx: 140, dy: -150 },
    { at: TZ.clone().add(v3(0.2, 0.55, -0.2)), text: "SUNLIGHT", color: "#ffd34a", k: seg(f, 862, 870), dx: -120, dy: -60 },
  ], pills: [TOP(l, "PHOTOSYNTHESIS", "#7dff9a", AT(853, 7), 9999, 30, 0.215)] };
};

// 8 · HOW DOES IT SURVIVE? Mike, in his pod, examines a holographic display: food algae on one side, sunlight reaching
// chloroplasts on the other, a regrowing silhouette between them, and a question mark: a hypothesis, not a proof.
const s8: ShotFn = (w, f, l) => {
  showOnly(w, ["dome", "sea", "display", "holo", "mike", "sub"]); water(w, f, DG, { caus: 0.6, beams: 0.7 });
  w.display.root.visible = true; w.display.root.position.copy(DG).add(v3(0, 0.55, -0.1)); w.display.root.rotation.set(0, 0, 0); w.display.set(f, 0.62 * E.outBack(seg(f, 904, 916)));
  slugAt(w.holo, f, DG.clone().add(v3(0.12, 0.12, 0.05)), 0, { g: 0.35 + 0.3 * tween(f, 900, 1035, E.inOutSine), holo: seg(f, 906, 914), heart: 1, scale: 0.7 });
  podAt(w, f, DG.clone().add(v3(0.62, 0.05, 0.55)), -0.9, 0.36, { look: DG.clone().add(v3(0, 0.5, 0)), point: DG.clone().add(v3(0.4, 0.5, 0)), pointK: seg(f, 950, 958) * (1 - seg(f, 990, 1000)) });
  const a = -0.2 + 0.35 * tween(l, 0, 135, E.inOutSine), R = 2.3, cam = look(P3(DG.clone().add(v3(Math.sin(a) * R, 0.55, Math.cos(a) * R))), P3(DG.clone().add(v3(0.15, 0.4, 0))), 48);
  return { cam, focus: DG, post: { ...DIAG, dof: { focus: R, aperture: 0.03 } }, labels: [
    { at: DG.clone().add(v3(-0.34, 0.5, 0.05)), text: "FOOD: ALGAE", color: "#7dff9a", k: seg(f, 930, 938), dx: 20, dy: -250 },
    { at: DG.clone().add(v3(0.31, 0.69, 0.05)), text: "SUNLIGHT + CHLOROPLASTS", color: "#ffd34a", k: seg(f, 953, 961), dx: -40, dy: -170 },
    { at: DG.clone().add(v3(0.0, 0.62, 0.05)), text: "?", color: "#7dffd2", k: seg(f, 967, 975), dx: 0, dy: 0 },
  ], pills: [TOP(l, "MAY HELP · A HYPOTHESIS", "#7dffd2", AT(997, 4), 9999, 30)] };
};

// 9 · NOT EVERY SLUG SURVIVES. A clean split comparison: on one side the head regrows a body; on the other, the shed body
// stays as it is (no new head). No death or decay is shown.
const s9: ShotFn = (w, f, l) => {
  showOnly(w, ["dome", "sea", "hero", "shed"]);
  const A = onBed(-0.42, 1.1), B = onBed(0.95, 1.1); water(w, f, v3(0.2, 0, 1.1), { size: 2 });
  slugAt(w.hero, f, A, 0, { g: 0.05 + 0.55 * tween(f, 1040, 1165, E.inOutSine), crawl: 0.5 });
  slugAt(w.shed, f, B, 0, { g: 1, dull: 0.55 });
  const cam = look([0.2, 0.7, 3.5], [0.2, 0.12, 1.1], 50);
  return { cam, focus: v3(0.1, 0, 1.1), post: { ...SEA, dof: { focus: 1.95, aperture: 0.03 } }, split: 0.5, labels: [
    { at: A.clone().add(v3(-0.1, 0.14, 0)), text: "HEAD: NEW BODY", color: "#7dff9a", k: seg(f, 1046, 1054), dx: 150, dy: -260 },
    { at: B.clone().add(v3(-0.35, 0.1, 0)), text: "SHED BODY: NO NEW HEAD", color: "#ffb070", k: seg(f, 1065, 1073), dx: -150, dy: -170 },
  ], pills: [TOP(l, "SOME OLDER SLUGS FAILED", "#ffb070", AT(1119, 4), 9999, 30)] };
};

// 10 · NATURE'S EXTRAORDINARY REBUILD. A hero macro of the healthy, fully formed slug gliding over algae in dappled
// sunlight; Mike waves from his pod; a slow cinematic pull-back over the reef.
const s10: ShotFn = (w, f, l) => {
  showOnly(w, ["dome", "sea", "hero", "mike", "sub"]);
  const H = onBed(-0.25 + 0.0012 * (f - 1170), 1.1); water(w, f, H, { size: 2.4 });
  slugAt(w.hero, f, H, 0.1, { g: 1, crawl: 1 });
  podAt(w, f, H.clone().add(v3(0.95, 0.45, -0.8)), -0.4, 0.45, { look: f < 1250 ? H : undefined, wave: seg(f, 1252, 1262), l, joy: f > 1250 });
  const t = tween(l, 0, 150, E.inOutSine), p = lerpV(H.clone().add(v3(0.55, 0.3, 1.0)), H.clone().add(v3(0.9, 1.05, 3.4)), t), tg = lerpV(H.clone().add(v3(0.1, 0.14, 0)), H.clone().add(v3(0.4, 0.55, -0.5)), t);
  const cam = look(P3(p), P3(tg), 44 + 2 * t);
  return { cam, focus: H, post: { ...SEA, dof: { focus: p.distanceTo(H), aperture: 0.06 * (1 - 0.5 * t) } } };
};

// ---------------------------------------------------------------- the frame
type View = { cam: CamState; focus: THREE.Vector3; post: PostOpts };
type Out = View & { labels?: Label[]; pills?: Pill[]; split?: number };
type ShotFn = (w: World, f: number, local: number, cam: THREE.PerspectiveCamera, len: number) => Out;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const st = stage(env, { ss: 2, shadows: true });
  const w = memo(env, "slugWorld", (e) => buildWorld(e, st.renderer));
  const cam = memo(env, "slugCam", () => new THREE.PerspectiveCamera(35, env.W / env.H, 0.02, 300));
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  resetChecks();
  showOnly(w, []);
  for (const o of [w.hero.root, w.atro.root, w.stA.root, w.stB.root, w.shed.root, w.holo.root, w.cards.root, w.tissue.root, w.display.root, w.sub.root]) o.position.set(0, -200, 0);
  w.cards.set(1); w.tissue.set(0, 1); w.display.set(0, 1); w.bubbles.set(0, v3(0, -200, 0), 0);
  w.scene.updateMatrixWorld(true);
  const out = fn(w, f, local, cam, len);
  cam.near = 0.02; cam.far = 300;
  const vfov = (2 * Math.atan(Math.tan((out.cam.fov * 0.8 * Math.PI) / 360) * (env.H / env.W)) * 180) / Math.PI;
  place(cam, { ...out.cam, fov: vfov }, env);
  cam.setViewOffset(env.W, env.H, 0, -env.H * 0.03, env.W, env.H); cam.updateMatrixWorld(true);
  w.dome.position.copy(cam.position); w.waterU.uCamP.value.copy(cam.position);
  w.scene.updateMatrixWorld(true);
  drawPost(ctx, env, w.scene, cam, { ...out.post, sun: cam.position.clone().add(SUN.clone().multiplyScalar(150)) });
  const labCam = cam.clone(); labCam.updateMatrixWorld(true);
  if (out.split) { ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); const x = env.W * out.split, k = seg(local, 2, 12);
    const g = ctx.createLinearGradient(x - 9, 0, x + 9, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, `rgba(220,255,245,${0.9 * k})`); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(x - 9, env.H * 0.2, 18, env.H * 0.47); ctx.restore(); }
  labels(ctx, env, labCam, (out.labels ?? []).filter((x) => x.text));
  pills(ctx, env, [...(out.pills ?? []), ILLUS(i, local)]);
  title(ctx, env, i, local);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
  grain(ctx, env, f, 0.018, 9);
  registerRig("mike", w.mike.rig);
  if (checking()) runChecks(f, labCam, env);
};
void sstep; void mid; void TAU; void hash; void ballAt;

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const SCORE = slugScore(), MUSIC = filmAudio(SCORE, N / FPS);
const FX = filmSfx(MUSIC, { fps: FPS, frames: N, sfxVersion: 2, score: { piece: SCORE }, minDb: -9, cues: [
  { frame: 98, kind: "chime", variant: "sparkle", label: "growing back" },
  { frame: 160, kind: "pop", label: "two slugs" },
  { frame: 286, kind: "whoosh", variant: "soft", label: "two silhouettes" },
  { frame: 336, kind: "chime", variant: "glint", label: "the heart" },
  { frame: 460, kind: "pop", label: "nibbling" },
  { frame: 580, kind: "chime", variant: "sparkle", label: "a new heart" },
  { frame: 683, kind: "chime", variant: "glint", label: "twenty days" },
  { frame: 806, kind: "whoosh", variant: "soft", label: "into the tissue" },
  { frame: 862, kind: "chime", variant: "glint", label: "sunlight" },
  { frame: 969, kind: "pop", label: "a question" },
  { frame: 1218, kind: "chime", variant: "sparkle", label: "heart and all" },
  { frame: 1302, kind: "pop", label: "for more" },
] });
const AUDIO = narrationAudio({ voice: VOICE, music: Object.assign(FX, { scores: MUSIC.scores }), frames: N, musicDb: -7, depthDb: -10 });

export const slug: Film = {
  meta: { title: "The Sea Slug That Can Regrow Its Entire Body!", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 60,
    score: { tempo: BPM, form: "wonder meet shed head heart body solar survive caution finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
