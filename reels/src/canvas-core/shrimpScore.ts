// THE SCORE for "The Shrimp That Creates Shock Waves!": a playful underwater orchestral piece, 112.5 bpm (a beat = 16
// frames; the brief asks ~108), 4/4, 20 bars cut to the film's ten shots. Pizzicato strings, marimba, celesta, flute,
// a soft bass and light percussion as the brief asks, with glockenspiel, harp, strings and a soft pad.
// Curious opening (E minor) → a suspenseful bubble → a celebratory G major finale.
//
// The motif: the SNAP, two quick plucked pairs and an answer (B E · B E · G F# E), which the finale turns into a bright
// G major tune.
//
//   bars  0-1   curious      pizzicato plays the snap motif
//   bars  2-3   meet         the marimba answers with a rising tune
//   bars  4-5   claw         a quick flute flourish (the claw snapping shut, the jet)
//   bars  6-7   cavitation   suspenseful celesta over a soft pad: the bubble opens
//   bar   8     pop          near silence and one soft accent: the collapse
//   bars  9-10  sound        playful plucked strings
//   bars 11-12  flash        the flute, then a single sparkling celesta note on the flash
//   bars 13-14  heat         a rising orchestral swell
//   bars 15-16  survival     a light adventurous rhythm: marimba, shaker, bass
//   bars 17-19  finale       the snap motif in G major, full and joyful, a button on bar 19
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 20, BPM = 112.5;
const BAR: [string, string][] = [["Em", "C"], ["Am", "Bm"], ["Em", "G"], ["C", "D"], ["Em", "Am"], ["C", "D"], ["Am", "Em"], ["C", "Bm"], ["Em", "Em"], ["G", "D"],
  ["C", "D"], ["Em", "C"], ["G", "D"], ["C", "D"], ["Em", "D"], ["G", "C"], ["Am", "D"], ["G", "D"], ["C", "D"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Em: ["E", "G", "B"], C: ["C", "E", "G"], Am: ["A", "C", "E"], Bm: ["B", "D", "F#"], G: ["G", "B", "D"], D: ["D", "F#", "A"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, "F#": 6, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const shrimpScore = (): Piece => {
  const pizzMel = score({ 0: "B4:.25 E5:.25 r:.5 B4:.25 E5:.25 r:.5 G5:.5 F#5:.5 E5:1", 1: "A4:.25 C5:.25 r:.5 A4:.25 C5:.25 r:.5 E5:.5 D5:.5 B4:1",
    9: "G5:.25 r:.25 B5:.25 r:.25 D6:.5 B5:.5 A5:.25 r:.25 F#5:.25 r:.25 A5:1", 10: "C6:.25 r:.25 G5:.25 r:.25 E5:.5 G5:.5 F#5:.5 A5:.5 D6:1",
    17: "D5:.25@.5 G5:.25@.5 r:.5 D5:.25@.5 G5:.25@.5 r:.5 A5:.5@.5 B5:.5@.5 A5:1@.5", 18: "E5:.25@.5 G5:.25@.5 r:.5 E5:.25@.5 G5:.25@.5 r:.5 F#5:.5@.5 A5:.5@.5 D6:1@.5" }, "melody", 0.5);
  const marimba = score({ 2: "E5:.5 G5:.5 B5:.5 G5:.5 D5:.5 G5:.5 B5:1", 3: "C5:.5 E5:.5 G5:.5 E5:.5 F#5:.5 A5:.5 D6:1",
    15: "G5:.5 B5:.5 D6:.5 B5:.5 C6:.5 E6:.5 G6:1", 16: "A5:.5 C6:.5 E6:.5 C6:.5 D6:.5 F#6:.5 A6:1",
    17: "B5:.5@.45 D6:.5@.45 G6:.5@.45 D6:.5@.45 F#6:.5@.45 A6:.5@.45 D6:1@.45", 18: "C6:.5@.45 E6:.5@.45 G6:.5@.45 E6:.5@.45 D6:.5@.45 F#6:.5@.45 A6:1@.45", 19: "G6:1@.5 r:3" }, "melody", 0.55);
  const flute = score({ 4: "r:1 B5:.25 C6:.25 D6:.25 E6:.25 B5:1 A5:1", 5: "G5:.5 E5:.5 C5:1 F#5:.25 G5:.25 A5:.25 B5:.25 A5:1",
    11: "B5:1.5 G5:.5 E5:2", 13: "C5:1 E5:1 F#5:1 A5:1", 14: "B5:1 D6:1 E6:1 F#6:1" }, "melody", 0.48);
  const celesta = score({ 6: "A6:.5 r:.5 C7:.5 r:.5 B6:.5 r:.5 G6:1", 7: "E6:.5 r:.5 G6:.5 r:.5 F#6:1 D6:1", 12: "r:2 D7:2" }, "melody", 0.5);
  const strings = score({ ...each([4, 5], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.3`)), 13: halves(13, (c) => `[${voice(c).join(" ")}]:2@.38`), 14: halves(14, (c) => `[${voice(c, 4).join(" ")}]:2@.4`),
    17: halves(17, (c) => `[${voice(c).join(" ")}]:2@.6`), 18: halves(18, (c) => `[${voice(c).join(" ")}]:2@.56`), 19: "[G3 D4 G4 B4]:1@.5 r:3" }, "accomp", 0.46);
  const pad = score(each([6, 7, 11, 12], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.34);
  const pizz = score(each([0, 1, 2, 3, 9, 10, 15, 16], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.48);
  const bass = score({ ...each([...range(9, 10), ...range(13, 18)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)), 8: "E2:1 r:3", 19: "G2:1 r:3" }, "bass", 0.5);
  const glock = score({ 0: "r:3.5 B6:.5", 1: "r:3 E7:1", 8: "r:.5 E7:1 r:2.5", 12: "r:2 A6:1 r:1", 19: "G6:1 r:3" }, "color", 0.4);
  const harp = score({ 3: "r:2 D4:.25 F#4:.25 A4:.25 D5:.25 F#5:.25 A5:.25 D6:.25 r:.25", 16: "r:2 D4:.25 F#4:.25 A4:.25 D5:.25 F#5:.25 A5:.25 D6:.25 r:.25" }, "color", 0.44);
  const timp = score({ 8: "E2:1 r:3", 14: "r:3 D2:.5 D2:.5", 17: "G2:1 r:3", 19: "G2:1 r:3" }, "bass", 0.42);
  const shaker = score(each([5, 15, 16, 17, 18], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.22);
  const kick = score({ 15: "C2:1 r:1 C2:1 r:1", 16: "C2:1 r:1 C2:1 r:1", 17: "C2:1 r:1 C2:1 r:1", 18: "C2:1 r:1 C2:1 r:1" }, "drum", 0.28);
  const snare = score({ 16: "r:3 C4:.25 C4:.25 C4:.25 C4:.25", 18: "r:1 C4:1 r:1 C4:1" }, "drum", 0.22);
  const tri = score({ 0: "C5:1 r:3", 6: "C5:1 r:3", 11: "C5:1 r:3", 17: "C5:1 r:3", 19: "C5:1 r:3" }, "drum", 0.36);
  const parts: Part[] = [
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: 0.15, send: 0.3 },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: -2, pan: -0.15, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -3, pan: 0.1, send: 0.45 },
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -3, pan: 0.2, send: 0.5 },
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
    title: "Snap! (E minor to G major, 112.5 bpm)", seed: 2323, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "curious", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.42, 0.45] },
      { id: "meet", bars: 2, mood: "playful", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.46, 0.5] },
      { id: "claw", bars: 2, mood: "playful", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.48, 0.52] },
      { id: "cavitation", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.44] },
      { id: "pop", bars: 1, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "sound", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["hook"], dyn: [0.44, 0.47] },
      { id: "flash", bars: 2, mood: "awe", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.44, 0.47] },
      { id: "heat", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.48, 0.54] },
      { id: "survival", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["hook"], dyn: [0.5, 0.54] },
      { id: "finale", bars: 3, mood: "triumph", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
