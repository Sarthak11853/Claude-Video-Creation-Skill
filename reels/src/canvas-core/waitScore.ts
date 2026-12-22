// THE SCORE for "The Hidden Physics of Waiting!": a whimsical science-discovery score at ~105.9 bpm (a beat = 17 frames
// at 30 fps; the brief asks 105, which gives no whole-frame beat), 4/4, 19 bars cut to the film's ten shots. Marimba,
// celesta, pizzicato strings, soft woodwinds, a soft synth pad and light percussion, as the brief asks. No vocals.
// A spaced-out celesta in F (waiting has a pattern) -> a curious marimba (sixty days of watching) -> plucked dots (the
// snapshots) -> bright woodwinds (useful spots) -> a sparse celesta with room between notes (personal space) -> a rising
// marimba (two influences) -> a sparkling celesta in D minor (particles) -> the horn swell, the payoff (busier platforms)
// -> a warm flute (better spaces) -> an uplifting finale with a button.
//
// The motif: MIND THE GAP, an F-major arpeggio with a rest between every note (C5 . F5 . A5 . D6), spacing made audible;
// first on the celesta, last closed up into a running flute line in the finale.
//
//   bars  0-1   pattern     the gapped celesta hook, triangle
//   bars  2-3   study       a curious marimba over pizzicato
//   bars  4-5   dots        staccato marimba dots, glockenspiel
//   bars  6-7   attract     bright flute over strings and ripples
//   bar   8     space       two lone celesta notes over a pad
//   bars  9-10  two         a rising marimba, shaker
//   bars 11-12  physics     sparkling celesta in D minor, cello, a timpani roll into
//   bars 13-14  busy        the horn swell (the payoff), shaker
//   bars 15-16  design      a warm flute over strings
//   bars 17-18  finale      flute and marimba, horn chords, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["F", "Dm"], ["A#", "C"], ["F", "Am"], ["A#", "C"], ["F", "A#"], ["Gm", "C"], ["F", "Dm"], ["Gm", "C"], ["A#", "F"], ["Gm", "A"],
  ["Dm", "A#"], ["Gm", "C"], ["Dm", "A"], ["F", "A#"], ["Dm", "C"], ["A#", "F"], ["Gm", "C"], ["F", "A#"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { F: ["F", "A", "C"], Dm: ["D", "F", "A"], "A#": ["A#", "D", "F"], C: ["C", "E", "G"], Am: ["A", "C", "E"], Gm: ["G", "A#", "D"], A: ["A", "C#", "E"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, G: 7, A: 9, "A#": 10 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "A#", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const waitScore = (): Piece => {
  const celesta = score({ 0: "C5:.5@.38 r:.5 F5:.5@.38 r:.5 A5:.5@.4 r:.5 D6:1@.42", 1: "D5:.5@.38 r:.5 F5:.5@.38 r:.5 E5:.5@.4 r:.5 G5:1@.42",
    8: "D6:.5@.36 r:1.5 C6:.5@.36 r:1.5",
    11: "G6:.25@.36 D6:.25@.34 A#5:.25@.34 G5:.25@.34 A#5:.25@.34 D6:.25@.36 G6:.5@.38 E6:.25@.36 C6:.25@.34 G5:.25@.34 E5:.25@.34 G5:.25@.34 C6:.25@.36 E6:.5@.38",
    12: "F6:.25@.36 D6:.25@.34 A5:.25@.34 F5:.25@.34 A5:.25@.34 D6:.25@.36 F6:.5@.38 E6:.5@.38 C#6:.5@.36 A5:1@.36" }, "melody", 0.42);
  const marMel = score({ 2: "F5:.5@.46 A5:.5@.44 C6:.5@.46 A5:.5@.44 E5:.5@.46 A5:.5@.44 C6:1@.48", 3: "D5:.5@.46 F5:.5@.44 A#5:.5@.46 F5:.5@.44 G5:.5@.46 C6:.5@.46 E6:1@.48",
    4: "C6:.25@.46 r:.25 A5:.25@.44 r:.25 F5:.25@.44 r:.25 C5:.25@.44 r:.25 A#5:.25@.46 r:.25 F5:.25@.44 r:.25 D6:1@.46",
    5: "G5:.25@.44 r:.25 A#5:.25@.44 r:.25 D6:.5@.46 G5:.5@.44 E5:.5@.44 G5:.5@.44 C6:1@.46",
    9: "G4:.5@.44 A#4:.5@.44 D5:.5@.46 G5:.5@.48 A4:.5@.46 C#5:.5@.46 E5:.5@.48 A5:.5@.5", 10: "D5:.5@.48 F5:.5@.48 A5:.5@.5 D6:.5@.52 D6:.5@.5 A#5:.5@.48 F5:1@.48" }, "melody", 0.44);
  const flute = score({ 6: "A5:1@.44 C6:.5@.44 F6:.5@.46 D6:1@.44 A5:1@.42", 7: "A#5:1@.44 D6:.5@.44 G6:.5@.46 E6:1.5@.46 r:.5",
    15: "D6:1.5@.4 C6:.5@.38 A5:2@.38", 16: "A#5:1@.38 D6:1@.38 C6:2@.36",
    17: "C5:.5@.5 F5:.5@.5 A5:.5@.52 C6:.5@.52 D6:1@.54 F6:.5@.54 A#6:.5@.54", 18: "A6:1.5@.52 C6:.5@.4 A5:.5@.32 F5:.5@.26 F5:1@.24" }, "melody", 0.5);
  const horn = score({ 12: "r:2 C#4:1@.42 E4:1@.46", 13: "F4:1.5@.66 A4:.5@.6 D5:2@.58", 14: "F5:.75@.5 E5:.25@.48 D5:1@.46 C5:2@.42" }, "melody", 0.56);
  const cello = score({ 11: "G2:1.5@.42 D3:.5@.4 C3:1.5@.42 E3:.5@.4", 12: "D3:1@.42 F3:.5@.42 A3:.5@.4 A2:1.5@.44 r:.5" }, "melody", 0.44);
  const glock = score({ 1: "r:3 C7:1@.28", 5: "r:2 E7:.5@.3 C7:.5@.3 G6:1@.3", 18: "r:1 A6:.5@.26 C7:.5@.24 F7:1@.26 r:1" }, "color", 0.32);
  const marimba = score({ ...each([6, 7, 13, 14], (b) => halves(b, (c) => ripple(c, 4, 0.15))),
    17: halves(17, (c) => ripple(c, 4, 0.2)), 18: "F5:.5@.16 A5:.5@.14 C6:.5@.12 F6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 15, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const strings = score(each([6, 7, 11, 12, 13, 14, 15, 16], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b === 13 ? 0.28 : 0.22}`)), "accomp", 0.34);
  const horns = score({ 14: "r:2 [C4 E4 G4]:2@.3", 17: halves(17, (c) => `[${voice(c, 3).join(" ")}]:2@.28`), 18: "[F2 C3 F3 A3]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 8, 11, 12, 15, 16], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 4, 5, 6, 7, 9, 10, 13, 14], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([8, 11, 12, 15, 16], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.32`)), 17: halves(17, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`), 18: "F2:1@.22 r:3" }, "bass", 0.44);
  const shaker = score(each([9, 10, 13, 14], () => "C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 8: "C5:1 r:3", 13: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 11: "G2:2@.2 r:2", 12: "r:2 A2:.5@.22 A2:.5@.24 A2:.5@.26 A2:.5@.28", 13: "F2:1@.34 r:3" }, "bass", 0.3);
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
    title: "The Hidden Physics of Waiting! (F major, ~106 bpm)", seed: 3939, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "pattern", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["hook"], dyn: [0.34, 0.38] },
      { id: "study", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "dots", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "attract", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.44] },
      { id: "space", bars: 1, mood: "tender", key: "F", mode: "major", melody: ["hook"], dyn: [0.3, 0.32] },
      { id: "two", bars: 2, mood: "hopeful", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.48] },
      { id: "physics", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.38, 0.44] },
      { id: "busy", bars: 2, mood: "triumph", key: "F", mode: "major", melody: ["hook"], dyn: [0.88, 0.72] },
      { id: "design", bars: 2, mood: "tender", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.4] },
      { id: "finale", bars: 2, mood: "triumph", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.52, 0.6], ending: "button" },
    ] },
    parts,
  };
};
