import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/api";
import { gapLearningInput, pondRewards, reviewNotes, studySheet } from "@/lib/study-tools";
import { duckQuiz, understandingDiagram } from "@/lib/understanding";
import { DEFAULT_SETTINGS } from "@/lib/settings";

const score = { overall: 95, accuracy: 90, completeness: 90, handling_questions: 90, summary: "summary", strengths: ["strength"], gaps: [{ issue: "Missing steps", fix: "Explain stages in order", quote: "my explanation" }] };
function session(date: Date, overall = 95): Session {
  return { session_id: date.toISOString(), topic: "Binary search", created_at: date.toISOString(), source_material: null, channel: "web", phase: "finished", turns: [{ role: "teacher", text: "Binary search halves the sorted search space.", at: date.toISOString() }], score: { ...score, overall } };
}
describe("study tools", () => {
  it("starts gap teaching in learn mode with only the selected gap and original notes", () => {
    const s = { ...session(new Date(2026, 10, 28, 12)), source_material: "Binary search requires sorted input." };
    const input = gapLearningInput(s, [{ issue: "Skipped sorted input", fix: "Sort the list before searching.", quote: "" }]);
    expect(input.mode).toBe("learn");
    expect(input.notes).toContain("Sort the list before searching.");
    expect(input.notes).toContain("Skipped sorted input");
    expect(input.notes).toContain(s.source_material);
    expect(input.notes).not.toContain("Missing steps");
  });
  it("includes all selected corrections in a full gap lesson", () => {
    const input = gapLearningInput(session(new Date(2026, 10, 28, 12)), [
      { issue: "First gap", fix: "First correction", quote: "" },
      { issue: "Second gap", fix: "Second correction", quote: "" },
    ]);
    expect(input.notes).toContain("First correction");
    expect(input.notes).toContain("Second correction");
    expect(() => gapLearningInput(session(new Date()), [])).toThrow("There are no gaps to review.");
  });
  it("generates review material only from the report's actual gaps", () => {
    const notes = reviewNotes(score);
    expect(notes).toContain(score.gaps[0]?.issue);
    expect(notes).toContain(score.gaps[0]?.fix);
    expect(notes).not.toContain(score.strengths[0]);
  });
  it("includes each teacher turn and actual score in a downloadable study sheet", () => {
    const s = session(new Date(2026, 10, 28, 12));
    expect(studySheet(s, score)).toContain(s.turns[0]?.text);
    expect(studySheet(s, score)).toContain("95/100");
  });
  it("limits duck diagrams to fewer than eight nodes", () => {
    const diagram = understandingDiagram("Topic", Array.from({ length: 20 }, (_, i) => `Point ${i}`));
    expect((diagram.match(/\["/g) ?? []).length).toBe(7);
  });
  it("the duck quiz has three to five questions and uses teacher evidence only", () => {
    const s = session(new Date(2026, 10, 28, 12));
    const quiz = duckQuiz(s.turns, null);
    expect(quiz).toHaveLength(3);
    const quotes = quiz.flatMap((q) => q.quote ? [q.quote] : []);
    expect(quotes).toEqual([s.turns[0]?.text]);
    const longNotes = Array.from({ length: 8 }, (_, i) => `This is source note number ${i} with a meaningful description.`).join("\n");
    expect(duckQuiz(s.turns, longNotes)).toHaveLength(5);
    expect(duckQuiz(s.turns, "Only a single source note with a meaningful description.")).toHaveLength(3);
  });
  it("sounds are muted by default", () => expect(DEFAULT_SETTINGS.soundEffects).toBe(false));
  it("counts unique consecutive study days and tolerates studying yesterday", () => {
    const today = new Date(2026, 10, 28, 12);
    expect(pondRewards([session(new Date(2026, 10, 28, 12)), session(new Date(2026, 10, 28, 13)), session(new Date(2026, 10, 27, 12))], today).streak).toBe(2);
    expect(pondRewards([session(new Date(2026, 10, 27, 12))], today).streak).toBe(1);
    expect(pondRewards([session(new Date(2026, 10, 26, 12))], today).streak).toBe(0);
  });
  it("Professor Quack unlocks at 95, not 94", () => {
    const today = new Date(2026, 10, 28, 12);
    expect(pondRewards([session(today, 94)], today).badges.find((b) => b.id === "professor")?.earned).toBe(false);
    expect(pondRewards([session(today, 95)], today).badges.find((b) => b.id === "professor")?.earned).toBe(true);
  });
  it("First flight requires a completed session", () => {
    const s = session(new Date(2026, 10, 28, 12));
    expect(pondRewards([{ ...s, phase: "learning", score: null }]).badges.find((b) => b.id === "first")?.earned).toBe(false);
    expect(pondRewards([s]).badges.find((b) => b.id === "first")?.earned).toBe(true);
  });
  it("Night owl uses local hours, between 22:00 and 05:00", () => {
    expect(pondRewards([session(new Date(2026, 10, 28, 21, 59))]).badges.find((b) => b.id === "night")?.earned).toBe(false);
    expect(pondRewards([session(new Date(2026, 10, 28, 22))]).badges.find((b) => b.id === "night")?.earned).toBe(true);
    expect(pondRewards([session(new Date(2026, 10, 28, 5))]).badges.find((b) => b.id === "night")?.earned).toBe(false);
  });
});