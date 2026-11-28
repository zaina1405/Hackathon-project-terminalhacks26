"""Small request helpers shared by the API tests."""


def start(client, **overrides):
    response = client.post("/sessions", json={"topic": "Photosynthesis", **overrides})
    assert response.status_code == 200, response.text
    return response.json()


def teach(client, session_id, text="Plants use sunlight to turn water and CO2 into glucose."):
    return client.post(f"/sessions/{session_id}/turns", json={"text": text})


def hint(client, session_id):
    return client.post(f"/sessions/{session_id}/hint")
