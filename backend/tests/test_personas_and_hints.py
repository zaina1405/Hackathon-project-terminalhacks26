"""Personas and hint escalation. The start-form and lesson contract lives in test_start_form.py."""


def start_json(client, **overrides):
    response = client.post("/sessions", json={"topic": "Photosynthesis", **overrides})
    assert response.status_code == 200, response.text
    return response.json()


def hint(client, session_id):
    return client.post(f"/sessions/{session_id}/hint")


# --- start defaults and personas ------------------------------------------------------


def test_json_start_defaults_to_kid_persona_and_teach_mode(client):
    reply = start_json(client)

    assert reply["lesson"] is None
    session = client.get(f"/sessions/{reply['session_id']}").json()
    assert (session["persona"], session["mode"], session["hint_level"]) == ("kid", "teach", 0)
    assert session["lesson"] is None


def test_learn_mode_lesson_is_kept_on_the_session(client):
    reply = start_json(client, mode="learn")

    assert reply["lesson"]["points"]
    assert client.get(f"/sessions/{reply['session_id']}").json()["lesson"] == reply["lesson"]


def test_persona_can_be_set_over_json_and_the_form(client):
    from_json = start_json(client, persona="professor")["session_id"]
    assert client.get(f"/sessions/{from_json}").json()["persona"] == "professor"

    form = client.post("/sessions", data={"topic": "Gravity", "persona": "professor"})
    assert form.status_code == 200, form.text
    assert client.get(f"/sessions/{form.json()['session_id']}").json()["persona"] == "professor"


def test_unknown_persona_is_422(client):
    assert client.post("/sessions", json={"topic": "T", "persona": "robot"}).status_code == 422
    assert client.post("/sessions", data={"topic": "T", "persona": "robot"}).status_code == 422


def test_mock_student_speaks_differently_as_the_professor(client):
    kid = start_json(client, persona="kid")["student_message"]
    professor = start_json(client, persona="professor")["student_message"]
    assert kid != professor


# --- hint escalation ------------------------------------------------------------------


def test_hints_escalate_nudge_hint_reveal_and_stay_at_reveal(client):
    session_id = start_json(client)["session_id"]

    for level, kind in ((1, "nudge"), (2, "hint"), (3, "reveal")):
        body = hint(client, session_id).json()
        assert (body["level"], body["kind"]) == (level, kind)
        assert body["hint"]
        assert body["session_id"] == session_id

    capped = hint(client, session_id).json()
    assert (capped["level"], capped["kind"]) == (3, "reveal")


def test_a_hint_shows_up_in_the_transcript_but_does_not_count_as_a_teaching_turn(client):
    session_id = start_json(client)["session_id"]
    before = client.get(f"/sessions/{session_id}").json()

    body = hint(client, session_id).json()
    after = client.get(f"/sessions/{session_id}").json()

    assert body["turn_count"] == 0
    assert after["hint_level"] == 1
    assert len(after["turns"]) == len(before["turns"]) + 1
    assert after["turns"][-1]["role"] == "student"
    assert after["turns"][-1]["text"] == body["hint"]


def test_each_hint_keeps_its_own_transcript_line(client):
    session_id = start_json(client)["session_id"]
    first = hint(client, session_id).json()["hint"]
    second = hint(client, session_id).json()["hint"]

    turns = client.get(f"/sessions/{session_id}").json()["turns"]

    assert [turn["role"] for turn in turns] == ["student", "student", "student"]
    assert [turn["text"] for turn in turns[1:]] == [first, second]


def test_teaching_again_resets_the_escalation(client):
    session_id = start_json(client)["session_id"]
    hint(client, session_id)
    hint(client, session_id)
    assert client.get(f"/sessions/{session_id}").json()["hint_level"] == 2

    client.post(f"/sessions/{session_id}/turns", json={"text": "Plants turn light into sugar."})

    assert client.get(f"/sessions/{session_id}").json()["hint_level"] == 0
    assert hint(client, session_id).json()["level"] == 1


def test_hint_after_finish_is_409(client):
    session_id = start_json(client)["session_id"]
    client.post(f"/sessions/{session_id}/turns", json={"text": "Plants turn light into sugar."})
    client.post(f"/sessions/{session_id}/finish")

    assert hint(client, session_id).status_code == 409


def test_hint_on_unknown_session_is_404(client):
    assert hint(client, "does-not-exist").status_code == 404


def test_professor_gets_a_hint_too(client):
    session_id = start_json(client, persona="professor")["session_id"]
    assert hint(client, session_id).json()["hint"]
