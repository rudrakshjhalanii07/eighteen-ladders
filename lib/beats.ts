import { FOUR, TRIPLET, type Meter, type Pattern } from "./drums";
import type { Kit } from "./drum-sounds";

export type BeatFamily = "rock" | "dance" | "blues" | "hiphop" | "tropics" | "odd";
export type Beat = Meter & {
  id: string; name: string; family: BeatFamily; bpm: number; pattern: Pattern; about: string;
  /** Share of each pair of steps that the first one takes. 0.5 is even, 0.67 is a triplet. */
  swing?: number;
  kit?: Kit;
};

/** As laid out on screen, six beats to a row. */
export const BEAT_FAMILIES: { id: BeatFamily; name: string }[] = [
  { id: "rock", name: "Rock and pop" }, { id: "dance", name: "Dance" },
  { id: "blues", name: "Blues and jazz" }, { id: "hiphop", name: "Funk and hip-hop" },
  { id: "tropics", name: "Caribbean and Brazil" }, { id: "odd", name: "Other counts" },
];

const EIGHTHS = "x.x.x.x.x.x.x.x.";
const BACK = "....x.......x...";

export const BEATS: Beat[] = [
  { ...FOUR, id: "rock", name: "Rock", family: "rock", bpm: 100, pattern: { hat: EIGHTHS, snare: BACK, kick: "x.......x.x....." }, about: "Kick on one and three, snare on two and four, hi-hat all the way through. Most drummers learn this first, and most other beats are easier to understand once you have it." },
  { ...FOUR, id: "motown", name: "Motown", family: "rock", bpm: 124, pattern: { hat: EIGHTHS, snare: "x...x...x...x...", kick: "x.....x.x......." }, about: "The snare lands on all four beats, so the song never stops pushing. The kick is free to follow the bass." },
  { ...FOUR, id: "half-time", name: "Half-time", family: "rock", bpm: 140, pattern: { hat: EIGHTHS, snare: "........x.......", kick: "x.....x........." }, about: "One snare in the bar, on three. The hands move as fast as before, but the music seems to go at half the speed." },
  { ...FOUR, id: "punk", name: "Punk", family: "rock", bpm: 172, pattern: { hat: "x...x...x...x...", snare: "..x...x...x...x.", kick: "x...x...x...x..." }, about: "Kick, snare, kick, snare, twice as often as in rock. There is no time for decoration, and that is the point." },
  { ...FOUR, id: "disco", name: "Disco", family: "dance", bpm: 118, pattern: { hat: "x...x...x...x...", open: "..x...x...x...x.", snare: BACK, kick: "x...x...x...x..." }, about: "A kick on every beat and an open hi-hat in every gap. The boom and the hiss take turns, and house music still runs on the same idea." },
  { ...FOUR, id: "dnb", name: "Drum and bass", family: "dance", bpm: 174, pattern: { hat: EIGHTHS, snare: BACK, kick: "x.........x....." }, about: "A rock beat with the second kick pushed late, played very fast. The bass moves at half the speed underneath." },
  { ...TRIPLET, id: "shuffle", name: "Shuffle", family: "blues", bpm: 116, pattern: { hat: "x.xx.xx.xx.x", snare: "...x.....x..", kick: "x.....x....." }, about: "Each beat splits in three, and the middle part stays silent. That long-short limp is the walk of the blues." },
  { ...TRIPLET, id: "slow-blues", name: "Slow blues", family: "blues", bpm: 62, pattern: { hat: "xxxxxxxxxxxx", snare: "...x.....x..", kick: "x....xx....." }, about: "All three parts of every beat are played, slowly. Also called twelve-eight, after the twelve notes in the bar." },
  { ...TRIPLET, id: "swing", name: "Swing", family: "blues", bpm: 138, kit: "jazz", pattern: { ride: "x..x.xx..x.x", pedal: "...x.....x..", kick: "g..g..g..g.." }, about: "The ride cymbal carries the tune of the beat, the left foot closes the hi-hat on two and four, and the kick is felt more than heard." },
  { ...FOUR, id: "funk", name: "Funk", family: "hiphop", bpm: 98, pattern: { hat: "xxxxxxxxxxxxxxxx", snare: "....X..g.g..X..g", kick: "x.x.......x..x.." }, about: "The bar is cut into sixteen, and kick and snare play hide and seek in it. The quiet ghost notes matter as much as the loud ones." },
  { ...FOUR, id: "boom-bap", name: "Boom bap", family: "hiphop", bpm: 90, swing: 0.58, pattern: { hat: EIGHTHS, snare: BACK, kick: "x......x..x....." }, about: "Boom is the kick and bap is the snare. The small notes arrive slightly late, so the beat nods." },
  { ...FOUR, id: "trap", name: "Trap", family: "hiphop", bpm: 140, kit: "machine", pattern: { hat: "x.x.x.d.x.x.x.t.", snare: "........x.......", kick: "x.....x...x....." }, about: "A half-time snare, a long deep kick, and hi-hats that split into rolls faster than a hand can play." },
  { ...FOUR, id: "one-drop", name: "One drop", family: "tropics", bpm: 144, pattern: { hat: "x...x.x.x...x.x.", rim: "........x.......", kick: "........x......." }, about: "Reggae leaves beat one empty. Kick and rim drop together on three, and the silence before them does the work." },
  { ...FOUR, id: "dembow", name: "Dembow", family: "tropics", bpm: 94, kit: "machine", pattern: { hat: "..x...x...x...x.", snare: "...x..x....x..x.", kick: "x...x...x...x..." }, about: "The beat of reggaeton. The kick walks evenly while the snare counts three, three, two on top." },
  { ...FOUR, id: "bossa", name: "Bossa nova", family: "tropics", bpm: 68, kit: "jazz", pattern: { hat: "xxxxxxxxxxxxxxxx", rim: "x..x..x...x..x..", kick: "x..xx..xx..xx..x" }, about: "The kick rocks like a slow heartbeat and the rim clicks a pattern that never quite lines up with it. All of it is quiet." },
  { ...FOUR, id: "samba", name: "Samba", family: "tropics", bpm: 98, pattern: { hat: "XggXXggXXggXXggX", tom3: "....X.......X...", kick: "x..xx..xx..xx..x" }, about: "A parade squeezed onto one kit. The hi-hat shakes, the kick bounces, and the floor tom answers on two and four." },
  { groups: [4, 4, 4], quarter: 4, id: "waltz", name: "Waltz", family: "odd", bpm: 112, kit: "jazz", pattern: { ride: "x...x.x.x...", snare: "....x...x...", kick: "x..........." }, about: "Three beats instead of four. One low note and two light ones, and the bar turns round like the dancers." },
  { groups: [4, 4, 6], quarter: 4, id: "seven", name: "Seven", family: "odd", bpm: 126, pattern: { hat: "x.x.x.x.x.x.x.", snare: "....x.......x.", kick: "x.......x....." }, about: "Seven short counts, grouped as two, two and three. The last beat is half as long again, so the bar trips forward." },
];
export const beatById = (id: string) => BEATS.find((b) => b.id === id) ?? BEATS[0];
/** Same order as on screen, so the arrow keys follow the eye. */
export const BEAT_ORDER = BEAT_FAMILIES.flatMap((f) => BEATS.filter((b) => b.family === f.id));
