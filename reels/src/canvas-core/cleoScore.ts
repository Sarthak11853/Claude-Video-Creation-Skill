// THE SCORE for "Cleopatra Was Closer to the Moon Landing!": a curious cinematic orchestral score that
// starts in A minor (the harmonic minor's raised seventh gives the desert its colour), builds through the
// timeline, swells into C major for the lunar landing and finishes brightly. 1800/17 = 105.9 bpm (a beat =
// 17 frames), 4/4, 27.5 bars cut to the ten shots (the brief asked for 108 bpm; 105.9 puts every beat on a
// whole frame).
//
//   bars  0-2   portal     a plucked question (A C E ... ending on E) and a glockenspiel glint
//   bars  3-4   build      soft hand drums (dum, tek) and pizzicato: the pyramid rises
//   bars  5-6   centuries  harp arpeggios over a warm pad: sun, stars and seasons
//   bars  7-10  alexandria the flute theme: Cleopatra's world
//   bars 11-13  cleo       dramatic strings, a bowed solo
//   bars 14-15  fastfwd    a rising marimba ostinato, drums double up, a timpani roll
//   bars 16-18  apollo     majestic horns in C major: the theme, now major
//   bars 19-20  gap        rhythmic marimba: 1,998 years
//   bars 21-23  reveal     a reveal chime, the flute climbs
//   bars 24-26  finale     everyone, bright, a button right after the last word
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 28, BPM = 1800 / 17;
const HARM: [number, string][] = [[0, "Am"], [4, "F"], [8, "E"], [12, "Am"], [16, "Dm"], [18, "E"], [20, "Am"], [24, "F"], [26, "E"],
  [28, "Am"], [32, "Dm"], [36, "E"], [40, "Am"], [44, "F"], [48, "Dm"], [52, "E"], [56, "Am"], [58, "F"], [60, "G"],
  [64, "C"], [68, "F"], [72, "G"], [76, "Am"], [78, "F"], [80, "C"], [82, "G"], [84, "F"], [86, "G"], [88, "Am"], [90, "F"], [92, "G"],
  [96, "C"], [100, "F"], [102, "G"], [104, "G"], [106, "C"]];
const TONES: Record<string, [string, string, string]> = { Am: ["A", "C", "E"], F: ["F", "A", "C"], E: ["E", "G#", "B"], Dm: ["D", "F", "A"], G: ["G", "B", "D"], C: ["C", "E", "G"] };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G#"].includes(r) ? o - 1 : o}`;

