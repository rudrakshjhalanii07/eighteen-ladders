import { useSyncExternalStore } from "react";
import { audio } from "./audio";
import {
  DECKS, FLAT, MOVES, MOVE_ORDER, PADS, PHRASE, PLACES, REACH, crossGain, fitOf, lengthOf, matchOf, moveById, otherDeck,
  type Act, type Band, type Control, type DeckId, type Levels, type Move, type Place, type Track,
} from "./dj";
import { findBeat, findKey } from "./dj-analyse";
import { engine } from "./dj-engine";
import { TRACKS, finish, press, type Peaks, type Pressing } from "./dj-tracks";

export type DjMode = "play" | "learn" | "build" | "ear";
export const DJ_MODES: { id: DjMode; name: string; more: string }[] = [
  { id: "play", name: "Play", more: "Two decks and a box of records, with nobody keeping score. Choose a move above and the app performs it on the console, so you can see which hand goes where." },
  { id: "learn", name: "Learn", more: "The same move, one step at a time, with your hands. The app sets up both decks, waits for you, and tells you how close to the beat you were. Deck 1 goes round until you are ready." },
  { id: "build", name: "Build", more: "Put records in an order that makes sense. Between every two you see how far apart they are in speed and key, and you can hear the change or practise it." },
  { id: "ear", name: "Ear", more: "Short listening tests for the things a DJ has to hear: which deck is early, which one is faster, what the EQ took away, and whether two keys agree." },
];

export type DeckState = {
  track: string | null; busy: boolean; playing: boolean;
  /** Where the tempo slider is, from -1 to 1. */
  tempo: number;
  levels: Levels;
  phones: boolean; echo: boolean; lock: boolean;
  /** Length of the loop that is running, in beats. */
  loop: number | null;
  /** Where Cue goes back to, in beats. */
  point: number;
};
export type Lesson = { step: number; phase: "ready" | "play" | "done"; done: boolean[]; note: string | null; good: boolean };
type Question = "timing" | "speed" | "band" | "key";
export type Quiz = { ask: Question; title: string; text: string; options: { id: string; name: string }[]; answer: string; guess: string | null; why: string; streak: number; round: number };

export type DjState = {
  mode: DjMode; moveId: string;
  decks: Record<DeckId, DeckState>;
  cross: number;
  /** What the player listens through. With headphones the two ears hear different things. */
  out: "room" | "phones";
  /** The step being performed, or null when the app isn't playing. */
  watching: number | null;
  /** The decks are being prepared. */
  setting: boolean;
  lesson: Lesson;
  quiz: Quiz | null;
  tracks: Track[];
  set: string[];
  learned: Record<string, true>;
  told: string | null;
};

const FRESH: Lesson = { step: 0, phase: "ready", done: [], note: null, good: true };
const deck = (track: string): DeckState => ({ track, busy: false, playing: false, tempo: 0, levels: FLAT, phones: false, echo: false, lock: true, loop: null, point: 0 });
const START: DjState = {
  mode: "play", moveId: "one", decks: { 1: deck("night-bus"), 2: { ...deck("lantern"), phones: true } }, cross: 0.5, out: "room", watching: null, setting: false,
  lesson: FRESH, quiz: null, tracks: TRACKS, set: ["loose-change", "mirror-room", "night-bus", "lantern"], learned: {}, told: null,
};
const SET_KEY = "eighteen-ladders:dj-set";
const LEARNED_KEY = "eighteen-ladders:moves-learned";
const read = <T,>(key: string): T | null => {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") as T | null; } catch { return null; }
};
const write = (key: string, value: unknown) => {
  // Private browsing: it still lasts for this visit.
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* nothing to do */ }
};
const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Is a control where a step wants it? The ends and the middle of a knob are easy to hit. */
const near = (v: number, to: number) => (to <= 0.05 ? v <= 0.06 : to >= 0.8 ? v >= to - 0.09 : Math.abs(v - to) <= 0.07);
/** Loops run from a quarter of a beat to eight bars. */
const LOOPS = [0.25, 0.5, 1, 2, 4, 8, 16, 32];

type Slide = { from: number; to: number; at: number; over: number; put: (v: number) => void };

