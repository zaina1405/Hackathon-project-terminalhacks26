import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Duck } from "@/components/app/Duck";
import { useNameCopy } from "@/lib/companion-name";
import { explanationFacts, factUsage } from "@/lib/session-learning";
import { DEMO_CONCEPTS, DEMO_DIAGRAMS, DEMO_QUIZ, DEMO_TAKEAWAY, DEMO_TOPIC, DEMO_TURNS, teachingScore } from "@/services/demoScript";
import { DiagramDrawing } from "./UnderstandingView";
import { ConceptBreakdown } from "./ScoreExplainer";
import { cn } from "@/lib/utils";

type Stage = "explain" | "diagram" | "quiz" | "report";
interface Beat { stage: Stage; turns: number; quiz: number; ms: number; label: string }

/** Scripted timeline with natural pacing. Fully local: no mic, network or backend needed. */
function timeline(): Beat[] {
  const beats: Beat[] = [];
  DEMO_TURNS.forEach((t, i) => beats.push({ stage: "explain", turns: i + 1, quiz: 0, ms: t.role === "teacher" ? 3200 : 2400, label: "Explaining" }));
  beats.push({ stage: "diagram", turns: DEMO_TURNS.length, quiz: 0, ms: 5200, label: "What Sam understood" });
  DEMO_QUIZ.forEach((_, i) => beats.push({ stage: "quiz", turns: DEMO_TURNS.length, quiz: i + 1, ms: 3600, label: "Quiz" }));
  beats.push({ stage: "report", turns: DEMO_TURNS.length, quiz: DEMO_QUIZ.length, ms: 9000, label: "Report" });
  return beats;
}

