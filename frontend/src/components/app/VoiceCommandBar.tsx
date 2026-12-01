import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const SESSION_COMMANDS = ["give me a hint", "draw it", "quiz me", "show Sam's brain", "show my report", "teach it again", "end session"];

/** Persistent command hints, a clear listening indicator and the last command heard. */
export function VoiceCommandBar({ listening, available, busy, onMic, heard, commands = SESSION_COMMANDS, handsFree, onHandsFree, problem }: {
  listening: boolean; available: boolean; busy: boolean; onMic: () => void; heard?: string; commands?: string[];
  handsFree?: boolean; onHandsFree?: (on: boolean) => void; problem?: string | null;
}) {
  return <div className="voice-bar mx-auto mt-3 max-w-4xl text-xs text-muted-foreground">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
      <ul className="flex min-w-0 flex-wrap gap-x-3 gap-y-1" aria-label="Voice commands">{commands.map((command) => <li key={command}>“{command}”</li>)}</ul>
      <div className="flex shrink-0 items-center gap-2">
        <span role="status" className={cn("inline-flex items-center gap-1.5 font-medium", listening && "text-foreground")}>
          <span className={cn("size-2 rounded-full", listening ? "animate-pulse bg-missed" : available ? "bg-covered" : "bg-muted-foreground")} aria-hidden />
          {listening ? "Listening…" : available ? "Mic ready" : "Voice needs Chrome, Edge or Safari. You can type here"}
        </span>
        {available && <Button type="button" variant={listening ? "default" : "ghost"} size="icon" className="size-8" disabled={busy} onClick={onMic} aria-label={listening ? "Stop listening" : "Listen for voice commands"}>{listening ? <Square /> : <Mic />}</Button>}
      </div>
    </div>
    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
      <p aria-live="polite">{heard ? <>Heard: <span className="font-semibold text-foreground">“{heard}”</span></> : "Say a command or explain in your own words."}</p>
      {available && onHandsFree && <label className="inline-flex cursor-pointer items-center gap-1.5"><input type="checkbox" checked={Boolean(handsFree)} onChange={(e) => onHandsFree(e.target.checked)} className="accent-[var(--primary)]" />Hands-free (keep listening)</label>}
    </div>
    {problem && <p role="alert" className="mt-1 text-destructive">{problem}</p>}
  </div>;
}
