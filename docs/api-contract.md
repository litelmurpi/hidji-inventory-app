# API Contract & Integration Schema v1.0 — Matchamind × Hidji Coffee & Matcha

Dokumen ini merupakan **kontrak resmi pertukaran data (JSON Request/Response, Endpoint, Kode Error, dan Aturan Fallback)** antara 3 jalur pengembangan:
- **Frontend PWA** (Melsindy & Wasima — React/Vite)
- **Backend Gateway** (Ilyas — Node.js/Express + PostgreSQL Neon Serverless)
- **Data Science** (Alwi & Lulu — Forecasting Kebutuhan Bahan)
- **Next-Gen AI Service** (Yudistira — FastAPI NLP Intent Classifier + Gemini Advisor + Local Fallback)

---

## 0. Arsitektur Komunikasi & Aturan Global

```mermaid
flowchart LR
    FE["Frontend PWA\n(React / Vite)"] -->|Bearer JWT\n/api/v1/*| BE["Backend Gateway\n(Express.js)"]
    BE --> DB[("PostgreSQL\n(Neon Serverless)")]
    BE -->|X-Internal-Key\n/v1/forecast/*| DS["Data Science\nForecast Service"]
    BE -->|X-Internal-Key\n/v1/intent, /v1/chat,\n/v1/restock/advice| AI["Next-Gen AI\nFastAPI Service"]
```

### Aturan Wajib:
1. **Frontend dilarang memanggil `ai-service` atau `data-science` secara langsung.** Seluruh permintaan wajib melewati Backend Express agar API key (`GEMINI_API_KEY`, `INTERNAL_API_KEY`) dan URL microservice tetap aman di server.
2. **Idempotency untuk Offline PWA:** Pembuatan pesanan, stok masuk, koreksi stok, dan penarikan tunai menyertakan `client_request_id` (UUID) agar kiriman ulang tidak menimbulkan pencatatan ganda.
3. **Zero-Hallucination Angka:** Kuantitas restok (`recommended_qty`) dihitung secara **deterministik** oleh kode server/AI service. LLM hanya merangkai narasi teks dan draf pesan WhatsApp.
4. **Penamaan ID Bahan & Menu:** Mengacu pada `v4_Hidji_Data_Dictionary_Draft.xlsx`:
   - Bahan Baku (`BAR01`–`BAR19` termasuk `BAR14` Cup Reguler & `BAR19` Cup Large, `KOP01`–`KOP23`, `MAT01`–`MAT06`, `TMB01` Es krim vanilla, `TMB02` Bahan teh).
   - Menu (`M01`–`M24`) dengan varian ukuran `R` (Reguler) dan `L` (Large, rasio konsumsi ±1.3x).
5. **Format Standar Error (Semua Layanan):**
   ```json
   {
     "status": "error",
     "error": {
       "code": "VALIDATION_ERROR",
       "message": "Pesan ramah pengguna yang jelas",
       "details": []
     }
   }
   ```

### Standar Kode Status HTTP:
| HTTP Code | Error Code | Makna & Penanganan |
| :---: | :--- | :--- |
| `200` / `201` | — | Berhasil (termasuk saat fallback AI aktif dengan `"fallback_used": true`). |
| `400` | `BAD_REQUEST` | Format JSON rusak atau parameter wajib tidak lengkap. |
| `401` | `UNAUTHORIZED` | Token JWT / `X-Internal-Key` tidak ada atau kedaluwarsa. |
| `403` | `FORBIDDEN` | Hak akses ditolak (misal akun `barista` mencoba mengakses endpoint khusus `gm`). |
| `404` | `NOT_FOUND` | ID bahan/menu/supplier tidak ditemukan di database. |
| `422` | `VALIDATION_ERROR` | Nilai tidak valid (misal stok negatif `-5`, teks kosong, atau bukan angka). |
| `429` | `AI_QUOTA_EXCEEDED` | Batas kuota Gemini API tercapai (AI service otomatis fallback ke template lokal). |
| `503` | `AI_SERVICE_UNAVAILABLE` | Microservice AI/DS tidak dapat dihubungi; Backend mengembalikan data stok mentah + flag fallback agar aplikasi tetap bisa dipakai. |
| `504` | `UPSTREAM_TIMEOUT` | Layanan AI melebihi batas tunggu (timeout Backend ke AI disarankan **10 detik**). |

---

## 1. Backend Express $\leftrightarrow$ Next-Gen AI Service (`ai-service` FastAPI)

