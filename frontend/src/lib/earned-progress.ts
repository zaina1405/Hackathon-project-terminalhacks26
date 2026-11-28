import { useSyncExternalStore } from "react";
import type { Session } from "./api";
import { progressFrom } from "./duck";
import { isExampleSession } from "./demo-sessions";

const KEY = "quackback.earnedXP";
const listeners = new Set<() => void>();
let awards = new Map<string, number>();
let rawCache: string | null | undefined;
const empty = { ...progressFrom([]), sessions: 0 };
let snapshot = empty;

function refresh() {
  snapshot = { ...progressFrom([...awards.values()]), sessions: awards.size };
}
export function getEarnedProgress() {
  if (typeof window === "undefined") return empty;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== rawCache) {
      rawCache = raw;
      awards = new Map();
      const rows: unknown = JSON.parse(raw ?? "[]");
      if (Array.isArray(rows)) for (const row of rows) {
        if (Array.isArray(row) && typeof row[0] === "string" && typeof row[1] === "number" && Number.isFinite(row[1])) {
          awards.set(row[0], Math.max(0, Math.min(100, row[1])));
        }
      }
      refresh();
    }
  } catch { /* Keep earned rewards usable when browser storage is blocked. */ }
  return snapshot;
}

/** A completed session earns its score once, even if its report is reopened. */
export function awardSessionXP(sessionId: string, score: number) {
  getEarnedProgress();
  if (!sessionId || isExampleSession(sessionId) || !Number.isFinite(score) || awards.has(sessionId)) return;
  awards.set(sessionId, Math.max(0, Math.min(100, score)));
  refresh();
  try {
    const raw = JSON.stringify([...awards]);
    localStorage.setItem(KEY, raw);
    rawCache = raw;
  } catch { /* Keep rewards in memory when storage is full. */ }
  listeners.forEach((listener) => listener());
}

export function syncSessionXP(sessions: Session[]) {
  for (const session of sessions) {
    if (session.phase === "finished" && session.score) awardSessionXP(session.session_id, session.score.overall);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => { if (event.key === KEY || event.key === null) listener(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
}
export const useEarnedProgress = () => useSyncExternalStore(subscribe, getEarnedProgress, () => empty);