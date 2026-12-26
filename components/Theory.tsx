"use client";

import { useRef, useState } from "react";
import { CHORD_TYPES, LESSONS, type Custom } from "@/lib/lessons";
import { FAMILIES, SCALES, chordsOf, intervalName, notesOf, plainName, prettyDegree, scaleById, semitone, spell, spellOn, stepName, stepSizes, type Scale } from "@/lib/scales";
import { blownHard, fluteHome, gripOf } from "@/lib/flute";
import { TUNING, guitarHome, midiAt, pathOf, shapeFor } from "@/lib/guitar";
import { listOf, wrap } from "@/lib/harmony";
import Grip from "./Grip";
import { KEYS, LessonDialog, PlayButton, usePlayer, type Event } from "./lesson";

type Chapter = "origin" | "build" | "formula" | "variations" | "moves";
const CHAPTERS: { id: Chapter; name: string }[] = [
  { id: "origin", name: "Origin" }, { id: "build", name: "How it's built" }, { id: "formula", name: "Formula" },
  { id: "variations", name: "Variations" }, { id: "moves", name: "Transitions" },
];
const ORDINAL = ["", "home", "second", "third", "fourth", "fifth", "sixth", "seventh"];

/** What the ladder shows: half steps above the bottom rung, which of them is home, and their names. */
type Rungs = { home: number; names: Map<number, string>; degrees: Map<number, string>; title: string };

/** Lays a set of notes on the ladder. The bottom rung is always the home of the scale being studied. */
function rungsOf(degrees: string[], root: number, home = 0, name = ""): Rungs {
  // A few notes on their own are still named from home.
  const [first] = spell(wrap(root + home), degrees[0] === "1" ? degrees : ["1", ...degrees]);
  const names = spellOn(first, degrees);
  const at = degrees.map((d) => wrap(semitone(d) + home));
  return { home, names: new Map(at.map((s, i) => [s, names[i]])), degrees: new Map(at.map((s, i) => [s, degrees[i]])), title: name && `${first} ${name}` };
}

/** Pairs each note that leaves with the nearest one that arrives, so a rung can slide between them. */
function slides(from: Rungs, to: Rungs) {
  const gone = [...from.names.keys()].filter((s) => !to.names.has(s));
  const fresh = new Set([...to.names.keys()].filter((s) => !from.names.has(s)));
  const pairs = new Map<number, number>();
  // Half steps first: those are the changes the ear follows.
  for (const reach of [1, 2]) {
    for (const s of gone) {
      const next = pairs.has(s) ? undefined : [s - reach, s + reach].find((n) => fresh.has(n));
      if (next !== undefined) { pairs.set(s, next); fresh.delete(next); }
    }
  }
  return { pairs, fresh, gone: gone.filter((s) => !pairs.has(s)) };
}

