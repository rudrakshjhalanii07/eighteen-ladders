import { intervalName, semitone, type Chord } from "@/lib/scales";
import { TONES } from "@/lib/page";

/** The notes of the chord being shown, in the place and the shape of the scale's staircase. */
export default function ChordCard({ chord, onPlay }: { chord: Chord; onPlay: (pc: number) => void }) {
  return (
    <div className="ruler-box">
      <div className="ruler chord-card" role="group" aria-label={`Notes of ${chord.full}`}>
        {chord.tones.map((t, i) => {
          const name = i ? intervalName(t.degree) : "Root";
          return (
            <button key={t.pc} type="button" data-kind={TONES[i]} style={{ flexGrow: 1, "--rise": semitone(t.degree) / 12 } as React.CSSProperties} aria-label={`Play ${t.name}, ${name.toLowerCase()}`} onClick={() => onPlay(t.pc)}>
              <b>{t.name}</b>
              <span>{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
