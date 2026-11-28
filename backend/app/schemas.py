"""Request and response shapes for the HTTP API. docs/API.md mirrors these."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class Turn(BaseModel):
    role: Literal["teacher", "student"]
    text: str
    at: datetime


class StartSessionRequest(BaseModel):
    topic: str = Field(..., examples=["Photosynthesis"])
    # Optional: notes or a syllabus snippet the student should be quizzed against.
    source_material: str | None = None
    # Who is driving the session. "voiceos" when it comes in through the MCP server.
    channel: Literal["web", "voiceos"] = "web"


class TeachRequest(BaseModel):
    text: str = Field(..., description="What the user just said or typed while teaching.")


class StudentReply(BaseModel):
    session_id: str
    student_message: str
    turn_count: int
    phase: Literal["learning", "quiz", "finished"]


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
