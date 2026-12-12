// THE SCORE for "Some Turtles Can Breathe Through Their Butts!": a playful underwater orchestral score, curious and
// comical, F major with a mysterious D minor dive, 1800/17 bpm (a beat = 17 frames, the nearest whole-frame beat to the
// brief's 105), 4/4, 19 bars cut to the film's ten shots. Marimba, pizzicato strings, flute and celesta as the brief
// asks, with light strings, harp, glockenspiel and soft percussion. No vocals, nothing aggressive or scary.
//
// The motif: a bouncing hop up the F chord and a jump to the top (F C A C | E G C). Turned into the finale's tune.
//
//   bars  0-1   comic       marimba states the hop over pizzicato; a comic octave accent
//   bars  2-3   meet        a bright flute melody, the river and the turtle
//   bars  4-5   lungs       light strings
//   bars  6-7   dive        a mysterious celesta in D minor over a soft pad
//   bars  8-9   cloaca      playful marimba and flute trading the hop, shaker
//   bars 10-11  pouches     curious pizzicato and celesta
//   bar  12     blood       sparkling celesta, glockenspiel and harp
//   bars 13-14  longer      warm strings
//   bar  15     compare     a comedic flute
//   bars 16-18  finale      a joyful orchestra in F, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19, BPM = 1800 / 17;
const BAR: [string, string][] = [["F", "C"], ["Dm", "C"], ["F", "Bb"], ["Gm", "C"], ["F", "Am"], ["Bb", "C"], ["Dm", "Am"], ["Bb", "C"], ["F", "C"], ["Dm", "C"],
  ["Bb", "F"], ["Gm", "C"], ["Dm", "Bb"], ["F", "Am"], ["Bb", "C"], ["F", "C"], ["F", "Bb"], ["Dm", "C"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { F: ["F", "A", "C"], C: ["C", "E", "G"], Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], Gm: ["G", "Bb", "D"], Am: ["A", "C", "E"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const turtleScore = (): Piece => {
  const marimba = score({ 0: "F5:.5 C5:.5 A4:.5 C5:.5 E5:.5 G5:.5 C6:1", 1: "D5:.5 F5:.5 A5:.5 F5:.5 E5:.5 C5:.5 r:.5 C6:.5",
    8: "F5:.5 C5:.5 A4:.5 C5:.5 E5:.5 G5:.5 C6:1", 9: "A5:.5 F5:.5 D5:.5 F5:.5 G5:.5 E5:.5 C5:1",
    16: "A4:.5 C5:.5 F5:.5 C5:.5 D5:.5 F5:.5 Bb5:.5 F5:.5", 17: "A4:.5@.38 D5:.5@.4 F5:.5@.42 D5:.5@.38 G4:.5@.38 C5:.5@.4 E5:.5@.42 C5:.5@.38" }, "melody", 0.55);
  const flute = score({ 2: "C6:.5 A5:.5 F5:.5 A5:.5 Bb5:1 D6:1", 3: "D6:.5 Bb5:.5 G5:.5 Bb5:.5 C6:1.5 r:.5",
    9: "r:2 G5:.5 E5:.5 C5:1", 15: "A5:.5 r:.5 C6:.5 r:.5 C6:.25 E6:.25 G6:.5 r:1",
    16: "F5:.5 C5:.5 A4:.5 C5:.5 F5:.5 G5:.5 F5:1", 17: "A5:.5 F5:.5 D5:.5 F5:.5 G5:.5 E5:.5 C6:1", 18: "F6:1 r:3" }, "melody", 0.56);
  const celesta = score({ 6: "A5:.5 F5:.5 D5:.5 F5:.5 E5:.5 C5:.5 A4:1", 7: "Bb5:.5 F5:.5 D5:.5 F5:.5 G5:.5 E5:.5 C5:1",
    10: "D6:.5 r:.5 F5:.5 r:.5 C6:.5 r:.5 A5:1", 11: "Bb5:.5 r:.5 G5:.5 r:.5 E6:.5 r:.5 C6:1", 12: "A5:.25 D6:.25 F6:.25 D6:.25 A5:1 F5:.25 Bb5:.25 D6:.25 Bb5:.25 F5:1" }, "melody", 0.52);
  const strings = score({ ...each([4, 5], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.38`)), ...each([13, 14], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.46`)),
    16: halves(16, (c) => `[${voice(c).join(" ")}]:2@.64`), 17: halves(17, (c) => `[${voice(c).join(" ")}]:2@.5`), 18: "[F3 C4 F4 A4]:1@.5 r:3" }, "accomp", 0.46);
  const pad = score(each([6, 7, 12], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.38);
  const pizz = score(each([0, 1, 8, 9, 10, 11, 15], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.5);
  const bass = score({ ...each([...range(2, 5), ...range(13, 14), ...range(16, 17)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)), 18: "F2:1 r:3" }, "bass", 0.52);
  const harp = score({ 3: "r:2 C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 G5:.25 C6:.25 r:.25", 12: "D4:.25 F4:.25 A4:.25 D5:.25 F5:.25 A5:.25 r:.5 Bb3:.25 D4:.25 F4:.25 Bb4:.25 D5:.25 F5:.25 r:.5",
    16: "F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 F5:.25 r:.25 r:2" }, "color", 0.46);
  const glock = score({ 1: "r:3.5 C7:.5", 12: "r:3 A6:1", 15: "r:3 G6:1", 18: "F6:1 r:3" }, "color", 0.4);
  const timp = score({ 16: "F2:1 r:3", 18: "F2:1 r:3" }, "bass", 0.42);
  const shaker = score(each([8, 9, 10, 11], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.24);
  const kick = score({ 16: "C2:1 r:1 C2:1 r:1" }, "drum", 0.32);
  const snare = score({ 16: "r:1 C4:1 r:1 C4:.5 C4:.5" }, "drum", 0.24);
  const tri = score({ 0: "C5:1 r:3", 6: "C5:1 r:3", 12: "C5:1 r:3", 16: "C5:1 r:3", 18: "C5:1 r:3" }, "drum", 0.36);
  const parts: Part[] = [
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: -2, pan: 0.15, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -3, pan: 0.2, send: 0.45 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -14, opts: { cut: 1500, attack: 0.8, release: 1.6, spread: 0.7 } },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -7, pan: 0.2, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -11 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -8, pan: -0.3, send: 0.4 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -11, send: 0.3 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -19, pan: 0.3 },
    { id: "kick", inst: "kick", role: "drum", notes: kick, gainDb: -18 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -18, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "River Breath (F major, 1800/17 bpm)", seed: 2020, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "comic", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["hook"], dyn: [0.44, 0.46] },
      { id: "meet", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.48, 0.52] },
      { id: "lungs", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.45, 0.48] },
      { id: "dive", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.42, 0.45] },
      { id: "cloaca", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["hook"], dyn: [0.5, 0.52] },
      { id: "pouches", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.48, 0.5] },
      { id: "blood", bars: 1, mood: "awe", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.5, 0.52] },
      { id: "longer", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.55] },
      { id: "compare", bars: 1, mood: "playful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.52] },
      { id: "finale", bars: 3, mood: "triumph", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
