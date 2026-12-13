# AGENTS.md — Matchamind (`A26-CS111`) Multi-Agent & Cross-Team Rules

Aturan bersama untuk seluruh agen AI (`agy`, `codex`) dan anggota tim (`FS`, `DS`, `AE`) pada repositori `hidji-inventory-app`:

## 1. Konteks Proyek & Batasan Inti
- **Single Source of Truth (SSOT) Konteks & Progres:** Jika butuh konteks lengkap bisnis UMKM Hidji Coffee & Matcha, timeline, pembagian tim (Matchamind `A26-CS111`), atau riwayat keputusan arsitektur, baca `/home/azfa/web_projects/asah/capstone_project/CAPSTONE_CONTEXT_PROGRESS.md`.
- **Dokumen Project Plan Resmi (Acuan Scope & UAT):** `/home/azfa/web_projects/asah/capstone_project/submissions/[Asah 2026] Project Plan -A26-CS111 fix.docx`.
- **Fokus Teknis Next-Gen AI Saat Ini:** Model intent `tfidf-logreg-v1.1` (threshold `0.50`) sudah terlatih; prioritas berikutnya adalah implementasi **RAG ringan** (`hidji_knowledge_base.json`) di `/v1/chat`, adopsi bundle DS v2 (`Random Forest`) bila diperlukan, deploy publik `ai-service/`, dan integrasi end-to-end dengan Backend Express.
- **API Contract v1.0 (`docs/api-contract.md`):** Bersifat **beku**. Jangan mengubah endpoint, nama field JSON request/response, atau kode error tanpa persetujuan Planner & tim Full-Stack.
- **Privasi Data UMKM:** Jangan pernah memasukkan data keuangan sensitif (omzet, HPP, rekening, nomor HP/kontak pribadi, `.env`, API key) ke kode atau commit.
- **Dataset Terlindungi:** Jangan mengubah `ai-service/data/intent_dataset_v1.csv` atau memasukkan kalimat uji nyata (`real_staff` / `FRESH_TESTS`) ke data latih tanpa instruksi eksplisit.
- **Pemisahan Scope:** Aplikasi ini khusus manajemen inventori & rekomendasi restock bahan baku Hidji Coffee & Matcha (bukan kasir POS atau payment gateway).

## 2. Pembagian Worktree Agen
- `planner-agy` (`agent/agy-planner`): Perencanaan tugas (Neon High) & review spesifikasi.
- `worker-agy` (`agent/agy-worker`): Implementasi fitur & bugfix `ai-service/` (Hydrogen Medium/High).
- `tester-codex` (`agent/codex-tester`): Pengujian otomatis (`pytest`) & Cross-Team PR Reviewer (Codex Sol 6.1 Medium).

## 3. Checklist PR Reviewer Lintas Tim (Sebelum Merge ke `dev`)
- **Full-Stack (`frontend/`, `backend/`):**
  - Mematuhi `docs/api-contract.md` v1.0.
  - Frontend **dilarang** memanggil `ai-service` langsung atau menyimpan `GEMINI_API_KEY` / `AI_SERVICE_INTERNAL_KEY` (wajib lewat Backend Express proxy).
  - Validasi input & error handling jelas saat layanan AI/DS gagal atau lambat.
- **Data Science (`data-science/`):**
  - Tidak ada *data leakage* pada pembagian train/test (wajib split kronologis atau berbasis `group_id`).
  - Data dummy/sintetis diberi label & penjelasan keterbatasannya.
  - Output model atau kamus data kompatibel dengan `ai-service/app/ml_forecast/`.
- **Next-Gen AI (`ai-service/`):**
  - Perhitungan kuantitas belanja (`recommended_qty`) wajib deterministik (*zero-hallucination*), bukan dihitung oleh LLM.
  - Fallback lokal (`fallback_used: true`) berfungsi saat Gemini API tidak tersedia/timeout.
  - Wajib lulus `cd ai-service && .venv/bin/pytest -v` sebelum dinyatakan siap merge.

## 4. Protokol Delegasi Otomatis (Khusus Planner `agy` di `planner-agy`)
Saat user memberi prompt di worktree `planner-agy`:
1. Susun rencana singkat berisi file target, langkah kerja, dan bobot task (`medium` untuk rutin/docs/test, `high` untuk fitur kompleks seperti RAG/model adapter), lalu **tunggu persetujuan user** (jangan edit kode langsung di `planner-agy`).
2. Begitu user menyetujui rencana, **langsung jalankan perintah delegasi otomatis** via shell:
   ```bash
   python3 /home/azfa/web_projects/asah/capstone_project/scripts/orchestrator/orchestrate.py dispatch --tier <medium|high> "<instruksi tugas lengkap>"
   ```
   Perintah ini otomatis menjalankan Worker (`agy`) di `worker-agy`, melakukan commit di `agent/agy-worker`, lalu langsung mendelegasikan ke Tester (`codex`) di `tester-codex` untuk `pytest` + review kode.
3. Laporkan ringkasan hasil `dispatch` dan path laporan `/tmp/orchestrator_reports/` ke user.
