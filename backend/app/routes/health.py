from __future__ import annotations

from flask import Blueprint, current_app, jsonify

from app.db import check_mongo_connection
from app.utils.time_utils import utc_iso

health_bp = Blueprint("health", __name__)


@health_bp.get("/health")
def get_health():
    db_status = check_mongo_connection(current_app)
    overall_status = "ok" if db_status["connected"] else "degraded"

    return (
        jsonify(
            {
                "service": current_app.config.get("APP_NAME", "AnnYojak API"),
                "status": overall_status,
                "timestamp": utc_iso(),
                "demo_mode": bool(current_app.config.get("DEMO_MODE", False)),
                "database": db_status,
            }
        ),
        200,
    )
