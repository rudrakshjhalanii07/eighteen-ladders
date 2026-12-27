import { drumSound, type Kit } from "./drum-sounds";
import { FOUR, strokesAt, type Lane, type Pattern } from "./drums";
import { PLACES, type Place, type Track } from "./dj";

/*
 * The record box. Every track is written here as patterns and worked out in the browser when it is loaded:
 * five parts of four bars each, laid out over the length of a song.
 */

type Part = "kick" | "tops" | "bass" | "chords" | "lead";
type Recipe = {
  id: string; name: string; style: string; bpm: number; pc: number; minor: boolean;
  kit: Kit; swing?: number;
  /** Drums of a full bar, and the lighter version for the intro and the outro. */
  drums: Pattern; light: Pattern;
  /** One chord for each of four bars, as semitones above home. A capital M is major. */
  chords: [number, "m" | "M"][];
  /** Sixteen steps, as semitones above the root of the chord. Dots are rests and a dash holds the note. */
  bass: string; bassSound: "sub" | "saw" | "round" | "growl";
  stabs: string; chordSound: "stab" | "pad" | "keys";
  /** Two bars of eighths, as steps of the pentatonic scale from home. */
  lead: string; leadSound: "pluck" | "bell" | "saw";
  /** Slow music gets shorter sections, so that every track lasts about two minutes. */
  short?: boolean;
};

const FLOOR = "x...x...x...x...";
const OFFS = "..x...x...x...x.";
const BACK = "....x.......x...";
const ALL = "xgxgxgxgxgxgxgxg";
const house = (more: Pattern): Pattern => ({ kick: FLOOR, open: OFFS, snare: BACK, ...more });

