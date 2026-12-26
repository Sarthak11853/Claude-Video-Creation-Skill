// THE SCORE for "The Tree With Exploding Fruits!": a whimsical rainforest science cue at ~105.9 bpm (a beat = 17
// frames at 30 fps; the brief gives no tempo), 4/4, 19 bars under the film's ten shots. Light plucked textures (marimba,
// soft pluck, harp, celesta), a flute, a shaker, strings, warm pad, bass, triangle and timpani; no vocals; mixed well
// under the narration. G major for curiosity and discovery, E minor for the gentle caution, G major for the finish.
//
// The motif: THE POP, a quick burst up a G major arpeggio (G B D G) and a scatter back down, like a capsule splitting
// and its seeds flying: small at the start, high at the burst, and as the button at the finale.
//
//   bars  0-1   surprise  the pop on marimba over the pad, a glockenspiel glint
//   bars  2-3   tree      a curious flute over soft-pluck ripples
//   bar   4     pumpkins  a celesta "curiosity chime"
//   bars  5-6   burst     a rising marimba run into the pop, high, on G; a timpani roll into it; the shaker enters
//   bars  7-8   fly       scattering marimba quavers falling away
//   bars  9-10  speed     a bright marimba line over strings and harp
//   bars 11-12  average   a sparse celesta "data tone"
//   bars 13-14  grow      the flute rises over soft plucks and strings
//   bars 15-16  caution   a soft flute in E minor over harp
//   bars 17-18  finale    the pop returns in full; a button on G
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;                                             // a beat = 17 frames at 30 fps (~105.9 bpm)
const BAR: [string, string][] = [["G", "C"], ["G", "D"], ["C", "G"], ["Am", "D"], ["G", "Em"], ["C", "D"], ["G", "G"], ["Em", "C"], ["Am", "D"], ["G", "Bm"],
  ["C", "D"], ["G", "Em"], ["C", "D"], ["G", "C"], ["Em", "D"], ["Em", "Am"], ["Em", "B"], ["C", "D"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { G: ["G", "B", "D"], C: ["C", "E", "G"], D: ["D", "F#", "A"], Em: ["E", "G", "B"], Am: ["A", "C", "E"], Bm: ["B", "D", "F#"], B: ["B", "D#", "F#"] };
const PC: Record<string, number> = { C: 0, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const sandboxScore = (): Piece => {
  const mar = score({ 0: "G4:.25@.4 B4:.25@.4 D5:.5@.42 G5:1@.46 r:.5 E5:.5@.38 C5:.5@.36 G4:.5@.36", 1: "G4:.25@.4 B4:.25@.4 D5:.5@.42 B5:1@.46 A5:.5@.42 F#5:.5@.4 D5:1@.4",
    5: "C5:.5@.4 E5:.5@.4 G5:.5@.42 C6:.5@.44 D5:.5@.42 F#5:.5@.44 A5:.5@.46 D6:.5@.48", 6: "G5:.25@.5 B5:.25@.5 D6:.5@.52 G6:1@.54 r:.5 D6:.5@.44 B5:.5@.42 G5:.5@.4",
    7: "B5:.5@.42 G5:.5@.4 E5:.5@.4 B4:.5@.38 C5:.5@.4 E5:.5@.4 G5:1@.42", 8: "A5:.5@.42 E5:.5@.4 C5:.5@.4 A4:.5@.38 D5:.5@.4 F#5:.5@.4 A5:1@.42",
    9: "G5:1@.44 B5:1@.46 F#5:1@.44 D6:1@.48", 10: "E6:1.5@.5 D6:.5@.46 A5:1@.46 F#5:1@.44",
    17: "C5:.25@.46 E5:.25@.46 G5:.5@.48 C6:1@.5 D5:.25@.48 F#5:.25@.48 A5:.5@.5 D6:1@.52", 18: "G5:.25@.52 B5:.25@.52 D6:.5@.54 G6:1.5@.56 r:.5 G5:1@.4" }, "melody", 0.46);
  const flute = score({ 2: "E5:1.5@.36 D5:.5@.34 D5:2@.36", 3: "C5:1.5@.36 B4:.5@.34 A4:1@.36 F#4:1@.36",
    13: "G4:1@.4 B4:.5@.4 D5:.5@.42 E5:1@.42 G5:1@.44", 14: "B5:1.5@.44 G5:.5@.42 A5:1@.44 F#5:1@.42",
    15: "E5:1.5@.34 G5:.5@.32 A5:1@.34 C5:1@.32", 16: "B4:1.5@.34 E5:.5@.32 D#5:1@.34 F#5:1@.32" }, "melody", 0.42);
  const cel = score({ 4: "G5:1@.38 B5:1@.38 E5:1@.36 G5:1@.38", 11: "D5:1@.38 G5:1@.38 E5:1@.38 B4:1@.36",
    12: "E5:1@.38 C5:1@.38 D5:1@.38 F#5:1@.4" }, "melody", 0.42);
  const glock = score({ 0: "r:3 G6:1@.22", 6: "r:1 D7:.5@.2 B6:.5@.2 G6:1@.2 r:1", 18: "r:1 B6:.5@.22 D7:.5@.24 G7:1@.24 r:1" }, "color", 0.3);
  const pluck = score(each([2, 3, 5, 7, 8, 13, 14, 17], (b) => halves(b, (c) => ripple(c, 4, 0.16))), "accomp", 0.3);
  const harp = score(each([9, 10, 15, 16], (b) => halves(b, (c) => ripple(c, 3, 0.15))), "accomp", 0.32);
  const strings = score(each([9, 10, 13, 14, 17], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 13 ? 0.28 : 0.24}`)), "accomp", 0.32);
  const pad = score({ ...each([0, 1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 15, 16], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 18: "[G3 D4 B4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.36 r:.5 ${low(TONES[c][0])}:.5@.28`)),
    ...each([0, 1, 2, 3], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.26`)), 4: "G1:2@.24 E2:2@.24", 18: "G1:1@.28 r:3" }, "bass", 0.42);
  const shaker = score(each([5, 6, 7, 8, 9, 10, 13, 14, 17], () => "C4:.25 r:.25 C4:.5 C4:.25 r:.25 C4:.5 C4:.25 r:.25 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.3);
  const tri = score({ 0: "C5:1 r:3", 5: "C5:1 r:3", 9: "C5:1 r:3", 13: "C5:1 r:3", 18: "C5:1 r:3" }, "drum", 0.28);
  const timp = score({ 4: "r:2 D3:.5@.18 D3:.5@.2 D3:.5@.23 D3:.5@.26", 5: "C3:1@.3 r:3", 16: "r:2 D3:.5@.2 D3:.5@.22 D3:.5@.25 D3:.5@.28", 18: "G2:1@.3 r:3" }, "bass", 0.3);
  const parts: Part[] = [
    { id: "marimba", inst: "marimba", role: "melody", notes: mar, gainDb: 15, pan: 0.05, send: 0.25 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: 4, pan: -0.1, send: 0.28 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 4, pan: 0.15, send: 0.28 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -12, pan: 0.3, send: 0.28 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -13, pan: -0.2, send: 0.22 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -12, pan: -0.25, send: 0.28 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -14, send: 0.28 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -17, opts: { cut: 1400, attack: 0.9, release: 1.8, spread: 0.85 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -12 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -20, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -27, pan: -0.3, send: 0.28 },
    { id: "timp", inst: "timpani", role: "bass", notes: timp, gainDb: -12, send: 0.28 },
  ];
  return {
    title: "The Tree With Exploding Fruits! (G major, E minor caution, ~106 bpm)", seed: 4747, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "surprise", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["hook"], dyn: [0.4, 0.42] },
      { id: "tree", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "pumpkins", bars: 1, mood: "curious", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.34, 0.34] },
      { id: "burst", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.44, 0.52] },
      { id: "fly", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["sequence"], dyn: [0.42, 0.42] },
      { id: "speed", bars: 2, mood: "awe", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.46, 0.5] },
      { id: "average", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["sequence"], dyn: [0.36, 0.38] },
      { id: "grow", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "caution", bars: 2, mood: "wistful", key: "E", mode: "harmonicMinor", melody: ["stepwise"], dyn: [0.34, 0.36] },
      { id: "finale", bars: 2, mood: "joy", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.52, 0.5], ending: "button" },
    ] },
    parts,
  };
};
