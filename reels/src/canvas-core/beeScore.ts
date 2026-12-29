// THE SCORE for "Bumblebees Can Learn From Each Other!": a whimsical science-discovery cue at 120 bpm (a beat = 15 frames
// at 30 fps), 4/4, 22 bars under the film's ten shots. Delicate rhythmic plucks (marimba, soft pluck, harp), airy
// textures (a warm pad, celesta), a flute for the motif, light strings for the payoff, bass, a shaker and a triangle; no
// vocals; mixed well under the narration. From mystery (E minor, E dorian) to uplift (G major).
//
// The motif: BUZZ, a zig-zag that climbs like a bee's flight (B4 D5 C5 E5 D5 G5): two small steps forward, one back,
// then a leap. It asks the question in E dorian, is left unfinished while the untrained bees fail (E aeolian, bars 8-10),
// returns in full in G major when an observer opens the box (bars 15-16, the payoff), and closes the finale.
//
//   bars  0-1   question  E dorian, the motif on the flute, celesta sparkle (a bee near the puzzle box)
//   bars  2-3   box       G major, the marimba pulse starts (two steps to open)
//   bars  4-5   blue      G major, plucked steps (step one: no food yet)
//   bars  6-7   red       G lydian (the raised C#: the lid turning), harp ripples (step two: the sugar)
//   bars  8-10  alone     E aeolian, the pulse thins, the motif breaks off (untrained bees, up to 24 days)
//   bars 11-12  train     G mixolydian (F natural), plucks and shaker (training demonstrators)
//   bars 13-14  watch     G major, the pulse back, a rising flute line (new bees with the experts)
//   bars 15-17  third     the motif in full, strings, celesta (about one in three learned it)
//   bar  18     social    a tender close (social learning)
//   bars 19-21  finale    the motif resolved, warm strings, then a soft major button under the sign-off
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;
const BAR: [string, string][] = [["Em", "A"], ["Em", "B"], ["G", "D"], ["C", "D"], ["G", "Em"], ["C", "D"], ["G", "A"], ["G", "A"], ["Em", "C"], ["Am", "Em"],
  ["C", "B"], ["G", "F"], ["G", "F"], ["G", "D"], ["Em", "D"], ["G", "D"], ["Em", "C"], ["Am", "D"], ["C", "D"], ["G", "D"], ["C", "D"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { G: ["G", "B", "D"], D: ["D", "F#", "A"], Em: ["E", "G", "B"], C: ["C", "E", "G"], Am: ["A", "C", "E"], B: ["B", "D#", "F#"],
  A: ["A", "C#", "E"], F: ["F", "A", "C"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };
const bounce = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.25@${v * 0.7} ${d}:.25@${v * 0.6} ${b2}:.5@${v * 0.85} ${d}:.5@${v * 0.7}`; };
const steps = (c: string, o: number, v: number) => { const [a, , d] = voice(c, o); return `${a}:.5@${v} r:.5 ${d}:.5@${v * 0.8} r:.5`; };

export const beeScore = (): Piece => {
  const flute = score({
    0: "B4:.5@.3 D5:.5@.3 C#5:.5@.3 E5:.5@.32 D5:1@.3 G5:1@.32", 1: "F#5:1@.3 E5:1@.28 D#5:1@.28 E5:1@.28",
    4: "r:2 G5:.5@.26 F#5:.5@.26 G5:1@.28", 6: "r:2 A5:.5@.28 C#6:.5@.28 B5:1@.3",
    9: "B4:.5@.26 D5:.5@.26 C5:.5@.26 E5:.5@.26 r:2",
    13: "G4:1@.28 A4:1@.3 B4:1@.3 D5:1@.32", 14: "E5:1@.32 F#5:1@.34 G5:2@.34",
    15: "B5:.5@.44 D6:.5@.46 C6:.5@.44 E6:.5@.46 D6:1@.46 G6:1@.48", 16: "E6:1@.44 D6:.5@.42 C6:.5@.42 B5:2@.42", 17: "A5:1@.4 B5:1@.4 C6:1@.4 A5:1@.38",
    19: "B5:.5@.36 D6:.5@.38 C6:.5@.36 E6:.5@.38 D6:1@.38 G6:1@.38", 20: "E6:1@.34 C6:1@.32 D6:2@.32", 21: "r:2 B5:2@.26",
  }, "melody", 0.42);
  const cel = score({ 0: "r:3 E6:.5@.2 C#7:.5@.2", 2: "r:2 G6:.5@.22 B6:.5@.22 D7:1@.24", 6: "r:2 C#7:.5@.24 E7:.5@.24 G7:1@.24",
    15: "r:2 D7:.5@.28 G7:.5@.3 B7:1@.3", 16: "r:2 C7:.5@.28 E7:.5@.28 G7:1@.3", 21: "r:2 D7:.5@.2 G7:.5@.2 B7:1@.22" }, "melody", 0.34);
  const glock = score({ 3: "r:3 D7:1@.22", 7: "r:2 A6:.5@.22 r:1.5", 17: "r:3 G6:1@.22" }, "color", 0.3);
  const marimba = score(each([2, 3, 4, 5, 6, 7, 13, 14, 15, 16, 17, 19, 20], (b) => halves(b, (c) => bounce(c, 4, 0.2))), "accomp", 0.3);
  const pluck = score(each([4, 5, 8, 9, 10, 11, 12], (b) => halves(b, (c) => steps(c, 3, 0.16))), "accomp", 0.3);
  const harp = score(each([6, 7, 18, 21], (b) => halves(b, (c) => ripple(c, 3, 0.14))), "accomp", 0.32);
  const strings = score(each([8, 9, 10, 15, 16, 17, 19, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 15 && b <= 17 ? 0.34 : 0.2}`)), "accomp", 0.32);
  const pad = score({ ...each(Array.from({ length: 21 }, (_, i) => i), (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[G3 D4 B4]:2 r:2" }, "accomp", 0.24);
  const bass = score({ ...each([2, 3, 4, 5, 6, 7, 11, 12, 13, 14, 15, 16, 17, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([0, 1, 8, 9, 10, 18], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 21: "G1:1@.3 r:3" }, "bass", 0.42);
  const ticks = score(each([2, 3, 11, 12, 13, 14, 15, 16, 17, 19, 20], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.24);
  const tri = score({ 6: "C5:1 r:3", 15: "C5:1 r:3", 19: "C5:1 r:3" }, "drum", 0.28);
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
    title: "Bumblebees Can Learn From Each Other! (E dorian to G major, 120 bpm)", seed: 5454, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "question", bars: 2, mood: "curious", key: "E", mode: "dorian", melody: ["hook"], dyn: [0.26, 0.3] },
      { id: "box", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.34, 0.36] },
      { id: "blue", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.36, 0.36] },
      { id: "red", bars: 2, mood: "playful", key: "G", mode: "lydian", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "alone", bars: 3, mood: "tender", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.3] },
      { id: "train", bars: 2, mood: "curious", key: "G", mode: "mixolydian", melody: ["sequence"], dyn: [0.34, 0.36] },
      { id: "watch", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.4] },
      { id: "third", bars: 3, mood: "awe", key: "G", mode: "major", melody: ["hook"], dyn: [0.48, 0.5] },
      { id: "social", bars: 1, mood: "tender", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.32, 0.32] },
      { id: "finale", bars: 3, mood: "hopeful", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.44, 0.38], ending: "button" },
    ] },
    parts,
  };
};
