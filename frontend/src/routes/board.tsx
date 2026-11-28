import { createFileRoute, Link } from "@tanstack/react-router";
import { DuckMark } from "@/components/app/Duck";
import { Whiteboard } from "@/components/app/Whiteboard";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { btn } from "@/lib/ui";

export const Route = createFileRoute("/board")({
  validateSearch: (search: Record<string, unknown>): { room: string } => ({
    room: typeof search["room"] === "string" ? search["room"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Live board — QuackBack" },
      { name: "description", content: "Watch a QuackBack whiteboard draw itself live on this device." },
      { property: "og:title", content: "Live board — QuackBack" },
      { property: "og:description", content: "Watch a QuackBack whiteboard draw itself live on this device." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Board,
});

function Board() {
  const { room } = Route.useSearch();
  return (
    <div data-theme="water" className="landing-editorial min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center gap-2.5 px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5"><DuckMark className="size-8" /><span className="font-display text-lg font-extrabold">QuackBack</span></Link>
          <span className="ml-auto font-mono text-xs uppercase tracking-widest text-muted-foreground">{room ? `board ${room}` : "no board"}</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8 md:px-10 md:py-12">
        {room ? (
          <>
            <PageHeader label="Live board" title="Watching this board"
              lead="This mirrors the whiteboard on the device that shared the link. Keep this page open while you teach." />
            <Whiteboard readOnly share={room} className="mt-8" />
          </>
        ) : (
          <EmptyState className="mt-10" mood="thinking" title="No board link here"
            body="Open the link someone copied from a QuackBack whiteboard.">
            <Link to="/" className={btn.primary}>Back to QuackBack</Link>
          </EmptyState>
        )}
      </main>
    </div>
  );
}
