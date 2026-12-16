import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Search, ShoppingBag } from 'lucide-react';
import ConflictNoticeModal from '../../components/common/ConflictNoticeModal';
import StockStatusBadge from '../../components/common/StockStatusBadge';
import ForecastTrendChart from '../../components/dashboard/ForecastTrendChart';
import PosOverviewCards from '../../components/dashboard/PosOverviewCards';
import RecentPosTransactionsPanel from '../../components/dashboard/RecentPosTransactionsPanel';
import RestockDraftPanel from '../../components/dashboard/RestockDraftPanel';
import StockCoverageChart from '../../components/dashboard/StockCoverageChart';
import StockStatusDonut from '../../components/dashboard/StockStatusDonut';
import { Notice } from '../../components/gm/GmPrimitives.jsx';
import { useGmDashboardData } from '../../hooks/useGmDashboardData';
import { formatDate, formatQty } from '../../utils/dateFormat';

const jakartaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' });

const STATUS_FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'aman', label: 'Aman' },
  { key: 'menipis', label: 'Menipis' },
  { key: 'habis', label: 'Habis' },
];

export default function GMDashboardPage({ activeTab = 'ringkasan' }) {
  const navigate = useNavigate();

  const [tomorrow] = useState(() => jakartaDate.format(new Date(Date.now() + 86_400_000)));
  const [forecastDate, setForecastDate] = useState('');
  const selectedDate = forecastDate || tomorrow;
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dismissedConflictKey, setDismissedConflictKey] = useState(null);
  const [trendMaterialId, setTrendMaterialId] = useState('');

  const {
    summaryQuery,
    posSummaryQuery,
    recentSalesQuery,
    materialsQuery,
    allMaterialsQuery,
    restockQuery,
  } = useGmDashboardData({
    includePos: activeTab === 'ringkasan',
    selectedDate,
    statusFilter,
    searchQuery,
  });

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  const conflictError =
    [summaryQuery.error, materialsQuery.error, restockQuery.error].find(
      (err) => err?.httpStatus === 409
    ) || null;
  const conflictKey = conflictError
    ? `${conflictError.code}:${conflictError.message}`
    : null;
  const isConflictOpen = Boolean(conflictError && dismissedConflictKey !== conflictKey);

  const kpi = summaryQuery.data?.data?.stock || summaryQuery.data?.kpi || { aman: 0, menipis: 0, habis: 0 };
  const materials = materialsQuery.data || [];
  const allMaterials = allMaterialsQuery.data || [];
  const restockItems = restockQuery.data?.items || [];
  const forecastObj = summaryQuery.data?.forecast;
  const forecastPredictions = Array.isArray(forecastObj)
    ? forecastObj
    : Array.isArray(forecastObj?.predictions)
      ? forecastObj.predictions
      : [];
  const forecastById = new Map(
    forecastPredictions.map((f) => [f.material_id, f.forecast_next_day ?? f.predicted_usage])
  );
  const forecastTargetDate = forecastObj?.target_date || forecastPredictions[0]?.date;

  const posSummary = posSummaryQuery.data;
  const recentSales = recentSalesQuery.data?.data ?? [];
  // Older Express builds omit the count. A complete history can still supply it.
  const transactionCount = posSummary?.transaction_count ?? (
    posSummary?.date && recentSalesQuery.data?.next_cursor === null
      ? recentSales.filter(({ confirmed_at }) =>
        confirmed_at && jakartaDate.format(new Date(confirmed_at)) === posSummary.date
      ).length
      : undefined
  );

  const isRefreshing =
    summaryQuery.isFetching ||
    posSummaryQuery.isFetching ||
    recentSalesQuery.isFetching ||
    materialsQuery.isFetching ||
    restockQuery.isFetching;

  function handleRefreshAll() {
    summaryQuery.refetch();
    if (activeTab === 'ringkasan') {
      posSummaryQuery.refetch();
      recentSalesQuery.refetch();
    }
    materialsQuery.refetch();
    allMaterialsQuery.refetch();
    restockQuery.refetch();
  }

  function showTrendFor(materialId) {
    setTrendMaterialId(materialId);
    requestAnimationFrame(() => {
      document.getElementById('trend-chart')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  const criticalMaterials = allMaterials.filter((item) => {
    const status = String(item.status || '').toLowerCase();
    return status === 'habis' || status === 'menipis';
  });

  return (
    <div className="flex flex-col gap-5 text-foreground">
      {activeTab === 'ringkasan' && (
        <>
          {summaryQuery.isError && <Notice notice={{ type: 'error', message: 'Proyeksi dan ringkasan stok gagal dimuat.' }} />}
          {posSummaryQuery.isError && <Notice notice={{ type: 'error', message: 'Ringkasan pendapatan dan saldo kas gagal dimuat.' }} />}
          {/* Row 1: KPI Keuangan POS (Total Pendapatan, QRIS/Tunai, Transaksi, Saldo Kas) + Status Stok */}
          <PosOverviewCards
            posSummary={{ ...posSummary, transaction_count: transactionCount }}
            stockKpi={kpi}
            restockCount={restockItems.length}
            isLoading={summaryQuery.isLoading || posSummaryQuery.isLoading}
            onOpenCash={() => navigate('/cash')}
            onOpenRestock={() => navigate('/gm/restock')}
            onOpenStock={() => navigate('/gm/stok')}
          />

          {/* Row 2: Grafik Tren Proyeksi (8 col) + Komposisi Status Stok (4 col) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
            <div className="lg:col-span-8">
              <ForecastTrendChart
                forecast={summaryQuery.data?.forecast}
                materials={allMaterials}
                selectedDate={selectedDate}
                selectedMaterialId={trendMaterialId}
                onSelectMaterial={setTrendMaterialId}
                isLoading={summaryQuery.isLoading}
              />
            </div>
            <div className="lg:col-span-4">
              <StockStatusDonut
                kpi={kpi}
                activeStatus={statusFilter}
                onSelectStatus={(status) => {
                  setStatusFilter(status);
                  if (status !== 'all') navigate('/gm/stok');
                }}
                isLoading={summaryQuery.isLoading}
              />
            </div>
          </div>

          {/* Row 3: Transaksi POS Terbaru (QRIS vs Tunai) + Prioritas Restock */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
            <div className="lg:col-span-7">
              <RecentPosTransactionsPanel
                sales={recentSales}
                salesQr={posSummary?.sales_qr ?? 0}
                salesCash={posSummary?.sales_cash ?? 0}
                isLoading={recentSalesQuery.isLoading}
                isError={recentSalesQuery.isError}
              />
            </div>

            <section className="lg:col-span-5 rounded-[16px] border border-border bg-card p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Prioritas Restock
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Bahan habis atau menipis yang perlu segera dipesan
                  </p>
                </div>
                <span className="flex size-8 items-center justify-center rounded-[10px] bg-brand-soft text-brand">
                  <ShoppingBag className="size-4" aria-hidden="true" />
                </span>
              </div>

              {allMaterialsQuery.isLoading ? (
                <div className="space-y-2.5">
                  {[1, 2, 3].map((idx) => (
                    <div key={idx} className="h-12 rounded-[10px] bg-muted animate-pulse" />
                  ))}
                </div>
              ) : criticalMaterials.length === 0 ? (
                <div className="rounded-[10px] border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Semua stok bahan baku dalam kondisi aman.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {criticalMaterials.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          Sisa {formatQty(item.current_stock)} {item.unit} · min{' '}
                          {formatQty(item.minimum_stock)} {item.unit}
                        </p>
                      </div>
                      <StockStatusBadge
                        currentStock={item.current_stock}
                        minimumStock={item.minimum_stock}
                        status={item.status}
                      />
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => navigate('/gm/restock')}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 cursor-pointer"
              >
                <span>Buka Draf Restock &amp; WhatsApp</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </section>
          </div>
        </>
      )}

      {activeTab === 'restock' && (
        <RestockDraftPanel
          restockData={restockQuery.data}
          materials={allMaterials}
          forecast={summaryQuery.data?.forecast}
          isLoading={restockQuery.isLoading}
          isError={restockQuery.isError}
          onRetry={() => restockQuery.refetch()}
        />
      )}

      {activeTab === 'stok' && (
        <>
          <section className="rounded-[16px] border border-border bg-card p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-sm">
                <Search
                  className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama bahan atau kategori..."
                  aria-label="Cari bahan baku"
                  className="w-full min-h-11 pl-10 pr-3.5 py-2 text-sm rounded-[10px] border border-input bg-background text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>

              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
                <label htmlFor="filter-date" className="text-xs font-medium text-foreground whitespace-nowrap">
                  Tanggal proyeksi
                </label>
                <input
                  id="filter-date"
                  type="date"
                  value={selectedDate}
                  max={tomorrow}
                  onChange={(event) => {
                    if (event.target.validity.valid) setForecastDate(event.target.value);
                  }}
                  aria-label="Tanggal proyeksi"
                  className="min-h-11 px-3 py-1.5 text-sm rounded-[10px] border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {STATUS_FILTERS.map((filter) => {
                  const active = statusFilter === filter.key;
                  return (
                    <button
                      key={filter.key}
                      type="button"
                      onClick={() => setStatusFilter(filter.key)}
                      aria-pressed={active}
                      className={`min-h-10 px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-foreground border-border hover:bg-muted'
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                Stok terkini
              </p>
            </div>
          </section>

          <section className="rounded-[16px] border border-border bg-card p-4 sm:p-5 space-y-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Stok &amp; Proyeksi Bahan Baku
              </h2>
              <p className="text-xs text-muted-foreground">
                Menampilkan {materials.length} bahan sesuai filter · klik nama bahan untuk melihat trennya
                {forecastTargetDate && <> · proyeksi untuk {formatDate(forecastTargetDate)}</>}
              </p>
            </div>

            {materialsQuery.isError && <Notice notice={{ type: 'error', message: 'Daftar stok gagal dimuat.' }} />}
            {materialsQuery.isLoading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="h-14 rounded-[10px] bg-muted animate-pulse" />
                ))}
              </div>
            ) : materials.length === 0 ? (
              <div className="rounded-[10px] border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Tidak ada bahan baku yang cocok dengan pencarian atau filter status.
              </div>
            ) : (
              <>
                <div className="space-y-2.5 md:hidden">
                  {materials.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[10px] border border-border bg-background p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] font-mono text-muted-foreground">
                            {item.id} • {item.category}
                          </span>
                          <h3 className="text-sm font-semibold text-foreground truncate">
                            <button
                              type="button"
                              onClick={() => showTrendFor(item.id)}
                              className="text-left hover:underline underline-offset-2 cursor-pointer"
                            >
                              {item.name}
                            </button>
                          </h3>
                        </div>
                        <StockStatusBadge
                          currentStock={item.current_stock}
                          minimumStock={item.minimum_stock}
                          status={item.status}
                        />
                      </div>
                      <dl className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-border">
                        <div>
                          <dt className="text-muted-foreground">Sisa</dt>
                          <dd className="font-semibold text-foreground tabular-nums">
                            {formatQty(item.current_stock)} {item.unit}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Minimum</dt>
                          <dd className="text-foreground tabular-nums">
                            {formatQty(item.minimum_stock)} {item.unit}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Proyeksi besok</dt>
                          <dd className="text-foreground tabular-nums">
                            {forecastById.has(item.id)
                              ? `${formatQty(forecastById.get(item.id))} ${item.unit}`
                              : '-'}
                          </dd>
                        </div>
                      </dl>
                      {item.supplier_name && (
                        <p className="text-[11px] text-muted-foreground">
                          Supplier: {item.supplier_name}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <th className="py-2.5 pr-4">Kode</th>
                        <th className="py-2.5 pr-4">Nama Bahan</th>
                        <th className="py-2.5 pr-4">Kategori</th>
                        <th className="py-2.5 pr-4">Sisa Stok</th>
                        <th className="py-2.5 pr-4">Minimum</th>
                        <th className="py-2.5 pr-4">Proyeksi Besok</th>
                        <th className="py-2.5 pr-4">Supplier</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-sm">
                      {materials.map((item) => (
                        <tr key={item.id} className="hover:bg-muted/50">
                          <td className="py-3 pr-4 font-mono text-xs text-muted-foreground">
                            {item.id}
                          </td>
                          <td className="py-3 pr-4 font-medium text-foreground">
                            <button
                              type="button"
                              onClick={() => showTrendFor(item.id)}
                              title="Lihat tren pemakaian"
                              className="text-left hover:underline underline-offset-2 cursor-pointer"
                            >
                              {item.name}
                            </button>
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground">
                            {item.category}
                          </td>
                          <td className="py-3 pr-4 font-semibold text-foreground whitespace-nowrap tabular-nums">
                            {formatQty(item.current_stock)} {item.unit}
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground whitespace-nowrap tabular-nums">
                            {formatQty(item.minimum_stock)} {item.unit}
                          </td>
                          <td className="py-3 pr-4 text-foreground whitespace-nowrap tabular-nums">
                            {forecastById.has(item.id)
                              ? `${formatQty(forecastById.get(item.id))} ${item.unit}`
                              : '-'}
                          </td>
                          <td className="py-3 pr-4 text-xs text-muted-foreground">
                            {item.supplier_name || '-'}
                          </td>
                          <td className="py-3">
                            <StockStatusBadge
                              currentStock={item.current_stock}
                              minimumStock={item.minimum_stock}
                              status={item.status}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            <div className="xl:col-span-5">
              <StockCoverageChart
                materials={allMaterials}
                selectedMaterialId={trendMaterialId}
                onSelectMaterial={showTrendFor}
                isLoading={allMaterialsQuery.isLoading}
              />
            </div>
            <div className="xl:col-span-7">
              <ForecastTrendChart
                forecast={summaryQuery.data?.forecast}
                materials={allMaterials}
                selectedDate={selectedDate}
                selectedMaterialId={trendMaterialId}
                onSelectMaterial={setTrendMaterialId}
                isLoading={summaryQuery.isLoading}
              />
            </div>
          </div>
        </>
      )}

      <ConflictNoticeModal
        isOpen={isConflictOpen}
        message={conflictError?.message}
        isReloading={isRefreshing}
        onClose={() => setDismissedConflictKey(conflictKey)}
        onReload={() => {
          handleRefreshAll();
          setDismissedConflictKey(conflictKey);
        }}
      />
    </div>
  );
}
