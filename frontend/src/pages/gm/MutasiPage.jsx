import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History, Search } from 'lucide-react';
import { useAuth } from '../../context/useAuth.js';
import { apiRequest } from '../../services/api.js';
import { formatDate, formatQty, formatTime } from '../../utils/dateFormat';

const TYPE_FILTERS = [
  { key: 'all', label: 'Semua' },
  { key: 'stock_in', label: 'Stok masuk' },
  { key: 'usage', label: 'Pemakaian' },
  { key: 'adjustment', label: 'Koreksi' },
];

const TYPE_BADGE_MAP = {
  stock_in: { label: 'Stok masuk', cls: 'bg-aman-soft text-aman' },
  in: { label: 'Stok masuk', cls: 'bg-aman-soft text-aman' },
  usage: { label: 'Pemakaian', cls: 'bg-muted text-foreground' },
  out: { label: 'Pemakaian', cls: 'bg-muted text-foreground' },
  adjustment: { label: 'Koreksi', cls: 'bg-menipis-soft text-menipis' },
};

const EMPTY_MOVEMENTS = [];

export default function MutasiPage() {
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { user } = useAuth();
  const demo = user?.isDemo === true || user?.auth_mode === 'demo';
  const { data: movements = EMPTY_MOVEMENTS, isLoading: loading, isError, refetch } = useQuery({
    queryKey: ['stock-movements', demo, user?.username],
    queryFn: async ({ signal }) => {
      if (demo) {
        const response = await apiRequest('/stock-movements', { signal });
        return response?.data?.movements ?? response?.movements ?? EMPTY_MOVEMENTS;
      }
      const options = { liveOnly: true, signal };
      const [{ data: rows }, { data: materials }, { data: accounts }] = await Promise.all([
        apiRequest('/stock/mutations', options),
        apiRequest('/materials', options),
        apiRequest('/users', options),
      ]);
      const byMaterial = new Map(materials.map((item) => [item.id, item]));
      const byActor = new Map(accounts.map(({ id, username }) => [id, username]));
      return rows.map((row) => ({
        ...row,
        material_code: row.material_id,
        material_name: byMaterial.get(row.material_id)?.name ?? row.material_id,
        unit: byMaterial.get(row.material_id)?.unit,
        type: row.type === 'sale' ? 'usage' : row.type,
        delta: row.quantity,
        actor_username: byActor.get(row.actor_id),
        note: row.reason,
      }));
    },
  });

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return movements.filter((item) => {
      const normalizedType =
        item.type === 'in' ? 'stock_in' : item.type === 'out' ? 'usage' : item.type;
      if (typeFilter !== 'all' && normalizedType !== typeFilter) return false;
      if (!q) return true;
      return (
        item.material_name?.toLowerCase().includes(q) ||
        item.material_code?.toLowerCase().includes(q) ||
        item.note?.toLowerCase().includes(q) ||
        item.actor_username?.toLowerCase().includes(q)
      );
    });
  }, [movements, searchQuery, typeFilter]);

  return (
    <div className="flex flex-col gap-5 text-foreground">
      {/* Filter & Search bar matching /gm/stok */}
      <section className="rounded-[16px] border border-border bg-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari bahan atau catatan mutasi..."
              aria-label="Cari bahan atau catatan mutasi"
              className="w-full min-h-11 pl-10 pr-3.5 py-2 text-sm rounded-[10px] border border-input bg-background text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Menampilkan <strong className="text-foreground">{filtered.length}</strong> catatan mutasi
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {TYPE_FILTERS.map((filter) => {
            const active = typeFilter === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                aria-pressed={active}
                onClick={() => setTypeFilter(filter.key)}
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
      </section>

      {/* Table card matching /gm/stok */}
      <section className="rounded-[16px] border border-border bg-card p-4 sm:p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Riwayat Mutasi Stok</h2>
          <p className="text-xs text-muted-foreground">
            {demo ? 'Data contoh' : 'Stok masuk, pemakaian POS, dan koreksi'}
          </p>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-[10px] bg-muted animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex items-center justify-between gap-2 rounded-[10px] border border-border p-3 text-sm" role="alert">
            Riwayat mutasi gagal dimuat.
            <button type="button" onClick={() => refetch()} className="min-h-10 px-2 font-semibold text-brand">Coba lagi</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            <History className="mx-auto mb-2 size-5 opacity-60" aria-hidden="true" />
            Tidak ada riwayat mutasi yang sesuai filter.
          </div>
        ) : (
          <>
            <div className="space-y-2.5 md:hidden">
              {filtered.map((row) => {
                const badge = TYPE_BADGE_MAP[row.type] || {
                  label: row.type,
                  cls: 'bg-muted text-foreground',
                };
                const deltaNum = Number(row.delta || 0);
                const deltaPrefix = deltaNum > 0 ? '+' : '';
                return (
                  <div
                    key={row.id}
                    className="rounded-[10px] border border-border bg-background p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-mono text-muted-foreground">
                          {row.material_code} · {formatDate(row.created_at)}, {formatTime(row.created_at)}
                        </span>
                        <h3 className="text-sm font-semibold text-foreground truncate">
                          {row.material_name}
                        </h3>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-border">
                      <span
                        className={`font-semibold tabular-nums ${
                          deltaNum > 0
                            ? 'text-aman'
                            : deltaNum < 0
                              ? 'text-habis'
                              : 'text-foreground'
                        }`}
                      >
                        {deltaPrefix}
                        {formatQty(deltaNum)} {row.unit}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        Stok akhir: <strong className="text-foreground">{formatQty(row.stock_after)} {row.unit}</strong>
                      </span>
                    </div>
                    {row.note && (
                      <p className="text-xs text-muted-foreground">
                        {row.note}{row.actor_username ? ' · @' + row.actor_username : ''}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="py-2.5 pr-4">Waktu</th>
                    <th className="py-2.5 pr-4">Bahan</th>
                    <th className="py-2.5 pr-4">Jenis</th>
                    <th className="py-2.5 pr-4">Perubahan</th>
                    <th className="py-2.5 pr-4">Stok setelah</th>
                    <th className="py-2.5 pr-4">Oleh</th>
                    <th className="py-2.5">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {filtered.map((row) => {
                    const badge = TYPE_BADGE_MAP[row.type] || {
                      label: row.type,
                      cls: 'bg-muted text-foreground',
                    };
                    const deltaNum = Number(row.delta || 0);
                    const deltaPrefix = deltaNum > 0 ? '+' : '';
                    return (
                      <tr key={row.id} className="hover:bg-muted/50">
                        <td className="py-3 pr-4 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                          {formatDate(row.created_at)}, {formatTime(row.created_at)}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-foreground">{row.material_name}</div>
                          <div className="text-[11px] font-mono text-muted-foreground">
                            {row.material_code}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td
                          className={`py-3 pr-4 font-semibold whitespace-nowrap tabular-nums ${
                            deltaNum > 0
                              ? 'text-aman'
                              : deltaNum < 0
                                ? 'text-habis'
                                : 'text-foreground'
                          }`}
                        >
                          {deltaPrefix}
                          {formatQty(deltaNum)} {row.unit}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap tabular-nums text-foreground">
                          {formatQty(row.stock_after)} {row.unit}
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted-foreground">
                          @{row.actor_username || '-'}
                        </td>
                        <td className="py-3 text-xs text-muted-foreground">{row.note || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
