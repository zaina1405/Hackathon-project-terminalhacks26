"""Session storage. In memory for now, so sessions vanish on restart.

Swap this for Supabase (or any DB) later without touching main.py: keep the same functions.
"""

import uuid
from datetime import datetime, timezone

from .schemas import Session

_sessions: dict[str, Session] = {}


def create(topic: str, source_material: str | None, channel: str) -> Session:
    session = Session(
        session_id=uuid.uuid4().hex[:12],
        topic=topic,
        source_material=source_material,
        channel=channel,
        created_at=datetime.now(timezone.utc),
    )
    _sessions[session.session_id] = session
    return session


def get(session_id: str) -> Session | None:
    return _sessions.get(session_id)


def recent(limit: int = 20) -> list[Session]:
    return sorted(_sessions.values(), key=lambda s: s.created_at, reverse=True)[:limit]
