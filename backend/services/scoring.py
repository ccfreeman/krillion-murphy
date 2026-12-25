"""Answer scoring. Ported from frontend/src/services/scoring.ts, extended with semantic buckets.

Pipeline (see docs/semantic-scoring.md):
  Stage A:  normalized exact/alias match -> full depth; exact decoy match -> zero depth. No embedding call.
  Stage A2: typo tolerance. A guess within a small Damerau-Levenshtein budget of an exact target (and
            strictly closer than any decoy) earns full depth; the same for a decoy earns zero.
  Stage A3: phrase containment. A guess that contains an exact target (and no decoy) earns full depth;
            a guess that contains a decoy (and no exact target) earns zero. Mixed guesses fall through.
  Stage B:  embed the guess and take the max cosine similarity per bucket (exact, near_miss, decoy).
  Stage C:  bucket contrast. A decoy that clearly beats the best positive bucket zeroes the score.
            Otherwise near_miss/exact similarity maps onto a smooth depth curve.

Pure functions only: no database or HTTP access, so they are easy to test in isolation.
"""

import math
import re
import unicodedata
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field
from typing import Literal

InsightTier = Literal[
    "still_water", "faint_ripple", "past_life_echo", "awakened_memory"
]

# Which stage decided the score. Logged on each /score request for threshold tuning.
Stage = Literal["empty", "exact", "decoy", "typo", "containment", "keyword", "semantic"]

MAX_ROUND_DEPTH_M = 2000
PARTIAL_DEPTH_CAP_M = 1800
METERS_PER_ANCHOR = 600
PAST_LIFE_ECHO_THRESHOLD_M = 1200

# Stage B/C thresholds (cosine similarity, bge-small-en-v1.5).
NOISE_FLOOR_SIMILARITY = 0.55  # at or below this, a guess earns nothing.
PARTIAL_CEILING_SIMILARITY = 0.88  # reaches PARTIAL_DEPTH_CAP_M.
SEMANTIC_EXACT_SIMILARITY = 0.93  # an exact-bucket match this strong earns full depth.
# A decoy this far above the best positive bucket is a clear red herring.
DECOY_MARGIN = 0.03
DEPTH_STEP_M = 100

BUCKET_EXACT = "exact"
BUCKET_NEAR_MISS = "near_miss"
BUCKET_DECOY = "decoy"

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
    decoys: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class BucketScores:
    """Best cosine similarity per bucket. A bucket with no stored vectors scores 0."""

    exact: float
    near_miss: float
    decoy: float

    @property
    def best_positive(self) -> float:
        return max(self.exact, self.near_miss)


@dataclass(frozen=True)
class ScoreOutcome:
    depth_gained_m: int
    insight_tier: InsightTier
    stage: Stage = "empty"
    scores: BucketScores | None = None


AnchorVector = tuple[str, list[float]]  # (anchor_type, embedding)
EmbedQuery = Callable[[str], list[float]]


def cosine_similarity(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b, strict=True))
    norm = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b))
    return dot / norm if norm else 0.0


def bucket_scores(
    query: list[float], anchor_vectors: Iterable[AnchorVector]
) -> BucketScores:
    best = {BUCKET_EXACT: 0.0, BUCKET_NEAR_MISS: 0.0, BUCKET_DECOY: 0.0}
    for anchor_type, vector in anchor_vectors:
        if anchor_type in best:
            best[anchor_type] = max(best[anchor_type], cosine_similarity(query, vector))
    return BucketScores(
        exact=best[BUCKET_EXACT],
        near_miss=best[BUCKET_NEAR_MISS],
        decoy=best[BUCKET_DECOY],
    )


def semantic_depth(scores: BucketScores) -> int:
    """Stage C: bucket contrast and depth curve."""
    best = scores.best_positive
    # Red herring: a decoy clearly beating the best positive bucket means the player fell for a trap.
    # A decoy that merely ties the best positive bucket is a broad near-miss and keeps partial credit.
    if scores.decoy > best + DECOY_MARGIN:
        return 0
    if scores.exact >= SEMANTIC_EXACT_SIMILARITY:
        return MAX_ROUND_DEPTH_M
    if best <= NOISE_FLOOR_SIMILARITY:
        return 0
    span = PARTIAL_CEILING_SIMILARITY - NOISE_FLOOR_SIMILARITY
    fraction = min(1.0, (best - NOISE_FLOOR_SIMILARITY) / span)
    steps = round(fraction * PARTIAL_DEPTH_CAP_M / DEPTH_STEP_M)
    return min(PARTIAL_DEPTH_CAP_M, steps * DEPTH_STEP_M)


def compute_depth_gain(grading: Grading, normalized_guess: str) -> int:
    """Keyword-only fallback: used when a question has no stored embeddings yet."""
    exact_targets = {
        normalize_answer(text) for text in [grading.canonical_answer, *grading.aliases]
    }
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


