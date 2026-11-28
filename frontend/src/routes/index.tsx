import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Play, ArrowRight, Mic, MessageCircleQuestion, Target, Radio, Quote, Check, Brain, Accessibility, Sparkles } from "lucide-react";
import { Duck, DuckMark } from "@/components/app/Duck";
import { startGuest, useUser } from "@/lib/auth";
import { useState } from "react";
import { Reveal, CountUp } from "@/components/app/Reveal";
import { Waves } from "@/components/app/Waves";
import { items } from "@/lib/duck";

const outfits = [
  { head: null, face: null, neck: null, color: "classic", label: "Fresh duckling" },
  { head: "beanie", face: "glasses", neck: "scarf", color: "classic", label: "Level 2 · Study mode" },
  { head: "headphones", face: "shades", neck: null, color: "sky", label: "Level 5 · Too cool" },
  { head: "gradcap", face: "glasses", neck: "bowtie", color: "lilac", label: "Level 6 · Graduate" },
  { head: "crown", face: null, neck: "medal", color: "gold", label: "Level 10 · Royalty" },
] as const;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quackback — Teach the duck. Ace the exam." },
      { name: "description", content: "Explain any topic out loud to Sam, a curious AI duck who asks the hard questions, then get your preparedness score." },
      { property: "og:title", content: "Quackback — Teach the duck. Ace the exam." },
      { property: "og:description", content: "Explain any topic out loud to Sam, a curious AI duck who asks the hard questions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const steps = [
  { icon: Mic, title: "Teach out loud", body: "Pick a topic and start talking, through VoiceOS or right in your browser. Sam only learns what you actually say." },
  { icon: MessageCircleQuestion, title: "Survive the questions", body: "Sam asks why, wants examples, and slips in wrong ideas to see if you catch them. Then the quiz begins." },
  { icon: Target, title: "Get your score", body: "A preparedness score with your own words quoted where things went wrong, and a quick fix for each gap." },
];

const demo = [
  { who: "sam", text: "Okay, so what IS photosynthesis?" },
  { who: "you", text: "It's how plants turn sunlight, water and CO₂ into sugar." },
  { who: "sam", text: "Wait, how does the plant catch the sunlight? Does it have eyes? 👀" },
  { who: "you", text: "No, chlorophyll in the leaves absorbs the light energy." },
  { who: "sam", text: "Ohh. So the sugar gets made right then, while the light is on?" },
] as const;

