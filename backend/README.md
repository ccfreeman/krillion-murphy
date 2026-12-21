# Backend (planned)

Future containerized Python service (FastAPI) for answer scoring, deployed to Google Cloud Run.

Planned contract:

- `POST /api/score` with `{ questionId, guess, timedOut }` returns a `ScoreResult` matching `frontend/src/types/game.ts`.
- Vector scoring (embeddings) and past-life matching move server-side, keyed by user/session.
- Deploy: `gcloud run deploy krillion-murphy-api --source ./backend --region <region>`, which builds from `backend/Dockerfile`.

The frontend reads the base URL from `VITE_API_BASE_URL`.
