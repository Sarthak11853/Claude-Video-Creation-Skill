// THE SCORE for "The Frog That Survives Being Frozen!": a whimsical orchestral piece, 1800/17 bpm (about 105.9: a beat
// = 17 frames exactly; the brief asks ~100), 4/4, 19 bars cut to the film's ten shots. Celesta, pizzicato strings,
// cello, flute and light percussion as the brief asks, with held strings, a soft pad, a marimba for the sugar and a
// glockenspiel for the ice. No vocals, no heavy beats, nothing scary. A minor mystery -> a playful autumn in C ->
// winter suspense (A minor) -> a hush when the heart stops -> a hopeful thaw on the cello -> a bright C major spring.
//
// The motif: THE SNOWFLAKE, a falling figure that settles and lifts (E C A · B C), in minor in the frost; spring turns
// it major (G E C · D E G) and the finale sings it high.
//
//   bars  0-1   mystery     celesta snowflakes over a cold pad
//   bars  2-3   autumn      pizzicato bounces, the flute plays the motif in C major
//   bars  4-5   winter      soft descending strings
//   bars  6-7   ice         celesta and glockenspiel glints, a thin pad
//   bars  8-9   glucose     a curious marimba, pizzicato
//   bar  10     stop        almost nothing: a held pad and one celesta note
//   bars 11-12  months      a steady, gentle pizzicato pulse, the motif on the celesta
//   bars 13-14  thaw        the cello swells with the motif in major
//   bars 15-16  hop         the flute bright over pizzicato and a light shaker
//   bars 17-18  finale      full and joyful, a button on bar 18
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 19;
const BPM = 1800 / 17;
const BAR: [string, string][] = [["Am", "F"], ["Dm", "E"], ["C", "G"], ["Am", "G"], ["Am", "F"], ["Dm", "E"], ["Am", "Em"], ["F", "E"], ["F", "C"], ["Dm", "G"],
  ["Am", "Am"], ["Am", "F"], ["C", "G"], ["F", "C"], ["Dm", "G"], ["C", "G"], ["Am", "G"], ["C", "F"], ["C", "C"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { Am: ["A", "C", "E"], F: ["F", "A", "C"], Dm: ["D", "F", "A"], E: ["E", "G#", "B"], C: ["C", "E", "G"], G: ["G", "B", "D"], Em: ["E", "G", "B"] };
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, "G#": 8, A: 9, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G#"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };

export const frogScore = (): Piece => {
  const celesta = score({ 0: "E6:.5@.36 C6:.5@.36 A5:1@.36 B5:.5@.34 C6:1.5@.34", 1: "D6:.5@.34 A5:.5@.34 F5:1@.34 E5:.5@.32 G#5:1.5@.32",
    6: "E6:.5 r:.5 B5:.5 r:.5 G5:.5 r:.5 E6:1", 7: "C6:.5 r:.5 A5:.5 r:.5 B5:1 G#5:1",
    10: "A5:2@.32 E6:2@.34",
    11: "E6:.5@.34 C6:.5@.34 A5:1@.34 B5:.5@.32 C6:1.5@.32", 12: "E6:.5@.32 C6:.5@.32 G5:1@.32 D6:2@.3" }, "melody", 0.42);
  const flute = score({ 2: "G5:.5@.4 E5:.5@.4 C5:1@.4 D5:.5@.4 E5:.5@.4 G5:1@.42", 3: "A5:.5@.4 E5:.5@.4 C5:1@.4 B4:2@.38",
    4: "E5:1.5@.32 D5:.5@.32 C5:1@.32 A4:1@.3", 5: "F5:1@.3 D5:1@.3 B4:2@.3",
    8: "C5:.5@.4 D5:.5@.4 E5:1@.4 A5:.5@.4 G5:.5@.4 E5:1@.4", 9: "F5:.5@.4 E5:.5@.4 D5:1@.4 B4:1@.4 D5:1@.4",
    15: "G5:.5@.42 E5:.5@.42 C5:1@.42 D5:.5@.42 E5:.5@.42 G5:1@.44", 16: "A5:.5@.42 C6:.5@.42 A5:1@.42 B5:1@.42 D6:1@.42",
    17: "G6:.5@.56 E6:.5@.56 C6:1@.56 D6:.5@.56 E6:.5@.56 A6:1@.58", 18: "G6:1@.28 E6:.5@.24 D6:.5@.22 C6:1@.2 r:1" }, "melody", 0.46);
  const cello = score({ 13: "C3:.5@.36 E3:.5@.38 G3:1@.4 A3:1@.42 G3:1@.42", 14: "F3:1@.44 E3:.5@.44 D3:.5@.42 B2:2@.44",
    17: "C3:2@.4 F3:2@.4", 18: "C3:1@.26 r:3" }, "melody", 0.46);
  const marimba = score({ ...each([8, 9], (b) => halves(b, (c) => ripple(c, 3, 0.24))), 17: halves(17, (c) => ripple(c, 5, 0.32)), 18: "C5:.5@.2 E5:.5@.2 G5:.5@.18 C6:.5@.18 r:2" }, "accomp", 0.38);
  const pizz = score(each([2, 3, 8, 9, 11, 12, 15, 16], (b) => halves(b, (c) => `${low(TONES[c][0], 3)}:.5 r:.5 ${TONES[c][2]}3:.5 r:.5`)), "bass", 0.44);
  const strings = score({ 4: "[A3 C4 E4 A4]:1@.24 [A3 C4 E4 G4]:1@.24 [F3 A3 C4 F4]:1@.22 [F3 A3 C4 E4]:1@.22", 5: "[D3 F3 A3 D4]:1@.2 [D3 F3 A3 C4]:1@.2 [E3 G#3 B3 E4]:2@.2",
    17: halves(17, (c) => `[${voice(c).join(" ")}]:2@.42`), 18: "[C3 G3 C4 E4]:1@.26 r:3" }, "accomp", 0.44);
  const pad = score(each([0, 1, 6, 7, 10, 11, 12], (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), "accomp", 0.3);
  const bass = score({ 0: "A1:2@.26 F1:2@.26", 1: "D2:2@.26 E2:2@.26", ...each([2, 3, 13, 14, 15, 16], (b) => halves(b, (c) => `${low(TONES[c][0])}:1.5 ${low(TONES[c][0])}:.5`)),
    17: halves(17, (c) => `r:.5 ${low(TONES[c][0])}:1@.4 ${low(TONES[c][0])}:.5@.4`), 18: "C2:1@.26 r:3" }, "bass", 0.46);
  const glock = score({ 6: "r:3 B6:1", 7: "r:2 E7:1 r:1", 12: "r:3 G6:1", 17: "r:3 C7:1@.3" }, "color", 0.34);
  const shaker = score(each([2, 3, 15, 16, 17], () => "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5"), "drum", 0.16);
  const tri = score({ 0: "C5:1 r:3", 2: "C5:1 r:3", 6: "C5:1 r:3", 13: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.3);
  const parts: Part[] = [
    { id: "celesta", inst: "celesta", role: "melody", notes: celesta, gainDb: -3, pan: 0.2, send: 0.5 },
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -2, pan: 0.1, send: 0.45 },
    { id: "cello", inst: "bowedSolo", role: "melody", notes: cello, gainDb: -3, pan: -0.15, send: 0.4, opts: { cello: true, vibrato: 14 } },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -5, pan: -0.2, send: 0.3 },
    { id: "pizz", inst: "softPluck", role: "bass", notes: pizz, gainDb: -7, pan: 0.2, send: 0.2 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -10, send: 0.45 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -14, opts: { cut: 1100, attack: 0.9, release: 1.8, spread: 0.8 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -11 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -11, pan: 0.3, send: 0.45 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -20, pan: 0.3 },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -14, pan: 0.35, send: 0.4 },
  ];
  return {
    title: "Frozen Frog (A minor to C major, 105.9 bpm)", seed: 2626, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "mystery", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["hook"], dyn: [0.3, 0.34] },
      { id: "autumn", bars: 2, mood: "playful", key: "C", mode: "major", melody: ["hook"], dyn: [0.42, 0.46] },
      { id: "winter", bars: 2, mood: "tender", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.4] },
      { id: "ice", bars: 2, mood: "curious", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.36, 0.4] },
      { id: "glucose", bars: 2, mood: "playful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.4, 0.44] },
      { id: "stop", bars: 1, mood: "tender", key: "A", mode: "aeolian", melody: ["stepwise"], dyn: [0.26, 0.28] },
      { id: "months", bars: 2, mood: "tender", key: "A", mode: "aeolian", melody: ["hook"], dyn: [0.34, 0.38] },
      { id: "thaw", bars: 2, mood: "hopeful", key: "C", mode: "major", melody: ["hook"], dyn: [0.44, 0.5] },
      { id: "hop", bars: 2, mood: "playful", key: "C", mode: "major", melody: ["stepwise"], dyn: [0.46, 0.5] },
      { id: "finale", bars: 2, mood: "triumph", key: "C", mode: "major", melody: ["themeTransformation"], dyn: [0.84, 0.86], ending: "button" },
    ] },
    parts,
  };
};
