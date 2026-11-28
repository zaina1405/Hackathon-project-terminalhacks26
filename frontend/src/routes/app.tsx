import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Mic, MessageCircleQuestion, Target, Paperclip, FileText, X, BookOpen, Smile, GraduationCap } from "lucide-react";
import { Duck } from "@/components/app/Duck";
import { startSession, type Persona, type StartMode } from "@/lib/api";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "Quackback — Teach Sam the duck, find your gaps" },
      { name: "description", content: "Explain any topic out loud to Sam, a curious duck who asks the hard questions, then get your preparedness score." },
      { property: "og:title", content: "Quackback — Teach Sam the duck, find your gaps" },
      { property: "og:description", content: "Explain any topic out loud to Sam, a curious duck who asks the hard questions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const how = [
  { icon: Mic, title: "Teach out loud", body: "Talk through VoiceOS or the mic. Sam only learns what you say." },
  { icon: MessageCircleQuestion, title: "Survive the questions", body: "Sam asks why, wants examples, and slips in mistakes to catch you." },
  { icon: Target, title: "Get your score", body: "Accuracy, completeness and your own words quoted where gaps showed." },
];

const personas: { id: Persona; icon: typeof Smile; title: string; body: string }[] = [
  { id: "kid", icon: Smile, title: "Curious kid", body: "Simple, blunt questions. Good for the basics." },
  { id: "professor", icon: GraduationCap, title: "Skeptical professor", body: "Presses on definitions and evidence. Harder." },
];

function Dashboard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [persona, setPersona] = useState<Persona>("kid");
  const [drag, setDrag] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const addFiles = (list: FileList) => setFiles((x) => [...x, ...Array.from(list)].slice(0, 10));
  const ready = Boolean(text.trim() || files.length);
  const start = useMutation({
    mutationFn: (mode: StartMode) => {
      const t = text.trim();
      const long = t.length > 120 || t.includes("\n");
      return startSession({ mode, files, persona, topic: long ? "" : t, ...(long ? { notes: t } : {}) });
    },
    onSuccess: (r) => {
      sessionStorage.setItem(`opening:${r.session_id}`, r.student_message);
      if (r.lesson) sessionStorage.setItem(`lesson:${r.session_id}`, JSON.stringify(r.lesson));
      qc.invalidateQueries({ queryKey: ["sessions"] });
      navigate({ to: "/teach/$sessionId", params: { sessionId: r.session_id } });
    },
  });

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 md:px-10 md:py-12">
      <section id="start" className="pond-glow relative overflow-hidden rounded-[2rem] border border-border bg-card p-6 md:p-10">
        <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_220px]">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-widest text-primary">New session</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.05] md:text-5xl">
              What are you teaching <span className="text-primary">Sam</span> today?
            </h1>
            <form className="mt-6" onSubmit={(e) => e.preventDefault()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}>
              <label htmlFor="topic" className="sr-only">Topic or notes</label>
              <div className={cn("relative rounded-2xl border bg-background p-2 transition focus-within:ring-3 focus-within:ring-ring/40", drag ? "border-primary ring-3 ring-primary/40" : "border-input")}>
                <textarea id="topic" value={text} onChange={(e) => setText(e.target.value)} rows={3}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (ready) start.mutate("teach"); } }}
                  placeholder="Tell Sam what you want to learn, or paste your notes… (drop slides, PDFs, textbook chapters here)"
                  className="block w-full resize-none bg-transparent px-3 py-2.5 text-lg outline-hidden placeholder:text-muted-foreground" />
                {files.length > 0 && (
                  <ul className="flex flex-wrap gap-2 px-2 pb-2">
                    {files.map((f, i) => (
                      <li key={f.name + i} className="flex max-w-full items-center gap-2 rounded-xl bg-secondary px-3 py-1.5 text-sm">
                        <FileText className="size-4 shrink-0 text-primary" /><span className="min-w-0 truncate">{f.name}</span>
                        <button type="button" onClick={() => setFiles((x) => x.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="text-muted-foreground hover:text-foreground"><X className="size-3.5" /></button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex items-center gap-2 border-t border-border px-1 pt-2">
                  <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground">
                    <Paperclip className="size-4" /> Add files
                  </button>
                  <input ref={fileInput} type="file" multiple hidden accept=".pdf,.ppt,.pptx,.key,.doc,.docx,.txt,.md,.rtf,.csv,.epub,.html,.png,.jpg,.jpeg"
                    onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
                  <span className="hidden text-xs text-muted-foreground sm:inline">Slides, PDFs, docs, chapters, images</span>
                </div>
                {drag && <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-2xl bg-primary/10 font-bold text-primary">Drop to add</div>}
              </div>

              <p className="mt-5 text-sm font-medium">Who's listening?</p>
              <div role="radiogroup" aria-label="Sam's persona" className="mt-2 grid gap-3 sm:grid-cols-2">
                {personas.map((p) => {
                  const active = persona === p.id;
                  return (
                    <button key={p.id} type="button" role="radio" aria-checked={active} onClick={() => setPersona(p.id)}
                      className={cn("flex items-start gap-3 rounded-2xl border p-3 text-left transition",
                        active ? "border-primary bg-primary/10" : "border-border bg-secondary/40 hover:border-primary/40")}>
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl",
                        active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}>
                        <p.icon className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold">{p.title}</span>
                        <span className="block text-xs text-muted-foreground">{p.body}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-5 text-sm font-medium">How do you want to start?</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <button type="button" disabled={!ready} onClick={() => start.mutate("learn")}
                  className="group rounded-2xl border border-border bg-secondary/60 p-4 text-left transition enabled:hover:-translate-y-0.5 enabled:hover:border-primary/50 disabled:opacity-40">
                  <BookOpen className="size-5 text-accent" />
                  <p className="mt-2 font-bold">Learn it first</p>
                  <p className="text-sm text-muted-foreground">Get a quick lesson from your material, then teach it back.</p>
                </button>
                <button type="button" disabled={!ready} onClick={() => start.mutate("teach")}
                  className="group rounded-2xl bg-primary p-4 text-left text-primary-foreground shadow-glow transition enabled:hover:-translate-y-0.5 disabled:opacity-40">
                  <Mic className="size-5" />
                  <p className="mt-2 font-bold">Teach right away</p>
                  <p className="text-sm opacity-80">Sam picks one part to start with, you explain it, you get scored.</p>
                </button>
              </div>
              {start.isPending && <p className="mt-3 text-sm text-muted-foreground">Waking Sam and reading your material…</p>}
              {start.error && <p className="mt-3 text-sm text-destructive">Couldn't start the session: {start.error.message}</p>}
            </form>
          </div>
          <div className="relative mx-auto hidden w-52 md:block">
            <div className="absolute -top-4 right-0 rounded-2xl rounded-br-sm bg-secondary px-3 py-2 text-sm shadow-lg">Teach me something! 🎓</div>
            <Duck className="mt-10 w-full" />
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">How Quackback works</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {how.map((h, i) => (
            <div key={h.title} className="rounded-3xl bg-card p-6 animate-rise" style={{ animationDelay: `${i * 80}ms` }}>
              <span className="grid size-10 place-items-center rounded-xl bg-accent/20 text-accent"><h.icon className="size-5" /></span>
              <h3 className="mt-4 text-lg font-bold">{h.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{h.body}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
