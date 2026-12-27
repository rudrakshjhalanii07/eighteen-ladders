/** Two decks and a mixer: what a track is, how keys fit together, and the eighteen moves with every step written out. */

export type DeckId = 1 | 2;
export const DECKS: DeckId[] = [1, 2];
export const otherDeck = (d: DeckId): DeckId => (d === 1 ? 2 : 1);

/** Places every track has. The first four sit on the pads. */
export const PLACES = ["intro", "groove", "break", "drop", "outro"] as const;
export type Place = (typeof PLACES)[number];
export const PLACE_NAMES: Record<Place, string> = { intro: "Intro", groove: "Groove", break: "Break", drop: "Drop", outro: "Outro" };
export const PADS = PLACES.slice(0, 4);

export type Track = {
  id: string; name: string; style: string; bpm: number;
  /** The key: its home note, counted up from C, and whether it is minor. */
  pc: number; minor: boolean;
  /** Length in beats, and where the first beat falls, in seconds. */
  beats: number; offset: number;
  places: Record<Place, number>;
  /** Loaded from the player's own files. */
  own?: boolean;
};

/** A phrase: eight bars of four. Dance music changes at these seams. */
export const PHRASE = 32;
/** How far the tempo slider reaches either way. */
export const REACH = 0.08;

// Keys ------------------------------------------------------------------------

export type Key = { pc: number; minor: boolean };
/** The number on the Camelot wheel. Each step round it is a fifth, so neighbours share all notes but one. */
export const wheelNumber = ({ pc, minor }: Key) => ((((pc - (minor ? 9 : 0)) * 7 + 84) % 12) + 7) % 12 + 1;
export const wheelName = (k: Key) => `${wheelNumber(k)}${k.minor ? "A" : "B"}`;
const NOTES = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
export const keyName = (k: Key) => `${NOTES[k.pc]} ${k.minor ? "minor" : "major"}`;
export type Fit = { good: boolean; name: string; text: string };
export function fitOf(a: Key, b: Key): Fit {
  const step = ((wheelNumber(b) - wheelNumber(a) + 18) % 12) - 6;
  const far = Math.abs(step);
  const same = a.minor === b.minor;
  if (!far && same) return { good: true, name: "Same key", text: "Every note belongs to both, so nothing can clash." };
  if (!far) return { good: true, name: "Same number", text: "The same seven notes with a different home. Minor turns to major, or back." };
  if (far === 1 && same) return { good: true, name: "Next door", text: "Six of the seven notes are shared. The most used step in a set." };
  if (far === 1) return { good: false, name: "Close", text: "Next door, but from minor to major or back. It often works. Listen before you trust it." };
  if (step === 2 && same) return { good: false, name: "A lift", text: "Two steps up. Five notes are shared, so mix it quickly. It feels like more energy." };
  return { good: false, name: "Clash", text: "Too few notes in common. Mix where one of them is only drums, or cut." };
}

/** How much faster or slower the second track has to go to match the first. Half and double time count as a match. */
export function matchOf(from: number, to: number) {
  const ratio = [1, 2, 0.5].reduce((best, r) => (Math.abs((from * r) / to - 1) < Math.abs((from * best) / to - 1) ? r : best), 1);
  return { ratio, change: (from * ratio) / to - 1 };
}

// Moves -------------------------------------------------------------------------

export type Band = "low" | "mid" | "high";
/** Everything on a channel that slides or turns. All run from 0 to 1, with 0.5 as the middle of a knob. */
export type Control = "fader" | Band | "filter";
export type Levels = Record<Control, number>;
export const FLAT: Levels = { fader: 1, low: 0.5, mid: 0.5, high: 0.5, filter: 0.5 };

/** One thing a hand does. In a demonstration the app does it. In a lesson the app waits until you have. */
export type Act =
  | { do: "wait"; beats: number }
  | { do: "play"; on: DeckId }
  | { do: "set"; on: DeckId; what: Control; to: number; over?: number }
  | { do: "cross"; to: number; over?: number }
  | { do: "tempo" }
  | { do: "phase" }
  | { do: "load" }
  | { do: "loop"; on: DeckId; beats: number | null }
  | { do: "pad"; on: DeckId; place: Place }
  | { do: "echo"; on: DeckId; to: boolean }
  | { do: "spin"; on: DeckId }
  | { do: "scratch"; on: DeckId; times: number };

