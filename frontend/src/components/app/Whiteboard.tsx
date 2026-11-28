import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Eraser, Link2, Pen, Radio, Trash2, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { boardLink, connectBoard, type BoardConn, type Stroke } from "@/lib/board-share";

type Pt = { x: number; y: number };
const COLORS = ["#1f2937", "#2563eb", "#dc2626", "#16a34a", "#f59e0b"];
const LIVE_MS = 300;

/**
 * Simple drawing board to sketch while explaining. Points are stored 0..1 so it survives resizes.
 * With `share` (a room id) finished strokes and the stroke in progress are relayed to other devices;
 * `readOnly` turns it into the live mirror a tablet or iPad opens from the shared link.
 */
export function Whiteboard({ className, share, readOnly, sessionId }: { className?: string; share?: string | null; readOnly?: boolean; sessionId?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const current = useRef<Stroke | null>(null);
  const conn = useRef<BoardConn | null>(null);
  const lastLive = useRef(0);
  const [color, setColor] = useState(COLORS[0] ?? "var(--board-ink)");
  const [size, setSize] = useState(4);
  const [erase, setErase] = useState(false);
  const [count, setCount] = useState(0);
  const [copied, setCopied] = useState(false);

  const draw = useCallback(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    const { width: w, height: h } = c;
    ctx.clearRect(0, 0, w, h);
    const dpr = window.devicePixelRatio || 1;
    for (const s of [...strokes.current, ...(current.current ? [current.current] : [])]) {
      ctx.globalCompositeOperation = s.erase ? "destination-out" : "source-over";
      ctx.strokeStyle = s.color; ctx.lineWidth = (s.erase ? s.size * 5 : s.size) * dpr; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath();
      s.pts.forEach((p, i) => (i ? ctx.lineTo(p.x * w, p.y * h) : ctx.moveTo(p.x * w, p.y * h)));
      if (s.pts.length === 1) { const p = s.pts[0]; if (p) ctx.lineTo(p.x * w + 0.1, p.y * h); }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
  }, []);

  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const fit = () => { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = r.width * dpr; c.height = r.height * dpr; draw(); };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(c);
    return () => ro.disconnect();
  }, [draw]);

  useEffect(() => {
    if (!sessionId) return;
    try { const saved = JSON.parse(sessionStorage.getItem(`board-strokes:${sessionId}`) ?? "[]") as Stroke[]; if (Array.isArray(saved)) { strokes.current = saved; draw(); } } catch { /* no saved sketch */ }
  }, [sessionId, draw]);
  useEffect(() => {
    if (!sessionId) return;
    const c = canvas.current; if (!c) return;
    try {
      sessionStorage.setItem(`board-strokes:${sessionId}`, JSON.stringify(strokes.current));
      if (!strokes.current.length) { sessionStorage.removeItem(`board-image:${sessionId}`); return; }
      draw();
      const image = document.createElement("canvas"); image.width = c.width; image.height = c.height;
      const ctx = image.getContext("2d"); if (!ctx) return;
      ctx.fillStyle = getComputedStyle(c).backgroundColor; ctx.fillRect(0, 0, image.width, image.height); ctx.drawImage(c, 0, 0);
      sessionStorage.setItem(`board-image:${sessionId}`, image.toDataURL("image/png"));
    } catch { /* full storage never interrupts drawing */ }
  }, [count, sessionId, draw]);

  // Live sharing: anything another device sends is drawn here, and our own strokes are relayed out.
  useEffect(() => {
    if (!share) return;
    const c = connectBoard(share, (m) => {
      if (m.t === "req") { if (strokes.current.length) c.send({ t: "state", strokes: strokes.current }); return; }
      if (m.t === "state") { strokes.current = m.strokes; current.current = null; setCount((n) => n + 1); draw(); return; }
      if (m.t === "live") { current.current = m.s; draw(); return; }
      if (m.t === "stroke") { current.current = null; strokes.current.push(m.s); setCount((n) => n + 1); draw(); return; }
      if (m.t === "clear") { strokes.current = []; current.current = null; setCount((n) => n + 1); draw(); return; }
    });
    conn.current = c;
    c.send({ t: "req" });
    return () => { c.close(); conn.current = null; };
  }, [share, draw]);

  const pos = (e: React.PointerEvent): Pt => { const r = e.currentTarget.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };

  const copyLink = async () => {
    if (!share) return;
    const url = boardLink(share);
    try { await navigator.clipboard.writeText(url); }
    catch { window.prompt("Copy this link", url); }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className={cn("overflow-hidden rounded-lg border border-border bg-card text-left ", className)}>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        {readOnly ? (
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <Radio className="size-4 animate-pulse text-accent" /> Live board
          </span>
        ) : (
          <>
            <button onClick={() => setErase(false)} aria-pressed={!erase} aria-label="Pen" className={cn("grid size-8 place-items-center rounded-lg", !erase ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary")}><Pen className="size-4" /></button>
            <button onClick={() => setErase(true)} aria-pressed={erase} aria-label="Eraser" className={cn("grid size-8 place-items-center rounded-lg", erase ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary")}><Eraser className="size-4" /></button>
            <span className="mx-1 h-5 w-px bg-border" />
            {COLORS.map((c) => (
              <button key={c} onClick={() => { setColor(c); setErase(false); }} aria-label={`Color ${c}`} aria-pressed={color === c && !erase}
                className={cn("size-6 rounded-full border-2 transition hover:scale-110", color === c && !erase ? "border-primary scale-110" : "border-transparent")} style={{ background: c }} />
            ))}
            <span className="mx-1 h-5 w-px bg-border" />
            {[2, 4, 8].map((s) => (
              <button key={s} onClick={() => setSize(s)} aria-label={`Size ${s}`} aria-pressed={size === s} className={cn("grid size-8 place-items-center rounded-lg", size === s ? "bg-secondary" : "hover:bg-secondary")}>
                <span className="rounded-full bg-foreground" style={{ width: s + 2, height: s + 2 }} />
              </button>
            ))}
          </>
        )}
        <div className="ml-auto flex items-center gap-1">
          {share && !readOnly && (
            <button onClick={copyLink} aria-label="Copy live board link"
              className={cn("inline-flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs font-semibold transition", copied ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground")}>
              {copied ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />}
              <span className="hidden sm:inline">{copied ? "Copied!" : "Copy link"}</span>
            </button>
          )}
          {!readOnly && (
            <>
              <button onClick={() => { strokes.current.pop(); setCount((n) => n + 1); draw(); conn.current?.send({ t: "state", strokes: strokes.current }); }} disabled={count === 0 && strokes.current.length === 0} aria-label="Undo" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40"><Undo2 className="size-4" /></button>
              <button onClick={() => { strokes.current = []; setCount((n) => n + 1); draw(); conn.current?.send({ t: "clear" }); }} aria-label="Clear board" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"><Trash2 className="size-4" /></button>
            </>
          )}
        </div>
      </div>
      {/* the board itself stays white like a real whiteboard in every theme */}
      <canvas ref={canvas} aria-label="Whiteboard" className={cn("block h-[52vh] min-h-72 w-full touch-none bg-board-paper", readOnly ? "cursor-default" : erase ? "cursor-cell" : "cursor-crosshair")}
        onPointerDown={(e) => { if (readOnly || !current) return; e.currentTarget.setPointerCapture(e.pointerId); current.current = { color, size, erase, pts: [pos(e)] }; draw(); }}
        onPointerMove={(e) => { if (readOnly || !current.current) return; current.current.pts.push(pos(e)); draw();
          if (conn.current && Date.now() - lastLive.current > LIVE_MS) { lastLive.current = Date.now(); conn.current.send({ t: "live", s: { ...current.current } }); } }}
        onPointerUp={() => { if (readOnly || !current.current) return; const s = current.current; strokes.current.push(s); current.current = null; setCount((n) => n + 1); conn.current?.send({ t: "stroke", s }); }}
        onPointerCancel={() => { current.current = null; draw(); }} />
    </div>
  );
}
