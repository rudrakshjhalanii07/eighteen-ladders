/** Two flutes: a concert flute with keys, and a bansuri with six bare holes. */

/** A hole of the bansuri under the pad of a finger, or half under it. An open hole is left out. */
export type Hole = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
/** A concert flute with a C foot. Each key is worked by one finger, and a note is the set of keys held down. */
export type FluteKey = Hole | `${Hole}-half` | "t" | "l1" | "l2" | "l3" | "gs" | "r1" | "r2" | "r3" | "d1" | "d2" | "eb" | "cs" | "c";
export type KeyPlace = { id: FluteKey; name: string; short: string; x: number; side: number; wide: number };
/** The holes, in millimetres from the mouth hole. */
export const HOLES: (KeyPlace & { id: Hole })[] = [
  { id: "h1", name: "Left index", short: "1", x: 296, side: 0, wide: 30 },
  { id: "h2", name: "Left middle", short: "2", x: 330, side: 0, wide: 30 },
  { id: "h3", name: "Left ring", short: "3", x: 364, side: 0, wide: 30 },
  { id: "h4", name: "Right index", short: "1", x: 416, side: 0, wide: 30 },
  { id: "h5", name: "Right middle", short: "2", x: 450, side: 0, wide: 30 },
  { id: "h6", name: "Right ring", short: "3", x: 484, side: 0, wide: 30 },
];
/** From the mouth to the far end. `x` is millimetres from the mouth hole, and `side` leans towards the player (1) or away (-1). */
export const FLUTE_KEYS: KeyPlace[] = [
  { id: "l1", name: "Left index", short: "1", x: 262, side: 0, wide: 21 },
  { id: "t", name: "Left thumb", short: "T", x: 277, side: 1.72, wide: 26 },
  { id: "l2", name: "Left middle", short: "2", x: 313, side: 0, wide: 21 },
  { id: "l3", name: "Left ring", short: "3", x: 338, side: -0.22, wide: 21 },
  { id: "gs", name: "Left little finger", short: "4", x: 366, side: -1.72, wide: 26 },
  { id: "r1", name: "Right index", short: "1", x: 408, side: 0, wide: 21 },
  { id: "d1", name: "D trill key", short: "D", x: 422, side: -1.25, wide: 16 },
  { id: "r2", name: "Right middle", short: "2", x: 436, side: 0, wide: 21 },
  { id: "d2", name: "D sharp trill key", short: "D♯", x: 451, side: -1.25, wide: 16 },
  { id: "r3", name: "Right ring", short: "3", x: 465, side: 0, wide: 21 },
  { id: "eb", name: "Right little finger, E flat key", short: "4", x: 491, side: 1.72, wide: 26 },
  { id: "cs", name: "Right little finger, low C sharp key", short: "4", x: 522, side: 1.72, wide: 24 },
  { id: "c", name: "Right little finger, low C key", short: "4", x: 549, side: 1.72, wide: 24 },
];

export const FLUTE_LOW = 60;
export const FLUTE_HIGH = 96;
const LEFT = "t l1 l2 l3 ";
/** The standard fingerings from middle C up, as printed in beginners' books. */
const GRIPS = [
  // Low octave
  `${LEFT}r1 r2 r3 c`, `${LEFT}r1 r2 r3 cs`, `${LEFT}r1 r2 r3`, `${LEFT}r1 r2 r3 eb`, `${LEFT}r1 r2 eb`, `${LEFT}r1 eb`, `${LEFT}r3 eb`, `${LEFT}eb`,
  `${LEFT}gs eb`, "t l1 l2 eb", "t l1 r1 eb", "t l1 eb", "l1 eb", "eb",
  // Middle octave: from E up, the same keys again
  "t l2 l3 r1 r2 r3", "t l2 l3 r1 r2 r3 eb", `${LEFT}r1 r2 eb`, `${LEFT}r1 eb`, `${LEFT}r3 eb`, `${LEFT}eb`,
  `${LEFT}gs eb`, "t l1 l2 eb", "t l1 r1 eb", "t l1 eb", "l1 eb", "eb",
  // High octave
  "t l2 l3 eb", `${LEFT}gs r1 r2 r3 eb`, "t l1 l2 r1 r2 eb", "t l1 l3 r1 eb", "t l1 l3 r3 eb", "l1 l2 l3 eb", "l2 l3 gs eb", "t l2 r1 eb",
  "t r1 d1", "t l1 l3 d2", "l1 l2 l3 gs r1",
].map((g) => g.split(" ") as FluteKey[]);

