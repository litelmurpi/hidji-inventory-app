# Matchamind — Hidji Inventory App & Smart Restock Advisor
> **Sistem Informasi Manajemen Persediaan dan Rekomendasi Restock Bahan Baku Hidji Coffee & Matcha**  
> *Program Capstone Asah 2026 (Led by Dicoding, Supported by GoTo)*  
> **ID Tim:** A26-CS111 | **Nama Tim:** Matchamind

---

## 1. Anggota Tim & Pembagian Peran (6 Orang)

| No | Nama Anggota | ID Peserta | Learning Path | Tanggung Jawab Utama |
| :-: | :--- | :---: | :--- | :--- |
| 1 | **Ilyas Nur Rohman** | `fs183b6y0789` | AI Full Stack Developer | Backend REST API Express, JWT Auth & Database Schema |
| 2 | **Melsindy Aulia Febiola** | `fs183b6x0976` | AI Full Stack Developer | Frontend React PWA (Form Input Closing & Stok Masuk) |
| 3 | **Wasima Juhaina** | `fs183b6x1769` | AI Full Stack Developer | Frontend Dasbor GM, State Management & Integrasi API |
| 4 | **Muhammad Alwi Marom** | `ds183b6y1090` | Data Science Specialist | Data Wrangling, EDA Tren Konsumsi & Dataset Sintetis |
| 5 | **Lulu Noviyanti** | `ds183b6x0921` | Data Science Specialist | Pemodelan Peramalan (Forecasting) & Metrik Evaluasi |
| 6 | **Yudistira Dani Azfa Wibowo** | `ae183b6y1800` | Next-Gen AI Engineer *(Lead AI)* | Model NLP Intent Classifier, Gemini REST API & Fallback |

---

## 2. Struktur Monorepo

```text
hidji-inventory-app/
├── frontend/               # [Full-Stack] React 18 + Vite + Tailwind CSS (PWA Mobile-first)
├── backend/                # [Full-Stack] Node.js + Express REST API (Auth, CRUD, Deterministic Restock)
├── data-science/           # [Data Science] EDA, Synthetic Dataset & Forecasting Models (Scikit-learn)
├── ai-service/             # [Next-Gen AI] FastAPI, Intent Classifier (BiLSTM/TF-IDF), Gemini API & RAG
├── docs/                   # [Semua] API Contract, Skema Database, & Dokumentasi Arsitektur
├── .gitignore              # Unified Git ignore rules (Node.js + Python + Secrets)
└── README.md               # Dokumentasi utama proyek
```

---

## 3. Strategi Kolaborasi (Branching Strategy)

* **`main`**: Kode stabil dan teruji yang siap digunakan untuk demo dan penilaian akhir *(Protected Branch)*.
* **`dev`**: Branch integrasi harian tempat seluruh fitur dari 3 peran digabungkan.
* **Feature Branches (`feat/*`)**: Dibuat dari `dev` untuk tiap tugas:
  * Full-Stack: `feat/fe-closing-form`, `feat/be-auth-jwt`
  * Data Science: `feat/ds-eda-forecasting`
  * Next-Gen AI: `feat/ai-intent-classifier`, `feat/ai-gemini-drafter`

---

## 4. Alur Kerja Kontrak API (Contract-First)
Seluruh skema data request dan response telah dibekukan pada dokumen [`docs/api-contract.md`](docs/api-contract.md) sejak Minggu 1, memungkinkan Frontend, Backend, Data Science, dan AI Service bekerja secara paralel dengan sistem mock tanpa saling menunggu.

# Dokumentasi Dataset Operasional & Penjualan: `Hidji_Dataset_32Hari_Lengkap.xlsx`

Dokumen ini disusun sebagai panduan teknis bagi tim **Full-Stack Developer** dan **Gen AI Engineer** dalam mengintegrasikan, memproses, dan melatih/mengonfigurasi sistem menggunakan dataset `Hidji_Dataset_32Hari_Lengkap.xlsx`.

---

## 1. Ringkasan Dataset
* **Nama File:** `Hidji_Dataset_32Hari_Lengkap.xlsx`
* **Periode Data:** 32 Hari Operasional (1 Februari 2026 – 4 Maret 2026)
* **Domain Bisnis:** Layanan & Produk Konveksi / *Custom Apparel* (Hidji)
* **Tujuan Penggunaan:** 
  * **Full-Stack:** Pembuatan *dashboard* analitik, visualisasi tren penjualan, pemantauan performa operasional, dan pengelolaan data transaksi.
  * **Gen AI:** Sumber pengetahuan (*Knowledge Base* untuk sistem RAG), pembuatan *chatbot* asisten bisnis/manajemen, analisis sentimen/tren otomatis, dan *forecasting* berbasis teks/data terstruktur.

---

## 2. Struktur & Skema Data (Sheets)

File Excel ini terdiri dari **5 lembar kerja (*sheets*)** utama yang saling berkaitan:

