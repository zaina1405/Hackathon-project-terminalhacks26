import { useNameCopy } from "@/lib/companion-name";

/** Landing explainer for voice control. VoiceOS itself isn't connected yet, so it's labelled. */
export function VoiceOSSection() {
  const nameCopy = useNameCopy();
  const commands = [nameCopy("Hey VoiceOS, teach Sam photosynthesis"), "Quiz me", "Show my report"];
  return <section id="voiceos" aria-labelledby="voiceos-title" className="scroll-mt-6 border-b border-border">
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 md:grid-cols-2 md:px-8 md:py-16">
      <div>
        <p className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Works with VoiceOS <span className="rounded-full border border-border px-2 py-0.5 normal-case tracking-normal">Coming soon</span></p>
        <h2 id="voiceos-title" className="mt-5 max-w-md text-3xl font-semibold leading-tight md:text-4xl">Start a study session without touching your keyboard</h2>
        <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">Say what you want to study and teach out loud. Voice commands already work in the browser today; the VoiceOS connection is on its way.</p>
        <ul className="mt-6 space-y-3">{commands.map((c) => <li key={c} className="flex items-center gap-3"><span className="rounded-md border border-border bg-card px-3 py-2 text-sm font-medium">“{c}”</span></li>)}</ul>
      </div>
      <svg viewBox="0 0 360 240" role="img" aria-label="Illustration: a person speaks, sound waves travel to a laptop that opens a study session" className="w-full max-w-md justify-self-center text-foreground">
        <rect x="170" y="60" width="170" height="110" rx="10" fill="var(--card)" stroke="currentColor" strokeWidth="2" />
        <rect x="150" y="170" width="210" height="12" rx="6" fill="currentColor" opacity=".8" />
        <rect x="186" y="78" width="80" height="10" rx="5" fill="var(--primary)" />
        <rect x="186" y="98" width="130" height="8" rx="4" fill="currentColor" opacity=".25" />
        <rect x="186" y="114" width="110" height="8" rx="4" fill="currentColor" opacity=".25" />
        <rect x="186" y="136" width="56" height="18" rx="9" fill="var(--primary)" />
        <circle cx="62" cy="96" r="26" fill="var(--primary)" />
        <path d="M22 200c4-44 76-44 80 0" fill="var(--pond)" opacity=".85" />
        <g fill="none" stroke="var(--pond)" strokeWidth="3" strokeLinecap="round" className="voice-waves">
          <path d="M104 92q8 8 0 16" /><path d="M118 82q16 18 0 36" /><path d="M134 72q24 28 0 56" />
        </g>
      </svg>
    </div>
  </section>;
}
