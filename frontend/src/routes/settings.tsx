import { useNameCopy } from "@/lib/companion-name";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Lock, RotateCcw } from "lucide-react";
import { personalities, levels } from "@/lib/persona";
import { useSettings, setSettings, resetSettings, micLangs } from "@/lib/settings";
import { themes, isUnlocked, setLook, useLook, useUnlockAll } from "@/lib/duck";
import { useProgress } from "@/hooks/use-progress";
import { signOut, useUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/app/PageHeader";
import { ui, btn } from "@/lib/ui";
import { primeSound, playCue } from "@/lib/sound";
import { Button } from "@/components/ui/button";
import { ConnectionStatus } from "@/components/study/ConnectionStatus";
import { SecretMascotSettings } from "@/components/app/SecretMascotSettings";
import { CompanionNameField } from "@/components/app/CompanionNameField";
import { CompanionVoiceSettings } from "@/components/app/CompanionVoiceSettings";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — QuackBack" },
      { name: "description", content: "Choose your companion's personality, who you're teaching, voice and app look." },
      { property: "og:title", content: "Settings — QuackBack" },
      { property: "og:description", content: "Choose your companion's personality, who you're teaching, voice and app look." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function Section({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-6">
      <h2 className={ui.h2}>{title}</h2>
      <p className={ui.hint}>{desc}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}
function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span className="min-w-0"><span className="block font-medium">{label}</span><span className="block text-sm text-muted-foreground">{desc}</span></span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-secondary transition peer-checked:bg-primary peer-focus-visible:ring-3 peer-focus-visible:ring-ring after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-foreground after:transition peer-checked:after:translate-x-5 peer-checked:after:bg-primary-foreground" />
    </label>
  );
}
const choice = (on: boolean) => cn("rounded-md border px-3 py-2 text-left text-sm transition", on ? "border-primary bg-primary/15" : "border-border bg-secondary/40 hover:border-primary/40");

function SettingsPage() {
  const nameCopy = useNameCopy();
  const s = useSettings();
  const look = useLook();
  const prog = useProgress();
  const all = useUnlockAll();
  const user = useUser();
  const navigate = useNavigate();

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-8 md:px-10 md:py-12">
      <PageHeader label="Preferences" title="Settings" />
      <Section title="Connection" desc="Whether the study service is answering."><ConnectionStatus /></Section>
      <Section title="Companion name" desc=""><CompanionNameField /></Section>
      <SecretMascotSettings />

      <Section title={nameCopy("Sam's personality")} desc={nameCopy("How Sam acts while you teach.")}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {personalities.map((p) => (
            <button key={p.id} type="button" aria-pressed={s.personality === p.id} onClick={() => setSettings({ personality: p.id })} className={choice(s.personality === p.id)}>
              <span className="font-semibold">{p.emoji} {p.name}</span><span className="block text-xs text-muted-foreground">{p.blurb}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Who are you teaching?" desc={nameCopy("How much Sam already knows, and how simply you need to explain.")}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {levels.map((l) => (
            <button key={l.id} type="button" aria-pressed={s.level === l.id} onClick={() => setSettings({ level: l.id })} className={choice(s.level === l.id)}>
              <span className="font-semibold">{l.name}</span><span className="block text-xs text-muted-foreground">{l.blurb}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Voice & mic" desc={nameCopy("How Sam speaks and listens.")}>
        <Toggle label="Presentation mode" desc="Bigger text, fewer extras, and an Auto-play demo button that runs offline. Also on with ?present=1." checked={s.presentationMode} onChange={(v) => setSettings({ presentationMode: v })} />
        <Toggle label="Duck sounds & celebrations" desc="Optional quacks, quiz splashes and score chimes." checked={s.soundEffects} onChange={(v) => { setSettings({ soundEffects: v }); if (v) { primeSound(); playCue("quack"); } }} />
        <Button size="sm" variant="secondary" disabled={!s.soundEffects} onClick={() => { primeSound(); playCue("victory"); }}>Preview celebration</Button>
        <Toggle label={nameCopy("Sam talks out loud")} desc={nameCopy("Read Sam's replies aloud. You can still mute in a session.")} checked={s.voiceOn} onChange={(v) => setSettings({ voiceOn: v })} />
        <CompanionVoiceSettings />
        <label className="flex items-center justify-between gap-4 py-2">
          <span><span className="block font-medium">Language you speak</span><span className="block text-sm text-muted-foreground">Helps the mic understand you.</span></span>
          <select value={s.micLang} onChange={(e) => setSettings({ micLang: e.target.value })} className="shrink-0 rounded-md border border-input bg-background px-3 py-2 text-sm">
            {micLangs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <Toggle label="Space bar to talk" desc="Press space to start and stop the mic." checked={s.spaceToTalk} onChange={(v) => setSettings({ spaceToTalk: v })} />
      </Section>

      <Section title="Teaching screen" desc="What you see while teaching.">
        <Toggle label="Show transcript" desc="Open the transcript panel at the start of each session." checked={s.showTranscript} onChange={(v) => setSettings({ showTranscript: v })} />
      </Section>

      <Section title="App theme" desc="More themes unlock as you level up.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {themes.map((t) => {
            const open = isUnlocked(t, prog, all);
            return (
              <button key={t.id} type="button" disabled={!open} aria-pressed={look.theme === t.id} onClick={() => setLook({ theme: t.id })} className={cn(choice(look.theme === t.id), "disabled:opacity-50")}>
                <span className="flex h-8 items-center gap-1 rounded-lg px-2" style={{ background: t.bg }}>
                  <span className="size-4 rounded-full" style={{ background: t.swatch }} /><span className="size-4 rounded-full" style={{ background: t.card }} />
                </span>
                <span className="mt-1 flex items-center gap-1 font-semibold">{!open && <Lock className="size-3" />}{t.name}</span>
                <span className="block text-xs text-muted-foreground">{open ? t.blurb : `Level ${t.level}`}</span>
              </button>
            );
          })}
        </div>
        <p className={ui.hint}>Outfits and feather colors are in <Link to="/closet" className={ui.link}>{nameCopy("Sam")}'s closet</Link>.</p>
      </Section>

      <Section title="Account" desc={user?.guest ? "You're in the demo. Nothing is saved to an account." : "Signed in on this device."}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1"><p className="truncate font-medium">{user?.name}</p>{!user?.guest && <p className="truncate text-sm text-muted-foreground">{user?.email}</p>}</div>
          {user?.guest && <Link to="/signup" className={btn.primary}>Create an account</Link>}
          <button type="button" onClick={() => { signOut(); navigate({ to: "/" }); }} className={btn.secondary}>{user?.guest ? "Leave demo" : "Log out"}</button>
        </div>
      </Section>

      <button type="button" onClick={resetSettings} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <RotateCcw className="size-4" /> Reset settings to default
      </button>
    </main>
  );
}
