// THE SCORE for "These Fish Have Natural Antifreeze!": a cold, glassy under-ice cue at 120 bpm (a beat = 15 frames at
// 30 fps), 4/4, 22 bars under the film's ten shots. Celesta and glockenspiel glint like ice, harp ripples like water, a
// soft flute carries the motif, strings and a low pad hold the cold; no vocals; mixed well under the narration.
// D major, with a B minor chill for the danger of freezing.
//
// The motif: ICE FACET, a small climb that settles on a held top note (A4 D5 E5 F#5, then A5), like a tiny crystal
// trying to grow. It enters on celesta and flute (bars 0-1), shivers and stalls in B minor (bars 4-5), is "held in
// place" by short repeated notes when the proteins bind (bars 8-11), opens up in the Southern Ocean (bars 14-15) and
// closes the finale.
//
//   bars  0-1   antifreeze  D major, the motif on celesta and flute (fish with natural antifreeze)
//   bars  2-3   icy         B minor, hushed, harp water (seawater near minus two degrees)
//   bars  4-5   danger      B minor, the motif shivers, a low timpani (growing ice crystals)
//   bars  6-7   secret      D major, a curious lift (antifreeze glycoproteins)
//   bars  8-9   bind        D major, marimba and pizzicato taps (they stick to the ice)
//   bars 10-11  stop        D major, a steady pulse (crystal growth stopped)
//   bars 12-13  natural     D major, warm (it evolved naturally)
//   bars 14-15  ocean       D major, the motif whole and high, strings (thrive in the Southern Ocean)
//   bars 16-17  evolve      D major, tender (a clever way to avoid freezing)
//   bars 18-21  finale      the motif resolved, then a soft button under the sign-off
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;
const BAR: [string, string][] = [["D", "Bm"], ["G", "A"], ["Bm", "G"], ["Em", "F#m"], ["Bm", "Em"], ["G", "F#m"], ["D", "Bm"], ["G", "A"], ["D", "G"], ["Em", "A"], ["D", "Bm"],
  ["G", "A"], ["G", "D"], ["Em", "A"], ["D", "G"], ["Bm", "A"], ["G", "D"], ["Em", "A"], ["D", "Bm"], ["G", "A"], ["Em", "A"], ["D", "D"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { D: ["D", "F#", "A"], G: ["G", "B", "D"], A: ["A", "C#", "E"], Bm: ["B", "D", "F#"], Em: ["E", "G", "B"], "F#m": ["F#", "A", "C#"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };
const tap = (c: string, o: number, v: number) => { const [a, , d] = voice(c, o); return `${a}:.5@${v} r:.5 ${d}:.5@${v * 0.8} r:.5`; };

export const afishScore = (): Piece => {
  const flute = score({
    0: "A4:.5@.28 D5:.5@.28 E5:1@.3 F#5:1@.3 A5:1@.32", 1: "B5:2@.32 A5:1@.28 F#5:1@.28",
    4: "B4:.5@.24 D5:.5@.24 E5:1@.24 F#5:2@.22", 5: "E5:1@.22 D5:1@.2 C#5:2@.2",
    6: "A4:.5@.3 D5:.5@.3 E5:1@.32 F#5:1@.32 A5:1@.34", 7: "B5:2@.32 C#6:2@.3",
    12: "B5:2@.34 A5:1@.32 F#5:1@.32", 13: "G5:2@.3 E5:2@.3",
    14: "D5:.5@.44 F#5:.5@.44 A5:1@.46 B5:1@.46 D6:1@.48", 15: "F#6:2@.46 E6:1@.42 C#6:1@.42",
    16: "D6:2@.34 B5:1@.32 A5:1@.32", 17: "G5:2@.3 A5:2@.3",
    18: "A4:.5@.36 D5:.5@.36 E5:1@.38 F#5:1@.38 A5:1@.4", 19: "B5:2@.38 A5:1@.36 F#5:1@.34", 20: "G5:2@.32 E5:2@.32", 21: "D5:2@.32 r:2",
  }, "melody", 0.42);
  const cel = score({ 0: "r:2 A6:.5@.22 F#6:1.5@.22", 1: "r:2 E7:.5@.2 C#7:1.5@.2", 2: "F#6:1@.16 r:1 D7:1@.16 r:1", 3: "E6:1@.16 r:1 C#7:1@.14 r:1",
    8: "A6:.5@.22 A6:.5@.22 A6:.5@.2 r:.5 B6:.5@.22 B6:.5@.22 B6:.5@.2 r:.5", 9: "G6:.5@.22 G6:.5@.22 G6:.5@.2 r:.5 A6:.5@.22 A6:.5@.22 A6:.5@.2 r:.5",
    14: "r:2 A6:.5@.26 D7:1.5@.28", 15: "r:2 C#7:.5@.26 A6:1.5@.26", 16: "D7:1@.2 r:1 B6:1@.2 r:1", 21: "r:2 A6:.5@.22 D7:.5@.22 F#7:1@.24" }, "melody", 0.34);
  const glock = score({ 2: "r:1 B6:1@.14 r:1 F#6:1@.12", 3: "r:1 G6:1@.12 r:2", 6: "r:2 A6:1@.16 D7:1@.16", 17: "r:2 E7:1@.14 A6:1@.14" }, "color", 0.28);
  const marimba = score(each([8, 9, 10, 11], (b) => halves(b, (c) => tap(c, 4, 0.2))), "accomp", 0.3);
  const harp = score(each([2, 3, 6, 7, 12, 13, 14, 15, 18, 19, 20], (b) => halves(b, (c) => ripple(c, 4, 0.14))), "accomp", 0.3);
  const pluck = score(each([10, 11, 16, 17], (b) => halves(b, (c) => { const [a, , d] = voice(c, 3); return `${a}:.5@.16 ${d}:.5@.1 ${a}:.5@.13 ${d}:.5@.1`; })), "accomp", 0.28);
  const strings = score(each([2, 3, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 14 && b <= 15 ? 0.34 : 0.2}`)), "accomp", 0.32);
  const pad = score({ ...each(Array.from({ length: 20 }, (_, i) => i + 1), (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 0: "[D3 A3 F#4]:4@.14", 21: "[D3 A3 F#4]:2 r:2" }, "accomp", 0.24);
  const bass = score({ ...each([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([1, 2, 3, 4, 5, 16, 17], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 21: "D2:1@.3 r:3" }, "bass", 0.42);
  const timp = score({ 4: "B1:2@.24 r:2", 14: "D2:1@.3 r:3", 18: "D2:1@.28 r:3" }, "drum", 0.3);
  const shaker = score(each([8, 9, 10, 11, 14, 15, 18, 19], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.22);
  const tri = score({ 0: "C5:1 r:3", 6: "C5:1 r:3", 14: "C5:1 r:3", 18: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -6, pan: -0.1, send: 0.38 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 2, pan: 0.2, send: 0.4 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -12, pan: 0.3, send: 0.5 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -11, pan: 0.15, send: 0.3 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -13, pan: -0.25, send: 0.36 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -16, pan: 0.25, send: 0.28 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.34 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -21, opts: { cut: 1200, attack: 1.4, release: 2.2, spread: 0.95 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -16 },
    { id: "timp", inst: "timpani", role: "drum", notes: timp, gainDb: -21 },
    { id: "shaker", inst: "hat", role: "drum", notes: shaker, gainDb: -26, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -32, pan: -0.3, send: 0.3 },
  ];
  return {
    title: "These Fish Have Natural Antifreeze! (D major, 120 bpm)", seed: 6060, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "antifreeze", bars: 2, mood: "curious", key: "D", mode: "major", melody: ["hook"], dyn: [0.24, 0.3] },
      { id: "icy", bars: 2, mood: "calm", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.26, 0.28] },
      { id: "danger", bars: 2, mood: "tension", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.28, 0.3] },
      { id: "secret", bars: 2, mood: "curious", key: "D", mode: "major", melody: ["hook"], dyn: [0.32, 0.34] },
      { id: "bind", bars: 2, mood: "playful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.34, 0.36] },
      { id: "stop", bars: 2, mood: "drive", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "natural", bars: 2, mood: "hopeful", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.36, 0.38] },
      { id: "ocean", bars: 2, mood: "awe", key: "D", mode: "major", melody: ["hook"], dyn: [0.46, 0.48] },
      { id: "evolve", bars: 2, mood: "tender", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.34, 0.32] },
      { id: "finale", bars: 4, mood: "joy", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.42, 0.36], ending: "button" },
    ] },
    parts,
  };
};
