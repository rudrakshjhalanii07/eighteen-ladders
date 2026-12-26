import { Canvas } from "./drum-sounds";
import type { Stroke } from "./tabla";

/** The small drum is tuned to the home note of the singer, so players own several. A smaller head sounds higher. */
export type Tuning = "low" | "middle" | "high";
export const TUNINGS: { id: Tuning; name: string; midi: number; /** Of the small drum, next to the usual one. */ size: number; line: string; more: string }[] = [
  { id: "low", name: "Low A♯", midi: 58, size: 1.1, line: "Low A♯: a wide drum with a dark, soft voice. It suits a low singing voice, or a sitar.", more: "A wide drum with a dark, soft voice. It suits a low singing voice, or a sitar." },
  { id: "middle", name: "C♯", midi: 61, size: 1, line: "C♯: the usual size, tuned for sitar, sarod and most men’s voices.", more: "The usual size, tuned for sitar, sarod and most men’s voices. If someone owns one tabla, it is likely this one." },
  { id: "high", name: "High F", midi: 65, size: 0.9, line: "High F: a narrow, tight drum that cuts through. It suits a higher voice, or a room full of dancers.", more: "A narrow, tight drum that cuts through. It suits a higher voice, or a room full of dancers." },
];
export const tuningOf = (id: Tuning) => TUNINGS.find((t) => t.id === id)!;
export const TABLA_TAKES = 3;
/** How loud each stroke sits in the mix, and where, as the player hears it. */
export const TABLA_MIX: Record<Stroke, { level: number; pan: number }> = {
  na: { level: 0.5, pan: 0.2 }, tin: { level: 0.44, pan: 0.2 }, tun: { level: 0.6, pan: 0.2 }, te: { level: 0.46, pan: 0.2 }, ge: { level: 0.95, pan: -0.2 }, ka: { level: 0.5, pan: -0.2 },
};

/**
 * The black spot weighs the skin down in the middle until its overtones line up as 1, 2, 3, 4, 5. That is what C. V. Raman
 * found in 1920, and why this drum sings a clear note when others only thud. The lowest of them sits about 7% too high.
 */
export function tablaSound(stroke: Stroke, tuning: Tuning, rate: number): Float32Array<ArrayBuffer> {
  const at = (seconds: number) => new Canvas(rate, seconds);
  const f = 440 * 2 ** ((tuningOf(tuning).midi - 69) / 12);
  // The finger never lands in quite the same place.
  const vary = () => 0.85 + Math.random() * 0.3;
  const low = f * 1.07;
  const slack = tuning === "low" ? 0.93 : tuning === "high" ? 1.08 : 1;
  switch (stroke) {
    // A resting finger holds the lowest tone back, so the octave and the fifth above it ring out.
    case "na":
      return at(1.5).tone(low, low, 1, 0.09, 0.2).tone(f * 2.01, f * 2, 0.02, 0.27, 1).tone(f * 3.015, f * 3, 0.02, 0.21, 0.72 * vary()).tone(f * 4, f * 4, 1, 0.12, 0.3 * vary()).tone(f * 5, f * 5, 1, 0.075, 0.17 * vary())
        .noise([["band", 3800, 0.8]], 0.0036, 1).noise([["high", 5200]], 0.009, 0.22).done(1.2);
    case "tin":
      return at(1.7).tone(low, low, 1, 0.24, 0.34).tone(f * 2, f * 2, 1, 0.36, 1).tone(f * 3, f * 3, 1, 0.17, 0.2 * vary()).tone(f * 4, f * 4, 1, 0.07, 0.07)
        .noise([["band", 2400, 0.8]], 0.0035, 0.32).done();
    case "tun":
      return at(1.9).tone(low * 1.025, low, 0.03, 0.4, 1, 0.0015).tone(f * 2, f * 2, 1, 0.13, 0.16 * vary()).tone(f * 3, f * 3, 1, 0.07, 0.06).noise([["low", 1200]], 0.009, 0.4).done(1.1);
    case "te":
      return at(0.22).tone(low * 1.1, low, 0.01, 0.019, 0.55).tone(f * 2.15, f * 2.05, 0.01, 0.015, 0.36 * vary()).noise([["band", 1500 * vary(), 0.7]], 0.011, 0.95).noise([["band", 3600, 0.8]], 0.005, 0.5).done(1.2);
    // The wrist leans into the skin just after the stroke, so the note swells upwards.
    case "ge":
      return at(2).tone(74 * slack, 97 * slack, 0.085, 0.4, 1, 0.002).tone(150 * slack, 195 * slack, 0.085, 0.13, 0.36).tone(240 * slack, 300 * slack, 0.06, 0.05, 0.16 * vary()).noise([["low", 620]], 0.013, 0.65).noise([["band", 1700, 0.8]], 0.004, 0.3).done(1.35);
    case "ka":
      return at(0.26).tone(176, 150, 0.01, 0.022, 0.5).noise([["band", 640 * vary(), 0.7]], 0.02, 1).noise([["band", 1900, 0.7]], 0.01, 0.55).noise([["high", 2800]], 0.005, 0.25).done(1.2);
  }
}
