// THE SCORE for "Lightning Is Hotter Than the Sun's Surface!": a curious cinematic orchestral score. A
// mysterious pizzicato question in D minor, a warm brass swell for the Sun in F, a sharp accent on the
// 28,000 degrees, a playful rising marimba for "five times", a plucked ostinato for the charges, a low drum
// hit on the discharge, strings building through the heating, a timpani roll into the thunder, a majestic
// swell for the Sun's core and a cheerful F major button.
// 112.5 bpm (a beat = 16 frames; the brief asked for ~110), 4/4, 30 bars cut to the ten shots.
//
//   bars  0-2   mystery     pizzicato question, D minor
//   bars  3-4   sun         warm brass swell, F
//   bars  5-7   lightning   tremolo strings, brass stab on the 28,000 (bar 6 beat 3)
//   bars  8-10  times       rising marimba
//   bars 11-12  charge      plucked ostinato, flute
//   bars 13-15  discharge   suspense, low drum hit on bar 15
//   bars 16-18  heat        strings build
//   bars 19-21  thunder     timpani roll into bar 21
//   bars 22-24  core        majestic brass and strings
//   bars 25-29  finale      cheerful; the button lands on bar 29, after the last word
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 30, BPM = 112.5;
const HARM: [number, string][] = [[0, "Dm"], [4, "Bb"], [8, "Gm"], [10, "A"], [12, "F"], [16, "Bb"], [18, "C"], [20, "Dm"], [24, "Bb"], [28, "A"],
  [32, "F"], [36, "C"], [40, "Dm"], [42, "C"], [44, "Dm"], [48, "Gm"], [52, "Bb"], [56, "A"], [60, "Dm"], [64, "Gm"], [68, "Bb"], [72, "C"],
  [76, "Dm"], [80, "Bb"], [84, "A"], [88, "Bb"], [92, "F"], [96, "C"], [100, "F"], [104, "Dm"], [108, "Bb"], [110, "C"], [112, "F"]];
