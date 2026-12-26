import type { Lane } from "./drums";

/** Every drum is worked out from scratch, the way the strings of the guitar are. Nothing is a recording. */
export type Kit = "studio" | "jazz" | "brushes" | "machine" | "nine";
export const KITS: { id: Kit; name: string; line: string; more: string }[] = [
  { id: "studio", name: "Studio", line: "Studio: a modern kit, tuned low and dampened. Punchy, for rock, funk and pop.", more: "A modern kit, tuned low and dampened. Every hit is short and punchy, so it suits rock, funk and pop." },
  { id: "jazz", name: "Jazz", line: "Jazz: smaller drums, tuned high and left to ring, with darker cymbals.", more: "Smaller drums, tuned high and left to ring, with darker cymbals. The kick sounds a note instead of a thud." },
  { id: "brushes", name: "Brushes", line: "Brushes: a jazz kit played with fans of thin wire. Soft, for ballads and waltzes.", more: "A jazz kit, played with fans of thin wire in place of sticks. Each hit lands as a soft slap and drags across the skin, so it suits ballads, waltzes and bossa nova." },
  { id: "machine", name: "808", line: "808: an electronic kit in the style of 1980, with a long, deep kick.", more: "An electronic kit in the style of Roland's drum machine of 1980. Its long, deep kick became the bass line of hip-hop and trap." },
  { id: "nine", name: "909", line: "909: an electronic kit in the style of 1983, with a hard, short kick. The sound of house and techno.", more: "An electronic kit in the style of Roland's drum machine of 1983. The kick is short and hard and the hi-hats are bright and gritty. House and techno were built on it, so try it with disco." },
];
/** How much of the room is heard round each kit. Machines were plugged straight into the desk. */
export const ROOM: Record<Kit, number> = { studio: 0.34, jazz: 0.42, brushes: 0.5, machine: 0.07, nine: 0.12 };
/** How many versions of each drum there are, so that a run of hits doesn't sound like one hit copied. Real machines did repeat exactly. */
export const takesOf = (lane: Lane, kit: Kit) => (kit === "machine" || kit === "nine" ? 1 : lane === "crash" || lane === "ride" || lane === "open" ? 2 : 3);

/** How loud each drum sits in the mix, and where, from left to right as the drummer hears it. */
export const MIX: Record<Lane, { level: number; pan: number }> = {
  crash: { level: 0.42, pan: -0.4 }, ride: { level: 0.34, pan: 0.42 }, open: { level: 0.3, pan: -0.32 }, hat: { level: 0.3, pan: -0.32 },
  tom1: { level: 0.72, pan: -0.18 }, tom2: { level: 0.74, pan: 0.16 }, tom3: { level: 0.8, pan: 0.38 },
  snare: { level: 0.66, pan: -0.06 }, rim: { level: 0.5, pan: -0.1 }, kick: { level: 1, pan: 0 }, pedal: { level: 0.24, pan: -0.32 },
};

type Shape = "low" | "high" | "band";
/** A two-pole filter, run over the samples in place. */
function filter(x: Float32Array, rate: number, shape: Shape, f: number, q = 0.707) {
  const w = (2 * Math.PI * Math.min(f, rate * 0.45)) / rate;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  const [b0, b1, b2] = shape === "low" ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2] : shape === "high" ? [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2] : [alpha, 0, -alpha];
  const a0 = 1 + alpha;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] + b1 * x1 + b2 * x2 + 2 * cos * y1 - (1 - alpha) * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y;
    x[i] = y;
  }
  return x;
}

