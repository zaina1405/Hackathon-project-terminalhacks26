"""Claude calls: the student's turns, hints, the pre-lesson, and the final score."""

import re

import anthropic

from . import config, prompts
from .schemas import Lesson, ScoreReport, Session

# Hint escalation, in order: a question, then the missing concept, then the answer.
HINT_KINDS = {1: "nudge", 2: "hint", 3: "reveal"}

_client: anthropic.Anthropic | None = None


def client() -> anthropic.Anthropic:
    global _client
    if _client is None:
        _client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY from the environment
    return _client


OPENER = "(The session is starting. Greet the user and ask them to start teaching you {topic}.)"

# Same idea as keyPoints() in the frontend: short, meaningful lines worth studying.
_SENTENCE_SPLIT = re.compile(r"\n+|(?<=[.!?])\s+")
_LEADING_MARKERS = re.compile(r"^[#*\d.\-\s]+")


def _history(session: Session) -> list[dict]:
    """Map the transcript to Claude messages: the user is the teacher, Claude is the student.

    Consecutive turns with the same role are merged: the API wants a clean back-and-forth,
    and Sam can speak twice in a row (for example after two hint requests).
    """
    messages: list[dict] = []

    def add(role: str, text: str) -> None:
        if messages and messages[-1]["role"] == role:
            messages[-1]["content"] += f"\n{text}"
        else:
            messages.append({"role": role, "content": text})

    add("user", OPENER.format(topic=session.topic))
    for turn in session.turns:
        add("user" if turn.role == "teacher" else "assistant", turn.text)
    return messages


def _ask(system: str, messages: list[dict], max_tokens: int, fallback: str) -> str:
    """One short spoken-style reply. Falls back to a safe line rather than failing the turn."""
    response = client().beta.messages.create(
        model=config.CLAUDE_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=messages,
        output_config={"effort": config.STUDENT_EFFORT},
        # If a safety classifier declines, retry on a fallback model instead of failing the turn.
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",
    )
    if response.stop_reason == "refusal":
        return fallback
    text = "".join(block.text for block in response.content if block.type == "text").strip()
    return text or fallback


def student_reply(session: Session) -> str:
    """Return the student's next line, given the transcript so far (ending on a teacher turn or empty)."""
    if config.MOCK_LLM:
        return _mock_student(session)

    phase_text = prompts.QUIZ_PHASE if session.phase == "quiz" else prompts.LEARNING_PHASE
    system = prompts.STUDENT_SYSTEM.format(
        persona=prompts.persona_prompt(session.persona),
        topic=session.topic,
        source_block=prompts.source_block(session.source_material),
        phase=session.phase,
        phase_instructions=phase_text,
    )
    return _ask(
        system,
        _history(session),
        max_tokens=1024,
        fallback="Hmm, I got a bit lost there. Can you explain that part another way?",
    )


def hint(session: Session, level: int) -> str:
    """One hint in character. Level 1 nudges, 2 names the missing piece, 3 reveals it."""
    kind = HINT_KINDS[level]
    if config.MOCK_LLM:
        return _mock_hint(session, level)

    system = prompts.HINT_SYSTEM.format(
        persona=prompts.persona_prompt(session.persona),
        topic=session.topic,
        level=level,
        kind_instructions=prompts.HINT_KIND_INSTRUCTIONS[kind],
    )
    return _ask(
        system,
        _history(session),
        max_tokens=512,
        fallback="I'm still stuck. Can you try explaining that step again, a bit slower?",
    )


def lesson(session: Session) -> Lesson:
    """The short brief shown before teaching in `mode="learn"`."""
    if config.MOCK_LLM:
        return _heuristic_lesson(session)

    system = prompts.LESSON_SYSTEM.format(
        topic=session.topic,
        source_block=prompts.source_block(session.source_material),
        grounding=prompts.LESSON_GROUNDING["material" if session.source_material else "topic"],
    )
    try:
        response = client().messages.parse(
            model=config.CLAUDE_MODEL,
            max_tokens=1024,
            system=system,
            messages=[{"role": "user", "content": f"Write the study brief for {session.topic}."}],
            output_format=Lesson,
        )
        parsed = response.parsed_output
    except Exception:
        # The lesson is a nice-to-have: never fail starting a session because of it.
        parsed = None
    if parsed is None or not parsed.points:
        return _heuristic_lesson(session)
    return parsed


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
            persona_label=prompts.PERSONA_LABELS.get(session.persona, "confused learner"),
            topic=session.topic,
            source_block=prompts.source_block(session.source_material),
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


def key_points(text: str, max_points: int = 4) -> list[str]:
    """Pull short, meaningful lines out of notes, for use as lesson points."""
    points = []
    for line in _SENTENCE_SPLIT.split(text):
        line = _LEADING_MARKERS.sub("", line).strip()
        if 20 <= len(line) <= 180:
            points.append(line)
        if len(points) == max_points:
            break
    return points


# Mock mode: lets the frontend and VoiceOS wiring be built and demoed without an API key.

_MOCK_QUESTIONS = [
    "Oh cool, I've never really gotten {topic}. Where should we start?",
    "Wait, why does that happen? What's actually causing it?",
    "Can you give me a real example of that?",
    "Okay, how does that connect to what you said at the start?",
    "So if I got it right, it basically just happens by itself? Is that right?",
    "What would happen if that step didn't happen at all?",
]

_MOCK_PROFESSOR_QUESTIONS = [
    "Hmm. Let's start with definitions: what exactly do you mean by {topic}?",
    "That's a claim. What's the mechanism behind it?",
    "You're being a little hand-wavy. Which part does the actual work?",
    "Fine. Now give me a case where that breaks down.",
    "How confident are you in that, and why?",
    "Summarise the argument in one sentence. I'm not convinced yet.",
]

_MOCK_HINTS = {
    1: [
        "Hmm, I'm not really following. What's the first thing that has to happen for {topic}?",
        "Wait, you lost me. Could you say that again, but simpler?",
    ],
    2: [
        "I think there's a step you skipped. What are the main pieces of {topic}, in order?",
    ],
    3: [
        "Okay, let me try: {topic} works because the main parts each do one job, in order. "
        "Did I get that right?",
    ],
}

_GENERIC_POINTS = [
    "What {topic} is, in one plain sentence.",
    "The main parts or steps, in order.",
    "Why it matters, with one real-world example.",
    "The most common mistake people make about it.",
]


def _mock_student(session: Session) -> str:
    questions = _MOCK_PROFESSOR_QUESTIONS if session.persona == "professor" else _MOCK_QUESTIONS
    teacher_turns = sum(1 for t in session.turns if t.role == "teacher")
    line = questions[min(teacher_turns, len(questions) - 1)]
    return line.format(topic=session.topic)


def _mock_hint(session: Session, level: int) -> str:
    options = _MOCK_HINTS[level]
    line = options[len(session.turns) % len(options)]
    return line.format(topic=session.topic)


def _heuristic_lesson(session: Session) -> Lesson:
    points = key_points(session.source_material or "")
    if not points:
        points = [p.format(topic=session.topic) for p in _GENERIC_POINTS]
    return Lesson(title=f"Quick lesson: {session.topic}", points=points)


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
