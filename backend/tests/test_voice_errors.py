"""The VoiceOS tools when things go wrong: lost sessions, odd spoken values, a backend that's down."""

import asyncio
from types import SimpleNamespace

import httpx
import pytest

from app import store, voice


def run(coro):
    return asyncio.run(coro)


@pytest.fixture
def ctx():
    return SimpleNamespace(session=object())


def test_hosted_mode_calls_the_api_in_process():
    # Not the TUTOR_API_URL from backend/.env, which only the local stdio script uses.
    assert voice.API_URL == ""


def test_session_lost_on_restart_is_forgotten(ctx):
    run(voice.start_teaching("Gravity", ctx))
    store.clear()  # what a backend restart does to in-memory sessions

    with pytest.raises(RuntimeError, match="session has ended"):
        run(voice.teach("Mass attracts mass.", ctx))
    # Not stuck: the next command asks for a topic instead of failing again.
    assert "No session" in run(voice.teach("Mass attracts mass.", ctx))
    assert run(voice.start_teaching("Gravity", ctx))


def test_session_finished_in_the_web_app_is_forgotten(ctx, client):
    run(voice.start_teaching("Gravity", ctx))
    run(voice.teach("Mass attracts mass.", ctx))
    client.post(f"/sessions/{voice._current(ctx)}/finish")

    with pytest.raises(RuntimeError, match="session has ended"):
        run(voice.get_hint(ctx))
    assert voice._current(ctx) is None


def test_spoken_persona_and_mode_are_normalised(ctx):
    run(voice.start_teaching("Gravity", ctx, persona="Professor", mode="LEARN"))
    session = store.get(voice._current(ctx))
    assert (session.persona, session.mode) == ("professor", "learn")

    run(voice.start_teaching("Gravity", ctx, persona="like I'm five", mode=""))
    session = store.get(voice._current(ctx))
    assert (session.persona, session.mode) == ("kid", "teach")


def test_backend_error_detail_is_what_voiceos_reads(ctx):
    run(voice.start_teaching("Gravity", ctx))
    with pytest.raises(RuntimeError, match="Teach at least one turn"):
        run(voice.finish_and_score(ctx))


def test_unreachable_backend_gives_a_spoken_reason(ctx, monkeypatch):
    def down(request):
        raise httpx.ConnectError("refused", request=request)

    monkeypatch.setattr(voice, "API_URL", "http://tutor.invalid")
    monkeypatch.setattr(
        voice, "_client", lambda: httpx.AsyncClient(transport=httpx.MockTransport(down), base_url=voice.API_URL)
    )
    with pytest.raises(RuntimeError, match="Can't reach the tutor"):
        run(voice.start_teaching("Gravity", ctx))


def test_score_with_no_gaps_reads_cleanly(ctx, monkeypatch):
    report = {"overall": 95, "summary": "Great job.", "gaps": []}

    async def fake_post(path, body=None, ctx=None):
        return report

    voice._sessions[voice._key(ctx)] = "abc"
    monkeypatch.setattr(voice, "_post", fake_post)
    line = run(voice.finish_and_score(ctx))
    assert "review" not in line
    assert line.endswith("The full report is in the web app.")
