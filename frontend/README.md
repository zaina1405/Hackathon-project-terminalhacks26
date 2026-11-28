# Frontend

Built with Lovable and OpenDesign. The backend contract is in [../docs/API.md](../docs/API.md).

## Screens for the MVP

1. **Start**: topic input, optional notes box, Start button (`POST /sessions`).
2. **Teach**: chat-style transcript (Sam on one side, you on the other), a text box, a mic button that uses the browser's speech recognition as a fallback, and a Finish button.
3. **Live VoiceOS view**: polls `GET /sessions` and shows the newest `voiceos` session's transcript as it happens.
4. **Report**: big overall score, three sub-scores, strengths, and gap cards showing the quoted words, the issue, and the fix.

Point the app at the backend with an env var such as `VITE_API_URL`.

## Heads up on Lovable and GitHub

Lovable's GitHub sync works on a whole repo it connects to, not a subfolder, and as far as I know it creates the repo itself rather than attaching to an existing one. Check this in Lovable before building. If that's still true, the simplest setup is:

- Let Lovable create its own frontend repo, and keep this repo for the backend and docs. Or,
- Let Lovable create the repo and move `backend/` and `docs/` into it.

Either way, delete this folder if the frontend lives elsewhere.
