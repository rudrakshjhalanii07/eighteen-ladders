import { useSyncExternalStore } from "react";

/** Best juggling run per scale id, kept in this browser. */
type Records = Record<string, number>;
const KEY = "musical-dive:best";
const EMPTY: Records = {};
let cache: Records | undefined;
const listeners = new Set<() => void>();

function read(): Records {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Records;
  } catch {
    cache = {};
  }
  return cache;
}

export function saveBest(id: string, catches: number) {
  const now = read();
  if (catches <= (now[id] ?? 0)) return;
  cache = { ...now, [id]: catches };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Private browsing: the record still lasts for this visit.
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useRecords = () => useSyncExternalStore(subscribe, read, () => EMPTY);
