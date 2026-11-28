import type { Session, ScoreReport, Turn } from "@/lib/api";
import type { User } from "@/lib/auth";

export const agentPages = {
  home: "/", dashboard: "/app", closet: "/closet", friends: "/friends",
  live: "/live", settings: "/settings", privacy: "/privacy", cookies: "/cookies",
} as const;

export function requireToolUser(user: User | null | undefined) {
  if (!user) throw new Error("Sign in or enter the demo before accessing study sessions.");
}

export function agentDestination(page: unknown) {
  if (typeof page !== "string" || !Object.hasOwn(agentPages, page)) throw new Error("Unknown page. Use home, dashboard, closet, friends, live, settings, privacy, or cookies.");
  return agentPages[page as keyof typeof agentPages];
}

export function visibleSession(sessions: Session[], id: unknown) {
  if (typeof id !== "string") throw new Error("A session ID from the current list is required.");
  const session = sessions.find((s) => s.session_id === id);
  if (!session) throw new Error("Session is not in the current view. List the visible sessions first.");
  return session;
}

export function sessionList(sessions: Session[]) {
  return sessions.length ? sessions.map((s) => `${s.session_id}: ${s.topic} | ${s.phase} | ${s.created_at}${s.score ? ` | ${s.score.overall}/100` : ""}`).join("\n") : "No sessions in this view.";
}

export function reportContext(report: ScoreReport) {
  return `Score: ${report.overall}/100\nSummary: ${report.summary}\nStrengths: ${report.strengths.join("; ")}\nReview: ${report.gaps.map((g) => `${g.issue} — ${g.fix}`).join("; ")}`;
}

export function transcriptContext(turns: Turn[]) {
  return turns.slice(-12).map((t) => `${t.role}: ${t.text}`).join("\n");
}