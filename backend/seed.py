"""Idempotently load a game manifest, its question bank (with embeddings), and a descent into the database.

Usage (from backend/):
    uv run python -m seed --game krillion-murphy
"""

import argparse
import json
from datetime import date
from pathlib import Path
from typing import Any

import yaml
from sqlalchemy import select
from sqlalchemy.orm import Session

from db import get_engine
from orm import Descent, DescentQuestion, Game, Question, QuestionAnchor
from services.embeddings import Embedder, get_embedder
from services.scoring import normalize_answer

GAMES_DIR = Path(__file__).resolve().parent / "games"

# Anchor buckets: exact (canonical + aliases), near_miss (partial-credit phrases), decoy (red herrings).
BUCKET_EXACT = "exact"
BUCKET_NEAR_MISS = "near_miss"
BUCKET_DECOY = "decoy"

DEFAULT_COOLDOWN_DAYS = 30

AnchorKey = tuple[str, str]  # (anchor_type, text)
Slot = tuple[int, str, dict[str, Any]]  # (position, level_key, question item)


def load_manifest(slug: str) -> dict[str, Any]:
    path = GAMES_DIR / f"{slug}.yaml"
    if not path.exists():
        raise FileNotFoundError(f"No manifest for game '{slug}' at {path}")
    manifest = yaml.safe_load(path.read_text(encoding="utf-8"))
    if manifest.get("slug") != slug:
        raise ValueError(
            f"Manifest {path.name} declares slug {manifest.get('slug')!r}, expected {slug!r}"
        )
    return manifest


def load_descent_file(manifest: dict[str, Any]) -> dict[str, Any]:
    path = (GAMES_DIR / manifest["descent_file"]).resolve()
    return json.loads(path.read_text(encoding="utf-8"))


def anchor_buckets(item: dict[str, Any]) -> list[tuple[str, str]]:
    """All (anchor_type, text) rows for one question, de-duplicated within each bucket."""
    buckets = [
        (BUCKET_EXACT, [item["canonicalAnswer"], *item["aliases"]]),
        (BUCKET_NEAR_MISS, item["anchors"]),
        (BUCKET_DECOY, item.get("decoys", [])),
    ]
    rows: list[tuple[str, str]] = []
    seen: set[tuple[str, str]] = set()
    for anchor_type, texts in buckets:
        for text in texts:
            if text.strip() and (anchor_type, text) not in seen:
                seen.add((anchor_type, text))
                rows.append((anchor_type, text))
    return rows


def upsert_game(session: Session, manifest: dict[str, Any]) -> None:
    levels: list[str] = list(manifest["levels"])
    if not levels or len(set(levels)) != len(levels):
        raise ValueError(
            f"Game '{manifest['slug']}' levels must be a non-empty list of unique keys"
        )
    fields = {
        "title": manifest["title"],
        "creature_name": manifest["creature_name"],
        "subject_name": manifest["subject_name"],
        "wiki_title": manifest["wiki_title"],
        "persona_prompt": manifest["persona_prompt"],
        "theme_config": manifest["theme_config"],
        "is_active": manifest.get("is_active", True),
        "question_cooldown_days": manifest.get(
            "question_cooldown_days", DEFAULT_COOLDOWN_DAYS
        ),
        "levels": levels,
        "difficulties": list(manifest["difficulties"]),
    }
    game = session.get(Game, manifest["slug"])
    if game is None:
        session.add(Game(slug=manifest["slug"], **fields))
    else:
        for name, value in fields.items():
            setattr(game, name, value)


def plan_slots(game: Game, descent: dict[str, Any]) -> list[Slot]:
    """Map each question in the descent JSON to its level slot. Raises ValueError on any mismatch."""
    descent_key = descent["descentId"]
    items = descent["questions"]
    if len(items) != len(game.levels):
        raise ValueError(
            f"Descent '{descent_key}' has {len(items)} questions; game '{game.slug}' has "
            f"{len(game.levels)} levels and needs exactly one question per level"
        )
    slots: list[Slot] = []
    for item in items:
        # `level` is the generic name; `depth` is accepted so sample.json matches the frontend fallback.
        level_key = item.get("level") or item.get("depth")
        if level_key not in game.levels:
            raise ValueError(
                f"Question '{item['id']}' in '{descent_key}' has unknown level {level_key!r}"
            )
        if item["difficulty"] not in game.difficulties:
            raise ValueError(
                f"Question '{item['id']}' in '{descent_key}' has unknown difficulty {item['difficulty']!r}"
            )
        slots.append((game.levels.index(level_key), level_key, item))
    if len({position for position, _, _ in slots}) != len(game.levels):
        raise ValueError(f"Descent '{descent_key}' must use each level exactly once")
    return sorted(slots, key=lambda slot: slot[0])


