from __future__ import annotations

import csv
import io
from collections import Counter
from typing import Any

from flask import Blueprint, Response, g, jsonify, request

from app.db import get_db
from app.models.constants import (
    COLLECTION_FOOD_BATCHES,
    COLLECTION_OFFERS,
    COLLECTION_RECIPIENT_PROFILES,
    COLLECTION_RESCUE_EVENTS,
    COLLECTION_USERS,
    OFFER_STATUS_ACCEPTED,
    OFFER_STATUS_CANCELLED,
    OFFER_STATUS_COLLECTED,
    OFFER_STATUS_DECLINED,
    OFFER_STATUS_DELIVERED,
    OFFER_STATUS_EXPIRED,
    OFFER_STATUS_OFFERED,
    ROLE_ADMIN,
    ROLE_DONOR,
    ROLE_RECIPIENT,
    STATUS_ACCEPTED,
    STATUS_AVAILABLE,
    STATUS_CANCELLED,
    STATUS_COLLECTED,
    STATUS_DELIVERED,
    STATUS_DRAFT,
    STATUS_EXPIRED,
    STATUS_OFFERED,
    UNIT_KG,
    UNIT_MEALS,
    UNIT_PACKS,
)
from app.services.urgency_service import (
    URGENCY_CRITICAL,
    URGENCY_EXPIRED,
    URGENCY_HIGH,
    URGENCY_LOW,
    URGENCY_MEDIUM,
    VALID_URGENCY_LEVELS,
    is_batch_expired,
    refresh_batch_state,
)
from app.utils.auth import require_auth, require_roles
from app.utils.geo_utils import extract_valid_coordinates
from app.utils.serialization import (
    parse_object_id,
    serialize_batch,
    serialize_rescue_event,
    serialize_user,
)
from app.utils.time_utils import utc_now

dashboard_bp = Blueprint("dashboard", __name__)

ACTIVE_MAP_STATUSES = {STATUS_AVAILABLE, STATUS_OFFERED, STATUS_ACCEPTED, STATUS_COLLECTED}
_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def _csv_safe(value: Any) -> str:
    """Neutralize CSV spreadsheet formula injection while preserving plain values."""
    if value is None:
        return ""
    text = str(value)
    if text and text[0] in _FORMULA_PREFIXES:
        return f"'{text}"
    return text


def _csv_response(filename: str, headers: list[str], rows: list[list[Any]]) -> Response:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(headers)
    for row in rows:
        writer.writerow([_csv_safe(cell) for cell in row])
    return Response(
        buf.getvalue(),
        status=200,
        mimetype="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store",
        },
    )


