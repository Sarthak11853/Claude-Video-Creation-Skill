// THE SCORE for "The Sun's Hidden Sound Waves!": a cosmic discovery score at ~105.9 bpm (a beat = 17 frames at 30 fps;
// the brief asks 105, which gives no whole-frame beat), 4/4, 18 bars cut to the film's ten shots. Celesta, marimba,
// pizzicato strings, a warm synth pad, soft brass and light percussion, as the brief asks. No vocals.
// A pulsing celesta in E minor (a mystery) -> a curious marimba (the solar wind) -> suspense strings (the hot corona) ->
// a shimmering marimba (the eclipse) -> the warm celesta motif (sound-like waves) -> rising flute and strings (magnetic
// waves) -> the horn swell, the payoff (a two-stage rocket) -> marimba (space weather) -> a hush (you can't hear it) ->
// an uplifting finale in G with a button.
//
// The motif: THE PULSE, two quick repeated notes, a gap, then a rising pair (E5 E5 . G5 B5 . E6): a compression wave
// made audible; first on the celesta, last opened out into a flute line in the finale.
//
//   bars  0-1   mystery     the pulse on celesta, pad, triangle
//   bars  2-3   wind        a curious marimba over pizzicato
//   bar   4     hot         cello and strings in suspense
//   bars  5-6   eclipse     a shimmering marimba, glockenspiel
//   bars  7-8   sound       the pulse again, warm, over strings
//   bars  9-10  magnetic    a rising flute, shaker, a horn pickup into
//   bars 11-12  rocket      the horn swell (the payoff)
//   bar   13    weather     marimba over pizzicato
//   bars 14-15  hear        a hush: two lone celesta notes per bar over the pad
//   bars 16-17  finale      flute and marimba, horn chords, a button on bar 17
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 18;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["Em", "C"], ["Am", "B"], ["G", "D"], ["C", "D"], ["Em", "B"], ["C", "Am"], ["G", "D"], ["G", "Em"], ["C", "D"], ["Em", "C"],
  ["Am", "D"], ["G", "D"], ["C", "D"], ["Em", "C"], ["Am", "Em"], ["C", "D"], ["G", "C"], ["G", "G"]];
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

export const sunScore = (): Piece => {
  const celesta = score({ 0: "E5:.25@.36 E5:.25@.3 r:.5 G5:.5@.38 B5:.5@.4 r:.5 E6:1.5@.42", 1: "C6:.25@.36 C6:.25@.3 r:.5 A5:.5@.38 E5:.5@.38 r:.5 D#5:1.5@.4",
    7: "D5:.25@.38 D5:.25@.32 r:.5 G5:.5@.4 B5:.5@.42 r:.5 E6:1.5@.44", 8: "E6:.25@.38 E6:.25@.32 r:.5 C6:.5@.4 G5:.5@.4 r:.5 F#5:1.5@.42",
    14: "A5:.5@.34 r:1.5 B5:.5@.34 r:1.5", 15: "C6:.5@.34 r:1.5 D6:.5@.36 r:1.5" }, "melody", 0.42);
  const marMel = score({ 2: "G5:.5@.46 B5:.5@.44 D6:.5@.46 B5:.5@.44 A5:.5@.46 F#5:.5@.44 D5:1@.46", 3: "E5:.5@.46 G5:.5@.44 C6:.5@.46 G5:.5@.44 F#5:.5@.46 A5:.5@.46 D6:1@.48",
    5: "C5:.25@.44 r:.25 E5:.25@.44 r:.25 G5:.5@.46 E5:.5@.44 A5:.5@.46 C6:.5@.46 E6:1@.48", 6: "D6:.5@.48 B5:.5@.46 G5:.5@.46 B5:.5@.46 A5:.5@.46 F#5:.5@.46 D6:1@.48",
    13: "B5:.5@.46 G5:.5@.44 E5:.5@.44 G5:.5@.44 C6:.5@.46 G5:.5@.44 E6:1@.46" }, "melody", 0.44);
  const flute = score({ 9: "E5:1@.42 G5:.5@.42 B5:.5@.44 C6:1@.44 E6:1@.46", 10: "C6:1@.46 E6:.5@.46 A6:.5@.48 F#6:1.5@.48 r:.5",
    16: "D5:.5@.5 G5:.5@.5 B5:.5@.52 D6:.5@.52 E6:1@.54 G6:1@.54", 17: "B6:1.5@.52 D6:.5@.4 B5:.5@.32 G5:.5@.26 G5:1@.24" }, "melody", 0.5);
  const horn = score({ 10: "r:2 A4:1@.42 C5:1@.46", 11: "B4:1.5@.66 D5:.5@.6 G5:2@.58", 12: "E5:.75@.5 D5:.25@.48 C5:1@.46 A4:2@.42" }, "melody", 0.56);
  const cello = score({ 4: "E3:1.5@.44 G3:.5@.42 F#3:2@.46", 5: "E3:2@.36 r:2" }, "melody", 0.44);
  const glock = score({ 1: "r:3 B6:1@.28", 6: "r:2 F#7:.5@.3 D7:.5@.3 A6:1@.3", 17: "r:1 B6:.5@.26 D7:.5@.24 G7:1@.26 r:1" }, "color", 0.32);
  const marimba = score({ ...each([5, 6, 11, 12], (b) => halves(b, (c) => ripple(c, 4, 0.15))),
    16: halves(16, (c) => ripple(c, 4, 0.2)), 17: "G5:.5@.16 B5:.5@.14 D6:.5@.12 G6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([0, 1, 2, 3, 5, 6, 13, 16], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const strings = score(each([4, 7, 8, 9, 10, 11, 12, 16], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b === 11 ? 0.28 : 0.22}`)), "accomp", 0.34);
  const horns = score({ 12: "r:2 [D4 F#4 A4]:2@.3", 16: halves(16, (c) => `[${voice(c, 3).join(" ")}]:2@.28`), 17: "[G2 D3 G3 B3]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 4, 7, 8, 14, 15], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 5, 6, 9, 10, 11, 12, 13], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([0, 1, 4, 7, 8, 14, 15], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.32`)), 16: halves(16, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`), 17: "G1:1@.22 r:3" }, "bass", 0.44);
  const shaker = score(each([9, 10, 11, 12], () => "C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12 C5:.25@.18 C5:.25@.12 C5:.25@.2 C5:.25@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 7: "C5:1 r:3", 11: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 4: "E2:2@.2 r:2", 10: "r:2 D2:.5@.22 D2:.5@.24 D2:.5@.26 D2:.5@.28", 11: "G2:1@.34 r:3" }, "bass", 0.3);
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
    title: "The Sun's Hidden Sound Waves! (E minor -> G major, ~106 bpm)", seed: 4040, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "awe", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "wind", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "hot", bars: 1, mood: "tension", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.38, 0.42] },
      { id: "eclipse", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.44] },
      { id: "sound", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["hook"], dyn: [0.4, 0.44] },
      { id: "magnetic", bars: 2, mood: "hopeful", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.44, 0.5] },
      { id: "rocket", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["hook"], dyn: [0.88, 0.72] },
      { id: "weather", bars: 1, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "hear", bars: 2, mood: "tender", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.3, 0.32] },
      { id: "finale", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.52, 0.6], ending: "button" },
    ] },
    parts,
  };
};
