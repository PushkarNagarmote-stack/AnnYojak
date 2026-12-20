from __future__ import annotations

from flask import Blueprint, current_app, g, jsonify, request

from app.db import get_db
from app.models.constants import COLLECTION_FOOD_BATCHES, ROLE_ADMIN, ROLE_DONOR
from app.services.ai_service import explain_match_result, get_ai_status, parse_listing_draft
from app.services.matching_service import match_batch_in_db
from app.utils.auth import require_auth, require_roles
from app.utils.serialization import parse_object_id
from app.utils.time_utils import utc_now

ai_bp = Blueprint("ai", __name__)


@ai_bp.get("/ai/status")
@require_auth
def ai_status():
    return jsonify(get_ai_status(current_app.config)), 200


@ai_bp.post("/ai/parse-listing")
@require_roles(ROLE_DONOR, ROLE_ADMIN)
def parse_listing():
    body = request.get_json(silent=True) or {}
    text = str(body.get("text") or "").strip()
    if len(text) < 5:
        return (
            jsonify(
                {
                    "error": "Validation error",
                    "message": "Enter a brief description of at least 5 characters.",
                }
            ),
            400,
        )
    if len(text) > 1000:
        return (
            jsonify(
                {
                    "error": "Validation error",
                    "message": "Description must be 1,000 characters or fewer.",
                }
            ),
            400,
        )

    result = parse_listing_draft(text, config=current_app.config, now=utc_now())
    return jsonify(result), 200


@ai_bp.post("/ai/explain-match")
@require_roles(ROLE_DONOR, ROLE_ADMIN)
def explain_match():
    body = request.get_json(silent=True) or {}
    batch_oid = parse_object_id(body.get("batch_id"))
    recipient_oid = parse_object_id(body.get("recipient_id"))
    if batch_oid is None or recipient_oid is None:
        return (
            jsonify(
                {
                    "error": "Validation error",
                    "message": "Valid batch_id and recipient_id are required.",
                }
            ),
            400,
        )

    db = get_db()
    batch_doc = db[COLLECTION_FOOD_BATCHES].find_one({"_id": batch_oid})
    if batch_doc is None:
        return jsonify({"error": "Not found", "message": "Food batch not found."}), 404

    user = g.current_user
    if user.get("role") != ROLE_ADMIN and batch_doc.get("donor_id") != user["_id"]:
        return (
            jsonify(
                {
                    "error": "Forbidden",
                    "message": "You can only request match explanations for your own batches.",
                }
            ),
            403,
        )

    weights = {
        "distance": current_app.config.get("MATCH_WEIGHT_DISTANCE", 0.35),
        "capacity": current_app.config.get("MATCH_WEIGHT_CAPACITY", 0.30),
        "time": current_app.config.get("MATCH_WEIGHT_TIME", 0.25),
        "availability": current_app.config.get("MATCH_WEIGHT_AVAILABILITY", 0.10),
    }

    # Authoritative deterministic matching always runs first — AI never decides eligibility or scores.
    refreshed, match_payload, status_code = match_batch_in_db(
        db,
        batch_doc,
        now=utc_now(),
        weights=weights,
        avg_speed_kmh=current_app.config.get("EST_AVG_SPEED_KMH", 20.0),
        handling_buffer_minutes=current_app.config.get("EST_HANDLING_BUFFER_MINUTES", 20.0),
        top_n=100,
        include_excluded=False,
    )
    if status_code != 200 or match_payload is None or refreshed is None:
        return jsonify(match_payload or {"error": "Conflict", "message": "Batch not eligible."}), status_code

    target_id = str(recipient_oid)
    entry = next((m for m in match_payload.get("matches", []) if m["recipient_id"] == target_id), None)
    if entry is None:
        return (
            jsonify(
                {
                    "error": "Conflict",
                    "message": "Recipient is not eligible for this batch; cannot explain match.",
                }
            ),
            409,
        )

    explanation = explain_match_result(refreshed, entry, config=current_app.config)
    return (
        jsonify(
            {
                "batch_id": str(batch_oid),
                "recipient_id": target_id,
                "match_score": entry["match_score"],
                "score_breakdown": entry["score_breakdown"],
                **explanation,
            }
        ),
        200,
    )
