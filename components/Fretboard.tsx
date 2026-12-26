"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { Held } from "@/lib/guitar";
import { listOf } from "@/lib/harmony";
import type { Sign } from "./ChordBoard";

/** Pictures of the guitar for the lessons: a chord on the neck, and a row of chord boxes. */

export type Shape = { name: string; spots: (Held & { name: string; /** Its place in the chord, counted from the root. Repeats share it. */ tone: number })[] };
const STRINGS = [0, 1, 2, 3, 4, 5];

/** The part of the neck a shape needs: from the nut if it reaches, otherwise from its lowest fret. */
function windowOf(spots: Held[], size = 5) {
  const held = spots.filter((s) => s.fret).map((s) => s.fret);
  const high = Math.max(size, ...held);
  const first = high > size ? Math.min(...held) : 1;
  return { first, count: Math.max(size, high - first + 1) };
}
/** The strings that one finger presses at the same fret. */
function barreOf(spots: Held[]) {
  const under = spots.filter((s) => s.finger === 1 && s.fret);
  return under.length > 1 && under.every((s) => s.fret === under[0].fret) ? { fret: under[0].fret, low: under[0].string, high: under[under.length - 1].string } : null;
}

/** Why a chord of three notes takes more strings than that. */
export function repeatsOf({ spots }: Shape) {
  const tones = [...new Set(spots.map((s) => s.tone))].sort((a, b) => a - b);
  const tally = tones.map((t) => { const all = spots.filter((s) => s.tone === t); return `${all[0].name} ×${all.length}`; });
  const barre = barreOf(spots);
  return `${spots.length === tones.length ? `${spots.length} strings, one for each note.` : `${spots.length} strings, but only ${tones.length} different notes: ${tally.join(", ")}.`}${barre ? ` Your index finger lies flat across fret ${barre.fret}, so one finger holds several strings.` : ""}`;
}

/** A chord on the neck, seen as it lies in front of you: thickest string at the bottom, frets from left to right. */
export function ChordNeck({ shape, about }: { shape: Shape; about: string }) {
  const { first, count } = windowOf(shape.spots);
  const barre = barreOf(shape.spots);
  return (
    <div className="keys-card">
      <div><b>{shape.name}</b><p>{about}</p></div>
      <div className="fretboard" role="img" aria-label={`${shape.name} on the guitar: ${shape.spots.map((s) => `${s.name} ${s.fret ? `fret ${s.fret}` : "open"}`).join(", ")}`} style={{ "--count": count } as CSSProperties} data-nut={first === 1 || undefined}>
        {Array.from({ length: count + 1 }, (_, i) => <i key={i} className="fret-wire" style={{ "--f": i } as CSSProperties} />)}
        {Array.from({ length: count }, (_, i) => <small key={i} style={{ "--f": i } as CSSProperties}>{first + i}</small>)}
        {STRINGS.map((s) => <i key={s} className="fret-string" style={{ "--s": s } as CSSProperties} />)}
        {barre && <i className="fret-barre" style={{ "--f": barre.fret - first, "--s": barre.high, "--n": barre.high - barre.low } as CSSProperties} />}
        {STRINGS.map((string) => {
          const spot = shape.spots.find((s) => s.string === string);
          return <span key={string} data-on={!spot ? "mute" : !spot.fret ? "open" : undefined} data-tone={spot?.tone} style={{ "--s": string, "--f": spot?.fret ? spot.fret - first : 0 } as CSSProperties}>{spot ? spot.name : "×"}</span>;
        })}
      </div>
    </div>
  );
}

const same = (a: Shape, b: Shape) => a.spots.length === b.spots.length && a.spots.every((s, i) => s.string === b.spots[i].string && s.fret === b.spots[i].fret);
const stays = (before: Shape | undefined, s: Held) => !!before?.spots.some((x) => x.string === s.string && x.fret === s.fret);

/** What the fretting hand does on the way to a shape. */
export function handMove(before: Shape | undefined, shape: Shape) {
  if (!before) return "Start here.";
  if (same(before, shape)) return "The same shape again.";
  const slid = shape.spots[0].fret - before.spots[0].fret;
  if (slid && before.spots.length === shape.spots.length && shape.spots.every((s, i) => s.fret && before.spots[i].fret && s.string === before.spots[i].string && s.fret - before.spots[i].fret === slid)) {
    return `Slide the same shape ${slid > 0 ? "up" : "down"} ${Math.abs(slid)} ${Math.abs(slid) > 1 ? "frets" : "fret"}.`;
  }
  const kept = shape.spots.filter((s) => s.fret && stays(before, s));
  if (!kept.length) return "Every finger finds a new place.";
  const names = listOf([...new Set(kept.map((s) => s.name))]);
  return kept.length === shape.spots.filter((s) => s.fret).length ? `${names} ${kept.length > 1 ? "stay where they are" : "stays where it is"}. Lift the rest.` : `${names} ${kept.length > 1 ? "stay" : "stays"} in place while the rest move.`;
}

/** A row of chord boxes, as in a songbook: thickest string on the left, the nut on top, and the finger in each dot. */
export function ChordBoxes({ shapes, now, signs = [], onStrike }: { shapes: Shape[]; now: number; signs?: Sign[]; onStrike: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const count = shapes.length;
  useEffect(() => {
    const el = box.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollTo({ left: ((now + 0.5) / count) * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
  }, [now, count]);
  return (
    <div className="map" ref={box}>
      <div className="map-inner boxes" style={{ "--count": count } as CSSProperties} data-many={count > 6 || undefined}>
        {signs.map((s) => <p key={s.at} className="board-sign" data-tone={s.tone} style={{ gridColumn: `${s.at + 1} / span ${s.count}` }}><span>{s.name}</span></p>)}
        {shapes.map((shape, i) => {
          const { first, count: frets } = windowOf(shape.spots, 4);
          const barre = barreOf(shape.spots);
          return (
            <button key={i} type="button" className="map-chord" style={{ gridColumn: i + 1 }} aria-pressed={i === now} aria-label={`${shape.name}: ${shape.spots.map((s) => s.name).join(" ")}`} onClick={() => onStrike(i)}>
              <b>{shape.name}</b>
              <span className="box" style={{ "--count": frets } as CSSProperties} data-nut={first === 1 || undefined}>
                {first > 1 && <small>{first}</small>}
                {STRINGS.map((s) => <i key={s} className="box-string" style={{ "--s": s } as CSSProperties} />)}
                {Array.from({ length: frets + 1 }, (_, f) => <i key={f} className="box-wire" style={{ "--f": f } as CSSProperties} />)}
                {barre && <i className="box-barre" style={{ "--f": barre.fret - first, "--s": barre.low, "--n": barre.high - barre.low } as CSSProperties} />}
                {STRINGS.map((string) => {
                  const spot = shape.spots.find((s) => s.string === string);
                  return <em key={string} data-on={!spot ? "mute" : !spot.fret ? "open" : i && !stays(shapes[i - 1], spot) ? "new" : undefined} style={{ "--s": string, "--f": spot?.fret ? spot.fret - first : -1 } as CSSProperties}>{!spot ? "×" : spot.fret ? spot.finger : ""}</em>;
                })}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
