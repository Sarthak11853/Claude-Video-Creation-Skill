// LIGHTNING IS HOTTER THAN THE SURFACE OF THE SUN! A ~63 s vertical (9:16) narrated explainer printed as a
// RISOGRAPH. Every frame is pulled through four drums, YELLOW, FLUORESCENT PINK, TEAL and BLUE, each a
// layer that multiplies onto cream paper through its own slightly-off registration. There is no white ink:
// white is bare paper, so the lightning is literally the paper showing through, and light on a dark ground
// is a KNOCK-OUT (the ink removed), solid or screened. Every other colour is an OVERPRINT: pink over yellow
// is the Sun's orange, blue over pink the storm's indigo, teal is Mike. Tone is a halftone screen fixed to
// the sheet (yellow at 0 degrees, pink at 72, teal at 45, blue at 18), so forms slide across a still
// screen as they do on a printed page. Key lines are a blue litho crayon.
//
// Story in three sentences:
//   Setup:          from a sheltered weather lab Mike sees lightning and asks what could be five times hotter
//                   than the surface of the Sun (about 5,500 degrees C).
//   Transformation: a lightning channel heats the air around it to roughly 28,000 degrees C; charges separate
//                   in a storm cloud, a discharge jumps between them, the air heats almost instantly, expands,
//                   and the pressure wave is the thunder.
//   Payoff:         the Sun's core (about 15 million degrees C) is far hotter still; Mike waves from the
//                   observatory between a little golden Sun and a lightning bolt.
// The token: the Sun and the bolt, side by side, from the thermometers to the finale.
// Facts (NOAA NWS, NASA): lightning heats the air in its channel to about 28,000 C (50,000 F); the Sun's
// photosphere is about 5,500 C; its core about 15 million C; thunder is the pressure wave from that heating.
//
// Clock: the narration (ElevenLabs, voice Jessica; films/lightning/narration.json, baked in
// lightningVoice.ts) is measured first; every cut sits on the 112.5 bpm grid (a beat = 16 frames) between
// two lines. Nothing reads a clock: every value is set from the frame.
import { Gfx, fractal, probeRect, rng, type Ctx, type Env, type P } from "./core";
import type { Film } from "./film";
import { drawSubtitles, phrases, toCaptions } from "./subtitles";
import { narrationAudio, syncMarks } from "./voice";
import { narrationVoice as VOICE } from "./lightningVoice";
import { lightningScore } from "./lightningScore";
import { filmAudio } from "./music/render";
import { registerFaces } from "./launchLook";
import { INK, LITHO, PAPER } from "./riso";
import poppins from "../../assets/fonts/Poppins-Bold.ttf";

registerFaces([{ family: "Poppins", file: poppins }]);

const FPS = 30, BPM = 112.5, W = 1080, H = 1920;
const T = VOICE.timing;
const N = 1888;                                                                  // 118 beats: the voice (1827) and a button
const CUTS = [0, 160, 336, 496, 656, 848, 1040, 1232, 1424, 1616, N];          // each between two lines, on the grid
const TITLES = ["HOTTER THAN THE SUN?", "THE SUN: 5,500°C", "LIGHTNING: ~28,000°C", "ABOUT 5× HOTTER", "ELECTRIC CHARGE", "A SUDDEN DISCHARGE", "AIR HEATS INSTANTLY", "THAT IS THUNDER!", "NOT THE SUN’S CORE", "NATURE IS INCREDIBLE"];
const EVENTS = phrases(T, { shape: "9x16" });
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- time
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const io = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const ios = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const outC = (t: number) => 1 - (1 - t) ** 3;
const outBack = (t: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
const tw = (t: number, a: number, b: number, e: (x: number) => number = io) => e(seg(t, a, b));
const pulse = (t: number, at: number, rise: number, fall: number) => (t < at - rise ? 0 : t < at ? seg(t, at - rise, at) : Math.exp(-(t - at) / fall));

// ---------------------------------------------------------------- the print: drums, screens, knock-outs
type InkN = "yellow" | "pink" | "teal" | "blue";
const ORDER: InkN[] = ["yellow", "pink", "teal", "blue"];
const COL: Record<InkN, string> = { yellow: INK.yellow, pink: INK.pink, teal: INK.teal, blue: INK.blue };
const OFF: Record<InkN, P> = { yellow: [-2.4, 1.8], pink: [2.2, -1.6], teal: [-1.2, -2], blue: [0, 0] };
const K = 2.7, TILE_N = 27;                                                       // every screen repeats on a 27 px tile
const LAT: Record<InkN, [P, P]> = { yellow: [[9, 0], [0, 9]], pink: [[K, 3 * K], [-3 * K, K]], teal: [[6.75, 6.75], [-6.75, 6.75]], blue: [[3 * K, K], [-K, 3 * K]] };
type Tone = number | ((x: number, y: number) => number);
type Inks = Partial<Record<InkN, Tone>>;
type KO = boolean | InkN[] | Partial<Record<InkN, number>>;
type Base = { ui?: boolean; clip?: P[] };
type Item = (Base & { k: "fill"; pts: P[]; ink: Inks; ko: KO })
  | (Base & { k: "stroke"; pts: P[]; w: number; ink: Inks; ko: KO; closed?: boolean })
  | (Base & { k: "pen"; pts: P[]; w: number; ink: InkN; seed: number; closed?: boolean; op?: number })
  | (Base & { k: "text"; lines: string[]; x: number; y: number; px: number; lh: number; rot: number; sc: number; ink: Inks; ko: KO });
class Plate {
  items: Item[] = []; ui = false; clip?: P[];
  fill(pts: P[], ink: Inks = {}, ko: KO = true) { this.items.push({ k: "fill", pts, ink, ko, ui: this.ui, clip: this.clip }); }
  stroke(pts: P[], w: number, ink: Inks = {}, ko: KO = false, closed = false) { this.items.push({ k: "stroke", pts, w, ink, ko, closed, ui: this.ui, clip: this.clip }); }
  pen(pts: P[], w: number, ink: InkN = "blue", seed = 1, closed = false, op = 0.92) { this.items.push({ k: "pen", pts, w, ink, seed, closed, op, ui: this.ui, clip: this.clip }); }
  within(clip: P[] | undefined, fn: () => void) { const was = this.clip; this.clip = clip; fn(); this.clip = was; }
}
const koOf = (ko: KO, d: InkN): number => (ko === true ? 1 : ko === false ? 0 : Array.isArray(ko) ? (ko.includes(d) ? 1 : 0) : (ko[d] ?? 0));
const boxOf = (pts: P[]) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } return { x0, y0, x1, y1 }; };
const trace = (c: Ctx, pts: P[], closed = true) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (closed) c.closePath(); };
/** a flat tone: a tile of the ink's own screen at that dot size, fixed to the sheet */
const screenOf = (g: Gfx, d: InkN, t: number, ko = false): CanvasPattern => {
  const env = g.env, lv = Math.round(clamp(t) * 24), key = `riso:${d}:${lv}:${ko ? "ko" : "ink"}:${env.scale}`;
  let p = env.cache.get(key) as CanvasPattern | undefined; if (p) return p;
  const n = Math.round(TILE_N * env.scale), L = env.canvas(n, n), c = L.ctx, [e1, e2] = LAT[d], pitch = Math.hypot(e1[0], e1[1]), r = pitch * 0.72 * Math.sqrt(lv / 24);
  c.setTransform(env.scale, 0, 0, env.scale, 0, 0); c.fillStyle = ko ? "#000" : COL[d]; c.beginPath();
  for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const x = i * e1[0] + j * e2[0], y = i * e1[1] + j * e2[1]; if (x < -r - 1 || x > TILE_N + r + 1 || y < -r - 1 || y > TILE_N + r + 1) continue; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
  c.fill();
  p = g.cur.createPattern(L.canvas as CanvasImageSource, "repeat")!;
  if (typeof DOMMatrix !== "undefined") p.setTransform(new DOMMatrix([1 / env.scale, 0, 0, 1 / env.scale, 0, 0]));
  env.cache.set(key, p); return p;
};
/** a modulated tone: dots on the same screen, each sized by the tone function at its centre */
const dots = (c: Ctx, d: InkN, b: { x0: number; y0: number; x1: number; y1: number }, tone: (x: number, y: number) => number) => {
  const [e1, e2] = LAT[d], p2 = e1[0] ** 2 + e1[1] ** 2, pitch = Math.sqrt(p2); let i0 = 1e9, i1 = -1e9, j0 = 1e9, j1 = -1e9;
  for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) { const i = (x * e1[0] + y * e1[1]) / p2, j = (x * e2[0] + y * e2[1]) / p2; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
  c.beginPath();
  for (let i = Math.floor(i0) - 1; i <= Math.ceil(i1) + 1; i++) for (let j = Math.floor(j0) - 1; j <= Math.ceil(j1) + 1; j++) {
    const x = i * e1[0] + j * e2[0], y = i * e1[1] + j * e2[1]; if (x < b.x0 - pitch || x > b.x1 + pitch || y < b.y0 - pitch || y > b.y1 + pitch) continue;
    const t = tone(x, y); if (!(t > 0.03)) continue; const r = pitch * 0.72 * Math.sqrt(Math.min(1, t)); c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU);
  }
  c.fill();
};
type Cam = { fx: number; fy: number; z: number; px?: number; py?: number };
const drawItem = (g: Gfx, it: Item, d: InkN) => {
  const c = g.cur;
  if (it.clip) { c.save(); trace(c, it.clip); c.clip(); }
  const ko = it.k === "pen" ? 0 : koOf(it.ko, d), tone = it.k === "pen" ? undefined : it.ink[d];
  const paint = (style: string | CanvasPattern, fn: () => void) => { c.fillStyle = style; c.strokeStyle = style; fn(); };
  const styleFor = (t: number) => (t >= 0.97 ? "#000" : screenOf(g, d, t, true));
  const ink = (t: number) => (t >= 0.97 ? COL[d] : screenOf(g, d, t));
  if (it.k === "fill") {
    if (ko > 0.02) { c.globalCompositeOperation = "destination-out"; paint(styleFor(ko), () => { trace(c, it.pts); c.fill(); }); c.globalCompositeOperation = "source-over"; }
    if (typeof tone === "number" && tone > 0.02) { paint(ink(tone), () => { trace(c, it.pts); c.fill(); }); }
    else if (typeof tone === "function") { c.save(); trace(c, it.pts); c.clip(); c.fillStyle = COL[d]; dots(c, d, boxOf(it.pts), tone); c.restore(); }
  } else if (it.k === "stroke") {
    c.lineWidth = it.w; c.lineJoin = "round"; c.lineCap = "round";
    if (ko > 0.02) { c.globalCompositeOperation = "destination-out"; paint(styleFor(ko), () => { trace(c, it.pts, !!it.closed); c.stroke(); }); c.globalCompositeOperation = "source-over"; }
    const t = typeof tone === "number" ? tone : tone ? 0.5 : 0;
    if (t > 0.02) paint(ink(t), () => { trace(c, it.pts, !!it.closed); c.stroke(); });
  } else if (it.k === "pen") {
    if (it.ink === d) g.pen(it.closed ? [...it.pts, it.pts[0]] : it.pts, { w: it.w, color: COL[d], seed: it.seed, wobble: 0.7, boil: 0, opacity: it.op ?? 0.92, retrace: false });
  } else {
    c.save(); c.translate(it.x, it.y); c.rotate(it.rot); c.scale(it.sc, it.sc); c.font = FONT(it.px, 700); c.textAlign = "center"; c.textBaseline = "middle";
    it.lines.forEach((l, j) => {
      const y = j * it.lh;
      if (ko > 0.02) { c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; c.fillText(l, 0, y); c.globalCompositeOperation = "source-over"; }
      if (typeof tone === "number" && tone > 0.02) { c.fillStyle = ink(tone); c.fillText(l, 0, y); }
    });
    c.restore();
  }
  if (it.clip) c.restore();
};
const print = (g: Gfx, items: Item[], cam: Cam) => {
  const z = cam.z, tx = cam.fx * (1 - z) + (cam.px ?? 0), ty = cam.fy * (1 - z) + (cam.py ?? 0);
  for (const d of ORDER) {
    if (!items.some((it) => (it.k === "pen" ? it.ink === d : it.ink[d] !== undefined))) continue;
    g.group("plain", () => {
      g.touch(-20, -20, W + 20, H + 20);
      let inCam = false;
      for (const it of items) {
        const want = !it.ui; if (want !== inCam) { if (want) g.push(tx, ty, z); else g.pop(); inCam = want; }
        drawItem(g, it, d);
      }
      if (inCam) g.pop();
    }, { blend: "multiply", off: OFF[d], textures: ["risoSpeck", "risoMottle"] });
  }
};

