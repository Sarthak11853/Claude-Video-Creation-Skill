// THE SCORE for "A Billion-Ton Teaspoon!": a cinematic orchestral space adventure, D minor (the mystery, the dying
// giant, the collapse, the supernova, the crushing density) and F major (the city-sized star, the extra mass, the
// billion tons, the finale), 100 bpm (a beat = 18 frames), 4/4, 17 bars cut to the film's ten shots. Celesta, soft
// strings, a French-horn-like brass lead and subtle percussion, as the brief asks.
//
// The motif: a rise of a fourth and a stepwise climb (A D C# D E F E), a spoon lifted and wobbling. In F major at
// the billion-ton reveal and the finale (C F E F G A G).
//
//   bars  0-1   mystery     celesta states the motif over harp shimmer
//   bar   2     nebula      soft strings enter
//   bar   3     giant       a low horn swell, timpani
//   bars  4-5   collapse    the horn climbs over rising strings, a timpani roll
//   bars  6-7   supernova   the orchestral swell: horn leaps, choir, soft kick
//   bars  8-9   city        curious marimba and pizzicato, F major
//   bar   10    mass        a warm brass accent
//   bars 11-12  density     pulsing strings, celesta, D minor
//   bar   13    billion     the triumphant horn takes the motif in F major
//   bars 14-16  finale      warm full orchestra, a button on bar 16
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 17, BPM = 100;
const HARM: [number, string][] = [[0, "Dm"], [4, "Gm"], [6, "A"], [8, "Dm"], [10, "Bb"], [12, "Gm"], [14, "A"], [16, "Dm"], [18, "Bb"], [20, "Gm"], [22, "A"],
  [24, "Dm"], [26, "Bb"], [28, "C"], [30, "A"], [32, "F"], [34, "C"], [36, "Dm"], [38, "Bb"], [40, "F"], [42, "C"], [44, "Dm"], [46, "Bb"], [48, "Gm"], [50, "C"],
  [52, "F"], [54, "C"], [56, "Bb"], [58, "C"], [60, "F"], [62, "C"], [64, "F"]];