* **Base URL Lokal:** `http://localhost:8000`
* **Swagger UI Interaktif:** `GET /docs`
* **Header Wajib (selain `/health`):**
  * `Content-Type: application/json`
  * `X-Internal-Key: <AI_SERVICE_INTERNAL_KEY>`

---

### 1.1. Health Check
* **Endpoint:** `GET /health`
* **Tujuan:** Memeriksa status hidup service, model NLP lokal yang dimuat, dan kesiapan Gemini API.
* **Response (`200 OK`):**
```json
{
  "status": "ok",
  "model_loaded": true,
  "model_version": "tfidf-logreg-v1.0",
  "llm_available": true,
  "llm_model": "gemini-2.5-flash"
}
```

---

### 1.2. Klasifikasi Intent NLP Mandiri (Main Quest)
* **Endpoint:** `POST /v1/intent`
* **Tujuan:** Mengklasifikasikan maksud kalimat/perintah staf atau GM ke salah satu dari **6 kelas intent**:
  `cek_stok` | `minta_rekomendasi` | `buat_draf_pesanan` | `tanya_resep_sop` | `lapor_kendala_stok` | `di_luar_konteks`.
* **Request Payload:**
```json
{
  "text": "susu uht sama sirup karamel sisa brp ya?",
  "top_k": 3
}
```
* **Response (`200 OK`):**
```json
{
  "status": "success",
  "intent": "cek_stok",
  "confidence": 0.94,
  "needs_clarification": false,
  "normalized_text": "susu uht sama sirup karamel sisa berapa ya",
  "entities": ["KOP03", "KOP15"],
  "top_k": [
    { "intent": "cek_stok", "confidence": 0.94 },
    { "intent": "minta_rekomendasi", "confidence": 0.04 },
    { "intent": "tanya_resep_sop", "confidence": 0.01 }
  ],
  "model_version": "tfidf-logreg-v1.0",
  "latency_ms": 4.2
}
```
* **Catatan Ambang Kepercayaan:** Jika `confidence < 0.60`, maka `"needs_clarification": true` dan UI/chat meminta pengguna memperjelas pertanyaannya.

---

### 1.3. Rekomendasi Restock & Draf Pesan WhatsApp (Halaman GM · Restock)
* **Endpoint:** `POST /v1/restock/advice`
* **Tujuan:** Menghitung kuantitas restok secara deterministik, memetakan dampak menu, menyusun ringkasan daftar belanja, dan menghasilkan draf pesan WhatsApp per supplier.
* **Request Payload:**
```json
{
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
      "supplier_phone": "6281234567890"
    },
    {
      "id": "KOP15",
      "name": "Sirup Karamel",
      "unit": "botol",
      "current_stock": 0.125,
      "minimum_stock": 0.5,
      "forecast_next_day": 0.25,
      "lead_time_days": 1,
      "pack_size": 1,
      "supplier_id": "SUPP-02",
      "supplier_name": "Supplier Bahan Kopi Jogja",
      "supplier_phone": "6281987654321"
    }
  ]
}
```
* **Response (`200 OK` — Mode Normal Gemini API):**
```json
{
  "status": "success",
  "summary": "Terdapat 2 bahan di bawah batas minimum: Susu UHT (sisa 1,5 liter) dan Sirup Karamel (sisa 0,125 botol). Prioritaskan pemesanan sebelum operasional besok pagi.",
  "items": [
    {
      "id": "KOP03",
      "name": "Susu UHT",
      "stock_status": "menipis",
      "recommended_qty": 6,
      "unit": "liter",
      "affected_menus": ["Cafe Latte Ice", "Matcha Latte", "Aren Latte"],
      "reason": "Sisa 1,5 liter di bawah batas minimum 3 liter dengan proyeksi pemakaian besok 4,5 liter."
    },
    {
      "id": "KOP15",
      "name": "Sirup Karamel",
      "stock_status": "menipis",
      "recommended_qty": 1,
      "unit": "botol",
      "affected_menus": ["Caramel Macchiato", "Flavour Latte"],
      "reason": "Sisa 0,125 botol di bawah batas minimum 0,5 botol."
    }
  ],
  "drafts": [
    {
      "supplier_id": "SUPP-01",
      "supplier_name": "Supplier Susu Diamond",
      "message": "Halo Supplier Susu Diamond, kami dari Hidji Coffee & Matcha (Farmasi UGM) ingin memesan Susu UHT sebanyak 6 liter untuk pengiriman besok pagi. Mohon konfirmasi ketersediaan stoknya. Terima kasih!",
      "wa_link": "https://wa.me/6281234567890?text=Halo%20Supplier%20Susu%20Diamond%2C..."
    },
    {
      "supplier_id": "SUPP-02",
      "supplier_name": "Supplier Bahan Kopi Jogja",
      "message": "Halo Supplier Bahan Kopi Jogja, kami dari Hidji Coffee & Matcha (Farmasi UGM) ingin memesan Sirup Karamel sebanyak 1 botol untuk pengiriman besok pagi. Mohon konfirmasi ketersediaan stoknya. Terima kasih!",
      "wa_link": "https://wa.me/6281987654321?text=Halo%20Supplier%20Bahan%20Kopi%20Jogja%2C..."
    }
  ],
  "fallback_used": false,
  "fallback_reason": null,
  "model_version": "gemini-2.5-flash"
}
```
* **Perilaku Fallback (`200 OK` saat Kuota Gemini Habis / Timeout / Angka Tidak Cocok):**
  * Struktur JSON **identik**, tetapi `"fallback_used": true`, `"fallback_reason": "llm_quota_exceeded"` (atau `"llm_timeout"` / `"numeric_guardrail_triggered"`), `"model_version": "local-template-v1.0"`, dan teks `summary` serta `drafts[].message` disusun otomatis oleh *local deterministic template drafter*.

