import type { Turn } from "@/lib/api";
import { explanationFacts } from "@/lib/session-learning";
import { useNameCopy } from "@/lib/companion-name";
import { cn } from "@/lib/utils";

/** Only statements the user taught. During the quiz, `usedBy` marks which answers relied on each one. */
export function SamBrain({ turns, draft = "", usedBy, open, onToggle }: { turns: Turn[]; draft?: string; usedBy?: Record<string, number[]> | undefined; open?: boolean; onToggle?: (open: boolean) => void }) {
  const nameCopy = useNameCopy();
  const facts = explanationFacts(turns, draft);
  return <details open={open} onToggle={(e) => onToggle?.((e.currentTarget as HTMLDetailsElement).open)} className="w-full max-w-4xl border-y border-border py-3">
    <summary className="cursor-pointer rounded-sm text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring">{nameCopy("Sam's brain")} <span className="font-normal text-muted-foreground">· {facts.length} statements</span></summary>
    {usedBy && <p className="mt-3 text-xs text-muted-foreground">Highlighted lines are what {nameCopy("Sam")} used to answer each quiz question.</p>}
    {facts.length ? <ul className="mt-3 list-disc space-y-2 pl-5 text-sm" aria-live="polite">{facts.map((fact) => {
      const used = usedBy?.[fact];
      return <li key={fact} className={cn("break-words", used && "rounded-sm bg-primary/20 px-1 marker:text-foreground")}>{fact}{used && <span className="ml-2 whitespace-nowrap text-xs font-semibold">Used for Q{used.join(", Q")}</span>}</li>;
    })}</ul> : <p className="mt-3 text-sm text-muted-foreground">Nothing taught yet. Start explaining and {nameCopy("Sam")} will remember it here.</p>}
    {draft && <p className="mt-2 text-xs text-muted-foreground">Live words · not submitted yet</p>}
    <p className="mt-3 text-xs font-medium text-muted-foreground">{nameCopy("Sam knows nothing else.")}</p>
  </details>;
}
