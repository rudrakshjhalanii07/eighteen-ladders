"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { Duty, Step, Voice } from "@/lib/harmony";
import { roleShort } from "@/lib/scales";

export type Tile = {
  key: string; name: string; sub?: string;
  /** Its place in the row, in tiles. Gaps between groups make it a fraction. */
  at: number;
  duty: Duty | null; label: string; dim?: boolean;
};
/** A name above part of a row. */
export type Sign = { name: string; at: number; count: number; tone?: "signature" };
const HEIGHT = { pull: 0, away: 0.5, home: 1 };
const FLOORS = [{ duty: "pull", name: "Pulls home" }, { duty: "away", name: "Away" }, { duty: "home", name: "Home" }] as const;

/** Chords as tiles. On floors, a chord stands higher the further it is from rest, and a line shows the way through. */
export function ChordBoard({ tiles, span, floors, path, signs = [], now, onStrike }: {
  tiles: Tile[];
  /** The width of the board, in tiles. */
  span: number;
  floors?: boolean; path?: boolean;
  /** Names above parts of the row. */
  signs?: Sign[];
  now: number | null; onStrike: (i: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const middle = now === null || !tiles[now] ? null : (tiles[now].at + 0.5) / span;
  useEffect(() => {
    // A long progression doesn't fit a phone, so the view follows the chord.
    const el = box.current;
    if (middle !== null && el && el.scrollWidth > el.clientWidth) el.scrollTo({ left: middle * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
  }, [middle]);
  const y = (t: Tile) => (floors && t.duty ? HEIGHT[t.duty] : 0.5);
  return (
    <div className="board" data-floors={floors || undefined} data-signs={signs.length > 0 || undefined}>
      {floors && <div className="board-floors" aria-hidden="true">{FLOORS.map((f) => <p key={f.duty} data-duty={f.duty}><span>{f.name}</span></p>)}</div>}
      <div className="board-scroll" ref={box}>
        <div className="board-row" style={{ "--span": span } as CSSProperties} data-many={span > 8 || undefined}>
          {signs.map((s) => <p key={s.name + s.at} className="board-sign" data-tone={s.tone} style={{ left: `${(s.at / span) * 100}%`, width: `${(s.count / span) * 100}%` }}><span>{s.name}</span></p>)}
          {path && (
            <svg viewBox={`0 0 ${span} 1`} preserveAspectRatio="none" aria-hidden="true">
              {tiles.slice(1).map((t, i) => <line key={t.key} data-done={(now !== null && i < now) || undefined} x1={tiles[i].at + 0.5} y1={y(tiles[i])} x2={t.at + 0.5} y2={y(t)} />)}
            </svg>
          )}
          {tiles.map((t, i) => (
            <button
              key={t.key}
              type="button"
              className="tile"
              data-duty={(floors && t.duty) || undefined}
              data-dim={t.dim || undefined}
              aria-pressed={i === now}
              aria-label={t.label}
              style={{ "--x": t.at / span, "--y": y(t) } as CSSProperties}
              onClick={() => onStrike(i)}
            >
              {/* A long name may break after its letter. */}
              <b data-long={t.name.length > 4 || undefined}>{t.name.match(/^[A-G][♭♯]?/)?.[0]}<wbr />{t.name.replace(/^[A-G][♭♯]?/, "")}</b>
              {t.sub && <small>{t.sub}</small>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** A chord up close: its name, its notes, and where they lie on a piano. */
export function ChordKeys({ name, about, notes, from }: {
  name: string; about: string;
  /** From the root up. */
  notes: { midi: number; name: string; root?: boolean }[];
  /** The C at the left end. */
  from: number;
}) {
  const keys = Array.from({ length: 29 }, (_, i) => from + i);
  const whites = keys.filter((k) => WHITE.includes(k % 12));
  return (
    <div className="keys-card">
      <div><b>{name}</b><p>{about}</p></div>
      <div className="piano" role="img" aria-label={`${name} on a piano: ${notes.map((n) => n.name).join(", ")}`} style={{ "--whites": whites.length } as CSSProperties}>
        {keys.map((k) => {
          const note = notes.find((n) => n.midi === k);
          const black = !WHITE.includes(k % 12);
          return <i key={k} data-black={black || undefined} data-on={note ? (note.root ? "root" : "note") : undefined} style={{ "--at": whites.filter((w) => w < k).length } as CSSProperties}>{note && <span>{note.name}</span>}</i>;
        })}
      </div>
    </div>
  );
}

/** The shape of a progression in small: how far each chord is from home. */
export function ChordShape({ chords }: { chords: { name: string; duty: Duty }[] }) {
  const span = chords.length;
  const y = (d: Duty) => 14 + HEIGHT[d] * 72;
  return (
    <div className="shape" data-many={span > 8 || undefined}>
      <svg viewBox={`0 0 ${span} 100`} preserveAspectRatio="none" aria-hidden="true">
        {chords.slice(1).map((c, i) => <line key={i} x1={i + 0.5} y1={y(chords[i].duty)} x2={i + 1.5} y2={y(c.duty)} />)}
      </svg>
      {chords.map((c, i) => <span key={i} data-duty={c.duty} style={{ left: `${((i + 0.5) / span) * 100}%`, top: `${y(c.duty)}%` }}>{c.name}</span>)}
    </div>
  );
}

/** The progression from left to right: a ladder for every chord, and a line for every voice between them. */
export function ChordMap({ chords, voices, now, playing, signs = [], onStrike }: {
  chords: Step[]; voices: Voice[][]; now: number; playing: boolean; signs?: Sign[];
  onStrike: (i: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const count = chords.length;
  useEffect(() => {
    // A long progression doesn't fit a phone, so the view follows the chord.
    const el = box.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollTo({ left: ((now + 0.5) / count) * el.scrollWidth - el.clientWidth / 2, behavior: "smooth" });
  }, [now, count]);
  const y = (place: number) => 12.5 - place;
  return (
    <div className="map" ref={box}>
      <div className="map-inner" style={{ "--count": count } as React.CSSProperties} data-many={count > 6 || undefined}>
        {signs.map((s) => <p key={s.at} className="board-sign" data-tone={s.tone} style={{ gridColumn: `${s.at + 1} / span ${s.count}` }}><span>{s.name}</span></p>)}
        <div className="map-lines" aria-hidden="true">
          <svg viewBox={`0 0 ${count} 13`} preserveAspectRatio="none">
            {chords.flatMap((c, i) => [c.home, c.home + 12].filter((p) => p <= 12).map((p) => <line key={`${i}/${p}`} className="map-home" x1={i} x2={i + 1} y1={y(p)} y2={y(p)} />))}
            {voices.slice(1).flatMap((row, i) => row.map((v, n) => {
              const from = voices[i][n];
              return v && from && <line key={`${i}-${n}`} data-moved={v.moved || undefined} data-later={(playing && i + 1 > now) || undefined} x1={i + 0.78} x2={i + 1.22} y1={y(from.place)} y2={y(v.place)} />;
            }))}
          </svg>
        </div>
        {chords.map((c, i) => (
          <button
            key={i}
            type="button"
            className="map-chord"
            style={{ gridColumn: i + 1 }}
            aria-pressed={i === now}
            data-later={(playing && i > now) || undefined}
            aria-label={`${c.name}: ${c.notes.map((n) => n.name).join(" ")}`}
            onClick={() => onStrike(i)}
          >
            <b>{c.name}</b>
            <span className="map-ladder">
              {voices[i].map((v, n) => {
                if (!v) return null;
                const note = c.notes[v.note];
                const role = c.type === "dim7" && note.degree === "6" ? "7th" : roleShort(note.degree);
                return <i key={n} style={{ "--at": v.place } as React.CSSProperties} data-kind={v.place % 12 === c.home ? "home" : v.moved ? "signature" : "plain"}>{note.name}<em>{role}</em></i>;
              })}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
