import { keyPoints, type Turn } from "./api";

export function teacherPoints(turns: Turn[]) {
  return turns.filter((t) => t.role === "teacher").map((t) => t.text.trim()).filter(Boolean).slice(-6);
}
export function understandingDiagram(topic: string, points: string[]): string {
  const label = (text: string) => text.slice(0, 150).replace(/[&<>"\[\]{}|`\\]/g, " ").replace(/[\r\n]/g, " ");
  return ["flowchart TD", `root["${label(topic)}"]`, ...points.slice(0, 6).flatMap((p, i) => [`n${i}["${label(p)}"]`, `root --> n${i}`])].join("\n");
}
export function duckQuiz(turns: Turn[], notes: string | null) {
  const taught = teacherPoints(turns);
  const reference = keyPoints(notes ?? "", 5);
  const generic = ["the central idea", "the steps in order", "an example"];
  const targets = reference.length ? [...reference, ...generic.slice(0, Math.max(0, 3 - reference.length))] : generic;
  return targets.slice(0, 5).map((target, i) => {
    const words = new Set(target.toLowerCase().match(/[a-z]{4,}/g) ?? []);
    const ranked = taught.map((text) => ({ text, count: new Set((text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((word) => words.has(word))).size })).sort((a, b) => b.count - a.count);
    const best = reference.length ? ranked.find((r) => r.count >= Math.max(2, Math.ceil(words.size / 2)))?.text : taught[i];
    return { question: reference.length ? `Can you explain: ${target}` : `What did your teacher explain about ${target}?`, answer: best ?? "I don't know yet. My teacher hasn't explained this to me.", quote: best ?? null, matched: Boolean(best), reference: reference.length ? target : null };
  });
}