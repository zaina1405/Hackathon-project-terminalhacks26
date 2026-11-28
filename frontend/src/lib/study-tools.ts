import { companionCopy } from "./companion-name";
import type { Gap, ScoreReport, Session, StartInput } from "./api";

export const quickStarts = [
  { topic: "Binary search", emoji: "💻", notes: "Binary search finds a target in a sorted list by checking the middle element.\nIf the target is smaller, search the left half; if larger, search the right half.\nRepeat until the target is found or the search interval is empty.\nEach step halves the search space, so time complexity is O(log n)." },
  { topic: "Photosynthesis", emoji: "🌱", notes: "Photosynthesis uses light energy to turn carbon dioxide and water into glucose and oxygen.\nChlorophyll in chloroplasts absorbs light energy.\nLight-dependent reactions produce ATP and NADPH and release oxygen from water.\nThe Calvin cycle uses ATP and NADPH to fix carbon dioxide into sugars." },
  { topic: "Supply and demand", emoji: "📈", notes: "Demand is the amount buyers are willing and able to purchase at a given price.\nSupply is the amount sellers are willing and able to sell at a given price.\nEquilibrium occurs where quantity supplied equals quantity demanded.\nA change in price moves along a curve; changes in other factors shift the curve." },
  { topic: "Derivatives", emoji: "🧮", notes: "A derivative measures a function's instantaneous rate of change.\nGeometrically, it is the slope of the tangent line at a point.\nThe power rule gives the derivative of x^n as n times x^(n-1).\nFor example, the derivative of x^2 is 2x, so at x=3 its slope is 6." },
] as const;

export function reviewNotes(report: ScoreReport): string {
  return "Review focus:\n" + report.gaps.map((g, i) => `${i + 1}. ${g.issue} ${g.fix}`).join("\n");
}

export function gapLearningInput(session: Session, gaps: Gap[]): StartInput {
  if (!gaps.length) throw new Error("There are no gaps to review.");
  return {
    topic: `${session.topic} · gap review`,
    mode: "learn",
    notes: [
      "Review focus:",
      ...gaps.map((gap) => gap.fix),
      "", "Gaps to explain:",
      ...gaps.map((gap) => gap.issue),
      "", "Explain these corrections step by step with an example before asking me to teach them back.",
      "", "Original source notes:", session.source_material ?? "No source notes supplied.",
    ].join("\n"),
  };
}

export function studySheet(session: Session, report: ScoreReport): string {
  const explanations = session.turns.filter((t) => t.role === "teacher").map((t) => `- ${t.text}`);
  return [
    companionCopy(`# What Sam learned from you: ${session.topic}`),
    "", `Preparedness: ${report.overall}/100`, "", "## Session summary", report.summary,
    "", "## Your explanations", ...explanations,
    "", "## What you nailed", ...report.strengths.map((s) => `- ${s}`),
    "", "## Gaps to revisit", ...report.gaps.map((g) => `- ${g.issue}\n  Try: ${g.fix}`),
    "", "## Source notes", session.source_material ?? "No source notes supplied.",
    "", "Created with QuackBack. This sheet reflects your session, not an independently verified study guide.",
  ].join("\n");
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
export function exportName(topic: string, extension: string): string {
  const name = topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "session";
  return `quackback-${name}.${extension}`;
}

function localDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function pondRewards(sessions: Session[], today = new Date()) {
  const finished = sessions.filter((s) => s.phase === "finished" && s.score);
  const dates = new Set(finished.map((s) => {
    const completed = s.turns.at(-1)?.at ?? s.created_at;
    return localDay(new Date(completed));
  }));
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!dates.has(localDay(day))) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (dates.has(localDay(day))) { streak++; day.setDate(day.getDate() - 1); }
  const badges = [
    { id: "first", name: "First flight", emoji: "🪽", description: "Finish your first session", earned: finished.length >= 1 },
    { id: "professor", name: "Professor Quack", emoji: "🎓", description: "Score 95 or higher", earned: finished.some((s) => (s.score?.overall ?? 0) >= 95) },
    { id: "night", name: "Night owl", emoji: "🦉", description: "Finish between 10 pm and 5 am", earned: finished.some((s) => { const hour = new Date(s.turns.at(-1)?.at ?? s.created_at).getHours(); return hour >= 22 || hour < 5; }) },
    { id: "streak", name: "Pond regular", emoji: "🔥", description: "Study 3 days in a row", earned: streak >= 3 },
  ];
  return { streak, badges };
}