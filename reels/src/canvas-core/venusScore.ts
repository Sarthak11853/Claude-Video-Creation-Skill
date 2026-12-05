// THE SCORE for "A Day on Venus Is Longer Than Its Year": a whimsical orchestral space adventure in
// D (lydian colour, the raised fourth G# of the E chord), 112.5 bpm (a beat = 16 frames at 30 fps,
// the nearest whole-frame beat to the brief's ~108), 4/4, 25 bars cut to the film's ten shots.
//
//   bars  0-1   hook      curious: a celesta ostinato over a soft pad, pizzicato on the offbeats
//   bars  2-5   venus     the marimba motif enters; a light ticking clock (hat) for Earth's 24 hours
//   bars  6-9   243/225   slow rising strings for the long spin, glockenspiel orbit chimes for the year
//   bars 10-12  year      the comparison builds; a comic brass "wah" on "Mind-blowing" (bar 12)
//   bars 13-14  backwards the pulse drops out: a reversed swell (noise rising into the cut)
//   bars 15-17  sunrise   a warm string and harp flourish, the motif in the strings
//   bars 18-20  117 days  a curious bell motif (celesta), sparse
//   bars 21-24  finale    full: brass and marimba, timpani, a crash, a button on bar 24
//
// The motif: A-D-E-F# (rising fourth, then steps), answered with the lydian G#; it returns in the finale.
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 25, BPM = 112.5;
const HARM: [number, string][] = [[0, "D"], [4, "E"], [8, "D"], [12, "E"], [16, "Bm"], [20, "G"], [24, "D"], [28, "A"], [32, "Bm"], [36, "G"], [40, "Em"], [44, "A"],
  [48, "D"], [52, "G"], [56, "Em"], [60, "A"], [64, "G"], [68, "D"], [72, "Bm"], [76, "E"], [80, "G"], [84, "A"], [88, "D"], [92, "G"], [94, "A"], [96, "D"]];
const TONES: Record<string, [string, string, string]> = { D: ["D", "F#", "A"], E: ["E", "G#", "B"], Bm: ["B", "D", "F#"], G: ["G", "B", "D"], A: ["A", "C#", "E"], Em: ["E", "G", "B"] };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
// low octaves: B and A sit below D, so the root is placed in octave 2 for D..G and octave 1 for A, B
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;

