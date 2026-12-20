from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest

from app import create_app
from app.config import Config
from app.models.constants import (
    COLLECTION_FOOD_BATCHES,
    COLLECTION_RECIPIENT_PROFILES,
    COLLECTION_USERS,
    STATUS_AVAILABLE,
)
from app.services.matching_service import evaluate_recipients_for_batch, match_batch_in_db
from app.utils.geo_utils import extract_valid_coordinates, haversine_km
from app.utils.time_utils import utc_iso
from seed.seed_data import LOCAL_DEV_FALLBACK_PASSWORD, seed_database

TEST_DB_NAME = "annyojak_test_phase5"


class Phase5TestConfig(Config):
    TESTING = True
    DEBUG = False
    MONGO_DB_NAME = TEST_DB_NAME
    JWT_SECRET_KEY = "test-only-phase5-jwt-secret-key-at-least-32-bytes"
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
    application = create_app(Phase5TestConfig)
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)
        seed_database(application.extensions["mongo_db"], demo_mode=True)
    yield application
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)


@pytest.fixture()
def client(app):
    return app.test_client()


def test_haversine_distance_and_coordinate_validation():
    assert haversine_km(18.5284, 73.8412, 18.5284, 73.8412) == 0.0
    # FC Road (18.5284, 73.8412) to Koregaon Park (18.5362, 73.8939) ~5.6 km
    dist = haversine_km(18.5284, 73.8412, 18.5362, 73.8939)
    assert 5.4 <= dist <= 5.8

    assert extract_valid_coordinates({"lat": 18.5, "lng": 73.8}) == (18.5, 73.8)
    assert extract_valid_coordinates({}) is None
    assert extract_valid_coordinates({"lat": None, "lng": 73.8}) is None
    assert extract_valid_coordinates({"lat": True, "lng": 73.8}) is None
    assert extract_valid_coordinates({"lat": 95.0, "lng": 73.8}) is None
    assert extract_valid_coordinates({"lat": 18.5, "lng": -181.0}) is None


def test_matching_filters_all_ineligible_reasons_and_missing_coords():
    # 12:00 UTC == 17:30 IST (Mon-Sat open for most Pune NGOs)
    now = datetime(2026, 12, 21, 12, 0, 0, tzinfo=timezone.utc)
    batch = {
        "quantity": 50,
        "unit": "meals",
        "remaining_minutes": 35.0,  # Short window to test collection infeasibility
        "pickup_location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
    }

    def _cand(idx, active=True, lat=18.53, lng=73.845, unit="meals", cap=100, col_avail=True, max_d=10.0, op_open="08:00", op_close="22:00", col_start="08:00", col_end="21:30", days=None):
        user = {
            "_id": f"u{idx}",
            "organization_name": f"NGO {idx}",
            "is_active": active,
            "location": {"address_label": f"Area {idx}", "lat": lat, "lng": lng},
        }
        profile = {
            "capacity_total": cap,
            "capacity_available": cap,
            "capacity_unit": unit,
            "collection_available": col_avail,
            "max_collection_distance_km": max_d,
            "operating_hours": {"open": op_open, "close": op_close, "timezone": "Asia/Kolkata", "days": days if days is not None else [0, 1, 2, 3, 4, 5, 6]},
            "collection_window": {"start": col_start, "end": col_end},
        }
        return user, profile

    candidates = [
        _cand(1),  # Eligible (~0.4 km -> ~21.3 min <= 35 min)
        _cand(2, active=False),
        _cand(3, lat=None, lng=None),  # Missing coordinates — MUST NOT be treated as 0 km
        _cand(4, unit="kg"),
        _cand(5, cap=30),
        _cand(6, col_avail=False),
        _cand(7, op_open="06:00", op_close="10:00", col_start="06:00", col_end="09:30"),
        _cand(8, lat=18.6298, lng=73.7997, max_d=4.0),  # ~12 km > 4 km AND infeasible in 35m
        _cand(9, lat=18.58, lng=73.92, max_d=20.0),  # ~10 km -> ~50 min > 35 min (infeasible!)
    ]

    result = evaluate_recipients_for_batch(batch, candidates, now=now, avg_speed_kmh=20, handling_buffer_minutes=20)
    assert result["evaluated_count"] == 9
    assert result["eligible_count"] == 1
    assert len(result["matches"]) == 1
    assert result["matches"][0]["organization_name"] == "NGO 1"

    excluded_map = {e["organization_name"]: " ".join(e["reasons"]).lower() for e in result["excluded"]}
    assert "inactive" in excluded_map["NGO 2"]
    assert "coordinates are missing" in excluded_map["NGO 3"]
    assert "distance_km" not in next(e for e in result["excluded"] if e["organization_name"] == "NGO 3")
    assert "unit mismatch" in excluded_map["NGO 4"]
    assert "insufficient capacity" in excluded_map["NGO 5"]
    assert "unavailable" in excluded_map["NGO 6"]
    assert "outside operating hours" in excluded_map["NGO 7"]
    assert "too far" in excluded_map["NGO 8"]
    assert "infeasible" in excluded_map["NGO 9"]


