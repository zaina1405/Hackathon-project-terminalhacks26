"""VoiceOS integration: MCP tools that let you teach Sam by voice.

VoiceOS turns your speech into calls to these tools and reads the results back to you.
Every call goes through the same HTTP API the web app uses, so a voice session shows up
live on the website.

Two ways to run it:
- Hosted (recommended): the backend serves these tools at /mcp, so in VoiceOS you add a
  remote integration with the URL https://<your-backend>/mcp. Nothing to install.
- Local: `python3 backend/voiceos_mcp.py` runs them over stdio and calls TUTOR_API_URL.
"""

from contextlib import asynccontextmanager

import httpx
from mcp.server.fastmcp import Context, FastMCP
from mcp.server.transport_security import TransportSecuritySettings
from starlette.routing import Route

# Empty means "call the API in this same process" (hosted mode). voiceos_mcp.py sets it
# from TUTOR_API_URL for the local stdio mode. Not read from the environment here, because
# backend/.env usually has TUTOR_API_URL too, and the hosted app would then call itself
# over the network (and fail on any port but 8000).
API_URL = ""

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


NO_SESSION = (
    "No session is running. If the user started one on the website, call continue_session. "
    "Otherwise ask the user which topic they want to teach."
)
SESSION_GONE = (
    "That session has ended, maybe because the tutor restarted. "
    "Tell me a topic to start a new one."
)


def _choice(value: str, allowed: tuple[str, ...]) -> str:
    """The voice model may say "Professor" or "kids"; fall back to the default instead of failing."""
    value = (value or "").strip().lower().rstrip("s")
    return value if value in allowed else allowed[0]


def _client() -> httpx.AsyncClient:
    if API_URL:
        return httpx.AsyncClient(base_url=API_URL, timeout=120)
    from .main import app  # imported here to avoid a circular import

    return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://app", timeout=120)


async def _post(path: str, body: dict | None = None, ctx: Context | None = None) -> dict:
    """Call the API. Failures raise with one short line VoiceOS can read aloud."""
    try:
        async with _client() as client:
            response = await client.post(path, json=body or {})
    except httpx.TimeoutException as e:
        raise RuntimeError("The tutor took too long to answer. Try again.") from e
    except httpx.TransportError as e:
        raise RuntimeError(f"Can't reach the tutor at {API_URL}. Is the backend running?") from e

    if ctx is not None and response.status_code in (404, 409):
        # The session is gone (backend restarted) or was finished in the web app.
        # Forget it, or every later command on this connection would fail the same way.
        _sessions.pop(_key(ctx), None)
        raise RuntimeError(SESSION_GONE)
    if response.is_error:
        try:
            detail = response.json().get("detail")
        except ValueError:
            detail = None
        # 502 carries a one-line reason (bad key, rate limit...); 422 carries a list.
        raise RuntimeError(detail if isinstance(detail, str) else "The tutor hit an error. Try again.")
    return response.json()


@mcp.tool()
async def start_teaching(topic: str, ctx: Context, persona: str = "kid", mode: str = "teach") -> str:
    """Start a teach-back session. Call this when the user says they want to teach,
    explain, or study a topic. `persona` is "kid" (curious 10-year-old) or "professor"
    (skeptical professor) — use "professor" when the user asks to be pushed harder, and
    "kid" for "explain it like I'm five". `mode` is "teach", or "learn" when the user
    wants a short lesson first. Read the returned line to the user exactly as written."""
    body = {
        "topic": topic,
        "channel": "voiceos",
        "persona": _choice(persona, ("kid", "professor")),
        "mode": _choice(mode, ("teach", "learn")),
    }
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
    reply = await _post(f"/sessions/{current}/turns", {"text": explanation}, ctx)
    return reply["student_message"]


@mcp.tool()
async def get_hint(ctx: Context) -> str:
    """Give the user a hint when they are stuck. Call this when the user says "hint",
    "I'm stuck", "give me a hint", or "help me out". Each call goes one step further:
    a nudge, then the missing concept, then the answer. Read the line back exactly."""
    current = _current(ctx)
    if current is None:
        return NO_SESSION
    reply = await _post(f"/sessions/{current}/hint", ctx=ctx)
    return reply["hint"]


@mcp.tool()
async def finish_and_score(ctx: Context) -> str:
    """End the session and get the preparedness score. Call this when the user says
    they're done teaching or asks how they did."""
    current = _current(ctx)
    if current is None:
        return NO_SESSION
    report = await _post(f"/sessions/{current}/finish", ctx=ctx)
    _sessions.pop(_key(ctx), None)
    gaps = "; ".join(g["issue"] for g in report["gaps"][:3])
    review = f"Main things to review: {gaps}. " if gaps else ""
    return (
        f"Preparedness score: {report['overall']} out of 100. {report['summary']} "
        f"{review}The full report is in the web app."
    )


async def _get(path: str) -> dict | None:
    """GET from the API. Returns None on 404 so tools can say something friendly."""
    try:
        async with _client() as client:
            response = await client.get(path)
    except httpx.TransportError as e:
        raise RuntimeError("Can't reach the tutor. Is the backend running?") from e
    if response.status_code == 404:
        return None
    if response.is_error:
        raise RuntimeError("The tutor hit an error. Try again.")
    return response.json()


@mcp.tool()
async def switch_persona(persona: str, ctx: Context) -> str:
    """Switch who Sam is in the middle of a session. Call this when the user says things
    like "be a professor", "go deeper", "push me harder" (persona "professor") or
    "explain it like I'm five", "be a kid" (persona "kid")."""
    current = _current(ctx) or "current"
    choice = _choice(persona, ("kid", "professor"))
    await _post(f"/sessions/{current}/persona", {"persona": choice}, ctx)
    if choice == "professor":
        return "Okay, Professor Sam here. I'll push harder from now on."
    return "Okay, I'm Sam the curious kid again. Keep it simple for me!"


@mcp.tool()
async def get_last_score() -> str:
    """Read out the user's most recent preparedness score. Call this when the user asks
    "what was my score", "how did I do last time", or "read my report"."""
    report = await _get("/sessions/latest/score")
    if report is None:
        return "There's no score yet. Teach Sam a topic and say end session to get one."
    gaps = "; ".join(g["issue"] for g in report["gaps"][:3])
    review = f" Things to review: {gaps}." if gaps else ""
    return f"Your last score was {report['overall']} out of 100. {report['summary']}{review}"


@mcp.tool()
async def quiz_me_on_gaps(ctx: Context) -> str:
    """Start a quiz on what the user got wrong last time. Call this when the user says
    "quiz me on what I missed", "review my gaps", or "test me on my mistakes"."""
    reply = await _post("/sessions/latest/quiz-gaps")
    _sessions[_key(ctx)] = reply["session_id"]
    return reply["student_message"]


@mcp.tool()
async def continue_session(ctx: Context) -> str:
    """Continue the session the user started on the website (for example one with uploaded
    notes) instead of starting a new one. Call this when the user says "continue my session",
    "pick up where I left off", or "I started on the website"."""
    session = await _get("/sessions/current")
    if session is None or session.get("phase") == "finished":
        return NO_SESSION
    _sessions[_key(ctx)] = session["session_id"]
    last = next((t["text"] for t in reversed(session["turns"]) if t["role"] == "student"), "")
    return f"Okay, back to {session['topic']}. {last}".strip()
