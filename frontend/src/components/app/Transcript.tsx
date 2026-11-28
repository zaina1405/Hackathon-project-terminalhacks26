import { cn } from "@/lib/utils";
import type { Turn } from "@/lib/api";
import { DuckMark } from "./Duck";

export function Transcript({ turns, thinking }: { turns: Turn[]; thinking?: boolean }) {
  return (
    <ol className="space-y-3">
      {turns.map((t, i) => (
        <li key={i} className={cn("flex animate-rise gap-2", t.role === "teacher" && "justify-end")}>
          {t.role === "student" && <DuckMark className="size-7 shrink-0" />}
          <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
            t.role === "teacher" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-secondary")}>
            {t.text}
          </div>
        </li>
      ))}
      {thinking && (
        <li className="flex gap-2">
          <DuckMark className="size-7 shrink-0" />
          <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-secondary px-4 py-3" aria-label="Sam is thinking">
            {[0, 1, 2].map((d) => <span key={d} className="size-1.5 rounded-full bg-muted-foreground animate-dot" style={{ animationDelay: `${d * 0.15}s` }} />)}
          </div>
        </li>
      )}
    </ol>
  );
}
