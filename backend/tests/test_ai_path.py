"""The real (non-mock) OpenAI path, with a fake client: no network, no API key.

Covers the request we send, how Sam's text is extracted, the refusal fallback, and
the score clamping that keeps the UI's 0-100 bars sane.
"""

from types import SimpleNamespace

import pytest

from app import config, store, tutor
from app.schemas import Gap, Lesson, ScoreReport


class FakeCompletions:
    """Stands in for client.chat.completions."""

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

    def install(completions: FakeCompletions) -> FakeCompletions:
        fake = SimpleNamespace(chat=SimpleNamespace(completions=completions))
        monkeypatch.setattr(tutor, "_client", fake)
        return completions

    return install


def chat_response(content: str | None, refusal: str | None = None):
    message = SimpleNamespace(content=content, refusal=refusal)
    return SimpleNamespace(choices=[SimpleNamespace(message=message)])


def parsed_response(parsed, refusal: str | None = None):
    message = SimpleNamespace(parsed=parsed, refusal=refusal)
    return SimpleNamespace(choices=[SimpleNamespace(message=message)])


def test_student_reply_sends_the_expected_request(real_calls, monkeypatch):
    monkeypatch.setattr(config, "STUDENT_EFFORT", "")
    calls = real_calls(FakeCompletions(response=chat_response("  Why is that?  ")))
    session = store.create("Photosynthesis", "Chlorophyll absorbs light.", "voiceos")

    assert tutor.student_reply(session) == "Why is that?"

    call = calls.calls[0]
    assert call["model"] == config.AI_MODEL
    assert "reasoning_effort" not in call
    system = call["messages"][0]
    assert system["role"] == "system"
    assert "Photosynthesis" in system["content"]
    assert "Chlorophyll absorbs light." in system["content"]
    assert call["messages"][1]["role"] == "user"


def test_student_reply_sends_effort_when_set(real_calls, monkeypatch):
    monkeypatch.setattr(config, "STUDENT_EFFORT", "low")
    calls = real_calls(FakeCompletions(response=chat_response("Okay!")))
    tutor.student_reply(store.create("T", None, "web"))
    assert calls.calls[0]["reasoning_effort"] == "low"


def test_student_reply_uses_the_quiz_prompt_in_quiz_phase(real_calls):
    calls = real_calls(FakeCompletions(response=chat_response("So it's automatic?")))
    session = store.create("Photosynthesis", None, "web")
    session.phase = "quiz"

    tutor.student_reply(session)

    assert "checking yourself" in calls.calls[0]["messages"][0]["content"].lower()


def test_student_reply_survives_a_refusal(real_calls):
    real_calls(FakeCompletions(response=chat_response(None, refusal="no")))
    session = store.create("T", None, "web")

    assert "another way" in tutor.student_reply(session).lower()


def test_student_reply_survives_empty_content(real_calls):
    real_calls(FakeCompletions(response=chat_response(None)))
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
    calls = real_calls(FakeCompletions(parsed=parsed_response(wild)))
    session = store.create("Photosynthesis", None, "web")

    report = tutor.score(session)

    assert report is wild
    assert (report.overall, report.accuracy) == (100, 0)
    assert (report.completeness, report.handling_questions) == (50, 100)
    assert calls.calls[0]["response_format"] is ScoreReport


def test_score_raises_when_no_report_comes_back(real_calls):
    real_calls(FakeCompletions(parsed=parsed_response(None)))
    session = store.create("T", None, "web")

    with pytest.raises(tutor.AIUnavailable):
        tutor.score(session)


def test_lesson_falls_back_on_refusal(real_calls):
    real_calls(FakeCompletions(parsed=parsed_response(None, refusal="no")))
    lesson = tutor.lesson(store.create("Gravity", None, "web"))
    assert lesson.title and lesson.points


def test_lesson_uses_the_model_output(real_calls):
    out = Lesson(title="Quick lesson: Gravity", points=["Mass attracts mass."])
    calls = real_calls(FakeCompletions(parsed=parsed_response(out)))
    assert tutor.lesson(store.create("Gravity", None, "web")) is out
    assert calls.calls[0]["response_format"] is Lesson


def test_student_prompt_uses_the_professor_persona(real_calls):
    calls = real_calls(FakeCompletions(response=chat_response("Define your terms.")))
    session = store.create("Photosynthesis", None, "voiceos", persona="professor")

    tutor.student_reply(session)

    assert "Professor Sam" in calls.calls[0]["messages"][0]["content"]


def test_hint_sends_the_level_kind_and_persona(real_calls):
    calls = real_calls(FakeCompletions(response=chat_response("What has to happen first?")))
    session = store.create("Photosynthesis", None, "voiceos", persona="professor")

    assert tutor.hint(session, 1) == "What has to happen first?"

    system = calls.calls[0]["messages"][0]["content"]
    assert "Professor Sam" in system
    assert "level 1 of 3" in system
    assert "NUDGE" in system


def test_hint_level_three_asks_for_a_reveal(real_calls):
    calls = real_calls(FakeCompletions(response=chat_response("It's chlorophyll.")))
    tutor.hint(store.create("Photosynthesis", None, "web"), 3)
    assert "REVEAL" in calls.calls[0]["messages"][0]["content"]


def test_hint_survives_a_refusal(real_calls):
    real_calls(FakeCompletions(response=chat_response(None, refusal="no")))
    assert tutor.hint(store.create("T", None, "web"), 1)


def test_lesson_falls_back_to_the_notes_when_the_model_refuses(real_calls):
    real_calls(FakeCompletions(parsed=parsed_response(None, refusal="no")))
    session = store.create("Photosynthesis", "Chlorophyll in chloroplasts absorbs light energy.", "web")

    lesson = tutor.lesson(session)

    assert any("Chlorophyll" in point for point in lesson.points)