export class Canvas {
  data: Float32Array<ArrayBuffer>;
  constructor(private rate: number, seconds: number) { this.data = new Float32Array(Math.ceil(rate * seconds)); }
  /** A tone whose pitch falls from `from` to `to`, as a drum head does when it is struck hard. */
  tone(from: number, to: number, bend: number, decay: number, level: number, attack = 0.001) {
    let phase = 0;
    for (let i = 0; i < this.data.length; i++) {
      const t = i / this.rate;
      phase += (2 * Math.PI * (to + (from - to) * Math.exp(-t / bend))) / this.rate;
      this.data[i] += Math.sin(phase) * level * Math.min(1, t / attack) * Math.exp(-t / decay);
    }
    return this;
  }
  /** Filtered noise: the wires of a snare, the snap of a stick, the wash of a cymbal. */
  noise(bands: [Shape, number, number?][], decay: number, level: number, attack = 0.0005, late = 0) {
    const n = new Float32Array(this.data.length);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    bands.forEach(([shape, f, q]) => filter(n, this.rate, shape, f, q));
    for (let i = 0; i < n.length; i++) {
      const t = i / this.rate - late;
      if (t > 0) this.data[i] += n[i] * level * Math.min(1, t / attack) * Math.exp(-t / decay);
    }
    return this;
  }
  /**
   * A drum head with air behind it. Its overtones don't line up into a chord, which is why a drum has a pitch but no clear note.
   * `edge` is how far from the middle it was struck: the middle is all weight, the edge all ring.
   */
  head(f: number, bend: number, decay: number, level: number, edge: number, attack = 0.0008) {
    const modes: [number, number, number][] = [[1, 1, 1], [1.5, edge * 0.75, 0.62], [1.98, edge * 0.5, 0.44], [2.3, 0.3, 0.2], [2.44, edge * 0.34, 0.33], [2.92, edge * 0.24, 0.24], [3.6, 0.13, 0.13]];
    for (const [ratio, size, life] of modes) {
      const own = f * ratio * (ratio > 1 ? 1 + (Math.random() - 0.5) * 0.012 : 1);
      this.tone(own * bend, own, 0.014 + 0.012 / ratio, decay * life, level * size * (ratio > 1 ? 0.8 + Math.random() * 0.4 : 1), attack);
    }
    // No drum is tuned perfectly evenly, so the lowest note beats slowly against itself.
    return this.tone(f * bend * 1.013, f * 1.013, 0.026, decay * 0.8, level * 0.2, attack);
  }
  /**
   * Bronze rings at hundreds of pitches that belong to no one note. The high ones die first.
   * `bloom` is the time the energy takes to climb from the low rings to the high ones, which is the swell after a hit.
   */
  metal(low: number, high: number, count: number, decay: number, level: number, tilt = 0.5, bloom = 0) {
    const { data, rate } = this;
    for (let k = 0; k < count; k++) {
      const part = (k + Math.random()) / count;
      const f = low * (high / low) ** part;
      const life = decay * (low / f) ** tilt * (0.6 + 0.8 * Math.random());
      const size = (level / Math.sqrt(count)) * (0.35 + 1.3 * Math.random() ** 2) * (0.35 + part);
      // Each ring is a resonator that needs two multiplications a sample, so a cymbal can afford hundreds.
      const turn = (2 * Math.PI * Math.min(f, rate * 0.45)) / rate;
      const keep = Math.exp(-1 / (rate * life));
      const a = 2 * keep * Math.cos(turn);
      const b = keep * keep;
      const phase = Math.random() * 2 * Math.PI;
      let y2 = Math.sin(phase - turn) / keep;
      let y1 = Math.sin(phase);
      const rise = bloom * part;
      const still = rise ? Math.exp(-1 / (rate * rise)) : 0;
      let closed = 1;
      const end = Math.min(data.length, Math.ceil(rate * life * 6.5));
      for (let i = 0; i < end; i++) {
        closed *= still;
        data[i] += y1 * size * (1 - closed);
        const y = a * y1 - b * y2;
        y2 = y1;
        y1 = y;
      }
    }
    return this;
  }
  /** Rounds every sample to a few levels, as the small memory chips of the 1980s did. */
  crush(bits: number) {
    const peak = this.data.reduce((m, x) => Math.max(m, Math.abs(x)), 0) || 1;
    const steps = 2 ** (bits - 1) / peak;
    for (let i = 0; i < this.data.length; i++) this.data[i] = Math.round(this.data[i] * steps) / steps;
    return this;
  }
  /** Six square waves that clash, which is how drum machines made cymbals. */
  squares(f: number, decay: number, level: number) {
    // The filters need a moment to settle, which would otherwise be heard as a click.
    const settle = Math.ceil(this.rate * 0.02);
    const x = new Float32Array(this.data.length + settle);
    for (const ratio of [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523]) for (let i = 0; i < x.length; i++) x[i] += Math.sin((2 * Math.PI * f * ratio * i) / this.rate) > 0 ? 1 : -1;
    filter(filter(x, this.rate, "band", 9800, 0.9), this.rate, "high", 7000);
    for (let i = 0; i < this.data.length; i++) this.data[i] += x[i + settle] * level * Math.exp(-i / this.rate / decay);
    return this;
  }
  done(drive = 0) {
    const { data } = this;
    let peak = 0;
    for (let i = 0; i < data.length; i++) { if (drive) data[i] = Math.tanh(data[i] * drive); peak = Math.max(peak, Math.abs(data[i])); }
    // Whatever still rings at the end is let down gently.
    const fade = Math.max(this.rate * 0.03, data.length * 0.3);
    for (let i = 0; i < data.length; i++) data[i] *= Math.min(1, (data.length - i) / fade) ** 1.5 / (peak || 1);
    return data;
  }
}

