import { FLUTE_KEYS, HOLES, blownHard, gripOf, sargam, type FluteKey } from "@/lib/flute";
import type { Rect } from "@/lib/page";
import Grip from "./Grip";

/** One note of the chart. */
export type Column = {
  midi: number; name: string; label: string; mark: string; weight: number;
  key?: string;
  /** Its colour and its part in the chord being studied. */
  tone?: string; role?: string;
  /** In the chord the band is playing. */
  under?: boolean;
  faded?: boolean; now?: boolean; picked?: boolean;
};

/** The keys of the flute, which can be pressed one by one, over a chart of ready-made fingerings. */
export default function FluteDeck({ rects, active, columns, held, sa, fingers, onNote, onKey }: {
  rects: Rect[]; active: boolean; columns: Column[]; held: FluteKey[]; /** The Sa of the bansuri. Without one it is the concert flute. */ sa?: number; fingers: boolean;
  /** `pointer` is the finger or mouse that holds the note down. */
  onNote: (midi: number, slide: boolean, pointer?: number) => void; onKey: (key: FluteKey, pointer?: number) => void;
}) {
  const chart = rects.at(-1);
  // A wide column has room for the fingering the way the flute lies above it. A narrow one stands it upright.
  const flat = !!chart && chart.width / columns.reduce((n, c) => n + c.weight, 0) > 112;
  return (
    <div className="keys flute" inert={!active} role="group" aria-label="Flute">
      {chart && (sa === undefined ? FLUTE_KEYS : HOLES).map((k, i) => {
        const half = held.includes(`${k.id}-half` as FluteKey);
        const down = held.includes(k.id);
        return (
        <button key={k.id} type="button" className="flute-key" data-hole={sa !== undefined || undefined} data-side={Math.abs(k.side) > 1 || undefined} title={k.name} aria-label={k.name} aria-pressed={half ? "mixed" : down} style={rects[i]} onPointerDown={(e) => { if (!e.button) onKey(k.id, e.pointerId); }} onClick={(e) => { if (e.detail === 0) onKey(k.id); }}>
          {fingers && (down || half) && <em>{k.short}</em>}
        </button>
        );
      })}
      {chart && (
        <div className="flute-chart" role="group" aria-label="Fingering chart" style={chart} data-short={(!flat && chart.height < 128) || undefined}>
          {columns.filter((c) => c.weight).map((c) => (
            <button
              key={c.midi}
              type="button"
              className="flute-note"
              style={{ flexGrow: c.weight }}
              data-midi={c.midi}
              data-mark={c.mark}
              data-tone={c.tone}
              data-slim={c.weight < 1 || undefined}
              data-under={c.under || undefined}
              data-faded={c.faded || undefined}
              data-now={c.now || undefined}
              aria-label={c.label}
              aria-pressed={c.picked}
              onPointerDown={(e) => { e.currentTarget.releasePointerCapture(e.pointerId); onNote(c.midi, false, e.pointerId); }}
              onPointerEnter={(e) => { if (e.buttons && !e.currentTarget.closest("[data-swiping]")) onNote(c.midi, true, e.pointerId); }}
              onClick={(e) => { if (e.detail === 0) onNote(c.midi, false); }}
            >
              <b>{c.name}{sa !== undefined && c.weight >= 1 && <small>{sargam(c.midi, sa)}</small>}</b>
              {c.weight >= 1 && <Grip keys={gripOf(c.midi, sa)} holes={sa !== undefined} hard={sa !== undefined && blownHard(c.midi, sa)} flat={flat} bare />}
              {c.role ? <i>{c.role}</i> : c.key && <kbd>{c.key}</kbd>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
