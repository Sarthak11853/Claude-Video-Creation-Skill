// THE SCORE for "The Jellyfish That Can Reverse Its Age": a playful orchestral underwater piece in
// E minor turning to G major, 100 bpm (a beat = 18 frames), 4/4, 22 bars cut to the film's ten shots.
//
//   bars  0-1   curious    celesta over a soft pad: "restart your life?"
//   bars  2-5   meet       a harp sparkle, then the marimba theme (rising arc, falling answer)
//   bars  6     stressed   soft suspense: a lone bowed line over the pad
//   bars  7-8   cyst       the harp descends, arpeggio by arpeggio, to the sea floor
//   bars  9-10  polyp      the strings rise
//   bars 11-13  medusae    bright woodwind: the flute line drifts up like the new jellyfish
//   bars 14-15  cells      a rhythmic celesta ostinato under the marimba
//   bars 16-18  predators  brief suspense: pizzicato and a minor line, a timpani roll into the cut
//   bars 19-21  finale     everyone, uplifting, a button on bar 21
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22, BPM = 100;
const HARM: [number, string][] = [[0, "Em"], [4, "C"], [8, "G"], [12, "D"], [16, "G"], [20, "C"], [24, "Am"], [28, "Em"], [32, "C"], [36, "Am"], [40, "C"], [44, "D"],
  [48, "G"], [52, "Em"], [56, "C"], [60, "D"], [64, "Am"], [68, "B"], [72, "C"], [76, "G"], [80, "C"], [82, "D"], [84, "G"]];
const TONES: Record<string, [string, string, string]> = { Em: ["E", "G", "B"], C: ["C", "E", "G"], G: ["G", "B", "D"], D: ["D", "F#", "A"], Am: ["A", "C", "E"], B: ["B", "D#", "F#"] };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;

