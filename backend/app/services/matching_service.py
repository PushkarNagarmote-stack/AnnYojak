from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pymongo.database import Database

from app.models.constants import (
    COLLECTION_RECIPIENT_PROFILES,
    COLLECTION_USERS,
    ROLE_RECIPIENT,
    STATUS_AVAILABLE,
    STATUS_DECLINED,
    STATUS_OFFERED,
)
from app.services.urgency_service import is_batch_expired, refresh_batch_state
from app.utils.geo_utils import extract_valid_coordinates, haversine_km
from app.utils.time_utils import utc_now

MATCHABLE_BATCH_STATUSES = {STATUS_AVAILABLE, STATUS_OFFERED, STATUS_DECLINED}

DEFAULT_WEIGHTS = {
    "distance": 0.35,
    "capacity": 0.30,
    "time": 0.25,
    "availability": 0.10,
}

# Fixed-offset fallbacks for environments without IANA tzdata (e.g. minimal Windows venv).
_FALLBACK_TIMEZONES: dict[str, timezone] = {
    "UTC": timezone.utc,
    "Asia/Kolkata": timezone(timedelta(hours=5, minutes=30), name="IST"),
    "Asia/Calcutta": timezone(timedelta(hours=5, minutes=30), name="IST"),
}

PLANNING_ESTIMATE_DISCLAIMER = (
    "Distances use Haversine straight-line calculation and pickup times use a configurable "
    "average speed plus handling buffer — planning estimates only, not live routing ETAs. "
    "Weights are initial assumptions, not scientifically validated weights."
)


def _clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, value))


def resolve_timezone(tz_name: str | None) -> timezone | ZoneInfo:
    name = str(tz_name or "UTC").strip() or "UTC"
    try:
        return ZoneInfo(name)
    except ZoneInfoNotFoundError:
        return _FALLBACK_TIMEZONES.get(name, timezone.utc)


def _parse_hhmm(value: Any) -> int | None:
    if not isinstance(value, str):
        return None
    parts = value.strip().split(":")
    if len(parts) != 2:
        return None
    try:
        hour = int(parts[0])
        minute = int(parts[1])
    except ValueError:
        return None
    if not (0 <= hour <= 23 and 0 <= minute <= 59):
        return None
    return hour * 60 + minute


def _check_window(
    dt_utc: datetime,
    tz_obj: timezone | ZoneInfo,
    start_str: Any,
    end_str: Any,
    allowed_days: list[int] | None = None,
) -> tuple[bool, float]:
    """Return (is_open, minutes_until_close)."""
    start_min = _parse_hhmm(start_str)
    end_min = _parse_hhmm(end_str)
    if start_min is None or end_min is None:
        return False, 0.0

    local_dt = dt_utc.astimezone(tz_obj)
    current_min = local_dt.hour * 60 + local_dt.minute + (local_dt.second / 60.0)

    if allowed_days is not None and local_dt.weekday() not in allowed_days:
        return False, 0.0

    if start_min == end_min:
        # Treat equal start/end (e.g. 00:00–00:00) as 24-hour open.
        return True, 1440.0

    if start_min < end_min:
        if start_min <= current_min < end_min:
            return True, float(end_min) - current_min
        return False, 0.0

    # Overnight window (e.g. 22:00 -> 04:00)
    if current_min >= start_min:
        return True, (1440.0 - current_min) + float(end_min)
    if current_min < end_min:
        return True, float(end_min) - current_min
    return False, 0.0


def _normalize_weights(weights: dict[str, float] | None) -> dict[str, float]:
    raw = {**DEFAULT_WEIGHTS, **(weights or {})}
    cleaned = {k: max(0.0, float(raw[k])) for k in ("distance", "capacity", "time", "availability")}
    total = sum(cleaned.values())
    if total <= 0:
        return dict(DEFAULT_WEIGHTS)
    return {k: round(v / total, 4) for k, v in cleaned.items()}


