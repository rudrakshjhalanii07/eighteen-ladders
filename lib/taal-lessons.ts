import type { Show } from "./tabla";

type Stage = { title: string; text: string; show: Show };
/** Another way to say the same cycle. The counts and claps stay as they are. */
type Variation = { name: string; text: string; theka: string };
type Move = { name: string; to: string; text: string; /** The tempo carries over instead of changing to that of the new taal. */ same?: boolean };
export type TaalLesson = { headline: string; place: string; origin: string[]; heard: string[]; build: Stage[]; variations: Variation[]; moves: Move[]; /** What to practise, and what usually goes wrong. */ tip: string };

const ALL: Show = {};
const RIGHT: Show = { hand: "right" };
const LEFT: Show = { hand: "left" };
const first = (parts: number): Show => ({ parts });

export const TAAL_LESSONS: Record<string, TaalLesson> = {
  keherwa: {
    headline: "The one everybody already knows",
    place: "Folk music across North India",
    origin: [
      "Keherwa grew up in village songs and dances, not on the concert stage. It has hundreds of local forms, and players change its syllables freely as long as the lilt stays.",
      "Bhajans, qawwalis, ghazals and film songs all lean on it. The eight counts go by so quickly that most listeners feel them as two or four slow beats.",
    ],
    heard: ["Bhajans and qawwali", "A very large share of Hindi film songs"],
    build: [
      { title: "The right hand", text: "Na on 1, 3, 5 and 8, and Tin on 4 and 7. The small drum alone already sounds like a song.", show: RIGHT },
      { title: "The left hand", text: "Two bass notes at the start, a closed slap on 6, and a bass note on 7 that throws you back to the beginning.", show: LEFT },
      { title: "The first four", text: "Dha is both hands together: Na and Ge in one stroke. Then the hands take turns.", show: first(1) },
      { title: "All eight", text: "The second half starts without bass and gets it back on 7. That late return is the lilt.", show: ALL },
    ],
    variations: [
      { name: "Filled in", text: "Two syllables on counts 4 and 8. This is how the beat gets busier as a song warms up.", theka: "Dha Ge Na Tin.Na | Na Ke Dhin Na.Ge" },
      { name: "With room", text: "The third count of each half falls silent, which suits a slow ghazal.", theka: "Dha Ge - Tin | Na Ke - Dhin" },
      { name: "Running", text: "Closed taps fill the first half, as at the end of a fast qawwali.", theka: "Dha.Ge te.te Na.Ge Tin | Na.Ke te.te Dha.Ge Dhin" },
    ],
    moves: [
      { name: "Sway into Dadra", to: "dadra", text: "Four becomes three. Many songs save this for a slower, more tender verse." },
      { name: "Grow into Teental", to: "teental", text: "Two rounds of Keherwa take up the sixteen counts of Teental. The step from song to concert music is smaller than it looks." },
    ],
    tip: "Keep the Ge on count 2 light. If it is as heavy as the Dha before it, the beat trudges.",
  },
  dadra: {
    headline: "Six counts that sway",
    place: "Songs of the Ganges plain",
    origin: [
      "Dadra is the name of a taal and also of a light, playful kind of song that is sung to it. Those songs belong to the same world as the thumri, around Lucknow and Banaras.",
      "It is built from one idea. Say a line of three, then say it again with the bass missing from the middle.",
    ],
    heard: ["The songs also called dadra", "“Manjha” from the film Kai Po Che!"],
    build: [
      { title: "The right hand", text: "Na, Tin, Na, twice over. Both halves are the same for this hand.", show: RIGHT },
      { title: "The left hand", text: "Bass on 1, 2 and 4. The one that is missing, on 5, is the whole difference between the halves.", show: LEFT },
      { title: "The first three", text: "Dha and Dhin with both hands, then Na with the right alone.", show: first(1) },
      { title: "The whole swing", text: "Out with the bass, back without it.", show: ALL },
    ],
    variations: [
      { name: "Filled in", text: "The last count of each half splits in two and hurries you on.", theka: "Dha Dhin Na.Na | Dha Tin Na.Ge" },
      { name: "Barely there", text: "Only the first and last count of each half. The listener fills in the middle.", theka: "Dha - Na | Dha - Na" },
    ],
    moves: [
      { name: "Straighten into Keherwa", to: "keherwa", text: "One more count in each half. The sway turns into a walk." },
      { name: "Add one: Rupak", to: "rupak", text: "Six counts become seven. The first three stay as a group, but they lose their bass." },
    ],
    tip: "Lean on 1 and let 4 float. If both are equally strong, it sounds like a march in three.",
  },
  rupak: {
    headline: "The taal that starts with nothing",
    place: "Concert music and ghazals",
    origin: [
      "Every taal has a first count called sam, where everyone meets. It is nearly always marked by a clap and a heavy stroke. In Rupak it is marked by a wave of the hand and a Tin with no bass. Sam and khali, the empty count, are the same moment.",
      "The older seven of the pakhawaj, Tivra, starts with its full weight. Playing the two one after the other shows how much a single Dha can change.",
    ],
    heard: ["Ghazals and slow film songs, such as “Bawra Mann” from Hazaaron Khwaishein Aisi", "Sitar and sarod pieces in seven"],
    build: [
      { title: "The light three", text: "Tin, Tin, Na with the right hand. The left hand waits, which is harder than playing.", show: first(1) },
      { title: "The right hand", text: "Now all seven. After the first three it only says Tin, Na, Tin, Na.", show: RIGHT },
      { title: "The left hand", text: "Two bass notes in the whole cycle, on 4 and 6.", show: LEFT },
      { title: "All seven", text: "Light, then heavy, then heavy. Count it as three, two, two.", show: ALL },
    ],
    variations: [
      { name: "Filled in", text: "The Na at the end of each pair doubles.", theka: "Tin Tin Na | Dhin Na.Na | Dhin Na.Na" },
      { name: "With a run", text: "TiRaKiTa on count 3 carries you from the light part into the heavy one.", theka: "Tin Tin ti.ra.ki.ta | Dhin Na | Dhin Na" },
    ],
    moves: [
      { name: "Give it weight: Tivra", same: true, to: "tivra", text: "The same seven counts at the same speed, but the first is a full Dha. The floor comes back under your feet." },
      { name: "Double it: Deepchandi", same: true, to: "deepchandi", text: "Two sevens make fourteen. Three and four, three and four, with a breath at the end of each." },
    ],
    tip: "Don’t accent count 1 to help yourself. Feel it as the top of the swing, just before you fall into 4.",
  },
  teental: {
    headline: "Sixteen counts, one missing colour",
    place: "The centre of North Indian music",
    origin: [
      "Teental means three claps. Clap on 1, 5 and 13, and on 9 turn your palm up and wave. That silent sign is the khali, and the drum agrees with it: from 10 to 13 the bass goes quiet.",
      "The reason is practical. In a cycle this long, four equal rows would sound alike and you would soon be lost. Taking the bass out of one row tells you where you are without counting.",
      "Most tabla solos are in Teental, and so are most fast pieces for sitar and sarod. Players of all six schools, or gharanas, begin with it.",
    ],
    heard: ["Fast compositions for sitar, sarod and voice", "Most tabla solos and Kathak dance"],
    build: [
      { title: "The first row", text: "Dha Dhin Dhin Dha. Two strokes at the edge, with two rounder ones between them.", show: first(1) },
      { title: "The right hand", text: "All sixteen with the small drum. Every row is the same for this hand, so on its own you can’t tell where you are.", show: RIGHT },
      { title: "The left hand", text: "Bass everywhere except counts 10 to 13. This hand draws the map.", show: LEFT },
      { title: "Three rows", text: "Both hands, up to the wave on 9 and the light counts after it.", show: first(3) },
      { title: "The whole cycle", text: "The bass comes back on 14, three counts before sam, and everything leans towards the next Dha.", show: ALL },
    ],
    variations: [
      { name: "Filled in", text: "The inner strokes double. Players do this to raise the heat without raising the tempo.", theka: "Dha Dhin.Dhin Dhin.Dhin Dha | Dha Dhin.Dhin Dhin.Dhin Dha | Dha Tin.Tin Tin.Tin Ta | Ta Dhin.Dhin Dhin.Dhin Dha" },
      { name: "Run into sam", text: "A TiRaKiTa on the last count of the second and fourth rows.", theka: "Dha Dhin Dhin Dha | Dha Dhin Dhin ti.ra.ki.ta | Dha Tin Tin Ta | Ta Dhin Dhin ti.ra.ki.ta" },
      { name: "Bones only", text: "The first two counts of each row, then silence. Useful when a singer wants space.", theka: "Dha Dhin - - | Dha Dhin - - | Dha Tin - - | Ta Dhin - -" },
    ],
    moves: [
      { name: "Slow it down: Tilwada", to: "tilwada", text: "Still sixteen, still a wave on 9, at less than half the speed. TiRaKiTa keeps the long gaps alive." },
      { name: "Make it skip: Sitarkhani", to: "sitarkhani", text: "Delay the second stroke of every row by half a count. The frame stays and the feet start to dance." },
      { name: "Take four away: Ektaal", to: "ektaal", text: "From sixteen in fours to twelve in twos. A tihai is the polite way to say goodbye first." },
    ],
    tip: "Say it aloud before you play it, and clap 1, 5 and 13 while you do. If you can speak it you can nearly play it.",
  },
  ektaal: {
    headline: "Twelve, for the longest breath",
    place: "Khayal singing",
    origin: [
      "Ektaal is the favourite of khayal, the main style of classical song. At a slow speed each count is so long that the tabla player divides it further, and a round can take the better part of a minute. At a fast one the same twelve counts race by in a few seconds.",
      "It shares its claps with Chautaal, the twelve of the pakhawaj: 1, 5, 9 and 11, with waves on 3 and 7. The hands are different, but someone who can clap one can clap the other.",
    ],
    heard: ["Slow and fast khayal", "Taranas, songs made of drum and sitar syllables"],
    build: [
      { title: "The first pair", text: "Dhin, Dhin. Both hands, with the finger just inside the rim.", show: first(1) },
      { title: "Up to the run", text: "DhaGe puts two syllables in one count. TiRaKiTa puts four: right, right, left, right.", show: first(2) },
      { title: "The light middle", text: "Tun Na, Kat Ta. The deepest note of the small drum, then a dry slap from the left hand.", show: first(4) },
      { title: "All twelve", text: "The run comes round again on 10, and Dhin Na opens the door to sam.", show: ALL },
    ],
    variations: [
      { name: "Fast and plain", text: "Without the runs, as in a very quick song.", theka: "Dhin Dhin | Dha Tin | Tun Na | Kat Ta | Dha Tin | Dhin Na" },
      { name: "More runs", text: "Another TiRaKiTa on count 8 bridges the light middle.", theka: "Dhin Dhin | Dha.Ge ti.ra.ki.ta | Tun Na | Kat ti.ra.ki.ta | Dha.Ge ti.ra.ki.ta | Dhin Na" },
    ],
    moves: [
      { name: "Open it up: Chautaal", same: true, to: "chautaal", text: "The same twelve counts and the same claps, spoken by an older drum." },
      { name: "Add four: Teental", to: "teental", text: "A concert often goes this way: a slow khayal in Ektaal, then a fast one in Teental." },
    ],
    tip: "The four taps of TiRaKiTa must be even. Most people rush the Ki, because the left hand has been waiting for it.",
  },
  jhaptal: {
    headline: "Two and three, two and three",
    place: "Concert music",
    origin: [
      "Ten counts could be two fives, and in a way they are. Jhaptal divides each five into a short step and a long one. Then it repeats the pair with a single change: the bass on 6 is gone.",
      "It sits between the easy taals and the hard ones. The limp is regular enough to dance to and odd enough to keep a solo interesting.",
    ],
    heard: ["Medium-speed khayal and instrumental pieces", "Marathi theatre songs"],
    build: [
      { title: "Short step", text: "Dhin, Na.", show: first(1) },
      { title: "Long step", text: "Dhin, Na, then Dhin, Dhin, Na. This is half of the taal, and nearly all of it.", show: first(2) },
      { title: "The left hand", text: "Bass on 1, 3, 4, 8 and 9. Listen for the hole at 6.", show: LEFT },
      { title: "All ten", text: "The second half answers the first.", show: ALL },
    ],
    variations: [
      { name: "Filled in", text: "Every Na at the end of a group doubles.", theka: "Dhin Na.Na | Dhin Dhin Na.Na | Tin Na.Na | Dhin Dhin Na.Na" },
      { name: "With a run", text: "TiRaKiTa on 5 and 10 closes each half.", theka: "Dhin Na | Dhin Dhin ti.ra.ki.ta | Tin Na | Dhin Dhin ti.ra.ki.ta" },
    ],
    moves: [
      { name: "To the other ten: Sooltaal", to: "sooltaal", text: "Ten counts again, but in five equal pairs and with the open sound of the pakhawaj." },
      { name: "Add two: Ektaal", to: "ektaal", text: "The limp evens out into six pairs." },
    ],
    tip: "Say “short, long” in your head. If you count to ten you will lose the shape.",
  },
  tilwada: {
    headline: "Teental, stretched until it breathes",
    place: "Slow khayal, especially in Gwalior",
    origin: [
      "When singers slowed their songs down, the four long gaps in each row of Teental became too empty to hold. Tilwada answers by putting TiRaKiTa on the second count of rows one and three.",
      "It is still sixteen counts with claps on 1, 5 and 13. The run on count 2 is a signature: hear it and you know that sam has just gone by.",
    ],
    heard: ["Slow khayal, sung in long unhurried lines"],
    build: [
      { title: "The first row", text: "Dha, a quick run, then Dhin, Dhin. There is plenty of time, so don’t use it all at once.", show: first(1) },
      { title: "The first half", text: "The second row ends with Tin, Tin. The bass leaves early here, two counts before the wave.", show: first(2) },
      { title: "The left hand", text: "Bass, slap, bass, bass. Notice how long it stays away in the middle.", show: LEFT },
      { title: "All sixteen", text: "The third row is the first with Ta in place of Dha.", show: ALL },
    ],
    variations: [
      { name: "Without the runs", text: "Take them out and count 2 becomes very hard to place. This is why they are there.", theka: "Dha - Dhin Dhin | Dha Dha Tin Tin | Ta - Dhin Dhin | Dha Dha Dhin Dhin" },
      { name: "Filled in", text: "The Dhins double to carry the slow pulse.", theka: "Dha ti.ra.ki.ta Dhin.Dhin Dhin | Dha Dha Tin.Tin Tin | Ta ti.ra.ki.ta Dhin.Dhin Dhin | Dha Dha Dhin.Dhin Dhin" },
    ],
    moves: [
      { name: "Speed up: Teental", to: "teental", text: "The slow song ends and the fast one begins. The claps don’t move." },
      { name: "Lose two: Jhoomra", to: "jhoomra", text: "The other great slow taal. Fourteen counts, and a late Dha in place of an even one." },
    ],
    tip: "Halve each count silently. A slow taal is a fast one with most of the notes left out.",
  },
  jhoomra: {
    headline: "As slow as music gets",
    place: "Slow khayal",
    origin: [
      "Jhoomra belongs to the slowest singing in the tradition. A single round can last most of a minute, and the singer fills it with one line of words.",
      "It has the same three, four, three, four as Deepchandi, but where that taal rests, Jhoomra whispers. The Dha between counts 2 and 3 arrives half a count late and gives it a slow, heavy sway.",
    ],
    heard: ["Very slow khayal, as Amir Khan sang it"],
    build: [
      { title: "The late Dha", text: "Dhin, wait, Dha, then a quick run. The rest at the start of count 2 is the hardest thing here.", show: first(1) },
      { title: "The first seven", text: "Dhin, Dhin, DhaGe, TiRaKiTa. The second section has no surprises and brings you home.", show: first(2) },
      { title: "The left hand", text: "Hear how the bass thins out from 7 to 10.", show: LEFT },
      { title: "All fourteen", text: "Seven counts, then the same seven with a lighter beginning.", show: ALL },
    ],
    variations: [
      { name: "On time", text: "Put the late Dha back on the count and the sway is gone.", theka: "Dhin Dha ti.ra.ki.ta | Dhin Dhin Dha.Ge ti.ra.ki.ta | Tin Ta ti.ra.ki.ta | Dhin Dhin Dha.Ge ti.ra.ki.ta" },
      { name: "Filled in", text: "Doubling the Dhins helps everyone hold the pulse.", theka: "Dhin -.Dha ti.ra.ki.ta | Dhin.Dhin Dhin Dha.Ge ti.ra.ki.ta | Tin -.Ta ti.ra.ki.ta | Dhin.Dhin Dhin Dha.Ge ti.ra.ki.ta" },
    ],
    moves: [
      { name: "Lighten up: Deepchandi", to: "deepchandi", text: "The same claps and sections at twice the speed, with silences in place of the runs." },
      { name: "Then go fast: Teental", to: "teental", text: "After a very slow song, a quick one in sixteen feels like opening a window." },
    ],
    tip: "Don’t wait and then react. Let the half count run inside you and drop the Dha on its second half.",
  },
  "ada-chautaal": {
    headline: "Four claps, three waves",
    place: "Khayal and tabla solos",
    origin: [
      "Ada can mean crooked. Chautaal has twelve counts, and this taal has fourteen, still with four claps. After sam, claps and waves take turns all the way to the end.",
      "All seven sections are pairs, so nothing in the count is uneven. The difficulty is that seven pairs never divide into equal halves, and TiRaKiTa sits second in one pair and first in another.",
    ],
    heard: ["Khayal at a medium or slow speed", "Tabla solos by players who like a puzzle"],
    build: [
      { title: "Run, then rest", text: "Dhin, TiRaKiTa, Dhin, Na. The run falls on an even count.", show: first(2) },
      { title: "The light part", text: "Tun Na, Kat Ta, as in Ektaal.", show: first(4) },
      { title: "Run on the other foot", text: "Now TiRaKiTa starts a pair. If you were only following it, you would be a count off here.", show: first(5) },
      { title: "All fourteen", text: "Dhin, Na, Dhin, Dhin, Na: a small limp of its own before sam.", show: ALL },
    ],
    variations: [
      { name: "Without the runs", text: "Two rests instead. The empty counts show how much the runs were holding up.", theka: "Dhin - | Dhin Na | Tun Na | Kat Ta | - Dhin | Na Dhin | Dhin Na" },
      { name: "One more run", text: "Another TiRaKiTa on count 8.", theka: "Dhin ti.ra.ki.ta | Dhin Na | Tun Na | Kat ti.ra.ki.ta | ti.ra.ki.ta Dhin | Na Dhin | Dhin Na" },
    ],
    moves: [
      { name: "Drop a pair: Ektaal", same: true, to: "ektaal", text: "Many of the same syllables, with two counts fewer." },
      { name: "Same length: Dhamar", to: "dhamar", text: "Fourteen again, but the sections could hardly be more different." },
    ],
    tip: "Clap it for a whole day before you play it. The hands are easy and the claps are not.",
  },
  deepchandi: {
    headline: "A breath at the end of every line",
    place: "Banaras and Lucknow",
    origin: [
      "Deepchandi carries the thumri, a love song in which the singer turns the same few words over in many ways. She needs time, and this taal gives it: each section ends with a count that nobody plays.",
      "It has long been the sound of Hori, songs for the spring festival when people throw colours at each other. It has fourteen counts like Dhamar, the other taal of Holi, and none of its weight.",
    ],
    heard: ["Thumri and Hori songs", "“Maula Mere Le Le Meri Jaan” from Chak De! India"],
    build: [
      { title: "Two strokes and a breath", text: "Dha, Dhin, rest.", show: first(1) },
      { title: "The first seven", text: "Dha, Dha, Tin, rest. The last stroke has already lost its bass.", show: first(2) },
      { title: "The left hand", text: "Bass on 1, 2, 4 and 5, then nothing until 11.", show: LEFT },
      { title: "All fourteen", text: "The light seven begins with Ta and turns heavy again halfway.", show: ALL },
    ],
    variations: [
      { name: "Fill the breath", text: "A Na where the last silence was, to lead back to sam.", theka: "Dha Dhin - | Dha Dha Tin - | Ta Tin - | Dha Dha Dhin Na" },
      { name: "Softly filled", text: "Light taps in every rest. Good for hearing how much the silence was doing.", theka: "Dha Dhin te.te | Dha Dha Tin te.te | Ta Tin te.te | Dha Dha Dhin te.te" },
    ],
    moves: [
      { name: "Two more rests: Jat", same: true, to: "jat", text: "Put a silence after the first stroke of the short sections and fourteen becomes sixteen." },
      { name: "Break into Keherwa", to: "keherwa", text: "The best moment in a thumri. Near the end the slow taal drops into a fast Keherwa and the tabla player is let loose. This part is called laggi." },
    ],
    tip: "The rests are played, not skipped. Breathe in on each one.",
  },
  jat: {
    headline: "Sixteen counts, six of them silent",
    place: "Thumri and ghazal",
    origin: [
      "Take Deepchandi and add a rest after the first stroke of each short section. The threes become fours and the taal evens out. Some players hear it as a slow Teental with holes in it.",
      "The name is also used for a cycle of eight counts, which is this one counted at half the speed.",
    ],
    heard: ["Slow thumri", "Ghazals and Hori songs"],
    build: [
      { title: "Every other count", text: "Dha, rest, Dhin, rest.", show: first(1) },
      { title: "The first eight", text: "The second row is fuller: Dha, Dha, Tin, rest.", show: first(2) },
      { title: "The left hand", text: "Bass on 1, 3, 5 and 6, then a long silence until 13.", show: LEFT },
      { title: "All sixteen", text: "Sparse, full, sparse, full.", show: ALL },
    ],
    variations: [
      { name: "Lead back", text: "Two quick bass notes on the last count.", theka: "Dha - Dhin - | Dha Dha Tin - | Ta - Tin - | Dha Dha Dhin Ge.Ge" },
      { name: "Softly filled", text: "Light taps in the rests.", theka: "Dha te.te Dhin te.te | Dha Dha Tin te.te | Ta te.te Tin te.te | Dha Dha Dhin te.te" },
    ],
    moves: [
      { name: "Take two away: Deepchandi", same: true, to: "deepchandi", text: "Close the rests on 2 and 10 and the cycle starts to limp again." },
      { name: "Fill it up: Teental", same: true, to: "teental", text: "The same frame of four fours, with a stroke on every count." },
    ],
    tip: "Keep the two Dhas in rows two and four equal. The second one likes to hurry.",
  },
  sitarkhani: {
    headline: "Teental that learned to skip",
    place: "Punjab",
    origin: [
      "Singers call this taal Punjabi, and instrumentalists call it Sitarkhani or Addha. Some musicians don’t count it as a taal at all, only as a way of playing Teental: the claps and the wave are exactly the same.",
      "The trick is in the middle of each row. Ge comes on count 2 and Dhin only after it, half a count late. Then the count itself is silent and another Ge follows. The bass runs ahead and the small drum catches up.",
    ],
    heard: ["Light, fast sitar and sarod pieces", "Thumri in the Punjabi style"],
    build: [
      { title: "One row", text: "Dha, GeDhin, rest and Ge, Dha. Say it until it bounces: Dha ge-dhin, ge Dha.", show: first(1) },
      { title: "The left hand", text: "Ge on 1 and 2, twice more between the counts, and again on 4. This hand does the skipping.", show: LEFT },
      { title: "The light row", text: "The third row keeps the rhythm and closes the bass. Ke takes over from Ge.", show: first(3) },
      { title: "All sixteen", text: "The bass returns on 14, just as in Teental.", show: ALL },
    ],
    variations: [
      { name: "Straightened", text: "Put every stroke back on its count and you have Teental again.", theka: "Dha Dhin Dhin Dha | Dha Dhin Dhin Dha | Dha Tin Tin Ta | Ta Dhin Dhin Dha" },
      { name: "Lighter", text: "Leave out the second Ge in each row. The skip is clearer and there is more air.", theka: "Dha Ge.Dhin - Dha | Dha Ge.Dhin - Dha | Dha Ke.Tin - Ta | Ta Ge.Dhin - Dha" },
    ],
    moves: [
      { name: "Settle down: Teental", same: true, to: "teental", text: "Nothing changes but the late strokes, which move back onto the count." },
      { name: "Break into Keherwa", to: "keherwa", text: "Half the length and just as bouncy." },
    ],
    tip: "Tap your foot on 1, 2, 3 and 4 and make sure that nothing at all sounds on 3.",
  },
  chautaal: {
    headline: "The weight of the old drum",
    place: "Dhrupad and temple music",
    origin: [
      "Before the tabla there was the pakhawaj, a barrel drum laid across the lap and played with open palms. Dhrupad singing grew up with it, and Chautaal is its great taal.",
      "Pakhawaj players think in open strokes and fast strings of syllables. TiTa KaTa GaDi GaNa, at the end of the cycle, is the most famous of them. Tabla players learned it and use it everywhere.",
    ],
    heard: ["Dhrupad, the oldest style of classical song still performed", "Pakhawaj solos"],
    build: [
      { title: "Dha Dha, Din Ta", text: "Two heavy strokes, then two open ones without bass. Din is played on the black spot and allowed to ring.", show: first(2) },
      { title: "A little quicker", text: "KiTa fits two dry taps in one count. Then Dha, Din, Ta again.", show: first(4) },
      { title: "TiTa KaTa", text: "Four closed taps: right, right, left, right.", show: first(5) },
      { title: "All twelve", text: "GaDi GaNa opens up again, bass and small drum in turn, and falls into sam.", show: ALL },
    ],
    variations: [
      { name: "Without the string", text: "Plain strokes on the last four counts. The end loses its pull.", theka: "Dha Dha | Din Ta | ki.ta Dha | Din Ta | Dha Dha | Din Ta" },
      { name: "String twice", text: "The famous phrase takes over the second half of the middle as well.", theka: "Dha Dha | Din Ta | ti.ta ka.ta | Ga.Di Ga.Na | ti.ta ka.ta | Ga.Di Ga.Na" },
    ],
    moves: [
      { name: "To the tabla: Ektaal", same: true, to: "ektaal", text: "The same twelve counts and claps with the lighter, faster voice of the tabla." },
      { name: "Take a pair out: Sooltaal", to: "sooltaal", text: "Remove counts 7 and 8 and pick up speed. Dhrupad concerts often end this way." },
    ],
    tip: "Let Dha and Din ring to the end. A tabla player’s instinct is to be crisp, and this taal wants to be wide.",
  },
  dhamar: {
    headline: "Five, two, three, four",
    place: "Songs of Holi in Braj",
    origin: [
      "Dhamar gives its name to a kind of song about Krishna playing Holi. It is older than the thumri and heavier, and it goes with the pakhawaj.",
      "No two sections are alike. And the first count, where every other taal of the pakhawaj puts a Dha, is a flat Ka. The strong, open Dha comes on 6, so newcomers often take that for the beginning.",
    ],
    heard: ["Dhamar songs, sung after a dhrupad", "Pakhawaj solos"],
    build: [
      { title: "A dry start", text: "Ka, then Dhi Ta, Dhi Ta. This Dhi is closed: flat fingers on the small drum with bass underneath.", show: first(1) },
      { title: "The great Dha", text: "It stands alone and rings through count 7.", show: first(2) },
      { title: "Ga Ti Ta", text: "The light part begins with a last bass note.", show: first(3) },
      { title: "All fourteen", text: "Ti, Ta, Ta, and a silence just before sam. You land on Ka with nothing to lean on.", show: ALL },
    ],
    variations: [
      { name: "Fill the silences", text: "Quick taps on 7 and 14 make the shape easier to hold.", theka: "Ka Dhe ta Dhe ta | Dha ti.ta | Ga ti ta | ti ta Ta ti.ta" },
      { name: "With the string", text: "The last two counts become GaDi GaNa.", theka: "Ka Dhe ta Dhe ta | Dha - | Ga ti ta | ti.ta ka.ta Ga.Di Ga.Na" },
    ],
    moves: [
      { name: "The other Holi: Deepchandi", to: "deepchandi", text: "Fourteen counts and the same festival, in the lighter language of thumri." },
      { name: "Back to Chautaal", same: true, to: "chautaal", text: "Six even pairs after four uneven groups. It feels like stepping ashore." },
    ],
    tip: "Keep saying “one” on that Ka. If you find yourself starting from the Dha, you have turned the taal round.",
  },
  sooltaal: {
    headline: "The bright end of the evening",
    place: "Dhrupad",
    origin: [
      "A dhrupad concert begins with a long, slow unfolding and gathers speed for an hour or more. Sooltaal belongs near the end, when singer and drummer chase each other.",
      "Its syllables are those of Chautaal without counts 7 and 8. The claps are its own, on 1, 5 and 7.",
    ],
    heard: ["Fast dhrupad songs", "Pakhawaj solos"],
    build: [
      { title: "Dha Dha, Din Ta", text: "The same opening as Chautaal.", show: first(2) },
      { title: "Straight on", text: "KiTa Dha, and there is no second Din Ta to rest on.", show: first(3) },
      { title: "The string begins", text: "TiTa KaTa, closed and quick.", show: first(4) },
      { title: "All ten", text: "GaDi GaNa throws you into the next round.", show: ALL },
    ],
    variations: [
      { name: "Plain", text: "Single strokes throughout, for the fastest speeds.", theka: "Dha Dha | Din Ta | Ka Dha | te Ka | Ga Na" },
      { name: "String twice", text: "The run takes up eight counts of the ten.", theka: "Dha Dha | ti.ta ka.ta | Ga.Di Ga.Na | ti.ta ka.ta | Ga.Di Ga.Na" },
    ],
    moves: [
      { name: "Slow and grand: Chautaal", to: "chautaal", text: "Put Din Ta back in the middle and let everything ring." },
      { name: "Make it limp: Jhaptal", to: "jhaptal", text: "Ten counts, regrouped as two and three." },
    ],
    tip: "Start slower than you want to. The last four counts hold more syllables than the six before them.",
  },
  tivra: {
    headline: "Seven with its feet on the ground",
    place: "Dhrupad",
    origin: [
      "Tivra, also said Teora, is the seven of the pakhawaj. The groups are three, two and two, just like Rupak.",
      "The difference is at the front. Rupak opens with a wave, and Tivra with a clap and a full Dha. It has no wave anywhere, which is unusual.",
    ],
    heard: ["Dhrupad songs at a medium or fast speed", "Pakhawaj solos"],
    build: [
      { title: "The three", text: "Dha, Din, Ta. Heavy, open, bright.", show: first(1) },
      { title: "The closed two", text: "TiTa KaTa. Even taps, not too loud.", show: first(2) },
      { title: "The left hand", text: "One bass note at the start, two at the end, and a slap in the middle.", show: LEFT },
      { title: "All seven", text: "Wide, tight, wide.", show: ALL },
    ],
    variations: [
      { name: "Plain", text: "The same skeleton in single strokes.", theka: "Dha Din Ta | te Ka | Ga Na" },
      { name: "Filled three", text: "KiTa slips into count 3.", theka: "Dha Din ki.ta | ti.ta ka.ta | Ga.Di Ga.Na" },
    ],
    moves: [
      { name: "Lift it: Rupak", same: true, to: "rupak", text: "Take the bass out of the first three counts. The same seven starts to float." },
      { name: "Add four: Rudra", to: "rudra", text: "One group of three again, but followed by four pairs instead of two." },
    ],
    tip: "Three claps, on 1, 4 and 6. Clap them while someone else plays, until the uneven step feels natural.",
  },
  rudra: {
    headline: "Eleven, for those who enjoy it",
    place: "Solos and new compositions",
    origin: [
      "Eleven is a prime number, so nothing divides it. Rudra makes sense of it as one group of three and four of two. The name belongs to a fierce form of Shiva, who is said to appear in eleven forms.",
      "Cycles like this are rarely sung. Drummers and instrumentalists take them up to test themselves, and you will find several versions of this one with different syllables.",
    ],
    heard: ["Tabla and pakhawaj solos", "Instrumental pieces in eleven"],
    build: [
      { title: "The only three", text: "Dha, Din, Ta. The one place where you count to three.", show: first(1) },
      { title: "First pairs", text: "A closed Dhi with bass, then a tap. Kat, then a tap.", show: first(3) },
      { title: "The string", text: "TiTa KaTa, as in Tivra.", show: first(4) },
      { title: "All eleven", text: "GaDi GaNa, and Dha is there sooner than you expect.", show: ALL },
    ],
    variations: [
      { name: "Plain", text: "Single strokes, to learn the count.", theka: "Dha Din Ta | Dhin Na | Ka Na | te Ka | Ga Na" },
      { name: "With a run", text: "TiRaKiTa on 7 pushes into the string.", theka: "Dha Din Ta | Dhe ta | Kat ti.ra.ki.ta | ti.ta ka.ta | Ga.Di Ga.Na" },
    ],
    moves: [
      { name: "Cut it to seven: Tivra", same: true, to: "tivra", text: "Remove the two middle pairs. The beginning and the end stay." },
      { name: "Add one: Chautaal", to: "chautaal", text: "One more count and it divides by two, three and four." },
    ],
    tip: "Count “one two three, one two, one two, one two, one two”. Never count to eleven.",
  },
  savari: {
    headline: "A procession in fifteen",
    place: "Concert solos",
    origin: [
      "Savari means a ride or a procession. There is a whole family of taals with this name and different lengths. Pancham Savari, with fifteen counts, is the best known.",
      "Even its divisions are argued over. The version here is three, four, four and four. Others group the same fifteen as four, four, four and three, or in less even ways. The syllables change too, from one teacher to the next.",
    ],
    heard: ["Tabla solos", "Sitar and sarod pieces, often at a slow or medium speed"],
    build: [
      { title: "The short row", text: "Dhin, Na, DhiDhi. Three counts, and you are already in the next section.", show: first(1) },
      { title: "The speaking row", text: "Kat, then six syllables in three counts: DhiDhi NaDhi DhiNa.", show: first(2) },
      { title: "The light row", text: "TiKra TinNa TiRaKiTa TunNa, all without bass. The densest row, so keep it soft.", show: first(3) },
      { title: "All fifteen", text: "The last row is the second again, with Ta added to its first count. When you know one you know both.", show: ALL },
    ],
    variations: [
      { name: "Bones only", text: "One stroke a count. Learn the shape here before you add the rest.", theka: "Dhin Na Dhin | Kat Dhin Na Dhin | Tin Na Tin Na | Kat Dhin Na Dhin" },
      { name: "Softer middle", text: "Without the run, the light row is easier to say.", theka: "Dhin Na Dhi.Dhi | Kat Dhi.Dhi Na.Dhi Dhi.Na | Tin Tin.Na Tin.Na Tun.Na | Kat.Ta Dhi.Dhi Na.Dhi Dhi.Na" },
    ],
    moves: [
      { name: "Give the count back: Teental", to: "teental", text: "One more count in the first row and everything is square again." },
      { name: "Halve it, nearly: Rupak", to: "rupak", text: "Fifteen is seven and eight. Take the seven." },
    ],
    tip: "Rows two and four both start with Kat, a dry slap with no bass. Use it as a signpost.",
  },
};
