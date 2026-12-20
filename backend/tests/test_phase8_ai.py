from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from urllib.error import URLError

import pytest

from app import create_app
from app.config import Config
from app.models.constants import COLLECTION_FOOD_BATCHES, COLLECTION_RECIPIENT_PROFILES, COLLECTION_USERS
from app.services import ai_service
from app.utils.time_utils import utc_iso
from seed.seed_data import LOCAL_DEV_FALLBACK_PASSWORD, seed_database

TEST_DB_NAME = "annyojak_test_phase8"


class Phase8FallbackConfig(Config):
    TESTING = True
    DEBUG = False
    MONGO_DB_NAME = TEST_DB_NAME
    JWT_SECRET_KEY = "test-only-phase8-jwt-secret-key-at-least-32-bytes"
    DEMO_MODE = True
    GEMINI_API_KEY = ""
    GROQ_API_KEY = ""


class Phase8GeminiConfig(Phase8FallbackConfig):
    GEMINI_API_KEY = "fake-secret-gemini-key-for-unit-test"
    GEMINI_MODEL = "gemini-3.5-flash-lite"


class Phase8GroqConfig(Phase8FallbackConfig):
    GROQ_API_KEY = "fake-secret-groq-key-for-unit-test"
    GROQ_MODEL = "openai/gpt-oss-20b"


class Phase8BothConfig(Phase8FallbackConfig):
    GEMINI_API_KEY = "fake-secret-gemini-key-for-unit-test"
    GROQ_API_KEY = "fake-secret-groq-key-for-unit-test"
    GEMINI_MODEL = "gemini-3.5-flash-lite"
    GROQ_MODEL = "openai/gpt-oss-20b"


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _login(client, email: str) -> str:
    resp = client.post(
        "/api/auth/login",
        json={"email": email, "password": LOCAL_DEV_FALLBACK_PASSWORD},
    )
    assert resp.status_code == 200
    return resp.get_json()["access_token"]


@pytest.fixture()
def app():
    application = create_app(Phase8FallbackConfig)
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)
        seed_database(application.extensions["mongo_db"], demo_mode=True)
        application.extensions["mongo_db"][COLLECTION_RECIPIENT_PROFILES].update_many(
            {"capacity_unit": "meals"},
            {
                "$set": {
                    "operating_hours": {"open": "00:00", "close": "00:00", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]},
                    "collection_window": {"start": "00:00", "end": "00:00"},
                }
            },
        )
    yield application
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)


@pytest.fixture()
def client(app):
    return app.test_client()


def test_ai_status_never_leaks_api_keys(client):
    assert client.get("/api/ai/status").status_code == 401
    token = _login(client, "donor.1.spice@demo.annyojak.local")

    status = client.get("/api/ai/status", headers=_headers(token)).get_json()
    assert status["configured"] is False
    assert status["provider"] == "deterministic_fallback"
    assert status["fallback_mode"] == "active"

    gem_app = create_app(Phase8GeminiConfig)
    gem_client = gem_app.test_client()
    gem_status = gem_client.get("/api/ai/status", headers=_headers(token)).get_json()
    assert gem_status["configured"] is True
    assert gem_status["provider"] == "gemini"
    assert "fake-secret" not in json.dumps(gem_status)


def test_parse_listing_fallback_validation_and_rbac(client):
    ngo_token = _login(client, "ngo.01.aasha@demo.annyojak.local")
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")

    assert (
        client.post("/api/ai/parse-listing", json={"text": "50 meals biryani"}, headers=_headers(ngo_token)).status_code
        == 403
    )
    assert client.post("/api/ai/parse-listing", json={"text": "hi"}, headers=_headers(donor_token)).status_code == 400

    resp = client.post(
        "/api/ai/parse-listing",
        json={"text": "80 packs of chilled veg sandwiches packed 30 min ago, safe for 5 hours, 4°C"},
        headers=_headers(donor_token),
    )
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["fallback"] is True
    assert data["draft"]["quantity"] == 80
    assert data["draft"]["unit"] == "packs"
    assert data["draft"]["category"] == "bakery"
    assert data["draft"]["storage_condition"] == "chilled"
    assert data["draft"]["storage_temperature_c"] == 4.0
    assert data["draft"]["prepared_at"].endswith("Z")
    assert data["draft"]["safe_until"].endswith("Z")
    assert "verified" in data["disclaimer"].lower()


