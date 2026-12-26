import { useSyncExternalStore } from "react";
import { audio, clock } from "./audio";
import { BEAT_LESSONS } from "./beat-lessons";
import { BEATS, BEAT_ORDER, beatById } from "./beats";
import { DrumLoop } from "./drum-loop";
import { KITS, type Kit } from "./drum-sounds";
import { DRUMS, countsOf, fillOf, hitAt, stepsIn, strokesAt, withHit, type FillId, type Hit, type Lane, type Meter, type Part, type Pattern } from "./drums";

export type DrumMode = "play" | "learn" | "build" | "ear";
export const DRUM_MODES: { id: DrumMode; name: string; line: string; more: string }[] = [
  { id: "play", name: "Play", line: "Play: no rules and no score. Hit any drum, or start the beat and join in.", more: "No rules and no score. Start a beat, silence the kick, snare or cymbals, and play that part yourself." },
  { id: "learn", name: "Learn", line: "", more: "The beat is taken apart and handed to you one drum at a time. The app plays a bar, you play it back, and each hit is marked early, on time or late. Two clean bars bring in the next drum." },
  { id: "build", name: "Build", line: "", more: "Write a beat of your own on the grid, or press Record and play it in. The app tells you what you have made and which known beat it is closest to." },
  { id: "ear", name: "Ear", line: "", more: "A listening quiz. A beat plays with its grid hidden, and you choose which of four it was. Listen for the snare first." },
];

/** How a hit in Learn compares with the beat. */
export type Verdict = "good" | "early" | "late" | "miss";
export type Lesson = {
  stage: number; phase: "ready" | "listen" | "play" | "done";
  /** Clean bars in a row, out of the two that are needed. */
  clean: number;
  marks: Record<string, Verdict>;
  last: { hits: number; total: number; extra: number; lean: number } | null;
};
type Quiz = { answer: string; options: string[]; guess: string | null; streak: number; round: number };
export type Own = Meter & { pattern: Pattern; from: string };

export type DrumState = {
  mode: DrumMode; beatId: string; previousId: string;
  kit: Kit; bpm: number; swing: number;
  rolling: boolean;
  /** Parts the player has taken over. */
  muted: Part[];
  fill: FillId; autoFill: boolean; fillSoon: boolean;
  own: Own; recording: boolean;
  lesson: Lesson;
  quiz: Quiz | null;
  told: string | null;
  learned: Record<string, number>;
};

const CLEAN_BARS = 2;
const FRESH: Lesson = { stage: 0, phase: "ready", clean: 0, marks: {}, last: null };
const OWN_KEY = "eighteen-ladders:beat";
const LEARNED_KEY = "eighteen-ladders:beats-learned";
const FIRST_ROUNDS = ["rock", "disco", "half-time", "shuffle", "funk", "waltz"];
const rock = beatById("rock");

const START: DrumState = {
  mode: "play", beatId: "rock", previousId: "disco", kit: "studio", bpm: rock.bpm, swing: 0.5, rolling: false, muted: [],
  fill: "round", autoFill: false, fillSoon: false, own: { groups: rock.groups, quarter: rock.quarter, pattern: rock.pattern, from: "rock" }, recording: false,
  lesson: FRESH, quiz: null, told: null, learned: {},
};

const read = <T,>(key: string): T | null => {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") as T | null; } catch { return null; }
};
const write = (key: string, value: unknown) => {
  // Private browsing: it still lasts for this visit.
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* nothing to do */ }
};
const shuffled = <T,>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** Hits of these drums count for each other, so a player can choose a sticking. */
const family = (lane: Lane) => (lane === "open" || lane === "pedal" ? "hat" : lane);
export const markKey = (lane: Lane, step: number) => `${lane}-${step}`;

/** The pattern of a stage of a lesson: everything added so far. */
export function stagePattern(beatId: string, stage: number): Pattern {
  return BEAT_LESSONS[beatId].build.slice(0, stage + 1).reduce<Pattern>((all, s) => ({ ...all, ...s.add }), {});
}

/** The drummer behind the drums page: what is played, what the player did, and how the two compare. */
class DrumMachine {
  private state = START;
  private listeners = new Set<() => void>();
  private stepListeners = new Set<() => void>();
  private step = -1;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private loop: DrumLoop;
  /** What the player should be hitting around now. */
  private due: { lane: Lane; step: number; t: number; done: boolean }[] = [];
  private extra = 0;
  private leans: number[] = [];
  /** Steps heard recently, so that a recorded hit can find its place. */
  private recent: { step: number; t: number }[] = [];
  private crashNext = false;
  private fillNow: { from: number; pattern: Pattern } | null = null;
  private kitChosen = false;
  /** Moves the drum in the picture. */
  onStrike?: (lane: Lane, vel: number, byPlayer: boolean) => void;

