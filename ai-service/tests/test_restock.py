import time
from fastapi.testclient import TestClient
from app.config import settings
from app.main import app
from app.services import gemini_drafter

client = TestClient(app)


def test_restock_advice_deterministic_and_local_fallback():
    payload = {
        "date": "2026-11-23",
        "items": [
            {
                "id": "KOP03",
                "name": "Susu UHT",
                "unit": "liter",
                "current_stock": 1.5,
                "minimum_stock": 3.0,
                "forecast_next_day": 4.5,
                "lead_time_days": 1,
                "pack_size": 1,
                "supplier_id": "SUPP-01",
                "supplier_name": "Supplier Susu Diamond",
                "supplier_phone": "6281234567890",
            },
            {
                "id": "KOP15",
                "name": "Sirup caramel",
                "unit": "botol",
                "current_stock": 0.125,
                "minimum_stock": 0.5,
                "forecast_next_day": 0.25,
                "lead_time_days": 1,
                "pack_size": 1,
                "supplier_id": "SUPP-02",
                "supplier_name": "Supplier Bahan Kopi Jogja",
                "supplier_phone": "6281987654321",
            },
        ],
    }
    res = client.post("/v1/restock/advice", json=payload)
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "success"

    kop03 = next(it for it in body["items"] if it["id"] == "KOP03")
    assert kop03["stock_status"] == "menipis"
    # max(3*2, 4.5*(1+1)) - 1.5 = 9 - 1.5 = 7.5 -> ceil to 8
    assert kop03["recommended_qty"] == 8
    assert len(kop03["affected_menus"]) > 0

    assert len(body["drafts"]) == 2
    assert body["drafts"][0]["wa_link"].startswith("https://wa.me/")
    assert body["fallback_used"] is True


def _single_item_payload(
    *,
    item_id: str = "KOP03",
    name: str = "Susu UHT",
    unit: str = "liter",
    current_stock: float = 1.5,
    minimum_stock: float = 3.0,
    forecast_next_day: float = 4.5,
    supplier_id: str = "SUPP-01",
    supplier_name: str = "Supplier Susu Diamond",
) -> dict:
    return {
        "date": "2026-11-23",
        "items": [
            {
                "id": item_id,
                "name": name,
                "unit": unit,
                "current_stock": current_stock,
                "minimum_stock": minimum_stock,
                "forecast_next_day": forecast_next_day,
                "lead_time_days": 1,
                "pack_size": 1,
                "supplier_id": supplier_id,
                "supplier_name": supplier_name,
                "supplier_phone": "6281234567890",
            }
        ],
    }


def test_restock_advice_gemini_success(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "fake-gemini-key")

    def _mock_gemini(_prompt: str) -> dict:
        return {
            "summary": "Perlu restok Susu UHT sebanyak 8 liter segera.",
            "drafts": {
                "SUPP-01": "Halo Supplier Susu Diamond, mohon kirim Susu UHT sebanyak 8 liter. Terima kasih!"
            },
        }

    monkeypatch.setattr(gemini_drafter, "_call_gemini_json", _mock_gemini)
    res = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res.status_code == 200
    body = res.json()
    assert body["fallback_used"] is False
    assert body["fallback_reason"] is None
    assert body["model_version"] == settings.gemini_model
    assert len(body["drafts"]) == 1
    assert "8 liter" in body["drafts"][0]["message"]
    assert body["drafts"][0]["wa_link"].startswith("https://wa.me/6281234567890?text=")


def test_restock_advice_gemini_timeout_falls_back(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "fake-gemini-key")
    monkeypatch.setattr(settings, "llm_timeout_seconds", 0.05)

    def _slow_gemini(_prompt: str) -> dict:
        time.sleep(0.3)
        return {"summary": "late", "drafts": {}}

    monkeypatch.setattr(gemini_drafter, "_call_gemini_json", _slow_gemini)
    start = time.monotonic()
    res = client.post("/v1/restock/advice", json=_single_item_payload())
    elapsed = time.monotonic() - start
    assert res.status_code == 200
    assert elapsed < 0.25
    body = res.json()
    assert body["fallback_used"] is True
    assert body["fallback_reason"] == "llm_timeout"
    assert body["model_version"] == "local-template-v1.0"
    assert len(body["drafts"]) == 1


