import os
from collections.abc import Iterator

# Skip the ONNX model warmup at app startup; tests inject FakeEmbedder instead.
os.environ.setdefault("EMBEDDER_WARMUP", "0")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from db import get_session
from main import app
from orm import Base, Game
from seed import seed_game
from services.embeddings import get_embedder
from tests.fake_embedder import FakeEmbedder


@pytest.fixture
def fake_embedder() -> FakeEmbedder:
    return FakeEmbedder()


@pytest.fixture
def session_factory(fake_embedder: FakeEmbedder):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    with factory() as session, session.begin():
        seed_game(session, "krillion-murphy", embedder=fake_embedder)
        # A second game with no descent: used to prove game isolation.
        other = session.get(Game, "krillion-murphy")
        session.add(
            Game(
                slug="leprawn-james",
                title="LePrawn James",
                creature_name="Prawn",
                subject_name="LeBron James",
                wiki_title="LeBron_James",
                persona_prompt="Placeholder",
                theme_config=other.theme_config,
                is_active=True,
            )
        )
    yield factory
    engine.dispose()


@pytest.fixture
def client(session_factory, fake_embedder: FakeEmbedder) -> Iterator[TestClient]:
    def override_session() -> Iterator[Session]:
        with session_factory() as session:
            yield session

    app.dependency_overrides[get_session] = override_session
    app.dependency_overrides[get_embedder] = lambda: fake_embedder
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
