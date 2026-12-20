from __future__ import annotations

import math
import re

from flask import Blueprint, g, jsonify, request

from app.db import get_db
from app.models.constants import (
    COLLECTION_RECIPIENT_PROFILES,
    COLLECTION_USERS,
    ROLE_ADMIN,
    ROLE_RECIPIENT,
    VALID_UNITS,
)
from app.utils.auth import require_auth, require_roles
from app.utils.serialization import parse_object_id, serialize_recipient_directory_entry
from app.utils.time_utils import utc_now

recipients_bp = Blueprint("recipients", __name__)
_HHMM_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")


def _is_finite_num(val) -> bool:
    return isinstance(val, (int, float)) and not isinstance(val, bool) and math.isfinite(float(val))


@recipients_bp.patch("/recipients/me/profile")
@require_roles(ROLE_RECIPIENT)
def update_my_recipient_profile():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or not payload:
        return jsonify({"error": "Validation error", "message": "Provide fields to update."}), 400

    db = get_db()
    user = g.current_user
    existing = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": user["_id"]})
    if existing is None:
        return jsonify({"error": "Not found", "message": "Recipient profile not found."}), 404

    errors: dict[str, str] = {}
    updates: dict = {}

    cap_total = existing.get("capacity_total", 0)
    cap_avail = existing.get("capacity_available", 0)

    if "capacity_total" in payload:
        val = payload["capacity_total"]
        if not _is_finite_num(val) or float(val) <= 0:
            errors["capacity_total"] = "Total capacity must be a positive number."
        else:
            cap_total = int(val) if float(val).is_integer() else round(float(val), 2)
            updates["capacity_total"] = cap_total

    if "capacity_available" in payload:
        val = payload["capacity_available"]
        if not _is_finite_num(val) or float(val) < 0:
            errors["capacity_available"] = "Available capacity must be zero or greater."
        else:
            cap_avail = int(val) if float(val).is_integer() else round(float(val), 2)
            updates["capacity_available"] = cap_avail

    if "capacity_total" not in errors and "capacity_available" not in errors and cap_avail > cap_total:
        errors["capacity_available"] = "Available capacity cannot exceed total capacity."

    if "capacity_unit" in payload:
        unit = str(payload["capacity_unit"] or "").strip().lower()
        if unit not in VALID_UNITS:
            errors["capacity_unit"] = f"Unit must be one of: {', '.join(VALID_UNITS)}."
        else:
            updates["capacity_unit"] = unit

    if "collection_available" in payload:
        if not isinstance(payload["collection_available"], bool):
            errors["collection_available"] = "collection_available must be true or false."
        else:
            updates["collection_available"] = payload["collection_available"]

    if "max_collection_distance_km" in payload:
        val = payload["max_collection_distance_km"]
        if not _is_finite_num(val) or not (0.5 <= float(val) <= 100.0):
            errors["max_collection_distance_km"] = "Max collection distance must be between 0.5 and 100 km."
        else:
            updates["max_collection_distance_km"] = round(float(val), 1)

    if "operating_hours" in payload:
        oh = payload["operating_hours"]
        if not isinstance(oh, dict):
            errors["operating_hours"] = "operating_hours must be an object."
        else:
            open_str = str(oh.get("open") or "").strip()
            close_str = str(oh.get("close") or "").strip()
            tz = str(oh.get("timezone") or (existing.get("operating_hours") or {}).get("timezone") or "Asia/Kolkata").strip()
            days = oh.get("days", (existing.get("operating_hours") or {}).get("days", [0, 1, 2, 3, 4, 5, 6]))
            if not _HHMM_RE.match(open_str) or not _HHMM_RE.match(close_str):
                errors["operating_hours"] = "Operating hours must use HH:MM (24-hour) format."
            elif not isinstance(days, list) or not all(isinstance(d, int) and not isinstance(d, bool) and 0 <= d <= 6 for d in days):
                errors["operating_hours"] = "Operating days must be integers from 0 (Mon) to 6 (Sun)."
            else:
                updates["operating_hours"] = {"open": open_str, "close": close_str, "timezone": tz, "days": days}

    if "collection_window" in payload:
        cw = payload["collection_window"]
        if not isinstance(cw, dict):
            errors["collection_window"] = "collection_window must be an object."
        else:
            start_str = str(cw.get("start") or "").strip()
            end_str = str(cw.get("end") or "").strip()
            if not _HHMM_RE.match(start_str) or not _HHMM_RE.match(end_str):
                errors["collection_window"] = "Collection window must use HH:MM (24-hour) format."
            else:
                updates["collection_window"] = {"start": start_str, "end": end_str}

    if "notes" in payload:
        notes = str(payload.get("notes") or "").strip()
        if len(notes) > 400:
            errors["notes"] = "Notes must be 400 characters or fewer."
        else:
            updates["notes"] = notes or None

    if errors:
        return (
            jsonify(
                {
                    "error": "Validation error",
                    "message": "Please correct the highlighted profile fields.",
                    "fields": errors,
                }
            ),
            400,
        )

    if not updates:
        return jsonify({"error": "Validation error", "message": "No editable profile fields provided."}), 400

    updates["updated_at"] = utc_now()
    db[COLLECTION_RECIPIENT_PROFILES].update_one({"user_id": user["_id"]}, {"$set": updates})
    updated_profile = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": user["_id"]})
    return (
        jsonify(
            {
                "recipient": serialize_recipient_directory_entry(
                    user,
                    updated_profile,
                    include_private=True,
                )
            }
        ),
        200,
    )


