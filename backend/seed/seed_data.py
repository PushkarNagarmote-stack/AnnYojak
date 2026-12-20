from __future__ import annotations

import os
from datetime import timedelta
from typing import Any

from pymongo.database import Database

from app.models.constants import (
    CATEGORY_BAKERY,
    CATEGORY_COOKED_MEALS,
    CATEGORY_PRODUCE,
    COLLECTION_FOOD_BATCHES,
    COLLECTION_OFFERS,
    COLLECTION_RECIPIENT_PROFILES,
    COLLECTION_RESCUE_EVENTS,
    COLLECTION_USERS,
    OFFER_STATUS_DELIVERED,
    OFFER_STATUS_OFFERED,
    ROLE_ADMIN,
    ROLE_DONOR,
    ROLE_RECIPIENT,
    STATUS_AVAILABLE,
    STATUS_DELIVERED,
    STATUS_DRAFT,
    STATUS_EXPIRED,
    STATUS_OFFERED,
    STORAGE_AMBIENT,
    STORAGE_CHILLED,
    STORAGE_HOT_HELD,
    UNIT_KG,
    UNIT_MEALS,
    UNIT_PACKS,
)
from app.models.indexes import ensure_indexes
from app.services.urgency_service import calculate_urgency
from app.utils.auth import hash_password
from app.utils.time_utils import utc_now

DEFAULT_DEMO_PASSWORD_ENV_KEY = "SEED_DEMO_PASSWORD"
LOCAL_DEV_FALLBACK_PASSWORD = "AnnYojakDemo!2026"

DEMO_USERS: list[dict[str, Any]] = [
    {
        "role": ROLE_ADMIN,
        "name": "Rohan Joshi",
        "organization_name": "AnnYojak Coordination Desk (Demo)",
        "email": "admin@demo.annyojak.local",
        "phone": "+91-90000-10001",
        "location": {"address_label": "Shivajinagar Hub, Pune", "lat": 18.5308, "lng": 73.8475},
        "is_active": True,
    },
    {
        "role": ROLE_DONOR,
        "name": "Aarav Kulkarni",
        "organization_name": "Spice Courtyard Kitchen (Demo)",
        "email": "donor.1.spice@demo.annyojak.local",
        "phone": "+91-90000-20001",
        "location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
        "is_active": True,
    },
    {
        "role": ROLE_DONOR,
        "name": "Priya Nair",
        "organization_name": "Sunrise Hearth Bakery (Demo)",
        "email": "donor.2.sunrise@demo.annyojak.local",
        "phone": "+91-90000-20002",
        "location": {"address_label": "Koregaon Park, Pune", "lat": 18.5362, "lng": 73.8939},
        "is_active": True,
    },
    {
        "role": ROLE_DONOR,
        "name": "Siddharth Patwardhan",
        "organization_name": "Deccan Fresh Grocer (Demo)",
        "email": "donor.3.deccan@demo.annyojak.local",
        "phone": "+91-90000-20003",
        "location": {"address_label": "Kothrud, Pune", "lat": 18.5074, "lng": 73.8077},
        "is_active": True,
    },
]

