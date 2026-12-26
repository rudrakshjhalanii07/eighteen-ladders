import { LANES, PARTS, DRUMS, countsOf, hitAt, stepsIn, type Hit, type Meter, type Pattern } from "@/lib/drums";
import { useStep } from "@/lib/drum-machine";

/** The rings from the outside in: cymbals, snare and toms, kick. */
const RINGS = PARTS.map((p, i) => ({ ...p, outer: 98 - i * 21, inner: 79 - i * 21 }));
const RANK: Hit[] = ["g", "x", "d", "t", "X"];

const point = (r: number, a: number) => `${(100 + Math.sin(a) * r).toFixed(2)} ${(100 - Math.cos(a) * r).toFixed(2)}`;
function slice(from: number, to: number, inner: number, outer: number) {
  return `M${point(outer, from)}A${outer} ${outer} 0 0 1 ${point(outer, to)}L${point(inner, to)}A${inner} ${inner} 0 0 0 ${point(inner, from)}Z`;
}

/** A bar bent into a circle, because a beat has no end: the last step leads straight back to the first. */
export default function BeatWheel({ pattern, meter, step, center, hint, label, secret }: {
  pattern: Pattern; meter: Meter; step: number; center: string; hint?: string; label: string;
  /** Shows the shape of the bar without giving away what is played. */
  secret?: boolean;
}) {
  const total = stepsIn(meter);
  const counts = countsOf(meter);
  const turn = (Math.PI * 2) / total;
  return (
    <svg className="wheel" viewBox="0 0 200 200" role="img" aria-label={label}>
      {RINGS.map((ring) => counts.map((c, i) => {
        const hits = secret ? [] : LANES.filter((l) => DRUMS[l].part === ring.id).flatMap((l) => hitAt(pattern, l, i) ?? []);
        const hit = hits.sort((a, b) => RANK.indexOf(b) - RANK.indexOf(a))[0];
        // A wider gap marks where each beat begins.
        const from = i * turn + (c.on ? 0.032 : 0.011);
        const to = (i + 1) * turn - (counts[(i + 1) % total].on ? 0.032 : 0.011);
        return <path key={`${ring.id}${i}`} d={slice(from, to, ring.inner, ring.outer)} data-kind={hit ? ring.kind : undefined} data-hit={hit} data-on={c.on || undefined} data-now={i === step || undefined} />;
      }))}
      <text x="100" y={hint ? 99 : 107} textAnchor="middle" className="wheel-name">{center}</text>
      {hint && <text x="100" y="115" textAnchor="middle" className="wheel-hint">{hint}</text>}
    </svg>
  );
}

/** A wheel that stands still. */
export function StillWheel(props: Omit<React.ComponentProps<typeof BeatWheel>, "step">) {
  return <BeatWheel {...props} step={-1} />;
}
/** The same wheel, following the beat that is playing on the page. */
export function LiveWheel(props: Omit<React.ComponentProps<typeof BeatWheel>, "step">) {
  return <BeatWheel {...props} step={useStep()} />;
}
