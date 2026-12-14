import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History, Search } from 'lucide-react';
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

const FALLBACK_MOVEMENTS = [
  {
    id: 'MOV-001',
    created_at: '2026-12-10T09:31:00+07:00',
    material_name: 'Susu UHT',
    material_code: 'KOP03',
    type: 'usage',
    delta: -150,
    unit: 'ml',
    stock_after: 1500,
    actor_username: 'barista-dimas',
    note: 'Pesanan A-0141 · Kopi Susu Aren R',
  },
  {
    id: 'MOV-002',
    created_at: '2026-12-10T09:31:00+07:00',
    material_name: 'Biji kopi arabika',
    material_code: 'KOP01',
    type: 'usage',
    delta: -18,
    unit: 'gram',
    stock_after: 2400,
    actor_username: 'barista-dimas',
    note: 'Pesanan A-0141 · Kopi Susu Aren R',
  },
  {
    id: 'MOV-003',
    created_at: '2026-12-10T08:15:00+07:00',
    material_name: 'Matcha latte blend',
    material_code: 'MAT01',
    type: 'stock_in',
    delta: 500,
    unit: 'gram',
    stock_after: 680,
    actor_username: 'yassat',
    note: 'Penerimaan barang pagi',
  },
  {
    id: 'MOV-004',
    created_at: '2026-12-09T21:10:00+07:00',
    material_name: 'Cup Reguler',
    material_code: 'BAR14',
    type: 'adjustment',
    delta: -12,
    unit: 'pcs',
    stock_after: 0,
    actor_username: 'barista-dimas',
    note: 'Closing shift malam · cup penyok',
  },
];

export default function MutasiPage() {
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: movements = FALLBACK_MOVEMENTS, isLoading: loading } = useQuery({
    queryKey: ['stock-movements'],
    queryFn: async () => {
      try {
        const res = await apiRequest('/stock-movements');
        const items = res?.data?.movements || res?.movements || res?.data || res;
        return Array.isArray(items) && items.length > 0 ? items : FALLBACK_MOVEMENTS;
      } catch {
        return FALLBACK_MOVEMENTS;
      }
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
    <div className="space-y-4">
      <section className="rounded-[16px] border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {TYPE_FILTERS.map((filter) => {
              const active = typeFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setTypeFilter(filter.key)}
                  className={`min-h-10 rounded-[10px] px-3.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari bahan atau catatan..."
              aria-label="Cari bahan atau catatan mutasi"
              className="h-10 w-full rounded-[10px] border border-input bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-[10px] bg-muted animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            <History className="mx-auto mb-2 size-5 opacity-60" aria-hidden="true" />
            Tidak ada riwayat mutasi yang sesuai filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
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
              <tbody className="divide-y divide-border">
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
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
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
        )}
      </section>
    </div>
  );
}
