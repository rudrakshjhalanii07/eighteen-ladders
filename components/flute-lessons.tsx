import type { ReactNode } from "react";

/** What the two guides to the flute say. Lines are half steps from middle C for the concert flute, and from Sa for the bansuri. */
export type Example = {
  id: string; name: string; tag?: string; text: string; line: number[]; gap?: number;
  /** Starts every note afresh with the tongue. */
  tongued?: boolean;
  /** Slides between notes, in seconds. */
  bend?: number;
};
export type FlutePageOf = { id: string; name: string; title: string; text: ReactNode; /** The note in the picture before anything is played. */ rest?: number; items: Example[] };

export const CONCERT: FlutePageOf[] = [
  {
    id: "sound", name: "Where sound starts",
    title: "A sharp edge and a stream of air",
    text: <>
      <p>A flute has no reed and no strings. You blow across the hole in the lip plate, as you would across the top of a bottle. The far edge of the hole cuts the stream of air, which flips above and below it hundreds of times a second and sets the air inside the tube moving.</p>
      <p>It is one of the oldest ideas in music. Flutes made of bone and ivory, found in caves in southern Germany, are around 40,000 years old. The keys on this one are much younger: the German flute maker Theobald Boehm worked out this system in the 1830s and 1840s.</p>
    </>,
    items: [
      { id: "one", name: "One long note", tag: "G4", text: "Listen to the start: a puff of air first, then the tone. After a moment the breath begins to pulse, which is the vibrato.", line: [67] },
      { id: "range", name: "From bottom to top", tag: "C4 to B6", text: "Low notes are soft and breathy. High ones are pure and carry over a whole orchestra.", line: [60, 67, 72, 79, 84, 91, 95], gap: 0.6 },
    ],
  },
  {
    id: "hands", name: "The hands",
    title: "Nine fingers play, one thumb holds",
    text: <>
      <p>The flute points to your right. The left hand is nearer your mouth and the right hand is further out. Your right thumb only carries the flute, and the other nine fingers work the keys.</p>
      <p>T is the left thumb. In each hand, 1 is the index finger and 4 is the little finger. A filled key is held down, and an empty one is left alone.</p>
    </>,
    items: [
      { id: "left", name: "Left hand only", tag: "B, A, G", text: "The first three notes most players learn. Each new finger you put down makes the note lower.", line: [71, 69, 67, 69, 71], gap: 0.6 },
      { id: "right", name: "Add the right hand", tag: "F, E, D", text: "The left hand stays down while the right adds its fingers one at a time.", line: [67, 65, 64, 62], gap: 0.6 },
      { id: "little", name: "The right little finger", tag: "E♭ key", text: "It rests on the E♭ key for nearly every note. Low D is an exception: lift it there, or the note turns into E♭.", line: [62, 63, 62], gap: 0.7 },
      { id: "gsharp", name: "The left little finger", tag: "G♯ key", text: "Keep the fingers of G and press this key as well. It opens a hole instead of closing one, so the note goes up.", line: [67, 68, 67], gap: 0.7 },
    ],
  },
  {
    id: "down", name: "Longer is lower",
    title: "A longer tube makes a lower note",
    text: <>
      <p>The keys are lids over holes. Air inside the tube only counts as far as the first open hole, because there it escapes. Close more lids and the column of air grows, so it moves more slowly and sounds lower.</p>
      <p>The bar under the picture shows how long the column is. On the main page the same thing glows along the flute.</p>
    </>,
    items: [
      { id: "falling", name: "Close them one by one", tag: "C5 down to C4", text: "Watch the bar grow as the notes come down. To drop a whole octave it has to become about twice as long.", line: [72, 71, 69, 67, 65, 64, 62, 60], gap: 0.55 },
      { id: "halves", name: "Every half step", tag: "G4 to C5", text: "Boehm gave each half step a hole of its own. That is why a flute can play all eighteen scales in every key.", line: [67, 68, 69, 70, 71, 72], gap: 0.5 },
    ],
  },
  {
    id: "octaves", name: "Three octaves",
    title: "The same fingers, blown differently",
    text: <>
      <p>Keep your fingers still and send a faster, narrower stream of air. The column splits in two halves, and the note jumps up an octave. From E to C♯, the low and middle octaves share their fingerings exactly.</p>
      <p>The third octave splits the air into three or four parts. Those notes need a leak in the right place, so their fingerings look irregular and simply have to be learned.</p>
    </>,
    items: [
      { id: "jump", name: "G, then G", tag: "G4, G5", text: "Nothing moves in the picture except the air.", line: [67, 79, 67, 79], gap: 0.7 },
      { id: "vent", name: "D needs a little help", tag: "D4, D5", text: "Lift the left index finger for the higher D. The small hole it uncovers near the top helps the column break in half.", line: [62, 74, 62, 74], gap: 0.7 },
      { id: "third", name: "Into the third octave", tag: "C6 to G6", text: "Here the pattern stops. Compare each fingering with the one before it.", line: [84, 86, 88, 89, 91], gap: 0.7 },
    ],
  },
  {
    id: "corners", name: "Awkward spots",
    title: "Where fingers trip",
    text: <p>Most steps on the flute move one or two fingers. These few move many at once, so players repeat them slowly until they are even. Expect to meet them in the scales here.</p>,
    items: [
      { id: "break", name: "Crossing from C to D", tag: "C5, D5", text: "C uses hardly any fingers and D uses nearly all of them. In every scale that passes this point, almost the whole hand has to land together.", line: [72, 74, 72, 74, 72], gap: 0.5 },
      { id: "sharp", name: "C♯, holding almost nothing", tag: "C♯5", text: "Only the right little finger is down. The flute is balanced on the left hand, the right thumb and your chin.", line: [71, 73, 74, 73], gap: 0.55 },
      { id: "bflat", name: "B♭, one finger in each hand", tag: "1 and 1", text: "This fingering works in every scale, so the chart uses it. The thumb has a second key just for B♭, which is quicker in flat keys such as F major, as long as no B natural follows.", line: [69, 70, 72, 70, 69], gap: 0.5 },
      { id: "fsharp", name: "F♯ skips two fingers", tag: "F♯4", text: "The right ring finger plays alone. Using the middle finger instead is a common shortcut, but the note comes out dull and a little flat.", line: [64, 66, 67, 66, 64], gap: 0.5 },
    ],
  },
  {
    id: "breath", name: "Breath and tongue",
    title: "The breath is your bow",
    text: <p>Fingers choose the note. The breath decides everything else: how loud it is, how it begins and where the phrase ends. Try each of these on one scale before you change anything about the fingers.</p>,
    items: [
      { id: "slur", name: "Slurred", tag: "one breath", text: "The air never stops, and only the fingers move. The notes melt into each other.", line: [67, 69, 71, 72, 74, 72, 71, 69, 67], gap: 0.34 },
      { id: "tongue", name: "Tongued", tag: "“too, too”", text: "The tongue stops the air for an instant before each note, as if you said “too”. Now every note has a clear front.", line: [67, 69, 71, 72, 74, 72, 71, 69, 67], gap: 0.34, tongued: true },
      { id: "long", name: "Long notes", tag: "daily practice", text: "Hold each note until the breath runs out, and listen for a steady tone. Most flute players begin their day this way.", line: [71, 70, 69, 68, 67], gap: 1.1 },
    ],
  },
];

