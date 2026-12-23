// THE SCORE for "India's Golden Bat!": a whimsical Indian-inspired nature-discovery score at ~105.9 bpm (a beat = 17
// frames at 30 fps; the brief asks 105, which gives no whole-frame beat), 4/4, 18 bars cut to the film's ten shots.
// Soft flute, marimba, celesta, pizzicato strings and light percussion, as the brief asks, over a tanpura-like drone
// (a harp plucking Pa-Sa-Sa-Sa, A3 D4 D4 D3, under a warm pad on D and A). D mixolydian, with its flat seventh (C),
// the colour of evening ragas such as Khamaj; an evocation only, not a raga performance. No vocals.
// A flute call over the drone at dusk (a temple) -> a curious marimba (the map) -> a celesta sparkle (the name) ->
// playful pizzicato and marimba (the nose, the wings) -> a tick-tock celesta (DNA) -> a tender strings phrase (a
// subspecies) -> the warm orchestral swell, the payoff (India's hidden wildlife) -> an uplifting finale with a button.
//
// The motif: THE GOLDEN WING, a rise with a turn at the top and a glide back home (D5 E5 F#5 A5 B5 A5 F#5 E5 D5): a bat
// lifting off, a turn above (B), and settling; first on the flute over the drone, last opened out over horns in the finale.
//
//   bars  0-1   temple      the motif on flute over the drone, a triangle
//   bars  2-3   map         a curious marimba over pizzicato
//   bar   4     name        celesta sparkle, glockenspiel
//   bars  5-6   nose        playful pizzicato, a marimba hook
//   bars  7-8   wings       the motif on marimba, shaker
//   bar   9     fur         flute answer over strings
//   bars 10-11  dna         a tick-tock celesta ostinato, the drone again
//   bars 12-13  subspecies  a tender strings and flute phrase
//   bars 14-15  ghats       the warm swell: horns, strings, the motif high on flute (the payoff)
//   bars 16-17  finale      flute and marimba, horn chords, a button on bar 17
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 18;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["D", "C"], ["G", "D"], ["D", "G"], ["Em", "A"], ["D", "Bm"], ["G", "A"], ["D", "C"], ["G", "D"], ["Em", "A"], ["Bm", "G"],
  ["Em", "C"], ["G", "A"], ["Bm", "G"], ["Em", "A"], ["D", "G"], ["Bm", "A"], ["G", "A"], ["D", "D"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { D: ["D", "F#", "A"], C: ["C", "E", "G"], G: ["G", "B", "D"], Em: ["E", "G", "B"], A: ["A", "C#", "E"], Bm: ["B", "D", "F#"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, "F#": 6, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v}`; };

export const batScore = (): Piece => {
  const flute = score({ 0: "D5:.5@.36 E5:.25@.34 F#5:.25@.36 A5:1@.4 B5:.25@.38 A5:.25@.36 F#5:.5@.36 E5:.5@.34 D5:.5@.32",
    1: "C5:.5@.36 D5:.5@.38 G5:1@.42 F#5:.25@.4 E5:.25@.38 D5:1.5@.4",
    9: "B5:.5@.42 A5:.5@.4 F#5:1@.42 G5:.5@.42 A5:.5@.42 B5:1@.44",
    12: "F#5:1.5@.4 E5:.5@.38 D5:1@.38 B4:1@.36", 13: "G5:1.5@.4 F#5:.5@.38 E5:1@.38 C#5:1@.4",
    14: "D6:.5@.5 E6:.25@.5 F#6:.25@.52 A6:1@.56 B6:.25@.56 A6:.25@.52 F#6:.5@.5 E6:.5@.5 D6:.5@.5", 15: "F#6:1@.52 E6:.5@.5 D6:.5@.48 C#6:2@.5",
    16: "B5:.5@.5 D6:.5@.5 G6:.5@.52 F#6:.5@.52 E6:1@.54 A6:1@.56", 17: "F#6:1.5@.54 E6:.25@.42 D6:.25@.36 A5:.5@.3 D6:1.5@.28" }, "melody", 0.48);
  const marMel = score({ 2: "A5:.5@.46 F#5:.5@.44 D5:.5@.44 F#5:.5@.44 G5:.5@.46 B5:.5@.44 D6:1@.46", 3: "E5:.5@.46 G5:.5@.44 B5:.5@.46 G5:.5@.44 A5:.5@.46 C#6:.5@.46 E6:1@.48",
    5: "B5:.25@.44 r:.25 B5:.25@.44 r:.25 D6:.5@.46 B5:.5@.44 C#6:.25@.44 r:.25 C#6:.25@.44 r:.25 E6:1@.48", 6: "F#6:.5@.48 D6:.5@.46 A5:.5@.46 F#5:.5@.46 G5:.5@.46 E5:.5@.46 C5:1@.46",
    7: "D5:.5@.46 E5:.25@.44 F#5:.25@.46 A5:1@.48 B5:.25@.48 A5:.25@.46 F#5:.5@.44 E5:.5@.44 D5:.5@.44", 8: "E5:.5@.46 G5:.5@.46 B5:1@.48 C#6:.5@.48 B5:.5@.46 A5:1@.48" }, "melody", 0.44);
  const celesta = score({ 4: "F#5:.5@.36 A5:.5@.38 D6:1@.4 B5:.5@.36 F#5:.5@.36 D5:1@.38",
    10: "E6:.5@.34 B5:.5@.3 E6:.5@.34 B5:.5@.3 E6:.5@.34 G6:.5@.32 E6:.5@.34 C6:.5@.3", 11: "D6:.5@.34 B5:.5@.3 D6:.5@.34 G6:.5@.32 C#6:.5@.34 A5:.5@.3 E6:1@.36" }, "melody", 0.4);
  const horn = score({ 13: "r:2 A4:1@.42 C#5:1@.46", 14: "D5:1.5@.64 F#5:.5@.6 A5:2@.6", 15: "B4:1@.52 D5:1@.5 C#5:2@.48" }, "melody", 0.56);
  const glock = score({ 4: "r:3 A6:1@.26", 9: "r:2 B6:.5@.26 F#6:.5@.24 D7:1@.26", 17: "r:1 A6:.5@.24 D7:.5@.24 F#7:1@.26 r:1" }, "color", 0.32);
  const drone = score(each([0, 1, 10, 11, 12, 13], () => "A3:1@.3 D4:1@.26 D4:1@.26 D3:1@.32"), "accomp", 0.3);
  const marimba = score({ ...each([5, 6, 7, 8, 14, 15], (b) => halves(b, (c) => ripple(c, 4, 0.14))),
    16: halves(16, (c) => ripple(c, 4, 0.2)), 17: "D5:.5@.16 F#5:.5@.14 A5:.5@.12 D6:.5@.12 r:2" }, "accomp", 0.34);
  const pizz = score(each([2, 3, 4, 5, 6, 7, 8, 9, 16], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][1]}3:.5 r:.5`)), "bass", 0.4);
  const strings = score(each([9, 12, 13, 14, 15, 16], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b === 14 ? 0.3 : 0.22}`)), "accomp", 0.34);
  const horns = score({ 15: "r:2 [A3 C#4 E4]:2@.3", 16: halves(16, (c) => `[${voice(c, 3).join(" ")}]:2@.28`), 17: "[D2 A2 D3 F#3]:1@.2 r:3" }, "accomp", 0.36);
  const pad = score({ ...each([0, 1, 10, 11], () => "[D3 A3]:4"), ...each([4, 12, 13], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)) }, "accomp", 0.26);
  const bass = score({ ...each([2, 3, 5, 6, 7, 8, 9, 14, 15], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5@.4 ${low(TONES[c][0])}:.5@.34`)),
    ...each([10, 11], () => "D2:4@.3"), 1: "r:2 D2:2@.24", ...each([4, 12, 13], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.32`)),
    16: halves(16, (c) => `${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:1@.4`), 17: "D2:1@.22 r:3" }, "bass", 0.44);
  const shaker = score(each([7, 8, 14, 15, 16], () => "C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.25@.1 C5:.25@.14 C5:.5@.16 C5:.5@.12"), "drum", 0.2);
  const tri = score({ 0: "C5:1 r:3", 4: "C5:1 r:3", 14: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.3);
  const timp = score({ 5: "D2:.5@.2 r:1 D2:.5@.18 r:2", 6: "D2:.5@.2 r:1 D2:.5@.18 r:2", 13: "r:2 A2:.5@.22 A2:.5@.24 A2:.5@.26 A2:.5@.28", 14: "D2:1@.34 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: 0, pan: 0.1, send: 0.45 },
    { id: "marMel", inst: "marimba", role: "melody", notes: marMel, gainDb: 5, pan: -0.1, send: 0.3 },
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: 4, pan: 0.2, send: 0.5 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: 5, pan: -0.05, send: 0.38, opts: { type: "horn", bright: 0.6 } },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "drone", inst: "harp", role: "accomp", notes: drone, gainDb: -8, pan: -0.25, send: 0.5 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -14, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -12, send: 0.45 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -10, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -16, opts: { cut: 1400, attack: 1.0, release: 2.0, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -13 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.25, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -18, pan: 0.35, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -12, send: 0.3 },
  ];
  return {
    title: "India's Golden Bat! (D mixolydian / D major, ~106 bpm)", seed: 4141, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "temple", bars: 2, mood: "curious", key: "D", mode: "mixolydian", melody: ["hook"], dyn: [0.26, 0.32] },
      { id: "map", bars: 2, mood: "curious", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "name", bars: 1, mood: "awe", key: "D", mode: "major", melody: ["arpeggio"], dyn: [0.4, 0.42] },
      { id: "nose", bars: 2, mood: "playful", key: "D", mode: "mixolydian", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "wings", bars: 2, mood: "playful", key: "D", mode: "major", melody: ["hook"], dyn: [0.44, 0.46] },
      { id: "fur", bars: 1, mood: "hopeful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "dna", bars: 2, mood: "curious", key: "D", mode: "mixolydian", melody: ["ostinato"], dyn: [0.36, 0.38] },
      { id: "subspecies", bars: 2, mood: "tender", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.42] },
      { id: "ghats", bars: 2, mood: "triumph", key: "D", mode: "major", melody: ["hook"], dyn: [0.88, 0.74] },
      { id: "finale", bars: 2, mood: "joy", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.54, 0.6], ending: "button" },
    ] },
    parts,
  };
};
