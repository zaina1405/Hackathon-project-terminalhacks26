import type { Session } from "@/lib/api";
import { pondRewards } from "@/lib/study-tools";
import { cn } from "@/lib/utils";

export function PondRewards({ sessions }: { sessions: Session[] }) {
  const rewards = pondRewards(sessions);
  return (
    <section className="my-8 border-y border-border py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">Your pond progress</h2>
        <p className="text-sm font-bold text-accent">🔥 {rewards.streak} day{rewards.streak === 1 ? "" : "s"} in a row</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {rewards.badges.map((b) => (
          <div key={b.id} title={b.description} className={cn("rounded-lg border p-3", b.earned ? "border-primary/40 bg-primary/10" : "border-border bg-secondary/30")}>
            <span className={cn("text-2xl", !b.earned && "grayscale opacity-50")} aria-hidden="true">{b.emoji}</span>
            <p className="mt-2 text-sm font-bold">{b.name}</p><p className="mt-1 text-xs text-muted-foreground">{b.earned ? "Earned" : b.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}