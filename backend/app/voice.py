"""VoiceOS integration: MCP tools that let you teach Sam by voice.

VoiceOS turns your speech into calls to these tools and reads the results back to you.
Every call goes through the same HTTP API the web app uses, so a voice session shows up
live on the website.

Two ways to run it:
- Hosted (recommended): the backend serves these tools at /mcp, so in VoiceOS you add a
  remote integration with the URL https://<your-backend>/mcp. Nothing to install.
- Local: `python3 backend/voiceos_mcp.py` runs them over stdio and calls TUTOR_API_URL.
"""

import os
from contextlib import asynccontextmanager

import httpx
from mcp.server.fastmcp import Context, FastMCP
from mcp.server.transport_security import TransportSecuritySettings
from starlette.routing import Route

# Set for the local stdio mode. Empty means "call the API in this same process" (hosted mode).
API_URL = os.getenv("TUTOR_API_URL", "").rstrip("/")

mcp = FastMCP(
    "quackback",
    instructions=(
        "Quackback lets the user learn by teaching Sam, a confused student. Start a session "
        "when they want to teach or study a topic, pass along everything they say while "
        "teaching word for word, and read Sam's replies back exactly as written."
    ),
    stateless_http=False,
    # Hosted behind Render's domain, so the localhost-only host check would block every request.
    transport_security=TransportSecuritySettings(enable_dns_rebinding_protection=False),
)

# The voice user shouldn't have to say a session id, so remember the current one per connection.
_sessions: dict[int, str] = {}


class _Endpoint:
    """ASGI endpoint for /mcp that always uses the session manager of the current app run."""

    async def __call__(self, scope, receive, send):
        await mcp.session_manager.handle_request(scope, receive, send)


# Added to the FastAPI app in main.py.
routes = [Route("/mcp", endpoint=_Endpoint())]


@asynccontextmanager
async def running():
    """Run the MCP session manager. A manager can only run once, so build a fresh one each time."""
    mcp._session_manager = None
    mcp.streamable_http_app()
    async with mcp.session_manager.run():
        yield


def _key(ctx: Context) -> int:
    return id(ctx.session)


def _current(ctx: Context) -> str | None:
    return _sessions.get(_key(ctx))


NO_SESSION = "No session is running. Ask the user which topic they want to teach."


def _client() -> httpx.AsyncClient:
    if API_URL:
        return httpx.AsyncClient(base_url=API_URL, timeout=120)
    from .main import app  # imported here to avoid a circular import

    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://app", timeout=120)


async def _post(path: str, body: dict | None = None) -> dict:
    async with _client() as client:
        response = await client.post(path, json=body or {})
    if response.status_code == 502:
        # The AI call failed; pass on the backend's one-line reason so VoiceOS can say it.
        raise RuntimeError(response.json().get("detail", "The AI call failed. Try again."))
    response.raise_for_status()
    return response.json()


@mcp.tool()
async def start_teaching(topic: str, ctx: Context, persona: str = "kid", mode: str = "teach") -> str:
    """Start a teach-back session. Call this when the user says they want to teach,
    explain, or study a topic. `persona` is "kid" (curious 10-year-old) or "professor"
    (skeptical professor) — use "professor" when the user asks to be pushed harder, and
    "kid" for "explain it like I'm five". `mode` is "teach", or "learn" when the user
    wants a short lesson first. Read the returned line to the user exactly as written."""
    body = {"topic": topic, "channel": "voiceos", "persona": persona, "mode": mode}
    reply = await _post("/sessions", body)
    _sessions[_key(ctx)] = reply["session_id"]
    lesson = reply.get("lesson")
    if lesson:
        return f"{reply['student_message']} Before you start, here's a quick lesson: {lesson['title']}."
    return reply["student_message"]


@mcp.tool()
async def teach(explanation: str, ctx: Context) -> str:
    """Pass along what the user just said while teaching, word for word, and do not
    summarize it. Read the returned question from the student to the user exactly as written."""
    current = _current(ctx)
    if current is None:
        return NO_SESSION
    reply = await _post(f"/sessions/{current}/turns", {"text": explanation})
    return reply["student_message"]


@mcp.tool()
async def get_hint(ctx: Context) -> str:
    """Give the user a hint when they are stuck. Call this when the user says "hint",
    "I'm stuck", "give me a hint", or "help me out". Each call goes one step further:
    a nudge, then the missing concept, then the answer. Read the line back exactly."""
    current = _current(ctx)
    if current is None:
        return NO_SESSION
    reply = await _post(f"/sessions/{current}/hint")
    return reply["hint"]


@mcp.tool()
async def finish_and_score(ctx: Context) -> str:
    """End the session and get the preparedness score. Call this when the user says
    they're done teaching or asks how they did."""
    current = _current(ctx)
    if current is None:
        return NO_SESSION
    report = await _post(f"/sessions/{current}/finish")
    _sessions.pop(_key(ctx), None)
    gaps = "; ".join(g["issue"] for g in report["gaps"][:3])
    return (
        f"Preparedness score: {report['overall']} out of 100. {report['summary']} "
        f"Main things to review: {gaps}. The full report is in the web app."
    )
