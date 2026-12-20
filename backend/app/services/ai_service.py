from __future__ import annotations

import json
import math
import re
from datetime import datetime, timedelta
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from app.models.constants import (
    CATEGORY_BAKERY,
    CATEGORY_COOKED_MEALS,
    CATEGORY_DAIRY,
    CATEGORY_PACKAGED_DRY,
    CATEGORY_PRODUCE,
    STORAGE_AMBIENT,
    STORAGE_CHILLED,
    STORAGE_FROZEN,
    STORAGE_HOT_HELD,
    UNIT_KG,
    UNIT_MEALS,
    UNIT_PACKS,
    VALID_CATEGORIES,
    VALID_STORAGE_CONDITIONS,
    VALID_UNITS,
)
from app.utils.time_utils import utc_iso, utc_now

AI_PARSE_DISCLAIMER = (
    "Draft fields were parsed automatically and must be reviewed and verified by the donor "
    "before saving — especially safe-consumption deadlines, storage conditions, and pickup location."
)

AI_EXPLAIN_DISCLAIMER = (
    "This summary explains the deterministic matching score only and never alters eligibility, "
    "expiry locks, rankings, or food-safety decisions."
)


def _configured_providers(config: dict[str, Any]) -> list[tuple[str, str, str]]:
    providers: list[tuple[str, str, str]] = []
    gemini_key = str(config.get("GEMINI_API_KEY") or "").strip()
    if gemini_key:
        providers.append(
            ("gemini", gemini_key, str(config.get("GEMINI_MODEL") or "gemini-3.5-flash-lite"))
        )
    groq_key = str(config.get("GROQ_API_KEY") or "").strip()
    if groq_key:
        providers.append(
            ("groq", groq_key, str(config.get("GROQ_MODEL") or "openai/gpt-oss-20b"))
        )
    return providers


def _select_provider(config: dict[str, Any]) -> tuple[str | None, str | None, str]:
    providers = _configured_providers(config)
    if providers:
        return providers[0]
    return None, None, ""


def get_ai_status(config: dict[str, Any]) -> dict[str, Any]:
    """Never return API keys or key prefixes."""
    provider, key, model = _select_provider(config)
    return {
        "configured": bool(key),
        "provider": provider or "deterministic_fallback",
        "model": model if key else None,
        "available_providers": {
            "gemini": bool(str(config.get("GEMINI_API_KEY") or "").strip()),
            "groq": bool(str(config.get("GROQ_API_KEY") or "").strip()),
        },
        "fallback_mode": "active" if not key else "standby",
    }


def _strip_code_fences(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


def _call_gemini(prompt: str, *, api_key: str, model: str, timeout: float, json_mode: bool) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    gen_cfg: dict[str, Any] = {
        "temperature": 0.1,
        "maxOutputTokens": 1024,
    }
    if json_mode:
        gen_cfg["responseMimeType"] = "application/json"

    payload: dict[str, Any] = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": gen_cfg,
    }

    req = Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "User-Agent": "AnnYojak/1.0",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )
    with urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    candidates = data.get("candidates") or []
    parts = ((candidates[0].get("content") or {}).get("parts") or []) if candidates else []
    text = parts[0].get("text") if parts else ""
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Empty response from Gemini API.")
    return text.strip()


def _call_groq(prompt: str, *, api_key: str, model: str, timeout: float, json_mode: bool) -> str:
    url = "https://api.groq.com/openai/v1/chat/completions"
    payload: dict[str, Any] = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.1,
        "max_tokens": 2048,
    }
    if json_mode:
        payload["response_format"] = {"type": "json_object"}

    req = Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "User-Agent": "AnnYojak/1.0",
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )
    with urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    choices = data.get("choices") or []
    text = (choices[0].get("message") or {}).get("content") if choices else ""
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Empty response from Groq API.")
    return text.strip()