def _build_match_reasons(
    *,
    org_name: str,
    distance_km: float,
    max_distance_km: float,
    batch_qty: float,
    capacity_available: float,
    unit: str,
    estimated_pickup_minutes: float,
    remaining_minutes: float,
    minutes_until_close: float,
) -> list[str]:
    reasons: list[str] = []
    slack = max(0.0, remaining_minutes - estimated_pickup_minutes)
    utilization_pct = round((batch_qty / capacity_available) * 100) if capacity_available > 0 else 0

    reasons.append(
        f"Approx. {distance_km:.1f} km away (within {max_distance_km:.0f} km max pickup range)."
    )
    reasons.append(
        f"Has {capacity_available:g} {unit} available capacity for {batch_qty:g} {unit} "
        f"({utilization_pct}% capacity fit)."
    )
    reasons.append(
        f"Estimated pickup ~{round(estimated_pickup_minutes)} min leaves ~{round(slack)} min buffer "
        f"before deadline ({round(remaining_minutes)} min remaining)."
    )
    reasons.append(
        f"Open and accepting collections (~{round(minutes_until_close)} min left in window after arrival)."
    )
    return reasons


def evaluate_recipients_for_batch(
    batch_doc: dict[str, Any],
    candidates: list[tuple[dict[str, Any], dict[str, Any] | None]],
    *,
    now: datetime | None = None,
    weights: dict[str, float] | None = None,
    avg_speed_kmh: float = 20.0,
    handling_buffer_minutes: float = 20.0,
    top_n: int = 3,
    include_excluded: bool = True,
) -> dict[str, Any]:
    """Deterministically filter before scoring and return up to top_n eligible matches."""
    current = now or utc_now()
    w = _normalize_weights(weights)
    speed = max(1.0, float(avg_speed_kmh))
    buffer_min = max(0.0, float(handling_buffer_minutes))

    batch_coords = extract_valid_coordinates(batch_doc.get("pickup_location"))
    batch_qty = float(batch_doc.get("quantity") or 0)
    batch_unit = str(batch_doc.get("unit") or "").strip().lower()
    remaining_minutes = float(batch_doc.get("remaining_minutes") or 0.0)

    eligible: list[dict[str, Any]] = []
    excluded: list[dict[str, Any]] = []

    for user_doc, profile_doc in candidates:
        rec_id = str(user_doc.get("_id"))
        org_name = str(user_doc.get("organization_name") or user_doc.get("name") or "Recipient")
        loc = user_doc.get("location") or {}
        reasons: list[str] = []
        distance_km: float | None = None

        if not user_doc.get("is_active", False):
            reasons.append("Account is currently inactive.")

        if profile_doc is None:
            reasons.append("Missing recipient profile metadata (capacity/hours).")
        else:
            rec_coords = extract_valid_coordinates(loc)
            if batch_coords is None:
                reasons.append("Batch pickup coordinates are missing or invalid (data quality issue).")
            elif rec_coords is None:
                reasons.append("Recipient coordinates are missing or invalid (data quality issue).")
            else:
                distance_km = haversine_km(
                    batch_coords[0],
                    batch_coords[1],
                    rec_coords[0],
                    rec_coords[1],
                )

            if not profile_doc.get("collection_available", False):
                reasons.append("Collection pickup is currently marked unavailable.")

            rec_unit = str(profile_doc.get("capacity_unit") or "").strip().lower()
            if rec_unit != batch_unit:
                reasons.append(
                    f"Unit mismatch: accepts '{rec_unit or 'unset'}' but batch is '{batch_unit}'."
                )

            cap_avail = float(profile_doc.get("capacity_available") or 0)
            if cap_avail <= 0 or cap_avail < batch_qty:
                reasons.append(
                    f"Insufficient capacity: {cap_avail:g} {rec_unit or batch_unit} available "
                    f"vs {batch_qty:g} {batch_unit} needed."
                )

            max_dist_km = float(profile_doc.get("max_collection_distance_km") or 0)
            if distance_km is not None:
                if max_dist_km <= 0:
                    reasons.append("Maximum collection distance is not configured.")
                elif distance_km > max_dist_km:
                    reasons.append(
                        f"Too far: ~{distance_km:.1f} km exceeds {max_dist_km:.1f} km max pickup distance."
                    )

            op_hours = profile_doc.get("operating_hours") or {}
            col_win = profile_doc.get("collection_window") or {}
            tz_obj = resolve_timezone(op_hours.get("timezone"))
            allowed_days = op_hours.get("days")

            op_open, op_rem = _check_window(
                current, tz_obj, op_hours.get("open"), op_hours.get("close"), allowed_days
            )
            col_open, col_rem = _check_window(
                current,
                tz_obj,
                col_win.get("start", op_hours.get("open")),
                col_win.get("end", op_hours.get("close")),
                allowed_days,
            )

            if not op_open:
                reasons.append(
                    f"Currently outside operating hours ({op_hours.get('open')}–{op_hours.get('close')} "
                    f"{op_hours.get('timezone') or 'UTC'})."
                )
            elif not col_open:
                reasons.append(
                    f"Currently outside collection window ({col_win.get('start')}–{col_win.get('end')} "
                    f"{op_hours.get('timezone') or 'UTC'})."
                )

            est_pickup_minutes: float | None = None
            arrival_open_rem = 0.0
            if distance_km is not None:
                est_pickup_minutes = round((distance_km / speed) * 60.0 + buffer_min, 1)
                if est_pickup_minutes > remaining_minutes:
                    reasons.append(
                        f"Collection infeasible before deadline: ~{round(est_pickup_minutes)} min estimated "
                        f"vs {round(remaining_minutes)} min remaining."
                    )
                elif op_open and col_open:
                    arrival_dt = current + timedelta(minutes=est_pickup_minutes)
                    arr_op_open, arr_op_rem = _check_window(
                        arrival_dt, tz_obj, op_hours.get("open"), op_hours.get("close"), allowed_days
                    )
                    arr_col_open, arr_col_rem = _check_window(
                        arrival_dt,
                        tz_obj,
                        col_win.get("start", op_hours.get("open")),
                        col_win.get("end", op_hours.get("close")),
                        allowed_days,
                    )
                    if not (arr_op_open and arr_col_open):
                        reasons.append(
                            f"Collection window closes before estimated arrival (~{round(est_pickup_minutes)} min)."
                        )
                    else:
                        arrival_open_rem = min(arr_op_rem, arr_col_rem, op_rem, col_rem)

        if reasons:
            excluded_entry: dict[str, Any] = {
                "recipient_id": rec_id,
                "organization_name": org_name,
                "address_label": loc.get("address_label"),
                "reasons": reasons,
            }
            if distance_km is not None:
                excluded_entry["distance_km"] = distance_km
            excluded.append(excluded_entry)
            continue

        # All eligibility filters passed — compute normalized 0–100 component scores.
        assert profile_doc is not None and distance_km is not None and est_pickup_minutes is not None
        max_dist_km = float(profile_doc["max_collection_distance_km"])
        cap_avail = float(profile_doc["capacity_available"])
        op_hours = profile_doc.get("operating_hours") or {}
        col_win = profile_doc.get("collection_window") or {}

        distance_score = _clamp(100.0 * (1.0 - (distance_km / max_dist_km)))
        utilization = _clamp(batch_qty / cap_avail, 0.0, 1.0)
        capacity_score = _clamp(40.0 + 60.0 * utilization)
        slack_minutes = max(0.0, remaining_minutes - est_pickup_minutes)
        time_score = _clamp(100.0 * (slack_minutes / max(est_pickup_minutes, 60.0)))
        availability_score = _clamp(50.0 + 50.0 * (arrival_open_rem / 120.0))

        total_score = round(
            w["distance"] * distance_score
            + w["capacity"] * capacity_score
            + w["time"] * time_score
            + w["availability"] * availability_score,
            1,
        )

        # Privacy-safe projection: never include email, phone, or password_hash.
        eligible.append(
            {
                "recipient_id": rec_id,
                "organization_name": org_name,
                "address_label": loc.get("address_label"),
                "location": {
                    "address_label": loc.get("address_label"),
                    "lat": loc.get("lat"),
                    "lng": loc.get("lng"),
                },
                "distance_km": distance_km,
                "max_collection_distance_km": max_dist_km,
                "capacity_available": cap_avail,
                "capacity_total": profile_doc.get("capacity_total"),
                "capacity_unit": profile_doc.get("capacity_unit"),
                "operating_hours": op_hours,
                "collection_window": col_win,
                "estimated_pickup_minutes": est_pickup_minutes,
                "remaining_minutes": round(remaining_minutes, 1),
                "match_score": total_score,
                "score_breakdown": {
                    "distance": round(distance_score, 1),
                    "capacity": round(capacity_score, 1),
                    "time": round(time_score, 1),
                    "availability": round(availability_score, 1),
                },
                "reasons": _build_match_reasons(
                    org_name=org_name,
                    distance_km=distance_km,
                    max_distance_km=max_dist_km,
                    batch_qty=batch_qty,
                    capacity_available=cap_avail,
                    unit=batch_unit,
                    estimated_pickup_minutes=est_pickup_minutes,
                    remaining_minutes=remaining_minutes,
                    minutes_until_close=arrival_open_rem,
                ),
            }
        )

    eligible.sort(key=lambda item: (-item["match_score"], item["distance_km"], item["organization_name"]))
    top_matches = eligible[: max(0, top_n)]
    for rank, item in enumerate(top_matches, start=1):
        item["rank"] = rank

    result: dict[str, Any] = {
        "evaluated_count": len(candidates),
        "eligible_count": len(eligible),
        "excluded_count": len(excluded),
        "matches": top_matches,
        "weights": w,
        "planning_assumptions": {
            "avg_speed_kmh": speed,
            "handling_buffer_minutes": buffer_min,
            "distance_method": "haversine_straight_line",
            "disclaimer": PLANNING_ESTIMATE_DISCLAIMER,
        },
    }
    if include_excluded:
        result["excluded"] = excluded
    return result


