"""Initial multi-game schema: games, descents, questions, question_anchors.

Revision ID: 001
Revises:
Create Date: 2026-12-22

"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "games",
        sa.Column("slug", sa.Text(), primary_key=True),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("creature_name", sa.Text(), nullable=False),
        sa.Column("subject_name", sa.Text(), nullable=False),
        sa.Column("wiki_title", sa.Text(), nullable=False),
        sa.Column("persona_prompt", sa.Text(), nullable=False),
        sa.Column("theme_config", postgresql.JSONB(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
    )

    op.create_table(
        "descents",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("game_slug", sa.Text(), sa.ForeignKey("games.slug"), nullable=False),
        sa.Column("descent_key", sa.Text(), nullable=False),
        sa.Column("descent_date", sa.Date(), nullable=False),
        sa.Column("status", sa.Text(), nullable=False, server_default="published"),
        sa.UniqueConstraint("game_slug", "descent_key", name="uq_descents_game_key"),
    )
    op.create_index("ix_descents_game_date", "descents", ["game_slug", "descent_date"])

    op.create_table(
        "questions",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "descent_id",
            sa.Uuid(),
            sa.ForeignKey("descents.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("game_slug", sa.Text(), sa.ForeignKey("games.slug"), nullable=False),
        sa.Column("question_key", sa.Text(), nullable=False),
        sa.Column("depth_tier", sa.Text(), nullable=False),
        sa.Column("difficulty", sa.Text(), nullable=False),
        sa.Column("creature_key", sa.Text(), nullable=False),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column("hint", sa.Text(), nullable=False),
        sa.Column("canonical_answer", sa.Text(), nullable=False),
        sa.Column("aliases", postgresql.JSONB(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.UniqueConstraint(
            "descent_id", "question_key", name="uq_questions_descent_key"
        ),
    )
    op.create_index(
        "ix_questions_descent_position", "questions", ["descent_id", "position"]
    )

    op.create_table(
        "question_anchors",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "question_id",
            sa.Uuid(),
            sa.ForeignKey("questions.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("anchor_type", sa.Text(), nullable=False, server_default="anchor"),
        sa.Column("text", sa.Text(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("question_anchors")
    op.drop_index("ix_questions_descent_position", table_name="questions")
    op.drop_table("questions")
    op.drop_index("ix_descents_game_date", table_name="descents")
    op.drop_table("descents")
    op.drop_table("games")
