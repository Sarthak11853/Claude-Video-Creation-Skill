// THE SCORE for "A Moon Where It Rains Methane!": an atmospheric science-documentary cue at ~105.9 bpm (a beat = 17
// frames at 30 fps; the brief gives no tempo), 4/4, 19 bars under the film's ten shots. Soft plucks, an airy pad, soft
// pulses, a bowed solo, an FM bell, harp, strings, bass, triangle and timpani; no vocals; mixed well under the narration.
// A minor (with its raised seventh, G#) for the hazy mystery, C major for the flowing rivers and the uplifting finish.
//
// The motif: THE DROP, a falling line down two thirds (E5 C5 A4 ...) like a drop falling: in minor at the start and the
// rain, in C major at the finale.
//
//   bars  0-1   mystery   the drop on plucks over the pad, a glockenspiel glint
//   bars  2-3   titan     a bowed solo swells over harp: the hazy moon
//   bar   4     cold      a sparse FM bell, almost nothing else: icy stillness
//   bars  5-6   lakes     rising plucks in C major
//   bars  7-8   rain      the drop returns over soft pulses
//   bars  9-10  rivers    flowing pluck quavers over harp
//   bars 11-12  kraken    a bowed reveal over strings, a timpani roll into it
//   bars 13-14  cassini   bell "data pulses" over soft pulses
//   bars 15-16  cousin    warm plucks and strings in C major
//   bars 17-18  finale    the drop in C major, high; a button
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["Am", "F"], ["Am", "E"], ["F", "C"], ["Dm", "E"], ["Am", "Am"], ["C", "F"], ["G", "C"], ["Am", "F"], ["Dm", "E"], ["F", "C"],
  ["G", "C"], ["Am", "G"], ["Am", "E"], ["Am", "F"], ["Dm", "E"], ["C", "G"], ["F", "C"], ["F", "G"], ["C", "C"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Am: ["A", "C", "E"], F: ["F", "A", "C"], C: ["C", "E", "G"], G: ["G", "B", "D"], Dm: ["D", "F", "A"], E: ["E", "G#", "B"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, "G#": 8, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G", "G#"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v}`; };

export const titanScore = (): Piece => {
  const pluck = score({ 0: "E5:.5@.34 C5:.5@.32 A4:1@.34 r:.5 A4:.5@.32 C5:1@.34", 1: "E5:.5@.36 C5:.5@.34 A4:1@.36 B4:1@.34 G#4:1@.34",
    5: "G4:.5@.38 C5:.5@.38 E5:1@.4 F5:.5@.4 A5:.5@.4 C6:1@.42", 6: "B5:.5@.4 G5:.5@.38 D5:1@.4 E5:.5@.4 G5:.5@.4 C6:1@.42",
    7: "E5:.5@.42 C5:.5@.4 A4:1@.42 r:.5 F4:.5@.4 A4:1@.42", 8: "F5:.5@.42 D5:.5@.4 A4:1@.42 G#4:1@.4 B4:1@.42",
    9: "A4:.5@.4 C5:.5@.38 F5:.5@.4 C5:.5@.38 G4:.5@.4 C5:.5@.38 E5:.5@.4 C5:.5@.38", 10: "B4:.5@.4 D5:.5@.38 G5:.5@.42 D5:.5@.38 C5:.5@.4 E5:.5@.4 G5:1@.42",
    15: "E5:.5@.44 C5:.5@.42 G4:1@.44 D5:1@.44 B4:1@.42", 16: "C5:.5@.44 A4:.5@.42 F4:1@.42 E5:1@.44 G5:1@.46",
    17: "C6:.5@.48 A5:.5@.48 F5:1@.5 G5:.5@.48 B5:.5@.5 D6:1@.52", 18: "E6:1@.5 C6:1@.46 G5:.5@.38 C6:1.5@.32" }, "melody", 0.44);
  const bowed = score({ 2: "F5:1.5@.36 E5:.5@.36 E5:2@.38", 3: "D5:1.5@.38 C5:.5@.36 B4:2@.38", 11: "A4:1.5@.44 C5:.5@.42 B4:1@.44 D5:1@.46", 12: "A4:1.5@.48 E5:.5@.46 G#4:1@.46 B4:1@.44" }, "melody", 0.44);
  const bell = score({ 4: "A5:1@.34 r:1 E5:1@.32 r:1", 13: "A5:.5@.36 r:.5 E5:.5@.34 r:.5 A5:.5@.36 r:.5 C6:.5@.38 r:.5", 14: "D6:.5@.38 r:.5 A5:.5@.36 r:.5 B5:.5@.38 r:.5 G#5:.5@.36 r:.5" }, "melody", 0.4);
  const glock = score({ 0: "r:3 A6:1@.22", 7: "r:2 E7:.5@.2 C7:.5@.2 r:1", 18: "r:1 G6:.5@.22 C7:.5@.24 E7:1@.24 r:1" }, "color", 0.3);
  const harp = score(each([2, 3, 9, 10, 15, 16, 17], (b) => halves(b, (c) => ripple(c, 3, 0.14))), "accomp", 0.32);
  const pulse = score(each([7, 8, 13, 14], (b) => halves(b, (c) => { const r = low(TONES[c][0], 3); return `${r}:.5@.2 ${r}:.5@.12 ${r}:.5@.18 ${r}:.5@.12`; })), "accomp", 0.3);
  const strings = score(each([11, 12, 15, 16, 17], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 15 ? 0.28 : 0.24}`)), "accomp", 0.32);
  const pad = score({ ...each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 15, 16], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 18: "[C3 G3 E4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.36 ${low(TONES[c][0])}:.5@.28`)),
    ...each([0, 1, 2, 3], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.26`)), 4: "A1:4@.22", 18: "C2:1@.26 r:3" }, "bass", 0.42);
  const tri = score({ 0: "C5:1 r:3", 5: "C5:1 r:3", 9: "C5:1 r:3", 15: "C5:1 r:3", 18: "C5:1 r:3" }, "drum", 0.28);
  const timp = score({ 10: "r:2 G2:.5@.18 G2:.5@.2 G2:.5@.23 G2:.5@.26", 11: "F2:1@.32 r:3", 16: "r:2 G2:.5@.2 G2:.5@.22 G2:.5@.25 G2:.5@.28", 18: "C2:1@.3 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "pluck", inst: "softPluck", role: "melody", notes: pluck, gainDb: 6, pan: 0.1, send: 0.28 },
    { id: "bowed", inst: "bowedSolo", role: "melody", notes: bowed, gainDb: 2, pan: -0.1, send: 0.28 },
    { id: "bell", inst: "fmBell", role: "melody", notes: bell, gainDb: 0, pan: 0.15, send: 0.28 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -12, pan: 0.3, send: 0.28 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -10, pan: -0.25, send: 0.28 },
    { id: "pulse", inst: "pulse", role: "accomp", notes: pulse, gainDb: -20, pan: 0.15, send: 0.25 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.28 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -14, opts: { cut: 1400, attack: 1.2, release: 2.2, spread: 0.95 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -19, pan: 0.35, send: 0.28 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -12, send: 0.3 },
  ];
  return {
    title: "A Moon Where It Rains Methane! (A minor to C major, ~106 bpm)", seed: 4646, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "A", mode: "harmonicMinor", melody: ["hook"], dyn: [0.28, 0.32] },
      { id: "titan", bars: 2, mood: "awe", key: "A", mode: "harmonicMinor", melody: ["stepwise"], dyn: [0.34, 0.38] },
      { id: "cold", bars: 1, mood: "eerie", key: "A", mode: "aeolian", melody: ["drone"], dyn: [0.28, 0.28] },
      { id: "lakes", bars: 2, mood: "curious", key: "C", mode: "major", melody: ["arpeggio"], dyn: [0.38, 0.42] },
      { id: "rain", bars: 2, mood: "curious", key: "A", mode: "harmonicMinor", melody: ["themeTransformation"], dyn: [0.4, 0.42] },
      { id: "rivers", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["arpeggio"], dyn: [0.4, 0.42] },
      { id: "kraken", bars: 2, mood: "awe", key: "A", mode: "harmonicMinor", melody: ["stepwise"], dyn: [0.46, 0.48] },
      { id: "cassini", bars: 2, mood: "curious", key: "A", mode: "harmonicMinor", melody: ["sequence"], dyn: [0.38, 0.4] },
      { id: "cousin", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.44, 0.46] },
      { id: "finale", bars: 2, mood: "triumph", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.52, 0.48], ending: "button" },
    ] },
    parts,
  };
};
