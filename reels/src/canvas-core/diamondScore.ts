// THE SCORE for "Could It Rain Diamonds on Other Planets?": a cinematic, playful space-adventure piece in
// A minor turning to C major, 1800/17 = 105.9 bpm (a beat = 17 frames), 4/4, 25 bars cut to the ten shots.
//
//   bars  0-1   hook       a celesta sparkle over a soft pad: "diamonds might rain?"
//   bars  2-3   giants     mysterious pad, a low bass walking under the two ice giants
//   bars  4-5   deep       a low marimba pulse as we dive into the cutaway
//   bars  6-8   molecule   curious pizzicato, a little hopping line
//   bars  9-11  pressure   the strings rise and a timpani roll squeezes into the cut
//   bars 12-13  form       a bright glockenspiel and celesta chime: a diamond appears
//   bars 14-16  sink       a flowing violin line falls, the harp falls with it
//   bars 17-19  lab        a rhythmic marimba and pizzicato pulse, a flute above it
//   bars 20-21  reflect    a soft flute melody over the pad
//   bars 22-24  finale     everyone, uplifting, a button on bar 24
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 25, BPM = 1800 / 17;
const HARM: [number, string][] = [[0, "Am"], [4, "F"], [8, "Dm"], [12, "E"], [16, "Am"], [20, "F"], [24, "C"], [28, "G"], [32, "Am"], [36, "F"], [40, "G"], [44, "E"],
  [48, "C"], [52, "G"], [56, "Am"], [60, "F"], [64, "Dm"], [66, "E"], [68, "C"], [72, "G"], [76, "Am"], [80, "F"], [84, "G"], [88, "C"], [92, "F"], [94, "G"], [96, "C"]];
const TONES: Record<string, [string, string, string]> = { Am: ["A", "C", "E"], F: ["F", "A", "C"], Dm: ["D", "F", "A"], E: ["E", "G#", "B"], C: ["C", "E", "G"], G: ["G", "B", "D"] };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G#"].includes(r) ? o - 1 : o}`;