const TONES: Record<string, [string, string, string]> = { Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], Gm: ["G", "Bb", "D"], A: ["A", "C#", "E"], F: ["F", "A", "C"], C: ["C", "E", "G"] };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "B"].includes(r) ? o - 1 : o}`;

export const lightningScore = (): Piece => {
  const pizzMel = score({ 0: "D4:.5 r:.5 A4:.5 r:.5 F4:.5 G4:.5 A4:1", 1: "Bb4:.5 r:.5 D5:.5 C5:.5 Bb4:.5 A4:.5 F4:1", 2: "G4:.5 Bb4:.5 D5:.5 r:.5 C#5:.5 E5:.5 A4:1" }, "melody", 0.6);
  const hornMel = score({ 3: "F4:1.5 A4:.5 C5:2", 4: "D5:1 C5:.5 Bb4:.5 C5:1 E5:1",
    15: "D5:1 r:1 A4:.5 D5:.5 F5:1", 19: "A4:2 F4:1 D4:1", 20: "D4:1 F4:.5 Bb4:.5 A4:1 F4:1", 21: "E4:3 r:1",
    22: "D5:1 F5:1 Bb5:2", 23: "A5:1.5 G5:.5 F5:1 C5:1", 24: "E5:1 G5:1 C6:2" }, "melody", 0.66);
  const solo = score({ 5: "D5:2 F5:1 E5:1", 6: "D5:.5 C#5:.5 r:1 F5:.5 G5:.5 A5:1", 7: "A5:1 G5:.5 F5:.5 E5:2",
    16: "G4:1.5 A4:.5 Bb4:1 D5:1", 17: "D5:1.5 F5:.5 Bb4:1 F5:1", 18: "E5:1 G5:1 C6:1.5 Bb5:.5" }, "melody", 0.6);
  const marimbaLead = score({
    8: "F4:.75 A4:.25 C5:1 D5:.75 C5:.25 F5:1", 9: "E5:.75 G5:.25 C5:.5 E5:.5 G5:1.5 Bb5:.5", 10: "A5:.75 F5:.25 D5:1 E5:.75 C5:.25 G5:1",
    25: "C5:.75 F5:.25 A5:1 G5:.75 A5:.25 C6:1", 26: "D6:.75 A5:.25 F5:1 E5:.5 F5:.5 D5:1", 27: "Bb4:.75 D5:.25 F5:.5 Bb5:.5 C6:1 G5:1", 28: "F5:.5 G5:.5 A5:.75 C6:.25 A5:1 F5:1", 29: "F5:1@.55 r:3",
  }, "melody", 0.62);
  const flute = score({ 11: "A4:1 D5:.5 E5:.5 F5:1 E5:1", 12: "D5:1 Bb4:.5 G4:.5 Bb4:1 D5:1", 13: "F5:1.5 D5:.5 Bb4:2", 14: "C#5:1 E5:1 A5:2" }, "melody", 0.56);
  const shimmer = score({ 2: "r:3 A6:1", 5: "D7:.25 A6:.25 F6:.25 D6:.25 r:3", 7: "r:2 E7:.5 C#7:.5 A6:1", 14: "r:2 E7:.25 C#7:.25 A6:.25 E6:.25 r:1", 18: "r:3 G6:1", 24: "r:2 C7:.5 G6:.5 E6:1", 29: "F6:1 r:3" }, "color", 0.42);
  const pad = score(each([0, 1, 2, 11, 12, 13, 14], (b) => { const half = (beat: number) => { const [r, t, f] = TONES[chordAt(beat)]; return `[${low(r, 3)} ${f}3 ${t}4]:2`; }; return `${half(b * 4)} ${half(b * 4 + 2)}`; }), "accomp", 0.4);
  const marimba = score(each([8, 9, 10, 25, 26, 27, 28], (b) => { const c1 = TONES[chordAt(b * 4)], c2 = TONES[chordAt(b * 4 + 2)]; return `${low(c1[0], 3)}:.5 ${c1[2]}3:.5 ${c1[1]}4:.5 ${c1[2]}3:.5 ${low(c2[0], 3)}:.5 ${c2[2]}3:.5 ${c2[1]}4:.5 ${c2[2]}3:.5`; }), "accomp", 0.48);
  const horns = score({ 3: "[C3 F3 A3]:4", 4: "[D3 F3 Bb3]:2 [C3 E3 G3]:2", 5: "[D3 F3 A3]:4@.6", 6: "r:2 [D3 A3 F4]:1@1 r:1", 7: "[C#3 E3 A3]:4@.75", 8: "[C3 F3 A3]:1@.8 r:3", 15: "[D3 F3 A3]:1@.8 r:3",
    22: "[D3 F3 Bb3]:4@.7", 23: "[F3 A3 C4]:4@.7", 24: "[C3 E3 G3]:4@.75", 25: "[C3 F3 A3]:4@.4", 26: "[D3 F3 A3]:4@.4", 27: "[D3 F3 Bb3]:2@.4 [C3 E3 G3]:2@.4", 28: "[C3 F3 A3]:4@.4", 29: "[C3 F3 A3]:1@.45 r:3" }, "accomp", 0.55);
  const strings = score({
    5: "[D3 A3 F4]:4@.7", 6: "[D3 Bb3 F4]:2@.8 [D3 A3 F4]:2@.9", 7: "[C#3 A3 E4]:4@.85",
    16: "[G2 D3 Bb3]:4@.45", 17: "[Bb2 F3 D4]:4@.55", 18: "[C3 G3 E4]:4@.65",
    22: "[Bb2 F3 D4]:4@.6", 23: "[C3 A3 F4]:4@.6", 24: "[C3 G3 E4]:4@.65",
    25: "[F2 C3 A3]:4@.4", 26: "[D3 A3 F4]:4@.4", 27: "[Bb2 F3 D4]:2@.4 [C3 G3 E4]:2@.4", 28: "[F2 C3 A3]:4@.4", 29: "[F2 C3 A3]:1@.4 r:3",
  }, "accomp", 0.5);
  const pizz = score(each([3, 4, 11, 12, 13, 14, 19, 20], (b) => { const [r, , f] = TONES[chordAt(b * 4)]; const [r2, , f2] = TONES[chordAt(b * 4 + 2)]; return `r:.5 ${f}3:.5 r:.25 ${low(r, 3)}:.25 ${f}3:.5 r:.5 ${f2}3:.5 r:.25 ${low(r2, 3)}:.25 ${f2}3:.5`; }), "bass", 0.48);
  const bass = score({ ...each(range(0, 28), (b) => { const r1 = low(TONES[chordAt(b * 4)][0]), r2 = low(TONES[chordAt(b * 4 + 2)][0]); return `${r1}:1.5 ${r1}:.5 ${r2}:2`; }), 29: "F1:1 r:3" }, "bass", 0.52);
  const timp = score({ 5: "D2:1 r:3", 6: "r:2 D2:.5 r:1.5", 15: "D2:1 r:3", 20: "r:2 A2:.25 A2:.25 A2:.25 A2:.25 A2:.25 A2:.25 A2:.25 A2:.25", 21: "A2:1 r:3", 22: "D2:1 r:3", 7: "r:2 A2:.25 A2:.25 A2:.25 A2:.25 A2:1", 29: "F2:1@.4 r:3" }, "bass", 0.58);
  const drum = score({ ...each([11, 12, 13], () => "C4:1 r:.5 C4:.5 C4:1 r:1"), 14: "C4:1 r:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5", 15: "C4:1 r:3", 19: "C4:1 r:1 C4:1 r:1", 20: "C4:1 r:1 C4:.5 C4:.5 C4:.5 C4:.5" }, "drum", 0.5);
  const shaker = score(each([8, 9, 10, 25, 26, 27, 28], () => "r:.5 C4:.5 r:.5 C4:.5 r:.5 C4:.5 r:.5 C4:.5"), "drum", 0.34);
  const parts: Part[] = [
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: -0.15, send: 0.35 },
    { id: "hornMel", inst: "brass", role: "melody", notes: hornMel, gainDb: -1, send: 0.4, opts: { type: "horn", bright: 0.7 } },
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -1, send: 0.4 },
    { id: "marimbaLead", inst: "marimba", role: "melody", notes: marimbaLead, gainDb: -1, pan: 0.05, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "shimmer", inst: "fmBell", role: "color", notes: shimmer, gainDb: -7, pan: 0.3, send: 0.55 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -12, opts: { cut: 1600, attack: 0.8, release: 1.6, spread: 0.7 } },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -8, pan: 0.15, send: 0.3 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -8, send: 0.4, opts: { type: "horn", bright: 0.7 } },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -8, pan: 0.25, send: 0.25 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -9 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -8, send: 0.3 },
    { id: "drum", inst: "kick", role: "drum", notes: drum, gainDb: -12, opts: { piece: "dum" } },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -16, pan: 0.2, opts: { piece: "shaker" } },
  ];
  return {
    title: "Hotter Than the Sun (D minor to F major, 112.5 bpm)", seed: 2800, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 3, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.4, 0.45] },
      { id: "sun", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.55, 0.6] },
      { id: "lightning", bars: 3, mood: "tension", key: "D", mode: "harmonicMinor", melody: ["hook"], dyn: [0.7, 0.85] },
      { id: "times", bars: 3, mood: "joy", key: "F", mode: "major", melody: ["arpeggio"], dyn: [0.6, 0.65] },
      { id: "charge", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["ostinato"], dyn: [0.45, 0.5] },
      { id: "discharge", bars: 3, mood: "tension", key: "D", mode: "harmonicMinor", melody: ["stepwise"], dyn: [0.5, 0.7] },
      { id: "heat", bars: 3, mood: "hopeful", key: "D", mode: "aeolian", melody: ["sequence"], dyn: [0.5, 0.7] },
      { id: "thunder", bars: 3, mood: "tension", key: "D", mode: "harmonicMinor", melody: ["stepwise"], dyn: [0.6, 0.7] },
      { id: "core", bars: 3, mood: "awe", key: "F", mode: "major", melody: ["sequence"], dyn: [0.65, 0.75] },
      { id: "finale", bars: 5, mood: "joy", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.6, 0.65], ending: "button" },
    ] },
    parts,
  };
};
