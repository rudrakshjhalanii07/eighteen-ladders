/** Every note of a flute is worked out from scratch, like the drums and the strings. Nothing is a recording. */
export type Blown = "bansuri" | "silver" | "wood" | "airy";

/** Seconds that a note lasts when nobody is holding it, unless another note takes over. */
export const BREATH = 1.25;
/** Seconds that a held note can last before the player is out of breath. */
export const LUNGS = 14;
const TAIL = 0.42;
/** Values that change slowly are worked out once for this many samples, and drawn as straight lines in between. */
const STEP = 64;
const PARTIALS = 10;

/**
 * How strong each partial is next to the first, in decibels, for a few notes across the range.
 * The balance follows measurements of solo recordings of a bansuri and of a concert flute.
 */
type Balance = [midi: number, levels: number[]][];
const CANE: Balance = [
  [55, [0, -5, -8, -19, -27, -31, -32, -34, -38, -42]],
  [60, [0, -10, -12, -24, -34, -36, -34, -35, -40, -44]],
  [64, [0, -16, -15, -31, -31, -38, -39, -41, -45, -48]],
  [70, [0, -22, -18, -31, -30, -40, -42, -45, -49, -52]],
  [73, [0, -26, -25, -32, -35, -42, -47, -50, -54, -58]],
  [84, [0, -28, -32, -41, -48, -56, -62, -66, -70, -74]],
];
const CONCERT: Balance = [
  [60, [0, -3, -8, -15, -21, -27, -31, -38, -43, -48]],
  [64, [0, -9, -17, -19, -27, -35, -37, -47, -52, -56]],
  [68, [0, -15, -16, -24, -30, -41, -47, -55, -60, -64]],
  [72, [0, -18, -21, -34, -41, -51, -56, -62, -66, -70]],
  [76, [0, -16, -19, -39, -45, -57, -60, -64, -70, -74]],
  [84, [0, -20, -28, -44, -54, -62, -68, -74, -80, -84]],
  [96, [0, -28, -40, -56, -66, -74, -80, -84, -88, -90]],
];

type Voice = {
  balance: Balance;
  /** Decibels taken off each partial for every step above the first. */
  dull: number;
  /** How far the balance of one note may differ from its neighbours, in decibels. No two fingerings sound quite alike. */
  uneven: number;
  /** Strength of the breath that is heard beside the note. */
  air: number;
  /** How far that breath reaches above the note. */
  hiss: number;
  /** The vibrato: times a second, depth in cents, and depth in decibels. */
  shake: [rate: number, cents: number, level: number];
  /** Seconds until the pipe speaks. */
  speak: number;
  /** Seconds the pitch takes to move between joined notes. */
  slide: number;
  /** Decibels lost on the way between them. */
  dip: number;
  level: number;
};
const VOICES: Record<Blown, Voice> = {
  // A long note is held almost straight, and bare fingers roll on and off the holes, so one note melts into the next.
  bansuri: { balance: CANE, dull: 0, uneven: 4, air: 2.7, hiss: 1, shake: [4.7, 4, 0.35], speak: 0.075, slide: 0.13, dip: 1, level: 0.32 },
  // On a keyed flute vibrato is a pulse of the breath, heard more in the loudness than in the pitch.
  silver: { balance: CONCERT, dull: 0, uneven: 2, air: 1.5, hiss: 0.35, shake: [5.4, 6, 1.7], speak: 0.05, slide: 0.03, dip: 2.5, level: 0.29 },
  wood: { balance: CONCERT, dull: 1.6, uneven: 3, air: 1.7, hiss: 0.35, shake: [5, 4, 0.8], speak: 0.06, slide: 0.035, dip: 2.5, level: 0.31 },
  airy: { balance: CONCERT, dull: 0.8, uneven: 2, air: 5, hiss: 0.8, shake: [5.1, 7, 1.9], speak: 0.08, slide: 0.045, dip: 2.5, level: 0.28 },
};

const amp = (dB: number) => 10 ** (dB / 20);
const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
const either = () => Math.random() * 2 - 1;