def _invoke_provider(
    prompt: str,
    *,
    config: dict[str, Any],
    json_mode: bool,
) -> tuple[str | None, str | None, str | None]:
    """Try configured AI providers in priority order; return (text, provider_name, safe_error)."""
    providers = _configured_providers(config)
    if not providers:
        return None, None, "No AI API key configured."

    timeout = max(2.0, min(30.0, float(config.get("AI_TIMEOUT_SECONDS", 12.0))))
    last_provider: str | None = None
    last_error: str | None = None

    for provider, api_key, model in providers:
        last_provider = provider
        try:
            if provider == "gemini":
                text = _call_gemini(prompt, api_key=api_key, model=model, timeout=timeout, json_mode=json_mode)
            else:
                text = _call_groq(prompt, api_key=api_key, model=model, timeout=timeout, json_mode=json_mode)
            return text, provider, None
        except HTTPError as exc:
            last_error = f"{provider} returned HTTP {exc.code}."
        except (URLError, TimeoutError):
            last_error = f"{provider} timed out or was unreachable."
        except (ValueError, KeyError, IndexError, json.JSONDecodeError):
            last_error = f"{provider} returned an unreadable response."

    return None, last_provider, last_error


def _is_finite_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(float(value))


def _sanitize_draft_dict(raw: Any, now: datetime) -> tuple[dict[str, Any], list[str]]:
    """Strictly validate AI draft fields against AnnYojak domain rules."""
    warnings: list[str] = []
    if not isinstance(raw, dict):
        return {}, ["Parsed response was not a JSON object."]

    draft: dict[str, Any] = {}

    name = raw.get("food_name")
    if isinstance(name, str) and name.strip():
        draft["food_name"] = name.strip()[:140]

    cat = str(raw.get("category") or "").strip().lower()
    if cat in VALID_CATEGORIES:
        draft["category"] = cat
    elif cat:
        warnings.append(f"Ignored unsupported category '{cat}'.")

    qty = raw.get("quantity")
    if _is_finite_number(qty) and 0 < float(qty) <= 100000:
        qf = float(qty)
        draft["quantity"] = int(qf) if qf.is_integer() else round(qf, 2)
    elif qty is not None:
        warnings.append("Ignored invalid quantity (must be positive).")

    unit = str(raw.get("unit") or "").strip().lower()
    if unit in VALID_UNITS:
        draft["unit"] = unit
    elif unit:
        warnings.append(f"Ignored unsupported unit '{unit}'.")

    storage = str(raw.get("storage_condition") or "").strip().lower()
    if storage in VALID_STORAGE_CONDITIONS:
        draft["storage_condition"] = storage
    elif storage:
        warnings.append(f"Ignored unsupported storage condition '{storage}'.")

    temp = raw.get("storage_temperature_c")
    if _is_finite_number(temp) and -40.0 <= float(temp) <= 100.0:
        draft["storage_temperature_c"] = round(float(temp), 1)
    elif temp is not None:
        warnings.append("Ignored out-of-range storage temperature.")

    hours_since_prep = raw.get("hours_since_prepared")
    if _is_finite_number(hours_since_prep) and 0 <= float(hours_since_prep) <= 168:
        draft["prepared_at"] = utc_iso(now - timedelta(hours=float(hours_since_prep)))

    hours_valid = raw.get("hours_until_safe")
    if _is_finite_number(hours_valid) and 0.25 <= float(hours_valid) <= 720:
        draft["safe_until"] = utc_iso(now + timedelta(hours=float(hours_valid)))
    elif hours_valid is not None:
        warnings.append("Ignored invalid safe-consumption duration; please set deadline manually.")

    notes = raw.get("notes")
    if isinstance(notes, str) and notes.strip():
        draft["notes"] = notes.strip()[:500]

    return draft, warnings