export const cleoScore = (): Piece => {
  // the question: up the A minor triad, then down to the raised seventh, ending on the dominant
  const pizzMel = score({
    0: "A4:.5 r:.5 C5:.5 r:.5 E5:.5 D5:.5 C5:.5 B4:.5", 1: "A4:.5 r:.5 F4:.5 r:.5 A4:.5 C5:.5 F5:1", 2: "E5:.5 r:.5 G#4:.5 r:.5 B4:.5 D5:.5 E5:1",
    3: "A4:.5 r:.5 E4:.5 A4:.5 C5:.5 r:.5 B4:.5 A4:.5", 4: "D5:.5 r:.5 A4:.5 F4:.5 E4:.5 r:.5 G#4:.5 B4:.5",
  }, "melody", 0.6);
  const flute = score({
    7: "A4:1 C5:.5 E5:.5 A5:1.5 G#5:.5", 8: "F5:1 E5:.5 D5:.5 A4:2", 9: "G#4:1 B4:.5 D5:.5 E5:2", 10: "C5:1 B4:.5 A4:.5 A4:2",
    21: "A5:1 C6:1 B5:1 D6:1", 22: "C6:1.5 B5:.5 A5:1 F5:1", 23: "G5:1 B5:1 D6:2",
  }, "melody", 0.58);
  const marimbaLead = score({
    19: "A5:.5 G5:.5 E5:.5 G5:.5 A5:.5 G5:.5 F5:.5 E5:.5", 20: "E5:.5 D5:.5 C5:.5 D5:.5 E5:.5 F5:.5 D5:.5 B4:.5",
    24: "C5:1 E5:.5 G5:.5 C6:1.5 B5:.5", 25: "A5:1 G5:.5 F5:.5 E5:.5 F5:.5 G5:1", 26: "A5:.5 G5:.5 F5:.5 D5:.5 [E5 G5 C6]:1 r:1",
  }, "melody", 0.62);
  // the flute theme turned major for the Moon
  const hornMel = score({ 16: "C4:1 E4:.5 G4:.5 C5:1.5 B4:.5", 17: "A4:1.5 G4:.5 F4:1 C4:1", 18: "D4:1 G4:.5 B4:.5 D5:2" }, "melody", 0.64);
  const solo = score({ 11: "A4:2 C5:1 F5:1", 12: "E5:1.5 D5:.5 A4:1 F4:1", 13: "G#4:1 B4:1 E5:2" }, "melody", 0.6);
  const ostinato = score({
    14: "A4:.25 C5:.25 E5:.25 A5:.25 A4:.25 C5:.25 E5:.25 A5:.25 F4:.25 A4:.25 C5:.25 F5:.25 F4:.25 A4:.25 C5:.25 F5:.25",
    15: "G4:.25 B4:.25 D5:.25 G5:.25 G4:.25 B4:.25 D5:.25 G5:.25 B4:.25 D5:.25 G5:.25 B5:.25 D5:.25 G5:.25 B5:.25 D6:.25",
  }, "color", 0.5);
  const harp = score({
    5: "A3:.25 C4:.25 E4:.25 A4:.25 C5:.25 E5:.25 A5:.25 E5:.25 C5:.25 A4:.25 E4:.25 C4:.25 A3:1",
    6: "F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 F5:.25 r:.25 E3:.25 G#3:.25 B3:.25 E4:.25 G#4:.25 B4:.25 E5:.5",
    21: "F3:.25 A3:.25 C4:.25 F4:.25 A4:.25 C5:.25 F5:.25 A5:.25 G3:.25 B3:.25 D4:.25 G4:.25 B4:.25 D5:.25 G5:.5",
    24: "C3:.25 E3:.25 G3:.25 C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 r:2",
  }, "color", 0.5);
  const pad = score(each([0, 1, 2, 5, 6, 7, 8, 9, 10, 19, 20], (b) => { const [r, t, f] = TONES[chordAt(b * 4)]; return `[${low(r, 3)} ${f}3 ${t}4]:4`; }), "accomp", 0.42);
  const marimba = score(each([3, 4, 19, 20, 24, 25], (b) => { const c1 = TONES[chordAt(b * 4)], c2 = TONES[chordAt(b * 4 + 2)]; return `${low(c1[0], 3)}:.5 ${c1[2]}3:.5 ${c1[1]}3:.5 ${c1[2]}3:.5 ${low(c2[0], 3)}:.5 ${c2[2]}3:.5 ${c2[1]}3:.5 ${c2[2]}3:.5`; }), "accomp", 0.5);
  const horns = score({ 16: "[C3 E3 G3]:4", 17: "[C3 F3 A3]:4", 18: "[D3 G3 B3]:4", 24: "[C3 E3 G3]:4@.45", 25: "[C3 F3 A3]:2@.45 [D3 G3 B3]:2@.45", 26: "[D3 G3 B3]:2@.45 [E3 G3 C4]:1@.5 r:1" }, "accomp", 0.56);
  const strings = score({
    11: "[F2 C3 A3]:4@.6", 12: "[D3 F3 A3]:4@.7", 13: "[E3 G#3 B3]:2@.75 [E3 G#3 D4]:2@.85",
    14: "[A2 E3 C4]:2@.5 [F2 C3 A3]:2@.6", 15: "[G2 D3 B3]:4@.8",
    16: "[C3 G3 E4]:4@.75", 17: "[F2 C3 A3]:4@.75", 18: "[G2 D3 B3]:4@.8",
    21: "[F2 C3 A3]:2@.55 [G2 D3 B3]:2@.6", 22: "[A2 E3 C4]:2@.65 [F2 C3 A3]:2@.7", 23: "[G2 D3 B3]:4@.8",
    24: "[C3 G3 E4]:4@.55", 25: "[F2 C3 A3]:2@.55 [G2 D3 B3]:2@.55", 26: "[G2 D3 B3]:2@.55 [C3 G3 E4]:1@.6 r:1",
  }, "accomp", 0.5);
  const pizz = score(each([7, 8, 9, 10, 21, 22, 23], (b) => { const [r, , f] = TONES[chordAt(b * 4)]; const [r2, , f2] = TONES[chordAt(b * 4 + 2)]; return `${low(r, 3)}:1 ${f}3:1 ${low(r2, 3)}:1 ${f2}3:1`; }), "bass", 0.5);
  const bass = score({ ...each([...range(0, 25)], (b) => {
    const half = (beat: number) => { const [r] = TONES[chordAt(beat)]; return `${low(r)}:2`; };
    return `${half(b * 4)} ${half(b * 4 + 2)}`;
  }), 26: "G1:2 C2:1 r:1" }, "bass", 0.55);
  const glock = score({ 2: "r:3 E7:1", 9: "r:3 B6:1", 16: "C7:1 r:3", 18: "r:2 D7:1 r:1", 21: "C7:1 r:1 D7:1 r:1", 22: "E7:2 r:2", 26: "r:2 C7:1 r:1" }, "color", 0.45);
  const timp = score({ 3: "A2:1 r:3", 11: "F2:1 r:3", 15: "r:2 G2:.5 G2:.5 G2:.5 G2:.5", 16: "C3:1 r:3", 17: "F2:1 r:3", 18: "G2:1 r:1 G2:.5 G2:.5 G2:.5 G2:.5", 24: "C3:1 r:3", 26: "r:2 C3:1 r:1" }, "bass", 0.55);
  // soft hand drums: a darbuka-like dum on the beat, tek and ka between (C4 = dum, C#4 = tek, D4 = ka)
  const hand = score({ ...each([3, 4, 7, 8, 9, 10], () => "C4:1 C#4:.5 D4:.5 C4:.5 C4:.5 C#4:1"),
    ...each([14], () => "C4:.5 C#4:.5 D4:.5 C#4:.5 C4:.5 C#4:.5 D4:.5 C#4:.5"),
    15: "C4:.25 C#4:.25 D4:.25 C#4:.25 C4:.25 C#4:.25 D4:.25 C#4:.25 C4:.25 C#4:.25 D4:.25 C#4:.25 C4:.25 C#4:.25 C4:.25 C4:.25",
    ...each([19, 20, 24, 25], () => "C4:1 C#4:.5 D4:.5 C4:.5 C4:.5 C#4:1"), 26: "C4:1 C#4:1 C4:1 r:1" }, "drum", 0.42);
  const tri = score({ 0: "A6:1 r:3", 5: "A6:1 r:3", 16: "A6:1 r:3", 21: "A6:1 r:3", 24: "A6:1 r:3" }, "drum", 0.4);
  const parts: Part[] = [
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: -0.15, send: 0.35 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "marimbaLead", inst: "marimba", role: "melody", notes: marimbaLead, gainDb: 1, pan: 0.05, send: 0.3 },
    { id: "hornMel", inst: "brass", role: "melody", notes: hornMel, gainDb: -1, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -1, send: 0.4 },
    { id: "ostinato", inst: "marimba", role: "color", notes: ostinato, gainDb: -5, pan: 0.2, send: 0.3 },
    { id: "harp", inst: "harp", role: "color", notes: harp, gainDb: -4, pan: -0.3, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -12, opts: { cut: 1800, attack: 0.8, release: 1.6, spread: 0.7 } },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -8, pan: 0.15, send: 0.3 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -8, send: 0.4, opts: { type: "horn", bright: 0.6 } },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -8, pan: 0.25, send: 0.25 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -9 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -8, pan: 0.3, send: 0.45 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -9, send: 0.3 },
    { id: "hand", inst: "kick", role: "drum", notes: hand, gainDb: -13, pan: -0.1, send: 0.2, opts: { piece: "dum" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -12, pan: -0.25, send: 0.4 },
  ];
  return {
    title: "Pyramids to the Moon (A minor to C major, 106 bpm)", seed: 2560, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "portal", bars: 3, mood: "curious", key: "A", mode: "harmonicMinor", melody: ["hook"], dyn: [0.4, 0.45] },
      { id: "build", bars: 2, mood: "curious", key: "A", mode: "harmonicMinor", melody: ["stepwise"], dyn: [0.45, 0.5] },
      { id: "centuries", bars: 2, mood: "curious", key: "A", mode: "harmonicMinor", melody: ["arpeggio"], dyn: [0.42, 0.45] },
      { id: "alexandria", bars: 4, mood: "curious", key: "A", mode: "harmonicMinor", melody: ["stepwise"], dyn: [0.5, 0.55] },
      { id: "cleo", bars: 3, mood: "curious", key: "A", mode: "harmonicMinor", melody: ["stepwise"], dyn: [0.55, 0.62] },
      { id: "fastfwd", bars: 2, mood: "hopeful", key: "A", mode: "aeolian", melody: ["arpeggio"], dyn: [0.55, 0.75] },
      { id: "apollo", bars: 3, mood: "joy", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.8, 0.85] },
      { id: "gap", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["ostinato"], dyn: [0.55, 0.6] },
      { id: "reveal", bars: 3, mood: "hopeful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.6, 0.75] },
      { id: "finale", bars: 4, mood: "joy", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.8, 0.85], ending: "button" },
    ] },
    parts,
  };
};
