// THE SCORE for "The Eiffel Tower Grows Taller in Summer!": a playful Parisian street-band piece, D minor (the
// curious opening, the winter) and F major (the discoveries, the finale), 100 bpm (a beat = 18 frames), 4/4,
// 17 bars cut to the film's ten shots. The synth has no accordion, so a reedy woodwind (clarinet-like free-reed
// colour) plays the tune and short organ chords play the accordion's left hand.
//
// The motif: a skip up and a little stepwise fall back (A D F E D, A), like a tape measure flicked up and
// curling down. In F major at the finale (C F A G F, C).
//
//   bars  0-1   curious     pizzicato tiptoe, the reed states the motif in D minor
//   bars  2-3   heat        warm strings swell under the reed
//   bars  4-5   atoms       marimba pulses (the jiggling atoms), the flute takes the motif in F major
//   bar   6     change      a bright glockenspiel chime
//   bars  7-8   winter      soft flute and celesta snowflakes, D minor
//   bars  9-10  sun         curious woodwinds over pizzicato
//   bars 11-12  loop        rising harp arpeggios and strings
//   bar  13     calm        reassuring strings
//   bars 14-16  finale      the whole band, oom-pah, the motif in F major, a button on bar 16
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 17, BPM = 100;
const HARM: [number, string][] = [[0, "Dm"], [4, "Gm"], [6, "A"], [8, "Dm"], [12, "Bb"], [14, "A"], [16, "F"], [20, "C"], [22, "F"], [24, "F"], [26, "C"], [28, "Dm"], [32, "Gm"], [34, "A"],
  [36, "F"], [38, "Dm"], [40, "Bb"], [42, "C"], [44, "F"], [46, "Dm"], [48, "Gm"], [50, "C"], [52, "Bb"], [54, "C"], [56, "F"], [60, "Bb"], [62, "C"], [64, "F"]];
