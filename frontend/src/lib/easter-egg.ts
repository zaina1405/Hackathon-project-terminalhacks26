import { useSyncExternalStore } from "react";

export const CLOSET_CLICKS = 5;
export const CLOSET_WINDOW_MS = 1500;
const KEY = "quackback.animeUnlocked";
const listeners = new Set<() => void>();
export function rapidClosetClicks(previous: number[], now: number) {
  const clicks = [...previous.filter((at) => now - at <= CLOSET_WINDOW_MS), now];
  return { clicks, unlocked: clicks.length >= CLOSET_CLICKS };
}
export function toggleAnimeOption() {
  const visible = localStorage.getItem(KEY) !== "1";
  localStorage.setItem(KEY, visible ? "1" : "0");
  listeners.forEach((listener) => listener());
  return visible;
}
function subscribe(listener: () => void) {
  listeners.add(listener); window.addEventListener("storage", listener);
  return () => { listeners.delete(listener); window.removeEventListener("storage", listener); };
}
export const useAnimeUnlocked = () => useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) === "1", () => false);