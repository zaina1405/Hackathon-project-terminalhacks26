import { Check, Quote, Wrench } from "lucide-react";
import type { ScoreReport } from "@/lib/api";
import { Duck } from "./Duck";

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
        <div><span className="font-display text-6xl font-extrabold">{value}</span><p className="text-xs text-muted-foreground">out of 100</p></div>
      </div>
    </div>
  );
}

function Sub({ label, value }: { label: string; value: number }) {
  const tone = value >= 75 ? "bg-covered" : value >= 50 ? "bg-shaky" : "bg-missed";
  return (
    <div className="rounded-2xl bg-card p-5">
      <div className="flex items-baseline justify-between"><span className="text-sm text-muted-foreground">{label}</span><span className="font-display text-3xl font-bold">{value}</span></div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${tone}`} style={{ width: `${value}%` }} /></div>
    </div>
  );
}

export function ScoreReportView({ report }: { report: ScoreReport }) {
  return (
    <div className="space-y-8">
      <div className="pond-glow grid items-center gap-8 rounded-3xl border border-border bg-card p-8 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Ring value={report.overall} />
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Preparedness score</p>
          <h2 className="mt-2 text-3xl font-extrabold">{verdict(report.overall)}</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">{report.summary}</p>
        </div>
        <Duck mood={report.overall >= 70 ? "talking" : "thinking"} className="hidden w-36 md:block" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Sub label="Accuracy" value={report.accuracy} />
        <Sub label="Completeness" value={report.completeness} />
        <Sub label="Handling questions" value={report.handling_questions} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section className="rounded-3xl bg-card p-6">
          <h3 className="text-lg font-bold">What you nailed</h3>
          <ul className="mt-4 space-y-3">
            {report.strengths.map((s) => (
              <li key={s} className="flex items-start gap-3 text-sm">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-covered/20 text-covered"><Check className="size-3.5" /></span>{s}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="text-lg font-bold">Where Sam caught you <span className="ml-1 rounded-full bg-missed/20 px-2 py-0.5 font-mono text-xs text-missed">{report.gaps.length}</span></h3>
          <div className="mt-4 space-y-4">
            {report.gaps.map((g, i) => (
              <article key={i} className="rounded-3xl border border-border bg-card p-5">
                <p className="flex items-start gap-2 text-lg font-medium">
                  <Quote className="mt-1 size-4 shrink-0 text-missed" />
                  <span className={g.quote === "(not covered)" ? "italic text-muted-foreground" : "italic"}>
                    {g.quote === "(not covered)" ? "You never covered this" : `“${g.quote}”`}
                  </span>
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{g.issue}</p>
                <p className="mt-3 flex items-start gap-2 rounded-2xl bg-covered/10 p-3 text-sm"><Wrench className="mt-0.5 size-4 shrink-0 text-covered" />{g.fix}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
