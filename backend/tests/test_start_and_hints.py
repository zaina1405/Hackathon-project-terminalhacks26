"""The start contract (JSON and multipart), personas, learn-mode lessons, and hint escalation."""

import pytest

from app import config, store

NOTES = b"Chlorophyll in chloroplasts absorbs light energy.\nThe light reactions split water and release oxygen."


def start_json(client, **overrides):
    response = client.post("/sessions", json={"topic": "Photosynthesis", **overrides})
    assert response.status_code == 200, response.text
    return response.json()


def start_form(client, data=None, files=None):
    payload = {"topic": "Photosynthesis", **(data or {})}
    return client.post("/sessions", data=payload, files=files or [])


# --- start: JSON stays supported, multipart is what the web app sends ----------------


def test_json_start_defaults_to_kid_persona_and_teach_mode(client):
    reply = start_json(client)

    assert reply["lesson"] is None
    session = client.get(f"/sessions/{reply['session_id']}").json()
    assert (session["persona"], session["mode"], session["hint_level"]) == ("kid", "teach", 0)
    assert session["lesson"] is None


def test_multipart_start_accepts_the_form_the_web_app_posts(client):
    response = start_form(
        client,
        data={"mode": "teach", "channel": "web", "persona": "professor", "source_material": "My notes."},
    )

    assert response.status_code == 200, response.text
    session = client.get(f"/sessions/{response.json()['session_id']}").json()
    assert session["topic"] == "Photosynthesis"
    assert session["persona"] == "professor"
    assert session["mode"] == "teach"
    assert session["source_material"] == "My notes."


def test_multipart_upload_text_is_read_and_joined_with_the_notes_box(client):
    response = start_form(client, data={"source_material": "From the box."}, files=[("files", ("notes.txt", NOTES))])

    assert response.status_code == 200, response.text
    material = client.get(f"/sessions/{response.json()['session_id']}").json()["source_material"]
    assert "From the box." in material
    assert "Chlorophyll in chloroplasts absorbs light energy." in material


def test_multipart_upload_of_several_files_is_combined(client):
    files = [
        ("files", ("a.txt", b"The first uploaded idea is worth remembering.")),
        ("files", ("b.txt", b"The second uploaded idea is worth remembering.")),
    ]
    response = start_form(client, files=files)

    material = client.get(f"/sessions/{response.json()['session_id']}").json()["source_material"]
    assert "first uploaded idea" in material
    assert "second uploaded idea" in material


def test_binary_upload_is_ignored_instead_of_corrupting_the_prompt(client):
    response = start_form(
        client,
        data={"source_material": "Usable notes."},
        files=[("files", ("deck.pdf", b"%PDF-1.7\x00\xff\xfe\x00binary"))],
    )

    assert response.status_code == 200, response.text
    material = client.get(f"/sessions/{response.json()['session_id']}").json()["source_material"]
    assert material == "Usable notes."


def test_multipart_start_still_validates(client):
    assert client.post("/sessions", data={"topic": "   "}).status_code == 422
    # Multipart, but no topic at all.
    assert client.post("/sessions", data={"mode": "teach"}).status_code == 422
    assert client.post("/sessions", data={"topic": "T", "persona": "robot"}).status_code == 422


def test_unsupported_content_type_is_415(client):
    response = client.post("/sessions", content=b"topic=Photosynthesis", headers={"content-type": "text/plain"})
    assert response.status_code == 415


def test_malformed_json_is_400(client):
    response = client.post("/sessions", content=b"{not json", headers={"content-type": "application/json"})
    assert response.status_code == 400


# --- learn mode: the lesson before teaching -----------------------------------------


def test_learn_mode_returns_a_lesson_and_stores_it(client):
    reply = start_json(client, mode="learn")

    lesson = reply["lesson"]
    assert lesson["title"].endswith("Photosynthesis")
    assert 3 <= len(lesson["points"]) <= 5
    assert all(point.strip() for point in lesson["points"])

    assert client.get(f"/sessions/{reply['session_id']}").json()["lesson"] == lesson


def test_learn_mode_uses_the_uploaded_notes_as_lesson_points(client):
    response = start_form(client, data={"mode": "learn"}, files=[("files", ("notes.txt", NOTES))])

    points = response.json()["lesson"]["points"]
    assert any("Chlorophyll" in point for point in points)


def test_teach_mode_has_no_lesson(client):
    assert start_json(client, mode="teach")["lesson"] is None


# --- personas ------------------------------------------------------------------------


def test_mock_student_speaks_differently_as_the_professor(client):
    kid = start_json(client, persona="kid")["student_message"]
    professor = start_json(client, persona="professor")["student_message"]
    assert kid != professor


# --- hint escalation ------------------------------------------------------------------


def hint(client, session_id):
    return client.post(f"/sessions/{session_id}/hint")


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


def test_each_hint_keeps_its_own_transcript_line(client):
    session_id = start_json(client)["session_id"]
    first = hint(client, session_id).json()["hint"]
    second = hint(client, session_id).json()["hint"]

    turns = client.get(f"/sessions/{session_id}").json()["turns"]

    assert [turn["role"] for turn in turns] == ["student", "student", "student"]
    assert [turn["text"] for turn in turns[1:]] == [first, second]


def test_professor_hint_is_also_in_character(client):
    session_id = start_json(client, persona="professor")["session_id"]
    body = hint(client, session_id).json()
    assert store.get(session_id).persona == "professor"
    assert body["hint"]
