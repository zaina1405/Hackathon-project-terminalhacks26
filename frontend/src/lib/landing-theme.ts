import { useSyncExternalStore } from "react";

const KEY = "quackback.landingDark";
const listeners = new Set<() => void>();

export function getLandingDark(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}

export function setLandingDark(dark: boolean) {
  try { localStorage.setItem(KEY, dark ? "1" : "0"); } catch { return; }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => { listeners.delete(listener); window.removeEventListener("storage", listener); };
}

export const useLandingDark = () => useSyncExternalStore(subscribe, getLandingDark, () => false);