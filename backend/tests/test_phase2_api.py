from __future__ import annotations

import pytest

from app import create_app
from app.config import Config
from app.models.constants import (
    COLLECTION_FOOD_BATCHES,
    COLLECTION_OFFERS,
    COLLECTION_RECIPIENT_PROFILES,
    COLLECTION_RESCUE_EVENTS,
    COLLECTION_USERS,
    ROLE_ADMIN,
    ROLE_DONOR,
    ROLE_RECIPIENT,
)
from seed.seed_data import LOCAL_DEV_FALLBACK_PASSWORD, seed_database

TEST_DB_NAME = "annyojak_test_phase2"


class Phase2TestConfig(Config):
    TESTING = True
    DEBUG = False
    MONGO_DB_NAME = TEST_DB_NAME
    JWT_SECRET_KEY = "test-only-jwt-secret-key-not-for-prod"
    DEMO_MODE = True


class DemoDisabledConfig(Phase2TestConfig):
    DEMO_MODE = False


class MissingSecretConfig(Phase2TestConfig):
    JWT_SECRET_KEY = ""


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def app():
    application = create_app(Phase2TestConfig)
    with application.app_context():
        db = application.extensions["mongo_db"]
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)
        seed_database(db, demo_mode=True, reset_demo=False)
    yield application
    with application.app_context():
        application.extensions["mongo_client"].drop_database(TEST_DB_NAME)


@pytest.fixture()
def client(app):
    return app.test_client()


def _login(client, email: str, password: str = LOCAL_DEV_FALLBACK_PASSWORD):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_seed_is_idempotent_and_reset_preserves_non_demo(app):
    with app.app_context():
        db = app.extensions["mongo_db"]
        first = seed_database(db, demo_mode=True)
        second = seed_database(db, demo_mode=True)
        assert first == second == {
            "users": 14,
            "recipient_profiles": 10,
            "food_batches": 7,
            "offers": 2,
            "rescue_events": 10,
        }

        db[COLLECTION_USERS].insert_one(
            {
                "role": ROLE_DONOR,
                "name": "Real User",
                "organization_name": "Real Cafe",
                "email": "real.cafe@example.org",
                "password_hash": "placeholder",
                "is_active": True,
                "is_demo": False,
            }
        )
        seed_database(db, demo_mode=True, reset_demo=True)
        assert db[COLLECTION_USERS].count_documents({"email": "real.cafe@example.org"}) == 1
        assert db[COLLECTION_USERS].count_documents({"is_demo": True}) == 14
        assert db[COLLECTION_RECIPIENT_PROFILES].count_documents({}) == 10
        assert db[COLLECTION_FOOD_BATCHES].count_documents({}) == 7
        assert db[COLLECTION_OFFERS].count_documents({}) == 2
        assert db[COLLECTION_RESCUE_EVENTS].count_documents({}) == 10


def test_login_valid_invalid_and_inactive(client):
    ok_resp = _login(client, "  DONOR.1.SPICE@demo.annyojak.local ")
    assert ok_resp.status_code == 200
    body = ok_resp.get_json()
    assert body["token_type"] == "Bearer"
    assert body["access_token"]
    assert "password_hash" not in body["user"]
    assert body["user"]["role"] == ROLE_DONOR

    bad_pw = _login(client, "donor.1.spice@demo.annyojak.local", "wrong-password")
    unknown = _login(client, "nobody@demo.annyojak.local", "wrong-password")
    assert bad_pw.status_code == 401
    assert unknown.status_code == 401
    assert bad_pw.get_json()["message"] == unknown.get_json()["message"]

    inactive = _login(client, "ngo.10.pragati@demo.annyojak.local")
    assert inactive.status_code == 403

    missing = client.post("/api/auth/login", json={"email": "", "password": ""})
    assert missing.status_code == 400


