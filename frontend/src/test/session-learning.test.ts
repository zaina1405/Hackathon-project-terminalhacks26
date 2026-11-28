import { describe, expect, it } from "vitest";
import { explanationFacts, demoTeachingQuiz } from "@/lib/session-learning";
import type { Turn } from "@/lib/api";

const turns: Turn[] = [
  { role: "student", text: "Where does sugar come from?", at: "" },
  { role: "teacher", text: "Plants use light. Sugar stores energy.", at: "" },
];
describe("blank-slate session previews", () => {
  it("includes only exact user sentences, never companion knowledge", () => {
    expect(explanationFacts(turns)).toEqual(["Plants use light.", "Sugar stores energy."]);
    expect(explanationFacts([])).toEqual([]);
  });
  it("updates with the user's current spoken words", () => {
    expect(explanationFacts(turns, "Water is an input.")).toEqual(["Plants use light.", "Sugar stores energy.", "Water is an input."]);
  });
  it("asks three questions with two recall answers and one deliberate incomplete answer", () => {
    const quiz = demoTeachingQuiz(turns);
    expect(quiz?.questions).toHaveLength(3);
    expect(quiz?.questions.map((question) => question.correct)).toEqual([true, true, false]);
    expect(quiz?.questions[2]?.evidence).toBe("Sugar stores energy.");
    expect(quiz?.questions.every((question) => explanationFacts(turns).includes(question.answer))).toBe(true);
  });
  it("ends with a 67/100 demo Teaching Score and cannot quiz an empty explanation", () => {
    expect(demoTeachingQuiz(turns)?.score).toBe(67);
    expect(demoTeachingQuiz([])).toBeNull();
  });
});