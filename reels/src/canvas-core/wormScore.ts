// THE SCORE for "The Worm That Deletes 61% of Its Own DNA!": a playful cinematic science-lab score at ~105.9 bpm (a beat
// = 17 frames at 30 fps; the brief asks 106, which gives no whole-frame beat), 4/4, 19 bars cut to the film's ten
// shots. Pizzicato strings, celesta, marimba, flute, soft synth pads and light percussion as the brief asks, with a
// soft horn swell for the reveal and a cello for the open question. No vocals.
// A mysterious celesta in E minor (the hologram helix) -> a playful marimba (the microscope) -> a curious flute over
// pizzicato (the instruction book) -> a ticking marimba (the egg) -> a horn and string swell that lands in G major on
// "sixty-one percent" -> a bright celesta bell motif (two cells keep it) -> rhythmic flute (repeats) -> ascending chimes
// (seven becomes fourteen) -> a thoughtful cello back in E minor (why?) -> a joyful finale with a button.
//
// The motif: THE SNIP, a fall and a lift (B5 G5 E5 . G5 C6), first on the celesta, last on the flute in G.
//
//   bars  0-1   mystery    celesta over an airy pad
//   bars  2-3   microscope a playful marimba over pizzicato
//   bars  4-5   book       a curious flute over pizzicato
//   bars  6-7   egg        a ticking marimba
//   bars  8-9   reveal     horn swell, strings, timpani; arrives in G
//   bars 10-11  keep       a bright celesta bell motif
//   bars 12-13  repeats    rhythmic flute over pizzicato
//   bar  14     chromo     ascending chimes
//   bars 15-16  mystery2   a thoughtful cello over a pad
//   bars 17-18  finale     flute and marimba, horn chords, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["Em", "C"], ["Am", "B"], ["Em", "G"], ["C", "D"], ["Em", "Bm"], ["C", "B"], ["Em", "C"], ["Am", "B"], ["C", "D"],
  ["G", "G"], ["G", "Em"], ["C", "D"], ["G", "D"], ["C", "D"], ["G", "D"], ["Em", "C"], ["Am", "B"], ["C", "D"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Em: ["E", "G", "B"], C: ["C", "E", "G"], Am: ["A", "C", "E"], B: ["B", "D#", "F#"], G: ["G", "B", "D"], D: ["D", "F#", "A"], Bm: ["B", "D", "F#"] };
