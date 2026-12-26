"use client";

import { useRef, useState } from "react";
import { canQuadruple } from "@/lib/tabla-machine";
import { TAAL_LESSONS } from "@/lib/taal-lessons";
import { TAALS, TAAL_FAMILIES, taalById } from "@/lib/taals";
import { HANDS, describeCycle, faster, groupsOf, list, readTheka, sayCell, strokesIn, withTihai, type Cell, type Show } from "@/lib/tabla";
import { Choice } from "./controls";
import { LessonDialog, PlayButton } from "./lesson";
import { useTaalPlayer, type Round } from "./taal-player";
import TaalSheet from "./TaalSheet";
import TaalWheel from "./TaalWheel";

type Chapter = "origin" | "build" | "formula" | "variations" | "moves";
const CHAPTERS: { id: Chapter; name: string }[] = [
  { id: "origin", name: "Origin" }, { id: "build", name: "How it's built" }, { id: "formula", name: "Formula" },
  { id: "variations", name: "Variations" }, { id: "moves", name: "Transitions" },
];
/** What the hands of a listener do at the start of a section. */
const gesture = (sign: string) => (sign === "0" ? "wave" : "clap");
/** The place of the first count of each section, starting at one. */
const startsOf = (groups: number[]) => groups.map((_, i) => 1 + groups.slice(0, i).reduce((a, b) => a + b, 0));