/** The hands behind the console: yours, or the app's when it shows a move. */
class DjMachine {
  private state = START;
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setInterval> | undefined;
  /** Finished tracks. A few are kept, so going back to one takes no time. */
  private pressed = new Map<string, Promise<Pressing>>();
  private drawn = new Map<string, Peaks>();
  private files = new Map<string, File>();
  private serial: Record<DeckId, number> = { 1: 0, 2: 0 };
  /** Goes up with every new setup, so that an older one still loading gives way. */
  private turn = 0;
  private slides: Slide[] = [];
  /** A demonstration: when it began on the audio clock, how long a beat is, and what is still to come. */
  private show: { move: Move; t0: number; beat: number; left: { at: number; act: Act }[] } | null = null;
  private rubbing: { deck: DeckId; base: number; t0: number; beat: number; until: number } | null = null;
  private stepSince = 0;
  private steady = 0;
  private bent: Record<DeckId, number> = { 1: 0, 2: 0 };
  /** Hands on a platter: where it was grabbed, and how often it has changed direction. */
  private grip: Record<DeckId, { from: number; at: number; way: number; far: number; turns: number } | null> = { 1: null, 2: null };
  private peeking: Record<DeckId, boolean> = { 1: false, 2: false };
  private told: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    engine.onStop = (d) => {
      this.setDeck(d, { playing: false });
      if (this.state.lesson.phase === "play") this.note(`Deck ${d} has run out of record. Press Start again to set the lesson up afresh.`, false);
    };
    engine.onRenew = () => { this.stop(); void this.fill(); };
  }

  // Store -------------------------------------------------------------------------

  subscribe = (l: () => void) => { this.listeners.add(l); return () => void this.listeners.delete(l); };
  get = () => this.state;
  private set(next: Partial<DjState>) { this.state = { ...this.state, ...next }; this.listeners.forEach((l) => l()); }
  private setDeck(d: DeckId, next: Partial<DeckState>) { this.set({ decks: { ...this.state.decks, [d]: { ...this.state.decks[d], ...next } } }); }
  private setLesson(next: Partial<Lesson>) { this.set({ lesson: { ...this.state.lesson, ...next } }); }
  private note(note: string | null, good = true) { this.setLesson({ note, good }); }
  private say(told: string) { clearTimeout(this.told); this.set({ told }); this.told = setTimeout(() => this.set({ told: null }), 9000); }

  restore() {
    const own = read<string[]>(SET_KEY)?.filter((id) => TRACKS.some((t) => t.id === id));
    const learned = read<Record<string, true>>(LEARNED_KEY);
    this.set({ ...(own?.length ? { set: own } : {}), ...(learned ? { learned } : {}) });
  }

  trackOf(d: DeckId) { return this.track(this.state.decks[d].track); }
  track(id: string | null) { return this.state.tracks.find((t) => t.id === id); }
  peaksOf(d: DeckId) { const id = this.state.decks[d].track; return id ? this.drawn.get(id) : undefined; }
  move() { return moveById(this.state.moveId); }

  // Time ----------------------------------------------------------------------------

  /** Where a deck is, in beats of its own track. As it is heard, unless `raw`. */
  beatAt(d: DeckId, raw = false) {
    const t = this.trackOf(d);
    return t ? ((engine.at(d, raw ? 0 : audio.lag) - t.offset) * t.bpm) / 60 : 0;
  }
  private seconds(t: Track, beat: number) { return t.offset + (beat * 60) / t.bpm; }
  bpmOf(d: DeckId) { return (this.trackOf(d)?.bpm ?? 120) * (1 + this.state.decks[d].tempo * REACH); }
  /** How far deck 2 is ahead of deck 1, in milliseconds. Behind is negative. */
  apart() {
    const { ratio } = matchOf(this.bpmOf(1), this.bpmOf(2));
    // Against the slower of the two, every other beat of the faster one has a partner.
    const [one, two] = ratio >= 1 ? [this.beatAt(1, true) * ratio, this.beatAt(2, true)] : [this.beatAt(1, true), this.beatAt(2, true) / ratio];
    const d = two - one;
    return ((d - Math.round(d)) * 60000) / (this.bpmOf(1) * Math.max(1, ratio));
  }

  // Records --------------------------------------------------------------------------

  private pressing(id: string) {
    let made = this.pressed.get(id);
    if (!made) {
      made = this.files.has(id) ? this.decode(this.files.get(id)!).then(({ l, r }) => finish(l, r, engine.rate)) : press(id, engine.rate);
      void made.then((p) => this.drawn.set(id, p.peaks), () => this.pressed.delete(id));
    }
    // The one used last goes to the back of the row. The front ones are forgotten.
    this.pressed.delete(id);
    this.pressed.set(id, made);
    for (const old of [...this.pressed.keys()].slice(0, -4)) this.pressed.delete(old);
    return made;
  }
  /** Puts a record on a deck and parks it at a beat. Answers whether it is still wanted there. */
  async load(d: DeckId, id: string, beat = 0, byHand = true) {
    const serial = ++this.serial[d];
    if (byHand && this.state.watching !== null) this.endShow();
    this.setDeck(d, { track: id, busy: true, playing: false, loop: null, echo: false, point: beat });
    try {
      await engine.open();
      engine.pause(d);
      const p = await this.pressing(id);
      if (serial !== this.serial[d]) return false;
      const t = this.track(id)!;
      engine.load(d, p);
      engine.jump(d, this.seconds(t, beat));
      this.apply(d);
      this.setDeck(d, { busy: false });
      return true;
    } catch {
      if (serial === this.serial[d]) { this.setDeck(d, { busy: false }); this.say("That record couldn't be put on the deck. Try again, or choose another one."); }
      return false;
    }
  }
  /** The records that are on the decks when the page opens. */
  async fill() {
    const { decks } = this.state;
    await Promise.all(DECKS.map((d) => (decks[d].track && !decks[d].playing ? this.load(d, decks[d].track!, decks[d].point, false) : null)));
  }
  /** Sends every control of a deck to the sound. */
  private apply(d: DeckId) {
    const s = this.state.decks[d];
    (Object.keys(s.levels) as Control[]).forEach((c) => this.send(d, c, s.levels[c]));
    engine.setTempo(d, s.tempo);
    engine.setLock(d, s.lock);
    engine.cue(d, s.phones);
    engine.cross(d, crossGain(d, this.state.cross));
    engine.echo(d, s.echo, 60 / this.bpmOf(d));
    engine.setPhones(this.state.out === "phones");
    engine.pan(d, 0);
  }
  private send(d: DeckId, c: Control, v: number) {
    if (c === "fader") engine.fader(d, v);
    else if (c === "filter") engine.filter(d, v);
    else engine.band(d, c as Band, v);
  }

  private async decode(file: File) {
    await engine.open();
    const b = await audio.desk().ctx.decodeAudioData(await file.arrayBuffer());
    const l = b.getChannelData(0) as Float32Array<ArrayBuffer>;
    return { l, r: b.numberOfChannels > 1 ? (b.getChannelData(1) as Float32Array<ArrayBuffer>) : l };
  }
  /** Reads songs from the player's own computer. Nothing is sent anywhere. */
  async add(files: Iterable<File>) {
    for (const file of files) {
      const name = file.name.replace(/\.[^.]+$/, "").replace(/_/g, " ").slice(0, 60);
      clearTimeout(this.told);
      this.set({ told: `Reading ${name}: finding its tempo, its beats and its key.` });
      try {
        const { l, r } = await this.decode(file);
        const mono = l.map((v, i) => (v + r[i]) / 2);
        const { bpm, offset } = await findBeat(mono, engine.rate);
        const key = await findKey(mono, engine.rate);
        const made = await finish(l, r, engine.rate);
        const id = `own-${file.name}-${file.size}`;
        this.files.set(id, file);
        this.pressed.set(id, Promise.resolve(made));
        this.drawn.set(id, made.peaks);
        const beats = Math.floor(((l.length / engine.rate - offset) * bpm) / 60);
        const t: Track = { id, name, style: "Yours", bpm, ...key, beats, offset, places: placesIn(made.peaks, bpm, offset, beats), own: true };
        this.set({ tracks: [...this.state.tracks.filter((x) => x.id !== id), t] });
        this.say(`${name} is in the box: ${Math.round(bpm * 10) / 10} bpm. If the beat marks don't sit on the kicks, load it and set them right under the list.`);
      } catch {
        this.say(`${name} can't be read. MP3, M4A, WAV and FLAC files usually work.`);
      }
    }
  }
  /** Corrects what was worked out about a song. */
  regrid(d: DeckId, change: "here" | "half" | "double") {
    const t = this.trackOf(d);
    if (!t?.own) return;
    const at = engine.at(d, audio.lag);
    const factor = change === "half" ? 0.5 : change === "double" ? 2 : 1;
    const bpm = t.bpm * factor;
    // Beat one is wherever the needle is now, and the count reaches back from there to the start of the song.
    const phrase = (PHRASE * 60) / bpm;
    const offset = change === "here" ? at % phrase : t.offset;
    const scale = (beat: number) => Math.max(0, Math.round((beat * factor) / PHRASE) * PHRASE);
    const next: Track = { ...t, bpm, offset, beats: Math.floor(t.beats * factor), places: Object.fromEntries(PLACES.map((p) => [p, scale(t.places[p])])) as Track["places"] };
    this.set({ tracks: this.state.tracks.map((x) => (x.id === t.id ? next : x)) });
    DECKS.forEach((x) => { if (this.state.decks[x].track === t.id) this.setDeck(x, { point: this.state.decks[x].point * factor }); });
    this.say(change === "here" ? "The beat marks now start from this point." : `Now counted at ${Math.round(bpm * 10) / 10} bpm.`);
  }

  // Hands on the decks ------------------------------------------------------------------

  /** Every touch of the player's comes through here, so that a demonstration lets go of the console at once. */
  private touch() {
    audio.wake();
    if (this.state.watching !== null) this.endShow();
    this.run();
  }

  play(d: DeckId) {
    this.touch();
    const s = this.state.decks[d];
    if (!s.track || s.busy) return;
    if (s.playing) { engine.pause(d); this.setDeck(d, { playing: false }); return; }
    const t = this.trackOf(d)!;
    if (engine.at(d) * t.bpm / 60 >= t.beats) engine.jump(d, this.seconds(t, s.point));
    const from = this.beatAt(d, true);
    let start: number | undefined;
    let when: number | undefined;
    const act = this.wanted("play", d);
    if (act) {
      const verdict = this.judge(d);
      if (!verdict.ok) { this.note(verdict.text, false); return; }
      const { ratio } = matchOf(this.bpmOf(1), this.bpmOf(2));
      if (!this.move().setup.raw && verdict.off !== null) {
        // The step is done, so the last few milliseconds are tidied up for the sake of the next one.
        const late = verdict.off * ratio;
        if (late >= 0) start = this.seconds(t, from + late);
        else when = engine.now + (-verdict.off * 60) / this.bpmOf(1);
      }
      this.note(verdict.text);
    }
    engine.play(d, start, when);
    this.setDeck(d, { playing: true });
    if (act) this.mark(act.i);
  }
  /** Stops and goes back. On a stopped deck it plays for as long as it is held, or marks a new place. */
  cueDown(d: DeckId) {
    this.touch();
    const s = this.state.decks[d];
    const t = this.trackOf(d);
    if (!t || s.busy) return;
    if (s.playing) { engine.pause(d); engine.jump(d, this.seconds(t, s.point)); this.setDeck(d, { playing: false }); return; }
    const at = this.beatAt(d, true);
    if (Math.abs(at - s.point) > 0.06) { this.setDeck(d, { point: Math.max(0, at) }); return; }
    this.peeking[d] = true;
    engine.play(d);
  }
  cueUp(d: DeckId) {
    if (!this.peeking[d]) return;
    this.peeking[d] = false;
    // Play was pressed in the meantime: the record runs on.
    if (this.state.decks[d].playing) return;
    engine.pause(d);
    engine.jump(d, this.seconds(this.trackOf(d)!, this.state.decks[d].point));
  }

  setControl(d: DeckId, c: Control, v: number) { this.touch(); this.put(d, c, clamp(v)); }
  private put(d: DeckId, c: Control, v: number) {
    this.send(d, c, v);
    this.setDeck(d, { levels: { ...this.state.decks[d].levels, [c]: v } });
  }
  setCross(v: number) { this.touch(); this.putCross(clamp(v)); }
  private putCross(cross: number) { DECKS.forEach((d) => engine.cross(d, crossGain(d, cross))); this.set({ cross }); }
  setTempo(d: DeckId, v: number) { this.touch(); this.putTempo(d, clamp(v, -1, 1)); }
  private putTempo(d: DeckId, tempo: number) { engine.setTempo(d, tempo); this.setDeck(d, { tempo }); }
  /** Changes the tempo by so many beats a minute. */
  addBpm(d: DeckId, by: number) {
    const t = this.trackOf(d);
    if (t) this.setTempo(d, ((Math.round((this.bpmOf(d) + by) * 10) / 10) / t.bpm - 1) / REACH);
  }
  /** The bass out, or back in. */
  killBass(d: DeckId) { this.setControl(d, "low", this.state.decks[d].levels.low > 0.25 ? 0 : 0.5); }
  toggleLock(d: DeckId) { const lock = !this.state.decks[d].lock; engine.setLock(d, lock); this.setDeck(d, { lock }); this.say(lock ? "Key lock is on: the notes keep their pitch when the tempo changes." : "Key lock is off: faster is higher and slower is lower, as on vinyl."); }
  togglePhones(d: DeckId) { this.touch(); const phones = !this.state.decks[d].phones; engine.cue(d, phones); this.setDeck(d, { phones }); }
  setOut(out: "room" | "phones") {
    audio.wake();
    engine.setPhones(out === "phones");
    this.set({ out });
    this.say(out === "phones" ? "Headphones: your left ear hears the deck whose headphone button is lit, even with its fader down. Your right ear hears what the room hears." : "Speakers: you hear what the room hears.");
  }
  toggleEcho(d: DeckId) { this.touch(); this.putEcho(d, !this.state.decks[d].echo); }
  private putEcho(d: DeckId, echo: boolean) { engine.echo(d, echo, 60 / this.bpmOf(d)); this.setDeck(d, { echo }); }

  sync(d: DeckId) {
    this.touch();
    const { mode, lesson } = this.state;
    if (mode === "learn" && lesson.phase === "play" && this.move().setup.raw) { this.note("Sync is off here. Doing this by hand is the lesson.", false); return; }
    const o = otherDeck(d);
    const [mine, theirs] = [this.trackOf(d), this.trackOf(o)];
    if (!mine || !theirs) return;
    const { change, ratio } = matchOf(this.bpmOf(o), mine.bpm);
    if (Math.abs(change) > REACH) { this.say(`These two are too far apart. The slider reaches 8% and this needs ${Math.round(Math.abs(change) * 100)}%.`); return; }
    this.putTempo(d, change / REACH);
    if (!this.state.decks[1].playing || !this.state.decks[2].playing) return;
    const off = this.beatAt(o, true) * ratio - this.beatAt(d, true);
    engine.shift(d, ((off - Math.round(off)) * 60) / mine.bpm);
  }

  /** Four beats round and round, from the beat that is sounding. Pressed again, it lets go. */
  toggleLoop(d: DeckId) { this.touch(); this.putLoop(d, this.state.decks[d].loop ? null : 4); }
  /** A loop of a chosen length. The same pad lets it go again. */
  loopOf(d: DeckId, beats: number) { this.touch(); this.putLoop(d, this.state.decks[d].loop === beats ? null : beats); }
  sizeLoop(d: DeckId, by: -1 | 1) {
    this.touch();
    const now = this.state.decks[d].loop;
    this.putLoop(d, now ? LOOPS[clamp(LOOPS.indexOf(now) + by, 0, LOOPS.length - 1)] : by < 0 ? 2 : 8);
  }
  private loopFrom: Record<DeckId, number> = { 1: 0, 2: 0 };
  /** The beat a running loop goes back to. */
  loopAt(d: DeckId) { return this.loopFrom[d]; }
  private putLoop(d: DeckId, beats: number | null, from?: number) {
    const t = this.trackOf(d);
    if (!t) return;
    if (beats === null) engine.loop(d, null);
    else {
      if (from !== undefined) this.loopFrom[d] = from;
      // A tap slightly early means the beat that is about to come.
      else if (!this.state.decks[d].loop) this.loopFrom[d] = Math.floor(this.beatAt(d) + 0.3);
      engine.loop(d, { from: this.seconds(t, this.loopFrom[d]), to: this.seconds(t, this.loopFrom[d] + beats) });
    }
    this.setDeck(d, { loop: beats });
  }

  /** Jumps to a marked place and keeps its position within the beat. `mark` puts the mark here instead. */
  pad(d: DeckId, place: Place, mark = false) {
    this.touch();
    const t = this.trackOf(d);
    const s = this.state.decks[d];
    if (!t || s.busy) return;
    if (mark) {
      const beat = Math.max(0, Math.round(this.beatAt(d)));
      this.set({ tracks: this.state.tracks.map((x) => (x.id === t.id ? { ...x, places: { ...x.places, [place]: beat } } : x)) });
      this.say(`The pad now goes to bar ${Math.floor(beat / 4) + 1}.`);
      return;
    }
    const act = this.wanted("pad", d);
    if (act && (act.act as Act & { do: "pad" }).place === place) { const { text } = this.judge(d); this.note(text); this.mark(act.i); }
    this.leap(d, place);
  }
  private leap(d: DeckId, place: Place, when?: number) {
    const t = this.trackOf(d)!;
    const s = this.state.decks[d];
    if (s.loop) this.putLoop(d, null);
    const at = this.beatAt(d, true);
    // A tap a little before the beat still means that beat.
    let into = s.playing && when === undefined ? at - Math.floor(at) : 0;
    if (into > 0.6) into -= 1;
    const o = otherDeck(d);
    if (!s.playing && when === undefined && this.state.decks[o].playing && Math.abs(matchOf(this.bpmOf(o), this.bpmOf(d)).change) < 0.002) { const b = this.beatAt(o, true); into = b - Math.floor(b + 0.4); }
    const to = this.seconds(t, Math.max(0, t.places[place] + into));
    engine.play(d, to, when);
    this.setDeck(d, { playing: true });
  }

  /** A push on the rim, as a share of the speed. Zero lets go. */
  nudge(d: DeckId, by: number) {
    if (by) this.touch();
    this.bent[d] = by;
    engine.bend(d, by);
  }
  /** A hand on the platter. `turn` is how far it has moved since, in whole turns. */
  grab(d: DeckId) {
    this.touch();
    if (this.state.decks[d].busy) return;
    const at = engine.at(d);
    this.grip[d] = { from: at, at, way: 0, far: at, turns: 0 };
    engine.hand(d, at);
  }
  turnBy(d: DeckId, turn: number) {
    const g = this.grip[d];
    if (!g) return;
    // One turn of a record at 33 lasts 1.8 seconds.
    const at = Math.max(0, g.from + turn * 1.8);
    const way = Math.sign(at - g.far);
    if (Math.abs(at - g.far) > 0.025) {
      if (way && way !== g.way) { if (g.way) g.turns++; g.way = way; }
      g.far = at;
    }
    g.at = at;
    engine.hand(d, at);
    const act = this.wanted("scratch", d);
    // Forwards and back is two changes of direction.
    if (act && g.turns >= (act.act as Act & { do: "scratch" }).times * 2 - 1) this.mark(act.i);
  }
  release(d: DeckId) {
    if (!this.grip[d]) return;
    this.grip[d] = null;
    engine.hand(d, null);
    if (engine.speed(d) < -1.6) { const act = this.wanted("spin", d); if (act) this.mark(act.i); }
  }
  spinBack(d: DeckId) {
    this.touch();
    if (!this.state.decks[d].playing) return;
    engine.spin(d, -5, 0.3);
    const act = this.wanted("spin", d);
    if (act) this.mark(act.i);
  }
  /** Moves the needle to another part of the track, keeping its place in the beat. */
  seek(d: DeckId, beat: number) {
    this.touch();
    const t = this.trackOf(d);
    const s = this.state.decks[d];
    if (!t || s.busy) return;
    if (s.loop) this.putLoop(d, null);
    const at = this.beatAt(d, true);
    const to = clamp(s.playing ? Math.round(beat / 4) * 4 + (((at % 4) + 4) % 4) : Math.round(beat / 4) * 4, 0, t.beats - 4);
    engine.jump(d, this.seconds(t, to));
    if (!s.playing) this.setDeck(d, { point: to });
  }

  // Setting the scene -----------------------------------------------------------------------

  private halt() {
    this.turn++;
    this.show = null;
    this.rubbing = null;
    this.slides = [];
    DECKS.forEach((d) => {
      this.grip[d] = null;
      this.peeking[d] = false;
      this.nudge(d, 0);
      engine.hand(d, null);
      engine.forget(d);
      engine.pause(d);
      engine.echo(d, false, 0.5);
      engine.loop(d, null);
    });
    const { decks } = this.state;
    this.set({ watching: null, setting: false, decks: { 1: { ...decks[1], playing: false, loop: null, echo: false }, 2: { ...decks[2], playing: false, loop: null, echo: false } } });
    clearInterval(this.timer);
    this.timer = undefined;
  }
  stop() {
    this.halt();
    if (this.state.mode === "learn" && this.state.lesson.phase !== "done") this.set({ lesson: FRESH });
  }

  /** The page is out of sight. A mix may go on, but nothing that needs the player or an exact clock. */
  hide() { const { watching, mode } = this.state; if (watching !== null || mode === "learn" || mode === "ear") this.stop(); }

  /** Puts both decks where a move begins and starts whatever should be running. Answers the moment it begins, on the audio clock. */
  private async prepare(move: Move, hold: boolean): Promise<number | null> {
    this.halt();
    const turn = this.turn;
    audio.wake();
    const { setup } = move;
    const starts = { 1: setup.one, 2: setup.two };
    const decks = { ...this.state.decks };
    DECKS.forEach((d) => { decks[d] = { ...decks[d], tempo: 0, lock: true, levels: { ...FLAT, ...starts[d].levels } }; });
    const [one, two] = [this.track(setup.one.track)!, this.track(setup.two.track)!];
    if (setup.match) { const { change } = matchOf(one.bpm, two.bpm); decks[2].tempo = clamp(change / REACH, -1, 1); }
    this.set({ decks, cross: setup.cross ?? 0.5, setting: true });
    const at = { 1: one.places[setup.one.place] + (setup.one.plus ?? 0), 2: two.places[setup.two.place] + (setup.two.plus ?? 0) };
    // The track a demonstration will need later is made ready as well.
    if (move.steps.some((s) => s.acts.some((a) => a.do === "load"))) void engine.open().then(() => this.pressing(LIKELY));
    const loaded = await Promise.all(DECKS.map((d) => this.load(d, starts[d].track, at[d], false)));
    if (turn !== this.turn) return null;
    this.set({ setting: false });
    if (loaded.includes(false)) return null;
    const t0 = engine.now + 0.15;
    const round = (d: DeckId, t: Track) => {
      const from = Math.floor(at[d] / PHRASE) * PHRASE;
      if (hold && setup.round) engine.loop(d, { from: this.seconds(t, from), to: this.seconds(t, from + setup.round) });
    };
    round(1, one);
    engine.play(1, this.seconds(one, at[1]), t0);
    this.setDeck(1, { playing: true });
    if (setup.two.playing) {
      round(2, two);
      engine.play(2, this.seconds(two, at[2]) - (setup.late ?? 0) / 1000, t0);
      this.setDeck(2, { playing: true });
    }
    this.run();
    return t0;
  }

  /** The app performs the move with the controls on the console. */
  async watch(move = this.move()) {
    clearTimeout(this.told);
    this.set({ told: null });
    const t0 = await this.prepare(move, false);
    if (t0 === null) return;
    this.show = { move, t0, beat: 60 / this.bpmOf(1), left: move.steps.flatMap((s) => s.acts.map((act) => ({ at: s.at, act }))) };
    this.set({ watching: 0 });
  }
  /** Performs a move for the theory dialog, whatever mode the page is in. */
  demonstrate(id: string) { this.halt(); this.set({ moveId: id, lesson: FRESH }); void this.watch(); }
  /** Where the demonstration is, in beats. */
  showBeat() { return this.show ? (engine.now - audio.lag - this.show.t0) / this.show.beat : null; }
  /** Hands the console over without stopping the music. */
  private endShow() {
    this.show = null;
    this.slides = [];
    this.steady = 0;
    if (this.rubbing) { engine.hand(this.rubbing.deck, null); this.rubbing = null; }
    DECKS.forEach((d) => { engine.forget(d); this.nudge(d, 0); });
    this.set({ watching: null });
  }

  private perform(act: Act, at: number) {
    const { t0, beat } = this.show!;
    const when = t0 + at * beat;
    const slide = (from: number, to: number, over: number, put: (v: number) => void) => this.slides.push({ from, to, at: when, over: over * beat, put });
    switch (act.do) {
      case "play": engine.play(act.on, this.seconds(this.trackOf(act.on)!, this.state.decks[act.on].point), when); this.setDeck(act.on, { playing: true }); break;
      case "pad": this.leap(act.on, act.place, when); break;
      case "set": slide(this.state.decks[act.on].levels[act.what], act.to, act.over ?? 0, (v) => this.put(act.on, act.what, v)); break;
      case "cross": slide(this.state.cross, act.to, act.over ?? 0, (v) => this.putCross(v)); break;
      case "tempo": { const { change } = matchOf(this.bpmOf(1), this.trackOf(2)!.bpm); slide(this.state.decks[2].tempo, clamp(change / REACH, -1, 1), 3, (v) => this.putTempo(2, v)); break; }
      case "phase": this.steady = -1; break;
      case "load": void this.load(2, LIKELY, this.track(LIKELY)!.places.groove, false); break;
      case "loop": { const now = this.beatAt(act.on, true) + (when - engine.now) / beat; this.putLoop(act.on, act.beats, this.state.decks[act.on].loop ? undefined : Math.round(now)); break; }
      case "echo": this.putEcho(act.on, act.to); break;
      case "spin": engine.spin(act.on, -5, 0.3); break;
      case "scratch": this.rubbing = { deck: act.on, base: engine.at(act.on), t0: when, beat, until: when + act.times * beat * 1.5 }; break;
    }
  }

  // The clock --------------------------------------------------------------------------------

  private run() { this.timer ??= setInterval(this.tick, 20); }
  private tick = () => {
    const now = engine.now;
    if (this.show) {
      const { move, t0, beat, left } = this.show;
      // Starts are planned a little ahead, so that they land on the exact sample. Hands move in the moment.
      const due = left.filter(({ at, act }) => t0 + at * beat <= now + (act.do === "play" || act.do === "pad" || act.do === "loop" ? 0.09 : 0));
      this.show.left = left.filter((x) => !due.includes(x));
      due.forEach(({ act, at }) => this.perform(act, at));
      if (this.show) {
        const b = (now - t0) / beat;
        const step = move.steps.findLastIndex((s) => s.at <= b + 0.05);
        if (step >= 0 && step !== this.state.watching) this.set({ watching: step });
        if (b > lengthOf(move)) {
          DECKS.forEach((d) => { if (this.state.decks[d].levels.fader < 0.03) { engine.pause(d); this.setDeck(d, { playing: false }); } });
          this.endShow();
          this.say("That was the whole move. The music goes on, so try it yourself, or press Learn and be led through it.");
        }
      }
    }
    if (this.slides.length) {
      const all = this.slides;
      this.slides = all.filter((s) => now < s.at + s.over);
      all.forEach((s) => { if (now >= s.at) s.put(s.over ? s.from + (s.to - s.from) * clamp((now - s.at) / s.over) : s.to); });
    }
    if (this.rubbing) {
      const { deck: d, base, t0, beat, until } = this.rubbing;
      if (now > until) { engine.hand(d, null); engine.jump(d, base); this.rubbing = null; }
      else engine.hand(d, base + 0.09 * (1 - Math.cos(((now - t0) / beat) * 2 * Math.PI / 1.5)));
    }
    // The app closes the gap between two decks as a hand would, with a push on the rim.
    if (this.show && this.steady === -1) {
      const off = this.apart();
      if (Math.abs(off) < 3) { this.steady = 0; this.nudge2(0); } else this.nudge2(off > 0 ? -Math.min(0.05, off / 400) : Math.min(0.05, -off / 400));
    }
    if (this.state.mode === "learn" && this.state.lesson.phase === "play") this.check();
    if (!this.show && !this.slides.length && this.state.lesson.phase !== "play" && !DECKS.some((d) => this.state.decks[d].playing)) { clearInterval(this.timer); this.timer = undefined; }
  };
  private nudge2(by: number) { this.bent[2] = by; engine.bend(2, by); }
  /** How hard each rim is being pushed, for the picture. */
  bentBy(d: DeckId) { return this.bent[d]; }

  // Learn -----------------------------------------------------------------------------------------

  async learn() {
    this.set({ lesson: FRESH });
    const t0 = await this.prepare(this.move(), true);
    if (t0 === null) return;
    this.begin(0, null);
  }
  private begin(step: number, note: string | null) {
    this.stepSince = engine.now;
    this.steady = 0;
    DECKS.forEach((d) => { if (this.grip[d]) this.grip[d]!.turns = 0; });
    this.set({ lesson: { step, phase: "play", done: this.move().steps[step].acts.map(() => false), note, good: true } });
  }
  /** The part of the current step that waits for this action, if there is one. */
  private wanted(what: Act["do"], d: DeckId) {
    const { mode, lesson } = this.state;
    if (mode !== "learn" || lesson.phase !== "play") return null;
    const i = this.move().steps[lesson.step].acts.findIndex((a, k) => a.do === what && !lesson.done[k] && "on" in a && a.on === d);
    return i < 0 ? null : { i, act: this.move().steps[lesson.step].acts[i] };
  }
  /** Compares this moment with the grid of deck 1. `off` is in beats of deck 1, and late is positive. */
  private judge(d: DeckId): { ok: boolean; text: string; off: number | null } {
    const { grid } = this.move().steps[this.state.lesson.step];
    if (!grid) return { ok: true, text: "", off: null };
    const o = d === 1 && !this.state.decks[2].playing ? 1 : otherDeck(d);
    // What counts is the beat the player was hearing, not the one just being sent out.
    const heard = this.beatAt(this.state.decks[o].playing ? o : d);
    const off = heard - Math.round(heard / grid) * grid;
    const ms = Math.round((off * 60000) / this.bpmOf(o));
    if (Math.abs(off) > 0.4) {
      const beat = Math.floor((((heard + 0.4) % PHRASE) + PHRASE) % PHRASE);
      const [bar, count] = [Math.floor(beat / 4) + 1, (beat % 4) + 1];
      const text = count === 1 && grid === 32 ? `Right beat, but that was bar ${bar}. Wait for bar 1.` : `That was beat ${count} of bar ${bar}. ${grid === 32 ? "Wait for beat 1 of bar 1" : "Wait for beat 1"}, and count along.`;
      return { ok: false, text, off };
    }
    const size = Math.abs(ms);
    const text = size < 25 ? "Right on the one." : `On the one, ${size} ms ${ms > 0 ? "late" : "early"}.${size > 90 ? " Aim for the kick itself." : ""}`;
    return { ok: true, text, off: heard - Math.round(heard / grid) * grid + audio.lag * this.bpmOf(o) / 60 };
  }
  private mark(i: number) {
    const { lesson } = this.state;
    if (lesson.phase === "play" && !lesson.done[i]) this.setLesson({ done: lesson.done.map((v, k) => v || k === i) });
  }
  /** Looks at the console and ticks off what has been done. */
  private check() {
    const move = this.move();
    const { lesson, decks, cross } = this.state;
    const step = move.steps[lesson.step];
    const met = (a: Act): boolean => {
      switch (a.do) {
        case "wait": return (engine.now - this.stepSince) / (60 / this.bpmOf(1)) >= a.beats;
        case "set": return near(decks[a.on].levels[a.what], a.to);
        case "cross": return near(cross, a.to);
        case "play": return decks[a.on].playing;
        case "loop": return decks[a.on].loop === a.beats;
        case "echo": return decks[a.on].echo === a.to;
        case "tempo": return Math.abs(matchOf(this.bpmOf(1), this.bpmOf(2)).change) * this.bpmOf(2) < (move.setup.blind ? 0.4 : 0.12);
        case "phase": {
          // It has to stay together for a moment with the hands off.
          const together = Math.abs(this.apart()) < 16 && !this.bent[2] && !this.bent[1] && !this.grip[1] && !this.grip[2];
          if (!together) this.steady = engine.now;
          return together && engine.now - this.steady > 0.9;
        }
        case "load": { const [one, two] = [this.trackOf(1), this.trackOf(2)]; return !!one && !!two && !decks[2].busy && fitOf(one, two).good && Math.abs(matchOf(this.bpmOf(1), two.bpm).change) <= REACH; }
        default: return false;
      }
    };
    // A setting has to hold until the whole step is done. A jump or a throw only happens once.
    const done = step.acts.map((a, i) => (a.do === "pad" || a.do === "spin" || a.do === "scratch" ? lesson.done[i] : met(a)));
    if (done.some((v, i) => v !== lesson.done[i])) this.setLesson({ done });
    if (!done.every(Boolean)) return;
    const timed = step.grid && !step.acts.some((a) => a.do === "play" || a.do === "pad") ? this.judge(2) : null;
    const note = timed ? (timed.ok ? timed.text : `Done, but off the one. ${timed.text}`) : step.acts.some((a) => a.do === "wait") ? null : this.state.lesson.note && this.state.lesson.good ? this.state.lesson.note : "Good.";
    if (lesson.step + 1 < move.steps.length) { this.begin(lesson.step + 1, note); return; }
    const learned = { ...this.state.learned, [move.id]: true as const };
    write(LEARNED_KEY, learned);
    // The ground stops going round, and both records run on.
    DECKS.forEach((d) => { if (!decks[d].loop) engine.loop(d, null); });
    this.set({ learned, lesson: { ...lesson, done, phase: "done", note } });
  }

  // Choosing ------------------------------------------------------------------------------------

  /** The big button. */
  toggle() {
    const { mode, watching, lesson, setting, quiz } = this.state;
    if (setting) { this.stop(); return; }
    if (mode === "ear") { if (quiz) void this.pose(quiz); return; }
    if (mode === "learn") { if (lesson.phase === "play") this.stop(); else void this.learn(); return; }
    if (watching !== null || DECKS.some((d) => this.state.decks[d].playing)) this.stop();
    else if (mode === "play") void this.watch();
  }
  pick(id: string) {
    if (this.state.mode === "ear") return;
    this.halt();
    this.set({ moveId: id, lesson: FRESH, told: null });
    if (this.state.mode === "build") this.set({ mode: "play" });
    if (this.state.mode === "play") void this.watch();
  }
  next(by: 1 | -1) { this.pick(MOVE_ORDER[(MOVE_ORDER.findIndex((m) => m.id === this.state.moveId) + by + MOVE_ORDER.length) % MOVE_ORDER.length].id); }
  go(mode: DjMode) {
    if (mode === this.state.mode) return;
    const was = this.state.mode;
    // Free play may go on while the player looks through the records.
    if (!(was === "play" && mode === "build") && !(was === "build" && mode === "play")) this.halt();
    this.set({ mode, lesson: FRESH, quiz: null, told: null });
    if (was === "ear") DECKS.forEach((d) => this.level(d));
    if (mode === "ear") void this.ask();
  }
  /** Everything back to the middle, with both faders up. */
  private level(d: DeckId) { this.setDeck(d, { levels: FLAT, tempo: 0 }); this.putCross(0.5); this.apply(d); }

  // A set ------------------------------------------------------------------------------------------

  private keep(set: string[]) { this.set({ set }); write(SET_KEY, set); }
  addToSet(id: string) { this.keep([...this.state.set, id]); }
  dropFromSet(i: number) { this.keep(this.state.set.filter((_, k) => k !== i)); }
  moveInSet(i: number, by: -1 | 1) {
    const set = [...this.state.set];
    const to = i + by;
    if (to < 0 || to >= set.length) return;
    [set[i], set[to]] = [set[to], set[i]];
    this.keep(set);
  }
  /** Starts with the slowest and always takes the nearest neighbour next. */
  arrange() {
    const left = this.state.set.map((id) => this.track(id)!).filter(Boolean).sort((a, b) => a.bpm - b.bpm);
    const row = left.splice(0, 1);
    while (left.length) {
      const last = row.at(-1)!;
      const cost = (t: Track) => Math.abs(matchOf(last.bpm, t.bpm).change) * 60 + (fitOf(last, t).good ? 0 : 3) + (t.bpm < last.bpm - 1 ? 1.5 : 0);
      left.sort((a, b) => cost(a) - cost(b));
      row.push(left.shift()!);
    }
    this.keep(row.map((t) => t.id));
  }
  /** The change between two records of the set. The app plays it, or puts it on the decks for you. */
  async join(i: number, show: boolean) {
    const [one, two] = [this.track(this.state.set[i]), this.track(this.state.set[i + 1])];
    if (!one || !two) return;
    const close = Math.abs(matchOf(one.bpm, two.bpm).change) <= REACH;
    // Records too far apart to blend are changed behind an echo.
    const base = moveById(close ? "bass" : "echo");
    this.set({ moveId: base.id });
    const move: Move = { ...base, setup: { ...base.setup, one: { ...base.setup.one, track: one.id }, two: { ...base.setup.two, track: two.id } } };
    if (show) { await this.watch(move); return; }
    if ((await this.prepare(move, false)) !== null) this.say(close ? "Both records are on, at the same speed. Deck 2 has its bass out. Start it on the phrase and make the change." : "These two are far apart in speed. Try an echo, a cut or a backspin between them.");
  }

  // Ear ----------------------------------------------------------------------------------------------

  private posed: (() => Promise<void>) | null = null;
  private async pose(q: Quiz) { if (this.posed) await this.posed(); else void this.ask(q); }
  async ask(from: Quiz | null = this.state.quiz) {
    const round = (from?.round ?? 0) + 1;
    const streak = from?.streak ?? 0;
    const asks: Question[] = ["band", "timing", "speed", "key"];
    const ask = round <= 4 ? asks[round - 1] : any(asks.filter((a) => a !== from?.ask));
    const quiz = (q: Omit<Quiz, "ask" | "guess" | "streak" | "round">): Quiz => ({ ...q, ask, guess: null, streak, round });
    const floor = ["night-bus", "lantern", "low-tide", "pavement"];
    let made: Quiz;
    let two: { track: string; plus: number; tempo?: number; late?: number } | null = null;
    let one = { track: any(floor), place: "groove" as Place };
    let cut: Band | null = null;
    // The better the player gets, the smaller the difference.
    const fine = 1 - Math.min(0.55, streak * 0.07);
    if (ask === "band") {
      cut = any(["low", "mid", "high"] as Band[]);
      one = { ...one, place: "drop" };
      made = quiz({ title: "What did the EQ take away?", text: "You hear a bar as it should be, then a bar with one knob turned all the way down, and so on in turn.", options: [{ id: "low", name: "Low" }, { id: "mid", name: "Mid" }, { id: "high", name: "High" }], answer: cut, why: { low: "The kick and the bass lost their weight. That was Low.", mid: "It turned thin and hollow in the middle, where the chords are. That was Mid.", high: "The hi-hats went dull. That was High." }[cut] });
    } else if (ask === "timing") {
      const answer = any(["early", "late", "together"]);
      const by = (95 * fine) * (answer === "late" ? 1 : answer === "early" ? -1 : 0);
      two = { track: any(floor.filter((t) => t !== one.track)), plus: 0, late: by };
      made = quiz({ title: "Is deck 2 early or late?", text: "Deck 1 is on the left and deck 2 on the right. Headphones make this much easier. Which kick comes first?", options: [{ id: "early", name: "Deck 2 is early" }, { id: "together", name: "Together" }, { id: "late", name: "Deck 2 is late" }], answer, why: answer === "together" ? "Both kicks landed as one." : `Deck 2 ran ${Math.round(Math.abs(by))} ms ${answer}. You would ${answer === "late" ? "push its rim forward" : "hold its rim back"}.` });
    } else if (ask === "speed") {
      const answer = any(["slower", "same", "faster"]);
      const by = answer === "same" ? 0 : (answer === "faster" ? 1 : -1) * 0.034 * fine;
      two = { track: any(floor.filter((t) => t !== one.track)), plus: 0, tempo: by };
      made = quiz({ title: "Which way does deck 2 drift?", text: "Deck 1 is on the left and deck 2 on the right. They start together. Listen for eight bars to hear which one gets away.", options: [{ id: "slower", name: "Deck 2 is slower" }, { id: "same", name: "Same speed" }, { id: "faster", name: "Deck 2 is faster" }], answer, why: answer === "same" ? "They stayed together to the end." : `Deck 2 was ${Math.round(Math.abs(by) * 1220) / 10} bpm ${answer}.` });
    } else {
      const answer = any(["fits", "clashes"]);
      const first = this.track(one.track)!;
      const pool = TRACKS.filter((t) => t.id !== first.id && Math.abs(matchOf(first.bpm, t.bpm).change) <= REACH && (answer === "fits" ? fitOf(first, t).good : fitOf(first, t).name === "Clash"));
      const t = any(pool.length ? pool : TRACKS.filter((x) => fitOf(first, x).good && x.id !== first.id));
      const really = fitOf(first, t).good ? "fits" : "clashes";
      one = { ...one, place: "break" };
      two = { track: t.id, plus: 0 };
      made = quiz({ title: "Do these two keys agree?", text: "Two breaks play at once, only chords and tunes. Do they sound like one band, or does something rub?", options: [{ id: "fits", name: "They fit" }, { id: "clashes", name: "They clash" }], answer: really, why: `${first.name} and ${t.name}: ${fitOf(first, t).name.toLowerCase()}. ${fitOf(first, t).text}` });
    }
    this.set({ quiz: made, told: null });
    const setup: Move["setup"] = { one: { ...one }, two: { track: two?.track ?? "lantern", place: ask === "key" ? "break" : "groove", playing: !!two }, match: true, late: 0, round: 32 };
    this.posed = async () => {
      const t0 = await this.prepare({ ...MOVES[0], setup, steps: [] }, true);
      if (t0 === null) return;
      if (two) {
        if (ask !== "key") { engine.pan(1, -1); engine.pan(2, 1); }
        if (two.tempo) { const { change } = matchOf(this.track(one.track)!.bpm, this.track(two.track)!.bpm); this.putTempo(2, (((1 + change) * (1 + two.tempo) - 1) / REACH)); }
        // Later is further back in the record.
        if (two.late) engine.shift(2, -two.late / 1000);
      }
      if (cut) {
        const bar = 240 / this.bpmOf(1);
        const band = cut;
        for (let i = 1; i < 24; i++) this.slides.push({ from: 0, to: i % 2 ? 0 : 0.5, at: t0 + i * bar, over: 0, put: (v) => engine.band(1, band, v) });
      }
    };
    await this.posed();
  }
  guess(id: string) {
    const { quiz } = this.state;
    if (!quiz || quiz.guess) return;
    this.set({ quiz: { ...quiz, guess: id, streak: id === quiz.answer ? quiz.streak + 1 : 0 } });
  }
}

