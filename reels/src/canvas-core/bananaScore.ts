// THE SCORE for "Bananas Are Berries, but Strawberries Aren't": a playful orchestral comedy piece in
// G major, 112.5 bpm (a beat = 16 frames), 4/4, 27 bars cut to the film's ten shots.
//
// The motif: three rising steps and a skip, "ba-na-na-BER-ry" (G A B D), first asked as a question on the
// pizzicato over a D7 that never resolves, answered in full by the whole band in the finale.
//
//   bars  0-1   puzzle      tiptoe pizzicato, the motif as a question on D7
//   bars  2-4   botany      soft marimba takes the motif, a warm pad underneath
//   bars  5-6   ovary       a light woodwind melody (the flute)
//   bars  7-9   banana      bright: the flute up high, glockenspiel pings
//   bars 10-12  seeds       playful plucked strings, short and dry
//   bars 13-14  secret      mystery chimes on the celesta in E minor, a B major turn
//   bars 15-17  achenes     a surprise accent (timpani, triangle), then a marimba ostinato
//   bars 18-20  aggregate   warm ascending strings, a violin line on top
//   bars 21-22  surprises   an upbeat brass flourish
//   bars 23-26  finale      everyone, the motif in full, a button on bar 26
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 27, BPM = 112.5;
const HARM: [number, string][] = [[0, "G"], [4, "C"], [6, "D7"], [8, "G"], [12, "Em"], [16, "C"], [18, "D"], [20, "G"], [24, "Am"], [26, "D"],
  [28, "G"], [32, "C"], [36, "D"], [38, "G"], [40, "G"], [44, "C"], [46, "D"], [48, "G"], [52, "Em"], [56, "Am"], [58, "B"],
  [60, "G"], [64, "C"], [66, "D"], [68, "G"], [72, "C"], [76, "D"], [80, "Em"], [84, "C"], [88, "D"], [92, "G"], [96, "C"], [100, "D7"], [104, "G"]];
const TONES: Record<string, [string, string, string]> = { G: ["G", "B", "D"], C: ["C", "E", "G"], D7: ["D", "F#", "A"], D: ["D", "F#", "A"], Em: ["E", "G", "B"], Am: ["A", "C", "E"], B: ["B", "D#", "F#"] };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;
const fifth = (c: string) => TONES[c][2];
const ORDER = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
/** a close chord voiced upward from its root at octave o, so nothing sits under the root */
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c], ri = ORDER.indexOf(r); return [`${r}${o}`, ...rest.map((n) => `${n}${ORDER.indexOf(n) < ri ? o + 1 : o}`)]; };

