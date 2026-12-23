// THE SCORE for "Egypt's 3,200-Year-Old Royal Discovery!": a cinematic archaeology-discovery cue at ~105.9 bpm (a beat
// = 17 frames at 30 fps; the brief asks 105, which gives no whole-frame beat), 4/4, 19 bars under the film's ten shots
// (the last beat of the film is the button's ring). Warm flute, celesta, marimba, pizzicato strings and gentle
// orchestral percussion, as the brief asks. D minor with its raised seventh (C#, harmonic minor) for the intrigue and
// the descent, D dorian for curiosity, opening into D major for the discoveries and the finale.
// No vocals; an evocation of "ancient", not a quotation of any real Egyptian music.
// A flute call over a drone (dawn at Saqqara) -> a curious marimba (the map) -> low strings going down (the shaft) ->
// the motif turned major with horns and timpani (three sarcophagi) -> a gentle flute (the queen) -> warm horn (the
// prince) -> a playful marimba (the restorer) -> celesta sparkle (the objects) -> a thoughtful flute (still studied)
// -> the uplifting finale with a button.
//
// The motif: THE SEALED DOOR, a rise to the third, a slip down through the leading tone and a leap home
// (A4 D5 F5 E5 C#5 D5 A5): a door found, a breath, and the way in. Minor at first; major at the reveal (F#5).
//
//   bars  0-1   secret      the motif on flute over a harp drone, glockenspiel chime
//   bars  2-3   saqqara     a curious marimba (dorian) over pizzicato
//   bars  4-5   shaft       low strings stepping down, timpani roll into...
//   bars  6-7   sarcophagi  the motif in D major, horns, timpani, triangle
//   bars  8-9   queen       a gentle flute phrase over pizzicato
//   bars 10-11  prince      a warm horn line over strings
//   bars 12-13  restorer    a playful marimba hook, shaker
//   bars 14-15  crafts      celesta sparkle, glockenspiel
//   bar  16     mystery     the motif's first half on flute, dorian, drone
//   bars 17-18  finale      G - A - D: flute high, horns, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["Dm", "A"], ["Bb", "A"], ["Dm", "G"], ["Dm", "C"], ["Dm", "Bb"], ["Gm", "A"], ["D", "G"], ["Bm", "A"], ["G", "D"], ["Em", "A"],
  ["D", "Bm"], ["G", "A"], ["D", "G"], ["A", "D"], ["G", "D"], ["Em", "A"], ["Dm", "G"], ["G", "A"], ["D", "D"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { D: ["D", "F#", "A"], Dm: ["D", "F", "A"], C: ["C", "E", "G"], G: ["G", "B", "D"], Gm: ["G", "Bb", "D"], Em: ["E", "G", "B"], A: ["A", "C#", "E"], Bm: ["B", "D", "F#"], Bb: ["Bb", "D", "F"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, "F#": 6, G: 7, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G", "Bb"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v}`; };

export const saqqaraScore = (): Piece => {
  const flute = score({ 0: "A4:.5@.34 D5:.5@.36 F5:.75@.38 E5:.25@.36 C#5:.5@.36 D5:.5@.36 A5:1@.4", 1: "Bb5:1@.4 A5:.5@.38 G5:.5@.36 F5:.5@.36 E5:.5@.34 C#5:1@.34",
    6: "A5:.5@.46 D6:.5@.48 F#6:.75@.5 E6:.25@.48 C#6:.5@.48 D6:.5@.48 A6:1@.52", 7: "B6:1@.5 A6:.5@.48 F#6:.5@.46 E6:1.5@.46 r:.5",
    8: "B5:1.5@.4 A5:.5@.38 F#5:1@.38 A5:1@.4", 9: "G5:1@.4 E5:.5@.38 F#5:.5@.38 E5:1.5@.36 r:.5",
    16: "A4:.5@.36 D5:.5@.38 F5:.75@.4 E5:.25@.38 D5:1@.38 B4:1@.36",
    17: "D6:.5@.5 B5:.5@.5 G5:.5@.5 B5:.5@.52 C#6:.5@.52 E6:.5@.54 A6:.5@.52 G6:.5@.54", 18: "F#6:1.5@.56 E6:.25@.44 D6:.25@.38 A5:.5@.32 D6:1.5@.3" }, "melody", 0.48);
  const marMel = score({ 2: "D5:.5@.46 F5:.5@.44 A5:.5@.46 B5:.5@.46 D6:.5@.48 B5:.5@.44 G5:1@.46", 3: "A5:.5@.46 F5:.5@.44 D5:.5@.44 F5:.5@.44 E5:.5@.46 G5:.5@.46 C6:1@.48",
    12: "D6:.25@.46 r:.25 A5:.25@.44 r:.25 F#5:.5@.46 A5:.5@.46 B5:.25@.46 r:.25 G5:.25@.44 r:.25 D5:1@.46", 13: "E5:.5@.46 A5:.5@.46 C#6:.5@.48 E6:.5@.5 D6:1@.5 r:1" }, "melody", 0.44);
  const cello = score({ 4: "A3:1@.4 G3:.5@.38 F3:.5@.38 D3:1@.4 F3:1@.38", 5: "G3:1@.42 Bb3:.5@.42 A3:.5@.44 G3:.5@.44 F3:.5@.46 E3:1@.48" }, "melody", 0.44);
  const celesta = score({ 14: "B5:.5@.36 D6:.5@.38 G6:.5@.4 D6:.5@.36 A5:.5@.36 D6:.5@.38 F#6:1@.4", 15: "E6:.5@.36 B5:.5@.34 G5:.5@.34 B5:.5@.36 C#6:.5@.38 E6:.5@.4 A6:1@.42" }, "melody", 0.4);
  const horn = score({ 10: "F#4:1@.5 A4:.5@.5 D5:.5@.52 D5:1@.54 B4:1@.5", 11: "B4:1@.5 D5:.5@.52 G5:.5@.54 E5:1.5@.52 r:.5", 17: "D5:2@.6 E5:2@.62", 18: "F#5:2@.62 r:2" }, "melody", 0.56);
  const glock = score({ 0: "r:2 D7:.5@.24 A6:.5@.22 r:1", 6: "r:3 A6:1@.26", 14: "r:2 D7:1@.26 r:1", 18: "r:1 A6:.5@.24 D7:.5@.24 F#7:1@.26 r:1" }, "color", 0.32);
  const drone = score(each([0, 1, 4, 5, 16], () => "D3:1@.3 A3:1@.26 D4:1@.26 A3:1@.28"), "accomp", 0.3);
  const marimba = score(each([2, 3, 12, 13, 14, 15], (b) => halves(b, (c) => ripple(c, 4, 0.14))), "accomp", 0.34);
  const pizz = score(each([2, 3, 6, 7, 8, 9, 10, 11, 12, 13], (b) => halves(b, (c) => `${TONES[c][0]}3:.5 r:.5 ${TONES[c][1]}3:.5 r:.5`)), "bass", 0.4);
  const strings = score(each([4, 5, 6, 7, 10, 11, 14, 15, 17], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b === 17 ? 0.3 : b < 6 ? 0.18 : 0.24}`)), "accomp", 0.34);
  const horns = score({ 6: halves(6, (c) => `[${voice(c, 3).join(" ")}]:2@.26`), 17: halves(17, (c) => `[${voice(c, 3).join(" ")}]:2@.3`), 18: "[D2 A2 D3 F#3]:1@.22 r:3" }, "accomp", 0.36);
  const pad = score({ ...each([0, 1, 16], () => "[D3 A3]:4"), ...each([8, 9], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)) }, "accomp", 0.26);
  const bass = score({ ...each([2, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([0, 1, 16], () => "D2:4@.26"), ...each([4, 5], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.32`)),
    17: halves(17, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`), 18: "D2:1@.24 r:3" }, "bass", 0.44);
  const shaker = score(each([10, 11, 12, 13, 14, 15, 17], () => "C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.5@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 6: "C5:1 r:3", 14: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 5: "r:2 A2:.5@.2 A2:.5@.22 A2:.5@.25 A2:.5@.28", 6: "D2:1@.36 r:3", 7: "D2:.5@.2 r:1.5 A2:.5@.2 r:1.5", 17: "D2:1@.3 r:1 D2:.5@.26 D2:.5@.3 r:1", 18: "D2:1@.32 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: 0, pan: 0.1, send: 0.45 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 5, pan: -0.1, send: 0.3 },
    { id: "cello", inst: "strings", role: "melody", notes: cello, gainDb: -2, pan: -0.15, send: 0.4 },
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 4, pan: 0.2, send: 0.5 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: 4, pan: -0.05, send: 0.38, opts: { type: "horn", bright: 0.6 } },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "drone", inst: "harp", role: "accomp", notes: drone, gainDb: -8, pan: -0.25, send: 0.5 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -14, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.45 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -10, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -16, opts: { cut: 1400, attack: 1.0, release: 2.0, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.25, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -12, send: 0.3 },
  ];
  return {
    title: "Egypt's 3,200-Year-Old Royal Discovery! (D minor to D major, ~106 bpm)", seed: 4242, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "secret", bars: 2, mood: "tension", key: "D", mode: "harmonicMinor", melody: ["hook"], dyn: [0.26, 0.32] },
      { id: "saqqara", bars: 2, mood: "curious", key: "D", mode: "dorian", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "shaft", bars: 2, mood: "tension", key: "D", mode: "harmonicMinor", melody: ["stepwise"], dyn: [0.34, 0.4] },
      { id: "sarcophagi", bars: 2, mood: "awe", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.5, 0.48] },
      { id: "queen", bars: 2, mood: "tender", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "prince", bars: 2, mood: "hopeful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.44, 0.46] },
      { id: "restorer", bars: 2, mood: "playful", key: "D", mode: "major", melody: ["hook"], dyn: [0.46, 0.46] },
      { id: "crafts", bars: 2, mood: "awe", key: "D", mode: "major", melody: ["arpeggio"], dyn: [0.42, 0.44] },
      { id: "mystery", bars: 1, mood: "curious", key: "D", mode: "dorian", melody: ["hook"], dyn: [0.34, 0.36] },
      { id: "finale", bars: 2, mood: "triumph", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.62, 0.56], ending: "button" },
    ] },
    parts,
  };
};
