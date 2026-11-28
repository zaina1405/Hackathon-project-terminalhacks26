import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Gap } from "@/lib/api";

export function GapFlashcards({ gaps, onLearnGap, learning }: { gaps: Gap[]; onLearnGap: (gap: Gap) => void; learning: boolean }) {
  const [index, setIndex] = useState(0), [flipped, setFlipped] = useState(false);
  const gap = gaps[index];
  if (!gap) return null;
  const move = (delta: number) => { setIndex((index + delta + gaps.length) % gaps.length); setFlipped(false); };
  return (
    <section className="mt-8 border-t border-border pt-6">
      <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">Weak-spot flashcards</h2><p className="text-sm text-muted-foreground">{index + 1} / {gaps.length}</p></div>
      <div className="mt-4 flex min-h-44 flex-col items-center justify-center rounded-lg border border-primary/30 bg-secondary p-6 text-center" aria-live="polite"><p className="text-xs font-bold uppercase text-primary">{flipped ? "Try this next time" : "What would you improve?"}</p><p className="mt-3 max-w-xl text-lg font-medium">{flipped ? gap.fix : gap.issue}</p></div>
      <div className="mt-3 flex justify-center gap-3"><Button size="icon" variant="secondary" aria-label="Previous flashcard" onClick={() => move(-1)}><ArrowLeft /></Button><Button onClick={() => setFlipped(!flipped)}><RotateCw />{flipped ? "Show question" : "Reveal answer"}</Button><Button size="icon" variant="secondary" aria-label="Next flashcard" onClick={() => move(1)}><ArrowRight /></Button></div>
      <div className="mt-4 flex justify-center"><Button variant="outline" disabled={learning} onClick={() => onLearnGap(gap)}><BookOpen />{learning ? "Preparing lesson…" : "Teach me this gap"}</Button></div>
    </section>
  );
}