// ---------------------------------------------------------------- shapes
const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 48): P[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as P; });
const circ = (cx: number, cy: number, r: number, n = 48) => ell(cx, cy, r, r, 0, n);
const rect = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const rrect = (x: number, y: number, w: number, h: number, rad: number): P[] => { const out: P[] = []; const cs: [number, number, number][] = [[x + w - rad, y + rad, -Math.PI / 2], [x + w - rad, y + h - rad, 0], [x + rad, y + h - rad, Math.PI / 2], [x + rad, y + rad, Math.PI]];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * (Math.PI / 2); out.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); } return out; };
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 24): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as P; });
const sector = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, n = 40): P[] => [...arc(cx, cy, r1, r1, a0, a1, n), ...arc(cx, cy, r0, r0, a1, a0, n)];
const superE = (cx: number, cy: number, rx: number, ry: number, n: number, k = 64): P[] => Array.from({ length: k }, (_, i) => { const a = (i / k) * TAU, c = Math.cos(a), s = Math.sin(a); return [cx + rx * Math.sign(c) * Math.abs(c) ** (2 / n), cy + ry * Math.sign(s) * Math.abs(s) ** (2 / n)] as P; });
const star = (cx: number, cy: number, r1: number, r2: number, n = 5, rot = -Math.PI / 2): P[] => Array.from({ length: n * 2 }, (_, i) => { const a = rot + (i / (n * 2)) * TAU, r = i % 2 ? r2 : r1; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as P; });
const ribbon = (pts: P[], w: number, w1 = w): P[] => { const L: P[] = [], R: P[] = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ww = (w + (w1 - w) * (i / Math.max(1, pts.length - 1))) / 2; L.push([p[0] - (dy / l) * ww, p[1] + (dx / l) * ww]); R.push([p[0] + (dy / l) * ww, p[1] - (dx / l) * ww]); }); return [...L, ...R.reverse()]; };
/** the cartoon lightning bolt icon */
const boltIcon = (cx: number, cy: number, s: number): P[] => ([[0.15, -1], [-0.45, 0.12], [-0.02, 0.12], [-0.2, 1], [0.48, -0.22], [0.04, -0.22], [0.3, -1]] as P[]).map(([x, y]) => [cx + x * s, cy + y * s]);
/** a lightning path: midpoint displacement between two points, then side branches */
const boltPath = (a: P, b: P, seed: number, rough = 0.2, depth = 6): P[] => {
  let pts: P[] = [a, b]; const r = rng(seed);
  for (let k = 0; k < depth; k++) { const out: P[] = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), o = (r() - 0.5) * 2 * l * rough; out.push([(p[0] + q[0]) / 2 - (dy / l) * o, (p[1] + q[1]) / 2 + (dx / l) * o], q); } pts = out; rough *= 0.92; }
  return pts;
};
const boltTree = (a: P, b: P, seed: number, branches = 4, rough = 0.22): P[][] => {
  const main = boltPath(a, b, seed, rough), r = rng(seed + 7), L = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [main];
  for (let i = 0; i < branches; i++) { const k = Math.floor(main.length * (0.2 + 0.6 * r())), p = main[k], q = main[Math.min(main.length - 1, k + 3)], ang = Math.atan2(q[1] - p[1], q[0] - p[0]) + (r() < 0.5 ? -1 : 1) * (0.45 + 0.5 * r()), len = L * (0.15 + 0.25 * r());
    out.push(boltPath(p, [p[0] + Math.cos(ang) * len, p[1] + Math.sin(ang) * len], seed + 30 + i, rough * 1.1, 5)); }
  return out;
};
const upTo = (pts: P[], k: number): P[] => { if (k >= 1) return pts; const n = Math.max(2, Math.round(pts.length * k)); return pts.slice(0, n); };
/** print a bolt: the outer glow knocks out the pink, the halo is a pale blue, the core is bare paper */
const bolt = (S: Plate, paths: P[][], grow: number, k: number, onDark = true) => {
  if (k < 0.02 || grow < 0.01) return;
  paths.forEach((p, i) => {
    const w = i ? 0.55 : 1, g = i ? clamp((grow - 0.25) / 0.75) : grow, q = upTo(p, g); if (q.length < 2) return;
    if (onDark) S.stroke(q, 120 * w * k, {}, { pink: 0.55 * k, blue: 0.25 * k });
    if (onDark) S.stroke(q, 52 * w * k, {}, ["pink"]);
    if (!onDark) { S.stroke(q, 56 * w * k, { yellow: 0.9, pink: 0.15 }, false); S.stroke(q, 24 * w * Math.max(0.5, k), { blue: 1 }, ["pink", "yellow"]); S.stroke(q, 9 * w * Math.max(0.6, k), {}, true); return; }
    S.stroke(q, 26 * w * Math.max(0.5, k), { blue: 0.32 }, ["pink", "blue", "teal", "yellow"]);
    S.stroke(q, 10 * w * Math.max(0.6, k), {}, true);
  });
};
const sparkle = (S: Plate, x: number, y: number, r: number, ink: Inks = { yellow: 1 }) => { if (r < 1) return; S.fill(star(x, y, r, r * 0.28, 4, 0), ink, true); };