---

### 1.4. Asisten Chat Interaktif + RAG (Halaman GM · Dasbor)
* **Endpoint:** `POST /v1/chat`
* **Tujuan:** Menjalankan pipeline penuh: *Intent Classifier* $\rightarrow$ *Router* (Cek Stok / Rekomendasi / RAG Resep & SOP / Draf WA / Penolakan Luar Konteks).
* **Request Payload:**
```json
{
  "text": "kalau sirup karamel habis, menu apa yang kena?",
  "stock_snapshot": [
    { "id": "KOP15", "name": "Sirup Karamel", "current_stock": 0.125, "minimum_stock": 0.5, "unit": "botol", "status": "menipis" }
  ],
  "forecast": [
    { "id": "KOP15", "forecast_next_day": 0.25, "unit": "botol" }
  ]
}
```
* **Response (`200 OK` — Dalam Konteks):**
```json
{
  "status": "success",
  "intent": "tanya_resep_sop",
  "confidence": 0.94,
  "answer": "Sirup Karamel dipakai di 2 menu: Caramel Macchiato (M05) dan Flavour Latte varian caramel (M07). Sisa stok saat ini 0,125 botol (di bawah batas minimum 0,5 botol).",
  "sources": ["Master_Bahan:KOP15", "Menu:M05", "Menu:M07"],
  "actions": [
    { "type": "navigate", "target": "/restock", "label": "Buka Menu Restock" }
  ],
  "fallback_used": false,
  "model_version": "tfidf-logreg-v1.0"
}
```
* **Response (`200 OK` — Pertanyaan di Luar Konteks / Guardrail):**
```json
{
  "status": "success",
  "intent": "di_luar_konteks",
  "confidence": 0.98,
  "answer": "Maaf, saya hanya dapat membantu informasi stok bahan baku, resep menu, dan penyusunan draf pesanan supplier untuk Hidji Coffee & Matcha.",
  "sources": [],
  "actions": [],
  "fallback_used": false,
  "model_version": "tfidf-logreg-v1.0"
}
```

---

## 2. Backend Express $\leftrightarrow$ Data Science Forecast (`data-science`)

* **Endpoint:** `POST /v1/forecast/daily` *(dapat dijalankan sebagai service Python terpisah atau digabung dalam modul Python bersama `ai-service`)*
* Express mengirim `allow_partial: true` agar bahan yang belum ada di master
  model atau satuannya tidak cocok dilewati. Default `false` menjaga perilaku
  lama untuk pemanggil lain.
* **Request Payload:**
```json
{
  "target_date": "2026-11-24",
  "materials": [
    {
      "material_id": "KOP03",
      "unit": "liter",
      "history": [
        { "date": "2026-11-18", "used_qty": 4.0 },
        { "date": "2026-11-19", "used_qty": 4.5 },
        { "date": "2026-11-20", "used_qty": 5.0 },
        { "date": "2026-11-21", "used_qty": 4.2 },
        { "date": "2026-11-23", "used_qty": 4.6 }
      ]
    }
  ]
}
```
* **Response (`200 OK`):**
```json
{
  "status": "success",
  "target_date": "2026-11-24",
  "model_version": "ridge-regression-v1.0",
  "predictions": [
    {
      "material_id": "KOP03",
      "forecast_next_day": 4.5,
      "unit": "liter",
      "baseline_ma7": 4.46
    }
  ]
}
```

