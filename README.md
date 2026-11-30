# Quackback

Learn by teaching Sam, a confused duck student who asks the hard questions.

## The pitch

Explaining something out loud is one of the best ways to find out whether you really understand it. Most AI study tools explain things *to* you. We flip that: **you teach the AI**.

You pick a topic and start talking. **Sam**, an AI playing a curious but confused student, only "learns" what you actually say. Sam asks why and how, asks for examples, repeats vague parts back to you, and sometimes says something slightly wrong to see if you catch it. When you're done, you get a **preparedness score** with your exact words quoted where the gaps were.

## MVP loop

1. **Pick a topic** (and optionally paste your notes or upload notes files), and pick who's listening: a **curious 10-year-old** or a **skeptical professor**.
2. **Teach by voice or text** in the web app. The mic uses the browser's built-in speech recognition, and Sam talks back with the browser's speech synthesis, so voice is free.
3. **Sam asks questions.** After a few turns Sam switches to quiz mode and tests you. Stuck? Ask for a hint and it escalates: a nudge, then the missing concept, then the answer.
4. **Finish** and get a report: overall score, accuracy, completeness, handling questions, strengths, and gaps with quotes plus a short fix for each.

## How it fits together

```
 Web app (Lovable): mic (Web Speech API) + text box, Sam speaks via speechSynthesis
   │ fetch()
   ▼
 backend/app (FastAPI) ───► OpenAI API
   sessions, Sam's replies, hints, scoring
```

## Repo layout

```
backend/
  app/
    main.py       HTTP API (FastAPI)
    tutor.py      OpenAI calls: Sam's replies, hints, the lesson and the scoring
    prompts.py    Sam's personas and the grading rubric (tune these!)
    schemas.py    request and response models
    uploads.py    turns uploaded notes files (text, PDF) into source material
    store.py      in-memory sessions (swap for Supabase later)
    config.py     env settings
  tests/          pytest suite (mock mode, no key needed)
  requirements.txt
frontend/         Lovable web app (TanStack Start + Vite). Backend calls live in src/lib/api.ts
brand/            Quackback logo files
docs/API.md       API contract for the frontend
docs/DEPLOY.md    putting it online, step by step
render.yaml       one-click Render deploy for the backend
CLAUDE.md         team context that Claude Code reads automatically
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
python -m pytest        # no API key or network needed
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
| GET | `/sessions` | Recent sessions, newest first. |
| GET | `/health` | Up check and whether mock mode is on. |

Full shapes and examples: [docs/API.md](docs/API.md).

## Suggested roles (5 people)

| Role | Owns |
| --- | --- |
| **Frontend** | Lovable / OpenDesign: topic picker, live transcript, score report page, browser voice |
| **Tutor backend A** | `prompts.py` and `tutor.py`: Sam's persona, quiz mode, keeping replies short for voice |
| **Tutor backend B** | Scoring rubric and the report shape |
| **Data / auth** | Persisting sessions (Supabase), user accounts, session history and progress over time |
| **Demo / pitch** | Demo script, test topics, slides, and user testing |

## Ideas after the MVP

Reading slides and images as source material, more personas, progress over time per topic, and a "re-teach your gaps" round.