def test_top_three_cap_fewer_than_three_and_zero_matches(app):
    # 13:00 UTC == 18:30 IST (Monday) — Aasha, Seva, Sahyadri, Karuna all open for meals!
    monday_evening_utc = datetime(2026, 12, 21, 13, 0, 0, tzinfo=timezone.utc)

    with app.app_context():
        db = app.extensions["mongo_db"]
        # Seed a 40-meal batch (fits all 4 active open meal NGOs -> caps at top 3)
        batch_40 = {
            "quantity": 40,
            "unit": "meals",
            "category": "cooked_meals",
            "storage_condition": "hot_held",
            "status": STATUS_AVAILABLE,
            "safe_until": monday_evening_utc + timedelta(hours=3),
            "pickup_location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
        }
        _, res_40, code = match_batch_in_db(db, batch_40, now=monday_evening_utc)
        assert code == 200
        assert res_40["eligible_count"] == 4
        assert len(res_40["matches"]) == 3
        scores = [m["match_score"] for m in res_40["matches"]]
        assert scores == sorted(scores, reverse=True)
        assert [m["rank"] for m in res_40["matches"]] == [1, 2, 3]

        # Packs batch -> only 1 eligible NGO (Ankur) — never fabricate 2nd or 3rd!
        batch_packs = {
            **batch_40,
            "quantity": 80,
            "unit": "packs",
            "category": "bakery",
            "storage_condition": "chilled",
        }
        _, res_packs, code = match_batch_in_db(db, batch_packs, now=monday_evening_utc)
        assert code == 200
        assert res_packs["eligible_count"] == 1
        assert len(res_packs["matches"]) == 1
        assert "Ankur" in res_packs["matches"][0]["organization_name"]

        # Kg batch at 10:00 UTC (15:30 IST) -> both Nirmaan & Hope open -> exactly 2 matches!
        monday_afternoon_utc = datetime(2026, 12, 21, 10, 0, 0, tzinfo=timezone.utc)
        batch_kg = {
            **batch_40,
            "quantity": 25,
            "unit": "kg",
            "category": "bakery",
            "storage_condition": "ambient",
            "safe_until": monday_afternoon_utc + timedelta(hours=10),
        }
        _, res_kg, code = match_batch_in_db(db, batch_kg, now=monday_afternoon_utc)
        assert code == 200
        assert res_kg["eligible_count"] == 2
        assert len(res_kg["matches"]) == 2

        # Massive quantity exceeding every recipient -> 0 matches cleanly
        batch_huge = {**batch_40, "quantity": 5000}
        _, res_huge, code = match_batch_in_db(db, batch_huge, now=monday_evening_utc)
        assert code == 200
        assert res_huge["eligible_count"] == 0
        assert res_huge["matches"] == []