def test_restock_advice_gemini_quota_exceeded_falls_back(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "fake-gemini-key")

    for err_msg in ("429 Too Many Requests", "RESOURCE_EXHAUSTED: quota exceeded"):
        def _raise_quota(_prompt: str, msg: str = err_msg) -> dict:
            raise RuntimeError(msg)

        monkeypatch.setattr(gemini_drafter, "_call_gemini_json", _raise_quota)
        res = client.post("/v1/restock/advice", json=_single_item_payload())
        assert res.status_code == 200
        body = res.json()
        assert body["fallback_used"] is True
        assert body["fallback_reason"] == "llm_quota_exceeded"
        assert body["model_version"] == "local-template-v1.0"


def test_restock_advice_numeric_guardrail(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "fake-gemini-key")

    # (a) LLM alters recommended_qty (8 -> 10)
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Restok",
            "drafts": {"SUPP-01": "Halo, pesan Susu UHT sebanyak 10 liter ya."},
        },
    )
    res_altered = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res_altered.status_code == 200
    assert res_altered.json()["fallback_used"] is True
    assert res_altered.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # (b) LLM injects foreign price/number (250000)
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Restok",
            "drafts": {"SUPP-01": "Halo, pesan Susu UHT 8 liter total harga Rp 250000."},
        },
    )
    res_foreign = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res_foreign.status_code == 200
    assert res_foreign.json()["fallback_used"] is True
    assert res_foreign.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # (c) Item/supplier name contains numbers ('Plastik takeaway 2 cup', 'Supplier A3') with qty=5 -> allowed
    # max(2*2, 3*(1+1)) - 1 = 6 - 1 = 5
    payload_with_nums = _single_item_payload(
        item_id="BAR14",
        name="Plastik takeaway 2 cup",
        unit="pack",
        current_stock=1.0,
        minimum_stock=2.0,
        forecast_next_day=3.0,
        supplier_name="Supplier A3",
    )
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Restok plastik takeaway.",
            "drafts": {
                "SUPP-01": "Halo Supplier A3, pesan Plastik takeaway 2 cup sebanyak 5 pack."
            },
        },
    )
    res_allowed = client.post("/v1/restock/advice", json=payload_with_nums)
    assert res_allowed.status_code == 200
    body_allowed = res_allowed.json()
    assert body_allowed["fallback_used"] is False
    assert body_allowed["fallback_reason"] is None


def test_restock_advice_malformed_gemini_response_falls_back(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "fake-gemini-key")

    for bad_response in (["not", "a", "dict"], {"summary": "ok", "drafts": ["bad"]}):
        monkeypatch.setattr(gemini_drafter, "_call_gemini_json", lambda _p, r=bad_response: r)
        res = client.post("/v1/restock/advice", json=_single_item_payload())
        assert res.status_code == 200
        body = res.json()
        assert body["fallback_used"] is True
        assert body["fallback_reason"] == "llm_error"
        assert body["model_version"] == "local-template-v1.0"


def test_restock_advice_validation_error_and_internal_auth(monkeypatch):
    # 422 on empty items
    res_empty = client.post("/v1/restock/advice", json={"date": "2026-11-23", "items": []})
    assert res_empty.status_code == 422
    body_empty = res_empty.json()
    assert body_empty["status"] == "error"
    assert body_empty["error"]["code"] == "VALIDATION_ERROR"

    # 422 on negative current_stock
    res_neg = client.post("/v1/restock/advice", json=_single_item_payload(current_stock=-1.0))
    assert res_neg.status_code == 422
    assert res_neg.json()["error"]["code"] == "VALIDATION_ERROR"

    # 401 when ai_service_internal_key is set and header is missing/wrong; 200 when valid
    monkeypatch.setattr(settings, "ai_service_internal_key", "secret-internal-key")
    payload = _single_item_payload()

    res_missing = client.post("/v1/restock/advice", json=payload)
    assert res_missing.status_code == 401
    assert res_missing.json()["error"]["code"] == "UNAUTHORIZED"

    res_wrong = client.post(
        "/v1/restock/advice",
        json=payload,
        headers={"X-Internal-Key": "wrong-key"},
    )
    assert res_wrong.status_code == 401
    assert res_wrong.json()["error"]["code"] == "UNAUTHORIZED"

    res_ok = client.post(
        "/v1/restock/advice",
        json=payload,
        headers={"X-Internal-Key": "secret-internal-key"},
    )
    assert res_ok.status_code == 200