def _deterministic_parse_listing(text: str, now: datetime) -> tuple[dict[str, Any], list[str]]:
    """Graceful deterministic keyword/regex parser used when AI is unconfigured or unavailable."""
    lowered = text.lower()
    raw: dict[str, Any] = {}
    warnings = ["Used deterministic fallback parser — verify every field carefully."]

    # Quantity & unit
    qty_match = re.search(
        r"\b(\d+(?:\.\d+)?)\s*(meals?|servings?|plates?|boxes?|packs?|packets?|kg|kgs?|kilograms?)\b",
        lowered,
    )
    if qty_match:
        raw["quantity"] = float(qty_match.group(1))
        unit_word = qty_match.group(2)
        if unit_word.startswith(("kg", "kilo")):
            raw["unit"] = UNIT_KG
        elif unit_word.startswith(("pack", "box")):
            raw["unit"] = UNIT_PACKS
        else:
            raw["unit"] = UNIT_MEALS

    # Category
    if any(k in lowered for k in ("bread", "bun", "loaf", "loaves", "bakery", "cake", "pastry", "roll", "sandwich")):
        raw["category"] = CATEGORY_BAKERY
    elif any(k in lowered for k in ("milk", "paneer", "curd", "yogurt", "cheese", "dairy", "butter")):
        raw["category"] = CATEGORY_DAIRY
    elif any(k in lowered for k in ("fruit", "vegetable", "produce", "greens", "tomato", "salad", "apple", "banana")):
        raw["category"] = CATEGORY_PRODUCE
    elif any(k in lowered for k in ("rice bag", "grain", "dry", "canned", "biscuit", "cereal", "pulses", "flour")):
        raw["category"] = CATEGORY_PACKAGED_DRY
    elif any(k in lowered for k in ("biryani", "curry", "dal", "meal", "khichdi", "pulao", "roti", "cooked", "rice", "stew", "soup")):
        raw["category"] = CATEGORY_COOKED_MEALS

    # Storage condition
    if any(k in lowered for k in ("frozen", "freezer", "deep freeze")):
        raw["storage_condition"] = STORAGE_FROZEN
    elif any(k in lowered for k in ("chilled", "refrigerat", "fridge", "cold")):
        raw["storage_condition"] = STORAGE_CHILLED
    elif any(k in lowered for k in ("hot", "warm", "insulated", "chafing")):
        raw["storage_condition"] = STORAGE_HOT_HELD
    elif any(k in lowered for k in ("ambient", "room temp", "dry shelf")):
        raw["storage_condition"] = STORAGE_AMBIENT

    # Temperature (°C)
    temp_match = re.search(r"(-?\d+(?:\.\d+)?)\s*(?:°\s*c|deg(?:rees)?\s*c|celsius)\b", lowered)
    if temp_match:
        raw["storage_temperature_c"] = float(temp_match.group(1))

    # Relative hours until safe deadline (e.g. "safe for 4 hours", "good for 3 hrs", "90 min")
    safe_hr = re.search(r"(?:safe|good|best|consume|within|valid)(?:\s+for)?\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?)\b", lowered)
    if safe_hr:
        val = float(safe_hr.group(1))
        unit_t = safe_hr.group(2)
        raw["hours_until_safe"] = val / 60.0 if unit_t.startswith("min") else val

    # Relative preparation time (e.g. "cooked 2 hours ago", "packed 30 min ago")
    prep_hr = re.search(r"(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?)\s+ago\b", lowered)
    if prep_hr:
        val = float(prep_hr.group(1))
        unit_t = prep_hr.group(2)
        raw["hours_since_prepared"] = val / 60.0 if unit_t.startswith("min") else val

    # Short food name guess (strip leading quantity/unit phrase)
    cleaned_name = re.sub(r"^\s*\d+(?:\.\d+)?\s*(?:meals?|servings?|plates?|boxes?|packs?|packets?|kg|kgs?|kilograms?)\s+(?:of\s+)?", "", text.strip(), flags=re.IGNORECASE)
    cleaned_name = re.split(r"[,.;]", cleaned_name)[0].strip()
    if cleaned_name:
        raw["food_name"] = cleaned_name[:80]

    raw["notes"] = text.strip()[:500]
    draft, val_warnings = _sanitize_draft_dict(raw, now)
    return draft, warnings + val_warnings


