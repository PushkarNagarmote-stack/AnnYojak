from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest

from app import create_app
from app.config import Config
from app.models.constants import (
    COLLECTION_FOOD_BATCHES,
    COLLECTION_OFFERS,
    COLLECTION_RESCUE_EVENTS,
    OFFER_STATUS_EXPIRED,
    OFFER_STATUS_OFFERED,
    STATUS_AVAILABLE,
    STATUS_CANCELLED,
    STATUS_COLLECTED,
    STATUS_DELIVERED,
    STATUS_EXPIRED,
    STATUS_OFFERED,
)
from app.services.urgency_service import (
    URGENCY_CRITICAL,
    URGENCY_EXPIRED,
    URGENCY_HIGH,
    URGENCY_LOW,
    URGENCY_MEDIUM,
    calculate_urgency,
    get_planning_window_minutes,
    is_batch_expired,
    score_to_level,
)
from app.utils.time_utils import utc_iso
from seed.seed_data import LOCAL_DEV_FALLBACK_PASSWORD, seed_database

TEST_DB_NAME = "annyojak_test_phase4"


class Phase4TestConfig(Config):
    TESTING = True
    DEBUG = False
    MONGO_DB_NAME = TEST_DB_NAME
    JWT_SECRET_KEY = "test-only-phase4-jwt-secret-key-at-least-32-bytes"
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
    application = create_app(Phase4TestConfig)
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)
        seed_database(application.extensions["mongo_db"], demo_mode=True)
    yield application
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)


@pytest.fixture()
def client(app):
    return app.test_client()


def test_score_band_boundaries():
    assert score_to_level(0) == URGENCY_LOW
    assert score_to_level(24) == URGENCY_LOW
    assert score_to_level(25) == URGENCY_MEDIUM
    assert score_to_level(49) == URGENCY_MEDIUM
    assert score_to_level(50) == URGENCY_HIGH
    assert score_to_level(74) == URGENCY_HIGH
    assert score_to_level(75) == URGENCY_CRITICAL
    assert score_to_level(100) == URGENCY_CRITICAL


def test_calculate_urgency_windows_and_clamping():
    now = datetime(2026, 12, 19, 12, 0, 0, tzinfo=timezone.utc)

    # Category planning windows: cooked_meals=360, bakery=1440, produce=2160
    assert get_planning_window_minutes("cooked_meals", "hot_held") == 360
    assert get_planning_window_minutes("bakery", "ambient") == 1440
    assert get_planning_window_minutes("produce", "chilled") == 2160
    assert get_planning_window_minutes("produce", "chilled") > get_planning_window_minutes(
        "cooked_meals", "ambient"
    )

    # Far future clamps to 0 / LOW
    far = calculate_urgency(now + timedelta(hours=24), "cooked_meals", "hot_held", status=STATUS_AVAILABLE, now=now)
    assert far["urgency_score"] == 0
    assert far["urgency_level"] == URGENCY_LOW
    assert far["is_expired"] is False

    # Exactly 50% of 360m window remaining => 50 / HIGH
    half = calculate_urgency(now + timedelta(minutes=180), "cooked_meals", "hot_held", status=STATUS_AVAILABLE, now=now)
    assert half["urgency_score"] == 50
    assert half["urgency_level"] == URGENCY_HIGH

    # 1 minute left on 360m window => 100 / CRITICAL (not expired yet)
    almost = calculate_urgency(now + timedelta(minutes=1), "cooked_meals", "hot_held", status=STATUS_AVAILABLE, now=now)
    assert almost["urgency_score"] == 100
    assert almost["urgency_level"] == URGENCY_CRITICAL
    assert almost["is_expired"] is False

    # Exactly at deadline (0 min left) => EXPIRED
    exact_zero = calculate_urgency(now, "cooked_meals", "hot_held", status=STATUS_AVAILABLE, now=now)
    assert exact_zero["urgency_score"] == 100
    assert exact_zero["urgency_level"] == URGENCY_EXPIRED
    assert exact_zero["remaining_minutes"] == 0.0
    assert exact_zero["is_expired"] is True

    # Storage risk monotonicity: identical deadline => ambient >= hot_held >= chilled >= frozen
    hot = calculate_urgency(now + timedelta(minutes=180), "cooked_meals", "hot_held", status=STATUS_AVAILABLE, now=now)
    ambient = calculate_urgency(now + timedelta(minutes=180), "cooked_meals", "ambient", status=STATUS_AVAILABLE, now=now)
    chilled = calculate_urgency(now + timedelta(minutes=180), "cooked_meals", "chilled", status=STATUS_AVAILABLE, now=now)
    frozen = calculate_urgency(now + timedelta(minutes=180), "cooked_meals", "frozen", status=STATUS_AVAILABLE, now=now)
    assert ambient["urgency_score"] == 60
    assert hot["urgency_score"] == 50
    assert chilled["urgency_score"] == 45
    assert frozen["urgency_score"] == 38
    assert ambient["urgency_score"] > hot["urgency_score"] > chilled["urgency_score"] > frozen["urgency_score"]


