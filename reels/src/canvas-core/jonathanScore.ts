// THE SCORE for "The World's Oldest Living Land Animal": playful orchestral, F major, 100 bpm, 4/4,
// 22 bars cut to the film's ten shots (a bar = 4 beats = 72 frames; the cuts sit on beats).
//
//   bars  0-1   intro    curious: pizzicato (harp) staccato arpeggios, a glockenspiel sparkle on the "?"
//   bars  2-6   A        Jonathan: the marimba theme enters, a bouncing oom-pah bass
//   bars  7-9   B        the house: a grand flute line with a flourish, horns swell, strings warm
//   bars 10-11  tender   blind: a solo cello, legato, over sustained strings; no pulse
//   bars 12-13  hearing  glockenspiel chimes answer the marimba; the pulse returns
//   bars 14-15  coin     a harp roll up, the marimba sparkles
//   bars 16-17  build    the official birthday: a snare drumroll crescendos under staccato strings
//   bars 18-21  finale   on the cut (beat 74) a crash and a brass and flute fanfare; a button on bar 21
//
// The motif: a three-note staccato cell with a leap (C-F-A), answered lower and sequenced; it comes
// back as the fanfare's first notes.
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22, BPM = 100;
// one chord per bar (two where a bar is split at its middle); the symbols the harmony table uses
const HARM: [number, string][] = [[0, "F"], [4, "C7"], [8, "F"], [12, "Dm"], [16, "Bb"], [20, "C7"], [24, "F"], [28, "Bb"], [32, "F"], [36, "C7"], [40, "Dm"], [44, "Bb"],
  [48, "F"], [52, "C"], [56, "Bb"], [60, "C7"], [64, "Dm"], [68, "Gm"], [72, "C7"], [74, "F"], [76, "F"], [80, "Bb"], [82, "C7"], [84, "F"]];
const TONES: Record<string, [string, string, string]> = { F: ["F", "A", "C"], C7: ["C", "E", "G"], Dm: ["D", "F", "A"], Bb: ["Bb", "D", "F"], Gm: ["G", "Bb", "D"], C: ["C", "E", "G"] };

/** a whole 22-bar line from the bars that play (bar index -> notation); every other bar rests */
const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
/** pizzicato: staccato chord tones on the offbeats, root on the downbeat (one bar, or two halves) */
const pizzBar = (bar: number) => {
  const half = (beat: number) => { const [r, t, f] = TONES[chordAt(beat)]; return `${r}4:.5 r:.5 ${f}5:.5 ${t}4:.5`; };
  return `${half(bar * 4)} ${half(bar * 4 + 2).replace(/^(\S+):\.5 r:\.5/, "r:.5 $1:.5")}`;
};
const bassBar = (bar: number) => {
  const half = (beat: number) => { const [r, , f] = TONES[chordAt(beat)]; return `${r}2:1 ${f}2:1`; };
  return `${half(bar * 4)} ${half(bar * 4 + 2)}`;
};
const padBar = (bar: number, oct = 3) => { const [r, t, f] = TONES[chordAt(bar * 4)]; return `[${r}${oct} ${t}${oct} ${f}${oct + 1}]:4`; };

