// THE SCORE for "An Octopus Has Three Hearts and Blue Blood!": a whimsical underwater orchestral piece in
// F major (with a D minor mystery at the start and at the "blue blood" reveal), 112.5 bpm (a beat = 16
// frames), 4/4, 20 bars cut to the film's ten shots.
//
// The motif: a heartbeat and a curl, "lub-dub, curl-ing up" (C C A, B-flat C D): two repeated notes like a
// heartbeat, then three rising steps like an arm unfurling. Heard first on the marimba when the octopus
// appears, played dry in the chemistry, and sung high by everyone in the finale.
//
//   bars  0-1   mystery     celesta and harp over a dark pad, D minor, ending on A major (a question)
//   bars  2-3   meet        the marimba states the motif, harp arpeggio, pizzicato bass enters
//   bars  4-6   hearts      tiptoe pizzicato tune; a soft timpani "lub-dub" heartbeat underneath
//   bars  7-8   flow        the flute climbs, like blood flowing through the gills
//   bars  9-10  blue        surprise: glockenspiel ping, celesta in D minor turning on A major
//   bars 11-13  chemistry   the motif dry on the marimba with a shaker, curious and busy
//   bar  14     oxygen      a sparkling harp sweep, triangle
//   bars 15-16  ocean       warm strings, a violin line, gliding
//   bars 17-19  finale      everyone, the motif high and in full, a button on bar 19
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 20, BPM = 112.5;
const HARM: [number, string][] = [[0, "Dm"], [4, "Bb"], [6, "A"], [8, "F"], [12, "Bb"], [14, "C"], [16, "F"], [20, "Dm"], [24, "Bb"], [26, "C"],
  [28, "F"], [32, "Gm"], [34, "C"], [36, "Dm"], [40, "Bb"], [42, "A"], [44, "F"], [48, "Am"], [52, "Bb"], [54, "C"], [56, "F"],
  [60, "Bb"], [64, "C"], [68, "F"], [70, "Dm"], [72, "Bb"], [74, "C"], [76, "F"]];
