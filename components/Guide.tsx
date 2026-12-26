"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { audio, clock, type Sound } from "@/lib/audio";
import { BACKING_WORDS, MODE_WORDS, SOUND_WORDS, playBacking, type Backing, type Mode } from "@/lib/controls";
import { chordsOf, homeMidi, notesOf, scaleById } from "@/lib/scales";
import { useLesson, usePlayer } from "./lesson";

/** What the controls of the app are called and what they do to the music. Everything that makes a sound can be heard here. */

export type GuidePage = "modes" | "sounds" | "backing" | "tempo";
const PAGES: { id: GuidePage; name: string }[] = [
  { id: "modes", name: "Ways to play" }, { id: "sounds", name: "Sounds" }, { id: "backing", name: "The band" }, { id: "tempo", name: "Speed" },
];
const SPEEDS = [
  { bpm: 60, name: "Slow", text: "One beat every second. Calm, with time to find the next note. Start here when something is new." },
  { bpm: 100, name: "Medium", text: "About the pace of a brisk walk. Many pop songs sit close to this." },
  { bpm: 140, name: "Fast", text: "More than two beats a second. Energetic, and much harder to keep up with." },
];
/** The lead that the player gives itself before the first sound. */
const LEAD = 0.1;

type Item = { id: string; name: string; tag?: string; text: string; button: string; run: () => void };

export default function Guide({ start, scaleId, root, loop, sound, onMode, onClose }: {
  start: GuidePage; scaleId: string; root: number;
  /** The chords the band plays, as positions in the scale. */
  loop: number[];
  /** The sound in use, which comes back after another one has been heard. */
  sound: Sound;
  onMode: (mode: Mode) => void; onClose: () => void;
}) {
  const [at, setAt] = useState(() => PAGES.findIndex((p) => p.id === start));
  const { playing, hush, perform } = usePlayer();
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const here = PAGES[at];
  const scale = scaleById(scaleId);
  const home = homeMidi(root);
  const line = notesOf(scale, root).map((n) => n.midi);

  useEffect(() => () => { audio.clearBed(); audio.setDrone(null); }, []);

  function stop() {
    hush();
    audio.clearBed();
    audio.setDrone(null);
  }
  function show(i: number) {
    stop();
    setAt(i);
    sheet.current?.scrollTo(0, 0);
  }
  function turn(by: 1 | -1) {
    if (!PAGES[at + by]) return false;
    show(at + by);
    return true;
  }
  useLesson(dialog, sheet, turn);

  function hearSound(id: Sound) {
    stop();
    // Notes take the sound that is set when they are scheduled.
    audio.setSound(id);
    perform(id, [0, 4, 7, 12].map((step, i) => ({ t: i * 0.5, midis: [home + step] })), 1.8);
    audio.setSound(sound);
  }
  function hearBacking(id: Backing) {
    stop();
    const seconds = 60 / 84;
    const chords = chordsOf(scale, root);
    const drone = id === "drone";
    // A drone says little on its own, so the scale is played over it.
    const over = drone ? line.slice(0, 8) : Array.from({ length: 8 }, () => null);
    perform(id, over.map((midi, i) => ({ t: (i + (drone ? 1 : 0)) * seconds, midis: midi === null ? [] : [midi] })), seconds * 1.4);
    if (drone) { audio.setDrone(home); return; }
    const begin = clock() + LEAD;
    for (let b = 0; b < 8; b++) playBacking(id, chords[loop[Math.floor(b / 4) % loop.length]].pcs, b % 4, begin + b * seconds, seconds);
  }
  function hearSpeed(bpm: number) {
    stop();
    const seconds = 60 / bpm;
    const tune = [0, 1, 2, 3, 4, 3, 2, 1, 0].map((i) => line[i]);
    perform(`${bpm}`, tune.map((midi, i) => ({ t: i * seconds, midis: [midi] })), seconds + 0.4);
    const begin = clock() + LEAD;
    tune.forEach((_, i) => audio.click(begin + i * seconds, i % 4 === 0));
  }

  const listen = (id: string, name: string, text: string, run: () => void, tag?: string): Item => ({ id, name, text, tag, button: "Listen", run });
  const sounds = (ids: Sound[]) => ids.map((id) => listen(id, SOUND_WORDS[id].name, SOUND_WORDS[id].more, () => hearSound(id)));
  const list = (items: Item[]) => (
    <ul className="facts meanings">
      {items.map((f) => {
        const on = playing?.id === f.id;
        return (
          <li key={f.id} data-on={on || undefined}>
            <h3>{f.name}{f.tag && <small>{f.tag}</small>}</h3>
            <div>{f.text}</div>
            <button type="button" className="btn" aria-label={on ? `Stop ${f.name}` : `${f.button}: ${f.name}`} onClick={on ? stop : f.run}>{on ? "Stop" : f.button}</button>
          </li>
        );
      })}
    </ul>
  );

  const pages: Record<GuidePage, { title: string; text: ReactNode; body: ReactNode }> = {
    modes: {
      title: "Four ways to use the app",
      text: <p>All four use the scale and key you have chosen. Start with Play if you are new.</p>,
      body: list((Object.keys(MODE_WORDS) as Mode[]).map((id) => ({ id, name: MODE_WORDS[id].name, text: MODE_WORDS[id].more, button: "Try it", run: () => { dialog.current?.close(); onMode(id); } }))),
    },
    sounds: {
      title: "What your notes sound like",
      text: <p>The sound changes the character of a note, not which note it is. Here are the same four notes each time.</p>,
      body: <>
        <section><h3>On the keyboard</h3>{list(sounds(["piano", "vibes", "strings"]))}</section>
        <section><h3>On the guitar</h3>{list(sounds(["steel", "nylon", "muted"]))}</section>
        <section><h3>Connect MIDI</h3><p>MIDI is how electronic instruments talk to a computer. If you own a digital piano, plug it in and play the app from its keys. You don&apos;t need one. The button is in the top bar on wide screens.</p></section>
      </>,
    },
    backing: {
      title: "What plays along with you",
      text: <p>Press Play along and the app keeps you company while you play. This is what it can do.</p>,
      body: list((Object.keys(BACKING_WORDS) as Backing[]).map((id) => listen(id, BACKING_WORDS[id].name, BACKING_WORDS[id].more, () => hearBacking(id)))),
    },
    tempo: {
      title: "How fast the music goes",
      text: <>
        <p>Music has a steady pulse, the thing you tap your foot to. Bpm means beats per minute: how many of those taps fit in a minute.</p>
        <p>A new speed changes how a tune feels, but its notes stay the same. Hear one tune three ways.</p>
      </>,
      body: <>
        {list(SPEEDS.map((s) => listen(`${s.bpm}`, s.name, s.text, () => hearSpeed(s.bpm), `${s.bpm} bpm`)))}
        <p>In Juggle a ball lands on every beat, so a lower number makes the game easier.</p>
      </>,
    },
  };
  const view = pages[here.id];

  return (
    <dialog ref={dialog} className="theory guide" aria-label="Guide to the controls" onClose={onClose} onPointerDown={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="guide-box">
        <nav className="guide-rail" aria-label="Pages of the guide">
          <p className="guide-name">What the controls do</p>
          <p className="guide-step" aria-hidden="true">{here.name}</p>
          <ol>
            {PAGES.map((p, i) => <li key={p.id}><button type="button" aria-current={i === at ? "step" : undefined} onClick={() => show(i)}><i aria-hidden="true">{i + 1}</i><span>{p.name}</span></button></li>)}
          </ol>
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
