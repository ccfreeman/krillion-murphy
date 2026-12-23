import os
from collections.abc import Iterator

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session, sessionmaker

_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None


def normalize_database_url(url: str) -> str:
    """Use the psycopg (v3) driver for plain postgres URLs, e.g. the ones Neon hands out."""
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    return url


def get_engine() -> Engine:
    global _engine
    if _engine is None:
        url = os.environ.get("DATABASE_URL")
        if not url:
            raise RuntimeError("DATABASE_URL is not set")
        # pool_pre_ping recovers from Neon's scale-to-zero connection drops.
        _engine = create_engine(normalize_database_url(url), pool_pre_ping=True)
    return _engine


def get_session() -> Iterator[Session]:
    """FastAPI dependency yielding a session bound to the configured database."""
    global _session_factory
    if _session_factory is None:
        _session_factory = sessionmaker(bind=get_engine(), expire_on_commit=False)
    session = _session_factory()
    try:
        yield session
    finally:
        session.close()
