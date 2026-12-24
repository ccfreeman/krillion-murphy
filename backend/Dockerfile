# Python 3.14 (stable), pinned to match .python-version.
FROM python:3.14-slim

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    FASTEMBED_CACHE_PATH=/opt/fastembed_cache \
    FASTEMBED_LOCAL_ONLY=1 \
    PATH="/app/.venv/bin:$PATH"

# Install dependencies first so this layer caches across source changes.
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --frozen --no-dev --no-install-project

# Application code. Listed explicitly so the model_cache directory is only copied to its runtime path below.
COPY main.py db.py orm.py schemas.py seed.py ./
COPY alembic.ini ./
COPY alembic ./alembic
COPY games ./games
COPY routes ./routes
COPY services ./services

# ONNX embedding model, mirrored from GCS by deploy-backend.yml (see DEPLOYMENT.md).
# Copied in at build time, so Cloud Run never downloads weights and never talks to Hugging Face.
COPY model_cache /opt/fastembed_cache

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
