"""HTTP API for the web app and the VoiceOS MCP server. Run: uvicorn app.main:app --reload"""

import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone

import openai
from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from starlette.datastructures import UploadFile

from . import config, store, tutor, uploads, voice
from .schemas import (
    MAX_SOURCE_CHARS,
    HintReply,
    PersonaRequest,
    ScoreReport,
    Session,
    StartReply,
    StartSessionRequest,
    StudentReply,
    TeachRequest,
    Turn,
)

@asynccontextmanager
async def _lifespan(_app: FastAPI):
    # The VoiceOS tools at /mcp need their session manager running for the app's lifetime.
    async with voice.running():
        yield


app = FastAPI(title="Teach-back tutor API", lifespan=_lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

log = logging.getLogger("tutor")


def _ai_error_message(exc: Exception) -> str:
    """Turn an AI failure into one line that says what to fix."""
    model = config.AI_MODEL
    if isinstance(exc, tutor.AIUnavailable):
        return str(exc)
    if isinstance(exc, openai.AuthenticationError):
        return "OpenAI rejected the API key. Check OPENAI_API_KEY."
    if isinstance(exc, openai.PermissionDeniedError):
        return f"This OpenAI key can't use the model {model}."
    if isinstance(exc, openai.NotFoundError):
        return f"OpenAI doesn't recognise the model {model}. Check AI_MODEL."
    if isinstance(exc, openai.RateLimitError):
        return "OpenAI rate limit or quota reached. Wait a moment, or check billing."
    if isinstance(exc, openai.APIConnectionError):  # includes timeouts
        return "Couldn't reach OpenAI. Check the network and try again."
    if isinstance(exc, openai.BadRequestError):
        hint = " If STUDENT_EFFORT is set, try leaving it empty." if config.STUDENT_EFFORT else ""
        return f"OpenAI rejected the request: {exc.message}.{hint}"
    return "The AI call failed. Try again."


@app.exception_handler(openai.OpenAIError)
@app.exception_handler(tutor.AIUnavailable)
async def ai_failed(_request: Request, exc: Exception) -> JSONResponse:
    log.warning("AI call failed: %r", exc)
    return JSONResponse(status_code=502, content={"detail": _ai_error_message(exc)})


_START_FIELDS = {
    "topic": {"type": "string", "maxLength": 200},
    "source_material": {"type": "string", "maxLength": MAX_SOURCE_CHARS},
    "channel": {"type": "string", "enum": ["web", "voiceos"], "default": "web"},
    "persona": {"type": "string", "enum": ["kid", "professor"], "default": "kid"},
    "mode": {"type": "string", "enum": ["learn", "teach"], "default": "teach"},
    "personality": {"type": "string", "enum": ["curious", "goofy", "skeptic", "shy", "examiner"]},
    "level": {"type": "string", "enum": ["kid", "highschool", "college", "senior"]},
}

# /sessions takes JSON or a form, so FastAPI cannot infer the body from the signature.
# Spelling it out keeps /docs useful instead of showing an empty request body.
_START_OPENAPI = {
    "requestBody": {
        "required": True,
        "content": {
            "application/json": {
                "schema": {"type": "object", "required": ["topic"], "properties": _START_FIELDS}
            },
            "multipart/form-data": {
                "schema": {
                    "type": "object",
                    "required": ["topic"],
                    "properties": {
                        **_START_FIELDS,
                        "files": {"type": "array", "items": {"type": "string", "format": "binary"}},
                    },
                }
            },
        },
    }
}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _teacher_turns(session: Session) -> int:
    return sum(1 for turn in session.turns if turn.role == "teacher")


CURRENT_IDS = ("current", "latest")
MAX_RECENT = store.MAX_SESSIONS


def _get_or_404(session_id: str) -> Session:
    # "current" means the newest session, so a voice assistant never has to say an id.
    if session_id in CURRENT_IDS:
        session = store.active()
    else:
        session = store.get(session_id)
    if session is None:
        raise HTTPException(404, "Session not found")
    return session


def _reply(session: Session) -> StudentReply:
    text = tutor.student_reply(session)
    session.turns.append(Turn(role="student", text=text, at=_now()))
    return StudentReply(
        session_id=session.session_id,
        student_message=text,
        turn_count=_teacher_turns(session),
        phase=session.phase,
    )


@app.get("/health")
def health() -> dict:
    return {"ok": True, "mock_llm": config.MOCK_LLM, "model": config.AI_MODEL}


async def _start_body(request: Request) -> StartSessionRequest:
    """Accept JSON (VoiceOS, scripts) or a multipart form with files (the web app)."""
    content_type = request.headers.get("content-type", "")
    try:
        if content_type.startswith(("multipart/form-data", "application/x-www-form-urlencoded")):
            form = await request.form()
            files = [f for f in form.getlist("files") if isinstance(f, UploadFile)]
            file_text = await uploads.read_files(files)
            notes = form.get("source_material")
            data = {
                "topic": form.get("topic") or "",
                "source_material": uploads.combine(notes if isinstance(notes, str) else None, file_text),
                "channel": form.get("channel") or "web",
                "mode": form.get("mode") or "teach",
            }
            for field in ("persona", "personality", "level"):
                if form.get(field):
                    data[field] = form.get(field)
        else:
            data = await request.json()
        return StartSessionRequest.model_validate(data)
    except ValidationError as e:
        raise RequestValidationError(e.errors()) from e
    except ValueError as e:  # body that isn't valid JSON
        raise HTTPException(400, "Send JSON or a form") from e


@app.post("/sessions", response_model=StartReply, openapi_extra=_START_OPENAPI)
async def start_session(request: Request) -> StartReply:
    """Start teaching a topic. Returns Sam's opening line, plus a short lesson in "learn" mode."""
    body = await _start_body(request)
    session = store.create(
        body.topic, body.source_material, body.channel, body.persona, body.mode, body.personality, body.level
    )
    try:
        if body.mode == "learn":
            session.lesson = await run_in_threadpool(tutor.lesson, session)
        reply = await run_in_threadpool(_reply, session)
    except Exception:
        store.delete(session.session_id)  # don't list a session that never started
        raise
    return StartReply(**reply.model_dump(), lesson=session.lesson)


@app.get("/sessions", response_model=list[Session])
def list_sessions() -> list[Session]:
    """Most recent first. The web app can poll this to show a VoiceOS session live."""
    return store.recent()


@app.get("/sessions/{session_id}", response_model=Session)
def get_session(session_id: str) -> Session:
    return _get_or_404(session_id)


@app.post("/sessions/{session_id}/turns", response_model=StudentReply)
def teach(session_id: str, body: TeachRequest) -> StudentReply:
    """Send what the user said. Returns the student's next question."""
    session = _get_or_404(session_id)
    if session.phase == "finished":
        raise HTTPException(409, "Session already finished")
    saved = (len(session.turns), session.hint_level, session.phase)
    session.turns.append(Turn(role="teacher", text=body.text, at=_now()))
    # A new attempt deserves a fresh nudge, so hint escalation starts over.
    session.hint_level = 0
    if _teacher_turns(session) >= config.TURNS_BEFORE_QUIZ:
        session.phase = "quiz"
    try:
        return _reply(session)
    except Exception:
        # Undo, so retrying the same sentence doesn't record it twice.
        del session.turns[saved[0]:]
        session.hint_level, session.phase = saved[1], saved[2]
        raise


@app.post("/sessions/{session_id}/hint", response_model=HintReply)
def get_hint(session_id: str) -> HintReply:
    """Escalating hint: level 1 nudges, 2 names the missing piece, 3 reveals it."""
    session = _get_or_404(session_id)
    if session.phase == "finished":
        raise HTTPException(409, "Session already finished")
    level = min(session.hint_level + 1, 3)
    text = tutor.hint(session, level)  # if this fails, the level doesn't go up
    session.hint_level = level
    session.turns.append(Turn(role="student", text=text, at=_now()))
    return HintReply(
        session_id=session.session_id,
        level=level,
        kind=tutor.HINT_KINDS[level],
        hint=text,
        turn_count=_teacher_turns(session),
        phase=session.phase,
    )


@app.post("/sessions/{session_id}/finish", response_model=ScoreReport)
def finish(session_id: str) -> ScoreReport:
    """End the session and grade it. Calling it again returns the same report."""
    session = _get_or_404(session_id)
    if session.score is not None:
        return session.score
    if _teacher_turns(session) == 0:
        raise HTTPException(400, "Teach at least one turn before finishing")
    session.score = tutor.score(session)
    session.phase = "finished"
    return session.score


@app.delete("/sessions/{session_id}")
def delete_session(session_id: str) -> dict:
    """Delete a session from history."""
    session = _get_or_404(session_id)
    store.delete(session.session_id)
    return {"ok": True, "session_id": session.session_id}


@app.post("/sessions/{session_id}/activate", response_model=Session)
def activate_session(session_id: str) -> Session:
    """"Continue in VoiceOS": voice commands (session id "current") now act on this session."""
    session = store.activate(_get_or_404(session_id).session_id)
    if session is None:
        raise HTTPException(404, "Session not found")
    return session


@app.post("/sessions/{session_id}/persona", response_model=Session)
def switch_persona(session_id: str, body: PersonaRequest) -> Session:
    """Switch Sam's persona, personality or level mid-session. Takes effect from the next reply."""
    session = _get_or_404(session_id)
    for field in ("persona", "personality", "level"):
        value = getattr(body, field)
        if value is not None:
            setattr(session, field, value)
    if body.personality in ("skeptic", "examiner") and body.persona is None:
        session.persona = "professor"
    return session


@app.get("/sessions/{session_id}/score", response_model=ScoreReport)
def get_score(session_id: str) -> ScoreReport:
    """The score of a finished session. With "latest", the newest session that has a score."""
    if session_id in CURRENT_IDS:
        scored = next((s for s in store.recent(MAX_RECENT) if s.score is not None), None)
        if scored is None:
            raise HTTPException(404, "No scored session yet")
        return scored.score
    session = _get_or_404(session_id)
    if session.score is None:
        raise HTTPException(404, "This session hasn't been scored yet")
    return session.score


@app.post("/sessions/{session_id}/quiz-gaps", response_model=StartReply)
def quiz_gaps(session_id: str) -> StartReply:
    """"Quiz me on what I missed": start a new session on the same topic, focused on the gaps."""
    if session_id in CURRENT_IDS:
        source = next((s for s in store.recent(MAX_RECENT) if s.score is not None), None)
        if source is None:
            raise HTTPException(404, "No scored session yet. Finish a session first.")
    else:
        source = _get_or_404(session_id)
        if source.score is None:
            raise HTTPException(409, "Finish this session before quizzing the gaps")
    gaps = source.score.gaps
    focus = "\n".join(f"- {g.issue} Correct idea: {g.fix}" for g in gaps) or "- Review the main ideas again."
    material = f"Review focus: the user missed these points last time. Quiz them on these.\n{focus}"
    if source.source_material:
        material += f"\n\nOriginal notes:\n{source.source_material}"
    session = store.create(
        source.topic, material[:MAX_SOURCE_CHARS], source.channel, source.persona, "teach",
        source.personality, source.level,
    )
    session.phase = "quiz"
    try:
        reply = _reply(session)
    except Exception:
        store.delete(session.session_id)
        raise
    return StartReply(**reply.model_dump())


# VoiceOS remote integration: the MCP tools in voice.py, served at /mcp on this same app.
app.router.routes.extend(voice.routes)