/** Where a taal comes from, how it is put together, and where it can go. The wheel shows whatever is being heard. */
export default function TaalTheory({ start, onLearn, onClose }: { start: string; onLearn: (id: string) => void; onClose: () => void }) {
  const [id, setId] = useState(start);
  const [chapter, setChapter] = useState<Chapter>("origin");
  const [stage, setStage] = useState(0);
  const [variation, setVariation] = useState<number | null>(null);
  const [move, setMove] = useState(0);
  const [after, setAfter] = useState(false);
  const [speed, setSpeed] = useState("1");
  const dialog = useRef<HTMLDialogElement>(null);
  const { playing, play, tap, hush } = useTaalPlayer();

  const taal = taalById(id);
  const lesson = TAAL_LESSONS[id];
  const cells = readTheka(taal.theka);
  const groups = groupsOf(cells);
  const starts = startsOf(groups);
  const at = playing?.at ?? -1;

  const reset = () => { hush(); setStage(0); setVariation(null); setMove(0); setAfter(false); setSpeed("1"); };
  function open(next: string, page: Chapter = chapter) { reset(); setId(next); setChapter(page); }
  const round = (what: Cell[], extra: Partial<Round> = {}): Round => ({ cells: what, claps: taal.claps, bpm: taal.bpm, rounds: 2, ...extra });

  function playMove(i: number) {
    const m = lesson.moves[i];
    const to = taalById(m.to);
    setMove(i);
    setAfter(false);
    play(`move${i}`, [
      round(cells, { rounds: 1 }), round(withTihai(cells, "short").cells, { rounds: 1 }),
      { cells: readTheka(to.theka), claps: to.claps, bpm: m.same ? taal.bpm : to.bpm, rounds: 2, land: true, run: () => setAfter(true) },
    ]);
  }
  function playSide(second: boolean) {
    setAfter(second);
    const t = second ? taalById(lesson.moves[move].to) : taal;
    play(second ? "to" : "from", [{ cells: readTheka(t.theka), claps: t.claps, bpm: second && lesson.moves[move].same ? taal.bpm : t.bpm, rounds: 1 }]);
  }

  // What the wheel and the sheet show in each chapter.
  const target = taalById(lesson.moves[move].to);
  let shown: { cells: Cell[]; claps: string[]; title: string; show?: Show } = { cells, claps: taal.claps, title: taal.name };
  if (chapter === "build") shown = { ...shown, title: lesson.build[stage].title, show: lesson.build[stage].show };
  if (chapter === "formula") shown = { ...shown, cells: faster(cells, Number(speed)) };
  if (chapter === "variations" && variation !== null) shown = { ...shown, cells: readTheka(lesson.variations[variation].theka), title: lesson.variations[variation].name };
  if (chapter === "moves" && after) shown = { cells: readTheka(target.theka), claps: target.claps, title: target.name };
  const fresh = chapter === "variations" && variation !== null ? new Set(cells.flatMap((c, i) => (sayCell(c) === sayCell(shown.cells[i]) ? [] : [i]))) : undefined;
  /** One matra on its own. Its strokes are timed from its own start. */
  const say = (i: number, c: Cell) => tap(`cell${i}`, strokesIn(shown.cells, i, i + 1).map((x) => ({ stroke: x.stroke, t: (x.at - Math.floor(c.parts[0].at)) * Math.min(0.6, 60 / taal.bpm), vel: x.vel })));
  const sheet = <TaalSheet cells={shown.cells} claps={shown.claps} show={shown.show} fresh={fresh} at={at} onCell={say} small />;

  const waves = starts.filter((_, i) => taal.claps[i] === "0");
  const claps = starts.filter((_, i) => taal.claps[i] !== "0");
  const said = (n: number[]) => list(n.map(String));
  const strokes = strokesIn(cells, 0, cells.length);
  const count = (hand: string) => strokesIn(cells, 0, cells.length, { hand: hand as "left" | "right" }).length;
  const speeds = [{ id: "1", name: "Single" }, { id: "2", name: "Double" }, ...(canQuadruple(cells) ? [{ id: "4", name: "Fourfold" }] : [])];
  const cousins = TAALS.filter((t) => t.id !== id && readTheka(t.theka).length === cells.length);

  return (
    <LessonDialog
      dialog={dialog}
      label={`Theory of ${taal.name}`}
      menu="Taal"
      groups={TAAL_FAMILIES.map((f) => ({ name: f.name, items: TAALS.filter((t) => t.family === f.id) }))}
      value={id}
      onPick={(next) => open(next)}
      chapters={CHAPTERS}
      chapter={chapter}
      onChapter={(page) => { reset(); setChapter(page); }}
      onClose={onClose}
      last={<button type="button" className="btn" onClick={() => { onLearn(id); dialog.current?.close(); }}>Learn to play {taal.name}</button>}
      ladder={
        <section className="theory-ladder beat-picture" aria-label="The taal as a wheel">
          <p className="theory-now" aria-live="polite">{shown.title}</p>
          <div className="wheel-box"><TaalWheel cells={shown.cells} claps={shown.claps} at={at} center={at < 0 ? `${shown.cells.length}` : `${Math.floor(at) + 1}`} hint={at < 0 ? "counts" : undefined} label={`${shown.title}, one round as a circle`} /></div>
          <p className="theory-key beat-key">{HANDS.map((h) => <span key={h.id} data-kind={h.kind}>{h.name}</span>)}</p>
        </section>
      }
    >
      {chapter === "origin" && (
        <>
          <h2>{lesson.headline}</h2>
          <p className="theory-place">{lesson.place}</p>
          {lesson.origin.map((p) => <p key={p}>{p}</p>)}
          <div className="theory-row"><PlayButton on={playing?.id === "taal"} label="Hear the taal" onStart={() => play("taal", [round(cells)])} onStop={hush} /></div>
          {sheet}
          <h3>Where you may have heard it</h3>
          <ul className="theory-heard">{lesson.heard.map((h) => <li key={h}>{h}</li>)}</ul>
          <h3>If you play it</h3>
          <p>{lesson.tip}</p>
        </>
      )}

      {chapter === "build" && (
        <>
          <h2>How to arrive at {taal.name}</h2>
          <p>Say each piece aloud before you hear it. Tabla is learned with the mouth first and the hands second.</p>
          <div className="theory-row"><PlayButton on={playing?.id === "build"} label="Play every stage" onStart={() => play("build", lesson.build.map((b, i) => round(cells, { rounds: 1, show: b.show, run: () => setStage(i) })))} onStop={hush} /></div>
          {sheet}
          <ol className="theory-steps">
            {lesson.build.map((b, i) => (
              <li key={b.title}>
                <button type="button" aria-pressed={stage === i} onClick={() => { setStage(i); play(`stage${i}`, [round(cells, { show: b.show })]); }}>
                  <b>{b.title}</b><span>{b.text}</span><em>{b.show.hand ? `${b.show.hand} hand` : b.show.parts ? `counts 1 to ${starts[b.show.parts] - 1}` : "everything"}</em>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}

      {chapter === "formula" && (
        <>
          <h2>The formula</h2>
          <p>A taal is written as the sizes of its sections. {taal.name} is {groups.join(" + ")} = {cells.length}.</p>
          <div className="theory-ruler" role="group" aria-label="Sections of the cycle">
            {groups.map((g, i) => (
              <button key={i} type="button" style={{ flexGrow: g }} data-kind={taal.claps[i] === "0" ? "signature" : "home"} data-lit={(at >= starts[i] - 1 && at < starts[i] - 1 + g) || undefined} aria-label={`Section ${i + 1}, ${g} counts, ${gesture(taal.claps[i])}`} onClick={() => play(`section${i}`, [round(cells.slice(starts[i] - 1, starts[i] - 1 + g).map((c, k) => ({ ...c, group: 0, parts: c.parts.map((p) => ({ ...p, at: p.at - (starts[i] - 1) })), first: !k })), { rounds: 1, claps: [taal.claps[i]] })])}>
                <b>{g}</b><span>{gesture(taal.claps[i])}</span>
              </button>
            ))}
          </div>
          <h3>Clap it</h3>
          <p>Clap on {said(claps)}. {waves.length ? `On ${said(waves)}, turn your palm up and wave instead.` : "There is no wave."} Indian audiences really do this, and so do the singers on stage.</p>
          <div className="theory-row"><PlayButton on={playing?.id === "claps"} label="Hear it with claps" onStart={() => play("claps", [round(cells, { clap: true })])} onStop={hush} /></div>
          {sheet}
          <h3>What a player would notice</h3>
          <p>{describeCycle(cells, taal.claps).join(" ")} One round has {strokes.length} strokes, {count("right")} for the right hand and {count("left")} for the left.</p>
          {cousins.length > 0 && <><h3>Others with {cells.length} counts</h3><p>The number alone doesn’t make a taal. {cousins.map((t) => `${t.name} is ${groupsOf(readTheka(t.theka)).join(" + ")}`).join(", and ")}{cousins.some((t) => groupsOf(readTheka(t.theka)).join() === groups.join()) ? ", so what differs there is the syllables." : "."}</p></>}
          <h3>Say it faster</h3>
          <p>Players practise a taal by saying it two or four times in the space of one round. The counts and claps stay exactly where they are.</p>
          <div className="theory-row">
            <Choice label="Speed" options={speeds} value={speed} onChange={(x) => { setSpeed(x); play("speed", [round(faster(cells, Number(x)), { clap: true })]); }} />
            <PlayButton on={playing?.id === "speed"} label="Hear it" onStart={() => play("speed", [round(faster(cells, Number(speed)), { clap: true })])} onStop={hush} />
          </div>
        </>
      )}

      {chapter === "variations" && (
        <>
          <h2>Other ways to say {taal.name}</h2>
          <p>A taal is a frame of counts and claps. Players change the syllables inside it all evening long, and it is still the same taal. These are examples to start from.</p>
          <div className="theory-row"><PlayButton on={playing?.id === "taal"} label="Hear the usual one" onStart={() => { setVariation(null); play("taal", [round(cells)]); }} onStop={hush} /></div>
          {sheet}
          <ul className="theory-steps" data-plain>
            {lesson.variations.map((v, i) => (
              <li key={v.name}>
                <button type="button" aria-pressed={variation === i} onClick={() => { setVariation(i); play(`var${i}`, [round(readTheka(v.theka))]); }}><b>{v.name}</b><span>{v.text}</span></button>
              </li>
            ))}
          </ul>
        </>
      )}

      {chapter === "moves" && (
        <>
          <h2>Ways out of {taal.name}</h2>
          <div className="theory-moves" role="group" aria-label="Transitions">
            {lesson.moves.map((m, i) => <button key={m.name} type="button" aria-pressed={move === i} onClick={() => playMove(i)}>{m.name}</button>)}
          </div>
          <div className="theory-sides" role="group" aria-label="Compare the two taals">
            <button type="button" aria-pressed={!after} onClick={() => playSide(false)}><span>From</span><b>{taal.name}</b></button>
            <button type="button" aria-pressed={after} onClick={() => playSide(true)}><span>To</span><b>{target.name}</b></button>
          </div>
          <p>{lesson.moves[move].text}</p>
          {sheet}
          <p className="theory-diff">{lesson.moves[move].same ? `The tempo stays at ${taal.bpm} bpm.` : `The tempo moves from ${taal.bpm} to ${target.bpm} bpm.`} The second round ends with a tihai, a phrase said three times. Its last Dha is the first count of {target.name}.</p>
          <div className="theory-row">
            <PlayButton on={playing?.id === `move${move}`} label="Hear the transition" onStart={() => playMove(move)} onStop={hush} />
            <button type="button" className="btn" onClick={() => open(target.id, "origin")}>Learn about {target.name}</button>
          </div>
        </>
      )}
    </LessonDialog>
  );
}
