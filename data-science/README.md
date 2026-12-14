# Data Science — Hidji Inventory Analysis & Forecasting

## Deskripsi
Ruang kerja analisis data eksploratif (EDA), pembuatan dataset sintetis berlabel, pemodelan peramalan (*forecasting*) kebutuhan bahan baku harian kedai kopi Hidji, dan dashboard Streamlit untuk melihat prediksi serta rekomendasi restock.

## Tech Stack & Library
* **Python 3.10+**
* **Data Wrangling:** Pandas, NumPy
* **Visualisasi:** Streamlit, Plotly, Matplotlib, Seaborn
* **Modeling & Evaluasi:** Scikit-learn (Moving Average, Linear/Ridge Regression, Random Forest Regressor)
* **Jupyter Notebook:** Eksplorasi data dan dokumentasi eksperimen

## Pembagian Kerja & Output
1. **Dataset Sintetis Berlabel:** Dataset simulasi konsumsi 5 bahan baku utama berbasis pola harian kedai (Senin–Jumat).
2. **Komparasi Model:** Membandingkan minimal 2 model kandidat regresi + 1 baseline Moving Average dievaluasi dengan MAE & RMSE.
3. **Model Export:** Model peramalan terbaik diekspor dalam format `.pkl` atau diintegrasikan sebagai fungsi helper time-series.
4. **Dashboard Forecasting:** `app.py` menggunakan model `model_cafe_forecasting_v2.joblib` dan dataset `Hidji_Dataset_32Hari_Lengkap.xlsx` di direktori ini.

## Setup Virtual Environment
```bash
cd data-science
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

Untuk melanjutkan eksplorasi notebook, setelah environment aktif jalankan:
```bash
jupyter notebook
```