export type Step = {
  title: string; text: string;
  /** When it happens in the demonstration, in beats of deck 1 from the start. */
  at: number;
  acts: Act[];
  /** It should land on the first beat of a phrase (32), of a bar (4), or on any beat (1). */
  grid?: 32 | 4 | 1;
};

type Start = { track: string; place: Place; plus?: number; levels?: Partial<Levels>; playing?: boolean };
export type Setup = {
  one: Start; two: Start;
  cross?: number;
  /** Deck 2 starts at the tempo of deck 1. Otherwise its slider is in the middle. */
  match?: boolean;
  /** How late deck 2 runs, in milliseconds. */
  late?: number;
  /** Nothing is tidied up, and Sync is off: timing is what the lesson is about. */
  raw?: boolean;
  /** Tempo numbers and waveforms are covered. */
  blind?: boolean;
  /** Deck 1 goes round this many beats while the player gets ready. */
  round?: number;
};

export type MoveFamily = "timing" | "first" | "eq" | "music" | "loops" | "tricks";
export type Move = {
  id: string; name: string; family: MoveFamily; about: string;
  setup: Setup; steps: Step[];
};

/** As laid out on screen, six moves to a row. */
export const MOVE_FAMILIES: { id: MoveFamily; name: string }[] = [
  { id: "timing", name: "Timing" }, { id: "first", name: "First mixes" },
  { id: "eq", name: "EQ and filter" }, { id: "music", name: "Keys and phrases" },
  { id: "loops", name: "Loops and cues" }, { id: "tricks", name: "Tricks" },
];

const listen = (at: number, beats: number, text: string, title = "Listen"): Step => ({ title, text, at, acts: [{ do: "wait", beats }] });
const start = (at: number, text = "Watch the counter of deck 1. As bar 8 runs out, press Play on deck 2 (K), so that its first beat lands on the new one."): Step => ({ title: "Start deck 2 on the one", text, at, acts: [{ do: "play", on: 2 }], grid: 32 });

