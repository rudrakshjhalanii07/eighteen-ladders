"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { audio, clock, type Sound } from "@/lib/audio";
import { DROPS, Juggle, type BallView } from "@/lib/juggle";
import { HIGH, LOW, MIDIS, isBlack, touchPoint } from "@/lib/keys";
import { saveBest, useRecords } from "@/lib/records";
import {
  FAMILIES, SCALES, chordsOf, homeMidi, intervalName, notesOf, scaleById, spell, stepName, stepSizes, type Scale,
} from "@/lib/scales";
import type { Mark, Rect, Stage } from "@/lib/stage";
import { THEMES, setTheme, useTheme } from "@/lib/theme";
import { Transport } from "@/lib/transport";
import { Choice, Fader, Glyph } from "./controls";
import KeyDial, { FIFTHS } from "./KeyDial";
import Logo from "./Logo";
import Ruler from "./Ruler";
import Splash from "./Splash";

type Mode = "play" | "juggle" | "build" | "ear";
type Backing = "chords" | "arpeggio" | "drone" | "click";

const MODES: { id: Mode; name: string }[] = [
  { id: "play", name: "Play" }, { id: "juggle", name: "Juggle" }, { id: "build", name: "Build" }, { id: "ear", name: "Ear" },
];
/** Glyphs show how each sound fades, and how each accompaniment fills a bar. */
const SOUNDS: { id: Sound; name: string; levels: number[] }[] = [
  { id: "piano", name: "Piano", levels: [1, 0.72, 0.52, 0.4, 0.3, 0.24, 0.2, 0.2] },
  { id: "vibes", name: "Vibraphone", levels: [1, 0.8, 0.9, 0.68, 0.76, 0.54, 0.6, 0.4] },
  { id: "strings", name: "Strings", levels: [0.3, 0.6, 0.85, 1, 1, 1, 0.75, 0.4] },
];
const BACKINGS: { id: Backing; name: string; levels: number[] }[] = [
  { id: "chords", name: "Chords", levels: [1, 0.85, 0.85, 0.85, 0.85, 0.85, 0.7, 0.45] },
  { id: "arpeggio", name: "Arpeggio", levels: [0.25, 0.5, 0.75, 1, 0.25, 0.5, 0.75, 1] },
  { id: "drone", name: "Drone", levels: [0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4] },
  { id: "click", name: "Click", levels: [1, 0, 0.6, 0, 0.6, 0, 0.6, 0] },
];
const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "\\"];
const LETTERS = ["a", "s", "d", "f", "j", "k", "l", ";"];
const CHROMATIC = scaleById("chromatic");
const FIRST_ROUNDS = ["major", "natural-minor", "major-pentatonic", "harmonic-minor", "blues"];
/** Same order as the columns on screen, so the arrow keys follow the eye. */
const ORDER = FAMILIES.flatMap((f) => SCALES.filter((s) => s.family === f.id));

const shuffle = <T,>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** Moves a pitch class into the octave starting at `low`. */
const fold = (pc: number, low: number) => low + ((((pc - low) % 12) + 12) % 12);

type Run = { phase: "ready" | "running" | "paused" | "over"; catches: number; drops: number; pattern: string; weak: string | null; mixed: boolean };
const NO_RUN: Run = { phase: "ready", catches: 0, drops: 0, pattern: "", weak: null, mixed: false };
type Quiz = { answer: string; options: string[]; guess: string | null; streak: number; round: number };

/** Twelve slots, one per semitone: tall where the scale has a note. */
function Fingerprint({ scale }: { scale: Scale }) {
  const notes = notesOf(scale, 0);
  return (
    <span className="print" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => <i key={i} data-kind={notes.find((n) => n.midi - notes[0].midi === i)?.kind} />)}
    </span>
  );
}