export function PresentationDemo({ onClose }: { onClose: () => void }) {
  const nameCopy = useNameCopy();
  const beats = useMemo(timeline, []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const close = useRef<HTMLButtonElement>(null);
  const beat = beats[step] ?? beats[0]!;
  useEffect(() => { close.current?.focus(); }, []);
  useEffect(() => {
    if (!playing || step >= beats.length - 1) return;
    const t = setTimeout(() => setStep((s) => s + 1), beat.ms);
    return () => clearTimeout(t);
  }, [playing, step, beat.ms, beats.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === " " && (e.target as HTMLElement).tagName !== "BUTTON") { e.preventDefault(); setPlaying((p) => !p); }
      if (e.key === "ArrowRight") setStep((s) => Math.min(beats.length - 1, s + 1));
      if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, beats.length]);

  const turns = DEMO_TURNS.slice(0, beat.turns);
  const facts = explanationFacts(turns);
  const usage = beat.quiz ? factUsage(DEMO_QUIZ.slice(0, beat.quiz)) : {};
  const lastSam = [...turns].reverse().find((t) => t.role === "student");
  const lastYou = [...turns].reverse().find((t) => t.role === "teacher");
  const stages: Stage[] = ["explain", "diagram", "quiz", "report"];

  return <div role="dialog" aria-modal="true" aria-label="Auto-play demo" className="presentation-demo fixed inset-0 z-[60] overflow-y-auto bg-background text-foreground">
    <div className="mx-auto flex min-h-full max-w-6xl flex-col px-5 py-6 md:px-10">
      <header className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1"><p className="text-sm text-muted-foreground">Auto-play demo · scripted, works offline</p><h2 className="text-3xl font-semibold">{DEMO_TOPIC}</h2></div>
        <ol className="flex gap-2 text-sm" aria-label="Demo progress">{stages.map((s) => <li key={s} className={cn("rounded-full border px-3 py-1 capitalize", beat.stage === s ? "border-primary bg-primary/20 font-semibold" : "border-border text-muted-foreground")}>{s === "explain" ? "Explain" : s === "diagram" ? "Diagram" : s === "quiz" ? "Quiz" : "Report"}</li>)}</ol>
        <div className="flex gap-1">
          <Button variant="outline" size="icon" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause demo" : "Play demo"}>{playing ? <Pause /> : <Play />}</Button>
          <Button variant="outline" size="icon" onClick={() => { setStep(0); setPlaying(true); }} aria-label="Restart demo"><RotateCcw /></Button>
          <Button ref={close} variant="outline" size="icon" onClick={onClose} aria-label="Close demo"><X /></Button>
        </div>
      </header>

      <div className="mt-6 grid flex-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section className="min-w-0 space-y-5" aria-live="polite">
          {beat.stage === "explain" && <>
            <div className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-4"><Duck mood={lastSam === turns.at(-1) ? "confused" : "listening"} className="w-full" /><div><p className="text-sm font-semibold text-pond">{nameCopy("Sam")}</p><p key={lastSam?.text} className="presentation-line mt-1 text-2xl font-medium leading-snug">{lastSam ? nameCopy(lastSam.text) : "…"}</p></div></div>
            {lastYou && <div className="border-l-4 border-primary pl-4"><p className="text-sm font-semibold text-muted-foreground">You</p><p key={lastYou.text} className="presentation-line mt-1 text-xl leading-relaxed">{lastYou.text}</p></div>}
          </>}
          {beat.stage === "diagram" && <div className="rounded-lg border border-border bg-board-paper p-4 text-board-ink"><h3 className="text-lg font-semibold">{nameCopy("What Sam understood")}</h3><div className="mt-4 overflow-x-auto"><DiagramDrawing diagram={DEMO_DIAGRAMS.sam} /></div><p className="mt-3 text-sm">The dashed box is a step you skipped.</p></div>}
          {beat.stage === "quiz" && <ol className="space-y-4">{DEMO_QUIZ.slice(0, beat.quiz).map((q, i) => <li key={q.question} className="presentation-line rounded-lg border border-border p-4">
            <div className="flex items-start justify-between gap-3"><p className="text-lg font-semibold">Q{i + 1}. {q.question}</p><span className={cn("rounded-full px-2.5 py-1 text-sm font-semibold", q.correct ? "bg-covered/15 text-covered" : "bg-missed/15 text-missed")}>{q.correct ? "Correct" : "Incorrect"}</span></div>
            <p className="mt-2 text-lg">{nameCopy("Sam")}: “{q.answer}”</p>
            {!q.correct && <p className="mt-3 rounded-md bg-missed/10 p-3 text-base"><span className="rounded-sm bg-missed/20 px-1 underline decoration-missed decoration-2">“{q.evidence}”</span><span className="mt-1 block text-sm font-semibold text-missed">This is the gap: {q.reason}</span></p>}
          </li>)}</ol>}
          {beat.stage === "report" && <div className="presentation-line space-y-5">
            <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Takeaway</p>
            <p className="text-2xl font-semibold leading-snug">{DEMO_TAKEAWAY}</p>
            <p className="text-6xl font-semibold">{teachingScore(DEMO_QUIZ)}<span className="text-2xl text-muted-foreground">/100</span></p>
            <p className="text-sm text-muted-foreground">Teaching Score · 2 of 3 quiz answers right, using only your explanation.</p>
            <ConceptBreakdown concepts={DEMO_CONCEPTS} />
          </div>}
        </section>

        <aside className="min-w-0 rounded-lg border border-border p-4">
          <h3 className="font-semibold">{nameCopy("Sam's brain")}</h3>
          {facts.length ? <ul className="mt-3 list-disc space-y-2 pl-5">{facts.map((f) => <li key={f} className={cn("presentation-line", usage[f] && "rounded-sm bg-primary/25 px-1")}>{f}{usage[f] && <span className="ml-2 text-sm font-semibold">Used for Q{usage[f]!.join(", Q")}</span>}</li>)}</ul> : <p className="mt-3 text-muted-foreground">Empty. {nameCopy("Sam")} hasn't been taught anything yet.</p>}
          <p className="mt-4 text-sm font-medium text-muted-foreground">{nameCopy("Sam knows nothing else.")}</p>
        </aside>
      </div>
      <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden><div className="h-full bg-primary transition-all duration-500" style={{ width: `${((step + 1) / beats.length) * 100}%` }} /></div>
      <p className="mt-2 text-center text-xs text-muted-foreground">Space pauses · arrows step · Esc closes</p>
    </div>
  </div>;
}
