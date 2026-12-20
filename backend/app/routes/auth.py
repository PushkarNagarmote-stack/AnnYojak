from __future__ import annotations

import math
import re
import threading
from typing import Any

from flask import Blueprint, current_app, g, jsonify, request
from pymongo.errors import DuplicateKeyError, PyMongoError

from app.db import get_db
from app.models.constants import (
    COLLECTION_RECIPIENT_PROFILES,
    COLLECTION_USERS,
    ROLE_ADMIN,
    ROLE_DONOR,
    ROLE_RECIPIENT,
    UNIT_MEALS,
    VALID_ROLES,
    VALID_UNITS,
)
from app.utils.auth import create_access_token, hash_password, require_auth, verify_password
from app.utils.serialization import serialize_recipient_profile, serialize_user
from app.utils.time_utils import utc_now

auth_bp = Blueprint("auth", __name__)

SELF_REGISTER_ROLES = (ROLE_DONOR, ROLE_RECIPIENT)
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_HHMM_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")
_AUTO_SEED_LOCK = threading.Lock()


def _maybe_auto_seed_demo_data(db: Any) -> bool:
    """Populate demo data once if DEMO_MODE is on and zero demo users exist."""
    if not current_app.config.get("DEMO_MODE", False):
        return False
    if not current_app.config.get("DEMO_AUTO_SEED", True):
        return False
    if db[COLLECTION_USERS].count_documents({"is_demo": True}, limit=1) > 0:
        return False

    with _AUTO_SEED_LOCK:
        # Re-check under lock so concurrent clicks don't seed twice.
        if db[COLLECTION_USERS].count_documents({"is_demo": True}, limit=1) > 0:
            return True
        from seed.seed_data import seed_database

        seed_database(
            db,
            demo_mode=True,
            reset_demo=False,
            demo_24h=bool(current_app.config.get("DEMO_SEED_24H", False)),
        )
        return True


def _is_finite_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(float(value))


def _build_user_payload(user_doc: dict) -> dict:
    payload = serialize_user(user_doc, include_private=True)
    if user_doc.get("role") == ROLE_RECIPIENT:
        db = get_db()
        profile = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": user_doc["_id"]})
        payload["recipient_profile"] = serialize_recipient_profile(profile) if profile else None
    return payload


