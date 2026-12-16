from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import plotly.express as px
import streamlit as st

# --- KONFIGURASI HALAMAN ---
st.set_page_config(
    page_title="Sistem Prediksi Penggunaan Bahan Baku Hidji",
    page_icon="☕",
    layout="wide",
)

# --- KONFIGURASI PATH FILE (SEJAJAR DENGAN app.py) ---
MODEL_PATH = Path(__file__).with_name("model_cafe_forecasting_v2.joblib")
DATASET_PATH = Path(__file__).with_name("Hidji_Dataset_32Hari_Lengkap.xlsx")

# --- LOAD MODEL ARTIFACTS ---
import sklearn.compose._column_transformer as _ct

# Pengaman kompatibilitas jika model 1.6.1 dibuka di scikit-learn versi lebih baru
if not hasattr(_ct, "_RemainderColsList"):
    class _RemainderColsList(list):
        pass
    _ct._RemainderColsList = _RemainderColsList
@st.cache_resource
def load_artifacts(path=MODEL_PATH):
    return joblib.load(path)

@st.cache_data
def load_dataset(path=DATASET_PATH):
    if path.suffix.lower() == ".csv":
        return pd.read_csv(path)
    xls = pd.ExcelFile(path)
    sheet = "Pemakaian_Harian" if "Pemakaian_Harian" in xls.sheet_names else xls.sheet_names[0]
    return pd.read_excel(xls, sheet_name=sheet)

