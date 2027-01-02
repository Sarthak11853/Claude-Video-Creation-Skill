// THE SCORE for "This Tiny Shrimp Makes a Bubble as Hot as the Sun!": a bright underwater science-adventure cue at
// 120 bpm (a beat = 15 frames at 30 fps), 4/4, 22 bars under the film's ten shots. Marimba and pizzicato pluck give the
// reef its bounce, woodwind carries the motif, a soft FM bell glints for the flash, strings and a pad hold the water;
// gentle pulses and one small accent at the bubble's collapse; no vocals; mixed well under the narration.
// F major, with a D minor hush while the bubble forms and collapses.
//
// The motif: SNAP, three quick pick-up notes and a leap that lands on a held top (C5 F5 G5 then C6), like a claw
// cocking and snapping. It enters on woodwind and marimba (bars 0-1), is cut short in D minor while the bubble grows
// (bars 6-7), rings out whole at the flash and the temperature (bars 10-13) and closes the finale.
//
//   bars  0-1   reef      F major, the motif on woodwind and marimba (a shrimp with a superpower)
//   bars  2-3   meet      F major, playful pizzicato (meet the pistol shrimp)
//   bars  4-5   snap      F major, a driving pulse (the claw snaps, a jet of water)
//   bars  6-7   bubble    D minor, hushed, the motif cut short (a low-pressure bubble)
//   bars  8-9   collapse  D minor, a held breath, then a low timpani (the bubble collapses, a shockwave)
//   bars 10-11  flash     F major, bell glints (a tiny flash of light)
//   bars 12-13  heat      F major, the motif whole and high, strings (at least 5,000 kelvin)
//   bars 14-15  cool      F major, light and relieved (the shrimp stays cool)
//   bars 16-17  home      F major, a steady pulse (it stuns prey, defends its home)
//   bars 18-21  finale    the motif resolved, then a soft button under the sign-off
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;
const BAR: [string, string][] = [["F", "Dm"], ["Bb", "C"], ["F", "Am"], ["Bb", "C"], ["F", "Bb"], ["Gm", "C"], ["Dm", "Bb"], ["Gm", "A"], ["Dm", "Gm"], ["Bb", "C"], ["F", "Am"],
  ["Bb", "C"], ["Dm", "Bb"], ["F", "C"], ["Bb", "F"], ["Gm", "C"], ["F", "Dm"], ["Bb", "C"], ["F", "Am"], ["Bb", "C"], ["Gm", "C"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { F: ["F", "A", "C"], Bb: ["Bb", "D", "F"], C: ["C", "E", "G"], Dm: ["D", "F", "A"], Gm: ["G", "Bb", "D"], Am: ["A", "C", "E"], A: ["A", "C#", "E"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "Bb"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const bounce = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v * 0.8} ${b2}:.5@${v} ${d}:.5@${v * 0.8}`; };
const tick = (c: string, o: number, v: number) => { const [a, , d] = voice(c, o); return `${a}:.5@${v} r:.5 ${d}:.25@${v * 0.8} r:.75`; };

export const pshrimpScore = (): Piece => {
  const wood = score({
    0: "r:1 C5:.25@.3 F5:.25@.3 G5:.5@.32 C6:2@.34", 1: "Bb5:1@.3 A5:1@.3 G5:2@.28",
    2: "A5:.5@.28 G5:.5@.28 F5:1@.28 C5:2@.26", 3: "D5:1@.28 E5:1@.28 G5:2@.28",
    6: "r:1 A4:.25@.24 D5:.25@.24 E5:.5@.24 r:2", 7: "r:1 G4:.25@.22 Bb4:.25@.22 C#5:1.5@.22 r:1",
    10: "r:1 C5:.25@.3 F5:.25@.3 G5:.5@.3 C6:2@.3", 11: "D6:2@.28 C6:1@.26 A5:1@.26",
    12: "r:1 D5:.25@.44 F5:.25@.44 A5:.5@.46 D6:2@.48", 13: "C6:2@.46 G5:1@.42 E5:1@.42",
    14: "F5:1@.32 A5:.5@.3 C6:.5@.3 Bb5:2@.3", 15: "G5:1@.3 Bb5:1@.3 E5:2@.28",
    18: "r:1 C5:.25@.32 F5:.25@.32 G5:.5@.33 C6:2@.34", 19: "D6:1@.32 C6:1@.3 A5:2@.3", 20: "Bb5:2@.28 G5:2@.26", 21: "F5:2@.26 r:2",
  }, "melody", 0.42);
  const marimba = score({ ...each([0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19], (b) => halves(b, (c) => bounce(c, 4, b >= 18 ? 0.16 : 0.2))), 21: "F4:.5@.22 C5:.5@.2 F5:1@.24 r:2" }, "accomp", 0.3);
  const pluck = score(each([2, 3, 4, 5, 16, 17], (b) => halves(b, (c) => tick(c, 3, 0.18))), "accomp", 0.28);
  const bell = score({ 10: "r:2 C7:.5@.22 A6:1.5@.2", 11: "r:2 F7:.5@.2 C7:1.5@.2", 12: "r:2 D7:.5@.22 A6:1.5@.22", 13: "r:2 G7:.5@.2 E7:1.5@.2", 21: "r:2 C7:.5@.2 F7:1.5@.22" }, "color", 0.3);
  const glock = score({ 0: "r:3 C7:1@.14", 14: "r:2 A6:1@.14 C7:1@.14", 18: "r:3 F7:1@.14" }, "color", 0.26);
  const harp = score(each([6, 7, 8, 9, 12, 13], (b) => halves(b, (c) => { const [a, b2, d] = voice(c, 4); return `${a}:.5@.13 ${b2}:.5@.13 ${d}:.5@.13 ${b2}:.5@.13`; })), "accomp", 0.3);
  const strings = score(each([6, 7, 8, 12, 13], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b === 12 || b === 13 ? 0.34 : 0.2}`)), "accomp", 0.32);
  const pad = score({ ...each(Array.from({ length: 20 }, (_, i) => i + 1), (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 0: "[F3 C4 A4]:4@.14", 21: "[F3 C4 A4]:2 r:2" }, "accomp", 0.24);
  const bass = score({ ...each([2, 3, 4, 5, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([0, 1, 6, 7, 8, 9], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 21: "F2:1@.3 r:3" }, "bass", 0.42);
  const timp = score({ 9: "D2:1@.3 r:3", 12: "D2:1@.3 r:3" }, "drum", 0.3);
  const shaker = score(each([4, 5, 12, 13, 14, 15, 16, 17, 18], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.22);
  const tri = score({ 0: "C5:1 r:3", 10: "C5:1 r:3", 14: "C5:1 r:3", 18: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "wood", inst: "woodwind", role: "melody", notes: wood, gainDb: -6, pan: -0.1, send: 0.36 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -11, pan: 0.2, send: 0.28 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -15, pan: -0.25, send: 0.26 },
    { id: "bell", inst: "fmBell", role: "color", notes: bell, gainDb: -14, pan: 0.3, send: 0.5 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -12, pan: 0.3, send: 0.5 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -13, pan: -0.25, send: 0.36 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.34 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -21, opts: { cut: 1300, attack: 1.2, release: 2, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -16 },
    { id: "timp", inst: "timpani", role: "drum", notes: timp, gainDb: -21 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -32, pan: -0.3, send: 0.3 },
  ];
  return {
    title: "This Tiny Shrimp Makes a Bubble as Hot as the Sun! (F major, 120 bpm)", seed: 6161, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "reef", bars: 2, mood: "curious", key: "F", mode: "major", melody: ["hook"], dyn: [0.26, 0.3] },
      { id: "meet", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.3, 0.32] },
      { id: "snap", bars: 2, mood: "drive", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.32, 0.34] },
      { id: "bubble", bars: 2, mood: "tension", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.26, 0.28] },
      { id: "collapse", bars: 2, mood: "tension", key: "D", mode: "aeolian", melody: ["stepwise"], dyn: [0.28, 0.3] },
      { id: "flash", bars: 2, mood: "awe", key: "F", mode: "major", melody: ["hook"], dyn: [0.36, 0.4] },
      { id: "heat", bars: 2, mood: "awe", key: "F", mode: "major", melody: ["hook"], dyn: [0.46, 0.48] },
      { id: "cool", bars: 2, mood: "playful", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.34, 0.34] },
      { id: "home", bars: 2, mood: "drive", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.36] },
      { id: "finale", bars: 4, mood: "joy", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.42, 0.36], ending: "button" },
    ] },
    parts,
  };
};
