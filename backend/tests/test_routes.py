from fastapi.testclient import TestClient


def test_health(client: TestClient):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_lists_active_games(client: TestClient):
    response = client.get("/api/games")
    assert response.status_code == 200
    slugs = [game["slug"] for game in response.json()]
    assert slugs == ["krillion-murphy", "leprawn-james"]
    assert response.json()[0]["creatureName"] == "Krill"


def test_config_returns_theme(client: TestClient):
    response = client.get("/api/games/krillion-murphy/config")
    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "Krillion Murphy"
    assert body["themeConfig"]["creatures"]["surface"]["name"] == "Moon Jellyfish"
    # Persona and subject stay server-side.
    assert "personaPrompt" not in body
    assert "subjectName" not in body


def test_unknown_game_is_404(client: TestClient):
    assert client.get("/api/games/nope/config").status_code == 404


def test_today_descent_hides_grading_data(client: TestClient):
    response = client.get("/api/games/krillion-murphy/descent/today")
    assert response.status_code == 200
    body = response.json()
    assert body["descentId"] == "2026-12-20-poc"
    assert len(body["questions"]) == 5

    first = body["questions"][0]
    assert first == {
        "id": "q1",
        "depth": "surface",
        "difficulty": "easy",
        "prompt": "Where were you born?",
        "hint": "A southern harbor city, second-largest in its republic.",
    }
    for leaked in ("canonicalAnswer", "aliases", "anchors"):
        assert leaked not in first


def test_today_descent_for_game_without_data_is_404(client: TestClient):
    response = client.get("/api/games/leprawn-james/descent/today")
    assert response.status_code == 404


def test_score_exact_answer(client: TestClient):
    response = client.post(
        "/api/games/krillion-murphy/score",
        json={
            "questionId": "q1",
            "guess": "Cork",
            "priorGuesses": [],
            "timedOut": False,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body == {
        "questionId": "q1",
        "guess": "Cork",
        "depthGainedM": 2000,
        "insightTier": "awakened_memory",
        "flavorText": "Clear as glass.",
        "timedOut": False,
        "repeatedPastLifeAnswer": False,
    }


def test_score_timeout_uses_timeout_reaction(client: TestClient):
    response = client.post(
        "/api/games/krillion-murphy/score",
        json={"questionId": "q1", "guess": "", "timedOut": True},
    )
    body = response.json()
    assert body["depthGainedM"] == 0
    assert body["flavorText"] == "The tide turns."


def test_score_flags_repeated_past_life_answer(client: TestClient):
    response = client.post(
        "/api/games/krillion-murphy/score",
        json={"questionId": "q1", "guess": "Ireland", "priorGuesses": ["ireland"]},
    )
    assert response.json()["repeatedPastLifeAnswer"] is True


def test_score_rejects_question_from_another_game(client: TestClient):
    # q1 belongs to krillion-murphy; scoring it under another game must not leak or score.
    response = client.post(
        "/api/games/leprawn-james/score",
        json={"questionId": "q1", "guess": "Cork"},
    )
    assert response.status_code == 404


def test_score_rejects_unknown_question(client: TestClient):
    response = client.post(
        "/api/games/krillion-murphy/score",
        json={"questionId": "q999", "guess": "Cork"},
    )
    assert response.status_code == 404


def test_score_rejects_oversized_guess(client: TestClient):
    response = client.post(
        "/api/games/krillion-murphy/score",
        json={"questionId": "q1", "guess": "x" * 501},
    )
    assert response.status_code == 422
