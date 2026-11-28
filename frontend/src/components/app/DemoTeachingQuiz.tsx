import type { Turn } from "@/lib/api";
import { demoTeachingQuiz, quizConcepts } from "@/lib/session-learning";
import { ConceptBreakdown, ScoreHelp } from "@/components/study/ScoreExplainer";
import { useNameCopy } from "@/lib/companion-name";

export function DemoTeachingQuiz({ turns }: { turns: Turn[] }) {
  const nameCopy = useNameCopy();
  const quiz = demoTeachingQuiz(turns);
  if (!quiz) return <p className="text-sm text-muted-foreground">{nameCopy("Teach Sam something before the quiz.")}</p>;
  return <section className="w-full max-w-4xl border-y border-border py-5" aria-label="Demo teaching quiz">
    <h2 className="text-lg font-semibold">{nameCopy("Sam's quiz")}</h2>
    <p className="mt-2 text-xs text-muted-foreground">Scripted demo · two recall answers and one deliberately incomplete answer. This is not factual grading.</p>
    <ol className="mt-4 space-y-5">{quiz.questions.map((question, index) => <li key={question.question} className="border-t border-border pt-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-sm font-semibold">{index + 1}. {question.question}</h3><span className={question.correct ? "rounded-md bg-covered/10 px-2 py-1 text-xs text-covered" : "rounded-md bg-missed/10 px-2 py-1 text-xs text-missed"}>{question.correct ? "Correct" : "Incorrect"}</span></div>
      <p className="mt-2 text-sm">{nameCopy("Sam's answer")}: {question.answer}</p>
      <p className="mt-1 text-xs text-muted-foreground">{nameCopy("Used from Sam's brain")}: highlighted as Q{index + 1}</p>
      <p className="mt-2 text-xs text-muted-foreground">{question.reason}</p>
      <blockquote className="mt-3 border-l-2 border-primary pl-3 text-sm"><p className="mb-1 text-xs text-muted-foreground">{question.correct ? "Exact sentence from your explanation" : "Exact sentence behind the incomplete answer"}</p>“{question.evidence}”</blockquote>
    </li>)}</ol>
    <div className="mt-6 flex items-baseline justify-between border-t border-border pt-4"><h3 className="font-semibold">Teaching Score</h3><p className="text-2xl font-semibold">{quiz.score}<span className="text-sm text-muted-foreground">/100</span></p></div>
    <div className="mt-1 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">Demo score · 2 of 3 answers correct</p><ScoreHelp /></div>
    <ConceptBreakdown concepts={quizConcepts(quiz.questions)} className="mt-5" />
  </section>;
}