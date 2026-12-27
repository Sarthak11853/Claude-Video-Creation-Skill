// THE SCORE for "The Plant That Can Count!": a whimsical science-discovery cue at 120 bpm (a beat = 15 frames at
// 30 fps; the brief gives no tempo), 4/4, 22 bars under the film's ten shots. Light plucked textures (marimba, soft
// pluck, harp), a flute, celesta and glockenspiel sparkle, an airy pad, bass, a shaker and a triangle for gentle
// percussion; no vocals; mixed well under the narration. G lydian for the curiosity (the raised C sharp), E minor for
// the quiet wait after one signal, a build into G major for the snap, lydian again for the five-signal reveal, and G
// major for the finish.
//
// The motif: THE COUNT, single marimba taps that climb one step each (G A B C# D): one tap is a question, two taps
// close the trap, and five taps, all in a row, are the reveal. It returns at the finale as "two ... five".
//
//   bars  0-1   question  one tap, then the count's rising line on marimba; celesta sparkle
//   bars  2-3   hairs     flute over harp ripples, the pad breathes
//   bars  4-5   signal    a single high tap and a soft rising pluck figure
//   bars  6-8   wait      E minor, sparse: one tap per bar, the pad alone (a quiet pause)
//   bar   9     build     the shaker enters, the plucks quicken, the bass walks up
//   bar  10     snap      G major downbeat (the trap closes): triangle, glockenspiel, full chord
//   bars 11-13  count     taps three, four, five; bar 13 is the reveal (lydian), glock and celesta
//   bars 14-15  digest    warm flute line over strings
//   bars 16-17  nutrients the pad and harp glow, the bass settles
//   bars 18-19  nobrain   a playful call and response, marimba and flute
//   bars 20-21  finale    two taps, then five, then a held button on G
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;                                                   // a beat = 15 frames at 30 fps
const BAR: [string, string][] = [["G", "A"], ["Em", "D"], ["G", "D"], ["C", "G"], ["Em", "Bm"], ["C", "D"], ["Em", "Em"], ["Am", "Bm"], ["C", "D"], ["C", "D"],
  ["G", "G"], ["Em", "D"], ["C", "D"], ["G", "A"], ["C", "D"], ["Em", "A"], ["C", "G"], ["Am", "D"], ["Em", "C"], ["Am", "D"], ["G", "C"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { G: ["G", "B", "D"], A: ["A", "C#", "E"], Em: ["E", "G", "B"], D: ["D", "F#", "A"], C: ["C", "E", "G"], Bm: ["B", "D", "F#"], Am: ["A", "C", "E"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, "F#": 6, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const flytrapScore = (): Piece => {
  const tap = score({
    0: "D5:.5@.36 r:1.5 G4:.25@.32 A4:.25@.32 B4:.25@.34 C#5:.25@.34 D5:1@.36", 1: "E5:.5@.34 D5:.5@.32 B4:1@.34 A4:.5@.32 F#4:.5@.3 r:1",
    4: "r:2 D6:.5@.38 r:1.5", 5: "r:2 A5:.5@.34 r:1.5",
    6: "r:1 B4:.5@.3 r:2.5", 7: "r:1 B4:.5@.3 r:2.5", 8: "r:1 C5:.5@.32 r:1 C5:.5@.32 r:1",
    9: "C5:.5@.36 E5:.5@.38 G5:.5@.38 E5:.5@.36 D5:.5@.38 F#5:.5@.4 A5:.5@.42 C6:.5@.44",
    10: "G4:.5@.5 A4:.5@.5 r:1 B5:2@.46",
    11: "r:1 B4:.5@.38 r:1.5 B4:.5@.36 r:.5", 12: "r:1 C5:.5@.4 r:1.5 C5:.5@.38 r:.5",
    13: "G4:.5@.44 A4:.5@.46 B4:.5@.48 C#5:.5@.5 D5:1@.52 r:1",
    18: "E5:.5@.42 G5:.5@.42 B5:1@.44 r:2", 19: "A5:.5@.42 F#5:.5@.4 D5:1@.42 r:2",
    20: "G4:.5@.46 A4:.5@.46 r:.5 G4:.25@.46 A4:.25@.48 B4:.25@.48 C#5:.25@.5 D5:1.5@.52", 21: "G5:1@.52 D5:.5@.44 G5:.5@.48 r:2",
  }, "melody", 0.44);
  const flute = score({ 4: "B4:2@.3 D5:2@.3", 5: "E5:2@.3 F#5:2@.3", 6: "G5:4@.26", 7: "E5:2@.26 F#5:2@.26", 8: "G5:2@.3 A5:2@.32",
    11: "G5:2@.34 F#5:2@.34", 12: "E5:2@.36 F#5:2@.36", 2: "B5:1.5@.36 A5:.5@.34 G5:1@.36 E5:1@.34", 3: "E5:1.5@.36 F#5:.5@.36 G5:1@.38 A5:1@.38",
    14: "G5:1.5@.42 A5:.5@.42 B5:1@.44 C6:1@.44", 15: "B5:2@.4 C#6:1@.4 E6:1@.4",
    16: "E6:2@.38 D6:1@.36 B5:1@.36", 17: "C6:2@.36 A5:1@.34 F#5:1@.34", 18: "r:2 G5:.5@.4 B5:.5@.4 E6:1@.42", 19: "r:2 F#5:.5@.4 A5:.5@.4 D6:1@.42" }, "melody", 0.4);
  const cel = score({ 0: "r:3 D6:.25@.22 F#6:.25@.22 A6:.5@.24", 1: "r:3 B6:.5@.22 r:.5",
    13: "r:2 C#6:.5@.36 E6:.5@.36 A6:1@.38", 15: "r:2 A6:.5@.34 C#7:.5@.34 E7:1@.36" }, "melody", 0.36);
  const glock = score({ 10: "G6:1@.3 r:3", 13: "r:3 D7:1@.28", 21: "r:1 B6:.5@.26 D7:.5@.28 G7:1@.3 r:1" }, "color", 0.3);
  const pluck = score({ ...each([4, 5, 9, 11, 12, 13, 18, 19, 20], (b) => halves(b, (c) => ripple(c, 4, b === 9 ? 0.2 : 0.15))) }, "accomp", 0.3);
  const harp = score(each([2, 3, 14, 15, 16, 17], (b) => halves(b, (c) => ripple(c, 3, 0.14))), "accomp", 0.32);
  const strings = score(each([10, 14, 15, 16, 17, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 20 ? 0.28 : 0.24}`)), "accomp", 0.32);
  const pad = score({ ...each([0, 1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 16, 17, 18, 19, 20], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[G3 D4 B4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([2, 3, 4, 5, 11, 12, 13, 14, 15, 18, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([0, 1, 6, 7, 8, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.26`)),
    9: "C2:1@.34 E2:1@.36 D2:1@.38 F#2:1@.4", 10: "G1:2@.44 r:2", 21: "G1:1@.3 r:3" }, "bass", 0.42);
  const ticks = score(each([9, 11, 12, 13, 18, 19, 20], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.28);
  const tri = score({ 0: "C5:1 r:3", 10: "C5:1 r:3", 13: "C5:1 r:3", 21: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "tap", inst: "marimba", role: "melody", notes: tap, gainDb: 7, pan: 0.05, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -4, pan: -0.1, send: 0.4 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 6, pan: 0.2, send: 0.35 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -13, pan: 0.3, send: 0.4 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -14, pan: -0.2, send: 0.3 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -14, pan: -0.25, send: 0.35 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.35 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -22, opts: { cut: 1400, attack: 0.8, release: 1.6, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -15 },
    { id: "ticks", inst: "hat", role: "drum", notes: ticks, gainDb: -22, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -27, pan: -0.3, send: 0.35 },
  ];
  return {
    title: "The Plant That Can Count! (G lydian, E minor wait, G major snap, 120 bpm)", seed: 5050, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "question", bars: 2, mood: "curious", key: "G", mode: "lydian", melody: ["hook"], dyn: [0.32, 0.34] },
      { id: "hairs", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "signal", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.36, 0.38] },
      { id: "wait", bars: 3, mood: "calm", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.32] },
      { id: "build", bars: 1, mood: "playful", key: "G", mode: "major", melody: ["sequence"], dyn: [0.4, 0.44] },
      { id: "snap", bars: 1, mood: "joy", key: "G", mode: "major", melody: ["hook"], dyn: [0.48, 0.46] },
      { id: "count", bars: 3, mood: "curious", key: "G", mode: "lydian", melody: ["sequence"], dyn: [0.4, 0.46] },
      { id: "digest", bars: 2, mood: "awe", key: "G", mode: "lydian", melody: ["stepwise"], dyn: [0.44, 0.46] },
      { id: "nutrients", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "nobrain", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["callResponse"], dyn: [0.42, 0.44] },
      { id: "finale", bars: 2, mood: "joy", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.5, 0.48], ending: "button" },
    ] },
    parts,
  };
};
