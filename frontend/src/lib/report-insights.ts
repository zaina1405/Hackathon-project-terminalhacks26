import type { ScoreReport } from "./api";
import type { Concept } from "@/services/demoScript";

/** One plain sentence: what went well and the single most important thing to fix. */
export function reportTakeaway(r: ScoreReport): string {
  const clean = (t: string) => t.trim().replace(/[.!]+$/, "");
  const good = r.strengths[0] ? clean(r.strengths[0]) : "";
  const gap = r.gaps[0];
  const next = gap ? clean(gap.fix || gap.issue) : "";
  const lower = next ? next.charAt(0).toLowerCase() + next.slice(1) : "";
  if (good && lower) return `${good}; next time, ${lower}.`;
  if (lower) return `Next time, ${lower}.`;
  return good ? `${good}. Nothing to fix this time.` : "Teach a little more next time so there's more to score.";
}

/** Strengths are covered; a quoted gap was said but shaky; an uncovered gap was missed. */
export function reportConcepts(r: ScoreReport): Concept[] {
  return [
    ...r.strengths.map((s) => ({ label: s.length > 48 ? `${s.slice(0, 45)}…` : s, state: "covered" as const, note: "Explained well." })),
    ...r.gaps.map((g) => ({ label: g.issue.length > 48 ? `${g.issue.slice(0, 45)}…` : g.issue, state: g.quote === "(not covered)" ? "missed" as const : "partial" as const, note: g.quote === "(not covered)" ? "Never mentioned." : "Mentioned, but incomplete or wrong." })),
  ];
}
