"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MOOD_ORDER, borrowersOf, dutiesOf, lead, listOf, moodOf, motion, partOf, read, stack, storyOf, wrap, type Step, type Voice } from "@/lib/harmony";
import { midiAt, shapeFor } from "@/lib/guitar";
import { GROUPS, PROGRESSIONS, groupFor, nameOfLoop, progressionById, type Progression } from "@/lib/progressions";
import { chordsOf, homeMidi, notesOf, roleName, scaleById, semitone, spell } from "@/lib/scales";
import { WORDS } from "@/lib/words";
import { ChordBoard, ChordKeys, ChordMap, ChordShape, type Sign, type Tile } from "./ChordBoard";
import { Choice } from "./controls";
import { ChordBoxes, ChordNeck, handMove, repeatsOf, type Shape } from "./Fretboard";
import { KEYS, PlayButton, useLesson, usePlayer } from "./lesson";

/** A guide to chords. It starts with the chords of the chosen scale, one idea to a page, and ends at the progressions that have names. */

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
type Page = { id: string; /** Its place in the list of steps. Pages in a row may share one. */ step: string; part?: number };
const page = (id: string, step: string, part?: number): Page => ({ id, step, part });

const FAMILY = [page("meet", "Meet the chords"), page("made", "How a chord is made"), page("mood", "Bright and dark"), page("home", "Home and away"), page("order", "Put them in order"), page("famous", "Famous progressions")];
/** Twelve notes make no chords of their own, so there is less to tell. */
const BARE = [page("bare", "Meet the chords"), page("famous", "Famous progressions")];
const pagesOf = (song: Progression) => [
  page("listen", "What it is"), page("numbers", "Its numbers"), ...song.walk.map((_, i) => page(`walk${i}`, "Chord by chord", i)),
  page("notes", "How the notes move"), page("origin", "Where it comes from"), page("change", "Change it a little"), page("next", "Where it can lead"),
];

/** Short notes side by side under the picture. */
function Facts({ items }: { items: { key: string; name: string; tag?: string; text: ReactNode; tone?: string; on?: boolean }[] }) {
  return <ul className="facts">{items.map((f) => <li key={f.key} data-tone={f.tone} data-on={f.on || undefined}><h3>{f.name}{f.tag && <small>{f.tag}</small>}</h3><div>{f.text}</div></li>)}</ul>;
}