DEMO_RECIPIENTS: list[dict[str, Any]] = [
    {
        "user": {
            "role": ROLE_RECIPIENT,
            "name": "Meera Deshmukh",
            "organization_name": "Aasha Community Kitchen (Demo)",
            "email": "ngo.01.aasha@demo.annyojak.local",
            "phone": "+91-90000-30001",
            "location": {"address_label": "Shivajinagar, Pune", "lat": 18.5314, "lng": 73.8446},
            "is_active": True,
        },
        "profile": {
            "capacity_total": 200,
            "capacity_available": 150,
            "capacity_unit": UNIT_MEALS,
            "operating_hours": {"open": "07:00", "close": "22:00", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]},
            "collection_available": True,
            "collection_window": {"start": "08:00", "end": "21:30"},
            "max_collection_distance_km": 12.0,
            "notes": "Central kitchen with insulated carrier van.",
        },
    },
    {
        "user": {
            "role": ROLE_RECIPIENT,
            "name": "Farhan Shaikh",
            "organization_name": "Seva Ashray Shelter (Demo)",
            "email": "ngo.02.seva@demo.annyojak.local",
            "phone": "+91-90000-30002",
            "location": {"address_label": "Camp, Pune", "lat": 18.5142, "lng": 73.8780},
            "is_active": True,
        },
        "profile": {
            "capacity_total": 120,
            "capacity_available": 80,
            "capacity_unit": UNIT_MEALS,
            "operating_hours": {"open": "08:00", "close": "21:00", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]},
            "collection_available": True,
            "collection_window": {"start": "09:00", "end": "20:30"},
            "max_collection_distance_km": 10.0,
            "notes": "Serves evening meals for shelter residents.",
        },
    },
    {
        "user": {
            "role": ROLE_RECIPIENT,
            "name": "Kavita Gokhale",
            "organization_name": "Sahyadri Food Bank (Demo)",
            "email": "ngo.03.sahyadri@demo.annyojak.local",
            "phone": "+91-90000-30003",
            "location": {"address_label": "Viman Nagar, Pune", "lat": 18.5679, "lng": 73.9143},
            "is_active": True,
        },
        "profile": {
            "capacity_total": 400,
            "capacity_available": 300,
            "capacity_unit": UNIT_MEALS,
            "operating_hours": {"open": "09:00", "close": "23:00", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]},
            "collection_available": True,
            "collection_window": {"start": "09:30", "end": "22:00"},
            "max_collection_distance_km": 18.0,
            "notes": "Large redistribution hub with volunteer pickup team.",
        },
    },
    {
        "user": {
            "role": ROLE_RECIPIENT,
            "name": "Vikram Shinde",
            "organization_name": "Karuna Night Shelter (Demo)",
            "email": "ngo.04.karuna@demo.annyojak.local",
            "phone": "+91-90000-30004",
            "location": {"address_label": "Hadapsar, Pune", "lat": 18.5089, "lng": 73.9260},
            "is_active": True,
        },
        "profile": {
            "capacity_total": 60,
            "capacity_available": 40,
            "capacity_unit": UNIT_MEALS,
            "operating_hours": {"open": "17:00", "close": "23:30", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]},
            "collection_available": True,
            "collection_window": {"start": "17:30", "end": "22:30"},
            "max_collection_distance_km": 15.0,
            "notes": "Smaller capacity; evening pickup only.",
        },
    },
    {
        "user": {
            "role": ROLE_RECIPIENT,
            "name": "Ananya Bhide",
            "organization_name": "Nirmaan Roti Bank (Demo)",
            "email": "ngo.05.nirmaan@demo.annyojak.local",
            "phone": "+91-90000-30005",
            "location": {"address_label": "Deccan Gymkhana, Pune", "lat": 18.5167, "lng": 73.8416},
            "is_active": True,
        },
        "profile": {
            "capacity_total": 100,
            "capacity_available": 60,
            "capacity_unit": UNIT_KG,
            "operating_hours": {"open": "08:00", "close": "20:00", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]},
            "collection_available": True,
            "collection_window": {"start": "08:30", "end": "19:30"},
            "max_collection_distance_km": 8.0,
            "notes": "Handles bulk baked goods, grains, and produce measured in kg.",
        },
    },
    {
        "user": {
            "role": ROLE_RECIPIENT,
            "name": "Neha Inamdar",
            "organization_name": "Hope Grain Pantry (Demo)",
            "email": "ngo.06.hope@demo.annyojak.local",
            "phone": "+91-90000-30006",
            "location": {"address_label": "Aundh, Pune", "lat": 18.5590, "lng": 73.8077},
            "is_active": True,
        },
        "profile": {
            "capacity_total": 150,
            "capacity_available": 120,
            "capacity_unit": UNIT_KG,
            "operating_hours": {"open": "09:00", "close": "19:00", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]},
            "collection_available": True,
            "collection_window": {"start": "09:00", "end": "18:30"},
            "max_collection_distance_km": 14.0,
            "notes": "Cold storage available for produce and dry pantry goods (kg).",
        },
    },
    {
        "user": {
            "role": ROLE_RECIPIENT,
            "name": "Omkar Sawant",
            "organization_name": "Ankur Youth Hostel Mess (Demo)",
            "email": "ngo.07.ankur@demo.annyojak.local",
            "phone": "+91-90000-30007",
            "location": {"address_label": "Baner, Pune", "lat": 18.5596, "lng": 73.7868},
            "is_active": True,
        },
        "profile": {
            "capacity_total": 200,
            "capacity_available": 150,
            "capacity_unit": UNIT_PACKS,
            "operating_hours": {"open": "07:00", "close": "21:30", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]},
            "collection_available": True,
            "collection_window": {"start": "08:00", "end": "21:00"},
            "max_collection_distance_km": 14.0,
            "notes": "Accepts individually sealed packs and meal kits.",
        },
    },
    {
        "user": {
            "role": ROLE_RECIPIENT,
            "name": "Sunita More",
            "organization_name": "Disha Daytime Center (Demo)",
            "email": "ngo.08.disha@demo.annyojak.local",
            "phone": "+91-90000-30008",
            "location": {"address_label": "Swargate, Pune", "lat": 18.5018, "lng": 73.8636},
            "is_active": True,
        },
        "profile": {
            "capacity_total": 150,
            "capacity_available": 120,
            "capacity_unit": UNIT_MEALS,
            "operating_hours": {"open": "06:00", "close": "10:00", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5]},
            "collection_available": False,
            "collection_window": {"start": "06:00", "end": "09:30"},
            "max_collection_distance_km": 10.0,
            "notes": "Morning-only center; pickup fleet currently unavailable.",
        },
    },
    {
        "user": {
            "role": ROLE_RECIPIENT,
            "name": "Rajesh Pawar",
            "organization_name": "Pimpri Far-Edge Outreach (Demo)",
            "email": "ngo.09.pimpri@demo.annyojak.local",
            "phone": "+91-90000-30009",
            "location": {"address_label": "Chinchwad, Pune", "lat": 18.6298, "lng": 73.7997},
            "is_active": True,
        },
        "profile": {
            "capacity_total": 200,
            "capacity_available": 200,
            "capacity_unit": UNIT_MEALS,
            "operating_hours": {"open": "08:00", "close": "22:00", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]},
            "collection_available": True,
            "collection_window": {"start": "08:00", "end": "21:00"},
            "max_collection_distance_km": 4.0,
            "notes": "Serves hyperlocal radius only (max 4 km).",
        },
    },
    {
        "user": {
            "role": ROLE_RECIPIENT,
            "name": "Deepa Chavan",
            "organization_name": "Pragati Senior Care (Demo - Inactive)",
            "email": "ngo.10.pragati@demo.annyojak.local",
            "phone": "+91-90000-30010",
            "location": {"address_label": "Karve Nagar, Pune", "lat": 18.4896, "lng": 73.8213},
            "is_active": False,
        },
        "profile": {
            "capacity_total": 80,
            "capacity_available": 80,
            "capacity_unit": UNIT_MEALS,
            "operating_hours": {"open": "08:00", "close": "20:00", "timezone": "Asia/Kolkata", "days": [0, 1, 2, 3, 4, 5, 6]},
            "collection_available": True,
            "collection_window": {"start": "08:30", "end": "19:30"},
            "max_collection_distance_km": 10.0,
            "notes": "Temporarily inactive during kitchen maintenance.",
        },
    },
]