def match_batch_in_db(
    db: Database[dict[str, Any]],
    batch_doc: dict[str, Any],
    *,
    now: datetime | None = None,
    weights: dict[str, float] | None = None,
    avg_speed_kmh: float = 20.0,
    handling_buffer_minutes: float = 20.0,
    top_n: int = 3,
    include_excluded: bool = True,
) -> tuple[dict[str, Any] | None, dict[str, Any] | None, int]:
    """Refresh batch state, guard expiry/status, and evaluate all recipient organizations."""
    current = now or utc_now()
    refreshed = refresh_batch_state(db, batch_doc, now=current, persist=True)

    if is_batch_expired(refreshed, now=current):
        return (
            refreshed,
            {
                "error": "Conflict",
                "message": "Expired batches cannot be matched or recommended to recipients.",
            },
            409,
        )

    if refreshed.get("status") not in MATCHABLE_BATCH_STATUSES:
        return (
            refreshed,
            {
                "error": "Conflict",
                "message": (
                    f"Batches in status {refreshed.get('status')} are not eligible for matching. "
                    "Publish DRAFT batches first."
                ),
            },
            409,
        )

    recipient_users = list(db[COLLECTION_USERS].find({"role": ROLE_RECIPIENT}).sort("organization_name", 1))
    user_ids = [u["_id"] for u in recipient_users]
    profiles = list(db[COLLECTION_RECIPIENT_PROFILES].find({"user_id": {"$in": user_ids}}))
    profiles_by_user = {p["user_id"]: p for p in profiles}

    candidates = [(u, profiles_by_user.get(u["_id"])) for u in recipient_users]
    match_result = evaluate_recipients_for_batch(
        refreshed,
        candidates,
        now=current,
        weights=weights,
        avg_speed_kmh=avg_speed_kmh,
        handling_buffer_minutes=handling_buffer_minutes,
        top_n=top_n,
        include_excluded=include_excluded,
    )
    return refreshed, match_result, 200
