import pytest
from sqlalchemy import select

from orm import QuestionAnchor
from seed import seed_game
from services.scoring import (
    BucketScores,
    Grading,
    cosine_similarity,
    score_guess,
    semantic_depth,
)
from tests.fake_embedder import FakeEmbedder

Q1 = Grading(
    canonical_answer="Cork",
    aliases=["cork city", "county cork", "douglas"],
    anchors=["ireland", "irish", "cork", "munster", "douglas"],
    decoys=["Dublin", "Belfast", "Galway"],
)


def _vectors(
    embedder: FakeEmbedder, pairs: list[tuple[str, str]]
) -> list[tuple[str, list[float]]]:
    texts = [text for _, text in pairs]
    return [
        (kind, vector)
        for (kind, _), vector in zip(pairs, embedder.embed_many(texts), strict=True)
    ]


def test_cosine_similarity_of_identical_and_orthogonal_vectors():
    assert cosine_similarity([1.0, 0.0], [1.0, 0.0]) == pytest.approx(1.0)
    assert cosine_similarity([1.0, 0.0], [0.0, 1.0]) == pytest.approx(0.0)
    assert cosine_similarity([0.0, 0.0], [1.0, 0.0]) == 0.0


def test_depth_curve_is_smooth_between_noise_floor_and_ceiling():
    # (0.80 - 0.55) / (0.88 - 0.55) = 0.757..., * 18 steps = 13.6, rounds to 14 steps = 1400m.
    assert semantic_depth(BucketScores(exact=0.5, near_miss=0.8, decoy=0.0)) == 1400


def test_similarity_at_or_below_noise_floor_earns_nothing():
    assert semantic_depth(BucketScores(exact=0.0, near_miss=0.55, decoy=0.0)) == 0


def test_partial_depth_is_capped_below_full_descent():
    assert semantic_depth(BucketScores(exact=0.0, near_miss=0.92, decoy=0.0)) == 1800


def test_strong_exact_bucket_match_earns_full_depth():
    assert semantic_depth(BucketScores(exact=0.95, near_miss=0.5, decoy=0.0)) == 2000


def test_decoy_tying_best_positive_bucket_keeps_partial_credit():
    # A broad near-miss that is about as close to a decoy still earns partial depth.
    # (0.82 - 0.55) / 0.33 * 18 = 14.7 steps, rounds to 15 steps = 1500m.
    assert semantic_depth(BucketScores(exact=0.0, near_miss=0.82, decoy=0.80)) == 1500


def test_decoy_clearly_beating_best_positive_bucket_zeroes_the_score():
    assert semantic_depth(BucketScores(exact=0.0, near_miss=0.82, decoy=0.86)) == 0


def test_decoy_far_below_best_positive_bucket_does_not_penalize():
    assert semantic_depth(BucketScores(exact=0.0, near_miss=0.9, decoy=0.5)) == 1800


def test_exact_decoy_text_is_stage_a_zero_without_embedding():
    embedder = FakeEmbedder()
    outcome = score_guess(Q1, "Dublin", [], embedder.embed_one)
    assert outcome.depth_gained_m == 0
    assert outcome.insight_tier == "still_water"
    assert embedder.calls == 0


def test_exact_alias_is_stage_a_full_depth_without_embedding():
    embedder = FakeEmbedder()
    outcome = score_guess(Q1, "County Cork!", [], embedder.embed_one)
    assert outcome.depth_gained_m == 2000
    assert embedder.calls == 0


def test_guess_mixing_decoy_and_anchor_is_red_herring():
    embedder = FakeEmbedder()
    vectors = _vectors(
        embedder,
        [("near_miss", "ireland"), ("decoy", "dublin"), ("exact", "cork")],
    )
    # "dublin ireland" overlaps the decoy and the near-miss equally, so the decoy rivals the best bucket.
    outcome = score_guess(Q1, "Dublin, Ireland", vectors, embedder.embed_one)
    assert outcome.depth_gained_m == 0


def test_semantic_near_miss_earns_partial_depth():
    embedder = FakeEmbedder()
    vectors = _vectors(
        embedder,
        [("near_miss", "ireland"), ("near_miss", "munster"), ("exact", "cork")],
    )
    outcome = score_guess(Q1, "Ireland", vectors, embedder.embed_one)
    assert outcome.depth_gained_m == 1800
    assert outcome.insight_tier == "past_life_echo"


def test_unrelated_guess_is_still_water():
    embedder = FakeEmbedder()
    vectors = _vectors(
        embedder, [("near_miss", "ireland"), ("exact", "cork"), ("decoy", "dublin")]
    )
    outcome = score_guess(Q1, "Paris", vectors, embedder.embed_one)
    assert outcome.depth_gained_m == 0
    assert outcome.insight_tier == "still_water"


def test_keyword_fallback_when_no_embeddings_are_stored():
    embedder = FakeEmbedder()
    outcome = score_guess(Q1, "Ireland, Munster", [], embedder.embed_one)
    assert outcome.depth_gained_m == 1200
    assert outcome.stage == "keyword"
    assert embedder.calls == 0


