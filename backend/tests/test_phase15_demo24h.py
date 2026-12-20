from __future__ import annotations

import os
from datetime import datetime, timezone

from pymongo import MongoClient

from app.models.constants import COLLECTION_FOOD_BATCHES, COLLECTION_RECIPIENT_PROFILES, COLLECTION_USERS
from app.services.matching_service import match_batch_in_db
from seed.seed_data import seed_database


def test_wsgi_exposes_flask_app() -> None:
    import wsgi

    assert wsgi.app is not None
    assert wsgi.app.name == "app"
    client = wsgi.app.test_client()
    # Confirm /api/health route is registered on the WSGI application.
    rules = {rule.rule for rule in wsgi.app.url_map.iter_rules()}
    assert "/api/health" in rules
    assert "/api/auth/register" in rules
    assert "/api/admin/export/<dataset>" in rules
    assert client is not None


def test_demo_24h_opens_active_pickup_ngos_only() -> None:
    uri = os.getenv("MONGO_URI", "mongodb://localhost:27017/annyojak")
    db_name = "annyojak_test_phase15_demo24h"
    client = MongoClient(uri, serverSelectionTimeoutMS=3000)
    try:
        db = client[db_name]
        client.drop_database(db_name)

        seed_database(db, demo_mode=True, reset_demo=True, demo_24h=True)

        # Active pickup-ready NGOs are opened 00:00-23:59 daily.
        aasha = db[COLLECTION_USERS].find_one({"email": "ngo.01.aasha@demo.annyojak.local"})
        aasha_profile = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": aasha["_id"]})
        assert aasha_profile["operating_hours"]["open"] == "00:00"
        assert aasha_profile["operating_hours"]["close"] == "23:59"
        assert aasha_profile["collection_window"] == {"start": "00:00", "end": "23:59"}

        # Pickup-unavailable Disha stays pickup-unavailable and keeps original hours.
        disha = db[COLLECTION_USERS].find_one({"email": "ngo.08.disha@demo.annyojak.local"})
        disha_profile = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": disha["_id"]})
        assert disha_profile["collection_available"] is False
        assert disha_profile["operating_hours"]["close"] == "10:00"

        # Inactive Pragati stays inactive and keeps original hours.
        pragati = db[COLLECTION_USERS].find_one({"email": "ngo.10.pragati@demo.annyojak.local"})
        pragati_profile = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": pragati["_id"]})
        assert pragati["is_active"] is False
        assert pragati_profile["operating_hours"]["close"] == "20:00"

        # Matching at 02:30 IST (21:00 UTC) finds eligible active NGOs while excluding Disha & Pragati.
        biryani = db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-veg-biryani-100"})
        late_night_now = biryani["safe_until"].replace(tzinfo=timezone.utc)
        # Choose a timestamp 2 hours before safe_until where safe_until is valid; force late-night IST hour.
        fake_now = datetime(
            late_night_now.year,
            late_night_now.month,
            late_night_now.day,
            21,
            0,
            tzinfo=timezone.utc,
        )
        # Shift batch window around fake_now in isolated test DB.
        db[COLLECTION_FOOD_BATCHES].update_one(
            {"_id": biryani["_id"]},
            {
                "$set": {
                    "prepared_at": fake_now.replace(hour=19),
                    "safe_until": fake_now.replace(hour=23),
                }
            },
        )
        biryani = db[COLLECTION_FOOD_BATCHES].find_one({"_id": biryani["_id"]})
        _, result, status_code = match_batch_in_db(db, biryani, now=fake_now)
        assert status_code == 200
        assert result is not None
        assert result["eligible_count"] >= 2
        excluded_names = {item["organization_name"] for item in result["excluded"]}
        assert "Disha Daytime Center (Demo)" in excluded_names
        assert "Pragati Senior Care (Demo - Inactive)" in excluded_names
    finally:
        client.drop_database(db_name)
        client.close()
