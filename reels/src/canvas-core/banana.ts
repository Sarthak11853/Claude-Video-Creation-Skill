// BANANAS ARE BERRIES, BUT STRAWBERRIES AREN'T! A ~58 s vertical (9:16) narrated explainer in PENCIL &
// WATERCOLOUR, the medium of the botanical plate: graphite and pan watercolour on cream cold-press paper.
// Washes go down first and never quite fill their outline; each form is shaded toward ONE light (upper
// left), the paint granulates in the paper's tooth, and a soft graphite line is drawn over the paint
// (it "boils" a little every four frames, the way a hand-drawn line does). Lots of bare paper is left as
// the lights: backgrounds are loose, pale washes, so the subjects carry the colour.
//
// Story in three sentences:
//   Setup:          Mike holds a banana and a strawberry and cannot believe which one is the berry.
//   Transformation: botany sorts fruits by how they grow from a flower: one ovary swelling around its
//                   seeds makes a berry (the banana), while a strawberry is a swollen receptacle studded
//                   with many tiny one-seeded fruits (achenes) from many ovaries.
//   Payoff:         grapes and tomatoes join the banana on the berry table; Mike lifts his banana: a berry.
// The token: the banana, in Mike's hand at the start and held high at the end.
//
// Realism (botanical reference, drawn from life studies of the real plants):
//   banana (Musa): a curved, faintly five-angled finger with a green-brown stalk end and a dark blossom
//     tip; on the plant, rows ("hands") of fingers curve UPWARD from a hanging stalk that ends in a large
//     purple-red teardrop of bracts (the "heart"), each young finger carrying its small cream flower at the
//     tip. Cross-section: rounded, faintly angled; cream flesh with a three-part core of tiny dark specks
//     (undeveloped ovules) in eating bananas, hard black seeds packed through the flesh in wild bananas.
//   strawberry (Fragaria): five round white petals, a yellow-green domed receptacle covered with many tiny
//     separate pistils, a ring of yellow-tipped stamens, green sepals behind. The fruit: the receptacle
//     swollen and red, with the achenes (small dry one-seeded fruits) sitting in shallow dimples, a green
//     calyx at the stem.
//   a generic flower in section: sepals, petals, stamens, and a pistil (stigma, style, one ovary holding
//     several ovules); after pollination the petals fall and the ovary wall swells into a fleshy berry.
//
// Clock: the narration (Kokoro, local; films/banana/narration.json, baked in bananaVoice.ts) is measured
// first; every cut sits on the 112.5 bpm grid (a beat = 16 frames) between two lines.
// Every value is set from the frame; nothing reads a clock.
import { Gfx, PENCIL, GRAPHITE, rng, type Ctx, type Env, type P } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./bananaVoice";
import { bananaScore } from "./bananaScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { blob, body, mix, profile, smooth } from "./gallery";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 112.5;
const T = VOICE.timing;
const N = 1728;                                                                 // 27 bars: the voice (1671) and a button
const CUTS = [0, 144, 288, 464, 624, 816, 976, 1152, 1360, 1472, N];           // each between two lines, on the beat
const TITLES = ["NOT A BERRY?!", "BOTANY VS FOOD", "ONE OVARY", "BANANA = BERRY", "WHERE ARE THE SEEDS?", "STRAWBERRY SECRET", "TINY FRUITS OUTSIDE", "AGGREGATE FRUIT", "MORE SURPRISES", "DID YOU KNOW?"];
const SWATCH = ["#f6d860", "#a9d39a", "#f3a9c4", "#f6d860", "#c9b8e6", "#f39a90", "#f6c26a", "#f39a90", "#9fd0e8", "#f6d860"];
const EVENTS = phrases(T, { shape: "9x16", maxChars: 26, maxWords: 4 });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- time helpers
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const io = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const outC = (t: number) => 1 - (1 - t) ** 3;
const outBack = (t: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
const tw = (t: number, a: number, b: number, e: (x: number) => number = io) => e(seg(t, a, b));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------- shapes
const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 40): P[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as P; });
const circ = (cx: number, cy: number, r: number, n = 40) => ell(cx, cy, r, r, 0, n);
const rect = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const capsule = (x0: number, y0: number, x1: number, y1: number, w: number): P[] => {
  const a = Math.atan2(y1 - y0, x1 - x0), out: P[] = [];
  for (let i = 0; i <= 10; i++) { const t = a + Math.PI / 2 + (i / 10) * Math.PI; out.push([x0 + Math.cos(t) * w / 2, y0 + Math.sin(t) * w / 2]); }
  for (let i = 0; i <= 10; i++) { const t = a - Math.PI / 2 + (i / 10) * Math.PI; out.push([x1 + Math.cos(t) * w / 2, y1 + Math.sin(t) * w / 2]); }
  return out;
};
const rot = (pts: P[], cx: number, cy: number, a: number): P[] => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c] as P); };
const xf = (pts: P[], x: number, y: number, s: number, r = 0): P[] => { const c = Math.cos(r), sn = Math.sin(r); return pts.map(([px, py]) => [x + (px * c - py * sn) * s, y + (px * sn + py * c) * s] as P); };
/** a pointed leaf / petal / sepal from base to tip, w its half-width */
const leafShape = (b: P, t: P, w: number, n = 10): P[] => {
  const dx = t[0] - b[0], dy = t[1] - b[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, L: P[] = [], R: P[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, ww = w * Math.sin(Math.PI * u ** 0.8) * (1 - 0.15 * u); L.push([b[0] + dx * u + nx * ww, b[1] + dy * u + ny * ww]); R.push([b[0] + dx * u - nx * ww, b[1] + dy * u - ny * ww]); }
  return [...L, ...R.reverse().slice(1, -1)];
};
/** a round petal: base b, length l, direction a, half-width w */
const roundPetal = (b: P, l: number, a: number, w: number, notch = 0.06): P[] => {
  const pts: P[] = [];
  for (let i = 0; i <= 16; i++) { const u = i / 16, ang = Math.PI * u, x = (1 - Math.cos(ang)) * 0.5, side = Math.sin(ang); pts.push([x, side]); }
  const outline: P[] = [[0, 0], ...Array.from({ length: 13 }, (_, i) => { const th = -Math.PI / 2 + (i / 12) * Math.PI, r = 1 - notch * Math.exp(-((th) ** 2) * 30); return [0.55 + Math.cos(th) * 0.45 * r, Math.sin(th) * w / l * 2.0] as P; })];
  void pts;
  return outline.map(([x, y]) => [b[0] + (x * Math.cos(a) - y * Math.sin(a)) * l, b[1] + (x * Math.sin(a) + y * Math.cos(a)) * l] as P);
};

// ---------------------------------------------------------------- the medium
const PAPER = "#fbf6ec";
const paint = (g: Gfx, fn: () => void, o: { alpha?: number; blur?: number } = {}) => g.group("paint", fn, o);
const ink = (g: Gfx, fn: () => void, o: { alpha?: number } = {}) => g.group("ink", fn, o);
const line_ = (g: Gfx, pts: P[], seed: number, o: { w?: number; op?: number; closed?: boolean; color?: string; progress?: number } = {}) =>
  g.pen(pts, { closed: o.closed ?? true, w: o.w ?? 1.3, opacity: o.op ?? 0.55, color: o.color ?? GRAPHITE, wobble: 0.5, boil: 0.35, seed, taper: 1, progress: o.progress });
/** a loose background wash: displaced edge, pigment pooled at the rim */
const bgWash = (g: Gfx, pts: P[], color: string, seed: number, alpha = 0.55) => g.wash(pts, color, { seed, alpha, dx: 0, dy: 0, shrink: 1, rim: true });

// ---------------------------------------------------------------- Mike, in watercolour
const TEAL = "#2db4a7", TEAL_D = "#15807a", TEAL_L = "#8fe0d4", NAVY = "#232a5c", CYAN = "#8ff6ff", YEL = "#ffd23f", YEL_D = "#e2a51f";
type Prop = "banana" | "strawberry" | "magnifier" | "laser" | null;
type MikeO = { x: number; y: number; k?: number; tilt?: number; look?: number; eyes?: "open" | "wide" | "joy"; blink?: number; mouth?: "smile" | "o"; armL?: number; armR?: number; glow?: number; propL?: Prop; propR?: Prop; laserTo?: P };
const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 101; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
/** Mike's arm from the shoulder at angle a (0 hanging, PI straight up): the arm outline and the hand */
const arm = (side: -1 | 1, a: number): [P[], P] => { const sx = side * 90, sy = -150, ex = sx + side * Math.sin(a) * 72, ey = sy + Math.cos(a) * 72; return [capsule(sx, sy, ex, ey, 28), [ex, ey]]; };
const handAt = (o: MikeO, side: -1 | 1): P => { const [, h] = arm(side, side < 0 ? (o.armL ?? 0.25) : (o.armR ?? 0.25)), k = o.k ?? 1, r = o.tilt ?? 0; return [o.x + (h[0] * Math.cos(r) - h[1] * Math.sin(r)) * k, o.y + (h[0] * Math.sin(r) + h[1] * Math.cos(r)) * k]; };
const mike = (g: Gfx, f: number, o: MikeO) => {
  const lk = o.look ?? 0, bl = o.blink ?? 0, ex = lk * 16;
  const [aL, hL] = arm(-1, o.armL ?? 0.25), [aR, hR] = arm(1, o.armR ?? 0.25);
  g.push(o.x, o.y, o.k ?? 1, o.tilt ?? 0);
  // a cast shadow pooled on the ground, then the robot
  paint(g, () => g.wash(ell(4, -4, 118, 16), "#8c86a8", { seed: 499, alpha: 0.35, dx: 0, dy: 0, rim: false }));
  paint(g, () => {
    g.form(ell(-40, -16, 34, 17), "#3a4380", NAVY, { seed: 501, light: [-3, -3] });
    g.form(ell(44, -16, 34, 17), "#3a4380", NAVY, { seed: 502, light: [-3, -3] });
    g.form(circ(0, -148, 102, 36), TEAL, TEAL_D, { seed: 503, light: [-12, -14], hi: [-44, -206, 26, 13, -32] });
    g.form(capsule(0, -246, 0, -280, 9), "#3a4380", NAVY, { seed: 504, light: [-1, -1] });
    g.form(circ(8, -86, 19, 20), YEL, YEL_D, { seed: 505, light: [-3, -3] });
    g.form(ell(ex + 6, -160, 70, 50, 0, 32), "#2f377a", "#151a3f", { seed: 506, light: [-5, -5], hi: [ex - 28, -188, 14, 6, -20] });
  });
  const gl = o.glow ?? 0.5;
  g.group("plain", () => { g.glow(0, -294, 22 + 10 * gl, "#fff3a0", 0.55 + 0.3 * gl); });
  paint(g, () => g.form(circ(0, -294, 15, 20), YEL, YEL_D, { seed: 507, light: [-2, -3], hi: [-5, -300, 5, 3, -30] }));
  ink(g, () => {
    line_(g, circ(0, -148, 102, 36), 520, { w: 1.4, op: 0.5 });
    line_(g, ell(ex + 6, -160, 70, 50, 0, 32), 521, { w: 1.1, op: 0.45 });
    line_(g, ell(-40, -16, 34, 17), 522, { w: 1.1, op: 0.45 }); line_(g, ell(44, -16, 34, 17), 523, { w: 1.1, op: 0.45 });
    line_(g, circ(0, -294, 15, 20), 524, { w: 1, op: 0.45 }); line_(g, circ(8, -86, 19, 20), 525, { w: 1, op: 0.4 });
    line_(g, [[0, -246], [0, -279]], 526, { w: 1.1, op: 0.5, closed: false });
  });
  // face: glowing eyes and smile, painted crisp then haloed
  const wide = o.eyes === "wide" ? 1.3 : 1, ry = 16 * (1 - 0.9 * bl) * wide;
  g.group("plain", () => {
    if (o.eyes === "joy") [-16, 28].forEach((x) => { const c = g.cur; c.strokeStyle = CYAN; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(ex + x - 11, -158); c.quadraticCurveTo(ex + x, -178, ex + x + 11, -158); c.stroke(); g.touch(ex + x - 16, -182, ex + x + 16, -152); });
    else [-16, 28].forEach((x) => { g.glow(ex + x, -166, 18 * wide, CYAN, 0.3); g.fill(ell(ex + x, -166, 10 * wide, Math.max(1.2, ry), 0, 20), CYAN); });
    const c = g.cur; c.strokeStyle = CYAN; c.lineWidth = 5; c.lineCap = "round"; c.beginPath();
    if (o.mouth === "o") c.ellipse(ex + 6, -128, 8, 10, 0, 0, TAU); else c.arc(ex + 6, -150, 20, 0.25 * Math.PI, 0.75 * Math.PI);
    c.stroke(); g.touch(ex - 20, -140, ex + 32, -112);
  });
  // props held in the hands, then the arms over them
  const prop = (p: Prop, h: P, side: -1 | 1) => {
    if (p === "banana") drawBanana(g, f, h[0] + side * 6, h[1] - 30, 160, side < 0 ? -0.35 : 0.35, { seed: side < 0 ? 31 : 37 });
    if (p === "strawberry") strawberry(g, f, h[0], h[1] - 52, 105, { seed: 41, r: side * 0.12 });
    if (p === "magnifier") { const c: P = [h[0] + side * 40, h[1] - 64];
      paint(g, () => { g.form(capsule(h[0], h[1], c[0] - side * 18, c[1] + 26, 13), "#9a6a42", "#6d4528", { seed: 540 }); g.form(circ(c[0], c[1], 46), "#e8b443", "#b88220", { seed: 541 }); g.wash(circ(c[0], c[1], 36), "#dff3f8", { seed: 542, alpha: 0.7, rim: false, dx: 0, dy: 0 }); });
      ink(g, () => { line_(g, circ(c[0], c[1], 46), 543, { w: 1.1 }); line_(g, circ(c[0], c[1], 36), 544, { w: 0.9, op: 0.4 }); }); }
    if (p === "laser") { const tip: P = [h[0] + side * 30, h[1] - 44];
      paint(g, () => g.form(capsule(h[0], h[1], tip[0], tip[1], 12), "#5d6478", "#343a4c", { seed: 545 }));
      if (o.laserTo) g.group("plain", () => { const lt = o.laserTo!, k = o.k ?? 1, to: P = [(lt[0] - o.x) / k, (lt[1] - o.y) / k], c = g.cur; c.strokeStyle = "rgba(255,60,70,0.55)"; c.lineWidth = 3 / k; c.beginPath(); c.moveTo(tip[0], tip[1]); c.lineTo(to[0], to[1]); c.stroke(); g.touch(Math.min(tip[0], to[0]) - 4, Math.min(tip[1], to[1]) - 4, Math.max(tip[0], to[0]) + 4, Math.max(tip[1], to[1]) + 4); g.glow(to[0], to[1], 12 / k, "#ff4050", 0.9); g.fill(circ(to[0], to[1], 4 / k, 12), "#fff0f0"); }); }
  };
  prop(o.propL ?? null, hL, -1); prop(o.propR ?? null, hR, 1);
  paint(g, () => {
    g.form(aL, TEAL, TEAL_D, { seed: 510, light: [-3, -4] }); g.form(aR, TEAL, TEAL_D, { seed: 511, light: [-3, -4] });
    g.form(circ(hL[0], hL[1], 18, 18), TEAL_L, TEAL_D, { seed: 512, light: [-3, -4] }); g.form(circ(hR[0], hR[1], 18, 18), TEAL_L, TEAL_D, { seed: 513, light: [-3, -4] });
  });
  ink(g, () => { line_(g, aL, 530, { w: 1, op: 0.45 }); line_(g, aR, 531, { w: 1, op: 0.45 }); line_(g, circ(hL[0], hL[1], 18, 18), 532, { w: 0.9, op: 0.4 }); line_(g, circ(hR[0], hR[1], 18, 18), 533, { w: 0.9, op: 0.4 }); });
  g.pop();
};

// ---------------------------------------------------------------- banana (Musa)
const BAN = { yel: "#f3cf4c", yelD: "#c8952c", grn: "#9fbf5a", grnD: "#5f8a3e", stalk: "#8a8a48", stalkD: "#55562a", tip: "#4d3b2b" };
const BAN_HW = profile([[0, 0.024], [0.08, 0.028], [0.15, 0.08], [0.32, 0.104], [0.62, 0.104], [0.84, 0.08], [0.95, 0.034], [1, 0.02]]);
/** a banana finger: centre (x, y), length s, rotation r; ripe 0 green .. 1 yellow; flower > 0 shows the blossom at the tip */
const drawBanana = (g: Gfx, f: number, x: number, y: number, s: number, r: number, o: { ripe?: number; seed?: number; flower?: number; flip?: boolean } = {}) => {
  const ripe = o.ripe ?? 1, seed = o.seed ?? 1, fl = o.flip ? -1 : 1;
  const ctrl = xf([[-0.5, -0.07 * fl], [-0.25, 0.07 * fl], [0, 0.12 * fl], [0.25, 0.07 * fl], [0.5, -0.1 * fl]], x, y, s, r);
  const B = body(ctrl, (t) => BAN_HW(t) * s, 64), part = (t0: number, t1: number): P[] => { const L: P[] = [], R: P[] = []; for (let i = 0; i <= 10; i++) { const t = t0 + (t1 - t0) * (i / 10); L.push(B.at(t, -1.04)); R.push(B.at(t, 1.04)); } return [...L, ...R.reverse()]; };
  const col = mix(BAN.grn, BAN.yel, ripe), sh = mix(BAN.grnD, BAN.yelD, ripe);
  paint(g, () => {
    g.form(B.outline, col, sh, { seed, light: [-0.025 * s, -0.035 * s], hi: [B.at(0.45, -0.45)[0], B.at(0.45, -0.45)[1], 0.16 * s, 0.025 * s, (r * 180) / Math.PI] });
    g.form(part(0, 0.13), BAN.stalk, BAN.stalkD, { seed: seed + 1, light: [-2, -2] });
    g.form(part(0.95, 1), BAN.tip, "#2e2219", { seed: seed + 2, light: [-1, -1] });
  });
  ink(g, () => {
    line_(g, B.outline, seed + 3, { w: 1.1, op: 0.5 });
    line_(g, Array.from({ length: 12 }, (_, i) => B.at(0.14 + (i / 11) * 0.8, -0.3)), seed + 4, { w: 0.8, op: 0.3, closed: false });   // the angle (ridge) along the finger
    line_(g, Array.from({ length: 12 }, (_, i) => B.at(0.14 + (i / 11) * 0.8, 0.45)), seed + 5, { w: 0.7, op: 0.2, closed: false });
  });
  if ((o.flower ?? 0) > 0.02) {   // the female flower still on the tip of a young finger
    const k = o.flower!, tip = B.at(1, 0), d = B.tan(1), a = Math.atan2(d[1], d[0]), L = 0.16 * s * k;
    const pet = leafShape(tip, [tip[0] + Math.cos(a) * L, tip[1] + Math.sin(a) * L], 0.05 * s * k, 8);
    paint(g, () => { g.form(pet, "#fbf1d2", "#d8c38e", { seed: seed + 6, light: [-1, -1] }); g.form(circ(tip[0] + Math.cos(a) * L, tip[1] + Math.sin(a) * L, 0.025 * s * k, 10), "#f2d36a", "#c99a2e", { seed: seed + 7 }); });
    ink(g, () => line_(g, pet, seed + 8, { w: 0.7, op: 0.4 }));
  }
  void f;
};

// ---------------------------------------------------------------- strawberry (Fragaria)
const STR = { red: "#e2463f", redD: "#9e2230", pale: "#eef1cf", paleD: "#b9c48a", seed: "#f1d36a", seedD: "#b98f2a", leaf: "#6fa75a", leafD: "#3f6e45" };
const STR_HW = profile([[-0.42, 0.24], [-0.34, 0.42], [-0.16, 0.5], [0.06, 0.47], [0.28, 0.36], [0.46, 0.19], [0.56, 0.05], [0.58, 0]]);
type StrO = { seed?: number; r?: number; spin?: number; ripe?: number; grow?: number; calyx?: boolean; pistils?: number; up?: boolean; pick?: (p: P, size: number) => void };
/** a strawberry: centre (x, y), size s; spin turns it about its long axis (achenes slide round); ripe 0 pale .. 1 red;
 *  grow 0 = the flower's small domed receptacle .. 1 the full fruit; up = tip pointing up (a fruit still facing the sky) */
const strawberry = (g: Gfx, f: number, x: number, y: number, s: number, o: StrO = {}) => {
  const seed = o.seed ?? 1, ripe = o.ripe ?? 1, grow = o.grow ?? 1, spin = o.spin ?? 0, up = o.up ? -1 : 1;
  const sx = s * lerp(0.52, 1, grow), sy = s * lerp(0.26, 1, grow), r = o.r ?? 0;
  const at = (u: number, v: number): P => { const px = u * sx, py = v * sy * up; return [x + px * Math.cos(r) - py * Math.sin(r), y + px * Math.sin(r) + py * Math.cos(r)]; };
  const out: P[] = []; for (let i = 0; i <= 24; i++) { const v = -0.42 + (i / 24) * 1.0; out.push(at(STR_HW(v), v)); } for (let i = 24; i >= 0; i--) { const v = -0.42 + (i / 24) * 1.0; out.push(at(-STR_HW(v), v)); }
  const col = ripe < 0.5 ? mix(STR.pale, "#f6d0c0", ripe * 2) : mix("#f6d0c0", STR.red, (ripe - 0.5) * 2), sh = ripe < 0.5 ? mix(STR.paleD, "#d49482", ripe * 2) : mix("#d49482", STR.redD, (ripe - 0.5) * 2);
  const hiP = at(-0.2, -0.12);
  paint(g, () => g.form(smooth(out, true, 3), col, sh, { seed, light: [-0.04 * s, -0.05 * s * up], hi: [hiP[0], hiP[1], 0.1 * s, 0.05 * s, -35] }));
  ink(g, () => line_(g, smooth(out, true, 3), seed + 1, { w: 1.1, op: 0.5 }));
  // achenes in shallow dimples, on rows round the fruit; the far side is hidden, the edges foreshortened
  const pist = o.pistils ?? 0, dots: [P, number, number][] = [];
  let row = 0;
  for (let v = -0.3; v <= 0.5; v += 0.085, row++) {
    const hw = STR_HW(v), n = Math.max(3, Math.round(hw * 26));
    for (let j = 0; j < n; j++) { const th = (j / n) * TAU + row * 0.55 + spin, c = Math.cos(th); if (c < 0.12) continue;
      dots.push([at(hw * Math.sin(th) * 0.9, v + 0.035 * c * up), c, row * 31 + j]); }
  }
  const sz = s * 0.024 * lerp(0.7, 1, grow);
  g.group("paint", () => dots.forEach(([p, c]) => g.fill(ell(p[0], p[1] + sz * 0.5 * up, sz * 1.05 * (0.4 + 0.6 * c), sz * 0.9, 0, 10), mix(sh, "#5a1020", 0.25), 0.4 * ripe + 0.1)));
  g.group("plain", () => dots.forEach(([p, c]) => { const w = sz * (0.4 + 0.6 * c);
    g.fill(ell(p[0], p[1], w * 0.7, sz * 0.95, 0, 10), mix("#c8d06a", STR.seed, ripe), 0.95); g.fill(ell(p[0] - w * 0.2, p[1] - sz * 0.3, w * 0.25, sz * 0.3, 0, 8), "#fff6d0", 0.7);
    if (pist > 0.02) { const cc = g.cur; cc.strokeStyle = "#8aa34a"; cc.globalAlpha = pist * 0.9; cc.lineWidth = 1.3; cc.beginPath(); cc.moveTo(p[0], p[1]); cc.lineTo(p[0] + (p[0] - x) * 0.04, p[1] - sz * 2.2 * up); cc.stroke(); cc.globalAlpha = 1; g.touch(p[0] - 4, p[1] - sz * 3, p[0] + 4, p[1] + sz * 3); }
  }));
  dots.forEach(([p, c, id]) => o.pick?.(p, sz * (0.4 + 0.6 * c) + id * 0));
  if (o.calyx ?? true) {   // the green calyx: seven pointed sepals spread over the shoulders, and the stem
    const top = at(0, -0.4), sep: P[][] = [];
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 * up + (i - 3) * 0.42 * up + Math.sin(i * 7.1 + seed) * 0.08, L = s * (0.26 + 0.05 * Math.sin(i * 3.3)) * lerp(0.8, 1, grow);
      const tip: P = [top[0] + Math.sin(a + Math.PI / 2 * up) * L * 1.15 * (i - 3 === 0 ? 0.3 : 1), top[1] + up * (Math.abs(i - 3) * 0.035 * s - 0.04 * s) * (i - 3 === 0 ? -1 : 1)];
      sep.push(leafShape(top, tip, s * 0.055, 8)); }
    paint(g, () => { sep.forEach((p, i) => g.form(p, STR.leaf, STR.leafD, { seed: seed + 10 + i, light: [-2, -2] })); g.form(capsule(top[0], top[1], top[0] + s * 0.04, top[1] - s * 0.2 * up, s * 0.045), STR.leaf, STR.leafD, { seed: seed + 20 }); });
    ink(g, () => sep.forEach((p, i) => line_(g, p, seed + 30 + i, { w: 0.8, op: 0.42 })));
  }
  void f;
};

