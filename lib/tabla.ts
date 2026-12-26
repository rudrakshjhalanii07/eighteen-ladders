/** The two drums, how they are spoken, and what can be worked out from a cycle written in syllables. */

export const STROKES = ["na", "tin", "tun", "te", "ge", "ka"] as const;
export type Stroke = (typeof STROKES)[number];
export type Hand = "right" | "left";
export const HANDS: { id: Hand; name: string; kind: "home" | "signature"; about: string }[] = [
  { id: "right", name: "Right hand", kind: "signature", about: "speaks the syllables" },
  { id: "left", name: "Left hand", kind: "home", about: "gives them weight" },
];
type StrokeInfo = { name: string; hand: Hand; /** The first key is the one shown. */ keys: string[]; ring: string; text: string };
export const STROKE: Record<Stroke, StrokeInfo> = {
  na: { name: "Na", hand: "right", keys: ["j"], ring: "rings", text: "The index finger snaps against the very edge of the small drum while the ring finger rests on the skin. A bright, clear note. It is also called Ta." },
  tin: { name: "Tin", hand: "right", keys: ["k"], ring: "rings", text: "The same hand, but the finger lands further in, just outside the black spot. Softer and rounder than Na." },
  tun: { name: "Tun", hand: "right", keys: ["l"], ring: "rings", text: "The index finger strikes the black spot and nothing else touches the skin. The whole head swings, so this is the lowest note of the small drum." },
  te: { name: "Te", hand: "right", keys: [";", "h"], ring: "closed", text: "The fingers land flat on the black spot and stay there. A dry tap with no ring. In fast phrases it is also spoken as Ti, Ra or Ta." },
  ge: { name: "Ge", hand: "left", keys: ["f", "g"], ring: "rings", text: "The wrist rests on the large drum and the fingertips strike beyond the black spot. A deep note. Pushing the wrist forward bends it upwards." },
  ka: { name: "Ka", hand: "left", keys: ["d", "s"], ring: "closed", text: "The flat hand slaps the large drum and stays down. No note at all, just a thud. Also spoken as Ke, Ki or Kat." },
};
export const kindOfStroke = (s: Stroke) => (STROKE[s].hand === "left" ? "home" : "signature");
export const strokeOfKey = (key: string) => STROKES.find((s) => STROKE[s].keys.includes(key));
/** On a MIDI keyboard the white keys from C to A play the two drums, left hand first. */
const PITCHES: Partial<Record<number, Stroke>> = { 0: "ge", 2: "ka", 4: "na", 5: "tin", 7: "tun", 9: "te" };
export const strokeOfMidi = (note: number) => PITCHES[note % 12];

/**
 * What each syllable asks of the hands. Small letters are the closed taps of fast phrases,
 * which keeps the ringing Ta apart from the dry one in TiRaKiTa.
 */
const BOLS: Record<string, { strokes: Stroke[]; say?: string }> = {
  Dha: { strokes: ["na", "ge"] }, Dhin: { strokes: ["tin", "ge"] }, Dhi: { strokes: ["tin", "ge"] }, Dhun: { strokes: ["tun", "ge"] }, Dhe: { strokes: ["te", "ge"], say: "Dhi" },
  Na: { strokes: ["na"] }, Ta: { strokes: ["na"] }, Tin: { strokes: ["tin"] }, Tun: { strokes: ["tun"] }, Din: { strokes: ["tun"] }, Di: { strokes: ["tun"] },
  Ge: { strokes: ["ge"] }, Ga: { strokes: ["ge"] }, Ka: { strokes: ["ka"] }, Ke: { strokes: ["ka"] }, Kat: { strokes: ["ka"] },
  te: { strokes: ["te"], say: "Te" }, ti: { strokes: ["te"], say: "Ti" }, ra: { strokes: ["te"], say: "Ra" }, ta: { strokes: ["te"], say: "Ta" }, ki: { strokes: ["ka"], say: "Ki" }, ka: { strokes: ["ka"], say: "Ka" },
  kra: { strokes: ["ka", "te"], say: "Kra" },
  // Both hands, with the large drum closed. Players still say the name of the right hand.
  NaKa: { strokes: ["na", "ka"], say: "Ta" }, TinKa: { strokes: ["tin", "ka"], say: "Tin" }, TunKa: { strokes: ["tun", "ka"], say: "Tun" },
};
export const strokesOf = (bol: string | null): Stroke[] => (bol ? BOLS[bol].strokes : []);
export const sayBol = (bol: string | null) => (bol ? BOLS[bol].say ?? bol : "–");

