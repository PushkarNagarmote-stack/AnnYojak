from __future__ import annotations

import pytest

from app import create_app
from app.config import Config
from app.models.constants import COLLECTION_FOOD_BATCHES, STATUS_EXPIRED
from seed.seed_data import LOCAL_DEV_FALLBACK_PASSWORD, seed_database

TEST_DB_NAME = "annyojak_test_phase7"


class Phase7TestConfig(Config):
    TESTING = True
    DEBUG = False
    MONGO_DB_NAME = TEST_DB_NAME
    JWT_SECRET_KEY = "test-only-phase7-jwt-secret-key-at-least-32-bytes"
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


@pytest.fixture()
def app():
    application = create_app(Phase7TestConfig)
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)
        seed_database(application.extensions["mongo_db"], demo_mode=True)
    yield application
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)


@pytest.fixture()
def client(app):
    return app.test_client()


def test_map_active_excludes_expired_inactive_and_private_fields(client):
    assert client.get("/api/map/active").status_code == 401

    admin_token = _login(client, "admin@demo.annyojak.local")
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")

    resp = client.get("/api/map/active", headers=_headers(admin_token))
    assert resp.status_code == 200
    data = resp.get_json()

    assert data["contains_demo_data"] is True
    assert "no live routing" in data["disclaimer"].lower()
    # 9 active recipients (Pragati inactive excluded)
    assert data["counts"]["recipients"] == 9
    assert data["counts"]["donors"] == 3
    # Active non-expired batches: veg-biryani, dal-roti, artisan-bread, sandwich-packs (4).
    # Excludes draft, expired, delivered.
    active_statuses = {b["status"] for b in data["active_batches"]}
    assert "EXPIRED" not in active_statuses
    assert "DRAFT" not in active_statuses
    assert "DELIVERED" not in active_statuses
    assert len(data["active_batches"]) == 4

    for item in data["donors"] + data["recipients"]:
        assert "email" not in item
        assert "phone" not in item
        assert "password_hash" not in item

    # Filter by urgency and unit
    crit = client.get("/api/map/active?urgency=CRITICAL", headers=_headers(admin_token)).get_json()
    assert all(b["urgency_level"] == "CRITICAL" for b in crit["active_batches"])

    kg_only = client.get("/api/map/active?unit=kg", headers=_headers(admin_token)).get_json()
    assert all(b["unit"] == "kg" for b in kg_only["active_batches"])
    assert all(r["capacity_unit"] == "kg" for r in kg_only["recipients"])

    bad_urgency = client.get("/api/map/active?urgency=BOGUS", headers=_headers(admin_token))
    assert bad_urgency.status_code == 400

    # Donor only sees their own donor marker and own active batches
    donor_map = client.get("/api/map/active", headers=_headers(donor_token)).get_json()
    assert donor_map["counts"]["donors"] == 1
    assert "Spice Courtyard" in donor_map["donors"][0]["organization_name"]
    assert all("Spice Courtyard" in b["donor_organization_name"] for b in donor_map["active_batches"])


def test_admin_summary_permissions_and_aggregates(app, client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")
    ngo_token = _login(client, "ngo.01.aasha@demo.annyojak.local")
    admin_token = _login(client, "admin@demo.annyojak.local")

    assert client.get("/api/admin/summary").status_code == 401
    assert client.get("/api/admin/summary", headers=_headers(donor_token)).status_code == 403
    assert client.get("/api/admin/summary", headers=_headers(ngo_token)).status_code == 403

    resp = client.get("/api/admin/summary", headers=_headers(admin_token))
    assert resp.status_code == 200
    data = resp.get_json()

    assert data["contains_demo_data"] is True
    assert data["batch_counts"]["total"] == 7
    assert data["batch_counts"]["active"] == 4
    assert data["batch_counts"]["delivered"] == 1
    assert data["batch_counts"]["expired"] == 1
    assert data["batch_counts"]["draft"] == 1
    assert data["delivered_quantity_by_unit"] == {"meals": 0, "kg": 40, "packs": 0}
    assert data["organizations"]["total_donors"] == 3
    assert data["organizations"]["total_recipients"] == 10
    assert data["organizations"]["active_recipients"] == 9
    assert data["organizations"]["collection_available_recipients"] == 8
    assert data["offers_summary"]["total"] == 2
    assert len(data["recipient_capacity"]) == 10
    assert len(data["recent_events"]) > 0
    assert all("password_hash" not in r for r in data["recipient_capacity"])

    with app.app_context():
        db = app.extensions["mongo_db"]
        expired_count = db[COLLECTION_FOOD_BATCHES].count_documents({"status": STATUS_EXPIRED})
    assert expired_count == 1
