"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { FAMILIES, SCALES, notesOf } from "@/lib/scales";
import Logo from "./Logo";

/** Every scale as a ladder, with a rung at the true height of each note in the octave. */
const LADDERS = FAMILIES.flatMap((f) => SCALES.filter((s) => s.family === f.id)).map((s) => {
  const notes = notesOf(s, 0);
  return { id: s.id, rungs: notes.map((n) => ({ at: n.midi - notes[0].midi, kind: n.kind })) };
});

/** Covers the page until the instruments are ready and the ladders are up. Any key or click skips the wait. */
export default function Splash({ ready }: { ready: boolean }) {
  const ladders = useRef<HTMLDivElement>(null);
  const [built, setBuilt] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    let live = true;
    const done = () => { if (live) setBuilt(true); };
    const running = ladders.current?.getAnimations({ subtree: true }) ?? [];
    void Promise.allSettled(running.map((a) => a.finished)).then(done);
    window.addEventListener("pointerdown", done);
    window.addEventListener("keydown", done);
    return () => {
      live = false;
      window.removeEventListener("pointerdown", done);
      window.removeEventListener("keydown", done);
    };
  }, []);

  if (gone) return null;
  return (
    <div
      className="splash"
      data-done={(ready && built) || undefined}
      onTransitionEnd={(e) => { if (e.target === e.currentTarget) setGone(true); }}
    >
      <div className="splash-title">
        <p><Logo />Eighteen Ladders</p>
        <span role="status">{built && !ready ? "Loading the instruments" : ""}</span>
      </div>
      <div className="ladders" ref={ladders} aria-hidden="true">
        {LADDERS.map((l, i) => (
          <div className="ladder" key={l.id} style={{ "--i": i } as CSSProperties}>
            {l.rungs.map((r) => <i key={r.at} data-kind={r.kind} style={{ "--at": r.at } as CSSProperties} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
