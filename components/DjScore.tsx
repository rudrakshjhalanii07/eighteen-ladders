"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { DECKS, MOVES, bandLeft, lengthOf, shotAt, wheelNumber, type Band, type Key, type Move } from "@/lib/dj";
import { dj } from "@/lib/dj-machine";

const BANDS: Band[] = ["low", "mid", "high"];
const KIND: Record<Band, string> = { low: "home", mid: "signature", high: "plain" };
const NAME: Record<Band, string> = { low: "Low", mid: "Mid", high: "High" };

/** A steady stand-in for chance, so that a picture looks the same every time. */
const chance = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/** How loud a band of dance music is at a moment: kicks on the beat, chords that breathe between them, hats on the offbeat. */
function sound(band: Band, beat: number, seed: number) {
  const since = beat - Math.floor(beat);
  const rough = chance(Math.round(beat * 16) + seed * 977);
  if (band === "low") return Math.max(Math.exp(-since * 3.4), since > 0.45 ? 0.42 * (0.6 + 0.4 * rough) : 0);
  if (band === "mid") return 0.3 + 0.24 * since + 0.46 * rough;
  const half = (beat * 2) % 1;
  return Math.max(Math.exp(-half * 4) * (since >= 0.5 ? 1 : 0.5), 0.16 + 0.2 * rough);
}

const BARS = 84;
/** A move as the two records sound in the room: deck 1 rises from the line, deck 2 hangs from it. */
const PRINTS = new Map(MOVES.map((m) => [m.id, DECKS.map((d) => Array.from({ length: BARS }, (_, i) => {
  const s = shotAt(m, d, ((i + 0.5) / BARS) * lengthOf(m));
  const heard = s.heard ? s.fader * (0.3 + 0.7 * ((bandLeft({ ...s, fader: 1 }, "low") + bandLeft({ ...s, fader: 1 }, "mid")) / 2)) : 0;
  const tall = Math.max(0.35, heard * 6 * (i % 4 ? 0.42 + 0.4 * chance(i + d * 311) : 1));
  return `M${i} 6.5v${((d === 1 ? -1 : 1) * tall).toFixed(2)}h.72V6.5z`;
}).join(""))]));
export function MovePrint({ id }: { id: string }) {
  return <svg className="dj-print" viewBox={`0 0 ${BARS} 13`} preserveAspectRatio="none" aria-hidden="true">{PRINTS.get(id)!.map((d, i) => <path key={i} d={d} data-deck={i + 1} />)}</svg>;
}

const W = 600;
const ROW = 60;
const FINE = 560;
/** The whole move written down: time runs to the right, and each deck is as thick as what is left of its lows, mids and highs. */
export function MixScore({ move, step, live = false }: { move: Move; /** The step to stress. */ step?: number | null; /** Follows the demonstration. */ live?: boolean }) {
  const length = lengthOf(move);
  const head = useRef<HTMLElement>(null);
  const bands = useMemo(() => DECKS.flatMap((d) => BANDS.map((band, row) => {
    const at = Array.from({ length: FINE + 1 }, (_, i) => { const beat = (i / FINE) * length; const s = shotAt(move, d, beat); return s.heard ? Math.max(0.03, bandLeft(s, band) * sound(band, beat, d * 3 + row)) : 0.03; });
    const mid = (d - 1) * (ROW + 10) + 10 + (2 - row) * 20;
    const edge = (side: number) => at.map((v, i) => `${((i / FINE) * W).toFixed(1)} ${(mid + side * v * 9.4).toFixed(1)}`);
    return { key: `${d}${band}`, kind: KIND[band], d: `M${edge(-1).join("L")}L${edge(1).reverse().join("L")}Z` };
  })), [move, length]);
  useEffect(() => {
    if (!live) return;
    let frame = 0;
    const run = () => {
      const beat = dj.showBeat();
      if (head.current) { head.current.hidden = beat === null; head.current.style.left = `${Math.max(0, Math.min(1, (beat ?? 0) / length)) * 100}%`; }
      frame = requestAnimationFrame(run);
    };
    run();
    return () => cancelAnimationFrame(frame);
  }, [live, length]);
  const steps = move.steps.map((s, i) => ({ ...s, i, x: s.at / length }));
  return (
    <figure className="score" aria-label={`The mix as a picture: ${move.steps.map((s) => s.title.toLowerCase()).join(", then ")}.`}>
      <div className="score-steps" aria-hidden="true">{steps.map((s) => <b key={s.i} data-on={s.i === step || undefined} style={{ left: `${s.x * 100}%` }} hidden={steps[s.i + 1] && steps[s.i + 1].x - s.x < 0.035 && s.i !== step}>{s.i + 1}</b>)}</div>
      <div className="score-body">
        <span aria-hidden="true">1</span><span aria-hidden="true">2</span>
        <div className="score-lanes">
          <svg viewBox={`0 0 ${W} ${ROW * 2 + 10}`} preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: Math.floor(length / 4) + 1 }, (_, i) => <line key={i} x1={((i * 4) / length) * W} x2={((i * 4) / length) * W} y1="0" y2={ROW * 2 + 10} data-far={i % 8 === 0 || undefined} />)}
            {steps.map((s) => s.i > 0 && <line key={`s${s.i}`} className="score-mark" x1={s.x * W} x2={s.x * W} y1="0" y2={ROW * 2 + 10} data-on={s.i === step || undefined} />)}
            {bands.map((b) => <path key={b.key} d={b.d} data-kind={b.kind} />)}
          </svg>
          {live && <i ref={head} className="score-head" hidden />}
        </div>
      </div>
      <figcaption>{[...BANDS].reverse().map((b) => <span key={b} data-kind={KIND[b]}>{NAME[b]}</span>)}<span>One line is one bar</span></figcaption>
    </figure>
  );
}