@dashboard_bp.get("/map/active")
@require_auth
def get_active_map_data():
    db = get_db()
    user = g.current_user
    role = user.get("role")
    now = utc_now()

    category_filter = str(request.args.get("category") or "").strip().lower()
    unit_filter = str(request.args.get("unit") or "").strip().lower()
    urgency_filter = str(request.args.get("urgency") or "").strip().upper()
    if urgency_filter and urgency_filter not in VALID_URGENCY_LEVELS:
        return (
            jsonify(
                {
                    "error": "Validation error",
                    "message": f"urgency must be one of: {', '.join(VALID_URGENCY_LEVELS)}.",
                }
            ),
            400,
        )

    batch_query: dict[str, Any] = {"status": {"$in": list(ACTIVE_MAP_STATUSES)}}
    if role == ROLE_DONOR:
        batch_query["donor_id"] = user["_id"]
    elif role == ROLE_RECIPIENT:
        offered_batch_ids = [
            o["batch_id"]
            for o in db[COLLECTION_OFFERS].find({"recipient_id": user["_id"]}, {"batch_id": 1})
        ]
        batch_query["$or"] = [
            {"status": STATUS_AVAILABLE},
            {"_id": {"$in": offered_batch_ids}},
        ]

    if category_filter:
        batch_query["category"] = category_filter
    if unit_filter:
        batch_query["unit"] = unit_filter

    raw_batches = list(db[COLLECTION_FOOD_BATCHES].find(batch_query).sort("safe_until", 1))
    donor_users = list(db[COLLECTION_USERS].find({"role": ROLE_DONOR, "is_active": True}))
    donor_names = {u["_id"]: u.get("organization_name") for u in donor_users}

    active_batches = []
    contains_demo = any(u.get("is_demo", False) for u in donor_users)
    active_donor_ids_with_batches = set()

    for b in raw_batches:
        refreshed = refresh_batch_state(db, b, now=now, persist=True)
        if is_batch_expired(refreshed, now=now):
            continue
        if refreshed.get("status") not in ACTIVE_MAP_STATUSES:
            continue
        if urgency_filter and refreshed.get("urgency_level") != urgency_filter:
            continue
        if extract_valid_coordinates(refreshed.get("pickup_location")) is None:
            continue
        if refreshed.get("is_demo", False):
            contains_demo = True
        active_donor_ids_with_batches.add(refreshed.get("donor_id"))
        active_batches.append(
            serialize_batch(refreshed, donor_org_name=donor_names.get(refreshed.get("donor_id")))
        )

    # Privacy-safe donor markers (no email/phone/password_hash).
    donors_payload = []
    for d in donor_users:
        coords = extract_valid_coordinates(d.get("location"))
        if coords is None:
            continue
        if role == ROLE_DONOR and d["_id"] != user["_id"]:
            continue
        donors_payload.append(
            {
                "id": str(d["_id"]),
                "organization_name": d.get("organization_name"),
                "address_label": (d.get("location") or {}).get("address_label"),
                "lat": coords[0],
                "lng": coords[1],
                "has_active_batch": d["_id"] in active_donor_ids_with_batches,
                "is_demo": bool(d.get("is_demo", False)),
            }
        )

    # Privacy-safe active recipient markers.
    rec_users = list(db[COLLECTION_USERS].find({"role": ROLE_RECIPIENT, "is_active": True}))
    rec_ids = [r["_id"] for r in rec_users]
    profiles = {
        p["user_id"]: p
        for p in db[COLLECTION_RECIPIENT_PROFILES].find({"user_id": {"$in": rec_ids}})
    }

    recipients_payload = []
    for r in rec_users:
        coords = extract_valid_coordinates(r.get("location"))
        if coords is None:
            continue
        p = profiles.get(r["_id"])
        if unit_filter and (not p or p.get("capacity_unit") != unit_filter):
            continue
        if r.get("is_demo", False):
            contains_demo = True
        recipients_payload.append(
            {
                "id": str(r["_id"]),
                "organization_name": r.get("organization_name"),
                "address_label": (r.get("location") or {}).get("address_label"),
                "lat": coords[0],
                "lng": coords[1],
                "capacity_available": p.get("capacity_available") if p else None,
                "capacity_total": p.get("capacity_total") if p else None,
                "capacity_unit": p.get("capacity_unit") if p else None,
                "collection_available": bool(p.get("collection_available", False)) if p else False,
                "max_collection_distance_km": p.get("max_collection_distance_km") if p else None,
                "is_demo": bool(r.get("is_demo", False)),
            }
        )

    return (
        jsonify(
            {
                "donors": donors_payload,
                "recipients": recipients_payload,
                "active_batches": active_batches,
                "counts": {
                    "donors": len(donors_payload),
                    "recipients": len(recipients_payload),
                    "active_batches": len(active_batches),
                },
                "contains_demo_data": contains_demo,
                "disclaimer": (
                    "Map markers use approximate location coordinates and straight-line positions; "
                    "no live routing or guaranteed ETA is displayed. Private contact details are omitted."
                ),
            }
        ),
        200,
    )