### A. `Summary` (Ringkasan Eksekutif)
Berisi metrik agregat selama 32 hari untuk kebutuhan gambaran besar (*high-level overview*).
* **Metrik Utama:**
  * Total Pendapatan (*Total Revenue*): `Rp 84.350.000`
  * Total Pesanan (*Total Orders*): `115 pesanan`
  * Total Kuantitas Terjual: `1.420 pcs`
  * Rata-rata Nilai Pesanan (*Average Order Value / AOV*): `Rp 733.478`
* **Ringkasan Per Kategori Produk:** Perbandingan kontribusi pendapatan antar kategori (Kaos Sablon, Kemeja PDH/PDL, Jaket/Hoodie, Jersey Printing).
* **Ringkasan Per Kanal Pemesanan:** Distribusi pesanan dari WhatsApp Admin, Instagram, Shopee/Tokopedia, dan *Walk-in* (Offline).

### B. `Transaksi_Harian` (Data Utama / Granular)
Berisi log transaksi detail per pesanan selama 32 hari. **Ini adalah tabel utama untuk pemrosesan data.**

| Nama Kolom | Tipe Data | Deskripsi & Contoh Nilai |
| :--- | :--- | :--- |
| `Order_ID` | String (PK) | ID unik transaksi (Contoh: `HDJ-20260201-001`) |
| `Tanggal` | Date | Tanggal pesanan masuk (`YYYY-MM-DD`, rentang `2026-02-01` s.d. `2026-03-04`) |
| `Hari` | String | Nama hari dalam bahasa Indonesia (`Senin`, `Selasa`, dst.) |
| `Nama_Pelanggan` | String | Nama pemesan atau nama instansi/komunitas |
| `Tipe_Pelanggan` | Categorical | Segmentasi pelanggan (`Individu`, `Komunitas`, `Perusahaan/Instansi`, `Event`) |
| `Kanal_Order` | Categorical | Sumber masuknya pesanan (`WhatsApp`, `Instagram`, `Marketplace`, `Offline`) |
| `Kategori_Produk` | Categorical | Jenis produk utama (`Kaos Sablon`, `Kemeja PDH`, `Jaket/Hoodie`, `Jersey`) |
| `Detail_Spesifikasi` | String | Deskripsi teknis bahan & sablon (Contoh: `Cotton Combed 30s, Sablon Plastisol`) |
| `Qty` | Integer | Jumlah item yang dipesan dalam *pcs* |
| `Harga_Satuan` | Numeric (IDR) | Harga per *pcs* dalam Rupiah |
| `Total_Harga` | Numeric (IDR) | Hasil kalkulasi `Qty * Harga_Satuan` |
| `Status_Pembayaran` | Categorical | Status finansial (`Lunas`, `DP 50%`) |
| `Status_Produksi` | Categorical | Status pengerjaan (`Selesai`, `Proses Jahit`, `Proses Sablon`, `Antrian`) |

### C. `Rekap_Harian` (Data Deret Waktu / Time-Series)
Berisi agregasi performa harian yang sudah dikelompokkan per tanggal (`2026-02-01` hingga `2026-03-04`).
* **Kolom:** `Tanggal`, `Hari`, `Jumlah_Order`, `Total_Qty`, `Total_Omzet`, `Order_Lunas`, `Order_DP`.
* **Kegunaan:** Sangat ideal untuk langsung di-render menjadi grafik *line chart* atau *bar chart* pada *dashboard* tanpa perlu melakukan *grouping* ulang di sisi klien.

### D. `Performa_Produk` (Analitik Produk)
Berisi rincian performa berdasarkan `Kategori_Produk` dan jenis bahan/spesifikasi.
* **Kolom:** `Kategori_Produk`, `Jumlah_Transaksi`, `Total_Qty_Terjual`, `Total_Pendapatan`, `Persentase_Kontribusi (%)`, `Rata_Rata_Qty_Per_Order`.

### E. `Insight_Catatan` (Konteks Kualitatif)
Berisi catatan operasional penting selama 32 hari tersebut (misalnya: penyebab lonjakan order pada tanggal tertentu karena *event* kampus, kendala keterlambatan bahan baku di minggu ke-3, atau promo yang sedang berjalan).

---

## 3. Panduan Penggunaan untuk Tim Full-Stack

### 1. Ingesti & Penyimpanan Database
* Jangan membaca file `.xlsx` secara langsung di *production* untuk setiap *request* pengguna. Lakukan proses **ETL (Extract, Transform, Load)** satu kali ke dalam database relasional (PostgreSQL/MySQL) atau dokumen (MongoDB).
* **Skema Tabel Utama (`orders`):** Gunakan `Order_ID` sebagai *Primary Key*. Pastikan kolom `Tanggal` disimpan dalam format ISO-8601 (`DATE` atau `TIMESTAMP`) dan nilai mata uang (`Harga_Satuan`, `Total_Harga`) disimpan sebagai `BIGINT` atau `DECIMAL(12,2)` untuk menghindari galat *floating-point*.

