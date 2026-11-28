import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RotateCcw, Shirt } from "lucide-react";
import { useProgress } from "@/hooks/use-progress";
import { Duck } from "@/components/app/Duck";
import { ScoreReportView } from "@/components/app/ScoreReportView";
import { finish, type ScoreReport } from "@/lib/api";

export const Route = createFileRoute("/report/$sessionId")({
  head: () => ({
    meta: [
      { title: "Your preparedness score — Quackback" },
      { name: "description", content: "Your score, strengths and the gaps Sam found." },
      { property: "og:title", content: "Your preparedness score — Quackback" },
      { property: "og:description", content: "Your score, strengths and the gaps Sam found." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Report,
});

function Report() {
  const { sessionId } = Route.useParams();
  // Finish is idempotent on the backend, so it doubles as "get report".
  const q = useQuery({
    queryKey: ["report", sessionId],
    retry: false,
    queryFn: async (): Promise<ScoreReport> => {
      const cached = sessionStorage.getItem(`report:${sessionId}`);
      return cached ? (JSON.parse(cached) as ScoreReport) : finish(sessionId);
    },
  });

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 md:px-10 md:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Session report</p>
          <h1 className="mt-2 text-4xl font-extrabold">How ready are you?</h1>
        </div>
        <Link to="/app" className="inline-flex items-center gap-2 rounded-xl bg-secondary px-4 py-2.5 text-sm font-bold hover:bg-muted">
          <RotateCcw className="size-4" /> Teach another topic
        </Link>
      </div>
      {q.isPending && (
        <div className="grid place-items-center py-20 text-center"><Duck mood="thinking" className="w-36" /><p className="mt-4 text-muted-foreground">Sam is grading your session…</p></div>
      )}
      {q.error && (
        <div className="grid place-items-center py-20 text-center">
          <Duck mood="thinking" className="w-36" />
          <p className="mt-4">Couldn't load this report.</p>
          <p className="text-sm text-muted-foreground">{q.error.message}</p>
        </div>
      )}
      {q.data && <XpCard earned={q.data.overall} />}
      {q.data && <ScoreReportView report={q.data} />}
    </main>
  );
}

function XpCard({ earned }: { earned: number }) {
  const p = useProgress();
  return (
    <div className="mb-6 grid animate-pop grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-3xl border border-primary/30 bg-primary/10 p-4 sm:flex">
      <Duck className="w-16" />
      <div className="min-w-0 flex-1"><p className="font-bold">+{earned} XP for Sam</p><p className="text-sm text-muted-foreground">Now level {p.level}. New outfits unlock as you level up.</p></div>
      <Link to="/closet" className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"><Shirt className="size-4" /> Open closet</Link>
    </div>
  );
}
