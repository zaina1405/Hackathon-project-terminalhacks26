import { useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Radio } from "lucide-react";
import { Duck } from "@/components/app/Duck";
import { Transcript } from "@/components/app/Transcript";
import { ScoreReportView } from "@/components/app/ScoreReportView";
import { listSessions } from "@/lib/api";

export const Route = createFileRoute("/live")({
  head: () => ({
    meta: [
      { title: "Live VoiceOS session — Quackback" },
      { name: "description", content: "Watch your voice teaching session with Sam as it happens." },
      { property: "og:title", content: "Live VoiceOS session — Quackback" },
      { property: "og:description", content: "Watch your voice teaching session with Sam as it happens." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Live,
});

const commands = ["“Start teaching photosynthesis”", "“Here's how it works…”", "“Finish and score me”"];

function Live() {
  // Keep polling while VoiceOS has focus, so the page updates as you talk.
  const q = useQuery({
    queryKey: ["sessions"],
    queryFn: listSessions,
    refetchInterval: 1500,
    refetchIntervalInBackground: true,
  });
  // Newest session first, whichever app started it (VoiceOS builder apps may not label it "voiceos").
  const session = q.data?.[0];
  const live = session && session.phase !== "finished";
  // The user just spoke and Sam hasn't answered yet.
  const thinking = Boolean(live && session.turns.at(-1)?.role === "teacher");
  const bottom = useRef<HTMLDivElement>(null);
  const turnCount = session?.turns.length ?? 0;
  useEffect(() => {
    if (turnCount) bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turnCount, session?.score]);

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 md:px-10 md:py-12">
      <div className="flex items-center gap-3">
        <span className="relative grid size-10 place-items-center rounded-full bg-accent/20 text-accent">
          {live && <span className="absolute inset-0 rounded-full border-2 border-accent animate-ripple" />}
          <Radio className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{live ? "Live from VoiceOS" : "VoiceOS"}</p>
          <h1 className="truncate text-3xl font-extrabold">{session ? session.topic : "Waiting for your voice…"}</h1>
        </div>
      </div>

      {q.isError && !q.data && (
        <p className="mt-6 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Can't reach the backend yet. If it was asleep, it wakes up in about a minute. This page keeps trying.
        </p>
      )}

      {!session && (
        <div className="pond-glow mt-8 rounded-[2rem] border border-dashed border-border bg-card p-10 text-center">
          <Duck className="mx-auto w-40" />
          <p className="mt-4 text-lg font-medium">Open VoiceOS and say:</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {commands.map((c) => <span key={c} className="rounded-full bg-secondary px-4 py-2 text-sm">{c}</span>)}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">Your conversation with Sam shows up here as you talk. No VoiceOS? <Link to="/app" className="font-bold text-primary underline-offset-4 hover:underline">Teach in the browser</Link>.</p>
        </div>
      )}

      {session && (
        <div className="mt-8 space-y-8">
          <div className="rounded-[2rem] border border-border bg-card p-6">
            <p className="mb-4 text-sm text-muted-foreground">{session.phase === "quiz" ? "Sam is quizzing you" : session.phase === "finished" ? "Session finished" : "Sam is learning"}</p>
            <Transcript turns={session.turns} thinking={thinking} />
          </div>
          {session.score && <ScoreReportView report={session.score} />}
          <div ref={bottom} />
        </div>
      )}
    </main>
  );
}