// ---------------------------------------------------------------- a generic flower in section, ripening into a berry
/** t 0: an open flower cut in half (sepals, petals, stamens, one pistil with its ovules); t 1: a fleshy berry, seeds inside */
const flowerToBerry = (g: Gfx, f: number, cx: number, cy: number, S: number, t: number, o: { glow?: number } = {}) => {
  const P_ = (x: number, y: number): P => [cx + x * S, cy + y * S];
  const fall = tw(t, 0.08, 0.42), wither = tw(t, 0.12, 0.4), swell = tw(t, 0.2, 0.95), skinT = tw(t, 0.45, 0.95);
  // the stem and receptacle stay; the sepals dry back a little
  paint(g, () => { g.form(capsule(cx, cy + 0.95 * S, cx, cy + 0.3 * S, 0.07 * S), "#7fae6a", "#4f7d58", { seed: 700 });
    [-1, 1].forEach((sd) => g.form(leafShape(P_(sd * 0.05, 0.3), P_(sd * lerp(0.36, 0.3, swell), lerp(0.14, 0.24, swell)), 0.06 * S), "#7fae6a", "#4f7d58", { seed: 701 + sd })); });
  // the petals and stamens, falling away
  if (fall < 1) {
    const petals = [-1, 1].map((sd) => { const dy = fall * fall * 1.6, rr = sd * fall * 0.9; return rot(leafShape(P_(sd * 0.1, 0.24), P_(sd * 0.58, -0.36), 0.17 * S, 12), cx + sd * 0.1 * S, cy + 0.24 * S, rr).map(([px, py]) => [px + sd * fall * 0.3 * S, py + dy * S] as P); });
    paint(g, () => petals.forEach((p, i) => g.form(p, "#f6b3cc", "#d4729a", { seed: 710 + i, light: [-3, -4] })), { alpha: 1 - fall * 0.5 });
    ink(g, () => petals.forEach((p, i) => line_(g, p, 712 + i, { w: 1, op: 0.45 })), { alpha: 1 - fall });
  }
  if (wither < 1) ink(g, () => [-1, 1].forEach((sd) => [0, 1, 2].forEach((j) => {
    const b = P_(sd * (0.08 + j * 0.02), 0.22), tp = P_(sd * (0.2 + j * 0.06) * (1 - wither * 0.5), -0.22 + j * 0.1 + wither * 0.3);
    line_(g, [b, [lerp(b[0], tp[0], 0.5) + sd * 6, lerp(b[1], tp[1], 0.5)], tp], 720 + j * 2 + sd, { w: 1.1, op: 0.55 * (1 - wither), closed: false });
  })));
  if (wither < 1) paint(g, () => [-1, 1].forEach((sd) => [0, 1, 2].forEach((j) => { const tp = P_(sd * (0.2 + j * 0.06) * (1 - wither * 0.5), -0.22 + j * 0.1 + wither * 0.3); g.form(ell(tp[0], tp[1], 0.035 * S, 0.02 * S, sd * 0.5, 12), "#f6cf4a", "#c99a2e", { seed: 730 + j + sd * 5 }); })), { alpha: 1 - wither });
  // the pistil: stigma and style shrivel; the ovary swells into the fruit
  const rx = lerp(0.15, 0.5, swell), ry = lerp(0.19, 0.55, swell), oy = lerp(0.11, -0.05, swell), oc = P_(0, oy);
  if (wither < 1) {
    const sty = capsule(cx, oc[1] - ry * S * 0.9, cx, cy - lerp(0.46, 0.2, wither) * S, 0.035 * S);
    paint(g, () => { g.form(sty, "#b9d27a", "#7fa14e", { seed: 740 }); g.form(circ(cx, cy - lerp(0.48, 0.22, wither) * S, 0.05 * S * (1 - wither * 0.6), 14), "#e9e07a", "#b0a645", { seed: 741 }); }, { alpha: 1 - wither * 0.7 });
  }
  if ((o.glow ?? 0) > 0) g.group("plain", () => g.glow(oc[0], oc[1], Math.max(rx, ry) * S * 1.1, "#fff1a8", o.glow!));
  const skin = mix("#9fc46a", "#8a2c5c", skinT), skinD = mix("#5f8a3e", "#561637", skinT), flesh = mix("#dbe9b4", "#f19ab4", skinT), ov = mix("#fffbe6", "#f3dfae", skinT);
  const wall = ell(oc[0], oc[1], rx * S, ry * S, 0, 40);
  paint(g, () => { g.form(wall, skin, skinD, { seed: 750, light: [-4, -5] }); g.wash(ell(oc[0], oc[1], rx * S * 0.86, ry * S * 0.86, 0, 36), flesh, { seed: 751, alpha: 0.92, dx: 0, dy: 0, shrink: 1, rim: true }); });
  // ovules (seeds-to-be) on the central placenta; they ripen into seeds
  const seeds: [number, number][] = [[-0.32, -0.5], [0.32, -0.42], [-0.36, -0.05], [0.34, 0.02], [-0.3, 0.42], [0.3, 0.46]];
  const sz = lerp(0.028, 0.06, swell) * S;
  paint(g, () => seeds.forEach(([u, v], i) => g.form(ell(oc[0] + u * rx * S, oc[1] + v * ry * S, sz * 0.8, sz, u * 0.6, 14), ov, mix("#c9c29a", "#b48a4a", skinT), { seed: 760 + i, light: [-1, -1] })));
  ink(g, () => { line_(g, wall, 770, { w: 1.2, op: 0.5 }); line_(g, [P_(0, oy - ry * 0.7), P_(0, oy + ry * 0.7)], 771, { w: 0.8, op: 0.25, closed: false });
    seeds.forEach(([u, v], i) => line_(g, ell(oc[0] + u * rx * S, oc[1] + v * ry * S, sz * 0.8, sz, u * 0.6, 14), 772 + i, { w: 0.7, op: 0.4 })); });
  void f;
};

