import { describe, it, expect } from "vitest";
import { withQuizIntro, QUIZ_INTRO, openingLine, studentLine } from "@/lib/persona";

describe("quiz intro", () => {
  it("prefixes the quiz prompt", () => expect(withQuizIntro("Explain it again.")).toBe(`${QUIZ_INTRO} Explain it again.`));
  it("does not double it", () => expect(withQuizIntro("Let's test the waters! Go.")).toBe("Let's test the waters! Go."));
  it("the examiner asks questions about the user's supplied focus, not topic answers", () => {
    expect(openingLine("examiner", "college", "my note about sorted lists")).toContain("my note about sorted lists");
    expect(studentLine("examiner", "college", 1, false)).toContain("?");
  });
});
