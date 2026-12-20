from __future__ import annotations

import csv
import io
from datetime import datetime, timedelta, timezone

import pytest

from app import create_app
from app.config import Config
from app.models.constants import COLLECTION_USERS
from app.utils.time_utils import utc_iso
from seed.seed_data import LOCAL_DEV_FALLBACK_PASSWORD, seed_database

TEST_DB_NAME = "annyojak_test_phase12"


class Phase12TestConfig(Config):
    TESTING = True
    DEBUG = False
    MONGO_DB_NAME = TEST_DB_NAME
    JWT_SECRET_KEY = "test-only-phase12-jwt-secret-key-at-least-32-bytes"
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
    application = create_app(Phase12TestConfig)
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)
        seed_database(application.extensions["mongo_db"], demo_mode=True)
    yield application
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)


@pytest.fixture()
def client(app):
    return app.test_client()


def test_csv_exports_rbac_privacy_and_formula_neutralization(client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")
    ngo_token = _login(client, "ngo.01.aasha@demo.annyojak.local")
    admin_token = _login(client, "admin@demo.annyojak.local")

    assert client.get("/api/admin/export/batches").status_code == 401
    assert client.get("/api/admin/export/batches", headers=_headers(donor_token)).status_code == 403
    assert client.get("/api/admin/export/recipients", headers=_headers(ngo_token)).status_code == 403
    assert client.get("/api/admin/export/unknown", headers=_headers(admin_token)).status_code == 400

    # Insert a batch whose name begins with a spreadsheet formula trigger
    now = datetime.now(timezone.utc)
    create_resp = client.post(
        "/api/batches",
        json={
            "food_name": "=HYPERLINK(\"http://evil.example\",\"click\")",
            "category": "cooked_meals",
            "quantity": 10,
            "unit": "meals",
            "prepared_at": utc_iso(now - timedelta(minutes=15)),
            "safe_until": utc_iso(now + timedelta(hours=3)),
            "storage_condition": "hot_held",
            "pickup_location": {"address_label": "+123 Test St", "lat": 18.5284, "lng": 73.8412},
            "notes": "@mention risk",
            "status": "AVAILABLE",
        },
        headers=_headers(donor_token),
    )
    assert create_resp.status_code == 201

    batches_resp = client.get("/api/admin/export/batches", headers=_headers(admin_token))
    assert batches_resp.status_code == 200
    assert "text/csv" in batches_resp.headers["Content-Type"]
    assert "annyojak_batches.csv" in batches_resp.headers["Content-Disposition"]
    rows = list(csv.DictReader(io.StringIO(batches_resp.get_data(as_text=True))))
    assert len(rows) == 8
    evil_row = next(r for r in rows if "HYPERLINK" in r["food_name"])
    assert evil_row["food_name"].startswith("'=")
    assert evil_row["pickup_address"].startswith("'+")

    rec_resp = client.get("/api/admin/export/recipients", headers=_headers(admin_token))
    assert rec_resp.status_code == 200
    rec_text = rec_resp.get_data(as_text=True)
    assert "password_hash" not in rec_text
    assert "@demo.annyojak.local" not in rec_text
    assert "+91-90000" not in rec_text
    rec_rows = list(csv.DictReader(io.StringIO(rec_text)))
    assert len(rec_rows) == 10

    evt_resp = client.get("/api/admin/export/events", headers=_headers(admin_token))
    assert evt_resp.status_code == 200
    evt_rows = list(csv.DictReader(io.StringIO(evt_resp.get_data(as_text=True))))
    assert len(evt_rows) >= 10


def test_admin_toggle_user_status_guards_and_side_effects(app, client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")
    admin_token = _login(client, "admin@demo.annyojak.local")

    with app.app_context():
        db = app.extensions["mongo_db"]
        admin_id = str(db[COLLECTION_USERS].find_one({"email": "admin@demo.annyojak.local"})["_id"])
        aasha_id = str(db[COLLECTION_USERS].find_one({"email": "ngo.01.aasha@demo.annyojak.local"})["_id"])

    # RBAC & validation
    assert client.patch(f"/api/admin/users/{aasha_id}/status", json={"is_active": False}).status_code == 401
    assert (
        client.patch(
            f"/api/admin/users/{aasha_id}/status",
            json={"is_active": False},
            headers=_headers(donor_token),
        ).status_code
        == 403
    )
    assert (
        client.patch(
            "/api/admin/users/bad-id/status",
            json={"is_active": False},
            headers=_headers(admin_token),
        ).status_code
        == 400
    )
    assert (
        client.patch(
            f"/api/admin/users/{aasha_id}/status",
            json={"is_active": "false"},
            headers=_headers(admin_token),
        ).status_code
        == 400
    )
    assert (
        client.patch(
            f"/api/admin/users/{admin_id}/status",
            json={"is_active": False},
            headers=_headers(admin_token),
        ).status_code
        == 409
    )

    # Deactivate Aasha -> removed from /api/map/active and blocked from login
    before_map = client.get("/api/map/active", headers=_headers(admin_token)).get_json()
    assert before_map["counts"]["recipients"] == 9

    off_resp = client.patch(
        f"/api/admin/users/{aasha_id}/status",
        json={"is_active": False},
        headers=_headers(admin_token),
    )
    assert off_resp.status_code == 200
    assert off_resp.get_json()["user"]["is_active"] is False
    assert "password_hash" not in off_resp.get_json()["user"]

    after_map = client.get("/api/map/active", headers=_headers(admin_token)).get_json()
    assert after_map["counts"]["recipients"] == 8

    blocked_login = client.post(
        "/api/auth/login",
        json={"email": "ngo.01.aasha@demo.annyojak.local", "password": LOCAL_DEV_FALLBACK_PASSWORD},
    )
    assert blocked_login.status_code == 403

    # Reactivate Aasha -> restored on map and login works again
    on_resp = client.patch(
        f"/api/admin/users/{aasha_id}/status",
        json={"is_active": True},
        headers=_headers(admin_token),
    )
    assert on_resp.status_code == 200
    assert on_resp.get_json()["user"]["is_active"] is True
    assert client.get("/api/map/active", headers=_headers(admin_token)).get_json()["counts"]["recipients"] == 9
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "ngo.01.aasha@demo.annyojak.local", "password": LOCAL_DEV_FALLBACK_PASSWORD},
        ).status_code
        == 200
    )

    # Admin summary includes donor_organizations list
    summary = client.get("/api/admin/summary", headers=_headers(admin_token)).get_json()
    assert len(summary["donor_organizations"]) == 3
