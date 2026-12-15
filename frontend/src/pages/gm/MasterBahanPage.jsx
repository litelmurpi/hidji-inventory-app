import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Boxes, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  createMaterial,
  deleteMaterial,
  getMaterials,
  updateMaterial,
} from '../../api/services';
import StockStatusBadge from '../../components/common/StockStatusBadge';
import { Notice } from '../../components/gm/GmPrimitives';
import { formatQty } from '../../utils/dateFormat';

const CATEGORY_OPTIONS = ['Kopi', 'Matcha', 'Dairy', 'Sirup', 'Kemasan', 'Lainnya'];
const UNIT_SUGGESTIONS = ['gram', 'kg', 'ml', 'liter', 'pcs', 'botol'];

const EMPTY_FORM = {
  id: '',
  name: '',
  category: 'Kopi',
  unit: 'gram',
  minimum_stock: '',
  current_stock: '0',
  pack_size: '',
  supplier_name: '',
};

export default function MasterBahanPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState(null);

  const materialsQuery = useQuery({
    queryKey: ['materials', 'all', ''],
    queryFn: () => getMaterials({ status: 'all', search: '' }),
  });

  const allMaterials = useMemo(() => materialsQuery.data || [], [materialsQuery.data]);

  const categories = useMemo(() => {
    const unique = new Set(allMaterials.map((m) => m.category).filter(Boolean));
    return ['all', ...Array.from(unique)];
  }, [allMaterials]);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMaterials.filter((item) => {
      if (
        categoryFilter !== 'all' &&
        String(item.category || '').toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name?.toLowerCase().includes(q) ||
        item.id?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        item.supplier_name?.toLowerCase().includes(q)
      );
    });
  }, [allMaterials, categoryFilter, searchQuery]);

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: ['materials'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    queryClient.invalidateQueries({ queryKey: ['restock-recommendations'] });
  }

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingItem
        ? updateMaterial(editingItem.id, payload)
        : createMaterial(payload),
    onSuccess: (saved) => {
      invalidateAll();
      setModalOpen(false);
      setEditingItem(null);
      setFormError('');
      setNotice({
        type: 'success',
        message: editingItem
          ? `Master bahan "${saved.name}" berhasil diperbarui.`
          : `Master bahan "${saved.name}" berhasil ditambahkan ke katalog.`,
      });
    },
    onError: (err) => {
      setFormError(err?.message || 'Gagal menyimpan data bahan baku.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteMaterial(id),
    onSuccess: () => {
      invalidateAll();
      setNotice({
        type: 'success',
        message: 'Master bahan berhasil dihapus dari katalog.',
      });
    },
    onError: (err) => {
      setNotice({
        type: 'error',
        message: err?.message || 'Bahan tidak dapat dihapus.',
      });
    },
  });

  function openCreateModal() {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      id: item.id || '',
      name: item.name || '',
      category: item.category || 'Kopi',
      unit: item.unit || '',
      minimum_stock: String(item.minimum_stock ?? ''),
      current_stock: String(item.current_stock ?? 0),
      pack_size: item.pack_size != null ? String(item.pack_size) : '',
      supplier_name: item.supplier_name && item.supplier_name !== '-' ? item.supplier_name : '',
    });
    setFormError('');
    setModalOpen(true);
  }

  function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const name = form.name.trim();
    const unit = form.unit.trim();
    const minStock = Number(form.minimum_stock);
    const initialStock = Number(form.current_stock || 0);

    if (!name) {
      setFormError('Nama bahan wajib diisi.');
      return;
    }
    if (!unit) {
      setFormError('Satuan baku wajib diisi.');
      return;
    }
    if (form.minimum_stock === '' || !Number.isFinite(minStock) || minStock < 0) {
      setFormError('Batas minimum stok harus 0 atau lebih.');
      return;
    }
    if (!editingItem && (!Number.isFinite(initialStock) || initialStock < 0)) {
      setFormError('Stok awal harus 0 atau lebih.');
      return;
    }

    saveMutation.mutate({
      id: form.id.trim(),
      name,
      category: form.category.trim() || 'Lainnya',
      unit,
      minimum_stock: minStock,
      ...(editingItem ? {} : { current_stock: initialStock }),
      pack_size: form.pack_size === '' ? null : Number(form.pack_size),
      supplier_name: form.supplier_name.trim(),
    });
  }

  function handleDelete(item) {
    if (!window.confirm(`Hapus master bahan "${item.name}" (${item.id})?`)) return;
    setNotice(null);
    deleteMutation.mutate(item.id);
  }

  return (
    <div className="flex flex-col gap-5 text-foreground">
      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      {/* Search, Category Filter & Tambah Bahan */}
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
              placeholder="Cari kode, nama bahan, atau supplier..."
              aria-label="Cari master bahan"
              className="w-full min-h-11 pl-10 pr-3.5 py-2 text-sm rounded-[10px] border border-input bg-background text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Tambah Bahan</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-10 px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-border hover:bg-muted'
                  }`}
                >
                  {cat === 'all' ? 'Semua' : cat}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            Total <strong className="text-foreground">{filteredMaterials.length}</strong> bahan di katalog
          </p>
        </div>
      </section>

      {/* Catalog Table */}
      <section className="rounded-[16px] border border-border bg-card p-4 sm:p-5 space-y-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Katalog Master Bahan Baku</h2>
          <p className="text-xs text-muted-foreground">
            Kelola nama bahan baku, satuan baku, batas minimum (reorder point), dan supplier
          </p>
        </div>

        {materialsQuery.isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-14 rounded-[10px] bg-muted animate-pulse" />
            ))}
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            <Boxes className="mx-auto mb-2 size-5 opacity-60" aria-hidden="true" />
            Tidak ada master bahan yang sesuai pencarian.
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="space-y-2.5 md:hidden">
              {filteredMaterials.map((item) => (
                <article
                  key={item.id}
                  className="rounded-[10px] border border-border bg-background p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-mono text-muted-foreground">
                        {item.id} · {item.category}
                      </span>
                      <h3 className="text-sm font-semibold text-foreground truncate">
                        {item.name}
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
                      <dt className="text-muted-foreground">Satuan</dt>
                      <dd className="font-medium text-foreground">{item.unit}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Minimum</dt>
                      <dd className="font-semibold text-foreground tabular-nums">
                        {formatQty(item.minimum_stock)} {item.unit}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Stok</dt>
                      <dd className="text-foreground tabular-nums">
                        {formatQty(item.current_stock)} {item.unit}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                    <span className="truncate text-xs text-muted-foreground">
                      {item.supplier_name || '-'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex min-h-9 items-center gap-1 rounded-[10px] border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Ubah
                      </button>
                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => handleDelete(item)}
                        className="inline-flex min-h-9 items-center gap-1 rounded-[10px] border border-border bg-card px-2.5 text-xs font-medium text-habis hover:bg-habis-soft"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Hapus
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="py-2.5 pr-4">Kode</th>
                    <th className="py-2.5 pr-4">Nama Bahan</th>
                    <th className="py-2.5 pr-4">Kategori</th>
                    <th className="py-2.5 pr-4">Satuan Baku</th>
                    <th className="py-2.5 pr-4">Batas Minimum</th>
                    <th className="py-2.5 pr-4">Stok Saat Ini</th>
                    <th className="py-2.5 pr-4">Supplier</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {filteredMaterials.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/50">
                      <td className="py-3 pr-4 font-mono text-xs text-muted-foreground">
                        {item.id}
                      </td>
                      <td className="py-3 pr-4 font-medium text-foreground">
                        {item.name}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">{item.category}</td>
                      <td className="py-3 pr-4 text-foreground">{item.unit}</td>
                      <td className="py-3 pr-4 font-semibold text-foreground whitespace-nowrap tabular-nums">
                        {formatQty(item.minimum_stock)} {item.unit}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground whitespace-nowrap tabular-nums">
                        {formatQty(item.current_stock)} {item.unit}
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">
                        {item.supplier_name || '-'}
                      </td>
                      <td className="py-3 pr-4">
                        <StockStatusBadge
                          currentStock={item.current_stock}
                          minimumStock={item.minimum_stock}
                          status={item.status}
                        />
                      </td>
                      <td className="py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-[10px] border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                            <span>Ubah</span>
                          </button>
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => handleDelete(item)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-[10px] border border-border bg-background px-2.5 text-xs font-medium text-habis hover:bg-habis-soft cursor-pointer"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Modal Tambah / Ubah Master Bahan */}
      {modalOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setModalOpen(false)}
          role="dialog"
        >
          <div
            className="w-full max-w-lg rounded-[16px] border border-border bg-card p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-foreground">
                {editingItem ? `Ubah Bahan: ${editingItem.name}` : 'Tambah Master Bahan'}
              </h2>
              <button
                type="button"
                aria-label="Tutup modal"
                onClick={() => setModalOpen(false)}
                className="flex size-9 items-center justify-center rounded-[10px] text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-[10px] border border-habis/30 bg-habis-soft px-3.5 py-2.5 text-xs font-medium text-habis"
              >
                {formError}
              </div>
            )}

            <form className="space-y-3" onSubmit={handleSubmit} noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block text-xs font-medium text-foreground">
                  Kode Bahan
                  <input
                    type="text"
                    value={form.id}
                    disabled={Boolean(editingItem)}
                    onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                    placeholder="Otomatis (mis. MAT02)"
                    className="mt-1 w-full min-h-10 rounded-[10px] border border-input bg-background px-3 py-2 text-sm text-foreground disabled:opacity-60"
                  />
                </label>

                <label className="block sm:col-span-2 text-xs font-medium text-foreground">
                  Nama Bahan *
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Contoh: Bubuk Matcha Premium"
                    className="mt-1 w-full min-h-10 rounded-[10px] border border-input bg-background px-3 py-2 text-sm text-foreground"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-foreground">
                  Kategori
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="mt-1 w-full min-h-10 rounded-[10px] border border-input bg-background px-3 py-2 text-sm text-foreground"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-medium text-foreground">
                  Satuan Baku *
                  <input
                    type="text"
                    list="hidji-unit-suggestions"
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="Contoh: kg, gram, liter, ml, pcs"
                    className="mt-1 w-full min-h-10 rounded-[10px] border border-input bg-background px-3 py-2 text-sm text-foreground"
                  />
                  <datalist id="hidji-unit-suggestions">
                    {UNIT_SUGGESTIONS.map((u) => (
                      <option key={u} value={u} />
                    ))}
                  </datalist>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block text-xs font-medium text-foreground">
                  Batas Minimum *
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.minimum_stock}
                    onChange={(e) => setForm((f) => ({ ...f, minimum_stock: e.target.value }))}
                    placeholder="1"
                    className="mt-1 w-full min-h-10 rounded-[10px] border border-input bg-background px-3 py-2 text-sm text-foreground"
                  />
                </label>

                {!editingItem && (
                  <label className="block text-xs font-medium text-foreground">
                    Stok Awal
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={form.current_stock}
                      onChange={(e) => setForm((f) => ({ ...f, current_stock: e.target.value }))}
                      placeholder="0"
                      className="mt-1 w-full min-h-10 rounded-[10px] border border-input bg-background px-3 py-2 text-sm text-foreground"
                    />
                  </label>
                )}

                <label className={`block text-xs font-medium text-foreground ${editingItem ? 'sm:col-span-2' : ''}`}>
                  Isi per Kemasan
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.pack_size}
                    onChange={(e) => setForm((f) => ({ ...f, pack_size: e.target.value }))}
                    placeholder="Opsional"
                    className="mt-1 w-full min-h-10 rounded-[10px] border border-input bg-background px-3 py-2 text-sm text-foreground"
                  />
                </label>
              </div>

              <label className="block text-xs font-medium text-foreground">
                Supplier
                <input
                  type="text"
                  value={form.supplier_name}
                  onChange={(e) => setForm((f) => ({ ...f, supplier_name: e.target.value }))}
                  placeholder="Contoh: Supplier Matcha Nusantara"
                  className="mt-1 w-full min-h-10 rounded-[10px] border border-input bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-10 rounded-[10px] border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="min-h-10 rounded-[10px] bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Bahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
