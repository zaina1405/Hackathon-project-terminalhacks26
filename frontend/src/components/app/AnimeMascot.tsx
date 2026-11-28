import companion from "@/assets/secret-study-companion.png";
import { cn } from "@/lib/utils";
import { Heart, Sparkles, HelpCircle, Headphones } from "lucide-react";
import type { Look } from "@/lib/duck";
import { FaceAccessory, HeadAccessory, NeckAccessory } from "./MascotAccessories";

export function AnimeMascot({ className, mood, look }: { className?: string; mood: string; look: Look }) {
  return (
    <span data-mood={mood} className={cn("anime-mascot relative block aspect-[200/226]", className)}>
      <svg viewBox="0 0 200 226" role="img" aria-label="Secret anime study companion" className="anime-character h-full w-full overflow-visible">
        <image href={companion} x="28" y="10" width="144" height="216" />
        <g transform="translate(70 22) scale(.3)"><NeckAccessory id={look.neck} /></g>
        <g transform="translate(73 15) scale(.26)"><FaceAccessory id={look.face} /></g>
        <g transform="translate(66 7) scale(.34)"><HeadAccessory id={look.head} /></g>
      </svg>
      <span className="pointer-events-none absolute inset-0" aria-hidden="true">
        {mood === "idle" && <Sparkles className="anime-sparkle absolute left-[14%] top-[24%] size-5 text-primary" />}
        {mood === "listening" && <><Headphones className="anime-listen absolute right-[8%] top-[14%] size-5 text-pond" /><span className="anime-listening-ring absolute left-[19%] top-[3%] h-[32%] w-[54%] rounded-full border-2 border-pond/60" /></>}
        {mood === "thinking" && <span className="absolute right-[5%] top-[14%] flex gap-1 rounded-full bg-secondary px-2 py-1.5">{[0, 1, 2].map((i) => <span key={i} className="anime-thought size-1.5 rounded-full bg-primary" />)}</span>}
        {mood === "confused" && <HelpCircle className="anime-question absolute right-[9%] top-[12%] size-6 text-accent" />}
        {mood === "talking" && <span className="absolute right-[10%] top-[22%] flex h-6 items-center gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className="anime-voice h-5 w-1 rounded-full bg-pond" />)}</span>}
        {mood === "understood" && <>{[0, 1, 2].map((i) => <Heart key={i} className={`anime-heart anime-heart-${i} absolute size-5 fill-accent text-accent`} />)}<Sparkles className="anime-sparkle absolute right-[8%] top-[18%] size-6 text-primary" /></>}
      </span>
    </span>
  );
}