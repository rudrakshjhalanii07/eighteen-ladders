"use client";

import { useRef, useState, type ReactNode } from "react";
import { STROKE, TIHAIS, faster, kindOfStroke, readTheka, withTihai, type Cell, type Stroke, type TihaiId } from "@/lib/tabla";
import { TABLA_MODES, tabla, type TablaMode } from "@/lib/tabla-machine";
import { TUNINGS, type Tuning } from "@/lib/tabla-sounds";
import { taalById } from "@/lib/taals";
import { useLesson } from "./lesson";
import { useTaalPlayer } from "./taal-player";
import TaalSheet from "./TaalSheet";

/** How the tabla works, from the names of the strokes to the phrase that ends a round. Everything can be heard. */

export type TablaGuidePage = "modes" | "drums" | "words" | "cycle" | "speed" | "tihai" | "tunings";
const PAGES: { id: TablaGuidePage; name: string }[] = [
  { id: "modes", name: "Ways to play" }, { id: "drums", name: "The two drums" }, { id: "words", name: "Speaking it" }, { id: "cycle", name: "The cycle" },
  { id: "speed", name: "Speed" }, { id: "tihai", name: "Tihai" }, { id: "tunings", name: "Tunings" },
];
type Example = { id: string; name: string; tag?: string; text: string; cells: Cell[]; claps: string[]; bpm?: number; clap?: boolean };
const TEENTAL = taalById("teental");
const TEEN = readTheka(TEENTAL.theka);
const FOUR = ["X"];

const WORDS: Example[] = [
  { id: "dha", name: "Dha", tag: "Na + Ge", text: "Both drums at once, at the edge of the small one. The heaviest and most common word.", cells: readTheka("Dha - Dha -"), claps: FOUR },
  { id: "dhin", name: "Dhin", tag: "Tin + Ge", text: "Both drums, but the finger lands further in. Rounder than Dha.", cells: readTheka("Dhin - Dhin -"), claps: FOUR },
  { id: "pairs", name: "With and without bass", tag: "Dha Ta, Dhin Tin", text: "Take the left hand away from Dha and you get Ta, which is another name for Na. Take it from Dhin and you get Tin. The breathy “h” is the sound of the bass.", cells: readTheka("Dha Ta Dhin Tin"), claps: FOUR },
  { id: "trkt", name: "TiRaKiTa", tag: "four in one count", text: "Right, right, left, right, all closed. Spoken as one word and played as one gesture. It fills gaps and leads into the next stroke.", cells: readTheka("ti.ra.ki.ta Dha ti.ra.ki.ta Dha"), claps: FOUR, bpm: 72 },
  { id: "string", name: "TiTa KaTa GaDi GaNa", tag: "eight syllables", text: "The most famous phrase in Indian drumming, handed down from the pakhawaj. It starts closed and opens up in the second half.", cells: readTheka("ti.ta.ka.ta Ga.Di.Ga.Na Dha -"), claps: FOUR, bpm: 66 },
];
const CYCLES: Example[] = [
  { id: "sam", name: "Sam", tag: "×", text: "The first count, where everything meets. A soloist can wander for minutes, and the whole hall waits for the moment when singer and drum arrive on sam together.", cells: readTheka("Dha - - - | - - - - | - - - - | - - - -"), claps: TEENTAL.claps, clap: true },
  { id: "tali", name: "Tali, the claps", tag: "2 and 3", text: "Each section starts with a sign. A clap means weight. They are numbered, and sam is the first of them, so the next one is 2.", cells: readTheka("Dha - - - | Dha - - - | - - - - | Ta - - -"), claps: TEENTAL.claps, clap: true },
  { id: "khali", name: "Khali, the wave", tag: "0", text: "Khali means empty. The hand turns over without a sound, and around it the bass falls silent. That lightness tells everyone how far away sam is.", cells: TEEN, claps: TEENTAL.claps, clap: true },
  { id: "theka", name: "Theka", tag: "Dha Dhin Dhin Dha", text: "The basic set of syllables that belongs to a taal. You can name a taal from its theka alone, which is what the Ear mode asks you to do.", cells: TEEN, claps: TEENTAL.claps },
];
const SPEEDS: Example[] = ([[1, "Single", "thah", "One word on each count. The speed at which a taal is taught."], [2, "Double", "dugun", "Two words on each count, so the theka goes by twice before sam comes back."], [4, "Fourfold", "chaugun", "Four words on each count. The claps haven’t moved at all, though it feels like a different piece."]] as const)
  .map(([by, name, tag, text]) => ({ id: name, name, tag, text, cells: faster(TEEN, by), claps: TEENTAL.claps, bpm: 76, clap: true }));

