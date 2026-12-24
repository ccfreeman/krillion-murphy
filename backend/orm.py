"""ORM models for the shared multi-game database. Every game-owned row carries a `game_slug`."""

import uuid
from datetime import date
from typing import Any

from pgvector.sqlalchemy import Vector
from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    ForeignKey,
    Index,
    Integer,
    Text,
    UniqueConstraint,
    Uuid,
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

    questions: Mapped[list[Question]] = relationship(
        back_populates="descent", cascade="all, delete-orphan", order_by="Question.position"
    )


class Question(Base):
    __tablename__ = "questions"
    __table_args__ = (
        UniqueConstraint("descent_id", "question_key", name="uq_questions_descent_key"),
        Index("ix_questions_descent_position", "descent_id", "position"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    descent_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("descents.id", ondelete="CASCADE"))
    game_slug: Mapped[str] = mapped_column(ForeignKey("games.slug"))
    question_key: Mapped[str] = mapped_column(Text)
    depth_tier: Mapped[str] = mapped_column(Text)
    difficulty: Mapped[str] = mapped_column(Text)
    creature_key: Mapped[str] = mapped_column(Text)
    prompt: Mapped[str] = mapped_column(Text)
    hint: Mapped[str] = mapped_column(Text)
    canonical_answer: Mapped[str] = mapped_column(Text)
    aliases: Mapped[list[str]] = mapped_column(JsonType, default=list)
    position: Mapped[int] = mapped_column(Integer)

    descent: Mapped[Descent] = relationship(back_populates="questions")
    anchors: Mapped[list[QuestionAnchor]] = relationship(
        back_populates="question", cascade="all, delete-orphan"
    )


class QuestionAnchor(Base):
    """A phrase in one of three semantic buckets: 'exact', 'near_miss', or 'decoy'.

    `embedding` holds the vector for `text`, produced by the model named in `embedding_model`.
    """

    __tablename__ = "question_anchors"
    __table_args__ = (
        UniqueConstraint("question_id", "anchor_type", "text", name="uq_question_anchors_question_type_text"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    question_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"))
    anchor_type: Mapped[str] = mapped_column(Text, default="near_miss")
    text: Mapped[str] = mapped_column(Text)
    # Plain JSON on SQLite (tests); pgvector on Postgres (Neon).
    embedding: Mapped[list[float] | None] = mapped_column(EMBEDDING_TYPE, nullable=True)
    embedding_model: Mapped[str | None] = mapped_column(Text, nullable=True)

    question: Mapped[Question] = relationship(back_populates="anchors")
