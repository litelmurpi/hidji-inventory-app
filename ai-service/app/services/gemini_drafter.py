import json
import re
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
from app.config import settings
from app.prompts.templates import build_restock_advice_prompt
from app.schemas import RestockItemAdvice, RestockItemInput, WhatsAppDraft
from app.services.fallback_drafter import (
    build_fallback_drafts,
    build_fallback_summary,
    build_wa_link,
    group_items_by_supplier,
)


def _strip_literal_names(text: str, literal_names: list[str] | None = None) -> str:
    """Remove literal item/supplier names (longest first, case-insensitive) before number checks."""
    cleaned = text
    if not literal_names:
        return cleaned
    unique_names = sorted({name.strip() for name in literal_names if name and name.strip()}, key=len, reverse=True)
    for name in unique_names:
        cleaned = re.sub(re.escape(name), " ", cleaned, flags=re.IGNORECASE)
    return cleaned


def _extract_numbers(text: str) -> list[str]:
    return re.findall(r"\d+(?:[.,]\d+)*", text)


_CURRENCY_PATTERNS = (
    re.compile(r"\b(?:rp\.?|idr)\s*\d", re.IGNORECASE),
    re.compile(r"\d\s*(?:rupiah|rb|ribu|jt|juta)\b", re.IGNORECASE),
)


def _has_currency_pattern(cleaned_text: str) -> bool:
    return any(pattern.search(cleaned_text) for pattern in _CURRENCY_PATTERNS)


def _passes_numeric_guardrail(
    text: str,
    expected_quantities: list[int],
    literal_names: list[str] | None = None,
) -> bool:
    """Verify every server-computed recommended_qty appears verbatim and no foreign/currency numbers exist."""
    cleaned = _strip_literal_names(text, literal_names)
    if _has_currency_pattern(cleaned):
        return False
    numbers_in_text = set(_extract_numbers(cleaned))
    expected_strs = {str(qty) for qty in expected_quantities}
    return numbers_in_text == expected_strs


def _passes_summary_guardrail(
    summary: str,
    expected_quantities: set[str],
    item_count: int,
    supplier_count: int,
    literal_names: list[str] | None = None,
) -> bool:
    """Verify summary has no currency patterns and only allowed quantities or contextual counts."""
    cleaned = _strip_literal_names(summary, literal_names)
    if _has_currency_pattern(cleaned):
        return False

    for match in re.finditer(r"(\d+(?:[.,]\d+)*)(?:\s+([a-zA-Z]+))?", cleaned):
        num_str = match.group(1)
        next_word = (match.group(2) or "").lower()
        if next_word in {"bahan", "item"} and num_str == str(item_count):
            continue
        if next_word == "supplier" and num_str == str(supplier_count):
            continue
        if num_str not in expected_quantities:
            return False

    return True


def _call_gemini_json(prompt: str) -> dict:
    from google import genai

    client = genai.Client(api_key=settings.gemini_api_key)
    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config={"response_mime_type": "application/json", "temperature": 0.1},
    )
    return json.loads(response.text)


def generate_summary_and_drafts(
    inputs: list[RestockItemInput],
    advices: list[RestockItemAdvice],
) -> tuple[str, list[WhatsAppDraft], bool, str | None, str]:
    """Return (summary, drafts, fallback_used, fallback_reason, model_version)."""
    grouped = group_items_by_supplier(inputs, advices)
    if not grouped:
        return build_fallback_summary(advices), [], False, None, settings.gemini_model

    if not settings.is_llm_configured:
        return (
            build_fallback_summary(advices),
            build_fallback_drafts(inputs, advices),
            True,
            "llm_not_configured",
            "local-template-v1.0",
        )

    prompt_payload = {
        "suppliers": [
            {
                "supplier_id": sid,
                "supplier_name": data["supplier_name"],
                "orders": [
                    {"name": it.name, "recommended_qty": it.recommended_qty, "unit": it.unit}
                    for it in data["items"]
                ],
            }
            for sid, data in grouped.items()
        ]
    }
    prompt = build_restock_advice_prompt(prompt_payload)

    pool = ThreadPoolExecutor(max_workers=1)
    try:
        future = pool.submit(_call_gemini_json, prompt)
        parsed = future.result(timeout=settings.llm_timeout_seconds)
    except FuturesTimeoutError:
        return (
            build_fallback_summary(advices),
            build_fallback_drafts(inputs, advices),
            True,
            "llm_timeout",
            "local-template-v1.0",
        )
    except Exception as exc:
        err_str = str(exc).lower()
        is_quota = "429" in err_str or "quota" in err_str or "resource_exhausted" in err_str
        reason = "llm_quota_exceeded" if is_quota else "llm_error"
        return (
            build_fallback_summary(advices),
            build_fallback_drafts(inputs, advices),
            True,
            reason,
            "local-template-v1.0",
        )
    finally:
        pool.shutdown(wait=False, cancel_futures=True)

    if not isinstance(parsed, dict) or not isinstance(parsed.get("drafts"), dict):
        return (
            build_fallback_summary(advices),
            build_fallback_drafts(inputs, advices),
            True,
            "llm_error",
            "local-template-v1.0",
        )

    order_items = [it for data in grouped.values() for it in data["items"]]
    all_literal_names = [
        *(data["supplier_name"] for data in grouped.values()),
        *(it.name for it in order_items),
    ]
    expected_summary_quantities = {str(it.recommended_qty) for it in order_items}

    summary = str(parsed.get("summary", "")).strip() or build_fallback_summary(advices)
    if not _passes_summary_guardrail(
        summary,
        expected_summary_quantities,
        item_count=len(order_items),
        supplier_count=len(grouped),
        literal_names=all_literal_names,
    ):
        return (
            build_fallback_summary(advices),
            build_fallback_drafts(inputs, advices),
            True,
            "numeric_guardrail_triggered",
            "local-template-v1.0",
        )

    raw_drafts = parsed["drafts"]
    drafts: list[WhatsAppDraft] = []

    for supplier_id, data in grouped.items():
        msg = str(raw_drafts.get(supplier_id, "")).strip()
        expected_qtys = [it.recommended_qty for it in data["items"]]
        supplier_literal_names = [data["supplier_name"], *(it.name for it in data["items"])]
        if not msg or not _passes_numeric_guardrail(msg, expected_qtys, supplier_literal_names):
            return (
                build_fallback_summary(advices),
                build_fallback_drafts(inputs, advices),
                True,
                "numeric_guardrail_triggered",
                "local-template-v1.0",
            )
        drafts.append(
            WhatsAppDraft(
                supplier_id=supplier_id,
                supplier_name=data["supplier_name"],
                message=msg,
                wa_link=build_wa_link(data["supplier_phone"], msg),
            )
        )

    return summary, drafts, False, None, settings.gemini_model