def test_matching_endpoint_auth_expiry_draft_privacy_and_dynamic_rerank(app, client):
    spice_token = _login(client, "donor.1.spice@demo.annyojak.local")
    sunrise_token = _login(client, "donor.2.sunrise@demo.annyojak.local")
    ngo_token = _login(client, "ngo.01.aasha@demo.annyojak.local")

    with app.app_context():
        db = app.extensions["mongo_db"]
        biryani_id = str(db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-veg-biryani-100"})["_id"])
        expired_id = str(db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-expired-curry-45"})["_id"])
        draft_id = str(db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-draft-khichdi-50"})["_id"])

    assert client.post(f"/api/batches/{biryani_id}/matches").status_code == 401
    assert client.post(f"/api/batches/{biryani_id}/matches", headers=_headers(ngo_token)).status_code == 403
    assert client.post(f"/api/batches/{biryani_id}/matches", headers=_headers(sunrise_token)).status_code == 403
    assert client.post("/api/batches/invalid-id/matches", headers=_headers(spice_token)).status_code == 400
    assert client.post(f"/api/batches/{expired_id}/matches", headers=_headers(spice_token)).status_code == 409
    assert client.post(f"/api/batches/{draft_id}/matches", headers=_headers(spice_token)).status_code == 409

    resp = client.post(f"/api/batches/{biryani_id}/matches", headers=_headers(spice_token))
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["evaluated_count"] == 10
    assert len(data["matches"]) <= 3
    assert data["weights"] == {"distance": 0.35, "capacity": 0.3, "time": 0.25, "availability": 0.1}
    assert "planning_assumptions" in data

    # Verify zero private fields exposed
    for m in data["matches"]:
        assert "email" not in m
        assert "phone" not in m
        assert "password_hash" not in m
        assert set(m["score_breakdown"].keys()) == {"distance", "capacity", "time", "availability"}
        assert len(m["reasons"]) >= 3

    # Ensure a newly created batch whose capacity changes recalculates match scores
    now = datetime.now(timezone.utc)
    with app.app_context():
        db = app.extensions["mongo_db"]
        # Force all meal NGOs open 24h in temp test DB to isolate deterministic reranking
        db[COLLECTION_RECIPIENT_PROFILES].update_many(
            {"capacity_unit": "meals"},
            {"$set": {"operating_hours": {"open": "00:00", "close": "00:00", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]}, "collection_window": {"start": "00:00", "end": "00:00"}}},
        )
        # Ensure we didn't touch inactive user
        assert db[COLLECTION_USERS].find_one({"email": "ngo.10.pragati@demo.annyojak.local"})["is_active"] is False

    created = client.post(
        "/api/batches",
        json={
            "food_name": "Rerank Test Meals",
            "category": "cooked_meals",
            "quantity": 100,
            "unit": "meals",
            "prepared_at": utc_iso(now - timedelta(minutes=30)),
            "safe_until": utc_iso(now + timedelta(hours=3)),
            "storage_condition": "hot_held",
            "pickup_location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
            "status": "AVAILABLE",
        },
        headers=_headers(spice_token),
    ).get_json()["batch"]

    m_100 = client.post(f"/api/batches/{created['id']}/matches", headers=_headers(spice_token)).get_json()
    assert m_100["eligible_count"] == 2  # Aasha (150) & Sahyadri (300); Seva (80) & Karuna (40) excluded

    # Drop quantity to 60 -> Seva (80) becomes eligible -> 3 matches!
    client.patch(f"/api/batches/{created['id']}", json={"quantity": 60}, headers=_headers(spice_token))
    m_60 = client.post(f"/api/batches/{created['id']}/matches", headers=_headers(spice_token)).get_json()
    assert m_60["eligible_count"] == 3
    assert len(m_60["matches"]) == 3
