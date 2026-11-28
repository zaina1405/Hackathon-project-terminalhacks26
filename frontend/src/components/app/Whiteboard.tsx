import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Pen, Trash2, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Pt = { x: number; y: number };
type Stroke = { color: string; size: number; erase: boolean; pts: Pt[] };
const COLORS = ["#1f2937", "#2563eb", "#dc2626", "#16a34a", "#f59e0b"];

/** Simple drawing board to sketch while explaining. Points are stored 0..1 so it survives resizes. */
export function Whiteboard({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const current = useRef<Stroke | null>(null);
  const [color, setColor] = useState(COLORS[0]!);
  const [size, setSize] = useState(4);
  const [erase, setErase] = useState(false);
  const [count, setCount] = useState(0);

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
      if (s.pts.length === 1) { const p = s.pts[0]!; ctx.lineTo(p.x * w + 0.1, p.y * h); }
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

  const pos = (e: React.PointerEvent): Pt => { const r = e.currentTarget.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };

  return (
    <div className={cn("overflow-hidden rounded-3xl border border-border bg-card text-left shadow-xl", className)}>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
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
        <div className="ml-auto flex gap-1">
          <button onClick={() => { strokes.current.pop(); setCount((n) => n + 1); draw(); }} disabled={count === 0 && strokes.current.length === 0} aria-label="Undo" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40"><Undo2 className="size-4" /></button>
          <button onClick={() => { strokes.current = []; setCount((n) => n + 1); draw(); }} aria-label="Clear board" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"><Trash2 className="size-4" /></button>
        </div>
      </div>
      {/* the board itself stays white like a real whiteboard in every theme */}
      <canvas ref={canvas} aria-label="Whiteboard" className={cn("block h-[52vh] min-h-72 w-full touch-none bg-white", erase ? "cursor-cell" : "cursor-crosshair")}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); current.current = { color, size, erase, pts: [pos(e)] }; draw(); }}
        onPointerMove={(e) => { if (!current.current) return; current.current.pts.push(pos(e)); draw(); }}
        onPointerUp={() => { if (current.current) { strokes.current.push(current.current); current.current = null; setCount((n) => n + 1); } }}
        onPointerCancel={() => { current.current = null; draw(); }} />
    </div>
  );
}
