"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as Keys, type PointerEvent as Pointer, type RefObject } from "react";
import {
  DECKS, MOVES, MOVE_FAMILIES, PADS, PLACE_NAMES, REACH, fitOf, matchOf, moveById, wheelName, keyName, type Control, type DeckId, type Track,
} from "@/lib/dj";
import { BEAT_LOOPS, PARTS, partsFor, type Part, type View } from "@/lib/dj-console";
import { dj, isBlind, isSecret, useDj, useDjPart } from "@/lib/dj-machine";
import type { Rect, Shape } from "@/lib/page";
import type { Stage } from "@/lib/stage";
import { Choice, Fader } from "./controls";
import type { DjGuidePage } from "./DjGuide";
import { KeyWheel, MixScore, MovePrint } from "./DjScore";
import DjSleeve from "./DjSleeve";
import DjWaves from "./DjWaves";

/** What the DJ page can open over itself: the theory of a move, or a page of the guide. */
export type DjLearning = "move" | DjGuidePage;
type Open = (about: DjLearning) => void;

function InfoButton({ about, page, open }: { about: string; page: DjLearning; open: Open }) {
  return <button type="button" className="learn" aria-label={about} aria-haspopup="dialog" title={about} onClick={() => open(page)}>i</button>;
}
const Tick = ({ label }: { label?: string }) => <svg viewBox="0 0 12 10" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}><path d="M1.5 5.2l3 3 6-6.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** The top of the page: how the two keys fit, and every move there is. */
export function DjMatrix({ open }: { open: Open }) {
  const mode = useDjPart((s) => s.mode);
  const moveId = useDjPart((s) => s.moveId);
  const learned = useDjPart((s) => s.learned);
  const one = useDjPart(() => dj.trackOf(1));
  const two = useDjPart(() => dj.trackOf(2));
  const blind = useDjPart(isBlind);
  const ear = mode === "ear";
  const move = moveById(moveId);
  const fit = one && two ? fitOf(one, two) : null;
  return (
    <section className="matrix" aria-label="Move">
      <div className="dial-box">
        <KeyWheel one={blind ? undefined : one} two={blind ? undefined : two} center={blind ? "?" : fit?.name ?? ""} label={blind || !one || !two || !fit ? "The keys are covered" : `Keys on a wheel. Deck 1 is in ${keyName(one)}, ${wheelName(one)}. Deck 2 is in ${keyName(two)}, ${wheelName(two)}. ${fit.name}.`} />
        <button type="button" className="learn" aria-label={ear ? "How keys fit together" : `Theory of ${move.name}`} aria-haspopup="dialog" title={ear ? "How keys fit together" : "Where this move comes from and why it works (I key)"} onClick={() => open(ear ? "keys" : "move")}>i</button>
      </div>
      <div className="scales">
        <div className="step" role="group" aria-label="Step through moves">
          <button type="button" aria-label="Previous move" title="Previous move (left arrow key)" disabled={ear} onClick={() => dj.next(-1)}>←</button>
          <button type="button" aria-label="Next move" title="Next move (right arrow key)" disabled={ear} onClick={() => dj.next(1)}>→</button>
        </div>
        {MOVE_FAMILIES.map((f) => {
          const members = MOVES.filter((m) => m.family === f.id);
          return (
            <div className="family" key={f.id} style={{ gridColumn: `span ${members.length}` }} role="group" aria-label={f.name}>
              <h2>{f.name}</h2>
              {members.map((m) => (
                <button key={m.id} type="button" aria-pressed={!ear && m.id === moveId} disabled={ear} onClick={() => dj.pick(m.id)}>
                  <span className="beat-name">{m.name}{learned[m.id] && <Tick label="learned" />}</span>
                  <MovePrint id={m.id} />
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

// The console ---------------------------------------------------------------------

const NAMES: Partial<Record<Part["kind"], string>> = { play: "Play", cue: "Cue", sync: "Sync", loop: "Loop", half: "½", double: "×2", echo: "Echo" };
/** The computer key of every button, for deck 1 and deck 2. */
const HINTS: Record<string, [string, string]> = { play: ["S", "K"], cue: ["A", "J"], sync: ["D", "L"], loop: ["F", ";"], echo: ["T", "Y"], pad0: ["1", "7"], pad1: ["2", "8"], pad2: ["3", "9"], pad3: ["4", "0"] };
const SLIDES: Partial<Record<Part["kind"], string>> = { high: "High", mid: "Mid", low: "Low", filter: "Filter", fader: "Volume", tempo: "Tempo", cross: "Crossfader" };

function valueOf(p: Part) {
  const s = dj.get();
  if (p.kind === "cross") return s.cross;
  const deck = s.decks[p.deck as DeckId];
  return p.kind === "tempo" ? (deck.tempo + 1) / 2 : deck.levels[p.kind as Control];
}
function put(p: Part, v: number) {
  if (p.kind === "cross") dj.setCross(v);
  else if (p.kind === "tempo") dj.setTempo(p.deck as DeckId, v * 2 - 1);
  else dj.setControl(p.deck as DeckId, p.kind as Control, v);
}

const boxOf = ({ left, top, width, height }: Rect): CSSProperties => ({ left, top, width, height });
/** The outline of a control as it stands in the picture, for the light on what is touched and on what comes next. */
const Outline = ({ r }: { r: Shape }) => <svg className="ctl-line" aria-hidden="true"><path d={r.path} /></svg>;

/** A knob or a fader. It moves by as much as the hand does, from wherever it is taken. */
function Slide({ p, r, want }: { p: Part; r: Shape; want: boolean }) {
  const value = useDjPart(() => valueOf(p));
  const blind = useDjPart(isBlind);
  const [held, setHeld] = useState(false);
  const from = useRef<{ at: number; v: number } | null>(null);
  const across = p.kind === "cross";
  const knob = p.kind !== "tempo" && p.kind !== "fader" && !across;
  // Down is faster on the tempo slider.
  const sign = p.kind === "tempo" || across ? 1 : -1;
  const spot = (e: Pointer) => (across ? e.clientX : e.clientY);
  const length = knob ? 150 : r.travel || 1;
  const text = p.kind === "tempo" ? (blind ? "Covered" : `${dj.bpmOf(p.deck as DeckId).toFixed(1)} bpm`) : across ? (value < 0.03 ? "Deck 1" : value > 0.97 ? "Deck 2" : Math.abs(value - 0.5) < 0.02 ? "Middle" : `${Math.round(value * 100)}% to deck 2`) : p.kind === "fader" ? `${Math.round(value * 100)}` : Math.abs(value - 0.5) < 0.01 ? "Middle" : value < 0.01 ? "Off" : `${value > 0.5 ? "+" : "−"}${Math.round(Math.abs(value - 0.5) * 200)}`;
  const name = across ? "Crossfader" : `${SLIDES[p.kind]}, deck ${p.deck}`;
  const turn = (e: Keys) => {
    const by = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    // The arrow keys of the page belong to the moves.
    e.stopPropagation();
    if (p.kind === "tempo") dj.addBpm(p.deck as DeckId, by * (e.shiftKey ? 1 : 0.1));
    else put(p, valueOf(p) + by * (e.shiftKey ? 0.2 : 0.05));
  };
  return (
    <button
      type="button" role="slider" className="ctl slide" data-kind={p.kind} data-want={want || undefined} data-held={held || undefined} style={boxOf(r)}
      aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)} aria-valuetext={text}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { at: spot(e), v: valueOf(p) }; setHeld(true); }}
      onPointerMove={(e) => {
        const g = from.current;
        if (!g) return;
        let v = Math.max(0, Math.min(1, g.v + (sign * (spot(e) - g.at)) / length));
        // The middle of a knob can be felt.
        if (knob && Math.abs(v - 0.5) < 0.025) v = 0.5;
        put(p, v);
      }}
      onPointerUp={() => { from.current = null; setHeld(false); }}
      onPointerCancel={() => { from.current = null; setHeld(false); }}
      onWheel={(e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) put(p, valueOf(p) + (sign * e.deltaY) / (p.kind === "tempo" ? 6000 : 900)); }}
      onDoubleClick={() => put(p, p.kind === "fader" ? 1 : 0.5)}
      onKeyDown={turn}
    >
      <Outline r={r} />
      <span className="ctl-tip" aria-hidden="true">{SLIDES[p.kind]} <b>{text}</b></span>
    </button>
  );
}

/** The platter, and the rim around it. */
function Jog({ p, r, want }: { p: Part; r: Shape; want: boolean }) {
  const d = p.deck as DeckId;
  const rim = p.kind === "jog";
  const from = useRef<{ a: number; turns: number; t: number } | null>(null);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const angle = (e: Pointer) => { const b = e.currentTarget.getBoundingClientRect(); return Math.atan2((e.clientY - b.y) / b.height - 0.5, (e.clientX - b.x) / b.width - 0.5) / (Math.PI * 2); };
  const drop = () => {
    if (!from.current) return;
    from.current = null;
    clearTimeout(rest.current);
    if (rim) dj.nudge(d, 0); else dj.release(d);
  };
  return (
    <button
      type="button" className="ctl jog" data-kind={p.kind} data-want={want || undefined} style={boxOf(r)}
      aria-label={rim ? `Rim of deck ${d}. Hold the left or right arrow key to slow down or push.` : `Platter of deck ${d}. The left arrow key spins it back.`}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { a: angle(e), turns: 0, t: e.timeStamp }; if (!rim) dj.grab(d); }}
      onPointerMove={(e) => {
        const g = from.current;
        if (!g) return;
        const a = angle(e);
        const step = a - g.a - Math.round(a - g.a);
        const dt = Math.max(1, e.timeStamp - g.t);
        g.a = a;
        g.t = e.timeStamp;
        g.turns += step;
        if (!rim) { dj.turnBy(d, g.turns); return; }
        // How hard it pushes depends on how fast the hand goes round. A hand that rests pushes nothing.
        dj.nudge(d, Math.max(-0.06, Math.min(0.06, (step / dt) * 60)));
        clearTimeout(rest.current);
        rest.current = setTimeout(() => dj.nudge(d, 0), 90);
      }}
      onPointerUp={drop} onPointerCancel={drop}
      onKeyDown={(e) => {
        const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!by) return;
        e.preventDefault();
        e.stopPropagation();
        if (rim) dj.nudge(d, by * 0.03); else if (by < 0 && !e.repeat) dj.spinBack(d);
      }}
      onKeyUp={(e) => { if (rim && e.key.startsWith("Arrow")) dj.nudge(d, 0); }}
    ><Outline r={r} /></button>
  );
}

function Press({ p, r, want }: { p: Part; r: Shape; want: boolean }) {
  const d = p.deck as DeckId;
  const deck = useDjPart((s) => s.decks[d]);
  const pad = p.kind === "pad";
  const place = PADS[p.n];
  const beats = p.kind === "beat" ? BEAT_LOOPS[p.n] : null;
  const on = p.kind === "play" ? deck.playing : p.kind === "loop" ? !!deck.loop : beats ? deck.loop === beats : p.kind === "echo" ? deck.echo : p.kind === "phones" ? deck.phones : undefined;
  const matched = useDjPart(() => p.kind === "sync" && Math.abs(dj.bpmOf(1) - dj.bpmOf(2)) < 0.06);
  const name = pad ? PLACE_NAMES[place] : beats ? `${beats}` : p.kind === "phones" ? "Headphones" : p.kind === "loop" && deck.loop ? `${deck.loop < 1 ? { 0.5: "½", 0.25: "¼" }[deck.loop as 0.5] : deck.loop}` : NAMES[p.kind];
  const spoken = { half: "Halve the loop", double: "Double the loop", loop: deck.loop ? `Loop of ${deck.loop} beats` : "Loop", beat: `Loop ${beats} ${beats === 1 ? "beat" : "beats"}` }[p.kind as "half"] ?? name;
  const hint = HINTS[pad ? `pad${p.n}` : p.kind]?.[d - 1];
  const act = (e?: { shiftKey: boolean }) => {
    if (pad) dj.pad(d, place, e?.shiftKey);
    else if (beats) dj.loopOf(d, beats);
    else if (p.kind === "play") dj.play(d);
    else if (p.kind === "sync") dj.sync(d);
    else if (p.kind === "loop") dj.toggleLoop(d);
    else if (p.kind === "half") dj.sizeLoop(d, -1);
    else if (p.kind === "double") dj.sizeLoop(d, 1);
    else if (p.kind === "echo") dj.toggleEcho(d);
    else if (p.kind === "phones") dj.togglePhones(d);
  };
  const cue = p.kind === "cue";
  return (
    <button
      type="button" className="ctl press" data-kind={p.kind} data-on={on || matched || undefined} data-want={want || undefined} style={boxOf(r)}
      aria-label={`${spoken}, deck ${d}`} aria-pressed={on} title={pad ? "Hold Shift to move this mark to where the needle is" : undefined}
      // A button on a console answers the moment it goes down.
      onPointerDown={(e) => { if (e.button) return; if (cue) { e.currentTarget.setPointerCapture(e.pointerId); dj.cueDown(d); } else act(e); }}
      onPointerUp={() => { if (cue) dj.cueUp(d); }}
      onPointerCancel={() => { if (cue) dj.cueUp(d); }}
      onClick={(e) => { if (e.detail) return; if (cue) { dj.cueDown(d); setTimeout(() => dj.cueUp(d), 250); } else act(e); }}
    >
      <Outline r={r} />
      <span className="ctl-mark" style={{ left: r.face?.x, top: r.face?.y }}>
      {p.kind === "phones" ? <svg viewBox="0 0 20 16" aria-hidden="true"><path d="M3 12V9a7 7 0 0 1 14 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" /><rect x="1.6" y="9.5" width="4" height="6" rx="1.4" fill="currentColor" /><rect x="14.4" y="9.5" width="4" height="6" rx="1.4" fill="currentColor" /></svg> : p.kind === "play" ? <svg viewBox="0 0 24 12" aria-hidden="true"><path d="M3 1l8 5-8 5zM15 1h2.4v10H15zM19.4 1h2.4v10h-2.4z" fill="currentColor" /></svg> : p.kind === "sync" || p.kind === "echo" ? null : <b>{name}</b>}
      {hint && <kbd>{hint}</kbd>}
      </span>
    </button>
  );
}

/** What the current step is waiting for, as names of parts of the console. */
function useWanted() {
  return useDjPart((s) => {
    const { steps } = moveById(s.moveId);
    if (s.mode === "learn" && s.lesson.phase === "play") return steps[s.lesson.step].acts.flatMap((a, i) => (s.lesson.done[i] ? [] : partsFor(a))).join();
    if (s.watching !== null) return (steps[s.watching]?.acts ?? []).flatMap(partsFor).join();
    return "";
  });
}
function Console({ rects }: { rects: Shape[] }) {
  const wanted = useWanted().split(",");
  return rects.map((r, i) => {
    const p = PARTS[i];
    const props = { p, r, want: wanted.includes(p.id) };
    return p.kind === "jog" || p.kind === "platter" ? <Jog key={p.id} {...props} /> : p.kind in SLIDES ? <Slide key={p.id} {...props} /> : <Press key={p.id} {...props} />;
  });
}

// Beside the console --------------------------------------------------------------------

const short = (n: number) => `${Math.round(n * 10) / 10}`;
const steps = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}`;

/** The box of records. Each one says how it would go with what is playing. */
function Box() {
  const s = useDj();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  // Compared with the deck that is on the air, or with deck 1.
  const base: DeckId = s.decks[2].playing && !s.decks[1].playing ? 2 : 1;
  const ground = dj.trackOf(base);
  const own = DECKS.filter((d) => dj.trackOf(d)?.own);
  return (
    <div className="crate" data-over={over || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void dj.add(e.dataTransfer.files); }}>
      <div className="crate-head"><h2>Records</h2><p>How each one fits deck {base}</p>
        <button type="button" className="btn" onClick={() => input.current?.click()}>Add your music</button>
        <input ref={input} type="file" accept="audio/*" multiple hidden onChange={(e) => { if (e.target.files) void dj.add([...e.target.files]); e.target.value = ""; }} />
      </div>
      <ul>
        {s.tracks.map((t) => {
          const { change } = ground ? matchOf(dj.bpmOf(base), t.bpm) : { change: 0 };
          const on = DECKS.filter((d) => s.decks[d].track === t.id);
          const far = Math.abs(change) > REACH;
          const fit = ground && ground.id !== t.id ? fitOf(ground, t) : null;
          return (
            <li key={t.id} data-on={on.length || undefined}>
              <DjSleeve id={t.id} />
              <b>{t.name}<small>{t.style}</small></b>
              <span className="num">{short(t.bpm)}</span>
              <span className="num" title={keyName(t)}>{wheelName(t)}</span>
              <span className="fit" data-fit={!fit ? undefined : far ? "far" : fit.good ? "good" : fit.name === "Clash" ? "clash" : "maybe"} title={far ? "Out of reach of the tempo slider" : fit?.text}>{!fit ? "On the deck" : far ? "Tempo too far" : fit.name}</span>
              <span className="cells">{DECKS.map((d) => <button key={d} type="button" aria-label={`Load ${t.name} on deck ${d}`} title={`Load on deck ${d}`} aria-pressed={on.includes(d)} onClick={() => void dj.load(d, t.id)}>{d}</button>)}</span>
            </li>
          );
        })}
      </ul>
      {own.map((d) => (
        <div className="regrid" key={d} role="group" aria-label={`Beat marks of deck ${d}`}>
          <span>Beats of deck {d} off?</span>
          <span className="cells">
            <button type="button" title="Stop the needle on a first beat, then press this" onClick={() => dj.regrid(d, "here")}>Beat one is here</button>
            <button type="button" onClick={() => dj.regrid(d, "half")}>Half tempo</button>
            <button type="button" onClick={() => dj.regrid(d, "double")}>Double</button>
          </span>
        </div>
      ))}
    </div>
  );
}

/** The steps of a move, with what has been done ticked off. */
function Steps({ at, done }: { at: number | null; done?: boolean }) {
  const move = useDjPart((s) => moveById(s.moveId));
  return (
    <ol className="dj-steps" aria-label="Steps of this move">
      {move.steps.map((x, i) => <li key={x.title} aria-current={i === at ? "step" : undefined} data-done={done || (at !== null && i < at) || undefined}><i>{done || (at !== null && i < at) ? <Tick /> : i + 1}</i>{x.title}</li>)}
    </ol>
  );
}

function SetList() {
  const s = useDj();
  const list = s.set.map((id) => dj.track(id)).filter((t): t is Track => !!t);
  const joint = (a: Track, b: Track) => {
    const { change, ratio } = matchOf(a.bpm, b.bpm);
    const fit = fitOf(a, b);
    const far = Math.abs(change) > REACH;
    return { fit, far, text: `${far ? "Far apart" : `${steps(Math.round((b.bpm / ratio - a.bpm) * 10) / 10)} bpm${ratio !== 1 ? ", double time" : ""}`} · ${fit.name}` };
  };
  return (
    <div className="crate set">
      <div className="crate-head"><h2>In this order</h2><p>{list.length} {list.length === 1 ? "record" : "records"}</p><button type="button" className="btn" disabled={list.length < 3} title="From slow to fast, with each record next to one that fits it" onClick={() => dj.arrange()}>Arrange for me</button></div>
      <ol>
        {list.map((t, i) => {
          const next = list[i + 1];
          const j = next && joint(t, next);
          return (
            <li key={`${t.id}${i}`}>
              <div className="set-row">
                <DjSleeve id={t.id} /><b>{t.name}<small>{t.style}</small></b><span className="num">{short(t.bpm)}</span><span className="num" title={keyName(t)}>{wheelName(t)}</span>
                <span className="cells">
                  <button type="button" aria-label={`Move ${t.name} up`} disabled={!i} onClick={() => dj.moveInSet(i, -1)}>↑</button>
                  <button type="button" aria-label={`Move ${t.name} down`} disabled={!next} onClick={() => dj.moveInSet(i, 1)}>↓</button>
                  <button type="button" aria-label={`Take ${t.name} out`} onClick={() => dj.dropFromSet(i)}>×</button>
                </span>
              </div>
              {j && <div className="set-joint"><span className="fit" data-fit={j.far ? "far" : j.fit.good ? "good" : j.fit.name === "Clash" ? "clash" : "maybe"} title={j.fit.text}>{j.text}</span>
                <span className="cells"><button type="button" aria-label={`Hear the change from ${t.name} to ${next.name}`} onClick={() => void dj.join(i, true)}>Hear it</button><button type="button" aria-label={`Practise the change from ${t.name} to ${next.name}`} onClick={() => void dj.join(i, false)}>Practise</button></span></div>}
            </li>
          );
        })}
      </ol>
      <label className="set-add"><span className="sr-only">Add a record</span>
        <select value="" onChange={(e) => { dj.addToSet(e.target.value); e.target.blur(); }}><option value="" disabled>Add a record</option>{s.tracks.map((t) => <option key={t.id} value={t.id}>{t.name}, {short(t.bpm)} bpm, {wheelName(t)}</option>)}</select>
      </label>
    </div>
  );
}

function Side() {
  const mode = useDjPart((s) => s.mode);
  const moveId = useDjPart((s) => s.moveId);
  const watching = useDjPart((s) => s.watching);
  const lesson = useDjPart((s) => s.lesson);
  const quiz = useDjPart((s) => s.quiz);
  const setting = useDjPart((s) => s.setting);
  const move = moveById(moveId);
  if (mode === "learn") return (
    <>
      <Steps at={lesson.phase === "play" ? lesson.step : null} done={lesson.phase === "done"} />
      <p className="dj-note" aria-live="polite" data-bad={!lesson.good || undefined}>{lesson.note ?? (lesson.phase === "ready" ? "Press Start. The app sets up both decks and waits for you at every step." : "")}</p>
      <MixScore move={move} step={lesson.phase === "play" ? lesson.step : null} />
    </>
  );
  if (mode === "ear" && quiz) return (
    <div className="ear">
      <div className="ear-options" role="group" aria-label="Answers">{quiz.options.map((o) => <button key={o.id} type="button" disabled={!!quiz.guess || setting} data-right={(quiz.guess && o.id === quiz.answer) || undefined} data-wrong={(quiz.guess === o.id && o.id !== quiz.answer) || undefined} onClick={() => dj.guess(o.id)}>{o.name}</button>)}</div>
      <p className="dj-note" aria-live="polite" data-bad={(quiz.guess && quiz.guess !== quiz.answer) || undefined}>{quiz.guess ? `${quiz.guess === quiz.answer ? "Correct." : "Not quite."} ${quiz.why}` : ""}</p>
    </div>
  );
  if (watching !== null) return <><MixScore move={move} step={watching} live /><Steps at={watching} /></>;
  return mode === "build" ? <SetList /> : <Box />;
}

/** The words above the console. */
function useWords() {
  const s = useDj();
  const move = moveById(s.moveId);
  const { lesson, quiz } = s;
  if (s.mode === "ear" && quiz) return { title: quiz.title, text: s.setting ? "Putting the records on." : quiz.text };
  if (s.setting) return { title: move.name, text: "Putting the records on. The first time takes a moment, because each one is made here in your browser." };
  if (s.watching !== null) { const step = move.steps[s.watching]; return { title: step.title, text: step.text }; }
  if (s.mode === "learn") {
    if (lesson.phase === "play") { const step = move.steps[lesson.step]; return { title: step.title, text: step.text }; }
    if (lesson.phase === "done") return { title: `You did it: ${move.name.toLowerCase()}`, text: s.told ?? "The records keep playing. Do it again until you don't need to read the steps, or go on to the next move." };
    return { title: move.name, text: s.told ?? move.about };
  }
  if (s.mode === "build") return { title: "Your set", text: s.told ?? "A set is a journey. Small steps in speed and key feel natural, and one big step now and then wakes everybody up. Listen to each change, then practise it." };
  return { title: move.name, text: s.told ?? move.about };
}

/** On a phone one thing is shown at a time: a part of the console, or the list that stands beside it on a larger screen. */
type Tab = Exclude<View, "all"> | "list";
const TABS: { id: Tab; name: string }[] = [{ id: "one", name: "Deck 1" }, { id: "mixer", name: "Mixer" }, { id: "two", name: "Deck 2" }];
const LISTS = { play: "Records", learn: "Steps", build: "Set", ear: "Answers" };
/** Where the hands are needed next, on a screen that shows a part of the console at a time. */
const viewOf = (part: string): Tab => (/play|cue|jog|platter|tempo|sync|pad|loop|half|double/.test(part) ? (part.startsWith("1") ? "one" : "two") : "mixer");

export function DjDeck({ rects, stage, ready, active, open }: { rects: Shape[]; stage: RefObject<Stage | null>; ready: boolean; active: boolean; open: Open }) {
  const { title, text } = useWords();
  const mode = useDjPart((s) => s.mode);
  const lesson = useDjPart((s) => s.lesson);
  const quiz = useDjPart((s) => s.quiz);
  const watching = useDjPart((s) => s.watching);
  const setting = useDjPart((s) => s.setting);
  const told = useDjPart((s) => s.told);
  const wanted = useWanted();
  const space = useRef<HTMLDivElement>(null);
  const [small, setSmall] = useState(false);
  const [tab, setTab] = useState<Tab>("one");
  const [followed, setFollowed] = useState("");
  const [seen, setSeen] = useState(mode);
  if (seen !== mode) { setSeen(mode); setTab(mode === "build" || mode === "ear" ? "list" : "one"); }
  // A new step turns a small screen to the part it needs. After that the player may look elsewhere.
  if (followed !== wanted) { setFollowed(wanted); if (wanted) setTab(viewOf(wanted.split(",")[0])); }

  useEffect(() => { if (ready) dj.restore(); }, [ready]);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 860px)");
    const read = () => setSmall(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  useEffect(() => {
    const box = space.current;
    if (!ready || !box) return;
    const measure = () => stage.current?.setConsole({ left: box.offsetLeft, top: box.offsetTop, width: box.offsetWidth, height: box.offsetHeight }, small && tab !== "list" ? tab : "all");
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    const page = box.closest(".keys");
    page?.querySelectorAll(".drum-info, .waves").forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [ready, stage, small, tab]);

  return (
    <div className="keys dj" data-watching={watching !== null || undefined} data-quiet={(mode === "play" && watching === null && !setting && !told) || undefined} data-list={(small && tab === "list") || undefined} inert={!active} role="group" aria-label="DJ console">
      <div className="drum-info">
        <div className="say"><h1>{title}</h1><p aria-live={mode === "learn" ? "polite" : "off"}>{text}</p></div>
        <div className="tools">
          {mode === "play" && <div className="cells side"><button type="button" className="btn" onClick={() => dj.go("learn")}>Learn this move</button></div>}
          {mode === "learn" && lesson.phase === "ready" && !setting && <div className="cells side"><button type="button" className="btn" onClick={() => { dj.go("play"); void dj.watch(); }}>Watch it first</button></div>}
          {mode === "learn" && lesson.phase === "done" && <div className="cells side"><button type="button" className="btn main" onClick={() => dj.next(1)}>Next move</button><button type="button" className="btn" onClick={() => open("move")}>Its theory <kbd>I</kbd></button></div>}
          {mode === "ear" && quiz && <div className="cells side">
            {quiz.streak > 1 && <span className="streak">{quiz.streak} in a row</span>}
            {quiz.guess && <button type="button" className="btn main" onClick={() => void dj.ask()}>Next question</button>}
          </div>}
          <InfoButton about="What everything on the console does" page="console" open={open} />
        </div>
      </div>
      <DjWaves active={active} />
      <div className="drum-body">
        <div className="dj-space" ref={space} />
        {small && <Choice label="Part of the console" className="dj-views" options={[...TABS, { id: "list" as const, name: LISTS[mode] }]} value={tab} onChange={setTab} />}
        {small && mode === "learn" && tab !== "list" && <p className="dj-note" data-bad={!lesson.good || undefined}>{lesson.note}</p>}
        <div className="drum-side"><Side /></div>
      </div>
      {active && !(small && tab === "list") && <div className="console" style={{ "--unit": `${(rects.at(-1)?.width ?? 0) / 3.6}px` } as CSSProperties}><Console rects={rects} /></div>}
    </div>
  );
}

function Speed({ d }: { d: DeckId }) {
  const deck = useDjPart((s) => s.decks[d]);
  const blind = useDjPart(isBlind);
  const secret = useDjPart(isSecret);
  return (
    <div className="explained tempo-bar" inert={secret} data-deck={d}>
      <div className="cells tempo" role="group" aria-label={`Tempo of deck ${d}`}>
        <button type="button" aria-label={`Deck ${d} slower`} title="A tenth of a beat a minute slower" onClick={() => dj.addBpm(d, -0.1)}>−</button>
        <Fader label={`Tempo of deck ${d}, in percent`} text={blind ? `Deck ${d}` : `Deck ${d}: ${dj.bpmOf(d).toFixed(1)}`} min={-80} max={80} value={secret ? 0 : Math.round(deck.tempo * 80)} onChange={(v) => dj.setTempo(d, v / 80)} />
        <button type="button" aria-label={`Deck ${d} faster`} title="A tenth of a beat a minute faster" onClick={() => dj.addBpm(d, 0.1)}>+</button>
        <button type="button" className="lock" aria-pressed={deck.lock} title={deck.lock ? "The notes keep their pitch when the tempo changes" : "Faster is higher, as on vinyl"} onClick={() => dj.toggleLock(d)}>Key lock</button>
      </div>
    </div>
  );
}

/** The bottom of the page: the big button, and the fine tempo of both decks. */
export function DjBar({ open }: { open: Open }) {
  const mode = useDjPart((s) => s.mode);
  const phase = useDjPart((s) => s.lesson.phase);
  const busy = useDjPart((s) => s.setting);
  const running = useDjPart((s) => s.watching !== null || DECKS.some((d) => s.decks[d].playing));
  const label = busy ? "Loading" : mode === "ear" ? "Hear again" : mode === "learn" ? (phase === "play" ? "Stop" : phase === "done" ? "Do it again" : "Start") : running ? "Stop" : mode === "build" ? "Play the first change" : "Show me";
  return (
    <footer className="transport drum-bar dj-bar">
      <button type="button" className="btn main go" onClick={() => mainButton()}>{label}<kbd>Space</kbd></button>
      <Speed d={1} />
      <Speed d={2} />
      <InfoButton about="How to match two tempos" page="match" open={open} />
    </footer>
  );
}
function mainButton() {
  const s = dj.get();
  if (s.mode === "build" && !s.setting && s.watching === null && !DECKS.some((d) => s.decks[d].playing)) void dj.join(0, true);
  else dj.toggle();
}

// The keyboard --------------------------------------------------------------------------------

const LEFT: Partial<Record<string, () => void>> = { a: () => dj.cueDown(1), s: () => dj.play(1), d: () => dj.sync(1), f: () => dj.toggleLoop(1), r: () => dj.killBass(1), t: () => dj.toggleEcho(1), b: () => dj.spinBack(1) };
const RIGHT: Partial<Record<string, () => void>> = { j: () => dj.cueDown(2), k: () => dj.play(2), l: () => dj.sync(2), ";": () => dj.toggleLoop(2), u: () => dj.killBass(2), y: () => dj.toggleEcho(2) };
const PUSH: Partial<Record<string, [DeckId, number]>> = { z: [1, -0.03], x: [1, 0.03], n: [2, -0.03], m: [2, 0.03] };
const PAD_KEYS: Partial<Record<string, [DeckId, number]>> = { Digit1: [1, 0], Digit2: [1, 1], Digit3: [1, 2], Digit4: [1, 3], Digit7: [2, 0], Digit8: [2, 1], Digit9: [2, 2], Digit0: [2, 3] };

/** Keys of the DJ page. Returns whether the key was used. */
export function djKey(e: KeyboardEvent, open: Open): boolean {
  const key = e.key === ":" ? ";" : e.key.toLowerCase();
  const { mode, decks } = dj.get();
  const hands = LEFT[key] ?? RIGHT[key];
  const pad = PAD_KEYS[e.code];
  const push = PUSH[key];
  // In a listening test the hands stay off the console.
  if (mode === "ear" && (hands || pad || push || key === "g" || key === "h")) return true;
  if (hands) { if (!e.repeat) hands(); return true; }
  if (pad) { if (!e.repeat) dj.pad(pad[0], PADS[pad[1]], e.shiftKey); return true; }
  if (push) { if (!e.repeat) dj.nudge(...push); return true; }
  if (key === "g") dj.setCross(e.shiftKey ? 0.5 : 0);
  else if (key === "h") dj.setCross(e.shiftKey ? 0.5 : 1);
  else if ((key === "arrowup" || key === "arrowdown") && mode !== "ear") { const d: DeckId = e.shiftKey ? 1 : 2; dj.setControl(d, "fader", decks[d].levels.fader + (key === "arrowup" ? 0.05 : -0.05)); }
  else if (e.repeat && !key.startsWith("arrow")) return false;
  else if (key === " ") mainButton();
  else if (key === "arrowright" && mode !== "ear") dj.next(1);
  else if (key === "arrowleft" && mode !== "ear") dj.next(-1);
  else if (key === "i") open(mode === "ear" ? "keys" : "move");
  else if (key === "escape") dj.stop();
  else return false;
  return true;
}
/** Letting go matters for the keys that are held: Cue, and the pushes on the rim. */
export function djKeyUp(e: KeyboardEvent) {
  const key = e.key.toLowerCase();
  if (key === "a") dj.cueUp(1);
  if (key === "j") dj.cueUp(2);
  const push = PUSH[key];
  if (push) dj.nudge(push[0], 0);
}