const RECIPES: Recipe[] = [
  { id: "night-bus", name: "Night Bus", style: "House", bpm: 122, pc: 9, minor: true, kit: "nine", swing: 0.54, drums: house({ hat: ALL, rim: "...x..x....x..x." }), light: { kick: FLOOR, hat: OFFS }, chords: [[0, "m"], [0, "m"], [-4, "M"], [-2, "M"]], bass: "0..0..c...0.7.a.", bassSound: "round", stabs: "..x..x....x..x..", chordSound: "stab", lead: "4.2.1.0...2.1...", leadSound: "bell" },
  { id: "lantern", name: "Paper Lantern", style: "House", bpm: 124, pc: 4, minor: true, kit: "nine", swing: 0.53, drums: house({ hat: ALL, tom1: "......x..x......" }), light: { kick: FLOOR, open: OFFS }, chords: [[0, "m"], [3, "M"], [-2, "M"], [5, "m"]], bass: "..0...0...0..7c.", bassSound: "saw", stabs: "x-----x---x-----", chordSound: "pad", lead: "0.2.3.2.4...3.2.", leadSound: "pluck" },
  { id: "low-tide", name: "Low Tide", style: "Deep house", bpm: 123, pc: 0, minor: false, kit: "nine", swing: 0.55, drums: house({ hat: ALL, rim: "..x..x..x..x..x." }), light: { kick: FLOOR, hat: ALL }, chords: [[0, "M"], [-3, "m"], [5, "M"], [7, "M"]], bass: "0-..0.7...0-..c.", bassSound: "sub", stabs: "x..x..x...x..x..", chordSound: "keys", lead: "2...3.4.....3.1.", leadSound: "bell" },
  { id: "pavement", name: "Wet Pavement", style: "House", bpm: 121, pc: 5, minor: false, kit: "nine", drums: house({ hat: ALL, tom2: "...x......x....." }), light: { kick: FLOOR, hat: OFFS }, chords: [[0, "M"], [-3, "m"], [2, "m"], [-5, "M"]], bass: "0.0..0c.0.0..7a.", bassSound: "round", stabs: "...x..x....x..x.", chordSound: "stab", lead: "1.2.4.....2.1...", leadSound: "pluck" },
  { id: "mirror-room", name: "Mirror Room", style: "Disco", bpm: 118, pc: 2, minor: true, kit: "studio", drums: { kick: FLOOR, hat: FLOOR, open: OFFS, snare: BACK }, light: { kick: FLOOR, open: OFFS }, chords: [[0, "m"], [5, "M"], [-4, "M"], [-5, "m"]], bass: "0.c.0.c.0.c.7.a.", bassSound: "round", stabs: "..x...x...x..xx.", chordSound: "keys", lead: "4.4.3.2.4.4.5...", leadSound: "saw" },
  { id: "pylon", name: "Pylon", style: "Techno", bpm: 130, pc: 7, minor: true, kit: "nine", drums: { kick: FLOOR, open: OFFS, hat: ALL, ride: OFFS, snare: "............x..." }, light: { kick: FLOOR, hat: OFFS }, chords: [[0, "m"], [0, "m"], [0, "m"], [1, "M"]], bass: "..00..00..00..03", bassSound: "growl", stabs: "x..x..x..x..x..x", chordSound: "stab", lead: "0.0.0.3.0.0.2.0.", leadSound: "saw" },
  { id: "switchyard", name: "Switchyard", style: "Techno", bpm: 132, pc: 2, minor: true, kit: "nine", drums: { kick: FLOOR, open: OFFS, hat: ALL, rim: "x..x..x.x..x..x.", snare: BACK }, light: { kick: FLOOR, open: OFFS }, chords: [[0, "m"], [0, "m"], [-4, "M"], [-4, "M"]], bass: ".000.000.000.00c", bassSound: "growl", stabs: "......x.......x.", chordSound: "stab", lead: "0.3.2.4.0.3.2.5.", leadSound: "pluck" },
  { id: "corner-shop", name: "Corner Shop", style: "UK garage", bpm: 130, pc: 0, minor: true, kit: "nine", swing: 0.62, drums: { kick: "x.........x.....", snare: BACK, hat: "..x..xx...x..xx.", open: "......x.......x.", rim: "...x...x.....x.." }, light: { kick: "x.........x.....", snare: BACK, hat: OFFS }, chords: [[0, "m"], [-4, "M"], [5, "m"], [-2, "M"]], bass: "0..0..c...7..a..", bassSound: "growl", stabs: "x..x......x..x..", chordSound: "keys", lead: "4...3.2...4.1...", leadSound: "bell" },
  { id: "loose-change", name: "Loose Change", style: "Hip-hop", bpm: 87, pc: 7, minor: true, kit: "studio", swing: 0.59, short: true, drums: { kick: "x......x..x.....", snare: BACK, hat: "x.x.x.x.x.x.x.x.", open: "..............x." }, light: { kick: "x.........x.....", snare: BACK, hat: "x.x.x.x.x.x.x.x." }, chords: [[0, "m"], [-4, "M"], [5, "m"], [0, "m"]], bass: "0-.....0..c.a...", bassSound: "sub", stabs: "x-----..x--.....", chordSound: "keys", lead: "..4.3.2...2.1.0.", leadSound: "pluck" },
  { id: "rooftop", name: "Rooftop", style: "Hip-hop", bpm: 90, pc: 2, minor: true, kit: "studio", swing: 0.57, short: true, drums: { kick: "x..x......xx....", snare: BACK, hat: "x.x.x.xxx.x.x.x." }, light: { kick: "x.........x.....", snare: BACK }, chords: [[0, "m"], [3, "M"], [-2, "M"], [-4, "M"]], bass: "0..0......7a....", bassSound: "round", stabs: "x.....x...x.....", chordSound: "stab", lead: "2.1.0.....3.2.1.", leadSound: "bell" },
  { id: "signal-loss", name: "Signal Loss", style: "Drum and bass", bpm: 174, pc: 7, minor: true, kit: "nine", drums: { kick: "x.........x.....", snare: BACK, hat: "x.x.x.x.x.x.x.x.", ride: "x...x...x...x...", rim: ".......g.g.....g" }, light: { kick: "x.........x.....", snare: BACK, hat: "x.x.x.x.x.x.x.x." }, chords: [[0, "m"], [0, "m"], [-4, "M"], [-2, "M"]], bass: "0-----....0--.3-", bassSound: "growl", stabs: "x---------------", chordSound: "pad", lead: "4.......3...2...", leadSound: "bell" },
  { id: "undertow", name: "Undertow", style: "Drum and bass", bpm: 172, pc: 2, minor: true, kit: "nine", drums: { kick: "x.x.......x.....", snare: BACK, hat: "xgxgxgxgxgxgxgxg", open: "..............x." }, light: { kick: "x.........x.....", hat: "x.x.x.x.x.x.x.x." }, chords: [[0, "m"], [-2, "M"], [-4, "M"], [-5, "m"]], bass: "0--0--..7--a....", bassSound: "saw", stabs: "x-------x-------", chordSound: "pad", lead: "0.2.4.2.0.2.5.4.", leadSound: "pluck" },
  { id: "static", name: "Static", style: "Trap", bpm: 140, pc: 1, minor: true, kit: "machine", drums: { kick: "x.....x...x.....", snare: "........x.......", hat: "x.x.x.d.x.x.x.t.", open: "..............x." }, light: { snare: "........x.......", hat: "x.x.x.x.x.x.x.x." }, chords: [[0, "m"], [0, "m"], [-4, "M"], [-5, "M"]], bass: "0-----0---0-----", bassSound: "sub", stabs: "x---------------", chordSound: "pad", lead: "4.3.4.2.0...2.3.", leadSound: "bell" },
];

