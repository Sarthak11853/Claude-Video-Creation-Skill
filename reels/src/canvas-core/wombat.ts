// THE ANIMAL THAT PRODUCES CUBE-SHAPED POOP. A ~58 s vertical (9:16) narrated explainer in CUT-PAPER
// COLLAGE: there is not one drawn line in it. Every form is a piece of coloured paper, TORN (a white
// fibrous core shows along the edge: fur, leaves, earth) or SCISSOR-cut (crisp: Mike, the models, the
// lab); every piece lifts a little off the one below and throws a soft shadow down and to the right;
// every paper has its own fibres and uneven dye. Form is made by laying a darker paper into the shade
// and a lighter one where the light lands (the sun is upper left). Characters move like stop-motion
// puppets: each piece keeps its own torn edge while it moves (edges are torn in the piece's own frame).
//
// Story in three sentences:
//   Setup:          Mike finds a little brown cube in a sunny Australian woodland; its maker is a wombat.
//   Transformation: inside the end of the wombat's intestine, stiff and stretchy stretches of wall and
//                   repeated squeezes turn a soft round mass into a cube with flat sides and rounded corners.
//   Payoff:         cubes don't roll away, so they make good signposts: nature is good at geometry.
// The token: the little rounded cube, from Mike's magnifier to the floating models of the finale.
//
// Realism: the bare-nosed (common) wombat, Vombatus ursinus, in side view: a stocky barrel body about
// twice as long as it is tall, short thick legs, a broad flat head, small rounded ears, small eyes, the
// big naked dark-grey nose pad that gives it its name, coarse grey-brown fur (here, the torn edges), and
// the flat rump. Its droppings are roughly cubes with rounded corners, about 2 cm across (shown far
// larger and cleaned up into tidy paper models, never as waste). The intestine is a simplified schematic.
//
// Clock: the narration (ElevenLabs, voice Jessica; films/wombat/narration.json, baked in wombatVoice.ts)
// is measured first; every cut sits on the 112.5 bpm grid (a beat = 16 frames) between two lines.
// Every value is set from the frame; nothing reads a clock.
import { Gfx, PENCIL, fractal, rng, type Ctx, type Env, type P } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./wombatVoice";
import { wombatScore } from "./wombatScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";
import { blob, bounds, clipped, fillShape, mix, resample, smooth } from "./gallery";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 112.5, BEAT = 16;
const T = VOICE.timing;
const N = 1728;                                                                 // 27 bars: the voice (1679) and a button
const CUTS = [0, 176, 352, 512, 656, 800, 976, 1168, 1328, 1488, N];           // each between two lines, on the grid
const TITLES = ["NATURE'S 3D PRINTER?", "MEET THE WOMBAT", "CUBE-SHAPED POOP!", "HOW IS THAT POSSIBLE?", "THE SECRET IS INSIDE", "SOFT + STIFF REGIONS", "SQUEEZE INTO CUBES", "NO MORE ROLLING?", "TERRITORY MARKERS", "NATURE IS WILD!"];
const STRIP = ["#fff1d0", "#ffe3a3", "#ffd0c2", "#e7dcff", "#d4ecff", "#ffe0b8", "#ffd6a6", "#e3f2cf", "#dff0d8", "#fff1d0"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;
void BEAT;

// ---------------------------------------------------------------- time helpers
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const io = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const outC = (t: number) => 1 - (1 - t) ** 3;
const outBack = (t: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
const tw = (t: number, a: number, b: number, e: (x: number) => number = io) => e(seg(t, a, b));

// ---------------------------------------------------------------- paper
const PAPER_CORE = "#fbf5e6", SHADOW = "#3c2814";
type Xf = { x: number; y: number; k?: number; r?: number };
type Pc = { s: P[]; c: string; torn?: number; seed: number; fib?: number; lift?: number; a?: number; at?: Xf };
const normals = (s: P[]): P[] => s.map((_, i) => { const a = s[(i - 1 + s.length) % s.length], b = s[(i + 1) % s.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
const ringLen = (s: P[]) => s.reduce((a, p, i) => a + Math.hypot(p[0] - s[(i + 1) % s.length][0], p[1] - s[(i + 1) % s.length][1]), 0);
/** a torn edge, in the piece's own frame: resampled finely and bitten in and out by noise; `grow` pushes it out (the white core) */
const tear = (shape: P[], amp: number, seed: number, grow = 0): P[] => {
  const n = Math.max(24, Math.min(900, Math.round(ringLen(shape) / 2.6))), s = resample([...shape, shape[0]], n).slice(0, -1), nr = normals(s), r = rng(seed);
  return s.map(([x, y], i) => { const d = (fractal(seed, x, y, 0.09, 0.09, 3) - 0.5) * amp * 2.2 + (r() - 0.5) * amp * 0.6 + grow; return [x + nr[i][0] * d, y + nr[i][1] * d]; });
};
const cut = (shape: P[], seed: number): P[] => { const s = resample([...shape, shape[0]], Math.max(24, Math.min(600, Math.round(ringLen(shape) / 4)))).slice(0, -1), r = rng(seed); return s.map(([x, y]) => [x + (r() - 0.5) * 0.7, y + (r() - 0.5) * 0.7]); };
const fibres = (g: Gfx, shape: P[], color: string, seed: number, density: number, alpha: number) => {
  const b = bounds(shape), r = rng(seed), area = (b.x1 - b.x0) * (b.y1 - b.y0), c = g.cur;
  clipped(g, shape, () => {
    for (let i = 0; i < 4; i++) fillShape(g, blob(b.x0 + r() * (b.x1 - b.x0), b.y0 + r() * (b.y1 - b.y0), 20 + r() * 80, 14 + r() * 50, seed + i, 0.4, 12, r() * 3), r() < 0.5 ? mix(color, "#ffffff", 0.16) : mix(color, "#000000", 0.1), 0.22 * alpha);
    c.lineCap = "round";
    const n = Math.min(1400, Math.round((area / 1000) * density));
    for (let i = 0; i < n; i++) { const x = b.x0 + r() * (b.x1 - b.x0), y = b.y0 + r() * (b.y1 - b.y0), a = r() * Math.PI, l = 3 + r() * 8; c.strokeStyle = r() < 0.55 ? mix(color, "#fff8e8", 0.45) : mix(color, "#1a0e06", 0.3); c.globalAlpha = (0.22 + r() * 0.28) * alpha; c.lineWidth = 0.6 + r() * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 3, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 3, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    c.globalAlpha = 1;
  });
};
/** one layer of paper: every piece's soft shadow first, then the pieces (white core, dyed face, fibres) */
const layer = (g: Gfx, pcs: Pc[], shadow = 1) => {
  if (!pcs.length) return;
  const outl = pcs.map((p) => (p.torn ? tear(p.s, p.torn, p.seed) : cut(p.s, p.seed)));
  const at = (p: Pc, fn: () => void) => { if (p.at) { g.push(p.at.x, p.at.y, p.at.k ?? 1, p.at.r ?? 0); fn(); g.pop(); } else fn(); };
  if (shadow > 0) g.group("plain", () => pcs.forEach((p, i) => {
    const l = (p.lift ?? 1) * shadow, r = -(p.at?.r ?? 0), k = p.at?.k ?? 1, dx = 3 * l, dy = 5 * l, lx = (dx * Math.cos(r) - dy * Math.sin(r)) / k, ly = (dx * Math.sin(r) + dy * Math.cos(r)) / k;
    at(p, () => fillShape(g, outl[i].map(([x, y]) => [x + lx, y + ly] as P), SHADOW, 0.5 * (p.a ?? 1)));
  }), { blur: 4, alpha: 0.5 });
  g.group("plain", () => pcs.forEach((p, i) => at(p, () => {
    const a = p.a ?? 1;
    if (p.torn) fillShape(g, tear(p.s, p.torn * 0.8, p.seed + 1, p.torn * 0.7), PAPER_CORE, a);
    fillShape(g, outl[i], p.c, a);
    if ((p.fib ?? 1) > 0) fibres(g, outl[i], p.c, p.seed + 2, p.fib ?? 1, a);
  })));
};
const S0 = (pts: P[], per = 6) => smooth(pts, true, per);

// ---------------------------------------------------------------- shapes
const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 44): P[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as P; });
const circ = (cx: number, cy: number, r: number, n = 44) => ell(cx, cy, r, r, 0, n);
const rect = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const rrect = (x: number, y: number, w: number, h: number, rad: number): P[] => { const out: P[] = []; const cs: [number, number, number][] = [[x + w - rad, y + rad, -Math.PI / 2], [x + w - rad, y + h - rad, 0], [x + rad, y + h - rad, Math.PI / 2], [x + rad, y + rad, Math.PI]];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * (Math.PI / 2); out.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } return out; };
const capsule = (x0: number, y0: number, x1: number, y1: number, w: number): P[] => {
  const a = Math.atan2(y1 - y0, x1 - x0), out: P[] = [];
  for (let i = 0; i <= 10; i++) { const t = a + Math.PI / 2 + (i / 10) * Math.PI; out.push([x0 + Math.cos(t) * w / 2, y0 + Math.sin(t) * w / 2]); }
  for (let i = 0; i <= 10; i++) { const t = a - Math.PI / 2 + (i / 10) * Math.PI; out.push([x1 + Math.cos(t) * w / 2, y1 + Math.sin(t) * w / 2]); }
  return out;
};
/** a strip of paper along a polyline */
const ribbon = (pts: P[], w: number, w1 = w): P[] => {
  const L: P[] = [], R: P[] = [];
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ww = (w + (w1 - w) * (i / Math.max(1, pts.length - 1))) / 2; L.push([p[0] - (dy / l) * ww, p[1] + (dx / l) * ww]); R.push([p[0] + (dy / l) * ww, p[1] - (dx / l) * ww]); });
  return [...L, ...R.reverse()];
};
const sector = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, n = 24): P[] => [
  ...Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1] as P; }),
  ...Array.from({ length: n + 1 }, (_, i) => { const a = a1 - ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0] as P; })];
