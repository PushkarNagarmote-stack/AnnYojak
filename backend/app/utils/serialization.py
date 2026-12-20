from __future__ import annotations

from datetime import datetime
from typing import Any
from bson import ObjectId
from bson.errors import InvalidId

from app.utils.time_utils import utc_iso


def parse_object_id(value: str | ObjectId | None) -> ObjectId | None:
    if isinstance(value, ObjectId):
        return value
    if not isinstance(value, str):
        return None
    try:
        return ObjectId(value.strip())
    except (InvalidId, TypeError, ValueError):
        return None


def _id_str(value: Any) -> str | None:
    if value is None:
        return None
    return str(value)


def _dt_iso(value: Any) -> str | None:
    if isinstance(value, datetime):
        return utc_iso(value)
    if isinstance(value, str):
        return value
    return None


def serialize_user(doc: dict[str, Any], include_private: bool = False) -> dict[str, Any]:
    """Never expose password_hash. Expose phone/email only when include_private is True."""
    location = doc.get("location") or {}
    payload: dict[str, Any] = {
        "id": _id_str(doc.get("_id")),
        "role": doc.get("role"),
        "name": doc.get("name"),
        "organization_name": doc.get("organization_name"),
        "location": {
            "address_label": location.get("address_label"),
            "lat": location.get("lat"),
            "lng": location.get("lng"),
        },
        "is_active": bool(doc.get("is_active", False)),
        "is_demo": bool(doc.get("is_demo", False)),
        "created_at": _dt_iso(doc.get("created_at")),
        "updated_at": _dt_iso(doc.get("updated_at")),
    }
    if include_private:
        payload["email"] = doc.get("email")
        payload["phone"] = doc.get("phone")
    return payload


def serialize_recipient_profile(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": _id_str(doc.get("_id")),
        "user_id": _id_str(doc.get("user_id")),
        "capacity_total": doc.get("capacity_total"),
        "capacity_available": doc.get("capacity_available"),
        "capacity_unit": doc.get("capacity_unit"),
        "operating_hours": doc.get("operating_hours"),
        "collection_available": bool(doc.get("collection_available", False)),
        "collection_window": doc.get("collection_window"),
        "max_collection_distance_km": doc.get("max_collection_distance_km"),
        "notes": doc.get("notes"),
        "updated_at": _dt_iso(doc.get("updated_at")),
    }


def serialize_recipient_directory_entry(
    user_doc: dict[str, Any],
    profile_doc: dict[str, Any] | None,
    include_private: bool = False,
) -> dict[str, Any]:
    entry = serialize_user(user_doc, include_private=include_private)
    entry["recipient_profile"] = serialize_recipient_profile(profile_doc) if profile_doc else None
    return entry


def serialize_batch(
    doc: dict[str, Any],
    donor_org_name: str | None = None,
) -> dict[str, Any]:
    pickup = doc.get("pickup_location") or {}
    return {
        "id": _id_str(doc.get("_id")),
        "donor_id": _id_str(doc.get("donor_id")),
        "donor_organization_name": donor_org_name or doc.get("donor_organization_name"),
        "food_name": doc.get("food_name"),
        "category": doc.get("category"),
        "quantity": doc.get("quantity"),
        "unit": doc.get("unit"),
        "prepared_at": _dt_iso(doc.get("prepared_at")),
        "safe_until": _dt_iso(doc.get("safe_until")),
        "storage_condition": doc.get("storage_condition"),
        "storage_temperature_c": doc.get("storage_temperature_c"),
        "pickup_location": {
            "address_label": pickup.get("address_label"),
            "lat": pickup.get("lat"),
            "lng": pickup.get("lng"),
        },
        "image_url": doc.get("image_url"),
        "notes": doc.get("notes"),
        "status": doc.get("status"),
        "urgency_score": doc.get("urgency_score"),
        "urgency_level": doc.get("urgency_level"),
        "urgency_calculated_at": _dt_iso(doc.get("urgency_calculated_at")),
        "remaining_minutes": doc.get("remaining_minutes"),
        "planning_window_minutes": doc.get("planning_window_minutes"),
        "is_expired": bool(doc.get("is_expired", doc.get("status") == "EXPIRED")),
        "is_demo": bool(doc.get("is_demo", False)),
        "created_at": _dt_iso(doc.get("created_at")),
        "updated_at": _dt_iso(doc.get("updated_at")),
    }


def serialize_offer(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": _id_str(doc.get("_id")),
        "batch_id": _id_str(doc.get("batch_id")),
        "recipient_id": _id_str(doc.get("recipient_id")),
        "match_score": doc.get("match_score"),
        "score_breakdown": doc.get("score_breakdown"),
        "status": doc.get("status"),
        "offered_at": _dt_iso(doc.get("offered_at")),
        "responded_at": _dt_iso(doc.get("responded_at")),
        "decline_reason": doc.get("decline_reason"),
    }


def serialize_rescue_event(
    doc: dict[str, Any],
    actor_org_name: str | None = None,
) -> dict[str, Any]:
    resolved_actor = actor_org_name
    if resolved_actor is None and doc.get("actor_id") is None:
        resolved_actor = "AnnYojak System"
    return {
        "id": _id_str(doc.get("_id")),
        "batch_id": _id_str(doc.get("batch_id")),
        "offer_id": _id_str(doc.get("offer_id")),
        "event_type": doc.get("event_type"),
        "actor_id": _id_str(doc.get("actor_id")),
        "actor_organization_name": resolved_actor,
        "notes": doc.get("notes"),
        "occurred_at": _dt_iso(doc.get("occurred_at")),
    }
