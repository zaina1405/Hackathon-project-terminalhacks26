"""Extra voice controls: current-session alias, persona switch, last score, quiz the gaps."""


def _taught(client, **extra):
    sid = client.post("/sessions", json={"topic": "Photosynthesis", **extra}).json()["session_id"]
    client.post(f"/sessions/{sid}/turns", json={"text": "Plants use sunlight to make sugar."})
    return sid


def test_personality_maps_to_professor(client):
    r = client.post("/sessions", data={"topic": "Cells", "personality": "skeptic", "level": "college"})
    s = client.get(f"/sessions/{r.json()['session_id']}").json()
    assert (s["persona"], s["personality"], s["level"]) == ("professor", "skeptic", "college")


def test_current_alias_and_persona_switch(client):
    sid = _taught(client)
    assert client.get("/sessions/current").json()["session_id"] == sid
    s = client.post("/sessions/current/persona", json={"persona": "professor"}).json()
    assert s["persona"] == "professor"
    assert client.post("/sessions/current/hint").status_code == 200


def test_latest_score_and_quiz_gaps(client):
    assert client.get("/sessions/latest/score").status_code == 404
    sid = _taught(client)
    score = client.post(f"/sessions/{sid}/finish").json()
    assert client.get("/sessions/latest/score").json() == score
    r = client.post("/sessions/latest/quiz-gaps")
    assert r.status_code == 200
    new = client.get(f"/sessions/{r.json()['session_id']}").json()
    assert new["phase"] == "quiz" and new["source_material"].startswith("Review focus:")


def test_delete_session(client):
    sid = _taught(client)
    assert client.delete(f"/sessions/{sid}").status_code == 200
    assert client.get(f"/sessions/{sid}").status_code == 404
    assert client.delete(f"/sessions/{sid}").status_code == 404


def test_activate_makes_it_current(client):
    old = _taught(client)
    _taught(client)  # newer session
    assert client.post(f"/sessions/{old}/activate").json()["voice_active"] is True
    assert client.get("/sessions/current").json()["session_id"] == old
    client.post("/sessions/current/turns", json={"text": "Chlorophyll is green."})
    assert client.get(f"/sessions/{old}").json()["turns"][-2]["text"] == "Chlorophyll is green."
    # Starting a new session makes the new one current again.
    new = client.post("/sessions", json={"topic": "Cells"}).json()["session_id"]
    assert client.get("/sessions/current").json()["session_id"] == new
