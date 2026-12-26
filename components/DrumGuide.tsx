"use client";

import { useRef, useState, type ReactNode } from "react";
import { DRUM_MODES, machine, type DrumMode } from "@/lib/drum-machine";
import { KITS, type Kit } from "@/lib/drum-sounds";
import { DRUMS, FILLS, FOUR, TRIPLET, fillOf, kindOf, lanesOf, type FillId, type Lane, type Meter, type Pattern } from "@/lib/drums";
import { useBeatPlayer, type Section } from "./beat-player";
import BeatGrid from "./BeatGrid";
import { useLesson } from "./lesson";

/** How drumming works, from the names of the drums to the fill at the end of a phrase. Everything can be heard. */

export type DrumGuidePage = "modes" | "kit" | "count" | "weave" | "feel" | "sticking" | "fills" | "sounds";
const PAGES: { id: DrumGuidePage; name: string }[] = [
  { id: "modes", name: "Ways to play" }, { id: "kit", name: "The kit" }, { id: "count", name: "Counting" }, { id: "weave", name: "Kick and snare" },
  { id: "feel", name: "Feel" }, { id: "sticking", name: "Sticking" }, { id: "fills", name: "Fills" }, { id: "sounds", name: "Sounds" },
];

const EIGHTHS = "x.x.x.x.x.x.x.x.";
const BACK = "....x.......x...";
type Example = { id: string; name: string; tag?: string; text: string; pattern: Pattern; meter?: Meter; swing?: number; bpm?: number; click?: boolean };

const COUNTS: Example[] = [
  { id: "quarters", name: "Beats", tag: "1  2  3  4", text: "The pulse you tap your foot to. Four of them make a bar, and then you start again from one.", pattern: { hat: "x...x...x...x..." } },
  { id: "eighths", name: "Halves", tag: "1 & 2 & 3 & 4 &", text: "One extra note exactly between the beats. Say “and” for it. Most rock and pop lives here.", pattern: { hat: EIGHTHS } },
  { id: "sixteenths", name: "Quarters", tag: "1 e & a 2 e & a", text: "Four notes to a beat. Say “one-e-and-a”. Funk and hip-hop hide their surprises in the e and the a.", pattern: { hat: "xxxxxxxxxxxxxxxx" } },
  { id: "thirds", name: "Thirds", tag: "1 & a 2 & a", text: "Three notes to a beat, called triplets. Blues and jazz are built on them.", pattern: { hat: "xxxxxxxxxxxx" }, meter: TRIPLET },
];
const WEAVES: Example[] = [
  { id: "low", name: "Kick alone", text: "On one and three. Heavy, but nothing answers it.", pattern: { kick: "x.......x......." } },
  { id: "back", name: "Snare alone", text: "On two and four: the backbeat. Try clapping it. A crowd that claps on one and three makes the same song march.", pattern: { snare: BACK } },
  { id: "both", name: "Together", text: "Low, high, low, high. Question and answer, and the smallest complete beat there is.", pattern: { kick: "x.......x.......", snare: BACK } },
  { id: "late", name: "Move one kick", text: "Push the second kick half a beat late. It no longer lands with your foot, so your body fills in the beat it left. This is syncopation.", pattern: { kick: "x.........x.....", snare: BACK } },
  { id: "hole", name: "Leave a hole", text: "Take away the first kick instead. The bar starts with silence, and reggae is built on that silence.", pattern: { kick: "........x.......", snare: "........x......." } },
  { id: "three", name: "Three against four", text: "The kick walks evenly while the snare counts threes. They meet, drift apart, and meet again.", pattern: { kick: "x...x...x...x...", snare: "...x..x....x..x." } },
];
const FEELS: Example[] = [
  { id: "flat", name: "No accents", tag: "Every hit the same", text: "Correct, and lifeless. This is what a beat sounds like when only the timing is right.", pattern: { hat: "XXXXXXXXXXXXXXXX", snare: "....X.......X...", kick: "X.......X......." } },
  { id: "accents", name: "Accents", tag: "Loud and soft", text: "The same notes, but the hand leans on the beats. The ear hears groups of four instead of a row of sixteen.", pattern: { hat: "XgxgXgxgXgxgXgxg", snare: "....X.......X...", kick: "X.......X......." } },
  { id: "ghosts", name: "Ghost notes", tag: "Almost silent", text: "Tiny taps on the snare between the backbeats. You notice them most when they stop.", pattern: { hat: EIGHTHS, snare: ".g..X..g.g..X..g", kick: "x.x.......x....." }, bpm: 92 },
  { id: "straight", name: "Straight", tag: "Swing 50", text: "Every step the same length, like a clock.", pattern: { hat: "xxxxxxxxxxxxxxxx", snare: BACK, kick: "x......x..x....." }, bpm: 88 },
  { id: "swung", name: "Swung", tag: "Swing 60", text: "Every second step comes a little late. The beat starts to nod.", pattern: { hat: "xxxxxxxxxxxxxxxx", snare: BACK, kick: "x......x..x....." }, swing: 0.6, bpm: 88 },
  { id: "shuffled", name: "Shuffled", tag: "Swing 67", text: "Later still, and each pair has turned into two thirds and one third. This is where swing becomes a shuffle.", pattern: { hat: "xxxxxxxxxxxxxxxx", snare: BACK, kick: "x......x..x....." }, swing: 0.667, bpm: 88 },
];

