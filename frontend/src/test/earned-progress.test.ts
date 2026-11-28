import { beforeEach, expect, it } from "vitest";
import { awardSessionXP, getEarnedProgress, syncSessionXP } from "@/lib/earned-progress";
import { isUnlocked, progressFrom } from "@/lib/duck";
import type { Session } from "@/lib/api";

beforeEach(() => { localStorage.clear(); getEarnedProgress(); });

it("earns the completed score once even when a report is reopened", () => {
  awardSessionXP("first", 72);
  awardSessionXP("first", 72);
  expect(getEarnedProgress()).toEqual({ xp: 72, level: 1, best: 72, sessions: 1 });
});
it("adds sessions and unlocks level two rewards at 100 XP", () => {
  awardSessionXP("first", 72);
  expect(isUnlocked({ level: 2 }, getEarnedProgress())).toBe(false);
  awardSessionXP("second", 28);
  expect(getEarnedProgress().xp).toBe(100);
  expect(getEarnedProgress().level).toBe(2);
  expect(isUnlocked({ level: 2 }, getEarnedProgress())).toBe(true);
});
it("keeps XP when older sessions are absent from the next history fetch", () => {
  const completed: Session = { session_id: "first", topic: "Plants", phase: "finished", channel: "web", source_material: null, created_at: "2026-11-28", turns: [], score: { overall: 72, accuracy: 80, completeness: 60, handling_questions: 70, strengths: [], gaps: [], summary: "" } };
  syncSessionXP([completed]);
  syncSessionXP([]);
  expect(getEarnedProgress().xp).toBe(72);
  expect(JSON.parse(localStorage.getItem("quackback.earnedXP") ?? "[]")).toEqual([["first", 72]]);
});
it("does not earn XP from unfinished sessions", () => {
  syncSessionXP([{ session_id: "ongoing", topic: "Plants", phase: "learning", channel: "web", source_material: null, created_at: "2026-11-28", turns: [], score: null }]);
  expect(getEarnedProgress().sessions).toBe(0);
  expect(getEarnedProgress().xp).toBe(0);
});
it("invalid scores cannot break XP or unlocks", () => {
  awardSessionXP("invalid", NaN);
  expect(getEarnedProgress().sessions).toBe(0);
  expect(progressFrom([NaN, Infinity, 72])).toEqual({ xp: 72, level: 1, best: 72 });
});