def test_restock_advice_numeric_guardrail_regressions(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "fake-gemini-key")

    # 1) Supplier A8 with recommended_qty=8, but draft omits quantity 8 -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Restok Susu UHT 8 liter.",
            "drafts": {"SUPP-01": "Halo Supplier A8, pesan Susu UHT."},
        },
    )
    res_omitted = client.post(
        "/v1/restock/advice",
        json=_single_item_payload(supplier_name="Supplier A8"),
    )
    assert res_omitted.status_code == 200
    assert res_omitted.json()["fallback_used"] is True
    assert res_omitted.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # 2) Wrong decimal quantities ('8,5 liter' with name 'Susu UHT 5', and '8.8 liter') -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Restok Susu UHT 5 sebanyak 8 liter.",
            "drafts": {"SUPP-01": "Halo, pesan Susu UHT 5 sebanyak 8,5 liter."},
        },
    )
    res_comma_dec = client.post(
        "/v1/restock/advice",
        json=_single_item_payload(name="Susu UHT 5"),
    )
    assert res_comma_dec.status_code == 200
    assert res_comma_dec.json()["fallback_used"] is True
    assert res_comma_dec.json()["fallback_reason"] == "numeric_guardrail_triggered"

    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Restok Susu UHT sebanyak 8 liter.",
            "drafts": {"SUPP-01": "Halo, pesan Susu UHT sebanyak 8.8 liter."},
        },
    )
    res_dot_dec = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res_dot_dec.status_code == 200
    assert res_dot_dec.json()["fallback_used"] is True
    assert res_dot_dec.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # 3) Supplier name contains '250000' but draft adds 'harga Rp250000' -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Restok Susu UHT sebanyak 8 liter.",
            "drafts": {
                "SUPP-01": "Halo Supplier 250000, pesan Susu UHT 8 liter harga Rp250000."
            },
        },
    )
    res_dup_num = client.post(
        "/v1/restock/advice",
        json=_single_item_payload(supplier_name="Supplier 250000"),
    )
    assert res_dup_num.status_code == 200
    assert res_dup_num.json()["fallback_used"] is True
    assert res_dup_num.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # 4) Summary hallucinates numbers even when draft is valid -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Pesan Susu UHT 999 liter, biaya Rp250000.",
            "drafts": {"SUPP-01": "Halo Supplier Susu Diamond, pesan Susu UHT 8 liter."},
        },
    )
    res_bad_summary = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res_bad_summary.status_code == 200
    assert res_bad_summary.json()["fallback_used"] is True
    assert res_bad_summary.json()["fallback_reason"] == "numeric_guardrail_triggered"


def test_restock_advice_summary_and_currency_guardrail_regressions(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "fake-gemini-key")

    # a) 1 item (recommended_qty=8), 1 supplier: summary says "1 liter" -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Pesan Susu UHT sebanyak 1 liter.",
            "drafts": {"SUPP-01": "Halo Supplier Susu Diamond, pesan Susu UHT 8 liter."},
        },
    )
    res_wrong_unit_qty = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res_wrong_unit_qty.status_code == 200
    assert res_wrong_unit_qty.json()["fallback_used"] is True
    assert res_wrong_unit_qty.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # b) Summary uses currency prefix with allowed digit ("Rp8") -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Pesan Susu UHT 8 liter dengan harga Rp8.",
            "drafts": {"SUPP-01": "Halo Supplier Susu Diamond, pesan Susu UHT 8 liter."},
        },
    )
    res_summary_currency = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res_summary_currency.status_code == 200
    assert res_summary_currency.json()["fallback_used"] is True
    assert res_summary_currency.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # c) Draft uses currency prefix with allowed digit ("Rp8") -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Perlu restock 1 bahan ke 1 supplier: Susu UHT 8 liter.",
            "drafts": {"SUPP-01": "Halo Supplier Susu Diamond, pesan Susu UHT 8 liter, total Rp8."},
        },
    )
    res_draft_currency = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res_draft_currency.status_code == 200
    assert res_draft_currency.json()["fallback_used"] is True
    assert res_draft_currency.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # d) Summary with contextual counts ("1 bahan", "1 supplier") and qty 8 -> allowed
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Perlu restock 1 bahan ke 1 supplier: Susu UHT 8 liter.",
            "drafts": {"SUPP-01": "Halo Supplier Susu Diamond, pesan Susu UHT 8 liter."},
        },
    )
    res_valid = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res_valid.status_code == 200
    assert res_valid.json()["fallback_used"] is False
    assert res_valid.json()["fallback_reason"] is None