def tier_for_depth(depth_m: int) -> InsightTier:
    if depth_m >= MAX_ROUND_DEPTH_M:
        return "awakened_memory"
    if depth_m >= PAST_LIFE_ECHO_THRESHOLD_M:
        return "past_life_echo"
    if depth_m > 0:
        return "faint_ripple"
    return "still_water"


def damerau_levenshtein(a: str, b: str) -> int:
    """Optimal string alignment distance: insert, delete, substitute, or swap adjacent characters (1 edit each)."""
    rows, cols = len(a) + 1, len(b) + 1
    dist = [[0] * cols for _ in range(rows)]
    for i in range(rows):
        dist[i][0] = i
    for j in range(cols):
        dist[0][j] = j
    for i in range(1, rows):
        for j in range(1, cols):
            cost = 0 if a[i - 1] == b[j - 1] else 1
            dist[i][j] = min(
                dist[i - 1][j] + 1,
                dist[i][j - 1] + 1,
                dist[i - 1][j - 1] + cost,
            )
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                dist[i][j] = min(dist[i][j], dist[i - 2][j - 2] + 1)
    return dist[rows - 1][cols - 1]


def max_typo_edits(target_len: int) -> int:
    """Edit budget for matching a target of this length. Short answers get no slack."""
    if target_len <= 3:
        return 0
    if target_len <= 5:
        return 1
    if target_len <= 10:
        return 2
    return max(2, target_len // 6)


def _nearest_typo_distance(normalized: str, targets: set[str]) -> int | None:
    """Smallest edit distance to any target that is within that target's typo budget."""
    within = [
        distance
        for target in targets
        if target
        and (distance := damerau_levenshtein(normalized, target))
        <= max_typo_edits(len(target))
    ]
    return min(within) if within else None


def _phrase_contained(normalized: str, targets: set[str]) -> bool:
    """Whole-word containment, so 'cork' matches 'i think cork' but not 'corky'."""
    padded = f" {normalized} "
    return any(f" {target} " in padded for target in targets if target)


def _outcome(
    depth_m: int, stage: Stage, scores: BucketScores | None = None
) -> ScoreOutcome:
    return ScoreOutcome(
        depth_gained_m=depth_m,
        insight_tier=tier_for_depth(depth_m),
        stage=stage,
        scores=scores,
    )


def score_guess(
    grading: Grading,
    guess: str,
    anchor_vectors: list[AnchorVector],
    embed_query: EmbedQuery,
) -> ScoreOutcome:
    """Full pipeline for one guess. `embed_query` is only called when Stages A to A3 do not decide."""
    normalized = normalize_answer(guess)
    if not normalized:
        return _outcome(0, "empty")

    exact_targets = {
        normalize_answer(text) for text in [grading.canonical_answer, *grading.aliases]
    }
    decoy_targets = {normalize_answer(text) for text in grading.decoys}

    # Stage A: exact and decoy equality.
    if normalized in exact_targets:
        return _outcome(MAX_ROUND_DEPTH_M, "exact")
    if normalized in decoy_targets:
        return _outcome(0, "decoy")

    # Stage A2: typos. The closer side wins; a tie is ambiguous and falls through.
    exact_distance = _nearest_typo_distance(normalized, exact_targets)
    decoy_distance = _nearest_typo_distance(normalized, decoy_targets)
    if exact_distance is not None and (
        decoy_distance is None or exact_distance < decoy_distance
    ):
        return _outcome(MAX_ROUND_DEPTH_M, "typo")
    if decoy_distance is not None and (
        exact_distance is None or decoy_distance < exact_distance
    ):
        return _outcome(0, "typo")

    # Stage A3: phrase containment. A mixed guess (both sides present) falls through.
    exact_contained = _phrase_contained(normalized, exact_targets)
    decoy_contained = _phrase_contained(normalized, decoy_targets)
    if exact_contained and not decoy_contained:
        return _outcome(MAX_ROUND_DEPTH_M, "containment")
    if decoy_contained and not exact_contained:
        return _outcome(0, "containment")

    if not anchor_vectors:
        return _outcome(compute_depth_gain(grading, normalized), "keyword")

    scores = bucket_scores(embed_query(normalized), anchor_vectors)
    return _outcome(semantic_depth(scores), "semantic", scores)


def score_depth(grading: Grading, guess: str) -> int:
    """Keyword-only depth. Kept for callers that have no embeddings available."""
    normalized = normalize_answer(guess)
    return compute_depth_gain(grading, normalized) if normalized else 0


def is_repeated_past_life_answer(guess: str, prior_guesses: list[str]) -> bool:
    normalized = normalize_answer(guess)
    if not normalized:
        return False
    return normalized in {normalize_answer(prior) for prior in prior_guesses}
