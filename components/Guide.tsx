"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { audio, clock, type Sound } from "@/lib/audio";
import { BACKING_WORDS, MODE_WORDS, SOUND_WORDS, playBacking, type Backing, type Mode } from "@/lib/controls";
import { chordsOf, homeMidi, notesOf, scaleById, spell } from "@/lib/scales";
import { useLesson, usePlayer } from "./lesson";

/** What the controls of the app are called and what they do to the music. Everything that makes a sound can be heard here. */

export type GuidePage = "modes" | "sounds" | "backing" | "tempo" | "fourth";
const PAGES: { id: GuidePage; name: string }[] = [
  { id: "modes", name: "Ways to play" }, { id: "sounds", name: "Sounds" }, { id: "backing", name: "The band" }, { id: "tempo", name: "Speed" }, { id: "fourth", name: "Raise the fourth" },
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
    // A flute goes no lower than middle C.
    const low = home < 60 && (id === "bansuri" || id === "silver" || id === "wood" || id === "airy") ? home + 12 : home;
    perform(id, [0, 4, 7, 12].map((step, i) => ({ t: i * 0.5, midis: [low + step] })), 1.8);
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

  /** The fourth in major and in Lydian, and the notes around it. */
  const names = { major: spell(root, scaleById("major").degrees), lydian: spell(root, scaleById("lydian").degrees) };
  const [tonic, , third, low, fifth] = names.major;
  const high = names.lydian[3];
  function hearSteps(id: string, steps: number[][], gap = 0.5) {
    stop();
    perform(id, steps.map((s, i) => ({ t: i * gap, midis: s.map((n) => home + n) })), 1.6);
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
        <section><h3>On the flute</h3>{list(sounds(["bansuri", "silver", "wood", "airy"]))}</section>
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
    fourth: {
      title: "What “Raise the fourth” does",
      text: <>
        <p>Count up the {tonic} major scale: {names.major.slice(0, 4).join(", ")}. The fourth note is {low}. The button moves that one note up a half step to {high} and leaves the other six alone. The result is a different scale, called Lydian.</p>
        <p>It appears while you are in major. In Lydian the same button lowers the note again.</p>
      </>,
      body: <>
        <section><h3>Hear the two scales</h3>{list([
          listen("major", "Major", `${low} is a half step above ${third}, so it wants to fall back onto it. That small pull downwards makes major sound settled.`, () => hearSteps("major", [0, 2, 4, 5, 7, 9, 11, 12].map((n) => [n]), 0.36), `with ${low}`),
          listen("lydian", "Lydian", `${high} is a half step below ${fifth}, so it leans up instead of down. Nothing pulls towards the ground, and the scale seems to float.`, () => hearSteps("lydian", [0, 2, 4, 6, 7, 9, 11, 12].map((n) => [n]), 0.36), `with ${high}`),
        ])}</section>
        <section><h3>Hear the note against home</h3>{list([
          listen("lean-down", `${low}, then ${third}`, "Over the home chord, the ordinary fourth sounds like a question. The third answers it.", () => hearSteps("lean-down", [[0, 7], [17], [16]], 0.8), "leans down"),
          listen("lean-up", `${high}, then ${fifth}`, "The raised fourth is brighter. It can step up to the fifth, or hang in the air without going anywhere.", () => hearSteps("lean-up", [[0, 7], [18], [19]], 0.8), "leans up"),
          listen("second", `${tonic}, then ${names.major[1]}`, `One chord changes the most. The chord on ${names.major[1]} was minor and now turns major, because its middle note is the raised fourth. Home to this chord and back is the sound of film scores.`, () => hearSteps("second", [[0, 4, 7, 12], [2, 6, 9, 14], [0, 4, 7, 12]], 1.1), "two major chords"),
        ])}</section>
        <section><h3>Why it has its own button</h3><p>Most scales here differ by several notes. Major and Lydian differ by one, so you can hear exactly what a single half step does. It is also the logo: the four rungs of the ladder are 1, 2, 3 and ♯4, and the blue one on top is the raised fourth.</p></section>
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
