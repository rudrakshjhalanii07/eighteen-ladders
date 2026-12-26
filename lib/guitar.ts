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

/**
 * The shapes guitarists learn first, low string to high, by the half steps above the root.
 * The first string played is the root. "open" shapes only work where they are; the rest slide up the neck.
 */
const SHAPES: Record<string, { open?: string[]; slide: string[] }> = {
  "4,7": { open: ["x32010", "320003", "xx0232"], slide: ["022100", "x02220"] },
  "3,7": { open: ["xx0231"], slide: ["022000", "x02210"] },
  "3,6": { open: ["xx0131"], slide: ["0120xx", "x0121x"] },
  "4,8": { open: ["x32110", "xx0332"], slide: ["x2100x", "xx2110", "x03221"] },
  "7": { slide: ["022xxx", "x022xx"] },
};
const read = (shape: string): Spot[] => [...shape].flatMap((c, string) => (c === "x" ? [] : { string, fret: Number(c) }));
const highest = (shape: Spot[]) => Math.max(...shape.map((s) => s.fret));

/** How a chord is played, with its root in the bass: the familiar shape if it has one, otherwise the easiest that fits a hand. */
export function shapeOf(pcs: number[]): Spot[] {
  const known = SHAPES[pcs.slice(1).map((pc) => (pc - pcs[0] + 12) % 12).join()];
  if (!known) return easiest(pcs);
  const open = (known.open ?? []).map(read).filter((shape) => midiAt(shape[0]) % 12 === pcs[0]);
  const slid = known.slide.map(read).map((shape) => {
    const up = (pcs[0] - midiAt(shape[0]) + 120) % 12;
    return shape.map((s) => ({ ...s, fret: s.fret + up }));
  });
  return [...open, ...slid].reduce((a, b) => (highest(b) < highest(a) ? b : a));
}

/** Tries every shape within four frets that four fingers can hold. */
function easiest(pcs: number[]): Spot[] {
  let best: Spot[] = [];
  let bestCost = Infinity;
  const weigh = (shape: Spot[]) => {
    const heard = new Set(shape.map((s) => midiAt(s) % 12));
    if (!pcs.every((pc) => heard.has(pc))) return;
    const held = shape.filter((s) => s.fret);
    const low = Math.min(...held.map((s) => s.fret));
    // One finger can lie across the lowest fret if no open string has to ring under it.
    const barre = held.length === shape.length;
    const fingers = barre ? 1 + held.filter((s) => s.fret > low).length : held.length;
    if (fingers > 4) return;
    const cost = (held.length ? highest(held) : 0) + fingers * 0.5 - shape.length;
    if (cost < bestCost) [best, bestCost] = [shape, cost];
  };
  const grow = (shape: Spot[]) => {
    if (shape.length >= 3) weigh(shape);
    const string = shape[shape.length - 1].string + 1;
    if (string > 5) return;
    for (let fret = 0; fret <= 12; fret++) {
      const next = [...shape, { string, fret }];
      const held = next.filter((s) => s.fret).map((s) => s.fret);
      if (pcs.includes(midiAt(next[next.length - 1]) % 12) && (!held.length || Math.max(...held) - Math.min(...held) <= 3)) grow(next);
    }
  };
  for (const string of HOME_STRINGS) grow([{ string, fret: (pcs[0] - TUNING[string] + 120) % 12 }]);
  return best;
}