/** Hands of the basic patterns, one letter for each step. */
const STICKINGS: { id: string; name: string; hands: string; text: string }[] = [
  { id: "single", name: "Single strokes", hands: "RLRLRLRLRLRLRLRL", text: "One hand, then the other. The goal is that nobody can hear which is which." },
  { id: "double", name: "Double strokes", hands: "RRLLRRLLRRLLRRLL", text: "Two from each hand. The second hit is a bounce, which is how drummers play faster than their arms can move." },
  { id: "paradiddle", name: "Paradiddle", hands: "RLRRLRLLRLRRLRLL", text: "Say the name: pa-ra-did-dle. The leading hand changes every beat, so the accents move from side to side." },
  { id: "six", name: "Six-stroke roll", hands: "RLLRRLRLLRRL", text: "An accent, two doubles, an accent. It fits triplets, and it is behind a great many fills." },
];

export default function DrumGuide({ start, beatName, onMode, onClose }: { start: DrumGuidePage; beatName: string; onMode: (mode: DrumMode) => void; onClose: () => void }) {
  const [at, setAt] = useState(() => PAGES.findIndex((p) => p.id === start));
  const [example, setExample] = useState<Example | null>(null);
  const [hands, setHands] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const { playing, play, tap, hush } = useBeatPlayer();
  const here = PAGES[at];
  const step = playing?.step ?? -1;

  function show(i: number) {
    hush();
    setExample(null);
    setAt(i);
    sheet.current?.scrollTo(0, 0);
  }
  function turn(by: 1 | -1) {
    if (!PAGES[at + by]) return false;
    show(at + by);
    return true;
  }
  useLesson(dialog, sheet, turn);

  const listed = (items: { id: string; name: string; tag?: string; text: string; button?: string; kind?: string; run: () => void }[]) => (
    <ul className="facts meanings">
      {items.map((f) => {
        const on = playing?.id === f.id;
        return (
          <li key={f.id} data-on={on || undefined} data-tone={f.kind}>
            <h3>{f.name}{f.tag && <small>{f.tag}</small>}</h3>
            <div>{f.text}</div>
            <button type="button" className="btn" aria-label={on ? `Stop ${f.name}` : `${f.button ?? "Listen"}: ${f.name}`} onClick={on ? hush : f.run}>{on ? "Stop" : f.button ?? "Listen"}</button>
          </li>
        );
      })}
    </ul>
  );
  const hear = (e: Example) => { setExample(e); play(e.id, [{ pattern: e.pattern, meter: e.meter ?? FOUR, bpm: e.bpm ?? 84, bars: 3, swing: e.swing, click: e.click }]); };
  /** Examples to choose from, with the one being heard written out above them. */
  const examples = (all: Example[]) => {
    const now = all.find((e) => e.id === example?.id) ?? all[0];
    return <><BeatGrid meter={now.meter ?? FOUR} pattern={now.pattern} lanes={lanesOf(now.pattern)} step={step} small />{listed(all.map((e) => ({ ...e, run: () => hear(e) })))}</>;
  };

  const drum = (lane: Lane) => ({
    id: lane, name: DRUMS[lane].name, tag: DRUMS[lane].keys.map((k) => k.toUpperCase()).join(" or "), text: DRUMS[lane].text, kind: kindOf(lane), button: "Hit it",
    run: () => tap(lane, lane === "open" ? [{ lane, t: 0 }, { lane: "hat", t: 0.55 }] : [{ lane, t: 0 }]),
  });
  function hearSticking(i: number) {
    setHands(i);
    const { id, hands: line } = STICKINGS[i];
    const third = line.length === 12;
    // The right hand is heard on the snare and the left on the high tom, so the pattern can be followed by ear.
    const row = (side: string) => [...line].map((h, n) => (h !== side ? "." : n % (third ? 3 : 4) === 0 ? "X" : "x")).join("");
    play(id, [{ pattern: { snare: row("R"), tom1: row("L") }, meter: third ? TRIPLET : FOUR, bpm: 72, bars: 3 }]);
  }
  function hearFill(id: FillId) {
    const groove: Pattern = { hat: EIGHTHS, snare: BACK, kick: "x.......x.x....." };
    const base: Section = { pattern: groove, meter: FOUR, bpm: 100, bars: 2 };
    play(id, [{ ...base, end: fillOf(id, FOUR) }, { ...base, bars: 1, crash: true }]);
  }
  function hearKit(id: Kit) {
    play(id, [{ pattern: { hat: "x.x.x.x.x.x...x.", open: "............x...", snare: "....X..g....X...", kick: "x.....x.x......." }, meter: FOUR, bpm: 96, bars: 2, kit: id, crash: true }]);
  }

  const line = STICKINGS[hands].hands;
  const pages: Record<DrumGuidePage, { title: string; text: ReactNode; body: ReactNode }> = {
    modes: {
      title: "Four ways to use the drums",
      text: <p>All four start from the beat you have chosen, which is {beatName.toLowerCase()} right now. If you have never drummed, choose Learn.</p>,
      body: <>
        {listed(DRUM_MODES.map((m) => ({ id: m.id, name: m.name, text: m.more, button: "Try it", run: () => { dialog.current?.close(); onMode(m.id); } })))}
        <section><h3>Practise one part at a time</h3><p>The Cymbals, Snare and Kick buttons at the bottom decide what the app plays. Switch one off and that part is yours, while the app keeps the rest going.</p></section>
      </>,
    },
    kit: {
      title: "What you are looking at",
      text: <>
        <p>You are sitting on the drummer’s stool. Colours show the job of each drum: <b>the kick</b> carries the weight, <b>the snare</b> answers it, and <b>the cymbals</b> count the time.</p>
        <p>Rest your left hand on D, F and G for the snare, your right hand on J, K and L for the hi-hat, and use a thumb for the kick on V, B or N. Hold Shift for a soft hit. You can also tap the drums, or plug in an electronic kit and press Connect MIDI.</p>
      </>,
      body: <>
        <section><h3>For the hands</h3>{listed((["snare", "rim", "hat", "open", "ride", "crash"] as const).map(drum))}</section>
        <section><h3>For the feet</h3>{listed((["kick", "pedal"] as const).map(drum))}</section>
        <section><h3>For fills</h3>{listed((["tom1", "tom2", "tom3"] as const).map(drum))}</section>
      </>,
    },
    count: {
      title: "How drummers count",
      text: <>
        <p>Every beat starts as a grid of equal steps. The grid is made by dividing: a bar into beats, and each beat into two, three or four.</p>
        <p>Count aloud while you listen. Drummers really do this, and saying a rhythm is the quickest way to be able to play it.</p>
      </>,
      body: examples(COUNTS),
    },
    weave: {
      title: "Two drums make a beat",
      text: <p>Cymbals keep the time, but the kick and the snare tell the story. Watch how much changes when a single hit moves.</p>,
      body: examples(WEAVES),
    },
    feel: {
      title: "Why the same notes can groove or not",
      text: <p>The grid says when to hit. Feel is everything else: how hard, and how exactly on time. These six examples use three tools: accents, ghost notes and swing.</p>,
      body: examples(FEELS),
    },
    sticking: {
      title: "Which hand goes first",
      text: <p>These patterns are called rudiments. They are to a drummer what scales are to a pianist: short, repeated, and hidden inside almost everything else. Tap them on a table, or on F for the right hand and T for the left.</p>,
      body: <>
        <div className="hands" style={{ "--steps": line.length } as React.CSSProperties} role="img" aria-label={`${STICKINGS[hands].name}: ${[...line].map((h) => (h === "R" ? "right" : "left")).join(", ")}`}>
          {[...line].map((h, i) => <span key={i} data-hand={h} data-beat={i % (line.length === 12 ? 3 : 4) === 0 || undefined} data-now={i === step || undefined}>{h}</span>)}
        </div>
        {listed(STICKINGS.map((s, i) => ({ id: s.id, name: s.name, tag: s.hands.slice(0, s.hands.length === 12 ? 6 : 8).split("").join(" "), text: s.text, run: () => hearSticking(i) })))}
        <p>You hear the right hand on the snare and the left on the high tom.</p>
      </>,
    },
    fills: {
      title: "How to say that something is coming",
      text: <>
        <p>A fill breaks the pattern for a beat or two, usually at the end of every fourth or eighth bar. It tells the listener that one part is over and the next is about to begin. The crash on the next beat one closes the sentence.</p>
        <p>The pulse must not change. If you can still tap your foot through it, it is a good fill.</p>
      </>,
      body: <>
        {listed(FILLS.map((f) => ({ ...f, run: () => hearFill(f.id) })))}
        <section><h3>Use them while you play</h3><p>Press Enter and the app plays the chosen fill at the end of the bar. “Every 4 bars” does it for you, so you can hear how a song is divided into phrases.</p></section>
      </>,
    },
    sounds: {
      title: "Five kits",
      text: <p>The beat stays the same and the drums change. Every sound here is calculated in your browser from the way a drum head, a wire or a cymbal vibrates. None of them is a recording.</p>,
      body: listed(KITS.map((k) => ({ id: k.id, name: k.name, text: k.more, run: () => hearKit(k.id) }))),
    },
  };
  const view = pages[here.id];

  return (
    <dialog ref={dialog} className="theory guide" aria-label="Guide to the drums" onClose={() => { machine.quietTold(); onClose(); }} onPointerDown={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="guide-box">
        <nav className="guide-rail" aria-label="Pages of the guide">
          <p className="guide-name">How drumming works</p>
          <p className="guide-step" aria-hidden="true">{here.name}</p>
          <ol>{PAGES.map((p, i) => <li key={p.id}><button type="button" aria-current={i === at ? "step" : undefined} onClick={() => show(i)}><i aria-hidden="true">{i + 1}</i><span>{p.name}</span></button></li>)}</ol>
        </nav>
        <button type="button" className="btn guide-close" onClick={() => dialog.current?.close()}>Close <kbd>Esc</kbd></button>
        <div className="guide-sheet" ref={sheet} tabIndex={-1}>
          <div className="guide-say" key={here.id}><h2>{view.title}</h2>{view.text}</div>
          <div className="guide-meanings">{view.body}</div>
        </div>
        <footer className="guide-foot">
          <span />
          {at > 0 && <button type="button" className="btn" onClick={() => turn(-1)}>Back</button>}
          {PAGES[at + 1] && <button type="button" className="btn guide-next" onClick={() => turn(1)}>Next <kbd>→</kbd></button>}
        </footer>
      </div>
    </dialog>
  );
}
