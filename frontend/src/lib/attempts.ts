// Scores per topic so the report can show attempt 1 vs the latest attempt. localStorage so a backend can take over.
const KEY = "quackback.attempts";
export interface Attempt { sessionId: string; score: number }
type Store = Record<string, Attempt[]>;
const norm = (topic: string) => topic.trim().toLowerCase().replace(/\s+/g, " ");
function read(): Store { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Store; } catch { return {}; } }

/** Records once per session; returns all attempts for that topic, oldest first. */
export function recordAttempt(topic: string, sessionId: string, score: number): Attempt[] {
  const store = read(), key = norm(topic);
  if (!key) return [];
  const list = store[key] ?? [];
  if (!list.some((a) => a.sessionId === sessionId)) { list.push({ sessionId, score: Math.max(0, Math.min(100, Math.round(score))) }); store[key] = list.slice(-20); localStorage.setItem(KEY, JSON.stringify(store)); }
  return store[key] ?? list;
}

/** First attempt, this attempt and the change between them; null until there are two attempts. */
export function improvement(list: Attempt[], sessionId: string) {
  const idx = list.findIndex((a) => a.sessionId === sessionId);
  const first = list[0], current = list[idx];
  if (!first || !current || idx < 1) return null;
  return { first: first.score, current: current.score, attempt: idx + 1, change: current.score - first.score };
}