/** One syllable. `at` and `len` are in matras, counted from the start of the cycle. */
export type Part = { bol: string | null; at: number; len: number };
/** One matra: a count of the cycle, with everything that is spoken in it. */
export type Cell = { parts: Part[]; group: number; first: boolean };
/** `theka` has a word for each matra, dots between syllables that share one, and a bar between sections. `claps` has a sign for each section: X is sam, 0 is the wave. */
export type Cycle = { theka: string; claps: string[] };
/** The part of a cycle that a lesson asks for: one hand, or the first few sections. */
export type Show = { hand?: Hand; parts?: number };

const TINY = 1e-6;
/** One matra, placed at count `at`. */
const partsOf = (word: string, at: number): Part[] => {
  const bols = word.split(".");
  return bols.map((b, k) => ({ bol: b === "-" ? null : b, at: at + k / bols.length, len: 1 / bols.length }));
};
export function readTheka(theka: string): Cell[] {
  let at = 0;
  return theka.split("|").flatMap((words, group) => words.trim().split(/\s+/).map((word, i) => ({ group, first: i === 0, parts: partsOf(word, at++) })));
}
export const groupsOf = (cells: Cell[]) => cells.reduce<number[]>((all, c) => { all[c.group] = (all[c.group] ?? 0) + 1; return all; }, []);
/** Spoken the way a teacher would write it: "DhaGe". */
export const sayCell = (c: Cell) => c.parts.map((p) => sayBol(p.bol)).join("");

/** The same cycle said two or four times in the time of one. The counts and the claps stay where they are. */
export function faster(cells: Cell[], by: number): Cell[] {
  if (by === 1) return cells;
  return cells.map((c, i) => ({
    ...c,
    parts: Array.from({ length: by }, (_, k) => {
      const from = (i * by + k) % cells.length;
      return cells[from].parts.map((p) => ({ bol: p.bol, at: i + (k + p.at - from) / by, len: p.len / by }));
    }).flat(),
  }));
}

export type Struck = { stroke: Stroke; at: number; vel: number };
/** Everything the hands do between two moments of a cycle, given in matras. */
export function strokesIn(cells: Cell[], from: number, to: number, show: Show = {}): Struck[] {
  return cells.slice(Math.floor(from + TINY), Math.ceil(to - TINY)).flatMap((c) => {
    if (show.parts !== undefined && c.group >= show.parts) return [];
    return c.parts.filter((p) => p.bol && p.at > from - TINY && p.at < to - TINY).flatMap((p) => {
      // Sam is the heaviest, then the start of each section. Fast syllables are light.
      const vel = p.at < TINY ? 1 : p.len < 0.4 ? 0.62 : c.first && p === c.parts[0] ? 0.88 : 0.76;
      return strokesOf(p.bol).filter((s) => !show.hand || STROKE[s].hand === show.hand).map((stroke) => ({ stroke, at: p.at, vel }));
    });
  });
}

// Tihai ---------------------------------------------------------------------

export type TihaiId = "short" | "quick" | "long";
export const TIHAIS: { id: TihaiId; name: string; short: string; text: string }[] = [
  { id: "short", name: "Te Te Dha", short: "Te Te Dha", text: "Three syllables, said three times, with a short breath after the first and the second Dha. The easiest one to count." },
  { id: "quick", name: "TiRaKiTa Dha", short: "TiRaKiTa", text: "A quick run up to Dha, three times. The run starts with the right hand, and the left hand joins on Ki." },
  { id: "long", name: "TiTa KaTa GaDi GaNa Dha", short: "Long", text: "A phrase from the pakhawaj, the older barrel drum. In a cycle of 16 it begins on count 9, the wave, and needs exactly half the cycle." },
];
const PHRASES: Record<TihaiId, { say: string; /** Syllables to a matra. */ per: number; gaps: number[] }> = {
  short: { say: "te te Dha", per: 2, gaps: [1] },
  quick: { say: "ti ra ki ta Dha", per: 4, gaps: [1] },
  long: { say: "ti ta ka ta Ga Di Ga Na Dha", per: 4, gaps: [3, 1] },
};
/**
 * The end of a cycle, replaced by a phrase said three times. The gaps are chosen so that the last Dha
 * isn't in this cycle at all: it is the first count of the next one.
 */
