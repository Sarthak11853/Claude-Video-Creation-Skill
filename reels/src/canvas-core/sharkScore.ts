// THE SCORE for "Sharks Are Older Than Trees!": a curious cinematic orchestral adventure in D minor that
// opens into F major for a triumphant finale. 1800/17 = 105.9 bpm (a beat = 17 frames), 4/4, 24 bars cut
// to the ten shots (the brief asked for 105 bpm; 105.9 puts every beat on a whole frame).
//
//   bars  0-1   portal     mysterious plucked strings and a glockenspiel glint: "older than trees?"
//   bars  2-4   ancient    a shimmering harp, a low flute line: the Ordovician sea
//   bars  5-6   coast      a soft flute over a warm pad: the empty shore
//   bars  7-8   fossil     a curious marimba line: the tiny scale
//   bars  9-10  confirm    a gentle horn accent and a timpani tap: 420 million years
//   bars 11-13  forest     warm woodwinds, flute and clarinet: the first forests
//   bars 14-15  timeline   strings climb step by step: ocean first, forest later
//   bars 16-17  evolve     rhythmic pizzicato, a soft hat: the fish change shape
//   bars 18-19  deep time  a building swell, a timpani roll into the cut
//   bars 20-23  finale     everyone, joyful, horns and marimba, a button on bar 23
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 24, BPM = 1800 / 17;
const HARM: [number, string][] = [[0, "Dm"], [4, "Bb"], [8, "Dm"], [12, "Gm"], [16, "A"], [20, "F"], [24, "C"], [28, "Dm"], [32, "A"], [36, "Bb"], [40, "C"],
  [44, "F"], [48, "Bb"], [52, "C"], [56, "Dm"], [60, "Bb"], [62, "C"], [64, "Dm"], [68, "Gm"], [70, "A"], [72, "Bb"], [76, "C"], [80, "F"], [84, "Bb"], [88, "Gm"], [90, "C"], [92, "F"]];
