import { Banknote, PackageCheck, ReceiptText, Wallet } from 'lucide-react';
import { currency } from '../gm/gmUtils';

export default function PosOverviewCards({
  posSummary = {},
  stockKpi = { aman: 0, menipis: 0, habis: 0 },
  restockCount = 0,
  isLoading = false,
  onOpenCash,
  onOpenRestock,
  onOpenStock,
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-32 rounded-[16px] border border-border bg-card animate-pulse"
          />
        ))}
      </div>
    );
  }

  const salesToday = Number(posSummary.sales_today ?? posSummary.salesToday ?? 0);
  const salesQr = Number(posSummary.sales_qr ?? 0);
  const salesCash = Number(posSummary.sales_cash ?? posSummary.cash_sales ?? 0);
  const txCount = posSummary.transaction_count ?? posSummary.transactionCount;
  const avgOrder = txCount > 0 ? Math.round(salesToday / txCount) : 0;
  const cashBalance = Number(posSummary.cash_balance ?? posSummary.cashBalance ?? 0);
  const cashWithdrawnToday = Number(posSummary.cash_withdrawn_today ?? 0);

  const aman = stockKpi?.aman ?? 0;
  const menipis = stockKpi?.menipis ?? 0;
  const habis = stockKpi?.habis ?? 0;
  const totalMaterials = aman + menipis + habis;

  const totalByMethod = Math.max(1, salesQr + salesCash);
  const qrPct = Math.round((salesQr / totalByMethod) * 100);
  const cashPct = Math.round((salesCash / totalByMethod) * 100);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. Penjualan Hari Ini + Breakdown QRIS vs Tunai */}
      <section className="rounded-[16px] border border-border bg-card p-4 sm:p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Pendapatan POS Hari Ini
            </span>
            <span className="flex size-8 items-center justify-center rounded-[10px] bg-brand-soft text-brand">
              <Banknote className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {posSummary.sales_today == null ? '—' : currency(salesToday)}
          </p>
        </div>
        <div className="mt-3 space-y-1.5">
          <div
            aria-label={`QRIS ${qrPct}%, Tunai ${cashPct}%`}
            className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <span className="bg-brand" style={{ width: `${qrPct}%` }} />
            <span className="bg-primary" style={{ width: `${cashPct}%` }} />
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1">
              <i className="size-2 rounded-full bg-brand" />
              QRIS {posSummary.sales_qr == null ? '—' : currency(salesQr)}
            </span>
            <span className="inline-flex items-center gap-1">
              <i className="size-2 rounded-full bg-primary" />
              Tunai {posSummary.sales_cash == null ? '—' : currency(salesCash)}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Total Transaksi */}
      <section className="rounded-[16px] border border-border bg-card p-4 sm:p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Total Transaksi POS
            </span>
            <span className="flex size-8 items-center justify-center rounded-[10px] bg-muted text-foreground">
              <ReceiptText className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {txCount?.toLocaleString('id-ID') ?? '—'}
          </p>
        </div>
        <p className="mt-3 text-xs text-muted-foreground tabular-nums">
          {txCount != null && <>Rata-rata {currency(avgOrder)} / transaksi</>}
        </p>
      </section>

      {/* 3. Saldo Kas di Laci */}
      <button
        type="button"
        onClick={onOpenCash}
        className="text-left rounded-[16px] border border-border bg-card p-4 sm:p-5 flex flex-col justify-between transition-colors hover:border-brand/50 cursor-pointer"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Saldo Kas di Laci
            </span>
            <span className="flex size-8 items-center justify-center rounded-[10px] bg-muted text-foreground">
              <Wallet className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {posSummary.cash_balance == null ? '—' : currency(cashBalance)}
          </p>
        </div>
        <p className="mt-3 text-xs text-muted-foreground tabular-nums">
          Ditarik hari ini: <strong className="text-foreground">{posSummary.cash_withdrawn_today == null ? '—' : currency(cashWithdrawnToday)}</strong> · Kelola kas →
        </p>
      </button>

      {/* 4. Status Stok & Restock */}
      <button
        type="button"
        onClick={restockCount > 0 ? onOpenRestock : onOpenStock}
        className="text-left rounded-[16px] border border-border bg-card p-4 sm:p-5 flex flex-col justify-between transition-colors hover:border-brand/50 cursor-pointer"
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Status Stok Bahan
            </span>
            <span
              className={`flex size-8 items-center justify-center rounded-[10px] ${
                habis > 0
                  ? 'bg-habis-soft text-habis'
                  : menipis > 0
                    ? 'bg-menipis-soft text-menipis'
                    : 'bg-aman-soft text-aman'
              }`}
            >
              <PackageCheck className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {habis + menipis}{' '}
            <span className="text-sm font-normal text-muted-foreground">
              / {totalMaterials} perlu pesan
            </span>
          </p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium tabular-nums">
          <span className="rounded-full bg-habis-soft px-2 py-0.5 text-habis">
            Habis {habis}
          </span>
          <span className="rounded-full bg-menipis-soft px-2 py-0.5 text-menipis">
            Menipis {menipis}
          </span>
          <span className="rounded-full bg-aman-soft px-2 py-0.5 text-aman">
            Aman {aman}
          </span>
        </div>
      </button>
    </div>
  );
}
