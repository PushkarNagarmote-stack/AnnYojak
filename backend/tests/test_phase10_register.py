from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest

from app import create_app
from app.config import Config
from app.models.constants import (
    COLLECTION_RECIPIENT_PROFILES,
    COLLECTION_USERS,
    ROLE_ADMIN,
    ROLE_DONOR,
    ROLE_RECIPIENT,
)
from app.utils.time_utils import utc_iso
from seed.seed_data import seed_database

TEST_DB_NAME = "annyojak_test_phase10"


class Phase10TestConfig(Config):
    TESTING = True
    DEBUG = False
    MONGO_DB_NAME = TEST_DB_NAME
    JWT_SECRET_KEY = "test-only-phase10-jwt-secret-key-at-least-32-bytes"
    DEMO_MODE = True


@pytest.fixture()
def app():
    application = create_app(Phase10TestConfig)
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)
        seed_database(application.extensions["mongo_db"], demo_mode=True)
    yield application
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)


@pytest.fixture()
def client(app):
    return app.test_client()


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _donor_payload(**overrides):
    base = {
        "role": ROLE_DONOR,
        "name": "Isha Kulkarni",
        "organization_name": "Green Plate Bistro",
        "email": "isha@greenplate.example.org",
        "password": "StrongPassword!1",
        "phone": "+91-98000-11111",
        "location": {
            "address_label": "Law College Road, Pune",
            "lat": 18.5162,
            "lng": 73.8305,
        },
    }
    base.update(overrides)
    return base


def _recipient_payload(**overrides):
    base = {
        "role": ROLE_RECIPIENT,
        "name": "Kabir Verma",
        "organization_name": "JanSeva Community Meals",
        "email": "kabir@janseva.example.org",
        "password": "StrongPassword!2",
        "phone": "+91-98000-22222",
        "location": {
            "address_label": "Erandwane, Pune",
            "lat": 18.5128,
            "lng": 73.8342,
        },
        "capacity_total": 120,
        "capacity_available": 100,
        "capacity_unit": "meals",
        "max_collection_distance_km": 10,
        "collection_available": True,
        "operating_hours": {
            "open": "00:00",
            "close": "00:00",
            "timezone": "Asia/Kolkata",
            "days": [0, 1, 2, 3, 4, 5, 6],
        },
        "collection_window": {
            "start": "00:00",
            "end": "00:00",
        },
    }
    base.update(overrides)
    return base


def test_register_donor_creates_account_logs_in_and_creates_batch(app, client):
    resp = client.post("/api/auth/register", json=_donor_payload())
    assert resp.status_code == 201
    data = resp.get_json()
    assert data["token_type"] == "Bearer"
    assert data["access_token"]
    user = data["user"]
    assert user["role"] == ROLE_DONOR
    assert user["is_active"] is True
    assert user["is_demo"] is False
    assert "password_hash" not in user

    # Verify duplicate email returns 409 (case-insensitive)
    dup = client.post(
        "/api/auth/register",
        json=_donor_payload(email="  ISHA@GREENPLATE.EXAMPLE.ORG "),
    )
    assert dup.status_code == 409
    assert "email" in dup.get_json()["fields"]

    # Verify login works with the hashed password
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "isha@greenplate.example.org", "password": "StrongPassword!1"},
    )
    assert login_resp.status_code == 200

    # Newly registered donor can immediately publish a batch
    now = datetime.now(timezone.utc)
    batch_resp = client.post(
        "/api/batches",
        json={
            "food_name": "Fresh Khichdi Pots",
            "category": "cooked_meals",
            "quantity": 60,
            "unit": "meals",
            "prepared_at": utc_iso(now - timedelta(minutes=20)),
            "safe_until": utc_iso(now + timedelta(hours=3)),
            "storage_condition": "hot_held",
            "pickup_location": user["location"],
            "status": "AVAILABLE",
        },
        headers=_headers(data["access_token"]),
    )
    assert batch_resp.status_code == 201

    with app.app_context():
        db = app.extensions["mongo_db"]
        assert db[COLLECTION_USERS].find_one({"email": "isha@greenplate.example.org"}) is not None