export function withTihai(cells: Cell[], id: TihaiId): { from: number; cells: Cell[] } {
  const { say, per, gaps } = PHRASES[id];
  const phrase = say.split(" ");
  for (const gap of gaps) {
    const rest = Array<string>(gap).fill("-");
    const line = [...phrase, ...rest, ...phrase, ...rest, ...phrase].slice(0, -1);
    const long = line.length / per;
    const from = cells.length - long;
    if (!Number.isInteger(long) || from < 0) continue;
    return { from, cells: cells.map((c, i) => (i < from ? c : { ...c, parts: partsOf(line.slice((i - from) * per, (i - from + 1) * per).join("."), i) })) };
  }
  // Too short a cycle for the long phrase.
  return withTihai(cells, "quick");
}

// Reading a cycle -------------------------------------------------------------

export const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
const hasBass = (c: Cell) => c.parts.some((p) => strokesOf(p.bol).includes("ge"));
/** Counts from the first to the last of a run: "9 to 13". */
const runs = (counts: number[]) => {
  const found: [number, number][] = [];
  for (const n of counts) { const last = found.at(-1); if (last && n === last[1] + 1) last[1] = n; else found.push([n, n]); }
  return found.flatMap(([a, b]) => (a === b ? [`${a}`] : b === a + 1 ? [`${a}`, `${b}`] : [`${a} to ${b}`]));
};
/** What a player would notice about a cycle on seeing it written down. */
export function describeCycle(cells: Cell[], claps: string[]): string[] {
  const said: string[] = [];
  if (!cells.some((c) => c.parts.some((p) => p.bol))) return ["Nothing here yet."];
  const groups = groupsOf(cells);
  if (claps[0] === "0") said.push("It begins with a wave instead of a clap, which is very rare.");
  const light = cells.flatMap((c, i) => (hasBass(c) ? [] : [i + 1]));
  if (light.length === cells.length) said.push("The left hand never opens, so there is no bass.");
  else if (!light.length) said.push("The bass is there on every count.");
  else {
    const all = runs(light);
    said.push(all.length < 4 ? `The bass falls silent on ${all.length === 1 && light.length === 1 ? "count" : "counts"} ${list(all)}.` : `The bass is open on ${cells.length - light.length} of ${cells.length} counts.`);
  }
  const still = cells.flatMap((c, i) => (c.parts.every((p) => !p.bol) ? [`${i + 1}`] : []));
  if (still.length) said.push(`Nothing is struck on ${still.length === 1 ? "count" : "counts"} ${list(still)}.`);
  if (new Set(groups).size > 1) said.push(`The sections are uneven: ${groups.join(" + ")}.`);
  return said;
}

// Writing one -------------------------------------------------------------------

const NAMES = Object.entries(BOLS).filter(([b]) => !["Dhi", "Ta", "Din", "Di", "Ga", "Ke", "Kat", "ti", "ra", "ta", "ki", "ka"].includes(b));
const nameOf = (strokes: Stroke[]) => NAMES.find(([, b]) => b.strokes.length === strokes.length && b.strokes.every((s) => strokes.includes(s)))?.[0] ?? "-";
/** Adds a stroke to a matra, at a half of it. The other hand stays, the same hand is replaced. */
export function withStroke(word: string, half: 0 | 1, stroke: Stroke) {
  let bols = word.split(".");
  if (bols.length % 2) bols = bols.flatMap((b) => [b, "-"]);
  const i = half ? bols.length / 2 : 0;
  const other = strokesOf(bols[i] === "-" ? null : bols[i]).filter((s) => STROKE[s].hand !== STROKE[stroke].hand);
  bols[i] = nameOf([...other, stroke]);
  return bols.length === 2 && bols[1] === "-" ? bols[0] : bols.join(".");
}
/** The words that can be placed on a matra by hand. */
export const PALETTE = ["Dha", "Dhin", "Na", "Tin", "Tun", "Ge", "Ka", "te.te", "Dha.Ge", "ti.ra.ki.ta", "-"];
export const sayWord = (word: string) => (word === "-" ? "Rest" : word.split(".").map(sayBol).join(""));
/** Reads a cycle aloud for those who can't see it. */
export const spokenCycle = (cells: Cell[]) => cells.map((c, i) => `${i + 1}: ${c.parts.every((p) => !p.bol) ? "rest" : c.parts.map((p) => (p.bol ? sayBol(p.bol) : "rest")).join(" ")}`).join(", ");
