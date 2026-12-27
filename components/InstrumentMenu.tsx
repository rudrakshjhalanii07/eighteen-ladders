"use client";

import { useEffect, useRef, useState } from "react";
import type { Instrument } from "@/lib/stage";

const ITEMS: { id: Instrument; name: string; note: string }[] = [
  { id: "piano", name: "Piano", note: "18 scales" },
  { id: "guitar", name: "Guitar", note: "18 scales on the neck" },
  { id: "flute", name: "Flute", note: "Bansuri and concert" },
  { id: "drums", name: "Drums", note: "18 beats" },
  { id: "tabla", name: "Tabla", note: "18 taals" },
  { id: "dj", name: "DJ console", note: "18 moves" },
];

/** The name of the instrument in view. It opens into the list of all of them. */
export default function InstrumentMenu({ value, onPick }: { value: Instrument; onPick: (id: Instrument) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>("[aria-checked=true]")?.focus();
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [open]);

  function close() { setOpen(false); button.current?.focus(); }
  function onKey(e: React.KeyboardEvent) {
    if (!open) return;
    // While the menu is open the keys belong to it, not to the instrument.
    e.stopPropagation();
    if (e.key === "Escape" || e.key === "Tab") { close(); return; }
    const by = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    const items = [...(box.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? [])];
    items[(items.indexOf(document.activeElement as HTMLElement) + by + items.length) % items.length]?.focus();
  }

  return (
    <div className="switcher" ref={box} onKeyDown={onKey}>
      <button ref={button} type="button" className="switcher-now" aria-haspopup="menu" aria-expanded={open} aria-label={`Instrument: ${ITEMS.find((i) => i.id === value)?.name}`} title="Change instrument ([ and ] keys, or swipe)" onClick={() => setOpen(!open)}>
        <span>{ITEMS.find((i) => i.id === value)?.name}</span>
        <svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div className="switcher-list" role="menu" aria-label="Instruments">
          {ITEMS.map((i) => (
            <button key={i.id} type="button" role="menuitemradio" aria-checked={i.id === value} onClick={(e) => { setOpen(false); if (e.detail === 0) button.current?.focus(); onPick(i.id); }}>
              <b>{i.name}</b><span>{i.note}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
