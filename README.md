# Hackathon-project-terminalhacks26

Our project for TerminalHacks26 (theme: bring VoiceOS into a web app).

## The pitch

Explaining something out loud is one of the best ways to find out whether you really understand it. Most AI study tools explain things *to* you. We flip that: **you teach the AI**.

You pick a topic and start talking. **Sam**, an AI playing a curious but confused student, only "learns" what you actually say. Sam asks why and how, asks for examples, repeats vague parts back to you, and sometimes says something slightly wrong to see if you catch it. When you're done, you get a **preparedness score** with your exact words quoted where the gaps were.

## MVP loop

1. **Pick a topic** (and optionally paste your notes or upload notes files), and pick who's listening: a **curious 10-year-old** or a **skeptical professor**.
2. **Teach by voice** through VoiceOS, or type in the web app.
3. **Sam asks questions.** After a few turns Sam switches to quiz mode and tests you. Stuck? Ask for a hint and it escalates: a nudge, then the missing concept, then the answer.
4. **Finish** and get a report: overall score, accuracy, completeness, handling questions, strengths, and gaps with quotes plus a short fix for each.

## How it fits together

```
 VoiceOS (desktop voice layer)          Web app (Lovable / OpenDesign)
   │ speech → MCP tool calls                │ fetch()
   ▼                                        ▼
 backend/app/voice.py (/mcp) ─ HTTP ──► backend/app (FastAPI) ───► OpenAI API
   start_teaching / teach /                 sessions, Sam's replies,
   finish_and_score                         scoring
```

Both the voice path and the web path hit the same API, so a session started by voice shows up live in the web app (it polls `GET /sessions`).

### About VoiceOS (please read)

From VoiceOS's public docs, VoiceOS is a **desktop app** (Mac, and Windows per their blog) and third-party integrations are **MCP servers** it launches. It turns speech into tool calls and reads the results back. I didn't find a browser SDK, so "VoiceOS in a web app" here means VoiceOS drives the session by voice and the web app is the dashboard (live transcript plus score report).

- Build guide: https://www.voiceos.com/guide/build-mcp-integration
- Docs: https://docs.voiceos.com/
- To connect: the backend serves the VoiceOS tools at `/mcp` (a remote integration), so in VoiceOS add a custom integration with `https://<your-backend>/mcp`. Running `backend/voiceos_mcp.py` locally over stdio also works. Steps: [docs/DEPLOY.md](docs/DEPLOY.md#4-connect-voiceos-5-min)

**Ask the organizers or VoiceOS sponsors early** whether they have a web SDK or expect a different integration, because that would change the frontend plan. As a fallback for judges without VoiceOS, the web app can use the browser's built-in speech recognition and send the text to the same `/turns` endpoint.

## Repo layout

```
backend/
  app/
    main.py       HTTP API (FastAPI)
    tutor.py      OpenAI calls: Sam's replies, the lesson and the scoring
    prompts.py    Sam's persona and the grading rubric (tune these!)
    schemas.py    request and response models
    store.py      in-memory sessions (swap for Supabase later)
    config.py     env settings
  voiceos_mcp.py  VoiceOS tools over stdio (local option; the hosted ones are at /mcp)
  requirements.txt
frontend/         Lovable web app (TanStack Start + Vite). Backend calls live in src/lib/api.ts
CLAUDE.md         team context that Claude Code reads automatically
docs/API.md       API contract for the frontend
.env.example      copy to backend/.env
```

## Put it online (no coding)

Follow [docs/DEPLOY.md](docs/DEPLOY.md): an OpenAI key, one click on Render, and one message to Lovable.

## Run the backend

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env        # add your OPENAI_API_KEY
uvicorn app.main:app --reload  # http://localhost:8000/docs for an interactive API page
```

With no API key set, the backend runs in **mock mode** (`MOCK_LLM`) and returns canned student lines and a fake score. Frontend folks can build against it without a key. A missing key always means mock mode, even if `.env` says `MOCK_LLM=false`, so a copied `.env` never crashes.

### Run the tests

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest        # 62 tests, no API key or network needed
```

To expose the backend to a Lovable preview, use a tunnel (for example `ngrok http 8000`) or deploy it (Render, Railway, Fly), then set `CORS_ORIGINS`.

## API at a glance

| Method | Path | What it does |
| --- | --- | --- |
| POST | `/sessions` | Start teaching a topic. JSON or multipart (notes files). Returns Sam's opening line, plus a `lesson` in learn mode. |
| POST | `/sessions/{id}/turns` | Send what the user said. Returns Sam's next question. |
| POST | `/sessions/{id}/hint` | Escalating hint: nudge, then the missing concept, then the answer. |
| POST | `/sessions/{id}/finish` | End and grade. Returns the score report. |
| GET | `/sessions/{id}` | Full transcript and status. |
| GET | `/sessions` | Recent sessions, newest first (for the live VoiceOS view). |
| GET | `/health` | Up check and whether mock mode is on. |

Full shapes and examples: [docs/API.md](docs/API.md).

## Suggested roles (5 people)

| Role | Owns |
| --- | --- |
| **Frontend** | Lovable / OpenDesign: topic picker, live transcript, score report page, browser-speech fallback |
| **Tutor backend A** | `prompts.py` and `tutor.py`: Sam's persona, quiz mode, keeping replies short for voice |
| **Tutor backend B** | Scoring rubric, the report shape, and the VoiceOS MCP server end to end |
| **Data / auth** | Persisting sessions (Supabase), user accounts, session history and progress over time |
| **Demo / pitch** | Demo script, test topics, slides, and talking to the VoiceOS and edtech sponsors |

## Ideas after the MVP

Upload notes or slides as the source material, pick Sam's level (5-year-old, classmate, skeptical professor), progress over time per topic, and a "re-teach your gaps" round.
