// THE SCORE for "The Shark That Can Live for 400 Years!": a mysterious, cinematic underwater adventure at 100 bpm
// (a beat = 18 frames at 30 fps; the brief asks ~102, which gives no whole-frame beat), 4/4, 18 bars cut to the film's
// ten shots. Celesta, pizzicato strings, marimba, a soft cello, a flute and light percussion as the brief asks, with a
// French horn for the discovery swell and a violin for the warm rising strings. No vocals, no horror sounds.
// A mysterious celesta in D minor (the Arctic) -> a gentle marimba (meet the shark) -> soft ticking strings and a
// curious flute (slow growth, the clue in its eye) -> an investigative marimba (radiocarbon) -> a horn swell that lands
// in F major on "three hundred ninety-two" -> a reflective celesta (an estimate) -> warm rising violin (150 years to
// grow up) -> a curious cello over a soft pad (why so long?) -> an uplifting finale with a button.
//
// The motif: THE CLUE, a fall and a climb back (D6 . A5 F5 A5 D6), first on the celesta, last on the flute in F.
//
//   bars  0-1   arctic     celesta over an airy pad
//   bars  2-3   meet       a gentle marimba over pizzicato
//   bars  4-5   clue       flute over soft ticks and held strings
//   bars  6-7   lab        an investigative marimba
//   bars  8-9   discovery  horn swell, strings, timpani; arrives in F
//   bars 10-11  estimate   a reflective celesta and pad
//   bars 12-13  grow       warm violin, strings, pizzicato
//   bars 14-15  why        a curious cello, pad, glockenspiel
//   bars 16-17  finale     flute and marimba, horn chords, a button on bar 17
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 18;
const BPM = 100;                                                   // a beat = 18 frames at 30 fps
const BAR: [string, string][] = [["Dm", "Bb"], ["Gm", "A"], ["Dm", "F"], ["Bb", "C"], ["Dm", "Am"], ["Bb", "A"], ["Dm", "C"], ["Bb", "A"], ["Bb", "C"],
  ["F", "F"], ["Dm", "Bb"], ["Gm", "A"], ["F", "C"], ["Bb", "C"], ["Dm", "Gm"], ["Bb", "A"], ["Bb", "C"], ["F", "F"]];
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

