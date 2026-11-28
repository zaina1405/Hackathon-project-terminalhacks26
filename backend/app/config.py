"""Runtime settings, read from environment variables (see .env.example)."""

import os

from dotenv import load_dotenv

load_dotenv()


def _truthy(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def mock_mode(api_key: str, flag: str | None) -> bool:
    """Mock when explicitly asked, or when there is no key to call Claude with.

    A copied .env with MOCK_LLM=false and no key must still run, so a missing key wins.
    """
    return _truthy(flag) or not api_key


ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "").strip()

# MOCK_LLM=true returns canned replies so the frontend team can build without an API key.
MOCK_LLM = mock_mode(ANTHROPIC_API_KEY, os.getenv("MOCK_LLM"))

# Model used for the confused-student turns and for scoring.
CLAUDE_MODEL = os.getenv("CLAUDE_MODEL", "claude-opus-5-5")

# Effort for student turns. Keep it low: voice needs fast replies.
STUDENT_EFFORT = os.getenv("STUDENT_EFFORT", "low")

# Comma-separated list of origins allowed to call the API (the Lovable preview URL, localhost, ...).
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]

# After this many teaching turns the student says it feels ready for a quiz.
TURNS_BEFORE_QUIZ = int(os.getenv("TURNS_BEFORE_QUIZ", "4"))
