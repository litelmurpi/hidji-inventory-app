import { AlertCircle, CheckCircle2, ShoppingBasket, XCircle } from 'lucide-react';
import { KpiCard } from '@/components/ui/revenue-charts-kpi';

const STATUS_CARDS = [
  { key: 'aman', label: 'Aman', hint: 'Di atas batas minimum', icon: CheckCircle2, tone: 'success' },
  { key: 'menipis', label: 'Menipis', hint: 'Perlu dibeli segera', icon: AlertCircle, tone: 'warning' },
  { key: 'habis', label: 'Habis', hint: 'Stok kosong', icon: XCircle, tone: 'error' },
];

/**
 * Blok 1 tab Ringkasan: kartu status stok (bisa diklik sebagai filter)
 * + jumlah item yang perlu dibeli.
 */
export default function KpiSummaryCards({
  kpi = { aman: 0, menipis: 0, habis: 0 },
  restockCount = 0,
  supplierCount = 0,
  isLoading = false,
  activeStatus = 'all',
  onSelectStatus,
  onOpenRestock,
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="h-28 rounded-lg bg-surface ring-1 ring-line animate-pulse" />
        ))}
      </div>
    );
  }

  const total = (kpi.aman ?? 0) + (kpi.menipis ?? 0) + (kpi.habis ?? 0);

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
      {STATUS_CARDS.map((card) => {
        const isActive = activeStatus === card.key;
        const count = kpi?.[card.key] ?? 0;
        return (
          <KpiCard
            key={card.key}
            label={card.label}
            value={count}
            icon={card.icon}
            tone={card.tone}
            hint={`${card.hint} · ${count} dari ${total} bahan`}
            active={isActive}
            onClick={() => onSelectStatus?.(isActive ? 'all' : card.key)}
            aria-label={`${card.label}: ${count} bahan. Klik untuk ${isActive ? 'hapus filter' : 'memfilter'}.`}
          />
        );
      })}
      <KpiCard
        label="Perlu Dibeli"
        value={restockCount}
        icon={ShoppingBasket}
        tone="neutral"
        hint={
          restockCount
            ? `${restockCount} item dari ${supplierCount} supplier`
            : 'Tidak ada belanja untuk besok'
        }
        onClick={onOpenRestock}
        aria-label={`Perlu dibeli: ${restockCount} item. Klik untuk melihat daftar restok.`}
      />
    </div>
  );
}
