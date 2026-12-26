import type { CSSProperties } from "react";
import { DRUMS, countsOf, hitAt, kindOf, placeOf, type Hit, type Lane, type Meter, type Part, type Pattern } from "@/lib/drums";
import { markKey, useStep, type Verdict } from "@/lib/drum-machine";

const SAY: Record<Hit, string> = { x: "hit", X: "accent", g: "ghost note", d: "double hit", t: "triple hit" };

function Head({ step }: { step: number }) {
  return step < 0 ? null : <div className="grid-head" style={{ gridColumn: `${step + 2} / ${step + 3}` }} aria-hidden="true" />;
}
const LiveHead = () => <Head step={useStep()} />;

/** A beat written down: a row for each drum, a column for each step. */
export default function BeatGrid({ meter, pattern, lanes, step, marks, fresh, yours, onCell, onLane, small }: {
  meter: Meter; pattern: Pattern; lanes: Lane[];
  /** The step to stress. Left out, the grid follows the beat playing on the page. */
  step?: number;
  marks?: Record<string, Verdict>;
  /** Hits that were not there before, as lane and step. */
  fresh?: Set<string>;
  /** Parts the player has taken over. */
  yours?: Part[];
  onCell?: (lane: Lane, step: number) => void;
  onLane?: (lane: Lane) => void;
  small?: boolean;
}) {
  const counts = countsOf(meter);
  return (
    <div className="beat-grid" data-small={small || undefined} data-edit={!!onCell || undefined} style={{ "--steps": counts.length } as CSSProperties} role="group" aria-label="The beat, step by step">
      <span className="grid-corner" />
      {counts.map((c, i) => <span key={i} className="grid-count" data-on={c.on || undefined} aria-hidden="true">{c.say}</span>)}
      {lanes.map((lane, row) => {
        const { name, keys, part } = DRUMS[lane];
        const taken = yours?.includes(part);
        const label = <><b>{name}</b>{taken ? <em>you</em> : <kbd>{keys[0].toUpperCase()}</kbd>}</>;
        return [
          onLane
            ? <button key={lane} type="button" className="grid-lane" data-kind={kindOf(lane)} style={{ gridRow: row + 2 }} aria-label={`Play ${name.toLowerCase()}`} onPointerDown={(e) => { e.preventDefault(); onLane(lane); }} onClick={(e) => { if (e.detail === 0) onLane(lane); }}>{label}</button>
            : <span key={lane} className="grid-lane" data-kind={kindOf(lane)} style={{ gridRow: row + 2 }}>{label}</span>,
          ...counts.map((c, i) => {
            const hit = hitAt(pattern, lane, i);
            const key = markKey(lane, i);
            const shared = {
              className: "grid-cell", "data-on": c.on || undefined, "data-hit": hit ?? undefined, "data-kind": kindOf(lane),
              "data-mark": marks?.[key], "data-fresh": fresh?.has(key) || undefined, "data-yours": taken || undefined, style: { gridRow: row + 2, gridColumn: i + 2 },
            };
            return onCell
              ? <button key={key} type="button" {...shared} aria-label={`${name}, ${placeOf(meter, i)}: ${hit ? SAY[hit] : "empty"}`} onClick={() => onCell(lane, i)}><i /></button>
              : <span key={key} {...shared}><i /></span>;
          }),
        ];
      })}
      {step === undefined ? <LiveHead /> : <Head step={step} />}
    </div>
  );
}

/** Reads a beat aloud for those who can't see the grid. */
export function spoken(p: Pattern, m: Meter, lanes: Lane[]) {
  return lanes.map((l) => `${DRUMS[l].name}: ${countsOf(m).flatMap((_, i) => (hitAt(p, l, i) ? [placeOf(m, i)] : [])).join(", ")}`).join(". ");
}