export default function TablaGuide({ start, taalName, onMode, onClose }: { start: TablaGuidePage; taalName: string; onMode: (mode: TablaMode) => void; onClose: () => void }) {
  const [here, setHere] = useState(() => PAGES.findIndex((p) => p.id === start));
  const [example, setExample] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const { playing, play, tap, hush } = useTaalPlayer();
  const page = PAGES[here];
  const at = playing?.at ?? -1;

  function show(i: number) { hush(); setExample(null); setHere(i); sheet.current?.scrollTo(0, 0); }
  function turn(by: 1 | -1) {
    if (!PAGES[here + by]) return false;
    show(here + by);
    return true;
  }
  useLesson(dialog, sheet, turn);

  const listed = (items: { id: string; name: string; tag?: string; text: string; button?: string; kind?: string; run: () => void }[]) => (
    <ul className="facts meanings">
      {items.map((f) => {
        const on = playing?.id === f.id;
        return (
          <li key={f.id} data-on={on || undefined} data-tone={f.kind}>
            <h3>{f.name}{f.tag && <small>{f.tag}</small>}</h3>
            <div>{f.text}</div>
            <button type="button" className="btn" aria-label={on ? `Stop ${f.name}` : `${f.button ?? "Listen"}: ${f.name}`} onClick={on ? hush : f.run}>{on ? "Stop" : f.button ?? "Listen"}</button>
          </li>
        );
      })}
    </ul>
  );
  /** Examples to choose from, with the one being heard written out above them. */
  const examples = (all: Example[], rounds = 1) => {
    const now = all.find((e) => e.id === example) ?? all[0];
    return <><TaalSheet cells={now.cells} claps={now.claps} at={at} small />{listed(all.map((e) => ({ ...e, run: () => { setExample(e.id); play(e.id, [{ cells: e.cells, claps: e.claps, bpm: e.bpm ?? 100, rounds, clap: e.clap }]); } })))}</>;
  };
  const stroke = (s: Stroke) => ({ id: s, name: STROKE[s].name, tag: STROKE[s].keys.map((k) => k.toUpperCase()).join(" or "), text: STROKE[s].text, kind: kindOfStroke(s), button: "Strike it", run: () => tap(s, [{ stroke: s, t: 0 }]) });
  const ends = (id: TihaiId) => withTihai(TEEN, id);
  function hearTuning(id: Tuning) {
    play(id, [{ cells: readTheka("Dha Dhin Dhin Dha | Tin.Na Tun ti.ra.ki.ta Dha"), claps: ["X", "2"], bpm: 104, rounds: 1, tuning: id }]);
  }
  const tihai = TIHAIS.find((t) => t.id === example)?.id ?? "short";

  const pages: Record<TablaGuidePage, { title: string; text: ReactNode; body: ReactNode }> = {
    modes: {
      title: "Four ways to use the tabla",
      text: <p>All four start from the taal you have chosen, which is {taalName} right now. If you have never played, choose Learn.</p>,
      body: <>
        {listed(TABLA_MODES.map((m) => ({ id: m.id, name: m.name, text: m.more, button: "Try it", run: () => { dialog.current?.close(); onMode(m.id); } })))}
        <section><h3>Practise one hand at a time</h3><p>The Left hand and Right hand buttons at the bottom decide what the app plays. Switch one off and that hand is yours, while the app keeps the other going.</p></section>
      </>,
    },
    drums: {
      title: "Two drums, one for each hand",
      text: <>
        <p>On the right is the <b>dayan</b>, a small wooden drum tuned to a clear note. On the left is the <b>bayan</b>, a metal bowl with a deep voice that can slide. Together they are called the tabla.</p>
        <p>The black spot is a paste of rice or wheat starch and dark powder, built up in thin layers. It makes the middle of the skin heavier, and because of it the drum sings a note instead of thudding.</p>
        <p>Rest your left hand on D and F, and your right on J, K, L and the key beside it. Press two keys together for Dha and Dhin. Hold Shift for a soft stroke. You can also tap the drums, or use the white keys of a MIDI keyboard.</p>
      </>,
      body: <>
        <section><h3>Right hand</h3>{listed((["na", "tin", "tun", "te"] as const).map(stroke))}</section>
        <section><h3>Left hand</h3>{listed((["ge", "ka"] as const).map(stroke))}</section>
        <section><h3>Bend the bass</h3><p>Hold the large drum with a finger or the mouse and slide up or down while it rings. A player does this by pushing the wrist across the skin. It makes the drum sound as if it were talking.</p></section>
      </>,
    },
    words: {
      title: "A drum you can speak",
      text: <>
        <p>Every stroke has a syllable, called a bol, from the word for speaking. A teacher doesn’t write a rhythm down for you. They say it, you say it back, and only then do you play it.</p>
        <p>Say these along with the drum. The mouth learns faster than the hands.</p>
      </>,
      body: examples(WORDS, 2),
    },
    cycle: {
      title: "Time that goes round",
      text: <>
        <p>A beat in Western music comes in short bars. A taal is one longer circle, anywhere from six to sixteen counts here, and each count is called a matra. When the circle closes it starts again, for as long as the music lasts.</p>
        <p>The matras are grouped into sections. Listeners mark each one with their hands, and you can switch the claps on at the bottom of the page.</p>
      </>,
      body: examples(CYCLES),
    },
    speed: {
      title: "The same circle, said faster",
      text: <p>Tempo is how quickly the counts go by. Laya is a second kind of speed: how much you say in each count. Here is Teental at three of them, with the claps to hold on to. The buttons 1×, 2× and 4× do the same for the taal on the page.</p>,
      body: examples(SPEEDS),
    },
    tihai: {
      title: "Say it three times and land on one",
      text: <>
        <p>A tihai is a phrase played three times in a row, timed so that its very last stroke falls on sam. It breaks the pattern, builds up tension, and lets go of it all at once. It ends a solo, a song, or just a good round.</p>
        <p>It is arithmetic. Three phrases and two gaps have to fill the rest of the cycle exactly, so players work out beforehand where to begin.</p>
      </>,
      body: <>
        <TaalSheet cells={ends(tihai).cells} claps={TEENTAL.claps} from={ends(tihai).from} at={at} small />
        {listed(TIHAIS.map((t) => ({ ...t, tag: `from count ${ends(t.id).from + 1}`, run: () => { setExample(t.id); play(t.id, [{ cells: ends(t.id).cells, claps: TEENTAL.claps, bpm: 112, rounds: 1 }, { cells: TEEN, claps: TEENTAL.claps, bpm: 112, rounds: 1, land: true }]); } })))}
        <section><h3>Use it while you play</h3><p>Press Enter and the round ends with the chosen tihai. If it is already too late in the cycle, it comes in the next one. In a very short taal the long phrase doesn’t fit, so the quick one takes its place.</p></section>
      </>,
    },
    tunings: {
      title: "Three small drums",
      text: <>
        <p>The dayan is tuned to the home note of the singer or soloist. One drum can only be moved by a step or two, so players own several. The narrower the head, the higher the note.</p>
        <p>The pegs under the straps make large changes. For small ones, players tap the braid round the edge with a little hammer. You will often see it happen in the middle of a concert.</p>
      </>,
      body: listed(TUNINGS.map((t) => ({ id: t.id, name: t.name, text: t.more, run: () => hearTuning(t.id) }))),
    },
  };
  const view = pages[page.id];

  return (
    <dialog ref={dialog} className="theory guide" aria-label="Guide to the tabla" onClose={() => { tabla.quietTold(); onClose(); }} onPointerDown={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="guide-box">
        <nav className="guide-rail" aria-label="Pages of the guide">
          <p className="guide-name">How the tabla works</p>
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