const TONES: Record<string, [string, string, string]> = { Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], A: ["A", "C#", "E"], F: ["F", "A", "C"], C: ["C", "E", "G"], Gm: ["G", "Bb", "D"], Am: ["A", "C", "E"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "B"].includes(r) ? o - 1 : o}`;
/** a close chord voiced upward from its root at octave o, so nothing sits under the root */
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const octopusScore = (): Piece => {
  const celesta = score({ 0: "A5:1 G5:.5 F5:.5 E5:1 F5:1", 1: "D5:1 E5:.5 F5:.5 G5:1 E5:1",
    9: "D5:.5 E5:.5 F5:.5 A5:.5 G5:.5 F5:.5 E5:.5 D5:.5", 10: "F5:.5 E5:.5 D5:.5 F5:.5 E5:1 C#5:1" }, "melody", 0.55);
  const marimba = score({ 2: "C5:.5 C5:.5 A4:1 Bb4:.5 C5:.5 D5:1", 3: "D5:.5 D5:.5 Bb4:1 C5:.5 D5:.5 E5:1",
    11: "C5:.5 C5:.5 A4:.5 Bb4:.5 C5:.5 A4:.5 F4:1", 12: "E5:.5 E5:.5 C5:.5 D5:.5 E5:.5 C5:.5 A4:1", 13: "D5:.5 D5:.5 Bb4:.5 C5:.5 D5:.5 E5:.5 F5:.5 E5:.5" }, "melody", 0.6);
  const pizzMel = score({ 4: "F4:.5 r:.5 G4:.5 A4:.5 r:.5 A4:.5 G4:.5 F4:.5", 5: "D4:.5 r:.5 E4:.5 F4:.5 r:.5 F4:.5 A4:1", 6: "Bb4:.5 A4:.5 G4:.5 F4:.5 E4:.5 F4:.5 G4:1" }, "melody", 0.62);
  const flute = score({ 7: "A4:1 Bb4:.5 C5:.5 D5:1 C5:1", 8: "Bb4:1 C5:.5 D5:.5 E5:1 G5:1" }, "melody", 0.58);
  const solo = score({ 15: "D5:1 C5:1 Bb4:1 C5:1", 16: "D5:1 E5:.5 F5:.5 G5:2" }, "melody", 0.58);
  const lead = score({ 17: "C6:.5 C6:.5 A5:1 Bb5:.5 C6:.5 D6:1", 18: "D6:.5 D6:.5 Bb5:.5 C6:.5 D6:.5 E6:.5 F6:1", 19: "[F5 A5 C6]:1 r:3" }, "melody", 0.6);
  const flute2 = score({ 17: "A5:1 F5:1 F5:1 A5:1", 18: "F5:1 F5:1 G5:1 A5:1" }, "melody", 0.4);
  const pad = score(each([0, 1, 7, 8, 9, 10], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2`)), "accomp", 0.4);
  const strings = score({ ...each([15, 16, 17, 18], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.6`)), 19: "[F3 C4 F4 A4]:1@.6 r:3" }, "accomp", 0.5);
  const harp = score({ 0: "D3:.25 F3:.25 A3:.25 D4:.25 r:3", 2: "F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 F5:.25 A5:.25 r:2",
    14: "F4:.25 A4:.25 C5:.25 F5:.25 A5:.25 C6:.25 F6:.25 r:2.25", 17: "F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 F5:.25 A5:.25 r:2" }, "color", 0.5);
  const pizz = score(each([...range(2, 6), ...range(11, 13)], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.5);
  const bass = score({ ...each([...range(4, 8), ...range(11, 13), ...range(15, 18)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1 r:.5 ${low(TONES[c][0])}:.5`)),
    0: "D2:4", 1: "Bb1:2 A1:2", 9: "D2:4", 10: "Bb1:2 A1:2", 14: "F2:1 r:3", 19: "F2:1 r:3" }, "bass", 0.55);
  const timp = score({ 4: "F2:.5 F2:.5 r:1 F2:.5 F2:.5 r:1", 5: "D2:.5 D2:.5 r:1 D2:.5 D2:.5 r:1", 6: "r:2 C2:.5 C2:.5 r:1", 9: "D3:1 r:3", 19: "F2:1 r:3" }, "bass", 0.45);
  const glock = score({ 3: "r:3 E6:1", 9: "A6:1 r:3", 14: "r:2 F6:1 r:1", 19: "F6:1 r:3" }, "color", 0.45);
  const shaker = score(each([...range(11, 14), 17, 18], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.32);
  const snare = score({ 17: "r:1 C4:1 r:1 C4:1", 18: "r:1 C4:1 r:1 C4:.5 C4:.5" }, "drum", 0.36);
  const tri = score({ 9: "C5:1 r:3", 14: "C5:1 r:3", 19: "C5:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -2, pan: 0.15, send: 0.45 },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: 0, pan: 0.1, send: 0.3 },
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: 0.15, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -1, send: 0.4 },
    { id: "lead", inst: "marimba", role: "melody", notes: lead, gainDb: -1, pan: 0.05, send: 0.3 },
    { id: "flute2", inst: "woodwind", role: "melody", notes: flute2, gainDb: -8, pan: -0.2, send: 0.35 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -12, opts: { cut: 1800, attack: 0.6, release: 1.4, spread: 0.6 } },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -5, pan: -0.3, send: 0.4 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -9, pan: 0.25, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -8 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -10, send: 0.3 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -9, pan: 0.3, send: 0.4 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -17, pan: 0.3 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -13, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Three Hearts (F major, 112.5 bpm)", seed: 312, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "playful", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.45] },
      { id: "meet", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["hook"], dyn: [0.5, 0.55] },
      { id: "hearts", bars: 3, mood: "curious", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.55] },
      { id: "flow", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.55, 0.6] },
      { id: "blue", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["arpeggio"], dyn: [0.5, 0.5] },
      { id: "chemistry", bars: 3, mood: "curious", key: "F", mode: "major", melody: ["hook"], dyn: [0.55, 0.6] },
      { id: "oxygen", bars: 1, mood: "joy", key: "F", mode: "major", melody: ["arpeggio"], dyn: [0.6, 0.6] },
      { id: "ocean", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.55, 0.65] },
      { id: "finale", bars: 3, mood: "joy", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.72, 0.78], ending: "button" },
    ] },
    parts,
  };
};
