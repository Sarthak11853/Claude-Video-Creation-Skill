// THE SCORE for "Scientists Discovered a Mammal Lighter Than a Coin!": a whimsical nature-discovery score at ~105.9 bpm
// (a beat = 17 frames at 30 fps; the brief asks 105, which gives no whole-frame beat), 4/4, 19 bars cut to the film's ten
// shots. Marimba, celesta, pizzicato strings, soft woodwinds and light percussion, as the brief asks. No vocals.
// A tiptoeing celesta in D (lighter than a coin) -> a curious marimba (meet the shrew) -> plucked steps (the grams) ->
// airy flute over strings (the San Juan Mountains) -> a mysterious celesta in B minor (the 2012 skull) -> a rising
// marimba and glockenspiel (scans and DNA) -> a soft cello (only nine found) -> the horn swell, the payoff (the first
// since 1938) -> a thoughtful flute (more to learn) -> an uplifting finale with a button.
//
// The motif: TINY STEPS, a quick tiptoe up the D-major triad that hops to the octave and peeks back (D5 E5 F#5 A5 D6 .
// B5 F#5 D6), first on the celesta, last as the finale's flute line.
//
//   bars  0-1   tiny        celesta hook, triangle
//   bars  2-3   meet        a curious marimba over pizzicato
//   bar   4     grams       plucked marimba steps
//   bars  5-6   mountains   airy flute over pizzicato and ripples
//   bars  7-8   clue        a mysterious celesta in B minor over a pad
//   bars  9-10  scans       rising marimba, shaker, glockenspiel
//   bars 11-12  nine        soft cello and strings, a timpani roll into
//   bars 13-14  first       the horn swell (the payoff)
//   bars 15-16  more        a thoughtful flute over strings
//   bars 17-18  finale      flute and marimba, horn chords, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["D", "Bm"], ["G", "A"], ["D", "G"], ["Em", "A"], ["D", "A"], ["G", "D"], ["Em", "A"], ["Bm", "G"], ["Em", "F#"], ["Bm", "G"],
  ["D", "A"], ["Bm", "G"], ["Em", "F#"], ["D", "G"], ["Bm", "A"], ["G", "D"], ["Em", "A"], ["D", "G"], ["D", "D"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { D: ["D", "F#", "A"], Bm: ["B", "D", "F#"], G: ["G", "B", "D"], A: ["A", "C#", "E"], Em: ["E", "G", "B"], "F#": ["F#", "A#", "C#"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, "F#": 6, G: 7, A: 9, "A#": 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const shrewScore = (): Piece => {
  const celesta = score({ 0: "D5:.5@.38 E5:.25@.36 F#5:.25@.38 A5:.5@.4 D6:.5@.42 B5:.5@.4 F#5:.5@.38 D6:1@.42", 1: "G5:.5@.38 B5:.5@.38 D6:1@.42 C#6:.5@.4 E6:.5@.42 A5:1@.4",
    7: "B5:.5@.36 D6:.5@.36 F#6:1@.38 G6:.5@.36 D6:.5@.36 B5:1@.36", 8: "E6:.5@.36 B5:.5@.36 G5:1@.36 F#5:.5@.38 A#5:.5@.38 C#6:1@.38" }, "melody", 0.42);
  const marMel = score({ 2: "D5:.5@.46 F#5:.25@.44 A5:.25@.44 D6:1@.48 B5:.5@.46 G5:.5@.44 D5:1@.44", 3: "E5:.5@.46 G5:.25@.44 B5:.25@.46 E6:1@.48 C#6:.5@.46 A5:.5@.44 E5:1@.44",
    4: "F#5:.25@.46 r:.25 F#5:.25@.44 r:.25 A5:.5@.48 D6:.5@.46 E6:.25@.46 r:.25 C#6:.25@.44 r:.25 A5:1@.46",
    9: "B4:.5@.44 D5:.5@.44 F#5:.5@.46 B5:.5@.48 G5:.5@.46 B5:.5@.46 D6:.5@.48 G6:.5@.5", 10: "A5:.5@.48 F#5:.5@.46 D6:.5@.5 F#6:.5@.52 E6:.5@.5 C#6:.5@.48 A5:1@.48" }, "melody", 0.44);
  const flute = score({ 5: "D6:1@.42 B5:.5@.4 G5:.5@.4 A5:1@.42 F#5:1@.42", 6: "G5:1@.42 B5:.5@.42 E6:.5@.44 C#6:1.5@.44 r:.5",
    15: "B5:1.5@.4 A5:.5@.38 F#5:2@.38", 16: "G5:1@.38 B5:1@.38 A5:2@.36",
    17: "D5:.5@.5 F#5:.5@.5 A5:.5@.52 D6:.5@.52 B5:1@.54 D6:.5@.54 G6:.5@.54", 18: "F#6:1.5@.52 A5:.5@.4 F#5:.5@.32 D5:.5@.26 D5:1@.24" }, "melody", 0.5);
  const horn = score({ 12: "r:2 C#4:1@.42 A#3:1@.46", 13: "D4:1.5@.66 F#4:.5@.6 B4:2@.58", 14: "D5:.75@.5 C#5:.25@.48 B4:1@.46 A4:2@.42" }, "melody", 0.56);
  const cello = score({ 11: "B2:1.5@.42 D3:.5@.4 G2:1.5@.42 B2:.5@.4", 12: "E3:1@.42 G3:.5@.42 B3:.5@.4 A#2:1.5@.44 r:.5" }, "melody", 0.44);
  const glock = score({ 1: "r:3 A6:1@.28", 9: "r:2 D7:.5@.3 B6:.5@.3 G6:1@.3", 18: "r:1 F#6:.5@.26 A6:.5@.24 D7:1@.26 r:1" }, "color", 0.32);
  const marimba = score({ ...each([5, 6, 13, 14], (b) => halves(b, (c) => ripple(c, 4, 0.15))),
    17: halves(17, (c) => ripple(c, 4, 0.2)), 18: "D5:.5@.16 F#5:.5@.14 A5:.5@.12 D6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([0, 1, 2, 3, 4, 5, 6, 9, 10, 15, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const strings = score(each([5, 6, 11, 12, 13, 14, 15, 16], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b === 13 ? 0.28 : 0.22}`)), "accomp", 0.34);
  const horns = score({ 14: "r:2 [A3 C#4 E4]:2@.3", 17: halves(17, (c) => `[${voice(c, 3).join(" ")}]:2@.28`), 18: "[D2 A2 D3 F#3]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 7, 8, 11, 12, 15, 16], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 4, 5, 6, 9, 10, 13, 14], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([7, 8, 11, 12, 15, 16], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.32`)), 17: halves(17, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`), 18: "D2:1@.22 r:3" }, "bass", 0.44);
  const shaker = score(each([9, 10], () => "C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 7: "C5:1 r:3", 13: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 11: "B1:2@.2 r:2", 12: "r:2 F#2:.5@.22 F#2:.5@.24 F#2:.5@.26 F#2:.5@.28", 13: "D2:1@.34 r:3" }, "bass", 0.3);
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
    title: "Scientists Discovered a Mammal Lighter Than a Coin! (D major, ~106 bpm)", seed: 3838, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "tiny", bars: 2, mood: "playful", key: "D", mode: "major", melody: ["hook"], dyn: [0.34, 0.38] },
      { id: "meet", bars: 2, mood: "playful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "grams", bars: 1, mood: "playful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "mountains", bars: 2, mood: "hopeful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.44] },
      { id: "clue", bars: 2, mood: "curious", key: "B", mode: "aeolian", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "scans", bars: 2, mood: "hopeful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.48] },
      { id: "nine", bars: 2, mood: "curious", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.42] },
      { id: "first", bars: 2, mood: "triumph", key: "D", mode: "major", melody: ["hook"], dyn: [0.88, 0.72] },
      { id: "more", bars: 2, mood: "tender", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.4] },
      { id: "finale", bars: 2, mood: "triumph", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.52, 0.6], ending: "button" },
    ] },
    parts,
  };
};
