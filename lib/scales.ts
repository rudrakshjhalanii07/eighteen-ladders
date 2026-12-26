export type FamilyId =
  | "major" | "minor" | "pentatonic" | "blues" | "modes" | "symmetric" | "world";

export type Family = { id: FamilyId; name: string };

export type Scale = {
  id: string;
  name: string;
  family: FamilyId;
  /** Degrees relative to the major scale, without the octave. */
  degrees: string[];
  /** The degrees that give the scale its particular sound. */
  signature: string[];
  /** The backing loop, one chord a bar, as positions in the scale that show off its colour. */
  chords: number[];
  about: string;
};

export const FAMILIES: Family[] = [
  { id: "major", name: "Major" },
  { id: "minor", name: "Minor" },
  { id: "pentatonic", name: "Pentatonic" },
  { id: "blues", name: "Blues" },
  { id: "modes", name: "Modes" },
  { id: "symmetric", name: "Symmetric" },
  { id: "world", name: "World" },
];

export const SCALES: Scale[] = [
  { id: "major", name: "Major", family: "major", degrees: ["1", "2", "3", "4", "5", "6", "7"], signature: ["3", "7"], chords: [0, 5, 3, 4], about: "The reference every other scale is measured against. Its wide third sounds bright, and its seventh leans hard into home." },
  { id: "natural-minor", name: "Natural minor", family: "minor", degrees: ["1", "2", "b3", "4", "5", "b6", "b7"], signature: ["b3", "b6", "b7"], chords: [0, 5, 2, 6], about: "Take major and lower the third, sixth and seventh. The lowered third does most of the darkening." },
  { id: "harmonic-minor", name: "Harmonic minor", family: "minor", degrees: ["1", "2", "b3", "4", "5", "b6", "7"], signature: ["7"], chords: [0, 3, 5, 4], about: "Natural minor with the seventh raised back up. That leaves a three-semitone leap just before the top." },
  { id: "melodic-minor", name: "Melodic minor", family: "minor", degrees: ["1", "2", "b3", "4", "5", "6", "7"], signature: ["6", "7"], chords: [0, 3, 1, 4], about: "Raise the sixth as well and the leap disappears. Only the third is different from major. Classical players use it going up." },
  { id: "major-pentatonic", name: "Major pentatonic", family: "pentatonic", degrees: ["1", "2", "3", "5", "6"], signature: [], chords: [0, 2, 4, 3], about: "Major without its fourth and seventh. No two notes are a half step apart, so nothing clashes." },
  { id: "minor-pentatonic", name: "Minor pentatonic", family: "pentatonic", degrees: ["1", "b3", "4", "5", "b7"], signature: [], chords: [0, 1, 2, 4], about: "Five notes behind a huge number of rock and folk melodies. Play them in any order and they still work." },
  { id: "blues", name: "Blues", family: "blues", degrees: ["1", "b3", "4", "b5", "5", "b7"], signature: ["b5"], chords: [0, 2, 0, 5], about: "Minor pentatonic plus one note squeezed between the fourth and fifth. Pass through the blue note; don't stay on it." },
  { id: "dorian", name: "Dorian", family: "modes", degrees: ["1", "2", "b3", "4", "5", "6", "b7"], signature: ["6"], chords: [0, 3, 0, 6], about: "Natural minor with a raised sixth. One brighter note turns sad into cool." },
  { id: "phrygian", name: "Phrygian", family: "modes", degrees: ["1", "b2", "b3", "4", "5", "b6", "b7"], signature: ["b2"], chords: [0, 1, 2, 1], about: "Natural minor with a lowered second. The half step right above home gives it its shadow." },
  { id: "lydian", name: "Lydian", family: "modes", degrees: ["1", "2", "3", "#4", "5", "6", "7"], signature: ["#4"], chords: [0, 1, 0, 4], about: "Major with a raised fourth. Film composers reach for it when something should float." },
  { id: "mixolydian", name: "Mixolydian", family: "modes", degrees: ["1", "2", "3", "4", "5", "6", "b7"], signature: ["b7"], chords: [0, 6, 3, 0], about: "Major with a lowered seventh. It stays bright but stops pulling so hard towards home." },
  { id: "locrian", name: "Locrian", family: "modes", degrees: ["1", "b2", "b3", "4", "b5", "b6", "b7"], signature: ["b5"], chords: [0, 1, 0, 4], about: "The only mode without a perfect fifth, so home never feels quite safe." },
  { id: "whole-tone", name: "Whole tone", family: "symmetric", degrees: ["1", "2", "3", "#4", "#5", "b7"], signature: [], chords: [0, 1, 2, 1], about: "Every step is the same size, so no note stands out as home except the one you choose." },
  { id: "diminished", name: "Diminished", family: "symmetric", degrees: ["1", "2", "b3", "4", "b5", "b6", "6", "7"], signature: [], chords: [0, 1, 2, 3], about: "Whole and half steps take turns all the way up, giving eight notes instead of seven." },
  { id: "chromatic", name: "Chromatic", family: "symmetric", degrees: ["1", "b2", "2", "b3", "3", "4", "#4", "5", "b6", "6", "b7", "7"], signature: [], chords: [0], about: "All twelve notes, a half step apart. Every other scale here is a selection from this one." },
  { id: "phrygian-dominant", name: "Phrygian dominant", family: "world", degrees: ["1", "b2", "3", "4", "5", "b6", "b7"], signature: ["b2", "3"], chords: [0, 1, 3, 1], about: "Heard in flamenco, klezmer and Middle Eastern music. The leap from the second to the third is its fingerprint." },
  { id: "double-harmonic", name: "Double harmonic", family: "world", degrees: ["1", "b2", "3", "4", "5", "b6", "7"], signature: ["b2", "b6"], chords: [0, 1, 0, 3], about: "Two wide leaps, each framed by half steps. It shares its notes with the Indian raga Bhairav." },
  { id: "hirajoshi", name: "Hirajoshi", family: "world", degrees: ["1", "2", "b3", "5", "b6"], signature: ["b3", "b6"], chords: [0, 2, 3, 0], about: "A five-note tuning from the Japanese koto. Its half steps sit between very wide gaps." },
];