/** Which parts play in each section, and for how many bars. */
const LAYOUT: { place: Place; bars: number; short: number; parts: Partial<Record<Part | "light", number>> }[][] = [
  [{ place: "intro", bars: 8, short: 4, parts: { light: 1 } }, { place: "intro", bars: 8, short: 4, parts: { kick: 1, tops: 0.85 } }],
  [{ place: "groove", bars: 16, short: 8, parts: { kick: 1, tops: 1, bass: 1, chords: 0.6 } }],
  [{ place: "break", bars: 8, short: 8, parts: { chords: 1, lead: 0.8 } }],
  [{ place: "drop", bars: 16, short: 16, parts: { kick: 1, tops: 1, bass: 1, chords: 0.85, lead: 0.75 } }],
  [{ place: "outro", bars: 8, short: 4, parts: { kick: 1, tops: 0.9, bass: 0.8 } }, { place: "outro", bars: 8, short: 4, parts: { light: 1 } }],
];
const sectionsOf = (short?: boolean) => LAYOUT.flat().reduce<{ place: Place; from: number; bars: number; parts: (typeof LAYOUT)[number][number]["parts"] }[]>((all, s) => [...all, { place: s.place, from: all.length ? all.at(-1)!.from + all.at(-1)!.bars : 0, bars: short ? s.short : s.bars, parts: s.parts }], []);

export const TRACKS: Track[] = RECIPES.map((r) => {
  const sections = sectionsOf(r.short);
  const last = sections.at(-1)!;
  return {
    id: r.id, name: r.name, style: r.style, bpm: r.bpm, pc: r.pc, minor: r.minor, offset: 0, beats: (last.from + last.bars) * 4,
    places: Object.fromEntries(PLACES.map((p) => [p, sections.find((s) => s.place === p)!.from * 4])) as Record<Place, number>,
  };
});

/** Sound, and what is needed to draw it. */
export type Pressing = { l: Float32Array<ArrayBuffer>; r: Float32Array<ArrayBuffer>; peaks: Peaks; /** Brings every track to the same loudness, as the Trim knob would. */ trim: number };
/** Strength of the lows, mids and highs, so many times a second. */
export type Peaks = { rate: number; low: Uint8Array; mid: Uint8Array; high: Uint8Array };

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Gives the page a moment to draw between two pieces of work. */
const breathe = () => new Promise<void>((done) => setTimeout(done, 0));

const hits = new Map<string, AudioBuffer>();
function hitOf(lane: Lane, kit: Kit, rate: number) {
  const id = `${kit}-${lane}-${rate}`;
  let b = hits.get(id);
  if (!b) {
    const data = drumSound(lane, kit, rate);
    b = new AudioBuffer({ length: data.length, sampleRate: rate, numberOfChannels: 1 });
    b.copyToChannel(data, 0);
    hits.set(id, b);
  }
  return b;
}
const LOUD: Record<Lane, [level: number, pan: number]> = { kick: [0.95, 0], snare: [0.5, 0.02], rim: [0.26, 0.3], hat: [0.17, -0.22], open: [0.24, 0.16], pedal: [0.15, 0], ride: [0.13, 0.3], crash: [0.3, -0.1], tom1: [0.3, -0.35], tom2: [0.32, 0.3], tom3: [0.4, 0.2] };

