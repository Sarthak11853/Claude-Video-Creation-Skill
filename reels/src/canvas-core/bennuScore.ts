// THE SCORE for "NASA Found Life's Ingredients on an Asteroid!": a cinematic orchestral space-adventure score at ~105.9
// bpm (a beat = 17 frames at 30 fps; the brief asks 105, which gives no whole-frame beat), 4/4, 19 bars cut to the
// film's ten shots. Celesta, marimba, pizzicato strings, soft synth pads, warm brass and light percussion, as the brief
// asks. No vocals.
// A mysterious celesta in D minor (the asteroid outside the window) -> a curious marimba (meet Bennu) -> rising strings
// over pizzicato (the sample return) -> a discovery chime (December) -> a warm brass swell that lands in F major on
// "phosphorus" -> warm synth and strings (the DNA link) -> a rhythmic marimba (energy chains) -> a mysterious swell
// back in D minor (the ancient parent body) -> a thoughtful celesta (ingredients are not life) -> an uplifting finale.
//
// The motif: THE GRAIN, a rising fourth and a step-wise climb that settles (A4 D5 E5 F5 . E5 D5), first on the celesta,
// last on the flute in F.
//
//   bars  0-1   mystery     celesta over an airy pad
//   bars  2-3   orbit       a curious marimba over pizzicato
//   bars  4-5   mission     rising strings and pizzicato
//   bar   6     december    glockenspiel chimes over a pad
//   bars  7-8   reveal      horn swell, strings, timpani; arrives in F
//   bars  9-10  dna         warm pad and strings, celesta answers
//   bars 11-12  energy      rhythmic marimba and shaker
//   bars 13-14  parent      a low mysterious swell, back in D minor
//   bars 15-16  qualify     a thoughtful celesta over a pad
//   bars 17-18  finale      flute and marimba, horn chords, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["Dm", "Bb"], ["Gm", "A"], ["Dm", "F"], ["Bb", "C"], ["Dm", "Bb"], ["Gm", "A"], ["Bb", "C"],
  ["F", "F"], ["F", "Dm"], ["Bb", "C"], ["F", "C"], ["Bb", "C"], ["F", "C"], ["Dm", "Bb"], ["Gm", "A"], ["Dm", "Bb"], ["Gm", "A"], ["Bb", "C"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], Gm: ["G", "Bb", "D"], A: ["A", "C#", "E"], F: ["F", "A", "C"], C: ["C", "E", "G"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const bennuScore = (): Piece => {
  const celesta = score({ 0: "A5:.5@.38 D6:.5@.4 E6:.5@.4 F6:1@.42 E6:.5@.4 D6:1@.4", 1: "Bb5:.5@.38 D6:.5@.4 G6:1@.42 E6:.5@.42 C#6:.5@.4 A5:1@.4",
    10: "C6:.5@.4 F6:.5@.42 G6:.5@.42 A6:1@.44 G6:.5@.42 E6:1@.42",
    15: "A5:1@.36 D6:.5@.36 E6:.5@.36 F6:1.5@.38 r:.5", 16: "G5:.5@.34 Bb5:.5@.34 D6:1@.36 C#6:1.5@.36 r:.5" }, "melody", 0.42);
  const marMel = score({ 2: "D5:.5@.46 F5:.25@.44 A5:.25@.44 D6:1@.48 C6:.5@.46 A5:.5@.44 F5:1@.44", 3: "Bb4:.5@.46 D5:.25@.44 F5:.25@.46 Bb5:1@.48 G5:.5@.46 E5:.5@.44 C5:1@.44",
    11: "F5:.5@.46 D5:.5@.42 F5:.5@.46 Bb5:.5@.48 C6:.5@.46 G5:.5@.44 E5:.5@.44 G5:.5@.46", 12: "A5:.5@.46 F5:.5@.42 A5:.5@.46 C6:.5@.48 E6:.5@.48 C6:.5@.46 G5:1@.44" }, "melody", 0.44);
  const flute = score({ 4: "D5:1@.4 E5:.5@.4 F5:.5@.42 A5:1@.44 G5:.5@.42 F5:.5@.42", 5: "G5:1@.42 Bb5:.5@.44 A5:.5@.44 E5:1.5@.46 r:.5",
    9: "D5:.5@.4 F5:.5@.42 Bb5:1@.44 C6:.5@.44 G5:.5@.42 E5:1@.42",
    17: "A4:.5@.5 D5:.5@.5 E5:.5@.52 F5:.5@.52 Bb5:1@.54 C6:.5@.54 E6:.5@.54", 18: "F6:1.5@.52 C6:.5@.4 A5:.5@.32 F5:.5@.26 F5:1@.24" }, "melody", 0.5);
  const horn = score({ 6: "r:2 F4:1@.42 G4:1@.46", 7: "A4:1.5@.66 C5:.5@.6 F5:2@.58", 8: "E5:.75@.5 D5:.25@.48 C5:1@.46 A4:2@.42" }, "melody", 0.56);
  const cello = score({ 13: "D4:1.5@.42 F4:.5@.4 Bb3:1.5@.42 D4:.5@.4", 14: "G3:1@.42 Bb3:.5@.42 D4:.5@.4 C#4:1.5@.44 r:.5" }, "melody", 0.44);
  const glock = score({ 1: "r:3 A6:1@.28", 6: "F6:.5@.3 A6:.5@.32 C7:1@.34 r:2", 7: "r:2 C7:.5@.3 A6:.5@.26 F7:1@.32", 18: "r:1 F6:.5@.26 A6:.5@.24 C7:1@.26 r:1" }, "color", 0.32);
  const marimba = score({ ...each([7, 8], (b) => halves(b, (c) => ripple(c, 4, 0.16))), ...each([11, 12], (b) => halves(b, (c) => ripple(c, 3, 0.14))),
    17: halves(17, (c) => ripple(c, 4, 0.2)), 18: "F5:.5@.16 A5:.5@.14 C6:.5@.12 F6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([2, 3, 4, 5, 9, 10, 11, 12, 17], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const strings = score(each([4, 5, 7, 8, 9, 10, 13, 14], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b === 5 ? 0.28 : 0.22}`)), "accomp", 0.34);
  const horns = score({ 8: "[F3 A3 C4]:2@.3 r:2", 17: halves(17, (c) => `[${voice(c, 3).join(" ")}]:2@.28`), 18: "[F2 C3 F3 A3]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 6, 9, 10, 13, 14, 15, 16], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 4, 5, 7, 8, 11, 12], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([13, 14, 15, 16], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.32`)), 17: halves(17, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`), 18: "F1:1@.22 r:3" }, "bass", 0.44);
  const shaker = score(each([11, 12], () => "C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 6: "C5:1 r:3", 9: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 6: "r:2 C3:.5@.22 C3:.5@.24 C3:.5@.26 C3:.5@.28", 7: "F2:1@.34 r:3", 13: "D2:2@.2 r:2" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 2, pan: 0.2, send: 0.5 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 2, pan: -0.1, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: 0.1, send: 0.45 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: 6, pan: -0.05, send: 0.38, opts: { type: "horn", bright: 0.65 } },
    { id: "cello", inst: "bowedSolo", role: "melody", notes: cello, gainDb: 0, pan: -0.05, send: 0.4, opts: { cello: true } },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -12, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.45 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -10, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -16, opts: { cut: 1500, attack: 1.0, release: 2.0, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.25, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -10, send: 0.3 },
  ];
  return {
    title: "NASA Found Life's Ingredients on an Asteroid! (D minor to F major, ~106 bpm)", seed: 3636, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "orbit", bars: 2, mood: "playful", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "mission", bars: 2, mood: "hopeful", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.5] },
      { id: "december", bars: 1, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.5] },
      { id: "reveal", bars: 2, mood: "triumph", key: "F", mode: "major", melody: ["hook"], dyn: [0.88, 0.72] },
      { id: "dna", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "energy", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "parent", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.4] },
      { id: "qualify", bars: 2, mood: "tender", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.3, 0.32] },
      { id: "finale", bars: 2, mood: "triumph", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.52, 0.6], ending: "button" },
    ] },
    parts,
  };
};