const PC: Record<string, number> = { C: 0, D: 2, "D#": 3, E: 4, "F#": 6, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const wormScore = (): Piece => {
  const celesta = score({ 0: "B5:1@.4 G5:.5@.38 E5:.5@.38 G5:1@.4 C6:1@.42", 1: "A5:.5@.4 C6:.5@.4 E6:1@.42 D#6:1.5@.42 r:.5",
    10: "D6:.5@.42 B5:.5@.4 G5:.5@.4 B5:.5@.42 D6:1@.44 E6:1@.44", 11: "C6:1@.42 E6:.5@.42 G6:.5@.44 F#6:1.5@.44 r:.5" }, "melody", 0.42);
  const marMel = score({ 2: "E5:.5@.46 G5:.25@.44 B5:.25@.44 E6:1@.48 D6:.5@.46 B5:.5@.44 G5:1@.44", 3: "C5:.5@.46 E5:.25@.44 G5:.25@.46 C6:1@.48 A5:.5@.46 F#5:.5@.44 D5:1@.44",
    6: "E5:.5@.42 B4:.5@.4 G5:.5@.42 B4:.5@.4 E5:.5@.42 C5:.5@.4 G5:1@.44", 7: "A4:.5@.42 C5:.5@.42 E5:1@.44 D#5:.5@.42 F#5:.5@.42 B5:1@.44" }, "melody", 0.44);
  const flute = score({ 4: "E5:.5@.42 G5:.5@.42 B5:1@.44 A5:.5@.42 F#5:.5@.42 D5:1@.42", 5: "E5:1@.42 G5:.5@.42 E5:.5@.4 D#5:1.5@.44 r:.5",
    12: "G5:.5@.46 G5:.25@.42 A5:.25@.44 B5:.5@.46 G5:.5@.44 F#5:.5@.44 A5:.5@.46 D5:1@.44", 13: "E5:.5@.46 E5:.25@.42 F#5:.25@.44 G5:.5@.46 E5:.5@.44 D5:.5@.44 F#5:.5@.46 A5:1@.46",
    17: "E5:.5@.5 G5:.5@.5 C6:1@.52 D6:.5@.52 F#6:.5@.52 A6:1@.52", 18: "B6:1.5@.5 G6:.5@.4 D6:.5@.32 B5:.5@.26 G5:1@.24" }, "melody", 0.5);
  const horn = score({ 8: "C4:.75@.5 E4:.25@.5 G4:1@.52 D4:.75@.54 F#4:.25@.56 A4:1@.58", 9: "D5:1.5@.66 B4:.5@.54 G4:2@.46" }, "melody", 0.56);
  const cello = score({ 15: "E4:1.5@.42 G4:.5@.4 C4:1.5@.42 E4:.5@.4", 16: "A3:1@.42 C4:.5@.42 E4:.5@.4 D#4:1.5@.44 r:.5" }, "melody", 0.44);
  const glock = score({ 1: "r:3 B6:1@.3", 3: "r:3 D7:1@.28", 9: "r:2 B6:.5@.3 G6:.5@.26 D7:1@.32", 14: "G5:.5@.26 B5:.5@.28 D6:.5@.3 G6:.5@.32 F#6:.5@.32 A6:.5@.34 D7:1@.36" }, "color", 0.32);
  const marimba = score({ ...each([8, 9], (b) => halves(b, (c) => ripple(c, 4, 0.16))), 14: halves(14, (c) => ripple(c, 4, 0.16)),
    17: halves(17, (c) => ripple(c, 4, 0.2)), 18: "G5:.5@.16 B5:.5@.14 D6:.5@.12 G6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([2, 3, 4, 5, 10, 11, 12, 13, 17], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const strings = score(each([5, 8, 9, 10, 11, 15, 16], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.22`)), "accomp", 0.34);
  const horns = score({ 9: "[G3 B3 D4]:2@.32 r:2", 17: halves(17, (c) => `[${voice(c, 3).join(" ")}]:2@.28`), 18: "[G2 D3 G3 B3]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 6, 7, 14, 15, 16], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 6, 7, 8, 9, 12, 13, 14], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([15, 16], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.32`)), 17: halves(17, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`), 18: "G1:1@.22 r:3" }, "bass", 0.44);
  const tick = score(each([6, 7], () => "C5:.5@.3 C5:.5@.2 C5:.5@.26 C5:.5@.2 C5:.5@.3 C5:.5@.2 C5:.5@.26 C5:.5@.2"), "drum", 0.24);
  const shaker = score(each([12, 13], () => "C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 8: "C5:1 r:3", 10: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 8: "r:2 C3:.5@.22 C3:.5@.24 C3:.5@.26 C3:.5@.28", 9: "G2:1@.34 r:3" }, "bass", 0.3);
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
    { id: "tick", inst: "hat", role: "drum", notes: tick, gainDb: -24, pan: -0.25, send: 0.2 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.25, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -10, send: 0.3 },
  ];
  return {
    title: "The Worm That Deletes 61% of Its Own DNA! (E minor to G major, ~106 bpm)", seed: 3535, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "microscope", bars: 2, mood: "playful", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "book", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "egg", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "reveal", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["hook"], dyn: [0.88, 0.72] },
      { id: "keep", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["hook"], dyn: [0.38, 0.4] },
      { id: "repeats", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "chromo", bars: 1, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.46] },
      { id: "mystery2", bars: 2, mood: "tender", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.32] },
      { id: "finale", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.52, 0.6], ending: "button" },
    ] },
    parts,
  };
};