// ---------------------------------------------------------------- banana cross-sections
/** a banana cut across: rounded, faintly angled; eating banana = a three-part core of tiny specks, wild = hard black seeds */
const bananaSlice = (g: Gfx, cx: number, cy: number, R: number, wild: boolean, seed: number) => {
  const shape = (k: number): P[] => Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * TAU, rr = R * k * (1 + 0.045 * Math.cos(5 * a + 0.4)); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.92] as P; });
  paint(g, () => { g.form(shape(1), BAN.yel, BAN.yelD, { seed, light: [-3, -4] }); g.form(shape(0.9), "#f8efcf", "#e2cf98", { seed: seed + 1, light: [-4, -5] }); });
  if (!wild) {
    ink(g, () => [0, 1, 2].forEach((j) => { const a = -Math.PI / 2 + j * TAU / 3; line_(g, [[cx, cy], [cx + Math.cos(a) * R * 0.28, cy + Math.sin(a) * R * 0.26]], seed + 10 + j, { w: 0.8, op: 0.3, closed: false }); }));
    g.group("paint", () => { const r = rng(seed + 20); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + j * TAU / 3 + (r() - 0.5) * 0.7, d = R * (0.08 + 0.17 * r()); g.fill(circ(cx + Math.cos(a) * d, cy + Math.sin(a) * d, R * 0.018 + r() * R * 0.01, 8), "#3a2a24", 0.85); } });
  } else {
    const r = rng(seed + 30), pos: P[] = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + j * TAU / 3 + (i - 2) * 0.32 + (r() - 0.5) * 0.12, d = R * (0.22 + (i % 2) * 0.26 + r() * 0.08); pos.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); }
    paint(g, () => pos.forEach((p, i) => g.form(ell(p[0], p[1], R * 0.1, R * 0.085, i, 14), "#3d3330", "#141010", { seed: seed + 40 + i, light: [-2, -2], hi: [p[0] - R * 0.03, p[1] - R * 0.03, R * 0.025, R * 0.015, -30] })));
  }
  ink(g, () => { line_(g, shape(1), seed + 5, { w: 1.2, op: 0.5 }); line_(g, shape(0.9), seed + 6, { w: 0.8, op: 0.3 }); });
};

