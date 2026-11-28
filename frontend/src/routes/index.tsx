import { useNameCopy } from "@/lib/companion-name";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Mic, MessageCircleQuestion, Target, Paperclip, PencilLine, Volume2, Menu, X, Moon, Sun } from "lucide-react";
import { Duck, DuckMark } from "@/components/app/Duck";
import { startGuest, useUser } from "@/lib/auth";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { openCookieSettings } from "@/components/CookieBanner";
import studyPhoto from "@/assets/rubber-duck-study.jpg";
import notesPhoto from "@/assets/duck-biology-notes.jpg";
import nightNotesPhoto from "@/assets/duck-biology-notes-night.jpg";
import nightStudyPhoto from "@/assets/rubber-duck-study-night.jpg";
import { setLandingDark, useLandingDark } from "@/lib/landing-theme";
import { TeachingLoop } from "@/components/landing/TeachingLoop";
import { VoiceOSSection } from "@/components/landing/VoiceOSSection";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "QuackBack — Learn by teaching" },
    { name: "description", content: "Sam starts knowing nothing about your topic. Teach your duck companion in your own words, then see what its quiz mistakes reveal about your explanation." },
    { property: "og:title", content: "QuackBack — Learn by teaching" },
    { property: "og:description", content: "A blank-slate duck that only knows what you say. Teach Sam, let it take a quiz, and discover what to review." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Landing,
});

const outfits = [
  { head: null, face: null, neck: null, color: "classic", label: "Classic" },
  { head: "beanie", face: "glasses", neck: "scarf", color: "classic", label: "Study mode" },
  { head: "headphones", face: "shades", neck: null, color: "sky", label: "Off duty" },
  { head: "gradcap", face: "glasses", neck: "bowtie", color: "lilac", label: "Graduate" },
  { head: "crown", face: null, neck: "medal", color: "gold", label: "Top of the class" },
] as const;

