import { createFileRoute, Link } from "@tanstack/react-router";
import { DuckMark } from "@/components/app/Duck";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy — Quackback" },
      { name: "description", content: "What Quackback stores, what it sends, and who receives it." },
      { property: "og:title", content: "Privacy policy — Quackback" },
      { property: "og:description", content: "What Quackback stores, what it sends, and who receives it." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

const sections: { h: string; p: string[] }[] = [
  { h: "The short version", p: [
    "Quackback is a study app where you teach a topic to Sam, an AI duck. To do that it needs what you say, type, draw or upload. We use it only to run your study sessions and score them.",
  ] },
  { h: "What you give us", p: [
    "Topics, notes and files you add to a session (such as slides, PDFs, documents or images), what you say or type while teaching, and the scores and feedback that come out of it.",
    "If you create an account: your name, email and password. If you use the demo, no account details are needed.",
    "Sam's name, outfit, colors and app theme you pick.",
  ] },
  { h: "What's stored on your device", p: [
    "Right now, your account, sign-in, Sam's look and your demo settings are saved in your browser's local storage on this device. Clearing your browser data removes them. They are not shared across devices.",
    "Session details like Sam's opening question are kept in your browser's session storage and are cleared when you close the tab.",
  ] },
  { h: "Voice", p: [
    "When you tap the mic, Quackback uses your browser's built-in speech recognition. Depending on your browser, your voice may be sent to your browser maker (for example Google in Chrome) to turn it into text. Sam's spoken replies use your device's built-in voices.",
    "If you use VoiceOS, what you say is handled by VoiceOS under its own privacy policy.",
  ] },
  { h: "Our study service", p: [
    "When Quackback is connected to its study service, your topics, notes, uploaded files and what you teach are sent there so Sam can reply, ask questions and grade the session. That service may use an AI provider to generate Sam's replies.",
  ] },
  { h: "Visitor analytics", p: [
    "We use Lovable's built-in analytics to understand how the site is used. It uses no cookies, stores nothing on your device, doesn't keep IP addresses and doesn't identify you. Lovable collects this data for us. Lovable's privacy policy (lovable.dev/privacy) explains how it handles it.",
    "It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and which buttons and links are clicked. Detailed data is kept for 90 days and daily summaries for a year.",
    "We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.",
  ] },
  { h: "Cookies", p: [
    "Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.",
  ] },
  { h: "Fonts", p: [
    "Our fonts load from Google Fonts, so your browser contacts Google's servers when you open the site, which shares your IP address and browser details with Google.",
  ] },
  { h: "Your choices", p: [
    "You can use the demo without an account, type instead of using the mic, and delete what's stored in your browser at any time by signing out and clearing site data.",
  ] },
  { h: "Changes", p: ["If this policy changes, we'll update this page and the date below."] },
];

function Privacy() {
  return (
    <div data-theme="water" className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center gap-2.5 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5"><DuckMark className="size-8" /><span className="font-display text-lg font-extrabold">Quackback</span></Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-14">
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-accent">Legal</p>
        <h1 className="mt-2 text-4xl font-extrabold md:text-5xl">Privacy policy</h1>
        <p className="mt-3 text-muted-foreground">Last updated November 28, 2026</p>
        <div className="mt-10 space-y-9">
          {sections.map((s) => (
            <section key={s.h}>
              <h2 className="text-2xl font-bold">{s.h}</h2>
              {s.p.map((t, i) => <p key={i} className="mt-3 leading-relaxed text-muted-foreground">{t}</p>)}
            </section>
          ))}
        </div>
        <Link to="/" className="mt-12 inline-flex rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground">Back to Quackback</Link>
      </main>
    </div>
  );
}
