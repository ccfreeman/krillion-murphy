"""Add pgvector embeddings and semantic anchor buckets to question_anchors.

Revision ID: 002
Revises: 001
Create Date: 2026-12-22

"""

from collections.abc import Sequence

import sqlalchemy as sa
from pgvector.sqlalchemy import Vector

from alembic import op

revision: str = "002"
down_revision: str | None = "001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

EMBEDDING_DIMENSIONS = 384


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")
    op.add_column(
        "question_anchors",
        sa.Column("embedding", Vector(EMBEDDING_DIMENSIONS), nullable=True),
    )
    op.add_column(
        "question_anchors", sa.Column("embedding_model", sa.Text(), nullable=True)
    )
    # Legacy 'anchor' rows have no embeddings or buckets. Clear them; the seed run that follows
    # this migration in deploy-backend.yml repopulates every bucket with embeddings.
    op.execute("DELETE FROM question_anchors")
    op.alter_column("question_anchors", "anchor_type", server_default="near_miss")
    # No HNSW index yet: each guess only scans ~10-20 rows for one question.
    op.create_unique_constraint(
        "uq_question_anchors_question_type_text",
        "question_anchors",
        ["question_id", "anchor_type", "text"],
    )


def downgrade() -> None:
    op.drop_constraint(
        "uq_question_anchors_question_type_text", "question_anchors", type_="unique"
    )
    op.alter_column("question_anchors", "anchor_type", server_default="anchor")
    op.drop_column("question_anchors", "embedding_model")
    op.drop_column("question_anchors", "embedding")