const TOMS: Record<Kit, [number, number, number]> = { studio: [152, 112, 76], jazz: [205, 152, 104], brushes: [198, 148, 101], machine: [168, 124, 86], nine: [176, 128, 88] };
const tomOf = (lane: Lane, kit: Kit) => TOMS[kit][lane === "tom1" ? 0 : lane === "tom2" ? 1 : 2];

export function drumSound(lane: Lane, kit: Kit, rate: number): Float32Array<ArrayBuffer> {
  const at = (seconds: number) => new Canvas(rate, seconds);
  if (kit === "machine") return eight(lane, at);
  if (kit === "nine") return nine(lane, at);
  if (kit === "brushes") return brushes(lane, at);
  return sticks(lane, kit === "jazz", at);
}
type Blank = (seconds: number) => Canvas;

/** Studio and jazz: wood, skin and bronze, played with sticks. */
function sticks(lane: Lane, jazz: boolean, at: Blank) {
  // The stick never lands in quite the same place.
  const edge = 0.35 + Math.random() * 0.3;
  switch (lane) {
    case "kick":
      return jazz
        ? at(0.9).head(64, 1.5, 0.21, 1, 0.42, 0.0015).noise([["low", 900]], 0.011, 0.5).noise([["band", 1900, 0.8]], 0.005, 0.3).done(1.2)
        // Felt on plastic, then the push of the air, then the shell.
        : at(0.7).tone(150, 51, 0.021, 0.108, 1).tone(98, 78, 0.03, 0.055, 0.32).noise([["band", 3600, 0.9]], 0.0042, 1.15).noise([["band", 1500, 0.7]], 0.007, 0.5).noise([["low", 420]], 0.026, 0.75).done(1.7);
    case "snare": {
      const f = jazz ? 214 : 182;
      return at(jazz ? 0.65 : 0.5)
        .head(f, 1.22, jazz ? 0.1 : 0.062, 0.62, edge + 0.25)
        .tone(f * 1.86, f * 1.74, 0.01, jazz ? 0.075 : 0.042, 0.3)
        .noise([["band", 2900, 0.6]], 0.0045, 1.35)
        // The wires: a burst with the stick, then a rattle that starts a moment later and thins out as it dies.
        .noise([["high", 900], ["low", 5200]], jazz ? 0.07 : 0.055, 0.62, 0.0015, 0.0012)
        .noise([["high", 4300], ["low", 13500]], jazz ? 0.115 : 0.09, 0.5, 0.004, 0.003)
        .noise([["band", 1700, 0.8]], jazz ? 0.17 : 0.12, 0.13, 0.012, 0.008).done(1.45);
    }
    case "rim": return at(0.24).tone(1690, 1640, 0.01, 0.011, 0.7).tone(1130, 1100, 0.01, 0.014, 0.42).tone(815, 790, 0.01, 0.019, 0.6).tone(412, 398, 0.01, 0.028, 0.5).tone(2740, 2700, 0.01, 0.006, 0.4).noise([["band", 3300, 1]], 0.0035, 0.9).noise([["high", 3000]], 0.03, 0.07, 0.002, 0.002).done(1.35);
    case "hat": return at(0.24).metal(jazz ? 2300 : 2900, 15500, 150, 0.05, 1.1, 0.35).noise([["high", 7000]], 0.026, 0.55).noise([["band", 5600, 1]], 0.0025, 0.65).tone(410, 395, 0.01, 0.012, 0.05).done(1.1);
    case "pedal": return at(0.26).metal(1700, 10500, 130, 0.055, 0.9, 0.4, 0.004).noise([["band", 4200, 0.7]], 0.032, 0.6, 0.005).tone(330, 320, 0.01, 0.018, 0.07, 0.003).done();
    case "open": return at(1.3).metal(jazz ? 1500 : 1900, 15000, 190, 0.42, 1, 0.42, 0.006).noise([["high", 6200]], 0.24, 0.32, 0.003).noise([["band", 5200, 1]], 0.003, 0.5).done(1.1);
    case "ride":
      return at(2.8)
        .metal(jazz ? 270 : 350, 9500, 190, jazz ? 1.35 : 1.1, 0.55, 0.62, 0.05)
        // The ping is the wood of the stick, heard through the bronze.
        .metal(2600, 5600, 12, 0.16, 0.5, 0.2).noise([["band", 5200, 1.3]], 0.0032, 1.1).noise([["high", 5200]], 0.3, 0.05, 0.02).done();
    case "crash": return at(3).metal(jazz ? 290 : 380, 14500, 260, jazz ? 1.5 : 1.25, 0.9, 0.58, 0.045).noise([["high", 3600]], 0.42, 0.24, 0.012).noise([["band", 3900, 0.7]], 0.004, 0.5).done(1.15);
    default: {
      const f = tomOf(lane, jazz ? "jazz" : "studio");
      const ring = (jazz ? 0.27 : 0.17) * (150 / f) ** 0.45;
      return at(ring * 5).head(f, jazz ? 1.18 : 1.3, ring, 1, edge).noise([["band", 2700, 0.7]], 0.0045, 0.75).noise([["low", 1100]], 0.014, 0.42)
        // The snare wires buzz along on the other side of the kit.
        .noise([["band", 3200, 0.7]], 0.12, 0.022, 0.02, 0.004).done(1.25);
    }
  }
}

