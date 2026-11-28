import { useEffect, useState } from "react";
import { MonitorPlay, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setSettings, useSettings } from "@/lib/settings";
import { PresentationDemo } from "./PresentationDemo";

/** ?present=1 / ?present=0 switch presentation mode; it marks <html> and offers the offline auto-play demo. */
export function PresentationLayer() {
  const { presentationMode } = useSettings();
  const [open, setOpen] = useState(false);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("present");
    if (p === "1") setSettings({ presentationMode: true });
    if (p === "0") setSettings({ presentationMode: false });
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  useEffect(() => { document.documentElement.dataset["present"] = String(presentationMode); }, [presentationMode]);
  return <>
    {offline && !presentationMode && <div role="status" className="fixed inset-x-0 top-0 z-[55] flex items-center justify-center gap-2 bg-secondary px-4 py-2 text-sm text-secondary-foreground"><WifiOff className="size-4" />You're offline. Typing and the demo still work; saving to the study service will resume when you reconnect.</div>}
    {presentationMode && !open && <Button size="lg" className="fixed bottom-5 right-5 z-[55] shadow-lg" onClick={() => setOpen(true)}><MonitorPlay /> Auto-play demo</Button>}
    {open && <PresentationDemo onClose={() => setOpen(false)} />}
  </>;
}
