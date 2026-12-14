// THE SCORE for "The Humongous Fungus": a playful cinematic orchestral mystery at exactly 100 bpm (a beat = 18
// frames), 4/4, 18 bars cut to the film's ten shots. Pizzicato strings, marimba, flute, celesta and warm strings as the
// brief asks, with a French horn for the "playful brass", a cello for the roots, a glockenspiel for the discovery
// chimes, a triangle and a soft timpani. No vocals, no horror drones, no aggressive beats.
// A mysterious celesta in E minor -> a bouncing marimba at the mushrooms -> a flute that climbs over rising strings ->
// a grand reveal in G major (horn, strings, timpani) -> playful staccato horn for the football fields -> delicate
// pizzicato and celesta for the threads -> a low cello for the roots -> bright flute and glockenspiel for the DNA match
// -> a joyful finale with a button.
//
// The motif: THE PULSE, a fifth that leaps up and settles (E5 . B4 E5 G5 G5), first on the celesta.
//
//   bars  0-1   mystery    celesta over a warm pad
//   bars  2-3   honey      a bouncing marimba over pizzicato
//   bars  4-5   hidden     the flute climbs over held strings
//   bars  6-7   reveal     a French horn in G major, strings, a soft timpani
//   bars  8-9   fields     playful staccato horn over pizzicato
//   bars 10-11  mycelium   delicate celesta over pizzicato and pad
//   bars 12-13  roots      a low cello over held strings
//   bars 14-15  discovery  flute and glockenspiel chimes over a marimba ripple
//   bars 16-17  finale     the flute climbs, horn chords, a button on bar 17
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 18;
const BPM = 100;
const BAR: [string, string][] = [["Em", "C"], ["Am", "B"], ["Em", "G"], ["C", "D"], ["Em", "C"], ["G", "D"], ["C", "D"], ["G", "G"], ["C", "G"], ["Am", "D"],
  ["Em", "Bm"], ["C", "D"], ["Am", "Em"], ["C", "B"], ["G", "D"], ["C", "D"], ["C", "D"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Em: ["E", "G", "B"], C: ["C", "E", "G"], Am: ["A", "C", "E"], B: ["B", "D#", "F#"], G: ["G", "B", "D"], D: ["D", "F#", "A"], Bm: ["B", "D", "F#"] };
const PC: Record<string, number> = { C: 0, D: 2, "D#": 3, E: 4, "F#": 6, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const fungusScore = (): Piece => {
  const celesta = score({ 0: "E5:1.5@.4 B4:.5@.36 E5:.5@.38 G5:.5@.42 G5:1@.4", 1: "A5:1@.42 G5:.5@.4 E5:.5@.38 F#5:1.5@.42 r:.5",
    10: "G5:.25@.38 F#5:.25@.36 E5:.5@.38 B5:.5@.4 r:.5 F#5:.25@.38 D5:.25@.36 B4:.5@.38 D5:1@.38", 11: "E5:.5@.38 G5:.5@.38 C6:.5@.4 B5:.5@.38 A5:1@.4 F#5:1@.38" }, "melody", 0.4);
  const marMel = score({ 2: "E5:.5@.46 G5:.25@.44 B5:.25@.44 E6:1@.48 D6:.5@.46 B5:.5@.44 G5:1@.44", 3: "E5:.5@.46 G5:.25@.44 C6:.25@.46 E6:1@.48 D6:.5@.46 A5:.5@.44 F#5:1@.44" }, "melody", 0.48);
  const cello = score({ 12: "E4:1.5@.42 C4:.5@.4 B3:1.5@.42 G3:.5@.4", 13: "C4:1@.42 E4:.5@.42 G4:.5@.42 F#4:1.5@.44 r:.5" }, "melody", 0.46);
  const flute = score({ 4: "B4:1@.4 E5:1@.42 G5:1@.44 E5:.5@.42 G5:.5@.44", 5: "B5:1@.46 A5:.5@.44 G5:.5@.44 F#5:1.5@.46 r:.5",
    14: "D5:.5@.46 G5:.5@.48 B5:1@.5 A5:.5@.48 F#5:.5@.46 D5:1@.46", 15: "E5:.5@.48 G5:.5@.48 C6:1@.52 B5:.5@.5 A5:.5@.5 D6:1@.54",
    16: "G5:.5@.56 C6:.5@.58 E6:1@.6 D6:.5@.58 F#6:.5@.6 A6:1@.62", 17: "G6:1@.4 D6:.5@.32 B5:.5@.28 G5:1@.24 r:1" }, "melody", 0.48);
  const horn = score({ 6: "G4:.75@.52 C5:.25@.5 E5:1@.54 D5:.75@.54 F#5:.25@.54 A5:1@.56", 7: "B5:2@.58 G5:.5@.52 D5:.5@.5 G5:1@.54",
    8: "E4:.5@.5 E4:.25@.46 G4:.25@.48 C5:.5@.52 r:.5 D4:.5@.5 D4:.25@.46 G4:.25@.48 B4:.5@.52 r:.5", 9: "A4:.5@.5 C5:.5@.5 E5:.5@.52 C5:.5@.5 D5:.75@.52 C5:.25@.5 A4:1@.5" }, "melody", 0.5);
  const marimba = score({ ...each([4, 5], (b) => halves(b, (c) => ripple(c, 3, 0.16))), ...each([14, 15, 16], (b) => halves(b, (c) => ripple(c, 4, 0.2))), 17: "G5:.5@.14 B5:.5@.14 D6:.5@.12 G6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([2, 3, 8, 9, 10, 11, 16], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const strings = score(each([4, 5, 6, 7, 12, 13, 14, 15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.22`)), "accomp", 0.34);
  const horns = score({ 6: halves(6, (c) => `[${voice(c, 3).join(" ")}]:2@.26`), 7: halves(7, (c) => `[${voice(c, 3).join(" ")}]:2@.28`), 16: halves(16, (c) => `[${voice(c, 3).join(" ")}]:2@.3`), 17: "[G3 D4 G4 B4]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 10, 11], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 6, 7, 8, 9], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([12, 13, 14, 15], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.36`)), 16: halves(16, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`), 17: "G2:1@.2 r:3" }, "bass", 0.44);
  const glock = score({ 1: "r:3 B6:1@.3", 7: "r:3 D7:1@.3", 14: "r:2 B6:.5@.3 G6:.5@.26 D7:1@.32", 15: "r:2 C7:.5@.3 G6:.5@.26 D7:1@.32" }, "color", 0.3);
  const tri = score({ 0: "C5:1 r:3", 6: "C5:1 r:3", 14: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 6: "C3:1@.3 r:3", 7: "G2:.5@.3 G2:.5@.24 r:3" }, "bass", 0.3);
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
    title: "The Humongous Fungus (E minor to G major, 100 bpm)", seed: 3030, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "honey", bars: 2, mood: "playful", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "hidden", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.46] },
      { id: "reveal", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["hook"], dyn: [0.56, 0.62] },
      { id: "fields", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.52] },
      { id: "mycelium", bars: 2, mood: "tender", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "roots", bars: 2, mood: "tender", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "discovery", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["hook"], dyn: [0.5, 0.56] },
      { id: "finale", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
