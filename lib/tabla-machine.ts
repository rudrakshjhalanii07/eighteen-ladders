import { useSyncExternalStore } from "react";
import { audio, clock } from "./audio";
import { DrumLoop } from "./drum-loop";
import { STROKE, faster, readTheka, strokesIn, withStroke, withTihai, type Cell, type Cycle, type Hand, type Show, type Stroke, type TihaiId } from "./tabla";
import { TUNINGS, tuningOf, type Tuning } from "./tabla-sounds";
import { TAAL_LESSONS } from "./taal-lessons";
import { TAALS, TAAL_ORDER, taalById } from "./taals";

export type TablaMode = "play" | "learn" | "build" | "ear";
export const TABLA_MODES: { id: TablaMode; name: string; line: string; more: string }[] = [
  { id: "play", name: "Play", line: "Play: no rules and no score. Strike either drum, or start the taal and join in.", more: "No rules and no score. Start a taal, silence one of the hands, and play that hand yourself." },
  { id: "learn", name: "Learn", line: "", more: "The cycle is handed to you piece by piece: one hand, or the first section, then more. The app plays a round, you play it back, and each stroke is marked early, on time or late. Two clean rounds bring in the next piece." },
  { id: "build", name: "Build", line: "", more: "Write your own version of a taal. Choose a syllable and place it on a count, or press Record and play it in. The counts and claps stay, as they do for a real player." },
  { id: "ear", name: "Ear", line: "", more: "A listening quiz. A taal plays with its syllables hidden, and you choose which of four it was. Find sam, then listen for where the bass goes away." },
];

export type Verdict = "good" | "early" | "late";
export type TablaLesson = {
  stage: number; phase: "ready" | "listen" | "play" | "done";
  /** Clean rounds in a row, out of the two that are needed. */
  clean: number;
  marks: Record<string, Verdict>;
  last: { hits: number; total: number; extra: number; lean: number } | null;
};
type Quiz = { answer: string; options: string[]; guess: string | null; streak: number; round: number };
/** The player's own version: a word for each matra of the taal it is based on. */
export type OwnCycle = { from: string; words: string[] };
export type Ending = { from: number; cells: Cell[] };
/** How many times the cycle is said in one round. */
export type Laya = 1 | 2 | 4;

export type TablaState = {
  mode: TablaMode; taalId: string; previousId: string;
  tuning: Tuning; bpm: number; laya: Laya; rolling: boolean;
  /** Hands the player has taken over. */
  muted: Hand[];
  claps: boolean; drone: boolean;
  tihai: TihaiId; /** soon: waits for the next round. Otherwise this round, with the tihai written into its end. */ ending: "soon" | Ending | null;
  own: OwnCycle; word: string; recording: boolean;
  lesson: TablaLesson; quiz: Quiz | null; told: string | null; learned: Record<string, number>;
};

/** Steps to a matra. Anything quicker is placed inside its step. */
const FINE = 4;
const CLEAN = 2;
const FRESH: TablaLesson = { stage: 0, phase: "ready", clean: 0, marks: {}, last: null };
const OWN_KEY = "eighteen-ladders:taal";
const LEARNED_KEY = "eighteen-ladders:taals-learned";
const FIRST_ROUNDS = ["teental", "dadra", "keherwa", "rupak", "jhaptal", "ektaal"];
export const wordsOf = (c: Cycle) => c.theka.split("|").flatMap((g) => g.trim().split(/\s+/));
/** The player's words, back in the sections of their taal. */
export function ownCycle(own: OwnCycle): Cycle {
  const taal = taalById(own.from);
  let at = 0;
  return { claps: taal.claps, theka: taal.theka.split("|").map((g) => g.trim().split(/\s+/).map(() => own.words[at++]).join(" ")).join(" | ") };
}
const ownOf = (id: string): OwnCycle => ({ from: id, words: wordsOf(taalById(id)) });

const START: TablaState = {
  mode: "play", taalId: "teental", previousId: "keherwa", tuning: "middle", bpm: taalById("teental").bpm, laya: 1, rolling: false, muted: [], claps: false, drone: false,
  tihai: "short", ending: null, own: ownOf("teental"), word: "Dha", recording: false, lesson: FRESH, quiz: null, told: null, learned: {},
};

