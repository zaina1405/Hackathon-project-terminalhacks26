"""Run the VoiceOS tools locally over stdio (the hosted /mcp endpoint is usually easier).

In VoiceOS: Settings > Integrations > Custom Integrations > Add, with the command
    env TUTOR_API_URL=https://<your-backend> python3 /absolute/path/to/backend/voiceos_mcp.py
"""

import os
import sys
from pathlib import Path

from dotenv import load_dotenv

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
# VoiceOS starts this from its own folder, so point at backend/.env explicitly.
load_dotenv(HERE / ".env")

from app import voice  # noqa: E402

voice.API_URL = os.getenv("TUTOR_API_URL", "http://localhost:8000").rstrip("/")
mcp = voice.mcp

if __name__ == "__main__":
    mcp.run(transport="stdio")
