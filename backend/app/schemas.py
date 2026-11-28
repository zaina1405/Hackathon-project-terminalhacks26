"""Request and response shapes for the HTTP API. docs/API.md mirrors these."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

Phase = Literal["learning", "quiz", "finished"]
Channel = Literal["web", "voiceos"]
# "kid": a curious 10-year-old. "professor": a skeptical professor who pushes back.
Persona = Literal["kid", "professor"]
# Finer persona controls the web app sends. Optional: they only flavour Sam's voice.
Personality = Literal["curious", "goofy", "skeptic", "shy", "examiner"]
Level = Literal["kid", "highschool", "college", "senior"]
# "learn": the reply also carries a short lesson to read first. "teach": straight in.
StartMode = Literal["learn", "teach"]

MAX_TOPIC_CHARS = 200
MAX_TURN_CHARS = 8_000
# Typed notes and uploaded file text are cut to this together (see uploads.combine).
MAX_SOURCE_CHARS = 50_000


class Turn(BaseModel):
    role: Literal["teacher", "student"]
    text: str
    at: datetime


class Lesson(BaseModel):
    title: str = Field(..., description="Short title, like 'Quick lesson: Photosynthesis'.")
    points: list[str] = Field(..., description="3 to 5 short, plain sentences covering the key ideas.")


class StartSessionRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=MAX_TOPIC_CHARS, examples=["Photosynthesis"])
    # Optional: notes or a syllabus snippet the student should be quizzed against.
    source_material: str | None = Field(default=None, max_length=MAX_SOURCE_CHARS)
    # Who is driving the session. "voiceos" when it comes in through the MCP server.
    channel: Channel = "web"
    persona: Persona = "kid"
    mode: StartMode = "teach"
    personality: Personality | None = None
    level: Level | None = None

    @model_validator(mode="after")
    def _persona_from_personality(self):
        # The web app picks a personality, not a persona. Skeptics and examiners push harder.
        if self.personality in ("skeptic", "examiner") and "persona" not in self.model_fields_set:
            self.persona = "professor"
        return self

    @field_validator("topic")
    @classmethod
    def _topic_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("topic must not be blank")
        return value


class TeachRequest(BaseModel):
    text: str = Field(
        ..., min_length=1, max_length=MAX_TURN_CHARS, description="What the user just said or typed while teaching."
    )

    @field_validator("text")
    @classmethod
    def _text_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("text must not be blank")
        return value


class StudentReply(BaseModel):
    session_id: str
    student_message: str
    turn_count: int
    phase: Phase


class StartReply(StudentReply):
    # Only set when the session was started with mode="learn".
    lesson: Lesson | None = None


class HintReply(BaseModel):
    session_id: str
    # 1 = nudge, 2 = hint, 3 = reveal. Repeats stay at 3.
    level: int = Field(..., ge=1, le=3)
    kind: Literal["nudge", "hint", "reveal"]
    hint: str = Field(..., description="The student's in-character line. Short enough to read aloud.")
    turn_count: int
    phase: Phase


class Gap(BaseModel):
    quote: str = Field(..., description="The user's own words where the gap or mistake showed up.")
    issue: str = Field(..., description="What was wrong, missing, or unclear.")
    fix: str = Field(..., description="A short correct explanation the user should study.")


class ScoreReport(BaseModel):
    overall: int = Field(..., description="Preparedness score, 0 to 100.")
    accuracy: int = Field(..., description="0 to 100.")
    completeness: int = Field(..., description="0 to 100.")
    handling_questions: int = Field(..., description="0 to 100.")
    strengths: list[str]
    gaps: list[Gap]
    summary: str = Field(..., description="Two or three sentences the UI can show or read aloud.")


class Session(BaseModel):
    session_id: str
    topic: str
    source_material: str | None = None
    channel: Channel
    persona: Persona = "kid"
    mode: StartMode = "teach"
    personality: Personality | None = None
    level: Level | None = None
    phase: Phase = "learning"
    # How many hints have been given since the last teaching turn: 0 to 3.
    hint_level: int = 0
    # True for the one session voice commands act on ("Continue in VoiceOS" sets it).
    voice_active: bool = False
    lesson: Lesson | None = None
    turns: list[Turn] = []
    score: ScoreReport | None = None
    created_at: datetime


class PersonaRequest(BaseModel):
    """Switch Sam mid-session. Send any of the three."""
    persona: Persona | None = None
    personality: Personality | None = None
    level: Level | None = None