const UP = (steps: number[]) => [...steps, 12, ...[...steps].reverse()];

export const BANSURI: FlutePageOf[] = [
  {
    id: "cane", name: "A piece of bamboo",
    title: "Bamboo, six holes and your breath",
    text: <>
      <p>A bansuri is a length of bamboo with a hole to blow across and six more for the fingers. It has no keys, no reed and no moving parts. The name joins two old words for bamboo and for a musical note.</p>
      <p>It is the flute of Krishna, and for centuries it belonged to herders and folk songs. In the twentieth century Pannalal Ghosh began to play ragas on much longer flutes, and the deep, breathy sound of these bass bansuris has been heard in concert halls ever since.</p>
    </>,
    items: [
      { id: "one", name: "One long note", tag: "Sa", text: "Listen for the air around the note. On a concert flute players try to hide it. Here it is part of the sound.", line: [0] },
      { id: "range", name: "Low to high", tag: "two octaves", text: "The lowest note is Pa, below Sa. The same fingers serve again an octave higher.", line: [-5, 0, 4, 7, 12, 16], gap: 0.7 },
    ],
  },
  {
    id: "hands", name: "The hands",
    title: "Three fingers on each side",
    text: <>
      <p>The flute points to your right. The index, middle and ring fingers of the left hand cover the three holes nearest your mouth, and the same fingers of the right hand cover the other three. The thumbs and little fingers hold it.</p>
      <p>On a large flute the holes are too far apart for fingertips, so players lay their fingers flat and close each hole with a pad further back. A leak you can hardly feel is enough to spoil the note.</p>
    </>,
    rest: -5,
    items: [
      { id: "open", name: "Lift them one by one", tag: "Pa to Ga", text: "Start with every hole covered and open them from the far end. Each finger you lift makes the tube shorter and the note higher.", line: [-5, -3, -1, 0, 2, 4], gap: 0.65 },
      { id: "close", name: "Put them back", tag: "Ga to Pa", text: "Always cover from the top down. A gap in the middle lets the air out early, and you hear only breath.", line: [4, 2, 0, -1, -3, -5], gap: 0.65 },
    ],
  },
  {
    id: "sa", name: "Home is Sa",
    title: "Home never changes its fingers",
    text: <>
      <p>Indian music names notes by their distance from home: Sa, Re, Ga, Ma, Pa, Dha, Ni. Sa is home, and it can be any pitch. On the bansuri it is always the note with the left hand down and the right hand up.</p>
      <p>So you never learn new fingerings for a new key. You pick up another flute. Turn the key wheel in the app and the flute grows or shrinks, while the chart below it stays the same.</p>
    </>,
    items: [
      { id: "sargam", name: "The seven notes", tag: "Sa Re Ga ma Pa Dha Ni Sa", text: "This is the major scale. Singers learn it by these names before any other.", line: [0, 2, 4, 5, 7, 9, 11, 12], gap: 0.6 },
      { id: "home", name: "Leave and come back", tag: "Sa Re Sa, Sa Ga Sa", text: "A first exercise. Go a little further each time, and notice how Sa sounds like arriving.", line: [0, 2, 0, 0, 4, 0, 0, 5, 0, 0, 7, 0], gap: 0.42 },
    ],
  },
  {
    id: "half", name: "Half a hole",
    title: "The notes in between",
    text: <>
      <p>Six holes give seven notes, but an octave has twelve. For the rest you roll a finger back until it covers only half of its hole. How much is half? Your ear decides.</p>
      <p>Lowered notes are called komal, and the app writes them with a small letter: re, ga, dha and ni. The fourth works the other way round. Plain ma needs a half hole, and the raised one, tivra Ma, has every hole open.</p>
    </>,
    rest: 5,
    items: [
      { id: "ma", name: "Plain and raised", tag: "Ga, ma, Ma", text: "First the top hole is covered, then half covered, then open. Nothing else moves.", line: [4, 5, 6, 5, 4], gap: 0.75 },
      { id: "komal", name: "Lowered neighbours", tag: "Re, re and Ga, ga", text: "Each pair uses one finger, down to where it covers half its hole.", line: [2, 1, 2, 4, 3, 4], gap: 0.7 },
      { id: "all", name: "All twelve", tag: "Sa to Sa", text: "Watch for the half circles in the picture. Five of the twelve notes need one, and it takes months to place them cleanly.", line: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], gap: 0.5 },
    ],
  },
  {
    id: "breath", name: "Two octaves",
    title: "Blow harder for the plus sign",
    text: <>
      <p>With the same fingers and a narrower, faster breath, the air in the tube splits in two and the note jumps up an octave. A plus sign in the chart asks for this stronger breath.</p>
      <p>Between Ma and Pa everything happens at once. All the fingers are up, then all of them come down, and the breath has to change in the same instant.</p>
    </>,
    rest: 12,
    items: [
      { id: "octave", name: "Sa and high Sa", tag: "same fingers", text: "Only the breath changes. Look at the bar under the picture.", line: [0, 12, 0, 12], gap: 0.8 },
      { id: "break", name: "Crossing the break", tag: "ma, Pa", text: "From nearly open to fully covered. Beginners hear a squeak here, and players practise it every day.", line: [4, 5, 7, 9, 7, 5, 4], gap: 0.6 },
    ],
  },
  {
    id: "meend", name: "Sliding",
    title: "A note is a place you travel to",
    text: <>
      <p>A key can only be up or down. A finger on a bare hole can move as slowly as you like, and the pitch goes with it. This glide is called meend. It lets the bansuri follow a singing voice.</p>
      <p>In Indian music the way between two notes matters as much as the notes. A raga can ask for a certain slide in a certain place.</p>
    </>,
    items: [
      { id: "straight", name: "Without a slide", tag: "tongued", text: "Each note starts on its own. It is clean, and a little stiff.", line: [0, 4, 2, 0], gap: 0.9, tongued: true },
      { id: "slide", name: "With meend", tag: "the same notes", text: "The finger rolls off the hole instead of lifting. You hear everything on the way.", line: [0, 4, 2, 0], gap: 0.9, bend: 0.42 },
      { id: "kan", name: "A touch from above", tag: "kan", text: "The note is brushed by its neighbour just before it settles, too quickly to count as a note of its own.", line: [2, 0, 4, 2, 5, 4, 2, 0], gap: 0.24, bend: 0.07 },
    ],
  },
  {
    id: "thaat", name: "Scales and thaats",
    title: "You already know some of these",
    text: <>
      <p>North Indian music sorts its ragas into ten parent scales, called thaats. Seven of them are scales in this app under other names. Pick the scale above the flute and you are holding the notes of the thaat.</p>
      <p>A raga is more than its scale. It has notes to rest on, phrases it is known by, and often a time of day. The scale is where you start.</p>
    </>,
    items: [
      { id: "bilawal", name: "Bilawal", tag: "Major", text: "All the plain notes. The one students usually meet first.", line: UP([0, 2, 4, 5, 7, 9, 11]), gap: 0.36 },
      { id: "kalyan", name: "Kalyan", tag: "Lydian", text: "Major with the raised Ma. Raga Yaman, played in the early evening, belongs here.", line: UP([0, 2, 4, 6, 7, 9, 11]), gap: 0.36 },
      { id: "khamaj", name: "Khamaj", tag: "Mixolydian", text: "Major with a lowered ni. Light, romantic songs often use it.", line: UP([0, 2, 4, 5, 7, 9, 10]), gap: 0.36 },
      { id: "kafi", name: "Kafi", tag: "Dorian", text: "Lowered ga and ni. Many songs for the spring festival of Holi are in Kafi.", line: UP([0, 2, 3, 5, 7, 9, 10]), gap: 0.36 },
      { id: "asavari", name: "Asavari", tag: "Natural minor", text: "Lowered ga, dha and ni. Its ragas are mostly for the late morning.", line: UP([0, 2, 3, 5, 7, 8, 10]), gap: 0.36 },
      { id: "bhairavi", name: "Bhairavi", tag: "Phrygian", text: "Every note that can be lowered is lowered. By custom it closes a concert.", line: UP([0, 1, 3, 5, 7, 8, 10]), gap: 0.36 },
      { id: "bhairav", name: "Bhairav", tag: "Double harmonic", text: "Lowered re and dha around a bright Ga. A sound for daybreak.", line: UP([0, 1, 4, 5, 7, 8, 11]), gap: 0.36 },
    ],
  },
];
