// THE SCORE for "Spiders Can Fly Using Electricity?!": an airy science-discovery cue at 120 bpm (a beat = 15 frames at
// 30 fps), 4/4, 22 bars under the film's ten shots. Light, floating colours (flute, celesta, harp, glockenspiel), plucks
// for the silk, a soft pulse for the electric field, strings for the lift-off, a pad, bass, a shaker and a triangle; no
// vocals; mixed well under the narration. From a curious D minor to an open F major.
//
// The motif: DRIFT, a leap up and a slow float down (A4 D5 A5, G5 F5 F5), like a spider lifting and drifting. On the
// silk it is spun out as rising harp threads (bars 4-5); in the field it is held still over a soft pulse (bars 6-9);
// at lift-off it returns whole in F major (bars 12-14, the payoff), and it closes the finale.
//
//   bars  0-1   question  D aeolian, the motif on the flute, celesta sparkle (could some spiders fly?)
//   bars  2-3   balloon   F major, a light marimba pulse starts (ballooning)
//   bars  4-5   silk      F major, rising harp threads, plucks (fine silk catches the air)
//   bars  6-7   field     D aeolian to A major, a soft held line (but wind is not the only force)
//   bars  8-9   hairs     F major, sparse celesta tremble (sensory hairs respond to electric fields)
//   bars 10-11  study     D aeolian, plucks, a quiet lab colour (a closed chamber)
//   bars 12-14  liftoff   the motif whole in F major, strings, celesta (some took off, even in still air)
//   bars 15-16  forces    F mixolydian (E flat), a busier marimba (electric forces alongside air currents)
//   bar  17     travel    a wide, gentle bar (far from where they hatched)
//   bars 18-21  finale    the motif resolved, warm strings, then a soft major button under the sign-off
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;
const BAR: [string, string][] = [["Dm", "Bb"], ["Dm", "C"], ["F", "C"], ["Bb", "C"], ["F", "Dm"], ["Gm", "C"], ["Dm", "Bb"], ["Gm", "A"], ["Dm", "C"], ["Bb", "C"],
  ["Dm", "Gm"], ["Bb", "C"], ["F", "C"], ["Bb", "F"], ["Gm", "C"], ["F", "Eb"], ["Bb", "C"], ["Dm", "Bb"], ["Gm", "C"], ["F", "C"], ["Bb", "C"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { F: ["F", "A", "C"], C: ["C", "E", "G"], Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], Gm: ["G", "Bb", "D"],
  A: ["A", "C#", "E"], Eb: ["Eb", "G", "Bb"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };
const bounce = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.25@${v * 0.7} ${d}:.25@${v * 0.6} ${b2}:.5@${v * 0.85} ${d}:.5@${v * 0.7}`; };
const steps = (c: string, o: number, v: number) => { const [a, , d] = voice(c, o); return `${a}:.5@${v} r:.5 ${d}:.5@${v * 0.8} r:.5`; };

export const spidScore = (): Piece => {
  const flute = score({
    0: "A4:.5@.3 D5:.5@.3 A5:1.5@.32 G5:.25@.28 F5:.25@.28 F5:1@.3", 1: "E5:1@.28 F5:.5@.28 D5:.5@.28 C5:1@.28 E5:1@.28",
    2: "r:2 F5:.5@.26 A5:.5@.26 C6:1@.28", 3: "Bb5:1.5@.26 A5:.5@.26 G5:2@.26",
    6: "A5:2@.26 F5:1@.24 D5:1@.24", 7: "D5:2@.24 C#5:2@.26",
    10: "r:2 A4:1@.22 D5:1@.22", 11: "F5:2@.22 E5:2@.22",
    12: "C5:.5@.44 F5:.5@.46 C6:1.5@.48 Bb5:.25@.44 A5:.25@.44 G5:1@.46", 13: "F5:1@.44 D5:.5@.42 F5:.5@.42 A5:2@.44", 14: "G5:1@.34 Bb5:1@.32 A5:1@.3 G5:1@.3",
    15: "F5:.5@.34 A5:.5@.34 C6:.5@.34 A5:.5@.34 Bb5:.5@.34 G5:.5@.34 Eb5:1@.34", 16: "D5:1@.32 F5:1@.32 E5:1@.32 G5:1@.32",
    17: "A5:2@.3 F5:2@.28", 18: "G5:2@.28 E5:2@.28",
    19: "C5:.5@.36 F5:.5@.38 C6:1.5@.38 Bb5:.25@.36 A5:.25@.36 G5:1@.36", 20: "F5:1@.34 D5:1@.32 E5:2@.32", 21: "r:2 F6:2@.26",
  }, "melody", 0.42);
  const cel = score({ 0: "r:3 D7:.5@.2 E7:.5@.2", 2: "r:2 C7:.5@.22 F7:.5@.22 A7:1@.24", 8: "A6:.25@.18 r:.75 A6:.25@.18 r:.75 F6:.25@.18 r:.75 A6:.25@.18 r:.75", 9: "Bb6:.25@.18 r:1.75 C7:.25@.18 r:1.75",
    12: "r:2 E7:.5@.28 G7:.5@.3 C8:1@.3", 13: "r:2 C7:.5@.28 F7:.5@.28 A7:1@.3", 21: "r:2 C7:.5@.2 F7:.5@.2 A7:1@.22" }, "melody", 0.34);
  const glock = score({ 3: "r:3 C7:1@.22", 9: "r:3 G6:1@.2", 17: "r:3 A6:1@.22" }, "color", 0.3);
  const marimba = score(each([2, 3, 4, 5, 12, 13, 15, 16, 19, 20], (b) => halves(b, (c) => bounce(c, 4, 0.2))), "accomp", 0.3);
  const pluck = score(each([4, 5, 10, 11, 17, 18], (b) => halves(b, (c) => steps(c, 3, 0.16))), "accomp", 0.3);
  const harp = score(each([4, 5, 6, 7, 21], (b) => halves(b, (c) => ripple(c, 3, 0.14))), "accomp", 0.32);
  const strings = score(each([6, 7, 12, 13, 14, 17, 18, 19, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 12 && b <= 13 ? 0.36 : 0.2}`)), "accomp", 0.32);
  const pad = score({ ...each(Array.from({ length: 21 }, (_, i) => i), (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[F3 C4 A4]:2 r:2" }, "accomp", 0.24);
  const bass = score({ ...each([2, 3, 4, 5, 12, 13, 14, 15, 16, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([0, 1, 6, 7, 8, 9, 10, 11, 17, 18], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 21: "F2:1@.3 r:3" }, "bass", 0.42);
  const ticks = score(each([2, 3, 12, 13, 14, 15, 16, 19, 20], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.24);
  const tri = score({ 6: "C5:1 r:3", 12: "C5:1 r:3", 19: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -10, pan: -0.1, send: 0.3 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 4, pan: 0.2, send: 0.3 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -13, pan: 0.3, send: 0.28 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -10, pan: 0.15, send: 0.26 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -14, pan: -0.25, send: 0.26 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -14, pan: -0.25, send: 0.3 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.3 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -21, opts: { cut: 1700, attack: 1.2, release: 2.0, spread: 0.95 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -16 },
    { id: "ticks", inst: "hat", role: "drum", notes: ticks, gainDb: -24, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -32, pan: -0.3, send: 0.3 },
  ];
  return {
    title: "Spiders Can Fly Using Electricity?! (D minor to F major, 120 bpm)", seed: 5656, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "question", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.26, 0.3] },
      { id: "balloon", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["arpeggio"], dyn: [0.34, 0.36] },
      { id: "silk", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["sequence"], dyn: [0.36, 0.36] },
      { id: "field", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.32, 0.36] },
      { id: "hairs", bars: 2, mood: "tender", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.3, 0.3] },
      { id: "study", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.34] },
      { id: "liftoff", bars: 3, mood: "awe", key: "F", mode: "major", melody: ["hook"], dyn: [0.48, 0.5] },
      { id: "forces", bars: 2, mood: "playful", key: "F", mode: "mixolydian", melody: ["arpeggio"], dyn: [0.4, 0.42] },
      { id: "travel", bars: 1, mood: "tender", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.34, 0.34] },
      { id: "finale", bars: 4, mood: "hopeful", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.44, 0.38], ending: "button" },
    ] },
    parts,
  };
};