// ---------------------------------------------------------------- a strawberry flower, face on
const flowerFace = (g: Gfx, f: number, cx: number, cy: number, R: number, pulse: number) => {
  paint(g, () => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i + 0.5) * TAU / 5; g.form(leafShape([cx, cy], [cx + Math.cos(a) * R * 1.02, cy + Math.sin(a) * R * 1.02], R * 0.14, 8), "#7fae6a", "#4f7d58", { seed: 800 + i }); } });
  const pet = Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + i * TAU / 5 + 0.05 * Math.sin(i * 3.1); return roundPetal([cx + Math.cos(a) * R * 0.12, cy + Math.sin(a) * R * 0.12], R * 0.9, a, R * 0.33, 0.08); });
  paint(g, () => pet.forEach((p, i) => g.form(p, "#fffdf7", "#cfd2e2", { seed: 810 + i, light: [-R * 0.04, -R * 0.05] })));
  ink(g, () => pet.forEach((p, i) => { line_(g, p, 820 + i, { w: 1.2, op: 0.5 }); const a = -Math.PI / 2 + i * TAU / 5; for (let k = -1; k <= 1; k++) line_(g, [[cx + Math.cos(a) * R * 0.3, cy + Math.sin(a) * R * 0.3], [cx + Math.cos(a + k * 0.16) * R * 0.75, cy + Math.sin(a + k * 0.16) * R * 0.75]], 830 + i * 3 + k, { w: 0.6, op: 0.18, closed: false }); }));
  // the ring of stamens, then the domed receptacle studded with pistils
  const nS = 22;
  ink(g, () => { for (let i = 0; i < nS; i++) { const a = (i / nS) * TAU; line_(g, [[cx + Math.cos(a) * R * 0.22, cy + Math.sin(a) * R * 0.22], [cx + Math.cos(a + 0.05) * R * 0.36, cy + Math.sin(a + 0.05) * R * 0.36]], 850 + i, { w: 1, op: 0.45, closed: false }); } });
  paint(g, () => { for (let i = 0; i < nS; i++) { const a = (i / nS) * TAU + 0.05; g.form(ell(cx + Math.cos(a) * R * 0.37, cy + Math.sin(a) * R * 0.37, R * 0.035, R * 0.025, a, 10), "#f6cf4a", "#c99a2e", { seed: 880 + i }); } g.form(circ(cx, cy, R * 0.22, 30), "#d9de6c", "#9aa63a", { seed: 900, light: [-R * 0.02, -R * 0.03], hi: [cx - R * 0.07, cy - R * 0.08, R * 0.06, R * 0.04, -30] }); });
  g.group("plain", () => { const ga = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < 90; i++) { const rr = Math.sqrt(i / 90) * R * 0.2, a = i * ga, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, lit = pulse > 0 ? clamp01(1 - Math.abs(i / 90 - pulse) * 6) : 0;
    if (lit > 0.05) g.glow(x, y, R * 0.03, "#fff3a0", lit * 0.8); g.fill(circ(x, y, R * 0.012 * (1 + lit * 0.6), 8), mix("#8aa53c", "#fff3a0", lit), 0.95); } });
  void f;
};