def _validate_registration(body: Any) -> tuple[dict[str, Any] | None, dict[str, Any] | None, dict[str, str], int]:
    """Validate self-registration payload. Returns (user_fields, profile_fields, errors, status_code)."""
    if not isinstance(body, dict):
        return None, None, {"payload": "Request body must be a JSON object."}, 400

    role = str(body.get("role") or "").strip().upper()
    if role == ROLE_ADMIN:
        return (
            None,
            None,
            {"role": "Administrator accounts cannot be self-registered."},
            403,
        )

    errors: dict[str, str] = {}
    if role not in SELF_REGISTER_ROLES:
        errors["role"] = f"Role must be one of: {', '.join(SELF_REGISTER_ROLES)}."

    name = str(body.get("name") or "").strip()
    if not name:
        errors["name"] = "Full name is required."
    elif len(name) > 100:
        errors["name"] = "Full name must be 100 characters or fewer."

    org_name = str(body.get("organization_name") or "").strip()
    if not org_name:
        errors["organization_name"] = "Organization name is required."
    elif len(org_name) > 140:
        errors["organization_name"] = "Organization name must be 140 characters or fewer."

    email = str(body.get("email") or "").strip().lower()
    if not email or not _EMAIL_RE.match(email) or len(email) > 254:
        errors["email"] = "Enter a valid email address."

    password = str(body.get("password") or "")
    if len(password) < 8:
        errors["password"] = "Password must be at least 8 characters long."
    elif len(password) > 128:
        errors["password"] = "Password must be 128 characters or fewer."

    phone_raw = body.get("phone")
    phone = str(phone_raw).strip() if phone_raw is not None else ""
    if len(phone) > 30:
        errors["phone"] = "Phone number must be 30 characters or fewer."

    loc = body.get("location")
    location_clean: dict[str, Any] | None = None
    if not isinstance(loc, dict):
        errors["location"] = "Location must include address_label, lat, and lng."
    else:
        address_label = str(loc.get("address_label") or "").strip()
        lat = loc.get("lat")
        lng = loc.get("lng")
        if not address_label:
            errors["location.address_label"] = "Address label is required."
        elif len(address_label) > 200:
            errors["location.address_label"] = "Address label must be 200 characters or fewer."
        if not _is_finite_number(lat) or not (-90.0 <= float(lat) <= 90.0):
            errors["location.lat"] = "Latitude must be a valid number between -90 and 90."
        if not _is_finite_number(lng) or not (-180.0 <= float(lng) <= 180.0):
            errors["location.lng"] = "Longitude must be a valid number between -180 and 180."
        if not any(k.startswith("location") for k in errors):
            location_clean = {
                "address_label": address_label,
                "lat": round(float(lat), 6),
                "lng": round(float(lng), 6),
            }

    profile_clean: dict[str, Any] | None = None
    if role == ROLE_RECIPIENT:
        cap_total_raw = body.get("capacity_total")
        cap_total: int | float | None = None
        if not _is_finite_number(cap_total_raw) or not (0 < float(cap_total_raw) <= 100000):
            errors["capacity_total"] = "Total capacity must be a positive number (up to 100,000)."
        else:
            ct = float(cap_total_raw)
            cap_total = int(ct) if ct.is_integer() else round(ct, 2)

        cap_avail_raw = body.get("capacity_available")
        cap_avail: int | float | None = cap_total
        if cap_avail_raw is not None and str(cap_avail_raw).strip() != "":
            if not _is_finite_number(cap_avail_raw) or float(cap_avail_raw) < 0:
                errors["capacity_available"] = "Available capacity must be zero or greater."
            else:
                ca = float(cap_avail_raw)
                cap_avail = int(ca) if ca.is_integer() else round(ca, 2)

        if cap_total is not None and cap_avail is not None and cap_avail > cap_total:
            errors["capacity_available"] = "Available capacity cannot exceed total capacity."

        cap_unit = str(body.get("capacity_unit") or UNIT_MEALS).strip().lower()
        if cap_unit not in VALID_UNITS:
            errors["capacity_unit"] = f"Capacity unit must be one of: {', '.join(VALID_UNITS)}."

        max_dist_raw = body.get("max_collection_distance_km", 10.0)
        max_dist = 10.0
        if not _is_finite_number(max_dist_raw) or not (0.5 <= float(max_dist_raw) <= 100.0):
            errors["max_collection_distance_km"] = "Max collection distance must be between 0.5 and 100 km."
        else:
            max_dist = round(float(max_dist_raw), 1)

        col_avail_raw = body.get("collection_available", True)
        if not isinstance(col_avail_raw, bool):
            errors["collection_available"] = "collection_available must be true or false."
            col_avail = True
        else:
            col_avail = col_avail_raw

        raw_oh = body.get("operating_hours")
        if raw_oh is None:
            oh_clean = {
                "open": "08:00",
                "close": "21:00",
                "timezone": "Asia/Kolkata",
                "days": [0, 1, 2, 3, 4, 5, 6],
            }
        elif not isinstance(raw_oh, dict):
            errors["operating_hours"] = "operating_hours must be an object."
            oh_clean = {}
        else:
            op_open = str(raw_oh.get("open") or "").strip()
            op_close = str(raw_oh.get("close") or "").strip()
            op_tz = str(raw_oh.get("timezone") or "Asia/Kolkata").strip() or "Asia/Kolkata"
            op_days = raw_oh.get("days", [0, 1, 2, 3, 4, 5, 6])
            if not _HHMM_RE.match(op_open) or not _HHMM_RE.match(op_close):
                errors["operating_hours"] = "Operating hours must use HH:MM (24-hour) format."
                oh_clean = {}
            elif not isinstance(op_days, list) or not all(
                isinstance(d, int) and not isinstance(d, bool) and 0 <= d <= 6 for d in op_days
            ):
                errors["operating_hours"] = "Operating days must be integers from 0 (Mon) to 6 (Sun)."
                oh_clean = {}
            else:
                oh_clean = {"open": op_open, "close": op_close, "timezone": op_tz, "days": op_days}

        raw_cw = body.get("collection_window")
        if raw_cw is None:
            cw_clean = {
                "start": oh_clean.get("open", "08:00"),
                "end": oh_clean.get("close", "21:00"),
            }
        elif not isinstance(raw_cw, dict):
            errors["collection_window"] = "collection_window must be an object."
            cw_clean = {}
        else:
            cw_start = str(raw_cw.get("start") or "").strip()
            cw_end = str(raw_cw.get("end") or "").strip()
            if not _HHMM_RE.match(cw_start) or not _HHMM_RE.match(cw_end):
                errors["collection_window"] = "Collection window must use HH:MM (24-hour) format."
                cw_clean = {}
            else:
                cw_clean = {"start": cw_start, "end": cw_end}

        notes = str(body.get("notes") or "").strip()
        if len(notes) > 400:
            errors["notes"] = "Notes must be 400 characters or fewer."

        if not errors:
            profile_clean = {
                "capacity_total": cap_total,
                "capacity_available": cap_avail,
                "capacity_unit": cap_unit,
                "operating_hours": oh_clean,
                "collection_available": col_avail,
                "collection_window": cw_clean,
                "max_collection_distance_km": max_dist,
                "notes": notes or None,
            }

    if errors:
        return None, None, errors, 400

    user_clean = {
        "role": role,
        "name": name,
        "organization_name": org_name,
        "email": email,
        "password": password,
        "phone": phone or None,
        "location": location_clean,
    }
    return user_clean, profile_clean, {}, 200


