// Scripted photosynthesis session: every demo surface (auto-play, quiz, diagram, report) reads from here.
import type { Turn } from "@/lib/api";

export type ConceptState = "covered" | "partial" | "missed";
export interface Concept { label: string; state: ConceptState; note: string }
export interface QuizItem { question: string; answer: string; correct: boolean; usedFacts: string[]; evidence: string; reason: string }
export interface DiagramNode { id: string; label: string; missing?: boolean }
export interface Diagram { title: string; nodes: DiagramNode[]; caption: string }

const at = "2026-01-01T00:00:00.000Z";
export const DEMO_TOPIC = "Photosynthesis";
export const DEMO_TURNS: Turn[] = [
  { role: "student", text: "Hi! I don't know anything about photosynthesis yet. What is it?", at },
  { role: "teacher", text: "Plants make their own food using light.", at },
  { role: "student", text: "What part of the plant catches the light?", at },
  { role: "teacher", text: "Chlorophyll in the leaves absorbs sunlight.", at },
  { role: "student", text: "What does the plant mix with the light?", at },
  { role: "teacher", text: "The roots bring up water, and the plant turns it into sugar.", at },
  { role: "student", text: "Where does the sugar come from? I don't know that part yet.", at },
  { role: "teacher", text: "Oxygen is released as a by-product.", at },
  { role: "student", text: "Oh! So oxygen comes out at the end?", at },
];

export const DEMO_QUIZ: QuizItem[] = [
  { question: "What catches the light?", answer: "Chlorophyll in the leaves.", correct: true, usedFacts: ["Chlorophyll in the leaves absorbs sunlight."], evidence: "Chlorophyll in the leaves absorbs sunlight.", reason: "Your explanation named it directly." },
  { question: "What gas comes out?", answer: "Oxygen.", correct: true, usedFacts: ["Oxygen is released as a by-product."], evidence: "Oxygen is released as a by-product.", reason: "Your explanation named it directly." },
  { question: "What is the sugar made from?", answer: "Just water. That's what you told me.", correct: false, usedFacts: ["The roots bring up water, and the plant turns it into sugar."], evidence: "The roots bring up water, and the plant turns it into sugar.", reason: "Carbon dioxide was never mentioned, so Sam thinks sugar comes from water alone." },
];

export const DEMO_CONCEPTS: Concept[] = [
  { label: "Light capture", state: "covered", note: "Chlorophyll absorbs sunlight." },
  { label: "Oxygen release", state: "covered", note: "Named as a by-product." },
  { label: "Water uptake", state: "partial", note: "Mentioned, but shown as the only ingredient." },
  { label: "Carbon dioxide", state: "missed", note: "Never mentioned." },
];

export const DEMO_DIAGRAMS: Record<"sam" | "correct", Diagram> = {
  sam: { title: "Sam's version", caption: "Built only from what you said. The dashed box is a step you skipped.", nodes: [
    { id: "light", label: "Sunlight" }, { id: "chloro", label: "Chlorophyll" }, { id: "water", label: "Water" },
    { id: "co2", label: "Missing step", missing: true }, { id: "sugar", label: "Sugar + oxygen" },
  ] },
  correct: { title: "Correct version", caption: "Scripted reference for the demo, not AI-generated.", nodes: [
    { id: "light", label: "Sunlight" }, { id: "chloro", label: "Chlorophyll" }, { id: "water", label: "Water" },
    { id: "co2", label: "Carbon dioxide" }, { id: "sugar", label: "Sugar + oxygen" },
  ] },
};

export const DEMO_TAKEAWAY = "You explained light and oxygen well, but never said sugar is built from carbon dioxide.";

/** Teaching Score = share of quiz answers Sam got right from your explanation alone. */
export function teachingScore(quiz: Pick<QuizItem, "correct">[]): number {
  return quiz.length ? Math.round((quiz.filter((q) => q.correct).length / quiz.length) * 100) : 0;
}