export const MOVES: Move[] = [
  {
    id: "one", name: "On the one", family: "timing",
    about: "Start a record exactly when a new phrase begins on the other one. Everything else in DJing stands on this.",
    setup: { one: { track: "night-bus", place: "groove", plus: 8 }, two: { track: "lantern", place: "intro", levels: { fader: 0.9 } }, match: true, raw: true, round: 32 },
    steps: [
      listen(0, 8, "Count one to four along with the kick. Eight of those bars make a phrase, and the counter beside the waveform counts it with you.", "Count the phrase"),
      start(24),
      listen(24, 16, "Two kicks that sound like one. If they flutter, one of them is late. That is the next lesson."),
    ],
  },
  {
    id: "nudge", name: "Nudge", family: "timing",
    about: "Two records at the same speed can still be a hair apart. A push on the rim of the platter closes the gap.",
    setup: { one: { track: "night-bus", place: "groove", playing: true }, two: { track: "low-tide", place: "groove", playing: true, levels: { fader: 0.9 } }, match: true, late: 75, raw: true, round: 32 },
    steps: [
      listen(0, 8, "Every kick comes twice, like a horse trotting. Look at the two waveforms: the peaks of deck 2 run late.", "Hear the gap"),
      { title: "Push deck 2 forward", text: "Drag the outer rim of deck 2 clockwise, or tap M. Small pushes. Stop when the two kicks melt into one.", at: 8, acts: [{ do: "phase" }] },
      listen(12, 12, "One solid kick. In a long mix you will do this every few bars without thinking."),
    ],
  },
  {
    id: "tempo", name: "Match tempo", family: "timing",
    about: "If two records run at different speeds they drift apart, however well you start them. The tempo slider makes the speeds equal.",
    setup: { one: { track: "night-bus", place: "groove", playing: true }, two: { track: "lantern", place: "groove", playing: true, levels: { fader: 0.9 } }, raw: true, round: 32 },
    steps: [
      listen(0, 16, "They begin together and slowly fall out of step. Deck 2 is faster, so it runs ahead.", "Hear them drift"),
      { title: "Make the speeds equal", text: "Move the tempo slider of deck 2 until its bpm reads the same as deck 1. The + and − buttons at the bottom move it a tenth at a time.", at: 16, acts: [{ do: "tempo" }] },
      { title: "Close the gap", text: "The speeds agree now, but the drift has left a gap. Push or hold back the rim of deck 2 (M or N) until the kicks land together.", at: 22, acts: [{ do: "phase" }] },
      listen(26, 12, "It stays together now. Speed first, then position: always in that order."),
    ],
  },
  {
    id: "ear", name: "By ear", family: "timing",
    about: "The same job with the numbers and the waveforms covered. This is how it was done for thirty years, and it still saves you when a screen is wrong.",
    setup: { one: { track: "pavement", place: "groove", playing: true }, two: { track: "low-tide", place: "groove", playing: true, levels: { fader: 0.9 } }, raw: true, blind: true, round: 32 },
    steps: [
      listen(0, 12, "Which way does deck 2 wander? If you keep having to hold it back, it is too fast. Choose Headphones at the top to put one deck in each ear.", "Listen for the drift"),
      { title: "Find the speed", text: "Push deck 2 into place, wait, and hear which way it slips. Correct the slider a little and try again. Each round the drift gets slower.", at: 12, acts: [{ do: "tempo" }] },
      { title: "Lock it in", text: "The speeds are right. Now close the gap with the rim (M or N) until there is one kick.", at: 20, acts: [{ do: "phase" }] },
      listen(24, 12, "You have just beatmatched by ear. Do it once a day for two weeks and it becomes a reflex."),
    ],
  },
  {
    id: "fade", name: "Slow fade", family: "first",
    about: "Bring the new track up, then take the old one down. The simplest mix there is, and still a good one between two intros and outros.",
    setup: { one: { track: "night-bus", place: "outro", plus: -8 }, two: { track: "lantern", place: "intro", levels: { fader: 0 } }, match: true, round: 32 },
    steps: [
      start(8, "Its fader is down, so nobody hears it yet. As bar 8 runs out on deck 1, press Play on deck 2 (K)."),
      { title: "Bring deck 2 up", text: "Raise the fader of deck 2 slowly, over about four bars. The crowd should not notice when it arrives.", at: 8, acts: [{ do: "set", on: 2, what: "fader", to: 1, over: 16 }] },
      { title: "Take deck 1 down", text: "Now lower the fader of deck 1 just as slowly. Until it is gone there are two bass lines, so don't linger.", at: 24, acts: [{ do: "set", on: 1, what: "fader", to: 0, over: 16 }] },
      listen(40, 8, "The floor has changed records without stopping."),
    ],
  },
  {
    id: "cut", name: "Cut", family: "first",
    about: "Swap records in an instant with the crossfader. It needs perfect timing and nothing else, and it always sounds confident.",
    setup: { one: { track: "mirror-room", place: "groove", plus: 24 }, two: { track: "pavement", place: "drop" }, cross: 0, match: true, round: 32 },
    steps: [
      start(8, "The crossfader is on the left, so deck 2 is silent. Start it as the phrase of deck 1 begins (K). Now both run together and only you know."),
      { title: "Cut on the one", text: "Wait for the next first beat, then throw the crossfader to the right in one go. H does it from the keyboard.", at: 40, acts: [{ do: "cross", to: 1 }], grid: 4 },
      listen(40, 8, "No blend and no warning. If it lands on the one, it sounds planned."),
    ],
  },
  {
    id: "bass", name: "Bass swap", family: "eq",
    about: "Two bass lines at once turn to mud. Keep the new one's lows out, then trade them in a single beat.",
    setup: { one: { track: "night-bus", place: "drop", plus: 24 }, two: { track: "lantern", place: "groove", levels: { fader: 0, low: 0 } }, match: true, round: 32 },
    steps: [
      start(8, "The Low knob of deck 2 is already turned all the way down. Start it as the phrase begins (K)."),
      { title: "Bring deck 2 up", text: "Raise its fader over four bars. You hear its drums and chords, but no bass, so there is room for it.", at: 8, acts: [{ do: "set", on: 2, what: "fader", to: 1, over: 16 }] },
      { title: "Swap the bass", text: "On the first beat of a phrase, turn Low down on deck 1 and back to the middle on deck 2. Use both hands, or press R and U.", at: 40, acts: [{ do: "set", on: 1, what: "low", to: 0, over: 1 }, { do: "set", on: 2, what: "low", to: 0.5, over: 1 }], grid: 32 },
      { title: "Clear deck 1", text: "The floor now belongs to deck 2. Lower the fader of deck 1 over four bars.", at: 48, acts: [{ do: "set", on: 1, what: "fader", to: 0, over: 16 }] },
      listen(64, 8, "Most house and techno mixes are this move, with more patience."),
    ],
  },
  {
    id: "blend", name: "Three-band blend", family: "eq",
    about: "Hand the music over in three pieces: first the highs, then the mids, and the bass last. For a while the two tracks are one.",
    setup: { one: { track: "pylon", place: "drop", plus: 24 }, two: { track: "switchyard", place: "groove", levels: { low: 0, mid: 0, high: 0 } }, match: true, round: 32 },
    steps: [
      start(8, "All three EQ knobs of deck 2 are down, so its fader can stay up. Start it on the phrase (K)."),
      { title: "Trade the highs", text: "Turn High up to the middle on deck 2 and down on deck 1. The hi-hats change hands first, because nobody minds.", at: 16, acts: [{ do: "set", on: 2, what: "high", to: 0.5, over: 8 }, { do: "set", on: 1, what: "high", to: 0, over: 8 }] },
      { title: "Trade the mids", text: "Do the same with Mid. This is where the tune lives, so take your time.", at: 32, acts: [{ do: "set", on: 2, what: "mid", to: 0.5, over: 8 }, { do: "set", on: 1, what: "mid", to: 0, over: 8 }] },
      { title: "Trade the bass", text: "Last and fastest: swap Low on the first beat of a bar. Two basses together would shake the room.", at: 48, acts: [{ do: "set", on: 1, what: "low", to: 0, over: 1 }, { do: "set", on: 2, what: "low", to: 0.5, over: 1 }], grid: 4 },
      listen(50, 10, "Deck 1 has nothing left to say. Pull its fader down whenever you like."),
    ],
  },
  {
    id: "filter", name: "Filter sweep", family: "eq",
    about: "One knob that thins a track out until it is only a whisper of hi-hat, or muffles it as if you stood outside the club.",
    setup: { one: { track: "low-tide", place: "outro", plus: -40 }, two: { track: "night-bus", place: "groove", levels: { filter: 0.1 } }, match: true, round: 32 },
    steps: [
      start(8, "The Filter of deck 2 is turned left, so only its lowest rumble gets through. Start it on the phrase (K)."),
      { title: "Thin out deck 1", text: "Turn Filter to the right on deck 1, slowly, over four bars. The bass leaves first, then the body.", at: 16, acts: [{ do: "set", on: 1, what: "filter", to: 0.88, over: 20 }] },
      { title: "Open deck 2", text: "Turn the Filter of deck 2 back to the middle, so that it is fully open on the first beat of a bar. That is the release.", at: 36, acts: [{ do: "set", on: 2, what: "filter", to: 0.5, over: 4 }], grid: 4 },
      { title: "Let deck 1 go", text: "It is only air by now. Pull its fader down.", at: 44, acts: [{ do: "set", on: 1, what: "fader", to: 0, over: 4 }] },
      listen(48, 8, "The middle of the filter knob means off. Always bring it back there before the next record."),
    ],
  },
  {
    id: "drop", name: "Line up the drop", family: "music",
    about: "Start the new record exactly one break before the old one ends its best part. When one lets go, the other drops.",
    setup: { one: { track: "pylon", place: "outro", plus: -40 }, two: { track: "switchyard", place: "break", levels: { fader: 0 } }, match: true, round: 32 },
    steps: [
      start(8, "Deck 1 has one phrase left before its outro. Deck 2 waits at its break, which is one phrase long. Start it on the phrase (K) and they will arrive together."),
      { title: "Bring in the break", text: "A break has no drums, so it floats over deck 1. Raise the fader of deck 2 over four bars.", at: 8, acts: [{ do: "set", on: 2, what: "fader", to: 1, over: 20 }] },
      { title: "Let it drop", text: "On the first beat of the next phrase, pull the fader of deck 1 all the way down. Deck 2 drops at that very moment.", at: 40, acts: [{ do: "set", on: 1, what: "fader", to: 0, over: 0.5 }], grid: 4 },
      listen(41, 12, "You didn't add anything. You only counted."),
    ],
  },
  {
    id: "key", name: "Mix in key", family: "music",
    about: "When two tunes play at once, their notes have to agree. The wheel at the top left shows which keys do.",
    setup: { one: { track: "night-bus", place: "drop", plus: 24 }, two: { track: "static", place: "groove", levels: { fader: 0, low: 0 } }, round: 32 },
    steps: [
      { title: "Choose a track that fits", text: "Deck 1 is in A minor, which is 8A. Load a track onto deck 2 from the same place on the wheel or from next door: 8A, 7A, 9A or 8B, and close in tempo.", at: 0, acts: [{ do: "load" }] },
      { title: "Match and start", text: "Press Sync on deck 2 (L) if you like: here the lesson is the key. Then start it on the phrase (K).", at: 8, acts: [{ do: "tempo" }, { do: "play", on: 2 }], grid: 32 },
      { title: "Let the chords overlap", text: "Raise the fader of deck 2 and leave both tunes in. They should sound like one band.", at: 8, acts: [{ do: "set", on: 2, what: "fader", to: 1, over: 12 }] },
      listen(20, 16, "Hear how the chords lean on each other. Load a track marked as a clash and compare.", "Listen to both"),
      { title: "Swap the bass", text: "Finish as usual: trade the lows on the first beat of a bar (R and U).", at: 40, acts: [{ do: "set", on: 1, what: "low", to: 0, over: 1 }, { do: "set", on: 2, what: "low", to: 0.5, over: 1 }], grid: 4 },
    ],
  },
  {
    id: "double", name: "Double time", family: "music",
    about: "Hip-hop at 87 and drum and bass at 174 share the same pulse. One is simply counted twice as fast.",
    setup: { one: { track: "loose-change", place: "drop", plus: 24 }, two: { track: "signal-loss", place: "intro", levels: { fader: 0, low: 0 } }, match: true, round: 32 },
    steps: [
      start(8, "Deck 2 runs at twice the tempo of deck 1, so two of its beats fit inside each of yours. Start it on the phrase (K)."),
      { title: "Bring up the fast drums", text: "Raise the fader of deck 2. The heads keep nodding at the old speed while the feet hear the new one.", at: 8, acts: [{ do: "set", on: 2, what: "fader", to: 1, over: 12 }] },
      { title: "Change gear", text: "On the first beat of a bar, take the bass from deck 1 and give it to deck 2 (R and U).", at: 24, acts: [{ do: "set", on: 1, what: "low", to: 0, over: 0.5 }, { do: "set", on: 2, what: "low", to: 0.5, over: 0.5 }], grid: 4 },
      { title: "Clear deck 1", text: "Lower its fader over two bars. You have jumped 87 beats a minute and nobody stumbled.", at: 26, acts: [{ do: "set", on: 1, what: "fader", to: 0, over: 8 }] },
      listen(34, 8, "It works in the other direction too, when a room needs to rest."),
    ],
  },
  {
    id: "loop", name: "Loop it out", family: "loops",
    about: "When a track is about to end and you aren't ready, hold on to four beats of it. The loop buys you all the time you need.",
    setup: { one: { track: "lantern", place: "outro", plus: 24 }, two: { track: "night-bus", place: "intro", levels: { fader: 0 } }, match: true, round: 32 },
    steps: [
      { title: "Catch four beats", text: "Press Loop on deck 1 (F) on the first beat of a bar. The same four beats now go round for as long as you want.", at: 8, acts: [{ do: "loop", on: 1, beats: 4 }], grid: 4 },
      { title: "Start deck 2", text: "No phrase to wait for now, only the bar. Start deck 2 on any first beat (K).", at: 16, acts: [{ do: "play", on: 2 }], grid: 4 },
      { title: "Bring deck 2 up", text: "Raise its fader in your own time. The loop will wait.", at: 16, acts: [{ do: "set", on: 2, what: "fader", to: 1, over: 12 }] },
      { title: "Take the loop out", text: "Lower the fader of deck 1. Then press Loop again to let it go, ready for the next record.", at: 32, acts: [{ do: "set", on: 1, what: "fader", to: 0, over: 8 }] },
      listen(40, 8, "Loop a part with only drums. A loop of a melody soon gives itself away."),
    ],
  },
  {
    id: "roll", name: "Loop roll", family: "loops",
    about: "Cut a loop in half again and again. It stutters faster and faster, and the whole room leans forward.",
    setup: { one: { track: "switchyard", place: "groove", plus: 24 }, two: { track: "pylon", place: "drop" }, cross: 0, match: true, round: 32 },
    steps: [
      { title: "Loop four beats", text: "Press Loop on deck 1 (F) on the first beat of a bar.", at: 8, acts: [{ do: "loop", on: 1, beats: 4 }], grid: 4 },
      { title: "Halve it", text: "Press ½ on deck 1. Two beats now.", at: 16, acts: [{ do: "loop", on: 1, beats: 2 }] },
      { title: "And again", text: "One beat. It sounds like a heart speeding up.", at: 20, acts: [{ do: "loop", on: 1, beats: 1 }] },
      { title: "Half a beat", text: "As short as it needs to be. Don't stay long.", at: 22, acts: [{ do: "loop", on: 1, beats: 0.5 }] },
      { title: "Drop", text: "Throw the crossfader to the right (H) and hit the Drop pad of deck 2 (0) at the same time.", at: 24, acts: [{ do: "cross", to: 1 }, { do: "pad", on: 2, place: "drop" }] },
      listen(24, 12, "Tension, then release. Once or twice in a night is enough."),
    ],
  },
  {
    id: "cues", name: "Cue jumps", family: "loops",
    about: "The pads jump to marked places in a track. Hit them in time and you rearrange the song while it plays.",
    setup: { one: { track: "corner-shop", place: "groove" }, two: { track: "low-tide", place: "intro", levels: { fader: 0 } }, match: true, round: 32 },
    steps: [
      listen(0, 12, "Deck 1 plays its groove. The pads below the platter hold four places: Intro, Groove, Break and Drop.", "Find the pads"),
      { title: "Jump to the drop", text: "Hit the Drop pad of deck 1 (4) on the first beat of a bar.", at: 16, acts: [{ do: "pad", on: 1, place: "drop" }], grid: 4 },
      { title: "Back to the groove", text: "And back with the Groove pad (2), again on the one. The beat never breaks, because the pads keep your place inside it.", at: 24, acts: [{ do: "pad", on: 1, place: "groove" }], grid: 4 },
      { title: "Drop, twice as soon", text: "Drop again (4), after only one bar this time.", at: 28, acts: [{ do: "pad", on: 1, place: "drop" }], grid: 4 },
      { title: "Into the break", text: "Finish on the Break (3). You have just written a new arrangement.", at: 32, acts: [{ do: "pad", on: 1, place: "break" }], grid: 4 },
      listen(32, 10, "Before a set, DJs mark every record like this, so they never have to search."),
    ],
  },
  {
    id: "echo", name: "Echo out", family: "tricks",
    about: "Let the old track dissolve into its own echo. Behind that cloud you can start anything, at any speed and in any key.",
    setup: { one: { track: "night-bus", place: "drop", plus: 24 }, two: { track: "loose-change", place: "drop" }, round: 32 },
    steps: [
      { title: "Switch on the echo", text: "Press Echo on deck 1 (T) near the end of a bar. Each beat now leaves a trail.", at: 6, acts: [{ do: "echo", on: 1, to: true }] },
      { title: "Pull the fader", text: "On the first beat of a bar, drop the fader of deck 1 in one go. The track is gone, and its echo keeps falling.", at: 8, acts: [{ do: "set", on: 1, what: "fader", to: 0, over: 0.5 }], grid: 4 },
      { title: "Start the new one", text: "Let the echo fade for a moment, then press Play on deck 2 (K). From 122 bpm to 87, and it makes sense.", at: 14, acts: [{ do: "play", on: 2 }] },
      listen(14, 12, "Use it when you want to change direction and no blend would work."),
    ],
  },
  {
    id: "spin", name: "Backspin", family: "tricks",
    about: "Throw the platter backwards and let the next record hit as it dies away. A full stop with an exclamation mark.",
    setup: { one: { track: "undertow", place: "groove", plus: 24 }, two: { track: "signal-loss", place: "drop" }, cross: 0.5, match: true, round: 32 },
    steps: [
      listen(0, 6, "Wait for the last bar of a phrase. A backspin belongs at the end of a sentence.", "Wait for the end"),
      { title: "Throw it back", text: "Grab the platter of deck 1, flick it hard to the left and let go. B does it from the keyboard.", at: 6, acts: [{ do: "spin", on: 1 }] },
      { title: "Hit the drop", text: "Straight away: press the Drop pad of deck 2 (0) and pull the fader of deck 1 down.", at: 8, acts: [{ do: "pad", on: 2, place: "drop" }, { do: "set", on: 1, what: "fader", to: 0, over: 0.5 }] },
      listen(9, 16, "Loud, cheap and wonderful. Save it for a moment that deserves it."),
    ],
  },
  {
    id: "scratch", name: "Baby scratch", family: "tricks",
    about: "Forwards and back with the hand on the record. The first scratch anyone learns, and every other one is built from it.",
    setup: { one: { track: "loose-change", place: "groove", playing: true, levels: { fader: 0.75 } }, two: { track: "rooftop", place: "drop", levels: { fader: 1, low: 0.3 } }, match: true, round: 32 },
    steps: [
      listen(0, 8, "Deck 1 gives you the beat. Deck 2 is parked at the first hit of its drop, and that hit is your voice.", "Feel the beat"),
      { title: "Push and pull", text: "Hold the platter of deck 2 and rub it forwards and back in time: push, pull, push, pull. Eight times. The hand makes the rhythm, not the fader.", at: 8, acts: [{ do: "scratch", on: 2, times: 8 }] },
      { title: "Let it go", text: "Hit the Drop pad of deck 2 (0) on the first beat of a bar and let the record run.", at: 24, acts: [{ do: "pad", on: 2, place: "drop" }], grid: 4 },
      listen(24, 8, "Next, close the fader on every pull so that only the push is heard. That is the forward scratch."),
    ],
  },
];
export const moveById = (id: string) => MOVES.find((m) => m.id === id) ?? MOVES[0];
/** Same order as on screen, so the arrow keys follow the eye. */
export const MOVE_ORDER = MOVE_FAMILIES.flatMap((f) => MOVES.filter((m) => m.family === f.id));

