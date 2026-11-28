// Client for the FastAPI backend (see docs/API.md in the backend repo).
// Set VITE_API_URL to the backend URL. Without it, an in-browser mock is used.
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
}

const BASE = (import.meta.env["VITE_API_URL"] as string | undefined)?.replace(/\/$/, "");
export const usingMock = !BASE;

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { ...init, headers: { "Content-Type": "application/json" } });
  if (!res.ok) {
    const body = await res.json().catch(() => null) as { detail?: string } | null;
    throw new Error(body?.detail ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

// ---------- mock ----------
const mockSessions = new Map<string, Session>();
const lines = [
  "Wait, why does that happen?",
  "Can you give me an example?",
  "So it's kind of like… a battery? Or is that wrong?",
  "Hmm, what happens if that part is missing?",
  "Okay quiz time! Can you explain the main steps again, in order?",
  "What's the most common mistake people make with this?",
];
const now = () => new Date().toISOString();
const delay = () => new Promise((r) => setTimeout(r, 600));
function mockReply(s: Session, msg: string): StudentReply {
  s.turns.push({ role: "student", text: msg, at: now() });
  return { session_id: s.session_id, student_message: msg, turn_count: s.turns.filter((t) => t.role === "teacher").length, phase: s.phase };
}

export type StartMode = "learn" | "teach";
export interface StartInput { topic: string; notes?: string; files?: File[]; mode: StartMode }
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
    body.set("topic", topic); body.set("mode", input.mode); body.set("channel", "web");
    if (input.notes) body.set("source_material", input.notes);
    input.files?.forEach((f) => body.append("files", f));
    const res = await fetch(`${BASE}/sessions`, { method: "POST", body });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return res.json() as Promise<StartReply>;
  }
  await delay();
  const material = [input.notes ?? "", await readText(input.files ?? [])].join("\n\n").trim();
  const id = Math.random().toString(16).slice(2, 14);
  const s: Session = { session_id: id, topic, source_material: material || null, channel: "web", phase: "learning", turns: [], score: null, created_at: now() };
  mockSessions.set(id, s);
  const pts = keyPoints(material);
  const focus = pts[0] ?? `the single most important idea in ${topic}`;
  const ask = `Okay teacher! Let's start small. Can you explain this part to me: "${focus}"?`;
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
  const s = mockSessions.get(id);
  if (!s) throw new Error("Session not found");
  s.turns.push({ role: "teacher", text, at: now() });
  const n = s.turns.filter((t) => t.role === "teacher").length;
  if (n >= 4) s.phase = "quiz";
  return mockReply(s, lines[(n - 1) % lines.length] ?? "Tell me more!");
}

export async function finish(id: string): Promise<ScoreReport> {
  if (BASE) return http(`/sessions/${id}/finish`, { method: "POST" });
  await delay();
  const s = mockSessions.get(id);
  const firstQuote = s?.turns.find((t) => t.role === "teacher")?.text.slice(0, 60) ?? "it just happens";
  const report: ScoreReport = {
    overall: 72, accuracy: 80, completeness: 60, handling_questions: 70,
    strengths: ["Clear explanation of the inputs and outputs", "Good use of an everyday example"],
    gaps: [
      { quote: firstQuote, issue: "Skipped why this step matters.", fix: "Connect each step to the result it produces." },
      { quote: "(not covered)", issue: "Never described the stages in order.", fix: "Walk through the stages one by one, first to last." },
    ],
    summary: "Solid grasp of the basics, but shaky on the details. One more pass on the stages and you're ready.",
  };
  if (s) { s.phase = "finished"; s.score = report; }
  return report;
}

export async function getSession(id: string): Promise<Session> {
  if (BASE) return http(`/sessions/${id}`);
  const s = mockSessions.get(id);
  if (!s) throw new Error("Session not found");
  return structuredClone(s);
}

export async function listSessions(): Promise<Session[]> {
  if (BASE) return http("/sessions");
  return [...mockSessions.values()].reverse().map((s) => structuredClone(s));
}
