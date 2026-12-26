"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { Rect } from "@/lib/page";
import type { Stage } from "@/lib/stage";
import {
  HANDS, PALETTE, STROKE, STROKES, TIHAIS, describeCycle, faster, groupsOf, kindOfStroke, readTheka, sayWord, spokenCycle, strokeOfKey, strokesOf, type Cell, type Stroke,
} from "@/lib/tabla";
import { canQuadruple, ownCycle, tabla, useAt, useTabla, type Laya } from "@/lib/tabla-machine";
import { tuningOf } from "@/lib/tabla-sounds";
import { TAAL_LESSONS } from "@/lib/taal-lessons";
import { TAALS, TAAL_FAMILIES, taalById, type Taal } from "@/lib/taals";
import { Choice, Fader } from "./controls";
import type { TablaGuidePage } from "./TablaGuide";
import { LiveSheet, SheetKey } from "./TaalSheet";
import TaalWheel, { LiveTaalWheel } from "./TaalWheel";

/** What the tabla page can open over itself: the lesson of a taal, or a page of the guide. */
export type TablaLearning = "taal" | TablaGuidePage;
type Open = (about: TablaLearning) => void;
type State = ReturnType<typeof useTabla>;

function InfoButton({ about, page, open }: { about: string; page: TablaLearning; open: Open }) {
  return <button type="button" className="learn" aria-label={about} aria-haspopup="dialog" title={about} onClick={() => open(page)}>i</button>;
}

