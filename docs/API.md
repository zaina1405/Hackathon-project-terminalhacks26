# API contract

Base URL: `http://localhost:8000` locally. Bodies are JSON, except that starting a session can also be a form with files. Interactive docs at `/docs` while the server runs.

## Start a session

`POST /sessions` accepts either JSON or a multipart form.

JSON (VoiceOS, scripts):

```json
{ "topic": "Photosynthesis", "source_material": "optional notes...", "channel": "web", "mode": "teach" }
```

Multipart form (the web app): fields `topic`, `mode`, `channel`, `source_material`, plus any number of `files`. Text files (`.txt`, `.md`, `.csv`, `.json`, `.html`, `.tex`, `.rtf`) and PDFs are read and added to the source material. Other files, such as images and slides, are skipped for now. Typed notes and file text together are cut to 50,000 characters.

- `channel` is `"web"` or `"voiceos"` (the MCP server sends `"voiceos"`).
- `mode` is `"teach"` (default, Sam starts asking right away) or `"learn"` (the reply also includes a short lesson to read first).

Response (`StartReply`):

```json
{
  "session_id": "21e163e00e01",
  "student_message": "Oh cool, I've never really gotten photosynthesis. Where should we start?",
  "turn_count": 0,
  "phase": "learning",
  "lesson": { "title": "Quick lesson: Photosynthesis", "points": ["...", "..."] }
}
```

`lesson` is `null` in teach mode. The other endpoints return `StudentReply`, which is the same without `lesson`.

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
  "phase": "learning | quiz | finished",
  "turns": [
    { "role": "student", "text": "...", "at": "2026-11-28T15:40:00Z" },
    { "role": "teacher", "text": "...", "at": "2026-11-28T15:40:12Z" }
  ],
  "score": null,
  "created_at": "2026-11-28T15:40:00Z"
}
```

`role: "teacher"` is the user. `role: "student"` is Sam.

`GET /sessions` returns a list of these, newest first. To show a VoiceOS session live in the web app, poll it every second or two and show the newest session with `channel: "voiceos"`.

## Health

`GET /health` returns `{ "ok": true, "mock_llm": true, "model": "claude-opus-5-5" }`.

## Errors

| Status | When |
| --- | --- |
| `400` | `finish` called before any teaching turn. |
| `404` | Unknown `session_id`. |
| `409` | `turns` called on a finished session. |
| `400` | `POST /sessions` body is neither valid JSON nor a form. |
| `422` | Bad body: blank/oversized `topic` or `text`, unknown `channel` or `mode`. |

Limits: `topic` up to 200 characters, `text` up to 8,000, `source_material` up to 50,000. Values are trimmed, so a whitespace-only topic or turn is a `422`.
