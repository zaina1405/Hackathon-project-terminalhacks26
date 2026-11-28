// Sam's look and unlock progress. Stored in the browser; swap for the backend later.
import { useSyncExternalStore } from "react";

export type Slot = "head" | "face" | "neck";
export interface Item { id: string; slot: Slot; name: string; level: number; note?: string }
export interface Palette { id: string; name: string; light: string; mid: string; dark: string; level: number }
export interface Theme { id: string; name: string; level: number; swatch: string; bg: string; card: string; blurb: string }

export const XP_PER_LEVEL = 100;
/** Each finished session adds its overall score as XP. */
export const xpFrom = (scores: number[]) => scores.reduce((a, s) => a + (Number.isFinite(s) ? Math.max(0, Math.min(100, s)) : 0), 0);
export const levelFor = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;

export const items: Item[] = [
  { id: "glasses", slot: "face", name: "Study glasses", level: 1 },
  { id: "scarf", slot: "neck", name: "Cozy scarf", level: 2 },
  { id: "beanie", slot: "head", name: "Beanie", level: 2 },
  { id: "headphones", slot: "head", name: "Headphones", level: 3 },
  { id: "bowtie", slot: "neck", name: "Bow tie", level: 4 },
  { id: "shades", slot: "face", name: "Cool shades", level: 5 },
  { id: "gradcap", slot: "head", name: "Grad cap", level: 6 },
  { id: "wizard", slot: "head", name: "Wizard hat", level: 8 },
  { id: "crown", slot: "head", name: "Crown", level: 10 },
  { id: "medal", slot: "neck", name: "Gold medal", level: 99, note: "Score 90+ in a session" },
];

export const palettes: Palette[] = [
  { id: "classic", name: "Classic", light: "oklch(0.97 0.1 100)", mid: "oklch(0.88 0.17 92)", dark: "oklch(0.74 0.16 72)", level: 1 },
  { id: "mint", name: "Mint", light: "oklch(0.97 0.06 160)", mid: "oklch(0.86 0.12 165)", dark: "oklch(0.7 0.12 170)", level: 2 },
  { id: "bubblegum", name: "Bubblegum", light: "oklch(0.96 0.05 350)", mid: "oklch(0.84 0.11 355)", dark: "oklch(0.7 0.14 0)", level: 3 },
  { id: "sky", name: "Sky", light: "oklch(0.96 0.05 230)", mid: "oklch(0.84 0.1 235)", dark: "oklch(0.68 0.12 245)", level: 4 },
  { id: "lilac", name: "Lilac", light: "oklch(0.95 0.05 300)", mid: "oklch(0.8 0.11 300)", dark: "oklch(0.64 0.14 300)", level: 6 },
  { id: "black", name: "Black", light: "oklch(0.45 0.01 260)", mid: "oklch(0.3 0.01 260)", dark: "oklch(0.18 0.01 260)", level: 7 },
  { id: "gold", name: "Solid gold", light: "oklch(0.97 0.12 95)", mid: "oklch(0.82 0.16 80)", dark: "oklch(0.62 0.14 60)", level: 9 },
];

export const themes: Theme[] = [
  { id: "pond", name: "Night pond", level: 1, swatch: "oklch(0.87 0.17 95)", bg: "oklch(0.17 0.035 268)", card: "oklch(0.22 0.04 268)", blurb: "The classic dark look" },
  { id: "nightowl", name: "Night owl", level: 1, swatch: "oklch(0.78 0.14 65)", bg: "oklch(0.16 0.015 50)", card: "oklch(0.2 0.02 50)", blurb: "Warm dark, no blue light" },
  { id: "light", name: "Light", level: 1, swatch: "oklch(0.85 0.17 92)", bg: "oklch(0.985 0.012 95)", card: "oklch(1 0 0)", blurb: "Bright and clean" },
  { id: "duck", name: "Duck mode", level: 1, swatch: "oklch(0.68 0.19 48)", bg: "oklch(0.9 0.16 95)", card: "oklch(0.95 0.11 98)", blurb: "Extremely yellow" },
  { id: "sunset", name: "Sunset", level: 2, swatch: "oklch(0.7 0.19 30)", bg: "oklch(0.17 0.035 268)", card: "oklch(0.22 0.04 268)", blurb: "Orange glow" },
  { id: "forest", name: "Forest", level: 3, swatch: "oklch(0.84 0.15 130)", bg: "oklch(0.17 0.035 268)", card: "oklch(0.22 0.04 268)", blurb: "Green and calm" },
  { id: "galaxy", name: "Galaxy", level: 5, swatch: "oklch(0.82 0.13 320)", bg: "oklch(0.17 0.035 268)", card: "oklch(0.22 0.04 268)", blurb: "Pink and purple" },
];

export interface Look { name: string; color: string; head: string | null; face: string | null; neck: string | null; theme: string }
export const DEFAULT_LOOK: Look = { name: "Sam", color: "classic", head: null, face: null, neck: null, theme: "pond" };

export interface Progress { xp: number; level: number; best: number }
export function progressFrom(scores: number[]): Progress {
  const xp = xpFrom(scores);
  return { xp, level: levelFor(xp), best: scores.reduce((best, score) => Number.isFinite(score) ? Math.max(best, Math.min(100, score)) : best, 0) };
}
export function isUnlocked(req: { id?: string; level: number }, p: Progress, unlockAll = false) {
  if (unlockAll) return true;
  if (req.id === "medal") return p.best >= 90;
  return p.level >= req.level;
}

// ---------- store ----------
const KEY = "quackback.look";
const ALL = "quackback.unlockAll";
const listeners = new Set<() => void>();
let cacheRaw: string | null = null, cache: Look = DEFAULT_LOOK;
export function getLook(): Look {
  const raw = localStorage.getItem(KEY);
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try { cache = raw ? { ...DEFAULT_LOOK, ...(JSON.parse(raw) as Partial<Look>) } : DEFAULT_LOOK; } catch { cache = DEFAULT_LOOK; }
  }
  return cache;
}
function subscribe(cb: () => void) {
  listeners.add(cb); window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
}
const emit = () => listeners.forEach((l) => l());
export function setLook(patch: Partial<Look>) { localStorage.setItem(KEY, JSON.stringify({ ...getLook(), ...patch })); emit(); }
export function resetLook() { localStorage.removeItem(KEY); emit(); }
export const useLook = () => useSyncExternalStore(subscribe, getLook, () => DEFAULT_LOOK);
export function setUnlockAll(on: boolean) { if (on) localStorage.setItem(ALL, "1"); else localStorage.removeItem(ALL); emit(); }
export const useUnlockAll = () => useSyncExternalStore(subscribe, () => localStorage.getItem(ALL) === "1", () => false);
