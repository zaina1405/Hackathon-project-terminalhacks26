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


def _get_or_404(session_id: str) -> Session:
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
            file_text, _skipped = await uploads.read_files(files)
            notes = form.get("source_material")
            data = {
                "topic": form.get("topic") or "",
                "source_material": uploads.combine(notes if isinstance(notes, str) else None, file_text),
                "channel": form.get("channel") or "web",
                "persona": form.get("persona") or "kid",
                "mode": form.get("mode") or "teach",
            }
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
    session = store.create(body.topic, body.source_material, body.channel, body.persona, body.mode)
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
    if not any(turn.role == "teacher" for turn in session.turns):
        raise HTTPException(400, "Teach at least one turn before finishing")
    session.score = tutor.score(session)
    session.phase = "finished"
    return session.score


# VoiceOS remote integration: the MCP tools in voice.py, served at /mcp on this same app.
app.router.routes.extend(voice.routes)
