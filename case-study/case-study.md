# Eighteen Ladders

**How do you teach music theory to someone who came to play?**

Eighteen Ladders is a piano, an acoustic guitar and a drum kit in the browser. You can play all three from a computer keyboard, by touch or over MIDI. Behind each scale, chord progression and beat is a lesson on where it comes from and how it is built.

- **Role:** product, design, sound and full build
- **Built with:** Next.js 16, React 19, Three.js, Web Audio, Web MIDI, TypeScript
- **Year:** 2026
- **Live:** [eighteen-ladders.vercel.app](https://eighteen-ladders.vercel.app)

![The drum kit playing a funk beat. The snare has just been hit, and the beat is written out on a grid beside it.](images/drums.webp)

| 18 | 15 | 18 | 0 |
|---|---|---|---|
| scales, each in 12 keys | chord progressions | drum beats | audio recordings |

*Counted in the source, 26 December 2026.*

## The problem

Theory and playing usually live in different places. A book can tell you that Lydian is major with a raised fourth, but it can't let you hear the one note that moved. An app that lights up the next key gets you through a song without saying why those keys.

I wanted both on one screen: change something, hear the difference, and find out why it sounds that way.

## The idea: everything is a ladder

*Scale* comes from the Italian *scala*, a ladder. There are eighteen scales in the app, which gave it its name. The logo is a ladder too. Its rungs are the notes 1, 2, 3 and a raised 4, and the top one is blue.

That blue rung is also a button. **Raise the fourth** moves one note of the major scale up a half step and leaves the other six alone. Major settles; Lydian floats. It is the shortest lesson in the app, and the others follow its pattern: change one thing, then listen.

![C Lydian on the piano while the band plays a D chord. The raised fourth, F sharp, is blue.](images/piano.webp)

## Three colours, three instruments

Every note has one of three jobs, and each job has a colour that means the same thing everywhere:

- **Home** is where the music comes to rest.
- **Signature** is what gives this scale its sound.
- **Plain** is everything else.

The colours carry over to chords, where they mark the root, third and fifth. They carry over to drums as well: the kick is home, the snare answers it, and the cymbals count the time. Someone who learned to read the piano can already read the kit.

![A G major chord on the guitar, with the fret and finger for each note.](images/guitar.webp)

The piano and guitar show which finger goes where, for scales and for chords. The common piano scales use the textbook fingerings. For the rest, the app searches for the easiest path: thumb off the black keys, few crossings, no needless stretches.

## Every lesson takes the same path

Scales, progressions and beats all answer the same five questions:

1. **Origin.** Where and when did it appear, and where might you have heard it?
2. **How it's built.** How do you arrive at it from nothing?
3. **Formula.** What is the pattern, once you see it?
4. **Variations.** What happens if you change one part?
5. **Transitions.** How do you get from here to something else?

"How it's built" matters most. The major scale begins with a single fifth and gains its notes by climbing in more fifths. Lydian is what you get if you keep climbing instead of stepping back for the fourth.

![The Lydian lesson. The last stage adds the raised fourth to the ladder.](images/scale-lesson.webp)

![Two well-known progressions, drawn as paths that leave home and come back.](images/progressions.webp)

## Teaching rhythm like harmony

Drums have no scales, but a beat has a formula too. A scale is a list of steps between notes; a beat is a list of gaps between hits. In the bossa nova, the kick goes 3 + 1, four times over. On the rim, the gaps are 3, 3, 4, 3 and 3.

So beats got the same five chapters. Each one is built in layers, starting with the part that keeps time. Across the 18 beats there are 71 of these stages, 54 variations and 41 ways into another beat.

![The bossa nova lesson at its second stage, with the kick's new hits outlined.](images/beat-lesson.webp)

There are four ways to use the kit:

- **Play:** the app plays the beat. You can take over the cymbals, the snare or the kick and leave the rest to it.
- **Learn:** listen for a bar, then play it back. Each hit is marked on time, early or late, and two clean bars bring in the next drum.
- **Build:** write a beat on the grid or record one by playing. The app describes what you made and names the closest beat it knows.
- **Ear:** hear a beat, then pick it out of four.

![A beat being written on the grid in Build.](images/build.webp)

## How it works

**No recordings.** Every sound is calculated in the browser. A guitar string is a burst of noise travelling round a loop as long as the string and losing a little treble on each trip, a method called Karplus-Strong. A drum is a falling tone with the uneven overtones of a stretched skin, and a cymbal is up to a few hundred rings that die at different speeds. The same building blocks make five kits: studio, jazz, brushes, and two modelled on the drum machines of the 1980s, the 808 and the 909.

**Instruments you can recognise.** The piano, guitar and kit are 3D models made in code, with no model files to download. The guitar is laid out in millimetres, with painted spruce and rosewood. All three share one canvas and sit side by side, so you can swipe between them.

Each drum kit has its own look. The jazz kit is blond maple, the brushes come with white pearl shells, and the 808 and 909 swap the drums for pads on a rack. The drum machine above the pads lights up each step as the beat goes round.

![The 808 kit playing a trap beat: black pads with coloured rims, below a drum machine with sixteen step buttons.](images/drums-808.webp)

**Theory as rules.** The app works out note names, chords, fingerings and beat descriptions instead of looking up a stored answer for each key. That is how 18 scales work in all 12 keys, and how it can describe a beat nobody has written before.

## Decisions that shaped it

### Judge what the player heard

Sound leaves the speakers slightly after the app sends it. If you mark a drummer against the moment it was sent, everyone looks late. The app asks the browser for that delay and allows for it, both when it marks a hit and when it moves the picture.

### Hide every clue in the ear test

The first drum quiz gave its answers away. The kit, the tempo and the moving wheel each hinted at the beat. Now every question uses the same kit, a varied tempo and a wheel that stays still. Only the rhythm is left to go on.

### Keep the instrument switch quiet

Changing instruments is something you do once in a while, so it doesn't get a row of tabs. It is a small word beside the logo. The space goes to the instrument.

## On a phone

The kit moves above the grid, lesson stages shrink to numbers and longer rows scroll sideways. The drums stay playable by touch.

<p>
<img src="images/piano-mobile.webp" width="300" alt="The piano on a phone, with a C major chord lit.">
<img src="images/drums-mobile.webp" width="300" alt="The drum kit on a phone, playing a rock beat.">
</p>

## What's next

Eighteen Ladders is meant to grow into more instruments. None of these has been started yet:

- **Flute.** The first instrument here that plays one note at a time and depends on breath. The open question is how to play breath from a keyboard or a phone.
- **Tabla.** The hardest test of the idea so far. Its rhythms come from a different tradition with its own way of counting, so the lessons can't simply borrow the grid of the drum kit.
- **DJ console.** A step from playing one part to mixing several. The beats and kits are already there to build on.
- **Gaming console.** On the list, but its shape is still open.

Each one has to meet the same bar as the first three: recognisable at a glance, made without recordings, and taught through the same five chapters wherever they fit.
