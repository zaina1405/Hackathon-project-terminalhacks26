"""POST /sessions as the web app sends it: a multipart form with files and a mode."""


def test_form_with_text_file_and_learn_mode(client):
    notes = "Chlorophyll in the chloroplasts absorbs light energy.\nThe plant releases oxygen as a by-product."
    r = client.post(
        "/sessions",
        data={"topic": "Photosynthesis", "mode": "learn", "channel": "web"},
        files=[("files", ("notes.txt", notes.encode(), "text/plain"))],
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["student_message"]
    assert body["lesson"]["title"]
    assert any("Chlorophyll" in p for p in body["lesson"]["points"])
    session = client.get(f"/sessions/{body['session_id']}").json()
    assert "Chlorophyll" in session["source_material"]


def test_form_teach_mode_has_no_lesson(client):
    r = client.post("/sessions", data={"topic": "Gravity", "mode": "teach"})
    assert r.status_code == 200, r.text
    assert r.json()["lesson"] is None


def test_form_notes_and_unreadable_file(client):
    r = client.post(
        "/sessions",
        data={"topic": "Cells", "source_material": "Cells have a membrane."},
        files=[("files", ("diagram.png", b"\x89PNG\r\n", "image/png"))],
    )
    assert r.status_code == 200, r.text
    session = client.get(f"/sessions/{r.json()['session_id']}").json()
    assert session["source_material"] == "Cells have a membrane."


def test_form_blank_topic_is_422(client):
    r = client.post("/sessions", data={"topic": "   "})
    assert r.status_code == 422


def test_form_bad_mode_is_422(client):
    r = client.post("/sessions", data={"topic": "Cells", "mode": "nap"})
    assert r.status_code == 422


def test_json_still_works_and_learn_mode_over_json(client):
    r = client.post("/sessions", json={"topic": "Gravity", "mode": "learn"})
    assert r.status_code == 200, r.text
    assert r.json()["lesson"]["points"]


def test_invalid_json_is_400(client):
    r = client.post("/sessions", content=b"{not json", headers={"content-type": "application/json"})
    assert r.status_code == 400
