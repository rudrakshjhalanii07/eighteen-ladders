/** A guitar in standard tuning. String 0 is the low E, and fret 0 is the open string. */
export type Spot = { string: number; fret: number };

export const TUNING = [40, 45, 50, 55, 59, 64];
/** The frets that can be played. The neck itself carries on over the body. */
export const FRETS = 15;
/** Strings the home note can sit on, thickest first. */
export const HOME_STRINGS = [0, 1, 2];

export const SPOTS: Spot[] = TUNING.flatMap((_, string) => Array.from({ length: FRETS + 1 }, (_, fret) => ({ string, fret })));
export const spotIndex = (s: Spot) => s.string * (FRETS + 1) + s.fret;
export const midiAt = (s: Spot) => TUNING[s.string] + s.fret;

/** The pitch of home when it is played on a given string, as low on the neck as it goes. */
export const guitarHome = (pc: number, string: number) => TUNING[string] + ((pc - TUNING[string] + 120) % 12);

/**
 * A fingering for one octave, starting on `string`, that keeps the hand in one place.
 * Four frets (a finger each) if the scale allows it, otherwise five with a stretch.
 */
export function pathOf(midis: number[], string: number): Spot[] {
  const first = midis[0] - TUNING[string];
  for (const [size, back] of [[4, 1], [4, 0], [5, 1], [5, 0]]) {
    const low = Math.max(0, first - back);
    const path: Spot[] = [];
    let on = string;
    for (const m of midis) {
      while (on < 6 && m - TUNING[on] > low + size - 1) on++;
      if (on > 5 || m - TUNING[on] < low) break;
      // An open string beats a stretch to the same note on the string below.
      if (low === 0 && on < 5 && m === TUNING[on + 1]) on++;
      path.push({ string: on, fret: m - TUNING[on] });
    }
    if (path.length === midis.length) return path;
  }
  return midis.flatMap((m) => nearest(m, first) ?? []);
}

/** The place to play a pitch that is closest to a fret, or nothing if the guitar can't reach it. */
export function nearest(midi: number, fret: number): Spot | undefined {
  return TUNING.map((open, string) => ({ string, fret: midi - open }))
    .filter((s) => s.fret >= 0 && s.fret <= FRETS)
    .sort((a, b) => Math.abs(a.fret - fret) - Math.abs(b.fret - fret))[0];
}

/** A chord shape near the nut: its root in the bass and every note within four frets. */
export function shapeOf(pcs: number[]): Spot[] {
  let best: Spot[] = [];
  let bestScore = -Infinity;
  for (let low = 1; low <= 9; low++) {
    for (const bass of HOME_STRINGS) {
      const shape: Spot[] = [];
      for (let string = bass; string < 6; string++) {
        const frets = low <= 2 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3];
        const fret = frets
          .map((f) => (low <= 2 ? f : low + f))
          .find((f) => (string === bass ? (TUNING[string] + f) % 12 === pcs[0] : pcs.includes((TUNING[string] + f) % 12)));
        if (fret === undefined) break;
        shape.push({ string, fret });
      }
      const heard = new Set(shape.map((s) => midiAt(s) % 12));
      if (shape.length < 3 || !pcs.every((pc) => heard.has(pc))) continue;
      const score = shape.length - low * 0.6;
      if (score > bestScore) [best, bestScore] = [shape, score];
    }
  }
  return best;
}
