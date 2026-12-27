"use client";

import { useRef, useState, type ReactNode } from "react";
import { fitOf, moveById, wheelName, type Key } from "@/lib/dj";
import { DJ_MODES, dj, type DjMode } from "@/lib/dj-machine";
import { KeyWheel, MixScore } from "./DjScore";
import { useLesson } from "./lesson";

/** How to DJ, from the names of the buttons to playing on real equipment. */

export type DjGuidePage = "modes" | "console" | "count" | "match" | "eq" | "keys" | "phones" | "files" | "gear";
const PAGES: { id: DjGuidePage; name: string }[] = [
  { id: "modes", name: "Ways to play" }, { id: "console", name: "The console" }, { id: "count", name: "Counting" }, { id: "match", name: "Beatmatching" }, { id: "eq", name: "EQ and filter" },
  { id: "keys", name: "Keys" }, { id: "phones", name: "Headphones" }, { id: "files", name: "Your own music" }, { id: "gear", name: "Real equipment" },
];
type Fact = { name: string; tag?: string; text: string; tone?: string; button?: string; run?: () => void };
const EXAMPLES: Key[] = [{ pc: 9, minor: true }, { pc: 4, minor: true }, { pc: 0, minor: false }, { pc: 11, minor: true }, { pc: 6, minor: false }];

