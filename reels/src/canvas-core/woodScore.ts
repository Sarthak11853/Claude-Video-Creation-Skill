// THE SCORE for "Scientists Made Transparent Wood!": a whimsical science-discovery cue at ~105.9 bpm (a beat = 17 frames
// at 30 fps; the brief asks 105, which gives no whole-frame beat), 4/4, 19 bars under the film's ten shots (the last beat
// of the film is the button's ring). Celesta, marimba, a playful woodwind, pizzicato strings, a gentle synth pad and light
// percussion, as the brief asks; no vocals. G minor (with its raised seventh, F#) for the mystery, G dorian for
// curiosity, opening into G major from the wood's tiny cells onward.
// A celesta question over a harp drone (transparent wood?) -> a curious marimba (a Swedish lab) -> a hopping woodwind
// (tiny cells) -> a turning marimba line (the chemistry) -> strings rising step by step (it shrinks as it dries) -> a
// bright celesta (light gets through) -> the motif turned major with timpani (strong for its weight) -> a bouncing marimba
// (it bends) -> warm strings (future materials?) -> the uplifting finale with a button.
//
// The motif: GRAIN TO GLASS, a climb to the minor third, a lean on the second and a fall to the leading tone
// (D5 G5 Bb5 A5 F#5): a question. Major at the reveal (B natural): the answer.
//
//   bars  0-1   mystery    the motif on celesta over a harp drone and a pad, glockenspiel chime
//   bars  2-3   lab        a curious marimba (dorian) over ripples
//   bars  4-5   cells      a hopping woodwind tune, pizzicato, shaker
//   bars  6-7   chemistry  a turning marimba line over pizzicato
//   bars  8-9   drying     strings climbing step by step
//   bars 10-11  light      bright celesta, glockenspiel, timpani roll into...
//   bars 12-13  strong     the motif in G major, strings, timpani hit
//   bar  14     flex       a bouncing marimba
//   bars 15-16  future     a warm string line over pizzicato and pad
//   bars 17-18  finale     C - D - G: celesta high, strings, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["Gm", "D"], ["Eb", "D"], ["Gm", "C"], ["Gm", "F"], ["G", "C"], ["D", "G"], ["Em", "C"], ["Am", "D"], ["G", "Bm"], ["C", "D"],
  ["G", "Em"], ["C", "D"], ["C", "D"], ["G", "Em"], ["G", "G"], ["Em", "C"], ["Am", "D"], ["C", "D"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { G: ["G", "B", "D"], Gm: ["G", "Bb", "D"], D: ["D", "F#", "A"], Eb: ["Eb", "G", "Bb"], C: ["C", "E", "G"], F: ["F", "A", "C"],
  Em: ["E", "G", "B"], Am: ["A", "C", "E"], Bm: ["B", "D", "F#"] };
const PC: Record<string, number> = { C: 0, D: 2, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G", "Bb"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v}`; };

export const woodScore = (): Piece => {
  const celesta = score({ 0: "D5:1@.34 G5:.5@.34 Bb5:.5@.36 A5:1.5@.36 F#5:.5@.34", 1: "G5:1@.36 Bb5:.5@.36 G5:.5@.34 F#5:1.5@.34 r:.5",
    10: "B5:1@.46 D6:.75@.48 G6:.25@.5 G6:1@.48 E6:.5@.46 B5:.5@.46", 11: "C6:1@.46 E6:.75@.46 G6:.25@.48 F#6:1.5@.5 r:.5",
    12: "E5:1@.5 G5:.5@.5 C6:.5@.52 A5:1.5@.54 F#5:.5@.52", 13: "G5:1@.56 B5:.5@.54 D6:.5@.54 E6:1.5@.52 r:.5",
    17: "E6:.5@.5 G6:.5@.52 C6:.5@.5 E6:.5@.52 F#6:.5@.54 A6:.5@.54 D6:.5@.52 F#6:.5@.54", 18: "G6:2@.48 D6:.5@.38 G6:1.5@.3" }, "melody", 0.46);
  const marMel = score({ 2: "G5:.75@.44 A5:.25@.42 Bb5:.5@.44 D6:.5@.46 E6:.75@.46 D6:.25@.44 C6:1@.44", 3: "Bb5:.75@.44 A5:.25@.42 G5:.5@.42 D5:.5@.42 F5:.75@.44 E5:.25@.42 C5:.5@.42 A4:.5@.42",
    6: "E5:1.5@.42 G5:.25@.42 A5:.25@.42 C6:1.5@.44 B5:.25@.42 A5:.25@.42", 7: "A5:1.5@.42 B5:.25@.42 C6:.25@.42 D6:1.5@.44 C6:.25@.42 A5:.25@.42",
    14: "G5:.25@.44 r:.25 D5:.25@.42 r:.25 G5:.25@.44 B5:.75@.46 D6:.25@.44 r:.25 B5:.25@.42 r:.25 D5:.25@.44 G5:.75@.46" }, "melody", 0.44);
  const wind = score({ 4: "B5:.5@.44 r:.5 G5:.25@.42 A5:.25@.42 B5:.5@.44 C6:.5@.44 r:.5 E6:.5@.46 G6:.5@.46", 5: "F#6:.5@.46 E6:.25@.44 D6:.25@.44 A5:.5@.44 r:.5 B5:.5@.44 D6:.5@.44 G5:1@.44" }, "melody", 0.42);
  const violin = score({ 8: "B4:2@.4 D5:1@.42 F#5:1@.44", 9: "E5:1@.44 G5:1@.46 F#5:1@.48 A5:1@.5", 12: "E5:1@.5 G5:1@.52 F#5:1@.54 A5:1@.56", 13: "B5:2@.58 G5:2@.5",
    15: "G5:1.5@.42 F#5:.5@.4 E5:1@.4 G5:1@.4", 16: "A5:1.5@.42 G5:.5@.4 F#5:1.5@.4 r:.5", 17: "C5:2@.5 D5:2@.52", 18: "B4:2@.48 r:2" }, "melody", 0.44);
  const glock = score({ 0: "r:2 D7:.5@.24 G6:.5@.22 r:1", 10: "r:3 D7:1@.26", 12: "r:2 G7:1@.26 r:1", 18: "r:1 D7:.5@.24 G7:.5@.24 B7:1@.26 r:1" }, "color", 0.32);
  const drone = score(each([0, 1], () => "G2:1@.3 D3:1@.26 G3:1@.26 D3:1@.28"), "accomp", 0.3);
  const marimba = score(each([2, 3, 6, 7, 10, 11], (b) => halves(b, (c) => ripple(c, 4, 0.14))), "accomp", 0.34);
  const pizz = score(each([4, 5, 6, 7, 10, 11, 14, 15, 16], (b) => halves(b, (c) => { const [r0, t0, f0] = voice(c, 3); return `${r0}:.75 r:.25 ${f0}:.25 r:.25 ${t0}:.5`; })), "bass", 0.4);
  const strings = score(each([8, 9, 12, 13, 17], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 17 ? 0.3 : b >= 12 ? 0.28 : 0.22}`)), "accomp", 0.34);
  const pad = score({ ...each([0, 1, 2, 3, 15, 16], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 18: "[G3 D4 B4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([0, 1, 2, 3], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 18: "G1:1@.24 r:3" }, "bass", 0.44);
  const shaker = score(each([4, 5, 6, 7, 14, 17], () => "C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.5@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 10: "C5:1 r:3", 12: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 11: "r:2 D2:.5@.2 D2:.5@.22 D2:.5@.25 D2:.5@.28", 12: "C2:1@.36 r:3", 13: "G2:1@.3 r:3", 17: "r:2 D2:.5@.24 D2:.5@.26 D2:.5@.28 D2:.5@.3", 18: "G2:1@.32 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 4, pan: 0.12, send: 0.5 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 5, pan: -0.1, send: 0.3 },
    { id: "wind", inst: "woodwind", role: "melody", notes: wind, gainDb: 0, pan: 0.05, send: 0.42 },
    { id: "violin", inst: "strings", role: "melody", notes: violin, gainDb: -1, pan: -0.12, send: 0.42 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "drone", inst: "harp", role: "accomp", notes: drone, gainDb: -8, pan: -0.25, send: 0.5 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -14, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -15, opts: { cut: 1500, attack: 1.0, release: 2.0, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.25, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -12, send: 0.3 },
  ];
  return {
    title: "Scientists Made Transparent Wood! (G minor to G major, ~106 bpm)", seed: 4444, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "tension", key: "G", mode: "harmonicMinor", melody: ["hook"], dyn: [0.26, 0.32] },
      { id: "lab", bars: 2, mood: "curious", key: "G", mode: "dorian", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "cells", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["hook"], dyn: [0.44, 0.46] },
      { id: "chemistry", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "drying", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.48] },
      { id: "light", bars: 2, mood: "awe", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.48, 0.5] },
      { id: "strong", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.56, 0.52] },
      { id: "flex", bars: 1, mood: "playful", key: "G", mode: "major", melody: ["hook"], dyn: [0.44, 0.44] },
      { id: "future", bars: 2, mood: "tender", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "finale", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.58, 0.54], ending: "button" },
    ] },
    parts,
  };
};
