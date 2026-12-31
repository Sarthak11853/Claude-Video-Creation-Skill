// THE SCORE for "Frozen Lakes Can Sing?!": a crystalline winter science cue at 120 bpm (a beat = 15 frames at 30 fps),
// 4/4, 22 bars under the film's ten shots. Icy colours (celesta, glockenspiel, harp, flute), a soft pulse for the
// pressure, plucks for the crack, warm strings for the drumhead payoff, a pad, bass, a shaker and a triangle; no
// vocals; mixed well under the narration (the ice sounds are separate, illustrative effects). From a hushed E minor to
// an open G major.
//
// The motif: RING, a leap up and a ringing fall (B4 E5 B5, A5 G5 F#5), like a boom rolling out across the ice. Over
// the pressure it is held as a tense repeated figure (bars 6-7); at the drumhead and the sounds it returns whole in
// G major (bars 12-14, the payoff), and it closes the finale.
//
//   bars  0-1   question  E aeolian, the motif on the celesta and flute (strange sounds from a frozen lake)
//   bars  2-3   ice       G major, glassy harp (the ice itself)
//   bars  4-5   temp      E aeolian, a slow swell (expands and contracts)
//   bars  6-7   pressure  E aeolian, a soft repeated pulse (stress builds)
//   bars  8-9   crack     E aeolian, plucks (crack or flex)
//   bars 10-11  vibrate   G major, rippling harp (vibrations race through the ice)
//   bar  12     drum      G major, the motif begins (a giant drumhead)
//   bars 13-15  sounds    G major, the motif whole, strings, celesta (booms, groans, lasers)
//   bars 16-17  safety    E aeolian, sparse and calm (not a safety test)
//   bars 18-21  finale    the motif resolved, warm strings, then a soft major button under the sign-off
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;
const BAR: [string, string][] = [["Em", "C"], ["Em", "D"], ["G", "D"], ["C", "D"], ["Em", "C"], ["Am", "B"], ["Em", "C"], ["Am", "B"], ["Em", "D"], ["C", "B"],
  ["G", "D"], ["C", "D"], ["G", "Em"], ["C", "D"], ["G", "D"], ["Em", "C"], ["Am", "Em"], ["C", "D"], ["G", "D"], ["Em", "C"], ["C", "D"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { G: ["G", "B", "D"], D: ["D", "F#", "A"], Em: ["E", "G", "B"], C: ["C", "E", "G"], Am: ["A", "C", "E"], B: ["B", "D#", "F#"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G", "F#"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };
const pulse = (c: string, o: number, v: number) => { const [a] = voice(c, o); return `${a}:.5@${v} ${a}:.5@${v * 0.6} ${a}:.5@${v * 0.8} ${a}:.5@${v * 0.6}`; };
const steps = (c: string, o: number, v: number) => { const [a, , d] = voice(c, o); return `${a}:.5@${v} r:.5 ${d}:.5@${v * 0.8} r:.5`; };

export const lakeScore = (): Piece => {
  const flute = score({
    0: "r:2 B4:.5@.26 E5:.5@.26 B5:1@.28", 1: "A5:.5@.26 G5:.5@.26 F#5:1@.26 E5:2@.26",
    2: "D5:1@.26 G5:1@.26 B5:2@.28", 3: "A5:1.5@.26 G5:.5@.26 F#5:2@.26",
    4: "E5:2@.24 G5:2@.24", 5: "A5:2@.24 F#5:2@.24",
    6: "B5:1@.26 B5:1@.24 C6:1@.26 B5:1@.24", 7: "A5:1@.26 C6:1@.26 B5:2@.28",
    10: "r:2 D5:.5@.24 G5:.5@.24 B5:1@.26", 11: "C6:1@.26 B5:.5@.24 A5:.5@.24 F#5:2@.26",
    12: "B4:.5@.4 E5:.5@.42 B5:1.5@.44 A5:.25@.4 G5:.25@.4 F#5:1@.42", 13: "G5:1@.44 E5:.5@.42 G5:.5@.42 A5:2@.44", 14: "B5:1@.36 D6:1@.34 B5:1@.32 A5:1@.32",
    15: "G5:2@.32 E5:2@.3", 16: "C5:2@.24 B4:2@.24", 17: "E5:2@.24 F#5:2@.24",
    18: "B4:.5@.34 D5:.5@.36 B5:1.5@.38 A5:.25@.34 G5:.25@.34 F#5:1@.36", 19: "G5:1@.34 E5:1@.32 G5:2@.32", 20: "E5:1@.3 G5:1@.3 F#5:2@.3", 21: "r:2 G5:2@.26",
  }, "melody", 0.42);
  const cel = score({ 0: "B6:.5@.22 E7:.5@.22 B7:1@.24 r:2", 1: "r:3 F#7:.5@.18 E7:.5@.18", 2: "r:2 D7:.5@.2 G7:.5@.2 B7:1@.22",
    10: "G6:.25@.18 r:.75 B6:.25@.18 r:.75 D7:.25@.18 r:.75 B6:.25@.18 r:.75", 12: "r:2 B6:.5@.26 E7:.5@.28 B7:1@.3", 13: "r:2 G7:.5@.28 B7:.5@.28 D8:1@.3",
    16: "E7:.25@.16 r:3.75", 21: "r:2 D7:.5@.2 G7:.5@.2 B7:1@.22" }, "melody", 0.34);
  const glock = score({ 3: "r:3 D7:1@.22", 9: "r:2 B6:1@.24 r:1", 14: "r:3 G7:1@.22", 17: "r:3 F#6:1@.2" }, "color", 0.3);
  const marimba = score(each([10, 11, 13, 14, 18, 19, 20], (b) => halves(b, (c) => ripple(c, 4, 0.18))), "accomp", 0.3);
  const pluck = score({ ...each([2, 3, 8, 9, 16, 17], (b) => halves(b, (c) => steps(c, 3, 0.16))), ...each([6, 7], (b) => halves(b, (c) => pulse(c, 3, 0.18))) }, "accomp", 0.3);
  const harp = score(each([2, 3, 10, 11, 12, 21], (b) => halves(b, (c) => ripple(c, 4, 0.13))), "accomp", 0.32);
  const strings = score(each([4, 5, 6, 7, 12, 13, 14, 15, 18, 19, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 13 && b <= 14 ? 0.34 : 0.2}`)), "accomp", 0.32);
  const pad = score({ ...each(Array.from({ length: 21 }, (_, i) => i), (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[G3 D4 B4]:2 r:2" }, "accomp", 0.24);
  const bass = score({ ...each([6, 7, 10, 11, 12, 13, 14, 18, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([0, 1, 2, 3, 4, 5, 8, 9, 15, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 21: "G1:1@.3 r:3" }, "bass", 0.42);
  const ticks = score(each([10, 11, 12, 13, 14, 18, 19, 20], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.22);
  const tri = score({ 2: "C5:1 r:3", 12: "C5:1 r:3", 18: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -11, pan: -0.1, send: 0.34 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 4, pan: 0.2, send: 0.36 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -13, pan: 0.3, send: 0.32 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -12, pan: 0.15, send: 0.26 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -14, pan: -0.25, send: 0.28 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -14, pan: -0.25, send: 0.34 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.32 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -21, opts: { cut: 1500, attack: 1.4, release: 2.2, spread: 0.95 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -16 },
    { id: "ticks", inst: "hat", role: "drum", notes: ticks, gainDb: -25, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -32, pan: -0.3, send: 0.3 },
  ];
  return {
    title: "Frozen Lakes Can Sing?! (E minor to G major, 120 bpm)", seed: 5757, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "question", bars: 2, mood: "eerie", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.24, 0.28] },
      { id: "ice", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.3, 0.32] },
      { id: "temp", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.32] },
      { id: "pressure", bars: 2, mood: "tension", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.34, 0.38] },
      { id: "crack", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.32, 0.32] },
      { id: "vibrate", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.38, 0.4] },
      { id: "drum", bars: 1, mood: "awe", key: "G", mode: "major", melody: ["hook"], dyn: [0.44, 0.46] },
      { id: "sounds", bars: 3, mood: "awe", key: "G", mode: "major", melody: ["hook"], dyn: [0.48, 0.48] },
      { id: "safety", bars: 2, mood: "tender", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.28, 0.28] },
      { id: "finale", bars: 4, mood: "hopeful", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.42, 0.36], ending: "button" },
    ] },
    parts,
  };
};
