# Data Science — Hidji Inventory Analysis & Forecasting

Folder ini berisi bahan analisis data dan dashboard untuk memperkirakan pemakaian
bahan baku harian Hidji Coffee & Matcha serta membantu menentukan kebutuhan
restock.

## Tautan aplikasi

**Dashboard Streamlit:** Menyusul.

Tautan akan ditambahkan setelah proses deploy selesai.

## Isi folder

| File/folder | Keterangan |
| --- | --- |
| `app.py` | Aplikasi dashboard Streamlit untuk prediksi pemakaian dan rekomendasi restock. |
| `model_cafe_forecasting_v2.joblib` | Model dan metadata yang digunakan oleh dashboard. |
| `Hidji_Dataset_32Hari_Lengkap.xlsx` | Data historis yang digunakan untuk membentuk fitur dan menampilkan tren. |
| `requirements.txt` | Daftar dependensi Python untuk analisis, notebook, dan dashboard. |
| `datasets/` | Tempat menyimpan dataset dan bahan analisis. |
| `notebooks/` | Tempat menyimpan notebook eksplorasi dan eksperimen model. |

## Tentang dashboard

Dashboard memuat model dan dataset dari folder yang sama dengan `app.py`.
Pilih bahan baku dan hari yang ingin diprediksi di panel kontrol. Dashboard
kemudian menampilkan:

- prediksi pemakaian untuk bahan baku terpilih;
- rekomendasi jumlah restock berdasarkan stok saat ini dan buffer safety stock;
- grafik tren historis dengan garis prediksi; dan
- tabel ringkasan prediksi untuk bahan baku yang tersedia.

Nilai stok awal diambil dari nilai terakhir `Stok_Akhir_Hari` untuk bahan
terpilih jika kolom tersebut tersedia; jika tidak, dashboard menggunakan nilai
awal 50. Buffer safety stock dapat diatur dari 0% sampai 50%.

## Format data

Dataset dibaca dari sheet `Pemakaian_Harian` jika tersedia. Jika tidak, dashboard
menggunakan sheet pertama dalam workbook.

Kolom yang diperlukan untuk prediksi:

- `ID_Bahan` untuk mengidentifikasi bahan baku;
- kolom target numerik untuk riwayat pemakaian. Secara default aplikasi mencari
  kolom `Pemakaian`; kolom numerik lain dapat dipilih melalui panel kontrol.

Kolom `Hari` digunakan untuk mengisi pilihan hari bila tersedia. Kolom tanggal,
nama bahan, satuan, dan stok akhir membantu menampilkan informasi yang lebih
lengkap, tetapi nama dan satuan dapat diganti dengan ID bahan dan `unit` jika
kolom terkait tidak ada. Pastikan dataset dan model berasal dari versi yang
sesuai karena model mengharapkan susunan fitur tertentu.

## Menjalankan secara lokal

Gunakan Python 3.10 atau lebih baru. Dari root repositori:

```bash
cd data-science
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

Di Windows PowerShell, aktifkan virtual environment dengan:

```powershell
.\.venv\Scripts\Activate.ps1
```

Setelah aplikasi berjalan, buka alamat lokal yang ditampilkan Streamlit di
terminal (biasanya `http://localhost:8501`).

## Eksplorasi notebook

Setelah virtual environment aktif dan dependensi terpasang, jalankan:

```bash
jupyter notebook
```

Simpan notebook eksperimen di `notebooks/` dan dataset atau bahan analisis di
`datasets/`.