const TONES: Record<string, [string, string, string]> = { Dm: ["D", "F", "A"], Gm: ["G", "Bb", "D"], A: ["A", "C#", "E"], Bb: ["Bb", "D", "F"], F: ["F", "A", "C"], C: ["C", "E", "G"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "Bb"].includes(r) ? o - 1 : o}`;
/** a close chord voiced upward from its root at octave o, so nothing sits under the root */
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const eiffelScore = (): Piece => {
  const reed = score({ 0: "A4:.5 D5:.5 C#5:.5 D5:.5 F5:.5 E5:.5 D5:1", 1: "D5:.5 G5:.5 F5:.5 E5:.5 D5:.5 E5:.5 C#5:1",
    2: "D5:.5 E5:.5 F5:.5 G5:.5 A5:1 F5:1", 3: "F5:.5 E5:.5 D5:1 E5:.5 D5:.5 C#5:1",
    9: "C5:.5 D5:.5 E5:.5 F5:.5 F5:.5 E5:.5 D5:1", 10: "D5:.5 C5:.5 D5:.5 F5:.5 E5:.5 F5:.5 G5:1",
    13: "D5:.5 E5:.5 F5:1 E5:.5 F5:.5 G5:1",
    14: "C5:.5 F5:.5 E5:.5 F5:.5 A5:.5 G5:.5 F5:1", 15: "F5:.5 G5:.5 A5:.5 Bb5:.5 G5:.5 F5:.5 E5:1", 16: "[F5 A5 C6]:1 r:3" }, "melody", 0.62);
  const flute = score({ 4: "C5:.5 F5:.5 E5:.5 F5:.5 A5:.5 G5:.5 F5:.5 E5:.5", 5: "E5:.5 D5:.5 E5:.5 G5:.5 F5:1 A5:1",
    7: "A5:1 G5:.5 F5:.5 E5:1 D5:1", 8: "D5:1 F5:.5 G5:.5 E5:2", 11: "F5:.5 G5:.5 A5:1 A5:.5 Bb5:.5 C6:.5 D6:.5", 12: "D6:1 Bb5:.5 C6:.5 C6:.5 D6:.5 E6:1" }, "melody", 0.54);
  const marimba = score({ 4: "F4:.5 A4:.5 C5:.5 A4:.5 F4:.5 A4:.5 C5:.5 F5:.5", 5: "E4:.5 G4:.5 C5:.5 G4:.5 F4:.5 A4:.5 C5:.5 A4:.5",
    6: "F4:.5 A4:.5 C5:.5 A4:.5 E4:.5 G4:.5 C5:.5 G4:.5", 14: "A4:.5 C5:.5 F5:.5 C5:.5 A4:.5 C5:.5 F5:.5 C5:.5", 15: "Bb4:.5 D5:.5 F5:.5 D5:.5 C5:.5 E5:.5 G5:.5 E5:.5", 16: "[C5 F5]:1 r:3" }, "accomp", 0.5);
  const celesta = score({ 7: "D6:.5 r:.5 A5:.5 r:.5 F6:.5 r:.5 D6:.5 r:.5", 8: "G6:.5 r:.5 D6:.5 r:.5 E6:.5 r:.5 C#6:.5 r:.5" }, "color", 0.45);
  const strings = score({ ...each([2, 3, 13], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.6`)), ...each([11, 12], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.45`)), ...each([14, 15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.65`)), 16: "[F3 C4 F4 A4]:1@.6 r:3" }, "accomp", 0.48);
  const organ = score({ ...each([0, 1, 9, 10, 14, 15], (b) => halves(b, (c) => `r:.5 [${voice(c).join(" ")}]:.5 r:.5 [${voice(c).join(" ")}]:.5`)) }, "accomp", 0.42);
  const harp = score({ 4: "F3:.25 A3:.25 C4:.25 F4:.25 r:3", 11: "F4:.25 A4:.25 C5:.25 F5:.25 A5:.25 C6:.25 F6:.25 r:.25 D4:.25 F4:.25 A4:.25 D5:.25 F5:.25 A5:.25 D6:.25 r:.25",
    12: "G4:.25 Bb4:.25 D5:.25 G5:.25 Bb5:.25 D6:.25 G6:.25 r:.25 C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 G5:.25 C6:.25 r:.25", 14: "F4:.25 A4:.25 C5:.25 F5:.25 A5:.25 C6:.25 F6:.25 r:.25 r:2" }, "color", 0.5);
  const pizz = score(each([...range(0, 1), ...range(9, 10)], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.55);
  const bass = score({ ...each([...range(2, 6), ...range(11, 15)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1 r:.5 ${low(TONES[c][0])}:.5`)),
    7: "D2:4", 8: "G2:2 A1:2", 16: "F2:1 r:3" }, "bass", 0.55);
  const timp = score({ 4: "F2:1 r:3", 15: "r:2 C3:.5 C3:.5 C3:.5 C3:.5", 16: "F2:1 r:3" }, "bass", 0.5);
  const glock = score({ 1: "r:3 A6:1", 6: "C7:1 r:1 E7:1 r:1", 13: "r:3 C7:1", 16: "F6:1 r:3" }, "color", 0.45);
  const shaker = score(each([...range(4, 5), ...range(9, 10)], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.3);
  const snare = score({ 14: "r:1 C4:1 r:1 C4:1", 15: "r:1 C4:1 r:1 C4:.5 C4:.5" }, "drum", 0.36);
  const tri = score({ 4: "C5:1 r:3", 11: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "reed", inst: "woodwind", role: "melody", notes: reed, gainDb: -1, pan: 0.05, send: 0.3, opts: { reed: true } },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: -0.15, send: 0.35 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -4, pan: 0.2, send: 0.3 },
    { id: "celesta", inst: "celesta", role: "color", notes: celesta, gainDb: -5, pan: 0.25, send: 0.45 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "organ", inst: "organ", role: "accomp", notes: organ, gainDb: -14, pan: -0.2, send: 0.25 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -8, pan: -0.3, send: 0.4 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -8, pan: 0.2, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -8 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -9, send: 0.3 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -9, pan: 0.3, send: 0.45 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -17, pan: 0.3 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -13, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Tower in the Sun (D minor to F major, 100 bpm)", seed: 1889, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "playful", tempo: BPM, meter: "4/4", sections: [
      { id: "curious", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.45, 0.5] },
      { id: "heat", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.5, 0.55] },
      { id: "atoms", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["ostinato"], dyn: [0.55, 0.6] },
      { id: "change", bars: 1, mood: "joy", key: "F", mode: "major", melody: ["arpeggio"], dyn: [0.6, 0.6] },
      { id: "winter", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.45, 0.45] },
      { id: "sun", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["hook"], dyn: [0.5, 0.55] },
      { id: "loop", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.58] },
      { id: "calm", bars: 1, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.6, 0.6] },
      { id: "finale", bars: 3, mood: "joy", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.78, 0.82], ending: "button" },
    ] },
    parts,
  };
};
