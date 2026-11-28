"""The VoiceOS tools, called in-process the way the hosted /mcp endpoint runs them."""

import asyncio
from types import SimpleNamespace

from app import store, voice


def run(coro):
    return asyncio.run(coro)


def test_full_voice_session_shows_up_for_the_web_app():
    ctx = SimpleNamespace(session=object())

    opener = run(voice.start_teaching("Photosynthesis", ctx))
    assert opener
    assert run(voice.teach("Plants use sunlight to make sugar.", ctx))
    assert run(voice.get_hint(ctx))
    summary = run(voice.finish_and_score(ctx))
    assert "out of 100" in summary

    [session] = store.recent()
    assert session.channel == "voiceos"
    assert session.phase == "finished"


def test_each_connection_has_its_own_session():
    a, b = SimpleNamespace(session=object()), SimpleNamespace(session=object())
    run(voice.start_teaching("Gravity", a))
    assert "No session" in run(voice.teach("hi", b))


def test_tools_without_a_session_say_so():
    ctx = SimpleNamespace(session=object())
    assert "No session" in run(voice.get_hint(ctx))
    assert "No session" in run(voice.finish_and_score(ctx))


def test_mcp_endpoint_is_mounted(client):
    paths = {getattr(r, "path", None) for r in client.app.routes}
    assert "/mcp" in paths


def test_continue_session_picks_up_the_website_session(client):
    sid = client.post("/sessions", json={"topic": "Mitosis"}).json()["session_id"]
    ctx = SimpleNamespace(session=object())
    assert "Mitosis" in run(voice.continue_session(ctx))
    run(voice.teach("Cells split in two.", ctx))
    assert client.get(f"/sessions/{sid}").json()["turns"][-2]["text"] == "Cells split in two."