// ---------------------------------------------------------------- grapes, tomato
const grapes = (g: Gfx, x: number, y: number, s: number, seed: number, r = 0) => {
  const pos: P[] = [[0, -0.5], [-0.22, -0.4], [0.22, -0.4], [-0.32, -0.18], [0, -0.22], [0.32, -0.18], [-0.2, 0.04], [0.2, 0.04], [0, 0.24], [-0.08, 0.44]];
  const W = (p: P): P => { const c = Math.cos(r), sn = Math.sin(r); return [x + (p[0] * c - p[1] * sn) * s, y + (p[0] * sn + p[1] * c) * s]; };
  paint(g, () => { g.form(capsule(...W([0, -0.62]), ...W([0.08, -0.8]), s * 0.04), "#7d8a4a", "#4c5530", { seed }); pos.forEach((p, i) => { const q = W(p); g.form(circ(q[0], q[1], s * 0.15, 18), "#7d4a8c", "#3f2149", { seed: seed + 1 + i, light: [-s * 0.03, -s * 0.03], hi: [q[0] - s * 0.05, q[1] - s * 0.05, s * 0.035, s * 0.02, -35] }); }); });
  ink(g, () => pos.forEach((p, i) => { const q = W(p); line_(g, circ(q[0], q[1], s * 0.15, 18), seed + 20 + i, { w: 0.8, op: 0.38 }); }));
};
const tomato = (g: Gfx, x: number, y: number, s: number, seed: number, r = 0) => {
  const out = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * TAU, rr = s * 0.5 * (1 + 0.04 * Math.cos(6 * a)); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.86] as P; });
  const star = Array.from({ length: 5 }, (_, i) => { const a = r + i * TAU / 5 - Math.PI / 2; return leafShape([x, y - s * 0.4], [x + Math.cos(a) * s * 0.24, y - s * 0.4 + Math.sin(a) * s * 0.1], s * 0.04, 6); });
  paint(g, () => { g.form(out, "#e8453a", "#a12324", { seed, light: [-s * 0.04, -s * 0.05], hi: [x - s * 0.17, y - s * 0.14, s * 0.08, s * 0.04, -35] }); star.forEach((p, i) => g.form(p, "#6fa75a", "#3f6e45", { seed: seed + 1 + i })); });
  ink(g, () => { line_(g, out, seed + 10, { w: 1, op: 0.45 }); star.forEach((p, i) => line_(g, p, seed + 11 + i, { w: 0.7, op: 0.4 })); });
};

// ---------------------------------------------------------------- rooms
type Cam = { x: number; y: number; z: number };
const DY = 0;   // the 9:16 bottom band is the phone UI zone: subtitles sit just above it, the action above them
const withCam = (g: Gfx, c: Cam, depth: number, fn: () => void) => {
  const z = 1 + (c.z - 1) * depth, x = 540 + (c.x - 540) * depth, y = 960 + (c.y - 960) * depth;
  g.push(540 - x * z, 960 - y * z + DY, z); fn(); g.pop();
};
/** a pale studio: a loose wall wash, a soft window of light, a table top and its front edge */
const room = (g: Gfx, cam: Cam, o: { wall: string; table: string; ty?: number; seed?: number; window?: boolean }) => {
  const ty = o.ty ?? 1300, sd = o.seed ?? 1;
  withCam(g, cam, 0.3, () => paint(g, () => {
    bgWash(g, blob(540, 620, 760, 620, sd, 0.12, 18), o.wall, sd, 0.4);
    if (o.window ?? true) { g.wash(rect(640, 420, 330, 420), "#ffffff", { seed: sd + 1, alpha: 0.5, rim: false, dx: 0, dy: 0 }); }
  }));
  withCam(g, cam, 1, () => {
    paint(g, () => { bgWash(g, [[-500, ty], [1580, ty - 10], [1580, 2600], [-500, 2600]], o.table, sd + 2, 0.55); g.wash([[-500, ty + 50], [1580, ty + 40], [1580, ty + 90], [-500, ty + 100]], mix(o.table, "#5a4030", 0.35), { seed: sd + 3, alpha: 0.35, rim: false, dx: 0, dy: 0 }); });
    ink(g, () => line_(g, [[-500, ty + 2], [1580, ty - 8]], sd + 4, { w: 1.2, op: 0.4, closed: false }));
  });
};

// ---------------------------------------------------------------- the frame
const FONT = (px: number, w = 800) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
/** the title: a swatch of watercolour brushed on from the left, then dark letters on it */
const title = (g: Gfx, ctx: Ctx, env: Env, i: number, l: number) => {
  const t = l - 2; if (t < 0) return;
  const text = TITLES[i];
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.font = FONT(80);
  let lines = [text]; if (ctx.measureText(text).width > 860) { let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j; lines = [text.slice(0, best), text.slice(best + 1)]; }
  const wMax = Math.max(...lines.map((s) => ctx.measureText(s).width)), lh = 88, cy = 290, h = lh * lines.length + 46;
  ctx.restore();
  const brush = outC(seg(t, 0, 9)), x0 = 540 - wMax / 2 - 50, x1 = x0 + (wMax + 100) * brush;
  if (brush > 0.02) g.group("paint", () => g.wash([[x0, cy - h / 2 + 6], [x1, cy - h / 2 - 4], [x1 + 6, cy + h / 2 - 2], [x0 - 4, cy + h / 2 + 6]], SWATCH[i], { seed: 950 + i, alpha: 0.8, dx: 0, dy: 0, shrink: 1, rim: true }));
  const k = seg(t, 3, 10);
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.globalAlpha = k;
  ctx.font = FONT(80); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#3a2c33";
  lines.forEach((s, j) => ctx.fillText(s, 540, cy + (j - (lines.length - 1) / 2) * lh + 4 + (1 - k) * 10));
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd23f", color: "#fffaf0", plate: "rgba(58,44,51,0.84)", font: (px: number) => FONT(px, 700), home: [0.5, 0.735] as [number, number] };
type ShotFn = (g: Gfx, f: number, l: number, len: number) => void;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, l: number, env: Env) => {
  const f = CUTS[i] + l, len = CUTS[i + 1] - CUTS[i];
  ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, env.W, env.H);
  const g = new Gfx(ctx, env, f, PENCIL);
  fn(g, f, l, len);
  title(g, ctx, env, i, l);
  g.paper("paper", 0.12); g.paper("coldpress", 0.16);
  g.vignette("rgba(120,96,80,0.16)");
  drawSubtitles(ctx, env, f, EVENTS, SUB);
};

