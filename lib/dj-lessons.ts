/** The story behind each move: where it comes from, why it works, what goes wrong, and what to try next. */
export type MoveLesson = {
  headline: string; place: string; origin: string[];
  why: string[];
  /** What it sounds like when it goes wrong, and what to do about it. */
  slips: { hear: string; fix: string }[];
  next: { to: string; text: string }[];
  tip: string;
};

export const MOVE_LESSONS: Record<string, MoveLesson> = {
  one: {
    headline: "Everything starts by counting to four",
    place: "Every dance floor there is",
    origin: [
      "Dance music is built from blocks. Four beats make a bar, and eight bars make a phrase of 32 beats. Producers bring instruments in and take them out at the seams between phrases, because dancers feel those seams without counting.",
      "A DJ who starts the next record on a seam lines up two whole buildings, floor by floor. Start it anywhere else and the walls never meet, even when the beats do.",
    ],
    why: ["Both tracks change at the same moment, so a new sound in one meets a new sound in the other. It feels as if one person had written both.", "The first beat of a phrase is usually easy to hear: a crash, a new line, or the bass coming back. When you are lost, wait for one of those and call it one."],
    slips: [
      { hear: "The kicks match, but the snares or claps fall in the wrong places.", fix: "You started on beat 2, 3 or 4. Go back with Cue and count again." },
      { hear: "Beats and bars match, yet the changes in the music feel random.", fix: "You were on the right beat of the wrong bar. Wait for bar 1 on the counter." },
      { hear: "You always come in late.", fix: "Press together with the kick, not after you hear it. Say “seven, eight, now” in your head." },
    ],
    next: [{ to: "nudge", text: "Even a good start is a few milliseconds off. This is how you close the gap." }, { to: "fade", text: "Use the same start for your first real mix." }],
    tip: "Put on any dance track you like and count the phrases with your fingers. After a week you will hear them everywhere.",
  },
  nudge: {
    headline: "A finger on the rim",
    place: "Learned on turntables, kept on every jog wheel since",
    origin: [
      "On a turntable you close a gap by touching the edge of the platter to slow it down, or by giving the label a small twist to speed it up. The record is back at its own speed as soon as you let go.",
      "Digital decks copied that gesture. The rim of a jog wheel bends the speed only while you turn it.",
    ],
    why: ["Two drum hits less than about 20 ms apart melt into one sound for most ears. Further apart they start to flam, like two people knocking at a door.", "A nudge changes the position and not the speed. If the gap comes back after a few bars, the speeds are different and the slider needs a correction."],
    slips: [
      { hear: "The gap gets wider when you push.", fix: "Deck 2 was early, not late. Hold it back instead. A wrong guess costs nothing, so guess quickly." },
      { hear: "You fly past the right spot and back again.", fix: "Push for a shorter time. Several tiny pushes beat one brave one." },
    ],
    next: [{ to: "tempo", text: "When nudging never ends, the speeds don't match yet." }, { to: "ear", text: "Do both without looking." }],
    tip: "Listen to the kick only, and ignore the rest. The tighter it sounds, the closer you are.",
  },
  tempo: {
    headline: "The slider that made mixing possible",
    place: "New York discos around 1969, and a turntable from 1972",
    origin: [
      "Francis Grasso, who played at the Sanctuary in New York, is usually named as the DJ who made beatmatching an art. He did it around 1969 on turntables that were barely up to it.",
      "Technics brought out the SL-1200 in 1972. The MK2 of 1979 replaced its small pitch dials with a long slider that reaches 8% either way, and that became the standard. The slider here has the same range.",
    ],
    why: ["At 122 and 124 bpm two records drift one whole beat apart in half a minute. At the same speed they stay together for as long as you like.", "Without key lock, a change of 6% moves the music by one semitone. Key lock keeps the pitch where it was, at the cost of a little sharpness in the drums."],
    slips: [
      { hear: "The kicks match, then slowly fall apart.", fix: "You closed the gap but not the speed. Move the slider a tenth at a time." },
      { hear: "The voice sounds like a cartoon.", fix: "The change is too large. Choose a record within about 4% of the other one." },
    ],
    next: [{ to: "ear", text: "The same thing with the numbers covered." }, { to: "double", text: "Two tempos that match although one is twice the other." }],
    tip: "Sync does this at the press of a button, and there is no shame in it. Learn it anyway: you will know what is wrong when Sync is.",
  },
  ear: {
    headline: "What DJs did before screens",
    place: "Booths with two turntables and one pair of headphones",
    origin: [
      "Vinyl shows you nothing but grooves. For decades a DJ held one side of the headphones to an ear with the next record in it, listened to the room with the other ear, and worked out the difference.",
      "Players that show waveforms and tempo arrived bit by bit with CD decks and laptops. The skill still matters, because software reads some songs wrongly, above all those played by real drummers.",
    ],
    why: ["Your ear is a very fine clock. It notices a flam long before your eye could see it on a waveform.", "The direction of the drift tells you the correction. If you keep holding deck 2 back, it is too fast. If you keep pushing it, it is too slow."],
    slips: [
      { hear: "You can't tell which record is ahead.", fix: "Change the speed clearly in one direction. If it gets worse, go the other way. Now you know." },
      { hear: "It is a mess of two songs.", fix: "Turn down Mid and High on both decks and listen to kicks alone." },
    ],
    next: [{ to: "fade", text: "You can hold two records together. Now use it." }, { to: "nudge", text: "Back to the gap alone, if this was too much at once." }],
    tip: "Ten minutes a day beats two hours on Sunday. The Ear mode asks you the same questions in small pieces.",
  },
  fade: {
    headline: "The first mix everybody makes",
    place: "Radio, weddings and clubs alike",
    origin: [
      "Radio presenters were fading one record into the next long before anyone matched beats. Clubs added the beat, and the fade grew from a few seconds to a few minutes.",
      "Records for DJs are made with this in mind. A 12-inch or an extended version begins and ends with drums alone, so that there is something harmless to mix with.",
    ],
    why: ["An outro of drums and an intro of drums don't compete. Nobody sings, and no chords disagree.", "Raising the new one before lowering the old one keeps the energy up. If both move at once, the floor feels a dip in the middle."],
    slips: [
      { hear: "It gets muddy and heavy halfway.", fix: "Two bass lines are playing. Shorten the overlap or take the Low of one deck out." },
      { hear: "The room suddenly seems empty.", fix: "The old record left too early. Wait until the new one stands on its own." },
    ],
    next: [{ to: "bass", text: "The same mix with the mud taken out." }, { to: "cut", text: "The opposite: no overlap at all." }],
    tip: "Look at how much record is left before you begin. A fade of eight bars at 122 bpm takes about 16 seconds.",
  },
  cut: {
    headline: "No blend, no apology",
    place: "Hip-hop parties in the Bronx",
    origin: [
      "Kool Herc noticed in 1973 that dancers waited for the drum break of a record, so he used two copies and went from one break to the next. Grandmaster Flash made those changes exact, always on the beat, and worked with a crossfader to do it.",
      "Long blends suit house and techno. Cuts belong to hip-hop, to disco with live drummers, and to anyone who plays many songs in a short time.",
    ],
    why: ["The ear accepts nearly any change if it comes on the one. That is where music changes anyway.", "Because the records never sound together, their keys don't have to agree. Only the beat does."],
    slips: [
      { hear: "A hiccup at the moment of the cut.", fix: "The fader moved a little late. Start to move just before the beat, so that it is over when the beat lands." },
      { hear: "The new record is clearly louder or quieter.", fix: "Match the levels first. Look at the lights in the middle of the mixer." },
    ],
    next: [{ to: "drop", text: "Cut at the most exciting moment there is." }, { to: "scratch", text: "Cutting in and out, hundreds of times faster." }],
    tip: "Try it on every bar for a while, left and right and left again. Your hand will learn the width of the fader.",
  },
  bass: {
    headline: "Only one bass at a time",
    place: "Disco and house, once mixers had an EQ on every channel",
    origin: [
      "Larry Levan at the Paradise Garage in New York treated the sound system as an instrument, taking the bass out of a record and slamming it back in. Early mixers needed extra boxes for that. Later ones put the knobs on every channel.",
      "By the nineties the bass swap had become the ordinary way to mix house and techno, and it still is.",
    ],
    why: ["Low notes carry most of the energy in a track. Two of them at once push the speakers to their limit, and where their waves disagree they cancel each other.", "When the bass changes hands on the first beat of a phrase, the floor hears a new song arrive although it has been playing for a minute."],
    slips: [
      { hear: "A hole where the bass should be.", fix: "One hand was faster than the other. Bring the new one back in the same moment, or a hair early." },
      { hear: "Everything turns to mud and gets loud.", fix: "Both Lows are up. Take one down now. It doesn't matter much which." },
    ],
    next: [{ to: "blend", text: "Do the same with the mids and the highs." }, { to: "loop", text: "Make room for the swap when the record is about to end." }],
    tip: "On this console R and U switch the bass of each deck. On real gear, practise turning both knobs with two hands in one motion.",
  },
  blend: {
    headline: "Handing over a song in three pieces",
    place: "Long techno and house sets",
    origin: [
      "When three-band EQs that turn all the way down to silence spread in the nineties, DJs could take a track apart. A record became a set of parts: hats from one, chords from another, a kick from the third.",
      "Techno took this furthest. Some mixes last several minutes, with no moment at which you could say the change happened.",
    ],
    why: ["Each region of sound belongs to one record at a time, so nothing gets crowded and the total stays equally loud.", "The order goes from the least to the most noticeable. Highs slip by, mids carry the tune, and the bass carries the body."],
    slips: [
      { hear: "Harsh and hissing.", fix: "The highs of both decks are up. Two sets of hi-hats are too many." },
      { hear: "Hollow, like a radio in another room.", fix: "The mids of both are down. Give them to somebody." },
    ],
    next: [{ to: "filter", text: "Take all three away with a single knob." }, { to: "key", text: "Overlap the tunes on purpose, and choose records that allow it." }],
    tip: "Do it once in slow motion: a full phrase for each band. You will hear exactly what each knob holds.",
  },
  filter: {
    headline: "One knob from the street to the dance floor",
    place: "French house and nearly every mixer since",
    origin: [
      "French house of the nineties is full of disco loops that open slowly from a muffled thud to full brightness. The producers did it in the studio, and DJs wanted the same on their mixers.",
      "Today most club mixers carry one filter knob for each channel. Left takes away the highs, right takes away the lows, and the middle does nothing.",
    ],
    why: ["A filter that opens promises something. The ear knows the full sound is there and waits for it.", "Turned right it does two jobs at once, because it takes out the bass and makes the record feel further away."],
    slips: [
      { hear: "The next record has no bass and you don't know why.", fix: "The filter was left turned. Double-click the knob to bring it back to the middle." },
      { hear: "A whistle that hurts.", fix: "The filter adds a peak where it cuts. Lower the fader slightly while you sweep." },
    ],
    next: [{ to: "echo", text: "Another way to let a record vanish." }, { to: "bass", text: "The same trade with exact borders." }],
    tip: "Move it so slowly that you nearly lose patience. Then open it fast.",
  },
  drop: {
    headline: "Making two records peak as one",
    place: "Big rooms and festivals",
    origin: [
      "Breakdowns grew longer through the nineties, and the moment when the drums return became the point of the whole track. DJs started planning backwards from it.",
      "You have to know your records for this one. Many DJs still write the length of the break on the sleeve or in the comment field.",
    ],
    why: ["A break has no kick and hardly any bass, so it can float over the busiest part of another record without a fight.", "The floor hears two promises kept at the same second: one track finishes its phrase, and the other one drops."],
    slips: [
      { hear: "The drop comes a few bars before or after the change.", fix: "The breaks were not equally long. Count back from the drop, not forward from the start." },
      { hear: "The drop sounds weak.", fix: "The old bass kept going underneath. Take the old record out completely on the one." },
    ],
    next: [{ to: "roll", text: "Build even more tension before it." }, { to: "cues", text: "Jump straight to the drop whenever you like." }],
    tip: "Look for the bright lines on the waveform. Set the needle one phrase before the drop, and starting becomes easy.",
  },
  key: {
    headline: "A clock for harmony",
    place: "The Camelot wheel, by Mark Davis",
    origin: [
      "Musicians have drawn the twelve keys as a circle of fifths since the 17th or 18th century. Mark Davis gave the circle numbers and letters that DJs could use without reading music, and called it the Camelot wheel.",
      "Software now writes such a code beside every track. It is right most of the time. Your ears are the final judge.",
    ],
    why: ["Neighbours on the wheel share six of their seven notes, so chords from both can sound at once and nearly always agree.", "The same number with the other letter uses the very same seven notes. It changes the mood from dark to bright and nothing else."],
    slips: [
      { hear: "Something is sour, though the beats are perfect.", fix: "The keys clash. Mix drums only, or get out quickly." },
      { hear: "Your set never goes anywhere.", fix: "You stay in one key too long. Go one step round the wheel every few records." },
      { hear: "Keys fit on paper but not in the room.", fix: "Key lock is off and the tempo has changed. At 3% a record is already half a semitone away." },
    ],
    next: [{ to: "blend", text: "Now that the tunes agree, let them overlap for longer." }, { to: "echo", text: "What to do when they never will." }],
    tip: "The key is a reason to try a pair and never a reason to play it. A great record in a distant key beats a dull one next door.",
  },
  double: {
    headline: "87 and 174 are the same pulse",
    place: "Hip-hop, dubstep and drum and bass",
    origin: [
      "Jungle grew up in Britain around 1990 out of sped-up breakbeats with a bass line at half the speed, borrowed from reggae. Two tempos have lived inside this music from the start.",
      "DJs who play many styles use such pairs as doors: 70 and 140, 85 and 170, 87 and 174.",
    ],
    why: ["Every beat of the slow record lands on a beat of the fast one. The extra beats fall exactly between.", "The body can choose which pulse to follow, so people keep dancing while they decide."],
    slips: [
      { hear: "It lines up but feels wrong.", fix: "Check the snares. The slow snare on beat 2 should meet every other snare of the fast one." },
      { hear: "The drums of both make a rattle.", fix: "Too many hi-hats. Turn down High on one of them." },
    ],
    next: [{ to: "echo", text: "When two tempos share nothing at all." }, { to: "tempo", text: "The ordinary way to bring two speeds together." }],
    tip: "The way back works too, and it is a relief. Ten minutes at 174 make 87 feel enormous.",
  },
  loop: {
    headline: "Stopping time",
    place: "From two copies of one record to a button",
    origin: [
      "Hip-hop DJs kept a short break alive by hand, with two copies of the same record. While one played, they wound the other one back.",
      "Samplers did the same in the studio, and CD players with loop buttons brought it to the booth. Four beats could now last all night.",
    ],
    why: ["Dance music repeats itself anyway. Four beats of drums can go round eight times before anyone notices.", "A loop takes away the only thing a DJ is really short of, which is time."],
    slips: [
      { hear: "The loop limps.", fix: "It began a little off the beat. Let it go and press again right on the kick." },
      { hear: "People notice that something is stuck.", fix: "There is a tune or a voice in it. Loop drums, or keep it short." },
    ],
    next: [{ to: "roll", text: "Turn the loop from a safety net into a trick." }, { to: "bass", text: "With the time you gained, swap the bass properly." }],
    tip: "Get into the habit of looping the outro of every record. You may not need it, and you will be calmer.",
  },
  roll: {
    headline: "Half, half, and half again",
    place: "Drum rolls, then samplers, then the loop button",
    origin: [
      "Drummers have always played faster and faster notes to announce something. House and techno producers did it with a snare that doubles its speed before the drop.",
      "With a loop you can make any sound do that. Each half is twice as fast, so three presses are enough.",
    ],
    why: ["The pattern gets shorter while the tempo stays the same. We hear that as something speeding towards us.", "Everything in the loop is cut away by the drop. The contrast makes it feel larger than it is."],
    slips: [
      { hear: "The drop lands in the wrong place.", fix: "Halve on the beat and count: the whole roll should fill two or four bars." },
      { hear: "It sounds like a broken machine.", fix: "You stayed at the shortest loop too long. One bar is plenty." },
    ],
    next: [{ to: "drop", text: "Give the roll somewhere to go." }, { to: "spin", text: "A different way to end a sentence." }],
    tip: "Leave the kick out if you can. A roll of claps or hats builds up without shaking the room.",
  },
  cues: {
    headline: "Bookmarks in a song",
    place: "Stickers on vinyl, then pads on every controller",
    origin: [
      "DJs used to put small stickers on their records to find a place again. A digital deck can jump there in no time at all, and in rhythm.",
      "Around these pads grew a style of its own, in which DJs drum on the marks of a track and rebuild it live.",
    ],
    why: ["The beat inside the bar stays the same when you jump, so the feet never notice, only the ears.", "Producers build tracks from blocks of eight bars. You are putting the same blocks in another order."],
    slips: [
      { hear: "The beat turns round after a jump.", fix: "You jumped on beat 2 or 3. Aim for the one." },
      { hear: "The chords restart in an odd way.", fix: "You left in the middle of a four-bar pattern. Jump at its end." },
    ],
    next: [{ to: "scratch", text: "Play a single mark like an instrument." }, { to: "loop", text: "Stay in one of those places instead of leaving it." }],
    tip: "Hold Shift and press a pad to move its mark to wherever the needle is. Use the same order on every track, so your fingers always know.",
  },
  echo: {
    headline: "A trick from Jamaican dub",
    place: "Kingston, in the early seventies",
    origin: [
      "Engineers like King Tubby made dub by playing the mixing desk. They dropped voices and guitars out of a reggae song and threw the last word into a tape echo, where it fell apart slowly.",
      "The echo on a DJ mixer does the same, timed to the beat of the record.",
    ],
    why: ["The echo keeps the old rhythm alive for a few seconds after the record is gone, so the floor never falls into silence.", "It also hides everything. While it fades, no one can tell you that the next record has another speed or key."],
    slips: [
      { hear: "The echo is endless and in the way.", fix: "Switch it off once the fader is down. The trail that is left dies on its own." },
      { hear: "Nothing happens when you close the fader.", fix: "The echo was off when you did it. Switch it on a beat earlier." },
    ],
    next: [{ to: "spin", text: "A louder way to stop a record." }, { to: "cut", text: "Leave out the cloud altogether." }],
    tip: "Echo the last word of a line, or one clap. The less you put in, the clearer it sounds.",
  },
  spin: {
    headline: "Rewind",
    place: "Reggae sound systems, then jungle",
    origin: [
      "In a Jamaican dance hall the crowd can demand a tune again. The selector stops it and winds it back, with the noise as part of the show. Jungle and drum and bass took the habit over, rewind and all.",
      "As a way into the next record the backspin came with hip-hop and hard dance music. It takes a slipmat, a quick wrist and some nerve.",
    ],
    why: ["A sound that suddenly runs backwards breaks the pattern completely. Every ear in the room turns round.", "The next record starts from a clean slate. Neither tempo nor key has to match."],
    slips: [
      { hear: "The spin dies too early.", fix: "Flick, then let go at once. A hand that stays on the platter brakes it." },
      { hear: "A gap before the next record.", fix: "The second hand was late. It should be on the pad before you spin." },
    ],
    next: [{ to: "scratch", text: "Stay on the platter and make it sing." }, { to: "echo", text: "The gentle version." }],
    tip: "Once an hour at most. The second one in a row gets no reaction.",
  },
  scratch: {
    headline: "Heard by accident, in a bedroom",
    place: "The Bronx, in the middle of the seventies",
    origin: [
      "The story goes that Grand Wizzard Theodore, still in his early teens, held a record still while someone was talking to him at the door. He moved it back and forth and liked what he heard in his headphones. He practised for months before he showed it to anyone.",
      "In 1983 GrandMixer D.ST scratched on Herbie Hancock's “Rockit”, and millions of people heard a turntable played as an instrument.",
    ],
    why: ["The faster the record passes under the needle, the higher it sounds. Your hand draws the melody.", "It is a rhythm first. The same push and pull works over any beat because you place it, as a drummer does."],
    slips: [
      { hear: "Mush without a rhythm.", fix: "Make the strokes shorter and all the same length. Tap your foot." },
      { hear: "The sound creeps away from the start of the hit.", fix: "Pull back exactly as far as you pushed. Hit the pad again to return to the mark." },
    ],
    next: [{ to: "cut", text: "The other hand's half of scratching is the fader." }, { to: "cues", text: "Play the marks like drum pads." }],
    tip: "Two sizes are enough for a start: long strokes on each beat, then short ones twice as fast. Go back and forth between them.",
  },
};