export const jonathanScore = (): Piece => {
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const pizz = score(Object.fromEntries([...range(0, 9), ...range(12, 17), 19, 20].map((b) => [b, pizzBar(b)])), "accomp", 0.5);
  const bass = score({ ...Object.fromEntries([...range(2, 8), ...range(12, 17), 19].map((b) => [b, bassBar(b)])), 9: "C2:2 C2:1 G1:1", 20: "Bb1:2 C2:2", 10: "D2:4", 11: "Bb1:4", 18: "C2:1 C2:1 F2:1 C2:1", 21: "F2:1 r:3" }, "bass", 0.6);
  const marimba = score({
    2: "C5:.5 F5:.5 A5:.5 F5:.5 C5:1 r:1", 3: "D5:.5 F5:.5 A5:.5 F5:.5 D5:1 r:1", 4: "Bb4:.5 D5:.5 F5:.5 D5:.5 G5:1 F5:.5 D5:.5",
    5: "E5:.5 G5:.5 Bb5:.5 G5:.5 E5:.5 C5:.5 r:1", 6: "A5:.5 G5:.5 F5:.5 E5:.5 F5:1 C5:1",
    12: "F5:.5 A5:.5 C6:.5 r:1.5 A5:.5 F5:.5", 13: "E5:.5 G5:.5 C6:.5 r:1.5 G5:.5 E5:.5",
    14: "D5:.5 F5:.5 Bb5:.5 D6:.5 F6:1 r:1", 15: "E6:.5 C6:.5 G5:.5 E5:.5 C5:1 r:1",
    19: "A4:.5 C5:.5 F5:.5 C5:.5 A4:.5 C5:.5 F5:.5 A5:.5", 20: "Bb4:.5@.8 D5:.5@.8 F5:.5@.8 D5:.5@.8 C5:.5@.8 E5:.5@.8 G5:.5@.8 Bb5:.5@.8", 21: "[F4 A4 C5 F5]:1 r:3",
  }, "melody", 0.62);
  const flute = score({
    7: "F5:1.5 G5:.5 F5:1 D5:1", 8: "C5:1 F5:.5 G5:.5 A5:.5 Bb5:.5 C6:.5 A5:.5", 9: "G5:1.5 E5:.5 C5:2",
    18: "r:2 C5:.5 F5:.5 A5:.5 C6:.5", 19: "F6:1.5 E6:.5 D6:.5 C6:.5 A5:1", 20: "Bb5:1 D6:1 C6:1 E5:1", 21: "F5:1 r:3",
  }, "melody", 0.6);
  const horn = score({
    7: "[Bb3 D4]:4", 8: "[A3 C4]:2 [A3 F4]:2", 9: "[G3 E4]:4",
    18: "r:2 [F3 A3 C4]:2", 19: "[F3 A3 C4]:1.5 [F3 A3 C4]:.5 [A3 C4 F4]:2", 20: "[Bb3 D4 F4]:2@.75 [C4 E4 G4 Bb4]:2@.75", 21: "[F3 A3 C4 F4]:1 r:3",
  }, "inner", 0.55);
  const strings = score({ 7: padBar(7), 8: padBar(8), 9: padBar(9), 10: padBar(10), 11: padBar(11), 16: "[D4 F4 A4]:.5 r:.5 [D4 F4 A4]:.5 r:.5 [D4 F4 A4]:.5 r:.5 [D4 F4 A4]:.5 r:.5",
    17: "[G3 Bb3 D4]:.5 r:.5 [G3 Bb3 D4]:.5 r:.5 [G3 Bb3 D4]:.5 r:.5 [G3 Bb3 D4]:.5 r:.5", 18: "[C4 E4 G4 Bb4]:2 [F4 A4 C5]:2", 19: padBar(19, 4), 20: "[Bb3 D4 F4]:2 [C4 E4 G4]:2", 21: "[F3 A3 C4 F4]:1 r:3" }, "accomp", 0.5);
  const cello = score({ 10: "A3:2 F3:1 D3:1", 11: "Bb3:2 D4:1 F4:1" }, "inner", 0.6);
  const glock = score({ 0: "C6:.5 F6:.5 A6:.5 C7:.5 r:2", 12: "A6:1 r:1 C7:1 r:1", 13: "G6:1 r:1 E6:1 r:1", 18: "r:2 F6:.5 A6:.5 C7:1", 21: "F6:1 r:3" }, "color", 0.5);
  const harp = score({ 14: "Bb3:.25 D4:.25 F4:.25 Bb4:.25 D5:.25 F5:.25 Bb5:.25 D6:.25 r:2", 15: "C4:.25 E4:.25 G4:.25 Bb4:.25 C5:.25 E5:.25 G5:.25 C6:.25 r:2" }, "color", 0.5);
  // the drumroll: sixteenths from bar 16 into the cut at beat 74, rising from a whisper
  const rollBeats = 74 - 64, roll = Array.from({ length: rollBeats * 4 }, (_, i) => `C4:.25@${(0.18 + 0.8 * (i / (rollBeats * 4)) ** 1.6).toFixed(2)}`);
  const snare = score({ 16: roll.slice(0, 16).join(" "), 17: roll.slice(16, 32).join(" "), 18: roll.slice(32, 40).join(" ") + " r:2" }, "drum", 0.7);
  const crash = score({ 18: "r:2 C4:2", 21: "C4:1 r:3" }, "drum", 0.8);
  const timp = score({ 9: "C2:2 C2:1 r:1", 18: "r:2 F2:1 C2:1", 21: "F2:1 r:3" }, "bass", 0.7);
  const parts: Part[] = [
    { id: "pizz", inst: "harp", role: "accomp", notes: pizz, gainDb: -5, pan: -0.25, send: 0.25 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -6, opts: { drive: 1.2 } },
    { id: "marimba", inst: "marimba", role: "melody", notes: marimba, gainDb: 0, pan: 0.15, send: 0.25 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: -0.1, send: 0.35 },
    { id: "horn", inst: "brass", role: "inner", notes: horn, gainDb: -7, pan: 0.2, send: 0.4 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -8, send: 0.4 },
    { id: "cello", inst: "bowedSolo", role: "inner", notes: cello, gainDb: -3, send: 0.4 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -6, pan: 0.3, send: 0.35 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -4, pan: -0.3, send: 0.35 },
    { id: "snare", inst: "snare", role: "drum", notes: snare, gainDb: -8, send: 0.2 },
    { id: "crash", inst: "noiseDrum", role: "drum", notes: crash, gainDb: -12, send: 0.3 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -6, send: 0.3 },
  ];
  return {
    title: "Jonathan's Birthday (F major, 100 bpm)", seed: 194, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "playful", tempo: BPM, meter: "4/4", sections: [
      { id: "intro", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["arpeggio"], dyn: [0.35, 0.45] },
      { id: "a", bars: 5, mood: "playful", key: "F", mode: "major", melody: ["hook"], dyn: [0.5, 0.6] },
      { id: "b", bars: 3, mood: "awe", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.6, 0.7] },
      { id: "tender", bars: 2, mood: "tender", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.4] },
      { id: "hearing", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["callResponse"], dyn: [0.5, 0.55] },
      { id: "coin", bars: 2, mood: "joy", key: "F", mode: "major", melody: ["arpeggio"], dyn: [0.55, 0.65] },
      { id: "build", bars: 2, mood: ["hopeful", "triumph", 0.5], key: "F", mode: "major", melody: ["ostinato"], dyn: [0.5, 0.8] },
      { id: "finale", bars: 4, mood: "triumph", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.85, 0.9], ending: "button" },
    ] },
    parts,
  };
};