const read = <T,>(key: string): T | null => {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") as T | null; } catch { return null; }
};
const write = (key: string, value: unknown) => {
  // Private browsing: it still lasts for this visit.
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* nothing to do */ }
};
const shuffled = <T,>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
export const strokeKey = (stroke: Stroke, at: number) => `${stroke}-${Math.round(at * 1000)}`;
const lessonSpeed = (bpm: number) => Math.max(44, Math.round(bpm * 0.65));
/** Four times the speed can't be played when a matra already holds four syllables. */
export const canQuadruple = (cells: Cell[]) => cells.every((c) => c.parts.length < 3);

/** The player behind the tabla page: what is played, what the visitor did, and how the two compare. */
class TablaMachine {
  private state = START;
  private listeners = new Set<() => void>();
  private stepListeners = new Set<() => void>();
  private step = -1;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private loop: DrumLoop;
  /** What the visitor should be striking around now. */
  private due: { stroke: Stroke; at: number; t: number; done: boolean }[] = [];
  private extra = 0;
  private leans: number[] = [];
  /** Steps heard recently, so that a recorded stroke can find its place. */
  private recent: { step: number; t: number }[] = [];
  /** This round with a tihai at its end, and whether the last one had it. */
  private ending: Ending | null = null;
  private landing = false;
  /** Moves the drum in the picture. */
  onStrike?: (stroke: Stroke, vel: number, byPlayer: boolean) => void;

  constructor() {
    this.loop = new DrumLoop(
      () => this.cells().length * FINE,
      () => 60 / this.state.bpm / FINE,
      (step, t, seconds, bar) => this.play(step, t, seconds, bar),
      (bar, t) => this.round(bar, t),
    );
  }

  // Store -----------------------------------------------------------------

  subscribe = (l: () => void) => { this.listeners.add(l); return () => void this.listeners.delete(l); };
  get = () => this.state;
  subscribeStep = (l: () => void) => { this.stepListeners.add(l); return () => void this.stepListeners.delete(l); };
  /** Where the cycle is, in matras, or -1. */
  getAt = () => this.step;
  private set(next: Partial<TablaState>) { this.state = { ...this.state, ...next }; this.listeners.forEach((l) => l()); }
  private setLesson(next: Partial<TablaLesson>) { this.set({ lesson: { ...this.state.lesson, ...next } }); }
  private setStep(at: number) { if (at !== this.step) { this.step = at; this.stepListeners.forEach((l) => l()); } }
  private later(seconds: number, run: () => void) {
    const timer = setTimeout(() => { this.timers.delete(timer); run(); }, Math.max(0, seconds * 1000));
    this.timers.add(timer);
  }

  /** Brings back what was saved in this browser. Runs once the page is up, so the server and the browser agree at first. */
  restore() {
    const own = read<OwnCycle>(OWN_KEY);
    const learned = read<Record<string, number>>(LEARNED_KEY);
    const fits = own && TAALS.some((t) => t.id === own.from) && Array.isArray(own.words) && own.words.length === wordsOf(taalById(own.from)).length;
    let sound = false;
    // A word that this version doesn't know would stop the page.
    if (fits) try { const cells = readTheka(ownCycle(own).theka); strokesIn(cells, 0, cells.length); sound = true; } catch { /* keep the default */ }
    this.set({ ...(own && sound ? { own } : {}), ...(learned ? { learned } : {}) });
  }

  // What is being played ---------------------------------------------------

  /** The taal on show, which in the quiz is the hidden answer. */
  cycle(): Cycle {
    const { mode, quiz, own, taalId } = this.state;
    return mode === "build" ? ownCycle(own) : taalById(mode === "ear" && quiz ? quiz.answer : taalId);
  }
  /** The cycle at the chosen speed, before any tihai. */
  private cells() { return readTheka(this.cycle().theka); }
  private show(): Show { const { mode, taalId, lesson } = this.state; return mode === "learn" ? TAAL_LESSONS[taalId].build[lesson.stage].show : {}; }
  private spoken() {
    const { mode, laya } = this.state;
    const cells = this.cells();
    return faster(cells, mode === "learn" || mode === "ear" || (laya === 4 && !canQuadruple(cells)) ? 1 : laya);
  }

  private round(bar: number, t: number) {
    const { mode, ending, tihai, lesson } = this.state;
    if (mode === "learn") {
      if (bar === 0) return;
      // The app plays a round first. After that it is the visitor's turn, and every round is judged as it ends.
      if (bar === 1) this.later(t - clock(), () => this.setLesson({ phase: "play", marks: {} }));
      else this.later(t - clock() + 0.1 + audio.lag, () => this.judge(lesson.stage, t));
      return;
    }
    this.landing = !!this.ending;
    this.ending = ending === "soon" ? withTihai(this.spoken(), tihai) : null;
    if (ending !== this.ending) this.set({ ending: this.ending });
  }

