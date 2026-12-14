import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Check, CheckCircle2, Search } from 'lucide-react'
import StaffNavbar from '../components/StaffNavbar.jsx'
import OfflineBanner from '../components/OfflineBanner.jsx'
import { useAuth } from '../context/useAuth.js'
import { useOnlineStatus } from '../hooks/useOnlineStatus.js'
import { ApiError, ApiNetworkError, apiRequest } from '../services/api.js'

const MATERIAL_CACHE_KEY = 'hidji-material-cache'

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

function ClosingPage() {
  const { user } = useAuth()
  const online = useOnlineStatus()
  const [ingredients, setIngredients] = useState([])
  const [actualQuantities, setActualQuantities] = useState({})
  const [search, setSearch] = useState('')
  const [notes, setNotes] = useState('')
  const [loadingIngredients, setLoadingIngredients] = useState(true)
  const [pageError, setPageError] = useState('')
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true

    function showFallback(materials) {
      if (active) setIngredients(materials)
    }

    async function loadIngredients() {
      const cachedMaterials = readMaterialCache()

      if (user?.isDemo === true || user?.auth_mode === 'demo') {
        showFallback(cachedMaterials || FALLBACK_MATERIALS)
        setLoadingIngredients(false)
        return
      }

      if (cachedMaterials) showFallback(cachedMaterials)

      if (!navigator.onLine) {
        const localMaterials = cachedMaterials || FALLBACK_MATERIALS
        showFallback(localMaterials)
        if (!cachedMaterials) writeMaterialCache(FALLBACK_MATERIALS)
        setLoadingIngredients(false)
        return
      }

      try {
        const response = await apiRequest('/materials')
        const ingredientList = normalizeMaterials(response)
        if (active) {
          setIngredients(ingredientList)
          setPageError('')
          writeMaterialCache(ingredientList)
        }
      } catch (error) {
        if (active && canUseLocalMaterialFallback(error)) {
          const localMaterials = cachedMaterials || FALLBACK_MATERIALS
          showFallback(localMaterials)
          if (!cachedMaterials) writeMaterialCache(FALLBACK_MATERIALS)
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
  }, [user?.auth_mode, user?.isDemo])

  const filteredIngredients = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id-ID')
    if (!query) return ingredients

    return ingredients.filter((ingredient) => (
      ingredient.name.toLocaleLowerCase('id-ID').includes(query) ||
      ingredient.id.toLocaleLowerCase('id-ID').includes(query)
    ))
  }, [ingredients, search])

  const filledCount = ingredients.filter((ingredient) => (
    actualQuantities[ingredient.id] !== undefined &&
    actualQuantities[ingredient.id] !== ''
  )).length

  function getVariance(ingredient) {
    const actualValue = actualQuantities[ingredient.id]
    if (actualValue === undefined || actualValue === '') return null

    const actual = Number(actualValue)
    if (!Number.isFinite(actual)) return null
    return actual - ingredient.currentStock
  }

  function isMatched(ingredient) {
    return getVariance(ingredient) === 0
  }

  function setActualQuantity(ingredientId, value) {
    setActualQuantities((current) => ({ ...current, [ingredientId]: value }))
    setNotice(null)
  }

  function renderVariance(ingredient) {
    const variance = getVariance(ingredient)
    if (variance === null) return <span className="text-sm text-muted-foreground">-</span>
    if (variance === 0) {
      return (
        <span className="inline-flex rounded-full bg-aman-soft px-2.5 py-1 text-xs font-semibold tabular-nums text-aman">
          Sesuai
        </span>
      )
    }
    if (variance < 0) {
      return (
        <span className="inline-flex rounded-full bg-habis-soft px-2.5 py-1 text-xs font-semibold tabular-nums text-habis">
          {formatQuantity(variance)} {ingredient.unit}
        </span>
      )
    }
    return (
      <span className="inline-flex rounded-full bg-menipis-soft px-2.5 py-1 text-xs font-semibold tabular-nums text-menipis">
        +{formatQuantity(variance)} {ingredient.unit}
      </span>
    )
  }

  async function saveClosing() {
    if (submitting || filledCount === 0 || !online) return

    const closingItems = ingredients
      .filter((ingredient) => (
        actualQuantities[ingredient.id] !== undefined &&
        actualQuantities[ingredient.id] !== ''
      ))
      .map((ingredient) => {
        const actualQuantity = Number(actualQuantities[ingredient.id])
        return {
          material_id: ingredient.id,
          system_qty: ingredient.currentStock,
          actual_qty: actualQuantity,
          variance: actualQuantity - ingredient.currentStock,
        }
      })

    if (closingItems.some((item) => !Number.isFinite(item.actual_qty) || item.actual_qty < 0)) {
      setNotice({ type: 'error', message: 'Stok fisik harus berupa angka nol atau lebih.' })
      return
    }

    if (!globalThis.crypto?.randomUUID) {
      setNotice({ type: 'error', message: 'Browser ini tidak mendukung ID transaksi yang aman.' })
      return
    }

    setSubmitting(true)
    setNotice(null)
    const payload = {
      client_request_id: globalThis.crypto.randomUUID(),
      closing_date: new Date().toISOString().slice(0, 10),
      notes: notes.trim(),
      entries: closingItems.map(({ material_id, actual_qty }) => ({
        material_id,
        remaining_stock: actual_qty,
      })),
    }

    try {
      let simulated = user?.auth_mode === 'demo'

      if (!simulated) {
        try {
          const response = await apiRequest('/stock/closing', { method: 'POST', body: payload })
          simulated = response?.queued === true
        } catch (error) {
          if (
            error instanceof ApiNetworkError ||
            (error instanceof ApiError && error.status === 404)
          ) {
            simulated = true
          } else {
            throw error
          }
        }
      }

      const actualByIngredient = new Map(
        closingItems.map((item) => [item.material_id, item.actual_qty]),
      )
      setIngredients((current) => {
        const updatedMaterials = current.map((ingredient) => (
          actualByIngredient.has(ingredient.id)
            ? { ...ingredient, currentStock: actualByIngredient.get(ingredient.id) }
            : ingredient
        ))
        writeMaterialCache(updatedMaterials)
        return updatedMaterials
      })
      setActualQuantities({})
      setNotes('')
      setNotice({
        type: 'success',
        message: simulated
          ? 'Closing stok berhasil disimpan secara lokal.'
          : 'Closing stok berhasil disimpan.',
      })
    } catch (error) {
      setNotice({
        type: 'error',
        message: error instanceof Error ? error.message : 'Closing stok gagal disimpan.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const operationalDate = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const formattedDate = operationalDate.charAt(0).toLocaleUpperCase('id-ID') + operationalDate.slice(1)

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <StaffNavbar title="Closing Stok" />
      {!online && <OfflineBanner />}
      <main className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6">
        <header className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Closing Stok Harian</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Hitung dan sesuaikan stok fisik bahan baku akhir shift
            </p>
          </div>
          <p className="text-sm font-medium text-muted-foreground">{formattedDate}</p>
        </header>

        {pageError && (
          <div className="mb-5 flex items-start gap-2 rounded-[10px] border border-destructive/30 bg-habis-soft px-4 py-3 text-sm text-habis" role="alert">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{pageError}</span>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="border-b border-border p-4 sm:p-5">
            <label className="relative block w-full sm:max-w-sm" htmlFor="ingredient-search">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="min-h-12 w-full rounded-[10px] border border-input bg-card py-2.5 pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                id="ingredient-search"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama bahan..."
                type="search"
                value={search}
              />
            </label>
          </div>

          {loadingIngredients ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">Memuat daftar bahan baku...</p>
          ) : !filteredIngredients.length ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              {ingredients.length ? 'Bahan baku tidak ditemukan.' : 'Belum ada data bahan baku.'}
            </p>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] text-left">
                  <thead className="bg-muted text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3" scope="col">Bahan Baku</th>
                      <th className="px-4 py-3" scope="col">Stok Sistem</th>
                      <th className="px-4 py-3" scope="col">Stok Fisik Aktual</th>
                      <th className="px-4 py-3" scope="col">Selisih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredIngredients.map((ingredient) => (
                      <tr key={ingredient.id}>
                        <th className="px-5 py-4 text-left font-medium" scope="row">
                          <span className="block text-sm text-foreground">{ingredient.name}</span>
                          <span className="mt-1 inline-flex rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                            {ingredient.id}
                          </span>
                        </th>
                        <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-muted-foreground">
                          {formatQuantity(ingredient.currentStock)} {ingredient.unit}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex min-w-[250px] items-center gap-2">
                            <div className="flex min-h-12 min-w-0 flex-1 items-center overflow-hidden rounded-[10px] border border-input focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2 focus-within:ring-offset-background">
                              <input
                                aria-label={`Stok fisik ${ingredient.name}`}
                                className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm tabular-nums text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                min="0"
                                onChange={(event) => setActualQuantity(ingredient.id, event.target.value)}
                                step="any"
                                type="number"
                                value={actualQuantities[ingredient.id] ?? ''}
                              />
                              <span className="select-none border-l border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
                                {ingredient.unit}
                              </span>
                            </div>
                            <button
                              className={isMatched(ingredient)
                                ? 'inline-flex min-h-12 items-center gap-1.5 rounded-[10px] border border-brand bg-brand px-3 py-2 text-xs font-semibold text-primary-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background'
                                : 'inline-flex min-h-12 items-center gap-1.5 rounded-[10px] border border-brand/30 bg-brand-soft px-3 py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background'}
                              onClick={() => setActualQuantity(ingredient.id, String(ingredient.currentStock))}
                              type="button"
                            >
                              <Check aria-hidden="true" className="size-3.5" />
                              Sesuai
                            </button>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">{renderVariance(ingredient)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-border md:hidden">
                {filteredIngredients.map((ingredient) => (
                  <li className="space-y-3 p-4" key={ingredient.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{ingredient.name}</p>
                        <span className="mt-1 inline-flex rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                          {ingredient.id}
                        </span>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[11px] text-muted-foreground">Stok sistem</p>
                        <p className="text-sm font-medium tabular-nums text-muted-foreground">
                          {formatQuantity(ingredient.currentStock)} {ingredient.unit}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-end gap-3">
                      <div className="min-w-0 flex-1">
                        <label className="mb-1.5 block text-xs font-medium text-muted-foreground" htmlFor={`physical-mobile-${ingredient.id}`}>
                          Stok Fisik Aktual
                        </label>
                        <div className="flex min-h-12 items-center overflow-hidden rounded-[10px] border border-input focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2 focus-within:ring-offset-background">
                          <input
                            className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm tabular-nums text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            id={`physical-mobile-${ingredient.id}`}
                            min="0"
                            onChange={(event) => setActualQuantity(ingredient.id, event.target.value)}
                            step="any"
                            type="number"
                            value={actualQuantities[ingredient.id] ?? ''}
                          />
                          <span className="select-none border-l border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
                            {ingredient.unit}
                          </span>
                        </div>
                      </div>
                      <button
                        className={isMatched(ingredient)
                          ? 'inline-flex min-h-12 items-center gap-1.5 rounded-[10px] border border-brand bg-brand px-3 py-2 text-xs font-semibold text-primary-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background'
                          : 'inline-flex min-h-12 items-center gap-1.5 rounded-[10px] border border-brand/30 bg-brand-soft px-3 py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background'}
                        onClick={() => setActualQuantity(ingredient.id, String(ingredient.currentStock))}
                        type="button"
                      >
                        <Check aria-hidden="true" className="size-3.5" />
                        Sesuai
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Selisih</span>
                      {renderVariance(ingredient)}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="border-t border-border bg-card p-4 sm:p-5">
            <label className="mb-2 block text-sm font-medium text-foreground" htmlFor="closing-notes">
              Catatan Closing <span className="font-normal text-muted-foreground">(Opsional)</span>
            </label>
            <textarea
              className="min-h-20 w-full resize-y rounded-[10px] border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              id="closing-notes"
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Misal: Selisih susu UHT karena tumpah saat shift sore"
              value={notes}
            />

            {notice && (
              <div
                className={`mt-4 flex items-start gap-2 rounded-[10px] border px-3 py-2.5 text-sm ${
                  notice.type === 'success'
                    ? 'border-aman/30 bg-aman-soft text-aman'
                    : 'border-destructive/30 bg-habis-soft text-habis'
                }`}
                role={notice.type === 'success' ? 'status' : 'alert'}
              >
                {notice.type === 'success'
                  ? <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  : <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
                <span>{notice.message}</span>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {filledCount} dari {ingredients.length} bahan sudah diisi
              </p>
              <button
                className="min-h-12 rounded-[10px] bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45"
                disabled={loadingIngredients || submitting || filledCount === 0 || !online}
                onClick={saveClosing}
                type="button"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Closing Stok'}
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default ClosingPage