// ---------------------------------------------------------------- Mike, in four inks
type MikeP = { x: number; y: number; s?: number; look?: P; surprise?: number; joy?: boolean; armL?: number; armR?: number; bob?: number; squash?: number; ant?: number };
const mike = (S: Plate, f: number, o: MikeP) => {
  const s = o.s ?? 1, R = 100 * s, bob = (o.bob ?? 1) * Math.sin(f / 11) * 4 * s, sq = o.squash ?? 0;
  const cx = o.x, cy = o.y + bob, ry = R * (1 + sq), rx = R * (1 - sq * 0.6), floor = o.y + R * 1.02;
  S.fill(ell(cx, floor + 0.1 * R, 0.95 * R, 0.13 * R), { blue: 0.45 }, false);
  for (const sd of [-1, 1]) { const ft = ell(cx + sd * 0.4 * rx, floor, 0.3 * R, 0.15 * R); S.fill(ft, { blue: 1, pink: 0.85 }); S.pen(ft, 1.6 * s, "blue", 40 + sd, true); }
  const at: P = [cx + (o.ant ?? 0) * R * 0.3, cy - ry - 0.38 * R];
  S.stroke([[cx, cy - 0.9 * ry], [cx + (at[0] - cx) * 0.5, cy - ry - 0.2 * R], at], 0.06 * R, { teal: 1, blue: 0.45 }, true);
  const arm = (sd: number, ang: number) => {
    const sh: P = [cx + sd * 0.8 * rx, cy + 0.1 * ry], L = 0.62 * R, h: P = [sh[0] + sd * Math.sin(ang) * L, sh[1] + Math.cos(ang) * L], mid: P = [(sh[0] + h[0]) / 2 + sd * 0.05 * R * Math.cos(ang), (sh[1] + h[1]) / 2];
    S.stroke([sh, mid, h], 0.2 * R, { teal: 1, blue: 0.3 }, true);
    const hand = circ(h[0], h[1], 0.13 * R, 24); S.fill(hand, { teal: 1, blue: 0.4 }); S.pen(hand, 1.6 * s, "blue", 50 + sd, true);
  };
  arm(-1, o.armL ?? 0.3); arm(1, o.armR ?? 0.3);
  const lit = (x: number, y: number) => ((x - cx) * 0.5 + (y - cy) * 0.86) / R;
  const body = ell(cx, cy, rx, ry, 0, 72);
  S.fill(body, { teal: 1, blue: (x, y) => 0.04 + 0.6 * Math.pow(clamp((lit(x, y) + 0.12) / 1.12), 1.5), yellow: (x, y) => 0.3 * clamp(-lit(x, y) - 0.15) });
  S.pen(body, 2.6 * s, "blue", 61, true);
  S.fill(ell(cx - 0.46 * rx, cy - 0.56 * ry, 0.17 * R, 0.075 * R, -0.62, 24), {}, true);
  S.stroke(arc(cx, cy + 0.26 * ry, 0.965 * rx, 0.16 * R, 0.1 * Math.PI, 0.9 * Math.PI), 2.6 * s, { blue: 0.85 });
  S.fill(star(cx, cy + 0.55 * ry, 0.15 * R, 0.068 * R), { yellow: 1, pink: 0.28 });
  const fy = cy - 0.1 * ry, face = superE(cx, fy, 0.66 * rx, 0.46 * ry, 3.2);
  S.fill(face, { blue: 1, pink: 0.86 });
  S.stroke(arc(cx, fy, 0.56 * rx, 0.36 * ry, 1.12 * Math.PI, 1.42 * Math.PI, 12), 0.04 * R, {}, ["pink"]);
  const look = o.look ?? [0, 0], se = 1 + 0.45 * (o.surprise ?? 0);
  for (const sd of [-1, 1]) {
    const ex = cx + sd * 0.25 * rx + look[0] * R * 0.08, ey = fy - 0.03 * ry + look[1] * R * 0.06;
    if (o.joy) { S.stroke(arc(ex, ey + 0.06 * R, 0.1 * R, 0.09 * R, 1.1 * Math.PI, 1.9 * Math.PI, 10), 0.055 * R, { blue: 0.25 }, ["pink", "blue"]); continue; }
    S.fill(ell(ex, ey, 0.16 * R * se, 0.2 * R * se, 0, 28), {}, ["pink"]);
    S.fill(ell(ex, ey, 0.085 * R * se, 0.12 * R * se, 0, 24), { blue: 0.26 }, ["pink", "blue"]);
  }
  S.stroke(arc(cx + look[0] * R * 0.06, fy + 0.2 * ry, 0.11 * R * (o.surprise ? 0.7 : 1), 0.06 * R * (1 + (o.surprise ?? 0)), 0.15 * Math.PI, 0.85 * Math.PI, 12), 0.035 * R, { blue: 0.25 }, ["pink", "blue"]);
  S.fill(circ(at[0], at[1], 0.27 * R, 32), { yellow: 0.5 }, false);
  S.fill(circ(at[0], at[1], 0.11 * R, 24), { yellow: 1, pink: 0.12 });
};

// ---------------------------------------------------------------- sets
const FULL = rect(-200, -200, W + 400, H + 400);
const night = (S: Plate, box: P[], y0: number, y1: number, flash: number) =>
  S.fill(box, { blue: (_x, y) => (0.74 + 0.26 * clamp(1 - (y - y0) / (y1 - y0))) * (1 - 0.5 * flash), pink: (_x, y) => (0.5 + 0.3 * clamp(1 - (y - y0) / (y1 - y0))) * (1 - 0.75 * flash) });