/** a superellipse: n = 2 a circle, n -> large a square with rounded corners (corners on the diagonals) */
const superE = (cx: number, cy: number, R: number, n: number, k = 72): P[] => Array.from({ length: k }, (_, i) => { const a = (i / k) * TAU, c = Math.cos(a), s = Math.sin(a); return [cx + R * Math.sign(c) * Math.abs(c) ** (2 / n), cy + R * Math.sign(s) * Math.abs(s) ** (2 / n)] as P; });
const rot = (pts: P[], cx: number, cy: number, a: number): P[] => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c] as P); };
const flipX = (pts: P[], on: boolean): P[] => (on ? pts.map(([x, y]) => [-x, y] as P) : pts);

// ---------------------------------------------------------------- the paper cube (the token) and the models
const BROWN = { top: "#b67d4d", left: "#8d5b36", right: "#6c4329", ball: "#8d5b36", ballHi: "#b67d4d" };
const cubeFaces = (s: number): [P[], P[], P[]] => {
  const h = s * 0.87, t: P[] = [[0, -s], [h, -s / 2], [0, 0], [-h, -s / 2]], l: P[] = [[-h, -s / 2], [0, 0], [0, s], [-h, s / 2]], r: P[] = [[0, 0], [h, -s / 2], [h, s / 2], [0, s]];
  const round = (p: P[]) => { const out: P[] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; out.push([a[0] + (b[0] - a[0]) * 0.14, a[1] + (b[1] - a[1]) * 0.14], [a[0] + (b[0] - a[0]) * 0.86, a[1] + (b[1] - a[1]) * 0.86]); }); return S0(out, 4); };
  return [round(t), round(l), round(r)];
};
const cube = (at: Xf, s: number, seed: number, cols = BROWN, lift = 0.8): Pc[] => { const [t, l, r] = cubeFaces(s); return [{ s: l, c: cols.left, seed, at, lift }, { s: r, c: cols.right, seed: seed + 1, at, lift }, { s: t, c: cols.top, seed: seed + 2, at, lift, fib: 0.8 }]; };
const pellet = (at: Xf, r: number, seed: number): Pc[] => [{ s: circ(0, 0, r), c: BROWN.ball, seed, at, lift: 0.8 }, { s: ell(-r * 0.3, -r * 0.35, r * 0.42, r * 0.26, -0.6), c: BROWN.ballHi, seed: seed + 1, at, lift: 0.2 }];
const woodBall = (at: Xf, r: number, spin: number, seed: number): Pc[] => [
  { s: circ(0, 0, r), c: "#d9a56a", seed, at, lift: 0.9 },
  ...[0.75, 0.5, 0.26].map((k, i) => ({ s: rot(ell(r * 0.08, 0, r * k, r * k * 0.82), 0, 0, spin), c: i % 2 ? "#d9a56a" : "#c48a4e", seed: seed + 1 + i, at, lift: 0.15, fib: 0.5 })),
  { s: ell(-r * 0.35, -r * 0.4, r * 0.3, r * 0.16, -0.7), c: "#f0c98f", seed: seed + 9, at, lift: 0.15 }];

