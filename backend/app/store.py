"""Session storage. In memory for now, so sessions vanish on restart.

Swap this for Supabase (or any DB) later without touching main.py: keep the same functions.
"""

import threading
import uuid
from datetime import datetime, timezone

from .schemas import Session

_sessions: dict[str, Session] = {}
# Sync routes run in a thread pool, so guard the dict: iterating it while another
# request inserts raises "dictionary changed size during iteration".
_lock = threading.Lock()

# Keep memory bounded on a long demo day: drop the oldest session past this many.
MAX_SESSIONS = 200


def create(
    topic: str,
    source_material: str | None,
    channel: str,
    persona: str = "kid",
    mode: str = "teach",
    personality: str | None = None,
    level: str | None = None,
) -> Session:
    session = Session(
        session_id=uuid.uuid4().hex[:12],
        topic=topic,
        source_material=source_material,
        channel=channel,
        persona=persona,
        mode=mode,
        personality=personality,
        level=level,
        created_at=datetime.now(timezone.utc),
    )
    with _lock:
        for s in _sessions.values():
            s.voice_active = False
        session.voice_active = True
        _sessions[session.session_id] = session
        if len(_sessions) > MAX_SESSIONS:
            oldest = min(_sessions.values(), key=lambda s: s.created_at)
            _sessions.pop(oldest.session_id, None)
    return session


def activate(session_id: str) -> Session | None:
    """Make this the session voice commands use. Only one is active at a time."""
    with _lock:
        target = _sessions.get(session_id)
        if target is None:
            return None
        for s in _sessions.values():
            s.voice_active = s is target
        return target


def active() -> Session | None:
    """The session voice commands use: the activated one, else the newest."""
    with _lock:
        chosen = next((s for s in _sessions.values() if s.voice_active), None)
        if chosen is None and _sessions:
            chosen = max(_sessions.values(), key=lambda s: s.created_at)
        return chosen


def get(session_id: str) -> Session | None:
    with _lock:
        return _sessions.get(session_id)


def delete(session_id: str) -> None:
    with _lock:
        _sessions.pop(session_id, None)


def recent(limit: int = 20) -> list[Session]:
    with _lock:
        sessions = list(_sessions.values())
    return sorted(sessions, key=lambda s: s.created_at, reverse=True)[: max(0, limit)]


def clear() -> None:
    """Drop every session. Used by the tests."""
    with _lock:
        _sessions.clear()
