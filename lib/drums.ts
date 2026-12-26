/** The kit, how a beat is written down, and what can be worked out from one. */

/** In the order the rows are read, from the cymbals at the top to the feet. */
export const LANES = ["crash", "ride", "open", "hat", "tom1", "tom2", "tom3", "snare", "rim", "kick", "pedal"] as const;
export type Lane = (typeof LANES)[number];

/** The three jobs in a beat. Every drum does one of them. */
export type Part = "low" | "back" | "time";
export const PARTS: { id: Part; name: string; /** Colour, shared with the rest of the app. */ kind: "home" | "signature" | "plain"; about: string }[] = [
  { id: "time", name: "Cymbals", kind: "plain", about: "count the time" },
  { id: "back", name: "Snare", kind: "signature", about: "answers the kick" },
  { id: "low", name: "Kick", kind: "home", about: "carries the weight" },
];

type Drum = { name: string; part: Part; /** The first key is the one shown. */ keys: string[]; /** General MIDI numbers, for electronic kits. */ midi: number[]; text: string };
export const DRUMS: Record<Lane, Drum> = {
  crash: { name: "Crash", part: "time", keys: ["s"], midi: [49, 57, 55, 52], text: "A thin, loud cymbal for big moments. It usually lands on beat one, to say that something new has started." },
  ride: { name: "Ride", part: "time", keys: [";"], midi: [51, 53, 59], text: "The largest cymbal. It keeps time like the hi-hat but rings on, so the music opens up." },
  open: { name: "Open hat", part: "time", keys: ["l"], midi: [46], text: "The hi-hat with the foot lifted. It hisses until the two cymbals close again." },
  hat: { name: "Hi-hat", part: "time", keys: ["j", "k"], midi: [42, 22], text: "Two small cymbals held shut by the left foot. A short tick that counts out the time." },
  tom1: { name: "High tom", part: "back", keys: ["t"], midi: [50, 48], text: "The smallest and highest tom. Fills often start here and travel downwards." },
  tom2: { name: "Mid tom", part: "back", keys: ["y"], midi: [47, 45], text: "The step between the high tom and the floor tom." },
  tom3: { name: "Floor tom", part: "back", keys: ["u"], midi: [43, 41, 58], text: "The big tom that stands on legs. Deep enough to share the work of the kick." },
  snare: { name: "Snare", part: "back", keys: ["f", "g"], midi: [38, 40], text: "The voice you clap along to. Wires under the drum rattle against it, which gives the sharp crack." },
  rim: { name: "Rim", part: "back", keys: ["d"], midi: [37], text: "The stick lies across the snare and knocks on its metal rim. A dry, woody click for quiet songs." },
  kick: { name: "Kick", part: "low", keys: ["v", "b", "n"], midi: [36, 35], text: "The big drum on the floor, played with the right foot. It carries the weight of the beat." },
  pedal: { name: "Pedal hat", part: "time", keys: ["a"], midi: [44], text: "The left foot snaps the hi-hat shut on its own, a soft chick. Jazz drummers put it on beats two and four." },
};
export const kindOf = (lane: Lane) => PARTS.find((p) => p.id === DRUMS[lane].part)!.kind;
const KEY_LANES = new Map(LANES.flatMap((l) => DRUMS[l].keys.map((k) => [k, l] as const)));
const MIDI_LANES = new Map(LANES.flatMap((l) => DRUMS[l].midi.map((n) => [n, l] as const)));
export const laneOfKey = (key: string) => KEY_LANES.get(key);
export const laneOfMidi = (note: number) => MIDI_LANES.get(note);

/**
 * One character for each step, and one string for each drum.
 * x: a hit. X: an accent. g: a ghost note, barely touched. d and t: two or three quick hits inside the step. A dot is a rest.
 */
export type Pattern = Partial<Record<Lane, string>>;
export type Hit = "x" | "X" | "g" | "d" | "t";
/** `groups` are the beats of the bar, in steps. `quarter` is how many steps the tempo counts as one beat. */
export type Meter = { groups: number[]; quarter: number };

