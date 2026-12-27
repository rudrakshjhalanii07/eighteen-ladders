import { audio } from "./audio";
import { DECKS, REACH, type Band, type DeckId } from "./dj";
import type { Pressing } from "./dj-tracks";

/** What a deck last said about itself, on the audio clock. */
type Report = { pos: number; v: number; on: boolean; time: number; held: boolean };
type Loop = { from: number; to: number };
type Chain = {
  node: AudioWorkletNode; trim: GainNode; bands: Record<Band, BiquadFilterNode>; low: BiquadFilterNode; high: BiquadFilterNode;
  fader: GainNode; cross: GainNode; cue: GainNode; send: GainNode; delay: DelayNode; meter: AnalyserNode; pan: StereoPannerNode;
};

/** The sound of the console: two decks, their channels, and the two ways out, to the room and to the headphones. */
class DjEngine {
  private ctx?: AudioContext;
  private chains?: Record<DeckId, Chain>;
  private opening?: Promise<void>;
  private room!: GainNode;
  private phones!: GainNode;
  private reports: Record<DeckId, Report> = { 1: { pos: 0, v: 0, on: false, time: 0, held: false }, 2: { pos: 0, v: 0, on: false, time: 0, held: false } };
  private ends: Record<DeckId, number> = { 1: 0, 2: 0 };
  private loops: Record<DeckId, Loop | null> = { 1: null, 2: null };
  private scope = new Float32Array(512);
  /** A deck came to the end of its track. */
  onStop?: (deck: DeckId) => void;
  /** The connection to the speakers was replaced, so everything has to be loaded and set again. */
  onRenew?: () => void;

  /** Builds the console, or builds it again if the browser has dropped the sound. */
  open(): Promise<void> {
    const desk = audio.desk();
    if (this.ctx === desk.ctx && this.opening) return this.opening;
    const again = !!this.ctx;
    this.ctx = desk.ctx;
    this.chains = undefined;
    this.opening = this.build(desk.ctx, desk.out).then(() => { if (again) this.onRenew?.(); });
    // A failure may be a passing one, such as a lost connection, so the next try starts afresh.
    this.opening.catch(() => { this.opening = undefined; });
    return this.opening;
  }
  get rate() { return this.ctx?.sampleRate ?? 44100; }
  get now() { return this.ctx?.currentTime ?? 0; }
  get ready() { return !!this.chains; }

  private async build(ctx: AudioContext, out: AudioNode) {
    await ctx.audioWorklet.addModule("/dj-deck.js");
    const sum = new GainNode(ctx);
    this.room = new GainNode(ctx);
    sum.connect(this.room).connect(out);
    // With headphones chosen, the left ear hears the deck being prepared and the right ear the room.
    this.phones = new GainNode(ctx, { gain: 0 });
    const ears = new ChannelMergerNode(ctx, { numberOfInputs: 2 });
    const mono = () => new GainNode(ctx, { channelCount: 1, channelCountMode: "explicit", channelInterpretation: "speakers" });
    const [left, right] = [mono(), mono()];
    left.connect(ears, 0, 0);
    sum.connect(right).connect(ears, 0, 1);
    ears.connect(this.phones).connect(out);

    const chains = {} as Record<DeckId, Chain>;
    for (const d of DECKS) {
      const node = new AudioWorkletNode(ctx, "dj-deck", { numberOfInputs: 0, outputChannelCount: [2] });
      const filter = (type: BiquadFilterType, frequency: number, Q: number) => new BiquadFilterNode(ctx, { type, frequency, Q });
      const c: Chain = {
        node, trim: new GainNode(ctx), bands: { low: filter("lowshelf", 260, 0), mid: filter("peaking", 1000, 0.55), high: filter("highshelf", 3600, 0) },
        low: filter("lowpass", 20000, 1), high: filter("highpass", 10, 1),
        fader: new GainNode(ctx), cross: new GainNode(ctx), cue: new GainNode(ctx, { gain: 0 }), send: new GainNode(ctx, { gain: 0 }),
        delay: new DelayNode(ctx, { maxDelayTime: 2, delayTime: 0.35 }), meter: new AnalyserNode(ctx, { fftSize: 512 }), pan: new StereoPannerNode(ctx),
      };
      node.connect(c.trim).connect(c.bands.low).connect(c.bands.mid).connect(c.bands.high).connect(c.low).connect(c.high);
      c.high.connect(c.meter);
      c.high.connect(c.cue).connect(left);
      c.high.connect(c.fader).connect(c.cross).connect(c.pan).connect(sum);
      // The echo is fed after the fader, but heard past it: close the fader and the trail goes on alone.
      const back = new GainNode(ctx, { gain: 0.62 });
      c.cross.connect(c.send).connect(c.delay);
      c.delay.connect(filter("highpass", 260, 0.5)).connect(back).connect(c.delay);
      back.connect(sum);
      node.port.onmessage = ({ data }: MessageEvent<Report>) => {
        const was = this.reports[d].on;
        this.reports[d] = data;
        if (was && !data.on && data.pos >= this.ends[d] - 2) this.onStop?.(d);
      };
      chains[d] = c;
    }
    if (this.ctx === ctx) this.chains = chains;
  }

