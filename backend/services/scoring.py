"""Deterministic answer scoring. Ported from frontend/src/services/scoring.ts and utils/normalize.ts.

Pure functions only: no database or HTTP access, so they are easy to test in isolation.
"""

import re
import unicodedata
from dataclasses import dataclass
from typing import Literal

InsightTier = Literal["still_water", "faint_ripple", "past_life_echo", "awakened_memory"]

MAX_ROUND_DEPTH_M = 2000
PARTIAL_DEPTH_CAP_M = 1800
METERS_PER_ANCHOR = 600
PAST_LIFE_ECHO_THRESHOLD_M = 1200

_NON_ALPHANUMERIC = re.compile(r"[^a-z0-9]+")


def normalize_answer(text: str) -> str:
    """Lowercase, strip diacritics and punctuation, collapse whitespace."""
    decomposed = unicodedata.normalize("NFD", text)
    # Same range the frontend strips: U+0300 through U+036F (combining diacritical marks).
    without_marks = "".join(ch for ch in decomposed if not ("\u0300" <= ch <= "\u036f"))
    return _NON_ALPHANUMERIC.sub(" ", without_marks.lower()).strip()


@dataclass(frozen=True)
class Grading:
    """The grading data for one question. Never sent to clients."""

    canonical_answer: str
    aliases: list[str]
    anchors: list[str]


def compute_depth_gain(grading: Grading, normalized_guess: str) -> int:
    exact_targets = {normalize_answer(text) for text in [grading.canonical_answer, *grading.aliases]}
    if normalized_guess in exact_targets:
        return MAX_ROUND_DEPTH_M

    # Anchor overlap: each anchor phrase found in the guess carves out a little more depth.
    padded = f" {normalized_guess} "
    matches = sum(
        1
        for anchor in (normalize_answer(text) for text in grading.anchors)
        if anchor and f" {anchor} " in padded
    )
    return min(PARTIAL_DEPTH_CAP_M, matches * METERS_PER_ANCHOR)


def score_depth(grading: Grading, guess: str) -> int:
    normalized = normalize_answer(guess)
    return compute_depth_gain(grading, normalized) if normalized else 0


def tier_for_depth(depth_m: int) -> InsightTier:
    if depth_m >= MAX_ROUND_DEPTH_M:
        return "awakened_memory"
    if depth_m >= PAST_LIFE_ECHO_THRESHOLD_M:
        return "past_life_echo"
    if depth_m > 0:
        return "faint_ripple"
    return "still_water"


def is_repeated_past_life_answer(guess: str, prior_guesses: list[str]) -> bool:
    normalized = normalize_answer(guess)
    if not normalized:
        return False
    return normalized in {normalize_answer(prior) for prior in prior_guesses}
