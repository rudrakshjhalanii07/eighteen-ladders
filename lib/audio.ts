export type Sound = "piano" | "vibes" | "strings" | Pluck;
export type Pluck = "steel" | "nylon" | "muted";

/**
 * How each kind of string behaves. soft: how much treble is lost on every trip along the string.
 * ring: seconds until the note is gone. pick: where it is plucked, as a share of its length.
 */
const PLUCKS: Record<Pluck, { soft: number; ring: number; pick: number; edge: number; level: number }> = {
  steel: { soft: 0.16, ring: 7, pick: 0.17, edge: 0.75, level: 0.6 },
  nylon: { soft: 0.42, ring: 4.2, pick: 0.27, edge: 0.3, level: 0.72 },
  muted: { soft: 0.5, ring: 0.5, pick: 0.09, edge: 0.45, level: 0.8 },
};
const isPluck = (s: Sound): s is Pluck => s in PLUCKS;

/** Karplus-Strong: a burst of energy travels round a delay line as long as the string, losing treble each time. */
export function pluckedString(f: number, rate: number, tone: Pluck): Float32Array<ArrayBuffer> {
  const { soft, ring, pick, edge } = PLUCKS[tone];
  const seconds = Math.min(ring, 4.5);
  const out = new Float32Array(Math.ceil(rate * seconds));
  const period = rate / f;
  // The treble loss delays the loop by `soft` samples. An all-pass filter supplies the fraction that is left.
  let size = Math.floor(period - soft);
  let rest = period - soft - size;
  if (rest < 0.2) { size--; rest++; }
  const tune = (1 - rest) / (1 + rest);
  const keep = 10 ** (-3 / (f * ring));

  const burst = new Float32Array(size);
  let last = 0;
  for (let i = 0; i < size; i++) {
    // A string pulled into a corner and let go, roughened by the pick.
    const x = i / size;
    const corner = x < pick ? x / pick : (1 - x) / (1 - pick);
    last += edge * ((Math.random() * 2 - 1) * 0.55 + (corner - 0.5) * 1.1 - last);
    burst[i] = last;
  }
  const line = new Float32Array(size);
  const offset = Math.max(1, Math.round(size * pick));
  let mean = 0;
  for (let i = 0; i < size; i++) mean += line[i] = burst[i] - 0.8 * burst[(i - offset + size) % size];
  mean /= size;
  for (let i = 0; i < size; i++) line[i] -= mean;

  let before = 0;
  let inLast = 0;
  let outLast = 0;
  let peak = 0;
  for (let i = 0, at = 0; i < out.length; i++) {
    const x = line[at];
    out[i] = x;
    peak = Math.max(peak, Math.abs(x));
    const dull = keep * ((1 - soft) * x + soft * before);
    before = x;
    outLast = tune * (dull - outLast) + inLast;
    inLast = dull;
    line[at] = outLast;
    at = (at + 1) % size;
  }
  const fade = rate * 0.3;
  for (let i = 0; i < out.length; i++) {
    out[i] *= Math.min(1, i / 40, (out.length - i) / fade) / (peak || 1);
  }
  return out;
}

/** All times are performance.now() seconds, mapped onto the audio clock when scheduled. */
export const clock = () => performance.now() / 1000;

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

class AudioEngine {
  private ctx?: AudioContext;
  private out!: GainNode;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private pending = new Set<{ gain: GainNode; at: number }>();
  private drone?: { gain: GainNode; oscs: OscillatorNode[] };
  private bed!: GainNode;
  private volume = 0.8;
  private wood!: AudioNode;
  private plucks = new Map<string, AudioBuffer>();
  /** What each string is sounding, so a new note on it stops the old one. */
  private ringing = new Map<number, { gain: GainNode; at: number }[]>();
  sound: Sound = "piano";

  /** Builds the audio graph ahead of time: opening the device can take a second. */
  prepare() {
    if (!this.ctx) this.build();
  }

  /** Must run inside a user gesture the first time. */
  wake() {
    if (!this.ctx) this.build();
    if (this.ctx!.state !== "running") void this.ctx!.resume();
  }