  private play(step: number, t: number, seconds: number, bar: number) {
    const { mode, muted, claps } = this.state;
    const at = step / FINE;
    const closing = this.ending && at >= this.ending.from;
    const guiding = mode === "learn" && bar > 0;
    let strokes = strokesIn(closing ? this.ending!.cells : this.spoken(), at, at + 1 / FINE, this.show());
    // The last Dha of a tihai is the first count, whatever the taal would have played there.
    if (step === 0 && this.landing) strokes = [{ stroke: "na", at: 0, vel: 1 }, { stroke: "ge", at: 0, vel: 1 }];
    for (const { stroke, at: when, vel } of strokes) {
      const due = t + (when - at) * FINE * seconds;
      // In Learn the app steps back once the visitor takes over, but stays there to lean on.
      if (guiding) this.due.push({ stroke, at: when, t: due, done: false });
      if (muted.includes(STROKE[stroke].hand) && !closing && mode === "play") continue;
      audio.tabla(stroke, due, guiding ? vel * 0.4 : vel);
      if (!guiding && mode !== "ear") this.later(due - clock() + audio.lag, () => { if (this.loop.playing) this.onStrike?.(stroke, vel, false); });
    }
    if (step % FINE === 0) {
      const cell = this.cells()[at];
      const sign = cell.first ? this.cycle().claps[cell.group] : null;
      if (claps && mode !== "ear" && sign && sign !== "0") audio.clap(t, sign === "X" ? 0.75 : 0.5);
      if (mode === "learn") audio.click(t, step === 0);
    }
    this.recent = [...this.recent.slice(-7), { step, t }];
    // The picture waits for the ear, which hears a sound slightly after it was made.
    this.later(t - clock() + audio.lag, () => { if (this.loop.playing) this.setStep(at); });
  }

  // The visitor --------------------------------------------------------------

  /** Strikes a drum. The answer bends the note while it rings. */
  hit(stroke: Stroke, vel = 0.85) {
    audio.wake();
    const bend = audio.tabla(stroke, clock(), vel);
    this.onStrike?.(stroke, vel, true);
    const { mode, lesson, recording, own, bpm } = this.state;
    const now = clock() - audio.lag;
    if (mode === "learn" && this.loop.playing && lesson.phase === "play") {
      const reach = Math.max(0.07, Math.min(0.14, (60 / bpm) * 0.3));
      const near = this.due.filter((d) => !d.done && d.stroke === stroke && Math.abs(d.t - now) < reach).sort((a, b) => Math.abs(a.t - now) - Math.abs(b.t - now))[0];
      if (!near) this.extra++;
      else {
        near.done = true;
        const off = now - near.t;
        this.leans.push(off);
        const good = Math.min(0.05, reach * 0.5);
        this.setLesson({ marks: { ...lesson.marks, [strokeKey(stroke, near.at)]: off < -good ? "early" : off > good ? "late" : "good" } });
      }
    }
    if (mode === "build" && recording && this.loop.playing && this.recent.length) {
      const from = this.recent.reduce((a, b) => (Math.abs(b.t - now) < Math.abs(a.t - now) ? b : a));
      const matras = from.step / FINE + ((now - from.t) * bpm) / 60;
      const halves = (Math.round(matras * 2) + own.words.length * 2) % (own.words.length * 2);
      this.place(Math.floor(halves / 2), withStroke(own.words[Math.floor(halves / 2)], (halves % 2) as 0 | 1, stroke), false);
    }
    return bend;
  }
  /** Says one matra: every syllable in it, in time. */
  say(cell: Cell) {
    audio.wake();
    const begin = clock() + 0.03;
    const seconds = Math.min(0.6, 60 / this.state.bpm);
    const from = Math.floor(cell.parts[0].at);
    cell.parts.forEach((p) => strokesIn([{ ...cell, parts: [{ ...p, at: p.at - from }] }], 0, 1).forEach(({ stroke, vel }) => {
      const t = begin + (p.at - from) * seconds;
      audio.tabla(stroke, t, vel);
      this.later(t - clock(), () => this.onStrike?.(stroke, vel, false));
    }));
  }

