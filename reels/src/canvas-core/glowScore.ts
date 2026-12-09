// THE SCORE for "Your Body Glows in the Dark!": a mysterious, playful orchestral piece that starts in
// E minor (the dark lab) and finds G major (the reveal), 100 bpm (a beat = 18 frames), 4/4, 18 bars cut to
// the film's ten shots.
//
// The motif: a slow twinkle that rises by step and then drops a little (E F# G, B A G F#), like a
// photon flickering up and fading. First on the celesta in the dark, then the marimba, and at last the
// whole band in G major.
//
//   bars  0-1   mystery     celesta alone over a dark pad, E minor, a harp shimmer; ends on B major
//   bars  2-3   dark        the marimba takes the motif; pad and low bass
//   bars  4-5   cells       pizzicato tiptoes into G major (inside the cell), harp arpeggio
//   bars  6-8   chemistry   the flute rises over E minor; a glockenspiel "ping" for the photon
//   bars  9-10  camera      an investigative marimba ostinato with a shaker
//   bars 11-13  day         the celesta climbs in arpeggios, strings swell (the glow through the day)
//   bar  14     heat        a bright flute line
//   bars 15-17  finale      everyone, the motif in G major, a button on bar 17
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 18, BPM = 100;
const HARM: [number, string][] = [[0, "Em"], [4, "C"], [6, "B"], [8, "Em"], [12, "Am"], [14, "B"], [16, "G"], [20, "C"], [22, "D"], [24, "Em"], [28, "C"], [32, "Am"], [34, "B"],
  [36, "G"], [40, "D"], [42, "Em"], [44, "C"], [48, "G"], [52, "Am"], [54, "D"], [56, "G"], [60, "C"], [62, "D"], [64, "Em"], [66, "D"], [68, "G"]];
const TONES: Record<string, [string, string, string]> = { Em: ["E", "G", "B"], C: ["C", "E", "G"], B: ["B", "D#", "F#"], Am: ["A", "C", "E"], G: ["G", "B", "D"], D: ["D", "F#", "A"] };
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

export const glowScore = (): Piece => {
  const celesta = score({ 0: "B5:1 A5:.5 G5:.5 F#5:1 E5:1", 1: "E5:1 G5:.5 E5:.5 D#5:1 F#5:1",
    11: "E5:.5 G5:.5 C6:.5 G5:.5 E5:.5 G5:.5 C6:1", 12: "D5:.5 G5:.5 B5:.5 G5:.5 D6:1 B5:1", 13: "C6:.5 B5:.5 A5:.5 G5:.5 F#5:.5 G5:.5 A5:1" }, "melody", 0.56);
  const marimba = score({ 2: "E5:.5 F#5:.5 G5:.5 B5:.5 A5:.5 G5:.5 F#5:1", 3: "E5:.5 F#5:.5 G5:.5 A5:.5 B5:1 F#5:1",
    9: "G4:.5 G4:.5 B4:.5 G4:.5 D5:.5 B4:.5 A4:.5 B4:.5", 10: "A4:.5 A4:.5 F#4:.5 A4:.5 B4:.5 G4:.5 E4:1" }, "melody", 0.6);
  const pizzMel = score({ 4: "D5:.5 r:.5 B4:.5 C5:.5 r:.5 D5:.5 B4:1", 5: "C5:.5 r:.5 E5:.5 D5:.5 r:.5 C5:.5 A4:1" }, "melody", 0.62);
  const flute = score({ 6: "E5:1 F#5:.5 G5:.5 A5:1 G5:1", 7: "G5:1 A5:.5 G5:.5 E5:1 G5:1", 8: "A5:1 G5:.5 F#5:.5 F#5:1 D#5:1",
    14: "B5:1 A5:.5 B5:.5 D6:1 B5:1" }, "melody", 0.58);
  const lead = score({ 15: "E5:1 G5:.5 A5:.5 F#5:1 A5:1", 16: "B5:.5 C6:.5 D6:1 C6:.5 B5:.5 A5:1", 17: "[G5 B5 D6]:1 r:3" }, "melody", 0.6);
  const lead2 = score({ 15: "C5:1 E5:1 D5:1 D5:1", 16: "E5:1 G5:1 F#5:1 F#5:1" }, "melody", 0.4);
  const pad = score(each([0, 1, 2, 3, 6, 7, 8], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2`)), "accomp", 0.4);
  const strings = score({ ...each([11, 12, 13, 15, 16], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@.6`)), 17: "[G3 D4 G4 B4]:1@.6 r:3" }, "accomp", 0.5);
  const harp = score({ 0: "E4:.25 G4:.25 B4:.25 E5:.25 r:3", 4: "G3:.25 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 G5:.25 B5:.25 r:2",
    11: "C4:.25 E4:.25 G4:.25 C5:.25 r:3", 15: "C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 G5:.25 C6:.25 E6:.25 r:2" }, "color", 0.5);
  const pizz = score(each([...range(4, 5), ...range(9, 10)], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.5);
  const bass = score({ ...each([...range(2, 3), ...range(6, 8), ...range(11, 16)], (b) => halves(b, (c) => `${low(TONES[c][0])}:1 r:.5 ${low(TONES[c][0])}:.5`)),
    0: "E2:4", 1: "C2:2 B1:2", 17: "G2:1 r:3" }, "bass", 0.55);
  const timp = score({ 6: "E2:1 r:3", 14: "r:2 G2:.5 G2:.5 G2:.5 G2:.5", 17: "G2:1 r:3" }, "bass", 0.5);
  const glock = score({ 1: "r:3 B6:1", 6: "B6:1 r:3", 8: "r:3 F#6:1", 14: "r:3 D7:1", 17: "G6:1 r:3" }, "color", 0.45);
  const shaker = score(each(range(9, 10), () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.32);
  const snare = score({ 15: "r:1 C4:1 r:1 C4:1", 16: "r:1 C4:1 r:1 C4:.5 C4:.5" }, "drum", 0.36);
  const tri = score({ 6: "C5:1 r:3", 11: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -2, pan: 0.15, send: 0.45 },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: 0, pan: 0.1, send: 0.3 },
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: 0.15, send: 0.3 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "lead", inst: "marimba", role: "melody", notes: lead, gainDb: -1, pan: 0.05, send: 0.3 },
    { id: "lead2", inst: "woodwind", role: "melody", notes: lead2, gainDb: -8, pan: -0.2, send: 0.35 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -12, opts: { cut: 1800, attack: 0.6, release: 1.4, spread: 0.6 } },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -5, pan: -0.3, send: 0.4 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -9, pan: 0.25, send: 0.2 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -8 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -9, send: 0.3 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -9, pan: 0.3, send: 0.45 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -17, pan: 0.3 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -13, send: 0.2 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Invisible Light (E minor to G major, 100 bpm)", seed: 413, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "playful", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.45] },
      { id: "dark", bars: 2, mood: "curious", key: "E", mode: "aeolian", melody: ["hook"], dyn: [0.45, 0.5] },
      { id: "cells", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.55] },
      { id: "chemistry", bars: 3, mood: "curious", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.5, 0.55] },
      { id: "camera", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["ostinato"], dyn: [0.55, 0.55] },
      { id: "day", bars: 3, mood: "hopeful", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.55, 0.65] },
      { id: "heat", bars: 1, mood: "joy", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.6, 0.6] },
      { id: "finale", bars: 3, mood: "joy", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.72, 0.78], ending: "button" },
    ] },
    parts,
  };
};
