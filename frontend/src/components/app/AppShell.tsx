import { useNameCopy } from "@/lib/companion-name";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LayoutDashboard, Radio, Plus, LogOut, Shirt, Settings, Users, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useLook } from "@/lib/duck";
import { signOut, useUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { listSessions, usingMock } from "@/lib/api";
import { DuckMark } from "./Duck";
import { rapidClosetClicks, toggleAnimeOption } from "@/lib/easter-egg";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/lib/settings";
import { useWebMCP } from "use-webmcp-tool";
import { agentDestination } from "@/lib/agent-controls";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";
import { useSessionTools } from "@/hooks/use-session-tools";
import { useIsMobile } from "@/hooks/use-mobile";

const nav = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard },
  { to: "/closet", label: "Sam's closet", icon: Shirt },
  { to: "/friends", label: "Friends", icon: Users, preview: true },
  { to: "/live", label: "Live VoiceOS", icon: Radio, preview: true },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

const PUBLIC = new Set(["/", "/login", "/signup", "/privacy", "/cookies", "/board"]);

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  useWebMCP({
    name: "navigate_page",
    description: "Navigate QuackBack to home, dashboard, closet, friends, live, settings, privacy, or cookies. Protected pages still require sign-in or demo access.",
    inputSchema: { type: "object", properties: { page: { type: "string", enum: ["home", "dashboard", "closet", "friends", "live", "settings", "privacy", "cookies"], description: "Destination page." } }, required: ["page"], additionalProperties: false },
    execute: ({ page }: { page: string }) => runWebMCPTool("navigate_page", async () => { await navigate({ to: agentDestination(page) }); return "Navigation completed."; }),
  });
  const path = useRouterState({ select: (s) => s.location.pathname });
  const theme = useLook().theme;
  const { kawaiiWebsite } = useSettings();
  useEffect(() => { document.documentElement.dataset["theme"] = theme; }, [theme]);
  useEffect(() => { document.documentElement.dataset["kawaii"] = String(kawaiiWebsite); }, [kawaiiWebsite]);
  const isPublic = PUBLIC.has(path);
  return isPublic ? <>{children}</> : <SignedInShell path={path}>{children}</SignedInShell>;
}

