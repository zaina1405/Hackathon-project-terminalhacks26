"""Claude calls: the confused student's replies and the final preparedness score."""

import anthropic

from . import config, prompts
from .schemas import Lesson, ScoreReport, Session

_client: anthropic.Anthropic | None = None


def client() -> anthropic.Anthropic:
    global _client
    if _client is None:
        _client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY from the environment
    return _client


OPENER = "(The session is starting. Greet the user and ask them to start teaching you {topic}.)"


def _history(session: Session) -> list[dict]:
    """Map the transcript to Claude messages: the user is the teacher, Claude is the student."""
    messages = [{"role": "user", "content": OPENER.format(topic=session.topic)}]
    for turn in session.turns:
        role = "user" if turn.role == "teacher" else "assistant"
        messages.append({"role": role, "content": turn.text})
    return messages


def student_reply(session: Session) -> str:
    """Return Sam's next line, given the transcript so far (ending on a teacher turn or empty)."""
    if config.MOCK_LLM:
        return _mock_student(session)

    phase_text = prompts.QUIZ_PHASE if session.phase == "quiz" else prompts.LEARNING_PHASE
    system = prompts.STUDENT_SYSTEM.format(
        topic=session.topic,
        source_block=prompts.source_block(session.source_material),
        phase=session.phase,
        phase_instructions=phase_text,
    )
    response = client().beta.messages.create(
        model=config.CLAUDE_MODEL,
        max_tokens=1024,
        system=system,
        messages=_history(session),
        output_config={"effort": config.STUDENT_EFFORT},
        # If a safety classifier declines, retry on a fallback model instead of failing the turn.
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",
    )
    if response.stop_reason == "refusal":
        return "Hmm, I got a bit lost there. Can you explain that part another way?"
    text = "".join(b.text for b in response.content if b.type == "text").strip()
    return text or "Sorry, could you say that again?"


def score(session: Session) -> ScoreReport:
    """Grade the teaching session and return the preparedness report."""
    if config.MOCK_LLM:
        return _mock_score(session)

    transcript = "\n".join(
        f"{'STUDENT (the user)' if t.role == 'teacher' else 'SAM'}: {t.text}" for t in session.turns
    )
    response = client().messages.parse(
        model=config.CLAUDE_MODEL,
        max_tokens=16000,
        system=prompts.SCORING_SYSTEM.format(
            topic=session.topic, source_block=prompts.source_block(session.source_material)
        ),
        messages=[{"role": "user", "content": f"<transcript>\n{transcript}\n</transcript>"}],
        output_format=ScoreReport,
    )
    if response.stop_reason == "refusal" or response.parsed_output is None:
        raise RuntimeError("Scoring did not return a report")
    report = response.parsed_output
    for field in ("overall", "accuracy", "completeness", "handling_questions"):
        setattr(report, field, max(0, min(100, getattr(report, field))))
    return report


def lesson(session: Session) -> Lesson:
    """Short lesson for "learn" mode, shown before the user teaches it back."""
    if config.MOCK_LLM:
        return _mock_lesson(session)
    response = client().messages.parse(
        model=config.CLAUDE_MODEL,
        max_tokens=4000,
        system=prompts.LESSON_SYSTEM.format(
            topic=session.topic, source_block=prompts.source_block(session.source_material)
        ),
        messages=[{"role": "user", "content": f"Write the lesson on {session.topic}."}],
        output_format=Lesson,
    )
    if response.stop_reason == "refusal" or response.parsed_output is None:
        return _mock_lesson(session)
    return response.parsed_output


# Mock mode: lets the frontend and VoiceOS wiring be built and demoed without an API key.

_MOCK_QUESTIONS = [
    "Oh cool, I've never really gotten {topic}. Where should we start?",
    "Wait, why does that happen? What's actually causing it?",
    "Can you give me a real example of that?",
    "Okay, how does that connect to what you said at the start?",
    "So if I got it right, it basically just happens by itself? Is that right?",
    "What would happen if that step didn't happen at all?",
]


def _mock_student(session: Session) -> str:
    teacher_turns = sum(1 for t in session.turns if t.role == "teacher")
    line = _MOCK_QUESTIONS[min(teacher_turns, len(_MOCK_QUESTIONS) - 1)]
    return line.format(topic=session.topic)


def _mock_score(session: Session) -> ScoreReport:
    from .schemas import Gap

    teacher_turns = [t.text for t in session.turns if t.role == "teacher"]
    base = min(90, 30 + 10 * len(teacher_turns))
    return ScoreReport(
        overall=base,
        accuracy=base,
        completeness=max(0, base - 15),
        handling_questions=max(0, base - 5),
        strengths=["(mock) You kept going and answered every question."],
        gaps=[
            Gap(
                quote=teacher_turns[0] if teacher_turns else "(not covered)",
                issue="(mock) This is placeholder feedback from MOCK_LLM mode.",
                fix="Set ANTHROPIC_API_KEY and MOCK_LLM=false for real grading.",
            )
        ],
        summary=f"(mock) You taught {session.topic} over {len(teacher_turns)} turns. "
        "Real scoring runs once an API key is set.",
    )


def _mock_lesson(session: Session) -> Lesson:
    lines = [
        l.strip(" -*#\t")
        for l in (session.source_material or "").splitlines()
        if 20 <= len(l.strip()) <= 180
    ][:4]
    return Lesson(
        title=f"Quick lesson: {session.topic}",
        points=lines
        or [
            f"What {session.topic} is, in one plain sentence.",
            "The main parts or steps, in order.",
            "Why it matters, with one real-world example.",
            "The most common mistake people make about it.",
        ],
    )
