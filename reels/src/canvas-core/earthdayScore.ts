// THE SCORE for "A Day on Earth Was Once Only 18.7 Hours Long!": a curious cinematic orchestral piece, B minor (the
// lost hours, the time travel, the fast spin, the Moon's pull) turning to D major (the drifting Moon, the evidence,
// the triumphant finale), 100 bpm (a beat = 18 frames), 4/4, 17 bars cut to the film's ten shots. Pizzicato
// strings, celesta, flute, soft synth pads, marimba, harp and light percussion, as the brief asks.
//
// The motif: a quick turn round a spinning point (F# B A F# D E F#), a clock hand going round. In D major for the
// finale (A D C# A F# G A).
//
//   bars  0-1   curious     celesta pulses state the motif over pizzicato
//   bars  2-3   journey     rising strings and the pad, the time portal
//   bars  4-5   hours       bright marimba takes the motif
//   bars  6-7   spin        rhythmic flute runs over the shaker, sunrise after sunrise
//   bar   8     moon        soft lunar chimes (glockenspiel, celesta)
//   bars  9-10  tides       low pulsing strings
//   bar   11    exchange    an ascending harp
//   bar   12    ruler       playful pizzicato
//   bar   13    evidence    investigative celesta
//   bars 14-16  finale      triumphant orchestra in D major, a button on bar 16
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 17, BPM = 100;
const HARM: [number, string][] = [[0, "Bm"], [4, "G"], [6, "A"], [8, "Bm"], [10, "Em"], [12, "G"], [14, "F#"], [16, "Bm"], [18, "G"], [20, "D"], [22, "A"],
  [24, "Bm"], [26, "G"], [28, "Em"], [30, "F#"], [32, "G"], [34, "D"], [36, "Em"], [38, "Bm"], [40, "G"], [42, "F#"], [44, "G"], [46, "A"],
  [48, "Bm"], [50, "A"], [52, "G"], [54, "A"], [56, "D"], [58, "A"], [60, "G"], [62, "A"], [64, "D"]];
