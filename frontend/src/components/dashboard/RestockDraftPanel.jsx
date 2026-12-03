import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  PackagePlus,
} from 'lucide-react';
import StockStatusBadge from '../common/StockStatusBadge';
import {
  buildSupplierDraftMessage,
  buildWaLink,
  extractPhoneFromWaLink,
} from '../../utils/waDraftFormatter';

export default function RestockDraftPanel({
  restockData,
  isLoading = false,
  isError = false,
  onRetry,
}) {
  const [editedQtyMap, setEditedQtyMap] = useState({});
  const [copiedSupplierId, setCopiedSupplierId] = useState(null);

  const items = useMemo(() => restockData?.items || [], [restockData]);
  const baseDrafts = useMemo(() => restockData?.drafts || [], [restockData]);

  function getItemQty(item) {
    if (Object.prototype.hasOwnProperty.call(editedQtyMap, item.id)) {
      return editedQtyMap[item.id];
    }
    return item.recommended_qty ?? 0;
  }

  function handleQtyChange(itemId, rawValue) {
    if (rawValue === '') {
      setEditedQtyMap((prev) => ({ ...prev, [itemId]: '' }));
      return;
    }
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setEditedQtyMap((prev) => ({ ...prev, [itemId]: parsed }));
  }

  const computedDrafts = useMemo(() => {
    const groupedBySupplier = new Map();

    for (const draft of baseDrafts) {
      groupedBySupplier.set(draft.supplier_id, {
        supplier_id: draft.supplier_id,
        supplier_name: draft.supplier_name,
        phone: extractPhoneFromWaLink(draft.wa_link, draft.phone),
        initialMessage: draft.message,
        items: [],
      });
    }

    for (const item of items) {
      const supplierId = item.supplier_id || 'SUPP-DEFAULT';
      if (!groupedBySupplier.has(supplierId)) {
        groupedBySupplier.set(supplierId, {
          supplier_id: supplierId,
          supplier_name: item.supplier_name || 'Supplier',
          phone: item.supplier_phone || '',
          initialMessage: '',
          items: [],
        });
      }
      const qtyValue = Object.prototype.hasOwnProperty.call(editedQtyMap, item.id)
        ? Number(editedQtyMap[item.id] || 0)
        : Number(item.recommended_qty || 0);

      groupedBySupplier.get(supplierId).items.push({
        id: item.id,
        name: item.name,
        unit: item.unit,
        qty: qtyValue,
      });
    }

    return Array.from(groupedBySupplier.values()).map((group) => {
      const hasAnyEdit = group.items.some((item) =>
        Object.prototype.hasOwnProperty.call(editedQtyMap, item.id)
      );

      const deterministicMessage = buildSupplierDraftMessage({
        supplierName: group.supplier_name,
        items: group.items,
      });

      const message =
        hasAnyEdit || !group.initialMessage
          ? deterministicMessage
          : group.initialMessage;

      return {
        ...group,
        message,
        wa_link: buildWaLink(group.phone, message),
      };
    });
  }, [baseDrafts, editedQtyMap, items]);

  async function handleCopy(supplierId, message) {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopiedSupplierId(supplierId);
      setTimeout(() => {
        setCopiedSupplierId((current) =>
          current === supplierId ? null : current
        );
      }, 2000);
    } catch {
      // Abaikan jika clipboard diblokir browser
    }
  }

  return (
    <section
      id="restock-section"
      className="bg-white border border-[#E7E2DC] rounded-2xl p-4 sm:p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#4A7C59]/15 text-[#4A7C59] flex items-center justify-center shrink-0">
            <PackagePlus className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#291D1A]">
              Rekomendasi Restock &amp; Draf WhatsApp
            </h2>
            <p className="text-xs text-[#6E625E]">
              Sesuaikan kuantitas belanja bila perlu — draf pesan otomatis diperbarui.
            </p>
          </div>
        </div>

        {restockData?.model_version && (
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#FAF8F5] border border-[#E7E2DC] text-[#6E625E]">
            {restockData.model_version}
          </span>
        )}
      </div>

      {restockData?.fallback_used && (
        <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Mode template lokal aktif ({restockData.fallback_reason || 'fallback'}). Angka kuantitas tetap dihitung deterministik.
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <div className="h-16 rounded-xl bg-[#FAF8F5] animate-pulse" />
          <div className="h-28 rounded-xl bg-[#FAF8F5] animate-pulse" />
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span>Gagal memuat rekomendasi restock saat ini.</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#4A1C12] text-[#FAF8F5] text-xs font-semibold cursor-pointer"
            >
              Coba Lagi
            </button>
          )}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-[#4A7C59]/30 bg-[#4A7C59]/10 p-5 text-center">
          <CheckCircle2
            className="w-8 h-8 text-[#4A7C59] mx-auto mb-2"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-[#291D1A]">
            Semua stok aman
          </p>
          <p className="text-xs text-[#6E625E] mt-1">
            {restockData?.summary ||
              'Belum ada bahan baku yang perlu dipesan ulang saat ini.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {restockData?.summary && (
            <p className="text-sm text-[#291D1A] bg-[#FAF8F5] border border-[#E7E2DC] rounded-xl px-3.5 py-3 leading-relaxed">
              {restockData.summary}
            </p>
          )}

          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E7E2DC] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-[#6E625E]">
                      {item.id}
                    </span>
                    <h3 className="text-sm font-semibold text-[#291D1A]">
                      {item.name}
                    </h3>
                    <StockStatusBadge status={item.stock_status} />
                  </div>
                  <p className="text-xs text-[#6E625E] leading-relaxed">
                    {item.reason}
                  </p>
                  {item.affected_menus?.length > 0 && (
                    <p className="text-[11px] text-[#6E625E]">
                      Menu terdampak:{' '}
                      <span className="font-medium text-[#291D1A]">
                        {item.affected_menus.join(', ')}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E7E2DC]">
                  <label
                    htmlFor={`restock-qty-${item.id}`}
                    className="text-xs text-[#6E625E]"
                  >
                    Pesan:
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id={`restock-qty-${item.id}`}
                      type="number"
                      min="0"
                      step="1"
                      value={getItemQty(item)}
                      onChange={(e) => handleQtyChange(item.id, e.target.value)}
                      className="w-20 min-h-[44px] px-2.5 py-1.5 text-sm font-semibold text-center rounded-xl border border-[#E7E2DC] bg-[#FAF8F5] text-[#291D1A] focus:outline-none focus:ring-2 focus:ring-[#4A7C59]"
                    />
                    <span className="text-xs font-medium text-[#6E625E] min-w-[36px]">
                      {item.unit}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-2 border-t border-[#E7E2DC]">
            <h3 className="text-sm font-semibold text-[#291D1A]">
              Draf Pesan per Supplier
            </h3>
            {computedDrafts.map((draft) => {
              const isCopied = copiedSupplierId === draft.supplier_id;
              const isEmptyDraft = !draft.message;

              return (
                <div
                  key={draft.supplier_id}
                  className="rounded-xl border border-[#E7E2DC] bg-[#FAF8F5]/70 p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#291D1A]">
                      {draft.supplier_name}
                    </p>
                    <span className="text-xs font-mono text-[#6E625E]">
                      {draft.supplier_id}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#291D1A] bg-white border border-[#E7E2DC] rounded-xl p-3 leading-relaxed">
                    {isEmptyDraft
                      ? 'Kuantitas seluruh bahan untuk supplier ini bernilai 0.'
                      : draft.message}
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      disabled={isEmptyDraft}
                      onClick={() => handleCopy(draft.supplier_id, draft.message)}
                      className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-[#E7E2DC] bg-white hover:border-[#4A1C12] disabled:opacity-50 text-xs sm:text-sm font-medium text-[#291D1A] cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-4 h-4 text-[#4A7C59]" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Salin Pesan
                        </>
                      )}
                    </button>

                    <a
                      href={isEmptyDraft ? undefined : draft.wa_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-disabled={isEmptyDraft}
                      className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                        isEmptyDraft
                          ? 'bg-[#E7E2DC] text-[#6E625E] pointer-events-none'
                          : 'bg-[#4A7C59] hover:bg-[#3d684a] text-white'
                      }`}
                    >
                      <ExternalLink className="w-4 h-4" />
                      Buka WhatsApp
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