export const FOUR: Meter = { groups: [4, 4, 4, 4], quarter: 4 };
export const TRIPLET: Meter = { groups: [3, 3, 3, 3], quarter: 3 };
export const stepsIn = (m: Meter) => m.groups.reduce((a, b) => a + b, 0);
export const hitAt = (p: Pattern, lane: Lane, step: number): Hit | null => {
  const c = p[lane]?.[step];
  return c && c !== "." ? (c as Hit) : null;
};
export const lanesOf = (p: Pattern) => LANES.filter((l) => /[^.]/.test(p[l] ?? ""));
/** Puts one hit into a pattern, or takes it out. */
export function withHit(p: Pattern, m: Meter, lane: Lane, step: number, hit: Hit | null): Pattern {
  const row = (p[lane] ?? "").padEnd(stepsIn(m), ".");
  return { ...p, [lane]: row.slice(0, step) + (hit ?? ".") + row.slice(step + 1) };
}

/** Where each step falls: which beat it belongs to, and how it is counted aloud. */
export function countsOf(m: Meter): { beat: number; on: boolean; say: string }[] {
  const between: Record<number, string[]> = { 2: ["", "&"], 3: ["", "&", "a"], 4: ["", "e", "&", "a"], 6: ["", "e", "&", "a", "&", "a"] };
  return m.groups.flatMap((size, beat) => Array.from({ length: size }, (_, i) => ({ beat, on: i === 0, say: i ? between[size]?.[i] ?? "" : `${beat + 1}` })));
}
/** "2", or "3 &". */
export function placeOf(m: Meter, step: number) {
  const c = countsOf(m)[step];
  return c.on ? c.say : `${c.beat + 1} ${c.say}`;
}

const LOUD: Record<Hit, number> = { X: 1, x: 0.78, g: 0.26, d: 0.62, t: 0.58 };
const REPEATS: Record<Hit, number> = { X: 1, x: 1, g: 1, d: 2, t: 3 };
export type Stroke = { lane: Lane; t: number; vel: number };
/** The hits of one step, with their times. Swing holds back every second step of a pair. */
export function strokesAt(p: Pattern, m: Meter, step: number, t: number, seconds: number, swing: number): Stroke[] {
  const late = m.quarter === 4 && step % 2 ? (2 * swing - 1) * seconds : 0;
  const { on } = countsOf(m)[step];
  return LANES.flatMap((lane) => {
    const hit = hitAt(p, lane, step);
    if (!hit) return [];
    // A hand leans on the beat and lifts between, as a drummer's does.
    const lean = DRUMS[lane].part === "time" && !on && hit === "x" ? 0.8 : 1;
    const n = REPEATS[hit];
    return Array.from({ length: n }, (_, i) => ({ lane, t: t + late + (i * seconds) / n, vel: LOUD[hit] * lean * (i ? 0.8 : 1) }));
  });
}

// Fills ---------------------------------------------------------------------

export type FillId = "snare" | "round" | "threes";
export const FILLS: { id: FillId; name: string; /** For the narrow bar. */ short: string; text: string }[] = [
  { id: "snare", name: "Snare build", short: "Snare", text: "Every step on the snare, from a whisper to full volume. No new places to reach, so it is the first fill to learn." },
  { id: "round", name: "Round the kit", short: "Round", text: "The same number of hits on each drum, from the snare down through the toms. The pitch falls towards the next bar." },
  { id: "threes", name: "Groups of three", short: "Threes", text: "Snare, tom, kick, over and over. The groups are three steps long but the beats are not, so the accents slide across the count until both land on one together." },
];
/** The last beats of a bar, played as a fill. It takes half the bar, or the last beat when there are only three. */
export function fillOf(id: FillId, m: Meter): { from: number; pattern: Pattern } {
  const total = stepsIn(m);
  const beats = m.groups.length > 3 ? 2 : 1;
  const long = m.groups.slice(-beats).reduce((a, b) => a + b, 0);
  const from = total - long;
  let pattern: Pattern = {};
  const put = (lane: Lane, i: number, hit: Hit) => { pattern = withHit(pattern, m, lane, from + i, hit); };
  for (let i = 0; i < long; i++) {
    const on = countsOf(m)[from + i].on;
    if (id === "snare") put("snare", i, i < long / 3 ? "g" : i < (long * 2) / 3 ? "x" : "X");
    if (id === "round") put((["snare", "tom1", "tom2", "tom3"] as const)[Math.floor((i * 4) / long)], i, on ? "X" : "x");
    if (id === "threes") put((["snare", "tom1", "kick"] as const)[i % 3], i, i % 3 ? "x" : "X");
    if (id !== "threes" && on) put("kick", i, "x");
  }
  return { from, pattern };
}

