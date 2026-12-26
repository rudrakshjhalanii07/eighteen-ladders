import type { Cycle } from "./tabla";

export type TaalFamily = "songs" | "concert" | "slow" | "thumri" | "pakhawaj" | "odd";
export type Taal = Cycle & { id: string; name: string; family: TaalFamily; /** Matras a minute. */ bpm: number; about: string };

/** As laid out on screen, six taals to a row. */
export const TAAL_FAMILIES: { id: TaalFamily; name: string }[] = [
  { id: "songs", name: "Songs" }, { id: "concert", name: "Concert" },
  { id: "slow", name: "Slow khayal" }, { id: "thumri", name: "Thumri" },
  { id: "pakhawaj", name: "From the pakhawaj" }, { id: "odd", name: "Rare counts" },
];

export const TAALS: Taal[] = [
  { id: "keherwa", name: "Keherwa", family: "songs", bpm: 168, theka: "Dha Ge Na Tin | Na Ke Dhin Na", claps: ["X", "0"], about: "Eight quick counts, and the most common taal in film songs, folk songs and bhajans. If you have clapped along to a Hindi song, you have probably clapped this." },
  { id: "dadra", name: "Dadra", family: "songs", bpm: 150, theka: "Dha Dhin Na | Dha Tin Na", claps: ["X", "0"], about: "Two groups of three that sway like a swing. The second group is the first again, with the bass taken out of its middle." },
  { id: "rupak", name: "Rupak", family: "songs", bpm: 104, theka: "Tin Tin Na | Dhin Na | Dhin Na", claps: ["0", "1", "2"], about: "Seven counts that begin lightly. Where other taals land with a heavy Dha, Rupak opens with a wave of the hand and no bass." },
  { id: "teental", name: "Teental", family: "concert", bpm: 132, theka: "Dha Dhin Dhin Dha | Dha Dhin Dhin Dha | Dha Tin Tin Ta | Ta Dhin Dhin Dha", claps: ["X", "2", "0", "3"], about: "Sixteen counts in four equal rows. It is the first taal most players learn and the one they come back to all their lives. Listen for the bass leaving in the third row." },
  { id: "ektaal", name: "Ektaal", family: "concert", bpm: 96, theka: "Dhin Dhin | Dha.Ge ti.ra.ki.ta | Tun Na | Kat Ta | Dha.Ge ti.ra.ki.ta | Dhin Na", claps: ["X", "0", "2", "0", "3", "4"], about: "Twelve counts in pairs. The quick run on counts 4 and 10 is the landmark. In a slow khayal one round of it can last a minute." },
  { id: "jhaptal", name: "Jhaptal", family: "concert", bpm: 108, theka: "Dhin Na | Dhin Dhin Na | Tin Na | Dhin Dhin Na", claps: ["X", "2", "0", "3"], about: "Ten counts as two and three, twice. It limps, and then limps again without its bass." },
  { id: "tilwada", name: "Tilwada", family: "slow", bpm: 60, theka: "Dha ti.ra.ki.ta Dhin Dhin | Dha Dha Tin Tin | Ta ti.ra.ki.ta Dhin Dhin | Dha Dha Dhin Dhin", claps: ["X", "2", "0", "3"], about: "The same sixteen counts as Teental, made for singing slowly. Quick runs fill the long gaps so that nobody loses the count." },
  { id: "jhoomra", name: "Jhoomra", family: "slow", bpm: 54, theka: "Dhin -.Dha ti.ra.ki.ta | Dhin Dhin Dha.Ge ti.ra.ki.ta | Tin -.Ta ti.ra.ki.ta | Dhin Dhin Dha.Ge ti.ra.ki.ta", claps: ["X", "2", "0", "3"], about: "Fourteen slow counts for the most unhurried singing there is. A Dha that comes half a count late gives it its sway." },
  { id: "ada-chautaal", name: "Ada Chautaal", family: "slow", bpm: 80, theka: "Dhin ti.ra.ki.ta | Dhin Na | Tun Na | Kat Ta | ti.ra.ki.ta Dhin | Na Dhin | Dhin Na", claps: ["X", "2", "0", "3", "0", "4", "0"], about: "Seven pairs, with four claps and three waves taking turns. The two quick runs sit at opposite ends of their pairs." },
  { id: "deepchandi", name: "Deepchandi", family: "thumri", bpm: 112, theka: "Dha Dhin - | Dha Dha Tin - | Ta Tin - | Dha Dha Dhin -", claps: ["X", "2", "0", "3"], about: "Three and four, twice. Every section ends in silence, and that breath is what makes it romantic. Songs for the festival of Holi often use it." },
  { id: "jat", name: "Jat", family: "thumri", bpm: 120, theka: "Dha - Dhin - | Dha Dha Tin - | Ta - Tin - | Dha Dha Dhin -", claps: ["X", "2", "0", "3"], about: "Deepchandi with two more rests, which makes fourteen counts into sixteen. The words of a thumri have room to be turned over." },
  { id: "sitarkhani", name: "Sitarkhani", family: "thumri", bpm: 150, theka: "Dha Ge.Dhin -.Ge Dha | Dha Ge.Dhin -.Ge Dha | Dha Ke.Tin -.Ke Ta | Ta Ge.Dhin -.Ge Dha", claps: ["X", "2", "0", "3"], about: "Teental with a swing. The Dhin comes half a count late, so the beat skips. Singers call it Punjabi or Addha." },
  { id: "chautaal", name: "Chautaal", family: "pakhawaj", bpm: 92, theka: "Dha Dha | Din Ta | ki.ta Dha | Din Ta | ti.ta ka.ta | Ga.Di Ga.Na", claps: ["X", "0", "2", "0", "3", "4"], about: "The great taal of dhrupad, the oldest style of singing still performed. Twelve counts like Ektaal, but open, heavy and grand." },
  { id: "dhamar", name: "Dhamar", family: "pakhawaj", bpm: 88, theka: "Ka Dhe ta Dhe ta | Dha - | Ga ti ta | ti ta Ta -", claps: ["X", "2", "0", "3"], about: "Fourteen counts cut into five, two, three and four. The first count is a dry Ka, so the ear hears the Dha on six as the landing." },
  { id: "sooltaal", name: "Sooltaal", family: "pakhawaj", bpm: 126, theka: "Dha Dha | Din Ta | ki.ta Dha | ti.ta ka.ta | Ga.Di Ga.Na", claps: ["X", "0", "2", "3", "0"], about: "Chautaal with one pair taken out. Ten counts, usually fast, for the bright end of a dhrupad concert." },
  { id: "tivra", name: "Tivra", family: "pakhawaj", bpm: 112, theka: "Dha Din Ta | ti.ta ka.ta | Ga.Di Ga.Na", claps: ["X", "2", "3"], about: "Seven counts like Rupak, but with three claps and no wave. It starts with its full weight instead of holding back." },
  { id: "rudra", name: "Rudra", family: "odd", bpm: 100, theka: "Dha Din Ta | Dhe ta | Kat ta | ti.ta ka.ta | Ga.Di Ga.Na", claps: ["X", "2", "0", "3", "4"], about: "Eleven counts: one group of three, then four pairs. Players choose it to show that they can feel at home anywhere." },
  { id: "savari", name: "Pancham Savari", family: "odd", bpm: 72, theka: "Dhin Na Dhi.Dhi | Kat Dhi.Dhi Na.Dhi Dhi.Na | ti.kra Tin.Na ti.ra.ki.ta Tun.Na | Kat.Ta Dhi.Dhi Na.Dhi Dhi.Na", claps: ["X", "2", "0", "3"], about: "Fifteen counts: three rows of four with one count missing from the first. Most of its counts hold two syllables, so it speaks quickly." },
];
export const taalById = (id: string) => TAALS.find((t) => t.id === id) ?? TAALS[3];
/** Same order as on screen, so the arrow keys follow the eye. */
export const TAAL_ORDER = TAAL_FAMILIES.flatMap((f) => TAALS.filter((t) => t.family === f.id));
