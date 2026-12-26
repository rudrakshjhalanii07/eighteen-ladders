"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { audio, clock, type Sound } from "@/lib/audio";
import { FRETS, HOME_STRINGS, SPOTS, TUNING, guitarHome, midiAt, nearest, pathOf, shapeOf, spotIndex, type Spot } from "@/lib/guitar";
import { BACKING_WORDS, MODE_WORDS, SOUND_WORDS, TEMPO_LINE, fold, playBacking, type Backing, type Mode } from "@/lib/controls";
import { DROPS, Juggle, ballsAfter, waiting, type BallView } from "@/lib/juggle";
import { chordFingers, neckFingers, scaleFingers, type Hand } from "@/lib/fingering";
import { HIGH, LOW, isBlack, touchPoint } from "@/lib/keys";
import { beatById } from "@/lib/beats";
import { DRUM_MODES, machine, useDrums } from "@/lib/drum-machine";
import { KITS, type Kit } from "@/lib/drum-sounds";
import { laneOfMidi } from "@/lib/drums";
import { strokeOfMidi } from "@/lib/tabla";
import { TABLA_MODES, tabla, useTabla } from "@/lib/tabla-machine";
import { TUNINGS } from "@/lib/tabla-sounds";
import { taalById } from "@/lib/taals";
import { saveBest, useRecords } from "@/lib/records";
import {
  FAMILIES, SCALES, chordsOf, homeMidi, intervalName, notesOf, octaveOf, plainName, roleName, roleShort, scaleById, spell, stepName, stepSizes, type Scale,
} from "@/lib/scales";
import { TONES, type ChordView, type Mark, type Rect } from "@/lib/page";
import type { Instrument, Layout, Stage } from "@/lib/stage";
import { useSwipe } from "@/lib/swipe";
import { THEMES, setTheme, useTheme } from "@/lib/theme";
import { Transport } from "@/lib/transport";
import { Choice, Fader, Glyph } from "./controls";
import ChordCard from "./ChordCard";
import KeyDial, { FIFTHS } from "./KeyDial";
import Logo from "./Logo";
import Progressions from "./Progressions";
import Ruler from "./Ruler";
import Splash from "./Splash";
import Guide, { type GuidePage } from "./Guide";
import Theory from "./Theory";
import BeatTheory from "./BeatTheory";
import DrumGuide from "./DrumGuide";
import { DrumBar, DrumDeck, DrumMatrix, drumKey, type DrumLearning } from "./Drums";
import InstrumentMenu from "./InstrumentMenu";
import { TablaBar, TablaDeck, TablaMatrix, tablaKey, type TablaLearning } from "./Tabla";
import TablaGuide from "./TablaGuide";
import TaalTheory from "./TaalTheory";

const MODES: { id: Mode; name: string }[] = [
  { id: "play", name: "Play" }, { id: "juggle", name: "Juggle" }, { id: "build", name: "Build" }, { id: "ear", name: "Ear" },
];
/** Glyphs show how each sound fades, and how each accompaniment fills a bar. */
/** The instruments that play scales. The drums and the tabla run on machines of their own. */
type Pitched = Exclude<Instrument, "drums" | "tabla">;
const isPitched = (i: Instrument): i is Pitched => i === "piano" || i === "guitar";
const SOUNDS: Record<Pitched, { id: Sound; name: string; levels: number[] }[]> = { piano: [
  { id: "piano", name: "Piano", levels: [1, 0.72, 0.52, 0.4, 0.3, 0.24, 0.2, 0.2] },
  { id: "vibes", name: "Vibraphone", levels: [1, 0.8, 0.9, 0.68, 0.76, 0.54, 0.6, 0.4] },
  { id: "strings", name: "Strings", levels: [0.3, 0.6, 0.85, 1, 1, 1, 0.75, 0.4] },
], guitar: [
  { id: "steel", name: "Steel", levels: [1, 0.86, 0.74, 0.62, 0.52, 0.44, 0.36, 0.3] },
  { id: "nylon", name: "Nylon", levels: [0.9, 0.64, 0.46, 0.34, 0.26, 0.2, 0.2, 0.2] },
  { id: "muted", name: "Muted", levels: [1, 0.35, 0.2, 0, 0, 0, 0, 0] },
] };
const PAGES: Instrument[] = ["piano", "guitar", "drums", "tabla"];
const ROOT_STRINGS = [{ id: "0", name: "Home on 6th" }, { id: "1", name: "5th" }, { id: "2", name: "4th" }];
/** When each string of a strum sounds, in seconds: an unhurried roll that eases into the last note. */
const strum = (i: number) => i * 0.12 + i * i * 0.006;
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

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const shuffle = <T,>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Nothing to press here. The hairline gaps inside a group of controls count as controls. */
const isEmpty = (target: EventTarget) => target instanceof Element && !target.closest("button, label, input, .cells, .dial, .ruler, .family");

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

/** A key or a place on a string. Plays on touch, on being dragged across, and from the keyboard. A swipe between instruments stays silent. */
function Touch({ onPlay, onHover, ...rest }: { onPlay: (slide: boolean) => void; /** The mouse came over it, or left. */ onHover?: (on: boolean) => void } & Omit<React.ComponentProps<"button">, "onPlay">) {
  return (
    <button
      type="button"
      {...rest}
      onPointerDown={(e) => { e.currentTarget.releasePointerCapture(e.pointerId); onPlay(false); }}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch" && !e.buttons) onHover?.(true);
        if (e.buttons && !e.currentTarget.closest("[data-swiping]")) onPlay(true);
      }}
      onPointerLeave={(e) => { if (e.pointerType !== "touch") onHover?.(false); }}
      onClick={(e) => { if (e.detail === 0) onPlay(false); }}
    />
  );
}

/** A small box over a note on the neck. */
function NoteTag({ spot, name, at }: { spot: Spot; name: string; at: Rect }) {
  return (
    <div className="note-tag" aria-hidden="true" style={{ "--x": `${at.left + at.width / 2}px`, top: at.top + at.height / 2 } as React.CSSProperties}>
      <b>{name}</b>
      <span>Octave {octaveOf(midiAt(spot), name)}</span>
      <span>{spot.fret ? `Fret ${spot.fret}` : "Open string"}</span>
    </div>
  );
}

