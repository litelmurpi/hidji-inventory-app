import { Banknote, QrCode, Receipt } from 'lucide-react';
import { currency } from '../gm/gmUtils';
import { formatTime } from '../../utils/dateFormat';

export default function RecentPosTransactionsPanel({
  sales = [],
  salesQr = 0,
  salesCash = 0,
  isLoading = false,
  isError = false,
}) {
  const totalSplit = Math.max(1, Number(salesQr) + Number(salesCash));
  const qrPercent = Math.round((Number(salesQr) / totalSplit) * 100);
  const cashPercent = Math.round((Number(salesCash) / totalSplit) * 100);

  return (
    <section className="rounded-[16px] border border-border bg-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Transaksi POS Terbaru
          </h2>
          <p className="text-xs text-muted-foreground">
            Rincian pembayaran QRIS vs Tunai dari kasir
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium tabular-nums">
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-brand">
            <QrCode className="size-3.5" aria-hidden="true" />
            QRIS {qrPercent}%
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-foreground">
            <Banknote className="size-3.5" aria-hidden="true" />
            Tunai {cashPercent}%
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="h-14 rounded-[10px] bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError && sales.length === 0 ? (
        <p role="alert" className="py-4 text-sm text-habis">Transaksi POS gagal dimuat.</p>
      ) : sales.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          <Receipt className="mx-auto mb-2 size-5 opacity-60" aria-hidden="true" />
          Belum ada transaksi POS berhasil.
        </div>
      ) : (
        <div className="divide-y divide-border">
          {sales.slice(0, 6).map((sale) => {
            const isQris = ['qr', 'qris'].includes(sale.payment_method);
            const itemsList = Array.isArray(sale.items) ? sale.items : [];
            const itemsSummary = itemsList.length
              ? itemsList
                  .map((item) => `${item.menu_name || item.name || item.menu_id || 'Menu'} ×${item.qty ?? item.quantity ?? 1}`)
                  .join(', ')
              : 'Pesanan POS';

            return (
              <div
                key={sale.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-muted-foreground">
                      {String(sale.id || '').slice(0, 12)}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      · {formatTime(sale.confirmed_at || sale.sold_at || sale.created_at)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-sm font-medium text-foreground">
                    {itemsSummary}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      isQris
                        ? 'bg-brand-soft text-brand'
                        : 'bg-muted text-foreground'
                    }`}
                  >
                    {isQris ? (
                      <QrCode className="size-3" aria-hidden="true" />
                    ) : (
                      <Banknote className="size-3" aria-hidden="true" />
                    )}
                    {isQris ? 'QRIS' : 'Tunai'}
                  </span>
                  <span className="text-sm font-semibold text-foreground tabular-nums min-w-[84px] text-right">
                    {currency(sale.total ?? sale.amount ?? sale.total_amount)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
