import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { FolderOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { addNotebook, deleteNotebook, renameNotebook, setCurrentNotebook, sessionsIn, useNotebooks } from "@/lib/notebooks";
import { ui, btn } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { deleteSession, type Session } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { useWebMCP } from "use-webmcp-tool";
import { useSessionTools } from "@/hooks/use-session-tools";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";
import { requireToolUser } from "@/lib/agent-controls";
import { getUser } from "@/lib/auth";

const input = "rounded-md border border-input bg-background px-3 py-2 text-sm outline-hidden focus:ring-3 focus:ring-ring/40";

/** Picker above the topic box: which notebook the next session goes into, plus a quick create. */
export function NotebookBar() {
  const store = useNotebooks();
  const [name, setName] = useState<string | null>(null);
  const create = () => { const v = name?.trim(); if (v) { addNotebook(v); setName(null); } };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="notebook-pick" className={cn(ui.label, "shrink-0")}>Put this session in</label>
      <select id="notebook-pick" value={store.current ?? ""} onChange={(e) => setCurrentNotebook(e.target.value || null)} className={cn(input, "max-w-48")}>
        <option value="">Unsorted</option>
        {store.notebooks.map((n) => <option key={n.id} value={n.id}>{n.emoji} {n.name}</option>)}
      </select>
      {name === null ? (
        <button type="button" onClick={() => setName("")} className={btn.ghost}><Plus className="size-4" /> New notebook</button>
      ) : (
        <span className="flex items-center gap-2">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Biology"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); create(); } }} className={cn(input, "w-40")} />
          <button type="button" onClick={create} className={btn.primary}>Add</button>
          <button type="button" onClick={() => setName(null)} className={btn.ghost}>Cancel</button>
        </span>
      )}
    </div>
  );
}

