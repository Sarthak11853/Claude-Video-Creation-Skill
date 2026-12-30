// THE SCORE for "A Metal That Can Remember Its Shape!": a gentle science-discovery cue at 120 bpm (a beat = 15 frames at
// 30 fps), 4/4, 22 bars under the film's ten shots. Bright metallic colours (celesta, glockenspiel, marimba), plucks and
// a harp for the warming, a flute for the motif, light strings for the payoff, a pad, bass, a shaker and a triangle; no
// vocals; mixed well under the narration. From wonder (B dorian) to a bright D major.
//
// The motif: MEMORY, a shape that climbs, bends and comes home (B4 D5 F#5, E5 G#5 F#5). While the wire is bent it is
// played bent (a zigzag of wide leaps, bars 4-5); while it warms it rises (D lydian, bars 6-7); when the wire returns to
// its trained loop the motif returns whole, in D major (bars 8-10, the payoff), and it closes the finale.
//
//   bars  0-1   question  B dorian, the motif on the flute, celesta sparkle (a bent wire, a ghost of its loop)
//   bars  2-3   meet      D major, the marimba pulse starts (Nitinol: nickel + titanium)
//   bars  4-5   bend      D major, the motif as a zigzag, plucks (bent while cool, it stays bent)
//   bars  6-7   heat      D lydian (G#: the warming), harp ripples, a rising line (above its transition temperature)
//   bars  8-10  remember  the motif whole, strings, celesta (it moves back to its trained shape)
//   bars 11-12  inside    B dorian, sparse, plucks (the crystal structures)
//   bars 13-14  coolwarm  B aeolian to the warm A chord (martensite, austenite)
//   bars 15-17  tech      D mixolydian (C natural), a busy marimba (tiny mechanisms that move when heated)
//   bar  18     real      a tender close (it depends on the alloy, training, temperature)
//   bars 19-21  finale    the motif resolved, warm strings, then a soft major button under the sign-off
import { line, type Note, type Part, type Piece } from "./music/plan";

const B = 4, BARS = 22;
const BPM = 120;
const BAR: [string, string][] = [["Bm", "E"], ["Bm", "F#"], ["D", "A"], ["G", "A"], ["D", "Bm"], ["G", "A"], ["D", "E"], ["D", "E"], ["D", "A"], ["G", "A"],
  ["Bm", "G"], ["Bm", "E"], ["Bm", "F#"], ["Bm", "G"], ["G", "A"], ["D", "C"], ["D", "C"], ["G", "A"], ["G", "A"], ["D", "A"], ["G", "A"], ["D", "D"]];
const HARM: [number, string][] = BAR.flatMap(([a, b], i) => [[i * 4, a], [i * 4 + 2, b]] as [number, string][]);
const TONES: Record<string, [string, string, string]> = { D: ["D", "F#", "A"], A: ["A", "C#", "E"], G: ["G", "B", "D"], Bm: ["B", "D", "F#"], E: ["E", "G#", "B"],
  "F#": ["F#", "A#", "C#"], C: ["C", "E", "G"] };
const PC: Record<string, number> = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };

const score = (bars: Record<number, string>, role: Part["role"], v: number): Note[] =>
  line(0, Array.from({ length: BARS }, (_, i) => bars[i] ?? "r:4").join(" | "), { role, v, bpb: B });
