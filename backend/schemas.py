"""Request and response models. JSON is camelCase to match frontend/src/types/game.ts."""

from typing import Any

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from services.scoring import InsightTier

MAX_GUESS_LENGTH = 500


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class GameSummary(CamelModel):
    slug: str
    title: str
    creature_name: str


class GameConfig(GameSummary):
    theme_config: dict[str, Any]


class PublicQuestion(CamelModel):
    """Client-safe question: never contains answers, aliases, or anchors."""

    id: str
    depth: str
    difficulty: str
    prompt: str
    hint: str


class DescentResponse(CamelModel):
    descent_id: str
    questions: list[PublicQuestion]


class ScoreRequest(CamelModel):
    question_id: str = Field(min_length=1, max_length=64)
    guess: str = Field(default="", max_length=MAX_GUESS_LENGTH)
    prior_guesses: list[str] = Field(default_factory=list, max_length=100)
    timed_out: bool = False


class ScoreResponse(CamelModel):
    question_id: str
    guess: str
    depth_gained_m: int
    insight_tier: InsightTier
    flavor_text: str
    timed_out: bool
    repeated_past_life_answer: bool
