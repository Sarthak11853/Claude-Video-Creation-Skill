// THE SCORE for "The Sahara Desert Was Once Green!": a cinematic orchestral adventure, 1800/17 bpm (about 105.9: a
// beat = 17 frames exactly; the brief asks ~105), 4/4, 19 bars cut to the film's ten shots. Strings, flute, marimba,
// warm brass and light percussion as the brief asks, with harp, pizzicato, celesta and glockenspiel. No vocals, no
// aggressive drums. Mystery (D minor) → discovery (D major, on the portal) → wonder → a quiet transformation (B minor)
// → an uplifting D major finale.
//
// The motif: the WIND OVER THE DUNES, a rising-and-turning figure (A D E F · A G E), in minor on the golden dune; the
// portal turns it major (A D E F# · A B A), and the finale sings it in full.
//
//   bars  0-1   mystery      the flute alone over a dark pad and a soft marimba ripple
//   bars  2-3   portal       a harp sweep and the motif in D major on strings
//   bars  4-6   lakes, life  marimba and pizzicato dance; the flute sings; a light shaker
//   bars  7-8   orbit        celesta and glockenspiel twinkle over held strings (space)
//   bars  9-10  monsoon      strings swell, a soft timpani roll, the horns enter
//   bars 11-12  mega-chad    the theme broad on horns and strings
//   bars 13-14  fading       a quiet transformation: the flute alone over thin strings (B minor)
//   bars 15-16  desert       harp and pizzicato rebuild, still hushed
//   bars 17-18  finale       the motif in full, uplifting, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19, BPM = 1800 / 17;
const BAR: [string, string][] = [["Dm", "Bb"], ["Gm", "C"], ["D", "G"], ["Bm", "A"], ["D", "G"], ["Em", "A"], ["D", "A"], ["Bm", "G"], ["Em", "A"], ["D", "Bm"],
  ["G", "A"], ["D", "G"], ["Bm", "A"], ["Bm", "G"], ["Em", "A"], ["Bm", "G"], ["Em", "A"], ["D", "G"], ["D", "D"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], Gm: ["G", "Bb", "D"], C: ["C", "E", "G"], D: ["D", "F#", "A"], G: ["G", "B", "D"], Bm: ["B", "D", "F#"], A: ["A", "C#", "E"], Em: ["E", "G", "B"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, "F#": 6, G: 7, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "B"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const saharaScore = (): Piece => {
  const flute = score({ 0: "A4:.5@.36 D5:.5@.36 E5:.5@.36 F5:.5@.36 A5:1.5@.38 G5:.25@.34 E5:.25@.34", 1: "D5:1@.34 Bb4:1@.34 C5:1.5@.34 r:.5",
    5: "B5:.5@.4 A5:.5@.4 G5:.5@.4 E5:.5@.4 A5:1@.4 C#6:.5@.4 E6:.5@.4", 6: "F#6:1.5@.4 E6:.5@.4 D6:1@.38 C#6:1@.38",
    13: "F#5:1.5 E5:.5 D5:1 B4:1", 14: "G4:1 B4:.5 D5:.5 E5:1.5 C#5:.5", 15: "D5:2 B4:1 r:1" }, "melody", 0.46);
  const marimba = score({ 0: "D5:.5@.26 A4:.5@.26 F5:.5@.26 A4:.5@.26 D5:.5@.26 Bb4:.5@.26 F5:.5@.26 Bb4:.5@.26", 1: "D5:.5@.26 G4:.5@.26 Bb4:.5@.26 G4:.5@.26 C5:.5@.26 G4:.5@.26 E5:.5@.26 G4:.5@.26",
    4: "D5:.5@.32 F#5:.5@.32 A5:.5@.32 F#5:.5@.32 G5:.5@.32 B5:.5@.32 D6:.5@.32 B5:.5@.32", 5: "E5:.5@.32 G5:.5@.32 B5:.5@.32 G5:.5@.32 E5:.5@.32 A5:.5@.32 C#6:.5@.32 A5:.5@.32", 6: "D5:.5@.32 F#5:.5@.32 A5:.5@.32 D6:.5@.32 C#6:.5@.32 A5:.5@.32 E5:.5@.32 A5:.5@.32",
    17: "A5:.5@.4 D6:.5@.4 F#6:.5@.4 D6:.5@.4 B5:.5@.4 D6:.5@.4 G6:.5@.4 D6:.5@.4" }, "accomp", 0.4);
  const theme = score({ 2: "A4:.5 D5:.5 E5:.5 F#5:.5 A5:1 B5:.5 A5:.5", 3: "F#5:1 D5:1 E5:2",
    11: "A4:.5 D5:.5 E5:.5 F#5:.5 A5:1.5 B5:.5", 12: "A5:1 F#5:1 E5:2",
    17: "A5:.5 D6:.5 E6:.5 F#6:.5 A6:1 B6:.5 A6:.5", 18: "F#6:1 E6:.5 F#6:.5 D6:1@.4 r:1" }, "melody", 0.5);
  const horn = score({ 10: "r:2 E4:1@.34 C#4:1@.34", 11: "D4:2@.36 D4:1@.36 E4:1@.36", 12: "F#4:2@.36 E4:2@.34", 17: "D4:2 D4:2", 18: "A4:1 r:3" }, "accomp", 0.42);
  const celesta = score({ 7: "F#6:.5 r:.5 D6:.5 r:.5 B5:.5 r:.5 G6:1", 8: "E6:.5 r:.5 G6:.5 r:.5 A6:1 E6:1", 9: "r:2 F#6:2" }, "melody", 0.46);
  const strings = score({ ...each([2, 3], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.36`)), ...each([7, 8], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2@.3`)),
    9: halves(9, (c) => `[${voice(c).join(" ")}]:2@.38`), 10: halves(10, (c) => `[${voice(c).join(" ")}]:2@.36`),
    ...each([11, 12], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.4`)), ...each([13, 14], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.26`)),
    ...each([15, 16], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.32`)),
    17: halves(17, (c) => `[${voice(c).join(" ")}]:2@.62`), 18: "[D3 A3 D4 F#4]:1@.4 r:3" }, "accomp", 0.44);
  const pad = score(each([0, 1, 7, 8, 13, 14], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.32);
  const pizz = score(each([4, 5, 6, 15, 16], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.46);
  const bass = score({ ...each([...range(2, 6), 9, 10, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)), ...each([11, 12], (b) => halves(b, (c) => `r:.5 ${low(TONES[c][0])}:1@.36 ${low(TONES[c][0])}:.5@.36`)), 0: "D2:4@.3", 1: "G2:2@.3 C2:2@.3", 18: "D2:1 r:3" }, "bass", 0.48);
  const harp = score({ 2: "D4:.25 F#4:.25 A4:.25 D5:.25 F#5:.25 A5:.25 D6:.25 r:.25 r:2", 15: "B3:.25 D4:.25 F#4:.25 B4:.25 D5:.25 F#5:.25 B5:.25 r:.25 r:2",
    16: "E4:.25 G4:.25 B4:.25 E5:.25 G5:.25 B5:.25 E6:.25 r:.25 A4:.25 C#5:.25 E5:.25 A5:.25 C#6:.25 E6:.25 A6:.25 r:.25" }, "color", 0.42);
  const glock = score({ 2: "r:3 A6:1", 7: "r:2 D7:1 r:1", 8: "r:3 E7:1", 18: "D7:1 r:3" }, "color", 0.38);
  const timp = score({ 2: "D2:1 r:3", 10: "r:2 A2:.25@.25 A2:.25@.28 A2:.25@.3 A2:.25@.32 A2:.25@.34 A2:.25@.36 A2:.25@.38 A2:.25@.4", 17: "D2:1 r:3" }, "bass", 0.4);
  const shaker = score(each([4, 5, 6, 17], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.2);
  const kick = score({ 17: "C2:1 r:1 C2:1 r:1" }, "drum", 0.24);
  const tri = score({ 0: "C5:1 r:3", 4: "C5:1 r:3", 7: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.34);
  const parts: Part[] = [
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: 0.1, send: 0.45 },
    { id: "theme", inst: "strings", role: "melody", notes: theme, gainDb: -4, pan: -0.05, send: 0.45 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -5, pan: -0.2, send: 0.3 },
    { id: "horn", inst: "brass", role: "accomp", notes: horn, gainDb: -9, send: 0.45, opts: { type: "horn", bright: 0.6 } },
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -3, pan: 0.2, send: 0.5 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -14, opts: { cut: 1300, attack: 0.9, release: 1.8, spread: 0.8 } },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -7, pan: 0.2, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -11 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -8, pan: -0.3, send: 0.4 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -11, pan: 0.3, send: 0.45 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -12, send: 0.3 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -20, pan: 0.3 },
    { id: "kick", inst: "kick", role: "drum", notes: kick, gainDb: -20 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Green Sahara (D minor to D major, 105.9 bpm)", seed: 2424, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.3, 0.34] },
      { id: "portal", bars: 2, mood: "awe", key: "D", mode: "major", melody: ["hook"], dyn: [0.46, 0.5] },
      { id: "life", bars: 3, mood: "playful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.46] },
      { id: "orbit", bars: 2, mood: "awe", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.44] },
      { id: "monsoon", bars: 2, mood: "hopeful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.44, 0.5] },
      { id: "megachad", bars: 2, mood: "awe", key: "D", mode: "major", melody: ["hook"], dyn: [0.52, 0.55] },
      { id: "fading", bars: 2, mood: "tender", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "desert", bars: 2, mood: "tender", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.38, 0.42] },
      { id: "finale", bars: 2, mood: "triumph", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
