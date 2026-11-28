"""Run the VoiceOS tools locally over stdio (the hosted /mcp endpoint is usually easier).

In VoiceOS: Settings > Integrations > Custom Integrations > Add, with the command
    env TUTOR_API_URL=https://<your-backend> python3 /absolute/path/to/backend/voiceos_mcp.py
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("TUTOR_API_URL", "http://localhost:8000")

from app.voice import mcp  # noqa: E402

if __name__ == "__main__":
    mcp.run(transport="stdio")