export const diamondScore = (): Piece => {
  const celesta = score({
    0: "A5:.5 C6:.5 E6:.5 D6:.25 C6:.25 B5:1 E6:1", 1: "F6:.5 E6:.5 C6:.5 A5:.5 C6:1.5 r:.5",
    12: "C6:.25 E6:.25 G6:.5 r:.5 E6:.5 C7:2", 13: "B6:.25 G6:.25 D6:.5 r:.5 G6:.5 B6:2",
  }, "melody", 0.55);
  const pad = score(each([0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 14, 15, 20, 21], (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `[${r}3 ${t}3 ${f}3]:4`; }), "accomp", 0.42);
  const marimba = score({
    4: "A3:.5 A3:.5 E4:.5 A3:.5 C4:.5 A3:.5 E4:1", 5: "F3:.5 F3:.5 C4:.5 F3:.5 A3:.5 F3:.5 C4:1",
    ...each([17, 18, 19], (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `${r}4:.5 ${f}4:.5 ${t}5:.5 ${f}4:.5 ${r}4:.5 ${f}4:.5 ${t}5:.5 ${f}4:.5`; }),
  }, "accomp", 0.55);
  const marimbaLead = score({ 22: "C5:.5 D5:.5 E5:.5 G5:.5 A5:.5 G5:.5 E5:1", 23: "F5:.5 G5:.5 A5:1 B5:.5 C6:.5 D6:1", 24: "[E5 G5 C6]:1 r:3" }, "melody", 0.62);
  const pizzMel = score({ 6: "C4:.5 r:.5 G4:.5 E4:.5 r:.5 C5:.5 G4:1", 7: "D4:.5 r:.5 B4:.5 G4:.5 r:.5 D5:.5 B4:1", 8: "E5:.5 C5:.5 A4:.5 E4:.5 C5:1 A4:1" }, "melody", 0.6);
  const pizz = score(each([17, 18, 19], (b) => { const [r, , f] = TONES[chordAt(b * 4)]; return `${low(r, 3)}:1 ${f}3:1 ${low(r, 3)}:1 ${f}3:1`; }), "bass", 0.5);
  const solo = score({ 9: "A4:2 C5:1 D5:1", 10: "D5:2 E5:1 G5:1", 11: "G#5:2 B5:2", 14: "E5:1 C5:.5 A4:.5 B4:2", 15: "C5:1 A4:.5 F4:.5 G4:2", 16: "F4:1 D4:1 E4:2" }, "melody", 0.6);
  const harp = score({
    14: "A5:.5 E5:.5 C5:.5 A4:.5 E4:.5 C4:.5 A3:1", 15: "F5:.5 C5:.5 A4:.5 F4:.5 C4:.5 A3:.5 F3:1",
    22: "C3:.25 E3:.25 G3:.25 C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 r:2",
  }, "color", 0.5);
  const flute = score({ 18: "r:2 D6:1 B5:1", 19: "C6:2 E6:2", 20: "C5:1.5 A4:.5 F5:2", 21: "D5:1.5 B4:.5 G5:2", }, "melody", 0.58);
  const strings = score({ 9: "[F3 A3 C4]:4@.6", 10: "[G3 B3 D4]:4@.75", 11: "[E3 G#3 B3 E4]:4@.9", 12: "[C4 E4 G4]:4", 13: "[B3 D4 G4]:4", 16: "[D3 F3 A3]:2 [E3 G#3 B3]:2", 22: "[C3 G3 E4]:4@.8", 23: "[F3 A3 C4]:2@.8 [G3 B3 D4]:2@.8", 24: "[C3 G3 C4 E4]:1@.7 r:3" }, "accomp", 0.5);
  const bass = score({ ...each([...range(2, 3), ...range(6, 15), 20, 21, 22], (b) => {
    const half = (beat: number) => { const [r, , f] = TONES[chordAt(beat)]; return `${low(r)}:1 ${low(f)}:1`; };
    return `${half(b * 4)} ${half(b * 4 + 2)}`;
  }), 16: "D2:2 E2:2", 23: "F2:2 G2:2", 24: "C2:1 r:3" }, "bass", 0.55);
  const glock = score({ 1: "r:3 E7:1", 12: "C7:1 r:1 G7:1 r:1", 13: "r:2 D7:.5 G7:.5 B6:1", 24: "C7:1 r:3" }, "color", 0.45);
  const timp = score({ 11: "r:2 E2:.5 E2:.5 E2:.5 E2:.5", 12: "C3:1 r:3", 21: "r:2 G2:.5 G2:.5 G2:.5 G2:.5", 22: "C3:1 r:3", 24: "C3:1 r:3" }, "bass", 0.55);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -2, pan: 0.15, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -11, opts: { cut: 1800, attack: 0.8, release: 1.6, spread: 0.7 } },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -6, pan: 0.1, send: 0.3 },
    { id: "marimbaLead", inst: "marimba", role: "melody", notes: marimbaLead, gainDb: 1, pan: 0.05, send: 0.3 },
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: -0.15, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -8, pan: 0.25, send: 0.25 },
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -1, send: 0.4 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -5, pan: -0.3, send: 0.4 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -8 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -8, pan: 0.3, send: 0.45 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -8, send: 0.3 },
  ];
  return {
    title: "Ice Giant Sparkle (A minor to C major, 106 bpm)", seed: 61, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "playful", tempo: BPM, meter: "4/4", sections: [
      { id: "hook", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["hook"], dyn: [0.45, 0.5] },
      { id: "giants", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.45] },
      { id: "deep", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["ostinato"], dyn: [0.4, 0.45] },
      { id: "molecule", bars: 3, mood: "curious", key: "C", mode: "major", melody: ["arpeggio"], dyn: [0.5, 0.5] },
      { id: "pressure", bars: 3, mood: "hopeful", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.45, 0.7] },
      { id: "form", bars: 2, mood: "joy", key: "C", mode: "major", melody: ["arpeggio"], dyn: [0.65, 0.6] },
      { id: "sink", bars: 3, mood: "curious", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.5, 0.45] },
      { id: "lab", bars: 3, mood: "curious", key: "C", mode: "major", melody: ["ostinato"], dyn: [0.5, 0.55] },
      { id: "reflect", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.45, 0.5] },
      { id: "finale", bars: 3, mood: "joy", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.8, 0.85], ending: "button" },
    ] },
    parts,
  };
};
