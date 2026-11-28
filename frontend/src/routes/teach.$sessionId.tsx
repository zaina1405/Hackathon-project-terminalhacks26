import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Send, Flag, Volume2, VolumeX, Keyboard, PanelRightClose, PanelRightOpen, PencilLine, Lightbulb } from "lucide-react";
import { Whiteboard } from "@/components/app/Whiteboard";
import { Duck, type DuckMood } from "@/components/app/Duck";
import { Transcript } from "@/components/app/Transcript";
import { cn } from "@/lib/utils";
import { finish, getSession, hint, teach, type Phase, type Turn } from "@/lib/api";

export const Route = createFileRoute("/teach/$sessionId")({
  head: () => ({
    meta: [
      { title: "Teaching Sam — Quackback" },
      { name: "description", content: "Explain your topic to Sam the duck, out loud or by typing." },
      { property: "og:title", content: "Teaching Sam — Quackback" },
      { property: "og:description", content: "Explain your topic to Sam the duck, out loud or by typing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Teach,
});

type SpeechResult = ArrayLike<{ transcript: string }> & { isFinal: boolean };
type Recognition = {
  start: () => void; stop: () => void; abort: () => void;
  onresult: ((e: { results: ArrayLike<SpeechResult> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
  interimResults: boolean; continuous: boolean; lang: string;
};
const nowIso = () => new Date().toISOString();

function Teach() {
  const { sessionId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const session = useQuery({ queryKey: ["session", sessionId], queryFn: () => getSession(sessionId), retry: false, refetchOnWindowFocus: false });

  const [turns, setTurns] = useState<Turn[]>([]);
  const [seeded, setSeeded] = useState(false);
  const [phase, setPhase] = useState<Phase>("learning");
  const [caption, setCaption] = useState("");
  const [typed, setTyped] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [typing, setTyping] = useState(false);
  const [panel, setPanel] = useState(true);
  const [board, setBoard] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const rec = useRef<Recognition | null>(null);
  const captionRef = useRef("");
  const bottom = useRef<HTMLDivElement>(null);
  const [lesson, setLesson] = useState<{ title: string; points: string[] } | null>(null);
  useEffect(() => {
    try { const raw = sessionStorage.getItem(`lesson:${sessionId}`); if (raw) setLesson(JSON.parse(raw) as { title: string; points: string[] }); } catch { /* ignore */ }
  }, [sessionId]);
  const closeLesson = () => { sessionStorage.removeItem(`lesson:${sessionId}`); setLesson(null); };

  // Seed from the backend (or the opening line saved when the session started).
  useEffect(() => {
    if (seeded) return;
    if (session.data) {
      const opening = sessionStorage.getItem(`opening:${sessionId}`);
      const t = session.data.turns.length ? session.data.turns : opening ? [{ role: "student" as const, text: opening, at: nowIso() }] : [];
      setTurns(t); setPhase(session.data.phase); setSeeded(true);
    }
  }, [session.data, seeded, sessionId]);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    const ok = Boolean(w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]);
    setCanListen(ok);
    if (!ok) setTyping(true);
    return () => { rec.current?.abort(); window.speechSynthesis?.cancel(); };
  }, []);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [turns]);

  const speak = useCallback((text: string) => {
    if (!voiceOn || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.05; u.pitch = 1.3;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  }, [voiceOn]);

  const send = useMutation({
    mutationFn: (t: string) => teach(sessionId, t),
    onMutate: (t) => setTurns((x) => [...x, { role: "teacher", text: t, at: nowIso() }]),
    onSuccess: (r) => {
      setPhase(r.phase);
      setHintLevel(0);
      setTurns((x) => [...x, { role: "student", text: r.student_message, at: nowIso() }]);
      speak(r.student_message);
    },
  });
  const askHint = useMutation({
    mutationFn: () => hint(sessionId),
    onSuccess: (r) => {
      setHintLevel(r.level);
      setPhase(r.phase);
      setTurns((x) => [...x, { role: "student", text: r.hint, at: nowIso() }]);
      speak(r.hint);
    },
  });
  const done = useMutation({
    mutationFn: () => finish(sessionId),
    onSuccess: (report) => {
      window.speechSynthesis?.cancel();
      sessionStorage.setItem(`report:${sessionId}`, JSON.stringify(report));
      qc.invalidateQueries({ queryKey: ["sessions"] });
      navigate({ to: "/report/$sessionId", params: { sessionId } });
    },
  });

  const submitText = (t: string) => { const v = t.trim(); if (!v || send.isPending) return; send.mutate(v); };

  const startListening = useCallback(() => {
    const w = window as unknown as Record<string, new () => Recognition>;
    const Ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
    if (!Ctor || send.isPending) return;
    window.speechSynthesis?.cancel();
    setMicError(null); captionRef.current = ""; setCaption("");
    const r = new Ctor();
    r.interimResults = true; r.continuous = true; r.lang = "en-US";
    r.onresult = (e) => { const t = Array.from(e.results).map((x) => x[0]?.transcript ?? "").join(" ").trim(); captionRef.current = t; setCaption(t); };
    r.onerror = (e) => { if (e.error !== "aborted" && e.error !== "no-speech") setMicError(e.error === "not-allowed" ? "Microphone access was blocked. Allow it in your browser, or type instead." : "The mic stopped. Try again or type instead."); };
    r.onend = () => {
      setListening(false);
      const said = captionRef.current.trim();
      if (said) { submitText(said); }
      captionRef.current = ""; setCaption("");
    };
    rec.current = r;
    try { r.start(); setListening(true); } catch { setMicError("Couldn't start the mic. Try again."); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [send.isPending]);

  const toggleMic = useCallback(() => { if (listening) rec.current?.stop(); else startListening(); }, [listening, startListening]);

  // Space bar toggles the mic when not typing in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.code === "Space" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "BUTTON" && canListen) { e.preventDefault(); toggleMic(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleMic, canListen]);

  if (session.isError) {
    return (
      <main className="grid min-h-[80vh] place-items-center px-6 text-center">
        <div>
          <Duck mood="thinking" className="mx-auto w-40" />
          <h1 className="mt-4 text-3xl font-extrabold">Sam can't find this session</h1>
          <p className="mt-2 text-muted-foreground">It may have ended or the server restarted. Start a fresh one.</p>
          <Link to="/app" className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground">Back to dashboard</Link>
        </div>
      </main>
    );
  }

  const mood: DuckMood = send.isPending ? "thinking" : listening ? "listening" : speaking ? "talking" : "idle";
  const lastSam = [...turns].reverse().find((t) => t.role === "student")?.text;
  const teacherTurns = turns.filter((t) => t.role === "teacher").length;
  const status = send.isPending ? "Sam is thinking…" : listening ? "Listening… tap to finish" : speaking ? "Sam is talking" : canListen ? "Tap the mic or press Space to talk" : "Type your explanation below";

  return (
    <div className={cn("grid min-h-screen", panel && "lg:grid-cols-[minmax(0,1fr)_360px]")}>
      <main className="pond-glow relative flex min-h-screen flex-col">
        {lesson && (
          <div className="absolute inset-0 z-20 overflow-y-auto bg-background/95 px-5 py-10 backdrop-blur md:px-10">
            <div className="mx-auto max-w-2xl animate-rise">
              <p className="font-mono text-xs uppercase tracking-widest text-accent">Learn first</p>
              <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">{lesson.title}</h2>
              <p className="mt-2 text-muted-foreground">Read through these. Next, you'll explain them back to Sam in your own words.</p>
              <ol className="mt-6 space-y-3">
                {lesson.points.map((pt, i) => (
                  <li key={i} className="flex gap-4 rounded-2xl border border-border bg-card p-4 animate-rise" style={{ animationDelay: `${i * 90}ms` }}>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{i + 1}</span>
                    <p className="pt-1">{pt}</p>
                  </li>
                ))}
              </ol>
              <button onClick={closeLesson} className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3.5 font-bold text-primary-foreground shadow-glow">
                <Mic className="size-4" /> I'm ready, let me teach Sam
              </button>
            </div>
          </div>
        )}
        <header className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4 md:px-8">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Teaching</p>
            <h1 className="truncate text-xl font-extrabold">{session.data?.topic ?? "…"}</h1>
          </div>
          <span className={cn("rounded-full px-3 py-1 text-xs font-bold",
            phase === "quiz" ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground")}>
            {phase === "quiz" ? "Quiz mode" : "Sam is learning"}
          </span>
          <button onClick={() => { setVoiceOn((v) => !v); window.speechSynthesis?.cancel(); }}
            aria-label={voiceOn ? "Mute Sam" : "Unmute Sam"} title={voiceOn ? "Mute Sam" : "Unmute Sam"}
            className="grid size-9 place-items-center rounded-xl bg-secondary text-muted-foreground hover:text-foreground">
            {voiceOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          </button>
          <button onClick={() => setBoard((b) => !b)} aria-pressed={board} aria-label="Whiteboard"
            className={cn("inline-flex h-9 items-center gap-2 rounded-xl px-3 text-sm font-medium transition", board ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground hover:text-foreground")}>
            <PencilLine className="size-4" /><span className="hidden xl:inline">Whiteboard</span>
          </button>
          <button onClick={() => setPanel((p) => !p)} aria-label={panel ? "Hide transcript" : "Show transcript"}
            className="hidden size-9 place-items-center rounded-xl bg-secondary text-muted-foreground hover:text-foreground lg:grid">
            {panel ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}
          </button>
          <button onClick={() => done.mutate()} disabled={teacherTurns === 0 || done.isPending || send.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition hover:brightness-105 disabled:opacity-40"
            title={teacherTurns === 0 ? "Teach Sam something first" : undefined}>
            <Flag className="size-4" /> {done.isPending ? "Grading…" : "Finish & score"}
          </button>
        </header>

        <section className={cn("flex flex-1 flex-col items-center px-6 text-center", board ? "justify-start py-5" : "justify-center py-10")}>
          {board && <Whiteboard className="mb-5 w-full max-w-4xl animate-rise" />}
          <div className={cn("max-w-xl", board ? "min-h-0" : "min-h-24")}>
            {lastSam && (
              <p key={lastSam} className="animate-rise rounded-3xl rounded-b-md bg-secondary px-6 py-4 text-lg font-medium leading-snug shadow-lg md:text-xl">
                {lastSam}
              </p>
            )}
          </div>

          <div className={cn("relative grid place-items-center", board ? "mt-2" : "mt-6")}>
            {listening && [0, 0.7, 1.4].map((d) => (
              <span key={d} className="absolute size-56 rounded-full border-2 border-primary/50 animate-ripple" style={{ animationDelay: `${d}s` }} />
            ))}
            <Duck mood={mood} className={cn("relative", board ? "w-28" : "w-52 md:w-64")} />
          </div>

          <div className="mt-2 flex h-10 items-end gap-1" aria-hidden>
            {Array.from({ length: 28 }).map((_, i) => (
              <span key={i} className={cn("w-1.5 rounded-full", listening ? "h-full bg-primary animate-bar" : "h-1 bg-muted")}
                style={listening ? { animationDelay: `${(i % 7) * 0.09}s` } : undefined} />
            ))}
          </div>

          <p className="mt-3 min-h-12 max-w-xl text-lg text-foreground/90">{caption || (send.isPending && turns.at(-1)?.role === "teacher" ? `“${turns.at(-1)?.text}”` : "")}</p>

          {canListen && (
            <button onClick={toggleMic} disabled={send.isPending} aria-label={listening ? "Stop and send" : "Start talking"}
              className={cn("mt-2 grid size-20 place-items-center rounded-full shadow-glow transition disabled:opacity-40",
                listening ? "bg-accent text-accent-foreground scale-110" : "bg-primary text-primary-foreground hover:scale-105")}>
              {listening ? <Square className="size-7 fill-current" /> : <Mic className="size-8" />}
            </button>
          )}
          <p className="mt-4 text-sm text-muted-foreground">{status}</p>
          <button onClick={() => askHint.mutate()} disabled={send.isPending || askHint.isPending || done.isPending}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-secondary px-4 py-2 text-sm font-medium transition hover:bg-secondary/70 disabled:opacity-40"
            title="Each hint goes one step further: a nudge, the missing idea, then the answer.">
            <Lightbulb className="size-4 text-accent" />
            {askHint.isPending ? "Sam is thinking…" : hintLevel ? `Hint ${hintLevel} of 3 — ask again for more` : "Stuck? Ask for a hint"}
          </button>
          {askHint.error && <p className="mt-2 text-sm text-destructive">Couldn't get a hint: {askHint.error.message}</p>}
          {micError && <p className="mt-2 text-sm text-destructive">{micError}</p>}
          {send.error && <p className="mt-2 text-sm text-destructive">Sam didn't hear that: {send.error.message}</p>}
          {done.error && <p className="mt-2 text-sm text-destructive">Couldn't grade yet: {done.error.message}</p>}
        </section>

        <footer className="px-5 pb-6 md:px-8">
          {typing ? (
            <form className="mx-auto flex max-w-2xl items-end gap-2 rounded-2xl border border-input bg-card p-2"
              onSubmit={(e) => { e.preventDefault(); submitText(typed); setTyped(""); }}>
              <label htmlFor="typed" className="sr-only">Explain it to Sam</label>
              <textarea id="typed" value={typed} onChange={(e) => setTyped(e.target.value)} rows={1}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submitText(typed); setTyped(""); } }}
                placeholder="Explain it to Sam…" className="min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm outline-hidden placeholder:text-muted-foreground" />
              <button disabled={!typed.trim() || send.isPending} aria-label="Send"
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground disabled:opacity-40"><Send className="size-4" /></button>
            </form>
          ) : (
            <button onClick={() => setTyping(true)} className="mx-auto flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <Keyboard className="size-4" /> Type instead
            </button>
          )}
        </footer>
      </main>

      {panel && (
        <aside className="hidden h-screen flex-col border-l border-border bg-sidebar lg:sticky lg:top-0 lg:flex">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-base font-bold">Transcript</h2>
            <span className="font-mono text-xs text-muted-foreground">{teacherTurns} {teacherTurns === 1 ? "turn" : "turns"}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-5">
            <Transcript turns={turns} thinking={send.isPending} />
            <div ref={bottom} />
          </div>
        </aside>
      )}
    </div>
  );
}
