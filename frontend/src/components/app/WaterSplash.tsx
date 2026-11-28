import { useEffect, useRef } from "react";

/**
 * One-shot water surge with foamy waves, a crown splash, and flying droplets.
 * Plays when Sam says "Let's test the waters!" at the start of the quiz.
 */
export function WaterSplash({ onDone }: { onDone?: () => void }) {
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);
  useEffect(() => {
    const t = setTimeout(() => done.current?.(), 3400);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="quiz-splash pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden>
      <div className="quiz-splash-surge">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="block h-full w-full">
          <path className="quiz-splash-back" d="M0 100 C170 -10 350 175 530 70 S850 0 1040 85 S1280 -10 1440 70 L1440 320 L0 320 Z" />
          <path className="quiz-splash-front" d="M0 150 C180 30 330 205 520 120 S840 65 1040 135 S1270 45 1440 125 L1440 320 L0 320 Z" />
          <path className="quiz-splash-foam" d="M0 150 C180 30 330 205 520 120 S840 65 1040 135 S1270 45 1440 125" />
        </svg>
      </div>
      <svg className="quiz-splash-crown" viewBox="0 0 800 400" fill="none">
        <path className="quiz-splash-jet" d="M360 345 C275 315 290 205 155 150 C250 265 180 315 330 360 M440 345 C525 315 510 205 645 150 C550 265 620 315 470 360" />
        <path className="quiz-splash-foam" d="M350 345 Q295 305 270 245 M450 345 Q505 305 530 245" />
        <g className="quiz-splash-droplets quiz-splash-droplets-left">
          <ellipse cx="130" cy="125" rx="13" ry="22" transform="rotate(-35 130 125)" />
          <ellipse cx="220" cy="85" rx="10" ry="17" transform="rotate(-20 220 85)" />
          <circle cx="80" cy="230" r="9" />
          <circle cx="300" cy="160" r="7" />
        </g>
        <g className="quiz-splash-droplets quiz-splash-droplets-right">
          <ellipse cx="670" cy="125" rx="13" ry="22" transform="rotate(35 670 125)" />
          <ellipse cx="580" cy="85" rx="10" ry="17" transform="rotate(20 580 85)" />
          <circle cx="720" cy="230" r="9" />
          <circle cx="500" cy="160" r="7" />
        </g>
      </svg>
      <div className="quiz-splash-rings">
        <span /><span /><span />
      </div>
    </div>
  );
}