try:
    artifacts = load_artifacts()
    model = artifacts["primary_model"]
    model_name = artifacts.get("primary_model_name", "Random Forest Regressor")
    version = artifacts.get("version", "v2.0")
    metrics = artifacts.get("metrics", {})
    bahan_list = artifacts.get("bahan_list", [])
    hari_list = artifacts.get("hari_list", ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"])
    features = artifacts.get(
        "features",
        [
            "ID_Bahan", "Hari", "lag_1", "lag_2", "lag_3",
            "lag_4", "lag_5", "rolling_mean_5", "rolling_std_5", "is_restock_lag1",
        ],
    )
    target_col = artifacts.get("target", "Pemakaian")
except FileNotFoundError:
    st.error(
        f"File `{MODEL_PATH.name}` tidak ditemukan. "
        "Pastikan file model berada di folder yang sama dengan `app.py`."
    )
    st.stop()

try:
    df_dataset = load_dataset()
except FileNotFoundError:
    st.error(
        f"File dataset `{DATASET_PATH.name}` tidak ditemukan. "
        "Pastikan file dataset berada di folder yang sama dengan `app.py`."
    )
    st.stop()

# Urutkan hari agar rapi di dropdown
urutan_hari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
hari_list = sorted(
    hari_list, key=lambda x: urutan_hari.index(x) if x in urutan_hari else 99
)

# --- FUNGSI BANTU DETEKSI KOLOM & FITUR ---
def detect_name_column(df: pd.DataFrame) -> str:
    """Mendeteksi kolom nama bahan baku di dataset."""
    candidates = [
        "Nama_Bahan", "Nama_Bahan_Baku", "Bahan_Baku", "Nama_Barang",
        "Nama_Item", "Nama", "Item", "Produk", "Deskripsi"
    ]
    for c in candidates:
        if c in df.columns:
            return c
    exclude = {"id_bahan", "hari", "tanggal", "date", "satuan", "unit", "kategori", "satuan_baku"}
    for c in df.select_dtypes(include=["object", "string"]).columns:
        if c.lower() not in exclude:
            return c
    return None

def detect_unit_column(df: pd.DataFrame) -> str:
    """Mendeteksi kolom satuan bahan baku di dataset."""
    candidates = [
        "Satuan", "Satuan_Baku", "Satuan_Bahan", "Satuan_Pemakaian",
        "Unit", "UOM", "Kemasan"
    ]
    for c in candidates:
        if c in df.columns:
            return c
    for c in df.columns:
        if "satuan" in c.lower() or "unit" in c.lower():
            return c
    return None

def detect_usage_column(df: pd.DataFrame, default_target: str) -> str:
    if default_target in df.columns:
        return default_target
    candidates = [
        "Pemakaian_Harian", "Pemakaian", "Penggunaan", "Jumlah_Pemakaian",
        "Usage", "Qty", "Jumlah", "Total_Pemakaian", "Terpakai"
    ]
    for c in candidates:
        if c in df.columns:
            return c
    ignore_cols = {
        "day_of_week", "is_restock_lag1", "is_restock", "restock",
        "status_restock", "lag_1", "lag_2", "lag_3", "lag_4", "lag_5",
        "rolling_mean_5", "rolling_std_5", "stok", "stok_awal", "stok_akhir"
    }
    num_cols = [
        c for c in df.select_dtypes(include=[np.number]).columns
        if c.lower() not in ignore_cols
    ]
    return num_cols[0] if num_cols else None

def build_feature_row(df_bahan: pd.DataFrame, id_bahan: str, hari: str, usage_col: str):
    """Mengambil 5 data terakhir dari dataset untuk membentuk fitur lag & rolling."""
    recent = df_bahan[usage_col].dropna().tail(5).values
    if len(recent) < 5:
        pad_val = float(np.mean(recent)) if len(recent) > 0 else 0.0
        recent = np.pad(recent, (5 - len(recent), 0), constant_values=pad_val)

    lag_1, lag_2, lag_3, lag_4, lag_5 = (
        recent[-1], recent[-2], recent[-3], recent[-4], recent[-5]
    )
    rolling_mean_5 = float(np.mean(recent))
    rolling_std_5 = float(np.std(recent, ddof=1)) if len(recent) > 1 else 0.0

    is_restock_lag1 = 0
    for r_col in ["is_restock_lag1", "Is_Restock", "is_restock", "Restock", "Status_Restock"]:
        if r_col in df_bahan.columns and len(df_bahan) > 0:
            val_r = df_bahan[r_col].dropna()
            if len(val_r) > 0:
                is_restock_lag1 = int(float(val_r.iloc[-1]) > 0)
            break

    row = pd.DataFrame(
        [
            {
                "ID_Bahan": id_bahan,
                "Hari": hari,
                "lag_1": lag_1,
                "lag_2": lag_2,
                "lag_3": lag_3,
                "lag_4": lag_4,
                "lag_5": lag_5,
                "rolling_mean_5": rolling_mean_5,
                "rolling_std_5": rolling_std_5,
                "is_restock_lag1": is_restock_lag1,
            }
        ]
    )
    return row[features]

# --- PROSES DATASET OTOMATIS ---
usage_col = target_col
date_col = None
id_to_name = {}
id_to_unit = {}

for c in ["Tanggal", "Date", "tanggal", "date"]:
    if c in df_dataset.columns:
        date_col = c
        df_dataset[date_col] = pd.to_datetime(df_dataset[date_col], errors="coerce")
        df_dataset = df_dataset.sort_values(date_col).reset_index(drop=True)
        break

name_col = detect_name_column(df_dataset)
unit_col = detect_unit_column(df_dataset)

if "ID_Bahan" in df_dataset.columns:
    unique_rows = (
        df_dataset.dropna(subset=["ID_Bahan"])
        .drop_duplicates(subset=["ID_Bahan"])
    )

    if name_col:
        id_to_name = dict(
            zip(
                unique_rows["ID_Bahan"],
                unique_rows[name_col].fillna(unique_rows["ID_Bahan"]).astype(str),
            )
        )
        bahan_list = sorted(
            id_to_name.keys(), key=lambda x: id_to_name[x].lower()
        )
    else:
        bahan_list = sorted(unique_rows["ID_Bahan"].unique().tolist())
        id_to_name = {b: str(b) for b in bahan_list}

    if unit_col:
        id_to_unit = dict(
            zip(
                unique_rows["ID_Bahan"],
                unique_rows[unit_col].fillna("unit").astype(str).str.strip(),
            )
        )
    else:
        id_to_unit = {b: "unit" for b in bahan_list}

if "Hari" in df_dataset.columns:
    excel_hari = df_dataset["Hari"].dropna().unique().tolist()
    if excel_hari:
        hari_list = sorted(
            excel_hari, key=lambda x: urutan_hari.index(x) if x in urutan_hari else 99
        )

# --- KONTROL SIDEBAR (LANGSUNG PILIH BAHAN BAKU TANPA UPLOAD) ---
with st.sidebar:
    st.header("Panel Kontrol")

    selected_bahan = st.selectbox(
        "Pilih Bahan Baku",
        options=bahan_list,
        format_func=lambda x: id_to_name.get(x, str(x)),
    )
    selected_hari = st.selectbox("Hari", options=hari_list)

    detected_col = detect_usage_column(df_dataset, target_col)
    num_cols = df_dataset.select_dtypes(include=[np.number]).columns.tolist()
    if num_cols:
        default_idx = num_cols.index(detected_col) if detected_col in num_cols else 0
        usage_col = st.selectbox(
            "Kolom Pemakaian (Target)", options=num_cols, index=default_idx
        )

    satuan_aktif = id_to_unit.get(selected_bahan, "unit") if selected_bahan is not None else "unit"

    # Ambil otomatis stok akhir terbaru dari dataset saat bahan baku diganti
    stok_default = 50.0
    if "ID_Bahan" in df_dataset.columns and "Stok_Akhir_Hari" in df_dataset.columns:
        stok_hist = df_dataset.loc[df_dataset["ID_Bahan"] == selected_bahan, "Stok_Akhir_Hari"].dropna()
        if len(stok_hist) > 0:
            stok_default = float(stok_hist.iloc[-1])

    if st.session_state.get("prev_bahan") != selected_bahan:
        st.session_state["stok_input"] = stok_default
        st.session_state["prev_bahan"] = selected_bahan

    stok_saat_ini = st.number_input(
        f"Stok Saat Ini ({satuan_aktif})", min_value=0.0, step=5.0, key="stok_input"
    )

    safety_buffer = st.slider(
        "Buffer Safety Stock (%)", min_value=0, max_value=50, value=10, step=5
    )

    st.button("Prediksi", type="primary", use_container_width=True)

# --- HEADER UTAMA ---
st.title("Sistem Prediksi Penggunaan Bahan Baku Kafe")
st.divider()

# --- PROSES PREDIKSI OTOMATIS ---
df_bahan = df_dataset[df_dataset["ID_Bahan"] == selected_bahan].copy()
X_input = build_feature_row(df_bahan, selected_bahan, selected_hari, usage_col)

# Prediksi seluruh bahan di dataset untuk tabel
table_rows = []
for b in bahan_list:
    sub = df_dataset[df_dataset["ID_Bahan"] == b]
    x_b = build_feature_row(sub, b, selected_hari, usage_col)
    pred_b = max(0.0, float(model.predict(x_b)[0]))
    table_rows.append(
        {
            "Nama Bahan": id_to_name.get(b, str(b)),
            "Hari": selected_hari,
            "Rata2 5 Hari": round(float(x_b["rolling_mean_5"].iloc[0]), 2),
            "Prediksi Pemakaian": round(pred_b, 2),
            "Satuan": id_to_unit.get(b, "unit"),
        }
    )
df_pred_table = pd.DataFrame(table_rows)

pred_value = max(0.0, float(model.predict(X_input)[0]))
kebutuhan_total = pred_value * (1 + safety_buffer / 100.0)
rekomendasi_restock = max(0.0, kebutuhan_total - stok_saat_ini)

nama_tampil = id_to_name.get(selected_bahan, str(selected_bahan))
satuan_tampil = id_to_unit.get(selected_bahan, "unit")

# --- BARIS 1: KARTU METRIK (PREDIKSI PEMAKAIAN & REKOMENDASI RESTOCK) ---
col_kpi1, col_kpi2 = st.columns(2)

with col_kpi1:
    st.metric(
        label=f"Prediksi Pemakaian ({nama_tampil} - {selected_hari})",
        value=f"{pred_value:.2f} {satuan_tampil}",
    )

with col_kpi2:
    status_delta = "Perlu Restock" if rekomendasi_restock > 0 else "Stok Aman"
    st.metric(
        label=f"Rekomendasi Restock (Buffer {safety_buffer}%)",
        value=f"{rekomendasi_restock:.2f} {satuan_tampil}",
        delta=status_delta,
        delta_color="inverse" if rekomendasi_restock > 0 else "normal",
    )

st.write("")

# --- BARIS 2: GRAFIK TREND & TABEL PREDIKSI ---
col_chart, col_table = st.columns([3, 2])

with col_chart:
    st.subheader("Grafik Trend Bahan Baku")
    df_trend = df_dataset[df_dataset["ID_Bahan"] == selected_bahan].copy()
    x_axis = date_col if date_col else df_trend.index
    fig = px.line(
        df_trend,
        x=x_axis,
        y=usage_col,
        markers=True,
        title=f"Tren Historis Pemakaian — {nama_tampil} ({satuan_tampil})",
    )
    fig.add_hline(
        y=pred_value,
        line_dash="dash",
        line_color="red",
        annotation_text=f"Prediksi ({selected_hari}): {pred_value:.1f} {satuan_tampil}",
    )
    fig.update_layout(margin=dict(l=10, r=10, t=40, b=10))
    st.plotly_chart(fig, use_container_width=True)

with col_table:
    st.subheader("Tabel Prediksi Bahan Baku")
    st.dataframe(df_pred_table, use_container_width=True, height=380, hide_index=True)

# --- BARIS 3: RANGKUMAN SISTEM ---
st.subheader("Rangkuman Sistem")
with st.container(border=True):
    best_metrics = metrics.get(model_name, {})
    mae = best_metrics.get("MAE", 12.16)
    rmse = best_metrics.get("RMSE", 18.61)
    r2 = best_metrics.get("R2", 0.9600)

    if rekomendasi_restock > 0:
        saran = (
            f"Stok **{nama_tampil}** saat ini ({stok_saat_ini:.1f} {satuan_tampil}) belum mencukupi "
            f"proyeksi pemakaian hari **{selected_hari}** ({pred_value:.2f} {satuan_tampil} + buffer {safety_buffer}%). "
            f"Disarankan melakukan restock minimal **{rekomendasi_restock:.2f} {satuan_tampil}**."
        )
    else:
        saran = (
            f"Stok **{nama_tampil}** saat ini ({stok_saat_ini:.1f} {satuan_tampil}) masih mencukupi "
            f"untuk kebutuhan hari **{selected_hari}** ({pred_value:.2f} {satuan_tampil}). "
            f"Belum diperlukan restock tambahan."
        )

    st.markdown(saran)
    st.caption(
        f"Dataset Aktif: **{DATASET_PATH.name}** | "
        f"Model Aktif: **{model_name}** ({version}) | "
        f"MAE: `{mae:.2f}` | RMSE: `{rmse:.2f}` | R²: `{r2:.4f}`"
    )