  private build() {
    const ctx = (this.ctx = new AudioContext({ latencyHint: "interactive" }));
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 6;
    this.master.connect(limiter).connect(ctx.destination);

    this.out = ctx.createGain();
    this.out.connect(this.master);
    this.newBed();

    // The guitar body: air and top-plate resonances, and little above the reach of the wood.
    const stages = ([["highpass", 70, 0.7, 0], ["peaking", 104, 2.4, 5], ["peaking", 212, 2, 4], ["peaking", 430, 1.6, 2], ["highshelf", 5200, 0.7, -7]] as const).map(([type, f, q, gain]) => {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      b.gain.value = gain;
      return b;
    });
    stages.reduce((a, b) => { a.connect(b); return b; }).connect(this.out);
    this.wood = stages[0];

    const len = ctx.sampleRate * 2.4;
    const room = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = room.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
    }
    const reverb = ctx.createConvolver();
    reverb.buffer = room;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    this.out.connect(reverb).connect(wet).connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  }

  private at(t: number) {
    return this.ctx!.currentTime + Math.max(0, t - clock());
  }

  private voice(t: number, to: AudioNode = this.out) {
    const gain = this.ctx!.createGain();
    gain.connect(to);
    const entry = { gain, at: t };
    this.pending.add(entry);
    return { gain, done: () => { this.pending.delete(entry); gain.disconnect(); } };
  }

  private newBed() {
    this.bed = this.ctx!.createGain();
    this.bed.connect(this.out);
  }

  /** Fades out the accompaniment that is sounding or queued, ready for a new harmony. */
  clearBed() {
    if (!this.ctx) return;
    const old = this.bed;
    old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    setTimeout(() => old.disconnect(), 400);
    this.newBed();
  }

  /** One partial of a struck or plucked note. */
  private partial(f: number, level: number, decay: number, at: number, to: AudioNode) {
    const osc = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    osc.frequency.value = f;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    osc.connect(g).connect(to);
    osc.start(at);
    osc.stop(at + decay + 0.05);
    return osc;
  }

  /** `string` is the guitar string being played, when there is one. */
  note(midi: number, t = clock(), vel = 0.8, string?: number) {
    if (!this.ctx) return;
    if (isPluck(this.sound)) {
      this.string(midi, t, vel, this.sound, string);
      return;
    }
    const at = this.at(t);
    const f = freq(midi);
    const { gain, done } = this.voice(t);
    if (this.sound === "strings") {
      this.pad(f, at, 0.9, 0.16 * vel, 0.07, 1900, gain).onended = done;
      return;
    }
    if (this.sound === "vibes") {
      this.partial(f, 0.42 * vel, 2.6, at, gain).onended = done;
      this.partial(f * 4, 0.1 * vel, 0.6, at, gain);
      this.partial(f * 10, 0.025 * vel, 0.12, at, gain);
      this.tap(at, f * 5, 0.08 * vel, gain);
      return;
    }
    // Felt piano: stiff strings pull upper partials slightly sharp, and they die away first.
    [0.36, 0.2, 0.1, 0.07, 0.035, 0.02, 0.012].forEach((level, i) => {
      const n = i + 1;
      const osc = this.partial(f * n * Math.sqrt(1 + 0.0004 * n * n), level * vel * (i ? vel : 1), 2.8 / (1 + i * 0.55), at, gain);
      if (i === 0) osc.onended = done;
    });
    this.partial(f * 1.0009, 0.13 * vel, 2.4, at, gain);
    this.tap(at, 900, 0.1 * vel, gain);
  }

  private string(midi: number, t: number, vel: number, tone: Pluck, string?: number) {
    const ctx = this.ctx!;
    const id = `${tone}${midi}`;
    let buffer = this.plucks.get(id);
    if (!buffer) {
      const data = pluckedString(freq(midi), ctx.sampleRate, tone);
      buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
      buffer.copyToChannel(data, 0);
      this.plucks.set(id, buffer);
    }
    const at = this.at(t);
    const { gain, done } = this.voice(t, this.wood);
    const src = ctx.createBufferSource();
    const low = ctx.createBiquadFilter();
    // A harder pluck is brighter as well as louder.
    low.type = "lowpass";
    low.frequency.value = 1400 + 7600 * vel * vel;
    src.buffer = buffer;
    gain.gain.value = PLUCKS[tone].level * vel;
    src.connect(low).connect(gain);
    src.start(at);
    const entry = { gain, at };
    if (string !== undefined) {
      const same = this.ringing.get(string) ?? [];
      same.filter((v) => v.at <= at).forEach((v) => v.gain.gain.setTargetAtTime(0, at, 0.012));
      this.ringing.set(string, [...same, entry]);
    }
    src.onended = () => {
      done();
      if (string !== undefined) this.ringing.set(string, (this.ringing.get(string) ?? []).filter((v) => v !== entry));
    };
  }

  private pad(f: number, at: number, hold: number, level: number, attack: number, cutoff: number, to: AudioNode) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = cutoff;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + attack);
    g.gain.setValueAtTime(level, at + Math.max(attack, hold));
    g.gain.setTargetAtTime(0, at + Math.max(attack, hold), 0.18);
    low.connect(g).connect(to);
    const oscs = [-6, 0, 7].map((cents) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = cents;
      o.connect(low);
      o.start(at);
      o.stop(at + hold + 1.2);
      return o;
    });
    return oscs[0];
  }

  /** Accompaniment voices. They share a bed so a change of key can clear them together. */
  chord(midis: number[], t: number, seconds: number) {
    if (!this.ctx) return;
    midis.forEach((m) => this.pad(freq(m), this.at(t), seconds, 0.032, 0.12, 900, this.bed));
  }
  bass(midi: number, t: number, seconds: number) {
    if (!this.ctx) return;
    this.partial(freq(midi), 0.3, seconds, this.at(t), this.bed);
    this.partial(freq(midi) * 2, 0.07, seconds * 0.6, this.at(t), this.bed);
  }
  pluck(midi: number, t: number) {
    if (!this.ctx) return;
    this.partial(freq(midi), 0.13, 0.9, this.at(t), this.bed);
    this.partial(freq(midi) * 2, 0.04, 0.4, this.at(t), this.bed);
  }
  click(t: number, strong: boolean) {
    if (this.ctx) this.tap(this.at(t), strong ? 2400 : 1500, strong ? 0.5 : 0.28, this.bed);
  }

  private tap(at: number, f: number, level: number, to: AudioNode) {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise;
    const band = this.ctx!.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = Math.min(f, 6000);
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.04);
    src.connect(band).connect(g).connect(to);
    src.start(at);
  }

  private thump(t: number, from: number, to: number, level: number, decay: number) {
    if (!this.ctx) return;
    const at = this.at(t);
    const { gain, done } = this.voice(t);
    const osc = this.ctx.createOscillator();
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + decay);
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    osc.connect(gain);
    osc.start(at);
    osc.stop(at + decay);
    osc.onended = done;
  }

  drop() { this.thump(clock(), 150, 38, 0.6, 0.4); }

  /** Cancels notes that have been scheduled but have not sounded yet. */
  cancel() {
    const now = clock();
    this.pending.forEach((v) => { if (v.at > now) { v.gain.gain.cancelScheduledValues(0); v.gain.gain.value = 0; } });
  }

  setDrone(midi: number | null) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    if (this.drone) {
      const { gain, oscs } = this.drone;
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      oscs.forEach((o) => o.stop(ctx.currentTime + 1));
      this.drone = undefined;
    }
    if (midi === null) return;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(0.06, ctx.currentTime, 0.4);
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 520;
    low.connect(gain).connect(this.out);
    const oscs = [[-12, -4], [-12, 5], [0, 0]].map(([shift, cents]) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = freq(midi + shift);
      o.detune.value = cents;
      o.connect(low);
      o.start();
      return o;
    });
    this.drone = { gain, oscs };
  }

  setSound(sound: Sound) { this.sound = sound; }
  setVolume(v: number) {
    this.volume = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }
}

export const audio = new AudioEngine();
