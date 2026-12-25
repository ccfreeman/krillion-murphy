"""Game-agnostic routes. Every endpoint is scoped by `{game_slug}`."""

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from db import get_session
from orm import Descent, DescentQuestion, Game, Question
from schemas import (
    DescentResponse,
    GameConfig,
    GameSummary,
    PublicQuestion,
    ScoreRequest,
    ScoreResponse,
)
from services.embeddings import Embedder, get_embedder
from services.scoring import (
    BUCKET_DECOY,
    BUCKET_NEAR_MISS,
    Grading,
    ScoreOutcome,
    is_repeated_past_life_answer,
    score_guess,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/games", tags=["games"])

SessionDep = Annotated[Session, Depends(get_session)]
EmbedderDep = Annotated[Embedder, Depends(get_embedder)]


def _log_outcome(game_slug: str, question_id: str, outcome: ScoreOutcome) -> None:
    """One structured line per guess so Cloud Run logs show the raw similarities for threshold tuning."""
    scores = outcome.scores
    logger.info(
        "score game=%s question=%s stage=%s depth_m=%s exact_sim=%s near_miss_sim=%s decoy_sim=%s",
        game_slug,
        question_id,
        outcome.stage,
        outcome.depth_gained_m,
        None if scores is None else round(scores.exact, 4),
        None if scores is None else round(scores.near_miss, 4),
        None if scores is None else round(scores.decoy, 4),
    )


def _active_game(session: Session, game_slug: str) -> Game:
    game = session.get(Game, game_slug)
    if game is None or not game.is_active:
        raise HTTPException(status_code=404, detail=f"Unknown game '{game_slug}'")
    return game


@router.get("", response_model=list[GameSummary])
def list_games(session: SessionDep) -> list[GameSummary]:
    games = session.scalars(
        select(Game).where(Game.is_active.is_(True)).order_by(Game.slug)
    )
    return [
        GameSummary(slug=g.slug, title=g.title, creature_name=g.creature_name)
        for g in games
    ]


@router.get("/{game_slug}/config", response_model=GameConfig)
def get_config(game_slug: str, session: SessionDep) -> GameConfig:
    game = _active_game(session, game_slug)
    return GameConfig(
        slug=game.slug,
        title=game.title,
        creature_name=game.creature_name,
        theme_config=game.theme_config,
    )


@router.get("/{game_slug}/descent/today", response_model=DescentResponse)
def get_today_descent(game_slug: str, session: SessionDep) -> DescentResponse:
    _active_game(session, game_slug)
    descent = session.scalars(
        select(Descent)
        .where(Descent.game_slug == game_slug, Descent.status == "published")
        .order_by(Descent.descent_date.desc())
        .limit(1)
    ).one_or_none()
    if descent is None:
        raise HTTPException(
            status_code=404, detail=f"No published descent for '{game_slug}'"
        )

    return DescentResponse(
        descent_id=descent.descent_key,
        questions=[
            PublicQuestion(
                id=link.question.question_key,
                depth=link.level_key,
                difficulty=link.question.difficulty,
                prompt=link.question.prompt,
                hint=link.question.hint,
            )
            for link in descent.descent_questions
        ],
    )


@router.post("/{game_slug}/score", response_model=ScoreResponse)
def score(
    game_slug: str,
    body: ScoreRequest,
    session: SessionDep,
    embedder: EmbedderDep,
) -> ScoreResponse:
    game = _active_game(session, game_slug)
    # A question only exists under the game that owns it, so a cross-game id is a 404.
    # The level comes from the most recent descent that uses this question.
    row = session.execute(
        select(Question, DescentQuestion.level_key)
        .join(DescentQuestion, DescentQuestion.question_id == Question.id)
        .join(Descent, Descent.id == DescentQuestion.descent_id)
        .where(
            Question.game_slug == game_slug, Question.question_key == body.question_id
        )
        .order_by(Descent.descent_date.desc())
        .limit(1)
    ).first()
    if row is None:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown question '{body.question_id}' for '{game_slug}'",
        )
    question, level_key = row

    grading = Grading(
        canonical_answer=question.canonical_answer,
        aliases=list(question.aliases),
        anchors=[a.text for a in question.anchors if a.anchor_type == BUCKET_NEAR_MISS],
        decoys=[a.text for a in question.anchors if a.anchor_type == BUCKET_DECOY],
    )
    anchor_vectors = [
        (a.anchor_type, list(a.embedding))
        for a in question.anchors
        if a.embedding is not None
    ]
    outcome = score_guess(grading, body.guess, anchor_vectors, embedder.embed_one)
    depth_gained_m = outcome.depth_gained_m
    _log_outcome(game_slug, question.question_key, outcome)
    insight_tier = outcome.insight_tier

    creature = game.theme_config["creatures"][level_key]
    if body.timed_out and depth_gained_m == 0:
        flavor_text = creature["timeout_reaction"]
    else:
        flavor_text = creature["reactions"][insight_tier]

    return ScoreResponse(
        question_id=question.question_key,
        guess=body.guess,
        depth_gained_m=depth_gained_m,
        insight_tier=insight_tier,
        flavor_text=flavor_text,
        timed_out=body.timed_out,
        repeated_past_life_answer=is_repeated_past_life_answer(
            body.guess, body.prior_guesses
        ),
    )
