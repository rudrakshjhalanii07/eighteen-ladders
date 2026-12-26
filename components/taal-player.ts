"use client";

import { useEffect, useRef, useState } from "react";
import { audio, clock } from "@/lib/audio";
import { DrumLoop } from "@/lib/drum-loop";
import { strokesIn, type Cell, type Show, type Stroke } from "@/lib/tabla";
import type { Tuning } from "@/lib/tabla-sounds";

/** A stretch of a lesson: one cycle, played a number of times. */
export type Round = { cells: Cell[]; claps: string[]; bpm: number; rounds: number; show?: Show; clap?: boolean; tuning?: Tuning; /** Starts with a full Dha, as after a tihai. */ land?: boolean; run?: () => void };
const FINE = 4;

/** Plays cycles inside the lessons and the guide, and says which matra is sounding. */
export function useTaalPlayer() {
  const [playing, setPlaying] = useState<{ id: string; at: number } | null>(null);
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

  function play(id: string, rounds: Round[]) {
    silence();
    audio.wake();
    setPlaying({ id, at: -1 });
    let section = 0;
    let round = -1;
    const now = () => rounds[section];
    const made = new DrumLoop(
      () => now().cells.length * FINE,
      () => 60 / now().bpm / FINE,
      (step, t, seconds) => {
        const { cells, claps, show, clap, tuning, land } = now();
        const at = step / FINE;
        const strokes = land && round === 0 && step === 0 ? [{ stroke: "na" as const, at, vel: 1 }, { stroke: "ge" as const, at, vel: 1 }] : strokesIn(cells, at, at + 1 / FINE, show);
        strokes.forEach((s) => audio.tabla(s.stroke, t + (s.at - at) * FINE * seconds, s.vel, tuning));
        if (step % FINE === 0) {
          const cell = cells[at];
          const sign = cell.first ? claps[cell.group] : null;
          if (clap) { if (sign && sign !== "0") audio.clap(t, sign === "X" ? 0.8 : 0.55); else audio.click(t, false); }
        }
        later(t, () => setPlaying({ id, at }));
      },
      (_, t) => {
        round++;
        if (round >= now().rounds) {
          if (section === rounds.length - 1) { made.stop(); later(t + 0.3, () => setPlaying(null)); return; }
          section++;
          round = 0;
        }
        const { run } = now();
        if (round === 0 && run) later(t, run);
      },
    );
    loop.current = made;
    made.start(0.12);
  }
  /** A few single strokes, for hearing one syllable on its own. */
  function tap(id: string, hits: { stroke: Stroke; t: number; vel?: number }[], tuning?: Tuning) {
    silence();
    audio.wake();
    setPlaying({ id, at: -1 });
    const begin = clock() + 0.06;
    hits.forEach((h) => audio.tabla(h.stroke, begin + h.t, h.vel ?? 0.85, tuning));
    later(begin + (hits.at(-1)?.t ?? 0) + 0.7, () => setPlaying(null));
  }
  return { playing, play, tap, hush };
}
