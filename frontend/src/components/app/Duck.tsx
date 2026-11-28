import { useId } from "react";
import { cn } from "@/lib/utils";
import { palettes, useLook, type Look } from "@/lib/duck";
import { useSettings } from "@/lib/settings";
import { AnimeMascot } from "./AnimeMascot";
import { FaceAccessory, HeadAccessory, NeckAccessory } from "./MascotAccessories";

export type DuckMood = "idle" | "listening" | "thinking" | "talking" | "confused" | "understood";

const INK = "var(--duck-ink)";
const BEAK = "var(--duck-beak)", BEAK_D = "var(--duck-beak-shadow)";
const HIGHLIGHT = "var(--duck-highlight)";

/**
 * Sam: a round, front-facing duckling with a wide bill, folded wings and webbed feet.
 * Wears whatever is picked in the closet unless `look` is passed.
 * Head stays anchored at cx100 / cy78 / r54 so hats, glasses and neckwear still fit.
 */
export function Duck({ mood = "idle", className, look, previewMascot = false }: { mood?: DuckMood; className?: string; look?: Partial<Look>; previewMascot?: boolean }) {
  const saved = useLook();
  const settings = useSettings();
  const l = { ...saved, ...look };
  const p = palettes.find((x) => x.id === l.color) ?? palettes[0];
  const id = useId().replace(/:/g, "");
  const g = (n: string) => `${id}-${n}`;
  const eyeRy = mood === "listening" ? 12 : 10.5;
  if ((!look || previewMascot) && settings.mascot === "anime") return <AnimeMascot mood={mood} look={l} {...(className ? { className } : {})} />;
  if (!p) return null;

  return (
    <svg viewBox="0 -28 200 234" data-mascot="duck" data-mood={mood} className={cn(mood === "listening" || mood === "confused" ? "animate-tilt" : mood === "understood" ? "animate-pop" : "animate-bob", className)} aria-hidden>
      <defs>
        <radialGradient id={g("h")} cx="35%" cy="24%" r="82%">
          <stop offset="0%" stopColor={p.light} /><stop offset="65%" stopColor={p.mid} /><stop offset="100%" stopColor={p.dark} />
        </radialGradient>
        <radialGradient id={g("b")} cx="36%" cy="20%" r="92%">
          <stop offset="0%" stopColor={p.light} /><stop offset="62%" stopColor={p.mid} /><stop offset="100%" stopColor={p.dark} />
        </radialGradient>
        <linearGradient id={g("k")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--duck-beak-light)" /><stop offset="100%" stopColor={BEAK} />
        </linearGradient>
      </defs>

      {/* water */}
      <ellipse cx="100" cy="195" rx="76" ry="8" fill="var(--pond)" opacity="0.14" />
      <ellipse cx="100" cy="195" rx="51" ry="4.5" fill="var(--pond)" opacity="0.2" />

      {/* webbed feet */}
      <path d="M84 176 C72 176 58 181 51 188 Q46 194 55 194 Q59 201 67 195 Q75 201 82 194 Q89 194 90 187 Z" fill={`url(#${g("k")})`} />
      <path d="M116 176 C128 176 142 181 149 188 Q154 194 145 194 Q141 201 133 195 Q125 201 118 194 Q111 194 110 187 Z" fill={`url(#${g("k")})`} />
      <path d="M67 184 l0 9 M78 182 l3 10 M133 184 l0 9 M122 182 l-3 10" stroke={BEAK_D} strokeWidth="1.5" opacity="0.3" strokeLinecap="round" />

      {/* A seamless, soft pear silhouette with a luminous belly. */}
      <path d="M100 110 C138 110 158 131 161 154 C165 177 142 192 100 192 C58 192 35 177 39 154 C42 131 62 110 100 110 Z" fill={`url(#${g("b")})`} />
      <ellipse cx="100" cy="164" rx="42" ry="24" fill={p.light} opacity="0.38" />
      <path d="M70 145 Q79 132 88 133" stroke={HIGHLIGHT} strokeWidth="5" fill="none" opacity="0.18" strokeLinecap="round" />

      {/* Tucked wings follow the body instead of jutting out. */}
      <g className={mood === "talking" || mood === "thinking" ? "animate-flap-l" : undefined}>
        <path d="M55 128 C41 137 35 153 40 166 C44 177 55 181 64 175 C54 170 51 163 53 152 C54 143 60 136 55 128 Z" fill={p.dark} opacity="0.85" />
        <path d="M45 149 Q43 164 55 169" stroke={p.light} strokeWidth="3" fill="none" opacity="0.6" strokeLinecap="round" />
      </g>
      <g className={mood === "talking" ? "animate-flap-r" : undefined}>
        <path d="M145 128 C159 137 165 153 160 166 C156 177 145 181 136 175 C146 170 149 163 147 152 C146 143 140 136 145 128 Z" fill={p.dark} opacity="0.85" />
        <path d="M155 149 Q157 164 145 169" stroke={p.light} strokeWidth="3" fill="none" opacity="0.6" strokeLinecap="round" />
      </g>

      <NeckAccessory id={l.neck} />

      {/* head */}
      <circle cx="100" cy="78" r="54" fill={`url(#${g("h")})`} />
      <path d="M90 28 Q84 17 92 15 Q98 17 99 25 Q99 14 106 17 Q111 21 107 27" fill={p.mid} />
      <ellipse cx="78" cy="43" rx="15" ry="8" fill={HIGHLIGHT} opacity="0.22" transform="rotate(-25 78 43)" />
      <ellipse cx="65" cy="56" rx="4" ry="5.5" fill={HIGHLIGHT} opacity="0.16" transform="rotate(25 65 56)" />

      {/* cheeks */}
      <ellipse cx="63" cy="101" rx="9" ry="5.5" fill="var(--duck-blush)" opacity="0.3" />
      <ellipse cx="137" cy="101" rx="9" ry="5.5" fill="var(--duck-blush)" opacity="0.3" />

      {/* eyes */}
      {mood === "thinking" || mood === "understood" ? (
        <g stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M66 82 q10 -10 20 0" /><path d="M114 82 q10 -10 20 0" />
        </g>
      ) : (
        <g className="animate-blink">
          {[76, 124].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="82" rx="9" ry={eyeRy} fill={INK} />
              <circle cx={x - 2.5} cy="78" r="3.2" fill={HIGHLIGHT} />
              <circle cx={x + 3} cy="86" r="1.5" fill={HIGHLIGHT} opacity="0.7" />
            </g>
          ))}
        </g>
      )}

      {/* bill: one wide rounded bill, a lower mandible, nostrils, and a mouth that only opens while talking */}
      <ellipse cx="100" cy="123" rx="27" ry="4.5" fill={p.dark} opacity="0.18" />
      <path d="M75 112 Q100 108 125 112 Q122 125 100 125 Q78 125 75 112 Z" fill={BEAK_D} />
      {mood === "talking" ? (
        <g className="animate-quack">
          <ellipse cx="100" cy="120" rx="15" ry="6.5" fill={INK} />
          <ellipse cx="100" cy="123.5" rx="8" ry="2.5" fill="var(--duck-blush)" />
        </g>
      ) : <path d="M80 115 Q100 122 120 115" fill="none" stroke={BEAK_D} strokeWidth="2" strokeLinecap="round" />}
      <path d="M100 95 C117 95 130 101 131 108 C131 115 116 119 100 119 C84 119 69 115 69 108 C70 101 83 95 100 95 Z" fill={`url(#${g("k")})`} />
      <path d="M76 112 Q100 120 124 112" fill="none" stroke={BEAK_D} strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
      <ellipse cx="91" cy="102" rx="2.3" ry="1.5" fill={BEAK_D} opacity="0.6" />
      <ellipse cx="109" cy="102" rx="2.3" ry="1.5" fill={BEAK_D} opacity="0.6" />
      <path d="M81 102 Q88 98 96 99" stroke={HIGHLIGHT} strokeWidth="3" opacity="0.35" fill="none" strokeLinecap="round" />

      <FaceAccessory id={l.face} />
      <HeadAccessory id={l.head} />
    </svg>
  );
}

