import { beforeEach, expect, it, vi } from "vitest";
import { startGuest, signOut } from "@/lib/auth";
import { exampleSessions } from "@/lib/demo-sessions";
import { finish, getSession, listSessions, teach } from "@/lib/api";
import { awardSessionXP, getEarnedProgress, syncSessionXP } from "@/lib/earned-progress";

beforeEach(() => { localStorage.clear(); getEarnedProgress(); });

it("shows three complete examples only in the guest demo, without duplicates", async () => {
  expect(await listSessions()).toEqual([]);
  startGuest();
  const sessions = await listSessions();
  expect(sessions.map((s) => s.topic)).toEqual(["Photosynthesis", "Newton’s laws of motion", "Binary search"]);
  expect(await listSessions()).toEqual(sessions);
  expect(sessions.every((s) => s.phase === "finished" && s.score && s.source_material && s.turns.length === 6)).toBe(true);
  signOut();
  expect(await listSessions()).toEqual([]);
  await expect(getSession("demo-example-photosynthesis")).rejects.toThrow("Session not found");
});

it("reads the sample report without awarding XP through finish, sync, or cached-report awards", async () => {
  startGuest();
  expect((await finish("demo-example-photosynthesis")).overall).toBe(94);
  syncSessionXP(await listSessions());
  awardSessionXP("demo-example-photosynthesis", 94);
  expect(getEarnedProgress().xp).toBe(0);
  expect(getEarnedProgress().sessions).toBe(0);
  awardSessionXP("my-own-session", 72);
  expect(getEarnedProgress().xp).toBe(72);
});

it("keeps sample conversations immutable and returns fresh copies", async () => {
  startGuest();
  const session = await getSession("demo-example-binary-search");
  session.turns.length = 0;
  expect((await getSession(session.session_id)).turns).toHaveLength(6);
  expect(exampleSessions()[0]?.score?.overall).toBe(94);
  vi.useFakeTimers();
  try {
    const rejected = expect(teach(session.session_id, "Change the sample")).rejects.toThrow("read-only");
    await vi.runAllTimersAsync();
    await rejected;
    expect((await getSession(session.session_id)).turns).toHaveLength(6);
  } finally { vi.useRealTimers(); }
});