def test_register_recipient_creates_profile_and_appears_in_matching(app, client):
    donor_token = client.post("/api/auth/register", json=_donor_payload()).get_json()["access_token"]
    rec_resp = client.post("/api/auth/register", json=_recipient_payload())
    assert rec_resp.status_code == 201
    rec_data = rec_resp.get_json()
    rec_user = rec_data["user"]
    assert rec_user["role"] == ROLE_RECIPIENT
    assert rec_user["is_demo"] is False
    assert rec_user["recipient_profile"]["capacity_total"] == 120
    assert rec_user["recipient_profile"]["capacity_available"] == 100
    assert rec_user["recipient_profile"]["capacity_unit"] == "meals"

    # Donor creates a nearby 50-meal batch; new NGO should immediately match!
    now = datetime.now(timezone.utc)
    batch = client.post(
        "/api/batches",
        json={
            "food_name": "Evening Pulao Trays",
            "category": "cooked_meals",
            "quantity": 50,
            "unit": "meals",
            "prepared_at": utc_iso(now - timedelta(minutes=15)),
            "safe_until": utc_iso(now + timedelta(hours=3)),
            "storage_condition": "hot_held",
            "pickup_location": {"address_label": "Law College Road, Pune", "lat": 18.5162, "lng": 73.8305},
            "status": "AVAILABLE",
        },
        headers=_headers(donor_token),
    ).get_json()["batch"]

    match_resp = client.post(
        f"/api/batches/{batch['id']}/matches",
        headers=_headers(donor_token),
    )
    assert match_resp.status_code == 200
    matches = match_resp.get_json()["matches"]
    assert any(m["organization_name"] == "JanSeva Community Meals" for m in matches)

    # Confirm non-demo record survives seed --reset!
    with app.app_context():
        db = app.extensions["mongo_db"]
        seed_database(db, demo_mode=True, reset_demo=True)
        assert db[COLLECTION_USERS].count_documents({"email": "kabir@janseva.example.org"}) == 1
        assert db[COLLECTION_RECIPIENT_PROFILES].count_documents(
            {"capacity_total": 120, "capacity_available": 100}
        ) >= 1


def test_register_blocks_admin_and_validates_fields(client):
    admin_attempt = client.post("/api/auth/register", json=_donor_payload(role=ROLE_ADMIN))
    assert admin_attempt.status_code == 403
    assert "role" in admin_attempt.get_json()["fields"]

    bad_cases = [
        (_donor_payload(role="SUPERUSER"), "role"),
        (_donor_payload(name="   "), "name"),
        (_donor_payload(organization_name=""), "organization_name"),
        (_donor_payload(email="not-an-email"), "email"),
        (_donor_payload(password="short"), "password"),
        (_donor_payload(location={"address_label": "Pune", "lat": 95, "lng": 73.8}), "location.lat"),
        (_donor_payload(location={"address_label": "", "lat": 18.5, "lng": 73.8}), "location.address_label"),
        (_recipient_payload(capacity_total=0), "capacity_total"),
        (_recipient_payload(capacity_total=50, capacity_available=100), "capacity_available"),
        (_recipient_payload(capacity_unit="liters"), "capacity_unit"),
        (_recipient_payload(max_collection_distance_km=500), "max_collection_distance_km"),
        (_recipient_payload(operating_hours={"open": "99:00", "close": "20:00"}), "operating_hours"),
        (_recipient_payload(collection_window={"start": "08:00", "end": "bad"}), "collection_window"),
    ]

    for payload, expected_field in bad_cases:
        resp = client.post("/api/auth/register", json=payload)
        assert resp.status_code == 400, f"Expected 400 for {expected_field}, got {resp.status_code}"
        assert expected_field in resp.get_json().get("fields", {}), resp.get_json()
