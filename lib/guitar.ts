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

/** A place in a chord and the finger that holds it: 1 is the index, 4 the little finger, 0 an open string. */
export type Held = Spot & { finger: number };

/**
 * The shapes guitarists learn first, low string to high, by the half steps above the root. Frets, then fingers.
 * The first string played is the root. "open" shapes only work where they are; the rest slide up the neck,
 * where the index finger takes over from the open strings.
 */
const SHAPES: Record<string, { open?: [string, string][]; slide: [string, string, string][] }> = {
  "4,7": { open: [["x32010", "x32010"], ["320003", "210003"], ["xx0232", "xx0132"]], slide: [["022100", "023100", "134211"], ["x02220", "x01230", "x12341"]] },
  "3,7": { open: [["xx0231", "xx0231"]], slide: [["022000", "023000", "134111"], ["x02210", "x02310", "x13421"]] },
  "3,6": { open: [["xx0131", "xx0132"]], slide: [["0120xx", "0120xx", "1231xx"], ["x0121x", "x0132x", "x1243x"]] },
  "4,8": { open: [["x32110", "x32110"], ["xx0332", "xx0231"]], slide: [["x2100x", "x2100x", "x3211x"], ["xx2110", "xx2110", "xx4231"], ["x03221", "x04231", "x14332"]] },
  "7": { slide: [["022xxx", "012xxx", "134xxx"], ["x022xx", "x012xx", "x134xx"]] },
};
const read = (frets: string, fingers: string, up = 0): Held[] =>
  [...frets].flatMap((c, string) => (c === "x" ? [] : { string, fret: Number(c) + up, finger: Number(fingers[string]) }));
const highest = (shape: Spot[]) => Math.max(...shape.map((s) => s.fret));

/** How a chord is played, with its first note in the bass: the familiar shape if it has one, otherwise the easiest that fits a hand. */
export function shapeOf(pcs: number[]): Held[] {
  const known = SHAPES[pcs.slice(1).map((pc) => (pc - pcs[0] + 12) % 12).join()];
  if (!known) return fingered(easiest(pcs));
  const open = (known.open ?? []).map(([frets, fingers]) => read(frets, fingers)).filter((shape) => midiAt(shape[0]) % 12 === pcs[0]);
  const slid = known.slide.map(([frets, still, moved]) => {
    const up = (pcs[0] - midiAt(read(frets, still)[0]) + 120) % 12;
    return read(frets, up ? moved : still, up);
  });
  return [...open, ...slid].reduce((a, b) => (highest(b) < highest(a) ? b : a));
}

const shapes = new Map<string, Held[]>();
/** The same, remembered, for pages that show many chords at once. */
export function shapeFor(pcs: number[]): Held[] {
  const key = pcs.join();
  const shape = shapes.get(key) ?? shapeOf(pcs);
  shapes.set(key, shape);
  return shape;
}

/** Gives each note a finger, reaching up the neck in order. With more notes than fingers, the index lies across the lowest fret. */
function fingered(shape: Spot[]): Held[] {
  const held = shape.filter((s) => s.fret).sort((a, b) => a.fret - b.fret || a.string - b.string);
  const low = held[0]?.fret ?? 0;
  const barre = held.length > 4;
  const fingers = new Map<Spot, number>();
  let last = barre ? 1 : 0;
  held.forEach((s, i) => {
    if (barre && s.fret === low) { fingers.set(s, 1); return; }
    const after = held.length - 1 - i;
    last = Math.max(last + 1, Math.min(4 - after, s.fret - low + 1));
    fingers.set(s, last);
  });
  return shape.map((s) => ({ ...s, finger: fingers.get(s) ?? 0 }));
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