const TONES: Record<string, [string, string, string]> = { Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], Gm: ["G", "Bb", "D"], A: ["A", "C#", "E"], F: ["F", "A", "C"], C: ["C", "E", "G"] };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "B", "C#"].includes(r) ? o - 1 : o}`;

export const sharkScore = (): Piece => {
  const pizzMel = score({
    0: "D4:.5 r:.5 A4:.5 r:.5 F4:.5 E4:.5 D4:.5 A3:.5", 1: "Bb3:.5 r:.5 F4:.5 r:.5 D4:.5 C4:.5 Bb3:1",
    16: "D4:.25 D4:.25 A4:.5 F4:.5 D5:.5 C5:.5 A4:.5 F4:.5 E4:.5", 17: "G4:.5 Bb4:.5 D5:.5 G4:.5 A4:.5 C#5:.5 E5:1",
  }, "melody", 0.6);
  const flute = score({
    2: "D5:2 F5:1 E5:1", 3: "D5:1.5 Bb4:.5 G4:2", 4: "A4:2 C#5:1 E5:1",
    5: "F5:1 A5:1 G5:.5 F5:.5 C5:1", 6: "E5:1.5 G5:.5 C6:2",
    11: "A5:1.5 G5:.5 F5:1 C5:1", 12: "D5:1.5 F5:.5 Bb5:2", 13: "G5:1 A5:.5 G5:.5 E5:2",
  }, "melody", 0.58);
  const marimbaLead = score({
    7: "D5:.5 F5:.25 E5:.25 D5:.5 A4:.5 r:.5 A5:.5 G5:.5 F5:.5", 8: "E5:.5 C#5:.5 A4:.5 E5:.5 r:1 A4:1",
    20: "F5:.5 A5:.5 C6:1 Bb5:.5 A5:.5 G5:1", 21: "F5:.5 G5:.5 A5:.5 Bb5:.5 D6:1 C6:1", 22: "Bb5:.5 A5:.5 G5:.5 F5:.5 E5:.5 G5:.5 C6:1", 23: "[F5 A5 C6]:1 r:3",
  }, "melody", 0.62);
  const hornMel = score({ 9: "Bb3:1.5 D4:.5 F4:2", 10: "G4:1.5 E4:.5 C4:2" }, "melody", 0.62);
  const solo = score({ 14: "D4:1 E4:1 F4:1 A4:1", 15: "Bb4:1 C5:1 D5:1 E5:1", 18: "F5:2 D5:1 Bb4:1", 19: "C5:1 E5:1 G5:2" }, "melody", 0.6);
  const reed = score({ 11: "F4:2 A4:2", 12: "Bb4:2 D4:2", 13: "C4:2 E4:2" }, "color", 0.5);
  const harp = score({
    2: "D4:.25 F4:.25 A4:.25 D5:.25 F5:.25 A5:.25 D6:.25 r:2.25", 3: "G3:.25 Bb3:.25 D4:.25 G4:.25 Bb4:.25 D5:.25 G5:.25 r:2.25", 4: "A3:.25 C#4:.25 E4:.25 A4:.25 C#5:.25 E5:.25 A5:.25 r:2.25",
    10: "r:2 C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 G5:.25 C6:.5",
    20: "F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 F5:.25 A5:.25 r:2",
  }, "color", 0.5);
  const pad = score(each([0, 1, 2, 3, 4, 5, 6, 18, 19], (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `[${r}3 ${t}3 ${f}3]:4`; }), "accomp", 0.42);
  const marimba = score(each([7, 8, 16, 17], (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `${low(r, 3)}:.5 ${f}3:.5 ${t}3:.5 ${f}3:.5 ${low(r, 3)}:.5 ${f}3:.5 ${t}3:.5 ${f}3:.5`; }), "accomp", 0.5);
  const horns = score({ 20: "[F3 A3 C4]:4", 21: "[F3 Bb3 D4]:4", 22: "[G3 Bb3 D4]:2 [G3 C4 E4]:2", 23: "[F3 A3 C4]:1 r:3" }, "accomp", 0.55);
  const strings = score({ 14: "[D3 F3 A3]:4@.55", 15: "[D3 F3 Bb3]:2@.65 [E3 G3 C4]:2@.7", 18: "[Bb2 F3 D4]:4@.6", 19: "[C3 G3 E4]:4@.85", 20: "[F3 C4 A4]:4@.7", 21: "[Bb2 F3 D4]:4@.7", 22: "[G2 D3 Bb3]:2@.7 [C3 G3 E4]:2@.75", 23: "[F2 C3 A3]:1@.7 r:3" }, "accomp", 0.5);
  const pizz = score(each([11, 12, 13, 16, 17], (b) => { const [r, , f] = TONES[chordAt(b * 4)]; const [r2, , f2] = TONES[chordAt(b * 4 + 2)]; return `${low(r, 3)}:1 ${f}3:1 ${low(r2, 3)}:1 ${f2}3:1`; }), "bass", 0.5);
  const bass = score({ ...each([...range(2, 10), 14, 15, ...range(18, 22)], (b) => {
    const half = (beat: number) => { const [r] = TONES[chordAt(beat)]; return `${low(r)}:2`; };
    return `${half(b * 4)} ${half(b * 4 + 2)}`;
  }), 23: "F2:1 r:3" }, "bass", 0.55);
  const glock = score({ 1: "r:3 A6:1", 8: "r:3 E7:1", 20: "r:3 C7:1", 23: "F7:1 r:3" }, "color", 0.45);
  const timp = score({ 9: "Bb2:1 r:3", 19: "r:2 C3:.5 C3:.5 C3:.5 C3:.5", 20: "F2:1 r:3", 23: "F2:1 r:3" }, "bass", 0.55);
  const hat = score(each([16, 17, 20, 21, 22], () => "r:.5 F#6:.5 r:.5 F#6:.5 r:.5 F#6:.5 r:.5 F#6:.5"), "drum", 0.35);
  const tri = score({ 0: "A6:1 r:3", 5: "A6:1 r:3", 11: "A6:1 r:3", 20: "A6:1 r:3", 23: "A6:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: -0.15, send: 0.35 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "marimbaLead", inst: "marimba", role: "melody", notes: marimbaLead, gainDb: 1, pan: 0.05, send: 0.3 },
    { id: "hornMel", inst: "brass", role: "melody", notes: hornMel, gainDb: -2, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -1, send: 0.4 },
    { id: "reed", inst: "woodwind", role: "color", notes: reed, gainDb: -7, pan: 0.2, send: 0.35, opts: { reed: true } },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -5, pan: -0.3, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -12, opts: { cut: 1800, attack: 0.8, release: 1.6, spread: 0.7 } },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -8, pan: 0.15, send: 0.3 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -9, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -8, pan: 0.25, send: 0.25 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -9 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -8, pan: 0.3, send: 0.45 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -9, send: 0.3 },
    { id: "hat", inst: "hat", role: "drum", notes: hat, gainDb: -16, pan: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -12, pan: -0.25, send: 0.4 },
  ];
  return {
    title: "Deep Time Voyage (D minor to F major, 106 bpm)", seed: 450, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "portal", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.4, 0.45] },
      { id: "ancient", bars: 3, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.48] },
      { id: "coast", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.45] },
      { id: "fossil", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["ostinato"], dyn: [0.45, 0.5] },
      { id: "confirm", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.55, 0.6] },
      { id: "forest", bars: 3, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.55] },
      { id: "timeline", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["sequence"], dyn: [0.5, 0.65] },
      { id: "evolve", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["arpeggio"], dyn: [0.55, 0.6] },
      { id: "deeptime", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.55, 0.8] },
      { id: "finale", bars: 4, mood: "joy", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.8, 0.85], ending: "button" },
    ] },
    parts,
  };
};
