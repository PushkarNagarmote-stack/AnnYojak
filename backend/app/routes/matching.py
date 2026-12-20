from __future__ import annotations

from flask import Blueprint, current_app, g, jsonify, request

from app.db import get_db
from app.models.constants import COLLECTION_FOOD_BATCHES, ROLE_ADMIN, ROLE_DONOR
from app.services.matching_service import match_batch_in_db
from app.utils.auth import require_roles
from app.utils.serialization import parse_object_id, serialize_batch
from app.utils.time_utils import utc_now

matching_bp = Blueprint("matching", __name__)


@matching_bp.post("/batches/<batch_id>/matches")
@require_roles(ROLE_DONOR, ROLE_ADMIN)
def match_batch(batch_id: str):
    batch_oid = parse_object_id(batch_id)
    if batch_oid is None:
        return jsonify({"error": "Validation error", "message": "Invalid batch ID format."}), 400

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
                    "message": "You can only run matching for your own batches.",
                }
            ),
            403,
        )

    body = request.get_json(silent=True) or {}
    include_excluded = bool(body.get("include_excluded", True))

    weights = {
        "distance": current_app.config.get("MATCH_WEIGHT_DISTANCE", 0.35),
        "capacity": current_app.config.get("MATCH_WEIGHT_CAPACITY", 0.30),
        "time": current_app.config.get("MATCH_WEIGHT_TIME", 0.25),
        "availability": current_app.config.get("MATCH_WEIGHT_AVAILABILITY", 0.10),
    }

    refreshed, payload, status_code = match_batch_in_db(
        db,
        batch_doc,
        now=utc_now(),
        weights=weights,
        avg_speed_kmh=current_app.config.get("EST_AVG_SPEED_KMH", 20.0),
        handling_buffer_minutes=current_app.config.get("EST_HANDLING_BUFFER_MINUTES", 20.0),
        top_n=3,
        include_excluded=include_excluded,
    )

    if status_code != 200:
        return jsonify(payload), status_code

    return (
        jsonify(
            {
                "batch": serialize_batch(refreshed),
                **payload,
            }
        ),
        200,
    )