const TONES: Record<string, [string, string, string]> = { Dm: ["D", "F", "A"], Gm: ["G", "Bb", "D"], A: ["A", "C#", "E"], Bb: ["Bb", "D", "F"], C: ["C", "E", "G"], F: ["F", "A", "C"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "G"].includes(r) ? o - 1 : o}`;
/** a close chord voiced upward from its root at octave o, so nothing sits under the root */
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const neutronScore = (): Piece => {
  const celesta = score({ 0: "A5:.5 D6:.5 C#6:.5 D6:.5 E6:.5 F6:.5 E6:1", 1: "D6:.5 Bb5:.5 C6:.5 D6:.5 C#6:.5 D6:.5 E6:1", 2: "F6:1 E6:.5 D6:.5 D6:.5 C6:.5 Bb5:1",
    11: "A5:1 G5:.5 F5:.5 F5:1 D5:1", 12: "D5:.5 E5:.5 F5:.5 G5:.5 G5:1 E5:1" }, "melody", 0.55);
  const horn = score({ 3: "G4:1 A4:.5 Bb4:.5 A4:2", 4: "D4:.5 E4:.5 F4:.5 G4:.5 F4:1 D4:1", 5: "G4:.5 A4:.5 Bb4:.5 C5:.5 C#5:1 E5:1",
    6: "D5:1 A4:1 Bb4:1 F4:1", 7: "G4:1 E5:1 C#5:1 A4:1", 10: "F4:1 A4:1 G4:2",
    13: "C5:.5 F5:.5 E5:.5 F5:.5 G5:.5 A5:.5 G5:1", 14: "A5:1 F5:.5 G5:.5 A5:.5 Bb5:.5 G5:1", 15: "A5:.5 G5:.5 F5:.5 G5:.5 A5:.5 G5:.5 E5:1", 16: "[F5 A5 C6]:1 r:3" }, "melody", 0.6);
  const marimba = score({ 8: "C5:.5 F5:.5 E5:.5 F5:.5 G5:.5 F5:.5 E5:1", 9: "F5:.5 A5:.5 G5:.5 F5:.5 E5:.5 D5:.5 D5:1" }, "melody", 0.55);
  const strings = score({ 2: halves(2, (c) => `[${voice(c).join(" ")}]:2@.35`), 3: halves(3, (c) => `[${voice(c).join(" ")}]:2@.45`),
    ...each([4, 5], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.55`)), ...each([6, 7], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.5`)),
    ...each([8, 9, 10], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.4`)),
    ...each([11, 12], (b) => halves(b, (c) => { const v = voice(c).join(" "); return `[${v}]:.5@.5 [${v}]:.5@.4 [${v}]:.5@.5 [${v}]:.5@.4`; })),
    ...each([13, 14, 15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.62`)), 16: "[F3 C4 F4 A4]:1@.6 r:3" }, "accomp", 0.48);
  const choir = score(each([6, 7], (b) => halves(b, (c) => `[${voice(c, 4).join(" ")}]:2@.4`)), "accomp", 0.4);
  const harp = score({ 0: "D4:.25 F4:.25 A4:.25 D5:.25 F5:.25 A5:.25 D6:.25 r:.25 r:2", 1: "G4:.25 Bb4:.25 D5:.25 G5:.25 r:1 A4:.25 C#5:.25 E5:.25 A5:.25 r:1",
    8: "F4:.25 A4:.25 C5:.25 F5:.25 r:1 C4:.25 E4:.25 G4:.25 C5:.25 r:1", 9: "D4:.25 F4:.25 A4:.25 D5:.25 r:1 Bb3:.25 D4:.25 F4:.25 Bb4:.25 r:1",
    13: "F4:.25 A4:.25 C5:.25 F5:.25 A5:.25 C6:.25 F6:.25 r:.25 r:2" }, "color", 0.48);
  const pizz = score(each(range(8, 10), (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.55);
  const bass = score({ ...each([...range(4, 7), ...range(11, 15)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)), 16: "F2:1 r:3" }, "bass", 0.55);
  const timp = score({ 3: "D2:1 r:3", 5: "r:2 A2:.5 A2:.5 A2:.5 A2:.5", 13: "F2:1 r:3", 15: "r:2 C3:.5 C3:.5 C3:.5 C3:.5", 16: "F2:1 r:3" }, "bass", 0.5);
  const glock = score({ 2: "r:3 A6:1", 9: "r:3 D7:1", 13: "C7:1 r:3", 16: "F6:1 r:3" }, "color", 0.42);
  const shaker = score(each(range(8, 10), () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.28);
  const kick = score(each([13, 14, 15], () => "C2:1 r:1 C2:1 r:1"), "drum", 0.4);
  const snare = score({ 15: "r:1 C4:1 r:1 C4:.5 C4:.5" }, "drum", 0.32);
  const tri = score({ 0: "C5:1 r:3", 8: "C5:1 r:3", 13: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -3, pan: 0.15, send: 0.45 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: -3, pan: -0.05, send: 0.38 },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: -3, pan: 0.2, send: 0.3 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "choir", inst: "choir", role: "accomp", notes: choir, gainDb: -14, send: 0.5 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -8, pan: -0.3, send: 0.4 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -7, pan: 0.2, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -9 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -8, send: 0.3 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -18, pan: 0.3 },
    { id: "kick", inst: "kick", role: "drum", notes: kick, gainDb: -15 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -15, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "A Spoonful of Star (D minor to F major, 100 bpm)", seed: 1967, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "eerie", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.4, 0.45] },
      { id: "nebula", bars: 1, mood: "awe", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.45, 0.45] },
      { id: "giant", bars: 1, mood: "awe", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.5, 0.5] },
      { id: "collapse", bars: 2, mood: "tension", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.52, 0.6] },
      { id: "supernova", bars: 2, mood: "awe", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.54, 0.58] },
      { id: "city", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.52] },
      { id: "mass", bars: 1, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.55, 0.55] },
      { id: "density", bars: 2, mood: "tension", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.55, 0.6] },
      { id: "billion", bars: 1, mood: "triumph", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.8, 0.8] },
      { id: "finale", bars: 3, mood: "joy", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.76, 0.8], ending: "button" },
    ] },
    parts,
  };
};
