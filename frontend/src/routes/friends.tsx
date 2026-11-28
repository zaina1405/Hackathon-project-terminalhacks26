import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Check, Clock, Flame, Search, Send, UserMinus, UserPlus, Users, X, RefreshCw, Trophy } from "lucide-react";
import { getFriends, updateFriend, usingMock, type FriendAction, type FriendProfile } from "@/lib/api";
import { useUser } from "@/lib/auth";
import { ui } from "@/lib/ui";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState } from "@/components/app/EmptyState";
import { DuckMark } from "@/components/app/Duck";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/friends")({
  head: () => ({ meta: [
    { title: "Friends — QuackBack" },
    { name: "description", content: "Find your study friends, manage requests, and celebrate progress together on QuackBack." },
    { property: "og:title", content: "Friends — QuackBack" },
    { property: "og:description", content: "Your study circle, friend requests, and learning milestones." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: FriendsPage,
});

type View = "friends" | "requests" | "discover";
const levelOf = (xp: number) => Math.floor(xp / 100) + 1;

function FriendsPage() {
  const user = useUser();
  const qc = useQueryClient();
  const queryKey = ["friends", user?.guest ? "guest-demo" : user?.email ?? "signed-out"];
  const query = useQuery({ queryKey, queryFn: getFriends, enabled: Boolean(user), refetchOnWindowFocus: true });
  const [view, setView] = useState<View>("friends");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [profile, setProfile] = useState<FriendProfile | null>(null);
  const [removing, setRemoving] = useState<FriendProfile | null>(null);
  const mutation = useMutation({
    mutationFn: updateFriend,
    onSuccess: (data, input) => {
      qc.setQueryData(queryKey, data);
      const person = data.profiles.find((p) => p.id === input.profile_id)?.name ?? "Your friend";
      const messages = { send: `Request sent to ${person}.`, accept: `You and ${person} are now friends.`, decline: "Request declined.", cancel: "Request canceled.", remove: `${person} removed from your friends.` };
      setNotice(messages[input.action]);
      setRemoving(null);
    },
    onError: () => setNotice(""),
  });
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key?.startsWith("quackback.friends:")) void qc.invalidateQueries({ queryKey: ["friends"] });
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [qc]);

  const data = query.data;
  const incoming = data?.requests.filter((r) => r.direction === "incoming").length ?? 0;
  const count = data?.friend_ids.length ?? 0;
  const changeView = (value: View) => { setView(value); setSearch(""); setNotice(""); mutation.reset(); };
  const act = (person: FriendProfile, action: FriendAction["action"]) => { setNotice(""); mutation.mutate({ profile_id: person.id, action }); };
  const people = (data?.profiles ?? []).filter((p) => {
    if (p.id === data?.self_id) return false;
    const matchesView = view === "friends" ? data?.friend_ids.includes(p.id)
      : view === "requests" ? data?.requests.some((r) => r.profile_id === p.id)
      : !data?.friend_ids.includes(p.id);
    return matchesView && `${p.name} ${p.handle} ${p.subject}`.toLowerCase().includes(search.trim().toLowerCase().replace(/^@/, ""));
  }).sort((a, b) => view === "friends" ? b.xp - a.xp : a.name.localeCompare(b.name));

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 md:px-10 md:py-12">
      <PageHeader label="Your study circle · Preview with sample profiles" title="Friends" action={<Button onClick={() => changeView("discover")}><UserPlus /> Find friends</Button>} />
      <section className="mt-8 flex items-center justify-between gap-5 border-y border-border py-6">
        <div className="flex flex-wrap gap-8">
          <div><p className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="size-4 text-pond" /> Friends</p><p className="mt-1 font-display text-3xl font-bold">{count}</p></div>
          <div><p className="flex items-center gap-2 text-sm text-muted-foreground"><UserPlus className="size-4 text-accent" /> Incoming</p><p className="mt-1 font-display text-3xl font-bold">{incoming}</p></div>
        </div>
        <DuckMark className="size-16 shrink-0 text-primary" />
      </section>
      {usingMock && <p className="mt-4 border-l-2 border-pond pl-3 text-sm text-muted-foreground">Demo study circle · Fictional profiles. Requests stay in this browser and aren’t delivered to real people.</p>}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="Friends views" className="flex max-w-full gap-1 rounded-lg bg-secondary p-1">
          {([
            { id: "friends", label: "Friends", icon: Users },
            { id: "requests", label: `Requests${incoming ? ` (${incoming})` : ""}`, icon: Clock },
            { id: "discover", label: "Discover", icon: Search },
          ] as const).map((tab, i, tabs) => <Button key={tab.id} id={`tab-${tab.id}`} role="tab" aria-selected={view === tab.id} aria-controls="friends-panel" tabIndex={view === tab.id ? 0 : -1} variant={view === tab.id ? "default" : "ghost"} size="sm" onClick={() => changeView(tab.id)} onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
            event.preventDefault();
            const next = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs[tabs.length - 1] : tabs[(i + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
            if (next) { changeView(next.id); document.getElementById(`tab-${next.id}`)?.focus(); }
          }}><tab.icon className="hidden sm:block" />{tab.label}</Button>)}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
          <input aria-label="Search friends" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={view === "discover" ? "Name, handle, or subject" : "Search your circle"} className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-hidden focus:ring-2 focus:ring-ring" />
        </div>
      </div>
      <p role="status" aria-live="polite" className="mt-4 min-h-6 text-sm text-covered">{notice}</p>
      {mutation.error && <p role="alert" className="mb-4 text-sm text-destructive">{mutation.error.message}</p>}
      <section id="friends-panel" role="tabpanel" aria-labelledby={`tab-${view}`} className="mt-2">
        {query.isPending ? <p role="status" className="py-12 text-center text-muted-foreground">Gathering your study circle…</p>
          : query.isError ? <EmptyState title="Couldn't load friends" body={query.error.message}><Button onClick={() => void query.refetch()}><RefreshCw /> Try again</Button></EmptyState>
          : people.length === 0 ? <EmptyState title={search ? "No matches" : view === "requests" ? "All caught up" : view === "friends" ? "Room for a study buddy" : "Everyone's in your circle"} body={search ? "Try another name, handle, or subject." : view === "requests" ? "You have no pending friend requests." : view === "friends" ? "Find someone to celebrate your next milestone with." : "Check your friends or pending requests."}>
            {search ? <Button variant="secondary" onClick={() => setSearch("")}>Clear search</Button> : view === "friends" ? <Button onClick={() => changeView("discover")}><UserPlus /> Find friends</Button> : null}
          </EmptyState>
          : <div className="grid gap-4 sm:grid-cols-2">
            {people.map((person) => {
              const isFriend = data?.friend_ids.includes(person.id);
              const request = data?.requests.find((r) => r.profile_id === person.id);
              return <article key={person.id} className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-5">
                <div className="flex items-start gap-3">
                  <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-pond/15 font-display text-lg font-bold text-pond">{person.name.split(" ").map((n) => n.charAt(0)).join("")}</span>
                  <div className="min-w-0 flex-1"><h2 className="break-words text-lg font-bold">{person.name}</h2><p className="break-all text-xs text-muted-foreground">@{person.handle}</p></div>
                </div>
                <p className="mt-4 text-sm text-muted-foreground">{person.subject}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm"><span className="flex items-center gap-1.5"><Trophy className="size-4 text-primary" /> Level {levelOf(person.xp)}</span><span className="flex items-center gap-1.5"><Flame className="size-4 text-accent" /> {person.streak}-day streak</span></div>
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <Button variant="ghost" size="sm" onClick={() => setProfile(person)}>View profile</Button>
                  <div className="ml-auto flex flex-wrap gap-2">
                    {isFriend ? <Button size="icon" variant="ghost" aria-label={`Remove ${person.name}`} title="Remove friend" disabled={mutation.isPending} onClick={() => setRemoving(person)}><UserMinus /></Button>
                      : request?.direction === "incoming" ? <><Button size="sm" disabled={mutation.isPending} onClick={() => act(person, "accept")} aria-label={`Accept ${person.name}`}><Check /> Accept</Button><Button size="icon" variant="outline" disabled={mutation.isPending} onClick={() => act(person, "decline")} aria-label={`Decline ${person.name}`} title="Decline request"><X /></Button></>
                      : request?.direction === "outgoing" ? <Button size="sm" variant="outline" disabled={mutation.isPending} onClick={() => act(person, "cancel")} aria-label={`Cancel request to ${person.name}`}><X /> Cancel request</Button>
                      : <Button size="sm" disabled={mutation.isPending} onClick={() => act(person, "send")} aria-label={`Add ${person.name}`}><UserPlus /> Add friend</Button>}
                  </div>
                </div>
                {request?.direction === "outgoing" && <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Send className="size-3" /> Request pending</p>}
              </article>;
            })}
          </div>}
      </section>

      <Dialog open={Boolean(profile)} onOpenChange={(open) => { if (!open) setProfile(null); }}>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          <DialogHeader><DialogTitle>{profile?.name}</DialogTitle><DialogDescription>@{profile?.handle}{usingMock ? " · Demo profile" : ""}</DialogDescription></DialogHeader>
          {profile && <><p className="text-sm text-muted-foreground">{profile.subject}</p><div className="grid grid-cols-3 gap-3 border-y border-border py-5 text-center"><div><p className="text-xl font-bold">{levelOf(profile.xp)}</p><p className={ui.hint}>Level</p></div><div><p className="text-xl font-bold text-primary">{profile.xp}</p><p className={ui.hint}>XP</p></div><div><p className="text-xl font-bold text-accent">{profile.streak}</p><p className={ui.hint}>Day streak</p></div></div><div><div className="mb-2 flex justify-between text-xs text-muted-foreground"><span>Next level</span><span>{profile.xp % 100}/100 XP</span></div><div role="progressbar" aria-label={`${profile.name}'s level progress`} aria-valuenow={profile.xp % 100} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary" style={{ width: `${profile.xp % 100}%` }} /></div></div></>}
        </DialogContent>
      </Dialog>
      <AlertDialog open={Boolean(removing)} onOpenChange={(open) => { if (!mutation.isPending && !open) setRemoving(null); }}>
        <AlertDialogContent className="w-[calc(100%-2rem)] rounded-lg">
          <AlertDialogHeader><AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle><AlertDialogDescription>They’ll leave your friends list. You can send another request later.</AlertDialogDescription></AlertDialogHeader>
          {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
          <AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>Keep friend</AlertDialogCancel><Button variant="destructive" disabled={mutation.isPending} onClick={() => { if (removing) act(removing, "remove"); }}><UserMinus />{mutation.isPending ? "Removing…" : "Remove friend"}</Button></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}