// THE SCORE for "This Tiny Beetle Uses the Milky Way as a Compass!": a warm night-savanna cue at 120 bpm (a beat = 15
// frames at 30 fps), 4/4, 21 bars under the film's ten shots. A soft flute carries the motif, marimba and a shaker roll
// along with the ball, celesta and glockenspiel glint like stars, harp and strings open up under the planetarium and
// the Milky Way, a low pad holds the night; no vocals; mixed well under the narration. G major, with an E minor night.
//
// The motif: STAR PATH, two level steps and a straight climb (D5 D5 G5 A5 B5, then D6 settling), like a beetle holding
// one straight line under the sky. It enters on flute and celesta (bars 0-1), rolls on the marimba (bars 2-5), goes
// quiet and uncertain under the clouds (bars 8-9), returns whole and higher at the Milky Way (bars 12-13) and closes the
// finale.
//
//   bars  0-1   compass      G major, the motif on flute and celesta (a tiny beetle, a galaxy for a compass)
//   bars  2-3   journey      G major, marimba and shaker start rolling (dung balls rolled away from rivals)
//   bars  4-5   straight     G major, a steady pulse (a straight line out of the crowd)
//   bars  6-7   moonless     E minor, hushed, glockenspiel stars (moonless nights, straight paths)
//   bars  8-9   clouds       E minor, the motif wanders and stalls (clouds hid the sky)
//   bars 10-11  planetarium  G major, harp ripples, a curious lift (tested inside a planetarium)
//   bars 12-13  milkyway     G major, the motif whole and high, strings (just the Milky Way worked)
//   bars 14-15  direction    G major, steady and warm (keep a direction, not find a destination)
//   bar  16     stars        E minor, sparse glints (no need to spot single stars)
//   bars 17-20  finale       the motif resolved in G major, then a soft button under the sign-off
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 21;
const BPM = 120;
const BAR: [string, string][] = [["G", "Em"], ["C", "D"], ["G", "C"], ["G", "D"], ["G", "D"], ["C", "D"], ["Em", "C"], ["Am", "Em"], ["Em", "Am"], ["C", "D"],
  ["G", "Em"], ["C", "D"], ["C", "G"], ["Am", "D"], ["G", "Em"], ["C", "D"], ["Em", "C"], ["G", "D"], ["Em", "C"], ["Am", "D"], ["G", "G"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { G: ["G", "B", "D"], C: ["C", "E", "G"], D: ["D", "F#", "A"], Em: ["E", "G", "B"], Am: ["A", "C", "E"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };
const roll = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.5@${v * 0.7} ${b2}:.5@${v * 0.85} ${d}:.5@${v * 0.7}`; };

export const dbeetleScore = (): Piece => {
  const flute = score({
    0: "D5:.5@.3 D5:.5@.3 G5:1@.32 A5:1@.32 B5:1@.34", 1: "D6:2@.34 B5:1@.3 A5:1@.3",
    2: "G5:2@.28 r:2", 3: "B4:.5@.26 D5:.5@.26 G5:1@.28 F#5:2@.28",
    6: "E5:2@.24 r:2", 7: "G5:1@.24 E5:1@.22 B4:2@.22",
    8: "B4:.5@.24 B4:.5@.24 E5:1@.26 F#5:1@.24 G5:1@.24", 9: "E5:2@.24 r:2",
    12: "G5:.5@.44 G5:.5@.44 C6:1@.46 D6:1@.46 E6:1@.48", 13: "D6:2@.46 C6:1@.42 A5:1@.42",
    14: "B5:2@.36 A5:1@.34 G5:1@.34", 15: "E5:2@.32 F#5:2@.32",
    17: "D5:.5@.38 D5:.5@.38 G5:1@.4 A5:1@.4 B5:1@.42", 18: "D6:2@.4 B5:1@.36 G5:1@.36", 19: "A5:2@.34 F#5:2@.32", 20: "G5:2@.32 r:2",
  }, "melody", 0.42);
  const cel = score({ 0: "r:2 B6:.5@.2 D7:1.5@.22", 1: "r:2 A6:.5@.2 F#6:1.5@.2", 10: "r:2 B6:.5@.24 D7:1.5@.26", 11: "r:2 E7:.5@.24 D7:1.5@.24",
    12: "r:2 G6:.5@.26 B6:.5@.26 D7:1@.28", 13: "r:2 C7:.5@.26 A6:1.5@.26", 16: "B6:1@.2 r:1 E7:1@.2 r:1", 20: "r:2 B6:.5@.22 D7:.5@.22 G7:1@.24" }, "melody", 0.34);
  const glock = score({ 6: "r:1 B6:1@.16 r:1 E7:1@.14", 7: "r:1 G6:1@.14 r:2", 16: "r:2 G6:1@.14 B6:1@.14" }, "color", 0.28);
  const marimba = score(each([2, 3, 4, 5, 10, 11, 14, 15, 17, 18], (b) => halves(b, (c) => roll(c, 4, 0.2))), "accomp", 0.32);
  const harp = score(each([10, 11, 12, 13, 17, 18], (b) => halves(b, (c) => ripple(c, 4, 0.14))), "accomp", 0.3);
  const pluck = score(each([4, 5, 14, 15], (b) => halves(b, (c) => { const [a, , d] = voice(c, 3); return `${a}:.5@.16 ${d}:.5@.1 ${a}:.5@.13 ${d}:.5@.1`; })), "accomp", 0.28);
  const strings = score(each([6, 7, 8, 9, 12, 13, 14, 15, 17, 18, 19], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 12 && b <= 13 ? 0.34 : 0.2}`)), "accomp", 0.32);
  const pad = score({ ...each(Array.from({ length: 19 }, (_, i) => i + 1), (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 0: "[G3 D4 B4]:4@.14", 20: "[G3 D4 B4]:2 r:2" }, "accomp", 0.24);
  const bass = score({ ...each([2, 3, 4, 5, 10, 11, 12, 13, 14, 15, 17, 18, 19], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([1, 6, 7, 8, 9, 16], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 20: "G1:1@.3 r:3" }, "bass", 0.42);
  const timp = score({ 8: "E2:2@.24 r:2", 12: "G2:1@.3 r:3", 17: "G2:1@.28 r:3" }, "drum", 0.3);
  const shaker = score(each([2, 3, 4, 5, 10, 11, 12, 13, 14, 15, 17, 18], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.22);
  const tri = score({ 0: "C5:1 r:3", 10: "C5:1 r:3", 12: "C5:1 r:3", 17: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -6, pan: -0.1, send: 0.36 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 2, pan: 0.2, send: 0.38 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -12, pan: 0.3, send: 0.5 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -10, pan: 0.15, send: 0.3 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -14, pan: -0.25, send: 0.34 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -16, pan: 0.25, send: 0.28 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.32 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -21, opts: { cut: 1300, attack: 1.4, release: 2.2, spread: 0.95 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -16 },
    { id: "timp", inst: "timpani", role: "drum", notes: timp, gainDb: -21 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -32, pan: -0.3, send: 0.3 },
  ];
  return {
    title: "This Tiny Beetle Uses the Milky Way as a Compass! (G major, 120 bpm)", seed: 5959, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "compass", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["hook"], dyn: [0.24, 0.3] },
      { id: "journey", bars: 2, mood: "playful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.32, 0.34] },
      { id: "straight", bars: 2, mood: "drive", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.34, 0.36] },
      { id: "moonless", bars: 2, mood: "calm", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.26, 0.26] },
      { id: "clouds", bars: 2, mood: "tension", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.28, 0.3] },
      { id: "planetarium", bars: 2, mood: "curious", key: "G", mode: "major", melody: ["arpeggio"], dyn: [0.36, 0.4] },
      { id: "milkyway", bars: 2, mood: "triumph", key: "G", mode: "major", melody: ["hook"], dyn: [0.46, 0.48] },
      { id: "direction", bars: 2, mood: "hopeful", key: "G", mode: "major", melody: ["stepwise"], dyn: [0.38, 0.36] },
      { id: "stars", bars: 1, mood: "wistful", key: "E", mode: "aeolian", melody: ["stepwise"], dyn: [0.26, 0.26] },
      { id: "finale", bars: 4, mood: "joy", key: "G", mode: "major", melody: ["themeTransformation"], dyn: [0.42, 0.36], ending: "button" },
    ] },
    parts,
  };
};