@dashboard_bp.get("/admin/summary")
@require_roles(ROLE_ADMIN)
def get_admin_summary():
    db = get_db()
    now = utc_now()

    raw_batches = list(db[COLLECTION_FOOD_BATCHES].find({}))
    refreshed_batches = [refresh_batch_state(db, b, now=now, persist=True) for b in raw_batches]

    status_counts = Counter(b.get("status") for b in refreshed_batches)
    urgency_counts = Counter(
        b.get("urgency_level") for b in refreshed_batches if b.get("urgency_level") is not None
    )
    category_counts = Counter(b.get("category") for b in refreshed_batches)

    active_count = sum(
        status_counts[s] for s in (STATUS_AVAILABLE, STATUS_OFFERED, STATUS_ACCEPTED, STATUS_COLLECTED)
    )
    urgent_count = sum(
        1
        for b in refreshed_batches
        if b.get("status") in ACTIVE_MAP_STATUSES
        and not b.get("is_expired")
        and b.get("urgency_level") in {URGENCY_HIGH, URGENCY_CRITICAL}
    )

    delivered_by_unit = {UNIT_MEALS: 0.0, UNIT_KG: 0.0, UNIT_PACKS: 0.0}
    for b in refreshed_batches:
        if b.get("status") == STATUS_DELIVERED:
            unit = str(b.get("unit") or "").lower()
            qty = float(b.get("quantity") or 0)
            delivered_by_unit[unit] = round(delivered_by_unit.get(unit, 0.0) + qty, 2)
    # Clean integer formatting where whole
    delivered_by_unit = {
        k: (int(v) if float(v).is_integer() else v) for k, v in delivered_by_unit.items()
    }

    offers = list(db[COLLECTION_OFFERS].find({}))
    offer_counts = Counter(o.get("status") for o in offers)

    all_users = list(db[COLLECTION_USERS].find({}))
    user_names = {u["_id"]: u.get("organization_name") for u in all_users}
    donor_users = [u for u in all_users if u.get("role") == ROLE_DONOR]
    rec_users = [u for u in all_users if u.get("role") == ROLE_RECIPIENT]
    profiles = {
        p["user_id"]: p for p in db[COLLECTION_RECIPIENT_PROFILES].find({})
    }

    recipient_capacity = []
    collection_ready_count = 0
    for r in sorted(rec_users, key=lambda x: str(x.get("organization_name") or "")):
        p = profiles.get(r["_id"])
        is_ready = bool(r.get("is_active") and p and p.get("collection_available"))
        if is_ready:
            collection_ready_count += 1
        recipient_capacity.append(
            {
                "id": str(r["_id"]),
                "organization_name": r.get("organization_name"),
                "address_label": (r.get("location") or {}).get("address_label"),
                "is_active": bool(r.get("is_active", False)),
                "collection_available": bool(p.get("collection_available", False)) if p else False,
                "capacity_total": p.get("capacity_total") if p else None,
                "capacity_available": p.get("capacity_available") if p else None,
                "capacity_unit": p.get("capacity_unit") if p else None,
                "max_collection_distance_km": p.get("max_collection_distance_km") if p else None,
                "is_demo": bool(r.get("is_demo", False)),
            }
        )

    batch_names = {b["_id"]: b.get("food_name") for b in refreshed_batches}
    recent_event_docs = list(
        db[COLLECTION_RESCUE_EVENTS].find({}).sort("occurred_at", -1).limit(12)
    )
    recent_events = []
    for evt in recent_event_docs:
        item = serialize_rescue_event(evt, actor_org_name=user_names.get(evt.get("actor_id")))
        item["food_name"] = batch_names.get(evt.get("batch_id"))
        recent_events.append(item)

    contains_demo = any(u.get("is_demo", False) for u in all_users) or any(
        b.get("is_demo", False) for b in refreshed_batches
    )

    return (
        jsonify(
            {
                "batch_counts": {
                    "total": len(refreshed_batches),
                    "active": active_count,
                    "draft": status_counts[STATUS_DRAFT],
                    "available": status_counts[STATUS_AVAILABLE],
                    "offered": status_counts[STATUS_OFFERED],
                    "accepted": status_counts[STATUS_ACCEPTED],
                    "collected": status_counts[STATUS_COLLECTED],
                    "delivered": status_counts[STATUS_DELIVERED],
                    "cancelled": status_counts[STATUS_CANCELLED],
                    "expired": status_counts[STATUS_EXPIRED],
                    "urgent": urgent_count,
                },
                "by_status": [
                    {"status": s, "count": status_counts[s]}
                    for s in (
                        STATUS_DRAFT,
                        STATUS_AVAILABLE,
                        STATUS_OFFERED,
                        STATUS_ACCEPTED,
                        STATUS_COLLECTED,
                        STATUS_DELIVERED,
                        STATUS_CANCELLED,
                        STATUS_EXPIRED,
                    )
                ],
                "by_urgency": [
                    {"level": lvl, "count": urgency_counts[lvl]}
                    for lvl in (
                        URGENCY_LOW,
                        URGENCY_MEDIUM,
                        URGENCY_HIGH,
                        URGENCY_CRITICAL,
                        URGENCY_EXPIRED,
                    )
                ],
                "by_category": [
                    {"category": cat, "count": cnt}
                    for cat, cnt in sorted(category_counts.items())
                ],
                "delivered_quantity_by_unit": delivered_by_unit,
                "offers_summary": {
                    "total": len(offers),
                    "offered": offer_counts[OFFER_STATUS_OFFERED],
                    "accepted": offer_counts[OFFER_STATUS_ACCEPTED],
                    "collected": offer_counts[OFFER_STATUS_COLLECTED],
                    "delivered": offer_counts[OFFER_STATUS_DELIVERED],
                    "declined": offer_counts[OFFER_STATUS_DECLINED],
                    "cancelled": offer_counts[OFFER_STATUS_CANCELLED],
                    "expired": offer_counts[OFFER_STATUS_EXPIRED],
                },
                "organizations": {
                    "total_donors": len(donor_users),
                    "active_donors": sum(1 for u in donor_users if u.get("is_active")),
                    "total_recipients": len(rec_users),
                    "active_recipients": sum(1 for u in rec_users if u.get("is_active")),
                    "collection_available_recipients": collection_ready_count,
                },
                "donor_organizations": [
                    {
                        "id": str(d["_id"]),
                        "organization_name": d.get("organization_name"),
                        "address_label": (d.get("location") or {}).get("address_label"),
                        "is_active": bool(d.get("is_active", False)),
                        "is_demo": bool(d.get("is_demo", False)),
                    }
                    for d in sorted(donor_users, key=lambda x: str(x.get("organization_name") or ""))
                ],
                "recipient_capacity": recipient_capacity,
                "recent_events": recent_events,
                "contains_demo_data": contains_demo,
            }
        ),
        200,
    )


