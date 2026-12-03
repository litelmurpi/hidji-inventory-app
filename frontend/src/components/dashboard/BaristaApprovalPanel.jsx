import { useMemo, useState } from 'react';
import { Check, UserCheck, Users, X } from 'lucide-react';

const STATUS_META = {
  pending: {
    label: 'Menunggu',
    badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
  },
  approved: {
    label: 'Aktif',
    badgeClass: 'bg-[#4A7C59]/15 text-[#4A7C59] border border-[#4A7C59]/30',
  },
  rejected: {
    label: 'Ditolak',
    badgeClass: 'bg-rose-100 text-rose-800 border border-rose-200',
  },
};

const FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'pending', label: 'Menunggu' },
  { key: 'approved', label: 'Aktif' },
  { key: 'rejected', label: 'Ditolak' },
];

export default function BaristaApprovalPanel({
  users = [],
  isLoading = false,
  isError = false,
  errorMessage = '',
  busyUserId = null,
  onApprove,
  onReject,
  onRetry,
}) {
  const [statusFilter, setStatusFilter] = useState('pending');

  const pendingCount = useMemo(
    () => users.filter((u) => u.status === 'pending').length,
    [users]
  );

  const visibleUsers = useMemo(() => {
    if (statusFilter === 'all') return users;
    return users.filter((u) => u.status === statusFilter);
  }, [users, statusFilter]);

  return (
    <section
      id="approvals-section"
      className="bg-white border border-[#E7E2DC] rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#4A1C12]/10 text-[#4A1C12] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[#291D1A]">
                Persetujuan Akun Barista
              </h2>
              {pendingCount > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  {pendingCount} menunggu
                </span>
              )}
            </div>
            <p className="text-xs text-[#6E625E]">
              Tinjau pengajuan akun baru sebelum Barista dapat masuk ke aplikasi.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((filter) => {
            const active = statusFilter === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => setStatusFilter(filter.key)}
                className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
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
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-16 rounded-xl bg-[#FAF8F5] animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span>{errorMessage || 'Gagal memuat daftar pengajuan akun.'}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#4A1C12] text-[#FAF8F5] text-xs font-semibold cursor-pointer"
            >
              Muat Ulang
            </button>
          )}
        </div>
      ) : visibleUsers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E7E2DC] p-5 text-center">
          <UserCheck
            className="w-7 h-7 text-[#4A7C59] mx-auto mb-1.5"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[#291D1A]">
            {statusFilter === 'pending'
              ? 'Tidak ada pengajuan akun yang menunggu persetujuan'
              : 'Belum ada akun untuk filter status ini'}
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5" aria-label="Daftar pengajuan akun pengguna">
          {visibleUsers.map((account) => {
            const statusInfo = STATUS_META[account.status] || {
              label: account.status,
              badgeClass: 'bg-[#FAF8F5] text-[#6E625E] border border-[#E7E2DC]',
            };
            const isPending =
              account.status === 'pending' && account.role === 'barista';
            const isBusy = busyUserId === account.id;

            return (
              <li
                key={account.id}
                className="rounded-xl border border-[#E7E2DC] bg-[#FAF8F5]/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#291D1A] truncate">
                      {account.username}
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-[#E7E2DC] text-[#6E625E] uppercase">
                      {account.role}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusInfo.badgeClass}`}
                    >
                      {statusInfo.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6E625E]">
                    {account.reviewedAt
                      ? `Ditinjau: ${new Date(account.reviewedAt).toLocaleString('id-ID')}`
                      : 'Menunggu keputusan GM'}
                  </p>
                </div>

                {isPending && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(busyUserId)}
                      onClick={() => onReject?.(account.id)}
                      aria-label={`Tolak akun ${account.username}`}
                      className="flex-1 sm:flex-none min-h-[40px] px-3.5 py-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 disabled:opacity-50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      Tolak
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyUserId)}
                      onClick={() => onApprove?.(account.id)}
                      aria-label={`Setujui akun ${account.username}`}
                      className="flex-1 sm:flex-none min-h-[40px] px-3.5 py-2 rounded-xl bg-[#4A7C59] hover:bg-[#3d684a] text-white disabled:opacity-50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      {isBusy ? 'Memproses...' : 'Setujui'}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
