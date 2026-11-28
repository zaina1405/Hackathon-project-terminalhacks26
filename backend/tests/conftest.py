"""Test setup: every test gets an empty store and forced mock mode (no API key needed)."""

import pytest
from fastapi.testclient import TestClient

from app import config, store
from app.main import app


@pytest.fixture(autouse=True)
def isolated(monkeypatch):
    monkeypatch.setattr(config, "MOCK_LLM", True)
    # Fewer turns than the default keeps the quiz-phase test short.
    monkeypatch.setattr(config, "TURNS_BEFORE_QUIZ", 3)
    store.clear()
    yield
    store.clear()


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client
