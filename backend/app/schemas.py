"""Request and response shapes for the HTTP API. docs/API.md mirrors these."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class Turn(BaseModel):
    role: Literal["teacher", "student"]
    text: str
    at: datetime


class StartSessionRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=200, examples=["Photosynthesis"])
    # Optional: notes or a syllabus snippet the student should be quizzed against.
    source_material: str | None = Field(default=None, max_length=50_000)
    # Who is driving the session. "voiceos" when it comes in through the MCP server.
    channel: Literal["web", "voiceos"] = "web"
    # "learn" returns a short lesson first, then the user teaches it back. "teach" starts right away.
    mode: Literal["learn", "teach"] = "teach"

    @field_validator("topic")
    @classmethod
    def _topic_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("topic must not be blank")
        return value


class TeachRequest(BaseModel):
    text: str = Field(
        ..., min_length=1, max_length=8_000, description="What the user just said or typed while teaching."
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
    phase: Literal["learning", "quiz", "finished"]


class Lesson(BaseModel):
    title: str = Field(..., description="Short title, like 'Quick lesson: Photosynthesis'.")
    points: list[str] = Field(..., description="3 to 5 short, plain sentences covering the key ideas.")


class StartReply(StudentReply):
    # Only set when the session was started with mode="learn".
    lesson: Lesson | None = None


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
    channel: Literal["web", "voiceos"]
    phase: Literal["learning", "quiz", "finished"] = "learning"
    turns: list[Turn] = []
    score: ScoreReport | None = None
    created_at: datetime
