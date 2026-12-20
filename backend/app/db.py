from __future__ import annotations

from typing import Any
from flask import Flask, current_app
from pymongo import MongoClient
from pymongo.database import Database
from pymongo.errors import PyMongoError


def init_db(app: Flask) -> None:
    """Attach a lazy MongoDB client and database reference to the Flask app."""
    timeout_ms = int(app.config.get("MONGO_CONNECT_TIMEOUT_MS", 2000))
    client: MongoClient[dict[str, Any]] = MongoClient(
        app.config["MONGO_URI"],
        serverSelectionTimeoutMS=timeout_ms,
        connectTimeoutMS=timeout_ms,
        tz_aware=True,
    )
    app.extensions["mongo_client"] = client
    app.extensions["mongo_db"] = client[app.config["MONGO_DB_NAME"]]


def get_mongo_client() -> MongoClient[dict[str, Any]]:
    return current_app.extensions["mongo_client"]


def get_db() -> Database[dict[str, Any]]:
    return current_app.extensions["mongo_db"]


def check_mongo_connection(app: Flask) -> dict[str, Any]:
    """Ping MongoDB without exposing connection URIs or credentials."""
    db_name = app.config.get("MONGO_DB_NAME", "annyojak")
    client: MongoClient[dict[str, Any]] | None = app.extensions.get("mongo_client")
    if client is None:
        return {
            "connected": False,
            "database": db_name,
            "error": "MongoDB client is not initialized.",
        }

    try:
        client.admin.command("ping")
        return {
            "connected": True,
            "database": db_name,
            "error": None,
        }
    except PyMongoError as exc:
        return {
            "connected": False,
            "database": db_name,
            "error": f"{exc.__class__.__name__}: unable to reach MongoDB server.",
        }
