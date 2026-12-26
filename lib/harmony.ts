import { CHORD_TYPES } from "./lessons";
import { prettyDegree, scaleById, semitone, semitones, spell, spellOn, type Chord, type Scale } from "./scales";

/** How chords behave: what they do next to home, how they sound, and how their notes move. */

export const wrap = (n: number) => ((n % 12) + 12) % 12;
export const listOf = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

export type Duty = "home" | "away" | "pull";

/** What each chord of a scale does. A chord pulls when it has a note right beside home, unless it already shares two notes with it. */
export function dutiesOf(scale: Scale, chords: Chord[], root: number): Duty[] {
  const from = chords.map((c) => c.pcs.map((pc) => wrap(pc - root)));
  return from.map((own, i) => {
    if (!i) return "home";
    const beside = own.includes(1) || own.includes(11);
    return beside && !own.includes(0) && own.filter((n) => from[0].includes(n)).length < 2 ? "pull" : "away";
  });
}

export type Mood = { id: string; name: string; title: string; means: string };
/** How a chord sounds, and what the letters after its name stand for. */
const MOODS: Record<string, Mood> = {
  "3 5": { id: "major", name: "Bright", title: "Major", means: "Just a letter means major, which sounds bright." },
  "b3 5": { id: "minor", name: "Dark", title: "Minor", means: "A small m means minor, which sounds darker." },
  "b3 b5": { id: "dim", name: "Tense", title: "Diminished", means: "“dim” is short for diminished, which sounds tense." },
  "3 #5": { id: "aug", name: "Uneasy", title: "Augmented", means: "“aug” is short for augmented, which sounds uneasy." },
  "5": { id: "open", name: "Open", title: "Power chord", means: "A 5 means only two notes, neither bright nor dark." },
};
const MIXED: Mood = { id: "mixed", name: "Unusual", title: "No common name", means: "Where there are three letters, the notes don't form a common chord, so it has no name of its own." };
export const moodOf = (c: Chord) => MOODS[c.tones.slice(1).map((t) => t.degree).join(" ")] ?? MIXED;
export const MOOD_ORDER = ["major", "minor", "dim", "aug", "open", "mixed"];

/** What a note adds to a chord, by its distance from the root. */
export function partOf(degree: string) {
  switch (degree) {
    case "1": return "The note the chord is built on. It gives the chord its name and holds it up.";
    case "3": return "This one sets the mood. Four half steps above the root sounds bright.";
    case "b3": return "This one sets the mood. Three half steps above the root sounds dark.";
    case "5": return "It agrees with the root and makes the chord sound full and steady.";
    case "b5": return "Half a step lower than usual, so the chord can't settle. That is the tension you hear.";
    case "#5": return "Half a step higher than usual, so the chord seems to be on its way somewhere.";
    default: return "An unusual distance from the root. It gives this chord its own colour.";
  }
}

/** What happens at each chord of a loop, told from the notes themselves. A chord that is held counts once. */
export function storyOf(loop: number[], chords: Chord[], duties: Duty[], root: number) {
  const names = new Map(chords.flatMap((c) => c.tones.map((t) => [t.pc, t.name])));
  return loop.flatMap((c, i) => {
    if (i && loop[i - 1] === c) return [];
    const { name, tones } = chords[c];
    if (duties[c] === "home") return [{ at: i, name, text: i ? "Back home. The tension is gone and the music can breathe." : "You start at rest. Every chord after this is heard against it." }];
    if (duties[c] === "pull") {
      const lean = tones.find((t) => [1, 11].includes(wrap(t.pc - root)))!;
      return [{ at: i, name, text: `The tension rises. Its ${lean.name} sits right beside ${names.get(root)} and wants to go there.` }];
    }
    if (!i) return [{ at: i, name, text: "You start away from home, already on the move." }];
    const kept = tones.filter((t) => chords[loop[i - 1]].pcs.includes(t.pc)).map((t) => t.name);
    return [{ at: i, name, text: kept.length ? `You are away from home. It keeps ${listOf(kept)} from the chord before, so the step feels ${kept.length > 1 ? "small" : "easy"}.` : "You are away from home. No note stays from the chord before, so the change is easy to hear." }];
  });
}

/** The keys to press for the chord on a step of the scale, from its lowest note up. */
export function stack(scale: Scale, chord: Chord, step: number, home: number) {
  let last = home + semitones(scale)[step];
  return chord.pcs.map((pc, i) => (i ? (last += wrap(pc - last)) : last));
}

const DEGREES = ["1", "b2", "2", "b3", "3", "4", "#4", "5", "b6", "6", "b7", "7"];
/** How each chord type is spelled above its root. The top note of a diminished seventh sounds like a sixth. */
const SPELLING: Record<string, string[]> = {
  "": ["1", "3", "5"], m: ["1", "b3", "5"], "7": ["1", "3", "5", "b7"], maj7: ["1", "3", "5", "7"], m7: ["1", "b3", "5", "b7"],
  dim: ["1", "b3", "b5"], dim7: ["1", "b3", "b5", "6"], m7b5: ["1", "b3", "b5", "b7"], aug: ["1", "3", "#5"], "5": ["1", "5"],
};
const isMinor = (type: string) => /^(m(?!aj)|dim)/.test(type);
/** What a chord does, judged from its place above home. */
function duty(at: number, type: string): Duty {
  if (at === 0) return "home";
  if (/^dim/.test(type) || (type === "7" && at !== 5 && at !== 10) || (at === 7 && !isMinor(type))) return "pull";
  return "away";
}

