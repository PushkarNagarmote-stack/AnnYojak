from __future__ import annotations

from datetime import datetime
from typing import Any

from flask import Blueprint, current_app, g, jsonify, request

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
    OFFER_STATUS_EXPIRED,
    OFFER_STATUS_OFFERED,
    OFFER_STATUS_DELIVERED,
    ROLE_ADMIN,
    ROLE_DONOR,
    ROLE_RECIPIENT,
    STATUS_ACCEPTED,
    STATUS_AVAILABLE,
    STATUS_COLLECTED,
    STATUS_DECLINED,
    STATUS_DELIVERED,
    STATUS_OFFERED,
)
from app.services.matching_service import match_batch_in_db
from app.services.urgency_service import is_batch_expired, refresh_batch_state
from app.utils.auth import require_roles
from app.utils.serialization import parse_object_id, serialize_batch, serialize_offer
from app.utils.time_utils import utc_now

offers_bp = Blueprint("offers", __name__)

OFFERABLE_BATCH_STATUSES = {STATUS_AVAILABLE, STATUS_OFFERED, STATUS_DECLINED}


def _users_summary_map(user_ids: list) -> dict:
    unique_ids = [uid for uid in set(user_ids) if uid is not None]
    if not unique_ids:
        return {}
    db = get_db()
    docs = db[COLLECTION_USERS].find(
        {"_id": {"$in": unique_ids}},
        {"organization_name": 1, "location.address_label": 1},
    )
    return {
        doc["_id"]: {
            "organization_name": doc.get("organization_name"),
            "address_label": (doc.get("location") or {}).get("address_label"),
        }
        for doc in docs
    }


def _log_event(
    db: Any,
    *,
    batch_id: Any,
    offer_id: Any,
    event_type: str,
    actor_id: Any,
    notes: str,
    occurred_at: datetime,
) -> None:
    db[COLLECTION_RESCUE_EVENTS].insert_one(
        {
            "batch_id": batch_id,
            "offer_id": offer_id,
            "event_type": event_type,
            "actor_id": actor_id,
            "notes": notes,
            "occurred_at": occurred_at,
        }
    )


