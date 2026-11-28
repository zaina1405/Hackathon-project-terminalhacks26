import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ui } from "@/lib/ui";

/** One header for every screen: label, title, optional lead line and optional right-side action. */
export function PageHeader({ label, title, lead, action, className }: {
  label: ReactNode; title: ReactNode; lead?: string; action?: ReactNode; className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <p className={ui.eyebrow}>{label}</p>
        <h1 className={ui.h1}>{title}</h1>
        {lead && <p className={ui.lead}>{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
