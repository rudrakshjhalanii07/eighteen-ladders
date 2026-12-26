"use client";

import { useEffect, useRef, type RefObject } from "react";
import { BEATS, BEAT_FAMILIES, beatById } from "@/lib/beats";
import { BEAT_LESSONS } from "@/lib/beat-lessons";
import { DRUMS, FILLS, LANES, PARTS, countsOf, describe, distance, hitAt, kindOf, lanesOf, stepsIn, type Lane, type Meter, type Pattern } from "@/lib/drums";
import { machine, stagePattern, useDrums, useStep } from "@/lib/drum-machine";
import type { Rect } from "@/lib/page";
import type { Stage } from "@/lib/stage";
import BeatGrid, { spoken } from "./BeatGrid";
import { LiveWheel, StillWheel } from "./BeatWheel";
import { Choice, Fader } from "./controls";
import type { DrumGuidePage } from "./DrumGuide";

/** What the drums page can open over itself: the lesson of a beat, or a page of the guide. */
export type DrumLearning = "beat" | DrumGuidePage;
type Open = (about: DrumLearning) => void;

function InfoButton({ about, page, open }: { about: string; page: DrumLearning; open: Open }) {
  return <button type="button" className="learn" aria-label={about} aria-haspopup="dialog" title={about} onClick={() => open(page)}>i</button>;
}

/** One mark for each step: coloured for the snare, bright for the kick, small for everything lighter. */
function BeatPrint({ pattern, meter }: { pattern: Pattern; meter: Meter }) {
  const total = stepsIn(meter);
  return (
    <span className="print" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }}>
      {Array.from({ length: total }, (_, i) => {
        const has = (lanes: Lane[]) => lanes.some((l) => { const h = hitAt(pattern, l, i); return h && h !== "g"; });
        return <i key={i} data-kind={has(["snare", "rim"]) ? "signature" : has(["kick", "tom3"]) ? "home" : LANES.some((l) => hitAt(pattern, l, i)) ? "time" : undefined} />;
      })}
    </span>
  );
}

const secretOf = (s: ReturnType<typeof useDrums>) => s.mode === "ear" && !!s.quiz && !s.quiz.guess;

