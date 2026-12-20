from __future__ import annotations

import pytest
from pymongo.errors import ServerSelectionTimeoutError

from app import create_app
from app.config import Config


class TestConfig(Config):
    TESTING = True
    DEBUG = False
    MONGO_CONNECT_TIMEOUT_MS = 200
    MONGO_DB_NAME = "annyojak_test"


@pytest.fixture()
def app():
    return create_app(TestConfig)


@pytest.fixture()
def client(app):
    return app.test_client()


class _FakeAdmin:
    def __init__(self, handler):
        self._handler = handler

    def command(self, cmd):
        return self._handler(cmd)


class _FakeMongoClient:
    def __init__(self, handler):
        self.admin = _FakeAdmin(handler)


def test_health_reports_ok_when_mongo_pings(app, client):
    def fake_ping(cmd):
        assert cmd == "ping"
        return {"ok": 1.0}

    app.extensions["mongo_client"] = _FakeMongoClient(fake_ping)

    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.get_json()
    assert data["service"] == "AnnYojak API"
    assert data["status"] == "ok"
    assert data["database"]["connected"] is True
    assert data["database"]["database"] == "annyojak_test"
    assert data["database"]["error"] is None
    assert data["timestamp"].endswith("Z")


def test_health_reports_degraded_without_leaking_uri(app, client):
    def fake_ping(_cmd):
        raise ServerSelectionTimeoutError("mongodb://secret:password@host:27017 failed")

    app.extensions["mongo_client"] = _FakeMongoClient(fake_ping)

    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.get_json()
    assert data["status"] == "degraded"
    assert data["database"]["connected"] is False
    assert "secret" not in (data["database"]["error"] or "")
    assert "password" not in (data["database"]["error"] or "")


def test_unknown_route_returns_json_404(client):
    response = client.get("/api/does-not-exist")
    assert response.status_code == 404
    data = response.get_json()
    assert data["error"] == "Not found"


def test_health_sets_cors_header_for_configured_origin(app, client):
    app.extensions["mongo_client"] = _FakeMongoClient(lambda _cmd: {"ok": 1.0})

    response = client.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert response.status_code == 200
    assert response.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173"
