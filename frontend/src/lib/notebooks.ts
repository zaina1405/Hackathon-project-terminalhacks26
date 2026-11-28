// Notebooks (folders) that group sessions by subject. localStorage store so the backend can take over later.
import { useSyncExternalStore } from "react";

export type Notebook = { id: string; name: string; emoji: string; tint: string; created: string };
export type NotebookStore = { notebooks: Notebook[]; assigned: Record<string, string>; current: string | null };

const KEY = "quackback.notebooks";
const EMPTY: NotebookStore = { notebooks: [], assigned: {}, current: null };
const listeners = new Set<() => void>();
let cacheRaw: string | null | undefined;
let cache = EMPTY;

export const notebookEmojis = ["📚", "🧪", "🧮", "🌍", "🎨", "💻", "🩺", "🗂️"];
export const notebookTints = ["#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ef4444", "#14b8a6"];

function clean(v: Partial<NotebookStore>): NotebookStore {
  const notebooks = (Array.isArray(v.notebooks) ? v.notebooks : []).filter(
    (n) => n && typeof n.id === "string" && typeof n.name === "string",
  );
  const assigned = v.assigned && typeof v.assigned === "object" ? v.assigned : {};
  const current = notebooks.some((n) => n.id === v.current) ? (v.current ?? null) : null;
  return { notebooks, assigned, current };
}

function read(): NotebookStore {
  const raw = localStorage.getItem(KEY);
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try { cache = clean(raw ? (JSON.parse(raw) as Partial<NotebookStore>) : {}); } catch { cache = EMPTY; }
  }
  return cache;
}

function write(next: NotebookStore) {
  cache = clean(next);
  cacheRaw = JSON.stringify(cache);
  try { localStorage.setItem(KEY, cacheRaw); } catch { /* full or blocked: keep the in-memory copy */ }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useNotebooks(): NotebookStore {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Creates a notebook and makes it the one new sessions go into. */
export function addNotebook(name: string, emoji?: string, tint?: string): Notebook {
  const s = read();
  const i = s.notebooks.length;
  const n: Notebook = {
    id: Math.random().toString(36).slice(2, 8),
    name: name.trim().slice(0, 28) || "Untitled",
    emoji: emoji ?? notebookEmojis[i % notebookEmojis.length]!,
    tint: tint ?? notebookTints[i % notebookTints.length]!,
    created: new Date().toISOString(),
  };
  write({ ...s, notebooks: [...s.notebooks, n], current: n.id });
  return n;
}

export function renameNotebook(id: string, name: string) {
  const trimmed = name.trim().slice(0, 28);
  if (!trimmed) return;
  write({ ...read(), notebooks: read().notebooks.map((n) => (n.id === id ? { ...n, name: trimmed } : n)) });
}

/** Deleting a notebook keeps its sessions — they just go back to Unsorted. */
export function deleteNotebook(id: string) {
  const s = read();
  write({
    ...s,
    notebooks: s.notebooks.filter((n) => n.id !== id),
    assigned: Object.fromEntries(Object.entries(s.assigned).filter(([, v]) => v !== id)),
    current: s.current === id ? null : s.current,
  });
}

export function assignNotebook(sessionId: string, notebookId: string | null) {
  const s = read();
  const assigned = { ...s.assigned };
  if (notebookId) assigned[sessionId] = notebookId;
  else delete assigned[sessionId];
  write({ ...s, assigned });
}

export function setCurrentNotebook(id: string | null) {
  const s = read();
  write({ ...s, current: id && s.notebooks.some((n) => n.id === id) ? id : null });
}

/** Sessions that belong to a notebook, newest first. */
export function sessionsIn<T extends { session_id: string }>(store: NotebookStore, sessions: T[], id: string | null): T[] {
  return sessions.filter((s) => (store.assigned[s.session_id] ?? null) === id);
}
