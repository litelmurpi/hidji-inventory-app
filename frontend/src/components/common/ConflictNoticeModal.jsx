import { AlertTriangle, RefreshCw, X } from 'lucide-react';

export default function ConflictNoticeModal({
  isOpen,
  message = 'Data stok baru saja diperbarui oleh pengguna lain. Muat ulang data terbaru sebelum menyimpan perubahan.',
  onReload,
  onClose,
  isReloading = false,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#291D1A]/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-[#E7E2DC] rounded-2xl shadow-lg p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3
                id="conflict-modal-title"
                className="text-base font-semibold text-[#291D1A]"
              >
                Perubahan Stok Bentrok (409)
              </h3>
              <p className="text-xs text-[#6E625E]">
                Sinkronisasi data terbaru diperlukan
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemberitahuan"
            className="p-2 rounded-lg text-[#6E625E] hover:text-[#291D1A] hover:bg-[#FAF8F5]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-sm text-[#291D1A] leading-relaxed">{message}</p>

        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E7E2DC] bg-[#FAF8F5] text-sm font-medium text-[#291D1A] hover:border-[#4A1C12] cursor-pointer"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={onReload}
            disabled={isReloading}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4A1C12] hover:bg-[#36130C] disabled:opacity-60 text-[#FAF8F5] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${isReloading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isReloading ? 'Memuat Ulang...' : 'Muat Ulang Data'}
          </button>
        </div>
      </div>
    </div>
  );
}
