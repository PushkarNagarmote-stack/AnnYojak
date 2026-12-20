from __future__ import annotations

from datetime import timedelta

import pytest

from app import create_app
from app.config import Config
from app.models.constants import COLLECTION_FOOD_BATCHES
from app.utils.time_utils import utc_iso, utc_now
from seed.seed_data import LOCAL_DEV_FALLBACK_PASSWORD, seed_database

TEST_DB_NAME = "annyojak_test_phase3"


class Phase3TestConfig(Config):
    TESTING = True
    DEBUG = False
    MONGO_DB_NAME = TEST_DB_NAME
    JWT_SECRET_KEY = "test-only-phase3-jwt-secret-key-at-least-32-bytes"
    DEMO_MODE = True


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _login(client, email: str) -> str:
    resp = client.post(
        "/api/auth/login",
        json={"email": email, "password": LOCAL_DEV_FALLBACK_PASSWORD},
    )
    assert resp.status_code == 200
    return resp.get_json()["access_token"]


def _valid_payload(**overrides):
    now = utc_now()
    base = {
        "food_name": "Pulao & Raita Catering Surplus",
        "category": "cooked_meals",
        "quantity": 100,
        "unit": "meals",
        "prepared_at": utc_iso(now - timedelta(hours=1)),
        "safe_until": utc_iso(now + timedelta(hours=4)),
        "storage_condition": "hot_held",
        "storage_temperature_c": 62.5,
        "pickup_location": {
            "address_label": "FC Road, Pune",
            "lat": 18.5284,
            "lng": 73.8412,
        },
        "notes": "Packed in insulated trays.",
        "status": "AVAILABLE",
    }
    base.update(overrides)
    return base


@pytest.fixture()
def app():
    application = create_app(Phase3TestConfig)
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)
        seed_database(application.extensions["mongo_db"], demo_mode=True)
    yield application
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)


@pytest.fixture()
def client(app):
    return app.test_client()


def test_create_batch_persists_and_logs_event(client):
    token = _login(client, "donor.1.spice@demo.annyojak.local")

    resp = client.post("/api/batches", json=_valid_payload(), headers=_headers(token))
    assert resp.status_code == 201
    batch = resp.get_json()["batch"]
    assert batch["food_name"] == "Pulao & Raita Catering Surplus"
    assert batch["quantity"] == 100
    assert batch["unit"] == "meals"
    assert batch["status"] == "AVAILABLE"
    assert isinstance(batch["urgency_score"], int)
    assert 0 <= batch["urgency_score"] <= 100
    assert batch["urgency_level"] in {"LOW", "MEDIUM", "HIGH", "CRITICAL"}
    assert batch["prepared_at"].endswith("Z")
    assert batch["safe_until"].endswith("Z")

    timeline = client.get(f"/api/batches/{batch['id']}/timeline", headers=_headers(token)).get_json()
    assert len(timeline["events"]) == 1
    assert timeline["events"][0]["event_type"] == "BATCH_AVAILABLE"


def test_create_batch_validation_errors(client):
    token = _login(client, "donor.1.spice@demo.annyojak.local")
    now = utc_now()

    bad_cases = [
        (_valid_payload(food_name="   "), "food_name"),
        (_valid_payload(category="mystery"), "category"),
        (_valid_payload(quantity=0), "quantity"),
        (_valid_payload(quantity=-15), "quantity"),
        (_valid_payload(quantity=True), "quantity"),
        (_valid_payload(unit="boxes"), "unit"),
        (_valid_payload(prepared_at="2026-12-19T12:00:00"), "prepared_at"),
        (
            _valid_payload(
                prepared_at=utc_iso(now + timedelta(hours=2)),
                safe_until=utc_iso(now + timedelta(hours=1)),
            ),
            "safe_until",
        ),
        (
            _valid_payload(
                prepared_at=utc_iso(now - timedelta(hours=5)),
                safe_until=utc_iso(now - timedelta(hours=1)),
            ),
            "safe_until",
        ),
        (_valid_payload(storage_condition="room_hot"), "storage_condition"),
        (_valid_payload(storage_temperature_c=200), "storage_temperature_c"),
        (_valid_payload(pickup_location={"address_label": "Pune", "lat": 95, "lng": 73.8}), "pickup_location.lat"),
        (_valid_payload(pickup_location={"address_label": "Pune"}), "pickup_location.lat"),
        (_valid_payload(image_url="javascript:alert(1)"), "image_url"),
        (_valid_payload(status="DELIVERED"), "status"),
    ]

    for payload, expected_field in bad_cases:
        resp = client.post("/api/batches", json=payload, headers=_headers(token))
        assert resp.status_code == 400, f"Expected 400 for {expected_field}, got {resp.status_code}"
        fields = resp.get_json().get("fields", {})
        assert expected_field in fields, f"Missing {expected_field} in {fields}"


