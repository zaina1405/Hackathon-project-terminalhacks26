import { useNameCopy } from "@/lib/companion-name";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { DuckMark } from "./Duck";
import { ui } from "@/lib/ui";

/** One shell for the public legal pages (privacy, cookies): water theme, same header and type scale. */
export function LegalPage({ label, title, updated, sections, actions, children }: {
  label: string;
  title: string;
  updated: string;
  sections: { h: string; p: string[] }[];
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const nameCopy = useNameCopy();
  return (
    <div data-theme="water" className="landing-editorial min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center gap-2.5 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5"><DuckMark className="size-8" /><span className="font-display text-lg font-extrabold">QuackBack</span></Link>
          <span className="ml-auto font-mono text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-14">
        <p className={ui.eyebrow}>{label}</p>
        <h1 className={ui.h1}>{title}</h1>
        <p className="mt-3 text-muted-foreground">{updated}</p>
        <div className="mt-10 space-y-9">
          {sections.map((s) => (
            <section key={s.h}>
              <h2 className="text-2xl font-bold">{s.h}</h2>
              {s.p.map((t, i) => <p key={i} className="mt-3 leading-relaxed text-muted-foreground">{nameCopy(t)}</p>)}
            </section>
          ))}
        </div>
        {children}
        {actions && <div className="mt-12 flex flex-wrap gap-3">{actions}</div>}
      </main>
    </div>
  );
}