  /** Looks back at the round that has just ended. */
  private judge(stage: number, end: number) {
    const { lesson, mode, taalId, bpm, learned } = this.state;
    if (mode !== "learn" || !this.loop.playing || lesson.stage !== stage) return;
    const edge = end - 0.01;
    const over = this.due.filter((d) => d.t < edge);
    this.due = this.due.filter((d) => d.t >= edge);
    const hits = over.filter((d) => d.done).length;
    const lean = this.leans.length ? this.leans.reduce((a, b) => a + b, 0) / this.leans.length : 0;
    const last = { hits, total: over.length, extra: this.extra, lean };
    this.extra = 0;
    this.leans = [];
    const good = over.length > 0 && hits / over.length >= 0.85 && last.extra <= Math.max(1, over.length * 0.15);
    const clean = good ? lesson.clean + 1 : 0;
    if (clean < CLEAN) {
      const early = Object.fromEntries(this.due.filter((d) => d.done).map((d) => [strokeKey(d.stroke, d.at), "good" as const]));
      this.setLesson({ clean, last, marks: early });
      return;
    }
    this.halt();
    if (stage + 1 < TAAL_LESSONS[taalId].build.length) {
      this.setLesson({ ...FRESH, stage: stage + 1, last });
      this.later(0.9, () => { if (this.state.mode === "learn" && !this.loop.playing && this.state.lesson.phase === "ready") this.start(); });
    } else {
      const next = { ...learned, [taalId]: Math.max(bpm, learned[taalId] ?? 0) };
      write(LEARNED_KEY, next);
      this.set({ learned: next, lesson: { ...FRESH, stage, phase: "done", last } });
    }
  }

  // Transport ---------------------------------------------------------------

  start() {
    audio.wake();
    this.halt();
    this.due = [];
    this.extra = 0;
    this.leans = [];
    this.recent = [];
    this.ending = null;
    this.landing = false;
    if (this.state.mode === "learn") {
      const { lesson } = this.state;
      this.setLesson({ ...FRESH, stage: lesson.phase === "done" ? 0 : lesson.stage, phase: "listen" });
    }
    this.set({ rolling: true, told: null });
    if (this.state.drone) audio.setDrone(tuningOf(this.state.tuning).midi);
    this.loop.start(0.12);
  }
  /** Stops the sound without changing what is on screen. */
  private halt() {
    this.loop.stop();
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    audio.cancel();
    if (this.state.drone) audio.setDrone(null);
    this.ending = null;
    this.setStep(-1);
    this.set({ rolling: false, ending: null });
  }
  stop = () => {
    this.halt();
    if (this.state.mode === "learn" && this.state.lesson.phase !== "done") this.setLesson({ phase: "ready", clean: 0, marks: {}, last: null });
    if (this.state.recording) this.set({ recording: false });
  };
  toggle() { if (this.state.rolling) this.stop(); else this.start(); }

  // Choosing ----------------------------------------------------------------

  pick(id: string) {
    const { mode, quiz, taalId, rolling } = this.state;
    if (mode === "ear" && quiz && !quiz.guess) {
      if (!quiz.options.includes(id)) return;
      this.set({ quiz: { ...quiz, guess: id, streak: id === quiz.answer ? quiz.streak + 1 : 0 }, taalId: quiz.answer });
      if (!rolling) this.start();
      return;
    }
    const { bpm } = taalById(id);
    this.halt();
    this.set({
      taalId: id, bpm: mode === "learn" ? lessonSpeed(bpm) : bpm, laya: 1, told: null, lesson: FRESH, quiz: null, recording: false,
      ...(id !== taalId ? { previousId: taalId } : {}), ...(mode === "ear" ? { mode: "play" as const } : {}),
    });
    if (mode === "build") this.keep(ownOf(id));
    // A new taal is heard at once, unless the visitor is about to be tested on it.
    if (mode !== "learn") this.start();
  }
  next(by: 1 | -1) { this.pick(TAAL_ORDER[(TAAL_ORDER.findIndex((t) => t.id === this.state.taalId) + by + TAAL_ORDER.length) % TAAL_ORDER.length].id); }