// ---------------------------------------------------------------- Mike, in paper
type MikeO = { x: number; y: number; k?: number; r?: number; look?: number; eyes?: "open" | "joy" | "wide"; blink?: number; mouth?: "smile" | "o"; armL?: number; armR?: number; glow?: number; prop?: "magnifier" | "wand" | "soft" | "firm" | null; propL?: "soft" | null; squish?: number };
const TEAL = "#1fb5a8", TEAL_D = "#12867c", TEAL_L = "#6fd8cc", NAVY = "#1d2452", CYAN = "#8ff6ff", YEL = "#ffd23f";
const blinkAt = (f: number, seed: number) => { const p = (f + seed * 37) % 101; return p < 2 ? p / 2 : p < 5 ? 1 - (p - 2) / 3 : 0; };
/** Mike's arm: from the shoulder, angle a (0 hanging, PI straight up), returns the arm strip and the hand position */
const arm = (side: -1 | 1, a: number): [P[], P] => { const sx = side * 92, sy = -150, ex = sx + side * Math.sin(a) * 70, ey = sy + Math.cos(a) * 70; return [capsule(sx, sy, ex, ey, 26), [ex, ey]]; };
const mike = (g: Gfx, o: MikeO) => {
  const at: Xf = { x: o.x, y: o.y, k: o.k ?? 1, r: o.r ?? 0 }, lk = o.look ?? 0, bl = o.blink ?? 0;
  const [aL, hL] = arm(-1, o.armL ?? 0.25), [aR, hR] = arm(1, o.armR ?? 0.25);
  const P = (s: P[], c: string, seed: number, extra: Partial<Pc> = {}): Pc => ({ s, c, seed, at, ...extra });
  // feet and body (the dark paper peeks out down and right: the shade side)
  layer(g, [P(ell(-40, -14, 34, 16), NAVY, 501, { lift: 0.5 }), P(ell(44, -14, 34, 16), NAVY, 502, { lift: 0.5 }), P(circ(5, -136, 106, 60), TEAL_D, 503, { lift: 1.2 })]);
  const g2 = o.glow ?? 0;
  layer(g, [P(circ(-4, -144, 100, 60), TEAL, 504, { lift: 0.4 }),
    P(capsule(0, -240, 0, -280, 8), NAVY, 505, { lift: 0.4 }),
    ...(g2 > 0.02 ? [P(circ(0, -292, 16 + 16 * g2), "#fff3a0", 506, { a: 0.45 * g2, lift: 0, fib: 0 })] : []),
    P(circ(0, -292, 15), YEL, 507, { lift: 0.5 }),
    P(circ(8, -84, 18), YEL, 508, { lift: 0.4 })]);
  const ex = lk * 16, ry = 16 * (1 - 0.9 * bl), wide = o.eyes === "wide" ? 1.3 : 1;
  const eyes: Pc[] = o.eyes === "joy"
    ? [-16, 28].map((x, i) => P(ribbon([[ex + x - 11, -158], [ex + x, -170], [ex + x + 11, -158]], 6), CYAN, 520 + i, { lift: 0.15, fib: 0 }))
    : [-16, 28].map((x, i) => P(ell(ex + x, -164, 10 * wide, ry * wide), CYAN, 520 + i, { lift: 0.15, fib: 0 }));
  const mouth: Pc = o.mouth === "o" ? P(ell(ex + 6, -128, 8, 10), CYAN, 524, { lift: 0.1, fib: 0 })
    : P(ribbon(Array.from({ length: 9 }, (_, i) => { const a = 0.25 * Math.PI + (i / 8) * 0.5 * Math.PI; return [ex + 6 + Math.cos(a) * 20, -146 + Math.sin(a) * 12] as P; }), 5), CYAN, 524, { lift: 0.1, fib: 0 });
  layer(g, [P(ell(-44, -198, 30, 15, -0.6), TEAL_L, 509, { lift: 0.2 }), P(ell(ex + 6, -158, 70, 50), NAVY, 510, { lift: 0.5 }), P(circ(8, -84, 10), "#f0ae27", 511, { lift: 0.2 })]);
  const props: Pc[] = [];
  const hand = o.armR !== undefined ? hR : hR;
  if (o.prop === "magnifier") { const c: P = [hand[0] + 34, hand[1] - 52]; props.push(P(capsule(hand[0], hand[1], c[0] - 14, c[1] + 22, 12), "#7a4a2a", 530, { lift: 0.4 }), P(circ(c[0], c[1], 44), "#e8b443", 531, { lift: 0.6 }), P(circ(c[0], c[1], 34), "#d8f3fb", 532, { lift: 0.2, a: 0.85 }), P(ell(c[0] - 12, c[1] - 14, 12, 6, -0.7), "#ffffff", 533, { lift: 0.1, fib: 0 })); }
  if (o.prop === "wand") { const tip: P = [hand[0] + 56, hand[1] - 70]; props.push(P(capsule(hand[0], hand[1], tip[0], tip[1], 8), "#7a4a2a", 534, { lift: 0.4 }), P(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i / 10) * TAU, rr = i % 2 ? 9 : 22; return [tip[0] + Math.cos(a) * rr, tip[1] + Math.sin(a) * rr] as P; }), YEL, 535, { lift: 0.5 })); }
  if (o.prop === "firm") props.push(P(rrect(hand[0] - 26, hand[1] - 56, 52, 52, 8), "#4f86d9", 536, { lift: 0.6 }), P(rrect(hand[0] - 20, hand[1] - 50, 22, 10, 4), "#86b0ee", 537, { lift: 0.1 }));
  if (o.propL === "soft") { const q = o.squish ?? 0; props.push(P(ell(hL[0], hL[1] - 26 + 10 * q, 32 * (1 + 0.35 * q), 30 * (1 - 0.35 * q)), "#f39a4a", 538, { lift: 0.6 }), P(ell(hL[0] - 10, hL[1] - 36 + 10 * q, 10, 6, -0.5), "#ffc48a", 539, { lift: 0.1 })); }
  layer(g, [...eyes, mouth, P(aL, TEAL, 512, { lift: 0.8 }), P(aR, TEAL, 513, { lift: 0.8 }), P(circ(hL[0], hL[1], 17), TEAL_D, 514, { lift: 0.7 }), P(circ(hR[0], hR[1], 17), TEAL_D, 515, { lift: 0.7 }), ...props]);
};
const handAt = (o: MikeO, side: -1 | 1): P => { const [, h] = arm(side, side < 0 ? (o.armL ?? 0.25) : (o.armR ?? 0.25)), k = o.k ?? 1; return [o.x + h[0] * k, o.y + h[1] * k]; };

// ---------------------------------------------------------------- the wombat, in paper
type WombatO = { x: number; y: number; k?: number; left?: boolean; walk?: number; head?: number; blink?: number; hop?: number; sil?: string; a?: number };
const FUR = "#8c7a68", FUR_D = "#6c5c4e", FUR_L = "#ab9a82", FUR_H = "#958370", NOSE = "#4a4240";
const wombatRig = (g: Gfx, o: WombatO) => {
  const at: Xf = { x: o.x, y: o.y - (o.hop ?? 0), k: o.k ?? 1 }, F = (s: P[]) => flipX(s, !!o.left), sil = o.sil, A = o.a ?? 1;
  const P = (s: P[], c: string, seed: number, torn = 2.6, extra: Partial<Pc> = {}): Pc => ({ s: F(s), c: sil ?? c, seed, at, torn, a: A, ...extra });
  const ph = (o.walk ?? 0) * TAU, sw = Math.sin(ph) * 16, lift = (v: number) => Math.max(0, v) * 10, bob = Math.abs(Math.sin(ph)) * 4;
  const leg = (x: number, dx: number, up: number): P[] => S0([[x - 24, -80 - bob], [x + 24, -80 - bob], [x + 26 + dx, -26 - up], [x + 30 + dx, -6 - up], [x - 22 + dx, -6 - up], [x - 24 + dx, -30 - up]], 4);
  // the far legs, in the darker paper
  layer(g, [P(leg(-130, -sw, lift(-Math.sin(ph))), FUR_D, 601, 2), P(leg(130, sw, lift(Math.sin(ph))), FUR_D, 602, 2)]);
  const body: P[] = S0([[-228, -46], [-240, -132], [-212, -214], [-120, -262], [10, -268], [120, -246], [186, -192], [204, -112], [172, -46], [60, -30], [-120, -30]].map(([x, y]) => [x, y - bob] as P));
  layer(g, [P(body, FUR, 603, 3.2, { lift: 1.2, fib: 1.3 })]);
  layer(g, [P(ell(-20, -60 - bob, 186, 30), FUR_D, 604, 2.6, { lift: 0.4 }), P(ribbon(smooth([[-206, -196], [-150, -236], [-60, -252], [30, -254], [110, -236], [156, -204]], false, 5).map(([x, y]) => [x, y - bob] as P), 26, 10), FUR_L, 605, 2.2, { lift: 0.4 }), P(ell(-216, -128 - bob, 20, 72), "#7c6a59", 606, 2.2, { lift: 0.3 })]);
  // the near legs, with three pale claws on the front foot
  const nb = leg(-150, sw, lift(Math.sin(ph))), nf = leg(118, -sw, lift(-Math.sin(ph)));
  const claws: P[][] = [0, 1, 2].map((i) => { const x = 118 - sw + 26 + i * 9, y = -6 - lift(-Math.sin(ph)); return [[x - 3, y - 4], [x + 3, y - 4], [x + 7, y + 3]] as P[]; });
  layer(g, [P(nb, FUR_H, 607, 2.2, { lift: 1 }), P(nf, FUR_H, 608, 2.2, { lift: 1 }), ...claws.map((c, i) => P(c, "#efe3cc", 609 + i, 0, { lift: 0.2, fib: 0 }))]);
  // the head turns about the neck
  const hr = o.head ?? 0, H = (s: P[]) => rot(s.map(([x, y]) => [x, y - bob] as P), 170, -150 - bob, hr);
  const head = H(S0([[150, -236], [222, -248], [288, -218], [320, -166], [322, -118], [292, -84], [222, -70], [160, -96], [138, -162]]));
  const earA = H([[166, -226], [172, -276], [204, -240]]), earB = H([[198, -240], [210, -286], [234, -246]]);
  layer(g, [P(earA, FUR_D, 612, 1.6, { lift: 0.6 }), P(earB, FUR_D, 613, 1.6, { lift: 0.6 }), P(head, FUR_H, 614, 2.6, { lift: 1.1, fib: 1.2 })]);
  const bl = o.blink ?? 0;
  if (sil) return;
  layer(g, [P(H([[176, -236], [180, -262], [198, -240]]), "#b79c86", 615, 1, { lift: 0.2 }), P(H(ell(222, -96, 62, 22, 0.1)), FUR_D, 616, 2.2, { lift: 0.3 }),
    P(H(ell(314, -142, 30, 34, 0.2)), NOSE, 617, 0.8, { lift: 0.5 }), P(H(ell(326, -128, 6, 9, 0.3)), "#2a2422", 618, 0, { lift: 0.1, fib: 0 }), P(H(ell(306, -160, 9, 5, -0.4)), "#6f6865", 619, 0, { lift: 0.1, fib: 0 }),
    P(H(ell(262, -172, 7.5, 7.5 * (1 - 0.85 * bl))), "#1e1612", 620, 0, { lift: 0.2, fib: 0 }), ...(bl < 0.5 ? [P(H(circ(259.5, -175, 2.2, 12)), "#ffffff", 621, 0, { lift: 0.05, fib: 0 })] : [])]);
};