// 1 · NOT A BERRY?! Mike at a fruit-shop counter, a banana in one hand and a strawberry in the other,
// looks from one to the other and his eyes go wide; the shelves behind are loose, out-of-focus washes.
// Quick push in.
const s1: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len, outC), cam: Cam = { x: 540, y: 1000 + 40 * t, z: 1.0 + 0.16 * t };
  withCam(g, cam, 0.35, () => {
    paint(g, () => { bgWash(g, blob(540, 700, 760, 560, 3, 0.1, 18), "#f3dcc0", 3, 0.45);
      [520, 820].forEach((y, j) => g.wash(rect(-100, y, 1300, 34), "#b58a62", { seed: 10 + j, alpha: 0.5, dx: 0, dy: 0, rim: false })); }, { blur: 3 });
    paint(g, () => { const r = rng(20); const cols = ["#f3cf4c", "#e2463f", "#f39a3a", "#7d4a8c", "#9fbf5a", "#e8453a"];
      for (let j = 0; j < 2; j++) for (let i = 0; i < 14; i++) { const x = -60 + i * 90 + r() * 30, y = (j ? 800 : 500) - 30 - r() * 40; g.wash(blob(x, y, 40 + r() * 18, 30 + r() * 12, 30 + i + j * 20, 0.2, 10), cols[(i + j * 3) % 6], { seed: 30 + i + j * 20, alpha: 0.6, dx: 0, dy: 0, rim: true }); } }, { blur: 7 });
  });
  withCam(g, cam, 1, () => {
    paint(g, () => { bgWash(g, [[-500, 1260], [1580, 1250], [1580, 2600], [-500, 2600]], "#e9d4b4", 5, 0.6); g.wash([[-500, 1300], [1580, 1292], [1580, 1340], [-500, 1350]], "#c9a57e", { seed: 6, alpha: 0.4, rim: false, dx: 0, dy: 0 }); });
    ink(g, () => line_(g, [[-500, 1262], [1580, 1252]], 7, { w: 1.2, op: 0.4, closed: false }));
    const look = l < 30 ? -0.7 : l < 58 ? 0.7 : l < 80 ? -0.7 : 0.1 * Math.sin(l / 9);
    const wow = l > 84;
    mike(g, f, { x: 540, y: 1262 + Math.sin(f / 10) * 3, k: 1.35, armL: 1.45 + 0.08 * Math.sin(f / 13), armR: 1.45 + 0.08 * Math.sin(f / 13 + 1), propL: "banana", propR: "strawberry", look, eyes: wow ? "wide" : "open", mouth: wow ? "o" : "smile", blink: wow ? 0 : blinkAt(f, 1), glow: wow ? 1 : 0.4 });
  });
};

// 2 · BOTANY VS FOOD. A kitchen fruit bowl on one side of the table, a botanist's plate pinned on the
// other where a painted flower drops its petals while its ovary swells and glows; Mike turns from the
// bowl to the plate. A slow sideways glide (parallax between wall, table and plate).
const s2: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 500 + 90 * t, y: 1000, z: 1.05 };
  room(g, cam, { wall: "#dfeccf", table: "#e8d3b2", ty: 1270, seed: 60 });
  withCam(g, cam, 0.7, () => {   // the pinned plate
    const px = 770, py = 770;
    paint(g, () => { g.form(rect(px - 230, py - 330, 460, 640), "#fffaf0", "#d8cdb8", { seed: 70, light: [-4, -4] }); });
    ink(g, () => { line_(g, rect(px - 230, py - 330, 460, 640), 71, { w: 1, op: 0.35 }); line_(g, rect(px - 200, py - 300, 400, 580), 72, { w: 0.7, op: 0.2 }); });
    paint(g, () => [[px - 200, py - 310], [px + 200, py - 310]].forEach(([x, y], i) => g.form(circ(x, y, 10, 12), "#d6453d", "#8e1e22", { seed: 73 + i })));
    flowerToBerry(g, f, px, py - 10, 340, 0.62 * tw(l, 20, len - 10), { glow: 0.5 * tw(l, 40, 90) });
  });
  withCam(g, cam, 1, () => {
    // the fruit bowl: food
    paint(g, () => { g.form([[60, 1150], [400, 1150], [360, 1250], [100, 1250]], "#9fc5e2", "#5f8db3", { seed: 80, light: [-4, -4] }); });
    tomato(g, 140, 1118, 90, 81); grapes(g, 330, 1100, 120, 82, 0.3); drawBanana(g, f, 220, 1080, 190, -0.25, { seed: 83 }); strawberry(g, f, 270, 1135, 70, { seed: 84, r: 0.5 });
    paint(g, () => g.form([[50, 1150], [410, 1150], [404, 1172], [56, 1172]], "#b5d4ea", "#6c97bc", { seed: 85 }));
    ink(g, () => line_(g, [[60, 1150], [400, 1150], [360, 1250], [100, 1250]], 86, { w: 1.1, op: 0.45 }));
    const turn = tw(l, 30, 50);
    mike(g, f, { x: 520, y: 1272 + Math.sin(f / 10) * 3, k: 0.95, look: lerp(-0.8, 0.9, turn), armR: lerp(0.3, 2.1, tw(l, 40, 56, outBack)) * (1 - tw(l, 120, 136)) + 0.25, armL: 0.3, eyes: "open", blink: blinkAt(f, 1) });
  });
};

// 3 · ONE OVARY. Macro on one flower cut in half: the pistil's single ovary holds several ovules. The
// petals fall, the ovary swells and ripens into a fleshy berry with the seeds inside; Mike, small at the
// foot of it, keeps a laser dot on the ovary. Slow macro dolly in.
const s3: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 540, y: 900, z: 1.0 + 0.08 * t };
  room(g, cam, { wall: "#f4dbe4", table: "#ead8c2", ty: 1330, seed: 90, window: false });
  withCam(g, cam, 1, () => {
    const dev = tw(l, 36, len - 14), S = 430, cx = 560, cy = 880;
    flowerToBerry(g, f, cx, cy, S, dev, { glow: 0.35 * tw(l, 10, 30) * (1 - tw(l, 120, 170)) });
    const oy = lerp(0.11, -0.05, tw(dev, 0.2, 0.95));
    const mo: MikeO = { x: 190, y: 1332, k: 0.72, armR: 2.2, armL: 0.3, propR: "laser", look: 0.6, eyes: dev > 0.8 ? "joy" : "open", blink: blinkAt(f, 1), laserTo: [cx + 0.06 * S + Math.sin(f / 9) * 6, cy + oy * S + Math.cos(f / 11) * 6] };
    mike(g, f, mo);
  });
};