@auth_bp.post("/auth/register")
def register():
    body = request.get_json(silent=True)
    user_clean, profile_clean, errors, err_status = _validate_registration(body)
    if errors or user_clean is None:
        return (
            jsonify(
                {
                    "error": "Forbidden" if err_status == 403 else "Validation error",
                    "message": next(iter(errors.values()))
                    if errors
                    else "Please correct the highlighted registration fields.",
                    "fields": errors,
                }
            ),
            err_status,
        )

    db = get_db()
    if db[COLLECTION_USERS].find_one({"email": user_clean["email"]}, {"_id": 1}) is not None:
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": "An account with this email address already exists.",
                    "fields": {"email": "This email address is already registered."},
                }
            ),
            409,
        )

    now = utc_now()
    user_doc: dict[str, Any] = {
        "role": user_clean["role"],
        "name": user_clean["name"],
        "organization_name": user_clean["organization_name"],
        "email": user_clean["email"],
        "password_hash": hash_password(user_clean["password"]),
        "phone": user_clean["phone"],
        "location": user_clean["location"],
        "is_active": True,
        "is_demo": False,
        "created_at": now,
        "updated_at": now,
    }

    try:
        insert_res = db[COLLECTION_USERS].insert_one(user_doc)
    except DuplicateKeyError:
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": "An account with this email address already exists.",
                    "fields": {"email": "This email address is already registered."},
                }
            ),
            409,
        )

    user_doc["_id"] = insert_res.inserted_id

    if user_clean["role"] == ROLE_RECIPIENT and profile_clean is not None:
        try:
            db[COLLECTION_RECIPIENT_PROFILES].insert_one(
                {
                    **profile_clean,
                    "user_id": user_doc["_id"],
                    "updated_at": now,
                }
            )
        except Exception:
            db[COLLECTION_USERS].delete_one({"_id": user_doc["_id"]})
            return (
                jsonify(
                    {
                        "error": "Internal server error",
                        "message": "Could not initialize recipient profile. Please try again.",
                    }
                ),
                500,
            )

    try:
        token = create_access_token(user_doc)
    except RuntimeError:
        return (
            jsonify(
                {
                    "error": "Configuration error",
                    "message": "Authentication service is not configured.",
                }
            ),
            500,
        )

    return (
        jsonify(
            {
                "access_token": token,
                "token_type": "Bearer",
                "user": _build_user_payload(user_doc),
            }
        ),
        201,
    )


@auth_bp.post("/auth/login")
def login():
    body = request.get_json(silent=True) or {}
    email = str(body.get("email") or "").strip().lower()
    password = str(body.get("password") or "")

    if not email or "@" not in email or not password:
        return (
            jsonify({"error": "Validation error", "message": "Valid email and password are required."}),
            400,
        )

    db = get_db()
    user_doc = db[COLLECTION_USERS].find_one({"email": email})
    if user_doc is None or not verify_password(user_doc.get("password_hash", ""), password):
        return jsonify({"error": "Unauthorized", "message": "Invalid email or password."}), 401

    if not user_doc.get("is_active", False):
        return jsonify({"error": "Forbidden", "message": "This account is currently inactive."}), 403

    try:
        token = create_access_token(user_doc)
    except RuntimeError:
        return (
            jsonify(
                {
                    "error": "Configuration error",
                    "message": "Authentication service is not configured.",
                }
            ),
            500,
        )

    return jsonify({"access_token": token, "token_type": "Bearer", "user": _build_user_payload(user_doc)}), 200


@auth_bp.post("/auth/demo-login")
def demo_login():
    """Dev/hackathon-only demo session issuance. Never active when DEMO_MODE=false."""
    if not current_app.config.get("DEMO_MODE", False):
        return jsonify({"error": "Forbidden", "message": "Demo login is disabled."}), 403

    body = request.get_json(silent=True) or {}
    role = str(body.get("role") or "").strip().upper()
    if role not in VALID_ROLES:
        return (
            jsonify({"error": "Validation error", "message": f"Role must be one of: {', '.join(VALID_ROLES)}."}),
            400,
        )

    db = get_db()
    user_doc = db[COLLECTION_USERS].find_one(
        {"role": role, "is_demo": True, "is_active": True},
        sort=[("email", 1)],
    )
    if user_doc is None:
        try:
            seeded = _maybe_auto_seed_demo_data(db)
        except (PyMongoError, RuntimeError):
            return (
                jsonify(
                    {
                        "error": "Internal server error",
                        "message": "Could not initialize demo dataset automatically.",
                    }
                ),
                500,
            )
        if seeded:
            user_doc = db[COLLECTION_USERS].find_one(
                {"role": role, "is_demo": True, "is_active": True},
                sort=[("email", 1)],
            )

    if user_doc is None:
        return (
            jsonify(
                {
                    "error": "Not found",
                    "message": f"No active seeded demo account found for role {role}. Run the seed script first.",
                }
            ),
            404,
        )

    try:
        token = create_access_token(user_doc)
    except RuntimeError:
        return (
            jsonify(
                {
                    "error": "Configuration error",
                    "message": "Authentication service is not configured.",
                }
            ),
            500,
        )

    return jsonify({"access_token": token, "token_type": "Bearer", "user": _build_user_payload(user_doc)}), 200


@auth_bp.get("/me")
@require_auth
def get_me():
    return jsonify({"user": _build_user_payload(g.current_user)}), 200