/** storm billows: rounded puffs, darker underneath, their tops lit by the flash */
const billows = (S: Plate, seed: number, x0: number, x1: number, y: number, rows: number, size: number, flash: number, drift = 0) => {
  const r = rng(seed);
  for (let k = 0; k < rows; k++) for (let i = 0; i < 8; i++) {
    const cx = x0 + ((x1 - x0) * (i + r() * 0.6)) / 7.4 + drift * (0.5 + k * 0.3), cy = y + k * size * 0.55 + (r() - 0.5) * size * 0.3, rr = size * (0.5 + 0.35 * r()), lit = 0.25 + 0.5 * flash;
    S.fill(circ(cx, cy, rr, 40), { blue: (_x, yy) => 0.62 + 0.36 * clamp((yy - cy + rr * 0.3) / rr) - lit * 0.4 * clamp((cy - yy) / rr), pink: (_x, yy) => 0.42 + 0.4 * clamp((yy - cy + rr * 0.5) / rr) - lit * 0.4 * clamp((cy - yy) / rr) });
  }
};
const wall = (S: Plate, flash = 0) => S.fill(FULL, { pink: (x, y) => 0.3 + 0.12 * clamp(y / H) - 0.06 * Math.exp(-(((x - 540) / 500) ** 2)), yellow: (_x, y) => 0.3 - 0.1 * clamp(y / H), blue: 0.08 + 0.32 * flash });
const darkLab = (S: Plate) => S.fill(FULL, { blue: (_x, y) => 0.82 + 0.12 * clamp(1 - y / H), pink: (_x, y) => 0.5 + 0.2 * clamp(y / H) });
const floorBand = (S: Plate, y: number, dark = false) => {
  S.fill(rect(-200, y, W + 400, H + 200 - y), dark ? { blue: 0.92, pink: 0.7 } : { blue: (_x, yy) => 0.45 + 0.3 * clamp((yy - y) / 600), pink: 0.55, yellow: 0.12 }); S.pen([[-40, y], [W + 40, y]], 2.2, "blue", 7);
  for (let i = -8; i <= 8; i++) S.stroke([[540 + i * 70, y], [540 + i * 260, H + 200]], 2.4, {}, { pink: 0.35, blue: dark ? 0.2 : 0.3 });
  for (let k = 1; k < 7; k++) { const yy = y + (H + 200 - y) * (k / 7) ** 1.7; S.stroke([[-200, yy], [W + 200, yy]], 2.4, {}, { pink: 0.35, blue: dark ? 0.2 : 0.3 }); }
};
const consoleDesk = (S: Plate, x: number, y: number, w: number, f: number, seed: number) => {
  S.fill([[x, y + 40], [x + w, y + 40], [x + w - 20, y + 300], [x + 20, y + 300]], { teal: 1, blue: (_x, yy) => 0.35 + 0.4 * clamp((yy - y) / 300) });
  S.fill([[x - 10, y], [x + w + 10, y], [x + w, y + 46], [x, y + 46]], { teal: 0.6, blue: 0.85 });
  S.pen([[x - 10, y], [x + w + 10, y], [x + w, y + 46], [x, y + 46], [x - 10, y]], 2, "blue", seed);
  const r = rng(seed);
  for (let i = 0; i < Math.floor(w / 70); i++) { const bx = x + 20 + i * 70, on = 0.5 + 0.5 * Math.sin(f / (6 + i) + i); S.fill(circ(bx + 14, y + 22, 9, 16), { yellow: i % 2 ? 1 : 0, pink: i % 3 ? 0 : 0.8 }, ["blue", "teal", "pink"]); void on; void r; }
};
const screenPanel = (S: Plate, x: number, y: number, w: number, h: number, f: number, seed: number, rise = 1) => {
  const box = rrect(x, y, w, h, 14); S.fill(box, { blue: 0.35 }, { pink: 1, teal: 1, blue: 1 }); S.pen(box, 2, "blue", seed, true);
  const n = 18, pts: P[] = Array.from({ length: n }, (_, i) => [x + 14 + (i / (n - 1)) * (w - 28), y + h - 16 - (h - 34) * rise * clamp(i / (n - 1)) ** 1.6 * (0.85 + 0.15 * Math.sin(f / 7 + i))] as P);
  S.stroke(pts, 4, { pink: 1, yellow: 1 }, ["blue"]);
  for (let i = 1; i < 4; i++) S.stroke([[x + 10, y + (h * i) / 4], [x + w - 10, y + (h * i) / 4]], 1.5, { blue: 0.5 });
};
/** the golden Sun, printed: yellow solid, the pink granulation turning with it, the limb darkened, scanlines */
const sun = (S: Plate, cx: number, cy: number, R: number, rot: number, scan = true) => {
  S.fill(circ(cx, cy, R * 1.32, 72), { yellow: 0.5 }, { pink: 0.5, blue: 0.55, teal: 1 });
  S.fill(circ(cx, cy, R * 1.12, 72), { yellow: 0.85 }, { pink: 0.8, blue: 0.85, teal: 1 });
  const disc = circ(cx, cy, R, 96);
  S.fill(disc, { yellow: 1, pink: (x, y) => { const dx = (x - cx) / R, dy = (y - cy) / R, r2 = dx * dx + dy * dy; if (r2 >= 1) return 0; const z = Math.sqrt(1 - r2), u = Math.atan2(dx, z) + rot, gran = fractal(77, u * 60, dy * 60 / Math.max(0.3, z), 0.9, 0.9, 3); return 0.12 + 0.36 * clamp((gran - 0.42) * 2.6) + 0.55 * r2 ** 3; } });
  if (scan) S.within(disc, () => { for (let y = cy - R; y < cy + R; y += 16) S.stroke([[cx - R, y], [cx + R, y]], 2.4, {}, ["pink"]); });
  S.pen(disc, 2.4, "pink", 91, true, 0.85);
};
const thermo = (S: Plate, x: number, yBase: number, top: number, level: number, kind: "sun" | "bolt", seed: number) => {
  const tube = rrect(x - 44, top - 20, 88, yBase - top + 40, 44);
  S.fill(tube, { blue: 0.28 }, { pink: 1, blue: 0.75, teal: 1 }); S.pen(tube, 2.4, "blue", seed, true);
  const h = (yBase - top) * level; if (h > 2) {
    const col = rrect(x - 26, yBase - h, 52, h + 30, 24);
    if (kind === "sun") S.fill(col, { yellow: 1, pink: 0.55 });
    else S.fill(col, { blue: (xx) => 0.9 * clamp(Math.abs(xx - x) / 26) ** 1.4 });
  }
  const bulb = circ(x, yBase + 60, 84, 64);
  if (kind === "sun") { S.fill(bulb, { yellow: 1, pink: 0.6 }); S.pen(bulb, 2.4, "pink", seed + 1, true); }
  else { S.fill(bulb, { blue: 0.95 }); S.fill(boltIcon(x, yBase + 60, 58), {}, true); S.pen(bulb, 2.4, "blue", seed + 1, true); }
};
const FONT = (px: number, w = 700) => `${w} ${px}px Poppins, "Helvetica Neue", Arial, sans-serif`;
const titleItems = (S: Plate, ctx: Ctx, i: number, l: number, env: Env) => {
  const t = l - 3; if (t < 0) return; const k = outBack(seg(t, 0, 10)), text = TITLES[i], maxW = W * 0.84;
  ctx.save(); ctx.font = FONT(100); let lines = [text];
  if (ctx.measureText(text).width > maxW) { let best = -1; for (let j = 0; j < text.length; j++) if (text[j] === " " && (best < 0 || Math.abs(j - text.length / 2) < Math.abs(best - text.length / 2))) best = j; lines = [text.slice(0, best), text.slice(best + 1)]; }
  let px = 100; const widest = Math.max(...lines.map((ln) => ctx.measureText(ln).width)); if (widest > maxW) px = Math.floor((100 * maxW) / widest);
  ctx.font = FONT(px); const wmax = Math.max(...lines.map((ln) => ctx.measureText(ln).width)); ctx.restore();
  const lh = px * 1.06, x = W * 0.5, y = H * 0.155 - ((lines.length - 1) * lh) / 2, rot = -0.03 + Math.sin(t / 9) * 0.01;
  S.ui = true;
  S.items.push({ k: "text", lines, x: x + 7, y: y + 9, px, lh, rot, sc: Math.max(0.001, k), ink: { blue: 1, pink: 0.6 }, ko: false, ui: true });
  S.items.push({ k: "text", lines, x, y, px, lh, rot, sc: Math.max(0.001, k), ink: { yellow: 1 }, ko: true, ui: true });
  S.ui = false;
  ctx.save(); ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); probeRect(ctx, env, x - wmax / 2 - px * 0.1, y - px * 0.6, wmax + px * 0.2, lh * (lines.length - 1) + px * 1.2, text, "text"); ctx.restore();
};