def test_typo_of_exact_answer_earns_full_depth_without_embedding():
    embedder = FakeEmbedder()
    outcome = score_guess(Q1, "Crok", [], embedder.embed_one)
    assert outcome.depth_gained_m == 2000
    assert outcome.stage == "typo"
    assert embedder.calls == 0


def test_typo_of_long_answer_earns_full_depth():
    oppenheimer = Grading(
        canonical_answer="J. Robert Oppenheimer",
        aliases=["oppenheimer"],
        anchors=["los alamos"],
        decoys=["Einstein"],
    )
    outcome = score_guess(oppenheimer, "Openheimer", [], FakeEmbedder().embed_one)
    assert outcome.depth_gained_m == 2000


def test_typo_of_decoy_is_zero_without_embedding():
    embedder = FakeEmbedder()
    outcome = score_guess(Q1, "Dubln", [], embedder.embed_one)
    assert outcome.depth_gained_m == 0
    assert outcome.stage == "typo"
    assert embedder.calls == 0


def test_short_words_get_no_typo_slack():
    # "Tim" is not a typo of a 3-letter target, so it must not match via edit distance.
    short = Grading(canonical_answer="Jim", aliases=[], anchors=[], decoys=["Tom"])
    outcome = score_guess(short, "Tim", [], FakeEmbedder().embed_one)
    assert outcome.stage != "typo"


def test_answer_contained_in_filler_sentence_earns_full_depth():
    embedder = FakeEmbedder()
    outcome = score_guess(Q1, "I think it was Cork", [], embedder.embed_one)
    assert outcome.depth_gained_m == 2000
    assert outcome.stage == "containment"
    assert embedder.calls == 0


def test_decoy_contained_in_filler_sentence_is_zero():
    embedder = FakeEmbedder()
    outcome = score_guess(Q1, "Maybe Dublin?", [], embedder.embed_one)
    assert outcome.depth_gained_m == 0
    assert outcome.stage == "containment"
    assert embedder.calls == 0


def test_mixed_exact_and_decoy_containment_falls_through_to_embeddings():
    embedder = FakeEmbedder()
    vectors = _vectors(
        embedder,
        [("exact", "cork"), ("decoy", "dublin"), ("near_miss", "ireland")],
    )
    calls_before_scoring = embedder.calls
    outcome = score_guess(Q1, "Cork or Dublin", vectors, embedder.embed_one)
    assert outcome.stage == "semantic"
    assert outcome.scores is not None
    assert embedder.calls == calls_before_scoring + 1


def test_semantic_outcome_carries_bucket_scores_for_logging():
    embedder = FakeEmbedder()
    vectors = _vectors(embedder, [("near_miss", "ireland"), ("exact", "cork")])
    outcome = score_guess(Q1, "Paris", vectors, embedder.embed_one)
    assert outcome.stage == "semantic"
    assert outcome.scores is not None
    assert 0.0 <= outcome.scores.near_miss <= 1.0


def test_seed_buckets_and_embeds_every_anchor(
    session_factory, fake_embedder: FakeEmbedder
):
    with session_factory() as session:
        anchors = session.scalars(select(QuestionAnchor)).all()
        types = {a.anchor_type for a in anchors}
        assert types == {"exact", "near_miss", "decoy"}
        assert all(a.embedding is not None for a in anchors)
        assert all(a.embedding_model == fake_embedder.model_name for a in anchors)


def test_reseed_does_not_reembed_unchanged_anchors(session_factory):
    counter = FakeEmbedder()
    with session_factory() as session, session.begin():
        seed_game(session, "krillion-murphy", embedder=counter)
    assert counter.calls == 0


def test_reseed_reembeds_when_model_changes(session_factory):
    class OtherModel(FakeEmbedder):
        model_name = "other-model-384"

    counter = OtherModel()
    with session_factory() as session, session.begin():
        seed_game(session, "krillion-murphy", embedder=counter)
    assert counter.calls > 0


def test_seed_is_idempotent_for_anchor_rows(session_factory):
    with session_factory() as session:
        before = len(session.scalars(select(QuestionAnchor)).all())
    with session_factory() as session, session.begin():
        seed_game(session, "krillion-murphy", embedder=FakeEmbedder())
    with session_factory() as session:
        after = len(session.scalars(select(QuestionAnchor)).all())
    assert before == after


def test_score_route_uses_semantic_path(client, fake_embedder: FakeEmbedder):
    response = client.post(
        "/api/games/krillion-murphy/score",
        json={"questionId": "q1", "guess": "Ireland"},
    )
    assert response.status_code == 200
    assert response.json()["depthGainedM"] == 1800


def test_score_route_zeroes_decoy_answer(client):
    response = client.post(
        "/api/games/krillion-murphy/score",
        json={"questionId": "q1", "guess": "Dublin"},
    )
    body = response.json()
    assert body["depthGainedM"] == 0
    assert body["insightTier"] == "still_water"