/** Four bars of one part. Its tail runs on past the end, so that echoes and releases aren't cut. */
function record(r: Recipe, part: Part | "light", rate: number) {
  const step = 60 / r.bpm / 4;
  const ctx = new OfflineAudioContext(2, Math.ceil((64 * step + 1.4) * rate), rate);
  const out = ctx.createGain();
  out.connect(ctx.destination);

  if (part === "kick" || part === "tops" || part === "light") {
    const pattern = part === "light" ? r.light : r.drums;
    for (let i = 0; i < 64; i++) for (const { lane, t, vel } of strokesAt(pattern, FOUR, i % 16, i * step, step, r.swing ?? 0.5)) {
      if (part !== "light" && (lane === "kick") !== (part === "kick")) continue;
      const src = new AudioBufferSourceNode(ctx, { buffer: hitOf(lane, r.kit, rate) });
      const [level, pan] = LOUD[lane];
      src.connect(new GainNode(ctx, { gain: level * vel ** 1.2 })).connect(new StereoPannerNode(ctx, { pan })).connect(out);
      src.start(t);
    }
    return ctx.startRendering();
  }

  // The kick pushes everything else aside for a moment, which makes the whole track breathe.
  if (r.drums.kick === FLOOR) for (let b = 0; b < 16; b++) {
    const t = b * step * 4;
    out.gain.setValueAtTime(part === "bass" ? 0.12 : 0.4, t);
    out.gain.linearRampToValueAtTime(1, t + step * 2.6);
  }
  const osc = (type: OscillatorType, f: number, detune: number, at: number, end: number, to: AudioNode) => {
    const o = new OscillatorNode(ctx, { type, frequency: f, detune });
    o.connect(to);
    o.start(at);
    o.stop(end);
    return o;
  };
  const env = (at: number, attack: number, hold: number, release: number, level: number) => {
    const g = new GainNode(ctx, { gain: 0 });
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + attack);
    g.gain.setValueAtTime(level, at + Math.max(attack, hold));
    g.gain.setTargetAtTime(0, at + Math.max(attack, hold), release);
    return g;
  };
  /** Notes of a line, with dashes counted into their length. */
  const line = (s: string) => [...s].flatMap((c, i) => (c === "." || c === "-" ? [] : [{ i, c, long: 1 + (/^-*/.exec(s.slice(i + 1))?.[0].length ?? 0) }]));

  // Echo for the chords and the lead, a beat and a half behind.
  const echo = new DelayNode(ctx, { delayTime: step * 3, maxDelayTime: 2 });
  const back = new GainNode(ctx, { gain: 0.38 });
  echo.connect(new BiquadFilterNode(ctx, { type: "highpass", frequency: 500 })).connect(back).connect(echo);
  back.connect(out);

  if (part === "bass") for (let bar = 0; bar < 4; bar++) {
    const root = r.chords[bar][0] + r.pc;
    for (const { i, c, long } of line(r.bass)) {
      const semi = c === "c" ? 12 : c === "a" ? 10 : Number(c);
      const midi = 36 + ((root + 12) % 12) - (root % 12 > 7 ? 12 : 0) + semi;
      const f = freq(midi);
      const at = (bar * 16 + i) * step;
      const hold = step * (long > 1 ? long : 0.85);
      const end = at + hold + 0.5;
      const low = new BiquadFilterNode(ctx, { type: "lowpass", Q: r.bassSound === "growl" ? 9 : 3 });
      const open = { sub: 380, round: 900, saw: 1500, growl: 1300 }[r.bassSound];
      low.frequency.setValueAtTime(open, at);
      low.frequency.exponentialRampToValueAtTime(r.bassSound === "growl" ? 190 : open / 3.4, at + 0.05 + hold * 0.8);
      low.connect(env(at, 0.005, hold, 0.035, 0.34)).connect(out);
      const body = new GainNode(ctx, { gain: 1 });
      body.connect(low);
      osc("sine", f, 0, at, end, body);
      if (r.bassSound === "sub") osc("triangle", f, 0, at, end, body);
      else osc(r.bassSound === "round" ? "square" : "sawtooth", f, 4, at, end, body);
    }
  }

  if (part === "chords") for (let bar = 0; bar < 4; bar++) {
    const [shift, kind] = r.chords[bar];
    const base = 48 + ((r.pc + shift + 24) % 12);
    // Root, third, fifth and seventh, kept close together whatever the chord.
    const tones = [0, kind === "m" ? 3 : 4, 7, kind === "m" ? 10 : 11].map((n) => { let m = base + n; while (m > 67) m -= 12; return m; });
    for (const { i, long } of line(r.stabs)) {
      const at = (bar * 16 + i) * step;
      const pad = r.chordSound === "pad";
      const hold = pad ? long * step : r.chordSound === "keys" ? step * Math.max(1.6, long) : step * 0.7;
      const low = new BiquadFilterNode(ctx, { type: "lowpass", Q: 1.4 });
      low.frequency.setValueAtTime(pad ? 700 : 2600, at);
      low.frequency.exponentialRampToValueAtTime(pad ? 1500 : 620, at + hold + 0.08);
      const g = env(at, pad ? 0.09 : 0.004, hold, pad ? 0.18 : 0.07, r.chordSound === "keys" ? 0.1 : 0.055);
      low.connect(g);
      g.connect(out);
      if (!pad) g.connect(new GainNode(ctx, { gain: 0.42 })).connect(echo);
      for (const [n, m] of tones.entries()) for (const side of [-1, 1]) {
        const pan = new StereoPannerNode(ctx, { pan: side * 0.5 });
        pan.connect(low);
        if (r.chordSound === "keys") osc("triangle", freq(m), side * 3, at, at + hold + 0.6, pan);
        else osc("sawtooth", freq(m), side * (7 + n), at, at + hold + 1, pan);
      }
    }
  }

  if (part === "lead") {
    const scale = r.minor ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9, 12];
    for (let twice = 0; twice < 2; twice++) for (const { i, c } of line(r.lead)) {
      // The second time round, the last notes are left out, so that the tune breathes.
      if (twice && i > 11) continue;
      const m = 72 + (r.pc > 6 ? r.pc - 12 : r.pc) + scale[Number(c)];
      const at = (twice * 32 + i * 2) * step;
      const bell = r.leadSound === "bell";
      const g = env(at, 0.004, bell ? 0.02 : step * 1.2, bell ? 0.28 : 0.08, bell ? 0.13 : 0.075);
      g.connect(out);
      g.connect(new GainNode(ctx, { gain: 0.55 })).connect(echo);
      if (bell) {
        osc("sine", freq(m), 0, at, at + 1.6, g);
        const ring = env(at, 0.002, 0.01, 0.09, 0.5);
        ring.connect(g);
        osc("sine", freq(m) * 3.01, 0, at, at + 0.7, ring);
      } else {
        const low = new BiquadFilterNode(ctx, { type: "lowpass", Q: 4 });
        low.frequency.setValueAtTime(r.leadSound === "saw" ? 3400 : 4200, at);
        low.frequency.exponentialRampToValueAtTime(900, at + 0.2);
        low.connect(g);
        osc(r.leadSound === "saw" ? "sawtooth" : "square", freq(m), -5, at, at + 0.8, low);
        osc("sawtooth", freq(m), 6, at, at + 0.8, low);
      }
    }
  }
  return ctx.startRendering();
}

