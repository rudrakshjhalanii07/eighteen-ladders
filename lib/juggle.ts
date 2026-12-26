import type { Point } from "./keys";

export type BallView = {
  at: Point;
  scale: number;
  /** The flight still ahead of the ball, and how close it is to landing (0 to 1). */
  flight?: { bar: number; from: Point; to: Point; peak: number; p: number; near: number; /** Lands before all the others, so it is the one to play. */ next: boolean };
};

type Ball = { state: "air" | "drop"; from: Point; bar: number; t0: number; t1: number; peak: number };

/** Higher than this and a ball would leave the top of the stage. */
const HIGHEST = 2.4;
/** Seconds the first ball is in the air, enough to see where it is going. */
const FIRST = 2.4;
const EARLY = 0.2;
const LATE = 0.2;
export const DROPS = 3;

const PATTERNS = ["Step by step", "In thirds", "Chord leaps", "Free movement"];
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

export const arc = (f: { from: Point; to: Point; peak: number }, p: number): Point => ({
  x: mix(f.from.x, f.to.x, p),
  y: mix(f.from.y, f.to.y, p) + 4 * f.peak * p * (1 - p),
  z: mix(f.from.z, f.to.z, p),
});

/** How many balls are in the air after so many catches. */
export const ballsAfter = (catches: number) => (catches < 8 ? 1 : catches < 24 ? 2 : catches < 60 ? 3 : 4);

/** A ball that hangs over a note until the run begins. */
export function waiting(to: Point, now: number, still: boolean): BallView {
  const at = { x: to.x, y: to.y + 1 + (still ? 0 : Math.sin(now * 2.6) * 0.14), z: to.z };
  return { at, scale: 1, flight: { bar: 0, from: at, to, peak: 0, p: 0, near: 0.75, next: true } };
}

/**
 * One landing per beat, however many balls are in the air, so the player always
 * hears a single line: the current pattern moving through the scale.
 */
export class Juggle {
  balls: Ball[] = [];
  catches = 0;
  drops = 0;
  misses = new Map<number, number>();
  private last = 0;
  private cursor = 0;
  private pattern = -1;
  private line: number[] = [];
  private previous = -1;
  private thrown = 0;

  constructor(private keys: Point[], private beatAfter: (t: number) => number, private first: Point) {}

  get ballCount() { return ballsAfter(this.catches); }
  get patternIndex() { return this.catches < 14 ? 0 : this.catches < 30 ? 1 : this.catches < 46 ? 2 : 3; }
  get patternName() { return PATTERNS[this.patternIndex]; }
  get over() { return this.drops >= DROPS; }

  /** Changes scale or key mid-run. Balls in the air bend towards the new notes. */
  retune(keys: Point[]) {
    this.keys = keys;
    this.pattern = -1;
    this.balls.forEach((b) => { b.bar = Math.min(b.bar, keys.length - 1); });
    this.previous = Math.min(this.previous, keys.length - 1);
    this.misses.clear();
  }

  private nextBar() {
    const n = this.keys.length;
    if (this.pattern !== this.patternIndex) {
      this.pattern = this.patternIndex;
      this.cursor = 0;
      const up = this.keys.map((_, i) => i);
      const there = (a: number[]) => [...a, ...a.slice(1, -1).reverse()];
      if (this.pattern === 0) this.line = there(up);
      if (this.pattern === 1) this.line = there(up.slice(0, -2).flatMap((i) => [i, i + 2]));
      if (this.pattern === 2) this.line = there([...up.filter((i) => i % 2 === 0 && i < n - 1).slice(0, 3), n - 1]);
    }
    let bar =
      this.pattern < 3
        ? this.line[this.cursor++ % this.line.length]
        : Math.max(0, Math.min(n - 1, this.previous + Math.round((Math.random() - 0.5) * 7)));
    if (bar === this.previous) bar = bar === n - 1 ? bar - 1 : bar + 1;
    this.previous = bar;
    return bar;
  }

  private send(now: number, from: Point, minFlight: number) {
    // Half a beat of slack absorbs rounding when the tempo has just changed.
    const t1 = Math.max(this.beatAfter(this.last + 0.05), this.beatAfter(now + minFlight));
    this.last = t1;
    this.balls.push({ state: "air", from, bar: this.nextBar(), t0: now, t1, peak: Math.min(HIGHEST, 0.8 + 0.85 * (t1 - now) ** 1.1) });
  }

  tick(now: number) {
    const dropped: number[] = [];
    for (const b of this.balls) {
      if (b.state !== "air" || now <= b.t1 + LATE) continue;
      b.state = "drop";
      b.t0 = now;
      if (this.over) continue;
      this.drops++;
      this.misses.set(b.bar, (this.misses.get(b.bar) ?? 0) + 1);
      dropped.push(b.bar);
    }
    this.balls = this.balls.filter((b) => (b.state === "air" ? !this.over : now - b.t0 < 0.9));
    while (!this.over && this.balls.filter((b) => b.state === "air").length < this.ballCount) {
      if (!this.thrown++) { this.send(now, this.first, FIRST); continue; }
      // In from above the outer notes, which are in view on every screen.
      const edge = this.keys[this.thrown % 2 ? this.keys.length - 1 : 0];
      this.send(now, { x: edge.x, y: edge.y + 2, z: edge.z }, 1.6);
    }
    return dropped;
  }

  press(bar: number, now: number) {
    if (this.over) return null;
    const ball = this.balls
      .filter((b) => b.state === "air" && b.bar === bar && now > b.t1 - EARLY && now <= b.t1 + LATE)
      .sort((a, b) => a.t1 - b.t1)[0];
    if (!ball) return null;
    const from = this.place(ball, now);
    this.balls = this.balls.filter((b) => b !== ball);
    this.catches++;
    this.send(now, from, 0.4);
    return { offset: now - ball.t1 };
  }

  shift(by: number) {
    this.last += by;
    this.balls.forEach((b) => { b.t0 += by; b.t1 += by; });
  }

  private place(b: Ball, now: number): Point {
    const to = this.keys[b.bar];
    if (b.state === "drop") {
      const t = now - b.t0;
      return { x: to.x, y: to.y + 1.6 * t - 8 * t * t, z: to.z + 5 * t };
    }
    return arc({ from: b.from, to, peak: b.peak }, Math.min(1, Math.max(0, (now - b.t0) / (b.t1 - b.t0))));
  }

  view(now: number): BallView[] {
    const soonest = Math.min(...this.balls.filter((b) => b.state === "air").map((b) => b.t1));
    return this.balls.map((b) => ({
      at: this.place(b, now),
      scale: b.state === "drop" ? Math.max(0, 1 - (now - b.t0) / 0.9) : 1,
      flight:
        b.state === "air"
          ? {
              bar: b.bar, from: b.from, to: this.keys[b.bar], peak: b.peak,
              p: Math.min(1, Math.max(0, (now - b.t0) / (b.t1 - b.t0))),
              near: Math.max(0, 1 - Math.max(0, b.t1 - now) / 0.7), next: b.t1 === soonest,
            }
          : undefined,
    }));
  }
}