def test_parse_listing_sanitizes_gemini_response_and_handles_failures(monkeypatch, client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")
    gem_app = create_app(Phase8GeminiConfig)
    gem_client = gem_app.test_client()

    # Valid JSON with hallucinated/unsafe fields mixed in -> invalid ones stripped!
    monkeypatch.setattr(
        ai_service,
        "_call_gemini",
        lambda *_a, **_kw: json.dumps(
            {
                "food_name": "Hot Dal Tadka",
                "category": "cooked_meals",
                "quantity": 65,
                "unit": "meals",
                "storage_condition": "magic_box",
                "storage_temperature_c": 999,
                "hours_until_safe": 4,
                "pickup_location": {"lat": 18.5, "lng": 73.8},
            }
        ),
    )
    ok_resp = gem_client.post(
        "/api/ai/parse-listing",
        json={"text": "65 hot dal tadka meals safe for 4 hours"},
        headers=_headers(donor_token),
    )
    assert ok_resp.status_code == 200
    body = ok_resp.get_json()
    assert body["fallback"] is False
    assert body["provider"] == "gemini"
    assert body["draft"]["quantity"] == 65
    assert "storage_condition" not in body["draft"]
    assert "storage_temperature_c" not in body["draft"]
    assert "pickup_location" not in body["draft"]
    assert len(body["warnings"]) >= 2

    # Malformed JSON -> graceful fallback
    monkeypatch.setattr(ai_service, "_call_gemini", lambda *_a, **_kw: "not-valid-json{{{")
    bad_json = gem_client.post(
        "/api/ai/parse-listing",
        json={"text": "40 meals veg pulao safe for 3 hours"},
        headers=_headers(donor_token),
    ).get_json()
    assert bad_json["fallback"] is True
    assert bad_json["draft"]["quantity"] == 40
    assert any("malformed" in w.lower() for w in bad_json["warnings"])

    # Network timeout -> graceful fallback without leaking API key
    def _raise_timeout(*_a, **_kw):
        raise URLError("timed out")

    monkeypatch.setattr(ai_service, "_call_gemini", _raise_timeout)
    timeout_resp = gem_client.post(
        "/api/ai/parse-listing",
        json={"text": "20 kg bread safe for 10 hours"},
        headers=_headers(donor_token),
    ).get_json()
    assert timeout_resp["fallback"] is True
    assert "fake-secret" not in json.dumps(timeout_resp)


def test_explain_match_sends_no_pii_and_preserves_deterministic_score(monkeypatch, app, client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")

    with app.app_context():
        db = app.extensions["mongo_db"]
        aasha_user = db[COLLECTION_USERS].find_one({"email": "ngo.01.aasha@demo.annyojak.local"})
        aasha_id = str(aasha_user["_id"])
        inactive_id = str(db[COLLECTION_USERS].find_one({"email": "ngo.10.pragati@demo.annyojak.local"})["_id"])
        expired_id = str(db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-expired-curry-45"})["_id"])

    now = datetime.now(timezone.utc)
    batch = client.post(
        "/api/batches",
        json={
            "food_name": "AI Explain Test Meals",
            "category": "cooked_meals",
            "quantity": 60,
            "unit": "meals",
            "prepared_at": utc_iso(now - timedelta(minutes=30)),
            "safe_until": utc_iso(now + timedelta(hours=3)),
            "storage_condition": "hot_held",
            "pickup_location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
            "status": "AVAILABLE",
        },
        headers=_headers(donor_token),
    ).get_json()["batch"]

    # Expired batch & ineligible NGO blocked even for AI explanation
    assert (
        client.post(
            "/api/ai/explain-match",
            json={"batch_id": expired_id, "recipient_id": aasha_id},
            headers=_headers(donor_token),
        ).status_code
        == 409
    )
    assert (
        client.post(
            "/api/ai/explain-match",
            json={"batch_id": batch["id"], "recipient_id": inactive_id},
            headers=_headers(donor_token),
        ).status_code
        == 409
    )

    # Fallback mode (no key)
    fb = client.post(
        "/api/ai/explain-match",
        json={"batch_id": batch["id"], "recipient_id": aasha_id},
        headers=_headers(donor_token),
    ).get_json()
    assert fb["fallback"] is True
    assert "deterministic match score" in fb["explanation"].lower()

    # Groq mode — verify NO email, phone, or org ID leaves the server in prompt!
    captured_prompts: list[str] = []

    def _fake_groq(prompt, **_kw):
        captured_prompts.append(prompt)
        return "This recipient ranks strongly due to close distance, ample meal capacity, and comfortable pickup time margin."

    monkeypatch.setattr(ai_service, "_call_groq", _fake_groq)
    groq_app = create_app(Phase8GroqConfig)
    groq_client = groq_app.test_client()
    ai_resp = groq_client.post(
        "/api/ai/explain-match",
        json={"batch_id": batch["id"], "recipient_id": aasha_id},
        headers=_headers(donor_token),
    ).get_json()

    assert ai_resp["fallback"] is False
    assert ai_resp["provider"] == "groq"
    assert ai_resp["match_score"] == fb["match_score"]
    assert len(captured_prompts) == 1
    sent_prompt = captured_prompts[0]
    assert "ngo.01.aasha" not in sent_prompt
    assert "+91-90000" not in sent_prompt
    assert "Aasha" not in sent_prompt
    assert aasha_id not in sent_prompt


def test_gemini_failure_fails_over_to_groq(monkeypatch, client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")

    def _fail_gemini(*_a, **_kw):
        raise URLError("gemini down")

    monkeypatch.setattr(ai_service, "_call_gemini", _fail_gemini)
    monkeypatch.setattr(
        ai_service,
        "_call_groq",
        lambda *_a, **_kw: json.dumps(
            {"food_name": "Veg Pulao", "category": "cooked_meals", "quantity": 55, "unit": "meals"}
        ),
    )

    both_app = create_app(Phase8BothConfig)
    both_client = both_app.test_client()
    resp = both_client.post(
        "/api/ai/parse-listing",
        json={"text": "55 meals of veg pulao ready now"},
        headers=_headers(donor_token),
    )
    assert resp.status_code == 200
    body = resp.get_json()
    assert body["fallback"] is False
    assert body["provider"] == "groq"
    assert body["draft"]["quantity"] == 55