export const venusScore = (): Piece => {
  // celesta ostinato: chord tones climbing in eighths, the top note leaning on the next chord
  const celesta = score({ ...each(range(0, 1), (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `${r}5:.5 ${f}5:.5 ${t}6:.5 ${f}5:.5 ${r}6:.5 ${f}5:.5 ${t}6:.5 ${f}5:.5`; }),
    18: "F#6:1 r:.5 E6:.5 D6:1 r:1", 19: "G#6:1 r:.5 F#6:.5 E6:1 B5:1", 20: "D6:1 r:.5 B5:.5 G5:1 r:1", 24: "D6:1 r:3" }, "color", 0.5);
  const pad = score(each([...range(0, 9), ...range(15, 20)], (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `[${r}3 ${t}3 ${f}4]:4`; }), "accomp", 0.45);
  const pizz = score(each([...range(0, 12), ...range(21, 23)], (b) => {
    const half = (beat: number) => { const [r, t, f] = TONES[chordAt(beat)]; return `${low(r, 3)}:.5 r:.5 ${f}4:.5 ${t}4:.5`; };
    return `${half(b * 4)} ${half(b * 4 + 2)}`;
  }), "accomp", 0.5);
  const bass = score({ ...each([...range(2, 12), ...range(15, 17), ...range(21, 22)], (b) => {
    const half = (beat: number) => { const [r, , f] = TONES[chordAt(beat)]; return `${low(r)}:1 ${low(f)}:1`; };
    return `${half(b * 4)} ${half(b * 4 + 2)}`;
  }), 23: "G2:2 A1:2", 24: "D2:1 r:3" }, "bass", 0.55);
  const marimba = score({
    2: "A4:.5 D5:.5 E5:.5 F#5:.5 A5:1 r:1", 3: "G#5:.5 F#5:.5 E5:.5 B4:.5 E5:1 r:1",
    4: "B4:.5 D5:.5 F#5:.5 D5:.5 E5:1 F#5:1", 5: "G5:.5 F#5:.5 E5:.5 D5:.5 B4:1 r:1",
    10: "E5:.5 G5:.5 B5:.5 G5:.5 E5:1 r:1", 11: "C#5:.5 E5:.5 A5:.5 C#6:.5 B5:1 A5:1", 12: "F#5:.5 A5:.5 D6:.5 r:.5 A5:1 r:1",
    21: "A4:.5 D5:.5 E5:.5 F#5:.5 A5:.5 B5:.5 C#6:.5 E6:.5", 22: "D6:1 C#6:.5 B5:.5 A5:1 F#5:1", 23: "B5:.5 G5:.5 D6:.5 B5:.5 C#6:.5 A5:.5 E6:.5 C#6:.5", 24: "[D5 F#5 A5 D6]:1 r:3",
  }, "melody", 0.6);
  // Earth's day: a soft clock tick on every beat of bars 4-5 (Earth, 24 hours)
  const tick = score({ 4: "C4:1 C4:1 C4:1 C4:1", 5: "C4:1 C4:1 C4:1 C4:.5 C4:.5" }, "drum", 0.45);
  // 243 days: the strings rise slowly, a long crescendo; then they carry the motif at sunrise
  const strings = score({ 6: "[D4 F#4 A4]:4@.6", 7: "[C#4 E4 A4]:4@.7", 8: "[D4 F#4 B4]:4@.8", 9: "[D4 G4 B4]:4@.9",
    21: "[D4 F#4 A4]:4", 22: "[D4 F#4 A4]:4", 23: "[B3 D4 G4]:2 [C#4 E4 A4]:2", 24: "[D4 F#4 A4 D5]:1 r:3" }, "accomp", 0.5);
  // the long spin, sung by the violins over the swell: one slow rising line (bars 6-9), the motif at sunrise (15-17)
  const violin = score({ 6: "F#5:2 E5:1 F#5:1", 7: "A5:3 G#5:1", 8: "B5:2 A5:1 B5:1", 9: "D6:3 r:1",
    15: "A4:1 D5:1 E5:1 F#5:1", 16: "G5:2 F#5:1 E5:1", 17: "F#5:3 r:1" }, "melody", 0.6);
  const glock = score({ 8: "r:2 B6:.5 D7:.5 F#7:1", 9: "r:2 D7:.5 G7:.5 B7:1", 0: "r:3 A6:1", 21: "r:2 A6:.5 D7:.5 r:1", 24: "D7:1 r:3" }, "color", 0.5);
  // the comic brass: a cheeky low "wah-wah" under "Mind-blowing, right?"
  const brass = score({ 12: "r:2 [A3 C#4 E4]:1 [G#3 B3 D4]:1", 13: "[G3 B3 D4]:2 r:2",
    21: "[D3 F#3 A3]:2 [D3 F#3 A3 D4]:2", 22: "[F#3 A3 D4]:2 [E3 A3 C#4]:2", 23: "[D3 G3 B3]:2 [E3 A3 C#4]:2", 24: "[D3 F#3 A3 D4]:1 r:3" }, "inner", 0.55);
  const harp = score({ 15: "D3:.25 A3:.25 D4:.25 F#4:.25 A4:.25 D5:.25 F#5:.25 A5:.25 r:2", 17: "D4:.25 F#4:.25 A4:.25 D5:.25 F#5:.25 A5:.25 D6:.25 r:.25 r:2" }, "color", 0.5);
  const swell = score({ 14: "r:1 C4:3" }, "drum", 0.6);
  const crash = score({ 21: "C4:2 r:2", 24: "C4:1 r:3" }, "drum", 0.7);
  const timp = score({ 20: "r:2 A2:.5 A2:.5 A2:.5 A2:.5", 21: "A2:1 r:3", 23: "r:2 A2:1 A2:1", 24: "D3:1 r:3" }, "bass", 0.65);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "color", notes: celesta, gainDb: -7, pan: 0.2, send: 0.4 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -10, opts: { cut: 2200, attack: 0.6, release: 1.4, spread: 0.6 } },
    { id: "pizz", inst: "softPluck", role: "accomp", notes: pizz, gainDb: -9, pan: -0.25, send: 0.25 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -7 },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: 2, pan: 0.1, send: 0.25 },
    { id: "tick", inst: "hat", role: "drum", notes: tick, gainDb: -14, pan: 0.3 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -9, send: 0.45 },
    { id: "violin", inst: "bowedSolo", role: "melody", notes: violin, gainDb: 0, send: 0.4 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -7, pan: 0.3, send: 0.4 },
    { id: "brass", inst: "brass", role: "inner", notes: brass, gainDb: -8, pan: -0.1, send: 0.35 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -4, pan: -0.3, send: 0.4 },
    { id: "swell", inst: "noiseDrum", role: "drum", notes: swell, gainDb: -18, send: 0.5 },
    { id: "crash", inst: "noiseDrum", role: "drum", notes: crash, gainDb: -14, send: 0.3 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -7, send: 0.3 },
  ];
  return {
    title: "Venus Time (D lydian, 112.5 bpm)", seed: 243, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "playful", tempo: BPM, meter: "4/4", sections: [
      { id: "hook", bars: 2, mood: "curious", key: "D", mode: "lydian", melody: ["ostinato"], dyn: [0.4, 0.45] },
      { id: "venus", bars: 4, mood: "curious", key: "D", mode: "major", melody: ["hook"], dyn: [0.5, 0.55] },
      { id: "spin", bars: 4, mood: ["curious", "awe", 0.5], key: "D", mode: "major", melody: ["stepwise"], dyn: [0.45, 0.65] },
      { id: "year", bars: 3, mood: "playful", key: "D", mode: "major", melody: ["callResponse"], dyn: [0.55, 0.65] },
      { id: "back", bars: 2, mood: "curious", key: "D", mode: "major", melody: ["drone"], dyn: [0.35, 0.45] },
      { id: "sunrise", bars: 3, mood: "hopeful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.55, 0.65] },
      { id: "bells", bars: 3, mood: "curious", key: "D", mode: "lydian", melody: ["hook"], dyn: [0.45, 0.55] },
      { id: "finale", bars: 4, mood: "joy", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.8, 0.85], ending: "button" },
    ] },
    parts,
  };
};