export const jellyScore = (): Piece => {
  const celesta = score({
    0: "B5:.5 E6:.5 G6:.5 F#6:.5 E6:1 B5:1", 1: "C6:.5 E6:.5 G6:1 A6:.5 G6:.5 E6:1",
    ...each([14, 15], (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `${r}6:.5 ${f}6:.5 ${t}6:.5 ${f}6:.5 ${r}6:.5 ${f}6:.5 ${t}6:.5 ${f}6:.5`; }),
  }, "melody", 0.55);
  const pad = score(each([0, 1, 6, 7, 8, 9, 10, 16, 17, 18], (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `[${r}3 ${t}3 ${f}3]:4`; }), "accomp", 0.42);
  const harp = score({
    2: "G3:.25 D4:.25 G4:.25 B4:.25 D5:.25 G5:.25 B5:.25 D6:.25 r:2", 3: "D3:.25 A3:.25 D4:.25 F#4:.25 A4:.25 D5:.25 F#5:.25 A5:.25 r:2",
    7: "E6:.5 B5:.5 G5:.5 E5:.5 B4:.5 G4:.5 E4:.5 B3:.5", 8: "G5:.5 E5:.5 C5:.5 G4:.5 E4:.5 C4:.5 G3:1",
    19: "G3:.25 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 G5:.25 B5:.25 r:2",
  }, "color", 0.5);
  const marimba = score({
    2: "r:2 B5:.5 A5:.5 G5:1", 3: "F#5:.5 A5:.5 D6:1 C6:.5 A5:.5 F#5:1", 4: "G5:.5 B5:.5 D6:.5 B5:.5 C6:1 B5:1", 5: "E5:.5 G5:.5 C6:1 B5:.5 A5:.5 G5:1",
    14: "E5:1 G5:.5 E5:.5 D5:1 C5:1", 15: "D5:1 F#5:.5 A5:.5 G5:1 F#5:1",
    19: "G5:.5 B5:.5 D6:.5 G6:.5 F#6:.5 D6:.5 B5:1", 20: "C6:.5 E6:.5 G6:1 A6:.5 F#6:.5 D6:1", 21: "[G5 B5 D6 G6]:1 r:3",
  }, "melody", 0.62);
  const solo = score({ 6: "A4:2 C5:1 B4:1", 9: "A4:2 B4:1 C5:1", 10: "E5:2 D5:1 E5:1", 16: "C5:2 B4:1 A4:1", 17: "D#5:2 F#5:1 B4:1", 18: "E5:2 G5:2" }, "melody", 0.6);
  const flute = score({ 11: "r:1 F#5:.5 G5:.5 A5:1 D6:1", 12: "B5:1.5 A5:.5 G5:.5 F#5:.5 G5:1", 13: "E6:1 D6:.5 B5:.5 G5:1 r:1", 19: "D6:2 B5:1 G5:1", 20: "E6:2 F#6:2", 21: "G6:1 r:3" }, "melody", 0.58);
  const strings = score({ 9: "[A3 C4 E4]:4@.7", 10: "[C4 E4 G4]:4@.85", 11: "[D4 F#4 A4]:4", 19: "[G3 B3 D4]:4", 20: "[C4 E4 G4]:2 [D4 F#4 A4]:2", 21: "[G3 B3 D4 G4]:1 r:3" }, "accomp", 0.5);
  const pizz = score(each([16, 17, 18], (b) => { const [r, , f] = TONES[chordAt(b * 4)]; return `${low(r, 3)}:.5 r:.5 ${f}3:.5 r:.5 ${low(r, 3)}:.5 r:.5 ${f}3:.5 r:.5`; }), "accomp", 0.5);
  const bass = score({ ...each([...range(2, 5), ...range(9, 15), 19], (b) => {
    const half = (beat: number) => { const [r, , f] = TONES[chordAt(beat)]; return `${low(r)}:1 ${low(f)}:1`; };
    return `${half(b * 4)} ${half(b * 4 + 2)}`;
  }), 6: "A1:4", 7: "E2:4", 8: "C2:4", 20: "C2:2 D2:2", 21: "G1:1 r:3" }, "bass", 0.55);
  const glock = score({ 1: "r:3 E7:1", 12: "r:2 B6:.5 D7:.5 G7:1", 19: "r:2 G6:.5 B6:.5 D7:1", 21: "G7:1 r:3" }, "color", 0.45);
  const timp = score({ 18: "r:2 D3:.5 D3:.5 D3:.5 D3:.5", 19: "G2:1 r:3", 21: "G2:1 r:3" }, "bass", 0.65);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -2, pan: 0.15, send: 0.4 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -11, opts: { cut: 2000, attack: 0.7, release: 1.5, spread: 0.6 } },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -5, pan: -0.3, send: 0.4 },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: 1, pan: 0.1, send: 0.3 },
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -1, send: 0.4 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pizz", inst: "softPluck", role: "accomp", notes: pizz, gainDb: -8, pan: 0.25, send: 0.25 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -8 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -8, pan: 0.3, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -8, send: 0.3 },
  ];
  return {
    title: "Reset Button (E minor to G major, 100 bpm)", seed: 45, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "playful", tempo: BPM, meter: "4/4", sections: [
      { id: "curious", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.4, 0.45] },
      { id: "meet", bars: 4, mood: "curious", key: "G", mode: "major", melody: ["hook"], dyn: [0.5, 0.55] },
      { id: "stressed", bars: 1, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.4] },
      { id: "cyst", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["arpeggio"], dyn: [0.45, 0.4] },
      { id: "polyp", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.45, 0.6] },
      { id: "medusae", bars: 3, mood: "joy", key: "G", mode: "major", melody: ["hook"], dyn: [0.55, 0.6] },
      { id: "cells", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["ostinato"], dyn: [0.5, 0.55] },
      { id: "predators", bars: 3, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.45, 0.6] },
      { id: "finale", bars: 3, mood: "joy", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.8, 0.85], ending: "button" },
    ] },
    parts,
  };
};
