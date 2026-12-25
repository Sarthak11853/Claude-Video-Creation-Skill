// THE SCORE for "Reindeer Eyes Change Colour in Winter!": a light, whimsical winter-discovery cue at ~105.9 bpm (a beat
// = 17 frames at 30 fps; the brief gives no tempo), 4/4, 18 bars under the film's ten shots. Celesta, marimba, harp,
// pizzicato, strings, a soft pad, triangle and timpani; no vocals; kept quiet under the narration. B minor (with its
// raised seventh, A#) for the winter mystery, D major for the warm summer gold and the finale.
//
// The motif: TWO MIRRORS, a short pick-up that leaps up a fifth and steps down (B4 F#5 E5 ...): asked in minor, answered
// in major at the finale.
//
//   bars  0-1   mystery      the motif on celesta over a harp drone and pad, a glockenspiel chime
//   bars  2-3   twilight     long string tones over the pad: the dim Arctic winter
//   bars  4-5   mirror       a curious marimba line over pizzicato
//   bar   6     bounce       a bouncing marimba: light bounces back
//   bars  7-8   summer       warm celesta in D major
//   bars  9-10  winter       the motif on strings in B minor, timpani
//   bar   11    fibres       ticking marimba arpeggios
//   bars 12-13  sensitivity  a warm, rising string line
//   bar   14    predators    held tension, a timpani roll
//   bars 15-17  finale       the motif in D major, celesta high, a button
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 18;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["Bm", "F#"], ["G", "F#"], ["Bm", "A"], ["G", "F#"], ["D", "A"], ["Bm", "G"], ["D", "A"], ["D", "G"], ["D", "A"], ["Bm", "G"],
  ["Em", "F#"], ["Bm", "A"], ["G", "D"], ["Em", "A"], ["Bm", "A"], ["G", "A"], ["Em", "A"], ["D", "D"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { D: ["D", "F#", "A"], G: ["G", "B", "D"], A: ["A", "C#", "E"], Bm: ["B", "D", "F#"], Em: ["E", "G", "B"], "F#": ["F#", "A#", "C#"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, "F#": 6, G: 7, A: 9, "A#": 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G", "A#"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v}`; };

export const reindeerScore = (): Piece => {
  const celesta = score({ 0: "B4:.5@.32 F#5:1@.34 E5:.5@.32 C#5:1.5@.32 A#4:.5@.3", 1: "B4:.5@.34 G5:1@.36 F#5:.5@.34 F#5:1.5@.34 r:.5",
    7: "F#5:1@.42 A5:.5@.42 D6:.5@.44 B5:1.5@.44 G5:.5@.42", 8: "A5:1@.42 F#5:.5@.42 D5:.5@.4 E5:2@.42",
    15: "D5:.5@.48 B5:1@.5 A5:.5@.5 A5:1.5@.52 C#6:.5@.52", 16: "E5:.5@.48 B5:1@.48 G5:.5@.46 A5:1@.48 E6:1@.5", 17: "D6:2@.5 A5:.5@.4 D6:1.5@.32" }, "melody", 0.44);
  const marMel = score({ 4: "F#5:.5@.42 A5:1@.44 F#5:.5@.42 E5:1@.42 C#5:1@.42", 5: "D5:.5@.42 F#5:1@.44 B5:.5@.44 B5:1@.44 G5:1@.42",
    6: "D5:.25@.44 r:.25 F#5:.25@.44 r:.25 A5:1@.46 E5:.25@.44 r:.25 A5:.25@.44 r:.25 C#6:1@.46",
    11: "B5:.25@.4 F#5:.25@.38 D5:.25@.38 F#5:.25@.38 B5:.25@.4 F#5:.25@.38 D5:.25@.38 F#5:.25@.38 A5:.25@.4 E5:.25@.38 C#5:.25@.38 E5:.25@.38 A5:.25@.4 E5:.25@.38 C#5:.25@.38 E5:.25@.38" }, "melody", 0.42);
  const violin = score({ 2: "F#5:1.5@.44 E5:.5@.42 E5:2@.44", 3: "D5:1.5@.44 B4:.5@.42 C#5:2@.44", 9: "B4:.5@.44 F#5:1@.46 E5:.5@.44 D5:1.5@.46 B4:.5@.44", 10: "E5:.5@.46 B5:1@.48 G5:.5@.46 F#5:1.5@.48 A#4:.5@.44",
    12: "B4:1.5@.42 D5:.5@.42 G5:2@.44", 13: "G5:1.5@.46 E5:.5@.44 C#5:1@.44 E5:1@.46", 14: "F#5:1.5@.46 D5:.5@.44 E5:1@.46 C#5:1@.46" }, "melody", 0.44);
  const glock = score({ 0: "r:2 F#6:.5@.24 B6:.5@.22 r:1", 7: "r:3 A6:1@.24", 9: "B6:1@.24 r:3", 17: "r:1 A6:.5@.24 D7:.5@.24 F#7:1@.26 r:1" }, "color", 0.32);
  const drone = score(each([0, 1, 2, 3], () => "B2:1@.28 F#3:1@.24 B3:1@.24 F#3:1@.26"), "accomp", 0.3);
  const marimba = score(each([7, 8, 12, 13, 15, 16], (b) => halves(b, (c) => ripple(c, 4, 0.13))), "accomp", 0.34);
  const pizz = score(each([4, 5, 6, 9, 10, 11, 14, 15, 16], (b) => halves(b, (c) => { const [r0, t0, f0] = voice(c, 3); return `${r0}:.5 r:.5 ${t0}:.5 ${f0}:.5`; })), "bass", 0.4);
  const strings = score(each([4, 5, 9, 10, 12, 13, 15, 16], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 15 ? 0.3 : b >= 12 ? 0.27 : 0.22}`)), "accomp", 0.34);
  const pad = score({ ...each([0, 1, 2, 3, 12, 13, 14], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 17: "[D3 A3 F#4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.4 r:.5 ${low(TONES[c][0])}:.5@.34`)),
    ...each([0, 1, 2, 3], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 17: "D2:1@.26 r:3" }, "bass", 0.44);
  const shaker = score(each([6, 11, 15, 16], () => "C5:.5@.14 C5:.5@.1 C5:.5@.15 C5:.5@.1 C5:.5@.14 C5:.5@.1 C5:.5@.15 C5:.5@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 4: "C5:1 r:3", 7: "C5:1 r:1 C5:1 r:1", 9: "C5:1 r:3", 15: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 8: "r:2 A2:.5@.18 A2:.5@.2 A2:.5@.23 A2:.5@.26", 9: "B1:1@.34 r:3", 14: "r:2 A2:.5@.2 A2:.5@.22 A2:.5@.25 A2:.5@.28", 16: "r:2 A2:.5@.24 A2:.5@.26 A2:.5@.28 A2:.5@.3", 17: "D2:1@.32 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 4, pan: 0.12, send: 0.5 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 9, pan: -0.1, send: 0.3 },
    { id: "violin", inst: "strings", role: "melody", notes: violin, gainDb: 3, pan: -0.12, send: 0.42 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "drone", inst: "harp", role: "accomp", notes: drone, gainDb: -8, pan: -0.25, send: 0.5 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -19, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -15, opts: { cut: 1500, attack: 1.0, release: 2.0, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.25, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -12, send: 0.3 },
  ];
  return {
    title: "Reindeer Eyes Change Colour in Winter! (B minor to D major, ~106 bpm)", seed: 4545, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "B", mode: "harmonicMinor", melody: ["hook"], dyn: [0.26, 0.32] },
      { id: "twilight", bars: 2, mood: "tender", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.32, 0.34] },
      { id: "mirror", bars: 2, mood: "curious", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "bounce", bars: 1, mood: "playful", key: "D", mode: "major", melody: ["hook"], dyn: [0.44, 0.44] },
      { id: "summer", bars: 2, mood: "hopeful", key: "D", mode: "major", melody: ["arpeggio"], dyn: [0.42, 0.44] },
      { id: "winter", bars: 2, mood: "awe", key: "B", mode: "harmonicMinor", melody: ["themeTransformation"], dyn: [0.46, 0.48] },
      { id: "fibres", bars: 1, mood: "curious", key: "B", mode: "aeolian", melody: ["arpeggio"], dyn: [0.4, 0.4] },
      { id: "sensitivity", bars: 2, mood: "hopeful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.46] },
      { id: "predators", bars: 1, mood: "tension", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "finale", bars: 3, mood: "triumph", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.54, 0.5], ending: "button" },
    ] },
    parts,
  };
};
