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
- Session learning previews share verbatim teacher-only sentence extraction; demo quizzes are explicitly scripted recall with one incomplete answer, never verified grading. Voice commands share the parser and use current callbacks to avoid stale session state.
- Gap revision uses a shared lesson-start hook and the existing learn-mode contract, preserving source notes and notebook assignment; demo lessons are source-based previews, not AI-generated tutoring.
- Frontend only; backend is built separately. Backend calls and types live in src/lib/api.ts (mirrors the FastAPI contract in the backend repo docs/API.md; VITE_API_URL selects the backend, unset = in-browser mock) so real API calls can replace them in one place.
- Colors: covered/shaky/missed for score states; primary=duck yellow, accent=beak orange; all tokens in src/styles.css.
- App shell (sidebar) wraps every route in __root.tsx via components/app/AppShell.tsx.
- Guest demo: startGuest() in src/lib/auth.ts makes a guest session so the app works without an account.
- Auth is a front-end adapter in src/lib/auth.ts (demo accounts in localStorage) so the real backend can replace it; AppShell treats /, /login, /signup as public and sends signed-out users to /login?redirect=.
- Post-login redirect only accepts same-site paths (safeRedirect) to avoid open redirects.
- Sam's look, unlocks and XP live in src/lib/duck.ts (localStorage store; XP = sum of finished-session overall scores, 100 XP/level) so the backend can take over progress later.
- Earned XP is recorded once per completed session in earned-progress.ts, separate from bounded session history; finish, cached reports, and history sync share this ledger so refreshes and history trimming cannot remove rewards.
- Duck.tsx draws accessories from the saved look by default; pass `look` to preview an outfit without saving.
- App color themes are [data-theme] overrides in src/styles.css, set on <html> by AppShell.
- New sessions send topic/notes/files + mode ("learn"|"teach") via startSession(StartInput); with a backend it posts multipart FormData, and learn mode returns `lesson` shown before teaching.
- Landing page keeps data-theme="water" with an independent landing-theme.ts preference and dedicated light/dark photos, never image dimming; this isolates homepage appearance from app themes.
- App settings (personality, level, voice, mic, layout) live in src/lib/settings.ts (localStorage store, edited on /settings); persona options/lines in src/lib/persona.ts (personality/level are sent as personality/level on session start, remembered in localStorage); the first quiz message always opens with QUIZ_INTRO ("Let's test the waters!"), enforced client-side so any backend gets it.
- Shared screen chrome lives in src/lib/ui.ts (class recipes) with components/app/PageHeader.tsx, EmptyState.tsx and LegalPage.tsx; new screens use these instead of re-inventing headings, empty and error states.
- Notebooks (subject folders) live in src/lib/notebooks.ts as a localStorage store mapping session ids to notebooks, so the backend can own that mapping later; deleting a notebook leaves its sessions in Unsorted.
- Whiteboard live sharing relays strokes through a public topic in src/lib/board-share.ts (no backend); anyone holding the room link can view the board, and the board page is public.
- Cookie consent choices persist in src/lib/consent.ts and are shown by components/CookieBanner.tsx; /cookies and /privacy stay public and describe the same behaviour the app actually performs.
- Quiz splash visuals are shared by teaching and Live in WaterSplash.tsx, with theme-aware motion in styles.css and a reduced-motion fallback, so both quiz entry points stay consistent.
- Mock sessions use a bounded cache; guest-only read-only examples never earn XP or rewards. Keep real API contracts unchanged so the backend remains replaceable.
- Learning tools use transcript-only previews and explicit source-note comparisons; keep mock reactions separate from AI correctness claims until the external backend supplies verified results.
- Study sheets and score-card images are generated in the browser; prepare image blobs before download clicks to preserve user activation.
- Whiteboards save normalized strokes and a tab-local image by session ID, so sketch restoration and report exports share the same source.
- Teaching and Live show the same whiteboard by default; relay messages carry a sender ID so echoed strokes never duplicate local drawing or break undo.
- The secret mascot option uses a shared rapid-click detector to toggle persisted visibility after each completed sequence; hiding the option preserves the selected mascot independently of ordinary demo unlocks.
- Both mascots share accessory artwork in MascotAccessories.tsx; anime Sam layers it over the portrait in one animated SVG with stable framing and reduced-motion support so closet previews and image exports retain the outfit. Inline portrait data for SVG exports to keep downloads self-contained.
- Friends calls/types stay in api.ts; friends-demo.ts uses fictional profiles and account-scoped storage, so frontend previews never imply real request delivery. The external service owns authentication and relationship authorization.
- Browser speech uses speech.ts to apply saved voice, pitch and speed consistently; voice lists load after hydration and unavailable voices fall back to the device default.
- Public homepage uses landing-editorial; only the saved secret kawaiiWebsite skin overrides it via AppShell's data-kawaii, preserving the selected normal theme.
- AppShell keeps menu collapse in tab storage so focus mode survives navigation.
- AI behaviour goes through src/services/studyService.ts (API base only from lib/config.ts); it falls back to the scripted demoScript.ts when unreachable, so UI never depends on the source.
