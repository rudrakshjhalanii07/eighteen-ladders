import { audio, type Sound } from "./audio";

export type Mode = "play" | "juggle" | "build" | "ear";
export type Backing = "chords" | "arpeggio" | "drone" | "click";

/** `line` is shown for a moment when the control is used, so it has to fit beside the title. `more` belongs to the guide. */
type Meaning = { name: string; line: string; more: string };

export const MODE_WORDS: Record<Mode, Meaning> = {
  play: { name: "Play", line: "Play: no rules and no score. Press any key, try a scale, or start the band.", more: "No rules and no score. Pick a scale, press the coloured notes in any order, and let the band play underneath." },
  juggle: { name: "Juggle", line: "", more: "A timing game. A ball falls towards a note, and you play that note as it lands to throw it back up. More balls join as you go, but they land one at a time, so just follow the coloured one. Three drops end the run." },
  build: { name: "Build", line: "", more: "A puzzle. The colours are hidden and you find the notes of the scale yourself, then check your answer." },
  ear: { name: "Ear", line: "", more: "A listening quiz. You hear a scale and choose which of four it was. It gets easier with practice, even if you start by guessing." },
};

export const SOUND_WORDS: Record<Sound, Meaning> = {
  piano: { name: "Piano", line: "Piano: small hammers hit strings. A clear start, then a slow fade.", more: "Small hammers hit strings. Each note starts clearly and then slowly fades." },
  vibes: { name: "Vibraphone", line: "Vibraphone: metal bars struck with soft mallets. Mellow and shimmering, common in jazz.", more: "Metal bars laid out like a piano and struck with soft mallets. Mellow and shimmering, and common in jazz." },
  strings: { name: "Strings", line: "Strings: violins and cellos played with a bow. Notes hold instead of fading.", more: "Violins and cellos played with a bow. Notes hold instead of fading, so they blend into each other." },
  steel: { name: "Steel", line: "Steel: the metal strings of most acoustic guitars. Bright, and they ring for a long time.", more: "The metal strings of most acoustic guitars. Bright, and they ring for a long time." },
  nylon: { name: "Nylon", line: "Nylon: the soft strings of a classical guitar. Warmer and rounder than steel.", more: "The soft strings of a classical guitar. Warmer and rounder than steel, and they fade sooner." },
  bansuri: { name: "Bansuri", line: "Bansuri: the bamboo flute of India. Breathy and warm, and its notes slide into each other.", more: "The bamboo flute of India, with six holes and no keys. Breathy and warm. Bare fingers let its notes slide into each other." },
  silver: { name: "Silver", line: "Silver: the modern concert flute. Clear and singing, with a gentle vibrato.", more: "The modern concert flute. Clear and singing, with a gentle vibrato that arrives once the note has settled." },
  wood: { name: "Wood", line: "Wood: the same keys on a wooden tube, as in older orchestras. Darker and rounder.", more: "The same keys on a tube of dark African blackwood, the way many were built before silver took over. Darker and rounder, with less vibrato." },
  airy: { name: "Airy", line: "Airy: a wider stream of breath, as jazz and film players use.", more: "The player lets more breath past the edge, so you hear air around the note. Common in jazz and film music." },
  muted: { name: "Muted", line: "Muted: the hand rests on the strings, so each note is a short thud instead of a ring.", more: "The side of the hand rests on the strings, so each note is a short thud instead of a ring. Good for hearing rhythm." },
};

export const BACKING_WORDS: Record<Backing, Meaning> = {
  chords: { name: "Chords", line: "Chords: several notes sounded together and held, with a low note underneath.", more: "Several notes sounded together and held, with a low note underneath. The fullest sound, and the easiest to play over." },
  arpeggio: { name: "Arpeggio", line: "Arpeggio: the notes of each chord played one after another instead of together.", more: "The same chords, but their notes come one after another instead of together. It feels lighter and keeps moving." },
  drone: { name: "Drone", line: "Drone: the home note, held without a break. Listen to how each note you play sits against it.", more: "The home note, held without a break. Some notes rub against it and others settle into it, which is how a scale gets its mood." },
  click: { name: "Click", line: "Click: a steady tick and nothing else, to help you keep time.", more: "A steady tick and nothing else. The first of every four is stronger. Musicians call this a metronome and practise with it to keep time." },
};

export const TEMPO_LINE = "Bpm is beats per minute, the speed of the music. 60 is one beat a second, and 120 is two.";

/** Moves a pitch class into the octave starting at `low`. */
export const fold = (pc: number, low: number) => low + ((((pc - low) % 12) + 12) % 12);

/** One beat of accompaniment. `start` voices the chord afresh, which otherwise happens on the first of four beats. */
export function playBacking(backing: Backing, pcs: number[], inBar: number, t: number, seconds: number, start = inBar === 0) {
  if (backing === "click") audio.click(t, inBar === 0);
  if (backing === "click" || backing === "drone") return;
  const voices = pcs.map((pc) => fold(pc, 52));
  if (start) {
    audio.bass(fold(pcs[0], 36), t, (4 - inBar) * seconds);
    if (backing === "chords") audio.chord(voices, t, (4 - inBar) * seconds * 0.94);
  }
  if (backing === "arpeggio") {
    const up = [...voices].sort((x, y) => x - y);
    const line = [...up, up[0] + 12];
    audio.pluck(line[(inBar * 2) % line.length], t);
    audio.pluck(line[(inBar * 2 + 1) % line.length], t + seconds / 2);
  }
}