@offers_bp.post("/batches/<batch_id>/offers")
@require_roles(ROLE_DONOR, ROLE_ADMIN)
def create_offer(batch_id: str):
    batch_oid = parse_object_id(batch_id)
    if batch_oid is None:
        return jsonify({"error": "Validation error", "message": "Invalid batch ID format."}), 400

    body = request.get_json(silent=True) or {}
    recipient_oid = parse_object_id(body.get("recipient_id"))
    if recipient_oid is None:
        return jsonify({"error": "Validation error", "message": "Valid recipient_id is required."}), 400

    db = get_db()
    batch_doc = db[COLLECTION_FOOD_BATCHES].find_one({"_id": batch_oid})
    if batch_doc is None:
        return jsonify({"error": "Not found", "message": "Food batch not found."}), 404

    user = g.current_user
    if user.get("role") != ROLE_ADMIN and batch_doc.get("donor_id") != user["_id"]:
        return (
            jsonify({"error": "Forbidden", "message": "You can only send offers for your own batches."}),
            403,
        )

    now = utc_now()
    refreshed = refresh_batch_state(db, batch_doc, now=now, persist=True)
    if is_batch_expired(refreshed, now=now):
        return (
            jsonify({"error": "Conflict", "message": "Expired batches cannot receive new offers."}),
            409,
        )
    if refreshed.get("status") not in OFFERABLE_BATCH_STATUSES:
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": f"Batches in status {refreshed.get('status')} cannot receive new offers.",
                }
            ),
            409,
        )

    existing_open = db[COLLECTION_OFFERS].find_one(
        {
            "batch_id": batch_oid,
            "recipient_id": recipient_oid,
            "status": OFFER_STATUS_OFFERED,
        }
    )
    if existing_open is not None:
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": "An open offer already exists for this batch and recipient.",
                }
            ),
            409,
        )

    # Re-evaluate deterministically server-side; never trust client-provided match scores.
    weights = {
        "distance": current_app.config.get("MATCH_WEIGHT_DISTANCE", 0.35),
        "capacity": current_app.config.get("MATCH_WEIGHT_CAPACITY", 0.30),
        "time": current_app.config.get("MATCH_WEIGHT_TIME", 0.25),
        "availability": current_app.config.get("MATCH_WEIGHT_AVAILABILITY", 0.10),
    }
    refreshed, match_payload, match_status = match_batch_in_db(
        db,
        refreshed,
        now=now,
        weights=weights,
        avg_speed_kmh=current_app.config.get("EST_AVG_SPEED_KMH", 20.0),
        handling_buffer_minutes=current_app.config.get("EST_HANDLING_BUFFER_MINUTES", 20.0),
        top_n=100,
        include_excluded=True,
    )
    if match_status != 200 or match_payload is None:
        return jsonify(match_payload or {"error": "Conflict", "message": "Batch not eligible."}), match_status

    target_id_str = str(recipient_oid)
    matched_entry = next(
        (m for m in match_payload.get("matches", []) if m["recipient_id"] == target_id_str),
        None,
    )
    if matched_entry is None:
        excluded_entry = next(
            (e for e in match_payload.get("excluded", []) if e["recipient_id"] == target_id_str),
            None,
        )
        reason_text = (
            "; ".join(excluded_entry["reasons"])
            if excluded_entry
            else "Recipient organization does not exist or is not eligible."
        )
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": f"Cannot send offer: {reason_text}",
                }
            ),
            409,
        )

    offer_doc = {
        "batch_id": batch_oid,
        "recipient_id": recipient_oid,
        "match_score": matched_entry["match_score"],
        "score_breakdown": matched_entry["score_breakdown"],
        "distance_km": matched_entry["distance_km"],
        "estimated_pickup_minutes": matched_entry["estimated_pickup_minutes"],
        "status": OFFER_STATUS_OFFERED,
        "offered_at": now,
        "responded_at": None,
        "decline_reason": None,
    }
    insert_res = db[COLLECTION_OFFERS].insert_one(offer_doc)
    offer_doc["_id"] = insert_res.inserted_id

    if refreshed.get("status") != STATUS_OFFERED:
        db[COLLECTION_FOOD_BATCHES].update_one(
            {"_id": batch_oid},
            {"$set": {"status": STATUS_OFFERED, "updated_at": now}},
        )
        refreshed["status"] = STATUS_OFFERED

    _log_event(
        db,
        batch_id=batch_oid,
        offer_id=offer_doc["_id"],
        event_type="OFFER_CREATED",
        actor_id=user["_id"],
        notes=(
            f"Offer sent to {matched_entry['organization_name']} "
            f"(match score {matched_entry['match_score']}/100, ~{matched_entry['distance_km']:.1f} km)."
        ),
        occurred_at=now,
    )

    serialized_offer = serialize_offer(offer_doc)
    serialized_offer["recipient_organization_name"] = matched_entry["organization_name"]
    serialized_offer["distance_km"] = matched_entry["distance_km"]

    return (
        jsonify(
            {
                "offer": serialized_offer,
                "batch": serialize_batch(refreshed),
            }
        ),
        201,
    )


@offers_bp.get("/batches/<batch_id>/offers")
@require_roles(ROLE_DONOR, ROLE_ADMIN)
def list_batch_offers(batch_id: str):
    batch_oid = parse_object_id(batch_id)
    if batch_oid is None:
        return jsonify({"error": "Validation error", "message": "Invalid batch ID format."}), 400

    db = get_db()
    batch_doc = db[COLLECTION_FOOD_BATCHES].find_one({"_id": batch_oid})
    if batch_doc is None:
        return jsonify({"error": "Not found", "message": "Food batch not found."}), 404

    user = g.current_user
    if user.get("role") != ROLE_ADMIN and batch_doc.get("donor_id") != user["_id"]:
        return jsonify({"error": "Forbidden", "message": "You do not have permission to view these offers."}), 403

    refresh_batch_state(db, batch_doc, now=utc_now(), persist=True)

    offers = list(db[COLLECTION_OFFERS].find({"batch_id": batch_oid}).sort("offered_at", -1))
    rec_map = _users_summary_map([o.get("recipient_id") for o in offers])
    items = []
    for o in offers:
        data = serialize_offer(o)
        rec_info = rec_map.get(o.get("recipient_id")) or {}
        data["recipient_organization_name"] = rec_info.get("organization_name")
        data["recipient_address_label"] = rec_info.get("address_label")
        data["distance_km"] = o.get("distance_km")
        data["estimated_pickup_minutes"] = o.get("estimated_pickup_minutes")
        items.append(data)

    return jsonify({"offers": items, "count": len(items)}), 200


