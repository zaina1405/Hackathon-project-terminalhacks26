// Every AI behaviour goes through here. With API_BASE_URL set and reachable, real endpoints answer;
// otherwise scripted demo data does. UI code should depend on these types, not on a source.
import { API_BASE_URL } from "@/lib/config";
import type { Turn } from "@/lib/api";
import type { Personality } from "@/lib/persona";
import { explanationFacts } from "@/lib/session-learning";
import { DEMO_CONCEPTS, DEMO_DIAGRAMS, DEMO_QUIZ, DEMO_TURNS, teachingScore, type Concept, type Diagram, type QuizItem } from "./demoScript";

export type Source = "live" | "demo";
export interface RespondInput { topic: string; persona: Personality; transcript: Turn[] }
export interface RespondOutput { source: Source; reply: string }
export interface BrainOutput { source: Source; facts: string[] }
export interface QuizInput { topic: string; transcript: Turn[]; notes: string | null }
export interface QuizOutput { source: Source; questions: QuizItem[]; score: number; concepts: Concept[] }
export type DiagramMode = "sam" | "correct";
export interface DiagramOutput { source: Source; diagram: Diagram }

let reachable: Promise<boolean> | null = null;
/** True only when a base URL is configured and its /health answers. Cached per page load. */
export function isServiceReachable(force = false): Promise<boolean> {
  if (!API_BASE_URL) return Promise.resolve(false);
  if (!reachable || force) {
    reachable = fetch(`${API_BASE_URL}/health`, { signal: AbortSignal.timeout(3000) }).then((r) => r.ok).catch(() => false);
  }
  return reachable;
}

async function live<T>(path: string, body: unknown): Promise<T | null> {
  if (!(await isServiceReachable())) return null;
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch { return null; }
}

export async function respond(topic: string, persona: Personality, transcript: Turn[]): Promise<RespondOutput> {
  const r = await live<{ reply: string }>("/ai/respond", { topic, persona, transcript } satisfies RespondInput);
  if (r) return { source: "live", reply: r.reply };
  const asked = transcript.filter((t) => t.role === "teacher").length;
  const scripted = DEMO_TURNS.filter((t) => t.role === "student");
  return { source: "demo", reply: scripted[Math.min(asked, scripted.length - 1)]?.text ?? "Can you tell me more?" };
}

export async function getBrain(transcript: Turn[]): Promise<BrainOutput> {
  const r = await live<{ facts: string[] }>("/ai/brain", { transcript });
  return r ? { source: "live", facts: r.facts } : { source: "demo", facts: explanationFacts(transcript) };
}

export async function runQuiz(topic: string, transcript: Turn[], notes: string | null): Promise<QuizOutput> {
  const r = await live<Omit<QuizOutput, "source">>("/ai/quiz", { topic, transcript, notes } satisfies QuizInput);
  if (r) return { source: "live", ...r };
  return { source: "demo", questions: DEMO_QUIZ, score: teachingScore(DEMO_QUIZ), concepts: DEMO_CONCEPTS };
}

export async function getDiagram(transcript: Turn[], mode: DiagramMode): Promise<DiagramOutput> {
  const r = await live<{ diagram: Diagram }>("/ai/diagram", { transcript, mode });
  return r ? { source: "live", diagram: r.diagram } : { source: "demo", diagram: DEMO_DIAGRAMS[mode] };
}
