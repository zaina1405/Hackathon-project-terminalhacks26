// Turns a typed/said line into a VoiceOS command. Pure so it can be tested without a session.
export type VoiceCommand =
  | { kind: "start"; topic: string; learn?: boolean }
  | { kind: "finish" }
  | { kind: "draw" | "compare" | "quiz" | "report" | "simplify" | "new-topic" | "refuse-answer" | "brain" | "retry" | "ready" | "learn-first" | "hands-free-off" | "hint" }
  | { kind: "say"; text: string };

const FINISH = /^(?:fin(?:ish|sh)|end|stop|done)(?:\s+(?:it|this|up))?(?:\s+and\s+(?:score|grade)\s+me)?$/i;
const SCORE_ME = /^(?:score|grade)\s+me$/i;
const START = /^(?:hey\s+sam[,!\s]+)?(?:start|begin)\s+(?:teaching\s+|learning\s+|lesson\s+on\s+)?(.+)$/i;
const TEACH_ME = /^(?:teach\s+me|teach|explain)\s+(.+)$/i;

/**
 * `inSession` keeps "explain photosynthesis" from restarting a topic mid-session:
 * once Sam is listening, only the finish command is special.
 */
export function parseVoiceCommand(raw: string, opts: { inSession: boolean }): VoiceCommand {
  const text = raw.trim().replace(/\s+/g, " ");
  if (!text) return { kind: "say", text: "" };
  const bare = text.replace(/[.!?]+$/, "").trim();
  if (FINISH.test(bare) || SCORE_ME.test(bare) || /^end session$/i.test(bare)) return { kind: "finish" };
  if (/^show (?:me )?(?:the |my )?report$/i.test(bare)) return { kind: "report" };
  if (/^(?:teach it again|try again|retry)$/i.test(bare)) return { kind: "retry" };
  if (/^(?:stop listening|mic off)$/i.test(bare)) return { kind: "hands-free-off" };
  if (/^(?:show |open )?(?:sam'?s |the )?brain$/i.test(bare)) return { kind: "brain" };
  if (opts.inSession) {
    if (/^(?:give me a |another |a )?hint(?: please)?$/i.test(bare) || /^i(?:'m| am) stuck$/i.test(bare)) return { kind: "hint" };
    if (/^(?:draw it|show (?:me )?the (?:diagram|drawing))$/i.test(bare)) return { kind: "draw" };
    if (/^(?:i'?m ready|i am ready|let'?s go|ready)$/i.test(bare)) return { kind: "ready" };
    if (/^show me the difference$/i.test(bare)) return { kind: "compare" };
    if (/^quiz me$/i.test(bare)) return { kind: "quiz" };
    if (/^explain it like (?:i'm|i am) five$/i.test(bare)) return { kind: "simplify" };
    if (/^new topic$/i.test(bare)) return { kind: "new-topic" };
    if (/^(?:just )?tell me the answer$/i.test(bare)) return { kind: "refuse-answer" };
  }
  if (!opts.inSession) {
    if (/^(?:learn it first|learn first)\s+(.+)$/i.test(bare)) return { kind: "start", topic: bare.replace(/^(?:learn it first|learn first)\s+/i, ""), learn: true };
    const session = /^(?:hey\s+(?:voiceos|voice os|sam)[,!\s]+)?(?:start|begin|new)\s+(?:a\s+)?(?:new\s+)?session(?:\s+(?:on|about)\s+(.+))?$/i.exec(bare);
    if (session) return session[1] ? { kind: "start", topic: session[1].trim() } : { kind: "new-topic" };
    const plain = bare.replace(/^hey\s+(?:voiceos|voice os)[,!\s]+/i, "").replace(/^teach\s+sam\s+/i, "teach ");
    const topic = START.exec(plain)?.[1]?.trim() ?? TEACH_ME.exec(plain)?.[1]?.trim();
    if (topic) return { kind: "start", topic };
  }
  return { kind: "say", text };
}