/** Works a track out: records its parts, then lays them along the song. */
export async function press(id: string, rate: number): Promise<Pressing> {
  const r = RECIPES.find((x) => x.id === id)!;
  const parts: (Part | "light")[] = ["light", "kick", "tops", "bass", "chords", "lead"];
  // The drums are the slow part to work out, so they are made one by one.
  for (const lane of new Set([...Object.keys(r.drums), ...Object.keys(r.light), "crash"] as Lane[])) { hitOf(lane, r.kit, rate); await breathe(); }
  const takes = await Promise.all(parts.map((p) => record(r, p, rate)));
  const loops = new Map(parts.map((p, i) => [p, [takes[i].getChannelData(0), takes[i].getChannelData(1)]]));
  const sections = sectionsOf(r.short);
  const beat = (60 / r.bpm) * rate;
  const total = sections.at(-1)!;
  const size = Math.ceil((total.from + total.bars) * 4 * beat + rate * 0.5);
  const sides = [new Float32Array(size), new Float32Array(size)];

  for (const s of sections) {
    for (const [part, level] of Object.entries(s.parts) as [Part | "light", number][]) {
      const loop = loops.get(part)!;
      for (let bar = s.from; bar < s.from + s.bars; bar += 4) {
        const from = Math.round(bar * 4 * beat);
        // The kick steps out for the last beat of a section, to say that something is coming.
        const rest = part === "kick" && bar + 4 >= s.from + s.bars && s.place !== "outro" ? Math.round(15 * beat) : Infinity;
        for (const side of [0, 1]) {
          const [to, src] = [sides[side], loop[side]];
          const n = Math.min(src.length, size - from, rest);
          for (let i = 0; i < n; i++) to[from + i] += src[i] * level;
        }
      }
      await breathe();
    }
  }
  // A cymbal opens each new part, and noise climbs towards the drop.
  const crash = hitOf("crash", r.kit, rate).getChannelData(0);
  for (const s of sections.filter((x) => x.place === "groove" || x.place === "drop" || (x.place === "outro" && x.from === sections.find((o) => o.place === "outro")!.from))) {
    const from = Math.round(s.from * 4 * beat);
    for (let i = 0; i < Math.min(crash.length, size - from); i++) { sides[0][from + i] += crash[i] * 0.24; sides[1][from + i] += crash[i] * 0.2; }
  }
  const drop = Math.round(sections.find((s) => s.place === "drop")!.from * 4 * beat);
  const climb = Math.round(16 * beat);
  for (const side of [0, 1]) {
    let [soft, body] = [0, 0];
    for (let i = 0; i < climb; i++) {
      const p = i / climb;
      soft += (0.03 + 0.5 * p * p) * (Math.random() * 2 - 1 - soft);
      body += 0.02 * (soft - body);
      sides[side][drop - climb + i] += (soft - body) * 0.2 * p * p;
    }
  }
  await breathe();
  return finish(sides[0], sides[1], rate);
}

