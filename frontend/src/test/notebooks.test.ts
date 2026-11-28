import { beforeEach, describe, expect, it } from "vitest";
import { addNotebook, assignNotebook, deleteNotebook, renameNotebook, sessionsIn, setCurrentNotebook } from "@/lib/notebooks";

beforeEach(() => localStorage.clear());

describe("notebooks", () => {
  it("creates a notebook and makes it current", () => {
    const n = addNotebook("Biology");
    expect(n.name).toBe("Biology");
    expect(n.emoji).toBe("📚");
    expect(setCurrentNotebook(n.id)).toBeUndefined();
  });

  it("assigns a session to a notebook and finds it again", () => {
    const n = addNotebook("Biology");
    assignNotebook("s1", n.id);
    assignNotebook("s2", null);
    const store = { notebooks: [n], assigned: { s1: n.id }, current: n.id };
    expect(sessionsIn(store, [{ session_id: "s1" }, { session_id: "s2" }], n.id)).toEqual([{ session_id: "s1" }]);
  });

  it("keeps sessions when a notebook is deleted", () => {
    const n = addNotebook("Biology");
    assignNotebook("s1", n.id);
    deleteNotebook(n.id);
    const after = JSON.parse(localStorage.getItem("quackback.notebooks") ?? "{}");
    expect(after.notebooks).toEqual([]);
    expect(after.assigned).toEqual({});
  });

  it("renames a notebook and ignores a blank name", () => {
    const n = addNotebook("Biology");
    renameNotebook(n.id, "Chemistry");
    renameNotebook(n.id, "   ");
    const after = JSON.parse(localStorage.getItem("quackback.notebooks") ?? "{}");
    expect(after.notebooks[0].name).toBe("Chemistry");
  });

  it("trims long names to 28 characters", () => {
    const n = addNotebook("a".repeat(40));
    expect(n.name).toHaveLength(28);
  });
});
