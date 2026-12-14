import { useMemo } from 'react';
import { BarCompare, ChartCard } from '@/components/ui/revenue-charts-kpi';
import { getStockStatus } from '@/utils/stockStatus';
import { formatQty } from '@/utils/dateFormat';

const STATUS_COLOR = {
  aman: 'var(--status-success)',
  menipis: 'var(--status-warning)',
  habis: 'var(--status-error)',
};
const STATUS_LABEL = { aman: 'Aman', menipis: 'Menipis', habis: 'Habis' };

const truncate = (text, max = 12) =>
  String(text).length > max ? `${String(text).slice(0, max - 1)}…` : String(text);

/**
 * Sisa stok tiap bahan sebagai % dari batas minimum — satu satuan (%) untuk semua bahan,
 * sehingga liter, gram, dan pcs bisa dibandingkan pada satu sumbu.
 */
export default function StockCoverageChart({
  materials = [],
  selectedMaterialId,
  onSelectMaterial,
  isLoading = false,
}) {
  const rows = useMemo(
    () =>
      materials
        .filter((m) => Number(m.minimum_stock) > 0)
        .map((m) => {
          const status = m.status || getStockStatus(m.current_stock, m.minimum_stock);
          return {
            id: m.id,
            name: m.name,
            coverage: Math.round((Number(m.current_stock || 0) / Number(m.minimum_stock)) * 100),
            status,
          };
        })
        .sort((a, b) => a.coverage - b.coverage),
    [materials]
  );

  const activeName = rows.find((r) => r.id === selectedMaterialId)?.name;
  const below = rows.filter((r) => r.coverage <= 100).length;

  return (
    <ChartCard
      title="Kecukupan Stok"
      subtitle="Sisa stok dibanding batas minimum. Di bawah garis 100% berarti perlu restok — klik batang untuk melihat trennya."
    >
      {isLoading ? (
        <div className="h-56 rounded-md bg-surface-warm animate-pulse" />
      ) : !rows.length ? (
        <div className="h-40 rounded-md border border-dashed border-line flex items-center justify-center text-sm text-muted-foreground">
          Belum ada data bahan untuk ditampilkan.
        </div>
      ) : (
        <>
          <BarCompare
            data={rows}
            xKey="name"
            xLabel="Bahan"
            series={[{ key: 'coverage', label: '% dari batas minimum' }]}
            format={(v) => `${formatQty(v)}%`}
            xFormat={(v) => truncate(v)}
            height={240}
            referenceY={100}
            referenceLabel="Batas minimum"
            getBarColor={(row) => STATUS_COLOR[row.status] ?? 'var(--chart-1)'}
            activeX={activeName}
            onBarClick={(row) => row && onSelectMaterial?.(row.id)}
            description={`Sisa stok sebagai persen dari batas minimum. ${below} dari ${rows.length} bahan di bawah batas.`}
          />
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground" aria-hidden>
            {Object.entries(STATUS_LABEL).map(([key, label]) => (
              <li key={key} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: STATUS_COLOR[key] }} />
                {label}
              </li>
            ))}
            <li className="flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-ink" />
              Batas minimum (100%)
            </li>
          </ul>
        </>
      )}
    </ChartCard>
  );
}
