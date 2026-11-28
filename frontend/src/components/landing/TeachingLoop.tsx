import { useNameCopy } from "@/lib/companion-name";

/** A CSS-only, looping preview of one teaching session: explain, question, wrong answer, gap. */
export function TeachingLoop() {
  const nameCopy = useNameCopy();
  const sam = nameCopy("Sam");
  return <section aria-labelledby="loop-title" className="border-b border-border">
    <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-10 md:grid-cols-[.8fr_1.2fr] md:px-8 md:py-14">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">In 12 seconds</p>
        <h2 id="loop-title" className="mt-4 text-3xl font-semibold leading-tight">Watch a gap appear.</h2>
        <p className="mt-3 max-w-sm leading-relaxed text-muted-foreground">{sam} learns only from what you say. When its quiz answer goes wrong, the cause is in your explanation.</p>
      </div>
      <div className="teaching-loop relative rounded-lg border border-border bg-card p-5 md:p-6" role="img" aria-label={`Preview: you explain photosynthesis, ${sam} asks where the sugar comes from, answers a quiz question incorrectly, and the sentence that skipped carbon dioxide is highlighted as the gap.`}>
        <div aria-hidden="true" className="space-y-4 text-sm">
          <div className="loop-step loop-1 border-l-2 border-primary pl-4"><p className="text-xs font-semibold text-muted-foreground">You explain</p><p className="mt-1.5 leading-relaxed">Plants use sunlight and water to make sugar. <span className="loop-gap rounded px-0.5">The sugar is made from water.</span></p></div>
          <div className="loop-step loop-2"><p className="text-xs font-semibold text-pond">{sam} asks</p><p className="mt-1.5">Where does the sugar come from? I don’t know that part yet.</p></div>
          <div className="loop-step loop-3 rounded-md border border-border bg-secondary/50 p-3"><div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold text-muted-foreground">Quiz · What gives the sugar its carbon?</p><span className="rounded-full bg-missed/15 px-2 py-0.5 text-xs font-semibold text-missed">Incorrect</span></div><p className="mt-2">{sam}: “Water. That’s what you told me.”</p></div>
          <p className="loop-step loop-4 text-xs font-semibold text-missed">↑ This is the gap: carbon dioxide was never mentioned.</p>
        </div>
      </div>
    </div>
  </section>;
}