  constructor() {
    this.loop = new DrumLoop(
      () => stepsIn(this.meter()),
      () => 60 / this.state.bpm / this.meter().quarter,
      (step, t, seconds, bar) => this.play(step, t, seconds, bar),
      (bar, t) => this.bar(bar, t),
    );
  }

  // Store -----------------------------------------------------------------

  subscribe = (l: () => void) => { this.listeners.add(l); return () => void this.listeners.delete(l); };
  get = () => this.state;
  subscribeStep = (l: () => void) => { this.stepListeners.add(l); return () => void this.stepListeners.delete(l); };
  getStep = () => this.step;
  private set(next: Partial<DrumState>) { this.state = { ...this.state, ...next }; this.listeners.forEach((l) => l()); }
  private setLesson(next: Partial<Lesson>) { this.set({ lesson: { ...this.state.lesson, ...next } }); }
  private setStep(step: number) { if (step !== this.step) { this.step = step; this.stepListeners.forEach((l) => l()); } }
  private later(seconds: number, run: () => void) {
    const timer = setTimeout(() => { this.timers.delete(timer); run(); }, Math.max(0, seconds * 1000));
    this.timers.add(timer);
  }

  /** Brings back what was saved in this browser. Runs once the page is up, so the server and the browser agree at first. */
  restore() {
    const own = read<Own>(OWN_KEY);
    const learned = read<Record<string, number>>(LEARNED_KEY);
    this.set({ ...(own?.groups && own.pattern ? { own } : {}), ...(learned ? { learned } : {}) });
  }

  // What is being played ---------------------------------------------------

  /** The beat on show, which in the quiz is the hidden answer. */
  beat() { const { mode, quiz, beatId } = this.state; return beatById(mode === "ear" && quiz ? quiz.answer : beatId); }
  meter(): Meter { return this.state.mode === "build" ? this.state.own : this.beat(); }
  pattern(): Pattern {
    const { mode, own, beatId, lesson } = this.state;
    if (mode === "build") return own.pattern;
    return mode === "learn" ? stagePattern(beatId, lesson.stage) : this.beat().pattern;
  }

  private bar(bar: number, t: number) {
    const { mode, autoFill, fillSoon, fill, lesson } = this.state;
    if (mode === "learn") {
      if (bar === 0) return;
      // The app shows the bar first. After that it is the player's turn, and every bar is judged as it ends.
      if (bar === 1) this.later(t - clock(), () => this.setLesson({ phase: "play", marks: {} }));
      else this.later(t - clock() + 0.1 + audio.lag, () => this.judge(lesson.stage, t));
      return;
    }
    this.fillNow = null;
    if (fillSoon || (autoFill && bar % 4 === 3)) this.fillNow = fillOf(fill, this.meter());
    if (fillSoon) this.set({ fillSoon: false });
  }

  private play(step: number, t: number, seconds: number, bar: number) {
    const { mode, muted, swing } = this.state;
    const meter = this.meter();
    const filling = this.fillNow && step >= this.fillNow.from ? this.fillNow : null;
    const pattern = filling?.pattern ?? this.pattern();
    const guiding = mode === "learn" && bar > 0;
    let strokes = strokesAt(pattern, meter, step, t, seconds, swing);
    if (step === 0 && this.crashNext && !filling) {
      strokes = [...strokes.filter((s) => s.lane !== "hat"), { lane: "crash", t, vel: 0.9 }, { lane: "kick", t, vel: 0.9 }];
      this.crashNext = false;
    }
    if (filling && step === stepsIn(meter) - 1) this.crashNext = true;
    for (const { lane, t: at, vel } of strokes) {
      if (muted.includes(DRUMS[lane].part) && !filling) continue;
      // In Learn the app steps back once the player takes over, but stays there to lean on.
      audio.drum(lane, at, guiding ? vel * 0.42 : vel);
      if (!guiding && mode !== "ear") this.later(at - clock() + audio.lag, () => { if (this.loop.playing) this.onStrike?.(lane, vel, false); });
    }
    if (mode === "learn") {
      const { on, beat } = countsOf(meter)[step];
      if (on) audio.click(t, beat === 0);
      if (guiding) {
        const late = strokesAt(pattern, meter, step, t, seconds, swing);
        for (const lane of new Set(late.map((s) => s.lane))) this.due.push({ lane, step, t: late.find((s) => s.lane === lane)!.t, done: false });
      }
    }
    this.recent = [...this.recent.slice(-3), { step, t }];
    // The picture waits for the ear, which hears a sound slightly after it was made.
    this.later(t - clock() + audio.lag, () => { if (this.loop.playing) this.setStep(step); });
  }

  // The player --------------------------------------------------------------

