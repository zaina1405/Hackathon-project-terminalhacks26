"""HTTP API for the web app and the VoiceOS MCP server. Run: uvicorn app.main:app --reload"""

from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError
from starlette.datastructures import UploadFile

from . import config, store, tutor, uploads
from .schemas import (
    ScoreReport,
    Session,
    StartReply,
    StartSessionRequest,
    StudentReply,
    TeachRequest,
    Turn,
)

app = FastAPI(title="Teach-back tutor API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _now() -> datetime:
    return datetime.now(timezone.utc)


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
        turn_count=sum(1 for t in session.turns if t.role == "teacher"),
        phase=session.phase,
    )


@app.get("/health")
def health() -> dict:
    return {"ok": True, "mock_llm": config.MOCK_LLM, "model": config.CLAUDE_MODEL}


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
                "mode": form.get("mode") or "teach",
            }
        else:
            data = await request.json()
        return StartSessionRequest.model_validate(data)
    except ValidationError as e:
        raise RequestValidationError(e.errors()) from e
    except ValueError as e:  # body that isn't valid JSON
        raise HTTPException(400, "Send JSON or a form") from e


@app.post("/sessions", response_model=StartReply)
async def start_session(request: Request) -> StartReply:
    """Start teaching a topic. Returns Sam's opening line, plus a short lesson in "learn" mode."""
    body = await _start_body(request)
    session = store.create(body.topic, body.source_material, body.channel)
    lesson = await run_in_threadpool(tutor.lesson, session) if body.mode == "learn" else None
    reply = await run_in_threadpool(_reply, session)
    return StartReply(**reply.model_dump(), lesson=lesson)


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
    session.turns.append(Turn(role="teacher", text=body.text, at=_now()))
    teacher_turns = sum(1 for t in session.turns if t.role == "teacher")
    if teacher_turns >= config.TURNS_BEFORE_QUIZ:
        session.phase = "quiz"
    return _reply(session)


@app.post("/sessions/{session_id}/finish", response_model=ScoreReport)
def finish(session_id: str) -> ScoreReport:
    """End the session and grade it. Calling it again returns the same report."""
    session = _get_or_404(session_id)
    if session.score is not None:
        return session.score
    if not any(t.role == "teacher" for t in session.turns):
        raise HTTPException(400, "Teach at least one turn before finishing")
    session.score = tutor.score(session)
    session.phase = "finished"
    return session.score