// ---------------------------------------------------------------- the woodland (Australian eucalypt, sunny)
const euc = (x: number, base: number, h: number, seed: number, sway: number, far = false): Pc[] => {
  const r = rng(seed), out: Pc[] = [], tw0 = h * 0.06;
  const trunk: P[] = S0([[x - tw0, base], [x + tw0, base], [x + tw0 * 0.55, base - h * 0.55], [x + tw0 * 0.35, base - h * 0.85], [x - tw0 * 0.35, base - h * 0.85], [x - tw0 * 0.6, base - h * 0.55]], 4);
  const leaf = far ? ["#94b49d", "#86a893"] : ["#7fa585", "#6c9477", "#9fbf98"];
  // branches out of the trunk, drooping clumps at their ends
  const tips: P[] = [];
  for (let i = 0; i < 4; i++) { const y0 = base - h * (0.5 + i * 0.1), side = i % 2 ? 1 : -1, len = h * (0.22 - i * 0.03), tx = x + side * len, ty = y0 - len * 0.6; tips.push([tx, ty]); if (!far) out.push({ s: ribbon([[x, y0], [x + side * len * 0.5, y0 - len * 0.45], [tx, ty]], tw0 * 0.5, tw0 * 0.2), c: "#e4d8c6", seed: seed + 10 + i, lift: 0.4 }); }
  tips.push([x, base - h * 0.92]);
  out.unshift({ s: trunk, c: far ? "#e2dacd" : "#efe6d8", seed: seed + 1, torn: 1.4, lift: far ? 0.4 : 0.9 });
  if (!far) out.push({ s: S0([[x + tw0 * 0.1, base], [x + tw0, base], [x + tw0 * 0.5, base - h * 0.6], [x + tw0 * 0.1, base - h * 0.62]], 4), c: "#cdbcaa", seed: seed + 2, torn: 1.2, lift: 0.2 }, { s: blob(x - tw0 * 0.2, base - h * 0.3, tw0 * 0.4, h * 0.06, seed + 3, 0.2, 10), c: "#dcb9a4", seed: seed + 3, torn: 1, lift: 0.1 });
  tips.forEach(([tx, ty], i) => { for (let j = 0; j < 3; j++) { const ox = (r() - 0.5) * h * 0.14 + Math.sin(sway + i + j) * 4, oy = (r() - 0.3) * h * 0.08; out.push({ s: blob(tx + ox, ty + oy + h * 0.03, h * (0.075 + r() * 0.05), h * (0.05 + r() * 0.03), seed + 20 + i * 3 + j, 0.28, 14, (r() - 0.5) * 0.6), c: leaf[(i + j) % leaf.length], seed: seed + 20 + i * 3 + j, torn: 2.4, lift: 0.6 }); } });
  return out;
};
const tuft = (x: number, y: number, s: number, seed: number, sway: number): Pc[] => { const r = rng(seed); return Array.from({ length: 5 }, (_, i) => { const lean = (i - 2) * 8 * s + Math.sin(sway + i) * 3, h = (40 + r() * 30) * s; return { s: [[x + (i - 2) * 6 * s - 4, y], [x + (i - 2) * 6 * s + 4, y], [x + (i - 2) * 6 * s + lean, y - h]] as P[], c: i % 2 ? "#e3c26b" : "#c9a44e", seed: seed + i, torn: 0.8, lift: 0.4, fib: 0.4 }; }); };
type Cam = { x: number; y: number; z: number };
const ID: Cam = { x: 540, y: 960, z: 1 };
/** the character shots, framed lower and closer: feet near y 1400, the subtitle line below them */
const close = (c: Cam, k = 1.28, dy = 40): Cam => ({ x: c.x, y: c.y + dy, z: c.z * k });
const withCam = (g: Gfx, c: Cam, depth: number, fn: () => void) => {
  const z = 1 + (c.z - 1) * depth, x = 540 + (c.x - 540) * depth, y = 960 + (c.y - 960) * depth;
  g.push(540 - x * z, 960 - y * z, z); fn(); g.pop();
};
/** the woodland backdrop: sky, sun, far hills and gums, mid gums, the ochre ground; `wide` extends it sideways for pans */
const woodland = (g: Gfx, f: number, cam: Cam, o: { ground?: number; wide?: number; trees?: [number, number, number][] } = {}) => {
  const W0 = -500, W1 = 1580 + (o.wide ?? 0), gy = o.ground ?? 1160, sway = f / 40;
  withCam(g, cam, 0.15, () => {
    layer(g, [{ s: rect(W0, -300, W1 - W0, 2600), c: "#bfe3ef", seed: 1, fib: 0.25, lift: 0 }], 0);
    layer(g, [{ s: S0([[W0, 640], [200, 610], [600, 640], [1000, 600], [W1, 630], [W1, 2300], [W0, 2300]]), c: "#dcefe9", seed: 2, torn: 3, fib: 0.25, lift: 0.4 },
      { s: circ(850, 430, 74), c: "#ffd25e", seed: 3, lift: 0.5 }, { s: circ(850, 430, 52), c: "#ffe58f", seed: 4, lift: 0.2 }]);
  });
  withCam(g, cam, 0.35, () => {
    layer(g, [{ s: S0([[W0, 880], [80, 820], [380, 860], [700, 800], [1050, 850], [W1, 810], [W1, 2300], [W0, 2300]]), c: "#a9c6b4", seed: 5, torn: 3.2, fib: 0.4 }]);
    layer(g, [...euc(-60, 900, 260, 40, sway, true), ...euc(300, 880, 220, 50, sway, true), ...euc(980, 870, 280, 60, sway, true), ...(W1 > 1600 ? euc(1500, 880, 240, 70, sway, true) : [])]);
  });
  withCam(g, cam, 0.65, () => {
    layer(g, [{ s: S0([[W0, gy - 150], [250, gy - 175], [620, gy - 150], [1000, gy - 180], [W1, gy - 160], [W1, 2300], [W0, 2300]]), c: "#d9a066", seed: 7, torn: 3.4, fib: 0.6 }]);
    const trees = o.trees ?? [[-40, gy - 140, 700], [1040, gy - 150, 760]];
    layer(g, trees.flatMap(([x, b, h], i) => euc(x, b, h, 100 + i * 40, sway)));
  });
  withCam(g, cam, 1, () => {
    layer(g, [{ s: S0([[W0, gy + 40], [200, gy + 20], [560, gy + 44], [900, gy + 16], [W1, gy + 36], [W1, 2400], [W0, 2400]]), c: "#c98a52", seed: 9, torn: 3.6, fib: 0.6 },
      { s: S0([[W0, gy + 260], [300, gy + 240], [700, gy + 270], [W1, gy + 250], [W1, 2400], [W0, 2400]]), c: "#b8743f", seed: 10, torn: 3.4, fib: 0.6 }]);
    const pr = rng(11), near: Pc[] = [];
    for (let i = 0; i < 9; i++) { const x = W0 + 200 + pr() * (W1 - W0 - 400), y = gy + 300 + pr() * 420; near.push({ s: blob(x, y, 16 + pr() * 22, 10 + pr() * 12, 12 + i, 0.3, 12), c: ["#a3653a", "#cf9a63", "#9a8f86"][i % 3], seed: 12 + i, torn: 1.4, lift: 0.5 }); }
    for (let i = 0; i < 5; i++) near.push(...tuft(W0 + 300 + pr() * (W1 - W0 - 600), gy + 320 + pr() * 380, 1.3 + pr() * 0.5, 30 + i * 7, sway));
    layer(g, near);
  });
};

