import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut,
  RefreshCw,
  Search,
  UserCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import hidjiLogo from '../../assets/logo hidji.jpeg';
import ConflictNoticeModal from '../../components/common/ConflictNoticeModal';
import StockStatusBadge from '../../components/common/StockStatusBadge';
import AssistantChatPanel from '../../components/dashboard/AssistantChatPanel';
import BaristaApprovalPanel from '../../components/dashboard/BaristaApprovalPanel';
import ForecastTrendChart from '../../components/dashboard/ForecastTrendChart';
import KpiSummaryCards from '../../components/dashboard/KpiSummaryCards';
import RestockDraftPanel from '../../components/dashboard/RestockDraftPanel';
import { isMockMode } from '../../api/services';
import { useGmDashboardData } from '../../hooks/useGmDashboardData';
import { useOfflineSync } from '../../hooks/useOfflineSync';
import { useAuthStore } from '../../store/authStore';

const STATUS_FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'aman', label: 'Aman' },
  { key: 'menipis', label: 'Menipis' },
  { key: 'habis', label: 'Habis' },
];

export default function GMDashboardPage({ initialSection = null }) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [selectedDate, setSelectedDate] = useState(() => {
    if (isMockMode()) return '2026-11-23';
    const tomorrow = new Date(Date.now() + 86_400_000);
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(tomorrow);
  });
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dismissedConflictKey, setDismissedConflictKey] = useState(null);

  const restockSectionRef = useRef(null);
  const approvalsSectionRef = useRef(null);

  const { isOnline, pendingCount, isSyncing, syncNow } = useOfflineSync();

  const {
    summaryQuery,
    materialsQuery,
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
    if (initialSection === 'restock' && restockSectionRef.current) {
      restockSectionRef.current.scrollIntoView({ behavior: 'smooth' });
    } else if (initialSection === 'approvals' && approvalsSectionRef.current) {
      approvalsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [initialSection]);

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
  const users = usersQuery.data || [];
  const pendingBaristaCount = users.filter(
    (account) => account.status === 'pending' && account.role === 'barista'
  ).length;
  const kpi = summaryQuery.data?.kpi || { aman: 0, menipis: 0, habis: 0 };
  const isRefreshing =
    summaryQuery.isFetching ||
    materialsQuery.isFetching ||
    restockQuery.isFetching ||
    usersQuery.isFetching;

  function handleRefreshAll() {
    summaryQuery.refetch();
    materialsQuery.refetch();
    restockQuery.refetch();
    usersQuery.refetch();
  }

  function handleAssistantAction(action) {
    if (action?.type !== 'navigate' || !action?.target) return;

    if (action.target.includes('restock') && restockSectionRef.current) {
      navigate('/gm/restock');
      restockSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    navigate(action.target);
  }

  function scrollToApprovals() {
    navigate('/gm/approvals');
    approvalsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#291D1A] overflow-x-hidden">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E7E2DC]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={hidjiLogo}
              alt="Hidji Coffee & Matcha"
              className="h-9 sm:h-10 w-auto shrink-0 object-contain mix-blend-multiply"
            />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-[#291D1A] truncate">
                Dasbor GM Hidji
              </h1>
              <p className="text-[11px] sm:text-xs text-[#6E625E] truncate">
                {user?.name || user?.username || 'General Manager'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {pendingBaristaCount > 0 && (
              <button
                type="button"
                onClick={scrollToApprovals}
                className="min-h-[40px] px-2.5 py-1.5 rounded-full bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{pendingBaristaCount} Akun</span>
              </button>
            )}

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium border ${
                isOnline
                  ? 'bg-[#4A7C59]/15 text-[#4A7C59] border-[#4A7C59]/30'
                  : 'bg-amber-100 text-amber-800 border-amber-200'
              }`}
            >
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden xs:inline">
                {isOnline ? 'Online' : 'Offline'}
              </span>
              {pendingCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-[#4A1C12] text-[#FAF8F5] text-[10px]">
                  {pendingCount}
                </span>
              )}
            </span>

            {pendingCount > 0 && isOnline && (
              <button
                type="button"
                onClick={syncNow}
                disabled={isSyncing}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#4A7C59] text-white text-xs font-semibold cursor-pointer"
              >
                {isSyncing ? 'Sinkron...' : 'Sinkronkan'}
              </button>
            )}

            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={isRefreshing}
              aria-label="Muat ulang semua data dasbor"
              className="min-h-[40px] min-w-[40px] px-3 py-1.5 rounded-xl border border-[#E7E2DC] bg-[#FAF8F5] hover:border-[#4A1C12] text-xs font-medium text-[#291D1A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={logout}
              aria-label="Keluar dari akun"
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#4A1C12] hover:bg-[#36130C] text-[#FAF8F5] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        <KpiSummaryCards
          kpi={kpi}
          isLoading={summaryQuery.isLoading}
          activeStatus={statusFilter}
          onSelectStatus={setStatusFilter}
        />

        <div ref={approvalsSectionRef}>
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
        </div>

        <section className="bg-white border border-[#E7E2DC] rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#291D1A]">
                Daftar Stok Bahan Baku
              </h2>
              <p className="text-xs text-[#6E625E]">
                Menampilkan {materials.length} bahan sesuai filter aktif
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                className="w-4 h-4 text-[#6E625E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, ID, atau kategori..."
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm rounded-xl border border-[#E7E2DC] bg-[#FAF8F5] text-[#291D1A] placeholder:text-[#6E625E]/70 focus:outline-none focus:ring-2 focus:ring-[#4A7C59]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((filter) => {
              const active = statusFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setStatusFilter(filter.key)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4A1C12] text-[#FAF8F5] border-[#4A1C12]'
                      : 'bg-[#FAF8F5] text-[#291D1A] border-[#E7E2DC] hover:border-[#4A1C12]'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          {materialsQuery.isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-14 rounded-xl bg-[#FAF8F5] animate-pulse"
                />
              ))}
            </div>
          ) : materials.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E7E2DC] p-6 text-center text-sm text-[#6E625E]">
              Tidak ada bahan baku yang cocok dengan pencarian atau filter status.
            </div>
          ) : (
            <>
              {/* Mobile card list (tanpa horizontal overflow di <= 360px) */}
              <div className="space-y-2.5 md:hidden">
                {materials.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#E7E2DC] bg-[#FAF8F5]/60 p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-mono text-[#6E625E]">
                          {item.id} • {item.category}
                        </span>
                        <h3 className="text-sm font-semibold text-[#291D1A] truncate">
                          {item.name}
                        </h3>
                      </div>
                      <StockStatusBadge
                        currentStock={item.current_stock}
                        minimumStock={item.minimum_stock}
                        status={item.status}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#6E625E] pt-1 border-t border-[#E7E2DC]">
                      <span>
                        Sisa:{' '}
                        <strong className="text-[#291D1A]">
                          {item.current_stock} {item.unit}
                        </strong>
                      </span>
                      <span>
                        Min: {item.minimum_stock} {item.unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E7E2DC] text-xs font-semibold text-[#6E625E]">
                      <th className="py-2.5 pr-4">Kode</th>
                      <th className="py-2.5 pr-4">Nama Bahan</th>
                      <th className="py-2.5 pr-4">Kategori</th>
                      <th className="py-2.5 pr-4">Sisa Stok</th>
                      <th className="py-2.5 pr-4">Minimum</th>
                      <th className="py-2.5 pr-4">Supplier</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E2DC] text-sm">
                    {materials.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAF8F5]/70">
                        <td className="py-3 pr-4 font-mono text-xs text-[#6E625E]">
                          {item.id}
                        </td>
                        <td className="py-3 pr-4 font-medium text-[#291D1A]">
                          {item.name}
                        </td>
                        <td className="py-3 pr-4 text-[#6E625E]">
                          {item.category}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-[#291D1A]">
                          {item.current_stock} {item.unit}
                        </td>
                        <td className="py-3 pr-4 text-[#6E625E]">
                          {item.minimum_stock} {item.unit}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#6E625E]">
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

        <ForecastTrendChart
          forecast={summaryQuery.data?.forecast}
          selectedDate={selectedDate}
          onDateChange={(date) => date && setSelectedDate(date)}
          isLoading={summaryQuery.isLoading}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div ref={restockSectionRef} className="lg:col-span-7">
            <RestockDraftPanel
              restockData={restockQuery.data}
              isLoading={restockQuery.isLoading}
              isError={restockQuery.isError}
              onRetry={() => restockQuery.refetch()}
            />
          </div>

          <div className="lg:col-span-5">
            <AssistantChatPanel
              onSendMessage={(text) => chatMutation.mutateAsync({ text })}
              isSending={chatMutation.isPending}
              onNavigateAction={handleAssistantAction}
            />
          </div>
        </div>
      </main>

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
