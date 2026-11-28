# Team context (read before helping)

We're a 5-person team at **TerminalHacks26**. The theme is building a web app that uses **VoiceOS**. Many of the sponsors are in education and AI tutoring.

## The product: Study Buddy, a teach-to-learn voice app

The user learns by explaining a topic out loud to an AI that plays a *deliberately confused student*. That's the Feynman technique. The AI is NOT an answer machine. It asks why/how questions, pokes at weak spots, and then quizzes the user. At the end it gives a **preparedness score** with a rubric (accuracy, completeness, handling questions) and quotes the user's own words for each gap.

Pitch: *"Learning by teaching works, but you need someone to teach. We built the student who's always available, and who asks the hard questions."*

## VoiceOS facts

- A voice assistant that runs as a desktop app (Mac/Windows), not a browser SDK.
- Projects must be controlled **primarily by voice**.
- It integrates through **MCP**: our custom MCP server exposes tools, and VoiceOS triggers them by voice.
- The web app is the visual dashboard. As a fallback, the browser's built-in speech recognition works for judges who don't have VoiceOS.

## Repo

- `backend/`: Python API (sessions, teaching turns, scoring). The persona is "Sam", who switches to quiz mode after 4 turns. Tests live in `backend/tests/`.
- `backend/voiceos_mcp.py`: VoiceOS MCP integration that calls the same backend.
- **Mock mode** when there's no API key, so you can build without one.
- `docs/API.md` is the API contract. **The frontend must follow it; don't change it without telling the team.**
- Frontend: built in Lovable / OpenDesign (it may live in a separate Lovable repo).

## Scope

**MUST HAVE (demo-ready)**
1. Voice in/out conversation on one topic
2. Two personas: curious 10-year-old + skeptical professor
3. Hint escalation (nudge, then hint, then reveal; saying "hint" goes up one step)
4. End-of-session summary + preparedness score with quoted gaps

**STRETCH (only after must-haves work end to end):** live concept map (green/yellow/red), uploading notes for grounding, flashcards + spaced repetition, more personas, MCP tools like start_session / get_hint / get_gaps / schedule_review.

**Voice commands to support:** "Teach mode, topic: X" · "Explain it like I'm five" · "Go deeper" · "Give me a hint" · "Quiz me on what I missed" · "End session"

## Rules for the AI

- Stay inside the scope above. Ask before adding new features, dependencies, or services.
- Keep voice replies **short**, because latency kills the demo.
- Keep changes small and focused on the files for the task. Don't refactor other people's areas.
- Never add AI attribution to commits or PRs (no Co-Authored-By, no "generated with").
- Don't commit secrets. Use `.env` (see `.env.example`).
- If something conflicts with `docs/API.md` or this context, flag it instead of guessing.

## Before you start

Tell the AI your role (frontend / backend / data+auth / demo+pitch) and your task right now.
