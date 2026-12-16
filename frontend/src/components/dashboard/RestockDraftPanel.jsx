import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Info,
  Loader2,
  MessageCircle,
  PackagePlus,
  X,
} from 'lucide-react';
import StockStatusBadge from '../common/StockStatusBadge';
import {
  buildRestockRows,
  exportRestockToExcel,
  exportRestockToPdf,
} from '../../utils/restockExport';
import {
  buildSupplierDraftMessage,
  buildWaLink,
  extractPhoneFromWaLink,
} from '../../utils/waDraftFormatter';
import { formatQty } from '../../utils/dateFormat';

const STATUS_PRIORITY = { habis: 0, menipis: 1, aman: 2 };
const STATUS_FILTER_LABEL = { menipis: 'Menipis', habis: 'Habis' };

function Card({ children, className = '' }) {
  return (
    <section
      className={`bg-surface border border-line rounded-lg p-4 sm:p-5 shadow-sm ${className}`}
    >
      {children}
    </section>
  );
}

/**
 * Blok 2 & 3 pada tab "Ringkasan & Restok":
 *  - Kolom kiri: ringkasan situasi + daftar item restok (edit jumlah pesan).
 *  - Kolom kanan (bawah di HP): draf pesan WhatsApp per supplier + ekspor rekap belanja Excel/PDF.
 */