// ---------------------------------------------------------------- the shots
type ShotFn = (S: Plate, f: number, l: number, len: number) => Cam;

// 1 · HOTTER THAN THE SUN? Inside a sheltered weather lab, Mike watches a branching lightning flash through
// the panoramic window; his eyes widen. Slow dolly in.
const s1: ShotFn = (S, f, l, len) => {
  const fl = Math.max(pulse(l, 16, 3, 9), 0.75 * pulse(l, 92, 3, 8));
  wall(S, fl * 0.6);
  const win = rrect(80, 330, 920, 800, 46);
  S.within(win, () => {
    night(S, win, 330, 1130, fl);
    billows(S, 11, 40, 1060, 360, 2, 210, fl, l * 0.25);
    bolt(S, boltTree([640, 300], [470, 1060], 4, 5), tw(l, 12, 17, outC), pulse(l, 16, 3, 10) * 1.0 + 0.0);
    bolt(S, boltTree([300, 320], [380, 900], 9, 3), tw(l, 88, 93, outC), 0.85 * pulse(l, 92, 3, 9));
    S.fill(rect(-100, 1010, W + 200, 140), { blue: 0.95, pink: 0.9 });                    // the far hills
    for (let i = 0; i < 9; i++) S.fill(rect(120 + i * 95, 985 - (i % 3) * 30, 46, 40 + (i % 3) * 30), { blue: 1, pink: 0.92 });
    for (let i = 0; i < 9; i++) S.fill(rect(132 + i * 95, 995 - (i % 3) * 30, 10, 10), { yellow: 1 }, true);
  });
  S.stroke(win, 30, { teal: 1, blue: 0.55 }, true, true); S.pen(win, 2.4, "blue", 3, true);
  for (const x of [387, 693]) { S.stroke([[x, 340], [x, 1120]], 18, { teal: 1, blue: 0.6 }, true); }
  S.stroke([[90, 1132], [990, 1132]], 34, { teal: 0.8, blue: 0.75 }, true);
  floorBand(S, 1200);
  consoleDesk(S, 640, 1150, 360, f, 12);
  screenPanel(S, 700, 930, 240, 150, f, 13, 0.4 + 0.6 * fl);
  const wow = tw(l, 14, 24, outBack);
  mike(S, f, { x: 360, y: 1160, look: l < 12 ? [0.2, -0.1] : [0.5, -0.9], surprise: 0.9 * wow * (1 - 0.6 * tw(l, 120, 150)), armL: 0.3 + 0.3 * wow, armR: 0.3 + 2.2 * tw(l, 40, 56, outBack) * (1 - tw(l, 128, 150)), squash: -0.05 * pulse(l, 18, 2, 6) });
  return { fx: 540, fy: 820, z: 1 + 0.1 * tw(l, 0, len, ios) };
};

// 2 · THE SUN: 5,500°C. A giant golden holographic Sun turns above a pedestal, its granulation visible; Mike
// points at its outer visible layer. Gentle orbit.
const s2: ShotFn = (S, f, l, len) => {
  darkLab(S);
  const orbit = tw(l, 0, len, ios) - 0.5;
  for (let i = 0; i < 7; i++) { const x = -60 + i * 200 - orbit * 140, h = 1500; S.fill(rect(x, 260, 70, h), { blue: 1, pink: 0.85 }); S.stroke([[x + 35, 300], [x + 35, 1100]], 4, { yellow: 0.7 }, { pink: 0.6, blue: 0.4 }); }
  floorBand(S, 1220, true);
  for (const [rr, k] of [[330, 0.4], [250, 0.6]] as const) S.stroke(ell(540, 1260, rr, rr * 0.18, 0, 64), 5, { yellow: 0.6 }, { pink: k, blue: k * 0.6 }, true);
  const ped = [[400, 1080], [680, 1080], [720, 1250], [360, 1250]] as P[];
  S.fill(ped, { teal: 1, blue: (x) => 0.2 + 0.55 * clamp((x - 400) / 320) }); S.pen([...ped, ped[0]], 2.4, "blue", 21);
  S.fill(ell(540, 1080, 140, 26), { yellow: 1, pink: 0.2 });
  const beam: P[] = [[400, 1080], [680, 1080], [800, 700], [280, 700]];
  S.fill(beam, { yellow: 0.3 }, { pink: 0.45, blue: 0.3, teal: 1 });
  sun(S, 540, 660, 270, l * 0.006 + orbit * 0.8);
  const ring = tw(l, 18, 34, outC);
  if (ring > 0.01) { const rp = Math.sin(l / 6) * 6; for (let i = 0; i < 28; i++) { const a0 = (i / 28) * TAU + l * 0.01; S.stroke(arc(540, 660, 285 + rp, 285 + rp, a0, a0 + (TAU / 28) * 0.55 * ring, 6), 7, { blue: 0.35 }, true); } }
  mike(S, f, { x: 850, y: 1130, s: 0.9, look: [-0.7, -0.8], armL: 0.3 + 2.25 * tw(l, 16, 30, outBack), armR: 0.35, surprise: 0.3 * pulse(l, 70, 4, 20) });
  return { fx: 540, fy: 800, z: 1.02, px: orbit * 30 };
};

// 3 · LIGHTNING: ~28,000°C. Inside a dark storm cloud a lightning channel, cut open: white at its centre,
// blue along its edges. Mike reads a holographic console. Push toward the channel.
const s3: ShotFn = (S, f, l, len) => {
  darkLab(S);
  billows(S, 31, -80, 1160, 260, 4, 260, 0.2, -l * 0.3);
  const flare = 1 + 0.35 * pulse(l, 84, 4, 14), cx = (y: number) => 560 + 22 * Math.sin(y / 170) + 10 * Math.sin(y / 53);
  const line: P[] = Array.from({ length: 50 }, (_, i) => { const y = -100 + i * 44; return [cx(y), y] as P; });
  S.fill(ribbon(line, 420 * flare), { yellow: 0.18 }, { pink: 0.5, blue: 0.25, teal: 1 });
  S.fill(ribbon(line, 230 * flare), { yellow: 0.25 }, { pink: 1, blue: 0.45, teal: 1 });
  const ch = ribbon(line, 110 * flare);
  S.fill(ch, { blue: (x, y) => 0.92 * clamp(Math.abs(x - cx(y)) / (55 * flare)) ** 1.7 }, true);
  const yc = 740;
  S.fill(ell(cx(yc), yc, 300, 60, 0, 72), { blue: 0.2 }, { pink: 0.45, teal: 1 });
  S.pen(ell(cx(yc), yc, 300, 60, 0, 72), 2.2, "blue", 33, true);
  for (const [rr, t] of [[60, 0.7], [44, 0.35], [26, 0]] as const) S.fill(ell(cx(yc), yc, rr * flare, rr * 0.28 * flare, 0, 48), { blue: t }, true);
  const r = rng(35);
  for (let i = 0; i < 16; i++) { const a = r() * TAU, d0 = 90 + 40 * ((l * 0.9 + r() * 80) % 80) / 80, y = yc + (r() - 0.5) * 900; S.stroke([[cx(y) + Math.cos(a) * d0, y + Math.sin(a) * d0 * 0.4], [cx(y) + Math.cos(a) * (d0 + 30), y + Math.sin(a) * (d0 + 30) * 0.4]], 4, { yellow: 0.9 }, ["pink", "blue"]); }
  if (l > 80) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + l * 0.03, d = 160 + 50 * Math.sin(l / 7 + i); sparkle(S, cx(yc) + Math.cos(a) * d, yc + Math.sin(a) * d * 0.5, 18 * pulse(l, 84, 4, 30), { yellow: 1 }); }
  mike(S, f, { x: 230, y: 1150, s: 0.85, look: [0.8, -0.6], surprise: 0.8 * pulse(l, 86, 4, 30) + 0.2, armR: 1.4, armL: 0.5 });
  consoleDesk(S, 60, 1200, 360, f, 37);
  screenPanel(S, 610, 1040, 300, 170, f, 38, tw(l, 10, 90));
  return { fx: 560, fy: 740, z: 1 + 0.22 * tw(l, 0, len, ios) };
};

