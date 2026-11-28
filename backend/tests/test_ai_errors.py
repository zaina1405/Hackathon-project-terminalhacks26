"""When OpenAI fails, the API answers 502 with a readable message and leaves the session as it was."""

from types import SimpleNamespace

import httpx
import openai
import pytest
from fastapi.testclient import TestClient

from app import config, store, tutor
from app.main import app

_REQUEST = httpx.Request("POST", "https://api.openai.com/v1/chat/completions")


def _status_error(cls, status: int):
    return cls("boom", response=httpx.Response(status, request=_REQUEST), body=None)


class Failing:
    """client.chat.completions that raises on every call."""

    def __init__(self, exc):
        self.exc = exc

    def create(self, **_):
        raise self.exc

    def parse(self, **_):
        raise self.exc


@pytest.fixture
def api():
    # Server errors become responses, not exceptions raised into the test.
    with TestClient(app, raise_server_exceptions=False) as test_client:
        yield test_client


def fail_with(monkeypatch, exc):
    monkeypatch.setattr(config, "MOCK_LLM", False)
    fake = SimpleNamespace(chat=SimpleNamespace(completions=Failing(exc)))
    monkeypatch.setattr(tutor, "_client", fake)


@pytest.mark.parametrize(
    ("exc", "needle"),
    [
        (_status_error(openai.AuthenticationError, 401), "OPENAI_API_KEY"),
        (_status_error(openai.NotFoundError, 404), "AI_MODEL"),
        (_status_error(openai.RateLimitError, 429), "rate limit"),
        (openai.APIConnectionError(request=_REQUEST), "reach OpenAI"),
    ],
)
def test_start_failure_is_a_502_with_a_message(api, monkeypatch, exc, needle):
    fail_with(monkeypatch, exc)
    r = api.post("/sessions", json={"topic": "Gravity"})
    assert r.status_code == 502
    assert needle in r.json()["detail"]
    assert store.recent() == []  # the half-started session is dropped


def test_failed_turn_is_rolled_back(api, monkeypatch):
    session_id = api.post("/sessions", json={"topic": "Gravity"}).json()["session_id"]
    before = api.get(f"/sessions/{session_id}").json()

    fail_with(monkeypatch, _status_error(openai.RateLimitError, 429))
    r = api.post(f"/sessions/{session_id}/turns", json={"text": "Mass attracts mass."})
    assert r.status_code == 502

    after = api.get(f"/sessions/{session_id}").json()
    assert after["turns"] == before["turns"]
    assert after["phase"] == before["phase"]


def test_failed_hint_does_not_escalate(api, monkeypatch):
    session_id = api.post("/sessions", json={"topic": "Gravity"}).json()["session_id"]
    fail_with(monkeypatch, openai.APIConnectionError(request=_REQUEST))
    assert api.post(f"/sessions/{session_id}/hint").status_code == 502

    monkeypatch.setattr(config, "MOCK_LLM", True)
    assert api.post(f"/sessions/{session_id}/hint").json()["level"] == 1


def test_refused_score_is_a_502_and_can_be_retried(api, monkeypatch):
    session_id = api.post("/sessions", json={"topic": "Gravity"}).json()["session_id"]
    api.post(f"/sessions/{session_id}/turns", json={"text": "Mass attracts mass."})

    monkeypatch.setattr(config, "MOCK_LLM", False)
    refused = SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(parsed=None, refusal="no"))])
    completions = SimpleNamespace(parse=lambda **_: refused)
    monkeypatch.setattr(tutor, "_client", SimpleNamespace(chat=SimpleNamespace(completions=completions)))
    r = api.post(f"/sessions/{session_id}/finish")
    assert r.status_code == 502
    assert "score" in r.json()["detail"]

    monkeypatch.setattr(config, "MOCK_LLM", True)
    assert api.post(f"/sessions/{session_id}/finish").status_code == 200
