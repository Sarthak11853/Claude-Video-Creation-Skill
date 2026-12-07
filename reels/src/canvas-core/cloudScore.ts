// THE SCORE for "A Cloud Can Weigh 500,000 Kilograms!": a playful orchestral science-adventure score. It
// opens on a curious E minor question, turns to G major for the reveal, sparkles inside the cloud, builds
// with the strings to the billion cubic metres, softens to a curious flute for "why does it float?", climbs
// with the rising air, patters with the rain and ends in a joyful G major button.
// 1800/17 = 105.9 bpm (a beat = 17 frames; the brief asked for ~105), 4/4, 28.75 bars cut to the ten shots.
//
//   bars  0-1   mystery    plucked question in E minor
//   bars  2-4   scale      bright horns: 500,000 kg
//   bars  5-7   inside     glockenspiel sparkle: the droplets
//   bars  8-10  gram       soft marimba: half a gram
//   bars 11-14  billion    strings climb, bar by bar
//   bars 15-16  tonnes     a triumphant horn call
//   bars 17-19  float      curious flute over a hush
//   bars 20-21  rising     an ascending flute line
//   bars 22-24  rain       marimba raindrops and a shaker
//   bars 25-28  finale     everyone, joyful; the button lands right after the last word
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 29, BPM = 1800 / 17;
const HARM: [number, string][] = [[0, "Em"], [4, "C"], [8, "G"], [12, "D"], [16, "Em"], [18, "C"], [20, "C"], [24, "G"], [28, "Am"], [30, "D"],
  [32, "G"], [36, "Em"], [40, "C"], [42, "D"], [44, "C"], [48, "D"], [52, "Em"], [56, "C"], [58, "D"], [60, "G"], [64, "C"], [66, "D"],
  [68, "Em"], [72, "C"], [76, "Am"], [78, "B"], [80, "C"], [84, "D"], [88, "Em"], [92, "C"], [96, "G"], [98, "D"],
  [100, "G"], [104, "C"], [106, "D"], [108, "Am"], [110, "D"], [112, "G"]];
const TONES: Record<string, [string, string, string]> = { Em: ["E", "G", "B"], C: ["C", "E", "G"], G: ["G", "B", "D"], D: ["D", "F#", "A"], Am: ["A", "C", "E"], B: ["B", "D#", "F#"] };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;

