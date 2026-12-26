"use client";

import { useEffect, useRef, useState } from "react";
import { audio, clock } from "@/lib/audio";
import { DrumLoop } from "@/lib/drum-loop";
import { countsOf, stepsIn, strokesAt, type Lane, type Meter, type Pattern } from "@/lib/drums";
import type { Kit } from "@/lib/drum-sounds";

/** A stretch of music in a lesson. `end` replaces the last bar from one step onwards, as a fill does. */
export type Section = { pattern: Pattern; meter: Meter; bpm: number; bars: number; swing?: number; kit?: Kit; click?: boolean; crash?: boolean; end?: { from: number; pattern: Pattern }; run?: () => void };

/** Plays beats inside the lessons and the guide, and says which step is sounding. */
export function useBeatPlayer() {
  const [playing, setPlaying] = useState<{ id: string; step: number } | null>(null);
  const loop = useRef<DrumLoop | null>(null);
  const timers = useRef<number[]>([]);

  function silence() {
    loop.current?.stop();
    timers.current.forEach(clearTimeout);
    timers.current = [];
    audio.cancel();
  }
  useEffect(() => {
    const [running, waiting] = [loop, timers];
    return () => { running.current?.stop(); waiting.current.forEach(clearTimeout); audio.cancel(); };
  }, []);

  function hush() { silence(); setPlaying(null); }
  const later = (t: number, run: () => void) => timers.current.push(window.setTimeout(run, Math.max(0, (t - clock()) * 1000)));

  function play(id: string, sections: Section[]) {
    silence();
    audio.wake();
    setPlaying({ id, step: -1 });
    let at = 0;
    let bar = -1;
    const now = () => sections[at];
    const made = new DrumLoop(
      () => stepsIn(now().meter),
      () => 60 / now().bpm / now().meter.quarter,
      (step, t, seconds) => {
        const { pattern, meter, swing = 0.5, kit, click, crash, end } = now();
        const ending = end && bar === now().bars - 1 && step >= end.from;
        strokesAt(ending ? end.pattern : pattern, meter, step, t, seconds, swing).forEach((s) => audio.drum(s.lane, s.t, s.vel, kit));
        if (crash && bar === 0 && step === 0) audio.drum("crash", t, 0.85, kit);
        const { on, beat } = countsOf(meter)[step];
        if (click && on) audio.click(t, beat === 0);
        later(t, () => setPlaying({ id, step }));
      },
      (_, t) => {
        bar++;
        if (bar >= now().bars) {
          if (at === sections.length - 1) { made.stop(); later(t + 0.25, () => setPlaying(null)); return; }
          at++;
          bar = 0;
        }
        const { run } = now();
        if (bar === 0 && run) later(t, run);
      },
    );
    loop.current = made;
    made.start(0.12);
  }
  /** A few single hits, for hearing one drum on its own. */
  function tap(id: string, hits: { lane: Lane; t: number; vel?: number }[], kit?: Kit) {
    silence();
    audio.wake();
    setPlaying({ id, step: -1 });
    const begin = clock() + 0.06;
    hits.forEach((h) => audio.drum(h.lane, begin + h.t, h.vel ?? 0.85, kit));
    later(begin + (hits.at(-1)?.t ?? 0) + 0.7, () => setPlaying(null));
  }
  return { playing, play, tap, hush };
}
