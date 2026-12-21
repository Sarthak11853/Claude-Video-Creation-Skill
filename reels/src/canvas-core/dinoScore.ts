// THE SCORE for "Dinosaurs Found Holding Hands After 200 Million Years?!": a cinematic prehistoric-discovery score at
// ~105.9 bpm (a beat = 17 frames at 30 fps; the brief asks 105, which gives no whole-frame beat), 4/4, 19 bars cut to
// the film's ten shots. Celesta, marimba, pizzicato strings, warm woodwinds and soft orchestral percussion, as the brief
// asks. No vocals.
// A mysterious celesta in E minor (the entwined fossils) -> a curious marimba (the clay pit at Frick) -> playful woodwinds
// in G (meet Plateosaurus) -> low suspense strings (the mud trap) -> a gentle celesta (Romeo and Juliet) -> discovery
// percussion and marimba (thirty small reptiles) -> a bright chime (two new species) -> airy flute and strings (flying
// reptiles) -> a warm horn swell, the payoff (a lost Triassic world) -> an uplifting finale with a button.
//
// The motif: THE FOSSIL, a rising E-minor arpeggio that reaches up and settles (E5 G5 B5 E6 . G6 E6), first on the
// celesta, last as G-major woodwinds in the finale.
//
//   bars  0-1   mystery     celesta over an airy pad
//   bars  2-3   frick       a curious marimba over pizzicato
//   bars  4-5   plateo      playful flute and marimba ripples, in G
//   bars  6-7   mud         low cello and strings, a timpani thud
//   bars  8-9   romeo       a gentle celesta over a pad
//   bars 10-11  reptiles    rhythmic marimba and shaker
//   bar  12     species     glockenspiel chimes
//   bars 13-14  pterosaurs  airy flute over strings, a timpani roll into
//   bars 15-16  wonder      the horn swell (the payoff)
//   bars 17-18  finale      flute and marimba, horn chords, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["Em", "C"], ["Am", "B"], ["Em", "G"], ["C", "D"], ["G", "C"], ["Am", "D"], ["Em", "C"], ["Am", "B"], ["G", "Em"], ["C", "D"],
  ["Em", "C"], ["G", "D"], ["C", "D"], ["G", "D"], ["Em", "C"], ["C", "G"], ["Am", "D"], ["G", "C"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Em: ["E", "G", "B"], C: ["C", "E", "G"], Am: ["A", "C", "E"], B: ["B", "D#", "F#"], G: ["G", "B", "D"], D: ["D", "F#", "A"] };