def test_role_and_ownership_restrictions_on_mutations(app, client):
    recipient_token = _login(client, "ngo.01.aasha@demo.annyojak.local")
    spice_token = _login(client, "donor.1.spice@demo.annyojak.local")
    sunrise_token = _login(client, "donor.2.sunrise@demo.annyojak.local")

    assert client.post("/api/batches", json=_valid_payload()).status_code == 401
    assert (
        client.post("/api/batches", json=_valid_payload(), headers=_headers(recipient_token)).status_code
        == 403
    )

    created = client.post("/api/batches", json=_valid_payload(status="DRAFT"), headers=_headers(spice_token))
    batch_id = created.get_json()["batch"]["id"]

    assert (
        client.patch(f"/api/batches/{batch_id}", json={"quantity": 80}, headers=_headers(sunrise_token)).status_code
        == 403
    )
    assert (
        client.patch(f"/api/batches/{batch_id}", json={"quantity": 80}, headers=_headers(recipient_token)).status_code
        == 403
    )

    with app.app_context():
        db = app.extensions["mongo_db"]
        delivered_id = str(
            db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-fresh-produce-40kg"})["_id"]
        )
        expired_id = str(
            db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-expired-curry-45"})["_id"]
        )

    admin_token = _login(client, "admin@demo.annyojak.local")
    assert (
        client.patch(f"/api/batches/{delivered_id}", json={"notes": "hack"}, headers=_headers(admin_token)).status_code
        == 409
    )
    assert (
        client.patch(f"/api/batches/{expired_id}", json={"quantity": 10}, headers=_headers(spice_token)).status_code
        == 409
    )


def test_update_publish_cancel_and_filters(client):
    token = _login(client, "donor.1.spice@demo.annyojak.local")
    created = client.post("/api/batches", json=_valid_payload(status="DRAFT"), headers=_headers(token))
    assert created.status_code == 201
    batch = created.get_json()["batch"]

    # Combined timestamp check: moving prepared_at past safe_until must fail.
    bad_ts = client.patch(
        f"/api/batches/{batch['id']}",
        json={"prepared_at": utc_iso(utc_now() + timedelta(hours=10))},
        headers=_headers(token),
    )
    assert bad_ts.status_code == 400
    assert "safe_until" in bad_ts.get_json()["fields"]

    # Edit quantity and publish DRAFT -> AVAILABLE.
    published = client.patch(
        f"/api/batches/{batch['id']}",
        json={"quantity": 120, "status": "AVAILABLE"},
        headers=_headers(token),
    )
    assert published.status_code == 200
    assert published.get_json()["batch"]["quantity"] == 120
    assert published.get_json()["batch"]["status"] == "AVAILABLE"

    # Search and min_quantity filters.
    filtered = client.get(
        "/api/batches?search=pulao&min_quantity=100", headers=_headers(token)
    ).get_json()
    assert filtered["count"] == 1
    assert filtered["batches"][0]["id"] == batch["id"]

    # Cancel and confirm subsequent edits return 409.
    cancelled = client.patch(
        f"/api/batches/{batch['id']}",
        json={"status": "CANCELLED"},
        headers=_headers(token),
    )
    assert cancelled.status_code == 200
    assert cancelled.get_json()["batch"]["status"] == "CANCELLED"

    after_cancel = client.patch(
        f"/api/batches/{batch['id']}",
        json={"quantity": 50},
        headers=_headers(token),
    )
    assert after_cancel.status_code == 409

    timeline = client.get(f"/api/batches/{batch['id']}/timeline", headers=_headers(token)).get_json()
    assert [e["event_type"] for e in timeline["events"]] == [
        "BATCH_DRAFT_CREATED",
        "BATCH_AVAILABLE",
        "BATCH_CANCELLED",
    ]