/** How long the demonstration lasts, in beats. */
export const lengthOf = (m: Move) => Math.max(...m.steps.flatMap((s) => s.acts.map((a) => s.at + ("over" in a && a.over ? a.over : 0) + (a.do === "wait" ? a.beats : 0)))) + 4;

export type Shot = Levels & { heard: boolean };
/** Where every control of a deck stands at one moment of the demonstration, worked out from its steps. */
export function shotAt(m: Move, deck: DeckId, beat: number): Shot {
  const from = deck === 1 ? m.setup.one : m.setup.two;
  const now: Levels = { ...FLAT, ...from.levels };
  let cross = m.setup.cross ?? 0.5;
  let playing = deck === 1 || !!from.playing;
  for (const s of m.steps) for (const a of s.acts) {
    if (s.at > beat) continue;
    const share = "over" in a && a.over ? Math.min(1, (beat - s.at) / a.over) : 1;
    if (a.do === "set" && a.on === deck) now[a.what] += (a.to - now[a.what]) * share;
    if (a.do === "cross") cross += (a.to - cross) * share;
    if ((a.do === "play" || a.do === "pad") && a.on === deck) playing = true;
  }
  return { ...now, fader: now.fader * crossGain(deck, cross), heard: playing };
}
/** Both sides are at full volume in the middle, as on a mixer set up for blending. */
export const crossGain = (deck: DeckId, cross: number) => Math.min(1, 2 * (deck === 1 ? 1 - cross : cross));
/** How much of one band is left after the EQ and the filter, from 0 to 1. */
export function bandLeft(s: Levels, band: Band) {
  const knob = Math.min(1, s[band] * 2);
  const [low, high] = [Math.max(0, (0.5 - s.filter) * 2), Math.max(0, (s.filter - 0.5) * 2)];
  const cut = { low: high * 1.6, mid: Math.max(high * 1.6 - 0.55, low * 1.7 - 0.55), high: low * 1.8 }[band];
  return knob * Math.max(0, 1 - Math.max(0, cut)) * s.fader;
}

/** How long a tune has left, as a DJ reads it. */
export const clockTime = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
