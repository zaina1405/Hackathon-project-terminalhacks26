import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { LayoutDashboard, Radio, Plus, LogOut, Shirt } from "lucide-react";
import { useLook, setLook, themes, isUnlocked, useUnlockAll, setUnlockAll } from "@/lib/duck";
import { useProgress } from "@/hooks/use-progress";
import { signOut, useUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { listSessions, usingMock } from "@/lib/api";
import { DuckMark } from "./Duck";

const nav = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard },
  { to: "/closet", label: "Sam's closet", icon: Shirt },
  { to: "/live", label: "Live VoiceOS", icon: Radio },
] as const;

const PUBLIC = new Set(["/", "/login", "/signup", "/privacy"]);

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const theme = useLook().theme;
  useEffect(() => { document.documentElement.dataset["theme"] = theme; }, [theme]);
  const isPublic = PUBLIC.has(path);
  return isPublic ? <>{children}</> : <SignedInShell path={path}>{children}</SignedInShell>;
}

function SignedInShell({ path, children }: { path: string; children: ReactNode }) {
  const user = useUser();
  const navigate = useNavigate();
  useEffect(() => {
    if (user === null) navigate({ to: "/login", search: { redirect: path }, replace: true });
  }, [user, path, navigate]);
  const sessions = useQuery({ queryKey: ["sessions"], queryFn: listSessions, refetchInterval: 4000, enabled: Boolean(user) });

  if (!user) {
    return <div className="grid min-h-screen place-items-center"><DuckMark className="size-12 animate-bob" /></div>;
  }
  const recent = (sessions.data ?? []).slice(0, 6);

  return (
    <div className="min-h-screen md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 z-20 flex items-center gap-3 border-b border-sidebar-border bg-sidebar px-4 py-3 md:h-screen md:flex-col md:items-stretch md:gap-6 md:border-r md:border-b-0 md:px-4 md:py-6">
        <Link to="/app" className="flex items-center gap-2.5 md:px-2">
          <DuckMark className="size-9 shrink-0" />
          <span className="font-display text-xl font-extrabold tracking-tight">Quackback</span>
        </Link>

        <nav className="ml-auto flex gap-1 md:ml-0 md:flex-col">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} aria-label={n.label}
              className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition",
                path === n.to ? "bg-sidebar-accent text-foreground" : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground")}>
              <n.icon className="size-4 shrink-0" /><span className="hidden sm:inline">{n.label}</span>
            </Link>
          ))}
        </nav>

        <Link to="/app" hash="start" className="hidden items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-bold text-primary-foreground shadow-glow transition hover:brightness-105 md:flex">
          <Plus className="size-4" /> New session
        </Link>

        <div className="hidden min-h-0 flex-1 flex-col md:flex">
          <p className="px-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Recent</p>
          <ul className="mt-2 space-y-0.5 overflow-y-auto">
            {recent.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">No sessions yet</li>}
            {recent.map((s) => {
              const finished = s.phase === "finished";
              return (
                <li key={s.session_id}>
                  <Link
                    to={finished ? "/report/$sessionId" : "/teach/$sessionId"}
                    params={{ sessionId: s.session_id }}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground">
                    <span className="truncate">{s.topic}</span>
                    {s.score ? <span className="font-mono text-xs text-primary">{s.score.overall}</span>
                      : <span className="size-1.5 rounded-full bg-covered" title="In progress" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <ThemeDots guest={Boolean(user.guest)} />
        <div className="hidden items-center gap-3 rounded-xl bg-sidebar-accent/60 p-2 md:flex">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent font-bold text-accent-foreground">{user.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{user.guest ? "Guest (demo)" : user.name}</p>
            {user.guest
              ? <Link to="/signup" className="truncate text-xs font-bold text-primary hover:underline">Create an account</Link>
              : <p className="truncate text-xs text-muted-foreground">{user.email}</p>}</div>
          <button onClick={() => { signOut(); navigate({ to: "/" }); }} aria-label={user.guest ? "Leave demo" : "Log out"} title={user.guest ? "Leave demo" : "Log out"}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"><LogOut className="size-4" /></button>
        </div>
        <button onClick={() => { signOut(); navigate({ to: "/" }); }} aria-label={user.guest ? "Leave demo" : "Log out"}
          className="grid size-9 place-items-center rounded-xl text-muted-foreground hover:text-foreground md:hidden"><LogOut className="size-4" /></button>

        {usingMock && (
          <p className="hidden rounded-xl border border-dashed border-border px-3 py-2 text-xs text-muted-foreground md:block">
            Demo mode: sample replies until the backend is connected.
          </p>
        )}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function ThemeDots({ guest }: { guest: boolean }) {
  const look = useLook();
  const prog = useProgress();
  const all = useUnlockAll();
  const current = themes.find((t) => t.id === look.theme) ?? themes[0]!;
  return (
    <div className="hidden space-y-3 px-1 md:block">
      <div>
        <div className="flex items-baseline justify-between px-2">
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Theme</p>
          <p className="truncate text-xs font-medium">{current.name}</p>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {themes.filter((t) => isUnlocked(t, prog, all)).map((t) => {
            const on = look.theme === t.id;
            return (
              <button key={t.id} onClick={() => setLook({ theme: t.id })} aria-label={`${t.name} theme`} title={t.name} aria-pressed={on}
                className={cn("relative grid h-9 place-items-center rounded-lg border transition hover:-translate-y-0.5", on ? "border-primary ring-2 ring-primary/40" : "border-sidebar-border")}
                style={{ background: t.bg }}>
                <span className="h-2.5 w-5 rounded-full" style={{ background: t.swatch }} />
              </button>
            );
          })}
        </div>
      </div>
      {guest && (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-sidebar-border px-3 py-2">
          <span className="min-w-0"><span className="block text-sm font-medium">Unlock everything</span><span className="block text-[11px] text-muted-foreground">Demo setting</span></span>
          <input type="checkbox" role="switch" checked={all} onChange={(e) => setUnlockAll(e.target.checked)} className="peer sr-only" />
          <span aria-hidden className="relative h-5 w-9 shrink-0 rounded-full bg-muted transition peer-checked:bg-primary peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-background after:transition peer-checked:after:translate-x-4" />
        </label>
      )}
    </div>
  );
}
