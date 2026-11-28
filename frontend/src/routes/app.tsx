import { useNameCopy } from "@/lib/companion-name";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ui } from "@/lib/ui";
import { Mic, Paperclip, FileText, X, BookOpen, SlidersHorizontal, ArrowUpRight } from "lucide-react";
import { Duck } from "@/components/app/Duck";
import { VoiceCommandBar } from "@/components/app/VoiceCommandBar";
import { useCommandMic } from "@/hooks/use-command-mic";
import { parseVoiceCommand } from "@/lib/voice-command";
import { startSession, listSessions, type StartMode } from "@/lib/api";
import { assignNotebook, useNotebooks } from "@/lib/notebooks";
import { NotebookBar, NotebookSection } from "@/components/app/Notebooks";
import { personalities, levels } from "@/lib/persona";
import { useSettings, setSettings } from "@/lib/settings";
import { quickStarts } from "@/lib/study-tools";
import { PondRewards } from "@/components/app/PondRewards";
import { Button } from "@/components/ui/button";
import { primeSound, playCue } from "@/lib/sound";
import { getSettings } from "@/lib/settings";
import { useTopicMic } from "@/hooks/use-topic-mic";
import { isExampleSession } from "@/lib/demo-sessions";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useWebMCP } from "use-webmcp-tool";
import { useSessionTools } from "@/hooks/use-session-tools";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "QuackBack — Teach your study companion, find your gaps" },
      { name: "description", content: "Explain any topic out loud to your study companion, a curious duck who asks the hard questions, then get your preparedness score." },
      { property: "og:title", content: "QuackBack — Teach your study companion, find your gaps" },
      { property: "og:description", content: "Explain any topic out loud to your study companion, a curious duck who asks the hard questions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const nameCopy = useNameCopy();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [presetNotes, setPresetNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [drag, setDrag] = useState(false);
  const { personality, level, micLang } = useSettings();
  const topicMic = useTopicMic((value) => { setText(value); setPresetNotes(""); }, micLang);
  const notebooks = useNotebooks();
  const sessions = useQuery({ queryKey: ["sessions"], queryFn: listSessions });
  const examples = (sessions.data ?? []).filter((s) => isExampleSession(s.session_id));
  const ownSessions = (sessions.data ?? []).filter((s) => !isExampleSession(s.session_id));
  const [selectedLibrary, setLibrary] = useState<string | null>(null);
  const library = selectedLibrary ?? (ownSessions.length ? "notebooks" : "examples");
  useSessionTools("examples", library === "examples" ? examples : [], sessions.isPending ? "loading" : sessions.error ? "error" : "ready");
  const selectLibrary = (value: string) => {
    if (!["examples", "notebooks", "progress"].includes(value)) throw new Error("Unknown library view; use examples, notebooks, or progress.");
    setLibrary(value);
  };
  useWebMCP({
    name: "select_library_view",
    description: "Show the dashboard's Explore examples, Notebooks, or Progress tab.",
    inputSchema: { type: "object", properties: { view: { type: "string", enum: ["examples", "notebooks", "progress"], description: "Library tab to display." } }, required: ["view"], additionalProperties: false },
    execute: ({ view }: { view: string }) => runWebMCPTool("select_library_view", () => { selectLibrary(view); return "Library view selected."; }),
  });
  const fileInput = useRef<HTMLInputElement>(null);
  const addFiles = (list: FileList) => setFiles((x) => [...x, ...Array.from(list)].slice(0, 10));
  const ready = Boolean(text.trim() || files.length);
  const start = useMutation({
    mutationFn: ({ mode, spoken }: { mode: StartMode; spoken?: string }) => {
      const t = (spoken ?? text).trim();
      const long = t.length > 120 || t.includes("\n");
      return startSession({ mode, files, personality, level, topic: long ? "" : t, ...(long ? { notes: t } : presetNotes ? { notes: presetNotes } : {}) });
    },
    onSuccess: (r) => {
      playCue("quack");
      sessionStorage.setItem(`opening:${r.session_id}`, r.student_message);
      if (r.lesson) sessionStorage.setItem(`lesson:${r.session_id}`, JSON.stringify(r.lesson));
      assignNotebook(r.session_id, notebooks.current);
      qc.invalidateQueries({ queryKey: ["sessions"] });
      navigate({ to: "/teach/$sessionId", params: { sessionId: r.session_id } });
    },
  });

  const voice = useCommandMic((said) => {
    const cmd = parseVoiceCommand(said, { inSession: false });
    if (cmd.kind === "start") { setText(cmd.topic); primeSound(); start.mutate({ mode: cmd.learn ? "learn" : "teach", spoken: cmd.topic }); }
    else if (cmd.kind === "new-topic") document.getElementById("topic")?.focus();
    else if (cmd.kind === "report") { const last = sessions.data?.find((x) => x.phase === "finished"); if (last) navigate({ to: "/report/$sessionId", params: { sessionId: last.session_id } }); }
    else if (cmd.kind === "say" && cmd.text) { setText(cmd.text); }
  }, getSettings().micLang);

  return (
    <main className="mx-auto max-w-4xl px-5 py-8 md:px-10 md:py-12">
      <section id="start" className="relative pb-8">
        <div className="grid items-start gap-6">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-5">
              <div><p className={ui.eyebrow}>Your study space</p><h1 className="mt-2 text-3xl font-semibold leading-tight">What are we learning?</h1></div>
              <Duck className="w-16 shrink-0 sm:w-20" />
            </div>
            <form className="mt-6" onSubmit={(e) => e.preventDefault()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}>
              <label htmlFor="topic" className="sr-only">Topic or notes</label>
              <div className={cn("relative rounded-lg border bg-background p-2 transition focus-within:ring-3 focus-within:ring-ring/40", drag ? "border-primary ring-3 ring-primary/40" : "border-input")}>
                <textarea id="topic" value={text} onChange={(e) => { setText(e.target.value); setPresetNotes(""); }} rows={3}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (ready && !start.isPending) { primeSound(); start.mutate({ mode: "teach" }); } } }}
                  placeholder="A topic, your notes, or a question…"
                  className="block w-full resize-none bg-transparent px-3 py-2.5 text-lg outline-hidden placeholder:text-muted-foreground" />
                {files.length > 0 && (
                  <ul className="flex flex-wrap gap-2 px-2 pb-2">
                    {files.map((f, i) => (
                      <li key={f.name + i} className="flex max-w-full items-center gap-2 rounded-md bg-secondary px-3 py-1.5 text-sm">
                        <FileText className="size-4 shrink-0 text-primary" /><span className="min-w-0 truncate">{f.name}</span>
                        <Button type="button" variant="ghost" size="icon" onClick={() => setFiles((x) => x.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="size-6 text-muted-foreground"><X className="size-3.5" /></Button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex items-center justify-between gap-2 border-t border-border px-1 pt-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => fileInput.current?.click()} className="text-muted-foreground">
                    <Paperclip className="size-4" /> Add files
                  </Button>
                  <input ref={fileInput} type="file" multiple hidden accept=".pdf,.ppt,.pptx,.key,.doc,.docx,.txt,.md,.rtf,.csv,.epub,.html,.png,.jpg,.jpeg"
                    onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
                  <Button type="button" variant="ghost" size="icon" disabled={!topicMic.supported || start.isPending} aria-label={topicMic.listening ? "Stop topic microphone" : "Speak your topic"} title={topicMic.supported ? "Speak your topic" : "Microphone unavailable in this browser"} onClick={topicMic.toggle}><Mic /></Button>
                </div>
                {drag && <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-lg bg-primary/10 font-semibold text-primary">Drop to add</div>}
              </div>

              {topicMic.listening && <p role="status" className="mt-2 text-sm text-muted-foreground">Listening for your topic…</p>}
              {topicMic.error && <p role="alert" className="mt-2 text-sm text-destructive">{topicMic.error}</p>}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button type="button" disabled={!ready || start.isPending} onClick={() => { primeSound(); start.mutate({ mode: "teach" }); }}><Mic />Teach right away</Button>
                <Button type="button" variant="ghost" disabled={!ready || start.isPending} onClick={() => { primeSound(); start.mutate({ mode: "learn" }); }}><BookOpen />Learn it first</Button>
              </div>
              <VoiceCommandBar listening={voice.listening} available={voice.available} busy={start.isPending} onMic={voice.toggle} heard={voice.heard} problem={voice.error || (start.error ? "Couldn't start the session. Check your connection and try again." : null)} commands={["teach photosynthesis", "learn it first cell division", "show my report"]} />
              <details className="mt-5">
                <summary className="flex w-fit cursor-pointer list-none items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><SlidersHorizontal className="size-4" />Session preferences</summary>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <label htmlFor="listener-persona" className={ui.label}>Study companion</label>
                <select id="listener-persona" value={personality} className="max-w-full rounded-md border border-input bg-background px-3 py-2 text-sm" disabled={start.isPending} onChange={(e) => {
                  const selected = personalities.find((p) => p.id === e.target.value);
                  if (selected) setSettings({ personality: selected.id, level: selected.id === "curious" ? "kid" : selected.id === "shy" ? "highschool" : "college" });
                }}>
                {([
                  { id: "curious", name: "Duckling", emoji: "🐣", level: "kid" },
                  { id: "skeptic", name: "Professor Mallard", emoji: "🎓", level: "college" },
                  { id: "shy", name: "Lost Duck", emoji: "🥺", level: "highschool" },
                  { id: "examiner", name: "Drill Sergeant Duck", emoji: "🪖", level: "college" },
                ] as const).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                {personalities.filter((p) => !["curious", "skeptic", "shy", "examiner"].includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label htmlFor="listener-level" className={ui.label}>Who you're teaching</label>
                <select id="listener-level" value={level} className="max-w-full rounded-md border border-input bg-background px-3 py-2 text-sm" disabled={start.isPending} onChange={(e) => {
                  const selected = levels.find((l) => l.id === e.target.value);
                  if (selected) setSettings({ level: selected.id });
                }}>
                  {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>

              <div className="mt-4"><NotebookBar /></div>
              </details>
              {start.isPending && <p className="mt-3 text-sm text-muted-foreground">Waking {nameCopy("Sam")} and reading your material…</p>}
              {start.error && <p className="mt-3 text-sm text-destructive">Couldn't start the session: {start.error.message}</p>}
            </form>
          </div>
        </div>
      </section>

      <Tabs value={library} onValueChange={selectLibrary} className="border-t border-border pt-6">
        <TabsList aria-label="Study library" className="h-auto w-full justify-start gap-4 rounded-none border-b border-border bg-transparent p-0">
          {[["examples", "Explore"], ["notebooks", "Notebooks"], ["progress", "Progress"]].map(([value, label]) => <TabsTrigger key={value} value={value ?? "examples"} className="rounded-none border-b-2 border-transparent px-0 py-3 data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none">{label}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="examples" className="pt-5">
          <div aria-label="Quick start topics" className="flex flex-wrap gap-2">
            {quickStarts.map((p) => <Button key={p.topic} type="button" size="sm" variant={text === p.topic && presetNotes ? "secondary" : "outline"} disabled={start.isPending} onClick={() => { setText(p.topic); setPresetNotes(p.notes); document.getElementById("topic")?.focus(); }}>{p.topic}<ArrowUpRight /></Button>)}
          </div>
      {examples.length > 0 && <section className="mt-6" aria-label="Example sessions">
        <h2 className="text-sm font-medium">Example sessions</h2>
        <p className="mt-1 text-xs text-muted-foreground">Fictional sessions · sample scores · no earned XP</p>
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {examples.map((s) => <li key={s.session_id}>
            <Link to="/report/$sessionId" params={{ sessionId: s.session_id }} className="flex items-center justify-between gap-4 py-4 transition-colors hover:text-primary">
              <span className="min-w-0"><span className="block font-semibold">{s.topic}</span><span className={ui.hint}>{s.turns.length} turns · View example report</span></span>
              <span className="shrink-0 text-lg font-semibold">{s.score?.overall}<span className="text-xs text-muted-foreground"> /100</span></span>
            </Link>
          </li>)}
        </ul>
      </section>}
        </TabsContent>
        <TabsContent value="notebooks"><NotebookSection sessions={ownSessions} /></TabsContent>
        <TabsContent value="progress"><PondRewards sessions={ownSessions} /></TabsContent>
      </Tabs>
    </main>
  );
}
