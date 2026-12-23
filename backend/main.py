import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.games import router as games_router

DEFAULT_ALLOWED_ORIGINS = "http://localhost:5173"

app = FastAPI(title="Krillion Murphy API")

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
