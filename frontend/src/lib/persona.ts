// Sam's personality and understanding level for a session. Sent to the backend with the start request;
// the in-browser mock uses the lines below. The chosen values are stored in settings.ts.
export type Personality = "curious" | "goofy" | "skeptic" | "shy" | "examiner";
export type Level = "kid" | "highschool" | "college" | "senior";

export const personalities: { id: Personality; name: string; emoji: string; blurb: string }[] = [
  { id: "curious", name: "Curious", emoji: "🐣", blurb: "Asks why about everything" },
  { id: "goofy", name: "Goofy", emoji: "🤪", blurb: "Jokes around, gets things mixed up" },
  { id: "skeptic", name: "Skeptic", emoji: "🧐", blurb: "Pushes back, wants proof" },
  { id: "shy", name: "Shy", emoji: "🥺", blurb: "Quiet, needs gentle steps" },
  { id: "examiner", name: "Examiner", emoji: "🪖", blurb: "Short, precise exam questions" },
];
export const levels: { id: Level; name: string; blurb: string }[] = [
  { id: "kid", name: "Little kid", blurb: "Simple words only" },
  { id: "highschool", name: "High schooler", blurb: "Knows the basics" },
  { id: "college", name: "College student", blurb: "Wants the details" },
  { id: "senior", name: "Senior", blurb: "Patient, needs it plain and clear" },
];

export const QUIZ_INTRO = "Let's test the waters!";
/** Make sure the first quiz message opens with the quiz prompt. */
export function withQuizIntro(msg: string) {
  return msg.trim().toLowerCase().startsWith(QUIZ_INTRO.toLowerCase().slice(0, -1)) ? msg : `${QUIZ_INTRO} ${msg}`;
}

const asks: Record<Level, string[]> = {
  kid: ["Wait, what does that word mean?", "Is it kind of like a toy or something?", "Why though? Why why why?"],
  highschool: ["Why does that happen?", "Can you give me an example?", "What happens if that part is missing?"],
  college: ["What's the mechanism behind that?", "Where does that explanation break down?", "How does that connect to the bigger picture?"],
  senior: ["Could you say that a little slower, dear?", "Back in my day we didn't have this. What's it for?", "Can you compare it to something I'd know?"],
};
const flavor: Record<Personality, (s: string) => string> = {
  curious: (s) => `Ooh! ${s}`,
  goofy: (s) => `Quack quack, ${s.charAt(0).toLowerCase()}${s.slice(1)} Or is it secretly about bread?`,
  skeptic: (s) => `Hmm, I'm not convinced. ${s}`,
  shy: (s) => `Um… sorry, ${s.charAt(0).toLowerCase()}${s.slice(1)}`,
  examiner: (s) => `Teacher, be precise. ${s}`,
};
const quizAsk: Record<Level, string> = {
  kid: "Can you tell me the whole thing again, super simple?",
  highschool: "Can you explain the main steps again, in order?",
  college: "Walk me through it precisely, and tell me the most common misconception.",
  senior: "Explain it to me again, nice and clear, from the start.",
};

export function studentLine(p: Personality, l: Level, turn: number, quiz: boolean) {
  const base = quiz ? quizAsk[l] : asks[l][(turn - 1) % asks[l].length]!;
  return flavor[p](base);
}
export function openingLine(p: Personality, l: Level, focus: string) {
  return flavor[p](`Okay teacher! Let's start small. Can you explain this part to me: "${focus}"?`);
}

