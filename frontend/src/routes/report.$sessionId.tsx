import { useNameCopy } from "@/lib/companion-name";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RotateCcw, Shirt } from "lucide-react";
import { useProgress } from "@/hooks/use-progress";
import { Duck } from "@/components/app/Duck";
import { ScoreReportView } from "@/components/app/ScoreReportView";
import { finish, getSession, type ScoreReport } from "@/lib/api";
import { PageHeader } from "@/components/app/PageHeader";
import { btn } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { ReportTools } from "@/components/app/ReportTools";
import { GapFlashcards } from "@/components/app/GapFlashcards";
import { awardSessionXP } from "@/lib/earned-progress";
import { isExampleSession } from "@/lib/demo-sessions";
import { Transcript } from "@/components/app/Transcript";
import { useWebMCP } from "use-webmcp-tool";
import { reportContext, requireToolUser } from "@/lib/agent-controls";
import { getUser } from "@/lib/auth";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";
import { useGapLesson } from "@/hooks/use-gap-lesson";
import { useTeachAgain } from "@/hooks/use-teach-again";
import { improvement, recordAttempt } from "@/lib/attempts";
import { reportTakeaway } from "@/lib/report-insights";
import { Button } from "@/components/ui/button";
import { VoiceCommandBar } from "@/components/app/VoiceCommandBar";
import { useCommandMic } from "@/hooks/use-command-mic";
import { parseVoiceCommand } from "@/lib/voice-command";
import { getSettings } from "@/lib/settings";
import { useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/report/$sessionId")({
  head: () => ({
    meta: [
      { title: "Your preparedness score — QuackBack" },
      { name: "description", content: "Your score, strengths and the gaps your study companion found." },
      { property: "og:title", content: "Your preparedness score — QuackBack" },
      { property: "og:description", content: "Your score, strengths and the gaps your study companion found." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Report,
});

function Report() {
  const nameCopy = useNameCopy();
  const { sessionId } = Route.useParams();
  const gapLesson = useGapLesson(sessionId);
  const example = isExampleSession(sessionId);
  const teachAgain = useTeachAgain(sessionId);
  const navigate = useNavigate();
  const details = useQuery({ queryKey: ["session", sessionId], queryFn: () => getSession(sessionId), retry: false });
  // Finish is idempotent on the backend, so it doubles as "get report".
  const q = useQuery({
    queryKey: ["report", sessionId],
    retry: false,
    queryFn: async (): Promise<ScoreReport> => {
      const cached = sessionStorage.getItem(`report:${sessionId}`);
      const report = cached ? (JSON.parse(cached) as ScoreReport) : await finish(sessionId);
      awardSessionXP(sessionId, report.overall);
      return report;
    },
  });

  const attempts = q.data && details.data && !example ? recordAttempt(details.data.topic, sessionId, q.data.overall) : [];
  const change = improvement(attempts, sessionId);
  const voice = useCommandMic((said) => {
    const cmd = parseVoiceCommand(said, { inSession: false });
    if (cmd.kind === "retry") teachAgain.mutate();
    else if (cmd.kind === "new-topic") navigate({ to: "/app" });
    else if (cmd.kind === "start") navigate({ to: "/app" });
  }, getSettings().micLang);

  useWebMCP({
    name: "read_session_report",
    description: "Read the score, summary, strengths, and review gaps in the currently open session report. Example reports are fictional, not AI grading.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () => runWebMCPTool("read_session_report", () => {
      requireToolUser(getUser());
      if (q.error) throw new Error("This report could not be loaded.");
      if (!q.data) return "Report is still loading.";
      return `${example ? "Fictional example report; not AI grading.\n" : ""}${reportContext(q.data)}`;
    }),
  });

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 md:px-10 md:py-12">
      <PageHeader
        label="Session report"
        title="How ready are you?"
        className="mb-8"
        action={
          <Link to="/app" className={btn.secondary}>
            <RotateCcw className="size-4" /> Teach another topic
          </Link>
        }
      />
      {q.isPending && (
        <div className="grid place-items-center py-20 text-center"><Duck mood="thinking" className="w-36" /><p className="mt-4 text-muted-foreground">{nameCopy("Sam")} is grading your session…</p></div>
      )}
      {q.error && (
        <div className="grid place-items-center py-20 text-center">
          <Duck mood="thinking" className="w-36" />
          <p className="mt-4">Couldn't load this report.</p>
          <p className="text-sm text-muted-foreground">{navigator.onLine ? "The report may have expired. Start a new session to get a fresh score." : "You seem to be offline. Reconnect and refresh this page."}</p>
          <Link to="/app" className={cn(btn.primary, "mt-4")}>Back to dashboard</Link>
        </div>
      )}
      {q.data && <div className="mb-6 grid gap-4 border-b border-border pb-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Takeaway</p><p className="mt-2 text-xl font-semibold leading-snug md:text-2xl">{nameCopy(reportTakeaway(q.data))}</p></div>
        {!example && <Button size="lg" onClick={() => teachAgain.mutate()} disabled={teachAgain.isPending}><RotateCcw /> {teachAgain.isPending ? "Starting…" : "Teach it again"}</Button>}
      </div>}
      {change && <section aria-label="Attempt comparison" className="mb-6 grid grid-cols-3 gap-3 rounded-lg border border-border p-4 text-center">
        <div><p className="text-xs text-muted-foreground">Attempt 1</p><p className="text-2xl font-semibold">{change.first}</p></div>
        <div><p className="text-xs text-muted-foreground">Attempt {change.attempt}</p><p className="text-2xl font-semibold">{change.current}</p></div>
        <div><p className="text-xs text-muted-foreground">Change</p><p className={cn("text-2xl font-semibold", change.change > 0 ? "text-covered" : change.change < 0 ? "text-missed" : "")}>{change.change > 0 ? "+" : ""}{change.change}</p></div>
      </section>}
      {q.data && !example && !change && <p className="mb-6 text-sm text-muted-foreground">This is your first attempt on this topic. Teach it again to see your improvement here.</p>}
      {teachAgain.error && <p role="alert" className="mb-4 text-sm text-destructive">Couldn't start a new attempt. Check your connection and try again.</p>}
      {q.data && (example ? <p className="mb-6 border-y border-border py-4 text-sm text-muted-foreground">Example session · fictional transcript and sample scores, not AI grading. No XP is awarded.</p> : <XpCard earned={q.data.overall} />)}
      {q.data && <ScoreReportView report={q.data} />}
      {example && details.data && <section className="mt-8 border-t border-border pt-6">
        <h2 className="text-xl font-semibold">{details.data.topic}</h2>
        <details className="mt-4"><summary className="cursor-pointer font-medium">Source notes</summary><p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{details.data.source_material}</p></details>
        <details className="mt-4"><summary className="cursor-pointer font-medium">Session transcript</summary><div className="mt-4"><Transcript turns={details.data.turns} /></div></details>
      </section>}
      {q.data && <GapFlashcards gaps={q.data.gaps} onLearnGap={(gap) => gapLesson.mutate([gap])} learning={gapLesson.isPending} />}
      {gapLesson.error && <p role="alert" className="mt-4 text-sm text-destructive">Couldn't start your gap lesson. {gapLesson.error.message}</p>}
      {q.data && <ReportTools sessionId={sessionId} report={q.data} onLearnGaps={() => { if (q.data) gapLesson.mutate(q.data.gaps); }} learning={gapLesson.isPending} />}
      {q.data && !example && <VoiceCommandBar listening={voice.listening} available={voice.available} busy={teachAgain.isPending} onMic={voice.toggle} heard={voice.heard} problem={voice.error || null} commands={["teach it again", "new topic"]} />}
    </main>
  );
}

function XpCard({ earned }: { earned: number }) {
  const nameCopy = useNameCopy();
  const p = useProgress();
  return (
    <div className="mb-6 grid animate-pop grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-lg border border-primary/30 bg-primary/10 p-4 sm:flex">
      <Duck className="w-16" />
      <div className="min-w-0 flex-1"><p className="font-semibold">+{earned} XP for {nameCopy("Sam")}</p><p className="text-sm text-muted-foreground">Now level {p.level}. New outfits unlock as you level up.</p></div>
      <Link to="/closet" className="col-span-2 inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"><Shirt className="size-4" /> Open closet</Link>
    </div>
  );
}
