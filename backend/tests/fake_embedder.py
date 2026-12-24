"""Deterministic bag-of-words embedder for tests. Downloads nothing, so PR CI stays fast and secret-free.

Each token hashes to one of EMBEDDING_DIMENSIONS buckets. Texts that share tokens get cosine
similarity in proportion to that overlap, which is enough to exercise every scoring branch.
"""

import math
import zlib
from collections.abc import Iterable

from services.embeddings import EMBEDDING_DIMENSIONS


class FakeEmbedder:
    model_name = "fake-bag-of-words-384"

    def __init__(self) -> None:
        self.calls = 0

    def embed_one(self, text: str) -> list[float]:
        return self.embed_many([text])[0]

    def embed_many(self, texts: Iterable[str]) -> list[list[float]]:
        vectors = []
        for text in texts:
            self.calls += 1
            vector = [0.0] * EMBEDDING_DIMENSIONS
            for token in text.split():
                vector[zlib.crc32(token.encode()) % EMBEDDING_DIMENSIONS] += 1.0
            norm = math.sqrt(sum(x * x for x in vector)) or 1.0
            vectors.append([x / norm for x in vector])
        return vectors