export default function DjGuide({ start, onMode, onMove, onClose }: { start: DjGuidePage; onMode: (mode: DjMode) => void; onMove: (id: string) => void; onClose: () => void }) {
  const [here, setHere] = useState(() => PAGES.findIndex((p) => p.id === start));
  const [key, setKey] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const page = PAGES[here];
  function show(i: number) { setHere(i); sheet.current?.scrollTo(0, 0); }
  function turn(by: 1 | -1) { if (!PAGES[here + by]) return false; show(here + by); return true; }
  useLesson(dialog, sheet, turn);
  const leave = (then: () => void) => { dialog.current?.close(); then(); };
  const facts = (items: Fact[]) => <ul className="facts meanings">{items.map((f) => <li key={f.name} data-tone={f.tone}><h3>{f.name}{f.tag && <small>{f.tag}</small>}</h3><div>{f.text}</div>{f.run && <button type="button" className="btn" aria-label={`${f.button}: ${f.name}`} onClick={f.run}>{f.button}</button>}</li>)}</ul>;
  const practise = (ids: string[]) => <section><h3>Practise it</h3>{facts(ids.map((id) => ({ name: moveById(id).name, text: moveById(id).about, button: "Learn it", run: () => leave(() => onMove(id)) })))}</section>;
  const other = EXAMPLES[key];
  const fit = fitOf(EXAMPLES[0], other);

  const pages: Record<DjGuidePage, { title: string; text: ReactNode; body: ReactNode }> = {
    modes: {
      title: "Four ways to use the console",
      text: <p>If you have never mixed before, choose Learn and go through the moves from left to right. The first four teach timing, and all the others lean on them.</p>,
      body: facts(DJ_MODES.map((m) => ({ name: m.name, text: m.more, button: "Try it", run: () => leave(() => onMode(m.id)) }))),
    },
    console: {
      title: "Two decks and a mixer",
      text: <>
        <p>The left and right thirds are <b>decks</b>. Each plays one record. The strip in the middle is the <b>mixer</b>, which decides how much of each deck the room hears.</p>
        <p>Both decks are laid out the same way. Nearly every console in the world follows this plan, so what your hands learn here goes with you.</p>
      </>,
      body: <>
        <section><h3>On each deck</h3>{facts([
          { name: "Play", tag: "S and K", text: "Starts and stops the record." },
          { name: "Cue", tag: "A and J", text: "Goes back to the mark and waits. While the deck is stopped, hold it to listen from the mark. If you have moved the needle, it sets a new mark." },
          { name: "Platter", tag: "drag", text: "Your hand on the record. Hold it, move it, scratch with it, or flick it backwards. B spins deck 1 back." },
          { name: "Rim", tag: "Z X and N M", text: "Slows the record down or pushes it, for as long as you turn. This closes small gaps between two beats." },
          { name: "Tempo", tag: "− and + below", text: "The speed, up to 8% either way. Down is faster, as on a turntable. Double-click returns it to the middle." },
          { name: "Sync", tag: "D and L", text: "Copies the speed and the beat of the other deck." },
          { name: "Pads", tag: "1 to 4, 7 to 0", text: "Jump to the intro, groove, break or drop. With Shift, a pad moves its mark to the needle." },
          { name: "Loop, ½ and ×2", tag: "F and ;", text: "Repeats four beats. The two small buttons make the loop shorter or longer. The lower row of pads starts loops of 1, 2, 4 or 8 beats." },
          { name: "Echo", tag: "T and Y", text: "Each beat leaves a trail that goes on after you close the fader." },
        ])}</section>
        <section><h3>On the mixer</h3>{facts([
          { name: "High, Mid, Low", tag: "R and U cut the bass", text: "Three volume knobs for three parts of the sound. All the way down is silence." },
          { name: "Filter", text: "Left leaves only the lows, right leaves only the highs, and the middle leaves everything." },
          { name: "Volume faders", tag: "↑ ↓ for deck 2", text: "How much of a deck gets out. Hold Shift with the arrow keys for deck 1." },
          { name: "Crossfader", tag: "G and H", text: "Left is deck 1, right is deck 2, and in the middle you hear both. Shift brings it to the middle." },
        ])}</section>
        <section><h3>By touch, mouse or keyboard</h3><p>Knobs and faders move with your hand from wherever you take them. Drag knobs up and down. With Tab you can reach every control, and the arrow keys move it.</p></section>
      </>,
    },
    count: {
      title: "Beats, bars and phrases",
      text: <>
        <p>Four <b>beats</b> make a <b>bar</b>. Eight bars make a <b>phrase</b>. Almost all dance music changes at the start of a phrase, so that is where a DJ makes changes too.</p>
        <p>The counters beside the waveforms show the bar and the beat. 8.4 is the last beat before a new phrase. Say it along until you don’t need to look.</p>
      </>,
      body: <>{facts([
        { name: "Intro", tag: "first phrases", text: "Drums alone, made for mixing in." }, { name: "Groove", text: "The bass arrives and the track finds its feet." },
        { name: "Break", text: "The drums leave. Chords and tune are on their own." }, { name: "Drop", text: "Everything comes back at once." }, { name: "Outro", tag: "last phrases", text: "Drums alone again, made for mixing out." },
      ])}{practise(["one", "cues"])}</>,
    },
    match: {
      title: "Two records, one beat",
      text: <>
        <p>Beatmatching has two halves, always in this order. First make the <b>speeds</b> equal with the tempo slider. Then close the <b>gap</b> with a push on the rim.</p>
        <p>If the gap comes back, the speeds were not equal. The direction of the drift tells you which way to correct.</p>
      </>,
      body: <>
        <section><h3>Read the waveforms</h3><p>Each deck has its own lane, and the red line is the needle. When the tall peaks of both lanes stand right above each other, the kicks land together. Red marks show the first beat of a bar. The small marker between the counters says which deck is ahead.</p></section>
        <section><h3>And Sync?</h3><p>Sync does both halves at once, and many professionals use it so that their hands are free for other things. Learn to do without it first. Some songs drift, some are analysed wrongly, and then only your ears can help.</p></section>
        {practise(["nudge", "tempo", "ear"])}
      </>,
    },
    eq: {
      title: "Making room",
      text: <>
        <p>Two full records are too much for one pair of speakers. EQ takes away the parts of one that the other already has.</p>
        <p>The rule worth remembering: <b>one bass at a time</b>.</p>
      </>,
      body: <>
        <MixScore move={moveById("blend")} />
        {facts([
          { name: "Low", tone: "home", text: "Kick and bass. You feel it more than you hear it." }, { name: "Mid", tone: "signature", text: "Chords, voices and most tunes. The body of the song." }, { name: "High", tone: "plain", text: "Hi-hats, breath and sparkle." },
        ])}
        <section><h3>Cut before you boost</h3><p>Turning a knob above the middle makes everything louder and soon distorts. If you want more bass, take away some of the rest.</p></section>
        {practise(["bass", "blend", "filter"])}
      </>,
    },
    keys: {
      title: "Which keys go together",
      text: <>
        <p>Every record has a key, a set of seven notes it is built from. When two records share most of their notes, their chords can overlap.</p>
        <p>The wheel gives each key a number from 1 to 12 and a letter: A for minor, B for major. Stay on your number, move one step round, or change the letter.</p>
      </>,
      body: <>
        <div className="key-try"><KeyWheel one={EXAMPLES[0]} two={other} center={fit.name} label={`8A and ${wheelName(other)}: ${fit.name}`} /><div>
          <h3>From 8A to</h3>
          <div className="cells" role="group" aria-label="Second key">{EXAMPLES.slice(1).map((k, i) => <button key={i} type="button" aria-pressed={key === i + 1} onClick={() => setKey(i + 1)}>{wheelName(k)}</button>)}</div>
          <p aria-live="polite"><b>{fit.name}.</b> {fit.text}</p>
        </div></div>
        <section><h3>When it matters</h3><p>Only when two tunes sound at once. Drums have no key, so a mix from outro to intro is always safe, and so is a cut.</p></section>
        {practise(["key"])}
      </>,
    },
    phones: {
      title: "Hearing what the room doesn't",
      text: <>
        <p>A DJ prepares the next record in private. Choose <b>Headphones</b> at the top of the page. Your left ear then hears the deck whose headphone button is lit, even with its fader down, and your right ear hears the room.</p>
        <p>Match the beat between your ears, and only then raise the fader.</p>
      </>,
      body: facts([
        { name: "Speakers", text: "You hear what the audience would hear. The headphone buttons do nothing audible.", button: "Choose", run: () => dj.setOut("room") },
        { name: "Headphones", text: "One ear for the deck you prepare, one for the room. Wear them the right way round.", button: "Choose", run: () => dj.setOut("phones") },
      ]),
    },
    files: {
      title: "Bring your own records",
      text: <>
        <p>Press <b>Add your music</b> above the list of records, or drop files on it. MP3, M4A, WAV and FLAC usually work. The app works out tempo, beats and key.</p>
        <p>Your music stays on this device. It isn’t uploaded, and it is gone from the list when you close the page.</p>
      </>,
      body: <>
        <section><h3>If the beats are wrong</h3>{facts([
          { name: "Beat one is here", text: "Stop the needle exactly on the first kick of a phrase, then press this. All the marks move with it." },
          { name: "Half or double", text: "A hip-hop track may be read as 174 instead of 87. One press corrects it." },
        ])}</section>
        <section><h3>What works well</h3><p>Music made with a drum machine. A band that speeds up and slows down can’t be held on one tempo, so expect to nudge.</p></section>
        <section><h3>Songs from streaming services</h3><p>They are protected and can’t be opened here. Use files that you have bought or made.</p></section>
      </>,
    },
    gear: {
      title: "From here to real equipment",
      text: <p>All of this carries over. The names, the layout and the counting are the same everywhere, and your ears come with you.</p>,
      body: <>
        {facts([
          { name: "Controller", tag: "a good start", text: "Both decks and the mixer in one case, connected to a laptop. The console here is a simple one of these." },
          { name: "Club players", tag: "two players and a mixer", text: "Found in most clubs. You bring your music on a USB stick. The platter, Cue and Play work as they do here." },
          { name: "Turntables", tag: "vinyl", text: "No waveforms, no Sync and no loops. Everything in the Timing row is what you need." },
        ])}
        <section><h3>A plan for the first month</h3><p>Week one: On the one and Nudge, until they feel boring. Week two: Match tempo and By ear, ten minutes a day. Week three: Bass swap with six records you know well. Week four: build a set of eight, record yourself, and listen to it on a walk.</p></section>
        <section><h3>Know your records</h3><p>Ten tracks that you know bar by bar are worth more than a thousand you have heard once.</p></section>
      </>,
    },
  };
  const view = pages[page.id];
  return (
    <dialog ref={dialog} className="theory guide" aria-label="Guide to DJing" onClose={onClose} onPointerDown={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="guide-box">
        <nav className="guide-rail" aria-label="Pages of the guide">
          <p className="guide-name">How to DJ</p>
          <p className="guide-step" aria-hidden="true">{page.name}</p>
          <ol>{PAGES.map((p, i) => <li key={p.id}><button type="button" aria-current={i === here ? "step" : undefined} onClick={() => show(i)}><i aria-hidden="true">{i + 1}</i><span>{p.name}</span></button></li>)}</ol>
        </nav>
        <button type="button" className="btn guide-close" onClick={() => dialog.current?.close()}>Close <kbd>Esc</kbd></button>
        <div className="guide-sheet" ref={sheet} tabIndex={-1}>
          <div className="guide-say" key={page.id}><h2>{view.title}</h2>{view.text}</div>
          <div className="guide-meanings">{view.body}</div>
        </div>
        <footer className="guide-foot">
          <span />
          {here > 0 && <button type="button" className="btn" onClick={() => turn(-1)}>Back</button>}
          {PAGES[here + 1] && <button type="button" className="btn guide-next" onClick={() => turn(1)}>Next <kbd>→</kbd></button>}
        </footer>
      </div>
    </dialog>
  );
}
