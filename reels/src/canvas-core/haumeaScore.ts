// THE SCORE for "The Egg-Shaped Dwarf Planet!": a cinematic cosmic-discovery cue at ~105.9 bpm (a beat = 17 frames at
// 30 fps; the brief asks 105, which gives no whole-frame beat), 4/4, 18 bars under the film's ten shots (the last beat
// of the film is the button's ring). Celesta, marimba, soft orchestral strings, a synth pad and light percussion, as the
// brief asks; no vocals. E minor (with its raised seventh, D#) for the mystery, E dorian for curiosity, opening into
// E major for the fast spin, the discoveries and the finale.
// A celesta question over a harp drone (an egg-shaped world?) -> a curious marimba (meet Haumea) -> a bouncing marimba
// hook (the 3.9-hour spin) -> rising strings (spin shapes the world) -> the motif turned major (twenty years of Hubble)
// -> celesta arpeggios circling (the two moons) -> a string swell (a rocky core) -> a warm string line (the icy mantle)
// -> a thoughtful marimba (no landing needed) -> the uplifting finale with a button.
//
// The motif: THE SPINNING EGG, a climb through the triad, a slip down through the leading tone and a leap back up
// (B4 E5 G5 F#5 D#5 E5 B5): something turning over and coming round again. Minor at first; major at the reveal (G#).
//
//   bars  0-1   mystery   the motif on celesta over a harp drone and a pad, glockenspiel chime
//   bars  2-3   meet      a curious marimba (dorian) over a ripple
//   bars  4-5   spin      a playful marimba hook, pizzicato, shaker
//   bar   6     shape     strings climbing, timpani roll into...
//   bars  7-8   hubble    the motif in E major on celesta, strings, triangle
//   bars  9-10  moons     celesta arpeggios circling over marimba ripples
//   bar  11     core      a string swell, timpani
//   bars 12-13  mantle    a warm string line over pizzicato
//   bar  14     remote    a thoughtful marimba phrase over the pad
//   bars 15-17  finale    A - B - C#m - B - E: celesta high, strings, a button on bar 17
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 18;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["Em", "B"], ["C", "B"], ["Em", "A"], ["G", "D"], ["E", "A"], ["B", "E"], ["A", "B"], ["E", "C#m"], ["A", "B"],
  ["C#m", "A"], ["F#m", "B"], ["A", "B"], ["E", "G#m"], ["A", "E"], ["C#m", "B"], ["A", "B"], ["C#m", "B"], ["E", "E"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { E: ["E", "G#", "B"], Em: ["E", "G", "B"], C: ["C", "E", "G"], G: ["G", "B", "D"], D: ["D", "F#", "A"], A: ["A", "C#", "E"], Am: ["A", "C", "E"],
  B: ["B", "D#", "F#"], "C#m": ["C#", "E", "G#"], "F#m": ["F#", "A", "C#"], "G#m": ["G#", "B", "D#"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G", "G#"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v}`; };

export const haumeaScore = (): Piece => {
  const celesta = score({ 0: "B4:1.5@.34 C5:.5@.34 E5:.75@.36 F#5:.25@.36 D#5:1@.38", 1: "E5:1@.38 D5:.25@.34 C5:.25@.34 B4:.5@.34 D#5:.75@.34 E5:.25@.32 D#5:.5@.32 B4:.5@.3",
    7: "B5:1.5@.46 C#6:.5@.46 E6:.75@.48 F#6:.25@.48 G#6:1@.52", 8: "A6:1@.5 G#6:.25@.48 F#6:.25@.46 E6:.5@.46 F#6:1.5@.48 r:.5",
    9: "G#5:.75@.36 A5:.25@.36 B5:.5@.38 C#6:.5@.38 E6:.75@.4 D#6:.25@.38 C#6:1@.38", 10: "A5:.75@.36 B5:.25@.36 C#6:.5@.38 B5:.5@.38 D#6:.75@.4 E6:.25@.4 F#6:1@.42",
    15: "C#6:1@.5 B5:.5@.5 C#6:.5@.52 D#6:1@.52 E6:.5@.54 F#6:.5@.54", 16: "G#6:1.5@.56 F#6:.25@.54 E6:.25@.52 D#6:.75@.54 E6:.25@.54 F#6:1@.56",
    17: "G#6:2@.48 F#6:.5@.38 E6:1.5@.3" }, "melody", 0.46);
  const marMel = score({ 2: "E5:.75@.46 F#5:.25@.44 G5:.5@.46 A5:.5@.46 C#6:1@.48 B5:.5@.44 A5:.5@.46", 3: "B5:.75@.46 A5:.25@.44 G5:.5@.44 A5:.5@.44 F#5:1.5@.46 r:.5",
    4: "G#5:.25@.46 r:.25 G#5:.25@.44 A5:.25@.44 B5:.5@.46 r:.5 C#6:.25@.46 r:.25 B5:.25@.44 A5:.25@.44 E5:1@.46", 5: "F#5:.25@.46 r:.25 F#5:.25@.46 G#5:.25@.46 A5:.5@.48 B5:.5@.48 G#5:1@.5 r:1",
    14: "E5:1@.36 D#5:.5@.36 C#5:.5@.36 D#5:1.5@.36 r:.5" }, "melody", 0.44);
  const violin = score({ 6: "C#5:1.5@.42 E5:.5@.44 D#5:1@.46 F#5:1@.48", 11: "E5:1@.46 F#5:.5@.48 G#5:.5@.5 A5:1@.52 B5:1@.5",
    12: "B5:1.5@.42 A5:.5@.4 G#5:1@.4 F#5:1@.4", 13: "E5:1.5@.4 F#5:.5@.38 G#5:1.5@.36 r:.5",
    15: "C#5:2@.5 D#5:2@.52", 16: "E5:2@.54 F#5:2@.56", 17: "G#5:2@.5 r:2" }, "melody", 0.44);
  const glock = score({ 0: "r:2 E7:.5@.24 B6:.5@.22 r:1", 7: "r:3 B6:1@.26", 9: "r:2 E7:1@.26 r:1", 17: "r:1 B6:.5@.24 E7:.5@.24 G#7:1@.26 r:1" }, "color", 0.32);
  const drone = score(each([0, 1], () => "E3:1@.3 B3:1@.26 E4:1@.26 B3:1@.28"), "accomp", 0.3);
  const marimba = score(each([2, 3, 4, 5, 9, 10, 14], (b) => halves(b, (c) => ripple(c, 4, 0.14))), "accomp", 0.34);
  const pizz = score(each([4, 5, 6, 7, 8, 12, 13], (b) => halves(b, (c) => `${TONES[c][0]}3:.5 r:.5 ${TONES[c][1]}3:.5 r:.5`)), "bass", 0.4);
  const strings = score(each([6, 7, 8, 11, 12, 13, 15, 16], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 15 ? 0.3 : b === 11 ? 0.28 : 0.22}`)), "accomp", 0.34);
  const pad = score({ ...each([0, 1, 2, 3, 9, 10, 14], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 17: "[E3 B3 G#4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([0, 1], () => "E2:4@.26"), 14: halves(14, (c) => `${low(TONES[c][0])}:2@.3`), 17: "E2:1@.24 r:3" }, "bass", 0.44);
  const shaker = score(each([4, 5, 6, 9, 10, 15, 16], () => "C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.5@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 7: "C5:1 r:3", 11: "C5:1 r:3", 15: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 6: "r:2 B2:.5@.2 B2:.5@.22 B2:.5@.25 B2:.5@.28", 7: "E2:1@.36 r:3", 10: "r:2 B2:.5@.2 B2:.5@.22 B2:.5@.25 B2:.5@.28", 11: "A2:1@.32 r:1 B2:.5@.26 B2:.5@.3 r:1",
    16: "r:2 B2:.5@.24 B2:.5@.26 B2:.5@.28 B2:.5@.3", 17: "E2:1@.32 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 4, pan: 0.12, send: 0.5 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 5, pan: -0.1, send: 0.3 },
    { id: "violin", inst: "strings", role: "melody", notes: violin, gainDb: -1, pan: -0.12, send: 0.42 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "drone", inst: "harp", role: "accomp", notes: drone, gainDb: -8, pan: -0.25, send: 0.5 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -14, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -15, opts: { cut: 1500, attack: 1.0, release: 2.0, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.25, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -12, send: 0.3 },
  ];
  return {
    title: "The Egg-Shaped Dwarf Planet! (E minor to E major, ~106 bpm)", seed: 4343, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "tension", key: "E", mode: "harmonicMinor", melody: ["hook"], dyn: [0.26, 0.32] },
      { id: "meet", bars: 2, mood: "curious", key: "E", mode: "dorian", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "spin", bars: 2, mood: "playful", key: "E", mode: "major", melody: ["hook"], dyn: [0.44, 0.46] },
      { id: "shape", bars: 1, mood: "hopeful", key: "E", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.46] },
      { id: "hubble", bars: 2, mood: "awe", key: "E", mode: "major", melody: ["themeTransformation"], dyn: [0.5, 0.48] },
      { id: "moons", bars: 2, mood: "curious", key: "E", mode: "major", melody: ["arpeggio"], dyn: [0.4, 0.42] },
      { id: "core", bars: 1, mood: "awe", key: "E", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.5] },
      { id: "mantle", bars: 2, mood: "tender", key: "E", mode: "major", melody: ["stepwise"], dyn: [0.38, 0.4] },
      { id: "remote", bars: 1, mood: "curious", key: "E", mode: "major", melody: ["hook"], dyn: [0.34, 0.36] },
      { id: "finale", bars: 3, mood: "triumph", key: "E", mode: "major", melody: ["themeTransformation"], dyn: [0.6, 0.56], ending: "button" },
    ] },
    parts,
  };
};
