import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { ChartCard, DonutBreakdown } from '@/components/ui/revenue-charts-kpi';

const SLICES = [
  { key: 'aman', label: 'Aman', color: 'var(--status-success)', icon: CheckCircle2 },
  { key: 'menipis', label: 'Menipis', color: 'var(--status-warning)', icon: AlertCircle },
  { key: 'habis', label: 'Habis', color: 'var(--status-error)', icon: XCircle },
];

/** Komposisi status stok; klik irisan/baris = filter yang sama dengan kartu KPI. */
export default function StockStatusDonut({
  kpi = { aman: 0, menipis: 0, habis: 0 },
  activeStatus = 'all',
  onSelectStatus,
  isLoading = false,
  className,
}) {
  const data = SLICES.map((s) => ({ ...s, value: kpi?.[s.key] ?? 0 }));
  const activeLabel = SLICES.find((s) => s.key === activeStatus)?.label;
  const total = data.reduce((n, d) => n + d.value, 0);
  const attention = (kpi?.menipis ?? 0) + (kpi?.habis ?? 0);

  return (
    <ChartCard
      title="Komposisi Status Stok"
      subtitle={
        total
          ? `${attention} dari ${total} bahan perlu perhatian · klik untuk memfilter`
          : 'Belum ada data bahan'
      }
      className={className}
    >
      {isLoading ? (
        <div className="h-44 rounded-md bg-surface-warm animate-pulse" />
      ) : (
        <DonutBreakdown
          data={data}
          size={156}
          centerLabel="Total bahan"
          format={(v) => String(v)}
          description={`Komposisi status stok: ${data
            .map((d) => `${d.label} ${d.value}`)
            .join(', ')}`}
          activeLabel={activeLabel}
          onSelect={(label) => {
            const key = SLICES.find((s) => s.label === label)?.key;
            if (key) onSelectStatus?.(activeStatus === key ? 'all' : key);
          }}
        />
      )}
    </ChartCard>
  );
}