  /** The player hits a drum. */
  hit(lane: Lane, vel = 0.85) {
    audio.wake();
    audio.drum(lane, clock(), vel);
    this.onStrike?.(lane, vel, true);
    const { mode, lesson, recording, own } = this.state;
    const now = clock() - audio.lag;
    if (mode === "learn" && this.loop.playing && lesson.phase === "play") {
      const seconds = 60 / this.state.bpm / this.meter().quarter;
      const reach = Math.max(0.06, Math.min(0.12, seconds * 0.6));
      const near = this.due.filter((d) => !d.done && family(d.lane) === family(lane) && Math.abs(d.t - now) < reach).sort((a, b) => Math.abs(a.t - now) - Math.abs(b.t - now))[0];
      if (!near) { this.extra++; return; }
      near.done = true;
      const off = now - near.t;
      this.leans.push(off);
      const good = Math.min(0.045, reach * 0.5);
      this.setLesson({ marks: { ...lesson.marks, [markKey(near.lane, near.step)]: off < -good ? "early" : off > good ? "late" : "good" } });
    }
    if (mode === "build" && recording && this.loop.playing && this.recent.length) {
      const seconds = 60 / this.state.bpm / own.quarter;
      const from = this.recent.reduce((a, b) => (Math.abs(b.t - now) < Math.abs(a.t - now) ? b : a));
      const step = (from.step + Math.round((now - from.t) / seconds) + stepsIn(own)) % stepsIn(own);
      this.write({ ...own, pattern: withHit(own.pattern, own, lane, step, vel < 0.45 ? "g" : "x") });
    }
  }

