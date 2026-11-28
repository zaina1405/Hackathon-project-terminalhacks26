<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Frontend only; backend is built separately. Backend calls and types live in src/lib/api.ts (mirrors the FastAPI contract in the backend repo docs/API.md; VITE_API_URL selects the backend, unset = in-browser mock) so real API calls can replace them in one place.
- Colors: covered/shaky/missed for score states; primary=duck yellow, accent=beak orange; all tokens in src/styles.css.
- App shell (sidebar) wraps every route in __root.tsx via components/app/AppShell.tsx.
- Guest demo: startGuest() in src/lib/auth.ts makes a guest session so the app works without an account.
- Auth is a front-end adapter in src/lib/auth.ts (demo accounts in localStorage) so the real backend can replace it; AppShell treats /, /login, /signup as public and sends signed-out users to /login?redirect=.
- Post-login redirect only accepts same-site paths (safeRedirect) to avoid open redirects.
- Sam's look, unlocks and XP live in src/lib/duck.ts (localStorage store; XP = sum of finished-session overall scores, 100 XP/level) so the backend can take over progress later.
- Duck.tsx draws accessories from the saved look by default; pass `look` to preview an outfit without saving.
- App color themes are [data-theme] overrides in src/styles.css, set on <html> by AppShell.
- New sessions send topic/notes/files + mode ("learn"|"teach") via startSession(StartInput); with a backend it posts multipart FormData, and learn mode returns `lesson` shown before teaching.
- Landing page forces data-theme="water" on its own root (the app theme picker never affects it).