export default function Game() {
  const [mode, setMode] = useState<Mode>("play");
  const [scaleId, setScaleId] = useState("major");
  const [previousId, setPreviousId] = useState("natural-minor");
  const [root, setRoot] = useState(0);
  const [instrument, setInstrument] = useState<Instrument>("piano");
  /** The instrument to show, for a stage that finishes loading after it was chosen. */
  const wanted = useRef<Instrument>("piano");
  /** The guitar string that home is played on. */
  const [homeString, setHomeString] = useState(HOME_STRINGS[1]);
  /** Whether the neck shows the whole scale, or only the fingering being learned. */
  const [allNotes, setAllNotes] = useState(false);
  /** Whether finger numbers are shown, and for which hand on the keyboard. */
  const [fingers, setFingers] = useState(true);
  const [hand, setHand] = useState<Hand>("right");
  const [sounds, setSounds] = useState<Record<Pitched, Sound>>({ piano: "piano", guitar: "steel" });
  const [volume, setVolume] = useState(80);
  const [bpm, setBpm] = useState(76);
  const [backing, setBacking] = useState<Backing>("chords");
  const [rolling, setRolling] = useState(false);
  const [chordAt, setChordAt] = useState(0);
  /** A chord the player tapped, as a position in the scale. It stays until a tap on an empty part of the page. */
  const [pinned, setPinned] = useState<number | null>(null);
  /** The loop is paused on a chord, which stays in view. */
  const [held, setHeld] = useState(false);
  const [pulse, setPulse] = useState(0);
  const [struck, setStruck] = useState<number | null>(null);
  /** The last note the player touched. It stays marked, with its name, until something else is played. */
  const [touched, setTouched] = useState<{ midi: number; spot?: Spot } | null>(null);
  /** The place on the neck that says its octave and fret in a small box: the one under the mouse, or the last one played by touch or keys. */
  const [tag, setTag] = useState<{ spot: Spot; hover: boolean } | null>(null);
  /** Semitones above home of the last note the player struck. */
  const [reached, setReached] = useState<number | null>(null);
  const [run, setRun] = useState<Run>(NO_RUN);
  const [picked, setPicked] = useState<number[]>([0]);
  const [verdict, setVerdict] = useState<"right" | "wrong" | null>(null);
  const [hint, setHint] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [rects, setRects] = useState<Layout>({ piano: [], guitar: [], drums: [], tabla: [] });
  /** Which lesson, or page of the guide to the controls, is open over the page. */
  const [learning, setLearning] = useState<"scale" | "chords" | GuidePage | null>(null);
  /** The same for the drums. */
  const [drumming, setDrumming] = useState<DrumLearning | null>(null);
  const drums = useDrums();
  /** And for the tabla. */
  const [speaking, setSpeaking] = useState<TablaLearning | null>(null);
  const skins = useTabla();
  /** What the control just used means. It stands in for the description for a moment. */
  const [told, setTold] = useState<{ line: string } | null>(null);
  /** A progression taken from the theory dialog. It loops for as long as its scale stays. */
  const [borrowed, setBorrowed] = useState<{ scale: string; chords: number[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [midiState, setMidiState] = useState<"off" | "on" | "none">("off");
  const best = useRecords();
  const theme = useTheme();

  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const transport = useRef<Transport | null>(null);
  const game = useRef<Juggle | null>(null);
  const pausedAt = useRef(0);
  const tour = useRef<{ midi: number; t: number; spot?: Spot }[]>([]);
  const freshHarmony = useRef(true);
  const emptyPress = useRef<{ x: number; y: number } | null>(null);
  const info = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLElement>(null);

  const hidden = mode === "ear" && !!quiz && !quiz.guess;
  const scale = scaleById(hidden && quiz ? quiz.answer : scaleId);
  const guitar = instrument === "guitar";
  const onDrums = instrument === "drums";
  const onTabla = instrument === "tabla";
  /** Rhythm instead of scales: none of the notes, keys or chords apply. */
  const onRhythm = onDrums || onTabla;
  /** The octave in play, which on the guitar depends on the string it starts from. */
  const homeOf = (pc: number, on = instrument, string = homeString) => (on === "guitar" ? guitarHome(pc, string) : homeMidi(pc));
  const home = homeOf(root);
  const notes = useMemo(() => notesOf(scale, root, home), [scale, root, home]);
  const chords = useMemo(() => chordsOf(scale, root), [scale, root]);
  const keyNames = useMemo(() => Array.from({ length: 12 }, (_, pc) => spell(pc, hidden ? ["1"] : scale.degrees)[0]), [scale, hidden]);
  const free = hidden || (mode === "build" && verdict !== "right");
  /** What the computer keys play: scale notes normally, every semitone while the scale is a puzzle. */
  const playable = useMemo(() => (free ? notesOf(CHROMATIC, root, home) : notes), [free, notes, root, home]);
  // Worked out for the guitar whichever instrument is showing, so nothing on the neck changes when it slides in.
  const path = useMemo(() => pathOf(notesOf(free ? CHROMATIC : scale, root, guitarHome(root, homeString)).map((n) => n.midi), homeString), [free, scale, root, homeString]);
  const onPath = useMemo(() => new Set(path.map(spotIndex)), [path]);
  /** The staircase is as wide as the keys below it. */
  const wide = rects.piano;
  const span = wide.length ? wide[wide.length - 1].left + wide[wide.length - 1].width - wide[0].left : undefined;
  const live = run.phase === "running" || run.phase === "paused";
  /** The backing loop, one chord a bar, as positions in the scale. */
  const loop = borrowed?.scale === scale.id ? borrowed.chords : scale.chords;
  /** The chord sounding now, as a position in the scale. */
  const chordIndex = loop[chordAt % loop.length];
  const harmony = backing === "chords" || backing === "arpeggio";
  /** The chord being studied: tapped, or where the loop was paused. */
  const focus = free ? null : pinned ?? (held ? chordIndex : null);
  const studied = focus === null ? null : chords[focus];
  /** On a phone the ends of the keyboard are out of sight. */
  const cropped = wide.length > 0 && wide[0].left < -4;
  const view: ChordView | null = useMemo(() => {
    const at = focus ?? (rolling && !free ? chordIndex : null);
    if (at === null) return null;
    const { pcs, tones } = chords[at];
    const colors = tones.map((t) => t.pc);
    // Balls need the fingering of the scale, so there the chord is only stressed.
    if (focus === null && (mode === "juggle" || !harmony)) return { pcs: colors, keys: [], spots: [], solo: false };
    const low = cropped ? homeMidi(root) : LOW;
    const base = fold(pcs[0], low);
    // Stacked up from the root, or folded into the octave a phone shows.
    const keys = pcs.map((pc) => fold(pc, cropped ? low : base));
    return { pcs: colors, keys, spots: shapeOf(pcs), solo: focus !== null };
  }, [chords, chordIndex, focus, rolling, free, mode, harmony, cropped, root]);
  const shape = useMemo(() => new Map(view?.spots.map((s) => [spotIndex(s), s.finger])), [view]);
  /** The finger for each key: of the chord if one is showing, otherwise of the scale. */
  const keyFingers = useMemo(() => {
    if (!fingers || free) return new Map<number, number>();
    const chord = [...(view?.keys ?? [])].sort((a, b) => a - b);
    const keys = chord.length ? chord : notesOf(scale, root).map((n) => n.midi);
    const line = chord.length ? chordFingers(keys, hand) : scaleFingers(scale.id, keys, hand);
    return new Map(keys.map((k, i) => [k, line[i]]));
  }, [view, fingers, free, hand, scale, root]);
  /** The same for places on the neck. Open strings need no finger. */
  const spotFingers = useMemo(() => {
    if (!fingers || free) return new Map<number, number>();
    if (shape.size) return shape;
    const line = neckFingers(path);
    return new Map(path.map((s, i) => [spotIndex(s), line[i]]));
  }, [shape, path, fingers, free]);

  const marks: Mark[] = useMemo(
    () =>
      Array.from({ length: 12 }, (_, pc) => {
        const step = (pc - root + 12) % 12;
        const note = notes.find((n) => n.midi % 12 === pc);
        if (hidden) return step === 0 ? "home" : "blank";
        if (mode === "build" && verdict !== "right") {
          if (step === 0) return "home";
          if (!picked.includes(step)) return "blank";
          return verdict === "wrong" && !note ? "wrong" : "plain";
        }
        return note?.kind ?? "out";
      }),
    [root, notes, hidden, mode, verdict, picked],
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
    if (onRhythm) return [];
    while (tour.current.length && tour.current[0].t <= now) {
      const { midi, spot } = tour.current.shift()!;
      if (hidden) continue;
      stage.current?.strike(midi, spot);
      setStruck(midi);
    }
    const g = game.current;
    // Before a run and after it, a ball waits over the note that comes first.
    const rest = mode === "juggle" && !live ? [waiting(firstLanding(), now, calm())] : [];
    if (!g || run.phase === "ready") return rest;
    if (run.phase === "paused") return g.view(pausedAt.current);
    if (run.phase === "running" && !g.over) {
      const dropped = g.tick(now);
      if (dropped.length) {
        audio.drop();
        if (g.over) finish(g);
        else setRun((r) => ({ ...r, drops: g.drops }));
      }
    }
    return [...g.view(now), ...rest];
  });

  const beat = useEffectEvent((b: number, t: number, seconds: number) => {
    const index = Math.floor(b / 4) % loop.length;
    const inBar = b % 4;
    // Beats are scheduled slightly early; the light waits for the sound.
    setTimeout(() => {
      // Paused in the meantime: stay on the chord that was sounding.
      if (!transport.current?.playing) return;
      setPulse(inBar);
      if (inBar === 0) setChordAt(index);
    }, Math.max(0, (t - clock()) * 1000));
    const { pcs } = chords[loop[index]];
    // A new scale or key is voiced on the very next beat instead of waiting for the bar.
    const start = inBar === 0 || freshHarmony.current;
    freshHarmony.current = false;
    if (mode === "juggle" && backing !== "click") audio.click(t, inBar === 0);
    playBacking(backing, pcs, inBar, t, seconds, start);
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
      const layers = deck.current?.querySelectorAll<HTMLElement>(".keys");
      made.onSlide = (offsets) => layers?.forEach((el, i) => { el.style.transform = `translate3d(${offsets[i] * 100}%, 0, 0)`; });
      // An instrument may have been chosen while the stage was still loading.
      made.goTo(wanted.current, true);
      audio.prepare();
    }).catch(() => { if (!gone) setFailed(true); });
    return () => {
      gone = true;
      clockwork.stop();
      made?.dispose();
      stage.current = null;
    };
  }, []);

  const ready = rects.piano.length > 0;
  useEffect(() => {
    if (!ready) return;
    stage.current?.setMarks(marks);
    stage.current?.setHome(homeMidi(root));
  }, [marks, root, ready]);
  useEffect(() => {
    if (ready) stage.current?.setPath(path, allNotes);
  }, [path, allNotes, ready]);
  useEffect(() => {
    const colors = THEMES.find((t) => t.id === theme);
    if (ready && colors) stage.current?.setTheme(colors.stage);
  }, [theme, ready]);
  useEffect(() => {
    const box = info.current;
    if (!ready || !box) return;
    const watch = new ResizeObserver(() => {
      // Out of sight behind the drums it has no height to measure.
      if (!box.offsetHeight) return;
      // Only the full layout counts, so the instrument doesn't jump when a run hides the bar.
      if (box.querySelector(".ruler")) stage.current?.setReserve(box.offsetHeight + 22);
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, [ready]);
  useEffect(() => {
    if (ready) stage.current?.setChord(view);
  }, [view, ready]);
  useEffect(() => {
    if (ready) stage.current?.setFingered([...keyFingers.keys()]);
  }, [keyFingers, ready]);
  useEffect(() => {
    if (ready) stage.current?.setTouched(touched?.spot ?? null);
  }, [touched, ready]);
  useEffect(() => {
    audio.setDrone(rolling && backing === "drone" ? homeMidi(root) : null);
  }, [rolling, backing, root]);

  // Where the note doesn't stay marked, as in a run, its box doesn't stay either.
  const passing = !!tag && !tag.hover && touched?.spot !== tag.spot;
  useEffect(() => {
    if (!passing) return;
    const timer = setTimeout(() => setTag(null), 1600);
    return () => clearTimeout(timer);
  }, [passing, tag]);
  useEffect(() => {
    if (!told) return;
    const timer = setTimeout(() => setTold(null), 8000);
    return () => clearTimeout(timer);
  }, [told]);

  // Playing ---------------------------------------------------------------

  function quiet() {
    tour.current = [];
    audio.cancel();
  }

  /** Where a pitch is played on the neck: in the current fingering if it's there, otherwise close by. */
  const spotFor = (midi: number) => (guitar ? path.find((s) => midiAt(s) === midi) ?? nearest(midi, path[0].fret) : undefined);

  function playScale(s: Scale, pc = root, down = true, on = instrument, string = homeString) {
    audio.wake();
    dismiss();
    setStruck(null);
    const midis = notesOf(s, pc, homeOf(pc, on, string)).map((n) => n.midi);
    const spots = on === "guitar" ? pathOf(midis, string) : [];
    const up = midis.map((midi, i) => ({ midi, spot: spots[i] as Spot | undefined }));
    const line = down ? [...up, ...up.slice(0, -1).reverse()] : up;
    // Half a second a note at the default tempo, with a breath on the top note.
    const gap = (38 / bpm) * (s.id === "chromatic" ? 0.7 : 1);
    const start = clock() + 0.08;
    const top = up.length - 1;
    tour.current = line.map((n, i) => ({ ...n, t: start + (i + (i > top ? 0.5 : 0)) * gap }));
    tour.current.forEach(({ midi, t, spot }) => audio.note(midi, t, 0.72, spot?.string));
  }

  function press(midi: number, vel = 0.85, slide = false, spot = spotFor(midi)) {
    if (run.phase === "paused") return;
    const now = clock();
    audio.wake();
    if (tour.current.length) quiet();
    setReached(midi === home + 12 ? 12 : (midi - home + 48) % 12);
    audio.note(midi, now, vel, spot?.string);
    stage.current?.strike(midi, spot);
    setStruck(midi);
    // In Build a press marks the note itself, and in a run the balls lead the eye.
    setTouched(live || (mode === "build" && free) ? null : { midi, spot });
    setTag((t) => (!spot ? null : t?.hover && spotIndex(t.spot) === spotIndex(spot) ? t : { spot, hover: false }));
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

  /** Where a chord is played on the instrument in view, lowest note first. */
  function placesOf(pcs: number[]): { midi: number; spot?: Spot }[] {
    if (guitar) return shapeOf(pcs).map((spot) => ({ midi: midiAt(spot), spot }));
    const low = cropped ? homeMidi(root) : fold(pcs[0], LOW);
    return pcs.map((pc) => ({ midi: fold(pc, low) })).sort((x, y) => x.midi - y.midi);
  }
  /** Sounds a chord: together on the keyboard, strummed on the guitar, or one note at a time. */
  function playChord(pcs: number[], apart = false) {
    audio.wake();
    quiet();
    setStruck(null);
    setTouched(null);
    setTag(null);
    const rolled = guitar && !apart;
    const start = clock() + (apart || rolled ? 0.05 : 0);
    const line = placesOf(pcs).map((n, i) => ({ ...n, t: start + (apart ? i * 0.55 : rolled ? strum(i) : 0) }));
    // A lighter touch is also a warmer one. The top note sings out a little.
    line.forEach(({ midi, t, spot }, i) => audio.note(midi, t, rolled ? (i === line.length - 1 ? 0.54 : 0.46) : 0.62, spot?.string));
    tour.current = line;
  }
  /** Plays a chord and keeps it in view. Tapping it again plays it again. */
  function tapChord(i: number) {
    if (mode === "juggle") { playChord(chords[i].pcs); return; }
    setTold(null);
    if (rolling) hold();
    // A chord from the loop is also where the loop carries on.
    const inLoop = loop.indexOf(i);
    if (inLoop >= 0 && i !== chordIndex) setChordAt(inLoop);
    setPinned(i);
    playChord(chords[i].pcs);
  }
  /** Remembers where a press on an empty part of the page began, so that swipes and slides across the keys don't count as taps. */
  function pressPage(e: React.PointerEvent) { emptyPress.current = isEmpty(e.target) ? { x: e.clientX, y: e.clientY } : null; }
  function tapPage(e: React.MouseEvent) {
    const from = emptyPress.current;
    emptyPress.current = null;
    if ((studied || touched) && from && isEmpty(e.target) && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) dismiss();
  }
  /** Back to the scale. */
  function dismiss() {
    quiet();
    setTold(null);
    setTouched(null);
    setTag(null);
    setStruck(null);
    setReached(null);
    setPinned(null);
    setHeld(false);
  }
  /** Pauses the loop on the chord that is sounding. */
  function hold() {
    stopRolling();
    setPinned(null);
    setStruck(null);
    setHeld(harmony);
  }
  /** Moves the paused loop to the chord before or after. */
  function stepLoop(by: number) {
    const count = loop.length;
    const next = ((chordAt % count) + by + count) % count;
    setChordAt(next);
    setPinned(null);
    playChord(chords[loop[next]].pcs);
  }
  /** One note of the chord being studied, where the chord plays it. */
  function playTone(pc: number) {
    const place = studied && placesOf(studied.pcs).find((n) => n.midi % 12 === pc);
    if (place) press(place.midi, 0.8, false, place.spot);
  }
  /** One string picked over the sound hole, holding the chord that is current. */
  function pickString(string: number) {
    audio.wake();
    const shape = free ? [] : shapeOf(chords[focus ?? chordIndex].pcs);
    const spot = shape.length ? shape.find((s) => s.string === string) : { string, fret: 0 };
    if (!spot) return;
    audio.note(midiAt(spot), clock(), 0.7, string);
    stage.current?.strike(midiAt(spot), spot);
    setTag({ spot, hover: false });
  }

  /** Starts the loop, from its first chord or a later one. */
  function roll(from = 0) {
    audio.wake();
    dismiss();
    freshHarmony.current = true;
    setChordAt(from);
    transport.current?.start(from * 4);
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
  /** Where the balls land for each note of a scale. */
  function landings(s: Scale, pc: number, on = instrument, string = homeString) {
    const midis = notesOf(s, pc, homeOf(pc, on, string)).map((n) => n.midi);
    const st = stage.current;
    return on === "guitar" && st ? pathOf(midis, string).map((spot) => st.spotPoint(spot)) : midis.map(touchPoint);
  }
  /** Where the first ball of a run lands. */
  function firstLanding() {
    return guitar && stage.current ? stage.current.spotPoint(path[0]) : touchPoint(home);
  }
  function startJuggle() {
    if (!transport.current) return;
    roll();
    game.current = new Juggle(landings(scale, root), transport.current.beatAfter, waiting(firstLanding(), clock(), calm()).at);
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
    else if (rolling) hold();
    else roll(held ? chordAt % loop.length : 0);
  }

  // Switching -------------------------------------------------------------

  /** Applies a new scale and key without stopping anything that is playing. */
  function change(id: string, pc: number) {
    const next = scaleById(id);
    if (id !== scaleId) { setPreviousId(scaleId); setBorrowed(null); }
    setScaleId(id);
    setRoot(pc);
    setReached(null);
    freshHarmony.current = true;
    dismiss();
    if (rolling) audio.clearBed();
    if (mode === "build") resetBuild();
    if (game.current && live) {
      game.current.retune(landings(next, pc));
      setRun((r) => ({ ...r, mixed: true }));
    } else if (run.phase === "over") endRun();
    if (!rolling && (mode === "play" || mode === "ear")) playScale(next, pc, false);
  }

  /** Turns to another instrument. The scale, the key and anything that is playing carry on. */
  function turnTo(next: Instrument) {
    wanted.current = next;
    stage.current?.goTo(next, calm());
    if (next === instrument) return;
    quiet();
    if (instrument === "drums") machine.stop();
    if (instrument === "tabla") tabla.stop();
    if (!isPitched(next)) {
      stopRolling();
      if (live) endRun();
      dismiss();
      if (next === "drums") audio.prepareKit(); else audio.prepareTabla();
    }
    setInstrument(next);
    setTouched(null);
    setTag(null);
    setStruck(null);
    setReached(null);
    if (isPitched(next)) audio.setSound(sounds[next]);
    if (isPitched(next) && game.current && live) game.current.retune(landings(scale, root, next));
  }
  function changeString(string: number) {
    dismiss();
    setHomeString(string);
    setReached(null);
    if (game.current && live) game.current.retune(landings(scale, root, "guitar", string));
    else if (!rolling && !hidden && mode !== "build") playScale(scale, root, false, "guitar", string);
  }
  useSwipe(
    deck,
    (by) => { if (ready) stage.current?.drag(by); },
    (step) => { if (ready) turnTo(PAGES[Math.max(0, Math.min(PAGES.length - 1, PAGES.indexOf(instrument) + step))]); },
  );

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
  /** Moves to the next or previous scale on screen, going round at the ends. */
  function stepScale(by: 1 | -1) {
    pick(ORDER[(ORDER.findIndex((s) => s.id === scaleId) + by + ORDER.length) % ORDER.length].id);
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
    dismiss();
    if (live) stopRolling();
    endRun();
    setMode(next);
    // The other modes open with instructions of their own.
    if (next === "play") setTold(MODE_WORDS.play);
    if (next === "build") { resetBuild(); stopRolling(); }
    if (next === "ear") nextQuiz(null);
    else setQuiz(null);
  }

  /** Opens a lesson or the guide. Anything playing waits. */
  function learn(about: NonNullable<typeof learning>) {
    if (run.phase === "running") pause();
    else if (rolling) hold();
    quiet();
    setLearning(about);
  }
  /** Opens a lesson or the guide of the drums, with the beat stopped. */
  function study(about: DrumLearning) {
    machine.stop();
    setDrumming(about);
  }
  /** The same for the tabla. */
  function recite(about: TablaLearning) {
    tabla.stop();
    setSpeaking(about);
  }
  /** Loops a progression from the theory dialog, in the scale and key it was shown in. */
  function rehearse(next: { scale: string; chords: number[] }, pc: number) {
    if (mode !== "play") go("play");
    change(next.scale, pc);
    setBorrowed(next);
    if (!harmony) setBacking("chords");
    // The first beat sounds at once, so the new scale has to be in place before it.
    setTimeout(() => roll(), 60);
  }

  function changeBpm(v: number) {
    const next = Math.max(40, Math.min(160, v));
    setBpm(next);
    setTold({ line: TEMPO_LINE });
    transport.current?.setBpm(next);
  }

  // Input -----------------------------------------------------------------

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (learning || drumming || speaking || e.metaKey || e.ctrlKey || e.altKey) return;
    const inField = e.target instanceof HTMLInputElement;
    const key = e.key.toLowerCase();
    const beside = key === "[" ? -1 : key === "]" ? 1 : 0;
    if (beside) { const next = PAGES[PAGES.indexOf(instrument) + beside]; if (next && !e.repeat) turnTo(next); return; }
    if (onRhythm) {
      if (!(inField && key.startsWith("arrow")) && (onTabla ? tablaKey(e, recite) : drumKey(e, study))) e.preventDefault();
      return;
    }
    const arrows: Record<string, () => void> = {
      arrowright: () => stepScale(1),
      arrowleft: () => stepScale(-1),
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
    else if (key === "i" && !free) learn("scale");
    else if (key === "enter" && !(e.target instanceof Element && e.target.closest("button, [role=button]"))) playScale(scale);
    else if (key === "escape") { dismiss(); if (live) { stopRolling(); endRun(); } else stopRolling(); }
  });
  const onKeyUp = useEffectEvent((e: KeyboardEvent) => { if (e.key === " " && !learning && !drumming && !speaking) e.preventDefault(); });
  const onHide = useEffectEvent(() => { if (document.hidden && onDrums) machine.stop(); if (document.hidden && onTabla) tabla.stop(); if (document.hidden && rolling) { if (run.phase === "running") pause(); else hold(); } });
  const onMidi = useEffectEvent((data: Uint8Array | null) => {
    if (!data || (data[0] & 0xf0) !== 0x90 || !data[2]) return;
    const vel = 0.35 + (data[2] / 127) * 0.65;
    if (onDrums) {
      const lane = laneOfMidi(data[1]);
      if (lane) machine.hit(lane, vel);
      return;
    }
    if (onTabla) {
      const stroke = strokeOfMidi(data[1]);
      if (stroke) tabla.hit(stroke, vel);
      return;
    }
    // Over the theory dialog a MIDI keyboard only sounds: the game behind it is waiting.
    if (learning) audio.note(data[1], clock(), vel);
    else press(data[1], vel);
  });
  const [midiAccess, setMidiAccess] = useState<MIDIAccess | null>(null);

  useEffect(() => {
    const down = (e: KeyboardEvent) => onKey(e);
    const up = (e: KeyboardEvent) => onKeyUp(e);
    const hide = () => onHide();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    document.addEventListener("visibilitychange", hide);
    // A finger going down is not yet permission to play sound. The browser gives it when the finger lifts.
    const lift = () => audio.wake();
    window.addEventListener("pointerup", lift, true);
    return () => {
      window.removeEventListener("pointerup", lift, true);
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

  const names = new Map(playable.slice(0, -1).map((n) => [n.midi % 12, n]));
  const heard = struck === null ? undefined : names.get(struck % 12);
  const full = `${keyNames[root]} ${scale.name.toLowerCase()}`;

  /** What a note does in the chord being studied. */
  const tone = struck === null ? undefined : studied?.tones.find((t) => t.pc === struck % 12);

  let title = full;
  let text = scale.about;
  if (mode === "juggle") {
    if (run.phase === "ready") text = `Press Start juggling, then play each ${guitar ? "fret" : "key"} as the ball lands on it. More balls join as you go, but only one lands at a time. ${DROPS} drops end the run.`;
    if (live) text = `${run.phase === "paused" ? "Paused" : run.pattern} in ${full}`;
    if (run.phase === "running" && ballsAfter(run.catches) > 1) text += `. ${ballsAfter(run.catches)} balls, but they land one at a time: play the coloured one next.`;
    if (live) title = `${run.catches}`;
    if (run.phase === "over") {
      title = `${run.catches} ${run.catches === 1 ? "catch" : "catches"}`;
      text = run.mixed ? "You changed scale during this run, so it doesn't count towards a best." : `Your best in ${scale.name.toLowerCase()} is ${best[scale.id] ?? run.catches}.`;
      if (run.weak) text += ` Most dropped: ${run.weak}.`;
    }
  }
  if (mode === "build") {
    text = hint ? `Steps from home: ${stepSizes(scale).map(stepName).join(", ")}.` : `Mark the ${scale.degrees.length} notes of this scale on the ${guitar ? "neck" : "keyboard"}. Home is already set.`;
    if (verdict === "wrong") {
      const want = notes.slice(0, -1).map((n) => n.midi - home);
      const extra = picked.filter((s) => !want.includes(s)).length;
      const missing = want.filter((s) => !picked.includes(s)).length;
      text = [extra && `${extra} ${extra === 1 ? "note doesn't" : "notes don't"} belong, marked red`, missing && `${missing} ${missing === 1 ? "is" : "are"} missing`].filter(Boolean).join(". ") + ".";
    }
    if (verdict === "right") text = `Correct. ${scale.about}`;
  }
  if (mode === "ear" && quiz) {
    if (hidden) { title = "Which scale is this?"; text = "Choose one of the four lit scales above. Test ideas on the instrument first if you like."; }
    else if (scaleId === quiz.answer) text = `${quiz.guess === quiz.answer ? "Correct." : `Not ${scaleById(quiz.guess ?? "").name.toLowerCase()}.`} ${scale.about}`;
  }

  if (studied) {
    // Set apart from the scale of the same name.
    title = /(major|minor|diminished|augmented)$/.test(studied.full) ? `${studied.full} chord` : studied.full;
    text = studied.about;
    if (guitar && view) {
      const frets = TUNING.map((_, string) => view.spots.find((s) => s.string === string)?.fret ?? "×");
      const barre = view.spots.filter((s) => s.finger === 1);
      const flat = barre.length > 1 ? ` Lay finger 1 flat across fret ${barre[0].fret}.` : "";
      text = `Frets from the thickest string: ${frets.join("-")}.${flat} ${text}`;
    }
  }

  // The score and its pattern stay in view during a run.
  if (told && !live) text = told.line;

  /** What the colours mean, naming the notes of the current scale. */
  const legend: { kind: string; name: string; notes: string[]; about: string }[] = [{ kind: "home", name: "Home", notes: [names.get(root)?.name ?? keyNames[root]], about: "where tunes come to rest" }];
  if (mode === "build" && free) legend.push({ kind: "plain", name: "Marked", notes: [], about: "the notes you have chosen" });
  if (!free) {
    const called = (kind: string) => notes.filter((n) => n.kind === kind).map((n) => n.name);
    const signature = called("signature");
    if (signature.length) legend.push({ kind: "signature", name: "Signature", notes: signature, about: "what gives this scale its sound" });
    legend.push({ kind: "plain", name: "Other notes", notes: called("plain").length > 7 ? [] : called("plain"), about: "the rest of the scale" });
  }

  const thumb = { kind: "finger", name: guitar ? "Index" : "Thumb", notes: [], about: "" };
  if (fingers && !free && !studied) {
    legend[legend.length - 1].about = "";
    legend.push(thumb);
  }
  if (studied) {
    const about: Record<string, string> = { Root: "names the chord", Third: "makes it major or minor", Fifth: "gives it body" };
    legend.length = 0;
    studied.tones.forEach((t, i) => legend.push({ kind: TONES[i], name: roleName(t.degree), notes: [t.name], about: guitar ? "" : about[roleName(t.degree)] ?? "" }));
    if (fingers) legend.push(thumb);
    if (guitar) legend.push({ kind: "open", name: "Open", notes: [], about: "ring it without pressing" }, { kind: "skip", name: "Skip", notes: [], about: "don't play this string" });
  }

  /** Major and Lydian differ by one note, so the change between them is offered as that note. */
  const fourth = scaleId === "major" ? { id: "lydian", name: "Raise the fourth" } : scaleId === "lydian" ? { id: "major", name: "Lower the fourth" } : null;
  const [low, high] = ["major", "lydian"].map((id) => spell(root, scaleById(id).degrees)[3]);
  const fourthLine = scaleId === "major" ? `Move one note, ${low}, up a half step to ${high}. ${keyNames[root]} major becomes ${keyNames[root]} Lydian.` : `Move ${high} back down a half step to ${low}. ${keyNames[root]} Lydian becomes ${keyNames[root]} major.`;
  function moveFourth() {
    if (!fourth) return;
    const rising = scaleId === "major";
    pick(fourth.id);
    setTold({
      line: rising
        ? `The fourth note moved up a half step, from ${low} to ${high}, and nothing else changed. ${low} leaned down towards the third. ${high} leans up instead, so the scale seems to float. This is Lydian.`
        : `The fourth note moved back down, from ${high} to ${low}. It leans on the third again, so the music feels settled. This is major.`,
    });
  }

  const main =
    run.phase === "running" ? "Pause" : run.phase === "paused" ? "Resume" : mode === "juggle" ? (run.phase === "over" ? "Juggle again" : "Start juggling") : rolling ? (harmony ? "Pause" : "Stop") : held ? "Resume" : "Play along";

  const guide = (page: GuidePage, about: string) => <button type="button" className="learn" aria-label={`What ${about}`} aria-haspopup="dialog" title={`What ${about}`} onClick={() => learn(page)}>i</button>;

  const drumGuide = (page: DrumLearning, about: string) => <button type="button" className="learn" aria-label={`What ${about}`} aria-haspopup="dialog" title={`What ${about}`} onClick={() => study(page)}>i</button>;
  const tablaGuide = (page: TablaLearning, about: string) => <button type="button" className="learn" aria-label={`What ${about}`} aria-haspopup="dialog" title={`What ${about}`} onClick={() => recite(page)}>i</button>;

  return (
    <>
    <main className="desk" data-theme={theme} data-mode={mode} data-secret={(mode === "build" && verdict !== "right") || undefined} onPointerDown={pressPage} onClick={tapPage}>
      <Splash ready={ready || failed} />
      <header className="top">
        <div className="masthead">
          <p className="brand"><Logo raised={mode === "play" && scaleId === "lydian"} /><span className="brand-name">Eighteen Ladders</span></p>
          <InstrumentMenu value={instrument} onPick={turnTo} />
        </div>
        <div className="explained mode-bar">
          {onTabla ? <Choice label="Mode" className="modes" options={TABLA_MODES} value={skins.mode} onChange={(m) => tabla.go(m)} /> : onDrums ? <Choice label="Mode" className="modes" options={DRUM_MODES} value={drums.mode} onChange={(m) => machine.go(m)} /> : <Choice label="Mode" className="modes" options={MODES} value={mode} onChange={go} />}
          {onTabla ? tablaGuide("modes", "these modes are") : onDrums ? drumGuide("modes", "these modes are") : guide("modes", "these modes are")}
        </div>
        <div className="output">
          <div className="cells themes" role="group" aria-label="Colour theme">
            {THEMES.map((t) => <button key={t.id} type="button" data-swatch={t.id} aria-label={t.name} title={t.name} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}><i /></button>)}
          </div>
          <div className="explained">
            {onDrums ? <>
              <Choice label="Kit" className="sounds kits" options={KITS} value={drums.kit} onChange={(k) => machine.setKit(k)} />
              {/* Five buttons are too many for a narrow window, so there they fold into a list. */}
              <select className="kit-pick" aria-label="Kit" value={drums.kit} onChange={(e) => { machine.setKit(e.target.value as Kit); e.target.blur(); }}>{KITS.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select>
            </> : !isPitched(instrument) ? <Choice label="Tuning" className="sounds" options={TUNINGS} value={skins.tuning} onChange={(t) => tabla.setTuning(t)} /> : <Choice label="Sound" className="sounds" options={SOUNDS[instrument]} value={sounds[instrument]} onChange={(id) => { audio.setSound(id); setTold(SOUND_WORDS[id]); setSounds((all) => ({ ...all, [instrument]: id })); audio.wake(); if (!rolling) audio.note(home, clock(), 0.8, guitar ? homeString : undefined); }} />}
            {onTabla ? tablaGuide("tunings", "these tunings are") : onDrums ? drumGuide("sounds", "these kits are") : guide("sounds", "these sounds are")}
          </div>
          <Fader label="Volume" text={`Volume ${volume}`} min={0} max={100} value={volume} onChange={(v) => { setVolume(v); audio.setVolume(v / 100); }} />
          <button type="button" className="btn midi" data-state={midiState} onClick={connectMidi}>
            {midiState === "on" ? "MIDI connected" : midiState === "none" ? "No MIDI found" : "Connect MIDI"}
          </button>
        </div>
      </header>

      {onTabla ? <TablaMatrix open={recite} /> : onDrums ? <DrumMatrix open={study} /> : <section className="matrix" aria-label="Key and scale">
        <div className="dial-box">
          <KeyDial names={keyNames} root={root} inScale={free ? [] : notes.map((n) => n.midi % 12)} onPick={pickRoot} />
          <button type="button" className="learn" aria-label={free ? "Theory" : `Theory of ${scale.name.toLowerCase()}`} aria-haspopup="dialog" title="Where this scale comes from and where it leads (I key)" disabled={free} onClick={() => learn("scale")}>i</button>
        </div>
        <div className="scales">
          <div className="step" role="group" aria-label="Step through scales">
            <button type="button" aria-label="Previous scale" title="Previous scale (left arrow key)" disabled={hidden} onClick={() => stepScale(-1)}>←</button>
            <button type="button" aria-label="Next scale" title="Next scale (right arrow key)" disabled={hidden} onClick={() => stepScale(1)}>→</button>
          </div>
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
      </section>}

      <section className="deck" ref={deck} data-instrument={instrument}>
        <div className="info" hidden={onRhythm} ref={info} style={{ "--span": span ? `${Math.round(span)}px` : undefined } as React.CSSProperties} data-live={live || undefined}>
          <div className="say">
            <h1>{title}</h1>
            <p aria-live={live ? "off" : "polite"}>{text}</p>
          </div>
          <div className="tools">
          {!guitar && !live && !free && (
            <div className="cells" role="group" aria-label="Finger numbers">
              {(["left", "right"] as const).map((h) => (
                <button key={h} type="button" aria-pressed={fingers && hand === h} title={fingers && hand === h ? "Hide finger numbers" : `Show ${h}-hand fingers`} onClick={() => { setFingers(!(fingers && hand === h)); setHand(h); }}>
                  {h === "left" ? "Left hand" : "Right hand"}
                </button>
              ))}
            </div>
          )}
          {guitar && studied && <div className="cells"><button type="button" aria-pressed={fingers} onClick={() => setFingers(!fingers)}>Fingers</button></div>}
          {guitar && !live && !studied && <Choice label="String that home is on" className="roots" options={ROOT_STRINGS} value={String(homeString)} onChange={(s) => changeString(Number(s))} />}
          {guitar && !live && !studied && <div className="cells"><button type="button" aria-pressed={allNotes} onClick={() => setAllNotes(!allNotes)}>All notes</button>{!free && <button type="button" aria-pressed={fingers} onClick={() => setFingers(!fingers)}>Fingers</button>}</div>}
          {studied && held && (
            <div className="cells">
              <button type="button" onClick={() => stepLoop(-1)}>Previous</button>
              <button type="button" onClick={() => stepLoop(1)}>Next</button>
            </div>
          )}
          {studied ? (
            <div className="cells">
              <button type="button" onClick={() => playChord(studied.pcs)}>Hear together</button>
              <button type="button" onClick={() => playChord(studied.pcs, true)}>One note at a time</button>
              <button type="button" onClick={dismiss}>Done <kbd>Esc</kbd></button>
            </div>
          ) : <div className="cells side">
            {live && (
              <span className="lives" role="img" aria-label={`${DROPS - run.drops} drops left`}>
                {Array.from({ length: DROPS }, (_, i) => <i key={i} data-gone={i >= DROPS - run.drops || undefined} />)}
              </span>
            )}
            {mode === "play" && <button type="button" className="btn" onClick={() => playScale(scale)}>Hear scale</button>}
            {mode === "play" && fourth && <button type="button" className="btn" title={fourthLine} onClick={moveFourth}>{fourth.name} {previousId === fourth.id && <kbd>X</kbd>}</button>}
            {mode === "play" && fourth && guide("fourth", "raising the fourth does")}
            {mode === "play" && previousId !== scaleId && previousId !== fourth?.id && <button type="button" className="btn swap" onClick={() => pick(previousId)}>Swap to {scaleById(previousId).name.toLowerCase()} <kbd>X</kbd></button>}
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
          </div>}
          </div>
          {studied && <ChordCard chord={studied} onPlay={playTone} />}
          {!live && !free && !studied && <Ruler notes={notes} reached={reached} onPlay={press} />}
          {!live && (
            <ul className="legend" aria-label="What the colours mean">
              {legend.map((l) => (
                <li key={l.kind} data-kind={l.kind}>
                  <b>{l.name}</b> {l.notes.length > 0 && <em>{l.notes.join(" ")}</em>} <span>{l.about}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="heard" aria-hidden="true">{tone && studied ? `${tone.name}, ${tone.degree === "1" ? "root" : intervalName(tone.degree).toLowerCase()} of ${studied.full}` : struck === null ? "" : studied ? `${heard?.name ?? plainName(struck)}, not in this chord` : heard ? `${heard.name}, ${intervalName(heard.degree).toLowerCase()}` : `${plainName(struck)}, outside the scale`}</p>
        </div>

        <canvas ref={canvas} className="stage" aria-hidden="true" />
        {failed && <p className="failed">This browser can&apos;t draw the instruments. Turn on hardware acceleration, or open the page in another browser.</p>}
        <div className="keys" inert={instrument !== "piano"} data-small={(ready && rects.piano[0].width < 60) || undefined} role="group" aria-label="Keyboard, F3 to F5">
          {rects.piano.map((r, i) => {
            const midi = LOW + i;
            const note = names.get(midi % 12);
            const slot = playable.findIndex((n) => n.midi === midi);
            const part = view?.keys.includes(midi) ? view.pcs.indexOf(midi % 12) : -1;
            return (
              <Touch
                key={midi}
                className="key"
                data-black={isBlack(midi) || undefined}
                data-midi={midi}
                data-tone={part >= 0 ? TONES[part] : undefined}
                data-touched={touched?.midi === midi || undefined}
                data-outside={!note || undefined}
                data-faded={(view?.solo && part < 0 && touched?.midi !== midi) || undefined}
                aria-label={note ? note.name.replace("♭", " flat").replace("♯", " sharp") + (midi > HIGH - 12 ? ", upper" : "") : `${plainName(midi).replace("♭", " flat").replace("♯", " sharp")}, outside the scale`}
                aria-pressed={mode === "build" ? picked.includes((midi - root) % 12) : undefined}
                style={r}
                onPlay={(slide) => press(midi, slide ? 0.7 : 0.85, slide)}
              >
                {keyFingers.has(midi) && <em data-kind={part < 0 ? note?.kind : undefined}>{keyFingers.get(midi)}</em>}
                <b>{note?.name ?? plainName(midi)}</b>
                {studied && part >= 0 && <i>{roleShort(studied.tones[part].degree)}</i>}
                {!studied && slot >= 0 && playable.length <= 8 && <kbd>{LETTERS[slot].toUpperCase()}</kbd>}
              </Touch>
            );
          })}
        </div>
        <div className="keys neck" inert={!guitar} role="group" aria-label={`Guitar neck, open strings to fret ${FRETS}`}>
          {rects.guitar.slice(0, SPOTS.length).map((r, i) => {
            const spot = SPOTS[i];
            const midi = midiAt(spot);
            const note = names.get(midi % 12);
            const mark = marks[midi % 12];
            const inShape = shape.has(i);
            const part = inShape && view ? view.pcs.indexOf(midi % 12) : -1;
            const here = !!touched?.spot && spotIndex(touched.spot) === i;
            const main = inShape || here || (onPath.has(i) && !shape.size);
            /** A string the chord leaves out, marked behind the nut. */
            const skipped = shape.size > 0 && !spot.fret && !view?.spots.some((s) => s.string === spot.string);
            const named = inShape || here || (!view?.solo && !skipped && mark !== "out" && mark !== "blank" && (onPath.has(i) || allNotes));
            const place = `octave ${octaveOf(midi, note?.name ?? plainName(midi))}, string ${6 - spot.string}, ${spot.fret ? `fret ${spot.fret}` : "open"}`;
            return (
              <Touch
                key={i}
                className="spot"
                data-mark={mark}
                data-main={main || undefined}
                data-tone={part >= 0 ? TONES[part] : undefined}
                data-touched={here || undefined}
                data-open={(inShape && !spot.fret) || undefined}
                // Tab walks through the fingering, not all ninety-six places on the neck.
                tabIndex={(view?.solo ? inShape : onPath.has(i)) ? 0 : -1}
                aria-label={`${note ? note.name.replace("♭", " flat").replace("♯", " sharp") : `${plainName(midi)}, outside the scale`}, ${place}${spotFingers.get(i) ? `, finger ${spotFingers.get(i)}` : ""}`}
                aria-pressed={mode === "build" ? picked.includes((midi - root + 12) % 12) : undefined}
                style={r}
                onPlay={(slide) => press(midi, slide ? 0.65 : 0.85, slide, spot)}
                // A finger has no hover: its taps show the box through press().
                onHover={(on) => setTag(on ? { spot, hover: true } : null)}
              >
                {named && <b>{note?.name ?? plainName(midi)}</b>}
                {!!spotFingers.get(i) && <em>{spotFingers.get(i)}</em>}
                {skipped && !here && <i>×</i>}
              </Touch>
            );
          })}
          {rects.guitar.slice(SPOTS.length).map((r, string) => (
            <Touch key={string} className="spot" tabIndex={-1} aria-label={`Pick string ${TUNING.length - string}`} style={r} onPlay={() => pickString(string)} />
          ))}
          {tag && rects.guitar[spotIndex(tag.spot)] && <NoteTag spot={tag.spot} name={(free ? undefined : names.get(midiAt(tag.spot) % 12)?.name) ?? plainName(midiAt(tag.spot))} at={rects.guitar[spotIndex(tag.spot)]} />}
        </div>
        <DrumDeck rects={rects.drums} stage={stage} ready={ready} active={onDrums} open={study} />
        <TablaDeck rects={rects.tabla} stage={stage} ready={ready} active={onTabla} open={recite} />
      </section>

      {onTabla ? <TablaBar open={recite} /> : onDrums ? <DrumBar open={study} /> : <footer className="transport">
        <button type="button" className="btn main go" onClick={toggle}>
          <span className="beats" aria-hidden="true">{[0, 1, 2, 3].map((n) => <i key={n} data-on={(rolling && n === pulse) || undefined} />)}</span>
          {main}
          <kbd>Space</kbd>
        </button>
        <div className="explained tempo-bar">
          <div className="cells tempo" role="group" aria-label="Tempo">
            <button type="button" aria-label="Slower" onClick={() => changeBpm(bpm - 4)}>−</button>
            <Fader label="Beats per minute" text={`${bpm} bpm`} min={40} max={160} value={bpm} onChange={changeBpm} />
            <button type="button" aria-label="Faster" onClick={() => changeBpm(bpm + 4)}>+</button>
          </div>
          {guide("tempo", "bpm means")}
        </div>
        <div className="explained backing-bar">
          <Choice label="Accompaniment" className="backing" options={BACKINGS} value={backing} onChange={(id) => { audio.clearBed(); freshHarmony.current = true; setBacking(id); setTold(BACKING_WORDS[id]); }} />
          {guide("backing", "plays along")}
        </div>
        {!free && (
          <div className="chord-bar">
          <div className="cells chords" role="group" aria-label="Chords in this scale">
            {chords.map((c, i) => (
              <button
                key={i}
                type="button"
                data-loop={loop.includes(i) || undefined}
                title={loop.includes(i) ? "In the backing loop" : undefined}
                aria-pressed={i === focus}
                data-now={(rolling && i === chordIndex && harmony) || undefined}
                onClick={() => tapChord(i)}
              >
                {c.name}
                <Glyph levels={Array.from({ length: 12 }, (_, n) => (c.pcs.includes((root + n) % 12) ? 1 : 0))} />
              </button>
            ))}
          </div>
          <button type="button" className="learn" aria-label={`Theory of the chords in ${scale.name.toLowerCase()}`} aria-haspopup="dialog" title="What these chords are and how to put them in order" onClick={() => learn("chords")}>i</button>
          </div>
        )}
      </footer>}
    </main>
    {learning === "scale" && <Theory start={scaleId} root={root} neck={guitar ? homeString : undefined} onPlay={(id, pc) => { if (id !== scaleId || pc !== root) change(id, pc); else playScale(scale); }} onClose={() => setLearning(null)} />}
    {learning === "chords" && <Progressions scaleId={scaleId} loop={loop} guitar={guitar} root={root} onPlay={rehearse} onClose={() => setLearning(null)} />}
    {learning && learning !== "scale" && learning !== "chords" && <Guide start={learning} scaleId={free ? "major" : scaleId} root={root} loop={free ? scaleById("major").chords : loop} sound={sounds[guitar ? "guitar" : "piano"]} onMode={go} onClose={() => setLearning(null)} />}
    {drumming === "beat" && <BeatTheory start={drums.mode === "build" ? drums.own.from : drums.beatId} onLearn={(id) => { machine.go("learn"); machine.pick(id); }} onClose={() => setDrumming(null)} />}
    {drumming && drumming !== "beat" && <DrumGuide start={drumming} beatName={beatById(drums.beatId).name} onMode={(m) => machine.go(m)} onClose={() => setDrumming(null)} />}
    {speaking === "taal" && <TaalTheory start={skins.mode === "build" ? skins.own.from : skins.taalId} onLearn={(id) => { tabla.go("learn"); tabla.pick(id); }} onClose={() => setSpeaking(null)} />}
    {speaking && speaking !== "taal" && <TablaGuide start={speaking} taalName={taalById(skins.taalId).name} onMode={(m) => tabla.go(m)} onClose={() => setSpeaking(null)} />}
    </>
  );
}