export const cloudScore = (): Piece => {
  const pizzMel = score({ 0: "B4:.5 r:.5 E5:.5 F#5:.5 G5:1 F#5:.5 E5:.5", 1: "E5:.5 r:.5 C5:.5 D5:.5 E5:.5 A4:.5 B4:1" }, "melody", 0.6);
  const hornMel = score({ 2: "G4:1 B4:.5 D5:.5 G5:2", 3: "F#5:1 E5:.5 D5:.5 A4:2", 4: "B4:1 E5:.5 D5:.5 C5:1 E5:1",
    15: "G4:1 D5:.5 B4:.5 G5:2", 16: "E5:1 G5:1 F#5:.5 A5:.5 D6:1" }, "melody", 0.64);
  const sparkle = score({ 5: "E6:.5 D6:.5 G6:1 E6:.5 C6:.5 D6:1", 6: "B5:.5 D6:.5 A6:1 G6:.5 F#6:.5 D6:1", 7: "C6:.5 E6:.5 A6:1 F#6:.5 E6:.5 D6:1", 16: "r:3 B6:1" }, "melody", 0.55);
  const marimbaLead = score({
    8: "B4:.5 D5:.5 G5:.5 D5:.5 B4:.5 C5:.5 D5:1", 9: "G5:.5 F#5:.5 E5:.5 B4:.5 E5:.5 F#5:.5 G5:1", 10: "E5:.5 F#5:.5 G5:.5 E5:.5 F#5:.5 G5:.5 A5:1",
    22: "E5:.5 B4:.5 G4:.5 B4:.5 E5:.5 F#5:.5 G5:1", 23: "E5:.5 D5:.5 C5:.5 D5:.5 E5:.5 G5:.5 A5:1", 24: "B5:.5 A5:.5 G5:.5 A5:.5 B5:.5 A5:.5 F#5:1",
    25: "G5:.5 A5:.5 B5:1 D6:.5 C6:.5 B5:1", 26: "C6:.5 B5:.5 A5:1 B5:.5 A5:.5 F#5:1", 27: "E5:.5 F#5:.5 A5:.5 C6:.5 B5:.5 A5:.5 F#5:1", 28: "G5:1@.6 r:3",
  }, "melody", 0.62);
  const solo = score({ 11: "E4:2 G4:1 C5:1", 12: "D5:2 F#5:1 A5:1", 13: "G5:1.5 F#5:.5 E5:1 B4:1", 14: "C5:1 E5:1 F#5:1 A5:1" }, "melody", 0.6);
  const flute = score({ 17: "B4:1.5 E5:.5 G5:1 F#5:1", 18: "E5:1.5 D5:.5 C5:2", 19: "A4:1 C5:.5 E5:.5 D#5:1 B4:1",
    20: "C5:.5 D5:.5 E5:.5 G5:.5 A5:1 G5:1", 21: "F#5:.5 G5:.5 A5:.5 B5:.5 D6:2" }, "melody", 0.58);
  const harp = score({
    5: "C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 G5:.25 C6:.5 r:2", 17: "E3:.25 G3:.25 B3:.25 E4:.25 G4:.25 B4:.25 E5:.5 r:2",
    20: "C3:.25 E3:.25 G3:.25 C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 D4:.25 F#4:.25 A4:.25 D5:.25 F#5:.25 A5:.25 D6:.5",
    25: "G3:.25 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 G5:.5 r:2",
  }, "color", 0.5);
  const padHalf = (beat: number) => { const [r, t, f] = TONES[chordAt(beat)]; return `[${low(r, 3)} ${f}3 ${t}4]:2`; };
  const pad = score(each([0, 1, 5, 6, 7, 17, 18, 19, 22, 23, 24], (b) => `${padHalf(b * 4)} ${padHalf(b * 4 + 2)}`), "accomp", 0.42);
  const marimba = score(each([8, 9, 10, 25, 26, 27], (b) => { const c1 = TONES[chordAt(b * 4)], c2 = TONES[chordAt(b * 4 + 2)]; return `${low(c1[0], 3)}:.5 ${c1[2]}3:.5 ${c1[1]}3:.5 ${c1[2]}3:.5 ${low(c2[0], 3)}:.5 ${c2[2]}3:.5 ${c2[1]}3:.5 ${c2[2]}3:.5`; }), "accomp", 0.5);
  const horns = score({ 2: "[D3 G3 B3]:4", 3: "[D3 F#3 A3]:4", 15: "[D3 G3 B3]:4", 16: "[E3 G3 C4]:2 [D3 F#3 A3]:2",
    25: "[D3 G3 B3]:4@.35", 26: "[E3 G3 C4]:2@.35 [D3 F#3 A3]:2@.35", 27: "[E3 A3 C4]:2@.35 [D3 F#3 A3]:2@.35", 28: "[D3 G3 B3]:1@.35 r:3" }, "accomp", 0.55);
  const strings = score({
    11: "[C3 G3 E4]:4@.5", 12: "[D3 F#3 A3 D4]:4@.6", 13: "[E3 G3 B3 E4]:4@.7", 14: "[E3 G3 C4 E4]:2@.75 [F#3 A3 D4 F#4]:2@.85",
    15: "[G2 D3 B3 G4]:4@.85", 16: "[G3 C4 E4 G4]:2@.85 [F#3 A3 D4 A4]:2@.9",
    25: "[G2 D3 B3]:4@.45", 26: "[G3 C4 E4]:2@.45 [F#3 A3 D4]:2@.45", 27: "[E3 A3 C4]:2@.45 [F#3 A3 D4]:2@.45", 28: "[G2 D3 B3]:1@.4 r:3",
  }, "accomp", 0.5);
  const pizz = score(each([2, 3, 4, 11, 12, 13, 14, 20, 21], (b) => { const [r, , f] = TONES[chordAt(b * 4)]; const [r2, , f2] = TONES[chordAt(b * 4 + 2)]; return `${low(r, 3)}:1 ${f}3:1 ${low(r2, 3)}:1 ${f2}3:1`; }), "bass", 0.5);
  const bass = score({ ...each(range(0, 27), (b) => {
    const half = (beat: number) => { const [r] = TONES[chordAt(beat)]; return `${low(r)}:2`; };
    return `${half(b * 4)} ${half(b * 4 + 2)}`;
  }), 28: "G1:1 r:3" }, "bass", 0.55);
  const glock = score({ 1: "r:3 B6:1", 4: "r:3 E7:1", 7: "r:2 D7:1 F#7:1", 14: "r:3 A6:1", 21: "r:2 D7:1 r:1", 28: "G6:1 r:3" }, "color", 0.45);
  const timp = score({ 2: "G2:1 r:3", 14: "r:2 D2:.5 D2:.5 D2:.5 D2:.5", 15: "G2:1 r:3", 25: "G2:1@.4 r:3", 28: "G2:1@.35 r:3" }, "bass", 0.55);
  const shaker = score({ ...each([8, 9, 10], () => "r:.5 C4:.5 r:.5 C4:.5 r:.5 C4:.5 r:.5 C4:.5"),
    ...each([22, 23, 24], () => "C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25"),
    ...each([25, 26, 27], () => "r:.5 C4:.5 r:.5 C4:.5 r:.5 C4:.5 r:.5 C4:.5") }, "drum", 0.36);
  const tri = score({ 0: "A6:1 r:3", 5: "A6:1 r:3", 11: "A6:1 r:3", 15: "A6:1 r:3", 25: "A6:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: -0.15, send: 0.35 },
    { id: "hornMel", inst: "brass", role: "melody", notes: hornMel, gainDb: -1, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "sparkle", inst: "glockenspiel", role: "melody", notes: sparkle, gainDb: -3, pan: 0.1, send: 0.45 },
    { id: "marimbaLead", inst: "marimba", role: "melody", notes: marimbaLead, gainDb: 1, pan: 0.05, send: 0.3 },
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -1, send: 0.4 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -4, pan: -0.3, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -12, opts: { cut: 1800, attack: 0.8, release: 1.6, spread: 0.7 } },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -8, pan: 0.15, send: 0.3 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -8, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -8, pan: 0.25, send: 0.25 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -9 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -8, pan: 0.3, send: 0.45 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -9, send: 0.3 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -15, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -12, pan: -0.25, send: 0.4 },
  ];
  return {
    title: "Heavy Sky (E minor to G major, 106 bpm)", seed: 500, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.4, 0.45] },
      { id: "scale", bars: 3, mood: "joy", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.6, 0.65] },
      { id: "inside", bars: 3, mood: "hopeful", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.45, 0.5] },
      { id: "gram", bars: 3, mood: "curious", key: "G", mode: "major", melody: ["ostinato"], dyn: [0.45, 0.5] },
      { id: "billion", bars: 4, mood: "hopeful", key: "G", mode: "major", melody: ["sequence"], dyn: [0.5, 0.75] },
      { id: "tonnes", bars: 2, mood: "joy", key: "G", mode: "major", melody: ["hook"], dyn: [0.8, 0.85] },
      { id: "float", bars: 3, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.45] },
      { id: "rising", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.6] },
      { id: "rain", bars: 3, mood: "curious", key: "E", mode: "aeolian", melody: ["ostinato"], dyn: [0.5, 0.55] },
      { id: "finale", bars: 4, mood: "joy", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.75, 0.8], ending: "button" },
    ] },
    parts,
  };
};
