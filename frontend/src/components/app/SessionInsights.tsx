import { useNameCopy } from "@/lib/companion-name";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { keyPoints, type Turn } from "@/lib/api";
import { duckQuiz, teacherPoints, understandingDiagram } from "@/lib/understanding";

export function SessionInsights({ topic, turns, notes, tab, onTab, compare = false }: { topic: string; turns: Turn[]; notes: string | null; tab: "diagram" | "quiz"; onTab: (tab: "diagram" | "quiz") => void; compare?: boolean }) {
  const nameCopy = useNameCopy();
  const [correct, setCorrect] = useState(false);
  useEffect(() => setCorrect(compare), [compare]);
  const [failed, setFailed] = useState(false);
  const target = useRef<HTMLDivElement>(null);
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const points = correct ? keyPoints(notes ?? "", 6) : teacherPoints(turns);
  const code = understandingDiagram(topic, points);
  useEffect(() => {
    if (tab !== "diagram") return;
    let active = true;
    setFailed(false);
    import("mermaid").then(async ({ default: mermaid }) => {
      mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "neutral", flowchart: { htmlLabels: false }, maxTextSize: 5000 });
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const input = attempt === 0 ? code : understandingDiagram(topic, points.map((p) => p.replace(/[^a-z0-9 .,]/gi, " ")));
          await mermaid.parse(input);
          const { svg } = await mermaid.render(`understood${id}${attempt}`, input);
          if (active && target.current) target.current.innerHTML = svg;
          return;
        } catch { if (attempt === 1 && active) setFailed(true); }
      }
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [tab, code, id]);
  return (
    <section className="mt-5 w-full max-w-4xl rounded-lg border border-border bg-card p-4 text-left">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">What {nameCopy("Sam")} understood</h2><div className="flex gap-2"><Button size="sm" variant={tab === "diagram" ? "default" : "secondary"} onClick={() => onTab("diagram")}>Diagram</Button><Button size="sm" variant={tab === "quiz" ? "default" : "secondary"} onClick={() => onTab("quiz")}>Quiz {nameCopy("Sam")}</Button></div></div>
      <p className="mt-2 text-xs text-muted-foreground">Transcript preview · {nameCopy("Sam")} only repeats what you taught. Note matching isn't an AI correctness check.</p>
      {tab === "diagram" ? <>
        <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant={!correct ? "default" : "outline"} onClick={() => setCorrect(false)}>My version</Button><Button size="sm" variant={correct ? "default" : "outline"} disabled={!notes} onClick={() => setCorrect(true)}>Compare with source notes</Button></div>
        {points.length === 0 ? <p className="py-8 text-center text-muted-foreground">{correct ? "No source notes to compare yet." : nameCopy("Teach Sam something first.")}</p> : failed ? <ul className="mt-4 list-inside list-disc space-y-2 text-sm">{points.map((p, i) => <li key={i}>{p}</li>)}</ul> : <div ref={target} className="understanding-diagram mt-4 overflow-auto rounded-lg bg-board-paper p-3 text-board-ink" aria-label={nameCopy("Sam's understanding diagram")} />}
      </> : <div className="mt-4 space-y-3">
        {duckQuiz(turns, notes).map((q, i) => <article key={i} className="border-t border-border pt-3"><p className="text-sm font-bold">{i + 1}. {q.question}</p><p className="mt-2 text-sm">{nameCopy("Sam")}: “{q.answer}”</p><p className={q.matched ? "mt-2 text-xs text-covered" : "mt-2 text-xs text-missed"}>{q.matched ? "Found in your explanation" : "Not explained yet"}</p>{q.quote && <blockquote className="mt-2 border-l-2 border-primary pl-3 text-xs text-muted-foreground">Your words: {q.quote}</blockquote>}{q.reference && <details className="mt-2 text-xs text-muted-foreground"><summary className="cursor-pointer">Source comparison</summary><p className="mt-2">{q.reference}</p></details>}</article>)}
      </div>}
    </section>
  );
}