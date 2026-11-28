"""Runtime settings, read from environment variables (see .env.example)."""

import os

from dotenv import load_dotenv

load_dotenv()


def _bool(name: str, default: bool = False) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


# Model used for the confused-student turns and for scoring.
CLAUDE_MODEL = os.getenv("CLAUDE_MODEL", "claude-opus-5-5")

# Effort for student turns. Keep it low: voice needs fast replies.
STUDENT_EFFORT = os.getenv("STUDENT_EFFORT", "low")

# MOCK_LLM=true returns canned replies so the frontend team can build without an API key.
MOCK_LLM = _bool("MOCK_LLM", default=not os.getenv("ANTHROPIC_API_KEY"))

# Comma-separated list of origins allowed to call the API (the Lovable preview URL, localhost, ...).
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]

# After this many teaching turns the student says it feels ready for a quiz.
TURNS_BEFORE_QUIZ = int(os.getenv("TURNS_BEFORE_QUIZ", "4"))
