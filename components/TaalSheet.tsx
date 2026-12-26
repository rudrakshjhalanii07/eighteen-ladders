import type { CSSProperties } from "react";
import { HANDS, STROKE, groupsOf, sayBol, sayCell, strokesOf, type Cell, type Hand, type Show } from "@/lib/tabla";
import { strokeKey, useAt, type Verdict } from "@/lib/tabla-machine";

/** Splits a cycle into two rows, at the section nearest its middle. No row is longer than eight counts. */
function rowsOf(cells: Cell[]) {
  const groups = groupsOf(cells);
  if (cells.length <= 8) return [cells];
  let at = 0;
  const ends = groups.slice(0, -1).map((g) => (at += g)).filter((n) => n <= 8 && cells.length - n <= 8);
  const cut = ends.sort((a, b) => Math.abs(a - cells.length / 2) - Math.abs(b - cells.length / 2))[0];
  return [cells.slice(0, cut), cells.slice(cut)];
}

type Props = {
  cells: Cell[]; claps: string[];
  marks?: Record<string, Verdict>;
  /** What a lesson asks for. Everything else steps back. */
  show?: Show;
  /** Hands the player has taken over. */
  yours?: Hand[];
  /** Counts that differ from an earlier version. */
  fresh?: Set<number>;
  /** From this count on, a tihai. */
  from?: number;
  onCell?: (matra: number, cell: Cell) => void;
  /** What pressing a count does, for screen readers. */
  verb?: string;
  small?: boolean;
};

/** A cycle written the way players write it: in syllables, with a sign for each section and a mark for each hand. */
export default function TaalSheet({ cells, claps, at, marks, show = {}, yours, fresh, from, onCell, verb = "Hear", small }: Props & { at: number }) {
  const rows = rowsOf(cells);
  const wide = Math.max(...rows.map((r) => r.length));
  const now = at < 0 ? -1 : Math.floor(at);
  let count = 0;
  return (
    <div className="taal-sheet" data-small={small || undefined} style={{ "--wide": wide } as CSSProperties} role="group" aria-label="The cycle, count by count">
      {rows.map((row, r) => (
        <div className="taal-row" key={r}>
          {row.map((cell) => {
            const i = count++;
            const away = show.parts !== undefined && cell.group >= show.parts;
            const inside = (
              <>
                <span className="taal-top" aria-hidden="true"><small>{i + 1}</small>{cell.first && <em data-sign={claps[cell.group]}>{claps[cell.group] === "X" ? "×" : claps[cell.group]}</em>}</span>
                <span className="taal-bols" data-parts={cell.parts.length} aria-hidden="true">
                  {cell.parts.map((p, k) => <b key={k} data-rest={!p.bol || undefined} data-now={(at >= p.at - 0.01 && at < p.at + p.len - 0.01) || undefined}>{sayBol(p.bol)}</b>)}
                </span>
                {HANDS.map((h) => (
                  <span key={h.id} className="taal-hand" data-kind={h.kind} data-off={(show.hand && show.hand !== h.id) || undefined} data-yours={yours?.includes(h.id) || undefined} aria-hidden="true">
                    {cell.parts.map((p, k) => {
                      const stroke = strokesOf(p.bol).find((s) => STROKE[s].hand === h.id);
                      return <i key={k} data-ring={stroke && STROKE[stroke].ring} data-mark={stroke && marks?.[strokeKey(stroke, p.at)]} />;
                    })}
                  </span>
                ))}
              </>
            );
            const shared = { className: "taal-cell", "data-first": (cell.first && i > 0) || undefined, "data-now": i === now || undefined, "data-away": away || undefined, "data-fresh": fresh?.has(i) || undefined, "data-tihai": (from !== undefined && i >= from) || undefined };
            return onCell
              ? <button key={i} type="button" {...shared} aria-label={`${verb} count ${i + 1}: ${sayCell(cell).replaceAll("–", " rest ")}`} onClick={() => onCell(i, cell)}>{inside}</button>
              : <span key={i} {...shared}>{inside}</span>;
          })}
        </div>
      ))}
    </div>
  );
}
/** The same sheet, following the taal that is playing on the page. */
export function LiveSheet(props: Props) { return <TaalSheet {...props} at={useAt()} />; }

/** What the signs over the sections mean. Rupak starts on a wave, so its sam has no cross. */
export function SheetKey({ claps }: { claps: string[] }) {
  const clap = claps.find((c) => c !== "X" && c !== "0");
  return <p className="grid-note taal-key">{claps[0] === "0" ? <span><em data-sign="0">0</em> sam, on a wave</span> : <span><em data-sign="X">×</em> sam: the first count</span>}{clap && <span><em data-sign={clap}>{clap}</em> clap</span>}{claps[0] !== "0" && claps.includes("0") && <span><em data-sign="0">0</em> wave</span>}{HANDS.map((h) => <span key={h.id} data-kind={h.kind}>{h.name}</span>)}</p>;
}
