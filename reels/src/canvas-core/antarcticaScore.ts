// THE SCORE for "Antarctica Is the World's Largest Desert!": a whimsical cinematic orchestral score. A curious
// pizzicato in A dorian over a shaker for the dunes, a bright brass-and-celesta reveal that turns to C major for
// the ice, a playful marimba for the definition, wide strings for fourteen million square kilometres, light
// brass accents for the side-by-side maps, a sparse celesta for the fifty millimetres, soft woodwinds for the
// cold air, strings building with the ice, a harp of wonder for the fresh water and a joyful finale whose
// tune is the opening pizzicato turned major.
// 1800/17 bpm (a beat = 17 frames; the brief asked for ~105), 4/4, 24 bars = the 1632-frame film.
//
//   bars  0-1   sahara    curious pizzicato, shaker, A dorian
//   bars  2-3   reveal    brass and celesta swell, F G to the ice
//   bars  4-5   define    playful marimba, C
//   bars  6-7   size      expansive strings
//   bars  8-10  compare   flute with light brass accents
//   bars 11-13  dry       sparse celesta, A minor
//   bars 14-15  cold      soft woodwind
//   bars 16-17  ice       strings building
//   bars 18-20  water     harp arpeggios, a bowed tune of wonder
//   bars 21-23  finale    joyful; the button lands on bar 23 beat 3, after the last word
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 24, BPM = 1800 / 17;
const HARM: [number, string][] = [[0, "Am"], [4, "D"], [6, "Em"], [8, "F"], [10, "G"], [12, "C"], [14, "G"],
  [16, "C"], [18, "Am"], [20, "F"], [22, "G"], [24, "F"], [28, "Am"], [30, "G"],
  [32, "C"], [34, "F"], [36, "G"], [38, "C"], [40, "Dm"], [42, "G"],
  [44, "Am"], [48, "Em"], [52, "F"], [54, "E"], [56, "Am"], [58, "F"], [60, "Dm"], [62, "E"],
  [64, "F"], [66, "G"], [68, "Am"], [70, "G"], [72, "F"], [76, "C"], [80, "Dm"], [82, "G"],
  [84, "C"], [86, "F"], [88, "G"], [90, "C"], [92, "F"], [93, "G"], [94, "C"]];