  private say(d: DeckId, message: Record<string, unknown>) { this.chains?.[d].node.port.postMessage(message); }
  private glide(p: AudioParam, v: number, time = 0.012) { p.setTargetAtTime(v, this.now, time); }

  // Decks -----------------------------------------------------------------------

  load(d: DeckId, { l, r, trim }: Pressing) {
    this.loops[d] = null;
    this.ends[d] = l.length - 1;
    this.reports[d] = { pos: 0, v: 0, on: false, time: this.now, held: false };
    this.say(d, { do: "load", l, r });
    if (this.chains) this.chains[d].trim.gain.value = trim;
  }
  /** Where the needle is, in seconds of the track. `ago` looks back, to the moment that is being heard now. */
  at(d: DeckId, ago = 0) {
    const { pos, v, time } = this.reports[d];
    let now = pos + v * (this.now - time - ago) * this.rate;
    const loop = this.loops[d];
    if (loop && v > 0 && pos < loop.to && now >= loop.to) now -= loop.to - loop.from;
    return Math.max(0, now / this.rate);
  }
  speed(d: DeckId) { return this.reports[d].v; }
  /** `when` is on the audio clock, and lets a start land on an exact sample. */
  play(d: DeckId, from?: number, when?: number) {
    if (when === undefined) this.reports[d] = { ...this.reports[d], on: true };
    this.say(d, { do: "play", at: when, ...(from === undefined ? {} : { pos: from * this.rate }) });
  }
  pause(d: DeckId) { this.reports[d] = { ...this.reports[d], on: false }; this.say(d, { do: "pause" }); }
  /** Drops anything that was planned but hasn't happened. */
  forget(d: DeckId) { this.say(d, { do: "forget" }); }
  jump(d: DeckId, to: number, when?: number) {
    if (when === undefined) this.reports[d] = { ...this.reports[d], pos: to * this.rate, time: this.now };
    this.say(d, { do: "jump", pos: to * this.rate, at: when });
  }
  shift(d: DeckId, seconds: number) {
    const r = this.reports[d];
    this.reports[d] = { ...r, pos: r.pos + seconds * this.rate };
    this.say(d, { do: "shift", by: seconds * this.rate });
  }
  setTempo(d: DeckId, tempo: number) { this.say(d, { do: "rate", rate: 1 + tempo * REACH }); }
  bend(d: DeckId, by: number) { this.say(d, { do: "bend", bend: by }); }
  setLock(d: DeckId, on: boolean) { this.say(d, { do: "lock", on }); }
  loop(d: DeckId, loop: { from: number; to: number } | null) {
    this.loops[d] = loop && { from: loop.from * this.rate, to: loop.to * this.rate };
    this.say(d, { do: "loop", loop: this.loops[d] });
  }
  /** The hand on the platter, holding the record at a place in seconds. */
  hand(d: DeckId, at: number | null) { this.say(d, { do: "hand", pos: at === null ? null : at * this.rate }); }
  spin(d: DeckId, v: number, seconds: number) { this.say(d, { do: "spin", v, seconds }); }

  // Mixer -------------------------------------------------------------------------

  /** Turned fully down a band is gone. Turned up it gains 6 dB. */
  band(d: DeckId, band: Band, v: number) { if (this.chains) this.glide(this.chains[d].bands[band].gain, v < 0.5 ? -44 * (1 - v * 2) ** 1.6 : (v - 0.5) * 12); }
  filter(d: DeckId, v: number) {
    const c = this.chains?.[d];
    if (!c) return;
    // A little room in the middle where the knob does nothing.
    const [down, up] = [Math.max(0, (0.48 - v) / 0.48), Math.max(0, (v - 0.52) / 0.48)];
    this.glide(c.low.frequency, down ? 14000 * (90 / 14000) ** down : 20000);
    this.glide(c.high.frequency, up ? 30 * (7500 / 30) ** up : 10);
    this.glide(c.low.Q, 1 + down * 3);
    this.glide(c.high.Q, 1 + up * 3);
  }
  fader(d: DeckId, v: number) { if (this.chains) this.glide(this.chains[d].fader.gain, v ** 1.7, 0.006); }
  cross(d: DeckId, v: number) { if (this.chains) this.glide(this.chains[d].cross.gain, v, 0.004); }
  echo(d: DeckId, on: boolean, beat: number) {
    const c = this.chains?.[d];
    if (!c) return;
    c.delay.delayTime.value = Math.min(1.9, beat * 0.75);
    this.glide(c.send.gain, on ? 0.75 : 0);
  }
  setPhones(on: boolean) { if (this.chains) { this.glide(this.room.gain, on ? 0 : 1); this.glide(this.phones.gain, on ? 1 : 0); } }
  cue(d: DeckId, on: boolean) { if (this.chains) this.glide(this.chains[d].cue.gain, on ? 0.9 : 0); }
  /** Puts a deck in one ear, for the listening quiz. */
  pan(d: DeckId, side: number) { if (this.chains) this.chains[d].pan.pan.value = side; }
  level(d: DeckId) {
    const c = this.chains?.[d];
    if (!c) return 0;
    c.meter.getFloatTimeDomainData(this.scope);
    let top = 0;
    for (const x of this.scope) top = Math.max(top, Math.abs(x));
    return top;
  }
}

export const engine = new DjEngine();
