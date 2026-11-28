import { Lightbulb, MessageCircleQuestion, Sprout } from "lucide-react";
import { cn } from "@/lib/utils";

export function LearningMeter({ turns, busy = false }: { turns: number; busy?: boolean }) {
  const stage = turns === 0 ? 0 : turns < 3 ? 1 : 2;
  const labels = ["All ears", "Piecing it together", "Ready to test it"];
  const Icon = stage === 0 ? MessageCircleQuestion : stage === 1 ? Sprout : Lightbulb;
  return (
    <div className="mx-auto mt-4 w-full max-w-xs" aria-live="polite">
      <p className="flex items-center justify-center gap-2 text-sm font-bold"><Icon className="size-4 text-primary" />{busy ? "Thinking it through…" : labels[stage]}</p>
      <div className="mt-2 grid h-1.5 grid-cols-3 gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => <span key={i} className={cn("rounded-full transition-colors", i <= stage ? "bg-primary" : "bg-muted")} />)}
      </div>
      <p className="mt-1 text-center text-xs text-muted-foreground">Conversation progress · not a correctness score</p>
    </div>
  );
}