def test_terminal_non_expired_statuses_and_collected_past_deadline():
    now = datetime(2026, 12, 19, 12, 0, 0, tzinfo=timezone.utc)
    past = now - timedelta(hours=3)

    delivered = calculate_urgency(past, "cooked_meals", "hot_held", status=STATUS_DELIVERED, now=now)
    cancelled = calculate_urgency(past, "cooked_meals", "hot_held", status=STATUS_CANCELLED, now=now)
    assert delivered["is_expired"] is False
    assert delivered["urgency_level"] is None
    assert cancelled["is_expired"] is False
    assert cancelled["urgency_level"] is None
    assert is_batch_expired({"safe_until": past, "status": STATUS_DELIVERED}, now=now) is False
    assert is_batch_expired({"safe_until": past, "status": STATUS_CANCELLED}, now=now) is False

    collected = calculate_urgency(past, "cooked_meals", "hot_held", status=STATUS_COLLECTED, now=now)
    assert collected["is_expired"] is True
    assert collected["urgency_level"] == URGENCY_EXPIRED
    assert is_batch_expired({"safe_until": past, "status": STATUS_COLLECTED}, now=now) is True


def test_urgency_rules_endpoint_is_transparent(client):
    resp = client.get("/api/urgency/rules")
    assert resp.status_code == 200
    data = resp.get_json()
    assert "base_planning_windows_minutes" in data
    assert "storage_urgency_multipliers" in data
    assert len(data["bands"]) == 4
    assert "not food-safety certification" in data["disclaimer"].lower()


def test_recalculation_on_edit_and_urgency_filtering(client):
    token = _login(client, "donor.1.spice@demo.annyojak.local")
    now = datetime.now(timezone.utc)

    created = client.post(
        "/api/batches",
        json={
            "food_name": "Urgency Shift Test Batch",
            "category": "cooked_meals",
            "quantity": 40,
            "unit": "meals",
            "prepared_at": utc_iso(now - timedelta(minutes=30)),
            "safe_until": utc_iso(now + timedelta(minutes=320)),
            "storage_condition": "hot_held",
            "pickup_location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
            "status": "AVAILABLE",
        },
        headers=_headers(token),
    )
    assert created.status_code == 201
    batch = created.get_json()["batch"]
    assert batch["urgency_level"] == URGENCY_LOW

    # Tighten safe_until to 60 min left => score ~83 / CRITICAL
    tightened = client.patch(
        f"/api/batches/{batch['id']}",
        json={"safe_until": utc_iso(now + timedelta(minutes=60))},
        headers=_headers(token),
    )
    assert tightened.status_code == 200
    updated_batch = tightened.get_json()["batch"]
    assert updated_batch["urgency_level"] == URGENCY_CRITICAL
    assert updated_batch["urgency_score"] >= 75

    # Filtering & sorting
    critical_only = client.get("/api/batches?urgency=CRITICAL", headers=_headers(token)).get_json()
    assert any(b["id"] == batch["id"] for b in critical_only["batches"])

    bad_filter = client.get("/api/batches?urgency=SUPER_HIGH", headers=_headers(token))
    assert bad_filter.status_code == 400

    sorted_resp = client.get("/api/batches?sort=urgency_desc", headers=_headers(token)).get_json()
    scores = [b["urgency_score"] for b in sorted_resp["batches"] if b["urgency_score"] is not None]
    assert scores == sorted(scores, reverse=True)


