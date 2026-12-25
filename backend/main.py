import logging
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.games import router as games_router
from services.embeddings import get_embedder

# Uvicorn only configures its own loggers; configure root so app INFO logs (e.g. score tuning) appear on Cloud Run.
logging.basicConfig(level=logging.INFO, format="%(levelname)s:%(name)s: %(message)s")

DEFAULT_ALLOWED_ORIGINS = "http://localhost:5173"


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    # Load the ONNX model before serving traffic so the first guess doesn't pay the cold-start cost.
    # Tests set EMBEDDER_WARMUP=0 and inject a fake embedder instead.
    if os.environ.get("EMBEDDER_WARMUP", "1") == "1":
        get_embedder().embed_one("warmup")
    yield


app = FastAPI(title="Krillion Murphy API", lifespan=lifespan)

allowed_origins = [
    origin.strip()
    for origin in os.environ.get("ALLOWED_ORIGINS", DEFAULT_ALLOWED_ORIGINS).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(games_router)


@app.get("/health")
def health() -> dict[str, str]:
    """Health check endpoint"""
    return {"status": "ok"}
