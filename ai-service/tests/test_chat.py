from concurrent.futures import TimeoutError as FuturesTimeoutError
from fastapi.testclient import TestClient
from app.config import settings
from app.main import app
from app.routers import chat as chat_router
from app.schemas import IntentResponse, IntentScore
from app.services import rag_chat
from app.services.intent_baseline import get_active_intent_model_version

client = TestClient(app)


def test_chat_recipe_impact_with_snapshot():
    payload = {
        "text": "kalau sirup karamel habis, menu apa yang kena?",
        "stock_snapshot": [
            {
                "id": "KOP15",
                "name": "Sirup caramel",
                "current_stock": 0.125,
                "minimum_stock": 0.5,
                "unit": "botol",
                "status": "menipis",
            }
        ],
        "forecast": [],
    }
    res = client.post("/v1/chat", json=payload)
    assert res.status_code == 200
    body = res.json()
    assert body["intent"] == "tanya_resep_sop"
    assert "Master_Bahan:KOP15" in body["sources"]
    assert len(body["actions"]) >= 1


def test_chat_out_of_context_guardrail():
    res = client.post("/v1/chat", json={"text": "prediksi cuaca yogyakarta hari ini?"})
    assert res.status_code == 200
    body = res.json()
    assert body["intent"] == "di_luar_konteks"
    assert body["actions"] == []
    assert "Hidji Coffee & Matcha" in body["answer"]


OUT_OF_CONTEXT_QUESTIONS = [
    "siapa presiden indonesia sekarang?",
    "prediksi cuaca yogyakarta besok cerah atau hujan?",
    "skor pertandingan bola semalam berapa?",
    "ajarin cara coding python loop dong",
    "minta resep nasi goreng kampung yang enak",
    "berita gosip artis hari ini apa?",
    "harga bitcoin hari ini naik atau turun?",
    "rekomendasi film netflix terbaru dong",
    "jadwal kereta api jogja ke jakarta jam berapa?",
    "berapa hasil 25 dikali 48?",
    "cara daftar cpns tahun ini gimana?",
    "siapa pemenang piala dunia terakhir?",
]


def test_chat_rejects_twelve_out_of_context_questions():
    for question in OUT_OF_CONTEXT_QUESTIONS:
        res = client.post("/v1/chat", json={"text": question})
        assert res.status_code == 200, f"Failed status for: {question}"
        body = res.json()
        assert body["intent"] == "di_luar_konteks", f"Wrong intent for '{question}': {body['intent']}"
        assert body["actions"] == [], f"Unexpected actions for: {question}"
        assert "Hidji Coffee & Matcha" in body["answer"], f"Unexpected answer for: {question}"


def test_chat_reports_active_intent_model_version():
    expected_version = get_active_intent_model_version()
    assert expected_version == "tfidf-logreg-v1.1"
    res = client.post("/v1/chat", json={"text": "kalau sirup karamel habis, menu apa yang kena?"})
    assert res.status_code == 200
    body = res.json()
    assert body["model_version"] == expected_version


def test_chat_rag_retrieval_for_sop_and_kb_parameters():
    res_pink = client.post("/v1/chat", json={"text": "perisa pink matcha pakai sirup apa?"})
    assert res_pink.status_code == 200
    body_pink = res_pink.json()
    assert body_pink["intent"] == "tanya_resep_sop"
    assert len(body_pink["sources"]) > 0
    assert any(src.startswith("SOP:") for src in body_pink["sources"])
    assert "strawberry" in body_pink["answer"].lower()

    res_addon = client.post("/v1/chat", json={"text": "add-on apa saja yang dipakai pelanggan?"})
    assert res_addon.status_code == 200
    body_addon = res_addon.json()
    assert body_addon["intent"] == "tanya_resep_sop"
    assert len(body_addon["sources"]) > 0
    assert "oat milk" in body_addon["answer"].lower()


def test_chat_rag_fallback_when_gemini_errors_or_times_out(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "fake-test-key-for-fallback")

    def _raise_error(_prompt: str) -> str:
        raise RuntimeError("429 quota exceeded")

    monkeypatch.setattr(rag_chat, "_call_gemini_text", _raise_error)
    res_err = client.post("/v1/chat", json={"text": "perisa pink matcha pakai sirup apa?"})
    assert res_err.status_code == 200
    body_err = res_err.json()
    assert body_err["fallback_used"] is True
    assert "strawberry" in body_err["answer"].lower()
    assert len(body_err["sources"]) > 0

    def _raise_timeout(_prompt: str) -> str:
        raise FuturesTimeoutError("simulated timeout")

    monkeypatch.setattr(rag_chat, "_call_gemini_text", _raise_timeout)
    res_timeout = client.post("/v1/chat", json={"text": "add-on apa saja yang dipakai pelanggan?"})
    assert res_timeout.status_code == 200
    body_timeout = res_timeout.json()
    assert body_timeout["fallback_used"] is True
    assert "oat milk" in body_timeout["answer"].lower()
    assert len(body_timeout["sources"]) > 0


