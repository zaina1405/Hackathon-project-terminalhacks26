"""Turn files uploaded from the web app into plain text Sam can be grounded in.

Text-like files and PDFs are read. Anything else (images, slides) is skipped for now.
"""

import io

from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile

from .schemas import MAX_SOURCE_CHARS

TEXT_EXTENSIONS = (".txt", ".md", ".markdown", ".csv", ".json", ".html", ".htm", ".tex", ".rtf")


def _pdf_text(data: bytes) -> str:
    from pypdf import PdfReader

    try:
        reader = PdfReader(io.BytesIO(data))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    except Exception:
        return ""


async def read_files(files: list[UploadFile]) -> str:
    """Return the text of every readable file, each under a header with its name."""
    parts: list[str] = []
    for f in files:
        name = (f.filename or "").lower()
        data = await f.read()
        if name.endswith(".pdf") or f.content_type == "application/pdf":
            # pypdf is slow and synchronous; keep it off the event loop so other requests keep flowing.
            text = await run_in_threadpool(_pdf_text, data)
        elif name.endswith(TEXT_EXTENSIONS) or (f.content_type or "").startswith("text/"):
            text = data.decode("utf-8", errors="replace")
        else:
            text = ""
        if text.strip():
            parts.append(f"--- {f.filename} ---\n{text.strip()}")
    return "\n\n".join(parts)


def combine(notes: str | None, file_text: str) -> str | None:
    """Join typed notes and file text, cut to the size limit."""
    combined = "\n\n".join(p for p in [(notes or "").strip(), file_text.strip()] if p)
    return combined[:MAX_SOURCE_CHARS] or None