/** One mark for each count: tall with bass, middling without, small for a rest. A gap opens where a section begins. */
function TaalPrint({ taal }: { taal: Taal }) {
  return (
    <span className="print taal-print" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${readTheka(taal.theka).length}, 1fr)` }}>
      {readTheka(taal.theka).map((c, i) => {
        const strokes = c.parts.flatMap((p) => strokesOf(p.bol));
        return <i key={i} data-first={(c.first && i > 0) || undefined} data-kind={strokes.includes("ge") ? "home" : strokes.length ? "signature" : undefined} />;
      })}
    </span>
  );
}

const secretOf = (s: State) => s.mode === "ear" && !!s.quiz && !s.quiz.guess;
/** The cycle on show, without giving away the answer of the quiz. */
const cycleOf = (s: State) => (s.mode === "build" ? ownCycle(s.own) : taalById(s.taalId));
/** A ring with no sections, for the quiz. */
const BLANK: Cell[] = Array.from({ length: 12 }, (_, i) => ({ group: 0, first: i === 0, parts: [{ bol: null, at: i, len: 1 }] }));

/** The top of the page: the cycle as a wheel, and every taal there is. */
export function TablaMatrix({ open }: { open: Open }) {
  const s = useTabla();
  const secret = secretOf(s);
  const taal = taalById(s.taalId);
  const cycle = cycleOf(s);
  const cells = readTheka(cycle.theka);
  const active = s.mode === "build" ? s.own.from : s.taalId;
  return (
    <section className="matrix" aria-label="Taal">
      <div className="dial-box">
        {secret
          // Following the counts would show how long the hidden cycle is.
          ? <TaalWheel cells={BLANK} claps={[]} at={-1} secret center="?" label="A hidden taal" />
          : <LiveTaalWheel cells={cells} claps={cycle.claps} center={`${cells.length}`} hint={groupsOf(cells).join("+")} label={`The cycle as a circle of ${cells.length} counts. ${spokenCycle(cells)}`} />}
        <button type="button" className="learn" aria-label={secret ? "Theory" : `Theory of ${taal.name}`} aria-haspopup="dialog" title="Where this taal comes from and how it is built (I key)" disabled={secret} onClick={() => open("taal")}>i</button>
      </div>
      <div className="scales">
        <div className="step" role="group" aria-label="Step through taals">
          <button type="button" aria-label="Previous taal" title="Previous taal (left arrow key)" disabled={secret} onClick={() => tabla.next(-1)}>←</button>
          <button type="button" aria-label="Next taal" title="Next taal (right arrow key)" disabled={secret} onClick={() => tabla.next(1)}>→</button>
        </div>
        {TAAL_FAMILIES.map((f) => {
          const members = TAALS.filter((t) => t.family === f.id);
          return (
            <div className="family" key={f.id} style={{ gridColumn: `span ${members.length}` }} role="group" aria-label={f.name}>
              <h2>{f.name}</h2>
              {members.map((t) => (
                <button key={t.id} type="button" aria-pressed={!secret && t.id === active} disabled={secret && !s.quiz?.options.includes(t.id)} data-option={secret || undefined} title={s.learned[t.id] ? `Learned at ${s.learned[t.id]} bpm` : undefined} onClick={() => tabla.pick(t.id)}>
                  <span className="beat-name">{t.name}{s.learned[t.id] ? <svg viewBox="0 0 12 10" aria-label="learned"><path d="M1.5 5.2l3 3 6-6.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> : <small>{readTheka(t.theka).length}</small>}</span>
                  <TaalPrint taal={t} />
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** The words above the drums. */
function wordsFor(s: State) {
  const taal = taalById(s.taalId);
  const { lesson, quiz } = s;
  if (s.mode === "learn") {
    const { build, tip } = TAAL_LESSONS[s.taalId];
    const stage = build[lesson.stage];
    const { last } = lesson;
    const lean = !last || Math.abs(last.lean) < 0.02 ? "" : last.lean < 0 ? " You are a little ahead of the count." : " You are a little behind the count.";
    const score = last ? `${last.hits} of ${last.total} strokes${last.extra ? `, ${last.extra} extra` : ""}.${lean}` : "";
    if (lesson.phase === "done") return { title: `You can play ${taal.name}`, text: `That was the whole cycle at ${s.bpm} bpm. ${s.bpm < taal.bpm ? `Its usual speed here is ${taal.bpm}, so raise the tempo and go again.` : tip}` };
    if (lesson.phase === "listen") return { title: "Listen", text: `${stage.title}. ${stage.text} Your turn comes after this round.` };
    if (lesson.phase === "play") return { title: "Your turn", text: score ? `${score} ${lesson.clean ? "Clean. Once more like that." : "Two clean rounds in a row bring in the next piece."}` : "Play the bright syllables. For Dha and Dhin, strike both drums at once." };
    return { title: stage.title, text: `${stage.text} Press Start: you hear one round, then you play it back.` };
  }
  if (s.mode === "build") {
    const from = taalById(s.own.from);
    const cycle = ownCycle(s.own);
    const changed = readTheka(from.theka).filter((c, i) => c.parts.map((p) => p.bol ?? "-").join(".") !== s.own.words[i]).length;
    return { title: changed ? `Your ${from.name}` : from.name, text: `${changed ? `${changed} ${changed === 1 ? "count differs" : "counts differ"} from the usual one. ` : "Choose a syllable below, then place it on a count. "}${describeCycle(readTheka(cycle.theka), cycle.claps).join(" ")}` };
  }
  if (s.mode === "ear" && quiz) {
    if (!quiz.guess) return { title: "Which taal is this?", text: "Choose one of the four lit taals above. Count from one heavy Dha to the next time it comes round, and listen for where the bass goes away." };
    return { title: taalById(quiz.answer).name, text: `${quiz.guess === quiz.answer ? "Correct." : `Not ${taalById(quiz.guess).name}.`} ${taalById(quiz.answer).about}` };
  }
  return { title: taal.name, text: s.told ?? taal.about };
}

/** The places on the two heads. Each is a button over its part of the skin. */
function Zones({ rects, lit }: { rects: Rect[]; lit: Set<Stroke> }) {
  const press = useRef<{ y: number; bend?: (octaves: number) => void } | null>(null);
  return rects.map((r, i) => {
    const stroke = STROKES[i];
    const { name, keys } = STROKE[stroke];
    return (
      <button
        key={stroke} type="button" className="zone" data-stroke={stroke} data-kind={kindOfStroke(stroke)} data-lit={lit.has(stroke) || undefined} style={r}
        aria-label={name} title={stroke === "ge" ? "Ge. Hold and slide up or down to bend the note" : undefined}
        onPointerDown={(e) => {
          const bend = tabla.hit(stroke, 0.88);
          if (stroke === "ge") press.current = { y: e.clientY, bend };
          else e.currentTarget.releasePointerCapture(e.pointerId);
        }}
        // Sliding the wrist forward tightens the skin, and the note climbs.
        onPointerMove={(e) => { if (stroke === "ge" && e.buttons && press.current) press.current.bend?.(Math.max(-0.35, Math.min(0.75, (press.current.y - e.clientY) / 110))); }}
        onPointerUp={() => { press.current = null; }}
        onPointerCancel={() => { press.current = null; }}
        onClick={(e) => { if (e.detail === 0) tabla.hit(stroke, 0.88); }}
      >
        <span><b>{name}</b><kbd>{keys[0].toUpperCase()}</kbd></span>
      </button>
    );
  });
}

/** The drums themselves, with their words above and the cycle written out beside them. */
export function TablaDeck({ rects, stage, ready, active, open }: { rects: Rect[]; stage: RefObject<Stage | null>; ready: boolean; active: boolean; open: Open }) {
  const s = useTabla();
  const { title, text } = wordsFor(s);
  const space = useRef<HTMLDivElement>(null);
  const secret = secretOf(s);
  const own = s.mode === "build";
  const learning = s.mode === "learn";
  const taal = taalById(s.taalId);
  const cycle = cycleOf(s);
  const ending = s.ending && s.ending !== "soon" ? s.ending : null;
  const plain = readTheka(cycle.theka);
  const cells = ending?.cells ?? (learning || s.mode === "ear" || (s.laya === 4 && !canQuadruple(plain)) ? plain : faster(plain, s.laya));
  const { build } = TAAL_LESSONS[s.taalId];
  const { lesson } = s;
  const show = learning ? build[lesson.stage].show : undefined;
  const lit = new Set<Stroke>(secret || own ? STROKES : plain.filter((c) => show?.parts === undefined || c.group < show.parts).flatMap((c) => c.parts.flatMap((p) => strokesOf(p.bol))).filter((x) => !show?.hand || STROKE[x].hand === show.hand));

  useEffect(() => {
    if (!ready) return;
    tabla.restore();
    tabla.onStrike = (stroke, vel, byPlayer) => stage.current?.strikeTabla(stroke, vel, byPlayer);
    return () => { tabla.onStrike = undefined; };
  }, [ready, stage]);
  useEffect(() => {
    if (ready) stage.current?.setTablaSize(tuningOf(s.tuning).size);
  }, [s.tuning, ready, stage]);
  useEffect(() => {
    const box = space.current;
    if (!ready || !box) return;
    const watch = new ResizeObserver(() => stage.current?.setTablaFrame({ left: box.offsetLeft, top: box.offsetTop, width: box.offsetWidth, height: box.offsetHeight }));
    watch.observe(box);
    if (box.parentElement?.previousElementSibling) watch.observe(box.parentElement.previousElementSibling);
    return () => watch.disconnect();
  }, [ready, stage]);
  useEffect(() => {
    if (!s.told) return;
    const timer = setTimeout(() => tabla.quietTold(), 8000);
    return () => clearTimeout(timer);
  }, [s.told]);

  return (
    <div className="keys kit tabla" inert={!active} role="group" aria-label="Tabla">
      <div className="drum-info">
        <div className="say"><h1>{title}</h1><p aria-live={s.rolling && learning ? "off" : "polite"}>{text}</p></div>
        <div className="tools">
          {s.mode === "play" && <div className="cells side">
            <button type="button" className="btn" onClick={() => tabla.go("learn")}>Learn this taal</button>
            {s.previousId !== s.taalId && <button type="button" className="btn" onClick={() => tabla.pick(s.previousId)}>Swap to {taalById(s.previousId).name} <kbd>X</kbd></button>}
          </div>}
          {learning && lesson.phase === "done" && <div className="cells side">
            <button type="button" className="btn main" onClick={() => tabla.next(1)}>Next taal</button>
            <button type="button" className="btn" onClick={() => open("taal")}>Its theory <kbd>I</kbd></button>
          </div>}
          {own && <div className="cells side">
            <button type="button" className="btn" data-recording={s.recording || undefined} aria-pressed={s.recording} onClick={() => tabla.record()}><i className="dot" />{s.recording ? "Recording" : "Record"}</button>
            <button type="button" className="btn" title="Back to the usual syllables of this taal" onClick={() => tabla.reset()}>Reset</button>
            <button type="button" className="btn" onClick={() => tabla.clear()}>Clear</button>
          </div>}
          {s.mode === "ear" && s.quiz && <div className="cells side">
            {s.quiz.streak > 1 && <span className="streak">{s.quiz.streak} in a row</span>}
            {s.quiz.guess && <button type="button" className="btn main" onClick={() => tabla.ask()}>Next taal</button>}
            <button type="button" className="btn" onClick={() => tabla.start()}>Hear again</button>
          </div>}
          <InfoButton about="The two drums, and how they are spoken" page="drums" open={open} />
        </div>
      </div>
      <div className="drum-body">
        <div className="kit-space" ref={space} />
        <div className="drum-side">
          {learning && (
            <ol className="stages" aria-label="Stages of this lesson">
              {build.map((x, i) => (
                <li key={x.title}><button type="button" aria-current={i === lesson.stage ? "step" : undefined} data-done={i < lesson.stage || lesson.phase === "done" || undefined} onClick={() => tabla.setStage(i)}>{x.title}</button></li>
              ))}
            </ol>
          )}
          {secret
            ? <p className="grid-secret">The syllables are hidden until you choose. The drums still work if you want to try something out.</p>
            : <LiveSheet cells={cells} claps={cycle.claps} show={show} marks={learning ? lesson.marks : undefined} yours={s.mode === "play" ? s.muted : undefined} from={ending?.from} verb={own ? `Place ${sayWord(s.word)} on` : "Hear"} onCell={own ? (i) => tabla.place(i) : (_, c) => tabla.say(c)} />}
          {learning && <p className="grid-note"><span data-mark="good">On time</span><span data-mark="early">Early</span><span data-mark="late">Late</span><span className="clean" role="img" aria-label={`${lesson.clean} of 2 clean rounds`}>{[0, 1].map((i) => <i key={i} data-on={i < lesson.clean || lesson.phase === "done" || undefined} />)} clean rounds</span></p>}
          {own && <div className="cells palette" role="group" aria-label="Syllable to place">{PALETTE.map((w) => <button key={w} type="button" aria-pressed={s.word === w} onClick={() => tabla.setWord(w)}>{sayWord(w)}</button>)}</div>}
          {!own && !learning && !secret && <SheetKey claps={cycle.claps} />}
        </div>
      </div>
      {active && <Zones rects={rects} lit={lit} />}
      <span className="sr-only">{secret ? "" : `${taal.name}. ${spokenCycle(plain)}`}</span>
    </div>
  );
}

function Counts() {
  const s = useTabla();
  const at = useAt();
  // The hidden taal must not be given away by its sections.
  const groups = secretOf(s) ? [1, 1, 1, 1] : groupsOf(readTheka(cycleOf(s).theka));
  let end = 0;
  const now = secretOf(s) || at < 0 ? -1 : groups.findIndex((g) => at < (end += g));
  return <span className="beats" aria-hidden="true">{groups.map((_, i) => <i key={i} data-on={i === now || undefined} />)}</span>;
}

/** The bottom of the page: start and stop, speed, who plays which hand, what helps you count, and the tihai. */
export function TablaBar({ open }: { open: Open }) {
  const s = useTabla();
  const testing = s.mode === "learn" || secretOf(s);
  const fixed = s.mode === "learn" || s.mode === "ear";
  const four = canQuadruple(readTheka(cycleOf(s).theka));
  return (
    // A button clicked with the mouse gives up the keyboard, or the next Enter would press it again instead of playing a tihai.
    <footer className="transport drum-bar tabla-bar" onClick={(e) => { if (e.detail && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur(); }}>
      <button type="button" className="btn main go" onClick={() => tabla.toggle()}>
        <Counts />{s.rolling ? "Stop" : s.mode === "learn" ? "Start" : "Play taal"}<kbd>Space</kbd>
      </button>
      <div className="explained tempo-bar">
        <div className="cells tempo" role="group" aria-label="Tempo">
          <button type="button" aria-label="Slower" onClick={() => tabla.setBpm(s.bpm - 4)}>−</button>
          <Fader label="Counts per minute" text={`${s.bpm} bpm`} min={40} max={240} value={s.bpm} onChange={(v) => tabla.setBpm(v)} />
          <button type="button" aria-label="Faster" onClick={() => tabla.setBpm(s.bpm + 4)}>+</button>
        </div>
      </div>
      <div className="explained laya-bar">
        <div className="cells" role="group" aria-label="How often the taal is said in one round">
          {([1, 2, 4] as Laya[]).map((n) => <button key={n} type="button" disabled={fixed || (n === 4 && !four)} title={n === 4 && !four ? "This taal has counts with four syllables, which can't be said four times as fast." : undefined} aria-pressed={(fixed ? 1 : s.laya) === n} onClick={() => tabla.setLaya(n)}>{n}×</button>)}
        </div>
        <InfoButton about="What double and fourfold speed mean" page="speed" open={open} />
      </div>
      <div className="cells parts" role="group" aria-label="What the app plays">
        {[...HANDS].reverse().map((h) => {
          const on = s.mode !== "play" || !s.muted.includes(h.id);
          return <button key={h.id} type="button" data-kind={h.kind} disabled={s.mode !== "play"} aria-pressed={on} title={on ? `The app plays the ${h.name.toLowerCase()}. Press to play it yourself.` : `You play the ${h.name.toLowerCase()}. Press to give it back.`} onClick={() => tabla.toggleHand(h.id)}>{h.name}<small>{on ? "app" : "you"}</small></button>;
        })}
      </div>
      <div className="explained">
        <div className="cells" role="group" aria-label="Helpers">
          <button type="button" aria-pressed={s.claps && s.mode !== "ear"} disabled={s.mode === "ear"} onClick={() => tabla.toggleClaps()}>Claps</button>
          <button type="button" aria-pressed={s.drone} onClick={() => tabla.toggleDrone()}>Drone</button>
        </div>
        <InfoButton about="How a taal is counted and clapped" page="cycle" open={open} />
      </div>
      <div className="explained fill-bar">
        <div className="cells"><button type="button" disabled={testing} data-now={!!s.ending || undefined} onClick={() => tabla.playTihai()}>Tihai <kbd>Enter</kbd></button></div>
        <Choice label="Kind of tihai" className="fills" options={TIHAIS.map((t) => ({ id: t.id, name: t.short }))} value={s.tihai} onChange={(id) => tabla.setTihai(id)} />
        <InfoButton about="What a tihai is" page="tihai" open={open} />
      </div>
    </footer>
  );
}

/** Keys of the tabla page. Returns whether the key was used. */
export function tablaKey(e: KeyboardEvent, open: Open): boolean {
  const key = e.key === ":" ? ";" : e.key.toLowerCase();
  const s = tabla.get();
  const stroke = strokeOfKey(key);
  if (stroke) { if (!e.repeat) tabla.hit(stroke, e.shiftKey ? 0.4 : 0.88); return true; }
  if (e.repeat && !key.startsWith("arrow")) return false;
  const onControl = e.target instanceof Element && !!e.target.closest("button, [role=button]");
  if (key === " ") tabla.toggle();
  else if (key === "arrowright" && !secretOf(s)) tabla.next(1);
  else if (key === "arrowleft" && !secretOf(s)) tabla.next(-1);
  else if (key === "arrowup") tabla.setBpm(s.bpm + 4);
  else if (key === "arrowdown") tabla.setBpm(s.bpm - 4);
  else if (key === "enter" && !onControl && s.mode !== "learn" && !secretOf(s)) tabla.playTihai();
  else if (key === "x" && s.mode === "play") tabla.pick(s.previousId);
  else if (key === "i" && !secretOf(s)) open("taal");
  else if (key === "escape") tabla.stop();
  else return false;
  return true;
}