const point = (r: number, deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`; };
const wedge = (i: number, outer: number, inner: number) => {
  const [o, n] = [15 - 0.95 * (98 / outer), 15 - 0.95 * (98 / inner)];
  return `M${point(outer, i * 30 - o)}A${outer} ${outer} 0 0 1 ${point(outer, i * 30 + o)}L${point(inner, i * 30 + n)}A${inner} ${inner} 0 0 0 ${point(inner, i * 30 - n)}Z`;
};
/** The two keys that go with a place on the wheel. */
const near = (a: Key, n: number, minor: boolean) => { const far = Math.abs(((n - wheelNumber(a) + 18) % 12) - 6); return a.minor === minor ? far <= 1 : !far; };
/** Every key on a clock face, built like the keys of the console: rubber in a metal ring, lit from behind. Neighbours share six of their seven notes. Minor is inside and major outside. */
export function KeyWheel({ one, two, center, label }: { one?: Key; two?: Key; center: string; label: string }) {
  const id = useId();
  return (
    <svg className="dial camelot" viewBox="-7 -7 214 214" role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}metal`} x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stopColor="#d9dbe0" /><stop offset=".28" stopColor="#5b5d63" /><stop offset=".55" stopColor="#2a2b2f" /><stop offset=".8" stopColor="#77797f" /><stop offset="1" stopColor="#303136" /></linearGradient>
        <linearGradient id={`${id}light`} x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".17" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".34" /></linearGradient>
        <radialGradient id={`${id}lit`}><stop offset="0" stopColor="#fff" stopOpacity=".62" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}glass`} cx=".4" cy=".25" r=".9"><stop offset="0" stopColor="#2b2d33" /><stop offset=".5" stopColor="#0c0d10" /><stop offset="1" stopColor="#050506" /></radialGradient>
      </defs>
      <circle cx="100" cy="100" r="106" fill={`url(#${id}metal)`} />
      <circle cx="100" cy="100" r="102.5" fill="#050506" />
      {([[false, 100, 74], [true, 72, 46]] as const).flatMap(([minor, outer, inner]) => Array.from({ length: 12 }, (_, k) => {
        const n = k + 1;
        const is = (key?: Key) => !!key && key.minor === minor && wheelNumber(key) === n;
        const [x, y] = point((outer + inner) / 2, n * 30).split(" ");
        const lit = is(one) || is(two);
        return (
          <g key={`${n}${minor}`} data-fits={(one && near(one, n, minor)) || undefined} data-one={is(one) || undefined} data-two={is(two) || undefined}>
            <path d={wedge(n, outer, inner)} />
            <path className="gleam" d={wedge(n, outer, inner)} style={{ fill: `url(#${id}${lit ? "lit" : "light"})` }} />
            <text x={x} y={y} dy=".35em" textAnchor="middle">{n}{minor ? "A" : "B"}</text>
          </g>
        );
      }))}
      <circle cx="100" cy="100" r="44" fill={`url(#${id}metal)`} />
      <circle cx="100" cy="100" r="41.5" fill={`url(#${id}glass)`} />
      {center.split(" ").map((word, i, all) => <text key={word} className="dial-key" x="100" y={100 + (i - (all.length - 1) / 2) * 17} dy=".35em" textAnchor="middle" aria-hidden="true">{word}</text>)}
    </svg>
  );
}