/** Half steps from the lowest note of a bansuri, Pa with every hole shut, up to its Sa. */
const LOW_PA = 5;
/** How many holes are shut for each half step above low Pa. A half means that the next finger covers only part of its hole. */
const SHUT = [6, 5.5, 5, 4.5, 4, 3, 2.5, 2, 1.5, 1, 0.5, 0];
const holesFor = (shut: number): FluteKey[] => HOLES.flatMap((h, i): FluteKey[] => (i + 1 <= shut ? [h.id] : i < shut ? [`${h.id}-half`] : []));
/** Half steps above low Pa, folded into the two octaves that share these fingerings. */
const above = (midi: number, sa: number) => { const n = midi - sa + LOW_PA; return n < 0 ? ((n % 12) + 12) % 12 : n < 24 ? n : 12 + (n % 12); };
/** Whether a note needs the stronger breath that lifts the bansuri into its upper octave. */
export const blownHard = (midi: number, sa: number) => above(midi, sa) >= 12;

/** The notes counted from Sa. A small letter is the lower form of a note: re is a half step below Re, and ma below Ma. */
const SARGAM = ["Sa", "re", "Re", "ga", "Ga", "ma", "Ma", "Pa", "dha", "Dha", "ni", "Ni"];
export const sargam = (midi: number, sa: number) => SARGAM[(((midi - sa) % 12) + 12) % 12];

/** The keys to hold for a note. Given a Sa, the holes to cover on a bansuri tuned to it. A pitch the flute can't reach borrows the fingering of the nearest octave. */
export function gripOf(midi: number, sa?: number): FluteKey[] {
  if (sa !== undefined) return holesFor(SHUT[above(midi, sa) % 12]);
  let m = midi;
  while (m < FLUTE_LOW) m += 12;
  while (m > FLUTE_HIGH) m -= 12;
  return GRIPS[m - FLUTE_LOW];
}
export const fluteHome = (pc: number, octave: number) => FLUTE_LOW + pc + octave * 12;

/** The note that a set of keys gives, as close as possible to `near`. Forgetting the E flat key barely matters, so that is allowed. */
export function noteOfGrip(keys: FluteKey[], near: number, sa?: number): number | null {
  const same = (a: FluteKey[], b: FluteKey[]) => a.length === b.length && a.every((k) => b.includes(k));
  const bare = (g: FluteKey[]) => g.filter((k) => k !== "eb");
  if (sa !== undefined) {
    return Array.from({ length: 24 }, (_, i) => sa - LOW_PA + i)
      .filter((m) => same(gripOf(m, sa), keys))
      .sort((a, b) => Math.abs(a - near) - Math.abs(b - near))[0] ?? null;
  }
  const all = GRIPS.map((grip, i) => ({ grip, midi: FLUTE_LOW + i }));
  const exact = all.filter((n) => same(n.grip, keys));
  const found = exact.length ? exact : all.filter((n) => same(bare(n.grip), bare(keys)));
  return found.sort((a, b) => Math.abs(a.midi - near) - Math.abs(b.midi - near))[0]?.midi ?? null;
}

/** Where the air column ends, in millimetres from the mouth hole, and into how many parts the breath splits it. */
export function airOf(midi: number, sa?: number) {
  if (sa !== undefined) {
    const n = above(midi, sa);
    const shut = SHUT[n % 12];
    // With every finger down, the air gets out through the tuning hole near the end.
    const at = (i: number) => HOLES[i]?.x ?? 575;
    return { length: (at(Math.floor(shut)) + at(Math.ceil(shut))) / 2, parts: n < 12 ? 1 : 2 };
  }
  const m = Math.max(FLUTE_LOW, Math.min(FLUTE_HIGH, midi));
  // High D is the G fingering, blown into three.
  const [base, parts] = m < 74 ? [m, 1] : m < 86 ? [m - 12, 2] : m === 86 ? [67, 3] : [m - 24, 4];
  const f = 440 * 2 ** ((base - 69) / 12);
  return { length: base === FLUTE_LOW ? 606 : 345000 / (2 * f) - 58, parts };
}

/** How wide each column of the chart is. Notes outside the scale are narrow, and on a phone they are left out. */
export function chartWeights(inScale: boolean[], free: boolean, narrow: boolean) {
  return inScale.map((on) => (free || on ? 1 : narrow ? 0 : 0.42));
}
/** The middle of each column, from 0 to 1. */
export function chartCentres(weights: number[]) {
  const total = weights.reduce((a, b) => a + b, 0);
  let at = 0;
  return weights.map((w) => { at += w; return (at - w / 2) / total; });
}
