# Backend

FastAPI service for answer scoring, deployed to Google Cloud Run. Python 3.14 managed with `uv`.

Currently exposes only `GET /health`. The planned contract is:

- `POST /api/score` with `{ questionId, guess, timedOut }` returns a `ScoreResult` matching `frontend/src/types/game.ts`.
- Vector scoring (embeddings) and past-life matching move server-side, keyed by user/session.

## Local development

```bash
cd backend
uv sync                                  # creates .venv with Python 3.14
uv run uvicorn main:app --reload --port 8080
curl http://localhost:8080/health        # {"status":"ok"}
```

CORS origins come from `ALLOWED_ORIGINS` (comma-separated, default `http://localhost:5173`).

## Container

`Dockerfile` builds from `python:3.14-slim` and installs dependencies from `uv.lock` with `uv sync --frozen`.

```bash
docker build -t krillion-murphy-api ./backend
docker run -p 8080:8080 krillion-murphy-api
```

## Deploy (Cloud Run + Cloud Build trigger)

Deploys are driven by a Cloud Run continuous-deployment trigger on `main`:

- Build type: Dockerfile
- Dockerfile path: `backend/Dockerfile`
- Build context: `backend`
- Service: `krillion-murphy-api`, unauthenticated invocations allowed, `min-instances=0`, `max-instances=2`

The frontend reads the base URL from `VITE_API_BASE_URL`.
