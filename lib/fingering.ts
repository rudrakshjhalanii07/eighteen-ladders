import type { Spot } from "./guitar";
import { isBlack } from "./keys";

export type Hand = "left" | "right";

/** Textbook fingerings going up one octave from each key, C to B, right hand then left. */
const MAJOR = ["12312345 54321321", "23123412 32143213", "12312345 54321321", "31234123 32143213", "12312345 54321321", "12341234 54321321", "23412312 43213214", "12312345 54321321", "34123123 32143213", "12312345 54321321", "21231234 32143213", "12312345 43214321"];
const MINOR = ["12312345 54321321", "34123123 32143213", "12312345 54321321", "31234123 21432132", "12312345 54321321", "12341234 54321321", "34123123 43213214", "12312345 54321321", "34123123 32132143", "12312345 54321321", "21231234 21321432", "12312345 43214321"];
const BOOK: Record<string, string[]> = { major: MAJOR, "natural-minor": MINOR, "harmonic-minor": MINOR };

/** Fingers for a scale played upwards, one for each note. 1 is the thumb. */
export function scaleFingers(id: string, midis: number[], hand: Hand): number[] {
  const known = BOOK[id]?.[midis[0] % 12];
  if (known) return [...known.split(" ")[hand === "right" ? 0 : 1]].map(Number);
  if (id === "chromatic") return midis.map((m) => chromatic(m, hand));
  if (hand === "right") return easiest(midis);
  // The left hand going down is the right hand going up in a mirror.
  return easiest(midis.map((m) => -m).reverse()).reverse();
}

/** Third finger on the black keys, thumb on the white, and the second where two white keys meet. */
function chromatic(midi: number, hand: Hand) {
  const pc = midi % 12;
  if (isBlack(midi)) return 3;
  return (hand === "right" ? [0, 5] : [4, 11]).includes(pc) ? 2 : 1;
}

/** Searches for the easiest way up: thumb off the black keys, few crossings, no needless stretches. */
export function easiest(midis: number[]): number[] {
  const black = (m: number) => isBlack(((m % 12) + 12) % 12);
  // A mirrored keyboard keeps its black keys, because -m is only a relabelling of m.
  const dark = midis.map((m) => black(Math.abs(m)));
  const place = (i: number, f: number) => (dark[i] ? (f === 1 ? 12 : f === 5 ? 4 : 0) : 0);
  const step = (i: number, from: number, to: number) => {
    const gap = midis[i] - midis[i - 1];
    if (to > from) {
      const skipped = to - from - 1;
      if (gap <= 2) return skipped * 3;
      return skipped > 1 ? 3 : from === 1 || skipped ? 0.5 : 1.5;
    }
    if (to !== 1 || from === 5 || from === 1) return Infinity;
    return (from === 3 ? 2 : from === 4 ? 2.6 : 3.4) + (gap > 2 ? 1 : 0) - (dark[i - 1] && !dark[i] ? 0.8 : 0);
  };
  let paths = [1, 2, 3, 4].map((f) => ({ line: [f], cost: place(0, f) + (dark[0] ? (f === 4 ? 0.5 : 0) : (f - 1) * 2) }));
  for (let i = 1; i < midis.length; i++) {
    paths = [1, 2, 3, 4, 5].map((f) =>
      paths.map((p) => ({ line: [...p.line, f], cost: p.cost + step(i, p.line[i - 1], f) + place(i, f) })).reduce((a, b) => (b.cost < a.cost ? b : a)),
    );
  }
  return paths.reduce((a, b) => (b.cost < a.cost ? b : a)).line;
}

/** Fingers for a chord, lowest key first. */
export function chordFingers(midis: number[], hand: Hand): number[] {
  if (midis.length !== 3) return hand === "right" ? [1, 5] : [5, 1];
  // The middle note goes to the finger that leaves the easiest stretch to the little finger's side.
  const middle = (gap: number) => (gap >= 5 ? 2 : gap <= 2 ? 4 : 3);
  return hand === "right" ? [1, middle(midis[2] - midis[1]), 5] : [5, middle(midis[1] - midis[0]), 1];
}

/** Fingers for a line on the neck: a finger to a fret, with the little finger stretching for a fifth. 0 is an open string. */
export function neckFingers(path: Spot[]): number[] {
  const held = path.filter((s) => s.fret);
  const low = held.length < path.length ? 1 : Math.min(...held.map((s) => s.fret));
  return path.map((s) => {
    if (!s.fret) return 0;
    const same = held.filter((h) => h.string === s.string).sort((a, b) => a.fret - b.fret);
    // Notes on one string each need their own finger, as far as four go round.
    let last = 0;
    for (const [i, h] of same.entries()) {
      last = Math.min(4, Math.max(last + 1, Math.min(4 - (same.length - 1 - i), h.fret - low + 1)));
      if (h.fret === s.fret) break;
    }
    return Math.max(1, last);
  });
}
