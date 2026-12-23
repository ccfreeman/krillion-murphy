# Backend

FastAPI service for answer scoring, deployed to Google Cloud Run. Python 3.14 managed with `uv`. One shared Neon Postgres database serves every game in the suite, with rows tenanted by `game_slug`.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Liveness check. |
| `GET` | `/api/games` | List active games. |
| `GET` | `/api/games/{game_slug}/config` | Game metadata and `themeConfig` (creature copy). |
| `GET` | `/api/games/{game_slug}/descent/today` | Latest published descent, without answers, aliases, or anchors. |
| `POST` | `/api/games/{game_slug}/score` | Body `{ questionId, guess, priorGuesses, timedOut }`, returns a `ScoreResult`. |

JSON is camelCase to match `frontend/src/types/game.ts`. Scoring is deterministic (exact/alias match, then anchor phrases), ported from the frontend; see `services/scoring.py`.

## Layout

- `main.py`: app, CORS, router wiring.
- `routes/games.py`: game-scoped routes.
- `services/scoring.py`: pure scoring logic.
- `schemas.py`, `orm.py`, `db.py`: API models, tables, and session factory (`DATABASE_URL`).
- `alembic/`: schema migrations (`alembic upgrade head`).
- `games/*.yaml`: game manifests. `seed.py` loads a manifest plus its descent JSON, idempotently.
- `tests/`: pytest suite. Runs on in-memory SQLite, so it needs no database.

## Local development

```bash
cd backend
uv sync                                  # creates .venv with Python 3.14
uv run pytest                            # no database required
uv run uvicorn main:app --reload --port 8080
curl http://localhost:8080/health        # {"status":"ok"}
```

Against Neon (using `DATABASE_URL_UNPOOLED` from `.env.local` at the repo root, never commit it):

```bash
uv run alembic upgrade head
uv run python -m seed --game krillion-murphy
```

CORS origins come from `ALLOWED_ORIGINS` (comma-separated, default `http://localhost:5173`).

## Container

`Dockerfile` builds from `python:3.14-slim` and installs dependencies from `uv.lock` with `uv sync --frozen`.

```bash
docker build -t krillion-murphy-api ./backend
docker run -p 8080:8080 krillion-murphy-api
```

## Deploy (Cloud Run + Cloud Build trigger)

Deploys are driven by a Cloud Build trigger on `main`. See [`DEPLOYMENT.md`](../DEPLOYMENT.md) for the full GCP setup, IAM roles, and CI/CD flow.
