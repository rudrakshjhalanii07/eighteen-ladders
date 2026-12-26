"use client";

import { useRef, useState } from "react";
import { BEAT_LESSONS } from "@/lib/beat-lessons";
import { BEATS, BEAT_FAMILIES, beatById, type Beat } from "@/lib/beats";
import { stagePattern, markKey } from "@/lib/drum-machine";
import { DRUMS, LANES, countsOf, describe, fillOf, gapsOf, hitAt, kindOf, lanesOf, list, offBeat, placeOf, placesOf, stepsIn, type Lane, type Meter, type Pattern } from "@/lib/drums";
import { useBeatPlayer, type Section } from "./beat-player";
import BeatGrid from "./BeatGrid";
import BeatWheel from "./BeatWheel";
import { Choice } from "./controls";
import { LessonDialog, PlayButton } from "./lesson";

type Chapter = "origin" | "build" | "formula" | "variations" | "moves";
const CHAPTERS: { id: Chapter; name: string }[] = [
  { id: "origin", name: "Origin" }, { id: "build", name: "How it's built" }, { id: "formula", name: "Formula" },
  { id: "variations", name: "Variations" }, { id: "moves", name: "Transitions" },
];
const FEELS = [{ id: "0.5", name: "Even" }, { id: "0.58", name: "A little swing" }, { id: "0.66", name: "Full shuffle" }];
const SPEEDS = [{ id: "0.6", name: "Slower" }, { id: "1", name: "Usual" }, { id: "1.35", name: "Faster" }];

/** The hits of one beat that the other doesn't have. */
function added(now: Pattern, before: Pattern, total: number) {
  const fresh = new Set<string>();
  for (const lane of LANES) for (let i = 0; i < total; i++) { const h = hitAt(now, lane, i); if (h && h !== hitAt(before, lane, i)) fresh.add(markKey(lane, i)); }
  return fresh;
}

/** What each drum does differently from another beat of the same length, in words. */
function compare(a: Pattern, b: Pattern, m: Meter) {
  return LANES.flatMap((lane) => {
    const [mine, theirs] = [placesOf(a, m, lane), placesOf(b, m, lane)];
    const name = DRUMS[lane].name;
    if (!mine.length && !theirs.length) return [];
    if (!theirs.length) return [`${name} is new, on ${mine.length === stepsIn(m) ? "every step" : list(mine)}.`];
    if (!mine.length) return [`${name} drops out.`];
    const more = mine.filter((x) => !theirs.includes(x));
    const less = theirs.filter((x) => !mine.includes(x));
    if (!more.length && !less.length) return [`${name} stays the same.`];
    return [`${name} ${[more.length && `adds ${more.length > 6 ? `${more.length} more hits` : list(more)}`, less.length && `leaves out ${list(less)}`].filter(Boolean).join(" and ")}.`];
  });
}

