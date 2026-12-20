from __future__ import annotations

from datetime import datetime
from typing import Any

from pymongo.database import Database

from app.models.constants import (
    CATEGORY_BAKERY,
    CATEGORY_COOKED_MEALS,
    CATEGORY_DAIRY,
    CATEGORY_PACKAGED_DRY,
    CATEGORY_PRODUCE,
    COLLECTION_FOOD_BATCHES,
    COLLECTION_OFFERS,
    COLLECTION_RESCUE_EVENTS,
    OFFER_STATUS_EXPIRED,
    OFFER_STATUS_OFFERED,
    STATUS_ACCEPTED,
    STATUS_AVAILABLE,
    STATUS_CANCELLED,
    STATUS_COLLECTED,
    STATUS_DECLINED,
    STATUS_DELIVERED,
    STATUS_DRAFT,
    STATUS_EXPIRED,
    STATUS_OFFERED,
    STORAGE_AMBIENT,
    STORAGE_CHILLED,
    STORAGE_FROZEN,
    STORAGE_HOT_HELD,
)
from app.utils.time_utils import utc_now
from app.validators.batch_validator import parse_iso_datetime

# Configurable provisional planning windows (minutes) by food category.
# NOTE: These are redistribution-priority planning assumptions, NOT food-safety certification.
BASE_PLANNING_WINDOWS_MINUTES: dict[str, int] = {
    CATEGORY_COOKED_MEALS: 360,   # 6 hours
    CATEGORY_DAIRY: 720,          # 12 hours
    CATEGORY_BAKERY: 1440,        # 24 hours
    CATEGORY_PRODUCE: 2160,       # 36 hours
    CATEGORY_PACKAGED_DRY: 4320,  # 72 hours
}

# Storage pressure multipliers applied to base time urgency (riskier storage escalates faster).
STORAGE_URGENCY_MULTIPLIERS: dict[str, float] = {
    STORAGE_AMBIENT: 1.2,
    STORAGE_HOT_HELD: 1.0,
    STORAGE_CHILLED: 0.9,
    STORAGE_FROZEN: 0.75,
}

DEFAULT_PLANNING_WINDOW_MINUTES = 720

URGENCY_LOW = "LOW"
URGENCY_MEDIUM = "MEDIUM"
URGENCY_HIGH = "HIGH"
URGENCY_CRITICAL = "CRITICAL"
URGENCY_EXPIRED = "EXPIRED"
VALID_URGENCY_LEVELS = (
    URGENCY_LOW,
    URGENCY_MEDIUM,
    URGENCY_HIGH,
    URGENCY_CRITICAL,
    URGENCY_EXPIRED,
)

# Statuses that automatically transition to EXPIRED once safe_until <= now.
EXPIRABLE_BATCH_STATUSES = {
    STATUS_DRAFT,
    STATUS_AVAILABLE,
    STATUS_OFFERED,
    STATUS_ACCEPTED,
    STATUS_DECLINED,
}

TERMINAL_NON_EXPIRED_STATUSES = {STATUS_DELIVERED, STATUS_CANCELLED}

URGENCY_DISCLAIMER = (
    "Urgency scores are deterministic redistribution-priority planning indicators, "
    "not food-safety certification."
)


def get_planning_window_minutes(category: str | None, _storage_condition: str | None = None) -> int:
    return BASE_PLANNING_WINDOWS_MINUTES.get(
        str(category or "").strip().lower(),
        DEFAULT_PLANNING_WINDOW_MINUTES,
    )


def get_storage_urgency_multiplier(storage_condition: str | None) -> float:
    return STORAGE_URGENCY_MULTIPLIERS.get(
        str(storage_condition or "").strip().lower(),
        1.0,
    )


def get_urgency_rules_payload() -> dict[str, Any]:
    return {
        "base_planning_windows_minutes": BASE_PLANNING_WINDOWS_MINUTES,
        "storage_urgency_multipliers": STORAGE_URGENCY_MULTIPLIERS,
        "default_planning_window_minutes": DEFAULT_PLANNING_WINDOW_MINUTES,
        "formula": "clamp(100 * (1 - remaining_minutes / planning_window_minutes) * storage_multiplier, 0, 100)",
        "bands": [
            {"level": URGENCY_LOW, "min_score": 0, "max_score": 24},
            {"level": URGENCY_MEDIUM, "min_score": 25, "max_score": 49},
            {"level": URGENCY_HIGH, "min_score": 50, "max_score": 74},
            {"level": URGENCY_CRITICAL, "min_score": 75, "max_score": 100},
        ],
        "disclaimer": URGENCY_DISCLAIMER,
    }


def score_to_level(score: int) -> str:
    if score <= 24:
        return URGENCY_LOW
    if score <= 49:
        return URGENCY_MEDIUM
    if score <= 74:
        return URGENCY_HIGH
    return URGENCY_CRITICAL


def is_batch_past_deadline(batch_doc: dict[str, Any], now: datetime | None = None) -> bool:
    current = now or utc_now()
    safe_until = parse_iso_datetime(batch_doc.get("safe_until"))
    if safe_until is None:
        return True
    return safe_until <= current


