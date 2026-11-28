import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock, RotateCcw, Sparkles, Check } from "lucide-react";
import { Duck } from "@/components/app/Duck";
import { useProgress } from "@/hooks/use-progress";
import { items, palettes, themes, isUnlocked, setLook, resetLook, useLook, useUnlockAll, setUnlockAll, XP_PER_LEVEL, type Slot } from "@/lib/duck";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/closet")({
  head: () => ({
    meta: [
      { title: "Sam's closet — Quackback" },
      { name: "description", content: "Dress up Sam with accessories you unlock by teaching well." },
      { property: "og:title", content: "Sam's closet — Quackback" },
      { property: "og:description", content: "Dress up Sam with accessories you unlock by teaching well." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Closet,
});

const slots: { slot: Slot; label: string }[] = [
  { slot: "head", label: "Hats" }, { slot: "face", label: "Eyewear" }, { slot: "neck", label: "Neckwear" },
];

function Closet() {
  const look = useLook();
  const prog = useProgress();
  const all = useUnlockAll();
  const into = prog.xp % XP_PER_LEVEL;

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 md:px-10 md:py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-primary">Customize</p>
      <h1 className="mt-2 text-4xl font-extrabold md:text-5xl">{look.name}'s closet</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">Every session you finish earns XP equal to your score. Level up to unlock new outfits, colors and app themes.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="pond-glow rounded-[2rem] border border-border bg-card p-6">
            <Duck key={`${look.head}${look.face}${look.neck}${look.color}`} mood="idle" className="animate-pop mx-auto w-56" />
            <div className="mt-4">
              <div className="flex items-baseline justify-between"><p className="font-display text-2xl font-extrabold">Level {prog.level}</p><p className="font-mono text-xs text-muted-foreground">{into}/{XP_PER_LEVEL} XP</p></div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${into}%` }} /></div>
              <p className="mt-2 text-xs text-muted-foreground">{prog.sessions} finished session{prog.sessions === 1 ? "" : "s"} · best score {prog.best}</p>
            </div>
            <label className="mt-5 block text-sm font-medium" htmlFor="duckname">Name your duck</label>
            <input id="duckname" value={look.name} maxLength={16} onChange={(e) => setLook({ name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 outline-hidden focus:ring-3 focus:ring-ring/40" />
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={resetLook} className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-2 text-sm font-medium hover:bg-muted"><RotateCcw className="size-3.5" /> Reset look</button>
              <Link to="/app" hash="start" className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-bold text-primary-foreground"><Sparkles className="size-3.5" /> Earn XP</Link>
            </div>
            <label className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={all} onChange={(e) => setUnlockAll(e.target.checked)} className="accent-primary" /> Unlock everything (demo)
            </label>
          </div>
        </aside>

        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-bold">App theme</h2>
            <p className="text-sm text-muted-foreground">Changes the colors of the whole app.</p>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              {themes.map((t) => {
                const ok = isUnlocked(t, prog, all);
                const on = look.theme === t.id;
                return (
                  <button key={t.id} disabled={!ok} onClick={() => setLook({ theme: t.id })} aria-pressed={on} aria-label={`${t.name} theme`}
                    className={cn("relative rounded-2xl border bg-card p-2.5 text-left transition enabled:hover:-translate-y-0.5", on ? "border-primary ring-3 ring-primary/30" : "border-border", !ok && "opacity-50")}>
                    <span className="block overflow-hidden rounded-xl border border-border" style={{ background: t.bg }} aria-hidden>
                      <span className="flex h-16 gap-1.5 p-2">
                        <span className="w-1/4 rounded-md" style={{ background: t.card }} />
                        <span className="flex flex-1 flex-col gap-1.5">
                          <span className="h-3 w-3/4 rounded-full" style={{ background: t.swatch }} />
                          <span className="flex-1 rounded-md" style={{ background: t.card }} />
                        </span>
                      </span>
                    </span>
                    <span className="mt-2 block truncate text-sm font-bold">{t.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{ok ? t.blurb : `Unlocks at level ${t.level}`}</span>
                    {on && <Check className="absolute top-4 right-4 size-4 rounded-full bg-primary p-0.5 text-primary-foreground" />}
                    {!ok && <Lock className="absolute top-4 right-4 size-4 text-muted-foreground" />}
                  </button>
                );
              })}
            </div>
          </section>
          {slots.map(({ slot, label }) => (
            <section key={slot}>
              <h2 className="text-xl font-bold">{label}</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                <Tile active={look[slot] === null} unlocked onClick={() => setLook({ [slot]: null })} title="None" sub="Classic">
                  <Duck look={{ ...look, [slot]: null }} className="w-20" />
                </Tile>
                {items.filter((i) => i.slot === slot).map((i) => {
                  const ok = isUnlocked(i, prog, all);
                  return (
                    <Tile key={i.id} active={look[slot] === i.id} unlocked={ok} onClick={() => setLook({ [slot]: i.id })}
                      title={i.name} sub={ok ? "Unlocked" : i.note ?? `Level ${i.level}`}>
                      <Duck look={{ ...look, [slot]: i.id }} className="w-20" />
                    </Tile>
                  );
                })}
              </div>
            </section>
          ))}

          <section>
            <h2 className="text-xl font-bold">Feather color</h2>
            <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
              {palettes.map((c) => {
                const ok = isUnlocked(c, prog, all);
                return (
                  <button key={c.id} disabled={!ok} onClick={() => setLook({ color: c.id })} aria-pressed={look.color === c.id}
                    className={cn("rounded-2xl border bg-card p-3 text-center transition enabled:hover:-translate-y-0.5", look.color === c.id ? "border-primary ring-3 ring-primary/30" : "border-border", !ok && "opacity-50")}>
                    <span className="mx-auto block size-10 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, ${c.light}, ${c.mid} 55%, ${c.dark})` }} />
                    <span className="mt-2 block text-xs font-medium">{c.name}</span>
                    {!ok && <span className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground"><Lock className="size-3" />Lv {c.level}</span>}
                  </button>
                );
              })}
            </div>
          </section>

        </div>
      </div>
    </main>
  );
}

function Tile({ active, unlocked, onClick, title, sub, children }: { active: boolean; unlocked: boolean; onClick: () => void; title: string; sub: string; children: React.ReactNode }) {
  return (
    <button disabled={!unlocked} onClick={onClick} aria-pressed={active} aria-label={title}
      className={cn("group relative rounded-2xl border bg-card p-3 text-center transition enabled:hover:-translate-y-0.5 enabled:hover:border-primary/50",
        active ? "border-primary ring-3 ring-primary/30" : "border-border")}>
      <div className={cn("grid place-items-center", !unlocked && "opacity-30 grayscale")}>{children}</div>
      {!unlocked && <Lock className="absolute top-3 right-3 size-4 text-muted-foreground" />}
      {active && <Check className="absolute top-3 right-3 size-4 text-primary" />}
      <p className="mt-1 text-sm font-medium">{title}</p>
      <p className="text-[11px] text-muted-foreground">{sub}</p>
    </button>
  );
}
