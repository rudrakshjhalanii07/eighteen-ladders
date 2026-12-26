import type { CSSProperties } from "react";

/** A small bar graphic in the same style as the scale fingerprints. Heights run from 0 to 1. */
export function Glyph({ levels }: { levels: number[] }) {
  return (
    <span className="glyph" aria-hidden="true">
      {levels.map((h, i) => <i key={i} data-off={h === 0 || undefined} style={h ? { height: `${Math.max(20, h * 100)}%` } : undefined} />)}
    </span>
  );
}

type Option<T> = { id: T; name: string; levels?: number[] };

export function Choice<T extends string>({ label, options, value, onChange, className = "" }: {
  label: string; options: Option<T>[]; value: T; onChange: (id: T) => void; className?: string;
}) {
  return (
    <div className={`cells ${className}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {o.name}
          {o.levels && <Glyph levels={o.levels} />}
        </button>
      ))}
    </div>
  );
}

/** A slider drawn as a cell that fills up. */
export function Fader({ label, text, min, max, value, onChange }: {
  label: string; text: string; min: number; max: number; value: number; onChange: (v: number) => void;
}) {
  return (
    <label className="fader" style={{ "--fill": (value - min) / (max - min) } as CSSProperties}>
      <input type="range" min={min} max={max} value={value} aria-label={label} onChange={(e) => onChange(Number(e.target.value))} />
      <span aria-hidden="true">{text}</span>
    </label>
  );
}