def parse_listing_draft(
    text: str,
    *,
    config: dict[str, Any],
    now: datetime | None = None,
) -> dict[str, Any]:
    current = now or utc_now()
    prompt = (
        "Extract structured surplus-food listing fields from the note below. "
        "Return ONLY a JSON object with optional keys: "
        "food_name (string), "
        f"category (one of {list(VALID_CATEGORIES)}), "
        "quantity (positive number), "
        f"unit (one of {list(VALID_UNITS)}), "
        f"storage_condition (one of {list(VALID_STORAGE_CONDITIONS)}), "
        "storage_temperature_c (number or null), "
        "hours_since_prepared (number >= 0 or null), "
        "hours_until_safe (positive number or null), "
        "notes (short string). "
        "Do NOT invent pickup coordinates, NGO names, or food-safety certifications.\n\n"
        f"Note: {text}"
    )

    ai_text, provider, err = _invoke_provider(prompt, config=config, json_mode=True)
    if ai_text and provider:
        try:
            parsed = json.loads(_strip_code_fences(ai_text))
            draft, warnings = _sanitize_draft_dict(parsed, current)
            if draft:
                return {
                    "draft": draft,
                    "source": "ai",
                    "provider": provider,
                    "fallback": False,
                    "warnings": warnings,
                    "disclaimer": AI_PARSE_DISCLAIMER,
                }
            err = "AI response contained no valid fields."
        except json.JSONDecodeError:
            err = "AI returned malformed JSON."

    draft, warnings = _deterministic_parse_listing(text, current)
    if err and err != "No AI API key configured.":
        warnings.insert(0, f"AI unavailable ({err})")
    return {
        "draft": draft,
        "source": "deterministic_fallback",
        "provider": "deterministic_fallback",
        "fallback": True,
        "warnings": warnings,
        "disclaimer": AI_PARSE_DISCLAIMER,
    }


def _deterministic_explanation(batch_doc: dict[str, Any], match_entry: dict[str, Any]) -> str:
    b_qty = batch_doc.get("quantity")
    b_unit = batch_doc.get("unit")
    score = match_entry.get("match_score")
    dist = match_entry.get("distance_km")
    est = round(float(match_entry.get("estimated_pickup_minutes") or 0))
    rem = round(float(match_entry.get("remaining_minutes") or 0))
    cap = match_entry.get("capacity_available")
    return (
        f"This recipient ranks with a deterministic match score of {score}/100 for {b_qty} {b_unit}. "
        f"At approx. {dist:.1f} km away with {cap} {b_unit} available capacity, an estimated "
        f"~{est} min pickup fits within the ~{rem} min remaining planning window. "
        "Confirm final handling and pickup logistics directly with the organization."
    )


def explain_match_result(
    batch_doc: dict[str, Any],
    match_entry: dict[str, Any],
    *,
    config: dict[str, Any],
) -> dict[str, Any]:
    """Explain an already-computed deterministic match without sending private/PII data externally."""
    safe_context = {
        "category": batch_doc.get("category"),
        "quantity": batch_doc.get("quantity"),
        "unit": batch_doc.get("unit"),
        "storage_condition": batch_doc.get("storage_condition"),
        "urgency_level": batch_doc.get("urgency_level"),
        "urgency_score": batch_doc.get("urgency_score"),
        "remaining_minutes": round(float(match_entry.get("remaining_minutes") or 0), 1),
        "match_score": match_entry.get("match_score"),
        "rank": match_entry.get("rank"),
        "distance_km": match_entry.get("distance_km"),
        "capacity_available": match_entry.get("capacity_available"),
        "estimated_pickup_minutes": match_entry.get("estimated_pickup_minutes"),
        "score_breakdown": match_entry.get("score_breakdown"),
    }
    prompt = (
        "Write a concise, clear 2-3 sentence operational explanation for a food donor summarizing "
        "why this eligible NGO ranked with the given deterministic match score. "
        "Use ONLY the numbers provided below. Do NOT claim food-safety certification, guaranteed "
        "live ETAs, or invent recipient details.\n\n"
        f"Data: {json.dumps(safe_context)}"
    )

    ai_text, provider, err = _invoke_provider(prompt, config=config, json_mode=False)
    if ai_text and provider:
        cleaned = re.sub(r"\s+", " ", ai_text).strip()
        # Reject suspicious outputs containing URLs/HTML tags or truncated trailing fragments.
        if (
            20 <= len(cleaned) <= 700
            and "<script" not in cleaned.lower()
            and "http://" not in cleaned.lower()
            and cleaned[-1] in ".!?"
        ):
            return {
                "explanation": cleaned,
                "source": "ai",
                "provider": provider,
                "fallback": False,
                "disclaimer": AI_EXPLAIN_DISCLAIMER,
            }
        err = "AI explanation failed safety validation."

    fallback_text = _deterministic_explanation(batch_doc, match_entry)
    return {
        "explanation": fallback_text,
        "source": "deterministic_fallback",
        "provider": "deterministic_fallback",
        "fallback": True,
        "warning": err if err and err != "No AI API key configured." else None,
        "disclaimer": AI_EXPLAIN_DISCLAIMER,
    }