export default function RestockDraftPanel({
  restockData,
  materials = [],
  forecast,
  statusFilter = 'all',
  onClearStatusFilter,
  isLoading = false,
  isError = false,
  onRetry,
}) {
  const [editedQtyMap, setEditedQtyMap] = useState({});
  const [copiedSupplierId, setCopiedSupplierId] = useState(null);
  const [exportingFormat, setExportingFormat] = useState(null);
  const [exportError, setExportError] = useState('');

  const items = useMemo(() => restockData?.items || [], [restockData]);
  const baseDrafts = useMemo(() => restockData?.drafts || [], [restockData]);

  const materialsById = useMemo(
    () => new Map(materials.map((m) => [m.id, m])),
    [materials]
  );
  const forecastById = useMemo(
    () =>
      new Map(
        (forecast?.predictions || []).map((p) => [p.material_id, p])
      ),
    [forecast]
  );

  // Lengkapi item restok dengan sisa stok, batas minimum, dan proyeksi besok.
  // Nilai dari respons restok diutamakan; bila tidak ada, diambil dari master bahan & forecast.
  const enrichedItems = useMemo(
    () =>
      items
        .map((item) => {
          const material = materialsById.get(item.id);
          const prediction = forecastById.get(item.id);
          return {
            ...item,
            current_stock: item.current_stock ?? material?.current_stock,
            minimum_stock: item.minimum_stock ?? material?.minimum_stock,
            forecast_next_day:
              item.forecast_next_day ?? prediction?.forecast_next_day,
          };
        })
        .sort(
          (a, b) =>
            (STATUS_PRIORITY[a.stock_status] ?? 3) -
            (STATUS_PRIORITY[b.stock_status] ?? 3)
        ),
    [items, materialsById, forecastById]
  );

  const counts = useMemo(
    () => ({
      habis: items.filter((i) => i.stock_status === 'habis').length,
      menipis: items.filter((i) => i.stock_status === 'menipis').length,
    }),
    [items]
  );

  const activeFilter = STATUS_FILTER_LABEL[statusFilter] ? statusFilter : null;
  const visibleItems = activeFilter
    ? enrichedItems.filter((i) => i.stock_status === activeFilter)
    : enrichedItems;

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

  const exportableCount = buildRestockRows(items, getItemQty).length;

  async function handleExport(format) {
    if (exportingFormat) return;
    setExportingFormat(format);
    setExportError('');
    try {
      const payload = {
        items,
        getQty: getItemQty,
        summary: restockData?.summary,
      };
      if (format === 'excel') {
        await exportRestockToExcel(payload);
      } else {
        await exportRestockToPdf(payload);
      }
    } catch {
      setExportError(
        'Gagal membuat file. Periksa koneksi internet lalu coba lagi.'
      );
    } finally {
      setExportingFormat(null);
    }
  }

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

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-3">
          <div className="h-24 rounded-lg bg-surface border border-line animate-pulse" />
          <div className="h-64 rounded-lg bg-surface border border-line animate-pulse" />
        </div>
        <div className="lg:col-span-5 h-64 rounded-lg bg-surface border border-line animate-pulse" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card>
        <div className="rounded-md border border-error/30 bg-error-bg p-4 text-sm text-error flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span>Gagal memuat rekomendasi restok saat ini.</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[40px] px-3.5 py-1.5 rounded-md bg-espresso text-on-primary text-xs font-semibold cursor-pointer"
            >
              Coba Lagi
            </button>
          )}
        </div>
      </Card>
    );
  }

  // Safe state: tidak ada bahan yang perlu direstok
  if (items.length === 0) {
    return (
      <section className="rounded-lg border-2 border-success/40 bg-success-bg px-5 py-8 sm:py-10 text-center">
        <CheckCircle2
          className="w-12 h-12 text-sage mx-auto mb-3"
          aria-hidden="true"
        />
        <h2 className="text-lg font-bold text-ink">
          Semua stok aman — tidak ada bahan yang perlu direstok
        </h2>
        <p className="text-sm text-muted-foreground mt-1.5 max-w-lg mx-auto">
          {restockData?.summary ||
            'Seluruh bahan baku berada di atas batas minimum. Tidak perlu belanja untuk operasional besok.'}
        </p>
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Kolom kiri: ringkasan situasi + daftar item restok */}
      <div className="lg:col-span-7 space-y-5">
        <section
          className={`rounded-lg border p-4 sm:p-5 ${
            counts.habis > 0
              ? 'border-error/30 bg-error-bg/70'
              : 'border-warning/40 bg-warning-bg'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${
                counts.habis > 0
                  ? 'bg-error-bg text-error'
                  : 'bg-warning-bg text-mocha'
              }`}
            >
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-1.5">
              <h2 className="text-base font-semibold text-ink">
                {[
                  counts.habis > 0 && `${counts.habis} bahan habis`,
                  counts.menipis > 0 && `${counts.menipis} bahan menipis`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </h2>
              <p className="text-sm font-medium text-ink">
                Prioritas: belanja{' '}
                {counts.habis > 0 ? 'bahan yang habis terlebih dahulu, ' : ''}
                sebelum operasional besok pagi.
              </p>
              {restockData?.summary && (
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {restockData.summary}
                </p>
              )}
            </div>
          </div>
        </section>

        {restockData?.fallback_used && (
          <div className="rounded-md bg-warning-bg border border-warning/40 px-3.5 py-2.5 text-xs text-mocha flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Ringkasan dan draf pesan sedang disusun dengan template otomatis. Jumlah pesan tetap dihitung dari data stok, jadi tetap bisa dipakai.
            </span>
          </div>
        )}

        <Card>
          <div
            id="restock-section"
            className="flex flex-wrap items-start justify-between gap-2 mb-4"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-md bg-success-bg text-sage flex items-center justify-center shrink-0">
                <PackagePlus className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Daftar Item yang Perlu Direstok
                </h2>
                <p className="text-xs text-muted-foreground">
                  Sesuaikan jumlah pesan bila perlu — draf WhatsApp ikut diperbarui.
                </p>
              </div>
            </div>
          </div>

          {activeFilter && (
            <div className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
              Menampilkan status:
              <button
                type="button"
                onClick={onClearStatusFilter}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-espresso text-on-primary font-semibold cursor-pointer"
              >
                {STATUS_FILTER_LABEL[activeFilter]}
                <X className="w-3 h-3" aria-label="Hapus filter" />
              </button>
            </div>
          )}

          {visibleItems.length === 0 ? (
            <div className="rounded-md border border-dashed border-line p-5 text-center text-sm text-muted-foreground">
              Tidak ada bahan berstatus{' '}
              {STATUS_FILTER_LABEL[activeFilter]?.toLowerCase()} yang perlu direstok.
            </div>
          ) : (
            <div className="space-y-3">
              {visibleItems.map((item) => {
                const current = formatQty(item.current_stock);
                const minimum = formatQty(item.minimum_stock);
                const projection = formatQty(item.forecast_next_day);

                return (
                  <div
                    key={item.id}
                    className={`rounded-md border p-3.5 space-y-3 ${
                      item.stock_status === 'habis'
                        ? 'border-error/30 bg-error-bg/40'
                        : 'border-line'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-mono text-muted-foreground">
                          {item.id}
                        </span>
                        <h3 className="text-sm font-semibold text-ink">
                          {item.name}
                        </h3>
                      </div>
                      <StockStatusBadge status={item.stock_status} />
                    </div>

                    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      <div className="rounded-md bg-cream border border-line px-2.5 py-1.5">
                        <dt className="text-muted-foreground">Sisa / Minimum</dt>
                        <dd className="font-semibold text-ink">
                          {current !== null && minimum !== null
                            ? `${current} / ${minimum} ${item.unit}`
                            : '-'}
                        </dd>
                      </div>
                      <div className="rounded-md bg-cream border border-line px-2.5 py-1.5">
                        <dt className="text-muted-foreground">Proyeksi besok</dt>
                        <dd className="font-semibold text-ink">
                          {projection !== null ? `${projection} ${item.unit}` : '-'}
                        </dd>
                      </div>
                      <div className="col-span-2 sm:col-span-1 rounded-md bg-cream border border-line px-2.5 py-1.5">
                        <dt className="text-muted-foreground">Menu terdampak</dt>
                        <dd className="font-medium text-ink">
                          {item.affected_menus?.length
                            ? item.affected_menus.join(', ')
                            : '-'}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-line">
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {item.reason}
                      </p>
                      <div className="flex items-center gap-2 shrink-0">
                        <label
                          htmlFor={`restock-qty-${item.id}`}
                          className="text-xs font-semibold text-ink"
                        >
                          Pesan:
                        </label>
                        <input
                          id={`restock-qty-${item.id}`}
                          type="number"
                          min="0"
                          step="1"
                          value={getItemQty(item)}
                          onChange={(e) => handleQtyChange(item.id, e.target.value)}
                          className="w-20 min-h-[44px] px-2.5 py-1.5 text-sm font-semibold text-center rounded-md border border-line-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-focus"
                        />
                        <span className="text-xs font-semibold text-ink min-w-[36px]">
                          {item.unit}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Kolom kanan: draf pesan WhatsApp per supplier */}
      <div className="lg:col-span-5 lg:sticky lg:top-32">
        <Card className="space-y-3">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-md bg-success-bg text-sage flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                Draf Pesan WhatsApp
              </h2>
              <p className="text-xs text-muted-foreground">
                Dikelompokkan per supplier dan ikut berubah saat jumlah Pesan diedit. Periksa dulu sebelum dikirim.
              </p>
            </div>
          </div>

          <div className="rounded-md border border-line bg-cream p-3 space-y-2">
            <p className="text-xs font-semibold text-ink">
              Rekap belanja ({exportableCount} item)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleExport('excel')}
                disabled={!exportableCount || Boolean(exportingFormat)}
                title={
                  exportableCount
                    ? 'Unduh daftar belanja sebagai file Excel'
                    : 'Semua jumlah pesan bernilai 0'
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-line bg-surface hover:border-sage text-xs sm:text-sm font-semibold text-ink cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {exportingFormat === 'excel' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-sage" />
                ) : (
                  <FileSpreadsheet className="w-4 h-4 text-sage" />
                )}
                Unduh Excel
              </button>
              <button
                type="button"
                onClick={() => handleExport('pdf')}
                disabled={!exportableCount || Boolean(exportingFormat)}
                title={
                  exportableCount
                    ? 'Unduh daftar belanja sebagai file PDF'
                    : 'Semua jumlah pesan bernilai 0'
                }
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-espresso hover:bg-espresso-dark text-xs sm:text-sm font-semibold text-on-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {exportingFormat === 'pdf' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                Unduh PDF
              </button>
            </div>
            {exportError && (
              <p role="alert" className="text-xs text-error">
                {exportError}
              </p>
            )}
          </div>

          {computedDrafts.map((draft) => {
            const isCopied = copiedSupplierId === draft.supplier_id;
            const isEmptyDraft = !draft.message;

            return (
              <div
                key={draft.supplier_id}
                className="rounded-md border border-line bg-cream/70 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">
                    {draft.supplier_name}
                  </p>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {draft.items.filter((i) => i.qty > 0).length} barang
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-ink bg-surface border border-line rounded-md p-3 leading-relaxed">
                  {isEmptyDraft
                    ? 'Kuantitas seluruh bahan untuk supplier ini bernilai 0.'
                    : draft.message}
                </p>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    disabled={isEmptyDraft}
                    onClick={() => handleCopy(draft.supplier_id, draft.message)}
                    className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md border border-line bg-surface hover:bg-surface-warm disabled:opacity-50 text-xs sm:text-sm font-medium text-ink cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-4 h-4 text-sage" />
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
                    className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md no-underline text-xs sm:text-sm font-semibold transition-colors ${
                      isEmptyDraft
                        ? 'bg-line text-muted-foreground pointer-events-none'
                        : 'bg-sage hover:bg-sage-dark text-on-primary'
                    }`}
                  >
                    <ExternalLink className="w-4 h-4" />
                    Buka WhatsApp
                  </a>
                </div>
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}
