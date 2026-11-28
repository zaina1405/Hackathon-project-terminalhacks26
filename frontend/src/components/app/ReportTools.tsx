import { useEffect, useRef, useState } from "react";
import { Copy, Download, RotateCcw, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Duck } from "./Duck";
import { getSession, type ScoreReport, type Session } from "@/lib/api";
import { downloadBlob, exportName, studySheet } from "@/lib/study-tools";

export function ReportTools({ sessionId, report, onLearnGaps, learning }: { sessionId: string; report: ScoreReport; onLearnGaps: () => void; learning: boolean }) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    getSession(sessionId).then((s) => { if (active) setSession(s); }).catch(() => { if (active) setError("Session details aren't available. The score is still shown below."); });
    setSnapshot(sessionStorage.getItem(`board-image:${sessionId}`));
    return () => { active = false; };
  }, [sessionId]);
  const copy = async () => {
    if (!session) return;
    try { await navigator.clipboard.writeText(studySheet(session, report)); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setError("Couldn't copy. Download the study sheet instead."); }
  };
  // Prepare the image before the download click, preserving browser user activation.
  const prepareCard = async () => {
    const element = card.current, svg = element?.querySelector("svg");
    const mascotImage = element?.querySelector("img");
    if (!element || (!svg && !mascotImage) || !session) return;
    setError("");
    try {
      const styles = getComputedStyle(element);
      const canvas = document.createElement("canvas"); canvas.width = 1000; canvas.height = 600;
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Image export unavailable");
      // Computed colors are resolved by the browser, including oklch mascot palettes.
      let url = mascotImage?.src ?? "";
      let generatedUrl = false;
      if (svg) {
      const clone = svg.cloneNode(true) as SVGSVGElement;
      const originals = [svg, ...svg.querySelectorAll("*")];
      [clone, ...clone.querySelectorAll("*")].forEach((node, i) => {
        const original = originals[i]; if (!original) return;
        const computed = getComputedStyle(original);
        for (const name of ["fill", "stroke", "stop-color"]) {
          const value = computed.getPropertyValue(name);
          if (value && !value.includes("url(")) node.setAttribute(name, value);
        }
        node.removeAttribute("class");
      });
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg"); clone.setAttribute("width", "280"); clone.setAttribute("height", "320");
      // Inline the portrait so exported SVGs include anime Sam and her accessories.
      for (const embedded of clone.querySelectorAll("image")) {
        const href = embedded.getAttribute("href");
        if (!href) continue;
        const response = await fetch(href);
        if (!response.ok) throw new Error("Mascot image unavailable");
        const blob = await response.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Mascot image unavailable"));
          reader.onerror = () => reject(new Error("Mascot image unavailable"));
          reader.readAsDataURL(blob);
        });
        embedded.setAttribute("href", dataUrl);
      }
      url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
      generatedUrl = true;
      }
      await document.fonts.ready;
      const fontFamily = styles.fontFamily;
      const image = new Image();
      image.crossOrigin = "anonymous";
      try {
        image.src = url; await image.decode();
        ctx.fillStyle = styles.backgroundColor; ctx.fillRect(0, 0, 1000, 600);
        ctx.fillStyle = styles.color; ctx.font = `bold 32px ${fontFamily}`; ctx.fillText("QuackBack", 55, 65);
        ctx.font = `bold 100px ${fontFamily}`; ctx.fillText(`${report.overall}/100`, 55, 220);
        ctx.font = `24px ${fontFamily}`; ctx.fillText("Preparedness score", 60, 270);
        ctx.font = `bold 30px ${fontFamily}`;
        const words = session.topic.split(/\s+/); let line = "", y = 355;
        for (const word of words) {
          // Break long unspaced words as well as ordinary lines.
          for (const chunk of word.match(/.{1,24}/g) ?? []) {
            if (ctx.measureText(`${line} ${chunk}`).width > 570 && line) { ctx.fillText(line.trim(), 55, y); y += 42; line = ""; }
            if (y <= 440) line += ` ${chunk}`;
          }
        }
        if (y <= 440) ctx.fillText(line.trim(), 55, y);
        ctx.drawImage(image, 680, 150, 280, 320);
        ctx.font = `20px ${fontFamily}`; ctx.fillText("Learn it. Teach it. Quack it back.", 55, 545);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!blob) throw new Error("Couldn't create the image"); setCardBlob(blob);
      } finally { if (generatedUrl) URL.revokeObjectURL(url); }
    } catch { setError("Couldn't create the score card. Try again."); }
  };
  return (
    <section className="mt-8 border-t border-border pt-8">
      <h2 className="text-xl font-semibold">Take your learning with you</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" disabled={!session} onClick={() => { if (session) downloadBlob(new Blob([studySheet(session, report)], { type: "text/markdown;charset=utf-8" }), exportName(session.topic, "md")); }}><Download /> Study sheet</Button>
        <Button variant="outline" disabled={!session} onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? "Copied" : "Copy notes"}</Button>
        {report.gaps.length > 0 && <Button disabled={!session || learning} onClick={onLearnGaps}><RotateCcw />{learning ? "Starting…" : "Teach me all my gaps"}</Button>}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
        <div>
          <h3 className="font-semibold">Your score card</h3>
          <div ref={card} className="mt-3 flex min-h-48 items-center justify-between gap-3 overflow-hidden rounded-lg border border-border bg-card p-5 text-card-foreground">
            <div className="min-w-0"><p className="text-sm font-semibold text-primary">QuackBack</p><p className="mt-2 text-4xl font-semibold">{report.overall}<span className="text-base text-muted-foreground"> /100</span></p><p className="mt-2 break-words text-sm font-semibold">{session?.topic ?? "Session score"}</p></div><Duck className="w-28 shrink-0" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2"><Button variant="secondary" disabled={!session} onClick={prepareCard}><Share2 />{cardBlob ? "Refresh image" : "Create score image"}</Button>{cardBlob && <Button onClick={() => { if (session) downloadBlob(cardBlob, exportName(session.topic, "png")); }}><Download /> Download PNG</Button>}</div>
        </div>
        {snapshot && <div><h3 className="font-semibold">Your whiteboard</h3><img src={snapshot} alt="Your saved session whiteboard" className="mt-3 w-full rounded-lg border border-border" /><Button className="mt-3" variant="secondary" onClick={() => { const a = document.createElement("a"); a.href = snapshot; a.download = "quackback-whiteboard.png"; a.click(); }}><Download /> Save sketch</Button></div>}
      </div>
    </section>
  );
}