export type Step = {
  name: string; /** The step of the scale it stands on, such as "6" or "♭7". */ number: string; duty: Duty; late: boolean;
  /** Half steps from the old home to the root, and to the home that rules here. */
  root: number; home: number; type: string;
  /** Half steps above the old home, with the names and degrees of the notes, root first. */
  notes: { step: number; name: string; degree: string }[];
};

/** Reads a line such as "1 5 6:m | 2:7 5". After the bar, everything is counted from the new home. */
export function read(line: string, pc: number, scaleId: string, shift?: { home: string; scale: string }): Step[] {
  const places = (scale: string, home: number) => {
    const { degrees } = scaleById(scale);
    const names = spell(wrap(pc + home), degrees);
    return { first: names[0], names: new Map(degrees.map((d, i) => [wrap(semitone(d) + home), names[i]])) };
  };
  const old = places(scaleId, 0);
  const home = shift ? wrap(semitone(shift.home)) : 0;
  const next = shift ? places(shift.scale, home) : old;
  let late = false;
  return line.split(" ").flatMap((token) => {
    if (token === "|") { late = true; return []; }
    const [degree, type = ""] = token.split(":");
    const root = wrap(semitone(degree));
    const from = late ? home : 0;
    const here = late ? DEGREES[wrap(root - from)] : degree;
    const { first, names } = late ? next : old;
    const name = names.get(root) ?? spellOn(first, [here])[0];
    const letters = spellOn(name, SPELLING[type]);
    return [{
      name: name + type.replace("b5", "♭5"), number: prettyDegree(here), duty: duty(wrap(root - from), type), late, root, home: from, type,
      notes: SPELLING[type].map((d, i) => ({ step: wrap(root + CHORD_TYPES[type][i]), name: letters[i], degree: d })),
    }];
  });
}

/** The chords that need notes from outside the scale, each once, with those notes. */
export function borrowersOf(chords: Step[], scaleId: string) {
  const inside = semitones(scaleById(scaleId));
  const found = new Map(chords.map((c) => [c.name, c.notes.filter((n) => !inside.includes(n.step)).map((n) => n.name)]));
  return [...found].flatMap(([name, notes]) => (notes.length ? [{ name, notes }] : []));
}

export type Voice = { place: number; note: number; moved: boolean } | null;

/** Every way to hand the notes of a chord to four voices. */
function deals(count: number, voices = [0, 1, 2, 3]): number[][] {
  return count ? voices.flatMap((v) => deals(count - 1, voices.filter((x) => x !== v)).map((rest) => [v, ...rest])) : [[]];
}
/** Leads the voices through the chords from a given start, each moving as little as it can on a ladder of one octave. */
function follow(chords: Step[], start: (number | null)[]) {
  let total = 0;
  const rows = [start];
  for (const c of chords.slice(1)) {
    const last = rows[rows.length - 1];
    let best = last;
    let least = Infinity;
    for (const deal of deals(c.notes.length)) {
      const row: (number | null)[] = [null, null, null, null];
      let cost = 0;
      deal.forEach((voice, i) => {
        const from = last[voice];
        const { step } = c.notes[i];
        // Home is on the ladder twice, at the bottom and at the top.
        row[voice] = !step && (from ?? 0) > 6 ? 12 : step;
        // A silent voice only comes in when the chord has more notes than the one before.
        cost += from === null ? 100 : Math.abs(row[voice]! - from);
      });
      if (cost < least) { least = cost; best = row; }
    }
    total += least;
    rows.push(best);
  }
  return { rows, total };
}
/** The smoothest way through the chords. Whether home starts at the bottom or the top makes a difference to all that follows. */
export function lead(chords: Step[]): Voice[][] {
  const steps = chords[0].notes.map((n) => n.step);
  const start = (home: number) => [...steps.map((s) => s || home).sort((a, b) => a - b), ...Array<null>(4 - steps.length).fill(null)];
  const [low, high] = [follow(chords, start(0)), follow(chords, start(12))];
  const { rows } = high.total < low.total ? high : low;
  return rows.map((row, c) => row.map((place, v) => (place === null ? null : {
    place, note: chords[c].notes.findIndex((n) => n.step === place % 12), moved: c > 0 && rows[c - 1][v] !== place,
  })));
}

/** What each voice does on the way from one chord to the next. */
export function motion(chords: Step[], voices: Voice[][], at: number) {
  if (!at) return "";
  const [a, b] = [voices[at - 1], voices[at]];
  const name = (i: number, v: Voice) => chords[i].notes[v!.note].name;
  const stays = b.flatMap((v, i) => (v && a[i] && !v.moved ? [name(at, v)] : []));
  const goes = b.flatMap((v, i) => (v && a[i] && v.moved ? [`${name(at - 1, a[i])} to ${name(at, v)}`] : []));
  const joins = b.flatMap((v, i) => (v && !a[i] ? [name(at, v)] : []));
  const drops = b.flatMap((v, i) => (!v && a[i] ? [name(at - 1, a[i])] : []));
  if (!goes.length && b.every((v, i) => !v === !a[i])) return "Nothing moves.";
  return [goes.length && `${goes.join(", ")}.`, stays.length && `${listOf(stays)} ${stays.length > 1 ? "stay" : "stays"}.`, joins.length && `${listOf(joins)} ${joins.length > 1 ? "join" : "joins"}.`, drops.length && `${listOf(drops)} ${drops.length > 1 ? "drop" : "drops"} out.`].filter(Boolean).join(" ");
}