  go(mode: TablaMode) {
    if (mode === this.state.mode) return;
    this.halt();
    const taal = taalById(mode === "build" ? this.state.own.from : this.state.taalId);
    this.set({
      mode, lesson: FRESH, quiz: null, recording: false, laya: 1, taalId: taal.id, bpm: mode === "learn" ? lessonSpeed(taal.bpm) : taal.bpm,
      told: TABLA_MODES.find((m) => m.id === mode)?.line || null,
    });
    if (mode === "ear") this.ask();
  }
  ask() {
    const from = this.state.quiz;
    const round = (from?.round ?? 0) + 1;
    const pool = (round <= 5 ? FIRST_ROUNDS.map(taalById) : TAALS).filter((t) => t.id !== from?.answer);
    const options = shuffled(pool).slice(0, 4);
    const answer = shuffled(options)[0];
    this.halt();
    // The usual speed would give the answer away.
    const bpm = Math.round(Math.max(88, Math.min(132, answer.bpm)) * (0.9 + Math.random() * 0.2));
    this.set({ quiz: { answer: answer.id, options: options.map((o) => o.id), guess: null, streak: from?.streak ?? 0, round }, bpm, laya: 1, told: null });
    this.start();
  }

  setStage(stage: number) { this.halt(); this.setLesson({ ...FRESH, stage }); }
  setTuning(tuning: Tuning) {
    audio.wake();
    audio.tuning = tuning;
    audio.prepareTabla(tuning);
    this.set({ tuning, told: TUNINGS.find((k) => k.id === tuning)!.line });
    if (this.state.rolling) { if (this.state.drone) audio.setDrone(tuningOf(tuning).midi); return; }
    const t = clock() + 0.03;
    (["na", "tin", "tun"] as const).forEach((s, i) => audio.tabla(s, t + i * 0.3, 0.85));
    audio.tabla("ge", t + 0.9, 0.9);
  }
  setBpm(bpm: number) { this.set({ bpm: Math.max(40, Math.min(240, bpm)) }); }
  setLaya(laya: Laya) {
    this.set({ laya, told: laya === 1 ? "Single speed: one word of the theka on each count." : `${laya === 2 ? "Double" : "Fourfold"} speed: the theka is said ${laya === 2 ? "twice" : "four times"} in one round. The counts and claps don’t move, and everything still meets on sam.` });
  }
  toggleHand(hand: Hand) {
    const { muted } = this.state;
    this.set({ muted: muted.includes(hand) ? muted.filter((h) => h !== hand) : [...muted, hand] });
  }
  toggleClaps() {
    const claps = !this.state.claps;
    this.set({ claps, told: claps ? "A clap at the start of each section, and a silent wave where the sign is 0. Try to clap along." : null });
  }
  toggleDrone() {
    const drone = !this.state.drone;
    if (this.state.rolling) { audio.wake(); audio.setDrone(drone ? tuningOf(this.state.tuning).midi : null); }
    this.set({ drone, told: drone ? "A held note in place of the tanpura, the lute that hums behind a concert. The small drum is tuned to it." : null });
  }
  setTihai(tihai: TihaiId) { this.set({ tihai }); }
  /** Ends this round with a tihai if there is still time, or else the next one. */
  playTihai() {
    const { rolling, tihai } = this.state;
    if (!rolling) this.start();
    // The first steps are already on their way when the loop has just begun.
    const made = withTihai(this.spoken(), tihai);
    if (this.recent.length && this.recent.at(-1)!.step / FINE < made.from - 0.5) { this.ending = made; this.set({ ending: made }); } else this.set({ ending: "soon" });
  }
  quietTold() { if (this.state.told) this.set({ told: null }); }

  // Build -------------------------------------------------------------------

  private keep(own: OwnCycle) { this.set({ own }); write(OWN_KEY, own); }
  setWord(word: string) {
    this.set({ word });
    if (word !== "-") this.say(readTheka(word)[0]);
  }
  /** Puts a word on a matra. The same word again takes it away. */
  place(matra: number, word = this.state.word, aloud = true) {
    const { own, rolling } = this.state;
    const next = aloud && own.words[matra] === word ? "-" : word;
    this.keep({ ...own, words: own.words.map((w, i) => (i === matra ? next : w)) });
    if (aloud && !rolling && next !== "-") this.say(readTheka(next)[0]);
  }
  clear() { this.keep({ ...this.state.own, words: this.state.own.words.map(() => "-") }); }
  reset() { this.keep(ownOf(this.state.own.from)); }
  record() {
    const recording = !this.state.recording;
    this.set({ recording });
    if (recording && !this.state.rolling) this.start();
  }
}

export const tabla = new TablaMachine();
export const useTabla = () => useSyncExternalStore(tabla.subscribe, tabla.get, () => START);
/** The place in the cycle that is sounding now, in matras, or -1. Kept apart so that only what follows it is drawn again. */
export const useAt = () => useSyncExternalStore(tabla.subscribeStep, tabla.getAt, () => -1);