const chordAt = (beat: number) => { let c = HARM[0][1]; for (const [t, n] of HARM) if (t <= beat) c = n; return c; };
const each = (bars: number[], fn: (b: number) => string) => Object.fromEntries(bars.map((b) => [b, fn(b)]));
const low = (r: string, o = 2) => `${r}${["A", "B", "G"].includes(r) ? o - 1 : o}`;
const voice = (c: string, o = 3) => { const [r, ...rest] = TONES[c]; return [`${r}${o}`, ...rest.map((n) => `${n}${PC[n] < PC[r] ? o + 1 : o}`)]; };
const halves = (b: number, fn: (c: string) => string) => `${fn(chordAt(b * 4))} ${fn(chordAt(b * 4 + 2))}`;
const ripple = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${b2}:.5@${v} ${d}:.5@${v} ${b2}:.5@${v}`; };
const bounce = (c: string, o: number, v: number) => { const [a, b2, d] = voice(c, o); return `${a}:.5@${v} ${d}:.25@${v * 0.7} ${d}:.25@${v * 0.6} ${b2}:.5@${v * 0.85} ${d}:.5@${v * 0.7}`; };
const steps = (c: string, o: number, v: number) => { const [a, , d] = voice(c, o); return `${a}:.5@${v} r:.5 ${d}:.5@${v * 0.8} r:.5`; };

export const nitiScore = (): Piece => {
  const flute = score({
    0: "B4:.5@.3 D5:.5@.3 F#5:1@.32 E5:.5@.3 G#5:.5@.3 F#5:1@.3", 1: "D5:1@.28 C#5:1@.28 A#4:1@.28 B4:1@.28",
    4: "r:2 F#5:.5@.26 B4:.5@.26 E5:.5@.26 A4:.5@.26", 5: "r:2 G5:.5@.26 C#5:.5@.26 A5:1@.28",
    6: "r:2 E5:.5@.28 G#5:.5@.28 B5:1@.3", 7: "D5:.5@.28 E5:.5@.28 F#5:.5@.3 G#5:.5@.3 B5:2@.32",
    8: "D5:.5@.44 F#5:.5@.46 A5:1@.46 G5:.5@.44 B5:.5@.46 A5:1@.48", 9: "G5:1@.44 F#5:.5@.42 E5:.5@.42 E5:1@.42 C#5:1@.4", 10: "D5:2@.4 B4:1@.38 D5:1@.38",
    11: "r:2 F#5:1@.24 G#5:1@.24", 12: "F#5:2@.24 r:2", 13: "B4:.5@.26 D5:.5@.26 F#5:1@.26 r:2", 14: "B4:1@.3 D5:1@.3 E5:1@.32 F#5:1@.32",
    15: "D5:.5@.34 F#5:.5@.34 A5:.5@.34 F#5:.5@.34 G5:.5@.34 E5:.5@.34 C5:1@.34", 16: "r:2 E5:.5@.3 G5:.5@.3 C6:1@.32", 17: "B5:1@.34 A5:1@.34 A5:1@.34 E5:1@.32",
    18: "B4:2@.28 C#5:2@.28",
    19: "D5:.5@.36 F#5:.5@.38 A5:1@.38 G5:.5@.36 B5:.5@.38 A5:1@.38", 20: "B5:1@.34 G5:1@.32 A5:2@.32", 21: "r:2 D6:2@.26",
  }, "melody", 0.42);
  const cel = score({ 0: "r:3 F#6:.5@.2 G#6:.5@.2", 2: "r:2 A6:.5@.22 D7:.5@.22 F#7:1@.24", 6: "r:2 G#6:.5@.24 B6:.5@.24 E7:1@.24",
    8: "r:2 A6:.5@.28 D7:.5@.3 F#7:1@.3", 9: "r:2 C#7:.5@.28 E7:.5@.28 A7:1@.3", 21: "r:2 A6:.5@.2 D7:.5@.2 F#7:1@.22" }, "melody", 0.34);
  const glock = score({ 3: "r:3 A6:1@.22", 7: "r:2 G#6:.5@.22 r:1.5", 17: "r:3 E6:1@.22" }, "color", 0.3);
  const marimba = score(each([2, 3, 4, 5, 6, 7, 8, 9, 14, 15, 16, 17, 19, 20], (b) => halves(b, (c) => bounce(c, 4, 0.2))), "accomp", 0.3);
  const pluck = score(each([4, 5, 10, 11, 12, 13], (b) => halves(b, (c) => steps(c, 3, 0.16))), "accomp", 0.3);
  const harp = score(each([6, 7, 18, 21], (b) => halves(b, (c) => ripple(c, 3, 0.14))), "accomp", 0.32);
  const strings = score(each([8, 9, 10, 11, 12, 19, 20], (b) => halves(b, (c) => `[${voice(c).join(" ")}]:2@${b >= 8 && b <= 10 ? 0.34 : 0.2}`)), "accomp", 0.32);
  const pad = score({ ...each(Array.from({ length: 21 }, (_, i) => i), (b) => halves(b, (c) => `[${voice(c, 3).join(" ")}]:2`)), 21: "[D3 A3 F#4]:2 r:2" }, "accomp", 0.24);
  const bass = score({ ...each([2, 3, 4, 5, 6, 7, 8, 9, 14, 15, 16, 17, 19, 20], (b) => halves(b, (c) => `${low(TONES[c][0])}:1@.34 r:.5 ${low(TONES[c][0])}:.5@.26`)),
    ...each([0, 1, 10, 11, 12, 13, 18], (b) => halves(b, (c) => `${low(TONES[c][0])}:2@.28`)), 21: "D2:1@.3 r:3" }, "bass", 0.42);
  const ticks = score(each([2, 3, 8, 9, 15, 16, 17, 19, 20], () => "C4:.5 r:.5 C4:.25 r:.25 C4:.5 r:.5 C4:.5 C4:.25 r:.25 C4:.5"), "drum", 0.24);
  const tri = score({ 6: "C5:1 r:3", 8: "C5:1 r:3", 19: "C5:1 r:3" }, "drum", 0.28);
  const parts: Part[] = [
    { id: "flute", inst: "woodwind", role: "melody", notes: flute, gainDb: -10, pan: -0.1, send: 0.3 },
    { id: "celesta", inst: "celesta", role: "melody", notes: cel, gainDb: 4, pan: 0.2, send: 0.3 },
    { id: "glock", inst: "glockenspiel", role: "color", notes: glock, gainDb: -13, pan: 0.3, send: 0.28 },
    { id: "marimba", inst: "marimba", role: "accomp", notes: marimba, gainDb: -10, pan: 0.15, send: 0.26 },
    { id: "pluck", inst: "softPluck", role: "accomp", notes: pluck, gainDb: -14, pan: -0.25, send: 0.26 },
    { id: "harp", inst: "harp", role: "accomp", notes: harp, gainDb: -14, pan: -0.25, send: 0.3 },
    { id: "strings", inst: "strings", role: "accomp", notes: strings, gainDb: -18, send: 0.3 },
    { id: "pad", inst: "warmPad", role: "accomp", notes: pad, gainDb: -21, opts: { cut: 1700, attack: 1.2, release: 2.0, spread: 0.95 } },
    { id: "bass", inst: "bass", role: "bass", notes: bass, gainDb: -16 },
    { id: "ticks", inst: "hat", role: "drum", notes: ticks, gainDb: -24, pan: 0.2, opts: { piece: "shaker" } },
    { id: "tri", inst: "triangle", role: "drum", notes: tri, gainDb: -32, pan: -0.3, send: 0.3 },
  ];
  return {
    title: "A Metal That Can Remember Its Shape! (B dorian to D major, 120 bpm)", seed: 5555, tail: 2,
    harmony: HARM.map(([t, name]) => ({ t, name })),
    plan: { style: "cinematic", tempo: BPM, meter: "4/4", sections: [
      { id: "question", bars: 2, mood: "curious", key: "B", mode: "dorian", melody: ["hook"], dyn: [0.26, 0.3] },
      { id: "meet", bars: 2, mood: "curious", key: "D", mode: "major", melody: ["arpeggio"], dyn: [0.34, 0.36] },
      { id: "bend", bars: 2, mood: "playful", key: "D", mode: "major", melody: ["sequence"], dyn: [0.36, 0.36] },
      { id: "heat", bars: 2, mood: "curious", key: "D", mode: "lydian", melody: ["stepwise"], dyn: [0.36, 0.4] },
      { id: "remember", bars: 3, mood: "awe", key: "D", mode: "major", melody: ["hook"], dyn: [0.48, 0.5] },
      { id: "inside", bars: 2, mood: "tender", key: "B", mode: "dorian", melody: ["stepwise"], dyn: [0.3, 0.3] },
      { id: "coolwarm", bars: 2, mood: "curious", key: "B", mode: "aeolian", melody: ["stepwise"], dyn: [0.32, 0.36] },
      { id: "tech", bars: 3, mood: "playful", key: "D", mode: "mixolydian", melody: ["arpeggio"], dyn: [0.4, 0.42] },
      { id: "real", bars: 1, mood: "tender", key: "D", mode: "major", melody: ["stepwise"], dyn: [0.32, 0.32] },
      { id: "finale", bars: 3, mood: "hopeful", key: "D", mode: "major", melody: ["themeTransformation"], dyn: [0.44, 0.38], ending: "button" },
    ] },
    parts,
  };
};
