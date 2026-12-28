// THE SCORE for "Why Sunsets on Mars Are Blue!": an atmospheric space-discovery cue at 120 bpm (a beat = 15 frames at
// 30 fps), 4/4, 22 bars under the film's ten shots. Airy pads, a bell and celesta motif, harp and soft plucks for
// gentle rhythmic accents, a flute, strings, bass, a shaker and a triangle; no vocals; mixed well under the narration.
// D lydian (the raised G sharp: the "blue" note) for the glow, D dorian for the red planet and the forward scattering,
// D major for Earth's sky and its warm sunset, D aeolian for the dust, lydian again for the blue glow, a calm D major
// for the rover and the small Sun, and a lydian button.
//
// The motif: THE GLOW, a rising bell line D E F# G# A whose top step is the lydian G sharp. It opens the film as a
// question, returns in full when the blue glow appears around the setting Sun (bar 13), and closes the finale.
//
//   bars  0-1   glow      the motif on bell, celesta sparkle, the pad breathes
//   bars  2-3   red       D dorian, a low flute line over harp
//   bars  4-5   earth     D major, bright harp and celesta (Earth's blue sky)
//   bars  6-8   sunset    a warm string swell under the flute (Earth's sunset)
//   bars  9-10  dust      D aeolian, sparse, soft plucked accents and a low pad
//   bars 11-12  forward   dorian, the shaker and plucks tick like a ray tracer; a glock chime
//   bars 13-14  bluering  the motif in full, strings and celesta (the payoff)
//   bars 15-17  rover     D major, gentle data ticks, a hopeful flute
//   bars 18-19  smallsun  calm, harp and flute
//   bars 20-21  finale    the motif once more, then a held lydian button
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;
const BAR: [string, string][] = [["D", "E"], ["D", "E"], ["Dm", "G"], ["F", "C"], ["D", "A"], ["G", "D"], ["Bm", "G"], ["D", "A"], ["G", "A"], ["Dm", "Bb"], ["C", "Dm"],
  ["Dm", "G"], ["Em", "Am"], ["D", "E"], ["Bm", "E"], ["G", "D"], ["Em", "A"], ["D", "A"], ["G", "D"], ["Em", "A"], ["D", "E"], ["D", "D"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { D: ["D", "F#", "A"], E: ["E", "G#", "B"], Dm: ["D", "F", "A"], G: ["G", "B", "D"], F: ["F", "A", "C"], C: ["C", "E", "G"],
  A: ["A", "C#", "E"], Bm: ["B", "D", "F#"], Bb: ["Bb", "D", "F"], Em: ["E", "G", "B"], Am: ["A", "C", "E"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "Bb"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const marsScore = (): Piece => {
  const bell = score({
    0: "D5:.5@.36 E5:.5@.36 F#5:.5@.38 G#5:.5@.4 A5:2@.42", 1: "B5:1@.38 A5:1@.36 G#5:1@.34 E5:1@.34",
    13: "D5:.5@.46 E5:.5@.46 F#5:.5@.48 G#5:.5@.5 A5:1@.52 B5:1@.5", 14: "F#5:1@.46 D5:1@.44 E5:1@.44 G#5:1@.44",
    20: "D5:.5@.46 E5:.5@.46 F#5:.5@.48 G#5:.5@.48 A5:2@.5", 21: "F#5:2@.44 D5:2@.4",
  }, "melody", 0.44);
  const flute = score({
    2: "A4:1.5@.34 F4:.5@.32 D5:1@.34 B4:1@.34", 3: "C5:1.5@.34 A4:.5@.32 G4:1@.34 E4:1@.32",
    4: "F#5:1@.36 A5:1@.36 E5:1@.36 C#5:1@.36", 5: "B4:1@.36 D5:1@.36 A5:2@.38",
    6: "F#5:2@.38 D5:1@.36 B4:1@.36", 7: "A5:2@.42 E5:1@.4 C#5:1@.4", 8: "B4:1@.38 D5:1@.38 E5:1@.36 C#5:1@.36",
    9: "r:2 F5:2@.3", 10: "E5:2@.3 D5:2@.3", 11: "A4:2@.32 B4:2@.32", 12: "G4:2@.34 A4:1@.34 C5:1@.36",
    15: "B5:1.5@.4 A5:.5@.38 F#5:2@.4", 16: "G5:1.5@.38 E5:.5@.36 C#5:2@.38", 17: "D5:2@.36 E5:2@.36",
    18: "D5:1@.34 B4:1@.34 A4:2@.34", 19: "G4:1@.34 B4:1@.34 C#5:2@.36", 20: "r:2 B5:2@.38", 21: "A5:4@.36",
  }, "melody", 0.4);
  const cel = score({ 0: "r:3 A6:.5@.22 D7:.5@.24", 4: "r:2 F#6:.5@.3 A6:.5@.3 D7:1@.32", 5: "r:2 B6:.5@.28 D7:.5@.28 A7:1@.3",
    13: "r:2 G#6:.5@.34 B6:.5@.34 E7:1@.36", 14: "r:2 B6:.5@.32 E7:.5@.32 G#7:1@.34", 21: "r:1 D7:.5@.28 F#7:.5@.28 A7:1@.3 r:1" }, "melody", 0.36);
  const glock = score({ 12: "r:3 E7:1@.28", 13: "A6:1@.3 r:3", 15: "r:2 D7:.5@.24 r:1.5", 17: "r:2 A6:.5@.24 r:1.5" }, "color", 0.3);
  const pluck = score(each([9, 10, 11, 12, 15, 16, 17], (b) => halves(b, (c) => ripple(c, 4, b === 11 || b === 12 ? 0.18 : 0.14))), "accomp", 0.3);
  const harp = score(each([2, 3, 4, 5, 6, 7, 8, 18, 19], (b) => halves(b, (c) => ripple(c, 3, 0.14))), "accomp", 0.32);
  const strings = score(each([6, 7, 8, 13, 14, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 13 ? 0.28 : 0.24}`)), "accomp", 0.32);
  const pad = score({ ...each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[D3 A3 F#4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([11, 12, 15, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 18, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 21: "D2:1@.3 r:3" }, "bass", 0.42);
  const ticks = score(each([11, 12, 15, 16, 17], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.26);
  const tri = score({ 0: "C5:1 r:3", 7: "C5:1 r:3", 13: "C5:1 r:3", 20: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "bell", inst: "fmBell", role: "melody", notes: bell, gainDb: 4, pan: 0.05, send: 0.45 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: -0.1, send: 0.4 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 5, pan: 0.2, send: 0.4 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -13, pan: 0.3, send: 0.45 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -14, pan: -0.2, send: 0.3 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -14, pan: -0.25, send: 0.35 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.4 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -22, opts: { cut: 1500, attack: 1.0, release: 1.8, spread: 0.95 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -16 },
    { id: "ticks", inst: "hat", role: "drum", notes: ticks, gainDb: -23, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -27, pan: -0.3, send: 0.4 },
  ];
  return {
    title: "Why Sunsets on Mars Are Blue! (D lydian glow, dorian, major, aeolian dust, 120 bpm)", seed: 5151, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "glow", bars: 2, mood: "awe", key: "D", mode: "lydian", melody: ["hook"], dyn: [0.32, 0.34] },
      { id: "red", bars: 2, mood: "curious", key: "D", mode: "dorian", melody: ["stepwise"], dyn: [0.34, 0.36] },
      { id: "earth", bars: 2, mood: "hopeful", key: "D", mode: "major", melody: ["arpeggio"], dyn: [0.36, 0.38] },
      { id: "sunset", bars: 3, mood: "tender", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "dust", bars: 2, mood: "eerie", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.32] },
      { id: "forward", bars: 2, mood: "curious", key: "D", mode: "dorian", melody: ["sequence"], dyn: [0.36, 0.4] },
      { id: "bluering", bars: 2, mood: "awe", key: "D", mode: "lydian", melody: ["hook"], dyn: [0.48, 0.46] },
      { id: "rover", bars: 3, mood: "hopeful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "smallsun", bars: 2, mood: "calm", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.34, 0.36] },
      { id: "finale", bars: 2, mood: "awe", key: "D", mode: "lydian", melody: ["themeTransformation"], dyn: [0.42, 0.4], ending: "button" },
    ] },
    parts,
  };
};
