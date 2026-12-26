import { HANDS, STROKE, strokesOf, type Cell } from "@/lib/tabla";
import { useAt } from "@/lib/tabla-machine";

/** The rings from the outside in: right hand, left hand. */
const RINGS = HANDS.map((h, i) => ({ ...h, outer: 80 - i * 19, inner: 63 - i * 19 }));
const point = (r: number, a: number) => `${(100 + Math.sin(a) * r).toFixed(2)} ${(100 - Math.cos(a) * r).toFixed(2)}`;
function slice(from: number, to: number, inner: number, outer: number) {
  const wide = to - from > Math.PI ? 1 : 0;
  return `M${point(outer, from)}A${outer} ${outer} 0 ${wide} 1 ${point(outer, to)}L${point(inner, to)}A${inner} ${inner} 0 ${wide} 0 ${point(inner, from)}Z`;
}

type Props = { cells: Cell[]; claps: string[]; center: string; hint?: string; label: string; /** Shows a plain ring that gives nothing away. */ secret?: boolean };
/** A taal is a circle: its last count leads straight back to sam, at the top. */
export default function TaalWheel({ cells, claps, at, center, hint, label, secret }: Props & { at: number }) {
  const turn = (Math.PI * 2) / cells.length;
  const now = at < 0 ? -1 : Math.floor(at);
  return (
    <svg className="wheel taal-wheel" viewBox="0 0 200 200" role="img" aria-label={label}>
      {RINGS.map((ring) => cells.flatMap((c, i) => c.parts.map((p, k) => {
        const stroke = secret ? undefined : strokesOf(p.bol).find((s) => STROKE[s].hand === ring.id);
        const lastPart = k === c.parts.length - 1;
        const next = cells[(i + 1) % cells.length];
        // A wider gap marks where each section begins.
        const from = p.at * turn + (k ? 0.006 : c.first && !secret ? 0.045 : 0.013);
        const to = (p.at + p.len) * turn - (lastPart ? (next.first && !secret ? 0.045 : 0.013) : 0.006);
        return <path key={`${ring.id}${i}-${k}`} d={slice(from, to, ring.inner, ring.outer)} data-kind={stroke ? ring.kind : undefined} data-hit={stroke ? (STROKE[stroke].ring === "closed" ? "g" : "x") : undefined} data-now={(i === now && at >= p.at - 0.01 && at < p.at + p.len - 0.01) || undefined} />;
      })))}
      {!secret && cells.map((c, i) => c.first && (
        <text key={i} x={100 + Math.sin((i + 0.5) * turn) * 91} y={100 - Math.cos((i + 0.5) * turn) * 91 + 4.5} textAnchor="middle" className="wheel-clap" data-sign={claps[c.group]}>{claps[c.group] === "X" ? "×" : claps[c.group]}</text>
      ))}
      <text x="100" y={hint ? 104 : 110} textAnchor="middle" className="wheel-name">{center}</text>
      {hint && <text x="100" y="119" textAnchor="middle" className="wheel-hint">{hint}</text>}
    </svg>
  );
}
/** The same wheel, following the taal that is playing on the page. */
export function LiveTaalWheel(props: Props) { return <TaalWheel {...props} at={useAt()} />; }