/** A text in which one word at a time can be tapped to see what it means. */
function Explained({ texts }: { texts: string[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const seen = new Set<string>();
  const mark = (text: string): ReactNode[] => {
    const hits = WORDS.flatMap((w) => { const m = w.find.exec(text); return m && !seen.has(w.means) ? [{ at: m.index, word: m[0], means: w.means }] : []; }).sort((a, b) => a.at - b.at || b.word.length - a.word.length);
    const out: ReactNode[] = [];
    let from = 0;
    for (const h of hits) {
      if (h.at < from) continue;
      seen.add(h.means);
      const end = h.at + h.word.length;
      // Punctuation stays on the line of its word.
      const [mark] = /^[.,;:?!”)]*/.exec(text.slice(end))!;
      out.push(text.slice(from, h.at), <span key={h.at} className="word-box"><button type="button" className="word" aria-expanded={open === h.means} onClick={() => setOpen(open === h.means ? null : h.means)}>{h.word}</button>{mark}</span>);
      from = end + mark.length;
    }
    return [...out, text.slice(from)];
  };
  return <>{texts.map((t) => { const body = mark(t); return <div key={t}><p>{body}</p>{open && WORDS.some((w) => w.means === open && w.find.test(t)) && <p className="meaning" role="status">{open}</p>}</div>; })}</>;
}

export default function Progressions({ scaleId, loop, guitar, root: startRoot, onPlay, onClose }: {
  scaleId: string;
  /** Whether the lesson was opened from the guitar. Then chords are shown and played on its neck. */
  guitar: boolean;
  /** The chords the app is looping, as positions in the scale. */
  loop: number[];
  root: number; onPlay: (loop: { scale: string; chords: number[] }, root: number) => void; onClose: () => void;
}) {
  /** The progression being learned. Without one, the lesson is about the scale's own chords. */
  const [songId, setSongId] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  /** The chord in view, as a position on the board. */
  const [now, setNow] = useState<number | null>(null);
  const [root, setRoot] = useState(startRoot);
  const [group, setGroup] = useState<string>(() => groupFor(scaleId));
  const [variation, setVariation] = useState(0);
  const [move, setMove] = useState(0);
  /** Whether variations and key changes show their notes instead of the way home. */
  const [noted, setNoted] = useState(false);
  const { playing, hush, perform } = usePlayer();
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  const scale = scaleById(scaleId);
  const chords = chordsOf(scale, startRoot);
  const names = spell(startRoot, scale.degrees);
  const title = `${names[0]} ${scale.name.toLowerCase()}`;
  const family = chords.length > 1 ? FAMILY : BARE;
  const song = songId ? progressionById(songId) : null;
  const pages = song ? pagesOf(song) : family;
  const here = pages[at];
  const steps = [...new Set(pages.map((p) => p.step))];

  // Sound -----------------------------------------------------------------

  const strum = guitar || undefined;
  const press = (i: number) => (guitar ? shapeFor(chords[i].pcs).map(midiAt) : stack(scale, chords[i], i, homeMidi(startRoot)));
  /** Plays chords of the scale, and points at them on the board. */
  function playOwn(line: number[], places = line.map((_, i) => i)) {
    perform("all", line.map((c, i) => ({ t: i * 0.95, midis: press(c), strum, run: () => setNow(places[i]) })), 1.6);
  }
  const strikeOwn = (i: number, place = i) => { setNow(place); perform("one", [{ t: 0, midis: press(i), strum }], 1.2); };

  /** A chord as its voices lie on the note map, over its root. */
  const pcsOf = (c: Step) => c.notes.map((n) => wrap(root + n.step));
  const sound = (c: Step, v: Voice[]) => (guitar ? shapeFor(pcsOf(c)).map(midiAt) : [40 + wrap(root + c.root - 40), ...v.flatMap((x) => (x ? [homeMidi(root) + x.place] : []))]);
  const shapeIn = (c: Step): Shape => { const pcs = pcsOf(c); return { name: c.name, spots: shapeFor(pcs).map((s) => { const n = pcs.indexOf(midiAt(s) % 12); return { ...s, name: c.notes[n].name, tone: n }; }) }; };
  function play(line: Step[], from = 0, to = line.length) {
    const voices = lead(line);
    const gap = line.length > 10 ? 0.8 : 1.05;
    perform("all", line.slice(from, to).map((c, i) => ({ t: i * gap, midis: sound(c, voices[from + i]), strum, run: () => setNow(from + i) })), 1.8);
  }
  const strike = (line: Step[], i: number) => { setNow(i); perform("one", [{ t: 0, midis: sound(line[i], lead(line)[i]), strum }], 1.2); };
  function playPart(about: Progression, part: number) { play(read(about.chords, root, about.scale), about.walk[part].at, about.walk[part + 1]?.at); }

  // Finding the way -------------------------------------------------------

  function show(i: number, about = song) {
    hush();
    setAt(i);
    setNow(null);
    setVariation(0);
    setMove(0);
    // The chords of a progression sound as you walk through them.
    const { part } = (about ? pagesOf(about) : family)[i];
    if (about && part !== undefined) playPart(about, part);
  }
  function open(id: string) { setSongId(id); show(0, progressionById(id)); }
  function leave() { setSongId(null); setRoot(startRoot); show(family.length - 1, null); }
  function turn(by: 1 | -1) {
    const there = !!pages[at + by];
    if (there) show(at + by);
    return there;
  }
  useLesson(dialog, sheet, turn);
  useEffect(() => { sheet.current?.scrollTo(0, 0); }, [songId, at]);

  // Pages about the scale's own chords ------------------------------------

  type Sheet = { title: string; text: ReactNode; stage?: ReactNode; /** Lets the instrument take the free height. */ fill?: boolean; play?: { label: string; run: () => void }; more?: ReactNode };
  const count = COUNT[chords.length] ?? `${chords.length}`;
  const duties = dutiesOf(scale, chords, startRoot);
  const own = (i: number): Tile => ({ key: `${i}`, name: chords[i].name, at: i, duty: duties[i], label: `Play ${chords[i].full}` });
  const row = chords.map((_, i) => own(i));

  const floor = Math.floor(homeMidi(startRoot) / 12) * 12;
  const heldAs = (i: number): Shape => {
    const { name, pcs, tones } = chords[i];
    return { name, spots: shapeFor(pcs).map((s) => { const tone = tones.findIndex((t) => t.pc === midiAt(s) % 12); return { ...s, name: tones[tone].name, tone }; }) };
  };
  /** The chord in view on the instrument. Before one is picked, it is the first. */
  const closeUp = (i: number) => {
    const c = chords[i];
    const about = `${c.full}. ${moodOf(c).name}. Notes: ${c.tones.map((t) => t.name).join(", ")}.`;
    if (guitar) { const shape = heldAs(i); return <ChordNeck about={`${about} ${repeatsOf(shape)}`} shape={shape} />; }
    return <ChordKeys name={c.name} from={floor} about={about} notes={press(i).map((midi) => { const t = c.tones.find((x) => x.pc === midi % 12)!; return { midi, name: t.name, root: t === c.tones[0] }; })} />;
  };

  function familySheet(): Sheet {
    if (here.id === "bare") {
      return {
        title: "These twelve notes have no chords of their own",
        text: <p>A chord is a few notes played at the same time. Other scales leave notes out, and that decides which chords fit. {title} keeps all twelve, so nothing is ruled out. The app gives you one open chord on home, {chords[0].name}.</p>,
        stage: <><ChordBoard tiles={row} span={3} now={now} onStrike={(i) => strikeOwn(i)} />{closeUp(0)}</>,
        play: { label: "Play it", run: () => playOwn([0]) },
      };
    }
    if (here.id === "meet") {
      return {
        title: `The ${count} chords of ${title}`,
        text: <p>A chord is a few notes played at the same time. These {count} use only the notes of {title}. They are the same ones you see at the bottom of the app. Tap one to hear it{guitar ? " and see how to hold it. If it takes many strings, look at the colours: the same few notes keep coming back" : ""}.</p>,
        fill: true,
        stage: <><ChordBoard tiles={row} span={row.length} now={now ?? 0} onStrike={(i) => strikeOwn(i)} />{closeUp(now ?? 0)}</>,
        play: { label: `Play all ${count}`, run: () => playOwn(chords.map((_, i) => i)) },
      };
    }
    if (here.id === "made") {
      const from = now ?? 0;
      const notes = notesOf(scale, startRoot).slice(0, -1);
      const c = chords[from];
      const plain = chords.every((x, i) => x.name.startsWith(names[i]) && !x.name.includes(" "));
      const run = Array.from({ length: Math.min(notes.length + 4, 12) }, (_, i) => notes[i % notes.length].name);
      return {
        title: "Take a note, skip a note",
        text: <><p>Start on any note of the scale. Skip the next one, take one, skip one, take one. Those three notes are your chord.</p><p>Why skip? Two notes side by side tend to rub against each other. Leaving one out between them gives each note room, and the three blend into one sound.</p>{!(guitar && plain) && <p>{plain ? `There are ${count} notes to start on, so there are ${count} chords. Each is named after its starting note.` : "In this scale, some of these turn out to be a familiar chord with a different note at the bottom, so the name can differ from the note you start on."}</p>}{guitar && <p>On the guitar a chord often covers more than three strings. The extra ones add no new notes. They repeat the same three, higher or lower, which makes the chord sound fuller.</p>}</>,
        stage: (
          <div className="making">
            <div className="making-notes" role="group" aria-label="Start on a note" style={{ "--count": run.length } as React.CSSProperties}>
              {run.map((n, i) => {
                const pick = [0, 2, 4].includes(i - from) ? c.tones.findIndex((t) => t.name === n) : -1;
                return <button key={i} type="button" disabled={i >= notes.length} data-pick={pick < 0 ? undefined : pick} aria-label={i < notes.length ? `Start on ${n}` : n} onClick={() => strikeOwn(i)}><b>{n}</b></button>;
              })}
            </div>
            {!guitar && <p className="making-sum"><span>{[0, 2, 4].map((n) => names[(from + n) % names.length]).join(" + ")}</span> = <b>{c.name}</b>{c.name.includes("/") && <small>{c.about}</small>}</p>}
            {guitar && <ChordNeck shape={heldAs(from)} about={`${[0, 2, 4].map((n) => names[(from + n) % names.length]).join(" + ")}. ${repeatsOf(heldAs(from))}`} />}
            <Facts items={c.tones.map((t, i) => ({ key: `${i}`, name: t.name, tag: i ? `${roleName(t.degree)}, ${wrap(t.pc - c.tones[0].pc)} half steps up` : "Root", text: partOf(t.degree), tone: ["home", "signature", "plain"][i] }))} />
          </div>
        ),
        play: { label: `Play ${c.name}`, run: () => strikeOwn(from) },
      };
    }
    if (here.id === "mood") {
      const moods = MOOD_ORDER.map((id) => ({ id, all: chords.flatMap((c, i) => (moodOf(c).id === id ? [i] : [])) })).filter((m) => m.all.length);
      const gap = 0.35;
      let place = 0;
      const signs = moods.map((m) => { const sign = { name: moodOf(chords[m.all[0]]).name, at: place, count: m.all.length }; place += m.all.length + gap; return sign; });
      const span = place - gap;
      const spots = new Map(moods.flatMap((m, g) => m.all.map((i, n) => [i, signs[g].at + n])));
      return {
        title: moods.length > 1 ? "Every chord has a mood" : "They all share one mood",
        text: <><p>The gaps between its notes decide how a chord sounds. The letters after its name tell you which sound to expect.</p><p>Tap a few and compare them.</p></>,
        stage: (
          <>
            <ChordBoard tiles={row.map((t, i) => ({ ...t, at: spots.get(i)! }))} span={span} signs={signs} now={now} onStrike={(i) => strikeOwn(i)} />
            <Facts items={moods.map((m) => {
              const c = chords[m.all[0]];
              const gaps = c.tones.slice(1).map((t, i) => wrap(t.pc - c.tones[i].pc));
              return { key: m.id, name: moodOf(c).title, tag: moodOf(c).name, on: now !== null && m.all.includes(now), text: <>{moodOf(c).means}{m.id !== "mixed" && ` From the root: ${gaps.join(" half steps up, then ")}${gaps.length > 1 ? "" : " half steps up"}.`}</> };
            })} />
            {closeUp(now ?? moods[0].all[0])}
          </>
        ),
        play: { label: moods.length > 1 ? "Hear one of each" : "Hear a few", run: () => { const line = moods.length > 1 ? moods.map((m) => m.all[0]) : moods[0].all.slice(0, 3); playOwn(line, line); } },
      };
    }
    if (here.id === "home") {
      const pulls = duties.flatMap((d, i) => (d === "pull" ? [i] : []));
      const strong = pulls.includes(4) ? 4 : pulls[0];
      const away = duties[3] === "away" ? 3 : duties.findIndex((d) => d === "away");
      const trip = [0, away, strong ?? -1, 0].filter((i) => i >= 0);
      const reach = guitar ? "fret" : "piano key";
      const aways = duties.flatMap((d, i) => (d === "away" ? [i] : []));
      const near = aways.filter((i) => chords[i].pcs.filter((pc) => chords[0].pcs.includes(pc)).length > 1);
      const beside = (by: number) => pulls.flatMap((i) => chords[i].tones).find((t) => wrap(t.pc - startRoot) === by)?.name;
      const leans = [[11, "below"], [1, "above"]].flatMap(([by, side]) => { const n = beside(by as number); return n ? [`${n} is one ${reach} ${side} ${names[0]}`] : []; });
      const calm = ["major", "minor", "open"].includes(moodOf(chords[0]).id);
      return {
        title: "One chord feels like home",
        text: (
          <>
            <p>The chord {chords[0].name} is built on {names[0]}, the note the scale starts from. {calm ? "Music can rest there." : "It is a tense chord, so in this scale even home isn't quite restful."} Any other chord means you have left.</p>
            <p>{strong === undefined ? "Play the trip below and notice how softly it lands. Nothing pushes you home here." : `Try it: play ${chords[strong].name} and stop. It feels like an unfinished sentence. Now play ${chords[0].name}, and the sentence ends. That push and release is what moves music along.`}</p>
          </>
        ),
        stage: (
          <>
            <ChordBoard tiles={row} span={row.length} floors now={now} onStrike={(i) => strikeOwn(i)} />
            <Facts items={[
              { key: "home", name: "Home", tag: chords[0].name, tone: "home", on: now === 0, text: calm ? "The place to rest. Most songs end here, and many start here, because nothing asks to go on." : "As close to rest as this scale gets. It is where you come back to, even if it keeps some tension." },
              ...(aways.length ? [{ key: "away", name: "Away", tag: aways.map((i) => chords[i].name).join(", "), on: now !== null && duties[now] === "away", text: `You have left, but nothing is urgent.${near.length ? ` ${listOf(near.map((i) => chords[i].name))} ${near.length > 1 ? "share" : "shares"} two notes with ${chords[0].name}, so ${near.length > 1 ? "they are" : "it is"} the gentlest way out.` : ""}` }] : []),
              { key: "pull", name: "Pulls home", tag: pulls.map((i) => chords[i].name).join(", ") || "none here", tone: "signature", on: now !== null && duties[now] === "pull", text: leans.length ? `Tension. ${leans.join(", and ")}. A note that close wants to slide over, and your ear waits for it.` : `A chord pulls when it has a note one ${reach} away from ${names[0]}. No chord in this scale does that without sharing notes with home, so it drifts.` },
            ]} />
          </>
        ),
        play: { label: "Leave and come home", run: () => playOwn(trip, trip) },
      };
    }
    if (here.id === "order") {
      const line = loop.filter((i) => chords[i]);
      const known = nameOfLoop(scaleId, loop);
      const story = storyOf(line, chords, duties, startRoot);
      const scene = now === null ? -1 : story.findLastIndex((x) => x.at <= now);
      const last = duties[line[line.length - 1]];
      return {
        title: "Chords in an order are a progression",
        text: <><p>That is all the word means: which chord comes first, which comes next. The order matters because each chord changes how the next one feels. This is the one the app is looping in {title}, with its chords underlined at the bottom of the app.</p><p>Each chord lasts one bar, a count of four. After the last one it starts again. {last === "pull" ? "It ends on a chord that pulls home, so the restart feels natural." : last === "home" ? "It ends at home, takes a breath, and sets off once more." : "It ends away from home, so it slips back to the start without a full stop."}</p>{known && <p>Musicians have a name for this one: <button type="button" className="word" onClick={() => open(known.id)}>{known.name.toLowerCase()}</button></p>}</>,
        stage: <><ChordBoard tiles={line.map((c, i) => ({ ...own(c), key: `${i}`, at: i }))} span={line.length} floors path now={now} onStrike={(i) => strikeOwn(line[i], i)} /><Facts items={story.map((x, i) => ({ key: `${i}`, name: x.name, tag: `${i + 1}`, text: x.text, on: i === scene, tone: duties[line[x.at]] === "pull" ? "signature" : duties[line[x.at]] === "home" ? "home" : undefined }))} /></>,
        play: { label: "Play the progression", run: () => playOwn(line) },
        more: <button type="button" className="btn" onClick={(e) => { onPlay({ scale: scaleId, chords: loop }, startRoot); e.currentTarget.closest("dialog")?.close(); }}>Play along with it</button>,
      };
    }
    return {
      title: "Some progressions became famous",
      text: <p>People used them so often that they got names. You don&apos;t need to know any of them. Pick a style, listen, and open the one you like.</p>,
      stage: (
        <div className="famous">
          <Choice label="Style" options={GROUPS.map((g) => ({ id: g as string, name: g }))} value={group} onChange={(g) => { hush(); setGroup(g); }} />
          <ul>
            {PROGRESSIONS.filter((p) => p.family === group).map((p) => {
              const line = read(p.chords, startRoot, p.scale);
              const on = playing?.id === p.id;
              const voices = lead(line);
              return (
                <li key={p.id}>
                  <h3>{p.name}</h3>
                  <p>{p.plain}</p>
                  <ChordShape chords={line} />
                  <div>
                    <button type="button" className="btn" aria-label={`${on ? "Stop" : "Listen to"} ${p.name}`} onClick={() => (on ? hush() : perform(p.id, line.map((c, i) => ({ t: i * 0.95, midis: sound(c, voices[i]), strum })), 1.6))}>{on ? "Stop" : "Listen"}</button>
                    <button type="button" className="btn" aria-label={`Learn ${p.name}`} onClick={() => open(p.id)}>Learn it</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ),
    };
  }

  // Pages about one progression -------------------------------------------

  function songSheet(song: Progression): Sheet {
    const main = read(song.chords, root, song.scale);
    const keyName = (id: string, step = 0) => `${spell(wrap(root + step), scaleById(id).degrees)[0]} ${scaleById(id).name.toLowerCase()}`;
    const tiles = (line: Step[], sub = true): Tile[] => line.map((c, i) => ({ key: `${i}`, name: c.name, sub: sub ? c.number : undefined, at: i, duty: c.duty, label: `Play ${c.name}` }));
    const board = (line: Step[], sub = true, extra: Partial<Parameters<typeof ChordBoard>[0]> = {}) => <ChordBoard tiles={tiles(line, sub)} span={line.length} floors path now={now} onStrike={(i) => strike(line, i)} {...extra} />;
    const ladders = (line: Step[], signs?: Sign[]) => {
      const voices = lead(line);
      const i = now ?? 0;
      if (guitar) {
        const shapes = line.map(shapeIn);
        return (
          <>
            <ChordBoxes shapes={shapes} now={i} signs={signs} onStrike={(n) => strike(line, n)} />
            <div className="map-foot">
              <p className="map-say"><b>{line[i].name}</b> {handMove(shapes[i - 1], shapes[i])}</p>
              <p className="theory-key"><span data-kind="plain">Already there</span><span data-kind="signature">New place</span></p>
            </div>
          </>
        );
      }
      return (
        <>
          <ChordMap chords={line} voices={voices} now={i} playing={playing?.id === "all"} signs={signs} onStrike={(n) => strike(line, n)} />
          <div className="map-foot">
            <p className="map-say"><b>{line[i].name}</b> {i ? motion(line, voices, i) : "Start here."}</p>
            <p className="theory-key"><span data-kind="home">Home note</span><span data-kind="signature">Moved to get here</span></p>
          </div>
        </>
      );
    };
    /** A chord on the instrument. On the piano, its notes are where the map has them. */
    const keysOf = (line: Step[], i: number) => {
      const c = line[i];
      const base = homeMidi(root);
      const about = `${{ home: "Home", away: "Away from home", pull: "Pulls home" }[c.duty]}. Notes: ${c.notes.map((n) => n.name).join(", ")}.`;
      if (guitar) return <ChordNeck shape={shapeIn(c)} about={about} />;
      return <ChordKeys name={c.name} from={Math.floor(base / 12) * 12} about={about} notes={lead(line)[i].flatMap((v) => (v ? [{ midi: base + v.place, name: c.notes[v.note].name, root: !v.note }] : []))} />;
    };
    /** The way home, or the notes for those who want to look closer. */
    const either = (line: Step[], signs?: Sign[]) => (
      <>
        {noted ? ladders(line, signs) : board(line, true, { signs })}
        <button type="button" className="btn notes-switch" onClick={() => setNoted(!noted)}>{guitar ? (noted ? "Hide the shapes" : "Show the shapes") : noted ? "Hide the notes" : "Show the notes"}</button>
      </>
    );
    const along = song.loop && <button type="button" className="btn" onClick={(e) => { onPlay(song.loop!, root); e.currentTarget.closest("dialog")?.close(); }}>Play along with it</button>;
    const whole = { label: "Play the progression", run: () => play(main) };

    if (here.id === "listen") return { title: song.name, text: <p>{song.plain}</p>, stage: <>{board(main, false)}<Facts items={[
      { key: "from", name: "Where it's from", text: song.place },
      { key: "chords", name: "What you need", text: `${(COUNT[new Set(main.map((c) => c.name)).size] ?? "").replace(/^./, (x) => x.toUpperCase())} different chords: ${listOf([...new Set(main.map((c) => c.name))])}.` },
      { key: "heard", name: "Listen for it in", text: song.heard[0] },
    ]} /></>, play: whole, more: along };
    if (here.id === "numbers") {
      // An example that shows the counting: a chord away from home.
      const c = main.find((x) => x.duty !== "home" && x.number.length < 2) ?? main[0];
      const order = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh"][Number(c.number)];
      const guests = borrowersOf(main, song.scale);
      const key = keyName(song.scale);
      const outside = !guests.length ? `Every chord here uses only the notes of ${key}.`
        : guests.length > 3 ? `Most of the colour comes from outside ${key}: ${listOf(guests.map((g) => g.name))} all borrow notes that aren't in it.`
        : `Not everything here belongs to ${key}: ${listOf(guests.map((g) => `${g.name} borrows ${listOf(g.notes)}`))}.`;
      return {
        title: main.length > 8 ? "Each chord has a number" : main.map((x) => x.number).join("  "),
        text: <><p>Musicians count chords up from home. {c.notes[0].name} is the {order} note of the scale, so {c.name} is chord {c.number}. The numbers stay the same wherever you start. Choose another home and see.</p><p className="outside">{outside}</p><Explained texts={[song.formula]} /></>,
        stage: (
          <>
            {board(main)}
            <div className="cells homes" role="group" aria-label="Home note">
              {KEYS.map((pc) => <button key={pc} type="button" aria-pressed={pc === root} onClick={() => { hush(); setNow(null); setRoot(pc); }}>{spell(pc, scaleById(song.scale).degrees)[0]}</button>)}
            </div>
          </>
        ),
        play: whole,
      };
    }
    if (here.part !== undefined) {
      const part = song.walk[here.part];
      const end = song.walk[here.part + 1]?.at ?? main.length;
      return {
        title: part.title,
        text: <Explained key={here.id} texts={[part.text]} />,
        stage: <>{board(main, true, { tiles: tiles(main).map((t, i) => ({ ...t, dim: i < part.at || i >= end })) })}{keysOf(main, now !== null && now >= part.at && now < end ? now : part.at)}</>,
        play: { label: end - part.at > 1 ? "Play these chords" : "Play this chord", run: () => playPart(song, here.part!) },
        more: <button type="button" className="btn" onClick={() => play(main)}>Play them all</button>,
      };
    }
    if (here.id === "notes") {
      return {
        title: guitar ? "What your hand does" : "Your hand hardly has to move",
        text: guitar ? <p>Each box is a piece of the neck, with the thickest string on the left. A dot is a finger, numbered from the index. Pale dots were already in place in the chord before, and blue ones are new. Rings are open strings, and × means don&apos;t play it.</p> : <p>Each small ladder is a chord, and its rungs are the notes, low to high. Follow the lines: some notes stay where they are, and the blue ones move to a neighbour. That is what makes chords flow.</p>,
        stage: <>{ladders(main)}{keysOf(main, now ?? 0)}</>,
        play: whole,
      };
    }
    if (here.id === "origin") {
      return {
        title: song.headline,
        text: <div className="guide-story"><div><p className="guide-place">{song.place}</p><Explained key={song.id} texts={song.origin} /></div><div><h3>Where you may have heard it</h3><ul className="guide-heard">{song.heard.map((h) => <li key={h}>{h}</li>)}</ul></div></div>,
        stage: board(main),
        play: whole,
      };
    }
    if (here.id === "change") {
      const all = [{ name: "The original", chords: song.chords, text: "This is the version you know. Play it, then pick another and compare." }, ...song.variations];
      const lines = all.map((v) => read(v.chords, root, song.scale));
      return {
        title: "Swap a chord and listen",
        text: <><Choice label="Version" className="picks" options={all.map((v, i) => ({ id: `${i}`, name: v.name }))} value={`${variation}`} onChange={(i) => { setVariation(+i); play(lines[+i]); }} /><Explained key={variation} texts={[all[variation].text]} /></>,
        stage: either(lines[variation]),
        play: { label: "Play this version", run: () => play(lines[variation]) },
      };
    }
    const shift = song.moves[move];
    const lines = song.moves.map((m) => read(m.chords, root, song.scale, m));
    const line = lines[move];
    const turnAt = line.findIndex((c) => c.late);
    const [before, later] = [keyName(song.scale), keyName(shift.scale, semitone(shift.home))];
    const goal = shift.to && shift.to !== song.id ? progressionById(shift.to) : null;
    return {
      title: "Let it lead somewhere new",
      text: <><Choice label="Way on" className="picks" options={song.moves.map((m, i) => ({ id: `${i}`, name: m.name }))} value={`${move}`} onChange={(i) => { setMove(+i); play(lines[+i]); }} /><Explained key={move} texts={[shift.text]} /></>,
      stage: either(line, before === later ? [{ name: before, at: 0, count: line.length }] : [{ name: before, at: 0, count: turnAt }, { name: later, at: turnAt, count: line.length - turnAt, tone: "signature" }]),
      play: { label: "Play the change", run: () => play(line) },
      more: goal ? <button type="button" className="btn" onClick={() => open(goal.id)}>Learn {goal.name.toLowerCase()}</button> : along,
    };
  }

  const view = song ? songSheet(song) : familySheet();
  const next = pages[at + 1];
  const parts = pages.filter((p) => p.step === here.step);
  const step = steps.indexOf(here.step);

  return (
    <dialog ref={dialog} className="theory guide" aria-label={song ? `Lesson: ${song.name}` : `Lesson: the chords of ${title}`} onClose={onClose} onPointerDown={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="guide-box">
        <nav className="guide-rail" aria-label="Steps of the lesson">
          {song && <button type="button" className="guide-back" onClick={leave}>← All progressions</button>}
          <p className="guide-name">{song ? song.name : `Chords of ${title}`}</p>
          <p className="guide-step" aria-hidden="true">{here.step}</p>
          <ol>
            {steps.map((s, i) => (
              <li key={s}><button type="button" aria-current={i === step ? "step" : undefined} data-done={i < step || undefined} onClick={() => show(pages.findIndex((p) => p.step === s))}><i aria-hidden="true">{i + 1}</i><span>{s}</span></button></li>
            ))}
          </ol>
        </nav>
        <button type="button" className="btn guide-close" onClick={() => dialog.current?.close()}>Close <kbd>Esc</kbd></button>
        <div className="guide-sheet" ref={sheet} tabIndex={-1}>
          <div className="guide-say" key={`${songId}-${here.id}`}>
            {parts.length > 1 && <p className="guide-part">{here.part! + 1} of {parts.length}</p>}
            <h2>{view.title}</h2>
            {view.text}
          </div>
          {view.stage && <div className="guide-stage" data-fill={view.fill || undefined}>{view.stage}</div>}
        </div>
        <footer className="guide-foot">
          {view.play && <PlayButton on={playing?.id === "all"} label={view.play.label} onStart={view.play.run} onStop={hush} />}
          {view.more}
          <span />
          {at > 0 && <button type="button" className="btn" onClick={() => turn(-1)}>Back</button>}
          {next ? <button type="button" className="btn guide-next" onClick={() => turn(1)}>Next <kbd>→</kbd></button> : song && <button type="button" className="btn guide-next" onClick={leave}>Choose another</button>}
        </footer>
      </div>
    </dialog>
  );
}