// 4 · BANANA = BERRY. A banana plant: a hanging stalk ends in the purple heart of bracts; up the stalk,
// rows of young fingers, each with its small cream flower at the tip, grow, curve upward and ripen from
// green to yellow. Mike watches from a little wooden platform. A slow tracking climb from heart to fruit.
const s4: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 560, y: 1060 - 200 * t, z: 1.08 };
  withCam(g, cam, 0.3, () => paint(g, () => { bgWash(g, blob(540, 900, 820, 900, 110, 0.1, 18), "#cfe7d6", 110, 0.45); g.wash(circ(870, 380, 90), "#fff0a8", { seed: 111, alpha: 0.6, rim: false, dx: 0, dy: 0 }); }));
  withCam(g, cam, 0.6, () => {   // big paddle leaves, split along their veins, behind the stem
    const lv: [P, P, number][] = [[[760, 560], [180, 160], 150], [[760, 560], [1240, 120], 160], [[760, 640], [1180, 980], 120]];
    paint(g, () => lv.forEach(([b, tp, w], i) => g.form(leafShape(b, tp, w, 14), "#86b86e", "#4f8558", { seed: 120 + i, light: [-6, -6] })));
    ink(g, () => lv.forEach(([b, tp, w], i) => { line_(g, leafShape(b, tp, w, 14), 125 + i, { w: 1.1, op: 0.4 }); line_(g, [b, tp], 128 + i, { w: 1, op: 0.35, closed: false });
      for (let k = 1; k < 8; k++) { const u = k / 8, m: P = [lerp(b[0], tp[0], u), lerp(b[1], tp[1], u)], dx = tp[0] - b[0], dy = tp[1] - b[1], L = Math.hypot(dx, dy); line_(g, [m, [m[0] - dy / L * w * 0.9 + dx / L * 30, m[1] + dx / L * w * 0.9 + dy / L * 30]], 140 + i * 10 + k, { w: 0.6, op: 0.2, closed: false }); } }));
  });
  withCam(g, cam, 1, () => {
    paint(g, () => g.form(capsule(800, 2100, 760, 520, 110), "#9cbf7a", "#5f8a55", { seed: 150, light: [-12, -4] }));
    ink(g, () => { line_(g, capsule(800, 2100, 760, 520, 110), 151, { w: 1.2, op: 0.4 }); for (let k = -2; k <= 2; k++) line_(g, [[800 + k * 20, 2100], [780 + k * 18 + Math.sin(k) * 6, 1300], [760 + k * 16, 560]], 155 + k, { w: 0.7, op: 0.22, closed: false }); });
    paint(g, () => [-1, 1].forEach((sd, i) => g.wash([[780 + sd * 46, 2100], [762 + sd * 44, 560], [762 + sd * 30, 560], [780 + sd * 30, 2100]], "#5f8a55", { seed: 158 + i, alpha: 0.35, rim: false, dx: 0, dy: 0 })));
    const stalk: P[] = smooth([[740, 560], [600, 590], [500, 700], [470, 860], [480, 1020], [500, 1110]], false, 8);
    paint(g, () => g.form(capsule(740, 560, 600, 590, 30), "#8aa860", "#55733c", { seed: 152 }));
    ink(g, () => line_(g, stalk, 153, { w: 3, op: 0.5, closed: false }));
    paint(g, () => { for (let i = 1; i < stalk.length; i++) g.form(capsule(stalk[i - 1][0], stalk[i - 1][1], stalk[i][0], stalk[i][1], 24), "#8aa860", "#55733c", { seed: 154 + (i % 7) }); });
    // two hands of fingers on the stalk, curving up
    const grow = tw(l, 6, 120, outC), ripe = tw(l, 90, len - 6);
    const hands: [P, number[]][] = [[[480, 760], [-2.2, -1.95, -1.7, -1.45, -1.2]], [[472, 900], [-2.3, -2.05, -1.8, -1.55, -1.3]]];
    hands.forEach(([b, angs], hi) => angs.forEach((a, j) => { const L = 190 * lerp(0.35, 1, grow), c: P = [b[0] + Math.cos(a) * L * 0.5 + (j - 2) * 6, b[1] + Math.sin(a) * L * 0.5];
      drawBanana(g, f, c[0], c[1], L, a, { seed: 160 + hi * 10 + j, ripe: ripe * (hi ? 0.85 : 1), flower: 1 - tw(l, 40, 110), flip: true }); }));
    // the heart: overlapping purple-red bracts, the lowest lifted to show its row of flowers
    const hc: P = [505, 1170], sw = Math.sin(f / 40) * 0.03;
    const heart = rot(smooth([[hc[0], hc[1] - 90], [hc[0] + 70, hc[1] - 40], [hc[0] + 60, hc[1] + 60], [hc[0], hc[1] + 140], [hc[0] - 60, hc[1] + 60], [hc[0] - 70, hc[1] - 40]], true, 6), hc[0], hc[1] - 90, sw);
    const lift = tw(l, 10, 60);
    paint(g, () => { g.form(heart, "#93325a", "#521a35", { seed: 170, light: [-8, -8], hi: [hc[0] - 30, hc[1] - 20, 16, 30, -10] });
      for (let k = 0; k < 4; k++) g.form(leafShape([hc[0] - 40 + k * 26, hc[1] - 60], [hc[0] - 40 + k * 26 - 4, hc[1] - 60 - 34 * lift], 9, 6), "#fbf1d2", "#d8c38e", { seed: 172 + k });
      g.form(rot(leafShape([hc[0] - 50, hc[1] - 70], [hc[0] + 50, hc[1] - 70], 26, 8), hc[0] - 50, hc[1] - 70, -0.5 * lift), "#a8406a", "#6a2244", { seed: 171 }); });
    ink(g, () => { line_(g, heart, 175, { w: 1.2, op: 0.45 }); for (let k = 0; k < 3; k++) line_(g, [[hc[0] - 50 + k * 8, hc[1] - 30 + k * 40], [hc[0], hc[1] + k * 40 + 20], [hc[0] + 50 - k * 8, hc[1] - 30 + k * 40]], 176 + k, { w: 0.9, op: 0.3, closed: false }); });
    // the platform and Mike
    paint(g, () => { g.form(rect(70, 1250, 300, 26), "#b0814f", "#7a5432", { seed: 180 }); [90, 340].forEach((x, i) => g.form(rect(x, 1276, 18, 700), "#a27445", "#6d4a2b", { seed: 181 + i })); });
    ink(g, () => { line_(g, rect(70, 1250, 300, 26), 183, { w: 1, op: 0.45 }); line_(g, [[80, 1250], [80, 1130], [360, 1130], [360, 1250]], 184, { w: 2.2, op: 0.55, closed: false }); });
    mike(g, f, { x: 220, y: 1252 + Math.sin(f / 10) * 2, k: 0.62, look: 0.8, armR: 1.6 * tw(l, 100, 116, outBack) + 0.3, armL: 0.3, eyes: ripe > 0.6 ? "joy" : "open", blink: blinkAt(f, 1) });
  });
};

// 5 · WHERE ARE THE SEEDS? Two banana slices hang over the counter: the eating banana with only tiny dark
// specks at its core, and a wild banana packed with hard black seeds. Mike holds his magnifier to each.
// The camera pans from one to the other.
const s5: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 420 + 220 * t, y: 960, z: 1.1 };
  room(g, cam, { wall: "#e4dcf2", table: "#e8d6bd", ty: 1300, seed: 200, window: false });
  withCam(g, cam, 1, () => {
    const b1 = Math.sin(f / 16) * 10, b2 = Math.sin(f / 16 + 2) * 10;
    paint(g, () => { g.wash(ell(300, 1290, 150, 18), "#8c86a8", { seed: 201, alpha: 0.3, rim: false, dx: 0, dy: 0 }); g.wash(ell(820, 1290, 150, 18), "#8c86a8", { seed: 202, alpha: 0.3, rim: false, dx: 0, dy: 0 }); });
    bananaSlice(g, 300, 820 + b1, 190, false, 210);
    bananaSlice(g, 820, 820 + b2, 190, true, 230);
    // a whole banana under each slice: a long cultivated one, a stubby wild one
    drawBanana(g, f, 300, 1150, 300, 0.05, { seed: 250 }); drawBanana(g, f, 820, 1160, 230, -0.05, { seed: 255, ripe: 0.8 });
    const over = tw(l, 70, 110), mx = lerp(470, 640, over);
    const mo: MikeO = { x: mx, y: 1302 + Math.sin(f / 10) * 2, k: 0.78, armR: lerp(2.5, 0.3, over), armL: lerp(0.3, 2.5, over), propR: over < 0.5 ? "magnifier" : null, propL: over >= 0.5 ? "magnifier" : null, look: lerp(-0.8, 0.8, over), eyes: over > 0.9 ? "wide" : "open", blink: blinkAt(f, 1) };
    mike(g, f, mo);
  });
};

// 6 · STRAWBERRY SECRET. A strawberry flower fills the frame face on: five white petals, a ring of
// stamens and a domed yellow-green centre studded with many tiny separate pistils, which light up one
// after another; Mike, tiny, stands on a petal and looks. Slow zoom in.
const s6: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 540, y: 880, z: 1.0 + 0.22 * t };
  withCam(g, cam, 0.4, () => paint(g, () => { bgWash(g, blob(540, 900, 900, 900, 300, 0.1, 18), "#bfdcae", 300, 0.55);
    for (let i = 0; i < 6; i++) { const a = i * 1.1 + 0.3; g.form(leafShape([540 + Math.cos(a) * 200, 880 + Math.sin(a) * 200], [540 + Math.cos(a) * 640, 880 + Math.sin(a) * 640], 170, 12), "#8cbc74", "#5a8c5c", { seed: 301 + i, light: [-8, -8] }); } }, { blur: 2 }));
  withCam(g, cam, 1, () => {
    flowerFace(g, f, 540, 880, 400, l > 50 ? ((l - 50) % 90) / 90 : 0);
    mike(g, f, { x: 760, y: 1170 + Math.sin(f / 10) * 2, k: 0.34, look: -0.9, armL: 1.9 * tw(l, 60, 76, outBack) + 0.3, armR: 0.3, eyes: l > 100 ? "wide" : "open", blink: blinkAt(f, 1) });
  });
};

// 7 · TINY FRUITS OUTSIDE. A red strawberry turns slowly on a pedestal; a lens swells out of one of the
// dots on its skin: the dot is itself a tiny dry fruit, its wall wrapped round a single seed. Mike throws
// up his arms. Macro, the lens racks into focus.
const s7: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 540, y: 930, z: 1.05 + 0.05 * t };
  room(g, cam, { wall: "#f7e2cf", table: "#e7d0b4", ty: 1300, seed: 400, window: true });
  withCam(g, cam, 1, () => {
    paint(g, () => { g.form([[300, 1240], [560, 1240], [540, 1300], [320, 1300]], "#d9cfe0", "#9e90b0", { seed: 401 }); g.form(ell(430, 1240, 130, 22), "#ece6f0", "#b9adc8", { seed: 402 }); });
    let pickP: P = [430, 900], best = -1;
    strawberry(g, f, 430, 990, 420, { seed: 410, spin: l * 0.012, pick: (p, sz) => { const sc = sz - Math.hypot(p[0] - 520, p[1] - 930) * 0.02; if (sc > best) { best = sc; pickP = p; } } });
    // the lens: a white circle with a cut-away achene (dry wall round one seed), joined to its dot
    const pop = tw(l, 40, 62, outBack), C: P = [800, 640], R = 190 * pop;
    if (pop > 0.02) {
      g.group("plain", () => { const c = g.cur; c.strokeStyle = "rgba(61,52,55,0.45)"; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(pickP[0], pickP[1]); c.lineTo(C[0] - R * 0.7, C[1] + R * 0.7); c.stroke(); c.setLineDash([]); g.touch(pickP[0] - 4, C[1] - 4, C[0] + 4, pickP[1] + 4); g.glow(pickP[0], pickP[1], 14, "#fff3a0", 0.8); });
      paint(g, () => { g.form(circ(C[0], C[1], R), "#fffdf6", "#e6dccb", { seed: 420, light: [-4, -4] });
        const A = smooth([[C[0], C[1] - R * 0.62], [C[0] + R * 0.3, C[1] - R * 0.2], [C[0] + R * 0.26, C[1] + R * 0.38], [C[0], C[1] + R * 0.56], [C[0] - R * 0.26, C[1] + R * 0.38], [C[0] - R * 0.3, C[1] - R * 0.2]], true, 6);
        g.form(A, "#e2bd58", "#a87e26", { seed: 421, light: [-R * 0.03, -R * 0.04] });
        const open = tw(l, 70, 96);
        g.form(ell(C[0], C[1] + R * 0.06, R * 0.17 * (0.3 + 0.7 * open), R * 0.34 * (0.3 + 0.7 * open), 0, 24), "#fbf0d2", "#d9c08a", { seed: 422, light: [-2, -3] });
        g.form(ell(C[0], C[1] - R * 0.14, R * 0.07 * open, R * 0.1 * open, 0, 14), "#c9d88a", "#8aa04a", { seed: 423 }); });
      ink(g, () => { line_(g, circ(C[0], C[1], R), 424, { w: 1.6, op: 0.55 }); line_(g, ell(C[0], C[1] + R * 0.06, R * 0.17, R * 0.34, 0, 24), 425, { w: 0.9, op: 0.4 * tw(l, 70, 96) }); });
    }
    const wow = l > 100;
    mike(g, f, { x: 820, y: 1302 + Math.sin(f / 10) * 2, k: 0.78, look: -0.7, armL: wow ? 2.6 : 1.2 * tw(l, 50, 66), armR: wow ? 2.6 : 0.3, eyes: wow ? "wide" : "open", mouth: wow ? "o" : "smile", blink: wow ? 0 : blinkAt(f, 1) });
  });
};