def _resolve_demo_password(demo_mode: bool) -> str:
    configured = os.getenv(DEFAULT_DEMO_PASSWORD_ENV_KEY, "").strip()
    if configured:
        return configured
    if not demo_mode:
        raise RuntimeError(
            f"{DEFAULT_DEMO_PASSWORD_ENV_KEY} must be set when seeding with DEMO_MODE=false."
        )
    return LOCAL_DEV_FALLBACK_PASSWORD


def seed_database(
    db: Database[dict[str, Any]],
    *,
    demo_mode: bool = True,
    reset_demo: bool = False,
    demo_24h: bool = False,
) -> dict[str, int]:
    """Idempotently seed fictional Pune demo data for AnnYojak.

    When demo_24h=True, active pickup-ready demo recipients are seeded open
    00:00-23:59 daily so late-night presentations return eligible matches
    without weakening the backend operating-hours filter. Inactive recipients
    and pickup-unavailable recipients keep their real exclusion attributes.
    """
    ensure_indexes(db)
    now = utc_now()
    password_hash = hash_password(_resolve_demo_password(demo_mode))

    if reset_demo:
        demo_user_ids = [
            doc["_id"] for doc in db[COLLECTION_USERS].find({"is_demo": True}, {"_id": 1})
        ]
        demo_batch_ids = [
            doc["_id"] for doc in db[COLLECTION_FOOD_BATCHES].find({"is_demo": True}, {"_id": 1})
        ]
        db[COLLECTION_RESCUE_EVENTS].delete_many(
            {"$or": [{"batch_id": {"$in": demo_batch_ids}}, {"seed_key": {"$exists": True}}]}
        )
        db[COLLECTION_OFFERS].delete_many(
            {"$or": [{"batch_id": {"$in": demo_batch_ids}}, {"seed_key": {"$exists": True}}]}
        )
        db[COLLECTION_FOOD_BATCHES].delete_many({"is_demo": True})
        db[COLLECTION_RECIPIENT_PROFILES].delete_many({"user_id": {"$in": demo_user_ids}})
        db[COLLECTION_USERS].delete_many({"is_demo": True})

    user_ids_by_email: dict[str, Any] = {}

    for raw_user in DEMO_USERS:
        email = raw_user["email"].lower()
        doc = {
            **raw_user,
            "email": email,
            "password_hash": password_hash,
            "is_demo": True,
            "updated_at": now,
        }
        db[COLLECTION_USERS].update_one(
            {"email": email},
            {"$set": doc, "$setOnInsert": {"created_at": now}},
            upsert=True,
        )
        saved = db[COLLECTION_USERS].find_one({"email": email}, {"_id": 1})
        user_ids_by_email[email] = saved["_id"]

    for entry in DEMO_RECIPIENTS:
        raw_user = entry["user"]
        email = raw_user["email"].lower()
        doc = {
            **raw_user,
            "email": email,
            "password_hash": password_hash,
            "is_demo": True,
            "updated_at": now,
        }
        db[COLLECTION_USERS].update_one(
            {"email": email},
            {"$set": doc, "$setOnInsert": {"created_at": now}},
            upsert=True,
        )
        saved_user = db[COLLECTION_USERS].find_one({"email": email}, {"_id": 1})
        user_ids_by_email[email] = saved_user["_id"]

        profile_doc = {
            **entry["profile"],
            "user_id": saved_user["_id"],
            "updated_at": now,
        }
        if (
            demo_24h
            and raw_user.get("is_active")
            and profile_doc.get("collection_available")
        ):
            profile_doc["operating_hours"] = {
                **profile_doc["operating_hours"],
                "open": "00:00",
                "close": "23:59",
                "days": [0, 1, 2, 3, 4, 5, 6],
            }
            profile_doc["collection_window"] = {"start": "00:00", "end": "23:59"}
        db[COLLECTION_RECIPIENT_PROFILES].update_one(
            {"user_id": saved_user["_id"]},
            {"$set": profile_doc},
            upsert=True,
        )

    spice_id = user_ids_by_email["donor.1.spice@demo.annyojak.local"]
    sunrise_id = user_ids_by_email["donor.2.sunrise@demo.annyojak.local"]
    deccan_id = user_ids_by_email["donor.3.deccan@demo.annyojak.local"]
    ankur_id = user_ids_by_email["ngo.07.ankur@demo.annyojak.local"]
    hope_id = user_ids_by_email["ngo.06.hope@demo.annyojak.local"]

    batches = [
        {
            "seed_key": "demo-veg-biryani-100",
            "donor_id": spice_id,
            "food_name": "Cooked Veg Biryani Trays",
            "category": CATEGORY_COOKED_MEALS,
            "quantity": 100,
            "unit": UNIT_MEALS,
            "prepared_at": now - timedelta(hours=1),
            "safe_until": now + timedelta(hours=3),
            "storage_condition": STORAGE_HOT_HELD,
            "storage_temperature_c": 63.0,
            "pickup_location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
            "image_url": None,
            "notes": "Packed in 5 sealed steel gastro trays; vegetarian.",
            "status": STATUS_AVAILABLE,
        },
        {
            "seed_key": "demo-dal-roti-60",
            "donor_id": spice_id,
            "food_name": "Dal Tadka & Chapati Boxes",
            "category": CATEGORY_COOKED_MEALS,
            "quantity": 60,
            "unit": UNIT_MEALS,
            "prepared_at": now - timedelta(hours=2, minutes=30),
            "safe_until": now + timedelta(hours=1, minutes=30),
            "storage_condition": STORAGE_HOT_HELD,
            "storage_temperature_c": 60.0,
            "pickup_location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
            "image_url": None,
            "notes": "High urgency demo batch; needs prompt pickup.",
            "status": STATUS_AVAILABLE,
        },
        {
            "seed_key": "demo-expired-curry-45",
            "donor_id": spice_id,
            "food_name": "Paneer Gravy (Past Deadline)",
            "category": CATEGORY_COOKED_MEALS,
            "quantity": 45,
            "unit": UNIT_MEALS,
            "prepared_at": now - timedelta(hours=7),
            "safe_until": now - timedelta(hours=2),
            "storage_condition": STORAGE_AMBIENT,
            "storage_temperature_c": None,
            "pickup_location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
            "image_url": None,
            "notes": "Deliberately past safe_until to verify expiry exclusion.",
            "status": STATUS_EXPIRED,
        },
        {
            "seed_key": "demo-draft-khichdi-50",
            "donor_id": spice_id,
            "food_name": "Evening Khichdi Prep",
            "category": CATEGORY_COOKED_MEALS,
            "quantity": 50,
            "unit": UNIT_MEALS,
            "prepared_at": now - timedelta(minutes=20),
            "safe_until": now + timedelta(hours=6),
            "storage_condition": STORAGE_HOT_HELD,
            "storage_temperature_c": 64.0,
            "pickup_location": {"address_label": "FC Road, Pune", "lat": 18.5284, "lng": 73.8412},
            "image_url": None,
            "notes": "Draft listing awaiting publication.",
            "status": STATUS_DRAFT,
        },
        {
            "seed_key": "demo-artisan-bread-25kg",
            "donor_id": sunrise_id,
            "food_name": "Whole-Wheat Loaves & Buns",
            "category": CATEGORY_BAKERY,
            "quantity": 25,
            "unit": UNIT_KG,
            "prepared_at": now - timedelta(hours=4),
            "safe_until": now + timedelta(hours=14),
            "storage_condition": STORAGE_AMBIENT,
            "storage_temperature_c": None,
            "pickup_location": {"address_label": "Koregaon Park, Pune", "lat": 18.5362, "lng": 73.8939},
            "image_url": None,
            "notes": "Unsliced bakery surplus in clean kraft crates.",
            "status": STATUS_AVAILABLE,
        },
        {
            "seed_key": "demo-sandwich-packs-80",
            "donor_id": sunrise_id,
            "food_name": "Packed Sandwich & Roll Sets",
            "category": CATEGORY_BAKERY,
            "quantity": 80,
            "unit": UNIT_PACKS,
            "prepared_at": now - timedelta(hours=2),
            "safe_until": now + timedelta(hours=8),
            "storage_condition": STORAGE_CHILLED,
            "storage_temperature_c": 4.5,
            "pickup_location": {"address_label": "Koregaon Park, Pune", "lat": 18.5362, "lng": 73.8939},
            "image_url": None,
            "notes": "Individually wrapped packs kept refrigerated.",
            "status": STATUS_OFFERED,
        },
        {
            "seed_key": "demo-fresh-produce-40kg",
            "donor_id": deccan_id,
            "food_name": "Mixed Leafy Greens & Tomatoes",
            "category": CATEGORY_PRODUCE,
            "quantity": 40,
            "unit": UNIT_KG,
            "prepared_at": now - timedelta(hours=10),
            "safe_until": now + timedelta(hours=20),
            "storage_condition": STORAGE_CHILLED,
            "storage_temperature_c": 6.0,
            "pickup_location": {"address_label": "Kothrud, Pune", "lat": 18.5074, "lng": 73.8077},
            "image_url": None,
            "notes": "Completed rescue journey demo batch.",
            "status": STATUS_DELIVERED,
        },
    ]

    batch_ids_by_key: dict[str, Any] = {}
    for raw_batch in batches:
        seed_key = raw_batch["seed_key"]
        computed = calculate_urgency(
            raw_batch["safe_until"],
            raw_batch["category"],
            raw_batch["storage_condition"],
            status=raw_batch["status"],
            now=now,
        )
        doc = {
            **raw_batch,
            "urgency_score": computed["urgency_score"],
            "urgency_level": computed["urgency_level"],
            "urgency_calculated_at": computed["urgency_calculated_at"],
            "is_demo": True,
            "updated_at": now,
        }
        db[COLLECTION_FOOD_BATCHES].update_one(
            {"seed_key": seed_key},
            {"$set": doc, "$setOnInsert": {"created_at": now}},
            upsert=True,
        )
        saved_batch = db[COLLECTION_FOOD_BATCHES].find_one({"seed_key": seed_key}, {"_id": 1})
        batch_ids_by_key[seed_key] = saved_batch["_id"]

    offers = [
        {
            "seed_key": "demo-offer-sandwich-ankur",
            "batch_id": batch_ids_by_key["demo-sandwich-packs-80"],
            "recipient_id": ankur_id,
            "match_score": None,
            "score_breakdown": None,
            "status": OFFER_STATUS_OFFERED,
            "offered_at": now - timedelta(minutes=25),
            "responded_at": None,
            "decline_reason": None,
        },
        {
            "seed_key": "demo-offer-produce-hope",
            "batch_id": batch_ids_by_key["demo-fresh-produce-40kg"],
            "recipient_id": hope_id,
            "match_score": None,
            "score_breakdown": None,
            "status": OFFER_STATUS_DELIVERED,
            "offered_at": now - timedelta(hours=8),
            "responded_at": now - timedelta(hours=7, minutes=30),
            "decline_reason": None,
        },
    ]

    offer_ids_by_key: dict[str, Any] = {}
    for raw_offer in offers:
        seed_key = raw_offer["seed_key"]
        db[COLLECTION_OFFERS].update_one(
            {"seed_key": seed_key},
            {"$set": raw_offer},
            upsert=True,
        )
        saved_offer = db[COLLECTION_OFFERS].find_one({"seed_key": seed_key}, {"_id": 1})
        offer_ids_by_key[seed_key] = saved_offer["_id"]

    events = [
        {
            "seed_key": "demo-evt-biryani-listed",
            "batch_id": batch_ids_by_key["demo-veg-biryani-100"],
            "offer_id": None,
            "event_type": "BATCH_AVAILABLE",
            "actor_id": spice_id,
            "notes": "Seeded available cooked-meal batch ready for matching.",
            "occurred_at": now - timedelta(minutes=50),
        },
        {
            "seed_key": "demo-evt-dal-listed",
            "batch_id": batch_ids_by_key["demo-dal-roti-60"],
            "offer_id": None,
            "event_type": "BATCH_AVAILABLE",
            "actor_id": spice_id,
            "notes": "Seeded high-urgency cooked-meal batch.",
            "occurred_at": now - timedelta(hours=2),
        },
        {
            "seed_key": "demo-evt-expired-flagged",
            "batch_id": batch_ids_by_key["demo-expired-curry-45"],
            "offer_id": None,
            "event_type": "BATCH_EXPIRED",
            "actor_id": spice_id,
            "notes": "Demo batch past safe-consumption deadline.",
            "occurred_at": now - timedelta(hours=2),
        },
        {
            "seed_key": "demo-evt-sandwich-listed",
            "batch_id": batch_ids_by_key["demo-sandwich-packs-80"],
            "offer_id": None,
            "event_type": "BATCH_AVAILABLE",
            "actor_id": sunrise_id,
            "notes": "Chilled sandwich packs listed for matching.",
            "occurred_at": now - timedelta(hours=1, minutes=40),
        },
        {
            "seed_key": "demo-evt-sandwich-offered",
            "batch_id": batch_ids_by_key["demo-sandwich-packs-80"],
            "offer_id": offer_ids_by_key["demo-offer-sandwich-ankur"],
            "event_type": "OFFER_CREATED",
            "actor_id": sunrise_id,
            "notes": "Offered to Ankur Youth Hostel Mess (Demo).",
            "occurred_at": now - timedelta(minutes=25),
        },
        {
            "seed_key": "demo-evt-produce-listed",
            "batch_id": batch_ids_by_key["demo-fresh-produce-40kg"],
            "offer_id": None,
            "event_type": "BATCH_AVAILABLE",
            "actor_id": deccan_id,
            "notes": "Fresh produce surplus listed for distribution.",
            "occurred_at": now - timedelta(hours=9),
        },
        {
            "seed_key": "demo-evt-produce-offered",
            "batch_id": batch_ids_by_key["demo-fresh-produce-40kg"],
            "offer_id": offer_ids_by_key["demo-offer-produce-hope"],
            "event_type": "OFFER_CREATED",
            "actor_id": deccan_id,
            "notes": "Offered to Hope Grain Pantry (Demo).",
            "occurred_at": now - timedelta(hours=8),
        },
        {
            "seed_key": "demo-evt-produce-accepted",
            "batch_id": batch_ids_by_key["demo-fresh-produce-40kg"],
            "offer_id": offer_ids_by_key["demo-offer-produce-hope"],
            "event_type": "OFFER_ACCEPTED",
            "actor_id": hope_id,
            "notes": "Accepted by Hope Grain Pantry (Demo).",
            "occurred_at": now - timedelta(hours=7, minutes=30),
        },
        {
            "seed_key": "demo-evt-produce-collected",
            "batch_id": batch_ids_by_key["demo-fresh-produce-40kg"],
            "offer_id": offer_ids_by_key["demo-offer-produce-hope"],
            "event_type": "BATCH_COLLECTED",
            "actor_id": hope_id,
            "notes": "Collected from Kothrud pickup point.",
            "occurred_at": now - timedelta(hours=6),
        },
        {
            "seed_key": "demo-evt-produce-delivered",
            "batch_id": batch_ids_by_key["demo-fresh-produce-40kg"],
            "offer_id": offer_ids_by_key["demo-offer-produce-hope"],
            "event_type": "BATCH_DELIVERED",
            "actor_id": hope_id,
            "notes": "Delivered to community pantry recipients (demo record).",
            "occurred_at": now - timedelta(hours=5),
        },
    ]

    for raw_event in events:
        db[COLLECTION_RESCUE_EVENTS].update_one(
            {"seed_key": raw_event["seed_key"]},
            {"$set": raw_event},
            upsert=True,
        )

    return {
        "users": db[COLLECTION_USERS].count_documents({"is_demo": True}),
        "recipient_profiles": db[COLLECTION_RECIPIENT_PROFILES].count_documents({}),
        "food_batches": db[COLLECTION_FOOD_BATCHES].count_documents({"is_demo": True}),
        "offers": db[COLLECTION_OFFERS].count_documents({"seed_key": {"$exists": True}}),
        "rescue_events": db[COLLECTION_RESCUE_EVENTS].count_documents({"seed_key": {"$exists": True}}),
    }
