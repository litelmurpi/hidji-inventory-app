import { useMemo, useState } from 'react';
import { Check, UserCheck, Users, X } from 'lucide-react';

const STATUS_META = {
  pending: {
    label: 'Menunggu',
    badgeClass: 'bg-warning-bg text-mocha border border-warning/40',
  },
  approved: {
    label: 'Aktif',
    badgeClass: 'bg-success-bg text-sage border border-success/30',
  },
  rejected: {
    label: 'Ditolak',
    badgeClass: 'bg-error-bg text-error border border-error/30',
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
      className="bg-surface border border-line rounded-lg p-4 sm:p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-md bg-espresso/10 text-espresso flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-ink">
                Persetujuan Akun Barista
              </h2>
              {pendingCount > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-warning-bg text-mocha border border-warning/40">
                  {pendingCount} menunggu
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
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
                    ? 'bg-espresso text-on-primary border-espresso'
                    : 'bg-cream text-ink border-line hover:bg-surface-warm'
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
              className="h-16 rounded-md bg-cream animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-md border border-error/30 bg-error-bg p-4 text-sm text-error flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span>{errorMessage || 'Gagal memuat daftar pengajuan akun.'}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[40px] px-3.5 py-1.5 rounded-md bg-espresso text-on-primary text-xs font-semibold cursor-pointer"
            >
              Muat Ulang
            </button>
          )}
        </div>
      ) : visibleUsers.length === 0 ? (
        <div className="rounded-md border border-dashed border-line p-5 text-center">
          <UserCheck
            className="w-7 h-7 text-sage mx-auto mb-1.5"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-ink">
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
              badgeClass: 'bg-cream text-muted-foreground border border-line',
            };
            const isPending =
              account.status === 'pending' && account.role === 'barista';
            const isBusy = busyUserId === account.id;

            return (
              <li
                key={account.id}
                className="rounded-md border border-line bg-cream/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink truncate">
                      {account.username}
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-surface border border-line text-muted-foreground uppercase">
                      {account.role}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusInfo.badgeClass}`}
                    >
                      {statusInfo.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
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
                      className="flex-1 sm:flex-none min-h-[40px] px-3.5 py-2 rounded-md border border-error/30 bg-surface hover:bg-error-bg text-error disabled:opacity-50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      Tolak
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyUserId)}
                      onClick={() => onApprove?.(account.id)}
                      aria-label={`Setujui akun ${account.username}`}
                      className="flex-1 sm:flex-none min-h-[40px] px-3.5 py-2 rounded-md bg-sage hover:bg-sage-dark text-on-primary disabled:opacity-50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
