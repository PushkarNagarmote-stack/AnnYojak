from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest

from app import create_app
from app.config import Config
from app.models.constants import (
    COLLECTION_FOOD_BATCHES,
    COLLECTION_OFFERS,
    COLLECTION_RECIPIENT_PROFILES,
    COLLECTION_USERS,
    OFFER_STATUS_CANCELLED,
    OFFER_STATUS_EXPIRED,
    STATUS_ACCEPTED,
    STATUS_AVAILABLE,
    STATUS_COLLECTED,
    STATUS_DELIVERED,
    STATUS_EXPIRED,
    STATUS_OFFERED,
)
from app.utils.time_utils import utc_iso
from seed.seed_data import LOCAL_DEV_FALLBACK_PASSWORD, seed_database

TEST_DB_NAME = "annyojak_test_phase6"


class Phase6TestConfig(Config):
    TESTING = True
    DEBUG = False
    MONGO_DB_NAME = TEST_DB_NAME
    JWT_SECRET_KEY = "test-only-phase6-jwt-secret-key-at-least-32-bytes"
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
    application = create_app(Phase6TestConfig)
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)
        seed_database(application.extensions["mongo_db"], demo_mode=True)
        # Keep active meal NGOs open 24h in temp test DB so offer tests are time-of-day independent.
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


def _create_meal_batch(client, donor_token: str, qty: int = 60, hours_valid: int = 4) -> dict:
    now = datetime.now(timezone.utc)
    resp = client.post(
        "/api/batches",
        json={
            "food_name": "Rescue Chain Meal Batch",
            "category": "cooked_meals",
            "quantity": qty,
            "unit": "meals",
            "prepared_at": utc_iso(now - timedelta(minutes=30)),
            "safe_until": utc_iso(now + timedelta(hours=hours_valid)),
            "storage_condition": "hot_held",
            "pickup_location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
            "status": "AVAILABLE",
        },
        headers=_headers(donor_token),
    )
    assert resp.status_code == 201
    return resp.get_json()["batch"]