// Reading a beat --------------------------------------------------------------

const struck = (p: Pattern, lane: Lane, real = true) => [...(p[lane] ?? "")].flatMap((c, i) => (c !== "." && (!real || c !== "g") ? [i] : []));
/** The snare and the rim do the same job. */
const backs = (p: Pattern) => [...struck(p, "snare"), ...struck(p, "rim")].sort((a, b) => a - b);
const starts = (m: Meter) => m.groups.map((_, i) => m.groups.slice(0, i).reduce((a, b) => a + b, 0));
const same = (a: number[], b: number[]) => a.length === b.length && a.every((n, i) => n === b[i]);

/** The gaps between the hits of one drum, going round the bar. They add up to the whole bar. */
export function gapsOf(p: Pattern, lane: Lane, total: number) {
  const at = struck(p, lane, false);
  return at.map((s, i) => ({ step: s, gap: (at[i + 1] ?? at[0] + total) - s }));
}

/** How many main hits of the kick and snare fall between the beats. */
export function offBeat(p: Pattern, m: Meter) {
  const on = starts(m);
  const all = [...struck(p, "kick"), ...backs(p)];
  return { off: all.filter((s) => !on.includes(s)).length, all: all.length };
}

/** What a drummer would say about a beat on seeing it written down. */
export function describe(p: Pattern, m: Meter): string[] {
  const kick = struck(p, "kick");
  const back = backs(p);
  const at = starts(m);
  const said: string[] = [];
  if (!lanesOf(p).length) return ["Nothing here yet."];
  if (m.groups.length === 4) {
    if (same(kick, at)) said.push("The kick is on every beat, which is called four on the floor.");
    else if (kick.length && !kick.includes(0)) said.push("The kick stays off beat one, so the bar starts with a hole.");
    if (same(back, [at[1], at[3]])) said.push("The snare is on two and four: a backbeat.");
    else if (same(back, [at[2]])) said.push("The snare is only on three, so the beat feels half as fast.");
    else if (at.every((s) => back.includes(s))) said.push("The snare is on every beat, which drives like Motown.");
  }
  const { off, all } = offBeat(p, m);
  const between = m.groups.length === 4 && same(back, at.map((s) => s + m.groups[0] / 2));
  if (between) said.push("The snare falls halfway between the beats, the oom-pah of polka and punk.");
  else if (all && off * 2 >= all) said.push(`${off} of ${all} kick and snare hits fall between the beats, so it is syncopated.`);
  else if (all && !off) said.push("Kick and snare never leave the beat, so it is steady and easy to follow.");
  if (/g/.test(p.snare ?? "")) said.push("Ghost notes fill the gaps on the snare.");
  if (!lanesOf(p).some((l) => DRUMS[l].part === "time")) said.push("No cymbal is counting the time yet.");
  return said.length ? said : [`${all - off} of ${all} kick and snare hits land on a beat. The rest lean towards the next one.`];
}

/** How many hits would have to change to turn one beat into the other. */
export function distance(a: Pattern, b: Pattern, total: number) {
  let n = 0;
  for (const lane of LANES) for (let i = 0; i < total; i++) if (!!hitAt(a, lane, i) !== !!hitAt(b, lane, i)) n++;
  return n;
}

export const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
/** The places where one drum plays, in words. */
export const placesOf = (p: Pattern, m: Meter, lane: Lane) => struck(p, lane, false).map((s) => placeOf(m, s));
