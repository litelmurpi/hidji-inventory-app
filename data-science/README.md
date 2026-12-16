# Sistem Prediksi Penggunaan Bahan Baku Kafe

Dashboard Streamlit untuk memprediksi penggunaan bahan baku kafe dan memberikan rekomendasi restock menggunakan model `model_cafe_forecasting_v2.joblib`.

## Struktur Folder

```text
dashboard_prediksi_bahan_baku_kafe/
├── .vscode/
│   └── launch.json                  # Konfigurasi Run/Debug langsung di VS Code (F5)
├── app.py                           # Kode utama dashboard Streamlit
├── requirements.txt                 # Daftar library Python yang dibutuhkan
├── README.md                        # Panduan instalasi & penggunaan
└── model_cafe_forecasting_v2.joblib # <-- Salin file model Anda ke sini
```

## Cara Menjalankan di Visual Studio Code

1. **Ekstrak** file ZIP ini, lalu buka folder `dashboard_prediksi_bahan_baku_kafe` di Visual Studio Code (`File > Open Folder...`).
2. **Salin file model** `model_cafe_forecasting_v2.joblib` ke dalam folder ini (sejajar dengan `app.py`).
3. Buka **Terminal** di VS Code (`Ctrl + ~` atau `Terminal > New Terminal`).
4. *(Opsional tapi disarankan)* Buat dan aktifkan virtual environment:
   - **Windows (PowerShell):**
     ```powershell
     python -m venv .venv
     .venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux:**
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     ```
5. Instal dependencies:
   ```bash
   pip install -r requirements.txt
   ```
6. Jalankan dashboard:
   ```bash
   streamlit run app.py
   ```
   Atau langsung tekan **F5** di VS Code (menggunakan konfigurasi `.vscode/launch.json`).
