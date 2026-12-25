"""Question bank: questions are reusable across descents, and usage is derived from descent_questions."""

import copy
import json
from datetime import date
from pathlib import Path

import pytest
import yaml
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import seed
from orm import Base, Descent, DescentQuestion, Question
from seed import load_descent_file, load_manifest, seed_game, upsert_descent
from tests.fake_embedder import FakeEmbedder


def _question_by_key(session: Session, key: str) -> Question:
    return session.scalars(select(Question).where(Question.question_key == key)).one()


def test_question_reused_across_descents_tracks_usage(
    session_factory, fake_embedder: FakeEmbedder
):
    second = copy.deepcopy(load_descent_file(load_manifest("krillion-murphy")))
    second["descentId"] = "2026-12-21-poc"

    with session_factory() as session, session.begin():
        upsert_descent(session, "krillion-murphy", second, fake_embedder)

    with session_factory() as session:
        # The bank holds one row per question, not one per descent.
        assert session.scalar(select(func.count()).select_from(Question)) == 5

        q1 = _question_by_key(session, "q1")
        use_count = session.scalar(
            select(func.count())
            .select_from(DescentQuestion)
            .where(DescentQuestion.question_id == q1.id)
        )
        last_used = session.scalar(
            select(func.max(Descent.descent_date))
            .join(DescentQuestion, DescentQuestion.descent_id == Descent.id)
            .where(DescentQuestion.question_id == q1.id)
        )
        assert use_count == 2
        assert last_used == date(2026, 12, 21)


def test_reseeding_is_idempotent(session_factory, fake_embedder: FakeEmbedder):
    with session_factory() as session, session.begin():
        seed_game(session, "krillion-murphy", embedder=fake_embedder)

    with session_factory() as session:
        assert session.scalar(select(func.count()).select_from(Question)) == 5
        assert session.scalar(select(func.count()).select_from(DescentQuestion)) == 5


def test_descent_rejects_question_count_mismatch(
    session_factory, fake_embedder: FakeEmbedder
):
    bad = copy.deepcopy(load_descent_file(load_manifest("krillion-murphy")))
    bad["descentId"] = "2026-12-22-poc"
    bad["questions"] = bad["questions"][:4]

    with (
        session_factory() as session,
        session.begin(),
        pytest.raises(ValueError, match="one question per level"),
    ):
        upsert_descent(session, "krillion-murphy", bad, fake_embedder)


def _write_three_level_game(games_dir: Path) -> None:
    manifest = {
        "slug": "mini",
        "title": "Mini",
        "creature_name": "Mini",
        "subject_name": "Nobody",
        "wiki_title": "Nobody",
        "persona_prompt": "Placeholder",
        "theme_config": {"creatures": {}},
        "question_cooldown_days": 7,
        "levels": ["a", "b", "c"],
        "difficulties": ["easy", "hard"],
        "descent_file": "mini.json",
    }
    questions = [
        {
            "id": f"m{i}",
            "level": level,
            "difficulty": difficulty,
            "prompt": f"Prompt {i}",
            "hint": "Hint",
            "canonicalAnswer": f"Answer {i}",
            "aliases": [],
            "anchors": [],
            "decoys": [],
        }
        for i, (level, difficulty) in enumerate(
            [("a", "easy"), ("b", "easy"), ("c", "hard")], start=1
        )
    ]
    descent = {"descentId": "2026-12-20-mini", "questions": questions}
    (games_dir / "mini.yaml").write_text(yaml.safe_dump(manifest), encoding="utf-8")
    (games_dir / "mini.json").write_text(json.dumps(descent), encoding="utf-8")


def test_three_level_game_seeds_and_links_by_level(
    tmp_path: Path, monkeypatch, fake_embedder: FakeEmbedder
):
    _write_three_level_game(tmp_path)
    monkeypatch.setattr(seed, "GAMES_DIR", tmp_path)

    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    try:
        with factory() as session, session.begin():
            seed_game(session, "mini", embedder=fake_embedder)

        with factory() as session:
            links = session.scalars(
                select(DescentQuestion).order_by(DescentQuestion.position)
            ).all()
            assert [(link.position, link.level_key) for link in links] == [
                (0, "a"),
                (1, "b"),
                (2, "c"),
            ]
    finally:
        engine.dispose()
