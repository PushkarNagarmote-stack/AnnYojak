from __future__ import annotations

import re

from flask import Blueprint, g, jsonify, request

from app.db import get_db
from app.models.constants import (
    COLLECTION_FOOD_BATCHES,
    COLLECTION_OFFERS,
    COLLECTION_RESCUE_EVENTS,
    COLLECTION_USERS,
    ROLE_ADMIN,
    ROLE_DONOR,
    ROLE_RECIPIENT,
    STATUS_AVAILABLE,
    STATUS_CANCELLED,
    STATUS_DRAFT,
)
from app.services.urgency_service import (
    URGENCY_DISCLAIMER,
    VALID_URGENCY_LEVELS,
    calculate_urgency,
    get_urgency_rules_payload,
    refresh_batch_state,
)
from app.utils.auth import require_auth, require_roles
from app.utils.serialization import parse_object_id, serialize_batch, serialize_rescue_event
from app.utils.time_utils import utc_now
from app.validators.batch_validator import (
    EDITABLE_BATCH_STATUSES,
    validate_batch_create,
    validate_batch_update,
)

batches_bp = Blueprint("batches", __name__)


def _org_names_by_id(user_ids: list) -> dict:
    unique_ids = [uid for uid in set(user_ids) if uid is not None]
    if not unique_ids:
        return {}
    db = get_db()
    docs = db[COLLECTION_USERS].find({"_id": {"$in": unique_ids}}, {"organization_name": 1})
    return {doc["_id"]: doc.get("organization_name") for doc in docs}


def _can_view_batch(user: dict, batch_doc: dict) -> bool:
    role = user.get("role")
    if role == ROLE_ADMIN:
        return True
    if role == ROLE_DONOR:
        return batch_doc.get("donor_id") == user["_id"]
    if role == ROLE_RECIPIENT:
        if batch_doc.get("status") == STATUS_AVAILABLE:
            return True
        db = get_db()
        offer = db[COLLECTION_OFFERS].find_one(
            {"batch_id": batch_doc["_id"], "recipient_id": user["_id"]},
            {"_id": 1},
        )
        return offer is not None
    return False


@batches_bp.get("/urgency/rules")
def get_urgency_rules():
    """Return transparent, configurable urgency planning rules (no private data)."""
    return jsonify(get_urgency_rules_payload()), 200


@batches_bp.get("/batches")
@require_auth
def list_batches():
    db = get_db()
    user = g.current_user
    role = user.get("role")
    now = utc_now()

    query: dict = {}
    if role == ROLE_DONOR:
        query["donor_id"] = user["_id"]
    elif role == ROLE_RECIPIENT:
        offered_batch_ids = [
            o["batch_id"]
            for o in db[COLLECTION_OFFERS].find({"recipient_id": user["_id"]}, {"batch_id": 1})
        ]
        query["$or"] = [
            {"status": STATUS_AVAILABLE},
            {"_id": {"$in": offered_batch_ids}},
        ]

    category_filter = str(request.args.get("category") or "").strip().lower()
    if category_filter:
        query["category"] = category_filter

    unit_filter = str(request.args.get("unit") or "").strip().lower()
    if unit_filter:
        query["unit"] = unit_filter

    search = str(request.args.get("search") or "").strip()
    if search:
        query["food_name"] = {"$regex": re.escape(search), "$options": "i"}

    min_qty_raw = request.args.get("min_quantity")
    if min_qty_raw is not None and str(min_qty_raw).strip() != "":
        try:
            min_qty = float(min_qty_raw)
        except ValueError:
            return jsonify({"error": "Validation error", "message": "min_quantity must be numeric."}), 400
        if min_qty >= 0:
            query["quantity"] = {"$gte": min_qty}

    status_filter = str(request.args.get("status") or "").strip().upper()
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

    raw_docs = list(db[COLLECTION_FOOD_BATCHES].find(query).sort("safe_until", 1))
    refreshed_docs = [refresh_batch_state(db, doc, now=now, persist=True) for doc in raw_docs]

    # Filter status & urgency AFTER expiry refresh so newly expired items are classified accurately.
    if role == ROLE_RECIPIENT:
        offered_batch_id_set = {
            o["batch_id"]
            for o in db[COLLECTION_OFFERS].find({"recipient_id": user["_id"]}, {"batch_id": 1})
        }
        refreshed_docs = [
            d
            for d in refreshed_docs
            if d.get("status") == STATUS_AVAILABLE or d["_id"] in offered_batch_id_set
        ]

    if status_filter:
        refreshed_docs = [d for d in refreshed_docs if d.get("status") == status_filter]
    if urgency_filter:
        refreshed_docs = [d for d in refreshed_docs if d.get("urgency_level") == urgency_filter]

    sort_mode = str(request.args.get("sort") or "safe_until").strip().lower()
    if sort_mode == "urgency_desc":
        refreshed_docs.sort(
            key=lambda d: (
                d.get("urgency_score") is None,
                -(d.get("urgency_score") if d.get("urgency_score") is not None else -1),
                d.get("safe_until"),
            )
        )

    donor_names = _org_names_by_id([doc.get("donor_id") for doc in refreshed_docs])
    items = [
        serialize_batch(doc, donor_org_name=donor_names.get(doc.get("donor_id")))
        for doc in refreshed_docs
    ]
    return (
        jsonify(
            {
                "batches": items,
                "count": len(items),
                "urgency_disclaimer": URGENCY_DISCLAIMER,
            }
        ),
        200,
    )