---

## 3. Frontend PWA $\leftrightarrow$ Backend Express (`/api/v1/...`)

Seluruh endpoint selain `/api/v1/auth/login` dan `/api/v1/auth/register` wajib menyertakan header:
`Authorization: Bearer <jwt-token>`

| Modul | Method & Endpoint | Role | Fungsi Utama |
| :--- | :--- | :---: | :--- |
| **Auth** | `POST /api/v1/auth/login` | Publik | Login username & password $\rightarrow$ mengembalikan JWT & `role` (`barista` \| `gm`). |
| **Auth** | `POST /api/v1/auth/register` | Publik | Mengajukan akun Barista. |
| **Auth** | `PATCH /api/v1/auth/credentials` | GM, Barista | Ganti email login atau password akun yang sedang masuk. |
| **Pengguna** | `GET /api/v1/users` | GM | Melihat username, role, dan status akun. |
| **Pengguna** | `PATCH /api/v1/users/:id/approval` | GM | Menyetujui atau menolak pengajuan. |
| **Master** | `GET /api/v1/materials` | Barista, GM | Daftar master bahan, sisa stok, minimum stok, satuan baku, dan status (`aman`/`menipis`/`habis`). |
| **Master** | `POST /api/v1/materials`<br>`PATCH /api/v1/materials/:id`<br>`DELETE /api/v1/materials/:id` | GM | Tambah, ubah, atau hapus bahan yang belum digunakan. |
| **Stok Masuk** | `POST /api/v1/stock/in` | GM | Tambah stok bahan yang diterima dan simpan mutasinya. |
| **Menu & BOM** | `GET /api/v1/menus` | Barista, GM | Daftar menu & status kesiapan resep BOM (untuk layar `Catat Penjualan`). |
| **Menu & BOM** | `POST /api/v1/menus`<br>`PATCH /api/v1/menus/:id`<br>`POST /api/v1/menus/:id/variants`<br>`PATCH /api/v1/menus/:id/variants/:code` | GM | Tambah menu atau varian, ubah harga atau resep per varian, dan nonaktifkan menu atau varian. |
| **Penjualan** | `POST /api/v1/sales` dan operasi checkout | Barista, GM | Checkout Cash/QR dengan reservasi BOM, konfirmasi, pembatalan, dan riwayat. Lihat [kontrak checkout untuk FE](checkout-api.md). |
| **Koreksi stok** | `POST /api/v1/stock/adjustments` | GM | Simpan hasil hitung fisik satu bahan bila ada selisih. |
| **Mutasi** | `GET /api/v1/stock/mutations` | GM | Riwayat stok masuk, pemakaian penjualan, dan koreksi stok. |
| **Dasbor** | `GET /api/v1/dashboard/summary` | GM | Penjualan Cash/QR hari ini, saldo kas, status stok, dan bahan kritis. |
| **Kas** | `GET /api/v1/cash/withdrawals`<br>`POST /api/v1/cash/withdrawals` | GM | Lihat riwayat dan catat penarikan tunai dari laci. |
| **Restock AI** | `GET /api/v1/restock/recommendations` | GM | Proxy ke `POST /v1/restock/advice` + simpan riwayat ke tabel `inference_logs`. |
| **Chat AI** | `POST /api/v1/assistant/chat` | GM | Proxy ke `POST /v1/chat` (melampirkan `stock_snapshot` terbaru) + simpan ke `inference_logs`. |

### Forecast di dashboard GM

`GET /api/v1/dashboard/summary?date=YYYY-MM-DD` menggunakan `date` sebagai
target proyeksi. Jika parameter kosong, default-nya besok berdasarkan
Asia/Jakarta. Angka kas dan status stok tetap mengikuti hari operasional
saat ini.

Forecast memakai pemakaian BOM dari penjualan berhasil dalam 14 hari
kalender sebelum target. Hanya hari dengan transaksi yang tercatat dipakai.
Untuk target besok, hari ini mencakup transaksi yang sudah berhasil saat
permintaan dibuat. Objek `forecast` ada pada tingkat teratas respons,
mengikuti bentuk bagian 2, dengan tambahan `name` dan `history` per item
untuk grafik. Jika riwayat kosong atau FastAPI gagal, `forecast` bernilai
`null` dan data kas serta stok tetap tersedia.

