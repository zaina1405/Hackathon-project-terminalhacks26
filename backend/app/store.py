"""Session storage. In memory for now, so sessions vanish on restart.

Swap this for Supabase (or any DB) later without touching main.py: keep the same functions.
"""

import uuid
from datetime import datetime, timezone

from .schemas import Session

_sessions: dict[str, Session] = {}

# Keep memory bounded on a long demo day: drop the oldest session past this many.
MAX_SESSIONS = 200


def create(
    topic: str,
    source_material: str | None,
    channel: str,
    persona: str = "kid",
    mode: str = "teach",
) -> Session:
    session = Session(
        session_id=uuid.uuid4().hex[:12],
        topic=topic,
        source_material=source_material,
        channel=channel,
        persona=persona,
        mode=mode,
        created_at=datetime.now(timezone.utc),
    )
    _sessions[session.session_id] = session
    if len(_sessions) > MAX_SESSIONS:
        oldest = min(_sessions.values(), key=lambda s: s.created_at)
        _sessions.pop(oldest.session_id, None)
    return session


def get(session_id: str) -> Session | None:
    return _sessions.get(session_id)


def delete(session_id: str) -> None:
    _sessions.pop(session_id, None)


def recent(limit: int = 20) -> list[Session]:
    return sorted(_sessions.values(), key=lambda s: s.created_at, reverse=True)[: max(0, limit)]


def clear() -> None:
    """Drop every session. Used by the tests."""
    _sessions.clear()