export const gsharkScore = (): Piece => {
  const celesta = score({ 0: "D6:1.5@.4 A5:.5@.36 F5:.5@.38 A5:.5@.4 D6:1@.42", 1: "G5:1@.4 Bb5:.5@.4 D6:.5@.42 C#6:1.5@.42 r:.5",
    10: "F6:2@.3 D6:2@.28", 11: "Bb5:2@.28 A5:1@.28 r:1" }, "melody", 0.4);
  const marMel = score({ 2: "D5:.5@.46 F5:.25@.44 A5:.25@.44 D6:1@.48 C6:.5@.46 A5:.5@.44 F5:1@.44", 3: "Bb4:.5@.46 D5:.25@.44 F5:.25@.46 Bb5:1@.48 G5:.5@.46 E5:.5@.44 C5:1@.44",
    6: "D5:.5@.44 A5:.5@.44 F5:.5@.42 A5:.5@.44 E5:.5@.44 G5:.5@.44 C6:1@.46", 7: "D5:.5@.44 F5:.5@.44 Bb5:1@.46 A5:.5@.44 E5:.5@.42 C#5:1@.44" }, "melody", 0.46);
  const flute = score({ 4: "A5:1@.4 F5:1@.42 E5:1@.42 C5:1@.4", 5: "D5:1@.42 F5:.5@.42 D5:.5@.4 C#5:1.5@.44 r:.5",
    16: "Bb5:1@.5 D6:.5@.5 F6:.5@.52 E6:1@.52 G6:1@.52", 17: "A6:1.5@.5 F6:.5@.4 C6:.5@.32 A5:.5@.26 F5:1@.24" }, "melody", 0.5);
  const horn = score({ 8: "Bb3:.75@.5 D4:.25@.5 F4:1@.52 C4:.75@.52 E4:.25@.54 G4:1@.56", 9: "A4:1.5@.6 F4:.5@.56 C5:2@.62" }, "melody", 0.56);
  const violin = score({ 12: "F4:.5@.5 A4:.5@.52 C5:1@.54 E5:.5@.54 G5:.5@.56 C6:1@.58", 13: "D5:.5@.56 F5:.5@.56 Bb5:1@.58 C6:.5@.58 E6:.5@.58 G5:1@.54" }, "melody", 0.54);
  const cello = score({ 14: "D4:1.5@.42 F4:.5@.4 G4:1.5@.42 Bb4:.5@.4", 15: "F4:1@.42 D4:.5@.42 F4:.5@.4 E4:1.5@.44 r:.5" }, "melody", 0.44);
  const marimba = score({ ...each([4, 5], (b) => halves(b, (c) => ripple(c, 3, 0.14))), ...each([8, 9], (b) => halves(b, (c) => ripple(c, 4, 0.16))), 16: halves(16, (c) => ripple(c, 4, 0.2)), 17: "F5:.5@.16 A5:.5@.14 C6:.5@.12 F6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([2, 3, 6, 7, 12, 13, 16], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const strings = score(each([3, 4, 5, 8, 9, 12, 13, 14, 15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.22`)), "accomp", 0.34);
  const horns = score({ 9: halves(9, (c) => `[${voice(c, 3).join(" ")}]:2@.3`), 16: halves(16, (c) => `[${voice(c, 3).join(" ")}]:2@.3`), 17: "[F2 C3 F3 A3]:1@.22 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 10, 11, 14, 15], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 6, 7, 8, 9, 12, 13], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([14, 15], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.34`)), 16: halves(16, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`), 17: "F2:1@.22 r:3" }, "bass", 0.44);
  const glock = score({ 1: "r:3 A6:1@.3", 3: "r:3 C7:1@.28", 9: "r:2 A6:.5@.3 F6:.5@.26 C7:1@.32", 14: "r:3 D7:1@.26", 15: "r:3 E7:1@.26" }, "color", 0.3);
  const tick = score(each([3, 4, 5], () => "C5:.5@.3 C5:.5@.2 C5:.5@.26 C5:.5@.2 C5:.5@.3 C5:.5@.2 C5:.5@.26 C5:.5@.2"), "drum", 0.24);
  const tri = score({ 0: "C5:1 r:3", 8: "C5:1 r:3", 12: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 8: "r:2 C3:.5@.22 C3:.5@.24 C3:.5@.26 C3:.5@.28", 9: "F2:1@.34 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 2, pan: 0.2, send: 0.5 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 6, pan: -0.1, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: 0.1, send: 0.45 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: 3, pan: -0.05, send: 0.38, opts: { type: "horn", bright: 0.65 } },
    { id: "violin", inst: "bowedSolo", role: "melody", notes: violin, gainDb: -5, pan: 0.05, send: 0.42 },
    { id: "cello", inst: "bowedSolo", role: "melody", notes: cello, gainDb: 0, pan: -0.05, send: 0.4, opts: { cello: true } },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -12, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.45 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -10, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -16, opts: { cut: 1400, attack: 1.0, release: 2.0, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -12, pan: 0.3, send: 0.45 },
    { id: "tick", inst: "hat", role: "drum", notes: tick, gainDb: -24, pan: -0.25, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -10, send: 0.3 },
  ];
  return {
    title: "The Shark That Can Live for 400 Years! (D minor to F major, 100 bpm)", seed: 3232, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "arctic", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "meet", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "clue", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "lab", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.44, 0.46] },
      { id: "discovery", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["hook"], dyn: [0.62, 0.8] },
      { id: "estimate", bars: 2, mood: "tender", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.32] },
      { id: "grow", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.46] },
      { id: "why", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "finale", bars: 2, mood: "triumph", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.8, 0.86], ending: "button" },
    ] },
    parts,
  };
};