export const scaleById = (id: string) => SCALES.find((s) => s.id === id) ?? SCALES[0];
export const familyOf = (s: Scale) => FAMILIES.find((f) => f.id === s.family) ?? FAMILIES[0];

const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const LETTERS = "CDEFGAB";

const parse = (degree: string) => {
  const shift = degree.startsWith("b") ? -1 : degree.startsWith("#") ? 1 : 0;
  return { shift, step: Number(degree.replace(/[b#]/, "")) - 1 };
};

export function semitone(degree: string) {
  const { shift, step } = parse(degree);
  return NATURAL[step] + shift;
}

export const semitones = (s: Scale) => s.degrees.map(semitone);

export const prettyDegree = (d: string) => d.replace("b", "♭").replace("#", "♯");

const ROOTS: [string, string?][] = [
  ["C"], ["Db", "C#"], ["D"], ["Eb"], ["E"], ["F"],
  ["F#", "Gb"], ["G"], ["Ab", "G#"], ["A"], ["Bb"], ["B"],
];
const SIMPLE = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];

/** A name for a note that has no place in the scale. */
export const plainName = (midi: number) => SIMPLE[midi % 12];

/** The octave a pitch is written in: 4 begins at middle C. It goes with the letter, so C♭ counts as a C although it sounds like a B. */
export function octaveOf(midi: number, name: string) {
  const bend = [...name.slice(1)].reduce((n, c) => n + ({ "♯": 1, "♭": -1, "𝄪": 2, "𝄫": -2 }[c] ?? 0), 0);
  return Math.floor((midi - bend) / 12) - 1;
}

function spellFrom(rootName: string, degrees: string[]) {
  const letter = LETTERS.indexOf(rootName[0]);
  const rootPc = NATURAL[letter] + (rootName[1] === "#" ? 1 : rootName[1] === "b" ? -1 : 0);
  let cost = 0;
  const names = degrees.map((d) => {
    const { step } = parse(d);
    const l = (letter + step) % 7;
    const pc = (rootPc + semitone(d) + 12) % 12;
    const acc = ((pc - NATURAL[l] + 18) % 12) - 6;
    cost += acc * acc;
    // Double accidentals are correct but unreadable at a glance.
    if (Math.abs(acc) > 1) return SIMPLE[pc];
    return LETTERS[l] + (acc === 1 ? "♯" : acc === -1 ? "♭" : "");
  });
  return { names, cost };
}

/** Spells degrees above a root whose name is already settled, such as "E♭". */
export const spellOn = (rootName: string, degrees: string[]) => spellFrom(rootName.replace("♭", "b").replace("♯", "#"), degrees).names;

/** Spells each degree on its own letter, picking the root name with fewest accidentals. */
export function spell(rootPc: number, degrees: string[]): string[] {
  const options = ROOTS[rootPc].filter((r): r is string => !!r).map((r) => spellFrom(r, degrees));
  return options.reduce((a, b) => (b.cost < a.cost ? b : a)).names;
}

const INTERVALS: Record<string, string> = {
  "1": "Home", b2: "Minor second", "2": "Major second", b3: "Minor third", "3": "Major third",
  "4": "Perfect fourth", "#4": "Augmented fourth", b5: "Diminished fifth", "5": "Perfect fifth",
  "#5": "Augmented fifth", b6: "Minor sixth", "6": "Major sixth", b7: "Minor seventh",
  "7": "Major seventh", "8": "Octave",
};
export const intervalName = (d: string) => INTERVALS[d] ?? d;

export type Note = { midi: number; degree: string; name: string; kind: "plain" | "home" | "signature" };

/** Home sits between F3 and E4, so the octave above always fits the keyboard. */
export const homeMidi = (pc: number) => (pc >= 5 ? 48 + pc : 60 + pc);

/** One octave of the scale from home, including the octave note. */
export function notesOf(scale: Scale, root: number, home = homeMidi(root)): Note[] {
  const names = spell(root, scale.degrees);
  const notes: Note[] = scale.degrees.map((d, i) => ({
    midi: home + semitone(d),
    degree: d,
    name: names[i],
    kind: i === 0 ? "home" : scale.signature.includes(d) ? "signature" : "plain",
  }));
  return [...notes, { midi: home + 12, degree: "8", name: names[0], kind: "home" }];
}

export type Tone = { pc: number; name: string; /** Counted from the chord's root, not from home. */ degree: string };
/** `pcs` runs from the lowest note up, and `tones` from the root. */
export type Chord = { name: string; full: string; about: string; pcs: number[]; tones: Tone[] };

/** Chord types by the half steps of the upper notes above the root. */
const TYPES: Record<string, { suffix: string; full: string; degrees: string[]; about: string }> = {
  "4,7": { suffix: "", full: "major", degrees: ["3", "5"], about: "Its third is four half steps above the root, which sounds bright." },
  "3,7": { suffix: "m", full: "minor", degrees: ["b3", "5"], about: "Its third is three half steps above the root, not four, which sounds darker." },
  "3,6": { suffix: "dim", full: "diminished", degrees: ["b3", "b5"], about: "A minor chord with its fifth lowered. It sounds tense and wants to move on." },
  "4,8": { suffix: "aug", full: "augmented", degrees: ["3", "#5"], about: "A major chord with its fifth raised. It sounds unsettled, as if it is about to change." },
  "7": { suffix: "5", full: "power chord", degrees: ["5"], about: "Only a root and a fifth. With no third, it is neither major nor minor." },
};
const ABOVE = ["1", "b2", "2", "b3", "3", "4", "b5", "5", "b6", "6", "b7", "7"];

/** A triad on every note of the scale, stacked from the scale itself. Chromatic keeps one bare fifth. */
export function chordsOf(scale: Scale, root: number): Chord[] {
  const notes = notesOf(scale, root).slice(0, -1);
  const n = notes.length;
  return notes.slice(0, n === 12 ? 1 : n).map((_, c) => {
    const picks = n === 12 ? [0, 7] : [c, c + 2, c + 4];
    const stack = picks.map((i) => notes[i % n]);
    const pcs = stack.map((t) => t.midi % 12);
    // The stack may be a familiar chord with another of its notes at the bottom: C E A is A minor over C.
    const above = (r: number) => pcs.map((_, i) => (pcs[(r + i) % pcs.length] - pcs[r] + 12) % 12);
    const turn = pcs.findIndex((_, r) => TYPES[above(r).slice(1).join()]);
    const from = Math.max(0, turn);
    const type = TYPES[above(from).slice(1).join()];
    const degrees = type ? ["1", ...type.degrees] : above(0).map((s) => ABOVE[s]);
    const letters = stack.map((t) => t.name).join(" ");
    const [low, base] = [stack[0].name, stack[from].name];
    const over = from > 0;
    return {
      name: type ? base + type.suffix + (over ? `/${low}` : "") : letters,
      full: type ? `${base} ${type.full}${over ? ` over ${low}` : ""}` : letters,
      about: !type ? "These notes don't form a major or minor chord, so it goes by the notes themselves."
        : over ? `The notes of ${base} ${type.full}, with ${low} at the bottom instead of ${base}.` : type.about,
      pcs,
      tones: degrees.map((degree, i) => { const at = (from + i) % pcs.length; return { pc: pcs[at], name: stack[at].name, degree }; }),
    };
  });
}

/** What a note does in a chord: "Root", "Third", "Fifth". */
export const roleName = (degree: string) => ["", "Root", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh"][Number(degree.slice(-1))];
export const roleShort = (degree: string) => ["", "root", "2nd", "3rd", "4th", "5th", "6th", "7th"][Number(degree.slice(-1))];

export const stepSizes = (s: Scale) => {
  const all = [...semitones(s), 12];
  return all.slice(1).map((v, i) => v - all[i]);
};
export const stepName = (n: number) => (["", "half", "whole", "1½", "double"][n] ?? `${n}`);