// ---------------------------------------------------------------- the frame
const FONT = (px: number, w = 800) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
/** the title: dark letters on a torn strip of coloured paper that drops in from the top */
const title = (g: Gfx, ctx: Ctx, env: Env, i: number, l: number) => {
  const t = l - 2; if (t < 0) return;
  const k = outBack(seg(t, 0, 10)), text = TITLES[i];
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.font = FONT(84);
  let lines = [text]; if (ctx.measureText(text).width > 820) { let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j; lines = [text.slice(0, best), text.slice(best + 1)]; }
  const wMax = Math.max(...lines.map((s) => ctx.measureText(s).width)), lh = 92, cy = 300 - (1 - k) * 220, h = lh * lines.length + 50, rr = -0.035 + 0.006 * Math.sin(l / 13);
  ctx.restore();
  layer(g, [{ s: rect(-wMax / 2 - 44, -h / 2, wMax + 88, h), c: STRIP[i], seed: 900 + i * 7, torn: 3, lift: 1.4, at: { x: 520, y: cy, r: rr }, fib: 0.6 }]);
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.translate(520, cy); ctx.rotate(rr);
  ctx.font = FONT(84); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#3b2416";
  lines.forEach((s, j) => ctx.fillText(s, 0, (j - (lines.length - 1) / 2) * lh + 4));
  ctx.restore();
};
const SUB = { highlight: true, accent: "#ffd23f", color: "#fff8ea", plate: "rgba(59,36,22,0.84)", font: (px: number) => FONT(px, 700), home: [0.5, 0.715] as [number, number] };
type ShotFn = (g: Gfx, f: number, l: number, len: number) => void;
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, l: number, env: Env) => {
  const f = CUTS[i] + l, len = CUTS[i + 1] - CUTS[i];
  ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = PAPER_CORE; ctx.fillRect(0, 0, env.W, env.H);
  const g = new Gfx(ctx, env, f, PENCIL);
  fn(g, f, l, len);
  title(g, ctx, env, i, l);
  g.paper("paper", 0.1);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
};

// 1 · NATURE'S 3D PRINTER? In the woodland Mike studies a little floating cube through his magnifier;
// behind a bush, a furry silhouette rises, watches and blinks. Slow dolly in.
const s1: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = close({ x: 580, y: 960 + 30 * t, z: 1 + 0.1 * t });
  woodland(g, f, cam);
  withCam(g, cam, 1, () => {
    // the bush with the silhouette rising behind it
    const up = tw(l, 60, 96, outC);
    wombatRig(g, { x: 790, y: 1150 + (1 - up) * 160, k: 0.62, left: true, head: -0.08, sil: "#4b3a30", blink: blinkAt(f, 3) });
    if (up > 0.6) layer(g, [{ s: circ(-262 * 0.62 + 790, -172 * 0.62 + 1150, 6), c: "#ffe9a8", seed: 40, lift: 0.1, fib: 0, a: blinkAt(f, 3) > 0.5 ? 0 : 1 }]);
    layer(g, [{ s: blob(790, 1150, 190, 90, 41, 0.3, 18), c: "#6f9a6b", seed: 41, torn: 2.6 }, { s: blob(730, 1120, 120, 70, 42, 0.3, 16), c: "#86b07c", seed: 42, torn: 2.4 }, { s: blob(870, 1135, 100, 60, 43, 0.3, 14), c: "#5c8a5c", seed: 43, torn: 2.4 }]);
    layer(g, [...tuft(160, 1250, 1.2, 44, f / 30), ...tuft(980, 1260, 1, 45, f / 30)]);
    const look = tw(l, 96, 112);
    const mo: MikeO = { x: 360, y: 1230 + Math.sin(f / 9) * 3, k: 1.15, armR: 2.0, armL: 0.35, prop: "magnifier", look: 0.6 - 1.4 * look, eyes: l > 100 ? "wide" : "open", blink: blinkAt(f, 1) };
    mike(g, mo);
    const cb = handAt(mo, 1), bob = Math.sin(f / 14) * 10;
    layer(g, cube({ x: cb[0] + 130, y: cb[1] - 40 + bob, r: Math.sin(f / 30) * 0.15 }, 46, 50));
  });
};

// 2 · MEET THE WOMBAT. A pan from Mike across the clearing to a stocky bare-nosed wombat by its burrow
// among the gums; it waddles out, stops and blinks; Mike waves.
const s2: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, 110), cam: Cam = close({ x: 700 + 360 * t, y: 980, z: 1.0 }, 1.25);
  woodland(g, f, cam, { wide: 700, trees: [[-40, 1020, 700], [760, 1010, 780], [1560, 1000, 720]] });
  withCam(g, cam, 1, () => {
    layer(g, [{ s: S0([[1080, 1200], [1150, 1080], [1300, 1040], [1460, 1070], [1540, 1200]]), c: "#c58a5a", seed: 60, torn: 3 }]);
    layer(g, [{ s: S0([[1240, 1196], [1250, 1120], [1300, 1094], [1360, 1120], [1370, 1196]]), c: "#3b2416", seed: 61, torn: 1.6, lift: 0.3 }]);
    const w = tw(l, 20, 90, (x) => x);
    wombatRig(g, { x: 1380 - 160 * w, y: 1250, k: 0.95, left: true, walk: w * 3.5, head: l > 100 ? -0.12 * tw(l, 100, 116) : 0, blink: blinkAt(f, 4) });
    layer(g, [...tuft(980, 1262, 1, 62, f / 30), ...tuft(1500, 1262, 1.1, 63, f / 30)]);
    const wave = tw(l, 96, 108, outBack);
    mike(g, { x: 720, y: 1240 + Math.sin(f / 9) * 3, k: 1.0, armR: 0.3 + 2.4 * wave + (wave > 0.9 ? 0.3 * Math.sin(l / 3) : 0), look: 0.6, eyes: l > 110 ? "joy" : "open", blink: blinkAt(f, 1) });
  });
  void len;
};

