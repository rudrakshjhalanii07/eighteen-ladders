/**
 * Chords are written as the degree of their root, with a chord type after the colon: "6:m", "5:7", "b7".
 * The types are in CHORD_TYPES. In a move, the bar marks where the new home takes over.
 */
export type Part = { title: string; text: string; /** The first chord it covers. */ at: number };
export type Swap = { name: string; chords: string; text: string };
export type Shift = { name: string; /** The progression it leads to, if it is one of these. */ to?: string; /** The scale of the new home. */ scale: string; home: string; chords: string; text: string };
export type Progression = {
  id: string;
  name: string;
  family: "First steps" | "Pop" | "Minor" | "Blues and rock" | "Jazz";
  /** What it is and why it is called that, for someone who has never heard the name. */
  plain: string;
  headline: string;
  place: string;
  origin: string[];
  heard: string[];
  /** The scale its notes are named from. */
  scale: string;
  chords: string;
  walk: Part[];
  formula: string;
  variations: Swap[];
  moves: Shift[];
  /** The same chords as positions in a scale of the app, if one scale holds them all. */
  loop?: { scale: string; chords: number[] };
};

export const GROUPS = ["First steps", "Pop", "Minor", "Blues and rock", "Jazz"] as const;

export const PROGRESSIONS: Progression[] = [
  {
    id: "cadence", name: "Home, away and back", family: "First steps", scale: "major", chords: "1 4 5 1",
    plain: "Leave home, build some tension, come back. It is the shortest complete story that chords can tell.",
    headline: "Three chords that tell a whole story",
    place: "Europe, 1600s",
    origin: [
      "Before 1600 most European composers thought in separate melodies, and chords were what happened when the lines met. During the 1600s they began to hear chords as things in themselves, with some feeling like rest and others demanding to move.",
      "In 1722 the French composer Rameau set this out in his “Treatise on Harmony”. He argued that every chord has a root and that music is driven by roots moving towards home. This progression is that idea at its smallest: leave, build tension, return.",
    ],
    heard: ["“La Bamba”", "The Isley Brothers and The Beatles, “Twist and Shout”"],
    walk: [
      { at: 0, title: "Start at rest", text: "The home chord. Nothing here asks to move." },
      { at: 1, title: "Step away", text: "The fourth chord keeps one note of home and moves the other two up. You have left, but gently." },
      { at: 2, title: "Build the pull", text: "The fifth chord contains the seventh of the scale, a half step below home. The ear wants it to rise." },
      { at: 3, title: "Let it fall", text: "The seventh rises into home and the tension is gone. This arrival is called a cadence." },
    ],
    formula: "The three major chords of a major key, and between them they contain every note of the scale. That is why three chords are enough for thousands of songs.",
    variations: [
      { name: "Stronger pull", chords: "1 4 5:7 1", text: "Add a seventh to the fifth chord. Two of its notes now sit a half step from where they want to go." },
      { name: "Softer middle", chords: "1 2:m 5 1", text: "Swap the fourth chord for the second. They share two notes, and the bass now drops by fifths." },
      { name: "The false ending", chords: "1 4 5 6:m", text: "Promise home, then land on the sixth instead. It is called a deceptive cadence." },
      { name: "The Amen", chords: "1 4 1", text: "Skip the fifth altogether. This is how many hymns set the word amen." },
    ],
    moves: [
      { name: "Up a fifth", to: "cadence", scale: "major", home: "5", chords: "1 4 5 1 | 2:7 5 1 2 5", text: "Turn the second chord into a major chord with a seventh and it becomes the pull towards a new key. Old home is now the fourth chord." },
      { name: "Down to the relative minor", to: "minor-rock", scale: "natural-minor", home: "6", chords: "1 4 5 1 | 3:7 6:m 4 1 5", text: "One borrowed chord points at the sixth. After that the same chords as before sound darker, because they circle a different home." },
      { name: "Slip in a minor chord", to: "fifties", scale: "major", home: "1", chords: "1 4 5 | 1 6:m 4 5", text: "Put the sixth chord between home and the fourth. The bass walks down and you are in the 1950s." },
      { name: "Lose the pull", to: "double-plagal", scale: "mixolydian", home: "1", chords: "1 4 5 1 | b7 4 1", text: "Replace the fifth chord with the major chord a whole step below home. The same three-chord energy, now with a rock accent." },
    ],
    loop: { scale: "major", chords: [0, 3, 4, 0] },
  },
  {
    id: "circle", name: "Circle of fifths", family: "First steps", scale: "major", chords: "1 4 7:dim 3:m 6:m 2:m 5 1",
    plain: "A chain. Count five notes down from each chord and you land on the next one, until you are home again.",
    headline: "Fall by fifths until you are home",
    place: "Europe, late 1600s",
    origin: [
      "A root that falls by a fifth is the strongest step in this kind of harmony. Baroque composers found that you can chain those steps. Each chord hands over to the next, and after eight chords every one in the key has been used.",
      "Corelli, Vivaldi and Handel used it as an engine: put a short pattern over the first pair of chords, then repeat it lower and lower. Popular music later took the same engine, most often in a minor key.",
    ],
    heard: ["Handel, Passacaille in G minor", "Gloria Gaynor, “I Will Survive”, in minor", "“Fly Me to the Moon”, starting from the sixth"],
    walk: [
      { at: 0, title: "Push off", text: "From home, the root falls a fifth to the fourth chord. The pattern has started." },
      { at: 2, title: "Cross the weak spot", text: "One step has to be a tritone or the chain would leave the key. It passes quickly through the diminished chord." },
      { at: 3, title: "Through the minor chords", text: "Third, sixth, second. Each root falls a fifth and each chord prepares the next." },
      { at: 6, title: "Arrive", text: "The last link is the strongest: the fifth chord falls to home." },
    ],
    formula: "Count down a fifth, or up a fourth, for every step. Both land on the same note. The bass usually alternates between the two so that it stays in range.",
    variations: [
      { name: "In minor", chords: "1:m 4:m b7 b3 b6 2:dim 5 1:m", text: "The version pop and disco love. It slides through the relative major halfway and returns to minor." },
      { name: "The short way home", chords: "3:m 6:m 2:m 5 1", text: "Start later in the circle and only the end is left. Jazz lives on this stretch." },
      { name: "All dominants", chords: "3:7 6:7 2:7 5:7 1", text: "Turn every chord into a seventh chord. Each one now pulls hard. Ragtime was built on it." },
    ],
    moves: [
      { name: "Get off in minor", scale: "natural-minor", home: "6", chords: "1 4 7:dim | 3:7 6:m", text: "Make the third chord a dominant seventh. The next stop, the sixth, becomes home." },
      { name: "Into two, five, one", to: "two-five-one", scale: "major", home: "1", chords: "1 4 7:dim 3:m 6:m | 2:m7 5:7 1:maj7", text: "Keep only the last three links and add sevenths. That is the basic phrase of jazz." },
      { name: "Fall out of the key", to: "cadence", scale: "major", home: "b7", chords: "1 | 1:7 4 4:7 b7", text: "Give home a seventh and it stops being home. Two falls later you are in a key a whole step lower." },
    ],
    loop: { scale: "major", chords: [0, 3, 6, 2, 5, 1, 4, 0] },
  },
  {
    id: "four-chords", name: "The four chords", family: "Pop", scale: "major", chords: "1 5 6:m 4",
    plain: "Four chords in a loop. So many pop hits use them that people simply call them “the four chords”.",
    headline: "The loop that never quite ends",
    place: "Pop music, from the 1970s on",
    origin: [
      "Nobody invented this one. Its pieces are old, and hymns and folk songs pass through the same chords. It became a loop in its own right as pop moved from verses with endings towards grooves that repeat.",
      "By the 2000s it was so common that the comedy group Axis of Awesome strung dozens of hits together over it without stopping. Its trick is that the last chord leans back to the first without closing the door.",
    ],
    heard: ["The Beatles, “Let It Be”", "Bob Marley, “No Woman, No Cry”", "Journey, “Don't Stop Believin'”"],
    walk: [
      { at: 0, title: "Home first", text: "The key is clear from the first bar." },
      { at: 1, title: "Tension early", text: "The fifth chord comes straight away. You expect to go home." },
      { at: 2, title: "A side step", text: "You get the sixth instead. It shares two notes with home, so it feels related but sadder." },
      { at: 3, title: "Leave the door open", text: "The fourth chord goes back to the start softly. With no strong cadence, the loop can run forever." },
    ],
    formula: "Three major chords and one minor chord, all from the major scale. Start the same circle at a different point and the mood changes.",
    variations: [
      { name: "Start on the minor", chords: "6:m 4 1 5", text: "The same four in the same order, two places along. It sounds more serious from the first chord." },
      { name: "Start on the fourth", chords: "4 1 5 6:m", text: "Begin away from home. The loop feels as if it was already moving when you joined it." },
      { name: "Darken the last chord", chords: "1 5 6:m 4:m", text: "Make the fourth chord minor. Its lowered note slides down into the home chord." },
    ],
    moves: [
      { name: "Same chords, new home", to: "minor-rock", scale: "natural-minor", home: "6", chords: "1 5 6:m 4 | 6:m 4 1 5", text: "Change nothing but the starting point. Rest on the sixth and the key becomes its relative minor." },
      { name: "Up a whole step", to: "four-chords", scale: "major", home: "2", chords: "1 5 6:m 4 | 6:7 2 6 7:m 5", text: "The last-chorus lift. One seventh chord announces the new key and the loop starts again, higher." },
      { name: "Go back in time", to: "fifties", scale: "major", home: "1", chords: "1 5 6:m 4 | 1 6:m 4 5", text: "The same four chords in the older order. The fifth moves to the end, so each round now closes firmly." },
      { name: "Stretch into the canon", to: "canon", scale: "major", home: "1", chords: "1 5 6:m | 3:m 4 1 4 5", text: "The first three chords are the same. Carry on down and the loop doubles in length." },
    ],
    loop: { scale: "major", chords: [0, 4, 5, 3] },
  },
  {
    id: "fifties", name: "The fifties progression", family: "Pop", scale: "major", chords: "1 6:m 4 5",
    plain: "The loop behind countless slow songs of the 1950s. That is all the name means.",
    headline: "The sound of the street corner",
    place: "The United States, 1930s to 1950s",
    origin: [
      "Songwriters of the 1930s often cycled from home through the sixth and second chords to the fifth. Beginners learned a version of it at the piano as the bottom part of “Heart and Soul”.",
      "Vocal groups of the 1950s slowed it down, swapped the second chord for the fourth, and sang whole songs over nothing else. Doo-wop made it so familiar that using it now is a way of saying the 1950s.",
    ],
    heard: ["Ben E. King, “Stand by Me”", "The Penguins, “Earth Angel”", "The Police, “Every Breath You Take”"],
    walk: [
      { at: 0, title: "Home", text: "A plain major chord." },
      { at: 1, title: "Soften it", text: "Drop to the sixth. Two of the three notes stay, so singers barely move." },
      { at: 2, title: "Keep stepping down", text: "Another drop of a third, to the fourth chord. Again two notes stay." },
      { at: 3, title: "Turn it round", text: "The fifth chord pulls back to the start. Each round ends with a clear question and the next one answers it." },
    ],
    formula: "The roots fall by thirds, then rise a step. Chords a third apart always share two notes, which is why close harmony groups found it so easy to sing.",
    variations: [
      { name: "The older form", chords: "1 6:m 2:m 5", text: "The second chord in place of the fourth. This is the turnaround of the 1930s." },
      { name: "Through the third", chords: "1 3:m 4 5", text: "Climb instead of falling. The bass steps upwards from the second chord on." },
      { name: "Delay the pull", chords: "1 6:m 4 1", text: "Leave out the fifth and return softly. Less of a question, more of a sigh." },
    ],
    moves: [
      { name: "Add jazz", to: "turnaround", scale: "major", home: "1", chords: "1 6:m 4 5 | 1:maj7 6:m7 2:m7 5:7", text: "Swap the fourth chord for the second and give each chord a seventh." },
      { name: "Up a half step", to: "fifties", scale: "major", home: "b2", chords: "1 6:m 4 5 | b6:7 b2 b7:m b5 b6", text: "The fifth chord slides up a half step and becomes the fifth of a new key. It is an old show-business trick and it still works." },
      { name: "Shuffle to the modern loop", to: "four-chords", scale: "major", home: "1", chords: "1 6:m 4 5 | 1 5 6:m 4", text: "Move the fifth chord to second place. The closing pull goes and the loop starts to float." },
    ],
    loop: { scale: "major", chords: [0, 5, 3, 4] },
  },
  {
    id: "canon", name: "The canon", family: "Pop", scale: "major", chords: "1 5 6:m 3:m 4 1 4 5",
    plain: "Eight chords from Pachelbel's Canon, the piece often played at weddings. A canon is a tune in which the players copy each other, one after another.",
    headline: "Eight chords, repeated until they shine",
    place: "Germany, late 1600s, and again from 1968",
    origin: [
      "Johann Pachelbel wrote his Canon in D for three violins over a bass line of eight notes that never changes. The pattern itself comes from a family of stock bass lines that musicians of the time knew by heart.",
      "The piece was forgotten for centuries. A slow recording by the French conductor Jean-François Paillard, released in 1968, made it famous. Pop songwriters have been borrowing the chords ever since.",
    ],
    heard: ["Pachelbel, Canon in D", "Green Day, “Basket Case”, close to it"],
    walk: [
      { at: 0, title: "First pair", text: "Home, then down a fourth to the fifth chord." },
      { at: 2, title: "The same pair, lower", text: "Up a step to the sixth, then down a fourth again. The ear recognises the pattern in a darker colour." },
      { at: 4, title: "Third time", text: "The pattern once more, from the fourth chord back to home. You have come down a whole staircase." },
      { at: 6, title: "Turn back", text: "The fourth and fifth chords break the pattern and point to the start." },
    ],
    formula: "Down a fourth, up a step, three times over. A melody can walk down the scale one note per chord and always fit, which is why it is so easy to write over.",
    variations: [
      { name: "Second chord at the turn", chords: "1 5 6:m 3:m 4 1 2:m 5", text: "A small change near the end that makes the return stronger." },
      { name: "The short form", chords: "1 5 6:m 3:m 4 5", text: "Leave out the third pair and turn early. Handy for a verse." },
      { name: "Older relative: the romanesca", chords: "b3 b7 1:m 5", text: "The same falling fourths in minor. Musicians were improvising over it in the 1500s." },
    ],
    moves: [
      { name: "Shorten to four chords", to: "four-chords", scale: "major", home: "1", chords: "1 5 6:m 3:m | 1 5 6:m 4", text: "Stop after three chords and jump to the fourth. That is the modern pop loop." },
      { name: "Switch to falling fifths", to: "circle", scale: "major", home: "1", chords: "1 5 6:m 3:m | 6:m 2:m 5 1", text: "From the third chord, stop following the pattern and fall by fifths. It reaches home faster and with more force." },
      { name: "Turn to the minor descent", to: "andalusian", scale: "natural-minor", home: "6", chords: "1 5 6:m 3:m 4 | 3:7 6:m 5 4 3", text: "Make the third chord a dominant and settle on the sixth. Then walk straight down." },
    ],
    loop: { scale: "major", chords: [0, 4, 5, 2, 3, 0, 3, 4] },
  },
  {
    id: "royal-road", name: "The royal road", family: "Pop", scale: "major", chords: "4 5 3:m 6:m",
    plain: "A favourite of Japanese pop. The name is a translation of what it is called in Japan. It keeps promising to reach home and never does.",
    headline: "Always about to arrive",
    place: "Japan, from the 1970s on",
    origin: [
      "Japanese musicians call this ōdō shinkō, the royal road progression, because so many hits travel on it. It is a signature of J-pop and of music for anime and games.",
      "Western pop uses it too, with less fuss. What makes it work is that home never appears. The fifth chord promises it and the third chord gently refuses.",
    ],
    heard: ["Rick Astley, “Never Gonna Give You Up”, chorus", "A great deal of J-pop"],
    walk: [
      { at: 0, title: "Start in the air", text: "The fourth chord, not home. You are already on the way somewhere." },
      { at: 1, title: "Promise", text: "The fifth chord. Everything says home comes next." },
      { at: 2, title: "Refuse", text: "The third chord arrives instead. It has two of the notes of home but not home itself." },
      { at: 3, title: "Settle for less", text: "A fall of a fifth to the sixth. It feels like an arrival, but a wistful one." },
    ],
    formula: "Two major chords, then two minor ones. The home chord is missing on purpose. Add it and the longing disappears.",
    variations: [
      { name: "With sevenths", chords: "4:maj7 5:7 3:m7 6:m7", text: "Richer and smoother. City pop of the 1980s likes it this way." },
      { name: "Finally arrive", chords: "4 5 3:m 6:m 2:m 5 1", text: "Go on falling by fifths and give the listener home at last. Save it for the end of a chorus." },
      { name: "The smooth soul cousin", chords: "4:maj7 3:7 6:m7 5:m7 1:7", text: "Drop the fifth chord and sharpen the third. Close to “Just the Two of Us”, and very common in Japanese pop as well." },
    ],
    moves: [
      { name: "Give in to home", to: "two-five-one", scale: "major", home: "1", chords: "4 5 3:m 6:m | 2:m7 5:7 1:maj7", text: "From the sixth, two more falls bring you home. After all that waiting it feels huge." },
      { name: "Stay in minor", to: "minor-rock", scale: "natural-minor", home: "6", chords: "4 5 3:m 6:m | 6:m 4 1 5", text: "The loop kept landing on the sixth anyway. Treat it as home and the chorus becomes a dark verse." },
      { name: "Up a minor third", to: "royal-road", scale: "major", home: "b3", chords: "4 5 3:m 6:m | b6 b7 5:m 1:m", text: "Move the whole loop up three half steps. It lands on a minor chord built on old home, so the jump sounds bold but not random." },
    ],
    loop: { scale: "major", chords: [3, 4, 2, 5] },
  },
  {
    id: "andalusian", name: "Andalusian cadence", family: "Minor", scale: "natural-minor", chords: "1:m b7 b6 5",
    plain: "Four chords walking down, the sound of flamenco. Andalusia is the south of Spain, and a cadence is the way a phrase of music ends.",
    headline: "Four steps down a dark staircase",
    place: "Italy and Spain, from the 1500s",
    origin: [
      "A bass line that walks down four notes from home was a stock pattern in Renaissance and Baroque music. By the 1600s it was a sign of grief. Monteverdi set his “Lament of the Nymph” over it in 1638.",
      "In flamenco it became a foundation, and there the last chord is heard as home and not as a question. The same four chords can therefore mean two things, depending on where you were raised to rest.",
    ],
    heard: ["Ray Charles, “Hit the Road Jack”", "Dire Straits, “Sultans of Swing”"],
    walk: [
      { at: 0, title: "The top step", text: "The minor home chord." },
      { at: 1, title: "Down a whole step", text: "The whole chord sinks to a major chord. Nothing pulls yet, it just falls." },
      { at: 2, title: "Down again", text: "Another major chord, another whole step. The direction is now unmistakable." },
      { at: 3, title: "The half step", text: "The last step is only half as wide. The chord is major because it contains the raised seventh, and that note pulls all the way back to the top." },
    ],
    formula: "The first three chords come from natural minor. The last one comes from harmonic minor, with its seventh raised. No single scale in the app holds all four.",
    variations: [
      { name: "Without the pull", chords: "1:m b7 b6 b7", text: "Turn round before the last step. It rocks back and forth and never demands an answer." },
      { name: "The long descent", chords: "1:m 5 b7 4 b6 b3 4:m 5", text: "Fill in the gaps so that a voice inside the chords falls by half steps. “Hotel California” uses this one." },
      { name: "Soft landing", chords: "1:m b7 b6 5:m", text: "Keep the last chord minor. Folk music does this, and the descent fades without a pull." },
    ],
    moves: [
      { name: "Rest on the last chord", scale: "phrygian-dominant", home: "5", chords: "1:m b7 b6 5 | b6 5", text: "The flamenco way. Stop treating the last chord as a question and it becomes home, with a half step falling into it." },
      { name: "Open into the relative major", to: "cadence", scale: "major", home: "b3", chords: "1:m b7 b6 5 | b6 b7 b3", text: "Two of these chords are also the fourth and fifth of the relative major. Play them upwards and the clouds part." },
      { name: "Into the four-chord loop", to: "four-chords", scale: "major", home: "1", chords: "1:m b7 b6 5 | 1 5 6:m 4", text: "The last chord leads to major just as well as to minor. A dark verse can step straight into a bright chorus on the same home." },
      { name: "Flatten into rock", to: "minor-rock", scale: "natural-minor", home: "1", chords: "1:m b7 b6 5 | 1:m b6 b3 b7", text: "Give up the major chord at the end. The drama goes and a steady drive takes over." },
    ],
  },
  {
    id: "minor-rock", name: "The minor loop", family: "Minor", scale: "natural-minor", chords: "1:m b6 b3 b7",
    plain: "The same four chords as in “the four chords”, but starting from the dark one. That makes the whole loop sound more serious.",
    headline: "The four chords, seen from the dark side",
    place: "Rock and pop, from the 1980s on",
    origin: [
      "Take the four chords of modern pop and begin on the minor one. The order is the same and so are the notes. Only the starting point is different, and that is enough to turn hopeful into heavy.",
      "Alternative rock of the 1990s used it for loud choruses, and it later spread through electronic music, film trailers and nearly every kind of pop.",
    ],
    heard: ["The Cranberries, “Zombie”", "The Offspring, “Self Esteem”"],
    walk: [
      { at: 0, title: "Minor home", text: "The only minor chord in the loop, and it comes first." },
      { at: 1, title: "Drop a third", text: "A major chord that shares two notes with home. It feels like the floor opening out." },
      { at: 2, title: "The bright one", text: "The third chord is the home of the relative major. For a moment you could be in another key." },
      { at: 3, title: "Lean back", text: "The seventh chord sits a whole step below home and rolls up into it. It leans, but it doesn't pull." },
    ],
    formula: "All four chords come from natural minor. There is no half step below home, so nothing forces an ending and the loop keeps turning.",
    variations: [
      { name: "The watchtower", chords: "1:m b7 b6 b7", text: "Step down two and back up. Bob Dylan's “All Along the Watchtower” is this and nothing else." },
      { name: "The climb", chords: "1:m b6 b7 1:m", text: "Two major chords step up into home. Metal and film music use it to sound heroic." },
      { name: "Add a second minor chord", chords: "1:m 4:m b7 b3", text: "Falling fifths in minor. Smoother, and a little nostalgic." },
    ],
    moves: [
      { name: "Lift to the relative major", to: "four-chords", scale: "major", home: "b3", chords: "1:m b6 b3 b7 | b3 b7 1:m b6", text: "Start the chorus on the third chord. The chords are the same but the sun comes out." },
      { name: "End in major", to: "cadence", scale: "major", home: "1", chords: "1:m b6 b3 b7 | b6 b7 1", text: "Climb to home and make it major. Old video games play this when you win." },
      { name: "Sharpen the ending", to: "andalusian", scale: "natural-minor", home: "1", chords: "1:m b6 b3 b7 | 1:m b7 b6 5", text: "Walk down to a major fifth chord. Now there is a real pull and the next section has to begin." },
      { name: "Settle into a groove", to: "dorian-vamp", scale: "dorian", home: "1", chords: "1:m b6 b3 b7 | 1:m7 4:7 1:m7", text: "Raise one note, the sixth. The fourth chord turns major and the weight lifts." },
    ],
    loop: { scale: "natural-minor", chords: [0, 5, 2, 6] },
  },
  {
    id: "twelve-bar", name: "Twelve-bar blues", family: "Blues and rock", scale: "major", chords: "1:7 1:7 1:7 1:7 4:7 4:7 1:7 1:7 5:7 4:7 1:7 5:7",
    plain: "The pattern under most blues songs. A bar is a count of four, and this pattern takes twelve of them before it starts again.",
    headline: "Say it, say it again, answer it",
    place: "The American South, around 1900",
    origin: [
      "African American musicians shaped the blues in the decades after the Civil War. Early blues came in many lengths, and a singer alone with a guitar could stretch a line at will. As bands formed and songs were printed, twelve bars became the common form.",
      "The form follows the words. A line is sung, repeated, and then answered. W. C. Handy's “The Memphis Blues”, published in 1912, helped spread it. Later it carried boogie-woogie, rhythm and blues, and rock and roll.",
    ],
    heard: ["Chuck Berry, “Johnny B. Goode”", "Big Mama Thornton, “Hound Dog”"],
    walk: [
      { at: 0, title: "First line: say it", text: "Four bars on the home chord. The seventh in it adds grit and doesn't ask to be resolved." },
      { at: 4, title: "Second line: say it again", text: "The same words over the fourth chord, then two bars back at home. The new harmony changes how the words feel." },
      { at: 8, title: "Third line: answer", text: "The fifth chord brings the tension, the fourth relaxes it, and home settles it. One chord a bar, so things speed up." },
      { at: 11, title: "The turnaround", text: "The last bar jumps to the fifth chord, which throws you back to the top." },
    ],
    formula: "Three lines of four bars. All three chords have a low seventh, which classical theory would call unfinished. In the blues that is simply how a chord sounds.",
    variations: [
      { name: "Quick change", chords: "1:7 4:7 1:7 1:7 4:7 4:7 1:7 1:7 5:7 4:7 1:7 5:7", text: "Touch the fourth chord in the second bar. Handy when four bars of one chord feel too long." },
      { name: "Minor blues", chords: "1:m7 1:m7 1:m7 1:m7 4:m7 4:m7 1:m7 1:m7 b6:maj7 5:7 1:m7 5:7", text: "The same frame in minor, with a dramatic drop before the end. This is the shape of B.B. King's “The Thrill Is Gone”." },
      { name: "Jazz blues", chords: "1:7 4:7 1:7 1:7 4:7 #4:dim7 1:7 6:7 2:m7 5:7 1:7 5:7", text: "Bebop players filled the empty bars with chords that lead into each other." },
      { name: "Eight bars", chords: "1:7 5:7 4:7 4:7 1:7 5:7 1:7 5:7", text: "A shorter form, known from “Key to the Highway”." },
    ],
    moves: [
      { name: "Up a fourth", to: "twelve-bar", scale: "major", home: "4", chords: "1:7 1:7 | 4:7 4:7 b7:7 4:7", text: "The home chord already has a low seventh, so it was always able to pull to the fourth. Stay there and it is a new blues." },
      { name: "Finish like jazz", to: "two-five-one", scale: "major", home: "1", chords: "1:7 4:7 1:7 | 2:m7 5:7 1:7", text: "Replace the last line with a fall by fifths. The blues grows a smoother ending." },
      { name: "Into straight rock", to: "double-plagal", scale: "mixolydian", home: "1", chords: "1:7 4:7 1:7 | 1 b7 4 1", text: "Take the low seventh out of the home chord and build a chord on it instead." },
      { name: "Into a minor groove", to: "dorian-vamp", scale: "dorian", home: "1", chords: "1:7 4:7 | 1:m7 4:7 1:m7", text: "Turn only the home chord minor. The fourth chord stays as it is, and the feel moves from blues to funk." },
    ],
    loop: { scale: "major", chords: [0, 0, 0, 0, 3, 3, 0, 0, 4, 3, 0, 4] },
  },
  {
    id: "double-plagal", name: "The rock cadence", family: "Blues and rock", scale: "mixolydian", chords: "1 b7 4 1",
    plain: "Three big, bright chords that roll home softly. You hear it in a lot of classic rock. A cadence is the way a phrase ends.",
    headline: "Two soft landings in a row",
    place: "Britain and the United States, 1960s",
    origin: [
      "Rock players in the 1960s came from the blues and from folk music, where a low seventh is normal. Guitarists also liked major shapes that could slide up and down the neck. A major chord a whole step below home came naturally.",
      "The move from the fourth chord to home is the old Amen cadence. Here it happens twice: the low seventh chord falls to the fourth, and the fourth falls to home. That is why theorists call it a double plagal cadence.",
    ],
    heard: ["The Beatles, “Hey Jude”, ending", "The Rolling Stones, “Sympathy for the Devil”"],
    walk: [
      { at: 0, title: "Home", text: "A plain major chord." },
      { at: 1, title: "Drop below", text: "The major chord a whole step down. It contains the low seventh, so the usual pull is missing." },
      { at: 2, title: "First Amen", text: "Down a fourth. The first soft landing." },
      { at: 3, title: "Second Amen", text: "Down a fourth again, and you are home without any chord having pushed." },
    ],
    formula: "All major chords, all from Mixolydian. Compared with a major key, the fifth chord is gone and the low seventh has taken over its job.",
    variations: [
      { name: "Start in motion", chords: "b7 4 1 1", text: "Put home at the end. Every round now feels like an arrival." },
      { name: "The heroic climb", chords: "b6 b7 1", text: "Borrow two chords from minor and step up into a major home." },
      { name: "The back door", chords: "4:m7 b7:7 1:maj7", text: "The jazz version. The low seventh chord slips home from the side the ear isn't watching." },
    ],
    moves: [
      { name: "Bring back the pull", to: "cadence", scale: "major", home: "1", chords: "1 b7 4 1 | 4 5 1", text: "Raise the seventh and use the fifth chord. The song suddenly sounds as if it is ending." },
      { name: "Is this really home?", to: "cadence", scale: "major", home: "4", chords: "1 b7 4 | b7 1:7 4", text: "Hear the first chord as a fifth and the third chord as home. Fans have argued for decades over which one is right for “Sweet Home Alabama”." },
      { name: "Darken it", to: "minor-rock", scale: "natural-minor", home: "1", chords: "1 b7 4 1 | 1:m b6 b3 b7", text: "The low seventh chord already belongs to the minor key. Let home turn minor as well." },
    ],
    loop: { scale: "mixolydian", chords: [0, 6, 3, 0] },
  },
  {
    id: "dorian-vamp", name: "The Dorian groove", family: "Blues and rock", scale: "dorian", chords: "1:m7 4:7 1:m7 4:7",
    plain: "Two chords swinging back and forth, for as long as you like. Dorian is the name of the scale they come from: minor, with one brighter note.",
    headline: "Two chords and no reason to stop",
    place: "Jazz, Latin music and funk, 1960s",
    origin: [
      "At the end of the 1950s jazz players grew tired of chords changing every bar. They began staying on one or two and letting rhythm and melody do the work. Dorian suited this well, because it is minor without being mournful.",
      "Afro-Cuban music had long built grooves on short repeating patterns. When the two met in Latin rock and funk, this pair of chords became one of the great dance-floor engines.",
    ],
    heard: ["Santana, “Oye Como Va”", "Santana, “Evil Ways”"],
    walk: [
      { at: 0, title: "Minor, but relaxed", text: "A minor chord with a low seventh. It is home, and it has no wish to leave." },
      { at: 1, title: "The bright answer", text: "The fourth chord is major because Dorian has a raised sixth. That one note is the whole flavour." },
      { at: 2, title: "And round again", text: "Neither chord pulls strongly. The groove can go on for as long as people are dancing." },
    ],
    formula: "One note does the work: the third of the second chord is the raised sixth of Dorian. Lower it and the chord turns minor, and so does the mood.",
    variations: [
      { name: "Step up and back", chords: "1:m 2:m b3 2:m", text: "Three neighbouring chords, up and down. Van Morrison's “Moondance” has a verse like this." },
      { name: "Darker answer", chords: "1:m7 4:m7", text: "Lower the sixth and you are in natural minor. Compare the two to hear what Dorian adds." },
      { name: "By way of the seventh", chords: "1:m b7 4 1:m", text: "Three chords, with the low seventh chord on the way. It is common in folk-rock." },
    ],
    moves: [
      { name: "Reveal the hidden key", to: "two-five-one", scale: "major", home: "b7", chords: "1:m7 4:7 1:m7 4:7 | b7:maj7", text: "These were the second and fifth chords of a major key all along. One more fall and it is home." },
      { name: "Shift up a half step", to: "dorian-vamp", scale: "dorian", home: "b2", chords: "1:m7 4:7 | b2:m7 b5:7 b2:m7 b5:7", text: "Slide the whole groove up without warning, as modal jazz does. The surprise wakes everyone up." },
      { name: "Turn it into a song", to: "minor-rock", scale: "natural-minor", home: "1", chords: "1:m7 4:7 | 1:m b6 b3 b7", text: "Lower the sixth and let the chords move. The groove becomes a chorus." },
    ],
    loop: { scale: "dorian", chords: [0, 3, 0, 3] },
  },
  {
    id: "two-five-one", name: "Two, five, one", family: "Jazz", scale: "major", chords: "2:m7 5:7 1:maj7",
    plain: "The most common move in jazz. The name is just counting: the chords built on the second, fifth and first notes of the scale.",
    headline: "The basic sentence of jazz",
    place: "Europe, then American popular song",
    origin: [
      "The pattern is old. Bach used it constantly, because it is the end of the circle of fifths. The songwriters of Broadway and Tin Pan Alley inherited it, and jazz players learned their songs.",
      "In the 1940s bebop musicians made it their main building material. They put it in front of almost any chord they wanted to reach. Learning to improvise in this style still begins with it.",
    ],
    heard: ["“Autumn Leaves”, opening", "“Tune Up”, made famous by Miles Davis"],
    walk: [
      { at: 0, title: "Two: prepare", text: "A minor seventh chord. It is a little unsettled and starts the fall." },
      { at: 1, title: "Five: pull", text: "Two notes stay and two slip down. The third and seventh of this chord form a tritone, the most restless interval there is." },
      { at: 2, title: "One: rest", text: "The seventh drops a half step and becomes the third of home. That small slide is what makes the line sound like jazz." },
    ],
    formula: "The roots fall by fifths. The third and seventh of each chord move by a step or not at all into the next, so pianists can play the whole thing hardly moving a hand.",
    variations: [
      { name: "Tritone swap", chords: "2:m7 b2:7 1:maj7", text: "Replace the fifth chord with the one half an octave away. Both contain the same tritone, and the bass now slides down by half steps." },
      { name: "The back door", chords: "4:m7 b7:7 1:maj7", text: "Borrow the pair from a key three half steps higher and still land at home. It is warmer and less expected." },
      { name: "Sharpen the two", chords: "2:7 5:7 1:maj7", text: "Make the first chord a dominant too. Now both chords pull." },
    ],
    moves: [
      { name: "Down a whole step", to: "two-five-one", scale: "major", home: "b7", chords: "2:m7 5:7 1:maj7 | 1:m7 4:7 b7:maj7", text: "Turn the home chord minor and it becomes the two of a new key. “How High the Moon” travels this way." },
      { name: "To the relative minor", to: "minor-two-five", scale: "harmonic-minor", home: "6", chords: "2:m7 5:7 1:maj7 | 7:m7b5 3:7 6:m", text: "Answer the major phrase with a minor one. “Autumn Leaves” is made of these two halves." },
      { name: "Keep it turning", to: "turnaround", scale: "major", home: "1", chords: "2:m7 5:7 1:maj7 | 6:m7 2:m7 5:7 1:maj7", text: "Add the sixth chord after home and the phrase leads back into itself." },
      { name: "Take the long way", to: "coltrane", scale: "major", home: "1", chords: "2:m7 | b3:7 b6:maj7 7:7 3:maj7 5:7 1:maj7", text: "Leave the two and visit two distant keys before coming home. Coltrane did exactly this to “Tune Up” and called it “Countdown”." },
    ],
    loop: { scale: "major", chords: [1, 4, 0, 0] },
  },
  {
    id: "minor-two-five", name: "Minor two, five, one", family: "Jazz", scale: "harmonic-minor", chords: "2:m7b5 5:7 1:m",
    plain: "The same three steps as “two, five, one”, but the home at the end is a dark, minor one.",
    headline: "The same sentence in a darker voice",
    place: "Europe, then American popular song",
    origin: [
      "Baroque composers ended minor phrases this way, with the chord on the second degree leading to a major chord on the fifth. In minor, the second chord has a lowered fifth of its own, which gives it a shadow from the start.",
      "Jazz calls that chord half-diminished. It became a favourite of ballad writers and later a central colour in bossa nova.",
    ],
    heard: ["“Autumn Leaves”, second phrase", "Kenny Dorham, “Blue Bossa”"],
    walk: [
      { at: 0, title: "Two: a shadow", text: "A half-diminished chord. Its lowered fifth is the low sixth of the minor key." },
      { at: 1, title: "Five: the sharp pull", text: "A major chord with a seventh. The raised seventh of harmonic minor appears and points at home." },
      { at: 2, title: "One: minor rest", text: "The fall is complete, but the landing is dark." },
    ],
    formula: "All three chords come from harmonic minor. The raised seventh is needed for the middle chord only.",
    variations: [
      { name: "From the sixth", chords: "b6:7 5:7 1:m", text: "Slide down into the fifth chord by a half step. It is a favourite ending for minor blues." },
      { name: "Tritone swap", chords: "2:m7b5 b2:7 1:m", text: "The bass steps down by half steps all the way home." },
      { name: "Surprise in major", chords: "2:m7b5 5:7 1:maj7", text: "Prepare for minor and land in major. Cole Porter was very fond of it." },
    ],
    moves: [
      { name: "To the relative major", to: "two-five-one", scale: "major", home: "b3", chords: "2:m7b5 5:7 1:m | 4:m7 b7:7 b3:maj7", text: "The minor chord on the fourth is the two of the relative major. One more phrase and you are there." },
      { name: "Up a fourth", to: "minor-two-five", scale: "harmonic-minor", home: "4", chords: "2:m7b5 5:7 1:m | 5:m7b5 1:7 4:m", text: "Give the home chord a major third and a seventh and it turns into a new five. Many bridges start this way." },
      { name: "Step onto the staircase", to: "andalusian", scale: "natural-minor", home: "1", chords: "2:m7b5 5:7 | 1:m b7 b6 5", text: "Once you are home, walk down the four steps. Both progressions end on the same fifth chord, so they join up well." },
    ],
    loop: { scale: "harmonic-minor", chords: [1, 4, 0, 0] },
  },
  {
    id: "turnaround", name: "The turnaround", family: "Jazz", scale: "major", chords: "1:maj7 6:m7 2:m7 5:7",
    plain: "A short run of chords at the end of a tune. It turns you around and sends you back to the beginning.",
    headline: "How to get back to the start in style",
    place: "New York, 1920s and 1930s",
    origin: [
      "A song that ends on its home chord two bars early leaves a hole. Players filled it with chords that lead back to the top, and that filler became known as the turnaround.",
      "George Gershwin began “I Got Rhythm” with the same chords in 1930. Jazz musicians liked improvising on it so much that they wrote hundreds of new tunes over its harmony. They still call that form rhythm changes.",
    ],
    heard: ["George Gershwin, “I Got Rhythm”", "Rodgers and Hart, “Blue Moon”"],
    walk: [
      { at: 0, title: "Touch home", text: "Only briefly. There is work to do." },
      { at: 1, title: "Slip aside", text: "The sixth chord shares three of its four notes with home. The harmony has moved but the ear hardly notices." },
      { at: 2, title: "Start the fall", text: "Now the roots fall by fifths: sixth, second, fifth." },
      { at: 3, title: "Launch", text: "The fifth chord throws you back to the start." },
    ],
    formula: "Home, plus the last three links of the circle of fifths. Every chord can be swapped for a relative, so players rarely repeat it exactly.",
    variations: [
      { name: "Stronger second chord", chords: "1:maj7 6:7 2:m7 5:7", text: "Make the sixth chord a dominant. It now pulls into the second." },
      { name: "Climbing bass", chords: "1 #1:dim7 2:m7 5:7", text: "A diminished chord fills the gap, and the bass walks up by half steps." },
      { name: "Start from the third", chords: "3:m7 6:7 2:m7 5:7", text: "Avoid home altogether. The phrase keeps moving with nowhere to sit down." },
      { name: "Tadd Dameron's version", chords: "1:maj7 b3:7 b6:maj7 b2:7", text: "Nearly every chord is swapped for a distant one, and it still leads home. It comes from his tune “Lady Bird”." },
    ],
    moves: [
      { name: "To the bridge, up a fourth", to: "two-five-one", scale: "major", home: "4", chords: "1:maj7 6:m7 2:m7 5:7 | 5:m7 1:7 4:maj7", text: "Turn the fifth chord minor and it becomes the two of the key a fourth up. A great many bridges begin like this." },
      { name: "Simplify to doo-wop", to: "fifties", scale: "major", home: "1", chords: "1:maj7 6:m7 2:m7 5:7 | 1 6:m 4 5", text: "Drop the sevenths and swap the second chord for the fourth. Twenty years pass in four bars." },
      { name: "Into the blues", to: "twelve-bar", scale: "major", home: "1", chords: "1:maj7 6:m7 2:m7 5:7 | 1:7 1:7 4:7 1:7", text: "Lower the seventh of the home chord. The polish comes off and the blues comes in." },
    ],
    loop: { scale: "major", chords: [0, 5, 1, 4] },
  },
  {
    id: "coltrane", name: "Coltrane changes", family: "Jazz", scale: "major", chords: "1:maj7 b3:7 b6:maj7 7:7 3:maj7 5:7 1:maj7",
    plain: "A fast ride through three different homes, made famous by the saxophonist John Coltrane. “Changes” is what jazz players call chords. This is the hardest one here.",
    headline: "Three homes, evenly spaced",
    place: "New York, 1959",
    origin: [
      "John Coltrane wondered what would happen if home moved in equal steps. Cut the octave in three and you get three keys, each four half steps from the next. No key is the centre, and each is as far from the others as it can be on that triangle.",
      "He recorded “Giant Steps” in 1959, with the chords flying past at great speed. Earlier songs had hinted at the idea, among them the middle of “Have You Met Miss Jones?”. The tune is still a test piece for jazz players.",
    ],
    heard: ["John Coltrane, “Giant Steps”", "“Have You Met Miss Jones?”, bridge, a related idea"],
    walk: [
      { at: 0, title: "First home", text: "Rest here for a moment. It won't last." },
      { at: 1, title: "Second home", text: "A dominant from nowhere, then its resolution. You are now four half steps below where you began." },
      { at: 3, title: "Third home", text: "The same move again: a dominant, then its resolution, another four half steps down." },
      { at: 5, title: "Back to the first", text: "One more time and the triangle closes. Three keys, three small cadences." },
    ],
    formula: "Three home chords a major third apart, each prepared by its own fifth. The roots go up three half steps, then down seven, over and over.",
    variations: [
      { name: "Only the three homes", chords: "1 b6 3 1", text: "Take away the dominants. You hear the triangle bare, and film composers like it that way." },
      { name: "Countdown", chords: "2:m7 b3:7 b6:maj7 7:7 3:maj7 5:7 1:maj7", text: "Start from the two chord. It begins and ends like a normal two, five, one, with an adventure in the middle." },
      { name: "Upwards", chords: "1:maj7 7:7 3:maj7 b3:7 b6:maj7 5:7 1:maj7", text: "The same three homes in the other direction." },
    ],
    moves: [
      { name: "Stay in the second home", to: "two-five-one", scale: "major", home: "b6", chords: "1:maj7 b3:7 b6:maj7 | b7:m7 b3:7 b6:maj7", text: "Get off at the first stop and confirm it with a full two, five, one." },
      { name: "Stay in the third home", to: "two-five-one", scale: "major", home: "3", chords: "1:maj7 b3:7 b6:maj7 7:7 3:maj7 | #4:m7 7:7 3:maj7", text: "Or ride to the next stop. Any of the three can turn into the key of what follows." },
      { name: "Take the direct route", to: "two-five-one", scale: "major", home: "1", chords: "1:maj7 b3:7 b6:maj7 | 2:m7 5:7 1:maj7", text: "Cut the journey short. A plain two, five, one after a distant key sounds like stepping back into daylight." },
    ],
  },
];

export const progressionById = (id: string) => PROGRESSIONS.find((p) => p.id === id) ?? PROGRESSIONS[0];
/** The progression with a name of its own that a loop turns out to be, if there is one. */
export const nameOfLoop = (scale: string, loop: number[]) => PROGRESSIONS.find((p) => p.loop?.scale === scale && p.loop.chords.join() === loop.join());
/** The group that suits a scale best. */
export const groupFor = (scale: string) => (PROGRESSIONS.find((p) => p.scale === scale) ?? PROGRESSIONS[0]).family;
