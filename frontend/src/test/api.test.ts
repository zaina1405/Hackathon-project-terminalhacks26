import { describe, expect, it } from "vitest";
import { getSession, hint, startSession, teach } from "@/lib/api";

describe("mock start", () => {
  it("keeps the persona and mode it was started with", async () => {
    const r = await startSession({ topic: "Photosynthesis", persona: "professor", mode: "teach" });
    const s = await getSession(r.session_id);

    expect(s.persona).toBe("professor");
    expect(s.mode).toBe("teach");
    expect(r.student_message).toContain("Photosynthesis");
  });
});

describe("mock hints", () => {
  it("escalates and resets after a teaching turn", async () => {
    const r = await startSession({ topic: "Photosynthesis", persona: "kid", mode: "teach" });

    expect((await hint(r.session_id)).level).toBe(1);
    expect((await hint(r.session_id)).level).toBe(2);

    await teach(r.session_id, "Plants use sunlight to make sugar.");

    expect((await hint(r.session_id)).level).toBe(1);
  }, 10_000);
});