/** Brushes: a hundred wires land one after another, so nothing starts with a click, and they drag before they lift. */
function brushes(lane: Lane, at: Blank) {
  const slap = 0.004 + Math.random() * 0.003;
  switch (lane) {
    case "kick": return at(0.9).head(60, 1.3, 0.19, 1, 0.3, 0.004).noise([["low", 520]], 0.016, 0.34, 0.002).done(1.05);
    case "snare":
      return at(0.7).head(205, 1.1, 0.075, 0.24, 0.5, 0.003)
        .noise([["high", 1300], ["low", 7200]], 0.042, 0.85, slap)
        .noise([["high", 2600], ["low", 9000]], 0.12, 0.3, 0.035, 0.018).done(1.1);
    // The brush is turned round, and its handle knocks on the hoop.
    case "rim": return at(0.2).tone(1240, 1210, 0.01, 0.012, 0.6).tone(655, 640, 0.01, 0.02, 0.6).tone(345, 335, 0.01, 0.026, 0.4).noise([["band", 2300, 0.8]], 0.004, 0.5).done(1.1);
    case "hat": return at(0.24).metal(2300, 11500, 130, 0.045, 0.6, 0.4, 0.008).noise([["high", 4200], ["low", 11500]], 0.026, 0.8, slap).done();
    case "pedal": return sticks("pedal", true, at);
    case "open": return at(1.2).metal(1500, 12500, 170, 0.38, 0.9, 0.45, 0.025).noise([["high", 4600], ["low", 12000]], 0.09, 0.5, slap).done();
    case "ride": return at(2.6).metal(270, 7600, 180, 1.2, 0.7, 0.62, 0.09).noise([["high", 3600], ["low", 10500]], 0.05, 0.36, slap).done();
    case "crash": return at(2.9).metal(290, 11000, 250, 1.3, 0.9, 0.6, 0.12).noise([["high", 3000], ["low", 10000]], 0.12, 0.3, 0.012).done();
    default: {
      const f = tomOf(lane, "brushes");
      const ring = 0.24 * (150 / f) ** 0.45;
      return at(ring * 5).head(f, 1.08, ring, 0.9, 0.3, 0.004).noise([["high", 1100], ["low", 6000]], 0.036, 0.34, slap).done(1.05);
    }
  }
}