export function DuckMark({ className }: { className?: string }) {
  const gradient = `duck-mark-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs><radialGradient id={gradient} cx="32%" cy="20%" r="85%"><stop offset="0%" stopColor="var(--duck-classic-light)" /><stop offset="65%" stopColor="var(--duck-classic)" /><stop offset="100%" stopColor="var(--duck-classic-shadow)" /></radialGradient></defs>
      <rect width="64" height="64" rx="16" fill="var(--secondary)" />
      <ellipse cx="32" cy="46" rx="20" ry="12" fill={`url(#${gradient})`} />
      <ellipse cx="32" cy="48" rx="12" ry="7" fill="var(--duck-classic-light)" opacity="0.3" />
      <circle cx="32" cy="27" r="17" fill={`url(#${gradient})`} />
      <ellipse cx="25" cy="17" rx="4.5" ry="2.2" fill={HIGHLIGHT} opacity="0.3" transform="rotate(-24 25 17)" />
      <ellipse cx="25" cy="27" rx="2.8" ry="3.4" fill={INK} /><ellipse cx="39" cy="27" rx="2.8" ry="3.4" fill={INK} />
      <circle cx="24.2" cy="25.7" r="1" fill={HIGHLIGHT} /><circle cx="38.2" cy="25.7" r="1" fill={HIGHLIGHT} />
      <ellipse cx="20" cy="33" rx="3.2" ry="1.8" fill="var(--duck-blush)" opacity="0.3" />
      <ellipse cx="44" cy="33" rx="3.2" ry="1.8" fill="var(--duck-blush)" opacity="0.3" />
      <path d="M32 31 C38 31 42 33 42 36 C42 39 37 40 32 40 C27 40 22 39 22 36 C22 33 26 31 32 31 Z" fill={BEAK} />
      <path d="M25 36 Q32 39 39 36" stroke={BEAK_D} strokeWidth="1.2" fill="none" opacity="0.6" strokeLinecap="round" />
    </svg>
  );
}
