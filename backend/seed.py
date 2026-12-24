"""Idempotently load a game manifest and its descent (with embeddings) into the database.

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
from orm import Descent, Game, Question, QuestionAnchor
from services.embeddings import Embedder, get_embedder
from services.scoring import normalize_answer

GAMES_DIR = Path(__file__).resolve().parent / "games"

# Anchor buckets: exact (canonical + aliases), near_miss (partial-credit phrases), decoy (red herrings).
BUCKET_EXACT = "exact"
BUCKET_NEAR_MISS = "near_miss"
BUCKET_DECOY = "decoy"

AnchorKey = tuple[str, str, str]  # (question_key, anchor_type, text)


def load_manifest(slug: str) -> dict[str, Any]:
    path = GAMES_DIR / f"{slug}.yaml"
    if not path.exists():
        raise FileNotFoundError(f"No manifest for game '{slug}' at {path}")
    manifest = yaml.safe_load(path.read_text(encoding="utf-8"))
    if manifest.get("slug") != slug:
        raise ValueError(f"Manifest {path.name} declares slug {manifest.get('slug')!r}, expected {slug!r}")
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
    fields = {
        "title": manifest["title"],
        "creature_name": manifest["creature_name"],
        "subject_name": manifest["subject_name"],
        "wiki_title": manifest["wiki_title"],
        "persona_prompt": manifest["persona_prompt"],
        "theme_config": manifest["theme_config"],
        "is_active": manifest.get("is_active", True),
    }
    game = session.get(Game, manifest["slug"])
    if game is None:
        session.add(Game(slug=manifest["slug"], **fields))
    else:
        for name, value in fields.items():
            setattr(game, name, value)


def collect_reusable_embeddings(row: Descent, model_name: str) -> dict[AnchorKey, list[float]]:
    """Embeddings already stored for this descent under the same model. Unchanged text is never re-embedded."""
    reusable: dict[AnchorKey, list[float]] = {}
    for question in row.questions:
        for anchor in question.anchors:
            if anchor.embedding is not None and anchor.embedding_model == model_name:
                key = (question.question_key, anchor.anchor_type, anchor.text)
                reusable[key] = list(anchor.embedding)
    return reusable


def upsert_descent(session: Session, game_slug: str, descent: dict[str, Any], embedder: Embedder) -> None:
    descent_key = descent["descentId"]
    # Descent ids are prefixed with their ISO date, e.g. "2026-12-20-poc".
    descent_date = date.fromisoformat(descent_key[:10])

    row = session.scalars(
        select(Descent).where(Descent.game_slug == game_slug, Descent.descent_key == descent_key)
    ).one_or_none()
    if row is None:
        row = Descent(game_slug=game_slug, descent_key=descent_key, descent_date=descent_date)
        session.add(row)
        session.flush()
        reusable: dict[AnchorKey, list[float]] = {}
    else:
        row.descent_date = descent_date
        row.status = "published"
        reusable = collect_reusable_embeddings(row, embedder.model_name)
        # Replace children so re-running the seed picks up edits to the JSON.
        row.questions.clear()
        session.flush()

    # Embed only the anchors that are new or whose text changed. Guesses are normalized before
    # embedding, so anchors are normalized the same way.
    pending: list[AnchorKey] = []
    for item in descent["questions"]:
        for anchor_type, text in anchor_buckets(item):
            key = (item["id"], anchor_type, text)
            if key not in reusable:
                pending.append(key)
    if pending:
        vectors = embedder.embed_many([normalize_answer(text) for _, _, text in pending])
        reusable.update(zip(pending, vectors, strict=True))

    for position, item in enumerate(descent["questions"]):
        question = Question(
            descent_id=row.id,
            game_slug=game_slug,
            question_key=item["id"],
            depth_tier=item["depth"],
            difficulty=item["difficulty"],
            creature_key=item["creature"],
            prompt=item["prompt"],
            hint=item["hint"],
            canonical_answer=item["canonicalAnswer"],
            aliases=list(item["aliases"]),
            position=position,
        )
        question.anchors = [
            QuestionAnchor(
                anchor_type=anchor_type,
                text=text,
                embedding=reusable[(item["id"], anchor_type, text)],
                embedding_model=embedder.model_name,
            )
            for anchor_type, text in anchor_buckets(item)
        ]
        session.add(question)


def seed_game(session: Session, slug: str, embedder: Embedder | None = None) -> None:
    embedder = embedder or get_embedder()
    manifest = load_manifest(slug)
    upsert_game(session, manifest)
    session.flush()
    upsert_descent(session, slug, load_descent_file(manifest), embedder)


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed a game manifest and its descent into the database.")
    parser.add_argument("--game", required=True, help="Game slug, matching backend/games/<slug>.yaml")
    args = parser.parse_args()

    # Schema is owned by Alembic; run `uv run alembic upgrade head` before seeding.
    with Session(get_engine()) as session, session.begin():
        seed_game(session, args.game)
    print(f"Seeded game '{args.game}'.")


if __name__ == "__main__":
    main()
