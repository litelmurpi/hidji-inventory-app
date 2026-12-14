# Backend Service — Hidji Inventory App

## Deskripsi
RESTful API Gateway dan server orkestrator inventori Hidji Coffee & Matcha. Bertanggung jawab atas pengelolaan data transaksi persediaan, autentikasi berbasis role (Barista vs GM), kalkulasi deterministik restok, serta menjadi reverse-proxy aman ke AI Service.

## Tech Stack
* **Runtime:** Node.js (LTS)
* **Framework:** Express.js
* **Database & ORM:** PostgreSQL (Neon Serverless) + Prisma ORM
* **Autentikasi:** JSON Web Token (JWT) + bcrypt

## Fitur Utama
1. **Autentikasi & Otorisasi:** Role protection (Barista hanya akses form stok masuk & closing; GM akses master bahan & dasbor).
2. **CRUD Master Bahan & Mutasi:** Pencatatan riwayat stok masuk dan sisa closing.
3. **Kalkulator Restok Deterministik:** Menghitung `reorder_point - current_stock + forecast_ds` secara presisi (Zero Hallucination).
4. **Proxy Aman ke AI Service:** Meneruskan request analitik & draf pesan ke FastAPI tanpa membocorkan API key di sisi client.

## Setup login lokal

Gunakan Node.js 22 atau lebih baru dan siapkan database Neon development.

```powershell
cd backend
Copy-Item .env.example .env
```

Isi `DATABASE_URL` dan `JWT_SECRET` di `backend/.env`. Gunakan URL Neon direct
untuk migrasi lokal. Setelah itu jalankan:

```powershell
npm ci
npm run db:generate
npm run db:migrate
$env:HIDJI_NEW_USER_PASSWORD = Read-Host "Password akun (minimal 12 karakter)" -MaskInput
try { npm run db:create-user -- barista-demo barista } finally { Remove-Item Env:HIDJI_NEW_USER_PASSWORD }
npm run dev
```

Ulangi langkah pembuatan akun dengan username lain dan role `gm` untuk akun GM.
API lokal berjalan di `http://localhost:5000` dan mengizinkan frontend di
`http://localhost:5173` secara default. Atur `FRONTEND_ORIGIN` jika origin
frontend berbeda.

Lihat contoh request dan respons di [kontrak API](../docs/api-contract.md).

## Data bahan simulasi

Setelah migrasi, jalankan `npm run db:seed-materials` pada database development
untuk memasukkan 36 bahan dari dataset dummy tim DS. Perintah ini melewati ID
yang sudah ada dan tidak memperbarui stoknya. Data stok berasal dari
`Stok_Lembar_Baku` dan digunakan untuk pengujian.
`GET /api/v1/materials` memerlukan JWT dari akun barista atau GM.

## Katalog menu development

Setelah migrasi dan seed bahan, jalankan `npm run db:seed-catalog` untuk
memasukkan 24 menu, 48 opsi varian, dan 304 takaran dari sheet Menu dan
BOM_Template pada workbook v5. Harga disimpan dalam rupiah bulat.
Seed menandai resep sebagai draft dan melewati menu yang sudah ada agar
perubahan GM tetap tersimpan.

## Integrasi FastAPI untuk dashboard GM

1. Jalankan migrasi backend dengan `npm run db:migrate` untuk membuat
   `inference_logs`. Jalankan `npm run db:generate` untuk menyiapkan Prisma Client.
2. Set `AI_SERVICE_INTERNAL_KEY` yang sama di environment Express dan FastAPI.
   Jalankan FastAPI mengikuti [panduan AI Service](../ai-service/README.md).
3. Set `AI_SERVICE_URL` ke base URL FastAPI (contoh lokal
   `http://localhost:8000`), lalu jalankan `npm run dev` pada Express.
4. Untuk menguji dari dashboard GM, set `VITE_USE_MOCK=false` dan
   `VITE_API_BASE_URL=http://localhost:5000/api/v1` di environment FE.

Endpoint GM adalah `POST /api/v1/assistant/chat` dan
`GET /api/v1/restock/recommendations`. Lihat [kontrak API](../docs/api-contract.md)
untuk bentuk respons dan perilaku saat layanan AI gagal.
