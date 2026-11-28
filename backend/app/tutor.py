"""OpenAI calls: the student's turns, hints, the learn-mode lesson, and the final score."""

import re

import openai

from . import config, prompts
from .schemas import Gap, Lesson, ScoreReport, Session

# Hint escalation, in order: a question, then the missing concept, then the answer.
HINT_KINDS = {1: "nudge", 2: "hint", 3: "reveal"}

_client: openai.OpenAI | None = None


class AIUnavailable(RuntimeError):
    """The AI answered but gave us nothing usable (for example, a refused score)."""


def client() -> openai.OpenAI:
    global _client
    if _client is None:
        _client = openai.OpenAI(api_key=config.OPENAI_API_KEY)
    return _client


def _extra() -> dict:
    """Optional knobs, only sent when set, since not every model accepts them."""
    return {"reasoning_effort": config.STUDENT_EFFORT} if config.STUDENT_EFFORT else {}


def _parse(system: str, user: str, schema):
    """Ask for JSON matching a Pydantic model. Returns the parsed object or None."""
    response = client().chat.completions.parse(
        model=config.AI_MODEL,
        messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
        response_format=schema,
    )
    message = response.choices[0].message
    if getattr(message, "refusal", None):
        return None
    return message.parsed


OPENER = "(The session is starting. Greet the user and ask them to start teaching you {topic}.)"

# Same idea as keyPoints() in the frontend: short, meaningful lines worth studying.
_SENTENCE_SPLIT = re.compile(r"\n+|(?<=[.!?])\s+")
_LEADING_MARKERS = re.compile(r"^[#*\d.\-\s]+")


def _history(session: Session) -> list[dict]:
    """Map the transcript to chat messages: the user is the teacher, the model is the student.

    Consecutive turns with the same role are merged, because Sam can speak twice in a row
    (for example after two hint requests) and the model should see one clean back-and-forth.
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


def _text(system: str, messages: list[dict], fallback: str) -> str:
    """One short spoken-style reply. Falls back to a safe line rather than failing the turn."""
    response = client().chat.completions.create(
        model=config.AI_MODEL,
        messages=[{"role": "system", "content": system}, *messages],
        **_extra(),
    )
    message = response.choices[0].message if response.choices else None
    if message is None or getattr(message, "refusal", None):
        return fallback
    return (message.content or "").strip() or fallback


def student_reply(session: Session) -> str:
    """Return the student's next line, given the transcript so far (ending on a teacher turn or empty)."""
    if config.MOCK_LLM:
        return _mock_student(session)

    phase_text = prompts.QUIZ_PHASE if session.phase == "quiz" else prompts.LEARNING_PHASE
    system = prompts.STUDENT_SYSTEM.format(
        persona=prompts.persona_prompt(session.persona, session.personality, session.level),
        topic=session.topic,
        source_block=prompts.source_block(session.source_material),
        phase=session.phase,
        phase_instructions=phase_text,
    )
    return _text(
        system,
        _history(session),
        fallback="Hmm, I got a bit lost there. Can you explain that part another way?",
    )


def hint(session: Session, level: int) -> str:
    """One hint in character. Level 1 nudges, 2 names the missing piece, 3 reveals it."""
    if config.MOCK_LLM:
        return _mock_hint(session, level)

    kind = HINT_KINDS[level]
    system = prompts.HINT_SYSTEM.format(
        persona=prompts.persona_prompt(session.persona, session.personality, session.level),
        topic=session.topic,
        level=level,
        kind_instructions=prompts.HINT_KIND_INSTRUCTIONS[kind],
    )
    return _text(
        system,
        _history(session),
        fallback="I'm still stuck. Can you try explaining that step again, a bit slower?",
    )


def lesson(session: Session) -> Lesson:
    """Short lesson for "learn" mode, shown before the user teaches it back."""
    if config.MOCK_LLM:
        return _mock_lesson(session)
    result = _parse(
        prompts.LESSON_SYSTEM.format(
            topic=session.topic, source_block=prompts.source_block(session.source_material)
        ),
        f"Write the lesson on {session.topic}.",
        Lesson,
    )
    return result or _mock_lesson(session)


def score(session: Session) -> ScoreReport:
    """Grade the teaching session and return the preparedness report."""
    if config.MOCK_LLM:
        return _mock_score(session)

    transcript = "\n".join(
        f"{'STUDENT (the user)' if t.role == 'teacher' else 'SAM'}: {t.text}" for t in session.turns
    )
    report = _parse(
        prompts.SCORING_SYSTEM.format(
            persona_label=prompts.PERSONA_LABELS.get(session.persona, "confused learner"),
            topic=session.topic,
            source_block=prompts.source_block(session.source_material),
        ),
        f"<transcript>\n{transcript}\n</transcript>",
        ScoreReport,
    )
    if report is None:
        raise AIUnavailable("The AI did not return a score. Try finishing again.")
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


def _mock_lesson(session: Session) -> Lesson:
    points = key_points(session.source_material or "")
    return Lesson(
        title=f"Quick lesson: {session.topic}",
        points=points or [p.format(topic=session.topic) for p in _GENERIC_POINTS],
    )


def _mock_score(session: Session) -> ScoreReport:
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
                fix="Set OPENAI_API_KEY and MOCK_LLM=false for real grading.",
            )
        ],
        summary=f"(mock) You taught {session.topic} over {len(teacher_turns)} turns. "
        "Real scoring runs once an API key is set.",
    )