// 3 · CUBE-SHAPED POOP! On a clean demonstration platform a rounded paper cube floats beside a round
// pellet; Mike jumps back with a gasp; the wombat looks on, all innocence. Quick push in.
const s3: ShotFn = (g, f, l, len) => {
  const p = outC(seg(l, 0, 24)), cam: Cam = { x: 540, y: 1000, z: 1.04 + 0.14 * p };
  withCam(g, cam, 0.3, () => {
    layer(g, [{ s: rect(-400, -300, 1900, 2600), c: "#d7efe4", seed: 70, fib: 0.25, lift: 0 }], 0);
    layer(g, Array.from({ length: 22 }, (_, i) => { const r = rng(71 + i), x = r() * 1200 - 60, y = 420 + r() * 1300; return { s: circ(x, y, 18 + r() * 26, 24), c: ["#c3e6d7", "#e6f6ee", "#bfe0e6"][i % 3], seed: 71 + i, lift: 0.3, fib: 0.3 }; }));
  });
  withCam(g, cam, 1, () => {
    layer(g, [{ s: ell(560, 1140, 360, 70), c: "#d9cbb2", seed: 80, lift: 1.2 }, { s: ell(560, 1118, 350, 62), c: "#fff4de", seed: 81, lift: 0.4 }, { s: ell(500, 1104, 160, 18), c: "#ffffff", seed: 82, lift: 0.1, fib: 0 }]);
    const bob = (k: number) => Math.sin(f / 13 + k) * 12;
    layer(g, [...cube({ x: 460, y: 900 + bob(0), r: Math.sin(f / 31) * 0.12 }, 62, 83), ...pellet({ x: 680, y: 920 + bob(1.5) }, 54, 86)]);
    // little cut-paper sparkles round the cube
    layer(g, [0, 1, 2, 3].map((j) => { const a = j * 1.6 + l / 22, s = 0.6 + 0.4 * Math.sin(l / 5 + j), cx = 460 + Math.cos(a) * 120, cy = 880 + Math.sin(a) * 90; return { s: Array.from({ length: 8 }, (_, i) => { const aa = (i / 8) * TAU, rr = (i % 2 ? 5 : 16) * s; return [cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr] as P; }), c: "#ffd23f", seed: 88 + j, lift: 0.3, fib: 0 }; }));
    const gasp = tw(l, 30, 38, outBack);
    wombatRig(g, { x: 830, y: 1290, k: 0.52, left: true, head: -0.1 + 0.1 * Math.sin(l / 20), blink: blinkAt(f, 4) });
    mike(g, { x: 290 - 40 * gasp, y: 1300 - 30 * gasp * Math.max(0, Math.sin((l - 30) / 5)), k: 0.95, r: -0.12 * gasp, armL: 0.3 + 2.2 * gasp, armR: 0.3 + 2.2 * gasp, eyes: gasp > 0.3 ? "wide" : "open", mouth: gasp > 0.3 ? "o" : "smile", look: 0.8, blink: gasp > 0.3 ? 0 : blinkAt(f, 1) });
  });
};

// 4 · HOW IS THAT POSSIBLE? In a whimsical paper lab, a translucent flexible tube and a rounded cube on
// the bench; Mike scratches his head as his bulb glows on and off. A slow sideways drift (parallax).
const s4: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 500 + 90 * t, y: 980, z: 1.06 };
  withCam(g, cam, 0.3, () => {
    layer(g, [{ s: rect(-400, -300, 1900, 2600), c: "#ddd2f2", seed: 100, fib: 0.25, lift: 0 }], 0);
    layer(g, [{ s: rect(-200, 700, 1500, 24), c: "#a77a4f", seed: 101 }, ...[[-60, "#f6a6b2"], [120, "#a6e3c8"], [760, "#ffd27a"], [960, "#9fc8f6"]].flatMap(([x, c], i) => {
      const X = x as number; return [{ s: S0([[X - 34, 700], [X + 34, 700], [X + 34, 640], [X + 12, 610], [X + 12, 560], [X - 12, 560], [X - 12, 610], [X - 34, 640]], 3), c: "#eef8ff", seed: 102 + i, lift: 0.6, a: 0.9 } as Pc,
        { s: S0([[X - 30, 698], [X + 30, 698], [X + 30, 652], [X - 30, 652]], 3), c: c as string, seed: 110 + i, lift: 0.2 } as Pc]; })]);
  });
  withCam(g, cam, 1, () => {
    layer(g, [{ s: rect(-300, 1120, 1700, 60), c: "#c08a55", seed: 120 }, { s: rect(-300, 1180, 1700, 1100), c: "#a8723f", seed: 121, fib: 0.5 }]);
    // the tube: rings of pale translucent paper, gently breathing
    const tube: Pc[] = [];
    for (let j = 0; j < 9; j++) { const x = 560 + j * 52, y = 1040 - Math.sin(j / 2.6) * 60, s = 1 + 0.06 * Math.sin(f / 10 - j * 0.7); tube.push({ s: ell(x, y, 30 * s, 62 * s), c: "#f6cdbd", seed: 130 + j, lift: 0.5, a: 0.75 }); }
    layer(g, tube);
    layer(g, cube({ x: 400, y: 1060 }, 52, 140));
    const scr = Math.sin(l / 3) * 0.18, glow = 0.5 + 0.5 * Math.sin(l / 6);
    mike(g, { x: 220, y: 1240, k: 1.05, armR: 2.75 + scr, armL: 0.3, eyes: "open", look: 0.5, blink: blinkAt(f, 1), glow, r: -0.06 });
  });
};

