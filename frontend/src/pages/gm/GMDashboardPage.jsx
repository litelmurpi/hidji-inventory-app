import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  Calendar,
  Clock,
  LayoutDashboard,
  LineChart,
  LogOut,
  RefreshCw,
  Search,
  UserCheck,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import hidjiLogo from '../../assets/logo hidji.jpeg';
import ConflictNoticeModal from '../../components/common/ConflictNoticeModal';
import StockStatusBadge from '../../components/common/StockStatusBadge';
import AssistantChatPanel from '../../components/dashboard/AssistantChatPanel';
import BaristaApprovalPanel from '../../components/dashboard/BaristaApprovalPanel';
import ForecastTrendChart from '../../components/dashboard/ForecastTrendChart';
import KpiSummaryCards from '../../components/dashboard/KpiSummaryCards';
import RestockDraftPanel from '../../components/dashboard/RestockDraftPanel';
import StockCoverageChart from '../../components/dashboard/StockCoverageChart';
import StockStatusDonut from '../../components/dashboard/StockStatusDonut';
import { useGmDashboardData } from '../../hooks/useGmDashboardData';
import { useOfflineSync } from '../../hooks/useOfflineSync';
import { useAuthStore } from '../../store/authStore';
import { formatDate, formatQty, formatTime } from '../../utils/dateFormat';

const STATUS_FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'aman', label: 'Aman' },
  { key: 'menipis', label: 'Menipis' },
  { key: 'habis', label: 'Habis' },
];

const TABS = [
  { key: 'ringkasan', label: 'Ringkasan & Restok', path: '/gm', icon: LayoutDashboard },
  { key: 'stok', label: 'Stok & Proyeksi', path: '/gm/stok', icon: LineChart },
  { key: 'approvals', label: 'Persetujuan Akun', path: '/gm/approvals', icon: UserCheck },
];

function formatLastUpdated(timestamp) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  const isToday = date.toDateString() === new Date().toDateString();
  return `${isToday ? 'hari ini' : formatDate(date)} ${formatTime(date)}`;
}

