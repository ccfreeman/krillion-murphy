"""Local ONNX sentence embeddings via fastembed. No API keys and no per-request cost.

Production (Cloud Run) bakes the model into the image at FASTEMBED_CACHE_PATH and sets
FASTEMBED_LOCAL_ONLY=1, so the container never downloads weights at runtime.
"""

import os
from collections.abc import Iterable
from functools import lru_cache
from typing import Protocol

from fastembed import TextEmbedding

MODEL_NAME = "BAAI/bge-small-en-v1.5"
EMBEDDING_DIMENSIONS = 384
DEFAULT_CACHE_PATH = "/opt/fastembed_cache"


class Embedder(Protocol):
    model_name: str

    def embed_one(self, text: str) -> list[float]: ...

    def embed_many(self, texts: Iterable[str]) -> list[list[float]]: ...


class FastEmbedder:
    """Wraps fastembed's ONNX text model. Construction loads (or downloads) the weights once."""

    def __init__(self, model_name: str = MODEL_NAME) -> None:
        self.model_name = model_name
        local_only = os.environ.get("FASTEMBED_LOCAL_ONLY", "0") == "1"
        cache_dir = os.environ.get(
            "FASTEMBED_CACHE_PATH", DEFAULT_CACHE_PATH if local_only else None
        )
        self._model = TextEmbedding(
            model_name=model_name, cache_dir=cache_dir, local_files_only=local_only
        )

    def embed_one(self, text: str) -> list[float]:
        return self.embed_many([text])[0]

    def embed_many(self, texts: Iterable[str]) -> list[list[float]]:
        vectors = [vector.tolist() for vector in self._model.embed(list(texts))]
        for vector in vectors:
            if len(vector) != EMBEDDING_DIMENSIONS:
                raise ValueError(
                    f"Expected {EMBEDDING_DIMENSIONS}-dim embeddings, got {len(vector)}"
                )
        return vectors


@lru_cache(maxsize=1)
def get_embedder() -> Embedder:
    """Process-wide embedder. Tests override this via FastAPI dependency_overrides."""
    return FastEmbedder()