/** Notebook grid, plus the sessions inside the notebook you opened. */
export function NotebookSection({ sessions }: { sessions: Session[] }) {
  const store = useNotebooks();
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);

  const shown = sessionsIn(store, sessions, open === "none" ? null : open);
  const current = store.notebooks.find((n) => n.id === open);
  useSessionTools("notebook", open ? shown : []);
  const selectNotebook = (id: string | null) => {
    requireToolUser(getUser());
    if (id !== null && id !== "none" && !store.notebooks.some((n) => n.id === id)) throw new Error("Notebook is not in the current view.");
    setOpen(id);
  };
  useWebMCP({
    name: "list_notebooks",
    description: "List the notebooks shown on the dashboard; use their IDs to open one. The none ID means Unsorted.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () => runWebMCPTool("list_notebooks", () => { requireToolUser(getUser()); return store.notebooks.map((n) => `${n.id}: ${n.name}`).concat("none: Unsorted").join("\n"); }),
  });
  useWebMCP({
    name: "open_notebook",
    description: "Open a notebook shown on the dashboard to reveal its sessions. Use none for Unsorted.",
    inputSchema: { type: "object", properties: { notebook_id: { type: "string", description: "ID from list_notebooks, or none for Unsorted." } }, required: ["notebook_id"], additionalProperties: false },
    execute: ({ notebook_id }: { notebook_id: string }) => runWebMCPTool("open_notebook", () => { if (typeof notebook_id !== "string") throw new Error("Notebook ID is required."); selectNotebook(notebook_id); return "Notebook opened."; }),
  });

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className={ui.h2}>Your notebooks</h2>
          <p className={ui.hint}>Keep sessions for each subject together. Open one to see what you've taught there.</p>
        </div>
        <button type="button" onClick={() => addNotebook("New notebook")} className={btn.secondary}><Plus className="size-4" /> New notebook</button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {store.notebooks.map((n) => {
          const count = sessionsIn(store, sessions, n.id).length;
          return (
            <div key={n.id} className={cn(ui.card, "p-4", open === n.id && "border-primary ring-3 ring-primary/30")}>
              {editing === n.id ? (
                <span className="flex items-center gap-2">
                  <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { renameNotebook(n.id, draft); setEditing(null); } }}
                    className={cn(input, "min-w-0 flex-1")} />
                  <button type="button" onClick={() => { renameNotebook(n.id, draft); setEditing(null); }} className={btn.primary}>Save</button>
                </span>
              ) : (
                <button type="button" onClick={() => selectNotebook(open === n.id ? null : n.id)} className="block w-full text-left">
                  <span className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-md text-lg" style={{ background: `${n.tint}22` }} aria-hidden>{n.emoji}</span>
                    <span className="min-w-0">
                      <span className={cn("block truncate", ui.h3)}>{n.name}</span>
                      <span className={cn("block", ui.hint)}>{count} session{count === 1 ? "" : "s"}</span>
                    </span>
                  </span>
                </button>
              )}
              <div className="mt-3 flex items-center gap-1">
                <button type="button" onClick={() => { setEditing(n.id); setDraft(n.name); }} className={btn.ghost}><Pencil className="size-3.5" /> Rename</button>
                <button type="button" onClick={() => (confirm === n.id ? deleteNotebook(n.id) : setConfirm(n.id))} className={cn(btn.ghost, confirm === n.id && "text-destructive")}>
                  <Trash2 className="size-3.5" /> {confirm === n.id ? "Sure?" : "Delete"}
                </button>
                <span className="ml-auto text-xs text-muted-foreground">{open === n.id ? "shown below" : ""}</span>
              </div>
            </div>
          );
        })}

        <div className={cn(ui.card, "p-4", open === "none" && "border-primary ring-3 ring-primary/30")}>
          <button type="button" onClick={() => selectNotebook(open === "none" ? null : "none")} className="block w-full text-left">
            <span className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-secondary text-muted-foreground" aria-hidden><FolderOpen className="size-5" /></span>
              <span className="min-w-0">
                <span className={cn("block truncate", ui.h3)}>Unsorted</span>
                <span className={cn("block", ui.hint)}>{sessionsIn(store, sessions, null).length} session{sessionsIn(store, sessions, null).length === 1 ? "" : "s"}</span>
              </span>
            </span>
          </button>
          <p className={cn("mt-3", ui.hint)}>Sessions you start without picking a notebook.</p>
        </div>
      </div>

      {open && (
        <div className="mt-8">
          <h2 className={cn(ui.h2, "flex items-center gap-2")}>{current ? `${current.emoji} ${current.name}` : "Unsorted"}</h2>
          {shown.length === 0 ? (
            <p className={cn("mt-2", ui.hint)}>Nothing here yet. Start a session with this notebook picked above.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {shown.map((s) => {
                const body = (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{s.topic}</span>
                      <span className={cn("block", ui.hint)}>{new Date(s.created_at).toLocaleDateString()} · {s.turns.length} turns</span>
                    </span>
                    {s.score
                      ? <span className="rounded-full bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">{s.score.overall}</span>
                      : <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">{s.phase}</span>}
                  </>
                );
                return (
                  <li key={s.session_id} className="flex items-center gap-2">
                    {s.phase === "finished" ? (
                      <Link to="/report/$sessionId" params={{ sessionId: s.session_id }} className={cn(ui.card, "flex min-w-0 flex-1 items-center gap-3 p-4 transition ")}>{body}</Link>
                    ) : (
                      <Link to="/teach/$sessionId" params={{ sessionId: s.session_id }} className={cn(ui.card, "flex min-w-0 flex-1 items-center gap-3 p-4 transition ")}>{body}</Link>
                    )}
                    <DeleteSessionButton id={s.session_id} topic={s.topic} />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}


function DeleteSessionButton({ id, topic }: { id: string; topic: string }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  return <button type="button" disabled={busy} aria-label={`Delete session ${topic}`} title="Delete session"
    className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
    onClick={async () => {
      setBusy(true);
      try { await deleteSession(id); await qc.invalidateQueries({ queryKey: ["sessions"] }); }
      catch { /* already gone */ await qc.invalidateQueries({ queryKey: ["sessions"] }); }
      finally { setBusy(false); }
    }}><Trash2 className="size-4" /></button>;
}
