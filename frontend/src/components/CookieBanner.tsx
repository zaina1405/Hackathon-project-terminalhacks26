import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Cookie, X } from "lucide-react";
import { needsAnswer, onConsentChange, readChoice, saveChoices, type Purpose } from "@/lib/consent";
import { cn } from "@/lib/utils";

const OPEN_EVENT = "quackback:cookie-settings";
/** Opens the cookie settings panel from anywhere (the footer link). */
export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const PURPOSES: { id: Purpose; name: string; blurb: string }[] = [
  {
    id: "analytics",
    name: "Analytics",
    blurb: "Which pages you visit and which buttons you click, so we can see what to fix. Provided by Lovable.",
  },
];

function gpcOn() {
  return (navigator as unknown as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<"ask" | "settings">("ask");
  const [gpc, setGpc] = useState(false);
  const [on, setOn] = useState<Record<string, boolean>>({});
  const box = useRef<HTMLDivElement>(null);

  const sync = useCallback(() => {
    setGpc(gpcOn());
    setOn(Object.fromEntries(PURPOSES.map((p) => [p.id, readChoice(p.id) === "granted"])));
  }, []);

  useEffect(() => {
    let alive = true;
    sync();
    void needsAnswer(["analytics"]).then((needed) => {
      if (alive && needed) { setPanel("ask"); setOpen(true); }
    });
    const fromLink = () => { setPanel("settings"); setOpen(true); };
    window.addEventListener(OPEN_EVENT, fromLink);
    const stop = onConsentChange(sync);
    return () => {
      alive = false;
      window.removeEventListener(OPEN_EVENT, fromLink);
      stop();
    };
  }, [sync]);

  useEffect(() => {
    if (open) box.current?.focus();
  }, [open, panel]);

  if (!open) return null;

  const accept = () => { saveChoices({ analytics: "granted" }); setOpen(false); };
  const reject = () => { saveChoices({ analytics: "denied" }); setOpen(false); };
  const save = () => { saveChoices({ analytics: on["analytics"] ? "granted" : "denied" }); setOpen(false); };

  return (
    <div data-cookie-banner className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4">
      <div
        ref={box}
        tabIndex={-1}
        role="region"
        aria-label="Cookie settings"
        className="pointer-events-auto w-full max-w-lg rounded-lg border border-border bg-card p-5  outline-none animate-rise"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/15 text-primary"><Cookie className="size-4" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold">Your cookie choices</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {panel === "ask"
                ? "We count visits without identifying you. If you accept, we also measure clicks and other actions."
                : "Choose what we may record. Necessary always stays on."}
            </p>
          </div>
          <button onClick={() => setOpen(false)} aria-label="Close cookie settings"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>

        {panel === "ask" ? (
          <>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={accept} className="min-w-28 flex-1 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-105">
                Accept all
              </button>
              <button onClick={reject} className="min-w-28 flex-1 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary">
                Reject all
              </button>
              <button onClick={() => setPanel("settings")} className="min-w-28 flex-1 rounded-md bg-secondary px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary/70">
                Cookie settings
              </button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              <Link to="/cookies" className="underline underline-offset-4 hover:text-foreground">Cookie policy</Link>{" "}
              · <Link to="/privacy" className="underline underline-offset-4 hover:text-foreground">Privacy policy</Link>
            </p>
          </>
        ) : (
          <>
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-secondary/40 px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Necessary</p>
                  <p className="text-xs text-muted-foreground">Keeps every page you load coming from the same version of the site. Always on.</p>
                </div>
                <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-muted-foreground">Always on</span>
              </div>

              {PURPOSES.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 rounded-md border border-border px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.blurb}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(on[p.id])}
                    aria-label={`${p.name} tracking`}
                    disabled={gpc}
                    onClick={() => setOn((s) => ({ ...s, [p.id]: !s[p.id] }))}
                    className={cn(
                      "relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40",
                      on[p.id] ? "bg-primary" : "bg-input",
                    )}
                  >
                    <span className={cn("absolute top-0.5 size-5 rounded-full bg-card transition-all", on[p.id] ? "left-[22px]" : "left-0.5")} />
                  </button>
                </div>
              ))}
            </div>

            {gpc && (
              <p className="mt-3 text-xs text-muted-foreground">
                Your browser's privacy signal (Global Privacy Control) applies, so these choices are off and can't be turned on here.
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={save} className="min-w-28 flex-1 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-105">
                Save choices
              </button>
              <button onClick={accept} className="min-w-28 flex-1 rounded-md bg-secondary px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary/70">
                Accept all
              </button>
              <button onClick={reject} className="min-w-28 flex-1 rounded-md bg-secondary px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary/70">
                Reject all
              </button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              <Link to="/cookies" className="underline underline-offset-4 hover:text-foreground">Cookie policy</Link>{" "}
              · <Link to="/privacy" className="underline underline-offset-4 hover:text-foreground">Privacy policy</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