### 2. Pembuatan API & Dashboard
* **Endpoint Grafik Tren:** Gunakan data dari sheet `Rekap_Harian` untuk menyuplai data ke library visualisasi (seperti Chart.js, Recharts, atau ApexCharts).
* **Filtering & Pagination:** Pada tabel manajemen pesanan di UI, sediakan filter berdasarkan `Kategori_Produk`, `Kanal_Order`, `Status_Pembayaran`, dan rentang `Tanggal` menggunakan data dari sheet `Transaksi_Harian`.
* **KPI Cards:** Gunakan angka pada sheet `Summary` sebagai nilai awal/validasi untuk komponen *KPI Cards* di halaman utama *dashboard*.

---

## 4. Panduan Penggunaan untuk Tim Gen AI

### 1. Implementasi RAG (Retrieval-Augmented Generation)
Jika membangun *chatbot* asisten manajemen (untuk menjawab pertanyaan seperti *"Berapa omzet minggu kedua?"* atau *"Produk apa yang paling laku dari kanal WhatsApp?"*):
* **Jangan gunakan Vector Search murni pada angka mentah:** LLM sering mengalami halusinasi matematis jika hanya diberikan potongan baris Excel (*chunking* biasa).
* **Gunakan Pendekatan Text-to-SQL atau Pandas Agent:**
  * Konversi sheet `Transaksi_Harian` dan `Rekap_Harian` ke dalam tabel SQLite/PostgreSQL atau muat sebagai `pandas.DataFrame`.
  * Gunakan *Tool Calling / Function Calling* agar model Gen AI mengeksekusi kueri agregasi secara deterministik sebelum menyusun jawaban dalam bahasa alami.
* **Gunakan Vector Search untuk Konteks Kualitatif:** Masukkan isi dari sheet `Summary`, `Performa_Produk`, dan `Insight_Catatan` ke dalam *Vector Database* (seperti Chroma, Pinecone, atau pgvector) sebagai konteks tambahan agar AI memahami *mengapa* sebuah tren terjadi.

### 2. Contoh *System Prompt* untuk Agen AI
Berikut adalah kerangka *prompt* yang dapat digunakan saat menghubungkan dataset ini ke LLM:

```text
Anda adalah Asisten Analis Data untuk bisnis konveksi "Hidji".
Anda memiliki akses ke data transaksi selama 32 hari (1 Feb 2026 - 4 Mar 2026).

Aturan Menjawab:
1. Selalu gunakan tool kueri data (SQL/Python) untuk menghitung angka, total omzet, dan jumlah kuantitas. Jangan menebak angka.
2. Format seluruh nilai mata uang ke dalam Rupiah (contoh: Rp 1.500.000).
3. Jika pengguna bertanya mengenai alasan di balik kenaikan/penurunan penjualan, rujuk pada informasi yang ada di bagian 'Insight_Catatan'.
4. Berikan jawaban yang ringkas, berbasis data, dan sertakan poin insight bisnis jika relevan.
```

### 3. Preprocessing Data (Python Snippet)
Untuk mempermudah tim dalam memuat dan membersihkan data sebelum digunakan oleh pipeline AI atau backend:

```python
import pandas as pd

file_path = "Hidji_Dataset_32Hari_Lengkap.xlsx"

# Memuat semua sheet
excel_data = pd.read_excel(file_path, sheet_name=None)

df_summary = excel_data["Summary"]
df_transaksi = excel_data["Transaksi_Harian"]
df_rekap = excel_data["Rekap_Harian"]
df_produk = excel_data["Performa_Produk"]
df_insight = excel_data["Insight_Catatan"]

# Standarisasi tipe data tanggal
df_transaksi["Tanggal"] = pd.to_datetime(df_transaksi["Tanggal"])
df_rekap["Tanggal"] = pd.to_datetime(df_rekap["Tanggal"])

# Contoh validasi cepat
print(f"Total Baris Transaksi: {len(df_transaksi)}")
print(f"Total Omzet Validasi: Rp {df_transaksi['Total_Harga'].sum():,.0f}")
```

---

## 5. Catatan Penting & Batasan Data
1. **Data Statis:** Dataset ini mencakup periode historis 32 hari. Pastikan sistem memiliki mekanisme *append* (penambahan data baru) jika nantinya diintegrasikan dengan input kasir/admin secara *real-time*.
2. **Status Pembayaran (`DP 50%`):** Perhatikan bahwa kolom `Total_Harga` mencatat nilai penuh dari kesepakatan transaksi, bukan jumlah uang tunai yang sudah masuk jika `Status_Pembayaran` masih bernilai `DP 50%`. Tim Full-Stack dan Gen AI harus membedakan antara **Total Nilai Kontrak (Omzet)** dan **Arus Kas Masuk (Cash-in)** saat membuat laporan keuangan.
