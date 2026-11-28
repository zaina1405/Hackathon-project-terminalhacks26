import { cn } from "@/lib/utils";

/** Two layered, drifting waves. `fill` is the color of what comes below. */
export function Waves({ className, fill = "var(--background)", flip = false }: { className?: string; fill?: string; flip?: boolean }) {
  const d = "M0 40 C 150 80 350 0 600 40 C 850 80 1050 0 1200 40 L1200 120 L0 120 Z";
  return (
    <div className={cn("pointer-events-none relative h-16 w-full overflow-hidden md:h-24", flip && "rotate-180", className)} aria-hidden>
      <svg className="absolute bottom-0 left-0 h-full w-[200%] animate-wave-slow opacity-50" viewBox="0 0 2400 120" preserveAspectRatio="none">
        <path d={d} fill={fill} /><path d={d} fill={fill} transform="translate(1200 0)" />
      </svg>
      <svg className="absolute bottom-0 left-0 h-[80%] w-[200%] animate-wave" viewBox="0 0 2400 120" preserveAspectRatio="none">
        <path d={d} fill={fill} /><path d={d} fill={fill} transform="translate(1200 0)" />
      </svg>
    </div>
  );
}
