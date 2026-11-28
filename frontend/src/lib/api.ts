// Client for the FastAPI backend (see docs/API.md in the backend repo).
// Set VITE_API_URL to the backend URL. Without it, an in-browser mock is used.
import { companionCopy } from "./companion-name";
export type Phase = "learning" | "quiz" | "finished";
export type Channel = "web" | "voiceos";

export interface StudentReply { session_id: string; student_message: string; turn_count: number; phase: Phase }
export interface Gap { quote: string; issue: string; fix: string }
export interface ScoreReport {
  overall: number; accuracy: number; completeness: number; handling_questions: number;
  strengths: string[]; gaps: Gap[]; summary: string;
}
export interface Turn { role: "teacher" | "student"; text: string; at: string }
export interface Session {
  session_id: string; topic: string; source_material: string | null; channel: Channel;
  phase: Phase; turns: Turn[]; score: ScoreReport | null; created_at: string;
  /** The session VoiceOS commands act on. */
  voice_active?: boolean;
}

import { API_BASE_URL } from "./config";
const BASE = API_BASE_URL || undefined;
export const usingMock = !BASE;

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: { "Content-Type": "application/json" } });
  if (!res.ok) {
    const body = await res.json().catch(() => null) as { detail?: string } | null;
    throw new Error(body?.detail ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

import { studentLine, openingLine, withQuizIntro, type Personality, type Level } from "./persona";
import { awardSessionXP, syncSessionXP } from "./earned-progress";
import { getUser } from "./auth";
import { exampleSessions, isExampleSession } from "./demo-sessions";
import { demoTeachingQuiz } from "./session-learning";

function guestExamples() { return getUser()?.guest ? exampleSessions() : []; }

// ---------- mock ----------
const mockSessions = new Map<string, Session>();
const mockPersona = new Map<string, { personality: Personality; level: Level }>();
const mockReview = new Map<string, string[]>();
let restored = false;
function restoreMock() {
  if (restored || typeof window === "undefined") return;
  restored = true;
  try {
    const saved = JSON.parse(localStorage.getItem("quackback.mockSessions") ?? "[]") as Session[];
    if (Array.isArray(saved)) saved.filter((s) => s && typeof s.session_id === "string" && Array.isArray(s.turns)).slice(-100).forEach((s) => {
      mockSessions.set(s.session_id, s);
      if (s.source_material?.startsWith("Review focus:")) mockReview.set(s.session_id, keyPoints(s.source_material));
    });
    syncSessionXP([...mockSessions.values()]);
  } catch { /* invalid/blocked storage: keep the in-memory demo */ }
}
function saveMock() {
  try { localStorage.setItem("quackback.mockSessions", JSON.stringify([...mockSessions.values()].slice(-100))); } catch { /* keep the current session usable */ }
}
const now = () => new Date().toISOString();
const delay = () => new Promise((r) => setTimeout(r, 600));
function mockReply(s: Session, msg: string): StudentReply {
  s.turns.push({ role: "student", text: msg, at: now() });
  saveMock();
  return { session_id: s.session_id, student_message: msg, turn_count: s.turns.filter((t) => t.role === "teacher").length, phase: s.phase };
}

export type StartMode = "learn" | "teach";
export interface StartInput { topic: string; notes?: string; files?: File[]; mode: StartMode; personality?: Personality; level?: Level; channel?: Channel }
/** Opening reply. In "learn" mode the backend also returns a short lesson to read before teaching. */
export interface StartReply extends StudentReply { lesson?: { title: string; points: string[] } }

const TEXT_EXT = /\.(txt|md|markdown|csv|json|html?|tex|rtf)$/i;
async function readText(files: File[]) {
  const parts = await Promise.all(files.filter((f) => TEXT_EXT.test(f.name) || f.type.startsWith("text/")).map((f) => f.text()));
  return parts.join("\n\n");
}
/** Pull a few short, meaningful lines out of notes to use as lesson points / prompts. */
export function keyPoints(text: string, max = 4): string[] {
  return text.split(/\n+|(?<=[.!?])\s+/).map((l) => l.replace(/^[#*\-\d.\s]+/, "").trim())
    .filter((l) => l.length >= 20 && l.length <= 180).slice(0, max);
}

export async function startSession(input: StartInput): Promise<StartReply> {
  const topic = input.topic.trim() || input.files?.[0]?.name.replace(/\.[^.]+$/, "") || "My notes";
  if (BASE) {
    const body = new FormData();
    body.set("topic", topic); body.set("mode", input.mode); body.set("channel", input.channel ?? "web");
    body.set("personality", input.personality ?? "curious"); body.set("level", input.level ?? "highschool");
    if (input.notes) body.set("source_material", input.notes);
    input.files?.forEach((f) => body.append("files", f));
    const res = await fetch(`${BASE}/sessions`, { method: "POST", body });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return res.json() as Promise<StartReply>;
  }
  await delay();
  restoreMock();
  const material = [input.notes ?? "", await readText(input.files ?? [])].join("\n\n").trim();
  const id = Math.random().toString(16).slice(2, 14);
  const s: Session = { session_id: id, topic, source_material: material || null, channel: input.channel ?? "web", phase: "learning", turns: [], score: null, created_at: now() };
  mockSessions.set(id, s);
  const persona = { personality: input.personality ?? "curious", level: input.level ?? "highschool" } as const;
  mockPersona.set(id, persona);
  const pts = keyPoints(material);
  if (material.startsWith("Review focus:")) mockReview.set(id, pts);
  const focus = pts[0] ?? `the single most important idea in ${topic}`;
  const ask = openingLine(persona.personality, persona.level, focus);
  if (input.mode === "learn") {
    const points = pts.length ? pts : [
      `What ${topic} is, in one plain sentence.`,
      `The main parts or steps, in order.`,
      `Why it matters, with one real-world example.`,
      `The most common mistake people make about it.`,
    ];
    return { ...mockReply(s, ask), lesson: { title: `Quick lesson: ${topic}`, points } };
  }
  return mockReply(s, ask);
}

export async function teach(id: string, text: string): Promise<StudentReply> {
  if (BASE) return http(`/sessions/${id}/turns`, { method: "POST", body: JSON.stringify({ text }) });
  await delay();
  restoreMock();
  if (isExampleSession(id)) throw new Error("Example sessions are read-only. Start a new session to practice.");
  const s = mockSessions.get(id);
  if (!s) throw new Error("Session not found");
  s.turns.push({ role: "teacher", text, at: now() });
  const n = s.turns.filter((t) => t.role === "teacher").length;
  const wasQuiz = s.phase === "quiz";
  if (n >= 4) s.phase = "quiz";
  const p = mockPersona.get(id) ?? { personality: "curious", level: "highschool" };
  const focus = mockReview.get(id);
  const line = /^(?:just )?tell me the answer[.!?]*$/i.test(text.trim())
    ? "I don't know the answer yet. You're the teacher! Can you explain it to me?"
    : focus?.length ? `Can you explain this in your own words, with an example: ${focus[n % focus.length]}?` : studentLine(p.personality, p.level, n, s.phase === "quiz");
  return mockReply(s, s.phase === "quiz" && !wasQuiz ? withQuizIntro(line) : line);
}

export interface HintReply { session_id: string; level: number; kind: "nudge" | "hint" | "reveal"; hint: string; turn_count: number; phase: Phase }
const mockHints = new Map<string, number>();
/** Escalating hint: nudge, then hint, then reveal. A new teaching turn resets it. */
export async function getHint(id: string): Promise<HintReply> {
  if (BASE) return http<HintReply>(`/sessions/${id}/hint`, { method: "POST" });
  await delay();
  restoreMock();
  const s = mockSessions.get(id);
  if (!s) throw new Error("Session not found");
  const lastTeach = s.turns.map((t) => t.role).lastIndexOf("teacher");
  const sinceTeach = s.turns.slice(lastTeach + 1).length;
  const level = Math.min((sinceTeach > 1 ? mockHints.get(id) ?? 0 : 0) + 1, 3);
  mockHints.set(id, level);
  const kind = (["nudge", "hint", "reveal"] as const)[level - 1]!;
  const text = level === 1 ? `Hmm, think about what ${s.topic} actually needs to work. What comes first?`
    : level === 2 ? `Here's a hint: start with the main ingredients of ${s.topic}, then say what happens to them.`
    : `Okay, here's the big idea: ${keyPoints(s.source_material ?? "")[0] ?? `explain what ${s.topic} is, its main steps in order, and why it matters`}. Can you teach that back to me?`;
  s.turns.push({ role: "student", text, at: now() });
  saveMock();
  return { session_id: id, level, kind, hint: text, turn_count: s.turns.filter((t) => t.role === "teacher").length, phase: s.phase };
}

export async function finish(id: string): Promise<ScoreReport> {
  if (BASE) {
    const report = await http<ScoreReport>(`/sessions/${id}/finish`, { method: "POST" });
    awardSessionXP(id, report.overall);
    return report;
  }
  const example = guestExamples().find((s) => s.session_id === id);
  if (example?.score) return example.score;
  await delay();
  restoreMock();
  const s = mockSessions.get(id);
  if (!s) throw new Error("Session not found");
  if (s.score) { awardSessionXP(id, s.score.overall); return s.score; }
  const quiz = demoTeachingQuiz(s.turns);
  const missed = quiz?.questions.find((question) => !question.correct);
  const report: ScoreReport = {
    overall: quiz?.score ?? 0, accuracy: quiz?.score ?? 0, completeness: quiz?.score ?? 0, handling_questions: quiz?.score ?? 0,
    strengths: quiz ? [companionCopy("Sam recalled your first statement verbatim"), companionCopy("Sam recalled another statement from your explanation")] : [],
    gaps: missed ? [{ quote: missed.evidence, issue: missed.reason, fix: "Add a supporting detail or example to this statement, then teach it again." }] : [],
    summary: "Scripted demo Teaching Score: two recall answers and one deliberately incomplete answer. This is not AI-verified factual grading.",
  };
  if (s) { s.phase = "finished"; s.score = report; }
  awardSessionXP(id, report.overall);
  saveMock();
  return report;
}

/** Remove a session from history. */
export async function deleteSession(id: string): Promise<void> {
  if (BASE) { await http(`/sessions/${id}`, { method: "DELETE" }); return; }
  restoreMock();
  mockSessions.delete(id);
  saveMock();
}

/** "Continue in VoiceOS": voice commands now act on this session. */
export async function activateSession(id: string): Promise<void> {
  if (BASE) { await http(`/sessions/${id}/activate`, { method: "POST" }); return; }
  restoreMock();
  mockSessions.forEach((s) => { s.voice_active = s.session_id === id; });
  saveMock();
}

export async function getSession(id: string): Promise<Session> {
  if (BASE) return http(`/sessions/${id}`);
  const example = guestExamples().find((s) => s.session_id === id);
  if (example) return example;
  restoreMock();
  const s = mockSessions.get(id);
  if (!s) throw new Error("Session not found");
  return structuredClone(s);
}

export async function listSessions(): Promise<Session[]> {
  if (BASE) {
    const sessions = await http<Session[]>("/sessions");
    syncSessionXP(sessions);
    return sessions;
  }
  restoreMock();
  syncSessionXP([...mockSessions.values()]);
  return [...mockSessions.values()].reverse().map((s) => structuredClone(s)).concat(guestExamples());
}

// Friends contract for the separately built backend; see docs/friends-api.md.
export interface FriendProfile {
  id: string; name: string; handle: string; subject: string; xp: number; streak: number;
}
export interface FriendRequest { profile_id: string; direction: "incoming" | "outgoing" }
export interface FriendsData {
  self_id: string; profiles: FriendProfile[]; friend_ids: string[]; requests: FriendRequest[];
}
export interface FriendAction {
  profile_id: string; action: "send" | "accept" | "decline" | "cancel" | "remove";
}
export async function getFriends(): Promise<FriendsData> {
  if (BASE) return http<FriendsData>("/friends");
  return (await import("./friends-demo")).readDemoFriends();
}
export async function updateFriend(action: FriendAction): Promise<FriendsData> {
  if (BASE) return http<FriendsData>("/friends/actions", { method: "POST", body: JSON.stringify(action) });
  return (await import("./friends-demo")).updateDemoFriend(action);
}