// 8 · AGGREGATE FRUIT. One strawberry flower, side on, ripens in time-lapse: the petals drop, and the
// domed receptacle swells, pales and reddens into the fruit while the pistils, now achenes, ride out
// on its surface. Mike watches it grow. Locked macro with a gentle push in.
const s8: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 540, y: 920, z: 1.0 + 0.07 * t };
  room(g, cam, { wall: "#f9dad3", table: "#e6d1b6", ty: 1320, seed: 500, window: false });
  withCam(g, cam, 1, () => {
    const dev = tw(l, 10, len - 30), fall = tw(dev, 0.05, 0.3), grow = tw(dev, 0.15, 1), ripe = tw(dev, 0.45, 1);
    paint(g, () => g.form(capsule(560, 1330, 545, 1000, 22), "#7fae6a", "#4f7d58", { seed: 501 }));
    ink(g, () => line_(g, capsule(560, 1330, 545, 1000, 22), 502, { w: 1, op: 0.4 }));
    const base: P = [545, 990];
    // the petals, side on, dropping away
    if (fall < 1) { const pts = [-1, 1].map((sd) => rot(roundPetal(base, 230, -Math.PI / 2 + sd * 0.85, 120, 0.05), base[0], base[1], sd * fall * 1.2).map(([x, y]) => [x + sd * fall * 160, y + fall * fall * 520] as P));
      paint(g, () => pts.forEach((p, i) => g.form(p, "#fffdf7", "#cfd2e2", { seed: 510 + i, light: [-5, -6] })), { alpha: 1 - fall * 0.6 });
      ink(g, () => pts.forEach((p, i) => line_(g, p, 512 + i, { w: 1.1, op: 0.5 })), { alpha: 1 - fall }); }
    // the receptacle (sepals at its base) swelling into the fruit, tip up
    const S = lerp(300, 470, grow), cy = base[1] - 0.42 * S * lerp(0.26, 1, grow) - 4;
    strawberry(g, f, base[0], cy, S, { seed: 520, up: true, grow, ripe, pistils: 1 - tw(dev, 0.1, 0.35) });
    mike(g, f, { x: 200, y: 1322 + Math.sin(f / 10) * 2, k: 0.7, look: 0.8, armR: 1.5 * tw(l, 120, 136, outBack) + 0.3, armL: 0.3, eyes: ripe > 0.8 ? "wide" : "open", blink: blinkAt(f, 1) });
  });
};

// 9 · MORE SURPRISES. A berry table glows: grapes and a tomato roll in to join the banana, while the
// strawberry sits apart on its own little pedestal; Mike claps. A sweeping move along the table.
const s9: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 570 - 40 * t, y: 1010, z: 1.13 - 0.06 * t };
  room(g, cam, { wall: "#d9ecf4", table: "#ead6b8", ty: 1250, seed: 600 });
  withCam(g, cam, 1, () => {
    g.group("plain", () => g.glow(560, 1060, 280, "#fff1a8", 0.55 + 0.1 * Math.sin(f / 8)));
    const board: P[] = [[300, 1160], [820, 1160], [800, 1205], [320, 1205]], ped: P[] = [[900, 1130], [1030, 1130], [1020, 1205], [910, 1205]];
    paint(g, () => { g.form(board, "#f4dc8e", "#c9a84e", { seed: 601 }); g.form(ped, "#d9cfe0", "#9e90b0", { seed: 602 }); });
    ink(g, () => { line_(g, board, 603, { w: 1, op: 0.4 }); line_(g, ped, 604, { w: 1, op: 0.4 }); });
    drawBanana(g, f, 560, 1110, 280, 0.02, { seed: 610 });
    const rg = tw(l, 6, 40, outC), rt = tw(l, 20, 54, outC);
    grapes(g, lerp(-160, 380, rg), 1062, 180, 620, (1 - rg) * -3);
    tomato(g, lerp(1300, 750, rt), 1112, 100, 640, (1 - rt) * 4);
    strawberry(g, f, 965, 1062, 120, { seed: 650, r: Math.sin(f / 20) * 0.04 });
    const clap = l > 50 ? Math.abs(Math.sin(l / 4)) : 0;
    mike(g, f, { x: 150, y: 1252 + Math.sin(f / 10) * 2, k: 0.78, look: 0.6, armL: 1.6 + 0.45 * clap, armR: 1.6 + 0.45 * clap, eyes: l > 50 ? "joy" : "open", blink: blinkAt(f, 1), glow: 0.8 });
  });
};

// 10 · DID YOU KNOW? Mike holds the banana high; small painted fruits float round him in a sunny fruit
// lab, the strawberry bounces on the counter, and dabs of colour fall like confetti. A cheerful pull back.
const s10: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 540, y: 1020, z: 1.22 - 0.2 * t };
  room(g, cam, { wall: "#fbe7b0", table: "#ead6b8", ty: 1300, seed: 700 });
  withCam(g, cam, 0.6, () => paint(g, () => g.wash(circ(820, 420, 110), "#ffe9a0", { seed: 701, alpha: 0.6, rim: false, dx: 0, dy: 0 })));
  withCam(g, cam, 1, () => {
    const fl = (k: number) => Math.sin(f / 14 + k) * 16;
    grapes(g, 180, 720 + fl(0), 150, 710, Math.sin(f / 30) * 0.2);
    tomato(g, 900, 760 + fl(1), 120, 730, Math.sin(f / 26) * 0.3);
    drawBanana(g, f, 870, 1010 + fl(2), 170, 0.5 + Math.sin(f / 22) * 0.2, { seed: 740 });
    strawberry(g, f, 190, 1000 + fl(3), 100, { seed: 750, r: Math.sin(f / 24) * 0.3 });
    const hop = Math.abs(Math.sin(l / 7)) * 60, sq = 1 - 0.12 * Math.max(0, Math.cos(l / 7 * 2)) * (hop < 10 ? 1 : 0);
    strawberry(g, f, 780, 1250 - hop - 50 * sq, 110, { seed: 760 });
    const wave = l > 120 ? 0.25 * Math.sin(l / 3) : 0;
    mike(g, f, { x: 470, y: 1300 - Math.max(0, Math.sin(l / 8)) * 18 * tw(l, 10, 30), k: 1.0, look: 0.2, armR: 2.9 + wave, armL: l > 120 ? 2.2 + 0.4 * Math.sin(l / 3) : 0.5, propR: "banana", eyes: "joy", glow: 0.7 + 0.3 * Math.sin(l / 4) });
    // confetti: dabs of paint drifting down
    g.group("paint", () => { for (let i = 0; i < 34; i++) { const r = rng(780 + i), x = r() * 1200 - 60, sp = 2 + r() * 3, y = ((r() * 1700 + l * sp) % 1500) + 380;
      g.wash(rot(ell(x, y, 11, 6, 0, 10), x, y, l / (12 + r() * 20) + i), ["#f3cf4c", "#e2463f", "#7d4a8c", "#6fa75a", "#9fd0e8", "#f39a90"][i % 6], { seed: 780 + i, alpha: 0.75, dx: 0, dy: 0, rim: true }); } });
  });
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(bananaScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const banana: Film = {
  meta: { title: "Bananas Are Berries, but Strawberries Aren't", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 110,
    score: { tempo: BPM, form: "puzzle botany ovary banana seeds secret achenes aggregate surprises finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
