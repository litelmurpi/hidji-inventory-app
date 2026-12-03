from fastapi.testclient import TestClient
from app.main import app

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
