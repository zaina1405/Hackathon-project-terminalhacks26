"""The real (non-mock) Claude path, with a fake client: no network, no API key.

Covers the request we send, how Sam's text is extracted, the refusal fallback, and
the score clamping that keeps the UI's 0-100 bars sane.
"""

from types import SimpleNamespace

import pytest

from app import config, store, tutor
from app.schemas import Gap, ScoreReport


class FakeMessages:
    """Stands in for client.beta.messages and client.messages."""

    def __init__(self, response=None, parsed=None):
        self.response = response
        self.parsed = parsed
        self.calls: list[dict] = []

    def create(self, **kwargs):
        self.calls.append(kwargs)
        return self.response

    def parse(self, **kwargs):
        self.calls.append(kwargs)
        return self.parsed


@pytest.fixture
def real_calls(monkeypatch):
    """Turn off mock mode and hand back a hook to install a fake client."""

    monkeypatch.setattr(config, "MOCK_LLM", False)

    def install(messages: FakeMessages) -> FakeMessages:
        fake = SimpleNamespace(beta=SimpleNamespace(messages=messages), messages=messages)
        monkeypatch.setattr(tutor, "_client", fake)
        return messages

    return install


def text_response(text: str, stop_reason: str = "end_turn"):
    return SimpleNamespace(
        stop_reason=stop_reason,
        content=[SimpleNamespace(type="text", text=text)],
    )


def test_student_reply_sends_the_expected_request(real_calls):
    messages = real_calls(FakeMessages(response=text_response("  Why is that?  ")))
    session = store.create("Photosynthesis", "Chlorophyll absorbs light.", "voiceos")

    assert tutor.student_reply(session) == "Why is that?"

    call = messages.calls[0]
    assert call["model"] == config.CLAUDE_MODEL
    assert call["output_config"] == {"effort": config.STUDENT_EFFORT}
    assert call["fallbacks"] == "default"
    assert call["betas"]
    assert "Photosynthesis" in call["system"]
    assert "Chlorophyll absorbs light." in call["system"]
    assert call["messages"][0]["role"] == "user"


def test_student_reply_uses_the_quiz_prompt_in_quiz_phase(real_calls):
    messages = real_calls(FakeMessages(response=text_response("So it's automatic?")))
    session = store.create("Photosynthesis", None, "web")
    session.phase = "quiz"

    tutor.student_reply(session)

    assert "checking yourself" in messages.calls[0]["system"].lower()


def test_student_reply_survives_a_refusal(real_calls):
    real_calls(FakeMessages(response=text_response("", stop_reason="refusal")))
    session = store.create("T", None, "web")

    assert "another way" in tutor.student_reply(session).lower()


def test_student_reply_survives_empty_content(real_calls):
    real_calls(FakeMessages(response=SimpleNamespace(stop_reason="end_turn", content=[])))
    session = store.create("T", None, "web")

    assert tutor.student_reply(session)


def test_score_clamps_out_of_range_numbers(real_calls):
    wild = ScoreReport(
        overall=140,
        accuracy=-5,
        completeness=50,
        handling_questions=101,
        strengths=["Clear inputs and outputs"],
        gaps=[Gap(quote="it just happens", issue="vague", fix="chlorophyll absorbs light")],
        summary="Solid start.",
    )
    messages = real_calls(FakeMessages(parsed=SimpleNamespace(parsed_output=wild, stop_reason="end_turn")))
    session = store.create("Photosynthesis", None, "web")

    report = tutor.score(session)

    assert report is wild
    assert (report.overall, report.accuracy) == (100, 0)
    assert (report.completeness, report.handling_questions) == (50, 100)
    assert messages.calls[0]["output_format"] is ScoreReport


def test_score_raises_when_no_report_comes_back(real_calls):
    real_calls(FakeMessages(parsed=SimpleNamespace(parsed_output=None, stop_reason="end_turn")))
    session = store.create("T", None, "web")

    with pytest.raises(RuntimeError):
        tutor.score(session)