def test_auto_expiry_on_read_patch_lock_and_open_offer_expiration(app, client):
    admin_token = _login(client, "admin@demo.annyojak.local")

    with app.app_context():
        db = app.extensions["mongo_db"]
        sandwich = db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-sandwich-packs-80"})
        assert sandwich["status"] == STATUS_OFFERED
        sandwich_id = str(sandwich["_id"])

        # Force safe_until into the past to simulate deadline passing after creation.
        db[COLLECTION_FOOD_BATCHES].update_one(
            {"_id": sandwich["_id"]},
            {"$set": {"safe_until": datetime.now(timezone.utc) - timedelta(minutes=10)}},
        )

        # Also force delivered batch into the past — must remain DELIVERED!
        produce = db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-fresh-produce-40kg"})
        db[COLLECTION_FOOD_BATCHES].update_one(
            {"_id": produce["_id"]},
            {"$set": {"safe_until": datetime.now(timezone.utc) - timedelta(hours=1)}},
        )
        produce_id = str(produce["_id"])

    # Reading batch auto-transitions it to EXPIRED, expires open offer, and logs one event.
    first_read = client.get(f"/api/batches/{sandwich_id}", headers=_headers(admin_token))
    assert first_read.status_code == 200
    assert first_read.get_json()["batch"]["status"] == STATUS_EXPIRED
    assert first_read.get_json()["batch"]["urgency_level"] == URGENCY_EXPIRED
    assert first_read.get_json()["batch"]["is_expired"] is True

    # Repeat read must NOT duplicate BATCH_EXPIRED events.
    client.get(f"/api/batches/{sandwich_id}", headers=_headers(admin_token))
    with app.app_context():
        db = app.extensions["mongo_db"]
        offer = db[COLLECTION_OFFERS].find_one({"seed_key": "demo-offer-sandwich-ankur"})
        assert offer["status"] == OFFER_STATUS_EXPIRED
        expired_events = db[COLLECTION_RESCUE_EVENTS].count_documents(
            {"batch_id": sandwich["_id"], "event_type": "BATCH_EXPIRED"}
        )
        assert expired_events == 1

    # PATCH must lock expired batch with 409 Conflict.
    patch_resp = client.patch(
        f"/api/batches/{sandwich_id}",
        json={"quantity": 10},
        headers=_headers(admin_token),
    )
    assert patch_resp.status_code == 409

    # Delivered batch must stay DELIVERED.
    produce_resp = client.get(f"/api/batches/{produce_id}", headers=_headers(admin_token))
    assert produce_resp.status_code == 200
    assert produce_resp.get_json()["batch"]["status"] == STATUS_DELIVERED
    assert produce_resp.get_json()["batch"]["is_expired"] is False
    assert OFFER_STATUS_OFFERED != OFFER_STATUS_EXPIRED

    # System actor label shows on auto-expiry timeline event.
    timeline = client.get(f"/api/batches/{sandwich_id}/timeline", headers=_headers(admin_token)).get_json()
    exp_evt = next(e for e in timeline["events"] if e["event_type"] == "BATCH_EXPIRED")
    assert exp_evt["actor_organization_name"] == "AnnYojak System"