@offers_bp.get("/recipients/offers")
@require_roles(ROLE_RECIPIENT, ROLE_ADMIN)
def list_recipient_offers():
    db = get_db()
    user = g.current_user
    now = utc_now()

    query: dict[str, Any] = {}
    if user.get("role") == ROLE_RECIPIENT:
        query["recipient_id"] = user["_id"]
    else:
        rec_filter = request.args.get("recipient_id")
        if rec_filter:
            rec_oid = parse_object_id(rec_filter)
            if rec_oid is None:
                return jsonify({"error": "Validation error", "message": "Invalid recipient_id."}), 400
            query["recipient_id"] = rec_oid

    offers = list(db[COLLECTION_OFFERS].find(query))
    batch_ids = list({o["batch_id"] for o in offers if o.get("batch_id")})
    raw_batches = list(db[COLLECTION_FOOD_BATCHES].find({"_id": {"$in": batch_ids}}))

    refreshed_batches: dict[Any, dict[str, Any]] = {}
    for b in raw_batches:
        refreshed_batches[b["_id"]] = refresh_batch_state(db, b, now=now, persist=True)

    # Re-read offers whose status may have flipped to EXPIRED during batch refresh.
    if batch_ids:
        offers = list(db[COLLECTION_OFFERS].find(query))

    status_filter = str(request.args.get("status") or "").strip().upper()
    if status_filter:
        offers = [o for o in offers if o.get("status") == status_filter]

    donor_map = _users_summary_map([b.get("donor_id") for b in refreshed_batches.values()])
    rec_map = _users_summary_map([o.get("recipient_id") for o in offers])

    items = []
    for o in offers:
        b = refreshed_batches.get(o.get("batch_id"))
        data = serialize_offer(o)
        data["distance_km"] = o.get("distance_km")
        data["estimated_pickup_minutes"] = o.get("estimated_pickup_minutes")
        rec_info = rec_map.get(o.get("recipient_id")) or {}
        data["recipient_organization_name"] = rec_info.get("organization_name")
        if b is not None:
            donor_info = donor_map.get(b.get("donor_id")) or {}
            data["batch"] = serialize_batch(b, donor_org_name=donor_info.get("organization_name"))
        else:
            data["batch"] = None
        items.append(data)

    active_order = {
        OFFER_STATUS_OFFERED: 0,
        OFFER_STATUS_ACCEPTED: 1,
        OFFER_STATUS_COLLECTED: 2,
        OFFER_STATUS_DELIVERED: 3,
        OFFER_STATUS_DECLINED: 4,
        OFFER_STATUS_CANCELLED: 5,
        OFFER_STATUS_EXPIRED: 6,
    }
    items.sort(
        key=lambda item: (
            active_order.get(item["status"], 9),
            -(item["batch"]["urgency_score"] if item.get("batch") and item["batch"].get("urgency_score") is not None else -1),
            item["batch"]["safe_until"] if item.get("batch") and item["batch"].get("safe_until") else "9999",
        )
    )

    return jsonify({"offers": items, "count": len(items)}), 200


