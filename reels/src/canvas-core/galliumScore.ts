// THE SCORE for "The Metal That Melts in Your Hand!": a playful orchestral piece, 1800/17 bpm (about 105.9: a beat =
// 17 frames exactly; the brief asks ~105), 4/4, 18 bars cut to the film's ten shots. Marimba, pizzicato strings,
// celesta, flute and light percussion as the brief asks, with held strings, a soft pad and a glockenspiel. No vocals,
// no aggressive drums. Mysterious (E minor) → playful discovery (G major) → a cool hush for the freezing surprise
// (E minor) → a bright G major finale.
//
// The motif: THE DRIP, a falling figure that lands and bounces back (B G E · F# G), in minor while the nugget gleams in
// the dark; discovery turns it major (D B G · A B D), and the finale sings it high and full.
//
//   bars  0-1   mystery      celesta drips over a dark pad, a hushed marimba ripple
//   bars  2-3   discovery    pizzicato and marimba bounce; the flute plays the motif in G major
//   bars  4-5   heat         warm strings swell under the marimba
//   bars  6-7   melting      celesta twinkles, the motif melts downward on the flute
//   bars  8-9   not mercury  a playful pizzicato dance, a light shaker
//   bars 10-11  freezing     cool: celesta and glockenspiel over thin strings (E minor)
//   bars 12-13  supercooled  held strings, the flute hangs on a long note
//   bars 14-15  technology   the marimba runs, strings build, a soft timpani roll
//   bars 16-17  finale       the motif in full, bright; a button on bar 17
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 18, BPM = 1800 / 17;
const BAR: [string, string][] = [["Em", "C"], ["Am", "B"], ["G", "C"], ["D", "G"], ["G", "Em"], ["C", "D"], ["Em", "C"], ["G", "D"], ["G", "C"], ["Am", "D"],
  ["Em", "C"], ["Am", "B"], ["Em", "C"], ["Am", "D"], ["G", "Em"], ["C", "D"], ["G", "C"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Em: ["E", "G", "B"], C: ["C", "E", "G"], Am: ["A", "C", "E"], B: ["B", "D#", "F#"], G: ["G", "B", "D"], D: ["D", "F#", "A"] };
const PC: Record<string, number> = { C: 0, D: 2, "D#": 3, E: 4, "F#": 6, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
/** a marimba ripple: the chord's tones up and back, eighth notes */
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const galliumScore = (): Piece => {
  const celesta = score({ 0: "B5:.5@.34 G5:.5@.34 E5:1@.34 F#5:.5@.32 G5:1.5@.32", 1: "A5:.5@.32 E5:.5@.32 C5:1@.32 B4:.5@.3 D#5:1.5@.3",
    6: "E6:.5 r:.5 B5:.5 r:.5 C6:.5 r:.5 G5:1", 7: "D6:.5 r:.5 B5:.5 r:.5 A5:1 F#5:1",
    10: "B5:.5@.38 G5:.5@.38 E5:1@.38 F#5:.5@.36 G5:1.5@.36", 11: "A5:.5@.36 E5:.5@.36 C6:1@.36 B5:.5@.34 D#6:1.5@.34" }, "melody", 0.42);
  const flute = score({ 2: "D5:.5@.4 B4:.5@.4 G4:1@.4 A4:.5@.4 B4:.5@.4 D5:1@.42", 3: "E5:.5@.4 D5:.5@.4 A4:1@.4 B4:2@.4",
    6: "G5:.5@.36 E5:.5@.36 B4:1@.36 C5:.5@.34 E5:.5@.34 G4:1@.34", 7: "B4:1@.34 D5:1@.34 A4:2@.34",
    8: "D5:.5@.42 B4:.5@.42 G4:.5@.42 B4:.5@.42 C5:.5@.42 E5:.5@.42 G5:1@.42", 9: "A5:.5@.4 E5:.5@.4 C5:1@.4 F#5:1@.4 A5:1@.4",
    12: "B4:2@.34 C5:2@.34", 13: "E5:3@.34 F#5:1@.32",
    16: "D6:.5@.5 B5:.5@.5 G5:1@.5 A5:.5@.5 B5:.5@.5 D6:1@.52", 17: "G6:1@.36 D6:.5@.3 B5:.5@.28 G5:1@.26 r:1" }, "melody", 0.46);
  const marimba = score({ ...each([0, 1], (b) => halves(b, (c) => ripple(c, 4, 0.22))), ...each([2, 3, 4, 5], (b) => halves(b, (c) => ripple(c, 4, 0.3))),
    ...each([8, 9], (b) => halves(b, (c) => ripple(c, 4, 0.3))), ...each([14, 15], (b) => halves(b, (c) => ripple(c, 4, 0.28))), 16: halves(16, (c) => ripple(c, 5, 0.36)), 17: "G5:.5@.24 B5:.5@.22 D6:.5@.2 G6:.5@.2 r:2" }, "accomp", 0.38);
  const pizz = score(each([2, 3, 6, 7, 8, 9, 14, 15], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.44);
  const strings = score({ ...each([4, 5], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.34`)), ...each([10, 11], (b) => halves(b, (c) => `[${voice(c, 4).join(" ")}]:2@.24`)),
    ...each([12, 13], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.28`)), ...each([14, 15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.3`)),
    16: halves(16, (c) => `[${voice(c).join(" ")}]:2@.58`), 17: "[G3 D4 G4 B4]:1@.26 r:3" }, "accomp", 0.44);
  const pad = score(each([0, 1, 10, 11, 12, 13], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.3);
  const bass = score({ 0: "E2:4@.28", 1: "A1:2@.28 B1:2@.28", ...each([4, 5, 14, 15], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)),
    ...each([12, 13], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.3`)), 16: halves(16, (c) => `r:.5 ${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:.5@.4`), 17: "G2:1@.28 r:3" }, "bass", 0.46);
  const glock = score({ 2: "r:3 D7:1", 10: "r:2 B6:1 r:1", 11: "r:3 D#7:1", 17: "G7:1@.24 r:3" }, "color", 0.36);
  const timp = score({ 2: "G2:1 r:3", 15: "r:2 D3:.25@.18 D3:.25@.2 D3:.25@.22 D3:.25@.24 D3:.25@.26 D3:.25@.28 D3:.25@.3 D3:.25@.32", 16: "G2:1 r:3" }, "bass", 0.38);
  const shaker = score(each([2, 3, 8, 9, 16], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.18);
  const tri = score({ 0: "C5:1 r:3", 2: "C5:1 r:3", 6: "C5:1 r:3", 10: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.32);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -3, pan: 0.2, send: 0.5 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: 0.1, send: 0.45 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -5, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -7, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -14, opts: { cut: 1200, attack: 0.9, release: 1.8, spread: 0.8 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -11 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -11, pan: 0.3, send: 0.45 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -12, send: 0.3 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -20, pan: 0.3 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Gallium (E minor to G major, 105.9 bpm)", seed: 2525, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.3, 0.34] },
      { id: "discovery", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["hook"], dyn: [0.42, 0.46] },
      { id: "heat", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.46] },
      { id: "melting", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.44] },
      { id: "notmercury", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.44, 0.48] },
      { id: "freezing", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.36, 0.38] },
      { id: "supercooled", bars: 2, mood: "tender", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "technology", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.46, 0.52] },
      { id: "finale", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