def reusable_anchor_embeddings(
    question: Question, model_name: str
) -> dict[AnchorKey, list[float]]:
    """Embeddings already stored on this question under the same model. Unchanged text is never re-embedded."""
    return {
        (anchor.anchor_type, anchor.text): list(anchor.embedding)
        for anchor in question.anchors
        if anchor.embedding is not None and anchor.embedding_model == model_name
    }


def upsert_question(
    session: Session, game_slug: str, item: dict[str, Any], embedder: Embedder
) -> Question:
    fields = {
        "difficulty": item["difficulty"],
        "prompt": item["prompt"],
        "hint": item["hint"],
        "canonical_answer": item["canonicalAnswer"],
        "aliases": list(item["aliases"]),
    }
    question = session.scalars(
        select(Question).where(
            Question.game_slug == game_slug, Question.question_key == item["id"]
        )
    ).one_or_none()
    if question is None:
        question = Question(game_slug=game_slug, question_key=item["id"], **fields)
        session.add(question)
        session.flush()
        reusable: dict[AnchorKey, list[float]] = {}
    else:
        for name, value in fields.items():
            setattr(question, name, value)
        reusable = reusable_anchor_embeddings(question, embedder.model_name)
        # Replace anchors so edits to the JSON take effect. Flush the deletes before re-inserting
        # the same (question, type, text) rows, which the unique constraint would otherwise reject.
        question.anchors.clear()
        session.flush()

    buckets = anchor_buckets(item)
    pending = [key for key in buckets if key not in reusable]
    if pending:
        # Guesses are normalized before embedding, so anchors are normalized the same way.
        vectors = embedder.embed_many([normalize_answer(text) for _, text in pending])
        reusable.update(zip(pending, vectors, strict=True))

    question.anchors = [
        QuestionAnchor(
            anchor_type=anchor_type,
            text=text,
            embedding=reusable[(anchor_type, text)],
            embedding_model=embedder.model_name,
        )
        for anchor_type, text in buckets
    ]
    return question


def upsert_descent(
    session: Session, game_slug: str, descent: dict[str, Any], embedder: Embedder
) -> None:
    game = session.get(Game, game_slug)
    if game is None:
        raise ValueError(f"Game '{game_slug}' must be upserted before its descents")
    slots = plan_slots(game, descent)

    descent_key = descent["descentId"]
    # Descent ids are prefixed with their ISO date, e.g. "2026-12-20-poc".
    descent_date = date.fromisoformat(descent_key[:10])
    row = session.scalars(
        select(Descent).where(
            Descent.game_slug == game_slug, Descent.descent_key == descent_key
        )
    ).one_or_none()
    if row is None:
        row = Descent(
            game_slug=game_slug, descent_key=descent_key, descent_date=descent_date
        )
        session.add(row)
    else:
        row.descent_date = descent_date
        row.status = "published"
    session.flush()

    # Replace this descent's slot links only. Questions are a bank, so they are upserted, never deleted.
    row.descent_questions.clear()
    session.flush()

    for position, level_key, item in slots:
        question = upsert_question(session, game_slug, item, embedder)
        session.flush()
        row.descent_questions.append(
            DescentQuestion(
                question_id=question.id, position=position, level_key=level_key
            )
        )
    session.flush()


def seed_game(session: Session, slug: str, embedder: Embedder | None = None) -> None:
    embedder = embedder or get_embedder()
    manifest = load_manifest(slug)
    upsert_game(session, manifest)
    session.flush()
    upsert_descent(session, slug, load_descent_file(manifest), embedder)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Seed a game manifest and its descent into the database."
    )
    parser.add_argument(
        "--game", required=True, help="Game slug, matching backend/games/<slug>.yaml"
    )
    args = parser.parse_args()

    # Schema is owned by Alembic; run `uv run alembic upgrade head` before seeding.
    with Session(get_engine()) as session, session.begin():
        seed_game(session, args.game)
    print(f"Seeded game '{args.game}'.")


if __name__ == "__main__":
    main()
