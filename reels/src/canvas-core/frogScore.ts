// THE SCORE for "The Frog That Becomes Almost Invisible!": a delicate rainforest science cue at 120 bpm (a beat = 15
// frames at 30 fps; the brief gives no tempo), 4/4, 22 bars under the film's ten shots. Plucked, airy textures (celesta,
// harp, soft pluck, marimba), a flute, a shaker, strings, warm pad, bass and triangle; no vocals; mixed well under the
// narration. F major for curiosity and discovery, D minor for "the blood problem", F major again for the finish.
//
// The motif: THE CLEARING, a rising F major arpeggio (F A C) that lifts to a held high F and thins out as it goes,
// like a frog turning clear: shy at the start, bright at the reveal, and as the button at the finale.
//
//   bars  0-1   surprise  the clearing on celesta over the pad, a glockenspiel glint
//   bars  2-3   meet      a curious marimba line over soft-pluck ripples
//   bars  4-5   hide      a hushed flute over harp
//   bars  6-7   problem   D minor: a low marimba question over strings, the shaker enters
//   bars  8-9   reveal    the clearing high on marimba, a triangle on the downbeat
//   bars 10-12  clearer   a shimmering celesta line over harp and strings
//   bars 13-14  storage   a soft marimba "data pulse" of repeated notes
//   bars 15-16  wake      the flute rises over soft plucks
//   bars 17-18  camo      a quiet celesta answer over the pad
//   bars 19-21  finale    the clearing returns in full; a button on F
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;                                                   // a beat = 15 frames at 30 fps
const BAR: [string, string][] = [["F", "Bb"], ["F", "C"], ["Dm", "Bb"], ["Gm", "C"], ["F", "Am"], ["Bb", "C"], ["Dm", "Gm"], ["Dm", "A"], ["Bb", "C"], ["F", "F"],
  ["Dm", "Bb"], ["F", "C"], ["Bb", "C"], ["Am", "Dm"], ["Gm", "C"], ["F", "Bb"], ["Gm", "C"], ["Dm", "Bb"], ["Gm", "C"], ["Bb", "C"], ["F", "Dm"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { F: ["F", "A", "C"], Bb: ["Bb", "D", "F"], C: ["C", "E", "G"], Dm: ["D", "F", "A"], Gm: ["G", "Bb", "D"], Am: ["A", "C", "E"], A: ["A", "C#", "E"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "B", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const frogScore = (): Piece => {
  const cel = score({ 0: "F5:.5@.4 A5:.5@.4 C6:.5@.42 F6:1.5@.44 D6:.5@.36 Bb5:.5@.34", 1: "F5:.5@.4 A5:.5@.4 C6:.5@.42 A6:1@.44 G6:.5@.4 E6:.5@.38 C6:.5@.38",
    10: "A5:1@.42 D6:.5@.42 F6:.5@.44 Bb5:1@.42 D6:1@.42", 11: "C6:1.5@.44 A5:.5@.42 G5:1@.42 E5:1@.4", 12: "F5:1@.42 Bb5:1@.42 C6:1@.44 E6:1@.44",
    17: "D5:1.5@.36 F5:.5@.36 Bb4:2@.36", 18: "G5:1.5@.36 Bb5:.5@.36 C5:1@.36 E5:1@.36" }, "melody", 0.42);
  const mar = score({ 2: "D5:1@.4 F5:.5@.4 A5:.5@.42 Bb5:1@.42 F5:1@.4", 3: "G5:1@.42 Bb5:.5@.42 D6:.5@.44 C6:1@.42 G5:1@.4",
    6: "D4:1@.4 F4:.5@.4 A4:.5@.42 Bb4:1@.42 G4:1@.4", 7: "F4:1@.42 A4:.5@.42 D5:.5@.44 C#5:2@.44",
    8: "D5:.5@.44 F5:.5@.44 Bb5:.5@.46 D6:.5@.46 E5:.5@.46 G5:.5@.48 C6:.5@.48 E6:.5@.5", 9: "F5:.5@.5 A5:.5@.5 C6:.5@.52 F6:1.5@.54 C6:.5@.44 A5:.5@.42",
    13: "E5:.5@.38 E5:.5@.36 A5:.5@.38 E5:.5@.36 F5:.5@.38 F5:.5@.36 A5:.5@.38 F5:.5@.36", 14: "D5:.5@.38 D5:.5@.36 G5:.5@.38 D5:.5@.36 E5:.5@.38 E5:.5@.36 G5:1@.38",
    19: "Bb4:.5@.46 D5:.5@.46 F5:.5@.48 Bb5:.5@.48 C5:.5@.48 E5:.5@.5 G5:.5@.5 C6:.5@.52", 20: "F5:.5@.52 A5:.5@.52 C6:.5@.54 F6:1.5@.56 D6:.5@.48 A5:.5@.46",
    21: "F5:.25@.5 A5:.25@.5 C6:.5@.52 F6:1@.54 r:2" }, "melody", 0.46);
  const flute = score({ 4: "C5:1.5@.34 A4:.5@.32 C5:1@.34 E5:1@.34", 5: "D5:1.5@.34 F5:.5@.32 E5:2@.34",
    15: "F4:1@.4 A4:.5@.4 C5:.5@.42 D5:1@.42 F5:1@.44", 16: "G5:1.5@.44 F5:.5@.42 E5:1@.44 G5:1@.42" }, "melody", 0.42);
  const glock = score({ 0: "r:3 F6:1@.22", 9: "r:1 C7:.5@.2 A6:.5@.2 F6:1@.2 r:1", 21: "r:1 A6:.5@.22 C7:.5@.24 F7:1@.24 r:1" }, "color", 0.3);
  const pluck = score(each([2, 3, 8, 13, 14, 15, 16, 19, 20], (b) => halves(b, (c) => ripple(c, 4, 0.16))), "accomp", 0.3);
  const harp = score(each([4, 5, 10, 11, 12, 17, 18], (b) => halves(b, (c) => ripple(c, 3, 0.15))), "accomp", 0.32);
  const strings = score(each([6, 7, 10, 11, 12, 19, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 19 ? 0.28 : 0.24}`)), "accomp", 0.32);
  const pad = score({ ...each([0, 1, 2, 3, 4, 5, 8, 9, 13, 14, 15, 16, 17, 18], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[F3 C4 A4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.36 r:.5 ${low(TONES[c][0])}:.5@.28`)),
    ...each([0, 1, 2, 3, 4, 5, 17, 18], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.26`)), 21: "F2:1@.28 r:3" }, "bass", 0.42);
  const shaker = score(each([6, 7, 8, 9, 10, 11, 12, 15, 16, 19, 20], () => "C4:.25 r:.25 C4:.5 C4:.25 r:.25 C4:.5 C4:.25 r:.25 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.3);
  const tri = score({ 0: "C5:1 r:3", 8: "C5:1 r:3", 10: "C5:1 r:3", 15: "C5:1 r:3", 21: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 6, pan: 0.15, send: 0.28 },
    { id: "marimba", inst: "marimba", role: "melody", notes: mar, gainDb: 15, pan: 0.05, send: 0.25 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: 4, pan: -0.1, send: 0.28 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -12, pan: 0.3, send: 0.28 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -13, pan: -0.2, send: 0.22 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -12, pan: -0.25, send: 0.28 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -14, send: 0.28 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -17, opts: { cut: 1400, attack: 0.9, release: 1.8, spread: 0.85 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -12 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -20, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -27, pan: -0.3, send: 0.28 },
  ];
  return {
    title: "The Frog That Becomes Almost Invisible! (F major, D minor problem, 120 bpm)", seed: 4848, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "surprise", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["hook"], dyn: [0.4, 0.42] },
      { id: "meet", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["arpeggio"], dyn: [0.38, 0.4] },
      { id: "hide", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.34, 0.34] },
      { id: "problem", bars: 2, mood: "curious", key: "D", mode: "harmonicMinor", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "reveal", bars: 2, mood: "triumph", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.46, 0.52] },
      { id: "clearer", bars: 3, mood: "awe", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.44, 0.46] },
      { id: "storage", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["sequence"], dyn: [0.36, 0.38] },
      { id: "wake", bars: 2, mood: "hopeful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.42, 0.44] },
      { id: "camo", bars: 2, mood: "wistful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.34, 0.36] },
      { id: "finale", bars: 3, mood: "joy", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.52, 0.5], ending: "button" },
    ] },
    parts,
  };
};
