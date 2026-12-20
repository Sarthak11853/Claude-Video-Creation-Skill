// THE SCORE for "Webb May Have Found the First Stars!": a cinematic space adventure at ~105.9 bpm (a beat = 17 frames
// at 30 fps; the brief asks ~104, which gives no whole-frame beat), 4/4, 19 bars cut to the film's ten shots.
// Celesta, pizzicato, marimba, a soft synth (pad and a plucked arpeggio), warm brass and light percussion, as the
// brief asks. No vocals.
// Mystery in A minor (a faint galaxy) -> wonder on the marimba (Webb, Hebe) -> a curious celesta (440 million years)
// -> a soft synth arpeggio (the first stars form) -> a warm brass swell that lands in C major on "one hundred times
// the Sun's mass" -> a sparkling celesta (the spectrum) -> a hopeful marimba (element factories) -> a thoughtful pad
// and celesta back in A minor (evidence, not proof) -> an uplifting finale in C with a button.
//
// The motif: FIRST LIGHT, a climb (E5 A5 B5 C6), first on the celesta in A minor, last on the brass in C.
//
//   bars  0-1   mystery     celesta over an airy pad
//   bars  2-3   wonder      marimba over pizzicato, a glockenspiel glint
//   bars  4-5   lookback    celesta, pizzicato, a marimba ripple
//   bars  6-7   birth       marimba over a soft synth arpeggio
//   bars  8-9   reveal      brass swell, timpani, arrives in C
//   bars 10-11  spectrum    celesta and glockenspiel sparkle
//   bars 12-13  factories   marimba and pizzicato
//   bars 14-15  evidence    a thoughtful pad and celesta, back in A minor
//   bars 16-18  finale      brass, marimba and celesta, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["Am", "F"], ["Dm", "E"], ["Am", "C"], ["F", "G"], ["Am", "Em"], ["F", "E"], ["Am", "F"], ["Dm", "E"], ["F", "G"],
  ["C", "C"], ["C", "Am"], ["F", "G"], ["C", "G"], ["F", "G"], ["Am", "F"], ["Dm", "E"], ["F", "G"], ["Am", "G"], ["C", "C"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Am: ["A", "C", "E"], F: ["F", "A", "C"], Dm: ["D", "F", "A"], E: ["E", "G#", "B"], C: ["C", "E", "G"], G: ["G", "B", "D"], Em: ["E", "G", "B"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, "G#": 8, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G", "G#"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };
const arp = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.25@${v} ${b2}:.25@${v} ${d}:.25@${v} ${b2}:.25@${v} `.repeat(2).trim(); };

export const webbScore = (): Piece => {
  const celesta = score({ 0: "E5:.5@.38 A5:.5@.4 B5:.5@.42 C6:1.5@.44 B5:.5@.4 A5:.5@.38", 1: "F5:1@.4 A5:.5@.4 D6:.5@.42 B5:1.5@.42 r:.5",
    4: "C6:1@.4 B5:1@.4 G5:1@.38 E5:1@.38", 5: "A5:1@.4 C6:.5@.4 A5:.5@.38 G#5:1.5@.4 r:.5",
    10: "E5:.5@.36 G5:.5@.38 C6:.5@.4 E6:1.5@.42 C6:.5@.38 A5:.5@.36", 11: "F5:1@.36 A5:.5@.36 C6:.5@.38 B5:1.5@.38 r:.5",
    14: "A5:2@.3 F5:2@.28", 15: "D5:1.5@.28 F5:.5@.28 E5:1.5@.3 r:.5",
    17: "E6:.5@.3 C6:.5@.28 A5:.5@.28 C6:.5@.3 B5:.5@.3 G5:.5@.28 D6:1@.32" }, "melody", 0.4);
  const marMel = score({ 2: "A4:.5@.46 C5:.25@.44 E5:.25@.44 A5:1@.48 G5:.5@.46 E5:.5@.44 C5:1@.44", 3: "F4:.5@.46 A4:.25@.44 C5:.25@.46 F5:1@.48 D5:.5@.46 B4:.5@.44 G4:1@.44",
    6: "A4:.5@.44 E5:.5@.44 C5:.5@.42 E5:.5@.44 F5:.5@.44 A5:.5@.44 C6:1@.46", 7: "D5:.5@.44 F5:.5@.44 A5:1@.46 G#5:.5@.44 E5:.5@.42 B4:1@.44",
    12: "C5:.5@.48 E5:.25@.46 G5:.25@.46 C6:1@.5 B5:.5@.48 G5:.5@.46 D5:1@.46", 13: "F5:.5@.48 A5:.25@.46 C6:.25@.48 F6:1@.5 D6:.5@.48 B5:.5@.46 G5:1@.46" }, "melody", 0.46);
  const brass = score({ 8: "F3:.75@.5 A3:.25@.5 C4:1@.52 D4:.75@.52 G4:.25@.54 B4:1@.56", 9: "C5:1.5@.62 G4:.5@.56 E5:2@.64",
    16: "E4:.5@.5 A4:.5@.52 B4:.5@.54 C5:1.5@.56 D5:1@.56", 17: "E5:1.5@.58 C5:.5@.52 D5:1@.54 B4:1@.5", 18: "C5:1.5@.52 r:2.5" }, "melody", 0.56);
  const marimba = score({ ...each([4, 5], (b) => halves(b, (c) => ripple(c, 3, 0.14))), ...each([8, 9], (b) => halves(b, (c) => ripple(c, 4, 0.16))),
    ...each([16, 17], (b) => halves(b, (c) => ripple(c, 4, 0.2))), 18: "C5:.5@.16 E5:.5@.14 G5:.5@.12 C6:.5@.12 r:2" }, "accomp", 0.34);
  const synth = score(each([6, 7, 10, 11], (b) => halves(b, (c) => arp(c, 4, 0.2))), "accomp", 0.3);
  const pizz = score(each([2, 3, 4, 5, 12, 13, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const horns = score({ ...each([9, 16, 17], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2@.3`)), 18: "[C2 C3 G3 E4]:1@.22 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 6, 7, 10, 11, 14, 15], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 6, 7, 8, 9, 12, 13], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([14, 15], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.32`)), ...each([16, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`)), 18: "C2:1@.24 r:3" }, "bass", 0.44);
  const glock = score({ 1: "r:3 E6:1@.3", 3: "r:3 G6:1@.28", 9: "r:2 G6:.5@.3 E6:.5@.26 C7:1@.32", 10: "r:3 E7:1@.26", 11: "r:3 D7:1@.26", 15: "r:3 B6:1@.22" }, "color", 0.3);
  const tick = score(each([4, 5, 12, 13], () => "C5:.5@.3 C5:.5@.2 C5:.5@.26 C5:.5@.2 C5:.5@.3 C5:.5@.2 C5:.5@.26 C5:.5@.2"), "drum", 0.24);
  const tri = score({ 0: "C5:1 r:3", 8: "C5:1 r:3", 10: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 8: "r:2 C3:.5@.22 C3:.5@.24 C3:.5@.26 C3:.5@.28", 9: "C2:1@.34 r:3", 18: "C2:1@.24 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 2, pan: 0.2, send: 0.5 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 2, pan: -0.1, send: 0.3 },
    { id: "brass", inst: "brass", role: "melody", notes: brass, gainDb: 6, pan: -0.05, send: 0.38, opts: { type: "horn", bright: 0.65 } },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "synth", inst: "softPluck", role: "accomp", notes: synth, gainDb: -10, pan: 0.25, send: 0.4, opts: { decay: 0.3, bright: 4200 } },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -12, pan: 0.2, send: 0.2 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -10, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -16, opts: { cut: 1600, attack: 1.0, release: 2.0, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -12, pan: 0.3, send: 0.45 },
    { id: "tick", inst: "hat", role: "drum", notes: tick, gainDb: -24, pan: -0.25, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -10, send: 0.3 },
  ];
  return {
    title: "Webb May Have Found the First Stars! (A minor to C major, ~106 bpm)", seed: 3434, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "wonder", bars: 2, mood: "hopeful", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "lookback", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "birth", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.44, 0.46] },
      { id: "reveal", bars: 2, mood: "triumph", key: "C", mode: "major", melody: ["hook"], dyn: [0.7, 0.9] },
      { id: "spectrum", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["hook"], dyn: [0.36, 0.38] },
      { id: "factories", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "evidence", bars: 2, mood: "tender", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.32] },
      { id: "finale", bars: 3, mood: "triumph", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.52, 0.6], ending: "button" },
    ] },
    parts,
  };
};