// 5 · THE SECRET IS INSIDE. A clean schematic: a wombat cut from pale-blue paper on a navy board, a
// glowing paper strip for the gut; the camera zooms to the last part of the large intestine, which
// lights up; Mike points with a star wand.
const TRACT: P[] = [[300, -118], [250, -140], [180, -150], [110, -150], [60, -175], [10, -190], [-30, -165], [-10, -135], [40, -120], [20, -95], [-40, -100], [-80, -130], [-60, -165], [-110, -185], [-150, -160], [-140, -120], [-170, -95], [-205, -110]];
const s5: ShotFn = (g, f, l, len) => {
  const z = tw(l, 20, len - 20), cam: Cam = { x: 540 - 170 * z, y: 900 - 40 * z, z: 1 + 0.9 * z };
  withCam(g, cam, 0.2, () => { layer(g, [{ s: rect(-400, -300, 1900, 2600), c: "#22305a", seed: 150, fib: 0.3, lift: 0 }], 0); });
  withCam(g, cam, 1, () => {
    layer(g, [{ s: rrect(70, 560, 940, 640, 30), c: "#2c3d72", seed: 151, lift: 0.8 }]);
    wombatRig(g, { x: 540, y: 1060, k: 1.2, sil: "#9cc3e6", a: 1 });
    const pts = TRACT.map(([x, y]) => [540 + x * 1.2, 1060 + y * 1.2] as P), sm = smooth(pts, false, 6), cut0 = Math.floor(sm.length * 0.78);
    const hi = 0.5 + 0.5 * Math.sin(l / 5) * tw(l, 30, 50);
    layer(g, [{ s: ribbon(sm.slice(0, cut0 + 1), 18), c: "#ffb347", seed: 152, lift: 0.5, fib: 0 }, { s: ribbon(sm.slice(cut0), 24, 20), c: mix("#ffe066", "#fff6c2", hi), seed: 153, lift: 0.7, fib: 0 }]);
    const end = sm[sm.length - 4], ring = tw(l, 30, 48, outBack);
    if (ring > 0.01) layer(g, [{ s: sector(end[0] + 10, end[1], 62 * ring, 74 * ring, 0, TAU, 60), c: "#ffd23f", seed: 154, lift: 0.6, fib: 0 }]);
  });
  mike(g, { x: 190, y: 1275, k: 0.9, armR: 2.2, prop: "wand", look: 0.6, eyes: l > 60 ? "joy" : "open", blink: blinkAt(f, 1) });
};

// 6 · SOFT + STIFF REGIONS. A cross-section of a flexible tube: four stiff blue stretches, four soft
// orange ones that give and stretch; Mike squeezes a soft orange model in one hand and holds a firm blue
// one in the other. A slow turn of the cross-section (macro orbit).
const ringPieces = (cx: number, cy: number, R: number, th: number, spin: number, soft: (i: number) => number, seed: number): Pc[] =>
  Array.from({ length: 8 }, (_, i) => { const a0 = spin + (i - 0.5) * (TAU / 8) + 0.012, a1 = spin + (i + 0.5) * (TAU / 8) - 0.012, stiff = i % 2 === 1, b = stiff ? 0 : soft(i);
    return { s: sector(cx, cy, R - th / 2 + b * 0.3, R + th / 2 + b, a0, a1, 20), c: stiff ? "#4f86d9" : "#f39a4a", seed: seed + i, lift: 0.8 } as Pc; });
const s6: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 540, y: 960, z: 1.02 + 0.06 * t };
  withCam(g, cam, 0.3, () => { layer(g, [{ s: rect(-400, -300, 1900, 2600), c: "#fff1dc", seed: 160, fib: 0.3, lift: 0 }], 0); layer(g, [{ s: circ(540, 680, 380, 60), c: "#ffe3c4", seed: 161, torn: 3, lift: 0.4 }]); });
  withCam(g, cam, 1, () => {
    const spin = -0.4 + 0.25 * t, soft = (i: number) => 18 * Math.max(0, Math.sin(l / 9 + i));
    layer(g, [{ s: circ(540, 680, 196, 60), c: "#f7e1d4", seed: 162, lift: 0.3 }]);
    layer(g, ringPieces(540, 680, 230, 74, spin, soft, 170));
    const sq = 0.5 + 0.5 * Math.sin(l / 6);
    mike(g, { x: 540, y: 1270, k: 1.0, armL: 1.35, armR: 1.35, propL: "soft", squish: sq, prop: "firm", eyes: "open", look: 0, blink: blinkAt(f, 1) });
  });
};

// 7 · SQUEEZE INTO CUBES. The cross-section contracts on every beat around a soft brown model; squeeze by
// squeeze it takes flat sides, its corners rounding where the stiff (blue) stretches sit. Tracking macro.
const s7: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 520 + 40 * t, y: 900, z: 1.12 - 0.08 * t };
  withCam(g, cam, 0.3, () => { layer(g, [{ s: rect(-400, -300, 1900, 2600), c: "#fff1dc", seed: 180, fib: 0.3, lift: 0 }], 0); layer(g, [{ s: circ(540, 680, 400, 60), c: "#ffe3c4", seed: 181, torn: 3, lift: 0.4 }]); });
  withCam(g, cam, 1, () => {
    const beat = (l % 16) / 16, pulse = beat < 0.35 ? Math.sin((beat / 0.35) * Math.PI) : 0, shape = tw(l, 8, len - 30);
    const R = 232 * (1 - 0.09 * pulse), n = 2 + 3.6 * shape;
    layer(g, [{ s: circ(540, 680, R - 37, 60), c: "#f7e1d4", seed: 182, lift: 0.3 }]);
    const inner = R - 37 - 12;
    layer(g, [{ s: rot(superE(540, 680, inner * 0.86, n), 540, 680, 0), c: BROWN.left, seed: 183, lift: 0.8 }, { s: superE(540 - 26, 680 - 26, inner * 0.62, n), c: BROWN.top, seed: 184, lift: 0.2 }]);
    layer(g, ringPieces(540, 680, R, 74, Math.PI / 4 - Math.PI / 8 * 0 - TAU / 8 / 2 * 0 + (Math.PI / 4) * 0, () => 6 * pulse, 190).map((p, i) => ({ ...p, c: i % 2 === 1 ? "#4f86d9" : "#f39a4a" })));
    // squeeze arrows, cut from paper, pressing in on every beat
    layer(g, [0, 1, 2, 3].map((j) => { const a = j * (TAU / 4), d = R + 80 + 24 * (1 - pulse), cx = 540 + Math.cos(a) * d, cy = 680 + Math.sin(a) * d;
      return { s: rot([[cx - 24, cy - 26], [cx + 4, cy - 26], [cx + 4, cy - 44], [cx + 40 * 0 - 34 + 0, cy], [cx + 4, cy + 44], [cx + 4, cy + 26], [cx - 24, cy + 26]].map(([x, y]) => [2 * cx - x, y] as P), cx, cy, a), c: "#ff7e6b", seed: 200 + j, lift: 0.5, a: 0.4 + 0.6 * pulse } as Pc; }));
    mike(g, { x: 190, y: 1200, k: 0.85, eyes: shape > 0.9 ? "joy" : "open", look: 0.8, armR: shape > 0.9 ? 2.6 : 0.4, armL: 0.3, blink: blinkAt(f, 1) });
  });
};

// 8 · NO MORE ROLLING? On a gently sloping rock a wooden ball rolls away while the cube stays put; the
// wombat follows the ball with its eyes. A side tracking move.
const s8: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 520 + 60 * t, y: 960, z: 1.04 };
  woodland(g, f, cam, { wide: 300 });
  withCam(g, cam, 1, () => {
    const top = 1010, edge = 300, k = 0.36, slope = (x: number) => (x < edge ? top : top + (x - edge) * k);
    layer(g, [{ s: S0([[-200, 1600], [-200, top + 6], [edge - 40, top - 2], [edge + 40, top + 14], [1200, slope(1200)], [1300, 1600]], 4), c: "#a9a3b8", seed: 210, torn: 2.6, lift: 1.2 },
      { s: ribbon([[-200, top + 14], [edge - 30, top + 12], [edge + 60, slope(edge + 60) + 12], [1200, slope(1200) + 12]], 26), c: "#c7c2d4", seed: 211, torn: 2, lift: 0.3 },
      { s: blob(200, 1240, 120, 60, 213, 0.3, 14), c: "#958fa6", seed: 213, torn: 2, lift: 0.3 }, { s: blob(760, 1420, 160, 70, 214, 0.3, 14), c: "#958fa6", seed: 214, torn: 2, lift: 0.3 }]);
    const roll = tw(l, 28, 130, (x) => x * x), bx = 520 + 760 * roll, r = 44;
    const cx = 430, wob = Math.sin(seg(l, 28, 52) * Math.PI * 3) * 0.06 * (1 - seg(l, 28, 52));
    layer(g, [...cube({ x: cx, y: slope(cx) - 50, r: Math.atan(k) + wob }, 46, 212), ...woodBall({ x: bx, y: slope(bx) - r - 2, r: 0 }, r, (bx - 520) / r, 215)]);
    mike(g, { x: 170, y: top + 4 + Math.sin(f / 9) * 2, k: 0.9, armR: l < 30 ? 1.3 : l > 120 ? 2.6 : 0.4, armL: 0.3, eyes: l > 120 ? "joy" : "open", look: 0.9, blink: blinkAt(f, 1) });
    const follow = Math.max(-0.1, Math.min(0.25, (bx - 700) / 1400));
    wombatRig(g, { x: 880, y: 1280, k: 0.6, left: true, head: -0.1 + follow, blink: blinkAt(f, 4) });
  });
};

