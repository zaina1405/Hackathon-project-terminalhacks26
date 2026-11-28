import { HelpCircle } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useNameCopy } from "@/lib/companion-name";
import type { Concept } from "@/services/demoScript";
import { cn } from "@/lib/utils";

export function ScoreHelp() {
  const nameCopy = useNameCopy();
  return <Popover>
    <PopoverTrigger className="inline-flex items-center gap-1 rounded-sm text-xs text-muted-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"><HelpCircle className="size-3.5" />How is this scored?</PopoverTrigger>
    <PopoverContent className="w-72 text-sm">
      <p className="font-semibold">Teaching Score</p>
      <p className="mt-2 text-muted-foreground">{nameCopy("How well your explanation let Sam answer correctly. Sam only knows what you said, so each wrong answer points to something you skipped or got wrong.")}</p>
      <p className="mt-2 text-muted-foreground">Score = correct answers ÷ questions × 100.</p>
    </PopoverContent>
  </Popover>;
}

const tone: Record<Concept["state"], string> = { covered: "bg-covered", partial: "bg-shaky", missed: "bg-missed" };
const word: Record<Concept["state"], string> = { covered: "Covered", partial: "Shaky", missed: "Missed" };

export function ConceptBreakdown({ concepts, className }: { concepts: Concept[]; className?: string }) {
  return <div className={className}>
    <h3 className="text-sm font-semibold">Breakdown by concept</h3>
    <ul className="mt-3 grid gap-2 sm:grid-cols-2">{concepts.map((c) => <li key={c.label} className="flex items-start gap-3 rounded-md border border-border p-3 text-sm">
      <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", tone[c.state])} aria-hidden />
      <span className="min-w-0"><span className="font-medium">{c.label}</span> <span className="text-xs text-muted-foreground">· {word[c.state]}</span><span className="block text-xs text-muted-foreground">{c.note}</span></span>
    </li>)}</ul>
  </div>;
}
