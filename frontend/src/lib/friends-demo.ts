import { getUser } from "./auth";
import type { FriendAction, FriendsData, FriendProfile } from "./api";

// Fictional profiles only: demo requests are never delivered to real people.
const profiles: FriendProfile[] = [
  { id: "maya", name: "Maya Chen", handle: "maya.makes.notes", subject: "Biology", xp: 740, streak: 6 },
  { id: "leo", name: "Leo Rivera", handle: "leo.logic", subject: "Computer science", xp: 420, streak: 3 },
  { id: "ava", name: "Ava Patel", handle: "ava.explains", subject: "Mathematics", xp: 1160, streak: 12 },
  { id: "noah", name: "Noah Kim", handle: "noah.in.the.pond", subject: "Physics", xp: 230, streak: 2 },
  { id: "zoe", name: "Zoe Brooks", handle: "zoe.studies", subject: "Economics", xp: 580, streak: 5 },
];
const keyFor = (id: string) => `quackback.friends:${encodeURIComponent(id)}`;
const identity = () => {
  const user = getUser();
  if (!user) throw new Error("Sign in or start a guest demo to see friends.");
  return user.guest ? "guest-demo" : user.email.trim().toLowerCase();
};
const initial = (id: string): FriendsData => ({
  self_id: id, profiles: structuredClone(profiles), friend_ids: ["leo", "ava"],
  requests: [{ profile_id: "maya", direction: "incoming" }],
});

export function readDemoFriends(): FriendsData {
  const id = identity();
  const data = initial(id);
  let saved: unknown;
  try { saved = JSON.parse(localStorage.getItem(keyFor(id)) ?? "null"); }
  catch { return data; }
  if (!saved || typeof saved !== "object") return data;
  const value = saved as Record<string, unknown>;
  const ids = new Set(profiles.map((p) => p.id));
  if (!Array.isArray(value["friend_ids"]) || !Array.isArray(value["requests"])) return data;
  data.friend_ids = [...new Set(value["friend_ids"].filter((v): v is string => typeof v === "string" && ids.has(v)))];
  data.requests = [];
  for (const raw of value["requests"]) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const profileId = r["profile_id"];
    const direction = r["direction"];
    if (typeof profileId === "string" && ids.has(profileId) && (direction === "incoming" || direction === "outgoing") &&
      !data.friend_ids.includes(profileId) && !data.requests.some((item) => item.profile_id === profileId)) {
      data.requests.push({ profile_id: profileId, direction });
    }
  }
  return data;
}

export function applyFriendAction(data: FriendsData, input: FriendAction): FriendsData {
  const { profile_id: id, action } = input;
  if (id === data.self_id) throw new Error("You can't add yourself.");
  if (!data.profiles.some((p) => p.id === id)) throw new Error("This person could not be found.");
  const next = structuredClone(data);
  const request = next.requests.find((r) => r.profile_id === id);
  const isFriend = next.friend_ids.includes(id);
  if (action === "send") {
    if (isFriend) throw new Error("You're already friends.");
    if (request) throw new Error("A request already exists for this person.");
    next.requests.push({ profile_id: id, direction: "outgoing" });
  } else if (action === "remove") {
    if (!isFriend) throw new Error("This person isn't on your friends list.");
    next.friend_ids = next.friend_ids.filter((friendId) => friendId !== id);
  } else {
    const expected = action === "cancel" ? "outgoing" : "incoming";
    if (!request || request.direction !== expected) throw new Error("This request is no longer available. Refresh and try again.");
    next.requests = next.requests.filter((r) => r.profile_id !== id);
    if (action === "accept") next.friend_ids.push(id);
  }
  return next;
}

export function updateDemoFriend(action: FriendAction): FriendsData {
  const next = applyFriendAction(readDemoFriends(), action);
  // Do not claim success when persistence fails.
  try { localStorage.setItem(keyFor(next.self_id), JSON.stringify({ friend_ids: next.friend_ids, requests: next.requests })); }
  catch { throw new Error("Your browser couldn't save this change. Allow site storage and try again."); }
  return next;
}