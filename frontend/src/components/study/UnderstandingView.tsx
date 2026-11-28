import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useNameCopy } from "@/lib/companion-name";
import { DEMO_DIAGRAMS, type Diagram } from "@/services/demoScript";

/** Scripted flow diagram that draws itself in; dashed boxes mark steps the explanation skipped. */
export function DiagramDrawing({ diagram }: { diagram: Diagram }) {
  const w = 150, gap = 40, h = 64, total = diagram.nodes.length * w + (diagram.nodes.length - 1) * gap;
  return <svg key={diagram.title} viewBox={`0 0 ${total} ${h + 8}`} className="understanding-draw w-full min-w-[560px]" role="img" aria-label={`${diagram.title}: ${diagram.nodes.map((n) => n.label).join(", then ")}`}>
    {diagram.nodes.map((n, i) => {
      const x = i * (w + gap);
      return <g key={n.id} style={{ animationDelay: `${i * 0.45}s` }} className="draw-step">
        {i > 0 && <path d={`M${x - gap + 4} ${h / 2 + 4} H${x - 6} m-7 -6 l7 6 l-7 6`} pathLength={1} className="draw-line" fill="none" stroke="currentColor" strokeWidth="2" />}
        <rect x={x + 1} y={5} width={w - 2} height={h - 2} rx={10} pathLength={1} className={n.missing ? "draw-box draw-missing" : "draw-box"} fill="none" stroke={n.missing ? "var(--missed)" : "currentColor"} strokeWidth="2" />
        <text x={x + w / 2} y={h / 2 + 9} textAnchor="middle" className="draw-label" fill={n.missing ? "var(--missed)" : "currentColor"} fontSize="15" fontWeight={600}>{n.label}</text>
      </g>;
    })}
  </svg>;
}

export function UnderstandingView({ diagrams = DEMO_DIAGRAMS }: { diagrams?: Record<"sam" | "correct", Diagram> }) {
  const nameCopy = useNameCopy();
  const [mode, setMode] = useState<"sam" | "correct">("sam");
  const d = diagrams[mode];
  return <section aria-label={nameCopy("What Sam understood")} className="rounded-lg border border-border bg-board-paper p-4 text-board-ink">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">{nameCopy("What Sam understood")}</h3>
      <div role="group" aria-label="Diagram version" className="flex gap-1">
        <Button size="sm" variant={mode === "sam" ? "default" : "outline"} aria-pressed={mode === "sam"} onClick={() => setMode("sam")}>{nameCopy("Sam's version")}</Button>
        <Button size="sm" variant={mode === "correct" ? "default" : "outline"} aria-pressed={mode === "correct"} onClick={() => setMode("correct")}>Correct version</Button>
      </div>
    </div>
    <div className="mt-4 overflow-x-auto pb-1"><DiagramDrawing diagram={d} /></div>
    <p className="mt-2 text-xs opacity-75">{nameCopy(d.caption)} Scripted demo diagram.</p>
  </section>;
}