const PC: Record<string, number> = { C: 0, D: 2, "D#": 3, E: 4, "F#": 6, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const dinoScore = (): Piece => {
  const celesta = score({ 0: "E5:.5@.38 G5:.5@.4 B5:.5@.4 E6:.5@.42 E6:.5@.4 G6:.5@.42 E6:1@.4", 1: "C6:.5@.38 A5:.5@.38 E6:1@.42 D#6:.5@.42 F#6:.5@.4 B5:1@.4",
    8: "B5:.5@.36 D6:.5@.36 G6:1@.38 G6:.5@.36 E6:.5@.36 B5:1@.36", 9: "C6:.5@.36 E6:.5@.36 G6:1@.38 F#6:1@.38 A5:1@.34" }, "melody", 0.42);
  const marMel = score({ 2: "E5:.5@.46 G5:.25@.44 B5:.25@.44 E6:1@.48 D6:.5@.46 B5:.5@.44 G5:1@.44", 3: "C5:.5@.46 E5:.25@.44 G5:.25@.46 C6:1@.48 A5:.5@.46 F#5:.5@.44 D5:1@.44",
    10: "E5:.5@.46 G5:.5@.42 B5:.5@.46 E6:.5@.48 C6:.5@.46 G5:.5@.44 E5:.5@.44 G5:.5@.46", 11: "G5:.5@.46 D5:.5@.42 G5:.5@.46 B5:.5@.48 D6:.5@.48 A5:.5@.46 F#5:1@.44" }, "melody", 0.44);
  const flute = score({ 4: "G5:.5@.42 B5:.25@.4 D6:.25@.42 G6:1@.46 E6:.5@.44 C6:.5@.42 G5:1@.42", 5: "A5:.5@.42 C6:.5@.42 E6:1@.44 F#6:.5@.44 D6:.5@.42 A5:1@.42",
    13: "D6:1@.44 B5:.5@.42 G5:.5@.42 A5:1@.44 F#5:1@.42", 14: "G5:1@.44 B5:.5@.44 E6:.5@.46 E6:1.5@.46 r:.5",
    17: "G4:.5@.5 B4:.5@.5 D5:.5@.52 G5:.5@.52 C6:1@.54 E6:.5@.54 G6:.5@.54", 18: "G6:1.5@.52 D6:.5@.4 B5:.5@.32 G5:.5@.26 G5:1@.24" }, "melody", 0.5);
  const horn = score({ 14: "r:2 C4:1@.42 D4:1@.46", 15: "E4:1.5@.66 G4:.5@.6 D5:2@.58", 16: "C5:.75@.5 B4:.25@.48 A4:1@.46 F#4:2@.42" }, "melody", 0.56);
  const cello = score({ 6: "E3:1.5@.42 G3:.5@.4 C3:1.5@.42 E3:.5@.4", 7: "A2:1@.42 C3:.5@.42 E3:.5@.4 D#3:1.5@.44 r:.5" }, "melody", 0.44);
  const glock = score({ 1: "r:3 B6:1@.28", 12: "C6:.5@.32 E6:.5@.34 G6:1@.36 F#6:.5@.34 A6:.5@.34 D7:1@.32", 18: "r:1 G6:.5@.26 B6:.5@.24 D7:1@.26 r:1" }, "color", 0.32);
  const marimba = score({ ...each([4, 5, 12], (b) => halves(b, (c) => ripple(c, 4, 0.16))), ...each([15, 16], (b) => halves(b, (c) => ripple(c, 4, 0.14))),
    17: halves(17, (c) => ripple(c, 4, 0.2)), 18: "G5:.5@.16 B5:.5@.14 D6:.5@.12 G6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([2, 3, 4, 5, 8, 9, 10, 11, 13, 14, 17], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const strings = score(each([6, 7, 13, 14, 15, 16], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b === 15 ? 0.28 : 0.22}`)), "accomp", 0.34);
  const horns = score({ 16: "[A3 C4 E4]:2@.3 r:2", 17: halves(17, (c) => `[${voice(c, 3).join(" ")}]:2@.28`), 18: "[G2 D3 G3 B3]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 6, 7, 8, 9, 12, 13, 14], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 4, 5, 10, 11, 15, 16], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([6, 7, 8, 9], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.32`)), 17: halves(17, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`), 18: "G1:1@.22 r:3" }, "bass", 0.44);
  const shaker = score(each([10, 11], () => "C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 8: "C5:1 r:3", 12: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 6: "E2:2@.22 r:2", 14: "r:2 G2:.5@.22 G2:.5@.24 G2:.5@.26 G2:.5@.28", 15: "C2:1@.34 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 5, pan: 0.2, send: 0.5 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 5, pan: -0.1, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: 0.1, send: 0.45 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: 6, pan: -0.05, send: 0.38, opts: { type: "horn", bright: 0.65 } },
    { id: "cello", inst: "bowedSolo", role: "melody", notes: cello, gainDb: 0, pan: -0.05, send: 0.4, opts: { cello: true } },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -15, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.45 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -10, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -16, opts: { cut: 1500, attack: 1.0, release: 2.0, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.25, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -10, send: 0.3 },
  ];
  return {
    title: "Dinosaurs Found Holding Hands After 200 Million Years?! (E minor to G major, ~106 bpm)", seed: 3737, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "frick", bars: 2, mood: "playful", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "plateo", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.46] },
      { id: "mud", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.4] },
      { id: "romeo", bars: 2, mood: "tender", key: "G", mode: "major", melody: ["hook"], dyn: [0.3, 0.32] },
      { id: "reptiles", bars: 2, mood: "playful", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "species", bars: 1, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.48] },
      { id: "pterosaurs", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.5] },
      { id: "wonder", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["hook"], dyn: [0.88, 0.72] },
      { id: "finale", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.52, 0.6], ending: "button" },
    ] },
    parts,
  };
};
