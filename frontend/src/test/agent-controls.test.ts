import { describe, expect, it } from "vitest";
import { agentDestination, requireToolUser, visibleSession, reportContext, transcriptContext } from "@/lib/agent-controls";
import { exampleSessions } from "@/lib/demo-sessions";

describe("browser agent controls", () => {
  it("navigates only to app pages, never arbitrary URLs", () => {
    expect(agentDestination("settings")).toBe("/settings");
    expect(() => agentDestination("https://other.example")).toThrow("Unknown page");
    expect(() => agentDestination("__proto__")).toThrow("Unknown page");
  });
  it("requires a signed-in or guest session before reading study history", () => {
    expect(() => requireToolUser(null)).toThrow("Sign in");
    expect(() => requireToolUser({ name: "Guest", email: "", guest: true })).not.toThrow();
  });
  it("rejects session targets outside the current visible collection", () => {
    const session = exampleSessions()[0];
    if (!session) throw new Error("Missing fixture");
    expect(visibleSession([session], session.session_id)).toBe(session);
    expect(() => visibleSession([], session.session_id)).toThrow("current view");
  });
  it("reads report gaps and limits conversation context to the last twelve turns", () => {
    const session = exampleSessions()[0];
    if (!session?.score) throw new Error("Missing report fixture");
    expect(reportContext(session.score)).toContain(`Score: ${session.score.overall}/100`);
    expect(reportContext(session.score)).toContain(session.score.summary);
    const turns = Array.from({ length: 14 }, (_, i) => ({ role: "teacher" as const, text: `turn-${i}`, at: "2026-11-28" }));
    expect(transcriptContext(turns)).not.toContain("teacher: turn-0\n");
    expect(transcriptContext(turns)).toContain("teacher: turn-13");
  });
});