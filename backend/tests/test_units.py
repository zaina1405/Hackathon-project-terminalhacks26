"""Unit tests for the pieces behind the API: mock-mode rule, the store, and prompt history."""

from datetime import datetime, timezone

from app import store, tutor
from app.config import mock_mode
from app.schemas import Session, Turn


def now() -> datetime:
    return datetime.now(timezone.utc)


# config.mock_mode: the bug this suite exists to prevent.


def test_missing_key_forces_mock_even_when_the_flag_says_false():
    assert mock_mode("", "false") is True
    assert mock_mode("", None) is True


def test_a_key_means_real_calls_unless_the_flag_forces_mock():
    assert mock_mode("sk-ant-test", None) is False
    assert mock_mode("sk-ant-test", "false") is False
    assert mock_mode("sk-ant-test", "true") is True


# store: bounded memory and read order.


def test_store_drops_the_oldest_sessions_past_the_cap():
    ids = [store.create(f"Topic {i}", None, "web").session_id for i in range(store.MAX_SESSIONS + 3)]

    assert len(store.recent(limit=store.MAX_SESSIONS + 10)) == store.MAX_SESSIONS
    assert ids[-1] in {s.session_id for s in store.recent(limit=store.MAX_SESSIONS)}
    assert ids[0] not in {s.session_id for s in store.recent(limit=store.MAX_SESSIONS)}


def test_recent_returns_newest_first_and_honours_the_limit():
    first = store.create("First", None, "web").session_id
    second = store.create("Second", None, "voiceos").session_id

    assert [s.session_id for s in store.recent(limit=2)] == [second, first]
    assert [s.session_id for s in store.recent(limit=1)] == [second]
    assert store.recent(limit=0) == []


# tutor: the transcript Claude sees must read as a conversation.


def test_history_maps_teacher_to_user_and_sam_to_assistant():
    session = Session(session_id="abc", topic="Photosynthesis", channel="web", created_at=now())
    session.turns = [
        Turn(role="student", text="opener", at=now()),
        Turn(role="teacher", text="uses sunlight", at=now()),
        Turn(role="student", text="why?", at=now()),
        Turn(role="teacher", text="because chlorophyll", at=now()),
    ]

    messages = tutor._history(session)

    assert [m["role"] for m in messages] == ["user", "assistant", "user", "assistant", "user"]
    assert messages[-1]["content"] == "because chlorophyll"
    # The very first message has to tell Sam which topic it is being taught.
    assert "Photosynthesis" in messages[0]["content"]


def test_history_merges_consecutive_turns_with_the_same_role():
    session = Session(session_id="abc", topic="Photosynthesis", channel="web", created_at=now())
    session.turns = [
        Turn(role="student", text="opener", at=now()),
        Turn(role="student", text="here's a hint", at=now()),
        Turn(role="teacher", text="okay so", at=now()),
    ]

    messages = tutor._history(session)

    roles = [m["role"] for m in messages]
    assert all(a != b for a, b in zip(roles, roles[1:]))
    # Opener and the first student turn are both "user", so they arrive as one message.
    assert roles == ["user", "assistant", "user"]
    assert "opener" in messages[1]["content"]
    assert "here's a hint" in messages[1]["content"]


def test_mock_scoring_always_lands_in_range():
    session = store.create("T", None, "web")

    report = tutor.score(session)

    for field in ("overall", "accuracy", "completeness", "handling_questions"):
        assert 0 <= getattr(report, field) <= 100


# tutor.key_points: what a lesson falls back to when there is no model available.


def test_key_points_keeps_only_short_meaningful_lines():
    text = (
        "# Heading\n"
        "Short.\n"
        "The light reactions split water and release oxygen.\n"
        + "x" * 200
    )

    assert tutor.key_points(text) == ["The light reactions split water and release oxygen."]


def test_key_points_stops_at_the_limit():
    text = "\n".join(f"Study point number {i} with enough words in it." for i in range(10))

    assert len(tutor.key_points(text, max_points=3)) == 3
