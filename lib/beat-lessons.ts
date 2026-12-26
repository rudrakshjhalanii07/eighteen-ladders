import type { Meter, Pattern } from "./drums";

/** A stage adds to the one before it, so the last stage is the beat itself. */
type Stage = { title: string; text: string; add: Pattern };
/** Changes to the beat. An empty string takes a drum out. */
type Variation = { name: string; text: string; change: Pattern; meter?: Meter; swing?: number };
type Move = { name: string; to: string; text: string; /** The tempo carries over instead of changing to that of the new beat. */ same?: boolean };
export type BeatLesson = { headline: string; place: string; origin: string[]; heard: string[]; build: Stage[]; variations: Variation[]; moves: Move[]; /** What to practise, and what usually goes wrong. */ tip: string };

const EIGHTHS = "x.x.x.x.x.x.x.x.";
const SIXTEENTHS = "xxxxxxxxxxxxxxxx";
const BACK = "....x.......x...";
const QUARTERS = "x...x...x...x...";
const NONE = "";

export const BEAT_LESSONS: Record<string, BeatLesson> = {
  rock: {
    headline: "Boom, crack, and a steady hand",
    place: "New Orleans and Los Angeles, around 1950",
    origin: [
      "Early jazz and blues drummers leaned on beats two and four now and then, often only in the last chorus. Earl Palmer, a drummer from New Orleans, played that accent all the way through Fats Domino’s “The Fat Man”, recorded in 1949. It became known as the backbeat.",
      "At first the cymbal still swung. As pianists such as Little Richard hammered out even notes, drummers evened out their right hand to match. A straight hi-hat over a backbeat is what we now call a rock beat.",
    ],
    heard: ["Michael Jackson, “Billie Jean”", "AC/DC, “Back in Black”"],
    build: [
      { title: "Count to four", text: "The hi-hat plays on every beat. This is the pulse you would tap your foot to.", add: { hat: QUARTERS } },
      { title: "Cut each beat in half", text: "Say “one and two and”. The hi-hat now plays on the ands too, which gives the beat its flow.", add: { hat: EIGHTHS } },
      { title: "Answer on two and four", text: "The snare is the backbeat, the place where a crowd claps.", add: { snare: BACK } },
      { title: "Put the floor in", text: "The kick takes one and three, the beats the snare left empty. Low and high now take turns.", add: { kick: "x.......x......." } },
      { title: "Push off", text: "One more kick, just after three. It leads into the snare and stops the beat from marching.", add: { kick: "x.......x.x....." } },
    ],
    variations: [
      { name: "Four on the floor", text: "The kick plays every beat. Heavier and simpler, and close to disco.", change: { kick: QUARTERS } },
      { name: "Eighth-note push", text: "A kick on the and of two. It pulls the ear towards the middle of the bar.", change: { kick: "x.....x.x......." } },
      { name: "On the ride", text: "The same beat with the right hand on the ride. Drummers switch like this to lift a chorus.", change: { hat: NONE, ride: EIGHTHS } },
    ],
    moves: [
      { name: "Drop to half-time", same: true, to: "half-time", text: "Keep the hi-hat exactly as it is and move the snare from two and four to three. Nothing speeds up or slows down, yet the song seems twice as heavy." },
      { name: "Open up into disco", same: true, to: "disco", text: "Fill in the kick on two and four, then lift the hi-hat in every gap. The backbeat stays where it was, so dancers never lose their place." },
      { name: "Lean into the shuffle", same: true, to: "shuffle", text: "Delay every second hi-hat until the beat divides in three. The kick and snare stay where they are, and the straight beat starts to limp." },
    ],
    tip: "Kick and hi-hat on beat one should sound like one drum. If you hear two, slow down until they join.",
  },
  motown: {
    headline: "The snare that never sits down",
    place: "Detroit, 1960s",
    origin: [
      "Motown recorded its hits in a small basement studio with a house band called the Funk Brothers. Benny Benjamin, Uriel Jones and Richard “Pistol” Allen shared the drum chair.",
      "Many of these songs had to jump out of a car radio. A snare on all four beats did that: it drove like a tambourine and left the kick free to dance with James Jamerson’s bass.",
    ],
    heard: ["Stevie Wonder, “Uptight (Everything’s Alright)”", "Four Tops, “I Can’t Help Myself (Sugar Pie, Honey Bunch)”"],
    build: [
      { title: "A steady hand", text: "Eighth notes on the hi-hat, as in rock.", add: { hat: EIGHTHS } },
      { title: "The backbeat", text: "Start with the snare on two and four, where rock would leave it.", add: { snare: BACK } },
      { title: "All four", text: "Now fill in one and three. The answer comes on every beat, so there is no question left.", add: { snare: QUARTERS } },
      { title: "A kick that wanders", text: "With the snare holding the time, the kick can leave it. Here it jumps in just before three.", add: { kick: "x.....x.x......." } },
    ],
    variations: [
      { name: "Snare build", text: "Leave out the kick. Producers still use a bare four-beat snare to wind up a chorus.", change: { kick: NONE } },
      { name: "Tambourine sixteenths", text: "The hi-hat doubles up, like the tambourine on so many Motown records.", change: { hat: SIXTEENTHS } },
      { name: "Call and answer", text: "Two extra kicks before one. The end of the bar now runs back into its beginning.", change: { kick: "x.....x.x.....xx" } },
    ],
    moves: [
      { name: "Relax into rock", same: true, to: "rock", text: "Take the snare off one and three. The same tempo suddenly has air in it, which is a good way into a verse." },
      { name: "Turn it upside down", same: true, to: "disco", text: "Swap the jobs: the kick takes all four beats and the snare goes back to two and four. Dance music in Philadelphia made this switch in the early 1970s." },
    ],
    tip: "Keep the four snare hits equally loud. The second and fourth will try to be stronger.",
  },
  "half-time": {
    headline: "Same hands, half the speed",
    place: "A trick with no single inventor",
    origin: [
      "We judge the speed of music by the snare, not by the fastest notes. When the backbeat comes once a bar instead of twice, the ear decides that everything has slowed down.",
      "Rock bands use it to make a last chorus feel huge. Metal and hardcore call it a breakdown. Dubstep and trap live in it: their tempo is counted at about 140, but you nod your head at 70.",
    ],
    heard: ["Breakdowns in metal and hardcore", "Most dubstep and trap"],
    build: [
      { title: "Keep the hands going", text: "Eighth notes, at the full tempo. They must not slow down.", add: { hat: EIGHTHS } },
      { title: "One snare, on three", text: "A bar of rock has two backbeats. Here there is one, exactly halfway.", add: { snare: "........x......." } },
      { title: "A kick on one", text: "Now the bar has two landmarks, eight steps apart.", add: { kick: "x..............." } },
      { title: "Lead into the snare", text: "A second kick just before three. In so much space, one small note is a big event.", add: { kick: "x.....x........." } },
    ],
    variations: [
      { name: "Late answer", text: "The extra kick comes after the snare instead of before it.", change: { kick: "x.........x....." } },
      { name: "Crash on every beat", text: "The breakdown: the right hand washes on the crash while the rest stays the same.", change: { hat: NONE, crash: QUARTERS } },
      { name: "With ghost notes", text: "Light taps between the hits remind the ear of the real tempo.", change: { snare: "...g..g.X..g..g." } },
    ],
    moves: [
      { name: "Kick back to full time", same: true, to: "rock", text: "Bring the snare back to two and four. The speed never changed, but it feels as if the band has put its foot down." },
      { name: "Split the hi-hats", same: true, to: "trap", text: "The skeleton is already trap. Add rolls to the hi-hat and swap the kick for one that rings like a bass." },
      { name: "Double the snare", same: true, to: "punk", text: "From one snare in the bar to four. This is the most dramatic change of gear on a drum kit." },
    ],
    tip: "Count all four beats out loud. Players rush half-time because the gaps feel too long.",
  },
  punk: {
    headline: "An old dance at a new speed",
    place: "California, around 1980",
    origin: [
      "Low, high, low, high: this is the oom-pah of the polka, a dance that swept Europe in the 1840s. Country bands and marching bands kept the pattern alive.",
      "In the late 1970s and early 1980s, hardcore punk bands played it as fast as they could. In Britain the band Discharge moved one kick and gave its first letter to a relative of it, the D-beat.",
    ],
    heard: ["Bad Religion and NOFX, on most of their fast songs", "Discharge, “Hear Nothing See Nothing Say Nothing”, for the D-beat"],
    build: [
      { title: "Four kicks", text: "One on every beat, fast.", add: { kick: QUARTERS } },
      { title: "A snare in every gap", text: "The snare lands on each and. Kick and snare now swap every half beat.", add: { snare: "..x...x...x...x." } },
      { title: "Ride with the kick", text: "At this speed the right hand plays once a beat, together with the kick.", add: { hat: QUARTERS } },
    ],
    variations: [
      { name: "D-beat", text: "The snare returns to two and four, and the kick stumbles around it: boom, tap, ba-boom, tap.", change: { hat: EIGHTHS, snare: BACK, kick: "x.....x...x....." } },
      { name: "On the crash", text: "Swap the hi-hat for the crash and every beat explodes. Good for eight bars, exhausting for more.", change: { hat: NONE, crash: QUARTERS } },
      { name: "Train beat", text: "Slow it down, play every step on the snare and accent the ands. This is the country version, chugging like a locomotive.", change: { hat: NONE, snare: "ggXgggXgggXgggXg" } },
    ],
    moves: [
      { name: "Crash into half-time", same: true, to: "half-time", text: "Four snares become one. The crowd stops running and starts to jump." },
      { name: "Straighten into rock", same: true, to: "rock", text: "Move the snare from the ands to two and four. The hands calm down while the tempo stays high." },
    ],
    tip: "Start at half the tempo. Speed comes from staying loose, and a tense arm slows down after a minute.",
  },
  disco: {
    headline: "One boom for every step you take",
    place: "Philadelphia, 1973",
    origin: [
      "Earl Young, drummer of the studio band MFSB, wanted “The Love I Lost” by Harold Melvin and the Blue Notes to move differently. He put the kick on all four beats and lifted the hi-hat between them. It is often named as the first disco beat.",
      "A steady kick lets a DJ blend one record into the next. In Chicago in the early 1980s, producers handed the same pattern to drum machines and called the result house.",
    ],
    heard: ["Gloria Gaynor, “I Will Survive”", "Chic, “Good Times”"],
    build: [
      { title: "Four on the floor", text: "The kick plays every beat, without exception.", add: { kick: QUARTERS } },
      { title: "Keep the backbeat", text: "The snare joins the kick on two and four.", add: { snare: BACK } },
      { title: "Hiss in the gaps", text: "The open hi-hat sounds exactly halfway between two kicks. This is the step that makes people dance.", add: { open: "..x...x...x...x." } },
      { title: "Close it on the beat", text: "The foot shuts the hi-hat as the kick lands, so each hiss is cut off cleanly.", add: { hat: QUARTERS } },
    ],
    variations: [
      { name: "House", text: "Drop the closed hi-hat. The kick and the off-beat hiss are enough to fill a club.", change: { hat: NONE } },
      { name: "Sixteenth disco", text: "Both hands on the hi-hat: closed, closed, open, closed.", change: { hat: "xx.xxx.xxx.xxx.x" } },
      { name: "Techno", text: "Without the snare, only pulse and off-beat are left.", change: { hat: NONE, snare: NONE } },
    ],
    moves: [
      { name: "Break the kick", to: "funk", text: "Take the kick off two and four and scatter it between the beats. The floor drops away and the groove moves into the gaps." },
      { name: "Add three against four", same: true, to: "dembow", text: "Leave the kick alone and let the snare count three, three, two over it. A house beat becomes reggaeton." },
      { name: "Back to rock", same: true, to: "rock", text: "Close the hi-hat and take away two kicks. What is left has been there all along." },
    ],
    tip: "The open hi-hat should stop exactly on the beat. Listen for the silence as much as the hiss.",
  },
  dnb: {
    headline: "Six seconds that became a genre",
    place: "Washington, D.C., 1969, then London, early 1990s",
    origin: [
      "On the B-side “Amen, Brother” by The Winstons, the band drops out and Gregory Coleman plays four bars of drums alone. It lasts about six seconds.",
      "With samplers, producers in London cut the break up and played it far faster than any drummer would. That became jungle, and then drum and bass. The beat here is its simplest form, often called the two-step.",
    ],
    heard: ["The Winstons, “Amen, Brother”", "Roni Size and Reprazent, “Brown Paper Bag”"],
    build: [
      { title: "Fast eighths", text: "The hi-hat runs at more than five notes a second.", add: { hat: EIGHTHS } },
      { title: "An ordinary backbeat", text: "Two and four, as in rock. It is the anchor for everything else.", add: { snare: BACK } },
      { title: "Kick on one", text: "One low note to start the bar.", add: { kick: "x..............." } },
      { title: "The late kick", text: "Rock would put the second kick on three. Here it waits another half beat and falls into the last snare.", add: { kick: "x.........x....." } },
    ],
    variations: [
      { name: "The Amen break", text: "The first bar of the original. Ghosted snares tumble around the backbeat. Slow it down to hear them.", change: { hat: NONE, ride: EIGHTHS, snare: "....X..g.g..X..g", kick: "x.x.......xx...." } },
      { name: "Rolling", text: "Quiet snares between the main ones make the beat roll instead of step.", change: { snare: "....X..g.g..X.g." } },
      { name: "Halftime", text: "One snare in the bar at the same tempo. A slower, heavier branch of the family.", change: { snare: "........x.......", kick: "x..x............" } },
    ],
    moves: [
      { name: "Slow it to funk", to: "funk", text: "Most of these breaks were funk to begin with. At a hundred beats a minute the ghost notes come out of hiding." },
      { name: "Land on rock", same: true, to: "rock", text: "Bring the late kick forward to three. The beat stops leaning and stands still." },
    ],
    tip: "Learn it below 100 first. Fast is only slow with nothing extra in it.",
  },
  shuffle: {
    headline: "A long step and a short one",
    place: "The American South, early 1900s",
    origin: [
      "To shuffle is to drag your feet. The rhythm copies that walk, and it was in the left hand of boogie-woogie pianists before it reached the drums.",
      "Divide a beat in three, play the first and third parts, and leave out the middle. Chicago blues, Texas blues and early rock and roll are all built on that missing note.",
    ],
    heard: ["Stevie Ray Vaughan, “Pride and Joy”", "Toto, “Rosanna”, for the half-time shuffle"],
    build: [
      { title: "Divide by three", text: "Three even notes in every beat: one-and-a, two-and-a.", add: { hat: "xxxxxxxxxxxx" } },
      { title: "Lose the middle", text: "Take out the second of each three. The limp appears at once.", add: { hat: "x.xx.xx.xx.x" } },
      { title: "The backbeat", text: "Two and four, exactly as in rock.", add: { snare: "...x.....x.." } },
      { title: "One and three", text: "The kick fills the other two beats.", add: { kick: "x.....x....." } },
    ],
    variations: [
      { name: "Texas shuffle", text: "The left hand shuffles too, as quietly as it can, with the backbeat on top.", change: { snare: "g.gX.gg.gX.g", kick: "x..x..x..x.." } },
      { name: "Half-time shuffle", text: "The backbeat moves to three and ghost notes fill the empty middles. Bernard Purdie made it famous.", change: { snare: ".g..g.Xg..g.", kick: "x....x......" } },
      { name: "Flat tyre", text: "Leave out the hi-hat on the beat and only the short notes are left.", change: { hat: "..x..x..x..x" } },
    ],
    moves: [
      { name: "Put the middle back", to: "slow-blues", text: "Play all three notes of every beat and slow down. The walk turns into a sway." },
      { name: "Lighten it to swing", same: true, to: "swing", text: "Move to the ride cymbal, drop the long-short on one and three, and play the kick so softly that it is only felt." },
      { name: "Iron it flat", same: true, to: "rock", text: "Move the short note to the exact middle of the beat. This is the change that turned rhythm and blues into rock." },
    ],
    tip: "Think of the short note as belonging to the next beat, not to the one before it.",
  },
  "slow-blues": {
    headline: "Twelve small notes in four slow beats",
    place: "Gospel churches and 1950s dance halls",
    origin: [
      "At a slow tempo four beats leave a lot of silence. Gospel pianists filled it with repeated triplets, three to a beat, and the drums followed.",
      "Written down, the bar holds twelve eighth notes, so the count is called twelve-eight. Doo-wop and soul ballads used it whenever a singer needed time.",
    ],
    heard: ["Fats Domino, “Blueberry Hill”", "Otis Redding, “I’ve Been Loving You Too Long”"],
    build: [
      { title: "All twelve", text: "Three even notes for each beat, with the first a touch stronger.", add: { hat: "xxxxxxxxxxxx" } },
      { title: "The backbeat", text: "Two and four. At this speed each one is an event.", add: { snare: "...x.....x.." } },
      { title: "The kick", text: "One and three.", add: { kick: "x.....x....." } },
      { title: "A step up", text: "One more kick just before three, like a foot finding the stair.", add: { kick: "x....xx....." } },
    ],
    variations: [
      { name: "Soul ballad", text: "Swap the snare for the rim. The same beat, played late at night.", change: { snare: NONE, rim: "...x.....x.." } },
      { name: "Full steps", text: "The kick steps into every beat it plays, which gives the bar more drive.", change: { kick: "x....xx....x" } },
      { name: "On the ride", text: "For the guitar solo.", change: { hat: NONE, ride: "xxxxxxxxxxxx" } },
    ],
    moves: [
      { name: "Take out the middle", to: "shuffle", text: "Drop the second note of every three and pick up the pace. The ballad starts to walk." },
      { name: "Three beats instead of four", to: "waltz", text: "Threes inside the beat become threes made of beats. Listen for the bar getting shorter." },
    ],
    tip: "Let the tempo be slow. Count all twelve notes in your head and the beats will not rush.",
  },
  swing: {
    headline: "Time moves up to the cymbal",
    place: "Kansas City and New York, 1930s and 1940s",
    origin: [
      "Early jazz drummers kept time on the bass drum. With Count Basie’s band in the 1930s, Jo Jones moved it to the hi-hat, and the whole orchestra seemed to get lighter.",
      "A few years later Kenny Clarke moved it again, to the ride. That freed the snare and the kick to talk back to the soloist, and modern jazz drumming began.",
    ],
    heard: ["Count Basie, “One O’Clock Jump”", "Miles Davis, “So What”"],
    build: [
      { title: "Four on the ride", text: "Plain beats. The cymbal rings from one to the next.", add: { ride: "x..x..x..x.." } },
      { title: "Skip into one and three", text: "Add the last third of beats two and four. Say “ding, ding-a-ding, ding-a”.", add: { ride: "x..x.xx..x.x" } },
      { title: "Close the hi-hat", text: "The left foot snaps on two and four. It is a backbeat, only softer.", add: { pedal: "...x.....x.." } },
      { title: "Feather the kick", text: "All four beats, so quietly that the audience feels them without hearing them.", add: { kick: "g..g..g..g.." } },
    ],
    variations: [
      { name: "Comping", text: "The left hand drops comments on the snare, wherever the soloist leaves room.", change: { snare: "..g..x...g.." } },
      { name: "Riding the hi-hat", text: "The older sound of the big bands.", change: { ride: NONE, pedal: NONE, hat: "x....xx....x", open: "...x.....x.." } },
      { name: "Bomb", text: "One loud kick where nobody expects it. Players in the 1940s called this dropping a bomb.", change: { kick: "g..g..g..g.X" } },
    ],
    moves: [
      { name: "Dig into the shuffle", same: true, to: "shuffle", text: "Play long-short on every beat instead of every second one, and put the backbeat on the snare. Jazz becomes blues." },
      { name: "Straighten to bossa nova", to: "bossa", text: "Divide the beat evenly and move the left hand to the rim. Jazz bands in the 1960s made this change halfway through a song." },
    ],
    tip: "Lead with the ride. If you had to drop everything else, the cymbal alone should still swing.",
  },
  funk: {
    headline: "Everything on the one, and in the cracks",
    place: "Cincinnati and Georgia, late 1960s",
    origin: [
      "James Brown asked his band to stress the first beat of the bar, “the one”, instead of the backbeat. That gave his drummers, Clyde Stubblefield and Jabo Starks, room to break up the rest.",
      "They divided the bar into sixteen and hid light taps between the loud hits. “Funky Drummer”, from 1970, was later sampled on hundreds of hip-hop records.",
    ],
    heard: ["James Brown, “Cold Sweat”", "James Brown, “Funky Drummer”"],
    build: [
      { title: "Cut the bar into sixteen", text: "Say “one-e-and-a”. The hi-hat plays every part.", add: { hat: SIXTEENTHS } },
      { title: "Keep the backbeat", text: "Loud and clear on two and four. Everything else will lean on it.", add: { snare: "....X.......X..." } },
      { title: "Hit the one, twice", text: "The kick lands on one and again half a beat later.", add: { kick: "x.x............." } },
      { title: "Then avoid the beat", text: "Two more kicks, both between the beats. Now the ear has to lean forward.", add: { kick: "x.x.......x..x.." } },
      { title: "Add the ghosts", text: "Barely touch the snare in the gaps. You will miss them more than you hear them.", add: { snare: "....X..g.g..X..g" } },
    ],
    variations: [
      { name: "Open up", text: "Two lifted hi-hats hiss just before the next beat. This is close to the famous breaks.", change: { hat: "xxxxxxx.xxxxx.xx", open: ".......x.....x.." } },
      { name: "Linear", text: "No two drums ever sound together. Each step belongs to one of them.", change: { hat: ".x.x.xx.x..x.xx.", snare: "....X..g....X..g", kick: "x.x......xx....." } },
      { name: "Displaced", text: "The second backbeat arrives half a beat early. The floor tilts, then settles on the next one.", change: { snare: "....X..g.gX....g", kick: "x.x.....x....x.." } },
    ],
    moves: [
      { name: "Lay it back", to: "boom-bap", text: "Slow down, thin out the hi-hat and let the small notes arrive late. This is how samplers turned funk into hip-hop." },
      { name: "Speed it up", to: "dnb", text: "The same drums, nearly twice as fast. The ghost notes blur and the backbeat becomes the thing you hold on to." },
      { name: "Smooth it into disco", to: "disco", text: "Give the kick all four beats. The syncopation moves out of the drums and into the bass guitar." },
    ],
    tip: "Make the ghost notes quieter than you think they should be. The gap between loud and soft is the groove.",
  },
  "boom-bap": {
    headline: "Named after the sound it makes",
    place: "New York, late 1980s",
    origin: [
      "Producers sampled single drum hits from funk and jazz records and tapped out new beats on machines such as the E-mu SP-1200 and the Akai MPC60. Boom is the kick, bap is the snare.",
      "The machines had a setting called swing, designed by Roger Linn, that delays every second small note. A little of it made a programmed beat sound like a person leaning back.",
    ],
    heard: ["Pete Rock and CL Smooth, “They Reminisce Over You (T.R.O.Y.)”", "Gang Starr, “Mass Appeal”"],
    build: [
      { title: "Lazy eighths", text: "A plain hi-hat, slower than rock.", add: { hat: EIGHTHS } },
      { title: "Bap", text: "Two and four. Hard, dry and always on time.", add: { snare: BACK } },
      { title: "Boom", text: "Kick on one, and again half a beat after three.", add: { kick: "x.........x....." } },
      { title: "The late one", text: "A kick on the last step of beat two. Swing pushes it even later, almost into three, and that is the nod.", add: { kick: "x......x..x....." } },
    ],
    variations: [
      { name: "No swing", text: "The same notes, exactly on the grid. Compare the two and you will hear what swing does.", change: {}, swing: 0.5 },
      { name: "Drunk", text: "Much more swing. Slum Village and J Dilla made records that seem about to fall over.", change: { kick: "x..x...x..x....." }, swing: 0.64 },
      { name: "Dusty ghosts", text: "Sampled breaks came with quiet notes still inside them.", change: { snare: "....X..g.g..X..." } },
    ],
    moves: [
      { name: "Cut it in half", to: "trap", text: "One snare instead of two, a kick that rings on, and rolling hi-hats. This is hip-hop’s move from New York to Atlanta." },
      { name: "Wake up the funk", to: "funk", text: "Fill in the hi-hat and bring back the ghost notes, and you are playing the record that was sampled." },
    ],
    tip: "Place the snare exactly on the beat and let only the small notes drag. If everything is late, it is just slow.",
  },
  trap: {
    headline: "The hi-hat becomes the lead singer",
    place: "Atlanta, early 2000s",
    origin: [
      "The Roland TR-808 of 1980 sounded little like real drums and sold poorly. Used ones were cheap, and young producers loved the long, deep kick.",
      "In Atlanta, producers tuned that kick to play the bass line and programmed hi-hats that split into two, three or more. The slow snare left them plenty of room.",
    ],
    heard: ["Waka Flocka Flame, “Hard in da Paint”", "Migos, “Bad and Boujee”"],
    build: [
      { title: "Half-time snare", text: "One hit, on three. At 140 beats a minute it feels like 70.", add: { snare: "........x......." } },
      { title: "Deep kick", text: "A few long notes, off the beat after the first. They work as the bass line too.", add: { kick: "x.....x...x....." } },
      { title: "Plain hi-hats", text: "Even eighths, to set up what comes next.", add: { hat: EIGHTHS } },
      { title: "Split them", text: "One step breaks in two and another in three. The rolls work because everything around them is regular.", add: { hat: "x.x.x.d.x.x.x.t." } },
    ],
    variations: [
      { name: "Triplet hats", text: "Three rolls in a row, the rhythm many rappers follow with their voices.", change: { hat: "x.x.t.t.t.x.x.x." } },
      { name: "Drill", text: "Hi-hats in threes, and the second snare comes late. Chicago started it, and London and Brooklyn changed it.", change: { hat: "x..x..x.x..x..x.", snare: "........x.....x.", kick: "x..x......x....." } },
      { name: "Bare", text: "Kick and snare alone, for the first lines of a verse.", change: { hat: NONE } },
    ],
    moves: [
      { name: "Two snares again", to: "boom-bap", text: "Split the one snare into two and let the hi-hats settle. The head nods twice as often." },
      { name: "Hand it to a drummer", same: true, to: "half-time", text: "Without the rolls this is a half-time rock beat. The two styles share a skeleton." },
    ],
    tip: "One tap on the hi-hat pad counts for a whole roll here. Listen to where a roll starts, not to how many notes it has.",
  },
  "one-drop": {
    headline: "The beat with a hole in it",
    place: "Kingston, Jamaica, around 1970",
    origin: [
      "Rock starts every bar with a kick. Reggae drummers took it away, so the one is dropped and all the weight lands in the middle of the bar.",
      "Carlton Barrett of the Wailers made it known around the world. The guitar chops on the off-beat and the bass fills the hole, so the drums don’t have to.",
    ],
    heard: ["Bob Marley and the Wailers, “One Drop”", "A great deal of 1970s roots reggae"],
    build: [
      { title: "A skipping hi-hat", text: "Beats and a few ands. The gaps are part of it.", add: { hat: "x...x.x.x...x.x." } },
      { title: "The drop", text: "The kick plays once, on three. Notice how empty beat one feels.", add: { kick: "........x......." } },
      { title: "Rim on top", text: "The stick knocks on the rim at the same moment. Low and high together, instead of taking turns.", add: { rim: "........x......." } },
    ],
    variations: [
      { name: "Rockers", text: "The kick returns on one. Tougher, and a favourite of Sly Dunbar in the later 1970s.", change: { kick: "x.......x......." } },
      { name: "Steppers", text: "A kick on every beat, marching. You can hear it on “Exodus”.", change: { kick: QUARTERS } },
      { name: "Lifted hat", text: "One open hi-hat at the end of the bar leans over the hole.", change: { hat: "x...x.x.x...x...", open: "..............x." } },
    ],
    moves: [
      { name: "Fill the hole", same: true, to: "half-time", text: "Put a kick back on one and swap the rim for the snare. The drop becomes a rock half-time." },
      { name: "Speed the drop up", to: "dembow", text: "Reggaeton grew out of Jamaican dancehall. The kick comes back on every beat and the snare starts counting in threes." },
    ],
    tip: "Do nothing on beat one, on purpose. The urge to fill it is what you are learning to resist.",
  },
  dembow: {
    headline: "Three, three, two",
    place: "Kingston, Panama City and San Juan, 1990s",
    origin: [
      "The name comes from “Dem Bow”, a 1990 dancehall song by Shabba Ranks. Its rhythm track travelled through Panama and New York to Puerto Rico, where it became the engine of reggaeton.",
      "The pattern is much older. Counting three, three, two over an even beat is found in the Cuban habanera and in the African traditions that shaped it.",
    ],
    heard: ["Daddy Yankee, “Gasolina”", "Luis Fonsi, “Despacito”"],
    build: [
      { title: "Walk", text: "The kick plays every beat, like house.", add: { kick: QUARTERS } },
      { title: "Count in threes", text: "The first snare comes three steps after the kick, and the next three steps after that. Two steps are left over: three, three, two.", add: { snare: "...x..x........." } },
      { title: "Say it again", text: "The same figure fills the second half of the bar.", add: { snare: "...x..x....x..x." } },
      { title: "Hats in the gaps", text: "Light off-beats tie the two together.", add: { hat: "..x...x...x...x." } },
    ],
    variations: [
      { name: "Bare bones", text: "Kick and snare only. Hum a tune over it and it still sounds like reggaeton.", change: { hat: NONE } },
      { name: "Habanera", text: "The older form. The low drum plays the long and the short, and the rim answers.", change: { hat: NONE, snare: NONE, kick: "x..x..x.x..x..x.", rim: "....x.......x..." } },
      { name: "With a roll", text: "A quick double at the end of the bar turns it over.", change: { snare: "...x..x....x..d." } },
    ],
    moves: [
      { name: "Level the snare", to: "disco", text: "Move the snares to two and four. The hips stop and the feet take over." },
      { name: "Loosen the kick", same: true, to: "samba", text: "Both beats play threes against an even walk. In samba the kick itself starts to bounce." },
    ],
    tip: "Tap the kick with your foot and only the snare with your hand until the threes stop feeling strange.",
  },
  bossa: {
    headline: "Samba, whispered in a small apartment",
    place: "Rio de Janeiro, late 1950s",
    origin: [
      "João Gilberto squeezed the rhythm of a samba band onto one guitar and sang almost under his breath. The drummer had to become as quiet as he was.",
      "On those records Milton Banana kept the hi-hat soft and moved the left hand to the rim. The rim plays a cousin of the Cuban clave, with one note a step later.",
    ],
    heard: ["Stan Getz and João Gilberto, “The Girl from Ipanema”", "João Gilberto, “Chega de Saudade”"],
    build: [
      { title: "A soft sixteen", text: "An even whisper on the hi-hat, like a shaker.", add: { hat: SIXTEENTHS } },
      { title: "The heartbeat", text: "The kick plays each beat and the step just before the next one: long, short-long, short-long.", add: { kick: "x..xx..xx..xx..x" } },
      { title: "Three clicks", text: "The rim starts with the kick, then every three steps. It slides away from the beat.", add: { rim: "x..x..x........." } },
      { title: "Two answers", text: "Two more clicks in the second half. The gaps are three, three, four, three, three.", add: { rim: "x..x..x...x..x.." } },
    ],
    variations: [
      { name: "The other way round", text: "Swap the halves, so the two clicks come before the three. Songs choose whichever fits the tune.", change: { rim: "..x..x..x..x..x." } },
      { name: "Son clave", text: "Bring the last click forward by one step. This is the Cuban pattern that salsa is built on.", change: { rim: "x..x..x...x.x..." } },
      { name: "Straight kick", text: "Without the short notes the heartbeat turns into a walk.", change: { kick: QUARTERS } },
    ],
    moves: [
      { name: "Take it outside", to: "samba", text: "Turn everything up, give the rim’s part to the hi-hat and let a deep drum answer on two and four." },
      { name: "Swing it", to: "swing", text: "Bend the even notes into threes and move to the ride. Jazz bands often play the middle of a bossa this way." },
    ],
    tip: "Learn the rim alone against your foot first. It is the only part that will not sit on the beat.",
  },
  samba: {
    headline: "A whole parade on one kit",
    place: "Rio de Janeiro, early 1900s",
    origin: [
      "Samba grew in the neighbourhoods of Rio among families who had come from Bahia, many of them descended from enslaved Africans. At Carnival it is played by hundreds of drummers at once.",
      "A kit player has to choose. The hi-hat takes the shakers and tambourines, the kick takes the bounce, and the floor tom stands in for the surdo, the big drum that answers on two.",
    ],
    heard: ["The samba schools at the Rio Carnival", "Sérgio Mendes, “Mas Que Nada”"],
    build: [
      { title: "Shake it", text: "All sixteen steps, with the first and last of every four stronger. That is how a shaker moves.", add: { hat: "XggXXggXXggXXggX" } },
      { title: "The surdo", text: "The low answer on two and four. In samba the second beat is the heavy one.", add: { tom3: "....X.......X..." } },
      { title: "Bounce", text: "The kick plays each beat and the step just before it, the same heartbeat as in bossa nova.", add: { kick: "x..xx..xx..xx..x" } },
    ],
    variations: [
      { name: "Snare samba", text: "The accents move to the snare, as in the marching band.", change: { hat: NONE, snare: "XggXXggXXggXXggX", pedal: "..x...x...x...x." } },
      { name: "Two surdos", text: "A second low drum answers the first, higher and on one and three.", change: { tom2: "x.......x......." } },
      { name: "Feet only", text: "Kick and hi-hat pedal alone. Learn this until it runs without you.", change: { hat: NONE, tom3: NONE, pedal: "..x...x...x...x." } },
    ],
    moves: [
      { name: "Bring it indoors", to: "bossa", text: "Keep the feet, slow down and play the rest at a whisper." },
      { name: "Square it off", to: "disco", text: "Take out the bouncing half of the kick. What remains is four on the floor with a very busy hi-hat." },
    ],
    tip: "Relax the foot. The two close kicks should feel like one bounce, not two pushes.",
  },
  waltz: {
    headline: "Three beats make a circle",
    place: "Austria and southern Germany, 1700s",
    origin: [
      "Village dances such as the Ländler turned in three long before the waltz reached the ballrooms of Vienna. Couples held each other close and spun, and some people were shocked.",
      "With three beats there is no halfway point, so a bar can’t march. One is heavy, two and three are light, and the weight changes foot every time round.",
    ],
    heard: ["Johann Strauss II, “The Blue Danube”", "Tchaikovsky, “Waltz of the Flowers”"],
    build: [
      { title: "The low one", text: "The kick alone, once a bar. Everything turns around it.", add: { kick: "x..........." } },
      { title: "Two light steps", text: "The snare on two and three: oom, pah, pah.", add: { snare: "....x...x..." } },
      { title: "A plain ride", text: "One note a beat to join them up.", add: { ride: "x...x...x..." } },
      { title: "A small lift", text: "An extra note after two carries you over to three.", add: { ride: "x...x.x.x..." } },
    ],
    variations: [
      { name: "Jazz waltz", text: "Divide each beat in three, swing the ride and close the hi-hat on two.", change: { ride: "x..x.xx..", snare: "........g", kick: "x........", pedal: "...x....." }, meter: { groups: [3, 3, 3], quarter: 3 } },
      { name: "Pop waltz", text: "Hi-hat eighths and one strong snare on three.", change: { ride: NONE, hat: "x.x.x.x.x.x.", snare: "........x..." } },
      { name: "Two bars as one", text: "Snare in the middle of six quicker beats. This is six-eight, a slow rocking pulse.", change: { ride: NONE, hat: "x.x.x.x.x.x.", snare: "......x.....", kick: "x.........x." }, meter: { groups: [6, 6], quarter: 4 } },
    ],
    moves: [
      { name: "Add a beat", same: true, to: "rock", text: "One more beat and the circle becomes a square. Listen for the moment you can march to it." },
      { name: "Add half a beat", to: "seven", text: "Two waltz bars have six beats. Seven short counts are close enough to turn round, but something always arrives early." },
    ],
    tip: "Keep two and three light. If all three beats weigh the same, it stops turning.",
  },
  seven: {
    headline: "One of the beats is longer than the others",
    place: "The Balkans, for centuries",
    origin: [
      "In Bulgaria, Greece and their neighbours, dances with seven counts are ordinary. The Bulgarian rachenitsa goes two, two, three. The Greek kalamatianos goes three, two, two.",
      "Dancers don’t count to seven. They feel three steps, two quick and one slow. Rock bands borrowed odd counts in the late 1960s and 1970s, usually to make a riff feel endless.",
    ],
    heard: ["Bulgarian rachenitsa dances", "Pink Floyd, “Money”, which counts seven slower beats"],
    build: [
      { title: "Seven even notes", text: "Count them once, then forget the number.", add: { hat: "x.x.x.x.x.x.x." } },
      { title: "Two kicks", text: "They mark the start of the first and the third group.", add: { kick: "x.......x....." } },
      { title: "The snare on two", text: "So far this could be rock.", add: { snare: "....x........." } },
      { title: "The early answer", text: "A second snare on the very last count. Rock would wait one more, but the bar is already over.", add: { snare: "....x.......x." } },
    ],
    variations: [
      { name: "Three, two, two", text: "The long beat comes first, as in the kalamatianos.", change: { snare: "......x...x...", kick: "x............." }, meter: { groups: [6, 4, 4], quarter: 4 } },
      { name: "Straight through", text: "The kick on every other count ignores the bar line. It takes two bars to come round.", change: { kick: "x...x...x...x." } },
      { name: "Five", text: "Take away one group of two. Three and two make the count of five.", change: { hat: "x.x.x.x.x.", snare: "......x...", kick: "x........." }, meter: { groups: [6, 4], quarter: 4 } },
    ],
    moves: [
      { name: "Give back the missing note", same: true, to: "rock", text: "Add one more count and the bar lands on its feet. After a minute of seven, four feels enormous." },
      { name: "Even out the groups", same: true, to: "waltz", text: "Make all three beats the same length. The trip becomes a turn." },
    ],
    tip: "Say “quick, quick, slow” instead of counting. Your body knows three steps better than seven numbers.",
  },
};
