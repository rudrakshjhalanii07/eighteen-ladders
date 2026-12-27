/*
 * One deck of the DJ console, run on the audio thread. It reads a track at any speed, forwards or backwards,
 * and can keep the notes at their pitch while the speed changes.
 */

/** Length of a slice when the pitch is kept, and how far a slice may move to line up with the one before it. */
const HOP = 1024;
const REACH = 220;

class Deck extends AudioWorkletProcessor {
  constructor() {
    super();
    this.l = this.r = null;
    this.pos = 0;
    /** The speed right now. `rate` is where the tempo slider is, and `bend` a push on the rim. */
    this.v = 0;
    this.rate = 1;
    this.bend = 0;
    this.on = false;
    this.lock = true;
    this.loop = null;
    /** Where the hand on the platter wants the record to be. */
    this.hand = null;
    /** How quickly the platter takes up a new speed, as a share per sample. */
    this.grab = 0.008;
    this.plans = [];
    /** Two slices that fade into each other. */
    this.before = this.after = 0;
    this.i = HOP;
    this.stretching = false;
    this.fade = Float32Array.from({ length: HOP }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / HOP));
    this.last = [0, 0];
    this.gap = [0, 0];
    this.mend = false;
    this.blocks = 0;
    this.port.onmessage = ({ data }) => {
      if (data.at && data.at > currentTime) this.plans.push(data);
      else this.act(data);
    };
  }

  act(m) {
    switch (m.do) {
      case "load":
        Object.assign(this, { l: m.l, r: m.r, pos: m.pos ?? 0, on: false, v: 0, loop: null, hand: null, bend: 0, mend: true });
        this.plans = [];
        break;
      case "play": this.on = true; if (m.pos !== undefined) this.jump(m.pos); break;
      case "pause": this.on = false; break;
      case "jump": this.jump(m.pos); break;
      case "shift": this.jump(this.pos + m.by); break;
      case "rate": this.rate = m.rate; break;
      case "bend": this.bend = m.bend; break;
      case "lock": this.lock = m.on; this.mend = true; break;
      case "forget": this.plans = []; break;
      case "loop":
        this.loop = m.loop;
        // A shorter loop than before may already be over.
        if (this.loop && this.pos >= this.loop.to) this.jump(this.loop.from + ((this.pos - this.loop.from) % (this.loop.to - this.loop.from)));
        break;
      case "hand":
        this.hand = m.pos;
        // A record that is thrown keeps turning for a moment after the hand has left it.
        if (m.pos === null) this.grab = Math.abs(this.v) > 1.6 ? 1 / (sampleRate * 0.22) : 1 / (sampleRate * 0.02);
        break;
      case "spin": this.v = m.v; this.grab = 1 / (sampleRate * m.seconds); break;
    }
    if (m.do !== "rate" && m.do !== "bend") this.tell();
  }
  jump(pos) { this.pos = pos; this.i = HOP; this.stretching = false; this.mend = true; }

  tell() { this.port.postMessage({ pos: this.pos, v: this.v, on: this.on, time: currentTime, held: this.hand !== null }); }

  /** A place in the track, taking the loop into account. */
  wrap(at) { return this.loop && at >= this.loop.to && this.pos < this.loop.to ? at - (this.loop.to - this.loop.from) : at; }

  /** Finds the next slice: near where the track should be, and as much like the end of the last slice as possible. */
  slice() {
    const { l, r } = this;
    const want = Math.round(this.pos);
    if (!this.stretching) { this.stretching = true; this.before = want - HOP; this.after = want; this.i = 0; return; }
    this.before = this.wrap(this.after);
    const tail = this.before + HOP;
    let best = 0;
    let top = -Infinity;
    for (let off = -REACH; off <= REACH; off += 4) {
      let same = 0;
      let size = 1e-6;
      for (let j = 0; j < HOP; j += 12) {
        const a = Math.round(this.wrap(tail + j));
        const b = Math.round(this.wrap(want + off + j));
        const x = (l[a] ?? 0) + (r[a] ?? 0);
        const y = (l[b] ?? 0) + (r[b] ?? 0);
        same += x * y;
        size += y * y;
      }
      // All else being equal, stay on the beat.
      const score = (same / Math.sqrt(size)) * (1 - Math.abs(off) / 2400);
      if (score > top) { top = score; best = off; }
    }
    this.after = want + best;
    this.i = 0;
  }

  /** A smooth curve through the four samples round a place that falls between two of them. */
  read(d, at) {
    const i = Math.floor(at);
    const f = at - i;
    const a = d[i - 1] ?? 0;
    const b = d[i] ?? 0;
    const c = d[i + 1] ?? 0;
    const e = d[i + 2] ?? 0;
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a)));
  }

  process(_, [out]) {
    const [left, right] = out;
    const { l, r } = this;
    if (!l) return true;
    const end = l.length - 1;
    for (let n = 0; n < left.length; n++) {
      if (this.plans.length) {
        const now = currentTime + n / sampleRate;
        const due = this.plans.filter((p) => p.at <= now);
        if (due.length) { this.plans = this.plans.filter((p) => p.at > now); due.forEach((p) => this.act(p)); }
      }
      const held = this.hand !== null;
      const want = held ? Math.max(-14, Math.min(14, (this.hand - this.pos) / (sampleRate * 0.014))) : this.on ? this.rate * (1 + this.bend) : 0;
      this.v += (want - this.v) * (held ? 0.02 : this.grab);
      const settled = Math.abs(want - this.v) < 0.0004;
      if (settled) { this.v = want; if (!held) this.grab = 0.008; }

      let x = 0;
      let y = 0;
      const stretch = this.lock && !held && this.on && settled && Math.abs(this.v - 1) > 0.0004 && Math.abs(this.v - 1) < 0.4;
      if (stretch) {
        if (!this.stretching) this.mend = true;
        if (this.i >= HOP || !this.stretching) this.slice();
        const w = this.fade[this.i];
        const a = Math.round(this.wrap(this.before + HOP + this.i));
        const b = Math.round(this.wrap(this.after + this.i));
        x = (l[a] ?? 0) * (1 - w) + (l[b] ?? 0) * w;
        y = (r[a] ?? 0) * (1 - w) + (r[b] ?? 0) * w;
        this.i++;
      } else {
        if (this.stretching) { this.stretching = false; this.i = HOP; this.mend = true; }
        // A record that hardly moves makes no sound.
        const loud = Math.min(1, Math.abs(this.v) * 12);
        if (loud > 0.0005) { x = this.read(l, this.pos) * loud; y = this.read(r, this.pos) * loud; }
      }

      // After a jump the sound carries on from where it was and slides across, so that nothing clicks.
      if (this.mend) { this.gap[0] = this.last[0] - x; this.gap[1] = this.last[1] - y; this.mend = false; }
      x += this.gap[0];
      y += this.gap[1];
      this.gap[0] *= 0.982;
      this.gap[1] *= 0.982;
      this.last[0] = left[n] = x;
      this.last[1] = right[n] = y;

      this.pos += this.v;
      if (this.loop && !held && this.v > 0 && this.pos >= this.loop.to && this.pos - this.v < this.loop.to) {
        this.pos -= this.loop.to - this.loop.from;
        // Slices already look past the end of the loop.
        if (!stretch) this.mend = true;
      }
      if (this.pos >= end) { this.pos = end; if (!held) { this.on = false; this.v = 0; } }
      if (this.pos < 0) { this.pos = 0; if (!held && !this.on) this.v = 0; }
    }
    if (++this.blocks % 6 === 0) this.tell();
    return true;
  }
}

registerProcessor("dj-deck", Deck);