def test_restock_advice_item_qty_binding_and_summary_count(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "fake-gemini-key")

    # 1) Wrong item count in summary even when number equals recommended_qty (8) -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Terdapat 8 bahan yang perlu dipesan.",
            "drafts": {"SUPP-01": "Halo Supplier Susu Diamond, pesan Susu UHT 8 liter."},
        },
    )
    res_bad_count = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res_bad_count.status_code == 200
    assert res_bad_count.json()["fallback_used"] is True
    assert res_bad_count.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # 2) Two items on same supplier: Susu UHT (qty=8) and Sirup Karamel (qty=4)
    two_items_payload = {
        "date": "2026-11-23",
        "items": [
            _single_item_payload(supplier_name="Supplier A")["items"][0],
            {
                "id": "KOP15",
                "name": "Sirup Karamel",
                "unit": "botol",
                "current_stock": 0.0,
                "minimum_stock": 2.0,
                "forecast_next_day": 2.0,
                "lead_time_days": 1,
                "pack_size": 1,
                "supplier_id": "SUPP-01",
                "supplier_name": "Supplier A",
                "supplier_phone": "6281234567890",
            },
        ],
    }

    # Swapped quantities in draft -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Pesan Susu UHT 8 liter dan Sirup Karamel 4 botol.",
            "drafts": {
                "SUPP-01": "Halo Supplier A, pesan Susu UHT 4 liter dan Sirup Karamel 8 botol."
            },
        },
    )
    res_swapped_draft = client.post("/v1/restock/advice", json=two_items_payload)
    assert res_swapped_draft.status_code == 200
    assert res_swapped_draft.json()["fallback_used"] is True
    assert res_swapped_draft.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # Swapped quantities in summary even with valid draft -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Pesan Susu UHT 4 liter dan Sirup Karamel 8 botol.",
            "drafts": {
                "SUPP-01": "Halo Supplier A, pesan Susu UHT 8 liter dan Sirup Karamel 4 botol."
            },
        },
    )
    res_swapped_summary = client.post("/v1/restock/advice", json=two_items_payload)
    assert res_swapped_summary.status_code == 200
    assert res_swapped_summary.json()["fallback_used"] is True
    assert res_swapped_summary.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # Correctly bound quantities in both summary and draft -> allowed
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Perlu restock 2 bahan ke 1 supplier: Susu UHT 8 liter dan Sirup Karamel 4 botol.",
            "drafts": {
                "SUPP-01": "Halo Supplier A, pesan Susu UHT 8 liter dan Sirup Karamel 4 botol."
            },
        },
    )
    res_valid_two = client.post("/v1/restock/advice", json=two_items_payload)
    assert res_valid_two.status_code == 200
    assert res_valid_two.json()["fallback_used"] is False
    assert res_valid_two.json()["fallback_reason"] is None

    # Ambiguous shared quantity in summary (Susu UHT has no own qty) -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Pesan Susu UHT dan Sirup Karamel masing-masing sebanyak 4.",
            "drafts": {
                "SUPP-01": "Halo Supplier A, pesan Susu UHT 8 liter dan Sirup Karamel 4 botol."
            },
        },
    )
    res_shared_qty = client.post("/v1/restock/advice", json=two_items_payload)
    assert res_shared_qty.status_code == 200
    assert res_shared_qty.json()["fallback_used"] is True
    assert res_shared_qty.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # Quantity number in summary without any item name -> rejected
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Pesan sebanyak 8 liter.",
            "drafts": {"SUPP-01": "Halo Supplier Susu Diamond, pesan Susu UHT 8 liter."},
        },
    )
    res_orphan_qty = client.post("/v1/restock/advice", json=_single_item_payload())
    assert res_orphan_qty.status_code == 200
    assert res_orphan_qty.json()["fallback_used"] is True
    assert res_orphan_qty.json()["fallback_reason"] == "numeric_guardrail_triggered"

    # Summary with only counts (no quantity numbers) -> allowed
    monkeypatch.setattr(
        gemini_drafter,
        "_call_gemini_json",
        lambda _p: {
            "summary": "Perlu restock 2 bahan ke 1 supplier: Susu UHT dan Sirup Karamel.",
            "drafts": {
                "SUPP-01": "Halo Supplier A, pesan Susu UHT 8 liter dan Sirup Karamel 4 botol."
            },
        },
    )
    res_counts_only = client.post("/v1/restock/advice", json=two_items_payload)
    assert res_counts_only.status_code == 200
    assert res_counts_only.json()["fallback_used"] is False
    assert res_counts_only.json()["fallback_reason"] is None
