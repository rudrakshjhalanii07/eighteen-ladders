/** A set of notes that isn't one of the eighteen scales in the app. */
export type Custom = { name: string; degrees: string[] };

/** One stage of deriving a scale: the notes that are on the ladder so far. */
export type Step = { title: string; text: string; degrees: string[] };
export type Variation = Custom & { text: string };
/**
 * A way to leave the scale. `home` is the degree of the old scale that becomes the new home.
 * `chords` are roots counted from the old home, with a chord type after the colon. The bar marks the change.
 */
export type Move = { name: string; to: string | Custom; home: string; chords: string; text: string };

export type Lesson = {
  headline: string;
  /** Where and when. */
  place: string;
  origin: string[];
  heard: string[];
  build: Step[];
  variations: Variation[];
  moves: Move[];
};

const d = (s: string) => s.split(" ");
const HARMONIC_MAJOR: Custom = { name: "Harmonic major", degrees: d("1 2 3 4 5 b6 7") };
const LYDIAN_DOMINANT: Custom = { name: "Lydian dominant", degrees: d("1 2 3 #4 5 6 b7") };
const HUNGARIAN: Custom = { name: "Hungarian minor", degrees: d("1 2 b3 #4 5 b6 7") };
const UKRAINIAN: Custom = { name: "Ukrainian Dorian", degrees: d("1 2 b3 #4 5 6 b7") };
const MAJOR_BLUES: Custom = { name: "Major blues", degrees: d("1 2 b3 3 5 6") };
const ALTERED: Custom = { name: "Altered", degrees: d("1 b2 b3 3 b5 b6 b7") };
const LOCRIAN_2: Custom = { name: "Locrian natural 2", degrees: d("1 2 b3 4 b5 b6 b7") };
const MIXOLYDIAN_6: Custom = { name: "Mixolydian ♭6", degrees: d("1 2 3 4 5 b6 b7") };
const DORIAN_2: Custom = { name: "Dorian ♭2", degrees: d("1 b2 b3 4 5 6 b7") };
const HALF_WHOLE: Custom = { name: "Half-whole diminished", degrees: d("1 b2 b3 3 #4 5 6 b7") };
const AUGMENTED: Custom = { name: "Augmented", degrees: d("1 b3 3 5 b6 7") };
const IN: Custom = { name: "Miyako-bushi", degrees: d("1 b2 4 5 b6") };

