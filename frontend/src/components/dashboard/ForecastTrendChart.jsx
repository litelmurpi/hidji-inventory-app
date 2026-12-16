import { useMemo } from 'react';
import { CalendarClock, Gauge, TrendingUp } from 'lucide-react';
import { AreaTrend, ChartCard, KpiCard } from '@/components/ui/revenue-charts-kpi';
import { formatDate, formatDateShort, formatQty } from '@/utils/dateFormat';

/**
 * Blok 3 tab Stok & Proyeksi: tren pemakaian harian + proyeksi besok untuk satu bahan.
 * Pilihan bahan dikendalikan dari luar (bisa dipilih lewat dropdown atau klik batang Kecukupan Stok).
 */
export default function ForecastTrendChart({
  forecast,
  materials = [],
  selectedDate,
  selectedMaterialId,
  onSelectMaterial,
  isLoading = false,
}) {
  const predictions = useMemo(() => forecast?.predictions || [], [forecast]);
  // Bahan dipilih (mis. dari grafik Kecukupan Stok) tapi belum punya data proyeksi
  const isMissingForecast =
    Boolean(selectedMaterialId) && !predictions.some((p) => p.material_id === selectedMaterialId);
  const active = isMissingForecast
    ? null
    : predictions.find((p) => p.material_id === selectedMaterialId) || predictions[0] || null;
  const material = materials.find((m) => m.id === (active?.material_id ?? selectedMaterialId));
  const targetDate = forecast?.target_date || selectedDate;
  const unit = active?.unit || material?.unit || '';

  const chartData = useMemo(() => {
    if (!active) return [];
    const history = active.history || [];
    const points = history.map((h, i) => ({
      date: h.date,
      actual: Number(h.used_qty ?? 0),
      // titik terakhir aktual ikut di seri proyeksi agar garis tersambung
      forecast: i === history.length - 1 ? Number(h.used_qty ?? 0) : null,
    }));
    points.push({ date: targetDate, actual: null, forecast: Number(active.forecast_next_day ?? 0) });
    return points;
  }, [active, targetDate]);

  const forecastValue = Number(active?.forecast_next_day ?? 0);
  const average = active?.baseline_ma7 !== undefined ? Number(active.baseline_ma7) : null;
  const currentStock = material ? Number(material.current_stock ?? 0) : null;
  const daysOfCover =
    currentStock !== null && forecastValue > 0 ? currentStock / forecastValue : null;
  const coverTone =
    daysOfCover === null ? 'neutral' : daysOfCover < 1 ? 'error' : daysOfCover < 2 ? 'warning' : 'success';

  const xFormat = (date) => date === targetDate ? formatDateShort(date) + ' (proyeksi)' : formatDateShort(date);
  const valueFormat = (v) => `${formatQty(v)} ${unit}`.trim();

  return (
    <ChartCard
      id="trend-chart"
      className="scroll-mt-32"
      title="Tren Pemakaian dan Proyeksi"
      subtitle={`Pemakaian harian terakhir dan perkiraan kebutuhan untuk ${formatDate(targetDate)}`}
      actions={
        predictions.length > 0 && (
          <select
            aria-label="Pilih bahan untuk grafik tren"
            value={active?.material_id || ''}
            onChange={(e) => onSelectMaterial?.(e.target.value)}
            className="w-full sm:w-auto min-h-[44px] px-3 py-1.5 text-sm rounded-md border border-line-strong bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-focus"
          >
            {isMissingForecast && (
              <option value="" disabled>
                {material?.name || selectedMaterialId} (belum ada proyeksi)
              </option>
            )}
            {predictions.map((p) => (
              <option key={p.material_id} value={p.material_id}>
                {p.name || p.material_id} ({p.unit})
              </option>
            ))}
          </select>
        )
      }
    >
      {isLoading ? (
        <div className="h-72 rounded-md bg-surface-warm animate-pulse" />
      ) : !active ? (
        <div className="h-52 rounded-md border border-dashed border-line flex items-center justify-center text-sm text-muted-foreground px-4 text-center">
          {isMissingForecast
            ? `Belum ada data proyeksi pemakaian untuk ${material?.name || selectedMaterialId}. Pilih bahan lain dari daftar.`
            : 'Data proyeksi pemakaian belum tersedia untuk tanggal yang dipilih.'}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <KpiCard
              label="Proyeksi Pemakaian"
              value={valueFormat(forecastValue)}
              icon={TrendingUp}
              delta={average ? forecastValue / average - 1 : undefined}
              good="down"
              period="vs rata-rata 7 hari"
            />
            <KpiCard
              label="Rata-rata 7 hari"
              value={average !== null ? valueFormat(average) : '-'}
              icon={Gauge}
              trend={(active.history || []).map((h) => Number(h.used_qty ?? 0))}
              hint="Pemakaian harian"
            />
            <KpiCard
              className="col-span-2 sm:col-span-1"
              label="Perkiraan cukup"
              value={
                currentStock === 0
                  ? 'Habis'
                  : daysOfCover !== null
                    ? `${formatQty(daysOfCover.toFixed(1))} hari`
                    : '-'
              }
              icon={CalendarClock}
              tone={coverTone}
              hint={
                currentStock !== null
                  ? `Sisa ${valueFormat(currentStock)} ÷ proyeksi besok`
                  : 'Data sisa stok belum tersedia'
              }
            />
          </div>

          <AreaTrend
            data={chartData}
            xKey="date"
            xLabel="Tanggal"
            xFormat={xFormat}
            format={(v) => formatQty(v)}
            height={240}
            series={[
              { key: 'actual', label: `Pemakaian aktual (${unit})`, slot: 1 },
              { key: 'forecast', label: `Proyeksi besok (${unit})`, slot: 2 },
            ]}
            dashedKeys={['forecast']}
            description={`Pemakaian harian ${active.name} dan proyeksi ${valueFormat(
              forecastValue
            )} untuk ${formatDate(targetDate)}`}
          />
        </>
      )}
    </ChartCard>
  );
}
