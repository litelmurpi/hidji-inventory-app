# Hidji AI Service (`ai-service`)

Microservice Python berbasis **FastAPI** untuk sistem manajemen persediaan dan rekomendasi restock bahan baku **Hidji Coffee & Matcha** (Tim Matchamind, ID `A26-CS111` — Capstone Asah 2026).

---

## 1. Permasalahan yang Diselesaikan (Problem Statement)

* **Pengguna Sasaran:** General Manager / PIC Operasional (Mas Yasa) dan 4 barista part-time di gerai **Hidji Coffee & Matcha** (area Fakultas Farmasi UGM).
* **Kondisi Sebelum Solusi:** Pencatatan stok bahan baku (biji kopi, susu UHT, bubuk matcha, sirup, cup) masih menggunakan buku kertas manual. Catatan fisik rawan tercecer atau terlewat saat jam sibuk, sehingga bahan sering baru disadari habis di tengah operasional dan memaksa belanja darurat eceran yang memotong margin laba.
* **Peran Layanan AI (`ai-service`):**
  1. **Klasifikasi Intent Asisten Restock:** Memahami pertanyaan dan perintah staf dalam bahasa Indonesia sehari-hari (termasuk singkatan seperti `brp`, `yg`, `hbs`) ke dalam 6 kategori intent untuk mengarahkan alur asisten secara tepat.
  2. **Adapter Forecasting Kebutuhan Harian:** Menjalankan inferensi model proyeksi kebutuhan bahan baku dari tim Data Science (36 bahan baku master dengan routing `Ridge Regression` + `MA5` serta konversi satuan otomatis).
  3. **Restock Advisor & Draf WhatsApp:** Menghitung kuantitas belanja secara deterministik (*zero-hallucination math*) lalu menyusun rangkuman dan draf pesan WhatsApp ke supplier melalui Gemini API dengan fallback template lokal otomatis.
  4. **Guardrail Luar Konteks:** Menolak pertanyaan di luar domain inventori dan resep Hidji secara sopan.

---

## 2. Sumber Data, Basis Pengetahuan, dan Library

| Komponen | Sumber / Versi | Keterangan |
| :--- | :--- | :--- |
| **Basis Pengetahuan Hidji** | `data/hidji_knowledge_base.json` (v4) | 50 bahan baku, 24 menu minuman/cookies, dan 42 resep Bill of Materials (BOM) hasil olahan kamus data tim Data Science & wawancara UMKM 21 Okt 2026. |
| **Model Forecasting DS** | `app/ml_forecast/hidji_ridge_bundle_v1.joblib` | Bundle 36 model Ridge Regression per bahan baku + metadata `master_bahan_ref.json` dari tim Data Science Matchamind. |
| **Web Framework & Validasi** | `fastapi`, `uvicorn`, `pydantic`, `pydantic-settings` | REST API server, validasi skema request/response, dan dokumentasi interaktif OpenAPI (`/docs`). |
| **Machine Learning & Data** | `scikit-learn==1.6.1`, `joblib==1.6.0`, `pandas==2.2.3`, `numpy==2.4.6` | Inferensi model klasifikasi dan forecasting serta pemrosesan fitur kalender (`dayofweek`). |
| **Generative AI** | `google-genai` (`GEMINI_MODEL` via `.env`) | Penyusunan narasi ringkasan dan draf pesan WhatsApp supplier (dengan timeout 8 detik & fallback template). |
| **Pengujian** | `pytest`, `httpx` | Suite pengujian otomatis untuk seluruh endpoint API. |

---

## 3. Arsitektur Endpoint (API Contract v1.0)

| Endpoint | Method | Fungsi |
| :--- | :---: | :--- |
| `/health` | `GET` | Status kesehatan layanan, kesiapan knowledge base, dan status pemuatan model. |
| `/v1/intent` | `POST` | Klasifikasi 6 intent (`cek_stok`, `minta_rekomendasi`, `buat_draf_pesanan`, `tanya_resep_sop`, `lapor_kendala_stok`, `di_luar_konteks`) beserta normalisasi slang dan ekstraksi entitas bahan. |
| `/v1/forecast/daily` | `POST` | Prediksi kebutuhan bahan baku esok hari menggunakan bundle model DS + routing `MA5` + sanity guardrail. |
| `/v1/restock/advice` | `POST` | Kalkulasi kuantitas restock deterministik + penyusunan draf pesan WhatsApp (Gemini atau fallback lokal). |
| `/v1/chat` | `POST` | Asisten interaktif stok & resep dengan penolakan otomatis untuk pertanyaan di luar konteks. |

Dokumentasi interaktif Swagger UI tersedia otomatis di `/docs` saat server berjalan.

---

## 4. Uji Penolakan Pertanyaan di Luar Konteks (Guardrail)

