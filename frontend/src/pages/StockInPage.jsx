import { accountDraftKey, migrateAccountDraft } from '../utils/accountDrafts.js'
import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, PackagePlus, Plus, Trash2 } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { apiBaseUrl } from '../api/config.js'
import StaffNavbar from '../components/StaffNavbar.jsx'
import OfflineBanner from '../components/OfflineBanner.jsx'
import { useAuth } from '../context/useAuth.js'
import { useOnlineStatus } from '../hooks/useOnlineStatus.js'
import { ApiError, ApiNetworkError, apiRequest } from '../services/api.js'

const MATERIAL_CACHE_KEY = 'hidji-stock-in-materials:' + apiBaseUrl

const FALLBACK_MATERIALS = [
  { id: 'ING-01', name: 'Biji Kopi House Blend', unit: 'gram', currentStock: 2150 },
  { id: 'ING-02', name: 'Bubuk Matcha Ceremonial', unit: 'gram', currentStock: 720 },
  { id: 'ING-03', name: 'Susu UHT Full Cream', unit: 'ml', currentStock: 9800 },
  { id: 'ING-04', name: 'Susu Oat', unit: 'ml', currentStock: 3200 },
  { id: 'ING-05', name: 'Gula Aren Cair', unit: 'ml', currentStock: 2950 },
  { id: 'ING-06', name: 'Sirup Vanilla / Caramel', unit: 'ml', currentStock: 1320 },
  { id: 'ING-07', name: 'Cup Plastik Reguler 12oz', unit: 'pcs', currentStock: 154 },
  { id: 'ING-08', name: 'Cup Plastik Large 16oz', unit: 'pcs', currentStock: 122 },
]

const quantityFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

function formatQuantity(quantity) {
  return quantityFormatter.format(quantity)
}

function normalizeMaterials(response) {
  const records = Array.isArray(response)
    ? response
    : response?.materials || response?.data?.materials || response?.data || response?.items

  if (!Array.isArray(records)) {
    throw new Error('Format daftar bahan baku dari server tidak dikenali.')
  }

  return records.map((material) => {
    const id = material.id || material.material_id || material.ingredient_id
    const name = material.name || material.material_name || material.ingredient_name
    const unit = material.unit || material.standard_unit
    const currentStock = Number(
      material.current_stock ?? material.currentStock ?? material.stock ?? 0,
    )

    if (
      typeof id !== 'string' ||
      typeof name !== 'string' ||
      typeof unit !== 'string' ||
      !Number.isFinite(currentStock)
    ) {
      throw new Error('Data bahan baku dari server belum lengkap.')
    }

    return { id, name, unit, currentStock }
  })
}

function readMaterialCache() {
  try {
    const cachedMaterials = JSON.parse(localStorage.getItem(MATERIAL_CACHE_KEY) || 'null')
    return Array.isArray(cachedMaterials) && cachedMaterials.length
      ? cachedMaterials
      : null
  } catch (error) {
    console.error('Cache bahan baku tidak dapat dibaca.', error)
    return null
  }
}

function writeMaterialCache(materialList) {
  try {
    localStorage.setItem(MATERIAL_CACHE_KEY, JSON.stringify(materialList))
  } catch (error) {
    console.error('Cache bahan baku tidak dapat disimpan.', error)
  }
}

function canUseLocalMaterialFallback(error) {
  return error instanceof ApiNetworkError ||
    (error instanceof ApiError && error.status === 503)
}

function StockInPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const online = useOnlineStatus()
  const [ingredients, setIngredients] = useState([])
  const [selectedIngredientId, setSelectedIngredientId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')
  const storageKey = accountDraftKey('hidji-stock-receipt:', user)
  const [pending, setPending] = useState(() => {
    try {
      migrateAccountDraft('hidji-stock-receipt:', user)
      return JSON.parse(sessionStorage.getItem(storageKey))
    } catch { return null }
  })
  const [drafts, setDrafts] = useState(() => pending?.drafts ?? [])
  const saving = useRef(false)
  const [history, setHistory] = useState([])
  const [loadingIngredients, setLoadingIngredients] = useState(true)
  const [pageError, setPageError] = useState('')
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true

    function showFallback(materials) {
      setIngredients(materials)
      setSelectedIngredientId((current) => (
        materials.some((material) => material.id === current)
          ? current
          : materials[0]?.id || ''
      ))
    }

    async function loadIngredients() {
      const cachedMaterials = readMaterialCache()

      if (user?.isDemo === true || user?.auth_mode === 'demo') {
        showFallback(FALLBACK_MATERIALS)
        setLoadingIngredients(false)
        return
      }

      if (cachedMaterials) showFallback(cachedMaterials)

      if (!online) {
        showFallback(cachedMaterials || [])
        setPageError(cachedMaterials ? '' : 'Belum ada bahan tersimpan. Sambungkan internet untuk memuat bahan.')
        setLoadingIngredients(false)
        return
      }

      try {
        const response = await apiRequest('/materials')
        const ingredientList = normalizeMaterials(response)
        if (active) {
          setIngredients(ingredientList)
          setSelectedIngredientId((current) => (
            ingredientList.some((ingredient) => ingredient.id === current)
              ? current
              : ingredientList[0]?.id || ''
          ))
          setPageError('')
          writeMaterialCache(ingredientList)
        }
      } catch (error) {
        if (active && canUseLocalMaterialFallback(error)) {
          showFallback(cachedMaterials || [])
          setPageError(cachedMaterials ? 'Menampilkan bahan terakhir yang tersimpan.' : 'Bahan baku gagal dimuat.')
        } else if (active) {
          setPageError(error instanceof Error ? error.message : 'Bahan baku gagal dimuat.')
        }
      } finally {
        if (active) setLoadingIngredients(false)
      }
    }

    loadIngredients()
    return () => {
      active = false
    }
  }, [online, user?.auth_mode, user?.isDemo])

  const selectedIngredient = ingredients.find((item) => item.id === selectedIngredientId)

  function addToDrafts(event) {
    event.preventDefault()
    if (pending || saving.current) return
    const parsedQuantity = Number(quantity)

    if (!selectedIngredient) {
      setNotice({ type: 'error', message: 'Pilih bahan baku terlebih dahulu.' })
      return
    }

    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setNotice({ type: 'error', message: 'Jumlah masuk harus lebih dari 0.' })
      return
    }

    if (drafts.length >= 100 || drafts.some((item) => item.materialId === selectedIngredient.id)) {
      setNotice({ type: 'error', message: 'Maksimal 100 bahan dan setiap bahan hanya boleh ditambahkan sekali.' })
      return
    }

    setDrafts((current) => [
      ...current,
      {
        key: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
        materialId: selectedIngredient.id,
        name: selectedIngredient.name,
        unit: selectedIngredient.unit,
        quantity: parsedQuantity,
        note: note.trim(),
      },
    ])
    setQuantity('')
    setNote('')
    setNotice(null)
  }

  function removeDraft(key) {
    if (pending || saving.current) return
    setDrafts((current) => current.filter((item) => item.key !== key))
  }

  function savePending(next) {
    if (next) sessionStorage.setItem(storageKey, JSON.stringify(next))
    else sessionStorage.removeItem(storageKey)
    setPending(next)
  }

  async function saveStockIn() {
    if (!drafts.length || saving.current || !online) return
    saving.current = true
    setSubmitting(true)
    setNotice(null)
    try {
      const receipt = pending ?? {
        drafts,
        payload: {
          client_request_id: crypto.randomUUID(),
          items: drafts.map(({ materialId, quantity, note }) => ({
            material_id: materialId, quantity, ...(note && { note }),
          })),
        },
      }
      savePending(receipt)
      const response = await apiRequest('/stock/in/batch', {
        liveOnly: true, method: 'POST', body: receipt.payload, timeout: 30000,
      })
      if (!Array.isArray(response?.data) || response.data.length !== receipt.drafts.length) {
        throw new Error('Status penerimaan belum bisa dipastikan. Coba simpan ulang.')
      }
      const stock = new Map(response.data.map(({ material_id, stock_after }) => [material_id, stock_after]))
      setIngredients((current) => current.map((ingredient) => ({
        ...ingredient, currentStock: stock.get(ingredient.id) ?? ingredient.currentStock,
      })))
      setHistory((current) => [
        { key: receipt.payload.client_request_id, createdAt: response.data[0].created_at, items: receipt.drafts },
        ...current,
      ].slice(0, 5))
      setDrafts([])
      savePending(null)
      setNotice({ type: 'success', message: 'Penerimaan stok berhasil disimpan.' })
      for (const key of ['materials', 'stock-movements', 'dashboard-summary', 'restock-recommendations']) {
        void queryClient.invalidateQueries({ queryKey: [key] })
      }
    } catch (error) {
      if (error instanceof ApiError && [400, 404, 422].includes(error.status)) savePending(null)
      const materialId = error.data?.error?.details?.[0]?.material_id
      const material = drafts.find((item) => item.materialId === materialId)
      setNotice({
        type: 'error',
        message: (material ? material.name + ': ' : '') +
          (error instanceof ApiNetworkError ? 'Status penerimaan belum diketahui. Coba simpan ulang.' : error.message),
      })
    } finally {
      saving.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <StaffNavbar title="Stok Masuk" />
      {!online && <OfflineBanner />}
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6">
        <header className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Stok Masuk</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Catat bahan baku yang baru masuk
          </p>
        </header>

        {pageError && (
          <div className="mb-5 flex items-start gap-2 rounded-[10px] border border-destructive/30 bg-habis-soft px-4 py-3 text-sm text-habis" role="alert">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{pageError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2">
            <form
              className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
              onSubmit={addToDrafts}
            >
              <h2 className="mb-5 text-lg font-semibold text-foreground">
                Form Input Barang Masuk
              </h2>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground" htmlFor="ingredient">
                  Bahan Baku
                </label>
                <select
                  className="min-h-12 w-full rounded-[10px] border border-input bg-card px-4 py-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-45"
                  disabled={loadingIngredients || !ingredients.length}
                  id="ingredient"
                  onChange={(event) => setSelectedIngredientId(event.target.value)}
                  value={selectedIngredientId}
                >
                  {ingredients.map((ingredient) => (
                    <option key={ingredient.id} value={ingredient.id}>
                      {ingredient.name} ({ingredient.id})
                    </option>
                  ))}
                </select>
                {selectedIngredient && (
                  <span className="mt-2 inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-medium tabular-nums text-brand">
                    Stok tercatat: {formatQuantity(selectedIngredient.currentStock)} {selectedIngredient.unit}
                  </span>
                )}
              </div>

              <div className="mt-5">
                <label className="mb-2 block text-sm font-medium text-foreground" htmlFor="quantity">
                  Jumlah Masuk
                </label>
                <div className="flex min-h-12 w-full items-center overflow-hidden rounded-[10px] border border-input bg-card focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2 focus-within:ring-offset-background">
                  <input
                    className="min-w-0 flex-1 border-0 bg-transparent px-4 py-2.5 text-sm tabular-nums text-foreground focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    id="quantity"
                    min={selectedIngredient?.unit === 'pcs' ? 1 : 0.0001}
                    onChange={(event) => setQuantity(event.target.value)}
                    placeholder="Masukkan jumlah"
                    required
                    step={selectedIngredient?.unit === 'pcs' ? 1 : 0.0001}
                    type="number"
                    value={quantity}
                  />
                  <span className="select-none border-l border-border bg-muted px-4 py-2.5 text-sm font-medium text-muted-foreground">
                    {selectedIngredient?.unit || '—'}
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <label className="mb-2 block text-sm font-medium text-foreground" htmlFor="note">
                  Catatan / Sumber <span className="font-normal text-muted-foreground">(Opsional)</span>
                </label>
                <input
                  className="min-h-12 w-full rounded-[10px] border border-input bg-card px-4 py-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background placeholder:text-muted-foreground"
                  id="note"
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Misal: Pengiriman dari supplier pusat"
                  value={note}
                />
              </div>

              {notice?.type === 'error' && (
                <div className="mt-4 flex items-start gap-2 rounded-[10px] border border-destructive/30 bg-habis-soft px-3 py-2.5 text-sm text-habis" role="alert">
                  <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>{notice.message}</span>
                </div>
              )}

              <button
                className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] border border-brand/30 bg-brand-soft px-5 py-2.5 text-sm font-semibold text-brand transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45"
                disabled={Boolean(pending) || submitting || loadingIngredients || !selectedIngredient}
                type="submit"
              >
                <Plus aria-hidden="true" className="size-4" />
                Tambah ke Daftar
              </button>
            </form>
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground">Daftar Kiriman</h2>
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground">
                  {drafts.length} item
                </span>
              </div>

              {drafts.length ? (
                <ul className="space-y-3">
                  {drafts.map((item) => (
                    <li className="flex items-start justify-between gap-3 rounded-[10px] border border-border p-3" key={item.key}>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{item.name}</p>
                        <p className="mt-1 text-sm font-semibold tabular-nums text-brand">
                          +{formatQuantity(item.quantity)} {item.unit}
                        </p>
                        {item.note && (
                          <p className="mt-1 break-words text-xs text-muted-foreground">{item.note}</p>
                        )}
                      </div>
                      <button
                        aria-label={`Hapus ${item.name} dari daftar`}
                        className="flex size-12 shrink-0 items-center justify-center rounded-[10px] text-muted-foreground transition-colors hover:bg-habis-soft hover:text-habis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        disabled={Boolean(pending) || submitting}
                        onClick={() => removeDraft(item.key)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex min-h-32 flex-col items-center justify-center text-center text-sm text-muted-foreground">
                  <PackagePlus aria-hidden="true" className="mb-2 size-6 opacity-60" />
                  Belum ada bahan dalam daftar
                </div>
              )}

              {notice?.type === 'success' && (
                <div className="mt-4 flex items-start gap-2 rounded-[10px] border border-aman/30 bg-aman-soft px-3 py-2.5 text-sm text-aman" role="status">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>{notice.message}</span>
                </div>
              )}

              <button
                className="mt-5 min-h-12 w-full rounded-[10px] bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45"
                disabled={!drafts.length || submitting || !online || user?.auth_mode === 'demo' || user?.isDemo === true}
                onClick={saveStockIn}
                type="button"
              >
                {submitting ? 'Menyimpan...' : pending ? 'Coba simpan ulang' : 'Simpan Stok Masuk'}
              </button>
            </section>

            <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
              <h2 className="mb-4 text-base font-semibold text-foreground">Baru Dicatat Hari Ini</h2>
              {history.length ? (
                <ul className="space-y-3">
                  {history.map((entry) => (
                    <li className="border-b border-border pb-3 last:border-0 last:pb-0" key={entry.key}>
                      <p className="text-[11px] font-medium text-muted-foreground">
                        {new Date(entry.createdAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      <ul className="mt-1 space-y-1">
                        {entry.items.map((item) => (
                          <li className="text-xs leading-5 tabular-nums text-muted-foreground" key={item.key}>
                            {item.name}: +{formatQuantity(item.quantity)} {item.unit}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs leading-5 text-muted-foreground">
                  Catatan stok masuk hari ini akan muncul di sini.
                </p>
              )}
            </section>
          </aside>
        </div>
      </main>
    </div>
  )
}

export default StockInPage
