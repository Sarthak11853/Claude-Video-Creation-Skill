// THE SCORE for "The Moon Is Slowly Moving Away From Earth!": a cinematic space-discovery cue at 120 bpm (a beat = 15
// frames at 30 fps), 4/4, 22 bars under the film's ten shots. Airy textures (a warm pad, harp, celesta), a gentle plucked
// pulse that keeps time like a slow orbit, a bowed solo voice for the motif, strings and a soft timpani swell for the
// payoff, bass, a shaker and a triangle; no vocals; mixed well under the narration.
// D major for the opening wonder and the measured rate, D lydian (the raised G#: weightless shimmer) for the tides, D
// dorian for the spin and the bulges carried ahead (curiosity), D major in full for the transfer (the payoff: the orbit
// widens), B minor for Earth slowing down (a quiet clock), D mixolydian for the laser pulses, and a warm D major finale.
//
// The motif: DRIFT, D A then a step up to B that does not come home at once (D5 A5 B5 A5 F#5): a fifth thrown outward,
// a reach a little farther, a settling. It opens as a question, returns in full when the orbit widens (bar 11), and
// closes the finale with the reach resolved.
//
//   bars  0-1   wonder    the motif, celesta sparkle, the pad breathes (the Moon through the window)
//   bars  2-3   rate      D major, the plucked pulse starts (the ruler, 3.8 cm)
//   bars  4-5   nails     D major, light harp and glockenspiel (a playful comparison)
//   bars  6-7   tides     D lydian, harp ripples and held strings (the ocean bulges)
//   bars  8-9   spin      D dorian, the pulse and a shaker: Earth turning faster than the Moon orbits
//   bars 10-12  transfer  the motif in full with strings, timpani swell and celesta (the orbit widens)
//   bar  13     slow      B minor, the pulse thins, ticking triangle (Earth's spin slows)
//   bars 14-15  laser     D mixolydian, quick plucks like pulses going out and coming back
//   bars 16-17  decades   D major, a long rising line over a slow trend
//   bars 18-21  finale    the motif resolved, warm strings, then a soft major button under the sign-off
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;
const BAR: [string, string][] = [["D", "A"], ["Bm", "G"], ["D", "G"], ["A", "D"], ["G", "D"], ["Em", "A"], ["D", "E"], ["D", "E"], ["Dm", "G"], ["Am", "G"],
  ["D", "A"], ["Bm", "G"], ["D", "A"], ["Bm", "F#m"], ["D", "C"], ["G", "D"], ["G", "A"], ["Bm", "A"], ["G", "A"], ["D", "Bm"], ["G", "A"], ["D", "D"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { D: ["D", "F#", "A"], A: ["A", "C#", "E"], Bm: ["B", "D", "F#"], G: ["G", "B", "D"], Em: ["E", "G", "B"], E: ["E", "G#", "B"],
  Dm: ["D", "F", "A"], Am: ["A", "C", "E"], "F#m": ["F#", "A", "C#"], C: ["C", "E", "G"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G#", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };
const pulse = (c: string, o: number, v: number) => { const [a, , d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v * 0.8} ${a}:.5@${v * 0.9} ${d}:.5@${v * 0.8}`; };
const echo = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${d}:.25@${v} r:.25 ${d}:.25@${v * 0.6} r:.25 ${a}:.25@${v} r:.25 ${b2}:.25@${v * 0.6} r:.25`; };

export const driftScore = (): Piece => {
  const solo = score({
    0: "D5:1@.32 A5:1@.34 G5:.5@.32 F#5:.5@.3 E5:.5@.3 F#5:.5@.3", 1: "G5:1.5@.32 F#5:.5@.3 E5:2@.3",
    10: "D5:1@.46 A5:1@.48 B5:.5@.48 A5:.5@.46 G5:.5@.46 A5:.5@.48", 11: "B5:1@.5 C#6:1@.52 D6:1.5@.54 C#6:.5@.5", 12: "B5:1@.5 A5:1@.48 G5:1@.46 A5:1@.48",
    16: "B4:1@.28 C#5:1@.28 D5:1@.3 E5:1@.3", 17: "F#5:1@.3 E5:1@.28 D5:2@.28",
    18: "D5:1@.36 A5:1@.38 B5:.5@.38 A5:.5@.36 G5:.5@.36 F#5:.5@.34", 19: "E5:1@.34 F#5:1@.34 D5:2@.32", 20: "r:4", 21: "r:2 D5:2@.26",
  }, "melody", 0.44);
  const cel = score({ 0: "r:3 A6:.5@.22 D7:.5@.24", 4: "r:2 F#6:.5@.24 A6:.5@.24 D7:1@.26", 5: "r:2 E6:.5@.22 G6:.5@.22 B6:1@.24",
    6: "r:2 G#6:.5@.24 B6:.5@.24 E7:1@.26", 7: "r:2 G#6:.5@.24 B6:.5@.24 E7:1@.26",
    11: "r:2 F#6:.5@.3 A6:.5@.3 D7:1@.32", 12: "r:2 E6:.5@.3 A6:.5@.3 C#7:1@.32", 21: "r:2 A6:.5@.2 D7:.5@.2 F#7:1@.22" }, "melody", 0.36);
  const glock = score({ 4: "D7:.5@.26 r:3.5", 5: "r:2 A6:.5@.22 r:1.5", 15: "r:3 D7:1@.22" }, "color", 0.3);
  const pluck = score(each([2, 3, 8, 9, 10, 11, 12, 14, 15, 18, 19], (b) => halves(b, (c) => (b === 14 || b === 15 ? echo(c, 4, 0.16) : pulse(c, 4, 0.15)))), "accomp", 0.3);
  const harp = score(each([4, 5, 6, 7, 16, 17, 20], (b) => halves(b, (c) => ripple(c, 3, 0.14))), "accomp", 0.32);
  const strings = score(each([6, 7, 10, 11, 12, 18, 19], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 10 && b <= 12 ? 0.36 : 0.22}`)), "accomp", 0.32);
  const pad = score({ ...each(Array.from({ length: 21 }, (_, i) => i), (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[D3 A3 F#4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([8, 9, 10, 11, 12, 14, 15, 18, 19], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([0, 1, 2, 3, 4, 5, 6, 7, 13, 16, 17, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 21: "D2:1@.3 r:3" }, "bass", 0.42);
  const timp = score({ 10: "r:3 D2:1@.26", 11: "D2:2@.34 r:2", 12: "r:3 A1:1@.24" }, "drum", 0.3);
  const ticks = score(each([8, 9, 14, 15, 18, 19], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.26);
  const tri = score({ 0: "C5:1 r:3", 10: "C5:1 r:3", 13: "C5:1 r:1 C5:1 r:1", 18: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -16, pan: 0.05, send: 0.3 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 5, pan: 0.2, send: 0.3 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -13, pan: 0.3, send: 0.3 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -14, pan: -0.2, send: 0.28 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -14, pan: -0.25, send: 0.3 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.3 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -21, opts: { cut: 1700, attack: 1.2, release: 2.0, spread: 0.95 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -16 },
    { id: "timp", inst: "timpani", role: "drum", notes: timp, gainDb: -20, send: 0.3 },
    { id: "ticks", inst: "hat", role: "drum", notes: ticks, gainDb: -24, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -27, pan: -0.3, send: 0.3 },
  ];
  return {
    title: "The Moon Is Slowly Moving Away From Earth! (D major, lydian, dorian, mixolydian, 120 bpm)", seed: 5353, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "wonder", bars: 2, mood: "eerie", key: "D", mode: "major", melody: ["hook"], dyn: [0.32, 0.34] },
      { id: "rate", bars: 2, mood: "curious", key: "D", mode: "major", melody: ["arpeggio"], dyn: [0.34, 0.36] },
      { id: "nails", bars: 2, mood: "playful", key: "D", mode: "major", melody: ["arpeggio"], dyn: [0.36, 0.36] },
      { id: "tides", bars: 2, mood: "awe", key: "D", mode: "lydian", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "spin", bars: 2, mood: "curious", key: "D", mode: "dorian", melody: ["sequence"], dyn: [0.38, 0.4] },
      { id: "transfer", bars: 3, mood: "awe", key: "D", mode: "major", melody: ["hook"], dyn: [0.48, 0.5] },
      { id: "slow", bars: 1, mood: "tender", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.3] },
      { id: "laser", bars: 2, mood: "curious", key: "D", mode: "mixolydian", melody: ["sequence"], dyn: [0.36, 0.38] },
      { id: "decades", bars: 2, mood: "tender", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "finale", bars: 4, mood: "hopeful", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.44, 0.38], ending: "button" },
    ] },
    parts,
  };
};