export default function GMDashboardPage({
  activeTab = 'ringkasan',
  focusRestock = false,
  embedded = false,
}) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [selectedDate, setSelectedDate] = useState('2026-11-23');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dismissedConflictKey, setDismissedConflictKey] = useState(null);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [trendMaterialId, setTrendMaterialId] = useState('');

  const restockSectionRef = useRef(null);

  const { isOnline, pendingCount, isSyncing, syncNow } = useOfflineSync();

  const {
    summaryQuery,
    materialsQuery,
    allMaterialsQuery,
    restockQuery,
    usersQuery,
    approvalMutation,
    chatMutation,
  } = useGmDashboardData({
    selectedDate,
    statusFilter,
    searchQuery,
  });

  useEffect(() => {
    if (focusRestock) {
      restockSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [activeTab, focusRestock]);

  useEffect(() => {
    if (!isAssistantOpen) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') setIsAssistantOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAssistantOpen]);

  const conflictError =
    [
      summaryQuery.error,
      materialsQuery.error,
      restockQuery.error,
      usersQuery.error,
      approvalMutation.error,
      chatMutation.error,
    ].find((err) => err?.httpStatus === 409) || null;
  const conflictKey = conflictError
    ? `${conflictError.code}:${conflictError.message}`
    : null;
  const isConflictOpen = Boolean(
    conflictError && dismissedConflictKey !== conflictKey
  );

  const materials = materialsQuery.data || [];
  const forecastById = new Map(
    (summaryQuery.data?.forecast?.predictions || []).map((p) => [
      p.material_id,
      p.forecast_next_day,
    ])
  );
  const forecastTargetDate = summaryQuery.data?.forecast?.target_date;
  const users = usersQuery.data || [];
  const pendingBaristaCount = users.filter(
    (account) => account.status === 'pending' && account.role === 'barista'
  ).length;
  const kpi = summaryQuery.data?.kpi || { aman: 0, menipis: 0, habis: 0 };
  const restockItems = restockQuery.data?.items || [];
  const restockSupplierCount = new Set(
    restockItems.map((item) => item.supplier_id || item.supplier_name)
  ).size;
  const isRefreshing =
    summaryQuery.isFetching ||
    materialsQuery.isFetching ||
    allMaterialsQuery.isFetching ||
    restockQuery.isFetching ||
    usersQuery.isFetching;

  const lastUpdatedAt = Math.max(
    summaryQuery.dataUpdatedAt || 0,
    allMaterialsQuery.dataUpdatedAt || 0,
    restockQuery.dataUpdatedAt || 0
  );
  const lastUpdatedLabel = formatLastUpdated(lastUpdatedAt);

  function handleRefreshAll() {
    summaryQuery.refetch();
    materialsQuery.refetch();
    allMaterialsQuery.refetch();
    restockQuery.refetch();
    usersQuery.refetch();
  }

  function scrollToRestock() {
    requestAnimationFrame(() => {
      restockSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  function showTrendFor(materialId) {
    setTrendMaterialId(materialId);
    requestAnimationFrame(() => {
      document.getElementById('trend-chart')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  function handleSelectKpi(status) {
    if (status === 'aman') {
      // Bahan aman tidak ada di daftar restok → tampilkan di tabel stok lengkap
      setStatusFilter('aman');
      navigate('/gm/stok');
      return;
    }
    setStatusFilter(status);
    if (status !== 'all') scrollToRestock();
  }

  function handleAssistantAction(action) {
    if (action?.type !== 'navigate' || !action?.target) return;
    setIsAssistantOpen(false);

    if (action.target.includes('restock')) {
      navigate('/gm/restock');
      scrollToRestock();
      return;
    }

    navigate(action.target);
  }

  const ContentTag = embedded ? 'div' : 'main';
  return (
    <div className={embedded ? 'text-ink space-y-5' : 'min-h-screen bg-cream text-ink overflow-x-hidden'}>
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] border border-line bg-surface px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {lastUpdatedLabel && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Diperbarui {lastUpdatedLabel}
              </span>
            )}
            {pendingCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-warning-bg px-2 py-0.5 text-[11px] font-semibold text-warning">
                {pendingCount} antrean offline
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pendingBaristaCount > 0 && (
              <button
                type="button"
                onClick={() => navigate('/users')}
                className="min-h-[38px] px-3 py-1.5 rounded-[10px] border border-line bg-cream hover:bg-surface-warm text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{pendingBaristaCount} Persetujuan Akun</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsAssistantOpen(true)}
              aria-expanded={isAssistantOpen}
              aria-controls="assistant-drawer"
              className="min-h-[38px] px-3 py-1.5 rounded-[10px] border border-success/40 bg-success-bg hover:border-sage text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5 text-sage" aria-hidden="true" />
              <span>Asisten Stok</span>
            </button>
            {pendingCount > 0 && isOnline && (
              <button
                type="button"
                onClick={syncNow}
                disabled={isSyncing}
                className="min-h-[38px] px-3 py-1.5 rounded-[10px] bg-sage text-on-primary text-xs font-semibold cursor-pointer"
              >
                {isSyncing ? 'Sinkron...' : 'Sinkronkan'}
              </button>
            )}
            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={isRefreshing}
              aria-label="Muat ulang semua data dasbor"
              className="min-h-[38px] px-3 py-1.5 rounded-[10px] border border-line bg-cream hover:bg-surface-warm text-xs font-medium text-ink inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      ) : (
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-line">
        {/* Baris 1: identitas (kiri) + aksi cepat (kanan) */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={hidjiLogo}
              alt="Hidji Coffee & Matcha"
              className="h-9 sm:h-10 w-auto shrink-0 object-contain mix-blend-multiply"
            />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-ink truncate">
                Dasbor GM
              </h1>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate flex items-center gap-1.5">
                <span className="truncate">
                  {user?.name || user?.username || 'General Manager'}
                </span>
                {lastUpdatedLabel && (
                  <>
                    <span aria-hidden="true">•</span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      Diperbarui {lastUpdatedLabel}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/gm/approvals')}
              aria-label={`Persetujuan akun, ${pendingBaristaCount} menunggu`}
              className="min-h-[40px] px-3 py-1.5 rounded-md border border-line bg-cream hover:bg-surface-warm text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Persetujuan Akun</span>
              {pendingBaristaCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-warning-bg border border-warning/40 text-mocha text-[10px] font-bold whitespace-nowrap">
                  {pendingBaristaCount} Menunggu
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsAssistantOpen(true)}
              aria-expanded={isAssistantOpen}
              aria-controls="assistant-drawer"
              className="min-h-[40px] px-3 py-1.5 rounded-md border border-success/40 bg-success-bg hover:border-sage text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5 text-sage" aria-hidden="true" />
              <span className="hidden sm:inline">Asisten Stok</span>
            </button>

            <span
              title={isOnline ? 'Online' : 'Offline'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[40px] rounded-md text-xs font-medium border ${
                isOnline
                  ? 'bg-success-bg text-sage border-success/30'
                  : 'bg-warning-bg text-mocha border-warning/40'
              }`}
            >
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5" aria-label="Online" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" aria-label="Offline" />
              )}
              {pendingCount > 0 && (
                <span className="px-1.5 rounded-full bg-espresso text-on-primary text-[10px]">
                  {pendingCount}
                </span>
              )}
            </span>

            {pendingCount > 0 && isOnline && (
              <button
                type="button"
                onClick={syncNow}
                disabled={isSyncing}
                className="min-h-[40px] px-3 py-1.5 rounded-md bg-sage text-on-primary text-xs font-semibold cursor-pointer"
              >
                {isSyncing ? 'Sinkron...' : 'Sinkronkan'}
              </button>
            )}

            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={isRefreshing}
              aria-label="Muat ulang semua data dasbor"
              className="min-h-[40px] min-w-[40px] px-3 py-1.5 rounded-md border border-line bg-cream hover:bg-surface-warm text-xs font-medium text-ink inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden lg:inline">Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={logout}
              aria-label="Keluar dari akun"
              className="min-h-[40px] min-w-[40px] px-3 py-1.5 rounded-md bg-espresso hover:bg-espresso-dark text-on-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Keluar</span>
            </button>
          </div>
        </div>

        {/* Baris 2: navigasi tab utama */}
        <nav
          aria-label="Navigasi dasbor"
          className="max-w-7xl mx-auto px-3 sm:px-6 pb-2 flex gap-1.5 overflow-x-auto"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => navigate(tab.path)}
                aria-current={isActive ? 'page' : undefined}
                className={`shrink-0 min-h-[44px] px-3 sm:px-4 inline-flex items-center gap-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-espresso text-on-primary hover:bg-espresso-dark active:bg-espresso-pressed'
                    : 'bg-surface text-ink hover:bg-surface-warm'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {tab.label}
                {tab.key === 'approvals' && pendingBaristaCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-warning-bg text-mocha text-[10px] font-bold">
                    {pendingBaristaCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>
      )}

      <ContentTag className={embedded ? 'space-y-5' : 'max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5'}>
        {activeTab === 'ringkasan' && (
          <>
            {/* Blok 1 — Kartu status stok + komposisi */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5">
              <div className="lg:col-span-7">
                <KpiSummaryCards
                  kpi={kpi}
                  restockCount={restockItems.length}
                  supplierCount={restockSupplierCount}
                  isLoading={summaryQuery.isLoading}
                  activeStatus={statusFilter}
                  onSelectStatus={handleSelectKpi}
                  onOpenRestock={() => {
                    setStatusFilter('all');
                    scrollToRestock();
                  }}
                />
              </div>
              <StockStatusDonut
                className="lg:col-span-5"
                kpi={kpi}
                activeStatus={statusFilter}
                onSelectStatus={handleSelectKpi}
                isLoading={summaryQuery.isLoading}
              />
            </div>

            {/* Blok 2 & 3 — Ringkasan situasi, daftar restok, draf WA */}
            <div ref={restockSectionRef} className="scroll-mt-32">
              <RestockDraftPanel
                restockData={restockQuery.data}
                materials={allMaterialsQuery.data || []}
                forecast={summaryQuery.data?.forecast}
                statusFilter={statusFilter}
                onClearStatusFilter={() => setStatusFilter('all')}
                isLoading={restockQuery.isLoading}
                isError={restockQuery.isError}
                onRetry={() => restockQuery.refetch()}
              />
            </div>
          </>
        )}

        {activeTab === 'stok' && (
          <>
            {/* Blok 1 — Filter & pencarian */}
            <section className="bg-surface border border-line rounded-lg p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama, kode, atau kategori bahan..."
                    aria-label="Cari bahan baku"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm rounded-md border border-line-strong bg-surface text-ink placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-focus"
                  />
                </div>

                <label className="inline-flex items-center gap-2 min-h-[44px] px-3 py-1.5 rounded-md border border-line bg-cream text-sm text-ink">
                  <Calendar className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
                  <span className="text-xs text-muted-foreground whitespace-nowrap">Tanggal data</span>
                  <input
                    type="date"
                    aria-label="Filter tanggal data stok dan proyeksi"
                    value={selectedDate || ''}
                    onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                    className="bg-transparent text-sm focus:outline-none min-w-0"
                  />
                </label>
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
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-espresso text-on-primary border-espresso'
                            : 'bg-cream text-ink border-line hover:bg-surface-warm'
                        }`}
                      >
                        {filter.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  Data per <strong className="text-ink">{formatDate(selectedDate)}</strong>
                </p>
              </div>
            </section>

            {/* Blok 2 — Tabel stok & proyeksi */}
            <section className="bg-surface border border-line rounded-lg p-4 sm:p-5 shadow-sm space-y-4">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Stok &amp; Proyeksi Bahan Baku
                </h2>
                <p className="text-xs text-muted-foreground">
                  Menampilkan {materials.length} bahan sesuai filter · klik nama bahan untuk melihat trennya
                  {forecastTargetDate && <> · proyeksi untuk {formatDate(forecastTargetDate)}</>}
                </p>
              </div>

              {materialsQuery.isLoading ? (
                <div className="space-y-2.5">
                  {[1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-14 rounded-md bg-cream animate-pulse"
                    />
                  ))}
                </div>
              ) : materials.length === 0 ? (
                <div className="rounded-md border border-dashed border-line p-6 text-center text-sm text-muted-foreground">
                  Tidak ada bahan baku yang cocok dengan pencarian atau filter status.
                </div>
              ) : (
                <>
                  {/* Mobile card list (tanpa horizontal overflow di <= 360px) */}
                  <div className="space-y-2.5 md:hidden">
                    {materials.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-md border border-line bg-cream/60 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[11px] font-mono text-muted-foreground">
                              {item.id} • {item.category}
                            </span>
                            <h3 className="text-sm font-semibold text-ink truncate">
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
                        <dl className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-line">
                          <div>
                            <dt className="text-muted-foreground">Sisa</dt>
                            <dd className="font-semibold text-ink">
                              {formatQty(item.current_stock)} {item.unit}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">Minimum</dt>
                            <dd className="text-ink">
                              {formatQty(item.minimum_stock)} {item.unit}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">Proyeksi besok</dt>
                            <dd className="text-ink">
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

                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-line text-label text-ink">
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
                      <tbody className="divide-y divide-line text-sm">
                        {materials.map((item) => (
                          <tr key={item.id} className="hover:bg-cream/70">
                            <td className="py-3 pr-4 font-mono text-xs text-muted-foreground">
                              {item.id}
                            </td>
                            <td className="py-3 pr-4 font-medium text-ink">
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
                            <td className="py-3 pr-4 font-semibold text-ink whitespace-nowrap">
                              {formatQty(item.current_stock)} {item.unit}
                            </td>
                            <td className="py-3 pr-4 text-muted-foreground whitespace-nowrap">
                              {formatQty(item.minimum_stock)} {item.unit}
                            </td>
                            <td className="py-3 pr-4 text-ink whitespace-nowrap">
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

            {/* Blok 3 — Grafik: kecukupan stok + tren & proyeksi (saling terhubung) */}
            <StockCoverageChart
              materials={allMaterialsQuery.data || []}
              selectedMaterialId={trendMaterialId}
              onSelectMaterial={showTrendFor}
              isLoading={allMaterialsQuery.isLoading}
            />
            <ForecastTrendChart
              forecast={summaryQuery.data?.forecast}
              materials={allMaterialsQuery.data || []}
              selectedDate={selectedDate}
              selectedMaterialId={trendMaterialId}
              onSelectMaterial={setTrendMaterialId}
              isLoading={summaryQuery.isLoading}
            />
          </>
        )}

        {activeTab === 'approvals' && (
          <BaristaApprovalPanel
            users={users}
            isLoading={usersQuery.isLoading}
            isError={usersQuery.isError}
            errorMessage={usersQuery.error?.message}
            busyUserId={
              approvalMutation.isPending
                ? approvalMutation.variables?.userId
                : null
            }
            onApprove={(userId) =>
              approvalMutation.mutate({ userId, status: 'approved' })
            }
            onReject={(userId) =>
              approvalMutation.mutate({ userId, status: 'rejected' })
            }
            onRetry={() => usersQuery.refetch()}
          />
        )}
      </ContentTag>

      {/* Drawer Asisten Stok — tetap ter-mount agar riwayat chat tidak hilang saat ditutup */}
      <div
        className={`fixed inset-0 z-40 bg-ink/30 transition-opacity ${
          isAssistantOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsAssistantOpen(false)}
        aria-hidden="true"
      />
      <aside
        id="assistant-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Asisten Stok Hidji"
        inert={!isAssistantOpen}
        className={`fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] bg-cream shadow-2xl flex flex-col transition-transform duration-200 ${
          isAssistantOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-line bg-surface">
          <span className="text-sm font-semibold text-ink">Asisten Stok</span>
          <button
            type="button"
            onClick={() => setIsAssistantOpen(false)}
            aria-label="Tutup asisten stok"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-md hover:bg-cream text-muted-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <AssistantChatPanel
            onSendMessage={(text) => chatMutation.mutateAsync({ text })}
            isSending={chatMutation.isPending}
            onNavigateAction={handleAssistantAction}
          />
        </div>
      </aside>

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