/** The same number from -1 to 1 for the same note and partial every time. */
function quirk(midi: number, partial: number) {
  const x = Math.sin(midi * 12.9898 + partial * 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}
function balanceOf({ balance, dull, uneven }: Voice, midi: number) {
  const above = balance.findIndex(([m]) => m >= midi);
  const top = above < 0 ? balance.length - 1 : Math.max(1, above);
  const [[m0, low], [m1, high]] = [balance[top - 1], balance[top]];
  const share = Math.max(0, Math.min(1, (midi - m0) / (m1 - m0)));
  return low.map((v, i) => v + (high[i] - v) * share - dull * i + (i ? uneven * quirk(midi, i) : 0));
}

/** A value that wanders round zero, as a breath and a lip do. `size` is how far it usually strays. */
function wander(perSecond: number, rate: number, size: number) {
  const k = 1 - Math.exp((-2 * Math.PI * perSecond * STEP) / rate);
  // Smoothing noise twice makes it weaker, and this puts the size back.
  const gain = size * Math.sqrt((3 * (2 - k) ** 3) / (k * (2 - 2 * k + k * k)));
  let [a, b] = [0, 0];
  const next = () => { a += k * (either() - a); b += k * (a - b); return b * gain; };
  for (let i = 0; i < 4 / k; i++) next();
  return next;
}

export type FluteNote = {
  /** The next stretch of the note, or nothing once the breath is spent. */
  next: (seconds: number) => Float32Array<ArrayBuffer> | null;
  /** Where in its wave the note is after so many seconds, so that the next note can carry on from there. */
  phaseAt: (seconds: number) => number;
};

/**
 * One note, worked out a stretch at a time, so that it can go on for as long as `breath` lasts.
 * `from` is the note this one is joined to, in the same breath. `slide` replaces the usual time to get here from it.
 */
export function fluteNote(midi: number, vel: number, tone: Blown, rate: number, breath: number, from?: { midi: number; phase: number; slide?: number }): FluteNote {
  const v = VOICES[tone];
  const f = 440 * 2 ** ((midi - 69) / 12);
  const steps = Math.ceil((rate * (breath + TAIL)) / STEP);
  const count = Math.max(1, Math.min(PARTIALS, Math.floor(Math.min(15000, rate * 0.45) / f)));

  // A wide leap is a new embouchure and not a slide.
  const gap = from ? from.midi - midi : 0;
  const slide = from && Math.abs(gap) <= 7 && gap ? (from.slide ?? v.slide * (0.85 + Math.random() * 0.3)) : 0;
  const rest = balanceOf(v, midi);
  const start = slide && from ? balanceOf(v, from.midi) : rest;
  const height = Math.max(0, Math.min(1, (midi - 60) / 36));
  // Low notes with strong partials would otherwise come out much louder than the rest.
  const loud = (v.level * vel * (1.08 - 0.34 * height)) / Math.hypot(...rest.map(amp));
  const force = 14 * (vel - 0.75);

  const speak = v.speak * (1.15 - 0.4 * height) * (0.85 + Math.random() * 0.3);
  const scoop = from ? 0 : -(12 + Math.random() * 16);
  const push = wander(2.2, rate, 0.55);
  const drift = wander(1.6, rate, 2.2);
  const flutter = Array.from({ length: count }, (_, i) => wander(5 + i * 0.7, rate, i ? 2.9 + i * 0.12 : 0.45));
  const [pulse, cents, depth] = v.shake;
  const unsteady = wander(1.2, rate, 0.35);
  let turn = Math.random() * 0.15;

  // First the slow side of the note: its pitch, the level of every partial, and the air around it.
  const pitch: number[] = [];
  let [air, airNext] = [0, 0];
  let [parts, partsNext] = [new Float64Array(count), new Float64Array(count)];
  function look(s: number) {
    const t = (s * STEP) / rate;
    // A quick finger moves at once, and a meend sets off gently.
    const way = slide ? smooth(slide < 0.2 ? Math.sqrt(t / slide) : t / slide) : 1;
    const gone = Math.max(0, t - (breath - 0.14));
    turn += ((pulse + unsteady()) * STEP) / rate;
    const shake = Math.sin(2 * Math.PI * turn) * smooth((t - 0.32) / 0.5);
    // The pipe starts a little flat, and the pitch sinks again as the breath runs out.
    pitch[s] = f * 2 ** ((gap * (slide ? 1 - way : 0) * 100 + scoop * Math.exp(-t / 0.045) + drift() + cents * shake - 60 * gone) / 1200);

    const rise = from ? 1 : 1 - Math.exp(-((t / speak) ** 1.6) * 1.6);
    const between = from ? v.dip * Math.exp(-(((t - (slide || 0.02) * 0.45) / (Math.max(slide, 0.03) * 0.45)) ** 2)) : 0;
    const swell = -1.2 * Math.exp(-t / 0.2) + push() + depth * shake - between;
    const fade = Math.exp(-gone / 0.075) * smooth((breath + TAIL - t) / 0.06);
    // The first instant of a tongued note jumps up to the higher partials before the low one takes hold.
    const jump = from ? 0 : 9 * Math.exp(-t / 0.03);
    for (let i = 0; i < count; i++) {
      // More breath makes a note brighter as well as louder, so each partial feels it more than the one below.
      const bright = Math.min(2.4, 1 + i * 0.35);
      const dB = start[i] + (rest[i] - start[i]) * way + swell * bright + (i ? force * Math.min(1, i * 0.35) + jump : 0) + flutter[i]();
      partsNext[i] = loud * amp(dB) * (rise * fade) ** (i ? bright : 1);
    }
    // Air is heard before the note is, and again when a finger is halfway over a hole.
    const early = from ? 1 + 0.8 * (between / (v.dip || 1)) : smooth(t / 0.012) * (1 + 2 * Math.exp(-((t / 0.05) ** 1.5)));
    airNext = loud * v.air * amp(swell * 0.7) * early * Math.exp(-gone / 0.11) * smooth((breath + TAIL - t) / 0.06);
  }

  const phases: number[] = [];
  let phase = from?.phase ?? 0;
  // The breath runs through the pipe too. It comes back round once a wave, which gives the hiss a trace of the note.
  const pipe = new Float32Array(Math.ceil(rate / (f * 0.6)) + 4);
  let [write, dark, low, wide, x1, y1] = [0, 0, 0, 0, 0, 0];
  const warm = 1 - Math.exp((-2 * Math.PI * Math.min(9000, f * 1.1 + 250)) / rate);
  const open = 1 - Math.exp((-2 * Math.PI * 6500) / rate);
  const now = new Float64Array(count);
  const add = new Float64Array(count);
  look(0);
  /** Works out the samples between one slow value and the next. */
  function stretch(s: number, data: Float32Array, offset: number) {
    [parts, partsNext] = [partsNext, parts];
    air = airNext;
    look(s + 1);
    phases[s] = phase;
    for (let i = 0; i < count; i++) { now[i] = parts[i]; add[i] = (partsNext[i] - parts[i]) / STEP; }
    for (let into = 0; into < STEP; into++) {
      const hz = pitch[s] + ((pitch[s + 1] - pitch[s]) * into) / STEP;
      phase += (2 * Math.PI * hz) / rate;
      if (phase > 2 * Math.PI) phase -= 2 * Math.PI;
      const [cos, sin] = [Math.cos(phase), Math.sin(phase)];
      let [c, d, sum] = [cos, sin, 0];
      for (let i = 0; i < count; i++) {
        sum += d * now[i];
        now[i] += add[i];
        const next = c * cos - d * sin;
        d = d * cos + c * sin;
        c = next;
      }
      const white = either();
      const back = rate / hz;
      const whole = back | 0;
      const a = pipe[(write - whole + pipe.length * 2) % pipe.length];
      const b = pipe[(write - whole - 1 + pipe.length * 2) % pipe.length];
      dark += 0.55 * (a + (b - a) * (back - whole) - dark);
      pipe[write] = white + 0.62 * dark;
      low += warm * (pipe[write] - low);
      wide += open * (white - wide);
      write = (write + 1) % pipe.length;
      // The stream swings in and out of the hole with the wave, so the hiss comes in pulses.
      const hiss = (0.085 * low + 0.0052 * v.hiss * wide) * (1 + 0.55 * sin);
      const wet = hiss * (air + ((airNext - air) * into) / STEP);
      // Nothing useful is left below the note.
      y1 = 0.985 * (y1 + wet - x1);
      x1 = wet;
      data[offset + into] = sum + y1;
    }
  }

  let done = 0;
  return {
    next(seconds) {
      const many = Math.min(steps - done, Math.ceil((seconds * rate) / STEP));
      if (many <= 0) return null;
      const data = new Float32Array(many * STEP);
      for (let i = 0; i < many; i++) stretch(done + i, data, i * STEP);
      done += many;
      return data;
    },
    phaseAt(seconds) {
      const at = Math.max(0, (seconds * rate) / STEP);
      const s = Math.min(done - 1, at | 0);
      return (phases[s] + (2 * Math.PI * pitch[s] * (at - s) * STEP) / rate) % (2 * Math.PI);
    },
  };
}

/** The hall a flute is heard in: a few early echoes, then a long tail that loses its treble first. */
export function hall(rate: number, side: number) {
  const seconds = 2.2;
  const d = new Float32Array(Math.ceil(rate * seconds));
  let [one, two] = [0, 0];
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    const k = 0.5 * Math.exp(-t * 2.4) + 0.05;
    one += k * (either() - one);
    two += k * (one - two);
    d[i] = t < 0.018 ? 0 : (two / Math.sqrt(k)) * Math.exp(-t / 0.42) * smooth((t - 0.018) / 0.04) * Math.min(1, (seconds - t) / 0.2);
  }
  for (const [ms, size] of [[13, 0.5], [21, -0.42], [29, 0.36], [41, -0.28], [57, 0.2]]) d[Math.round((rate * (ms + side * 2.3)) / 1000)] += size;
  return d;
}
