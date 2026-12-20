from __future__ import annotations

from datetime import timedelta
from functools import wraps
from typing import Any, Callable

import jwt
from flask import current_app, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from app.db import get_db
from app.models.constants import COLLECTION_USERS
from app.utils.serialization import parse_object_id
from app.utils.time_utils import utc_now


def hash_password(password: str) -> str:
    return generate_password_hash(password, method="scrypt")


def verify_password(password_hash: str, password: str) -> bool:
    if not password_hash or not password:
        return False
    return check_password_hash(password_hash, password)


def _get_jwt_secret() -> str:
    secret = str(current_app.config.get("JWT_SECRET_KEY") or "").strip()
    if not secret:
        raise RuntimeError("JWT_SECRET_KEY is not configured.")
    return secret


def create_access_token(user_doc: dict[str, Any]) -> str:
    secret = _get_jwt_secret()
    expires_hours = int(current_app.config.get("JWT_EXPIRES_HOURS", 24))
    now = utc_now()
    payload = {
        "sub": str(user_doc["_id"]),
        "role": user_doc["role"],
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=expires_hours)).timestamp()),
    }
    return jwt.encode(payload, secret, algorithm="HS256")


def decode_access_token(token: str) -> dict[str, Any]:
    secret = _get_jwt_secret()
    return jwt.decode(token, secret, algorithms=["HS256"])


def _extract_bearer_token() -> str | None:
    header = request.headers.get("Authorization", "")
    parts = header.strip().split()
    if len(parts) == 2 and parts[0].lower() == "bearer" and parts[1]:
        return parts[1]
    return None


def require_auth(fn: Callable[..., Any]) -> Callable[..., Any]:
    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any):
        token = _extract_bearer_token()
        if not token:
            return jsonify({"error": "Unauthorized", "message": "Authentication token is required."}), 401

        try:
            payload = decode_access_token(token)
        except RuntimeError:
            return (
                jsonify(
                    {
                        "error": "Configuration error",
                        "message": "Authentication service is not configured.",
                    }
                ),
                500,
            )
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Unauthorized", "message": "Session token has expired."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Unauthorized", "message": "Invalid authentication token."}), 401

        user_oid = parse_object_id(payload.get("sub"))
        if user_oid is None:
            return jsonify({"error": "Unauthorized", "message": "Invalid authentication subject."}), 401

        db = get_db()
        user_doc = db[COLLECTION_USERS].find_one({"_id": user_oid})
        if user_doc is None:
            return jsonify({"error": "Unauthorized", "message": "Account not found."}), 401
        if not user_doc.get("is_active", False):
            return jsonify({"error": "Forbidden", "message": "Account is inactive."}), 403

        g.current_user = user_doc
        return fn(*args, **kwargs)

    return wrapper


def require_roles(*allowed_roles: str) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
    allowed = set(allowed_roles)

    def decorator(fn: Callable[..., Any]) -> Callable[..., Any]:
        @wraps(fn)
        @require_auth
        def wrapper(*args: Any, **kwargs: Any):
            user_role = g.current_user.get("role")
            if user_role not in allowed:
                return (
                    jsonify(
                        {
                            "error": "Forbidden",
                            "message": "You do not have permission to access this resource.",
                        }
                    ),
                    403,
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator
