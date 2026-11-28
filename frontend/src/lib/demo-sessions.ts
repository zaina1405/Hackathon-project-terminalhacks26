import type { Session, ScoreReport } from "./api";

const PREFIX = "demo-example-";
export const isExampleSession = (id: string) => id.startsWith(PREFIX);

function example(id: string, topic: string, notes: string, conversation: string[], score: ScoreReport): Session {
  return {
    session_id: `${PREFIX}${id}`, topic, source_material: notes, channel: "web", phase: "finished",
    created_at: "2026-11-26T15:00:00.000Z", score,
    turns: conversation.map((text, i) => ({ role: i % 2 === 0 ? "student" : "teacher", text, at: new Date(Date.UTC(2026, 10, 26, 15, i)).toISOString() })),
  };
}

/** Fictional, read-only examples; never persisted as learner sessions or awarded XP. */
export function exampleSessions(): Session[] {
  return [
    example("photosynthesis", "Photosynthesis", "Photosynthesis converts light energy into chemical energy stored in sugars.\nLight-dependent reactions in thylakoid membranes split water, release oxygen, and produce ATP and NADPH.\nThe Calvin cycle in the stroma uses carbon dioxide, ATP, and NADPH to build sugars.", [
      "What does photosynthesis let a plant do?",
      "A plant uses sunlight to turn water and carbon dioxide into sugars. The sugars store energy, and oxygen is released.",
      "Where does the oxygen come from, and what happens to the light energy?",
      "The oxygen comes from splitting water during the light-dependent reactions. Light energy is captured in ATP and NADPH in the thylakoid membranes.",
      "Let's test the waters! Does the Calvin cycle need light directly?",
      "No. It happens in the stroma and uses ATP and NADPH from the light reactions to fix carbon dioxide into sugars. It depends on those products, not light directly.",
    ], {
      overall: 94, accuracy: 96, completeness: 90, handling_questions: 96,
      strengths: ["Correctly traced oxygen back to water", "Distinguished the locations and roles of both reaction stages"],
      gaps: [{ quote: "fix carbon dioxide into sugars", issue: "The carbon-fixation step was described broadly.", fix: "Explain that RuBisCO attaches carbon dioxide to RuBP, and the cycle produces G3P used to build sugars." }],
      summary: "Example report: a strong explanation of energy flow, with one detail to review in carbon fixation.",
    }),
    example("newtons-laws", "Newton’s laws of motion", "Newton's first law: velocity remains constant unless a net external force acts.\nNewton's second law: net force equals mass times acceleration (F = ma).\nNewton's third law: interacting objects exert equal and opposite forces on each other.", [
      "How would you explain Newton’s first law using a bus ride?",
      "When a bus brakes, your body keeps moving forward until the seat belt applies a force. That is inertia: objects resist changes in their motion.",
      "What changes if you push an empty cart and a full cart with the same net force?",
      "The full cart has more mass, so its acceleration is smaller. F = ma means acceleration equals net force divided by mass.",
      "Let's test the waters! If action and reaction are equal, why does anything move?",
      "I think the forces cancel each other, but the stronger object still moves forward.",
    ], {
      overall: 76, accuracy: 72, completeness: 84, handling_questions: 68,
      strengths: ["Used a clear everyday example of inertia", "Correctly related mass to acceleration at a fixed net force"],
      gaps: [{ quote: "the forces cancel each other", issue: "Third-law forces act on different objects, so they do not cancel on a single object.", fix: "Draw separate force diagrams. A cart moves when the forces acting on that cart have a nonzero net force." }],
      summary: "Example report: the first two laws are clear; revisit which object each third-law force acts on.",
    }),
    example("binary-search", "Binary search", "Binary search requires sorted data.\nCompare the target with the middle element and discard the half that cannot contain it.\nRepeat until the target is found or the search interval is empty.\nTime complexity is O(log n); iterative auxiliary space is O(1).", [
      "How would you find 23 in the sorted list [3, 8, 12, 17, 23, 31, 42]?",
      "Start at the middle, 17. Since 23 is larger, search only the right half. Its middle is 31, so look left and find 23.",
      "Why must the list be sorted?",
      "Sorting tells us that every value left of the middle is smaller and every value right is larger. Without that, we cannot safely discard half the list.",
      "Let's test the waters! What happens if the target is missing, and how does the work grow?",
      "Stop when the lower bound passes the upper bound and return not found. Each comparison halves the remaining range, so the time is O(log n). The iterative version only needs a few indices, so extra space is O(1).",
    ], {
      overall: 88, accuracy: 92, completeness: 82, handling_questions: 90,
      strengths: ["Walked through a concrete search with the correct comparisons", "Explained the sorted-data requirement and the missing-target stopping condition"],
      gaps: [{ quote: "search only the right half", issue: "The exact bound updates were not stated.", fix: "For an inclusive interval, set low = mid + 1 or high = mid - 1 to exclude the already-checked middle and avoid infinite loops." }],
      summary: "Example report: the algorithm and its complexity are well explained; practice precise bound updates next.",
    }),
  ];
}