"""HTTP API for the web app and the VoiceOS MCP server. Run: uvicorn app.main:app --reload"""

from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from . import config, store, tutor
from .schemas import (
    ScoreReport,
    Session,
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


@app.post("/sessions", response_model=StudentReply)
def start_session(body: StartSessionRequest) -> StudentReply:
    """Start teaching a topic. Returns the student's opening line."""
    session = store.create(body.topic, body.source_material, body.channel)
    return _reply(session)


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