// 9 · TERRITORY MARKERS. A wide clearing: a rock with a few little cubes on top; the wombat ambles past
// and soft scent-rings spread from the rock across the woodland; Mike watches from the grass. Gentle pan.
const s9: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = { x: 500 + 80 * t, y: 960, z: 1.02 };
  woodland(g, f, cam, { wide: 300, trees: [[-60, 1010, 720], [1120, 1000, 760]] });
  withCam(g, cam, 1, () => {
    // scent rings: pale translucent paper rings spreading out from the rock
    layer(g, [0, 1, 2].map((j) => { const p = ((l + j * 40) % 120) / 120, R = 60 + 520 * p; return { s: sector(560, 1120, R, R + 14, Math.PI * 1.05, Math.PI * 1.95, 40), c: "#f3fbd8", seed: 220 + j, lift: 0.2, a: 0.8 * (1 - p), fib: 0 } as Pc; }), 0.5);
    layer(g, [{ s: S0([[340, 1220], [380, 1090], [520, 1040], [660, 1052], [760, 1120], [780, 1220]]), c: "#a9a3b8", seed: 230, torn: 2.4, lift: 1.1 }, { s: ell(540, 1070, 110, 20, -0.05), c: "#c7c2d4", seed: 231, torn: 1.6, lift: 0.2 }]);
    layer(g, [...cube({ x: 500, y: 1030, r: 0 }, 26, 232), ...cube({ x: 560, y: 1036, r: 0.1 }, 24, 236), ...cube({ x: 618, y: 1042, r: -0.05 }, 25, 240)]);
    mike(g, { x: 880, y: 1240, k: 0.85, eyes: l > 100 ? "joy" : "open", look: -0.8, armL: l > 60 ? 1.4 : 0.3, armR: 0.3, blink: blinkAt(f, 1) });
    const w = tw(l, 0, len, (x) => x);
    wombatRig(g, { x: -40 + 700 * w, y: 1275, k: 0.72, walk: w * 6, blink: blinkAt(f, 4) });
    layer(g, [...tuft(60, 1290, 1.4, 250, f / 30), ...tuft(1000, 1250, 1.2, 251, f / 30), ...tuft(760, 1300, 1.3, 252, f / 25)]);
  });
};

// 10 · NATURE IS WILD! Mike and the wombat bounce for joy among floating paper models (a cube, a pyramid,
// a ball, a cylinder), a glowing light bulb above them and confetti falling. A joyful dolly out.
const s10: ShotFn = (g, f, l, len) => {
  const t = tw(l, 0, len), cam: Cam = close({ x: 540, y: 980, z: 1.16 - 0.16 * t }, 1.12);
  woodland(g, f, cam, { trees: [[-80, 1020, 760], [1160, 1010, 780]] });
  withCam(g, cam, 1, () => {
    // the light bulb with turning rays
    const by = 690 + Math.sin(f / 15) * 8, rays: Pc[] = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU + l / 50; return { s: rot(rrect(540 - 7, by - 190, 14, 54, 6), 540, by, a), c: "#ffe27a", seed: 260 + i, lift: 0.3, fib: 0 } as Pc; });
    layer(g, [...rays, { s: circ(540, by, 92), c: "#fff4b8", seed: 271, lift: 0.4, a: 0.9 }, { s: circ(540, by, 74), c: "#ffe066", seed: 272, lift: 0.5 }, { s: rrect(500, by + 64, 80, 56, 10), c: "#9aa3b5", seed: 273, lift: 0.6 }, { s: rect(504, by + 82, 72, 8), c: "#7c8597", seed: 274, lift: 0.1 }, { s: ell(510, by - 30, 22, 12, -0.7), c: "#ffffff", seed: 275, lift: 0.1, fib: 0 }]);
    // floating geometric models
    const fl = (k: number) => Math.sin(f / 14 + k) * 14;
    layer(g, [...cube({ x: 200, y: 760 + fl(0), r: Math.sin(f / 25) * 0.2 }, 54, 280),
      { s: [[870, 700 + fl(1) - 70], [930, 700 + fl(1) + 40], [870, 700 + fl(1) + 60]], c: "#ff7e6b", seed: 284 }, { s: [[870, 700 + fl(1) - 70], [870, 700 + fl(1) + 60], [810, 700 + fl(1) + 40]], c: "#ffb0a2", seed: 285 },
      { s: circ(860, 960 + fl(2), 46), c: "#62c7ff", seed: 286 }, { s: ell(846, 944 + fl(2), 16, 9, -0.6), c: "#c4ecff", seed: 287, lift: 0.1 },
      { s: rrect(170, 950 + fl(3), 76, 100, 10), c: "#9b8cff", seed: 288 }, { s: ell(208, 950 + fl(3), 38, 14), c: "#c3b9ff", seed: 289, lift: 0.2 }]);
    const hop = Math.max(0, Math.sin(l / 6)) * 40 * tw(l, 6, 20), hop2 = Math.max(0, Math.sin(l / 6 + 1.6)) * 26 * tw(l, 10, 24);
    wombatRig(g, { x: 720, y: 1240, k: 0.75, left: true, hop: hop2, head: -0.15, blink: blinkAt(f, 4) });
    const waveA = l > 150 ? 2.5 + 0.3 * Math.sin(l / 3) : 2.7;
    mike(g, { x: 330, y: 1232 - hop, k: 1.0, armL: 2.7, armR: waveA, eyes: "joy", look: 0.3, glow: 0.6 + 0.4 * Math.sin(l / 4) });
    // confetti
    layer(g, Array.from({ length: 40 }, (_, i) => { const r = rng(300 + i), x = r() * 1200 - 60, sp = 2 + r() * 3, y = ((r() * 1800 + l * sp) % 1500) + 420, a = l / (10 + r() * 20) + i; return { s: rot(rect(x - 9, y - 5, 18, 10), x, y, a), c: ["#ff7e6b", "#ffd23f", "#62c7ff", "#9b8cff", "#7dd87a", "#ff9ad5"][i % 6], seed: 300 + i, lift: 0.4, fib: 0 } as Pc; }), 0.7);
  });
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(wombatScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });
void ID;

export const wombat: Film = {
  meta: { title: "The Animal That Produces Cube-Shaped Poop", W: 1080, H: 1920, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 420,
    score: { tempo: BPM, form: "curious meet cubes how secret regions squeeze rolling markers finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
