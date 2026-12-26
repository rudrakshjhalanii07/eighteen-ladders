import { intervalName, plainName, prettyDegree, stepName, type Note } from "@/lib/scales";

/**
 * The scale as a rising staircase. A cell is as wide as the step to the next note and as
 * tall as its pitch. It follows only what the player does, never automatic playback.
 * A note between two steps is outside the scale, so it gets a tag of its own at that height.
 */
export default function Ruler({ notes, reached, onPlay }: { notes: Note[]; reached: number | null; /** `pointer` is the finger or mouse that holds the note down. */ onPlay: (midi: number, pointer?: number) => void }) {
  const home = notes[0].midi;
  return (
    <div className="ruler-box">
      <div className="ruler" role="group" aria-label="Notes of the scale">
        {notes.map((n, i) => {
          const at = n.midi - home;
          const step = i < notes.length - 1 ? notes[i + 1].midi - n.midi : 0;
          const outside = reached !== null && reached > at && reached < at + step;
          const state = reached === null || at > reached ? undefined : at === reached ? "now" : "past";
          return (
            <button
              key={i}
              type="button"
              style={{ flexGrow: step || 1, "--rise": at / 12 } as React.CSSProperties}
              data-state={state}
              data-kind={n.kind}
              aria-label={`Play ${n.name}, ${intervalName(n.degree).toLowerCase()}`}
              onPointerDown={(e) => { e.currentTarget.releasePointerCapture(e.pointerId); onPlay(n.midi, e.pointerId); }}
              onPointerEnter={(e) => { if (e.buttons) onPlay(n.midi, e.pointerId); }}
              onClick={(e) => { if (e.detail === 0) onPlay(n.midi); }}
            >
              <b>{n.name}</b>
              <span>{prettyDegree(n.degree)}</span>
              {outside && <em style={{ left: `${((reached - at) / step) * 100}%` }}>{plainName(home + reached)}<small> outside the scale</small></em>}
              {step > 0 && notes.length <= 9 && <i data-short={["", "H", "W", "W+H", "2W"][step]}>{stepName(step)}</i>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
