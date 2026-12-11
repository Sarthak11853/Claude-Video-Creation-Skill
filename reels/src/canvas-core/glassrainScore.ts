// THE SCORE for "The Planet Where It May Rain Glass Sideways!": a mysterious cinematic orchestral adventure, D minor
// (the strange blue world, the heat, the particles, the winds and the storm) opening to F major (the evidence and the
// uplifting finale), 112.5 bpm (a beat = 16 frames, the nearest whole-frame beat to the brief's ~110), 4/4, 20 bars cut
// to the film's ten shots. Celesta, pizzicato strings, low strings, soft synth pads and light percussion, as the brief
// asks, with flute, harp, glockenspiel and brass for colour.
//
// The motif: droplets sliding down and swept along (A F D E F G A). In F major for the finale (C A F G A Bb C).
//
//   bars  0-1   curious     celesta states the motif over pizzicato and the pad
//   bars  2-3   reveal      warm strings enter, a harp sweep, the giant planet
//   bar   4     contrast    a playful flute in F major: not another Earth
//   bars  5-6   heat        a low brass swell over pulsing strings and timpani
//   bars  7-8   particles   delicate celesta and glockenspiel
//   bars  9-10  droplets    rising shimmering strings, flute and harp
//   bars 11-12  winds       rapid percussion builds under the strings
//   bar   13    storm       the dramatic peak: brass, timpani, snare rolls
//   bars 14-15  evidence    a curious, hopeful celesta melody
//   bars 16-19  finale      a bright uplifting orchestra in F major, a button on bar 19
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 20, BPM = 112.5;
const BAR: [string, string][] = [["Dm", "Dm"], ["Bb", "A"], ["Dm", "F"], ["Bb", "C"], ["F", "C"], ["Dm", "Bb"], ["Gm", "A"], ["Dm", "Bb"], ["F", "C"], ["Bb", "C"],
  ["Dm", "A"], ["Dm", "C"], ["Bb", "A"], ["Gm", "A"], ["Dm", "Bb"], ["Gm", "C"], ["F", "C"], ["Dm", "Bb"], ["F", "C"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], C: ["C", "E", "G"], A: ["A", "C#", "E"], F: ["F", "A", "C"], Gm: ["G", "Bb", "D"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb"].includes(r) ? o - 1 : o}`;
/** a close chord voiced upward from its root at octave o, so nothing sits under the root */
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const glassrainScore = (): Piece => {
  const celesta = score({ 0: "A5:.5 F5:.5 D5:.5 E5:.5 F5:.5 G5:.5 A5:1", 1: "Bb5:.5 A5:.5 F5:.5 D5:.5 C#5:.5 E5:.5 A4:1",
    7: "D6:.5 A5:.5 F5:.5 A5:.5 D6:1 r:1", 8: "C6:.5 A5:.5 F5:.5 A5:.5 G5:.5 E5:.5 C5:1",
    14: "A5:.5 F5:.5 D5:.5 E5:.5 F5:.5 D5:.5 Bb4:1", 15: "G5:.5 Bb5:.5 D6:.5 Bb5:.5 C6:.5 E5:.5 G5:1" }, "melody", 0.55);
  const flute = score({ 4: "C6:.5 A5:.5 F5:.5 C5:.5 E5:.5 G5:.5 C6:1", 9: "F5:1 G5:1 E5:1.5 G5:.5", 10: "F5:1 A5:1 C#6:1.5 A5:.5",
    16: "C6:.5 A5:.5 F5:.5 G5:.5 A5:.5 Bb5:.5 C6:1", 17: "D6:.5 C6:.5 A5:.5 F5:.5 F5:.5 D5:.5 Bb4:1", 18: "A5:.5 C6:.5 F6:.5 C6:.5 E6:.5 D6:.5 C6:1", 19: "F6:1 r:3" }, "melody", 0.56);
  const horn = score({ 5: "D3:2 F3:2", 6: "G3:2 A3:2", 13: "G3:1 Bb3:1 A3:1 C#4:1", 16: "F4:2 G4:2", 17: "A4:2 F4:2", 18: "C5:2 G4:2" }, "melody", 0.55);
  const strings = score({ ...each([2, 3], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.4`)),
    ...each([5, 6, 13], (b) => halves(b, (c) => { const v = voice(c).join(" "); return `[${v}]:.5@.5 [${v}]:.5@.38 [${v}]:.5@.5 [${v}]:.5@.38`; })),
    ...each(range(9, 12), (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.42`)), ...each(range(16, 18), (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.62`)), 19: "[F3 C4 F4 A4]:1@.45 r:3" }, "accomp", 0.48);
  const pad = score(each([0, 1, 2, 3, 7, 8, 14, 15], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.4);
  const harp = score({ 3: "Bb3:.25 D4:.25 F4:.25 Bb4:.25 D5:.25 F5:.25 Bb5:.25 r:.25 C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 G5:.25 C6:.25 r:.25",
    9: "Bb3:.25 D4:.25 F4:.25 Bb4:.25 D5:.25 F5:.25 r:.5 C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 G5:.25 r:.5", 16: "F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 F5:.25 r:.25 r:2" }, "color", 0.48);
  const pizz = score(each([0, 1, 4, 14, 15], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.5);
  const bass = score({ ...each([...range(2, 3), ...range(5, 6), ...range(9, 13), ...range(16, 18)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)), 19: "F2:1 r:3" }, "bass", 0.55);
  const timp = score({ 2: "D3:1 r:3", 5: "D2:1 r:1 F2:1 r:1", 6: "r:2 A2:1 r:1", 13: "G2:1 r:1 A2:.5 A2:.5 A2:.5 A2:.5", 16: "F2:1 r:3", 17: "D2:1 r:1 Bb2:1 r:1", 18: "F2:1 r:1 C3:.5 C3:.5 C3:.5 C3:.5" }, "bass", 0.5);
  const glock = score({ 7: "r:3 A6:1", 8: "C7:1 r:1 G6:1 r:1", 19: "F6:1 r:3" }, "color", 0.42);
  const shaker = score({ 11: "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5", 12: "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5", 13: "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5" }, "drum", 0.28);
  const kick = score({ ...each([11, 12, 13], () => "C2:1 r:2 C2:1"), ...each([16, 17, 18], () => "C2:1 r:1 C2:1 r:1") }, "drum", 0.38);
  const snare = score({ 12: "r:1 C4:1 r:1 C4:.5 C4:.5", 13: "r:1 C4:1 r:1 C4:.5 C4:.5", 18: "r:1 C4:1 r:1 C4:.5 C4:.5" }, "drum", 0.3);
  const tri = score({ 0: "C5:1 r:3", 7: "C5:1 r:3", 16: "C5:1 r:3", 19: "C5:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -3, pan: 0.15, send: 0.45 },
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
    title: "Sideways Glass (D minor to F major, 112.5 bpm)", seed: 1897, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "curious", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.42, 0.45] },
      { id: "reveal", bars: 2, mood: "awe", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.48, 0.55] },
      { id: "contrast", bars: 1, mood: "playful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.5] },
      { id: "heat", bars: 2, mood: "tension", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.46, 0.5] },
      { id: "particles", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.45, 0.48] },
      { id: "droplets", bars: 2, mood: "awe", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.52, 0.58] },
      { id: "winds", bars: 2, mood: "drive", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.56, 0.6] },
      { id: "storm", bars: 1, mood: "tension", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.6, 0.62] },
      { id: "evidence", bars: 2, mood: "hopeful", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.5, 0.55] },
      { id: "finale", bars: 4, mood: "triumph", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