def calculate_urgency(
    safe_until: datetime | str | None,
    category: str | None,
    storage_condition: str | None,
    *,
    status: str | None = None,
    now: datetime | None = None,
) -> dict[str, Any]:
    current = now or utc_now()
    safe_dt = parse_iso_datetime(safe_until)
    window = get_planning_window_minutes(category, storage_condition)

    if status in TERMINAL_NON_EXPIRED_STATUSES:
        return {
            "urgency_score": None,
            "urgency_level": None,
            "remaining_minutes": None,
            "planning_window_minutes": window,
            "is_expired": False,
            "urgency_calculated_at": current,
        }

    if status == STATUS_EXPIRED or safe_dt is None or safe_dt <= current:
        return {
            "urgency_score": 100,
            "urgency_level": URGENCY_EXPIRED,
            "remaining_minutes": 0.0,
            "planning_window_minutes": window,
            "is_expired": True,
            "urgency_calculated_at": current,
        }

    remaining_minutes = max(0.0, (safe_dt - current).total_seconds() / 60.0)
    base_score = max(0.0, 100.0 * (1.0 - (remaining_minutes / float(window))))
    multiplier = get_storage_urgency_multiplier(storage_condition)
    raw_score = base_score * multiplier
    clamped_score = int(round(max(0.0, min(100.0, raw_score))))
    level = score_to_level(clamped_score)

    return {
        "urgency_score": clamped_score,
        "urgency_level": level,
        "remaining_minutes": round(remaining_minutes, 1),
        "planning_window_minutes": window,
        "is_expired": False,
        "urgency_calculated_at": current,
    }


def refresh_batch_state(
    db: Database[dict[str, Any]],
    batch_doc: dict[str, Any],
    *,
    now: datetime | None = None,
    persist: bool = True,
) -> dict[str, Any]:
    """Recalculate urgency and enforce backend expiry on a batch document."""
    current = now or utc_now()
    status = batch_doc.get("status")
    past_deadline = is_batch_past_deadline(batch_doc, now=current)
    transitioned_to_expired = False

    if status in EXPIRABLE_BATCH_STATUSES and past_deadline:
        next_status = STATUS_EXPIRED
        transitioned_to_expired = True
    else:
        next_status = status

    computed = calculate_urgency(
        batch_doc.get("safe_until"),
        batch_doc.get("category"),
        batch_doc.get("storage_condition"),
        status=next_status,
        now=current,
    )

    if persist and batch_doc.get("_id") is not None:
        update_fields: dict[str, Any] = {}
        if transitioned_to_expired:
            update_fields["status"] = STATUS_EXPIRED
            update_fields["updated_at"] = current
        if (
            batch_doc.get("urgency_score") != computed["urgency_score"]
            or batch_doc.get("urgency_level") != computed["urgency_level"]
            or transitioned_to_expired
        ):
            update_fields["urgency_score"] = computed["urgency_score"]
            update_fields["urgency_level"] = computed["urgency_level"]
            update_fields["urgency_calculated_at"] = current

        if update_fields:
            db[COLLECTION_FOOD_BATCHES].update_one(
                {"_id": batch_doc["_id"]},
                {"$set": update_fields},
            )

        if transitioned_to_expired:
            expired_offers_result = db[COLLECTION_OFFERS].update_many(
                {"batch_id": batch_doc["_id"], "status": OFFER_STATUS_OFFERED},
                {"$set": {"status": OFFER_STATUS_EXPIRED, "responded_at": current}},
            )
            offer_note = (
                f" Also expired {expired_offers_result.modified_count} open offer(s)."
                if expired_offers_result.modified_count
                else ""
            )
            db[COLLECTION_RESCUE_EVENTS].insert_one(
                {
                    "batch_id": batch_doc["_id"],
                    "offer_id": None,
                    "event_type": "BATCH_EXPIRED",
                    "actor_id": None,
                    "notes": (
                        "Safe-consumption deadline passed; batch automatically marked EXPIRED "
                        f"and locked from offers/matching.{offer_note}"
                    ),
                    "occurred_at": current,
                }
            )

    refreshed = dict(batch_doc)
    refreshed["status"] = next_status
    refreshed["urgency_score"] = computed["urgency_score"]
    refreshed["urgency_level"] = computed["urgency_level"]
    refreshed["urgency_calculated_at"] = computed["urgency_calculated_at"]
    refreshed["remaining_minutes"] = computed["remaining_minutes"]
    refreshed["planning_window_minutes"] = computed["planning_window_minutes"]
    refreshed["is_expired"] = computed["is_expired"]
    return refreshed


def is_batch_expired(batch_doc: dict[str, Any], now: datetime | None = None) -> bool:
    """Authoritative check used by matching and offer endpoints."""
    if batch_doc.get("status") == STATUS_EXPIRED:
        return True
    if batch_doc.get("status") in TERMINAL_NON_EXPIRED_STATUSES:
        return False
    return is_batch_past_deadline(batch_doc, now=now)