export default function Game() {
  const [mode, setMode] = useState<Mode>("play");
  const [scaleId, setScaleId] = useState("major");
  const [previousId, setPreviousId] = useState("natural-minor");
  const [root, setRoot] = useState(0);
  const [sound, setSound] = useState<Sound>("piano");
  const [volume, setVolume] = useState(80);
  const [bpm, setBpm] = useState(76);
  const [backing, setBacking] = useState<Backing>("chords");
  const [rolling, setRolling] = useState(false);
  const [chordAt, setChordAt] = useState(0);
  const [pulse, setPulse] = useState(0);
  const [struck, setStruck] = useState<number | null>(null);
  /** Semitones above home of the last note the player struck. */
  const [reached, setReached] = useState<number | null>(null);
  const [run, setRun] = useState<Run>(NO_RUN);
  const [picked, setPicked] = useState<number[]>([0]);
  const [verdict, setVerdict] = useState<"right" | "wrong" | null>(null);
  const [hint, setHint] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [rects, setRects] = useState<Rect[]>([]);
  const [failed, setFailed] = useState(false);
  const [midiState, setMidiState] = useState<"off" | "on" | "none">("off");
  const best = useRecords();
  const theme = useTheme();

  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const transport = useRef<Transport | null>(null);
  const game = useRef<Juggle | null>(null);
  const pausedAt = useRef(0);
  const tour = useRef<{ midi: number; t: number }[]>([]);
  const freshHarmony = useRef(true);
  const info = useRef<HTMLDivElement>(null);

  const hidden = mode === "ear" && !!quiz && !quiz.guess;
  const scale = scaleById(hidden && quiz ? quiz.answer : scaleId);
  const home = homeMidi(root);
  const notes = useMemo(() => notesOf(scale, root), [scale, root]);
  const chords = useMemo(() => chordsOf(scale, root), [scale, root]);
  const keyNames = useMemo(() => Array.from({ length: 12 }, (_, pc) => spell(pc, hidden ? ["1"] : scale.degrees)[0]), [scale, hidden]);
  const free = hidden || (mode === "build" && verdict !== "right");
  /** What the computer keys play: scale notes normally, every semitone while the scale is a puzzle. */
  const playable = useMemo(() => (free ? notesOf(CHROMATIC, root) : notes), [free, notes, root]);
  /** The staircase is as wide as the keys below it. */
  const span = rects.length ? rects[rects.length - 1].left + rects[rects.length - 1].width - rects[0].left : undefined;
  const live = run.phase === "running" || run.phase === "paused";
  const chordIndex = chordAt % chords.length;

  const marks: Mark[] = useMemo(
    () =>
      MIDIS.map((m) => {
        const step = (m - home + 24) % 12;
        const note = notes.find((n) => n.midi % 12 === m % 12);
        if (hidden) return step === 0 ? "home" : "blank";
        if (mode === "build" && verdict !== "right") {
          if (step === 0) return "home";
          if (!picked.includes(step)) return "blank";
          return verdict === "wrong" && !note ? "wrong" : "plain";
        }
        return note?.kind ?? "out";
      }),
    [home, notes, hidden, mode, verdict, picked],
  );

  // Stage and transport ---------------------------------------------------

  function finish(g: Juggle) {
    transport.current?.stop();
    audio.clearBed();
    setRolling(false);
    const weak = [...g.misses].sort((a, b) => b[1] - a[1])[0];
    const note = weak && notes[weak[0]];
    if (!run.mixed) saveBest(scale.id, g.catches);
    setRun((r) => ({ ...r, phase: "over", drops: g.drops, catches: g.catches, weak: note ? `${note.name}, the ${intervalName(note.degree).toLowerCase()}` : null }));
  }

  const frame = useEffectEvent((now: number): BallView[] => {
    while (tour.current.length && tour.current[0].t <= now) {
      const { midi } = tour.current.shift()!;
      if (hidden) continue;
      stage.current?.strike(midi);
      setStruck(midi);
    }
    const g = game.current;
    if (!g || run.phase === "ready") return [];
    if (run.phase === "paused") return g.view(pausedAt.current);
    if (run.phase === "running" && !g.over) {
      const dropped = g.tick(now);
      if (dropped.length) {
        audio.drop();
        if (g.over) finish(g);
        else setRun((r) => ({ ...r, drops: g.drops }));
      }
    }
    return g.view(now);
  });

  const beat = useEffectEvent((b: number, t: number, seconds: number) => {
    const index = Math.floor(b / 4) % chords.length;
    const inBar = b % 4;
    // Beats are scheduled slightly early; the light waits for the sound.
    setTimeout(() => {
      setPulse(inBar);
      if (inBar === 0) setChordAt(index);
    }, Math.max(0, (t - clock()) * 1000));
    const { pcs } = chords[index];
    const voices = pcs.map((pc) => fold(pc, 52));
    // A new scale or key is voiced on the very next beat instead of waiting for the bar.
    const start = inBar === 0 || freshHarmony.current;
    freshHarmony.current = false;
    if (backing === "click" || mode === "juggle") audio.click(t, inBar === 0);
    if (backing === "click" || backing === "drone") return;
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
  });

  useEffect(() => {
    let gone = false;
    let made: Stage | null = null;
    const clockwork = new Transport(76, (b, t, s) => beat(b, t, s));
    transport.current = clockwork;
    void import("@/lib/stage").then(({ Stage }) => {
      if (gone || !canvas.current) return;
      try {
        made = new Stage(canvas.current);
      } catch {
        setFailed(true);
        return;
      }
      stage.current = made;
      made.onFrame = (now) => frame(now);
      made.onLayout = setRects;
      audio.prepare();
    }).catch(() => { if (!gone) setFailed(true); });
    return () => {
      gone = true;
      clockwork.stop();
      made?.dispose();
      stage.current = null;
    };
  }, []);

  const ready = rects.length > 0;
  useEffect(() => {
    if (!ready) return;
    stage.current?.setMarks(marks);
    stage.current?.setHome(home);
  }, [marks, home, ready]);
  useEffect(() => {
    const colors = THEMES.find((t) => t.id === theme);
    if (ready && colors) stage.current?.setTheme(colors.stage);
  }, [theme, ready]);
  useEffect(() => {
    const box = info.current;
    if (!ready || !box) return;
    const watch = new ResizeObserver(() => {
      // Only the full layout counts, so the piano doesn't jump when a run hides the bar.
      if (box.querySelector(".ruler")) stage.current?.setReserve(box.offsetHeight + 22);
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, [ready]);
  useEffect(() => {
    if (ready) stage.current?.setChord(rolling && !free ? chords[chordIndex].pcs : []);
  }, [chords, chordIndex, rolling, free, ready]);
  useEffect(() => {
    audio.setDrone(rolling && backing === "drone" ? home : null);
  }, [rolling, backing, home]);

  // Playing ---------------------------------------------------------------

  function quiet() {
    tour.current = [];
    audio.cancel();
  }

  function playScale(s: Scale, pc = root, down = true) {
    audio.wake();
    quiet();
    setStruck(null);
    const up = notesOf(s, pc).map((n) => n.midi);
    const line = down ? [...up, ...up.slice(0, -1).reverse()] : up;
    // Half a second a note at the default tempo, with a breath on the top note.
    const gap = (38 / bpm) * (s.id === "chromatic" ? 0.7 : 1);
    const start = clock() + 0.08;
    const top = up.length - 1;
    tour.current = line.map((midi, i) => ({ midi, t: start + (i + (i > top ? 0.5 : 0)) * gap }));
    tour.current.forEach(({ midi, t }) => audio.note(midi, t, 0.72));
  }

  function press(midi: number, vel = 0.85, slide = false) {
    if (run.phase === "paused") return;
    const now = clock();
    audio.wake();
    if (tour.current.length) quiet();
    setReached(midi === home + 12 ? 12 : (midi - home + 48) % 12);
    audio.note(midi, now, vel);
    stage.current?.strike(midi);
    setStruck(midi);
    const step = (midi - home + 48) % 12;
    if (mode === "build" && verdict !== "right" && step !== 0 && !slide) {
      setVerdict(null);
      setPicked((p) => (p.includes(step) ? p.filter((s) => s !== step) : [...p, step]));
    }
    const g = game.current;
    if (g && run.phase === "running") {
      // Any octave counts, so a MIDI keyboard can be played in a comfortable register.
      const bars = notes.flatMap((n, i) => (n.midi % 12 === midi % 12 ? [i] : []));
      const exact = bars.filter((i) => notes[i].midi === midi);
      const inRange = midi >= home && midi <= home + 12;
      if ((inRange ? exact : bars).some((i) => g.press(i, now))) {
        setRun((r) => ({ ...r, catches: g.catches, pattern: g.patternName }));
      }
    }
  }

  function roll() {
    audio.wake();
    quiet();
    freshHarmony.current = true;
    setChordAt(0);
    transport.current?.start();
    setRolling(true);
  }
  function stopRolling() {
    transport.current?.stop();
    audio.clearBed();
    setRolling(false);
  }

  function endRun() {
    game.current = null;
    setRun(NO_RUN);
  }
  function startJuggle() {
    if (!transport.current) return;
    roll();
    game.current = new Juggle(notes.map((n) => touchPoint(n.midi)), transport.current.beatAfter);
    setRun({ ...NO_RUN, phase: "running", pattern: game.current.patternName });
  }
  function pause() {
    pausedAt.current = clock();
    stopRolling();
    if (run.phase === "running") setRun((r) => ({ ...r, phase: "paused" }));
  }
  function resume() {
    audio.wake();
    freshHarmony.current = true;
    const gap = transport.current?.resume() ?? 0;
    game.current?.shift(gap);
    setRolling(true);
    setRun((r) => ({ ...r, phase: "running" }));
  }

  /** The one button that starts and stops whatever the current mode does. */
  function toggle() {
    if (run.phase === "running") pause();
    else if (run.phase === "paused") resume();
    else if (mode === "juggle") startJuggle();
    else if (rolling) stopRolling();
    else roll();
  }

  // Switching -------------------------------------------------------------

  /** Applies a new scale and key without stopping anything that is playing. */
  function change(id: string, pc: number) {
    const next = scaleById(id);
    if (id !== scaleId) setPreviousId(scaleId);
    setScaleId(id);
    setRoot(pc);
    setReached(null);
    freshHarmony.current = true;
    if (rolling) audio.clearBed();
    if (mode === "build") resetBuild();
    if (game.current && live) {
      game.current.retune(notesOf(next, pc).map((n) => touchPoint(n.midi)));
      setRun((r) => ({ ...r, mixed: true }));
    } else if (run.phase === "over") endRun();
    if (!rolling && (mode === "play" || mode === "ear")) playScale(next, pc, false);
  }

  function pick(id: string) {
    if (hidden && quiz) {
      if (!quiz.options.includes(id)) return;
      setQuiz({ ...quiz, guess: id, streak: id === quiz.answer ? quiz.streak + 1 : 0 });
      setScaleId(quiz.answer);
      playScale(scaleById(quiz.answer));
      return;
    }
    change(id, root);
  }
  function pickRoot(pc: number) {
    if (hidden && quiz) {
      setRoot(pc);
      playScale(scaleById(quiz.answer), pc);
    } else change(scaleId, pc);
  }

  function resetBuild() {
    setPicked([0]);
    setVerdict(null);
    setHint(false);
  }
  function checkBuild() {
    const want = notes.slice(0, -1).map((n) => n.midi - home).join();
    const right = [...picked].sort((a, b) => a - b).join() === want;
    setVerdict(right ? "right" : "wrong");
    if (right) playScale(scale);
  }

  function nextQuiz(from: Quiz | null) {
    stopRolling();
    const round = (from?.round ?? 0) + 1;
    const pool = (round <= 5 ? FIRST_ROUNDS.map(scaleById) : SCALES.filter((s) => s.id !== "chromatic")).filter((s) => s.id !== from?.answer);
    const options = shuffle(pool).slice(0, 4);
    const answer = shuffle(options)[0];
    setQuiz({ answer: answer.id, options: options.map((o) => o.id), guess: null, streak: from?.streak ?? 0, round });
    setStruck(null);
    playScale(answer);
  }

  function go(next: Mode) {
    if (next === mode) return;
    quiet();
    if (live) stopRolling();
    endRun();
    setMode(next);
    if (next === "build") { resetBuild(); stopRolling(); }
    if (next === "ear") nextQuiz(null);
    else setQuiz(null);
  }

  function changeBpm(v: number) {
    const next = Math.max(40, Math.min(160, v));
    setBpm(next);
    transport.current?.setBpm(next);
  }

  // Input -----------------------------------------------------------------

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const inField = e.target instanceof HTMLInputElement;
    const key = e.key.toLowerCase();
    const arrows: Record<string, () => void> = {
      arrowright: () => pick(ORDER[(ORDER.findIndex((s) => s.id === scaleId) + 1) % ORDER.length].id),
      arrowleft: () => pick(ORDER[(ORDER.findIndex((s) => s.id === scaleId) + ORDER.length - 1) % ORDER.length].id),
      arrowup: () => pickRoot(FIFTHS[(FIFTHS.indexOf(root) + 1) % 12]),
      arrowdown: () => pickRoot(FIFTHS[(FIFTHS.indexOf(root) + 11) % 12]),
    };
    if (arrows[key]) {
      if (inField || (hidden && (key === "arrowleft" || key === "arrowright"))) return;
      e.preventDefault();
      arrows[key]();
      return;
    }
    if (e.repeat) return;
    let i = DIGITS.indexOf(key);
    if (i < 0 && playable.length <= 8) i = LETTERS.indexOf(key);
    if (i >= 0) {
      if (playable[i]) { e.preventDefault(); press(playable[i].midi); }
    } else if (key === " ") {
      // Space always belongs to the transport, even when a button was clicked last.
      e.preventDefault();
      toggle();
    } else if (key === "x" && !hidden) pick(previousId);
    else if (key === "enter" && !(e.target instanceof Element && e.target.closest("button, [role=button]"))) playScale(scale);
    else if (key === "escape") { quiet(); if (live) { stopRolling(); endRun(); } else stopRolling(); }
  });
  const onKeyUp = useEffectEvent((e: KeyboardEvent) => { if (e.key === " ") e.preventDefault(); });
  const onHide = useEffectEvent(() => { if (document.hidden && rolling) pause(); });
  const onMidi = useEffectEvent((data: Uint8Array | null) => {
    if (data && (data[0] & 0xf0) === 0x90 && data[2] > 0) press(data[1], 0.35 + (data[2] / 127) * 0.65);
  });
  const [midiAccess, setMidiAccess] = useState<MIDIAccess | null>(null);

  useEffect(() => {
    const down = (e: KeyboardEvent) => onKey(e);
    const up = (e: KeyboardEvent) => onKeyUp(e);
    const hide = () => onHide();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);

  useEffect(() => {
    if (!midiAccess) return;
    const listen = (e: Event) => onMidi((e as MIDIMessageEvent).data);
    let inputs: MIDIInput[] = [];
    const attach = () => {
      inputs.forEach((i) => i.removeEventListener("midimessage", listen));
      inputs = [...midiAccess.inputs.values()];
      inputs.forEach((i) => i.addEventListener("midimessage", listen));
      setMidiState(inputs.length ? "on" : "none");
    };
    attach();
    midiAccess.addEventListener("statechange", attach);
    return () => {
      midiAccess.removeEventListener("statechange", attach);
      inputs.forEach((i) => i.removeEventListener("midimessage", listen));
    };
  }, [midiAccess]);

  async function connectMidi() {
    audio.wake();
    try {
      setMidiAccess(await navigator.requestMIDIAccess());
    } catch {
      setMidiState("none");
    }
  }

  // View ------------------------------------------------------------------

  const names = new Map((free ? notesOf(CHROMATIC, root) : notes).slice(0, -1).map((n) => [n.midi % 12, n]));
  const heard = struck === null ? undefined : names.get(struck % 12);
  const full = `${keyNames[root]} ${scale.name.toLowerCase()}`;

  let title = full;
  let text = scale.about;
  if (mode === "juggle") {
    if (run.phase === "ready") text = `Play each note as the ball touches its key. One lands on every beat, more balls join as you go, and ${DROPS} drops end the run.`;
    if (live) text = `${run.phase === "paused" ? "Paused" : run.pattern} in ${full}`;
    if (live) title = `${run.catches}`;
    if (run.phase === "over") {
      title = `${run.catches} ${run.catches === 1 ? "catch" : "catches"}`;
      text = run.mixed ? "You changed scale during this run, so it doesn't count towards a best." : `Your best in ${scale.name.toLowerCase()} is ${best[scale.id] ?? run.catches}.`;
      if (run.weak) text += ` Most dropped: ${run.weak}.`;
    }
  }
  if (mode === "build") {
    text = hint ? `Steps from home: ${stepSizes(scale).map(stepName).join(", ")}.` : `Mark the ${scale.degrees.length} notes of this scale on the keyboard. Home is already set.`;
    if (verdict === "wrong") {
      const want = notes.slice(0, -1).map((n) => n.midi - home);
      const extra = picked.filter((s) => !want.includes(s)).length;
      const missing = want.filter((s) => !picked.includes(s)).length;
      text = [extra && `${extra} ${extra === 1 ? "note doesn't" : "notes don't"} belong, marked red`, missing && `${missing} ${missing === 1 ? "is" : "are"} missing`].filter(Boolean).join(". ") + ".";
    }
    if (verdict === "right") text = `Correct. ${scale.about}`;
  }
  if (mode === "ear" && quiz) {
    if (hidden) { title = "Which scale is this?"; text = "Choose one of the four lit scales above. Test ideas on the keyboard first if you like."; }
    else if (scaleId === quiz.answer) text = `${quiz.guess === quiz.answer ? "Correct." : `Not ${scaleById(quiz.guess ?? "").name.toLowerCase()}.`} ${scale.about}`;
  }

  /** Major and Lydian differ by one note, so the change between them is offered as that note. */
  const fourth = scaleId === "major" ? { id: "lydian", name: "Raise the fourth" } : scaleId === "lydian" ? { id: "major", name: "Lower the fourth" } : null;

  const main =
    run.phase === "running" ? "Pause" : run.phase === "paused" ? "Resume" : mode === "juggle" ? (run.phase === "over" ? "Juggle again" : "Start juggling") : rolling ? "Stop" : "Play along";

  return (
    <main className="desk" data-theme={theme} data-mode={mode} data-secret={(mode === "build" && verdict !== "right") || undefined}>
      <Splash ready={ready || failed} />
      <header className="top">
        <p className="brand"><Logo raised={mode === "play" && scaleId === "lydian"} />Eighteen Ladders</p>
        <Choice label="Mode" className="modes" options={MODES} value={mode} onChange={go} />
        <div className="output">
          <div className="cells themes" role="group" aria-label="Colour theme">
            {THEMES.map((t) => <button key={t.id} type="button" data-swatch={t.id} aria-label={t.name} title={t.name} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}><i /></button>)}
          </div>
          <Choice label="Sound" className="sounds" options={SOUNDS} value={sound} onChange={(id) => { audio.sound = id; setSound(id); audio.wake(); if (!rolling) audio.note(home); }} />
          <Fader label="Volume" text={`Volume ${volume}`} min={0} max={100} value={volume} onChange={(v) => { setVolume(v); audio.setVolume(v / 100); }} />
          <button type="button" className="btn midi" data-state={midiState} onClick={connectMidi}>
            {midiState === "on" ? "MIDI connected" : midiState === "none" ? "No MIDI found" : "Connect MIDI"}
          </button>
        </div>
      </header>

      <section className="matrix" aria-label="Key and scale">
        <KeyDial names={keyNames} root={root} inScale={free ? [] : notes.map((n) => n.midi % 12)} onPick={pickRoot} />
        <div className="scales">
          <p className="hint" aria-hidden="true"><kbd>←</kbd><kbd>→</kbd></p>
          {FAMILIES.map((f) => {
            const members = SCALES.filter((s) => s.family === f.id);
            return (
              <div className="family" key={f.id} style={{ gridColumn: `span ${members.length}` }} role="group" aria-label={f.name}>
                <h2>{f.name}</h2>
                {members.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={!hidden && s.id === scaleId}
                    disabled={hidden && !quiz?.options.includes(s.id)}
                    data-option={hidden || undefined}
                    onClick={() => pick(s.id)}
                  >
                    {s.name}
                    <Fingerprint scale={s} />
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      <section className="deck">
        <div className="info" ref={info} style={{ "--span": span ? `${Math.round(span)}px` : undefined } as React.CSSProperties} data-live={live || undefined}>
          <div className="say">
            <h1>{title}</h1>
            <p aria-live={live ? "off" : "polite"}>{text}</p>
          </div>
          <div className="cells side">
            {live && (
              <span className="lives" role="img" aria-label={`${DROPS - run.drops} drops left`}>
                {Array.from({ length: DROPS }, (_, i) => <i key={i} data-gone={i >= DROPS - run.drops || undefined} />)}
              </span>
            )}
            {mode === "play" && <button type="button" className="btn" onClick={() => playScale(scale)}>Hear scale</button>}
            {mode === "play" && fourth && <button type="button" className="btn" onClick={() => pick(fourth.id)}>{fourth.name} {previousId === fourth.id && <kbd>X</kbd>}</button>}
            {mode === "play" && previousId !== scaleId && previousId !== fourth?.id && <button type="button" className="btn" onClick={() => pick(previousId)}>Swap to {scaleById(previousId).name.toLowerCase()} <kbd>X</kbd></button>}
            {run.phase === "paused" && <button type="button" className="btn" onClick={endRun}>End run</button>}
            {mode === "build" && verdict !== "right" && (
              <>
                <button type="button" className="btn main" onClick={checkBuild}>Check</button>
                <button type="button" className="btn" onClick={() => playScale(scale)}>Hear scale</button>
                <button type="button" className="btn" onClick={() => { setHint(true); setVerdict(null); }}>Show steps</button>
              </>
            )}
            {mode === "build" && verdict === "right" && (
              <button type="button" className="btn main" onClick={() => change(shuffle(SCALES.filter((s) => s.id !== scaleId && s.id !== "chromatic"))[0].id, root)}>Build another</button>
            )}
            {mode === "ear" && quiz && (
              <>
                {quiz.streak > 1 && <span className="streak">{quiz.streak} in a row</span>}
                {!hidden && <button type="button" className="btn main" onClick={() => nextQuiz(quiz)}>Next scale</button>}
                <button type="button" className="btn" onClick={() => playScale(scale)}>Hear again</button>
              </>
            )}
          </div>
          {!live && !free && <Ruler notes={notes} reached={reached} onPlay={press} />}
          <p className="heard" aria-hidden="true">{heard ? `${heard.name}, ${intervalName(heard.degree).toLowerCase()}` : struck !== null ? "Outside the scale" : ""}</p>
        </div>

        <canvas ref={canvas} className="stage" aria-hidden="true" />
        {failed && <p className="failed">This browser can&apos;t draw the keyboard. Turn on hardware acceleration, or open the page in another browser.</p>}
        <div className="keys" data-small={(ready && rects[0].width < 60) || undefined} role="group" aria-label="Keyboard, F3 to F5">
          {rects.map((r, i) => {
            const midi = LOW + i;
            const note = names.get(midi % 12);
            const slot = playable.findIndex((n) => n.midi === midi);
            const shown = free ? !isBlack(midi) || marks[i] !== "blank" : !!note;
            return (
              <button
                key={midi}
                type="button"
                className="key"
                data-black={isBlack(midi) || undefined}
                data-midi={midi}
                aria-label={note ? note.name.replace("♭", " flat").replace("♯", " sharp") + (midi > HIGH - 12 ? ", upper" : "") : `Key ${i + 1}, outside the scale`}
                aria-pressed={mode === "build" ? picked.includes((midi - home + 24) % 12) : undefined}
                style={r}
                onPointerDown={(e) => { e.currentTarget.releasePointerCapture(e.pointerId); press(midi); }}
                onPointerEnter={(e) => { if (e.buttons) press(midi, 0.7, true); }}
                onClick={(e) => { if (e.detail === 0) press(midi); }}
              >
                {shown && <b>{note?.name}</b>}
                {shown && slot >= 0 && playable.length <= 8 && <kbd>{LETTERS[slot].toUpperCase()}</kbd>}
              </button>
            );
          })}
        </div>
      </section>

      <footer className="transport">
        <button type="button" className="btn main go" onClick={toggle}>
          <span className="beats" aria-hidden="true">{[0, 1, 2, 3].map((n) => <i key={n} data-on={(rolling && n === pulse) || undefined} />)}</span>
          {main}
          <kbd>Space</kbd>
        </button>
        <div className="cells tempo" role="group" aria-label="Tempo">
          <button type="button" aria-label="Slower" onClick={() => changeBpm(bpm - 4)}>−</button>
          <Fader label="Beats per minute" text={`${bpm} bpm`} min={40} max={160} value={bpm} onChange={changeBpm} />
          <button type="button" aria-label="Faster" onClick={() => changeBpm(bpm + 4)}>+</button>
        </div>
        <Choice label="Accompaniment" className="backing" options={BACKINGS} value={backing} onChange={(id) => { audio.clearBed(); freshHarmony.current = true; setBacking(id); }} />
        {!free && (
          <div className="cells chords" role="group" aria-label="Chords in this scale">
            {chords.map((c, i) => (
              <button
                key={i}
                type="button"
                data-now={(rolling && i === chordIndex && backing !== "drone" && backing !== "click") || undefined}
                onClick={() => {
                  audio.wake();
                  c.pcs.map((pc) => fold(pc, home)).forEach((m) => { audio.note(m, clock(), 0.6); stage.current?.strike(m); });
                }}
              >
                {c.name}
                <Glyph levels={Array.from({ length: 12 }, (_, n) => (c.pcs.includes((root + n) % 12) ? 1 : 0))} />
              </button>
            ))}
          </div>
        )}
      </footer>
    </main>
  );
}
