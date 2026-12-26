"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode, type RefObject } from "react";
import { audio, clock } from "@/lib/audio";
import { Choice } from "./controls";

/** The player and the keys shared by both theory dialogs, and the frame of the scale dialog. */

export const KEYS = Array.from({ length: 12 }, (_, pc) => pc);

export type Event = { t: number; midis: number[]; lit?: number[]; run?: () => void; /** Lets the notes follow each other as on a guitar, thickest string first. */ strum?: boolean };

/** Schedules sound, and keeps what is on screen in step with it. */
export function usePlayer() {
  const [lit, setLit] = useState<number[]>([]);
  /** What is playing: a name for the button that started it, and how far along it is. */
  const [playing, setPlaying] = useState<{ id: string; at: number } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const running = timers;
    return () => { running.current.forEach(clearTimeout); audio.cancel(); };
  }, []);

  function hush() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    audio.cancel();
    setLit([]);
    setPlaying(null);
  }
  function perform(name: string, events: Event[], tail = 0.9) {
    hush();
    audio.wake();
    const lead = 0.1;
    const begin = clock() + lead;
    const later = (t: number, run: () => void) => timers.current.push(window.setTimeout(run, (t + lead) * 1000));
    setPlaying({ id: name, at: -1 });
    events.forEach((e, i) => {
      e.midis.forEach((m, i) => audio.note(m, begin + e.t + (e.strum ? i * 0.022 : 0), e.midis.length > 1 ? 0.5 : 0.72));
      later(e.t, () => { setLit(e.lit ?? []); setPlaying({ id: name, at: i }); e.run?.(); });
    });
    later((events.at(-1)?.t ?? 0) + tail, () => { setLit([]); setPlaying(null); });
  }
  return { lit, playing, hush, perform };
}

/** The main button of a chapter. It turns into Stop while its own sound is playing. */
export function PlayButton({ on, label, onStart, onStop }: { on: boolean; label: string; onStart: () => void; onStop: () => void }) {
  return <button type="button" className="btn main" onClick={on ? onStop : onStart}>{on ? "Stop" : label}</button>;
}

/** Opens the dialog, and lets the arrow keys turn its pages. `turn` answers whether there was a page to turn to. */
export function useLesson(dialog: RefObject<HTMLDialogElement | null>, page: RefObject<HTMLElement | null>, turn: (by: 1 | -1) => boolean) {
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    // Not on the first control, where a key could change the lesson.
    page.current?.focus();
  }, [dialog, page]);
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLSelectElement) return;
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (by && turn(by)) e.preventDefault();
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);
}

/** The frame: a menu and chapters on top, then a picture made of ladders and the lesson that goes with it. */
export function LessonDialog<C extends string>({ dialog, label, menu, groups, value, onPick, chapters, chapter, onChapter, ladder, last, children, onClose }: {
  dialog: RefObject<HTMLDialogElement | null>;
  label: string;
  menu: string;
  groups: { name: string; items: { id: string; name: string }[] }[];
  value: string;
  onPick: (id: string) => void;
  chapters: { id: C; name: string }[];
  chapter: C;
  onChapter: (id: C) => void;
  ladder: ReactNode;
  /** Stands where the button to the next chapter would be, once there is none. */
  last: ReactNode;
  children: ReactNode;
  onClose: () => void;
}) {
  const page = useRef<HTMLDivElement>(null);
  const at = chapters.findIndex((c) => c.id === chapter);
  const following = chapters[at + 1];

  useLesson(dialog, page, (by) => { const next = chapters[at + by]; if (next) onChapter(next.id); return !!next; });

  return (
    <dialog
      ref={dialog}
      className="theory"
      aria-label={label}
      onClose={onClose}
      onPointerDown={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
    >
      <div className="theory-box">
        <header className="theory-top">
          <label className="theory-pick">
            <span className="sr-only">{menu}</span>
            <select value={value} onChange={(e) => onPick(e.target.value)}>
              {groups.map((g) => (
                <optgroup key={g.name} label={g.name}>
                  {g.items.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <Choice label="Chapter" className="theory-tabs" options={chapters} value={chapter} onChange={onChapter} />
          <button type="button" className="btn theory-close" onClick={() => dialog.current?.close()}>Close <kbd>Esc</kbd></button>
        </header>
        {ladder}
        {/* A new key for every page, so each one starts at the top. */}
        <div className="theory-page" ref={page} key={`${value}-${chapter}`} tabIndex={-1}>
          {children}
          <footer className="theory-next">
            {following ? <button type="button" className="btn" onClick={() => onChapter(following.id)}>Next: {following.name.toLowerCase()} <kbd>→</kbd></button> : last}
          </footer>
        </div>
      </div>
    </dialog>
  );
}
