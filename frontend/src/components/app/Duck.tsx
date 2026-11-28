import { useId } from "react";
import { cn } from "@/lib/utils";
import { palettes, useLook, type Look } from "@/lib/duck";

export type DuckMood = "idle" | "listening" | "thinking" | "talking";

const INK = "oklch(0.22 0.04 260)";
const BEAK = "oklch(0.74 0.18 52)", BEAK_D = "oklch(0.6 0.19 40)";

/** Sam: a round, front-facing duckling. Wears whatever is picked in the closet unless `look` is passed. */
export function Duck({ mood = "idle", className, look }: { mood?: DuckMood; className?: string; look?: Partial<Look> }) {
  const saved = useLook();
  const l = { ...saved, ...look };
  const p = palettes.find((x) => x.id === l.color) ?? palettes[0]!;
  const id = useId().replace(/:/g, "");
  const g = (n: string) => `${id}-${n}`;
  const eyeRy = mood === "listening" ? 15 : 13;

  return (
    <svg viewBox="0 -24 200 226" className={cn(mood === "listening" ? "animate-tilt" : "animate-bob", className)} aria-hidden>
      <defs>
        <radialGradient id={g("b")} cx="40%" cy="28%" r="80%">
          <stop offset="0%" stopColor={p.light} /><stop offset="55%" stopColor={p.mid} /><stop offset="100%" stopColor={p.dark} />
        </radialGradient>
        <linearGradient id={g("k")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.84 0.15 70)" /><stop offset="100%" stopColor={BEAK} />
        </linearGradient>
      </defs>

      {/* water */}
      <ellipse cx="100" cy="190" rx="80" ry="9" fill="var(--pond)" opacity="0.25" />
      <ellipse cx="100" cy="190" rx="50" ry="5" fill="var(--pond)" opacity="0.35" />

      {/* feet + body */}
      <ellipse cx="78" cy="184" rx="14" ry="6" fill={BEAK} /><ellipse cx="122" cy="184" rx="14" ry="6" fill={BEAK} />
      <ellipse cx="100" cy="146" rx="64" ry="42" fill={`url(#${g("b")})`} />
      <ellipse cx="100" cy="158" rx="36" ry="22" fill={p.light} opacity="0.55" />
      <g className={mood === "talking" ? "animate-flap-l" : undefined}><ellipse cx="42" cy="146" rx="14" ry="24" transform="rotate(25 42 146)" fill={p.dark} opacity="0.9" /></g>
      <g className={mood === "talking" ? "animate-flap-r" : undefined}><ellipse cx="158" cy="146" rx="14" ry="24" transform="rotate(-25 158 146)" fill={p.dark} opacity="0.9" /></g>

      <Neck id={l.neck} />

      {/* head (nudged right so Sam sits off-center like a real duckling) */}
      <g transform="translate(12 0)">
      <circle cx="100" cy="78" r="54" fill={`url(#${g("b")})`} />
      <ellipse cx="80" cy="50" rx="16" ry="9" fill="white" opacity="0.4" transform="rotate(-20 80 50)" />

      {/* cheeks */}
      <ellipse cx="58" cy="98" rx="11" ry="7" fill="oklch(0.75 0.15 15)" opacity="0.45" />
      <ellipse cx="142" cy="98" rx="11" ry="7" fill="oklch(0.75 0.15 15)" opacity="0.45" />

      {/* eyes */}
      {mood === "thinking" ? (
        <g stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M66 80 q10 -10 20 0" /><path d="M114 80 q10 -10 20 0" />
        </g>
      ) : (
        <g className="animate-blink">
          {[76, 124].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="80" rx="11" ry={eyeRy} fill={INK} />
              <circle cx={x + 4} cy="74" r="4.5" fill="white" />
              <circle cx={x - 3} cy="86" r="2" fill="white" opacity="0.75" />
            </g>
          ))}
        </g>
      )}

      {/* beak */}
      <g className={mood === "talking" ? "animate-quack" : undefined}>
        <ellipse cx="100" cy="110" rx="14" ry="6" fill={BEAK_D} />
      </g>
      <path d="M80 102 Q100 88 120 102 Q100 112 80 102 Z" fill={`url(#${g("k")})`} />
      <ellipse cx="93" cy="98" rx="5" ry="2" fill="white" opacity="0.45" />

      <Face id={l.face} />
      <Head id={l.head} />
      </g>
    </svg>
  );
}

function Face({ id }: { id: string | null }) {
  if (id === "glasses") return (
    <g fill="white" fillOpacity="0.12" stroke={INK} strokeWidth="4">
      <circle cx="76" cy="80" r="18" /><circle cx="124" cy="80" r="18" /><path d="M94 78 q6 -4 12 0" fill="none" />
    </g>
  );
  if (id === "shades") return (
    <g>
      <path d="M52 70 H96 Q96 96 74 96 Q52 96 52 70 Z" fill={INK} /><path d="M104 70 H148 Q148 96 126 96 Q104 96 104 70 Z" fill={INK} />
      <path d="M94 72 H106" stroke={INK} strokeWidth="5" />
      <path d="M60 76 l10 0" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.7" /><path d="M112 76 l10 0" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </g>
  );
  return null;
}