/** The top of the page: the bar as a wheel, and every beat there is. */
export function DrumMatrix({ open }: { open: Open }) {
  const s = useDrums();
  const secret = secretOf(s);
  const beat = beatById(s.beatId);
  const own = s.mode === "build";
  const shown = own ? s.own.pattern : s.mode === "learn" ? stagePattern(s.beatId, s.lesson.stage) : beat.pattern;
  const meter = own ? s.own : secret ? beatById("rock") : beat;
  const active = own ? s.own.from : s.beatId;
  // Following the steps would show how long the hidden bar is.
  const Wheel = secret ? StillWheel : LiveWheel;
  return (
    <section className="matrix" aria-label="Beat">
      <div className="dial-box">
        <Wheel pattern={shown} meter={meter} secret={secret} center={secret ? "?" : `${meter.groups.length}`} hint={secret ? undefined : `beats of ${meter.groups.every((g) => g === meter.groups[0]) ? meter.groups[0] : meter.groups.map((g) => g / 2).join("+")}`} label={secret ? "A hidden beat" : `The bar as a circle. ${spoken(shown, meter, lanesOf(shown))}`} />
        <button type="button" className="learn" aria-label={secret ? "Theory" : `Theory of the ${beat.name} beat`} aria-haspopup="dialog" title="Where this beat comes from and how it is built (I key)" disabled={secret} onClick={() => open("beat")}>i</button>
      </div>
      <div className="scales">
        <div className="step" role="group" aria-label="Step through beats">
          <button type="button" aria-label="Previous beat" title="Previous beat (left arrow key)" disabled={secret} onClick={() => machine.next(-1)}>←</button>
          <button type="button" aria-label="Next beat" title="Next beat (right arrow key)" disabled={secret} onClick={() => machine.next(1)}>→</button>
        </div>
        {BEAT_FAMILIES.map((f) => {
          const members = BEATS.filter((b) => b.family === f.id);
          return (
            <div className="family" key={f.id} style={{ gridColumn: `span ${members.length}` }} role="group" aria-label={f.name}>
              <h2>{f.name}</h2>
              {members.map((b) => (
                <button key={b.id} type="button" aria-pressed={!secret && b.id === active} disabled={secret && !s.quiz?.options.includes(b.id)} data-option={secret || undefined} title={s.learned[b.id] ? `Learned at ${s.learned[b.id]} bpm` : undefined} onClick={() => machine.pick(b.id)}>
                  <span className="beat-name">{b.name}{s.learned[b.id] && <svg viewBox="0 0 12 10" aria-label="learned"><path d="M1.5 5.2l3 3 6-6.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>
                  <BeatPrint pattern={b.pattern} meter={b} />
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** The words above the kit. */
function useWords() {
  const s = useDrums();
  const beat = beatById(s.beatId);
  const { lesson, quiz } = s;
  if (s.mode === "learn") {
    const { build, tip } = BEAT_LESSONS[s.beatId];
    const stage = build[lesson.stage];
    const { last } = lesson;
    const lean = !last || Math.abs(last.lean) < 0.018 ? "" : last.lean < 0 ? " You are a little ahead of the beat." : " You are a little behind the beat.";
    const score = last ? `${last.hits} of ${last.total} hits${last.extra ? `, ${last.extra} extra` : ""}.${lean}` : "";
    if (lesson.phase === "done") return { title: `You can play ${beat.name.toLowerCase()}`, text: `That was the whole beat at ${s.bpm} bpm. ${s.bpm < beat.bpm ? `Its usual speed is ${beat.bpm}, so raise the tempo and go again.` : tip}` };
    if (lesson.phase === "listen") return { title: "Listen", text: `${stage.title}. ${stage.text} Your turn comes after this bar.` };
    if (lesson.phase === "play") return { title: "Your turn", text: score ? `${score} ${lesson.clean ? "Clean. Once more like that." : "Two clean bars in a row bring in the next drum."}` : "Play along on the lit rows. The app plays softly underneath." };
    return { title: stage.title, text: `${stage.text} Press Start: you hear one bar, then you play it back.` };
  }
  if (s.mode === "build") {
    const total = stepsIn(s.own);
    const said = describe(s.own.pattern, s.own).join(" ");
    const near = lanesOf(s.own.pattern).length ? BEATS.filter((b) => b.groups.join() === s.own.groups.join() && b.quarter === s.own.quarter).map((b) => ({ b, far: distance(b.pattern, s.own.pattern, total) })).sort((a, b) => a.far - b.far)[0] : undefined;
    return { title: near?.far === 0 ? `Your beat: ${near.b.name.toLowerCase()}` : "Your beat", text: `${said}${near && near.far > 0 ? ` Closest to ${near.b.name.toLowerCase()}, ${near.far} ${near.far === 1 ? "step" : "steps"} away.` : ""}` };
  }
  if (s.mode === "ear" && quiz) {
    if (!quiz.guess) return { title: "Which beat is this?", text: "Choose one of the four lit beats above. Find the snare first, then listen to what the kick does around it." };
    return { title: beatById(quiz.answer).name, text: `${quiz.guess === quiz.answer ? "Correct." : `Not ${beatById(quiz.guess).name.toLowerCase()}.`} ${beatById(quiz.answer).about}` };
  }
  return { title: beat.name, text: s.told ?? beat.about };
}

function Pads({ rects, lit }: { rects: Rect[]; lit: Set<Lane> }) {
  return rects.map((r, i) => {
    const lane = LANES[i];
    const { name, keys } = DRUMS[lane];
    const hit = (vel: number) => machine.hit(lane, vel);
    return (
      <button
        key={lane} type="button" className="pad" data-lane={lane} data-kind={kindOf(lane)} data-lit={lit.has(lane) || undefined} style={r}
        aria-label={name}
        // Nearer the middle is louder, as on a real drum.
        onPointerDown={(e) => { const b = e.currentTarget.getBoundingClientRect(); const far = Math.hypot((e.clientX - b.x) / b.width - 0.5, (e.clientY - b.y) / b.height - 0.5) * 2; e.currentTarget.releasePointerCapture(e.pointerId); hit(0.95 - Math.min(1, far) * 0.4); }}
        onClick={(e) => { if (e.detail === 0) hit(0.85); }}
      >
        <b>{name}</b><kbd>{keys[0].toUpperCase()}</kbd>
      </button>
    );
  });
}

/** The kit itself, with its words above and the beat written out beside it. */
export function DrumDeck({ rects, stage, ready, active, open }: { rects: Rect[]; stage: RefObject<Stage | null>; ready: boolean; active: boolean; open: Open }) {
  const s = useDrums();
  const { title, text } = useWords();
  const space = useRef<HTMLDivElement>(null);
  const secret = secretOf(s);
  const beat = beatById(s.mode === "ear" && s.quiz ? s.quiz.answer : s.beatId);
  const own = s.mode === "build";
  const meter: Meter = own ? s.own : beat;
  const pattern = own ? s.own.pattern : s.mode === "learn" ? stagePattern(s.beatId, s.lesson.stage) : beat.pattern;
  const lanes = own ? [...LANES] : lanesOf(beat.pattern);
  const lit = secret ? [] : lanesOf(pattern);
  const shown = lit.join();

  useEffect(() => {
    if (!ready) return;
    machine.restore();
    machine.onStrike = (lane, vel, byPlayer) => stage.current?.strikeDrum(lane, vel, byPlayer);
    return () => { machine.onStrike = undefined; };
  }, [ready, stage]);
  useEffect(() => {
    if (ready) stage.current?.setLanes(shown ? (shown.split(",") as Lane[]) : [...LANES]);
  }, [shown, ready, stage]);
  useEffect(() => {
    if (ready) stage.current?.setKit(s.kit);
  }, [s.kit, ready, stage]);
  useEffect(() => machine.subscribeStep(() => stage.current?.setStep(machine.getStep())), [stage]);
  useEffect(() => {
    const box = space.current;
    if (!ready || !box) return;
    const watch = new ResizeObserver(() => stage.current?.setKitFrame({ left: box.offsetLeft, top: box.offsetTop, width: box.offsetWidth, height: box.offsetHeight }));
    watch.observe(box);
    // The words above can grow by a line, which moves the space without resizing it on every screen.
    if (box.parentElement?.previousElementSibling) watch.observe(box.parentElement.previousElementSibling);
    return () => watch.disconnect();
  }, [ready, stage]);
  useEffect(() => {
    if (!s.told) return;
    const timer = setTimeout(() => machine.quietTold(), 8000);
    return () => clearTimeout(timer);
  }, [s.told]);

  const stages = BEAT_LESSONS[s.beatId].build;
  const { lesson } = s;
  return (
    <div className="keys kit" data-kit={s.kit} inert={!active} role="group" aria-label="Drum kit">
      <div className="drum-info">
        <div className="say"><h1>{title}</h1><p aria-live={s.rolling && s.mode === "learn" ? "off" : "polite"}>{text}</p></div>
        <div className="tools">
          {s.mode === "play" && <div className="cells side">
            <button type="button" className="btn" onClick={() => machine.go("learn")}>Learn this beat</button>
            {s.previousId !== s.beatId && <button type="button" className="btn" onClick={() => machine.pick(s.previousId)}>Swap to {beatById(s.previousId).name.toLowerCase()} <kbd>X</kbd></button>}
          </div>}
          {s.mode === "learn" && lesson.phase === "done" && <div className="cells side">
            <button type="button" className="btn main" onClick={() => machine.next(1)}>Next beat</button>
            <button type="button" className="btn" onClick={() => open("beat")}>Its theory <kbd>I</kbd></button>
          </div>}
          {own && <div className="cells side">
            <button type="button" className="btn" data-recording={s.recording || undefined} aria-pressed={s.recording} onClick={() => machine.record()}><i className="dot" />{s.recording ? "Recording" : "Record"}</button>
            <button type="button" className="btn" onClick={() => machine.clear()}>Clear</button>
          </div>}
          {s.mode === "ear" && s.quiz && <div className="cells side">
            {s.quiz.streak > 1 && <span className="streak">{s.quiz.streak} in a row</span>}
            {s.quiz.guess && <button type="button" className="btn main" onClick={() => machine.ask()}>Next beat</button>}
            <button type="button" className="btn" onClick={() => machine.start()}>Hear again</button>
          </div>}
          <InfoButton about="The kit, counting, feel and fills" page="kit" open={open} />
        </div>
      </div>
      <div className="drum-body">
        <div className="kit-space" ref={space} />
        <div className="drum-side">
          {s.mode === "learn" && (
            <ol className="stages" aria-label="Stages of this lesson">
              {stages.map((x, i) => (
                <li key={x.title}><button type="button" aria-current={i === lesson.stage ? "step" : undefined} data-done={i < lesson.stage || lesson.phase === "done" || undefined} onClick={() => machine.setStage(i)}>{x.title}</button></li>
              ))}
            </ol>
          )}
          {secret
            ? <p className="grid-secret">The grid is hidden until you choose. The kit still works if you want to try something out.</p>
            : <BeatGrid meter={meter} pattern={pattern} lanes={lanes} marks={s.mode === "learn" ? lesson.marks : undefined} yours={s.muted} onLane={(l) => machine.hit(l)} onCell={own ? (l, i) => machine.cycle(l, i) : undefined} />}
          {s.mode === "learn" && <p className="grid-note"><span data-mark="good">On time</span><span data-mark="early">Early</span><span data-mark="late">Late</span><span className="clean" role="img" aria-label={`${lesson.clean} of 2 clean bars`}>{[0, 1].map((i) => <i key={i} data-on={i < lesson.clean || lesson.phase === "done" || undefined} />)} clean bars</span></p>}
          {own && <p className="grid-note"><span data-size="x">Hit</span><span data-size="X">Accent</span><span data-size="g">Ghost note</span><span>Click a step to go through them</span></p>}
          {!own && s.mode !== "learn" && !secret && <p className="grid-note">{PARTS.map((p) => <span key={p.id} data-kind={p.kind}>{p.name} <small>{p.about}</small></span>)}</p>}
        </div>
      </div>
      {active && <Pads rects={rects} lit={new Set(secret ? LANES : lit)} />}
    </div>
  );
}

function Beats() {
  const s = useDrums();
  const step = useStep();
  const meter = s.mode === "build" ? s.own : beatById(s.mode === "ear" && s.quiz ? s.quiz.answer : s.beatId);
  const beat = step < 0 ? -1 : countsOf(meter)[step]?.beat;
  return <span className="beats" aria-hidden="true">{meter.groups.map((_, i) => <i key={i} data-on={i === beat || undefined} />)}</span>;
}

/** The bottom of the page: start and stop, speed and feel, who plays what, and fills. */
export function DrumBar({ open }: { open: Open }) {
  const s = useDrums();
  const beat = beatById(s.beatId);
  const straight = (s.mode === "build" ? s.own : beat).quarter === 4;
  const testing = s.mode === "learn" || secretOf(s);
  return (
    <footer className="transport drum-bar">
      <button type="button" className="btn main go" onClick={() => machine.toggle()}>
        <Beats />{s.rolling ? "Stop" : s.mode === "learn" ? "Start" : "Play beat"}<kbd>Space</kbd>
      </button>
      <div className="explained tempo-bar">
        <div className="cells tempo" role="group" aria-label="Tempo">
          <button type="button" aria-label="Slower" onClick={() => machine.setBpm(s.bpm - 4)}>−</button>
          <Fader label="Beats per minute" text={`${s.bpm} bpm`} min={40} max={200} value={s.bpm} onChange={(v) => machine.setBpm(v)} />
          <button type="button" aria-label="Faster" onClick={() => machine.setBpm(s.bpm + 4)}>+</button>
        </div>
      </div>
      <div className="explained swing-bar">
        {straight ? <Fader label="Swing" text={s.swing < 0.505 ? "No swing" : `Swing ${Math.round(s.swing * 100)}`} min={50} max={70} value={Math.round(s.swing * 100)} onChange={(v) => machine.setSwing(v / 100)} /> : <span className="swing-none">In threes</span>}
        <InfoButton about="What swing, accents and ghost notes do" page="feel" open={open} />
      </div>
      <div className="cells parts" role="group" aria-label="What the app plays">
        {PARTS.map((p) => {
          const on = !s.muted.includes(p.id);
          return <button key={p.id} type="button" data-kind={p.kind} aria-pressed={on} title={on ? `The app plays the ${p.name.toLowerCase()}. Press to play it yourself.` : `You play the ${p.name.toLowerCase()}. Press to give it back.`} onClick={() => machine.toggleMute(p.id)}>{p.name}<small>{on ? "app" : "you"}</small></button>;
        })}
      </div>
      <div className="explained fill-bar">
        <div className="cells" role="group" aria-label="Fill">
          <button type="button" disabled={testing} data-now={s.fillSoon || undefined} onClick={() => machine.playFill()}>Fill <kbd>Enter</kbd></button>
          <button type="button" disabled={testing} aria-pressed={s.autoFill} onClick={() => machine.toggleAutoFill()}>Every 4 bars</button>
        </div>
        <Choice label="Kind of fill" className="fills" options={FILLS.map((f) => ({ id: f.id, name: f.short }))} value={s.fill} onChange={(id) => machine.setFill(id)} />
        <InfoButton about="What a fill is" page="fills" open={open} />
      </div>
    </footer>
  );
}

/** Keys of the drums page. Returns whether the key was used. */
export function drumKey(e: KeyboardEvent, open: Open): boolean {
  const key = e.key === ":" ? ";" : e.key.toLowerCase();
  const s = machine.get();
  const lane = LANES.find((l) => DRUMS[l].keys.includes(key));
  if (lane) { if (!e.repeat) machine.hit(lane, e.shiftKey ? 0.3 : 0.85); return true; }
  if (e.repeat && !key.startsWith("arrow")) return false;
  const onControl = e.target instanceof Element && !!e.target.closest("button, [role=button]");
  if (key === " ") machine.toggle();
  else if (key === "arrowright" && !secretOf(s)) machine.next(1);
  else if (key === "arrowleft" && !secretOf(s)) machine.next(-1);
  else if (key === "arrowup") machine.setBpm(s.bpm + 4);
  else if (key === "arrowdown") machine.setBpm(s.bpm - 4);
  else if (key === "enter" && !onControl && s.mode !== "learn" && !secretOf(s)) machine.playFill();
  else if (key === "x" && s.mode === "play") machine.pick(s.previousId);
  else if (key === "i" && !secretOf(s)) open("beat");
  else if (key === "escape") machine.stop();
  else return false;
  return true;
}
