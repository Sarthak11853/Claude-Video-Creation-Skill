// THE SCORE for "The Animal That Produces Cube-Shaped Poop": a playful orchestral comedy piece in
// F major, 112.5 bpm (a beat = 16 frames), 4/4, 27 bars cut to the film's ten shots.
//
//   bars  0-2   curious    a sneaky marimba tiptoe over a soft pad: "nature's 3D printer?"
//   bars  3-5   meet       the flute: a bouncy hello for the wombat
//   bars  6-7   cubes      a comic orchestral hit, then a low reed waddle (the bassoon's part, played
//                          by the clarinet voice in its low register)
//   bars  8-9   how        curious pizzicato, one raised eyebrow of an A major chord
//   bars 10-11  secret     discovery chimes on the celesta, a triangle
//   bars 12-14  regions    light rhythmic strings, a violin line on top, a ticking hat
//   bars 15-17  squeeze    a rhythmic marimba ostinato: the squeeze
//   bars 18-19  rolling    a harp roll down the hill, the low reed tumbling after, a glock "ding"
//   bars 20-22  markers    warm woodwinds over the pad
//   bars 23-26  finale     everyone, a light snare, a button on bar 26
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 27, BPM = 112.5;
const HARM: [number, string][] = [[0, "F"], [4, "Dm"], [8, "Gm"], [10, "C"], [12, "F"], [16, "Bb"], [20, "C"], [24, "F"], [28, "C"], [32, "Dm"], [36, "Gm"], [38, "A"],
  [40, "Bb"], [44, "C"], [48, "F"], [52, "Dm"], [56, "Bb"], [58, "C"], [60, "F"], [64, "Gm"], [68, "C"], [72, "F"], [76, "Bb"], [78, "C"],
  [80, "Bb"], [84, "F"], [88, "Gm"], [90, "C"], [92, "F"], [96, "Bb"], [100, "C"], [104, "F"]];
