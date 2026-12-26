import { FLUTE_KEYS, HOLES, type FluteKey, type Hole } from "@/lib/flute";

/** Where each key sits in the diagram: how far along the flute, and how far to the player's side of it. */
const PLACE: Partial<Record<FluteKey, { at: number; side: number; long?: number }>> = {
  l1: { at: 13, side: 0 }, l2: { at: 32, side: 0 }, l3: { at: 51, side: 0 }, t: { at: 20, side: 15, long: 15 }, gs: { at: 58, side: -15, long: 13 },
  r1: { at: 80, side: 0 }, r2: { at: 99, side: 0 }, r3: { at: 118, side: 0 }, d1: { at: 89.5, side: -15, long: 14 }, d2: { at: 108.5, side: -15, long: 14 },
  eb: { at: 124, side: 15, long: 12 }, cs: { at: 138, side: 15, long: 9 }, c: { at: 149, side: 15, long: 9 },
};

/** The same for the holes of the bansuri. */
const HOLE_AT: Record<Hole, number> = { h1: 14, h2: 36, h3: 58, h4: 88, h5: 110, h6: 132 };

/**
 * A fingering as flute books print it: filled keys are held down. Upright it has the mouth end on top, and
 * `flat` lays it the way the flute lies in front of the player, with room for the names of the fingers.
 */
export default function Grip({ keys, holes, hard, flat, bare, kind, label }: { keys: FluteKey[]; /** Draws the six holes of a bansuri in place of keys. */ holes?: boolean; /** Adds the plus that asks for a stronger breath. */ hard?: boolean; flat?: boolean; /** Leaves out the names of the fingers, where they would be too small to read. */ bare?: boolean; kind?: string; label?: string }) {
  const spot = (at: number, side: number) => (flat ? [at, 24 + side] : [24 - side, at]);
  const middle = holes ? 73 : 66;
  const [ax, ay] = spot(middle, -9);
  const [bx, by] = spot(middle, 9);
  const [px, py] = spot(151, 0);
  return (
    <svg className="grip" data-flat={flat || undefined} data-kind={kind} viewBox={flat ? "0 0 158 48" : "0 0 48 158"} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <line x1={ax} y1={ay} x2={bx} y2={by} />
      {holes && HOLES.map(({ id, short }) => {
        const [x, y] = spot(HOLE_AT[id], 0);
        const half = keys.includes(`${id}-half`);
        const on = keys.includes(id);
        return (
          <g key={id} data-on={on || undefined}>
            <circle cx={x} cy={y} r={8.6} />
            {/* The finger is rolled towards the player and leaves the far side of the hole open. */}
            {half && <path d={flat ? `M${x - 8.6} ${y}a8.6 8.6 0 0 0 17.2 0z` : `M${x} ${y - 8.6}a8.6 8.6 0 0 0 0 17.2z`} />}
            {flat && !bare && <text x={x} y={y + 3} data-half={half || undefined}>{short}</text>}
          </g>
        );
      })}
      {hard && <path className="grip-hard" d={`M${px - 4} ${py}h8M${px} ${py - 4}v8`} />}
      {!holes && FLUTE_KEYS.map(({ id, short }) => {
        const { at, side, long } = PLACE[id]!;
        const on = keys.includes(id);
        // The trill keys are for two very high notes, so they stay out of every other picture.
        if ((id === "d1" || id === "d2") && !on) return null;
        const [x, y] = spot(at, side);
        const [w, h] = flat ? [long ?? 0, 8] : [8, long ?? 0];
        return (
          <g key={id} data-on={on || undefined}>
            {long ? <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={3.6} /> : <circle cx={x} cy={y} r={7.6} />}
            {flat && !bare && <text x={x} y={y + (long ? 2.3 : 3)} data-small={long ? "" : undefined}>{short}</text>}
          </g>
        );
      })}
    </svg>
  );
}
