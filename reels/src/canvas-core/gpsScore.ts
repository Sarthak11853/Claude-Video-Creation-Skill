// THE SCORE for "Your GPS Works Because Time Moves Differently in Space!": a cinematic orchestral and electronic
// hybrid, A minor (the mystery, the slow clocks, the error) and C major (the discoveries, the fix, the finale),
// 100 bpm (a beat = 18 frames), 4/4, 17 bars cut to the film's ten shots. Pizzicato, celesta, soft synth
// arpeggios, warm brass and light percussion, as the brief asks (the brief's 105 bpm is rounded to the film's
// 100 bpm grid).
//
// The motif: a clock's tick up a fourth and a stepwise turn (E A G# A B C B), like a second hand catching. In C
// major at the finale (G C B C D E D).
//
//   bars  0-1   mystery     celesta states the motif over hushed strings and pizzicato
//   bars  2-3   satellites  soft synth arpeggios start; the flute answers
//   bar   4     timing      ticking hats and pizzicato, C major: the clue
//   bars  5-6   speed       the tune slows to long notes (moving clocks tick slower)
//   bars  7-8   gravity     low brass and a timpani swell, A minor
//   bars  9-10  balance     the arpeggios climb, C major
//   bars 11-12  error       the dramatic reveal: brass leaps, timpani rolls
//   bars 13-14  fix         celesta and pizzicato settle everything into C major
//   bars 15-16  finale      the whole band, the motif in C major, a button on bar 16
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 17, BPM = 100;
const HARM: [number, string][] = [[0, "Am"], [4, "F"], [6, "E"], [8, "Am"], [12, "F"], [14, "G"], [16, "C"], [18, "G"], [20, "Am"], [22, "E"], [24, "Am"], [26, "Dm"],
  [28, "F"], [30, "E"], [32, "F"], [34, "G"], [36, "C"], [38, "G"], [40, "Am"], [42, "G"], [44, "F"], [46, "E"], [48, "Am"], [50, "E"], [52, "F"], [54, "G"], [56, "C"], [58, "G"],
  [60, "F"], [62, "G"], [64, "C"]];
