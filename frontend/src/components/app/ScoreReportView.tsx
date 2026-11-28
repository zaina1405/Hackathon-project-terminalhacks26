import { useNameCopy } from "@/lib/companion-name";
import { Check, Quote, Wrench } from "lucide-react";
import type { ScoreReport } from "@/lib/api";
import { ConceptBreakdown, ScoreHelp } from "@/components/study/ScoreExplainer";
import { reportConcepts } from "@/lib/report-insights";

function verdict(n: number) {
  if (n >= 85) return "Exam-ready. Sam is impressed.";
  if (n >= 70) return "Almost there. A couple of gaps to patch.";
  if (n >= 50) return "Getting there. Another round would help.";
  return "Sam's still confused. Let's go again.";
}

function Ring({ value }: { value: number }) {
  const r = 70, c = 2 * Math.PI * r;
  return (
    <div className="relative size-48">
      <svg viewBox="0 0 160 160" className="size-full -rotate-90">
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--muted)" strokeWidth="14" />
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--primary)" strokeWidth="14" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} className="transition-[stroke-dashoffset] duration-1000" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div><span className="font-display text-6xl font-semibold">{value}</span><p className="text-xs text-muted-foreground">out of 100</p></div>
      </div>
    </div>
  );
}

function Sub({ label, value }: { label: string; value: number }) {
  const tone = value >= 75 ? "bg-covered" : value >= 50 ? "bg-shaky" : "bg-missed";
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-baseline justify-between"><span className="text-sm text-muted-foreground">{label}</span><span className="font-display text-3xl font-semibold">{value}</span></div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${tone}`} style={{ width: `${value}%` }} /></div>
    </div>
  );
}

export function ScoreReportView({ report }: { report: ScoreReport }) {
  const nameCopy = useNameCopy();
  return (
    <div className="space-y-8">
      <div className="grid items-center gap-6 border-y border-border py-8 md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="justify-self-center"><Ring value={report.overall} /></div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3"><p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Teaching score</p><ScoreHelp /></div>
          <h2 className="mt-2 text-3xl font-semibold">{nameCopy(verdict(report.overall))}</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">{nameCopy(report.summary)}</p>
        </div>
      </div>

      <ConceptBreakdown concepts={reportConcepts(report)} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Sub label="Accuracy" value={report.accuracy} />
        <Sub label="Completeness" value={report.completeness} />
        <Sub label="Handling questions" value={report.handling_questions} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section className="border-t border-border pt-5">
          <h3 className="text-lg font-semibold">What you nailed</h3>
          <ul className="mt-4 space-y-3">
            {report.strengths.map((s) => (
              <li key={s} className="flex items-start gap-3 text-sm">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-covered/20 text-covered"><Check className="size-3.5" /></span>{s}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="text-lg font-semibold">Where {nameCopy("Sam")} caught you <span className="ml-1 rounded-full bg-missed/20 px-2 py-0.5 font-mono text-xs text-missed">{report.gaps.length}</span></h3>
          <div className="mt-4 space-y-4">
            {report.gaps.map((g, i) => (
              <article key={i} className="rounded-lg border border-border bg-card p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Mistake replay · your original words</p>
                <p className="mt-2 flex items-start gap-2 text-lg font-medium">
                  <Quote className="mt-1 size-4 shrink-0 text-missed" />
                  <span className={g.quote === "(not covered)" ? "italic text-muted-foreground" : "rounded-sm bg-missed/15 px-1 italic underline decoration-missed decoration-2 underline-offset-4"}>
                    {g.quote === "(not covered)" ? "You never covered this" : `“${g.quote}”`}
                  </span>
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{nameCopy(g.issue)}</p>
                <p className="mt-3 flex items-start gap-2 rounded-lg bg-covered/10 p-3 text-sm"><Wrench className="mt-0.5 size-4 shrink-0 text-covered" />{nameCopy(g.fix)}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
