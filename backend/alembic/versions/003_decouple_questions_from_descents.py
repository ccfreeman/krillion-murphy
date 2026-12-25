"""Decouple questions from descents: per-game question bank plus descent_questions join table.

Revision ID: 003
Revises: 002
Create Date: 2026-12-24

"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "003"
down_revision: str | None = "002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "games",
        sa.Column(
            "question_cooldown_days", sa.Integer(), nullable=False, server_default="30"
        ),
    )
    op.add_column(
        "games",
        sa.Column("levels", postgresql.JSONB(), nullable=False, server_default="[]"),
    )
    op.add_column(
        "games",
        sa.Column(
            "difficulties", postgresql.JSONB(), nullable=False, server_default="[]"
        ),
    )

    op.create_table(
        "descent_questions",
        sa.Column(
            "descent_id",
            sa.Uuid(),
            sa.ForeignKey("descents.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "question_id",
            sa.Uuid(),
            sa.ForeignKey("questions.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("level_key", sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint(
            "descent_id", "question_id", name="pk_descent_questions"
        ),
        sa.UniqueConstraint(
            "descent_id", "position", name="uq_descent_questions_descent_position"
        ),
    )
    op.create_index(
        "ix_descent_questions_question_id", "descent_questions", ["question_id"]
    )

    # Preserve today's descent layout before the old columns are dropped.
    op.execute(
        "INSERT INTO descent_questions (descent_id, question_id, position, level_key) "
        "SELECT descent_id, id, position, depth_tier FROM questions"
    )

    op.drop_constraint("uq_questions_descent_key", "questions", type_="unique")
    op.drop_index("ix_questions_descent_position", table_name="questions")
    op.drop_column("questions", "descent_id")
    op.drop_column("questions", "position")
    op.drop_column("questions", "depth_tier")
    op.drop_column("questions", "creature_key")

    op.add_column(
        "questions",
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.add_column(
        "questions",
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    # Assumes one row per (game, question_key); the legacy data has a single published descent.
    op.create_unique_constraint(
        "uq_questions_game_key", "questions", ["game_slug", "question_key"]
    )


def downgrade() -> None:
    op.drop_constraint("uq_questions_game_key", "questions", type_="unique")
    op.drop_column("questions", "created_at")
    op.drop_column("questions", "is_active")

    op.add_column("questions", sa.Column("descent_id", sa.Uuid(), nullable=True))
    op.add_column("questions", sa.Column("position", sa.Integer(), nullable=True))
    op.add_column("questions", sa.Column("depth_tier", sa.Text(), nullable=True))
    op.add_column("questions", sa.Column("creature_key", sa.Text(), nullable=True))
    # Lossy: a question linked to several descents keeps only its most recent link.
    op.execute(
        "UPDATE questions q SET descent_id = dq.descent_id, position = dq.position, depth_tier = dq.level_key, "
        "creature_key = '' FROM ("
        "  SELECT DISTINCT ON (dq.question_id) dq.question_id, dq.descent_id, dq.position, dq.level_key "
        "  FROM descent_questions dq JOIN descents d ON d.id = dq.descent_id "
        "  ORDER BY dq.question_id, d.descent_date DESC"
        ") dq WHERE q.id = dq.question_id"
    )
    op.alter_column("questions", "descent_id", nullable=False)
    op.alter_column("questions", "position", nullable=False)
    op.alter_column("questions", "depth_tier", nullable=False)
    op.alter_column("questions", "creature_key", nullable=False)
    op.create_foreign_key(
        "questions_descent_id_fkey",
        "questions",
        "descents",
        ["descent_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_unique_constraint(
        "uq_questions_descent_key", "questions", ["descent_id", "question_key"]
    )
    op.create_index(
        "ix_questions_descent_position", "questions", ["descent_id", "position"]
    )

    op.drop_index("ix_descent_questions_question_id", table_name="descent_questions")
    op.drop_table("descent_questions")

    op.drop_column("games", "difficulties")
    op.drop_column("games", "levels")
    op.drop_column("games", "question_cooldown_days")
