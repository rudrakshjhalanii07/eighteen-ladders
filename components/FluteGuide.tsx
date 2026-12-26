"use client";

import { useRef, useState } from "react";
import { audio } from "@/lib/audio";
import { airOf, blownHard, gripOf, sargam } from "@/lib/flute";
import { octaveOf, plainName } from "@/lib/scales";
import Grip from "./Grip";
import { BANSURI, CONCERT, type Example } from "./flute-lessons";
import { useLesson, usePlayer } from "./lesson";

/** How the flute works, from the breath that makes the sound to the awkward fingerings. Everything can be heard and seen. */
const naming = (midi: number) => `${plainName(midi)}${octaveOf(midi, plainName(midi))}`;

export default function FluteGuide({ sa, onClose }: { /** The Sa of the bansuri. Without one the guide is about the concert flute. */ sa?: number; onClose: () => void }) {
  const pages = sa === undefined ? CONCERT : BANSURI;
  /** Lines are written from here. */
  const base = sa ?? 0;
  const restOf = (i: number) => base + (pages[i].rest ?? (sa === undefined ? 67 : 0));
  const [here, setHere] = useState(0);
  /** The note in the picture, and the example it came from. */
  const [note, setNote] = useState(() => restOf(0));
  const { playing, hush, perform } = usePlayer();
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const page = pages[here];

  function show(i: number) {
    hush();
    setHere(i);
    setNote(restOf(i));
    sheet.current?.scrollTo(0, 0);
  }
  function turn(by: 1 | -1) {
    if (!pages[here + by]) return false;
    show(here + by);
    return true;
  }
  useLesson(dialog, sheet, turn);

  function hear({ id, line, gap = 0.5, tongued = false, bend }: Example) {
    // Notes are blown the way that is set when they are scheduled.
    audio.setTongued(tongued);
    audio.setBend(bend ?? null);
    perform(id, line.map((n, i) => ({ t: i * gap, midis: [base + n], run: () => setNote(base + n) })), 1.3);
    audio.setTongued(false);
    audio.setBend(null);
  }
  const list = (items: Example[]) => (
    <ul className="facts meanings">
      {items.map((f) => {
        const on = playing?.id === f.id;
        return (
          <li key={f.id} data-on={on || undefined}>
            <h3>{f.name}{f.tag && <small>{f.tag}</small>}</h3>
            <div>{f.text}</div>
            <button type="button" className="btn" aria-label={`${on ? "Stop" : "Listen"}: ${f.name}`} onClick={on ? hush : () => hear(f)}>{on ? "Stop" : "Listen"}</button>
          </li>
        );
      })}
    </ul>
  );
  const { length, parts } = airOf(note, sa);
  const picture = (
    <figure className="flute-figure">
      <figcaption><b>{sa === undefined ? naming(note) : sargam(note, sa)}</b>{sa !== undefined && <span>{naming(note)}</span>}<span>{parts === 1 ? "The air moves as one piece" : `The air splits into ${parts} parts`}</span></figcaption>
      <Grip flat holes={sa !== undefined} hard={sa !== undefined && blownHard(note, sa)} keys={gripOf(note, sa)} kind="home" label={`Fingering for ${naming(note)}`} />
      <div className="flute-air" aria-hidden="true"><div style={{ width: `${(length / (sa === undefined ? 606 : 575)) * 100}%` }}>{Array.from({ length: parts }, (_, i) => <i key={i} />)}</div></div>
    </figure>
  );

  return (
    <dialog ref={dialog} className="theory guide" aria-label={sa === undefined ? "Guide to the flute" : "Guide to the bansuri"} onClose={onClose} onPointerDown={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="guide-box">
        <nav className="guide-rail" aria-label="Pages of the guide">
          <p className="guide-name">{sa === undefined ? "How the flute works" : "How the bansuri works"}</p>
          <p className="guide-step" aria-hidden="true">{page.name}</p>
          <ol>{pages.map((p, i) => <li key={p.id}><button type="button" aria-current={i === here ? "step" : undefined} onClick={() => show(i)}><i aria-hidden="true">{i + 1}</i><span>{p.name}</span></button></li>)}</ol>
        </nav>
        <button type="button" className="btn guide-close" onClick={() => dialog.current?.close()}>Close <kbd>Esc</kbd></button>
        <div className="guide-sheet" ref={sheet} tabIndex={-1}>
          <div className="guide-say" key={page.id}><h2>{page.title}</h2>{page.text}</div>
          <div className="guide-meanings">{picture}{list(page.items)}</div>
        </div>
        <footer className="guide-foot">
          <span />
          {here > 0 && <button type="button" className="btn" onClick={() => turn(-1)}>Back</button>}
          {pages[here + 1] && <button type="button" className="btn guide-next" onClick={() => turn(1)}>Next <kbd>→</kbd></button>}
        </footer>
      </div>
    </dialog>
  );
}
