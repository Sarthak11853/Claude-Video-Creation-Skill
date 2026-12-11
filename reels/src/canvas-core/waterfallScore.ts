// THE SCORE for "The World's Largest Waterfall Is Underwater!": a mysterious, adventurous orchestral piece, E minor
// (the hidden waterfall, the dive, the cold water sinking, the descent) turning to G major (the comparison, the
// flow, the global circulation, the warm finale), 100 bpm (a beat = 18 frames), 4/4, 17 bars cut to the film's ten
// shots. Marimba, pizzicato strings, a soft synth pad, flute and cinematic percussion, as the brief asks.
//
// The motif: a short climb that tumbles down in steps (E B E F# G F# E D B), water spilling over a sill. In G major
// at the circulation and the finale (G D G A B A G F# D).
//
//   bars  0-1   curious     pizzicato and marimba state the motif, a shaker
//   bars  2-3   discovery   the flute takes the motif over a harp
//   bars  4-5   mystery     low strings and the pad, soft marimba pulses
//   bars  6-7   descent     rising strings, timpani, a build
//   bars  8-9   reveal      the brass swell at the 3,500 m reveal, choir, timpani (the loudest moment)
//   bars 10-11  measure     a playful orchestral accent, rhythmic percussion
//   bars 12-13  circulation warm uplifting strings, G major, the flute in the major
//   bars 14-16  finale      joyful full orchestra, a button on bar 16
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 17, BPM = 100;
const HARM: [number, string][] = [[0, "Em"], [4, "C"], [6, "D"], [8, "Em"], [10, "Bm"], [12, "C"], [14, "D"], [16, "Em"], [20, "Am"], [22, "B"],
  [24, "C"], [26, "D"], [28, "B"], [32, "Em"], [34, "C"], [36, "G"], [38, "D"], [40, "C"], [42, "D"], [44, "Em"], [46, "B"],
  [48, "G"], [50, "D"], [52, "Em"], [54, "C"], [56, "G"], [58, "D"], [60, "C"], [62, "D"], [64, "G"]];