def test_demo_login_respects_demo_mode_flag(app, client):
    resp = client.post("/api/auth/demo-login", json={"role": ROLE_RECIPIENT})
    assert resp.status_code == 200
    assert resp.get_json()["user"]["role"] == ROLE_RECIPIENT
    assert resp.get_json()["user"]["recipient_profile"] is not None

    bad_role = client.post("/api/auth/demo-login", json={"role": "SUPERUSER"})
    assert bad_role.status_code == 400

    disabled_app = create_app(DemoDisabledConfig)
    disabled_client = disabled_app.test_client()
    blocked = disabled_client.post("/api/auth/demo-login", json={"role": ROLE_DONOR})
    assert blocked.status_code == 403


def test_missing_jwt_secret_fails_closed():
    no_secret_app = create_app(MissingSecretConfig)
    with no_secret_app.app_context():
        db = no_secret_app.extensions["mongo_db"]
        seed_database(db, demo_mode=True)
    client = no_secret_app.test_client()
    resp = _login(client, "admin@demo.annyojak.local")
    assert resp.status_code == 500


def test_me_requires_valid_token(client):
    assert client.get("/api/me").status_code == 401
    assert client.get("/api/me", headers=_auth_header("not-a-jwt")).status_code == 401

    token = _login(client, "ngo.01.aasha@demo.annyojak.local").get_json()["access_token"]
    me = client.get("/api/me", headers=_auth_header(token))
    assert me.status_code == 200
    user = me.get_json()["user"]
    assert user["email"] == "ngo.01.aasha@demo.annyojak.local"
    assert user["recipient_profile"]["capacity_unit"] == "meals"
    assert "password_hash" not in user


def test_recipients_privacy_and_filters(client):
    donor_token = _login(client, "donor.1.spice@demo.annyojak.local").get_json()["access_token"]
    admin_token = _login(client, "admin@demo.annyojak.local").get_json()["access_token"]

    donor_view = client.get("/api/recipients", headers=_auth_header(donor_token))
    assert donor_view.status_code == 200
    donor_list = donor_view.get_json()["recipients"]
    assert len(donor_list) == 9
    for rec in donor_list:
        assert "email" not in rec
        assert "phone" not in rec
        assert "password_hash" not in rec
        assert rec["is_active"] is True

    kg_only = client.get("/api/recipients?unit=kg", headers=_auth_header(donor_token)).get_json()
    assert kg_only["count"] == 2
    assert all(r["recipient_profile"]["capacity_unit"] == "kg" for r in kg_only["recipients"])

    admin_view = client.get("/api/recipients", headers=_auth_header(admin_token)).get_json()
    assert admin_view["count"] == 10
    inactive_rec = next(r for r in admin_view["recipients"] if not r["is_active"])
    assert "email" in inactive_rec
    assert "phone" in inactive_rec
    assert "password_hash" not in inactive_rec

    assert client.get("/api/recipients/bad-id", headers=_auth_header(donor_token)).status_code == 400
    assert (
        client.get(f"/api/recipients/{inactive_rec['id']}", headers=_auth_header(donor_token)).status_code
        == 404
    )
    assert (
        client.get(f"/api/recipients/{inactive_rec['id']}", headers=_auth_header(admin_token)).status_code
        == 200
    )


