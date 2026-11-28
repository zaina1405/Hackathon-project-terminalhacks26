import { beforeEach, expect, it } from "vitest";
import { parseVoiceCommand } from "@/lib/voice-command";
import { factUsage, quizConcepts } from "@/lib/session-learning";
import { DEMO_QUIZ, teachingScore } from "@/services/demoScript";
import { improvement, recordAttempt } from "@/lib/attempts";
import { getBrain, getDiagram, runQuiz } from "@/services/studyService";

beforeEach(() => localStorage.clear());

it("scores teaching as the share of quiz answers Sam got right", () => {
  expect(teachingScore(DEMO_QUIZ)).toBe(67);
  expect(teachingScore([])).toBe(0);
});

it("recognises every hands-free command", () => {
  const s = { inSession: true };
  expect(parseVoiceCommand("draw it", s).kind).toBe("draw");
  expect(parseVoiceCommand("quiz me", s).kind).toBe("quiz");
  expect(parseVoiceCommand("show Sam's brain", s).kind).toBe("brain");
  expect(parseVoiceCommand("show my report", s).kind).toBe("report");
  expect(parseVoiceCommand("teach it again", s).kind).toBe("retry");
  expect(parseVoiceCommand("end session", s).kind).toBe("finish");
  expect(parseVoiceCommand("I'm ready", s).kind).toBe("ready");
  expect(parseVoiceCommand("Hey VoiceOS, teach Sam photosynthesis", { inSession: false })).toEqual({ kind: "start", topic: "photosynthesis" });
  expect(parseVoiceCommand("start a session", { inSession: false }).kind).toBe("new-topic");
  expect(parseVoiceCommand("learn it first cell division", { inSession: false })).toEqual({ kind: "start", topic: "cell division", learn: true });
});

it("links brain statements to the quiz answers that used them", () => {
  const usage = factUsage(DEMO_QUIZ);
  expect(usage["The roots bring up water, and the plant turns it into sugar."]).toEqual([3]);
  expect(quizConcepts(DEMO_QUIZ).map((c) => c.state)).toEqual(["covered", "covered", "partial"]);
});

it("shows improvement only from the second attempt on a topic", () => {
  recordAttempt("Photosynthesis", "a", 60);
  const list = recordAttempt(" photosynthesis ", "b", 85);
  recordAttempt("Photosynthesis", "b", 10);
  expect(improvement(list, "a")).toBeNull();
  expect(improvement(list, "b")).toEqual({ first: 60, current: 85, attempt: 2, change: 25 });
});

it("falls back to scripted study data with no service address", async () => {
  expect((await runQuiz("Photosynthesis", [], null)).source).toBe("demo");
  expect((await getDiagram([], "sam")).diagram.nodes.some((n) => n.missing)).toBe(true);
  expect((await getBrain([{ role: "teacher", text: "Plants use light.", at: "" }])).facts).toEqual(["Plants use light."]);
});

it("summarises a report in one sentence and colours concepts by gap type", async () => {
  const { reportTakeaway, reportConcepts } = await import("@/lib/report-insights");
  const r = { overall: 70, accuracy: 70, completeness: 70, handling_questions: 70, summary: "", strengths: ["Clear on light."], gaps: [{ quote: "(not covered)", issue: "Carbon dioxide.", fix: "Say where the carbon comes from." }, { quote: "water", issue: "Water's role", fix: "" }] };
  expect(reportTakeaway(r)).toBe("Clear on light; next time, say where the carbon comes from.");
  expect(reportConcepts(r).map((c) => c.state)).toEqual(["covered", "missed", "partial"]);
});