Pengujian otomatis pada `tests/test_chat.py` (`test_chat_rejects_twelve_out_of_context_questions`) memverifikasi **12 pertanyaan di luar konteks** (politik, cuaca, olahraga, pemrograman, resep umum, gosip, kripto, film, jadwal kereta, matematika, CPNS, piala dunia):

* **Hasil:** `12/12` terklasifikasi sebagai `di_luar_konteks` dan dijawab dengan template penolakan sopan (`OUT_OF_CONTEXT_ANSWER`) tanpa menghasilkan `actions`.

---

## 5. Perbandingan Model Klasifikasi Intent (Main Quest)

Evaluasi dilakukan pada `data/intent_dataset_v1.csv` (360 baris, 6 kelas seimbang, split anti-leakage berbasis `group_id` via `StratifiedGroupKFold`):

| Model | Group 5-Fold CV Macro-F1 | Holdout Macro-F1 | Latensi (Median) | Ukuran Model |
| :--- | :---: | :---: | :---: | :---: |
| **Model A:** TF-IDF (`char_wb`) + LogisticRegression | **`0.834 ± 0.060`** | **`0.889`** | **`1.17 ms`** | **`252.9 KB`** (bundle `406 KB`) |
| **Model B:** Keras Embedding + BiLSTM (dari nol) | `0.771 ± 0.026` | `0.856` | `160.44 ms` | `824.3 KB` (+ TensorFlow) |

**Model terpilih untuk deployment:** **Model A (`tfidf-logreg-v1.1`)** karena unggul `+0.063` di Group 5-Fold CV, ~137× lebih cepat, dan tidak memerlukan runtime TensorFlow sehingga ringan di hosting *free-tier*. Pada pengujian 11 kalimat asli staf Hidji (data baru di luar dataset), Model A menjawab tepat **8/9** pertanyaan operasional.

---

## 6. Menjalankan Layanan & Pengujian Lokal

```bash
cd ai-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Jalankan test suite
pytest -v

# Jalankan server lokal
uvicorn app.main:app --reload --port 8000
```

---

## 7. Deploy Publik (Render Free Tier)

### Uji Image Docker Secara Lokal

```bash
docker build -t hidji-ai-service ai-service
docker run --rm -p 8000:8000 -e PORT=8000 hidji-ai-service
```

Setelah container berjalan, periksa `http://localhost:8000/health`.

### Langkah Deploy ke Render

1. **Opsi Blueprint (direkomendasikan):** Hubungkan repositori ke Render sebagai **Blueprint** — Render otomatis membaca `render.yaml` di root repo (`hidji-ai-service`, runtime Docker, plan `free`).
2. **Opsi Manual:** Buat **Web Service** baru, atur **Root Directory** ke `ai-service`, **Runtime** ke `Docker`, **Plan** ke `Free`, dan **Health Check Path** ke `/health`.
3. Isi environment variables berikut di dashboard Render:

| Variabel | Nilai | Keterangan |
| :--- | :--- | :--- |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Cek ulang nama model aktif di changelog Gemini API sebelum deploy. |
| `GEMINI_API_KEY` | `<isi di dashboard>` | API key Gemini (opsional; jika kosong, otomatis pakai fallback lokal). |
| `AI_SERVICE_INTERNAL_KEY` | `<auto-generate / isi di dashboard>` | Wajib terisi di produksi (`generateValue: true` di Blueprint) untuk header `X-Internal-Key` dari Backend Express. |
| `REQUIRE_INTERNAL_KEY` | `true` | Memastikan service gagal startup (*fail-fast*) bila `AI_SERVICE_INTERNAL_KEY` kosong di lingkungan publik. |

> **Peringatan Keamanan:** Jangan pernah melakukan commit file `.env` atau API key/secret apa pun ke repositori Git.

### Catatan Cold Start Free Tier

Instance Render Free Tier masuk mode tidur (*sleep*) setelah **15 menit** idle, dengan waktu bangun (*cold start*) sekitar **1 menit**. Disarankan melakukan ping ke endpoint `GET /health` sebelum sesi demo/UAT atau menggunakan layanan *uptime pinger* gratis.

### Verifikasi Pasca Deploy

1. `GET /health` mengembalikan `200 OK` dengan `"model_loaded": true` dan `"model_version": "tfidf-logreg-v1.1"`.
2. `GET /docs` dapat diakses untuk dokumentasi OpenAPI interaktif.
3. Endpoint `POST /v1/*` mewajibkan header `X-Internal-Key` yang sesuai apabila `AI_SERVICE_INTERNAL_KEY` diisi di dashboard. Pastikan request tanpa header mengembalikan HTTP `401`:

```bash
curl -i -X POST https://<service-url>/v1/intent \
  -H "Content-Type: application/json" \
  -d '{"text":"cek stok susu"}'
```
