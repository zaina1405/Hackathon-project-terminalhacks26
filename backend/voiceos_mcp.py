"""VoiceOS integration: an MCP server that lets you teach Sam by voice.

VoiceOS (Mac/Windows voice layer) runs custom integrations as MCP servers. It turns your
speech into tool calls and reads the results back to you. This server forwards those calls
to the backend API, so the same session also shows up live in the web app.

Connect it in VoiceOS: Settings > Integrations > Custom Integrations > Add, with the command
    python3 /absolute/path/to/backend/voiceos_mcp.py
(use the Python from backend/.venv if you made one). The backend must be running.
"""

import os

import httpx
from mcp.server.fastmcp import FastMCP

API_URL = os.getenv("TUTOR_API_URL", "http://localhost:8000")

mcp = FastMCP("teach-back-tutor")

# The voice user shouldn't have to say a session id, so remember the current one.
_current_session: str | None = None


def _post(path: str, body: dict | None = None) -> dict:
    response = httpx.post(f"{API_URL}{path}", json=body or {}, timeout=120)
    if response.status_code == 502:
        # The AI call failed; pass on the backend's one-line reason so VoiceOS can say it.
        raise RuntimeError(response.json().get("detail", "The AI call failed. Try again."))
    response.raise_for_status()
    return response.json()


@mcp.tool()
def start_teaching(topic: str, persona: str = "kid", mode: str = "teach") -> str:
    """Start a teach-back session. Call this when the user says they want to teach,
    explain, or study a topic. `persona` is "kid" (curious 10-year-old) or "professor"
    (skeptical professor) — use "professor" when the user asks to be pushed harder, and
    "kid" for "explain it like I'm five". `mode` is "teach", or "learn" when the user
    wants a short lesson first. Read the returned line to the user exactly as written."""
    global _current_session
    body = {"topic": topic, "channel": "voiceos", "persona": persona, "mode": mode}
    reply = _post("/sessions", body)
    _current_session = reply["session_id"]
    lesson = reply.get("lesson")
    if lesson:
        return f"{reply['student_message']} Before you start, here's a quick lesson: {lesson['title']}."
    return reply["student_message"]


@mcp.tool()
def teach(explanation: str) -> str:
    """Pass along what the user just said while teaching, word for word, and do not
    summarize it. Read the returned question from the student to the user exactly as written."""
    if _current_session is None:
        return "No session is running. Ask the user which topic they want to teach."
    reply = _post(f"/sessions/{_current_session}/turns", {"text": explanation})
    return reply["student_message"]


@mcp.tool()
def get_hint() -> str:
    """Give the user a hint when they are stuck. Call this when the user says "hint",
    "I'm stuck", "give me a hint", or "help me out". Each call goes one step further:
    a nudge, then the missing concept, then the answer. Read the line back exactly."""
    if _current_session is None:
        return "No session is running. Ask the user which topic they want to teach."
    reply = _post(f"/sessions/{_current_session}/hint")
    return reply["hint"]


@mcp.tool()
def finish_and_score() -> str:
    """End the session and get the preparedness score. Call this when the user says
    they're done teaching or asks how they did."""
    global _current_session
    if _current_session is None:
        return "No session is running."
    report = _post(f"/sessions/{_current_session}/finish")
    _current_session = None
    gaps = "; ".join(g["issue"] for g in report["gaps"][:3])
    return (
        f"Preparedness score: {report['overall']} out of 100. {report['summary']} "
        f"Main things to review: {gaps}. The full report is in the web app."
    )


if __name__ == "__main__":
    mcp.run(transport="stdio")
