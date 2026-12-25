from services.scoring import (
    Grading,
    damerau_levenshtein,
    is_repeated_past_life_answer,
    max_typo_edits,
    normalize_answer,
    score_depth,
    tier_for_depth,
)

# Mirrors question q1 in data/descents/sample.json (canonical "Cork").
Q1 = Grading(
    canonical_answer="Cork",
    aliases=["cork city", "county cork", "douglas"],
    anchors=["ireland", "irish", "cork", "munster", "douglas"],
)


def test_normalize_lowercases_and_strips_diacritics():
    assert normalize_answer("Café Ñandú") == "cafe nandu"


def test_normalize_replaces_punctuation_and_collapses_whitespace():
    assert normalize_answer("  Hello,   World!  ") == "hello world"
    assert normalize_answer("Tommy-Shelby's") == "tommy shelby s"


def test_normalize_blank_is_empty():
    assert normalize_answer("   ") == ""


def test_canonical_answer_earns_full_depth():
    assert score_depth(Q1, "Cork") == 2000
    assert tier_for_depth(2000) == "awakened_memory"


def test_aliases_match_regardless_of_case_and_punctuation():
    assert score_depth(Q1, "County Cork!") == 2000


def test_partial_depth_per_anchor_phrase():
    assert score_depth(Q1, "Ireland, Cork") == 1200
    assert tier_for_depth(1200) == "past_life_echo"


def test_partial_answers_are_capped_below_full_descent():
    assert score_depth(Q1, "ireland irish cork munster douglas") == 1800


def test_miss_is_still_water():
    assert score_depth(Q1, "Paris") == 0
    assert tier_for_depth(0) == "still_water"


def test_single_anchor_is_faint_ripple():
    assert score_depth(Q1, "irish") == 600
    assert tier_for_depth(600) == "faint_ripple"


def test_anchor_must_match_whole_words():
    # "corky" contains "cork" but is not the word "cork".
    assert score_depth(Q1, "corky") == 0


def test_blank_guess_scores_zero():
    assert score_depth(Q1, "   ") == 0


def test_damerau_levenshtein_counts_substitutions_insertions_and_swaps():
    assert damerau_levenshtein("cork", "cork") == 0
    assert damerau_levenshtein("cork", "crok") == 1  # substitution
    assert damerau_levenshtein("dubln", "dublin") == 1  # insertion
    assert damerau_levenshtein("ab", "ba") == 1  # adjacent transposition
    assert damerau_levenshtein("cork", "paris") == 4


def test_typo_budget_grows_with_answer_length():
    assert max_typo_edits(3) == 0
    assert max_typo_edits(4) == 1
    assert max_typo_edits(5) == 1
    assert max_typo_edits(10) == 2
    assert max_typo_edits(18) == 3


def test_repeated_past_life_answer_is_flagged():
    assert is_repeated_past_life_answer("Ireland", ["ireland"]) is True


def test_blank_guess_is_never_an_echo():
    assert is_repeated_past_life_answer("   ", [""]) is False
