import { DECKS, PADS, type Act, type Band, type DeckId } from "./dj";

/** Where everything sits on the console, in units of two centimetres. Shared by the model and the buttons that lie over it. */

export const BODY = { w: 24, d: 13, h: 2.3 };
/** Half the width of the mixer. The decks take the rest. */
export const MIXER = 3.35;
/** Everything that can be touched, with its middle, its size and its height above the panel. */
type Kind = "jog" | "platter" | "play" | "cue" | "sync" | "tempo" | "pad" | "beat" | "loop" | "half" | "double" | "echo" | "phones" | "fader" | "cross" | Band | "filter";
export type Part = { id: string; kind: Kind; deck: DeckId | 0; /** Which of the four pads in its row. */ n: number; x: number; z: number; w: number; d: number; h: number };
export const JOG = { r: 3.12, inner: 2.5 };
export const LONG = { tempo: 1.7, fader: 1.05, cross: 1.25 };
/** What the lower row of pads does: loops of so many beats. */
export const BEAT_LOOPS = [1, 2, 4, 8];
/** The plan of common two-channel controllers: loops and sync behind the platter, the pads in front of it, tempo at their right. */
export const PARTS: Part[] = [
  ...DECKS.flatMap((deck): Part[] => {
    // Both decks are laid out the same way round, as on real gear, so that the hands learn one map.
    const left = deck === 1 ? -BODY.w / 2 : MIXER;
    const side = deck === 1 ? -1 : 1;
    const at = (kind: Kind, x: number, z: number, w: number, d: number, h = 0.25, n = 0): Part => ({ id: `${deck}-${kind}${kind === "pad" || kind === "beat" ? n : ""}`, kind, deck, n, x, z, w, d, h });
    const part = (kind: Kind, x: number, z: number, w: number, d: number, h?: number, n?: number) => at(kind, left + x, z, w, d, h, n);
    return [
      part("jog", 4.3, -1.75, JOG.r * 2, JOG.r * 2, 0.6), part("platter", 4.3, -1.75, JOG.inner * 2, JOG.inner * 2, 0.95),
      part("loop", 0.95, -5.5, 1.05, 1.05), part("half", 0.85, -4.1, 0.94, 0.94), part("double", 0.85, -3.1, 0.94, 0.94), part("sync", 7.7, -5.5, 1.05, 1.05),
      part("cue", 1.05, 2.65, 1.5, 1.5), part("play", 1.05, 4.75, 1.5, 1.5),
      ...PADS.map((_, i) => part("pad", 2.7 + i * 1.33, 2.85, 1.25, 1.5, 0.25, i)), ...BEAT_LOOPS.map((_, i) => part("beat", 2.7 + i * 1.33, 4.55, 1.25, 1.5, 0.25, i)),
      part("tempo", 7.95, 3.55, 1, LONG.tempo * 2 + 0.7, 0.7),
      ...(["high", "mid", "low", "filter"] as const).map((k, i) => at(k, side * 1.45, -4.95 + i * 1.5, 1.2, 1.3, 0.8)),
      at("phones", side * 1.45, 0.95, 1.1, 0.72), at("echo", side * 2.7, 0.95, 0.95, 0.95),
      at("fader", side * 1.45, 3.3, 1.1, LONG.fader * 2 + 0.75, 0.7),
    ];
  }),
  { id: "cross", kind: "cross", deck: 0, n: 0, x: 0, z: 5.5, w: LONG.cross * 2 + 1.1, d: 0.95, h: 0.7 },
];
/** The solid shape of a control: its width and depth at the foot and at the top, each at its height. `face` is the height its mark is printed at. */
export type Solid = { round: boolean; at: [y: number, w: number, d: number][]; face: number };
export function solidOf({ kind, w, d }: Part): Solid {
  const round = (face: number, ...at: [y: number, r: number][]): Solid => ({ round: true, face, at: at.map(([y, r]) => [y, r * 2, r * 2]) });
  switch (kind) {
    case "jog": return round(0.9, [0.1, JOG.r], [0.4, JOG.r - 0.04], [0.62, JOG.r - 0.13], [0.95, JOG.inner + 0.07]);
    case "platter": return round(0.9, [0.95, JOG.inner]);
    case "play": case "cue": return round(0.17, [0, w / 2 - 0.06], [0.21, w / 2 - 0.09]);
    case "high": case "mid": case "low": case "filter": return round(0.98, [0, 0.465], [0.98, 0.24]);
    case "half": case "double": return round(0.12, [0.04, 0.42], [0.12, 0.35]);
    case "loop": case "sync": case "echo": return round(0.235, [0.04, 0.47], [0.2, 0.4]);
    case "phones": return { round: false, face: 0.19, at: [[0.03, w - 0.14, d - 0.14], [0.19, w - 0.24, d - 0.24]] };
    case "pad": case "beat": return { round: false, face: 0.25, at: [[0, w - 0.02, d - 0.02], [0.13, w - 0.02, d - 0.02], [0.25, w - 0.14, d - 0.14]] };
    // The whole way a slider can go, up to the top of its cap.
    case "cross": return { round: false, face: 0.75, at: [[0, w, d], [0.75, w - 0.5, 0.74]] };
    default: return { round: false, face: 0.75, at: [[0, w, d], [0.75, 0.74, d - 0.2]] };
  }
}
export const partOf = (id: string) => PARTS.find((p) => p.id === id)!;

/** What a phone shows at a time: all of it would be too small to touch. A deck comes with its own half of the mixer, which together have about the shape of the screen. */
export type View = "all" | "one" | "mixer" | "two";
export const VIEWS: Record<View, [from: number, to: number]> = { all: [-BODY.w / 2, BODY.w / 2], one: [-BODY.w / 2, 0], mixer: [-4.2, 4.2], two: [0, BODY.w / 2] };


/** The controls that an action needs, so that the next thing to touch can light up. */
export function partsFor(a: Act): string[] {
  switch (a.do) {
    case "play": return [`${a.on}-play`];
    case "set": return [`${a.on}-${a.what}`];
    case "cross": return ["cross"];
    case "tempo": return ["2-tempo"];
    case "phase": return ["2-jog"];
    case "loop": return [`${a.on}-${a.beats === null || a.beats === 4 ? "loop" : "half"}`];
    case "pad": return [`${a.on}-pad${(PADS as readonly string[]).indexOf(a.place)}`];
    case "echo": return [`${a.on}-echo`];
    case "spin": case "scratch": return [`${a.on}-platter`];
    default: return [];
  }
}