@offers_bp.patch("/offers/<offer_id>/respond")
@require_roles(ROLE_RECIPIENT, ROLE_ADMIN)
def respond_to_offer(offer_id: str):
    offer_oid = parse_object_id(offer_id)
    if offer_oid is None:
        return jsonify({"error": "Validation error", "message": "Invalid offer ID format."}), 400

    body = request.get_json(silent=True) or {}
    action = str(body.get("action") or "").strip().upper()
    if action not in {"ACCEPT", "DECLINE"}:
        return jsonify({"error": "Validation error", "message": "action must be ACCEPT or DECLINE."}), 400

    decline_reason = str(body.get("decline_reason") or "").strip()
    if len(decline_reason) > 300:
        return jsonify({"error": "Validation error", "message": "decline_reason must be 300 characters or fewer."}), 400

    db = get_db()
    offer = db[COLLECTION_OFFERS].find_one({"_id": offer_oid})
    if offer is None:
        return jsonify({"error": "Not found", "message": "Offer not found."}), 404

    user = g.current_user
    if user.get("role") != ROLE_ADMIN and offer.get("recipient_id") != user["_id"]:
        return jsonify({"error": "Forbidden", "message": "You can only respond to your own offers."}), 403

    batch = db[COLLECTION_FOOD_BATCHES].find_one({"_id": offer["batch_id"]})
    if batch is None:
        return jsonify({"error": "Not found", "message": "Associated food batch not found."}), 404

    now = utc_now()
    refreshed = refresh_batch_state(db, batch, now=now, persist=True)
    offer = db[COLLECTION_OFFERS].find_one({"_id": offer_oid})

    if offer["status"] != OFFER_STATUS_OFFERED:
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": f"Offer is in status {offer['status']} and can no longer be responded to.",
                }
            ),
            409,
        )

    if is_batch_expired(refreshed, now=now):
        return (
            jsonify({"error": "Conflict", "message": "This batch has expired and the offer is closed."}),
            409,
        )

    rec_user = db[COLLECTION_USERS].find_one({"_id": offer["recipient_id"]}, {"organization_name": 1, "is_active": 1})
    rec_name = (rec_user or {}).get("organization_name") or "Recipient"

    if action == "DECLINE":
        db[COLLECTION_OFFERS].update_one(
            {"_id": offer_oid, "status": OFFER_STATUS_OFFERED},
            {
                "$set": {
                    "status": OFFER_STATUS_DECLINED,
                    "responded_at": now,
                    "decline_reason": decline_reason or None,
                }
            },
        )
        remaining_open = db[COLLECTION_OFFERS].count_documents(
            {"batch_id": batch["_id"], "status": OFFER_STATUS_OFFERED}
        )
        if remaining_open == 0 and refreshed.get("status") == STATUS_OFFERED:
            db[COLLECTION_FOOD_BATCHES].update_one(
                {"_id": batch["_id"], "status": STATUS_OFFERED},
                {"$set": {"status": STATUS_AVAILABLE, "updated_at": now}},
            )
            refreshed["status"] = STATUS_AVAILABLE

        note = f"Offer declined by {rec_name}."
        if decline_reason:
            note += f" Reason: {decline_reason}"
        _log_event(
            db,
            batch_id=batch["_id"],
            offer_id=offer_oid,
            event_type="OFFER_DECLINED",
            actor_id=user["_id"],
            notes=note,
            occurred_at=now,
        )

        updated_offer = db[COLLECTION_OFFERS].find_one({"_id": offer_oid})
        return jsonify({"offer": serialize_offer(updated_offer), "batch": serialize_batch(refreshed)}), 200

    # ACCEPT path — atomic capacity reservation + conditional batch lock against double acceptance.
    if not (rec_user and rec_user.get("is_active", False)):
        return jsonify({"error": "Conflict", "message": "Recipient account is inactive."}), 409

    if refreshed.get("status") != STATUS_OFFERED:
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": f"Batch is already in status {refreshed.get('status')} and cannot be accepted.",
                }
            ),
            409,
        )

    batch_qty = float(refreshed.get("quantity") or 0)
    cap_res = db[COLLECTION_RECIPIENT_PROFILES].update_one(
        {
            "user_id": offer["recipient_id"],
            "capacity_unit": refreshed.get("unit"),
            "capacity_available": {"$gte": batch_qty},
        },
        {
            "$inc": {"capacity_available": -batch_qty},
            "$set": {"updated_at": now},
        },
    )
    if cap_res.matched_count == 0:
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": "Insufficient compatible available capacity to accept this batch.",
                }
            ),
            409,
        )

    batch_res = db[COLLECTION_FOOD_BATCHES].update_one(
        {"_id": batch["_id"], "status": STATUS_OFFERED},
        {"$set": {"status": STATUS_ACCEPTED, "updated_at": now}},
    )
    if batch_res.matched_count == 0:
        # Roll back reserved capacity if another offer accepted concurrently.
        db[COLLECTION_RECIPIENT_PROFILES].update_one(
            {"user_id": offer["recipient_id"]},
            {"$inc": {"capacity_available": batch_qty}, "$set": {"updated_at": now}},
        )
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": "Batch was already accepted or modified by another action.",
                }
            ),
            409,
        )

    db[COLLECTION_OFFERS].update_one(
        {"_id": offer_oid, "status": OFFER_STATUS_OFFERED},
        {"$set": {"status": OFFER_STATUS_ACCEPTED, "responded_at": now}},
    )
    # Cancel any competing open offers for the same batch.
    db[COLLECTION_OFFERS].update_many(
        {
            "batch_id": batch["_id"],
            "_id": {"$ne": offer_oid},
            "status": OFFER_STATUS_OFFERED,
        },
        {"$set": {"status": OFFER_STATUS_CANCELLED, "responded_at": now}},
    )

    _log_event(
        db,
        batch_id=batch["_id"],
        offer_id=offer_oid,
        event_type="OFFER_ACCEPTED",
        actor_id=user["_id"],
        notes=(
            f"Offer accepted by {rec_name}. Reserved {refreshed['quantity']} {refreshed['unit']} "
            "from available recipient capacity."
        ),
        occurred_at=now,
    )

    updated_offer = db[COLLECTION_OFFERS].find_one({"_id": offer_oid})
    updated_batch = refresh_batch_state(
        db,
        db[COLLECTION_FOOD_BATCHES].find_one({"_id": batch["_id"]}),
        now=now,
        persist=False,
    )
    return jsonify({"offer": serialize_offer(updated_offer), "batch": serialize_batch(updated_batch)}), 200


