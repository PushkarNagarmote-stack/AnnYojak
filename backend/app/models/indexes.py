from __future__ import annotations

from typing import Any
from pymongo import ASCENDING, DESCENDING
from pymongo.database import Database

from app.models.constants import (
    COLLECTION_FOOD_BATCHES,
    COLLECTION_OFFERS,
    COLLECTION_RECIPIENT_PROFILES,
    COLLECTION_RESCUE_EVENTS,
    COLLECTION_USERS,
)


def ensure_indexes(db: Database[dict[str, Any]]) -> None:
    """Create idempotent indexes matching Architecture.md §5."""
    db[COLLECTION_USERS].create_index([("email", ASCENDING)], unique=True, name="idx_users_email_unique")
    db[COLLECTION_USERS].create_index([("role", ASCENDING)], name="idx_users_role")
    db[COLLECTION_USERS].create_index([("is_active", ASCENDING)], name="idx_users_is_active")

    db[COLLECTION_RECIPIENT_PROFILES].create_index(
        [("user_id", ASCENDING)], unique=True, name="idx_recipient_profiles_user_unique"
    )
    db[COLLECTION_RECIPIENT_PROFILES].create_index(
        [("capacity_unit", ASCENDING)], name="idx_recipient_profiles_unit"
    )
    db[COLLECTION_RECIPIENT_PROFILES].create_index(
        [("collection_available", ASCENDING)], name="idx_recipient_profiles_collection"
    )

    db[COLLECTION_FOOD_BATCHES].create_index([("donor_id", ASCENDING)], name="idx_batches_donor")
    db[COLLECTION_FOOD_BATCHES].create_index([("status", ASCENDING)], name="idx_batches_status")
    db[COLLECTION_FOOD_BATCHES].create_index([("safe_until", ASCENDING)], name="idx_batches_safe_until")
    db[COLLECTION_FOOD_BATCHES].create_index(
        [("status", ASCENDING), ("safe_until", ASCENDING)], name="idx_batches_status_safe_until"
    )
    db[COLLECTION_FOOD_BATCHES].create_index([("category", ASCENDING)], name="idx_batches_category")
    db[COLLECTION_FOOD_BATCHES].create_index(
        [("seed_key", ASCENDING)], unique=True, sparse=True, name="idx_batches_seed_key_unique"
    )

    db[COLLECTION_OFFERS].create_index([("batch_id", ASCENDING)], name="idx_offers_batch")
    db[COLLECTION_OFFERS].create_index([("recipient_id", ASCENDING)], name="idx_offers_recipient")
    db[COLLECTION_OFFERS].create_index([("status", ASCENDING)], name="idx_offers_status")
    db[COLLECTION_OFFERS].create_index(
        [("batch_id", ASCENDING), ("recipient_id", ASCENDING)], name="idx_offers_batch_recipient"
    )
    db[COLLECTION_OFFERS].create_index(
        [("seed_key", ASCENDING)], unique=True, sparse=True, name="idx_offers_seed_key_unique"
    )

    db[COLLECTION_RESCUE_EVENTS].create_index(
        [("batch_id", ASCENDING), ("occurred_at", DESCENDING)], name="idx_events_batch_occurred"
    )
    db[COLLECTION_RESCUE_EVENTS].create_index(
        [("seed_key", ASCENDING)], unique=True, sparse=True, name="idx_events_seed_key_unique"
    )
