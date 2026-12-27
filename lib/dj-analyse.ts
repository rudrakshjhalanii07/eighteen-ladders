import type { Key } from "./dj";

/** Finds the tempo, the beats and the key of a song the player brings along. All of it stays in the browser. */

const breathe = () => new Promise<void>((done) => setTimeout(done, 0));

/** How much louder each short slice is than the one before, with the kick counted most. */
function onsets(x: Float32Array, rate: number, hop: number) {
  const n = Math.floor(x.length / hop);
  const out = new Float32Array(n);
  const a = 1 - Math.exp((-2 * Math.PI * 150) / rate);
  let [low, before, beforeAll] = [0, 0, 0];
  for (let k = 0; k < n; k++) {
    let [deep, all] = [0, 0];
    for (let i = k * hop; i < (k + 1) * hop; i++) { low += a * (x[i] - low); deep += low * low; all += x[i] * x[i]; }
    const [d, f] = [Math.log(1e-4 + deep / hop), Math.log(1e-4 + all / hop)];
    if (k) out[k] = Math.max(0, d - before) + 0.4 * Math.max(0, f - beforeAll);
    before = d;
    beforeAll = f;
  }
  return out;
}

/** Folds the onsets of a whole song onto one beat. The right tempo piles them all up in one place. */
function pile(env: Float32Array, per: number, bins = 48) {
  const h = new Float32Array(bins);
  for (let i = 0; i < env.length; i++) if (env[i]) h[Math.floor(((i / per) % 1) * bins)] += env[i];
  let [top, at] = [0, 0];
  for (let i = 0; i < bins; i++) { const v = h[i] + 0.6 * (h[(i + 1) % bins] + h[(i + bins - 1) % bins]); if (v > top) { top = v; at = i; } }
  return { top, at: (at + 0.5) / bins };
}

export async function findBeat(x: Float32Array, rate: number): Promise<{ bpm: number; offset: number }> {
  const hop = Math.round(rate / 200);
  const env = onsets(x, rate, hop);
  const fps = rate / hop;
  await breathe();
  // First a rough answer: how well the song matches itself, shifted by one beat.
  let [rough, best] = [120, -1];
  for (let bpm = 70; bpm <= 180; bpm += 0.5) {
    const lag = (60 / bpm) * fps;
    let sum = 0;
    for (const times of [1, 2, 4]) { const by = Math.round(lag * times); for (let i = by; i < env.length; i += 2) sum += env[i] * env[i - by] / (env.length - by); }
    // Between a tempo and its half or double, take the one people would tap.
    const score = sum * Math.exp(-0.5 * (Math.log2(bpm / 122) / 0.62) ** 2);
    if (score > best) { best = score; rough = bpm; }
  }
  await breathe();
  let [bpm, top] = [rough, -1];
  for (const [reach, grain] of [[1.2, 0.05], [0.06, 0.005]]) {
    const round = bpm;
    top = -1;
    for (let b = round - reach; b <= round + reach; b += grain) { const p = pile(env, (60 / b) * fps); if (p.top > top) { top = p.top; bpm = b; } }
  }
  // Music made on a computer has a whole number for its tempo.
  if (Math.abs(bpm - Math.round(bpm)) < 0.05) bpm = Math.round(bpm);
  const per = (60 / bpm) * fps;
  const phase = pile(env, per).at * per;
  // The strongest of every four beats is most likely the first.
  const bars = [0, 0, 0, 0];
  for (let k = 0; phase + k * per < env.length - 2; k++) { const i = Math.round(phase + k * per); bars[k % 4] += env[i] + env[i + 1] + (env[i - 1] ?? 0); }
  const first = bars.indexOf(Math.max(...bars));
  return { bpm: Math.round(bpm * 100) / 100, offset: ((phase + first * per) * hop) / rate };
}

/** Radix-2 Fourier transform, in place. */
function fft(re: Float32Array, im: Float32Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const turn = (-2 * Math.PI) / len;
    for (let k = 0; k < len / 2; k++) {
      const [c, s] = [Math.cos(turn * k), Math.sin(turn * k)];
      for (let i = k; i < n; i += len) {
        const j = i + len / 2;
        const [x, y] = [re[j] * c - im[j] * s, re[j] * s + im[j] * c];
        re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y;
      }
    }
  }
}

/** How often each step of a scale is heard in a key, after Krumhansl and Kessler. */
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
export async function findKey(x: Float32Array, rate: number): Promise<Key> {
  const n = 16384;
  const notes = new Float64Array(12);
  const windows = 90;
  for (let w = 0; w < windows; w++) {
    const from = Math.floor(((x.length - n) * (w + 0.5)) / windows);
    if (from < 0) break;
    const [re, im] = [new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i++) re[i] = x[from + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
    fft(re, im);
    const own = new Float64Array(12);
    for (let k = Math.ceil((65 * n) / rate); k < (2000 * n) / rate; k++) {
      const midi = 69 + 12 * Math.log2((k * rate) / n / 440);
      // Only what is close to a real note counts.
      if (Math.abs(midi - Math.round(midi)) < 0.3) own[((Math.round(midi) % 12) + 12) % 12] += Math.sqrt(re[k] ** 2 + im[k] ** 2);
    }
    const sum = own.reduce((a, b) => a + b, 0) || 1;
    own.forEach((v, i) => { notes[i] += v / sum; });
    if (w % 10 === 9) await breathe();
  }
  const like = (shape: number[], pc: number) => {
    const [ma, mb] = [notes.reduce((a, b) => a + b, 0) / 12, shape.reduce((a, b) => a + b, 0) / 12];
    let [ab, aa, bb] = [0, 0, 0];
    for (let i = 0; i < 12; i++) { const [a, b] = [notes[(pc + i) % 12] - ma, shape[i] - mb]; ab += a * b; aa += a * a; bb += b * b; }
    return ab / Math.sqrt(aa * bb || 1);
  };
  let best: Key & { score: number } = { pc: 0, minor: false, score: -2 };
  for (let pc = 0; pc < 12; pc++) for (const minor of [false, true]) { const score = like(minor ? MINOR : MAJOR, pc); if (score > best.score) best = { pc, minor, score }; }
  return { pc: best.pc, minor: best.minor };
}