// 4 · ABOUT 5× HOTTER. A split holographic display: a golden Sun and a lightning channel beside two rising
// columns, the lightning column about five times taller. Mike reacts. Smooth lateral slide.
const s4: ShotFn = (S, f, l, len) => {
  S.fill(FULL, { blue: 0.86, pink: (x) => 0.45 + 0.25 * clamp((540 - x) / 540) + 0.0 });
  for (let y = 240; y < 1300; y += 60) S.stroke([[-100, y], [W + 100, y]], 1.5, { blue: 0.5 }, ["pink"]);
  const base = 1110, unit = 135, lv1 = tw(l, 6, 40), lv5 = tw(l, 14, 100, ios);
  thermo(S, 300, base, base - unit, lv1, "sun", 41);
  thermo(S, 780, base, base - 5 * unit, lv5, "bolt", 42);
  for (let k = 1; k <= 5; k++) {
    const on = tw(l, 40 + k * 14, 52 + k * 14, outBack), y = base - k * unit;
    if (on < 0.01) continue;
    S.stroke([[350, y], [730, y]], 3, { yellow: 0.9 }, { pink: 0.8, blue: 0.5 });
    const sx = 900, sy = y + unit / 2; S.fill(circ(sx, sy, 34 * on, 32), { yellow: 1, pink: 0.55 }); S.pen(circ(sx, sy, 34 * on, 32), 2, "pink", 43 + k, true);
  }
  if (l > 110) for (let i = 0; i < 6; i++) sparkle(S, 780 + Math.cos(i + l / 9) * 120, base - 5 * unit + Math.sin(i * 2 + l / 11) * 60, 16 * tw(l, 110, 118, outBack), { yellow: 1 });
  const wow = tw(l, 100, 112, outBack);
  mike(S, f, { x: 545, y: 1180, s: 0.82, look: [0.5, -1], surprise: 0.4 + 0.6 * wow, armL: 0.3 + 2.4 * wow, armR: 0.3 + 2.4 * wow, squash: -0.06 * pulse(l, 106, 3, 8) });
  return { fx: 540, fy: 900, z: 1.04, px: 50 - 100 * tw(l, 0, len, ios) };
};

// the storm cloud model shared by 5 and 6: a cutaway cumulonimbus on a stand
const CLOUD: P[] = (() => { const pts: P[] = [[110, 400], [180, 300], [330, 262], [540, 250], [760, 262], [910, 300], [980, 400], [880, 430], [760, 450], [790, 600], [820, 760], [800, 900], [700, 980], [540, 1000], [380, 980], [270, 900], [250, 760], [290, 600], [320, 450], [200, 430]]; const out: P[] = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (let k = 0; k < 6; k++) out.push([a[0] + ((b[0] - a[0]) * k) / 6, a[1] + ((b[1] - a[1]) * k) / 6]); } return out; })();
const cloudModel = (S: Plate, f: number, sep: number, glow: number, neutral = 0) => {
  S.fill(rect(-200, -200, W + 400, H + 400), { yellow: 0.14, pink: 0.16, blue: (_x, y) => 0.1 + 0.18 * clamp(y / H) });
  for (let y = 120; y < 1500; y += 54) S.pen([[-20, y], [W + 20, y]], 0.9, "blue", 70 + y, false, 0.35);
  const r0 = rng(71);
  CLOUD.forEach((p, i) => { if (i % 3) return; S.fill(circ(p[0], p[1], 58 + 22 * r0(), 32), { blue: 0.42, pink: 0.24 }, true); });
  S.fill(CLOUD, { blue: (_x, y) => 0.1 + 0.12 * clamp((y - 250) / 750), pink: 0.06, yellow: 0.08 });
  S.pen(CLOUD, 3, "blue", 72, true);
  S.fill([[470, 1000], [610, 1000], [650, 1150], [430, 1150]], { teal: 1, blue: (x) => 0.2 + 0.5 * clamp((x - 430) / 220) }); S.fill(ell(540, 1150, 170, 28), { teal: 1, blue: 0.7 });
  const r = rng(73), n = 64;
  for (let i = 0; i < n; i++) {
    const pos = i % 2 === 0, x0 = 330 + r() * 420, y0 = 330 + r() * 600, tx = 330 + r() * 420, ty = pos ? 300 + r() * 140 : 720 + r() * 150, ph = r() * TAU;
    const x = x0 + (tx - x0) * sep + 10 * Math.sin(f / 13 + ph), y = y0 + (ty - y0) * sep + 14 * Math.sin(f / 9 + ph * 2) * (1 - 0.5 * sep);
    if (!(x > 250 && x < 830)) continue;
    const rr = 15, fade = 1 - 0.7 * neutral;
    if (pos) { S.fill(circ(x, y, rr * (1 + 0.6 * glow), 20), {}, { blue: 0.6 * glow }); S.fill(circ(x, y, rr, 20), { pink: 0.95 * fade, yellow: 0.3 * fade }); S.stroke([[x - 7, y], [x + 7, y]], 3.5, {}, true); S.stroke([[x, y - 7], [x, y + 7]], 3.5, {}, true); }
    else { S.fill(circ(x, y, rr * (1 + 0.6 * glow), 20), {}, { pink: 0.6 * glow }); S.fill(circ(x, y, rr, 20), { blue: 0.95 * fade }); S.stroke([[x - 7, y], [x + 7, y]], 3.5, {}, true); }
  }
  for (let i = 0; i < 14; i++) {
    const x = 340 + r() * 400, ph = r() * TAU, y = 500 + 240 * Math.sin(f / 21 + ph), a = f / 30 + ph, s = 12;
    for (let k = 0; k < 3; k++) { const b = a + (k * Math.PI) / 3; S.pen([[x - Math.cos(b) * s, y - Math.sin(b) * s], [x + Math.cos(b) * s, y + Math.sin(b) * s]], 1.6, "blue", 80 + i * 3 + k); }
  }
};

// 5 · ELECTRIC CHARGE. A cutaway thundercloud model: ice crystals bounce, and soft pink (positive) and blue
// (negative) charges drift apart into regions. Mike watches. Slow upward tilt.
const s5: ShotFn = (S, f, l, len) => {
  cloudModel(S, f, tw(l, 24, 160, ios), 0.3 + 0.3 * Math.sin(l / 12));
  mike(S, f, { x: 170, y: 1140, s: 0.8, look: [0.6, -0.9], armR: 0.3 + 1.5 * tw(l, 100, 116, outBack), surprise: 0.3 });
  const t = tw(l, 0, len, ios);
  return { fx: 540, fy: 700, z: 0.94, py: 70 + 60 * t };
};

