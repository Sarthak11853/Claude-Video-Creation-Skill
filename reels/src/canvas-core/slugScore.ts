// THE SCORE for "The Sea Slug That Can Regrow Its Entire Body!": a whimsical underwater discovery cue at 120 bpm (a beat
// = 15 frames at 30 fps), 4/4, 22 bars under the film's ten shots. Marimba and soft plucks (bubbles), a harp, celesta
// sparkle, a flute, strings, a warm pad, bass, a shaker and a triangle; no vocals; mixed well under the narration.
// F major for the wonder and the meeting, F aeolian for the shedding (a low mystery), F dorian for the head that keeps
// moving, F major for the new heart and the regrown body (the payoff), F lydian (the raised B: a shimmer) for the
// sunlight and the chloroplasts, dorian again for the open question, aeolian for the caution, and a bright major finale.
//
// The motif: REGROW, a rising marimba line F G A C that reaches up (a body growing back). It opens as a question,
// returns in full when the whole body has regrown (bar 11), and closes the finale.
//
//   bars  0-1   wonder    the motif, celesta sparkle, the pad breathes
//   bars  2-3   meet      F major, a playful flute over marimba ripples (the two slugs)
//   bars  4-5   shed      F aeolian, low harp and a soft flute (the shed body, non-graphic)
//   bars  6-8   head      F dorian, plucked bubbles and a shaker: the head glides and feeds
//   bars  9-10  heart     F major, warm flute over marimba (a new heart)
//   bars 11-12  body      the motif in full with strings and celesta (the payoff)
//   bars 13-14  solar     F lydian, celesta shimmer and held strings (sunlight, chloroplasts)
//   bars 15-16  survive   dorian, plucks and shaker: a question, not a proof
//   bars 17-18  caution   aeolian, sparse harp and a low flute
//   bars 19-21  finale    the motif once more, then a held major button
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;
const BAR: [string, string][] = [["F", "C"], ["Dm", "Bb"], ["F", "Bb"], ["C", "F"], ["Fm", "Db"], ["Bbm", "Eb"], ["Fm", "Bb"], ["Cm", "Bb"], ["Fm", "Eb"], ["F", "Am"], ["Bb", "C"],
  ["F", "C"], ["Bb", "C"], ["F", "G"], ["Dm", "G"], ["Fm", "Bb"], ["Cm", "Bb"], ["Fm", "Db"], ["Bbm", "Eb"], ["F", "C"], ["Bb", "C"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { F: ["F", "A", "C"], C: ["C", "E", "G"], Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], Fm: ["F", "Ab", "C"], Db: ["Db", "F", "Ab"],
  Bbm: ["Bb", "Db", "F"], Eb: ["Eb", "G", "Bb"], Cm: ["C", "Eb", "G"], Am: ["A", "C", "E"], G: ["G", "B", "D"] };
const PC: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "Bb", "Ab"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };
const bubbles = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${d}:.25@${v} r:.25 ${a}:.25@${v} r:.25 ${b2}:.5@${v} r:.5`; };

export const slugScore = (): Piece => {
  const motif = score({
    0: "F5:.5@.4 G5:.5@.4 A5:.5@.42 C6:.5@.44 G5:1@.4 E5:1@.38", 1: "A5:1.5@.4 F5:.5@.36 D5:2@.36",
    11: "F5:.5@.5 G5:.5@.5 A5:.5@.52 C6:.5@.54 E6:1@.56 C6:1@.52", 12: "D6:1@.54 F6:1@.56 E6:1@.54 C6:1@.5",
    19: "F5:.5@.48 G5:.5@.48 A5:.5@.5 C6:.5@.52 E6:1@.52 C6:1@.5", 20: "D6:1@.5 Bb5:1@.46 C6:2@.48", 21: "A5:2@.46 F5:2@.42",
  }, "melody", 0.48);
  const flute = score({
    2: "A5:1@.36 C6:.5@.36 A5:.5@.34 F5:1@.36 D5:1@.34", 3: "E5:1@.36 G5:1@.36 F5:1@.36 A5:1@.38",
    4: "Ab4:1.5@.3 G4:.5@.28 F4:2@.3", 5: "F4:1.5@.3 Db5:.5@.3 Bb4:1@.3 G4:1@.3",
    6: "C5:1@.34 Ab4:1@.34 D5:1@.36 F5:1@.36", 7: "G5:1@.36 Eb5:1@.34 D5:1@.36 Bb4:1@.34", 8: "C5:1@.34 F5:1@.36 G5:2@.38",
    9: "A5:1.5@.38 G5:.5@.36 E5:1@.36 C5:1@.36", 10: "D5:1@.38 F5:1@.38 E5:1@.38 G5:1@.4",
    13: "C6:2@.36 B5:2@.38", 14: "A5:2@.36 G5:2@.36",
    15: "Ab5:1@.34 G5:.5@.32 F5:.5@.32 D5:2@.34", 16: "Eb5:1@.34 G5:1@.34 F5:1@.34 D5:1@.34",
    17: "r:2 Ab4:2@.28", 18: "F4:2@.28 G4:2@.28",
  }, "melody", 0.4);
  const cel = score({ 0: "r:3 C7:.5@.22 F7:.5@.24", 11: "r:2 E7:.5@.32 G7:.5@.32 C8:1@.34", 12: "r:2 E7:.5@.3 G7:.5@.3 C8:1@.32",
    13: "r:2 B6:.5@.3 D7:.5@.3 G7:1@.32", 14: "r:2 B6:.5@.3 D7:.5@.3 G7:1@.32", 21: "r:1 C7:.5@.28 F7:.5@.28 A7:1@.3 r:1" }, "melody", 0.36);
  const glock = score({ 9: "r:3 C7:1@.26", 13: "F6:1@.28 r:3", 16: "r:2 D7:.5@.22 r:1.5" }, "color", 0.3);
  const marAcc = score(each([2, 3, 9, 10, 19, 20], (b) => halves(b, (c) => ripple(c, 4, 0.16))), "accomp", 0.3);
  const pluck = score(each([6, 7, 8, 15, 16], (b) => halves(b, (c) => bubbles(c, 4, 0.16))), "accomp", 0.3);
  const harp = score(each([4, 5, 11, 12, 17, 18], (b) => halves(b, (c) => ripple(c, 3, 0.14))), "accomp", 0.32);
  const strings = score(each([11, 12, 13, 14, 19, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b <= 12 ? 0.3 : 0.24}`)), "accomp", 0.32);
  const pad = score({ ...each(Array.from({ length: 21 }, (_, i) => i), (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[F3 C4 A4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([6, 7, 8, 15, 16, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14, 17, 18], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 21: "F2:1@.3 r:3" }, "bass", 0.42);
  const ticks = score(each([6, 7, 8, 15, 16, 19, 20], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.26);
  const tri = score({ 0: "C5:1 r:3", 11: "C5:1 r:3", 13: "C5:1 r:3", 19: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "motif", inst: "marimba", role: "melody", notes: motif, gainDb: 3, pan: 0.05, send: 0.4 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: -0.1, send: 0.4 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 5, pan: 0.2, send: 0.4 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -13, pan: 0.3, send: 0.45 },
    { id: "marAcc", inst: "marimba", role: "accomp", notes: marAcc, gainDb: -12, pan: -0.25, send: 0.3 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -14, pan: 0.2, send: 0.35 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -14, pan: -0.25, send: 0.35 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.4 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -22, opts: { cut: 1500, attack: 1.0, release: 1.8, spread: 0.95 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -16 },
    { id: "ticks", inst: "hat", role: "drum", notes: ticks, gainDb: -23, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -27, pan: -0.3, send: 0.4 },
  ];
  return {
    title: "The Sea Slug That Can Regrow Its Entire Body! (F major, aeolian, dorian, lydian shimmer, 120 bpm)", seed: 5252, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "wonder", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["hook"], dyn: [0.34, 0.36] },
      { id: "meet", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["arpeggio"], dyn: [0.36, 0.38] },
      { id: "shed", bars: 2, mood: "eerie", key: "F", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.32] },
      { id: "head", bars: 3, mood: "curious", key: "F", mode: "dorian", melody: ["sequence"], dyn: [0.36, 0.38] },
      { id: "heart", bars: 2, mood: "tender", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.38, 0.42] },
      { id: "body", bars: 2, mood: "awe", key: "F", mode: "major", melody: ["hook"], dyn: [0.5, 0.48] },
      { id: "solar", bars: 2, mood: "awe", key: "F", mode: "lydian", melody: ["stepwise"], dyn: [0.4, 0.4] },
      { id: "survive", bars: 2, mood: "curious", key: "F", mode: "dorian", melody: ["sequence"], dyn: [0.36, 0.36] },
      { id: "caution", bars: 2, mood: "tender", key: "F", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.32] },
      { id: "finale", bars: 3, mood: "hopeful", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.44, 0.4], ending: "button" },
    ] },
    parts,
  };
};