Express memvalidasi payload JSON untuk akun, stok, menu, checkout, penarikan,
dan chat dengan Joi. Tipe angka dan boolean harus sesuai JSON. Pengecekan
hak akses, saldo kas, dan konsistensi stok tetap dilakukan di backend.

### Detail Payload Endpoint Kunci Frontend $\leftrightarrow$ Backend:

#### Dashboard dan penarikan tunai GM

`GET /api/v1/dashboard/summary` mengembalikan respons berikut.

```json
{
  "status": "success",
  "data": {
    "date": "2026-12-03",
    "timezone": "Asia/Jakarta",
    "sales": { "cash": 30000, "qr": 20000, "total": 50000, "transaction_count": 2 },
    "cash": { "available": 10000, "withdrawn_today": 20000 },
    "stock": { "aman": 34, "menipis": 1, "habis": 1 },
    "critical_materials": [
      {
        "id": "BAR14",
        "name": "Cup Reguler",
        "category": "Kebutuhan Bar",
        "unit": "pcs",
        "current_stock": 0,
        "minimum_stock": 200,
        "status": "habis",
        "pack_size": null,
        "supplier_id": null
      }
    ]
  }
}
```

Angka `sales` berasal dari pembayaran berhasil yang dikonfirmasi pada hari
tersebut dalam WIB. `cash.available` adalah total penjualan Cash berhasil
sepanjang waktu dikurangi semua penarikan, sehingga sisa kas terbawa ke hari
berikutnya. Pembayaran QR dan uang kembalian tidak ditambahkan ke saldo kas.
`critical_materials` berisi bahan dengan status fisik `menipis` atau `habis`.

`POST /api/v1/cash/withdrawals` menerima JSON berikut setelah GM mengambil
uang tunai dari laci.

```json
{
  "client_request_id": "550e8400-e29b-41d4-a716-446655440004",
  "amount": 20000
}
```

Nominal harus berupa rupiah bulat positif dan tidak melebihi saldo. Respons
`201` berisi `{ "status": "success", "data": { ... } }` dengan `id`,
`client_request_id`, `actor_id`, `amount`, dan `created_at`. Pengulangan
UUID dan nominal oleh GM yang sama mengembalikan catatan awal dengan `200`.
UUID sama untuk nominal berbeda menghasilkan `409 CONFLICT`. Saldo kurang
menghasilkan `422 CASH_BALANCE_INSUFFICIENT` dengan `error.details[0].available`.
Jika mendapat `503 CASH_BUSY` atau respons terputus, ulangi dengan UUID dan
nominal yang sama. Setelah sukses, ambil ulang dashboard untuk memperbarui saldo.

`GET /api/v1/cash/withdrawals` mengembalikan `{ "status": "success",
"data": [...], "next_cursor": null }` dari terbaru. `limit` default 20,
maksimal 100. Kirim `cursor` dari `next_cursor` untuk halaman berikutnya.

#### Katalog menu dan BOM

`GET /api/v1/menus` mengembalikan `{ "status": "success", "data": [...] }`.
Setiap menu berisi `id`, `name`, `category`, `active`, dan `variants`.
Setiap varian berisi `code`, `label`, `price` (rupiah bulat), `active`,
dan `bom_status` (`incomplete`, `draft`, atau `verified`).
Contoh kode adalah `R`, `L`, `SINGLE`, `ADD_ON`, dan `R-CARAMEL`.
Barista menerima menu dan varian aktif. GM juga melihat yang nonaktif
dan detail `recipe` per varian.

`POST /api/v1/menus` menerima `id`, `name`, `category`, dan minimal satu
varian. Setiap varian baru memerlukan `code`, `label`, dan `price`.
Opsional, kirim `active` dan `recipe` berisi daftar
`{ "material_id": "BAR14", "quantity": 1 }` dalam satuan baku bahan.
Kode duplikat ditolak. Kuantitas harus positif dan jumlah `pcs` harus bulat.

`PATCH /api/v1/menus/:id` menerima `name`, `category`, atau `active`.
Gunakan `active: false` untuk mengeluarkan menu dari pilihan Barista.
GM dapat menambah varian ke menu yang ada lewat `POST /api/v1/menus/:id/variants`. Isi body mengikuti item `variants` saat membuat menu, termasuk `code`, `label`, dan `price` yang wajib diisi.