// 6 · A SUDDEN DISCHARGE. In the same model a branching luminous path grows from the negative region to the
// positive one; one brief, controlled flash, then the charges dim. The camera tracks the path.
const s6: ShotFn = (S, f, l, len) => {
  const grow = tw(l, 60, 108, (x) => x * x), flash = pulse(l, 110, 2, 12), fade = tw(l, 112, 170);
  cloudModel(S, f, 1, 0.3 + 0.5 * grow, fade);
  const paths = boltTree([520, 820], [565, 360], 61, 4, 0.2);
  S.fill(CLOUD, {}, { pink: 0.5 * flash, blue: 0.3 * flash });
  bolt(S, paths, grow, (l < 110 ? 0.55 + 0.45 * grow : 1 - 0.75 * fade), false);
  if (flash > 0.05) S.fill(FULL, {}, { pink: 0.4 * flash, blue: 0.3 * flash, yellow: 0.3 * flash });
  mike(S, f, { x: 170, y: 1140, s: 0.8, look: [0.6, -0.6 - 0.4 * grow], surprise: 0.3 + 0.7 * tw(l, 104, 114, outBack), armL: 0.3 + 2.5 * tw(l, 108, 118, outBack) * (1 - tw(l, 150, 170)), armR: 0.3 + 2.5 * tw(l, 108, 118, outBack) * (1 - tw(l, 150, 170)) });
  const tip = paths[0][Math.min(paths[0].length - 1, Math.floor(paths[0].length * grow))], k = tw(l, 40, 120, ios);
  return { fx: 540, fy: 700, z: 0.95 + 0.08 * Math.sin(Math.PI * tw(l, 30, len)), px: -(tip[0] - 540) * 0.25 * k, py: 130 - (tip[1] - 600) * 0.12 * k };
};

// the air: N2 and O2 molecules as dumbbells; `heat` 0..1 at a point makes them jiggle harder and warmer
type Heat = (x: number, y: number) => number;
const molecules = (S: Plate, f: number, seed: number, heat: Heat, x0: number, y0: number, x1: number, y1: number, avoid: (x: number, y: number) => boolean, push: (x: number, y: number) => P = () => [0, 0]) => {
  const r = rng(seed), cols = 7, rows = 12;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const bx = x0 + ((x1 - x0) * (i + 0.2 + 0.6 * r())) / cols, by = y0 + ((y1 - y0) * (j + 0.2 + 0.6 * r())) / rows, ph = r() * TAU, ph2 = r() * TAU, o2 = r() < 0.22;
    if (avoid(bx, by)) continue;
    const h = heat(bx, by), A = 3 + 20 * h, w = 0.06 + 0.42 * h, [px, py] = push(bx, by);
    const x = bx + A * Math.sin(f * w + ph) + px, y = by + A * Math.cos(f * w * 1.3 + ph2) + py, a = ph + f * (0.02 + 0.2 * h), d = 15;
    const p1: P = [x - Math.cos(a) * d, y - Math.sin(a) * d], p2: P = [x + Math.cos(a) * d, y + Math.sin(a) * d];
    if (h > 0.45) { const vx = Math.cos(f * w + ph), vy = -Math.sin(f * w * 1.3 + ph2) * 1.3, vl = Math.hypot(vx, vy) || 1; for (const k of [-1, 1]) S.pen([[x - (vx / vl) * 30 + k * 6 * (vy / vl), y - (vy / vl) * 30 - k * 6 * (vx / vl)], [x - (vx / vl) * 52 + k * 6 * (vy / vl), y - (vy / vl) * 52 - k * 6 * (vx / vl)]], 1.6, "pink", 200 + i + j * 9 + k); }
    const ink: Inks = o2 ? { pink: 0.9, yellow: 0.25 + 0.6 * h } : { blue: 0.9 - 0.35 * h, teal: 0.0, yellow: 0.15 + 0.6 * h, pink: 0.55 * h };
    S.stroke([p1, p2], 9, ink, true);
    for (const p of [p1, p2]) { const c = circ(p[0], p[1], 16, 20); S.fill(c, ink); S.fill(ell(p[0] - 5, p[1] - 6, 5, 3, -0.6, 10), {}, true); }
  }
};
const channelV = (S: Plate, x: number, y0: number, y1: number, w: number, k = 1) => {
  const line: P[] = Array.from({ length: 30 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / 29; return [x + 14 * Math.sin(y / 90) + 6 * Math.sin(y / 31), y] as P; });
  S.fill(ribbon(line, w * 5), { yellow: 0.45 * k, pink: 0.1 * k }, { blue: 0.5 * k, pink: 0.4 * k });
  S.fill(ribbon(line, w * 2.2), { yellow: 0.7 * k }, ["blue", "pink", "teal"]);
  S.fill(ribbon(line, w), { blue: (xx, yy) => 0.85 * clamp(Math.abs(xx - (x + 14 * Math.sin(yy / 90) + 6 * Math.sin(yy / 31))) / (w / 2)) ** 1.8 }, true);
};
const bubble = (S: Plate, x: number, y: number, r: number) => {
  const c = circ(x, y, r, 64); S.fill(c, { blue: 0.12, teal: 0.1 }, true); S.pen(c, 2.4, "blue", 301, true);
  S.stroke(arc(x, y, r * 0.8, r * 0.8, 3.6, 4.4, 10), 6, {}, true);
};

// 7 · AIR HEATS INSTANTLY. A microscopic view: air molecules around a bright channel move faster as the energy
// spreads outward; Mike watches, tiny, from a transparent simulation bubble. Macro push in.
const s7: ShotFn = (S, f, l, len) => {
  S.fill(FULL, { blue: 0.16, yellow: 0.08 });
  const front = 40 + 9 * Math.max(0, l - 36), heatAt: Heat = (x, y) => { const d = Math.abs(x - 540) + 0 * y; return clamp((front - d) / 140) * clamp(1 - d / 700) + 0.08; };
  S.fill(rect(540 - front, -200, front * 2, H + 400), { yellow: 0.22, pink: 0.12 }, false);
  molecules(S, f, 91, heatAt, 20, 230, 1060, 1340, (x) => Math.abs(x - 540) < 70);
  channelV(S, 540, -100, 2000, 70, 1);
  bubble(S, 850, 1150, 130);
  mike(S, f, { x: 850, y: 1150, s: 0.42, look: [-0.8, -0.2], surprise: 0.6 * tw(l, 40, 60), bob: 0.6 });
  return { fx: 540, fy: 780, z: 1 + 0.18 * tw(l, 0, len, ios) };
};

// 8 · THAT IS THUNDER! A single translucent pressure wave expands from the glowing channel through the air,
// bunching the molecules as it passes; Mike gestures at the ring. Pull back to reveal the wave.
const s8: ShotFn = (S, f, l, len) => {
  S.fill(FULL, { blue: 0.16, yellow: 0.08 });
  const C: P = [360, 720], rr = 40 + 7.2 * Math.max(0, l - 24), band = 70;
  const ringD = (x: number, y: number) => Math.hypot(x - C[0], (y - C[1]) * 0.85) - rr;
  S.fill([...ell(C[0], C[1], rr + band, (rr + band) / 0.85, 0, 120), ...ell(C[0], C[1], Math.max(1, rr - band * 0.6), Math.max(1, rr - band * 0.6) / 0.85, 0, 120).reverse()], { blue: (x, y) => 0.36 * Math.exp(-((ringD(x, y) / (band * 0.5)) ** 2)), pink: (x, y) => 0.18 * Math.exp(-((ringD(x, y) / (band * 0.5)) ** 2)) }, false);
  molecules(S, f, 97, (x, y) => 0.15 + 0.3 * Math.exp(-((ringD(x, y) / 90) ** 2)), -200, 140, 1280, 1500, (x, y) => Math.hypot(x - C[0], y - C[1]) < 80, (x, y) => { const d = ringD(x, y), g = -d * Math.exp(-((d / 70) ** 2)) * 0.5, a = Math.atan2(y - C[1], x - C[0]); return [Math.cos(a) * g, Math.sin(a) * g]; });
  S.pen(ell(C[0], C[1], rr, rr / 0.85, 0, 120), 3, "blue", 401, true, 0.8);
  if (rr > 120) S.pen(ell(C[0], C[1], rr - 40, (rr - 40) / 0.85, 0, 120), 1.6, "blue", 402, true, 0.5);
  channelV(S, C[0], C[1] - 170, C[1] + 170, 46, 1);
  const hit = pulse(l, 110, 3, 10);
  mike(S, f, { x: 860, y: 1170, s: 0.86, look: [-0.8, -0.3], armL: 0.3 + 1.7 * tw(l, 30, 44, outBack), surprise: 0.3 + 0.7 * hit, ant: -0.8 * hit * Math.cos((l - 110) / 2.5), squash: -0.08 * hit, joy: l > 150 });
  return { fx: 540, fy: 820, z: 1.32 - 0.3 * tw(l, 0, len, ios) };
};

