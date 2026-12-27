"use client";

import { useEffect, useRef, useState } from "react";
import { MOVES, MOVE_FAMILIES, clockTime, fitOf, lengthOf, matchOf, moveById, wheelName, keyName } from "@/lib/dj";
import { dj, useDjPart } from "@/lib/dj-machine";
import { MOVE_LESSONS } from "@/lib/dj-lessons";
import DjSleeve from "./DjSleeve";
import { MixScore } from "./DjScore";
import { LessonDialog, PlayButton } from "./lesson";

type Chapter = "origin" | "steps" | "why" | "slips" | "next";
const CHAPTERS: { id: Chapter; name: string }[] = [
  { id: "origin", name: "Origin" }, { id: "steps", name: "Step by step" }, { id: "why", name: "Why it works" }, { id: "slips", name: "What goes wrong" }, { id: "next", name: "What next" },
];

/** Where a move comes from, what every hand does and when, and how it fails. The picture follows the sound. */
export default function DjTheory({ start, onLearn, onClose }: { start: string; onLearn: (id: string) => void; onClose: () => void }) {
  const [id, setId] = useState(start);
  const [chapter, setChapter] = useState<Chapter>("origin");
  const [step, setStep] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const watching = useDjPart((s) => s.watching);
  const setting = useDjPart((s) => s.setting);
  const running = useDjPart((s) => s.setting || s.watching !== null || s.decks[1].playing || s.decks[2].playing);
  useEffect(() => () => { dj.stop(); }, []);

  const move = moveById(id);
  const lesson = MOVE_LESSONS[id];
  const [one, two] = [dj.track(move.setup.one.track)!, dj.track(move.setup.two.track)!];
  const { change } = matchOf(one.bpm, two.bpm);
  const shown = watching ?? (chapter === "steps" ? step : null);
  function open(next: string, page: Chapter = chapter) { dj.stop(); setId(next); setStep(0); setChapter(page); }
  const listen = <div className="theory-row"><PlayButton on={running} label="Hear the move" onStart={() => dj.demonstrate(id)} onStop={() => dj.stop()} /></div>;

  return (
    <LessonDialog
      dialog={dialog} label={`Theory of ${move.name}`} menu="Move"
      groups={MOVE_FAMILIES.map((f) => ({ name: f.name, items: MOVES.filter((m) => m.family === f.id) }))}
      value={id} onPick={(next) => open(next)} chapters={CHAPTERS} chapter={chapter} onChapter={(page) => { setChapter(page); setStep(0); }}
      onClose={onClose}
      last={<button type="button" className="btn" onClick={() => { dialog.current?.close(); onLearn(id); }}>Learn this move</button>}
      ladder={
        <section className="theory-ladder dj-picture" aria-label="The move as a picture">
          <p className="theory-now" aria-live="polite">{setting ? "Putting the records on" : shown === null ? move.name : `${shown + 1}. ${move.steps[shown].title}`}</p>
          <MixScore move={move} step={shown} live />
          <dl>
            <div><dt>1</dt><dd><b>{one.name}</b><span>{one.style}, {one.bpm} bpm, {wheelName(one)}</span></dd><dd className="dj-cover"><DjSleeve id={one.id} /></dd></div>
            <div><dt>2</dt><dd><b>{two.name}</b><span>{two.style}, {two.bpm} bpm, {wheelName(two)}</span></dd><dd className="dj-cover"><DjSleeve id={two.id} /></dd></div>
          </dl>
        </section>
      }
    >
      {chapter === "origin" && <>
        <h2>{lesson.headline}</h2>
        <p className="theory-place">{lesson.place}</p>
        {lesson.origin.map((p) => <p key={p}>{p}</p>)}
        {listen}
        <h3>If you play it</h3>
        <p>{lesson.tip}</p>
      </>}
      {chapter === "steps" && <>
        <h2>What the hands do</h2>
        <p>{move.about} The picture shows each deck as thick as you hear it, and every line is a bar. The whole move takes {clockTime((lengthOf(move) * 60) / one.bpm)}.</p>
        {listen}
        <ol className="theory-steps">
          {move.steps.map((s, i) => <li key={s.title}><button type="button" aria-pressed={shown === i} onClick={() => setStep(i)}><b>{s.title}</b><span>{s.text}</span><em>{s.at ? `bar ${Math.floor(s.at / 4) + 1}` : "start"}</em></button></li>)}
        </ol>
      </>}
      {chapter === "why" && <>
        <h2>Why it works</h2>
        {lesson.why.map((p) => <p key={p}>{p}</p>)}
        {listen}
        <h3>These two records</h3>
        <p>{one.name} runs at {one.bpm} bpm and {two.name} at {two.bpm}. {Math.abs(change) > 0.08 ? "That is too far for the tempo slider, so the move has to hide the change." : Math.abs(change) < 0.0005 ? "The beats fit without touching the slider." : `Deck 2 has to run ${Math.abs(change * 100).toFixed(1)}% ${change > 0 ? "faster" : "slower"} to match.`}</p>
        <p>{one.name} is in {keyName(one)}, {two.name} in {keyName(two)}. {fitOf(one, two).name}: {fitOf(one, two).text}</p>
      </>}
      {chapter === "slips" && <>
        <h2>What goes wrong</h2>
        <p>Everybody makes these mistakes, and each has a sound of its own. Learn the sound and you will know the cure.</p>
        <ul className="theory-steps" data-plain>{lesson.slips.map((s) => <li key={s.hear}><div className="slip"><b>{s.hear}</b><span>{s.fix}</span></div></li>)}</ul>
        {listen}
      </>}
      {chapter === "next" && <>
        <h2>Where to go from here</h2>
        <ul className="theory-steps" data-plain>{lesson.next.map((n) => <li key={n.to}><button type="button" onClick={() => open(n.to, "origin")}><b>{moveById(n.to).name}</b><span>{n.text}</span></button></li>)}</ul>
      </>}
    </LessonDialog>
  );
}