`PATCH /api/v1/menus/:id/variants/:code` menerima perubahan `label`, `price`,
`active`, atau satu resep lengkap yang menggantikan resep saat ini.
Saat mengirim resep lengkap, GM bisa menetapkan `recipe_verified: true`
setelah memeriksa takarannya. Resep baru atau resep yang diganti berstatus
draft secara default, dan resep kosong berstatus incomplete.
Tambah menu menghasilkan `201`. Perubahan menghasilkan `200`.

#### Daftar bahan — `GET /api/v1/materials`

Respons `200 OK` mengembalikan daftar dalam satuan baku (`gram`, `ml`, atau `pcs`).
Daftar kosong dikembalikan sebagai `data: []`.

```json
{
  "status": "success",
  "data": [
    {
      "id": "KOP03",
      "name": "Susu UHT",
      "category": "Kebutuhan Kopi",
      "unit": "ml",
      "current_stock": 1500,
      "minimum_stock": 3000,
      "status": "menipis"
    }
  ]
}
```

Status `habis` berarti stok nol, `menipis` berarti stok lebih dari nol
dan tidak melebihi batas minimum, dan `aman` berarti stok di atas batas minimum.
Token wajib dan role akun yang berlaku adalah `barista` atau `gm`.
`GET /api/v1/materials` juga menampilkan `reserved_stock` dan `available_stock`.
`current_stock` dan `status` tetap menunjukkan stok fisik. `reserved_stock`
menjumlahkan bahan yang masih ditahan, termasuk untuk pesanan timeout.
`available_stock` menunjukkan stok yang bisa dipakai pesanan baru.
`pack_size` dan `supplier_id` juga dikembalikan, dengan nilai `null` jika belum diisi.

#### Master bahan GM

`POST /api/v1/materials` menerima `id`, `name`, `category`, `unit`, dan
`minimum_stock`. `pack_size` dan `supplier_id` opsional dan dapat bernilai
`null`. Kode memakai 1–32 karakter dengan huruf kapital di awal, diikuti
huruf kapital, angka, garis bawah, atau tanda hubung. Stok awal bahan baru
adalah nol. Satuan baku adalah `pcs`, `gram`, atau `ml`.

`PATCH /api/v1/materials/:id` menerima satu atau lebih dari `name`,
`category`, `minimum_stock`, `pack_size`, dan `supplier_id`.
Respons `201` untuk tambah dan `200` untuk ubah memakai objek bahan dalam
`{ "status": "success", "data": { ... } }`. Kode duplikat menghasilkan
`409 CONFLICT`. Stok terkini diperbarui melalui endpoint mutasi.

`DELETE /api/v1/materials/:id` mengembalikan `204` jika bahan tanpa stok, resep, atau riwayat transaksi berhasil dihapus. Bahan yang masih terkait mengembalikan `409 MATERIAL_IN_USE`.

#### Penerimaan stok GM

`POST /api/v1/stock/in/batch` menerima `client_request_id` berisi UUID
dan `items` berisi 1 sampai 100 bahan berbeda. Setiap item memuat
`material_id`, `quantity`, dan `note` opsional hingga 100 karakter.
Seluruh stok dan mutasi disimpan dalam satu transaksi. Jika satu item
ditolak, seluruh batch batal. Respons pertama `201` berisi array mutasi
di `data`. Kirim ulang UUID dan item yang sama untuk memperoleh hasil
awal dengan `200`. UUID sama untuk data berbeda menghasilkan `409`.
Hanya GM yang bisa mencatat penerimaan.

`POST /api/v1/stock/in` menerima JSON berikut.

```json
{
  "client_request_id": "550e8400-e29b-41d4-a716-446655440003",
  "material_id": "BAR14",
  "quantity": 100
}
```

`quantity` memakai satuan baku bahan dan harus positif, maksimal 1 miliar
dengan paling banyak empat angka desimal. Jumlah dalam `pcs` wajib bulat.
Untuk cup, masukkan jumlah potong langsung. Respons `201` berisi
`{ "status": "success", "data": { ... } }` dengan objek mutasi berisi
`id`, `material_id`, `type` (`stock_in`), `quantity`, `stock_after`,
`created_at`, `actor_id`, dan `client_request_id`.
Pengulangan UUID dan data yang sama oleh GM yang sama mengembalikan
mutasi awal dengan `200`. UUID sama dengan data berbeda menghasilkan
`409 CONFLICT`.