def test_full_offer_lifecycle_capacity_and_timeline(app, client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")
    aasha_token = _login(client, "ngo.01.aasha@demo.annyojak.local")

    with app.app_context():
        db = app.extensions["mongo_db"]
        aasha_user = db[COLLECTION_USERS].find_one({"email": "ngo.01.aasha@demo.annyojak.local"})
        aasha_id = str(aasha_user["_id"])
        before_cap = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": aasha_user["_id"]})["capacity_available"]

    batch = _create_meal_batch(client, donor_token, qty=100)

    # Create offer (client-supplied match_score must be ignored in favor of server score).
    offer_resp = client.post(
        f"/api/batches/{batch['id']}/offers",
        json={"recipient_id": aasha_id, "match_score": 999},
        headers=_headers(donor_token),
    )
    assert offer_resp.status_code == 201
    offer = offer_resp.get_json()["offer"]
    assert offer["status"] == STATUS_OFFERED
    assert offer["match_score"] != 999
    assert offer_resp.get_json()["batch"]["status"] == STATUS_OFFERED

    # Duplicate open offer blocked with 409
    dup_resp = client.post(
        f"/api/batches/{batch['id']}/offers",
        json={"recipient_id": aasha_id},
        headers=_headers(donor_token),
    )
    assert dup_resp.status_code == 409

    # Recipient inbox privacy check (no donor email/phone/password_hash)
    inbox = client.get("/api/recipients/offers", headers=_headers(aasha_token)).get_json()
    matched_inbox = next(o for o in inbox["offers"] if o["id"] == offer["id"])
    assert "donor_email" not in matched_inbox["batch"]
    assert "phone" not in matched_inbox["batch"]

    # Donor batch offers privacy check (no recipient email/phone)
    sent = client.get(f"/api/batches/{batch['id']}/offers", headers=_headers(donor_token)).get_json()
    assert sent["count"] == 1
    assert "email" not in sent["offers"][0]
    assert "phone" not in sent["offers"][0]

    # Accept offer -> reserves capacity atomically
    accept = client.patch(
        f"/api/offers/{offer['id']}/respond",
        json={"action": "ACCEPT"},
        headers=_headers(aasha_token),
    )
    assert accept.status_code == 200
    assert accept.get_json()["offer"]["status"] == STATUS_ACCEPTED
    assert accept.get_json()["batch"]["status"] == STATUS_ACCEPTED

    with app.app_context():
        db = app.extensions["mongo_db"]
        after_cap = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": aasha_user["_id"]})["capacity_available"]
    assert after_cap == before_cap - 100

    # Invalid jump ACCEPTED -> DELIVERED blocked with 409
    bad_jump = client.patch(
        f"/api/offers/{offer['id']}/status",
        json={"status": "DELIVERED"},
        headers=_headers(aasha_token),
    )
    assert bad_jump.status_code == 409

    # Valid ACCEPTED -> COLLECTED -> DELIVERED
    collected = client.patch(
        f"/api/offers/{offer['id']}/status",
        json={"status": "COLLECTED", "notes": "Van loaded at FC Road gate."},
        headers=_headers(aasha_token),
    )
    assert collected.status_code == 200
    assert collected.get_json()["batch"]["status"] == STATUS_COLLECTED

    delivered = client.patch(
        f"/api/offers/{offer['id']}/status",
        json={"status": "DELIVERED", "notes": "Distributed evening meals."},
        headers=_headers(aasha_token),
    )
    assert delivered.status_code == 200
    assert delivered.get_json()["batch"]["status"] == STATUS_DELIVERED

    # Cannot transition further after DELIVERED
    replay = client.patch(
        f"/api/offers/{offer['id']}/status",
        json={"status": "COLLECTED"},
        headers=_headers(aasha_token),
    )
    assert replay.status_code == 409

    # Verify timestamped rescue chain event sequence
    timeline = client.get(f"/api/batches/{batch['id']}/timeline", headers=_headers(donor_token)).get_json()
    assert [e["event_type"] for e in timeline["events"]] == [
        "BATCH_AVAILABLE",
        "OFFER_CREATED",
        "OFFER_ACCEPTED",
        "BATCH_COLLECTED",
        "BATCH_DELIVERED",
    ]
    assert all(e["actor_organization_name"] for e in timeline["events"])


def test_decline_reopens_batch_and_competing_offer_cancelled_on_accept(app, client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")
    aasha_token = _login(client, "ngo.01.aasha@demo.annyojak.local")
    seva_token = _login(client, "ngo.02.seva@demo.annyojak.local")

    with app.app_context():
        db = app.extensions["mongo_db"]
        aasha_id = str(db[COLLECTION_USERS].find_one({"email": "ngo.01.aasha@demo.annyojak.local"})["_id"])
        seva_user = db[COLLECTION_USERS].find_one({"email": "ngo.02.seva@demo.annyojak.local"})
        seva_id = str(seva_user["_id"])
        seva_cap_before = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": seva_user["_id"]})["capacity_available"]

    batch = _create_meal_batch(client, donor_token, qty=60)

    o1 = client.post(f"/api/batches/{batch['id']}/offers", json={"recipient_id": aasha_id}, headers=_headers(donor_token)).get_json()["offer"]
    dec = client.patch(
        f"/api/offers/{o1['id']}/respond",
        json={"action": "DECLINE", "decline_reason": "Driver delayed"},
        headers=_headers(aasha_token),
    )
    assert dec.status_code == 200
    assert dec.get_json()["batch"]["status"] == STATUS_AVAILABLE

    # Send competing offers to both Aasha and Seva
    o2 = client.post(f"/api/batches/{batch['id']}/offers", json={"recipient_id": aasha_id}, headers=_headers(donor_token)).get_json()["offer"]
    o3 = client.post(f"/api/batches/{batch['id']}/offers", json={"recipient_id": seva_id}, headers=_headers(donor_token)).get_json()["offer"]

    # Aasha accepts o2 -> o3 must auto-cancel and reject subsequent accept without changing Seva capacity
    acc = client.patch(f"/api/offers/{o2['id']}/respond", json={"action": "ACCEPT"}, headers=_headers(aasha_token))
    assert acc.status_code == 200

    with app.app_context():
        db = app.extensions["mongo_db"]
        o3_doc = db[COLLECTION_OFFERS].find_one({"_id": __import__("bson").ObjectId(o3["id"])})
        assert o3_doc["status"] == OFFER_STATUS_CANCELLED

    late_accept = client.patch(f"/api/offers/{o3['id']}/respond", json={"action": "ACCEPT"}, headers=_headers(seva_token))
    assert late_accept.status_code == 409

    with app.app_context():
        db = app.extensions["mongo_db"]
        seva_cap_after = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": seva_user["_id"]})["capacity_available"]
    assert seva_cap_after == seva_cap_before


def test_offer_guards_ineligible_expired_and_authorization(app, client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")
    other_donor_token = _login(client, "donor.2.sunrise@demo.annyojak.local")
    aasha_token = _login(client, "ngo.01.aasha@demo.annyojak.local")

    with app.app_context():
        db = app.extensions["mongo_db"]
        aasha_id = str(db[COLLECTION_USERS].find_one({"email": "ngo.01.aasha@demo.annyojak.local"})["_id"])
        inactive_id = str(db[COLLECTION_USERS].find_one({"email": "ngo.10.pragati@demo.annyojak.local"})["_id"])
        kg_id = str(db[COLLECTION_USERS].find_one({"email": "ngo.05.nirmaan@demo.annyojak.local"})["_id"])
        expired_id = str(db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-expired-curry-45"})["_id"])

    batch = _create_meal_batch(client, donor_token, qty=60)

    # Auth/role checks
    assert client.post(f"/api/batches/{batch['id']}/offers", json={"recipient_id": aasha_id}, headers=_headers(aasha_token)).status_code == 403
    assert client.post(f"/api/batches/{batch['id']}/offers", json={"recipient_id": aasha_id}, headers=_headers(other_donor_token)).status_code == 403

    # Expired & ineligible blocked with 409
    assert client.post(f"/api/batches/{expired_id}/offers", json={"recipient_id": aasha_id}, headers=_headers(donor_token)).status_code == 409
    assert client.post(f"/api/batches/{batch['id']}/offers", json={"recipient_id": inactive_id}, headers=_headers(donor_token)).status_code == 409
    assert client.post(f"/api/batches/{batch['id']}/offers", json={"recipient_id": kg_id}, headers=_headers(donor_token)).status_code == 409

    # Offer expires if safe_until passes before recipient accepts
    offer = client.post(f"/api/batches/{batch['id']}/offers", json={"recipient_id": aasha_id}, headers=_headers(donor_token)).get_json()["offer"]
    with app.app_context():
        db = app.extensions["mongo_db"]
        db[COLLECTION_FOOD_BATCHES].update_one(
            {"_id": __import__("bson").ObjectId(batch["id"])},
            {"$set": {"safe_until": datetime.now(timezone.utc) - timedelta(minutes=5)}},
        )
    late = client.patch(f"/api/offers/{offer['id']}/respond", json={"action": "ACCEPT"}, headers=_headers(aasha_token))
    assert late.status_code == 409

    with app.app_context():
        db = app.extensions["mongo_db"]
        assert db[COLLECTION_FOOD_BATCHES].find_one({"_id": __import__("bson").ObjectId(batch["id"])})["status"] == STATUS_EXPIRED
        assert db[COLLECTION_OFFERS].find_one({"_id": __import__("bson").ObjectId(offer["id"])})["status"] == OFFER_STATUS_EXPIRED


def test_recipient_profile_update_and_matching_reacts(client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local")
    aasha_token = _login(client, "ngo.01.aasha@demo.annyojak.local")

    # Reject invalid updates
    assert client.patch("/api/recipients/me/profile", json={"capacity_available": 999, "capacity_total": 100}, headers=_headers(aasha_token)).status_code == 400
    assert client.patch("/api/recipients/me/profile", json={"operating_hours": {"open": "25:00", "close": "20:00"}}, headers=_headers(aasha_token)).status_code == 400
    assert client.patch("/api/recipients/me/profile", json={"capacity_available": 10}, headers=_headers(donor_token)).status_code == 403

    batch = _create_meal_batch(client, donor_token, qty=100)
    before = client.post(f"/api/batches/{batch['id']}/matches", headers=_headers(donor_token)).get_json()
    assert any("Aasha" in m["organization_name"] for m in before["matches"])

    # Aasha reduces available capacity to 20 -> must drop out of matches immediately!
    upd = client.patch(
        "/api/recipients/me/profile",
        json={"capacity_available": 20, "collection_available": True},
        headers=_headers(aasha_token),
    )
    assert upd.status_code == 200
    assert upd.get_json()["recipient"]["recipient_profile"]["capacity_available"] == 20

    after = client.post(f"/api/batches/{batch['id']}/matches", headers=_headers(donor_token)).get_json()
    assert not any("Aasha" in m["organization_name"] for m in after["matches"])