export const bananaScore = (): Piece => {
  const pizzMel = score({ 0: "G4:.5 r:.5 A4:.5 B4:.5 r:.5 D5:.5 C5:.5 B4:.5", 1: "A4:.5 r:.5 B4:.5 C5:.5 r:.5 C5:.5 A4:1",
    10: "B4:.5 r:.5 A4:.5 r:.5 G4:.5 A4:.5 B4:1", 11: "C5:.5 r:.5 D5:.5 r:.5 E5:.5 D5:.5 C5:1", 12: "D5:.5 C5:.5 B4:.5 A4:.5 F#4:.5 G4:.5 A4:1" }, "melody", 0.62);
  const marimba = score({ 2: "G4:.5 A4:.5 B4:.5 D5:.5 C5:.5 B4:.5 A4:.5 G4:.5", 3: "G4:.5 A4:.5 B4:.5 E5:.5 D5:.5 C5:.5 B4:1", 4: "C5:.5 D5:.5 E5:.5 D5:.5 D5:.5 C5:.5 A4:1",
    15: "G4:.5 A4:.5 B4:.5 A4:.5 G4:.5 A4:.5 B4:.5 D5:.5", 16: "C5:.5 D5:.5 E5:.5 D5:.5 D5:.5 E5:.5 F#5:.5 A5:.5", 17: "G5:.5 F#5:.5 E5:.5 D5:.5 B4:.5 C5:.5 D5:1" }, "melody", 0.6);
  const flute = score({ 5: "D5:1 C5:.5 B4:.5 A4:.5 B4:.5 D5:1", 6: "E5:1 D5:.5 C5:.5 D5:.5 E5:.5 F#5:1",
    7: "G5:.5 A5:.5 B5:1 A5:.5 G5:.5 B5:1", 8: "C6:.5 B5:.5 A5:.5 G5:.5 A5:1 G5:1", 9: "F#5:.5 G5:.5 A5:.5 F#5:.5 G5:2" }, "melody", 0.58);
  const celesta = score({ 13: "E5:.5 F#5:.5 G5:.5 B5:.5 A5:.5 G5:.5 F#5:.5 E5:.5", 14: "C6:.5 B5:.5 A5:.5 E5:.5 D#5:.5 E5:.5 F#5:1" }, "melody", 0.56);
  const solo = score({ 18: "C5:1 D5:1 E5:1 G5:1", 19: "F#5:1 E5:.5 F#5:.5 A5:2", 20: "G5:1 F#5:.5 E5:.5 B5:2" }, "melody", 0.6);
  const horn = score({ 21: "C4:.5 D4:.5 E4:1 D4:.5 E4:.5 G4:1", 22: "D4:.5 E4:.5 F#4:1 E4:.5 F#4:.5 A4:1" }, "melody", 0.62);
  const marimbaLead = score({ 23: "G5:.5 A5:.5 B5:.5 D6:.5 E6:.5 D6:.5 B5:.5 G5:.5", 24: "E5:.5 F#5:.5 G5:.5 C6:.5 B5:.5 A5:.5 G5:1", 25: "F#5:.5 G5:.5 A5:.5 C6:.5 B5:.5 A5:.5 F#5:1", 26: "[G5 B5 D6]:1 r:3" }, "melody", 0.58);
  const strings = score({ 15: "[G3 D4 B4 G5]:1 r:3",
    ...each([18, 19, 20], (b) => `[${voice(chordAt(b * 4)).join(" ")}]:4@.6`),
    23: "[G3 D4 B4]:4@.6", 24: "[C4 E4 G4]:4@.6", 25: "[D4 F#4 C5]:4@.6", 26: "[G3 D4 G4 B4]:1@.6 r:3" }, "accomp", 0.5);
  const pad = score(each([2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 21, 22], (b) => `[${voice(chordAt(b * 4)).join(" ")}]:4`), "accomp", 0.4);
  const harp = score({ 2: "G3:.25 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 G5:.25 B5:.25 r:2", 7: "G3:.25 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 G5:.25 B5:.25 r:2",
    18: "C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 G5:.25 C6:.25 E6:.25 r:2", 23: "G3:.25 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 G5:.25 B5:.25 r:2" }, "color", 0.5);
  const pizz = score(each([...range(0, 1), ...range(5, 12), ...range(15, 17)], (b) => { const half = (beat: number) => { const c = chordAt(beat); return `${low(TONES[c][0], 3)}:.5 r:.5 ${fifth(c)}3:.5 r:.5`; }; return `${half(b * 4)} ${half(b * 4 + 2)}`; }), "bass", 0.5);
  const bass = score({ ...each([...range(2, 4), ...range(7, 9), ...range(13, 14), ...range(18, 25)], (b) => {
    const half = (beat: number) => { const c = chordAt(beat); return `${low(TONES[c][0])}:1 r:.5 ${low(TONES[c][0])}:.5`; };
    return `${half(b * 4)} ${half(b * 4 + 2)}`;
  }), 15: "G2:1 r:3", 26: "G2:1 r:3" }, "bass", 0.55);
  const glock = score({ 1: "r:3 A6:1", 7: "r:3 D7:1", 9: "r:2 G7:1 r:1", 14: "r:3 B6:1", 22: "r:3 D7:1", 26: "G7:1 r:3" }, "color", 0.45);
  const timp = score({ 15: "G2:1 r:3", 22: "r:2 D3:.5 D3:.5 D3:.5 D3:.5", 26: "G2:1 r:3" }, "bass", 0.6);
  const hat = score(each([15, 16, 17, 21, 22], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.35);
  const snare = score({ 23: "r:1 C4:1 r:1 C4:1", 24: "r:1 C4:1 r:1 C4:1", 25: "r:1 C4:1 r:2" }, "drum", 0.38);
  const tri = score({ 13: "C5:1 r:3", 15: "C5:1 r:3", 26: "C5:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: 0.15, send: 0.3 },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: 0, pan: 0.1, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -2, pan: 0.2, send: 0.45 },
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -1, send: 0.35 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: -3, pan: -0.1, send: 0.3 },
    { id: "marimbaLead", inst: "marimba", role: "melody", notes: marimbaLead, gainDb: -1, pan: 0.05, send: 0.3 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.4 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -12, opts: { cut: 1800, attack: 0.6, release: 1.4, spread: 0.6 } },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -6, pan: -0.3, send: 0.4 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -9, pan: 0.25, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -8 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -9, pan: 0.3, send: 0.4 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -8, send: 0.3 },
    { id: "hat", inst: "hat", role: "drum", notes: hat, gainDb: -16, pan: 0.3 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -12, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Berry Good (G major, 112.5 bpm)", seed: 211, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "playful", tempo: BPM, meter: "4/4", sections: [
      { id: "puzzle", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["hook"], dyn: [0.45, 0.5] },
      { id: "botany", bars: 3, mood: "curious", key: "G", mode: "major", melody: ["hook"], dyn: [0.5, 0.55] },
      { id: "ovary", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.55] },
      { id: "banana", bars: 3, mood: "joy", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.6, 0.65] },
      { id: "seeds", bars: 3, mood: "curious", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.5, 0.55] },
      { id: "secret", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["arpeggio"], dyn: [0.45, 0.5] },
      { id: "achenes", bars: 3, mood: "curious", key: "G", mode: "major", melody: ["ostinato"], dyn: [0.6, 0.55] },
      { id: "aggregate", bars: 3, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.6] },
      { id: "surprises", bars: 2, mood: "joy", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.65, 0.7] },
      { id: "finale", bars: 4, mood: "joy", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.75, 0.8], ending: "button" },
    ] },
    parts,
  };
};
