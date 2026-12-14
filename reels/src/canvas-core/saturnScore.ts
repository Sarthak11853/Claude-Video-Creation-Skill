// THE SCORE for "Saturn Could Float in Water!": a playful cinematic orchestral piece, 1800/17 bpm (about 105.9: a beat
// = 17 frames exactly; the brief asks 105), 4/4, 19 bars cut to the film's ten shots. Pizzicato strings, celesta,
// marimba and soft brass as the brief asks, with a flute, held strings, a soft pad and a triangle. No vocals.
// Curiosity (celesta sparkles) -> a warm brass swell for Saturn -> a pizzicato pulse for density -> a gentle pluck for
// float-or-sink -> rhythmic celesta for the numbers -> soft strings for the gases -> joyful brass in the bathtub -> a
// brief thoughtful woodwind -> an upbeat finale with a button.
//
// The motif: THE BOB, a figure that rises and settles like something floating (E G C · A F# D), first on the celesta,
// then the brass, and high on the flute at the end.
//
//   bars  0-1   curiosity   celesta sparkles over a soft pad
//   bars  2-3   saturn      a warm horn swell with the motif
//   bars  4-5   density     the marimba over a pizzicato pulse
//   bars  6-7   float       the flute over a gentle marimba ripple
//   bars  8-9   numbers     rhythmic celesta over pizzicato
//   bars 10-11  gases       soft held strings, the flute rising
//   bars 12-13  bathtub     joyful brass, strings and bass
//   bars 14-15  thoughtful  a brief woodwind line over the pad
//   bars 16-18  finale      the flute sings the motif high, brass chords, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;
const BAR: [string, string][] = [["C", "D"], ["F", "C"], ["F", "Bb"], ["F", "C"], ["Am", "D"], ["F", "G"], ["C", "F"], ["Dm", "G"], ["Am", "Em"], ["F", "E"],
  ["F", "C"], ["Bb", "G"], ["C", "F"], ["Bb", "G"], ["Am", "Em"], ["F", "G"], ["C", "D"], ["F", "G"], ["C", "C"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Am: ["A", "C", "E"], F: ["F", "A", "C"], Dm: ["D", "F", "A"], E: ["E", "G#", "B"], C: ["C", "E", "G"], G: ["G", "B", "D"], Em: ["E", "G", "B"], D: ["D", "F#", "A"], Bb: ["Bb", "D", "F"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G#"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const saturnScore = (): Piece => {
  const celesta = score({ 0: "E5:.75@.4 G5:.25@.38 C6:1@.42 A5:.75@.4 F#5:.25@.38 D5:1@.4", 1: "C5:.75@.4 F5:.25@.38 A5:1@.42 G5:.75@.4 E5:.25@.38 C5:1@.4",
    8: "A4:.25@.42 A4:.25@.36 C5:.5@.4 E5:.5@.42 A5:.5@.44 G5:.25@.4 G5:.25@.36 E5:.5@.4 B4:1@.4", 9: "A4:.25@.42 A4:.25@.36 C5:.5@.4 F5:.5@.42 A5:.5@.44 G#5:.25@.4 G#5:.25@.36 E5:.5@.4 B4:1@.4" }, "melody", 0.42);
  const horn = score({ 2: "A4:.75@.42 C5:.25@.42 F5:1@.46 F5:.5@.44 D5:.5@.44 Bb4:1@.42", 3: "A4:.5@.42 C5:.5@.44 F5:1@.46 E5:.75@.44 D5:.25@.42 C5:1@.42",
    12: "C5:.75@.52 E5:.25@.52 G5:1@.56 A4:.5@.52 C5:.5@.54 F5:1@.56", 13: "D5:.75@.54 F5:.25@.54 Bb4:1@.56 B4:.5@.56 D5:.5@.58 G5:1@.6" }, "melody", 0.5);
  const marMel = score({ 4: "E5:.5@.46 A5:.5@.46 C6:.5@.48 B5:.5@.46 A5:.5@.46 F#5:.5@.44 D5:1@.44", 5: "C6:.5@.46 A5:.5@.46 F5:.5@.46 A5:.5@.46 B5:.5@.46 D6:.5@.48 G5:1@.46" }, "melody", 0.48);
  const flute = score({ 6: "G5:.75@.42 E5:.25@.4 C5:1@.4 A5:.75@.44 F5:.25@.4 C6:1@.42", 7: "A5:.75@.42 F5:.25@.4 D5:1@.4 B4:.5@.4 D5:.5@.42 G5:1@.42",
    10: "A5:1.5@.4 C6:.5@.4 G5:2@.38", 11: "F5:.5@.42 Bb5:.5@.44 D6:1@.46 D6:.5@.46 B5:.5@.46 G5:1@.46",
    14: "C6:1.5@.38 B5:.5@.36 G5:1@.36 E5:1@.34", 15: "A5:1.5@.36 C6:.5@.38 B5:2@.36",
    16: "E5:.75@.56 G5:.25@.56 C6:1@.58 A5:.75@.58 F#5:.25@.56 D6:1@.6", 17: "C6:.75@.6 A5:.25@.58 F5:1@.58 D6:.75@.6 B5:.25@.58 G6:1@.62", 18: "C6:1@.34 G5:.5@.28 E5:.5@.26 C5:1@.24 r:1" }, "melody", 0.48);
  const marimba = score({ ...each([6, 7], (b) => halves(b, (c) => ripple(c, 3, 0.2))), 16: halves(16, (c) => ripple(c, 4, 0.24)), 17: halves(17, (c) => ripple(c, 4, 0.26)), 18: "C5:.5@.14 E5:.5@.14 G5:.5@.12 C6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([4, 5, 8, 9, 11, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.42);
  const strings = score({ 10: "[F3 A3 C4]:2@.22 [C3 E3 G3]:2@.22", 11: "[D3 F3 A3]:2@.22 [D3 G3 B3]:2@.24",
    12: halves(12, (c) => `[${voice(c).join(" ")}]:2@.26`), 13: halves(13, (c) => `[${voice(c).join(" ")}]:2@.28`) }, "accomp", 0.34);
  const horns = score({ 16: halves(16, (c) => `[${voice(c, 3).join(" ")}]:2@.3`), 17: halves(17, (c) => `[${voice(c, 3).join(" ")}]:2@.32`), 18: "[C3 G3 C4 E4]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 2, 3, 14, 15], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 12, 13], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)),
    ...each([16, 17], (b) => halves(b, (c) => `r:.5 ${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:.5@.4`)), 18: "C2:1@.2 r:3" }, "bass", 0.44);
  const glock = score({ 0: "r:3 G6:1", 1: "r:3 D7:1", 9: "r:3 B6:1", 13: "r:3 G6:1@.3", 17: "r:3 G6:1@.3" }, "color", 0.3);
  const tri = score({ 0: "C5:1 r:3", 2: "C5:1 r:3", 12: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 2, pan: 0.2, send: 0.5 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: -1, pan: -0.05, send: 0.38, opts: { type: "horn", bright: 0.65 } },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 6, pan: -0.1, send: 0.3 },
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
    title: "Saturn Floats (C major, 105.9 bpm)", seed: 2727, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "curiosity", bars: 2, mood: "curious", key: "C", mode: "major", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "saturn", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["hook"], dyn: [0.44, 0.48] },
      { id: "density", bars: 2, mood: "playful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "float", bars: 2, mood: "playful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "numbers", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "gases", bars: 2, mood: "tender", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.38, 0.46] },
      { id: "bathtub", bars: 2, mood: "triumph", key: "C", mode: "mixolydian", melody: ["hook"], dyn: [0.6, 0.66] },
      { id: "thoughtful", bars: 2, mood: "tender", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.34, 0.36] },
      { id: "finale", bars: 3, mood: "triumph", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
