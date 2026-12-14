// THE SCORE for "Mantis Shrimp: Super Vision?": a whimsical orchestral piece, 1800/17 bpm (about 105.9: a beat = 17
// frames exactly; the brief asks about 110), 4/4, 19 bars cut to the film's ten shots. Marimba, pizzicato strings,
// celesta and a soft synth pad as the brief asks, with a flute, a horn, held strings, glockenspiel and a triangle for
// light percussion. No vocals.
// Wonder (celesta over a pad) -> a bouncy marimba for the shrimp -> a calm flute for human eyes -> the marimba climbs
// for the twelve receptors -> a shimmering celesta in B minor for ultraviolet -> a horn line with a C natural (a
// "hidden" colour) for polarized light -> a thoughtful flute for the twist -> a quiet resolve -> a bright finale with a
// button.
//
// The motif: THE SWIVEL, a figure that glances up and back like a stalked eye (F# A D · B F# D), first on the
// celesta, then the marimba, and high on the flute at the end.
//
//   bars  0-1   wonder     celesta sparkles over a soft pad
//   bars  2-3   meet       the marimba skips over a pizzicato pulse
//   bars  4-5   humans     the flute over a gentle marimba ripple
//   bars  6-7   twelve     the marimba climbs, pizzicato and bass
//   bars  8-9   uv         celesta shimmer in B minor over pad and strings
//   bars 10-11  polar      a warm horn line, marimba ripple
//   bars 12-13  twist      a thoughtful flute over held strings
//   bars 14-15  system     a quiet flute rise over the pad
//   bars 16-18  finale     the flute sings the motif high, horn chords, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;
const BAR: [string, string][] = [["D", "Bm"], ["Em", "A"], ["D", "F#m"], ["G", "F#m"], ["Bm", "G"], ["Em", "A"], ["D", "G"], ["Em", "A"], ["Bm", "G"], ["Em", "F#"],
  ["G", "D"], ["C", "A"], ["Bm", "Em"], ["G", "F#"], ["Em", "Bm"], ["G", "A"], ["D", "Bm"], ["Em", "A"], ["D", "D"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { D: ["D", "F#", "A"], Bm: ["B", "D", "F#"], G: ["G", "B", "D"], A: ["A", "C#", "E"], "F#m": ["F#", "A", "C#"], Em: ["E", "G", "B"], "F#": ["F#", "A#", "C#"], C: ["C", "E", "G"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, "F#": 6, G: 7, A: 9, "A#": 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "A#"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v}`; };

export const mantisScore = (): Piece => {
  const celesta = score({ 0: "F#4:.75@.4 G4:.25@.38 A4:.5@.42 D5:.5@.44 C#5:.25@.4 B4:.75@.4 A4:.5@.38 F#4:.5@.36", 1: "G4:.75@.4 A4:.25@.38 B4:.5@.42 D5:.5@.44 C#5:.25@.4 E5:.75@.42 D5:.5@.38 C#5:.5@.36",
    8: "B4:.75@.4 C#5:.25@.38 D5:.5@.42 F#5:.5@.44 G5:.75@.42 F#5:.25@.4 D5:1@.38", 9: "E5:.75@.4 F#5:.25@.38 G5:.5@.42 E5:.5@.4 C#5:.75@.4 A#4:.25@.38 C#5:1@.4" }, "melody", 0.42);
  const marMel = score({ 2: "D5:.75@.46 E5:.25@.44 F#5:.5@.46 A5:.5@.48 C#6:.75@.48 B5:.25@.46 A5:1@.44", 3: "B5:.75@.46 A5:.25@.44 G5:.5@.44 B5:.5@.46 A5:.75@.46 B5:.25@.46 C#6:1@.48",
    6: "A5:.75@.46 B5:.25@.46 A5:.5@.46 F#5:.5@.44 G5:.75@.46 A5:.25@.46 B5:1@.48", 7: "B5:.75@.48 C#6:.25@.48 D6:.5@.5 B5:.5@.48 C#6:.75@.5 D6:.25@.5 E6:1@.52" }, "melody", 0.48);
  const horn = score({ 10: "B4:.75@.44 C5:.25@.44 D5:1@.46 E5:.5@.44 F#5:.5@.46 D5:1@.44", 11: "E5:.75@.46 D5:.25@.46 C5:1@.44 C#5:.5@.46 D5:.5@.48 E5:1@.5" }, "melody", 0.5);
  const flute = score({ 4: "D5:.75@.4 C#5:.25@.4 B4:.5@.4 D5:.5@.42 B4:.75@.4 A4:.25@.4 G4:1@.4", 5: "G4:.75@.4 A4:.25@.4 B4:.5@.42 E5:.5@.42 C#5:.75@.42 D5:.25@.42 E5:1@.44",
    12: "F#5:1.5@.4 E5:.5@.38 D5:1@.38 B4:1@.4", 13: "D5:1@.38 C#5:.5@.36 B4:.5@.4 A#4:1.5@.4 r:.5",
    14: "B4:1.5@.36 C#5:.5@.36 D5:1@.36 F#5:1@.34", 15: "G5:1@.36 F#5:.5@.38 G5:.5@.4 A5:1@.4 C#6:1@.42",
    16: "A5:.75@.56 B5:.25@.56 D6:.5@.58 F#5:.5@.56 B5:.75@.58 C#6:.25@.58 D6:1@.58", 17: "B5:.75@.58 C#6:.25@.58 D6:.5@.6 G5:.5@.58 C#6:.75@.6 D6:.25@.6 E6:.5@.62 A6:.5@.64", 18: "D6:1@.34 A5:.5@.28 F#5:.5@.26 D5:1@.24 r:1" }, "melody", 0.48);
  const marimba = score({ ...each([4, 5, 10, 11], (b) => halves(b, (c) => ripple(c, 3, 0.2))), 16: halves(16, (c) => ripple(c, 4, 0.24)), 17: halves(17, (c) => ripple(c, 4, 0.26)), 18: "D5:.5@.14 F#5:.5@.14 A5:.5@.12 D6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([2, 3, 6, 7, 9, 15, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.75 r:.25 ${TONES[c][2]}3:.5 ${low(TONES[c][0], 3)}:.5`)), "bass", 0.42);
  const strings = score({ ...each([8, 9, 12, 13], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.22`)) }, "accomp", 0.34);
  const horns = score({ 16: halves(16, (c) => `[${voice(c, 3).join(" ")}]:2@.3`), 17: halves(17, (c) => `[${voice(c, 3).join(" ")}]:2@.32`), 18: "[D3 A3 D4 F#4]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 8, 9, 14, 15], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 6, 7, 10, 11], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)),
    ...each([16, 17], (b) => halves(b, (c) => `r:.5 ${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:.5@.4`)), 18: "D2:1@.2 r:3" }, "bass", 0.44);
  const glock = score({ 0: "r:3 A6:1", 3: "r:3 F#6:1@.3", 7: "r:3 E6:1@.3", 17: "r:3 A6:1@.3" }, "color", 0.3);
  const tri = score({ 0: "C5:1 r:3", 2: "C5:1 r:3", 6: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 2, pan: 0.2, send: 0.5 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 6, pan: -0.1, send: 0.3 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: -1, pan: -0.05, send: 0.38, opts: { type: "horn", bright: 0.65 } },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: 0.1, send: 0.45 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -12, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.45 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -10, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -17, opts: { cut: 1100, attack: 0.9, release: 1.8, spread: 0.8 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -12, pan: 0.3, send: 0.45 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Super Vision (D major, 105.9 bpm)", seed: 2828, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "wonder", bars: 2, mood: "curious", key: "D", mode: "major", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "meet", bars: 2, mood: "playful", key: "D", mode: "major", melody: ["hook"], dyn: [0.42, 0.46] },
      { id: "humans", bars: 2, mood: "tender", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "twelve", bars: 2, mood: "playful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.46, 0.5] },
      { id: "uv", bars: 2, mood: "curious", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "polar", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["hook"], dyn: [0.46, 0.5] },
      { id: "twist", bars: 2, mood: "tender", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "system", bars: 2, mood: "tender", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.4] },
      { id: "finale", bars: 3, mood: "triumph", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