const TONES: Record<string, [string, string, string]> = { F: ["F", "A", "C"], Dm: ["D", "F", "A"], Gm: ["G", "Bb", "D"], C: ["C", "E", "G"], Bb: ["Bb", "D", "F"], A: ["A", "C#", "E"] };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "Bb"].includes(r) ? o - 1 : o}`;

export const wombatScore = (): Piece => {
  const marimba = score({
    0: "A4:.5 C5:.5 D5:.5 C5:.5 F5:1 r:1", 1: "D5:.5 E5:.5 F5:.5 A5:.5 G5:1 F5:1", 2: "G5:.5 F5:.5 D5:.5 Bb4:.5 C5:.5 E5:.5 G5:1",
    ...each([15, 16, 17], (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `${r}4:.5 ${t}4:.5 ${f}4:.5 ${r}5:.5 ${f}4:.5 ${t}4:.5 ${r}4:1`; }),
  }, "melody", 0.6);
  const marimbaLead = score({ 23: "F5:.5 G5:.5 A5:.5 C6:.5 A5:.5 G5:.5 F5:1", 24: "Bb5:.5 D6:.5 C6:.5 A5:.5 Bb5:.5 D6:.5 F6:1", 25: "E6:.5 C6:.5 D6:.5 Bb5:.5 G5:.5 C6:.5 Bb5:.5 E5:.5", 26: "[F5 A5 C6 F6]:1 r:3" }, "melody", 0.64);
  const flute = score({ 3: "C6:.5 A5:.5 F5:.5 A5:.5 C6:1 D6:1", 4: "D6:.5 C6:.5 Bb5:.5 D6:.5 C6:1.5 r:.5", 5: "E6:.5 C6:.5 D6:.5 Bb5:.5 G5:1 r:1",
    20: "F5:1.5 G5:.5 A5:1 Bb5:1", 21: "A5:1.5 G5:.5 F5:2", 22: "D5:1 Bb4:1 C5:1 E5:1" }, "melody", 0.58);
  const reed = score({ 6: "r:1 A3:.5 Bb3:.5 C4:.5 A3:.5 F4:1", 7: "G4:.5 E4:.5 C4:.5 D4:.5 E4:1 r:1", 18: "r:2 F4:1 E4:.5 Eb4:.5", 19: "D4:1 C4:.5 Bb3:.5 C4:2" }, "melody", 0.6);
  const pizzMel = score({ 8: "D4:.5 r:.5 F4:.5 A4:.5 r:.5 D5:.5 C5:1", 9: "Bb4:.5 r:.5 G4:.5 r:.5 A4:.5 C#5:.5 E5:1" }, "melody", 0.62);
  const celesta = score({ 10: "F5:.5 Bb5:.5 D6:1 C6:.5 Bb5:.5 F5:1", 11: "G5:.5 C6:.5 E6:1 D6:.5 C6:.5 G5:1" }, "melody", 0.56);
  const solo = score({ 12: "A4:1 C5:1 F5:1.5 E5:.5", 13: "D5:1 F5:1 A5:2", 14: "Bb4:1 D5:.5 F5:.5 E5:1 G5:1" }, "melody", 0.6);
  const strings = score({ 6: "[F3 C4 A4 F5]:1 r:3",
    ...each([12, 13, 14], (b) => { const half = (beat: number) => { const [r, t, f] = TONES[chordAt(beat)]; return `[${r}3 ${t}3 ${f}3]:.5 r:.5 [${r}3 ${t}3 ${f}3]:.5 r:.5`; }; return `${half(b * 4)} ${half(b * 4 + 2)}`; }),
    23: "[F3 C4 A4]:4@.7", 24: "[Bb3 D4 F4]:4@.7", 25: "[C4 E4 G4]:4@.75", 26: "[F3 C4 F4 A4]:1@.75 r:3" }, "accomp", 0.5);
  const pad = score(each([0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 20, 21, 22], (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `[${r}3 ${t}3 ${f}3]:4`; }), "accomp", 0.4);
  const harp = score({ 3: "F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 F5:.25 A5:.25 r:2", 18: "C6:.25 A5:.25 F5:.25 C5:.25 A4:.25 F4:.25 C4:.25 A3:.25 r:2", 23: "F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 F5:.25 A5:.25 r:2" }, "color", 0.5);
  const pizz = score(each([...range(3, 5), ...range(15, 19), ...range(23, 25)], (b) => { const half = (beat: number) => { const [r, , f] = TONES[chordAt(beat)]; return `${low(r, 3)}:.5 r:.5 ${f}3:.5 r:.5`; }; return `${half(b * 4)} ${half(b * 4 + 2)}`; }), "bass", 0.5);
  const bass = score({ ...each([...range(0, 2), ...range(8, 14), ...range(20, 25)], (b) => {
    const half = (beat: number) => { const [r, , f] = TONES[chordAt(beat)]; return `${low(r)}:1 ${low(f)}:1`; };
    return `${half(b * 4)} ${half(b * 4 + 2)}`;
  }), 6: "F2:1 r:3", 26: "F2:1 r:3" }, "bass", 0.55);
  const glock = score({ 2: "r:3 C7:1", 6: "A6:1 r:3", 11: "r:3 G7:1", 19: "r:3 C7:1", 26: "F7:1 r:3" }, "color", 0.45);
  const timp = score({ 6: "F2:1 r:3", 25: "r:2 C3:.5 C3:.5 C3:.5 C3:.5", 26: "F2:1 r:3" }, "bass", 0.6);
  const hat = score(each([12, 13, 14, 15, 16, 17], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.35);
  const snare = score({ 23: "r:1 C4:1 r:1 C4:1", 24: "r:1 C4:1 r:1 C4:1", 25: "r:1 C4:1 r:1 C4:.5 C4:.5" }, "drum", 0.45);
  const tri = score({ 10: "C5:1 r:3", 26: "C5:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: 0, pan: 0.1, send: 0.3 },
    { id: "marimbaLead", inst: "marimba", role: "melody", notes: marimbaLead, gainDb: 1, pan: 0.05, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "reed", inst: "woodwind", role: "melody", notes: reed, gainDb: 0, pan: -0.15, send: 0.25, opts: { reed: true } },
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: 0.15, send: 0.3 },
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -2, pan: 0.2, send: 0.45 },
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -1, send: 0.35 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.4 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -12, opts: { cut: 1800, attack: 0.6, release: 1.4, spread: 0.6 } },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -6, pan: -0.3, send: 0.4 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -9, pan: 0.25, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -8 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -9, pan: 0.3, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -8, send: 0.3 },
    { id: "hat", inst: "hat", role: "drum", notes: hat, gainDb: -16, pan: 0.3 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -12, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Square Deal (F major, 112.5 bpm)", seed: 73, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "playful", tempo: BPM, meter: "4/4", sections: [
      { id: "curious", bars: 3, mood: "curious", key: "F", mode: "major", melody: ["hook"], dyn: [0.45, 0.5] },
      { id: "meet", bars: 3, mood: "joy", key: "F", mode: "major", melody: ["hook"], dyn: [0.55, 0.6] },
      { id: "cubes", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.7, 0.5] },
      { id: "how", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["arpeggio"], dyn: [0.45, 0.5] },
      { id: "secret", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["arpeggio"], dyn: [0.5, 0.55] },
      { id: "regions", bars: 3, mood: "curious", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.55] },
      { id: "squeeze", bars: 3, mood: "curious", key: "F", mode: "major", melody: ["ostinato"], dyn: [0.55, 0.6] },
      { id: "rolling", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.5] },
      { id: "markers", bars: 3, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.45, 0.5] },
      { id: "finale", bars: 4, mood: "joy", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.75, 0.8], ending: "button" },
    ] },
    parts,
  };
};