@batches_bp.post("/batches")
@require_roles(ROLE_DONOR, ROLE_ADMIN)
def create_batch():
    payload = request.get_json(silent=True)
    now = utc_now()
    cleaned, errors = validate_batch_create(payload, now=now)
    if errors:
        return (
            jsonify(
                {
                    "error": "Validation error",
                    "message": "Please correct the highlighted batch fields.",
                    "fields": errors,
                }
            ),
            400,
        )

    computed = calculate_urgency(
        cleaned["safe_until"],
        cleaned["category"],
        cleaned["storage_condition"],
        status=cleaned["status"],
        now=now,
    )

    user = g.current_user
    db = get_db()
    doc = {
        **cleaned,
        "donor_id": user["_id"],
        "urgency_score": computed["urgency_score"],
        "urgency_level": computed["urgency_level"],
        "urgency_calculated_at": computed["urgency_calculated_at"],
        "is_demo": bool(user.get("is_demo", False)),
        "created_at": now,
        "updated_at": now,
    }
    result = db[COLLECTION_FOOD_BATCHES].insert_one(doc)
    doc["_id"] = result.inserted_id
    doc["remaining_minutes"] = computed["remaining_minutes"]
    doc["planning_window_minutes"] = computed["planning_window_minutes"]
    doc["is_expired"] = computed["is_expired"]

    event_type = "BATCH_AVAILABLE" if doc["status"] == STATUS_AVAILABLE else "BATCH_DRAFT_CREATED"
    event_note = (
        "Surplus food batch published and available for matching."
        if doc["status"] == STATUS_AVAILABLE
        else "Surplus food batch saved as draft."
    )
    db[COLLECTION_RESCUE_EVENTS].insert_one(
        {
            "batch_id": doc["_id"],
            "offer_id": None,
            "event_type": event_type,
            "actor_id": user["_id"],
            "notes": event_note,
            "occurred_at": now,
        }
    )

    return (
        jsonify(
            {
                "batch": serialize_batch(doc, donor_org_name=user.get("organization_name")),
                "urgency_disclaimer": URGENCY_DISCLAIMER,
            }
        ),
        201,
    )


@batches_bp.get("/batches/<batch_id>")
@require_auth
def get_batch(batch_id: str):
    batch_oid = parse_object_id(batch_id)
    if batch_oid is None:
        return jsonify({"error": "Validation error", "message": "Invalid batch ID format."}), 400

    db = get_db()
    doc = db[COLLECTION_FOOD_BATCHES].find_one({"_id": batch_oid})
    if doc is None:
        return jsonify({"error": "Not found", "message": "Food batch not found."}), 404

    if not _can_view_batch(g.current_user, doc):
        return (
            jsonify({"error": "Forbidden", "message": "You do not have permission to view this batch."}),
            403,
        )

    refreshed = refresh_batch_state(db, doc, now=utc_now(), persist=True)
    donor_names = _org_names_by_id([refreshed.get("donor_id")])
    return (
        jsonify(
            {
                "batch": serialize_batch(refreshed, donor_org_name=donor_names.get(refreshed.get("donor_id"))),
                "urgency_disclaimer": URGENCY_DISCLAIMER,
            }
        ),
        200,
    )