@recipients_bp.get("/recipients")
@require_auth
def list_recipients():
    db = get_db()
    user = g.current_user
    is_admin = user.get("role") == ROLE_ADMIN

    unit_filter = str(request.args.get("unit") or "").strip().lower()
    active_param = request.args.get("is_active")

    user_query: dict = {"role": ROLE_RECIPIENT}
    if not is_admin:
        user_query["is_active"] = True
    elif active_param is not None and active_param != "":
        user_query["is_active"] = active_param.strip().lower() in {"1", "true", "yes"}

    users = list(db[COLLECTION_USERS].find(user_query).sort("organization_name", 1))
    user_ids = [u["_id"] for u in users]

    profile_query: dict = {"user_id": {"$in": user_ids}}
    if unit_filter:
        profile_query["capacity_unit"] = unit_filter

    profiles = list(db[COLLECTION_RECIPIENT_PROFILES].find(profile_query))
    profiles_by_user = {p["user_id"]: p for p in profiles}

    items = []
    for rec_user in users:
        profile = profiles_by_user.get(rec_user["_id"])
        if unit_filter and profile is None:
            continue
        include_private = is_admin or rec_user["_id"] == user["_id"]
        items.append(
            serialize_recipient_directory_entry(rec_user, profile, include_private=include_private)
        )

    return jsonify({"recipients": items, "count": len(items)}), 200


@recipients_bp.get("/recipients/<recipient_id>")
@require_auth
def get_recipient(recipient_id: str):
    rec_oid = parse_object_id(recipient_id)
    if rec_oid is None:
        return jsonify({"error": "Validation error", "message": "Invalid recipient ID format."}), 400

    db = get_db()
    user = g.current_user
    is_admin = user.get("role") == ROLE_ADMIN
    is_self = user["_id"] == rec_oid

    rec_user = db[COLLECTION_USERS].find_one({"_id": rec_oid, "role": ROLE_RECIPIENT})
    if rec_user is None:
        return jsonify({"error": "Not found", "message": "Recipient organization not found."}), 404

    if not rec_user.get("is_active", False) and not (is_admin or is_self):
        return jsonify({"error": "Not found", "message": "Recipient organization not found."}), 404

    profile = db[COLLECTION_RECIPIENT_PROFILES].find_one({"user_id": rec_oid})
    return (
        jsonify(
            {
                "recipient": serialize_recipient_directory_entry(
                    rec_user,
                    profile,
                    include_private=(is_admin or is_self),
                )
            }
        ),
        200,
    )
