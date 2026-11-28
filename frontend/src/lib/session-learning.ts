import { companionCopy } from "./companion-name";
import type { Turn } from "./api";

/** Verbatim statements only: no notes, topic knowledge, or companion replies. */
export function explanationFacts(turns: Turn[], draft = ""): string[] {
  const words = [...turns.filter((turn) => turn.role === "teacher").map((turn) => turn.text), draft];
  return [...new Set(words.flatMap((text) => text.match(/[^.!?\n]+[.!?]?/g) ?? []).map((text) => text.trim()).filter(Boolean))];
}

/** A scripted recall demo, not semantic grading or a fabricated subject answer. */
export function demoTeachingQuiz(turns: Turn[]) {
  const facts = explanationFacts(turns);
  const first = facts[0];
  if (!first) return null;
  const last = facts.at(-1) ?? first;
  return {
    score: 67,
    questions: [
      { question: "What was the first thing your teacher told you?", answer: first, correct: true, evidence: first, reason: "Repeated exactly from your explanation." },
      { question: "What else do you remember from the explanation?", answer: last, correct: true, evidence: last, reason: "Repeated exactly from your explanation." },
      { question: "Can you give an extra detail beyond that sentence?", answer: last, correct: false, evidence: last, reason: companionCopy("Deliberate demo mistake: Sam repeats this sentence instead of supplying the extra detail. No extra detail is included in that sentence.") },
    ],
  };
}
/** Which quiz answers (1-based) used each brain statement, so the brain panel can highlight them. */
export function factUsage(questions: { evidence: string }[]): Record<string, number[]> {
  const usage: Record<string, number[]> = {};
  questions.forEach((q, i) => { (usage[q.evidence] ??= []).push(i + 1); });
  return usage;
}

/** Per-statement status for the score breakdown: green when every answer using it was right, yellow when one was incomplete. */
export function quizConcepts(questions: { evidence: string; correct: boolean }[]) {
  const seen = new Map<string, boolean>();
  for (const q of questions) seen.set(q.evidence, (seen.get(q.evidence) ?? true) && q.correct);
  return [...seen].map(([evidence, ok]) => ({ label: evidence.length > 48 ? `${evidence.slice(0, 45)}…` : evidence, state: ok ? "covered" as const : "partial" as const, note: ok ? "Sam answered correctly from this." : "Sam's answer from this was incomplete." }));
}