/** The record the app reaches for when a step asks for one that fits. */
const LIKELY = "lantern";

/** Guesses the parts of an unknown song from how much bass each phrase has. */
function placesIn(peaks: Peaks, bpm: number, offset: number, beats: number): Track["places"] {
  const phrases = Math.max(1, Math.floor(beats / PHRASE));
  const bass = Array.from({ length: phrases }, (_, p) => {
    const [from, to] = [p, p + 1].map((n) => Math.floor((offset + (n * PHRASE * 60) / bpm) * peaks.rate));
    let sum = 0;
    for (let i = from; i < to; i++) sum += peaks.low[i] ?? 0;
    return sum / Math.max(1, to - from);
  });
  const top = Math.max(...bass);
  const groove = Math.max(0, bass.findIndex((v) => v > top * 0.6));
  // The drop is where the bass comes back the hardest, not counting the start.
  let [drop, rise] = [Math.min(phrases - 1, groove + 2), 0];
  for (let p = groove + 2; p < phrases; p++) if (bass[p] - bass[p - 1] > rise) { rise = bass[p] - bass[p - 1]; drop = p; }
  const at = (p: number) => Math.max(0, Math.min(phrases - 1, p)) * PHRASE;
  return { intro: 0, groove: at(groove), break: at(drop - 1), drop: at(drop), outro: at(phrases - 2) };
}

export const dj = new DjMachine();
export const useDj = () => useSyncExternalStore(dj.subscribe, dj.get, () => START);
/** Follows only one part of the state, for components that don't need every movement of a knob. */
export const useDjPart = <T,>(part: (s: DjState) => T): T => useSyncExternalStore(dj.subscribe, () => part(dj.get()), () => part(START));
/** A question is open, and the place of the sliders would give the answer away. */
export const isSecret = (s: DjState) => s.mode === "ear" && !!s.quiz && !s.quiz.guess;
/** Is the current pair hidden from the eyes? */
export const isBlind = (s: DjState) => (s.mode === "ear" && !!s.quiz && !s.quiz.guess) || (s.mode === "learn" && s.lesson.phase === "play" && !!moveById(s.moveId).setup.blind);
export { PADS };