def test_chat_needs_clarification_returns_polite_prompt(monkeypatch):
    def _low_conf_classify(text: str, top_k: int = 3) -> IntentResponse:
        return IntentResponse(
            intent="cek_stok",
            confidence=0.38,
            needs_clarification=True,
            normalized_text=text.lower(),
            entities=[],
            top_k=[
                IntentScore(intent="cek_stok", confidence=0.38),
                IntentScore(intent="tanya_resep_sop", confidence=0.32),
                IntentScore(intent="minta_rekomendasi", confidence=0.30),
            ],
            model_version="tfidf-logreg-v1.1",
            latency_ms=1.0,
        )

    monkeypatch.setattr(chat_router, "classify_intent", _low_conf_classify)
    res = client.post("/v1/chat", json={"text": "gimana ya ini bahan"})
    assert res.status_code == 200
    body = res.json()
    assert body["confidence"] < 0.50
    assert body["sources"] == []
    assert body["actions"] == []
    assert body["model_version"] == get_active_intent_model_version()
    answer_lower = body["answer"].lower()
    assert "perjelas" in answer_lower
    assert "stok" in answer_lower
    assert "restock" in answer_lower
    assert "supplier" in answer_lower
    assert "resep" in answer_lower or "sop" in answer_lower
    assert "kendala" in answer_lower


def test_chat_rag_local_fallback_rejects_unbacked_sop_or_attribute_questions(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "")

    res_temp = client.post("/v1/chat", json={"text": "berapa suhu penyimpanan susu sesuai SOP?"})
    assert res_temp.status_code == 200
    body_temp = res_temp.json()
    assert body_temp["fallback_used"] is True
    assert "belum tersedia" in body_temp["answer"].lower()
    assert "flavour latte" not in body_temp["answer"].lower()
    assert "resep/bom" not in body_temp["answer"].lower()

    res_price = client.post("/v1/chat", json={"text": "berapa harga jual cafe latte ice sesuai SOP?"})
    assert res_price.status_code == 200
    body_price = res_price.json()
    assert body_price["fallback_used"] is True
    assert "belum tersedia" in body_price["answer"].lower()
    assert "resep/bom" not in body_price["answer"].lower()

    res_ratio = client.post("/v1/chat", json={"text": "berapa rasio kopi dan susu untuk Cafe Latte Ice?"})
    assert res_ratio.status_code == 200
    body_ratio = res_ratio.json()
    assert "biji kopi" in body_ratio["answer"].lower()
    assert "susu uht" in body_ratio["answer"].lower()


def test_chat_rag_local_fallback_answers_operational_sop_questions(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "")

    res_hours = client.post("/v1/chat", json={"text": "SOP jam buka Hidji?"})
    assert res_hours.status_code == 200
    body_hours = res_hours.json()
    assert body_hours["intent"] == "tanya_resep_sop"
    assert "belum tersedia" not in body_hours["answer"].lower()
    assert "09.00-17.00" in body_hours["answer"]
    assert "SOP:jam_operasional" in body_hours["sources"]

    res_closing = client.post("/v1/chat", json={"text": "bagaimana SOP closing shift?"})
    assert res_closing.status_code == 200
    body_closing = res_closing.json()
    assert body_closing["intent"] == "tanya_resep_sop"
    assert "belum tersedia" not in body_closing["answer"].lower()
    assert "16.40" in body_closing["answer"]
    assert "closing" in body_closing["answer"].lower()
    assert "SOP:jadwal_closing" in body_closing["sources"]


def test_chat_rag_local_fallback_rejects_unbacked_operational_sop_questions(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "")

    for question in (
        "bagaimana SOP jam istirahat?",
        "bagaimana SOP pergantian shift barista?",
    ):
        res = client.post("/v1/chat", json={"text": question})
        assert res.status_code == 200, f"Failed status for: {question}"
        body = res.json()
        assert body["fallback_used"] is True
        assert "belum tersedia" in body["answer"].lower(), f"Expected no-match for: {question}"