/** Measures how loud a track is and draws its waveform. Also used for the player's own files. */
export async function finish(l: Float32Array<ArrayBuffer>, r: Float32Array<ArrayBuffer>, rate: number): Promise<Pressing> {
  const per = Math.round(rate / 600);
  const count = Math.floor(l.length / per);
  const bands = [new Float32Array(count), new Float32Array(count), new Float32Array(count)];
  const [a, b] = [1 - Math.exp((-2 * Math.PI * 170) / rate), 1 - Math.exp((-2 * Math.PI * 2600) / rate)];
  let [x1, x2, y1] = [0, 0, 0];
  let since = performance.now();
  const blocks: number[] = [];
  let power = 0;
  for (let k = 0; k < count; k++) {
    let [low, mid, high] = [0, 0, 0];
    for (let i = k * per; i < (k + 1) * per; i++) {
      const s = (l[i] + r[i]) / 2;
      x1 += a * (s - x1);
      x2 += a * (x1 - x2);
      y1 += b * (s - y1);
      low = Math.max(low, Math.abs(x2));
      mid = Math.max(mid, Math.abs(y1 - x2));
      high = Math.max(high, Math.abs(s - y1));
      power += s * s;
    }
    bands[0][k] = low; bands[1][k] = mid; bands[2][k] = high;
    if (k % 240 === 239) { blocks.push(Math.sqrt(power / (240 * per))); power = 0; }
    // A long song would hold the page still, so it is done in short turns.
    if (k % 512 === 0 && performance.now() - since > 12) { await breathe(); since = performance.now(); }
  }
  const draw = (d: Float32Array) => { const top = d.reduce((m, v) => Math.max(m, v), 0.02); return Uint8Array.from(d, (v) => Math.round((v / top) ** 0.8 * 255)); };
  // The loud parts set the level, not the quiet ones.
  const loud = blocks.sort((p, q) => p - q)[Math.floor(blocks.length * 0.8)] || 0.1;
  return { l, r, peaks: { rate: rate / per, low: draw(bands[0]), mid: draw(bands[1]), high: draw(bands[2]) }, trim: Math.max(0.25, Math.min(3, 0.17 / loud)) };
}
