"""Black-box tests over every HTTP endpoint in docs/API.md."""

import pytest

SCORES = ("overall", "accuracy", "completeness", "handling_questions")


def start(client, **overrides):
    response = client.post("/sessions", json={"topic": "Photosynthesis", **overrides})
    assert response.status_code == 200, response.text
    return response.json()


def teach(client, session_id, text="Plants use sunlight to turn water and CO2 into glucose."):
    return client.post(f"/sessions/{session_id}/turns", json={"text": text})


def test_health_reports_mock_mode(client):
    body = client.get("/health").json()
    assert body["ok"] is True
    assert body["mock_llm"] is True
    assert body["model"]


def test_start_returns_opener_and_persists_the_session(client):
    reply = start(client)

    assert reply["student_message"]
    assert reply["turn_count"] == 0
    assert reply["phase"] == "learning"

    session = client.get(f"/sessions/{reply['session_id']}").json()
    assert session["session_id"] == reply["session_id"]
    assert session["topic"] == "Photosynthesis"
    assert session["channel"] == "web"
    assert session["score"] is None
    assert [t["role"] for t in session["turns"]] == ["student"]


def test_start_strips_topic_and_keeps_source_material(client):
    reply = start(client, topic="  Photosynthesis  ", source_material="Chlorophyll absorbs light.")
    session = client.get(f"/sessions/{reply['session_id']}").json()

    assert session["topic"] == "Photosynthesis"
    assert session["source_material"] == "Chlorophyll absorbs light."


def test_voiceos_channel_is_recorded(client):
    reply = start(client, channel="voiceos")
    assert client.get(f"/sessions/{reply['session_id']}").json()["channel"] == "voiceos"


@pytest.mark.parametrize("body", [{}, {"topic": ""}, {"topic": "   "}, {"topic": "x" * 201}])
def test_start_rejects_bad_topics(client, body):
    assert client.post("/sessions", json=body).status_code == 422


def test_start_rejects_unknown_channel(client):
    assert client.post("/sessions", json={"topic": "T", "channel": "phone"}).status_code == 422


@pytest.mark.parametrize("text", ["", "   ", "x" * 8_001])
def test_teach_rejects_bad_text(client, text):
    session_id = start(client)["session_id"]
    assert teach(client, session_id, text).status_code == 422


def test_teach_counts_turns_and_switches_to_quiz(client):
    session_id = start(client)["session_id"]

    # conftest sets TURNS_BEFORE_QUIZ to 3.
    for expected in (1, 2):
        body = teach(client, session_id).json()
        assert body["turn_count"] == expected
        assert body["phase"] == "learning"
        assert body["student_message"]

    body = teach(client, session_id).json()
    assert body["turn_count"] == 3
    assert body["phase"] == "quiz"


def test_teach_unknown_session_is_404(client):
    assert teach(client, "does-not-exist").status_code == 404


def test_get_unknown_session_is_404(client):
    assert client.get("/sessions/does-not-exist").status_code == 404


def test_finish_requires_at_least_one_teaching_turn(client):
    session_id = start(client)["session_id"]
    assert client.post(f"/sessions/{session_id}/finish").status_code == 400


def test_finish_returns_a_report_and_is_idempotent(client):
    session_id = start(client)["session_id"]
    teach(client, session_id)

    first = client.post(f"/sessions/{session_id}/finish")
    assert first.status_code == 200
    report = first.json()

    for field in SCORES:
        assert isinstance(report[field], int)
        assert 0 <= report[field] <= 100
    assert report["strengths"]
    assert report["gaps"]
    assert report["summary"]
    for gap in report["gaps"]:
        assert gap["quote"] and gap["issue"] and gap["fix"]

    second = client.post(f"/sessions/{session_id}/finish")
    assert second.status_code == 200
    assert second.json() == report

    session = client.get(f"/sessions/{session_id}").json()
    assert session["phase"] == "finished"
    assert session["score"] == report


def test_teach_after_finish_is_409(client):
    session_id = start(client)["session_id"]
    teach(client, session_id)
    client.post(f"/sessions/{session_id}/finish")

    assert teach(client, session_id).status_code == 409


def test_list_sessions_is_newest_first(client):
    first = start(client, topic="First")["session_id"]
    second = start(client, topic="Second")["session_id"]

    ids = [s["session_id"] for s in client.get("/sessions").json()]
    assert ids == [second, first]


def test_transcript_keeps_teacher_and_student_turns(client):
    session_id = start(client)["session_id"]
    teach(client, session_id, "Chlorophyll absorbs light.")

    roles = [t["role"] for t in client.get(f"/sessions/{session_id}").json()["turns"]]
    assert roles == ["student", "teacher", "student"]
