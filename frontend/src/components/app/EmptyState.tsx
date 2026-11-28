import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Duck, type DuckMood } from "./Duck";
import { ui } from "@/lib/ui";

/** Shared empty / waiting state: Sam, a line of copy and optional actions. */
export function EmptyState({ title, body, mood = "idle", children, className }: {
  title: string; body?: string; mood?: DuckMood; children?: ReactNode; className?: string;
}) {
  return (
    <div className={cn("border-y border-border px-5 py-10 text-center", className)}>
      <Duck mood={mood} className="mx-auto w-28" />
      <h2 className={cn("mt-4", ui.h2)}>{title}</h2>
      {body && <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{body}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
