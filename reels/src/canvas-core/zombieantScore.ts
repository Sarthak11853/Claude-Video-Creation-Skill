// THE SCORE for "The Fungus That Turns Ants Into Zombies!": a mysterious, playful orchestral piece, 100 bpm (a beat =
// 18 frames), 4/4, 18 bars cut to the film's ten shots. Pizzicato strings, marimba, a low woodwind standing in for the
// bass clarinet, soft percussion and glockenspiel as the brief asks, with celesta, flute, strings and a soft pad.
// Curious opening (D minor) → mysterious middle → an uplifting F major finale.
//
// The motif: a tiptoeing ant walk (D F A G | F E D), which the finale turns into a bright F major tune.
//
//   bars  0-1   curious     pizzicato tiptoes the motif, glockenspiel sparkles
//   bars  2-3   meet        the marimba enters with the motif
//   bar   4     infection   a soft low woodwind (bass clarinet) creeps
//   bar   5     behaviour   a quiet rhythmic pulse
//   bars  6-7   climb       rising strings over the walk
//   bars  8-9   brain       a bright discovery chime: celesta and glockenspiel in F major
//   bars 10-11  end         soft mysterious strings and the low woodwind
//   bars 12-13  spores      an airy flute floating down
//   bar  14     myth        the walk, light and warm
//   bars 15-17  finale      the motif in F major, full and joyful, a button on bar 17
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 18, BPM = 100;
const BAR: [string, string][] = [["Dm", "Am"], ["Bb", "Am"], ["Dm", "Gm"], ["Bb", "Am"], ["Dm", "Bb"], ["Gm", "Am"], ["Dm", "F"], ["Gm", "Am"], ["F", "C"], ["Bb", "C"],
  ["Dm", "Bb"], ["Gm", "Am"], ["F", "Dm"], ["Bb", "C"], ["F", "C"], ["F", "Bb"], ["Dm", "C"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Dm: ["D", "F", "A"], Am: ["A", "C", "E"], Bb: ["Bb", "D", "F"], Gm: ["G", "Bb", "D"], F: ["F", "A", "C"], C: ["C", "E", "G"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const zombieantScore = (): Piece => {
  const pizzMel = score({ 0: "D5:.5 r:.5 F5:.5 r:.5 A5:.5 G5:.5 F5:.5 E5:.5", 1: "D5:.5 r:.5 F5:.5 D5:.5 C5:1 r:1",
    5: "D5:.25 r:.25 D5:.25 r:.25 F5:.25 r:.25 D5:.25 r:.25 E5:.25 r:.25 C5:.25 r:.25 E5:.25 r:.25 A4:.5" }, "melody", 0.5);
  const marimba = score({ 2: "D5:.5 F5:.5 A5:.5 G5:.5 F5:.5 E5:.5 D5:1", 3: "F5:.5 D5:.5 Bb4:.5 D5:.5 E5:.5 C5:.5 A4:1",
    6: "D5:.5 F5:.5 A5:.5 D6:.5 C6:.5 A5:.5 F5:1", 7: "G5:.5 Bb5:.5 D6:.5 Bb5:.5 C6:.5 A5:.5 E5:1", 14: "F5:.5 A5:.5 C6:.5 A5:.5 G5:.5 E5:.5 C5:1",
    15: "F5:.5 A5:.5 C6:.5 Bb5:.5 A5:.5 G5:.5 F5:1", 16: "D5:.5@.42 F5:.5@.42 A5:.5@.4 F5:.5@.4 E5:.5@.42 G5:.5@.4 C6:1@.42" }, "melody", 0.55);
  const clar = score({ 4: "D4:1 F4:.5 E4:.5 D4:1 C4:1", 10: "A3:1.5 Bb3:.5 D4:1 F4:1", 11: "G4:1 F4:.5 E4:.5 D4:2" }, "melody", 0.5);
  const celesta = score({ 8: "F6:.25 A6:.25 C7:.5 r:.5 A6:.25 F6:.25 E6:.5 G6:.5 C7:1", 9: "D6:.5 F6:.5 Bb6:1 C7:.5 G6:.5 E6:1" }, "melody", 0.5);
  const flute = score({ 12: "C6:1.5 A5:.5 F5:1 A5:1", 13: "Bb5:1 D6:1 C6:1.5 r:.5", 17: "F6:1 r:3" }, "melody", 0.48);
  const strings = score({ 6: halves(6, (c) => `[${voice(c).join(" ")}]:2@.34`), 7: halves(7, (c) => `[${voice(c, 4).join(" ")}]:2@.38`),
    ...each([10, 11], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.3`)), 15: halves(15, (c) => `[${voice(c).join(" ")}]:2@.6`), 16: halves(16, (c) => `[${voice(c).join(" ")}]:2@.52`), 17: "[F3 C4 F4 A4]:1@.5 r:3" }, "accomp", 0.46);
  const pad = score(each([10, 11, 12, 13], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.36);
  const pizz = score(each([0, 1, 2, 3, 4, 5, 6, 7, 14], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.48);
  const bass = score({ ...each([...range(6, 9), ...range(15, 16)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)), 17: "F2:1 r:3" }, "bass", 0.5);
  const glock = score({ 0: "r:3.5 A6:.5", 1: "r:3 D7:1", 8: "C7:1 r:1 A6:1 r:1", 9: "r:2 E7:1 r:1", 13: "r:3 C7:1", 17: "F6:1 r:3" }, "color", 0.4);
  const harp = score({ 9: "r:2 C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 G5:.25 C6:.25 r:.25", 15: "F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 F5:.25 r:.25 r:2" }, "color", 0.44);
  const timp = score({ 14: "r:3 C2:.5 C2:.5", 15: "F2:1 r:3", 17: "F2:1 r:3" }, "bass", 0.42);
  const shaker = score(each([5, 6, 7, 15, 16], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.22);
  const kick = score({ 5: "C2:1 r:1 C2:1 r:1", 15: "C2:1 r:1 C2:1 r:1", 16: "C2:1 r:1 C2:1 r:1" }, "drum", 0.28);
  const snare = score({ 14: "r:3 C4:.25 C4:.25 C4:.25 C4:.25", 16: "r:1 C4:1 r:1 C4:1" }, "drum", 0.22);
  const tri = score({ 0: "C5:1 r:3", 8: "C5:1 r:3", 12: "C5:1 r:3", 15: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.36);
  const parts: Part[] = [
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: 0.15, send: 0.3 },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: -2, pan: -0.15, send: 0.3 },
    { id: "clar", inst: "woodwind", role: "melody", notes: clar, gainDb: -3, pan: -0.1, send: 0.35 },
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -3, pan: 0.2, send: 0.5 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -3, pan: 0.1, send: 0.45 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -14, opts: { cut: 1400, attack: 0.9, release: 1.8, spread: 0.8 } },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -7, pan: 0.2, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -11 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -8, pan: -0.3, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -11, send: 0.3 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -19, pan: 0.3 },
    { id: "kick", inst: "kick", role: "drum", notes: kick, gainDb: -18 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -18, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Ant Walk (D minor to F major, 100 bpm)", seed: 2222, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "curious", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.42, 0.45] },
      { id: "meet", bars: 2, mood: "playful", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.46, 0.5] },
      { id: "infection", bars: 1, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.45] },
      { id: "behaviour", bars: 1, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.45, 0.48] },
      { id: "climb", bars: 2, mood: "hopeful", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.5, 0.54] },
      { id: "brain", bars: 2, mood: "awe", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.53] },
      { id: "end", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.45] },
      { id: "spores", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.46, 0.5] },
      { id: "myth", bars: 1, mood: "playful", key: "F", mode: "major", melody: ["hook"], dyn: [0.5, 0.52] },
      { id: "finale", bars: 3, mood: "triumph", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
