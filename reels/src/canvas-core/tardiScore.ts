// THE SCORE for "The Tiny Animal That Can Survive Outer Space": a curious, cinematic science adventure at about
// 106 bpm (a beat = 17 frames), 4/4, 19 bars cut to the film's ten shots. Marimba, celesta, pizzicato strings, airy pads and soft percussion
// as the brief asks, with a flute for the light woodwinds, a French horn for the build, a violin for the joyful
// strings, a cello for the thoughtful minor turn, a glockenspiel for the sparkles. No vocals, no horror sounds, no
// aggressive beats.
// A mysterious celesta in A minor (space) -> a playful marimba (the lab, the moss) -> a light flute over soft ticking
// (the water dries up) -> near silence, pad and a few celesta notes (life on pause) -> a build in C major, horn and
// strings with a soft timpani (the launch, ten days in orbit) -> joyful violin (they survived) -> a brief thoughtful
// minor on the cello (not invincible) -> an uplifting finale with a button.
//
// The motif: THE TUN, a curl down and back up (A5 . E5 A5 C6 B5), first on the celesta, last on the flute.
//
//   bars  0-1   space      celesta over an airy pad
//   bars  2-3   lab        a playful marimba over pizzicato
//   bars  4-5   drying     flute over soft ticks and held strings
//   bars  6-8   pause      a pad and a few celesta notes
//   bars  9-11  launch     horn in C major, strings, timpani swell
//   bars 12-13  survived   joyful violin, strings, pizzicato
//   bars 14-15  limits     a thoughtful cello in A minor
//   bars 16-18  finale     flute and marimba, horn chords, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm, the brief asks ~104)
const BAR: [string, string][] = [["Am", "F"], ["Dm", "E"], ["Am", "C"], ["F", "G"], ["Am", "Em"], ["F", "E"], ["Am", "Am"], ["F", "F"], ["Dm", "E"], ["C", "G"],
  ["Am", "F"], ["G", "G"], ["C", "F"], ["G", "C"], ["Am", "Dm"], ["F", "E"], ["Am", "Em"], ["F", "G"], ["C", "C"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Am: ["A", "C", "E"], F: ["F", "A", "C"], Dm: ["D", "F", "A"], E: ["E", "G#", "B"], C: ["C", "E", "G"], G: ["G", "B", "D"], Em: ["E", "G", "B"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, "G#": 8, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const tardiScore = (): Piece => {
  const celesta = score({ 0: "A5:1.5@.4 E5:.5@.36 A5:.5@.38 C6:.5@.42 B5:1@.4", 1: "D6:1@.42 C6:.5@.4 A5:.5@.38 G#5:1.5@.42 r:.5",
    6: "E6:2@.3 C6:2@.28", 7: "A5:2@.26 r:2", 8: "F5:1@.26 r:1 G#5:1@.28 r:1" }, "melody", 0.4);
  const marMel = score({ 2: "A5:.5@.46 C6:.25@.44 E6:.25@.44 A6:1@.48 G6:.5@.46 E6:.5@.44 C6:1@.44", 3: "F5:.5@.46 A5:.25@.44 C6:.25@.46 F6:1@.48 D6:.5@.46 B5:.5@.44 G5:1@.44" }, "melody", 0.48);
  const flute = score({ 4: "E5:1@.4 A5:1@.42 B5:1@.44 G5:1@.42", 5: "A5:1@.44 C6:.5@.44 A5:.5@.42 G#5:1.5@.44 r:.5",
    16: "A5:1.5@.5 E5:.5@.48 A5:.5@.5 C6:.5@.52 B5:1@.52", 17: "C6:.5@.5 F6:.5@.5 A6:1@.52 G6:.5@.5 B6:.5@.5 D7:1@.5", 18: "C7:1@.42 G6:.5@.32 E6:.5@.28 C6:1@.24 r:1" }, "melody", 0.5);
  const horn = score({ 9: "C4:.75@.5 E4:.25@.5 G4:1@.52 D4:.75@.52 G4:.25@.52 B4:1@.54", 10: "C5:1.5@.56 A4:.5@.52 A4:1@.54 C5:1@.56", 11: "B4:.5@.56 D5:.5@.58 G5:2@.6 F5:.5@.56 D5:.5@.54" }, "melody", 0.54);
  const violin = score({ 12: "G4:.5@.5 C5:.5@.52 E5:1@.54 F5:.5@.54 A5:.5@.56 C6:1@.58", 13: "B5:.5@.58 D6:.5@.58 G5:1@.54 E5:.5@.54 G5:.5@.56 C6:1@.58" }, "melody", 0.54);
  const cello = score({ 14: "E4:1.5@.42 C4:.5@.4 D4:1.5@.42 F4:.5@.4", 15: "A4:1@.42 C5:.5@.42 A4:.5@.4 G#4:1.5@.44 r:.5" }, "melody", 0.44);
  const marimba = score({ ...each([4, 5], (b) => halves(b, (c) => ripple(c, 3, 0.14))), ...each([9, 10, 11], (b) => halves(b, (c) => ripple(c, 4, 0.16))), ...each([16, 17], (b) => halves(b, (c) => ripple(c, 4, 0.2))), 18: "C5:.5@.14 E5:.5@.14 G5:.5@.12 C6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([2, 3, 12, 13, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 ${TONES[c][1]}3:.5`)), "bass", 0.4);
  const strings = score(each([4, 5, 9, 10, 11, 12, 13, 14, 15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.22`)), "accomp", 0.34);
  const horns = score({ 11: halves(11, (c) => `[${voice(c, 3).join(" ")}]:2@.28`), 17: halves(17, (c) => `[${voice(c, 3).join(" ")}]:2@.3`), 18: "[C3 G3 C4 E4]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score(each([0, 1, 6, 7, 8, 14, 15], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.26);
  const bass = score({ ...each([2, 3, 9, 10, 11, 12, 13], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([14, 15], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.34`)), ...each([16, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`)), 18: "C2:1@.2 r:3" }, "bass", 0.44);
  const glock = score({ 1: "r:3 E7:1@.3", 3: "r:3 D7:1@.28", 12: "r:2 E7:.5@.3 C7:.5@.26 G7:1@.32", 13: "r:2 D7:.5@.3 B6:.5@.26 C7:1@.32" }, "color", 0.3);
  const tick = score(each([4, 5], () => "C5:.5@.3 C5:.5@.2 C5:.5@.26 C5:.5@.2 C5:.5@.3 C5:.5@.2 C5:.5@.26 C5:.5@.2"), "drum", 0.24);
  const tri = score({ 0: "C5:1 r:3", 9: "C5:1 r:3", 12: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 10: "r:2 F2:.5@.22 F2:.5@.24 F2:.5@.26 F2:.5@.28", 11: "G2:.5@.3 G2:.5@.32 G2:.5@.34 G2:.5@.36 G2:2@.38", 12: "C3:1@.3 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 2, pan: 0.2, send: 0.5 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 6, pan: -0.1, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: 0.1, send: 0.45 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: 1, pan: -0.05, send: 0.38, opts: { type: "horn", bright: 0.65 } },
    { id: "violin", inst: "bowedSolo", role: "melody", notes: violin, gainDb: -1, pan: 0.05, send: 0.42 },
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
    title: "The Tiny Animal That Can Survive Outer Space (A minor to C major, ~106 bpm)", seed: 3131, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "space", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["hook"], dyn: [0.32, 0.36] },
      { id: "lab", bars: 2, mood: "playful", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "drying", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "pause", bars: 3, mood: "tender", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.26, 0.28] },
      { id: "launch", bars: 3, mood: "hopeful", key: "C", mode: "major", melody: ["hook"], dyn: [0.5, 0.62] },
      { id: "survived", bars: 2, mood: "playful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.56, 0.58] },
      { id: "limits", bars: 2, mood: "tender", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "finale", bars: 3, mood: "triumph", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.8, 0.86], ending: "button" },
    ] },
    parts,
  };
};
