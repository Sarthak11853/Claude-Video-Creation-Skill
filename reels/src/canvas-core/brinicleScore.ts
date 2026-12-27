// THE SCORE for "The Icicle That Grows Underwater!": an atmospheric polar discovery cue at 120 bpm (a beat = 15 frames
// at 30 fps; the brief gives no tempo), 4/4, 22 bars under the film's ten shots. Airy, glassy textures (FM bell,
// celesta, harp, soft pluck), a cello, strings, a breathy choir pad, warm pad, bass, light ticks and a triangle for
// restrained accents; no vocals (the "choir" is a wordless synthetic pad); mixed well under the narration.
// D dorian for the mystery and the process, F major for the reveal ("it's hollow") and the finish.
//
// The motif: THE DRIP, a falling line (A G E D) that sinks like the brine, answered by a rising crystal glint (D F A D)
// like ice forming around it. At the start it is a question, during the growth it walks down bar by bar, and at the
// finale it rises in F major and ends on a held note.
//
//   bars  0-1   surprise  the drip on FM bell over the pad, a celesta glint
//   bars  2-4   meet      the cello under a harp shimmer
//   bars  5-6   freeze    soft plucks crystallising, celesta answers
//   bars  7-8   dense     the bell, lower and slower; the strings enter
//   bars  9-10  sink      the drip walks down on the cello; light ticks begin
//   bars 11-12  chill     a glittering celesta line over harp
//   bars 13-14  grow      the bell climbs as the tube lengthens; triangle on the downbeat
//   bars 15-16  hollow    F major: the reveal, the crystal glint high on celesta
//   bars 17-18  scale     a wide, slow bell answer over strings
//   bars 19-21  finale    the drip rises in F major; a held button
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;                                                   // a beat = 15 frames at 30 fps
const BAR: [string, string][] = [["Dm", "Dm"], ["G", "Dm"], ["F", "C"], ["G", "Am"], ["Dm", "C"], ["Am", "Em"], ["F", "G"], ["Dm", "Am"], ["Em", "G"], ["Dm", "C"],
  ["Am", "Dm"], ["Dm", "G"], ["Am", "Dm"], ["Dm", "Em"], ["F", "G"], ["F", "C"], ["Bb", "C"], ["Dm", "Am"], ["Bb", "C"], ["F", "C"], ["Dm", "Bb"], ["F", "F"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { F: ["F", "A", "C"], Bb: ["Bb", "D", "F"], C: ["C", "E", "G"], Dm: ["D", "F", "A"], G: ["G", "B", "D"], Am: ["A", "C", "E"], Em: ["E", "G", "B"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "Bb", "B", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const brinicleScore = (): Piece => {
  const bell = score({ 0: "A5:1@.3 G5:1@.3 E5:1@.31 D5:1@.3", 1: "B5:1.5@.3 A5:.5@.28 F5:1@.3 D5:1@.28",
    7: "A4:1.5@.36 G4:.5@.34 E4:1@.36 D4:1@.34", 8: "E4:1.5@.36 G4:.5@.36 B4:1@.38 D5:1@.38",
    13: "D5:1@.4 F5:1@.42 E5:1@.42 G5:1@.44", 14: "F5:1@.44 A5:1@.46 G5:1@.46 B5:1@.48",
    17: "F5:2@.4 E5:1@.38 C5:1@.38", 18: "D5:2@.4 C5:1@.4 E5:1@.42",
    19: "C5:.5@.48 F5:.5@.48 A5:.5@.5 C6:1.5@.52 A5:.5@.46 G5:.5@.44", 20: "F5:1@.48 A5:.5@.48 D6:.5@.5 C6:1@.5 F5:1@.46", 21: "A5:.5@.5 C6:.5@.52 F6:1@.54 r:2" }, "melody", 0.44);
  const cello = score({ 2: "F3:2@.36 E3:1@.36 C3:1@.34", 3: "D3:2@.36 B2:1@.34 C3:1@.36", 4: "D3:2@.38 E3:1@.36 G3:1@.36",
    9: "A3:1@.38 G3:1@.38 F3:1@.38 E3:1@.36", 10: "D3:1@.38 C3:1@.36 A2:1@.36 D3:1@.38" }, "melody", 0.4);
  const cel = score({ 0: "r:3 D6:.25@.2 F6:.25@.2 A6:.5@.22", 5: "r:2 E6:.5@.3 C6:.5@.3 A5:1@.3", 6: "r:2 A5:.5@.3 C6:.5@.3 D6:1@.32",
    11: "D6:.5@.36 A5:.5@.34 F5:.5@.34 A5:.5@.36 D6:.5@.36 B5:.5@.34 G5:.5@.34 B5:.5@.36", 12: "E6:.5@.36 C6:.5@.34 A5:.5@.34 C6:.5@.36 D6:1@.38 F6:1@.36",
    15: "F5:.5@.44 A5:.5@.44 C6:.5@.46 F6:1.5@.48 E6:.5@.42 C6:.5@.4", 16: "D6:.5@.42 F6:.5@.42 Bb6:1@.44 C6:.5@.42 E6:.5@.42 G6:1@.44" }, "melody", 0.4);
  const glock = score({ 1: "r:3 D7:1@.18", 15: "r:1 A6:.5@.2 C7:.5@.2 F7:1@.22 r:1", 21: "r:1 C7:.5@.22 F7:.5@.24 A7:1@.24 r:1" }, "color", 0.3);
  const pluck = score(each([5, 6, 9, 10, 13, 14, 19, 20], (b) => halves(b, (c) => ripple(c, 4, 0.15))), "accomp", 0.3);
  const harp = score(each([2, 3, 4, 11, 12, 15, 16, 17, 18], (b) => halves(b, (c) => ripple(c, 3, 0.14))), "accomp", 0.32);
  const strings = score(each([7, 8, 9, 10, 15, 16, 17, 18, 19, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 19 ? 0.28 : 0.24}`)), "accomp", 0.32);
  const choir = score(each([0, 1, 5, 6, 11, 12, 17, 18], (b) => halves(b, (c) => `[${voice(c, 4).join(" ")}]:2@.22`)), "accomp", 0.24);
  const pad = score({ ...each([0, 1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 19, 20], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[F3 C4 A4]:2 r:2" }, "accomp", 0.26);
  const bass = score({ ...each([9, 10, 11, 12, 13, 14, 15, 16, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.36 r:.5 ${low(TONES[c][0])}:.5@.28`)),
    ...each([0, 1, 2, 3, 4, 5, 6, 7, 8, 17, 18], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.26`)), 21: "F2:1@.28 r:3" }, "bass", 0.42);
  const ticks = score(each([9, 10, 11, 12, 13, 14, 15, 16, 19, 20], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.28);
  const tri = score({ 0: "C5:1 r:3", 9: "C5:1 r:3", 13: "C5:1 r:3", 15: "C5:1 r:3", 21: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "bell", inst: "fmBell", role: "melody", notes: bell, gainDb: 0, pan: 0.1, send: 0.4 },
    { id: "cello", inst: "bowedSolo", role: "melody", notes: cello, gainDb: -7, pan: -0.05, send: 0.4, opts: { cello: true } },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 5, pan: 0.2, send: 0.35 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -13, pan: 0.3, send: 0.4 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -14, pan: -0.2, send: 0.3 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -12, pan: -0.25, send: 0.35 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -15, send: 0.35 },
    { id: "choir", inst: "choir", role: "accomp", notes: choir, gainDb: -18, send: 0.5 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -18, opts: { cut: 1200, attack: 1.0, release: 2.0, spread: 0.9 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -12 },
    { id: "ticks", inst: "hat", role: "drum", notes: ticks, gainDb: -22, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -27, pan: -0.3, send: 0.35 },
  ];
  return {
    title: "The Icicle That Grows Underwater! (D dorian, F major reveal, 120 bpm)", seed: 4949, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "surprise", bars: 2, mood: "curious", key: "D", mode: "dorian", melody: ["hook"], dyn: [0.3, 0.32] },
      { id: "meet", bars: 3, mood: "curious", key: "D", mode: "dorian", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "freeze", bars: 2, mood: "curious", key: "D", mode: "dorian", melody: ["arpeggio"], dyn: [0.34, 0.36] },
      { id: "dense", bars: 2, mood: "curious", key: "D", mode: "dorian", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "sink", bars: 2, mood: "curious", key: "D", mode: "dorian", melody: ["sequence"], dyn: [0.38, 0.4] },
      { id: "chill", bars: 2, mood: "curious", key: "D", mode: "dorian", melody: ["arpeggio"], dyn: [0.38, 0.4] },
      { id: "grow", bars: 2, mood: "hopeful", key: "D", mode: "dorian", melody: ["sequence"], dyn: [0.42, 0.46] },
      { id: "hollow", bars: 2, mood: "awe", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.46, 0.48] },
      { id: "scale", bars: 2, mood: "awe", key: "F", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.42] },
      { id: "finale", bars: 3, mood: "joy", key: "F", mode: "major", melody: ["themeTransformation"], dyn: [0.5, 0.48], ending: "button" },
    ] },
    parts,
  };
};