`GET /api/v1/stock/mutations` mengembalikan maksimal 100 mutasi terbaru
untuk GM dalam `{ "status": "success", "data": [...] }`.

#### Pendaftaran dan persetujuan akun

`POST /api/v1/auth/register` menerima JSON `{ "username": "...", "password": "...", "full_name": "..." }`.
`full_name` opsional untuk kompatibilitas akun dan klien lama. Jika dikirim,
nama harus berisi 1 sampai 100 karakter setelah spasi di tepi dibuang.
Login menyertakan `user.full_name` untuk menampilkan nama akun di frontend.
Username memakai 3 sampai 64 karakter ASCII berupa huruf, angka, titik, garis bawah, atau tanda hubung.
Kata sandi minimal 12 karakter dan maksimal 72 byte. Backend menetapkan role `barista`
dan status `pending`. Respons `201` memakai format `{ "status": "success", "data": { ... } }`.
Username duplikat menghasilkan `409 CONFLICT`. Login dengan kredensial benar untuk akun
menunggu atau ditolak menghasilkan `403 ACCOUNT_PENDING` atau `403 ACCOUNT_REJECTED`.

`GET /api/v1/users` mengembalikan array akun di `data`. Setiap akun berisi
`id`, `username`, `full_name`, `role`, `status`, dan `reviewedAt`. Akun lama dapat memiliki `full_name: null`.
`PATCH /api/v1/users/:id/approval` menerima `{ "status": "approved" }` atau
`{ "status": "rejected" }`. Respons `200` berisi akun di `data`.
Keputusan yang sama dapat dikirim ulang. Keputusan berbeda setelah akun ditinjau
menghasilkan `409 CONFLICT`. Akun GM dibuat lewat perintah administrasi backend.

#### Pengaturan akun

`PATCH /api/v1/auth/credentials` menerima `current_password`
dan minimal salah satu dari `login_email` atau `new_password`.
Email login disimpan sebagai username dan tidak peka huruf besar-kecil.
Password baru harus berbeda, minimal 12 karakter, dan maksimal 72 byte UTF-8.
Server menargetkan akun dari bearer token dan mengembalikan `204` saat
berhasil. Perubahan mengakhiri seluruh sesi akun itu dan pengguna masuk kembali.
Password saat ini yang salah menghasilkan `403 INCORRECT_PASSWORD`,
dan email yang sudah dipakai menghasilkan `409 EMAIL_IN_USE`.

#### Login — `POST /api/v1/auth/login`

Request JSON:

```json
{
  "username": "barista-demo",
  "password": "<password akun>"
}
```

Respons `200 OK`:

```json
{
  "token": "<jwt-token>",
  "role": "barista"
}
```

Token berlaku satu jam. Nilai `role` adalah `barista` atau `gm`.
Login memakai format error standar. Field wajib yang hilang menghasilkan
`400 BAD_REQUEST`, nilai yang tidak valid menghasilkan `422 VALIDATION_ERROR`,
dan kredensial yang salah menghasilkan `401 UNAUTHORIZED`. Pembatasan
percobaan login di Express memakai `429 RATE_LIMIT_EXCEEDED`.

#### A. Checkout Cash dan QR (Barista)

Lihat [kontrak checkout untuk FE](checkout-api.md) untuk payload, timer, status,
dan contoh mock. Server menetapkan waktu pesanan dibuat dan dikonfirmasi.

#### B. Koreksi stok opsional GM

`POST /api/v1/stock/adjustments` menerima satu bahan per permintaan.

```json
{
  "client_request_id": "550e8400-e29b-41d4-a716-446655440002",
  "material_id": "BAR14",
  "expected_stock": 142,
  "counted_stock": 130,
  "reason": "Dua belas cup rusak"
}
```

Ambil `expected_stock` dari `current_stock` yang dilihat GM sebelum
menghitung bahan. `counted_stock` adalah stok fisik hasil hitung. Gunakan
satuan baku bahan, dengan bilangan bulat untuk `pcs`. Kedua angka harus
bernilai nol atau positif dengan maksimal empat angka desimal dan nilai
maksimum 1 miliar. Alasan wajib diisi dengan maksimal 100 karakter.

