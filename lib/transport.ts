import { clock } from "./audio";

const AHEAD = 0.12;

/** A steady beat that keeps its place when the tempo changes. */
export class Transport {
  playing = false;
  private origin = 0;
  private next = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private heldAt = 0;

  constructor(private bpm: number, private onBeat: (beat: number, t: number, seconds: number) => void) {}

  get seconds() { return 60 / this.bpm; }

  start(beat = 0) {
    this.origin = clock() + 0.08 - beat * this.seconds;
    this.next = beat;
    this.run();
  }
  private run() {
    clearInterval(this.timer);
    this.playing = true;
    this.timer = setInterval(this.schedule, 25);
    this.schedule();
  }
  stop() {
    this.playing = false;
    this.heldAt = clock();
    clearInterval(this.timer);
  }
  /** Continues from where stop() left off and returns how long the gap was. */
  resume() {
    const gap = clock() - this.heldAt;
    this.origin += gap;
    this.run();
    return gap;
  }

  setBpm(bpm: number) {
    const now = clock();
    const position = (now - this.origin) / this.seconds;
    this.bpm = bpm;
    this.origin = now - position * this.seconds;
  }

  /** The first beat at or after a moment. */
  beatAfter = (t: number) => this.origin + Math.ceil((t - this.origin) / this.seconds) * this.seconds;

  private schedule = () => {
    const now = clock();
    for (;;) {
      const t = this.origin + this.next * this.seconds;
      if (t > now + AHEAD) return;
      if (t > now - 0.1) this.onBeat(this.next, t, this.seconds);
      this.next++;
    }
  };
}
