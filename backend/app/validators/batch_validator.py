from __future__ import annotations

import math
from datetime import datetime, timezone
from typing import Any

from app.models.constants import (
    STATUS_AVAILABLE,
    STATUS_CANCELLED,
    STATUS_DECLINED,
    STATUS_DRAFT,
    VALID_CATEGORIES,
    VALID_STORAGE_CONDITIONS,
    VALID_UNITS,
)
from app.utils.time_utils import utc_now

EDITABLE_BATCH_STATUSES = {STATUS_DRAFT, STATUS_AVAILABLE, STATUS_DECLINED}
CREATABLE_BATCH_STATUSES = {STATUS_DRAFT, STATUS_AVAILABLE}
ALLOWED_DONOR_TRANSITIONS = {
    STATUS_DRAFT: {STATUS_DRAFT, STATUS_AVAILABLE, STATUS_CANCELLED},
    STATUS_AVAILABLE: {STATUS_AVAILABLE, STATUS_DRAFT, STATUS_CANCELLED},
    STATUS_DECLINED: {STATUS_DECLINED, STATUS_AVAILABLE, STATUS_CANCELLED},
}


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(float(value))


def parse_iso_datetime(value: Any) -> datetime | None:
    if isinstance(value, datetime):
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)
    if not isinstance(value, str) or not value.strip():
        return None
    raw = value.strip()
    if raw.endswith("Z"):
        raw = raw[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(raw)
    except ValueError:
        return None
    if dt.tzinfo is None:
        return None
    return dt.astimezone(timezone.utc)


def _validate_location(value: Any, errors: dict[str, str]) -> dict[str, Any] | None:
    if not isinstance(value, dict):
        errors["pickup_location"] = "Pickup location must include address_label, lat, and lng."
        return None

    address_label = str(value.get("address_label") or "").strip()
    lat = value.get("lat")
    lng = value.get("lng")

    if not address_label:
        errors["pickup_location.address_label"] = "Pickup address label is required."
    elif len(address_label) > 200:
        errors["pickup_location.address_label"] = "Pickup address label must be 200 characters or fewer."

    if not _is_number(lat) or not (-90.0 <= float(lat) <= 90.0):
        errors["pickup_location.lat"] = "Latitude must be a valid number between -90 and 90."
    if not _is_number(lng) or not (-180.0 <= float(lng) <= 180.0):
        errors["pickup_location.lng"] = "Longitude must be a valid number between -180 and 180."

    if any(k.startswith("pickup_location") for k in errors):
        return None

    return {
        "address_label": address_label,
        "lat": round(float(lat), 6),
        "lng": round(float(lng), 6),
    }


def _validate_image_url(value: Any, errors: dict[str, str]) -> str | None:
    if value is None or str(value).strip() == "":
        return None
    url = str(value).strip()
    if len(url) > 500 or not (url.startswith("https://") or url.startswith("http://")):
        errors["image_url"] = "Image URL must start with http:// or https:// (max 500 characters)."
        return None
    return url


def validate_batch_create(
    payload: Any,
    now: datetime | None = None,
) -> tuple[dict[str, Any] | None, dict[str, str]]:
    if not isinstance(payload, dict):
        return None, {"payload": "Request body must be a JSON object."}

    errors: dict[str, str] = {}
    current_time = now or utc_now()

    food_name = str(payload.get("food_name") or "").strip()
    if not food_name:
        errors["food_name"] = "Food name is required."
    elif len(food_name) > 140:
        errors["food_name"] = "Food name must be 140 characters or fewer."

    category = str(payload.get("category") or "").strip().lower()
    if category not in VALID_CATEGORIES:
        errors["category"] = f"Category must be one of: {', '.join(VALID_CATEGORIES)}."

    quantity_raw = payload.get("quantity")
    quantity: float | int | None = None
    if not _is_number(quantity_raw):
        errors["quantity"] = "Quantity must be a positive number."
    else:
        qty_float = float(quantity_raw)
        if qty_float <= 0 or qty_float > 100000:
            errors["quantity"] = "Quantity must be greater than 0 and at most 100,000."
        else:
            quantity = int(qty_float) if qty_float.is_integer() else round(qty_float, 2)

    unit = str(payload.get("unit") or "").strip().lower()
    if unit not in VALID_UNITS:
        errors["unit"] = f"Unit must be one of: {', '.join(VALID_UNITS)}."

    prepared_at = parse_iso_datetime(payload.get("prepared_at"))
    if prepared_at is None:
        errors["prepared_at"] = "Preparation time must be a valid ISO-8601 timestamp with timezone."

    safe_until = parse_iso_datetime(payload.get("safe_until"))
    if safe_until is None:
        errors["safe_until"] = "Safe-consumption deadline must be a valid ISO-8601 timestamp with timezone."

    if prepared_at is not None and safe_until is not None:
        if safe_until <= prepared_at:
            errors["safe_until"] = "Safe-consumption deadline must be later than preparation time."
        elif safe_until <= current_time:
            errors["safe_until"] = "Safe-consumption deadline must be in the future."

    storage_condition = str(payload.get("storage_condition") or "").strip().lower()
    if storage_condition not in VALID_STORAGE_CONDITIONS:
        errors["storage_condition"] = (
            f"Storage condition must be one of: {', '.join(VALID_STORAGE_CONDITIONS)}."
        )

    temp_raw = payload.get("storage_temperature_c")
    storage_temperature_c: float | None = None
    if temp_raw is not None and str(temp_raw).strip() != "":
        if not _is_number(temp_raw) or not (-40.0 <= float(temp_raw) <= 100.0):
            errors["storage_temperature_c"] = "Storage temperature must be between -40 and 100 °C."
        else:
            storage_temperature_c = round(float(temp_raw), 1)

    pickup_location = _validate_location(payload.get("pickup_location"), errors)
    image_url = _validate_image_url(payload.get("image_url"), errors)

    notes_raw = payload.get("notes")
    notes = str(notes_raw).strip() if notes_raw is not None else ""
    if len(notes) > 600:
        errors["notes"] = "Notes must be 600 characters or fewer."

    status_raw = str(payload.get("status") or STATUS_AVAILABLE).strip().upper()
    if status_raw not in CREATABLE_BATCH_STATUSES:
        errors["status"] = "Initial status must be DRAFT or AVAILABLE."

    if errors:
        return None, errors

    return {
        "food_name": food_name,
        "category": category,
        "quantity": quantity,
        "unit": unit,
        "prepared_at": prepared_at,
        "safe_until": safe_until,
        "storage_condition": storage_condition,
        "storage_temperature_c": storage_temperature_c,
        "pickup_location": pickup_location,
        "image_url": image_url,
        "notes": notes or None,
        "status": status_raw,
    }, {}


def validate_batch_update(
    payload: Any,
    existing_doc: dict[str, Any],
    now: datetime | None = None,
) -> tuple[dict[str, Any] | None, dict[str, str]]:
    if not isinstance(payload, dict) or not payload:
        return None, {"payload": "Provide at least one field to update."}

    errors: dict[str, str] = {}
    updates: dict[str, Any] = {}
    current_time = now or utc_now()
    current_status = existing_doc.get("status")

    if "food_name" in payload:
        food_name = str(payload.get("food_name") or "").strip()
        if not food_name:
            errors["food_name"] = "Food name cannot be empty."
        elif len(food_name) > 140:
            errors["food_name"] = "Food name must be 140 characters or fewer."
        else:
            updates["food_name"] = food_name

    if "category" in payload:
        category = str(payload.get("category") or "").strip().lower()
        if category not in VALID_CATEGORIES:
            errors["category"] = f"Category must be one of: {', '.join(VALID_CATEGORIES)}."
        else:
            updates["category"] = category

    if "quantity" in payload:
        quantity_raw = payload.get("quantity")
        if not _is_number(quantity_raw):
            errors["quantity"] = "Quantity must be a positive number."
        else:
            qty_float = float(quantity_raw)
            if qty_float <= 0 or qty_float > 100000:
                errors["quantity"] = "Quantity must be greater than 0 and at most 100,000."
            else:
                updates["quantity"] = int(qty_float) if qty_float.is_integer() else round(qty_float, 2)

    if "unit" in payload:
        unit = str(payload.get("unit") or "").strip().lower()
        if unit not in VALID_UNITS:
            errors["unit"] = f"Unit must be one of: {', '.join(VALID_UNITS)}."
        else:
            updates["unit"] = unit

    if "storage_condition" in payload:
        storage_condition = str(payload.get("storage_condition") or "").strip().lower()
        if storage_condition not in VALID_STORAGE_CONDITIONS:
            errors["storage_condition"] = (
                f"Storage condition must be one of: {', '.join(VALID_STORAGE_CONDITIONS)}."
            )
        else:
            updates["storage_condition"] = storage_condition

    if "storage_temperature_c" in payload:
        temp_raw = payload.get("storage_temperature_c")
        if temp_raw is None or str(temp_raw).strip() == "":
            updates["storage_temperature_c"] = None
        elif not _is_number(temp_raw) or not (-40.0 <= float(temp_raw) <= 100.0):
            errors["storage_temperature_c"] = "Storage temperature must be between -40 and 100 °C."
        else:
            updates["storage_temperature_c"] = round(float(temp_raw), 1)

    if "pickup_location" in payload:
        location = _validate_location(payload.get("pickup_location"), errors)
        if location is not None:
            updates["pickup_location"] = location

    if "image_url" in payload:
        image_url = _validate_image_url(payload.get("image_url"), errors)
        if "image_url" not in errors:
            updates["image_url"] = image_url

    if "notes" in payload:
        notes = str(payload.get("notes") or "").strip()
        if len(notes) > 600:
            errors["notes"] = "Notes must be 600 characters or fewer."
        else:
            updates["notes"] = notes or None

    prepared_effective = parse_iso_datetime(existing_doc.get("prepared_at"))
    safe_effective = parse_iso_datetime(existing_doc.get("safe_until"))

    if "prepared_at" in payload:
        parsed = parse_iso_datetime(payload.get("prepared_at"))
        if parsed is None:
            errors["prepared_at"] = "Preparation time must be a valid ISO-8601 timestamp with timezone."
        else:
            prepared_effective = parsed
            updates["prepared_at"] = parsed

    if "safe_until" in payload:
        parsed = parse_iso_datetime(payload.get("safe_until"))
        if parsed is None:
            errors["safe_until"] = "Safe-consumption deadline must be a valid ISO-8601 timestamp with timezone."
        else:
            safe_effective = parsed
            updates["safe_until"] = parsed

    if ("prepared_at" in payload or "safe_until" in payload) and prepared_effective and safe_effective:
        if safe_effective <= prepared_effective:
            errors["safe_until"] = "Safe-consumption deadline must be later than preparation time."
        elif "safe_until" in payload and safe_effective <= current_time:
            errors["safe_until"] = "Safe-consumption deadline must be in the future."

    if "status" in payload:
        next_status = str(payload.get("status") or "").strip().upper()
        allowed_next = ALLOWED_DONOR_TRANSITIONS.get(current_status, set())
        if next_status not in allowed_next:
            errors["status"] = f"Status transition {current_status} -> {next_status} is not allowed."
        elif next_status == STATUS_AVAILABLE and safe_effective and safe_effective <= current_time:
            errors["status"] = "Cannot publish a batch whose safe-consumption deadline has passed."
        else:
            updates["status"] = next_status

    if errors:
        return None, errors

    if not updates:
        return None, {"payload": "No valid editable fields were provided."}

    return updates, {}
