import { describe, expect, it } from "vitest";
import { parseVoiceCommand } from "@/lib/voice-command";

describe("parseVoiceCommand", () => {
  it("starts a session from the spoken start command", () => {
    expect(parseVoiceCommand("Start teaching photosynthesis", { inSession: false })).toEqual({
      kind: "start",
      topic: "photosynthesis",
    });
  });

  it("keeps the topic's original capitalisation", () => {
    expect(parseVoiceCommand("start teaching The Krebs Cycle.", { inSession: false })).toEqual({
      kind: "start",
      topic: "The Krebs Cycle",
    });
  });

  it("treats a plain topic as a new session when none is running", () => {
    expect(parseVoiceCommand("plate tectonics", { inSession: false })).toEqual({ kind: "say", text: "plate tectonics" });
  });

  it("recognises the finish command", () => {
    expect(parseVoiceCommand("Finish and score me", { inSession: true })).toEqual({ kind: "finish" });
    expect(parseVoiceCommand("score me!", { inSession: true })).toEqual({ kind: "finish" });
  });
  it("opens an existing report even after the session ends", () => {
    expect(parseVoiceCommand("show me the report", { inSession: false })).toEqual({ kind: "report" });
  });

  it("sends everything else as a teaching turn", () => {
    expect(parseVoiceCommand("Here's how it works…", { inSession: true })).toEqual({
      kind: "say",
      text: "Here's how it works…",
    });
  });

  it("never restarts the topic mid-session", () => {
    expect(parseVoiceCommand("explain photosynthesis", { inSession: true })).toEqual({
      kind: "say",
      text: "explain photosynthesis",
    });
  });

  it("returns an empty say for blank input", () => {
    expect(parseVoiceCommand("   ", { inSession: false })).toEqual({ kind: "say", text: "" });
  });
  it.each([
    ["draw it", "draw"], ["show me the difference", "compare"], ["quiz me", "quiz"], ["show me the report", "report"],
    ["explain it like I'm five", "simplify"], ["end session", "finish"], ["new topic", "new-topic"], ["just tell me the answer", "refuse-answer"],
  ])("recognises the session command %s", (input, kind) => {
    expect(parseVoiceCommand(input, { inSession: true })).toEqual({ kind });
  });
});