function SignedInShell({ path, children }: { path: string; children: ReactNode }) {
  const nameCopy = useNameCopy();
  const closetClicks = useRef<number[]>([]);
  const user = useUser();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try { setCollapsed(sessionStorage.getItem("quackback.menuCollapsed") === "1"); } catch { /* Tab storage may be unavailable. */ }
  }, []);
  const toggleMenu = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { sessionStorage.setItem("quackback.menuCollapsed", next ? "1" : "0"); } catch { /* Keep the menu usable without storage. */ }
  };
  useEffect(() => {
    if (user === null) navigate({ to: "/login", search: { redirect: path }, replace: true });
  }, [user, path, navigate]);
  const sessions = useQuery({ queryKey: ["sessions"], queryFn: listSessions, refetchInterval: 4000, enabled: Boolean(user) });
  const mobile = useIsMobile();
  const recent = (sessions.data ?? []).slice(0, 6);
  useSessionTools("recent", collapsed || mobile ? [] : recent, sessions.isPending ? "loading" : sessions.error ? "error" : "ready");

  if (!user) {
    return <div className="grid min-h-screen place-items-center"><DuckMark className="size-12 animate-bob" /></div>;
  }

  return (
    <div className={cn("app-shell min-h-screen md:grid", collapsed ? "app-shell-collapsed md:grid-cols-[64px_minmax(0,1fr)]" : "md:grid-cols-[248px_minmax(0,1fr)]")}>
      <aside aria-label="Side menu" tabIndex={0} className="shell-sidebar sticky top-0 z-20 flex max-h-[70dvh] flex-wrap items-center gap-3 overflow-x-hidden overflow-y-auto overscroll-contain border-b border-sidebar-border bg-sidebar px-4 py-3 md:h-dvh md:max-h-dvh md:flex-nowrap md:flex-col md:items-stretch md:gap-6 md:border-r md:border-b-0 md:px-4 md:py-6">
        <div className="shell-brand-row flex items-center justify-between gap-2">
        <Link to="/" aria-label="QuackBack home" className="shell-brand flex items-center gap-2 md:px-1">
          <DuckMark className="size-9 shrink-0" />
          <span className="shell-detail font-display text-lg font-semibold">QuackBack</span>
        </Link>
        <Button variant="ghost" size="icon" className="size-8 shrink-0" onClick={toggleMenu} aria-label={collapsed ? "Expand side menu" : "Collapse side menu"} aria-expanded={!collapsed} aria-controls="app-navigation" title={collapsed ? "Expand side menu" : "Collapse side menu"}>
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
        </div>

        <nav id="app-navigation" aria-label="App navigation" className="shell-nav order-3 flex w-full justify-between gap-1 md:order-none md:ml-0 md:flex-col">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} aria-label={nameCopy(n.label)} title={nameCopy(n.label)} onClick={() => {
              if (n.to !== "/closet") return;
              const result = rapidClosetClicks(closetClicks.current, Date.now());
              closetClicks.current = result.clicks;
              if (result.unlocked) { toggleAnimeOption(); closetClicks.current = []; }
            }}
              className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition",
                path === n.to ? "bg-sidebar-accent text-foreground" : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground")}>
              <n.icon className="size-4 shrink-0" /><span className="shell-detail hidden sm:inline">{nameCopy(n.label)}</span>{"preview" in n && <span className="shell-detail ml-auto hidden rounded-full border border-border px-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:inline">Preview</span>}
            </Link>
          ))}
        </nav>

        <div className="shell-extra hidden flex-1 flex-col md:flex">
          <div className="flex items-center justify-between gap-2 px-3">
            <p className="text-xs font-medium text-muted-foreground">Recent sessions</p>
            <Button variant="ghost" size="icon" className="size-7 text-muted-foreground" aria-label="New session" title="New session" onClick={() => {
              navigate({ to: "/app", hash: "start" });
              requestAnimationFrame(() => document.getElementById("topic")?.focus());
            }}><Plus className="size-4" /></Button>
          </div>
          <ul className="mt-3 space-y-1">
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
                    {s.score ? <span className="font-mono text-xs text-muted-foreground">{s.score.overall}</span>
                      : <span className="size-1.5 rounded-full bg-covered" title="In progress" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="shell-extra hidden items-center gap-3 border-t border-sidebar-border pt-4 md:flex">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent font-semibold text-accent-foreground">{user.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{user.guest ? "Guest (demo)" : user.name}</p>
            {user.guest
              ? <Link to="/signup" className="truncate text-xs font-semibold text-primary hover:underline">Create an account</Link>
              : <p className="truncate text-xs text-muted-foreground">{user.email}</p>}</div>
          <Button variant="ghost" size="icon" onClick={() => { signOut(); navigate({ to: "/" }); }} aria-label={user.guest ? "Leave demo" : "Log out"} title={user.guest ? "Leave demo" : "Log out"}
            className="size-8 shrink-0 text-muted-foreground"><LogOut className="size-4" /></Button>
        </div>
        <button onClick={() => { signOut(); navigate({ to: "/" }); }} aria-label={user.guest ? "Leave demo" : "Log out"}
          className="shell-extra grid size-9 place-items-center rounded-md text-muted-foreground hover:text-foreground md:hidden"><LogOut className="size-4" /></button>

        {usingMock && (
          <p className="shell-extra hidden px-1 text-xs text-muted-foreground md:block">
            Demo mode: sample replies.
          </p>
        )}
        <div className="shell-extra hidden gap-3 px-1 text-[11px] md:flex">
          <Link to="/privacy" className="text-muted-foreground hover:text-foreground">Privacy</Link>
          <Link to="/cookies" className="text-muted-foreground hover:text-foreground">Cookies</Link>
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
