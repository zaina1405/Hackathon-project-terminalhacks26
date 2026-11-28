# API contract

Base URL: `http://localhost:8000` locally. Interactive docs at `/docs` while the server runs.

Bodies are JSON everywhere except `POST /sessions`, which accepts **either** JSON **or** `multipart/form-data` (the web app uploads notes files, so it posts a form).

## Start a session

`POST /sessions`

JSON (curl, the MCP server, scripts):

```json
{ "topic": "Photosynthesis", "source_material": "optional notes...", "channel": "web", "persona": "kid", "mode": "teach" }
```

`multipart/form-data` (what the web app posts):

| Field | Required | Notes |
| --- | --- | --- |
| `topic` | yes | Up to 200 characters. |
| `source_material` | no | The notes box. Up to 50,000 characters. |
| `files` | no | Repeatable. Text files (`.txt`, `.md`, `.csv`, `.json`, `.html`, `.tex`, `.rtf`) and PDFs are read and added to the source material. Other files, such as images and slides, are skipped. |
| `channel` | no | `"web"` (default) or `"voiceos"` (the MCP server sends this). |
| `persona` | no | `"kid"` (default): a curious 10-year-old. `"professor"`: a skeptical professor who pushes back harder. |
| `mode` | no | `"teach"` (default) goes straight to teaching. `"learn"` also returns a short lesson to read first. |

Typed notes and file text together are cut to 50,000 characters.

Response (`StartReply`, which is a `StudentReply` plus an optional `lesson`):

```json
{
  "session_id": "21e163e00e01",
  "student_message": "Oh cool, I've never really gotten photosynthesis. Where should we start?",
  "turn_count": 0,
  "phase": "learning",
  "lesson": { "title": "Quick lesson: Photosynthesis", "points": ["...", "..."] }
}
```

`lesson` is `null` unless `mode` is `"learn"`. Show it before the first teaching turn. The other endpoints return `StudentReply`, which is the same without `lesson`.

## Get a hint

`POST /sessions/{session_id}/hint`

No body. Each call escalates one step and the line is added to the transcript as Sam speaking.

```json
{
  "session_id": "21e163e00e01",
  "level": 1,
  "kind": "nudge",
  "hint": "Hmm, I'm not really following. What's the first thing that has to happen for photosynthesis?",
  "turn_count": 2,
  "phase": "learning"
}
```

| `level` | `kind` | What it gives |
| --- | --- | --- |
| 1 | `nudge` | A pointed question, no answer. |
| 2 | `hint` | Names the missing concept, still no full explanation. |
| 3 | `reveal` | Explains the missing piece and asks the user to say it back. |

Levels stop at 3. A new teaching turn (`POST .../turns`) resets the escalation to 1. Returns `409` once the session is finished.

## Teach (one turn)

`POST /sessions/{session_id}/turns`

```json
{ "text": "Plants use sunlight to turn water and carbon dioxide into glucose." }
```

Response: a `StudentReply` as above. `phase` changes from `"learning"` to `"quiz"` after a few turns (`TURNS_BEFORE_QUIZ`, default 4). Returns `409` once the session is finished.

## Finish and score

`POST /sessions/{session_id}/finish`

Response (`ScoreReport`). Calling it again returns the same report. Returns `400` if the user hasn't taught anything yet.

```json
{
  "overall": 72,
  "accuracy": 80,
  "completeness": 60,
  "handling_questions": 70,
  "strengths": ["Clear explanation of the inputs and outputs"],
  "gaps": [
    {
      "quote": "it just happens in the leaves",
      "issue": "Didn't explain the role of chloroplasts or chlorophyll.",
      "fix": "Chlorophyll in chloroplasts absorbs light energy that drives the reaction."
    },
    {
      "quote": "(not covered)",
      "issue": "Never mentioned the light-dependent vs light-independent stages.",
      "fix": "..."
    }
  ],
  "summary": "Solid grasp of the basics, but shaky on how light energy is captured."
}
```

## Read a session

`GET /sessions/{session_id}` returns:

```json
{
  "session_id": "21e163e00e01",
  "topic": "Photosynthesis",
  "source_material": null,
  "channel": "web",
  "persona": "kid",
  "mode": "teach",
  "phase": "learning | quiz | finished",
  "hint_level": 0,
  "lesson": null,
  "turns": [
    { "role": "student", "text": "...", "at": "2026-11-28T15:40:00Z" },
    { "role": "teacher", "text": "...", "at": "2026-11-28T15:40:12Z" }
  ],
  "score": null,
  "created_at": "2026-11-28T15:40:00Z"
}
```

`role: "teacher"` is the user. `role: "student"` is Sam. `hint_level` is the current hint escalation, 0 to 3 (it resets on each teaching turn).

`GET /sessions` returns a list of these, newest first. To show a VoiceOS session live in the web app, poll it every second or two and show the newest session with `channel: "voiceos"`.

## Voice controls

Any `{session_id}` below (and in the endpoints above) can be `current` (or `latest`): the active voice session. That is the one marked with `POST /sessions/{id}/activate` ("Continue in VoiceOS" in the web app), or otherwise the newest session. Starting a session makes it the active one. `Session` has `voice_active: true` on it. Voice assistants use this so nobody has to say an id.

- `DELETE /sessions/{session_id}` deletes a session from history. Returns `{ "ok": true, "session_id": "..." }`.
- `POST /sessions/{session_id}/activate` makes it the active voice session. Returns the `Session`.

The start request also takes optional `personality` (`curious`, `goofy`, `skeptic`, `shy`, `examiner`) and `level` (`kid`, `highschool`, `college`, `senior`). They flavour how Sam talks. `skeptic` and `examiner` switch `persona` to `professor` unless `persona` is sent too.

- `POST /sessions/{session_id}/persona` with `{ "persona": "professor" }` (and/or `personality`, `level`) switches Sam mid-session. Returns the `Session`.
- `GET /sessions/latest/score` returns the newest `ScoreReport`, or `404` if nothing is scored yet. `GET /sessions/{id}/score` works for one session.
- `POST /sessions/latest/quiz-gaps` ("quiz me on what I missed") starts a new session on the same topic in quiz mode, focused on the last score's gaps. Returns a `StartReply`.

MCP tools for these: `switch_persona`, `get_last_score`, `quiz_me_on_gaps`, and `continue_session` (picks up the active session from the website).

## Health

`GET /health` returns `{ "ok": true, "mock_llm": true, "model": "gpt-6-luna" }`.

## Errors

| Status | When |
| --- | --- |
| `400` | `finish` called before any teaching turn, or a body that is neither valid JSON nor a form. |
| `404` | Unknown `session_id`. |
| `409` | `turns` or `hint` called on a finished session. |
| `422` | Bad input: blank/oversized `topic` or `text`, unknown `channel`, `persona`, or `mode`. |
| `502` | The AI call failed (bad key, unknown model, rate limit, network) or returned no score. `detail` says what to fix. The session is left as it was, so the same request can be retried. |

Limits: `topic` up to 200 characters, `text` up to 8,000, `source_material` (and the combined text of uploaded files) up to 50,000. Values are trimmed, so a whitespace-only topic or turn is a `422`.

Deploying? See [DEPLOY.md](DEPLOY.md).
