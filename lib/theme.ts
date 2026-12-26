import { useSyncExternalStore } from "react";

export type ThemeId = "brass" | "midnight" | "verdigris" | "rosewood";

/** Colours used inside the 3D scene. The interface colours live in globals.css. */
export type StageColors = { home: string; signature: string; /** The other notes of the scale. */ plain: string; felt: string; lacquer: string; /** Stain on the guitar top. */ spruce: string };

export const THEMES: { id: ThemeId; name: string; stage: StageColors }[] = [
  { id: "brass", name: "Brass", stage: { home: "#d29a35", signature: "#4f93c8", plain: "#74b894", felt: "#5e1a1f", lacquer: "#101011", spruce: "#ffe9c9" } },
  { id: "midnight", name: "Midnight", stage: { home: "#3d6fe0", signature: "#e2673f", plain: "#4fbfae", felt: "#1c2f66", lacquer: "#0b0e16", spruce: "#3f5f9e" } },
  { id: "verdigris", name: "Verdigris", stage: { home: "#1f9a74", signature: "#dc7a2c", plain: "#a898e0", felt: "#0f4a3a", lacquer: "#0a100f", spruce: "#fff6e6" } },
  { id: "rosewood", name: "Rosewood", stage: { home: "#d47a45", signature: "#2f8f92", plain: "#b79fdc", felt: "#5a2018", lacquer: "#2a120c", spruce: "#b8562f" } },
];

const KEY = "musical-dive:theme";
let current: ThemeId | undefined;
const listeners = new Set<() => void>();

function read(): ThemeId {
  if (current) return current;
  try {
    const saved = localStorage.getItem(KEY);
    current = THEMES.find((t) => t.id === saved)?.id;
  } catch {
    // Storage is blocked: fall through to the default.
  }
  return (current ??= "brass");
}

export function setTheme(id: ThemeId) {
  current = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // The choice still lasts for this visit.
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useTheme = () => useSyncExternalStore(subscribe, read, () => "brass" as ThemeId);