const TONES: Record<string, [string, string, string]> = { Am: ["A", "C", "E"], D: ["D", "F#", "A"], Em: ["E", "G", "B"], F: ["F", "A", "C"], G: ["G", "B", "D"], C: ["C", "E", "G"], Dm: ["D", "F", "A"], E: ["E", "G#", "B"] };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "B"].includes(r) ? o - 1 : o}`;

export const antarcticaScore = (): Piece => {
  const pizzMel = score({ 0: "A4:.5 r:.5 C5:.5 D5:.5 E5:.5 r:.5 F#5:.5 E5:.5", 1: "F#4:.5 A4:.5 D5:.5 r:.5 B4:.5 G4:.5 E4:1" }, "melody", 0.6);
  const hornMel = score({ 2: "C5:1 F5:1 D5:1 G5:1", 3: "E5:1 G5:1 B5:1.5 D6:.5" }, "melody", 0.64);
  const marimbaLead = score({
    4: "E5:.75 G5:.25 C6:.5 G5:.5 A5:.75 E5:.25 C5:1", 5: "F5:.5 A5:.5 C6:.75 A5:.25 B5:.5 G5:.5 D5:1",
    21: "C5:.5 E5:.5 F5:.5 G5:.5 A5:.5 G5:.5 F5:.5 A5:.5", 22: "G5:.5 B5:.5 D6:.5 B5:.5 C6:.75 G5:.25 E5:1", 23: "A5:.5 F5:.5 B5:.5 D6:.5 C6:1@.7 r:1",
  }, "melody", 0.62);
  const solo = score({ 6: "C5:2 A4:1 C5:1", 7: "E5:2 D5:1 B4:1", 16: "A4:1 C5:1 B4:1 D5:1", 17: "E5:1 C5:.5 E5:.5 D5:2",
    18: "A5:2 G5:1 F5:1", 19: "E5:1.5 G5:.5 C6:2", 20: "D6:1 A5:1 B5:1 D6:1" }, "melody", 0.6);
  const flute = score({ 8: "G5:.5 E5:.5 C5:1 A5:.5 F5:.5 C5:1", 9: "D5:.5 G5:.5 B5:1 C6:.5 G5:.5 E5:1", 10: "F5:1 D5:.5 A5:.5 G5:1 B4:1",
    14: "C5:1.5 B4:.5 A4:1 C5:1", 15: "D5:1.5 F5:.5 E5:2" }, "melody", 0.56);
  const celesta = score({ 11: "E6:1 r:1 C6:.5 r:1.5", 12: "B5:1 r:1 G5:.5 r:1.5", 13: "A5:1 r:1 G#5:1 r:1",
    2: "r:2 C7:.25 A6:.25 F6:.25 C6:.25 r:1", 3: "r:3 G6:.25 B6:.25 D7:.5" }, "color", 0.42);
  const glock = score({ 4: "r:3 G6:1", 8: "r:3 C7:1", 22: "r:2 G6:.5 C7:.5 E7:1", 23: "r:2 C7:1 r:1" }, "color", 0.36);
  const harp = score(each([18, 19, 20], (b) => { const a = TONES[chordAt(b * 4)], c = TONES[chordAt(b * 4 + 2)];
    return `${low(a[0], 3)}:.25 ${a[2]}3:.25 ${a[0]}4:.25 ${a[1]}4:.25 ${a[2]}4:.25 ${a[0]}5:.25 ${a[2]}4:.25 ${a[1]}4:.25 ${low(c[0], 3)}:.25 ${c[2]}3:.25 ${c[0]}4:.25 ${c[1]}4:.25 ${c[2]}4:.25 ${c[0]}5:.25 ${c[2]}4:.25 ${c[1]}4:.25`; }), "accomp", 0.44);
  const pad = score(each([0, 1, 11, 12, 13, 14, 15], (b) => { const half = (beat: number) => { const [r, t, f] = TONES[chordAt(beat)]; return `[${low(r, 3)} ${f}3 ${t}4]:2`; }; return `${half(b * 4)} ${half(b * 4 + 2)}`; }), "accomp", 0.4);
  const marimba = score(each([4, 5, 8, 9, 10, 21, 22], (b) => { const c1 = TONES[chordAt(b * 4)], c2 = TONES[chordAt(b * 4 + 2)]; return `${low(c1[0], 3)}:.5 ${c1[1]}4:.5 ${c1[2]}3:.5 ${c1[1]}4:.5 ${low(c2[0], 3)}:.5 ${c2[1]}4:.5 ${c2[2]}3:.5 ${c2[1]}4:.5`; }), "accomp", 0.46);
  const horns = score({ 2: "[C3 F3 A3]:2@.6 [D3 G3 B3]:2@.7", 3: "[E3 G3 C4]:2@.8 [D3 G3 B3]:2@.8",
    8: "[E3 G3 C4]:.5@.7 r:3.5", 9: "r:2 [E3 G3 C4]:.5@.7 r:1.5", 10: "[D3 F3 A3]:.5@.7 r:1.5 [D3 G3 B3]:.5@.7 r:1.5",
    21: "[E3 G3 C4]:2@.55 [F3 A3 C4]:2@.55", 22: "[D3 G3 B3]:2@.6 [E3 G3 C4]:2@.6", 23: "[F3 A3 C4]:1@.6 [D3 G3 B3]:1@.6 [E3 G3 C4]:1@.75 r:1" }, "accomp", 0.55);
  const strings = score({
    6: "[F2 C3 A3]:4@.5", 7: "[A2 E3 C4]:2@.55 [G2 D3 B3]:2@.55",
    16: "[F2 C3 A3]:2@.45 [G2 D3 B3]:2@.5", 17: "[A2 E3 C4]:2@.6 [G2 D3 B3]:2@.7",
    18: "[F2 C3 A3]:4@.55", 19: "[C3 G3 E4]:4@.55", 20: "[D3 A3 F4]:2@.55 [D3 G3 B3]:2@.6",
    21: "[C3 G3 E4]:2@.45 [C3 A3 F4]:2@.45", 22: "[D3 G3 B3]:2@.5 [C3 G3 E4]:2@.5", 23: "[C3 A3 F4]:1@.5 [D3 G3 B3]:1@.5 [C3 G3 E4]:1@.6 r:1",
  }, "accomp", 0.5);
  const pizz = score(each([0, 1, 4, 5, 8, 9, 10], (b) => { const [r, , f] = TONES[chordAt(b * 4)]; const [r2, , f2] = TONES[chordAt(b * 4 + 2)]; return `${low(r, 3)}:.5 r:.5 ${f}3:.25 r:.25 ${f}3:.5 ${low(r2, 3)}:.5 r:.5 ${f2}3:.25 r:.25 ${f2}3:.5`; }), "bass", 0.48);
  const bass = score({ ...each(range(0, 22), (b) => { const r1 = low(TONES[chordAt(b * 4)][0]), r2 = low(TONES[chordAt(b * 4 + 2)][0]); return `${r1}:2 ${r2}:1 ${r2}:1`; }), 23: "F2:1 G1:1 C2:1 r:1" }, "bass", 0.52);
  const timp = score({ 1: "r:2 E2:.25@.3 E2:.25@.35 E2:.25@.4 E2:.25@.45 E2:.25@.5 E2:.25@.55 E2:.25@.6 E2:.25@.65", 2: "F2:1 r:3", 4: "C2:1 r:3", 17: "r:2 D2:.25 D2:.25 D2:.25 D2:.25 G2:1", 18: "F2:1 r:3", 21: "C2:1 r:3", 23: "r:2 C2:1@.7 r:1" }, "bass", 0.56);
  const drum = score({ ...each([8, 9, 10, 21, 22], () => "C4:1 r:1 C4:.5 r:.5 C4:1"), 23: "r:2 C4:1 r:1" }, "drum", 0.46);
  const shaker = score(each([0, 1, 4, 5, 21, 22], () => "C4:.25 r:.25 C4:.5 C4:.25 r:.25 C4:.5 C4:.25 r:.25 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.32);
  const tri = score({ 2: "C4:1 r:3", 11: "C4:1 r:3", 18: "C4:1 r:3", 23: "r:2 C4:1 r:1" }, "drum", 0.3);
  const parts: Part[] = [
    { id: "pizzMel", inst: "softPluck", role: "melody", notes: pizzMel, gainDb: -2, pan: -0.15, send: 0.35 },
    { id: "hornMel", inst: "brass", role: "melody", notes: hornMel, gainDb: 0, send: 0.4, opts: { type: "horn", bright: 0.7 } },
    { id: "marimbaLead", inst: "marimba", role: "melody", notes: marimbaLead, gainDb: -1, pan: 0.05, send: 0.3 },
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -1, send: 0.4 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -1, pan: -0.1, send: 0.35 },
    { id: "celesta", inst: "celesta", role: "color", notes: celesta, gainDb: -4, pan: 0.2, send: 0.5 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -9, pan: 0.3, send: 0.5 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -6, pan: -0.2, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -12, opts: { cut: 1500, attack: 0.8, release: 1.6, spread: 0.7 } },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -9, pan: 0.15, send: 0.3 },
    { id: "horns", inst: "brass", role: "accomp", notes: horns, gainDb: -8, send: 0.4, opts: { type: "horn", bright: 0.7 } },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -8, pan: 0.25, send: 0.25 },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -9 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -8, send: 0.3 },
    { id: "drum", inst: "kick", role: "drum", notes: drum, gainDb: -13, opts: { piece: "dum" } },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -18, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: -0.25, send: 0.5 },
  ];
  return {
    title: "The Frozen Desert (A dorian to C major, 105.9 bpm)", seed: 3100, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "sahara", bars: 2, mood: "curious", key: "A", mode: "dorian", melody: ["hook"], dyn: [0.45, 0.5] },
      { id: "reveal", bars: 2, mood: "awe", key: "C", mode: "major", melody: ["arpeggio"], dyn: [0.7, 0.85] },
      { id: "define", bars: 2, mood: "playful", key: "C", mode: "major", melody: ["sequence"], dyn: [0.55, 0.6] },
      { id: "size", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.55, 0.65] },
      { id: "compare", bars: 3, mood: "playful", key: "C", mode: "major", melody: ["sequence"], dyn: [0.55, 0.6] },
      { id: "dry", bars: 3, mood: "calm", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.35, 0.4] },
      { id: "cold", bars: 2, mood: "wistful", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.4, 0.45] },
      { id: "ice", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.5, 0.7] },
      { id: "water", bars: 3, mood: "awe", key: "C", mode: "major", melody: ["arpeggio"], dyn: [0.6, 0.7] },
      { id: "finale", bars: 3, mood: "joy", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.65, 0.7], ending: "button" },
    ] },
    parts,
  };
};
