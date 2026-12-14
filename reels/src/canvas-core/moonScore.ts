// THE SCORE for "The Moon Has Earthquakes Too!": a mysterious orchestral piece at exactly 100 bpm (a beat = 18
// frames), 4/4, 18 bars cut to the film's ten shots. Celesta, pizzicato strings, marimba, a soft synth pad, a cello and
// a French horn as the brief asks, with a flute, held strings, glockenspiel, a triangle and a soft timpani for light
// percussion. No vocals, nothing aggressive.
// A curious celesta in D minor -> a soft bass pulse as the ground shakes -> pizzicato and marimba for Apollo (F major)
// -> a rhythmic marimba for the signals -> an airy pad for gravity -> a low cello for the shrinking Moon -> a woodwind
// over a gentle timpani accent for the faults -> a hopeful horn for future bases -> a bright finale with a button.
//
// The motif: THE TREMOR, a line that rises a step, falls back and settles (A D F · E D F D), first on the celesta.
//
//   bars  0-1   curious    celesta over a soft pad
//   bars  2-3   shake      celesta answers over a pizzicato and bass pulse, a soft timpani
//   bars  4-5   apollo     the marimba in F major over pizzicato
//   bars  6-7   signals    rhythmic marimba (repeated notes like traces)
//   bars  8-9   gravity    airy celesta over the pad and a marimba ripple
//   bars 10-11  shrink     a low cello line over held strings
//   bars 12-13  faults     a woodwind line, a gentle timpani accent
//   bars 14-15  hopeful    a French horn over strings
//   bars 16-17  finale     the flute climbs, horn chords, a button on bar 17
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 18;
const BPM = 100;
const BAR: [string, string][] = [["Dm", "Bb"], ["Gm", "A"], ["Dm", "F"], ["Bb", "A"], ["F", "C"], ["Bb", "C"], ["Dm", "Am"], ["Bb", "C"], ["Gm", "Dm"], ["Bb", "F"],
  ["Dm", "Gm"], ["Bb", "A"], ["Dm", "C"], ["Bb", "A"], ["F", "Am"], ["Bb", "C"], ["Bb", "C"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], Gm: ["G", "Bb", "D"], A: ["A", "C#", "E"], F: ["F", "A", "C"], C: ["C", "E", "G"], Am: ["A", "C", "E"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const moonScore = (): Piece => {
  const celesta = score({ 0: "A4:.75@.4 D5:.25@.38 F5:.5@.42 E5:.5@.4 D5:.75@.4 F5:.25@.38 D5:1@.38", 1: "G4:.75@.4 Bb4:.25@.38 D5:.5@.42 C5:.5@.4 C#5:.75@.42 E5:.25@.4 A4:1@.38",
    2: "D5:1@.38 F5:.5@.38 A5:.5@.4 C5:1@.38 A4:1@.36", 3: "Bb4:1@.38 D5:.5@.38 F5:.5@.4 E5:1@.4 C#5:1@.38",
    8: "Bb4:.75@.38 C5:.25@.36 D5:.5@.4 G5:.5@.42 F5:.75@.4 E5:.25@.38 D5:1@.36", 9: "D5:.75@.38 C5:.25@.36 Bb4:.5@.38 D5:.5@.4 C5:1.5@.4 r:.5" }, "melody", 0.4);
  const marMel = score({ 4: "F5:.5@.46 A5:.5@.46 C6:.5@.48 A5:.5@.46 G5:.5@.46 E5:.5@.44 C5:1@.44", 5: "D5:.5@.46 F5:.5@.46 Bb5:1@.48 C6:.5@.48 Bb5:.5@.46 G5:1@.44",
    6: "A5:.25@.46 A5:.25@.4 F5:.5@.44 D5:.5@.44 F5:.5@.46 E5:.25@.46 E5:.25@.4 C5:.5@.44 A4:1@.42", 7: "Bb4:.25@.46 Bb4:.25@.4 D5:.5@.44 F5:.5@.46 Bb5:.5@.48 C6:.25@.48 Bb5:.25@.44 G5:.5@.46 E5:1@.46" }, "melody", 0.48);
  const cello = score({ 10: "A4:1.5@.42 G4:.5@.4 F4:1@.42 G4:1@.42", 11: "F4:1@.42 D4:.5@.4 F4:.5@.42 E4:1.5@.44 r:.5" }, "melody", 0.46);
  const flute = score({ 12: "F5:.75@.42 E5:.25@.4 D5:1@.42 E5:.5@.42 G5:.5@.44 C5:1@.4", 13: "D5:.75@.42 F5:.25@.42 Bb5:1@.44 A5:.5@.44 G5:.5@.42 E5:1@.42",
    16: "F5:.5@.56 Bb5:.5@.58 D6:1@.6 E6:.5@.6 C6:.5@.6 G6:1@.64", 17: "F6:1@.4 C6:.5@.32 A5:.5@.28 F5:1@.24 r:1" }, "melody", 0.48);
  const horn = score({ 14: "C5:.75@.5 D5:.25@.5 F5:1@.52 E5:.5@.52 C5:.5@.5 A4:1@.5", 15: "D5:.75@.52 C5:.25@.52 Bb4:1@.52 C5:.5@.54 E5:.5@.56 G5:1@.58" }, "melody", 0.5);
  const marimba = score({ ...each([8, 9], (b) => halves(b, (c) => ripple(c, 3, 0.18))), ...each([14, 15, 16], (b) => halves(b, (c) => ripple(c, 4, 0.22))), 17: "F5:.5@.14 A5:.5@.14 C6:.5@.12 F6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([2, 3, 4, 5, 6, 7, 12, 13, 16], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:1 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const strings = score(each([10, 11, 12, 13, 14, 15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.22`)), "accomp", 0.34);
  const horns = score({ 16: halves(16, (c) => `[${voice(c, 3).join(" ")}]:2@.3`), 17: "[F3 C4 F4 A4]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 2, 3, 8, 9], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 6, 7], (b) => halves(b, (c) => `${low(TONES[c][0])}:.75@.42 r:.25 ${low(TONES[c][0])}:1@.36`)),
    ...each([10, 11, 12, 13], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.36`)), 16: halves(16, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.4`), 17: "F2:1@.2 r:3" }, "bass", 0.44);
  const glock = score({ 1: "r:3 A6:1", 5: "r:3 C7:1@.3", 9: "r:3 F6:1@.3", 16: "r:3 G6:1@.3" }, "color", 0.3);
  const tri = score({ 0: "C5:1 r:3", 4: "C5:1 r:3", 14: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 2: "D3:1@.3 r:3", 12: "D3:.5@.28 D3:.5@.22 r:3", 13: "A2:1@.26 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 2, pan: 0.2, send: 0.5 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 6, pan: -0.1, send: 0.3 },
    { id: "cello", inst: "bowedSolo", role: "melody", notes: cello, gainDb: 0, pan: -0.05, send: 0.4, opts: { cello: true } },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: 0.1, send: 0.45 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: -1, pan: -0.05, send: 0.38, opts: { type: "horn", bright: 0.65 } },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -12, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.45 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -10, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -17, opts: { cut: 1100, attack: 0.9, release: 1.8, spread: 0.8 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -12, pan: 0.3, send: 0.45 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -10, send: 0.3 },
  ];
  return {
    title: "Moonquakes (D minor to F major, 100 bpm)", seed: 2929, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "curious", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "shake", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.38, 0.42] },
      { id: "apollo", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["hook"], dyn: [0.44, 0.46] },
      { id: "signals", bars: 2, mood: "playful", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.46, 0.48] },
      { id: "gravity", bars: 2, mood: "tender", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "shrink", bars: 2, mood: "tender", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "faults", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.46] },
      { id: "hopeful", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["hook"], dyn: [0.56, 0.62] },
      { id: "finale", bars: 2, mood: "triumph", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
