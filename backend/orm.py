"""ORM models for the shared multi-game database. Every game-owned row carries a `game_slug`.

Questions are a per-game bank. A descent links to its questions through `DescentQuestion`, so one
question can be reused across descents and its usage history is derived from those links.
"""

import uuid
from datetime import date, datetime
from typing import Any

from pgvector.sqlalchemy import Vector
from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Text,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

# JSONB in Postgres (Neon); plain JSON elsewhere so tests can run on SQLite.
JsonType = JSON().with_variant(JSONB(), "postgresql")

EMBEDDING_DIMENSIONS = 384
# pgvector on Postgres (Neon); plain JSON on SQLite so tests can run in-memory.
EMBEDDING_TYPE = Vector(EMBEDDING_DIMENSIONS).with_variant(JSON(), "sqlite")


class Base(DeclarativeBase):
    pass


class Game(Base):
    __tablename__ = "games"

    slug: Mapped[str] = mapped_column(Text, primary_key=True)
    title: Mapped[str] = mapped_column(Text)
    creature_name: Mapped[str] = mapped_column(Text)
    subject_name: Mapped[str] = mapped_column(Text)
    wiki_title: Mapped[str] = mapped_column(Text)
    persona_prompt: Mapped[str] = mapped_column(Text)
    theme_config: Mapped[dict[str, Any]] = mapped_column(JsonType)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    # Days before a question may be reused in a new descent.
    question_cooldown_days: Mapped[int] = mapped_column(
        Integer, default=30, server_default="30"
    )
    # Ordered level keys (shallowest first). A descent has one question per level.
    levels: Mapped[list[str]] = mapped_column(
        JsonType, default=list, server_default="[]"
    )
    # Allowed `Question.difficulty` values.
    difficulties: Mapped[list[str]] = mapped_column(
        JsonType, default=list, server_default="[]"
    )


class Descent(Base):
    __tablename__ = "descents"
    __table_args__ = (
        UniqueConstraint("game_slug", "descent_key", name="uq_descents_game_key"),
        Index("ix_descents_game_date", "game_slug", "descent_date"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    game_slug: Mapped[str] = mapped_column(ForeignKey("games.slug"))
    descent_key: Mapped[str] = mapped_column(Text)
    descent_date: Mapped[date] = mapped_column(Date)
    status: Mapped[str] = mapped_column(Text, default="published")

    descent_questions: Mapped[list[DescentQuestion]] = relationship(
        back_populates="descent",
        cascade="all, delete-orphan",
        order_by="DescentQuestion.position",
    )


class Question(Base):
    """A reusable question in a game's bank. Usage is derived from `DescentQuestion` rows."""

    __tablename__ = "questions"
    __table_args__ = (
        UniqueConstraint("game_slug", "question_key", name="uq_questions_game_key"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    game_slug: Mapped[str] = mapped_column(ForeignKey("games.slug"))
    question_key: Mapped[str] = mapped_column(Text)
    difficulty: Mapped[str] = mapped_column(Text)
    prompt: Mapped[str] = mapped_column(Text)
    hint: Mapped[str] = mapped_column(Text)
    canonical_answer: Mapped[str] = mapped_column(Text)
    aliases: Mapped[list[str]] = mapped_column(JsonType, default=list)
    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default="true"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    anchors: Mapped[list[QuestionAnchor]] = relationship(
        back_populates="question", cascade="all, delete-orphan"
    )
    descent_questions: Mapped[list[DescentQuestion]] = relationship(
        back_populates="question"
    )


class DescentQuestion(Base):
    """A question's slot in one descent: `position` indexes `Game.levels`, `level_key` names it."""

    __tablename__ = "descent_questions"
    __table_args__ = (
        UniqueConstraint(
            "descent_id", "position", name="uq_descent_questions_descent_position"
        ),
        Index("ix_descent_questions_question_id", "question_id"),
    )

    descent_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("descents.id", ondelete="CASCADE"), primary_key=True
    )
    question_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("questions.id", ondelete="RESTRICT"), primary_key=True
    )
    position: Mapped[int] = mapped_column(Integer)
    level_key: Mapped[str] = mapped_column(Text)

    descent: Mapped[Descent] = relationship(back_populates="descent_questions")
    question: Mapped[Question] = relationship(back_populates="descent_questions")


class QuestionAnchor(Base):
    """A phrase in one of three semantic buckets: 'exact', 'near_miss', or 'decoy'.

    `embedding` holds the vector for `text`, produced by the model named in `embedding_model`.
    """

    __tablename__ = "question_anchors"
    __table_args__ = (
        UniqueConstraint(
            "question_id",
            "anchor_type",
            "text",
            name="uq_question_anchors_question_type_text",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    question_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE")
    )
    anchor_type: Mapped[str] = mapped_column(Text, default="near_miss")
    text: Mapped[str] = mapped_column(Text)
    # Plain JSON on SQLite (tests); pgvector on Postgres (Neon).
    embedding: Mapped[list[float] | None] = mapped_column(EMBEDDING_TYPE, nullable=True)
    embedding_model: Mapped[str | None] = mapped_column(Text, nullable=True)

    question: Mapped[Question] = relationship(back_populates="anchors")