Respons `201` memakai format `{ "status": "success", "data": { ... } }`
dengan objek mutasi `type: "adjustment"`, `stock_before: 142`,
`stock_after: 130`, dan `quantity: -12`, serta ID, alasan, pelaku, dan
waktu. Objek yang sama muncul di `GET /api/v1/stock/mutations`.

Request ulang dengan UUID dan data yang sama mengembalikan mutasi awal
dengan `200`. UUID sama dengan data berbeda menghasilkan `409 CONFLICT`.
Jika stok telah berubah sejak dibaca, backend mengembalikan `409 STOCK_CHANGED`
dengan `error.details[0].current_stock`. Muat ulang angka dan minta GM
meninjau hasil hitung sebelum mengirim koreksi baru.

Koreksi mencatat stok fisik dan mempertahankan reservasi pesanan. Jika
hasil hitung di bawah jumlah yang ditahan, stok tersedia menjadi nol dan
checkout memeriksa kembali ketersediaan sebelum mengonfirmasi pesanan.

#### Rekomendasi restock GM

`GET /api/v1/restock/recommendations` memakai stok fisik terbaru dan tanggal
operasional Jakarta. Respons sukses memakai bentuk `/v1/restock/advice` dari
bagian 1.3, dengan tambahan `supplier_id` dan `supplier_name` pada tiap item
agar FE dapat mengelompokkan draf. Jika master bahan kosong, `items` dan `drafts` berupa array kosong
dan `model_version` bernilai `null`. Kuantitas dasar dihitung dari stok, batas
minimum, dan ukuran kemasan, dengan proyeksi DS jika tersedia. Saat forecast gagal
atau riwayat kosong, rekomendasi memakai batas minimum stok saja sebagai
acuan kebutuhan.
Nomor supplier belum tersedia dari master bahan. Draf WhatsApp dapat dibuka
untuk memilih tujuan secara manual.

#### C. `POST /api/v1/assistant/chat` (GM — Panel Asisten Stok Hidji)
```json
{
  "text": "kalau sirup karamel habis, menu apa yang kena?"
}
```

Chat menerima `text` sebanyak 1–1.000 karakter setelah spasi di tepi
dibuang. Express mengambil snapshot stok dan proyeksi jika tersedia, lalu mengembalikan
respons `/v1/chat` dari bagian 1.4.

Kedua endpoint khusus GM. Jika FastAPI tidak dapat dihubungi, respons
`503 AI_SERVICE_UNAVAILABLE` menyertakan `fallback_used: true` dan
`data.materials` berisi stok terbaru. Setelah 10 detik, Express mengembalikan
`504 UPSTREAM_TIMEOUT` dengan bentuk yang sama. Jika FastAPI berhasil
menggunakan template lokal, responsnya tetap `200`.

---

## 4. Tabel `inference_logs` di PostgreSQL (Side Quest Full-Stack)

Express mencatat hasil dan kegagalan layanan untuk `POST /v1/chat` dan
`POST /v1/restock/advice` di tabel `inference_logs`. Ringkasan output chat
berisi hingga 500 karakter dari jawaban. Ringkasan restock berisi jumlah
rekomendasi dan hingga 100 entri bahan, kuantitas, dan satuan. Pada kegagalan,
ringkasan menyimpan kode error. Isi pertanyaan, snapshot stok, nomor supplier,
dan draf pesan tidak disimpan dalam log ini.

| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `UUID` (PK) | ID unik log inferensi |
| `user_id` | `UUID` (FK) | ID pengguna yang memicu request |
| `endpoint` | `VARCHAR(50)` | `/v1/chat` atau `/v1/restock/advice` |
| `input_summary` | `TEXT` | Panjang teks chat dalam karakter atau jumlah bahan yang dikirim |
| `output_summary` | `JSONB` | Cuplikan jawaban chat, ringkasan kuantitas restock, atau kode kegagalan. Log sebelum migrasi memiliki nilai `null`. |
| `detected_intent` | `VARCHAR(50)` | Label intent (`cek_stok`, `di_luar_konteks`, dll.) atau `null` |
| `confidence` | `FLOAT` | Skor kepercayaan model NLP (`0.0`–`1.0`) |
| `model_version` | `VARCHAR(50)` | Versi model yang merespons (`tfidf-logreg-v1.0` / `gemini-2.5-flash`) |
| `fallback_used` | `BOOLEAN` | `true` jika memakai template lokal / fallback |
| `latency_ms` | `INT` | Waktu respons microservice AI dalam milidetik |
| `created_at` | `TIMESTAMPTZ(3)` | Waktu eksekusi |
