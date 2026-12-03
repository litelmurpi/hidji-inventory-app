import { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, TrendingUp } from 'lucide-react';

function formatShortDate(dateStr = '') {
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

export default function ForecastTrendChart({
  forecast,
  selectedDate,
  onDateChange,
  isLoading = false,
}) {
  const predictions = useMemo(
    () => forecast?.predictions || [],
    [forecast]
  );

  const [selectedMaterialId, setSelectedMaterialId] = useState('');

  const activePrediction = useMemo(() => {
    if (!predictions.length) return null;
    return (
      predictions.find((p) => p.material_id === selectedMaterialId) ||
      predictions[0]
    );
  }, [predictions, selectedMaterialId]);

  const chartData = useMemo(() => {
    if (!activePrediction) return [];
    const historyPoints = (activePrediction.history || []).map((entry) => ({
      dateLabel: formatShortDate(entry.date),
      rawDate: entry.date,
      actual: Number(entry.used_qty ?? 0),
      forecast: null,
      baseline: activePrediction.baseline_ma7 ?? null,
    }));

    const targetDate = forecast?.target_date || selectedDate || 'Besok';
    historyPoints.push({
      dateLabel: `${formatShortDate(targetDate)}*`,
      rawDate: targetDate,
      actual: null,
      forecast: Number(activePrediction.forecast_next_day ?? 0),
      baseline: activePrediction.baseline_ma7 ?? null,
    });

    return historyPoints;
  }, [activePrediction, forecast?.target_date, selectedDate]);

  return (
    <section className="bg-white border border-[#E7E2DC] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#4A1C12]/10 text-[#4A1C12] flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#291D1A]">
              Tren Konsumsi &amp; Proyeksi Besok
            </h2>
            <p className="text-xs text-[#6E625E]">
              Model: {forecast?.model_version || 'ridge-regression'} • Target{' '}
              {forecast?.target_date || selectedDate}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {predictions.length > 0 && (
            <select
              aria-label="Pilih bahan untuk grafik proyeksi"
              value={activePrediction?.material_id || ''}
              onChange={(e) => setSelectedMaterialId(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 text-xs sm:text-sm rounded-xl border border-[#E7E2DC] bg-[#FAF8F5] text-[#291D1A] focus:outline-none focus:ring-2 focus:ring-[#4A7C59]"
            >
              {predictions.map((item) => (
                <option key={item.material_id} value={item.material_id}>
                  {item.name || item.material_id} ({item.unit})
                </option>
              ))}
            </select>
          )}

          {onDateChange && (
            <label className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E7E2DC] bg-[#FAF8F5] text-xs sm:text-sm text-[#291D1A]">
              <Calendar className="w-3.5 h-3.5 text-[#6E625E]" aria-hidden="true" />
              <input
                type="date"
                aria-label="Filter tanggal proyeksi"
                value={selectedDate || ''}
                onChange={(e) => onDateChange(e.target.value)}
                className="bg-transparent text-xs sm:text-sm focus:outline-none"
              />
            </label>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="h-60 rounded-xl bg-[#FAF8F5] animate-pulse" />
      ) : !chartData.length ? (
        <div className="h-52 rounded-xl border border-dashed border-[#E7E2DC] flex items-center justify-center text-sm text-[#6E625E] px-4 text-center">
          Data proyeksi pemakaian belum tersedia untuk tanggal yang dipilih.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            <div className="rounded-xl bg-[#FAF8F5] border border-[#E7E2DC] px-3 py-2">
              <p className="text-[11px] text-[#6E625E]">Proyeksi Besok</p>
              <p className="text-sm sm:text-base font-bold text-[#4A1C12]">
                {activePrediction?.forecast_next_day} {activePrediction?.unit}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF8F5] border border-[#E7E2DC] px-3 py-2">
              <p className="text-[11px] text-[#6E625E]">Rata-rata 7 Hari (MA7)</p>
              <p className="text-sm sm:text-base font-bold text-[#4A7C59]">
                {activePrediction?.baseline_ma7 ?? '-'} {activePrediction?.unit}
              </p>
            </div>
          </div>

          <div className="w-full h-60 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E2DC" />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fontSize: 11, fill: '#6E625E' }}
                  axisLine={{ stroke: '#E7E2DC' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6E625E' }}
                  axisLine={{ stroke: '#E7E2DC' }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E7E2DC',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#291D1A',
                  }}
                  formatter={(value, name) => {
                    const unit = activePrediction?.unit || '';
                    if (name === 'actual') return [`${value} ${unit}`, 'Pemakaian Aktual'];
                    if (name === 'forecast') return [`${value} ${unit}`, 'Proyeksi Besok'];
                    return [`${value} ${unit}`, 'Baseline MA7'];
                  }}
                />
                <Bar
                  dataKey="actual"
                  fill="#4A1C12"
                  radius={[6, 6, 0, 0]}
                  barSize={26}
                />
                <Bar
                  dataKey="forecast"
                  fill="#4A7C59"
                  radius={[6, 6, 0, 0]}
                  barSize={26}
                />
                <Line
                  type="monotone"
                  dataKey="baseline"
                  stroke="#6E625E"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-[#6E625E] mt-2">
            *Batang hijau menunjukkan proyeksi kebutuhan bahan untuk tanggal target.
          </p>
        </>
      )}
    </section>
  );
}