const TONES: Record<string, [string, string, string]> = { Bm: ["B", "D", "F#"], G: ["G", "B", "D"], A: ["A", "C#", "E"], Em: ["E", "G", "B"], "F#": ["F#", "A#", "C#"], D: ["D", "F#", "A"] };
const PC: Record<string, number> = { "C#": 1, D: 2, E: 4, "F#": 6, G: 7, A: 9, "A#": 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "A#"].includes(r) ? o - 1 : o}`;
/** a close chord voiced upward from its root at octave o, so nothing sits under the root */
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const earthdayScore = (): Piece => {
  const celesta = score({ 0: "F#5:.5 B5:.5 A5:.5 F#5:.5 D5:.5 E5:.5 F#5:1", 1: "G5:.5 B5:.5 A5:.5 G5:.5 E5:.5 C#5:.5 E5:1",
    8: "D6:1 A5:1 F#5:1 A5:1", 13: "B5:.5 F#5:.5 D5:.5 F#5:.5 E5:.5 G5:.5 B5:1" }, "melody", 0.55);
  const marimba = score({ 4: "F#5:.5 B5:.5 A5:.5 F#5:.5 D5:.5 E5:.5 F#5:1", 5: "G5:.5 F#5:.5 E5:.5 D5:.5 C#5:.5 E5:.5 A#4:1" }, "melody", 0.58);
  const flute = score({ 2: "B4:1 D5:1 F#5:1.5 E5:.5", 3: "D5:1 B4:1 C#5:2", 6: "B5:.25 A5:.25 F#5:.25 D5:.25 B5:.25 A5:.25 F#5:.25 D5:.25 G5:.25 F#5:.25 D5:.25 B4:.25 G5:.25 F#5:.25 D5:.25 B4:.25",
    7: "D5:.25 F#5:.25 A5:.25 D6:.25 C#6:.5 A5:.5 E5:.25 G5:.25 B5:.25 E6:.25 D6:.5 B5:.5", 11: "A5:1 G5:.5 F#5:.5 E5:1 A5:1",
    14: "A5:.5 D6:.5 C#6:.5 A5:.5 F#5:.5 G5:.5 A5:1", 15: "B5:.5 A5:.5 G5:.5 F#5:.5 E5:.5 F#5:.5 G5:1", 16: "F#5:1 r:3" }, "melody", 0.55);
  const horn = score({ 9: "B3:2 A3:2", 10: "G3:2 F#3:2", 14: "D4:2 E4:1 F#4:1", 15: "G4:2 A4:2", 16: "[D4 F#4 A4]:1 r:3" }, "melody", 0.55);
  const strings = score({ ...each([2, 3], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.4`)), ...each([4, 5, 6, 7], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.38`)),
    ...each([9, 10], (b) => halves(b, (c) => { const v = voice(c).join(" "); return `[${v}]:.5@.5 [${v}]:.5@.38 [${v}]:.5@.5 [${v}]:.5@.38`; })),
    ...each([11, 12, 13], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.4`)), ...each([14, 15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.62`)), 16: "[D3 A3 D4 F#4]:1@.62 r:3" }, "accomp", 0.48);
  const pad = score(each([0, 1, 2, 3, 8, 9, 10, 13], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.4);
  const harp = score({ 2: "B3:.25 D4:.25 F#4:.25 B4:.25 D5:.25 F#5:.25 B5:.25 r:.25 r:2", 11: "G3:.25 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 G5:.25 B5:.25 F#3:.25 A#3:.25 C#4:.25 F#4:.25 A#4:.25 C#5:.25 F#5:.25 r:.25",
    14: "D4:.25 F#4:.25 A4:.25 D5:.25 r:3" }, "color", 0.48);
  const pizz = score({ ...each([0, 1, 12], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)),
    ...each([4, 5, 6, 7], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 ${TONES[c][1]}3:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)) }, "bass", 0.5);
  const bass = score({ ...each([...range(2, 3), ...range(9, 11), ...range(14, 15)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)), 16: "D2:1 r:3" }, "bass", 0.55);
  const timp = score({ 2: "B2:1 r:3", 9: "B2:1 r:1 B2:1 r:1", 10: "r:2 F#2:.5 F#2:.5 F#2:.5 F#2:.5", 14: "D2:1 r:3", 15: "r:2 A2:.5 A2:.5 A2:.5 A2:.5", 16: "D2:1 r:3" }, "bass", 0.5);
  const glock = score({ 1: "r:3 B6:1", 8: "F#6:1 r:1 A6:1 r:1", 12: "r:3 D7:1", 16: "D7:1 r:3" }, "color", 0.42);
  const shaker = score(each([4, 5, 6, 7, 12], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.28);
  const kick = score(each([6, 7, 14, 15], () => "C2:1 r:1 C2:1 r:1"), "drum", 0.38);
  const snare = score({ 7: "r:1 C4:1 r:1 C4:.5 C4:.5", 15: "r:1 C4:1 r:1 C4:.5 C4:.5" }, "drum", 0.3);
  const tri = score({ 0: "C5:1 r:3", 4: "C5:1 r:3", 8: "C5:1 r:3", 14: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -3, pan: 0.15, send: 0.45 },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: -3, pan: 0.2, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: -4, pan: -0.05, send: 0.38 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -13, opts: { cut: 1500, attack: 0.8, release: 1.6, spread: 0.7 } },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -8, pan: -0.3, send: 0.4 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -7, pan: 0.2, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -10 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -9, send: 0.3 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -18, pan: 0.3 },
    { id: "kick", inst: "kick", role: "drum", notes: kick, gainDb: -16 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -16, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Eighteen Point Seven (B minor to D major, 100 bpm)", seed: 1870, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "curious", bars: 2, mood: "curious", key: "B", mode: "aeolian", melody: ["hook"], dyn: [0.42, 0.45] },
      { id: "journey", bars: 2, mood: "awe", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.48, 0.55] },
      { id: "hours", bars: 2, mood: "curious", key: "B", mode: "aeolian", melody: ["hook"], dyn: [0.52, 0.52] },
      { id: "spin", bars: 2, mood: "drive", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.55, 0.6] },
      { id: "moon", bars: 1, mood: "tender", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.45, 0.45] },
      { id: "tides", bars: 2, mood: "tension", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.5, 0.55] },
      { id: "exchange", bars: 1, mood: "hopeful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.52, 0.55] },
      { id: "ruler", bars: 1, mood: "playful", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.5, 0.5] },
      { id: "evidence", bars: 1, mood: "curious", key: "B", mode: "aeolian", melody: ["hook"], dyn: [0.5, 0.55] },
      { id: "finale", bars: 3, mood: "triumph", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.8, 0.82], ending: "button" },
    ] },
    parts,
  };
};