/** Where a beat comes from, how it is put together, and where it can go. The wheel shows whatever is being heard. */
export default function BeatTheory({ start, onLearn, onClose }: { start: string; onLearn: (id: string) => void; onClose: () => void }) {
  const [id, setId] = useState(start);
  const [chapter, setChapter] = useState<Chapter>("origin");
  const [stage, setStage] = useState(0);
  const [variation, setVariation] = useState<number | null>(null);
  const [move, setMove] = useState(0);
  const [after, setAfter] = useState(false);
  const [lane, setLane] = useState<Lane>("kick");
  const [feel, setFeel] = useState("");
  const [speed, setSpeed] = useState("1");
  const dialog = useRef<HTMLDialogElement>(null);
  const { playing, play, tap, hush } = useBeatPlayer();

  const beat = beatById(id);
  const lesson = BEAT_LESSONS[id];
  const { kit } = beat;
  const step = playing?.step ?? -1;
  const swing = feel ? Number(feel) : beat.swing ?? 0.5;

  const reset = () => { hush(); setStage(0); setVariation(null); setMove(0); setAfter(false); setFeel(""); setSpeed("1"); };
  function open(next: string, page: Chapter = chapter) {
    reset();
    setId(next);
    setChapter(page);
    if (!lanesOf(beatById(next).pattern).includes(lane)) setLane("kick");
  }
  function turn(page: Chapter) { reset(); setChapter(page); }

  const section = (pattern: Pattern, extra: Partial<Section> = {}): Section => ({ pattern, meter: beat, bpm: beat.bpm, bars: 2, swing: beat.swing, kit, ...extra });
  const last = lesson.build.length - 1;

  function playBuild() {
    play("build", lesson.build.map((_, i) => section(stagePattern(id, i), { bars: i === last ? 4 : 2, click: i === 0, run: () => setStage(i) })));
  }
  const varied = (i: number) => {
    const v = lesson.variations[i];
    return { pattern: { ...beat.pattern, ...v.change }, meter: v.meter ?? beat, swing: v.swing ?? beat.swing };
  };
  function playMove(i: number) {
    const m = lesson.moves[i];
    const to = beatById(m.to);
    setMove(i);
    setAfter(false);
    play(`move${i}`, [
      section(beat.pattern, { end: fillOf("round", beat) }),
      { pattern: to.pattern, meter: to, bpm: m.same ? beat.bpm : to.bpm, bars: 3, swing: to.swing, kit: to.kit, crash: true, run: () => setAfter(true) },
    ]);
  }
  function playSide(second: boolean) {
    setAfter(second);
    const b: Beat = second ? beatById(lesson.moves[move].to) : beat;
    play(second ? "to" : "from", [{ pattern: b.pattern, meter: b, bpm: second && lesson.moves[move].same ? beat.bpm : b.bpm, bars: 2, swing: b.swing, kit: b.kit }]);
  }
  function playFormula(nextFeel = swing, nextSpeed = Number(speed)) { play("formula", [section(beat.pattern, { swing: nextFeel, bpm: beat.bpm * nextSpeed, bars: 4 })]); }

  // What the wheel and the grid show in each chapter.
  const target = beatById(lesson.moves[move].to);
  let shown: { pattern: Pattern; meter: Meter; title: string } = { pattern: beat.pattern, meter: beat, title: beat.name };
  if (chapter === "build") shown = { pattern: stagePattern(id, stage), meter: beat, title: lesson.build[stage].title };
  if (chapter === "variations" && variation !== null) shown = { ...varied(variation), title: lesson.variations[variation].name };
  if (chapter === "moves" && after) shown = { pattern: target.pattern, meter: target, title: target.name };
  const comparable = shown.meter.groups.join() === beat.groups.join() && shown.meter.quarter === beat.quarter;
  const before = chapter === "build" ? (stage ? stagePattern(id, stage - 1) : {}) : beat.pattern;
  const fresh = (chapter === "build" ? stage > 0 : comparable && shown.pattern !== beat.pattern) ? added(shown.pattern, before, stepsIn(shown.meter)) : undefined;

  const lanes = lanesOf(beat.pattern);
  const picked = lanes.includes(lane) ? lane : lanes.includes("kick") ? "kick" : lanes[0];
  const gaps = gapsOf(beat.pattern, picked, stepsIn(beat));
  const { off, all } = offBeat(beat.pattern, beat);
  const reference = id === "rock" ? beatById("disco") : beatById("rock");
  const asRock = beat.groups.join() === reference.groups.join() && beat.quarter === reference.quarter;
  const strike = (l: Lane) => tap(`lane-${l}`, [{ lane: l, t: 0 }], kit);
  const grid = <BeatGrid meter={shown.meter} pattern={shown.pattern} lanes={lanesOf(shown.pattern)} step={step} fresh={fresh} onLane={strike} small />;

  return (
    <LessonDialog
      dialog={dialog}
      label={`Theory of the ${beat.name} beat`}
      menu="Beat"
      groups={BEAT_FAMILIES.map((f) => ({ name: f.name, items: BEATS.filter((b) => b.family === f.id) }))}
      value={id}
      onPick={(next) => open(next)}
      chapters={CHAPTERS}
      chapter={chapter}
      onChapter={turn}
      onClose={onClose}
      last={<button type="button" className="btn" onClick={() => { onLearn(id); dialog.current?.close(); }}>Learn to play {beat.name.toLowerCase()}</button>}
      ladder={
        <section className="theory-ladder beat-picture" aria-label="The beat as a wheel">
          <p className="theory-now" aria-live="polite">{shown.title}</p>
          <div className="wheel-box"><BeatWheel pattern={shown.pattern} meter={shown.meter} step={step} center={step < 0 ? `${shown.meter.groups.length}` : countsOf(shown.meter)[step % stepsIn(shown.meter)]?.say || "·"} hint={step < 0 ? "beats" : undefined} label={`${shown.title}, one bar as a circle`} /></div>
          <p className="theory-key beat-key"><span data-kind="plain">Cymbals</span><span data-kind="signature">Snare and toms</span><span data-kind="home">Kick</span></p>
        </section>
      }
    >
      {chapter === "origin" && (
        <>
          <h2>{lesson.headline}</h2>
          <p className="theory-place">{lesson.place}</p>
          {lesson.origin.map((p) => <p key={p}>{p}</p>)}
          <div className="theory-row"><PlayButton on={playing?.id === "beat"} label="Hear the beat" onStart={() => play("beat", [section(beat.pattern, { bars: 4 })])} onStop={hush} /></div>
          <h3>Where you may have heard it</h3>
          <ul className="theory-heard">{lesson.heard.map((h) => <li key={h}>{h}</li>)}</ul>
          <h3>If you play it</h3>
          <p>{lesson.tip}</p>
        </>
      )}

      {chapter === "build" && (
        <>
          <h2>How to arrive at {beat.name.toLowerCase()}</h2>
          <p>A beat is layers, not one pattern. Pick a stage to hear it, or play them all in order. New hits are outlined.</p>
          <div className="theory-row"><PlayButton on={playing?.id === "build"} label="Play every stage" onStart={playBuild} onStop={hush} /></div>
          {grid}
          <ol className="theory-steps">
            {lesson.build.map((s, i) => (
              <li key={s.title}>
                <button type="button" aria-pressed={stage === i} onClick={() => { setStage(i); play(`stage${i}`, [section(stagePattern(id, i), { click: i === 0 })]); }}>
                  <b>{s.title}</b><span>{s.text}</span><em>{lanesOf(s.add).map((l) => DRUMS[l].name.toLowerCase()).join(", ")}</em>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}

      {chapter === "formula" && (
        <>
          <h2>The formula</h2>
          <p>{beat.quarter === 3
            ? `Each of the ${beat.groups.length} beats is divided in three, which makes ${stepsIn(beat)} steps. Count them “1 & a, 2 & a”.`
            : beat.groups.some((g) => g !== 4) ? `The bar has ${stepsIn(beat)} small steps, but the beats are not equal: ${list(beat.groups.map((g) => `${g}`))} steps long.` : `Each of the ${beat.groups.length} beats is divided in four, which makes ${stepsIn(beat)} steps. Count them “1 e & a, 2 e & a”.`}</p>
          {grid}
          <h3>The gaps between the hits</h3>
          <p>A scale is a pattern of steps, and a beat is too. Follow one drum round the bar, count the steps from each hit to the next, and you have its formula.</p>
          <Choice label="Drum" className="picks" options={lanes.map((l) => ({ id: l, name: DRUMS[l].name }))} value={picked} onChange={(l) => { setLane(l); play("gaps", [section({ [l]: beat.pattern[l] }, { click: true })]); }} />
          <div className="theory-ruler" data-tight={gaps.length > 6 || undefined} role="group" aria-label={`Gaps of the ${DRUMS[picked].name.toLowerCase()}`}>
            {gaps.map((g) => (
              <button key={g.step} type="button" style={{ flexGrow: g.gap }} data-kind={kindOf(picked)} data-lit={(step >= g.step && step < g.step + g.gap) || undefined} onClick={() => strike(picked)} aria-label={`Hit on ${placeOf(beat, g.step)}, then ${g.gap} steps`}>
                <b>{g.gap}</b><span>{placeOf(beat, g.step)}</span>
              </button>
            ))}
          </div>
          <p>{DRUMS[picked].name}: {gaps.map((g) => g.gap).join(" + ")} = {stepsIn(beat)}. {new Set(gaps.map((g) => g.gap)).size === 1 ? "Every gap is the same, so this drum works like a clock." : "The gaps are uneven, which is what makes the ear follow it."}</p>
          <h3>What a drummer would notice</h3>
          <p>{describe(beat.pattern, beat).join(" ")} {all > 0 && off > 0 && off * 2 < all ? `${off} of ${all} kick and snare hits fall between the beats.` : ""}</p>
          {asRock && <><h3>Compared with {reference.name.toLowerCase()}</h3><p>{compare(beat.pattern, reference.pattern, beat).join(" ")}</p></>}
          <h3>Change the speed{beat.quarter === 4 ? " and the feel" : ""}</h3>
          <p>{beat.quarter === 4 ? "The formula stays the same. Swing only delays every second step, and that alone can move a beat from one style to another." : "The formula stays the same. The usual speed is where this beat feels most at home."}</p>
          <div className="theory-row">
            <Choice label="Speed" options={SPEEDS.map((x) => ({ ...x, name: `${x.name}, ${Math.round(beat.bpm * Number(x.id))}` }))} value={speed} onChange={(x) => { setSpeed(x); playFormula(swing, Number(x)); }} />
            {beat.quarter === 4 && <Choice label="Feel" options={FEELS} value={feel || `${beat.swing ?? 0.5}`} onChange={(x) => { setFeel(x); playFormula(Number(x)); }} />}
            <PlayButton on={playing?.id === "formula"} label="Hear it" onStart={() => playFormula()} onStop={hush} />
          </div>
        </>
      )}

      {chapter === "variations" && (
        <>
          <h2>Close relatives of {beat.name.toLowerCase()}</h2>
          <p>Move a hit or two and you get a beat with a name of its own. Choose one and watch what changes.</p>
          <div className="theory-row"><PlayButton on={playing?.id === "beat"} label="Hear the original" onStart={() => { setVariation(null); play("beat", [section(beat.pattern)]); }} onStop={hush} /></div>
          {grid}
          <ul className="theory-steps" data-plain>
            {lesson.variations.map((v, i) => (
              <li key={v.name}>
                <button type="button" aria-pressed={variation === i} onClick={() => { setVariation(i); play(`var${i}`, [section({}, { ...varied(i), bars: 4 })]); }}>
                  <b>{v.name}</b><span>{v.text}</span><em>{v.meter ? "new count" : Object.keys(v.change).map((l) => DRUMS[l as Lane].name.toLowerCase()).join(", ") || "swing"}</em>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {chapter === "moves" && (
        <>
          <h2>Ways out of {beat.name.toLowerCase()}</h2>
          <div className="theory-moves" role="group" aria-label="Transitions">
            {lesson.moves.map((m, i) => <button key={m.name} type="button" aria-pressed={move === i} onClick={() => playMove(i)}>{m.name}</button>)}
          </div>
          <div className="theory-sides" role="group" aria-label="Compare the two beats">
            <button type="button" aria-pressed={!after} onClick={() => playSide(false)}><span>From</span><b>{beat.name}</b></button>
            <button type="button" aria-pressed={after} onClick={() => playSide(true)}><span>To</span><b>{target.name}</b></button>
          </div>
          <p>{lesson.moves[move].text}</p>
          {grid}
          <p className="theory-diff">{lesson.moves[move].same ? `The tempo stays at ${beat.bpm} bpm.` : `The tempo moves from ${beat.bpm} to ${target.bpm} bpm.`} A fill at the end of the second bar announces the change.</p>
          <div className="theory-row">
            <PlayButton on={playing?.id === `move${move}`} label="Hear the transition" onStart={() => playMove(move)} onStop={hush} />
            <button type="button" className="btn" onClick={() => open(target.id, "origin")}>Learn about {target.name.toLowerCase()}</button>
          </div>
        </>
      )}
    </LessonDialog>
  );
}
