// THE SCORE for "Could Venus Have Metallic Snow?!": a warm, mysterious planetary-science cue at 120 bpm (a beat = 15
// frames at 30 fps), 4/4, 22 bars under the film's ten shots. A solo bowed line carries the mystery, an FM bell pings
// like radar, harp and celesta glint for the frost, a soft choir and pad hold the thick golden air, timpani rolls under
// the descent, strings and a light pulse lift the payoff; no vocals; mixed well under the narration. From a hushed
// D minor to an open F major.
//
// The motif: FROST, a slow rise and a glinting settle (A4 D5 E5 F5, then C6 A5), like vapour climbing a mountain and
// settling on its peak. It enters alone on the bowed solo (bars 0-1), pings as a radar figure (bars 2-5), climbs with the
// rising gases (bars 8-9), returns whole in F major at the payoff (bars 10-13) and closes the finale.
//
//   bars  0-1   question  D minor, the motif on the bowed solo (mountain peaks coated in metal frost?)
//   bars  2-3   venus     D minor, timpani swell and choir (thick clouds, a scorching surface)
//   bars  4-5   radar     D minor, FM-bell pings (radar maps of the highlands)
//   bars  6-7   bright    F major, harp ripples (radar-bright mountaintops)
//   bars  8-9   cooler    D minor, a slow climb (slightly cooler peaks)
//   bars 10-11  idea      F major, the motif rises whole, celesta (gases rise and condense)
//   bars 12-13  minerals  F major, strings (two possible ingredients)
//   bars 14-15  earth     Bb lydian colour, calm (mineral frost, not frozen water)
//   bars 16-17  mystery   D minor, sparse, an unresolved bell (nobody has confirmed it)
//   bars 18-21  finale    the motif resolved in F major, warm strings, then a soft button under the sign-off
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;
const BAR: [string, string][] = [["Dm", "Gm"], ["Dm", "C"], ["Dm", "Bb"], ["Am", "Dm"], ["Dm", "G"], ["Bb", "C"], ["F", "C"], ["Bb", "F"], ["Dm", "Am"], ["Bb", "C"],
  ["F", "C"], ["Dm", "Bb"], ["F", "Am"], ["Bb", "C"], ["Bb", "F"], ["Gm", "C"], ["Dm", "G"], ["Bb", "A"], ["F", "C"], ["Dm", "Bb"], ["Gm", "C"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { F: ["F", "A", "C"], C: ["C", "E", "G"], Dm: ["D", "F", "A"], G: ["G", "B", "D"], Bb: ["Bb", "D", "F"], Am: ["A", "C", "E"], Gm: ["G", "Bb", "D"], A: ["A", "C#", "E"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "B", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };
const pulse = (c: string, o: number, v: number) => { const [a, , d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v * 0.6} ${a}:.5@${v * 0.8} ${d}:.5@${v * 0.6}`; };

export const vfrostScore = (): Piece => {
  const solo = score({
    0: "r:1 A4:1@.28 D5:1@.3 E5:1@.3", 1: "F5:2@.32 C6:.5@.3 A5:1.5@.3",
    2: "G5:2@.26 F5:1@.26 E5:1@.24", 3: "D5:3@.26 r:1",
    8: "A4:1@.28 D5:1@.3 E5:1@.3 F5:1@.32", 9: "G5:1@.32 A5:1@.32 C6:2@.34",
    10: "A4:.5@.42 D5:.5@.42 E5:.5@.44 F5:1.5@.46 C6:1@.46", 11: "A5:2@.44 G5:1@.4 F5:1@.4",
    12: "C5:.5@.4 F5:.5@.4 G5:.5@.42 A5:1.5@.44 C6:1@.44", 13: "D6:1@.42 C6:1@.4 A5:2@.4",
    14: "F5:2@.3 E5:1@.28 D5:1@.28", 15: "D5:2@.28 C5:2@.26", 16: "A4:2@.24 D5:2@.24", 17: "E5:3@.26 r:1",
    18: "A4:.5@.36 D5:.5@.38 E5:.5@.4 F5:1.5@.42 C6:1@.42", 19: "A5:2@.38 G5:1@.36 F5:1@.34", 20: "G5:2@.32 E5:2@.3", 21: "F5:2@.3 r:2",
  }, "melody", 0.42);
  const cel = score({ 1: "r:2 C7:.5@.2 A6:1.5@.2", 6: "r:2 F6:.5@.2 A6:.5@.2 C7:1@.22", 7: "r:2 D7:.5@.2 F7:.5@.2 A7:1@.22",
    10: "r:2 F6:.5@.26 A6:.5@.26 C7:1@.28", 11: "r:2 A6:.5@.26 C7:.5@.26 F7:1@.28", 13: "r:2 C7:.5@.24 F7:1.5@.26", 21: "r:2 A6:.5@.2 C7:.5@.2 F7:1@.22" }, "melody", 0.34);
  const bell = score({ 4: "A5:1@.28 r:1 A5:.5@.22 r:1.5", 5: "D6:1@.26 r:1 C6:.5@.2 r:1.5", 17: "r:2 A5:2@.22" }, "color", 0.32);
  const harp = score(each([6, 7, 10, 11, 12, 18, 19, 20], (b) => halves(b, (c) => ripple(c, 4, 0.14))), "accomp", 0.32);
  const pluck = score(each([8, 9, 12, 13, 18, 19, 20], (b) => halves(b, (c) => pulse(c, 3, 0.16))), "accomp", 0.3);
  const strings = score(each([2, 3, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 10 && b <= 13 ? 0.34 : 0.2}`)), "accomp", 0.32);
  const choir = score(each([0, 1, 2, 3, 14, 15, 16, 17], (b) => halves(b, (c) => `[${voice(c, 4).join(" ")}]:2@.18`)), "accomp", 0.24);
  const pad = score({ ...each(Array.from({ length: 21 }, (_, i) => i), (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[F3 C4 A4]:2 r:2" }, "accomp", 0.24);
  const bass = score({ ...each([8, 9, 10, 11, 12, 13, 18, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([0, 1, 2, 3, 4, 5, 6, 7, 14, 15, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 21: "F1:1@.3 r:3" }, "bass", 0.42);
  const timp = score({ 2: "D2:1@.3 r:1 D2:.5@.24 D2:.5@.26 A1:1@.3", 3: "D2:2@.32 r:2", 10: "F2:1@.3 r:3", 18: "F2:1@.3 r:3" }, "drum", 0.3);
  const ticks = score(each([10, 11, 12, 13, 18, 19, 20], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.22);
  const tri = score({ 6: "C5:1 r:3", 10: "C5:1 r:3", 18: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "solo", inst: "bowedSolo", role: "melody", notes: solo, gainDb: -12, pan: -0.1, send: 0.36 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 3, pan: 0.2, send: 0.36 },
    { id: "bell", inst: "fmBell", role: "color", notes: bell, gainDb: -16, pan: 0.3, send: 0.4 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -14, pan: -0.25, send: 0.34 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -15, pan: 0.25, send: 0.28 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.32 },
    { id: "choir", inst: "choir", role: "accomp", notes: choir, gainDb: -22, send: 0.4 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -21, opts: { cut: 1300, attack: 1.4, release: 2.2, spread: 0.95 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -16 },
    { id: "timp", inst: "timpani", role: "drum", notes: timp, gainDb: -20 },
    { id: "ticks", inst: "hat", role: "drum", notes: ticks, gainDb: -26, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -32, pan: -0.3, send: 0.3 },
  ];
  return {
    title: "Could Venus Have Metallic Snow?! (D minor to F major, 120 bpm)", seed: 5858, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "question", bars: 2, mood: "eerie", key: "D", mode: "aeolian", melody: ["hook"], dyn: [0.24, 0.28] },
      { id: "venus", bars: 2, mood: "awe", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.34] },
      { id: "radar", bars: 2, mood: "curious", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.3, 0.32] },
      { id: "bright", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["arpeggio"], dyn: [0.32, 0.34] },
      { id: "cooler", bars: 2, mood: "tension", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.4] },
      { id: "idea", bars: 2, mood: "awe", key: "F", mode: "major", melody: ["hook"], dyn: [0.46, 0.48] },
      { id: "minerals", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["hook"], dyn: [0.46, 0.44] },
      { id: "earth", bars: 2, mood: "calm", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.32, 0.3] },
      { id: "mystery", bars: 2, mood: "wistful", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.26, 0.26] },
      { id: "finale", bars: 4, mood: "hopeful", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.42, 0.36], ending: "button" },
    ] },
    parts,
  };
};