  /** Looks back at the bar that has just ended. */
  private judge(stage: number, end: number) {
    const { lesson, mode, beatId, bpm, learned } = this.state;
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
    if (clean < CLEAN_BARS) {
      const early = Object.fromEntries(this.due.filter((d) => d.done).map((d) => [markKey(d.lane, d.step), "good" as const]));
      this.setLesson({ clean, last, marks: early });
      return;
    }
    const stages = BEAT_LESSONS[beatId].build.length;
    this.halt();
    if (stage + 1 < stages) {
      this.setLesson({ ...FRESH, stage: stage + 1, last });
      this.later(0.9, () => { if (this.state.mode === "learn" && !this.loop.playing && this.state.lesson.phase === "ready") this.start(); });
    } else {
      const next = { ...learned, [beatId]: Math.max(bpm, learned[beatId] ?? 0) };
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
    this.crashNext = false;
    this.fillNow = null;
    if (this.state.mode === "learn") {
      const { lesson } = this.state;
      this.setLesson({ ...FRESH, stage: lesson.phase === "done" ? 0 : lesson.stage, phase: "listen" });
    }
    this.set({ rolling: true, told: null });
    this.loop.start(0.12);
  }
  /** Stops the sound without changing what is on screen. */
  private halt() {
    this.loop.stop();
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    audio.cancel();
    this.setStep(-1);
    this.set({ rolling: false, fillSoon: false });
  }
  stop = () => {
    this.halt();
    if (this.state.mode === "learn" && this.state.lesson.phase !== "done") this.setLesson({ phase: "ready", clean: 0, marks: {}, last: null });
    if (this.state.recording) this.set({ recording: false });
  };
  toggle() { if (this.state.rolling) this.stop(); else this.start(); }

  // Choosing ----------------------------------------------------------------

  pick(id: string) {
    const { mode, quiz, beatId, rolling } = this.state;
    if (mode === "ear" && quiz && !quiz.guess) {
      if (!quiz.options.includes(id)) return;
      this.set({ quiz: { ...quiz, guess: id, streak: id === quiz.answer ? quiz.streak + 1 : 0 }, beatId: quiz.answer });
      if (!rolling) this.start();
      return;
    }
    const beat = beatById(id);
    const changed = id !== beatId;
    this.halt();
    if (!this.kitChosen) this.useKit(beat.kit ?? "studio");
    this.set({
      beatId: id, bpm: mode === "learn" ? Math.round(beat.bpm * 0.7) : beat.bpm, swing: beat.swing ?? 0.5, told: null, lesson: FRESH, quiz: mode === "ear" ? null : quiz,
      ...(changed ? { previousId: beatId } : {}),
    });
    if (mode === "ear") this.set({ mode: "play" });
    if (mode === "build") this.write({ groups: beat.groups, quarter: beat.quarter, pattern: beat.pattern, from: id });
    // A new beat is heard at once, unless the player is about to be tested on it.
    if (mode !== "learn") this.start();
  }
  next(by: 1 | -1) { this.pick(BEAT_ORDER[(BEAT_ORDER.findIndex((b) => b.id === this.state.beatId) + by + BEAT_ORDER.length) % BEAT_ORDER.length].id); }

  go(mode: DrumMode) {
    if (mode === this.state.mode) return;
    this.halt();
    const beat = beatById(this.state.beatId);
    this.set({
      mode, lesson: FRESH, quiz: null, recording: false,
      bpm: mode === "learn" ? Math.round(beat.bpm * 0.7) : beat.bpm, swing: beat.swing ?? 0.5,
      told: DRUM_MODES.find((m) => m.id === mode)?.line || null,
    });
    if (mode === "ear") this.ask();
  }
  ask() {
    const from = this.state.quiz;
    const round = (from?.round ?? 0) + 1;
    const pool = (round <= 5 ? FIRST_ROUNDS.map(beatById) : BEATS).filter((b) => b.id !== from?.answer);
    const options = shuffled(pool).slice(0, 4);
    const answer = shuffled(options)[0];
    this.halt();
    // The usual kit and the exact tempo would give the answer away.
    if (!this.kitChosen) this.useKit("studio");
    const bpm = Math.round(answer.bpm * (0.88 + Math.random() * 0.2));
    this.set({ quiz: { answer: answer.id, options: options.map((o) => o.id), guess: null, streak: from?.streak ?? 0, round }, bpm, swing: answer.swing ?? 0.5, told: null });
    this.start();
  }

  setStage(stage: number) {
    this.halt();
    this.setLesson({ ...FRESH, stage });
  }
  private useKit(kit: Kit) {
    audio.kit = kit;
    audio.prepareKit(kit);
    this.set({ kit });
  }
  setKit(kit: Kit) {
    this.kitChosen = true;
    audio.wake();
    this.useKit(kit);
    this.set({ told: KITS.find((k) => k.id === kit)!.line });
    if (!this.state.rolling) { const t = clock() + 0.03; audio.drum("kick", t, 0.9); audio.drum("snare", t + 0.28, 0.85); audio.drum("hat", t + 0.56, 0.8); }
  }
  setBpm(bpm: number) { this.set({ bpm: Math.max(40, Math.min(200, bpm)) }); }
  setSwing(swing: number) {
    this.set({ swing, told: "Swing holds back every second small note. 50 is even, 67 is a full shuffle, and most hip-hop sits between 54 and 62." });
  }
  toggleMute(part: Part) {
    const { muted } = this.state;
    this.set({ muted: muted.includes(part) ? muted.filter((p) => p !== part) : [...muted, part] });
  }
  setFill(fill: FillId) { this.set({ fill }); }
  toggleAutoFill() { this.set({ autoFill: !this.state.autoFill }); }
  /** Plays a fill at the end of this bar, or on its own when nothing is playing. */
  playFill() {
    audio.wake();
    const { rolling, fill, bpm, swing } = this.state;
    const meter = this.meter();
    const made = fillOf(fill, meter);
    if (rolling) {
      // Still time to change the end of this bar.
      if (this.step < made.from - 1) this.fillNow = made;
      else this.set({ fillSoon: true });
      return;
    }
    const seconds = 60 / bpm / meter.quarter;
    const begin = clock() + 0.06;
    const total = stepsIn(meter);
    const strokes = Array.from({ length: total - made.from }, (_, i) => strokesAt(made.pattern, meter, made.from + i, begin + i * seconds, seconds, swing)).flat();
    const end = begin + (total - made.from) * seconds;
    [...strokes, { lane: "crash" as const, t: end, vel: 0.9 }, { lane: "kick" as const, t: end, vel: 0.9 }].forEach(({ lane, t, vel }) => {
      audio.drum(lane, t, vel);
      this.later(t - clock(), () => this.onStrike?.(lane, vel, false));
    });
  }
  quietTold() { if (this.state.told) this.set({ told: null }); }

  // Build -------------------------------------------------------------------

  private write(own: Own) { this.set({ own }); write(OWN_KEY, own); }
  /** Off, a hit, an accent, a ghost note, and off again. */
  cycle(lane: Lane, step: number) {
    const { own, rolling } = this.state;
    const order: (Hit | null)[] = [null, "x", "X", "g"];
    const now = hitAt(own.pattern, lane, step);
    const next = order[(Math.max(0, order.indexOf(now)) + 1) % order.length];
    this.write({ ...own, pattern: withHit(own.pattern, own, lane, step, next) });
    if (next && !rolling) { audio.wake(); audio.drum(lane, clock(), next === "g" ? 0.26 : next === "X" ? 1 : 0.78); this.onStrike?.(lane, 0.7, false); }
  }
  clear() { this.write({ ...this.state.own, pattern: {} }); }
  record() {
    const recording = !this.state.recording;
    this.set({ recording });
    if (recording && !this.state.rolling) this.start();
  }
}

export const machine = new DrumMachine();
export const useDrums = () => useSyncExternalStore(machine.subscribe, machine.get, () => START);
/** The step sounding now, or -1. Kept apart so that only what follows the beat is drawn again. */
export const useStep = () => useSyncExternalStore(machine.subscribeStep, machine.getStep, () => -1);
