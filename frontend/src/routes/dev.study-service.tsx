import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { API_BASE_URL } from "@/lib/config";
import { DEMO_TOPIC, DEMO_TURNS } from "@/services/demoScript";
import { getBrain, getDiagram, isServiceReachable, respond, runQuiz } from "@/services/studyService";

export const Route = createFileRoute("/dev/study-service")({
  head: () => ({ meta: [{ title: "Study service test — QuackBack" }, { name: "robots", content: "noindex" }] }),
  component: DevStudyService,
});

const calls: { name: string; run: () => Promise<unknown> }[] = [
  { name: "health", run: () => isServiceReachable(true).then((reachable) => ({ reachable })) },
  { name: "respond(topic, persona, transcript)", run: () => respond(DEMO_TOPIC, "curious", DEMO_TURNS.slice(0, 2)) },
  { name: "getBrain(transcript)", run: () => getBrain(DEMO_TURNS) },
  { name: "runQuiz(topic, transcript, notes)", run: () => runQuiz(DEMO_TOPIC, DEMO_TURNS, null) },
  { name: "getDiagram(transcript, 'sam')", run: () => getDiagram(DEMO_TURNS, "sam") },
  { name: "getDiagram(transcript, 'correct')", run: () => getDiagram(DEMO_TURNS, "correct") },
];

function DevStudyService() {
  const [out, setOut] = useState<Record<string, string>>({});
  const run = async (c: (typeof calls)[number]) => {
    setOut((o) => ({ ...o, [c.name]: "Running…" }));
    try { const r = await c.run(); setOut((o) => ({ ...o, [c.name]: JSON.stringify(r, null, 2) })); }
    catch (e) { setOut((o) => ({ ...o, [c.name]: `Failed: ${e instanceof Error ? e.message : String(e)}` })); }
  };
  return <main className="mx-auto max-w-4xl space-y-6 px-5 py-8 md:px-10">
    <PageHeader label="Developer" title="Study service test" />
    <p className="text-sm text-muted-foreground">Base URL: <code>{API_BASE_URL || "(not set — scripted demo data)"}</code>. Each call shows its raw response; <code>source</code> says whether it came from the live service or the demo script.</p>
    <Button onClick={() => calls.forEach(run)}>Run all</Button>
    {calls.map((c) => <section key={c.name} className="border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-mono text-sm font-semibold">{c.name}</h2><Button size="sm" variant="outline" onClick={() => run(c)}>Run</Button></div>
      <pre className="mt-3 max-h-72 overflow-auto rounded-md bg-secondary p-3 text-xs">{out[c.name] ?? "Not run yet."}</pre>
    </section>)}
  </main>;
}