def test_batches_and_timeline_role_scoping(app, client):
    assert client.get("/api/batches").status_code == 401

    spice_token = _login(client, "donor.1.spice@demo.annyojak.local").get_json()["access_token"]
    ankur_token = _login(client, "ngo.07.ankur@demo.annyojak.local").get_json()["access_token"]
    admin_token = _login(client, "admin@demo.annyojak.local").get_json()["access_token"]

    spice_batches = client.get("/api/batches", headers=_auth_header(spice_token)).get_json()
    assert spice_batches["count"] == 4
    assert all("Spice Courtyard" in b["donor_organization_name"] for b in spice_batches["batches"])

    admin_batches = client.get("/api/batches", headers=_auth_header(admin_token)).get_json()
    assert admin_batches["count"] == 7

    available_only = client.get(
        "/api/batches?status=AVAILABLE&unit=meals", headers=_auth_header(admin_token)
    ).get_json()
    assert available_only["count"] == 2

    ankur_batches = client.get("/api/batches", headers=_auth_header(ankur_token)).get_json()
    ankur_names = {b["food_name"] for b in ankur_batches["batches"]}
    assert "Packed Sandwich & Roll Sets" in ankur_names
    assert "Cooked Veg Biryani Trays" in ankur_names
    assert "Evening Khichdi Prep" not in ankur_names

    with app.app_context():
        db = app.extensions["mongo_db"]
        produce_id = str(
            db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-fresh-produce-40kg"})["_id"]
        )
        draft_id = str(
            db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": "demo-draft-khichdi-50"})["_id"]
        )

    assert client.get(f"/api/batches/{produce_id}", headers=_auth_header(spice_token)).status_code == 403
    assert client.get(f"/api/batches/{draft_id}", headers=_auth_header(ankur_token)).status_code == 403
    assert client.get(f"/api/batches/{draft_id}/timeline", headers=_auth_header(ankur_token)).status_code == 403

    timeline = client.get(
        f"/api/batches/{produce_id}/timeline", headers=_auth_header(admin_token)
    ).get_json()
    event_types = [e["event_type"] for e in timeline["events"]]
    assert event_types == [
        "BATCH_AVAILABLE",
        "OFFER_CREATED",
        "OFFER_ACCEPTED",
        "BATCH_COLLECTED",
        "BATCH_DELIVERED",
    ]
    assert all(e["actor_organization_name"] for e in timeline["events"])
    assert client.get("/api/batches/not-an-id", headers=_auth_header(admin_token)).status_code == 400


def test_demo_login_auto_seeds_empty_db_and_respects_deactivation():
    empty_db_name = "annyojak_test_phase2_autoseed"

    class AutoSeedConfig(Phase2TestConfig):
        MONGO_DB_NAME = empty_db_name
        DEMO_MODE = True
        DEMO_AUTO_SEED = True

    auto_app = create_app(AutoSeedConfig)
    try:
        with auto_app.app_context():
            auto_app.extensions["mongo_client"].drop_database(empty_db_name)
        auto_client = auto_app.test_client()

        for role in (ROLE_DONOR, ROLE_RECIPIENT, ROLE_ADMIN):
            resp = auto_client.post("/api/auth/demo-login", json={"role": role})
            assert resp.status_code == 200
            body = resp.get_json()
            assert body["access_token"]
            assert body["user"]["role"] == role
            assert body["user"]["is_demo"] is True

        with auto_app.app_context():
            db = auto_app.extensions["mongo_db"]
            assert db[COLLECTION_USERS].count_documents({"is_demo": True}) == 14
            assert db[COLLECTION_RECIPIENT_PROFILES].count_documents({}) == 10
            assert db[COLLECTION_FOOD_BATCHES].count_documents({"is_demo": True}) == 7
            # Deactivating the sole demo admin must NOT trigger re-seeding.
            db[COLLECTION_USERS].update_one(
                {"role": ROLE_ADMIN, "is_demo": True}, {"$set": {"is_active": False}}
            )

        deactivated_resp = auto_client.post("/api/auth/demo-login", json={"role": ROLE_ADMIN})
        assert deactivated_resp.status_code == 404
    finally:
        with auto_app.app_context():
            auto_app.extensions["mongo_client"].drop_database(empty_db_name)


def test_demo_login_does_not_auto_seed_when_disabled():
    no_autoseed_db = "annyojak_test_phase2_noautoseed"

    class NoAutoSeedConfig(Phase2TestConfig):
        MONGO_DB_NAME = no_autoseed_db
        DEMO_MODE = True
        DEMO_AUTO_SEED = False

    no_auto_app = create_app(NoAutoSeedConfig)
    try:
        with no_auto_app.app_context():
            no_auto_app.extensions["mongo_client"].drop_database(no_autoseed_db)
        no_auto_client = no_auto_app.test_client()

        resp = no_auto_client.post("/api/auth/demo-login", json={"role": ROLE_DONOR})
        assert resp.status_code == 404
        with no_auto_app.app_context():
            db = no_auto_app.extensions["mongo_db"]
            assert db[COLLECTION_USERS].count_documents({}) == 0
    finally:
        with no_auto_app.app_context():
            no_auto_app.extensions["mongo_client"].drop_database(no_autoseed_db)
