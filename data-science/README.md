# ☕ Hidji Daily Raw Material Demand Forecasting & Inventory Optimization

[![Streamlit App](https://static.streamlit.io/badges/streamlit_badge_black_white.svg)](https://hidji-forecasting-dashboard.streamlit.app/)
![Python](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python&logoColor=white)
![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-1.4%2B-F7931E?logo=scikitlearn&logoColor=white)
![Status](https://img.shields.io/badge/Status-Production%20Ready-success)

An end-to-end **Time-Series Demand Forecasting & Inventory Replenishment System** built for **Hidji** (operational hours: Monday–Friday, 09:00–17:00 WIB). This project monitors daily consumption across **31 active raw materials and packaging items**, identifies weekly peak demand patterns, benchmarks forecasting models against multi-day stockout simulations, and generates automated packaging purchase recommendations ($H+1$) integrated into an interactive **Streamlit Dashboard**.

🔗 **Live Dashboard:** [https://hidji-forecasting-dashboard.streamlit.app/](https://hidji-forecasting-dashboard.streamlit.app/)

---

## 📋 Table of Contents
1. [Business Questions Addressed](#-business-questions-addressed)
2. [Dataset & Scope](#-dataset--scope)
3. [Key Findings & Executive Summary](#-key-findings--executive-summary)
4. [Methodology & Pipeline Architecture](#-methodology--pipeline-architecture)
5. [Project Structure](#-project-structure)
6. [How to Run Locally](#-how-to-run-locally)

---

## 🎯 Business Questions Addressed

1. **Consumption Rate & Stockout Risk Analysis (Q1):**  
   Which primary raw materials—out of the **31 active beverage and packaging items** in Hidji's catalog (such as coffee beans, UHT milk, matcha powder, flavored syrups, and cups)—exhibit the highest average daily consumption rate and the highest frequency of falling below `Stok_Minimum` over **30 operational working days** (Monday–Friday, 09:00–17:00 WIB), thereby requiring top priority in daily stock monitoring?
2. **Inter-Day Consumption Fluctuation & Buffer Stock (Q2):**  
   On which operational day (Monday through Friday) does the highest average consumption spike occur for key raw materials (*Biji kopi, Susu UHT, Bubuk matcha, and Es batu*) across **30 operational working days (6 weekly cycles)**, enabling the General Manager to adjust safety stock buffers (`buffer stock`) prior to peak days?
3. **Next-Day Demand Forecast Evaluation & Purchase Conversion (Q3):**  
   Among the baseline method (**5-Day Moving Average / MA5**) and two machine learning models (**Ridge Regression** and **Random Forest Regressor**), which model achieves the lowest forecasting error (smallest **MAE** and **RMSE**) when projecting 1-day-ahead raw material requirements over the **last 6 test days (20% of 30 working days)**, while converting requirements into whole purchasing packaging units (`botol, liter, galon, plastik, jar, pack`) with minimal stockout incidents?

---

## 📊 Dataset & Scope

* **Source File:** `Hidji_Dataset_32Hari_Lengkap.xlsx` (100% populated, zero missing values).
* **Active Catalog Filtering:** Filtered from 34 catalog entries down to **31 active items** (`Status_Konfirmasi == 'Sudah'` and `Stok_Minimum_Baku > 0`), excluding `MAT05` (Hojicha), `MAT06` (Sirup strawberry), and `MAT07` (Oreo).
* **Time-Series Panel:** **930 balanced records** covering **31 active items × 30 operational working days** (`2026-10-21` to `2026-12-01`, representing 6 complete Monday–Friday cycles).
* **Chronological Split:**
  * **Training Set:** 19 working days (589 records after `lag_5` feature initialization).
  * **Testing Set:** Last 6 working days (`2026-11-24` to `2026-12-01`, 186 records — 20% of the 30-day window).

---

## 💡 Key Findings & Executive Summary

### 1. Priority Daily Stock Monitoring (Q1)
* **Highest Frequency Below Minimum Stock (out of 30 working days):**
  * **Strawberry puree (`MAT02`):** 30 days (5× restocked)
  * **Mango puree (`MAT03`) & Sea salt (`KOP08`):** 29 days
  * **Sirup gula aren (`KOP16`):** 28 days
  * **Cup Large (`BAR19`):** 25 days (9× restocked)
  * **Es batu (`BAR12`):** 22 days (8× restocked)
* **Fastest Turnover Rate (Daily Consumption vs. Minimum Stock Ratio):**
  * **Krimer santos (`KOP04`):** Ratio **5.17** (1,033.33 g/day, 10× restocked)
  * **Whipped cream (`KOP06`):** Ratio **2.29** (457.81 ml/day, 10× restocked)
  * **Biji kopi (`KOP01`):** Ratio **1.84** (368.06 g/day, 8× restocked)
  * **Gula cair (`MAT04`):** Ratio **0.95** (12× restocked)

### 2. Peak Operational Days & Buffer Stock Recommendations (Q2)
| ID | Material Name | Unit | Normal Daily Avg | Peak Day | Peak Avg | Spike (%) | Recommended H-1 Buffer (+20%) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `MAT01` | Bubuk matcha | gram | 73.33 | **Monday** | 150.00 | **+104.5%** | **180.00 gram** (Prepare Sunday PM) |
| `BAR12` | Es batu | gram | 700.00 | **Monday** | 1,375.00 | **+96.4%** | **1,650.00 gram** (Prepare Sunday PM) |
| `KOP03` | Susu UHT | ml | 2,616.67 | **Monday** | 3,583.33 | **+36.9%** | **4,300.00 ml** (Prepare Sunday PM) |
| `KOP01` | Biji kopi | gram | 368.06 | **Friday** | 517.78 | **+40.7%** | **621.33 gram** (Prepare Thursday PM) |

### 3. Model Benchmarking & Packaging Conversion (Q3)
| Rank | Model | MAE | RMSE | Mean NMAE / Item (%) | 6-Day Backtest Stockouts (+20% Buffer) |
| :---: | :--- | :---: | :---: | :---: | :---: |
| **1** | **Baseline MA5 (5-Day Moving Average)** | **326.69** | **1,521.39** | **55.62%** | **2 incidents** |
| 2 | Random Forest Regressor | 348.09 | 1,581.28 | 62.14% | 2 incidents |
| 3 | Ridge Regression ($\alpha = 10.0$) | 399.26 | 1,538.94 | 68.45% | 2 incidents |

* **Winner:** **Baseline MA5** achieved the lowest error across both **MAE (326.69)** and **RMSE (1,521.39)** due to the compact 30-day operational history and strong short-term autocorrelation.
* **Stockout Root-Cause & Actionable Fix:** With a standard +20% safety buffer and ceiling packaging conversion ($\lceil (\text{Stok}_{\text{min}} + 1.20 \times \hat{y} - \text{Stok}_{\text{akhir}}) / \text{Isi\_Kemasan} \rceil$), only **2 stockout events** occurred during the 6-day rolling simulation due to sudden demand spikes on **Sedotan (`BAR16`)** and **Whipped cream (`KOP06`)**. Raising `Stok_Minimum_Baku` or applying a custom +30% buffer for these two high-variance items eliminates remaining stockouts.

---

## ⚙️ Methodology & Pipeline Architecture

1. **Data Loading & Cleaning:** Validates master catalog status and merges daily consumption logs.
2. **Time-Series Panel Preparation:** Aligns all 31 active items across 30 consecutive working days (Mon–Fri).
3. **Anti-Leakage Feature Engineering:** Computes strictly shifted historical features (`.shift(1)`): `lag_1` through `lag_5`, `rolling_mean_5`, `rolling_std_5`, and `is_restock_lag1`, combined with one-hot encoded `ID_Bahan` and `Hari`.
4. **Backtesting & Error Analysis:** Evaluates point accuracy (`MAE`, `RMSE`) alongside cumulative 6-day inventory replenishment simulations.
5. **Inference & Deployment Export:** Generates $H+1$ procurement orders (`rekomendasi_restock_YYYYMMDD.csv`) and exports serialized artifacts (`hidji_forecast_bundle_v3.joblib` & `master_bahan_ref.json`) consumed by the Streamlit web application.

---

## 📁 Project Structure

```text
├── Hidji_Stock_Forecasting_Final-v3.ipynb   # End-to-end analysis, modeling, backtesting & export notebook
├── Hidji_Dataset_32Hari_Lengkap.xlsx        # Clean 32-day operational dataset (Master & Daily Consumption)
├── app.py                                   # Streamlit dashboard application source code
├── ARTIFACTS_DEPLOYMENT/
│   ├── hidji_forecast_bundle_v3.joblib      # Serialized forecasting bundle (Primary MA5, RF, Ridge & metadata)
│   ├── hidji_ridge_bundle_v1.joblib         # Backward-compatible deployment bundle
│   └── master_bahan_ref.json                # Reference metadata for all 31 active items
├── rekomendasi_restock_20261202.csv         # Sample H+1 packaging procurement output
├── requirements.txt                         # Python dependencies
└── README.md                                # Project documentation
```

---

## 🚀 How to Run Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com/<your-username>/<your-repo-name>.git
   cd <your-repo-name>
   ```

2. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Run the Streamlit dashboard:**
   ```bash
   streamlit run app.py
   ```
   Or access the deployed version directly at **[hidji-forecasting-dashboard.streamlit.app](https://hidji-forecasting-dashboard.streamlit.app/)**.