export const LESSONS: Record<string, Lesson> = {
  major: {
    headline: "Seven notes from a chain of fifths",
    place: "Mesopotamia, Greece, then Renaissance Europe",
    origin: [
      "Clay tablets from Mesopotamia, well over three thousand years old, describe how to tune a stringed instrument by fifths and fourths. The result is a seven-note scale with the same steps as the white keys of a piano. Greek theorists later worked out the same intervals as ratios of string length.",
      "The pattern existed for centuries before anyone treated it as the main scale. Medieval church music used other modes. In 1547 the Swiss theorist Glarean added this one to the official list and called it Ionian. During the 1600s composers began building whole pieces on the pull of its seventh back to home, and it became the major scale.",
    ],
    heard: ["Beethoven, “Ode to Joy”", "Rodgers and Hammerstein, “Do-Re-Mi”"],
    build: [
      { title: "Start with a fifth", text: "Shorten a string to two thirds of its length and it sounds a fifth higher. After the octave, it is the simplest blend there is.", degrees: d("1 5") },
      { title: "Keep climbing in fifths", text: "A fifth above the fifth is the second. Then come the sixth and the third. Drop each one back into a single octave. You now have five notes, the major pentatonic.", degrees: d("1 2 3 5 6") },
      { title: "One more fifth on top", text: "The next fifth is the seventh, a half step below home. This is the note that leans upwards.", degrees: d("1 2 3 5 6 7") },
      { title: "One fifth below home", text: "Go down a fifth from home instead and you reach the fourth. It fills the last wide gap, and the scale is complete.", degrees: d("1 2 3 4 5 6 7") },
    ],
    variations: [
      { ...HARMONIC_MAJOR, text: "Major with a lowered sixth. It keeps the bright third but adds the wide leap of harmonic minor." },
      { name: "Major hexatonic", degrees: d("1 2 3 4 5 6"), text: "Leave out the seventh and the pull to home relaxes. Many folk tunes stay inside these six notes." },
      { name: "Bebop major", degrees: d("1 2 3 4 5 #5 6 7"), text: "One extra passing note makes eight, so a run in eighth notes lands its chord tones on the beat." },
    ],
    moves: [
      { name: "Relative minor", to: "natural-minor", home: "6", chords: "1 4 | 2:m 3:7 6:m", text: "Not one note of the scale changes. Only home moves, down to the sixth. The chord on the third degree is played as a seventh chord, and the one note it borrows points straight at the new home." },
      { name: "Parallel minor", to: "natural-minor", home: "1", chords: "1 4 5:7 | 1:m 4:m 1:m", text: "Home stays put and three notes drop a half step. Major and minor share the same dominant chord, so that chord can resolve to either one. The ear expects major and gets minor." },
      { name: "Borrow the minor fourth", to: HARMONIC_MAJOR, home: "1", chords: "1 4 | 4:m 1", text: "Turn the fourth chord minor for a moment, then go home. Only the sixth is lowered. It is the bittersweet ending of countless ballads." },
      { name: "Up a fifth", to: "major", home: "5", chords: "1 6:m | 2:7 5", text: "The classic change of key. The two keys share six of their seven notes. The chord on the sixth belongs to both, so it works as a hinge, and the raised fourth confirms the new key." },
      { name: "Up a half step", to: "major", home: "b2", chords: "1 4 5 | b6:7 b2", text: "The last-chorus lift in pop. The keys share only two notes, so nothing is smooth about it. The dominant of the new key announces the jump." },
      { name: "Into Mixolydian", to: "mixolydian", home: "1", chords: "1 4 | b7 4 1", text: "Lower the seventh and the pull to home loosens. The major chord a whole step below home is the sound of a lot of classic rock." },
      { name: "Into Lydian", to: "lydian", home: "1", chords: "1 4 1 | 2 1", text: "Raise the fourth. The chord on the second degree turns major, and the music seems to lift off the ground." },
    ],
  },
  "natural-minor": {
    headline: "The major scale, with a different home",
    place: "Greece, then named in Switzerland, 1547",
    origin: [
      "The notes of natural minor are the notes of a major scale started from the sixth. They come from the same ancient seven-note tuning, so neither scale was derived from the other. They are two ways of hearing one set of notes.",
      "Glarean named this mode Aeolian in 1547, in the same book that named Ionian. As music settled into two main scales during the 1600s, minor absorbed the older dark modes. Its seventh sits a whole step below home, so it drifts there rather than leaning. That weakness led to the harmonic and melodic forms.",
    ],
    heard: ["Bob Dylan, “All Along the Watchtower”", "R.E.M., “Losing My Religion”"],
    build: [
      { title: "Start from major", text: "Use the major scale on the same home as a yardstick.", degrees: d("1 2 3 4 5 6 7") },
      { title: "Lower the third", text: "The gap from home to the third shrinks from four half steps to three. This one change is what the ear hears as minor.", degrees: d("1 2 b3 4 5 6 7") },
      { title: "Lower the sixth", text: "The sixth now sits a half step above the fifth and sinks towards it.", degrees: d("1 2 b3 4 5 b6 7") },
      { title: "Lower the seventh", text: "The last half step below home disappears. The scale is now the same as the major scale that starts on its third.", degrees: d("1 2 b3 4 5 b6 b7") },
    ],
    variations: [
      { name: "Minor hexatonic", degrees: d("1 2 b3 4 5 b7"), text: "No sixth at all, so it fits both natural minor and Dorian. It is common in folk music." },
      { name: "Neapolitan minor", degrees: d("1 b2 b3 4 5 b6 7"), text: "Lower the second and raise the seventh. Home gets a half step on both sides." },
      { name: "Minor with both sevenths", degrees: d("1 2 b3 4 5 b6 b7 7"), text: "What most real minor-key music uses: the low seventh going down, the high one going home." },
    ],
    moves: [
      { name: "Relative major", to: "major", home: "b3", chords: "1:m b6 | b7:7 b3", text: "The same seven notes with home moved up to the third. The chord on the seventh degree becomes the new dominant. Songs often do this between a dark verse and a bright chorus." },
      { name: "Picardy third", to: "major", home: "1", chords: "1:m 4:m 5:7 | 1", text: "End a minor piece on a major chord. Renaissance and Baroque composers did it constantly. One raised note, the third, changes the whole mood." },
      { name: "Into harmonic minor", to: "harmonic-minor", home: "1", chords: "1:m 4:m | 5:7 1:m", text: "Raise the seventh so the chord on the fifth turns major. Now it pulls home instead of drifting there." },
      { name: "Into Dorian", to: "dorian", home: "1", chords: "1:m b7 | 4 1:m", text: "Raise the sixth and the fourth chord turns major. The key stays minor but gets some light." },
      { name: "Into Phrygian", to: "phrygian", home: "1", chords: "1:m b7 | b2 1:m", text: "Lower the second. A major chord a half step above home gives the ending a Spanish shadow." },
    ],
  },
  "harmonic-minor": {
    headline: "Minor, repaired for its chords",
    place: "Europe, 1600s",
    origin: [
      "Natural minor has a weak ending. Its chord on the fifth is minor and its seventh sits a whole step below home. Singers and composers had long raised that seventh at cadences to make the arrival convincing.",
      "As harmony built on chords took over in the 1600s, the raised seventh became standard in the dominant chord. Theorists later wrote the result out as a scale of its own. The name says what it is for: it is the minor scale you get by collecting the notes of the harmony.",
    ],
    heard: ["Mozart, “Rondo alla Turca”", "Bach, Toccata and Fugue in D minor"],
    build: [
      { title: "Start from natural minor", text: "Its seventh is a whole step below home, so nothing pushes you back.", degrees: d("1 2 b3 4 5 b6 b7") },
      { title: "Look at the chord on the fifth", text: "It uses the fifth, the seventh and the second. With a low seventh it is a minor chord, too soft to demand a resolution.", degrees: d("2 5 b7") },
      { title: "Raise the seventh", text: "The chord turns major and its middle note is now a half step below home. It pulls hard.", degrees: d("2 5 7") },
      { title: "Put the scale back together", text: "The sixth stayed low while the seventh moved up. That opens a gap of three half steps, the leap that gives the scale its colour.", degrees: d("1 2 b3 4 5 b6 7") },
    ],
    variations: [
      { ...HUNGARIAN, text: "Raise the fourth as well and you get two wide leaps. It is linked with Romani and Hungarian music." },
      { ...UKRAINIAN, text: "The same notes started from the fourth. It is common in klezmer and in Ukrainian and Romanian folk music." },
      { ...HARMONIC_MAJOR, text: "Raise the third. The leap at the top stays, but home is now major." },
    ],
    moves: [
      { name: "Down to natural minor", to: "natural-minor", home: "1", chords: "1:m 5:7 1:m | b7 1:m", text: "Let the seventh fall and the tension goes out of the scale. Pieces in minor switch between these two all the time." },
      { name: "Smooth into melodic minor", to: "melodic-minor", home: "1", chords: "1:m 5:7 | 4 5 1:m", text: "Raise the sixth to close the leap. The melody can now walk up to home in even steps." },
      { name: "Parallel major", to: "major", home: "1", chords: "1:m 4:m 5:7 | 1", text: "The dominant chord is already the one from the major key. Raise the third and sixth, and the same chord opens into light." },
      { name: "Home on the fifth", to: "phrygian-dominant", home: "5", chords: "1:m 4:m | 5 b6 5", text: "Rest on the dominant and refuse to resolve it. The notes are the same, but it now sounds like flamenco." },
      { name: "The diminished doorway", to: "harmonic-minor", home: "b3", chords: "1:m 7:dim7 | b3:m", text: "The diminished chord on the seventh divides the octave into four equal parts, so any of its notes can act as the leading note. The same chord opens onto a key three half steps higher." },
    ],
  },
  "melodic-minor": {
    headline: "Minor, repaired for the voice",
    place: "Europe, 1600s and 1700s",
    origin: [
      "Harmonic minor fixed the chords and broke the melody. Its leap between the sixth and seventh is awkward to sing. Composers smoothed it by raising the sixth too whenever a line climbed towards home.",
      "Coming down there is no need to lean upwards, so the line usually went back to natural minor. That is why textbooks teach two forms. Jazz players from the mid-1900s kept the rising form in both directions and built a whole family of modes from it.",
    ],
    heard: ["Bach, Bourrée in E minor", "The Beatles, “Yesterday”"],
    build: [
      { title: "Start from natural minor", text: "Smooth to sing, but with no pull at the top.", degrees: d("1 2 b3 4 5 b6 b7") },
      { title: "Raise the seventh", text: "This is harmonic minor. The pull is there, and so is a leap of three half steps.", degrees: d("1 2 b3 4 5 b6 7") },
      { title: "Raise the sixth", text: "The leap splits into two ordinary whole steps. From the fifth upwards the scale is now the same as major.", degrees: d("1 2 b3 4 5 6 7") },
    ],
    variations: [
      { ...LYDIAN_DOMINANT, text: "The same notes started from the fourth. Jazz uses it over dominant chords that don't resolve." },
      { ...ALTERED, text: "The same notes started from the seventh. Every note that can be bent is bent, for the most tense dominant chords." },
      { ...LOCRIAN_2, text: "The same notes started from the sixth. A softer choice over half-diminished chords." },
      { ...MIXOLYDIAN_6, text: "The same notes started from the fifth. A bright third with a dark sixth." },
    ],
    moves: [
      { name: "One note to major", to: "major", home: "1", chords: "1:m 4 5:7 | 1", text: "Only the third is different. Everything around it stays exactly where it was, which makes this the smallest step from minor to major." },
      { name: "Back to harmonic minor", to: "harmonic-minor", home: "1", chords: "1:m 4 | 4:m 5:7 1:m", text: "Lower the sixth. The fourth chord turns from major to minor and the mood darkens at once." },
      { name: "Coming down", to: "natural-minor", home: "1", chords: "1:m 5:7 | b7 b6 1:m", text: "The classical descent. Both raised notes fall back, and the bass can step down away from home." },
      { name: "Into Dorian", to: "dorian", home: "1", chords: "1:m 5:7 | b7 4 1:m", text: "Lower only the seventh. You keep the bright sixth and lose the strong pull." },
      { name: "Home on the fourth", to: LYDIAN_DOMINANT, home: "4", chords: "1:m 2:m | 4:7", text: "Nothing changes except the note you rest on. The fourth carries a seventh chord with a raised fourth floating above it." },
    ],
  },
  "major-pentatonic": {
    headline: "The first five notes of the chain",
    place: "Many cultures, independently",
    origin: [
      "Five-note scales turn up in China, West Africa, Scotland, the Andes and many other places with no single point of origin. A likely reason is that tuning by fifths gives you these notes first, and none of them clash.",
      "Ancient Chinese texts describe the method exactly. Take a pipe or string, remove a third of its length, then add a third, and repeat. Four rounds produce the five notes gong, shang, jue, zhi and yu, which match this scale.",
    ],
    heard: ["“Amazing Grace”", "The Temptations, “My Girl”, guitar riff"],
    build: [
      { title: "Home and its fifth", text: "The simplest interval after the octave.", degrees: d("1 5") },
      { title: "A fifth above that", text: "It lands on the second once you bring it down an octave.", degrees: d("1 2 5") },
      { title: "Two more fifths", text: "The sixth, then the third. Stop here. One more fifth would bring in the first half step.", degrees: d("1 2 3 5 6") },
    ],
    variations: [
      { ...MAJOR_BLUES, text: "Slide in the lowered third next to the real one. This is the sweet side of the blues." },
      { name: "Suspended pentatonic", degrees: d("1 2 4 5 b7"), text: "The same five notes started from the second. With no third, it is neither major nor minor." },
      { name: "Ritusen", degrees: d("1 2 4 5 6"), text: "The same five notes started from the fifth. It appears in both Japanese and Scottish tunes." },
    ],
    moves: [
      { name: "Relative minor pentatonic", to: "minor-pentatonic", home: "6", chords: "1 4 5 | 6:m", text: "The same five notes with home on the sixth. Guitarists play one shape for both and simply rest on a different note." },
      { name: "Fill in to major", to: "major", home: "1", chords: "1 6:m | 4 5 1", text: "Add the fourth and the seventh. These two notes bring the half steps, and with them the push and pull of harmony." },
      { name: "Parallel minor pentatonic", to: "minor-pentatonic", home: "1", chords: "1 5 | 1:m b7 1:m", text: "Same home, harder sound. Home and the fifth stay, and the colour around them changes." },
      { name: "Add the blue note", to: MAJOR_BLUES, home: "1", chords: "1:7 | 4:7 1:7", text: "One extra note below the third. Slide through it and the tune picks up a country or gospel accent." },
      { name: "Up a fifth", to: "major-pentatonic", home: "5", chords: "1 6:m | 2 5", text: "Only one note changes, by a half step: old home drops to become the new third. That is why this change of key is so smooth." },
    ],
  },
  "minor-pentatonic": {
    headline: "Five notes with no wrong answers",
    place: "Many cultures, then the American South",
    origin: [
      "This is the major pentatonic heard from its sixth, so it is just as old and just as widespread. It appears in West African singing, in British and Irish folk song, and in music across East Asia.",
      "In the American South, African and European traditions met. Singers used these notes over major chords, which European theory would call a clash. That friction became the blues, and through the blues this scale became the main lead-guitar scale of rock.",
    ],
    heard: ["“Wayfaring Stranger”", "Led Zeppelin, “Stairway to Heaven”, guitar solo"],
    build: [
      { title: "Start from natural minor", text: "Seven notes, with two half steps inside.", degrees: d("1 2 b3 4 5 b6 b7") },
      { title: "Find the notes that rub", text: "The second sits a half step below the third. The sixth sits a half step above the fifth.", degrees: d("2 b3 5 b6") },
      { title: "Take those two out", text: "Drop the second and the sixth. Every gap is now at least a whole step, so any note sounds good after any other.", degrees: d("1 b3 4 5 b7") },
    ],
    variations: [
      { name: "Minor six pentatonic", degrees: d("1 b3 4 5 6"), text: "Swap the seventh for a sixth. It outlines a Dorian sound with five notes." },
      { name: "Man gong", degrees: d("1 b3 4 b6 b7"), text: "The same five notes started one place later. With no fifth, it never quite settles." },
      { name: "Blues with both thirds", degrees: d("1 b3 3 4 b5 5 b7"), text: "Add the blue note and the major third. This is close to what blues players really use." },
    ],
    moves: [
      { name: "Add the blue note", to: "blues", home: "1", chords: "1:5 b3:5 4:5 | b5:5 4:5 1:5", text: "One note between the fourth and fifth. Pass through it on the way to somewhere else." },
      { name: "Relative major pentatonic", to: "major-pentatonic", home: "b3", chords: "1:m b7 | b3", text: "The same five notes with home on the third. The mood lifts and your fingers don't have to move." },
      { name: "Minor to major pentatonic", to: "major-pentatonic", home: "1", chords: "1:7 4:7 | 5:7 1:7", text: "A favourite of blues guitarists. Switch between both scales over the same chords, dark for one phrase and sweet for the next." },
      { name: "Fill in to natural minor", to: "natural-minor", home: "1", chords: "1:m b7 | b6 b7 1:m", text: "Put back the second and a low sixth. The sound becomes darker and more like a story." },
      { name: "Fill in to Dorian", to: "dorian", home: "1", chords: "1:m b7 | 4 1:m", text: "Put back the second and a high sixth instead. The same riff now sounds cool, not sad." },
    ],
  },
  blues: {
    headline: "A bent note, written down",
    place: "The American South, late 1800s",
    origin: [
      "The blues grew out of the work songs, field hollers and spirituals of African Americans. Singers bent certain pitches, above all around the third, the fifth and the seventh. Those pitches often fall between the piano keys.",
      "So this scale is a sketch of a singing style, not the source of it. Teachers later wrote it down as minor pentatonic plus one extra note. On an instrument that can bend, the blue note is a slide and not a fixed place.",
    ],
    heard: ["Deep Purple, “Smoke on the Water”, riff", "Cream, “Sunshine of Your Love”, riff"],
    build: [
      { title: "Start from minor pentatonic", text: "Five notes with no half steps.", degrees: d("1 b3 4 5 b7") },
      { title: "Find the gap between fourth and fifth", text: "Singers slide through this whole step and lean on the middle of it.", degrees: d("4 5") },
      { title: "Drop in the blue note", text: "The lowered fifth is six half steps from home, as far away as a note can get. Three half-step neighbours in a row give the scale its grind.", degrees: d("1 b3 4 b5 5 b7") },
    ],
    variations: [
      { ...MAJOR_BLUES, text: "The blue note moves to sit just under the major third. Sweeter, and common in country and gospel." },
      { name: "Blues with both thirds", degrees: d("1 b3 3 4 b5 5 b7"), text: "Rub the minor third against the major third in the chord. This clash is the heart of the sound." },
      { name: "Dorian with a blue note", degrees: d("1 2 b3 4 b5 5 6 b7"), text: "All of Dorian plus the blue note. A fuller palette for long solos." },
    ],
    moves: [
      { name: "Into major blues", to: MAJOR_BLUES, home: "1", chords: "1:7 | 4:7 5:7 1:7", text: "Same home, sweeter notes. Players often use this for the opening of a verse and save the minor sound for later." },
      { name: "Home on the third", to: MAJOR_BLUES, home: "b3", chords: "1:m b7 | b3", text: "The same six notes make the major blues scale three half steps up. One set of notes gives you two keys." },
      { name: "Back to minor pentatonic", to: "minor-pentatonic", home: "1", chords: "1:7 4:7 | 1:7", text: "Take the blue note away and the line cleans up. Leave it out for a while so that it means something when it returns." },
      { name: "Into Mixolydian", to: "mixolydian", home: "1", chords: "1:7 4:7 | b7 4 1:7", text: "Follow the chord instead of fighting it. The third turns major and the blues opens out into rock and roll." },
      { name: "Into Dorian", to: "dorian", home: "1", chords: "1:m7 | 4:7 1:m7", text: "Smooth the line out with a second and a sixth. This is the road from blues to modal jazz and funk." },
    ],
  },
  dorian: {
    headline: "The first mode of the medieval church",
    place: "Medieval Europe",
    origin: [
      "Medieval theorists sorted chant by the note it ended on. Melodies that came to rest on D formed the first group, later called Dorian. They borrowed the name from ancient Greek writing but attached it to a different scale, so it has little to do with the Greek original.",
      "Dorian stayed alive in British and Irish folk song. In 1959 Miles Davis built “So What” on almost nothing else, and it became a central sound of modern jazz.",
    ],
    heard: ["Miles Davis, “So What”", "“Scarborough Fair”"],
    build: [
      { title: "Start from a major scale", text: "Take the major scale that lies a whole step below. Here its home is the lowered seventh.", degrees: d("1 2 b3 4 5 6 b7") },
      { title: "Or start from natural minor", text: "The quicker way is to stay on the same home and compare. Natural minor has a low sixth.", degrees: d("1 2 b3 4 5 b6 b7") },
      { title: "Raise the sixth", text: "Both routes meet here. The steps now read the same upwards and downwards. No other mode does that.", degrees: d("1 2 b3 4 5 6 b7") },
    ],
    variations: [
      { ...DORIAN_2, text: "Lower the second. It is the second mode of melodic minor, and it has Phrygian's shadow with a bright sixth." },
      { ...UKRAINIAN, text: "Raise the fourth to open a wide leap above the third." },
      { name: "Bebop Dorian", degrees: d("1 2 b3 3 4 5 6 b7"), text: "Add the major third as a passing note, so eight notes fill a bar evenly." },
    ],
    moves: [
      { name: "Two, five, one", to: "major", home: "b7", chords: "1:m7 4:7 | b7", text: "The most used progression in jazz. The Dorian chord turns out to be the second chord of a major key, and it goes home by way of the fifth." },
      { name: "Darken to natural minor", to: "natural-minor", home: "1", chords: "1:m 4 | 4:m 1:m", text: "Lower the sixth. The fourth chord turns minor and the cool feeling becomes a sad one." },
      { name: "Brighten to Mixolydian", to: "mixolydian", home: "1", chords: "1:m 4 | 1 b7 4 1", text: "Raise the third. The fourth chord and the seventh chord carry over unchanged, so the switch feels natural." },
      { name: "The “So What” shift", to: "dorian", home: "b2", chords: "1:m7 1:m7 | b2:m7", text: "Slide everything up a half step and change nothing else. No chord prepares it. The surprise is the point." },
      { name: "Add the leading note", to: "melodic-minor", home: "1", chords: "1:m 4 | 5:7 1:m", text: "Raise the seventh and the drift turns into a pull. The upper half of the scale is now the same as major." },
    ],
  },
  phrygian: {
    headline: "A half step above home",
    place: "Medieval Europe and Spain",
    origin: [
      "Medieval theorists gave this name to chants that came to rest on E. As with Dorian, the Greek name was borrowed for a different scale. The half step directly above home made its endings unlike any other.",
      "In Spain it blended with music that had come through centuries of Moorish rule. Flamenco grew from that mix, moving freely between this scale and its brighter relative, Phrygian dominant.",
    ],
    heard: ["Thomas Tallis, “Third Mode Melody”", "Vaughan Williams, Fantasia on that theme"],
    build: [
      { title: "Start from natural minor", text: "Everything is already dark except the second.", degrees: d("1 2 b3 4 5 b6 b7") },
      { title: "Lower the second", text: "Home now has a neighbour just a half step above. Music can fall into home where major would rise into it.", degrees: d("1 b2 b3 4 5 b6 b7") },
    ],
    variations: [
      { ...DORIAN_2, text: "Raise the sixth. It is also called Phrygian natural 6, and it softens the darkness." },
      { name: "Spanish eight-note", degrees: d("1 b2 b3 3 4 b5 b6 b7"), text: "Both thirds and a lowered fifth together. It collects the notes flamenco players mix." },
      { name: "Neapolitan minor", degrees: d("1 b2 b3 4 5 b6 7"), text: "Raise the seventh and home gets a half step on each side." },
    ],
    moves: [
      { name: "The Andalusian cadence", to: "phrygian-dominant", home: "1", chords: "4:m b3 b2 | 1", text: "Four chords walk down to home, and the last one is major. The third rises at the final moment. This is the backbone of flamenco." },
      { name: "Parent major", to: "major", home: "b6", chords: "1:m b2 | b3:7 b6", text: "The same seven notes with home on the sixth. The dark starting chord becomes the third chord of a sunny key." },
      { name: "Lift to natural minor", to: "natural-minor", home: "1", chords: "1:m b2 | b7 1:m", text: "Raise the second. The chord below home turns major and the pressure from above goes away." },
      { name: "Fall into Locrian", to: "locrian", home: "1", chords: "1:m b2 | 1:dim b2", text: "Lower the fifth as well. Home loses its support and the floor starts to tilt." },
    ],
  },
  lydian: {
    headline: "Six fifths, stacked straight up",
    place: "Medieval Europe, then Hollywood",
    origin: [
      "Medieval theorists used the name Lydian for chants that ended on F. Singers disliked the raised fourth against home and often lowered it, which quietly turned the mode into major.",
      "In 1953 the American composer George Russell argued that Lydian, not major, is the natural centre of harmony, because it comes from fifths stacked only upwards. His ideas helped open the way to modal jazz. Film composers use it for wonder and flight.",
    ],
    heard: ["Beethoven, String Quartet Op. 132, slow movement", "Danny Elfman, “The Simpsons” theme, with a lowered seventh"],
    build: [
      { title: "Stack fifths upwards", text: "Home, fifth, second, sixth, third. This is the same start as the major scale.", degrees: d("1 2 3 5 6") },
      { title: "A fifth fifth", text: "Add the seventh.", degrees: d("1 2 3 5 6 7") },
      { title: "And a sixth", text: "Major would now step below home to fetch the fourth. Lydian keeps climbing and reaches the raised fourth. Nothing pulls downwards.", degrees: d("1 2 3 #4 5 6 7") },
    ],
    variations: [
      { ...LYDIAN_DOMINANT, text: "Lower the seventh. Bright and slightly odd, it is close to the opening of “The Simpsons” theme." },
      { name: "Lydian augmented", degrees: d("1 2 3 #4 #5 6 7"), text: "Raise the fifth too. It is the third mode of melodic minor, and it floats even further from the ground." },
      { name: "Lydian pentatonic", degrees: d("1 3 #4 5 7"), text: "Only the notes with the strongest colour." },
    ],
    moves: [
      { name: "Land in major", to: "major", home: "1", chords: "1 2 | 4 5 1", text: "Lower the fourth. The floating stops and the fourth chord puts the music back on solid ground." },
      { name: "Parent major", to: "major", home: "5", chords: "1 2 | 5", text: "The same seven notes with home on the fifth. The two Lydian chords turn out to be the fourth and fifth chords of that key." },
      { name: "Lydian up a third", to: "lydian", home: "b3", chords: "1 2 | b3 4", text: "A film-score favourite. Lift the whole mode by three half steps with no preparation, and the scene seems to change." },
      { name: "Lower the seventh", to: LYDIAN_DOMINANT, home: "1", chords: "1 2 | 1:7 2 1:7", text: "The dream gets a sly grin. One lowered note adds a touch of blues." },
      { name: "Dissolve into whole tone", to: "whole-tone", home: "1", chords: "1 2 | 1:aug 2:aug", text: "The first four notes are already whole steps. Let the rest follow and home melts away. It is a familiar way into a dream sequence." },
    ],
  },
  mixolydian: {
    headline: "Major without the pull",
    place: "Medieval Europe, folk music and rock",
    origin: [
      "This was the mode of chants that ended on G. The name joins the word for mixed with Lydian, and like the others it was borrowed from Greek theory.",
      "It lived on in bagpipe music and in Celtic and Appalachian tunes, where a low seventh is normal. Blues chords have a low seventh too. When rock grew from blues and folk, it took this sound with it.",
    ],
    heard: ["The Beatles, “Norwegian Wood”", "Guns N' Roses, “Sweet Child O' Mine”, verse"],
    build: [
      { title: "Start from major", text: "The seventh leans up into home by a half step.", degrees: d("1 2 3 4 5 6 7") },
      { title: "Lower the seventh", text: "The lean is gone but the bright third remains. The chord on home becomes a seventh chord.", degrees: d("1 2 3 4 5 6 b7") },
    ],
    variations: [
      { ...LYDIAN_DOMINANT, text: "Raise the fourth so it no longer rubs against the third." },
      { ...MIXOLYDIAN_6, text: "Lower the sixth for a bright chord in a darkening sky." },
      { name: "Bebop dominant", degrees: d("1 2 3 4 5 6 b7 7"), text: "Keep both sevenths. The extra note lines up jazz runs with the beat." },
    ],
    moves: [
      { name: "Resolve down a fifth", to: "major", home: "4", chords: "1 1:7 | 4", text: "This is the strongest pull in Western harmony. The seventh chord on home was a dominant all along, and the fourth is where it wants to go. No note changes." },
      { name: "Restore the pull", to: "major", home: "1", chords: "1 b7 4 | 5:7 1", text: "Raise the seventh. The chord on the fifth turns major and a real cadence is possible again." },
      { name: "Darken to Dorian", to: "dorian", home: "1", chords: "1 b7 | 1:m 4 1:m", text: "Lower the third and keep the rest. “Norwegian Wood” does this in its middle section." },
      { name: "Into the blues", to: "blues", home: "1", chords: "1:7 | 4:7 1:7", text: "Keep the chords and put the minor third on top. The clash is what makes it blues." },
      { name: "Raise the fourth", to: LYDIAN_DOMINANT, home: "1", chords: "1:7 b7 | 2 1:7", text: "The one note that clashed with the third moves out of the way. The sound becomes sleek and modern." },
    ],
  },
  locrian: {
    headline: "The mode that theory left over",
    place: "A theorist's page, 1500s",
    origin: [
      "Start a scale on every white key and one of them, B, has no perfect fifth above it. Glarean noticed this in 1547 and dismissed it as unusable. The name Locrian was attached to it later.",
      "For centuries it existed mainly on paper, because its home chord is diminished and can't act as a place of rest. Jazz gave it a job over half-diminished chords. Metal and electronic music use it for exactly the instability that others avoided.",
    ],
    heard: ["Björk, “Army of Me”, bass line"],
    build: [
      { title: "Start from Phrygian", text: "Already the darkest mode with a stable home.", degrees: d("1 b2 b3 4 5 b6 b7") },
      { title: "Lower the fifth", text: "The interval that holds every other mode steady is gone. In its place is the tritone, half an octave wide.", degrees: d("1 b2 b3 4 b5 b6 b7") },
    ],
    variations: [
      { ...LOCRIAN_2, text: "Raise the second. It is easier on the ear, and a common jazz choice." },
      { name: "Locrian natural 6", degrees: d("1 b2 b3 4 b5 6 b7"), text: "Raise the sixth. It is the second mode of harmonic minor." },
      { ...ALTERED, text: "Lower the fourth until it sounds like a major third. The result works over a tense dominant chord." },
    ],
    moves: [
      { name: "Minor two, five, one", to: "natural-minor", home: "b7", chords: "1:m7b5 4:7 | b7:m", text: "What Locrian is mostly for. Its home chord is really the second chord of a minor key. The fifth chord follows, and then the music rests." },
      { name: "Parent major", to: "major", home: "b2", chords: "1:dim b2 | b6:7 b2", text: "Give in and move up a half step. The same seven notes finally find a home that holds." },
      { name: "Steady it as Phrygian", to: "phrygian", home: "1", chords: "1:dim b2 | 1:m b2 1:m", text: "Raise the fifth. The shadow stays, but now there is a floor under it." },
    ],
  },
  "whole-tone": {
    headline: "The octave cut into six equal parts",
    place: "Russia and France, 1800s",
    origin: [
      "This scale came from geometry, not from fifths or from folk song. Glinka used it in the opera “Ruslan and Lyudmila” in 1842 to portray an evil sorcerer, and Russian composers took it up for the supernatural.",
      "Debussy made it famous. In his piano prelude “Voiles” from 1909 he used almost nothing else. With no half steps and no perfect fifths, there is no pull in any direction, so the music seems to hang in mist.",
    ],
    heard: ["Debussy, “Voiles”", "Stevie Wonder, “You Are the Sunshine of My Life”, introduction"],
    build: [
      { title: "Cut the octave in half", text: "Six half steps each way.", degrees: d("1 #4") },
      { title: "Cut it in three instead", text: "Four half steps each. This is an augmented chord, and any of its notes could be the root.", degrees: d("1 3 #5") },
      { title: "Combine both", text: "Take every second half step all the way up. Six notes, all the same distance apart.", degrees: d("1 2 3 #4 #5 b7") },
    ],
    variations: [
      { name: "Leading whole tone", degrees: d("1 2 3 #4 #5 b7 7"), text: "Add a seventh below home, so there is one place to resolve." },
      { ...LYDIAN_DOMINANT, text: "Its closest ordinary relative. The first four notes are the same and the seventh matches." },
      { ...AUGMENTED, text: "Another scale made by symmetry: a half step and a leap of three, repeated." },
    ],
    moves: [
      { name: "Resolve up a fourth", to: "major", home: "4", chords: "1:aug | 4", text: "Treat the augmented chord as a dominant with a raised fifth. That raised note slides up a half step into the new chord." },
      { name: "Turn it to minor", to: "harmonic-minor", home: "6", chords: "1:aug | 6:m", text: "An augmented chord has no fixed root, so the ear lets you choose. Here two notes hold still and one moves up a half step." },
      { name: "The other whole-tone scale", to: "whole-tone", home: "b2", chords: "1:aug 2:aug | b2:aug", text: "Only two whole-tone scales exist, and they share no notes. Shift by a half step and every note is new." },
      { name: "Clear the mist", to: "lydian", home: "1", chords: "1:aug 2:aug | 2 1", text: "Bring back the perfect fifth. The first four notes stay the same, so the dream wakes up gently." },
    ],
  },
  diminished: {
    headline: "Two interlocking diminished chords",
    place: "Russia, 1860s, then jazz",
    origin: [
      "Rimsky-Korsakov used this scale in his tone poem “Sadko” in 1867 and treated it as a personal discovery. His pupils knew it by his name. Stravinsky, who studied with him, carried it into “The Rite of Spring”.",
      "Messiaen later listed it as the second of his modes of limited transposition, because it repeats after only three different starting notes. Jazz players came to it from the diminished chord. In the 1960s it also gained the plain name octatonic, meaning eight notes.",
    ],
    heard: ["Rimsky-Korsakov, “Sadko”", "Radiohead, “Just”"],
    build: [
      { title: "Cut the octave in four", text: "Three half steps each. This is a diminished seventh chord.", degrees: d("1 b3 b5 6") },
      { title: "Build a second one", text: "The same shape, a whole step higher.", degrees: d("2 4 b6 7") },
      { title: "Lock them together", text: "Whole step, half step, all the way up. The pattern repeats every three half steps, so only three versions of this scale exist.", degrees: d("1 2 b3 4 b5 b6 6 7") },
    ],
    variations: [
      { ...HALF_WHOLE, text: "Start with the half step instead. It contains the major third and low seventh, so jazz uses it over dominant chords." },
      { name: "Tritone scale", degrees: d("1 b2 3 #4 5 b7"), text: "Two major chords half an octave apart, combined. Stravinsky's “Petrushka” chord uses these notes." },
      { ...AUGMENTED, text: "The same idea with the octave cut in three, not four." },
    ],
    moves: [
      { name: "First exit: up a half step", to: "major", home: "b2", chords: "1:dim7 | b2", text: "A diminished seventh chord resolves up a half step from any of its four notes. So this one chord has four exits. The first is just above home." },
      { name: "Second exit", to: "major", home: "3", chords: "1:dim7 | 3", text: "The same chord again, now treating its second note as the one that leads. You land in a key three half steps higher than the first exit." },
      { name: "Third exit", to: "major", home: "5", chords: "1:dim7 | 5", text: "The same chord, led by its third note. This key is half an octave from the first exit, the farthest two keys can be." },
      { name: "Fourth exit", to: "major", home: "b7", chords: "1:dim7 | b7", text: "And the last. Romantic composers used this one chord as a crossroads between distant keys." },
      { name: "Flip the pattern", to: HALF_WHOLE, home: "1", chords: "1:dim7 | 1:7 b3:7 1:7", text: "Begin with the half step and home gains a major third. The scale of suspense becomes a scale for dominant chords." },
    ],
  },
  chromatic: {
    headline: "Every note there is",
    place: "Greece, China and the keyboard",
    origin: [
      "Keep stacking fifths and after twelve of them you arrive almost exactly back at the start. Almost: the circle misses by about a quarter of a half step. Theorists in both China and Greece knew about that gap in ancient times.",
      "Tuners spent centuries deciding where to hide it. Equal temperament spreads it evenly so that all twelve half steps match. Zhu Zaiyu in China and Simon Stevin in the Netherlands both calculated it in the late 1500s. In the 1920s Schoenberg built music that gives all twelve notes equal weight.",
    ],
    heard: ["Rimsky-Korsakov, “Flight of the Bumblebee”", "Chopin, Étude Op. 10 No. 2"],
    build: [
      { title: "Five fifths", text: "Home and the next four fifths make the major pentatonic.", degrees: d("1 2 3 5 6") },
      { title: "Seven", text: "One more on top and one below make the major scale.", degrees: d("1 2 3 4 5 6 7") },
      { title: "All twelve", text: "The remaining five are the notes major leaves out. In C, they are the black keys. The next fifth brings you back to the start.", degrees: d("1 b2 2 b3 3 4 #4 5 b6 6 b7 7") },
    ],
    variations: [
      { name: "Every second note", degrees: d("1 2 3 #4 #5 b7"), text: "Six equal parts: the whole-tone scale." },
      { name: "Every third note", degrees: d("1 b3 b5 6"), text: "Four equal parts: the diminished seventh chord." },
      { name: "Every fourth note", degrees: d("1 3 #5"), text: "Three equal parts: the augmented chord." },
      { name: "Every sixth note", degrees: d("1 #4"), text: "Two equal parts: the tritone, once nicknamed the devil in music." },
    ],
    moves: [
      { name: "Choose a key", to: "major", home: "1", chords: "1:dim7 b2:dim7 2:dim7 | 5:7 1", text: "Slide down onto the dominant, then home. Five notes fall away, and what remains has a centre." },
      { name: "Jump to a distant key", to: "major", home: "b6", chords: "1 | b3:7 b6", text: "Romantic and film music jump between chords that share just one note. Old home becomes the third of the new key and holds the two together." },
      { name: "Thin out to whole tone", to: "whole-tone", home: "1", chords: "1:aug b2:aug | 1:aug 2:aug", text: "Keep every second note. The crowd clears but there is still no centre." },
      { name: "Settle on five", to: "major-pentatonic", home: "1", chords: "1:dim7 b2:dim7 | 1 6:m 1", text: "From every note to the five that never clash. This is the widest contrast you can make." },
    ],
  },
  "phrygian-dominant": {
    headline: "One scale, many names",
    place: "The Middle East, Eastern Europe and Spain",
    origin: [
      "This pattern belongs to several traditions, each with its own name for it. Arabic and Turkish music has the closely related maqam Hijaz. Jewish prayer music calls the mode Ahava Rabbah, and klezmer players say Freygish. South Indian music has it as the raga Vakulabharanam.",
      "The Western name came much later. It describes the scale from outside: Phrygian, with the major third of a dominant chord. In the original traditions some of these notes are tuned slightly differently from a piano, so this is an approximation.",
    ],
    heard: ["“Hava Nagila”", "Much flamenco guitar"],
    build: [
      { title: "Start from Phrygian", text: "A half step above home, and a minor third.", degrees: d("1 b2 b3 4 5 b6 b7") },
      { title: "Raise the third", text: "The gap above the second stretches to three half steps. Home is now a major chord with a shadow right above it.", degrees: d("1 b2 3 4 5 b6 b7") },
    ],
    variations: [
      { ...UKRAINIAN, text: "The same notes started from the lowered seventh. Klezmer moves between the two." },
      { ...MIXOLYDIAN_6, text: "Raise the second. The leap closes and only the dark sixth remains." },
      { name: "Spanish eight-note", degrees: d("1 b2 b3 3 4 b5 b6 b7"), text: "Keep both thirds and add a lowered fifth. It blends this scale with Phrygian." },
    ],
    moves: [
      { name: "Resolve to harmonic minor", to: "harmonic-minor", home: "4", chords: "1 b2 | 1:7 4:m", text: "The same seven notes with home on the fourth. What sounded like home turns out to be the dominant of a minor key." },
      { name: "Darken to Phrygian", to: "phrygian", home: "1", chords: "1 b2 | b3 b2 1:m", text: "Lower the third. Flamenco singers and players move between these two within a single phrase." },
      { name: "Raise the seventh", to: "double-harmonic", home: "1", chords: "1 b2 | 1:maj7 b2:maj7 1", text: "Now both halves of the scale have the same shape, and home has a half step on each side." },
      { name: "Open into major", to: "major", home: "1", chords: "1 b2 | 4 5 1", text: "Raise the second, sixth and seventh. Home was already a major chord, so the change feels like a curtain opening." },
    ],
  },
  "double-harmonic": {
    headline: "The same shape, twice",
    place: "South Asia, the Middle East and the Balkans",
    origin: [
      "In North India these notes are the basis of Bhairav, a raga traditionally sung at dawn. In the south the matching parent scale, Mayamalavagowla, is the first one most students learn. Arabic music has the closely related maqam Hijazkar.",
      "A raga or a maqam is more than a scale. It also sets the phrases, the ornaments and the resting notes. What you see here is only the ladder underneath. The Western name counts its two leaps, each like the one in harmonic minor.",
    ],
    heard: ["“Misirlou”, made famous by Dick Dale", "Debussy, “La soirée dans Grenade”"],
    build: [
      { title: "Build four notes", text: "Half step, leap of three, half step. They reach from home to the fourth.", degrees: d("1 b2 3 4") },
      { title: "Copy them a fifth higher", text: "The same shape starts again on the fifth and ends on the octave.", degrees: d("5 b6 7") },
      { title: "Join the halves", text: "A whole step links them. The steps read the same upwards and downwards.", degrees: d("1 b2 3 4 5 b6 7") },
    ],
    variations: [
      { ...HUNGARIAN, text: "The same notes started from the fourth. Now home is minor." },
      { ...HARMONIC_MAJOR, text: "Raise the second. Only the upper leap is left." },
      { name: "Phrygian dominant", degrees: d("1 b2 3 4 5 b6 b7"), text: "Lower the seventh. Only the lower leap is left." },
    ],
    moves: [
      { name: "Home on the fourth", to: HUNGARIAN, home: "4", chords: "1 b2 | 1 4:m", text: "The same notes, heard as minor. The major chord on the old home becomes a strong dominant." },
      { name: "Soften the top", to: "phrygian-dominant", home: "1", chords: "1:maj7 b2 | 1:7 b2 1", text: "Lower the seventh. The upper leap closes and the sound moves towards Spain." },
      { name: "Raise the second", to: HARMONIC_MAJOR, home: "1", chords: "1 b2 | 4:m 5 1", text: "The shadow above home lifts, and a normal dominant chord becomes possible." },
      { name: "Open into major", to: "major", home: "1", chords: "1 b2 | 4 5 1", text: "Two notes go up a half step and both leaps vanish. Home, third, fourth, fifth and seventh never move." },
    ],
  },
  hirajoshi: {
    headline: "A tuning before it was a scale",
    place: "Japan, 1600s",
    origin: [
      "Hirajoshi is a way of setting the movable bridges of the koto. It is credited to Yatsuhashi Kengyo, a blind musician of the 1600s who changed the instrument's older tunings to include half steps. That made the koto sound closer to the popular music of the time.",
      "Western books turned the tuning into a scale and disagreed about which string to call home, so you will find several scales under this name. This app uses one common version. The others are the same kind of notes with a different starting point.",
    ],
    heard: ["“Rokudan no Shirabe”, for koto", "“Sakura Sakura”, often played in this tuning"],
    build: [
      { title: "Start from natural minor", text: "This is a Western way to find the notes, not how the tuning came about.", degrees: d("1 2 b3 4 5 b6 b7") },
      { title: "Take out the fourth", text: "A space of four half steps opens above the third.", degrees: d("1 2 b3 5 b6 b7") },
      { title: "Take out the seventh", text: "Another opens at the top. What stays are two close pairs with wide spaces around them.", degrees: d("1 2 b3 5 b6") },
    ],
    variations: [
      { ...IN, text: "The same five notes started from the fifth. Also called the in scale, it is basic to Japanese traditional music. These are the notes of “Sakura Sakura”." },
      { name: "Iwato", degrees: d("1 b2 4 b5 b7"), text: "The same five notes started from the second. With no perfect fifth, it feels unsettled." },
      { name: "Kumoi", degrees: d("1 2 b3 5 6"), text: "Raise the sixth. One half step remains and the sound grows lighter." },
      { name: "Insen", degrees: d("1 b2 4 5 b7"), text: "A close relative with a half step above home and an open top." },
    ],
    moves: [
      { name: "Home on the fifth", to: IN, home: "5", chords: "1:m b6 | 5:5", text: "The same five notes with a new resting place. Now a half step falls into home from above." },
      { name: "Fill in to natural minor", to: "natural-minor", home: "1", chords: "1:m b6 | 4:m b7 1:m", text: "Put the fourth and seventh back. The empty spaces close and Western harmony becomes possible." },
      { name: "Into minor pentatonic", to: "minor-pentatonic", home: "1", chords: "1:m b6 | b7 1:m", text: "Two notes trade places with their neighbours. The half steps go, and the sound turns from Japan towards the blues." },
      { name: "Home on the sixth", to: "lydian", home: "b6", chords: "1:m b6 | b7 b6", text: "All five notes also belong to a Lydian scale on the sixth. Rest there and the melancholy becomes wonder." },
    ],
  },
};

/** Half steps above the root for each chord type. */
export const CHORD_TYPES: Record<string, number[]> = {
  "": [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10],
  dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], aug: [0, 4, 8], "5": [0, 7],
};