function Neck({ id }: { id: string | null }) {
  if (id === "scarf") return (
    <g>
      <path d="M54 120 Q100 142 146 120 L148 134 Q100 158 52 134 Z" fill="oklch(0.62 0.2 25)" />
      <path d="M122 134 L134 170 L118 172 L110 138 Z" fill="oklch(0.56 0.2 25)" />
      <path d="M62 128 Q100 146 138 128" stroke="white" strokeWidth="3" strokeDasharray="6 6" fill="none" opacity="0.5" />
    </g>
  );
  if (id === "bowtie") return (
    <g fill="oklch(0.55 0.2 300)">
      <path d="M100 136 L78 124 L78 148 Z" /><path d="M100 136 L122 124 L122 148 Z" /><circle cx="100" cy="136" r="6" fill="oklch(0.45 0.18 300)" />
    </g>
  );
  if (id === "medal") return (
    <g>
      <path d="M78 126 L96 152 M122 126 L104 152" stroke="oklch(0.55 0.18 255)" strokeWidth="8" strokeLinecap="round" />
      <circle cx="100" cy="160" r="13" fill="oklch(0.84 0.16 85)" stroke="oklch(0.66 0.15 70)" strokeWidth="3" />
      <path d="M100 152 l2.6 5.4 5.9 .8 -4.3 4.1 1 5.9 -5.2 -2.8 -5.2 2.8 1 -5.9 -4.3 -4.1 5.9 -.8 Z" fill="oklch(0.66 0.15 70)" />
    </g>
  );
  return null;
}

function Head({ id }: { id: string | null }) {
  switch (id) {
    case "beanie": return (
      <g>
        <path d="M50 54 Q52 4 100 4 Q148 4 150 54 Z" fill="oklch(0.6 0.16 200)" />
        <rect x="44" y="46" width="112" height="18" rx="9" fill="oklch(0.5 0.14 205)" />
        <circle cx="100" cy="0" r="11" fill="oklch(0.95 0.02 90)" />
      </g>
    );
    case "headphones": return (
      <g>
        <path d="M44 80 Q44 18 100 18 Q156 18 156 80" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <rect x="32" y="66" width="22" height="36" rx="10" fill="oklch(0.65 0.2 25)" /><rect x="146" y="66" width="22" height="36" rx="10" fill="oklch(0.65 0.2 25)" />
      </g>
    );
    case "gradcap": return (
      <g>
        <path d="M64 34 L64 52 Q100 66 136 52 L136 34 Z" fill={INK} />
        <path d="M100 6 L168 30 L100 54 L32 30 Z" fill="oklch(0.3 0.04 260)" />
        <path d="M100 30 L156 36 L156 60" stroke="oklch(0.84 0.16 85)" strokeWidth="3" fill="none" />
        <circle cx="156" cy="64" r="5" fill="oklch(0.84 0.16 85)" /><circle cx="100" cy="30" r="4" fill="oklch(0.84 0.16 85)" />
      </g>
    );
    case "wizard": return (
      <g>
        <path d="M54 40 Q90 -6 112 -22 Q118 6 146 40 Z" fill="oklch(0.42 0.17 285)" />
        <ellipse cx="100" cy="40" rx="58" ry="10" fill="oklch(0.36 0.15 285)" />
        <path d="M98 10 l2 5 5 .5 -4 3.5 1.2 5 -4.2 -2.7 -4.2 2.7 1.2 -5 -4 -3.5 5 -.5 Z" fill="oklch(0.88 0.15 90)" />
        <circle cx="122" cy="26" r="2.5" fill="oklch(0.88 0.15 90)" /><circle cx="80" cy="28" r="2" fill="oklch(0.88 0.15 90)" />
      </g>
    );
    case "crown": return (
      <g>
        <path d="M62 42 L66 8 L84 28 L100 2 L116 28 L134 8 L138 42 Z" fill="oklch(0.84 0.16 85)" stroke="oklch(0.66 0.15 70)" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="100" cy="30" r="5" fill="oklch(0.6 0.22 20)" /><circle cx="80" cy="34" r="3.5" fill="oklch(0.6 0.16 250)" /><circle cx="120" cy="34" r="3.5" fill="oklch(0.6 0.16 250)" />
      </g>
    );
    default: return null;
  }
}

export function DuckMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" fill="var(--secondary)" />
      <ellipse cx="32" cy="46" rx="20" ry="12" fill="oklch(0.86 0.17 92)" />
      <circle cx="32" cy="28" r="16" fill="oklch(0.88 0.17 92)" />
      <ellipse cx="26" cy="27" rx="3" ry="3.6" fill={INK} /><ellipse cx="38" cy="27" rx="3" ry="3.6" fill={INK} />
      <circle cx="27.2" cy="25.6" r="1.2" fill="white" /><circle cx="39.2" cy="25.6" r="1.2" fill="white" />
      <path d="M26 35 Q32 30 38 35 Q32 39 26 35 Z" fill={BEAK} />
    </svg>
  );
}