// 9 · NOT THE SUN'S CORE. A holographic cutaway of the Sun opens on its layers, the brilliant core at the
// centre; Mike points at it. Slow zoom into the cutaway.
const s9: ShotFn = (S, f, l, len) => {
  darkLab(S);
  const r = rng(99); for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * 1300, tw2 = 0.5 + 0.5 * Math.sin(f / 9 + i); S.fill(circ(x, y, 2 + 2.5 * tw2 * r(), 8), { yellow: r() < 0.3 ? 1 : 0 }, true); }
  const cx = 540, cy = 690, R = 320, open = tw(l, 6, 46, ios), a1 = -Math.PI / 2, a0 = a1 - open * Math.PI * 0.55;
  sun(S, cx, cy, R, l * 0.004);
  if (open > 0.01) {
    S.fill(sector(cx, cy, 0, R * 1.0, a0, a1), {}, true);
    S.fill(sector(cx, cy, R * 0.72, R * 0.985, a0, a1), { yellow: 1, pink: (x, y) => 0.55 + 0.45 * clamp((fractal(5, x + l * 0.6, y, 0.03, 0.03, 2) - 0.4) * 3) });
    for (let i = 0; i < 5; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / 5, rr = R * 0.85; S.pen(circ(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 30, 16), 1.4, "pink", 500 + i, true, 0.6); }
    S.fill(sector(cx, cy, R * 0.26, R * 0.72, a0, a1), { yellow: 1, pink: (x, y) => 0.08 + 0.1 * (0.5 + 0.5 * Math.sin(Math.hypot(x - cx, y - cy) / 9 - l / 4)) });
    const core = 1 + 0.08 * Math.sin(l / 6);
    S.fill(sector(cx, cy, 0, R * 0.26 * core, a0, a1), { yellow: 0.6 }, true);
    S.fill(circ(cx, cy, R * 0.14 * core, 40), {}, true);
    S.fill(circ(cx, cy, R * 0.07 * core, 24), {}, true);
    for (const rr of [0.26, 0.72, 0.985]) S.stroke(arc(cx, cy, R * rr, R * rr, a0, a1, 30), 5, { blue: 0.7, pink: 0.5 }, false);
    S.pen([[cx + Math.cos(a0) * R, cy + Math.sin(a0) * R], [cx, cy], [cx + Math.cos(a1) * R, cy + Math.sin(a1) * R]], 2.4, "pink", 530);
    if (l > 50) for (let i = 0; i < 6; i++) sparkle(S, cx + Math.cos(i + l / 14) * 70 + 0, cy + Math.sin(i * 1.7 + l / 12) * 70, 14 * pulse(l, 120, 6, 40), { yellow: 1 });
  }
  mike(S, f, { x: 240, y: 1180, s: 0.85, look: [0.8, -0.8], armR: 0.3 + 2.1 * tw(l, 44, 58, outBack), surprise: 0.6 * pulse(l, 120, 6, 30) });
  return { fx: cx, fy: cy, z: 1 + 0.2 * tw(l, 0, len, ios) };
};

// 10 · NATURE IS INCREDIBLE. In the safe observatory Mike smiles and waves as distant lightning briefly lights
// the clouds; a golden Sun hologram and a lightning icon float in beside him. Gentle dolly out.
const s10: ShotFn = (S, f, l, len) => {
  const fl = pulse(l, 42, 3, 10);
  wall(S, fl * 0.4);
  const win: P[] = [...arc(540, 760, 430, 430, Math.PI, TAU, 40), [970, 1130], [110, 1130]];
  S.within(win, () => { night(S, win, 330, 1130, fl); billows(S, 101, 60, 1040, 560, 3, 200, fl, -l * 0.2); bolt(S, boltTree([760, 520], [700, 900], 104, 2), tw(l, 38, 43, outC), 0.8 * fl);
    for (let i = 0; i < 40; i++) { const r = rng(110 + i); S.fill(circ(140 + r() * 800, 360 + r() * 300, 2 + 2 * r(), 8), { yellow: 0.8 }, true); } });
  S.stroke(win, 30, { teal: 1, blue: 0.55 }, true, true); S.pen(win, 2.4, "blue", 103, true);
  for (const a of [1.25, 1.5, 1.75]) S.stroke([[540, 1130], [540 + Math.cos(a * Math.PI) * 430, 760 + Math.sin(a * Math.PI) * 430]], 14, { teal: 1, blue: 0.6 }, true);
  S.stroke([[100, 1132], [980, 1132]], 34, { teal: 0.8, blue: 0.75 }, true);
  floorBand(S, 1200);
  const sp = tw(l, 60, 84, outBack), bp = tw(l, 72, 96, outBack), fy = Math.sin(l / 18) * 14;
  if (sp > 0.01) sun(S, 210, 1010 + fy, 90 * sp, l * 0.01, false);
  if (bp > 0.01) { const bc: P = [870, 1010 - fy]; S.fill(circ(bc[0], bc[1], 120 * bp, 48), { yellow: 0.25 }, { pink: 0.6, blue: 0.3 }); S.fill(circ(bc[0], bc[1], 88 * bp, 48), { blue: 0.95 }); S.fill(boltIcon(bc[0], bc[1], 62 * bp), {}, true); S.pen(circ(bc[0], bc[1], 88 * bp, 48), 2.4, "blue", 120, true); }
  if (l > 100) for (let i = 0; i < 7; i++) sparkle(S, 540 + Math.cos(i * 0.9 + l / 20) * 330, 1060 + Math.sin(i * 1.3 + l / 16) * 120, 16 * (0.5 + 0.5 * Math.sin(l / 7 + i)), { yellow: 1 });
  const wave = l > 120 ? Math.sin((l - 120) / 4) * 0.35 : 0;
  mike(S, f, { x: 540, y: 1170, look: l < 60 ? [0.4, -0.8] : [0, 0.2], joy: l > 56, armR: 0.3 + 2.4 * tw(l, 116, 128, outBack) + wave, armL: 0.3 + 0.4 * tw(l, 60, 80), surprise: 0.5 * fl });
  return { fx: 540, fy: 900, z: 1.14 - 0.14 * tw(l, 0, len, ios) };
};

// ---------------------------------------------------------------- the frame
const SUB = { highlight: true, accent: INK.yellow, color: "#fff7e6", plate: "rgba(24,22,74,0.8)", font: (px: number) => FONT(px, 700), home: [0.5, 0.72] as [number, number] };
const shot = (i: number, fn: ShotFn) => (ctx: Ctx, local: number, env: Env) => {
  const f = CUTS[i] + local, len = CUTS[i + 1] - CUTS[i];
  const g = new Gfx(ctx, env, f, LITHO);
  ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0); ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  const S = new Plate(), cam = fn(S, f, local, len);
  titleItems(S, ctx, i, local, env);
  print(g, S.items, cam);
  g.paper("paper", 0.22); g.paper("coldpress", 0.16);
  ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  drawSubtitles(ctx, env, f, EVENTS, SUB);
};

const FNS = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];
const AUDIO = narrationAudio({ voice: VOICE, music: filmAudio(lightningScore(), N / FPS), frames: N, musicDb: -7, depthDb: -10 });

export const lightning: Film = {
  meta: { title: "Lightning Is Hotter Than the Sun's Surface!", W, H, fps: FPS, bpm: BPM, durationFrames: N, kind: "explainer",
    captions: toCaptions(EVENTS, FPS), sync: syncMarks(T), poster: 470,
    score: { tempo: BPM, form: "mystery sun lightning times charge discharge heat thunder core finale", grid: true } },
  assets: { images: {} },
  shots: FNS.map((fn, i) => ({ id: `s${i + 1}`, start: CUTS[i], end: CUTS[i + 1], draw: shot(i, fn) })),
  audio: AUDIO,
};