const TONES: Record<string, [string, string, string]> = { Am: ["A", "C", "E"], F: ["F", "A", "C"], E: ["E", "G#", "B"], G: ["G", "B", "D"], C: ["C", "E", "G"], Dm: ["D", "F", "A"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, "G#": 8, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G#", "G"].includes(r) ? o - 1 : o}`;
/** a close chord voiced upward from its root at octave o, so nothing sits under the root */
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const gpsScore = (): Piece => {
  const celesta = score({ 0: "E5:.5 A5:.5 G#5:.5 A5:.5 B5:.5 C6:.5 B5:1", 1: "A5:.5 C6:.5 B5:.5 A5:.5 G#5:.5 A5:.5 B5:1",
    4: "E5:.5 G5:.5 F5:.5 E5:.5 D5:.5 E5:.5 D5:1",
    13: "A5:.5 G5:.5 F5:.5 G5:.5 A5:.5 B5:.5 C6:1", 14: "E6:.5 D6:.5 C6:.5 D6:.5 E6:.5 D6:.5 B5:1" }, "melody", 0.55);
  const flute = score({ 2: "C5:.5 E5:.5 D5:.5 C5:.5 B4:.5 C5:.5 A4:1", 3: "A4:.5 C5:.5 B4:.5 C5:.5 D5:.5 E5:.5 D5:1",
    5: "A4:1 C5:1 B4:2", 6: "A4:1 B4:.5 C5:.5 D5:2",
    9: "C5:.5 D5:.5 E5:.5 F5:.5 G5:1 D5:1", 10: "E5:.5 F5:.5 E5:.5 C5:.5 D5:1 B4:1" }, "melody", 0.52);
  const horn = score({ 7: "C5:1 A4:1 B4:1 G#4:1", 8: "A4:1 C5:1 B4:1 D5:1", 11: "C5:1 A5:1 G#5:1 E5:1", 12: "F5:1 E5:.5 D5:.5 C5:1 B4:1",
    15: "G4:.5 C5:.5 B4:.5 C5:.5 D5:.5 E5:.5 D5:1", 16: "[C5 E5 G5]:1 r:3" }, "melody", 0.6);
  const arp = score({ ...each([2, 3, 9, 10, 11, 12, 15], (b) => halves(b, (c) => { const [a, m, t] = voice(c, 4); return `${a}:.25 ${m}:.25 ${t}:.25 ${m}:.25 ${a}:.25 ${m}:.25 ${t}:.25 ${m}:.25`; })) }, "accomp", 0.42);
  const strings = score({ ...each([0, 1], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.4`)), ...each([7, 8, 11, 12], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.55`)),
    ...each([13, 14, 15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.6`)), 16: "[C3 G3 C4 E4]:1@.6 r:3" }, "accomp", 0.46);
  const brass = score({ ...each([11, 12], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:1.5@.45 r:.5`)), ...each([15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:1@.6 [${voice(c).join(" ")}]:1@.55`)), 16: "[C3 E3 G3 C4]:1@.7 r:3" }, "accomp", 0.5);
  const pizz = score(each([...range(0, 1), ...range(4, 6), ...range(13, 14)], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.55);
  const bass = score({ ...each([...range(2, 3), ...range(7, 12), 15], (b) => halves(b, (c) => `${low(TONES[c][0])}:1 r:.5 ${low(TONES[c][0])}:.5`)), 16: "C2:1 r:3" }, "bass", 0.55);
  const timp = score({ 7: "A2:1 r:3", 11: "r:2 E2:.5 E2:.5 E2:.5 E2:.5", 12: "A2:1 r:1 E2:.5 E2:.5 E2:.5 E2:.5", 16: "C3:1 r:3" }, "bass", 0.5);
  const glock = score({ 1: "r:3 E6:1", 4: "C7:1 r:3", 14: "r:3 G6:1", 16: "C7:1 r:3" }, "color", 0.42);
  const tick = score(each([...range(4, 6), ...range(13, 14)], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.3);
  const kick = score(each([9, 10, 11, 12, 15], () => "C2:1 r:1 C2:1 r:1"), "drum", 0.45);
  const snare = score({ 12: "r:3 C4:.5 C4:.5", 15: "r:1 C4:1 r:1 C4:.5 C4:.5" }, "drum", 0.36);
  const tri = score({ 4: "C5:1 r:3", 13: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -3, pan: 0.15, send: 0.45 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: -0.15, send: 0.35 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: -3, pan: 0.05, send: 0.35 },
    { id: "arp", inst: "pulse", role: "accomp", notes: arp, gainDb: -14, pan: 0.25, send: 0.35 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "brass", inst: "brass", role: "accomp", notes: brass, gainDb: -10, pan: -0.1, send: 0.35 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -7, pan: 0.2, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -8 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -8, send: 0.3 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "tick", inst: "hat", role: "drum", notes: tick, gainDb: -18, pan: 0.3 },
    { id: "kick", inst: "kick", role: "drum", notes: kick, gainDb: -14 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -14, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Clocks in Orbit (A minor to C major, 100 bpm)", seed: 1978, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "eerie", key: "A", mode: "aeolian", melody: ["hook"], dyn: [0.4, 0.45] },
      { id: "satellites", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.48, 0.52] },
      { id: "timing", bars: 1, mood: "hopeful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.52, 0.52] },
      { id: "speed", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.5, 0.5] },
      { id: "gravity", bars: 2, mood: "awe", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.52, 0.58] },
      { id: "balance", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.58, 0.62] },
      { id: "error", bars: 2, mood: "tension", key: "A", mode: "aeolian", melody: ["hook"], dyn: [0.62, 0.66] },
      { id: "fix", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.6, 0.65] },
      { id: "finale", bars: 2, mood: "joy", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.78, 0.82], ending: "button" },
    ] },
    parts,
  };
};