function Landing() {
  const nameCopy = useNameCopy();
  const user = useUser();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const dark = useLandingDark();
  const [outfit, setOutfit] = useState(0);
  const selected = outfits[outfit] ?? outfits[0];
  const tryDemo = () => { startGuest(); navigate({ to: "/app" }); };
  const nav = [{ href: "#method", label: "The method" }, { href: "#session", label: "A study session" }, { href: "#companion", label: "Your companion" }];
  return <div data-theme="water" className={`landing-editorial min-h-screen bg-background text-foreground${dark ? " landing-dark" : ""}`}>
    <header className="relative z-30 border-b border-border bg-background">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 md:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5"><DuckMark className="size-9" /><span className="text-xl font-bold">QuackBack</span></Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm lg:flex">{nav.map((n) => <a key={n.href} href={n.href} className="text-muted-foreground transition hover:text-foreground">{n.label}</a>)}</nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Button variant="ghost" size="icon" aria-label="Dark mode" aria-pressed={dark} title={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setLandingDark(!dark)}>{dark ? <Sun /> : <Moon />}</Button>
          <Button variant="ghost" asChild className="hidden sm:inline-flex"><Link to={user ? "/app" : "/login"}>{user ? "Open app" : "Log in"}</Link></Button>
          <Button asChild className="hidden sm:inline-flex"><Link to={user ? "/app" : "/signup"}>{user ? "Learn" : "Get started"}<ArrowRight /></Link></Button>
          <Button variant="ghost" size="icon" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="mobile-nav" className="lg:hidden" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</Button>
        </div>
      </div>
      {menuOpen && <nav id="mobile-nav" aria-label="Mobile navigation" className="flex flex-col gap-1 border-t border-border px-5 py-3 lg:hidden">{nav.map((n) => <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="py-2 text-sm">{n.label}</a>)}<Link to={user ? "/app" : "/login"} className="py-2 text-sm">{user ? "Open app" : "Log in"}</Link></nav>}
    </header>

    <main>
      <section className="study-hero relative isolate overflow-hidden">
        <img src={dark ? nightStudyPhoto : studyPhoto} alt="A yellow rubber duck beside an open study notebook and a glass of water" fetchPriority="high" className="study-hero-photo absolute inset-0 -z-10 h-full w-full object-cover object-center" />
        <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-20">
          <div className="study-hero-copy max-w-md">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Learning, out loud.</p>
            <h1 className="mt-4 text-5xl font-bold leading-[1.08] md:text-6xl">QuackBack</h1>
             <p className="mt-5 max-w-sm text-2xl font-medium leading-snug">Know it well enough<br className="hidden sm:block" /> to teach a duck.</p>
             <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">{nameCopy("Sam")} starts knowing nothing about your topic and only knows what you say. Teach it in your own words. Then let it take a quiz—its mistakes reveal what your explanation missed.</p>
             <p className="mt-5 text-base font-semibold">{nameCopy("Sam")} only knows what you teach.</p>
             <div className="mt-7 flex flex-wrap gap-3"><Button size="lg" asChild><Link to={user ? "/app" : "/signup"}>Start studying<ArrowRight /></Link></Button><Button size="lg" variant="outline" onClick={tryDemo}>Try the demo</Button></div>
            <p className="mt-3 text-xs text-muted-foreground">No account needed for the demo.</p>
          </div>
        </div>
      </section>

      <TeachingLoop />

      <section id="method" className="scroll-mt-6 border-b border-border">
        <div className="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-16">
           <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
             <div><p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">01 / The method</p><h2 className="mt-5 max-w-xl text-3xl font-semibold leading-tight md:text-4xl">Reading feels familiar.<br />Explaining makes it stick.</h2><p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">Programmers talk through their code with a rubber duck to find the tricky parts. Your notes deserve the same treatment. Put an idea into your own words, follow the questions, and notice where your explanation gets stuck.</p></div>
             <img src={dark ? nightNotesPhoto : notesPhoto} alt="A yellow rubber duck next to an open notebook of botanical sketches and a green pencil" loading="lazy" width={1536} height={1024} className="aspect-[3/2] w-full rounded-lg object-cover" />
           </div>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 md:grid-cols-4 md:gap-8">{[
             { icon: Mic, title: "Bring an idea", copy: "Pick a topic or add your notes and slides. Explain it out loud or type it through." },
             { icon: MessageCircleQuestion, title: "Teach a blank slate", copy: nameCopy("Sam only knows what you say. It asks short, curious questions—never explains or corrects.") },
             { icon: PencilLine, title: "Talk it through", copy: "Follow the questions, sketch the missing link, and fill the gaps as you go." },
             { icon: Target, title: "Sam takes the quiz", copy: nameCopy("Using only your explanation, Sam answers questions. Its mistakes show you exactly what to review.") },
           ].map((s, i) => <li key={s.title} className="border-t border-border pt-5"><div className="flex items-center justify-between"><s.icon className="size-5 text-pond" /><span className="text-xs text-muted-foreground">0{i + 1}</span></div><h3 className="mt-5 text-xl font-semibold">{s.title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.copy}</p></li>)}</ol>
        </div>
      </section>

      <section id="session" className="scroll-mt-6 bg-secondary/40">
        <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-20">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">02 / A study session</p>
          <div className="mt-6 grid items-start gap-10 lg:grid-cols-[.9fr_1.1fr]">
             <div><h2 className="max-w-md text-3xl font-semibold leading-tight md:text-4xl">One topic.<br />A curious beginner.</h2><p className="mt-4 max-w-md leading-relaxed text-muted-foreground">Start with the concept you keep coming back to. Review your notes, then teach. There’s room to think, sketch, and try again.</p>
               <ul className="mt-7 space-y-5">{[{icon:Paperclip,title:"Start with your notes",text:"Bring a chapter, a PDF, or the slides from today’s lecture."},/* Whiteboard hidden for now: {icon:PencilLine,title:"Draw the missing link",text:"Use the whiteboard when a diagram says it better."}, */{icon:Volume2,title:"Find your rhythm",text:"Speak or type, and choose a voice that feels right."}].map((item)=><li key={item.title} className="flex gap-3"><item.icon className="mt-1 size-4 shrink-0 text-pond"/><div><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-sm text-muted-foreground">{item.text}</p></div></li>)}</ul>
            </div>
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><p className="text-sm font-semibold">Photosynthesis</p><p className="mt-1 text-xs text-muted-foreground">Example conversation</p></div><DuckMark className="size-9" /></div>
               <div className="space-y-5 p-5 md:p-7"><div><p className="text-xs font-semibold text-pond">{nameCopy("Sam")}</p><p className="mt-2 text-sm leading-relaxed">What does chlorophyll actually do?</p></div><div className="border-l-2 border-primary pl-4"><p className="text-xs font-semibold text-muted-foreground">You</p><p className="mt-2 text-sm leading-relaxed">It absorbs light energy and helps make sugar.</p></div><div><p className="text-xs font-semibold text-pond">{nameCopy("Sam")}</p><p className="mt-2 text-sm leading-relaxed">Where does the sugar come from? I don’t know that part yet.</p></div></div>
              <div className="border-t border-border px-5 py-4 text-xs text-muted-foreground">One idea. Your words. A clearer understanding.</div>
            </div>
          </div>
        </div>
      </section>

      <VoiceOSSection />

      <section id="companion" className="scroll-mt-6 border-y border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 md:grid-cols-2 md:px-8 md:py-16">
           <div><p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">03 / Your companion</p><h2 className="mt-5 text-3xl font-semibold leading-tight md:text-4xl">A study buddy.<br />With a little personality.</h2><p className="mt-4 max-w-md leading-relaxed text-muted-foreground">Give {nameCopy("Sam")} a name, a voice, and a look of your own. Build up XP as you finish your sessions and unlock new accessories along the way. Serious studying doesn’t need to feel so serious.</p><div className="mt-6 flex flex-wrap gap-2" aria-label="Companion outfits">{outfits.map((o,i)=><Button key={o.label} size="sm" variant={outfit===i?"default":"outline"} aria-pressed={outfit===i} onClick={()=>setOutfit(i)}>{o.label}</Button>)}</div></div>
          <div className="flex flex-col items-center justify-center"><Duck look={selected} className="w-60 md:w-64"/><p className="mt-4 text-xs text-muted-foreground">{selected.label}</p></div>
        </div>
      </section>

      <section className="bg-primary/15"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-8 px-5 py-12 md:px-8 md:py-16"><div><p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Your next study session</p><h2 className="mt-3 text-3xl font-semibold">What will you explain today?</h2></div><Button size="lg" onClick={tryDemo}>Start a demo<ArrowRight /></Button></div></section>
    </main>

    <footer className="border-t border-border"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-5 py-7 md:px-8"><Link to="/" className="flex items-center gap-2 text-sm font-semibold"><DuckMark className="size-7"/>QuackBack</Link><p className="text-xs text-muted-foreground">Built for TerminalHacks26 · VoiceOS</p><nav aria-label="Footer" className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground"><Link to="/privacy" className="hover:text-foreground">Privacy</Link><Link to="/cookies" className="hover:text-foreground">Cookies</Link><Button variant="link" size="sm" onClick={openCookieSettings} className="h-auto p-0 text-xs text-muted-foreground">Cookie settings</Button></nav></div></footer>
  </div>;
}