const TONES: Record<string, [string, string, string]> = { Em: ["E", "G", "B"], C: ["C", "E", "G"], D: ["D", "F#", "A"], Bm: ["B", "D", "F#"], Am: ["A", "C", "E"], B: ["B", "D#", "F#"], G: ["G", "B", "D"] };
const PC: Record<string, number> = { C: 0, D: 2, "D#": 3, E: 4, "F#": 6, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;
/** a close chord voiced upward from its root at octave o, so nothing sits under the root */
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;

export const waterfallScore = (): Piece => {
  const marimba = score({ 0: "E5:.5 B4:.5 E5:.5 F#5:.5 G5:.5 F#5:.5 E5:.5 D5:.5", 1: "C5:.5 E5:.5 G5:.5 E5:.5 D5:.5 F#5:.5 A5:1",
    4: "E4:.5 B4:.5 E4:.5 B4:.5 E4:.5 B4:.5 G4:.5 B4:.5", 5: "A4:.5 E5:.5 A4:.5 E5:.5 B4:.5 F#5:.5 D#5:1",
    10: "C5:.5 E5:.5 G5:.5 E5:.5 D5:.5 F#5:.5 A5:.5 F#5:.5", 11: "G5:.5 E5:.5 B4:.5 E5:.5 F#5:.5 D#5:.5 B4:1" }, "melody", 0.55);
  const flute = score({ 2: "E5:.5 B4:.5 E5:.5 F#5:.5 G5:1 F#5:.5 E5:.5", 3: "E5:.5 D5:.5 B4:1 A4:.5 B4:.5 D5:1",
    12: "G5:.5 D5:.5 G5:.5 A5:.5 B5:1 A5:.5 G5:.5", 13: "G5:.5 F#5:.5 E5:1 E5:.5 G5:.5 C6:1",
    14: "B5:1 G5:.5 A5:.5 B5:.5 D6:.5 A5:1", 15: "G5:.5 A5:.5 B5:.5 C6:.5 B5:.5 A5:.5 F#5:1", 16: "G5:1 r:3" }, "melody", 0.55);
  const horn = score({ 7: "B3:1 D#4:1 F#4:1 B4:1", 8: "E4:.5 B4:.5 E5:.5 F#5:.5 G5:1 E5:1", 9: "D5:.5 B4:.5 G4:.5 A4:.5 A4:2",
    14: "G4:2 F#4:2", 15: "E4:2 F#4:2", 16: "[G4 B4 D5]:1 r:3" }, "melody", 0.6);
  const strings = score({ ...each([4, 5], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2@.4`)),
    ...each([6, 7], (b) => halves(b, (c) => { const v = voice(c).join(" "); return `[${v}]:.5@.45 [${v}]:.5@.4 [${v}]:.5@.5 [${v}]:.5@.45`; })),
    ...each([8, 9], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.62`)), ...each([10, 11], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.4`)),
    ...each([12, 13], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.5`)), ...each([14, 15], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.58`)), 16: "[G3 D4 G4 B4]:1@.6 r:3" }, "accomp", 0.48);
  const pad = score(each([2, 3, 4, 5, 6, 7, 12, 13], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.4);
  const choir = score(each([8, 9], (b) => halves(b, (c) => `[${voice(c, 4).join(" ")}]:2@.42`)), "accomp", 0.4);
  const harp = score({ 2: "E4:.25 G4:.25 B4:.25 E5:.25 r:1 B3:.25 D4:.25 F#4:.25 B4:.25 r:1", 3: "C4:.25 E4:.25 G4:.25 C5:.25 r:1 D4:.25 F#4:.25 A4:.25 D5:.25 r:1",
    12: "G4:.25 B4:.25 D5:.25 G5:.25 B5:.25 D6:.25 G6:.25 r:.25 r:2", 16: "G4:.25 B4:.25 D5:.25 G5:.25 r:3" }, "color", 0.48);
  const pizz = score(each([0, 1, 2, 3, 10, 11, 12, 13], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.55);
  const bass = score({ ...each([...range(6, 9), ...range(12, 15)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)), 16: "G2:1 r:3" }, "bass", 0.55);
  const timp = score({ 4: "E2:1 r:3", 7: "r:2 B2:.5 B2:.5 B2:.5 B2:.5", 8: "E2:1 r:1 E2:1 r:1", 9: "G2:1 r:3", 15: "r:2 D3:.5 D3:.5 D3:.5 D3:.5", 16: "G2:1 r:3" }, "bass", 0.5);
  const glock = score({ 1: "r:3 B6:1", 9: "r:3 D7:1", 12: "D7:1 r:3", 16: "G6:1 r:3" }, "color", 0.42);
  const shaker = score(each([0, 1, 10, 11, 14, 15], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.28);
  const kick = score({ ...each([10, 11], () => "C2:1 r:.5 C2:.5 C2:1 r:1"), ...each([14, 15], () => "C2:1 r:1 C2:1 r:1") }, "drum", 0.4);
  const snare = score({ 11: "r:1 C4:1 r:1 C4:.5 C4:.5", 15: "r:1 C4:1 r:1 C4:.5 C4:.5" }, "drum", 0.32);
  const tri = score({ 0: "C5:1 r:3", 8: "C5:1 r:3", 12: "C5:1 r:3", 16: "C5:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: -3, pan: 0.2, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "horn", inst: "brass", role: "melody", notes: horn, gainDb: -3, pan: -0.05, send: 0.38 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -13, opts: { cut: 1400, attack: 0.8, release: 1.6, spread: 0.7 } },
    { id: "choir", inst: "choir", role: "accomp", notes: choir, gainDb: -14, send: 0.5 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -8, pan: -0.3, send: 0.4 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -7, pan: 0.2, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -9 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -8, send: 0.3 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -10, pan: 0.3, send: 0.45 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -18, pan: 0.3 },
    { id: "kick", inst: "kick", role: "drum", notes: kick, gainDb: -15 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -15, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "The Hidden Cataract (E minor to G major, 100 bpm)", seed: 3505, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "curious", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.42, 0.45] },
      { id: "discovery", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.45, 0.48] },
      { id: "mystery", bars: 2, mood: "eerie", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.45, 0.5] },
      { id: "descent", bars: 2, mood: "tension", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.52, 0.62] },
      { id: "reveal", bars: 2, mood: "awe", key: "E", mode: "aeolian", melody: ["themeTransformation"], dyn: [0.85, 0.82] },
      { id: "measure", bars: 2, mood: "playful", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.55, 0.58] },
      { id: "circulation", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["hook"], dyn: [0.55, 0.6] },
      { id: "finale", bars: 3, mood: "joy", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.66, 0.7], ending: "button" },
    ] },
    parts,
  };
};