function Landing() {
  const user = useUser();
  const navigate = useNavigate();
  const signedIn = Boolean(user);
  const primaryCta = signedIn ? { to: "/app" as const, label: "Open Quackback" } : { to: "/signup" as const, label: "Learn" };
  const tryDemo = () => { startGuest(); navigate({ to: "/app" }); };
  const [outfit, setOutfit] = useState(1);
  const o = outfits[outfit] ?? outfits[0];

  return (
    <div data-theme="water" className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/75 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-3.5">
          <Link to="/" className="flex items-center gap-2.5">
            <DuckMark className="size-9" /><span className="font-display text-xl font-extrabold">Quackback</span>
          </Link>
          <nav className="ml-auto hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#how" className="hover:text-foreground">How it works</a>
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#closet" className="hover:text-foreground">Customize</a>
            <a href="#why" className="hover:text-foreground">Why it works</a>
          </nav>
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            {signedIn ? (
              <Link to="/app" className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Open app</Link>
            ) : (
              <>
                <Link to="/login" className="rounded-xl px-4 py-2 text-sm font-medium hover:bg-secondary">Log in</Link>
                <Link to="/signup" className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition hover:brightness-105">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="water-sky relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {Array.from({ length: 14 }).map((_, i) => (
              <span key={i} className="absolute bottom-0 rounded-full border border-pond/40 bg-pond/10 animate-drift"
                style={{ left: `${(i * 37) % 100}%`, width: 8 + (i % 4) * 6, height: 8 + (i % 4) * 6, animationDelay: `${(i * 0.9) % 7}s`, animationDuration: `${6 + (i % 5)}s` }} />
            ))}
          </div>
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-16 pb-20 md:pt-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="animate-rise">
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground">
                <Radio className="size-3.5 text-accent" /> Voice-first, powered by VoiceOS
              </p>
              <h1 className="mt-6 text-5xl font-extrabold leading-[0.95] sm:text-6xl lg:text-7xl">
                Teach the duck.<br /><span className="text-shimmer">Ace the exam.</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg text-muted-foreground">
                Most study apps explain things <em>to</em> you. Quackback flips it. You explain the topic out loud to Sam, a curious duck who asks the hard questions, and find out how ready you really are.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to={primaryCta.to} className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3.5 font-bold text-primary-foreground shadow-glow transition hover:brightness-105">
                  {primaryCta.label} <ArrowRight className="size-4" />
                </Link>
                {!signedIn && (
                  <button onClick={tryDemo} className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card/60 px-6 py-3.5 font-medium hover:bg-secondary">
                    <Play className="size-4 fill-current" /> Try the demo
                  </button>
                )}
              </div>
              {!signedIn && <p className="mt-3 text-sm text-muted-foreground">No account needed for the demo.</p>}
            </div>

            <div className="relative">
              <div className="relative mx-auto max-w-md rounded-[2rem] border border-border bg-card/90 p-5 shadow-2xl backdrop-blur">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2"><DuckMark className="size-8" /><div><p className="text-sm font-bold">Sam</p><p className="text-xs text-muted-foreground">Learning: Photosynthesis</p></div></div>
                  <span className="flex items-center gap-1.5 rounded-full bg-covered/15 px-2.5 py-1 text-xs font-medium text-covered"><span className="size-1.5 rounded-full bg-covered" /> Listening</span>
                </div>
                <ol className="mt-4 space-y-2.5">
                  {demo.map((m, i) => (
                    <li key={i} className={`flex animate-rise ${m.who === "you" ? "justify-end" : ""}`} style={{ animationDelay: `${300 + i * 350}ms` }}>
                      <p className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${m.who === "you" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-secondary"}`}>{m.text}</p>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 flex h-8 items-end justify-center gap-1" aria-hidden>
                  {Array.from({ length: 22 }).map((_, i) => <span key={i} className="h-full w-1.5 rounded-full bg-primary/80 animate-bar" style={{ animationDelay: `${(i % 7) * 0.1}s` }} />)}
                </div>
              </div>
              <div className="absolute -bottom-12 -left-4 hidden w-40 animate-float sm:block lg:-left-16"><Duck mood="talking" look={{ head: "gradcap", face: "glasses", neck: null, color: "classic" }} /></div>
              <span className="absolute -top-4 right-2 animate-float rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground shadow-lg" style={{ animationDelay: "1.2s" }}>+72 XP</span>
            </div>
          </div>
          <Waves className="-mt-16 md:-mt-24" />
        </section>

        {/* How */}
        <section id="how" className="scroll-mt-20 mx-auto max-w-6xl px-5 py-24">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-accent">How it works</p>
          <h2 className="mt-3 max-w-2xl text-4xl font-extrabold md:text-5xl">Three steps from “I think I get it” to “I know it.”</h2>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 120}><div className="group relative h-full rounded-3xl border border-border bg-card p-7 transition hover:-translate-y-1 hover:border-primary/40">
                <span className="font-display text-6xl font-extrabold text-muted">0{i + 1}</span>
                <span className="mt-2 grid size-11 place-items-center rounded-2xl bg-accent/15 text-accent transition group-hover:scale-110 group-hover:rotate-6"><s.icon className="size-5" /></span>
                <h3 className="mt-4 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-muted-foreground">{s.body}</p>
              </div></Reveal>
            ))}
          </div>
        </section>

        {/* Features */}
        <Waves fill="var(--water-mid)" />
        <section id="features" className="scroll-mt-20 water-deep">
          <div className="mx-auto grid max-w-6xl gap-5 px-5 py-24 lg:grid-cols-2">
            <Reveal className="lg:row-span-2"><div className="h-full rounded-3xl border border-border bg-card p-8">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-accent">The report</p>
              <h3 className="mt-3 text-3xl font-extrabold">See exactly where you slipped.</h3>
              <p className="mt-3 text-muted-foreground">Not just a number. Sam quotes your own words where the gap showed up and gives you the fix.</p>
              <div className="mt-8 rounded-2xl bg-background p-5">
                <div className="flex items-center gap-5">
                  <div className="relative grid size-24 shrink-0 place-items-center rounded-full" style={{ background: "conic-gradient(var(--primary) 72%, var(--muted) 0)" }}>
                    <span className="grid size-[76px] place-items-center rounded-full bg-background font-display text-3xl font-extrabold"><CountUp to={72} /></span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-2.5">
                    {[["Accuracy", 80, "bg-covered"], ["Completeness", 60, "bg-shaky"], ["Handling questions", 70, "bg-shaky"]].map(([l, v, c]) => (
                      <div key={l as string}>
                        <div className="flex justify-between text-xs text-muted-foreground"><span>{l}</span><span>{v}</span></div>
                        <div className="mt-1 h-1.5 rounded-full bg-muted"><div className={`h-full rounded-full ${c}`} style={{ width: `${v}%` }} /></div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-5 rounded-xl border border-border p-4">
                  <p className="flex gap-2 text-sm italic"><Quote className="size-4 shrink-0 text-missed" />“it just happens in the leaves”</p>
                  <p className="mt-2 text-xs text-muted-foreground">Didn't explain the role of chlorophyll.</p>
                </div>
              </div>
            </div></Reveal>
            <Reveal delay={120}><div className="h-full rounded-3xl border border-border bg-card p-8">
              <Radio className="size-6 text-accent" />
              <h3 className="mt-4 text-2xl font-extrabold">Hands-free with VoiceOS</h3>
              <p className="mt-2 text-muted-foreground">Say “start teaching photosynthesis” from anywhere on your computer. Your session shows up live in the web app.</p>
            </div></Reveal>
            <Reveal delay={240}><div className="h-full rounded-3xl border border-border bg-card p-8">
              <Sparkles className="size-6 text-primary" />
              <h3 className="mt-4 text-2xl font-extrabold">A student who pushes back</h3>
              <p className="mt-2 text-muted-foreground">Sam asks for examples, repeats your vague parts back to you, and sometimes gets it wrong on purpose. Catch it, and you've got it.</p>
            </div></Reveal>
          </div>
        </section>
        <Waves fill="var(--water-deep)" flip />

        {/* Closet */}
        <section id="closet" className="scroll-mt-20 mx-auto max-w-6xl px-5 pt-24">
          <div className="grid items-center gap-10 rounded-[2.5rem] border border-border bg-card p-8 md:p-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Reveal>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-accent">Level up Sam</p>
              <h2 className="mt-3 text-4xl font-extrabold md:text-5xl">Teach better. Dress fancier.</h2>
              <p className="mt-4 text-lg text-muted-foreground">Every score turns into XP. Climb levels to unlock {items.length} accessories, new feather colors and app themes, then make Sam entirely yours.</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {outfits.map((x, i) => (
                  <button key={x.label} onClick={() => setOutfit(i)} aria-pressed={outfit === i}
                    className={`rounded-full border px-3.5 py-1.5 text-sm transition ${outfit === i ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary/60 text-muted-foreground hover:text-foreground"}`}>
                    {x.label.split(" · ").pop()}
                  </button>
                ))}
              </div>
            </Reveal>
            <Reveal delay={150} className="pond-glow grid place-items-center rounded-[2rem] py-6">
              <Duck key={outfit} mood="idle" look={o} className="w-60 animate-pop" />
              <p className="mt-2 font-mono text-xs uppercase tracking-widest text-muted-foreground">{o.label}</p>
            </Reveal>
          </div>
        </section>

        {/* Why */}
        <section id="why" className="scroll-mt-20 mx-auto max-w-6xl px-5 py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Reveal>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-accent">Why it works</p>
              <h2 className="mt-3 text-4xl font-extrabold md:text-5xl">Explaining is the fastest way to find what you don't know.</h2>
              <p className="mt-4 text-lg text-muted-foreground">Programmers have a trick called <strong className="text-foreground">rubber duck debugging</strong>: when code won't work, explain it line by line to a rubber duck, and somewhere along the way you spot the mistake yourself. Quackback brings that to studying. Explain the topic to Sam, and the gaps in your understanding show up on their own.</p>
              <p className="mt-3 text-muted-foreground">It's the Feynman technique too: if you can't explain it simply, you don't understand it yet. Except this duck talks back.</p>
            </Reveal>
            <div className="space-y-4">
              {[
                { icon: Brain, t: "Active recall, not rereading", b: "Pulling ideas out of your head beats highlighting them." },
                { icon: Check, t: "Judgment-free practice", b: "Great for oral exams, shy students, or 2am cramming." },
                { icon: Accessibility, t: "Built for talkers", b: "Ideal for auditory learners and anyone who'd rather speak than type." },
              ].map((x, i) => (
                <Reveal key={x.t} delay={i * 120}><div className="flex gap-4 rounded-3xl border border-border bg-card p-5 transition hover:translate-x-1 hover:border-primary/40">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary"><x.icon className="size-5" /></span>
                  <div><p className="font-bold">{x.t}</p><p className="text-sm text-muted-foreground">{x.b}</p></div>
                </div></Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-5 pb-24">
          <div className="pond-glow relative overflow-hidden rounded-[2.5rem] border border-border bg-card px-8 py-16 text-center">
            <Duck mood="talking" look={{ head: "crown", face: null, neck: "medal", color: "classic" }} className="mx-auto w-36" />
            <h2 className="mx-auto mt-6 max-w-2xl text-4xl font-extrabold md:text-5xl">Sam is ready to learn. Are you ready to teach?</h2>
            <Link to={primaryCta.to} className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-primary px-7 py-4 font-bold text-primary-foreground shadow-glow transition hover:brightness-105">
              {primaryCta.label} <ArrowRight className="size-4" />
            </Link>
            {!signedIn && (
              <div className="mt-4">
                <button onClick={tryDemo} className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">or try the demo without an account</button>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer data-theme="pond" className="mt-0 text-foreground" style={{ background: "oklch(0.32 0.09 240)" }}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground">
          <div className="flex items-center gap-2"><DuckMark className="size-6" /> Quackback</div>
          <p>Built for TerminalHacks26 · Powered by VoiceOS · <Link to="/privacy" className="underline-offset-4 hover:underline">Privacy</Link></p>
        </div>
      </footer>
    </div>
  );
}