@offers_bp.patch("/offers/<offer_id>/status")
@require_roles(ROLE_RECIPIENT, ROLE_ADMIN)
def advance_offer_status(offer_id: str):
    offer_oid = parse_object_id(offer_id)
    if offer_oid is None:
        return jsonify({"error": "Validation error", "message": "Invalid offer ID format."}), 400

    body = request.get_json(silent=True) or {}
    next_status = str(body.get("status") or "").strip().upper()
    notes = str(body.get("notes") or "").strip()
    if len(notes) > 400:
        return jsonify({"error": "Validation error", "message": "notes must be 400 characters or fewer."}), 400

    allowed_transitions = {
        OFFER_STATUS_ACCEPTED: (OFFER_STATUS_COLLECTED, STATUS_COLLECTED, "BATCH_COLLECTED"),
        OFFER_STATUS_COLLECTED: (OFFER_STATUS_DELIVERED, STATUS_DELIVERED, "BATCH_DELIVERED"),
    }

    db = get_db()
    offer = db[COLLECTION_OFFERS].find_one({"_id": offer_oid})
    if offer is None:
        return jsonify({"error": "Not found", "message": "Offer not found."}), 404

    user = g.current_user
    if user.get("role") != ROLE_ADMIN and offer.get("recipient_id") != user["_id"]:
        return jsonify({"error": "Forbidden", "message": "You can only update your own accepted offers."}), 403

    batch = db[COLLECTION_FOOD_BATCHES].find_one({"_id": offer["batch_id"]})
    if batch is None:
        return jsonify({"error": "Not found", "message": "Associated food batch not found."}), 404

    now = utc_now()
    refreshed = refresh_batch_state(db, batch, now=now, persist=True)
    offer = db[COLLECTION_OFFERS].find_one({"_id": offer_oid})

    transition = allowed_transitions.get(offer["status"])
    if transition is None or next_status != transition[0]:
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": f"Invalid offer status transition: {offer['status']} -> {next_status}.",
                }
            ),
            409,
        )

    expected_next_offer, next_batch_status, event_type = transition

    # Do not allow marking pickup/collection on an expired batch.
    if expected_next_offer == OFFER_STATUS_COLLECTED and is_batch_expired(refreshed, now=now):
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": "Cannot mark expired batch as collected.",
                }
            ),
            409,
        )

    db[COLLECTION_OFFERS].update_one(
        {"_id": offer_oid, "status": offer["status"]},
        {"$set": {"status": expected_next_offer}},
    )
    db[COLLECTION_FOOD_BATCHES].update_one(
        {"_id": batch["_id"]},
        {"$set": {"status": next_batch_status, "updated_at": now}},
    )

    rec_user = db[COLLECTION_USERS].find_one({"_id": offer["recipient_id"]}, {"organization_name": 1})
    rec_name = (rec_user or {}).get("organization_name") or "Recipient"
    default_note = (
        f"Food batch collected by {rec_name}."
        if expected_next_offer == OFFER_STATUS_COLLECTED
        else f"Food batch delivered to recipients by {rec_name}."
    )
    _log_event(
        db,
        batch_id=batch["_id"],
        offer_id=offer_oid,
        event_type=event_type,
        actor_id=user["_id"],
        notes=notes or default_note,
        occurred_at=now,
    )

    updated_offer = db[COLLECTION_OFFERS].find_one({"_id": offer_oid})
    updated_batch = refresh_batch_state(
        db,
        db[COLLECTION_FOOD_BATCHES].find_one({"_id": batch["_id"]}),
        now=now,
        persist=False,
    )
    return jsonify({"offer": serialize_offer(updated_offer), "batch": serialize_batch(updated_batch)}), 200