export default function Theory({ start, root: startRoot, neck, flute, bansuri, onPlay, onClose }: {
  start: string; root: number;
  /** The guitar string that home is on, when the lesson was opened from the guitar. Its neck then takes the place of the ladder. */
  neck?: number;
  /** The octave of the flute that home is in, when it was opened from there. Fingerings then follow the ladder. */
  flute?: number;
  /** Whether that flute is a bansuri. */
  bansuri?: boolean;
  onPlay: (id: string, root: number) => void; onClose: () => void;
}) {
  const [id, setId] = useState(start);
  const [root, setRoot] = useState(startRoot);
  const [chapter, setChapter] = useState<Chapter>("origin");
  const [step, setStep] = useState(0);
  const [variation, setVariation] = useState<number | null>(null);
  const [move, setMove] = useState(0);
  /** Whether the transition in view has happened yet. */
  const [after, setAfter] = useState(false);
  const { lit, playing, hush, perform } = usePlayer();
  const dialog = useRef<HTMLDialogElement>(null);

  const scale = scaleById(id);
  const lesson = LESSONS[id];
  const guitar = neck !== undefined;
  const home = guitar ? guitarHome(root, neck) : flute !== undefined ? fluteHome(root, flute) : root >= 5 ? 48 + root : 60 + root;
  /** A place on the neck for every half step from home to home, all within reach of one hand. */
  const spots = guitar ? pathOf(Array.from({ length: 13 }, (_, s) => home + s), neck) : [];
  const held = spots.filter((s) => s.fret).map((s) => s.fret);
  const first = Math.min(...held) <= 2 ? 1 : Math.min(...held);
  const frets = Math.max(...held) - first + 1;
  const onNeck = (s: number) => ({ "--s": spots[s].string, "--f": spots[s].fret ? spots[s].fret - first : -1 });
  const base = rungsOf(scale.degrees, root, 0, scale.name.toLowerCase());
  const notes = notesOf(scale, root);

  const shift = lesson.moves[move];
  const target: Custom | Scale = typeof shift.to === "string" ? scaleById(shift.to) : shift.to;
  const arrival = rungsOf(target.degrees, root, semitone(shift.home), target.name.toLowerCase());

  let from = base;
  let to = base;
  if (chapter === "build") from = to = rungsOf(lesson.build[step].degrees, root, 0);
  if (chapter === "variations" && variation !== null) to = rungsOf(lesson.variations[variation].degrees, root, 0, lesson.variations[variation].name.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()));
  if (chapter === "moves") to = arrival;
  const moved = chapter === "variations" ? variation !== null : chapter === "moves" && after;
  const shown = moved ? to : from;
  const { pairs, fresh } = slides(from, to);
  const earlier = chapter === "build" && step > 0 ? new Set(lesson.build[step - 1].degrees.map(semitone)) : null;

  // Playing ---------------------------------------------------------------

  /** Notes one after another, given in half steps above home. */
  const line = (steps: number[], gap = 0.34, t = 0): Event[] => steps.map((s, i) => ({ t: t + i * gap, midis: [home + s], lit: [s > 12 ? s % 12 : s] }));
  const climb = (degrees: string[], from = 0) => [...degrees.map((d) => semitone(d) + from), 12 + from];
  /** Upper notes stay in one octave, so chords connect smoothly. The root goes below them. */
  const voiced = (pcs: number[]) => (guitar ? shapeFor(pcs).map(midiAt) : [43 + wrap(pcs[0] - 43), ...pcs.map((pc) => 55 + wrap(pc - 55))]);

  function playScale(name: string, degrees: string[]) { perform(name, line(degrees[0] === "1" ? climb(degrees) : degrees.map(semitone))); }
  function playStep(i: number) {
    setStep(i);
    playScale(`step${i}`, lesson.build[i].degrees);
  }
  /** Walks through every stage of the derivation, each with its own notes. */
  function playBuild() {
    let t = 0;
    const events = lesson.build.flatMap((s, i) => {
      const part = line(s.degrees[0] === "1" ? climb(s.degrees) : s.degrees.map(semitone), 0.27, t);
      part[0].run = () => setStep(i);
      t += part.length * 0.27 + 0.8;
      return part;
    });
    perform("build", events);
  }
  function playVariation(i: number) {
    setVariation(i);
    playScale(`variation${i}`, lesson.variations[i].degrees);
  }

  const chordsIn = (chords: string) => {
    let late = false;
    return chords.split(" ").flatMap((token) => {
      if (token === "|") { late = true; return []; }
      const [degree, type = ""] = token.split(":");
      const at = semitone(degree);
      const name = (late ? arrival : base).names.get(at) ?? spellOn(base.names.get(0) ?? plainName(root), [degree])[0];
      const pcs = CHORD_TYPES[type].map((s) => wrap(root + at + s));
      return [{ name: name + type.replace("b5", "♭5"), pcs, late }];
    });
  };
  const chain = chordsIn(shift.chords);
  /** The old scale, the chords that lead across, then the new scale from its own home. */
  function playMove(i: number) {
    const next = lesson.moves[i];
    setMove(i);
    setAfter(false);
    // The chords of another transition need their names worked out again, but not their notes.
    const chords = chordsIn(next.chords);
    const turn = chords.findIndex((c) => c.late);
    perform(`move${i}`, chords.map((c, n) => ({
      t: n * 1.05, midis: voiced(c.pcs), strum: guitar, lit: c.pcs.map((pc) => wrap(pc - root)), run: n === turn ? () => setAfter(true) : undefined,
    })), 1.8);
  }
  function playSide(late: boolean) {
    setAfter(late);
    perform(late ? "after" : "before", line(late ? climb(target.degrees, semitone(shift.home)) : climb(scale.degrees)));
  }
  function touch(s: number) {
    perform("rung", [{ t: 0, midis: [home + s], lit: [s] }], 0.6);
  }

  // Finding the way -------------------------------------------------------

  function turn(next: Chapter) {
    hush();
    setChapter(next);
    setStep(0);
    setVariation(null);
    setAfter(false);
  }
  function open(next: string, at: Chapter = chapter) {
    setId(next);
    setMove(0);
    turn(at);
  }
  // Words -----------------------------------------------------------------

  const yardstick = scaleById("major").degrees;
  const has = (n: number, natural: boolean) => scale.degrees.some((d) => Number(d.slice(-1)) === n && (d.length === 1) === natural);
  const changes = (sign: string) => scale.degrees.filter((d) => d[0] === sign && !has(Number(d.slice(-1)), true)).map((d) => ORDINAL[Number(d.slice(-1))]);
  const added = scale.degrees.filter((d) => d.length > 1 && has(Number(d.slice(-1)), true)).map((d) => ORDINAL[Number(d.slice(-1))]);
  const absent = yardstick.filter((d) => !has(Number(d), true) && !has(Number(d), false)).map((d) => ORDINAL[Number(d)]);
  const recipe = [
    changes("b").length && `lower the ${listOf(changes("b"))}`,
    changes("#").length && `raise the ${listOf(changes("#"))}`,
    absent.length && `leave out the ${listOf(absent)}`,
    added.length && `add a lowered ${listOf(added)}`,
  ].filter((s): s is string => !!s);
  const compared = id === "major" ? "This is the yardstick. Every other formula describes how a scale differs from it."
    : id === "chromatic" ? "Major, plus the five notes it leaves out."
    : `Take major on the same home, then ${listOf(recipe)}.`;

  const inWords = (() => {
    const { pairs, fresh, gone } = slides(base, arrival);
    const parts = [
      ...[...pairs].map(([a, b]) => `${base.names.get(a)} becomes ${arrival.names.get(b)}`),
      ...(gone.length ? [`${listOf(gone.map((s) => base.names.get(s)!))} ${gone.length > 1 ? "drop" : "drops"} out`] : []),
      ...(fresh.size ? [`${listOf([...fresh].map((s) => arrival.names.get(s)!))} ${fresh.size > 1 ? "join" : "joins"} in`] : []),
    ];
    return `${parts.length ? `${listOf(parts)}.` : "Every note stays."} ${arrival.home ? `Home moves from ${base.names.get(0)} to ${arrival.names.get(arrival.home)}.` : `Home stays on ${base.names.get(0)}.`}`;
  })();

  const steps = stepSizes(scale);

  return (
    <LessonDialog
      dialog={dialog}
      label={`Theory: ${scale.name}`}
      menu="Scale to learn about"
      groups={FAMILIES.map((f) => ({ name: f.name, items: SCALES.filter((s) => s.family === f.id) }))}
      value={id}
      onPick={(next) => open(next)}
      chapters={CHAPTERS}
      chapter={chapter}
      onChapter={turn}
      onClose={onClose}
      last={<button type="button" className="btn" onClick={() => { onPlay(id, root); dialog.current?.close(); }}>Try {base.title} on the instrument</button>}
      ladder={
        <section className="theory-ladder" aria-label={guitar ? "The scale on the guitar neck" : "The scale as a ladder"}>
          <p className="theory-now" aria-live="polite">{chapter === "build" ? lesson.build[step].title : shown.title}</p>
          <div className={guitar ? "big-neck" : "big-ladder"} style={{ "--count": frets } as React.CSSProperties} data-nut={(guitar && first === 1) || undefined}>
            {guitar && (
              <div aria-hidden="true">
                {TUNING.map((_, n) => <i key={n} className="neck-string" style={{ "--s": n } as React.CSSProperties} />)}
                {Array.from({ length: frets + 1 }, (_, n) => <i key={n} className="neck-wire" style={{ "--f": n } as React.CSSProperties} />)}
                {Array.from({ length: frets }, (_, n) => <small key={n} style={{ "--f": n } as React.CSSProperties}>{first + n}</small>)}
                {/* The same notes again, on the other strings under the hand. */}
                {TUNING.flatMap((open, string) => Array.from({ length: frets }, (_, n) => {
                  const fret = first + n;
                  if (spots.some((x) => x.string === string && x.fret === fret)) return null;
                  return shown.names.has(wrap(open + fret - home)) && <i key={`${string}-${fret}`} className="neck-again" style={{ "--s": string, "--f": n } as React.CSSProperties} />;
                }))}
              </div>
            )}
            {Array.from({ length: 13 }, (_, s) => {
              const pc = s % 12;
              const goes = s < 12 ? pairs.get(s) : undefined;
              const place = moved && goes !== undefined ? goes : s;
              // A rung that has slid somewhere stands in for the one that belongs there.
              const taken = moved && s < 12 && [...pairs.values()].includes(s);
              const on = !taken && shown.names.has(place % 12);
              const isNew = moved ? place !== s || fresh.has(pc) || (s === 12 && !from.names.has(0)) : !!earlier && on && !earlier.has(pc);
              const degree = shown.degrees.get(place % 12);
              const kind = place % 12 === shown.home ? "home" : isNew || (chapter !== "build" && !moved && degree && scale.signature.includes(degree)) ? "signature" : "plain";
              const name = shown.names.get(place % 12);
              return (
                <button
                  key={s}
                  type="button"
                  className="rung"
                  style={(guitar ? onNeck(place) : { "--at": place }) as React.CSSProperties}
                  data-on={on || undefined}
                  data-kind={kind}
                  data-lit={(on && (lit.includes(place) || (lit.length > 1 && lit.includes(place % 12)))) || undefined}
                  tabIndex={on ? 0 : -1}
                  disabled={!on}
                  aria-hidden={!on || undefined}
                  aria-label={on && name && degree ? `Play ${name}, ${intervalName(s === 12 && !shown.home ? "8" : degree).toLowerCase()}` : undefined}
                  onClick={() => touch(place)}
                >
                  <span>{on && degree && prettyDegree(degree)}</span><i /><b>{on && name}</b>
                </button>
              );
            })}
          </div>
          {flute !== undefined && <div className="theory-grip"><Grip flat holes={bansuri} hard={bansuri && blownHard(home + (lit[0] ?? 0), home)} keys={gripOf(home + (lit[0] ?? 0), bansuri ? home : undefined)} kind="home" label="Fingering of the note that is sounding" /></div>}
          <p className="theory-key"><span data-kind="home">Home</span><span data-kind="signature">{chapter === "origin" || chapter === "formula" || (chapter !== "build" && !moved) ? "What gives it its sound" : "What changed"}</span>{guitar && <span data-kind="again">Same notes elsewhere</span>}</p>
        </section>

      }
    >
          {chapter === "origin" && (
            <>
              <h2>{lesson.headline}</h2>
              <p className="theory-place">{lesson.place}</p>
              {lesson.origin.map((p) => <p key={p}>{p}</p>)}
              <div className="theory-row"><PlayButton on={playing?.id === "scale"} label="Hear the scale" onStart={() => playScale("scale", scale.degrees)} onStop={hush} /></div>
              <h3>Where you may have heard it</h3>
              <ul className="theory-heard">{lesson.heard.map((h) => <li key={h}>{h}</li>)}</ul>
            </>
          )}

          {chapter === "build" && (
            <>
              <h2>How to arrive at {scale.name.toLowerCase()}</h2>
              <p>Pick a stage to see it {guitar ? "on the neck" : "on the ladder"} and hear it, or play the whole derivation from start to finish.</p>
              <div className="theory-row"><PlayButton on={playing?.id === "build"} label="Play every stage" onStart={playBuild} onStop={hush} /></div>
              <ol className="theory-steps">
                {lesson.build.map((s, i) => (
                  <li key={s.title}>
                    <button type="button" aria-pressed={step === i} onClick={() => playStep(i)}>
                      <b>{s.title}</b>
                      <span>{s.text}</span>
                      <em>{s.degrees.map((x) => spellOn(notes[0].name, [x])[0]).join("  ")}</em>
                    </button>
                  </li>
                ))}
              </ol>
            </>
          )}

          {chapter === "formula" && (
            <>
              <h2>The formula</h2>
              <p>A scale is a pattern of steps. Start on any note, follow the pattern, and you get the same scale in that key. A half step is one key on the piano or one fret on the guitar.</p>
              <div className="theory-ruler" data-tight={steps.length > 8 || undefined} role="group" aria-label="Steps of the scale">
                {steps.map((n, i) => (
                  <button key={i} type="button" style={{ flexGrow: n }} data-kind={notes[i].kind} data-lit={lit.includes(notes[i].midi - notes[0].midi) || undefined} onClick={() => touch(notes[i].midi - notes[0].midi)} aria-label={`${notes[i].name}, then a step of ${n} half ${n > 1 ? "steps" : "step"}`}>
                    <b>{notes[i].name}</b><span>{prettyDegree(scale.degrees[i])}</span><i>{stepName(n)}</i>
                  </button>
                ))}
              </div>
              <div className="theory-row"><PlayButton on={playing?.id === "scale"} label="Hear the steps" onStart={() => playScale("scale", scale.degrees)} onStop={hush} /></div>
              <h3>Compared with major</h3>
              <p>{compared}</p>
              <h3>Try it in another key</h3>
              <div className="cells theory-keys" role="group" aria-label="Key">
                {KEYS.map((pc) => <button key={pc} type="button" aria-pressed={pc === root} onClick={() => { hush(); setRoot(pc); }}>{spell(pc, scale.degrees)[0]}</button>)}
              </div>
              {id !== "chromatic" && (
                <>
                  <h3>Chords it gives you</h3>
                  <p>Start on any note of the scale and take every second one. Three notes make a chord.</p>
                  <div className="cells theory-keys" role="group" aria-label="Chords">
                    {chordsOf(scale, root).map((c, i) => (
                      <button key={i} type="button" title={c.full} data-now={playing?.id === `chord${i}` || undefined} onClick={() => perform(`chord${i}`, [{ t: 0, midis: voiced(c.pcs), strum: guitar, lit: c.pcs.map((pc) => wrap(pc - root)) }], 1.2)}>{c.name}</button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {chapter === "variations" && (
            <>
              <h2>Close relatives of {scale.name.toLowerCase()}</h2>
              <p>Change a note or two, or start from a different one, and you get a new scale with a name of its own. Choose one and watch what moves.</p>
              <div className="theory-row">
                <PlayButton on={playing?.id === "scale"} label="Hear the original" onStart={() => { setVariation(null); playScale("scale", scale.degrees); }} onStop={hush} />
              </div>
              <ul className="theory-steps" data-plain>
                {lesson.variations.map((v, i) => (
                  <li key={v.name}>
                    <button type="button" aria-pressed={variation === i} onClick={() => playVariation(i)}>
                      <b>{v.name}</b>
                      <span>{v.text}</span>
                      <em>{v.degrees.map(prettyDegree).join("  ")}</em>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {chapter === "moves" && (
            <>
              <h2>Ways out of {scale.name.toLowerCase()}</h2>
              <div className="theory-moves" role="group" aria-label="Transitions">
                {lesson.moves.map((m, i) => <button key={m.name} type="button" aria-pressed={move === i} onClick={() => playMove(i)}>{m.name}</button>)}
              </div>
              <div className="theory-sides" role="group" aria-label="Compare the two scales">
                <button type="button" aria-pressed={!after} onClick={() => playSide(false)}><span>From</span><b>{base.title}</b></button>
                <button type="button" aria-pressed={after} onClick={() => playSide(true)}><span>To</span><b>{arrival.title}</b></button>
              </div>
              <p className="theory-diff">{inWords}</p>
              <p>{shift.text}</p>
              <h3>Chords that take you there</h3>
              <div className="theory-chain" role="group" aria-label="Chord progression">
                {chain.map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    data-late={c.late || undefined}
                    data-turn={(c.late && !chain[i - 1]?.late) || undefined}
                    data-now={(playing?.id === `move${move}` && playing.at === i) || undefined}
                    onClick={() => { setAfter(c.late); perform("one", [{ t: 0, midis: voiced(c.pcs), strum: guitar, lit: c.pcs.map((pc) => wrap(pc - root)) }], 1.2); }}
                  >{c.name}</button>
                ))}
              </div>
              <div className="theory-row">
                <PlayButton on={playing?.id === `move${move}`} label="Hear the transition" onStart={() => playMove(move)} onStop={hush} />
                {typeof shift.to === "string" && shift.to !== id && <button type="button" className="btn" onClick={() => open(shift.to as string, "origin")}>Learn about {target.name.toLowerCase()}</button>}
              </div>
            </>
          )}

    </LessonDialog>
  );
}
