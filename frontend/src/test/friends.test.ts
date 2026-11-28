import { beforeEach, expect, it, vi } from "vitest";
import { applyFriendAction, readDemoFriends, updateDemoFriend } from "@/lib/friends-demo";
import { getFriends, updateFriend } from "@/lib/api";

beforeEach(() => { localStorage.clear(); localStorage.setItem("qb:session", JSON.stringify({ name: "Guest", email: "", guest: true })); });

it("sends one request and refuses duplicates", () => {
  const sent = updateDemoFriend({ profile_id: "noah", action: "send" });
  expect(sent.requests).toContainEqual({ profile_id: "noah", direction: "outgoing" });
  expect(() => updateDemoFriend({ profile_id: "noah", action: "send" })).toThrow();
  expect(readDemoFriends().requests.filter((r) => r.profile_id === "noah")).toHaveLength(1);
});
it("only accepts incoming requests and adds a friend once", () => {
  expect(updateDemoFriend({ profile_id: "maya", action: "accept" }).friend_ids).toContain("maya");
  expect(readDemoFriends().requests.some((r) => r.profile_id === "maya")).toBe(false);
  expect(() => updateDemoFriend({ profile_id: "maya", action: "accept" })).toThrow();
  updateDemoFriend({ profile_id: "noah", action: "send" });
  expect(() => updateDemoFriend({ profile_id: "noah", action: "accept" })).toThrow();
});
it("declines incoming and cancels outgoing without adding friends", () => {
  expect(() => updateDemoFriend({ profile_id: "maya", action: "cancel" })).toThrow();
  updateDemoFriend({ profile_id: "maya", action: "decline" });
  updateDemoFriend({ profile_id: "noah", action: "send" });
  expect(() => updateDemoFriend({ profile_id: "noah", action: "decline" })).toThrow();
  expect(updateDemoFriend({ profile_id: "noah", action: "cancel" }).requests).toEqual([]);
  expect(readDemoFriends().friend_ids).toEqual(["leo", "ava"]);
});
it("removes an existing friend and permits a new request", () => {
  expect(updateDemoFriend({ profile_id: "leo", action: "remove" }).friend_ids).not.toContain("leo");
  expect(updateDemoFriend({ profile_id: "leo", action: "send" }).requests).toContainEqual({ profile_id: "leo", direction: "outgoing" });
});
it("rejects self requests and unknown profiles", () => {
  const data = readDemoFriends();
  expect(() => applyFriendAction(data, { profile_id: data.self_id, action: "send" })).toThrow();
  expect(() => applyFriendAction(data, { profile_id: "missing", action: "send" })).toThrow();
});
it("keeps changes separate for different accounts and guests", () => {
  updateDemoFriend({ profile_id: "maya", action: "accept" });
  localStorage.setItem("qb:session", JSON.stringify({ name: "Alex", email: "alex@example.com" }));
  expect(readDemoFriends().friend_ids).not.toContain("maya");
  updateDemoFriend({ profile_id: "leo", action: "remove" });
  localStorage.setItem("qb:session", JSON.stringify({ name: "Guest", email: "", guest: true }));
  expect(readDemoFriends().friend_ids).toContain("maya");
  expect(readDemoFriends().friend_ids).toContain("leo");
});
it("requires a session and reports failed persistence", () => {
  localStorage.removeItem("qb:session");
  expect(() => readDemoFriends()).toThrow();
  localStorage.setItem("qb:session", JSON.stringify({ name: "Guest", email: "", guest: true }));
  const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  expect(() => updateDemoFriend({ profile_id: "maya", action: "accept" })).toThrow("couldn't save");
  spy.mockRestore();
  expect(readDemoFriends().friend_ids).not.toContain("maya");
});
it("returns safely from malformed saved data", () => {
  localStorage.setItem("quackback.friends:guest-demo", JSON.stringify({ friend_ids: ["leo", "leo", "unknown"], requests: [{ profile_id: "leo", direction: "incoming" }, null, { profile_id: "maya", direction: "incoming" }] }));
  expect(readDemoFriends().friend_ids).toEqual(["leo"]);
  expect(readDemoFriends().requests).toEqual([{ profile_id: "maya", direction: "incoming" }]);
});
it("uses the API adapter for the persisted demo flow", async () => {
  await updateFriend({ profile_id: "maya", action: "accept" });
  expect((await getFriends()).friend_ids).toContain("maya");
});