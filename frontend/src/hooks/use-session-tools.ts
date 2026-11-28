import { useWebMCP } from "use-webmcp-tool";
import { useNavigate } from "@tanstack/react-router";
import type { Session } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { requireToolUser, sessionList, visibleSession } from "@/lib/agent-controls";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";

const names = {
  recent: ["list_recent_sessions", "open_recent_session"],
  examples: ["list_example_sessions", "open_example_session"],
  notebook: ["list_notebook_sessions", "open_notebook_session"],
} as const;

export function useSessionTools(scope: keyof typeof names, sessions: Session[], status: "loading" | "error" | "ready" = "ready") {
  const navigate = useNavigate();
  const [listName, openName] = names[scope];
  const check = () => {
    requireToolUser(getUser());
    if (status === "error") throw new Error("Sessions could not be loaded. Retry in the app.");
    if (status === "loading") throw new Error("Sessions are still loading. Try again shortly.");
  };
  useWebMCP({
    name: listName,
    description: `List the ${scope} sessions shown in the current view, including IDs for opening them.`,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () => runWebMCPTool(listName, () => { check(); return sessionList(sessions); }),
  });
  useWebMCP({
    name: openName,
    description: `Open a ${scope} session from the current list; finished sessions open their report, others open teaching.`,
    inputSchema: { type: "object", properties: { session_id: { type: "string", description: "Exact ID returned by the corresponding list tool." } }, required: ["session_id"], additionalProperties: false },
    execute: ({ session_id }: { session_id: string }) => runWebMCPTool(openName, async () => {
      check();
      const session = visibleSession(sessions, session_id);
      await navigate({ to: session.phase === "finished" ? "/report/$sessionId" : "/teach/$sessionId", params: { sessionId: session.session_id } });
      return "Session opened. Use the current page's read tool for its content.";
    }),
  });
}