/** The machine of 1980: circuits that hum when they are tapped. */
function eight(lane: Lane, at: Blank) {
  switch (lane) {
    case "kick": return at(1.5).tone(140, 48, 0.012, 0.46, 1).noise([["low", 3000]], 0.003, 0.3).done(1.35);
    case "snare": return at(0.4).tone(260, 182, 0.012, 0.07, 0.7).tone(420, 330, 0.01, 0.045, 0.4).noise([["high", 1400], ["low", 9500]], 0.085, 0.75).done(1.2);
    case "rim": return at(0.1).tone(1700, 1700, 1, 0.009, 0.8).tone(490, 490, 1, 0.012, 0.6).done(1.6);
    case "hat": return at(0.14).squares(320, 0.026, 1).done(3);
    case "pedal": return at(0.14).squares(300, 0.03, 1).done(3);
    case "open": return at(0.7).squares(320, 0.17, 1).done(3);
    case "ride": return at(1.2).squares(400, 0.32, 1).tone(1050, 1050, 1, 0.16, 0.14).done(2);
    case "crash": return at(1.9).squares(270, 0.5, 0.8).noise([["high", 4200]], 0.42, 0.4).done();
    default: {
      const f = tomOf(lane, "machine");
      const ring = 0.17 * (150 / f) ** 0.4;
      return at(ring * 5).tone(f * 1.5, f, 0.03, ring, 1).tone(f * 2.2, f * 1.59, 0.02, ring * 0.5, 0.26).done(1.1);
    }
  }
}

/** The machine of 1983: circuits for the drums, and short recordings of cymbals held in six bits. Those are modelled here too. */
function nine(lane: Lane, at: Blank) {
  switch (lane) {
    // A fast drop from high to low gives the knock, and overdriving it gives the punch.
    case "kick": return at(0.75).tone(330, 53, 0.017, 0.17, 1).tone(118, 53, 0.055, 0.1, 0.35).noise([["low", 5200]], 0.0022, 0.75).done(2.6);
    case "snare":
      return at(0.45).tone(330, 186, 0.011, 0.062, 0.8).tone(480, 332, 0.009, 0.036, 0.42)
        .noise([["high", 2100], ["low", 9000]], 0.05, 0.6).noise([["high", 600], ["low", 7800]], 0.12, 0.42, 0.001).done(1.7);
    case "rim": return at(0.09).tone(1040, 1040, 1, 0.007, 0.7).tone(505, 505, 1, 0.009, 0.7).tone(222, 222, 1, 0.011, 0.5).done(2.8);
    case "hat": return at(0.16).metal(3600, 15500, 130, 0.055, 1, 0.25).noise([["high", 7600]], 0.03, 1).crush(6).done(1.3);
    case "pedal": return at(0.14).metal(3300, 13000, 110, 0.032, 1, 0.25).noise([["high", 6400]], 0.018, 0.9).crush(6).done(1.2);
    case "open": return at(0.8).metal(3300, 15500, 200, 0.42, 1, 0.25).noise([["high", 7000]], 0.24, 0.85).crush(6).done(1.3);
    case "ride": return at(1.9).metal(520, 11500, 160, 0.7, 0.7, 0.35).metal(2900, 5200, 8, 0.24, 0.5, 0.2).noise([["band", 5400, 1]], 0.004, 0.7).crush(7).done();
    case "crash": return at(2.1).metal(480, 14500, 200, 0.8, 0.9, 0.35, 0.01).noise([["high", 3800]], 0.36, 0.45).crush(7).done(1.2);
    default: {
      const f = tomOf(lane, "nine");
      const ring = 0.21 * (150 / f) ** 0.4;
      return at(ring * 5).tone(f * 1.9, f, 0.034, ring, 1).tone(f * 2.7, f * 1.5, 0.028, ring * 0.6, 0.4).tone(f * 3.4, f * 2.02, 0.02, ring * 0.36, 0.2).noise([["low", 3600]], 0.006, 0.4).done(1.8);
    }
  }
}
