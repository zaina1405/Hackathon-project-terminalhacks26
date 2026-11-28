import { useNameCopy } from "@/lib/companion-name";
import { Heart, Sparkles } from "lucide-react";
import { useAnimeUnlocked } from "@/lib/easter-egg";
import { setSettings, useSettings } from "@/lib/settings";
import { Switch } from "@/components/ui/switch";

export function SecretMascotSettings() {
  const nameCopy = useNameCopy();
  const unlocked = useAnimeUnlocked(), settings = useSettings();
  if (!unlocked) return null;
  return (
    <section className="my-5 border-y border-primary/30 py-4">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor="secret-mascot" className="min-w-0"><span className="flex items-center gap-2 font-bold text-primary"><Sparkles className="size-4" />Secret study companion</span><span className="mt-1 block text-sm text-muted-foreground">{settings.mascot === "anime" ? "Anime girl" : nameCopy("Sam the duck")}</span></label>
        <Switch id="secret-mascot" checked={settings.mascot === "anime"} onCheckedChange={(on) => setSettings({ mascot: on ? "anime" : "duck" })} aria-label="Anime girl mascot" />
      </div>
      <div className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-4">
        <label htmlFor="secret-website" className="min-w-0"><span className="flex items-center gap-2 font-semibold text-primary"><Heart className="size-4 shrink-0" />Anime girlify website</span></label>
        <Switch id="secret-website" className="shrink-0" checked={settings.kawaiiWebsite} onCheckedChange={(on) => setSettings({ kawaiiWebsite: on })} aria-label="Anime girlify website" />
      </div>
    </section>
  );
}