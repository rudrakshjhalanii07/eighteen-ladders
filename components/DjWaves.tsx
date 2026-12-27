"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { DECKS, PHRASE, PLACES, PLACE_NAMES, clockTime, matchOf, wheelName, keyName, type DeckId } from "@/lib/dj";
import { dj, isBlind, useDj } from "@/lib/dj-machine";
import type { Peaks } from "@/lib/dj-tracks";
import { useTheme } from "@/lib/theme";
import DjSleeve from "./DjSleeve";

/** Seconds of music to the left of the needle, as a share of the width. */
const NEEDLE = 0.36;

type Ink = Record<"home" | "signature" | "plain" | "text" | "soft" | "cell", string>;
const inks = (el: Element): Ink => {
  const s = getComputedStyle(el);
  const c = (n: string) => s.getPropertyValue(`--${n}`).trim();
  return { home: c("home"), signature: c("signature"), plain: c("plain"), text: c("text"), soft: c("soft"), cell: c("cell") };
};
const HEAD = "#ff4436";
/** Moves a colour towards black (below zero) or white (above zero). */
const shade = (hex: string, by: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[16, 8, 0].map((k) => { const v = (n >> k) & 255; return Math.round(by < 0 ? v * (1 + by) : v + (255 - v) * by); }).join()})`;
};
/** The three bands lie over each other: the lows are widest and deepest in colour, the highs a pale core. */
const layers = (peaks: Peaks, ink: Ink) => [[peaks.low, shade(ink.home, -0.16), 1], [peaks.mid, shade(ink.signature, -0.06), 0.7], [peaks.high, shade(ink.plain, 0.5), 0.3]] as const;

/** Draws both records as they pass the needle, one lane each, as the screens of DJ software do. Beats that stand above each other are beats that match. */
function paint(c: CanvasRenderingContext2D, w: number, h: number, dpr: number, ink: Ink) {
  c.clearRect(0, 0, w, h);
  const lane = h / 2;
  const needle = Math.round(w * NEEDLE);
  // The same span of time for both, however fast each record turns.
  const scale = w > 700 ? 112 : 84;
  for (const d of DECKS) {
    const t = dj.trackOf(d);
    const peaks = dj.peaksOf(d);
    const top = d === 1 ? 0 : lane;
    const middle = top + lane / 2;
    c.fillStyle = "rgba(255,255,255,.07)";
    c.fillRect(0, middle - 0.5, w, 1);
    if (!t || !peaks) continue;
    const { loop, point, busy } = dj.get().decks[d];
    if (busy) continue;
    const beat = dj.beatAt(d);
    const rate = dj.bpmOf(d) / t.bpm;
    const perBeat = (60 / t.bpm / rate) * scale;
    const x = (b: number) => needle + (b - beat) * perBeat;
    // The grid lies behind the sound: every beat a hair, every bar a line, every phrase a bright one.
    const first = Math.max(0, Math.ceil(beat - needle / perBeat));
    const grid = (draw: (at: number, kind: number) => void) => { for (let b = first; x(b) < w && b <= t.beats; b++) draw(Math.round(x(b)), b % PHRASE === 0 ? 2 : b % 4 === 0 ? 1 : 0); };
    grid((at, kind) => { c.fillStyle = `rgba(255,255,255,${[0.1, 0.2, 0.5][kind]})`; c.fillRect(at, top + 1, 1, lane - 2); });
    if (loop) {
      const from = x(dj.loopAt(d));
      c.fillStyle = ink.home;
      c.globalAlpha = 0.2;
      c.fillRect(from, top, loop * perBeat, lane);
      c.globalAlpha = 1;
      for (const at of [from, from + loop * perBeat]) c.fillRect(at - 1, top, 2, lane);
    }
    // Columns belong to the record and not to the screen, so the picture glides instead of boiling.
    const tall = lane / 2 - (lane < 40 ? 1 : 5);
    const step = Math.max(1, Math.round((peaks.rate * rate) / scale / Math.min(dpr, 2)));
    const second = t.offset + (beat * 60) / t.bpm;
    const px = (i: number) => needle + ((i / peaks.rate - second) / rate) * scale;
    const from = Math.max(0, Math.floor(((second - (needle / scale) * rate) * peaks.rate) / step) * step);
    const to = Math.min(peaks.low.length, (second + ((w - needle) / scale) * rate) * peaks.rate + step);
    for (const [band, colour, size] of layers(peaks, ink)) {
      const edge: [number, number][] = [];
      for (let i = from; i < to; i += step) {
        let v = 0;
        for (let k = i; k < i + step; k++) v = Math.max(v, band[k] ?? 0);
        edge.push([px(i), Math.max(0.4, (v / 255) * tall * size)]);
      }
      if (!edge.length) continue;
      c.fillStyle = colour;
      c.beginPath();
      for (const [at, v] of edge) c.lineTo(at, middle - v);
      for (let i = edge.length - 1; i >= 0; i--) c.lineTo(edge[i][0], middle + edge[i][1]);
      c.fill();
    }
    // Small marks on both edges keep the beats readable where the sound is dense.
    grid((at, kind) => { c.fillStyle = kind ? HEAD : ink.text; const deep = kind === 2 ? 8 : kind ? 6 : 4; for (const y of [top, top + lane - deep]) c.fillRect(at - (kind ? 0.5 : 0), y, kind ? 2 : 1, deep); });
    c.font = '700 10.5px "Mona Sans", system-ui, sans-serif';
    c.textBaseline = "middle";
    for (const p of PLACES) {
      // In a short song several of them may fall together.
      if (PLACES.some((q) => q !== p && t.places[q] === t.places[p] && PLACES.indexOf(q) < PLACES.indexOf(p))) continue;
      const at = Math.round(x(t.places[p]));
      if (at < -70 || at > w) continue;
      const wide = c.measureText(PLACE_NAMES[p]).width + 10;
      c.fillStyle = ink.home;
      c.fillRect(at - 1, top, 2, lane);
      c.beginPath(); c.roundRect(at - 1, top + 1, wide, 14, [0, 3, 3, 0]); c.fill();
      c.fillStyle = "#111";
      c.fillText(PLACE_NAMES[p], at + 4, top + 8.5);
    }
    if (Math.abs(point - beat) > 0.05) {
      const [at, y] = [x(point), top + lane];
      c.fillStyle = ink.home;
      c.beginPath(); c.moveTo(at - 6, y); c.lineTo(at + 6, y); c.lineTo(at, y - 9); c.fill();
    }
  }
  c.fillStyle = "#000";
  c.fillRect(0, lane - 1, w, 2);
  // The needle.
  c.fillStyle = "rgba(0,0,0,.55)";
  c.fillRect(needle - 2, 0, 4, h);
  c.fillStyle = HEAD;
  c.fillRect(needle - 1, 0, 2, h);
  for (const [y, by] of [[0, 7], [h, -7]]) { c.beginPath(); c.moveTo(needle - 6, y); c.lineTo(needle + 6, y); c.lineTo(needle, y + by); c.fill(); }
}

/** A whole record at a glance. A tap moves the needle there. */
function Overview({ d }: { d: DeckId }) {
  const s = useDj();
  const theme = useTheme();
  const canvas = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLElement>(null);
  const { track, busy } = s.decks[d];
  const t = dj.trackOf(d);
  useEffect(() => {
    const el = canvas.current;
    const peaks = dj.peaksOf(d);
    const c = el?.getContext("2d");
    if (!el || !c || !t) return;
    const ink = inks(el);
    c.clearRect(0, 0, el.width, el.height);
    if (busy || !peaks) return;
    const span = (t.beats * 60) / t.bpm;
    const [w, h] = [el.width, el.height];
    for (const [band, colour, size] of layers(peaks, ink)) {
      c.fillStyle = colour;
      for (let x = 0; x < w; x++) {
        const [a, b] = [x, x + 1].map((p) => Math.floor((t.offset + (p / w) * span) * peaks.rate));
        let [sum, top] = [0, 0];
        for (let i = a; i < b; i++) { sum += band[i] ?? 0; top = Math.max(top, band[i] ?? 0); }
        const tall = ((sum / Math.max(1, b - a)) * 1.1 + top * 0.35) / 255 * h * size;
        c.fillRect(x, h - Math.min(h, tall), 1, tall);
      }
    }
    // Where its cues are.
    c.fillStyle = ink.text;
    for (const p of PLACES) { const x = (t.places[p] / t.beats) * w; c.beginPath(); c.moveTo(x - 6, 0); c.lineTo(x + 6, 0); c.lineTo(x, 9); c.fill(); }
  }, [d, t, track, busy, theme]);
  useEffect(() => {
    let frame = 0;
    const run = () => {
      const now = dj.trackOf(d);
      if (head.current && now) head.current.style.left = `${Math.max(0, Math.min(1, dj.beatAt(d) / now.beats)) * 100}%`;
      frame = requestAnimationFrame(run);
    };
    run();
    return () => cancelAnimationFrame(frame);
  }, [d]);
  const seek = (e: PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); if (t) dj.seek(d, ((e.clientX - r.x) / r.width) * t.beats); };
  const onKey = (e: KeyboardEvent) => {
    const by = e.key === "ArrowRight" ? 16 : e.key === "ArrowLeft" ? -16 : 0;
    if (!by) return;
    e.preventDefault();
    e.stopPropagation();
    dj.seek(d, dj.beatAt(d) + by);
  };
  return (
    <button type="button" className="overview" aria-label={`Move the needle of deck ${d}. The arrow keys jump four bars.`} title="Tap to move the needle" onPointerDown={seek} onKeyDown={onKey}>
      <canvas ref={canvas} width={480} height={72} />
      <i ref={head} />
    </button>
  );
}

function Label({ d, blind }: { d: DeckId; blind: boolean }) {
  const s = useDj();
  const t = dj.trackOf(d);
  const left = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const show = () => { const now = dj.trackOf(d); if (left.current && now) left.current.textContent = `−${clockTime(((now.beats - dj.beatAt(d)) * 60) / dj.bpmOf(d))}`; };
    show();
    const timer = setInterval(show, 400);
    return () => clearInterval(timer);
  }, [d]);
  return (
    <div className="wave-label" data-deck={d}>
      <DjSleeve id={blind ? undefined : t?.id} />
      <p><b>{d}</b><strong>{blind ? "Covered" : t?.name ?? "Empty"}</strong>{!blind && t && <span ref={left} className="wave-left" />}</p>
      {!blind && t && <p className="wave-facts"><span>{s.decks[d].busy ? "Loading" : `${dj.bpmOf(d).toFixed(1)} bpm`}</span><span title={keyName(t)}>{wheelName(t)}</span><Overview d={d} /></p>}
    </div>
  );
}

/** Which bar of the phrase, and which beat of the bar. */
function Counter({ d }: { d: DeckId }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    let was = -1;
    const run = () => {
      const beat = Math.floor(((dj.beatAt(d) % PHRASE) + PHRASE) % PHRASE + 0.02) % PHRASE;
      if (beat !== was && box.current) {
        was = beat;
        const bar = Math.floor(beat / 4);
        box.current.querySelector("b")!.textContent = `${bar + 1}.${(beat % 4) + 1}`;
        box.current.querySelectorAll("i").forEach((el, i) => { el.toggleAttribute("data-past", i < bar); el.toggleAttribute("data-on", i === bar); });
      }
      frame = requestAnimationFrame(run);
    };
    run();
    return () => cancelAnimationFrame(frame);
  }, [d]);
  return <div className="counter" ref={box} role="img" aria-label={`Bar and beat of the phrase on deck ${d}`} title="Bar and beat within the phrase of eight bars"><b>1.1</b><span>{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</span></div>;
}

/** How far the beats of deck 2 are from those of deck 1. */
function Gap() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const run = () => {
      const { decks } = dj.get();
      const el = box.current;
      if (el) {
        const both = decks[1].playing && decks[2].playing;
        const fast = Math.abs(matchOf(dj.bpmOf(1), dj.bpmOf(2)).change) > 0.03;
        const off = both && !fast ? dj.apart() : 0;
        el.dataset.state = !both || fast ? "none" : Math.abs(off) < 16 ? "good" : "off";
        el.style.setProperty("--off", `${Math.max(-1, Math.min(1, off / 160))}`);
        const text = !both ? "" : fast ? "Different speeds" : Math.abs(off) < 16 ? "Together" : off > 0 ? "2 is early" : "2 is late";
        const says = el.querySelector("span")!;
        if (says.textContent !== text) says.textContent = text;
      }
      frame = requestAnimationFrame(run);
    };
    run();
    return () => cancelAnimationFrame(frame);
  }, []);
  return <div className="gap" ref={box} data-state="none"><div><i /></div><span /></div>;
}

/** Two records passing the same needle, with what they are on the left and where they are on the right. */
export default function DjWaves({ active }: { active: boolean }) {
  const s = useDj();
  const theme = useTheme();
  const canvas = useRef<HTMLCanvasElement>(null);
  const blind = isBlind(s);
  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c || !active || blind) return;
    let frame = 0;
    let [w, h, dpr] = [0, 0, 1];
    const ink = inks(el);
    const watch = new ResizeObserver(() => {
      dpr = Math.min(2, window.devicePixelRatio);
      [w, h] = [el.clientWidth, el.clientHeight];
      el.width = w * dpr;
      el.height = h * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    watch.observe(el);
    const run = () => { if (w) paint(c, w, h, dpr, ink); frame = requestAnimationFrame(run); };
    run();
    return () => { cancelAnimationFrame(frame); watch.disconnect(); };
  }, [active, blind, theme]);
  return (
    <div className="waves" role="group" aria-label="The two records">
      <Label d={1} blind={blind} />
      <Label d={2} blind={blind} />
      <div className="wave-box">{blind ? <p>Covered. Use your ears.</p> : <canvas ref={canvas} role="img" aria-label="Both waveforms passing the needle. Lows, mids and highs have their own colours, and a bright line marks a new phrase." />}</div>
      {!blind && <div className="wave-count"><Counter d={1} /><Gap /><Counter d={2} /></div>}
    </div>
  );
}
