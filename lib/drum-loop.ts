import { clock } from "./audio";

const AHEAD = 0.12;

/**
 * Walks round a bar step by step, slightly ahead of the sound. Length and speed are read afresh
 * on every step, so a new beat or tempo can come in without stopping.
 */
export class DrumLoop {
  playing = false;
  private timer: ReturnType<typeof setInterval> | undefined;
  private at = 0;
  private step = 0;
  private bar = 0;

  constructor(
    private steps: () => number,
    private seconds: () => number,
    private onStep: (step: number, t: number, seconds: number, bar: number) => void,
    /** Runs just before the first step of every bar, which is the moment to change what is played. */
    private onBar?: (bar: number, t: number) => void,
  ) {}

  /** Begins at the first step and returns the time it will sound. */
  start(delay = 0.1) {
    clearInterval(this.timer);
    this.playing = true;
    this.step = this.bar = 0;
    const begin = (this.at = clock() + delay);
    this.timer = setInterval(this.schedule, 25);
    this.schedule();
    return begin;
  }
  stop() {
    this.playing = false;
    clearInterval(this.timer);
  }

  private schedule = () => {
    const now = clock();
    // After a long pause, such as a tab that slept, carry on from here instead of catching up.
    if (this.at < now - 0.2) this.at = now + 0.05;
    while (this.playing && this.at <= now + AHEAD) {
      if (this.step === 0) this.onBar?.(this.bar, this.at);
      if (!this.playing) return;
      const seconds = this.seconds();
      this.onStep(this.step, this.at, seconds, this.bar);
      this.at += seconds;
      if (++this.step >= this.steps()) { this.step = 0; this.bar++; }
    }
  };
}