@dashboard_bp.get("/admin/export/<dataset>")
@require_roles(ROLE_ADMIN)
def export_admin_csv(dataset: str):
    key = str(dataset or "").strip().lower()
    db = get_db()
    now = utc_now()

    if key == "batches":
        raw_batches = list(db[COLLECTION_FOOD_BATCHES].find({}).sort("safe_until", 1))
        donor_names = {
            u["_id"]: u.get("organization_name")
            for u in db[COLLECTION_USERS].find({"role": ROLE_DONOR}, {"organization_name": 1})
        }
        headers = [
            "id",
            "food_name",
            "donor_organization_name",
            "category",
            "quantity",
            "unit",
            "storage_condition",
            "storage_temperature_c",
            "status",
            "urgency_score",
            "urgency_level",
            "prepared_at_utc",
            "safe_until_utc",
            "pickup_address",
            "is_demo",
        ]
        rows = []
        for b in raw_batches:
            refreshed = refresh_batch_state(db, b, now=now, persist=True)
            ser = serialize_batch(refreshed, donor_org_name=donor_names.get(refreshed.get("donor_id")))
            rows.append(
                [
                    ser["id"],
                    ser["food_name"],
                    ser["donor_organization_name"],
                    ser["category"],
                    ser["quantity"],
                    ser["unit"],
                    ser["storage_condition"],
                    ser["storage_temperature_c"],
                    ser["status"],
                    ser["urgency_score"],
                    ser["urgency_level"],
                    ser["prepared_at"],
                    ser["safe_until"],
                    (ser.get("pickup_location") or {}).get("address_label"),
                    ser["is_demo"],
                ]
            )
        return _csv_response("annyojak_batches.csv", headers, rows)

    if key == "recipients":
        rec_users = list(db[COLLECTION_USERS].find({"role": ROLE_RECIPIENT}).sort("organization_name", 1))
        profiles = {p["user_id"]: p for p in db[COLLECTION_RECIPIENT_PROFILES].find({})}
        headers = [
            "id",
            "organization_name",
            "address_label",
            "is_active",
            "collection_available",
            "capacity_available",
            "capacity_total",
            "capacity_unit",
            "max_collection_distance_km",
            "operating_open",
            "operating_close",
            "timezone",
            "is_demo",
        ]
        rows = []
        for r in rec_users:
            p = profiles.get(r["_id"]) or {}
            oh = p.get("operating_hours") or {}
            rows.append(
                [
                    str(r["_id"]),
                    r.get("organization_name"),
                    (r.get("location") or {}).get("address_label"),
                    bool(r.get("is_active", False)),
                    bool(p.get("collection_available", False)),
                    p.get("capacity_available"),
                    p.get("capacity_total"),
                    p.get("capacity_unit"),
                    p.get("max_collection_distance_km"),
                    oh.get("open"),
                    oh.get("close"),
                    oh.get("timezone"),
                    bool(r.get("is_demo", False)),
                ]
            )
        return _csv_response("annyojak_recipients.csv", headers, rows)

    if key == "events":
        user_names = {
            u["_id"]: u.get("organization_name")
            for u in db[COLLECTION_USERS].find({}, {"organization_name": 1})
        }
        batch_names = {
            b["_id"]: b.get("food_name")
            for b in db[COLLECTION_FOOD_BATCHES].find({}, {"food_name": 1})
        }
        events = list(db[COLLECTION_RESCUE_EVENTS].find({}).sort("occurred_at", -1).limit(500))
        headers = [
            "id",
            "batch_id",
            "food_name",
            "event_type",
            "actor_organization_name",
            "notes",
            "occurred_at_utc",
        ]
        rows = []
        for evt in events:
            ser = serialize_rescue_event(evt, actor_org_name=user_names.get(evt.get("actor_id")))
            rows.append(
                [
                    ser["id"],
                    ser["batch_id"],
                    batch_names.get(evt.get("batch_id")),
                    ser["event_type"],
                    ser["actor_organization_name"],
                    ser["notes"],
                    ser["occurred_at"],
                ]
            )
        return _csv_response("annyojak_rescue_events.csv", headers, rows)

    return (
        jsonify(
            {
                "error": "Validation error",
                "message": "Export dataset must be one of: batches, recipients, events.",
            }
        ),
        400,
    )


@dashboard_bp.patch("/admin/users/<user_id>/status")
@require_roles(ROLE_ADMIN)
def update_user_active_status(user_id: str):
    target_oid = parse_object_id(user_id)
    if target_oid is None:
        return jsonify({"error": "Validation error", "message": "Invalid user ID format."}), 400

    body = request.get_json(silent=True) or {}
    is_active = body.get("is_active")
    if not isinstance(is_active, bool):
        return (
            jsonify({"error": "Validation error", "message": "is_active must be a boolean (true or false)."}),
            400,
        )

    if target_oid == g.current_user["_id"] and not is_active:
        return (
            jsonify({"error": "Conflict", "message": "Administrators cannot deactivate their own account."}),
            409,
        )

    db = get_db()
    target_user = db[COLLECTION_USERS].find_one({"_id": target_oid})
    if target_user is None:
        return jsonify({"error": "Not found", "message": "User account not found."}), 404

    now = utc_now()
    db[COLLECTION_USERS].update_one(
        {"_id": target_oid},
        {"$set": {"is_active": is_active, "updated_at": now}},
    )
    updated = db[COLLECTION_USERS].find_one({"_id": target_oid})
    return jsonify({"user": serialize_user(updated, include_private=False)}), 200