@batches_bp.patch("/batches/<batch_id>")
@require_roles(ROLE_DONOR, ROLE_ADMIN)
def update_batch(batch_id: str):
    batch_oid = parse_object_id(batch_id)
    if batch_oid is None:
        return jsonify({"error": "Validation error", "message": "Invalid batch ID format."}), 400

    db = get_db()
    existing = db[COLLECTION_FOOD_BATCHES].find_one({"_id": batch_oid})
    if existing is None:
        return jsonify({"error": "Not found", "message": "Food batch not found."}), 404

    user = g.current_user
    if user.get("role") != ROLE_ADMIN and existing.get("donor_id") != user["_id"]:
        return (
            jsonify({"error": "Forbidden", "message": "You can only modify your own batches."}),
            403,
        )

    now = utc_now()
    existing = refresh_batch_state(db, existing, now=now, persist=True)

    if existing.get("status") not in EDITABLE_BATCH_STATUSES:
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": f"Batches in status {existing.get('status')} cannot be edited.",
                }
            ),
            409,
        )

    payload = request.get_json(silent=True)
    updates, errors = validate_batch_update(payload, existing, now=now)
    if errors:
        return (
            jsonify(
                {
                    "error": "Validation error",
                    "message": "Please correct the highlighted batch fields.",
                    "fields": errors,
                }
            ),
            400,
        )

    old_status = existing.get("status")
    new_status = updates.get("status", old_status)
    updates["updated_at"] = now

    effective_safe_until = updates.get("safe_until", existing.get("safe_until"))
    effective_category = updates.get("category", existing.get("category"))
    effective_storage = updates.get("storage_condition", existing.get("storage_condition"))
    computed = calculate_urgency(
        effective_safe_until,
        effective_category,
        effective_storage,
        status=new_status,
        now=now,
    )
    updates["urgency_score"] = computed["urgency_score"]
    updates["urgency_level"] = computed["urgency_level"]
    updates["urgency_calculated_at"] = computed["urgency_calculated_at"]

    db[COLLECTION_FOOD_BATCHES].update_one({"_id": batch_oid}, {"$set": updates})
    updated = db[COLLECTION_FOOD_BATCHES].find_one({"_id": batch_oid})
    updated["remaining_minutes"] = computed["remaining_minutes"]
    updated["planning_window_minutes"] = computed["planning_window_minutes"]
    updated["is_expired"] = computed["is_expired"]

    if new_status != old_status:
        if new_status == STATUS_AVAILABLE:
            event_type = "BATCH_AVAILABLE"
            note = "Batch published and available for matching."
        elif new_status == STATUS_CANCELLED:
            event_type = "BATCH_CANCELLED"
            note = "Batch cancelled by donor."
        elif new_status == STATUS_DRAFT:
            event_type = "BATCH_UNPUBLISHED"
            note = "Batch moved back to draft."
        else:
            event_type = "BATCH_UPDATED"
            note = f"Batch status changed from {old_status} to {new_status}."
    else:
        event_type = "BATCH_UPDATED"
        changed_keys = ", ".join(
            sorted(
                k
                for k in updates
                if k
                not in {
                    "updated_at",
                    "urgency_score",
                    "urgency_level",
                    "urgency_calculated_at",
                }
            )
        )
        note = f"Batch details updated ({changed_keys})."

    db[COLLECTION_RESCUE_EVENTS].insert_one(
        {
            "batch_id": batch_oid,
            "offer_id": None,
            "event_type": event_type,
            "actor_id": user["_id"],
            "notes": note,
            "occurred_at": now,
        }
    )

    donor_names = _org_names_by_id([updated.get("donor_id")])
    return (
        jsonify(
            {
                "batch": serialize_batch(updated, donor_org_name=donor_names.get(updated.get("donor_id"))),
                "urgency_disclaimer": URGENCY_DISCLAIMER,
            }
        ),
        200,
    )


@batches_bp.get("/batches/<batch_id>/timeline")
@require_auth
def get_batch_timeline(batch_id: str):
    batch_oid = parse_object_id(batch_id)
    if batch_oid is None:
        return jsonify({"error": "Validation error", "message": "Invalid batch ID format."}), 400

    db = get_db()
    batch_doc = db[COLLECTION_FOOD_BATCHES].find_one({"_id": batch_oid})
    if batch_doc is None:
        return jsonify({"error": "Not found", "message": "Food batch not found."}), 404

    if not _can_view_batch(g.current_user, batch_doc):
        return (
            jsonify(
                {
                    "error": "Forbidden",
                    "message": "You do not have permission to view this batch timeline.",
                }
            ),
            403,
        )

    refresh_batch_state(db, batch_doc, now=utc_now(), persist=True)

    events = list(db[COLLECTION_RESCUE_EVENTS].find({"batch_id": batch_oid}).sort("occurred_at", 1))
    actor_names = _org_names_by_id([e.get("actor_id") for e in events])

    serialized = [
        serialize_rescue_event(e, actor_org_name=actor_names.get(e.get("actor_id"))) for e in events
    ]
    return jsonify({"batch_id": str(batch_oid), "events": serialized, "count": len(serialized)}), 200
