/** Neighbours are a fifth apart, so keys that share the most notes sit side by side. */
export const FIFTHS = Array.from({ length: 12 }, (_, i) => (i * 7) % 12);

const OUTER = 98;
const INNER = 58;
const at = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
};
const wedge = (i: number) => {
  const mid = i * 30;
  // The gap is the same width in pixels at both edges, so the spokes stay parallel.
  const o = 15 - 0.95;
  const n = 15 - 0.95 * (OUTER / INNER);
  return `M${at(OUTER, mid - o)}A${OUTER} ${OUTER} 0 0 1 ${at(OUTER, mid + o)}L${at(INNER, mid + n)}A${INNER} ${INNER} 0 0 0 ${at(INNER, mid - n)}Z`;
};

export default function KeyDial({ names, root, inScale, onPick }: { names: string[]; root: number; inScale: number[]; onPick: (pc: number) => void }) {
  return (
    <svg className="dial" viewBox="0 0 200 200" role="group" aria-label="Key, arranged by fifths">
      {FIFTHS.map((pc, i) => {
        const [x, y] = at((OUTER + INNER) / 2, i * 30).split(" ");
        return (
          <g
            key={pc}
            role="button"
            tabIndex={0}
            aria-label={names[pc]}
            aria-pressed={pc === root}
            data-in={inScale.includes(pc) || undefined}
            onClick={() => onPick(pc)}
            onKeyDown={(e) => { if (e.key === "Enter") onPick(pc); }}
          >
            <path d={wedge(i)} />
            <text x={x} y={y} dy=".35em" textAnchor="middle">{names[pc]}</text>
          </g>
        );
      })}
      <text className="dial-key" x="100" y="93" dy=".35em" textAnchor="middle" aria-hidden="true">{names[root]}</text>
      <text className="dial-hint" x="100" y="130" textAnchor="middle" aria-hidden="true">↑ ↓</text>
    </svg>
  );
}
