// THE SCORE for "A Day on Mercury Lasts Two Mercury Years!": a curious cinematic orchestral space adventure, 1800/17
// bpm (a beat = 17 frames, the nearest whole-frame beat to the brief's 105), 4/4, 19 bars cut to the film's ten shots.
// Celesta, pizzicato, soft synth pads, marimba and light percussion as the brief asks, with strings, harp, glockenspiel,
// a flute and a little brass for the flourish. Mystery (A minor) → discovery (C major) → a triumphant flourish.
//
// The motif: a rising question (A E A C | B) that in C major becomes the answer (C G C E | D C), the finale's tune.
//
//   bars  0-1   mystery     celesta asks the question over a soft pad, a triangle shimmer
//   bars  2-3   meet        marimba and pizzicato set off on the adventure, C major
//   bars  4-5   orbit       the motif on marimba, light shaker: one lap
//   bars  6-7   spin        celesta and harp turn round once
//   bars  8-9   clocks      tick-tock pizzicato and woodblock-ish marimba: two clocks
//   bars 10-11  resonance   strings build under the marimba, three against two
//   bars 12-13  timelapse   warm strings and glockenspiel: sunrise to sunrise
//   bars 14-15  strange     the question again in A minor, the pad hangs
//   bars 16-18  finale      the motif in full, brass and timpani, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19, BPM = 1800 / 17;
const BAR: [string, string][] = [["Am", "F"], ["Dm", "Em"], ["C", "G"], ["F", "G"], ["C", "Am"], ["F", "G"], ["Am", "F"], ["C", "G"], ["C", "F"], ["G", "C"],
  ["Am", "F"], ["Dm", "G"], ["C", "Em"], ["F", "G"], ["Am", "F"], ["Dm", "Em"], ["C", "F"], ["Am", "G"], ["C", "C"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { C: ["C", "E", "G"], G: ["G", "B", "D"], F: ["F", "A", "C"], Am: ["A", "C", "E"], Dm: ["D", "F", "A"], Em: ["E", "G", "B"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const mercuryScore = (): Piece => {
  const celesta = score({ 0: "A5:.5 E5:.5 A5:.5 C6:.5 B5:1.5 r:.5", 1: "A5:.5 F5:.5 D5:.5 F5:.5 E5:1.5 r:.5",
    6: "C6:.5 A5:.5 E5:.5 A5:.5 C6:.5 A5:.5 F5:1", 7: "E5:.5 G5:.5 C6:.5 G5:.5 D6:.5 B5:.5 G5:1",
    14: "A5:.5 E5:.5 A5:.5 C6:.5 B5:1 A5:1", 15: "F5:.5 A5:.5 D6:.5 A5:.5 B5:1.5 r:.5" }, "melody", 0.5);
  const marimba = score({ 2: "C5:.5 G5:.5 C6:.5 E6:.5 D6:1 C6:1", 3: "A5:.5 F5:.5 C5:.5 F5:.5 G5:.5 B5:.5 D6:1",
    4: "C5:.5 G5:.5 C6:.5 E6:.5 D6:.5 C6:.5 A5:1", 5: "F5:.5 A5:.5 C6:.5 A5:.5 B5:.5 D6:.5 G5:1",
    8: "E5:.5 r:.5 C5:.5 r:.5 F5:.5 r:.5 A5:.5 r:.5", 9: "D5:.5 r:.5 B4:.5 r:.5 E5:.5 G5:.5 C6:1",
    10: "A5:.5@.42 E5:.5@.4 C5:.5@.4 E5:.5@.4 A5:.5@.42 F5:.5@.4 C5:.5@.4 F5:.5@.4", 11: "A5:.5@.42 F5:.5@.4 D5:.5@.4 F5:.5@.4 B5:.5@.42 G5:.5@.4 D5:.5@.4 G5:.5@.4",
    16: "C5:.5 G5:.5 C6:.5 E6:.5 F6:.5@.5 E6:.5@.5 C6:1@.5", 17: "C6:.5@.42 A5:.5@.42 E5:.5@.4 A5:.5@.4 B5:.5@.42 G5:.5@.4 D5:.5@.4 G5:.5@.42" }, "melody", 0.55);
  const flute = score({ 12: "E5:1@.42 G5:1@.42 B5:1.5@.44 G5:.5@.4", 13: "A5:1@.42 C6:1@.42 B5:1@.44 D6:1@.44", 18: "C6:1 r:3" }, "melody", 0.5);
  const brass = score({ 16: "[C4 E4 G4]:1.5@.55 [C4 E4 G4]:.5@.5 [F4 A4 C5]:2@.6", 17: "[E4 A4 C5]:2@.55 [D4 G4 B4]:2@.58", 18: "[E4 G4 C5]:1@.66 r:3" }, "accomp", 0.55);
  const strings = score({ ...each([10, 11], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.3`)), ...each([12, 13], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.34`)),
    16: halves(16, (c) => `[${voice(c).join(" ")}]:2@.6`), 17: halves(17, (c) => `[${voice(c).join(" ")}]:2@.52`), 18: "[C3 G3 C4 E4]:1@.5 r:3" }, "accomp", 0.46);
  const pad = score(each([0, 1, 6, 7, 14, 15], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.38);
  const pizz = score(each([2, 3, 4, 5, 8, 9, 10, 11], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.5);
  const bass = score({ ...each([...range(12, 13), ...range(16, 17)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)), 18: "C2:1 r:3" }, "bass", 0.5);
  const harp = score({ 1: "r:2 E4:.25 G4:.25 B4:.25 E5:.25 G5:.25 B5:.25 r:.5", 6: "A3:.25 C4:.25 E4:.25 A4:.25 C5:.25 E5:.25 r:.5 F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 r:.5",
    13: "r:2 G3:.25 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 G5:.25 r:.25", 15: "r:2 E4:.25 G4:.25 B4:.25 E5:.25 r:1",
    16: "C3:.25 E3:.25 G3:.25 C4:.25 E4:.25 G4:.25 C5:.25 r:.25 r:2" }, "color", 0.46);
  const glock = score({ 3: "r:3.5 D7:.5", 7: "r:3 G6:1", 12: "r:2 E6:1 G6:1", 13: "r:3 D7:1", 18: "C7:1 r:3" }, "color", 0.4);
  const timp = score({ 15: "r:3 E2:.5 E2:.5", 16: "C2:1 r:3", 18: "C2:1 r:3" }, "bass", 0.42);
  const shaker = score(each([4, 5, 8, 9], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.24);
  const kick = score({ 16: "C2:1 r:1 C2:1 r:1" }, "drum", 0.3);
  const snare = score({ 15: "r:3 C4:.25 C4:.25 C4:.25 C4:.25" }, "drum", 0.24);
  const tri = score({ 0: "C5:1 r:3", 2: "C5:1 r:3", 6: "C5:1 r:3", 12: "C5:1 r:3", 16: "C5:1 r:3", 18: "C5:1 r:3" }, "drum", 0.36);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -2, pan: 0.15, send: 0.5 },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: -2, pan: -0.15, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: -0.1, send: 0.35 },
    { id: "brass", inst: "brass", role: "accomp", notes: brass, gainDb: -9, send: 0.35 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -13, opts: { cut: 1400, attack: 0.9, release: 1.8, spread: 0.8 } },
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
    title: "Two Clocks (A minor to C major, 1800/17 bpm)", seed: 2121, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["hook"], dyn: [0.4, 0.43] },
      { id: "meet", bars: 2, mood: "playful", key: "C", mode: "major", melody: ["hook"], dyn: [0.46, 0.5] },
      { id: "orbit", bars: 2, mood: "playful", key: "C", mode: "major", melody: ["hook"], dyn: [0.48, 0.5] },
      { id: "spin", bars: 2, mood: "curious", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.45, 0.48] },
      { id: "clocks", bars: 2, mood: "playful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.48, 0.5] },
      { id: "resonance", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.5, 0.53] },
      { id: "timelapse", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.52, 0.56] },
      { id: "strange", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["hook"], dyn: [0.46, 0.5] },
      { id: "finale", bars: 3, mood: "triumph", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
